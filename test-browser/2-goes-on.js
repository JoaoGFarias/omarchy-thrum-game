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
  // The fall is seen first, without a page over it. The key that is still hammered doesn't end it, a later one does.
  out.moment = T.state === 'ending' && !document.querySelector('.screen.show');
  await key(' ', 'Space');
  out.notAtOnce = T.state === 'ending';
  await until(() => T.since > 0.7);
  await key(' ', 'Space');
  out.lost = T.state === 'over' && T.since < 2.9;
  out.told = /Shearman/.test($('over-detail').textContent);
  out.ticket = $('ticket').rows.length === 6;
  out.back = $('again').textContent === 'Press Space to go on from the place that was kept';
  out.orFresh = $('over-how').textContent === 'N starts the shift again from the beginning.';
  await key(' ', 'Space');
  out.fromTheCard = await until(() => T.state === 'playing' && T.r.me.hp > 0 && T.r.me.cards.length === 1);
  T.put(13, 2, -1.57);
  down('ArrowUp');
  out.gate = await until(() => T.state === 'ending' && T.gates.some(g => g.group.visible));
  out.won = await until(() => T.state === 'won');
  up('ArrowUp');
  out.next =
    $('again').textContent === 'Press Space for the next shift' && /^Next: .* N plays this shift again\.$/.test($('over-how').textContent);
  out.gone = localStorage.getItem(`omarchy-game:${T.name}:state`) === null;
  out.best = Number(localStorage.getItem(`omarchy-game:${T.name}:best-core/clocking-on-normal`)) > 0;
  await key('n', 'KeyN');
  out.fresh = await until(() => T.state === 'playing' && !T.r.me.cards.length);
  out.gateUp = T.gates.every(g => !g.group.visible);
  // Nothing is kept yet: the page says so, and it is true.
  T.hurt(500);
  T.tick(4);
  await until(() => T.state === 'over');
  out.again = $('again').textContent === 'Press Space to start this shift again' && $('over-how').textContent === '';
  await key(' ', 'Space');
  out.fromTheStart = await until(() => T.state === 'playing' && T.r.t < 1 && T.r.me.hp === 100);
  return JSON.stringify({ ok: !errs.length && Object.values(out).every(Boolean), out, errs });
}
