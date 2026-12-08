/* Loaded in Chromium after the pinned Three.js build. */
(() => {
  const W = 540;
  const H = 960;
  const T = window.THREE;
  const output = document.createElement('canvas');
  output.width = W;
  output.height = H;
  document.body.append(output);
  const ctx = output.getContext('2d', { alpha: false });
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H, false);
  renderer.setClearColor(0x161411);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.23;

  const clamp = (value, limit = 1) => Math.min(limit, Math.max(0, value));
  const smooth = t => clamp(t) ** 2 * (3 - 2 * clamp(t));
  const pair = (a, b, t) => a.map((value, i) => T.MathUtils.lerp(value, b[i], t));

  function sample(path, time) {
    const next = path.findIndex(frame => frame[0] > time);
    if (next < 0) return path.at(-1).slice(1);
    if (next === 0) return path[0].slice(1);
    const previous = path[next - 1];
    return pair(previous.slice(1), path[next].slice(1), (time - previous[0]) / (path[next][0] - previous[0]));
  }

  function texture(width, height, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    paint(canvas.getContext('2d'));
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }

  const mat = (color, roughness = .77) => new T.MeshStandardMaterial({ color, roughness });
  const sphere = new T.SphereGeometry(1, 16, 12);
  const limbShape = new T.CylinderGeometry(.92, 1, 1, 10);
  const jerseyShape = new T.CylinderGeometry(.84, 1, 1, 12);
  const up = new T.Vector3(0, 1, 0);
  const pivot = new T.Vector3();

  function mesh(group, geometry, material, x, y, z, sx = 1, sy = 1, sz = 1) {
    const result = new T.Mesh(geometry, material);
    result.position.set(x, y, z);
    result.scale.set(sx, sy, sz);
    group.add(result);
    return result;
  }

  function placeLimb(part, a, b, radius) {
    const from = new T.Vector3(...a);
    const to = new T.Vector3(...b);
    pivot.subVectors(to, from);
    part.position.copy(from).lerp(to, .5);
    part.scale.set(radius, pivot.length(), radius);
    part.quaternion.setFromUnitVectors(up, pivot.normalize());
  }

  function createPlayer(scene, id, index) {
    const group = new T.Group();
    scene.add(group);
    const attack = id.startsWith('A');
    const jersey = mat(attack ? 0xe98835 : 0x3d7b91);
    const shorts = mat(attack ? 0x543321 : 0x1b3445);
    const skin = mat([0xa96647, 0xd6986c, 0x7d4b35, 0xe1af88][index % 4]);
    const shoe = mat(attack ? 0xfff0d1 : 0xe1e9e8);
    const dark = mat(0x2b2019);
    const body = mesh(group, jerseyShape, jersey, 0, 1.34, 0, .3, .52, .21);
    const waist = mesh(group, sphere, shorts, 0, 1.02, 0, .265, .205, .169);
    const head = mesh(group, sphere, skin, 0, 1.91, .05, .173, .193, .16);
    const hair = mesh(group, sphere, dark, 0, 2.00, .009, .175, .115, .166);
    const collar = mesh(group, sphere, dark, 0, 1.61, .068, .143, .04, .111);
    const front = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      map: texture(96, 96, draw => {
        draw.fillStyle = attack ? '#23160e' : '#f9f1e5';
        draw.font = 'bold 61px Arial'; draw.textAlign = 'center'; draw.textBaseline = 'middle';
        draw.fillText(id.slice(1), 48, 51);
      }) });
    const number = mesh(group, new T.PlaneGeometry(.3, .3), front, 0, 1.41, .204);
    const limbs = [-1, 1].map(() => ({
      thigh: mesh(group, limbShape, shorts, 0, 0, 0), calf: mesh(group, limbShape, skin, 0, 0, 0),
      shoe: mesh(group, sphere, shoe, 0, 0, 0, .105, .082, .193),
      sleeve: mesh(group, sphere, jersey, 0, 0, 0, .12, .105, .13),
      upperArm: mesh(group, limbShape, skin, 0, 0, 0), forearm: mesh(group, limbShape, skin, 0, 0, 0),
      hand: mesh(group, sphere, skin, 0, 0, 0, .085, .095, .068),
    }));
    const shadow = mesh(scene, new T.PlaneGeometry(1.06, 1.08), new T.MeshBasicMaterial({
      transparent: true, depthWrite: false, map: texture(64, 64, draw => {
        const gradient = draw.createRadialGradient(32, 32, 2, 32, 32, 31);
        gradient.addColorStop(0, 'rgba(29, 14, 8, .43)'); gradient.addColorStop(1, 'rgba(29, 14, 8, 0)');
        draw.fillStyle = gradient; draw.fillRect(0, 0, 64, 64);
      }) }), 0, .02, 0);
    shadow.rotation.x = -Math.PI / 2;
    return { group, body, waist, head, hair, collar, number, limbs, shadow };
  }

  function animatePlayer(player, position, direction, time, pace, lift, hands, defense) {
    const [x, z] = position;
    const stride = .43 * pace;
    const bob = pace * .066 * Math.cos(time * 18);
    player.group.position.set(x, lift, z);
    player.group.rotation.y = Math.atan2(direction[0], direction[1]);
    player.shadow.position.set(x + .12 + lift * .2, .026, z + .15);
    const lower = defense ? -.07 : 0;
    player.body.position.y = 1.34 + bob + lower;
    player.waist.position.y = 1.02 + bob + lower;
    player.head.position.y = 1.91 + bob + lower;
    player.hair.position.y = 2 + bob + lower;
    player.collar.position.y = 1.61 + bob + lower;
    player.number.position.y = 1.41 + bob + lower;
    player.limbs.forEach((parts, index) => {
      const side = index ? 1 : -1;
      const walk = Math.sin(time * 11 + index * Math.PI);
      const knee = [side * (.15 + (defense ? .08 : 0)), .51 + Math.max(0, walk) * .15 * pace, .13 + stride * walk];
      const foot = [side * (defense ? .24 : .17), .085 + Math.max(0, walk) * .24 * pace, .05 + stride * walk];
      placeLimb(parts.thigh, [side * .15, 1.01 + bob + lower, -.02], knee, .112);
      placeLimb(parts.calf, knee, foot, .070);
      parts.shoe.position.set(...foot);
      const shoulder = [side * .26, 1.56 + bob + lower, 0];
      const bent = side * (defense ? .49 : .36);
      const elbow = [bent * (1 - hands * .18), 1.32 + hands * .40 + bob, -stride * walk + .08];
      const hand = [bent * (1 - hands * .49), 1.19 + hands * .98 + bob, .20 - stride * walk * .5];
      parts.sleeve.position.set(...shoulder);
      placeLimb(parts.upperArm, shoulder, elbow, .078);
      placeLimb(parts.forearm, elbow, hand, .057);
      parts.hand.position.set(...hand);
    });
  }

  function createCourt(scene, depth) {
    scene.add(new T.HemisphereLight(0xfff5e6, 0x665955, 2.1));
    const key = new T.DirectionalLight(0xffe1bd, 3.0);
    key.position.set(-3, 8, 1);
    scene.add(key);
    const fill = new T.DirectionalLight(0xcfe7fa, 1.04);
    fill.position.set(9, 4, 8);
    scene.add(fill);

    const base = mesh(scene, new T.PlaneGeometry(27, 24), mat(0x2b2520), 0, -.035, depth / 2);
    base.rotation.x = -Math.PI / 2;
    const woodMap = texture(1024, 1024, draw => {
      draw.fillStyle = '#b57749'; draw.fillRect(0, 0, 1024, 1024);
      for (let row = 0; row < 64; row += 1) {
        for (let col = -1; col < 10; col += 1) {
          const tone = 52 + ((row * 37 + col * 53 + row * col * 3) % 16 + 16) % 16;
          const x = col * 127 + (row % 4) * 31;
          draw.fillStyle = `hsl(28 48% ${tone}%)`;
          draw.fillRect(x, row * 16, 126, 15);
        }
      }
      draw.strokeStyle = '#f9eadb'; draw.lineWidth = 4;
      const x = m => 512 + m * 61;
      const y = m => 25 + m * (974 / depth);
      draw.fillStyle = '#80553d';
      draw.fillRect(x(-2.45), y(0), 4.9 * 61, y(5.8) - y(0));
      draw.strokeRect(x(-7.5), y(0), 15 * 61, y(depth) - y(0));
      draw.strokeRect(x(-2.45), y(0), 4.9 * 61, y(5.8) - y(0));
      draw.beginPath();
      draw.ellipse(x(0), y(5.8), 1.8 * 61, 1.8 * 974 / depth, 0, 0, Math.PI); draw.stroke();
      const join = Math.acos(6.6 / 6.75);
      draw.beginPath();
      const elbow = 1.575 + 6.75 * Math.sin(join);
      draw.moveTo(x(6.6), y(0)); draw.lineTo(x(6.6), y(elbow));
      draw.ellipse(x(0), y(1.575), 6.75 * 61, 6.75 * 974 / depth, 0, join, Math.PI - join);
      draw.lineTo(x(-6.6), y(0)); draw.stroke();
      draw.beginPath(); draw.ellipse(x(0), y(1.575), 1.25 * 61, 1.25 * 974 / depth, 0, 0, Math.PI); draw.stroke();
    });
    // The texture includes a sideline margin (15 game meters within a 16.787 m plane).
    const floor = mesh(scene, new T.PlaneGeometry(1024 / 61, depth * 1024 / 974), new T.MeshStandardMaterial({ map: woodMap, roughness: .72 }), 0, 0, depth / 2);
    floor.rotation.x = -Math.PI / 2;
    const board = mat(0xdde4ed, .6);
    mesh(scene, new T.BoxGeometry(1.78, 1.04, .05), board, 0, 3.55, 1.16);
    const square = mat(0xa76946);
    for (const x of [-.285, .285]) mesh(scene, new T.BoxGeometry(.023, .41, .015), square, x, 3.47, 1.19);
    for (const y of [3.275, 3.675]) mesh(scene, new T.BoxGeometry(.57, .023, .015), square, 0, y, 1.19);
    mesh(scene, new T.BoxGeometry(.23, 3.48, .21), mat(0x443b32), 0, 1.745, .43);
    mesh(scene, new T.BoxGeometry(.22, .16, .78), mat(0x443b32), 0, 3.49, .79);
    const hoop = mesh(scene, new T.TorusGeometry(.225, .026, 8, 26), mat(0xe95724), 0, 3.05, 1.575);
    hoop.rotation.x = -Math.PI / 2;
    const net = new T.LineBasicMaterial({ color: 0xf2dfca });
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      const path = new T.BufferGeometry().setFromPoints([
        new T.Vector3(.225 * Math.cos(a), 3.03, 1.575 + .225 * Math.sin(a)),
        new T.Vector3(.145 * Math.cos(a + .42), 2.68, 1.575 + .145 * Math.sin(a + .42)),
      ]);
      scene.add(new T.Line(path, net));
    }
  }

  const camera = new T.OrthographicCamera(-8.5, 8.5, 15, -15, .1, 85);
  let story, scene, players, paths, basketball, depth, chapters;

  window.basketSetup = (input, timing) => {
    story = input;
    chapters = timing;
    depth = story.format === '3x3' ? 11 : 14;
    scene = new T.Scene();
    createCourt(scene, depth);
    players = Object.fromEntries(Object.keys(story.actors).map((id, i) => [id, createPlayer(scene, id, i)]));
    paths = Object.fromEntries(Object.entries(story.actors).map(([id, origin]) => {
      let here = origin;
      return [id, story.motion.map(([time, positions]) => {
        here = positions[id] ?? here;
        return [time, ...here];
      })];
    }));
    basketball = mesh(scene, sphere, mat(0xd55824, .85), 0, 0, 0, .126, .126, .126);
    const seam = new T.LineBasicMaterial({ color: 0x3c1f14 });
    for (const rotation of [0, Math.PI / 2, Math.PI / 4]) {
      const points = Array.from({length: 48}, (_, i) => new T.Vector3(1.003 * Math.cos(i * Math.PI / 24), 1.003 * Math.sin(i * Math.PI / 24), 0));
      const circle = new T.LineLoop(new T.BufferGeometry().setFromPoints(points), seam);
      circle.rotation.y = rotation;
      basketball.add(circle);
    }
  };

  function view(chapter, t, floorTime) {
    const { mode } = chapter;
    let target = [0, 0, depth * .45];
    let eye = [6, 19, depth + 13];
    let width = 15.8;
    if (mode === 'freeze' || mode === 'variant') {
      eye = [0, 32, target[2] + .02];
      width = 16.3;
    } else if (mode === 'replay') {
      const [x, z] = sample(story.ball, floorTime);
      const close = smooth((t - .3) / .58);
      const [shooter, , release] = story.shot;
      const [shotX, shotZ] = sample(paths[shooter], release);
      const showsShot = chapter.scene[1] >= release;
      const side = showsShot && shotX < -2 ? -1 : 1;
      target = showsShot ? [shotX * .4, .12 * close, 2.35 + shotZ * .34] : [x * .31, .12 * close, z * .40 + 2.6];
      eye = pair([side * 9, 17, 20], [side * 7.5, 13.6, 18.5], close);
      width = T.MathUtils.lerp(13.7, 11.8, close);
    } else {
      target = story.format === '5x5' ? [.65, 0, 5.8] : [0, 0, depth / 2];
      width = 17.4;
      eye = pair([4.5, 21, depth + 13], [9.8, 18, depth + 10.8], smooth(t));
    }
    camera.position.set(...eye);
    camera.lookAt(...target);
    camera.left = -width / 2; camera.right = width / 2;
    camera.top = width * H / W / 2; camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  function screen([x, y, z]) {
    const p = new T.Vector3(x, y, z).project(camera);
    return [(1 + p.x) * W / 2, (1 - p.y) * H / 2];
  }

  function arrow(from, to, color, dashed) {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const distance = Math.hypot(dx, dy);
    if (distance < 31) return;
    const x = dx / distance;
    const y = dy / distance;
    const ax = to[0] - x * 15;
    const ay = to[1] - y * 15;
    ctx.save();
    ctx.strokeStyle = '#20130e'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(from[0] + 14*x, from[1] + 14*y); ctx.lineTo(ax, ay); ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.setLineDash(dashed ? [7, 7] : []); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(ax, ay);
    ctx.lineTo(ax - 13*x - 6*y, ay - 13*y + 6*x); ctx.lineTo(ax - 13*x + 6*y, ay - 13*y - 6*x); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function wrap(text, width) {
    const lines = [''];
    for (const word of text.split(' ')) {
      const last = lines[lines.length - 1];
      const candidate = last ? last + ' ' + word : word;
      if (last && ctx.measureText(candidate).width > width) lines.push(word);
      else lines[lines.length - 1] = candidate;
    }
    return lines;
  }

  function overlay(chapter, time, positions, progress) {
    const shade = ctx.createLinearGradient(0, 0, 0, H);
    shade.addColorStop(0, '#15110f'); shade.addColorStop(.25, 'rgba(21,17,15,0)');
    shade.addColorStop(.72, 'rgba(21,17,15,0)'); shade.addColorStop(1, '#15110f');
    ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#f8a65d'; ctx.font = '700 17px Arial'; ctx.fillText('BASKETIQ  /  TÁCTICA', 29, 47);
    ctx.fillStyle = '#fff0db'; ctx.textAlign = 'right'; ctx.fillText(`${story.format} · ${story.level}`, W - 29, 47); ctx.textAlign = 'left';
    ctx.fillStyle = '#f8a65d'; ctx.font = 'bold 17px Arial'; ctx.fillText(chapter.tag, 29, 93);
    ctx.fillStyle = '#fff0db'; ctx.font = 'bold 40px Arial';
    wrap(chapter.heading, W - 58).forEach((line, i) => ctx.fillText(line, 29, 139 + i * 45));

    for (const [from, to, kind] of chapter.arrows ?? []) {
      const [x1, z1] = from.startsWith('@') ? story.actors[from.slice(1)] : positions[from];
      const [x2, z2] = positions[to];
      const palette = { pass: '#ffc876', help: '#f77b65', cover: '#a1e3d7' };
      arrow(screen([x1, .18, z1]), screen([x2, .18, z2]), palette[kind], kind === 'pass');
    }

    for (const id of chapter.who ?? []) {
      const [x, z] = positions[id];
      const [cx, cy] = screen([x, .05, z]);
      ctx.strokeStyle = id.startsWith('A') ? '#ffc876' : '#98e2e0';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(cx, cy, 19, 12, 0, 0, Math.PI * 2); ctx.stroke();
      const [headX, headY] = screen([x, 2.13, z]);
      ctx.font = 'bold 16px Arial';
      ctx.fillStyle = '#201710'; ctx.fillRect(headX - 17, headY - 23, 34, 23);
      ctx.fillStyle = '#fff2dd'; ctx.textAlign = 'center'; ctx.fillText(id, headX, headY - 6); ctx.textAlign = 'left';
    }

    let elapsed = 0;
    const caption = chapter.captions.find(item => { elapsed += item.seconds; return time < elapsed; }) ?? chapter.captions.at(-1);
    ctx.fillStyle = 'rgba(19, 15, 12, .92)';
    ctx.beginPath(); ctx.roundRect(28, 784, W - 56, 116, 12); ctx.fill();
    ctx.font = '600 24px Arial'; ctx.fillStyle = '#fff4e6'; ctx.textAlign = 'center';
    const lines = wrap(caption.text, W - 93);
    lines.forEach((line, i) => ctx.fillText(line, W / 2, 842 + 27 * (i - (lines.length - 1) / 2)));
    ctx.textAlign = 'left';
    ctx.fillStyle = '#554033'; ctx.fillRect(29, 930, W - 58, 4);
    ctx.fillStyle = '#f8a65d'; ctx.fillRect(29, 930, (W - 58) * progress, 4);
  }

  window.basketFrame = seconds => {
    let start = 0;
    const chapter = chapters.find(item => {
      if (seconds < start + item.seconds) return true;
      start += item.seconds;
      return false;
    }) ?? chapters.at(-1);
    const time = clamp(seconds - start, chapter.seconds);
    const t = time / chapter.seconds;
    const replayTime = Math.min(chapter.seconds * .88, Math.max(2.2, (chapter.scene[1] - chapter.scene[0]) / .92));
    const paused = chapter.mode === 'freeze' || chapter.mode === 'intro';
    const move = paused ? 0 : chapter.mode === 'play' ? clamp((time - chapter.seconds * .06) / replayTime) : clamp(t / .9);
    const floorTime = T.MathUtils.lerp(...chapter.scene, move);
    const currentPaths = chapter.mode === 'variant' ? { ...paths, ...story.variants } : paths;
    const positions = Object.fromEntries(Object.entries(currentPaths).map(([id, path]) => [id, sample(path, floorTime)]));
    const state = sample(story.ball, floorTime);
    const [shooter, loads, release, land] = story.shot;
    const motionTime = paused ? floorTime : time + floorTime;
    for (const [id, player] of Object.entries(players)) {
      const position = positions[id];
      const next = sample(currentPaths[id], floorTime + .08);
      const pace = clamp(Math.hypot(next[0] - position[0], next[1] - position[1]) * 5.7);
      const aiming = id === shooter && floorTime >= loads && floorTime <= land + .35;
      const direction = pace > .1 && !aiming ? [next[0] - position[0], next[1] - position[1]] :
        id.startsWith('D') ? [state[0] - position[0], state[1] - position[1]] : [-position[0], 1.575 - position[1]];
      const shooting = aiming ? smooth((floorTime - loads) / (release - loads)) : 0;
      const lift = aiming ? .36 * Math.sin(Math.PI * clamp((floorTime - loads) / (land - loads))) : 0;
      const hands = aiming ? shooting : id.startsWith('D') ? .32 : .16;
      animatePlayer(player, position, direction, motionTime, pace, lift, hands, id.startsWith('D'));
    }
    const bounce = floorTime < story.dribbleUntil ? Math.abs(Math.sin(floorTime * 11.7)) * .63 : 0;
    basketball.position.set(state[0], Math.max(.15, state[2] - bounce), state[1]);
    basketball.rotation.y = floorTime * 7;
    view(chapter, t, floorTime);
    renderer.render(scene, camera);
    ctx.drawImage(renderer.domElement, 0, 0);
    const duration = chapters.reduce((sum, item) => sum + item.seconds, 0);
    overlay(chapter, time, positions, seconds / duration);
    return output.toDataURL('image/jpeg', .88).split(',')[1];
  };
})();
