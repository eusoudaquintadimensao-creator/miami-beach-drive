// t507: Ônibus turístico de 3 andares — rota 100% nas ruas/pontes sem colidir com prédios nem água,
// paradas turísticas com espera, embarque (botão/E), troca de andar (1º, 2º e 3º topo aberto), movimento junto,
// desembarque seguro em qualquer ponto e zero erros.
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const PORT = process.env.PORT || 8817, KEY = process.env.KEYP || 'mbd', SHOTS = process.env.SHOTS || '';
const W = +process.argv[2] || 1280, H = +process.argv[3] || 720, TAG = process.argv[4] || 'solara';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

(async () => {
  const b = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader']
  });
  const page = await b.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const touch = W < 900;
  await page.setViewport({ width: W, height: H, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 });
  await page.evaluate((K) => localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })), KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { MBD.home().data.intro = true; });
  await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("onibus")', { timeout: 240000 });
  const novErrs = await page.evaluate(() => MBD.nov().errs || []);
  if (novErrs.length) console.log('NOV ERRS:', novErrs);
  await page.waitForFunction('MBD.nov().get("onibus").built', { timeout: 240000 });
  await sleep(400);
  const ev = (f, ...a) => page.evaluate(f, ...a);

  // 1. Info inicial
  const inf = await ev(() => MBD.nov().get('onibus').info());
  ok(inf.built && inf.stops === 6 && inf.routeLen > 2900 && inf.meshes <= 25 && inf.onRoad, 'ônibus 3 andares construído na rota ' + JSON.stringify(inf));

  // 2. Validação completa da rota (200 amostras): sempre no asfalto, fora da água e sem colidir com prédios
  const routeCheck = await ev(async () => {
    const m = await import(new URL('src/onibus507.js', location.href));
    const w = await import(new URL('src/world.js', location.href));
    const p = { x: 0, y: 0, z: 0, h: 0 };
    let offRoad = 0, wet = 0, hits = 0;
    for (let i = 0; i < 200; i++) {
      m.sampleRoute((i / 200) * m.ROUTE_LEN, p);
      if (!w.isRoad(p.x, p.z)) offRoad++;
      if (w.groundY(p.x, p.z) < -0.05) wet++;
      for (const bx of w.BOXES) {
        if (bx.boatOnly) continue;
        if (p.x > bx.x0 - 1.2 && p.x < bx.x1 + 1.2 && p.z > bx.z0 - 1.2 && p.z < bx.z1 + 1.2 && bx.y1 > 0.5) { hits++; break; }
      }
    }
    return { offRoad, wet, hits, stops: m.STOPS.length };
  });
  ok(routeCheck.offRoad === 0 && routeCheck.wet === 0 && routeCheck.hits === 0, 'rota 100% no asfalto, sem água e sem colisão ' + JSON.stringify(routeCheck));

  // 3. Movimento contínuo + parada turística + retomada
  const moveRes = await ev(() => {
    const O = MBD.nov().get('onibus');
    const s0 = O.s, w0 = O.wheelRot;
    MBD.sim(40, 1 / 30);
    const s1 = O.s, w1 = O.wheelRot;
    // Simula até parar na Parada 1 (Orla Sul)
    let stoppedAt = null;
    for (let i = 0; i < 150 && !stoppedAt; i++) {
      MBD.sim(2, 1 / 30);
      if (O.atStop) stoppedAt = O.atStop.id;
    }
    const dwell0 = O.dwell;
    // Aguarda fim da parada (5 s) e retoma movimento
    MBD.sim(180, 1 / 30);
    return { moved: s1 !== s0, wheels: w1 > w0, stoppedAt, dwell0: +dwell0.toFixed(1), resumed: O.speed > 5 && !O.atStop };
  });
  ok(moveRes.moved && moveRes.wheels && moveRes.stoppedAt && moveRes.dwell0 >= 3 && moveRes.resumed, 'circula, gira rodas, para na parada e retoma ' + JSON.stringify(moveRes));

  // Screenshot 110: vista externa clara do ônibus de 3 andares na Orla (Ocean Drive)
  if (SHOTS && TAG === 'solara') {
    const cinfo = await ev(() => {
      const O = MBD.nov().get('onibus'), G = window.__G;
      MBD.setHour(10.5);
      O.s = 475; O.dwell = 6; O.atStop = null; O.speed = 0; O.syncBus(); // Ocean Drive (x=303.2, z=-27.8)
      MBD.teleport(295.5, -49, 0.36);
      G.camYaw = 0.36;
      MBD.sim(20, 1 / 30);
      const c = MBD.cam().position;
      return { bus: [O._pose.x, O._pose.z], p: [G.player.x, G.player.y, G.player.z], cam: [+c.x.toFixed(1), +c.y.toFixed(1), +c.z.toFixed(1)] };
    });
    console.log('SHOT110:', JSON.stringify(cinfo));
    await ev(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
    fs.mkdirSync(SHOTS, { recursive: true });
    await page.screenshot({ path: SHOTS + '/110-onibus-3-andares-orla.png' });
  }

  // 4. Aproximação a pé -> botão Subir aparece -> embarque no 3º andar
  const boardRes = await ev(() => {
    const O = MBD.nov().get('onibus'), G = window.__G;
    O.s = 510; O.dwell = 0; O.atStop = null; O.speed = 13.5; O.syncBus();
    MBD.teleport(O._pose.x + 5.2, O._pose.z, Math.PI);
    MBD.sim(10, 1 / 30);
    const btn = document.getElementById('bus507Board');
    const btnVis = btn && !btn.hidden && /Subir/.test(btn.textContent);
    btn && btn.click();
    MBD.sim(10, 1 / 30);
    return {
      btnVis, riding: O.riding, deck: O.deck, onBus: !!G.onBus,
      py: +G.player.y.toFixed(2),
      barVis: !document.getElementById('bus507Bar').hidden,
      infoVis: !document.getElementById('bus507Info').hidden,
    };
  });
  ok(boardRes.btnVis && boardRes.riding && boardRes.deck === 3 && boardRes.onBus && boardRes.py > 5.5 && boardRes.barVis && boardRes.infoVis, 'embarque no 3º andar via botão ' + JSON.stringify(boardRes));

  // Screenshot 111: jogador no 3º andar aberto curtindo a vista panorâmica da orla
  if (SHOTS && TAG === 'solara') {
    await ev(() => {
      const G = window.__G;
      MBD.setHour(10.5);
      G.camYaw = Math.PI - 0.32;
      MBD.sim(18, 1 / 30);
    });
    await ev(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
    fs.mkdirSync(SHOTS, { recursive: true });
    await page.screenshot({ path: SHOTS + '/111-onibus-3-andares-vista-topo.png' });
  }

  // 5. Troca de andares (1º, 2º, 3º) + jogador acompanha movimento do ônibus
  const deckRes = await ev(() => {
    const O = MBD.nov().get('onibus'), G = window.__G;
    const z0 = G.player.z;
    document.getElementById('bus507Deck1').click();
    MBD.sim(15, 1 / 30);
    const y1 = +G.player.y.toFixed(2), d1 = O.deck;
    document.getElementById('bus507Deck2').click();
    MBD.sim(15, 1 / 30);
    const y2 = +G.player.y.toFixed(2), d2 = O.deck;
    document.getElementById('bus507Deck3').click();
    MBD.sim(20, 1 / 30);
    const y3 = +G.player.y.toFixed(2), d3 = O.deck;
    const z1 = G.player.z;
    return { d1, y1, d2, y2, d3, y3, movedWithBus: Math.abs(z1 - z0) > 10 };
  });
  ok(deckRes.d1 === 1 && deckRes.y1 < 1.5 && deckRes.d2 === 2 && deckRes.y2 > 3 && deckRes.y2 < 4 && deckRes.d3 === 3 && deckRes.y3 > 5.5 && deckRes.movedWithBus, 'troca de 1º/2º/3º andar e acompanha ônibus ' + JSON.stringify(deckRes));

  // 6. Desembarque seguro a qualquer momento
  const exitRes = await ev(async () => {
    const O = MBD.nov().get('onibus'), G = window.__G;
    const w = await import(new URL('src/world.js', location.href));
    document.getElementById('bus507Exit').click();
    MBD.sim(10, 1 / 30);
    const p = G.player;
    const distBus = Math.hypot(p.x - O._pose.x, p.z - O._pose.z);
    return {
      riding: O.riding, onBus: !!G.onBus,
      barHidden: document.getElementById('bus507Bar').hidden && document.getElementById('bus507Bar').style.display === 'none',
      walkable: w.walkable(p.x, p.z),
      py: +p.y.toFixed(2),
      distBus: +distBus.toFixed(1),
    };
  });
  ok(!exitRes.riding && !exitRes.onBus && exitRes.barHidden && exitRes.walkable && exitRes.py >= 0 && exitRes.py < 1 && exitRes.distBus >= 2.8, 'desembarque seguro fora da malha ' + JSON.stringify(exitRes));

  ok(errs.length === 0, 'zero erros de console/página ' + JSON.stringify(errs));
  await b.close();
  if (fails.length) { console.error('FALHAS:', fails); process.exit(1); }
  console.log('T507 PASSOU (' + TAG + ')');
})();
