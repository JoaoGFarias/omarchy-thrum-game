# How it is built

`npm run build` joins the parts in `src/` into one `index.html`. It needs only `three.min.js`, which Game Vibes keeps beside the games. All parts share one scope.

## Parts

| File | What it does |
| --- | --- |
| `src/level.js` | Reads a level and says what is wrong with it |
| `src/space.js` | Moving, walls, rays, hearing, distance maps |
| `src/foes.js` | The eight kinds of enemy: numbers in `KINDS`, difficulty in `SKILL` |
| `src/arms.js` | The six tools, ammunition, aim help |
| `src/round.js` | A round: `begin`, `step`, `keep`, `resume`, and what the level's events do |
| `src/solve.js` | Proves that a level can be finished and has enough ammunition |
| `src/cloth.js`, `figures.js`, `scene.js`, `fx.js` | Textures, figures and tools, the building, blood and light |
| `src/tune.js` | Sounds and the loom music, all made with Web Audio |
| `src/play.js` | Input, screens, the chart, going from shift to shift |
| `src/words.js`, `src/shared/` | Texts, and what all these games share |

The first six draw nothing and touch no page. They take 60 fixed steps a second from seeded dice, so a round can be repeated exactly. `step` returns events (`shot`, `kill`, `warn`, `flare`, `drain`, …), and the page turns them into pictures and sound.

## Levels

A level is JSON with two grids of 2 m cells. `plan` says which area a cell belongs to, `marks` what stands there. `areas` and `things` explain the letters.

An event has one cause: `enter` an area, `take` a card, `open` a door, or a kind of enemy that is `half` beaten or `dead`. It can `say` something, `open` a door, `wake` an area, or `drain` an area whose `harm` is the damage a second.

`clocking-on.json` was drawn by hand. The others come from `scripts/shifts/*.mjs`: rooms, doors and marks at fixed places, and lists of things strewn over a room by a seeded die. `npm run levels` writes them, and a test checks that the files agree.

## Proof and balance

- `npm run proof` searches every state of cards, doors and events. It reports any place from which the exit cannot be reached. It also compares the ammunition within reach with the health of the enemies met.
- `npm run bot -- src/levels/boilers.json 24 1` plays 24 rounds on Normal. The bot presses the same keys as a person, reacts 0.35 s late and aims unsteadily. It is not a person, so its numbers only compare one version with another.

Rounds won out of 24, on 2026-12-31:

| Shift | Easy | Normal | Hard |
| --- | --- | --- | --- |
| Clocking On | 24 | 23 | 14 |
| Carding Room | 24 | 24 | 21 |
| Weaving Shed | 24 | 24 | 14 |
| Dye House | 24 | 24 | 21 |
| Boilers | 24 | 22 | 15 |

Later shifts were played with the tools a player brings along. Started with only the first two tools, the bot won at least half of its rounds on Normal.

## Saving

`state` holds a round in progress, `reached` the furthest shift, and `gear-1` to `gear-4` the tools brought into shifts 2 to 5. With `#seed=1` nothing is read or written. `#seed=1&shift=3` opens the third shift.

## Tests

- `npm test`: unit tests, three recorded rounds that must repeat to the last digit, and every level solved and played by the bot.
- `npm run coverage`: 100% of the rules.
- `npm run mutation`: changes the rules in small ways and counts the changes no test notices.
- `npm run browser`: plays the page in a headless browser.
