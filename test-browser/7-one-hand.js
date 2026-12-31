async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 300 && !window.T; i++) await wait(100);
  // Each set of keys: walking, turning, sidestepping, a door, the next tool, turning round, the chart and the room read out.
  const out = {};
  const errs = [];
  const $ = id => document.getElementById(id);
  const frames = async n => {
    for (let i = 0; i < n; i++) await new Promise(r => requestAnimationFrame(r));
  };
  const send = (type, k) =>
    (document.activeElement ?? window).dispatchEvent(
      new KeyboardEvent(type, { key: k, code: `Key${k.toUpperCase()}`, bubbles: true, cancelable: true }),
    );
  const until = async f => {
    for (let i = 0; i < 100 && !f(); i++) await wait(30);
    return !!f();
  };
  const press = async k => {
    send('keydown', k);
    await frames(3);
    send('keyup', k);
    await frames(2);
  };
  const hold = async (k, f) => {
    send('keydown', k);
    const ok = await until(f);
    send('keyup', k);
    await frames(3);
    return ok;
  };
  addEventListener('error', e => errs.push(e.message));
  localStorage.clear();
  $('shifts').children[0].click();
  $('begin').click();
  await until(() => T.state === 'playing');
  const sets = {
    both: { ahead: 'w', turn: null, side: 'x', use: 'e', next: 'c', back: 'b', chart: 't', info: 'i' },
    left: { ahead: 'w', turn: 'd', side: 'e', use: 'f', next: 'r', back: 'x', chart: 'c', info: 'z' },
    right: { ahead: 'i', turn: 'l', side: 'o', use: 'h', next: 'n', back: 'b', chart: 'y', info: 'g' },
  };
  for (const [name, k] of Object.entries(sets)) {
    T.show('paused');
    $('to-options-too').click();
    await frames(2);
    const row = [...document.querySelectorAll('#settings .row')].find(r => r.getAttribute('aria-label') === T.words.optKeys);
    row.querySelectorAll('button')[Object.keys(sets).indexOf(name)].click();
    T.show('playing');
    await frames(3);
    const say = (what, ok) => {
      if (!ok) errs.push(`${name}: ${what}`);
    };
    if (name !== 'both' && [...document.querySelectorAll('#help td.key')].some(td => !td.textContent.trim()))
      errs.push(`${name}: a key missing in the help`);
    T.r.foes.forEach(f => {
      f.mode = 'dead';
    });
    T.put(3, 9, 0);
    await frames(3);
    const { me } = T.r;
    let x = me.x;
    say('ahead', await hold(k.ahead, () => me.x > x + 1));
    T.put(3, 9, 0);
    const z = me.z;
    say('side', await hold(k.side, () => me.z > z + 0.5));
    if (k.turn) {
      T.put(3, 9, 0);
      say('turn', await hold(k.turn, () => me.yaw > 0.3));
    }
    T.put(3, 9, 0);
    await press(k.back);
    say('back', await until(() => Math.abs(me.yaw) > 3));
    const arm = me.arm;
    await press(k.next);
    say('next', await until(() => me.arm !== arm));
    await press(k.chart);
    say('chart', T.chart);
    await press(k.chart);
    say('chart shut', !T.chart);
    $('alert').textContent = '';
    await press(k.info);
    say('info', await until(() => $('alert').textContent.includes('Health')));
    T.r.opening.fill(false);
    T.r.doors.fill(0);
    T.put(5, 10, 0);
    await until(() => $('tip').textContent);
    say('tip', $('tip').textContent.startsWith(k.use.toUpperCase()));
    await press(k.use);
    say('use', await until(() => T.r.opening.some(Boolean)));
  }
  localStorage.clear();
  return JSON.stringify({ ok: !errs.length, errs });
};
