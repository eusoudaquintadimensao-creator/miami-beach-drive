// t514: Auditoria 100% das placas/flechas das corridas (direção certa, de frente ao piloto e zero obstruções),
// escolha de dificuldade (Fácil/Média/Difícil) com efeito real em rivais/prêmio,
// e corridas Curtas, Médias, Longas e Ultra Longas (validação geométrica + execução real + zero sobreposição HUD).
// uso: PORT=8818 node test/t514.js W H tag   (SHOTS=/workspace/t495/email salva 127 e 128 no Solara 1280x720)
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
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("corridas") && MBD.nov().get("corridas").built', { timeout: 240000 });
  await sleep(600);
  const ev = (f, ...a) => page.evaluate(f, ...a);
  const VP = '[' + TAG + ' ' + W + 'x' + H + '] ';

  // 1. Auditoria geométrica de TODAS as placas/flechas de TODAS as 50 corridas
  const audit = await ev(() => MBD.nov().get('corridas').auditSignage());
  ok(audit.racesChecked === 50 && audit.totalSigns >= 140 &&
     audit.correctDirection === audit.totalSigns &&
     audit.facingDriver === audit.totalSigns &&
     audit.unobstructed === audit.totalSigns &&
     audit.obstructed === 0 &&
     audit.overlappingBoards === 0,
    VP + 'auditoria 100% placas (direção, frente ao piloto, 0 obstruções, 0 sobreposições) ' + JSON.stringify({
      racesChecked: audit.racesChecked, totalSigns: audit.totalSigns,
      correctDirection: audit.correctDirection, facingDriver: audit.facingDriver,
      unobstructed: audit.unobstructed, obstructed: audit.obstructed,
      overlappingBoards: audit.overlappingBoards, bad: audit.details.slice(0, 4),
    }));

  // 2. Validação das 4 categorias de distância (Curta, Média, Longa, Ultra Longa) + geometria 100% firme
  const distCheck = await ev(async (forbSrc) => {
    const forb = new RegExp(forbSrc, 'i');
    const m = await import(new URL('src/corridas508.js', location.href));
    const w = await import(new URL('src/world.js', location.href));
    const counts = { curta: 0, media: 0, longa: 0, ultra: 0 };
    const ultraIds = [];
    const p = { x: 0, y: 0, z: 0, h: 0, seg: 0, u: 0 };
    let offRoad = 0, wet = 0, hits = 0, oob = 0, badBrand = 0;
    for (const r of m.RACES) {
      counts[r.distTier]++;
      if (r.distTier === 'ultra') ultraIds.push({ id: r.id, km: r.km });
      if (forb.test(r.name) || forb.test(r.cat)) badBrand++;
      for (let i = 0; i <= 30; i++) {
        m.sampleRacePath(r, (i / 30) * r.totalLen, p);
        if (!(p.x >= w.BOUNDS.x0 && p.x <= w.BOUNDS.x1 && p.z >= w.BOUNDS.z0 && p.z <= w.BOUNDS.z1)) oob++;
        if (!w.isRoad(p.x, p.z)) offRoad++;
        if (w.groundY(p.x, p.z) < -0.05) wet++;
        for (const bx of w.BOXES) {
          if (bx.boatOnly) continue;
          if (p.x > bx.x0 - 0.9 && p.x < bx.x1 + 0.9 && p.z > bx.z0 - 0.9 && p.z < bx.z1 + 0.9 && bx.h > 0.5) { hits++; break; }
        }
      }
    }
    return { total: m.RACES.length, counts, ultraIds, offRoad, wet, hits, oob, badBrand };
  }, FORBIDDEN.source);
  ok(distCheck.total === 50 && distCheck.counts.curta >= 10 && distCheck.counts.media >= 10 &&
     distCheck.counts.longa >= 5 && distCheck.counts.ultra >= 5 &&
     distCheck.offRoad === 0 && distCheck.wet === 0 && distCheck.hits === 0 && distCheck.oob === 0 && distCheck.badBrand === 0,
    VP + '4 categorias de distância + geometria 100% firme ' + JSON.stringify(distCheck));

  // 3. Cartão pré-corrida (Fácil/Média/Difícil + Curta/Média/Longa/Ultra Longa) sem sobreposição HUD
  await ev(() => {
    MBD.setHour(16.2);
    MBD.teleport(300, 390 + 26, Math.PI);
    MBD.sim(18, 1 / 30);
    return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  await sleep(600);
  const cardCheck = await ev(() => {
    const card = document.getElementById('corr508Card');
    const r = card ? card.getBoundingClientRect() : null;
    const W = innerWidth, H = innerHeight;
    const ids = ['corr508Diff-facil', 'corr508Diff-media', 'corr508Diff-dificil',
                 'corr508Tier-curta', 'corr508Tier-media', 'corr508Tier-longa', 'corr508Tier-ultra', 'corr508Start'];
    const present = ids.every(id => !!document.getElementById(id));
    const inBounds = !!(r && r.width > 120 && r.height > 60 && r.left >= 0 && r.right <= W + 1 && r.top >= 0 && r.bottom <= H + 1);
    const bar = document.getElementById('top') || document.getElementById('quick');
    const br = bar ? bar.getBoundingClientRect() : null;
    const ovTop = !!(r && br && br.width > 0 && br.height > 0 && !(r.right <= br.left || r.left >= br.right || r.bottom <= br.top || r.top >= br.bottom));
    return { hidden: !card || card.hidden, present, inBounds, ovTop, rect: r ? { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) } : null };
  });
  ok(!cardCheck.hidden && cardCheck.present && cardCheck.inBounds && !cardCheck.ovTop,
    VP + 'cartão pré-corrida visível com Dificuldade + Distância e dentro da tela ' + JSON.stringify(cardCheck));

  if (SHOTS && TAG === 'solara' && W === 1280 && H === 720) {
    await sleep(1800);
    await ev(() => { MBD.sim(6, 1 / 30); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); });
    await page.screenshot({ path: SHOTS + '/127-corrida-dificuldade-distancia.png' });
  }

  // 4. Testar seleção de Ultra Longa via botão no cartão + iniciar corrida Ultra Longa
  await page.click('#corr508Tier-ultra');
  await sleep(150);
  const ultraPick = await ev(() => {
    const badge = document.getElementById('corr508DistBadge');
    const C = MBD.nov().get('corridas');
    return { badge: badge ? badge.textContent : '', selected: C._selectedRace ? { id: C._selectedRace.id, tier: C._selectedRace.distTier, km: C._selectedRace.km } : null };
  });
  ok(ultraPick.selected && ultraPick.selected.tier === 'ultra' && ultraPick.selected.km >= 5.0 && /Ultra Longa/.test(ultraPick.badge),
    VP + 'filtro Ultra Longa seleciona corrida >= 5 km ' + JSON.stringify(ultraPick));

  await page.click('#corr508Diff-dificil');
  await page.click('#corr508Start');
  await ev(() => { MBD.sim(12, 1 / 30); });
  const ultraRun = await ev(() => {
    const C = MBD.nov().get('corridas');
    const inf = C.info();
    const bar = document.getElementById('corr508Bar');
    const br = bar ? bar.getBoundingClientRect() : null;
    const rm = document.getElementById('rm512Btn');
    const rr = rm ? rm.getBoundingClientRect() : null;
    const ovRm = !!(br && rr && rr.width > 0 && !(br.right <= rr.left || br.left >= rr.right || br.bottom <= rr.top || br.top >= rr.bottom));
    return {
      active: inf.active,
      arrows: inf.activeArrows,
      cones: inf.activeCones,
      blockers: inf.activeBlockers,
      barH: br ? Math.round(br.height) : 999,
      diffTxt: document.getElementById('corr508BarDiff') ? document.getElementById('corr508BarDiff').textContent : '',
      ovRm,
    };
  });
  ok(ultraRun.active && ultraRun.active.distTier === 'ultra' && ultraRun.active.difficulty === 'dificil' &&
     ultraRun.arrows >= 4 && ultraRun.cones >= 10 && ultraRun.barH <= 34 && !ultraRun.ovRm && ultraRun.diffTxt === 'Difícil',
    VP + 'corrida Ultra Longa em Difícil roda limpa com HUD compacta ' + JSON.stringify(ultraRun));

  // 5. Efeito real da dificuldade nos rivais (Fácil vs Difícil)
  const diffEffect = await ev(() => {
    const C = MBD.nov().get('corridas');
    C.startRace('orla', 'facil');
    MBD.sim(50, 1 / 30);
    const sFacil = C.rivals.reduce((a, r) => a + r.s, 0) / C.rivals.length;
    const vFacil = C.rivals.reduce((a, r) => a + r.speed, 0) / C.rivals.length;
    C.startRace('orla', 'dificil');
    MBD.sim(50, 1 / 30);
    const sDif = C.rivals.reduce((a, r) => a + r.s, 0) / C.rivals.length;
    const vDif = C.rivals.reduce((a, r) => a + r.speed, 0) / C.rivals.length;
    C.stopRace('cancel');
    return {
      sFacil: Math.round(sFacil * 10) / 10, sDif: Math.round(sDif * 10) / 10,
      vFacil: Math.round(vFacil * 10) / 10, vDif: Math.round(vDif * 10) / 10,
    };
  });
  ok(diffEffect.vDif > diffEffect.vFacil * 1.35 && diffEffect.sDif > diffEffect.sFacil * 1.30,
    VP + 'dificuldade Difícil acelera rivais de verdade vs Fácil ' + JSON.stringify(diffEffect));

  // 6. Conferir curva à ESQUERDA (palmeiras) e curva à DIREITA (r12) + print 128 da placa desobstruída
  const leftTurn = await ev(() => {
    const C = MBD.nov().get('corridas');
    C.startRace('palmeiras', 'media');
    MBD.setHour(16.2);
    // Aproxima-se da 1ª curva [300, -450] vindo de [300, -240] (direção Norte -Z -> vira Oeste -X = ESQUERDA)
    MBD.teleport(300, -426, Math.PI);
    MBD.sim(110, 1 / 30); // deixa o toast de largada sumir naturalmente
    MBD.teleport(300, -426, Math.PI);
    MBD.sim(4, 1 / 30);
    const s0 = C._placedSigns[0];
    const a0 = C.arrowPool[0];
    return { dir: s0 && s0.dir, matOk: a0 && a0.board.material === C.arrMatL, obstructed: s0 && s0.obstructed, boardY: s0 && s0.boardY };
  });
  ok(leftTurn.dir === 'left' && leftTurn.matOk && leftTurn.obstructed === false,
    VP + 'curva à ESQUERDA (palmeiras) com placa apontando esquerda e 0 obstrução ' + JSON.stringify(leftTurn));

  if (SHOTS && TAG === 'solara' && W === 1280 && H === 720) {
    await sleep(3400);
    await ev(() => { MBD.teleport(300, -428, Math.PI); MBD.sim(4, 1 / 30); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); });
    await sleep(200);
    await page.screenshot({ path: SHOTS + '/128-corrida-placa-curva-desobstruida.png' });
  }

  const rightTurn = await ev(() => {
    const C = MBD.nov().get('corridas');
    // r12: [300,210] -> [300,450] -> [180,450] (indo Sul +Z -> vira Oeste -X = DIREITA do piloto)
    C.startRace('r12', 'media');
    MBD.teleport(300, 424, 0);
    MBD.sim(10, 1 / 30);
    const s0 = C._placedSigns[0];
    const a0 = C.arrowPool[0];
    C.stopRace('cancel');
    return { dir: s0 && s0.dir, matOk: a0 && a0.board.material === C.arrMatR, obstructed: s0 && s0.obstructed, boardY: s0 && s0.boardY };
  });
  ok(rightTurn.dir === 'right' && rightTurn.matOk && rightTurn.obstructed === false,
    VP + 'curva à DIREITA (r12) com placa apontando direita e 0 obstrução ' + JSON.stringify(rightTurn));

  ok(errs.length === 0, VP + 'zero erros de console/página ' + JSON.stringify(errs));
  await b.close();
  if (fails.length) {
    console.error('FAILS:', fails.length);
    process.exit(1);
  }
  console.log('ALL OK (' + TAG + ' ' + W + 'x' + H + ')');
})();
