// t535 (t533u): Salto automático de paraquedas ao sair do helicóptero em voo + Plataformas de Paraquedas e Asa-Delta no topo da torre
// + Física de Asa-Delta com Voo Raso (efeito solo) e correntes térmicas.
// Uso: PORT=8835 node test/t535.js [W H tag]   (SHOTS=/workspace/t495/email salva 173 e 174)
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8835;
const KEYP = process.env.KEYP || 'mbd';
const SHOTS = process.env.SHOTS || '';
const argW = +process.argv[2] || 0, argH = +process.argv[3] || 0, TAG = process.argv[4] || 'solara';
const VPS = argW && argH ? [[argW, argH]] : [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

// 0) Segurança estática + lazy-load + zero marcas registradas
const root = path.join(__dirname, '..');
const s535 = fs.readFileSync(path.join(root, 'src', 'voo535.js'), 'utf8');
const s524 = fs.readFileSync(path.join(root, 'src', 'torre524.js'), 'utf8');
const s534 = fs.readFileSync(path.join(root, 'src', 'dualstick534.js'), 'utf8');
const s483 = fs.readFileSync(path.join(root, 'src', 't483.js'), 'utf8');
const sMain = fs.readFileSync(path.join(root, 'src', 'main.js'), 'utf8');

ok(!/\.innerHTML\s*=/.test(s535) && !/\.innerHTML\s*=/.test(s524) && !/\.innerHTML\s*=/.test(s534), 'segurança: zero innerHTML em voo535, torre524 e dualstick534');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(s535), 'segurança: zero eval/Function em voo535');
ok(!/red\s*bull|gopro|nike|adidas|playstation/i.test(s535), 'UI limpa: zero marca registrada em voo535.js');
ok(s483.includes('voo535') && !sMain.includes('voo535'), 'lazy-load: src/voo535.js registrado em src/t483.js (0 KB inicial)');

async function checkHudLayout(page) {
  return page.evaluate(() => {
    const W = window.innerWidth, H = window.innerHeight;
    const sels = [
      '#v535Hud', '#v535Prompt', '#ds534ArcL', '#ds534ArcR',
      '#ds534StickL', '#ds534StickR', '#t524StatusHud', '#t524Prompt', '#mapw'
    ];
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
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("torre524") && MBD.nov().get("dualstick534") && MBD.nov().get("voo535")', { timeout: 120000 });
  await sleep(500);

  const tag = TAG + ' ' + w + 'x' + h;

  // 1) Plataformas 3D na borda alta do prédio mais alto (livres de parede)
  const platInfo = await page.evaluate(() => {
    const v = MBD.nov().get('voo535');
    const tr = MBD.nov().get('torre524');
    const TX = -360, TZ = -668;
    const spots = v.spots.map(s => ({
      id: s.id, type: s.type, deck: s.deck,
      launchR: +Math.hypot(s.launchX - TX, s.launchZ - TZ).toFixed(2),
      launchY: s.launchY,
      launchX: s.launchX,
    }));
    // Aproxima o avatar do ponto de Asa-Delta no heliponto e testa o prompt
    tr.teleportTo('helipad');
    const gs = v.spots.find(s => s.id === 'helipad_glider');
    __G.player.x = gs.x; __G.player.y = gs.y; __G.player.z = gs.z;
    tr.update(0.05, 1);
    v.update(0.05, 1);
    const promptVis = !v.promptEl.hidden;
    const promptTxt = v.promptEl.textContent;
    return { count: spots.length, spots, promptVis, promptTxt };
  });
  const pSpot = platInfo.spots.find(s => s.id === 'helipad_parachute');
  const gSpot = platInfo.spots.find(s => s.id === 'helipad_glider');
  const pentSpot = platInfo.spots.find(s => s.id === 'penthouse_parachute');
  ok(!!pSpot && pSpot.launchR > 25 && pSpot.launchY > 530, tag + ': plataforma Paraquedas na borda livre do heliponto (r=' + (pSpot && pSpot.launchR) + 'm)');
  ok(!!gSpot && gSpot.launchR > 26 && gSpot.launchY > 530, tag + ': rampa Asa-Delta na borda livre do heliponto (r=' + (gSpot && gSpot.launchR) + 'm)');
  ok(!!pentSpot && pentSpot.launchX > -360 + 56, tag + ': ponto extra Paraquedas na borda da cobertura 506m');
  ok(platInfo.promptVis && /Asa-Delta/i.test(platInfo.promptTxt), tag + ': prompt interativo da Asa-Delta visível na borda (' + platInfo.promptTxt + ')');

  // 2) Helicóptero em voo -> clicar em Sair abre Paraquedas automaticamente!
  const heliJump = await page.evaluate(() => {
    const tr = MBD.nov().get('torre524');
    const ds = MBD.nov().get('dualstick534');
    const v = MBD.nov().get('voo535');
    tr.teleportTo('helipad');
    tr.enterHelicopter();
    tr.heli.x = -255; tr.heli.y = 240; tr.heli.z = -520; tr.heli.h = 0.68;
    tr.heli.vx = 14; tr.heli.vz = 14;
    ds.update();
    // Clica no botão Sair do Dual-Stick em pleno voo!
    ds.btnExit.click();
    ds.update();
    // Avança 16 frames para abrir o velame
    for (let i = 0; i < 16; i++) {
      v.drive(0.05, 0, 0, {});
      v.update(0.05, 2 + i * 0.05);
      ds.update();
    }
    const stAfterOpen = v.getState();

    // Testa calibração de curva no paraquedas (esquerda/direita)
    const rightOf = (h) => [-Math.cos(h), Math.sin(h)];
    const noseOf = (h) => [Math.sin(h), Math.cos(h)];
    v.st.h = 0;
    const n0 = noseOf(0), r0 = rightOf(0);
    ds.setStick('R', -0.9, 0);
    for (let i = 0; i < 10; i++) v.drive(0.05, 0, 0, {});
    const nL = noseOf(v.st.h);
    const leftDotRight = (nL[0] - n0[0]) * r0[0] + (nL[1] - n0[1]) * r0[1];

    v.st.h = 0;
    ds.setStick('R', 0.9, 0);
    for (let i = 0; i < 10; i++) v.drive(0.05, 0, 0, {});
    const nR = noseOf(v.st.h);
    const rightDotRight = (nR[0] - n0[0]) * r0[0] + (nR[1] - n0[1]) * r0[1];

    // Reposiciona bonito olhando para a cidade/torre para o print 173
    ds.resetSticks();
    v.st.x = -230; v.st.y = 215; v.st.z = -510; v.st.h = 0.65; v.st.roll = 0.06; v.st.openT = 1;
    v.drive(0.03, 0, 0.25, {});
    v.update(0.03, 4);
    v.cam(__G.camera, 1.0);
    return {
      active: stAfterOpen.active,
      mode: stAfterOpen.mode,
      heliActive: tr.heli.active,
      paraVis: v.paraRig.visible,
      heroVis: !!(__G.hero && __G.hero.g && __G.hero.g.visible),
      openT: stAfterOpen.openT,
      leftDotRight,
      rightDotRight,
      noNaN: Number.isFinite(v.st.x) && Number.isFinite(v.st.y) && Number.isFinite(v.st.z),
    };
  });

  ok(heliJump.active && heliJump.mode === 'parachute' && !heliJump.heliActive, tag + ': sair do helicóptero em voo abre paraquedas automaticamente');
  ok(heliJump.paraVis && heliJump.heroVis && heliJump.openT >= 0.95, tag + ': velame 3D aberto e avatar visível');
  ok(heliJump.leftDotRight < -0.05 && heliJump.rightDotRight > 0.05, tag + ': direção do paraquedas calibrada (esq=' + heliJump.leftDotRight.toFixed(2) + ', dir=' + heliJump.rightDotRight.toFixed(2) + ')');
  ok(heliJump.noNaN, tag + ': física do paraquedas sem NaN');

  await sleep(180);
  const paraHud = await checkHudLayout(page);
  ok(paraHud.ov.length === 0 && paraHud.oob.length === 0, tag + ': HUD paraquedas limpo (ov=' + JSON.stringify(paraHud.ov) + ', oob=' + JSON.stringify(paraHud.oob) + ')');

  if (SHOTS && w === 1280) {
    fs.mkdirSync(SHOTS, { recursive: true });
    await page.evaluate(() => {
      document.querySelectorAll('.toast,#toast,[class*="toast"]').forEach(el => { el.style.display = 'none'; });
      const v = MBD.nov().get('voo535'); v.cam(__G.camera, 1.0);
    });
    await sleep(120);
    await page.screenshot({ path: path.join(SHOTS, '173-salto-paraquedas-helicoptero-cobertura.png') });
    console.log('SHOT saved: 173-salto-paraquedas-helicoptero-cobertura.png');
  }

  // Testa pouso suave do paraquedas + retorno do helicóptero ao heliponto
  const paraLand = await page.evaluate(() => {
    const v = MBD.nov().get('voo535');
    const tr = MBD.nov().get('torre524');
    const ds = MBD.nov().get('dualstick534');
    v.st.x = 60; v.st.z = -120; v.st.y = 4.5;
    for (let i = 0; i < 40 && v.active; i++) {
      v.drive(0.05, 0, 0, {});
    }
    // Avança timer de retorno do helicóptero
    tr.update(4.5, 10);
    v.update(0.05, 10);
    ds.update();
    return {
      stillActive: v.active,
      grounded: __G.player.grounded,
      heliOnPad: tr.heli.onHelipad,
      py: +__G.player.y.toFixed(2),
    };
  });
  ok(!paraLand.stillActive && paraLand.grounded && paraLand.heliOnPad, tag + ': pouso suave do paraquedas e helicóptero retornado ao heliponto');

  // 3) Salto da plataforma de Paraquedas no topo da torre
  const platPara = await page.evaluate(() => {
    const v = MBD.nov().get('voo535');
    v.launchParachute('helipad_parachute');
    for (let i = 0; i < 12; i++) v.drive(0.05, 0, 0.4, {});
    const st = v.getState();
    v.exitFlight(true);
    return { active: st.active, mode: st.mode, y: st.y, speed: st.speed };
  });
  ok(platPara.active && platPara.mode === 'parachute' && platPara.y > 500 && platPara.speed > 8, tag + ': salto da plataforma de paraquedas do topo (y=' + platPara.y + 'm)');

  // 4) Asa-Delta no topo + planeio + calibração + térmica + Voo Raso com efeito solo!
  const gliderRes = await page.evaluate(() => {
    const v = MBD.nov().get('voo535');
    const ds = MBD.nov().get('dualstick534');
    v.launchGlider('helipad_glider');
    ds.update();
    for (let i = 0; i < 12; i++) v.drive(0.05, 0, 0, {});
    const cruiseSt = v.getState();
    const parkedHidden = !v._parkedGlider.visible;

    // Calibração esquerda/direita
    const rightOf = (h) => [-Math.cos(h), Math.sin(h)];
    const noseOf = (h) => [Math.sin(h), Math.cos(h)];
    v.st.h = 0;
    const n0 = noseOf(0), r0 = rightOf(0);
    ds.setStick('R', -0.9, 0);
    for (let i = 0; i < 10; i++) v.drive(0.05, 0, 0, {});
    const nL = noseOf(v.st.h);
    const leftDotRight = (nL[0] - n0[0]) * r0[0] + (nL[1] - n0[1]) * r0[1];

    v.st.h = 0;
    ds.setStick('R', 0.9, 0);
    for (let i = 0; i < 10; i++) v.drive(0.05, 0, 0, {});
    const nR = noseOf(v.st.h);
    const rightDotRight = (nR[0] - n0[0]) * r0[0] + (nR[1] - n0[1]) * r0[1];
    ds.resetSticks();

    // Testa impulso de Corrente Térmica
    v.thermalCooldown = 0;
    const yBeforeTherm = v.st.y;
    v.triggerThermal();
    for (let i = 0; i < 14; i++) v.drive(0.05, 0, 0, {});
    const gainedTherm = v.st.y - yBeforeTherm;

    // Testa VOO RASO sobre a orla/avenida da cidade (efeito solo sustenta entre 2m e 10m sem bater!)
    v.thermalBoost = 0;
    v.st.x = 340; v.st.z = -180; v.st.y = 5.2; v.st.h = 0.08; v.st.vy = -1.2; v.st.speed = 29;
    let minAgl = 999, maxAgl = 0, maxGE = 0, rasoFrames = 0;
    for (let i = 0; i < 32; i++) {
      v.drive(0.05, 0, 0.25, {});
      v.update(0.05, 12 + i * 0.05);
      ds.update();
      if (v.st.agl < minAgl) minAgl = v.st.agl;
      if (v.st.agl > maxAgl) maxAgl = v.st.agl;
      if (v.groundEffect > maxGE) maxGE = v.groundEffect;
      if (v.vooRaso) rasoFrames++;
    }
    // Enquadra câmera para o print 174 em Voo Raso
    v.cam(__G.camera, 1.0);
    const rasoSt = v.getState();
    const rasoChipVisible = !v.rasoEl.hidden;

    return {
      cruiseSpeed: cruiseSt.speed,
      gliderVis: v.gliderRig.visible,
      parkedHidden,
      leftDotRight,
      rightDotRight,
      gainedTherm: +gainedTherm.toFixed(2),
      minAgl: +minAgl.toFixed(2),
      maxAgl: +maxAgl.toFixed(2),
      maxGE: +maxGE.toFixed(2),
      rasoFrames,
      rasoChipVisible,
      stillActive: v.active,
      noNaN: Number.isFinite(rasoSt.x) && Number.isFinite(rasoSt.y) && Number.isFinite(rasoSt.z),
    };
  });

  ok(gliderRes.gliderVis && gliderRes.parkedHidden && gliderRes.cruiseSpeed > 20, tag + ': Asa-Delta decolou da rampa com planeio real (' + gliderRes.cruiseSpeed + ' m/s)');
  ok(gliderRes.leftDotRight < -0.05 && gliderRes.rightDotRight > 0.05, tag + ': direção da Asa-Delta calibrada (esq=' + gliderRes.leftDotRight.toFixed(2) + ', dir=' + gliderRes.rightDotRight.toFixed(2) + ')');
  ok(gliderRes.gainedTherm > 1.0, tag + ': corrente térmica dá sustentação ascendente (+' + gliderRes.gainedTherm + 'm)');
  ok(gliderRes.stillActive && gliderRes.rasoFrames >= 24 && gliderRes.maxGE > 0.25 && gliderRes.minAgl >= 1.6 && gliderRes.maxAgl <= 11.5, tag + ': Voo Raso sustentado por efeito solo (agl=' + gliderRes.minAgl + '..' + gliderRes.maxAgl + 'm, ge=' + gliderRes.maxGE + ')');
  ok(gliderRes.rasoChipVisible && gliderRes.noNaN, tag + ': indicador ⚡ Voo Raso! visível e física sem NaN');

  await sleep(180);
  const gliderHud = await checkHudLayout(page);
  ok(gliderHud.ov.length === 0 && gliderHud.oob.length === 0, tag + ': HUD Asa-Delta limpo (ov=' + JSON.stringify(gliderHud.ov) + ', oob=' + JSON.stringify(gliderHud.oob) + ')');

  if (SHOTS && w === 1280) {
    fs.mkdirSync(SHOTS, { recursive: true });
    await page.evaluate(() => {
      document.querySelectorAll('.toast,#toast,[class*="toast"]').forEach(el => { el.style.display = 'none'; });
      const v = MBD.nov().get('voo535'); v.cam(__G.camera, 1.0);
    });
    await sleep(120);
    await page.screenshot({ path: path.join(SHOTS, '174-asa-delta-voo-raso-cidade.png') });
    console.log('SHOT saved: 174-asa-delta-voo-raso-cidade.png');
  }

  // Pouso suave da Asa-Delta clicando no botão Pousar
  const gliderLand = await page.evaluate(() => {
    const v = MBD.nov().get('voo535');
    const ds = MBD.nov().get('dualstick534');
    ds.btnExit.click();
    v.update(0.05, 16);
    ds.update();
    return {
      active: v.active,
      grounded: __G.player.grounded,
      parkedBack: v._parkedGlider.visible,
      heroVis: !!(__G.hero && __G.hero.g && __G.hero.g.visible),
    };
  });
  ok(!gliderLand.active && gliderLand.grounded && gliderLand.parkedBack && gliderLand.heroVis, tag + ': pouso suave da Asa-Delta e avatar liberado');
  ok(errs.length === 0, tag + ': zero erros de console (' + JSON.stringify(errs) + ')');

  await b.close();
}

(async () => {
  for (const [w, h] of VPS) await runViewport(w, h);
  console.log((fails.length ? 'FAIL' : 'PASS') + ' t535 ' + TAG + ' (' + fails.length + ' falhas)');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.log('FAIL t535', e.message); process.exit(1); });
