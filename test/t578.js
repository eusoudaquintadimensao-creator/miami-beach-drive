// t578 (ACDM-78): veículo chamado perto de corrida.
//  - Perto de um portal de corrida, chamar o carro e apertar E / tocar em 🚗 => entra no carro chamado, NÃO na corrida.
//  - Perto de um portal, chamar o helicóptero, chegar perto dele e apertar E / tocar em 🚗 => entra no helicóptero, NÃO na corrida.
//  - Na distância antiga (~26 m e ~16 m do portal) o convite da corrida NÃO aparece.
//  - Bem perto do portal (~6 m) o convite aparece; E/🚗 não inicia a corrida; clicar em "🏁 Aceitar corrida" inicia.
//  - 0 erros JS. Um único Chrome por vez.
// Uso: PORT=8971 node test/t578.js solara   |   PORT=8972 node test/t578.js neon
const puppeteer = require('puppeteer-core');
const PORT = process.env.PORT || 8971;
const TAG = process.argv[2] || 'solara';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await b.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); } catch (e) {} });
  await page.setViewport({ width: 1280, height: 720, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await page.goto('http://127.0.0.1:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 240000 });
  await page.waitForFunction('window.MBD_READY === true', { timeout: 400000 });
  await page.evaluate(() => { MBD.home().data.intro = true; });
  await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().get("corridas") && MBD.nov().get("corridas").built', { timeout: 400000 });
  await sleep(2000);
  const ev = (f, ...a) => page.evaluate(f, ...a);

  const S = await ev(async () => {
    const m = await import(new URL('src/corridas508.js', location.href));
    const r = m.RACES.find(r => r.id === 'orla') || m.RACES[0];
    return { id: r.id, x: r.startX, z: r.startZ };
  });
  const st = () => ev((S) => {
    const G = MBD.nov().get('re513').G, C = MBD.nov().get('corridas'), v = G.player.vehicle, card = document.getElementById('corr508Card');
    const chip = document.getElementById('t575chip-corr508Card');
    const cardVis = !!card && !card.hidden && card.style.display !== 'none' && getComputedStyle(card).display !== 'none' && getComputedStyle(card).visibility !== 'hidden' && !card.classList.contains('t575col');
    return { veh: v ? (v === G.sigCar ? 'sig' : v === G.heli ? 'heli' : (v.spec && v.spec.name) || v.type) : null, race: !!C.active, near: C.nearPortal ? C.nearPortal.id : null, card: cardVis, chip: !!(chip && !chip.hidden), d: +Math.hypot(G.player.x - S.x, G.player.z - S.z).toFixed(1) };
  }, S);
  const J = (o) => JSON.stringify(o);
  const reset = (dx, dz) => ev((S, dx, dz) => {
    const C = MBD.nov().get('corridas'); if (C.active) C.stopRace('cancel');
    if (MBD.state.inVehicle) MBD.leaveCar(true);
    MBD.teleport(S.x + dx, S.z + dz, 0); MBD.sim(40, 1 / 30);
  }, S, dx, dz);
  const tapAct = async () => { await page.tap('#bAct').catch(() => page.click('#bAct')); await ev(() => MBD.sim(30, 1 / 30)); };
  const pressE = async () => { await page.keyboard.press('KeyE'); await ev(() => MBD.sim(30, 1 / 30)); };

  for (const how of ['E', 'toque']) {
    // 1. carro chamado perto do portal
    await reset(3, 3);
    await ev(() => { MBD.callCar(); MBD.sim(150, 1 / 30); });
    const c0 = await st();
    if (how === 'E') await pressE(); else await tapAct();
    const c1 = await st();
    ok(c1.veh === 'sig' && !c1.race, TAG + ' [' + how + '] carro chamado perto do portal: entra no carro chamado e não na corrida ' + J({ antes: c0, depois: c1 }));

    // 2. helicóptero chamado perto do portal
    await reset(3, 3);
    await ev(() => { MBD.callHeli(); MBD.sim(260, 1 / 30); });
    const h0 = await st();
    await ev(() => { const G = MBD.nov().get('re513').G, H = G.heli; const dx = G.player.x - H.x, dz = G.player.z - H.z, d = Math.hypot(dx, dz) || 1; MBD.teleport(H.x + dx / d * 2.6, H.z + dz / d * 2.6, 0); MBD.sim(30, 1 / 30); });
    const h1 = await st();
    if (how === 'E') await pressE(); else await tapAct();
    const h2 = await st();
    ok(h2.veh === 'heli' && !h2.race, TAG + ' [' + how + '] helicóptero chamado perto do portal: entra no helicóptero chamado e não na corrida ' + J({ chamado: h0, perto: h1, depois: h2 }));
  }

  // 3. distância antiga: convite não aparece
  for (const d of [26, 16]) {
    await reset(0, d);
    await sleep(300);
    const s = await st();
    ok(!s.card && !s.near, TAG + ' a ' + d + ' m do portal (distância antiga) o convite da corrida não aparece ' + J(s));
  }

  // 4. bem perto: convite aparece; E/toque não inicia; clique inicia
  await reset(0, 6);
  await sleep(300);
  let s = await st();
  ok(s.card && !!s.near && !s.race, TAG + ' bem perto do portal (~6 m) o convite da corrida aparece ' + J(s));
  await pressE();
  s = await st();
  ok(!s.race, TAG + ' apertar E perto do portal não inicia a corrida ' + J(s));
  await reset(0, 6);
  await tapAct();
  s = await st();
  ok(!s.race, TAG + ' tocar no botão de ação perto do portal não inicia a corrida ' + J(s));
  await reset(0, 6);
  await sleep(300);
  const lbl = await ev(() => (document.getElementById('corr508Start') || {}).textContent || '');
  await page.click('#corr508Start');
  await ev(() => MBD.sim(30, 1 / 30));
  s = await st();
  ok(s.race && !/\[E\]/.test(lbl), TAG + ' clicar em "🏁 Aceitar corrida" inicia a corrida ' + J({ s, lbl }));

  ok(errs.length === 0, TAG + ' 0 erros JS ' + J(errs));
  console.log((fails.length ? 'FAIL' : 'PASS') + ' t578 ' + TAG + ' (' + fails.length + ' falhas)');
  await b.close();
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.log('FAIL t578', e && e.stack || e); process.exit(1); });
