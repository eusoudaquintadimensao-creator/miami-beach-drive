// t495: shopping com fliperama — entrar, chegar em cada máquina, abrir, jogar (entrada simulada), sair; recorde e teto de moedas
const puppeteer = require('puppeteer-core'); const fs = require('fs');
const PORT = process.env.PORT || 8811, KEY = process.env.KEYP || 'mbd', SHOTS = process.env.SHOTS || ''; const W = +process.argv[2] || 390, H = +process.argv[3] || 844, TAG = process.argv[4] || 'x';
const sleep = ms => new Promise(r => setTimeout(r, ms)); const fails = []; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
(async () => { const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await b.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message)); const touch = W < 900; await page.setViewport({ width: W, height: H, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 }); await page.evaluate((K) => localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })), KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 }); await page.evaluate(() => { MBD.home().data.intro = true; }); await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("arcade") && MBD.nov().get("ride")', { timeout: 180000 }); await sleep(800);
  const shot = async (n) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: SHOTS + '/' + n + '.png' }); } };
  // fachada
  const info = await page.evaluate(async () => { const M = await import(new URL('src/arcade495.js', location.href)); const A = M.ARCADE; MBD.teleport(A.x + A.hw + 30, A.z + 8, -Math.PI / 2 - 0.3); MBD.sim(40, 1 / 30); return { x: A.x, z: A.z, hw: A.hw, n: M.GAMES.length }; });
  ok(info.n >= 6, 'pelo menos 6 jogos (' + info.n + ')'); await sleep(600); await shot('mall-fora-' + TAG);
  const ent = await page.evaluate((I) => { const a = MBD.nov().get('arcade'); MBD.teleport(I.x + I.hw + 3, I.z, -Math.PI / 2); MBD.sim(10, 1 / 30); const card = !document.getElementById('arcadeCard').hidden; const r = a.act(); MBD.sim(20, 1 / 30); const p = window.__G.player; return { card, r, inside: a.inside(p.x, p.z), inner: !!a.inner, roof: a.roof.visible }; }, info);
  ok(ent.card && ent.r && ent.inside && ent.inner && !ent.roof, 'entrar no shopping (cartão, act, dentro, interior montado, teto oculto) ' + JSON.stringify(ent));
  await page.evaluate(() => { const p = window.__G.player; MBD.teleport(p.x - 4, p.z + 5.5, -Math.PI / 2 - 0.3); MBD.sim(20, 1 / 30); }); await sleep(500); await shot('mall-dentro-' + TAG);
  const games = await page.evaluate(() => [...MBD.nov().get('arcade').cabs.map(c => c.g.id)]);
  for (const id of games) {
    const r = await page.evaluate((id) => { const a = MBD.nov().get('arcade'), c = a.cabs.find(q => q.g.id === id); const dz = c.face ? -1.3 : 1.3; MBD.teleport(c.x, c.z + dz, c.face ? Math.PI : 0); MBD.sim(3, 1 / 30); const near = a.nearCab() === c; const opened = a.act(); const ov = document.getElementById('arcadeOv'); return { near, opened, ov: !!ov, paused: window.__G.paused }; }, id);
    ok(r.near && r.opened && r.ov && r.paused, id + ': máquina perto, abriu em tela cheia, mundo pausado');
    // jogar: toques reais na tela + simulação da lógica
    const box = await page.evaluate(() => { const r = document.querySelector('#arcadeOv canvas').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
    const play = async () => { for (let k = 0; k < 6; k++) { const x = box[0] + box[2] * (0.2 + 0.12 * k), y = box[1] + box[3] * (0.25 + 0.1 * (k % 4)); await page.mouse.click(x, y); await sleep(120); }
      await page.mouse.move(box[0] + box[2] / 2, box[1] + box[3] * 0.9); await page.mouse.down(); await page.mouse.move(box[0] + box[2] / 2, box[1] + box[3] * 0.4, { steps: 4 }); await page.mouse.up(); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('Space'); };
    await play(); await sleep(400); if (id === games[0] || id === 'memoria' || id === 'hoquei' || id === 'cesta') await shot('jogo-' + id + '-' + TAG);
    const st = await page.evaluate((id) => { const a = MBD.nov().get('arcade'), gm = a.game; let s0 = gm.score;
      // jogada assistida para pontuar (lógica do jogo), até o fim
      for (let i = 0; i < 2400 && !gm.over; i++) { const I = a.inp; I.tap = null; I.rel = null;
        if (id === 'memoria') { const j = gm.c.findIndex(q => !q.ok && !q.up); if (j >= 0 && gm.wait <= 0) { const k = gm.c.findIndex((q, m) => m !== j && !q.ok && q.e === gm.c[j].e); gm.pick(j); gm.pick(k); } }
        if (id === 'cores' && gm.mode === 'play') { if (gm.seq.length > 4) gm.press((gm.seq[gm.i] + 1) % 4); else gm.press(gm.seq[gm.i]); }
        if (id === 'garra' && gm.state === 'move') I.tap = [1, 1];
        if (id === 'travessia' && i % 20 === 0) I.tap = [a.W / 2, a.H * 0.3];
        if (id === 'cesta' && !gm.b.fly) I.keys.add('Space');
        a.step(1 / 30); s0 = Math.max(s0, gm.score); }
      if (!gm.over) gm.over = true; a.step(1 / 30); const res = a.lastResult; return { over: gm.over, res, ovText: document.querySelector('#arcadeOv div:last-child').textContent.slice(0, 80) }; }, id);
    ok(st.over && st.res && st.res.id === id, id + ': partida terminou ' + JSON.stringify(st.res) + ' "' + st.ovText + '"');
    if (id === 'hoquei' || id === 'frutas') await shot('fim-' + id + '-' + TAG);
    const ex = await page.evaluate(() => { document.getElementById('arcadeExit').click(); return { gone: !document.getElementById('arcadeOv'), paused: window.__G.paused, game: !!MBD.nov().get('arcade').game }; });
    ok(ex.gone && !ex.paused && !ex.game, id + ': Sair fecha e despausa');
  }

  // bicicletas e patinetes: montar, pedalar (joystick/teclas), câmera atrás, botão Descer
  for (const type of ['bike', 'scoot']) {
    const r = await page.evaluate((type) => { const R = MBD.nov().get('ride'); const b = R.list.find(q => q.type === type); if (!b) return { none: true, n: R.list.length };
      MBD.teleport(b.x + 1.2, b.z, -Math.PI / 2); MBD.sim(5, 1 / 30); const card = !document.getElementById('ride495Card').hidden; const ok1 = R.act(); const x0 = b.x, z0 = b.z;
      for (let i = 0; i < 150; i++) { R.drive(1 / 30, i > 90 ? 0.4 : 0, 1); } MBD.sim(10, 1 / 30); const p = window.__G.player; return { n: R.list.length, card, ok1, riding: !!R.riding, moved: Math.hypot(b.x - x0, b.z - z0), pOn: Math.hypot(p.x - b.x, p.z - b.z) < 0.5, btn: !document.getElementById('ride495Btn').hidden }; }, type);
    ok(!r.none && r.card && r.ok1 && r.riding && r.moved > 8 && r.pOn && r.btn, type + ': montar e andar ' + JSON.stringify(r));
    await page.keyboard.down('KeyW'); await sleep(1500); await page.keyboard.up('KeyW'); await sleep(300); await shot('anda-' + type + '-' + TAG);
    const d = await page.evaluate(() => { document.getElementById('ride495Btn').click(); const R = MBD.nov().get('ride'); return { riding: !!R.riding, btn: document.getElementById('ride495Btn').hidden }; });
    ok(!d.riding && d.btn, type + ': botão Descer');
  }
  // recorde salvo e teto diário (não dá para farmar)
  const cap = await page.evaluate(async () => { const a = MBD.nov().get('arcade'); const v = MBD.nov().get('vida'); const c0 = v.count; let tot = 0; for (let k = 0; k < 10; k++) tot += a.reward('frutas', 999); const saved = JSON.parse(localStorage.getItem('${KEY}') || '{}'); return { tot, got: a.data.got.frutas, dc: v.count - c0, best: a.data.best }; });
  ok(cap.got <= 15 && cap.tot <= 15, 'teto diário por jogo respeitado ' + JSON.stringify({ tot: cap.tot, got: cap.got, dc: cap.dc }));
  ok(Object.values(cap.best).filter(x => x > 0).length >= 4, 'recordes salvos ' + JSON.stringify(cap.best));
  const ls = await page.evaluate(async () => { const M = await import(new URL('src/arcade495.js', location.href)); const o = JSON.parse(localStorage.getItem(M.ARCADE.key) || '{}'); return !!(o.best && o.got); }); ok(ls, 'recordes no localStorage');
  // teclado: E abre e Esc fecha
  const kb = await page.evaluate(() => { const a = MBD.nov().get('arcade'), c = a.cabs[1]; MBD.teleport(c.x, c.z + 1.3, 0); MBD.sim(3, 1 / 30); return !!a.nearCab(); }); await page.keyboard.press('KeyE'); await sleep(300);
  const kb2 = await page.evaluate(() => !!document.getElementById('arcadeOv')); await page.keyboard.press('Escape'); await sleep(200); const kb3 = await page.evaluate(() => !document.getElementById('arcadeOv') && !window.__G.paused);
  ok(kb && kb2 && kb3, 'tecla E abre e Esc fecha (' + kb + ',' + kb2 + ',' + kb3 + ')');
  ok(errs.length === 0, 'sem erros de página ' + errs.slice(0, 3).join(' | '));
  console.log(fails.length ? 'T495 FALHOU ' + fails.length : 'T495 PASSOU'); await b.close(); process.exit(fails.length ? 1 : 0); })().catch(e => { console.log('FATAL', e.message); process.exit(2); });
