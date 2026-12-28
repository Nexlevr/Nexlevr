# Build your own brand world

Nexlevr World is one use of a method that works for any brand. Keep the method. Change everything that belongs to Nexlevr.

| Keep | Change |
|---|---|
| The customer is the hero, the brand is the helper | The hero (YOU), the helper (the robot) and their names |
| One object that explains the whole business | The lever |
| One toy world where each place is a service | The planet, the places and what stands in them |
| One lap is one day, so every place has its own sky | Which hour belongs to which service |
| The hero visibly gains something at each stop | What it gains |
| Flat colour, rounded shapes, soft light | Your colours and type |
| Short, plain, a little cheeky | Your lines |

## Do it in seven steps

1. **Write the one sentence.** "Our customers have ___, but they don't have ___."
2. **Find your object.** What everyday thing does what you do? A lever multiplies. A bridge connects. A key opens. A lighthouse guides. Pick one.
3. **Make the hero small and hopeful.** Turn the customer into a simple object with two eyes: a shop, a cup, a seed, a backpack.
4. **Design the helper.** One shape, two colours, one thing he always wears, one flaw. If you can't recognise him as a black shape, simplify.
5. **Turn each service into a place.** For each one, write: the time of day, the ground colour, the biggest object, what the hero gains, and one line of six words.
6. **Pick the payoff.** One moment at the end where the hero visibly changes. Save your boldest colour for it.
7. **Write what never changes.** Five rules about looks, five about words. Put them in your own `SKILL.md`.

## Start from the code

- `kit/nexlevr-kit.js` has the stage, the light and the `toy()` builder. `toy()` makes any rounded prop, so you can build your own hero and helper in a few lines.
- `examples/world/world.js` has the whole planet. Change `STOPS` for your skies, then rewrite the functions `nexus` to `proof`, one per place.
- `examples/find-your-lever/` turns the story into a tool people can use. Change the questions and plans in `flow.js`, and put in your own phone number.
- Replace `loadRobot` with your own model, or build a character from `toy()` shapes.

```js
import {createStage, toy, label, COLORS} from '../../kit/nexlevr-kit.js';

// A tiny coffee cup hero
const cup = toy(t => {
  t.cyl(.5, .38, .9, 0, 0, 0, '#FFFFFF')
   .ring(.22, .06, .55, .45, 0, '#FFFFFF')
   .cyl(.44, .44, .04, 0, .88, 0, '#6B4630');
  for (const x of [-.16, .16]) t.ball(.07, x, .52, .43, '#13110F', {scale: [1, 1.5, .5]});
});

const stage = createStage(document.querySelector('canvas'), {sky: '#CDE8C9', ground: '#8FBF7F', view: {height: 3}});
stage.put(cup, {turn: -.2});
stage.render();
```

## Please leave these behind

The Nexlevr name and logo, the robot, the sticker art and Janeesh's face stand for Nexlevr. Don't use them for another brand, and don't make anything that looks like it comes from Nexlevr when it doesn't. The full rules are in [ASSETS-LICENSE.md](../ASSETS-LICENSE.md).
