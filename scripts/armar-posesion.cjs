const manual = 'https://assets.fiba.basketball/image/upload/documents-corporate-';
const levelOne = `${manual}wabc-coaching-level-manuals-level-1-eng.pdf`;
const levelThree = `${manual}wabc-coaching-manual-level-3-eng.pdf`;

const sources = {
  small: `${manual}wabc-coaching-manual-mini-basketball-esp.pdf#page=40`,
  spacing: `${levelOne}#page=309`,
  screens: `${levelOne}#page=343`,
  offBall: `${levelOne}#page=331`,
  help: `${levelOne}#page=264`,
  advanced: `${levelThree}#page=205`,
  zone: 'https://www.youtube.com/watch?v=2jS3z4EA9k0',
};

const three = {
  A1: [0, 9.6], A2: [5.6, 6.8], A3: [-6.5, 2.3],
  D1: [.25, 8.57], D2: [4.75, 6.28], D3: [-5.55, 2.93],
};
const five = {
  A1: [0, 10.5], A2: [5.75, 7.25], A3: [-5.75, 7.25], A4: [6.85, 1.85], A5: [-6.85, 1.85],
  D1: [.1, 9.4], D2: [4.85, 6.6], D3: [-4.85, 6.6], D4: [5.95, 2.55], D5: [-5.95, 2.55],
};

function carry([x, z], height = 1) {
  return [x + .23, z + .08, height];
}

function buildStory(level, play) {
  const actors = { ...(play.format === '3x3' ? three : five), ...play.start };
  let positions = actors;
  let holder = play.holder ?? 'A1';
  let time = 0;
  let dribbleUntil = 0;
  const ball = [[0, ...carry(actors[holder])]];
  const motion = [[0, {}]];
  const beats = play.beats.map(beat => {
    const start = time;
    time += beat.seconds ?? 1.65;
    const next = { ...positions, ...beat.move };
    const receiver = beat.to ?? holder;
    if (receiver === holder) {
      ball.push([time, ...carry(next[holder], 1.15)]);
      if (ball.length === motion.length + 1) dribbleUntil = time;
    } else {
      const action = time - start;
      const from = carry(positions[holder], 1.35);
      const target = carry(next[receiver], 1.45);
      ball.push([start + action * .26, ...from]);
      if (beat.bounce) {
        ball.push([start + action * .62, (from[0] + target[0]) / 2, (from[1] + target[1]) / 2, .22]);
      }
      ball.push([time, ...target]);
    }
    holder = receiver;
    positions = next;
    motion.push([time, beat.move]);
    return { start, end: time, holder };
  });

  const shotStart = time;
  const shotRelease = time + .56;
  const [x, z] = positions[holder];
  const high = Math.hypot(x, z - 1.575) > 3.3;
  ball.push([shotRelease, ...carry([x, z], 2.37)],
    [shotRelease + .46, x * .52, 1.575 + (z - 1.575) * .52, high ? 4.6 : 3.38],
    [shotRelease + .92, 0, 1.575, 3.05], [shotRelease + 1.33, 0, 1.575, 1.87]);
  const end = ball.at(-1)[0];
  motion.push([end, {}]);

  const pause = beats[play.focus - 1];
  return {
    id: play.id, title: play.title, format: play.format, level, description: play.description, reference: sources[play.source],
    intro: `Hoy te voy a mostrar ${play.intro}`, actors, motion, ball, dribbleUntil: Math.min(dribbleUntil, play.dribbleUntil ?? time),
    shot: [holder, shotStart, shotRelease, shotRelease + .35],
    chapters: [
      { heading: play.title, tag: 'POSESIÓN COMPLETA', mode: 'play', scene: [0, end], say: play.watch },
      { heading: play.freeze.title, tag: 'PAUSA EN LA DECISIÓN', mode: 'freeze', scene: [pause.end, pause.end],
        who: play.freeze.who, arrows: play.freeze.arrows, say: play.freeze.say },
      { heading: play.replay.title, tag: 'REPETICIÓN LENTA', mode: 'replay', scene: [pause.start, end],
        who: play.replay.who, arrows: play.replay.arrows, say: play.replay.say },
      { heading: play.close.title, tag: 'CLAVE PARA PRACTICAR', mode: 'play', scene: [0, end], say: play.close.say },
    ],
  };
}

module.exports = buildStory;
