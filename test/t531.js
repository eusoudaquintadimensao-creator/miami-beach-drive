// t531: teste automatizado completo dos 30 Animais e Pássaros de Vidro Colecionáveis + Prêmios Exclusivos
// Valida segurança (zero innerHTML/eval/Function, FNV-1a anti-tamper), 30 posições livres no mapa,
// colisão real de carro estilhaçando vidro (30+ cacos) + som de vidro + som do animal WebAudio,
// app no celular sem overflow nos 3 viewports, GPS, 3 prêmios (10/20/30 + Solara Cristal GT / Nexus Prisma GT) e persistência.
const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const ROOT = path.resolve(__dirname, '..');
const IS_NEON = /jogo-cyberpunk/.test(ROOT);
const KEYP = IS_NEON ? 'nd' : 'mbd';
const STORE_KEY = KEYP + '-vidro531-v1';
const EXPECTED_CAR = IS_NEON ? 'Nexus Prisma GT' : 'Solara Cristal GT';
const PORT = IS_NEON ? 8932 : 8931;
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.bin': 'application/octet-stream',
};

const sleep = ms => new Promise(r => setTimeout(r, ms));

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

function staticSecurityChecks() {
  const src = fs.readFileSync(path.join(ROOT, 'src/vidro531.js'), 'utf8');
  const checks = [];
  checks.push(['zero_innerHTML', !/\.innerHTML\s*=/.test(src)]);
  checks.push(['zero_eval', !/\beval\s*\(/.test(src)]);
  checks.push(['zero_new_Function', !/new\s+Function\s*\(/.test(src)]);
  checks.push(['has_fnv1a', /function\s+fnv1a/.test(src)]);
  return checks;
}

async function runViewport(w, h, shotDir) {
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

  // 1. Testar rejeição de tamper FNV-1a antes de clicar Play
  await page.evaluate((K, SK) => {
    localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 }));
    localStorage.setItem(SK, JSON.stringify({ v: 1, collected: ['vaca', 'leao'], rewardsClaimed: [30], auraOn: true, trophy: true, sig: 'deadbeef' }));
  }, KEYP, STORE_KEY);

  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { if (MBD.home && MBD.home() && MBD.home().data) MBD.home().data.intro = true; });
  await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("vidro531")', { timeout: 120000 });
  await sleep(600);

  const checks = [];

  // 2. Validar FNV-1a tamper rejected + 30 esculturas únicas em pontos livres + marcadores no mapa
  const initInfo = await page.evaluate(() => {
    const v = MBD.nov().get('vidro531');
    const ui = v.G.ui;
    const prog = v.getProgress();
    const ids = new Set(v.items.map(it => it.def.id));
    const names = new Set(v.items.map(it => it.def.name));
    const coords = new Set(v.items.map(it => Math.round(it.x) + ',' + Math.round(it.z)));
    const allVisible = v.items.every(it => it.holder && it.fig && !it.collected);
    return {
      tamperRejected: prog.tamperRejected,
      collected: prog.collected,
      remaining: prog.remaining,
      total: v.items.length,
      uniqueIds: ids.size,
      uniqueNames: names.size,
      uniqueCoords: coords.size,
      allVisible,
      mapHooked: !!(ui && ui._vidro531MapHooked),
      phoneHooked: !!(ui && ui._vidro531PhoneHooked),
    };
  });
  checks.push(['tamper_rejected', initInfo.tamperRejected === true && initInfo.collected === 0]);
  checks.push(['30_unique_animals', initInfo.total === 30 && initInfo.uniqueIds === 30 && initInfo.uniqueNames === 30 && initInfo.uniqueCoords === 30]);
  checks.push(['all_30_visible', initInfo.allVisible === true]);
  checks.push(['map_and_phone_hooked', initInfo.mapHooked && initInfo.phoneHooked]);

  // 3. Colisão REAL de carro atravessando o primeiro animal de vidro (Vaca)
  const moneyBefore = await page.evaluate(() => MBD.state.money);
  await page.evaluate((isNeon) => {
    if (!isNeon && MBD.setHour) MBD.setHour(15.5);
    const v = MBD.nov().get('vidro531');
    const target = v.items[0];
    const vehs = MBD.vehicles();
    const car = vehs.find(x => !x.spec.boat && x.spec.max >= 40) || vehs[0];
    car.place(target.x, target.z - 8, 0);
    MBD.enterCar(car);
    car.vf = 24; car.vz = 24;
    car.x = target.x;
    car.z = target.z;
    v.update(0.016, 1.0);
  }, IS_NEON);
  await sleep(160);

  const breakInfo = await page.evaluate(() => {
    const v = MBD.nov().get('vidro531');
    const prog = v.getProgress();
    const toast = document.getElementById('vidro531Toast');
    return {
      collected: prog.collected,
      remaining: prog.remaining,
      shardsSpawned: v.stats.shardsSpawned,
      glassSounds: v.stats.glassSoundsPlayed,
      animalSounds: v.stats.animalSoundsPlayed,
      lastSound: v.stats.lastAnimalSound,
      toastVisible: !!(toast && !toast.hidden && toast.textContent.includes('1/30')),
      firstHidden: !v.items[0].holder.visible,
      moneyAfter: MBD.state.money,
    };
  });
  checks.push(['car_collision_breaks_glass', breakInfo.collected === 1 && breakInfo.remaining === 29 && breakInfo.firstHidden]);
  checks.push(['shards_30plus', breakInfo.shardsSpawned >= 30]);
  checks.push(['glass_and_animal_sound', breakInfo.glassSounds >= 1 && breakInfo.animalSounds >= 1 && breakInfo.lastSound === 'vaca']);
  checks.push(['reward_cash_250', breakInfo.moneyAfter >= moneyBefore + 250]);
  checks.push(['toast_shown', breakInfo.toastVisible]);

  // Captura print 165 no desktop Solara Bay enquanto os cacos de vidro estão voando e o toast aparece!
  if (shotDir && w === 1280 && !IS_NEON) {
    await page.screenshot({ path: path.join(shotDir, '165-animal-vidro-quebrando-carro.png') });
  }

  // 4. App no celular (💎 30 Animais de Vidro) sem overflow + GPS funcionando + Mapa grande abre sem erro
  const appInfo = await page.evaluate(() => {
    const v = MBD.nov().get('vidro531');
    const ui = v.G.ui;
    ui.openMap();
    ui.closeMap();
    ui.openPhone();
    const btn = document.querySelector('#phBody .apps [data-p="vidro531"]');
    const hasAppBtn = !!btn;
    if (btn) btn.click();
    const modal = document.getElementById('vidro531Modal');
    const card = modal && modal.querySelector('.v531Card');
    const rect = card ? card.getBoundingClientRect() : { width: 0, height: 0, right: 0, bottom: 0 };
    const noOverflow = card ? (card.scrollWidth <= card.clientWidth + 2 && rect.right <= window.innerWidth + 2) : false;
    const text = card ? card.textContent : '';
    const gpsBtn = card && card.querySelector('[data-act="gps-nearest"]');
    if (gpsBtn) gpsBtn.click();
    return {
      hasAppBtn,
      modalOpened: !!card,
      noOverflow,
      hasCounts: text.includes('1/30') && text.includes('Faltam: 29'),
      waypointSet: Array.isArray(ui.waypoint) && ui.waypoint.length === 2,
    };
  });
  checks.push(['phone_app_opens_no_overflow', appInfo.hasAppBtn && appInfo.modalOpened && appInfo.noOverflow && appInfo.hasCounts]);
  checks.push(['gps_nearest_works', appInfo.waypointSet]);

  // 5. Desbloqueio dos 3 prêmios exclusivos: 10/30 Buzina, 20/30 Aura Prismática, 30/30 Solara Cristal GT / Nexus Prisma GT
  const rewardInfo = await page.evaluate(() => {
    const v = MBD.nov().get('vidro531');
    for (let i = 1; i < 10; i++) v.collectItem(v.items[i]);
    const p10 = v.getProgress();
    const hornOk = v.triggerWildHorn();

    for (let i = 10; i < 20; i++) v.collectItem(v.items[i]);
    const p20 = v.getProgress();
    v.update(0.016, 2.0);
    const auraVisible = !!(v.auraGroup && v.auraGroup.visible);

    for (let i = 20; i < 30; i++) v.collectItem(v.items[i]);
    const p30 = v.getProgress();
    const car = v.spawnCrystalSupercar();
    const drivingCrystal = !!(car && car.isCrystalGT && v.G.player.vehicle === car);
    if (car) {
      car.vf = 38; car.vz = 38;
      v.update(0.05, 3.0);
    }
    return {
      hornUnlocked: p10.hornUnlocked && hornOk && v.stats.hornBlasts >= 1,
      auraUnlocked: p20.auraUnlocked && p20.auraOn && auraVisible,
      supercarUnlocked: p30.supercarUnlocked && p30.trophy && p30.collected === 30 && p30.remaining === 0,
      drivingCrystal,
      carName: car ? car.sigName : '',
    };
  });
  checks.push(['reward_10_wild_horn', rewardInfo.hornUnlocked]);
  checks.push(['reward_20_prismatic_aura', rewardInfo.auraUnlocked]);
  checks.push(['reward_30_crystal_supercar', rewardInfo.supercarUnlocked && rewardInfo.drivingCrystal && rewardInfo.carName === EXPECTED_CAR]);

  // Captura print 166 no desktop Solara Bay mostrando o app 30/30 com o prêmio Solara Cristal GT desbloqueado!
  if (shotDir && w === 1280 && !IS_NEON) {
    await page.evaluate(() => {
      const v = MBD.nov().get('vidro531');
      v.openMenu();
    });
    await sleep(250);
    await page.screenshot({ path: path.join(shotDir, '166-mapa-colecionaveis-premio-cristal.png') });
    await page.evaluate(() => MBD.nov().get('vidro531').closeMenu());
  }

  // 6. Persistência após reload completo
  await page.reload({ waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { if (MBD.home && MBD.home() && MBD.home().data) MBD.home().data.intro = true; });
  await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("vidro531")', { timeout: 120000 });
  await sleep(400);

  const persistInfo = await page.evaluate(() => {
    const v = MBD.nov().get('vidro531');
    const prog = v.getProgress();
    return { collected: prog.collected, remaining: prog.remaining, supercarUnlocked: prog.supercarUnlocked, tamperRejected: prog.tamperRejected };
  });
  checks.push(['persistence_after_reload', persistInfo.collected === 30 && persistInfo.remaining === 0 && persistInfo.supercarUnlocked && !persistInfo.tamperRejected]);
  checks.push(['zero_errors', errs.length === 0]);

  await b.close();
  return { viewport: w + 'x' + h, checks, errs };
}

(async () => {
  const shotDir = process.env.T531_SHOTS || '';
  const srv = await startServer();
  const sec = staticSecurityChecks();
  let passed = 0, total = 0;

  for (const [name, ok] of sec) {
    total++; if (ok) passed++;
    console.log((ok ? 'PASS' : 'FAIL'), '[security]', name);
  }

  for (const [w, h] of [[1280, 720], [390, 844], [844, 390]]) {
    const res = await runViewport(w, h, shotDir);
    for (const [name, ok] of res.checks) {
      total++; if (ok) passed++;
      console.log((ok ? 'PASS' : 'FAIL'), '[' + res.viewport + ']', name);
    }
    if (res.errs.length) console.error('ERRS [' + res.viewport + ']:', res.errs);
  }

  srv.close();
  console.log('SUMMARY:', passed + '/' + total, IS_NEON ? 'Neon Distrito' : 'Solara Bay');
  process.exit(passed === total ? 0 : 1);
})();
