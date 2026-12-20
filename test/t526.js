// t526: teste completo das 10 Corridas Aéreas com 5 aviões na água, argolas no céu,
// 3 manobras radicais, opção Sem Fumaça e Turbo/Nitro (3 viewports + prints).
const fs = require('fs');
const path = require('path');
const http = require('http');
const puppeteer = require('puppeteer-core');

const ROOT = path.join(__dirname, '..');
const PORT = 8126;
const KEYP = 'mbd';
const STORE_KEY = KEYP + '-avioes526-v1';
const SHOTS = process.env.SHOTS || '';
const argW = +process.argv[2] || 0, argH = +process.argv[3] || 0, TAG = process.argv[4] || 'mbd';
const VPS = argW && argH ? [[argW, argH]] : [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

const srcPath = path.join(ROOT, 'src', 'avioes526.js');
const srcText = fs.readFileSync(srcPath, 'utf8');
ok(!/\.innerHTML\s*=/.test(srcText), 'segurança: zero innerHTML em src/avioes526.js');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(srcText), 'segurança: zero eval/Function em src/avioes526.js');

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
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("avioes526")', { timeout: 120000 });
  await sleep(600);

  // 1. Validar as 10 corridas únicas + app celular
  const meta = await page.evaluate(async () => {
    const mod = await import('/src/avioes526.js');
    const races = mod.AIR_RACES || [];
    const ids = new Set(races.map(r => r.id));
    const sigs = new Set(races.map(r => JSON.stringify(r.rings.slice(0, 4))));
    const minRings = Math.min(...races.map(r => r.rings.length));
    const durOk = races.every(r => r.targetSec >= 220 && r.targetSec <= 260);
    const av = MBD.nov().get('avioes526');
    av.openMenu();
    const rows = document.querySelectorAll('#av526Modal .av526Row').length;
    const hasSmokeToggle = !!document.getElementById('av526MenuSmokeBtn');
    const title = document.querySelector('#av526Modal .av526Title')?.textContent || '';
    av.closeMenu();
    // Checar app no celular
    if (av.G && av.G.ui && av.G.ui.openPhone) av.G.ui.openPhone();
    const phoneApp = !!document.querySelector('#phBody .apps [data-p="avioes526"]');
    if (av.G && av.G.ui && av.G.ui.closePhone) av.G.ui.closePhone();
    return { count: races.length, uniqueIds: ids.size, uniqueRoutes: sigs.size, minRings, durOk, rows, hasSmokeToggle, title, phoneApp };
  });
  ok(meta.count === 10 && meta.uniqueIds === 10 && meta.uniqueRoutes === 10, TAG + ' ' + w + 'x' + h + ': 10 corridas aéreas únicas (' + meta.count + '/' + meta.uniqueIds + '/' + meta.uniqueRoutes + ')');
  ok(meta.durOk && meta.minRings >= 18, TAG + ' ' + w + 'x' + h + ': duração ~4 min (220-260s) e argolas >= 18 (min=' + meta.minRings + ')');
  ok(meta.rows === 10 && meta.hasSmokeToggle && meta.phoneApp, TAG + ' ' + w + 'x' + h + ': app celular 10 Corridas Aéreas + toggle fumaça (rows=' + meta.rows + ', app=' + meta.phoneApp + ')');

  // 2. Largada na água com 5 aviões lado a lado + contagem 3-2-1-JÁ!
  const startInfo = await page.evaluate(() => {
    const av = MBD.nov().get('avioes526');
    av.startRace(0); // Circuito Praia do Sol
    const r = av.race;
    const xs = r.planes.map(p => Math.round(p.x));
    const zs = r.planes.map(p => Math.round(p.z));
    const ys = r.planes.map(p => p.y);
    const onWater = r.planes.every(p => p.onWaterStart && Math.abs(p.y - (-0.6)) < 0.3);
    const spread = Math.max(...xs) - Math.min(...xs) + Math.max(...zs) - Math.min(...zs);
    return { n: r.planes.length, state: r.state, onWater, spread, rings: r.rings.length };
  });
  ok(startInfo.n === 5 && startInfo.state === 'countdown' && startInfo.onWater && startInfo.spread >= 40,
    TAG + ' ' + w + 'x' + h + ': 5 aviões alinhados lado a lado na água em contagem (n=' + startInfo.n + ', onWater=' + startInfo.onWater + ', spread=' + startInfo.spread + ')');

  // Print 1: 5 aviões alinhados na água iniciando decolagem rumo às argolas
  if (SHOTS && w === 1280 && h === 720) {
    await sleep(1100);
    await page.evaluate(() => {
      const av = MBD.nov().get('avioes526');
      av.startRace(0);
      av.update(0.05, 0.05);
      av.drive(0.05, 0, 0, {});
    });
    await sleep(350);
    await page.screenshot({ path: path.join(SHOTS, '157-corrida-aviao-largada-agua-5.png') });
  }

  // Avança contagem regressiva e decolagem conjunta dos 5 aviões
  const takeoff = await page.evaluate(() => {
    const av = MBD.nov().get('avioes526');
    for (let i = 0; i < 160; i++) {
      av.update(0.05, i * 0.05);
      av.drive(0.05, 0, 1, {});
    }
    const r = av.race;
    const airborneAll = r.planes.every(p => p.everAirborne && p.y > 2);
    const minY = Math.min(...r.planes.map(p => p.y));
    return { state: r.state, airborneAll, minY: Math.round(minY * 10) / 10, arrowVis: !!(av.arrow3D && av.arrow3D.visible) };
  });
  ok(takeoff.state === 'racing' && takeoff.airborneAll && takeoff.arrowVis,
    TAG + ' ' + w + 'x' + h + ': decolagem conjunta dos 5 aviões da água + flecha 3D (airborneAll=' + takeoff.airborneAll + ', minY=' + takeoff.minY + ')');

  // 3. Passagem por argola no céu + Turbo + 3 Manobras + Sem Fumaça
  const flightTest = await page.evaluate(() => {
    const av = MBD.nov().get('avioes526');
    const r = av.race;
    const pl = r.player;

    // Força passagem pela próxima argola atual para testar som, avanço de índice e recarga de turbo
    pl.turbo = 50;
    const ringCur = r.rings[pl.ringIdx % r.rings.length];
    pl.x = ringCur.x; pl.y = ringCur.y; pl.z = ringCur.z;
    const beforeSounds = av._ringSoundsPlayed;
    const beforeIdx = pl.ringIdx;
    av.drive(0.05, 0, 0.5, {});
    const ringOk = pl.ringIdx === ((beforeIdx + 1) % r.rings.length) && av._ringSoundsPlayed > beforeSounds && pl.turbo >= 70;

    // Testa Turbo / Nitro (velocidade real + chama afterburner + consumo)
    pl.spd = 46;
    const spdBefore = pl.spd;
    const turboBefore = pl.turbo;
    av.activateTurbo(2.0);
    for (let i = 0; i < 30; i++) { av.update(0.05, 10 + i * 0.05); av.drive(0.05, 0, 1, {}); }
    const spdPeak = Math.round(pl.spd);
    const turboOk = pl.spd > spdBefore + 18 && pl.flameGroup.visible === true && pl.turbo < turboBefore && av._turboSoundsPlayed > 0;

    // Testa 3 manobras acrobáticas radicais (Barril, Looping, Radical)
    const m1 = av.triggerManeuver('roll');
    for (let i = 0; i < 30; i++) av.drive(0.05, 0, 0.5, {});
    const m2 = av.triggerManeuver('loop');
    for (let i = 0; i < 40; i++) av.drive(0.05, 0, 0.5, {});
    const m3 = av.triggerManeuver('radical');
    for (let i = 0; i < 40; i++) av.drive(0.05, 0, 0.5, {});
    const manOk = m1 && m2 && m3 && av._maneuverCounts.roll >= 1 && av._maneuverCounts.loop >= 1 && av._maneuverCounts.radical >= 1;

    // Testa opção Sem Fumaça (zera 100% da fumaça e persiste)
    av.setSmokeEnabled(true);
    for (let i = 0; i < 10; i++) { av.update(0.05, 20 + i * 0.05); av.drive(0.05, 0, 0.5, {}); }
    const hadSmoke = av.smokePuffs.length > 0;
    av.setSmokeEnabled(false);
    const clearedImmediate = av.smokePuffs.length === 0;
    for (let i = 0; i < 15; i++) { av.update(0.05, 22 + i * 0.05); av.drive(0.05, 0, 0.5, {}); }
    const staysZero = av.smokePuffs.length === 0;
    const smokeBtnTxt = document.getElementById('av526SmokeBtn')?.textContent || '';
    const relSmoke = av.reloadProgress();

    // Checa HUD sem sobreposição
    const hudR = document.getElementById('av526Hud').getBoundingClientRect();
    const ctrlR = document.getElementById('av526Ctrl').getBoundingClientRect();
    const hudInBounds = hudR.width > 0 && hudR.left >= 0 && hudR.right <= window.innerWidth + 1 && ctrlR.bottom <= window.innerHeight + 1;
    const noOverlap = hudR.bottom <= ctrlR.top + 1;

    return {
      ringOk, turboOk, spdBefore: Math.round(spdBefore), spdAfter: spdPeak,
      manOk, counts: av._maneuverCounts,
      smokeOk: hadSmoke && clearedImmediate && staysZero && relSmoke.smokeOn === false && /Sem Fumaça/i.test(smokeBtnTxt),
      hudInBounds, noOverlap
    };
  });
  ok(flightTest.ringOk, TAG + ' ' + w + 'x' + h + ': argola no céu dispara som, recarrega turbo e avança índice');
  ok(flightTest.turboOk, TAG + ' ' + w + 'x' + h + ': Turbo/Nitro aumenta velocidade (' + flightTest.spdBefore + '->' + flightTest.spdAfter + ' m/s), exibe chama e som');
  ok(flightTest.manOk, TAG + ' ' + w + 'x' + h + ': 3 manobras acrobáticas radicais OK (' + JSON.stringify(flightTest.counts) + ')');
  ok(flightTest.smokeOk, TAG + ' ' + w + 'x' + h + ': opção Sem Fumaça zera 100% e persiste no localStorage');
  ok(flightTest.hudInBounds && flightTest.noOverlap, TAG + ' ' + w + 'x' + h + ': HUD limpo sem sobreposição');

  // Print 2: Voo na Espiral da Mega Torre (582m) atravessando argola com Turbo ativo e modo Sem Fumaça visível
  if (SHOTS && w === 1280 && h === 720) {
    await page.evaluate(() => {
      document.querySelectorAll('.toast,.notif,[class*="508"]').forEach(el => { el.style.display = 'none'; });
      const b = document.getElementById('av526Banner'); if (b) b.hidden = true;
      const av = MBD.nov().get('avioes526');
      av.startRace(1); // Espiral da Mega Torre 582m
      av.race.state = 'racing';
      av.race.countdown = 0;
      const pl = av.race.player;
      const target = av.race.rings[5]; // Argola alta ao lado da Mega Torre
      pl.airborne = true;
      pl.everAirborne = true;
      pl.ringIdx = 5;
      pl.ringsPassed = 5;
      pl.x = target.x + 28;
      pl.y = target.y - 3;
      pl.z = target.z + 32;
      pl.h = Math.atan2(target.x - pl.x, target.z - pl.z);
      pl.spd = 86;
      pl.turbo = 88;
      av.activateTurbo(4.0);
      av._camSnap = true;
      av.update(0.03, 1);
      av.drive(0.03, 0, 1, {});
    });
    await sleep(350);
    await page.screenshot({ path: path.join(SHOTS, '158-corrida-aviao-argolas-turbo-manobra.png') });
  }

  // 4. Persistência + anti-adulteração FNV-1a + medalha nunca regride
  const sec = await page.evaluate((SK) => {
    const av = MBD.nov().get('avioes526');
    av._finishPlayerRace(1); // Ouro
    const afterGold = av.progress.medals[av.race.def.id];
    av._finishPlayerRace(3); // Bronze não pode rebaixar ouro
    const afterBronze = av.progress.medals[av.race.def.id];
    const relClean = av.reloadProgress();
    const raw = JSON.parse(localStorage.getItem(SK));
    raw.wins = 99999; // Adultera sem recalcular sig
    localStorage.setItem(SK, JSON.stringify(raw));
    const relTamper = av.reloadProgress();
    av.cancelRace();
    return {
      afterGold, afterBronze,
      cleanOk: !relClean.tampered && relClean.progress.medals[av.progress ? 'air02' : ''] !== 'bronze',
      tamperCaught: relTamper.tampered === true && relTamper.progress.wins === 0,
      novErrs: (MBD.nov().errs || []).slice()
    };
  }, STORE_KEY);
  ok(sec.afterGold === 'gold' && sec.afterBronze === 'gold', TAG + ' ' + w + 'x' + h + ': medalha salva e nunca regride (' + sec.afterGold + '->' + sec.afterBronze + ')');
  ok(sec.tamperCaught, TAG + ' ' + w + 'x' + h + ': anti-adulteração FNV-1a bloqueou edição manual do localStorage');
  ok(errs.length === 0 && sec.novErrs.length === 0, TAG + ' ' + w + 'x' + h + ': zero erros de console/página/novidades (errs=' + JSON.stringify(errs) + ', nov=' + JSON.stringify(sec.novErrs) + ')');

  await b.close();
}

(async () => {
  const srv = await startServer();
  try {
    for (const [w, h] of VPS) await runViewport(w, h);
  } finally { srv.close(); }
  if (fails.length) {
    console.error('\nFALHAS (' + fails.length + '):\n- ' + fails.join('\n- '));
    process.exit(1);
  }
  console.log('\nTUDO OK (' + TAG + ')!');
})();
