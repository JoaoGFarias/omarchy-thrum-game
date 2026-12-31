async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 300 && !window.T; i++) await wait(100);
  const out = {};
  const errs = [];
  const $ = id => document.getElementById(id);
  const frames = async n => {
    for (let i = 0; i < n; i++) await new Promise(r => requestAnimationFrame(r));
  };
  const send = (type, k, c) =>
    (document.activeElement ?? window).dispatchEvent(new KeyboardEvent(type, { key: k, code: c, bubbles: true, cancelable: true }));
  const down = (k, c = k) => send('keydown', k, c);
  const up = (k, c = k) => send('keyup', k, c);
  const key = async (k, c = k) => {
    down(k, c);
    await frames(3);
    up(k, c);
    await frames(2);
  };
  const until = async f => {
    for (let i = 0; i < 200 && !f(); i++) await wait(30);
    return !!f();
  };
  addEventListener('error', e => errs.push(e.message));
  out.offered = !$('resume').hidden && $('begin').hidden;
  $('resume').click();
  out.goesOn = await until(() => T.state === 'playing' && T.r.me.cards.includes('comb'));
  T.hurt(500);
  T.tick(4);
  out.lost = await until(() => T.state === 'over');
  out.told = /Shearman/.test($('over-detail').textContent);
  out.ticket = $('ticket').rows.length === 5;
  out.back = /place was kept/.test($('over-how').textContent);
  await key(' ', 'Space');
  out.fromTheCard = await until(() => T.state === 'playing' && T.r.me.hp > 0 && T.r.me.cards.length === 1);
  T.put(13, 2, -1.57);
  down('ArrowUp');
  out.won = await until(() => T.state === 'won');
  up('ArrowUp');
  out.gone = localStorage.getItem(`omarchy-game:${T.name}:state`) === null;
  out.best = Number(localStorage.getItem(`omarchy-game:${T.name}:best-core/clocking-on-normal`)) > 0;
  await key('n', 'KeyN');
  out.fresh = await until(() => T.state === 'playing' && !T.r.me.cards.length);
  return JSON.stringify({ ok: !errs.length && Object.values(out).every(Boolean), out, errs });
};
