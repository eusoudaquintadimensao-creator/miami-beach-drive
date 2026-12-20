// t534 (t531u parte 2 + t532u): Calibração do helicóptero da cobertura + Dois Joysticks Analógicos (Dual-Stick)
// + Arco ergonômico de manobras acrobáticas nos aviões e helicóptero.
// Uso: PORT=8834 node test/t534.js [W H tag]   (SHOTS=/workspace/t495/email salva 171 e 172)
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8834;
const KEYP = process.env.KEYP || 'mbd';
const SHOTS = process.env.SHOTS || '';
const argW = +process.argv[2] || 0, argH = +process.argv[3] || 0, TAG = process.argv[4] || 'solara';
const VPS = argW && argH ? [[argW, argH]] : [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

// 0) Segurança estática + lazy-load + zero marcas registradas na UI
const root = path.join(__dirname, '..');
const s534 = fs.readFileSync(path.join(root, 'src', 'dualstick534.js'), 'utf8');
const s524 = fs.readFileSync(path.join(root, 'src', 'torre524.js'), 'utf8');
const s526 = fs.readFileSync(path.join(root, 'src', 'avioes526.js'), 'utf8');
const s483 = fs.readFileSync(path.join(root, 'src', 't483.js'), 'utf8');
const sMain = fs.readFileSync(path.join(root, 'src', 'main.js'), 'utf8');

ok(!/\.innerHTML\s*=/.test(s534) && !/\.innerHTML\s*=/.test(s524) && !/\.innerHTML\s*=/.test(s526), 'segurança: zero innerHTML em dualstick534, torre524 e avioes526');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(s534) && !/\beval\s*\(|new\s+Function\s*\(/.test(s524), 'segurança: zero eval/Function em dualstick534 e torre524');
ok(!/playstation/i.test(s534), 'UI limpa: zero marca registrada em dualstick534.js');
ok(s483.includes('dualstick534') && !sMain.includes('dualstick534'), 'lazy-load: src/dualstick534.js registrado em src/t483.js (0 KB inicial)');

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
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("torre524") && MBD.nov().get("avioes526") && MBD.nov().get("dualstick534")', { timeout: 120000 });
  await sleep(500);

  const tag = TAG + ' ' + w + 'x' + h;

  // =========================================================================
  // 1) HELICÓPTERO DA COBERTURA: Calibração 100% + Dual-Stick
  // =========================================================================
  const heliTest = await page.evaluate(() => {
    const tr = MBD.nov().get('torre524');
    const ds = MBD.nov().get('dualstick534');
    tr.teleportTo('helipad');
    tr.enterHelicopter();
    // Deixa a câmera e o dual-stick sincronizarem
    for (let i = 0; i < 8; i++) {
      ds.update();
      tr.drive(0.05, 0, 0, {});
    }
    const H = tr.heli;
    H.y = 560; H.vx = 0; H.vz = 0; H.vy = 0; H.h = 0;

    // Vetor direita da tela quando H.h = 0 (nariz = (0,0,+1), câmera atrás em -Z): right = (-1, 0, 0)
    const rightOf = (h) => [-Math.cos(h), Math.sin(h)];
    const noseOf = (h) => [Math.sin(h), Math.cos(h)];

    // A) Analógico Direito para ESQUERDA (rx = -0.9) => nariz deve girar para ESQUERDA na tela (dot(dNose, right) < 0)
    const h0 = H.h;
    const n0 = noseOf(h0), r0 = rightOf(h0);
    ds.setStick('R', -0.9, 0);
    for (let i = 0; i < 10; i++) tr.drive(0.05, 0, 0, {});
    const hLeft = H.h, rollLeft = H.roll;
    const nLeft = noseOf(hLeft);
    const leftDotRight = (nLeft[0] - n0[0]) * r0[0] + (nLeft[1] - n0[1]) * r0[1];

    // B) Analógico Direito para DIREITA (rx = +0.9) => nariz deve girar para DIREITA na tela (dot(dNose, right) > 0)
    H.h = 0; H.roll = 0;
    ds.setStick('R', 0.9, 0);
    for (let i = 0; i < 10; i++) tr.drive(0.05, 0, 0, {});
    const hRight = H.h, rollRight = H.roll;
    const nRight = noseOf(hRight);
    const rightDotRight = (nRight[0] - n0[0]) * r0[0] + (nRight[1] - n0[1]) * r0[1];

    // C) Analógico Esquerdo para CIMA (ly = +0.9) => avança para FRENTE (não de ré!)
    H.h = 0; H.vx = 0; H.vz = 0; H.vy = 0;
    const x0 = H.x, z0 = H.z, y0 = H.y;
    ds.setStick('R', 0, 0);
    ds.setStick('L', 0, 0.9);
    for (let i = 0; i < 14; i++) tr.drive(0.05, 0, 0, {});
    const fwdDot = (H.x - x0) * n0[0] + (H.z - z0) * n0[1];

    // D) Analógico Esquerdo para DIREITA (lx = +0.9) => deslocamento lateral para DIREITA
    H.vx = 0; H.vz = 0;
    const xs0 = H.x, zs0 = H.z;
    ds.setStick('L', 0.9, 0);
    for (let i = 0; i < 14; i++) tr.drive(0.05, 0, 0, {});
    const strafeDot = (H.x - xs0) * r0[0] + (H.z - zs0) * r0[1];

    // E) Analógico Direito CIMA / BAIXO => sobe e desce altitude
    ds.setStick('L', 0, 0);
    ds.setStick('R', 0, 0.9);
    const ya0 = H.y;
    for (let i = 0; i < 12; i++) tr.drive(0.05, 0, 0, {});
    const dyUp = H.y - ya0;

    ds.setStick('R', 0, -0.9);
    const ya1 = H.y;
    for (let i = 0; i < 12; i++) tr.drive(0.05, 0, 0, {});
    const dyDown = H.y - ya1;

    // Prepara posição bonita no céu perto da torre para o print
    ds.setStick('L', 0.15, 0.55);
    ds.setStick('R', 0.25, 0.2);
    for (let i = 0; i < 6; i++) tr.drive(0.05, 0, 0, {});
    ds.update();

    const rootEl = document.getElementById('ds534Root');
    return {
      visible: !!(rootEl && !rootEl.hidden && ds.mode === 'heli'),
      bodyCls: document.body.classList.contains('ds534-active'),
      hLeft, rollLeft, leftDotRight,
      hRight, rollRight, rightDotRight,
      fwdDot, strafeDot, dyUp, dyDown,
    };
  });

  ok(heliTest.visible && heliTest.bodyCls, tag + ': helicóptero ativa Dual-Stick (mode=heli)');
  ok(heliTest.hLeft > 0.4 && heliTest.leftDotRight < -0.3 && heliTest.rollLeft < -0.05,
    tag + ': helicóptero calibrado ESQUERDA (h=' + heliTest.hLeft.toFixed(2) + ', dotR=' + heliTest.leftDotRight.toFixed(2) + ', roll=' + heliTest.rollLeft.toFixed(2) + ')');
  ok(heliTest.hRight < -0.4 && heliTest.rightDotRight > 0.3 && heliTest.rollRight > 0.05,
    tag + ': helicóptero calibrado DIREITA (h=' + heliTest.hRight.toFixed(2) + ', dotR=' + heliTest.rightDotRight.toFixed(2) + ', roll=' + heliTest.rollRight.toFixed(2) + ')');
  ok(heliTest.fwdDot > 6 && heliTest.strafeDot > 3 && heliTest.dyUp > 4 && heliTest.dyDown < -3,
    tag + ': helicóptero frente/strafe/altitude (fwd=' + heliTest.fwdDot.toFixed(1) + ', strafe=' + heliTest.strafeDot.toFixed(1) + ', up=' + heliTest.dyUp.toFixed(1) + ', dn=' + heliTest.dyDown.toFixed(1) + ')');

  // Print 172 (Helicóptero da cobertura com dois analógicos calibrados)
  if (SHOTS && w === 1280 && h === 720) {
    await page.evaluate(() => {
      const tr = MBD.nov().get('torre524');
      const cam = tr.G && tr.G.camera;
      if (cam) {
        const H = tr.heli;
        cam.position.set(H.x - Math.sin(H.h) * 15, H.y + 5.2, H.z - Math.cos(H.h) * 15);
        cam.lookAt(H.x + Math.sin(H.h) * 6, H.y + 1.6, H.z + Math.cos(H.h) * 6);
      }
    });
    await sleep(220);
    await page.screenshot({ path: path.join(SHOTS, '172-helicoptero-dois-analogicos-calibrado.png') });
  }

  // Pousa no heliponto e verifica saída limpa do helicóptero
  const heliExit = await page.evaluate(() => {
    const tr = MBD.nov().get('torre524');
    tr.heli.x = tr.heliPadPos ? tr.heliPadPos.x : (tr.G && tr.G.torreSpec ? tr.G.torreSpec.x : tr.heli.x);
    tr.heli.y = 530.5;
    tr.exitHelicopter(true);
    // Re-entra no heliponto e testa o botão Sair em condição de pouso real
    tr.enterHelicopter();
    const ds = MBD.nov().get('dualstick534');
    ds.update();
    document.getElementById('ds534BtnExit').click();
    ds.update();
    return {
      hidden: document.getElementById('ds534Root').hidden,
      cls: document.body.classList.contains('ds534-active'),
      mode: ds.mode,
    };
  });
  ok(heliExit.hidden && !heliExit.cls && heliExit.mode === null, tag + ': sair do helicóptero oculta Dual-Stick limpo');

  // =========================================================================
  // 2) AVIÕES ACROBÁTICOS: Dois Analógicos + Arco Ergonômico de Manobras
  // =========================================================================
  const planeTest = await page.evaluate((vw, vh) => {
    const av = MBD.nov().get('avioes526');
    const ds = MBD.nov().get('dualstick534');
    av.startRace(0);
    av.race.countdown = 0;
    av.race.state = 'racing';
    ds.update();

    const pl = av.race.player;
    const rightOf = (h) => [-Math.cos(h), Math.sin(h)];
    const noseOf = (h) => [Math.sin(h), Math.cos(h)];

    // A) Analógico Esquerdo para CIMA => acelera e decola
    ds.setStick('L', 0, 1);
    ds.setStick('R', 0, 0);
    for (let i = 0; i < 30; i++) av.drive(0.05, 0, 0, {});
    const airborne = !!pl.airborne;
    const spdAfterThr = pl.spd;

    // B) Analógico Direito ESQUERDA / DIREITA
    pl.h = 0; pl.y = 80;
    const n0 = noseOf(0), r0 = rightOf(0);
    ds.setStick('L', 0, 0.5);
    ds.setStick('R', -0.9, 0);
    for (let i = 0; i < 10; i++) av.drive(0.05, 0, 0, {});
    const hL = pl.h, dotL = (noseOf(hL)[0] - n0[0]) * r0[0] + (noseOf(hL)[1] - n0[1]) * r0[1];

    pl.h = 0;
    ds.setStick('R', 0.9, 0);
    for (let i = 0; i < 10; i++) av.drive(0.05, 0, 0, {});
    const hR = pl.h, dotR = (noseOf(hR)[0] - n0[0]) * r0[0] + (noseOf(hR)[1] - n0[1]) * r0[1];

    // C) Analógico Direito CIMA / BAIXO => sobe e desce
    ds.setStick('R', 0, 0.9);
    const y0 = pl.y;
    for (let i = 0; i < 12; i++) av.drive(0.05, 0, 0, {});
    const dyUp = pl.y - y0;

    ds.setStick('R', 0, -0.9);
    const y1 = pl.y;
    for (let i = 0; i < 12; i++) av.drive(0.05, 0, 0, {});
    const dyDn = pl.y - y1;

    // D) Botões ergonômicos de manobra + Turbo
    document.getElementById('ds534BtnTurbo').click();
    av.drive(0.05, 0, 0, {});
    const turboOn = !!pl.turboActive;
    document.getElementById('ds534BtnLoop').click();
    const loopType = pl.maneuver ? pl.maneuver.type : null;
    // Deixa no ar estável com fumaça para print bonito
    pl.maneuver = null; pl.roll = 0.24; pl.pitch = 0.1;
    ds.setStick('L', 0, 0.72);
    ds.setStick('R', 0.38, 0.28);
    av.drive(0.05, 0, 0, {});
    ds.update();

    // E) Geometria / Ergonomia / Zero sobreposição / Zero overflow
    const ids = ['ds534StickL', 'ds534StickR', 'ds534BtnTurbo', 'ds534BtnSmoke', 'ds534BtnExit', 'ds534BtnLoop', 'ds534BtnRoll', 'ds534BtnSpin'];
    const rects = {};
    let outOfBounds = [];
    for (const id of ids) {
      const el = document.getElementById(id);
      const r = el.getBoundingClientRect();
      rects[id] = { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height, cx: (r.left + r.right) / 2, cy: (r.top + r.bottom) / 2 };
      if (r.width < 20 || r.height < 20 || r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) {
        outOfBounds.push(id + ':' + Math.round(r.left) + ',' + Math.round(r.top) + ',' + Math.round(r.right) + ',' + Math.round(r.bottom));
      }
    }
    const overlaps = [];
    const overlap = (a, b) => a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1;
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        if (overlap(rects[ids[i]], rects[ids[j]])) overlaps.push(ids[i] + '<->' + ids[j]);
      }
    }
    const hud = document.getElementById('av526Hud');
    if (hud && !hud.hidden) {
      const hr = hud.getBoundingClientRect();
      const hb = { l: hr.left, t: hr.top, r: hr.right, b: hr.bottom };
      for (const id of ids) {
        if (overlap(rects[id], hb)) overlaps.push(id + '<->av526Hud');
      }
    }
    // Distância ergonômica dos botões de manobra até o analógico correspondente
    const dist = (a, b) => Math.hypot(a.cx - b.cx, a.cy - b.cy);
    const maxReachL = Math.max(
      dist(rects.ds534BtnTurbo, rects.ds534StickL),
      dist(rects.ds534BtnSmoke, rects.ds534StickL),
      dist(rects.ds534BtnExit, rects.ds534StickL)
    );
    const maxReachR = Math.max(
      dist(rects.ds534BtnLoop, rects.ds534StickR),
      dist(rects.ds534BtnRoll, rects.ds534StickR),
      dist(rects.ds534BtnSpin, rects.ds534StickR)
    );

    const oldCtrlHidden = getComputedStyle(document.getElementById('av526Ctrl')).display === 'none';

    return {
      visible: !document.getElementById('ds534Root').hidden && ds.mode === 'plane526',
      oldCtrlHidden,
      airborne, spdAfterThr,
      hL, dotL, hR, dotR,
      dyUp, dyDn,
      turboOn, loopType,
      outOfBounds, overlaps,
      maxReachL: Math.round(maxReachL),
      maxReachR: Math.round(maxReachR),
    };
  }, w, h);

  ok(planeTest.visible && planeTest.oldCtrlHidden, tag + ': avião ativa Dual-Stick e oculta barra antiga redundante');
  ok(planeTest.airborne && planeTest.spdAfterThr > 30, tag + ': avião acelera e decola pelo analógico esquerdo (spd=' + planeTest.spdAfterThr.toFixed(1) + ')');
  ok(planeTest.hL > 0.3 && planeTest.dotL < -0.25 && planeTest.hR < -0.3 && planeTest.dotR > 0.25,
    tag + ': avião vira esq/dir calibrado pelo analógico direito (hL=' + planeTest.hL.toFixed(2) + ', hR=' + planeTest.hR.toFixed(2) + ')');
  ok(planeTest.dyUp > 4 && planeTest.dyDn < -3, tag + ': avião sobe/desce pelo analógico direito (up=' + planeTest.dyUp.toFixed(1) + ', dn=' + planeTest.dyDn.toFixed(1) + ')');
  ok(planeTest.turboOn && planeTest.loopType === 'loop', tag + ': botões ergonômicos disparam Turbo e Loop');
  ok(planeTest.outOfBounds.length === 0 && planeTest.overlaps.length === 0,
    tag + ': zero overflow e zero sobreposição de HUD (oob=' + JSON.stringify(planeTest.outOfBounds) + ', ov=' + JSON.stringify(planeTest.overlaps) + ')');
  ok(planeTest.maxReachL <= 190 && planeTest.maxReachR <= 190,
    tag + ': botões de manobra perto dos dedos (reachL=' + planeTest.maxReachL + 'px, reachR=' + planeTest.maxReachR + 'px)');

  // Print 171 (Avião acrobático com dois analógicos + arco de manobras)
  if (SHOTS && w === 1280 && h === 720) {
    await sleep(300);
    await page.screenshot({ path: path.join(SHOTS, '171-aviao-dois-analogicos-manobras.png') });
  }

  // Saída limpa do avião
  const planeExit = await page.evaluate(() => {
    document.getElementById('ds534BtnExit').click();
    const ds = MBD.nov().get('dualstick534');
    ds.update();
    return {
      hidden: document.getElementById('ds534Root').hidden,
      cls: document.body.classList.contains('ds534-active'),
      mode: ds.mode,
    };
  });
  ok(planeExit.hidden && !planeExit.cls && planeExit.mode === null, tag + ': sair do avião oculta Dual-Stick limpo');
  ok(errs.length === 0, tag + ': zero erros de console/página (errs=' + JSON.stringify(errs) + ')');

  await b.close();
}

(async () => {
  for (const [w, h] of VPS) await runViewport(w, h);
  console.log('\nRESUMO t534 (' + TAG + '): ' + (fails.length ? fails.length + ' FALHA(S)' : 'TUDO OK!'));
  if (fails.length) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
