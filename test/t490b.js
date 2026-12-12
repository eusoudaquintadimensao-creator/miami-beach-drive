// t490b: Linha Panorâmica — plataforma andável, figurantes embarcam/descem, moedas e 5 missões a bordo
const puppeteer = require('puppeteer-core');
const PORT = process.env.PORT || 8795, KEY = process.env.KEYP || 'mbd', BASE = 'http://localhost:' + PORT + '/';
const [,, W = 1280, H = 720, out = 'd'] = process.argv; const sleep = ms => new Promise(r => setTimeout(r, ms)); const SHOTS = process.env.SHOTS || '';
(async () => {
  const fail = []; const ck = (n, ok, info) => { console.log((ok ? 'ok   ' : 'FAIL ') + n + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 300) : '')); if (!ok) fail.push(n); };
  const mobile = Math.min(+W, +H) < 600;
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage(); await page.setViewport({ width: +W, height: +H, isMobile: mobile, hasTouch: mobile });
  const errs = []; page.on('console', m => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) errs.push(m.text()); }); page.on('pageerror', e => errs.push('PAGE: ' + e.message));
  await page.goto(BASE + '?q=' + (process.env.Q || 'medium'), { waitUntil: 'load', timeout: 180000 });
  await page.evaluate((K) => { localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.removeItem('mbd-moedas-v1'); }, KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { MBD.home().data.intro = true; }); await page.click('#play'); await sleep(1500);
  const ev = (f, ...a) => page.evaluate(f, ...a);
  const shot = async (name) => { if (!SHOTS) return; await sleep(700); await page.screenshot({ path: SHOTS + '/' + name + '.jpg', type: 'jpeg', quality: 82 }); };
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("bordo") && MBD.nov().get("panoramico")', { timeout: 120000 });
  const pl = await ev(async () => { const G = window.__G, Pn = MBD.nov().get('panoramico'), B = MBD.nov().get('bordo'); const m = await import(new URL('src/panoramico.js', location.href)); const ST = m.PANO_GEOM.ST; const i = ST.findIndex(s => /Orla/.test(s.name)); const st = ST[i];
    MBD.teleport(st.kx + 2, st.kz, 0); MBD.sim(1, 1 / 20); const ok = Pn.act(); MBD.sim(0.3, 1 / 20); const plat = !!B.plat; const y = G.player.y; const S = B.plat && B.plat.S; B.plat.al = 6; B.plat.ax = 0; MBD.sim(0.2, 1 / 20); return { i, ok, plat, y: +y.toFixed(1), floor: m.PANO_GEOM.FLOOR, errs: MBD.nov().errs, side: S && S.side }; });
  ck('elevador leva para a plataforma andável (no alto, ~30 m)', pl.ok && pl.plat && Math.abs(pl.y - pl.floor) < 0.2 && !pl.errs.length, pl);
  await shot(out + '-plataforma');
  const nb = await ev(async () => { const Pn = MBD.nov().get('panoramico'), B = MBD.nov().get('bordo'); let g = 0; const st = B.plat.S.st, cam = { position: { x: st.px, y: 30, z: st.pz } }; const tick = (n) => { for (let k = 0; k < n; k++) { MBD.sim(0.05, 1 / 20); B.updNpcs(0.05, 0, cam); } }; while (Pn.trainAtStation(B.plat.i, 0.5) < 0 && g++ < 400) tick(5); const at = Pn.trainAtStation(B.plat.i, 0.5) >= 0; tick(60); return { at, board: B.stats.boardNpc, off: B.stats.offNpc }; });
  ck('trem para; figurantes embarcam e descem na plataforma', nb.at && nb.board >= 2 && nb.off >= 1, nb);
  await shot(out + '-embarque');
  const bd = await ev(() => { const Pn = MBD.nov().get('panoramico'), B = MBD.nov().get('bordo'); const side = B.plat.S.side; B.plat.ax = -side * 1.2; for (let i = 0; i < 10 && !Pn.ride; i++) { B.drive(0.1, 0, 0); B.plat.ax = -side * 1.45; B.drive(0.1, side > 0 ? 1 : -1, 0); B.platAct && B.plat && B.platAct(); MBD.sim(0.05, 1 / 20); } MBD.sim(0.3, 1 / 20); return { ride: !!Pn.ride, lz: Pn.ride && +Pn.ride.lz.toFixed(1), mis: B.mis && B.stepName, card: !document.getElementById('bordoCard').hidden }; });
  ck('entra no trem pela beira da plataforma (onde está) e missões começam', bd.ride && Math.abs(bd.lz - 6) < 2 && bd.mis === 'coins' && bd.card, bd);
  const ms = await ev(async () => { const G = window.__G, Pn = MBD.nov().get('panoramico'), B = MBD.nov().get('bordo'), V = G.moedas; const c0 = V.count; for (const c of B.coins) { if (B.stepName !== 'coins') break; Pn.ride.lx = c.lx; Pn.ride.lz = c.lz; MBD.sim(0.1, 1 / 20); }
    const s1 = B.stepName; const b = B.mis.bear; Pn.ride.lx = b.lx; Pn.ride.lz = b.lz; MBD.sim(0.2, 1 / 20); const s2 = B.stepName; return { c0, c1: V.count, s1, s2 }; });
  ck('missão moedas (10, +20) e objeto perdido (+15)', ms.s1 === 'bear' && ms.s2 === 'photo' && ms.c1 - ms.c0 >= 44, ms);
  for (let k = 0; k < 3; k++) { await ev(() => window.__G.photo()); await sleep(2500); await ev(() => { const ph = document.getElementById('phOk'); if (ph) ph.click(); }); await sleep(400); }
  const ph = await ev(() => { const B = MBD.nov().get('bordo'); return { step: B.stepName, photos: B.mis.photos }; });
  ck('3 fotos de paisagens pela janela com a câmera do celular (+25)', ph.step === 'help' && ph.photos.length === 3, ph);
  await shot(out + '-missao-ajuda');
  const hq = await ev(() => { const B = MBD.nov().get('bordo'), V = window.__G.moedas; const c0 = V.count; const r1 = B.right; const b1 = [...document.querySelectorAll('#bordoCard button[data-k="ans"]')].find(b => b.textContent === r1); b1 && b1.click(); const s1 = B.stepName; const r2 = B.right; const b2 = [...document.querySelectorAll('#bordoCard button[data-k="ans"]')].find(b => b.textContent === r2); b2 && b2.click(); return { s1, s2: B.stepName, d: V.count - c0 }; });
  ck('ajudar passageiro (+15) e quiz (+10)', hq.s1 === 'quiz' && hq.s2 === 'end' && hq.d === 25, hq);
  ck('sem erros de página', errs.length === 0, errs.slice(0, 4));
  console.log(fail.length ? 'FAILED: ' + fail.join(' | ') : 'ALL PASS'); await browser.close(); process.exit(fail.length ? 1 : 0);
})().catch(e => { console.log('FATAL', e.message); process.exit(2); });
