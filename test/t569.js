// t569 (ACDM-69): aviso de corrida compacto à esquerda.
//  Em computador 1280x720, celular em pé 390x844 e celular deitado 844x390:
//  - Passando de carro em movimento (> 2,5 m/s) pela largada: o convite aparece compacto à esquerda, não cobre botões
//    e some sozinho ~1 s depois (confere entre 1,3 s e 1,8 s após passar a andar).
//  - Parando o carro na largada: o convite compacto fica aberto à esquerda (continua depois de 2 s), não cobre botões,
//    deixa escolher nível/distância e clicar em "🏁 Aceitar corrida" (a corrida começa).
//  - A pé perto da largada: o convite compacto fica aberto à esquerda.
//  - Mantém t578: raio 10 m; E não inicia a corrida.
//  - 0 erros JS. Um único Chrome por vez.
// Uso: PORT=8971 node test/t569.js solara   |   PORT=8972 node test/t569.js neon
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const PORT = process.env.PORT || 8971;
const TAG = process.argv[2] || 'solara';
const SHOTS = process.env.SHOTS || '/workspace/acdm69/shots';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
const J = (o) => JSON.stringify(o);
const VPS = [[1280, 720], [390, 844], [844, 390]];

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await b.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); } catch (e) {} });
  const ev = (f, ...a) => page.evaluate(f, ...a);

  const boot = async (w, h) => {
    await page.setViewport({ width: w, height: h, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    await page.goto('http://127.0.0.1:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 240000 });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 400000 });
    await ev(() => { MBD.home().data.intro = true; });
    await page.click('#play');
    await page.waitForFunction('MBD.nov() && MBD.nov().get("corridas") && MBD.nov().get("corridas").built && MBD.nov().get("aviso539")', { timeout: 400000 });
    await sleep(3000);
  };
  const S = await (async () => null)();
  let RS = null;
  const getRace = async () => ev(async () => { const m = await import(new URL('src/corridas508.js', location.href)); const r = m.RACES.find(r => r.id === 'orla') || m.RACES[0]; return { id: r.id, x: r.startX, z: r.startZ, accept: m.ACCEPT_DIST || null }; });

  const st = () => ev((R) => {
    const G = MBD.nov().get('re513').G, C = MBD.nov().get('corridas'), v = G.player.vehicle;
    const card = document.getElementById('corr508Card'); const cr = card.getBoundingClientRect();
    const vis = !!card && !card.hidden && getComputedStyle(card).display !== 'none' && getComputedStyle(card).visibility !== 'hidden' && cr.width > 2 && cr.height > 2;
    const q = { l: cr.left, t: cr.top, r: cr.right, b: cr.bottom };
    const over = [];
    if (vis) for (const e of document.querySelectorAll('button, a, [role=button], .t575chip, #mapw, #topR, #spd, #stick, #nitroW, #drvCruise, #radio')) {
      if (card.contains(e) || e.contains(card)) continue;
      const r = e.getBoundingClientRect(); if (r.width < 3 || r.height < 3) continue;
      const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) continue;
      if (q.l < r.right && q.r > r.left && q.t < r.bottom && q.b > r.top) over.push((e.id || e.className || e.tagName) + '@' + [r.left, r.top, r.width, r.height].map(Math.round));
    }
    const start = document.getElementById('corr508Start');
    return { veh: !!v, spd: v ? +v.speed.toFixed(2) : +Math.hypot(G.player.vx || 0, G.player.vz || 0).toFixed(2), race: !!C.active, near: C.nearPortal ? C.nearPortal.id : null,
      d: +Math.hypot(G.player.x - R.x, G.player.z - R.z).toFixed(1), vis, compact: card.classList.contains('t569c'),
      r: [cr.left, cr.top, cr.width, cr.height].map(Math.round), cx: +((cr.left + cr.right) / 2 / innerWidth).toFixed(2), over,
      startLbl: start ? start.textContent.trim() : '', W: innerWidth };
  }, RS);
  const stopRace = () => ev(() => { const C = MBD.nov().get('corridas'); if (C.active) C.stopRace('cancel'); });
  const enterCarNear = async () => {
    await stopRace();
    await ev((R) => { if (MBD.state.inVehicle) MBD.leaveCar(true); MBD.neutral(false); MBD.teleport(R.x, R.z + 6, 0); MBD.sim(40, 1 / 30); MBD.callCar(); MBD.sim(220, 1 / 30); }, RS);
    await page.keyboard.press('KeyE');
    await sleep(1500);
    await ev(() => MBD.neutral(true));
    await sleep(800);
    await ev((R) => { MBD.teleport(R.x, R.z + 2, 0); }, RS);
    await sleep(700);
    for (let i = 0; i < 20; i++) { const c = await st(); if (c.vis && c.near) break; await sleep(250); }
  };

  for (const [w, h] of VPS) {
    const VP = w + 'x' + h, L = TAG + ' ' + VP;
    await boot(w, h);
    RS = await getRace();
    const compactMax = w <= 520 ? 200 : 250;

    // ---------- parado na largada ----------
    await enterCarNear();
    let s = await st();
    ok(s.veh && s.spd <= 2.5 && s.vis && s.compact, L + ' parado na largada: convite compacto aparece ' + J(s));
    ok(s.vis && s.r[0] <= 0.2 * w + 60 && s.cx < 0.5 && s.r[2] <= compactMax, L + ' parado: convite fica à esquerda e é compacto (largura ' + s.r[2] + ' <= ' + compactMax + ') ' + J(s.r));
    ok(s.vis && s.over.length === 0, L + ' parado: convite não cobre nenhum botão ' + J(s.over));
    await page.screenshot({ path: SHOTS + '/' + TAG + '-' + VP + '-parado.png' });
    await sleep(2300);
    s = await st();
    ok(s.spd <= 2.5 && s.vis && s.over.length === 0, L + ' parado: convite continua aberto depois de 2 s, sem cobrir botões ' + J(s));
    // escolher nível / distância
    await page.tap('#corr508Diff-facil').catch(() => page.click('#corr508Diff-facil'));
    await sleep(200);
    await page.tap('#corr508Tier-media').catch(() => page.click('#corr508Tier-media'));
    await sleep(300);
    const sel = await ev(() => { const f = document.getElementById('corr508Diff-facil'), t = document.getElementById('corr508Tier-media'); const on = (e) => e && (/255, 183, 3|rgb\(255, 183, 3\)/.test(getComputedStyle(e).backgroundColor) || e.getAttribute('aria-pressed') === 'true' || e.classList.contains('on')); return { f: f && getComputedStyle(f).backgroundColor, t: t && getComputedStyle(t).backgroundColor, fon: on(f), ton: on(t), lbl: (document.getElementById('corr508Start') || {}).textContent }; });
    ok(/Aceitar corrida/.test(sel.lbl || ''), L + ' parado: botão "🏁 Aceitar corrida" disponível ' + J(sel));
    await page.screenshot({ path: SHOTS + '/' + TAG + '-' + VP + '-escolha.png' });

    // ---------- passando em movimento ----------
    await ev((R) => { MBD.teleport(R.x, R.z + 2, 0); MBD.neutral(false); }, RS);
    let tMove = null, seenMoving = false, shotPass = false;
    const t0 = Date.now();
    while (Date.now() - t0 < 14000) {
      s = await st();
      if (s.spd > 2.5 && tMove === null) tMove = Date.now();
      if (tMove && s.vis) { seenMoving = true; if (s.over.length) ok(false, L + ' passando: convite cobriu botão ' + J(s)); if (s.r[0] > 0.2 * w + 60 || s.cx >= 0.5 || s.r[2] > compactMax) ok(false, L + ' passando: convite não está compacto à esquerda ' + J(s)); if (!shotPass) { shotPass = true; await page.screenshot({ path: SHOTS + '/' + TAG + '-' + VP + '-passando.png' }); } }
      if (tMove && Date.now() - tMove > 1250) break;
      await sleep(60);
    }
    ok(tMove !== null && seenMoving, L + ' passando em movimento: convite compacto aparece à esquerda ' + J({ tMove: !!tMove, seenMoving, s }));
    while (tMove && Date.now() - tMove < 1350) await sleep(30);
    const a = await st();
    await sleep(450);
    const c = await st();
    ok(a.spd > 2.5 && !a.vis && c.spd > 2.5 && !c.vis, L + ' passando em movimento: convite some sozinho (~1 s) — conferido em ~1,35 s e ~1,8 s ' + J({ a, c }));
    await page.screenshot({ path: SHOTS + '/' + TAG + '-' + VP + '-depois.png' });

    // ---------- parar de novo e aceitar ----------
    await ev(() => MBD.neutral(true));
    await sleep(2500);
    await ev((R) => { MBD.teleport(R.x, R.z + 3, 0); }, RS);
    await sleep(900);
    await sleep(2000);
    s = await st();
    ok(s.veh && s.spd <= 2.5 && s.vis && s.compact && s.over.length === 0, L + ' parou de novo na largada: convite compacto volta e fica aberto à esquerda ' + J(s));
    await page.keyboard.press('KeyE');
    await sleep(500);
    s = await st();
    ok(!s.race, L + ' apertar E perto da largada não inicia a corrida (t578) ' + J(s));
    if (!s.veh) { await enterCarNear(); await sleep(2200); }
    await page.tap('#corr508Start').catch(() => page.click('#corr508Start'));
    await sleep(800);
    s = await st();
    ok(s.race, L + ' clicar em "🏁 Aceitar corrida" inicia a corrida ' + J(s));
    await stopRace();

    // ---------- a pé ----------
    await ev((R) => { MBD.neutral(false); if (MBD.state.inVehicle) MBD.leaveCar(true); MBD.teleport(R.x + 2, R.z + 2, 0); }, RS);
    await sleep(2600);
    s = await st();
    ok(!s.veh && s.vis && s.compact && s.cx < 0.5 && s.over.length === 0, L + ' a pé perto da largada: convite compacto fica aberto à esquerda sem cobrir botões ' + J(s));
  }

  const acc = await ev(async () => { const src = await (await fetch(new URL('src/corridas508.js', location.href))).text(); const m = src.match(/const ACCEPT_DIST = (\d+)/); return m ? +m[1] : null; });
  ok(acc === 10, TAG + ' raio do convite continua 10 m (t578) ' + acc);
  ok(errs.length === 0, TAG + ' 0 erros JS ' + J(errs));
  console.log((fails.length ? 'FAIL' : 'PASS') + ' t569 ' + TAG + ' (' + fails.length + ' falhas)');
  await b.close();
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.log('FAIL t569', e && e.stack || e); process.exit(1); });
