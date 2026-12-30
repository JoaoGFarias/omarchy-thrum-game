# Thrum

A fast first-person maze shooter for [Omarchy](https://omarchy.org) Game Vibes. For adults: blood and violence.

Nine Acre Mill burned eleven years ago. Tonight it is weaving again, and what it weaves is people. Hester Roake, once its loom mechanic, goes in to stop it.

**In the making.** The first level can be played, in English.

- Keyboard alone is enough: arrows walk and turn, `Z` `X` sidestep, `Space` fires, `E` opens, `1` to `3` or `C` change tools, `B` turns you round, `T` shows the chart.
- Mouse with `W` `A` `S` `D`, or a gamepad, if you like that better.
- Every sound that matters also shows as a mark on the screen, with words if you want them.
- The options have violence as thread only, view angle, aim help, automatic fire and a slower game.

## Making it

`src/` holds the parts, `npm run build` joins them into `index.html`. Needs Node 24 or newer, and nothing to install.

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests, and that `index.html` matches `src/` |
| `npm run coverage` | The same with 100% coverage of the rules |
| `npm run proof` | Proves that every level can be finished and needs its cards |
| `npm run bot -- src/levels/clocking-on.json 200` | A bot plays a level 200 times at each difficulty |
| `npm run browser` | Plays the page in a headless browser |

Levels are text: see `src/levels/clocking-on.json` and the notes at the top of `src/level.js`.

Licensed under the [MIT licence](LICENSE). The frame around the game (menus, input, loop) grew out of Omarchy's game template, also under the MIT licence, with its own notice in `LICENSE-omarchy`.
