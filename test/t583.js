// t583: 10 hologramas grandes e altos de animais típicos de Miami / Flórida em pontos estratégicos do mapa.
// Confere: 0 pedidos de holo583.js antes de Jogar (lazy via src/t483.js); 10 hologramas criados, visíveis, 10 animais distintos,
// gigantes >= 28 m; posições seguras (fora de vias, dentro de nenhum prédio, longe de largadas de corrida, heliponto, rampas,
// spawns e arena) e sem colisores novos; animação rodando com MBD.sim; orçamento (heap < 400 MB, texturas < 400);
// segurança estática (sem innerHTML/eval/new Function/URLs externas/rede); 0 erros JS. Desktop 1280x720 e celular 390x844.
// Uso: PORT=8971 node test/t583.js solara   |   PORT=8972 node test/t583.js neon
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 8971;
const TAG = process.argv[2] || 'solara';
const OUT = '/workspace/acdm71';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
let oks = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (c) oks++; else fails.push(m); };
const J = (o) => JSON.stringify(o);
const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');

// ---------- estático
const s = rd('holo583.js'), s483 = rd('t483.js');
const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const code = s.replace(/^\s*\/\/.*$/gm, '');
ok(!/\.\s*(?:innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|document\.write\s*\(/.test(code), 'segurança: sem innerHTML/outerHTML/insertAdjacentHTML em holo583.js');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(code), 'segurança: sem eval/new Function em holo583.js');
ok(!/https?:\/\//.test(code), 'segurança: sem URLs externas em holo583.js');
ok(!/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource/.test(code), 'segurança: sem chamadas de rede em holo583.js');
ok(!/addBox|addCircle|BOXES\.push/.test(code), 'sem colisores: holo583.js não registra caixas/círculos de colisão');
ok(!/PointLight|SpotLight|requestAnimationFrame/.test(code), 'desempenho: sem luzes dinâmicas e sem rAF próprio');
ok(!/\b(porra|merda|caralho|puta|foda|bosta)\b/i.test(code), 'conteúdo: sem palavrões');
ok(s483.includes("['holo583', './holo583.js', 'Holo583']"), 'lazy-load: holo583 registrado em src/t483.js');
ok(!/holo583/.test(idx), 'lazy-load: holo583 fora do index.html (0 KB inicial)');
if (TAG === 'solara') ok(!fs.existsSync(path.join(root, 'src', 'voadores559.js')), 'Solara Bay: src/voadores559.js não existe');

const ANIMALS = ['flamingo', 'golfinho', 'peixeboi', 'tartaruga', 'pelicano', 'jacare', 'iguana', 'garca', 'pantera', 'arraia'];
const VPS = [[1280, 720, false], [390, 844, true]];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
  const page = await b.newPage();
  const errs = [];
  let holoReqs = [], playing = false;
  page.on('request', r => { if (/holo583\.js/.test(r.url())) holoReqs.push(playing ? 'depois' : 'antes'); });
  page.on('pageerror', e => { errs.push(e.message); console.log('PAGEERR', e.message); });
  page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource|ERR_/.test(m.text())) { errs.push(m.text()); console.log('CONSOLE', m.text()); } });
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); } catch (e) {} });
  const ev = (f, ...a) => page.evaluate(f, ...a);

  for (const [w, h, mob] of VPS) {
    const VP = w + 'x' + h, L = TAG + ' ' + VP;
    holoReqs = []; playing = false;
    await page.setViewport({ width: w, height: h, isMobile: mob, hasTouch: mob, deviceScaleFactor: 1 });
    await page.goto('http://127.0.0.1:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 240000 });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 400000 });
    await sleep(2500);
    const title = await page.title();
    ok(TAG === 'neon' ? /Neon/i.test(title) : /Solara Bay/i.test(title), L + ' título certo: ' + title);
    const perfRes = await ev(() => performance.getEntriesByType('resource').filter(e => /holo583/.test(e.name)).length);
    ok(holoReqs.filter(x => x === 'antes').length === 0 && perfRes === 0, L + ' 0 pedidos de holo583.js antes de Jogar');

    playing = true;
    await ev(() => { MBD.home().data.intro = true; });
    await page.click('#play');
    await page.waitForFunction('MBD.nov() && MBD.nov().get("holo583") && MBD.nov().loaded', { timeout: 400000 });
    await sleep(2500);
    ok(holoReqs.includes('depois'), L + ' holo583.js carregado depois de Jogar');

    const r = await ev(async () => {
      const W = await import('/src/world.js');
      const N = MBD.nov(), H = N.get('holo583'), G = N.get('re513').G;
      const boxesBefore = W.BOXES.length;
      const info = H.inspect();
      // segurança das posições
      const starts = [];
      try { for (const st of G.missions.starts) starts.push({ n: st.name, x: st.x, z: st.z }); } catch (e) {}
      const ramps = [];
      const push = (v) => { if (Array.isArray(v)) for (const q of v) { const p = q && (q.position || q); if (p && typeof p.x === 'number') ramps.push([p.x, p.z]); } };
      for (const k of ['rampas', 'agua523', 'rachas525', 'monster530']) { const p = N.get(k); if (!p) continue; push(p.ramps); push(p.freeRamps); push(p.raceRamps); }
      const spawns = [...W.SPAWNS.parked, ...W.SPAWNS.boats, ...W.SPAWNS.taxiStands];
      const checks = info.items.map(it => {
        const rd = W.roadAt(it.x, it.z);
        let inside = false; for (const bb of W.BOXES) { if (bb.off || bb.boatOnly) continue; if (it.x >= bb.x0 && it.x <= bb.x1 && it.z >= bb.z0 && it.z <= bb.z1) inside = true; }
        const dStart = Math.min(...starts.map(s => Math.hypot(s.x - it.x, s.z - it.z)));
        const dRamp = ramps.length ? Math.min(...ramps.map(p => Math.hypot(p[0] - it.x, p[1] - it.z))) : 999;
        const dSpawn = Math.min(...spawns.map(s => Math.hypot(s.x - it.x, s.z - it.z)));
        const dHeli = Math.hypot(416 - it.x, -200 - it.z);
        const inArena = it.x > -858 && it.x < -690 && it.z > 186 && it.z < 374;
        const onBridge = W.onBridge(it.x, it.z), onPier = !!W.onPier(it.x, it.z);
        return { id: it.id, roadGap: +(rd.d - rd.seg.w).toFixed(1), inside, dStart: +dStart.toFixed(0), dRamp: +dRamp.toFixed(0), dSpawn: +dSpawn.toFixed(0), dHeli: +dHeli.toFixed(0), inArena, onBridge, onPier };
      });
      // passagem livre: colisão num ponto do holograma não muda (sem colisor)
      const pass = info.items.map(it => { const p = { x: it.x, z: it.z }; const hit = W.collide(p, 0.6); return hit ? 1 : 0; });
      // visível na tela a partir de um ponto de vista próximo
      const cam = MBD.cam();
      return { info, checks, pass, boxesBefore, heap: performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null, tex: G.renderer.info.memory.textures, novErrs: N.errs, camOk: !!cam };
    });
    const items = r.info.items;
    ok(r.info.count === 10 && items.length === 10, L + ' 10 hologramas criados (' + r.info.count + ')');
    ok(items.every(i => i.visible), L + ' todos visíveis');
    const ids = items.map(i => i.id).sort();
    ok(J(ids) === J([...ANIMALS].sort()), L + ' 10 animais distintos ' + J(items.map(i => i.nome)));
    const giants = items.filter(i => i.h >= 28);
    ok(giants.length >= 3, L + ' hologramas gigantes (>= 28 m): ' + giants.map(i => i.nome + ' ' + i.h + ' m').join(', '));
    ok(items.every(i => i.h >= 14 && i.h <= 55), L + ' alturas entre 14 e 55 m ' + J(items.map(i => i.h)));
    const bad = r.checks.filter(c => c.roadGap < 4 || c.inside || c.dStart < 30 || c.dRamp < 15 || c.dSpawn < 10 || c.dHeli < 30 || c.inArena || c.onBridge || c.onPier);
    ok(bad.length === 0, L + ' posições seguras (fora de vias/prédios/pontes/píeres, longe de largadas, rampas, spawns, heliponto e arena) ' + J(bad.length ? bad : r.checks));
    ok(r.pass.every(v => v === 0), L + ' sem colisor no feixe: dá para passar pelo centro de cada holograma ' + J(r.pass));

    // animação com MBD.sim
    const a0 = await ev(() => MBD.nov().get('holo583').inspect());
    await ev(() => MBD.sim(45, 1 / 30));
    const a1 = await ev(() => MBD.nov().get('holo583').inspect());
    const moved = a1.items.filter((it, i) => Math.abs(it.figY - a0.items[i].figY) > 1e-3 || Math.abs(it.figRy - a0.items[i].figRy) > 1e-3 || Math.abs(it.ringRy - a0.items[i].ringRy) > 1e-3).length;
    ok(a1.frames > a0.frames && moved === 10, L + ' animação rodando com MBD.sim (frames ' + a0.frames + ' -> ' + a1.frames + ', ' + moved + '/10 animados)');

    ok(r.heap == null || r.heap < 400, L + ' heap ' + (r.heap == null ? 'n/d' : r.heap.toFixed(1) + ' MB') + ' < 400 MB');
    ok(r.tex < 400, L + ' texturas ' + r.tex + ' < 400');
    ok(r.novErrs.length === 0, L + ' novidades.errs vazio ' + J(r.novErrs));

    // capturas bem enquadradas: câmera perto, olhando para hologramas gigantes
    const hour = TAG === 'neon' ? 22 : 17.6;
    const views = mob
      ? [['pantera', [-345, 12, -30], [-398, 28, -78]], ['flamingo', [330, 10, 100], [366, 24, 60]]]
      : [['pantera', [-330, 14, -20], [-398, 26, -78]], ['flamingo', [318, 12, 112], [366, 22, 60]], ['golfinho', [420, 8, -200], [480, 20, -240]]];
    for (const [nm, cp, lp] of views) {
      await ev((cp, lp, hour) => {
        MBD.setHour(hour);
        const il = MBD.nov().get('ilhas509');
        if (!il._origCam583) il._origCam583 = il.cam ? il.cam.bind(il) : null;
        il.cam = (c) => { c.position.set(cp[0], cp[1], cp[2]); c.lookAt(lp[0], lp[1], lp[2]); return true; };
        MBD.sim(3, 1 / 30);
      }, cp, lp, hour);
      await sleep(700);
      const file = OUT + '/' + TAG + '-' + nm + (mob ? '-cel' : '') + '-t583.png';
      await page.screenshot({ path: file });
      if (!mob && nm === 'pantera') fs.copyFileSync(file, OUT + '/' + TAG + '-hologramas.png');
      if (mob && nm === 'pantera') fs.copyFileSync(file, OUT + '/' + TAG + '-hologramas-celular.png');
    }
    await ev(() => { const il = MBD.nov().get('ilhas509'); if (il._origCam583) il.cam = il._origCam583; });
  }
  ok(errs.length === 0, TAG + ' 0 erros JS ' + J(errs));
  console.log((fails.length ? 'FAIL' : 'PASS') + ' t583 ' + TAG + ' (' + oks + ' OK, ' + fails.length + ' falhas)');
  await b.close();
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.log('FAIL t583', e && e.stack || e); process.exit(1); });
