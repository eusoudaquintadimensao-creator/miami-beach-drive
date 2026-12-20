// t544 (pedido t547u / ACDM-58): botão 🏙️ 8 Torres 2088 fora do HUD e dentro do celular do jogo;
// tocar no app abre o painel das 8 Torres dentro do celular (praça + 8 torres), escolher um destino fecha o celular e volta ao jogo.
// Uso: PORT=8938 node test/t544.js [tag]   (SHOTS=/workspace/t495/email salva 185-8-torres-2088-no-celular.png)
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 8938;
const SHOTS = process.env.SHOTS || '';
const TAG = process.argv[2] || 'solara';
const VPS = [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const s = rd('torres2088.js'), s483 = rd('t483.js'), sMain = rd('main.js');
ok(!/\.innerHTML\s*=|insertAdjacentHTML|document\.write|outerHTML\s*=/.test(s), 'segurança: zero innerHTML em src/torres2088.js');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(s), 'segurança: zero eval/Function em src/torres2088.js');
ok(!/requestAnimationFrame/.test(s), 'fluidez: sem loop rAF próprio em src/torres2088.js');
ok(s483.includes("['torres2088', './torres2088.js', 'Torres2088']") && !/import[^\n]*torres2088/.test(sMain), 'lazy-load: src/torres2088.js registrado em src/t483.js (0 KB inicial)');
ok(s.includes('_showPhonePanel'), 'src/torres2088.js: painel das 8 Torres dentro do celular');

const loose = () => {
  const vis = (el) => { if (!el) return false; const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return !el.hidden && cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05 && r.width > 2 && r.height > 2; };
  const b = document.getElementById('t88TpBtn');
  const list = Array.from(document.querySelectorAll('body button, body a, body [role=button]')).filter(el => !el.closest('#phone') && /8 Torres 2088/.test(el.textContent || '') && vis(el));
  return { btnInDom: !!b && document.body.contains(b), btnVisible: vis(b), loose: list.map(e => e.id || e.className) };
};

async function runViewport(w, h) {
  const tag = TAG + ' ' + w + 'x' + h;
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  try {
    const page = await b.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource|suno\.com|aguia-solar-som|ERR_/.test(m.text())) errs.push(m.text()); });
    const touch = w < 900;
    await page.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
    await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 });
    await page.evaluate(() => { localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
    await page.evaluate(() => { if (MBD.home && MBD.home() && MBD.home().data) MBD.home().data.intro = true; });
    await page.click('#play');
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("torres2088")', { timeout: 300000 });
    await sleep(3000);
    ok((await page.evaluate(() => MBD.nov().errs.slice())).length === 0, tag + ' novidades sem erro');

    let L = await page.evaluate(loose);
    ok(!L.btnVisible && L.loose.length === 0, tag + ' a pé: nenhum botão flutuante 8 Torres 2088 no HUD ' + JSON.stringify(L));

    await page.evaluate(() => { const vs = MBD.vehicles(); const arr = Array.isArray(vs) ? vs : (vs.list || []); const p = MBD.state; let best = null, bd = 1e9; for (const v of arr) { if (!v || v.driver) continue; const d = Math.hypot(v.x - p.x, v.z - p.z); if (d < bd) { bd = d; best = v; } } if (best) MBD.enterVehicle(best); });
    await sleep(4500);
    const veh = await page.evaluate(() => !!MBD.state.inVehicle);
    L = await page.evaluate(loose);
    ok(veh, tag + ' dirigindo: entrou no veículo');
    ok(!L.btnVisible && L.loose.length === 0, tag + ' dirigindo: nenhum botão flutuante 8 Torres 2088 no HUD ' + JSON.stringify(L));
    await page.evaluate(() => { const G = MBD.nov().G; try { if (G.leaveCar) G.leaveCar(true); } catch (e) { } });
    await sleep(1500);
    L = await page.evaluate(loose);
    ok(!L.btnVisible && L.loose.length === 0, tag + ' depois de sair do carro: nenhum botão flutuante 8 Torres 2088 no HUD ' + JSON.stringify(L));

    // abrir celular
    await page.evaluate(() => MBD.nov().G.ui.openPhone());
    await sleep(900);
    const app = await page.evaluate(() => {
      const ph = document.getElementById('phone'), bd = document.getElementById('phBody');
      const btn = document.querySelector('#phone #phBody .apps [data-p="torres2088"]');
      if (!btn) return { found: false, phoneOpen: !ph.hidden };
      btn.scrollIntoView({ block: 'nearest' });
      const r = btn.getBoundingClientRect();
      const others = Array.from(document.querySelectorAll('#phBody .apps .app')).filter(e => e !== btn);
      const hits = others.filter(e => { const q = e.getBoundingClientRect(); return r.left < q.right - 1 && r.right > q.left + 1 && r.top < q.bottom - 1 && r.bottom > q.top + 1; }).map(e => e.dataset.p);
      const pr = ph.getBoundingClientRect();
      return { found: true, phoneOpen: !ph.hidden, text: btn.textContent.trim(), rect: [r.left, r.top, r.right, r.bottom].map(Math.round), inPhone: r.left >= pr.left - 1 && r.right <= pr.right + 1, inView: r.top >= 0 && r.bottom <= innerHeight, hits, links542: !!document.querySelector('#phBody .apps [data-p="links542"]'), sair: !!document.getElementById('sair543'), apps: others.length + 1 };
    });
    console.log('  app:', JSON.stringify(app));
    ok(app.found && app.phoneOpen && /8 Torres 2088/.test(app.text || ''), tag + ' celular aberto mostra o app 🏙️ 8 Torres 2088 na grade');
    ok(app.found && app.inPhone && app.inView && app.hits.length === 0, tag + ' app 8 Torres 2088 visível sem rolar e sem sobrepor outros apps');
    ok(app.links542 && app.sair, tag + ' app Versões do jogo e botão Sair continuam presentes');
    if (SHOTS) {
      await page.screenshot({ path: path.join(SHOTS, '185-torres-' + TAG + '-' + w + 'x' + h + '-celular.png') });
      if (TAG === 'solara' && w === 1280) await page.screenshot({ path: path.join(SHOTS, '185-8-torres-2088-no-celular.png') });
    }

    // abrir painel
    const tap = async (sel) => { await page.evaluate((s) => { const e = document.querySelector(s); e.scrollIntoView({ block: 'center' }); }, sel); await sleep(250); if (touch) await page.tap(sel); else await page.click(sel); };
    await tap('#t88PhoneBtn');
    await sleep(700);
    const pan = await page.evaluate(() => {
      const ph = document.getElementById('phone'), p = document.getElementById('t544Panel'), bd = document.getElementById('phBody');
      if (!p) return { open: false, phoneOpen: !ph.hidden };
      const opts = Array.from(p.querySelectorAll('[data-t88opt]'));
      const pr = ph.getBoundingClientRect();
      const btns = Array.from(p.querySelectorAll('button'));
      const oob = btns.filter(e => { const q = e.getBoundingClientRect(); return q.left < pr.left - 1 || q.right > pr.right + 1; }).length;
      const back = document.getElementById('phBack');
      return { open: true, phoneOpen: !ph.hidden, opts: opts.length, names: opts.map(e => e.textContent.trim()), acts: p.querySelectorAll('.t544Act').length, plaza: !!p.querySelector('.t544Plaza'), oob, overflowX: bd.scrollWidth > bd.clientWidth + 1, back: !!back && !back.hidden, loose: null };
    });
    console.log('  painel:', JSON.stringify(pan));
    ok(pan.open && pan.phoneOpen, tag + ' tocar no app abre o painel das 8 Torres dentro do celular');
    ok(pan.opts === 8 && pan.acts === 24 && pan.plaza, tag + ' painel com as 8 torres clicáveis (+ Saguão/Cobertura/Heliponto) e a Praça');
    ok(pan.open && pan.oob === 0 && !pan.overflowX && pan.back, tag + ' painel sem estouro lateral e com botão Voltar');
    L = await page.evaluate(loose);
    ok(!L.btnVisible && L.loose.length === 0, tag + ' com painel aberto: nenhum botão flutuante no HUD');
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '185-torres-' + TAG + '-' + w + 'x' + h + '-painel.png') });

    // Voltar
    await tap('#phBack');
    await sleep(600);
    let st = await page.evaluate(() => ({ home: !!document.querySelector('#phBody .apps'), app: !!document.getElementById('t88PhoneBtn'), panel: !!document.getElementById('t544Panel'), links: !!document.querySelector('#phBody .apps [data-p="links542"]'), phoneOpen: !document.getElementById('phone').hidden }));
    ok(st.home && st.app && !st.panel && st.links && st.phoneOpen, tag + ' Voltar volta à grade do celular com os apps ' + JSON.stringify(st));

    // escolher torre (saguão da torre 2)
    await tap('#t88PhoneBtn'); await sleep(600);
    await tap('#t544Panel .t544Act[data-tower="2"][data-t88dest="lobby"]'); await sleep(1500);
    st = await page.evaluate(() => { const G = MBD.nov().G, m = MBD.nov().get('torres2088'), p = G.player; const t = m.towers[2]; return { phoneClosed: document.getElementById('phone').hidden && !G.phoneOpen, paused: !!G.paused, tower: m.activeTower ? m.activeTower.spec.index : null, d: +Math.hypot(p.x - t.spec.x, p.z - t.spec.z).toFixed(1), baseR: t.spec.baseR, camOverride: !!G.camOverride }; });
    console.log('  torre:', JSON.stringify(st));
    ok(st.phoneClosed && !st.paused && !st.camOverride, tag + ' escolher uma torre fecha o celular e devolve o controle');
    ok(st.tower === 2 && st.d < st.baseR + 2, tag + ' jogador chegou ao saguão da torre escolhida');
    L = await page.evaluate(loose);
    ok(!L.btnVisible && L.loose.length === 0, tag + ' depois do teleporte: nenhum botão flutuante no HUD');

    // praça
    await page.evaluate(() => MBD.nov().G.ui.openPhone()); await sleep(700);
    await tap('#t88PhoneBtn'); await sleep(600);
    await tap('#t544Panel .t544Plaza'); await sleep(1500);
    st = await page.evaluate(() => { const G = MBD.nov().G, p = G.player; return { phoneClosed: document.getElementById('phone').hidden && !G.phoneOpen, paused: !!G.paused, d: +Math.hypot(p.x + 341, p.z + 728).toFixed(1) }; });
    ok(st.phoneClosed && !st.paused && st.d < 3, tag + ' Praça das 8 Torres pelo painel leva à praça e volta ao jogo ' + JSON.stringify(st));

    // heliponto (função helicóptero continua acessível)
    await page.evaluate(() => MBD.nov().G.ui.openPhone()); await sleep(700);
    await tap('#t88PhoneBtn'); await sleep(600);
    await tap('#t544Panel [data-t88opt="5"]'); await sleep(1500);
    st = await page.evaluate(() => { const G = MBD.nov().G, m = MBD.nov().get('torres2088'); return { phoneClosed: document.getElementById('phone').hidden && !G.phoneOpen, paused: !!G.paused, tower: m.activeTower ? m.activeTower.spec.index : null }; });
    ok(st.phoneClosed && !st.paused && st.tower === 5, tag + ' tocar no nome da torre 6 leva ao saguão dela ' + JSON.stringify(st));
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '185-torres-' + TAG + '-' + w + 'x' + h + '-depois.png') });

    // Versões do jogo continua funcionando
    await page.evaluate(() => MBD.nov().G.ui.openPhone()); await sleep(700);
    await tap('#phBody .apps [data-p="links542"]'); await sleep(600);
    st = await page.evaluate(() => document.querySelectorAll('#phBody .l542Card').length);
    ok(st === 4, tag + ' app Versões do jogo continua abrindo os 4 links (' + st + ')');
    await page.evaluate(() => MBD.nov().G.ui.closePhone()); await sleep(500);
    ok(await page.evaluate(() => !MBD.nov().G.paused && document.getElementById('phone').hidden), tag + ' Fechar o celular volta ao jogo normal');
    ok(errs.length === 0, tag + ' errs: ' + JSON.stringify(errs));
  } finally { await b.close(); }
}

(async () => {
  for (const [w, h] of VPS) await runViewport(w, h);
  console.log(fails.length ? 'RESULT FAIL (' + fails.length + ')' : 'RESULT PASS');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
