// Every text of the game, by language. English for now; the other five come with the rest of episode 1.
// The texts of a level stand in the level's own file.
const WORDS = {
  en: {
    title: 'THRUM', goal: 'Nine Acre Mill burned eleven years ago. Tonight it is weaving again, and what it weaves is people.',
    warnGore: 'For adults: blood and violence. The options can turn the blood to thread.', pickSkill: 'How hard?', easy: 'Easy', normal: 'Normal', hard: 'Hard',
    goOn: 'Press {Space} to go on where you were', fresh: 'Press {N} for a new shift',
    kMove: 'Walk and turn', kStep: 'Sidestep', keyStep: 'Z / X, or A / D', kFire: 'Use what is in your hand', kUse: 'Open a door', kArms: 'Choose a tool', keyArms: '1 2 3, or C for the next', kBack: 'Turn round', kChart: 'Chart of the mill', kMouse: 'Click to turn and fire with the mouse, {Esc} lets it go', kInfoHere: 'Read out the room',
    hook: 'Bale hook', 'tack-gun': 'Tack gun', 'rag-gun': 'Rag gun', tacks: 'Tacks', rags: 'Rags', liniment: 'Liniment', 'liniment-large': 'Large liniment', padding: 'Padding', comb: 'Comb card', hookCard: 'Hook card', knot: 'Knot card',
    remnant: 'Remnant', overlooker: 'Overlooker', piecer: 'Piecer',
    health: 'Health', pad: 'Padding', noAmmo: 'No {what} left', got: '{what}', gotAmount: '{what} +{n}', gotTool: '{what}: press {n}', needs: 'Locked. It wants the {what}.', stuck: 'Barred from the other side.', opens: '{E} Open', mend: 'You found a mend in the wall', saved: 'Place kept',
    cut: 'Cut', time: 'Time', done: 'SHIFT DONE', dead: 'WOVEN IN', deadBy: 'A {who} got you in {place}.', again2: '{Space} goes back to where your place was kept, {N} starts the shift again.', ticket: 'Piece ticket', tSeconds: 'Seconds cut', tMends: 'Mends found', tGoods: 'Goods recovered', tAim: 'Shots on the mark', tTime: 'Time', of: '{n} of {all}', percent: '{n}%',
    chart: 'Chart', chartSays: '{T} closes the chart. Mends still hidden: {n}', here: 'You are here',
    optGore: 'Violence', goreFull: 'Blood', goreThread: 'Thread only', optAngle: 'View angle', degrees: '{n}°', optTurn: 'Turning by key', optMouse: 'Mouse speed', slow: 'Slow', middle: 'Medium', fast: 'Fast', optHelp: 'Aim help', none: 'None', light: 'Light', strong: 'Strong', optAuto: 'Fire by itself', optPace: 'Game speed', optMarks: 'Sound marks', marksWords: 'Marks and words', marksOnly: 'Marks', optMusic: 'Music',
    ahead: 'ahead', behind: 'behind you', left: 'on the left', right: 'on the right', inPlace: 'You are in: {place}', youHave: 'Health {hp}, padding {pad}, {tool} {ammo}', metres: { one: '{what}, {side}, {n} metre', other: '{what}, {side}, {n} metres' }, nobody: 'Nobody in sight', door: 'Door', doorOpen: 'Open door', doorCard: 'Door for the {what}', doorShut: 'Barred door', holding: 'You hold: {what}',
    heardWake: '{who} stirs, {side}', heardWarn: '{who} is about to strike, {side}', heardThrow: 'Pins fly, {side}', heardThread: 'A thread snaps tight, {side}', heardDoor: 'A door grinds, {side}', heardLeap: 'Shears close, {side}', heardKill: '{who} falls, {side}', someone: 'Somebody',
  },
};
