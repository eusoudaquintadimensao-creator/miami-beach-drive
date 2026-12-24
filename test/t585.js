// t585: NPCs 3D variados com qualidade de avatar jogável.
// Confere: 0 pedidos de npcs585.js antes de Jogar (lazy via src/t483.js); NPCs articulados ativos com >= 12 arquétipos, masculinos e
// femininos, biotipos (magro/médio/forte/cheio) e alturas (baixo/médio/alto); peças articuladas (coxa+canela, braço+antebraço);
// rotinas originais preservadas e animação mudando com MBD.sim(...); peças antigas ocultas; orçamento (heap < 400 MB, texturas < 400);
// segurança estática; 0 erros JS. Desktop 1280x720 e celular 390x844. Gera as capturas finais.
// Uso: PORT=8971 node test/t585.js solara   |   PORT=8972 node test/t585.js neon
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 8971;
const TAG = process.argv[2] || 'solara';
const OUT = '/workspace/acdm72';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = []; let oks = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (c) oks++; else fails.push(m); };
const J = (o) => JSON.stringify(o);
const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');

const s = rd('npcs585.js'), s483 = rd('t483.js');
const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const code = s.replace(/^\s*\/\/.*$/gm, '');
ok(!/\.\s*(?:innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|document\.write\s*\(/.test(code), 'segurança: sem innerHTML/outerHTML/insertAdjacentHTML em npcs585.js');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(code), 'segurança: sem eval/new Function em npcs585.js');
ok(!/https?:\/\//.test(code), 'segurança: sem URLs externas em npcs585.js');
ok(!/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|import\s*\(/.test(code), 'segurança: sem chamadas de rede em npcs585.js');
ok(!/localStorage|sessionStorage|document\.cookie/.test(code), 'segurança: não lê nem grava armazenamento do navegador');
ok(!/addBox|addCircle|BOXES\.push/.test(code), 'sem colisores: npcs585.js não registra caixas/círculos de colisão');
ok(!/PointLight|SpotLight|requestAnimationFrame/.test(code), 'desempenho: sem luzes dinâmicas e sem rAF próprio');
ok(/InstancedMesh/.test(code), 'desempenho: usa InstancedMesh / geometrias compartilhadas');
ok(!/\.mode\s*=[^=]|\.x\s*=[^=]|\.z\s*=[^=]|\.h\s*=[^=]/.test(code.replace(/this\.[xzh]\s*=/g, '')), 'rotinas: o módulo só lê os figurantes (não altera modo/posição/rumo)');
ok(!/\b(porra|merda|caralho|puta|foda|bosta|viado|idiota|burro)\b/i.test(code), 'conteúdo: sem palavrões');
ok(s483.includes("['npcs585', './npcs585.js', 'Npcs585']"), 'lazy-load: npcs585 registrado em src/t483.js');
ok(!/npcs585/.test(idx), 'lazy-load: npcs585 fora do index.html (0 KB inicial)');
if (TAG === 'solara') ok(!fs.existsSync(path.join(root, 'src', 'voadores559.js')), 'Solara Bay: src/voadores559.js não existe');

const VPS = [[1280, 720, false], [390, 844, true]];
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
  const page = await b.newPage();
  const errs = [];
  let reqs = [], playing = false;
  page.on('request', r => { if (/npcs585\.js/.test(r.url())) reqs.push(playing ? 'depois' : 'antes'); });
  page.on('pageerror', e => { errs.push(e.message); console.log('PAGEERR', e.message); });
  page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource|ERR_/.test(m.text())) { errs.push(m.text()); console.log('CONSOLE', m.text()); } });
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); } catch (e) {} });
  const ev = (f, ...a) => page.evaluate(f, ...a);

  for (const [w, h, mob] of VPS) {
    const VP = w + 'x' + h, L = TAG + ' ' + VP;
    reqs = []; playing = false; const e0 = errs.length;
    await page.setViewport({ width: w, height: h, isMobile: mob, hasTouch: mob, deviceScaleFactor: 1 });
    await page.goto('http://127.0.0.1:' + PORT + '/?q=' + (mob ? 'low' : 'medium'), { waitUntil: 'load', timeout: 240000 });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 400000 });
    await sleep(2500);
    const title = await page.title();
    ok(TAG === 'neon' ? /Neon/i.test(title) : /Solara Bay/i.test(title), L + ' título certo: ' + title);
    const perfRes = await ev(() => performance.getEntriesByType('resource').filter(e => /npcs585/.test(e.name)).length);
    ok(reqs.filter(x => x === 'antes').length === 0 && perfRes === 0, L + ' 0 pedidos de npcs585.js antes de Jogar');

    playing = true;
    await ev(() => { MBD.home().data.intro = true; });
    await page.click('#play');
    await page.waitForFunction('MBD.nov() && MBD.nov().get("npcs585") && MBD.nov().loaded', { timeout: 400000 });
    await sleep(2500);
    ok(reqs.includes('depois'), L + ' npcs585.js carregado depois de Jogar');

    const r = await ev(() => {
      const N = MBD.nov(), P = N.get('npcs585'), calc = N.get('calcada');
      MBD.teleport(294, 205, 0); MBD.sim(60, 1 / 30);
      const I = P.inspect();
      const profs = [...P.profile.values()];
      const arche = new Set(profs.map(p => p.A.id));
      const sex = { m: profs.filter(p => p.A.sex === 'm').length, f: profs.filter(p => p.A.sex === 'f').length };
      const bodies = {}, heights = {}, hairs = new Set(), tops = new Set(), skins = new Set(), acc = new Set();
      for (const p of profs) { bodies[p.A.body] = (bodies[p.A.body] || 0) + 1; heights[p.A.h] = (heights[p.A.h] || 0) + 1; hairs.add(p.A.hair); tops.add(p.A.top + '/' + p.A.bottom); skins.add(p.skin); for (const a of p.A.acc) acc.add(a); }
      const hs = profs.map(p => p.height);
      // peças articuladas presentes
      const names = P.root.children.map(m => m.name.replace('npc585_', '') + ':' + m.count);
      const joints = ['thigh', 'shin', 'upper', 'fore'].map(k => [k, (P.root.getObjectByName('npc585_' + k) || { count: 0 }).count]);
      const heads = ['head0', 'head1', 'head2'].map(k => (P.root.getObjectByName('npc585_' + k) || { count: 0 }).count);
      const oldHidden = [...P.hidden].every(m => m.visible === false);
      // animação: matrizes das canelas/antebraços mudam ao simular (ciclo de caminhada)
      const snap = () => { const out = []; for (const k of ['shin', 'fore', 'thigh']) { const m = P.root.getObjectByName('npc585_' + k); if (m) out.push(Array.from(m.instanceMatrix.array.subarray(0, m.count * 16)).map(v => v.toFixed(3)).join(',')); } return out.join('|'); };
      const walkBefore = calc.npcs.filter(p => p.walk).map(p => [p.x, p.z]);
      const modesBefore = {}; for (const p of calc.npcs) modesBefore[p.mode] = (modesBefore[p.mode] || 0) + 1;
      const s0 = snap(); MBD.sim(12, 1 / 30); const s1 = snap();
      const walkAfter = calc.npcs.filter(p => p.walk).map(p => [p.x, p.z]);
      const moved = walkBefore.filter((a, i) => Math.hypot(a[0] - walkAfter[i][0], a[1] - walkAfter[i][1]) > 0.05).length;
      MBD.sim(240, 1 / 30);
      const modesAfter = {}; for (const p of calc.npcs) modesAfter[p.mode] = (modesAfter[p.mode] || 0) + 1;
      const crowdModes = {}; for (const p of MBD.crowd().peds) if (!p.hidden && p.x < 1e4) crowdModes[p.mode] = (crowdModes[p.mode] || 0) + 1;
      const I2 = P.inspect();
      const G = N.get('re513') && N.get('re513').G;
      return { I, I2, arche: [...arche], sex, bodies, heights, hairs: [...hairs], tops: [...tops], skins: skins.size, acc: [...acc], hMin: Math.min(...hs), hMax: Math.max(...hs), names, joints, heads, oldHidden,
        animChanged: s0 !== s1, moved, walkers: walkBefore.length, modesBefore, modesAfter, crowdModes, heap: performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null,
        tex: G ? G.renderer.info.memory.textures : null, novErrs: N.errs };
    });
    console.log(L + ' stats ' + J({ ativos: r.I2.ativos, grupos: r.I2.grupos, arquetiposAtivos: r.I2.perfis.length, atribuidos: r.arche.length, sex: r.sex, bodies: r.bodies, heights: r.heights, rotinas: r.I2.rotinas, malhas: r.I2.malhas }));
    ok(r.I2.ativos >= 20, L + ' NPCs 3D articulados ativos: ' + r.I2.ativos);
    ok(r.arche.length >= 12, L + ' arquétipos distintos atribuídos: ' + r.arche.length + ' ' + J(r.arche));
    ok(r.I2.perfis.length >= 12, L + ' arquétipos visíveis ao mesmo tempo: ' + r.I2.perfis.length);
    ok(r.sex.m > 0 && r.sex.f > 0, L + ' masculinos e femininos: ' + J(r.sex));
    ok(['magro', 'forte'].every(k => r.bodies[k] > 0) && (r.bodies.cheio > 0 || r.bodies.medio > 0), L + ' biotipos variados ' + J(r.bodies));
    ok(r.heights.baixo > 0 && r.heights.alto > 0 && r.hMax - r.hMin > 0.12, L + ' alturas variadas ' + J(r.heights) + ' escala ' + r.hMin.toFixed(2) + '..' + r.hMax.toFixed(2));
    ok(r.hairs.length >= 5 && r.tops.length >= 6 && r.skins >= 4 && r.acc.length >= 4, L + ' variedade: ' + r.hairs.length + ' penteados, ' + r.tops.length + ' combinações de roupa, ' + r.skins + ' tons de pele, acessórios ' + J(r.acc));
    ok(r.joints.every(([, c]) => c > 0), L + ' articulações (coxa, canela/joelho, braço, antebraço/cotovelo) ' + J(r.joints));
    ok(r.heads.filter(c => c > 0).length >= 2, L + ' rostos com variações de formato: ' + J(r.heads));
    ok(r.oldHidden && r.I2.antigasOcultas > 0, L + ' peças antigas dos figurantes ocultas: ' + r.I2.antigasOcultas);
    ok(r.animChanged, L + ' animação articulada muda com MBD.sim(...)');
    ok(r.moved >= Math.max(1, Math.floor(r.walkers * 0.5)), L + ' caminhada preservada: ' + r.moved + '/' + r.walkers + ' passeantes da calçada andaram');
    const allModes = Object.assign({}, r.crowdModes); for (const [k, v] of Object.entries(r.modesAfter)) allModes[k] = (allModes[k] || 0) + v;
    ok((allModes.walk || 0) + (allModes.wander || 0) + (allModes.line || 0) > 0 && (allModes.sit || 0) + (allModes.chat || 0) + (allModes.idle || 0) > 0, L + ' rotinas originais preservadas (andar/passear, sentar, conversar, parados) calçada ' + J(r.modesAfter) + ' multidão ' + J(r.crowdModes));
    ok(Object.keys(r.I2.grupos).some(k => k === 'praia' || k === 'orla') && r.I2.grupos.calcada > 0 && r.I2.grupos.crowd > 0, L + ' grupos cobertos ' + J(r.I2.grupos));
    ok(r.heap == null || r.heap < 400, L + ' heap ' + (r.heap == null ? 'n/d' : r.heap.toFixed(1) + ' MB') + ' < 400 MB');
    ok(r.tex == null || r.tex < 400, L + ' texturas ' + r.tex + ' < 400');
    ok(r.novErrs.length === 0, L + ' novidades sem erros ' + J(r.novErrs));

    if (!mob) {
      const hour = TAG === 'neon' ? 19.2 : 16.5;
      await ev((hour, TAGV) => {
        MBD.setHour(hour); if (TAGV === 'neon') MBD.weather('sol');
        if (!window._rafHook) { window._rafHook = true; const c = MBD.cam(); const tick = () => { const v = window._view; if (v) { c.position.set(v[0][0], v[0][1], v[0][2]); c.lookAt(v[1][0], v[1][1], v[1][2]); c.updateMatrixWorld(); } requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
        const SC = MBD.nov().get('re513').G.scene; if (!SC._t585hook) { SC._t585hook = true; const prev = SC.onBeforeRender; SC.onBeforeRender = function (...a) { if (prev) prev.apply(this, a); const v = window._view; if (v) { const c = MBD.cam(); c.position.set(v[0][0], v[0][1], v[0][2]); c.lookAt(v[1][0], v[1][1], v[1][2]); c.updateMatrixWorld(); } }; }
        const st = document.createElement('style'); st.id = 't585css'; st.textContent = 'body *:not(canvas){visibility:hidden!important} #mapw,#mini,#bm,#spd,#minimap,.minimap{visibility:hidden!important;display:none!important}'; document.head.appendChild(st); for (const el of document.body.children) if (el.id !== 'c') el.style.setProperty('visibility', 'hidden', 'important');
      }, hour, TAG);
      // enquadra o grupo: passeantes + sentados da calçada mais próximos do jogador
      const views = { grupo: [[295.3, 1.9, 200.6], [291.6, 1.05, 205.4]], perto: [[294.0, 1.7, 202.6], [291.5, 1.2, 206.0]] };
      
      for (const nm of ['grupo', 'perto']) {
        const [cp, lp] = views[nm];
        await ev((cp, lp) => { window._view = [cp, lp]; MBD.sim(3, 1 / 30); }, cp, lp);
        await sleep(900);
        await page.screenshot({ path: OUT + '/' + TAG + '-' + nm + '-t585.png' });
      }
      fs.copyFileSync(OUT + '/' + TAG + '-grupo-t585.png', OUT + '/' + TAG + '-npcs.png');
      if (TAG === 'solara') fs.copyFileSync(OUT + '/solara-perto-t585.png', OUT + '/solara-npcs-perto.png');
      await ev(() => { window._view = null; const st = document.getElementById('t585css'); if (st) st.remove(); });
    }
    ok(errs.length === e0, L + ' errs: ' + J(errs.slice(e0)));
  }
  await b.close();
  console.log('\nRESULTADO ' + TAG + ': ' + oks + ' OK, ' + fails.length + ' falhas'); if (fails.length) { console.log(fails.join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
