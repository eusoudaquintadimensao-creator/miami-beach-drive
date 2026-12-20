// t524 (ACDM-28 — t517u): Mega Torre Futurística Ondulada (~2x o prédio mais alto),
// shopping térreo acessível a pé, elevador panorâmico de vidro, cobertura mansão 360°,
// piscina suspensa em balanço e heliponto no topo com helicóptero de luxo pilotável.
// Uso: PORT=8824 node test/t524.js [W H tag]   (SHOTS=/workspace/t495/email salva 153 e 154 em 1280x720)
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 8824;
const KEYP = process.env.KEYP || 'mbd';
const STORE_KEY = KEYP + '-torre524-v1';
const SHOTS = process.env.SHOTS || '';
const argW = +process.argv[2] || 0, argH = +process.argv[3] || 0, TAG = process.argv[4] || 'solara';
const VPS = argW && argH ? [[argW, argH]] : [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

const srcPath = path.join(__dirname, '..', 'src', 'torre524.js');
const srcText = fs.readFileSync(srcPath, 'utf8');
ok(!/\.innerHTML\s*=/.test(srcText), 'segurança: zero innerHTML em src/torre524.js');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(srcText), 'segurança: zero eval/Function em src/torre524.js');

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
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("torre524")', { timeout: 120000 });
  await sleep(600);

  const tag = TAG + ' ' + w + 'x' + h;

  // 1) Altura >= 1.9x o maior prédio existente + posição livre
  const towerStats = await page.evaluate(() => {
    const tr = MBD.nov().get('torre524');
    return {
      height: tr.height,
      maxExisting: tr.maxExistingBuildingH,
      ratio: tr.heightRatio,
      name: tr.name,
      hasGroup: !!tr.group,
    };
  });
  ok(towerStats.hasGroup && towerStats.ratio >= 1.9, tag + ': altura >= 1.9x maior prédio (' + JSON.stringify(towerStats) + ')');

  // 2) App no celular abre modal da Torre
  const phoneOk = await page.evaluate(() => {
    const tr = MBD.nov().get('torre524');
    tr.G.ui.openPhone();
    const btn = document.querySelector('#phBody .apps [data-app="torre524"]');
    if (!btn) return { found: false };
    btn.click();
    const modal = document.getElementById('t524Modal');
    const rows = modal ? modal.querySelectorAll('.t524Row').length : 0;
    tr.closeMenu();
    return { found: true, open: !!modal, rows };
  });
  ok(phoneOk.found && phoneOk.rows >= 6, tag + ': app celular Torre 2088 (' + JSON.stringify(phoneOk) + ')');

  // 3) Entrar a pé no Shopping Térreo sem travar
  const mallRes = await page.evaluate(() => {
    const tr = MBD.nov().get('torre524');
    tr.teleportTo('entrance');
    const p = tr.G.player;
    const z0 = p.z;
    // Caminha para dentro pela entrada sul aberta
    for (let i = 0; i < 65; i++) {
      p.z -= 0.55;
      if (tr.G.hero && tr.G.hero.g) tr.G.hero.g.position.set(p.x, p.y, p.z);
      tr.update(0.05, 1 + i * 0.05);
    }
    return { z0, z1: Math.round(p.z), visitedMall: tr.state.visitedMall, deck: tr.deck };
  });
  ok(mallRes.z1 < mallRes.z0 - 25 && mallRes.visitedMall && mallRes.deck === 'ground', tag + ': entra a pé no shopping térreo (' + JSON.stringify(mallRes) + ')');

  // Print 153: Vista externa da Mega Torre Ondulada + Shopping Térreo + Elevador Panorâmico
  if (SHOTS && w === 1280 && h === 720) {
    await page.evaluate(() => {
      const tr = MBD.nov().get('torre524');
      tr.teleportTo('entrance');
      tr.G.paused = true;
      const cam = tr.G.camera;
      if (cam) {
        const tEl = document.getElementById('toasts'); if (tEl) tEl.textContent = '';
        cam.position.set(-140, 88, -320);
        cam.lookAt(-360, 235, -668);
        cam.updateMatrixWorld();
      }
      if (tr.G.renderer && tr.G.scene && cam) tr.G.renderer.render(tr.G.scene, cam);
    });
    await sleep(250);
    await page.screenshot({ path: path.join(SHOTS, '153-mega-torre-shopping-elevador.png') });
    await page.evaluate(() => { MBD.nov().get('torre524').G.paused = false; });
  }

  // 4) Elevador Panorâmico de Vidro: sobe animado até Cobertura (506m) e Heliponto (530m)
  const elevRes = await page.evaluate(() => {
    const tr = MBD.nov().get('torre524');
    tr.teleportTo('elevator');
    tr.startElevator('penthouse');
    const started = tr.elev.riding;
    let midY = 0;
    for (let i = 0; i < 45; i++) {
      tr.update(0.05, 5 + i * 0.05);
      if (i === 20) midY = Math.round(tr.elev.y);
    }
    for (let i = 0; i < 70; i++) tr.update(0.05, 8 + i * 0.05);
    const atPenthouse = { riding: tr.elev.riding, deck: tr.deck, py: Math.round(tr.G.player.y), cabY: Math.round(tr.elevCabin.position.y) };

    tr.startElevator('helipad');
    for (let i = 0; i < 60; i++) tr.update(0.05, 12 + i * 0.05);
    const atHelipad = { riding: tr.elev.riding, deck: tr.deck, py: Math.round(tr.G.player.y), cabY: Math.round(tr.elevCabin.position.y) };
    return { started, midY, atPenthouse, atHelipad, rodeElev: tr.state.rodeElev };
  });
  ok(elevRes.started && elevRes.midY > 30 && elevRes.midY < 490 && elevRes.atPenthouse.deck === 'penthouse' && elevRes.atPenthouse.py === 506, tag + ': elevador sobe animado até cobertura 506m (' + JSON.stringify(elevRes.atPenthouse) + ', midY=' + elevRes.midY + ')');
  ok(elevRes.atHelipad.deck === 'helipad' && elevRes.atHelipad.py === 530 && elevRes.rodeElev, tag + ': elevador sobe até heliponto 530m (' + JSON.stringify(elevRes.atHelipad) + ')');

  // 5) Cobertura Mansão 360° + Piscina Suspensa em Balanço (sem cair no vazio!)
  const poolRes = await page.evaluate(() => {
    const tr = MBD.nov().get('torre524');
    tr.teleportTo('penthouse');
    tr.G.camYaw = Math.PI / 2;
    // Caminha em direção à piscina suspensa em balanço (+X) e tenta atravessar a borda
    for (let i = 0; i < 120; i++) {
      tr.drive(0.05, 0, 1, { run: true });
      tr.update(0.05, 16 + i * 0.05);
    }
    const px = tr.G.player.x;
    const py = tr.G.player.y;
    const safeBound = px <= -304.5 && py >= 504.5;
    return { px: +px.toFixed(1), py: +py.toFixed(1), inPool: tr.inPool, swamPool: tr.state.swamPool, safeBound };
  });
  ok(poolRes.swamPool && poolRes.safeBound, tag + ': piscina suspensa em balanço segura sem cair (' + JSON.stringify(poolRes) + ')');

  // Print 154: Cobertura Mansão 360° + Piscina Suspensa em Balanço + Heliponto com Helicóptero de Luxo
  if (SHOTS && w === 1280 && h === 720) {
    await page.evaluate(() => {
      const tr = MBD.nov().get('torre524');
      tr.teleportTo('pool');
      tr.G.paused = true;
      const cam = tr.G.camera;
      if (cam) {
        const tEl = document.getElementById('toasts'); if (tEl) tEl.textContent = '';
        cam.position.set(-284, 546, -620);
        cam.lookAt(-342, 516, -668);
        cam.updateMatrixWorld();
      }
      if (tr.G.renderer && tr.G.scene && cam) tr.G.renderer.render(tr.G.scene, cam);
    });
    await sleep(250);
    await page.screenshot({ path: path.join(SHOTS, '154-cobertura-piscina-suspensa-heliponto.png') });
    await page.evaluate(() => { MBD.nov().get('torre524').G.paused = false; });
  }

  // 6) Heliponto no topo + Helicóptero de Luxo: entrar, decolar, voar, HUD dentro da tela, pousar e sair
  const heliRes = await page.evaluate(() => {
    const tr = MBD.nov().get('torre524');
    tr.teleportTo('helipad');
    tr.enterHelicopter();
    const activeStart = tr.heli.active;
    const y0 = tr.heli.y;
    const x0 = tr.heli.x, z0 = tr.heli.z;

    // Decolar (Space/up) + voar para frente
    tr.heli.keys.up = true;
    for (let i = 0; i < 30; i++) {
      tr.drive(0.05, 0, -1, { jump: true });
      tr.update(0.05, 25 + i * 0.05);
    }
    tr.heli.keys.up = false;
    const flyY = Math.round(tr.heli.y);
    const flyDist = Math.round(Math.hypot(tr.heli.x - x0, tr.heli.z - z0));

    // Checar HUD do helicóptero dentro da tela e sem sobrepor barra superior
    const hHud = document.getElementById('t524HeliHud');
    const rr = hHud && !hHud.hidden ? hHud.getBoundingClientRect() : null;
    const hudOk = !!rr && rr.left >= 0 && rr.right <= window.innerWidth + 1 && rr.top >= 0 && rr.bottom <= window.innerHeight + 1;

    // Voltar para cima do heliponto e pousar
    tr.heli.x = -360; tr.heli.z = -668; tr.heli.y = 533;
    tr.heli.keys.down = true;
    for (let i = 0; i < 25; i++) {
      tr.drive(0.05, 0, 0, {});
      tr.update(0.05, 28 + i * 0.05);
    }
    tr.heli.keys.down = false;
    tr.exitHelicopter();
    return {
      activeStart,
      y0: Math.round(y0),
      flyY,
      flyDist,
      hudOk,
      landedExit: !tr.heli.active && tr.deck === 'helipad' && Math.round(tr.G.player.y) === 530,
      flewHeli: tr.state.flewHeli,
    };
  });
  ok(heliRes.activeStart && heliRes.flyY > heliRes.y0 + 5 && heliRes.flyDist > 12, tag + ': helicóptero decola e voa (' + JSON.stringify(heliRes) + ')');
  ok(heliRes.hudOk && heliRes.landedExit && heliRes.flewHeli, tag + ': HUD helicóptero ok + pouso/saída no heliponto');

  // 7) Anti-adulteração FNV-1a em localStorage
  const tamperOk = await page.evaluate((SK) => {
    const raw = localStorage.getItem(SK);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    parsed.d.flewHeli = false; // adulteração sem recalcular checksum
    localStorage.setItem(SK, JSON.stringify(parsed));
    const tr = MBD.nov().get('torre524');
    const reloaded = tr._loadState();
    return reloaded.visitedMall === false && reloaded.flewHeli === false;
  }, STORE_KEY);
  ok(tamperOk, tag + ': persistência FNV-1a rejeita adulteração');

  ok(errs.length === 0, tag + ': zero erros de console/página (' + JSON.stringify(errs) + ')');
  await b.close();
}

(async () => {
  for (const [w, h] of VPS) await runViewport(w, h);
  console.log('\n=== RESUMO t524 (' + TAG + '): ' + (fails.length ? fails.length + ' FALHA(S)' : 'TUDO PASSOU') + ' ===');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
