// t520 (ACDM-24 — t513u, t514u, t515u, t520u):
// Medalhas (Ouro/Prata/Bronze) persistentes + anti-adulteração, prêmios em dinheiro/moedas,
// +50 novas corridas (total 100) com auditoria geométrica 0 obstruções, checkpoints antes da curva,
// largada parada 3-2-1 com Solara dando o sinal, botão ✕ no convite e app 🏆 Progresso Corridas no celular.
// Uso: PORT=8820 node test/t520.js [W H tag]   (SHOTS=/workspace/t495/email salva 147 e 148 em 1280x720)
const puppeteer = require('puppeteer-core');
const path = require('path');
const PORT = process.env.PORT || 8820;
const KEYP = process.env.KEYP || 'mbd';
const STORE_PREFIX = process.env.STORE_PREFIX || 'solara-corridas510-v1';
const SHOTS = process.env.SHOTS || '';
const argW = +process.argv[2] || 0, argH = +process.argv[3] || 0, TAG = process.argv[4] || 'solara';
const VPS = argW && argH ? [[argW, argH]] : [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

async function runViewport(w, h) {
  const b = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'],
  });
  const page = await b.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error' && !/404|favicon|Failed to load resource|suno\.com|aguia-solar-som|ERR_/.test(m.text())) errs.push(m.text());
  });
  const touch = w < 900;
  await page.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 });
  await page.evaluate((K, SP) => {
    localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 }));
    localStorage.removeItem(SP);
    localStorage.removeItem(SP + '-prog');
  }, KEYP, STORE_PREFIX);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { if (MBD.home && MBD.home() && MBD.home().data) MBD.home().data.intro = true; });
  await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("corridas") && MBD.nov().get("corridas").built', { timeout: 120000 });
  await sleep(600);

  const label = TAG + ' ' + w + 'x' + h;

  // 1. 100 corridas + auditoria geométrica de pista livre + checkpoints antes da curva (t514u)
  const auditRes = await page.evaluate(async () => {
    const C = MBD.nov().get('corridas');
    const mod = await import('./src/corridas508.js');
    const races = mod.RACES;
    const audit = C.auditSignage();
    let totalTurns = 0, turnsBeforeVertex = 0, badTurns = 0;
    for (const r of races) {
      for (let i = 1; i < r.cpPts.length - 1; i++) {
        const cp = r.cpPts[i];
        if (!cp.isTurn) continue;
        totalTurns++;
        const d = Math.hypot(cp.x - cp.vertexX, cp.z - cp.vertexZ);
        const inSeg = r.segs[i - 1];
        const minExpected = inSeg.len >= 42 ? 14 : 0;
        if (d >= minExpected - 0.1 && d <= 22.1 && Math.abs(d - cp.pullBack) < 0.05) turnsBeforeVertex++;
        else badTurns++;
      }
    }
    return { count: races.length, audit, totalTurns, turnsBeforeVertex, badTurns };
  });
  ok(auditRes.count === 100, label + ': 100 corridas no Festival (' + auditRes.count + ')');
  ok(auditRes.audit.racesChecked === 100 && auditRes.audit.obstructed === 0 && auditRes.audit.wrongSignDir === 0 && auditRes.audit.overlappingBoards === 0 && auditRes.audit.blockersOnTrack === 0 && auditRes.audit.conesOnTrack === 0 && auditRes.audit.signsOnTrack === 0,
    label + ': auditoria geométrica 100 corridas 0 obstruções (placas=' + auditRes.audit.totalSigns + ', obstr=' + auditRes.audit.obstructed + ', blockersOnTrack=' + auditRes.audit.blockersOnTrack + ', conesOnTrack=' + auditRes.audit.conesOnTrack + ')');
  ok(auditRes.totalTurns >= 200 && auditRes.badTurns === 0 && auditRes.turnsBeforeVertex === auditRes.totalTurns,
    label + ': checkpoints de curva antes do vértice (' + auditRes.turnsBeforeVertex + '/' + auditRes.totalTurns + ')');

  // 2. Botão ✕ no convite de corrida (t520u)
  const inviteCheck = await page.evaluate(async () => {
    const C = MBD.nov().get('corridas');
    const mod = await import('./src/corridas508.js');
    const r = mod.RACES.find(x => x.id === 'r51') || mod.RACES[0];
    const G = C.G;
    if (G.player.vehicle) G.leaveCar(true);
    G.player.x = r.startX + 4; G.player.z = r.startZ + 4;
    return { x: r.startX, z: r.startZ, id: r.id };
  });
  await page.waitForFunction('(() => { const c = document.getElementById("corr508Card"); return c && !c.hidden; })()', { timeout: 10000 });
  const closeCheck = await page.evaluate(() => {
    const card = document.getElementById('corr508Card');
    const btn = document.getElementById('corr508Close');
    const cr = card ? card.getBoundingClientRect() : null;
    const br = btn ? btn.getBoundingClientRect() : null;
    const visibleBefore = !!(card && !card.hidden && cr && cr.width > 100 && br && br.width >= 20);
    const topRight = !!(cr && br && br.right >= cr.right - 22 && br.top <= cr.top + 22);
    if (btn) btn.click();
    return { visibleBefore, topRight, hiddenAfter: !!(card && card.hidden) };
  });
  await sleep(500);
  const stillHidden = await page.evaluate(() => {
    const card = document.getElementById('corr508Card');
    return !!(card && card.hidden);
  });
  ok(closeCheck.visibleBefore && closeCheck.topRight && closeCheck.hiddenAfter && stillHidden,
    label + ': botão ✕ no canto superior direito fecha convite e não reabre parado (' + JSON.stringify(closeCheck) + ')');

  // 3. Largada parada 3-2-1 com Solara dando o sinal (t515u)
  const startCheck = await page.evaluate(() => {
    const C = MBD.nov().get('corridas');
    C.startRace('r07', 'media');
    const G = C.G;
    G.snapCam && G.snapCam();
    const st = C.getState();
    const cd = document.getElementById('corr508Countdown');
    return {
      active: !!st.active,
      countdown: st.active ? st.active.countdown : 0,
      released: st.active ? st.active.released : true,
      solaraVisible: st.active ? st.active.solaraVisible : false,
      cdVisible: !!(cd && !cd.hidden),
      cdText: cd ? cd.textContent : '',
      x0: G.player.x, z0: G.player.z,
      r0s: C.rivals[0] ? C.rivals[0].s : -1,
    };
  });
  ok(startCheck.active && startCheck.countdown > 2.0 && !startCheck.released && startCheck.solaraVisible && startCheck.cdVisible,
    label + ': largada parada 3-2-1 travada com Solara visível (' + startCheck.cdText + ')');

  // Tenta acelerar durante 3-2-1 -> carro NÃO sai do lugar
  await page.keyboard.down('KeyW');
  await sleep(600);
  const lockedCheck = await page.evaluate((x0, z0, r0s) => {
    const C = MBD.nov().get('corridas');
    const G = C.G;
    const moved = Math.hypot(G.player.x - x0, G.player.z - z0);
    const rivalMoved = C.rivals[0] ? Math.abs(C.rivals[0].s - r0s) : 0;
    return { moved, rivalMoved, countdown: C.active ? C.active.countdown : 0 };
  }, startCheck.x0, startCheck.z0, startCheck.r0s);
  if (SHOTS && w === 1280 && h === 720) {
    await page.screenshot({ path: path.join(SHOTS, '147-largada-solara-321.png') });
  }
  await page.keyboard.up('KeyW');
  ok(lockedCheck.moved < 0.6 && lockedCheck.rivalMoved < 0.1,
    label + ': carro e rivais travados no grid durante 3-2-1 (moved=' + lockedCheck.moved.toFixed(2) + 'm)');

  // Aguarda liberação no JÁ!
  await page.waitForFunction('(() => { const C = MBD.nov().get("corridas"); return C && C.active && C.active.released === true; })()', { timeout: 45000 });
  await sleep(1100);
  const goCheck = await page.evaluate((r0s) => {
    const C = MBD.nov().get('corridas');
    const rMoved = C.rivals[0] ? C.rivals[0].s - r0s : 0;
    return { released: !!(C.active && C.active.released), rMoved, t: C.active ? C.active.t : 0 };
  }, startCheck.r0s);
  ok(goCheck.released && goCheck.rMoved > 0.5 && goCheck.t > 0.05,
    label + ': liberou no JÁ! e rivais largaram (rival avancou ' + goCheck.rMoved.toFixed(1) + 'm)');

  // 4. Medalhas persistentes (Bronze -> Prata -> Ouro sem regressão), prêmios em $, menu #rm512, portal 3D e anti-adulteração
  const medalFlow = await page.evaluate((SP) => {
    const C = MBD.nov().get('corridas');
    const G = C.G;
    const money0 = G.save.money;

    // Simula chegada em 3º (Bronze)
    C.active.pos = 3; C.active.t = 48.2;
    C._finishRace();
    const res3 = C.lastResult;
    const money3 = G.save.money;
    const bp3 = C.progress['r07'] ? C.progress['r07'].bestPos : 0;

    // Simula chegada em 2º (Prata) -> melhora medalha + bônus
    C.startRace('r07', 'media');
    C.active.countdown = 0; C.active.released = true;
    C.active.pos = 2; C.active.t = 42.5;
    C._finishRace();
    const res2 = C.lastResult;
    const money2 = G.save.money;
    const bp2 = C.progress['r07'] ? C.progress['r07'].bestPos : 0;

    // Simula chegada em 1º (Ouro) -> melhora medalha + bônus 1º Ouro
    C.startRace('r07', 'media');
    C.active.countdown = 0; C.active.released = true;
    C.active.pos = 1; C.active.t = 38.1;
    C._finishRace();
    const res1 = C.lastResult;
    const money1 = G.save.money;
    const bp1 = C.progress['r07'] ? C.progress['r07'].bestPos : 0;

    // Simula chegada em 3º depois de Ouro -> NÃO regride (mantém Ouro = 1)
    C.startRace('r07', 'media');
    C.active.countdown = 0; C.active.released = true;
    C.active.pos = 3; C.active.t = 52.0;
    C._finishRace();
    const bpAfterWorse = C.progress['r07'] ? C.progress['r07'].bestPos : 0;

    // Menu #rm512 mostra medalha na corrida ativa
    C.startRace('r07', 'media');
    const rm = MBD.nov().get('racemenu512');
    if (rm) { rm.update(); rm.setOpen(true); }
    const rmMedalEl = document.getElementById('rm512Medal');
    const rmMedalTxt = rmMedalEl ? rmMedalEl.textContent : '';
    if (rm) rm.setOpen(false);
    C.stopRace('cancel');

    // Portal 3D mostra medalha flutuando em r07
    const r07 = C.portalPool.find(s => s.raceId === 'r07');
    C.G.player.x = 180; C.G.player.z = 560;
    C._updatePortalPool(true);
    const slot07 = C.portalPool.find(s => s.raceId === 'r07');
    const portalMedalVisible = !!(slot07 && slot07.medalGroup && slot07.medalGroup.visible && slot07.medalPos === 1);

    // Anti-adulteração no localStorage (injeta Ouro falso com assinatura inválida)
    const savedValid = localStorage.getItem(SP + '-prog');
    localStorage.setItem(SP + '-prog', JSON.stringify({
      v: 1,
      entries: { r99: { bestPos: 1, bestTimeMs: 12000, wins: 5, runs: 5 } },
      sig: 'forged_sig',
    }));
    const afterTamper = C.reloadProgress();
    const tamperDetected = C.tamperDetected;

    // Restaura progresso limpo + registra mix de Ouro/Prata/Bronze legítimo para testar celular e print
    localStorage.setItem(SP + '-prog', savedValid);
    C.reloadProgress();
    C.recordProgress('orla', 1, 35.4);
    C.recordProgress('r51', 1, 41.2);
    C.recordProgress('r08', 2, 46.8);
    C.recordProgress('r52', 2, 49.3);
    C.recordProgress('r09', 3, 53.1);
    C.hideFinish();

    return {
      bp3, bp2, bp1, bpAfterWorse,
      cash3: money3 - money0,
      cash2: money2 - money3,
      cash1: money1 - money2,
      res1Cash: res1.cash,
      rmMedalTxt,
      portalMedalVisible,
      tamperDetected,
      afterTamperCompleted: afterTamper.completed,
    };
  }, STORE_PREFIX);

  ok(medalFlow.bp3 === 3 && medalFlow.bp2 === 2 && medalFlow.bp1 === 1 && medalFlow.bpAfterWorse === 1,
    label + ': medalhas Bronze->Prata->Ouro sem regressão (' + [medalFlow.bp3, medalFlow.bp2, medalFlow.bp1, medalFlow.bpAfterWorse].join('->') + ')');
  ok(medalFlow.cash3 > 0 && medalFlow.cash2 > medalFlow.cash3 && medalFlow.cash1 > medalFlow.cash2,
    label + ': prêmios em $ escalam por posição + bônus ($' + medalFlow.cash3 + ' < $' + medalFlow.cash2 + ' < $' + medalFlow.cash1 + ')');
  ok(medalFlow.rmMedalTxt.includes('Ouro'), label + ': medalha visível no menu #rm512 (' + medalFlow.rmMedalTxt + ')');
  ok(medalFlow.portalMedalVisible, label + ': medalha 3D metálica visível no portal da corrida');
  ok(medalFlow.tamperDetected && medalFlow.afterTamperCompleted === 0, label + ': proteção anti-adulteração rejeitou localStorage forjado');

  // 5. Tabela de Progressão das Corridas no Celular (t520u)
  const phoneCheck = await page.evaluate(() => {
    const C = MBD.nov().get('corridas');
    const ui = C.G.ui;
    ui.openPhone();
    const appBtn = document.querySelector('#phBody .apps [data-p="corridas520"]');
    const hasAppBtn = !!appBtn;
    if (appBtn) appBtn.click();
    const done = document.getElementById('corr520Done')?.textContent;
    const left = document.getElementById('corr520Left')?.textContent;
    const total = document.getElementById('corr520Total')?.textContent;
    const pct = document.getElementById('corr520Pct')?.textContent;
    const gold = document.getElementById('corr520Gold')?.textContent;
    const silver = document.getElementById('corr520Silver')?.textContent;
    const bronze = document.getElementById('corr520Bronze')?.textContent;
    const rows = document.querySelectorAll('#corr520Table tbody tr').length;
    return { hasAppBtn, done, left, total, pct, gold, silver, bronze, rows };
  });
  ok(phoneCheck.hasAppBtn && phoneCheck.done === '6' && phoneCheck.left === '94' && phoneCheck.total === '100' && phoneCheck.pct === '6%' && phoneCheck.rows === 100,
    label + ': tabela no celular OK (done=' + phoneCheck.done + ', left=' + phoneCheck.left + ', total=' + phoneCheck.total + ', pct=' + phoneCheck.pct + ', rows=' + phoneCheck.rows + ')');
  ok((phoneCheck.gold || '').includes('3') && (phoneCheck.silver || '').includes('2') && (phoneCheck.bronze || '').includes('1'),
    label + ': contagem Ouro/Prata/Bronze no celular (' + phoneCheck.gold + ' / ' + phoneCheck.silver + ' / ' + phoneCheck.bronze + ')');

  if (SHOTS && w === 1280 && h === 720) {
    await sleep(300);
    await page.screenshot({ path: path.join(SHOTS, '148-medalhas-tabela-celular.png') });
  }

  // Fecha celular e checa HUD sem sobreposição
  await page.evaluate(() => { MBD.nov().get('corridas').G.ui.closePhone(); });
  await sleep(300);
  const hudCheck = await page.evaluate(() => {
    const ids = ['topR', 'bPause', 'vida489Hud', 'mapw'];
    const rects = [];
    for (const id of ids) {
      const e = document.getElementById(id);
      if (!e || e.hidden || !e.offsetParent) continue;
      const r = e.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) rects.push({ id, l: r.left, r: r.right, t: r.top, b: r.bottom });
    }
    const overlaps = [];
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i], b = rects[j];
        const ox = Math.min(a.r, b.r) - Math.max(a.l, b.l);
        const oy = Math.min(a.b, b.b) - Math.max(a.t, b.t);
        if (ox > 4 && oy > 4) overlaps.push(a.id + ' x ' + b.id);
      }
    }
    return { overlaps };
  });
  ok(hudCheck.overlaps.length === 0, label + ': HUD sem sobreposição' + (hudCheck.overlaps.length ? ' (' + hudCheck.overlaps.join(', ') + ')' : ''));
  ok(errs.length === 0, label + ': zero erros de console/página' + (errs.length ? ' -> ' + errs.slice(0, 3).join(' | ') : ''));

  await b.close();
}

(async () => {
  for (const [w, h] of VPS) await runViewport(w, h);
  console.log('\n=== RESUMO t520 (' + TAG + '): ' + (fails.length === 0 ? 'PASS' : 'FAIL (' + fails.length + ')') + ' ===');
  if (fails.length) console.log(fails.join('\n'));
  process.exit(fails.length ? 1 : 0);
})();
