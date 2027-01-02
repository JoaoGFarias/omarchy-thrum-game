window.T = {
  stage: setStage,
  drawOnce(dt) {
    draw(dt, 0);
    if (composer && comfort.glow) composer.render();
    else renderer.render(scene, camera);
  },
  tick(n) {
    for (let i = 0; i < n && state === 'playing'; i++) update(1 / 120);
  },
  get r() {
    return round;
  },
  get state() {
    return state;
  },
  // The last moment: seconds since the end, the gates behind her, and how high the fires burn.
  get since() {
    return sinceEnd();
  },
  get gates() {
    return mill.gates;
  },
  get fire() {
    return ended.fire;
  },
  get chart() {
    return chart;
  },
  get mouse() {
    return mouse.on;
  },
  get level() {
    return level;
  },
  set audio(context) {
    _audio = context;
    _places = null;
    LOOM.bus = null;
    LOOM.loud = undefined;
    _recent.clear();
  },
  get muted() {
    return _muted;
  },
  speakers,
  sound,
  noise,
  volumes,
  hear,
  noises: NOISES,
  fx,
  crowd,
  moods,
  renderer,
  marks,
  react,
  show,
  comfort,
  name: NAME,
  words: WORDS[LANG],
  put(x, z, yaw = round.me.yaw) {
    Object.assign(round.me, { x: x * 2 + 1, z: z * 2 + 1, yaw, y: level.floor[cellOf(level, x * 2 + 1, z * 2 + 1)] });
    remember();
  },
  hurt(n) {
    const out = [];
    hurtMe(round, n, { x: round.me.x + 1, y: 1, z: round.me.z }, 'shearman', out);
    out.forEach(react);
  },
  end(won = true) {
    round.over = won ? 'won' : 'lost';
    round.by ??= 'shearman';
    finish();
  },
};

// Scenes for pictures, from the address: #seed=1&at=9,13,-60&arm=2&foes=remnant:4:0,shearman:6:20&do=fire&ticks=30
// at: cell and degrees. look: degrees up. foes: kind, metres ahead, degrees aside, and mode. do: a list of fire, use, warn, chart, card, pain.
// lang: a language, kept for the page. A scene doesn't pause when the window is not in front, or the picture would show the pause screen.
if (launchParam('lang') && saved.get('lang', null) !== launchParam('lang')) {
  saved.set('lang', launchParam('lang'));
  location.reload();
}

if (launchParam('at'))
  for (const type of ['blur', 'visibilitychange']) addEventListener(type, event => event.stopImmediatePropagation(), true);
setTimeout(() => {
  if (launchParam('gore')) comfort.gore = launchParam('gore');
  if (launchParam('screen')) {
    show(launchParam('screen'));
    return;
  }
  const at = launchParam('at');
  if (!at) return;
  if (launchParam('skill')) choose(Number(launchParam('skill')));
  startRound();
  const [x, z, deg] = at.split(',').map(Number);
  const acts = (launchParam('do') ?? '').split(',');
  const arm = Number(launchParam('arm') ?? 1);
  T.put(x, z, (deg * Math.PI) / 180);
  round.me.pitch = (Number(launchParam('look') ?? 0) * Math.PI) / 180;
  round.me.chosen = true; // it stays there
  remember();
  view.y = round.me.y;
  if (!round.me.arms.includes(arm)) round.me.arms.push(arm);
  round.me.arm = arm;
  round.me.ammo.rags = 12;
  if (acts.includes('card')) {
    round.me.cards.push('comb');
    drawCards();
  }
  const list = (launchParam('foes') ?? '')
    .split(',')
    .filter(Boolean)
    .map(t => t.split(':'));
  list.forEach(([kind, far, aside, mode], i) => {
    const f = round.foes.filter(o => o.kind === kind)[i];
    if (!f) return;
    const a = round.me.yaw + (aside * Math.PI) / 180;
    Object.assign(f, {
      x: round.me.x + Math.cos(a) * far,
      z: round.me.z + Math.sin(a) * far,
      mode: 'rest',
      left: 99,
      cool: 99,
      sees: true,
      yaw: a + Math.PI,
    });
    f.y = level.floor[cellOf(level, f.x, f.z)];
    if (mode === 'warn') Object.assign(f, { mode: 'warn', left: 0.4, whole: 0.8 });
    if (mode === 'dead' || mode === 'torn') {
      const out = [];
      hurtFoe(round, f, mode === 'torn' ? 999 : f.hp + 1, null, [Math.cos(a) * 4, Math.sin(a) * 4], out);
      out.forEach(react);
    }
    if (mode === 'hit') {
      const out = [];
      hurtFoe(round, f, KINDS[f.kind].hp - 5, null, [Math.cos(a) * 2, Math.sin(a) * 2], out);
      out.forEach(react);
    }
  });
  remember();
  if (acts.includes('live'))
    for (const f of round.foes)
      if (f.mode === 'rest') {
        f.left = 0;
        f.cool = 0.2;
      }
  const go = () => {
    if (acts.includes('use')) wants.use = true;
    if (acts.includes('fire')) {
      triggerFree = true;
      mouse.down = true;
    }
    if (acts.includes('pain')) T.hurt(75);
    if (acts.includes('chart')) {
      round.seen.fill(true);
      chart = true;
    }
  };
  setTimeout(go, Number(launchParam('wait') ?? 1500));
}, 0);
