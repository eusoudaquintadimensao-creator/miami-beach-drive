// t562: (a) com energia/comida zerada o avatar NÃO fica lento: andar mantém a velocidade normal e o modo Correr continua
// ativando e correndo na velocidade cheia (G.tired continua false); (b) o modo Correr ficou mais rápido que os 7,8 antigos (~9,4);
// (c) sem erros de console/página e sem sobreposição de interface. Também confere escadas/degraus correndo a 9,4.
// uso: PORT=8971 node test/t562.js [W H tag]
const puppeteer = require('puppeteer-core');
const path = require('path');
const PORT = process.env.PORT || 8971, KEY = process.env.KEYP || 'mbd', SHOTS = process.env.SHOTS || '';
const argW = +process.argv[2] || 0, argH = +process.argv[3] || 0, TAG = process.argv[4] || 'solara';
const VPS = argW && argH ? [[argW, argH]] : [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

async function launch(w, h) {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await b.newPage(); const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource|suno\.com|aguia-solar-som|ERR_/.test(m.text())) errs.push(m.text()); });
  const touch = w < 900;
  await page.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 });
  await page.evaluate((K) => { localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.removeItem('mbd-moedas-v1'); }, KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { MBD.home().data.intro = true; });
  await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("vida") && MBD.nov().get("prancha517")', { timeout: 240000 });
  await sleep(1500);
  return { b, page, errs };
}

// mede a velocidade a pé: teleporta, segura W (e Shift se correr) e avança a simulação
async function measure(page, { run, shift, e, tired }) {
  await page.evaluate(({ run, e, tired }) => {
    const G = window.__G, V = MBD.nov().get('vida'), P = MBD.nov().get('prancha517');
    if (MBD.state.inVehicle) MBD.leaveCar(true);
    P.setSprint(!!run && !false);
    if (tired !== undefined) G.tired = tired;
    V.st.e = e; V.st.sat = 0; V.st.fed = 0;
    MBD.teleport(60, -40, 0); MBD.sim(6, 1 / 30);
    if (tired !== undefined) G.tired = tired;
    V.st.e = e;
  }, { run: run && !shift, e, tired });
  if (shift) await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('KeyW');
  const r = await page.evaluate(() => {
    const G = window.__G, V = MBD.nov().get('vida'), p = G.player;
    const x0 = p.x, z0 = p.z; let maxSp = 0, tiredSeen = false, eMin = V.st.e;
    for (let i = 0; i < 45; i++) { MBD.sim(1, 1 / 30); maxSp = Math.max(maxSp, Math.hypot(p.vx || 0, p.vz || 0)); if (G.tired) tiredSeen = true; eMin = Math.min(eMin, V.st.e); }
    const dist = Math.hypot(p.x - x0, p.z - z0);
    return { speed: +Math.hypot(p.vx || 0, p.vz || 0).toFixed(2), maxSp: +maxSp.toFixed(2), dist: +dist.toFixed(1), tiredSeen, tired: !!G.tired, e: +V.st.e.toFixed(1), eMin: +eMin.toFixed(1), sprintOn: !!G.sprintOn, y: +p.y.toFixed(2), grounded: p.grounded };
  });
  await page.keyboard.up('KeyW');
  if (shift) await page.keyboard.up('ShiftLeft');
  await page.evaluate(() => { MBD.nov().get('prancha517').setSprint(false); MBD.sim(10, 1 / 30); });
  return r;
}

function uiCheck() {
  const vis = (e) => { if (!e || e.hidden) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.08) return false; const r = e.getBoundingClientRect(); return r.width > 3 && r.height > 3; };
  const ids = ['p517Sprint', 'p517Board', 'vida489Hud', 'stick', 'btns', 'topBar', 'topR', 'mapw', 'bPause', 'sair543'];
  // t562: contêineres como #vida489Hud ocupam a largura toda mas são transparentes — mede só os filhos visíveis (o que aparece na tela)
  const rectsOf = (e) => { const kids = [...e.children].filter(vis); return kids.length ? kids.map(k => k.getBoundingClientRect()) : [e.getBoundingClientRect()]; };
  const els = ids.map(id => [id, document.getElementById(id)]).filter(([, e]) => vis(e)).map(([id, e]) => [id, e, rectsOf(e)]);
  const hits = [], out = [];
  for (const [id, , rs] of els) for (const r of rs) { if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push(id); }
  for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
    const [a, ea, ras] = els[i], [b, eb, rbs] = els[j]; if (ea.contains(eb) || eb.contains(ea)) continue;
    let hit = false;
    for (const ra of ras) for (const rb of rbs) if (ra.left < rb.right - 2 && ra.right > rb.left + 2 && ra.top < rb.bottom - 2 && ra.bottom > rb.top + 2) hit = true;
    if (hit) hits.push(a + '/' + b);
  }
  return { visible: els.map(x => x[0]), outOfScreen: out, hits };
}

(async () => {
  for (const [W, H] of VPS) {
    const VP = '[' + TAG + ' ' + W + 'x' + H + '] ';
    const { b, page, errs } = await launch(W, H);
    try {
      const title = await page.title();
      await page.evaluate(() => { if (MBD.setHour) MBD.setHour(11.4); });
      const walkFull = await measure(page, { run: false, e: 100 });
      const walkZero = await measure(page, { run: false, e: 0 });
      const runFull = await measure(page, { run: true, e: 100 });
      const runZero = await measure(page, { run: true, e: 0 });
      const runZeroShift = await measure(page, { run: true, shift: true, e: 0 });
      const runTired = await measure(page, { run: true, e: 0, tired: true }); // estado "cansado" antigo forçado
      console.log(VP + JSON.stringify({ title, walkFull, walkZero, runFull, runZero, runZeroShift, runTired }));

      ok(walkFull.speed > 3.6 && walkFull.speed < 4.7, VP + 'andar com energia cheia ~4,2 m/s ' + walkFull.speed);
      ok(Math.abs(walkZero.speed - walkFull.speed) < 0.25 && !walkZero.tiredSeen, VP + '(a) energia 0: andar NÃO fica mais lento ' + JSON.stringify({ cheia: walkFull.speed, zero: walkZero.speed }));
      ok(runFull.speed > 8.9 && runFull.speed < 9.9 && runFull.speed > 7.8 * 1.12, VP + '(b) Correr (botão) mais rápido que os 7,8 antigos: ' + runFull.speed + ' m/s (antes 7,8; alvo ~9,4)');
      ok(runFull.speed > walkFull.speed * 1.9, VP + 'Correr > 1,9x andar ' + JSON.stringify({ walk: walkFull.speed, run: runFull.speed }));
      ok(runZero.sprintOn && Math.abs(runZero.speed - runFull.speed) < 0.3 && !runZero.tiredSeen && !runZero.tired, VP + '(a) energia 0: Correr (botão) ativa e corre na velocidade cheia ' + JSON.stringify({ cheia: runFull.speed, zero: runZero.speed, tired: runZero.tiredSeen }));
      ok(Math.abs(runZeroShift.speed - runFull.speed) < 0.3 && !runZeroShift.tiredSeen, VP + '(a) energia 0: Correr com Shift corre na velocidade cheia ' + runZeroShift.speed);
      ok(Math.abs(runTired.speed - runFull.speed) < 0.3 && !runTired.tired, VP + '(a) G.tired antigo forçado é limpo e não bloqueia a corrida ' + JSON.stringify({ speed: runTired.speed, tired: runTired.tired }));

      // comer continua recarregando a barra (efeito positivo mantido)
      const eat = await page.evaluate(() => { const V = MBD.nov().get('vida'); V.st.e = 0; V.eat(30); MBD.sim(0.3, 1 / 20); return { e: Math.round(V.st.e), tired: !!window.__G.tired }; });
      ok(eat.e === 100 && !eat.tired, VP + 'comer continua recarregando a energia ' + JSON.stringify(eat));

      // escadas/degraus correndo a 9,4: corre da areia/calçada para o píer da praia (degrau de ~0,74 m) com energia 0, sem travar nem atravessar
      const pier = await page.evaluate(() => {
        const G = window.__G, p = G.player, P = MBD.nov().get('prancha517'), V = MBD.nov().get('vida');
        if (MBD.state.inVehicle) MBD.leaveCar(true);
        P.setSprint(true); V.st.e = 0; V.st.sat = 0; V.st.fed = 0;
        MBD.teleport(312, -299, Math.PI / 2); MBD.sim(3, 1 / 30); V.st.e = 0;
        return null;
      });
      await page.keyboard.down('KeyW');
      const pierRun = await page.evaluate(() => {
        const G = window.__G, p = G.player; const ys = []; let maxSp = 0, air = 0, tiredSeen = false;
        for (let i = 0; i < 120; i++) { MBD.sim(1, 1 / 30); ys.push(+p.y.toFixed(2)); maxSp = Math.max(maxSp, Math.hypot(p.vx || 0, p.vz || 0)); if (!p.grounded) air++; if (G.tired) tiredSeen = true; if (p.x > 334) break; }
        return { x: +p.x.toFixed(1), z: +p.z.toFixed(1), y: +p.y.toFixed(2), yMin: Math.min(...ys), yMax: Math.max(...ys), maxSp: +maxSp.toFixed(2), air, tiredSeen, grounded: p.grounded };
      });
      await page.keyboard.up('KeyW');
      await page.evaluate(() => { MBD.nov().get('prancha517').setSprint(false); MBD.sim(6, 1 / 30); });
      console.log(VP + 'píer correndo: ' + JSON.stringify(pierRun));
      ok(pierRun.x > 326 && pierRun.y > 0.8 && pierRun.y < 1.05 && pierRun.grounded && pierRun.yMin > -0.5 && !pierRun.tiredSeen,
        VP + 'degrau do píer (~0,74 m) subido correndo a ~9,4 com energia 0, sem travar/atravessar ' + JSON.stringify(pierRun));

      await page.evaluate(() => { const V = MBD.nov().get('vida'); V.st.e = 0; MBD.nov().get('prancha517').setSprint(true); MBD.sim(3, 1 / 30); });
      const ui = await page.evaluate(uiCheck);
      ok(ui.outOfScreen.length === 0 && ui.hits.length === 0, VP + '(c) interface dentro da tela e sem sobreposição ' + JSON.stringify(ui));
      if (SHOTS) { await page.screenshot({ path: path.join(SHOTS, 't562-' + TAG + '-' + W + 'x' + H + '.png') }); }
      const hubErrs = await page.evaluate(() => (MBD.nov().errs || []).slice());
      ok(errs.length === 0 && hubErrs.length === 0, VP + '(c) errs: ' + JSON.stringify(errs.concat(hubErrs)));
    } catch (e) { ok(false, VP + 'exceção ' + e.message); }
    await b.close();
  }
  console.log(fails.length ? 'RESULTADO: FAIL (' + fails.length + ')' : 'RESULTADO: PASS');
  process.exit(fails.length ? 1 : 0);
})();
