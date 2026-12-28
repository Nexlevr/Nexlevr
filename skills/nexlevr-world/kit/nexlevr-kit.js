// Nexlevr kit: the robot, his friends and a toy world, ready to pose.
// Needs three.js 0.187 through an import map. See ../examples/scene-maker/index.html for a working page.
//
//   const stage = createStage(canvas, {sky: '#8ED0F2', ground: '#FFD548'});
//   const robot = await loadRobot('../../assets/robot.glb');
//   stage.put(robot.root, {x: -0.8, turn: 0.7});
//   robot.pose('wave');
//   stage.put(helper(), {x: 1.1, turn: -0.85, size: 1.75});
//   stage.render();
//
// Units: the robot is about 2.3 tall. x is right, y is up, z is toward the viewer. turn is in radians.

import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export {THREE};

/** Official brand colours first, then the toy-world colours. */
export const COLORS = {
  red: '#DC1411', black: '#13110F', cream: '#FBEEDA', white: '#FFFFFF',
  yellow: '#FBCC00', blue: '#2A63E8', sky: '#8ED0F2', coral: '#FF9F66', pink: '#FF9DB0',
  violet: '#93A4EE', green: '#7DBB6C', sand: '#F1D9B5', night: '#0B1230', grey: '#A9A297',
};

export const FONT = '"Space Grotesk", Arial, sans-serif';

const PLANET = 18; // radius of the ground. Everything stands on a gentle curve.
const rad = degrees => degrees * Math.PI / 180;

// ---------------------------------------------------------------- stage

/** A camera, soft sunlight, a flat sky and a curved ground. */
export function createStage(canvas, options = {}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  renderer.toneMapping = THREE.NeutralToneMapping; // keeps the reds true
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;

  const sun = new THREE.DirectionalLight('#FFF1DA', 2.7);
  sun.position.set(-9, 17, 15);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(2048);
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.0006;
  sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, {left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 60});
  const fill = new THREE.HemisphereLight('#FFFFFF', '#D9B48F', 0.62);

  const ground = new THREE.Mesh(
    new THREE.SphereGeometry(PLANET, 160, 120),
    new THREE.MeshStandardMaterial({roughness: 0.85}),
  );
  ground.position.y = -PLANET;
  ground.receiveShadow = true;

  const actors = new THREE.Group();
  scene.add(sun, sun.target, fill, ground, actors);

  const camera = new THREE.PerspectiveCamera(26, 0.8, 0.5, 200);
  const view = {height: 6.2, horizon: 0.17, tilt: 5, x: 0, ...options.view};
  const size = {width: 1080, height: 1350};

  const stage = {
    THREE, scene, camera, renderer, actors, sun, fill, ground, view,

    setSky(color) {
      scene.background = new THREE.Color(color);
      fill.color.set(color);
      return stage;
    },

    /** Pass null for no ground. */
    setGround(color) {
      ground.visible = Boolean(color);
      if (color) ground.material.color.set(color);
      return stage;
    },

    /** Output size in pixels. */
    setSize(width, height) {
      Object.assign(size, {width, height});
      renderer.setPixelRatio(1);
      renderer.setSize(width, height, false);
      return stage;
    },

    /** Stand something on the ground. Returns it, so you can keep animating it. */
    put(object, {x = 0, y = 0, z = 0, turn = 0, size: scale = 1} = {}) {
      const spot = new THREE.Group();
      spot.matrixAutoUpdate = false;
      spot.matrix
        .makeTranslation(0, -PLANET, 0)
        .multiply(new THREE.Matrix4().makeRotationZ(-x / PLANET))
        .multiply(new THREE.Matrix4().makeRotationX(z / PLANET))
        .multiply(new THREE.Matrix4().makeTranslation(0, PLANET + y, 0))
        .multiply(new THREE.Matrix4().makeRotationY(turn))
        .multiply(new THREE.Matrix4().makeScale(scale, scale, scale));
      if (object.parent) object.parent.remove(object);
      spot.add(object);
      actors.add(spot);
      return object;
    },

    /** Take everything off the stage. */
    clear() {
      actors.clear();
      return stage;
    },

    /** view.height: how much you see, in units. view.horizon: where the ground sits, 0 to 1 from the bottom. */
    render() {
      const distance = view.height / (2 * Math.tan(rad(camera.fov / 2)));
      const target = new THREE.Vector3(view.x, view.height * (0.5 - view.horizon), 0);
      camera.aspect = size.width / size.height;
      camera.position.set(
        target.x,
        target.y + distance * Math.sin(rad(view.tilt)),
        distance * Math.cos(rad(view.tilt)),
      );
      camera.lookAt(target);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      return stage;
    },

    /** The current picture as a PNG data URL. */
    picture() {
      stage.render();
      return canvas.toDataURL('image/png');
    },
  };

  return stage
    .setSize(options.width ?? 1080, options.height ?? 1350)
    .setSky(options.sky ?? COLORS.yellow)
    .setGround(options.ground === undefined ? COLORS.sand : options.ground);
}

// ---------------------------------------------------------------- the robot

/**
 * Joint angles in degrees. Everything you leave out is 0.
 * armR / armL: swing forward (+) or back (-).   liftR / liftL: raise to the side, 0 to 105.
 * twistR / twistL, tiltR / tiltL: turn and tip the hand.   head: turn.   nod: + looks down.
 * hipR / hipL: + swings the leg back, - forward.   kneeR / kneeL: bend, 0 or more.
 * lean: whole body forward.   jump: off the ground, in units.   eyes: [width, height], 1 is normal.
 */
export const POSES = {
  stand: {},
  wave: {liftR: 104, twistR: 90, tiltR: 12, head: 4, nod: -4},
  cheer: {liftR: 104, liftL: 104, twistR: 90, twistL: 90, jump: 0.25, eyes: [1.12, 0.62]},
  present: {liftR: 80, twistR: -20, head: 10},
  welcome: {liftR: 58, liftL: 58, twistR: 40, twistL: 40, nod: 6, eyes: [1, 1.08]},
  balance: {liftR: 82, liftL: 82, twistR: -10, twistL: -10, nod: -3},
  listen: {armR: 62, liftR: 10, nod: 10, head: 10, lean: 3},
  curious: {armR: 46, armL: 34, liftR: 12, liftL: 12, nod: 9, eyes: [1.12, 1.18], lean: 4},
  reach: {armL: 88, armR: 8, nod: 10, lean: 4},
  walk: {armR: -34, armL: 36, liftR: 8, liftL: 8, hipR: 28, kneeR: 43, hipL: -36, kneeL: 6, lean: 5, nod: -6},
  hang: {armR: 104, armL: 104, hipL: -29, kneeL: 52, hipR: 6, kneeR: 57, jump: 0.5, lean: -7, nod: -8, eyes: [1.14, 0.62]},
  sleepy: {nod: 16, head: 8, eyes: [1.05, 0.08]},
};

const JOINTS = {
  head: 'head_turn',
  armR: 'right_arm_swing', liftR: 'right_arm_lift', twistR: 'right_hand_twist', tiltR: 'right_hand_tilt',
  armL: 'left_arm_swing', liftL: 'left_arm_lift', twistL: 'left_hand_twist', tiltL: 'left_hand_tilt',
};

/** Loads the real mascot. One call gives you him and the lever that belongs to him. */
export async function loadRobot(url, onProgress) {
  const file = await new GLTFLoader().loadAsync(url, event => onProgress?.(event.total ? event.loaded / event.total : 0));
  const model = file.scene.getObjectByName('robot');

  const paint = (color, extra) => new THREE.MeshPhysicalMaterial({color, vertexColors: true, ...extra});
  const shell = paint(COLORS.red, {roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06});
  const joint = paint('#1B1A1C', {roughness: 0.5});
  const cloth = paint('#1B1A1D', {roughness: 0.92, sheen: 0.7, sheenRoughness: 0.5, sheenColor: new THREE.Color('#8D8791')});
  const white = paint('#F4EFE4', {roughness: 0.55});
  const glass = paint('#050506', {roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02});
  const light = new THREE.MeshBasicMaterial({color: '#FFF0D0', toneMapped: false});

  const joints = {}, rest = {}, eyes = [];
  model.traverse(part => {
    if (part.userData.axis) { joints[part.name] = part; rest[part.name] = part.quaternion.clone(); }
    if (!part.isMesh) return;
    const name = part.name;
    part.castShadow = part.receiveShadow = true;
    if (/^eye_/.test(name)) part.material = light;
    else if (name === 'visor') part.material = glass;
    else if (/hoodie|sleeve/.test(name)) part.material = cloth;
    else if (/sneaker|strings|^anchor$/.test(name)) part.material = white;
    else if (/ear_|pin_|ring_|knuckles|knee/.test(name)) part.material = joint;
    else part.material = shell;
    if (/^eye_[02]$/.test(name)) { part.userData.size = part.scale.clone(); eyes.push(part); }
  });

  // Hips and knees: the legs hang from two hinges each.
  const legs = {};
  for (const [side, x] of [['left', -0.24], ['right', 0.24]]) {
    const hip = new THREE.Group(), knee = new THREE.Group();
    hip.position.set(x, 0.93, 0);
    knee.position.set(0, -0.235, 0);
    hip.add(knee);
    model.add(hip);
    const hang = (name, parent, y) => {
      const part = model.getObjectByName(`${name}_${side}`), at = part.position.clone();
      parent.add(part);
      part.position.copy(at).sub(new THREE.Vector3(x, y, 0));
    };
    hang('thigh', hip, 0.93); hang('knee', hip, 0.93);
    hang('shin', knee, 0.695); hang('sneaker', knee, 0.695); hang('tongue', knee, 0.695);
    legs[side] = {hip, knee};
  }

  const root = new THREE.Group();
  root.add(model);
  root.scale.setScalar(0.76);

  const spin = new THREE.Quaternion(), axis = new THREE.Vector3();
  const robot = {
    root, model, joints, legs, eyes,

    /** Use a name from POSES, an object of angles, or both: pose('wave', {nod: 10}). */
    pose(name = 'stand', changes = {}) {
      const p = {...(typeof name === 'string' ? POSES[name] : name), ...changes};
      for (const [key, part] of Object.entries(JOINTS)) {
        const hinge = joints[part];
        spin.setFromAxisAngle(axis.fromArray(hinge.userData.axis).normalize(), rad(p[key] ?? 0));
        hinge.quaternion.copy(rest[part]).multiply(spin);
      }
      joints.head_turn.quaternion.multiply(spin.setFromAxisAngle(axis.set(1, 0, 0), rad(p.nod ?? 0)));
      legs.left.hip.rotation.x = rad(p.hipL ?? 0);
      legs.left.knee.rotation.x = rad(p.kneeL ?? 0);
      legs.right.hip.rotation.x = rad(p.hipR ?? 0);
      legs.right.knee.rotation.x = rad(p.kneeR ?? 0);
      model.position.y = p.jump ?? 0;
      model.rotation.x = rad(p.lean ?? 0);
      const [wide, tall] = p.eyes ?? [1, 1];
      eyes.forEach(eye => eye.scale.set(eye.userData.size.x * wide, eye.userData.size.y * tall, eye.userData.size.z));
      return robot;
    },

    /** Put something in his hand, such as mic(). It points up when his arm is forward. */
    hold(object, hand = 'left') {
      object.position.set(0.02, -0.24, -0.12);
      object.rotation.x = 2.25;
      object.scale.setScalar(1.55);
      joints[`${hand}_hand_tilt`].add(object);
      return object;
    },

    /** The black lever with the red ball. pull: 0 is resting, 75 is pulled right over. */
    lever({pull = 0} = {}) {
      const group = new THREE.Group(), base = new THREE.Group();
      const looks = {lever_base: COLORS.black, lever_sign: COLORS.red, lever: '#C9C6C0', lever_knob: COLORS.red};
      for (const name of ['lever_base', 'lever_sign', 'lever_pull']) {
        const part = file.scene.getObjectByName(name).clone(true);
        part.traverse(mesh => {
          if (!mesh.isMesh) return;
          const steel = mesh.name === 'lever';
          mesh.material = new THREE.MeshPhysicalMaterial({
            color: looks[mesh.name] ?? COLORS.black, metalness: steel ? 1 : 0, roughness: 0.3,
            clearcoat: mesh.name === 'lever_base' ? 0.3 : 1, clearcoatRoughness: 0.08,
          });
          mesh.castShadow = mesh.receiveShadow = true;
        });
        if (name === 'lever_pull') part.quaternion.multiply(spin.setFromAxisAngle(axis.set(1, 0, 0), rad(pull)));
        base.add(part);
      }
      base.position.set(-5.1, 0, 1.18); // the model was built at this spot on a desk
      const plate = label('NEXT LEVEL', 0.54, 0.1, {background: COLORS.red, color: COLORS.cream, size: 0.085});
      plate.position.set(0, 0.105, 0.795);
      group.add(base, plate);
      return group;
    },
  };

  return robot.pose('stand');
}

// ---------------------------------------------------------------- toy building blocks

const matte = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.58});
const shiny = new THREE.MeshPhysicalMaterial({vertexColors: true, roughness: 0.26, clearcoat: 0.9, clearcoatRoughness: 0.08});
const glowing = new THREE.MeshBasicMaterial({vertexColors: true});
const FINISH = {matte, shiny, glowing};

/** Strip a shape down to position, normal and one flat colour, so many can be merged into one mesh. */
function coloured(geometry, color) {
  const source = geometry.index ? geometry.toNonIndexed() : geometry;
  const count = source.attributes.position.count, tint = new THREE.Color(color), colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colors.set([tint.r, tint.g, tint.b], i * 3);
  const result = new THREE.BufferGeometry();
  result.setAttribute('position', source.attributes.position.clone());
  result.setAttribute('normal', source.attributes.normal.clone());
  result.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return result;
}

/**
 * Build a prop from simple rounded shapes. Everything becomes one object.
 *
 *   const hat = toy(t => t.box(1, .2, 1, 0, 0, 0, COLORS.red).ball(.3, 0, .4, 0, COLORS.cream));
 *
 * box, cyl: y is the bottom.  ball, ring, pill: y is the middle.
 * Last argument, optional: {turn, tipX, tipZ, scale, finish: 'matte' | 'shiny' | 'glowing', round}
 */
export function toy(build) {
  const bins = {};
  const t = {
    shape(geometry, x, y, z, color, o = {}) {
      const scale = Array.isArray(o.scale) ? o.scale : [o.scale ?? 1, o.scale ?? 1, o.scale ?? 1];
      const matrix = new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(o.tipX ?? 0, o.turn ?? 0, o.tipZ ?? 0)),
        new THREE.Vector3(...scale),
      );
      (bins[o.finish ?? 'matte'] ??= []).push(coloured(geometry, color).applyMatrix4(matrix));
      return t;
    },
    box: (w, h, d, x, y, z, color, o = {}) => t.shape(
      new RoundedBoxGeometry(w, h, d, 3, Math.min(o.round ?? 0.07, w / 2.02, h / 2.02, d / 2.02)), x, y + h / 2, z, color, o),
    cyl: (top, bottom, h, x, y, z, color, o) => t.shape(new THREE.CylinderGeometry(top, bottom, h, 28), x, y + h / 2, z, color, o),
    ball: (r, x, y, z, color, o) => t.shape(new THREE.SphereGeometry(r, 26, 18), x, y, z, color, o),
    cone: (r, h, x, y, z, color, o) => t.shape(new THREE.ConeGeometry(r, h, 28), x, y + h / 2, z, color, o),
    ring: (r, thick, x, y, z, color, o) => t.shape(new THREE.TorusGeometry(r, thick, 12, 44), x, y, z, color, o),
    pill: (r, length, x, y, z, color, o) => t.shape(new THREE.CapsuleGeometry(r, length, 6, 18), x, y, z, color, o),
  };
  build(t);
  const group = new THREE.Group();
  for (const [finish, shapes] of Object.entries(bins)) {
    const mesh = new THREE.Mesh(mergeGeometries(shapes), FINISH[finish]);
    mesh.castShadow = mesh.receiveShadow = finish !== 'glowing';
    group.add(mesh);
  }
  return group;
}

/** A flat sign with text. Use \n for a new line. Load the font first: await loadFont(). */
export function label(words, width, height, {background = COLORS.red, color = COLORS.cream, size = height * 0.62} = {}) {
  const pixels = 256, canvas = document.createElement('canvas');
  canvas.width = width * pixels;
  canvas.height = height * pixels;
  const pen = canvas.getContext('2d'), lines = words.split('\n');
  pen.scale(pixels, pixels);
  pen.fillStyle = background;
  pen.fillRect(0, 0, width, height);
  pen.fillStyle = color;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.font = `700 ${size}px ${FONT}`;
  lines.forEach((line, i) => pen.fillText(line, width / 2, height / 2 + size * 0.04 + (i - (lines.length - 1) / 2) * size, width * 0.92));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({map: texture, roughness: 0.6}));
}

export const loadFont = () => Promise.race([
  document.fonts.load('700 40px "Space Grotesk"'),
  new Promise(done => setTimeout(done, 2500)),
]);

// ---------------------------------------------------------------- the cast and their things

/** YOU, the tiny shop. painted: false is the grey "before". floors: 0 to 9. horn: louder marketing. sign: any short word. */
export function shop({painted = true, floors = 0, horn = false, sign = 'YOU'} = {}) {
  const wall = painted ? COLORS.cream : COLORS.grey, trim = painted ? COLORS.red : '#8C857B', stripe = painted ? '#FFFAF0' : '#C3BCB0';
  const storey = 0.72, roof = 1.24 + floors * storey;
  const group = toy(t => {
    t.box(1.34, 1.12, 1.08, 0, 0.12, 0, wall, {round: 0.1});
    for (const x of [-0.36, 0.36]) t.ball(0.17, x, 0.1, 0.12, COLORS.black, {scale: [1, 0.62, 1.35]});
    for (const x of [-0.31, 0.31]) {
      t.box(0.46, 0.54, 0.08, x, 0.51, 0.52, COLORS.black, {round: 0.12});
      t.ball(0.1, x, 0.78, 0.56, '#FFF0D0', {scale: [1, 1.6, 0.35], finish: 'glowing'});
    }
    t.shape(new THREE.TorusGeometry(0.13, 0.032, 10, 24, Math.PI), 0, 0.44, 0.545, COLORS.black, {tipZ: Math.PI});
    for (let i = 0; i < 6; i++) t.box(0.24, 0.06, 0.44, -0.6 + i * 0.24, 1.14, 0.68, i % 2 ? stripe : trim, {tipX: 0.5, round: 0.02});
    for (let i = 0; i < floors; i++) {
      const y = 1.24 + i * storey;
      t.box(1.26, storey, 1.02, 0, y, 0, i % 2 ? COLORS.red : COLORS.cream, {round: 0.05});
      t.box(1.34, 0.06, 1.1, 0, y, 0, COLORS.black, {round: 0.02});
      for (const x of [-0.34, 0, 0.34]) t.box(0.22, 0.34, 0.05, x, y + 0.19, 0.5, '#FFD98C', {finish: 'glowing', round: 0.03});
    }
    t.box(1.5, 0.12, 1.22, 0, roof, 0, trim, {round: 0.04});
    t.box(1.1, 0.5, 0.07, 0, roof + 0.13, 0.42, COLORS.black, {round: 0.03});
    if (horn) {
      const curve = Array.from({length: 13}, (_, i) => new THREE.Vector2(0.05 + 0.34 * (i / 12) ** 2.4, i / 12 * 0.62));
      const bell = new THREE.LatheGeometry(curve, 28), inside = bell.clone();
      inside.index.array.reverse();
      inside.computeVertexNormals();
      for (const g of [bell, inside]) t.shape(g, 0.38, roof + 0.3, -0.2, COLORS.yellow, {tipX: 1, tipZ: -0.5, finish: 'shiny'});
    }
  });
  const board = label(sign, 1.02, 0.42, painted ? {size: 0.4} : {background: '#CDB58F', color: '#4A4038', size: 0.4});
  board.position.set(0, roof + 0.38, 0.462);
  group.add(board);
  return group;
}

/** A small copy of the robot: an AI agent at work. */
export const helper = ({hardHat = false} = {}) => toy(t => {
  t.box(0.46, 0.36, 0.38, 0, 0.42, 0, COLORS.red, {round: 0.15, finish: 'shiny'})
    .box(0.35, 0.22, 0.1, 0, 0.48, 0.16, COLORS.black, {round: 0.08, finish: 'shiny'})
    .cyl(0.15, 0.19, 0.3, 0, 0.1, 0, COLORS.black);
  for (const x of [-1, 1]) {
    t.ball(0.035, x * 0.075, 0.6, 0.215, '#FFF0D0', {scale: [1, 1.6, 0.4], finish: 'glowing'})
      .ball(0.08, x * 0.1, 0.07, 0.04, COLORS.cream).ball(0.07, x * 0.23, 0.3, 0.04, COLORS.red);
  }
  if (hardHat) t.ball(0.26, 0, 0.74, 0, COLORS.yellow, {scale: [1, 0.55, 0.9]}).cyl(0.29, 0.29, 0.03, 0, 0.72, 0.03, COLORS.yellow);
});

/** One of the townspeople. learner: true adds a graduation cap. Mix skin tones in every crowd. */
export const person = ({color = COLORS.blue, skin = '#C98F66', learner = false} = {}) => toy(t => {
  t.cyl(0.13, 0.21, 0.46, 0, 0, 0, color).ball(0.17, 0, 0.6, 0, skin);
  if (learner) t.cyl(0.12, 0.14, 0.09, 0, 0.69, 0, COLORS.black).box(0.42, 0.04, 0.42, 0, 0.76, 0, COLORS.black, {turn: 0.5, round: 0.01}).box(0.03, 0.16, 0.03, 0.17, 0.62, 0.1, COLORS.yellow, {round: 0.01});
});

/** The tall, still tower. */
export function bigCo(sign = 'BIG CO.') {
  const group = toy(t => {
    t.box(2.2, 4.3, 1.6, 0, 0, 0, '#101012', {round: 0.03}).box(1.1, 0.4, 0.9, 0.2, 4.3, 0, '#161618', {round: 0.02});
    for (let row = 0; row < 8; row++) for (let i = 0; i < 5; i++) t.box(0.23, 0.28, 0.02, -0.8 + i * 0.4, 0.35 + row * 0.42, 0.8, (row * 5 + i * 3) % 7 < 2 ? '#D8CFB8' : '#2A2A2F', {round: 0.005});
  });
  const board = label(sign, 1.8, 0.39, {background: '#101012', color: '#F4F1EA', size: 0.36});
  board.position.set(0, 3.98, 0.815);
  group.add(board);
  return group;
}

export const tree = (color = COLORS.green) => toy(t => t.cyl(0.07, 0.11, 1.1, 0, 0, 0, '#6B4630').ball(0.62, 0, 1.45, 0, color).ball(0.42, 0.4, 1.15, 0.1, color).ball(0.38, -0.4, 1.2, 0, color));

export const mic = () => toy(t => t.cyl(0.055, 0.042, 0.42, 0, 0, 0, COLORS.black).cyl(0.075, 0.06, 0.05, 0, 0.39, 0, COLORS.red).ball(0.115, 0, 0.48, 0, '#8D877C'));

export const idea = () => toy(t => {
  t.ball(0.3, 0, 0.42, 0, '#FFE05A', {finish: 'glowing'}).cyl(0.15, 0.13, 0.16, 0, 0, 0, COLORS.black).cyl(0.13, 0.09, 0.08, 0, -0.08, 0, '#6D655A');
  for (let i = 0; i < 7; i++) { const a = -2.07 + i * 0.69; t.box(0.05, 0.17, 0.05, Math.sin(a) * 0.52, 0.34 + Math.cos(a) * 0.5, 0, COLORS.black, {tipZ: -a, round: 0.02}); }
});

/** The mystery box, with something bright inside. */
export function mysteryBox() {
  const group = toy(t => t.box(1.35, 1.1, 1.35, 0, 0, 0, COLORS.red).box(1.44, 0.16, 1.44, 0, 1, 0, '#A90F08', {round: 0.04}).box(1.16, 0.02, 1.16, 0, 1.165, 0, '#FFE9A6', {finish: 'glowing', round: 0.005}));
  const face = label('?', 0.95, 0.92, {size: 0.95}), lid = toy(t => t.box(1.48, 0.16, 1.48, 0, 0, 0, '#C4120B', {round: 0.05}));
  face.position.set(0, 0.52, 0.682);
  lid.position.set(0.1, 1.72, -0.72);
  lid.rotation.x = -1.05;
  group.add(face, lid);
  return group;
}
