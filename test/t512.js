// t512: controle discreto de corrida — UM botão compacto no lado direito superior (menu fechado ao iniciar)
// que abre "🔄 Reiniciar corrida" / "✕ Desistir da corrida". Testa o Festival (corridas508) e o autódromo (G.race),
// com verificação geométrica (getBoundingClientRect) de posição, tamanho e zero sobreposição com a HUD.
// uso: PORT=8816 node test/t512.js W H tag     (SHOTS=/workspace/t495/email salva as capturas no Solara)
const puppeteer = require('puppeteer-core');
const PORT = process.env.PORT || 8816, KEY = process.env.KEYP || 'mbd', SHOTS = process.env.SHOTS || '';
const W = +process.argv[2] || 1280, H = +process.argv[3] || 720, TAG = process.argv[4] || 'solara';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

async function launch(w, h) {
  const b = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader']
  });
  const page = await b.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const touch = w < 900;
  await page.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 });
  await page.evaluate((K) => localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })), KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { MBD.home().data.intro = true; });
  await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().get("corridas") && MBD.nov().get("corridas").built && MBD.nov().get("racemenu512")', { timeout: 240000 });
  await sleep(2500);
  return { b, page, errs };
}

// geometria do botão compacto e (se aberto) do menu contra todos os elementos visíveis da HUD
const geom = (page) => page.evaluate(() => {
  const W = innerWidth, H = innerHeight;
  const root = document.getElementById('rm512'), btn = document.getElementById('rm512Btn'), menu = document.getElementById('rm512Menu');
  const hud = document.getElementById('hud');
  const vis = (e) => { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.08) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const rects = [];
  const scan = (el, d) => { for (const c of el.children) {
    if (c === root) continue;
    if (!vis(c)) continue;
    const r = c.getBoundingClientRect();
    const full = r.width > W * 0.6 && r.height > H * 0.6;
    if (c.id === 'driveHud') { scan(c, d + 1); continue; }
    if (!full) rects.push({ id: c.id || c.className || c.tagName, r });
    if (d < 3) scan(c, d + 1);
  } };
  scan(hud, 0);
  for (const c of document.body.children) { if (c === hud || c.tagName === 'CANVAS' || c.tagName === 'SCRIPT' || c.tagName === 'STYLE') continue; if (!vis(c)) continue; const r = c.getBoundingClientRect(); if (!(r.width > W * 0.6 && r.height > H * 0.6)) rects.push({ id: c.id || c.tagName, r }); }
  const ov = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  const br = btn.getBoundingClientRect();
  const btnHits = rects.filter(o => ov(br, o.r)).map(o => o.id + '@' + Math.round(o.r.left) + ',' + Math.round(o.r.top));
  const menuOpen = !menu.hidden;
  const mr = menu.getBoundingClientRect();
  const menuHits = menuOpen ? rects.filter(o => ov(mr, o.r)).map(o => o.id) : [];
  const oldExit = document.getElementById('corr508Exit');
  const bigQuitVisible = [...document.querySelectorAll('button')].filter(x => /Desistir/.test(x.textContent) && x.id !== 'rm512Quit' && vis(x) && !root.contains(x)).map(x => x.id);
  const pq = document.getElementById('ponteQuit');
  return {
    W, H, rootVisible: !root.hidden && vis(root), menuOpen,
    btn: { left: Math.round(br.left), top: Math.round(br.top), w: Math.round(br.width), h: Math.round(br.height) },
    rightSide: br.left > W * 0.55, upper: br.top < H * 0.35, compact: br.height <= 42 && br.width <= 90,
    btnHits, menuHits, menuPos: menu.dataset.pos || '',
    menuText: [...menu.querySelectorAll('button')].map(x => x.textContent),
    oldExitHidden: !oldExit || oldExit.hidden || !vis(oldExit), bigQuitVisible,
    ponteQuitVisible: !!(pq && vis(pq)),
  };
});

(async () => {
  {
    const { b, page, errs } = await launch(W, H);
    const ev = (f, ...a) => page.evaluate(f, ...a);
    const VP = '[' + W + 'x' + H + '] ';
    await ev(() => { MBD.setHour(16.2); MBD.nov().get('corridas').startRace('palmeiras'); MBD.sim(20, 1 / 30); });
    await sleep(3500);
    let g = await geom(page);
    ok(g.rootVisible && !g.menuOpen, VP + 'Festival: só o botão compacto aparece, menu começa fechado ' + JSON.stringify({ rootVisible: g.rootVisible, menuOpen: g.menuOpen, btn: g.btn }));
    ok(g.rightSide && g.upper && g.compact, VP + 'Festival: botão compacto no lado direito superior ' + JSON.stringify(g.btn));
    ok(g.btnHits.length === 0, VP + 'Festival: zero sobreposição do botão com a HUD ' + JSON.stringify(g.btnHits));
    ok(g.oldExitHidden && g.bigQuitVisible.length === 0, VP + 'botão grande "✕ Desistir da corrida" removido da tela ' + JSON.stringify({ oldExitHidden: g.oldExitHidden, bigQuitVisible: g.bigQuitVisible }));
    const bar = await ev(() => { const r = document.getElementById('corr508Bar').getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width) }; });
    ok(bar.h <= 34, VP + 'barra de telemetria compacta ' + JSON.stringify(bar));
    if (SHOTS && TAG === 'solara' && W === 1280) await page.screenshot({ path: SHOTS + '/123-corrida-botao-discreto-canto.png' });

    await page.click('#rm512Btn'); await sleep(400);
    g = await geom(page);
    ok(g.menuOpen && g.menuText.length >= 2 && g.menuText.some(t => /Reiniciar corrida/.test(t)) && g.menuText.some(t => /Desistir da corrida/.test(t)),
      VP + 'clicar no botão abre o menu com Reiniciar e Desistir ' + JSON.stringify({ menuText: g.menuText, pos: g.menuPos }));
    ok(g.btnHits.length === 0 && g.menuHits.length === 0, VP + 'menu aberto sem cobrir a HUD ' + JSON.stringify({ btnHits: g.btnHits, menuHits: g.menuHits }));
    if (SHOTS && TAG === 'solara' && W === 1280) await page.screenshot({ path: SHOTS + '/124-corrida-menu-reiniciar-desistir.png' });

    await page.click('#rm512Btn'); await sleep(200);
    const closedAgain = await ev(() => document.getElementById('rm512Menu').hidden);
    await page.click('#rm512Btn'); await sleep(200);
    await ev(() => { const c = document.getElementById('c'); c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: innerWidth * 0.4, clientY: innerHeight * 0.6 })); }); await sleep(200);
    const closedOutside = await ev(() => document.getElementById('rm512Menu').hidden);
    ok(closedAgain && closedOutside, VP + 'clicar de novo ou fora fecha o menu ' + JSON.stringify({ closedAgain, closedOutside }));

    await ev(() => { const A = MBD.nov().get('corridas').active; A.cpIdx = 4; A.t = 42; MBD.sim(3, 1 / 30); });
    const before = await ev(() => { const A = MBD.nov().get('corridas').active; return { cpIdx: A.cpIdx, t: Math.round(A.t * 10) / 10 }; });
    await page.click('#rm512Btn'); await sleep(200);
    await page.click('#rm512Restart'); await sleep(500);
    const after = await ev(() => { MBD.sim(3, 1 / 30); const C = MBD.nov().get('corridas'); const A = C.active; const i = C.info(); return { active: !!A, id: A && A.race.id, cpIdx: A && A.cpIdx, t: A && Math.round(A.t * 10) / 10, menuHidden: document.getElementById('rm512Menu').hidden, btnVisible: !document.getElementById('rm512').hidden, cones: i.activeCones, blockers: i.activeBlockers }; });
    ok(before.cpIdx === 4 && after.active && after.id === 'palmeiras' && after.cpIdx < 4 && after.t < 5 && after.menuHidden && after.btnVisible && after.cones > 0,
      VP + 'Reiniciar corrida volta ao início (checkpoints, tempo) e a corrida continua ' + JSON.stringify({ before, after }));

    await page.click('#rm512Btn'); await sleep(200);
    await page.click('#rm512Quit'); await sleep(400);
    const q = await ev(() => { MBD.sim(6, 1 / 30); const i = MBD.nov().get('corridas').info(); return { active: i.active, cones: i.activeCones, arrows: i.activeArrows, blockers: i.activeBlockers, rootHidden: document.getElementById('rm512').hidden, menuHidden: document.getElementById('rm512Menu').hidden }; });
    ok(!q.active && q.cones === 0 && q.arrows === 0 && q.blockers === 0 && q.rootHidden && q.menuHidden,
      VP + 'Desistir da corrida encerra, limpa cones/flechas/bloqueios e oculta botão/menu ' + JSON.stringify(q));

    // ---------- Autódromo (G.race) ----------
    const rs = await ev(() => { const R = MBD.race ? MBD.race() : null; if (!R) return { noRace: true }; R.openMenu(); R.start('race'); MBD.sim(150, 1 / 30); return { state: R.state }; });
    await sleep(2500);
    if (!rs.noRace) {
      g = await geom(page);
      ok(g.rootVisible && !g.menuOpen && g.rightSide && g.upper && g.compact && g.btnHits.length === 0,
        VP + 'Autódromo (G.race): botão compacto no canto superior direito, fechado, sem sobreposição ' + JSON.stringify({ state: rs.state, btn: g.btn, hits: g.btnHits }));
      await page.click('#rm512Btn'); await sleep(300);
      g = await geom(page);
      ok(g.menuOpen && g.menuHits.length === 0 && g.btnHits.length === 0, VP + 'Autódromo: menu aberto com as duas opções sem cobrir a HUD ' + JSON.stringify({ menuText: g.menuText, menuHits: g.menuHits, pos: g.menuPos }));
      const t0 = await ev(() => { const R = MBD.race(); R.t = 30; R.lap = 1; return { t: R.t, lap: R.lap }; });
      await page.click('#rm512Restart'); await sleep(300);
      const rr = await ev(() => { MBD.sim(5, 1 / 30); const R = MBD.race(); return { active: R.active, state: R.state, t: Math.round(R.t * 10) / 10, lap: R.lap, menuHidden: document.getElementById('rm512Menu').hidden, btnVisible: !document.getElementById('rm512').hidden }; });
      ok(rr.active && rr.t < 8 && rr.btnVisible && rr.menuHidden, VP + 'Autódromo: Reiniciar corrida recomeça do zero ' + JSON.stringify({ t0, rr }));
      await page.click('#rm512Btn'); await sleep(300);
      await page.click('#rm512Quit'); await sleep(400);
      const rq = await ev(() => { MBD.sim(5, 1 / 30); const R = MBD.race(); return { active: R.active, state: R.state, rootHidden: document.getElementById('rm512').hidden }; });
      ok(!rq.active && rq.rootHidden, VP + 'Autódromo: Desistir da corrida sai para o mundo aberto ' + JSON.stringify(rq));
    } else ok(false, 'MBD.race indisponível');

    // ---------- Ponte do Mar (G.ponte) ----------
    const ps = await ev(() => { const P = MBD.ponte && MBD.ponte(); if (!P) return { skip: true }; try { P.start(true); } catch (e) { return { err: e.message }; } MBD.sim(10, 1 / 30); return { on: P.on }; });
    if (ps.on) {
      await sleep(1500);
      g = await geom(page);
      ok(g.rootVisible && g.btnHits.length === 0 && !g.ponteQuitVisible, VP + 'Ponte do Mar: controle compacto unificado e "🏳️ Desistir" antigo oculto ' + JSON.stringify({ btn: g.btn, hits: g.btnHits, ponteQuitVisible: g.ponteQuitVisible }));
      await page.click('#rm512Btn'); await sleep(300);
      await page.click('#rm512Quit'); await sleep(600);
      const pq = await ev(() => ({ on: MBD.ponte().on, rootHidden: document.getElementById('rm512').hidden }));
      ok(!pq.on && pq.rootHidden, VP + 'Ponte do Mar: Desistir pelo menu encerra ' + JSON.stringify(pq));
    } else console.log('ponte skip ' + JSON.stringify(ps));

    const novErrs = await ev(() => MBD.nov().errs || []);
    ok(errs.length === 0 && novErrs.length === 0, VP + 'zero erros de console/página ' + JSON.stringify({ errs, novErrs }));
    await b.close();
  }
  console.log(fails.length ? 'FAIL (' + fails.length + ')' : 'PASS');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
