// t483: rampas de vidro, tunados na areia, pássaros, nitro 3/4, +lojas, Píer dos Jets (passar por baixo), metrô (viaduto alto, embarcar/andar/sentar/descer, jet ski por baixo), aviões.
// Uso: PORT=8783 node test/t483.js W H tag
const puppeteer = require('puppeteer-core'); const fs = require('fs');
const PORT = process.env.PORT || 8765, KEY = process.env.KEYP || 'mbd', BASE = (process.env.BASE || `http://localhost:${PORT}/`).replace(/\/?$/, '/');
const [,, W = 1280, H = 720, out = 'd'] = process.argv; const sleep = ms => new Promise(r => setTimeout(r, ms)); const SHOTS = process.env.SHOTS || '';
(async () => {
  const fail = []; const ck = (n, ok, info) => { console.log((ok ? 'ok   ' : 'FAIL ') + n + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 400) : '')); if (!ok) fail.push(n); };
  const mobile = Math.min(+W, +H) < 600;
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage(); await page.setViewport({ width: +W, height: +H, isMobile: mobile, hasTouch: mobile });
  const errs = []; page.on('console', m => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) errs.push(m.text()); }); page.on('pageerror', e => errs.push('PAGE: ' + e.message));
  await page.goto(BASE + '?q=' + (process.env.Q || 'medium'), { waitUntil: 'load', timeout: 180000 });
  await page.evaluate((K) => localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })), KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { MBD.home().data.intro = true; }); await page.click('#play'); await sleep(2000);
  const ev = (f, ...a) => page.evaluate(f, ...a);
  const shot = async (name, pre) => { if (!SHOTS) return; await ev(pre || (() => 0)); await sleep(400); await page.screenshot({ path: `${SHOTS}/${name}.jpg`, type: 'jpeg', quality: 82 }); };

  await page.waitForFunction('MBD.nov() && MBD.nov().loaded', { timeout: 120000 }); const { lazy, readyMs } = await ev(() => ({ lazy: performance.getEntriesByType('resource').filter(r => /src\/(rampas|metro|jetpier|avioes|encontros|panoramico)\.js/.test(r.name)).map(r => Math.round(r.startTime)), readyMs: window.__G.loadMs }));
  ck('módulos novos baixados só depois do JOGAR (import dinâmico)', lazy.length === 6 && lazy.every(t => t > readyMs), { lazy, readyMs });
  const nov = await ev(() => { const N = MBD.nov(); return N ? { parts: Object.keys(N.parts), errs: N.errs } : null; });
  ck('hub t483 com 5 partes e sem erros', nov && ['rampas', 'jetpier', 'metro', 'avioes'].every(k => nov.parts.includes(k)) && !nov.errs.length, nov);

  // 1) rampas + vidro + pulo
  const rp = await ev(async () => {
    const G = window.__G, R = MBD.nov().get('rampas'); MBD.teleport(352, 340, 0); MBD.sim(20, 1 / 30); const built = R.built; const r = R.ramps[0];
    const W2 = await import(new URL('src/world.js', location.href)); const apex = W2.groundY(r.x, r.z) - W2.baseGroundY(r.x, r.z), side = W2.groundY(r.x, r.z + 4) - W2.baseGroundY(r.x, r.z + 4);
    MBD.sim(5, 1 / 30); const photos = R.ramps.filter(q => q.photo).length;
    const v = R.cars[0]; MBD.enterCar(v); MBD.sim(2, 1 / 30); const inCar = G.player.vehicle === v;
    v.place(r.x, r.z - 22, 0); v.vf = 24; v.vx = 0; v.vz = 24; MBD.keys.add('KeyW'); let maxAir = 0, air = false, y0 = v.y, nan = false;
    for (let i = 0; i < 90; i++) { MBD.sim(1, 1 / 30); if (v.airVy != null) { air = true; maxAir = Math.max(maxAir, v.y - W2.baseGroundY(v.x, v.z)); } if (!isFinite(v.y) || !isFinite(v.x)) nan = true; }
    MBD.keys.delete('KeyW'); const broke = !r.up, shards = R.sh.count, jumps = R.jumps; let landed = false; for (let i = 0; i < 150 && !landed; i++) { MBD.sim(1, 1 / 30); landed = v.airVy == null; }
    return { built, apex: +apex.toFixed(2), side: +side.toFixed(2), photos, inCar, air, maxAir: +maxAir.toFixed(2), broke, shards, jumps, landed, nan, z: Math.round(v.z) };
  });
  ck('rampas: montadas perto, topo ~1,55 m e lado mais baixo (sobe dos dois lados)', rp.built && rp.apex > 1.4 && rp.apex < 1.7 && rp.side > 0.2 && rp.side < rp.apex, rp);
  ck('rampas: placas com FOTO da cidade (render do próprio jogo)', rp.photos === 3, { photos: rp.photos });
  ck('rampas: carro tunado entra, pula a rampa (no ar > 0,8 m) e pousa sem NaN', rp.inCar && rp.air && rp.maxAir > 0.8 && rp.landed && !rp.nan, rp);
  ck('rampas: vidro estoura em cacos ao passar', rp.broke && rp.shards > 0, rp);
  await shot(out + '-rampa', () => { const R = MBD.nov().get('rampas'); const r = R.ramps[1]; MBD.teleport(r.x - 9, r.z - 16, 0.5); MBD.sim(10, 1 / 30); });
  const back = await ev(() => { const R = MBD.nov().get('rampas'); MBD.leaveCar && MBD.leaveCar(); MBD.teleport(330, 200, 0); MBD.sim(25 * 30 / 10, 10 / 30); return R.ramps[0].up; });
  ck('rampas: placa volta depois (~20 s, jogador longe)', back, back);

  // 2) tunados na areia (pneus de areia) + nitro 3/4
  const tn = await ev(() => { const G = window.__G, R = MBD.nov().get('rampas'); const v = R.cars[2]; MBD.enterCar(v); MBD.sim(2, 1 / 30); v.place(376, 120, 0); v.vf = v.vx = v.vz = 0; MBD.keys.add('KeyW'); MBD.sim(90, 1 / 30); const sp = Math.abs(v.vf);
    const texts = R.cars.map(c => c.tune && c.tune.text); let lv = []; v.nitro = 1; MBD.nitro(true); MBD.sim(6, 1 / 30); lv.push(v.nL || 1); for (let k = 0; k < 3; k++) { MBD.nitro(false); MBD.sim(2, 1 / 30); MBD.nitro(true); MBD.sim(4, 1 / 30); lv.push(v.nL || 1); }
    const fl = v._flL || 0; MBD.nitro(false); MBD.keys.delete('KeyW'); MBD.sim(30, 1 / 30); const n0 = !v.n2; return { sp: +sp.toFixed(1), texts, sand: R.cars.every(c => c.sandTires), lv, fl, n0, label: document.getElementById('nitroL') && document.getElementById('nitroL').textContent }; });
  ck('tunados: 6 carros com adesivos próprios e pneus de areia', tn.texts.length === 6 && tn.texts.every(Boolean) && tn.sand, tn.texts);
  ck('tunados: anda na areia molhada perto do mar (> 8 m/s em 3 s)', tn.sp > 8, { sp: tn.sp });
  ck('nitro: toques sobem os níveis 1→2→3→4 (chama nível 4) e voltam ao soltar', tn.lv.join() === '1,2,3,4' && tn.fl === 4 && tn.n0, tn);

  // 3) pássaros na beira d'água fogem do carro
  const bd = await ev(() => { const G = window.__G, B = MBD.birds(); const f = B.flocks.find(q => q.x > 384); f.state = 'ground'; f.t = 99; const v = G.player.vehicle; v.place(f.x - 2, f.z - 45, 0); v.vf = v.vz = 22; v.vx = 0; MBD.keys.add('KeyW'); let st = null; for (let i = 0; i < 40 && f.state === 'ground'; i++) MBD.sim(1, 1 / 30); st = f.state; MBD.keys.delete('KeyW'); return { n: B.flocks.length, water: B.flocks.filter(q => q.x > 384).length, st, d: Math.round(Math.hypot(v.x - f.x, v.z - f.z)) }; });
  ck('pássaros: bandos na beira d\'água voam quando o carro vem (de mais longe se rápido)', bd.water >= 4 && bd.st === 'scatter' && bd.d > 14, bd);

  // 4) +4 lojas
  const sh = await ev(() => { const G = window.__G, E = G.estabs; MBD.leaveCar && MBD.leaveCar(); const ids = E.shops.map(s => s.id); const out = []; for (const id of ['padaria', 'livros', 'flores', 'pizza']) { const s = E.shops.find(q => q.id === id); MBD.teleport(E.doorOut(s).x, s.door, -Math.PI / 2); MBD.sim(5, 1 / 30); E.enter(s); MBD.sim(10, 1 / 30); out.push({ id, built: s.built, here: E.here && E.here.id, npcs: s.npcs ? s.npcs.length : 0, inst: s.own ? s.own.length : 0 }); E.exit(s); MBD.sim(3, 1 / 30); } return { n: ids.length, out }; });
  ck('lojas: 8 estabelecimentos; as 4 novas montam, dá para entrar e têm atendentes/clientes', sh.n >= 8 && sh.out.every(o => o.built && o.here === o.id && o.npcs >= 4), sh);
  await shot(out + '-loja', () => { const E = window.__G.estabs; const s = E.shops.find(q => q.id === 'livros'); E.enter(s); MBD.sim(10, 1 / 30); });

  // 5) Píer dos Jets: andar na passarela alta, 6 jets, passar por baixo
  const jp = await ev(async () => { const G = window.__G, J = MBD.nov().get('jetpier'); const W2 = await import(new URL('src/world.js', location.href)); G.estabs.here && G.estabs.exit(G.estabs.here); MBD.teleport(512, 110, Math.PI / 2); MBD.sim(20, 1 / 30); const card = !document.getElementById('jetPierCard').hidden;
    const top = W2.surfaceY(455, 110), ub = [W2.boatable(462, 103), W2.boatable(462, 117), W2.boatable(462, 110)], under = ub.every(Boolean), cols = new Set(J.jets.map(v => v.color)).size;
    const v = J.jets[1]; MBD.enterCar(v); MBD.sim(2, 1 / 30); const inJet = G.player.vehicle === v; v.place(462, 85, 0); MBD.keys.add('KeyW'); let minZ = v.z; MBD.sim(150, 1 / 30); MBD.keys.delete('KeyW'); return { card, top: +top.toFixed(2), under, ub, cols, inJet, z: Math.round(v.z), pass: J.passUnder, built: J.built }; });
  ck('píer dos jets: passarela alta andável (~4,6 m) e card de escolha no deque', jp.built && jp.top > 4.3 && jp.top < 4.9 && jp.card, jp);
  ck('píer dos jets: 6 jet skis de cores diferentes, dá para subir num', jp.cols === 6 && jp.inJet, jp);
  ck('píer dos jets: jet ski passa POR BAIXO da passarela', jp.under && jp.z > 125 && jp.pass >= 1, jp);
  await shot(out + '-pier', () => { const G = window.__G; const v = G.player.vehicle; v.place(462, 88, 0); MBD.sim(4, 1 / 30); });

  // 6) metrô
  const mt = await ev(async () => { const G = window.__G, Mo = MBD.nov().get('metro'); const m = await import(new URL('src/metro.js', location.href)); const W2 = await import(new URL('src/world.js', location.href));
    MBD.leaveCar && MBD.leaveCar(); MBD.teleport(m.METRO.kioskA[0], m.METRO.kioskA[1], 0); MBD.sim(5, 1 / 30); const built = Mo.built; const clear = m.METRO.yB - 1.7 - W2.WATER_Y;
    // espera o trem chegar na estação A
    let guard = 0; while (m.trainAt(G.t).at !== 'A' && guard++ < 4000) MBD.sim(3, 1 / 10); const card = !document.getElementById('metroCard').hidden; Mo.act(); const rode = !!Mo.ride;
    const lx0 = Mo.ride ? Mo.ride.lx : null; G.camYaw = m.trainAt(G.t).h; /* t494: andar para a frente do trem (a linha agora faz curvas) */ MBD.keys.add('KeyW'); MBD.sim(30, 1 / 30); MBD.keys.delete('KeyW'); const walked = Mo.ride ? Math.abs(Mo.ride.lx - lx0) : 0; const yIn = G.player.y;
    Mo.act(); const sat = Mo.ride && Mo.ride.sit != null; const npcs = Mo.npcs ? Mo.npcs.length : 0; const seats = Mo.seats ? Mo.seats.length : 0;
    let moved = false, x0 = G.player.x; guard = 0; while (m.trainAt(G.t).at !== 'B' && guard++ < 4000) { MBD.sim(3, 1 / 10); if (Math.abs(G.player.x - x0) > 50) moved = true; } const stillIn = !!Mo.ride;
    Mo.act(); Mo.ride && (Mo.ride.lx = 0, Mo.ride.lz = 1.2); Mo.act(); MBD.sim(5, 1 / 30); const off = !Mo.ride, dB = Math.hypot(G.player.x - m.METRO.kioskB[0], G.player.z - m.METRO.kioskB[1]);
    return { built, clear: +clear.toFixed(1), card, rode, walked: +walked.toFixed(1), yIn: +yIn.toFixed(1), sat, npcs, seats, moved, stillIn, off, dB: +dB.toFixed(1), trips: Mo.trips, times: m.METRO_TIMES }; });
  ck('metrô: viaduto alto (vão livre ≥ 18 m sobre a água)', mt.clear >= 18, { clear: mt.clear });
  ck('metrô: card no elevador e embarque quando o trem está na estação', mt.built && mt.card && mt.rode, mt);
  ck('metrô: dá para andar dentro do trem (no piso a ~21 m)', mt.walked > 2 && mt.yIn > 20, mt);
  ck('metrô: sentar perto da janela; trem com assentos e passageiros', mt.sat && mt.seats >= 40 && mt.npcs >= 8, mt);
  ck('metrô: viaja até o outro lado com o jogador dentro e desce na Estação Centro', mt.moved && mt.stillIn && mt.off && mt.dB < 6 && mt.trips === 1, mt);
  const mj = await ev(() => { const G = window.__G, Mo = MBD.nov().get('metro'); const J = MBD.nov().get('jetpier'); const v = J.jets[4]; v.place(-150, 192, 0); MBD.teleport(-150, 192, 0); MBD.enterCar(v); MBD.sim(2, 1 / 30); v.place(-150, 192, 0); MBD.keys.add('KeyW'); MBD.sim(120, 1 / 30); MBD.keys.delete('KeyW'); return { z: Math.round(v.z), pass: Mo.passUnder, boats: Mo.boats.length, inJet: G.player.vehicle === v }; });
  ck('metrô: jet ski passa por baixo do viaduto; lanchas circulando embaixo', mj.inJet && mj.z > 225 && mj.pass >= 1 && mj.boats === 2, mj);
  await shot(out + '-metro', () => { const G = window.__G; const Mo = MBD.nov().get('metro'); MBD.teleport(-120, 160, 0); MBD.sim(3, 1 / 30); });

  // 7) aviões
  const av = await ev(() => { MBD.sim(12 * 3, 1 / 3 * 1.1); const A = MBD.nov().get('avioes'); return { n: A.planes.length, ok: A.planes.every(p => isFinite(p.g.position.x) && p.g.position.y > 200) }; });
  ck('aviões: 2-3 aviões modernos voando alto', av.n >= 2 && av.ok, av);

  const st = await ev(() => ({ fs: MBD.frameStats(), nov: MBD.nov().errs }));
  ck('sem erros no console / no hub', !errs.length && !st.nov.length, { errs: errs.slice(0, 5), nov: st.nov });
  console.log('frame', JSON.stringify(st.fs));
  console.log(fail.length ? 'FAILED ' + fail.length + ': ' + fail.join(' | ') : 'ALL PASS'); await browser.close(); process.exit(fail.length ? 1 : 0);
})().catch(e => { console.log('FATAL', e.message); process.exit(2); });
