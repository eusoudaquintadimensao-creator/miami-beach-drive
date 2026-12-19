// t516: saída da corrida + "🚪 Sair do circuito" no Circuito Solara Bay / Autódromo
// + auditoria geométrica 100% das colunas da ponte do trem (malhas 3D + BOXES) contra a faixa.
// uso: PORT=8816 node test/t516.js [W H tag]   (SHOTS=/workspace/t495/email salva 131 e 132)
const puppeteer = require('puppeteer-core');
const fs = require('fs'), path = require('path');
const PORT = process.env.PORT || 8816, KEY = process.env.KEYP || 'mbd', SHOTS = process.env.SHOTS || '';
const argW = +process.argv[2] || 0, argH = +process.argv[3] || 0, TAG = process.argv[4] || 'solara';
const VPS = argW && argH ? [[argW, argH]] : [[1280, 720], [390, 844], [844, 390]];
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
  await page.waitForFunction('MBD.nov() && MBD.nov().get("racemenu512")', { timeout: 240000 });
  await sleep(2500);
  return { b, page, errs };
}

const geom = (page) => page.evaluate(() => {
  const W = innerWidth, H = innerHeight;
  const root = document.getElementById('rm512'), btn = document.getElementById('rm512Btn'), menu = document.getElementById('rm512Menu');
  const exitBtn = document.getElementById('rm512Exit'), quitBtn = document.getElementById('rm512Quit');
  const hud = document.getElementById('hud');
  const vis = (e) => { if (!e) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.08) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const rects = [];
  const scan = (el, d) => { for (const c of el.children) {
    if (c === root || !vis(c)) continue;
    const r = c.getBoundingClientRect();
    if (c.id === 'driveHud') { scan(c, d + 1); continue; }
    if (['toast', 'big', 'note', 'prompt', 'say', 'talk', 'radioSub', 'bfPop', 'turnCue'].includes(c.id)) continue;
    const full = r.width > W * 0.6 && r.height > H * 0.6;
    if (!full) rects.push({ id: c.id || c.className || c.tagName, r });
    if (d < 3) scan(c, d + 1);
  } };
  if (hud) scan(hud, 0);
  for (const c of document.body.children) { if (c === hud || c.tagName === 'CANVAS' || c.tagName === 'SCRIPT' || c.tagName === 'STYLE') continue; if (!vis(c)) continue; const r = c.getBoundingClientRect(); if (!(r.width > W * 0.6 && r.height > H * 0.6)) rects.push({ id: c.id || c.tagName, r }); }
  const ov = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  const br = vis(btn) ? btn.getBoundingClientRect() : null;
  const mr = vis(menu) ? menu.getBoundingClientRect() : null;
  return {
    rootVisible: vis(root),
    menuOpen: vis(menu),
    exitVisible: vis(exitBtn),
    quitVisible: vis(quitBtn),
    exitText: exitBtn ? exitBtn.textContent : '',
    btnHits: br ? rects.filter(o => ov(br, o.r)).map(o => o.id) : [],
    menuHits: mr ? rects.filter(o => ov(mr, o.r)).map(o => o.id) : [],
  };
});

(async () => {
  for (const [W, H] of VPS) {
    const VP = '[' + TAG + ' ' + W + 'x' + H + '] ';
    const { b, page, errs } = await launch(W, H);
    const ev = (fn, ...a) => page.evaluate(fn, ...a);

    // 1. Auditoria geométrica 100% das colunas da ponte do trem (malhas 3D + BOXES) contra a faixa do Circuito Solara Bay e Autódromo
    const audit = await ev(async () => {
      const serp = MBD.serp(), track = MBD.track();
      const pano = MBD.nov().get('panoramico');
      const metro = MBD.nov().get('metro');
      const pillars = [];
      for (const [src, list] of [['panoramico', pano && pano.cols], ['metro', metro && metro.cols]]) {
        for (const c of (list || [])) {
          const ls = serp.locate(c.x, c.z);
          if (ls && Math.abs(ls.lat) < 13.7) pillars.push({ src, track: 'serp', x: +c.x.toFixed(1), z: +c.z.toFixed(1), lat: +ls.lat.toFixed(2) });
          const lt = track.locate(c.x, c.z);
          if (lt && Math.abs(lt.lat) < 13.0) pillars.push({ src, track: 'autodromo', x: +c.x.toFixed(1), z: +c.z.toFixed(1), lat: +lt.lat.toFixed(2) });
        }
      }
      // Verifica também caixas de colisão (BOXES) de pilares altos (h > 10, largura <= 3.5) dentro da faixa
      const boxes = [];
      const Wmod = await import('/src/world.js');
      const B = Wmod.BOXES || [];
      for (const bx of B) {
        if (bx.boatOnly || bx.h < 10) continue;
        const w = bx.x1 - bx.x0, d = bx.z1 - bx.z0;
        if (w > 3.5 || d > 3.5) continue;
        const cx = (bx.x0 + bx.x1) / 2, cz = (bx.z0 + bx.z1) / 2;
        const ls = serp.locate(cx, cz);
        if (ls && Math.abs(ls.lat) < 13.7) boxes.push({ track: 'serp', x: +cx.toFixed(1), z: +cz.toFixed(1), lat: +ls.lat.toFixed(2) });
        const lt = track.locate(cx, cz);
        if (lt && Math.abs(lt.lat) < 13.0) boxes.push({ track: 'autodromo', x: +cx.toFixed(1), z: +cz.toFixed(1), lat: +lt.lat.toFixed(2) });
      }
      return {
        panoTotal: pano && pano.cols ? pano.cols.length : 0,
        metroTotal: metro && metro.cols ? metro.cols.length : 0,
        pillarsOnTrack: pillars.length,
        pillarBoxesOnTrack: boxes.length,
        pillars,
        boxes
      };
    });
    ok(audit.pillarsOnTrack === 0 && audit.pillarBoxesOnTrack === 0,
      VP + 'Zero colunas da ponte do trem (3D + BOXES) dentro da faixa do Circuito/Autódromo ' + JSON.stringify(audit));

    // Print 132: vista da pista do Circuito Solara Bay passando sob a ponte do trem (faixa 100% livre)
    if (SHOTS && W === 1280 && H === 720 && TAG === 'solara') {
      await ev(() => {
        const serp = MBD.serp();
        const v = MBD.vehicles().find(c => !c.npc && !c.spec.boat && !c.spec.air);
        const p = serp.at(722, 0); // trecho sob o viaduto em z=830 entre (-758,830) e (-686,830)
        if (v) { v.place(p.x, p.z, p.h); v.vx = v.vz = v.vf = 0; v.sync(0); MBD.enterCar(v); }
        MBD.sim(6, 1 / 30);
        // garante hora de dia claro para visualização nítida das colunas fora do asfalto
        if (MBD.setHour) MBD.setHour(11.2);
        MBD.sim(4, 1 / 30);
      });
      await sleep(600);
      fs.mkdirSync(SHOTS, { recursive: true });
      await page.screenshot({ path: path.join(SHOTS, '132-circuito-ponte-trem-faixa-livre.png') });
    }

    // 2. Circuito Solara Bay (G.serp): entrar de carro -> menu #rm512 -> Sair do circuito + Desistir da corrida
    const serpEnter = await ev(() => {
      const serp = MBD.serp();
      const v = MBD.vehicles().find(c => !c.npc && !c.spec.boat && !c.spec.air);
      const p = serp.at(24, 0);
      v.place(p.x, p.z, p.h); v.vx = v.vz = v.vf = 0; v.sync(0);
      MBD.enterCar(v);
      MBD.sim(10, 1 / 30);
      return { on: serp.on, inside: serp.inside() };
    });
    await sleep(400);
    let g = await geom(page);
    ok(serpEnter.on && g.rootVisible && !g.menuOpen && g.btnHits.length === 0,
      VP + 'Circuito Solara Bay ativo: botão #rm512 visível sem sobreposição ' + JSON.stringify({ serpEnter, g }));

    await page.click('#rm512Btn'); await sleep(300);
    g = await geom(page);
    ok(g.menuOpen && g.exitVisible && g.exitText.includes('Sair do circuito') && g.btnHits.length === 0 && g.menuHits.length === 0,
      VP + 'Circuito Solara Bay: menu aberto com "🚪 Sair do circuito" sem sobreposição ' + JSON.stringify(g));

    // Print 131: menu discreto aberto no Circuito Solara Bay mostrando "🚪 Sair do circuito"
    if (SHOTS && W === 1280 && H === 720 && TAG === 'solara') {
      await page.screenshot({ path: path.join(SHOTS, '131-circuito-sair-menu.png') });
    }

    // Testar "✕ Desistir da corrida" no Circuito Solara Bay: encerra sessão mas mantém #rm512 com "🚪 Sair do circuito" enquanto estiver dentro do circuito
    await page.click('#rm512Quit'); await sleep(300);
    const afterQuit = await ev(() => {
      MBD.sim(12, 1 / 30);
      const serp = MBD.serp();
      return { on: serp.on, inside: serp.inside(), rootHidden: document.getElementById('rm512').hidden };
    });
    ok(!afterQuit.on && afterQuit.inside && !afterQuit.rootHidden,
      VP + 'Circuito Solara Bay: Desistir encerra a sessão e mantém #rm512 disponível para Sair do circuito ' + JSON.stringify(afterQuit));

    await page.click('#rm512Btn'); await sleep(250);
    g = await geom(page);
    ok(g.menuOpen && g.exitVisible && !g.quitVisible && g.menuHits.length === 0,
      VP + 'Circuito Solara Bay (após desistir): menu mostra "🚪 Sair do circuito" sem sobreposição ' + JSON.stringify(g));

    // Clicar em "🚪 Sair do circuito" -> sai para via firme na cidade e consegue dirigir normalmente
    await page.click('#rm512Exit'); await sleep(300);
    const afterExit = await ev(() => {
      MBD.sim(6, 1 / 30);
      const serp = MBD.serp();
      const x0 = MBD.state.x, z0 = MBD.state.z;
      const v = MBD.vehicles().find(c => !c.npc && Math.hypot(c.x - x0, c.z - z0) < 3);
      if (v) { v.vf = 14; v.vx = Math.sin(v.h) * 14; v.vz = Math.cos(v.h) * 14; }
      MBD.sim(18, 1 / 30);
      const x1 = MBD.state.x, z1 = MBD.state.z;
      return {
        on: serp.on,
        inside: serp.inside(),
        rootHidden: document.getElementById('rm512').hidden,
        x0: +x0.toFixed(1), z0: +z0.toFixed(1),
        moved: +Math.hypot(x1 - x0, z1 - z0).toFixed(1),
        hasCar: !!v
      };
    });
    ok(!afterExit.on && !afterExit.inside && afterExit.rootHidden && afterExit.hasCar && afterExit.moved > 3,
      VP + 'Circuito Solara Bay: Sair do circuito leva para via firme fora do circuito e dirige normalmente ' + JSON.stringify(afterExit));

    // 3. Autódromo (G.race): iniciar corrida -> abrir #rm512 -> confirmar "🚪 Sair do circuito" -> sair para fora de TRACK_ZONE
    await ev(() => {
      const R = MBD.race();
      R.openMenu(); R.start('race');
      MBD.sim(120, 1 / 30);
    });
    await sleep(400);
    await page.click('#rm512Btn'); await sleep(250);
    g = await geom(page);
    ok(g.menuOpen && g.exitVisible && g.quitVisible && g.btnHits.length === 0 && g.menuHits.length === 0,
      VP + 'Autódromo: menu aberto com "🚪 Sair do circuito" e "✕ Desistir da corrida" sem sobreposição ' + JSON.stringify(g));

    await page.click('#rm512Exit'); await sleep(300);
    const afterRaceExit = await ev(() => {
      MBD.sim(8, 1 / 30);
      const R = MBD.race();
      return { active: R.active, state: R.state, inside: R.inside(), rootHidden: document.getElementById('rm512').hidden };
    });
    ok(!afterRaceExit.active && !afterRaceExit.inside && afterRaceExit.rootHidden,
      VP + 'Autódromo: Sair do circuito encerra corrida, tira de TRACK_ZONE e oculta #rm512 ' + JSON.stringify(afterRaceExit));

    // 4. Autódromo em modo livre (dentro de TRACK_ZONE sem corrida ativa): #rm512 oferece "🚪 Sair do circuito"
    await ev(() => {
      const v = MBD.vehicles().find(c => !c.npc && !c.spec.boat && !c.spec.air);
      v.place(-860, -560, 0); v.vx = v.vz = v.vf = 0; v.sync(0);
      MBD.enterCar(v);
      MBD.sim(8, 1 / 30);
    });
    await sleep(300);
    await page.click('#rm512Btn'); await sleep(250);
    g = await geom(page);
    ok(g.menuOpen && g.exitVisible && g.menuHits.length === 0,
      VP + 'Autódromo (livre dentro de TRACK_ZONE): #rm512 oferece "🚪 Sair do circuito" ' + JSON.stringify(g));
    await page.click('#rm512Exit'); await sleep(300);
    const freeExit = await ev(() => { MBD.sim(6, 1 / 30); const R = MBD.race(); return { inside: R.inside(), rootHidden: document.getElementById('rm512').hidden }; });
    ok(!freeExit.inside && freeExit.rootHidden, VP + 'Autódromo (livre): Sair do circuito leva para fora ' + JSON.stringify(freeExit));

    const novErrs = await ev(() => (MBD.nov && MBD.nov().errs) || []);
    ok(errs.length === 0 && novErrs.length === 0, VP + 'zero erros de console/página ' + JSON.stringify({ errs, novErrs }));
    await b.close();
  }
  console.log(fails.length ? 'FAIL (' + fails.length + ')' : 'PASS');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
