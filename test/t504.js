// t504: neon nas palmeiras da praia e nos prédios da orla, cadeiras e guarda-sóis na areia (instanciados), neon brilha mais
// à noite, palmeira quebrada apaga o neon, nada em cima de prédio/água, some longe da orla. Lojas novas: ver t496 (todas as lojas).
const puppeteer = require('puppeteer-core'); const fs = require('fs');
const PORT = process.env.PORT || 8811, KEY = process.env.KEYP || 'mbd', SHOTS = process.env.SHOTS || ''; const W = +process.argv[2] || 390, H = +process.argv[3] || 844, TAG = process.argv[4] || 'x';
const sleep = ms => new Promise(r => setTimeout(r, ms)); const fails = []; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
(async () => { const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await b.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message)); const touch = W < 900; await page.setViewport({ width: W, height: H, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 }); await page.evaluate((K) => localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })), KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 }); await page.evaluate(() => { MBD.home().data.intro = true; }); await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("orla") && MBD.nov().get("orla").built', { timeout: 240000 }); await sleep(500);
  const ev = (f, ...a) => page.evaluate(f, ...a);
  const shot = async (n) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: SHOTS + '/' + n + '-' + TAG + '.png' }); };
  const inf = await ev(() => MBD.nov().get('orla').info()); ok(inf.aneis >= 100 && inf.filetes >= 20 && inf.guardaSois >= 40 && inf.cadeiras === inf.guardaSois * 2 && inf.malhas <= 5, 'neon, cadeiras e guarda-sóis ' + JSON.stringify(inf));
  const bad = await ev(async () => { const w = await import(new URL('src/world.js', location.href)); const O = MBD.nov().get('orla'); const out = []; for (const [x, z] of O.sets || []) { if (w.surfaceY(x, z) < w.WATER_Y + 0.2) out.push('agua'); for (const bx of w.BOXES) if (!bx.boatOnly && x > bx.x0 && x < bx.x1 && z > bx.z0 && z < bx.z1) { out.push('predio'); break; } if (w.inKeep(x, z)) out.push('area'); } return out.slice(0, 5); });
  ok(!bad.length, 'guarda-sóis fora de água, prédios e áreas reservadas ' + JSON.stringify(bad));
  // palmeira quebrada apaga o neon
  const pb = await ev(() => { const O = MBD.nov().get('orla'), C = MBD.nov().get('cidade'); const it = O.palms[5]; C.breakTree(it, 1, 0, 10); MBD.sim(20, 1 / 30); const m = O.ringIM.instanceMatrix.array, o = it._ring * 2 * 16; const off = Math.abs(m[o]) + Math.abs(m[o + 5]) < 1e-6; it.back = C.t - 1; MBD.teleport(it.x - 300, it.z, 0); MBD.sim(30, 1 / 10); const on = Math.abs(O.ringIM.instanceMatrix.array[o + 5]) > 0.1; return { off, on }; });
  ok(pb.off && pb.on, 'palmeira quebrada apaga o neon e acende de novo quando volta ' + JSON.stringify(pb));
  const far = await ev(() => { MBD.teleport(-800, 0, 0); MBD.sim(5, 1 / 30); return MBD.nov().get('orla').meshes.some(m => m.visible); }); ok(!far, 'longe da orla fica escondido');
  // dia: cadeiras e guarda-sóis
  await ev(() => { const O = MBD.nov().get('orla'); const st = O.sets[Math.floor(O.sets.length / 2)]; MBD.setHour(11); MBD.teleport(st[0] - 12, st[1] + 4, Math.PI / 2 + 0.3); MBD.sim(20, 1 / 30); });
  await sleep(9000); await shot('orla-cadeiras-dia');
  const day = await ev(() => MBD.nov().get('orla').neonM.color.r);
  await ev(() => { const O = MBD.nov().get('orla'); MBD.setHour(21.5); MBD.teleport(334, -40, -Math.PI / 2 + 0.5); MBD.sim(20, 1 / 30); }); await sleep(9000); await shot('orla-neon-noite');
  const nt = await ev(() => MBD.nov().get('orla').neonM.color.r); ok(nt > day + 0.8, 'neon mais forte à noite (' + day.toFixed(2) + ' → ' + nt.toFixed(2) + ')');
  const nerr = await ev(() => MBD.nov().errs); ok(!nerr.length && !errs.length, 'sem erros ' + JSON.stringify(nerr.concat(errs).slice(0, 3)));
  console.log(fails.length ? 'FAIL t504 ' + TAG + ' (' + fails.length + ')' : 'PASS t504 ' + TAG); await b.close(); process.exit(fails.length ? 1 : 0); })().catch(e => { console.log('ERR', e.message); process.exit(1); });
