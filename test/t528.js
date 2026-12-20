// t528: teste completo das 10 Corridas de Drift Únicas na Cidade (3 viewports + prints + anti-tamper).
const fs = require('fs');
const path = require('path');
const http = require('http');
const puppeteer = require('puppeteer-core');

const ROOT = path.join(__dirname, '..');
const PORT = 8128;
const KEYP = 'mbd';
const STORE_KEY = KEYP + '-drift528-v1';
const SHOTS = process.env.SHOTS || '';
const argW = +process.argv[2] || 0, argH = +process.argv[3] || 0, TAG = process.argv[4] || 'mbd';
const VPS = argW && argH ? [[argW, argH]] : [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

const srcPath = path.join(ROOT, 'src', 'drift528.js');
const srcText = fs.readFileSync(srcPath, 'utf8');
ok(!/\.innerHTML\s*=/.test(srcText), 'segurança: zero innerHTML em src/drift528.js');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(srcText), 'segurança: zero eval/Function em src/drift528.js');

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
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("drift528")', { timeout: 120000 });
  await sleep(600);

  // 1. Validar as 10 corridas únicas + app no celular + portais 3D
  const meta = await page.evaluate(async () => {
    const mod = await import('/src/drift528.js');
    const races = mod.DRIFT_RACES || [];
    const ids = new Set(races.map(r => r.id));
    const names = new Set(races.map(r => r.name));
    const starts = new Set(races.map(r => r.startX + ',' + r.startZ));
    const routes = new Set(races.map(r => JSON.stringify(r.pts)));
    const dr = MBD.nov().get('drift528');
    dr.openMenu();
    const rows = document.querySelectorAll('#dr528Modal .dr528Row').length;
    const title = document.querySelector('#dr528Modal .dr528Title')?.textContent || '';
    dr.closeMenu();
    if (dr.G && dr.G.ui && dr.G.ui.openPhone) dr.G.ui.openPhone();
    const phoneApp = !!document.querySelector('#phBody .apps [data-p="drift528"]');
    if (dr.G && dr.G.ui && dr.G.ui.closePhone) dr.G.ui.closePhone();
    return {
      count: races.length,
      uniqueIds: ids.size,
      uniqueNames: names.size,
      uniqueStarts: starts.size,
      uniqueRoutes: routes.size,
      portals: dr.portals.length,
      rows,
      title,
      phoneApp,
    };
  });
  ok(meta.count === 10 && meta.uniqueIds === 10 && meta.uniqueNames === 10, TAG + ' ' + w + 'x' + h + ': 10 corridas drift com IDs e nomes únicos');
  ok(meta.uniqueStarts === 10 && meta.uniqueRoutes === 10, TAG + ' ' + w + 'x' + h + ': 10 pontos de partida e traçados sem repetição');
  ok(meta.rows === 10 && meta.phoneApp && meta.portals >= 5, TAG + ' ' + w + 'x' + h + ': app celular (10 itens) + ' + meta.portals + ' portais 3D');

  // 2. Iniciar corrida 0, verificar rivais IA, zonas luminosas e ativação real de drift + HUD sem sobreposição
  const raceStart = await page.evaluate(() => {
    const dr = MBD.nov().get('drift528');
    dr.startRace(0);
    const R = dr.race;
    const hud = document.getElementById('dr528Hud')?.getBoundingClientRect();
    const btn = document.getElementById('dr528DriftBtn')?.getBoundingClientRect();
    const overlap = hud && btn && !(hud.right < btn.left || hud.left > btn.right || hud.bottom < btn.top || hud.top > btn.bottom);
    const inBounds = hud && btn && hud.left >= -2 && hud.right <= window.innerWidth + 2 && btn.right <= window.innerWidth + 2 && btn.bottom <= window.innerHeight + 2;
    return {
      active: !!R,
      rivals: R ? R.rivals.length : 0,
      clipZones: R ? R.clipZones.length : 0,
      hasArrow: !!(R && R.arrow3D),
      overlap: !!overlap,
      inBounds: !!inBounds,
    };
  });
  ok(raceStart.active && raceStart.rivals === 3 && raceStart.clipZones >= 8 && raceStart.hasArrow, TAG + ' ' + w + 'x' + h + ': corrida iniciada com 3 rivais IA, zonas clipping e seta 3D');
  ok(!raceStart.overlap && raceStart.inBounds, TAG + ' ' + w + 'x' + h + ': HUD drift + botão 💨 Drift dentro da tela e sem sobreposição');

  // 3. Executar drift real na zona de clipping + checkpoints + fumaça + marcas + som + multiplicador
  const driftRes = await page.evaluate(() => {
    const dr = MBD.nov().get('drift528');
    const R = dr.race;
    const car = dr.G.player.vehicle;
    const cp1 = R.cps[1];
    // Posiciona o carro entrando em alta velocidade na curva do clipping point 1 com drift ativo
    car.x = cp1.x - 1.5;
    car.z = cp1.z - 8;
    car.h = Math.atan2(0.55, 0.83);
    car.vx = 14;
    car.vz = 14;
    car.vf = 18;
    car.steer = 0.85;
    dr._driftBtnDown = true;
    for (let i = 0; i < 120; i++) {
      // Mantém velocidade e curva controlada para acumular combo e cruzar clipping/checkpoint
      car.vx = Math.sin(car.h + 0.45) * 19;
      car.vz = Math.cos(car.h + 0.45) * 19;
      car.vf = 17;
      car.driftAng = 0.45;
      dr.update(0.05, 10 + i * 0.05);
    }
    const peakMult = R.peakMult;
    const liveScore = Math.round(R.bankedScore + R.chainScore * R.multiplier);
    const slipDeg = R.slipDeg;
    const clipsHit = R.clipsHit;
    const cpsHit = R.checkpointsHit;
    dr._driftBtnDown = false;
    return {
      peakMult,
      liveScore,
      slipDeg,
      clipsHit,
      cpsHit,
      smoke: dr.stats.smokeSpawned,
      skids: dr.stats.skidsSpawned,
      screech: dr.stats.screechPlays,
    };
  });
  ok(driftRes.slipDeg >= 10 && driftRes.liveScore > 500 && driftRes.peakMult >= 2, TAG + ' ' + w + 'x' + h + ': drift real (ângulo ' + Math.round(driftRes.slipDeg) + '°, ' + driftRes.liveScore + ' pts, combo ' + driftRes.peakMult + 'x)');
  ok(driftRes.clipsHit >= 1 && driftRes.cpsHit >= 1, TAG + ' ' + w + 'x' + h + ': passagem por zona de clipping (' + driftRes.clipsHit + ') e checkpoint (' + driftRes.cpsHit + ')');
  ok(driftRes.smoke > 0 && driftRes.skids > 0 && driftRes.screech > 0, TAG + ' ' + w + 'x' + h + ': fumaça (' + driftRes.smoke + '), marcas (' + driftRes.skids + ') e som WebAudio (' + driftRes.screech + ')');

  // Prints limpos no desktop 1280x720 quando SHOTS estiver definido
  if (SHOTS && w === 1280 && h === 720) {
    await page.evaluate(() => {
      const dr = MBD.nov().get('drift528');
      const R = dr.race;
      const car = dr.G.player.vehicle;
      const cp1 = R.cps[1];
      car.x = cp1.x - 1.2; car.z = cp1.z - 1.2;
      car.h = Math.PI * 0.28;
      car.vx = 17; car.vz = 6; car.vf = 17;
      car.driftAng = 0.52;
      car.sync(0.016);
      dr.G.player.x = car.x; dr.G.player.z = car.z; dr.G.player.y = car.y; dr.G.player.h = car.h;
      if (R.rivals[0]) {
        R.rivals[0].veh.x = cp1.x + 5.2; R.rivals[0].veh.z = cp1.z - 5.5;
        R.rivals[0].veh.h = Math.PI * 0.38;
        R.rivals[0].veh.sync(0.016);
      }
      dr._driftBtnDown = true;
      R.slipDeg = 31;
      R.inClipZone = true;
      R.driftingNow = true;
      for (let i = 0; i < 24; i++) {
        dr._spawnSmoke(car.x - 1.8 + (Math.random() - 0.5) * 2.2, car.y + 0.1, car.z - 1.8 + (Math.random() - 0.5) * 2.2, 0.95, true);
        dr._spawnSkid(car.x - 1.6 - i * 0.35, car.y, car.z - 1.6 - i * 0.25, car.h, 0.9, 5);
      }
      dr._refreshRaceHud();
      // Fecha eventuais convites antigos na tela para print limpo
      document.querySelectorAll('button').forEach(b => { if (b.textContent === '✕' && b.closest('#rc508Card, .rc508Card, [id*="race"], [id*="corr"]')) b.click(); });
      if (MBD.nov().get('corridas') && MBD.nov().get('corridas').card) MBD.nov().get('corridas').card.style.display = 'none';
      dr._shotCam = {
        pos: [car.x - 1.0, car.y + 4.9, car.z - 14.5],
        look: [car.x - 0.5, car.y + 0.9, car.z - 0.5],
      };
    });
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
    await page.screenshot({ path: path.join(SHOTS, '159-corrida-drift-curva-fumaca.png') });
    await page.evaluate(() => {
      const dr = MBD.nov().get('drift528');
      dr._driftBtnDown = false;
      dr._shotCam = null;
      dr.openMenu();
    });
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    await page.screenshot({ path: path.join(SHOTS, '160-corrida-drift-menu-10-pistas.png') });
    await page.evaluate(() => MBD.nov().get('drift528').closeMenu());
  }

  // 4. Conclusão com medalha + prêmio $ + persistência anti-tamper + não regressão + saída livre
  const finRes = await page.evaluate((SK) => {
    const dr = MBD.nov().get('drift528');
    const R = dr.race;
    const m0 = (MBD.state && MBD.state.money) || 0;
    R.bankedScore = R.def.targets.gold + 500;
    R.chainScore = 0;
    dr._finishRace();
    const m1 = (MBD.state && MBD.state.money) || 0;
    const recGold = dr.progress.results[R.def.id];
    // Tenta registrar pontuação menor (bronze) e confirma que medalha Ouro não regride
    dr.recordResult(R.def.id, R.def.targets.bronze + 50, R.def);
    const recAfter = dr.progress.results[R.def.id];
    const savedRaw = localStorage.getItem(SK);
    // Adultera localStorage e valida rejeição FNV-1a
    const fake = JSON.parse(savedRaw);
    fake.results[R.def.id].bestScore = 9999999;
    localStorage.setItem(SK, JSON.stringify(fake));
    const tampered = dr._loadProgress();
    // Restaura válido
    localStorage.setItem(SK, savedRaw);
    // Testa saída livre
    dr.exitRace(false);
    const exitedClean = dr.race === null && document.getElementById('dr528Hud').hidden === true;
    return {
      moneyUp: m1 > m0,
      medal: recGold && recGold.medal,
      noRegress: recAfter && recAfter.medal === 'gold',
      tamperRejected: !!tampered.tamperRejected,
      exitedClean,
    };
  }, STORE_KEY);

  ok(finRes.moneyUp && finRes.medal === 'gold' && finRes.noRegress, TAG + ' ' + w + 'x' + h + ': medalha Ouro + prêmio $ + sem regressão');
  ok(finRes.tamperRejected && finRes.exitedClean, TAG + ' ' + w + 'x' + h + ': anti-adulteração FNV-1a + saída livre da pista');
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
  console.log('SUMMARY ' + TAG + ': ' + (fails.length ? 'FAIL (' + fails.length + ')' : 'ALL OK'));
  if (fails.length) process.exit(1);
})();
