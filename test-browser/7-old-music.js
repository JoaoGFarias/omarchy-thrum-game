async () => {
  // Whoever had switched the music off before there were volumes still hears none: repeat 2
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 100 && !window.T; i++) await wait(100);
  const at = name => `omarchy-game:${T.name}:${name}`;
  if (!sessionStorage.getItem('old-music')) {
    sessionStorage.setItem('old-music', JSON.stringify([localStorage.getItem(at('comfort')), localStorage.getItem(at('volumes'))]));
    localStorage.setItem(at('comfort'), JSON.stringify({ music: false }));
    localStorage.removeItem(at('volumes'));
    return JSON.stringify({ ok: true, out: 'an old choice is stored', errs: [] });
  }
  const { music, effects } = T.volumes();
  const [comfort, volumes] = JSON.parse(sessionStorage.getItem('old-music'));
  sessionStorage.removeItem('old-music');
  for (const [name, was] of [
    ['comfort', comfort],
    ['volumes', volumes],
  ])
    if (was === null) localStorage.removeItem(at(name));
    else localStorage.setItem(at(name), was);
  return JSON.stringify({ ok: music === 0 && effects === 5, out: { music, effects }, errs: [] });
}
