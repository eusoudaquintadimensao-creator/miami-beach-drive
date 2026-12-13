// t503: janelas 3D (interior mapping) nos prédios da orla: monta, compila sem erro, aparece perto e some longe (LOD),
// muda de dia para a noite, HUD sem cobrir o rosto (t492 à parte). Fotos de dia e de noite.
const puppeteer = require('puppeteer-core'); const fs = require('fs');
const PORT = process.env.PORT || 8811, KEY = process.env.KEYP || 'mbd', SHOTS = process.env.SHOTS || ''; const W = +process.argv[2] || 390, H = +process.argv[3] || 844, TAG = process.argv[4] || 'x';
const sleep = ms => new Promise(r => setTimeout(r, ms)); const fails = []; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
(async () => { const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await b.newPage(); const errs = [], cerr = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && /shader|program|webgl/i.test(m.text())) cerr.push(m.text().slice(0, 200)); });
  const touch = W < 900; await page.setViewport({ width: W, height: H, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 }); await page.evaluate((K) => localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })), KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 }); await page.evaluate(() => { MBD.home().data.intro = true; }); await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("janelas") && MBD.nov().get("janelas").built', { timeout: 240000 }); await sleep(500);
  const ev = (f, ...a) => page.evaluate(f, ...a);
  const shot = async (n) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: SHOTS + '/' + n + '-' + TAG + '.png' }); };
  const inf = await ev(() => MBD.nov().get('janelas').info()); ok(inf.prédios >= 12 && inf.chunks >= 3, 'prédios da orla com janelas 3D ' + JSON.stringify(inf));
  // de frente para a fachada, na calçada da praia
  const spot = await ev(() => { const { DECO } = window.__G.__deco || {}; return null; });
  const tgt = await ev(async () => { const w = await import(new URL('src/world.js', location.href)); const L = w.DECO.filter(b => Math.abs(b.ry - Math.PI / 2) < 0.01 && b.cx + b.d / 2 > 280 && b.cx < 320 && b.h > 7).sort((a, b) => b.h - a.h); const b = L[Math.min(2, L.length - 1)]; MBD.setHour(15.5); MBD.teleport(b.cx + b.d / 2 + 20, b.cz, -Math.PI / 2); MBD.sim(20, 1 / 30); return { z: +b.cz.toFixed(0), h: b.h }; });
  console.log('prédio', JSON.stringify(tgt));
  for (let i = 0; i < 40; i++) { const c = await ev(() => { const p = window.__G.renderer.properties.get(MBD.nov().get('janelas').mat); return !!(p && p.currentProgram); }); if (c) break; await sleep(1000); } await sleep(3000);
  const near = await ev(() => { const J = MBD.nov().get('janelas'); return { vis: J.vis, night: J.mat.uniforms.uNight.value }; }); ok(near.vis >= 1, 'perto da orla as janelas 3D aparecem ' + JSON.stringify(near));
  await shot('janelas-3d-dia');
  await ev(() => { MBD.setHour(21.5); MBD.sim(10, 1 / 30); }); await sleep(9000);
  const nt = await ev(() => MBD.nov().get('janelas').mat.uniforms.uNight.value); ok(nt > 0.6, 'à noite as luzes acendem (uNight ' + nt.toFixed(2) + ')');
  await shot('janelas-3d-noite');
  const prog = await ev(() => { const r = window.__G.renderer; const J = MBD.nov().get('janelas'); const p = r.properties.get(J.mat); return { has: !!(p && p.currentProgram), diag: p && p.currentProgram && p.currentProgram.diagnostics ? p.currentProgram.diagnostics.runnable : true }; });
  ok(prog.has && prog.diag !== false && !cerr.length, 'shader compilou ' + JSON.stringify(prog) + ' ' + JSON.stringify(cerr.slice(0, 2)));
  await ev(() => { MBD.setHour(15.5); MBD.teleport(-800, 0, 0); MBD.sim(10, 1 / 30); });
  const far = await ev(() => MBD.nov().get('janelas').vis); ok(far === 0, 'longe da orla volta a fachada antiga (LOD) — visíveis ' + far);
  const nerr = await ev(() => MBD.nov().errs); ok(!nerr.length && !errs.length, 'sem erros ' + JSON.stringify(nerr.concat(errs).slice(0, 3)));
  console.log(fails.length ? 'FAIL t503 ' + TAG + ' (' + fails.length + ')' : 'PASS t503 ' + TAG); await b.close(); process.exit(fails.length ? 1 : 0); })().catch(e => { console.log('ERR', e.message); process.exit(1); });
