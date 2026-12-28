// The 3D set for Find your lever: one shop, one robot, one lever and whatever is on the roof.
import {THREE, COLORS, FONT, POSES, createStage, loadRobot, loadFont, toy, helper, tree} from '../../kit/nexlevr-kit.js';

const CALM = matchMedia('(prefers-reduced-motion:reduce)');
const SKY = {hello: COLORS.sky, name: COLORS.sky, kind: COLORS.pink, picks: COLORS.coral, hours: COLORS.violet, plan: COLORS.yellow};
const GROUND = {hello: '#8FCB7E', name: '#8FCB7E', kind: '#F6D9A8', picks: '#F6D9A8', hours: '#C9B8F0', plan: '#F6C982'};
const SHOP = {x: -1.2, size: 1.15}, ROOF = 1.92, LEVER = {x: 2.15, z: -0.1};
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;

/** Words on a flat plate that can be rewritten. */
function plate(width, height, {background, color, size}) {
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d'), k = 300;
  canvas.width = width * k;
  canvas.height = height * k;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({map: texture, roughness: 0.6}));
  let now;
  mesh.write = (left, right = '') => {
    if (now === (now = `${left}|${right}`)) return;
    pen.fillStyle = background;
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.fillStyle = color;
    pen.textBaseline = 'middle';
    pen.font = `700 ${size * k}px ${FONT}`;
    const y = canvas.height * 0.54, edge = canvas.height * 0.32;
    if (right) {
      const gap = pen.measureText(right).width + edge * 2.6;
      pen.textAlign = 'left'; pen.fillText(left, edge, y, canvas.width - gap);
      pen.textAlign = 'right'; pen.fillText(right, canvas.width - edge, y);
    } else {
      const long = pen.measureText(left).width / (canvas.width * 0.9);
      if (long > 1) pen.font = `700 ${size * k / Math.min(long, 1.9)}px ${FONT}`; // smaller first, squeezed only if it must be
      pen.textAlign = 'center'; pen.fillText(left, canvas.width / 2, y, canvas.width * 0.9);
    }
    texture.needsUpdate = true;
  };
  return mesh;
}

/** The visitor's shop, with a big signboard, a flat roof and a face that can worry. */
function buildShop() {
  const root = new THREE.Group(), looks = {};
  for (const painted of [false, true]) {
    const wall = painted ? COLORS.cream : COLORS.grey, trim = painted ? COLORS.red : '#8C857B', stripe = painted ? '#FFFAF0' : '#C3BCB0';
    looks[painted] = toy(t => {
      t.box(1.34, 1.72, 1.08, 0, 0.12, 0, wall, {round: 0.1});
      for (const x of [-0.36, 0.36]) t.ball(0.17, x, 0.1, 0.12, COLORS.black, {scale: [1, 0.62, 1.35]});
      for (const x of [-0.31, 0.31]) t.box(0.46, 0.54, 0.08, x, 0.51, 0.52, COLORS.black, {round: 0.12});
      for (let i = 0; i < 6; i++) t.box(0.24, 0.06, 0.44, -0.6 + i * 0.24, 1.14, 0.68, i % 2 ? stripe : trim, {tipX: 0.5, round: 0.02});
      t.box(1.62, 0.52, 0.12, 0, 1.3, 0.54, painted ? COLORS.red : '#6F675C', {round: 0.05});
      t.box(1.46, 0.1, 1.2, 0, 1.82, 0, trim, {round: 0.04});
    });
    root.add(looks[painted]);
  }
  const signs = {
    true: plate(1.5, 0.4, {background: COLORS.red, color: COLORS.cream, size: 0.3}),
    false: plate(1.5, 0.4, {background: '#6F675C', color: '#FBEEDA', size: 0.3}),
  };
  const eyes = [-0.31, 0.31].map(x => { const eye = toy(t => t.ball(0.1, 0, 0, 0, '#FFF0D0', {scale: [1, 1.6, 0.35], finish: 'glowing'})); eye.position.set(x, 0.78, 0.565); return eye; });
  const curve = flip => { const m = toy(t => t.shape(new THREE.TorusGeometry(0.13, 0.032, 10, 24, Math.PI), 0, 0, 0, COLORS.black, {tipZ: flip ? 0 : Math.PI})); m.position.set(0, flip ? 0.31 : 0.42, 0.55); return m; };
  const smile = curve(false), worry = curve(true);
  for (const sign of Object.values(signs)) { sign.position.set(0, 1.56, 0.603); root.add(sign); }
  root.add(...eyes, smile, worry);
  return {
    root, eyes,
    sign: words => Object.values(signs).forEach(s => s.write(words)),
    paint(on) { for (const key of ['true', 'false']) looks[key].visible = signs[key].visible = key === String(on); },
    mood(sad) { smile.visible = !sad; worry.visible = sad; },
  };
}

/** One job on the roof. It gets taller as the hours go up. */
function buildCrate(text) {
  const root = new THREE.Group(), tag = plate(1.12, 0.25, {background: COLORS.cream, color: COLORS.black, size: 0.168});
  let box, tall = 0;
  root.add(tag);
  const crate = {
    root, y: 0, speed: 0, rest: 0, lean: 0, flying: false, landed: false,
    get tall() { return tall; },
    set(hours) {
      tag.write(text, `${hours}h`);
      const next = 0.32 + hours * 0.024;
      if (next === tall) return;
      tall = next;
      if (box) { root.remove(box); box.children.forEach(mesh => mesh.geometry.dispose()); }
      box = toy(t => {
        t.box(1.3, tall, 0.96, 0, 0, 0, COLORS.black, {round: 0.05, finish: 'shiny'});
        for (const x of [-0.6, 0.6]) t.box(0.07, tall + 0.012, 0.99, x, -0.006, 0, COLORS.red, {round: 0.02});
      });
      root.add(box);
      tag.position.set(0, tall / 2, 0.487);
    },
  };
  return crate;
}

export async function createScene(canvas, onLoad) {
  const probe = document.createElement('canvas');
  if (!probe.getContext('webgl2')) throw new Error('no WebGL');
  await loadFont();
  const robot = await loadRobot('../../assets/robot.glb', onLoad);

  const stage = createStage(canvas, {sky: SKY.hello, ground: GROUND.hello, view: {height: 5, horizon: 0.17}});
  const {actors} = stage;
  Object.assign(stage.sun.shadow.camera, {left: -5, right: 5, top: 7, bottom: -4});
  stage.sun.shadow.camera.updateProjectionMatrix();

  const shop = buildShop();
  stage.put(shop.root, {x: SHOP.x, size: SHOP.size, turn: 0.2});
  const roof = new THREE.Group();
  shop.root.parent.add(roof);

  stage.put(robot.root, {x: 0, z: 0.1});
  const lever = robot.lever({pull: 0}), arm = lever.getObjectByName('lever_pull'), armRest = arm.quaternion.clone();
  let knob;
  lever.traverse(part => { if (part.name === 'lever_knob') knob = part; });
  stage.put(lever, {...LEVER, turn: -1.12, size: 1.05});
  const mate = helper();
  stage.put(mate, {x: 0.28, z: 1.15, size: 1.5, turn: -0.15});
  mate.scale.setScalar(0.001);
  for (const [x, z, size] of [[-4.6, -5, 1.1], [-3.6, -6.4, 0.9], [4.7, -5.5, 1.15], [5.9, -4.4, 0.85]]) stage.put(tree(), {x, z, size});

  const bits = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.02, 0.16), new THREE.MeshStandardMaterial({roughness: 0.5}), 110);
  const paper = Array.from({length: 110}, (_, i) => { bits.setColorAt(i, new THREE.Color([COLORS.red, COLORS.cream, COLORS.black, COLORS.blue, COLORS.pink][i % 5])); return {at: new THREE.Vector3(), by: new THREE.Vector3(), spin: Math.random() * 9}; });
  bits.visible = false;
  bits.frustumCulled = false;
  stage.scene.add(bits);

  // ---- what is going on right now
  const want = {step: 'hello', sign: 'YOU', crates: [], first: null};
  const crates = new Map();
  const live = {height: 5, x: 0, pull: 0, grip: 0, robotX: 0.72, robotZ: 0, turn: 0, squash: 0, squashSpeed: 0, party: 0, hop: 0, mate: 0, lever: 0, wow: 0};
  const pose = {}, sky = new THREE.Color(SKY.hello), ground = new THREE.Color(GROUND.hello);
  let clock = 0, freed = null, tweens = [], still = true;
  const hands = [new THREE.Vector3(), new THREE.Vector3()], ball = new THREE.Vector3(), spin = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), dummy = new THREE.Object3D();

  /** Runs something from 0 to 1. With reduced motion it jumps to the end. */
  const run = (delay, time, step) => new Promise(done => { if (CALM.matches) { step(1); done(); } else tweens.push({at: clock + delay, time, step, done}); });

  function update(next) {
    Object.assign(want, next);
    shop.sign(want.sign);
    if (want.step !== 'plan' && freed) reset();
    const wanted = new Set(want.crates.map(c => c.id));
    for (const [id, crate] of crates) if (!wanted.has(id)) { roof.remove(crate.root); crate.root.removeFromParent(); crates.delete(id); }
    want.crates.forEach((c, i) => {
      let crate = crates.get(c.id);
      if (!crate) {
        crate = buildCrate(c.text);
        crate.y = CALM.matches ? 0 : 5.4;
        crate.lean = [0.05, -0.07, 0.04][i];
        crates.set(c.id, crate);
        roof.add(crate.root);
        live.wow = 0.9;
      }
      crate.set(c.hours);
    });
    if (want.step === 'plan' && !freed && want.first) finish(want.first);
    shop.paint(want.step === 'plan' || want.step === 'hello' ? want.step === 'plan' : false);
    shop.mood(want.step !== 'plan' && want.crates.length > 0);
    wake();
  }

  function reset() {
    const crate = crates.get(freed);
    if (crate) { crate.flying = false; roof.add(crate.root); crate.root.scale.setScalar(1); }
    freed = null;
    Object.assign(live, {pull: 0, grip: 0, mate: 0, party: 0});
    bits.visible = false;
    tweens = [];
  }

  /** Straight to the end state, for a page that opens on the plan. */
  function finish(id) {
    freed = id;
    Object.assign(live, {pull: 1, grip: 0, mate: 1});
    const crate = crates.get(id);
    if (crate) carry(crate, 1);
  }

  /** Moves a crate from the roof to the helper's head. t: 0 to 1. */
  const from = new THREE.Vector3(), to = new THREE.Vector3();
  function carry(crate, t) {
    if (!crate.flying) {
      crate.flying = true;
      crate.root.getWorldPosition(from);
      actors.add(crate.root);
    }
    mate.parent.updateMatrixWorld(true);
    to.set(0, 0.8, 0).applyMatrix4(mate.parent.matrixWorld);
    crate.root.position.lerpVectors(from, to, t);
    crate.root.position.y += Math.sin(Math.PI * t) * 1.5;
    crate.root.scale.setScalar(mix(SHOP.size, 0.74, t));
    crate.root.rotation.set(0, mix(0.2, -0.15, t) + t * Math.PI * 2, Math.sin(Math.PI * t) * 0.5);
  }

  async function pull(id) {
    if (freed) return;
    freed = id;
    const crate = crates.get(id);
    run(0, 0.5, t => { live.grip = ease(t); });
    await run(0.45, 0.75, t => { live.pull = ease(t); });
    if (!crate) return;
    sky.set(SKY.plan);
    ground.set(GROUND.plan);
    want.step = 'plan';
    shop.paint(true);
    shop.mood(false);
    live.squashSpeed = 2.6;
    party();
    run(0, 0.45, t => { live.mate = 1 + Math.sin(t * Math.PI) * 0.35 * (1 - t) - (1 - t) ** 3; });
    run(0.35, 0.4, t => { live.grip = 1 - ease(t); });
    await run(0, 1, t => carry(crate, ease(t)));
    live.hop = 1;
    await run(0.15, 0.55, () => {});
  }

  function party() {
    if (CALM.matches) return;
    bits.visible = true;
    live.party = 3;
    for (const p of paper) {
      p.at.set(SHOP.x + (Math.random() - 0.5), 2.3, 0.4);
      p.by.set((Math.random() - 0.4) * 5, 3 + Math.random() * 4.5, (Math.random() - 0.3) * 3.5);
    }
  }

  // ---- every frame
  function moodPose() {
    if (live.hop > 0) return {...POSES.cheer, jump: Math.abs(Math.sin(clock * 6)) * 0.3};
    if (live.grip > 0.2) return {...POSES.hang, jump: 0, eyes: live.pull > 0.4 ? [1.15, 0.5] : [1.1, 1.1]};
    if (live.wow > 0) return {armR: 40, armL: 40, liftR: 60, liftL: 60, nod: -16, head: -6, eyes: [1.25, 1.35], lean: -5};
    const sway = Math.sin(clock * 1.6);
    return {
      hello: {...POSES.wave, tiltR: Math.sin(clock * 8) * 15, head: sway * 4},
      name: {...POSES.curious, head: -8, nod: 4 + sway * 3},
      kind: {...POSES.listen, nod: 6 + sway * 4},
      picks: {...POSES.curious, nod: -10 + sway * 2, head: -4},
      hours: {...POSES.present, liftR: 0, liftL: 82, twistL: -20, nod: -6 + sway * 3},
      plan: {...POSES.wave, tiltR: Math.sin(clock * 7) * 12, liftL: 8, nod: sway * 3},
    }[want.step];
  }

  function frame(dt) {
    clock += dt;
    tweens = tweens.filter(tw => {
      if (clock < tw.at) return true;
      const t = Math.min(1, (clock - tw.at) / tw.time);
      tw.step(t);
      if (t === 1) tw.done();
      return t < 1;
    });
    const quick = CALM.matches ? 1 : 1 - Math.exp(-dt * 9), slow = CALM.matches ? 1 : 1 - Math.exp(-dt * 4);
    live.wow = Math.max(0, live.wow - dt);
    live.hop = Math.max(0, live.hop - dt);

    // the pile
    let top = 0, load = 0;
    const list = want.crates.map(c => crates.get(c.id)).filter(c => c && !c.flying);
    list.forEach((crate, i) => {
      if (crate.y > top + 0.001 || crate.speed) {
        crate.speed -= 26 * dt;
        crate.y += crate.speed * dt;
        if (crate.y <= top) {
          if (crate.speed < -2) live.squashSpeed -= Math.min(2.4, crate.speed * -0.22);
          crate.y = top;
          crate.speed = crate.speed < -3 ? crate.speed * -0.24 : 0;
          crate.landed = true;
        }
      }
      if (crate.y < top) crate.y = top;
      if (CALM.matches) { crate.y = top; crate.speed = 0; }
      crate.root.position.set(crate.lean, crate.y, 0);
      crate.root.rotation.set(0, crate.lean * 1.6, Math.sin(clock * 1.7 + i) * 0.006 * i);
      crate.root.scale.setScalar(1);
      top += crate.tall;
    });
    want.crates.forEach(c => { if (!crates.get(c.id)?.flying) load += c.hours; });

    // the shop gives way under the load, then springs back
    const give = -Math.min(0.2, load * 0.0055);
    live.squashSpeed += ((give - live.squash) * 190 - live.squashSpeed * 13) * dt;
    live.squash = CALM.matches ? give : live.squash + live.squashSpeed * dt;
    const s = live.squash;
    shop.root.scale.set(1 - s * 0.45, 1 + s, 1 - s * 0.45);
    roof.position.y = ROOF * (1 + s);
    roof.rotation.y = 0.2;
    const blink = clock % 4.3 < 0.13 ? 0.1 : 1;
    shop.eyes.forEach(eye => { eye.scale.y = blink * (want.step === 'plan' ? 1 : mix(1, 0.42, Math.min(1, load / 40))); });

    // the lever
    const near = ['hours', 'plan'].includes(want.step) ? 1 : 0;
    live.lever += (near - live.lever) * slow;
    lever.scale.setScalar(Math.max(0.001, live.lever));
    arm.quaternion.copy(armRest).multiply(spin.setFromAxisAngle(X, mix(22, 72, live.pull) * Math.PI / 180));

    // the robot
    const target = moodPose();
    for (const key of new Set([...Object.keys(pose), ...Object.keys(target)])) {
      if (key === 'eyes') continue;
      pose[key] = mix(pose[key] ?? 0, target[key] ?? 0, quick);
    }
    const [ew, eh] = target.eyes ?? [1, 1], shut = (clock + 1.7) % 3.7 < 0.12 ? 0.1 : 1;
    pose.eyes = [mix(pose.eyes?.[0] ?? 1, ew, quick), mix(pose.wide ?? 1, eh, quick)];
    pose.wide = pose.eyes[1];
    robot.pose({...pose, eyes: [pose.eyes[0], pose.eyes[1] * shut]});
    const home = {hello: 0.78, name: 0.78, kind: 0.78, picks: 0.92, hours: 0.72, plan: 1.62}[want.step];
    const face = live.grip > 0.05 ? 1.2 : {hello: -0.12, name: -0.75, kind: -0.1, picks: -0.62, hours: 0.12, plan: -0.28}[want.step];
    live.robotX += (home - live.robotX) * slow;
    live.turn += (face - live.turn) * quick;
    robot.root.rotation.y = live.turn;
    live.robotZ += ((want.step === 'plan' ? 1.15 : 0) - live.robotZ) * slow;
    robot.root.position.set(live.robotX, 0, live.robotZ);
    if (live.grip > 0) { // his hands stay on the red ball, wherever it goes
      robot.root.updateWorldMatrix(true, true);
      lever.updateWorldMatrix(true, true);
      robot.joints.left_hand_tilt.getWorldPosition(hands[0]);
      robot.joints.right_hand_tilt.getWorldPosition(hands[1]);
      new THREE.Box3().setFromObject(knob).getCenter(ball);
      const mid = hands[0].add(hands[1]).multiplyScalar(0.5);
      robot.root.position.x += (ball.x - 0.2 - mid.x) * live.grip;
      robot.root.position.y += Math.max(0, ball.y - mid.y) * live.grip;
      robot.root.position.z += (ball.z - mid.z) * live.grip;
    }

    // the helper
    mate.scale.setScalar(Math.max(0.001, live.mate));
    mate.position.y = want.step === 'plan' && live.mate >= 1 && !CALM.matches ? Math.abs(Math.sin(clock * 3)) * 0.035 : 0;
    const carried = freed && crates.get(freed);
    if (carried?.flying && !tweens.length) carried.root.position.y = to.y + mate.position.y * 1.5;

    // paper
    if (bits.visible) {
      live.party -= dt;
      paper.forEach((p, i) => {
        p.by.y -= 7.5 * dt;
        p.by.multiplyScalar(1 - 0.9 * dt);
        p.at.addScaledVector(p.by, dt);
        dummy.position.copy(p.at);
        dummy.rotation.set(clock * p.spin, p.spin, clock * 3 + p.spin);
        dummy.scale.setScalar(Math.max(0.001, Math.min(1, live.party)));
        dummy.updateMatrix();
        bits.setMatrixAt(i, dummy.matrix);
      });
      bits.instanceMatrix.needsUpdate = true;
      if (live.party <= 0) bits.visible = false;
    }

    // the frame: as close as it can be with everything in it
    sky.lerp(new THREE.Color(SKY[want.step]), slow);
    ground.lerp(new THREE.Color(GROUND[want.step]), slow);
    stage.scene.background.copy(sky);
    stage.fill.color.copy(sky);
    stage.ground.material.color.copy(ground);
    const wide = near ? [-2.35, 3.05] : [-2.4, 1.95], aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    const pile = (ROOF + list.reduce((sum, crate) => sum + crate.tall, 0)) * SHOP.size;
    const tall = want.step === 'hours' ? 3.2 : 2.5, room = canvas.clientHeight < 460 && ['picks', 'hours'].includes(want.step) ? 0.23 : 0.15;
    const need = Math.max((wide[1] - wide[0]) / aspect, Math.max(tall, pile) / (1 - 0.17 - room));
    live.height += (need - live.height) * slow;
    live.x += ((wide[0] + wide[1]) / 2 - live.x) * slow;
    stage.view.height = live.height;
    stage.view.x = live.x;
  }

  // ---- drawing, only while someone can see it
  let last = 0, seen = true, looping = false;
  function fit() {
    const ratio = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio);
    if (w && h) { stage.setSize(w, h); wake(); }
  }
  function tick(now) {
    if (!seen || document.hidden || busy) { looping = false; return; }
    // Small steps keep the bounces steady. A slow phone takes several per picture, so nothing plays in slow motion.
    for (let left = Math.min(0.4, (now - last) / 1000 || 0.016); left > 0.001; left -= 0.04) frame(Math.min(0.04, left));
    last = now;
    stage.render();
    if (CALM.matches && still) { looping = false; return; }
    requestAnimationFrame(tick);
  }
  function wake() { if (!looping && !window.__hold) { looping = true; last = performance.now(); requestAnimationFrame(tick); } }
  let busy = false;
  const sizes = new ResizeObserver(fit), sight = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; if (seen) wake(); });
  sizes.observe(canvas);
  sight.observe(canvas);
  document.addEventListener('visibilitychange', wake);
  CALM.addEventListener?.('change', wake);
  canvas.addEventListener('pointerdown', () => { if (!live.grip) { live.hop = 1; wake(); } });

  /** A finished 1080 x 1350 picture: their shop, their words. */
  async function card({headline, line}) {
    busy = true;
    const keep = {...stage.view}, w = 1080, h = 1350;
    stage.setSize(w, h);
    Object.assign(stage.view, {height: 6.9, x: 0.35, horizon: 0.13});
    const bitsWere = bits.visible;
    bits.visible = false;
    stage.render();
    const out = document.createElement('canvas'), pen = out.getContext('2d');
    out.width = w;
    out.height = h;
    pen.drawImage(canvas, 0, 0);
    pen.fillStyle = COLORS.black;
    pen.textBaseline = 'alphabetic';
    pen.letterSpacing = '-4px';
    pen.font = `700 108px ${FONT}`;
    const wrap = limit => headline.split(' ').reduce((all, word) => {
      const joined = `${all.at(-1)} ${word}`;
      return all.length && pen.measureText(joined).width <= limit ? [...all.slice(0, -1), joined] : [...all, word];
    }, []);
    let lines = wrap(w - 144); // then narrow it while the line count holds, so no word is left alone
    for (let limit = w - 164; limit > 400 && wrap(limit).length === lines.length; limit -= 20) lines = wrap(limit);
    lines.forEach((text, i) => pen.fillText(text, 72, 168 + i * 110, w - 144));
    pen.letterSpacing = '0px';
    pen.font = `500 44px ${FONT}`;
    pen.fillText(line, 72, 168 + lines.length * 110 - 20);
    pen.font = `700 32px ${FONT}`;
    pen.fillText('Find your lever', 72, h - 60);
    pen.textAlign = 'right';
    pen.fillText('nexlevr.janeeshp.com', w - 72, h - 60);
    Object.assign(stage.view, keep);
    bits.visible = bitsWere;
    busy = false;
    fit();
    stage.render();
    return out.toDataURL('image/jpeg', 0.92);
  }

  fit();
  for (let i = 0; i < 40; i++) frame(0.04);
  const scene = {update, pull, card};
  // For automated tests only: set window.__shots and window.__hold before loading to step the frames by hand.
  if (window.__shots) window.__set = {...scene, frame, stage, live, want, crates, fit, knob};
  return scene;
}
