// t575 (ACDM-75): limpar o HUD e ancorar botões nos cantos.
// Confere em 1280x720, 390x844 (retrato) e 844x390 (paisagem), dirigindo e a pé:
//  - 0 sobreposições entre botões visíveis, Solara IA, moedas/energia, minimapa, Prancha (#p517Board), Correr (#p517Sprint), #btns e avisos;
//  - nada de botões/avisos na frente do carro (corredor central da visão);
//  - botão "Painel" no alto à direita abre o Painel do Carro com Farol, Buzina, Neutro (e Controles); acioná-los funciona; novo toque fecha;
//  - 0 erros JS. Um único Chrome e uma única página; o toque fica sempre ligado (trocar hasTouch recarrega a página).
// Uso: PORT=8971 node test/t575.js solara   |   PORT=8972 node test/t575.js neon
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const PORT = process.env.PORT || 8971;
const TAG = process.argv[2] || 'solara';
const SHOTS = process.env.SHOTS || '/workspace/t575';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

const ANALYZE = (mode) => {
  const vis = (el) => { if (!el || el.hidden) return false; let o = 1; for (let p = el; p && p !== document.body; p = p.parentElement) { const c = getComputedStyle(p); if (c.display === 'none' || c.visibility === 'hidden') return false; o *= +c.opacity; } if (o < 0.08) return false; const r = el.getBoundingClientRect(); return r.width > 3 && r.height > 3 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth; };
  const nm = (e) => e.id ? '#' + e.id : (e.className && typeof e.className === 'string' ? e.tagName.toLowerCase() + '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : e.tagName.toLowerCase());
  const items = [];
  const add = (e, kind) => { if (!vis(e)) return; if (items.some(i => i.e === e)) return; const r = e.getBoundingClientRect(); items.push({ e, kind, n: nm(e), r: [r.left, r.top, r.right, r.bottom] }); };
  for (const b of document.querySelectorAll('button, [role=button], a[href], input, select')) { if (b.closest('#start, #loader, #ldSol')) continue; const pn = document.getElementById('painel575'); if (pn && pn.hidden && b.closest('#painel575')) continue; add(b, 'btn'); }
  for (const s of ['#mapw', '#topR', '#vida489Hud > *', '#spd', '#solaraHi', '.solNote', '#fs544', '#corr508Card', '#solara553Card', '#drvModeHint', '#toast > *', '#note', '#mis', '#vidro531Toast', '#area', '#prancha517', '#p517Board', '#p517Sprint', '#btns', '#stick', '.t575chip', '#painel575', '#topBar']) for (const e of document.querySelectorAll(s)) { if (e.id === 'topBar' && e.classList.contains('min')) continue; add(e, 'info'); }
  const hit = (a, b, g) => a[0] < b[2] - g && a[2] > b[0] + g && a[1] < b[3] - g && a[3] > b[1] + g;
  const eyes = new Set(['#bClean', '#bEye2', '#bEye3']);
  const ovs = [];
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const A = items[i], B = items[j];
    if (A.e.contains(B.e) || B.e.contains(A.e)) continue;
    // os botões de olho ficam de propósito na borda do minimapa
    const eyeOnMap = (eyes.has(A.n) && (B.n === '#mapw' || B.n === '#spd')) || (eyes.has(B.n) && (A.n === '#mapw' || A.n === '#spd'));
    if (eyeOnMap) continue;
    if (hit(A.r, B.r, 1)) ovs.push(A.n + ' x ' + B.n);
  }
  const W = innerWidth, H = innerHeight;
  const cor = [W * 0.3, H * 0.24, W * 0.7, H * 0.86];
  const skipCor = new Set(['#stick', '#mapw', '#spd', '#bClean', '#bEye2', '#bEye3']);
  const inCor = items.filter(i => hit(i.r, cor, 1) && !skipCor.has(i.n) && !(mode === 'foot' && (i.n === '#bJump' || i.n === '#area' || i.n === '#stick'))).map(i => i.n + '[' + i.r.map(Math.round) + ']');
  const board = ['#p517Board', '#p517Sprint'].map(s => { const e = document.querySelector(s); if (!vis(e)) return s + ':oculto'; const r = e.getBoundingClientRect(); const rb = [r.left, r.top, r.right, r.bottom]; const o = items.filter(i => i.e !== e && !i.e.contains(e) && !e.contains(i.e) && i.n !== '#prancha517' && hit(rb, i.r, 1)).map(i => i.n); return s + ':' + (o.length ? 'SOBRE ' + o.join(',') : 'livre'); });
  const pb = document.getElementById('painel575Btn');
  const painel = pb && vis(pb) ? [pb.getBoundingClientRect().left, pb.getBoundingClientRect().top, pb.getBoundingClientRect().right, pb.getBoundingClientRect().bottom].map(Math.round) : null;
  const ask = document.getElementById('solaraAskBtn');
  const askR = ask && vis(ask) ? [ask.getBoundingClientRect().left, ask.getBoundingClientRect().top, ask.getBoundingClientRect().right, ask.getBoundingClientRect().bottom].map(Math.round) : null;
  const G = MBD.nov().get('re513').G;
  return { veh: !!(G.player && G.player.vehicle), ovs, inCor, board, painel, askR, W, H };
};

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await b.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); } catch (e) {} });
  await page.setViewport({ width: 1280, height: 720, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await page.goto('http://127.0.0.1:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 240000 });
  const start = async () => {
    await page.waitForFunction('window.MBD_READY === true', { timeout: 400000 });
    await page.evaluate(() => { MBD.home().data.intro = true; });
    await page.click('#play');
    await page.waitForFunction('MBD.nov() && MBD.nov().get("re513") && MBD.nov().get("painel575") && !document.getElementById("hud").hidden', { timeout: 400000 });
    await sleep(2500);
  };
  await start();
  const setMode = (mode) => page.evaluate((mode) => {
    const G = MBD.nov().get('re513').G, pl = G.player;
    if (mode === 'drive') { if (!pl.vehicle) { const c = MBD.sigCar || MBD.vehicles().find(v => !v.spec.boat && !v.spec.air); if (c) MBD.enterCar(c); } const v = pl.vehicle; if (v) { v.place(300, 400, Math.PI); v.vx = 0; v.vz = 0; } }
    else if (pl.vehicle && MBD.leaveCar) MBD.leaveCar();
    MBD.sim(30, 1 / 60);
  }, mode);

  for (const [w, h] of [[1280, 720], [390, 844], [844, 390]]) {
    await page.setViewport({ width: w, height: h, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    await sleep(1200);
    if (await page.evaluate(() => document.getElementById('hud').hidden)) await start();
    const label = TAG + ' ' + w + 'x' + h;
    for (const mode of ['drive', 'foot']) {
      await page.evaluate(() => { const pm = document.getElementById('pauseMenu'); const g = pm && pm.querySelector('[data-k="go"]'); if (pm && !pm.hidden && g) g.click(); });
      await sleep(500);
      await setMode(mode);
      await sleep(4500);
      const a = await page.evaluate(ANALYZE, mode);
      const ml = label + ' ' + (mode === 'drive' ? 'dirigindo' : 'a pé');
      ok(mode === 'drive' ? a.veh : !a.veh, ml + ': modo correto (no carro=' + a.veh + ')');
      ok(a.ovs.length === 0, ml + ': 0 sobreposições' + (a.ovs.length ? ' -> ' + a.ovs.join(' | ') : ''));
      if (mode === 'drive') ok(a.inCor.length === 0, ml + ': nada na frente do carro' + (a.inCor.length ? ' -> ' + a.inCor.join(' | ') : ''));
      if (mode === 'foot') ok(a.board.every(s => !s.includes('SOBRE')), ml + ': Prancha e Correr sem sobrepor outros botões -> ' + a.board.join(' ; '));
      if (a.askR) { const [l, t, r, bt] = a.askR; const cx = (l + r) / 2, cy = (t + bt) / 2; const corner = (cx < w * 0.25 || cx > w * 0.75) || (cy < h * 0.16 || cy > h * 0.84); ok(corner, ml + ': Solara IA num canto/borda ' + JSON.stringify(a.askR)); }
      if (mode === 'drive') {
        ok(!!a.painel, ml + ': botão Painel visível');
        if (a.painel) ok(a.painel[1] <= 60 && a.painel[2] >= w * 0.5, ml + ': Painel no alto à direita ' + JSON.stringify(a.painel));
      }
      if (process.env.SHOTS !== '0') {
        const nm = w === 1280 ? 'desktop' : (w < h ? 'portrait' : 'landscape');
        await page.screenshot({ path: SHOTS + '/' + TAG + '-' + nm + '-' + mode + '.png' });
        if (mode === 'drive' && nm !== 'desktop') fs.copyFileSync(SHOTS + '/' + TAG + '-' + nm + '-' + mode + '.png', SHOTS + '/' + TAG + '-' + nm + '.png');
      }
      if (mode === 'drive') {
        // abre o Painel do Carro
        await page.click('#painel575Btn');
        await sleep(900);
        const p = await page.evaluate(() => {
          const pan = document.getElementById('painel575');
          const vis = (e) => { if (!e) return false; const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return c.display !== 'none' && c.visibility !== 'hidden' && r.width > 3 && r.height > 3; };
          const ids = [...pan.querySelectorAll('button')].map(x => x.id + (vis(x) ? '' : '(oculto)'));
          const r = pan.getBoundingClientRect();
          return { open: !pan.hidden, expanded: document.getElementById('painel575Btn').getAttribute('aria-expanded'), ids, horn: vis(document.getElementById('bHorn')), neutral: vis(document.getElementById('bNeutral')), gear: vis(document.getElementById('drvGear')), beam: !!document.getElementById('drvBeam') && document.getElementById('drvBeam').parentElement === pan, inView: r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 };
        });
        ok(p.open && p.expanded === 'true', ml + ': toque no Painel abre o Painel do Carro');
        ok(p.horn && p.neutral && p.gear && p.beam, ml + ': Farol, Buzina, Neutro e Controles dentro do painel -> ' + p.ids.join(','));
        ok(p.inView, ml + ': painel aberto cabe na tela');
        if (process.env.SHOTS !== '0' && w === 390) await page.screenshot({ path: SHOTS + '/painel-aberto' + (TAG === 'solara' ? '' : '-' + TAG) + '.png' });
        const e0 = errs.length;
        for (const id of ['bNeutral', 'bHorn', 'drvGear']) {
          const v = await page.evaluate((id) => { const e = document.getElementById(id); if (!e) return 'missing'; const c = getComputedStyle(e); return c.display !== 'none' ? 'vis' : 'hidden'; }, id);
          if (v === 'vis') { await page.click('#' + id).catch(e => errs.push('click ' + id + ': ' + e.message)); await sleep(500); }
        }
        // Controles pode abrir um menu: fecha com Escape se abriu
        // o botão Controles abre a tela CONTROLES: fecha com "Pronto" para não atrapalhar as próximas conferências
        const dsOpen = await page.evaluate(() => { const e = document.getElementById('dsClose'); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 3 && r.height > 3 && getComputedStyle(e).visibility !== 'hidden'; });
        if (dsOpen) { await page.click('#dsClose').catch(e => errs.push('click dsClose: ' + e.message)); await sleep(700); }
        // (sem Escape: Escape abre o menu Pausado)
        await sleep(400);
        const stillOpen = await page.evaluate(() => !document.getElementById('painel575').hidden);
        if (stillOpen) { await page.click('#painel575Btn'); await sleep(600); }
        const closed = await page.evaluate(() => document.getElementById('painel575').hidden && document.getElementById('painel575Btn').getAttribute('aria-expanded') === 'false');
        ok(closed, ml + ': o Painel do Carro fecha');
        ok(errs.length === e0, ml + ': acionar os botões do painel sem erros JS');
        // garante que continua no carro
        await setMode('drive');
        await sleep(800);
      }
    }
  }
  ok(errs.length === 0, TAG + ': 0 erros JS ' + JSON.stringify(errs.slice(0, 5)));
  await b.close();
  console.log(fails.length ? 'RESULTADO ' + TAG + ': ' + fails.length + ' falha(s)' : 'RESULTADO ' + TAG + ': tudo OK');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
