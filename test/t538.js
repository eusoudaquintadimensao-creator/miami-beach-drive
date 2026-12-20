// t538-ponte (pedido t539u): passagem livre POR BAIXO das pontes altas da praia que levam às quadras
// (Ilha dos Esportes, Ilha das Palmeiras/Prisma & Tênis, Ilha da Marina & Praças) para carro comum,
// avatar a pé, bicicleta/patinete e Big Truck, preservando a travessia POR CIMA do tabuleiro e escada.
// Uso: PORT=8938 node test/t538.js [W H tag]   (SHOTS=/workspace/t495/email salva 179-ponte-alta-praia-passagem-livre.png)
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8938;
const KEYP = process.env.KEYP || 'mbd';
const SHOTS = process.env.SHOTS || '';
const argW = +process.argv[2] || 0, argH = +process.argv[3] || 0, TAG = process.argv[4] || 'solara';
const VPS = argW && argH ? [[argW, argH]] : [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

// 0) Segurança estática + lazy-load
const root = path.join(__dirname, '..');
const s538 = fs.readFileSync(path.join(root, 'src', 'ponte538.js'), 'utf8');
const s505 = fs.readFileSync(path.join(root, 'src', 'esportes505.js'), 'utf8');
const s483 = fs.readFileSync(path.join(root, 'src', 't483.js'), 'utf8');
const sMain = fs.readFileSync(path.join(root, 'src', 'main.js'), 'utf8');

ok(!/\.innerHTML\s*=/.test(s538), 'segurança: zero innerHTML em src/ponte538.js');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(s538), 'segurança: zero eval/Function em src/ponte538.js');
ok(s483.includes('ponte538') && !sMain.includes('ponte538'), 'lazy-load: src/ponte538.js registrado em src/t483.js (0 KB inicial)');
ok(/\n\s*deck\(I\.bx1,\s*I\.top,\s*I\.bx2,\s*I\.top\);\s*deck\(I\.bx2,\s*I\.top,\s*I\.x0,\s*I\.y\);/.test(s505), 'esportes505: vão alto + rampa até a ilha ativos fora de comentário');

async function checkHudLayout(page) {
  return page.evaluate(() => {
    const W = window.innerWidth, H = window.innerHeight;
    const sels = ['#mapw', '#mt530Hud', '#mt530Prompt', '#b536Hud', '#v535Hud'];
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
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("ponte538") && MBD.nov().get("esportes") && MBD.nov().get("ilhas509") && MBD.nov().get("bikes536") && MBD.nov().get("monster530")', { timeout: 180000 });
  await sleep(600);

  const tag = TAG + ' ' + w + 'x' + h;

  // 1) Ponte538 inicializado e trechos carUnder marcados
  const initInfo = await page.evaluate(() => {
    const p5 = MBD.nov().get('ponte538');
    return { spans: p5.spans.length, novErrs: MBD.nov().errs.slice() };
  });
  ok(initInfo.spans >= 9 && initInfo.novErrs.length === 0, tag + ' ponte538 ativo (' + initInfo.spans + ' spans, novErrs=' + JSON.stringify(initInfo.novErrs) + ')');

  // 2) Carro comum dirigindo em velocidade POR BAIXO da ponte alta da Ilha dos Esportes (z = -364) + Print 179
  const carUnderEsp = await page.evaluate(async (wantShot) => {
    const G = MBD.nov().G;
    const m530 = MBD.nov().get('monster530');
    if (m530 && m530.activeTruck) m530.exitTruck(true);
    const car = G.vehicles.find(v => !v.spec.boat && !v.spec.air && !v.npc);
    G.player.vehicle = car; car.driver = G.player;
    car.place(380, -376, 0); car.airVy = null;
    let maxY = -99;
    for (let i = 0; i < 45; i++) {
      car.vf = 16; car.vx = 0; car.vz = 16;
      await new Promise(r => requestAnimationFrame(r));
      if (car.y > maxY) maxY = car.y;
      if (car.z > -354) break;
    }
    return { x: car.x, z: car.z, y: car.y, maxY, nan: !Number.isFinite(car.y) };
  }, !!(SHOTS && w === 1280 && h === 720));

  if (SHOTS && w === 1280 && h === 720) {
    // Congela o carro sob o vão alto com câmera lateral mostrando carro + ponte alta + vão + ilha ao fundo
    await page.evaluate(async () => {
      const G = MBD.nov().G;
      const car = G.player.vehicle;
      car.place(380, -364.2, 0); car.vf = 0; car.vx = 0; car.vz = 0; car.sync(0);
      G.camOverride = [362, 2.9, -379, 386, 3.6, -364]; // câmera lateral fixa: carro + ponte alta + vão + ilha
      await new Promise(r => requestAnimationFrame(r)); await new Promise(r => requestAnimationFrame(r));
      car.place(380, -364.2, 0); car.vf = 0; car.vx = 0; car.vz = 0; car.sync(0);
    });
    await page.screenshot({ path: path.join(SHOTS, '179-ponte-alta-praia-passagem-livre.png') });
    await page.evaluate(() => { MBD.nov().G.camOverride = null; });
  }
  ok(carUnderEsp.z > -356 && carUnderEsp.maxY < 0.2 && !carUnderEsp.nan, tag + ' carro comum passa por baixo da ponte da Ilha dos Esportes (z=' + carUnderEsp.z.toFixed(1) + ', maxY=' + carUnderEsp.maxY.toFixed(2) + 'm)');

  // 3) Carro comum passa por baixo das outras pontes altas (Tênis z=47 e Marina z=502)
  const carUnderOthers = await page.evaluate(async () => {
    const G = MBD.nov().G;
    const car = G.player.vehicle;
    const out = [];
    for (const [name, x0, z0, zTarget] of [['tenis', 385, 36, 56], ['marina', 385, 490, 512]]) {
      car.place(x0, z0, 0); car.airVy = null;
      let maxY = -99;
      for (let i = 0; i < 45; i++) {
        car.vf = 16; car.vx = 0; car.vz = 16;
        await new Promise(r => requestAnimationFrame(r));
        if (car.y > maxY) maxY = car.y;
        if (car.z > zTarget + 2) break;
      }
      out.push({ name, z: car.z, maxY, ok: car.z > zTarget && maxY < 0.2 && Number.isFinite(car.y) });
    }
    return out;
  });
  for (const r of carUnderOthers) {
    ok(r.ok, tag + ' carro comum passa por baixo da ponte ' + r.name + ' (z=' + r.z.toFixed(1) + ', maxY=' + r.maxY.toFixed(2) + 'm)');
  }

  // 4) Avatar a pé passa POR BAIXO da ponte da Ilha dos Esportes (x=380, z -372 -> > -356) sem subir pro deck
  // Nota: camYaw = 0 faz KeyW andar para +z; camYaw = Math.PI/2 faz KeyW andar para +x.
  await page.evaluate(() => {
    const G = MBD.nov().G;
    if (G.player.vehicle) { G.player.vehicle.driver = null; G.player.vehicle = null; }
    G.placeOnFoot(380, -371, 0); G.camYaw = 0;
  });
  await page.keyboard.down('KeyW');
  const footUnder = await page.evaluate(async () => {
    const p = MBD.nov().G.player;
    let maxY = -99;
    for (let i = 0; i < 90; i++) {
      await new Promise(r => requestAnimationFrame(r));
      if (p.y > maxY) maxY = p.y;
      if (p.z > -356) break;
    }
    return { x: p.x, z: p.z, y: p.y, maxY, nan: !Number.isFinite(p.y) };
  });
  await page.keyboard.up('KeyW');
  ok(footUnder.z > -358 && footUnder.maxY < 0.2 && !footUnder.nan, tag + ' avatar a pé passa por baixo da ponte alta (z=' + footUnder.z.toFixed(1) + ', maxY=' + footUnder.maxY.toFixed(2) + 'm)');

  // 5) Avatar a pé sobe a escada + rampa POR CIMA da ponte alta (x=359 -> > 395, y=8) e atravessa até a ilha (x=470 -> 488)
  await page.evaluate(() => {
    const G = MBD.nov().G;
    G.placeOnFoot(359, -364, Math.PI / 2); G.camYaw = Math.PI / 2;
  });
  await page.keyboard.down('KeyW');
  const footClimb = await page.evaluate(async () => {
    const p = MBD.nov().G.player;
    let maxY = -99;
    for (let i = 0; i < 230; i++) {
      await new Promise(r => requestAnimationFrame(r));
      if (p.y > maxY) maxY = p.y;
      if (p.x > 398 && p.y > 7.5) break;
    }
    return { x: p.x, y: p.y, maxY, nan: !Number.isFinite(p.y) };
  });
  // Descida do vão alto até a ilha das quadras
  await page.evaluate(() => {
    const G = MBD.nov().G;
    G.placeOnFoot(468, -364, Math.PI / 2); G.player.y = 8; G.camYaw = Math.PI / 2;
  });
  const footDescend = await page.evaluate(async () => {
    const p = MBD.nov().G.player;
    let minY = 99;
    for (let i = 0; i < 110; i++) {
      await new Promise(r => requestAnimationFrame(r));
      if (p.y < minY) minY = p.y;
      if (p.x > 488) break;
    }
    return { x: p.x, y: p.y, minY, nan: !Number.isFinite(p.y) };
  });
  await page.keyboard.up('KeyW');
  ok(footClimb.x > 394 && footClimb.maxY >= 7.8 && footDescend.x > 486 && footDescend.y < 1.2 && !footClimb.nan && !footDescend.nan,
    tag + ' avatar atravessa POR CIMA da ponte alta até a ilha (subida x=' + footClimb.x.toFixed(1) + ' maxY=' + footClimb.maxY.toFixed(2) + 'm, chegada ilha x=' + footDescend.x.toFixed(1) + ' y=' + footDescend.y.toFixed(2) + 'm)');

  // 6) Bicicleta/patinete passa POR BAIXO da ponte alta sem subir pro tabuleiro
  const bikeUnder = await page.evaluate(async () => {
    const G = MBD.nov().G;
    const B = G.bikes536;
    const v = B.vehicles && B.vehicles[0];
    if (!v) return { missing: true };
    if (B.active) B.dismount();
    v.x = 380; v.z = -372; v.y = -0.55; v.h = 0; v.speed = 0; v.vy = 0; v.grounded = true;
    B.mount(v);
    let maxY = -99;
    for (let i = 0; i < 55; i++) {
      v.speed = 12; v.h = 0;
      await new Promise(r => requestAnimationFrame(r));
      if (v.y > maxY) maxY = v.y;
      if (v.z > -356) break;
    }
    const res = { x: v.x, z: v.z, y: v.y, maxY, nan: !Number.isFinite(v.y) };
    B.dismount();
    return res;
  });
  ok(!bikeUnder.missing && bikeUnder.z > -358 && bikeUnder.maxY < 0.2 && !bikeUnder.nan, tag + ' bicicleta/patinete passa por baixo da ponte alta (z=' + (bikeUnder.z || 0).toFixed(1) + ', maxY=' + (bikeUnder.maxY || 0).toFixed(2) + 'm)');

  // 7) Big Truck passa POR BAIXO da ponte alta sem subir pro tabuleiro
  const truckUnder = await page.evaluate(async () => {
    const m530 = MBD.nov().get('monster530');
    m530.enterTruck(0);
    const tr = m530.activeTruck;
    tr.x = 380; tr.z = -374; tr.y = -0.55; tr.h = 0; tr.vy = 0; tr.airborne = false;
    let maxY = -99;
    for (let i = 0; i < 45; i++) {
      tr.speed = 15; tr.vx = 0; tr.vz = 15;
      await new Promise(r => requestAnimationFrame(r));
      if (tr.y > maxY) maxY = tr.y;
      if (tr.z > -356) break;
    }
    const res = { x: tr.x, z: tr.z, y: tr.y, maxY, nan: !Number.isFinite(tr.y) };
    m530.exitTruck(true);
    return res;
  });
  ok(truckUnder.z > -358 && truckUnder.maxY < 0.2 && !truckUnder.nan, tag + ' Big Truck passa por baixo da ponte alta (z=' + truckUnder.z.toFixed(1) + ', maxY=' + truckUnder.maxY.toFixed(2) + 'm)');

  // 8) Layout HUD + zero erros de console
  const lay = await checkHudLayout(page);
  ok(lay.ov.length === 0, tag + ' zero sobreposição HUD (ov=' + JSON.stringify(lay.ov) + ')');
  ok(lay.oob.length === 0, tag + ' zero overflow HUD (oob=' + JSON.stringify(lay.oob) + ')');
  ok(errs.length === 0, tag + ' zero erros de console (errs=' + JSON.stringify(errs) + ')');

  await b.close();
}

(async () => {
  for (const [w, h] of VPS) await runViewport(w, h);
  console.log('\n=== RESULTADO t538 (' + TAG + '): ' + (fails.length === 0 ? 'PASSOU 100%' : fails.length + ' FALHAS') + ' ===');
  if (fails.length) {
    console.error(fails.join('\n'));
    process.exit(1);
  }
})();
