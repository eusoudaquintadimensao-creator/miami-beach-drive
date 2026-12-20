// t533: (1) auto-desengasgo: carro acelerando de frente / na diagonal contra paredes e quinas de prédios se desencosta,
//       se realinha sozinho na direção livre e continua avançando sem dar ré e sem atravessar o prédio;
// (2) saída livre da pista de corrida: entra no Circuito Solara Bay e no Autódromo e sai dirigindo pelas saídas
//     (portão de entrada + saídas novas sinalizadas com "SAÍDA"), voltando para a cidade sem ficar preso.
// uso: PORT=8816 node test/t533.js [W H tag]   (SHOTS=/workspace/t495/email salva 141 e 142 no Solara 1280x720)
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
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const page = await b.newPage(); const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource|suno\.com|aguia-solar-som|ERR_/.test(m.text())) errs.push(m.text()); });
  const touch = w < 900;
  await page.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 });
  await page.evaluate((K) => localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })), KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { MBD.home().data.intro = true; });
  await page.click('#play');
  await sleep(4000);
  return { b, page, errs };
}

(async () => {
  for (const [W, H] of VPS) {
    const VP = '[' + TAG + ' ' + W + 'x' + H + '] ';
    const { b, page, errs } = await launch(W, H);
    const ev = (fn, ...a) => page.evaluate(fn, ...a);

    // ---------- 1) auto-desengasgo ----------
    const res1 = await ev(async () => {
      const m = await import('/src/world.js'); const G = window.__G; const out = [];
      // prédios grandes (paredes retas) com espaço livre na frente (oeste)
      const builds = m.BOXES.filter(b => !b.boatOnly && b.h > 6 && b.x1 - b.x0 > 10 && b.z1 - b.z0 > 14 && b.x0 > 40 && b.x0 < 200 && b.z0 > -600 && b.z1 < 600);
      const clear = (x, z) => { const p = { x, z }; m.collide(p, 1.3, false, 0.5); return Math.hypot(p.x - x, p.z - z) < 0.01 && m.drivable(x, z); };
      const pick = [];
      for (const b of builds) { const zc = (b.z0 + b.z1) / 2; let good = true; for (let x = b.x0 - 12; x < b.x0 - 1; x += 1) if (!clear(x, zc)) { good = false; break; } if (good) pick.push(b); if (pick.length >= 2) break; }
      const insideAny = (x, z) => m.BOXES.some(b => !b.boatOnly && b.h > 1 && x > b.x0 + 0.05 && x < b.x1 - 0.05 && z > b.z0 + 0.05 && z < b.z1 - 0.05);
      for (const type of ['sport', 'suv', 'sedan']) {
        const v = G.vehicles.find(v => v.type === type); if (!v) { out.push({ type, err: 'sem carro' }); continue; }
        if (G.player.vehicle && G.player.vehicle !== v) MBD.leaveCar(true);
        MBD.enterCar(v); MBD.sim(2, 1 / 30);
        for (const b of pick) {
          const zc = (b.z0 + b.z1) / 2;
          const cases = [
            { name: 'frente', x: b.x0 - 8, z: zc, h: Math.PI / 2 },
            { name: 'diagonal +35°', x: b.x0 - 8, z: zc - 2, h: Math.PI / 2 + 0.6 },
            { name: 'diagonal -35°', x: b.x0 - 8, z: zc + 2, h: Math.PI / 2 - 0.6 },
            { name: 'quina', x: b.x0 - 6, z: b.z1 + 5, h: Math.atan2(6, -5) },
          ];
          for (const c of cases) {
            for (const o of G.vehicles) if (o !== v && Math.hypot(o.x - b.x0, o.z - zc) < 90) { o.place(1600 + Math.random() * 50, 1600, 0); o.sync && o.sync(0); } // tira trânsito/carros parados do caminho do teste
            v.place(c.x, c.z, c.h); v.autoFreeN = 0; MBD.keys.add('KeyW');
            let inside = false, maxStuck = 0, stuck = 0, hitSeen = false, jump = 0, px = v.x, pz = v.z, tFree = -1;
            for (let i = 0; i < 360; i++) {
              MBD.sim(1, 1 / 30);
              if (insideAny(v.x, v.z)) inside = true;
              jump = Math.max(jump, Math.hypot(v.x - px, v.z - pz)); px = v.x; pz = v.z;
              if (v.hitT > 0) hitSeen = true;
              if (hitSeen && Math.abs(v.vf) < 1.5) { stuck++; maxStuck = Math.max(maxStuck, stuck); } else stuck = 0;
              if (hitSeen && tFree < 0 && Math.abs(v.vf) > 4) tFree = i;
            }
            MBD.keys.delete('KeyW');
            const moved = Math.hypot(v.x - c.x, v.z - c.z); let late = 0; /* */
            const [fx, fz] = v.fwd();
            out.push({ type, b: [+b.x0.toFixed(1), +b.z0.toFixed(1)], caso: c.name, hitSeen, inside, maxStuckS: +(maxStuck / 30).toFixed(2), moved: +moved.toFixed(1),
              endVf: +v.vf.toFixed(1), end: [+v.x.toFixed(1), +v.z.toFixed(1)], jump: +jump.toFixed(2), autoFree: v.autoFreeN || 0, rev: MBD.keys.has('KeyS') });
          }
        }
        MBD.leaveCar(true); v.place(1500, 1500, 0);
      }
      return { builds: pick.length, out };
    });
    ok(res1.builds >= 1, VP + 'prédios de teste encontrados (' + res1.builds + ')');
    for (const type of ['sport', 'suv', 'sedan']) {
      const rs = res1.out.filter(o => o.type === type);
      const bad = rs.filter(o => o.err || !o.hitSeen || o.inside || o.maxStuckS > 1.6 || o.moved < 20 || o.jump > 3 || o.rev);
      ok(rs.length >= 4 && bad.length === 0, VP + type + ': bate de frente/diagonal/quina acelerando e se desencosta e segue sozinho, sem ré e sem atravessar (' + (rs.length - bad.length) + '/' + rs.length + ') ' + JSON.stringify(bad.length ? bad : rs.map(o => [o.caso, o.maxStuckS, o.moved, o.endVf])));
    }

    if (SHOTS && W === 1280 && H === 720 && TAG === 'solara') {
      await ev(async () => { const m = await import('/src/world.js'); const G = window.__G;
        const b = m.BOXES.find(b => !b.boatOnly && b.h > 6 && b.x1 - b.x0 > 10 && b.z1 - b.z0 > 14 && Math.abs(b.x0 - 72) < 0.5 && b.z0 < -560 && b.z1 > -565) || m.BOXES.find(b => !b.boatOnly && b.h > 6 && b.x1 - b.x0 > 10 && b.z1 - b.z0 > 14 && b.x0 > 40 && b.x0 < 200);
        const v = G.vehicles.find(v => v.type === 'sport'); if (G.player.vehicle && G.player.vehicle !== v) MBD.leaveCar(true);
        MBD.setHour(11); MBD.enterCar(v); MBD.sim(2, 1 / 30); const zc = (b.z0 + b.z1) / 2;
        v.place(b.x0 - 8, zc, Math.PI / 2); MBD.keys.add('KeyW'); MBD.sim(75, 1 / 30);
        const cam = MBD.cam(); const cx = b.x0, cz = v.z; const fix = () => { cam.position.set(cx - 16, 9, cz - 12); cam.lookAt(cx - 1, 0.5, cz + 4); };
        const prev = G.env.update.bind(G.env); G.env.update = function (...a) { const r = prev(...a); fix(); return r; }; fix(); window.__fix533 = fix; });
      await sleep(2500); await page.screenshot({ path: path.join(SHOTS, '141-auto-desengasgo-carro.png') });
      await ev(() => { MBD.keys.delete('KeyW'); });
    }

    // ---------- 2) saída livre da pista de corrida ----------
    const res2 = await ev(async () => {
      const m = await import('/src/world.js'); const G = window.__G; const out = {};
      const v = G.vehicles.find(v => v.type === 'sport'); if (G.player.vehicle && G.player.vehicle !== v) MBD.leaveCar(true);
      MBD.enterCar(v); MBD.sim(2, 1 / 30);
      const driveTo = (tx, tz, n) => { MBD.keys.add('KeyW'); let best = 1e9;
        for (let i = 0; i < n; i++) { const want = Math.atan2(tx - v.x, tz - v.z); let d = want - v.h; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
          v.h += Math.max(-0.06, Math.min(0.06, d)); // volante do piloto de teste (no celular o teclado nao vira)
          MBD.sim(1, 1 / 30); const dd = Math.hypot(tx - v.x, tz - v.z); best = Math.min(best, dd); if (dd < 5) break; }
        MBD.keys.delete('KeyW'); MBD.keys.delete('KeyA'); MBD.keys.delete('KeyD'); return best; };
      const straight = (x, z, h, n, stop) => { v.place(x, z, h); MBD.keys.add('KeyW'); let done = false;
        for (let i = 0; i < n; i++) { MBD.sim(1, 1 / 30); if (stop(v)) { done = true; break; } }
        MBD.keys.delete('KeyW'); return { done, end: [+v.x.toFixed(1), +v.z.toFixed(1)] }; };
      // Circuito Solara Bay
      const S = G.serp; out.serpExits = (S.exits || []).map(e => [e.s, e.side, +e.x.toFixed(1), +e.z.toFixed(1)]);
      out.serpSigns = []; S.group.traverse(o => { if (o.isMesh && o.material && o.material.map && o.geometry && o.geometry.type === 'PlaneGeometry' && Math.abs(o.geometry.parameters.width - 4.6) < 0.01) out.serpSigns.push(1); });
      v.place(-660, 540, 0); MBD.keys.add('KeyW'); for (let i = 0; i < 130; i++) MBD.sim(1, 1 / 30); MBD.keys.delete('KeyW');
      out.serpEntered = m.inSerpZone(v.x, v.z);
      const serpOut = [];
      // sai pelo portão de entrada
      { const p = S.at(4, 0); v.place(p.x, p.z, Math.PI); const dd = driveTo(-660, 555, 900); serpOut.push({ saida: 'portão', fora: !m.inSerpZone(v.x, v.z), d: +dd.toFixed(1), end: [+v.x.toFixed(1), +v.z.toFixed(1)] }); }
      for (const e of S.exits || []) {
        const c = S.at(e.s, 0); v.place(c.x, c.z, 0); MBD.sim(3, 1 / 30);
        const ux = (e.x - c.x), uz = (e.z - c.z), l = Math.hypot(ux, uz);
        const dd = driveTo(e.x + ux / l * 22, e.z + uz / l * 22, 600);
        serpOut.push({ saida: 'saída s=' + e.s, fora: dd < 6 && Math.abs((S.locate(v.x, v.z) || { lat: 99 }).lat) > 13, d: +dd.toFixed(1), end: [+v.x.toFixed(1), +v.z.toFixed(1)] });
        // volta a entrar pela mesma saída
        const back = straight(e.x + ux / l * 22, e.z + uz / l * 22, Math.atan2(-ux, -uz), 150, (v) => { const q = S.locate(v.x, v.z); return q && Math.abs(q.lat) < 6; });
        serpOut[serpOut.length - 1].reentrou = back.done;
      }
      out.serpOut = serpOut;
      // Autódromo
      const T = G.track; out.trackExits = (T.exits || []).map(e => [e.s, e.side, +e.x.toFixed(1), +e.z.toFixed(1)]);
      out.trackSigns = []; T.group.traverse(o => { if (o.isMesh && o.material && o.material.map && o.geometry && o.geometry.type === 'PlaneGeometry' && Math.abs(o.geometry.parameters.width - 4.6) < 0.01) out.trackSigns.push(1); });
      const trkOut = [];
      v.place(-860, -400, Math.PI); MBD.keys.add('KeyW'); for (let i = 0; i < 100; i++) MBD.sim(1, 1 / 30); MBD.keys.delete('KeyW');
      out.trackEntered = m.inTrackZone(v.x, v.z);
      { v.place(-862, -470, 0); MBD.keys.add('KeyW'); let done = false; for (let i = 0; i < 200; i++) { MBD.sim(1, 1 / 30); if (!m.inTrackZone(v.x, v.z) && v.z > -440) { done = true; break; } } MBD.keys.delete('KeyW');
        trkOut.push({ saida: 'entrada', fora: done, end: [+v.x.toFixed(1), +v.z.toFixed(1)] }); }
      for (const e of T.exits || []) {
        const c = T.at(e.s, 0); v.place(c.x, c.z, 0); MBD.sim(3, 1 / 30);
        const ux = (e.x - c.x), uz = (e.z - c.z), l = Math.hypot(ux, uz);
        const dd = driveTo(e.x + ux / l * 22, e.z + uz / l * 22, 600);
        const o = { saida: 'saída s=' + e.s, fora: dd < 6 && Math.abs((T.locate(v.x, v.z) || { lat: 99 }).lat) > 13, d: +dd.toFixed(1), end: [+v.x.toFixed(1), +v.z.toFixed(1)] };
        const back = straight(e.x + ux / l * 22, e.z + uz / l * 22, Math.atan2(-ux, -uz), 150, (v) => { const q = T.locate(v.x, v.z); return q && Math.abs(q.lat) < 6; });
        o.reentrou = back.done; trkOut.push(o);
      }
      out.trkOut = trkOut;
      MBD.leaveCar(true); v.place(1500, 1500, 0);
      return out;
    });
    ok(res2.serpEntered, VP + 'entra de carro no Circuito Solara Bay pelo portão');
    ok(res2.serpExits.length >= 2 && res2.serpSigns.length >= 6, VP + 'Circuito Solara Bay: ' + res2.serpExits.length + ' saídas novas abertas + placas SAÍDA (' + res2.serpSigns.length + ') ' + JSON.stringify(res2.serpExits));
    ok(res2.serpOut.length >= 3 && res2.serpOut.every(o => o.fora) && res2.serpOut.slice(1).every(o => o.reentrou), VP + 'Circuito Solara Bay: sai dirigindo por todas as saídas e volta a entrar pelas novas ' + JSON.stringify(res2.serpOut));
    ok(res2.trackEntered, VP + 'entra de carro no Autódromo pela entrada');
    ok(res2.trackExits.length >= 2 && res2.trackSigns.length >= 6, VP + 'Autódromo: ' + res2.trackExits.length + ' saídas novas abertas + placas SAÍDA (' + res2.trackSigns.length + ') ' + JSON.stringify(res2.trackExits));
    ok(res2.trkOut.length >= 3 && res2.trkOut.every(o => o.fora) && res2.trkOut.slice(1).every(o => o.reentrou), VP + 'Autódromo: sai dirigindo pela entrada e pelas saídas novas e volta a entrar ' + JSON.stringify(res2.trkOut));

    if (SHOTS && W === 1280 && H === 720 && TAG === 'solara') {
      await ev(() => { const G = window.__G; const S = G.serp; const e = S.exits[0]; const c = S.at(e.s, 0);
        const v = G.vehicles.find(v => v.type === 'sport'); if (G.player.vehicle && G.player.vehicle !== v) MBD.leaveCar(true);
        MBD.setHour(11); MBD.enterCar(v); MBD.sim(2, 1 / 30);
        const ux = e.x - c.x, uz = e.z - c.z, l = Math.hypot(ux, uz);
        v.place(e.x + ux / l * 9, e.z + uz / l * 9, Math.atan2(-ux, -uz) + Math.PI); MBD.sim(3, 1 / 30);
        const cam = MBD.cam(); const fix = () => { cam.position.set(c.x - ux / l * 6, 11, c.z - uz / l * 6); cam.lookAt(e.x + ux / l * 10, 1, e.z + uz / l * 10); };
        G.env.update = ((prev) => function (...a) { const r = prev(...a); fix(); return r; })(G.env.update.bind(G.env)); fix(); });
      await sleep(2500); await page.screenshot({ path: path.join(SHOTS, '142-saida-livre-pista-corrida.png') });
      await ev(() => { const G = window.__G; if (G.player.vehicle) MBD.leaveCar(true); });
    }

    const novErrs = await ev(() => (MBD.nov && MBD.nov().errs) || []);
    ok(errs.length === 0 && novErrs.length === 0, VP + 'zero erros de console/página ' + JSON.stringify({ errs, novErrs }));
    await b.close();
  }
  console.log(fails.length ? 'FAIL (' + fails.length + ')' : 'PASS');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
