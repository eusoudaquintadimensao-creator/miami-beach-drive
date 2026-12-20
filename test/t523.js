// t523 (ACDM-27 — t517u): Corridas de Jet Ski (8 pilotos), cones, argolas sonoras, flecha 3D,
// rampas aquáticas com placas de vidro da cidade quebráveis e 5 hidroaviões acrobáticos.
// Uso: PORT=8823 node test/t523.js [W H tag]   (SHOTS=/workspace/t495/email salva 151 e 152 em 1280x720)
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 8823;
const KEYP = process.env.KEYP || 'mbd';
const STORE_KEY = KEYP + '-agua523-v1';
const SHOTS = process.env.SHOTS || '';
const argW = +process.argv[2] || 0, argH = +process.argv[3] || 0, TAG = process.argv[4] || 'solara';
const VPS = argW && argH ? [[argW, argH]] : [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

const srcPath = path.join(__dirname, '..', 'src', 'agua523.js');
const srcText = fs.readFileSync(srcPath, 'utf8');
ok(!/\.innerHTML\s*=/.test(srcText), 'segurança: zero innerHTML em src/agua523.js');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(srcText), 'segurança: zero eval/Function em src/agua523.js');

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
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("agua523")', { timeout: 120000 });
  await sleep(600);

  const tag = TAG + ' ' + w + 'x' + h;

  // 1) App no celular + abertura do menu
  const phoneOk = await page.evaluate(() => {
    const ag = MBD.nov().get('agua523');
    ag.G.ui.openPhone();
    const btn = document.querySelector('#phBody .apps [data-p="agua523"]');
    if (!btn) return { found: false };
    btn.click();
    const modal = document.getElementById('ag523Modal');
    const rows = modal ? modal.querySelectorAll('.ag523Row').length : 0;
    return { found: true, open: modal && !modal.hidden, rows };
  });
  ok(phoneOk.found && phoneOk.open && phoneOk.rows >= 6, tag + ': app celular Corridas Jet Ski abre menu (' + JSON.stringify(phoneOk) + ')');

  // 2) Inicia corrida de Jet Ski com 8 jogadores (1 jogador + 7 rivais IA)
  const raceStart = await page.evaluate(() => {
    const ag = MBD.nov().get('agua523');
    ag.startRace(0);
    const R = ag.race;
    const leftCones = R.conePositions.filter(c => c.side === -1).length;
    const rightCones = R.conePositions.filter(c => c.side === 1).length;
    return {
      active: !!R,
      rivals: R ? R.rivals.length : 0,
      totalParticipants: R ? R.rivals.length + 1 : 0,
      leftCones,
      rightCones,
      rings: R ? R.rings.length : 0,
      ramps: ag.raceRamps.length,
      arrowVisible: !!(ag.arrow3D && ag.arrow3D.visible),
    };
  });
  ok(raceStart.active && raceStart.totalParticipants === 8 && raceStart.rivals === 7, tag + ': corrida Jet Ski com 8 participantes (1+7)');
  ok(raceStart.leftCones >= 20 && raceStart.rightCones >= 20, tag + ': cones aquáticos nas 2 bordas (' + raceStart.leftCones + '/' + raceStart.rightCones + ')');
  ok(raceStart.rings >= 10 && raceStart.arrowVisible, tag + ': argolas (' + raceStart.rings + ') + flecha 3D visível');

  // Checa HUD da corrida sem sobreposição e dentro da tela
  const hudOverlapRace = await page.evaluate(() => {
    const rHud = document.getElementById('ag523RaceHud');
    const topBar = document.getElementById('top') || document.querySelector('.topbar');
    if (!rHud || rHud.hidden) return { visible: false };
    const rr = rHud.getBoundingClientRect();
    let overlapTop = false;
    if (topBar && !topBar.hidden) {
      const tr = topBar.getBoundingClientRect();
      if (tr.width > 0 && tr.height > 0) {
        overlapTop = !(rr.right <= tr.left || rr.left >= tr.right || rr.bottom <= tr.top || rr.top >= tr.bottom);
      }
    }
    const inBounds = rr.left >= 0 && rr.right <= window.innerWidth + 1 && rr.top >= 0 && rr.bottom <= window.innerHeight + 1;
    return { visible: true, inBounds, overlapTop, top: Math.round(rr.top) };
  });
  ok(hudOverlapRace.visible && hudOverlapRace.inBounds && !hudOverlapRace.overlapTop, tag + ': HUD corrida sem sobreposição (' + JSON.stringify(hudOverlapRace) + ')');

  // 3) Passagem pela argola -> som + avanço de checkpoint + flecha apontando para próximo alvo
  await page.evaluate(() => {
    const ag = MBD.nov().get('agua523');
    ag.race.t = 0.5; ag.race.beep = 0;
    const rg = ag.race.rings[0];
    const v = ag.G.player.vehicle;
    v.x = rg.x; v.z = rg.z; v.h = rg.h; v.vf = 22; v.vx = Math.sin(v.h) * 22; v.vz = Math.cos(v.h) * 22;
    v.sync(0);
    ag.update(0.05, 1);
  });
  await sleep(150);
  const ringCheck = await page.evaluate(() => {
    const ag = MBD.nov().get('agua523');
    const R = ag.race;
    const v = ag.G.player.vehicle;
    const nextR = R.rings[R.nextRingIdx % R.rings.length];
    const expectedAng = Math.atan2(nextR.x - v.x, nextR.z - v.z);
    const angErr = Math.abs(Math.atan2(Math.sin(ag.arrowTargetAngle - expectedAng), Math.cos(ag.arrowTargetAngle - expectedAng)));
    return { ringsPassed: R.ringsPassed, nextRingIdx: R.nextRingIdx, ringSounds: ag._ringSoundsPlayed, angErr };
  });
  ok(ringCheck.ringsPassed >= 1 && ringCheck.nextRingIdx >= 1 && ringCheck.ringSounds >= 1, tag + ': passagem por argola dispara som e avança (' + JSON.stringify(ringCheck) + ')');
  ok(ringCheck.angErr < 0.25, tag + ': flecha 3D aponta corretamente para próxima argola (err=' + ringCheck.angErr.toFixed(3) + ')');

  // Print 151 (1280x720): corrida de jet ski com rivais, cones, argolas, flecha e rampa com placa de vidro da cidade
  if (SHOTS && w === 1280 && h === 720) {
    await page.evaluate(() => {
      const ag = MBD.nov().get('agua523');
      const R = ag.race;
      const ramp = ag.raceRamps[0];
      const v = ag.G.player.vehicle;
      const fx = Math.sin(ramp.h), fz = Math.cos(ramp.h);
      v.x = ramp.x - fx * 22; v.z = ramp.z - fz * 22; v.h = ramp.h; v.vf = 20; v.vx = fx * 20; v.vz = fz * 20; v.sync(0);
      R.rivals.forEach((rv, i) => {
        const p = R.track.at(ramp.s - 14 + (i % 4) * 6, (i % 2 === 0 ? -7 : 7));
        rv.s = ramp.s - 14 + (i % 4) * 6;
        rv.veh.place(p.x, p.z, p.h); rv.veh.sync(0);
      });
      if (ag.G.snapCam) ag.G.snapCam();
    });
    await sleep(300);
    await page.screenshot({ path: path.join(SHOTS, '151-corrida-jetski-rampa-vidro.png') });
  }

  // 4) Salto em rampa aquática + quebra de placa de vidro da cidade + regeneração
  const jumpAndGlass = await page.evaluate(() => {
    const ag = MBD.nov().get('agua523');
    const ramp = ag.raceRamps[0];
    ramp.cd = 0; ramp.broken = false; if (ramp.glassMesh) ramp.glassMesh.visible = true;
    const v = ag.G.player.vehicle;
    const fx = Math.sin(ramp.h), fz = Math.cos(ramp.h);
    v.x = ramp.x; v.z = ramp.z; v.h = ramp.h; v.vf = 26; v.vx = fx * 26; v.vz = fz * 26; v.jy = 0; v.jvy = 0;
    ag._updateRampList(ag.raceRamps, 0.05, v);
    // Simula trajetória aérea do salto
    let maxAir = 0;
    for (let i = 0; i < 12; i++) {
      v.jvy -= 17 * 0.05;
      v.jy = Math.max(0, v.jy + v.jvy * 0.05);
      v.y = -0.6 + v.jy;
      if (v.jy > maxAir) maxAir = v.jy;
    }
    // Atravessa a placa de vidro no ar
    v.x = ramp.gx; v.z = ramp.gz; v.y = ramp.gy; v.jy = Math.max(v.jy, 3.2);
    ag._updateRampList(ag.raceRamps, 0.05, v);
    const broken = ramp.broken;
    const shards = ag.shards.length;
    const glassSounds = ag._glassSoundsPlayed;
    // Testa regeneração automática
    ramp.regenT = 0.05;
    ag._updateRampList(ag.raceRamps, 0.1, null);
    const regenOk = !ramp.broken && ramp.glassMesh.visible;
    return { airH: maxAir, broken, shards, glassSounds, regenOk };
  });
  ok(jumpAndGlass.airH > 2.5, tag + ': salto na rampa aquática atingiu altura aérea (' + jumpAndGlass.airH.toFixed(2) + 'm)');
  ok(jumpAndGlass.broken && jumpAndGlass.shards > 0 && jumpAndGlass.glassSounds >= 1, tag + ': vidro da cidade quebrou com cacos 3D e som (' + JSON.stringify({ broken: jumpAndGlass.broken, shards: jumpAndGlass.shards, glassSounds: jumpAndGlass.glassSounds }) + ')');
  const regenOk = jumpAndGlass.regenOk;
  ok(regenOk, tag + ': placa de vidro regenerou automaticamente');

  await page.evaluate(() => MBD.nov().get('agua523').cancelRace(null));

  // 5) 5 Hidroaviões acrobáticos perto da praia: entrar, decolar, acrobacia e pouso na água
  const planesInit = await page.evaluate(() => {
    const ag = MBD.nov().get('agua523');
    return { count: ag.seaplanes.length, nearBeach: ag.seaplanes.every(s => s.x > 400 && s.x < 440) };
  });
  ok(planesInit.count === 5 && planesInit.nearBeach, tag + ': 5 hidroaviões acrobáticos posicionados perto da praia');

  if (SHOTS && w === 1280 && h === 720) {
    await page.evaluate(() => {
      const ag = MBD.nov().get('agua523');
      ag.enterSeaplane(4);
      const sp = ag.activePlane;
      sp.x = 432; sp.z = 328; sp.h = Math.PI - 0.12; sp.spd = 32; sp.airborne = true; sp.y = 7.2; sp.smokeOn = true;
      ag.triggerManeuver('roll');
      for (let i = 0; i < 10; i++) ag.drive(0.05, 0, 0.4, {});
    });
    await sleep(350);
    await page.screenshot({ path: path.join(SHOTS, '152-hidroavioes-praia-acrobacia.png') });
    await page.evaluate(() => MBD.nov().get('agua523').exitSeaplane());
  }

  const planeFlight = await page.evaluate(() => {
    const ag = MBD.nov().get('agua523');
    ag.enterSeaplane(0);
    const sp = ag.activePlane;
    ag._planeKeys.up = true;
    for (let i = 0; i < 40; i++) ag.drive(0.05, 0, 1, {});
    const tookOff = sp.airborne && sp.y > 2.5;
    ag._planeKeys.up = false;
    ag.triggerManeuver('roll');
    for (let i = 0; i < 30; i++) ag.drive(0.05, 0, 0.5, {});
    const didManeuver = ag._maneuversCount >= 1 && ag.smokePuffs.length > 0;
    sp.x = 460; sp.z = -150; sp.y = 1.0; sp.vy = -6; ag._planeKeys.down = true;
    for (let i = 0; i < 20; i++) ag.drive(0.05, 0, 0, {});
    ag._planeKeys.down = false;
    const landed = !sp.airborne && Math.abs(sp.y - (-0.6)) < 0.25;
    const pHud = document.getElementById('ag523PlaneHud');
    const pr = pHud ? pHud.getBoundingClientRect() : null;
    const hudIn = pr && pr.left >= 0 && pr.right <= window.innerWidth + 1;
    ag.exitSeaplane();
    return { tookOff, didManeuver, landed, hudIn, maneuvers: ag._maneuversCount };
  });
  ok(planeFlight.tookOff && planeFlight.didManeuver && planeFlight.landed, tag + ': hidroavião decolou, fez acrobacia e pousou na água (' + JSON.stringify(planeFlight) + ')');
  ok(planeFlight.hudIn, tag + ': HUD do hidroavião dentro da tela');

  // 6) Persistência + anti-adulteração no localStorage
  const storeCheck = await page.evaluate((sk) => {
    const ag = MBD.nov().get('agua523');
    const raw = localStorage.getItem(sk);
    const parsed = raw ? JSON.parse(raw) : null;
    const hasSig = !!(parsed && typeof parsed.sig === 'string' && parsed.sig.length === 8);
    const savedStats = parsed && parsed.glassBroken >= 1 && parsed.maneuvers >= 1;
    localStorage.setItem(sk, JSON.stringify({ v: 1, medals: { 'gp-oceano': 'gold' }, bestPlace: {}, wins: 999, glassBroken: 999, maneuvers: 999, sig: 'deadbeef' }));
    const reloaded = ag.reloadProgress();
    return { hasSig, savedStats, tamperedDetected: reloaded.tampered, winsReset: reloaded.progress.wins === 0 };
  }, STORE_KEY);
  ok(storeCheck.hasSig && storeCheck.savedStats && storeCheck.tamperedDetected && storeCheck.winsReset, tag + ': persistência + anti-adulteração OK (' + JSON.stringify(storeCheck) + ')');

  ok(errs.length === 0, tag + ': zero erros console/página' + (errs.length ? ' (' + errs.join('; ') + ')' : ''));
  await b.close();
}

(async () => {
  for (const [w, h] of VPS) await runViewport(w, h);
  console.log(fails.length ? ('FAILURES: ' + fails.length) : 'ALL PASS');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
