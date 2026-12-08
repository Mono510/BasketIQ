import LogBox from '@expo/log-box/LogBox';
import type { NormalizedLandmark, ObjectDetector, PoseLandmarker } from '@mediapipe/tasks-vision';
import { projectedAngle, projectedForearmTilt, type BallPoint, type Foot, type JointChain, type Point, type ShotFrame } from './shot-measurements';

export type ShootingSide = 'derecha' | 'izquierda';

declare global {
  interface Window {
    basketIQCreatePoseLandmarker?: () => Promise<PoseLandmarker>;
    basketIQCreateBallDetector?: () => Promise<ObjectDetector>;
  }
}

let runtime: Promise<void> | undefined;
const armIndices = { derecha: [12, 14, 16], izquierda: [11, 13, 15] } as const;
const legIndices = { derecha: [24, 26, 28], izquierda: [23, 25, 27] } as const;
const handIndices = { derecha: 20, izquierda: 19 } as const;
export const scanSeconds = 12;
export const sampleInterval = 0.1;

function loadRuntime() {
  if (window.basketIQCreatePoseLandmarker) return Promise.resolve();
  if (__DEV__) LogBox.ignoreLogs(['INFO: Created TensorFlow Lite XNNPACK delegate for CPU.']);
  runtime ??= new Promise<void>((resolve, reject) => {
    // The browser loads the MediaPipe module directly because it imports its WASM loader at runtime.
    const script = document.createElement('script');
    script.type = 'module';
    script.src = '/pose-runtime.js';
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error('No se pudo cargar MediaPipe.'));
    };
    document.head.appendChild(script);
  }).catch(error => {
    runtime = undefined;
    throw error;
  });
  return runtime;
}

function waitForVideo(video: HTMLVideoElement, event: 'loadeddata' | 'seeked', signal: AbortSignal) {
  signal.throwIfAborted();
  return new Promise<void>((resolve, reject) => {
    const ready = () => {
      cleanup();
      resolve();
    };
    const failed = () => {
      cleanup();
      reject(new Error('El navegador no pudo leer el video. Prueba con un MP4 en formato H.264.'));
    };
    const cancelled = () => {
      cleanup();
      reject(signal.reason);
    };
    const timeout = window.setTimeout(failed, 15_000);
    function cleanup() {
      window.clearTimeout(timeout);
      video.removeEventListener(event, ready);
      video.removeEventListener('error', failed);
      signal.removeEventListener('abort', cancelled);
    }
    video.addEventListener(event, ready, { once: true });
    video.addEventListener('error', failed, { once: true });
    signal.addEventListener('abort', cancelled, { once: true });
  });
}

function clearPoint(point: NormalizedLandmark | undefined): point is NormalizedLandmark {
  return Boolean(point && point.visibility >= 0.65 && point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1);
}

function visibleChain(pose: NormalizedLandmark[] | undefined, [a, b, c]: readonly [number, number, number]): JointChain | undefined {
  const first = pose?.[a];
  const center = pose?.[b];
  const last = pose?.[c];
  if (clearPoint(first) && clearPoint(center) && clearPoint(last)) return [first, center, last];
}

function visibleFoot(heel: NormalizedLandmark | undefined, toe: NormalizedLandmark | undefined): Foot | undefined {
  if (clearPoint(heel) && clearPoint(toe)) return [heel, toe];
}

function detectBall(
  detector: ObjectDetector, video: HTMLVideoElement, crop: CanvasRenderingContext2D | null,
  time: number, hand?: Point, previous?: BallPoint,
) {
  const { videoWidth, videoHeight } = video;
  const timestamp = Math.round(time * 1000);
  const aspect = videoWidth / videoHeight;
  const origin = previous ?? hand;
  const candidates = detector.detectForVideo(video, timestamp).detections.flatMap(({ boundingBox: box, categories }) =>
    box && (categories[0]?.score ?? 0) >= 0.25 ? [{
      x: (box.originX + box.width / 2) / videoWidth, y: (box.originY + box.height / 2) / videoHeight,
      radius: (box.width + box.height) / (4 * videoHeight),
    }] : []);
  if (candidates.length) {
    if (!origin) return candidates[0];
    const distance = (point: BallPoint) => Math.hypot((point.x - origin.x) * aspect, point.y - origin.y);
    return candidates.reduce((nearest, ball) => distance(ball) < distance(nearest) ? ball : nearest);
  }
  if (!crop || !hand) return undefined;

  const size = Math.round(Math.min(videoWidth, videoHeight) * 0.66);
  const x = Math.max(0, Math.min(videoWidth - size, Math.round(hand.x * videoWidth - size / 2)));
  const y = Math.max(0, Math.min(videoHeight - size, Math.round(hand.y * videoHeight - size / 2)));
  crop.drawImage(video, x, y, size, size, 0, 0, crop.canvas.width, crop.canvas.height);
  const scale = size / crop.canvas.width;
  for (const { boundingBox: box } of detector.detectForVideo(crop.canvas, timestamp + 1).detections) {
    if (!box) continue;
    const ball = {
      x: (x + (box.originX + box.width / 2) * scale) / videoWidth,
      y: (y + (box.originY + box.height / 2) * scale) / videoHeight,
      radius: (box.width + box.height) * scale / (4 * videoHeight),
    };
    const ratio = box.width / box.height;
    if (ratio >= 0.65 && ratio <= 1.55 && ball.radius >= 0.009
      && Math.hypot((ball.x - hand.x) * aspect, ball.y - hand.y) <= ball.radius * 1.8) return ball;
  }
}

export async function scanShot(
  source: string,
  start: number,
  side: ShootingSide,
  signal: AbortSignal,
  onProgress: (percent: number) => void,
): Promise<{ frames: ShotFrame[]; ballAvailable: boolean }> {
  const video = document.createElement('video');
  video.preload = 'auto';
  video.muted = true;
  video.playsInline = true;
  try {
    const ready = waitForVideo(video, 'loadeddata', signal);
    video.src = source;
    await ready;
    if (!Number.isFinite(video.duration) || video.duration - start < sampleInterval) {
      throw new Error('Adelanta o retrocede a un punto del video con tiempo suficiente para analizar.');
    }

    let landmarker: PoseLandmarker | undefined;
    try {
      await loadRuntime();
      signal.throwIfAborted();
      landmarker = await window.basketIQCreatePoseLandmarker?.();
    } catch {
      signal.throwIfAborted();
    }
    if (!landmarker) {
      throw new Error('No se pudo iniciar MediaPipe. Comprueba tu conexión e inténtalo de nuevo en Chrome o Edge.');
    }

    let ballDetector: ObjectDetector | undefined;
    try {
      ballDetector = await window.basketIQCreateBallDetector?.().catch(() => undefined);
      const ballCrop = document.createElement('canvas');
      ballCrop.width = ballCrop.height = 320;
      const area = ballCrop.getContext('2d');
      const frames: ShotFrame[] = [];
      const end = Math.min(video.duration, start + scanSeconds);
      const aspect = video.videoWidth / video.videoHeight;
      for (let index = 0; start + index * sampleInterval < end; index++) {
        signal.throwIfAborted();
        const time = start + index * sampleInterval;
        if (Math.abs(video.currentTime - time) > 0.001) {
          const frameReady = waitForVideo(video, 'seeked', signal);
          video.currentTime = time;
          await frameReady;
        }
        const pose = landmarker.detectForVideo(video, Math.round(time * 1000)).landmarks[0];
        const arm = visibleChain(pose, armIndices[side]);
        const leg = visibleChain(pose, legIndices[side]);
        const nose = pose?.[0];
        const leftHip = pose?.[23];
        const rightHip = pose?.[24];
        const handPoint = pose?.[handIndices[side]];
        const hand = clearPoint(handPoint) ? handPoint : arm?.[2];
        const hasHeadReference = clearPoint(nose);
        let ball: BallPoint | undefined;
        if (ballDetector) {
          try {
            ball = detectBall(ballDetector, video, area, time, hand, frames.at(-1)?.ball);
          } catch {
            ballDetector.close();
            ballDetector = undefined;
          }
        }
        frames.push({
          time, arm, leg, hasHeadReference,
          raised: Boolean(arm && hasHeadReference && arm[2].y < nose.y && arm[1].y < arm[0].y),
          elbow: arm && projectedAngle(arm, aspect),
          forearmTilt: arm && projectedForearmTilt(arm, aspect),
          knee: leg && projectedAngle(leg, aspect),
          pelvis: clearPoint(leftHip) && clearPoint(rightHip)
            ? { x: (leftHip.x + rightHip.x) / 2, y: (leftHip.y + rightHip.y) / 2 }
            : undefined,
          leftFoot: visibleFoot(pose?.[29], pose?.[31]),
          rightFoot: visibleFoot(pose?.[30], pose?.[32]),
          hand,
          ball,
        });
        if (index % 5 === 0) onProgress(Math.floor((time - start) * 100 / (end - start)));
      }
      return { frames, ballAvailable: Boolean(ballDetector) };
    } finally {
      ballDetector?.close();
      landmarker.close();
    }
  } finally {
    video.removeAttribute('src');
    video.load();
  }
}
