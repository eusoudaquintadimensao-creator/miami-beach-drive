// t500: botão "🚪 Sair" sempre visível dentro do metrô (Linha Branca e Panorâmica) e tecla Q: sair no meio da viagem (vai para a estação
// mais perto, ou para a próxima se faltar ≤ 15 s), sair parado na estação, sentado e em outras câmeras; termina em lugar válido e dá para embarcar de novo.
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
  const boardM = () => ev(async () => { const m = await import(new URL('src/metro.js', location.href)); const Mo = MBD.nov().get('metro'), G = window.__G, st = Mo.stations[0]; const k = st.ring || st.kiosk; MBD.teleport(k[0], k[1], 0); MBD.sim(1, 1 / 20); Mo.call(st.id); let g = 0; while (m.trainAt(G.t).at !== st.id && g++ < 300) MBD.sim(0.5, 1 / 10); if (!Mo.ride) Mo.board(st.id); return !!Mo.ride; });
  const validM = () => ev(async () => { const m = await import(new URL('src/metro.js', location.href)); const Mo = MBD.nov().get('metro'), p = window.__G.player; const near = Mo.stations.map(s => ({ s, d: Math.min(Math.hypot(p.x - s.kiosk[0], p.z - s.kiosk[1]), s.ring ? Math.hypot(p.x - s.ring[0], p.z - s.ring[1]) : 99) })).sort((a, b) => a.d - b.d)[0];
    return { ride: !!Mo.ride, name: near.s.name, d: +near.d.toFixed(1), walk: MBD.walkable(p.x, p.z), y: +p.y.toFixed(2), vy: p.vy || 0, nearKiosk: Mo.nearKiosk() }; });
  const btnState = (id) => ev((id) => { const b = document.getElementById(id); if (!b) return null; const r = b.getBoundingClientRect(); const hits = []; for (const el of document.querySelectorAll('#hud *, body > div, body > button')) { } return { hidden: b.hidden, txt: b.textContent, rect: [r.x | 0, r.y | 0, r.width | 0, r.height | 0], inView: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight }; }, id);
  // ---- Linha Branca
  ok(await boardM(), 'Linha Branca: embarcou');
  for (let t = 0; t < 20 && (await ev(() => document.getElementById('metroExitBtn').hidden)); t++) await sleep(500); let bs = await btnState('metroExitBtn'); ok(bs && !bs.hidden && /Sair/.test(bs.txt) && bs.inView, 'Linha Branca: botão Sair visível dentro do trem ' + JSON.stringify(bs)); await shot('sair-metro-dentro');
  // meio da viagem
  await ev(async () => { const m = await import(new URL('src/metro.js', location.href)); const G = window.__G; let g = 0; while (!(m.trainAt(G.t).at == null && m.trainAt(G.t).eta > 20) && g++ < 600) MBD.sim(1, 1 / 10); });
  await page.click('#metroExitBtn'); await sleep(2500);
  let v = await validM(); ok(!v.ride && v.d < 6 && v.walk && Math.abs(v.vy) < 0.5, 'Linha Branca: Sair no meio da viagem leva à estação mais perto (' + JSON.stringify(v) + ')'); await shot('sair-metro-plataforma');
  ok(await boardM(), 'Linha Branca: embarcou de novo depois de sair');
  // tecla Q, sentado, outra câmera
  const seated = await ev(() => { const Mo = MBD.nov().get('metro'), r = Mo.ride; const i = Mo.seats.findIndex(s => !s.taken); const s = Mo.seats[i]; r.lx = s.x; r.lz = s.s * 0.55; Mo.act(); Mo.cycleCam(); return r.sit != null; });
  ok(seated, 'Linha Branca: sentou e trocou de câmera');
  await ev(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyQ', bubbles: true }))); await sleep(2500);
  v = await validM(); ok(!v.ride && v.d < 6 && v.walk, 'Linha Branca: Q sai mesmo sentado e em outra câmera (' + JSON.stringify(v) + ')');
  ok(await boardM(), 'Linha Branca: embarcou para o teste da estação');
  await ev(async () => { const m = await import(new URL('src/metro.js', location.href)); const G = window.__G; let g = 0; while (!(m.trainAt(G.t).at && m.trainAt(G.t).left > 3) && g++ < 900) MBD.sim(1, 1 / 10); });
  await page.click('#metroExitBtn'); await sleep(1200);
  v = await validM(); ok(!v.ride && v.d < 6 && v.walk, 'Linha Branca: Sair parado na estação desce ali (' + JSON.stringify(v) + ')');
  for (let t = 0; t < 20 && !(await ev(() => document.getElementById('metroExitBtn').hidden)); t++) await sleep(500); bs = await btnState('metroExitBtn'); ok(bs && bs.hidden, 'Linha Branca: botão Sair some fora do trem');
  // ---- Panorâmica
  const hasP = await ev(() => !!MBD.nov().get('panoramico'));
  if (hasP) {
    const boardP = () => ev(async () => { const pm = await import(new URL('src/panoramico.js', location.href)); const Pn = MBD.nov().get('panoramico'), st = pm.PANO_GEOM.ST[1]; const B = MBD.nov().get('bordo'); if (B && B.plat) B.plat = null; MBD.teleport(st.kx + 30, st.kz, 0); MBD.sim(0.5, 1 / 20); Pn.call(1); let g = 0, k = -1; while ((k = Pn.trainAtStation(1, 1)) < 0 && g++ < 300) MBD.sim(0.5, 1 / 10); Pn.board(1, k); return !!Pn.ride; });
    const validP = () => ev(async () => { const pm = await import(new URL('src/panoramico.js', location.href)); const Pn = MBD.nov().get('panoramico'), B = MBD.nov().get('bordo'), p = window.__G.player; const near = pm.PANO_GEOM.ST.map(s => ({ s, d: Math.hypot(p.x - s.kx, p.z - s.kz) })).sort((a, b) => a.d - b.d)[0];
      return { ride: !!Pn.ride, name: near.s.name, d: +near.d.toFixed(1), plat: !!(B && B.plat), y: +p.y.toFixed(2), vy: p.vy || 0, walk: MBD.walkable(p.x, p.z) }; });
    ok(await boardP(), 'Panorâmica: embarcou'); await sleep(2500);
    bs = await btnState('panoExitBtn'); ok(bs && !bs.hidden && /Sair/.test(bs.txt) && bs.inView, 'Panorâmica: botão Sair visível ' + JSON.stringify(bs)); await shot('sair-panoramica-dentro');
    await ev(() => { const Pn = MBD.nov().get('panoramico'); let g = 0; while (!(Pn.stateOf(Pn.ride.k).at == null && Pn.stateOf(Pn.ride.k).eta > 20) && g++ < 900) MBD.sim(1, 1 / 10); });
    await page.click('#panoExitBtn'); await sleep(3000);
    let w = await validP(); ok(!w.ride && w.d < 26 && Math.abs(w.vy) < 0.5 && (w.plat || w.walk), 'Panorâmica: Sair no meio da viagem leva à plataforma da estação mais perto (' + JSON.stringify(w) + ')'); await shot('sair-panoramica-plataforma');
    ok(await boardP(), 'Panorâmica: embarcou de novo'); await sleep(1500);
    await ev(() => { const Pn = MBD.nov().get('panoramico'); Pn.cycleCam(); Pn.cycleCam(); });
    await ev(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyQ', bubbles: true }))); await sleep(3000);
    w = await validP(); ok(!w.ride && w.d < 26 && (w.plat || w.walk), 'Panorâmica: Q sai em outra câmera (' + JSON.stringify(w) + ')');
    ok(await boardP(), 'Panorâmica: embarcou para o teste da estação'); await sleep(1000);
    await ev(() => { const Pn = MBD.nov().get('panoramico'); let g = 0; while (Pn.stateOf(Pn.ride.k).at == null && g++ < 40) { Pn.skipNext(); MBD.sim(2.5, 1 / 10); } });
    await page.click('#panoExitBtn'); await sleep(1500);
    w = await validP(); ok(!w.ride && w.d < 26 && (w.plat || w.walk), 'Panorâmica: Sair parado na estação (' + JSON.stringify(w) + ')');
  }
  const nerr = await ev(() => MBD.nov().errs); ok(!nerr.length && !errs.length, 'sem erros ' + JSON.stringify(nerr.concat(errs).slice(0, 3)));
  console.log(fails.length ? 'FAIL t500 ' + TAG + ' (' + fails.length + ')' : 'PASS t500 ' + TAG); await b.close(); process.exit(fails.length ? 1 : 0); })().catch(e => { console.log('ERR', e.message); process.exit(1); });
