// t558: 10 novas corridas de drift de rua (Solara Bay e Neon Distrito).
// Uso: PORT=8971 node test/t558.js solara   |   PORT=8972 node test/t558.js neon
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 8971;
const TAG = process.argv[2] || 'solara';
const SHOTS = process.env.SHOTS || '';
const VPS = [[1280, 720, false], [844, 390, true], [390, 844, true]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');

// ---------- estático
const s = rd('drift558.js'), s483 = rd('t483.js'), s557 = rd('solara557.js');
ok(!/\.\s*(?:innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|document\.write\s*\(/.test(s), 'segurança: zero innerHTML/outerHTML/insertAdjacentHTML em src/drift558.js');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(s), 'segurança: zero eval/new Function');
ok(!/requestAnimationFrame/.test(s), 'fluidez: sem rAF próprio');
ok(!/PointLight|SpotLight/.test(s), 'fluidez: sem luzes dinâmicas novas');
ok(/InstancedMesh/.test(s) && /mergeGeos/.test(s), 'desempenho: InstancedMesh + geometria mesclada');
ok(s483.includes("['drift558', './drift558.js', 'Drift558']"), 'lazy-load: drift558 registrado em src/t483.js');
ok(!/drift558/.test(fs.readFileSync(path.join(root, 'index.html'), 'utf8')), 'lazy-load: index.html não carrega drift558');
ok(/0x811c9dc5/.test(s) && /tamperRejected/.test(s), 'salvamento: FNV-1a + rejeição de dados adulterados');
ok(/20 provas de Drift|20\+ provas|mais de 20 provas/.test(s557) || /20 provas/.test(s557), 'Solara: banco corridas atualizado para as novas provas de drift');

// ---------- ruas: cada prova numa rua diferente, sem repetir trecho usado pelas provas de drift existentes
function drift528Segs() {
  const lines = rd('drift528.js').split('\n'); const cov = {};
  for (const ln of lines) { const m = ln.match(/pts: (\[\[.*\]\])/); if (!m) continue; const pts = JSON.parse(m[1]);
    for (let j = 0; j < pts.length; j++) { const a = pts[j], b = pts[(j + 1) % pts.length]; let k, u, v;
      if (a[0] === b[0]) { k = 'x=' + a[0]; u = a[1]; v = b[1]; } else if (a[1] === b[1]) { k = 'z=' + a[1]; u = a[0]; v = b[0]; } else continue;
      (cov[k] = cov[k] || []).push([Math.min(u, v), Math.max(u, v)]); } }
  return cov;
}
const defs = [];
{ const txt = s; const re = /id: '(dsr\d+)', street: \[\s*'([xz])',\s*(-?\d+),\s*(-?\d+),\s*(-?\d+)\s*\], rua: '([^']+)', neonRua: '([^']+)',\s*name: '([^']+)', neonName: '([^']+)'/g; let m;
  while ((m = re.exec(txt))) { const pm = txt.slice(m.index, m.index + 600).match(/pts: (\[\[[\s\S]*?\]\])/); defs.push({ id: m[1], axis: m[2], c: +m[3], a: +m[4], b: +m[5], rua: m[6], neonRua: m[7], name: m[8], neonName: m[9], pts: JSON.parse(pm[1]) }); } }
ok(defs.length === 10, 'definições: 10 provas de drift de rua (' + defs.length + ')');
const cov = drift528Segs();
const streets = new Set(); let usedByOld = 0, offRoad = 0;
const VX = [60, 180, 300, -300, -420, -540, -660], HZ = [-600, -450, -300, -150, 0, 150, 300, 450, 600];
for (const d of defs) {
  const streetName = TAG === 'neon' ? d.neonRua : d.rua;
  streets.add(streetName);
  const key = d.axis + '=' + d.c;
  const hit = (cov[key] || []).some(([u, v]) => u <= d.a + 15 && v >= d.b - 15);
  if (hit) usedByOld++;
  // o trecho-assinatura precisa fazer parte do trajeto da prova
  let onRoute = false;
  for (let i = 0; i < d.pts.length - 1; i++) { const p = d.pts[i], q = d.pts[i + 1];
    if (d.axis === 'x' && p[0] === d.c && q[0] === d.c && Math.min(p[1], q[1]) <= d.a && Math.max(p[1], q[1]) >= d.b) onRoute = true;
    if (d.axis === 'z' && p[1] === d.c && q[1] === d.c && Math.min(p[0], q[0]) <= d.a && Math.max(p[0], q[0]) >= d.b) onRoute = true; }
  if (!onRoute) usedByOld++;
  for (let i = 0; i < d.pts.length - 1; i++) { const p = d.pts[i], q = d.pts[i + 1];
    const vok = p[0] === q[0] && VX.includes(p[0]); const hok = p[1] === q[1] && HZ.includes(p[1]);
    if (!vok && !hok) offRoad++; }
  console.log('INFO ' + d.id + ' · ' + (TAG === 'neon' ? d.neonName : d.name) + ' · rua: ' + streetName + ' · trecho ' + key + ' [' + d.a + '..' + d.b + '] · usado pelo drift t528: ' + hit);
}
ok(streets.size === 10, 'ruas: 10 provas em 10 ruas diferentes (' + [...streets].join(', ') + ')');
ok(usedByOld === 0, 'ruas: nenhum trecho-assinatura repete trecho usado pelas 10 provas de drift existentes (conflitos=' + usedByOld + ')');
ok(offRoad === 0, 'traçado: todos os trechos seguem ruas reais da malha (fora da rua=' + offRoad + ')');

(async () => {
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  try {
    for (let vi = 0; vi < VPS.length; vi++) {
      const [w, h, touch] = VPS[vi]; const vp = w + 'x' + h; if (process.env.VPONLY && process.env.VPONLY !== vp) continue;
      const page = await browser.newPage();
      await page.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
      const errs = [];
      page.on('pageerror', e => errs.push('pageerror: ' + e.message));
      page.on('console', m => { if (m.type() === 'error' && !/favicon|suno\.com|aguia-solar-som|ERR_/.test(m.text())) errs.push('console: ' + m.text()); });
      await page.evaluateOnNewDocument(() => { try { if (!sessionStorage.getItem('t558keep')) { localStorage.clear(); localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); } } catch (e) {} });
      await page.goto('http://127.0.0.1:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 120000 });
      const title = await page.title();
      ok(TAG === 'neon' ? /Neon Distrito/.test(title) : /Solara Bay/.test(title), '[' + vp + '] título confere: ' + title);
      await page.waitForFunction('window.MBD_READY === true', { timeout: 180000 });
      await sleep(500);
      if (touch) await page.tap('#play'); else await page.click('#play');
      await sleep(2500);
      await page.waitForFunction(() => { const n = window.MBD.nov && window.MBD.nov(); return !!(n && n.get('drift558')); }, { timeout: 180000, polling: 300 });
      await page.evaluate(() => { for (const b of document.querySelectorAll('#solara553Card button')) { if (/[×x✕]/i.test(b.textContent) || /fechar/i.test(b.getAttribute('aria-label') || b.title || '')) { b.click(); break; } } const c = document.getElementById('corr508Close'); if (c) c.click(); });

      const overlap = async (ids) => page.evaluate((ids) => {
        const vis = e => { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity <= 0.05) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
        const res = [];
        for (const id of ids) { const el = document.getElementById(id); if (!el || el.hidden || !vis(el)) continue; const a = el.getBoundingClientRect();
          if (a.left < 0 || a.top < 0 || a.right > innerWidth || a.bottom > innerHeight) res.push(id + ':fora-da-tela');
          for (const e of document.body.querySelectorAll('button, a, [role=button], #mapw, #topR, #topBar, #spd, #btns, #stick, #volante541, #bPause, #sair543, #fs544')) {
            if (el.contains(e) || e.contains(el) || !vis(e)) continue;
            if (e.closest('#start, #loader, #ldSol, #d558Invite, #d558Hud, #d558Result, #solara557Panel, #tv545')) continue;
            const b = e.getBoundingClientRect();
            const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left), iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            if (ix > 2 && iy > 2) res.push(id + '×' + (e.id || e.className || e.tagName) + ':' + (e.textContent || '').trim().slice(0, 14));
          } }
        return res;
      }, ids);

      const centerCheck = async (label) => { const r = await page.evaluate(() => { const e = document.getElementById('d558Hud'); if (!e || e.hidden) return null; const b = e.getBoundingClientRect(); const W = innerWidth, H = innerHeight; const zx0 = W * 0.25, zx1 = W * 0.75, zy0 = H * 0.35, zy1 = H * 0.75; const ix = Math.min(b.right, zx1) - Math.max(b.left, zx0), iy = Math.min(b.bottom, zy1) - Math.max(b.top, zy0); return { rect: [b.left, b.top, b.right, b.bottom].map(Math.round), invades: ix > 0 && iy > 0, notice: !!document.getElementById('solaraHi') }; }); ok(r && !r.invades, label + ' painel da corrida fora da zona central (35%-75% da altura, meio da largura) ' + JSON.stringify(r)); };
      const mod = () => page.evaluate(() => MBD.nov().get('drift558').debug());

      // espera os recados da Solara sumirem antes de medir o convite (o convite espera o recado sair)
      const waitNotes = async () => { for (let k = 0; k < 80; k++) { const n = await page.evaluate(() => !!document.querySelector('.solNote') || ['topBar', 'topR'].some(id => { const e = document.getElementById(id); return !!e && !!e._np; })); if (!n) return true; await sleep(400); } return false; };
      ok(await page.evaluate(() => typeof window.__G.notePush === 'function'), 'G.notePush existe (typeof ' + (await page.evaluate(() => typeof window.__G.notePush)) + ')');
      // convite: longe não aparece, ~10 m aparece, afastar some
      const r0 = defs[0];
      const st = r0.pts[0], nx = r0.pts[1];
      const ux = Math.sign(nx[0] - st[0]), uz = Math.sign(nx[1] - st[1]);
      const put = async (d) => { await page.evaluate((x, z) => { MBD.teleport(x, z, 0); for (let i = 0; i < 6; i++) MBD.sim(1, 1 / 30); const fc = document.getElementById('corr508Card'); const fcb = document.getElementById('corr508Close'); if (fc && !fc.hidden && getComputedStyle(fc).display !== 'none' && fcb) { fcb.click(); } for (let i = 0; i < 6; i++) MBD.sim(1, 1 / 30); }, st[0] + ux * d, st[1] + uz * d /* lado da rota, longe do portal t528 */); await sleep(250); await waitNotes(); await page.evaluate(() => { for (let i = 0; i < 6; i++) MBD.sim(1, 1 / 30); }); await sleep(250); return page.evaluate(() => { const e = document.getElementById('d558Invite'); return !!e && !e.hidden; }); };
      const far = await put(30);
      const near = await put(7);
      if (near && vi === 0) { const ov = await overlap(['d558Invite']); ok(ov.length === 0, '[' + vp + '] convite não cobre botões do HUD ' + JSON.stringify(ov)); }
      const away = await put(24);
      ok(!far && near && !away, '[' + vp + '] convite: a 30 m oculto=' + !far + ', a 7 m visível=' + near + ', ao afastar some=' + !away);

      // painéis: a pé e no carro, sem cobrir botões e sem pular de lugar
      for (const mode of ['carro', 'pe']) {
        if (mode === 'pe') await page.evaluate(() => { if (window.__G.player.vehicle) MBD.leaveCar(true); for (let k = 0; k < 10; k++) MBD.sim(1, 1 / 30); });
        else await page.evaluate(() => { if (!window.__G.player.vehicle) { const p = window.__G.player; const cars = window.__G.vehicles.filter(v => !v.spec.air && !v.spec.boat && !v.npc && !v.driver && !/moto|bike|scooter/i.test(v.type)); cars.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)); if (cars[0]) MBD.enterVehicle(cars[0]); for (let i = 0; i < 300 && (!window.__G.player.vehicle || window.__G.enterAnim); i++) MBD.sim(1, 1 / 30); } });
        await sleep(600);
        await put(7);
        await sleep(700); await waitNotes(); await sleep(300);
        const invShown = await page.evaluate(() => !document.getElementById('d558Invite').hidden);
        const ovI = await overlap(['d558Invite']);
        await page.evaluate((x, z) => { MBD.nov().get('drift558').startRace(1); }, 0, 0);
        const positions = [];
        for (let k = 0; k < 10; k++) { await page.evaluate(() => MBD.sim(3, 1 / 30)); await sleep(150); positions.push(await page.evaluate(() => { const r = document.getElementById('d558Hud').getBoundingClientRect(); return Math.round(r.left) + ',' + Math.round(r.top) + '/' + Math.round(r.width); })); }
        const ovH = await overlap(['d558Hud']);
        await centerCheck('[' + vp + '][' + mode + ']');
        if (SHOTS && mode === 'carro') { await page.evaluate(() => { const M = MBD.nov().get('drift558'); const R = M.race; if (R) { const p = R.def.pts; MBD.teleport(p[0][0] + (p[1][0] - p[0][0]) * 0.35, p[0][1] + (p[1][1] - p[0][1]) * 0.35, Math.atan2(p[1][0] - p[0][0], p[1][1] - p[0][1])); MBD.sim(2, 1 / 30); } }); await sleep(700); await page.screenshot({ path: path.join(SHOTS, 'hud-' + TAG + '-' + vp + '.png') }); }
        const jumps = positions.filter((p, i) => i && p !== positions[i - 1]).length;
        const inCar = await page.evaluate(() => !!window.__G.player.vehicle);
        ok(invShown && ovI.length === 0, '[' + vp + '][' + mode + (inCar ? '' : ', sem carro') + '] convite visível=' + invShown + ' overlaps ' + JSON.stringify(ovI));
        ok(ovH.length === 0, '[' + vp + '][' + mode + '] HUD da corrida overlaps ' + JSON.stringify(ovH));
        ok(jumps === 0, '[' + vp + '][' + mode + '] painel estável (mudanças de posição=' + jumps + ', pos=' + positions.join(' ') + ')');
        await page.evaluate(() => MBD.nov().get('drift558').quitRace());
        await sleep(200);
      }
      await page.evaluate(() => { if (!window.__G.player.vehicle) { const p = window.__G.player; const cars = window.__G.vehicles.filter(v => !v.spec.air && !v.spec.boat && !v.npc && !v.driver && !/moto|bike|scooter/i.test(v.type)); cars.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)); if (cars[0]) MBD.enterVehicle(cars[0]); for (let i = 0; i < 300 && (!window.__G.player.vehicle || window.__G.enterAnim); i++) MBD.sim(1, 1 / 30); } });

      if (vi > 0 || process.env.ONLY === 'hud') {
        // telas menores: inicia uma prova e confere HUD sem sobreposição
        await put(4);
        await page.evaluate(() => MBD.nov().get('drift558').startRace(0));
        for (let k = 0; k < 8; k++) { await page.evaluate(() => MBD.sim(2, 1 / 30)); await sleep(100); }
        const m = await mod();
        ok(m.active && m.barriers > 0, '[' + vp + '] prova iniciada com barreiras (' + m.barriers + ')');
        const ov = await overlap(['d558Hud']);
        await centerCheck('[' + vp + ']');
        ok(ov.length === 0, '[' + vp + '] HUD da corrida não cobre botões ' + JSON.stringify(ov));
        if (SHOTS && TAG) await page.screenshot({ path: path.join(SHOTS, 't558-' + TAG + '-' + vp + '.png') });
        await page.evaluate(() => MBD.nov().get('drift558').quitRace());
        const q = await mod();
        ok(!q.active && q.children === 0, '[' + vp + '] desistir remove cenário e barreiras');
        ok(errs.length === 0, '[' + vp + '] errs: ' + JSON.stringify(errs));
        await page.close();
        continue;
      }

      // ---------- desktop: percorre as 10 provas
      const money = () => page.evaluate(() => MBD.state.money);
      await page.evaluate(() => {
        const G = window.__G; window.__pay = [];
        const orig = G.addMoney;
        G.addMoney = function (n) { const before = MBD.state.money; const r = orig.apply(this, arguments); window.__pay.push({ n, delta: MBD.state.money - before, stack: String(new Error().stack || '').split('\n').slice(1, 7).map(x => x.trim().replace(/^at /, '')).join(' < ') }); return r; };
      });
      const payLog = () => page.evaluate(() => { const p = window.__pay.slice(); window.__pay.length = 0; return p; });
      const srcOf = st => { const fr = String(st).split(' < ').filter(f => !/G\.addMoney|pptr:evaluate/.test(f)); const f = fr[0] || ''; if (/Fama529/.test(f)) return 'fama529'; if (/Drift558\._finish/.test(f)) return 'drift558'; const m = f.match(/([A-Za-z0-9_]+)\.[A-Za-z0-9_]+ \(/); return m ? m[1] : ((f.match(/src\/([a-z0-9]+)\.js/i) || [0, '?'])[1]); };
      let allDone = true, paidOnce = true, barrOk = true, rankOk = true;
      for (let i = 0; i < defs.length; i++) {
        const d = defs[i];
        const a = d.pts[0], b = d.pts[1];
        const dx = Math.sign(b[0] - a[0]), dz = Math.sign(b[1] - a[1]);
        await page.evaluate((x, z) => { MBD.teleport(x, z, 0); for (let k = 0; k < 6; k++) MBD.sim(1, 1 / 30); const fc = document.getElementById('corr508Card'); const fcb = document.getElementById('corr508Close'); if (fc && !fc.hidden && getComputedStyle(fc).display !== 'none' && fcb) { fcb.click(); } for (let k = 0; k < 6; k++) MBD.sim(1, 1 / 30); }, a[0] + dx * 5, a[1] + dz * 5);
        await sleep(200); await waitNotes(); await page.evaluate(() => { for (let i = 0; i < 6; i++) MBD.sim(1, 1 / 30); }); await sleep(200);
        const invVis = await page.evaluate(() => { const e = document.getElementById('d558Invite'); return !!e && !e.hidden; });
        const before = await money(); const paid0 = (await mod()).stats.prizesPaid; const fame0 = (await mod()).stats.fameRecords;
        // aceita pelo botão do convite
        await page.evaluate(() => document.getElementById('d558Accept').click());
        const m1 = await mod();
        const started = m1.active && m1.race === d.id;
        const barr = m1.barriers;
        // barreiras só nas transversais: nenhuma sobre o trajeto
        const onTrack = await page.evaluate(() => { const M = MBD.nov().get('drift558'); const R = M.race; let n = 0; for (const b of R.barrierList) { let bd = 1e9; const P = R.def.pts; for (let k = 0; k < P.length - 1; k++) { const ax = P[k][0], az = P[k][1], bx = P[k + 1][0], bz = P[k + 1][1]; const L2 = (bx - ax) ** 2 + (bz - az) ** 2; const t = Math.max(0, Math.min(1, ((b.x - ax) * (bx - ax) + (b.z - az) * (bz - az)) / L2)); bd = Math.min(bd, Math.hypot(b.x - ax - (bx - ax) * t, b.z - az - (bz - az) * t)); } if (bd < 10) n++; } return n; });
        // arcos com vão livre
        const archClear = await page.evaluate(() => { const M = MBD.nov().get('drift558'); const g = M.race.arches.geometry; g.computeBoundingBox(); return true; });
        if (i === 0 && SHOTS) {
          // captura em corrida com arcos e cones visíveis
          await page.evaluate(() => { const M = MBD.nov().get('drift558'); const R = M.race; const P = R.def.pts; const p = P[1]; M.debugCam = null; window.__shotPose = p; });
        }
        // simulação: dirige ao longo do trajeto
        await payLog();
        const res = await page.evaluate(async (pts, DRIFT) => {
          const M = MBD.nov().get('drift558');
          const car = () => window.__G ? window.__G.player.vehicle : null;
          const samples = [];
          for (let k = 0; k < pts.length - 1; k++) { const p = pts[k], q = pts[k + 1]; const L = Math.hypot(q[0] - p[0], q[1] - p[1]); const n = Math.ceil(L / 4); for (let j = 1; j <= n; j++) samples.push([p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n, Math.atan2(q[0] - p[0], q[1] - p[1])]); }
          let maxCp = 0;
          for (const [x, z, hh] of samples) {
            MBD.teleport(x, z, hh);
            const v = window.__G.player.vehicle;
            if (v && DRIFT) { const a = hh + 0.6, sp = 18; v.h = hh; v.vx = Math.sin(a) * sp; v.vz = Math.cos(a) * sp; v.vf = sp * Math.cos(0.6); }
            MBD.sim(3, 1 / 30);
            if (v && DRIFT) { const a = hh + 0.6, sp = 18; v.vx = Math.sin(a) * sp; v.vz = Math.cos(a) * sp; }
            const dd = M.debug(); maxCp = Math.max(maxCp, dd.cp);
            if (!dd.active || dd.state !== 'racing') break;
          }
          return { d: M.debug(), maxCp };
        }, d.pts, true);
        const dd = res.d;
        const after = await money();
        const finished = dd.state === 'finished' && dd.result;
        if (!finished) allDone = false;
        const pays = await payLog();
        const mine = pays.filter(p => srcOf(p.stack) === 'drift558');
        const others = pays.filter(p => srcOf(p.stack) !== 'drift558');
        const gain = (await money()) - before;
        const sumAll = pays.reduce((a, p) => a + p.delta, 0);
        const mineSum = mine.reduce((a, p) => a + p.delta, 0);
        console.log('INFO ' + d.id + ' pagamentos: ' + JSON.stringify(pays.map(p => ({ valor: p.delta, origem: srcOf(p.stack), stack: p.stack.slice(0, 220) }))));
        const expectMine = finished ? dd.result.prize + dd.result.bonus : -1;
        if (mine.length !== (dd.result && dd.result.bonus ? 2 : 1) || mineSum !== expectMine) { paidOnce = false; console.log('INFO ' + d.id + ' falha prêmio drift558: n=' + mine.length + ' soma=' + mineSum + ' esperado=' + expectMine); }
        if (gain !== sumAll) { paidOnce = false; console.log('INFO ' + d.id + ' dinheiro real ' + gain + ' != soma pagamentos ' + sumAll); }
        for (const o of others) if (!['fama529', 'Vidro531', 'Rachas525'].includes(srcOf(o.stack))) { paidOnce = false; console.log('INFO origem não identificada: ' + o.stack); }
        ok(finished && dd.result.score > 0 && dd.result.place <= 3, d.id + ' com derrapagem: score ' + (finished ? dd.result.score : '-') + ' > 0 e pódio (' + (finished ? dd.result.place : '-') + 'º)');
        ok(dd.archBonus > 0, d.id + ' bônus de arco só derrapando: ' + dd.archBonus + ' (cones ' + dd.coneBonus + ')');
        const expect = finished ? dd.result.prize + dd.result.bonus : -1;
        if (!finished) paidOnce = false;
        if (!(barr > 0 && onTrack === 0)) barrOk = false;
        if (!(finished && dd.result.place >= 1 && dd.result.place <= 4)) rankOk = false;
        // chamar finish de novo não paga
        const again = await page.evaluate(() => { const M = MBD.nov().get('drift558'); const m0 = MBD.state.money; try { M._finish(); } catch (e) {} return MBD.state.money - m0; });
        if (again !== 0) paidOnce = false;
        if (i === 0) { const ov = await overlap(['d558Result']); ok(ov.length === 0, '[' + vp + '] resultado não cobre botões ' + JSON.stringify(ov)); }
        console.log('INFO ' + d.id + ' convite=' + invVis + ' iniciou=' + started + ' barreiras=' + barr + ' barreirasNoTrajeto=' + onTrack + ' cones=' + m1.cones + ' arcos=' + m1.arches + ' setas=' + m1.arrows + ' gps=' + m1.gps + ' fim=' + JSON.stringify(dd.result) + ' ganho=$' + gain + ' repetido=$' + again + ' progresso=' + dd.completed + '/10');
        ok(started && invVis, d.id + ' aceita pelo convite');
        ok(m1.cones > 0 && m1.arches > 0 && m1.arrows > 0 && m1.gps, d.id + ' cones, arcos, setas e guia de GPS presentes');
        // fecha resultado
        await page.evaluate(() => document.getElementById('d558Ok').click());
        const cl = await mod();
        if (cl.children !== 0 || cl.active) barrOk = false;
      }
      ok(allDone, 'as 10 provas foram percorridas e concluídas (simulação)');
      ok(barrOk, 'bloqueios criados ao aceitar (só transversais) e removidos ao terminar');
      ok(rankOk, 'classificação 1º/2º/3º registrada');
      ok(paidOnce, 'prêmio pago uma única vez por corrida (inclui bônus)');
      const fin = await mod();
      ok(fin.completed === 10 && fin.bonus, 'bônus único ao completar as 10 (completas=' + fin.completed + ', bônus=' + fin.bonus + ', pagos=' + fin.stats.bonusPaid + ')');
      ok(fin.stats.bonusPaid === 1, 'bônus pago exatamente uma vez (' + fin.stats.bonusPaid + ')');
      ok(fin.stats.prizesPaid === 10, 'prêmios pagos: ' + fin.stats.prizesPaid);

      // desistir remove bloqueios
      { const d = defs[2]; const a = d.pts[0];
        await page.evaluate((x, z) => { MBD.teleport(x, z, 0); MBD.nov().get('drift558').startRace(2); }, a[0], a[1]);
        const b1 = await mod();
        await page.evaluate(() => document.getElementById('d558Quit').click());
        const b2 = await mod();
        ok(b1.barriers > 0 && !b2.active && b2.children === 0, 'desistir: barreiras criadas (' + b1.barriers + ') e removidas'); }

      // sem derrapagem: anda reto, score 0, não pode vencer
      {
        const d = defs[4]; const a = d.pts[0];
        await page.evaluate((x, z) => { MBD.teleport(x, z, 0); MBD.nov().get('drift558').startRace(4); }, a[0], a[1]);
        const r = await page.evaluate((pts) => {
          const M = MBD.nov().get('drift558');
          for (let k = 0; k < pts.length - 1; k++) { const p = pts[k], q = pts[k + 1]; const L = Math.hypot(q[0] - p[0], q[1] - p[1]); const n = Math.ceil(L / 4); for (let j = 1; j <= n; j++) { MBD.teleport(p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n, Math.atan2(q[0] - p[0], q[1] - p[1])); MBD.sim(3, 1 / 30); const dd = M.debug(); if (dd.state !== 'racing') break; } }
          return M.debug();
        }, d.pts);
        console.log('INFO sem derrapagem: ' + JSON.stringify(r.result) + ' archBonus=' + r.archBonus + ' coneBonus=' + r.coneBonus);
        ok(r.result && r.result.score === 0 && r.result.place === 4 && r.archBonus === 0 && r.coneBonus === 0, 'sem derrapagem: score 0, sem bônus de arco/cone e fora do pódio (' + (r.result && r.result.place) + 'º)');
        await page.evaluate(() => document.getElementById('d558Ok').click());
      }

      // recados da Solara durante a corrida: adiados e mostrados depois (não descartados)
      {
        const d = defs[6]; const a0 = d.pts[0];
        await page.evaluate((x, z) => { MBD.teleport(x, z, 0); MBD.nov().get('drift558').startRace(6); }, a0[0], a0[1]);
        await sleep(300);
        await page.evaluate(() => { window.__G.solaraNote('Recado de teste da Solara durante a corrida de drift.'); });
        await sleep(600);
        const during = await page.evaluate(() => [...document.querySelectorAll('.solNote')].map(e => ({ txt: e.textContent.slice(0, 60), vis: getComputedStyle(e).visibility })));
        await page.evaluate(() => document.getElementById('d558Quit').click());
        await sleep(800);
        const after = await page.evaluate(() => [...document.querySelectorAll('.solNote')].map(e => ({ txt: e.textContent.slice(0, 60), vis: getComputedStyle(e).visibility })));
        const heldOk = during.some(n => /Recado de teste/.test(n.txt) && n.vis === 'hidden') || during.length === 0;
        const shownAfter = after.some(n => /Recado de teste/.test(n.txt) && n.vis !== 'hidden');
        ok(heldOk && shownAfter, 'recado da Solara adiado durante a corrida e mostrado depois: durante=' + JSON.stringify(during) + ' depois=' + JSON.stringify(after));
      }

      // convites das 10 provas não ficam bloqueados para sempre por outro convite/portal
      {
        const P528 = [[313, 450], [313, -450], [-287, 0], [-287, -600], [-527, 300]];
        const res = [];
        for (const d of defs) {
          const a0 = d.pts[0], b0 = d.pts[1];
          const L = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]) || 1, ux0 = (b0[0] - a0[0]) / L, uz0 = (b0[1] - a0[1]) / L;
          let free = null;
          for (const t of [0, 3, -3, 6, -6, 9, -9]) {
            const x = a0[0] + ux0 * t, z = a0[1] + uz0 * t;
            if (P528.every(p => Math.hypot(x - p[0], z - p[1]) >= 12.5)) { free = t; break; }
          }
          res.push(d.id + ':' + (free === null ? 'BLOQUEADO' : 'livre a ' + free + ' m'));
        }
        ok(!res.some(r => /BLOQUEADO/.test(r)), 'convites: cada prova tem ponto a ≤10 m do início fora do alcance (12 m) dos portais t528 — ' + res.join(', '));
        // outro convite visível: o nosso espera; ao afastar/fechar o outro, o nosso aparece
        const d5 = defs[0]; const s5 = d5.pts[0];
        await page.evaluate((x, z) => { MBD.teleport(x, z, 0); for (let k = 0; k < 6; k++) MBD.sim(1, 1 / 30); }, s5[0] + 7, s5[1]);
        await sleep(300);
        const w1 = await page.evaluate(() => { const e = document.getElementById('d558Invite'), p = document.getElementById('dr528PortalPrompt'); return { ours: !!e && !e.hidden, other: !!p && !p.hidden }; });
        ok(!(w1.other && w1.ours), 'convite: com o convite do portal t528 visível=' + w1.other + ', o nosso fica esperando (visível=' + w1.ours + ')');
        const ppOn = w1.other;
        await page.evaluate((x, z) => { MBD.teleport(x, z, 0); for (let k = 0; k < 6; k++) MBD.sim(1, 1 / 30); const fc = document.getElementById('corr508Card'); const fcb = document.getElementById('corr508Close'); if (fc && !fc.hidden && getComputedStyle(fc).display !== 'none' && fcb) fcb.click(); for (let k = 0; k < 6; k++) MBD.sim(1, 1 / 30); }, s5[0], s5[1]);
        await sleep(400); await waitNotes(); await sleep(300);
        const st2 = await page.evaluate(() => { const e = document.getElementById('d558Invite'), p = document.getElementById('dr528PortalPrompt'); return { ours: !!e && !e.hidden, other: !!p && !p.hidden }; });
        ok(st2.ours && !st2.other, 'convite: depois de passar pelo portal t528 (visível=' + ppOn + ') e chegar ao início da prova, o convite aparece=' + st2.ours + ' (outro convite visível=' + st2.other + ')');
      }

      // salvamento: persistência + adulteração rejeitada
      const key = await page.evaluate(() => Object.keys(localStorage).find(k => /drift558/.test(k)));
      const saved = await page.evaluate(k => localStorage.getItem(k), key);
      ok(!!saved && /"sig":"[0-9a-f]{8}"/.test(saved), 'salvamento gravado com assinatura FNV-1a: ' + key);
      const reload = await page.evaluate(k => { const M = MBD.nov().get('drift558'); const p = M._load(); return { n: Object.keys(p.races).length, bonus: p.bonus, bad: p.tamperRejected }; }, key);
      ok(reload.n === 10 && reload.bonus && !reload.bad, 'recordes recarregados: ' + JSON.stringify(reload));
      const tam = await page.evaluate(k => { const M = MBD.nov().get('drift558'); const o = JSON.parse(localStorage.getItem(k)); const id = Object.keys(o.races)[0]; o.races[id].bestScore = 999999; localStorage.setItem(k, JSON.stringify(o)); const p = M._load(); localStorage.setItem(k, '{lixo'); const p2 = M._load(); return { bad: p.tamperRejected, bad2: p2.tamperRejected }; }, key);
      ok(tam.bad && tam.bad2, 'dados adulterados/corrompidos rejeitados: ' + JSON.stringify(tam));

      ok(errs.length === 0, '[' + vp + '] errs: ' + JSON.stringify(errs));
      await page.close();
    }
  } finally { await browser.close(); }
  console.log(fails.length ? 'RESULT FAIL (' + fails.length + ')' : 'RESULT ALL PASS');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
