// t499: portas automáticas de vidro com neon nos trens (abrem perto, fecham depois, nunca prendem), passar pela porta nos
// dois sentidos, embarcar/descer nas estações e o botão "Sentar" perto do banco (sentar e levantar) — Linha Branca e Panorâmica;
// cidade: hologramas, turbina e verde instanciado carregados.
const puppeteer = require('puppeteer-core'); const fs = require('fs');
const PORT = process.env.PORT || 8811, KEY = process.env.KEYP || 'mbd', SHOTS = process.env.SHOTS || ''; const W = +process.argv[2] || 390, H = +process.argv[3] || 844, TAG = process.argv[4] || 'x';
const sleep = ms => new Promise(r => setTimeout(r, ms)); const fails = []; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
(async () => { const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await b.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message)); const touch = W < 900; await page.setViewport({ width: W, height: H, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 }); await page.evaluate((K) => localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })), KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 }); await page.evaluate(() => { MBD.home().data.intro = true; }); await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("metro")', { timeout: 180000 }); await sleep(800);
  const ev = (f, ...a) => page.evaluate(f, ...a);
  const shot = async (n) => { if (!SHOTS) return; for (let t = 0; t < 3; t++) { await ev(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); await sleep(500); fs.mkdirSync(SHOTS, { recursive: true }); const p = SHOTS + '/' + n + '-' + TAG + '.png'; await page.screenshot({ path: p }); if (fs.statSync(p).size > 50000) break; } };
  const frames = (ms) => sleep(ms);
  // ---- Linha Branca: embarque
  const b1 = await ev(async () => { const m = await import(new URL('src/metro.js', location.href)); const Mo = MBD.nov().get('metro'), G = window.__G, st = Mo.stations[0]; const k = st.ring || st.kiosk; MBD.teleport(k[0], k[1], 0); MBD.sim(1, 1 / 20); Mo.call(st.id); let g = 0; while (m.trainAt(G.t).at !== st.id && g++ < 300) MBD.sim(0.5, 1 / 10); if (!Mo.ride) Mo.board(st.id); return { ride: !!Mo.ride, at: m.trainAt(G.t).at === st.id }; });
  ok(b1.ride, 'Linha Branca: embarcou na estação');
  // porta do meio: fechada longe, abre perto, passa nos dois sentidos
  const d1 = await ev(async () => { const m = await import(new URL('src/metro.js', location.href)); const Mo = MBD.nov().get('metro'), G = window.__G, r = Mo.ride; r.lx = 6; r.lz = 0; for (let i = 0; i < 30; i++) MBD.sim(0.05, 1 / 20); const closed = Mo.midOpen;
    const tr = m.trainAt(G.t); G.camYaw = tr.h + Math.PI; let n = 0, xs = [r.lx]; while (r.lx > -6 && n++ < 400) { Mo.drive(1 / 20, 0, 1); Mo.update(1 / 20, G.t, G.camera); if (Math.abs(r.lx) < 0.5) xs.push(Mo.midOpen); } const minOpenAtDoor = Math.min(...xs.slice(1));
    const left = r.lx; G.camYaw = m.trainAt(G.t).h; n = 0; while (r.lx < 6 && n++ < 400) { Mo.drive(1 / 20, 0, 1); Mo.update(1 / 20, G.t, G.camera); } const back = r.lx; for (let i = 0; i < 40; i++) Mo.update(1 / 20, G.t, G.camera); return { closed, minOpenAtDoor, left, back, after: Mo.midOpen }; });
  ok(d1.closed < 0.05, 'Linha Branca: porta fechada com a personagem longe (' + d1.closed.toFixed(2) + ')');
  ok(d1.left < -5.5 && d1.back > 5.5, 'Linha Branca: passou pela porta nos dois sentidos (' + d1.left.toFixed(1) + ' → ' + d1.back.toFixed(1) + ')');
  ok(d1.minOpenAtDoor > 0.6, 'Linha Branca: porta aberta quando a personagem passa (' + d1.minOpenAtDoor.toFixed(2) + ')');
  ok(d1.after < 0.05, 'Linha Branca: porta fecha depois que passa');
  await ev(() => { const Mo = MBD.nov().get('metro'); Mo.ride.lx = 1.0; Mo.ride.lz = 0; }); await frames(2000); await shot('porta-metro-aberta');
  await ev(() => { const Mo = MBD.nov().get('metro'); Mo.ride.lx = 3.6; }); await frames(2000); await shot('porta-metro-fechada');
  // Sentar perto do banco (botão do cartão)
  const s0 = await ev(() => { const Mo = MBD.nov().get('metro'), r = Mo.ride; const i = Mo.seats.findIndex(s => !s.taken); const s = Mo.seats[i]; r.lx = s.x; r.lz = s.s * 0.55; return { i, near: Mo.nearSeat(r) }; });
  await frames(1500); const c1 = await ev(() => document.getElementById('metroCard').textContent);
  ok(/Sentar/.test(c1) && s0.near >= 0, 'Linha Branca: perto do banco aparece "Sentar" (' + c1.slice(-30) + ')'); await shot('sentar-metro-aviso');
  for (let t = 0; t < 3 && !(await ev(() => MBD.nov().get('metro').ride.sit != null)); t++) { await page.click('#metroCard button').catch(() => {}); await frames(1500); } for (let t = 0; t < 12 && !/Levantar/.test(await ev(() => document.getElementById('metroCard').textContent)); t++) await frames(500); const c2 = await ev(() => ({ sit: MBD.nov().get('metro').ride.sit, txt: document.getElementById('metroCard').textContent }));
  ok(c2.sit != null && /Levantar/.test(c2.txt), 'Linha Branca: clicar em Sentar senta a personagem ' + JSON.stringify(c2).slice(0, 120)); await shot('sentado-metro');
  for (let t = 0; t < 3 && (await ev(() => MBD.nov().get('metro').ride.sit != null)); t++) { await page.click('#metroCard button').catch(() => {}); await frames(900); } ok(await ev(() => MBD.nov().get('metro').ride.sit == null), 'Linha Branca: Levantar funciona');
  // descer na próxima estação
  const lv = await ev(async () => { const m = await import(new URL('src/metro.js', location.href)); const Mo = MBD.nov().get('metro'), G = window.__G; let g = 0; while (!(m.trainAt(G.t).at && m.trainAt(G.t).left > 3) && g++ < 600) MBD.sim(1, 1 / 10); Mo.ride.lx = 0; Mo.ride.lz = 0; Mo.act(); return { ride: !!Mo.ride, at: m.trainAt(G.t).at }; });
  ok(!lv.ride, 'Linha Branca: desceu na estação ' + lv.at);
  // ---- Panorâmica (só onde existe)
  const hasP = await ev(() => !!MBD.nov().get('panoramico'));
  if (hasP) {
    const p1 = await ev(async () => { const pm = await import(new URL('src/panoramico.js', location.href)); const Pn = MBD.nov().get('panoramico'), st = pm.PANO_GEOM.ST[1]; MBD.teleport(st.kx + 30, st.kz, 0); MBD.sim(0.5, 1 / 20); Pn.call(1); let g = 0, k = -1; while ((k = Pn.trainAtStation(1, 1)) < 0 && g++ < 300) MBD.sim(0.5, 1 / 10); Pn.board(1, k); return { ride: !!Pn.ride, k }; });
    ok(p1.ride, 'Panorâmica: embarcou');
    await frames(2500); // interior e portas montados
    const p2 = await ev(async () => { const Pn = MBD.nov().get('panoramico'), G = window.__G, r = Pn.ride, T = Pn.trains[r.k]; for (let i = 0; i < 10; i++) Pn.update(1 / 20, G.t, G.camera); const nd = (T.doors || []).length; const w = Pn.walkTest(1 / 20); const fwd = w && w.cars.length; for (let i = 0; i < 30; i++) Pn.update(1 / 20, G.t, G.camera);
      r.cy = Math.PI; r.set = G.camYaw; let n = 0, back = []; while (r.lz > -40 && n++ < 3000) { Pn.drive(1 / 20, 0, 1, {}); const c = Pn.carOf(r.lz); if (back[back.length - 1] !== c) back.push(c); } return { nd, fwd, back: back.length, end: r.lz }; });
    ok(p2.nd === 8, 'Panorâmica: 8 portas automáticas no trem (' + p2.nd + ')'); ok(p2.fwd === 5 && p2.back >= 5, 'Panorâmica: passou por todas as portas nos dois sentidos (' + p2.fwd + '/' + p2.back + ')');
    const p3 = await ev(() => { const Pn = MBD.nov().get('panoramico'), G = window.__G, r = Pn.ride, T = Pn.trains[r.k], d = T.doors[3]; r.lx = 0; r.lz = d.lz + 6; for (let i = 0; i < 40; i++) Pn.update(1 / 20, G.t, G.camera); const far = d.o; r.lz = d.lz + 0.8; for (let i = 0; i < 40; i++) Pn.update(1 / 20, G.t, G.camera); const near = d.o; return { far, near, lz: d.lz }; });
    ok(p3.far < 0.05 && p3.near > 0.9, 'Panorâmica: porta abre perto (' + p3.near.toFixed(2) + ') e fica fechada longe (' + p3.far.toFixed(2) + ')');
    await ev((lz) => { const Pn = MBD.nov().get('panoramico'), r = Pn.ride; r.lx = 0; r.lz = lz + 4.6; r.cy = Math.PI; }, p3.lz); await frames(1800); await shot('porta-panoramica-fechada');
    await ev((lz) => { const Pn = MBD.nov().get('panoramico'), r = Pn.ride; r.lz = lz + 0.5; }, p3.lz); await frames(2200); await shot('porta-panoramica-passando');
    // Sentar no banco
    const sb = await ev(async () => { const pm = await import(new URL('src/panoramico.js', location.href)); const Pn = MBD.nov().get('panoramico'), r = Pn.ride; const ci = Pn.carOf(r.lz); const B = (Pn.benches || {})[ci] || []; const b = B[0]; if (!b) return { none: true, ci }; const { W } = pm.PANO_GEOM; const off = r.lz - Pn.carOf(r.lz); r.lx = b.s * ((W || 3.8) / 2 - 1.0); r.lz = r.lz - (r.lz - (r.lz)) ; const CO = Pn.trains ? null : null; return { ci, b, nb: !!Pn.nearBench(r) }; });
    const sb2 = await ev(() => { const Pn = MBD.nov().get('panoramico'), r = Pn.ride; const ci = Pn.carOf(r.lz); for (let dz = -10; dz <= 10; dz += 0.5) { const z0 = r.lz; r.lz = z0 + dz; for (const s of [-1, 1]) { r.lx = s * 1.0; if (Pn.nearBench(r)) return { ok: true, lx: r.lx, lz: r.lz }; } r.lz = z0; } return { ok: false }; });
    ok(sb2.ok, 'Panorâmica: achou um banco por perto');
    const tk2 = await ev(async () => { const pm = await import(new URL('src/panoramico.js', location.href)); const Pn = MBD.nov().get('panoramico'), r = Pn.ride, CO = pm.PANO_GEOM.CAR_OFF; const sv = [r.lx, r.lz]; let tested = 0, bad = 0; for (const ci of Object.keys(Pn.benches || {})) for (const b of Pn.benches[ci]) if (b.taken) { const fk = { lx: b.s * 1.0, lz: CO[ci] + b.z, sit: null }; const nb = Pn.nearBench(fk); tested++; if (nb && nb.b === b) bad++; } return { tested, bad }; });
    ok(tk2.bad === 0, 'Panorâmica: banco ocupado por passageiro não oferece Sentar (' + tk2.tested + ' ocupados testados)');
    for (let t = 0; t < 16 && !/Sentar/.test(await ev(() => document.getElementById('panoCard').textContent)); t++) await frames(500); const pc = await ev(() => document.getElementById('panoCard').textContent); { const dbg = await ev(() => { const Pn = MBD.nov().get('panoramico'), r = Pn.ride; return { lx: +r.lx.toFixed(2), lz: +r.lz.toFixed(2), ci: Pn.carOf(r.lz), nb: !!Pn.nearBench(r), sit: !!r.sit }; }); ok(/Sentar/.test(pc), 'Panorâmica: perto do banco aparece "Sentar" ' + JSON.stringify(dbg) + ' card=' + pc.slice(0, 60)); } await shot('sentar-panoramica-aviso');
    for (let t = 0; t < 4 && !(await ev(() => !!MBD.nov().get('panoramico').ride.sit)); t++) { await page.click('#panoCard button[data-a="sit"]').catch(() => {}); await frames(2500); } for (let t = 0; t < 12 && !/Levantar/.test(await ev(() => document.getElementById('panoCard').textContent)); t++) await frames(500); const ps = await ev(() => ({ sit: !!MBD.nov().get('panoramico').ride.sit, txt: document.getElementById('panoCard').textContent }));
    ok(ps.sit && /Levantar/.test(ps.txt), 'Panorâmica: clicar em Sentar senta'); await shot('sentado-panoramica');
    for (let t = 0; t < 3 && (await ev(() => !!MBD.nov().get('panoramico').ride.sit)); t++) { await page.click('#panoCard button[data-a="stand"]').catch(() => {}); await frames(900); } ok(await ev(() => !MBD.nov().get('panoramico').ride.sit), 'Panorâmica: Levantar funciona');
    const pl = await ev(() => { const Pn = MBD.nov().get('panoramico'), from = Pn.ride.from; let g = 0; while ((Pn.stateOf(Pn.ride.k).at == null || Pn.stateOf(Pn.ride.k).at === from) && g++ < 60) { Pn.skipNext(); MBD.sim(2.5, 1 / 10); } const at = Pn.stateOf(Pn.ride.k).at; Pn.act(); return { ride: !!Pn.ride, at, from }; });
    ok(!pl.ride && pl.at != null && pl.at !== pl.from, 'Panorâmica: desceu em outra estação (' + pl.from + ' → ' + pl.at + ')');
  }
  // ---- cidade: hologramas, turbina, verde
  await page.waitForFunction('MBD.nov().get("cidade") && MBD.nov().get("cidade").built', { timeout: 60000 }).catch(() => {}); const ci = await ev(() => MBD.nov().get('cidade') && MBD.nov().get('cidade').info());
  ok(ci && ci.holos >= 4 && ci.turbine && ci.trees > 800, 'Cidade: ' + JSON.stringify(ci));
  const nerr = await ev(() => MBD.nov().errs); ok(!nerr.length && !errs.length, 'sem erros ' + JSON.stringify(nerr.concat(errs).slice(0, 3)));
  console.log(fails.length ? 'FAIL t499 ' + TAG + ' (' + fails.length + ')' : 'PASS t499 ' + TAG); await b.close(); process.exit(fails.length ? 1 : 0); })().catch(e => { console.log('ERR', e.message); process.exit(1); });
