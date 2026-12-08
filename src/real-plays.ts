type Point = readonly [x: number, y: number];

export type ReplayFrame = {
  at: number;
  ball: Point;
  move?: Record<string, Point>;
  step?: { title: string; detail: string; focus: string[] };
};

export type RealPlay = {
  id: string;
  format: '3x3' | '5x5';
  title: string;
  match: string;
  event: string;
  description: string;
  video: `https://${string}`;
  videoPublisher: string;
  report: `https://${string}`;
  teams: { attack: string; defense: string };
  initialScore: string;
  finalScore: string;
  players: { id: string; name: string; team: 'attack' | 'defense'; start: Point }[];
  frames: [ReplayFrame, ReplayFrame, ...ReplayFrame[]];
};

export const realPlays: RealPlay[] = [
  {
    id: 'de-jong-paris-2024', format: '3x3', title: 'Worthy de Jong gana el oro',
    match: 'Países Bajos vs. Francia', event: 'Final olímpica · París 2024',
    description: 'Con Francia arriba por un punto en la prórroga, De Jong crea espacio en el ala derecha para lanzar desde fuera del arco.',
    video: 'https://www.youtube.com/watch?v=nyN_s2AAc9Y&t=95s', videoPublisher: 'Olympic Games',
    report: 'https://www.fiba.basketball/en/news/netherlands-and-germany-win-3x3-paris-olympic-gold-medals',
    teams: { attack: 'Países Bajos', defense: 'Francia' },
    initialScore: '16–17', finalScore: '18–17',
    players: [
      { id: '54', name: 'Worthy de Jong', team: 'attack', start: [.9, 9.15] },
      { id: '44', name: 'Arvin Slagter', team: 'attack', start: [1.5, 7.3] },
      { id: '13', name: 'Dimeo van der Horst', team: 'attack', start: [2.65, 2.15] },
      { id: '3', name: 'Timothé Vergiat', team: 'defense', start: [.15, 8.3] },
      { id: '17', name: 'Jules Rambaut', team: 'defense', start: [.85, 6.45] },
      { id: '0', name: 'Lucas Dussoulier', team: 'defense', start: [2.04, 2.85] },
    ],
    frames: [
      { at: 0, ball: [1.28, 9.12], step: { title: 'Salida hacia la derecha', detail: 'Con el marcador 16–17 en la prórroga, De Jong bota hacia la derecha. Vergiat lo sigue.', focus: ['54', '3'] } },
      { at: .8, ball: [3.2, 8.45], move: { '54': [2.96, 8.5], '3': [2.19, 7.9], '44': [.5, 8.05], '17': [.1, 6.95], '13': [1.85, 2.4], '0': [1.5, 3.05] } },
      { at: 1.52, ball: [5.23, 7.05], move: { '54': [5.02, 7.15], '3': [4.2, 6.75], '44': [-1.45, 6.25], '17': [-.9, 5.7], '13': [1.3, 2.5], '0': [1, 3.1] }, step: { title: 'Paso atrás', detail: 'De Jong se separa en el ala derecha. Vergiat se acerca para disputar el lanzamiento.', focus: ['54', '3'] } },
      { at: 2.05, ball: [5.68, 7.05], move: { '54': [5.65, 7.15], '3': [4.84, 6.73], '44': [-2.5, 4.25], '17': [-2, 4.65] }, step: { title: 'Lanzamiento', detail: 'Desde fuera del arco, De Jong suelta el balón con 1,2 segundos en el reloj de lanzamiento.', focus: ['54', '3'] } },
      { at: 2.85, ball: [2.9, 4.3], move: { '54': [5.72, 7.31], '3': [4.58, 6.4], '44': [-2.7, 3.2], '17': [-2.22, 3.6] } },
      { at: 3.55, ball: [0, 1.575], step: { title: 'Oro olímpico', detail: 'El tiro de dos entra y Países Bajos gana 18–17.', focus: ['54'] } },
    ],
  },
  {
    id: 'kawhi-toronto-2019', format: '5x5', title: 'El tiro ganador de Kawhi Leonard',
    match: 'Toronto Raptors vs. Philadelphia 76ers', event: 'Semifinal del Este · Juego 7 · 2019',
    description: 'Desde un saque lateral con 4,2 segundos, Leonard llega a la esquina derecha y lanza sobre Joel Embiid.',
    video: 'https://www.youtube.com/watch?v=tVpWuCyZndA', videoPublisher: 'Toronto Raptors',
    report: 'https://www.nba.com/news/kawhi-highlights-instant-classic',
    teams: { attack: 'Toronto', defense: 'Philadelphia' },
    initialScore: '90–90', finalScore: '92–90',
    players: [
      { id: '2', name: 'Kawhi Leonard', team: 'attack', start: [-2.3, 6.4] },
      { id: '33', name: 'Marc Gasol', team: 'attack', start: [-7.88, 8.6] },
      { id: '43', name: 'Pascal Siakam', team: 'attack', start: [2.9, 5.7] },
      { id: '9', name: 'Serge Ibaka', team: 'attack', start: [6.4, 2.05] },
      { id: '7', name: 'Kyle Lowry', team: 'attack', start: [-5.95, 2.4] },
      { id: '25', name: 'Ben Simmons', team: 'defense', start: [-1.7, 6.7] },
      { id: '21', name: 'Joel Embiid', team: 'defense', start: [2.55, 5.1] },
      { id: 'D3', name: 'Defensa del saque', team: 'defense', start: [-6.8, 8.75] },
      { id: 'D4', name: 'Defensor de Ibaka', team: 'defense', start: [5.65, 2.65] },
      { id: 'D5', name: 'Quinto defensor', team: 'defense', start: [-3.4, 2.75] },
    ],
    frames: [
      { at: 0, ball: [-7.68, 8.52], step: { title: 'Saque lateral', detail: 'Con el partido empatado y 4,2 segundos por jugar, Gasol tiene el balón para sacar.', focus: ['33', '2'] } },
      { at: .64, ball: [-2.55, 8.08], move: { '2': [-2.7, 8.2], '25': [-1.85, 7.8] }, step: { title: 'Recepción', detail: 'Leonard recibe a la izquierda de la parte alta de la zona. Simmons lo sigue.', focus: ['2', '25'] } },
      { at: 1.55, ball: [.12, 10.4], move: { '2': [-.1, 10.55], '25': [-.65, 9.6], '33': [-6.3, 7.9], '9': [4.85, 2.4], 'D4': [4.35, 2.85], '21': [2.55, 6.75] } },
      { at: 2.55, ball: [4.65, 9.1], move: { '2': [4.45, 9.23], '25': [2.6, 9.5], '21': [3.58, 8.35], '9': [3.2, 2.1], 'D4': [2.9, 2.8], '43': [1.2, 5] }, step: { title: 'La defensa cambia', detail: 'Embiid sale desde Siakam para perseguir a Leonard. Ibaka libera la esquina derecha.', focus: ['2', '21', '9'] } },
      { at: 3.52, ball: [6.62, 5.3], move: { '2': [6.72, 5.4], '21': [5.88, 5.88], '25': [4.8, 8.1], '33': [-2.7, 4.5], 'D3': [-3.3, 5.15] } },
      { at: 4.72, ball: [6.3, 2.75], move: { '2': [6.42, 2.89], '21': [5.87, 3.53], '25': [5.45, 5.9], '33': [-1.56, 2.55], '9': [-1.25, 1.2], 'D4': [-2.2, 1.55] }, step: { title: 'Tiro desde la esquina', detail: 'Leonard lanza un tiro alto desde la esquina derecha por encima del brazo de Embiid.', focus: ['2', '21'] } },
      { at: 5.42, ball: [2.65, 1.94], move: { '2': [7.15, 1.5], '21': [6.12, 2.65] } },
      { at: 5.9, ball: [.13, 1.82] },
      { at: 6.24, ball: [-.17, 1.76] },
      { at: 6.55, ball: [-.22, 1.49] },
      { at: 6.85, ball: [.07, 1.4] },
      { at: 7.12, ball: [0, 1.575], step: { title: 'Canasta ganadora', detail: 'El balón bota cuatro veces en el aro y cae dentro. Toronto gana 92–90.', focus: ['2'] } },
    ],
  },
];
