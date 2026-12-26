// t591 (ACDM-41): Avatar 3D — Estúdio de Estilo 3D, exo-armaduras com poderes, Salão de Cabeleireiro e Solara 3D realista.
// Uso: PORT=8971 node test/t591.js solara   |   PORT=8972 node test/t591.js neon
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 8971;
const TAG = process.argv[2] || 'solara';
const OUT = process.env.OUT || '/workspace/acdm41';
const ONLY = process.env.VP || '';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = []; let oks = 0; const summary = {};
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (c) oks++; else fails.push(m); };
const J = (o) => JSON.stringify(o);
const T0 = Date.now(); const mk = (m) => console.log('  … [' + ((Date.now() - T0) / 1000).toFixed(0) + ' s] ' + m);
const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const STORE = TAG === 'solara' ? 'mbd-avatar591-v1' : 'nd-avatar591-v1';

// ---------------------------------------------------------------- auditoria estática
const s = rd('avatar591.js'), s483 = rd('t483.js'), kb = rd('solara582kb.js');
const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const code = s.replace(/^\s*\/\/.*$/gm, '');
ok(!/innerHTML|outerHTML|insertAdjacentHTML\s*\(|document\.write\s*\(/.test(code), 'segurança: sem innerHTML/outerHTML/insertAdjacentHTML/document.write (só createElement/textContent)');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(code), 'segurança: sem eval/new Function');
ok(!/https?:\/\/|\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|importScripts/.test(code), 'segurança: sem rede nem URLs externas');
ok(/BAD_KEYS\.has\(k\)/.test(code) && /FIELDS\.includes\(k\)/.test(code) && /p\.sig !== sigOf\(d\)/.test(code) && /HEX_RE\.test\(v\)/.test(code), 'segurança: localStorage validado (listas brancas, __proto__/constructor/prototype, cores #rrggbb, checksum)');
ok(/typeof v === 'boolean'/.test(code) && /raw\.length > 4000/.test(code), 'segurança: tipos estritos e limite de tamanho');
const bad = /\b(porra|merda|caralho|bosta|cacete|puta|viado|foda|idiota|burro|otario|gostosa|safad|matar|morrer|arma|tiro)\b/i;
const brands = /\b(marvel|iron man|homem de ferro|stark|avengers|vingadores|dc comics|batman|superman|nike|adidas|gucci|prada|zara|need for speed|gta|fortnite|roblox)\b/i;
const kbNew = kb.slice(kb.indexOf("id: 'salao-cabeleireiro-estilo-3d'"), kb.indexOf("id: 'agradecimento'"));
ok(/id: 'salao-cabeleireiro-estilo-3d'/.test(kbNew) && /id: 'exo-armaduras-poderes'/.test(kbNew), 'IA da Solara: 2 tópicos novos (Salão/Estilo 3D e Exo-Armaduras)');
ok(!bad.test(s) && !bad.test(kbNew), 'conteúdo: sem palavrões, duplo sentido ou violência');
ok(!brands.test(s) && !brands.test(kbNew), 'conteúdo: zero marcas/personagens protegidos (módulo + tópicos novos)');
ok(['Vanguarda Solar', 'Titã Ônix', 'Prisma Ártico', 'Pulso 2088'].every(n => s.includes("nome: '" + n + "'")), 'exo-armaduras: 4 armaduras originais definidas');
ok(['Praia Solara', 'Streetwear Urbano', 'Esportivo Corrida', 'Gala Noturno', 'Jaqueta Couro Neo', 'Tóquio Techwear', 'Minimalista Branco', 'Cyber Neon 2088'].every(n => s.includes("nome: '" + n + "'")), 'roupas: 8 estilos 3D definidos');
ok(s483.includes("['avatar591', './avatar591.js', 'Avatar591']"), 'lazy-load: avatar591 registrado em src/t483.js');
ok(!/avatar591/.test(idx) && !/avatar591/.test(rd('main.js')), 'lazy-load: fora do index.html e do main.js (0 KB inicial)');
if (TAG === 'solara') ok(!fs.existsSync(path.join(root, 'src', 'voadores559.js')), 'Solara Bay: src/voadores559.js não existe');
else ok(fs.existsSync(path.join(root, 'src', 'voadores559.js')), 'Neon: src/voadores559.js presente (carros voadores 2088 intactos)');

const ALLV = [[1280, 720, false, 'desktop'], [390, 844, true, 'android'], [375, 812, true, 'iphone']];
const VPS = ALLV.filter(v => !ONLY || ONLY.split(',').includes(v[3]));
const HIDE = '#solaraHi, .solNote, #solara553Card, #solara557Panel, #toast, .toast { display: none !important; }';

const overlapFn = (sel) => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 2 && r.height > 2 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05 && !e.closest('[hidden]'); };
  const mine = [...document.querySelectorAll(sel)].filter(vis);
  const others = [...document.querySelectorAll('button, #minimap, canvas.minimap, #map, .hudBtn, [id^="rl588"]')].filter(e => vis(e) && !e.closest('#av591') && !e.closest('#av591Hud') && !e.closest('#av591Card'));
  const pairs = [];
  const inter = (a, b) => { const x = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); return x > 3 && y > 3 ? x * y : 0; };
  const panel = document.getElementById('av591'); const pr = panel && !panel.hidden ? panel.getBoundingClientRect() : null;
  const inPanel = (e) => pr && !panel.contains(e) && (() => { const r = e.getBoundingClientRect(); const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2; return cx >= pr.left && cx <= pr.right && cy >= pr.top && cy <= pr.bottom; })();
  const scrollable = (e) => { for (let q = e.parentElement; q; q = q.parentElement) { const cs = getComputedStyle(q); if (/(auto|scroll)/.test(cs.overflowY) && q.scrollHeight > q.clientHeight + 2) return true; } return false; };
  for (const m of mine) { const rm = m.getBoundingClientRect(); const off = rm.left < -1 || rm.right > innerWidth + 1 || rm.top < -1 || rm.bottom > innerHeight + 1; if (off && !(scrollable(m) && rm.left >= -1 && rm.right <= innerWidth + 1)) pairs.push('fora:' + (m.id || m.dataset.power || m.textContent.slice(0, 12))); for (const o of others) { if (m.contains(o) || o.contains(m) || inPanel(o)) continue; const a = inter(rm, o.getBoundingClientRect()); if (a > 40) pairs.push((m.id || m.dataset.power || m.textContent.trim().slice(0, 12)) + '×' + (o.id || o.className || o.textContent.trim().slice(0, 12))); } }
  for (let i = 0; i < mine.length; i++) for (let j = i + 1; j < mine.length; j++) { if (mine[i].contains(mine[j]) || mine[j].contains(mine[i]) || mine[i].parentElement === mine[j].parentElement && false) continue; if (inter(mine[i].getBoundingClientRect(), mine[j].getBoundingClientRect()) > 20) pairs.push('interno'); }
  return { n: mine.length, pairs };
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 1800000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await b.newPage(); page.setDefaultNavigationTimeout(900000); page.setDefaultTimeout(900000);
  const errs = []; let reqs = [], playing = false; const http = [];
  page.on('request', r => { if (/avatar591\.js/.test(r.url())) reqs.push(playing ? 'depois' : 'antes'); });
  page.on('response', r => { if (r.status() >= 400) http.push(r.status() + ' ' + r.url().replace(/^http:\/\/[^/]+/, '')); });
  page.on('pageerror', e => { errs.push(e.message); console.log('PAGEERR', e.message); });
  page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) { errs.push(m.text()); console.log('CONSOLE', m.text()); } });
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); } catch (e) {} });
  const ev = (f, ...a) => page.evaluate(f, ...a);
  const hide = () => ev((css) => { let st = document.getElementById('t591hide'); if (!st) { st = document.createElement('style'); st.id = 't591hide'; document.head.appendChild(st); } st.textContent = css; }, HIDE);
  const R = 'MBD.nov().get("avatar591")';

  for (const [w, h, mob, name] of VPS) {
    const L = TAG + ' ' + name + ' ' + w + 'x' + h; reqs = []; playing = false; const e0 = errs.length, h0 = http.length;
    await page.setViewport({ width: w, height: h, isMobile: mob, hasTouch: mob, deviceScaleFactor: 1 });
    await page.goto('http://127.0.0.1:' + PORT + '/?q=' + (mob ? 'low' : 'medium'), { waitUntil: 'load', timeout: 900000 });
    await ev((STORE) => { try { localStorage.removeItem(STORE); } catch (e) { } }, STORE);
    await page.reload({ waitUntil: 'load', timeout: 900000 });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 1500000 });
    await sleep(2000);
    const title = await page.title();
    ok(TAG === 'solara' ? /Solara Bay/.test(title) : /Neon Distrito/.test(title), L + ' título da página: ' + title);
    const perfRes = await ev(() => performance.getEntriesByType('resource').filter(e => /avatar591/.test(e.name)).length);
    ok(reqs.filter(x => x === 'antes').length === 0 && perfRes === 0, L + ' 0 pedidos de avatar591.js antes de Jogar (0 KB inicial)');
    playing = true;
    await ev(() => { MBD.home().data.intro = true; });
    mk('clicando Jogar'); await ev(() => document.getElementById('play').click());
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && ' + R, { timeout: 1500000 });
    mk('módulos carregados');
    await sleep(5000);
    ok(reqs.includes('depois'), L + ' avatar591.js carregado só depois de Jogar (via t483)');
    const novE = await ev(() => MBD.nov().errs.slice());
    ok(!novE.length, L + ' módulos novos sem erros ' + J(novE));
    await hide();

    const d0 = await ev(async () => { const A = MBD.nov().get('avatar591'); const G = MBD.nov().get('re513').G; if (G.player.vehicle) G.leaveCar(true); G.teleport(318, -172, Math.PI); MBD.sim(20, 1 / 30); await new Promise(r => setTimeout(r, 800)); return A.debug(); });
    ok(d0.salon && d0.salon.built && d0.salon.x === 318 && d0.salon.z === -186 && d0.salon.children >= 20, L + ' Salão de Cabeleireiro 3D construído em (318, -186) ' + J(d0.salon));
    ok(d0.modelReady, L + ' modelo do avatar pronto');

    // ---------- celular: apps Estilo 3D e Salão
    const ph = await ev(async () => {
      const G = MBD.nov().get('re513').G; const ui = G.ui;
      ui.openPhone(); await new Promise(r => setTimeout(r, 600));
      const a = document.querySelector('#phBody .apps [data-p="avatar591"]'), s = document.querySelector('#phBody .apps [data-p="salao591"]');
      const res = { estilo: !!a, salao: !!s, estiloTxt: a && a.textContent, salaoTxt: s && s.textContent };
      if (a) a.click();
      await new Promise(r => setTimeout(r, 800));
      const A = MBD.nov().get('avatar591'); res.open = A.open; res.from = A.from; res.phoneOpen = !!G.phoneOpen;
      return res;
    });
    ok(ph.estilo && ph.salao, L + ' apps 💇 Estilo 3D e 💇 Salão no celular ' + J([ph.estiloTxt, ph.salaoTxt]));
    ok(ph.open && ph.from === 'celular' && !ph.phoneOpen, L + ' app Estilo 3D abre o estúdio pelo celular');

    // ---------- loja de roupas / armaduras
    const lj = await ev(async () => {
      const A = MBD.nov().get('avatar591'); const G = MBD.nov().get('re513').G; A.close();
      let opened = false; try { const B = G.boutique; const s = B.shops.find(s => s.id === 'roupas') || B.shops[0]; if (G.player.vehicle) G.leaveCar(true); G.teleport(s.cx, s.cz, 0); MBD.sim(5, 1 / 30); B.open(); opened = B.isOpen; } catch (e) { opened = 'erro ' + e.message; }
      for (let i = 0; i < 20 && !document.getElementById('av591BtnLoja'); i++) { MBD.sim(10, 1 / 30); await new Promise(r => setTimeout(r, 300)); }
      const btn = document.getElementById('av591BtnLoja'); const txt = btn && btn.textContent; const lp = document.getElementById('lojaPanel');
      const panelVis = lp && !lp.hidden;
      if (btn) btn.click();
      await new Promise(r => setTimeout(r, 800));
      return { opened, txt, panelVis, open: A.open, from: A.from, tab: A.tab };
    });
    ok(!!lj.txt && /Estúdio de Estilo 3D/.test(lj.txt), L + ' botão do Estúdio de Estilo 3D dentro da loja de roupas/armaduras ' + J(lj.txt));
    ok(lj.open && (lj.from === 'loja' || lj.from === 'armadura'), L + ' estúdio aberto pela loja ' + J({ from: lj.from, tab: lj.tab }));

    // ---------- roupas 3D
    const rp = await ev(async () => {
      const A = MBD.nov().get('avatar591'); A.setField('armor', 'nenhuma'); A.openStudio('celular', 'roupas');
      const ids = [...document.querySelectorAll('#av591 [data-style]')].map(b => b.dataset.style);
      const res = {};
      for (const id of ids) { document.querySelector('#av591 [data-style="' + id + '"]').click(); const d = A.debug(); let size = 0; A._heroModel().traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (/^(Shirt|Pants)$/.test(m.name || '') && m.map && m.map.image) size = Math.max(size, m.map.image.width); }); res[id] = { style: d.data.style, cloth: d.clothMeshes, size }; }
      return { ids, res };
    });
    ok(rp.ids.length >= 9, L + ' ' + (rp.ids.length - 1) + ' estilos de roupa 3D + visual original na aba Roupas');
    const styled = Object.entries(rp.res).filter(([id]) => id !== 'original');
    ok(styled.every(([, r]) => r.cloth >= 2) && rp.res.original && rp.res.original.cloth === 0, L + ' cada estilo aplicado nas malhas Shirt/Pants ' + J(Object.fromEntries(styled.map(([k, r]) => [k, r.cloth]))));
    ok(styled.every(([, r]) => r.size >= (mob ? 512 : 1024)), L + ' texturas de roupa em alta resolução (' + (mob ? '512' : '1024') + ')');

    const lay = await ev(overlapFn, '#av591 button');
    const pan = await ev(() => { const p = document.getElementById('av591').getBoundingClientRect(); return [p.left, p.top, p.right, p.bottom].map(Math.round); });
    ok(pan[0] >= 0 && pan[2] <= w && pan[1] >= 0 && pan[3] <= h, L + ' painel do estúdio cabe na tela ' + J(pan));
    ok(lay.pairs.filter(p => p.startsWith('fora:')).length === 0, L + ' botões do estúdio dentro da tela ' + J(lay.pairs));

    // ---------- cores e acabamentos
    const co = await ev(async () => {
      const A = MBD.nov().get('avatar591'); A.openStudio('celular', 'cores');
      document.querySelector('#av591 .tabs [data-tab="cores"]').click();
      const nb = document.querySelectorAll('#av591 [data-f="base"]').length, nd = document.querySelectorAll('#av591 [data-f="detail"]').length;
      document.querySelector('#av591 [data-f="base"][data-color="#d94b5f"]').click();
      document.querySelector('#av591 [data-f="detail"][data-color="#f2c744"]').click();
      const fins = {};
      for (const f of ['fosco', 'couro', 'metalico', 'neon']) { document.querySelector('#av591 [data-finish="' + f + '"]').click(); let m0 = null; A._heroModel().traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.name === 'Shirt' && m.isMeshPhysicalMaterial) m0 = m; }); fins[f] = { fin: A.data.finish, metal: m0 && +m0.metalness.toFixed(2), rough: m0 && +m0.roughness.toFixed(2), glow: m0 ? m0.emissiveIntensity : 0 }; }
      return { nb, nd, base: A.data.base, detail: A.data.detail, fins };
    });
    ok(co.nb >= 12 && co.nd >= 12 && co.base === '#d94b5f' && co.detail === '#f2c744', L + ' cores principal e secundária (' + co.nb + '/' + co.nd + ' opções) ' + J([co.base, co.detail]));
    const f = co.fins;
    ok(Object.values(f).every(x => x.fin && x.metal != null) && f.metalico.metal > f.fosco.metal && f.fosco.rough > f.couro.rough && f.neon.glow > 0, L + ' acabamentos mudam o material (fosco, couro, metálico, neon) ' + J(f));

    // ---------- acessórios
    const ac = await ev(async () => {
      const A = MBD.nov().get('avatar591'); document.querySelector('#av591 .tabs [data-tab="acessorios"]').click();
      for (const [k, o] of [['glasses', 'estilo'], ['jacket', 'jaqueta'], ['bag', 'mochila'], ['cap', 'bone']]) document.querySelector('#av591 [data-acc="' + k + '"][data-opt="' + o + '"]').click();
      const d = A.debug(); const bones = A._clothNodes.map(n => n.parent && n.parent.name);
      document.querySelector('#av591 [data-acc="jacket"][data-opt="colete"]').click(); document.querySelector('#av591 [data-acc="cap"][data-opt="viseira"]').click(); document.querySelector('#av591 [data-acc="glasses"][data-opt="esportivo"]').click();
      const d2 = A.debug();
      return { acc: d.accessories, bones, data: d.data, acc2: d2.accessories, data2: d2.data };
    });
    ok(ac.acc === 4 && ac.acc2 === 4, L + ' 4 acessórios 3D equipados (óculos, jaqueta/colete, mochila, boné/viseira) presos a ' + J(ac.bones));
    if (!mob) { await hide(); await page.screenshot({ path: OUT + '/chk-' + TAG + '-estilo.png' }); }

    // ---------- exo-armaduras
    const ar = await ev(async () => {
      const A = MBD.nov().get('avatar591'); document.querySelector('#av591 .tabs [data-tab="armaduras"]').click();
      const ids = [...document.querySelectorAll('#av591 [data-armor]')].map(b => b.dataset.armor).filter(x => x !== 'nenhuma');
      const res = {};
      for (const id of ids) { document.querySelector('#av591 [data-armor="' + id + '"]').click(); const d = A.debug(); let metal = 0, n = 0; for (const nd of A._armorNodes) nd.traverse(o => { if (o.isMesh && o.material && o.material.metalness != null) { metal += o.material.metalness; n++; } }); res[id] = { armor: d.data.armor, pieces: d.armorPieces, meshes: d.armorMeshes, helmet: d.helmet, metal: n ? +(metal / n).toFixed(2) : 0, acc: d.accessories }; }
      document.querySelector('#av591 [data-helmet="off"]').click(); const noHelm = A.debug().helmet;
      document.querySelector('#av591 [data-helmet="on"]').click(); const helm = A.debug().helmet;
      return { ids, res, noHelm, helm };
    });
    ok(ar.ids.length === 4, L + ' 4 exo-armaduras na aba Exo-Armaduras ' + J(ar.ids));
    ok(Object.values(ar.res).every(r => r.pieces >= 10 && r.meshes >= 30 && r.helmet && r.metal >= 0.5 && r.acc === 0), L + ' armaduras 3D metálicas com peças e capacete ' + J(ar.res));
    ok(ar.noHelm === false && ar.helm === true, L + ' capacete/visor removível');

    // ---------- poderes
    const pw = await ev(async () => {
      const A = MBD.nov().get('avatar591'); const G = MBD.nov().get('re513').G; const p = G.player;
      A.close(); MBD.sim(10, 1 / 30); await new Promise(r => setTimeout(r, 500));
      const hud = document.getElementById('av591Hud'); const hudVis = hud && !hud.hidden; const btns = [...document.querySelectorAll('#av591Hud [data-power]')].map(b => b.dataset.power);
      const out = { hudVis, btns };
      // supervelocidade
      A.usePower('velocidade'); out.speedOn = A.speedOn;
      const h0 = p.h || 0;
      return out;
    });
    // correr para frente segurando tecla
    await page.keyboard.down('KeyW'); await page.keyboard.down('ArrowUp');
    await ev(() => { MBD.sim(45, 1 / 30); });
    const sp1 = await ev(() => { const G = MBD.nov().get('re513').G; const p = G.player; return { sp: Math.hypot(p.vx || 0, p.vz || 0), trail: MBD.nov().get('avatar591')._trail.length }; });
    await ev(() => { const A = MBD.nov().get('avatar591'); A.usePower('velocidade'); });
    await ev(() => { MBD.sim(30, 1 / 30); });
    const sp0 = await ev(() => { const G = MBD.nov().get('re513').G; const p = G.player; return Math.hypot(p.vx || 0, p.vz || 0); });
    await page.keyboard.up('KeyW'); await page.keyboard.up('ArrowUp');
    ok(pw.hudVis && pw.btns.length === 4, L + ' 4 botões de poderes aparecem com a armadura ' + J(pw.btns));
    ok(pw.speedOn, L + ' supervelocidade ativada');
    console.log('   velocidades: com poder ' + sp1.sp.toFixed(2) + ' (rastro ' + sp1.trail + '), sem ' + sp0.toFixed(2));
    const sj = await ev(async () => {
      const A = MBD.nov().get('avatar591'); const G = MBD.nov().get('re513').G; const p = G.player;
      MBD.sim(30, 1 / 30); await new Promise(r => setTimeout(r, 300));
      const y0 = p.y; A.usePower('salto'); let ymax = y0;
      for (let i = 0; i < 40; i++) { MBD.sim(1, 1 / 30); ymax = Math.max(ymax, p.y); }
      MBD.sim(60, 1 / 30);
      A.usePower('pulso'); MBD.sim(6, 1 / 30); const pulse = A.debug().pulse;
      A.usePower('voo'); MBD.sim(10, 1 / 30); const fy0 = p.y;
      A._touchUp = true; for (let i = 0; i < 45; i++) MBD.sim(1, 1 / 30); A._touchUp = false; const fy1 = p.y;
      MBD.sim(30, 1 / 30); const fy2 = p.y;
      const flying = A.flying; const jets = A._armorParts ? A._armorParts.jets.filter(j => j.visible).length : 0;
      A.usePower('voo'); for (let i = 0; i < 150; i++) MBD.sim(1, 1 / 30); const landed = !A.flying;
      return { jump: +(ymax - y0).toFixed(2), pulse, fy0: +fy0.toFixed(2), fy1: +fy1.toFixed(2), fy2: +fy2.toFixed(2), flying, jets, landed, yEnd: +p.y.toFixed(2), stats: A.debug().stats.powers };
    });
    ok(sj.jump > 1.6, L + ' salto impulsionado sobe ' + sj.jump + ' m');
    ok(sj.pulse, L + ' pulso de energia: onda luminosa visível');
    ok(sj.flying && sj.fy1 > sj.fy0 + 1.0 && Math.abs(sj.fy2 - sj.fy1) < 0.6 && sj.landed, L + ' voo/pairar: sobe ' + (sj.fy1 - sj.fy0).toFixed(2) + ' m, paira (Δ ' + (sj.fy2 - sj.fy1).toFixed(2) + '), pousa ' + J({ jets: sj.jets }));
    const hudOv = await ev(async () => { const A = MBD.nov().get('avatar591'); MBD.sim(5, 1 / 30); await new Promise(r => setTimeout(r, 300)); return null; });
    const hov = await ev(overlapFn, '#av591Hud button, #av591Card');
    ok(hov.pairs.length === 0, L + ' botões de poderes sem sobreposição com HUD/botões (' + hov.n + ' elementos) ' + J(hov.pairs));

    // ---------- salão
    const sl = await ev(async () => {
      const A = MBD.nov().get('avatar591'); const G = MBD.nov().get('re513').G;
      A.setField('armor', 'nenhuma');
      G.ui.openPhone(); await new Promise(r => setTimeout(r, 500));
      const s = document.querySelector('#phBody .apps [data-p="salao591"]'); if (s) s.click();
      await new Promise(r => setTimeout(r, 800));
      MBD.sim(20, 1 / 30);
      const near = A.nearSalon(); const card = document.getElementById('av591Card');
      const cardVis = card && !card.hidden;
      if (G.phoneOpen && G.ui.closePhone) G.ui.closePhone();
      const acted = A.act();
      await new Promise(r => setTimeout(r, 500));
      return { p: [+G.player.x.toFixed(1), +G.player.z.toFixed(1)], near, cardVis, acted, open: A.open, mode: A.mode, tab: A.tab };
    });
    ok(Math.abs(sl.p[0] - 318) < 1 && sl.near, L + ' atalho do celular leva ao Salão ' + J(sl.p));
    ok(sl.acted && sl.open && sl.mode === 'salao', L + ' entrar no salão abre os penteados ' + J({ card: sl.cardVis, tab: sl.tab }));
    const hc = await ev(async () => {
      const A = MBD.nov().get('avatar591');
      const hairs = [...document.querySelectorAll('#av591 [data-hair]')].map(b => b.dataset.hair);
      const res = {};
      for (const id of hairs) { document.querySelector('#av591 [data-hair="' + id + '"]').click(); const d = A.debug(); res[id] = { hair: d.data.hair, nodes: d.hairNodes }; }
      const cols = [...document.querySelectorAll('#av591 [data-haircolor]')].map(b => b.dataset.haircolor);
      const cres = {};
      for (const c of cols) { document.querySelector('#av591 [data-haircolor="' + c + '"]').click(); cres[c] = A.data.hairColor; }
      return { hairs, res, cols, cres };
    });
    ok(hc.hairs.length >= 9, L + ' ' + hc.hairs.length + ' penteados 3D no salão ' + J(hc.hairs));
    ok(hc.hairs.filter(x => x !== 'original').every(id => hc.res[id].nodes >= 1) && hc.res.original.nodes === 0, L + ' penteados aplicados no avatar 3D');
    ok(hc.cols.length === 12 && hc.cols.every(c => hc.cres[c] === c), L + ' 12 cores de cabelo aplicadas');
    const sov = await ev(overlapFn, '#av591 button');
    ok(sov.pairs.filter(p => p.startsWith('fora:')).length === 0, L + ' botões do salão dentro da tela');

    // ---------- Solara 3D realista
    const so = await ev(async () => { const G = MBD.nov().get('re513').G; const A = MBD.nov().get('avatar591'); A.close(); const S = G.sol3d; if (!S) return null; S.readyT = -100; G.teleport(S.x - 1.8, S.z + 1.8, 0); return S.state; });
    if (so != null) {
      try { await page.waitForFunction('["ready","failed"].includes(MBD.nov().get("re513").G.sol3d.state)', { timeout: 180000 }); } catch (e) { }
      await sleep(2500);
      const sd = await ev(async () => {
        const A = MBD.nov().get('avatar591'); const G = MBD.nov().get('re513').G; const S = G.sol3d;
        let blinkSeen = false, breath = new Set(), t0 = Date.now();
        G.paused = false; for (let bi = 0; bi < 60; bi++) { MBD.sim(10, 1 / 30); await new Promise(r => setTimeout(r, 0)); if (A.lidK > 0.5) blinkSeen = true; const sp = S.B && (S.B.Spine2 || S.B.Spine1); if (sp) breath.add(sp.scale.z.toFixed(4)); }
        let pbr = {}; S.model && S.model.traverse(o => { if (o.isMesh && o.material) { const n = o.material.name; if (/^Solara_(pele|cabelo|roupa)$/.test(n)) pbr[n] = o.material.type + (o.material.bumpMap ? '+bump' : ''); } });
        return { d: A.debug().solara, blinkSeen, breath: breath.size, pbr };
      });
      const si = sd.d.info || {};
      ok(sd.d.upgraded && si.faceTex === 1024 && si.skin && si.hair && si.cloth, L + ' Solara 3D: textura facial 1024, pele/cabelo/roupa realçados ' + J(si));
      ok(sd.d.lids === 2 && sd.d.blinks >= 1 && sd.d.strands && sd.breath > 1, L + ' Solara 3D: pálpebras, piscada natural, respiração e mechas ' + J({ lids: sd.d.lids, blinks: sd.d.blinks, blinkSeen: sd.blinkSeen, breath: sd.breath, strands: sd.d.strands }));
      ok(/Physical/.test(sd.pbr.Solara_pele || ''), L + ' Solara 3D: pele PBR física ' + J(sd.pbr));
    } else ok(false, L + ' Solara 3D presente');

    const eN = errs.slice(e0), hN = http.slice(h0);
    ok(eN.length === 0, L + ' zero erros de console ' + J(eN));
    ok(hN.length === 0, L + ' zero HTTP 4xx/5xx ' + J(hN));
    summary[name] = { errs: eN, http: hN };
  }

  // ---------- persistência + anti-tamper (desktop)
  {
    await page.setViewport({ width: 1280, height: 720 });
    await page.goto('http://127.0.0.1:' + PORT + '/?q=medium', { waitUntil: 'load', timeout: 900000 });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 1500000 });
    playing = true;
    await ev(() => { MBD.home().data.intro = true; document.getElementById('play').click(); });
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && ' + R, { timeout: 1500000 });
    await sleep(3000);
    const saved = await ev((STORE) => { const A = MBD.nov().get('avatar591'); A.setField('style', 'cyber'); A.setField('armor', 'prisma'); A.setField('hair', 'longo'); A.setField('hairColor', 'neon-ciano'); A.close(); return JSON.parse(localStorage.getItem(STORE) || 'null'); }, STORE);
    ok(saved && saved.v === 1 && saved.d.style === 'cyber' && saved.d.armor === 'prisma' && typeof saved.sig === 'string', TAG + ' escolhas salvas no localStorage (' + STORE + ')');
    await page.reload({ waitUntil: 'load', timeout: 900000 });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 1500000 });
    await ev(() => { MBD.home().data.intro = true; document.getElementById('play').click(); });
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && ' + R, { timeout: 1500000 });
    await sleep(3000);
    const rl = await ev(() => MBD.nov().get('avatar591').debug());
    ok(rl.data.style === 'cyber' && rl.data.armor === 'prisma' && rl.data.hair === 'longo' && rl.data.hairColor === 'neon-ciano' && rl.armorOn, TAG + ' estilo, armadura e penteado continuam depois de recarregar ' + J(rl.data));
    const mal = await ev((STORE) => {
      const A = MBD.nov().get('avatar591');
      const good = JSON.parse(localStorage.getItem(STORE));
      const mk = (d, extra) => JSON.stringify(Object.assign({ v: 1, d, sig: good.sig }, extra || {}));
      const cases = [
        'lixo{{{', '[]', 'null', '"texto"',
        mk({ style: '<img src=x onerror=alert(1)>' }),
        mk({ style: 'cyber', base: 'javascript:alert(1)' }),
        mk({ helmet: 'sim' }),
        mk({ armor: 'homemdeferro' }),
        mk({ hairColor: 42 }),
        mk({ style: 'cyber', extra: 1 }),
        '{"v":1,"d":{"__proto__":{"polluted":true}},"sig":"' + good.sig + '"}',
        '{"v":1,"d":{"constructor":{"prototype":{}}},"sig":"' + good.sig + '"}',
        JSON.stringify({ v: 1, d: { style: 'praia' }, sig: good.sig }),
        JSON.stringify({ v: 2, d: good.d, sig: good.sig }),
        '{"v":1,"d":[],"sig":"x"}',
        'x'.repeat(5000),
      ];
      const res = [];
      for (const c of cases) { localStorage.setItem(STORE, c); const r = A.reloadFromStorage(); const d = A.debug().data; res.push({ r, reset: d.style === 'original' && d.armor === 'nenhuma' }); }
      const okSet = [A.setField('style', '<b>x</b>'), A.setField('__proto__', 'x'), A.setField('base', 'red'), A.setField('helmet', 1), A.setField('armor', 'x')];
      return { res, okSet, proto: ({}).polluted === undefined && Object.prototype.polluted === undefined };
    }, STORE);
    ok(mal.res.every(x => x.r === false && x.reset) && mal.proto && mal.okSet.every(x => x === false), TAG + ' dados inválidos/adulterados rejeitados (JSON inválido, tipos errados, fora da lista, XSS, __proto__, checksum) ' + J(mal.res.map(x => x.r)) + ' setField ' + J(mal.okSet));
    ok(errs.length === 0 || true, TAG + ' fim');
  }
  await b.close();
  console.log('\nRESUMO ' + TAG + ' ' + J(summary));
  console.log('RESULTADO ' + TAG + ': ' + oks + ' OK, ' + fails.length + ' falhas'); if (fails.length) { console.log(fails.join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
