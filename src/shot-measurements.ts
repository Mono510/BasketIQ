export type Point = { x: number; y: number };
export type JointChain<T extends Point = Point> = [T, T, T];
export type Foot = [heel: Point, toe: Point];
export type BallPoint = Point & { radius: number };

export type ShotFrame = {
  time: number;
  arm?: JointChain;
  leg?: JointChain;
  elbow?: number;
  forearmTilt?: number;
  knee?: number;
  raised: boolean;
  hasHeadReference: boolean;
  pelvis?: Point;
  leftFoot?: Foot;
  rightFoot?: Foot;
  hand?: Point;
  ball?: BallPoint;
};

export function projectedAngle([first, center, last]: JointChain, aspect: number) {
  const ax = (first.x - center.x) * aspect;
  const ay = first.y - center.y;
  const bx = (last.x - center.x) * aspect;
  const by = last.y - center.y;
  // Very short projected segments produce unstable angles even when the points are visible.
  if (Math.min(Math.hypot(ax, ay), Math.hypot(bx, by)) < 0.012) return undefined;
  const cross = ax * by - ay * bx;
  const dot = ax * bx + ay * by;
  const angle = Math.atan2(Math.abs(cross), dot) * 180 / Math.PI;
  // Nearly overlapping segments are ambiguous in a flat image of a shooting motion.
  return angle >= 25 ? angle : undefined;
}

export function projectedForearmTilt([, elbow, wrist]: JointChain, aspect: number) {
  const x = (wrist.x - elbow.x) * aspect;
  const y = wrist.y - elbow.y;
  if (Math.hypot(x, y) < 0.012) return undefined;
  return Math.atan2(Math.abs(x), Math.abs(y)) * 180 / Math.PI;
}

export function summarizeShot(frames: ShotFrame[]) {
  let firstRaised = -1;
  for (let i = 0; i + 2 < frames.length; i++) {
    if (firstRaised >= 0 && !frames[i].raised) break;
    const window = frames.slice(i, i + 3);
    if (window.every(frame => frame.raised)) {
      if (firstRaised < 0) firstRaised = i + 1;
      // Prefer a sustained extension for the review point. This only selects a visible frame.
      if (window.every(frame => (frame.elbow ?? 0) >= 160)) {
        firstRaised = i + 1;
        break;
      }
    }
  }
  const moment = frames[firstRaised];
  if (!moment) return undefined;

  let preparation: ShotFrame | undefined;
  let stance: ShotFrame | undefined;
  for (let i = firstRaised - 1; i >= 0; i--) {
    const frame = frames[i];
    if (moment.time - frame.time > 1.25) break;
    if (frame.raised) continue;
    if (hasStableAngle(frames, i, 'elbow') && (frame.elbow ?? Infinity) < (preparation?.elbow ?? Infinity)) {
      preparation = frame;
    }
    if (hasStableAngle(frames, i, 'knee') && (frame.knee ?? Infinity) < (stance?.knee ?? Infinity)) {
      stance = frame;
    }
  }

  let endIndex = firstRaised;
  while (frames[endIndex + 1]?.raised) endIndex++;
  const next = frames[endIndex + 1];
  const end = frames[endIndex];
  return {
    moment,
    preparation,
    stance,
    holdSeconds: end.time - moment.time,
    holdEnd: end,
    holdLimited: !next || !next.arm || !next.hasHeadReference,
  };
}

function hasStableAngle(frames: ShotFrame[], index: number, joint: 'elbow' | 'knee') {
  const previous = frames[index - 1]?.[joint];
  const next = frames[index + 1]?.[joint];
  const angle = frames[index][joint];
  return previous !== undefined && next !== undefined && angle !== undefined
    && Math.abs(angle - previous) <= 25 && Math.abs(angle - next) <= 25;
}
