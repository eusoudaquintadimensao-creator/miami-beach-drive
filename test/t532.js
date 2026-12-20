// t532 (t534u): travamento ao se aproximar da Arena Monster Truck.
// Causa: src/monster530.js registrava em HOOKS.surfs o retorno 'road' (string); vehicles.js usa esse valor como multiplicador
// numérico de aderência → surf = NaN → velocidade do carro NaN → erro de áudio (valor não finito) a cada quadro → jogo travava.
// Valida: segurança estática; hook de aderência numérico; carro comum nos 4 lados externos; carro entrando pelo portão,
// circulando dentro e saindo; Monster Truck dentro da arena; avatar a pé fora e dentro; zero erros.
// uso: PORT=8832 node test/t532.js [W H tag]   (SHOTS=1 salva os prints 167/168 no Solara 1280x720)
const fs = require('fs');
const path = require('path');
const http = require('http');
const puppeteer = require('puppeteer-core');

const ROOT = path.join(__dirname, '..');
const PORT = +process.env.PORT || 8832;
const IS_NEON = /cyberpunk|neon/i.test(ROOT);
const KEYP = IS_NEON ? 'nd' : 'mbd';
const TAG = process.argv[4] || (IS_NEON ? 'nd' : 'mbd');
const SHOTS = process.env.SHOTS || '';
const argW = +process.argv[2] || 0, argH = +process.argv[3] || 0;
const VPS = argW && argH ? [[argW, argH]] : [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

const srcText = fs.readFileSync(path.join(ROOT, 'src', 'monster530.js'), 'utf8');
ok(!/\.innerHTML\s*=/.test(srcText), 'segurança: zero innerHTML em src/monster530.js');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(srcText), 'segurança: zero eval/Function em src/monster530.js');
ok(!/monster\s*jam|grave\s*digger|bigfoot|ford|chevy|chevrolet/i.test(srcText), 'segurança: zero marcas reais em src/monster530.js');
const t483 = fs.readFileSync(path.join(ROOT, 'src', 't483.js'), 'utf8');
ok(/monster530/.test(t483), 'lazy-load: monster530 registrado em src/t483.js');
ok(!/monster530/.test(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')), 'lazy-load: monster530 fora do download inicial (index.html)');

const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.bin': 'application/octet-stream' };
function startServer() {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      const u = (req.url || '/').split('?')[0];
      const fp = path.join(ROOT, u === '/' ? 'index.html' : u);
      if (fs.existsSync(fp) && fs.statSync(fp).isFile()) {
        res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
        fs.createReadStream(fp).pipe(res);
      } else { res.writeHead(404); res.end('404'); }
    });
    srv.listen(PORT, '127.0.0.1', () => resolve(srv));
  });
}

function browserScenarios() {
  const G = window.MBD;
  const DT = 1 / 30;
  const res = { surf: [], car: [], mt: null, walk: [], errs: [] };
  const fin = (...a) => a.every(v => Number.isFinite(v));
  const safeSim = (n) => { try { G.sim(n, DT); return true; } catch (e) { res.errs.push(e.message); return false; } };
  const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

  return import('/src/world.js').then(W => {
    for (const [x, z] of [[-690, 300], [-660, 300], [-772, 300], [-772, 225], [-850, 280], [-772, 190], [-690, 370]]) {
      const s = W.HOOKS.surf(x, z);
      res.surf.push({ x, z, s: s == null ? null : s, okNum: s == null || (typeof s === 'number' && Number.isFinite(s)) });
    }
    res.arenaBoxes = W.BOXES.filter(b => b.x1 > -890 && b.x0 < -650 && b.z1 > 160 && b.z0 < 400)
      .map(b => [b.x0, b.z0, b.x1, b.z1].map(v => Math.round(v)).join(','));

    const car = G.vehicles().find(v => !v.spec.boat && v.type === 'sport') || G.vehicles().find(v => !v.spec.boat);
    const drivePath = (name, pts, maxSteps) => {
      const mt = G.nov().get('monster530');
      if (mt.activeTruck) mt.exitTruck(true);
      if (G.state.inVehicle) G.leaveCar(true);
      G.enterCar(car); safeSim(3);
      car.place(pts[0][0], pts[0][1], Math.atan2(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1])); safeSim(2);
      let wp = 1, dist = 0, nan = false, stuck = 0, maxStuck = 0, steps = 0, minSpd = 1e9;
      let px = car.x, pz = car.z;
      let entered = false, insideSteps = 0;
      G.keys.add('KeyW');
      for (; steps < maxSteps && wp < pts.length; steps++) {
        const [tx, tz] = pts[wp];
        const d = angDiff(Math.atan2(tx - car.x, tz - car.z), car.h);
        G.keys.delete('KeyA'); G.keys.delete('KeyD');
        if (d > 0.04) G.keys.add('KeyA'); else if (d < -0.04) G.keys.add('KeyD');
        // celular emulado sem toque (headless): os pedais do DriveUI mandam e as teclas A/D não viram → piloto de teste gira o volante direto no carro
        if (window.innerWidth < 900 || window.innerHeight < 500) {
          if (Math.abs(d) > 0.03) { car.h += Math.sign(d) * Math.min(Math.abs(d), 0.06); car.vx = Math.sin(car.h) * car.vf; car.vz = Math.cos(car.h) * car.vf; }
          if (car.vf < 6) { car.vf = 6; car.vx = Math.sin(car.h) * 6; car.vz = Math.cos(car.h) * 6; }
        }
        if (!safeSim(1)) { nan = true; break; }
        if (!fin(car.x, car.z, car.vf, car.vx, car.vz, car.h)) { nan = true; break; }
        const mv = Math.hypot(car.x - px, car.z - pz); dist += mv; px = car.x; pz = car.z;
        if (mv < 0.02) { stuck++; maxStuck = Math.max(maxStuck, stuck); } else stuck = 0;
        if (steps > 30) minSpd = Math.min(minSpd, Math.hypot(car.vx, car.vz));
        if (car.x < -712 && car.x > -832 && car.z > 212 && car.z < 348) { entered = true; insideSteps++; }
        if (Math.hypot(tx - car.x, tz - car.z) < 6) wp++;
      }
      G.keys.delete('KeyW'); G.keys.delete('KeyA'); G.keys.delete('KeyD');
      safeSim(10);
      return { name, reached: wp >= pts.length, wp, total: pts.length - 1, dist: +dist.toFixed(1), nan, maxStuckFrames: maxStuck, minSpd: +minSpd.toFixed(1), entered, insideSteps, end: [+car.x.toFixed(1), +car.z.toFixed(1)] };
    };

    res.car.push(drivePath('lado leste (externo, norte→sul)', [[-690, 180], [-690, 380]], 900));
    res.car.push(drivePath('lado sul (externo, leste→oeste)', [[-680, 374], [-870, 374]], 900));
    res.car.push(drivePath('lado oeste (externo, sul→norte)', [[-856, 380], [-856, 180]], 900));
    res.car.push(drivePath('lado norte (externo, oeste→leste)', [[-870, 186], [-680, 186]], 900));
    res.car.push(drivePath('entra Portão Leste, circula dentro, sai Portão Oeste', [[-672, 300], [-712, 300], [-730, 300], [-740, 236], [-772, 230], [-812, 232], [-816, 280], [-836, 280], [-856, 280], [-870, 280]], 1500));
    res.car.push(drivePath('entra Portão Oeste, circula dentro, sai Portão Leste', [[-870, 280], [-836, 280], [-812, 280], [-800, 338], [-772, 340], [-745, 336], [-730, 300], [-706, 300], [-680, 300]], 1500));

    // Monster Truck dentro da arena
    {
      const mt = G.nov().get('monster530');
      if (G.state.inVehicle) G.leaveCar(true);
      mt.goToArena(true);
      const tr = mt.activeTruck;
      const pts = [[-722, 300], [-728, 236], [-772, 228], [-818, 234], [-820, 300], [-815, 338], [-772, 340], [-730, 336], [-724, 300]];
      tr.x = -716; tr.z = 300; tr.h = -Math.PI / 2; tr.speed = 0; tr.vy = 0;
      let wp = 0, dist = 0, nan = false, px = tr.x, pz = tr.z, steps = 0;
      mt.keys.w = true;
      for (; steps < 2400 && wp < pts.length; steps++) {
        const [tx, tz] = pts[wp];
        const d = angDiff(Math.atan2(tx - tr.x, tz - tr.z), tr.h);
        mt.keys.a = d > 0.05; mt.keys.d = d < -0.05;
        try { mt.drive(DT, 0, 0, { nitro: false }); mt.update(DT, steps * DT); } catch (e) { res.errs.push(e.message); nan = true; break; }
        if (!safeSim(1)) { nan = true; break; }
        if (!fin(tr.x, tr.z, tr.speed)) { nan = true; break; }
        dist += Math.hypot(tr.x - px, tr.z - pz); px = tr.x; pz = tr.z;
        if (Math.hypot(tx - tr.x, tz - tr.z) < 7) wp++;
      }
      mt.keys.w = mt.keys.a = mt.keys.d = false;
      res.mt = { reached: wp >= pts.length, wp, total: pts.length, dist: +dist.toFixed(1), nan, steps };
      mt.exitTruck(true);
      safeSim(5);
    }

    // Avatar a pé: trechos retos (teleporte define a direção/câmera; W anda para frente)
    const walkSeg = (name, x, z, h, secs, goal) => {
      if (G.state.inVehicle) G.leaveCar(true);
      const mt = G.nov().get('monster530'); if (mt.activeTruck) mt.exitTruck(true);
      G.teleport(x, z, h); safeSim(3);
      const x0 = G.state.x, z0 = G.state.z;
      let nan = false;
      G.keys.add('KeyW');
      for (let i = 0; i < secs * 30; i++) { if (!safeSim(1)) { nan = true; break; } if (!fin(G.state.x, G.state.z)) { nan = true; break; } }
      G.keys.delete('KeyW'); safeSim(5);
      const ex = G.state.x, ez = G.state.z;
      return { name, dist: +Math.hypot(ex - x0, ez - z0).toFixed(1), nan, end: [+ex.toFixed(1), +ez.toFixed(1)], goalOk: goal(ex, ez) };
    };
    res.walk.push(walkSeg('fora, lado leste norte→sul', -690, 190, 0, 48, (x, z) => z > 365));
    res.walk.push(walkSeg('fora, lado sul leste→oeste', -690, 372, -Math.PI / 2, 40, (x, z) => x < -850));
    res.walk.push(walkSeg('fora, lado oeste sul→norte', -856, 372, Math.PI, 42, (x, z) => z < 200));
    res.walk.push(walkSeg('fora, lado norte oeste→leste', -866, 186, Math.PI / 2, 48, (x, z) => x > -695));
    res.walk.push(walkSeg('entra pelo Portão Leste para dentro da arena', -676, 300, -Math.PI / 2, 16, (x, z) => x < -725 && x > -835));
    res.walk.push(walkSeg('dentro, do Portão Leste sai pelo Portão Oeste', -724, 280, -Math.PI / 2, 40, (x, z) => x < -856));
    res.walk.push(walkSeg('dentro, norte→sul pelo corredor central', -756, 216, 0, 36, (x, z) => z > 344));
    return res;
  });
}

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
  await page.evaluate((K) => { localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })); }, KEYP);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { if (MBD.home && MBD.home() && MBD.home().data) MBD.home().data.intro = true; });
  await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("monster530")', { timeout: 180000 });
  await sleep(600);
  const L = TAG + ' ' + w + 'x' + h;

  const r = await page.evaluate(browserScenarios);
  ok(r.surf.every(s => s.okNum), L + ': HOOKS.surf numérico/nulo na região da arena ' + JSON.stringify(r.surf.map(s => s.s)));
  const expBoxes = ['-834,200,-710,210', '-834,350,-710,360', '-714,212,-704,286', '-714,314,-704,348', '-840,212,-830,266', '-840,294,-830,348'];
  ok(r.arenaBoxes.length === 6 && expBoxes.every(e => r.arenaBoxes.includes(e)), L + ': colisores da arena = só as 6 arquibancadas, portões livres ' + JSON.stringify(r.arenaBoxes));
  r.car.forEach((c, i) => {
    console.log('     ', JSON.stringify(c));
    const inside = i >= 4;
    ok(c.reached && !c.nan && c.dist > 100 && c.maxStuckFrames < 45 && (!inside || (c.entered && c.insideSteps > 30)),
      L + ': carro comum — ' + c.name + ' (dist ' + c.dist + ' m, wp ' + c.wp + '/' + c.total + ', parado máx ' + c.maxStuckFrames + ' quadros, vel mín ' + c.minSpd + ', NaN=' + c.nan + (inside ? ', dentro ' + c.insideSteps + ' quadros' : '') + ')');
  });
  console.log('     ', JSON.stringify(r.mt));
  ok(r.mt && r.mt.reached && !r.mt.nan && r.mt.dist > 150, L + ': Monster Truck circulando dentro da arena sem travar');
  for (const wk of r.walk) {
    console.log('     ', JSON.stringify(wk));
    ok(wk.goalOk && !wk.nan && wk.dist > 25, L + ': avatar a pé — ' + wk.name + ' (andou ' + wk.dist + ' m, fim ' + JSON.stringify(wk.end) + ')');
  }
  ok(r.errs.length === 0, L + ': simulação sem exceções' + (r.errs.length ? ' (' + r.errs[0] + ')' : ''));

  if (SHOTS && !IS_NEON && w === 1280 && h === 720) {
    const clean = () => page.evaluate(() => {
      document.querySelectorAll('#toast,#toasts,.toast,#notifs,.notif,#notif,#msg,.msg,.solNote').forEach(el => { el.style.display = 'none'; });
      const tk = document.getElementById('talk'); if (tk) tk.hidden = true;
    });
    const aim = () => page.evaluate(() => { const c = MBD.cam(); c.position.set(...window.__sc.pos); c.lookAt(...window.__sc.look); });
    await page.evaluate(() => { MBD.setHour(12); });
    // 167: carro comum dirigindo livremente dentro da arena, depois de entrar pelo Portão Leste
    await page.evaluate(() => {
      const mt = MBD.nov().get('monster530'); if (mt.activeTruck) mt.exitTruck(true);
      if (MBD.state.inVehicle) MBD.leaveCar(true);
      const car = MBD.vehicles().find(v => !v.spec.boat && v.type === 'sport');
      MBD.enterCar(car); MBD.sim(3, 1 / 30);
      car.place(-676, 300, -Math.PI / 2); MBD.sim(2, 1 / 30);
      MBD.keys.add('KeyW');
      for (let i = 0; i < 200 && car.x > -724; i++) MBD.sim(1, 1 / 30);
      window.__sc = { pos: [car.x + 11, 4.2, car.z + 5.5], look: [car.x - 8, 0.8, car.z - 1] };
      window.__shot = [+car.x.toFixed(1), +car.z.toFixed(1), +car.vf.toFixed(1)];
    });
    await aim(); await sleep(400); await clean(); await aim(); await sleep(100);
    console.log('      print 167 carro em', JSON.stringify(await page.evaluate(() => window.__shot)));
    await page.screenshot({ path: '/workspace/t495/email/167-carro-entrando-arena-monster-livre.png' });
    await page.evaluate(() => { MBD.keys.delete('KeyW'); });
    // 168: avatar caminhando livremente dentro da arena
    await page.evaluate(() => {
      if (MBD.state.inVehicle) MBD.leaveCar(true);
      MBD.teleport(-742, 318, -Math.PI / 2); MBD.sim(3, 1 / 30);
    });
    await page.keyboard.down('KeyW');
    for (let i = 0; i < 10; i++) {
      await page.evaluate(() => { MBD.sim(6, 1 / 30); const s = MBD.state; window.__sc = { pos: [s.x + 6.5, 3.2, s.z + 4.5], look: [s.x - 5, 1.0, s.z - 1.5] }; });
      await aim(); await sleep(50);
    }
    await sleep(300); await clean(); await aim(); await sleep(100);
    console.log('      print 168 avatar em', JSON.stringify(await page.evaluate(() => [+MBD.state.x.toFixed(1), +MBD.state.z.toFixed(1)])));
    await page.screenshot({ path: '/workspace/t495/email/168-avatar-caminhando-arena-monster.png' });
    await page.keyboard.up('KeyW');
  }

  ok(errs.length === 0, L + ': zero erros console/pageerror (errs: ' + JSON.stringify(errs) + ')');
  await b.close();
}

(async () => {
  const srv = await startServer();
  try { for (const [w, h] of VPS) await runViewport(w, h); } finally { srv.close(); }
  console.log((fails.length ? 'FAIL' : 'PASS') + ' t532 ' + TAG + ' (' + fails.length + ' falhas)');
  process.exit(fails.length ? 1 : 0);
})();
