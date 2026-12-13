// t502: árvores e palmeiras (cidade499) quebram quando o carro passa: tronco estala e cai, carro perde um pouco de velocidade,
// som sintetizado, a árvore some devagar e volta depois longe da câmera. A pé não quebra. Avião/barco não quebram.
const puppeteer = require('puppeteer-core'); const fs = require('fs');
const PORT = process.env.PORT || 8811, KEY = process.env.KEYP || 'mbd', SHOTS = process.env.SHOTS || ''; const W = +process.argv[2] || 390, H = +process.argv[3] || 844, TAG = process.argv[4] || 'x';
const sleep = ms => new Promise(r => setTimeout(r, ms)); const fails = []; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
(async () => { const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const page = await b.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message)); const touch = W < 900; await page.setViewport({ width: W, height: H, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 }); await page.evaluate((K) => localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })), KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 }); await page.evaluate(() => { MBD.home().data.intro = true; }); await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("cidade") && MBD.nov().get("cidade").built', { timeout: 240000 }); await sleep(800);
  const ev = (f, ...a) => page.evaluate(f, ...a);
  const shot = async (n) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: SHOTS + '/' + n + '-' + TAG + '.png' }); };
  const info0 = await ev(() => MBD.nov().get('cidade').info()); ok(info0.breakable > 200, 'árvores/palmeiras quebráveis: ' + info0.breakable);
  // a pé: atravessar uma árvore não quebra
  const foot = await ev(() => { const C = MBD.nov().get('cidade'); const it = C.inst.find(q => q.sp === 'tree' && MBD.walkable(q.x - 3, q.z)); if (!it) return null; MBD.teleport(it.x - 3, it.z, Math.PI / 2); for (let i = 0; i < 20; i++) { const p = window.__G.player; p.x += 0.3; MBD.sim(1, 1 / 30); } return { down: it.down, broken: C.broken }; });
  ok(foot && !foot.down && foot.broken === 0, 'a pé não quebra árvore ' + JSON.stringify(foot));
  async function hit(kind) {
    return ev((kind) => { const G = window.__G, C = MBD.nov().get('cidade'); let v = G.player.vehicle;
      if (!v) { MBD.callCar(); v = G.sigCar || MBD.vehicles().find(q => !q.spec.air && !q.spec.boat); MBD.teleport(v.x + 2, v.z + 2, v.h); MBD.enterCar(v); v = G.player.vehicle; }
      if (!v) return { noCar: true };
      const cands = C.inst.filter(q => !q.down && q.sp === kind && MBD.walkable(q.x - 8, q.z) && MBD.walkable(q.x - 4, q.z) && MBD.walkable(q.x + 4, q.z));
      const it = cands[Math.floor(cands.length / 3)]; if (!it) return { noTree: true };
      MBD.teleport(it.x - 9, it.z, Math.PI / 2); v.vx = 16; v.vz = 0; const b0 = C.broken, s0 = C.sfxN; let before = 0, after = 0, steps = 0;
      for (let i = 0; i < 60 && !it.down; i++) { if (v.vx < 14) { v.vx = 14; v.vz = 0; } before = v.speed; MBD.sim(1, 1 / 30); after = v.speed; steps++; }
      v.vx = v.vz = 0; const m = it.im.instanceMatrix.array, o = it.i * 16; const hidden = Math.abs(m[o]) + Math.abs(m[o + 5]) + Math.abs(m[o + 10]) < 1e-6;
      return { kind, down: it.down, hidden, broken: C.broken - b0, sfx: C.sfxN - s0, falling: C.falling.length, slow: +(after / before).toFixed(2), steps, id: C.inst.indexOf(it) };
    }, kind);
  }
  let h = await hit('palm'); ok(h.down && h.hidden && h.broken === 1 && h.sfx === 1 && h.falling >= 1 && h.slow < 0.95, 'carro quebra palmeira (instância escondida, queda, som, carro desacelera) ' + JSON.stringify(h));
  await ev(() => { const C = MBD.nov().get('cidade'), G = window.__G; for (const f of C.falling) { f.ang = Math.min(f.ang, 0.95); f.w = 0; f.mesh.quaternion.setFromAxisAngle(f.axis, f.ang).multiply(f.q0); } G.paused = true; }); await sleep(2500); await shot('arvore-quebrando-palmeira'); await ev(() => { window.__G.paused = false; });
  const fall1 = await ev(() => { const f = MBD.nov().get('cidade').falling.slice(-1)[0]; return f ? { ang: +f.ang.toFixed(2), op: f.mat.opacity } : null; }); ok(fall1 && fall1.ang > 0.07, 'palmeira está caindo ' + JSON.stringify(fall1));
  let h2 = await hit('tree'); ok(h2.down && h2.hidden && h2.broken === 1 && h2.falling >= 1, 'carro quebra árvore ' + JSON.stringify(h2));
  await ev(() => { const C = MBD.nov().get('cidade'), G = window.__G; for (const f of C.falling) { f.ang = Math.min(f.ang, 0.95); f.w = 0; f.mesh.quaternion.setFromAxisAngle(f.axis, f.ang).multiply(f.q0); } G.paused = true; }); await sleep(2500); await shot('arvore-quebrando'); await ev(() => { window.__G.paused = false; });
  // cai, some e é removida
  const gone = await ev(() => { const C = MBD.nov().get('cidade'), v = window.__G.player.vehicle; if (v) { v.vx = v.vz = 0; MBD.leaveCar(); } for (let i = 0; i < 80; i++) MBD.sim(1, 1 / 10); return { falling: C.falling.length, inScene: C.g.children.filter(c => c.material && c.material.transparent && c.geometry === C.geos.palm).length }; });
  ok(gone.falling === 0 && gone.inScene === 0, 'tronco caído some devagar e sai da cena ' + JSON.stringify(gone));
  // volta depois, longe da câmera
  const back = await ev((id) => { const C = MBD.nov().get('cidade'), it = C.inst[id]; it.back = C.t - 1; const G = window.__G; if (G.player.vehicle) MBD.leaveCar(); MBD.teleport(it.x - 200, it.z, 0); for (let i = 0; i < 40; i++) MBD.sim(1, 1 / 10); const m = it.im.instanceMatrix.array, o = it.i * 16; return { down: it.down, scale: +Math.hypot(m[o], m[o + 1], m[o + 2]).toFixed(2) }; }, h.id);
  ok(back && !back.down && back.scale > 0.5, 'árvore volta depois, longe da câmera ' + JSON.stringify(back));
  const nerr = await ev(() => MBD.nov().errs); ok(!nerr.length && !errs.length, 'sem erros ' + JSON.stringify(nerr.concat(errs).slice(0, 3)));
  console.log(fails.length ? 'FAIL t502 ' + TAG + ' (' + fails.length + ')' : 'PASS t502 ' + TAG); await b.close(); process.exit(fails.length ? 1 : 0); })().catch(e => { console.log('ERR', e.message); process.exit(1); });
