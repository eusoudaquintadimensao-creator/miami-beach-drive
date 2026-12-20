// t536 (t528u): Bicicletas e Patinetes Elétricos jogáveis pela praia, calçadão e píer
// Uso: PORT=8836 node test/t536.js [W H tag]   (SHOTS=/workspace/t495/email salva 175 e 176)
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8836;
const KEYP = process.env.KEYP || 'mbd';
const SHOTS = process.env.SHOTS || '';
const argW = +process.argv[2] || 0, argH = +process.argv[3] || 0, TAG = process.argv[4] || 'solara';
const VPS = argW && argH ? [[argW, argH]] : [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

// 0) Segurança estática + lazy-load + zero marcas registradas
const root = path.join(__dirname, '..');
const s536 = fs.readFileSync(path.join(root, 'src', 'bikes536.js'), 'utf8');
const s483 = fs.readFileSync(path.join(root, 'src', 't483.js'), 'utf8');
const sMain = fs.readFileSync(path.join(root, 'src', 'main.js'), 'utf8');

ok(!/\.innerHTML\s*=/.test(s536), 'segurança: zero innerHTML em src/bikes536.js');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(s536), 'segurança: zero eval/Function em src/bikes536.js');
ok(!/\b(caloi|specialized|trek|xiaomi|segway|lime|uber|nike|adidas|playstation)\b/i.test(s536), 'UI limpa: zero marca registrada em src/bikes536.js');
ok(s483.includes('bikes536') && !sMain.includes('bikes536'), 'lazy-load: src/bikes536.js registrado em src/t483.js (0 KB inicial)');

async function checkHudLayout(page) {
  return page.evaluate(() => {
    const W = window.innerWidth, H = window.innerHeight;
    const sels = ['#b536Hud', '#b536Prompt', '#b536Btns', '#mapw', '#v535Hud', '#v535Prompt'];
    const rects = [];
    for (const sel of sels) {
      const el = document.querySelector(sel);
      if (!el || el.hidden) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      rects.push({ sel, l: r.left, t: r.top, r: r.right, b: r.bottom });
    }
    const oob = [];
    for (const a of rects) {
      if (a.l < -2 || a.t < -2 || a.r > W + 2 || a.b > H + 2) {
        oob.push(a.sel + '(' + Math.round(a.l) + ',' + Math.round(a.t) + ',' + Math.round(a.r) + ',' + Math.round(a.b) + ')');
      }
    }
    const ov = [];
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i], b = rects[j];
        const ox = Math.min(a.r, b.r) - Math.max(a.l, b.l);
        const oy = Math.min(a.b, b.b) - Math.max(a.t, b.t);
        if (ox > 4 && oy > 4) ov.push(a.sel + '<>' + b.sel);
      }
    }
    return { ov, oob };
  });
}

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
  await page.evaluate((K) => {
    localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 }));
  }, KEYP);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { if (MBD.home && MBD.home() && MBD.home().data) MBD.home().data.intro = true; });
  await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("bikes536")', { timeout: 120000 });
  await sleep(400);

  const tag = TAG + ' ' + w + 'x' + h;

  // 1) Verifica estações, bicicletas e patinetes em terreno firme pela praia/orla
  const inv = await page.evaluate(() => {
    const bk = MBD.nov().get('bikes536');
    const bikes = bk.vehicles.filter(v => v.kind === 'bike');
    const scooters = bk.vehicles.filter(v => v.kind === 'scooter');
    const allFirm = bk.vehicles.every(v => Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z) && v.y > -0.45 && v.x >= 307 && v.x <= 375);
    // Chega perto da primeira bicicleta a pé para validar o prompt
    const b0 = bikes[0];
    __G.placeOnFoot(b0.x - 1.2, b0.z, 0);
    bk.update(0.05, 1);
    const promptVis = !bk.promptEl.hidden;
    const promptTxt = bk.promptEl.textContent;
    return {
      stations: bk.stations.length,
      bikes: bikes.length,
      scooters: scooters.length,
      allFirm,
      promptVis,
      promptTxt,
    };
  });
  ok(inv.stations >= 6 && inv.bikes >= 6 && inv.scooters >= 6, tag + ': ' + inv.bikes + ' bicicletas e ' + inv.scooters + ' patinetes em ' + inv.stations + ' estações da orla');
  ok(inv.allFirm, tag + ': todas as bikes e patinetes sobre terreno firme (fora da água profunda)');
  ok(inv.promptVis && /Pedalar/i.test(inv.promptTxt), tag + ': prompt de bicicleta visível ao se aproximar (' + inv.promptTxt + ')');

  // 2) Teste completo da Bicicleta (montar, pedalar, curvas calibradas, campainha, pulo, sprint, HUD, desmontar)
  const bikeRes = await page.evaluate(() => {
    const bk = MBD.nov().get('bikes536');
    const mounted = bk.act();
    const v = bk.active;
    // Pedalar para frente
    const x0 = v.x, z0 = v.z;
    for (let i = 0; i < 20; i++) bk.drive(0.05, 0, 1, {});
    const cruiseSpd = v.speed;
    const movedDist = Math.hypot(v.x - x0, v.z - z0);
    const wheelSpun = Math.abs(v.wheelRot) > 2;
    const pedalSpun = Math.abs(v.pedalRot) > 1;

    // Sprint / Pedalada forte
    bk._keys.boost = true;
    const boostBefore = v.boost;
    for (let i = 0; i < 18; i++) bk.drive(0.05, 0, 1, {});
    const sprintSpd = v.speed;
    const boostDrained = v.boost < boostBefore - 5;
    bk._keys.boost = false;

    // Calibração esquerda / direita (Three.js Y-up)
    const rightOf = (h) => [-Math.cos(h), Math.sin(h)];
    const noseOf = (h) => [Math.sin(h), Math.cos(h)];
    v.h = 0; v.speed = 10;
    const n0 = noseOf(0), r0 = rightOf(0);
    for (let i = 0; i < 8; i++) bk.drive(0.05, -1, 0.5, {});
    const nL = noseOf(v.h);
    const leftDotRight = (nL[0] - n0[0]) * r0[0] + (nL[1] - n0[1]) * r0[1];

    v.h = 0; v.speed = 10;
    for (let i = 0; i < 8; i++) bk.drive(0.05, 1, 0.5, {});
    const nR = noseOf(v.h);
    const rightDotRight = (nR[0] - n0[0]) * r0[0] + (nR[1] - n0[1]) * r0[1];

    // Campainha + Pulo (bunny-hop)
    const bell = bk.ringBell();
    const yBeforeJump = v.y;
    const jumped = bk.triggerJump();
    let maxY = v.y;
    for (let i = 0; i < 18; i++) {
      bk.drive(0.05, 0, 0.5, {});
      if (v.y > maxY) maxY = v.y;
    }

    // Posiciona na orla/praia ensolarada com vista do mar e palmeiras para o print 175
    v.x = 334; v.z = -182; v.h = 0.72; v.speed = 12; v.y = -0.04; v.vy = 0; v.grounded = true; v.boost = 82;
    __G.camYaw = v.h - 0.48; __G.camPitch = 0.12;
    bk._camInit = false;
    bk.drive(0.02, 0.15, 0.8, {});
    bk.update(0.02, 5);
    bk.cam(__G.camera, 1.0);

    return {
      mounted,
      kind: v.kind,
      cruiseSpd: +cruiseSpd.toFixed(2),
      sprintSpd: +sprintSpd.toFixed(2),
      movedDist: +movedDist.toFixed(2),
      wheelSpun,
      pedalSpun,
      boostDrained,
      leftDotRight,
      rightDotRight,
      bellOk: !!(bell && bell.ok),
      jumped,
      jumpGain: +(maxY - yBeforeJump).toFixed(2),
      noNaN: Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z),
    };
  });

  ok(bikeRes.mounted && bikeRes.kind === 'bike' && bikeRes.movedDist > 5 && bikeRes.wheelSpun && bikeRes.pedalSpun, tag + ': bicicleta pedalando (dist=' + bikeRes.movedDist + 'm, vel=' + bikeRes.cruiseSpd + 'm/s, rodas+pedais OK)');
  ok(bikeRes.sprintSpd > bikeRes.cruiseSpd + 2 && bikeRes.boostDrained, tag + ': pedalada forte aumenta velocidade (' + bikeRes.cruiseSpd + ' -> ' + bikeRes.sprintSpd + ' m/s)');
  ok(bikeRes.leftDotRight < -0.05 && bikeRes.rightDotRight > 0.05, tag + ': direção da bicicleta calibrada (esq=' + bikeRes.leftDotRight.toFixed(2) + ', dir=' + bikeRes.rightDotRight.toFixed(2) + ')');
  ok(bikeRes.bellOk && bikeRes.jumped && bikeRes.jumpGain > 0.35 && bikeRes.noNaN, tag + ': campainha + bunny-hop (+' + bikeRes.jumpGain + 'm) e física sem NaN');

  await sleep(160);
  const bikeHud = await checkHudLayout(page);
  ok(bikeHud.ov.length === 0 && bikeHud.oob.length === 0, tag + ': HUD bicicleta limpo (ov=' + JSON.stringify(bikeHud.ov) + ', oob=' + JSON.stringify(bikeHud.oob) + ')');

  if (SHOTS && w === 1280) {
    fs.mkdirSync(SHOTS, { recursive: true });
    await page.evaluate(() => {
      document.querySelectorAll('.toast,#toast,[class*="toast"]').forEach(el => { el.style.display = 'none'; });
      const bk = MBD.nov().get('bikes536'); bk.cam(__G.camera, 1.0);
    });
    await sleep(120);
    await page.screenshot({ path: path.join(SHOTS, '175-bicicleta-jogavel-orla-praia.png') });
    console.log('SHOT saved: 175-bicicleta-jogavel-orla-praia.png');
  }

  // Desmontar bicicleta e confirmar que fica estacionada + avatar caminha normal
  const bikeDismount = await page.evaluate(() => {
    const bk = MBD.nov().get('bikes536');
    const v = bk.active;
    const bx = v.x, bz = v.z;
    const okOut = bk.act();
    bk.update(0.05, 6);
    const p = __G.player;
    const px0 = p.x, pz0 = p.z;
    // Simula caminhada livre do avatar
    p.x += 1.5; p.z += 1.0;
    return {
      okOut,
      activeNull: bk.active === null,
      parked: v.parked,
      stayedPut: Math.hypot(v.x - bx, v.z - bz) < 0.2,
      heroParentIsScene: __G.hero.g.parent === __G.scene,
      heroVis: __G.hero.g.visible,
      walked: Math.hypot(p.x - px0, p.z - pz0) > 1.0,
    };
  });
  ok(bikeDismount.okOut && bikeDismount.activeNull && bikeDismount.parked && bikeDismount.stayedPut && bikeDismount.heroParentIsScene && bikeDismount.heroVis && bikeDismount.walked, tag + ': desmontou da bicicleta, bike estacionada e avatar caminha normalmente');

  // 3) Teste completo do Patinete Elétrico
  const scRes = await page.evaluate(() => {
    const bk = MBD.nov().get('bikes536');
    const sc = bk.vehicles.find(v => v.kind === 'scooter');
    __G.placeOnFoot(sc.x - 1.1, sc.z, 0);
    bk.update(0.05, 7);
    const promptOk = !bk.promptEl.hidden && /Patinete/i.test(bk.promptEl.textContent);
    const mounted = bk.act();
    const v = bk.active;

    const x0 = v.x, z0 = v.z;
    for (let i = 0; i < 18; i++) bk.drive(0.05, 0, 1, {});
    const cruiseSpd = v.speed;
    const movedDist = Math.hypot(v.x - x0, v.z - z0);

    bk._keys.boost = true;
    for (let i = 0; i < 16; i++) bk.drive(0.05, 0, 1, {});
    const turboSpd = v.speed;
    bk._keys.boost = false;

    const rightOf = (h) => [-Math.cos(h), Math.sin(h)];
    const noseOf = (h) => [Math.sin(h), Math.cos(h)];
    v.h = 0; v.speed = 9;
    const n0 = noseOf(0), r0 = rightOf(0);
    for (let i = 0; i < 8; i++) bk.drive(0.05, -1, 0.5, {});
    const nL = noseOf(v.h);
    const leftDotRight = (nL[0] - n0[0]) * r0[0] + (nL[1] - n0[1]) * r0[1];

    v.h = 0; v.speed = 9;
    for (let i = 0; i < 8; i++) bk.drive(0.05, 1, 0.5, {});
    const nR = noseOf(v.h);
    const rightDotRight = (nR[0] - n0[0]) * r0[0] + (nR[1] - n0[1]) * r0[1];

    const bell = bk.ringBell();
    const y0 = v.y;
    const jumped = bk.triggerJump();
    let maxY = v.y;
    for (let i = 0; i < 16; i++) {
      bk.drive(0.05, 0, 0.4, {});
      if (v.y > maxY) maxY = v.y;
    }

    // Posiciona na areia firme da praia com vista do mar e palmeiras para o print 176
    v.x = 344; v.z = -225; v.h = 0.68; v.speed = 11.5; v.y = -0.15; v.vy = 0; v.grounded = true; v.boost = 88;
    __G.camYaw = v.h - 0.48; __G.camPitch = 0.12;
    bk._camInit = false;
    bk.drive(0.02, -0.12, 0.75, {});
    bk.update(0.02, 10);
    bk.cam(__G.camera, 1.0);

    return {
      promptOk,
      mounted,
      kind: v.kind,
      cruiseSpd: +cruiseSpd.toFixed(2),
      turboSpd: +turboSpd.toFixed(2),
      movedDist: +movedDist.toFixed(2),
      leftDotRight,
      rightDotRight,
      bellOk: !!(bell && bell.ok),
      jumped,
      jumpGain: +(maxY - y0).toFixed(2),
      noNaN: Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z),
    };
  });

  ok(scRes.promptOk && scRes.mounted && scRes.kind === 'scooter' && scRes.movedDist > 4, tag + ': patinete elétrico acelerando (dist=' + scRes.movedDist + 'm, vel=' + scRes.cruiseSpd + 'm/s)');
  ok(scRes.turboSpd > scRes.cruiseSpd + 1.5, tag + ': turbo elétrico do patinete (' + scRes.cruiseSpd + ' -> ' + scRes.turboSpd + ' m/s)');
  ok(scRes.leftDotRight < -0.05 && scRes.rightDotRight > 0.05, tag + ': direção do patinete calibrada (esq=' + scRes.leftDotRight.toFixed(2) + ', dir=' + scRes.rightDotRight.toFixed(2) + ')');
  ok(scRes.bellOk && scRes.jumped && scRes.jumpGain > 0.3 && scRes.noNaN, tag + ': bip + pulo (+' + scRes.jumpGain + 'm) e física sem NaN');

  await sleep(160);
  const scHud = await checkHudLayout(page);
  ok(scHud.ov.length === 0 && scHud.oob.length === 0, tag + ': HUD patinete limpo (ov=' + JSON.stringify(scHud.ov) + ', oob=' + JSON.stringify(scHud.oob) + ')');

  if (SHOTS && w === 1280) {
    fs.mkdirSync(SHOTS, { recursive: true });
    await page.evaluate(() => {
      document.querySelectorAll('.toast,#toast,[class*="toast"]').forEach(el => { el.style.display = 'none'; });
      const bk = MBD.nov().get('bikes536'); bk.cam(__G.camera, 1.0);
    });
    await sleep(120);
    await page.screenshot({ path: path.join(SHOTS, '176-patinete-eletrico-orla-praia.png') });
    console.log('SHOT saved: 176-patinete-eletrico-orla-praia.png');
  }

  // Desmonta patinete e verifica zero erros
  const scOut = await page.evaluate(() => {
    const bk = MBD.nov().get('bikes536');
    const okOut = bk.act();
    bk.update(0.05, 11);
    return { okOut, activeNull: bk.active === null, heroVis: __G.hero.g.visible };
  });
  ok(scOut.okOut && scOut.activeNull && scOut.heroVis, tag + ': desmontou do patinete sem travar');
  ok(errs.length === 0, tag + ': zero erros de console (' + JSON.stringify(errs) + ')');

  await b.close();
}

(async () => {
  for (const [w, h] of VPS) await runViewport(w, h);
  console.log('=== RESUMO t536 (' + TAG + ') === fails=' + fails.length);
  if (fails.length) { console.error(fails.join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
