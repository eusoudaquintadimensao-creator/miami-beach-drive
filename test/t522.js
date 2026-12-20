// t522: (1) botão "⚽ Sair" do futebol compacto no canto superior direito, sem cobrir a HUD;
// (2) pular de píer/ponte direto para a água, nadar até a Ilha dos Esportes e subir na margem;
// (3) lancha, lancha de luxo, iate e jet ski passando livres por baixo das pontes da baía (z=-450 e z=450),
//     da ponte da Ilha dos Esportes, das pontes das ilhas509 (z=47 e z=502) e do Píer dos Jets (z=110).
// uso: PORT=8816 node test/t522.js [W H tag]   (SHOTS=/workspace/t495/email salva 135 e 136 no Solara 1280x720)
const puppeteer = require('puppeteer-core');
const fs = require('fs'), path = require('path');
const PORT = process.env.PORT || 8816, KEY = process.env.KEYP || 'mbd', SHOTS = process.env.SHOTS || '';
const argW = +process.argv[2] || 0, argH = +process.argv[3] || 0, TAG = process.argv[4] || 'solara';
const VPS = argW && argH ? [[argW, argH]] : [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

async function launch(w, h) {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await b.newPage(); const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const touch = w < 900;
  await page.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 });
  await page.evaluate((K) => localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })), KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { MBD.home().data.intro = true; });
  await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("esportes") && MBD.nov().get("esportes").built && MBD.nov().get("ilhas509") && MBD.nov().get("jetpier")', { timeout: 240000 });
  await sleep(2000);
  return { b, page, errs };
}

// geometria do botão Sair + sobreposição com qualquer outro elemento visível da HUD
const exitGeom = (page) => page.evaluate(() => {
  const W = innerWidth, H = innerHeight;
  const vis = (e) => { if (!e) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.08) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const ex = document.getElementById('fut505Sair'); const er = ex.getBoundingClientRect();
  const hits = [];
  for (const e of document.querySelectorAll('body *')) {
    if (e === ex || ex.contains(e) || e.contains(ex)) continue;
    if (['CANVAS', 'SCRIPT', 'STYLE', 'LINK'].includes(e.tagName)) continue;
    if (!vis(e)) continue;
    const r = e.getBoundingClientRect();
    if (r.width > W * 0.6 && r.height > H * 0.6) continue; // camadas de tela cheia
    if (r.left < er.right && r.right > er.left && r.top < er.bottom && r.bottom > er.top) hits.push((e.id || e.className || e.tagName) + ':' + (e.textContent || '').trim().slice(0, 16));
  }
  return { txt: ex.textContent.trim(), visible: vis(ex), match: !!MBD.nov().get('esportes').match,
    r: [er.left, er.top, er.right, er.bottom].map(v => +v.toFixed(1)), w: +er.width.toFixed(1), h: +er.height.toFixed(1), W, H,
    rightGap: +(W - er.right).toFixed(1), topFrac: +(er.top / H).toFixed(3), hits };
});

(async () => {
  for (const [W, H] of VPS) {
    const VP = '[' + TAG + ' ' + W + 'x' + H + '] ';
    const { b, page, errs } = await launch(W, H);
    const ev = (fn, ...a) => page.evaluate(fn, ...a);

    // ---------- 1) Futebol: botão Sair compacto no canto superior direito ----------
    await ev(() => { if (MBD.state.inVehicle) MBD.leaveCar(true); MBD.setHour(11); MBD.teleport(522, -372, Math.PI); MBD.sim(30, 1 / 30); });
    await sleep(600);
    const playVis = await ev(() => !document.getElementById('fut505Play').hidden);
    ok(playVis, VP + 'botão "Jogar futebol" aparece perto do campo');
    await page.click('#fut505Play'); await sleep(900);
    let g = await exitGeom(page);
    ok(g.match && g.visible && g.txt === '⚽ Sair', VP + 'partida iniciada com botão "' + g.txt + '" visível ' + JSON.stringify({ match: g.match, visible: g.visible }));
    ok(g.rightGap >= 0 && g.rightGap <= 110 && g.r[0] > W * 0.7 && g.topFrac < 0.25 && g.w <= 90 && g.h <= 36,
      VP + 'Sair compacto no canto superior direito ' + JSON.stringify({ r: g.r, w: g.w, h: g.h, rightGap: g.rightGap, topFrac: g.topFrac }));
    ok(g.hits.length === 0, VP + 'Sair não sobrepõe nenhum elemento da HUD ' + JSON.stringify(g.hits));
    if (SHOTS && W === 1280 && H === 720 && TAG === 'solara') { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, '135-futebol-sair-topo-direito.png') }); }
    // jogabilidade continua: anda e chuta
    await page.keyboard.down('KeyW'); await ev(() => MBD.sim(20, 1 / 30)); await page.keyboard.up('KeyW');
    await page.click('#fut505Sair'); await sleep(400);
    const ex = await ev(() => ({ m: !!MBD.nov().get('esportes').match, hidden: document.getElementById('fut505Sair').hidden, kick: document.getElementById('fut505Kick').hidden }));
    ok(!ex.m && ex.hidden && ex.kick, VP + 'tocar em "⚽ Sair" encerra a partida e esconde o botão ' + JSON.stringify(ex));

    // ---------- 2) Pular de píer/ponte para a água e nadar até a ilha ----------
    const jumps = [
      ['píer da praia lado norte', 500, -298, Math.PI], ['píer da praia lado sul', 500, -300, 0], ['píer da praia ponta', 530, -299, Math.PI / 2],
      ['ponte da baía norte lado sul', -118, -450, 0], ['ponte da baía norte lado norte', -118, -450, Math.PI], ['ponte da baía sul lado sul', -118, 450, 0],
      ['ponte da Ilha dos Esportes', 430, -364, Math.PI], ['ponte ilhas509 z47', 420, 47, Math.PI], ['ponte ilhas509 z502', 420, 502, 0],
      ['píer da marina', -210, -80, Math.PI],
    ];
    for (const [name, x, z, h] of jumps) {
      const r = await ev(async ([x, z, h]) => { const m = await import('/src/world.js'); const G = window.__G, p = G.player;
        if (MBD.state.inVehicle) MBD.leaveCar(true);
        MBD.teleport(x, z, h); MBD.sim(15, 1 / 30);
        const deck = !!m.onPier(p.x, p.z) || m.onBridge(p.x, p.z);
        MBD.keys.add('ShiftLeft'); MBD.keys.add('KeyW');
        for (let i = 0; i < 7; i++) MBD.sim(3, 1 / 30);
        MBD.keys.add('Space'); MBD.sim(3, 1 / 30); MBD.keys.delete('Space');
        let wet = false, maxY = -99;
        for (let i = 0; i < 30; i++) { MBD.sim(3, 1 / 30); if (p.inWater) wet = true; }
        MBD.keys.delete('KeyW'); MBD.keys.delete('ShiftLeft');
        return { deck, wet, inWater: !!p.inWater, swim: !!p.swim, end: [+p.x.toFixed(1), +p.y.toFixed(2), +p.z.toFixed(1)] };
      }, [x, z, h]);
      ok(r.deck && r.wet && r.inWater, VP + 'pulo do ' + name + ' cai direto na água ' + JSON.stringify(r));
    }
    // sem pular, o guarda-corpo continua segurando quem anda (não cai sem querer)
    const noJump = await ev(async () => { const G = window.__G, p = G.player; MBD.teleport(500, -298, Math.PI); MBD.sim(15, 1 / 30);
      MBD.keys.add('KeyW'); MBD.sim(90, 1 / 30); MBD.keys.delete('KeyW'); return { z: +p.z.toFixed(2), inWater: !!p.inWater }; });
    ok(!noJump.inWater && noJump.z > -302.2, VP + 'andando sem pular, o guarda-corpo do píer segura o avatar ' + JSON.stringify(noJump));

    // nadar do píer até a ilha e subir pela margem norte; depois margens sul e oeste
    const swim = await ev(async () => { const G = window.__G, p = G.player; const out = {};
      MBD.teleport(500, -298, Math.PI); MBD.sim(15, 1 / 30); MBD.keys.add('ShiftLeft'); MBD.keys.add('KeyW');
      for (let i = 0; i < 7; i++) MBD.sim(3, 1 / 30); MBD.keys.add('Space'); MBD.sim(3, 1 / 30); MBD.keys.delete('Space');
      for (let i = 0; i < 30; i++) MBD.sim(3, 1 / 30); MBD.keys.delete('ShiftLeft');
      out.afterJump = [+p.x.toFixed(1), +p.z.toFixed(1), !!p.inWater];
      let swam = false; for (let i = 0; i < 60 && !(p.z < -317 && !p.inWater); i++) { MBD.sim(10, 1 / 30); if (p.swim) swam = true; }
      MBD.keys.delete('KeyW');
      out.north = { swam, end: [+p.x.toFixed(1), +p.y.toFixed(2), +p.z.toFixed(1)], onIsland: p.z < -316 && p.z > -408 && p.x > 486 && p.x < 552 && !p.inWater };
      for (const [k, sx, sz, sh] of [['south', 520, -414, 0], ['west', 480, -390, Math.PI / 2]]) {
        MBD.teleport(sx, sz, sh); MBD.sim(15, 1 / 30); const w0 = !!p.inWater; MBD.keys.add('KeyW');
        for (let i = 0; i < 30; i++) MBD.sim(10, 1 / 30); MBD.keys.delete('KeyW');
        out[k] = { startedInWater: w0, end: [+p.x.toFixed(1), +p.y.toFixed(2), +p.z.toFixed(1)], onIsland: p.x > 486 && p.x < 552 && p.z > -408 && p.z < -316 && !p.inWater };
      }
      return out; });
    ok(swim.afterJump[2] && swim.north.swam && swim.north.onIsland, VP + 'nada do píer até a Ilha dos Esportes e sobe na margem norte ' + JSON.stringify({ afterJump: swim.afterJump, north: swim.north }));
    ok(swim.south.onIsland && swim.west.onIsland, VP + 'sobe na ilha também pelas margens sul e oeste ' + JSON.stringify({ south: swim.south, west: swim.west }));

    // ---------- 3) Barcos por baixo das pontes ----------
    const bridges = [['ponte da baía norte z-450', -450, -500, -400, [-190, -142, -94, -46]], ['ponte da baía sul z450', 450, 400, 500, [-190, -142, -94, -46]],
      ['ponte da Ilha dos Esportes', -364, -410, -320, [444, 450, 456]], ['ponte ilhas509 z47', 47, 0, 95, [444, 450, 456]],
      ['ponte ilhas509 z502', 502, 455, 550, [444, 450, 456]], ['Píer dos Jets z110', 110, 65, 155, [444, 450, 456]]];
    const kinds = ['lancha', 'lanchaLux', 'iate', 'jetski'];
    const boatRes = [];
    for (const [bn, line, s0, s1, lanes] of bridges) for (const kn of kinds) for (const dir of [1, -1]) {
      const lane = lanes[(kinds.indexOf(kn) + (dir > 0 ? 0 : 1)) % lanes.length];
      const r = await ev(async ([line, s0, s1, kn, dir, lane]) => { const G = window.__G;
        const v = kn === 'lancha' ? G.vehicles.find(v => v.type === 'boat' && !v.spec.lux) : kn === 'lanchaLux' ? G.vehicles.find(v => v.spec && v.spec.lux === 'lux') : kn === 'iate' ? G.vehicles.find(v => v.spec && v.spec.lux === 'yacht') : G.vehicles.find(v => v.type === 'jetski');
        if (!v) return { err: 'sem ' + kn };
        if (G.player.vehicle && G.player.vehicle !== v) MBD.leaveCar(true);
        MBD.enterCar(v); MBD.sim(2, 1 / 30);
        v.place(lane, dir > 0 ? s0 : s1, dir > 0 ? 0 : Math.PI); v.vf = 8 * dir; v.vx = 0; v.vz = 8 * dir;
        MBD.keys.add('KeyW');
        let crossed = false, stuck = false, under = null;
        for (let i = 0; i < 1500; i++) { MBD.sim(1, 1 / 30);
          if (Math.abs(v.z - line) < 3 && under == null) under = +v.speed.toFixed(1);
          if (dir > 0 ? v.z > s1 - 4 : v.z < s0 + 4) { crossed = true; break; }
          if (i > 90 && Math.abs(v.speed) < 0.4) { stuck = true; break; } }
        MBD.keys.delete('KeyW');
        const out = { crossed, stuck, under, lane, end: [+v.x.toFixed(1), +v.z.toFixed(1)] };
        MBD.leaveCar(true); v.place(1500 + Math.random() * 40, 1500, 0);
        return out; }, [line, s0, s1, kn, dir, lane]);
      boatRes.push({ bn, kn, dir, r });
    }
    for (const bn of bridges.map(b => b[0])) { const rs = boatRes.filter(o => o.bn === bn); const bad = rs.filter(o => !(o.r.crossed && o.r.under > 3));
      ok(bad.length === 0, VP + bn + ': lancha, lancha de luxo, iate e jet ski atravessam por baixo nos dois sentidos (' + (rs.length - bad.length) + '/' + rs.length + ') ' + (bad.length ? JSON.stringify(bad) : rs.map(o => o.kn + (o.dir > 0 ? '+' : '-') + '@' + o.r.under).join(' '))); }

    // pilares continuam sólidos para barcos (não atravessam coluna)
    const pil = await ev(async () => { const m = await import('/src/world.js'); const out = []; for (const zz of [-450, 450]) for (let x = -250; x < 30; x += 24) for (const sd of [-1, 1]) { const p = { x, z: zz + sd * 7 }; out.push(!!m.collide(p, 0.6, true, m.WATER_Y + 0.3)); } return { n: out.length, solid: out.filter(Boolean).length }; });
    ok(pil.n > 0 && pil.solid === pil.n, VP + 'pilares das pontes da baía continuam sólidos para barcos ' + JSON.stringify(pil));

    if (SHOTS && W === 1280 && H === 720 && TAG === 'solara') {
      // print 136: barco passando por baixo da ponte da baía norte
      await ev(() => { const G = window.__G; const v = G.vehicles.find(v => v.spec && v.spec.lux === 'lux'); if (G.player.vehicle && G.player.vehicle !== v) MBD.leaveCar(true);
        MBD.enterCar(v); MBD.sim(2, 1 / 30); v.place(-142, -500, 0); v.vf = 10; v.vz = 10; MBD.keys.add('KeyW');
        for (let i = 0; i < 600 && v.z < -462; i++) MBD.sim(1, 1 / 30); MBD.keys.delete('KeyW');
        G.camYaw = Math.atan2(-118 - v.x, -450 - v.z) + 0.55; G.camPitch = 0.16; MBD.sim(2, 1 / 30); });
      await sleep(2500); await page.screenshot({ path: path.join(SHOTS, '136-pulo-agua-barco-ponte.png') });
      await ev(() => { const G = window.__G; MBD.keys.delete('KeyW'); if (G.player.vehicle) MBD.leaveCar(true); });
    }

    const novErrs = await ev(() => (MBD.nov && MBD.nov().errs) || []);
    ok(errs.length === 0 && novErrs.length === 0, VP + 'zero erros de console/página ' + JSON.stringify({ errs, novErrs }));
    await b.close();
  }
  console.log(fails.length ? 'FAIL (' + fails.length + ')' : 'PASS');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
