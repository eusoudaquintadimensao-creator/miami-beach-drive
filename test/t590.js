// t590 (ACDM-82): Skins 3D em alta resolução + tunagem completa na Oficina de Tunagem e na Garagem 50.
// Uso: PORT=8971 node test/t590.js solara   |   PORT=8972 node test/t590.js neon
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 8971;
const TAG = process.argv[2] || 'solara';
const OUT = process.env.OUT || '/workspace/acdm82';
const ONLY = process.env.VP || '';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = []; let oks = 0; const summary = {};
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (c) oks++; else fails.push(m); };
const J = (o) => JSON.stringify(o);
const T0 = Date.now(); const mk = (m) => console.log('  … [' + ((Date.now() - T0) / 1000).toFixed(0) + ' s] ' + m);
const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const STORE = TAG === 'solara' ? 'mbd-skins590-v1' : 'nd-skins590-v1';

// ---------------------------------------------------------------- auditoria estática
const s = rd('skins590.js'), s483 = rd('t483.js'), kb = rd('solara582kb.js');
const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const code = s.replace(/^\s*\/\/.*$/gm, '');
ok(!/innerHTML|outerHTML|insertAdjacentHTML\s*\(|document\.write\s*\(/.test(code), 'segurança: sem innerHTML/outerHTML/insertAdjacentHTML/document.write (só createElement/textContent)');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(code), 'segurança: sem eval/new Function');
ok(!/https?:\/\/|\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|importScripts/.test(code), 'segurança: sem rede nem URLs externas');
ok(/KEY_RE\.test\(k\)/.test(code) && /BAD_KEYS\.has\(k\)/.test(code) && /Object\.create\(null\)/.test(code) && /hasOwnProperty\.call\(p\.cars, k\)/.test(code), 'segurança: localStorage validado (chave por veículo em lista branca, __proto__/constructor/prototype rejeitados, objeto sem protótipo)');
ok(/Number\.isInteger\(v\) && v >= 0 && v <= 3/.test(code) && /HEX_RE\.test\(v\)/.test(code) && /p\.sig !== sigOf\(clean\)/.test(code), 'segurança: tipos/limites estritos (níveis 0..3, cores #rrggbb, listas brancas) + checksum');
ok(!/for \(const \w+ in (p|raw|parsed)\b/.test(code), 'segurança: não copia chaves arbitrárias (sem prototype pollution)');
ok((code.match(/textContent/g) || []).length >= 4 && (code.match(/createElement/g) || []).length >= 3, 'segurança: DOM seguro (createElement/textContent)');
ok(!/PointLight|SpotLight|new Worker/.test(code), 'desempenho: neon sob o chassi sem luz dinâmica (malha emissiva) e sem worker');
ok(/TEX_MAX/.test(code) && /\.tex\.dispose\(\)/.test(code) && /TEX_SIZE = 1024/.test(code), 'desempenho: texturas 1024×1024 com cache LRU e dispose seguro');
const bad = /\b(porra|merda|caralho|bosta|cacete|puta|viado|foda|idiota|burro|otario|gostosa|safad)/i;
const brands = /\b(need for speed|nfs|gta|forza|gran turismo|ferrari|lamborghini|bugatti|porsche|mclaren|rolls[- ]?royce|koenigsegg|tesla|toyota|honda|nissan|ford|chevrolet|bmw|mercedes|audi|maserati|bentley|subaru|mitsubishi|mazda|mustang|corvette|camaro|jeep|dodge|pagani|skyline|supra|lancer|civic)\b/i;
const kbNew = kb.slice(kb.indexOf("id: 'skins-3d-alta-resolucao'"), kb.indexOf("id: 'agradecimento'"));
ok(/id: 'skins-3d-alta-resolucao'/.test(kbNew) && /id: 'oficina-tunagem-3d'/.test(kbNew), 'IA da Solara: 2 tópicos novos (Skins 3D e Oficina de Tunagem)');
ok(!bad.test(s) && !bad.test(kbNew), 'conteúdo: sem palavrões nem duplo sentido');
const noFont = t => t.replace(/-apple-system/g, '');
ok(!brands.test(noFont(s)) && !brands.test(noFont(kbNew)), 'conteúdo: zero marcas/jogos reais (módulo + tópicos novos)');
const skinNames = ['Sólida Clássica', 'Faixas Corrida Duplas', 'Fibra de Carbono 3D', 'Degradê Solara', 'Camuflado Urbano', 'Chamas Estilizadas', 'Raio Elétrico', 'Tribal Ondas', 'Xadrez Circuito', 'Metálico Camaleão', 'Estilo Tóquio Drift', 'Circuito Neon 2088'];
ok(skinNames.every(n => s.includes("nome: '" + n + "'")), 'skins: 12 skins originais definidas');
ok(['Brilho Esportivo', 'Metálico', 'Fosco (Matte)', 'Cromado', 'Perolado', 'Neon Glow'].every(n => s.includes("'" + n + "'")), 'acabamentos: Brilho Esportivo, Metálico, Fosco, Cromado, Perolado, Neon Glow');
ok(['Lip Esportivo', 'GT Alto', 'Asa Dupla de Corrida', "'Street'", 'Wide Sport', 'Corrida Pro', 'Entrada de Ar', 'Duplo Turbo Vent', "'Carbono'", '5 Raios Sport', 'Multirraio Drift', 'Dourado Luxo', 'Neon Rim', 'Rebaixada Street', 'Corrida Baixa', 'Off-Road Alta', 'Quádruplo'].every(n => s.includes(n)), 'peças 3D: aerofólio, body kit, capô, rodas, suspensão, underglow e escapamento completos');
ok(['Street Racer', 'Drift Tóquio', 'Luxo Ouro', 'Cyber 2088'].every(n => s.includes("nome: '" + n + "'")), 'presets: Street Racer, Drift Tóquio, Luxo Ouro, Cyber 2088');
ok(s483.includes("['skins590', './skins590.js', 'Skins590']"), 'lazy-load: skins590 registrado em src/t483.js');
ok(!/skins590/.test(idx) && !/skins590/.test(rd('main.js')), 'lazy-load: fora do index.html e do main.js (0 KB inicial)');
if (TAG === 'solara') {
  ok(!fs.existsSync(path.join(root, 'src', 'voadores559.js')), 'Solara Bay: src/voadores559.js não existe');
  ok(!/voador/i.test(s) && !/voador/i.test(kbNew), 'Solara Bay: módulo e tópicos sem menção a carros voadores');
} else ok(fs.existsSync(path.join(root, 'src', 'voadores559.js')), 'Neon: src/voadores559.js presente (carros voadores 2088 intactos)');

const ALLV = [[1280, 720, false, 'desktop'], [412, 915, true, 'android'], [390, 844, true, 'iphone']];
const VPS = ALLV.filter(v => !ONLY || ONLY.split(',').includes(v[3]));
const HIDE = '#solaraHi, .solNote, #solara553Card, #solara557Panel, #toast, .toast { display: none !important; }';
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 1800000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const page = await b.newPage(); page.setDefaultNavigationTimeout(900000); page.setDefaultTimeout(900000);
  const errs = []; let reqs = [], playing = false;
  page.on('request', r => { if (/skins590\.js/.test(r.url())) reqs.push(playing ? 'depois' : 'antes'); });
  page.on('pageerror', e => { errs.push(e.message); console.log('PAGEERR', e.message); });
  page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource|ERR_/.test(m.text())) { errs.push(m.text()); console.log('CONSOLE', m.text()); } });
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); } catch (e) {} });
  const ev = (f, ...a) => page.evaluate(f, ...a);
  const hide = () => ev((css) => { let st = document.getElementById('t590hide'); if (!st) { st = document.createElement('style'); st.id = 't590hide'; document.head.appendChild(st); } st.textContent = css; }, HIDE);
  const R = 'MBD.nov().get("skins590")';

  for (const [w, h, mob, name] of VPS) {
    const L = TAG + ' ' + name + ' ' + w + 'x' + h; reqs = []; playing = false; const e0 = errs.length;
    await page.setViewport({ width: w, height: h, isMobile: mob, hasTouch: mob, deviceScaleFactor: 1 });
    await page.goto('http://127.0.0.1:' + PORT + '/?q=' + (mob ? 'low' : 'medium'), { waitUntil: 'load', timeout: 900000 });
    await ev(() => { try { localStorage.removeItem('mbd-skins590-v1'); localStorage.removeItem('nd-skins590-v1'); } catch (e) { } });
    await page.reload({ waitUntil: 'load', timeout: 900000 });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 1500000 });
    await sleep(2000);
    const perfRes = await ev(() => performance.getEntriesByType('resource').filter(e => /skins590/.test(e.name)).length);
    ok(reqs.filter(x => x === 'antes').length === 0 && perfRes === 0, L + ' 0 pedidos de skins590.js antes de Jogar (0 KB inicial)');
    playing = true;
    await ev(() => { MBD.home().data.intro = true; });
    mk('clicando Jogar'); await ev(() => document.getElementById('play').click());
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && ' + R, { timeout: 1500000 });
    mk('módulos carregados');
    await sleep(5000);
    ok(reqs.includes('depois'), L + ' skins590.js carregado só depois de Jogar (via t483)');
    const novE = await ev(() => MBD.nov().errs.slice());
    ok(!novE.length, L + ' módulos novos sem erros ' + J(novE));

    // ---------- Oficina de Tunagem
    const of = await ev(async () => {
      const G = MBD.nov().get('re513').G, T = MBD.nov().get('tunagem521');
      if (G.player.vehicle) G.leaveCar(true);
      const opened = T.openGarage(); MBD.sim(12, 1 / 30); await new Promise(r => setTimeout(r, 1500));
      const btn = document.getElementById('sk590BtnOficina');
      const txt = btn && btn.textContent;
      if (btn) btn.click();
      MBD.sim(6, 1 / 30); await new Promise(r => setTimeout(r, 1200));
      const S = MBD.nov().get('skins590');
      return { opened, txt, open: S.open, from: S.from, vis: !document.getElementById('sk590').hidden, tunOpen: T.open, key: S.targetKey, skins: document.querySelectorAll('#sk590 .sk').length };
    });
    ok(of.opened && /Skins 3D & Tunagem/.test(of.txt || ''), L + ' botão "🎨 Skins 3D & Tunagem" dentro da Oficina de Tunagem');
    ok(of.open && of.from === 'oficina' && of.vis && !of.tunOpen && of.skins === 12, L + ' estúdio aberto pela oficina com as 12 skins ' + J({ key: of.key, skins: of.skins }));

    // layout do painel
    const lay = await ev(() => {
      const p = document.getElementById('sk590').getBoundingClientRect();
      const btns = [...document.querySelectorAll('#sk590 button')].map(e => e.getBoundingClientRect()).filter(r => r.width > 0);
      const out = btns.filter(r => r.left < -1 || r.right > innerWidth + 1).length; // botões abaixo da dobra ficam na área rolável do painel
      return { p: [p.left, p.top, p.right, p.bottom].map(Math.round), out, W: innerWidth, H: innerHeight, portrait: innerHeight > innerWidth };
    });
    ok(lay.p[0] >= 0 && lay.p[2] <= lay.W && lay.p[1] >= 0 && lay.p[3] <= lay.H && lay.out === 0, L + ' painel do estúdio cabe na tela ' + J(lay.p) + ', botões cortados: ' + lay.out);

    // ---------- skins, acabamento, cores
    const sk = await ev(async () => {
      const S = MBD.nov().get('skins590');
      const res = {};
      for (const id of ['faixas', 'carbono', 'degrade', 'camuflado', 'chamas', 'raio', 'tribal', 'xadrez', 'camaleao', 'toquio', 'neon2088', 'solida']) {
        const btn = document.querySelector('#sk590 .sk[data-skin="' + id + '"]'); btn.click();
        const d = S.debug(); res[id] = { skin: d.data.skin, mapped: d.mappedMeshes, canvas: d.canvasTextures, body: d.bodyMeshes, size: S.target._sk590Mat && S.target._sk590Mat.map.image.width };
      }
      document.querySelector('#sk590 .tabs [data-tab="pintura"]').click();
      const fins = {};
      for (const f of ['metalico', 'fosco', 'cromado', 'perolado', 'neon', 'brilho']) { document.querySelector('#sk590 [data-finish="' + f + '"]').click(); const m = S.target._sk590Mat; fins[f] = { fin: S.debug().data.finish, metal: +m.metalness.toFixed(2), rough: +m.roughness.toFixed(2) }; }
      document.querySelector('#sk590 [data-base="#0a6cff"]').click();
      document.querySelector('#sk590 [data-detail="#f5c518"]').click();
      const d = S.debug();
      return { res, fins, base: d.data.base, detail: d.data.detail };
    });
    const skOk = Object.entries(sk.res).every(([id, r]) => r.skin === id && r.body > 0 && r.mapped === r.body && r.canvas === r.body && r.size === 1024);
    ok(skOk, L + ' 12 skins aplicadas: CanvasTexture 1024×1024 no material da carroceria ' + J(Object.fromEntries(Object.entries(sk.res).map(([k, r]) => [k, r.mapped + '/' + r.body]))));
    const f = sk.fins;
    ok(f.fosco.rough > f.brilho.rough && f.cromado.metal > f.brilho.metal && f.cromado.rough < f.brilho.rough && f.metalico.metal > f.brilho.metal && Object.values(f).every(x => x.fin), L + ' acabamentos mudam o material (fosco rugoso, cromado espelhado, metálico) ' + J(f));
    ok(sk.base === '#0a6cff' && sk.detail === '#f5c518', L + ' cor base e cor de detalhe personalizadas ' + J({ base: sk.base, detail: sk.detail }));

    // ---------- peças 3D
    const pc = await ev(async () => {
      const S = MBD.nov().get('skins590');
      document.querySelector('#sk590 .tabs [data-tab="pecas"]').click();
      const want = { spoiler: 'dupla', kit: 'pro', capo: 'duplo', rodas: 'neon', susp: 'corrida', under: 'roxo', escape: 'quadruplo' };
      for (const k in want) document.querySelector('#sk590 [data-part="' + k + '"][data-opt="' + want[k] + '"]').click();
      const d = S.debug(); const v = S.target;
      MBD.sim(3, 1 / 30);
      let lights = 0; if (v._sk590Under) v._sk590Under.traverse(o => { if (o.isLight) lights++; });
      return { data: d.data, parts: d.parts, lights, under: !!v._sk590Under, wheels: v._sk590WheelOverlays ? v._sk590WheelOverlays.length : 0, bodyY: +v.body.position.y.toFixed(3), capoOpts: ['original', 'entrada', 'carbono'].map(o => { document.querySelector('#sk590 [data-part="capo"][data-opt="' + o + '"]').click(); return S.debug().parts.filter(p => p.startsWith('sk590_capo')).length; }) };
    });
    const P = pc.parts;
    ok(pc.data.spoiler === 'dupla' && P.includes('sk590_spoiler_dupla') && P.includes('sk590_spoiler_dupla2'), L + ' aerofólio Asa Dupla de Corrida aplicado');
    ok(pc.data.kit === 'pro' && P.includes('sk590_kit_splitter') && P.includes('sk590_kit_saia') && P.includes('sk590_kit_difusor'), L + ' body kit Corrida Pro (splitter + saias + difusor)');
    ok(pc.capoOpts[1] > 0 && pc.capoOpts[2] > 0 && P.includes('sk590_capo_duplo'), L + ' capô: Entrada de Ar, Carbono e Duplo Turbo Vent ' + J(pc.capoOpts));
    ok(pc.data.rodas === 'neon' && pc.wheels === 4, L + ' rodas Neon Rim nas 4 rodas (' + pc.wheels + ')');
    ok(pc.data.susp === 'corrida' && pc.bodyY < -0.05, L + ' suspensão Corrida Baixa rebaixa a carroceria (y ' + pc.bodyY + ')');
    ok(pc.under && pc.lights === 0, L + ' neon sob o chassi roxo com malha emissiva e 0 luzes dinâmicas');
    ok(pc.data.escape === 'quadruplo' && P.filter(p => p === 'sk590_escape').length === 4, L + ' escapamento quádruplo (4 ponteiras + chamas)');

    // ---------- desempenho
    const pf = await ev(() => {
      const S = MBD.nov().get('skins590');
      document.querySelector('#sk590 .tabs [data-tab="perf"]').click();
      for (const k of ['motor', 'turbo', 'freios', 'pneus']) for (let i = 0; i < 3; i++) document.querySelector('#sk590 [data-perf="' + k + '"]').click();
      const d = S.debug().data;
      const bad = [S.setField(S.targetKey, 'motor', 4), S.setField(S.targetKey, 'turbo', -1), S.setField(S.targetKey, 'skin', 'ferrari'), S.setField(S.targetKey, 'base', 'red'), S.setField(S.targetKey, '__proto__', 1), S.setField('__proto__', 'skin', 'faixas'), S.setField(S.targetKey, 'spoiler', 'x'), S.setField(S.targetKey, 'pneus', 1.5)];
      return { d, bad, proto: ({}).polluted === undefined && Object.prototype.skin === undefined };
    });
    ok(pf.d.motor === 3 && pf.d.turbo === 3 && pf.d.freios === 3 && pf.d.pneus === 3, L + ' desempenho nível 3 em Motor, Turbo/Nitro, Freios e Pneus ' + J({ m: pf.d.motor, t: pf.d.turbo, f: pf.d.freios, p: pf.d.pneus }));
    ok(pf.bad.every(x => x === false) && pf.proto, L + ' valores inválidos rejeitados ' + J(pf.bad));

    // presets
    const pr = await ev(() => { const S = MBD.nov().get('skins590'); document.querySelector('#sk590 .tabs [data-tab="presets"]').click(); const n = document.querySelectorAll('#sk590 [data-preset]').length; document.querySelector('#sk590 [data-preset="cyber"]').click(); return { n, d: S.debug().data, bad: S.applyPreset(S.targetKey, 'constructor') }; });
    await ev(() => document.querySelector('#sk590 .tabs [data-tab="skins"]').click());
    ok(pr.n === 4 && pr.d.skin === 'neon2088' && pr.d.finish === 'neon' && pr.bad === false, L + ' 4 presets; Cyber 2088 aplica skin Circuito Neon 2088 + Neon Glow');

    if (name === 'desktop') { await hide(); await sleep(800); await page.screenshot({ path: path.join(OUT, 'final-' + TAG + '-oficina-skins.png') }); console.log('SHOT final-solara-oficina-skins.png'); }
    if (name !== 'desktop') { fs.mkdirSync(path.join(OUT, 'rev'), { recursive: true }); await hide(); await sleep(500); await page.screenshot({ path: path.join(OUT, 'rev/' + TAG + '-' + name + '-estudio.png') }); }

    // ---------- dirigir com a tunagem: medir desempenho
    const runDrive = async () => ev(() => {
      const G = MBD.nov().get('re513').G; const v = G.player.vehicle; if (!v) return null;
      MBD.keys.add('KeyW'); let mx = 0; const v0 = Math.abs(v.vf || 0);
      for (let i = 0; i < 75; i++) { MBD.sim(1, 1 / 30); mx = Math.max(mx, Math.abs(v.vf || v.speed || 0)); }
      const vAcc = Math.abs(v.vf || 0);
      MBD.keys.delete('KeyW');
      // frenagem
      MBD.keys.add('KeyS'); let steps = 0; for (let i = 0; i < 150 && Math.abs(v.vf || 0) > 1; i++) { MBD.sim(1, 1 / 30); steps++; }
      MBD.keys.delete('KeyS');
      return { mx: +mx.toFixed(2), vAcc: +vAcc.toFixed(2), brakeSteps: steps, x: v.x, z: v.z, h: v.h };
    });
    const place = async () => ev(() => {
      const G = MBD.nov().get('re513').G; const S = MBD.nov().get('skins590');
      const v = S.target;
      if (G.player.vehicle !== v) { if (G.player.vehicle) G.leaveCar(true); G.enterCar(v); }
      // pista: reta longa na avenida; reposiciona sempre no mesmo ponto
      v.place(-86, 1080, Math.PI); v.vf = 0; if ('vx' in v) v.vx = 0; if ('vz' in v) v.vz = 0;
      MBD.sim(10, 1 / 30);
    });
    // baseline sem tunagem
    await ev(() => { const S = MBD.nov().get('skins590'); S.resetKey(S.targetKey); S.close(true); });
    await place();
    const base = await runDrive();
    // com tunagem nível 3
    await ev(async () => {
      const S = MBD.nov().get('skins590'); const k = S.keyOf(S.G.player.vehicle);
      for (const f of ['motor', 'turbo', 'freios', 'pneus']) S.setField(k, f, 3);
      S.setField(k, 'skin', 'chamas'); S.setField(k, 'spoiler', 'gt'); S.setField(k, 'under', 'ciano'); S.setField(k, 'escape', 'quadruplo'); S.setField(k, 'rodas', 'sport5');
    });
    await place();
    const tuned = await runDrive();
    ok(base && tuned && tuned.mx > base.mx * 1.05 && tuned.vAcc > base.vAcc * 1.03, L + ' desempenho real: velocidade após 2,5 s base ' + (base && base.vAcc) + ' → tunado ' + (tuned && tuned.vAcc) + ' m/s; pico ' + (base && base.mx) + ' → ' + (tuned && tuned.mx));
    ok(base && tuned && tuned.brakeSteps <= base.brakeSteps, L + ' freios nível 3: parada em ' + (tuned && tuned.brakeSteps) + ' passos (base ' + (base && base.brakeSteps) + ')');

    // ---------- persistência
    const ps = await ev((STORE) => { let p = null; try { p = JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) { } return p; }, STORE);
    ok(ps && ps.v === 1 && ps.cars && Object.values(ps.cars).some(c => c.motor === 3 && c.skin === 'chamas'), L + ' configuração salva no localStorage (' + STORE + ')');

    // HUD sem sobreposição enquanto dirige
    await sleep(800);
    const hud = await ev(() => {
      const vis = e => { if (!e || e.hidden) return false; const c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.06) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth; };
      const els = [...document.querySelectorAll('button, [role=button], .btn, a, input, select, #mapw, #spd, #stick, #knob, #topR, #topBar, #area, #volante541, [id$="Hud"]')].filter(e => e.id !== 'driveHud') /* driveHud é o contêiner de tela inteira dos controles de direção (inset:0, pointer-events:none) */.filter(e => vis(e) && !e.closest('#sk590') && !e.closest('#g589'));
      const rects = els.map(e => [e, e.getBoundingClientRect()]); const pairs = [];
      for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) { const a = rects[i][1], b = rects[j][1]; if (!(a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1)) { const ea = rects[i][0], eb = rects[j][0]; if (ea.contains(eb) || eb.contains(ea)) continue; const ids = [ea.id, eb.id]; if (ids.includes('mapw') && ids.some(x => ['bClean', 'bEye2', 'bEye3', 'ofr586Btn'].includes(x))) continue; pairs.push((ea.id || ea.className || ea.tagName) + '×' + (eb.id || eb.className || eb.tagName)); } }
      return { n: els.length, pairs: pairs.slice(0, 8), studioHidden: document.getElementById('sk590').hidden };
    });
    ok(hud.pairs.length === 0 && hud.studioHidden, L + ' HUD dirigindo com carro tunado: ' + hud.n + ' elementos, sobreposições ' + J(hud.pairs));

    // ---------- Garagem 50
    const garId = TAG === 'solara' ? 'vento-gt' : 'vento-gt-2088';
    const ga = await ev(async (garId) => {
      const G = MBD.nov().get('re513').G, GR = MBD.nov().get('garagem589');
      if (G.player.vehicle) G.leaveCar(true);
      GR.openPanel(garId); MBD.sim(6, 1 / 30); await new Promise(r => setTimeout(r, 800));
      const btn = document.getElementById('sk590BtnGaragem'); const txt = btn && btn.textContent;
      if (btn) btn.click();
      MBD.sim(6, 1 / 30); await new Promise(r => setTimeout(r, 1200));
      const S = MBD.nov().get('skins590');
      const opened = { btn: !!btn, txt, open: S.open, from: S.from, key: S.targetKey, garClosed: !GR.open };
      document.querySelector('#sk590 .tabs [data-tab="presets"]').click();
      document.querySelector('#sk590 [data-preset="' + (S.isNeon ? 'cyber' : 'street') + '"]').click();
      await new Promise(r => setTimeout(r, 1200));
      const d = S.debug();
      return { opened, d };
    }, garId);
    ok(ga.opened.btn && /Skins 3D & Tunagem/.test(ga.opened.txt || ''), L + ' botão "🎨 Skins 3D & Tunagem" no painel da Garagem 50');
    ok(ga.opened.open && ga.opened.from === 'garagem' && ga.opened.key === 'g:' + garId && ga.opened.garClosed, L + ' estúdio aberto pela Garagem 50 para o veículo escolhido ' + J(ga.opened));
    ok(ga.d.bodyMeshes > 0 && ga.d.mappedMeshes === ga.d.bodyMeshes && ga.d.canvasTextures === ga.d.bodyMeshes && ga.d.parts.includes('sk590_underglow'), L + ' skin 3D + peças aplicadas no carro da Garagem 50 ' + J({ skin: ga.d.data.skin, mapped: ga.d.mappedMeshes + '/' + ga.d.bodyMeshes }));
    if (name === 'desktop' && TAG === 'solara') { await hide(); await sleep(800); await page.screenshot({ path: path.join(OUT, 'final-solara-garagem-skin.png') }); console.log('SHOT final-solara-garagem-skin.png'); }
    const gd = await ev(() => { const G = MBD.nov().get('re513').G; const S = MBD.nov().get('skins590'); S.close(true); MBD.sim(20, 1 / 30); const v = G.player.vehicle; return { inCar: !!v, g: v && v.g589, key: v && S.keyOf(v), applied: v && v._sk590Key, mapped: S.debug().mappedMeshes }; });
    ok(gd.inCar && gd.g === garId && gd.applied === 'g:' + garId && gd.mapped > 0, L + ' Dirigir agora: sai da Garagem 50 dirigindo o carro com skin e tunagem ' + J(gd));

    // celular
    const ph = await ev(async () => { const G = MBD.nov().get('re513').G; G.ui.openPhone(); await new Promise(r => setTimeout(r, 300)); const a = document.querySelector('#phBody .apps [data-p="skins590"]'); return a && a.textContent; });
    ok(/Oficina 3D/.test(ph || ''), L + ' celular do jogo tem o app "🎨 Oficina 3D" (' + ph + ')');
    await ev(() => { const G = MBD.nov().get('re513').G; if (G.ui.closePhone) G.ui.closePhone(); });

    // memória / texturas
    const mem = await ev(() => { const G = MBD.nov().get('re513').G; const r = G.renderer || (G.gfx && G.gfx.renderer); const S = MBD.nov().get('skins590'); return { tex: r && r.info ? r.info.memory.textures : null, heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, cache: S.debug().texCache }; });
    ok((mem.tex == null || mem.tex < 400) && (mem.heap == null || mem.heap < 400) && mem.cache <= 28, L + ' orçamento: texturas ' + mem.tex + ' (<400), heap ' + mem.heap + ' MB (<400), cache de skins ' + mem.cache);
    ok(errs.length === e0, L + ' sem erros de página (' + (errs.length - e0) + ')');
    summary[name] = { base, tuned, mem };
  }

  // ---------- capturas finais do carro tunado rodando (desktop)
  if (!ONLY || ONLY.includes('desktop')) {
    await page.setViewport({ width: 1280, height: 720, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
    await page.goto('http://127.0.0.1:' + PORT + '/?q=medium', { waitUntil: 'load', timeout: 900000 });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 1500000 });
    await ev(() => { MBD.home().data.intro = true; document.getElementById('play').click(); });
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && ' + R, { timeout: 1500000 });
    await sleep(4000);
    await ev(async (garId) => { const G = MBD.nov().get('re513').G, GR = MBD.nov().get('garagem589'); if (G.player.vehicle) G.leaveCar(true); GR.drive(garId); MBD.sim(10, 1 / 30); }, TAG === 'solara' ? 'vento-gt' : 'vento-gt-2088');
    await ev(async (TAG) => {
      const G = MBD.nov().get('re513').G, S = MBD.nov().get('skins590');
      const v = G.player.vehicle;
      const k = S.keyOf(v);
      if (TAG === 'neon') S.applyPreset(k, 'cyber'); else { S.applyPreset(k, 'street'); S.setField(k, 'skin', 'chamas'); S.setField(k, 'base', '#0a6cff'); S.setField(k, 'detail', '#f5c518'); S.setField(k, 'under', 'ciano'); }
      // lugar aberto: avenida
      v.place(-86, 1075, Math.PI * 0.9); MBD.sim(5, 1 / 30);
      MBD.keys.add('KeyW'); for (let i = 0; i < 40; i++) MBD.sim(1, 1 / 30); MBD.keys.delete('KeyW');
    }, TAG);
    await hide();
    // câmera de 3/4 traseira baixa para mostrar aerofólio e underglow
    await ev(() => {
      const G = MBD.nov().get('re513').G; const cam = G.camera; const v = G.player.vehicle;
      cam._sk590lock = true;
      if (!cam._origUpd590) { cam._origUpd590 = cam.updateMatrixWorld; }
      const fx = Math.sin(v.h), fz = Math.cos(v.h);
      const a = v.h + 2.5;
      cam.position.set(v.x + Math.sin(a) * 6.2, v.y + 1.5, v.z + Math.cos(a) * 6.2);
      cam.lookAt(v.x, v.y + 0.5, v.z);
      cam.updateMatrixWorld = function (...args) { if (cam._sk590lock) { cam.position.set(v.x + Math.sin(a) * 6.2, v.y + 1.5, v.z + Math.cos(a) * 6.2); cam.lookAt(v.x, v.y + 0.5, v.z); } return cam._origUpd590.apply(this, args); };
    });
    await sleep(1200);
    const file = TAG === 'solara' ? 'final-solara-carro-tunado.png' : 'final-neon-carro-tunado.png';
    await page.screenshot({ path: path.join(OUT, file) }); console.log('SHOT ' + file);
    await ev(() => { const cam = MBD.nov().get('re513').G.camera; if (cam._origUpd590) { cam.updateMatrixWorld = cam._origUpd590; delete cam._origUpd590; } cam._sk590lock = false; });

    // ---------- persistência após recarregar + dados inválidos
    await page.reload({ waitUntil: 'load', timeout: 900000 });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 1500000 });
    await ev(() => { MBD.home().data.intro = true; document.getElementById('play').click(); });
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && ' + R, { timeout: 1500000 });
    await sleep(3000);
    const rl = await ev((STORE) => { const S = MBD.nov().get('skins590'); const keys = Object.keys(S.cars); return { keys, saved: S.debug().saved, store: JSON.parse(localStorage.getItem(STORE) || 'null') }; }, STORE);
    ok(rl.saved >= 1, TAG + ' skins/tunagens continuam salvas depois de recarregar (' + rl.saved + ' veículos: ' + rl.keys.join(', ') + ')');
    const mal = await ev((STORE) => {
      const S = MBD.nov().get('skins590');
      const cases = [
        '{"v":1,"cars":{"__proto__":{"skin":"faixas"}},"sig":"x"}',
        '{"v":1,"cars":{"t:sport":{"skin":"faixas","motor":99}},"sig":"x"}',
        '{"v":1,"cars":{"t:sport":{"skin":"<img>"}},"sig":"x"}',
        '{"v":1,"cars":{"t:sport":{"base":"javascript:alert(1)"}},"sig":"x"}',
        '{"v":1,"cars":[],"sig":"x"}', 'lixo',
        JSON.stringify({ v: 1, cars: { 't:sport': { skin: 'faixas' } }, sig: 'deadbeef' }),
      ];
      const res = [];
      for (const c of cases) { localStorage.setItem(STORE, c); const r = S.reloadFromStorage(); res.push({ r, saved: S.debug().saved }); }
      return { res, proto: Object.prototype.skin === undefined && ({}).skin === undefined };
    }, STORE);
    ok(mal.res.every(x => x.r === false && x.saved === 0) && mal.proto, TAG + ' dados inválidos/adulterados no localStorage rejeitados com fallback seguro ' + J(mal.res.map(x => x.r)) + ', protótipo intacto');
  }
  await b.close();
  console.log('\nRESUMO ' + TAG + ' ' + J(summary));
  console.log('RESULTADO ' + TAG + ': ' + oks + ' OK, ' + fails.length + ' falhas'); if (fails.length) { console.log(fails.join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
