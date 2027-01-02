async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 300 && !window.T; i++) await wait(100);
  // All five shifts: chosen on the title, seen, fought in, and one leading to the next with the tools carried along.
  const out = {};
  const errs = [];
  const $ = id => document.getElementById(id);
  const frames = async n => {
    for (let i = 0; i < n; i++) await new Promise(r => requestAnimationFrame(r));
  };
  const until = async f => {
    for (let i = 0; i < 200 && !f(); i++) await wait(30);
    return !!f();
  };
  addEventListener('error', e => errs.push(e.message));
  const key = async (k, c = k) => {
    for (const type of ['keydown', 'keyup']) {
      (document.activeElement ?? window).dispatchEvent(new KeyboardEvent(type, { key: k, code: c, bubbles: true, cancelable: true }));
      await frames(3);
    }
  };
  const store = name => JSON.parse(localStorage.getItem(`omarchy-game:${T.name}:${name}`) ?? 'null');
  localStorage.clear();
  T.stage(0);
  out.onlyTheFirst = [...$('shifts').children].map(b => b.disabled).join() === 'false,true,true,true,true';
  $('begin').hidden ? $('fresh').click() : $('begin').click();
  await until(() => T.state === 'playing');
  const ids = [];
  for (let n = 0; n < 5; n++) {
    ids.push(T.level.id.slice(5));
    const { me } = T.r;
    await frames(3);
    // Every tool is used once, and one of each kind of figure falls.
    for (const kind of new Set(T.r.foes.map(f => f.kind))) {
      const f = T.r.foes.find(f => f.kind === kind);
      T.put(f.x / 2 - 1, f.z / 2, 0);
      await frames(3);
      f.hp = Math.min(f.hp, 1);
      me.hp = 100;
    }
    me.arms = [0, 1, 2, 3, 4, 5];
    Object.assign(me.ammo, { tacks: 60, rags: 9, bobbins: 60, shuttles: 5, steam: 60 });
    for (let i = 1; i <= 6; i++) {
      await key(String(i), `Digit${i}`);
      await until(() => me.arm === i - 1);
      if (me.arm !== i - 1) errs.push(`tool ${i}`);
      me.cool = 0;
      me.hp = 100;
      await key(' ', 'Space');
      T.tick(6);
      await frames(2);
    }
    if (/undefined|\{/.test(document.body.innerText))
      errs.push(`${ids.at(-1)}: ${document.body.innerText.match(/.{0,20}(undefined|\{).{0,20}/)[0]}`);
    const c = T.level.exit.indexOf(1);
    T.r.foes.forEach(f => {
      f.mode = 'dead';
    });
    me.pad = 40;
    T.put(c % T.level.w, Math.floor(c / T.level.w), 0);
    T.tick(3);
    if (!(await until(() => T.state === 'won'))) {
      errs.push(`no end of ${ids.at(-1)}: ${T.state}`);
      break;
    }
    if (n < 4) {
      if (!$('over-how').textContent.includes(T.words.nextShift.split('{')[0].trim())) errs.push('no word of the next');
      if (store('reached') !== n + 1) errs.push(`reached ${store('reached')}`);
      await wait(700);
      $('again').click();
      await until(() => T.state === 'playing' && T.level.id.slice(5) !== ids.at(-1));
      if (T.r.me.arms.length !== 6 || T.r.me.pad !== 40) errs.push('tools not carried');
    }
  }
  out.all = ids.join() === 'clocking-on,carding-room,weaving-shed,dye-house,boilers';
  out.end = $('over-title').textContent === T.words.episode;
  out.endSays = $('over-how').textContent === T.words.epSays && $('again').textContent === 'Press Space to start this shift again';
  out.firesOut = T.fire < 0.1;
  $('again').click();
  out.firesBurn = await until(() => T.state === 'playing' && T.fire === 1 && T.level.id.endsWith('boilers'));
  T.show('title');
  return JSON.stringify({ ok: !errs.length && Object.values(out).every(Boolean), out, errs, ids });
}
