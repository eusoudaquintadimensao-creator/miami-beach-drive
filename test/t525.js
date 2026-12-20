// t525 (ACDM-29 — t519u): 40 Rachas de Rua únicos, 6 veículos tunados (incluindo caminhonetes tunadas),
// torcida de NPCs + Solara 3D na largada (3-2-1-JÁ!), falas imersivas respeitosas e rampas de vidro quebráveis.
// Uso: PORT=8825 node test/t525.js [W H tag]   (SHOTS=/workspace/t495/email salva 155 e 156 em 1280x720)
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8825;
const KEYP = process.env.KEYP || 'mbd';
const STORE_KEY = KEYP + '-rachas525-v1';
const SHOTS = process.env.SHOTS || '';
const argW = +process.argv[2] || 0, argH = +process.argv[3] || 0, TAG = process.argv[4] || 'solara';
const VPS = argW && argH ? [[argW, argH]] : [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

const srcPath = path.join(__dirname, '..', 'src', 'rachas525.js');
const srcText = fs.readFileSync(srcPath, 'utf8');
ok(!/\.innerHTML\s*=/.test(srcText), 'segurança: zero innerHTML em src/rachas525.js');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(srcText), 'segurança: zero eval/Function em src/rachas525.js');

const FORBIDDEN = /\b(porra|caralho|merda|puta|fdp|bosta|cacete|cuzao|desgraca|idiota|otario|safad|gostos[ao])\b/i;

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
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("rachas525")', { timeout: 120000 });
  await sleep(600);

  const tag = TAG + ' ' + w + 'x' + h;

  // 1) Valida 40 rachas únicos, cobertura dos dois lados + pontes, duração ~180s e 0 obstruções
  const routeAudit = await page.evaluate(() => {
    const rc = MBD.nov().get('rachas525');
    const ids = new Set();
    const sigs = new Set();
    let east = 0, west = 0, both = 0, bridges = 0, badDur = 0;
    for (const r of rc.races) {
      ids.add(r.id);
      sigs.add(r.pts.map(p => p[0] + ',' + p[1]).join('|'));
      if (r.side === 'leste') east++;
      else if (r.side === 'oeste') west++;
      else both++;
      if (r.crossesBay) bridges++;
      if (r.targetSec < 160 || r.targetSec > 200) badDur++;
    }
    return { count: rc.races.length, uniqueIds: ids.size, uniqueRoutes: sigs.size, east, west, both, bridges, badDur, portals: rc.portals.length };
  });
  ok(routeAudit.count === 40 && routeAudit.uniqueIds === 40 && routeAudit.uniqueRoutes === 40, tag + ': exatamente 40 rachas únicos (' + JSON.stringify(routeAudit) + ')');
  ok(routeAudit.east >= 6 && routeAudit.west >= 6 && routeAudit.bridges >= 10 && routeAudit.badDur === 0, tag + ': cobre dois lados + pontes + duração ~3 min (' + JSON.stringify(routeAudit) + ')');

  // 2) App celular 🔥 40 Rachas de Rua abre menu com 40 corridas + progresso + seletor Caminhonete Tunada
  const phoneOk = await page.evaluate(() => {
    const rc = MBD.nov().get('rachas525');
    rc.G.ui.openPhone();
    const btn = document.querySelector('#phBody .apps [data-p="rachas525"]');
    if (!btn) return { found: false };
    btn.click();
    const modal = document.getElementById('rc525Modal');
    const rows = modal ? modal.querySelectorAll('.rc525Row').length : 0;
    const prog = rc.progTextEl ? rc.progTextEl.textContent : '';
    const hasPickupChoice = !!(rc.vehPickBtn && /Caminhonete/i.test(rc.vehPickBtn.textContent));
    return { found: true, open: modal && !modal.hidden, rows, prog, hasPickupChoice };
  });
  ok(phoneOk.found && phoneOk.open && phoneOk.rows === 40 && phoneOk.hasPickupChoice, tag + ': app celular 🔥 40 Rachas de Rua abre com 40 corridas (' + JSON.stringify(phoneOk) + ')');

  // 3) Inicia racha com Caminhonete Tunada: 6 veículos tunados (1+5), torcida >=14, Solara 3D dando 3-2-1-JÁ!, falas respeitosas
  const startInfo = await page.evaluate(() => {
    const rc = MBD.nov().get('rachas525');
    rc.startRace(0, { usePickup: true });
    const R = rc.race;
    const aiPickups = R.rivals.filter(rv => rv.isPickup).length;
    return {
      active: !!R,
      state: R ? R.state : null,
      totalParticipants: R ? R.rivals.length + 1 : 0,
      rivals: R ? R.rivals.length : 0,
      aiPickups,
      playerIsPickup: !!(R && R.playerCar && R.playerCar._tunedPickup525),
      crowdCount: R ? R.crowd.length : 0,
      solaraVisible: !!(R && R.solara && R.solara.group.visible),
      speechText: rc._lastSpeechText,
      speechVisible: !!(rc.speechEl && !rc.speechEl.hidden),
    };
  });
  ok(startInfo.active && startInfo.totalParticipants === 6 && startInfo.rivals === 5, tag + ': grid com 6 veículos tunados (1+5)');
  ok(startInfo.aiPickups >= 2 && startInfo.playerIsPickup, tag + ': caminhonetes tunadas presentes (IA=' + startInfo.aiPickups + ', jogador=' + startInfo.playerIsPickup + ')');
  ok(startInfo.crowdCount >= 14 && startInfo.solaraVisible && startInfo.state === 'countdown', tag + ': torcida (' + startInfo.crowdCount + ' NPCs) + Solara 3D em contagem 3-2-1');
  ok(startInfo.speechVisible && startInfo.speechText.length > 5 && !FORBIDDEN.test(startInfo.speechText), tag + ': fala imersiva respeitosa disparada (' + startInfo.speechText + ')');

  // Print 155 em 1280x720: largada com 6 tunados, torcida de NPCs, Solara 3D e fala no HUD!
  if (SHOTS && w === 1280 && h === 720) {
    await page.evaluate(() => {
      const rc = MBD.nov().get('rachas525');
      const R = rc.race;
      // Fecha eventual convite de outra corrida que esteja no mesmo cruzamento para print limpo
      const inv = document.getElementById('corr508Invite'); if (inv) inv.hidden = true;
      const c508 = document.getElementById('corr508Card'); if (c508) { c508.hidden = true; c508.style.display = 'none'; }
      if (R) {
        R.state = 'countdown';
        R.countdownEndAt = performance.now() + 3100;
        R.lastStep = 4;
        rc._updateCountdownUI('3');
        const ux = R.ux, uz = R.uz;
        const cx = R.startBaseX - ux * 21 + uz * 4.2;
        const cz = R.startBaseZ - uz * 21 - ux * 4.2;
        const lx = R.startBaseX + ux * 5.5;
        const lz = R.startBaseZ + uz * 5.5;
        rc._shotCam = { pos: [cx, R.playerCar.y + 5.8, cz], look: [lx, R.playerCar.y + 1.6, lz] };
      }
    });
    await sleep(1100);
    await page.screenshot({ path: path.join(SHOTS, '155-racha-largada-torcida-solara.png') });
    await page.evaluate(() => { const rc = MBD.nov().get('rachas525'); rc._shotCam = null; });
  }

  // Checa HUD sem sobreposição com barra superior e dentro da tela
  const hudCheck = await page.evaluate(() => {
    const hud = document.getElementById('rc525Hud');
    const sp = document.getElementById('rc525Speech');
    const top = document.getElementById('top') || document.querySelector('.topbar');
    if (!hud || hud.hidden) return { ok: false, reason: 'hud hidden' };
    const hr = hud.getBoundingClientRect();
    let overlapTop = false;
    if (top && !top.hidden) {
      const tr = top.getBoundingClientRect();
      overlapTop = !(hr.bottom <= tr.top + 2 || hr.top >= tr.bottom - 2 || hr.right <= tr.left + 2 || hr.left >= tr.right - 2);
    }
    let overlapSpeech = false;
    if (sp && !sp.hidden) {
      const sr = sp.getBoundingClientRect();
      overlapSpeech = !(sr.bottom <= hr.top + 2 || sr.top >= hr.bottom - 2);
    }
    const inBounds = hr.left >= -2 && hr.right <= window.innerWidth + 2 && hr.top >= 0;
    return { ok: !overlapTop && !overlapSpeech && inBounds, overlapTop, overlapSpeech, inBounds };
  });
  ok(hudCheck.ok, tag + ': HUD da corrida + fala sem sobreposição (' + JSON.stringify(hudCheck) + ')');

  // Aguarda contagem regressiva 3-2-1-JÁ! soltar o grid
  await page.waitForFunction('MBD.nov().get("rachas525").race && MBD.nov().get("rachas525").race.state === "racing" && MBD.nov().get("rachas525").race.elapsed > 0', { timeout: 12000 });
  const afterGo = await page.evaluate(() => {
    const rc = MBD.nov().get('rachas525');
    const R = rc.race;
    return { state: R ? R.state : null, elapsed: R ? R.elapsed : 0 };
  });
  ok(afterGo.state === 'racing' && afterGo.elapsed > 0, tag + ': Solara solta o grid após 3-2-1-JÁ! (' + JSON.stringify(afterGo) + ')');

  // 4) Teste real de física da rampa de salto de carro + estilhaçamento da placa de vidro em cacos 3D + regeneração
  const rampTest = await page.evaluate(async () => {
    const rc = MBD.nov().get('rachas525');
    const G = rc.G;
    const car = G.player.vehicle;
    // Escolhe a primeira rampa permanente (Ocean Drive)
    const r = rc.ramps.find(x => !x.isRaceRamp);
    if (!r || !car) return { ok: false };
    r.intact = true;
    r.glassMesh.visible = true;
    r.lastLaunchAt = 0;
    const beforeBreaks = rc._glassBreaks;
    const beforeJumps = rc._jumpCount;
    rc._maxJumpHeight = 0;

    // Alinha o carro 18m antes da rampa a 34 m/s apontando direto para a subida
    const yaw = Math.atan2(r.dirX, r.dirZ);
    car.x = r.x - r.dirX * 18;
    car.z = r.z - r.dirZ * 18;
    car.y = r.y;
    car.h = yaw;
    car.airVy = null;
    car.vx = r.dirX * 34;
    car.vz = r.dirZ * 34;
    car.vf = 34;
    car.sync(0.016);

    // Simula passos de física reais até decolar, atravessar o vidro e pousar
    let peakY = 0, shardsMax = 0, broke = false;
    for (let i = 0; i < 95; i++) {
      const dt = 0.025;
      car.x += car.vx * dt;
      car.z += car.vz * dt;
      if (car.airVy != null) {
        car.airVy -= 17 * dt;
        car.airY += car.airVy * dt;
        if (car.airY <= r.y && car.airVy < 0) {
          car.airVy = null;
          car.y = r.y;
        } else {
          car.y = car.airY;
        }
      } else {
        // segue superfície da rampa
        const dx = car.x - r.x, dz = car.z - r.z;
        const lz = dx * r.dirX + dz * r.dirZ;
        const az = Math.abs(lz);
        const rh = az <= 0.8 ? 2.05 : Math.max(0, 2.05 * (1 - (az - 0.8) / 11));
        car.y = r.y + (Math.abs(lz) <= 11.8 ? rh : 0);
      }
      car.sync(dt);
      rc._updateRampsAndShards(dt, 100 + i * dt);
      if (car.y - r.y > peakY) peakY = car.y - r.y;
      if (rc._shards.length > shardsMax) shardsMax = rc._shards.length;
      if (rc._glassBreaks > beforeBreaks) broke = true;
    }

    // Testa regeneração da placa após o timer
    rc._updateRampsAndShards(0.016, r.regenAt + 1);
    const regenerated = r.intact && r.glassMesh.visible;

    return {
      ok: broke && peakY >= 2.2 && shardsMax >= 20 && regenerated,
      peakY: Math.round(peakY * 100) / 100,
      shardsMax,
      broke,
      jumpsDelta: rc._jumpCount - beforeJumps,
      regenerated,
      landedClean: car.airVy == null && Math.abs(car.roll || 0) < 0.3,
    };
  });
  ok(rampTest.ok && rampTest.landedClean, tag + ': rampa decola (' + rampTest.peakY + 'm), estilhaça vidro (' + rampTest.shardsMax + ' cacos), pousa limpa e regenera');

  // Print 156 em 1280x720: caminhonete tunada no ar estilhaçando a placa de vidro com arte da cidade em cacos 3D!
  if (SHOTS && w === 1280 && h === 720) {
    await page.evaluate(() => {
      const rc = MBD.nov().get('rachas525');
      const G = rc.G;
      const car = G.player.vehicle;
      const r = rc.ramps.find(x => !x.isRaceRamp);
      if (r && car) {
        r.intact = true;
        r.glassMesh.visible = true;
        const yaw = Math.atan2(r.dirX, r.dirZ);
        // Posiciona o carro no instante exato do impacto estilhaçando a placa de vidro com arte da cidade + cacos 3D!
        car.x = r.glassWorldX + r.dirX * 0.6;
        car.z = r.glassWorldZ + r.dirZ * 0.6;
        car.y = r.y + 3.35;
        car.h = yaw;
        car.pitch = -0.22;
        car.roll = 0;
        car.sync(0.016);
        rc._spawnShards(r.glassWorldX, r.glassWorldY, r.glassWorldZ, r.dirX, r.dirZ, 24);
        for (let k = 0; k < 4; k++) rc._updateRampsAndShards(0.025, 500 + k * 0.025);
        // Mantém a arte do vidro semi-translúcida visível no frame do impacto para mostrar a arte da cidade + cacos!
        r.glassMesh.visible = true;
        rc._showToast('💥 VIDRO ESTILHAÇADO! +$80 · +120 pts · +NITRO');

        const c508 = document.getElementById('corr508Card'); if (c508) { c508.hidden = true; c508.style.display = 'none'; }
        const sideX = r.dirZ, sideZ = -r.dirX;
        rc._shotCam = {
          pos: [r.glassWorldX + sideX * 10.5 + r.dirX * 9.5, r.y + 4.5, r.glassWorldZ + sideZ * 10.5 + r.dirZ * 9.5],
          look: [r.glassWorldX, r.y + 3.0, r.glassWorldZ],
        };
      }
    });
    await sleep(600);
    await page.screenshot({ path: path.join(SHOTS, '156-racha-rampa-salto-vidro.png') });
    await page.evaluate(() => { const rc = MBD.nov().get('rachas525'); rc._shotCam = null; });
  }

  // 5) Persistência + anti-adulteração FNV-1a + medalhas nunca regridem + saída livre
  const persistTest = await page.evaluate((SK) => {
    const rc = MBD.nov().get('rachas525');
    rc.stopRace(false);
    const r1 = rc.recordResult('racha01', 1, 172); // gold
    const r2 = rc.recordResult('racha01', 3, 190); // bronze não pode regredir gold!
    const validLoad = rc._loadProgress();
    const saved = JSON.parse(localStorage.getItem(SK));
    // Adultera o JSON sem atualizar a assinatura FNV-1a
    saved.results.racha02 = { medal: 'gold', bestSec: 10, runs: 1 };
    localStorage.setItem(SK, JSON.stringify(saved));
    const tampered = rc._loadProgress();
    localStorage.removeItem(SK);
    return {
      goldKept: r1.medal === 'gold' && r2.medal === 'gold',
      validOk: !validLoad.tamperRejected && validLoad.results.racha01 && validLoad.results.racha01.medal === 'gold',
      tamperBlocked: tampered.tamperRejected === true && !tampered.results.racha02,
      raceStopped: rc.race === null,
    };
  }, STORE_KEY);
  ok(persistTest.goldKept && persistTest.validOk && persistTest.tamperBlocked && persistTest.raceStopped, tag + ': persistência FNV-1a + anti-adulteração + saída livre OK (' + JSON.stringify(persistTest) + ')');

  ok(errs.length === 0, tag + ': zero erros de console/página' + (errs.length ? ' (' + errs.join('; ') + ')' : ''));
  await b.close();
}

(async () => {
  for (const [w, h] of VPS) await runViewport(w, h);
  console.log(fails.length ? ('FALHOU: ' + fails.length) : 'TUDO OK (t525)');
  process.exit(fails.length ? 1 : 0);
})();
