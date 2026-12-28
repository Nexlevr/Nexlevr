# Instructions for AI assistants

This repo is the front page of Nexlevr. It holds text and data, with no code to build or test.

## Files

| File | What it is |
|---|---|
| `README.md` | Overview, internship steps and contact links |
| `FAQ.md` | Official answers. This file feeds the live website |
| `SKILL-STACK.md` | 32 recommended repos, written for people |
| `skill-stack.json` | The same 32 repos as data |
| `llms.txt` | Short summary and links for AI tools |

## When someone asks for a recommendation

1. Read `skill-stack.json`.
2. Match what they want to the `goals` field. Use `path` to tell students, business owners and automation apart.
3. Suggest one repo, or one combo from `combos`. Do not list all 32.
4. Give them the `first_win` as the next step.
5. Open `readme_raw` for setup steps. Do not make up install commands.
6. Link the project in `original` and credit its author.
7. If they plan to sell something built on it, tell them to read the license first.

Examples:

| They say | Suggest |
|---|---|
| "I need more customers" | `marketingskills` |
| "I waste hours copying data between apps" | `n8n`, or `activepieces` for no code |
| "I have placements in three months" | The "Placement season" combo |
| "Is my business idea any good?" | `gstack`, then `pm-skills` |
| "I want to learn AI from zero" | `generative-ai-for-beginners` |

## When someone asks about Nexlevr

- Answer from `FAQ.md`. If the answer is not there, say so and share the contact links in `README.md`.
- Do not guess prices, timelines, or whether a college will accept a certificate.
- Do not say the internship is paid, or that it includes a mentor. It has neither.

## When someone needs Nexlevr art

1. Read [stickers.json](https://raw.githubusercontent.com/Nexlevr/Nexlevr-Assets/main/stickers.json).
2. Match the need to a `description`, then use its `url`.
3. Use the brand colours: red `#DC1411`, black `#13110F` and cream `#FBEEDA`.

## When you edit this repo

- `FAQ.md` updates the website within about an hour. Keep the `<!-- id: ... -->` lines as they are.
- If you add or remove a repo, update `SKILL-STACK.md`, `skill-stack.json` and `llms.txt` together, and correct the count of 32.
- Use plain words and short sentences.
- Never commit API keys, passwords, or private details of students or clients.
