// t509: Novas ilhas artificiais grandes (Ilha das Palmeiras & Tênis + Ilha da Marina & Praças),
// pontes altas navegáveis por baixo (jet ski passa livre), praças/palmeiras/NPCs, quadras jogáveis
// (Tênis + Basquete), jet skis nas praias artificiais, 2 iates dirigíveis e hidroavião dirigível.
// Uso: PORT=8819 node test/t509.js W H tag
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const PORT = process.env.PORT || 8819, KEY = process.env.KEYP || 'mbd', SHOTS = process.env.SHOTS || '';
const W = +process.argv[2] || 1280, H = +process.argv[3] || 720, TAG = process.argv[4] || 'd';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

(async () => {
  const b = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    protocolTimeout: 600000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'],
  });
  const page = await b.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const touch = W < 900;
  await page.setViewport({ width: W, height: H, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  await page.goto('http://localhost:' + PORT + '/?q=' + (process.env.Q || 'low'), { waitUntil: 'load', timeout: 180000 });
  await page.evaluate((K) => localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })), KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { MBD.home().data.intro = true; });
  await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("ilhas509") && MBD.nov().get("ilhas509").built && MBD.nov().get("ilhas509").jets.length === 4', { timeout: 240000 });
  await sleep(400);
  const ev = (f, ...a) => page.evaluate(f, ...a);

  // 1) Estrutura construída: 2 ilhas, NPCs, jet skis, iates, hidroavião
  const st0 = await ev(() => MBD.nov().get('ilhas509').info());
  ok(st0.built && st0.pessoas >= 12 && st0.jets === 4 && st0.yachts.length === 2 && !!st0.seaplane,
    'ilhas509 construído: ' + JSON.stringify(st0));

  // 2) Geometria das 2 novas pontes altas + passagem a pé por cima + boatable por baixo (sem sobrepor Ponte do Mar)
  const geo = await ev(async () => {
    const w = await import(new URL('src/world.js', location.href));
    return {
      b1TopWalk: w.groundY(430, 47) > 8.0 && w.walkable(430, 47) && w.walkable(490, 47),
      b2TopWalk: w.groundY(430, 502) > 8.0 && w.walkable(430, 502) && w.walkable(486, 502),
      b1UnderWater: w.boatable(450, 47) && w.boatable(458, 47),
      b2UnderWater: w.boatable(450, 502) && w.boatable(458, 502),
      ponteDoMarFree1: !w.onPier(546, 50) && !w.onPier(528, 18),
      ponteDoMarFree2: !w.onPier(528, 500) && !w.onPier(519, 548),
    };
  });
  ok(geo.b1TopWalk && geo.b2TopWalk && geo.b1UnderWater && geo.b2UnderWater && geo.ponteDoMarFree1 && geo.ponteDoMarFree2,
    'pontes altas andáveis por cima, navegáveis por baixo e sem sobrepor Ponte do Mar ' + JSON.stringify(geo));

  // 3) Dirigir JET SKI da Ilha 1 por baixo da Ponte Alta 1 (z=165) e da Ilha 2 por baixo da Ponte Alta 2 (z=502)
  const jetTest = await ev(() => {
    const G = window.__G, il = MBD.nov().get('ilhas509');
    MBD.setHour(10.5);
    const j1 = il.jets[0];
    MBD.enterCar(j1); MBD.sim(2, 1 / 30);
    j1.place(450, 24, 0); j1.vf = 14; j1.vx = 0; j1.vz = 14;
    MBD.keys.add('KeyW');
    let maxY1 = -99;
    for (let i = 0; i < 140; i++) { MBD.sim(1, 1 / 30); if (Math.abs(j1.z - 47) < 3) maxY1 = Math.max(maxY1, j1.y); }
    const z1End = j1.z;
    // Ponte Alta 2 (z=502)
    j1.place(450, 478, 0); j1.vf = 14; j1.vx = 0; j1.vz = 14;
    let maxY2 = -99;
    for (let i = 0; i < 140; i++) { MBD.sim(1, 1 / 30); if (Math.abs(j1.z - 502) < 3) maxY2 = Math.max(maxY2, j1.y); }
    const z2End = j1.z;
    MBD.keys.delete('KeyW');
    if (G.player.vehicle) { G.player.vehicle.driver = null; G.player.vehicle = null; } G.player.x = 472; G.player.z = 47; G.player.y = 0.72; MBD.sim(2, 1 / 30);
    return { z1End: +z1End.toFixed(1), maxY1: +maxY1.toFixed(2), z2End: +z2End.toFixed(1), maxY2: +maxY2.toFixed(2) };
  });
  ok(jetTest.z1End > 58 && jetTest.maxY1 < 1.5 && jetTest.z2End > 512 && jetTest.maxY2 < 1.5,
    'jet ski passou livre por baixo das 2 novas pontes altas ' + JSON.stringify(jetTest));

  // Screenshot 114: vista da Ilha 1 com ponte alta, praça, palmeiras e água
  if (SHOTS) {
    await ev(() => {
      const G = window.__G, il = MBD.nov().get('ilhas509');
      MBD.setHour(10.5);
      il._origCam = il.cam.bind(il);
      il.cam = (c) => { c.position.set(426, 18, 6); c.lookAt(482, 3.0, 46); return true; };
      MBD.sim(2, 1 / 30);
    });
    await page.screenshot({ path: SHOTS + '/114-ilhas-artificiais-pontes.png' });
    await ev(() => { const il = MBD.nov().get('ilhas509'); il.cam = il._origCam; });
  }

  // 4) Quadra de TÊNIS JOGÁVEL (iniciar, rebater, pontuar, screenshot 115, sair)
  const tenTest = await ev(() => {
    const G = window.__G, il = MBD.nov().get('ilhas509');
    G.player.x = 492; G.player.z = 34; G.player.y = 0.72;
    MBD.sim(2, 1 / 30);
    const started = il.act();
    MBD.sim(3, 1 / 30);
    il.sportAction(); // saque
    for (let i = 0; i < 45; i++) MBD.sim(1, 1 / 30);
    il.tennisPoint('player'); // valida pontuação e placar
    MBD.sim(3, 1 / 30);
    const scoreTxt = document.getElementById('ilhas509Score').textContent;
    const mid = il.info();
    return { started, mode: mid.mode, hits: mid.tennis && mid.tennis.hits, pts: mid.tennisPts, scoreTxt };
  });
  if (SHOTS) {
    await ev(() => { const G = window.__G; G.renderer.render(G.scene, MBD.cam()); });
    await page.screenshot({ path: SHOTS + '/115-tenis-jogavel-ilha.png' });
  }
  const tenExit = await ev(() => { const il = MBD.nov().get('ilhas509'); il.leave(); MBD.sim(2, 1 / 30); return il.mode; });
  ok(tenTest.started && tenTest.mode === 'tennis' && tenTest.hits >= 1 && tenTest.pts >= 1 && /(15|30|40)/.test(tenTest.scoreTxt) && tenExit === null,
    'tênis jogável (iniciar, rebater, pontuar e sair) ' + JSON.stringify({ ...tenTest, tenExit }));

  // 5) Quadra de BASQUETE JOGÁVEL (iniciar, arremessar e sair)
  const baskTest = await ev(() => {
    const G = window.__G, il = MBD.nov().get('ilhas509');
    G.player.x = 486; G.player.z = 478; G.player.y = 0.72;
    MBD.sim(2, 1 / 30);
    const started = il.act();
    MBD.sim(2, 1 / 30);
    il.sportAction();
    for (let i = 0; i < 35; i++) MBD.sim(1, 1 / 30);
    const mid = il.info();
    il.leave(); MBD.sim(2, 1 / 30);
    return { started, mode: mid.mode, shots: mid.basket && mid.basket.shots, exitMode: il.mode };
  });
  ok(baskTest.started && baskTest.mode === 'basket' && baskTest.shots >= 1 && baskTest.exitMode === null,
    'basquete jogável (iniciar, arremessar e sair) ' + JSON.stringify(baskTest));

  // 6) IATE DIRIGÍVEL (embarcar, navegar na água, respeitar limites e sair)
  const yachtTest = await ev(() => {
    const G = window.__G, il = MBD.nov().get('ilhas509');
    const y0 = il.yachts[1];
    G.player.x = y0.dockX; G.player.z = y0.dockZ; G.player.y = y0.dockY;
    MBD.sim(2, 1 / 30);
    const started = il.act();
    const x0 = y0.x, z0 = y0.z;
    MBD.keys.add('KeyW');
    for (let i = 0; i < 65; i++) MBD.sim(1, 1 / 30);
    MBD.keys.delete('KeyW');
    const dist = Math.hypot(y0.x - x0, y0.z - z0);
    const spd = y0.spd;
    il.leave(); MBD.sim(2, 1 / 30);
    return { started, dist: +dist.toFixed(1), spd: +spd.toFixed(1), exitMode: il.mode };
  });
  ok(yachtTest.started && yachtTest.dist > 10 && yachtTest.exitMode === null,
    'iate dirigível na água e saída segura ' + JSON.stringify(yachtTest));

  // 7) HIDROAVIÃO DIRIGÍVEL (embarcar na água ao lado da ilha, acelerar, decolar, voar e sair em segurança)
  const planeTest = await ev(() => {
    const G = window.__G, il = MBD.nov().get('ilhas509');
    const sp = il.seaplane;
    G.player.x = sp.dockX; G.player.z = sp.dockZ; G.player.y = sp.dockY;
    MBD.sim(2, 1 / 30);
    const started = il.act();
    const x0 = sp.x, z0 = sp.z;
    MBD.keys.add('KeyW'); MBD.keys.add('Space');
    for (let i = 0; i < 95; i++) MBD.sim(1, 1 / 30);
    MBD.keys.delete('KeyW'); MBD.keys.delete('Space');
    const dist = Math.hypot(sp.x - x0, sp.z - z0);
    const maxY = sp.y, airborne = sp.airborne;
    il.leave(); MBD.sim(2, 1 / 30);
    return { started, dist: +dist.toFixed(1), maxY: +maxY.toFixed(1), airborne, exitMode: il.mode, playerX: +G.player.x.toFixed(1) };
  });
  ok(planeTest.started && planeTest.dist > 25 && planeTest.maxY > 8 && planeTest.airborne && planeTest.exitMode === null,
    'hidroavião dirigível decola da água, voa e sai em segurança ' + JSON.stringify(planeTest));

  // Screenshot 116: hidroavião sobre a água e iate dirigível próximos à Ilha 2
  if (SHOTS) {
    await ev(() => {
      const G = window.__G, il = MBD.nov().get('ilhas509');
      MBD.setHour(10.5);
      il.yachts[1].x = 452; il.yachts[1].z = 484; il.yachts[1].h = Math.PI * 0.82;
      il.yachts[1].mesh.position.set(452, -0.6, 484); il.yachts[1].mesh.rotation.set(0, Math.PI * 0.82, 0);
      il._origCam = il.cam.bind(il);
      il.cam = (c) => { c.position.set(430, 11, 452); c.lookAt(464, 1.5, 478); return true; };
      MBD.sim(2, 1 / 30);
    });
    await page.screenshot({ path: SHOTS + '/116-hidroaviao-iate-ilha.png' });
    await ev(() => { const il = MBD.nov().get('ilhas509'); il.cam = il._origCam; });
  }

  ok(errs.length === 0, 'zero erros de console/página: ' + JSON.stringify(errs));
  await b.close();
  if (fails.length) { console.error('FAILS:', fails); process.exit(1); }
  console.log('ALL PASS t509 (' + TAG + ')');
})();
