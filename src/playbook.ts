export type Point = readonly [number, number];
export type Side = 'A' | 'D';
export type Player = `${Side}${1 | 2 | 3 | 4 | 5}`;
export type Format = '3x3' | '5x5';
export type MoveKind = 'corte' | 'bote' | 'bloqueo' | 'ajuste';
export type Move = { player: Player; kind: MoveKind; to: Point };
export type BallAction = { kind: 'pase'; to: Player } | { kind: 'tiro' };
export type PlayStep = { moves: Move[]; ball?: BallAction };
export type Play = {
  id: string;
  name: string;
  format: Format;
  formation: Record<Player, Point>;
  owner: Player;
  steps: PlayStep[];
  updatedAt: number;
};
export type Frame = { positions: Record<Player, Point>; holder: Player | null; ball: Point };

export const rim: Point = [.5, .125];
export const stepSeconds = 1.55;
export const emptyStep: PlayStep = { moves: [] };
export const moveNames = { corte: 'Movimiento', bote: 'Bote', bloqueo: 'Bloqueo', ajuste: 'Posición' } as const;

const fullOffense: Point[] = [[.5, .83], [.8, .62], [.2, .62], [.79, .27], [.21, .27]];
const fullDefense: Point[] = [[.5, .70], [.71, .56], [.29, .56], [.7, .28], [.30, .28]];
const smallOffense: Point[] = [[.5, .83], [.78, .55], [.23, .39], [.8, .27], [.2, .27]];
const smallDefense: Point[] = [[.5, .65], [.68, .48], [.33, .38], [.7, .24], [.3, .24]];
const numbers = [1, 2, 3, 4, 5] as const;
const allPlayers: Player[] = (['A', 'D'] as const).flatMap(side => numbers.map(number => `${side}${number}` as const));

export function playersFor(format: Format) {
  return format === '3x3' ? allPlayers.filter(player => player !== 'A4' && player !== 'A5' && player !== 'D4' && player !== 'D5') : allPlayers;
}

export function playerLabel(player: Player, format: Format) {
  const roles = format === '5x5' ? ['Base', 'Escolta', 'Alero', 'Ala-pívot', 'Pívot'] : ['Manejador', 'Ala', 'Interior'];
  return `${player} · ${roles[Number(player[1]) - 1]}`;
}

export function newPlay(format: Format = '5x5'): Play {
  const offense = format === '5x5' ? fullOffense : smallOffense;
  const defense = format === '5x5' ? fullDefense : smallDefense;
  const formation = Object.fromEntries(allPlayers.map(player =>
    [player, (player.startsWith('A') ? offense : defense)[Number(player[1]) - 1]])) as Play['formation'];
  return {
    id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    name: '', format, formation, owner: 'A1', steps: [], updatedAt: 0,
  };
}

export function boundPoint([x, y]: Point): Point {
  return [Math.max(.045, Math.min(.955, x)), Math.max(.045, Math.min(.955, y))];
}

export function hasActions(step: PlayStep) {
  return step.moves.length > 0 || !!step.ball;
}

export function addMove(step: PlayStep, move: Move): PlayStep {
  return { ...step, moves: [...step.moves, move] };
}

export function adjustPosition(step: PlayStep, player: Player, to: Point): PlayStep {
  const last = step.moves.findLastIndex(move => move.player === player);
  return last === -1
    ? addMove(step, { player, kind: 'ajuste', to })
    : { ...step, moves: step.moves.map((move, index) => index === last ? { ...move, to } : move) };
}

export function movementOrigins(start: Frame, step: PlayStep) {
  const endpoints = { ...start.positions };
  return step.moves.map(move => {
    const from = endpoints[move.player];
    endpoints[move.player] = move.to;
    return { ...move, from };
  });
}

function playerRoutes(step: PlayStep) {
  const routes = new Map<Player, Point[]>();
  let segments = 1;
  for (const move of step.moves) {
    const route = routes.get(move.player) ?? [];
    route.push(move.to);
    routes.set(move.player, route);
    segments = Math.max(segments, route.length);
  }
  return { routes, segments };
}

export function movementSegments(step: PlayStep) {
  return playerRoutes(step).segments;
}

export function ballAt([x, y]: Point): Point {
  return [x + .029, y + .028];
}

export function mix(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

export function renderStep(start: Frame, step: PlayStep, time: number): Frame {
  const t = Math.max(0, Math.min(1, time));
  const positions = { ...start.positions };
  const { routes, segments } = playerRoutes(step);
  const cursor = t * segments;
  for (const [player, route] of routes) {
    const index = Math.min(route.length - 1, Math.floor(cursor));
    const progress = Math.min(1, cursor - index);
    const pace = progress * progress * (3 - 2 * progress);
    positions[player] = mix(route[index - 1] ?? start.positions[player], route[index], pace);
  }
  const held = start.holder ? ballAt(positions[start.holder]) : start.ball;
  if (!step.ball || !start.holder) return { positions, holder: start.holder, ball: held };

  const flight = Math.max(0, Math.min(1, (cursor - segments + .77) / .77));
  if (step.ball.kind === 'pase') {
    const to = step.ball.to;
    return { positions, holder: t === 1 ? to : start.holder, ball: mix(held, ballAt(positions[to]), flight) };
  }
  const [x, y] = mix(held, rim, flight);
  return { positions, holder: t === 1 ? null : start.holder, ball: [x, y - .15 * Math.sin(Math.PI * flight)] };
}

export function playFrames(play: Play) {
  const frames: Frame[] = [{ positions: play.formation, holder: play.owner, ball: ballAt(play.formation[play.owner]) }];
  for (const step of play.steps) frames.push(renderStep(frames[frames.length - 1], step, 1));
  return frames;
}

export function stepLabel(step: PlayStep) {
  const moves: string[] = [...new Set(step.moves.map(move => moveNames[move.kind]))];
  if (step.ball) moves.push(step.ball.kind === 'pase' ? 'Pase' : 'Tiro');
  return moves.join(' · ');
}
