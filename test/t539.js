// t539 (pedido t536u): o aviso/popup de proximidade de corrida (informações + Aceitar/Recusar) só aparece a ~10 m da
// largada e some sozinho quando o jogador passa reto e se afasta (~5 m além do raio, > 15 m).
// Verifica rachas de rua (stTip), portais de corridas (corr508Card), rachas (rc525), drift (dr528), lanchas (boatTip),
// jet ski (jetTip), corridas do mar (marTip) e drift na ponte (ponteHud), nos 3 tamanhos de tela.
// Uso: PORT=8938 node test/t539.js [W H tag]   (SHOTS=/workspace/t495/email salva 180-aviso-corrida-10m-sumico-auto.png)
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8938;
const KEYP = process.env.KEYP || 'mbd';
const SHOTS = process.env.SHOTS || '';
const argW = +process.argv[2] || 0, argH = +process.argv[3] || 0, TAG = process.argv[4] || 'solara';
const VPS = argW && argH ? [[argW, argH]] : [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

const root = path.join(__dirname, '..');
const s539 = fs.readFileSync(path.join(root, 'src', 'aviso539.js'), 'utf8');
const s483 = fs.readFileSync(path.join(root, 'src', 't483.js'), 'utf8');
const sMain = fs.readFileSync(path.join(root, 'src', 'main.js'), 'utf8');
ok(!/\.innerHTML\s*=|insertAdjacentHTML|document\.write/.test(s539), 'segurança: zero innerHTML em src/aviso539.js');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(s539), 'segurança: zero eval/Function em src/aviso539.js');
ok(s483.includes('aviso539') && !sMain.includes('aviso539'), 'lazy-load: src/aviso539.js registrado em src/t483.js (0 KB inicial)');

async function checkHudLayout(page) {
  return page.evaluate(() => {
    const W = window.innerWidth, H = window.innerHeight;
    const sels = ['#stTip', '#corr508Card', '#boatTip', '#jetTip', '#marTip', '#ponteHud', '#rc525PortalPrompt', '#dr528PortalPrompt', '#mapw', '#topR', '#btns', '#topBar'];
    const rects = [];
    for (const sel of sels) {
      const el = document.querySelector(sel);
      if (!el || el.hidden) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      rects.push({ sel, l: r.left, t: r.top, r: r.right, b: r.bottom });
    }
    const oob = [], ov = [];
    for (const a of rects) if (a.l < -2 || a.t < -2 || a.r > W + 2 || a.b > H + 2) oob.push(a.sel + '(' + Math.round(a.l) + ',' + Math.round(a.t) + ',' + Math.round(a.r) + ',' + Math.round(a.b) + ')');
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i], b = rects[j];
      const ox = Math.min(a.r, b.r) - Math.max(a.l, b.l), oy = Math.min(a.b, b.b) - Math.max(a.t, b.t);
      if (ox > 4 && oy > 4) ov.push(a.sel + '<>' + b.sel);
    }
    return { ov, oob, shown: rects.map(r => r.sel) };
  });
}

// Executa no navegador: posiciona o veículo/jogador em cada distância (ao longo de +z, ou da direção dir) do ponto e lê o aviso.
async function sweep(page, kind, id, pt, dists, dir) {
  return page.evaluate(async (kind, id, pt, dists, dir) => {
    const G = MBD.nov().G, N = MBD.nov();
    const m530 = N.get('monster530'); if (m530 && m530.activeTruck) m530.exitTruck(true);
    const vis = (el) => !!el && !el.hidden && el.style.display !== 'none' && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden';
    let veh;
    if (kind === 'boat') veh = G.vehicles.find(v => v.type === 'boat' && !v.npc);
    else if (kind === 'jet') veh = G.vehicles.find(v => v.type === 'jetski' && !v.npc);
    else veh = G.vehicles.find(v => !v.spec.boat && !v.spec.air && !v.npc);
    if (G.player.vehicle && G.player.vehicle !== veh) G.player.vehicle.driver = null;
    G.player.vehicle = veh; veh.driver = G.player;
    const D = dir || [0, 1];
    const out = [];
    for (const d of dists) {
      const x = pt[0] + D[0] * d, z = pt[1] + D[1] * d;
      let fr = 0; const cnt = () => { fr++; requestAnimationFrame(cnt); }; requestAnimationFrame(cnt);
      const t0 = performance.now();
      // espera por QUADROS do jogo (a máquina pode estar lenta): >= 14 quadros e >= 1,4 s, até 30 s
      while ((fr < 14 || performance.now() - t0 < 1400) && performance.now() - t0 < 60000) { veh.place(x, z, 0); veh.vf = 0; veh.vx = veh.vz = 0; G.player.x = x; G.player.z = z; await new Promise(r => setTimeout(r, 150)); }
      const el = document.getElementById(id);
      const p = G.player.vehicle || G.player;
      out.push({ d, real: +Math.hypot(p.x - pt[0], p.z - pt[1]).toFixed(1), vis: vis(el), txt: el ? el.textContent.replace(/\s+/g, ' ').trim().slice(0, 70) : null, btn: !!(el && el.querySelector('button')) });
    }
    return out;
  }, kind, id, pt, dists, dir);
}

async function runViewport(w, h) {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await b.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource|suno\.com|aguia-solar-som|ERR_/.test(m.text())) errs.push(m.text()); });
  const touch = w < 900;
  await page.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 });
  await page.evaluate((K) => { localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })); }, KEYP);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { if (MBD.home && MBD.home() && MBD.home().data) MBD.home().data.intro = true; });
  await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("aviso539")', { timeout: 240000 });
  await sleep(800);
  const tag = TAG + ' ' + w + 'x' + h;
  const novErrs = await page.evaluate(() => MBD.nov().errs.slice());
  ok(novErrs.length === 0, tag + ' novidades sem erro (' + JSON.stringify(novErrs) + ')');

  const pts = await page.evaluate(async () => {
    const G = MBD.nov().G, N = MBD.nov();
    const car = G.vehicles.find(v => !v.spec.boat && !v.spec.air && !v.npc);
    if (G.player.vehicle && G.player.vehicle !== car) G.player.vehicle.driver = null;
    G.player.vehicle = car; car.driver = G.player;
    const o = {};
    car.place(300, 760, 0); G.player.x = 300; G.player.z = 760; await new Promise(r => setTimeout(r, 1800));
    const wt = G.street.waiting[0]; o.street = wt ? [wt.v.x, wt.v.z] : null;
    o.r525 = N.get('rachas525').portals.map(p => [p.x, p.z]);
    o.d528 = N.get('drift528').portals.map(p => [p.x, p.z]);
    o.boat = [-62, 330]; o.jet = [G.jetRace.start.x, G.jetRace.start.z]; o.mar = G.mar.list.map(r => [r.start.x, r.start.z]);
    o.ponte = [300, 632];
    const c = N.get('corridas'); o.c508keys = Object.keys(c).filter(k => Array.isArray(c[k])).slice(0, 20);
    return o;
  });
  console.log(tag + ' pontos ' + JSON.stringify(pts).slice(0, 700));
  const seq = [25, 12, 7, 12, 16, 25];
  const cases = [
    ['street', 'stTip', pts.street, 'car'],
    ['corr', 'corr508Card', [300, 390], 'car'],
    ['r525', 'rc525PortalPrompt', pts.r525[1], 'car'],
    ['d528', 'dr528PortalPrompt', pts.d528[0], 'car'],
    ['ponte', 'ponteHud', pts.ponte, 'car'],
    ['boat', 'boatTip', pts.boat, 'boat'],
    ['jet', 'jetTip', pts.jet, 'jet'],
    ['mar', 'marTip', pts.mar[1], 'boat'],
  ];
  for (const [kind, id, pt, veh] of cases) {
    if (!pt) { ok(false, tag + ' ' + kind + ' sem ponto'); continue; }
    const r = await sweep(page, veh, id, pt, seq);
    const f = (d) => r.find(x => x.d === d && r.indexOf(x) === seq.indexOf(d));
    const at25 = r[0], at12in = r[1], at7 = r[2], at12out = r[3], at16 = r[4], at25b = r[5];
    console.log(tag + ' ' + kind + ' ' + JSON.stringify(r.map(x => [x.d, x.real, x.vis ? 'V' : '-', x.btn ? 'btn' : ''].join(':'))));
    ok(!at25.vis && !at12in.vis, tag + ' ' + id + ': a 25 m e chegando a 12 m o aviso NÃO aparece');
    ok(at7.vis, tag + ' ' + id + ': dentro de ~10 m o aviso APARECE (' + (at7.txt || '') + ')');
    if (kind !== 'r525' && kind !== 'd528' && kind !== 'ponte') ok(at7.btn, tag + ' ' + id + ': aviso tem botão');
    ok(!at16.vis && !at25b.vis, tag + ' ' + id + ': passando reto e se afastando (> 15 m) o aviso SOME sozinho');
    if (at7.vis) {
      // volta para dentro de ~8 m e mede layout do HUD
      await sweep(page, veh, id, pt, [7]);
      const L = await checkHudLayout(page);
      console.log(tag + ' ' + kind + ' layout ' + JSON.stringify(L));
      ok(L.ov.length === 0 && L.oob.length === 0, tag + ' ' + id + ': HUD sem sobreposição/overflow (ov=' + JSON.stringify(L.ov) + ', oob=' + JSON.stringify(L.oob) + ')');
      if (SHOTS && kind === 'street' && w === 1280 && h === 720 && TAG === 'solara') await page.screenshot({ path: path.join(SHOTS, '180-aviso-corrida-10m-sumico-auto.png') });
    }
  }
  // aceitar a corrida dentro de 10 m continua funcionando (racha de rua)
  await sweep(page, 'car', 'stTip', pts.street, [25, 7]);
  const acc = await page.evaluate(async () => {
    const G = MBD.nov().G; const el = document.getElementById('stTip');
    const bt = el && el.querySelector('button[data-k=ok]'); if (bt) bt.click();
    await new Promise(r => setTimeout(r, 1500));
    return { race: !!G.street.race, why: G.street._flashWhy };
  });
  ok(acc.race, tag + ' aceitar o racha de rua dentro de 10 m funciona (' + JSON.stringify(acc) + ')');
  ok(errs.length === 0, tag + ' errs: ' + JSON.stringify(errs));
  await b.close();
}
(async () => { for (const [w, h] of VPS) await runViewport(w, h); console.log(fails.length ? 'FAIL t539 ' + fails.length + ' falhas' : 'PASS t539'); process.exit(fails.length ? 1 : 0); })().catch(e => { console.log('ERR', e); process.exit(1); });
