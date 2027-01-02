# How it is built

`npm run build` joins the parts in `src/` into one `index.html`. It needs only `three.min.js`, which Game Vibes keeps beside the games. All parts share one scope.

## Parts

| File | What it does |
| --- | --- |
| `src/level.js` | Reads a level and says what is wrong with it |
| `src/shared/grid.js` | Walking in cells, sliding along what stands there, and finding the way. Shared with the other game in rooms. `grid({...})` takes whatever a game wants different: never change the file itself for one game |
| `src/space.js` | Moving, walls, rays, hearing, distance maps |
| `src/foes.js` | The eight kinds of enemy: numbers in `KINDS`, where they can be hit in `BODY`, what that is worth in `WORTH`, difficulty in `SKILL` |
| `src/arms.js` | The six tools, ammunition, aim help, which part of a figure a shot meets |
| `src/round.js` | A round: `begin`, `step`, `keep`, `resume`, and what the level's events do |
| `src/solve.js` | Proves that a level can be finished and has enough ammunition |
| `src/cloth.js`, `figures.js`, `scene.js`, `fx.js` | Textures, figures and tools, the building, blood and light |
| `src/heard.js` | What is heard, and when: kinds, what was picked up, the ground, far gates, the nearest loom, fire or dye. Under coverage |
| `src/tune.js` | Sounds and the loom music, all made with Web Audio |
| `src/mill.js` | The kinds of volume, each shift's surroundings, and what stands in a room and makes a noise |
| `src/play.js` | Input, screens, the chart, going from shift to shift |
| `src/ending.js` | The last moment before the page with the numbers: the fall, the gate, the fires going out |
| `src/words.js`, `src/shared/` | Texts, and what all these games share |

The first six and `heard.js` draw nothing and touch no page. They take 60 fixed steps a second from seeded dice, so a round can be repeated exactly. `step` returns events (`shot`, `kill`, `warn`, `flare`, `drain`, …), and the page turns them into pictures and sound.

## Aiming

With `how.free`, `me.pitch` is where you look, up being more. A shot follows that line. `partMet` says what it meets: the head and the middle of the chest are balls that move with the way a figure faces, and the rest is told apart by height and by how far from the middle the line passes. Beside the head there is nothing to hit. Where the balls are was measured on the drawn figures, over a whole step.

Without `how.free` the game aims at the chest and every part is worth the same. The first three recorded rounds were played that way before there was any other, and still repeat.

`SKILL` is in the order the difficulties were added, since kept rounds and best times know them by number. `HARDNESS` in `play.js` is the order they are shown in.

## Sound

A noise is a list of parts in `NOISES`. A part that is a vowel is a voice: a rough buzz through the two strongest tones of that vowel. Steps come from `footsteps` in `play.js`, at the moment a foot comes down in the picture: your own, and the nearest three.

`hear(name, at, soft, wait)` plays one from where it is. `kindOf` in `heard.js` says whether it is a voice or an effect, and the volumes of the options count for it. The music goes the way of `music`. Until version 1.1.0 the music had a switch: whoever had it off starts with that volume at 0.

Each shift has surroundings in `MILLS`, made while the shift is, with the shared `ambience`. Looms, fires and dye within nine metres are heard from where they stand. A gate that opens farther off than that is always heard a third as loud as one beside you. Below 31 health her heart beats, when the plate turns red.

`npm run sounds` makes `sounds.html`, a page with a play button for each sound, and prints loudness, length and clipping. The last row is the busiest moment of shifts that the tests' own player plays. The numbers can't say whether a sound is good: that takes ears, and nobody has listened yet.

## Levels

A level is JSON with two grids of 2 m cells. `plan` says which area a cell belongs to, `marks` what stands there. `areas` and `things` explain the letters.

An event has one cause: `enter` an area, `take` a card, `open` a door, or a kind of enemy that is `half` beaten or `dead`. It can `say` something, `open` a door, `wake` an area, or `drain` an area whose `harm` is the damage a second.

`clocking-on.json` was drawn by hand. The others come from `scripts/shifts/*.mjs`: rooms, doors and marks at fixed places, and lists of things strewn over a room by a seeded die. `npm run levels` writes them, and a test checks that the files agree.

## Proof and balance

- `npm run proof` searches every state of cards, doors and events. It reports any place from which the exit cannot be reached. It also compares the ammunition within reach with the health of the enemies met.
- `npm run bot -- src/levels/boilers.json 24 1` plays 24 rounds on Normal. The bot presses the same keys as a person, reacts 0.35 s late and aims unsteadily. `AIM=keys`, `AIM=heart` or `AIM=head` before the command lets it aim up and down. It is not a person, so its numbers only compare one version with another.

Rounds won out of 24 with `AIM=keys`, on 2027-01-01:

| Shift | Gentle | Easy | Normal | Hard | Merciless |
| --- | --- | --- | --- | --- | --- |
| Clocking On | 24 | 24 | 23 | 14 | 9 |
| Carding Room | 24 | 24 | 24 | 21 | 16 |
| Weaving Shed | 24 | 24 | 22 | 14 | 14 |
| Dye House | 24 | 24 | 24 | 20 | 14 |
| Boilers | 24 | 24 | 21 | 13 | 14 |

Later shifts were played with the tools a player brings along. Started with only the first two tools, the bot won at least half of its rounds on Normal.

## Saving

`state` holds a round in progress, `reached` the furthest shift, and `gear-1` to `gear-4` the tools brought into shifts 2 to 5. With `#seed=1` nothing is read or written. `#seed=1&shift=3` opens the third shift.

## Tests

- `npm test`: unit tests, five recorded rounds that must repeat to the last digit, and every level solved and played by the bot.
- `npm run coverage`: 100% of the rules.
- `npm run mutation`: changes the rules in small ways and counts the changes no test notices.
- `npm run browser`: plays the page in a headless browser.
