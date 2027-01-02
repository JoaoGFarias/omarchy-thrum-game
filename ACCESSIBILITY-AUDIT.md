# Accessibility audit: Thrum

This is a job for a person. You do not need to know the game or its code. Work through the steps, tick the list at the end, and report what you find.

**For adults:** the game shows blood and violence. If you would rather not see blood, choose Options, Violence, Thread only first.

## The game

A fast first-person maze shooter. You are Hester Roake, a deaf former loom mechanic, in a mill that weaves people. There are five levels, called shifts, played one after the other; the first is enough for this audit.

The goal: from the gate lodge go into the mill yard, find the comb card upstairs across the yard, and leave by the shed gate it opens. Remnants throw pins, Overlookers aim a thread and then pull it, Shearmen run at you with shears. Each attack shows itself before it comes. Everything moves in real time.

## Install and start

Needs Omarchy. Install it with `omarchy games vibes install https://github.com/lantern-row-games/omarchy-thrum-game.git`. Then start it from the app launcher (Game Vibes) or with `omarchy games vibes launch thrum`.

- **Options:** press **O** on the title, pause or end screen. There you set **Language**, **Movement** (As the system says, Less, Full), **Glow** (only with a dark theme), **Sound**, **Violence** (Blood, Thread only), **View angle** (70° to 110°), **Turning by key**, **Mouse speed**, **Aiming up and down** (Yourself, The game does it), **Up and down swapped**, **Aim help** (None to Strong), **Fire by itself**, **Game speed** (60%, 80%, 100%), **Sound marks** (Marks, Marks and words, Off), volumes for everything, effects, surroundings, voices and music, **Keys for** (Both hands, Left hand, Right hand) and **Log**. **Esc** goes back. Changing the language reloads the game.
- **Log:** Options, then **Log**, then **Show** or **Save as a file**.
- If a letter key opens something belonging to Game Vibes itself, the keyboard is not inside the game. Note it, then click once in the game.

| Does | Both hands | Left hand | Right hand |
| --- | --- | --- | --- |
| Walk | ↑ ↓, W S | W S | I K |
| Turn | ← → | A D | J L |
| Sidestep | Z X, A D | Q E | U O |
| Look up and down | Page Up, Page Down, R F | T G | Page Up, Page Down |
| Use the tool in your hand | Space / Enter | Space | Space / Enter |
| Open a door | E | F | H |
| Next tool (or 1 to 6) | C | R | N |
| Turn round | B | X | B |
| Chart | T | C | Y |
| Read out the room | I | Z | G |

In every set: Esc or P pauses, M turns the sound on or off, ? shows the keys when not playing, Q goes back to Game Vibes while paused, N starts the shift anew on the title and end screens.

Gamepad (Xbox names): left stick = walk and sidestep, right stick or cross = turn, A or right trigger = use the tool, X = door, Y = next tool, B = turn round, bumpers = sidestep, left trigger = chart, Start = pause. On the title, pause, end and options screens the stick or cross goes from button to button, A presses and B goes back.

## What to test with

- **Screen reader:** Orca. Install with `omarchy pkg add orca`. Close all Chromium windows, then start the game with accessibility on: `chromium --force-renderer-accessibility --app="$(omarchy games vibes launch --url thrum)"`, and run `orca`. **Orca+A** switches browse and focus mode; try focus mode if keys do not reach the game.
- **Keyboard only:** do not touch the mouse. **One hand only:** keep the other in your lap.
- **A physical gamepad.** Write down its model.
- **200% zoom:** Ctrl and + until the browser says 200%.
- **Reduced motion:** Options, Movement, Less. Also once with Movement "As the system says" and Chromium started with `--force-prefers-reduced-motion`.
- **Themes:** a dark one (`omarchy theme set "Tokyo Night"`), a light one (`"Catppuccin Latte"`), and near-monochrome ones (`"Vantablack"` and `"White"`). Close and reopen the game after each change. Set your own theme back afterwards.

## Steps

**1. Screen reader: title, help and options**
- **Do:** With Orca on, open the game and Tab through the title. Press ?, then any key. Press O, go through every row, then Esc.
- **Expect:** You learn the goal, that the game is for adults, and how to start. Tab reaches the three difficulties (the current one marked pressed), the start buttons and "Options O". Every option row says its name, each button its label and whether it is pressed. Focus returns to where you came from.

**2. Screen reader: playing**
- **Do:** Start a round. Press the key that reads out the room, in several places. Walk into things, take things, open doors.
- **Expect:** It says where you are, health, padding, tool and ammunition, then who is in sight, doors and goods, with side and distance. Hester's thoughts, things you take and locked doors are spoken.
- **Note:** Attacks are **not** spoken, only marked on screen. Say plainly whether any of it can be played by ear. We expect it cannot.

**3. Screen reader: pause and end**
- **Do:** Press Esc in a round and Tab through. Then fall on purpose.
- **Expect:** "PAUSED" is announced, and nothing behind it can be reached. The end screen says its title, who caught you and where, the ticket with its five lines, and how to go on.

**4. A full round with the keyboard only**
- **Do:** From Game Vibes, without the mouse: open the game, choose Easy, play to the shed gate, pause, open options, play again, and leave with Q.
- **Expect:** Every action works. You can always see which button has focus. Focus lands in the game without a click.

**5. One hand**
- **Do:** Options, Keys for, Left hand. Play for ten minutes. Then the same with Right hand.
- **Expect:** Everything is within reach of that hand. The help (?) and the line at a door show the keys of the set. Note any stretch that hurts, and any two keys you need together but can't press together. Try "Fire by itself" as well.

**6. A full round with a gamepad only**
- **Do:** Same as step 4 with only the gamepad.
- **Expect:** Every screen and every action can be reached. No physical gamepad has been tried.

**7. Without sound**
- **Do:** Press M to mute and play. Then Options, Sound marks, Marks and words.
- **Expect:** Nothing needed to play is lost. Marks lie on a ring round the middle: above is ahead, below is behind. A filled wedge is an attack about to come, an eye somebody waking, strokes something flying, a gate a door, a cross somebody falling. Judge whether you see an attack from behind in time. Someone deaf or hard of hearing should judge this step, and how Hester's deafness is written.

**8. Contrast**
- **Do:** In each of the four themes, look at the title, a round, chart, pause, help, options and end screen. Measure with a colour picker and a contrast checker.
- **Expect:** Text at least 4.5:1 (large text 3:1), button outlines and focus ring at least 3:1. Enemies, doors, goods, the aim and the marks stand out from walls and floors, in dark corners too.

**9. Information by colour alone**
- **Do:** Repeat in Vantablack and White. Find the comb card, its door, and a mend in a wall. Watch the aim over an enemy.
- **Expect:** Everything can be told by shape, place, brightness or words. The aim closes over an enemy as well as changing colour.

**10. Movement and flashing**
- **Do:** Play with Movement on Full, fire the rag gun fast, get hit. Then the same with Less. Try 70° and 110°.
- **Expect:** Full: nothing flashes more than three times a second over a large area; note the tack gun's muzzle light, four times a second and small. Less: no bob, no sway, no turning goods, still looms, a weaker red edge when hit. Say whether you feel sick, after how long, and what helped.

**11. Time and difficulty**
- **Do:** Play on Easy at 60% with strong aim help and Fire by itself. Switch to another window in a round and come back.
- **Expect:** It is clearly easier. The game pauses when you look away. Note lines of text that go away before you have read them.

**12. Text size and 200% zoom**
- **Do:** At 200% zoom, and again in a small window (640 × 360), go through all screens and play.
- **Expect:** No text is cut off, overlapped or off screen, and every button can be reached. The aim stays free.

**13. Languages**
- **Do:** In Options choose in turn English, Português, Español, Français, Deutsch and 简体中文. In each, look at title, round, chart, pause, help, options and end.
- **Expect:** No English left behind (the name THRUM stays), no `{ }`, `undefined` or `NaN`, no cut-off text. Chinese shows real characters. A native speaker should judge the wording, above all the words from weaving.

## Checklist

- [ ] 1. Title, help and options with screen reader
- [ ] 2. Playing with screen reader
- [ ] 3. Pause and end with screen reader
- [ ] 4. Full round, keyboard only
- [ ] 5. One hand, left and right
- [ ] 6. Full round, gamepad only
- [ ] 7. Without sound
- [ ] 8. Contrast in all themes
- [ ] 9. No information by colour alone
- [ ] 10. Movement and flashing, both settings
- [ ] 11. Time and difficulty
- [ ] 12. 200% zoom and text size
- [ ] 13. All six languages

## What is already covered, and what is not

**Automated checks** (`npm test`, `npm run browser`): every language has every text with the same gaps, the level's texts too. A headless browser plays, pauses and goes on, falls and wins, and checks that focus starts in the screens, that what is behind a screen cannot be reached, that the room is read out, that all three sets of keys work, that a pretend gamepad plays and reaches every button, and that nothing is cut off in a 640 × 360 window in all six languages.

**Never tested by a person:** no run with a real screen reader, no physical gamepad, no one-handed player, no deaf reader, no measurement of contrast or flashing, no native-speaker review (the translations were made by AI).

**Known gaps:**
- The game cannot be followed without sight: attacks are only drawn and sounded.
- Turning and firing at once is always needed on Hard.
- The marks show direction, not height. Without a mouse the view settles by itself on whoever is ahead; **Aiming up and down: The game does it** takes the height away altogether.

## How to report a finding

One finding per issue, or one comment each on this issue:

- **Step:** number from above
- **Steps to reproduce:** what you did, starting from opening the game
- **Expected:**
- **Actual:** (screenshot or short recording if it helps)
- **Severity:** *blocker*: someone using that method or setting cannot start, play or finish a round, or flashing could harm someone. *major*: they can play, but miss information needed to play well or need help or a workaround. *minor*: awkward or cosmetic.
- **Setup:** theme, language, zoom, Orca or gamepad model
- **Log:** Options, Log, Save as a file, and attach it. Read it first; it should hold no personal details.
