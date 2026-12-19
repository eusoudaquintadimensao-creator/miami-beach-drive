// t510: 50 corridas estilo festival, Aceitar corrida a ~30 m (a pé e de carro),
// curvas sem bugs + cones + flechas luminosas + carros/caminhões bloqueando ruas erradas,
// botão "✕ Desistir da corrida", carros de evento dirigíveis e animação ágil de porta abrindo.
const puppeteer = require('puppeteer-core');
const PORT = process.env.PORT || 8818, KEY = process.env.KEYP || 'mbd', SHOTS = process.env.SHOTS || '';
const W = +process.argv[2] || 1280, H = +process.argv[3] || 720, TAG = process.argv[4] || 'solara';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

const FORBIDDEN = /\b(forza|horizon|gta|nfs|marvel|pou|ferrari|lamborghini|porsche|bmw|mercedes|audi|tesla|toyota|nissan|ford|chevrolet|honda)\b/i;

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
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("corridas")', { timeout: 240000 });
  const novErrs = await page.evaluate(() => MBD.nov().errs || []);
  if (novErrs.length) console.log('NOV ERRS:', novErrs);
  await page.waitForFunction('MBD.nov().get("corridas").built', { timeout: 240000 });
  await sleep(400);
  const ev = (f, ...a) => page.evaluate(f, ...a);

  // 1. 50 corridas construídas, pool leve de 8 portais, 3 rivais e carros de evento
  const inf = await ev(() => MBD.nov().get('corridas').info());
  ok(inf.built && inf.races === 50 && inf.portals === 8 && inf.rivals === 3 && inf.eventCars >= 3,
    '50 corridas, pool de 8 portais, 3 rivais e carros de evento ' + JSON.stringify(inf));

  // 2. Validação geométrica + nomes originais de TODAS as 50 corridas
  const routeCheck = await ev(async (forbSrc) => {
    const forb = new RegExp(forbSrc, 'i');
    const m = await import(new URL('src/corridas508.js', location.href));
    const w = await import(new URL('src/world.js', location.href));
    const p = { x: 0, y: 0, z: 0, h: 0, seg: 0, u: 0 };
    const ids = new Set(), names = new Set();
    let offRoad = 0, wet = 0, hits = 0, oob = 0, checked = 0, badBrand = 0;
    const bad = [];
    for (const r of m.RACES) {
      ids.add(r.id); names.add(r.name);
      if (forb.test(r.name) || forb.test(r.cat)) { badBrand++; bad.push({ r: r.id, why: 'brand:' + r.name }); }
      for (let i = 0; i <= 25; i++) {
        m.sampleRacePath(r, (i / 25) * r.totalLen, p);
        checked++;
        const inB = p.x >= w.BOUNDS.x0 && p.x <= w.BOUNDS.x1 && p.z >= w.BOUNDS.z0 && p.z <= w.BOUNDS.z1;
        const onR = w.isRoad(p.x, p.z);
        const gy = w.groundY(p.x, p.z);
        let hit = false;
        for (const bx of w.BOXES) {
          if (bx.boatOnly) continue;
          if (p.x > bx.x0 - 0.9 && p.x < bx.x1 + 0.9 && p.z > bx.z0 - 0.9 && p.z < bx.z1 + 0.9 && bx.y1 > 0.5) { hit = true; break; }
        }
        if (!inB) { oob++; if (bad.length < 8) bad.push({ r: r.id, x: Math.round(p.x), z: Math.round(p.z), why: 'oob' }); }
        if (!onR) { offRoad++; if (bad.length < 8) bad.push({ r: r.id, x: Math.round(p.x), z: Math.round(p.z), why: 'offRoad' }); }
        if (gy < -0.05) { wet++; if (bad.length < 8) bad.push({ r: r.id, x: Math.round(p.x), z: Math.round(p.z), why: 'wet' }); }
        if (hit) { hits++; if (bad.length < 8) bad.push({ r: r.id, x: Math.round(p.x), z: Math.round(p.z), why: 'hit' }); }
      }
    }
    return { total: m.RACES.length, uniqIds: ids.size, uniqNames: names.size, checked, offRoad, wet, hits, oob, badBrand, bad };
  }, FORBIDDEN.source);
  ok(routeCheck.total === 50 && routeCheck.uniqIds === 50 && routeCheck.uniqNames === 50 &&
     routeCheck.offRoad === 0 && routeCheck.wet === 0 && routeCheck.hits === 0 && routeCheck.oob === 0 && routeCheck.badBrand === 0,
    '50 corridas validadas (100% vias firmes, zero água/prédios/marcas proibidas) ' + JSON.stringify(routeCheck));

  // 3. Aproximação a ~30 m (28 m) A PÉ -> botão "🏁 Aceitar corrida" aparece -> clicar inicia a corrida
  const footNear = await ev(() => {
    if (MBD.state.inVehicle) MBD.leaveCar(true);
    MBD.setHour(16.2);
    MBD.teleport(300, 390 + 28, Math.PI);
    MBD.sim(12, 1 / 30);
    const btn = document.getElementById('corr508Start');
    return {
      near: MBD.nov().get('corridas').nearPortal ? MBD.nov().get('corridas').nearPortal.id : null,
      visible: !!(btn && !btn.hidden),
      txt: btn ? btn.textContent : '',
    };
  });
  ok(footNear.near === 'orla' && footNear.visible && /Aceitar corrida/.test(footNear.txt),
    'botão Aceitar corrida aparece a 28 m A PÉ ' + JSON.stringify(footNear));

  await ev(() => { MBD.sim(6, 1 / 30); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); });
  await sleep(450);
  if (SHOTS && TAG === 'solara') {
    await page.screenshot({ path: SHOTS + '/117-aceitar-corrida-30m-50corridas.png' });
  }

  await page.click('#corr508Start');
  await ev(() => { MBD.sim(6, 1 / 30); });
  const startedFoot = await ev(() => ({ inVehicle: MBD.state.inVehicle, active: MBD.nov().get('corridas').info().active }));
  ok(startedFoot.inVehicle && startedFoot.active && startedFoot.active.id === 'orla',
    'clicar em Aceitar corrida a pé inicia corrida no carro ' + JSON.stringify(startedFoot));

  // Desistir da primeira corrida para testar aceitar DE CARRO a ~30 m
  await page.click('#rm512Btn'); await page.click('#rm512Quit');
  await ev(() => { MBD.sim(4, 1 / 30); });

  // 4. Aproximação a ~30 m (29 m) DE CARRO perto de "palmeiras" -> botão aparece -> apertar E inicia corrida
  const carNear = await ev(() => {
    MBD.teleport(300, -240 + 29, Math.PI);
    MBD.sim(12, 1 / 30);
    const btn = document.getElementById('corr508Start');
    return {
      inVehicle: MBD.state.inVehicle,
      near: MBD.nov().get('corridas').nearPortal ? MBD.nov().get('corridas').nearPortal.id : null,
      visible: !!(btn && !btn.hidden),
      txt: btn ? btn.textContent : '',
    };
  });
  ok(carNear.inVehicle && carNear.near === 'palmeiras' && carNear.visible && /Aceitar corrida/.test(carNear.txt),
    'botão Aceitar corrida aparece a 29 m DE CARRO ' + JSON.stringify(carNear));

  await page.keyboard.press('KeyE');
  await ev(() => { MBD.sim(8, 1 / 30); });

  // 5. Dentro da corrida com curvas: cones, flechas/chevrons, carros/caminhões bloqueadores e colisão ativa
  const propsCheck = await ev(async () => {
    const C = MBD.nov().get('corridas');
    const w = await import(new URL('src/world.js', location.href));
    const inf2 = C.info();
    // Verifica que existe caixa de colisão ativa em w.BOXES correspondente ao 1º bloqueador
    const b0 = C.blockerPool.find(b => b.g.visible);
    let hasCol = false;
    if (b0) {
      const bx = b0.g.position.x, bz = b0.g.position.z;
      hasCol = w.BOXES.some(box => bx >= box.x0 && bx <= box.x1 && bz >= box.z0 && bz <= box.z1);
    }
    // Posiciona jogador se aproximando da primeira curva [300, -450] para screenshot e teste de curva
    MBD.teleport(300, -420, Math.PI);
    MBD.sim(10, 1 / 30);
    const exitBtn = document.getElementById('rm512Btn'); // t512: botão compacto discreto no canto superior direito
    return {
      active: inf2.active,
      cones: inf2.activeCones,
      arrows: inf2.activeArrows,
      blockers: inf2.activeBlockers,
      blockerBoxes: inf2.blockerBoxes,
      hasCol,
      exitVisible: !!(exitBtn && !document.getElementById('rm512').hidden && document.getElementById('corr508Exit').hidden),
      exitTxt: document.getElementById('rm512Quit').textContent,
    };
  });
  ok(propsCheck.active && propsCheck.active.id === 'palmeiras' &&
     propsCheck.cones >= 10 && propsCheck.arrows >= 4 && propsCheck.blockers >= 2 &&
     propsCheck.blockerBoxes >= 2 && propsCheck.hasCol && propsCheck.exitVisible && /Desistir/.test(propsCheck.exitTxt),
    'curvas com cones, flechas luminosas, veículos bloqueadores com colisão e botão Desistir ' + JSON.stringify(propsCheck));

  await sleep(250);
  if (SHOTS && TAG === 'solara') {
    await page.screenshot({ path: SHOTS + '/118-corrida-curva-cones-flechas-bloqueio.png' });
  }

  // Dirigir na curva durante a corrida sem erros/travamentos
  const p0Turn = await ev(() => ({ x: MBD.state.x, z: MBD.state.z }));
  await page.keyboard.down('KeyW');
  await page.keyboard.down('KeyA');
  await ev(() => { MBD.sim(35, 1 / 30); });
  await page.keyboard.up('KeyW');
  await page.keyboard.up('KeyA');
  const turnDrive = await ev((p0) => ({ dist: Math.round(Math.hypot(MBD.state.x - p0.x, MBD.state.z - p0.z) * 10) / 10, x: Math.round(MBD.state.x), z: Math.round(MBD.state.z) }), p0Turn);
  ok(turnDrive.dist > 4, 'direção em curva na corrida sem travamento ' + JSON.stringify(turnDrive));

  // 6. Testar botão "✕ Desistir da corrida" limpando tudo
  await page.click('#rm512Btn'); await page.click('#rm512Quit');
  const afterQuit = await ev(() => {
    MBD.sim(6, 1 / 30);
    const C = MBD.nov().get('corridas');
    const inf3 = C.info();
    const bar = document.getElementById('corr508Bar');
    return {
      active: inf3.active,
      cones: inf3.activeCones,
      arrows: inf3.activeArrows,
      blockers: inf3.activeBlockers,
      blockerBoxes: inf3.blockerBoxes,
      barHidden: !!(bar && bar.hidden),
    };
  });
  ok(!afterQuit.active && afterQuit.cones === 0 && afterQuit.arrows === 0 &&
     afterQuit.blockers === 0 && afterQuit.blockerBoxes === 0 && afterQuit.barHidden,
    'Desistir da corrida limpa rivais, cones, flechas e bloqueadores ' + JSON.stringify(afterQuit));

  // 7. Carros de evento dirigíveis + animação ágil de porta abrindo (~0,38 s)
  const doorMid = await ev(() => {
    if (MBD.state.inVehicle) MBD.leaveCar(true);
    const C = MBD.nov().get('corridas');
    const evCar = C.eventCars[0];
    MBD.teleport(evCar.x + 2.2, evCar.z, -Math.PI * 0.5);
    MBD.sim(4, 1 / 30);
    MBD.enterVehicle(evCar);
    MBD.sim(4, 1 / 30); // ~0.13 s: porta aberta + personagem entrando
    return {
      eventCar: !!evCar.eventCar,
      doorAngleMid: Math.round(evCar.doorAngle * 100) / 100,
      animActive: !!MBD.enterAnim(),
      inVehicle: MBD.state.inVehicle,
    };
  });
  ok(doorMid.eventCar && doorMid.doorAngleMid > 0.35 && doorMid.animActive && doorMid.inVehicle,
    'porta do carro de evento abre durante animação ágil de entrada ' + JSON.stringify(doorMid));

  await sleep(150);
  if (SHOTS && TAG === 'solara') {
    await page.screenshot({ path: SHOTS + '/119-carro-evento-porta-abrindo.png' });
  }

  const evStart = await ev(() => {
    const C = MBD.nov().get('corridas');
    const evCar = C.eventCars[0];
    MBD.sim(16, 1 / 30); // completa os ~0,38 s
    return { x0: evCar.x, z0: evCar.z };
  });
  await page.keyboard.down('KeyW');
  await ev(() => { MBD.sim(30, 1 / 30); });
  await page.keyboard.up('KeyW');
  const doorDone = await ev((st) => {
    const C = MBD.nov().get('corridas');
    const evCar = C.eventCars[0];
    return {
      doorAngleEnd: Math.round(evCar.doorAngle * 100) / 100,
      animAfter: !!MBD.enterAnim(),
      drivenDist: Math.round(Math.hypot(evCar.x - st.x0, evCar.z - st.z0) * 10) / 10,
    };
  }, evStart);
  ok(doorDone.doorAngleEnd === 0 && !doorDone.animAfter && doorDone.drivenDist > 5,
    'porta fecha suavemente e carro de evento dirige normalmente ' + JSON.stringify(doorDone));

  // No Solara Bay, também testar carro de evento dos Encontros (encontros.js)
  if (TAG === 'solara') {
    const meetInit = await ev(() => {
      if (MBD.state.inVehicle) MBD.leaveCar(true);
      const enc = MBD.nov().get('encontros');
      if (!enc) return { skipped: true };
      const m = enc.meets[0];
      MBD.teleport(m.cx, m.cz, 0);
      MBD.sim(10, 1 / 30);
      if (!m.built) enc.build(m);
      const car0 = m.cars[0];
      MBD.teleport(car0.x + 2.0, car0.z, 0);
      MBD.sim(6, 1 / 30);
      const entered = enc.enterEventCar(m, 0);
      MBD.sim(20, 1 / 30);
      return { entered, x0: car0.x, z0: car0.z };
    });
    await page.keyboard.down('KeyW');
    await ev(() => { MBD.sim(48, 1 / 30); });
    await page.keyboard.up('KeyW');
    const meetRes = await ev((mi) => {
      const enc = MBD.nov().get('encontros');
      const car0 = enc.meets[0].cars[0];
      return { entered: mi.entered, inVehicle: MBD.state.inVehicle, drivenDist: Math.round(Math.hypot(car0.x - mi.x0, car0.z - mi.z0) * 10) / 10 };
    }, meetInit);
    ok(meetRes.entered && meetRes.inVehicle && meetRes.drivenDist > 4,
      'carro de evento dos Encontros (encontros.js) 100% dirigível ' + JSON.stringify(meetRes));
  }

  ok(errs.length === 0 && novErrs.length === 0, 'zero erros de console/página ' + JSON.stringify({ errs, novErrs }));

  await b.close();
  console.log(fails.length ? 'FAIL (' + fails.length + ')' : 'PASS');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
