// t517: Sprint a pé (Shift + "🏃 Correr") + Prancha voadora com fogo na ponta traseira ("🛹 Prancha" / tecla U)
// Testa 1280x720, 390x844 e 844x390 com verificação geométrica de zero sobreposição de HUD.
// uso: PORT=8816 node test/t517.js [W H tag]   (SHOTS=/workspace/t495/email salva 133 e 134)
const puppeteer = require('puppeteer-core');
const fs = require('fs'), path = require('path');
const PORT = process.env.PORT || 8816, KEY = process.env.KEYP || 'mbd', SHOTS = process.env.SHOTS || '';
const argW = +process.argv[2] || 0, argH = +process.argv[3] || 0, TAG = process.argv[4] || 'solara';
const VPS = argW && argH ? [[argW, argH]] : [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

async function launch(w, h) {
  const b = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader']
  });
  const page = await b.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const touch = w < 900;
  await page.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 });
  await page.evaluate((K) => localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })), KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { MBD.home().data.intro = true; });
  await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().get("prancha517")', { timeout: 240000 });
  await sleep(2500);
  return { b, page, errs };
}

const geom = (page) => page.evaluate(() => {
  const W = innerWidth, H = innerHeight;
  const root = document.getElementById('prancha517');
  const bs = document.getElementById('p517Sprint'), bb = document.getElementById('p517Board');
  const bu = document.getElementById('p517Up'), bd = document.getElementById('p517Down');
  const hud = document.getElementById('hud');
  const vis = (e) => { if (!e) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.08) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const rects = [];
  const scan = (el, d) => { for (const c of el.children) {
    if (c === root || !vis(c)) continue;
    const r = c.getBoundingClientRect();
    if (c.id === 'driveHud') { scan(c, d + 1); continue; }
    if (['toast', 'big', 'note', 'prompt', 'say', 'talk', 'radioSub', 'bfPop', 'turnCue'].includes(c.id)) continue;
    const full = r.width > W * 0.6 && r.height > H * 0.6;
    if (!full) rects.push({ id: c.id || c.className || c.tagName, r });
    if (d < 3) scan(c, d + 1);
  } };
  if (hud) scan(hud, 0);
  for (const c of document.body.children) { if (c === hud || c.tagName === 'CANVAS' || c.tagName === 'SCRIPT' || c.tagName === 'STYLE') continue; if (!vis(c)) continue; const r = c.getBoundingClientRect(); if (!(r.width > W * 0.6 && r.height > H * 0.6)) rects.push({ id: c.id || c.tagName, r }); }
  const ov = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  const rr = vis(root) ? root.getBoundingClientRect() : null;
  const inBounds = rr ? (rr.left >= 0 && rr.top >= 0 && rr.right <= W + 1 && rr.bottom <= H + 1) : false;
  return {
    rootVisible: vis(root),
    inBounds,
    sprintVisible: vis(bs),
    boardVisible: vis(bb),
    upVisible: vis(bu),
    downVisible: vis(bd),
    hits: rr ? rects.filter(o => ov(rr, o.r)).map(o => o.id) : [],
  };
});

(async () => {
  for (const [W, H] of VPS) {
    const VP = '[' + TAG + ' ' + W + 'x' + H + '] ';
    const { b, page, errs } = await launch(W, H);
    const ev = (fn, ...a) => page.evaluate(fn, ...a);

    // Coloca avatar a pé em via aberta (Av. Collins Solara) e dia claro
    await ev(() => {
      if (MBD.state.inVehicle) MBD.leaveCar(true);
      if (MBD.setHour) MBD.setHour(11.4);
      MBD.teleport(60, -40, 0);
      MBD.sim(8, 1 / 30);
    });
    await sleep(300);

    let g = await geom(page);
    ok(g.rootVisible && g.inBounds && g.sprintVisible && g.boardVisible && !g.upVisible && !g.downVisible && g.hits.length === 0,
      VP + 'A pé: botões Correr e Prancha visíveis, dentro da tela e sem sobreposição ' + JSON.stringify(g));

    // 1. Medir velocidade andando (sem sprint)
    await page.keyboard.down('KeyW');
    const walkRes = await ev(() => { MBD.sim(30, 1 / 30); return { speed: +MBD.state.speed.toFixed(2) }; });
    await page.keyboard.up('KeyW');
    await ev(() => MBD.sim(12, 1 / 30));

    // 2. Ativar Sprint pelo botão "🏃 Correr"
    await page.click('#p517Sprint'); await sleep(150);
    await page.keyboard.down('KeyW');
    const sprintBtnRes = await ev(() => { MBD.sim(30, 1 / 30); return { speed: +MBD.state.speed.toFixed(2), sprint: MBD.nov().get('prancha517').sprint }; });

    // Print 133: avatar correndo a pé no Solara Bay (1280x720)
    if (SHOTS && W === 1280 && H === 720 && TAG === 'solara') {
      await sleep(150);
      fs.mkdirSync(SHOTS, { recursive: true });
      await page.screenshot({ path: path.join(SHOTS, '133-avatar-correndo.png') });
    }
    await page.keyboard.up('KeyW');
    await page.click('#p517Sprint'); await sleep(150);
    await ev(() => MBD.sim(12, 1 / 30));

    // 3. Ativar Sprint segurando Shift
    await page.keyboard.down('ShiftLeft');
    await page.keyboard.down('KeyW');
    const sprintShiftRes = await ev(() => { MBD.sim(30, 1 / 30); return { speed: +MBD.state.speed.toFixed(2) }; });
    await page.keyboard.up('KeyW');
    await page.keyboard.up('ShiftLeft');
    await ev(() => MBD.sim(10, 1 / 30));

    ok(walkRes.speed > 2.5 && sprintBtnRes.sprint && sprintBtnRes.speed > walkRes.speed * 1.45 && sprintShiftRes.speed > walkRes.speed * 1.45,
      VP + 'Sprint (botão Correr e Shift) > 1.45x velocidade de caminhada ' + JSON.stringify({ walk: walkRes.speed, sprintBtn: sprintBtnRes.speed, sprintShift: sprintShiftRes.speed }));

    // 4. Montar na prancha voadora pelo botão "🛹 Prancha"
    await page.click('#p517Board'); await sleep(250);
    const idleInfo = await ev(() => {
      MBD.sim(15, 1 / 30);
      return MBD.nov().get('prancha517').info();
    });
    g = await geom(page);
    ok(idleInfo.on && idleInfo.boardVisible && idleInfo.flameVisible && g.rootVisible && g.inBounds && g.upVisible && g.downVisible && g.hits.length === 0,
      VP + 'Prancha voadora montada: malha 3D + chama visível + botões Subir/Descer sem sobreposição ' + JSON.stringify({ idleInfo, g }));

    // 5. Acelerar + subir + turbo: chama cresce, avança e ganha altitude
    const pos0 = await ev(() => ({ x: MBD.state.x, z: MBD.state.z, y: MBD.state.y }));
    await page.keyboard.down('KeyW');
    await page.keyboard.down('ShiftLeft');
    await page.keyboard.down('Space');
    const flyInfo = await ev(() => {
      MBD.sim(36, 1 / 30);
      const p = MBD.nov().get('prancha517');
      return { info: p.info(), x: MBD.state.x, z: MBD.state.z, y: MBD.state.y };
    });

    // Print 134: avatar voando na prancha voadora sobre Solara Bay com jato de fogo na ponta traseira
    if (SHOTS && W === 1280 && H === 720 && TAG === 'solara') {
      await sleep(150);
      await page.screenshot({ path: path.join(SHOTS, '134-prancha-voadora-fogo.png') });
    }

    await page.keyboard.up('Space');
    await page.keyboard.up('ShiftLeft');
    await page.keyboard.up('KeyW');

    const moved = Math.round(Math.hypot(flyInfo.x - pos0.x, flyInfo.z - pos0.z) * 10) / 10;
    const gainedY = Math.round((flyInfo.y - pos0.y) * 10) / 10;
    ok(flyInfo.info.flameScale > idleInfo.flameScale * 1.3 && moved > 8 && gainedY > 4,
      VP + 'Prancha voando: fogo cresce ao acelerar, avança e sobe altitude ' + JSON.stringify({ flameIdle: idleInfo.flameScale, flameAccel: flyInfo.info.flameScale, moved, gainedY }));

    // 6. Descer altitude
    await page.keyboard.down('KeyC');
    const downInfo = await ev(() => { MBD.sim(24, 1 / 30); return { y: +MBD.state.y.toFixed(2) }; });
    await page.keyboard.up('KeyC');
    ok(downInfo.y < flyInfo.y - 2, VP + 'Prancha desce altitude suavemente ' + JSON.stringify({ yUp: +flyInfo.y.toFixed(2), yDown: downInfo.y }));

    // 7. Desmontar da prancha pelo botão "🛹 Descer" -> volta a pé em solo firme
    await page.click('#p517Board'); await sleep(250);
    const offInfo = await ev(() => {
      MBD.sim(8, 1 / 30);
      return { info: MBD.nov().get('prancha517').info(), grounded: MBD.state.grounded, inVehicle: MBD.state.inVehicle, y: +MBD.state.y.toFixed(2) };
    });
    ok(!offInfo.info.on && !offInfo.info.boardVisible && offInfo.grounded && !offInfo.inVehicle,
      VP + 'Desmontar da prancha devolve avatar a pé em solo firme ' + JSON.stringify(offInfo));

    const novErrs = await ev(() => (MBD.nov && MBD.nov().errs) || []);
    ok(errs.length === 0 && novErrs.length === 0, VP + 'zero erros de console/página ' + JSON.stringify({ errs, novErrs }));
    await b.close();
  }
  console.log(fails.length ? 'FAIL (' + fails.length + ')' : 'PASS');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
