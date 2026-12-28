<p align="center"><img src="assets/scenes/robot-hello.webp" width="32%" alt="The Nexlevr robot waving"> <img src="assets/scenes/robot-pulling-the-lever.webp" width="32%" alt="The robot hanging off a big lever"> <img src="assets/scenes/planet.webp" width="32%" alt="A red planet with the robot's face"></p>

# Nexlevr World

The whole Nexlevr concept in one folder: the idea, the characters, the look, the words, a posable 3D robot and the code. Clone it and build in this style, by hand or with an AI assistant.

## Get it

```bash
git clone https://github.com/Nexlevr/Nexlevr.git
```

**Use it as a skill in Claude Code.** Copy the folder into your skills:

```bash
mkdir -p ~/.claude/skills
cp -r Nexlevr/skills/nexlevr-world ~/.claude/skills/
```

Or let the installer do both steps:

```bash
npx skills add Nexlevr/Nexlevr --skill nexlevr-world
```

Then ask for what you want: "Make a Nexlevr carousel about saying no to clients."

**Use it with any other AI tool.** Open the cloned folder and say: "Read `skills/nexlevr-world/SKILL.md` first, then make me a poster."

**No AI, no code.** [Open the scene maker](https://nexlevr.github.io/Nexlevr/skills/nexlevr-world/examples/scene-maker/) in your browser. To run your own copy, start a local server:

```bash
cd Nexlevr/skills/nexlevr-world
npx serve .          # or: python3 -m http.server 3000
```

| Open | What it does |
|---|---|
| [`/examples/scene-maker/`](https://nexlevr.github.io/Nexlevr/skills/nexlevr-world/examples/scene-maker/) | Pick a pose, a friend and a sky. Type a headline. Save the picture |
| [`/examples/world/`](https://nexlevr.github.io/Nexlevr/skills/nexlevr-world/examples/world/) | Walk around the whole planet and pull the lever |
| [`/examples/find-your-lever/`](https://nexlevr.github.io/Nexlevr/skills/nexlevr-world/examples/find-your-lever/) | Pile a week's work on your shop's roof, pull the lever and see what to hand over first |

## What's inside

| Folder | What it holds |
|---|---|
| `SKILL.md` | The short version. Start here |
| `references/` | Characters, world, look, voice, facts, 3D guide, and how to build your own world |
| `assets/` | The robot model, logos, four portraits and ten clean scenes |
| `kit/` | One file of code that poses the robot and builds toy props |
| `examples/` | Scene maker, the full planet, Find Your Lever, and a finished carousel |

Looking for stickers? There are 95 in [Nexlevr-Assets](https://github.com/Nexlevr/Nexlevr-Assets).

## Using it for your own brand

Please do. [Build your own brand world](references/your-own-world.md) shows what to keep and what to change. The Nexlevr name, logo, robot and Janeesh's face stand for Nexlevr, so swap those for your own.

## License

- **Code and guides:** free for anyone to use, change and sell, under the [MIT License](LICENSE).
- **Robot, logos, pictures, the Nexlevr name and Janeesh's face:** these belong to Nexlevr. You can learn with them and share what you make for free, with credit. Ask first for anything paid or for another brand. [Read the asset rights](ASSETS-LICENSE.md).

Built with [three.js](https://github.com/mrdoob/three.js) and the [Space Grotesk](https://github.com/floriankarsten/space-grotesk) typeface.

Made something? Tag **@nexlevr**. We'd love to see it.
