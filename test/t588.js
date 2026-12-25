// t588: Relógio 3D — relógio no pulso do avatar, mostrador/atalho em área livre do HUD, app no celular do jogo,
// 3 abas com dados reais ao vivo (Progresso, Telemetria, Guia & Botões), IA da Solara, orçamento e segurança estática.
// Uso: PORT=8971 node test/t588.js solara   |   PORT=8972 node test/t588.js neon
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 8971;
const TAG = process.argv[2] || 'solara';
const OUT = process.env.OUT || '/workspace/acdm53';
const ONLY = process.env.VP || '';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = []; let oks = 0; const summary = {};
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (c) oks++; else fails.push(m); };
const J = (o) => JSON.stringify(o);
const T0 = Date.now(); const mk = (m) => console.log('  … [' + ((Date.now() - T0) / 1000).toFixed(0) + ' s] ' + m);
const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');

// ---------------------------------------------------------------- auditoria estática
const s = rd('relogio588.js'), s483 = rd('t483.js'), kb = rd('solara582kb.js');
const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const code = s.replace(/^\s*\/\/.*$/gm, '');
ok(!/innerHTML|outerHTML|insertAdjacentHTML\s*\(|document\.write\s*\(/.test(code), 'segurança: sem innerHTML/outerHTML/insertAdjacentHTML/document.write (só createElement/textContent)');
ok(!/\beval\s*\(|new\s+Function\s*\(|setTimeout\s*\(\s*['"]|setInterval\s*\(/.test(code), 'segurança: sem eval/new Function/timers com texto');
ok(!/https?:\/\/|\/\/[a-z0-9-]+\.[a-z]{2,}\//i.test(code), 'segurança: sem URLs externas');
ok(!/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|import\s*\(|new\s+Image\s*\(|\.src\s*=/.test(code), 'segurança: sem rede, sem import dinâmico, sem carregar imagens de fora');
ok(!/localStorage|sessionStorage|document\.cookie|indexedDB/.test(code), 'segurança: não mexe direto no armazenamento (usa G.save do jogo)');
ok(/_loadSave\(\)[\s\S]{0,700}hasOwnProperty\.call\(KEYS/.test(code) && /zones\.filter\(z => typeof z === 'string' && z\.length < 40/.test(code), 'segurança: save validado por lista branca (tecla) e filtro de texto (áreas)');
ok((code.match(/textContent/g) || []).length >= 8 && (code.match(/createElement/g) || []).length >= 3, 'segurança: DOM seguro (createElement/textContent)');
ok(!/PointLight|SpotLight|requestAnimationFrame|new Worker/.test(code), 'desempenho: sem luzes dinâmicas, sem rAF/worker próprio (usa o laço do t483)');
const bad = /\b(porra|merda|caralho|bosta|cacete|puta|viado|foda|idiota|burro|otario|gostosa|safad)/i;
const brands = /\b(apple|iphone|samsung|galaxy watch|rolex|casio|garmin|fitbit|swatch|omega|seiko|citizen|tag heuer|sony|nintendo|sega|capcom|pok[eé]mon|mario|coca|pepsi|toyota|honda|nissan|yamaha|ducati|kawasaki|ferrari|lamborghini|porsche|nike|adidas|gta|red bull|monster energy|google|whatsapp|tiktok|instagram)\b/i;
const kbNew = kb.slice(kb.indexOf("id: 'relogio-3d'"), kb.indexOf("id: 'agradecimento'"));
const uiTxt = (s.match(/'[^'\n]*'/g) || []).join(' ').replace(/-apple-system/g, ''); // nome genérico de fonte do sistema no CSS
ok(!bad.test(s) && !bad.test(kbNew), 'conteúdo: sem palavrões nem duplo sentido (módulo + tópicos novos da IA)');
ok(!brands.test(uiTxt) && !brands.test(kbNew), 'conteúdo: sem marcas/direitos autorais (textos do módulo + tópicos novos da IA)');
ok(s483.includes("['relogio588', './relogio588.js', 'Relogio588']"), 'lazy-load: relogio588 registrado em src/t483.js');
ok(!/relogio588/.test(idx) && !/relogio588/.test(rd('main.js')), 'lazy-load: fora do index.html e do main.js (0 KB inicial)');
ok(['relogio-3d', 'telemetria-relogio', 'progresso-relogio', 'guia-botoes'].every(id => kb.includes("id: '" + id + "'")), 'IA: 4 tópicos novos na base da Solara');
ok(!/'KeyR'|'KeyK'/.test(code) && /KeyI: 'I'/.test(code), 'atalho: tecla I (R = rádio e K já usadas no jogo), com 9 e 0 como alternativas');
if (TAG === 'solara') {
  ok(!fs.existsSync(path.join(root, 'src', 'voadores559.js')), 'Solara Bay: src/voadores559.js não existe');
  ok(!/voador/i.test(s) && !/voador/i.test(kbNew), 'Solara Bay: nada de carro voador no módulo e nos tópicos novos');
} else ok(/id: 'voador'/.test(s) && /voadores559/.test(s), 'Neon: categoria e física de Carros Voadores 2088 no relógio');

const ALLV = [[1280, 720, false, 'desktop'], [412, 915, true, 'android'], [390, 844, true, 'iphone']];
const VPS = ALLV.filter(v => !ONLY || ONLY.split(',').includes(v[3]));
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 1800000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const page = await b.newPage(); page.setDefaultNavigationTimeout(900000); page.setDefaultTimeout(900000); // setViewport com isMobile recarrega a página
  const errs = []; let reqs = [], playing = false;
  page.on('request', r => { if (/relogio588\.js/.test(r.url())) reqs.push(playing ? 'depois' : 'antes'); });
  page.on('pageerror', e => { errs.push(e.message); console.log('PAGEERR', e.message); });
  page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource|ERR_/.test(m.text())) { errs.push(m.text()); console.log('CONSOLE', m.text()); } });
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); } catch (e) {} });
  const ev = (f, ...a) => page.evaluate(f, ...a);
  const R = 'MBD.nov().get("relogio588")';

  for (const [w, h, mob, name] of VPS) {
    const L = TAG + ' ' + name + ' ' + w + 'x' + h; reqs = []; playing = false; const e0 = errs.length;
    await page.setViewport({ width: w, height: h, isMobile: mob, hasTouch: mob, deviceScaleFactor: 1 });
    await page.goto('http://127.0.0.1:' + PORT + '/?q=' + (mob ? 'low' : 'medium'), { waitUntil: 'load', timeout: 900000 });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 1500000 });
    await sleep(2000);
    const perfRes = await ev(() => performance.getEntriesByType('resource').filter(e => /relogio588/.test(e.name)).length);
    ok(reqs.filter(x => x === 'antes').length === 0 && perfRes === 0, L + ' 0 pedidos de relogio588.js antes de Jogar (0 KB inicial)');
    playing = true;
    await ev(() => { MBD.home().data.intro = true; });
    mk('clicando Jogar'); await ev(() => document.getElementById('play').click()); mk('Jogar clicado; aguardando módulos');
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && ' + R, { timeout: 1500000 });
    mk('módulos carregados'); await page.waitForFunction('MBD.state.avatar3d === true', { timeout: 120000 }).catch(() => { }); mk('avatar 3D pronto');
    await ev(() => { MBD.teleport(-600, 30, Math.PI); MBD.sim(12, 1 / 30); });
    await sleep(1200);
    ok(reqs.includes('depois'), L + ' relogio588.js carregado só depois de Jogar');

    mk('pulso');
    // ---------- relógio 3D no pulso do avatar
    const W1 = await ev(() => { const M = MBD.nov().get('relogio588'); M.update(0.6); return M.wristStatus(); });
    ok(W1.attached && W1.onHero && W1.bone === 'LowerArmL' && W1.meshes >= 6 && W1.distHand != null && W1.distHand < 0.15 && ['rl588_caixa', 'rl588_aro', 'rl588_mostrador', 'rl588_pulseira'].every(n => W1.names.includes(n)), L + ' relógio 3D preso ao antebraço/pulso esquerdo do avatar (' + W1.meshes + ' peças: caixa, aro luminoso, mostrador, pulseira, coroa; ' + W1.distHand + ' m da mão)');
    const face = await ev(() => { const M = MBD.nov().get('relogio588'); const m0 = M._min; MBD.nov().get('re513').G.env.hour += 0.25; M._wT = 0; M.update(0.05); return { changed: M._min !== m0, tex: !!M.faceTex.image }; });
    ok(face.changed && face.tex, L + ' mostrador do relógio do pulso acompanha a hora do jogo');
    if (name === 'desktop') {
      const sw = await ev(async () => { const G = MBD.nov().get('re513').G, M = MBD.nov().get('relogio588'); const id0 = G.hero.id; const alt = id0 === 'ela' ? 'ele' : 'ela'; const m0 = G.hero.rig && G.hero.rig.model; G.setAvatar(alt); for (let i = 0; i < 80; i++) { await new Promise(r => setTimeout(r, 150)); if (G.hero.rig && G.hero.rig.model && G.hero.rig.model !== m0) break; } M._wT = 0; M.update(0.05); const a = M.wristStatus(); G.setAvatar(id0); for (let i = 0; i < 80; i++) { await new Promise(r => setTimeout(r, 150)); if (G.hero.rig && G.hero.rig.model && G.hero.rig.model !== a.model) break; } M._wT = 0; M.update(0.05); return { a, b: M.wristStatus(), alt }; });
      ok(sw.a.onHero && sw.a.attached && sw.b.onHero, L + ' troca de avatar: relógio passa para o novo avatar (' + sw.alt + ') e volta junto');
      const ar = await ev(async () => { const M = MBD.nov().get('relogio588'); const T = MBD.nov().get('toquio587'); const mod = await import('/src/toquio587.js'); const f0 = T.data.f.slice(); T.data.f = mod.RELICS.map(r => r.id); T.equip('samurai', true); M._wT = 0; M.update(0.05); const a = M.wristStatus(); T.unequip(true); T.data.f = f0; T._persist(); M._wT = 0; M.update(0.05); return { a, b: M.wristStatus() }; });
      ok(ar.a.armored && ar.a.onHero && !ar.b.armored && ar.b.onHero, L + ' armadura Samurai vestida: relógio maior por cima da braçadeira; sem armadura volta ao tamanho normal');
    }

    mk('atalho/HUD');
    // ---------- atalho compacto em área livre (sem colidir com o HUD)
    const hud = async (tag) => ev((tag) => { const M = MBD.nov().get('relogio588'); M._spot = null; M.update(0.05); M._place = 0; M.update(0.05);
      const vis = e => { if (!e || e.hidden) return false; const c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.06) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth; };
      const me = M.btn.getBoundingClientRect(), shown = vis(M.btn);
      const others = [...document.querySelectorAll('button, [role=button], .btn, a, input, select, #mapw, #spd, #stick, #knob, #topR, #topBar, #area, #volante541, [id$="Hud"]')].filter(e => e !== M.btn && !e.closest('#rl588') && vis(e));
      const over = others.filter(e => { const r = e.getBoundingClientRect(); return !(r.right <= me.left || r.left >= me.right || r.bottom <= me.top || r.top >= me.bottom); }).map(e => e.id || String(e.className).slice(0, 20) || e.tagName);
      return { tag, shown, rect: [me.left, me.top, me.right, me.bottom].map(Math.round), over, n: others.length, inView: me.left >= 0 && me.top >= 0 && me.right <= innerWidth && me.bottom <= innerHeight }; }, tag);
    const H1 = await hud('a pé');
    ok(H1.shown && H1.inView && !H1.over.length, L + ' mostrador ⌚ a pé em ' + J(H1.rect) + ': 0 sobreposições com ' + H1.n + ' botões/painéis do HUD ' + J(H1.over));

    // ---------- abrir pelo mostrador, pelo teclado e pelo celular
    await ev(() => MBD.nov().get('relogio588').close());
    await ev(() => document.getElementById('rl588Btn').click()); await sleep(300);
    const o1 = await ev(() => { const M = MBD.nov().get('relogio588'); return { open: M.open, vis: !document.getElementById('rl588').hidden, tabs: [...document.querySelectorAll('#rl588 [data-tab]')].map(b => b.textContent), dial: !!document.getElementById('rl588Dial') }; });
    ok(o1.open && o1.vis && o1.tabs.length === 3 && o1.dial, L + ' mostrador ⌚ abre o painel 3D com dial e abas ' + J(o1.tabs));
    await ev(() => document.getElementById('rl588Close').click()); await sleep(200);
    ok(await ev(() => !MBD.nov().get('relogio588').open && document.getElementById('rl588').hidden), L + ' ✕ fecha o painel');
    if (!mob) {
      await page.keyboard.press('KeyI'); await sleep(200); const k1 = await ev(() => MBD.nov().get('relogio588').open);
      await page.keyboard.press('Escape'); await sleep(200); const k2 = await ev(() => MBD.nov().get('relogio588').open);
      ok(k1 && !k2, L + ' tecla I abre e Esc fecha');
    }
    const ph = await ev(() => { const G = MBD.nov().get('re513').G, M = MBD.nov().get('relogio588'); G.ui.openPhone(); const app = document.querySelector('#phBody .apps [data-p="relogio588"]'); const had = !!app, label = app && app.textContent; app && app.click(); return { had, label, open: M.open, phone: G.phoneOpen, tab: M.tab }; });
    ok(ph.had && /Relógio 3D/.test(ph.label) && ph.open && !ph.phone, L + ' app "' + ph.label + '" no celular do jogo abre o painel (celular fecha)');

    mk('progresso');
    // ---------- aba Progresso com dados reais
    const pr = await ev(() => { const G = MBD.nov().get('re513').G, M = MBD.nov().get('relogio588'); G.addMoney ? G.addMoney(1588) : (G.save.money += 1588); M.setTab('progresso'); const txt = document.getElementById('rl588Body').textContent; const P = M.readProgress(); const kv = k => { const e = document.querySelector('#rl588Body [data-k="' + k + '"] b'); return e && e.textContent; };
      const T = G.toquio587; const fam = MBD.nov().get('fama529'); return { P, money: G.save.money, shownMoney: kv('dinheiro'), shownFol: kv('seguidores'), fol: fam ? fam.state.followers : G.save.followers, rel: kv('reliquias'), relReal: T ? T.data.f.length : null, areas: kv('areas'), has: ['Rua', 'Drift', 'Circuito', 'Aéreas', 'Jet ski', 'Big Truck', 'Motocross', 'Rally', 'Relíquias', 'Armadura Samurai', 'Armadura Ninja', 'Missões', 'Carros comprados', 'Áreas visitadas'].filter(x => !txt.includes(x)) }; });
    ok(pr.shownMoney === '$ ' + pr.money.toLocaleString('pt-BR') && pr.P.dinheiro === pr.money && pr.shownFol === Math.round(pr.fol).toLocaleString('pt-BR'), L + ' Progresso: dinheiro ' + pr.shownMoney + ' e seguidores ' + pr.shownFol + ' iguais ao save do jogo');
    ok(pr.rel === pr.relReal + ' / 12' && !pr.has.length && pr.P.corridas && Object.keys(pr.P.corridas).length === 8, L + ' Progresso: 8 modalidades de corrida, Tóquio (relíquias ' + pr.rel + '), armaduras, missões, itens e áreas ' + J(pr.has));

    mk('telemetria/guia');
    // ---------- Telemetria e Guia ao vivo: a pé → no carro
    await ev(() => MBD.nov().get('relogio588').setTab('telemetria'));
    const foot = await ev(() => { const G = MBD.nov().get('re513').G, M = MBD.nov().get('relogio588'); if (G.player.vehicle) G.leaveCar(true); MBD.teleport(-600, 6, Math.PI); MBD.sim(6, 1 / 30); const t0 = M.readTelemetry(); MBD.keys.add('KeyW'); MBD.keys.add('ShiftLeft'); let mx = 0; for (let i = 0; i < 70; i++) { G.camYaw = Math.PI; MBD.sim(1, 1 / 30); mx = Math.max(mx, M.tel.kmh); } const t1 = M.readTelemetry(); MBD.keys.delete('KeyW'); MBD.keys.delete('ShiftLeft'); M.update(0.6); const t2 = M.readTelemetry(); M._render(); const shown = document.querySelector('#rl588Body [data-k="kmh"] b').textContent; const g = M.guideSnapshot(); return { t0, t1, t2, mx: +mx.toFixed(1), shown, g }; });
    ok(foot.t1.modo === 'pe' && foot.mx > 8 && Math.abs(foot.t1.z - foot.t0.z) > 5 && foot.t1.energia != null, L + ' Telemetria a pé: ' + foot.mx + ' km/h no pico, Z ' + foot.t0.z + ' → ' + foot.t1.z + ', energia ' + Math.round(foot.t1.energia) + '%, G ' + foot.t1.g);
    ok(foot.t2.zona === 'Distrito Tóquio' && foot.g.ctx === 'toquio', L + ' zona "' + foot.t2.zona + '" e guia contextual a pé no Tóquio → "' + foot.g.nome + '"');
    const car = await ev(() => { const G = MBD.nov().get('re513').G, M = MBD.nov().get('relogio588'); MBD.teleport(-640, 4, Math.PI / 2); MBD.sim(3, 1 / 30); const v = G.vehicles.find(v => !v.npc && !v.ofr586 && !v.spec.air && !v.spec.boat && v.type !== 'moto' && v.type !== 'bus' && !v.spec.big); v.parked = false; G.enterCar(v); MBD.teleport(-650, 4, Math.PI / 2); MBD.sim(4, 1 / 30); M.update(0.6);
      MBD.keys.add('KeyW'); let mx = 0, g = 0, rpm = 0, xs = []; for (let i = 0; i < 110; i++) { MBD.sim(1, 1 / 30); mx = Math.max(mx, M.tel.kmh); g = Math.max(g, M.tel.g); rpm = Math.max(rpm, M.tel.rpm || 0); } MBD.keys.delete('KeyW'); M.update(0.6); const t = M.readTelemetry(); M._render(); const shown = document.querySelector('#rl588Body [data-k="kmh"] b').textContent; M.setTab('guia'); const gs = M.guideSnapshot(); const ctxTxt = document.querySelector('#rl588Body .rlCtx').textContent; const onBtn = document.querySelector('#rl588Body .rlCats .ctx'); return { t, mx: +mx.toFixed(1), g: +g.toFixed(2), rpm: +rpm.toFixed(2), shown, gs, ctxTxt, ctxBtn: onBtn && onBtn.dataset.cat, type: v.type }; });
    ok(car.t.modo === 'carro' && car.mx > 20 && car.g > 0.05 && car.rpm > 0.1 && car.t.marcha != null, L + ' Telemetria no carro (' + car.type + '): ' + car.mx + ' km/h no pico, força G ' + car.g + ', rotação ' + Math.round(car.rpm * 100) + '%, marcha ' + car.t.marcha + ', drift ' + car.t.drift + '°, alt ' + car.t.alt + ' m, X/Z ' + car.t.x + '/' + car.t.z + ' (' + car.t.zona + ')');
    ok(foot.g.ctx !== car.gs.ctx && car.gs.ctx === 'carro' && car.ctxBtn === 'carro' && /Carro/.test(car.ctxTxt), L + ' Guia contextual muda sozinho: a pé "' + foot.g.ctx + '" → no carro "' + car.gs.ctx + '" (' + car.gs.nome + ', ' + car.gs.itens + ' controles teclado + toque)');
    const cats = await ev(() => { const M = MBD.nov().get('relogio588'); const out = []; for (const b of [...document.querySelectorAll('#rl588Body .rlCats button')]) { const id = b.dataset.cat; document.querySelector('#rl588Body .rlCats [data-cat="' + id + '"]').click(); const tb = document.querySelector('#rl588Body table'); out.push([id, tb && tb.dataset.cat, tb ? tb.querySelectorAll('tbody tr').length : 0]); } M.cat = null; M._renderGuide(true); return { out, snap: M.guideSnapshot() }; });
    const nCat = TAG === 'solara' ? 8 : 9;
    ok(cats.out.length === nCat && cats.out.every(c => c[0] === c[1] && c[2] >= 4), L + ' ' + cats.out.length + ' categorias navegáveis com teclado + toque ' + J(cats.out.map(c => c[0] + ':' + c[2])));
    if (TAG === 'solara') ok(!/voador/i.test(cats.snap.text) && !cats.snap.cats.includes('voador'), L + ' guia sem carros voadores no Solara Bay');
    else ok(cats.snap.cats.includes('voador') && /Carros Voadores/.test(cats.snap.text), L + ' guia com Carros Voadores 2088 só no Neon');
    const H2 = await hud('no carro');
    ok(!H2.over.length && (H2.shown ? H2.inView : true), L + ' mostrador ⌚ no carro ' + (H2.shown ? 'em ' + J(H2.rect) : 'recolhido (sem área livre)') + ': 0 sobreposições com ' + H2.n + ' botões/painéis ' + J(H2.over));
    summary[name] = { pe: H1.rect, carro: H2.shown ? H2.rect : 'recolhido', kmhPe: foot.mx, kmhCarro: car.mx, g: car.g };

    mk('IA');
    // ---------- IA da Solara
    const ai = await ev(() => { const m = MBD.nov().get('solara557'); const Q = [['como abro o relógio 3d?', 'relogio-3d'], ['para que serve o relógio no pulso?', 'relogio-3d'], ['como vejo a telemetria?', 'telemetria-relogio'], ['como ver a força g e a altitude?', 'telemetria-relogio'], ['onde vejo meu progresso?', 'progresso-relogio'], ['quantas corridas eu venci?', 'progresso-relogio'], ['tem um guia de botões?', 'guia-botoes'], ['quais botões usar agora?', 'guia-botoes'], ['quais são os controles?', 'controles']];
      return Q.map(([q, id]) => { const r = m.kb.answer(q, m.city, { seen: {}, recent: [] }, m.kb.readContext(m.G, m.city), { saud: 'Oi', badge: '', audio: null }, { phrase: '' }); return [q, id, r && r.id, r && r.text.slice(0, 70)]; }); });
    const aiOk = ai.filter(a => a[1] === a[2]).length; ai.filter(a => a[1] !== a[2]).forEach(a => console.log('   IA errou: ' + J(a)));
    ok(aiOk === ai.length, L + ' IA da Solara responde sobre Relógio 3D, telemetria, progresso e guia: ' + aiOk + '/' + ai.length);
    if (TAG === 'solara') ok(!ai.some(a => /voador/i.test(a[3] || '')), L + ' respostas da IA sem carro voador no Solara Bay');

    mk('orçamento');
    // ---------- orçamento
    await sleep(2500);
    const Bd = await ev(() => { if (window.gc) window.gc(); const G = MBD.nov().get('re513').G; return { heap: performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null, tex: G.renderer.info.memory.textures, geo: G.renderer.info.memory.geometries, novErrs: MBD.nov().errs.slice() }; });
    ok(Bd.heap < 400, L + ' heap ' + Bd.heap.toFixed(1) + ' MB < 400');
    ok(Bd.tex < 400, L + ' texturas ' + Bd.tex + ' < 400');
    ok(!Bd.novErrs.length, L + ' sem erros nos módulos novos ' + J(Bd.novErrs));
    Object.assign(summary[name], { heap: +Bd.heap.toFixed(1), tex: Bd.tex, geo: Bd.geo });

    // ---------- capturas (só no desktop)
    if (name === 'desktop') {
      mk('capturas');
      const shot = async (f) => { await sleep(2600); await page.screenshot({ path: path.join(OUT, f) }); console.log('SHOT ' + path.join(OUT, f)); };
      await ev(() => { const SC = MBD.nov().get('re513').G.scene; if (!SC._t588hook) { SC._t588hook = true; const prev = SC.onBeforeRender; SC.onBeforeRender = function (...a) { if (prev) prev.apply(this, a); const v = window._view; if (v) { const c = MBD.cam(); c.position.set(v[0][0], v[0][1], v[0][2]); c.lookAt(v[1][0], v[1][1], v[1][2]); c.updateMatrixWorld(); } }; } });
      // relógio no pulso (close)
      await ev(() => { const G = MBD.nov().get('re513').G, M = MBD.nov().get('relogio588'); M.close(); if (G.player.vehicle) G.leaveCar(true); MBD.teleport(-600, 20, Math.PI); MBD.sim(8, 1 / 30); M._wT = 0; M.update(0.05); const w = M.wrist; w.updateMatrixWorld(true); const p = w.getWorldPosition(new w.position.constructor()); const d = w.getWorldDirection(new w.position.constructor()); window._view = [[p.x + d.x * 0.55, p.y + 0.18 + d.y * 0.3, p.z + d.z * 0.55], [p.x, p.y, p.z]]; });
      await shot(TAG + '-relogio-pulso.png');
      await ev(() => { window._view = null; });
      if (TAG === 'solara') {
        await ev(() => { const M = MBD.nov().get('relogio588'); M.openPanel('progresso'); M._render(); });
        await shot('solara-relogio-progresso.png');
        await ev(() => { const G = MBD.nov().get('re513').G, M = MBD.nov().get('relogio588'); const v = G.vehicles.find(v => !v.npc && !v.ofr586 && !v.spec.air && !v.spec.boat && v.type !== 'moto' && v.type !== 'bus' && !v.spec.big); v.parked = false; G.enterCar(v); MBD.teleport(-650, 4, Math.PI / 2); MBD.sim(4, 1 / 30); MBD.keys.add('KeyW'); MBD.sim(70, 1 / 30); M.openPanel('telemetria'); M._render(); });
        await shot('solara-relogio-telemetria.png');
        await ev(() => { const M = MBD.nov().get('relogio588'); MBD.sim(20, 1 / 30); M.openPanel('guia'); M._render(); });
        await shot('solara-relogio-guia.png');
        await ev(() => { MBD.keys.delete('KeyW'); });
      } else {
        await ev(() => { const G = MBD.nov().get('re513').G, M = MBD.nov().get('relogio588'); const v = G.vehicles.find(v => !v.npc && !v.ofr586 && !v.spec.air && !v.spec.boat && v.type !== 'moto' && v.type !== 'bus' && !v.spec.big); v.parked = false; G.enterCar(v); MBD.teleport(-650, 4, Math.PI / 2); MBD.sim(4, 1 / 30); MBD.keys.add('KeyW'); MBD.sim(70, 1 / 30); M.openPanel('telemetria'); M._render(); });
        await shot('neon-relogio.png');
        await ev(() => { const M = MBD.nov().get('relogio588'); MBD.sim(10, 1 / 30); M.openPanel('guia'); M._render(); });
        await shot('neon-relogio-guia.png');
        await ev(() => { MBD.keys.delete('KeyW'); });
      }
      await ev(() => MBD.nov().get('relogio588').close());
    }
    ok(errs.length === e0, L + ' errs: ' + J(errs.slice(e0)));
  }
  await b.close();
  console.log('\nRESUMO ' + TAG + ' ' + J(summary));
  console.log('RESULTADO ' + TAG + ': ' + oks + ' OK, ' + fails.length + ' falhas'); if (fails.length) { console.log(fails.join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
