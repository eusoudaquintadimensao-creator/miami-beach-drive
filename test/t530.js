// t530: teste completo dos Monster Trucks jogáveis + Arena Monster Truck + 15 Corridas Únicas (3 viewports + prints + anti-tamper).
const fs = require('fs');
const path = require('path');
const http = require('http');
const puppeteer = require('puppeteer-core');

const ROOT = path.join(__dirname, '..');
const PORT = 8130;
const KEYP = 'mbd';
const STORE_KEY = 'mbd-monster530-v1';
const SHOTS = process.env.SHOTS || '';
const argW = +process.argv[2] || 0, argH = +process.argv[3] || 0, TAG = process.argv[4] || 'mbd';
const VPS = argW && argH ? [[argW, argH]] : [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

// 0. Auditoria estática de segurança e marcas
const srcPath = path.join(ROOT, 'src', 'monster530.js');
const srcText = fs.readFileSync(srcPath, 'utf8');
ok(!/\.innerHTML\s*=/.test(srcText), 'segurança: zero innerHTML em src/monster530.js');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(srcText), 'segurança: zero eval/Function em src/monster530.js');
ok(!/monster\s*jam|grave\s*digger|bigfoot|ford|chevy|chevrolet/i.test(srcText), 'segurança: zero marcas reais em src/monster530.js');

const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2' };
function startServer() {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      const u = (req.url || '/').split('?')[0];
      const fp = path.join(ROOT, u === '/' ? 'index.html' : u);
      if (fs.existsSync(fp) && fs.statSync(fp).isFile()) {
        res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
        fs.createReadStream(fp).pipe(res);
      } else { res.writeHead(404); res.end('404'); }
    });
    srv.listen(PORT, '127.0.0.1', () => resolve(srv));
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
  await page.evaluate((K, SK) => {
    localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 }));
    localStorage.removeItem(SK);
  }, KEYP, STORE_KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { if (MBD.home && MBD.home() && MBD.home().data) MBD.home().data.intro = true; });
  await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("monster530")', { timeout: 120000 });
  await sleep(600);

  // 1. Validar 6 Monster Trucks + Arena + 15 corridas únicas + app no celular
  const meta = await page.evaluate(async () => {
    const mod = await import('/src/monster530.js');
    const races = mod.MONSTER_RACES || [];
    const ids = new Set(races.map(r => r.id));
    const names = new Set(races.map(r => r.name));
    const routes = new Set(races.map(r => JSON.stringify(r.pts)));
    const mt = MBD.nov().get('monster530');
    mt.openMenu();
    const rows = document.querySelectorAll('#mt530Modal .mt530Row').length;
    mt.closeMenu();
    if (mt.G && mt.G.ui && mt.G.ui.openPhone) mt.G.ui.openPhone();
    const phoneApp = !!document.querySelector('#phBody .apps [data-p="monster530"]');
    if (mt.G && mt.G.ui && mt.G.ui.closePhone) mt.G.ui.closePhone();
    return {
      trucks: mt.trucks.length,
      ramps: mt.ramps.length,
      crushCars: mt.crushCars.length,
      mounds: mt.mounds.length,
      crowd: mt.stats.crowdCount,
      hasPortal: !!mt.portalRing,
      racesCount: races.length,
      uniqueIds: ids.size,
      uniqueNames: names.size,
      uniqueRoutes: routes.size,
      rows,
      phoneApp,
    };
  });
  ok(meta.trucks === 6, TAG + ' ' + w + 'x' + h + ': 6 Monster Trucks jogáveis no mapa');
  ok(meta.ramps >= 6 && meta.crushCars === 20 && meta.mounds >= 4 && meta.crowd >= 60 && meta.hasPortal,
    TAG + ' ' + w + 'x' + h + ': Arena Monster Truck completa (' + meta.ramps + ' rampas, ' + meta.crushCars + ' carros, ' + meta.crowd + ' torcida)');
  ok(meta.racesCount === 15 && meta.uniqueIds === 15 && meta.uniqueNames === 15 && meta.uniqueRoutes === 15,
    TAG + ' ' + w + 'x' + h + ': 15 corridas únicas sem repetição de ID/nome/traçado');
  ok(meta.rows === 15 && meta.phoneApp, TAG + ' ' + w + 'x' + h + ': app celular Arena Monster 15 com 15 itens');

  // 2. Entrar no Monster Truck, testar suspensão, Nitro, rampa e passagem por cima de carros esmagáveis + saída
  const driveRes = await page.evaluate(() => {
    const mt = MBD.nov().get('monster530');
    mt.goToArena(true);
    const entered = !!mt.activeTruck;
    const tr = mt.activeTruck;
    // Posiciona de frente para a fileira central de carros (x = -772, z = 282 -> indo para Norte)
    tr.x = -772; tr.z = 282; tr.h = Math.PI; tr.y = 0.24; tr.speed = 0; tr.vy = 0;
    mt.keys.w = true;
    mt.keys.nitro = true;
    mt.keys.a = true;
    let peakSpeed = 0, peakY = 0;
    for (let i = 0; i < 65; i++) {
      if (i === 12) mt.keys.a = false;
      mt.drive(0.032, 0, 0, { nitro: true });
      mt.update(0.032, i * 0.032);
      if (tr.speed > peakSpeed) peakSpeed = tr.speed;
      if (tr.y > peakY) peakY = tr.y;
    }
    // Passa diretamente por cima da fileira sul de carros para garantir esmagamento e elevação
    tr.x = -772; tr.z = 322; tr.h = Math.PI; tr.y = 0.24; tr.vy = 0; tr.speed = 18;
    for (let i = 0; i < 40; i++) {
      mt.drive(0.032, 0, 0, { nitro: false });
      mt.update(0.032, 3 + i * 0.032);
      if (tr.y > peakY) peakY = tr.y;
    }
    mt.keys.w = false; mt.keys.nitro = false; mt.keys.a = false;
    const flex = mt.stats.maxSuspFlex;
    const crushed = mt.stats.carsCrushed;
    const nitroPlays = mt.stats.nitroPlays;
    const crushSounds = mt.stats.crushSounds;

    // Testar saída e reentrada
    mt.exitTruck(true);
    const exited = !mt.activeTruck;
    mt.enterTruck(0);
    const reentered = !!mt.activeTruck;
    return { entered, exited, reentered, peakSpeed, peakY, flex, crushed, nitroPlays, crushSounds };
  });
  ok(driveRes.entered && driveRes.exited && driveRes.reentered, TAG + ' ' + w + 'x' + h + ': entrada e saída do Monster Truck funcionando');
  ok(driveRes.peakSpeed > 32 && driveRes.nitroPlays >= 1, TAG + ' ' + w + 'x' + h + ': Nitro V8 acelerando (' + driveRes.peakSpeed.toFixed(1) + ' m/s)');
  ok(driveRes.flex > 0.08, TAG + ' ' + w + 'x' + h + ': suspensão alta flexionando em tempo real (flex=' + driveRes.flex.toFixed(2) + ')');
  ok(driveRes.peakY > 1.1 && driveRes.crushed >= 1 && driveRes.crushSounds >= 1,
    TAG + ' ' + w + 'x' + h + ': física sobre carros/rampas (y=' + driveRes.peakY.toFixed(2) + 'm, esmagados=' + driveRes.crushed + ')');

  // 3. Prints limpos (apenas quando SHOTS=1 e desktop 1280x720)
  if (SHOTS && w === 1280 && h === 720) {
    // Print 163: Monster Truck com rodas gigantes, molas coloridas e Nitro passando sobre fileira de carros
    await page.evaluate(() => {
      const mt = MBD.nov().get('monster530');
      const tr = mt.trucks[0];
      mt.enterTruck(tr);
      tr.x = -772; tr.z = 264; tr.h = Math.PI; tr.y = 1.75; tr.vy = 2.0; tr.speed = 28;
      tr.bodyPitch = -0.18; tr.bodyRoll = 0.09; tr.suspOffset = 0.16; tr.nitroActive = true;
      for (const fl of tr.flames) { fl.visible = true; fl.scale.set(1.2, 1.4, 1.2); }
      mt.drive(0.016, 0, 0, { nitro: true });
      document.querySelectorAll('#toast,#toasts,.toast,#notifs,.notif,#notif,#msg,.msg').forEach(el => { el.style.display = 'none'; });
      mt.crushCars.slice(0, 5).forEach((c, idx) => { c.crushed = idx > 2; c.mesh.scale.set(1, idx > 2 ? 0.48 : 1, 1); });
      tr.x = -772; tr.z = 263; tr.h = Math.PI; tr.y = 2.05; tr.vy = 1.5; tr.speed = 28;
      tr.bodyPitch = -0.2; tr.bodyRoll = 0.1; tr.suspOffset = 0.18; tr.nitroActive = true;
      for (const fl of tr.flames) { fl.visible = true; fl.scale.set(1.3, 1.6, 1.3); }
      mt.drive(0.016, 0, 0, { nitro: true });
      mt._shotCam = { pos: [-761.5, 4.8, 272.5], look: [-772, 2.3, 262.5] };
    });
    await sleep(350);
    await page.screenshot({ path: '/workspace/t495/email/163-monster-truck-suspensao-carros.png' });

    // Print 164: Vista panorâmica da Arena Monster Truck com arquibancadas, torcida, rampas, carros + corrida ativa
    await page.evaluate(() => {
      const mt = MBD.nov().get('monster530');
      mt.startRace(0);
      mt.crowdHype = 1.0;
      mt.update(0.016, 1.2);
      document.querySelectorAll('#toast,#toasts,.toast,#notifs,.notif,#notif,#msg,.msg').forEach(el => { el.style.display = 'none'; });
      mt._shotCam = { pos: [-710, 32, 346], look: [-772, 2, 266] };
    });
    await sleep(350);
    await page.screenshot({ path: '/workspace/t495/email/164-arena-monster-truck-15-corridas.png' });
    await page.evaluate(() => {
      const mt = MBD.nov().get('monster530');
      mt._shotCam = null;
      mt.exitRace(true);
    });
  }

  // 4. Iniciar corrida 0, validar 3 rivais IA + HUD sem sobreposição + saída livre + conclusão + G.fama529 + anti-tamper
  const raceRes = await page.evaluate(() => {
    const mt = MBD.nov().get('monster530');
    const famaBefore = mt.G.fama529 ? mt.G.fama529.stats.racesRecorded : 0;
    const cashBefore = MBD.state.money || 0;
    mt.startRace(0);
    const R = mt.race;
    const hud = document.getElementById('mt530Hud')?.getBoundingClientRect();
    const nBtn = document.getElementById('mt530NitroBtn')?.getBoundingClientRect();
    const exBtn = document.getElementById('mt530ExitVehBtn')?.getBoundingClientRect();
    const ov1 = hud && nBtn && !(hud.right < nBtn.left || hud.left > nBtn.right || hud.bottom < nBtn.top || hud.top > nBtn.bottom);
    const ov2 = nBtn && exBtn && !(nBtn.right < exBtn.left || nBtn.left > exBtn.right || nBtn.bottom < exBtn.top || nBtn.top > exBtn.bottom);
    const inBounds = hud && nBtn && exBtn && hud.left >= -2 && hud.right <= window.innerWidth + 2 && nBtn.right <= window.innerWidth + 2 && nBtn.bottom <= window.innerHeight + 2;

    const rivals = R ? R.rivals.length : 0;
    // Testar saída livre
    mt.exitRace(true);
    const exitedFree = !mt.race;

    // Reiniciar e completar corrida 0
    mt.startRace(0);
    const R2 = mt.race;
    const tr = mt.activeTruck;
    for (let step = 0; step < R2.totalCps; step++) {
      const cp = R2.cps[R2.cpIdx];
      tr.x = cp.x; tr.z = cp.z;
      mt.update(0.032, step * 0.1);
      if (!mt.race) break;
    }
    const famaAfter = mt.G.fama529 ? mt.G.fama529.stats.racesRecorded : 0;
    const cashAfter = MBD.state.money || 0;
    const prog = mt.getProgress();

    // Testar anti-tamper FNV-1a
    const rawSaved = localStorage.getItem('mbd-monster530-v1');
    const forged = JSON.parse(rawSaved);
    forged.results.mt15 = { medal: 'gold', bestPlace: 1, runs: 99 };
    localStorage.setItem('mbd-monster530-v1', JSON.stringify(forged));
    mt._loadState();
    const tamperBlocked = mt.stats.tamperDetected >= 1 && !mt.results.mt15;
    // Restaurar válido
    localStorage.setItem('mbd-monster530-v1', rawSaved);
    mt._loadState();
    const validRestored = !!(mt.results.mt01 && mt.results.mt01.runs >= 1);

    return {
      rivals,
      overlap: !!(ov1 || ov2),
      inBounds: !!inBounds,
      exitedFree,
      done: prog.done,
      famaDelta: famaAfter - famaBefore,
      cashDelta: cashAfter - cashBefore,
      tamperBlocked,
      validRestored,
    };
  });

  ok(raceRes.rivals === 3 && raceRes.exitedFree, TAG + ' ' + w + 'x' + h + ': 3 rivais IA Monster Truck + saída livre funcionando');
  ok(!raceRes.overlap && raceRes.inBounds, TAG + ' ' + w + 'x' + h + ': HUD + botões dentro da tela sem sobreposição');
  ok(raceRes.done >= 1 && raceRes.cashDelta > 0 && raceRes.famaDelta >= 1,
    TAG + ' ' + w + 'x' + h + ': conclusão com medalha + $ (+' + raceRes.cashDelta + ') + G.fama529 (+' + raceRes.famaDelta + ')');
  ok(raceRes.tamperBlocked && raceRes.validRestored, TAG + ' ' + w + 'x' + h + ': persistência FNV-1a anti-tamper validada');
  ok(errs.length === 0, TAG + ' ' + w + 'x' + h + ': zero erros console/pageerror' + (errs.length ? ' (' + errs[0] + ')' : ''));

  await b.close();
}

(async () => {
  const srv = await startServer();
  try {
    for (const [w, h] of VPS) await runViewport(w, h);
  } finally {
    srv.close();
  }
  console.log((fails.length ? 'FAIL' : 'PASS') + ' t530 ' + TAG + ' (' + fails.length + ' falhas)');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error('FAIL t530', e); process.exit(1); });
