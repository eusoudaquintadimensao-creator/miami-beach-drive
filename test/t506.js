// t506: Jet ski do jogador passa por baixo das pontes (Ilha dos Esportes, Ponte do Mar, Píer dos Jets),
// sem travamentos/stutters longos e com melhorias gráficas leves.
// Uso: PORT=8816 node test/t506.js W H tag
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const PORT = process.env.PORT || 8816, KEY = process.env.KEYP || 'mbd', SHOTS = process.env.SHOTS || '';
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
  const touch = W < 900;
  await page.setViewport({ width: W, height: H, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  await page.goto('http://localhost:' + PORT + '/?q=' + (process.env.Q || 'low'), { waitUntil: 'load', timeout: 180000 });
  await page.evaluate((K) => localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })), KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { MBD.home().data.intro = true; });
  await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("esportes") && MBD.nov().get("esportes").built && MBD.nov().get("jetpier")', { timeout: 240000 });
  await sleep(500);
  const ev = (f, ...a) => page.evaluate(f, ...a);

  // 1) Verifica boatable/isWaterDeep sob todas as 3 pontes altas
  const geo = await ev(async () => {
    const w = await import(new URL('src/world.js', location.href));
    return {
      ilhaSpan: w.boatable(454, -364) && w.boatable(442, -364) && w.boatable(470, -364),
      ilhaRampHigh: w.boatable(475, -364),
      ponteDoMar1: w.boatable(515, 0),
      ponteDoMar2: w.boatable(560, -350),
      ponteDoMar3: w.boatable(780, -213),
      jetPierSpan: w.boatable(455, 110) && w.boatable(468, 110),
      ilhaTopWalk: w.groundY(454, -364) > 7.5 && w.walkable(454, -364) && w.walkable(520, -360),
    };
  });
  ok(geo.ilhaSpan && geo.ilhaRampHigh && geo.ponteDoMar1 && geo.ponteDoMar2 && geo.ponteDoMar3 && geo.jetPierSpan && geo.ilhaTopWalk,
    'boatable livre sob Ilha dos Esportes, Ponte do Mar e Píer dos Jets + ponte andável por cima ' + JSON.stringify(geo));

  // 2) Dirigir o JET SKI DO JOGADOR por baixo da ponte da Ilha dos Esportes (de z=-395 até z>-335 em x=454)
  const underIlha = await ev(() => {
    const G = window.__G;
    MBD.setHour(10.5);
    const jet = G.vehicles.find(v => v.type === 'jetski');
    if (!jet) return { err: 'no jetski' };
    MBD.enterCar(jet); MBD.sim(2, 1 / 30);
    jet.place(454, -395, 0); jet.vf = 14; jet.vx = 0; jet.vz = 14;
    MBD.keys.add('KeyW');
    let under = null, minSpeed = 999, maxY = -99;
    const z0 = jet.z;
    for (let i = 0; i < 160; i++) {
      MBD.sim(1, 1 / 30);
      if (Math.abs(jet.z + 364) < 3.0) {
        if (!under) under = [+jet.x.toFixed(1), +jet.y.toFixed(2), +jet.z.toFixed(1), +jet.speed.toFixed(1)];
        minSpeed = Math.min(minSpeed, jet.speed);
        maxY = Math.max(maxY, jet.y);
      }
    }
    MBD.keys.delete('KeyW');
    return { z0: +z0.toFixed(1), zEnd: +jet.z.toFixed(1), xEnd: +jet.x.toFixed(1), under, minSpeed: +minSpeed.toFixed(1), maxY: +maxY.toFixed(2) };
  });
  ok(underIlha.z0 < -390 && !!underIlha.under && underIlha.zEnd > -335 && underIlha.minSpeed > 6 && underIlha.maxY < 1.5,
    'jet ski do jogador atravessa por baixo da ponte da Ilha dos Esportes sem travar ' + JSON.stringify(underIlha));

  // Screenshot 108: jet ski do jogador passando claramente por baixo da ponte da Ilha dos Esportes
  if (SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    await ev(() => {
      const G = window.__G, jet = G.player.vehicle;
      MBD.setHour(10.5);
      jet.place(454, -365.5, 0); jet.vf = 15; jet.vx = 0; jet.vz = 15;
      MBD.sim(3, 1 / 30);
      G.camOverride = [440, 4.8, -384, 456, 2.4, -362];
      MBD.sim(2, 1 / 30);
      G.paused = true;
    });
    await sleep(6000);
    await page.screenshot({ path: SHOTS + '/108-jetski-sob-ponte.png' });
    await ev(() => { window.__G.camOverride = null; window.__G.paused = false; });
  }

  // 3) Dirigir o JET SKI DO JOGADOR por baixo da Ponte do Mar (x=490 -> x>545 em z=0)
  const underSea = await ev(() => {
    const G = window.__G, jet = G.player.vehicle;
    jet.place(490, 0, Math.PI / 2); jet.vf = 15; jet.vx = 15; jet.vz = 0;
    MBD.keys.add('KeyW');
    let crossed = false;
    for (let i = 0; i < 150; i++) {
      MBD.sim(1, 1 / 30);
      if (Math.abs(jet.x - 515) < 4) crossed = true;
    }
    MBD.keys.delete('KeyW');
    return { crossed, xEnd: +jet.x.toFixed(1), zEnd: +jet.z.toFixed(1), speed: +jet.speed.toFixed(1) };
  });
  ok(underSea.crossed && underSea.xEnd > 545, 'jet ski do jogador atravessa por baixo da Ponte do Mar ' + JSON.stringify(underSea));

  // 4) Dirigir o JET SKI DO JOGADOR por baixo do Píer dos Jets (z=85 -> z>135 em x=455)
  const underPier = await ev(() => {
    const G = window.__G, jet = G.player.vehicle;
    jet.place(455, 85, 0); jet.vf = 15; jet.vx = 0; jet.vz = 15;
    MBD.keys.add('KeyW');
    let crossed = false;
    for (let i = 0; i < 150; i++) {
      MBD.sim(1, 1 / 30);
      if (Math.abs(jet.z - 110) < 3) crossed = true;
    }
    MBD.keys.delete('KeyW');
    return { crossed, xEnd: +jet.x.toFixed(1), zEnd: +jet.z.toFixed(1), speed: +jet.speed.toFixed(1) };
  });
  ok(underPier.crossed && underPier.zEnd > 135, 'jet ski do jogador atravessa por baixo do Píer dos Jets ' + JSON.stringify(underPier));

  // 5) Avatar a pé atravessa por cima da ponte da Ilha dos Esportes normalmente
  const foot = await ev(() => {
    MBD.leaveCar && MBD.leaveCar(); MBD.sim(5, 1 / 30);
    MBD.teleport(376, -364, Math.PI / 2); MBD.sim(20, 1 / 30);
    const p = window.__G.player; let maxY = 0;
    for (let x = 376; x <= 500; x += 4) { p.x = x; p.z = -364; MBD.sim(4, 1 / 30); maxY = Math.max(maxY, p.y); }
    return { maxY: +maxY.toFixed(2), endY: +p.y.toFixed(2) };
  });
  ok(foot.maxY > 7.5 && Math.abs(foot.endY - 0.7) < 0.35, 'avatar a pé atravessa a ponte até a ilha sem cair ' + JSON.stringify(foot));

  // 6) Mede estabilidade de frame / ausência de travamento longo + heap
  const perf = await ev(() => {
    const times = [];
    for (let i = 0; i < 120; i++) {
      const t0 = performance.now();
      MBD.sim(1, 1 / 30);
      times.push(performance.now() - t0);
    }
    times.sort((a, b) => a - b);
    const avg = times.reduce((a, b) => a + b, 0) / times.length;
    const p95 = times[Math.floor(times.length * 0.95)];
    const max = times[times.length - 1];
    const heapMB = performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null;
    const st = MBD.state;
    return { avg: +avg.toFixed(2), p95: +p95.toFixed(2), max: +max.toFixed(2), heapMB, draws: st.draws };
  });
  ok(perf.p95 < 120 && (perf.heapMB === null || perf.heapMB < 400), 'estabilidade de frame e heap OK ' + JSON.stringify(perf));

  // Screenshot 109: vista bonita da orla/ilha com melhorias gráficas (água turquesa/cobalto, reflexo solar, ponte e ilha)
  if (SHOTS) {
    await ev(() => {
      const G = window.__G;
      MBD.setHour(16.2);
      G.camOverride = [358, 22, -422, 492, 3, -352];
      MBD.sim(2, 1 / 30);
      G.paused = true;
    });
    await sleep(6000);
    await page.screenshot({ path: SHOTS + '/109-melhorias-graficas-orla.png' });
    await ev(() => { window.__G.camOverride = null; window.__G.paused = false; });
  }

  const nerr = await ev(() => MBD.nov().errs);
  ok(!nerr.length && !errs.length, 'sem erros ' + JSON.stringify(nerr.concat(errs).slice(0, 3)));
  console.log(fails.length ? 'FAIL t506 ' + TAG + ' (' + fails.length + ')' : 'PASS t506 ' + TAG);
  await b.close();
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
