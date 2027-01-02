// ---- What is heard, and when: no sound is made here, and nothing is drawn ------------------------------------------
// Who cries out, wakes or falls is a voice, and so is Hester. All else is an effect.
export const kindOf = name => (/^(ouch|kill|wake) |^hurt .|^lost/.test(name) ? 'voices' : 'effects');

// What is picked up, by what it is made of.
const MADE = {
  tacks: 'metal',
  bobbins: 'metal',
  shuttles: 'metal',
  rags: 'rags',
  padding: 'padding',
  liniment: 'bottle',
  'liniment-large': 'bottle',
  steam: 'steam',
};

export const takeSound = ({ sort, what }) => (sort === 'item' ? `take ${MADE[what]}` : sort);

// Her own blood in her ears, from the moment the plate turns red: seconds from beat to beat, or 0 for none.
export const LOW = 30;
export const beatEvery = hp => (hp > 0 && hp <= LOW ? 0.6 + hp / 60 : 0);

// What she walks on. Dye that was not let out is wet.
export function groundAt(level, cell, drained) {
  const letter = level.letter[cell];
  const area = level.areas[letter];
  return area.harm && !drained.includes(letter) ? 'wet' : (area.ground ?? 'flags');
}

// A gate that opens somewhere else is heard from any distance, a third as loud as one right here. `soft` undoes what hear() takes away for
// the distance. Nearer ones are heard as doors: null.
export const farGate = far => (far > 9 ? (1 + (far / 7) ** 1.6) / 3 : null);

// The things in a room that make a noise of their own: every stretch of looms, fires and dye.
export function murmursOf(level) {
  const sorts = { loom: 'loom', furnace: 'fire' };
  return level.zones.flatMap(({ letter, cells }) => {
    const { machine, harm } = level.areas[letter];
    const sort = harm ? 'dye' : sorts[machine];
    return sort ? [{ sort, letter, cells }] : [];
  });
}

// The nearest of one sort within nine metres, or null. Dye that was let out is silent.
export function murmurNear(level, murmurs, sort, me, drained) {
  let best = 9;
  let found = null;
  for (const one of murmurs) {
    if (one.sort !== sort || drained.includes(one.letter)) continue;
    for (const cell of one.cells) {
      const x = ((cell % level.w) + 0.5) * 2;
      const z = (Math.floor(cell / level.w) + 0.5) * 2;
      const far = Math.hypot(x - me.x, z - me.z);
      if (far >= best) continue;
      best = far;
      found = { x, z };
    }
  }
  return found;
}
