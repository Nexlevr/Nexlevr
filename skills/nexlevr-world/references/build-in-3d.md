# Build in 3D

Everything runs in the browser with [three.js](https://threejs.org). Nothing to install, but the pages need a local server because browsers block 3D files opened straight from disk.

```bash
cd skills/nexlevr-world
npx serve .          # or: python3 -m http.server 3000
```

Then open `/examples/scene-maker/`, `/examples/world/` or `/examples/find-your-lever/`.

## Smallest page that works

Save this as `examples/hello/index.html`.

```html
<!DOCTYPE html>
<meta charset="utf-8">
<canvas></canvas>
<script type="importmap">{"imports":{
  "three":"https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js",
  "three/addons/":"https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/"}}</script>
<script type="module">
import {createStage, loadRobot, helper} from '../../kit/nexlevr-kit.js';

const stage = createStage(document.querySelector('canvas'), {sky: '#8ED0F2', ground: '#FFD548'});
const robot = await loadRobot('../../assets/robot.glb');
stage.put(robot.root, {x: -.8, turn: .7});
robot.pose('listen');
stage.put(helper(), {x: 1.1, turn: -.85, size: 1.75});
stage.render();
</script>
```

## What the kit gives you

| Call | What you get |
|---|---|
| `createStage(canvas, {sky, ground, width, height, view})` | Light, sky, curved ground and camera |
| `stage.put(thing, {x, y, z, turn, size})` | Stands anything on the ground |
| `stage.setSky()`, `setGround()`, `setSize()`, `clear()` | Change the set |
| `stage.view` | `height` how much you see, `horizon` where the ground sits, `x` move the frame |
| `stage.render()`, `stage.picture()` | Draw it, or get it as a PNG |
| `loadRobot(url)` | The real mascot |
| `robot.pose('wave', {nod: 10})` | A named pose, with changes |
| `robot.hold(mic())` | Something in his hand. Goes with the `reach` pose |
| `robot.lever({pull: 20})` | The lever. 0 is resting, 75 is pulled right over |
| `shop({painted, floors, horn, sign})` | YOU, at any stage. Change `sign` for a salon or a gym |
| `helper()`, `person()`, `bigCo()`, `tree()`, `idea()`, `mysteryBox()`, `mic()` | The rest of the cast |
| `toy(t => ...)`, `label('text', w, h)` | Build your own props and signs |

**Ready poses:** stand, wave, cheer, present, welcome, balance, listen, curious, reach, walk, hang, sleepy.

**Make a pose.** Angles are in degrees. Leave out what you don't need.

```js
robot.pose({armR: 60, liftL: 80, head: -15, nod: 5, eyes: [1.1, 0.7], jump: 0.2});
```

`arm` swings forward, `lift` raises to the side (0 to 105), `twist` and `tilt` turn the hand, `hip` and `knee` move the legs, `eyes` is `[width, height]`.

## Make him move

Call `pose` on every frame with changing numbers.

```js
stage.renderer.setAnimationLoop(ms => {
  const t = ms / 1000;
  robot.pose('wave', {tiltR: Math.sin(t * 9) * 14, jump: Math.abs(Math.sin(t * 3)) * .05});
  stage.render();
});
```

For walking: swing `hipL` and `hipR` in opposite directions, bend the knee of the leg that is coming forward, and swing each arm opposite to its leg.

## The robot file

`assets/robot.glb`, 1.4 MB, about 73,000 triangles. Open it in Blender or any glTF viewer. It also holds the desk set: the computer, keyboard, anchor and lever.

| Part | Name in the file |
|---|---|
| Head | `head_turn`, with `visor` and `eye_0`, `eye_1` (smile), `eye_2` |
| Arms | `right_arm_swing` > `right_arm_lift` > `right_hand_twist` > `right_hand_tilt`, same for `left_` |
| Legs | `thigh_`, `knee_`, `shin_`, `sneaker_`, `tongue_`. The kit adds the hip and knee joints |
| Lever | `lever_base`, `lever_sign`, `lever_pull` |

Each joint stores its hinge direction and limits in `userData.axis` and `userData.limits`.

## Picture tips

- Put characters in the lower half and keep the top clear for words.
- Turn him about 0.7 toward a friend. Straight on is only for hello.
- To hide the ground, pass `ground: null`.
- For print, set a bigger size: `stage.setSize(2160, 2700)`.
