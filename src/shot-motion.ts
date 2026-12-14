import { summarizeShot, type Foot, type Point, type ShotFrame } from './shot-measurements';

export type MotionOverlay = 'body' | 'feet' | 'lift' | 'ball';
type TimedPoint = Point & { time: number };
type Release = { time: number; before?: number; manual: boolean };
type BodyMotion = { from: number; to: number; horizontal: number; rise: number; path: TimedPoint[] };
type FeetDirection = { time: number; left: string; right: string };
type Jump = { peak: number; rise: number; landing?: number };
type Lift = { from: number; to: number; pauses: number; reversals: number; usesBall: boolean; path: TimedPoint[] };
type Flight = { from: number; to: number; horizontal: number };

export type ShotMotion = {
  body?: BodyMotion;
  feet?: FeetDirection;
  jump?: Jump;
  lift?: Lift;
  release?: Release;
  flight?: Flight;
  ballPath: TimedPoint[];
  ballSamples: number;
};

function ballGap(frame: ShotFrame, aspect: number) {
  const { ball, hand } = frame;
  return ball && hand
    ? Math.hypot((ball.x - hand.x) * aspect, ball.y - hand.y)
    : undefined;
}

function findRelease(frames: ShotFrame[], aspect: number): Release | undefined {
  const observed = frames.filter(frame => frame.ball && frame.hand);
  for (let index = 1; index + 1 < observed.length; index++) {
    const previous = observed[index - 1];
    const frame = observed[index];
    const next = observed[index + 1];
    if (!previous.ball || !frame.ball || !next.ball || !frame.raised
      || frame.time - previous.time > 0.22 || next.time - frame.time > 0.22) continue;
    const near = ballGap(previous, aspect);
    const far = ballGap(frame, aspect);
    const following = ballGap(next, aspect);
    const radius = previous.ball.radius;
    if (near === undefined || far === undefined || following === undefined) continue;
    // Bound the release between observed positions. One missing sample may widen the interval.
    if (near <= radius * 1.9 && far >= radius * 2.4 && following >= radius * 2.4
      && far - near > 0.026 && previous.ball.y - frame.ball.y > 0.018 && frame.ball.y - next.ball.y >= -0.012) {
      return { time: frame.time, before: previous.time, manual: false };
    }
  }
}

function trajectory(frames: ShotFrame[], key: 'pelvis' | 'hand' | 'ball'): TimedPoint[] {
  return frames.flatMap(frame => {
    const point = frame[key];
    return point ? [{ x: point.x, y: point.y, time: frame.time }] : [];
  });
}

function initialFlight(frames: ShotFrame[], aspect: number): Flight | undefined {
  for (let index = 0; index + 1 < frames.length; index++) {
    const current = frames[index];
    const next = frames[index + 1];
    if (!current.ball || !current.hand || !next.ball || !next.hand) continue;
    const separated = (ballGap(current, aspect) ?? 0) >= current.ball.radius * 2.3
      && (ballGap(next, aspect) ?? 0) >= next.ball.radius * 2.3;
    if (separated && current.hand.y - current.ball.y > current.ball.radius
      && current.ball.y - next.ball.y >= 0.018) {
      return { from: current.time, to: next.time, horizontal: next.ball.x - current.ball.x };
    }
  }
}

function continuousLift(points: TimedPoint[]) {
  let run: TimedPoint[] = [];
  let best: TimedPoint[] = [];
  for (const point of points) {
    if (point.time - (run.at(-1)?.time ?? point.time) > 0.16) run = [];
    run.push(point);
    if (run.length >= best.length) best = run.slice();
  }
  if (best.length < 4) return undefined;
  const start = best.reduce((lowest, point, index) => point.y >= best[lowest].y && index <= best.length - 4 ? index : lowest, 0);
  // Exclude waiting with the ball and holding the finish from the lift.
  let begin = start;
  let end = best.length - 1;
  while (begin < end && best[begin].y - best[begin + 1].y < 0.009) begin++;
  while (end > begin && Math.abs(best[end - 1].y - best[end].y) < 0.009) end--;
  const path = best.slice(begin, end + 1);
  if (path.length < 4) return undefined;
  const first = path[0];
  const last = path.at(-1)!;
  if (first.y - last.y < 0.045) return undefined;
  let pauses = 0;
  let reversals = 0;
  let slow = 0;
  for (let index = 1; index < path.length; index++) {
    const rise = path[index - 1].y - path[index].y;
    slow = Math.abs(rise) < 0.009 ? slow + 1 : 0;
    if (slow === 2) pauses++;
    if (rise < -0.014) reversals++;
  }
  return { from: first.time, to: last.time, pauses, reversals, path };
}

function describeFoot([heel, toe]: Foot) {
  const dx = toe.x - heel.x;
  if (Math.abs(dx) < 0.015) return 'con giro lateral poco visible';
  return dx < 0 ? 'hacia la izquierda del cuadro' : 'hacia la derecha del cuadro';
}

function compareJump(stance: ShotFrame | undefined, frames: ShotFrame[]) {
  if (!stance?.leftFoot || !stance.rightFoot || !stance.pelvis) return undefined;
  const baseline = [footBottom(stance.leftFoot), footBottom(stance.rightFoot)] as const;
  const height = stance.pelvis.y;
  let jump: Jump | undefined;
  let consecutive = 0;
  let peak: Jump | undefined;
  for (const frame of frames) {
    if (frame.time <= stance.time || !frame.leftFoot || !frame.rightFoot || !frame.pelvis) {
      if (jump) break;
      consecutive = 0;
      peak = undefined;
      continue;
    }
    const leftRise = baseline[0] - footBottom(frame.leftFoot);
    const rightRise = baseline[1] - footBottom(frame.rightFoot);
    const rise = height - frame.pelvis.y;
    if (Math.min(leftRise, rightRise) >= 0.018 && rise >= 0.025) {
      consecutive++;
      if (!peak || rise > peak.rise) peak = { peak: frame.time, rise };
      if (consecutive >= 2 && (!jump || peak.rise > jump.rise)) jump = peak;
    } else {
      if (jump && Math.abs(leftRise) <= 0.015 && Math.abs(rightRise) <= 0.015) {
        return { ...jump, landing: frame.time };
      }
      consecutive = 0;
      peak = undefined;
    }
  }
  return jump;
}

function footBottom([heel, toe]: Foot) {
  return Math.max(heel.y, toe.y);
}

export function summarizeMotion(
  frames: ShotFrame[],
  report: ReturnType<typeof summarizeShot>,
  aspect: number,
  manualRelease?: number,
): ShotMotion {
  const anchor = manualRelease ?? report?.moment.time;
  if (anchor === undefined) return { ballSamples: 0, ballPath: [] };
  const window = frames.filter(frame => frame.time >= anchor - 1.5 && frame.time <= anchor + 0.9);
  const automatic = findRelease(window.filter(frame => Math.abs(frame.time - anchor) <= 0.65), aspect);
  const release = manualRelease !== undefined ? { time: manualRelease, manual: true } : automatic;
  const flight = initialFlight(window.filter(frame => frame.time >= (release?.time ?? anchor - 0.35)
    && frame.time <= anchor + 0.5), aspect);
  const liftEnd = release?.before ?? release?.time ?? anchor;
  const before = window.filter(frame => frame.time <= liftEnd);
  const nearHand = before.filter(frame => frame.ball && (ballGap(frame, aspect) ?? Infinity) <= frame.ball.radius * 1.9);
  const ballLift = continuousLift(trajectory(nearHand, 'ball'));
  const path = ballLift ?? continuousLift(trajectory(before, 'hand'));
  const lift = path && { ...path, usesBall: Boolean(ballLift) };
  const preparationTime = report?.stance?.time ?? report?.preparation?.time ?? anchor - 0.7;
  const bodyPath = trajectory(window.filter(frame => frame.time >= preparationTime && frame.time <= anchor + 0.15), 'pelvis');
  const bodyStart = bodyPath[0];
  const bodyEnd = bodyPath.at(-1);
  const body = bodyStart && bodyEnd && bodyPath.length >= 4
    && bodyPath.every((point, i) => i === 0 || point.time - bodyPath[i - 1].time < 0.25)
    ? { from: bodyStart.time, to: bodyEnd.time, horizontal: bodyEnd.x - bodyStart.x, rise: bodyStart.y - bodyEnd.y, path: bodyPath }
    : undefined;
  const feetFrame = before.filter(frame => frame.time <= anchor - 0.2 && frame.leftFoot && frame.rightFoot)
    .reduce<ShotFrame | undefined>((best, frame) =>
      !best || Math.abs(frame.time - preparationTime) < Math.abs(best.time - preparationTime) ? frame : best, undefined);
  const feet = feetFrame?.leftFoot && feetFrame.rightFoot
    ? { time: feetFrame.time, left: describeFoot(feetFrame.leftFoot), right: describeFoot(feetFrame.rightFoot) }
    : undefined;
  return {
    body,
    lift,
    release,
    flight,
    feet,
    jump: compareJump(feetFrame, window),
    ballPath: trajectory(window, 'ball'),
    ballSamples: nearHand.length,
  };
}
