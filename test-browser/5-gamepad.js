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
  localStorage.clear();
  $('shifts').children[0].click();
  const pad = { buttons: Array.from({ length: 17 }, () => ({ pressed: false })), axes: [0, 0, 0, 0] };
  navigator.getGamepads = () => [pad];
  const press = async i => {
    pad.buttons[i].pressed = true;
    await frames(4);
    pad.buttons[i].pressed = false;
    await frames(3);
  };
  await press(0);
  out.starts = await until(() => T.state === 'playing');
  const x = T.r.me.x;
  pad.axes[1] = -1;
  out.walks = await until(() => T.r.me.x > x + 1);
  pad.axes[1] = 0;
  T.put(3, 9, 0);
  await frames(6);
  const z = T.r.me.z;
  pad.axes[0] = 1;
  out.sidesteps = await until(() => T.r.me.z > z + 0.5);
  out.noTurn = Math.abs(T.r.me.yaw) < 0.01;
  pad.axes[0] = 0;
  pad.axes[2] = 1;
  out.turns = await until(() => T.r.me.yaw > 0.3);
  pad.axes[2] = 0;
  await press(7);
  out.fires = await until(() => T.r.me.ammo.tacks < 50);
  await press(3);
  out.changes = await until(() => T.r.me.arm === 0);
  T.put(5, 10, 0);
  await frames(3);
  await press(2);
  out.opens = await until(() => T.r.opening.some(Boolean));
  await press(9);
  out.pauses = await until(() => T.state === 'paused');
  await press(9);
  out.goesOn = await until(() => T.state === 'playing');
  return JSON.stringify({ ok: !errs.length && Object.values(out).every(Boolean), out, errs });
};
