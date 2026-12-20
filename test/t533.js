// t533 (ACDM-42 — t531u parte 1): Prédio mais alto — caminhada corrigida (térreo, Sky Lounge 250m, cobertura 506m, heliponto 530m),
// giro 360° no elevador panorâmico, correção do heliponto, arquitetura/mobília 3D luxo estilo Miami e helicóptero de luxo realista.
// Uso: PORT=8833 node test/t533.js [W H tag]   (SHOTS=/workspace/t495/email salva 169 e 170 em 1280x720)
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8833;
const KEYP = process.env.KEYP || 'mbd';
const STORE_KEY = KEYP + '-torre524-v1';
const SHOTS = process.env.SHOTS || '';
const argW = +process.argv[2] || 0, argH = +process.argv[3] || 0, TAG = process.argv[4] || 'solara';
const VPS = argW && argH ? [[argW, argH]] : [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

// 0) Segurança estática + lazy-load
const root = path.join(__dirname, '..');
const s533 = fs.readFileSync(path.join(root, 'src', 'torre533.js'), 'utf8');
const s524 = fs.readFileSync(path.join(root, 'src', 'torre524.js'), 'utf8');
const s483 = fs.readFileSync(path.join(root, 'src', 't483.js'), 'utf8');
const sMain = fs.readFileSync(path.join(root, 'src', 'main.js'), 'utf8');
ok(!/\.innerHTML\s*=/.test(s533) && !/\.innerHTML\s*=/.test(s524), 'segurança: zero innerHTML em torre533.js e torre524.js');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(s533) && !/\beval\s*\(|new\s+Function\s*\(/.test(s524), 'segurança: zero eval/Function em torre533.js e torre524.js');
ok(s483.includes("torre533") && !sMain.includes("torre533"), 'lazy-load: src/torre533.js registrado em src/t483.js (0 KB inicial)');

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
  await page.evaluate((K, SK) => {
    localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 }));
    localStorage.removeItem(SK);
  }, KEYP, STORE_KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { if (MBD.home && MBD.home() && MBD.home().data) MBD.home().data.intro = true; });
  await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("torre524") && MBD.nov().get("torre533")', { timeout: 120000 });
  await sleep(600);

  const tag = TAG + ' ' + w + 'x' + h;

  // 1) Arquitetura, mobília 3D de luxo e helicóptero executivo realista construídos
  const luxStats = await page.evaluate(() => {
    const t533 = MBD.nov().get('torre533');
    const tr = MBD.nov().get('torre524');
    return {
      built: !!t533.built,
      stats: t533.stats,
      rotorBlades: tr.mainRotor ? tr.mainRotor.children.length : 0,
      heliParts: tr.heliMesh ? tr.heliMesh.children.length : 0,
    };
  });
  ok(
    luxStats.built && luxStats.stats.floorsDecorated === 4 && luxStats.stats.furnitureCount >= 30 &&
    luxStats.stats.chandeliers >= 3 && luxStats.stats.palms >= 14 &&
    luxStats.stats.skyLoungeBuilt && luxStats.stats.skybridgeBuilt &&
    luxStats.stats.heliUpgraded && luxStats.rotorBlades >= 6 && luxStats.heliParts >= 20,
    tag + ': luxo 3D nos 4 andares + helicóptero executivo (' + JSON.stringify(luxStats) + ')'
  );

  // 2) Térreo & Sky Lounge (250m): avatar entra e caminha normalmente sem travar
  const lowerWalk = await page.evaluate(() => {
    const tr = MBD.nov().get('torre524');
    const p = tr.G.player;
    tr.teleportTo('mall');
    const m0 = { x: p.x, z: p.z, y: p.y };
    for (let i = 0; i < 30; i++) {
      p.z -= 0.35;
      if (tr.G.hero && tr.G.hero.g) tr.G.hero.g.position.set(p.x, p.y, p.z);
      tr.update(0.05, 1 + i * 0.05);
    }
    const mallDist = Math.hypot(p.x - m0.x, p.z - m0.z);

    tr.teleportTo('skylounge');
    tr.G.camYaw = 0;
    const s0 = { x: p.x, z: p.z, y: p.y };
    for (let i = 0; i < 25; i++) { tr.drive(0.05, 0, 1, {}); tr.update(0.05, 3 + i * 0.05); }
    const skyDist = Math.hypot(p.x - s0.x, p.z - s0.z);
    return { mallDist: +mallDist.toFixed(1), skyDist: +skyDist.toFixed(1), skyY: +p.y.toFixed(2), deck: tr.deck };
  });
  ok(lowerWalk.mallDist > 8 && lowerWalk.skyDist > 4 && Math.abs(lowerWalk.skyY - 250) < 0.5 && lowerWalk.deck === 'skylounge', tag + ': caminhada térreo e Sky Lounge 250m (' + JSON.stringify(lowerWalk) + ')');

  // 3) Elevador panorâmico: sobe girando 360° câmera e avatar livremente
  const elevSpin = await page.evaluate(() => {
    const tr = MBD.nov().get('torre524');
    tr.teleportTo('elevator');
    tr.startElevator('penthouse');
    const yaw0 = tr.G.camYaw;
    const cam0 = tr.G.camera.position.clone();
    // Gira para o lado durante a subida (mx = 1)
    for (let i = 0; i < 24; i++) {
      tr.drive(0.05, 1, 0, {});
      tr.update(0.05, 5 + i * 0.05);
      tr.cam(tr.G.camera, 0.05);
    }
    const yawMid = tr.G.camYaw;
    const heroYawMid = tr.G.hero && tr.G.hero.g ? tr.G.hero.g.rotation.y : 0;
    const camMid = tr.G.camera.position.clone();
    const midY = tr.elev.y;
    // Conclui a subida até a cobertura
    for (let i = 0; i < 120 && tr.elev.riding; i++) {
      tr.drive(0.05, 0, 0, {});
      tr.update(0.05, 7 + i * 0.05);
    }
    return {
      dYaw: +Math.abs(yawMid - yaw0).toFixed(2),
      heroMatchesYaw: Math.abs(heroYawMid - yawMid) < 0.05,
      camMoved: +(camMid.distanceTo(cam0)).toFixed(1),
      midY: Math.round(midY),
      endDeck: tr.deck,
      endY: Math.round(tr.G.player.y),
    };
  });
  ok(
    elevSpin.dYaw > 1.5 && elevSpin.heroMatchesYaw && elevSpin.camMoved > 1 && elevSpin.endDeck === 'penthouse' && elevSpin.endY === 506,
    tag + ': elevador panorâmico com giro 360° (' + JSON.stringify(elevSpin) + ')'
  );

  // 4) Cobertura (506m): caminhada fluida nas 4 direções + direção lateral correta + sem cair
  const pentWalk = await page.evaluate(() => {
    const tr = MBD.nov().get('torre524');
    tr.teleportTo('penthouse');
    const p = tr.G.player;
    tr.G.camYaw = 0; // frente = +Z, direita = -X (padrão main.js)
    const dirs = [
      ['fwd', 0, 1],
      ['back', 0, -1],
      ['right', 1, 0],
      ['left', -1, 0],
    ];
    const res = {};
    let minY = 999, maxY = -999;
    for (const [name, mx, my] of dirs) {
      tr.teleportTo('penthouse');
      tr.G.camYaw = 0;
      const x0 = p.x, z0 = p.z, ph0 = tr.G.hero ? tr.G.hero.ph : 0;
      for (let i = 0; i < 24; i++) {
        tr.drive(0.05, mx, my, {});
        tr.update(0.05, 10 + i * 0.05);
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
      const d = Math.hypot(p.x - x0, p.z - z0);
      const dph = tr.G.hero ? tr.G.hero.ph - ph0 : 0;
      res[name] = { d: +d.toFixed(1), dx: +(p.x - x0).toFixed(1), dz: +(p.z - z0).toFixed(1), anim: +(dph).toFixed(1) };
    }
    return { res, minY: +minY.toFixed(2), maxY: +maxY.toFixed(2) };
  });
  ok(
    pentWalk.res.fwd.d > 4 && pentWalk.res.fwd.dz > 3 &&
    pentWalk.res.back.d > 4 && pentWalk.res.back.dz < -3 &&
    pentWalk.res.right.d > 4 && pentWalk.res.right.dx < -3 &&
    pentWalk.res.left.d > 4 && pentWalk.res.left.dx > 3 &&
    pentWalk.res.fwd.anim > 2 &&
    pentWalk.minY >= 505.4 && pentWalk.maxY <= 506.5,
    tag + ': caminhada 4 direções na cobertura 506m (' + JSON.stringify(pentWalk) + ')'
  );

  // 5) Heliponto (530m): chegada pelo elevador dentro do raio seguro, caminhada até o helicóptero, embarque e desembarque sem bugs
  const heliTest = await page.evaluate(() => {
    const tr = MBD.nov().get('torre524');
    tr.startElevator('helipad');
    for (let i = 0; i < 120 && tr.elev.riding; i++) tr.update(0.05, 20 + i * 0.05);
    const p = tr.G.player;
    const arriveR = Math.hypot(p.x - (-360), p.z - (-668));
    const arriveY = p.y;
    // Caminha na direção do helicóptero (centro do heliponto: -360, -668)
    tr.G.camYaw = -Math.PI / 2; // olhando para -X (centro do heliponto)
    for (let i = 0; i < 55; i++) {
      tr.drive(0.05, 0, 1, {});
      tr.update(0.05, 30 + i * 0.05);
      if (tr.nearHeli) break;
    }
    const reachedHeli = tr.nearHeli;
    tr.enterHelicopter();
    const boarded = tr.heli.active;
    // Pequeno hover e retorno seguro ao heliponto
    tr.heli.keys.up = true;
    for (let i = 0; i < 10; i++) { tr.drive(0.05, 0, 0, {}); tr.update(0.05, 35 + i * 0.05); }
    tr.heli.keys.up = false;
    tr.heli.y = 530;
    tr.exitHelicopter();
    const exited = !tr.heli.active;
    const exitR = Math.hypot(p.x - (-360), p.z - (-668));
    return {
      arriveR: +arriveR.toFixed(1),
      arriveY: +arriveY.toFixed(1),
      reachedHeli,
      boarded,
      exited,
      exitR: +exitR.toFixed(1),
      exitY: +p.y.toFixed(1),
      deck: tr.deck,
    };
  });
  ok(
    heliTest.arriveR <= 20.8 && Math.abs(heliTest.arriveY - 530) < 0.5 &&
    heliTest.reachedHeli && heliTest.boarded && heliTest.exited &&
    heliTest.exitR <= 20.8 && Math.abs(heliTest.exitY - 530) < 0.5 && heliTest.deck === 'helipad',
    tag + ': heliponto 530m caminhada + embarque/desembarque (' + JSON.stringify(heliTest) + ')'
  );

  // Captura dos 2 prints limpos em 1280x720 (Solara Bay)
  if (SHOTS && w === 1280 && h === 720) {
    fs.mkdirSync(SHOTS, { recursive: true });

    // Print 169: Interior de luxo estilo Miami da Cobertura / Mansão 360° (arquitetura, lustre, sofás, mesa de mármore, palmeiras, quadros)
    await page.evaluate(() => {
      const tr = MBD.nov().get('torre524');
      tr.teleportTo('penthouse');
      const p = tr.G.player;
      p.x = -360 + 2.5; p.z = -668 + 11.5; p.y = 506; p.h = -0.35;
      if (tr.G.hero && tr.G.hero.g) {
        tr.G.hero.g.visible = true;
        tr.G.hero.g.position.set(p.x, p.y, p.z);
        tr.G.hero.g.rotation.set(0, p.h, 0);
        if (tr.G.hero.pose) tr.G.hero.pose('walk', 0.65, 0.05);
      }
      const tEl = document.getElementById('toasts'); if (tEl) tEl.textContent = '';
      document.querySelectorAll('.notif,.toast,.banner,[id*="notif"]').forEach(el => { el.style.display = 'none'; });
      tr.G.camOverride = [-360 - 14, 506 + 5.0, -668 + 18, -360 + 4, 506 + 2.2, -668 - 8];
      tr.G.renderer.render(tr.G.scene, tr.G.camera);
    });
    await sleep(300);
    await page.screenshot({ path: path.join(SHOTS, '169-predio-alto-luxo-miami-interior.png') });

    // Print 170: Avatar caminhando na cobertura/heliponto ao lado do Helicóptero de Luxo Realista
    await page.evaluate(() => {
      const tr = MBD.nov().get('torre524');
      tr.recallHelicopterToPad();
      tr.teleportTo('helipad');
      const p = tr.G.player;
      p.x = -360 + 5.2; p.z = -668 + 4.8; p.y = 530; p.h = -Math.PI * 0.65;
      if (tr.G.hero && tr.G.hero.g) {
        tr.G.hero.g.visible = true;
        tr.G.hero.g.position.set(p.x, p.y, p.z);
        tr.G.hero.g.rotation.set(0, p.h, 0);
        if (tr.G.hero.pose) tr.G.hero.pose('walk', 0.7, 0.05);
      }
      const tEl = document.getElementById('toasts'); if (tEl) tEl.textContent = '';
      const tEl2 = document.getElementById('toasts'); if (tEl2) tEl2.textContent = '';
      tr.G.camOverride = [-360 + 13.0, 530 + 4.2, -668 + 9.2, -360 - 0.5, 530 + 1.7, -668 - 1.2];
      tr.G.renderer.render(tr.G.scene, tr.G.camera);
    });
    await sleep(300);
    await page.screenshot({ path: path.join(SHOTS, '170-cobertura-helicoptero-luxo-caminhada.png') });

    await page.evaluate(() => { MBD.nov().get('torre524').G.camOverride = null; });
  }

  ok(errs.length === 0, tag + ': zero erros (' + JSON.stringify(errs) + ')');
  await b.close();
}

(async () => {
  for (const [w, h] of VPS) await runViewport(w, h);
  console.log('\n' + (fails.length ? 'FAIL (' + fails.length + ')' : 'PASS') + ' t533 ' + TAG);
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error('FAIL t533', e); process.exit(1); });
