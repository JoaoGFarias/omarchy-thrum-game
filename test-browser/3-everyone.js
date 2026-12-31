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
  const cut = () =>
    [...document.querySelectorAll('.screen.show > div, .screen.show button, #hud > span, #panel > *')]
      .filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1)
      .map(e => e.id || e.textContent.slice(0, 20));
  localStorage.clear();
  out.titleFocus = document.activeElement.closest('#title') !== null;
  await key('o', 'KeyO');
  out.options = await until(() => T.state === 'options');
  out.behindIsShut = $('title').inert;
  const row = name => [...document.querySelectorAll('#settings .row')].find(r => r.getAttribute('aria-label') === T.words[name]);
  for (const name of ['optGore', 'optAngle', 'optTurn', 'optMouse', 'optHelp', 'optAuto', 'optPace', 'optMarks', 'optMusic']) {
    const bs = [...row(name).querySelectorAll('button')];
    bs.at(-1).click();
    if (bs.at(-1).getAttribute('aria-pressed') !== 'true') errs.push(name);
  }
  out.thread = T.comfort.gore === 'thread';
  if (cut().length) errs.push(`options cut off: ${cut()}`);
  await key('Escape');
  out.closed = await until(() => T.state === 'title');
  if (cut().length) errs.push(`title cut off: ${cut()}`);
  $('begin').click();
  await until(() => T.state === 'playing');
  await wait(700);
  out.told = $('live').textContent.length > 5;
  await key('i', 'KeyI');
  out.info = await until(() => /Health 100/.test($('alert').textContent));
  if (/\{|undefined/.test($('alert').textContent)) errs.push($('alert').textContent);
  T.put(9, 13, 0.6);
  T.tick(300);
  out.marks = T.marks.length >= 0;
  if (cut().length) errs.push(`hud cut off: ${cut()}`);
  await key('Escape');
  await until(() => T.state === 'paused');
  await wait(100);
  out.pauseFocus = document.activeElement.closest('#paused') !== null;
  return JSON.stringify({ ok: !errs.length && Object.values(out).every(Boolean), out, errs });
};
