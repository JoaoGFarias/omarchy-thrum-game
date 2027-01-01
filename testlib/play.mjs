// Lets the bot play a level many times: node testlib/play.mjs [level] [rounds] [skill 0-4, or all]
// AIM=keys, heart or head: the player aims up and down, and how. Without it the game does.
import fs from 'node:fs';
import { readLevel } from '../src/level.js';
import { playOut } from './bot.js';

const [file = 'src/levels/clocking-on.json', count = 20, only = 'all'] = process.argv.slice(2);
const level = readLevel(JSON.parse(fs.readFileSync(file, 'utf8')));
// What a player has when a later level begins: BARE=1 starts with only the hook and the tack gun.
const gear =
  file.includes('clocking-on') || process.env.BARE
    ? null
    : {
        arms: file.includes('carding') ? [0, 1, 2] : [0, 1, 2, 3],
        ammo: { tacks: 100, rags: 16, bobbins: file.includes('carding') ? 0 : 80 },
        pad: 25,
      };
const mid = list => list.sort((a, b) => a - b)[list.length >> 1] ?? 0;
const add = (sum, more) => {
  for (const [k, v] of Object.entries(more)) sum[k] = (sum[k] ?? 0) + v;
  return sum;
};

for (const skill of only === 'all' ? [3, 0, 1, 2, 4] : [Number(only)]) {
  const all = [];
  for (let seed = 1; seed <= count; seed++) all.push(playOut(level, skill, seed, { gear, free: !!process.env.AIM, aim: process.env.AIM }));
  const won = all.filter(a => a.won);
  const lost = all.filter(a => a.over === 'lost');
  const late = all.filter(a => !a.over);
  const n = all.length;
  console.log(
    JSON.stringify({
      skill: ['easy', 'normal', 'hard', 'gentle', 'merciless'][skill],
      rounds: n,
      won: `${Math.round((won.length / n) * 100)}%`,
      unfinished: late.length,
      seconds: Math.round(mid(won.map(a => a.t))),
      foes: all[0].r.foes.length,
      kills: mid(won.map(a => a.kills)),
      hitRate: `${Math.round((all.reduce((s, a) => s + a.r.tally.good, 0) / all.reduce((s, a) => s + a.r.tally.shots, 0)) * 100)}%`,
      fineRate: `${Math.round((all.reduce((s, a) => s + a.r.tally.fine, 0) / all.reduce((s, a) => s + a.r.tally.hits, 0)) * 100)}%`,
      leastHealth: mid(won.map(a => a.least)),
      endHealth: mid(won.map(a => a.r.me.hp)),
      tacksLeft: mid(won.map(a => a.left.tacks)),
      ragsLeft: mid(won.map(a => a.left.rags)),
      dry: all.filter(a => a.dry > 1).length,
      killedBy: lost.reduce((s, a) => add(s, { [a.by]: 1 }), {}),
      hurtBy: all.reduce((s, a) => add(s, a.hits), {}),
      diedIn: lost.reduce((s, a) => add(s, { [level.letter[Math.floor(a.r.me.z / 2) * level.w + Math.floor(a.r.me.x / 2)]]: 1 }), {}),
      stuckAt: late.map(a => `${(a.r.me.x / 2).toFixed(1)},${(a.r.me.z / 2).toFixed(1)}`).slice(0, 6),
    }),
  );
}
