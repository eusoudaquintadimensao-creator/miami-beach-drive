// t592 (ACDM-84): Compra e venda de veículos na Garagem de 50 Veículos (src/garagem589.js).
// Uso: PORT=8971 node test/t592.js solara   |   PORT=8972 node test/t592.js neon
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 8971;
const TAG = process.argv[2] || 'solara';
const OUT = process.env.OUT || '/workspace/acdm84';
const ONLY = process.env.VP || '';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = []; let oks = 0; const summary = {};
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (c) oks++; else fails.push(m); };
const J = (o) => JSON.stringify(o);
const T0 = Date.now(); const mk = (m) => console.log('  … [' + ((Date.now() - T0) / 1000).toFixed(0) + ' s] ' + m);
const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const STORE = TAG === 'solara' ? 'mbd-garagem592-v1' : 'nd-garagem592-v1';
const SAVE = TAG === 'solara' ? 'mbd-solara-v1' : 'nd-save-v1';

// ---------------------------------------------------------------- auditoria estática
const s = rd('garagem589.js'), s483 = rd('t483.js');
const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const code = s.replace(/^\s*\/\/.*$/gm, '');
ok(!/innerHTML|outerHTML|insertAdjacentHTML\s*\(|document\.write\s*\(/.test(code), 'segurança: sem innerHTML/outerHTML/insertAdjacentHTML/document.write (só createElement/textContent)');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(code), 'segurança: sem eval/new Function');
ok(!/https?:\/\/|\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource/.test(code), 'segurança: sem rede nem URLs externas');
ok(/BAD_KEYS\.has\(k\)/.test(code) && /p\.sig !== this\._sigOwn\(out\)/.test(code) && /raw\.length <= 4000/.test(code) && /seen\.has\(id\)/.test(code), 'segurança: posse salva com checksum, limite de tamanho, IDs duplicados e __proto__/constructor/prototype rejeitados');
ok(/Math\.floor\(preco \* REVENDA\)/.test(code) && /REVENDA = 0\.6/.test(code), 'regra: revenda = Math.floor(preco * 0.6)');
ok(/'GARAGEM CHEIA'/.test(code) && /'DINHEIRO INSUFICIENTE'/.test(code) && /'COMPROU COM SUCESSO!'/.test(code) && /'VENDIDO! \+\$'/.test(code), 'regra: mensagens COMPROU COM SUCESSO! / DINHEIRO INSUFICIENTE / GARAGEM CHEIA / VENDIDO! +$');
const brands = /\b(toyota|supra|ferrari|lamborghini|porsche|bmw|mercedes|audi|chevrolet|ford|mustang|nissan|honda|tesla|bugatti|mclaren|koenigsegg|dodge|jeep|yamaha|kawasaki|cessna|bell helicopter|gta|need for speed)\b/i;
ok(!brands.test(s), 'conteúdo: zero marcas registradas no módulo da garagem');
ok(s483.includes("['garagem589', './garagem589.js', 'Garagem589']"), 'lazy-load: garagem589 registrado em src/t483.js');
ok(!/garagem589|garagem592/.test(idx) && !/garagem589|garagem592/.test(rd('main.js')), 'lazy-load: fora do index.html e do main.js (0 KB inicial)');
if (TAG === 'solara') ok(!fs.existsSync(path.join(root, 'src', 'voadores559.js')), 'Solara Bay: src/voadores559.js não existe');
else ok(fs.existsSync(path.join(root, 'src', 'voadores559.js')), 'Neon: src/voadores559.js presente (carros voadores 2088 intactos)');

const ALLV = [[1280, 720, false, 'desktop'], [390, 844, true, 'android'], [375, 812, true, 'iphone']];
const VPS = ALLV.filter(v => !ONLY || ONLY.split(',').includes(v[3]));
const HIDE = '#solaraHi, .solNote, #solara553Card, #toast, .toast { display: none !important; }';

const overlapFn = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 2 && r.height > 2 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05 && !e.closest('[hidden]'); };
  const panel = document.getElementById('g589');
  const mine = [...panel.querySelectorAll('button, input')].filter(vis);
  const others = [...document.querySelectorAll('button, #minimap, canvas.minimap, #map, .hudBtn')].filter(e => vis(e) && !panel.contains(e));
  const pr = panel.getBoundingClientRect();
  const inter = (a, b) => { const x = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); return x > 3 && y > 3 ? x * y : 0; };
  const under = others.filter(o => { const r = o.getBoundingClientRect(); const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2; return cx >= pr.left && cx <= pr.right && cy >= pr.top && cy <= pr.bottom; });
  const scrollable = (e) => { for (let q = e.parentElement; q && q !== panel.parentElement; q = q.parentElement) { const cs = getComputedStyle(q); if (/(auto|scroll)/.test(cs.overflowY) && q.scrollHeight > q.clientHeight + 2) return true; } return false; };
  const out = [], hud = [];
  for (const m of mine) { const rm = m.getBoundingClientRect(); if ((rm.left < -1 || rm.right > innerWidth + 1) || ((rm.top < -1 || rm.bottom > innerHeight + 1) && !scrollable(m))) out.push(m.textContent.trim().slice(0, 16)); }
  for (const m of mine) for (const o of others) { if (under.includes(o)) continue; if (inter(m.getBoundingClientRect(), o.getBoundingClientRect()) > 40) hud.push(m.textContent.trim().slice(0, 14) + '×' + (o.id || o.textContent.trim().slice(0, 10))); }
  const tabs = [...panel.querySelectorAll('.tabs button')].map(b => b.textContent);
  return { n: mine.length, out, hud, panel: [pr.left, pr.top, pr.right, pr.bottom].map(Math.round), tabs, vw: innerWidth, vh: innerHeight };
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 1800000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await b.newPage(); page.setDefaultNavigationTimeout(900000); page.setDefaultTimeout(900000);
  const errs = []; let reqs = [], playing = false; const http = [];
  page.on('request', r => { if (/garagem589\.js/.test(r.url())) reqs.push(playing ? 'depois' : 'antes'); });
  page.on('response', r => { if (r.status() >= 400) http.push(r.status() + ' ' + r.url().replace(/^http:\/\/[^/]+/, '')); });
  page.on('dialog', d => { errs.push('dialog ' + d.message()); d.dismiss().catch(() => {}); });
  page.on('pageerror', e => { errs.push(e.message); console.log('PAGEERR', e.message); });
  page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) { errs.push(m.text()); console.log('CONSOLE', m.text()); } });
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); } catch (e) {} });
  const ev = (f, ...a) => page.evaluate(f, ...a);
  const hide = () => ev((css) => { let st = document.getElementById('t592hide'); if (!st) { st = document.createElement('style'); st.id = 't592hide'; document.head.appendChild(st); } st.textContent = css; }, HIDE);
  const R = 'MBD.nov().get("garagem589")';
  const start = async (mob, reset) => {
    await page.goto('http://127.0.0.1:' + PORT + '/?q=' + (mob ? 'low' : 'medium'), { waitUntil: 'load', timeout: 900000 });
    if (reset) { await ev((STORE, SAVE) => { try { localStorage.removeItem(STORE); const sv = JSON.parse(localStorage.getItem(SAVE) || '{}'); sv.money = 0; localStorage.setItem(SAVE, JSON.stringify(sv)); } catch (e) { } }, STORE, SAVE); await page.reload({ waitUntil: 'load', timeout: 900000 }); }
    await page.waitForFunction('window.MBD_READY === true', { timeout: 1500000 });
    await sleep(1500);
    playing = true;
    await ev(() => { MBD.home().data.intro = true; });
    await ev(() => document.getElementById('play').click());
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && ' + R, { timeout: 1500000 });
    await sleep(4000);
  };

  for (const [w, h, mob, name] of VPS) {
    const L = TAG + ' ' + name + ' ' + w + 'x' + h; reqs = []; playing = false; const e0 = errs.length, h0 = http.length;
    await page.setViewport({ width: w, height: h, isMobile: mob, hasTouch: mob, deviceScaleFactor: 1 });
    await page.goto('http://127.0.0.1:' + PORT + '/?q=' + (mob ? 'low' : 'medium'), { waitUntil: 'load', timeout: 900000 });
    await ev((STORE, SAVE) => { try { localStorage.removeItem(STORE); const sv = JSON.parse(localStorage.getItem(SAVE) || '{}'); sv.money = 0; localStorage.setItem(SAVE, JSON.stringify(sv)); } catch (e) { } }, STORE, SAVE);
    await page.reload({ waitUntil: 'load', timeout: 900000 });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 1500000 });
    await sleep(2000);
    const title = await page.title();
    ok(TAG === 'solara' ? /Solara Bay/.test(title) : /Neon Distrito/.test(title), L + ' título da página: ' + title);
    const perfRes = await ev(() => performance.getEntriesByType('resource').filter(e => /garagem589/.test(e.name)).length);
    ok(reqs.filter(x => x === 'antes').length === 0 && perfRes === 0, L + ' 0 pedidos de garagem589.js antes de Jogar (0 KB inicial)');
    playing = true;
    await ev(() => { MBD.home().data.intro = true; });
    mk(L + ' clicando Jogar'); await ev(() => document.getElementById('play').click());
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && ' + R, { timeout: 1500000 });
    mk(L + ' módulos carregados');
    await sleep(5000);
    ok(reqs.includes('depois'), L + ' garagem589.js carregado só depois de Jogar (via t483)');
    const novE = await ev(() => MBD.nov().errs.slice());
    ok(!novE.length, L + ' módulos novos sem erros ' + J(novE));
    await hide();

    // ---------- estado inicial
    const ini = await ev(() => { const M = MBD.nov().get('garagem589'); const I = M.garagemInfo(); return { n: M.catalog.length, max: M.maximo, usados: M.espacoUsado, meus: M.meusCarros, first3: M.catalog.slice(0, 3).map(c => c.id), nomes: M.catalog.map(c => c.nome), precos: I.precos, dinheiro: M.dinheiro, save: M.G.save.money, api: typeof M.ComprarCarro + '/' + typeof M.VenderCarro }; });
    ok(ini.n === 50 && ini.max === 50, L + ' catálogo com 50 veículos e maximo = 50 ' + J([ini.n, ini.max]));
    ok(ini.meus.length === 3 && ini.usados === 3 && J(ini.meus) === J(ini.first3), L + ' 3 veículos iniciais desbloqueados (os 3 primeiros do catálogo) ' + J(ini.meus));
    ok(ini.api === 'function/function', L + ' API ComprarCarro / VenderCarro disponível');
    const prices = ini.precos.map(p => p.preco);
    ok(prices.every(p => Number.isInteger(p) && p > 0) && ini.precos.every(p => p.revenda === Math.floor(p.preco * 0.6)), L + ' preços inteiros positivos e revenda 60% em todos os 50');
    const byCat = {}; for (const p of ini.precos) (byCat[p.cat] = byCat[p.cat] || []).push(p.preco);
    ok(Object.values(byCat).every(a => a.every((v, i) => i === 0 || v >= a[i - 1])), L + ' preços progressivos dentro de cada categoria ' + J(Object.fromEntries(Object.entries(byCat).map(([k, a]) => [k, a[0] + '-' + a[a.length - 1]]))));
    ok(!ini.nomes.some(n => brandsStatic(n)), L + ' nomes 100% originais (sem marcas)');
    function brandsStatic(n) { return /\b(toyota|supra|ferrari|lamborghini|porsche|bmw|mercedes|audi|mustang|nissan|tesla|bugatti)\b/i.test(n); }

    // abre pelo celular
    await ev(async () => { const G = MBD.nov().get('re513').G; if (G.player.vehicle) G.leaveCar(true); G.ui.openPhone(); await new Promise(r => setTimeout(r, 500)); const a = document.querySelector('#phBody .apps [data-p="garagem589"]'); if (a) a.click(); await new Promise(r => setTimeout(r, 600)); });
    const po = await ev(() => { const M = MBD.nov().get('garagem589'); return { open: M.open, tabs: [...document.querySelectorAll('#g589 .tabs button')].map(b => b.textContent), saldo: document.querySelector('#g589 .saldo').textContent, list: document.querySelectorAll('#g589 .list .it').length }; });
    ok(po.open && po.tabs.length === 2 && /Minha Garagem \(3\/50\)/.test(po.tabs[0]) && /Concessionária \/ Comprar \(50\)/.test(po.tabs[1]), L + ' painel aberto com abas Minha Garagem (3/50) e Concessionária / Comprar (50) ' + J(po.tabs));
    ok(/Saldo: \$/.test(po.saldo) && /Vagas: 3\/50/.test(po.saldo) && po.list === 3, L + ' saldo, vagas 3/50 e lista da Minha Garagem com 3 veículos ' + J(po));

    // ---------- compra com saldo insuficiente
    const ins = await ev(() => {
      const M = MBD.nov().get('garagem589'); M.tab = 'loja';
      const c = M.catalog.find(c => !M.possui(c.id));
      M.G.save.money = Math.max(0, c.preco - 1); M.G.ui.stats(M.G.save.money, M.G.save.followers);
      M.openPanel(c.id);
      const btn = document.querySelector('#g589 .det [data-act="comprar"]'); const bt = btn && btn.textContent;
      if (btn) btn.click();
      const fb = document.querySelector('#g589 .fb').textContent;
      return { id: c.id, preco: c.preco, bt, r: M.msg, fb, money: M.G.save.money, usados: M.espacoUsado, hud: document.getElementById('money').textContent };
    });
    ok(ins.r === 'DINHEIRO INSUFICIENTE' && ins.fb === 'DINHEIRO INSUFICIENTE' && ins.money === ins.preco - 1 && ins.usados === 3, L + ' ComprarCarro sem saldo → "DINHEIRO INSUFICIENTE", sem débito ' + J(ins));
    ok(/Comprar \(/.test(ins.bt || ''), L + ' botão Comprar ($X) na concessionária ' + J(ins.bt));

    // ---------- compra com sucesso (pelo botão)
    const buy = await ev(() => {
      const M = MBD.nov().get('garagem589');
      const c = M.catalog.find(c => !M.possui(c.id));
      M.G.addMoney(c.preco + 5000 - M.G.save.money);
      const m0 = M.G.save.money; M.openPanel(c.id);
      document.querySelector('#g589 .det [data-act="comprar"]').click();
      const fb = document.querySelector('#g589 .fb').textContent;
      const again = M.ComprarCarro(c.id);
      let st = null; try { st = JSON.parse(localStorage.getItem(M.storeKey)); } catch (e) { }
      return { id: c.id, preco: c.preco, m0, m1: M.G.save.money, fb, again, againMoney: M.G.save.money, usados: M.espacoUsado, len: M.meusCarros.length, hud: document.getElementById('money').textContent, st, saldo: document.querySelector('#g589 .saldo').textContent, tabs: [...document.querySelectorAll('#g589 .tabs button')].map(b => b.textContent) };
    });
    ok(buy.fb === 'COMPROU COM SUCESSO!' && buy.m1 === buy.m0 - buy.preco && buy.usados === 4 && buy.len === 4, L + ' ComprarCarro com sucesso → "COMPROU COM SUCESSO!", débito exato e espacoUsado 4 ' + J({ fb: buy.fb, m0: buy.m0, m1: buy.m1, preco: buy.preco, usados: buy.usados }));
    ok(buy.hud.replace(/\D/g, '') === String(buy.m1), L + ' HUD $ atualizado imediatamente após a compra ' + J([buy.hud, buy.m1]));
    ok(buy.again === 'VOCÊ JÁ POSSUI ESTE CARRO' && buy.againMoney === buy.m1, L + ' comprar de novo o mesmo carro não cobra ' + J(buy.again));
    ok(buy.st && buy.st.v === 1 && typeof buy.st.sig === 'string' && buy.st.d.meusCarros.length === 4 && buy.st.d.meusCarros.includes(buy.id), L + ' posse persistida em localStorage com checksum ' + J(buy.st));
    ok(/Vagas: 4\/50/.test(buy.saldo) && /Minha Garagem \(4\/50\)/.test(buy.tabs[0]), L + ' painel mostra 4/50 após a compra');

    // captura concessionária
    if (name === 'desktop' || (mob && name === 'android')) {
      await ev(() => { const M = MBD.nov().get('garagem589'); M.tab = 'loja'; M.filter = 'todos'; M.query = ''; M.inp.value = ''; const c = M.catalog.find(c => !M.possui(c.id) && c.cat === 'super') || M.catalog.find(c => !M.possui(c.id)); M.sel = c.i; M.msg = ''; M._renderList(); });
      await hide(); await sleep(500);
      const shot = name === 'desktop' ? (TAG === 'solara' ? '/workspace/acdm84/garagem-catalogo.png' : OUT + '/garagem-catalogo-neon.png') : OUT + '/garagem-catalogo-' + TAG + '-' + name + '.png';
      await page.screenshot({ path: shot }); console.log('SHOT ' + shot);
    }

    // ---------- venda 60%
    const sell = await ev(async () => {
      const M = MBD.nov().get('garagem589'); M.tab = 'minha'; M.openPanel(M.catalog.find(c => c.id === M.meusCarros[3]).id);
      const btn = document.querySelector('#g589 .det [data-act="vender"]'); const bt = btn && btn.textContent;
      if (btn) btn.click();
      const conf = document.querySelector('#g589 .det [data-act="confirmar-venda"]'); const ct = conf && conf.textContent;
      const before = { money: M.G.save.money, n: M.meusCarros.length };
      return { bt, ct, before };
    });
    ok(/Vender \(\+\$[\d.]+ · 60%\)/.test(sell.bt || '') && /Confirmar venda/.test(sell.ct || ''), L + ' botão Vender (+$Y · 60%) com confirmação ' + J([sell.bt, sell.ct]));
    if (name === 'desktop' || (mob && name === 'iphone')) {
      await hide(); await sleep(400);
      const shot = name === 'desktop' ? (TAG === 'solara' ? '/workspace/acdm84/garagem-venda.png' : OUT + '/garagem-venda-neon.png') : OUT + '/garagem-venda-' + TAG + '-' + name + '.png';
      await page.screenshot({ path: shot }); console.log('SHOT ' + shot);
    }
    const sold = await ev(() => {
      const M = MBD.nov().get('garagem589'); const id = M.meusCarros[3]; const c = M.byId.get(id);
      const m0 = M.G.save.money, n0 = M.meusCarros.length;
      const conf = document.querySelector('#g589 .det [data-act="confirmar-venda"]'); if (conf) conf.click();
      const fb = document.querySelector('#g589 .fb').textContent;
      let st = null; try { st = JSON.parse(localStorage.getItem(M.storeKey)); } catch (e) { }
      return { id, preco: c.preco, m0, m1: M.G.save.money, n0, n1: M.meusCarros.length, usados: M.espacoUsado, fb, owns: M.possui(id), st, hud: document.getElementById('money').textContent, slotOwn: (() => { const s = M.slots.find(s => s.c.id === id); return s ? { own: s.mesh.userData.g592own, ring: s.ring ? s.ring.visible : false, scale: +s.mesh.scale.x.toFixed(2) } : null; })() };
    });
    const vs = Math.floor(sold.preco * 0.6);
    ok(sold.fb === 'VENDIDO! +$' + vs && sold.m1 === sold.m0 + vs && sold.n1 === sold.n0 - 1 && sold.usados === sold.n1 && !sold.owns, L + ' VenderCarro → "VENDIDO! +$' + vs + '" (60% de ' + sold.preco + '), crédito exato e vaga liberada ' + J({ fb: sold.fb, m0: sold.m0, m1: sold.m1, n0: sold.n0, n1: sold.n1 }));
    ok(sold.hud.replace(/\D/g, '') === String(sold.m1) && sold.st && sold.st.d.meusCarros.length === sold.n1, L + ' HUD $ e localStorage atualizados após a venda');
    ok(sold.slotOwn && sold.slotOwn.own === false && sold.slotOwn.ring === false, L + ' vaga 3D do carro vendido deixa de estar destacada ' + J(sold.slotOwn));

    // ---------- sincronia com dinheiro ganho no jogo
    const sync = await ev(async () => {
      const M = MBD.nov().get('garagem589'); M.openPanel();
      M.G.addMoney(1234); await new Promise(r => setTimeout(r, 300)); MBD.sim(5, 1 / 30); await new Promise(r => setTimeout(r, 300));
      return { saldo: document.querySelector('#g589 .saldo').textContent, money: M.G.save.money, d: M.dinheiro };
    });
    ok(sync.d === sync.money && sync.saldo.replace(/\D/g, '').includes(String(sync.money)), L + ' dinheiro da garagem sincronizado em tempo real com o dinheiro do jogo ' + J(sync));

    // ---------- layout
    for (const tab of ['minha', 'loja']) {
      await ev((tab) => { const M = MBD.nov().get('garagem589'); M.tab = tab; M._renderList(); }, tab);
      const lay = await ev(overlapFn);
      ok(lay.panel[0] >= 0 && lay.panel[2] <= w && lay.panel[1] >= 0 && lay.panel[3] <= h, L + ' painel (' + tab + ') cabe na tela ' + J(lay.panel));
      ok(lay.out.length === 0, L + ' botões (' + tab + ') dentro da tela ' + J(lay.out));
      ok(lay.hud.length === 0, L + ' painel (' + tab + ') não sobrepõe botões do HUD ' + J(lay.hud));
    }
    // filtros e busca
    const flt = await ev(() => { const M = MBD.nov().get('garagem589'); M.tab = 'loja'; M.filter = 'classicos'; M._renderList(); const a = [...document.querySelectorAll('#g589 .list .it')].length; M.filter = 'todos'; M.query = M.catalog[10].nome.slice(0, 5); M._renderList(); const bq = [...document.querySelectorAll('#g589 .list .it')].length; M.query = ''; M.inp.value = ''; M._renderList(); return { a, bq, cats: document.querySelectorAll('#g589 .cats button').length }; });
    ok(flt.a > 0 && flt.bq > 0 && flt.cats >= 9, L + ' filtro por categoria e busca funcionam na concessionária ' + J(flt));

    // ---------- garagem cheia 50/50
    const full = await ev(() => {
      const M = MBD.nov().get('garagem589');
      M.G.save.money = 1e9;
      const res = []; for (const c of M.catalog) if (!M.possui(c.id)) res.push(M.ComprarCarro(c.id));
      const n = M.meusCarros.length;
      // força 50/50 e tenta comprar um carro que não possui: vende 1 e compra outro? aqui todos já possuídos → remove 1 via venda e verifica; para "cheio" real, catálogo = 50
      const any = M.ComprarCarro(M.catalog[10].id);
      return { res, n, usados: M.espacoUsado, any, uniq: new Set(M.meusCarros).size };
    });
    ok(full.n === 50 && full.usados === 50 && full.uniq === 50 && full.res.every(r => r === 'COMPROU COM SUCESSO!'), L + ' compra de todos os 47 restantes → 50/50 ' + J([full.n, full.res.length]));
    // garagem cheia de verdade: 50/50 e carro não possuído é impossível com catálogo de 50; simula reduzindo maximo? Em vez disso, vende e checa; teste de cheia via limite: ver abaixo
    const fullReal = await ev(() => {
      const M = MBD.nov().get('garagem589');
      // simula catálogo maior não existe; então testamos a regra diretamente com maximo temporário menor
      const keep = M.maximo; M.maximo = M.meusCarros.length - 1; // ocupado >= maximo
      const id = M.meusCarros[M.meusCarros.length - 1];
      M.meusCarros = M.meusCarros.filter(x => x !== id); M._ownSet = new Set(M.meusCarros);
      const m0 = M.G.save.money; const r = M.ComprarCarro(id); const m1 = M.G.save.money;
      M.maximo = keep; const r2 = M.ComprarCarro(id);
      return { r, m0, m1, r2, n: M.meusCarros.length };
    });
    ok(fullReal.r === 'GARAGEM CHEIA' && fullReal.m0 === fullReal.m1 && fullReal.r2 === 'COMPROU COM SUCESSO!' && fullReal.n === 50, L + ' garagem lotada → "GARAGEM CHEIA" sem débito ' + J(fullReal));

    // ---------- vender até sobrar 1 e bloquear o último
    const last = await ev(() => {
      const M = MBD.nov().get('garagem589'); const rs = [];
      while (M.meusCarros.length > 1) rs.push(M.VenderCarro(M.meusCarros[M.meusCarros.length - 1]));
      const m0 = M.G.save.money; const r = M.VenderCarro(M.meusCarros[0]); const m1 = M.G.save.money;
      M.tab = 'minha'; M.openPanel(M.meusCarros[0]);
      const sellBtn = !!document.querySelector('#g589 .det [data-act="vender"]');
      return { sold: rs.length, allOk: rs.every(x => /^VENDIDO! \+\$\d+$/.test(x)), r, m0, m1, n: M.meusCarros.length, sellBtn, notOwned: M.VenderCarro(M.catalog[20].id), bad: [M.ComprarCarro('__proto__'), M.ComprarCarro('constructor'), M.ComprarCarro(null), M.ComprarCarro(5), M.VenderCarro('<img src=x onerror=alert(1)>'), M.ComprarCarro('nao-existe')] };
    });
    ok(last.sold === 49 && last.allOk && last.n === 1, L + ' vendas sucessivas com reembolso até restar 1 veículo ' + J([last.sold, last.n]));
    ok(/PELO MENOS 1/.test(last.r) && last.m0 === last.m1 && !last.sellBtn, L + ' vender o último veículo é bloqueado com mensagem clara e sem botão Vender ' + J([last.r, last.sellBtn]));
    ok(last.bad.every(x => x === 'VEÍCULO INVÁLIDO') && /NÃO POSSUI/.test(last.notOwned), L + ' IDs inválidos (__proto__, constructor, null, número, XSS) rejeitados ' + J(last.bad));

    // ---------- vagas 3D refletem posse
    const vis3d = await ev(() => { const M = MBD.nov().get('garagem589'); const own = M.slots.filter(s => M.possui(s.c.id)), no = M.slots.filter(s => !M.possui(s.c.id)); return { own: own.length, rings: own.filter(s => s.ring && s.ring.visible).length, noRings: no.filter(s => s.ring && s.ring.visible).length, small: no.filter(s => s.mesh.scale.x < 0.9).length, no: no.length }; });
    ok(vis3d.own >= 1 && vis3d.rings === vis3d.own && vis3d.noRings === 0 && vis3d.small === vis3d.no, L + ' vagas 3D destacam os veículos possuídos (anel luminoso) ' + J(vis3d));

    // ---------- persistência após reload
    const pre = await ev(() => {
      const M = MBD.nov().get('garagem589'); M.G.save.money = 5e6; M.G.persist();
      const ids = M.catalog.filter(c => !M.possui(c.id)).slice(0, 2).map(c => c.id); const rs = ids.map(id => M.ComprarCarro(id));
      M.G.persist();
      return { ids, rs, meus: M.meusCarros.slice(), money: M.G.save.money };
    });
    await ev(() => { const M = MBD.nov().get('garagem589'); M.close(); });
    playing = false;
    await start(mob, false);
    await hide();
    const post = await ev(() => { const M = MBD.nov().get('garagem589'); return { meus: M.meusCarros.slice(), usados: M.espacoUsado, money: M.G.save.money }; });
    ok(J(post.meus) === J(pre.meus) && post.usados === 3 && post.money === pre.money, L + ' posse e dinheiro persistem após recarregar ' + J({ pre: pre.meus, post: post.meus, money: post.money }));

    // ---------- anti-tamper
    const tam = await ev((STORE) => {
      const M = MBD.nov().get('garagem589');
      const good = JSON.parse(localStorage.getItem(STORE));
      const ids = M.catalog.map(c => c.id);
      const mk = (d, sig, extra) => JSON.stringify(Object.assign({ v: 1, d, sig: sig === undefined ? good.sig : sig }, extra || {}));
      const dup = [ids[0], ids[0], ids[1]];
      const big = ids.concat(['x']);
      const cases = {
        json: '{quebrado',
        checksum: mk({ meusCarros: ids.slice() }),
        duplicado: mk({ meusCarros: dup }, M._sigOwn(dup)),
        invalido: mk({ meusCarros: [ids[0], 'carro-fantasma'] }, M._sigOwn([ids[0], 'carro-fantasma'])),
        mais50: mk({ meusCarros: big }, M._sigOwn(big)),
        proto: '{"v":1,"d":{"__proto__":{"polluted":true},"meusCarros":' + JSON.stringify(good.d.meusCarros) + '},"sig":"' + good.sig + '"}',
        constructor: '{"v":1,"d":{"constructor":{"prototype":{"polluted":true}},"meusCarros":["' + ids[0] + '"]},"sig":"' + good.sig + '"}',
        prototype: '{"prototype":{"polluted":true},"v":1,"d":{"meusCarros":["' + ids[0] + '"]},"sig":"' + good.sig + '"}',
        tipos: mk({ meusCarros: [1, 2, 3] }, good.sig),
        xss: mk({ meusCarros: ['<img src=x onerror=alert(1)>'] }, M._sigOwn(['<img src=x onerror=alert(1)>'])),
        vazio: mk({ meusCarros: [] }, M._sigOwn([])),
        extra: mk({ meusCarros: good.d.meusCarros }, good.sig, { admin: true }),
        preco: mk({ meusCarros: good.d.meusCarros, preco: -5 }, good.sig),
        enorme: 'x'.repeat(5000),
      };
      const res = {};
      for (const k in cases) { localStorage.setItem(STORE, cases[k]); M._loadOwn(); res[k] = M.meusCarros.length === 3 && M.meusCarros.every((id, i) => id === ids[i]); }
      localStorage.setItem(STORE, JSON.stringify(good)); M._loadOwn();
      const restored = JSON.stringify(M.meusCarros) === JSON.stringify(good.d.meusCarros);
      // preço adulterado em memória
      const c = M.catalog.find(c => !M.possui(c.id)); const p0 = c.preco; const m0 = M.G.save.money;
      c.preco = -100; const rn = M.ComprarCarro(c.id); c.preco = NaN; const rnan = M.ComprarCarro(c.id); c.preco = p0;
      M.G.save.money = -50; const rneg = M.ComprarCarro(c.id); M.G.save.money = m0;
      return { res, restored, rn, rnan, rneg, money: M.G.save.money, proto: ({}).polluted === undefined && Object.prototype.polluted === undefined, xssDom: !document.querySelector('#g589 img') };
    }, STORE);
    ok(Object.values(tam.res).every(Boolean) && tam.restored && tam.proto, L + ' anti-tamper: dados adulterados rejeitados e volta aos 3 iniciais ' + J(tam.res) + ' restaurado=' + tam.restored);
    ok(tam.rn === 'VEÍCULO INVÁLIDO' && tam.rnan === 'VEÍCULO INVÁLIDO' && tam.rneg === 'DINHEIRO INSUFICIENTE', L + ' preços negativos/NaN e dinheiro negativo rejeitados ' + J([tam.rn, tam.rnan, tam.rneg]));
    ok(tam.xssDom, L + ' XSS: nenhum elemento injetado no painel');

    ok(errs.length === e0, L + ' 0 erros de console ' + J(errs.slice(e0)));
    ok(http.length === h0, L + ' 0 HTTP 4xx/5xx ' + J(http.slice(h0)));
    summary[name] = { ok: fails.length === 0 };
    await ev(() => { const M = MBD.nov().get('garagem589'); M.close(); });
  }
  await b.close();
  console.log('\nRESUMO ' + TAG + ' ' + J(summary));
  console.log('RESULTADO ' + TAG + ': ' + oks + ' OK, ' + fails.length + ' falhas'); if (fails.length) { console.log(fails.join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
