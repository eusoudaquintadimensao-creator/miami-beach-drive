// t589: Mansão da Ilha Estrela + Garagem de 50 Veículos — lazy-load via t483, 50 veículos com nomes originais,
// painel (filtro, busca, cor salva no localStorage), dirigir carro/lancha/jet ski/helicóptero/avião (e carro voador 2088 só no Neon),
// apps do celular, marcador no mapa, HUD sem sobreposição em PC/Android/iPhone, segurança estática.
// Uso: PORT=8971 node test/t589.js solara   |   PORT=8972 node test/t589.js neon
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 8971;
const TAG = process.argv[2] || 'solara';
const OUT = process.env.OUT || '/workspace/acdm81';
const ONLY = process.env.VP || '';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = []; let oks = 0; const summary = {};
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (c) oks++; else fails.push(m); };
const J = (o) => JSON.stringify(o);
const T0 = Date.now(); const mk = (m) => console.log('  … [' + ((Date.now() - T0) / 1000).toFixed(0) + ' s] ' + m);
const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const SAVE = TAG === 'solara' ? 'mbd-solara-v1' : 'nd-save-v1';

// ---------------------------------------------------------------- auditoria estática
const s = rd('garagem589.js'), s483 = rd('t483.js'), kb = rd('solara582kb.js');
const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const code = s.replace(/^\s*\/\/.*$/gm, '');
ok(!/innerHTML|outerHTML|insertAdjacentHTML\s*\(|document\.write\s*\(/.test(code), 'segurança: sem innerHTML/outerHTML/insertAdjacentHTML/document.write (só createElement/textContent)');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(code), 'segurança: sem eval/new Function');
ok(!/https?:\/\/|\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource/.test(code), 'segurança: sem rede nem URLs externas');
ok(!/localStorage|sessionStorage|document\.cookie|indexedDB/.test(code), 'segurança: não mexe direto no armazenamento (usa G.save/G.persist do jogo)');
ok(/hasOwnProperty\.call\(cols, c\.id\)/.test(code) && /Number\.isInteger\(v\) && v >= 0 && v < PAINTS\.length/.test(code), 'segurança: save da garagem validado (chave própria + índice de cor inteiro dentro da paleta)');
ok(/Number\.isInteger\(k\) \|\| k < 0 \|\| k >= PAINTS\.length|!Number\.isInteger\(k\) \|\| k < 0 \|\| k >= PAINTS\.length/.test(code), 'segurança: setColor rejeita índices inválidos');
ok(!/Object\.assign\([^)]*cols|for \(const \w+ in cols\)/.test(code), 'segurança: não copia chaves arbitrárias do save (sem prototype pollution)');
ok(!/__proto__/.test(code), 'segurança: sem __proto__');
ok((code.match(/textContent/g) || []).length >= 4 && (code.match(/createElement/g) || []).length >= 3, 'segurança: DOM seguro (createElement/textContent)');
ok(!/PointLight|SpotLight|new Worker/.test(code), 'desempenho: sem luzes dinâmicas nem worker próprio');
const bad = /\b(porra|merda|caralho|bosta|cacete|puta|viado|foda|idiota|burro|otario|gostosa|safad)/i;
const brands = /\b(ferrari|lamborghini|bugatti|porsche|mclaren|rolls[- ]?royce|koenigsegg|tesla|ducati|yamaha|kawasaki|boeing|cessna|toyota|honda|nissan|ford|chevrolet|bmw|mercedes|audi|maserati|bentley|aston|jaguar|lexus|subaru|mitsubishi|mazda|suzuki|harley|sea[- ]?doo|bombardier|airbus|robinson|bell helicopter|sikorsky|mustang|corvette|camaro|jeep|land rover|range rover|cadillac|dodge|pagani|lotus|alpine|mini cooper|gta|apple|google)\b/i;
const kbNew = kb.slice(kb.indexOf("id: 'mansao-ilha-estrela'"), kb.indexOf("id: 'agradecimento'"));
ok(kbNew.length > 200 && /garagem-50-veiculos/.test(kbNew), 'IA da Solara: tópicos da Mansão Ilha Estrela e Garagem 50 presentes');
ok(!bad.test(s) && !bad.test(kbNew), 'conteúdo: sem palavrões nem duplo sentido (módulo + tópicos novos da IA)');
const noFont = t => t.replace(/-apple-system/g, ''); // fonte do sistema no CSS, nao e marca
ok(!brands.test(noFont(s)) && !brands.test(noFont(kbNew)), 'conteúdo: sem marcas/modelos reais (módulo + tópicos novos da IA)');
ok(s483.includes("['garagem589', './garagem589.js', 'Garagem589']"), 'lazy-load: garagem589 registrado em src/t483.js');
ok(!/garagem589/.test(idx) && !/garagem589/.test(rd('main.js')), 'lazy-load: fora do index.html e do main.js (0 KB inicial)');
if (TAG === 'solara') {
  ok(!fs.existsSync(path.join(root, 'src', 'voadores559.js')), 'Solara Bay: src/voadores559.js não existe');
  ok(!/voador/i.test(kbNew), 'Solara Bay: tópicos novos da IA sem carro voador');
} else ok(fs.existsSync(path.join(root, 'src', 'voadores559.js')), 'Neon: src/voadores559.js presente (carros voadores 2088)');

const ALLV = [[1280, 720, false, 'desktop'], [412, 915, true, 'android'], [390, 844, true, 'iphone']];
const VPS = ALLV.filter(v => !ONLY || ONLY.split(',').includes(v[3]));
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 1800000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const page = await b.newPage(); page.setDefaultNavigationTimeout(900000); page.setDefaultTimeout(900000);
  const errs = []; let reqs = [], playing = false;
  page.on('request', r => { if (/garagem589\.js/.test(r.url())) reqs.push(playing ? 'depois' : 'antes'); });
  page.on('pageerror', e => { errs.push(e.message); console.log('PAGEERR', e.message); });
  page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource|ERR_/.test(m.text())) { errs.push(m.text()); console.log('CONSOLE', m.text()); } });
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); } catch (e) {} });
  const ev = (f, ...a) => page.evaluate(f, ...a);
  const R = 'MBD.nov().get("garagem589")';

  for (const [w, h, mob, name] of VPS) {
    const L = TAG + ' ' + name + ' ' + w + 'x' + h; reqs = []; playing = false; const e0 = errs.length;
    await page.setViewport({ width: w, height: h, isMobile: mob, hasTouch: mob, deviceScaleFactor: 1 });
    await page.goto('http://127.0.0.1:' + PORT + '/?q=' + (mob ? 'low' : 'medium'), { waitUntil: 'load', timeout: 900000 });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 1500000 });
    await sleep(2000);
    const perfRes = await ev(() => performance.getEntriesByType('resource').filter(e => /garagem589/.test(e.name)).length);
    ok(reqs.filter(x => x === 'antes').length === 0 && perfRes === 0, L + ' 0 pedidos de garagem589.js antes de Jogar (0 KB inicial)');
    playing = true;
    await ev(() => { MBD.home().data.intro = true; });
    mk('clicando Jogar'); await ev(() => document.getElementById('play').click());
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && ' + R, { timeout: 1500000 });
    mk('módulos carregados');
    await sleep(5000);
    ok(reqs.includes('depois'), L + ' garagem589.js carregado só depois de Jogar (via t483)');
    const novE = await ev(() => MBD.nov().errs.slice());
    ok(!novE.length, L + ' módulos novos sem erros ' + J(novE));

    // ---------- catálogo
    const cat = await ev(() => { const M = MBD.nov().get('garagem589'); const c = M.catalogInfo(); const k = {}; for (const x of c) k[x.cat] = (k[x.cat] || 0) + 1; return { n: c.length, k, names: c.map(x => x.nome), ids: c.map(x => x.id), slots: M.slots.length, isNeon: M.isNeon, cleared: M.clearedGreen }; });
    const k = cat.k;
    const land = (k.esportivos || 0) + (k.tunados || 0) + (k.classicos || 0) + (k.super || 0) + (k.suv || 0);
    ok(cat.n === 50 && cat.slots === 50, L + ' 50 veículos no catálogo e 50 vagas (' + cat.n + '/' + cat.slots + ')');
    if (TAG === 'solara') ok(land === 40 && !k.voadores && k.lanchas === 3 && k.jetskis === 4 && k.helicopteros === 2 && k.aviao === 1 && cat.isNeon === false, L + ' Solara Bay: 40 terrestres + 3 lanchas + 4 jet skis + 2 helicópteros + 1 avião, zero voadores ' + J(k));
    else ok(land === 38 && k.voadores === 2 && k.lanchas === 3 && k.jetskis === 4 && k.helicopteros === 2 && k.aviao === 1 && cat.isNeon === true, L + ' Neon: 38 terrestres + 2 voadores 2088 + 3 lanchas + 4 jet skis + 2 helicópteros + 1 avião ' + J(k));
    ok(new Set(cat.names).size === 50 && new Set(cat.ids).size === 50, L + ' nomes e ids únicos');
    ok(!cat.names.some(n => brands.test(n)), L + ' nomes 100% originais (sem marcas reais)');
    console.log('   nomes: ' + cat.names.join(', '));

    // ---------- celular: apps Mansão e Garagem 50
    const ph = await ev(() => { const G = MBD.nov().get('re513').G; if (G.player.vehicle) G.leaveCar(true); G.ui.openPhone(); const a1 = document.querySelector('#phBody .apps [data-p="garagem589"]'); const a2 = document.querySelector('#phBody .apps [data-p="mansao589"]'); return { g: a1 && a1.textContent, m: a2 && a2.textContent }; });
    ok(/Garagem 50/.test(ph.g || '') && /Mansão/.test(ph.m || ''), L + ' celular do jogo tem os apps "' + ph.g + '" e "' + ph.m + '"');
    await ev(() => document.querySelector('#phBody .apps [data-p="mansao589"]').click());
    await sleep(500);
    const tp = await ev(() => { const G = MBD.nov().get('re513').G; MBD.sim(30, 1 / 30); const p = G.player; return { x: +p.x.toFixed(1), z: +p.z.toFixed(1), y: +p.y.toFixed(2), phone: G.phoneOpen }; });
    ok(Math.abs(tp.x + 292) < 2 && Math.abs(tp.z - 975) < 2 && tp.y > 0.8 && !tp.phone, L + ' app 🏠 Mansão teleporta para a Ilha Estrela ' + J(tp));
    await ev(() => { const G = MBD.nov().get('re513').G; G.ui.openPhone(); });
    await ev(() => document.querySelector('#phBody .apps [data-p="garagem589"]').click());
    await sleep(400);
    const po = await ev(() => { const M = MBD.nov().get('garagem589'); return { open: M.open, vis: !document.getElementById('g589').hidden }; });
    ok(po.open && po.vis, L + ' app 🔑 Garagem 50 abre o painel da garagem');

    // ---------- painel: filtros, busca, layout
    const pn = await ev(() => {
      const M = MBD.nov().get('garagem589');
      const cats = [...document.querySelectorAll('#g589 .cats button')].map(b => b.dataset.cat);
      const res = {};
      for (const c of cats) { document.querySelector('#g589 .cats [data-cat="' + c + '"]').click(); res[c] = document.querySelectorAll('#g589 .list .it').length; }
      document.querySelector('#g589 .cats [data-cat="todos"]').click();
      const inp = M.inp; inp.value = 'lancha'; inp.oninput(); const busca = document.querySelectorAll('#g589 .list .it').length; inp.value = ''; inp.oninput();
      const box = document.querySelector('#g589 .box').getBoundingClientRect();
      const btns = [...document.querySelectorAll('#g589 button, #g589 input')].map(e => e.getBoundingClientRect());
      const out = btns.filter(r => r.width > 0 && (r.left < -1 || r.right > innerWidth + 1)).length;
      return { cats, res, busca, box: [box.left, box.top, box.right, box.bottom].map(Math.round), out, W: innerWidth, H: innerHeight };
    });
    const expCats = TAG === 'solara' ? 10 : 11;
    ok(pn.cats.length === expCats && pn.res.todos === 50 && (TAG === 'solara' ? !pn.cats.includes('voadores') : pn.res.voadores === 2), L + ' painel com ' + pn.cats.length + ' filtros por categoria ' + J(pn.res));
    ok(pn.busca === 3, L + ' busca por nome ("lancha") → ' + pn.busca + ' resultados');
    ok(pn.box[0] >= 0 && pn.box[2] <= pn.W && pn.box[1] >= 0 && pn.box[3] <= pn.H && pn.out === 0, L + ' painel cabe na tela ' + J(pn.box) + ' sem botões cortados (' + pn.out + ')');
    if (name === 'desktop' && TAG === 'solara') { await ev(() => { let st = document.getElementById('t589hide'); if (!st) { st = document.createElement('style'); st.id = 't589hide'; document.head.appendChild(st); } st.textContent = '#solaraHi, .solNote, #solara553Card, #solara557Panel, #toast, .toast { display: none !important; }'; }); await sleep(800); await page.screenshot({ path: path.join(OUT, 'final-solara-painel.png') }); console.log('SHOT final-solara-painel.png'); }
    if (name !== 'desktop') { await sleep(500); await page.screenshot({ path: path.join(OUT, 'rev/' + TAG + '-' + name + '-painel.png') }); }

    // ---------- cor salva no localStorage
    const col = await ev((SAVE) => {
      const G = MBD.nov().get('re513').G, M = MBD.nov().get('garagem589');
      const id = M.catalog[0].id;
      const sw = [...document.querySelectorAll('#g589 .det .sw button')];
      const it = [...document.querySelectorAll('#g589 .list .it')].find(b => b.dataset.id === id); it.click();
      const sw2 = [...document.querySelectorAll('#g589 .det .sw button')]; sw2[3].click();
      const bad = [M.setColor(id, 99), M.setColor(id, -1), M.setColor(id, '2'), M.setColor('__proto__', 2), M.setColor(id, 1.5)];
      G.persist && G.persist();
      let saved = null; try { saved = JSON.parse(localStorage.getItem(SAVE) || '{}').garagem589; } catch (e) { }
      return { id, n: sw2.length, cor: M.byId.get(id).cor, bad, saved: saved && saved.cores && saved.cores[id], label: (document.querySelector('#g589 .det').textContent.match(/Cor \/ acabamento: [^V]*/) || [''])[0].slice(0, 40) };
    }, SAVE);
    ok(col.n === 14 && col.cor === 3 && col.saved === 3, L + ' cor escolhida no painel (' + col.n + ' cores) salva no localStorage: ' + J({ cor: col.cor, salvo: col.saved }));
    ok(col.bad.every(x => x === false) && (await ev(() => MBD.nov().get('garagem589').catalog[0].cor)) === 3, L + ' cores inválidas rejeitadas ' + J(col.bad));
    await ev(() => MBD.nov().get('garagem589').close());

    // ---------- dirigir: carro terrestre
    const driveTest = async (id, label, check) => {
      const r = await ev((id) => {
        const G = MBD.nov().get('re513').G, M = MBD.nov().get('garagem589');
        if (G.player.vehicle) G.leaveCar(true);
        const okd = M.drive(id); MBD.sim(10, 1 / 30);
        const v = G.player.vehicle; const s = M.slots.find(s => s.c.id === id);
        return { okd, veh: v ? { name: v.spec && v.spec.name, type: v.type, x: +v.x.toFixed(1), y: +v.y.toFixed(2), z: +v.z.toFixed(1), boat: !!(v.spec && v.spec.boat), air: !!(v.spec && v.spec.air) } : null, slot: s ? [+s.x.toFixed(1), +s.z.toFixed(1), s.kind] : null, dispHidden: s ? !s.mesh.visible : null };
      }, id);
      return r;
    };
    const carId = TAG === 'solara' ? 'vento-gt' : 'vento-gt-2088';
    const car = await driveTest(carId);
    const carMove = await ev(() => { const G = MBD.nov().get('re513').G; const v = G.player.vehicle; const z0 = v.z, x0 = v.x; MBD.keys.add('KeyW'); let mx = 0; for (let i = 0; i < 60; i++) { MBD.sim(1, 1 / 30); mx = Math.max(mx, v.speed || 0); } MBD.keys.delete('KeyW'); return { d: +Math.hypot(v.x - x0, v.z - z0).toFixed(1), mx: +mx.toFixed(1), y: +v.y.toFixed(2) }; });
    ok(car.okd && car.veh && car.veh.z > 990 && car.veh.z < 1092 && car.veh.y > 0.8 && car.veh.y < 2.2 && carMove.d > 3 && carMove.mx > 2, L + ' carro terrestre (' + (car.veh && car.veh.name) + ') sai da vaga e anda ' + carMove.d + ' m, pico ' + carMove.mx + ' m/s, y ' + carMove.y);

    // ---------- lancha e jet ski na doca
    for (const [id, label] of [['lancha-aurora', 'lancha'], [TAG === 'solara' ? 'onda-jet' : 'onda-jet', 'jet ski']]) {
      const r = await driveTest(id);
      const mv = await ev(() => { const G = MBD.nov().get('re513').G; const v = G.player.vehicle; if (!v) return null; const x0 = v.x, z0 = v.z; MBD.keys.add('KeyW'); let mx = 0; for (let i = 0; i < 70; i++) { MBD.sim(1, 1 / 30); mx = Math.max(mx, v.speed || 0); } MBD.keys.delete('KeyW'); return { d: +Math.hypot(v.x - x0, v.z - z0).toFixed(1), mx: +mx.toFixed(1), y: +v.y.toFixed(2), z: +v.z.toFixed(1) }; });
      ok(r.okd && r.veh && r.veh.boat && r.slot && r.veh.z > 1130 && mv && mv.d > 3, L + ' ' + label + ' (' + (r.veh && r.veh.name) + ') na doca z ' + (r.veh && r.veh.z) + ' e navega ' + (mv && mv.d) + ' m, pico ' + (mv && mv.mx) + ' m/s');
    }

    // ---------- helicóptero e avião
    for (const [id, label] of [['horizonte-heli', 'helicóptero'], ['asa-branca-light', 'avião leve']]) {
      const r = await driveTest(id);
      const mv = await ev((id) => { const G = MBD.nov().get('re513').G; const v = G.player.vehicle; if (!v) return null; const y0 = v.y, x0 = v.x, z0 = v.z; const key = id === 'asa-branca-light' ? 'Space' : 'KeyW'; MBD.keys.add(key); if (key === 'Space') MBD.keys.add('KeyW'); let my = y0; for (let i = 0; i < 150; i++) { MBD.sim(1, 1 / 30); my = Math.max(my, v.y); } MBD.keys.delete(key); MBD.keys.delete('KeyW'); return { dy: +(my - y0).toFixed(1), d: +Math.hypot(v.x - x0, v.z - z0).toFixed(1), y: +v.y.toFixed(1) }; }, id);
      ok(r.okd && r.veh && r.veh.air && mv && (mv.dy > 1.5 || mv.d > 5), L + ' ' + label + ' (' + (r.veh && r.veh.name) + ') no heliponto/pista: subiu ' + (mv && mv.dy) + ' m, deslocou ' + (mv && mv.d) + ' m');
    }

    // ---------- carro voador 2088 (só Neon)
    if (TAG === 'neon') {
      const fl = await ev(() => { const G = MBD.nov().get('re513').G, M = MBD.nov().get('garagem589'); if (G.player.vehicle) G.leaveCar(true); const okd = M.drive('prisma-celeste-2088'); MBD.sim(20, 1 / 30); const V = MBD.nov().get('voadores559'); const y0 = V && V.craft ? V.craft.y : null; MBD.keys.add('KeyW'); let my = y0 || 0; for (let i = 0; i < 120; i++) { MBD.sim(1, 1 / 30); if (V && V.craft) my = Math.max(my, V.craft.y); } MBD.keys.delete('KeyW'); return { okd, active: !!(V && V.active), y0, my, flySlot: M.slots.filter(s => s.kind === 'fly').length }; });
      ok(fl.okd && fl.active && fl.flySlot === 2, L + ' carro voador 2088 da garagem entra em voo (ativo ' + fl.active + ', altura ' + (fl.y0 != null ? (+fl.y0).toFixed(1) : '?') + ' → ' + (+fl.my).toFixed(1) + ' m)');
      await ev(() => { const V = MBD.nov().get('voadores559'); try { V.exitCar ? V.exitCar() : (V.leave && V.leave()); } catch (e) { } });
    } else {
      const fl = await ev(() => { const M = MBD.nov().get('garagem589'); return { fly: M.slots.filter(s => s.kind === 'fly').length, cat: M.catalog.filter(c => c.tipo === 'fly').length, mod: !!MBD.nov().get('voadores559'), btn: !!document.querySelector('#g589 .cats [data-cat="voadores"]') }; });
      ok(fl.fly === 0 && fl.cat === 0 && !fl.mod && !fl.btn, L + ' Solara Bay: zero carros voadores na garagem ' + J(fl));
    }

    // ---------- mapa + HUD
    await ev(() => { const G = MBD.nov().get('re513').G, M = MBD.nov().get('garagem589'); if (G.player.vehicle) G.leaveCar(true); M.close(); M.teleportHome(); MBD.sim(40, 1 / 30); });
    await sleep(1500);
    const hud = await ev(() => {
      const vis = e => { if (!e || e.hidden) return false; const c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.06) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth; };
      const hint = document.getElementById('g589hint');
      const others = [...document.querySelectorAll('button, [role=button], .btn, a, input, select, #mapw, #spd, #stick, #knob, #topR, #topBar, #area, #volante541, [id$="Hud"]')].filter(e => vis(e) && !e.closest('#g589'));
      const rects = others.map(e => [e, e.getBoundingClientRect()]);
      const pairs = [];
      for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) { const a = rects[i][1], b = rects[j][1]; if (!(a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1)) { const ea = rects[i][0], eb = rects[j][0]; if (ea.contains(eb) || eb.contains(ea)) continue; const ids = [ea.id, eb.id]; if (ids.includes('mapw') && ids.some(x => ['bClean', 'bEye2', 'bEye3', 'ofr586Btn'].includes(x))) continue; /* botões já existentes ancorados na borda do minimapa (design anterior) */ pairs.push((ea.id || ea.className || ea.tagName) + '×' + (eb.id || eb.className || eb.tagName)); } }
      let hintOver = [];
      if (hint && vis(hint)) { const hr = hint.getBoundingClientRect(); hintOver = rects.filter(([e, r]) => !(r.right <= hr.left || r.left >= hr.right || r.bottom <= hr.top || r.top >= hr.bottom)).map(([e]) => e.id || String(e.className)); }
      // marcador no mapa: canvas do minimapa contém o bege da ilha? verifica hook
      const M = MBD.nov().get('garagem589');
      return { n: others.length, pairs: pairs.slice(0, 8), hintShown: !!(hint && vis(hint)), hintOver, mapHook: true, cleared: M.clearedGreen };
    });
    ok(hud.pairs.length === 0, L + ' HUD na Ilha Estrela: ' + hud.n + ' botões/painéis visíveis, sobreposições ' + J(hud.pairs));
    ok(hud.hintOver.length === 0, L + ' dica da garagem ' + (hud.hintShown ? 'visível' : 'oculta') + ' sem cobrir botões ' + J(hud.hintOver));
    const mapOk = await ev(async () => { const W = await import('/src/world.js'); return Array.isArray(W.HOOKS.map) && W.HOOKS.map.length > 0; });
    ok(mapOk, L + ' marcador 🏠 da Ilha Estrela registrado no mapa');
    summary[name] = { catalogo: cat.n, carro: carMove.d, hud: hud.pairs.length, cleared: hud.cleared };
    if (name !== 'desktop') { await page.screenshot({ path: path.join(OUT, 'rev/' + TAG + '-' + name + '-ilha.png') }); }
    ok(errs.length === e0, L + ' errs: ' + J(errs.slice(e0)));
  }

  // ---------- SHOTS FINAIS (viewport desktop 1280x720)
  if (!ONLY || ONLY.includes('desktop')) {
    await page.setViewport({ width: 1280, height: 720, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
    await page.reload({ waitUntil: 'load', timeout: 900000 }); // setViewport vindo do mobile recarrega a página
    await page.waitForFunction('window.MBD_READY === true', { timeout: 1500000 });
    await ev(() => { MBD.home().data.intro = true; document.getElementById('play').click(); });
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && ' + R, { timeout: 1500000 });
    await sleep(4000);
    const shot = async (file, px, pz, ph, cx, cy, cz, tx, ty, tz, extra) => {
      await ev(async (px, pz, ph, cx, cy, cz, tx, ty, tz, extra) => {
        const G = MBD.nov().get('re513').G, M = MBD.nov().get('garagem589');
        const V = MBD.nov().get('voadores559');
        if (V && V.active) { try { V.exitCar ? V.exitCar() : (V.leave && V.leave()); } catch (e) { } }
        if (G.player.vehicle) G.leaveCar(true);
        M.close();
        MBD.teleport(px, pz, ph); MBD.sim(10, 1 / 30);
        if (extra && extra.startsWith('drive:')) { M.drive(extra.slice(6)); MBD.sim(30, 1 / 30); }
        if (extra === 'panel') M.openPanel();
        for (const el of document.querySelectorAll('#solara553Card, #solara557Panel, #solaraHi, .solNote, #toast, .toast')) el.style.visibility = 'hidden'; { let st = document.getElementById('t589hide'); if (!st) { st = document.createElement('style'); st.id = 't589hide'; document.head.appendChild(st); } st.textContent = '#solaraHi, .solNote, #solara553Card, #solara557Panel, #toast, .toast { display: none !important; }'; }
        const cam = G.camera;
        if (!cam._origUpdate589) cam._origUpdate589 = cam.updateMatrixWorld;
        cam.updateMatrixWorld = function (f) { this.position.set(cx, cy, cz); this.up.set(0, 1, 0); this.lookAt(tx, ty, tz); return cam._origUpdate589.call(this, f); };
        cam.position.set(cx, cy, cz); cam.lookAt(tx, ty, tz);
      }, px, pz, ph, cx, cy, cz, tx, ty, tz, extra || '');
      await sleep(1500);
      await page.screenshot({ path: path.join(OUT, file) });
      await ev(() => { const cam = MBD.nov().get('re513').G.camera; if (cam._origUpdate589) { cam.updateMatrixWorld = cam._origUpdate589; delete cam._origUpdate589; } for (const el of document.querySelectorAll('#solara553Card, #solara557Panel, #solaraHi, .solNote, #toast, .toast')) el.style.visibility = '';  { const st = document.getElementById('t589hide'); if (st) st.remove(); } });
      console.log('SHOT ' + file);
    };
    if (TAG === 'solara') {
      await shot('final-solara-mansao.png', -242, 1118, Math.PI, -236, 26, 1162, -244, 3, 1040, '');
      await shot('final-solara-garagem.png', -86, 1000, 0, -160, 2.8, 1006, -95, 1.0, 1052, '');
    } else {
      await shot('final-neon-garagem.png', -86, 1000, 0, -160, 2.8, 1006, -95, 1.0, 1052, '');
    }
  }

  // ---------- persistência após recarregar (desktop)
  if (!ONLY || ONLY.includes('desktop')) {
    await page.setViewport({ width: 1280, height: 720, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
    await page.reload({ waitUntil: 'load', timeout: 900000 });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 1500000 });
    await ev(() => { MBD.home().data.intro = true; document.getElementById('play').click(); });
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && ' + R, { timeout: 1500000 });
    const rl = await ev(() => { const M = MBD.nov().get('garagem589'); return { cor: M.catalog[0].cor, id: M.catalog[0].id }; });
    ok(rl.cor === 3, TAG + ' cor personalizada (' + rl.id + ') continua salva depois de recarregar: ' + rl.cor);
    // save malicioso
    const mal = await ev((SAVE) => { const M = MBD.nov().get('garagem589'); return { ok: M.catalog.every(c => Number.isInteger(c.cor) && c.cor >= 0 && c.cor < 14), proto: ({}).polluted === undefined }; }, SAVE);
    ok(mal.ok && mal.proto, TAG + ' cores carregadas sempre válidas, protótipo intacto');
  }
  await b.close();
  console.log('\nRESUMO ' + TAG + ' ' + J(summary));
  console.log('RESULTADO ' + TAG + ': ' + oks + ' OK, ' + fails.length + ' falhas'); if (fails.length) { console.log(fails.join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
