# Thrum

A fast first-person maze shooter for [Omarchy](https://omarchy.org) Game Vibes. Nine Acre Mill burned eleven years ago. Tonight it is weaving again, and what it weaves is people. Hester Roake, its deaf former loom mechanic, goes in to stop it.

**For adults: blood and violence.** The options can turn the blood to thread. This is the first of three planned parts, complete in itself.

![The mill yard, with the tack gun in hand](screenshot.png)

- Five shifts, each with one idea: a locked gate you see first, lint that burns, bolts of cloth that roll down the lanes between looms, pools of scalding dye to let out, and a fight round a furnace.
- Six tools: a bale hook that never runs out, tack gun, rag gun, bobbin gun, a shuttle that goes through a whole line and comes back, and a steam lance.
- Eight kinds of enemy. Each shows its attack before it strikes. Hit by another kind, they turn on each other.
- You aim up and down as well. A hit to the head does two and a half times the damage and the middle of the chest one and a half times. Arms and legs take little more than half.
- Three hidden rooms in every shift, five difficulties from Gentle to Merciless, and you keep your tools from shift to shift. Your place is kept when you leave, and at every card you find.

The story is in [docs/STORY.md](docs/STORY.md) and the way through in [docs/WALKTHROUGH.md](docs/WALKTHROUGH.md). Both give everything away.

**[Play in the browser](https://lantern-row-games.github.io/thrum/)**, with nothing to install. It needs a keyboard or a gamepad. A mouse helps with aiming, but isn't enough alone. It opens behind a page for adults.

## Install

```bash
omarchy games vibes install https://github.com/lantern-row-games/omarchy-thrum-game.git
```

It then appears in Game Vibes as **Thrum**.

## Play

| What it does | Both hands | Left hand | Right hand |
| --- | --- | --- | --- |
| Walk | ↑ ↓, W S | W S | I K |
| Turn | ← → | A D | J L |
| Sidestep | Z X, A D | Q E | U O |
| Look up and down | Page Up, Page Down, R F | T G | Page Up, Page Down |
| Use what is in your hand | Space or Enter | Space | Space or Enter |
| Open a door | E | F | H |
| Next tool (or 1 to 6) | C | R | N |
| Turn round | B | X | B |
| Chart of the mill | T | C | Y |
| Read out the room | I | Z | G |

Choose the set under **Keys for** in the options. The arrows, Space and Enter work in every set. In all of them, Esc or P pauses, O opens the options when paused or on the title, M turns the sound on or off, and ? shows the keys.

With a mouse, click in the picture to look and fire with it. The wheel changes tools, and Esc lets the mouse go.

With a gamepad, the left stick walks and sidesteps, and the right stick turns and looks up and down. The cross turns too. A or the right trigger fires, X opens doors, Y changes tools, B turns round, the bumpers sidestep, the left trigger shows the chart, Start pauses. On the title, pause, end and options screens the stick or the cross goes from button to button, A presses and B goes back.

One HTML file drawn with three.js, with nothing to download. It follows your Omarchy theme.

Every key and every gamepad button can be changed, in the options (`O`) under Controls: two keys and one button for each action. If something else already had the key, the two swap. Button names follow the gamepad: PlayStation, Xbox, Nintendo, or numbers for any other. `Esc` always pauses.

## Rules

- You aim up and down yourself. Without a mouse the view settles by itself on whoever is ahead of you, unless you put it somewhere on them. The options can also hand the height to the game, as it was in the first version: then every hit counts as one to the body.
- A ring round the aim says that you are on the head or the middle of the chest. Lint and rolls of cloth are the same all over, and dummies have no head.
- The aim help bends a near miss onto the body, never onto the head. It can be turned off, and the game can also fire by itself.
- Padding takes a third of every hit while it lasts. Liniment heals.
- A fault in the pattern of a wall is a mend: open it.
- Dye scalds as long as you stand in it. A valve lets it out.
- A shift you have reached can be chosen on the title screen. It begins with the tools you brought the first time.
- If you fall, you go back to where your place was kept, or start the shift again.

## For everyone

- English, Portuguese, Spanish, French, German and Chinese (Simplified). It follows your system, or choose in the options. The translations were made by an AI and no native speaker has checked them yet, so corrections are welcome.
- Every enemy has its own steps, its own cry when hit and its own death, and Hester is heard too. Two dots on the ring are steps behind you.
- Every sound that matters also shows as a mark round the middle of the view: above is ahead, below is behind. The options can add words.
- Playable by keyboard alone, with one hand, or with a gamepad. A mouse can do the looking and firing. Game speed can go down to 60%.
- One key reads out the room: your health, who is in sight, doors and goods, with side and distance. It is still a game of quick looks, and we don't expect it can be played by ear.
- The view doesn't shake or bob much, and not at all with less movement, which is the default if your system asks for it. The angle of view goes from 70° to 110°.
- This has been checked only by automated tests so far. [ACCESSIBILITY-AUDIT.md](ACCESSIBILITY-AUDIT.md) lists what a person should try.
- If something goes wrong, the options have a log to look at or save. It stays on your computer, and leaves out file paths.

## Working on it

How it is built: [docs/TECHNICAL.md](docs/TECHNICAL.md). Rules for changes: [AGENTS.md](AGENTS.md).

Change the parts in `src/`, then run `npm run build` to put them together into `index.html`. There is nothing to install.

- `npm test` runs the unit tests and checks that `index.html` is up to date.
- `npm run coverage` holds the rules, and what all these games share in `src/shared/kit.js`, to 100% coverage. `npm run mutation` checks how much the tests would notice.
- A level is a text file in `src/levels/`: two grids of letters and a list that explains them. Four of the five are drawn from descriptions in `scripts/shifts/` by `npm run levels`. `npm run proof` shows that it can be finished without any hidden room, and that no way leads into a trap.
- `npm run bot` lets a pretend player with slow reactions play a level many times, and says how often it wins.
- All other texts are in `src/words.js` and `src/shared/words.js`, one block for each language.
- `npm run browser` plays the game in a headless browser.

## Notes

It makes no network requests. Built with Claude Code.

Help is welcome, also without writing code: see [CONTRIBUTING.md](CONTRIBUTING.md).

Licensed under the [MIT licence](LICENSE). The frame around the game (menus, input, loop) grew out of Omarchy's game template, also under the MIT licence, with its own notice in `LICENSE-omarchy`.
