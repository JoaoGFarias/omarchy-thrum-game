# For agents (and people) who change this game

- `npm run tidy` after editing: one statement on each line. It proves that the program stays the same.
- `npm run build` after every change in `src/`. Never edit `index.html`.
- Before a push: `npm test` and `npm run coverage`. After a change to the rules or their tests also `npm run mutation -- --changed`, and commit `mutation-results.json` with it: GitHub refuses a push whose results don't belong to the code. After a change to the page also `npm run browser`.
- Rules (everything under coverage in `package.json`) stay at 100% coverage. They draw nothing, touch no page, and roll seeded dice.
- Shifts 2 to 5 are written in `scripts/shifts/`. Change them there, then run `npm run levels`, `npm run proof` and `npm run bot`. Never edit their JSON.
- If the recorded rounds change, find out why before recording them again. A change to the bot does it too, so try the old bot on the new rules first.
- Every text exists in six languages (`src/words.js`, and the texts in the levels): en, pt, es, fr, de, zh.
- All parts share one scope in the built page, so a top-level name may be used only once.
- `src/shared/` is the same in all Game Vibes games by this author. Don't change it for one game alone.
- All people in the game are adults.
- Where things are: [docs/TECHNICAL.md](docs/TECHNICAL.md). The story: [docs/STORY.md](docs/STORY.md).
