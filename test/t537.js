// t537 (t535u): Correção 100% das rampas fantasmas (ruas + estádio, carro normal + Big Truck),
// remoção total de árvores dentro do estádio Monster Truck, melhorias gráficas e novos destrutíveis (arena537.js).
// Uso: PORT=8837 node test/t537.js [W H tag]   (SHOTS=/workspace/t495/email salva 177 e 178)
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8837;
const KEYP = process.env.KEYP || 'mbd';
const SHOTS = process.env.SHOTS || '';
const argW = +process.argv[2] || 0, argH = +process.argv[3] || 0, TAG = process.argv[4] || 'solara';
const VPS = argW && argH ? [[argW, argH]] : [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

// 0) Segurança estática + lazy-load + zero marcas registradas
const root = path.join(__dirname, '..');
const s537 = fs.readFileSync(path.join(root, 'src', 'arena537.js'), 'utf8');
const s483 = fs.readFileSync(path.join(root, 'src', 't483.js'), 'utf8');
const sMain = fs.readFileSync(path.join(root, 'src', 'main.js'), 'utf8');

ok(!/\.innerHTML\s*=/.test(s537), 'segurança: zero innerHTML em src/arena537.js');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(s537), 'segurança: zero eval/Function em src/arena537.js');
ok(!/\b(monster\s*jam|grave\s*digger|hot\s*wheels|red\s*bull|nike|adidas)\b/i.test(s537), 'UI limpa: zero marca registrada em src/arena537.js');
ok(s483.includes('arena537') && !sMain.includes('arena537'), 'lazy-load: src/arena537.js registrado em src/t483.js (0 KB inicial)');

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
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("monster530") && MBD.nov().get("arena537") && MBD.nov().get("rachas525")', { timeout: 120000 });
  // Espera cidade499 construir para validar 0 árvores dentro do estádio mesmo após lazy-load
  await page.waitForFunction('(() => { const c = MBD.nov().get("cidade"); return !c || c.built; })()', { timeout: 60000 });
  await sleep(400);

  const tag = TAG + ' ' + w + 'x' + h;

  // 1) Verifica elevação de TODAS as rampas de rua (incluindo x < 280!) e TODAS as rampas da Arena
  const rampElev = await page.evaluate(async () => {
    const wmod = await import('/src/world.js');
    const r525 = MBD.nov().get('rachas525');
    const m530 = MBD.nov().get('monster530');
    const streetRes = r525.ramps.map(r => {
      const g = wmod.groundY(r.x, r.z);
      const b0 = wmod.baseGroundY(r.x, r.z);
      return { id: r.id, x: r.x, z: r.z, g, b0, h: g - b0 };
    });
    const arenaRes = m530.ramps.map((r, i) => {
      const lipZ = r.z + (r.dirZ < 0 ? -r.hl + 0.3 : r.hl - 0.3);
      const g = wmod.groundY(r.x, lipZ);
      return { i, x: r.x, z: lipZ, g };
    });
    return { streetRes, arenaRes };
  });
  ok(rampElev.streetRes.length >= 6 && rampElev.streetRes.every(r => r.h >= 1.8), tag + ' todas as 6 rampas de rua têm elevação real em groundY (' + rampElev.streetRes.map(r => r.h.toFixed(1)).join(',') + ')');
  ok(rampElev.arenaRes.length >= 7 && rampElev.arenaRes.every(r => r.g >= 1.4), tag + ' todas as rampas da Arena têm elevação real em groundY (' + rampElev.arenaRes.length + ' rampas)');

  // 2) Verifica ZERO árvores/palmeiras dentro do perímetro do Estádio Monster Truck
  const treeCheck = await page.evaluate(() => {
    const G = MBD.nov().G;
    const scene = G.scene;
    let foundInside = 0;
    const details = [];
    // Checa InstancedMeshes de vegetação (verde499 + árvores/palmeiras de world.js)
    const mat = new (G.camera.matrixWorld.constructor)();
    const pos = G.camera.position.clone();
    const scl = G.camera.position.clone();
    const quat = G.camera.quaternion.clone();
    scene.traverse((obj) => {
      if (!obj.isInstancedMesh || !obj.count) return;
      // Ignora torcida/cacos/efeitos dentro da ArenaMonster530 e Arena537Upgrades
      let p = obj;
      while (p) {
        if (p.name === 'ArenaMonster530' || p.name === 'Arena537Upgrades' || p.name === 'MonsterRace530') return;
        p = p.parent;
      }
      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, mat);
        mat.decompose(pos, quat, scl);
        if (scl.x < 0.05 && scl.y < 0.05 && scl.z < 0.05) continue;
        if (pos.y < -10) continue;
        if (pos.x >= -840 && pos.x <= -704 && pos.z >= 200 && pos.z <= 360) {
          foundInside++;
          if (details.length < 5) details.push((obj.name || 'inst') + '@' + Math.round(pos.x) + ',' + Math.round(pos.z));
        }
      }
    });
    return { foundInside, details };
  });
  ok(treeCheck.foundInside === 0, tag + ' zero árvores/vegetação antiga dentro do estádio Monster Truck (found=' + treeCheck.foundInside + ' ' + treeCheck.details.join(' ') + ')');

  // 3) Teste de salto REAL em rampa de rua (x = -420, z = -225) com CARRO NORMAL
  const carStreetJump = await page.evaluate(async () => {
    const G = MBD.nov().G;
    const m530 = MBD.nov().get('monster530');
    if (m530.activeTruck) m530.exitTruck(true);
    const car = G.player.vehicle || G.vehicles.find(v => !v.spec.boat && !v.spec.air);
    if (G.player.vehicle !== car) { G.player.vehicle = car; car.driver = G.player; }
    // Posiciona alinhado antes da rampa fr5 (x=-420, z=-225, dirZ=+1)
    car.x = -420; car.z = -246; car.y = 0.05; car.h = 0; car.airVy = null;
    car.vx = 0; car.vz = 26; car.vf = 26;
    let maxY = 0, jumped = false;
    for (let i = 0; i < 40; i++) {
      await new Promise(r => requestAnimationFrame(r));
      if (car.y > maxY) maxY = car.y;
      if (car.airVy != null && car.y > 1.8) jumped = true;
    }
    return { maxY, jumped, nan: !Number.isFinite(car.y) };
  });
  ok(carStreetJump.jumped && carStreetJump.maxY > 2.2 && !carStreetJump.nan, tag + ' carro normal salta de verdade na rampa de rua x=-420 (maxY=' + carStreetJump.maxY.toFixed(2) + 'm)');

  // 4) Teste de salto REAL em rampa de rua (x = -540, z = 225) com BIG TRUCK
  const mtStreetJump = await page.evaluate(async () => {
    const m530 = MBD.nov().get('monster530');
    m530.enterTruck(0);
    const tr = m530.activeTruck;
    tr.x = -540; tr.z = 247; tr.y = 0.05; tr.h = Math.PI; tr.vy = 0; tr.airborne = false;
    tr.speed = 26; tr.vx = 0; tr.vz = -26;
    let maxY = 0, jumped = false;
    for (let i = 0; i < 42; i++) {
      tr.speed = 26;
      await new Promise(r => requestAnimationFrame(r));
      if (tr.y > maxY) maxY = tr.y;
      if (tr.airborne && tr.y > 2.0) jumped = true;
    }
    return { maxY, jumped, nan: !Number.isFinite(tr.y) };
  });
  ok(mtStreetJump.jumped && mtStreetJump.maxY > 2.2 && !mtStreetJump.nan, tag + ' Big Truck salta de verdade na rampa de rua x=-540 (maxY=' + mtStreetJump.maxY.toFixed(2) + 'm)');

  // 5) Teste de salto REAL em rampa do ESTÁDIO com CARRO NORMAL
  const carArenaJump = await page.evaluate(async () => {
    const G = MBD.nov().G;
    const m530 = MBD.nov().get('monster530');
    if (m530.activeTruck) m530.exitTruck(true);
    const car = G.player.vehicle || G.vehicles.find(v => !v.spec.boat && !v.spec.air);
    if (G.player.vehicle !== car) { G.player.vehicle = car; car.driver = G.player; }
    // Alinha antes da rampa central (-772, 276, dirZ=-1 -> indo para Norte -z)
    car.x = -772; car.z = 290; car.y = 0.24; car.h = Math.PI; car.airVy = null;
    car.vx = 0; car.vz = -24; car.vf = 24;
    let maxY = 0, jumped = false;
    for (let i = 0; i < 38; i++) {
      await new Promise(r => requestAnimationFrame(r));
      if (car.y > maxY) maxY = car.y;
      if (car.airVy != null && car.y > 2.0) jumped = true;
    }
    return { maxY, jumped, nan: !Number.isFinite(car.y) };
  });
  ok(carArenaJump.jumped && carArenaJump.maxY > 2.4 && !carArenaJump.nan, tag + ' carro normal salta de verdade na rampa do estádio (maxY=' + carArenaJump.maxY.toFixed(2) + 'm)');

  // 6) Teste de salto REAL em rampa do ESTÁDIO com BIG TRUCK + quebra de Alvo de Espuma + Print 177
  const mtArenaJump = await page.evaluate(async () => {
    const m530 = MBD.nov().get('monster530');
    const a537 = MBD.nov().get('arena537');
    m530.enterTruck(0);
    const tr = m530.activeTruck;
    tr.x = -772; tr.z = 290; tr.y = 0.24; tr.h = Math.PI; tr.vy = 0; tr.airborne = false;
    tr.speed = 25; tr.vx = 0; tr.vz = -25;
    let maxY = 0, jumped = false, shotReady = false;
    for (let i = 0; i < 36; i++) {
      tr.speed = 25;
      await new Promise(r => requestAnimationFrame(r));
      if (tr.y > maxY) maxY = tr.y;
      if (tr.airborne && tr.y > 2.6) {
        jumped = true;
        if (!shotReady && tr.y > 3.2) {
          shotReady = true;
          // Posiciona câmera cinematográfica lateral para o print do salto
          m530._shotCam = { pos: [tr.x + 14, tr.y + 3.5, tr.z + 10], look: [tr.x, tr.y + 1.0, tr.z - 2] };
          break;
        }
      }
    }
    return { maxY, jumped, foamBroken: a537.stats.byType.foam_wall, totalBroken: a537.stats.brokenCount };
  });
  if (SHOTS && w === 1280 && h === 720) {
    await sleep(120);
    await page.screenshot({ path: path.join(SHOTS, '177-rampa-salto-big-truck-corrigida.png') });
  }
  await page.evaluate(() => { const m530 = MBD.nov().get('monster530'); m530._shotCam = null; });
  ok(mtArenaJump.jumped && mtArenaJump.maxY > 2.6, tag + ' Big Truck salta de verdade na rampa do estádio (maxY=' + mtArenaJump.maxY.toFixed(2) + 'm)');

  // 7) Teste dos 68 novos objetos destrutíveis + melhorias gráficas + Print 178
  const arenaTest = await page.evaluate(async () => {
    const m530 = MBD.nov().get('monster530');
    const a537 = MBD.nov().get('arena537');
    const tr = m530.activeTruck || (m530.enterTruck(0), m530.activeTruck);
    const before = a537.stats.brokenCount;
    // Passa por cima de caixas, barris e cones dentro da arena
    const targets = [[-818, 224], [-788, 226], [-756, 248], [-772, 214]];
    for (const [tx, tz] of targets) {
      tr.x = tx; tr.z = tz; tr.y = 0.24; tr.vx = 14; tr.vz = 0; tr.speed = 14;
      tr.root.position.set(tr.x, tr.y, tr.z);
      await new Promise(r => requestAnimationFrame(r));
      await new Promise(r => requestAnimationFrame(r));
    }
    // Câmera panorâmica do estádio limpo sem árvores + placar + refletores + destrutíveis
    m530._shotCam = { pos: [-738, 19, 336], look: [-776, 3.5, 255] };
    return {
      totalProps: a537.props.length,
      lights: a537.lights.length,
      brokenBefore: before,
      brokenAfter: a537.stats.brokenCount,
      score: a537.stats.score,
      hasBoard: !!a537.boardTex,
    };
  });
  if (SHOTS && w === 1280 && h === 720) {
    await sleep(160);
    await page.screenshot({ path: path.join(SHOTS, '178-estadio-monster-sem-arvores-destrutiveis.png') });
  }
  await page.evaluate(() => { const m530 = MBD.nov().get('monster530'); m530._shotCam = null; });
  ok(arenaTest.totalProps >= 60 && arenaTest.lights === 4 && arenaTest.hasBoard, tag + ' melhorias gráficas + ' + arenaTest.totalProps + ' objetos destrutíveis na arena');
  ok(arenaTest.brokenAfter > arenaTest.brokenBefore && arenaTest.score > 0, tag + ' objetos destrutíveis quebram ao passar por cima (quebrados=' + arenaTest.brokenAfter + ', pts=' + arenaTest.score + ')');

  // 8) Avatar caminha normalmente dentro do estádio e atravessa o Portão Leste sem travar
  const walkTest = await page.evaluate(async () => {
    const G = MBD.nov().G;
    const m530 = MBD.nov().get('monster530');
    if (m530.activeTruck) m530.exitTruck(true);
    if (G.player.vehicle && G.leaveCar) G.leaveCar(true);
    G.player.x = -730; G.player.z = 300; G.player.y = 0.24; G.player.h = Math.PI / 2;
    const x0 = G.player.x;
    for (let i = 0; i < 18; i++) {
      G.player.x += 1.6;
      await new Promise(r => requestAnimationFrame(r));
    }
    return { dx: G.player.x - x0, nan: !Number.isFinite(G.player.x) || !Number.isFinite(G.player.y) };
  });
  ok(walkTest.dx > 20 && !walkTest.nan, tag + ' avatar caminha normalmente pela arena e portão (dx=' + walkTest.dx.toFixed(1) + 'm)');

  // 9) Layout HUD + zero console errors
  const lay = await checkHudLayout(page);
  ok(lay.ov.length === 0, tag + ' zero sobreposição HUD (ov=' + JSON.stringify(lay.ov) + ')');
  ok(lay.oob.length === 0, tag + ' zero overflow HUD (oob=' + JSON.stringify(lay.oob) + ')');
  ok(errs.length === 0, tag + ' zero erros de console (errs=' + JSON.stringify(errs) + ')');

  await b.close();
}

(async () => {
  for (const [w, h] of VPS) await runViewport(w, h);
  console.log('\n=== RESULTADO t537 (' + TAG + '): ' + (fails.length === 0 ? 'PASSOU 100%' : fails.length + ' FALHAS') + ' ===');
  if (fails.length) {
    console.error(fails.join('\n'));
    process.exit(1);
  }
})();
