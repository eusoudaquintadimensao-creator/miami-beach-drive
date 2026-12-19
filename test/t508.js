// t508: Festival Solara / Festival Neon — 5 corridas de velocidade em mundo aberto.
// Valida: 5 portais construídos em vias válidas (sem água/prédios), todos os checkpoints e trechos em asfalto,
// início de corrida na beira da praia (botão + entrada automática no carro), 3 rivais de IA, avanço por checkpoints,
// placar de posição/tempo, chegada com pódio + recorde + moedas, botão "✕ Sair da corrida" e zero erros.
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const PORT = process.env.PORT || 8818, KEY = process.env.KEYP || 'mbd', SHOTS = process.env.SHOTS || '';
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
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("corridas")', { timeout: 240000 });
  const novErrs = await page.evaluate(() => MBD.nov().errs || []);
  if (novErrs.length) console.log('NOV ERRS:', novErrs);
  await page.waitForFunction('MBD.nov().get("corridas").built', { timeout: 240000 });
  await sleep(400);
  const ev = (f, ...a) => page.evaluate(f, ...a);

  // 1. 5 portais construídos
  const inf = await ev(() => MBD.nov().get('corridas').info());
  ok(inf.built && inf.races === 5 && inf.portals === 5 && inf.rivals === 3, '5 corridas, 5 portais e 3 rivais construídos ' + JSON.stringify(inf));

  // 2. Validação de todos os 5 percursos (portais, checkpoints e 40 amostras por corrida): 100% em asfalto, fora da água e sem colidir com prédios
  const routeCheck = await ev(async () => {
    const m = await import(new URL('src/corridas508.js', location.href));
    const w = await import(new URL('src/world.js', location.href));
    const p = { x: 0, y: 0, z: 0, h: 0, seg: 0, u: 0 };
    let offRoad = 0, wet = 0, hits = 0, checked = 0;
    const bad = [];
    for (const r of m.RACES) {
      for (let i = 0; i <= 40; i++) {
        m.sampleRacePath(r, (i / 40) * r.totalLen, p);
        checked++;
        const onR = w.isRoad(p.x, p.z);
        const gy = w.groundY(p.x, p.z);
        let hit = false;
        for (const bx of w.BOXES) {
          if (bx.boatOnly) continue;
          if (p.x > bx.x0 - 1.0 && p.x < bx.x1 + 1.0 && p.z > bx.z0 - 1.0 && p.z < bx.z1 + 1.0 && bx.y1 > 0.5) { hit = true; break; }
        }
        if (!onR) { offRoad++; if (bad.length < 5) bad.push({ r: r.id, x: Math.round(p.x), z: Math.round(p.z), why: 'offRoad' }); }
        if (gy < -0.05) { wet++; if (bad.length < 5) bad.push({ r: r.id, x: Math.round(p.x), z: Math.round(p.z), why: 'wet' }); }
        if (hit) { hits++; if (bad.length < 5) bad.push({ r: r.id, x: Math.round(p.x), z: Math.round(p.z), why: 'hit' }); }
      }
    }
    return { checked, offRoad, wet, hits, bad };
  });
  ok(routeCheck.offRoad === 0 && routeCheck.wet === 0 && routeCheck.hits === 0, 'todas as 5 corridas 100% em ruas válidas (sem água/prédios) ' + JSON.stringify(routeCheck));

  // 3. Aproximar do portal da Orla a pé -> botão "🏁 Iniciar corrida" aparece -> clicar inicia corrida e coloca o jogador no carro
  const nearRes = await ev(() => {
    if (MBD.state.inVehicle) MBD.leaveCar(true);
    MBD.setHour(16.2); // luz dourada de fim de tarde bonita para screenshot
    MBD.teleport(300, 408, Math.PI);
    MBD.sim(12, 1 / 30);
    const btn = document.getElementById('corr508Start');
    return { near: !!(MBD.nov().get('corridas').nearPortal), visible: !!(btn && !btn.hidden), txt: btn && btn.textContent };
  });
  ok(nearRes.near && nearRes.visible && /Iniciar corrida/.test(nearRes.txt || ''), 'botão Iniciar corrida aparece perto do portal da Orla ' + JSON.stringify(nearRes));

  // Screenshot 112: portal luminoso na beira da praia com carros na largada
  await page.click('#corr508Start');
  await ev(() => { MBD.sim(6, 1 / 30); });
  await sleep(300);
  if (SHOTS && TAG === 'solara') {
    await page.screenshot({ path: SHOTS + '/112-corrida-portal-orla.png' });
  }

  const startRes = await ev(() => {
    const C = MBD.nov().get('corridas');
    const bar = document.getElementById('corr508Bar');
    return {
      inVehicle: MBD.state.inVehicle,
      info: C.info(),
      barVis: !!(bar && !bar.hidden),
      posTxt: document.getElementById('corr508Pos')?.textContent,
      cpTxt: document.getElementById('corr508Cp')?.textContent,
      cpVis: !!(C.cpGroup && C.cpGroup.visible),
    };
  });
  ok(startRes.inVehicle && startRes.info.active && startRes.info.active.rivalsVisible === 3 && startRes.barVis && startRes.cpVis,
    'corrida iniciada automaticamente no carro com 3 rivais, checkpoint e HUD ' + JSON.stringify(startRes));

  // 4. Avançar na corrida: rivais se movem, cronômetro avança, checkpoints atualizam
  const midRes = await ev(() => {
    const C = MBD.nov().get('corridas');
    const r0 = C.rivals.map(r => r.s);
    // Avança para perto do checkpoint 2 para capturar cena dinâmica com rivais e checkpoint à frente
    const pt1 = C.active.race.pts[1];
    MBD.teleport(pt1[0], pt1[1], Math.PI);
    MBD.sim(30, 1 / 30); // passa pelo checkpoint 1 e deixa rivais correrem
    const r1 = C.rivals.map(r => r.s);
    const pt2 = C.active.race.pts[2];
    // posiciona jogador 38 m atrás do checkpoint 2, junto com os rivais
    MBD.teleport(pt2[0], pt2[1] + 38, Math.PI);
    MBD.sim(10, 1 / 30);
    return {
      cpIdx: C.active && C.active.cpIdx,
      t: C.active && C.active.t,
      rivalsMoved: r1.every((v, i) => v > r0[i] + 5),
      posTxt: document.getElementById('corr508Pos')?.textContent,
      cpTxt: document.getElementById('corr508Cp')?.textContent,
      timeTxt: document.getElementById('corr508Time')?.textContent,
    };
  });
  ok(midRes.cpIdx >= 2 && midRes.t > 1 && midRes.rivalsMoved, 'checkpoints, rivais e cronômetro atualizando ' + JSON.stringify(midRes));

  await sleep(300);
  if (SHOTS && TAG === 'solara') {
    await page.screenshot({ path: SHOTS + '/113-corrida-checkpoints-rivais.png' });
  }

  // 5. Completar todos os checkpoints até a linha de chegada -> pódio + recorde + moedas
  const finRes = await ev(() => {
    const C = MBD.nov().get('corridas');
    const vida = MBD.nov().get('vida');
    const coinsBefore = vida ? vida.count : 0;
    const pts = C.active.race.pts;
    for (let i = C.active.cpIdx; i < pts.length; i++) {
      MBD.teleport(pts[i][0], pts[i][1], Math.PI);
      MBD.sim(4, 1 / 30);
      if (!C.active) break;
    }
    const coinsAfter = vida ? vida.count : 0;
    const finCard = document.getElementById('corr508Finish');
    return {
      activeAfter: !!C.active,
      finVisible: !!(finCard && !finCard.hidden),
      finTitle: C.finTitle && C.finTitle.textContent,
      lastResult: C.lastResult,
      coinsDelta: coinsAfter - coinsBefore,
      savedRecord: C.records && C.records.orla,
    };
  });
  ok(!finRes.activeAfter && finRes.finVisible && finRes.lastResult && finRes.savedRecord > 0 && finRes.coinsDelta > 0,
    'chegada com pódio, recorde salvo e moedas creditadas ' + JSON.stringify(finRes));

  // 6. Iniciar outra corrida e testar o botão "✕ Sair da corrida" encerrando limpo
  const exitRes = await ev(() => {
    const C = MBD.nov().get('corridas');
    C.hideFinish();
    C.startRace('centro');
    MBD.sim(10, 1 / 30);
    const activeBefore = !!C.active;
    document.getElementById('corr508Exit').click();
    MBD.sim(4, 1 / 30);
    const bar = document.getElementById('corr508Bar');
    return {
      activeBefore,
      activeAfter: !!C.active,
      barHidden: !!(bar && bar.hidden),
      rivalsHidden: C.rivals.every(r => !r.group.visible),
      cpHidden: !C.cpGroup.visible,
    };
  });
  ok(exitRes.activeBefore && !exitRes.activeAfter && exitRes.barHidden && exitRes.rivalsHidden && exitRes.cpHidden,
    'botão Sair da corrida encerra limpo ' + JSON.stringify(exitRes));

  ok(errs.length === 0 && novErrs.length === 0, 'zero erros de console/página ' + JSON.stringify({ errs, novErrs }));

  await b.close();
  console.log(fails.length ? ('FAILS: ' + fails.join(' | ')) : 'ALL PASS t508 (' + TAG + ')');
  process.exit(fails.length ? 1 : 0);
})();
