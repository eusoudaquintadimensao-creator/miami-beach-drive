// t496: lojas compactas — porta, entrar, interior com gente, comprar/quiz/aluguel, sair; imagens de fora e de dentro
const puppeteer = require('puppeteer-core'); const fs = require('fs');
const PORT = process.env.PORT || 8811, KEY = process.env.KEYP || 'mbd', SHOTS = process.env.SHOTS || ''; const W = +process.argv[2] || 390, H = +process.argv[3] || 844, TAG = process.argv[4] || 'x';
const sleep = ms => new Promise(r => setTimeout(r, ms)); const fails = []; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
(async () => { const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await b.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message)); const touch = W < 900; await page.setViewport({ width: W, height: H, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 }); await page.evaluate((K) => localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })), KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 }); await page.evaluate(() => { MBD.home().data.intro = true; }); await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("lojas") && MBD.nov().get("ride")', { timeout: 180000 }); await sleep(800);
  const shot = async (n) => { if (SHOTS) { await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))); await sleep(400); fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: SHOTS + '/' + n + '.png' }); } };
  const ids = await page.evaluate(() => MBD.nov().get('lojas').shops.map(s => s.id)); ok(ids.length >= 5, 'lojas novas: ' + ids.join(','));
  // nenhuma loja em cima de prédio/rua/outra loja
  const ov = await page.evaluate(async () => { const L = MBD.nov().get('lojas'); const Wd = await import(new URL('src/world.js', location.href)); const bad = []; for (const s of L.shops) { for (const [a, c] of [[0, 0], [s.W / 2 - 1, s.D / 2 - 1], [-s.W / 2 + 1, -s.D / 2 + 1], [0, s.D / 2 + 2]]) { const [x, z] = L.w(s, a, c); if (!MBD.walkable(x, z)) bad.push(s.id + ':walk'); } } return bad; });
  ok(ov.length === 0, 'terreno das lojas ok ' + ov.join(','));
  for (const id of ids) {
    const o = await page.evaluate((id) => { const L = MBD.nov().get('lojas'), s = L.shops.find(q => q.id === id); const [x, z] = L.w(s, 3, s.D / 2 + 13); MBD.teleport(x, z, s.th + Math.PI + 0.2); MBD.sim(25, 1 / 30); const [dx, dz] = L.doorOut(s); return { built: !!s.g, dx, dz }; }, id);
    await sleep(500); await shot('loja-' + id + '-fora-' + TAG);
    const d = await page.evaluate((id) => { const L = MBD.nov().get('lojas'), s = L.shops.find(q => q.id === id); const [x, z] = L.doorOut(s); MBD.teleport(x, z, s.th + Math.PI); MBD.sim(8, 1 / 30); const card = !document.getElementById('loja496Card').hidden; const door = L.atDoor() === s; const a = L.act(); MBD.sim(10, 1 / 30); return { card, door, a, here: L.here && L.here.id, roof: s.roof.visible, npc: !!s.parts }; }, id);
    ok(o.built && d.card && d.door && d.a && d.here === id && !d.roof && d.npc, id + ': porta, entrar, teto oculto, atendentes ' + JSON.stringify(d));
    await page.evaluate(() => { const p = window.__G.player; MBD.sim(4, 1 / 30); }); await sleep(400); await shot('loja-' + id + '-dentro-' + TAG);
    const r = await page.evaluate((id) => { const L = MBD.nov().get('lojas'), V = MBD.nov().get('vida'), s = L.here; V.st.c = 80; V.st.e = 30; const e0 = V.st.e, c0 = V.st.c, own0 = L.data.own.length; const out = { types: s.items.map(i => i[2]) };
      const btns = [...document.querySelectorAll('#loja496Card button')].map(b => b.textContent); out.btns = btns.length;
      const fi = s.items.findIndex(i => i[2] === 'food'); if (fi >= 0) { document.querySelector('#loja496Card button[data-k="buy"][data-i="' + fi + '"]').click(); out.food = V.st.e > e0 && V.st.c < c0; }
      const ci = s.items.findIndex(i => i[2] === 'col'); if (ci >= 0) { L.buy(ci); out.col = L.data.own.length === own0 + 1; L.buy(ci); out.colOnce = L.data.own.length === own0 + 1; }
      const qi = s.items.findIndex(i => i[2] === 'quiz'); if (qi >= 0) { L.buy(qi); out.quizUi = !![...document.querySelectorAll('#loja496Card button')].length; for (let k = 0; k < 3; k++) { L.ui(); L.answer(L.quiz.q[L.quiz.i][2]); } out.quiz = L.quizRes === 3; L.buy(s.items.findIndex(i => i[2] === 'som')); }
      const bi = s.items.findIndex(i => i[2] === 'bike'); if (bi >= 0) { L.buy(bi); const R = MBD.nov().get('ride'); out.bike = !!R.riding && R.riding.rent; for (let i = 0; i < 60; i++) R.drive(1 / 30, 0, 1); out.bikeMoved = R.riding && Math.hypot(R.riding.x - R.riding.home[0], R.riding.z - R.riding.home[1]) > 3; }
      return out; }, id);
    const good = (r.food !== false) && (r.col !== false) && (r.colOnce !== false) && (r.quiz !== false) && (r.bike !== false) && (r.bikeMoved !== false) && r.btns >= 3;
    ok(good, id + ': algo para fazer dentro ' + JSON.stringify(r));
    if (r.bike) { await sleep(300); await shot('loja-' + id + '-aluguel-' + TAG); await page.evaluate(() => document.getElementById('ride495Btn').click()); }
    else { const ex = await page.evaluate(() => { const L = MBD.nov().get('lojas'); L.ui(); const b = document.querySelector('#loja496Card button[data-k="out"]'); b && b.click(); MBD.sim(5, 1 / 30); return !L.here; }); ok(ex, id + ': Sair'); }
  }
  ok(errs.length === 0, 'sem erros de página ' + errs.slice(0, 3).join(' | '));
  console.log(fails.length ? 'T496 FALHOU ' + fails.length : 'T496 PASSOU'); await b.close(); process.exit(fails.length ? 1 : 0); })().catch(e => { console.log('FATAL', e.message); process.exit(2); });
