// t584: Prédios 3D da praia, torres altas de luxo envidraçadas e apartamentos 3D mobiliados na rota do ônibus de 3 andares.
// Confere: 0 pedidos de predios584.js antes de Jogar (lazy via src/t483.js); janelas-vitrine 3D com interiores ao longo das 4 pernas
// da rota do ônibus (>= 3 variações distintas, aqui 5); prédios da beira da praia com varandas de vidro, brises e terraços;
// torres altas com fachada envidraçada, montantes em relevo e salas de luxo (4 variações); sem colisores novos e nada sobre a
// pista do ônibus/ruas; orçamento (heap < 400 MB, texturas < 400); segurança estática; 0 erros JS. Desktop 1280x720 e celular 390x844.
// Uso: PORT=8971 node test/t584.js solara   |   PORT=8972 node test/t584.js neon
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 8971;
const TAG = process.argv[2] || 'solara';
const OUT = '/workspace/acdm55';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
let oks = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (c) oks++; else fails.push(m); };
const J = (o) => JSON.stringify(o);
const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');

// ---------- estático
const s = rd('predios584.js'), s483 = rd('t483.js');
const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const code = s.replace(/^\s*\/\/.*$/gm, '');
ok(!/\.\s*(?:innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|document\.write\s*\(/.test(code), 'segurança: sem innerHTML/outerHTML/insertAdjacentHTML em predios584.js');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(code), 'segurança: sem eval/new Function em predios584.js');
ok(!/https?:\/\//.test(code), 'segurança: sem URLs externas em predios584.js');
ok(!/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|import\s*\(/.test(code), 'segurança: sem chamadas de rede em predios584.js');
ok(!/addBox|addCircle|BOXES\.push/.test(code), 'sem colisores: predios584.js não registra caixas/círculos de colisão');
ok(!/PointLight|SpotLight|requestAnimationFrame/.test(code), 'desempenho: sem luzes dinâmicas e sem rAF próprio');
ok(/InstancedMesh/.test(code), 'desempenho: usa InstancedMesh / geometrias compartilhadas');
ok(!/\b(porra|merda|caralho|puta|foda|bosta)\b/i.test(code), 'conteúdo: sem palavrões');
ok(s483.includes("['predios584', './predios584.js', 'Predios584']"), 'lazy-load: predios584 registrado em src/t483.js');
ok(!/predios584/.test(idx), 'lazy-load: predios584 fora do index.html (0 KB inicial)');
if (TAG === 'solara') ok(!fs.existsSync(path.join(root, 'src', 'voadores559.js')), 'Solara Bay: src/voadores559.js não existe');

const VPS = [[1280, 720, false], [390, 844, true]];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
  const page = await b.newPage();
  const errs = [];
  let reqs = [], playing = false;
  page.on('request', r => { if (/predios584\.js/.test(r.url())) reqs.push(playing ? 'depois' : 'antes'); });
  page.on('pageerror', e => { errs.push(e.message); console.log('PAGEERR', e.message); });
  page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource|ERR_/.test(m.text())) { errs.push(m.text()); console.log('CONSOLE', m.text()); } });
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); } catch (e) {} });
  const ev = (f, ...a) => page.evaluate(f, ...a);

  for (const [w, h, mob] of VPS) {
    const VP = w + 'x' + h, L = TAG + ' ' + VP;
    reqs = []; playing = false;
    await page.setViewport({ width: w, height: h, isMobile: mob, hasTouch: mob, deviceScaleFactor: 1 });
    await page.goto('http://127.0.0.1:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 240000 });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 400000 });
    await sleep(2500);
    const title = await page.title();
    ok(TAG === 'neon' ? /Neon/i.test(title) : /Solara Bay/i.test(title), L + ' título certo: ' + title);
    const perfRes = await ev(() => performance.getEntriesByType('resource').filter(e => /predios584/.test(e.name)).length);
    ok(reqs.filter(x => x === 'antes').length === 0 && perfRes === 0, L + ' 0 pedidos de predios584.js antes de Jogar');

    playing = true;
    await ev(() => { MBD.home().data.intro = true; });
    await page.click('#play');
    await page.waitForFunction('MBD.nov() && MBD.nov().get("predios584") && MBD.nov().loaded', { timeout: 400000 });
    await sleep(2500);
    ok(reqs.includes('depois'), L + ' predios584.js carregado depois de Jogar');

    const r = await ev(async () => {
      const W = await import('/src/world.js');
      const O = await import('/src/onibus507.js');
      const N = MBD.nov(), P = N.get('predios584'), G = N.get('re513').G;
      const info = P.inspect();
      // geometria real: cada variação de apartamento tem profundidade (extensão em z) e muitos vértices (móveis 3D)
      const depth = (name) => { const m = P.root.getObjectByName(name); if (!m) return null; m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox; return { z: +(bb.max.z - bb.min.z).toFixed(2), verts: m.geometry.attributes.position.count, n: m.count }; };
      const apt = [0, 1, 2, 3, 4].map(v => depth('apt584_' + v));
      const lux = [0, 1, 2, 3].map(v => depth('lux584_' + v));
      const meshes = ['varandas584', 'guardaCorpo584', 'brises584', 'terracos584', 'montantes584', 'travessas584', 'vidroTorre584', 'coroa584'].map(n => { const m = P.root.getObjectByName(n); return [n, m ? m.count : 0]; });
      // cobertura da rota: amostras a cada 10 m; cada amostra coberta se há janela 3D / sala de luxo a menos de 60 m
      const pts = [];
      P.root.updateMatrixWorld(true);
      const m4 = new G.scene.constructor === Object ? null : null;
      const M = (await import('three')).Matrix4, V = (await import('three')).Vector3;
      const mm = new M(), v = new V();
      for (const m of P.meshes) { if (!/^(apt584_|lux584_)/.test(m.name)) continue; for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, mm); v.setFromMatrixPosition(mm).applyMatrix4(m.matrixWorld); pts.push([v.x, v.z, m.name]); } }
      const out = { x: 0, z: 0, h: 0 }; let samples = 0, covered = 0; const gaps = [];
      for (let sPos = 0; sPos < O.ROUTE_LEN; sPos += 10) {
        O.sampleRoute(sPos, out); samples++;
        let best = 1e9; for (const p of pts) { const d = Math.hypot(p[0] - out.x, p[1] - out.z); if (d < best) best = d; }
        // pontes sobre a baía (sem prédios ao lado): conta como coberta se o skyline de torres com salas de luxo está a menos de 420 m
        const bridge = !!W.onBridge(out.x, out.z) || (out.x > -300 && out.x < 40 && Math.abs(Math.abs(out.z) - 453.2) < 12);
        if (best < 60 || (bridge && best < 420)) covered++; else gaps.push([Math.round(out.x), Math.round(out.z), Math.round(best)]);
      }
      // nada sobre a pista: peças acima de 3,5 m podem avançar, mas nenhuma instância pode ficar a menos de 3 m do eixo da rota em planta com base baixa
      let low = 0, onRoad = 0;
      for (const m of P.meshes) { for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, mm); v.setFromMatrixPosition(mm).applyMatrix4(m.matrixWorld); if (v.y < 3.5 && !/terracos|coroa/.test(m.name)) low++; const rd = W.roadAt(v.x, v.z); if (rd.d < rd.seg.w && v.y < 6) onRoad++; } }
      // colisores: nenhum colisor novo registrado pelo módulo (não chama addBox); confere contagem estável
      return { info, apt, lux, meshes, samples, covered, gaps: gaps.slice(0, 12), low, onRoad, boxes: W.BOXES.length, heap: performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null, tex: G.renderer.info.memory.textures, novErrs: N.errs, routeLen: Math.round(O.ROUTE_LEN) };
    });
    const I = r.info;
    console.log(L + ' stats ' + J({ apartamentos: I.apartamentos, variacoes: I.variacoes, pernas: I.pernas, fachadas: I.fachadas, fachadasPraia: I.fachadasPraia, varandas: I.varandas, brises: I.brises, terracos: I.terracos, torres: I.torres, salasLuxo: I.salasLuxo, salasLuxoVariacoes: I.salasLuxoVariacoes, montantes: I.montantes, malhas: I.malhas }));
    ok(I.apartamentos >= 300, L + ' apartamentos 3D na rota do ônibus: ' + I.apartamentos);
    const nv = I.variacoes.filter(n => n > 0).length;
    ok(nv >= 3, L + ' variações distintas de interiores 3D: ' + nv + ' ' + J(I.variacoes));
    ok(r.apt.every(a => a && a.z >= 1.0 && a.verts > 300 && a.n > 0), L + ' cada variação tem profundidade 3D real e móveis (vértices) ' + J(r.apt));
    ok(['L', 'O', 'N', 'S'].every(k => (I.pernas[k] || 0) > 0) && I.torres > 0, L + ' janelas nas 4 pernas da rota (leste/praia, oeste/torres, norte, sul) ' + J(I.pernas));
    ok(r.covered === r.samples, L + ' cobertura ao longo da rota do ônibus (' + r.routeLen + ' m): ' + r.covered + '/' + r.samples + ' amostras com janelas 3D a < 60 m (pontes da baía: skyline de torres a < 420 m) ' + J(r.gaps));
    ok(I.fachadasPraia >= 8 && I.varandas >= 100 && I.brises >= 100 && I.terracos >= 8, L + ' prédios 3D da beira da praia: ' + I.fachadasPraia + ' fachadas, ' + I.varandas + ' varandas com vidro, ' + I.brises + ' brises, ' + I.terracos + ' terraços');
    ok(r.meshes.filter(([n, c]) => c > 0).length === r.meshes.length, L + ' peças 3D presentes ' + J(r.meshes));
    ok(I.torres >= 6 && I.salasLuxo >= 1000 && I.salasLuxoVariacoes.filter(n => n > 0).length >= 3, L + ' torres altas envidraçadas: ' + I.torres + ' torres, ' + I.salasLuxo + ' salas de luxo, variações ' + J(I.salasLuxoVariacoes));
    ok(r.lux.every(a => a && a.z >= 1.5 && a.verts > 300 && a.n > 0), L + ' salas de luxo com profundidade 3D e mobiliário ' + J(r.lux));
    ok(r.low === 0, L + ' nada abaixo de 3,5 m (calçadas livres): ' + r.low);
    ok(r.onRoad === 0, L + ' nenhuma peça sobre a pista/rota do ônibus abaixo de 6 m: ' + r.onRoad);
    ok(r.heap == null || r.heap < 400, L + ' heap ' + (r.heap == null ? 'n/d' : r.heap.toFixed(1) + ' MB') + ' < 400 MB');
    ok(r.tex < 400, L + ' texturas ' + r.tex + ' < 400');
    ok(r.novErrs.length === 0, L + ' novidades.errs vazio ' + J(r.novErrs));

    // passagem livre na calçada junto aos prédios da praia e às torres (sem colisor novo na frente das fachadas)
    const pass = await ev(async () => {
      const W = await import('/src/world.js'); const res = [];
      for (const [x, z] of [[290.5, -240], [290.5, -380], [290.5, 420], [-330, -255], [-332, 100], [110, -441], [110, 441]]) { const p = { x, z }; res.push(W.collide(p, 0.5) ? 1 : 0); }
      return res;
    });
    ok(pass.every(v => v === 0), L + ' calçadas de passagem livres em frente às fachadas ' + J(pass));

    // capturas bem enquadradas (HUD oculto só na captura)
    const hour = TAG === 'neon' ? 22 : 17.6;
    const views = {
      onibus: mob ? [[306, 8, -228], [287, 10, -246]] : [[305, 8, -222], [286, 10, -244]],
      praia: mob ? [[318, 24, -200], [284, 14, -240]] : [[312, 9, -185], [270, 20, -245]],
      torres: mob ? [[-304, 26, -225], [-340, 34, -252]] : (TAG === 'neon' ? [[-296, 25, -300], [-340, 40, -250]] : [[-303, 28, -225], [-340, 34, -252]]),
    };
    for (const [nm, [cp, lp]] of Object.entries(views)) {
      await ev((cp, lp, hour) => {
        MBD.setHour(hour);
        const N = MBD.nov();
        if (!window._camHook) { window._camHook = true; for (const k in N.parts) { const p = N.parts[k]; if (p && typeof p.cam === 'function') { const o = p.cam.bind(p); p.cam = (c) => { const rr = o(c); const v = window._view; if (v) { c.position.set(v[0][0], v[0][1], v[0][2]); c.lookAt(v[1][0], v[1][1], v[1][2]); c.updateMatrixWorld(); } return v ? true : rr; }; } } }
        window._view = [cp, lp];
        if (!document.getElementById('t584css')) { const st = document.createElement('style'); st.id = 't584css'; st.textContent = 'body > *:not(canvas){visibility:hidden!important}'; document.head.appendChild(st); }
        MBD.sim(3, 1 / 30);
      }, cp, lp, hour);
      await sleep(800);
      const file = OUT + '/' + TAG + '-' + nm + (mob ? '-cel' : '') + '-t584.png';
      await page.screenshot({ path: file });
      if (!mob && TAG === 'solara' && nm === 'onibus') fs.copyFileSync(file, OUT + '/solara-onibus-janelas.png');
      if (!mob && TAG === 'solara' && nm === 'praia') fs.copyFileSync(file, OUT + '/solara-praia-luxo.png');
      if (!mob && TAG === 'neon' && nm === 'torres') fs.copyFileSync(file, OUT + '/neon-praia-luxo.png');
    }
    await ev(() => { window._view = null; const st = document.getElementById('t584css'); if (st) st.remove(); });
  }
  ok(errs.length === 0, TAG + ' 0 erros JS ' + J(errs));
  console.log((fails.length ? 'FAIL' : 'PASS') + ' t584 ' + TAG + ' (' + oks + ' OK, ' + fails.length + ' falhas)');
  await b.close();
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.log('FAIL t584', e && e.stack || e); process.exit(1); });
