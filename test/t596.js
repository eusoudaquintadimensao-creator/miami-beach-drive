// t596 (ACDM-88, pedido t592u): Oficina de Tunagem em duas colunas — DESEMPENHO (Motor, Exaustor, Suspensão, Turbina, Nitro)
// e VISUAL (Pintura, Rodas, Pára-choques, Spoiler, Adesivos, Neon).
// Uso: PORT=8971 node test/t596.js solara   |   PORT=8972 node test/t596.js neon
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 8971;
const TAG = process.argv[2] || 'solara';
const OUT = process.env.OUT || '/workspace/acdm88';
const ONLY = process.env.VP || '';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = []; let oks = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (c) oks++; else fails.push(m); };
const J = (o) => JSON.stringify(o);
const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');

// ---------------- auditoria estática
const tn = rd('tunagem596.js'), t483 = rd('t483.js');
const strip = s => s.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
ok(/\['tunagem596', '\.\/tunagem596\.js', 'Tunagem596'\]/.test(t483), 'lazy: tunagem596 registrado na central t483');
ok(!/tunagem596/.test(fs.readFileSync(path.join(root, 'index.html'), 'utf8')), 'orçamento: index.html sem novos scripts (0 KB inicial extra)');
ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(strip(tn)), 'segurança: tunagem596 sem innerHTML/outerHTML/insertAdjacentHTML/document.write');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(strip(tn)), 'segurança: tunagem596 sem eval/new Function');
ok(!/https?:\/\/|\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon/.test(strip(tn)), 'segurança: tunagem596 sem rede externa/URL externa');
ok(!/(api[_-]?key|secret|token|password|senha)\s*[:=]\s*['"][^'"]{6,}/i.test(tn), 'segurança: tunagem596 sem segredos');
ok(/p\.sig !== recSig\(clean\)/.test(tn) && /lvlOk/.test(tn), 'localStorage: validação de limites + assinatura');
const brands = ['ferrari', 'lamborghini', 'porsche', 'bmw', 'mercedes', 'toyota', 'nissan', 'honda', 'ford', 'chevrolet', 'audi', 'bugatti', 'mclaren', 'tesla', 'gucci', 'nike', 'adidas', 'supreme', 'brembo', 'recaro', 'rays', 'enkei', 'bbs', 'hks', 'greddy', 'sparco', 'momo'];
ok(!brands.some(w => new RegExp('\\b' + w + '\\b', 'i').test(tn)), 'conteúdo: sem marcas ou nomes protegidos');
if (TAG === 'solara') ok(!fs.existsSync(path.join(root, 'src', 'voadores559.js')), 'Solara Bay: src/voadores559.js não existe');
else ok(fs.existsSync(path.join(root, 'src', 'voadores559.js')), 'Neon: src/voadores559.js presente');

const ALLV = [[1280, 720, false, 'desktop'], [390, 844, true, 'mobile-retrato'], [844, 390, true, 'mobile-paisagem']];
const VPS = ALLV.filter(v => !ONLY || ONLY.split(',').includes(v[3]));
const PERF = ['motor', 'exaustor', 'suspensao', 'turbina', 'nitro'];
const VIS = ['pintura', 'rodas', 'parachoques', 'spoiler', 'adesivos', 'neon'];
const LABEL = { motor: 'Motor', exaustor: 'Exaustor', suspensao: 'Suspensão', turbina: 'Turbina', nitro: 'Nitro', pintura: 'Pintura', rodas: 'Rodas', parachoques: 'Pára-choques', spoiler: 'Spoiler', adesivos: 'Adesivos', neon: 'Neon' };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 1800000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const page = await b.newPage(); page.setDefaultNavigationTimeout(900000); page.setDefaultTimeout(900000);
  const errs = []; const http = [];
  page.on('response', r => { if (r.status() >= 400) http.push(r.status() + ' ' + r.url().replace(/^http:\/\/[^/]+/, '')); });
  page.on('pageerror', e => { errs.push(e.message); console.log('PAGEERR', e.message); });
  page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) { errs.push(m.text()); console.log('CONSOLE', m.text()); } });
  let played = false; const pre = [];
  page.on('request', r => { if (!played) pre.push(r.url()); });
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); } catch (e) {} });
  const ev = (f, ...a) => page.evaluate(f, ...a);

  for (const [w, h, mob, name] of VPS) {
    const L = TAG + ' ' + name + ' ' + w + 'x' + h; const e0 = errs.length, h0 = http.length;
    played = false; pre.length = 0;
    await page.setViewport({ width: w, height: h, isMobile: mob, hasTouch: mob, deviceScaleFactor: 1 });
    await page.goto('http://127.0.0.1:' + PORT + '/?q=' + (mob ? 'low' : 'medium'), { waitUntil: 'load' });
    await ev(() => { for (const k of ['mbd-tun596-v1', 'nd-tun596-v1', 'mbd-tun521-v1', 'nd-tun521-v1', 'mbd-skins590-v1', 'nd-skins590-v1']) localStorage.removeItem(k); });
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 1500000 });
    await sleep(1500);
    ok(!pre.some(u => /tunagem596/.test(u)), L + ' 0 pedidos de tunagem596.js antes de Jogar (0 KB inicial)');
    const preOpen = await ev(() => { const e = document.getElementById('t596'); return { el: !!e, tun: !!document.getElementById('tun521Wrap') && document.getElementById('tun521Wrap').classList.contains('open') }; });
    played = true;
    await ev(() => { MBD.home().data.intro = true; document.getElementById('play').click(); });
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded', { timeout: 1500000 });
    await sleep(3000);
    const open2 = await ev(() => { const e = document.getElementById('t596'); const vis = (x) => { if (!x || x.hidden) return false; const cs = getComputedStyle(x); const r = x.getBoundingClientRect(); return r.width > 2 && r.height > 2 && cs.display !== 'none' && cs.visibility !== 'hidden'; }; return { t596: vis(e), tun: vis(document.getElementById('tun521Panel')) && document.getElementById('tun521Wrap').classList.contains('open'), sk: vis(document.getElementById('sk590')) }; });
    ok(!preOpen.el && !preOpen.tun && !open2.t596 && !open2.tun && !open2.sk, L + ' abertura limpa (UX593): nenhuma oficina/menu de tunagem ao abrir ' + J({ preOpen, open2 }));
    const ld = await ev(() => ({ errs: MBD.nov().errs, has: !!MBD.nov().get('tunagem596') }));
    ok(ld.has && ld.errs.length === 0, L + ' tunagem596 carregado pelo lazy t483 sem erros ' + J(ld));

    // ---------- abrir a oficina
    const menu = await ev(async () => {
      const G = MBD.nov().get('re513').G, T = MBD.nov().get('tunagem521'), M = MBD.nov().get('tunagem596');
      G.save.money = 90000;
      const opened = T.openGarage(); MBD.sim(12, 1 / 30); await new Promise(r => setTimeout(r, 1500));
      const cols = {};
      for (const c of document.querySelectorAll('#t596 .col')) cols[c.dataset.col] = { head: c.querySelector('h3').textContent, items: [...c.querySelectorAll('.it')].map(e => e.dataset.item), labels: [...c.querySelectorAll('.it')].map(e => [...e.querySelectorAll('span')].map(s => s.textContent).filter(t => !/^\p{Extended_Pictographic}/u.test(t)).join('')) };
      const R = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
      const root = R(document.getElementById('t596'));
      const cp = R(document.querySelector('#t596 .col[data-col=desempenho]')), cv = R(document.querySelector('#t596 .col[data-col=visual]'));
      const x = R(document.getElementById('t596X'));
      const its = [...document.querySelectorAll('#t596 .it')].map(R);
      const hit = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1;
      let overlaps = 0; for (let i = 0; i < its.length; i++) for (let j = i + 1; j < its.length; j++) if (hit(its[i], its[j])) overlaps++;
      const cut = its.filter(r => r.l < -1 || r.r > innerWidth + 1).length;
      const oldPanel = getComputedStyle(document.getElementById('tun521Panel')).display, oldTop = getComputedStyle(document.getElementById('tun521Top')).display;
      return { opened, shown: M.shown, cols, root, cp, cv, x, overlaps, cut, W: innerWidth, H: innerHeight, oldPanel, oldTop, xtxt: document.getElementById('t596X').textContent };
    });
    const cD = menu.cols.desempenho || {}, cV = menu.cols.visual || {};
    ok(menu.opened && menu.shown, L + ' oficina abre com o menu novo em duas colunas');
    ok(cD.head === 'DESEMPENHO' && J(cD.items) === J(PERF) && PERF.every((p, i) => cD.labels[i] === LABEL[p]), L + ' coluna esquerda DESEMPENHO: Motor, Exaustor, Suspensão, Turbina, Nitro ' + J(cD));
    ok(cV.head === 'VISUAL' && J(cV.items) === J(VIS) && VIS.every((p, i) => cV.labels[i] === LABEL[p]), L + ' coluna direita VISUAL: Pintura, Rodas, Pára-choques, Spoiler, Adesivos, Neon ' + J(cV));
    ok(menu.cp.r <= menu.cv.l + 1 && Math.abs(menu.cp.t - menu.cv.t) < 2, L + ' Desempenho à esquerda e Visual à direita, lado a lado ' + J({ cp: menu.cp, cv: menu.cv }));
    ok(menu.root.l >= -1 && menu.root.r <= menu.W + 1 && menu.root.t >= -1 && menu.root.b <= menu.H + 1 && menu.cut === 0, L + ' menu cabe na tela, nenhum botão cortado nas laterais ' + J({ root: menu.root, cut: menu.cut }));
    ok(menu.overlaps === 0, L + ' zero sobreposição entre os 11 itens (' + menu.overlaps + ')');
    ok(menu.x.w >= 32 && menu.x.h >= 32 && menu.xtxt === '×', L + ' botão × de fechar ≥ 32×32 ' + J({ w: Math.round(menu.x.w), h: Math.round(menu.x.h), t: menu.xtxt }));
    ok(menu.oldPanel === 'none' && menu.oldTop === 'none', L + ' painel antigo de abas oculto enquanto o menu novo está aberto (sem duplicar)');
    await page.screenshot({ path: path.join(OUT, 't596-' + TAG + '-' + name + '-menu.png') });

    // ---------- desempenho: compra com moedas, efeito real
    const perf = await ev(async (PERF) => {
      const G = MBD.nov().get('re513').G, T = MBD.nov().get('tunagem521'), M = MBD.nov().get('tunagem596');
      const v = M.car();
      const res = {};
      const clickBuy = (p) => { document.querySelector('#t596 .it[data-item=' + p + ']').click(); for (let i = 0; i < 4; i++) { const b = document.querySelector('#t596 [data-buy=' + p + ']'); if (b && !b.disabled) b.click(); } };
      // sem dinheiro: não compra
      const m0 = G.save.money; G.save.money = 0; document.querySelector('#t596 .it[data-item=motor]').click();
      const bb = document.querySelector('#t596 [data-buy=motor]'); const dis = bb ? bb.disabled : null; const r0 = M.upgrade('motor');
      res.semSaldo = { dis, ok: r0.ok, reason: r0.reason, lvl: M.debug().rec.perf.motor };
      G.save.money = m0;
      const moneyBefore = G.save.money;
      for (const p of PERF) clickBuy(p);
      const d = M.debug();
      res.niveis = d.rec.perf; res.own = d.rec.own; res.gasto = moneyBefore - G.save.money;
      res.tun = { motor: d.tun.perf.motor, turbo: d.tun.perf.turbo, suspensao: d.tun.perf.suspensao, nitro: d.tun.perf.nitro, exhaust: d.tun.vis.exhaust };
      res.parts = d.parts;
      // seleção de nível já comprado (sem custo)
      document.querySelector('#t596 .it[data-item=exaustor]').click(); const mSel = G.save.money; document.querySelector('#t596 .lv button[data-lvl="2"]').click();
      res.selecao = { lvl: M.debug().rec.perf.exaustor, mesmoSaldo: G.save.money === mSel, exhaust: M.debug().tun.vis.exhaust };
      M.upgrade('exaustor', 4);
      // bloqueado: nível acima do comprado não seleciona
      return res;
    }, PERF);
    ok(perf.semSaldo.ok === false && perf.semSaldo.reason === 'funds' && perf.semSaldo.lvl === 0, L + ' sem saldo não compra upgrade ' + J(perf.semSaldo));
    ok(PERF.every(p => perf.niveis[p] === 4 && perf.own[p] === 4) && perf.gasto > 0, L + ' os 5 itens de Desempenho sobem ao nível 4 comprando com moedas (gasto ' + perf.gasto + ') ' + J(perf.niveis));
    ok(perf.tun.motor === 4 && perf.tun.turbo === 4 && perf.tun.suspensao === 4 && perf.tun.nitro === 4 && perf.tun.exhaust === 'titanium_blue', L + ' níveis aplicados ao sistema de desempenho/peças do veículo ' + J(perf.tun));
    ok(perf.parts.includes('t596_exaustor') && perf.parts.some(p => p.startsWith('tun_exhaust_titanium')), L + ' Exaustor nível 4: ponteiras de competição 3D no carro ' + J(perf.parts));
    ok(perf.selecao.lvl === 2 && perf.selecao.mesmoSaldo && perf.selecao.exhaust === 'quad_racing', L + ' nível já comprado pode ser selecionado sem custo ' + J(perf.selecao));

    // ---------- visual: opções aplicadas ao modelo 3D
    const vis = await ev(async () => {
      const M = MBD.nov().get('tunagem596');
      const want = { rodas: 'solar_gold', parachoques: 'hyper_full', spoiler: 'dual_carbon', adesivos: 'stripes', neon: 'cyan' };
      const res = { escolhas: {} };
      for (const c in want) {
        document.querySelector('#t596 .it[data-item=' + c + ']').click();
        const o = document.querySelector('#t596 [data-cat=' + c + '][data-opt=' + want[c] + ']');
        if (o) o.click();
        res.escolhas[c] = M.current(c);
      }
      document.querySelector('#t596 .it[data-item=pintura]').click();
      const sw = document.querySelector('#t596 [data-cat=cor][data-opt=emerald]'); if (sw) sw.click();
      const fin = document.querySelector('#t596 [data-cat=acabamento][data-opt=chrome]'); if (fin) fin.click();
      res.cor = M.current('cor'); res.acab = M.current('acabamento');
      MBD.sim(20, 1 / 30); await new Promise(r => setTimeout(r, 900));
      const d = M.debug(); res.parts = d.parts; res.paint = d.paint; res.tunVis = d.tun.vis;
      // opções de cada item visual existem
      res.opcoes = {};
      for (const c of ['rodas', 'parachoques', 'spoiler', 'adesivos', 'neon']) { document.querySelector('#t596 .it[data-item=' + c + ']').click(); res.opcoes[c] = document.querySelectorAll('#t596 [data-cat=' + c + ']').length; }
      document.querySelector('#t596 .it[data-item=pintura]').click(); res.opcoes.cores = document.querySelectorAll('#t596 [data-cat=cor]').length; res.opcoes.acabamentos = document.querySelectorAll('#t596 [data-cat=acabamento]').length;
      return res;
    });
    ok(vis.escolhas.rodas === 'solar_gold' && vis.parts.some(p => /tun_wheel_overlays/.test(p)), L + ' Rodas: estilo/cor aplicado (aros 3D) ' + J({ e: vis.escolhas.rodas, p: vis.parts }));
    ok(vis.escolhas.parachoques === 'hyper_full' && vis.parts.some(p => /tun_splitter|tun_bodykit/.test(p)) && vis.parts.some(p => /tun_diffuser/.test(p)), L + ' Pára-choques: kit dianteiro + traseiro 3D aplicado');
    ok(vis.escolhas.spoiler === 'dual_carbon' && vis.parts.some(p => p.startsWith('tun_spoiler_dual_carbon')), L + ' Spoiler: aerofólio 3D aplicado');
    ok(vis.escolhas.adesivos === 'stripes' && vis.parts.some(p => p.startsWith('tun_decal_stripes')), L + ' Adesivos: faixas aplicadas');
    ok(vis.escolhas.neon === 'cyan' && vis.parts.some(p => p.startsWith('tun_neon_')), L + ' Neon: brilho sob o chassi aplicado');
    ok(vis.cor === 'emerald' && vis.acab === 'chrome' && vis.paint && vis.paint.hex === '#16c768' && vis.paint.metalness > 0.9, L + ' Pintura: cor + acabamento cromado aplicados na carroceria ' + J({ cor: vis.cor, acab: vis.acab, paint: vis.paint }));
    ok(vis.opcoes.rodas >= 4 && vis.opcoes.parachoques >= 3 && vis.opcoes.spoiler >= 4 && vis.opcoes.adesivos >= 5 && vis.opcoes.neon >= 5 && vis.opcoes.cores >= 8 && vis.opcoes.acabamentos >= 3, L + ' cada item visual tem opções reais ' + J(vis.opcoes));
    await page.screenshot({ path: path.join(OUT, 't596-' + TAG + '-' + name + '-visual.png') });

    // ---------- efeitos físicos reais (dirigindo)
    const drive = await ev(async () => {
      const G = MBD.nov().get('re513').G, T = MBD.nov().get('tunagem521'), M = MBD.nov().get('tunagem596');
      const v = M.car();
      M.close(); MBD.sim(5, 1 / 30);
      if (G.player.vehicle !== v) { if (G.player.vehicle) G.leaveCar(true); G.enterCar(v); }
      const run = (nitro) => {
        v.place(-86, 1080, Math.PI); v.vf = 0; v.nitro = 1; MBD.sim(5, 1 / 30);
        MBD.keys.add('KeyW'); if (nitro) MBD.nitro(true);
        let v1 = 0, mx = 0;
        for (let i = 1; i <= 120; i++) { MBD.sim(1, 1 / 30); const s = Math.abs(v.vf || 0); if (i === 30) v1 = s; mx = Math.max(mx, s); }
        MBD.keys.delete('KeyW'); MBD.nitro(false); MBD.sim(10, 1 / 30);
        return { v1: +v1.toFixed(2), mx: +mx.toFixed(2) };
      };
      const setAll = (lvl) => { for (const p of ['motor', 'turbina', 'nitro', 'suspensao', 'exaustor']) M.upgrade(p, lvl); };
      setAll(4); const full = run(false); const fullN = run(true);
      setAll(0); const base = run(false); const baseN = run(true);
      M.upgrade('turbina', 4); const turb = run(false); M.upgrade('turbina', 0);
      M.upgrade('motor', 4); const mot = run(false); M.upgrade('motor', 0);
      const ys = [];
      for (let l = 0; l <= 4; l++) { M.upgrade('suspensao', l); MBD.sim(3, 1 / 30); ys.push(+v.body.position.y.toFixed(3)); }
      M.upgrade('suspensao', 0);
      const p0 = M.stats.pops; M.upgrade('exaustor', 3);
      v.place(-86, 1080, Math.PI); v.vf = 0; MBD.sim(3, 1 / 30);
      for (let k = 0; k < 5; k++) { MBD.keys.add('KeyW'); MBD.sim(60, 1 / 30); MBD.keys.delete('KeyW'); MBD.sim(20, 1 / 30); }
      const popsOn = M.stats.pops - p0;
      M.upgrade('exaustor', 0); const p1 = M.stats.pops;
      for (let k = 0; k < 5; k++) { MBD.keys.add('KeyW'); MBD.sim(60, 1 / 30); MBD.keys.delete('KeyW'); MBD.sim(20, 1 / 30); }
      const popsOff = M.stats.pops - p1;
      return { base, full, baseN, fullN, turb, mot, ys, popsOn, popsOff };
    });
    ok(drive.mot.mx > drive.base.mx * 1.1 && drive.mot.v1 > drive.base.v1 * 1.05, L + ' Motor: velocidade máxima e aceleração maiores ' + J({ base: drive.base, motor4: drive.mot }));
    ok(drive.turb.v1 > drive.base.v1 * 1.1, L + ' Turbina: arrancada/torque maior no 1º segundo ' + J({ base: drive.base.v1, turbina4: drive.turb.v1 }));
    ok(drive.fullN.mx > drive.baseN.mx * 1.15, L + ' Nitro: potência maior com nitro nível 4 ' + J({ semNitro: drive.baseN, nitro4: drive.fullN }));
    ok(drive.ys[1] < drive.ys[0] && drive.ys[2] < drive.ys[1] && drive.ys[3] < drive.ys[2] && drive.ys[4] > drive.ys[0], L + ' Suspensão: altura do chassi muda por nível (rebaixa 1–3, eleva 4) ' + J(drive.ys));
    ok(drive.popsOn > 0 && drive.popsOff === 0, L + ' Exaustor: estouros de escapamento com nível > 0, nenhum no original ' + J({ popsOn: drive.popsOn, popsOff: drive.popsOff }));

    // ---------- fechar com × e controles livres
    const cl = await ev(async () => {
      const G = MBD.nov().get('re513').G, T = MBD.nov().get('tunagem521'), M = MBD.nov().get('tunagem596');
      if (G.player.vehicle) G.leaveCar(true);
      T.openGarage(); MBD.sim(8, 1 / 30); await new Promise(r => setTimeout(r, 800));
      const wasShown = M.shown;
      document.getElementById('t596X').click(); MBD.sim(8, 1 / 30); await new Promise(r => setTimeout(r, 600));
      const closed = !M.shown && document.getElementById('t596').hidden && !T.open && !document.body.classList.contains('t596Open') && !document.body.classList.contains('tun521Open');
      MBD.teleport(312, -150, Math.PI); MBD.sim(10, 1 / 30);
      const x0 = MBD.state.x, z0 = MBD.state.z;
      MBD.keys.add('KeyW'); MBD.sim(30, 1 / 30); MBD.keys.delete('KeyW');
      const moved = Math.hypot(MBD.state.x - x0, MBD.state.z - z0);
      return { wasShown, closed, moved: +moved.toFixed(2), paused: !!G.paused };
    });
    ok(cl.wasShown && cl.closed, L + ' botão × fecha a oficina e remove o estado de menu ' + J(cl));
    ok(cl.moved > 1.5 && !cl.paused, L + ' controles livres depois de fechar (avatar anda ' + cl.moved + ' m)');

    // ---------- persistência + save adulterado
    const saved = await ev(() => { const M = MBD.nov().get('tunagem596'); M.upgrade('motor', 3); M.choose('spoiler', 'gt'); return { ls: localStorage.getItem(M.storeKey), key: M.storeKey, rec: M.debug().rec }; });
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 1500000 });
    played = true;
    await ev(() => { MBD.home().data.intro = true; document.getElementById('play').click(); });
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded', { timeout: 1500000 });
    await sleep(2500);
    const pers = await ev(async () => {
      const T = MBD.nov().get('tunagem521'), M = MBD.nov().get('tunagem596');
      T.openGarage(); MBD.sim(12, 1 / 30); await new Promise(r => setTimeout(r, 600));
      const d = M.debug(); M.close();
      return { motor: d.rec && d.rec.perf.motor, spoiler: d.tun.vis.spoiler, parts: d.parts, rejected: d.rejected };
    });
    ok(pers.motor === 3 && pers.spoiler === 'gt' && pers.parts.some(p => p.startsWith('tun_spoiler_gt')), L + ' persistência: Motor nível 3 e Spoiler GT continuam depois de recarregar ' + J({ motor: pers.motor, spoiler: pers.spoiler }));
    // adulteração 1: nível acima do limite com assinatura recalculada? assinatura desconhecida -> rejeita; também nível 9
    const tam = await ev(async (saved) => {
      const o = JSON.parse(saved.ls); const k = Object.keys(o.cars)[0];
      o.cars[k].perf.motor = 9; o.cars[k].own.motor = 9;
      localStorage.setItem(saved.key, JSON.stringify(o));
      const M = MBD.nov().get('tunagem596'); const okA = M.reloadFromStorage();
      const a = { aceito: okA, rejected: M.rejected, cars: Object.keys(M.cars).length };
      const o2 = JSON.parse(saved.ls); o2.cars[k].perf.nitro = 4; o2.cars[k].own.nitro = 4; // muda valor sem atualizar assinatura
      localStorage.setItem(saved.key, JSON.stringify(o2));
      const okB = M.reloadFromStorage();
      const b = { aceito: okB, cars: Object.keys(M.cars).length };
      const o3 = JSON.parse(saved.ls); o3.cars[k].owned.push('rodas:marca_falsa');
      localStorage.setItem(saved.key, JSON.stringify(o3));
      const okC = M.reloadFromStorage();
      const c = { aceito: okC, cars: Object.keys(M.cars).length };
      localStorage.setItem(saved.key, saved.ls); const okD = M.reloadFromStorage();
      return { a, b, c, restaurado: okD, cars: Object.keys(M.cars).length };
    }, saved);
    ok(!tam.a.aceito && tam.a.cars === 0, L + ' save adulterado (nível 9 fora do limite) rejeitado ' + J(tam.a));
    ok(!tam.b.aceito && tam.b.cars === 0, L + ' save adulterado (assinatura não confere) rejeitado ' + J(tam.b));
    ok(!tam.c.aceito && tam.c.cars === 0, L + ' save adulterado (opção fora da lista) rejeitado ' + J(tam.c));
    ok(tam.restaurado && tam.cars >= 1, L + ' save íntegro volta a ser aceito');

    let mem = await ev(() => { if (window.gc) window.gc(); const G = MBD.nov().get('re513').G; return { heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, tex: G.renderer.info.memory.textures, geo: G.renderer.info.memory.geometries }; });
    for (let k = 0; k < 3 && mem.heap >= 400; k++) { await sleep(4000); mem = await ev(() => { if (window.gc) { window.gc(); window.gc(); } const G = MBD.nov().get('re513').G; return { heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, tex: G.renderer.info.memory.textures, geo: G.renderer.info.memory.geometries }; }); }
    ok(mem.tex < 400, L + ' texturas < 400 (' + mem.tex + ')');
    ok(mem.heap !== null && mem.heap < 400, L + ' heap < 400 MB (' + mem.heap + ' MB), geometrias ' + mem.geo);
    ok(errs.length === e0, L + ' 0 erros de console ' + J(errs.slice(e0)));
    ok(http.length === h0, L + ' 0 HTTP 4xx/5xx ' + J(http.slice(h0)));
  }
  await b.close();
  console.log('RESULTADO t596 ' + TAG + ': ' + oks + ' OK, ' + fails.length + ' falhas');
  if (fails.length) { for (const f of fails) console.log('  - ' + f); process.exit(1); }
})().catch(e => { console.error('ERRO', e); process.exit(2); });
