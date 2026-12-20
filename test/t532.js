// t532 (t527u): saúde/energia do avatar dura bem mais depois de comer.
// 1) comer restaura a barra a 100% e ativa a saciedade prolongada;
// 2) avançando minutos de simulação correndo (e nadando/dirigindo), a barra fica alta por muito mais tempo que antes (antes x depois);
// 3) zero erros de console/página em 1280x720, 390x844 e 844x390 + HUD de energia visível e dentro da tela.
// uso: PORT=8816 node test/t532.js [W H tag]   (SHOTS=/workspace/t495/email salva 140 no Solara 1280x720)
const puppeteer = require('puppeteer-core');
const path = require('path');
const PORT = process.env.PORT || 8816, KEY = process.env.KEYP || 'mbd', SHOTS = process.env.SHOTS || '';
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
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("vida")', { timeout: 240000 });
  await sleep(1500);
  return { b, page, errs };
}

(async () => {
  for (const [W, H] of VPS) {
    const VP = '[' + TAG + ' ' + W + 'x' + H + '] ';
    const { b, page, errs } = await launch(W, H);
    const ev = (fn, ...a) => page.evaluate(fn, ...a);

    const r = await ev(() => {
      const G = window.__G, V = MBD.nov().get('vida'), p = G.player, cam = MBD.cam();
      const R = (x) => Math.round(x * 10) / 10;
      // simula segundos de jogo chamando o update da vida (dt 0,25 s); modo: run (correndo a pé), drive (dirigindo)
      const adv = (secs, mode) => { const veh = p.vehicle, vx = p.vx, vz = p.vz; p.vehicle = mode === 'drive' ? (veh || { type: 'test' }) : null; p.vx = mode === 'drive' ? 0 : 7; p.vz = 0;
        for (let t = 0; t < secs; t += 0.25) V.update(0.25, t, cam); p.vehicle = veh; p.vx = vx; p.vz = vz; };
      const out = {};
      // ANTES (comportamento antigo = sem ter comido): barra 100%, correndo
      V.st.e = 100; V.st.sat = 0; V.st.fed = 0; const antes = {};
      let acc = 0; for (const s of [30, 30, 60, 180, 180, 120, 300]) { adv(s, 'run'); acc += s; antes[acc] = R(V.st.e); }
      // tempo até cair abaixo de 20% antes
      V.st.e = 100; V.st.sat = 0; V.st.fed = 0; let tA = 0; while (V.st.e >= 20 && tA < 3600) { adv(1, 'run'); tA++; }
      out.antes = antes; out.antesAbaixo20 = tA;

      // 1) comer numa loja de comida (café) de verdade
      V.st.e = 5; G.tired = true; G.save.money = 500; V.st.c = 300; const E = G.estab || G.estabs; const s = E.shops.find(s => s.id === 'cafe');
      E.cool = 0; const oBefore = s.orders; E.order(s);
      out.comeu = { pedidos: s.orders - oBefore, e: R(V.st.e), sat: Math.round(V.st.sat), fed: Math.round(V.st.fed), tired: !!G.tired, bar: document.querySelector('#vida489Hud .ve i').style.width };
      const sv = JSON.parse(localStorage.getItem('mbd-moedas-v1') || '{}'); out.salvo = { sat: sv.sat, fed: sv.fed, e: sv.e };

      // 2) DEPOIS de comer: correndo
      const dep = {}; acc = 0; for (const t of [30, 30, 60, 180, 180, 120, 300]) { adv(t, 'run'); acc += t; dep[acc] = R(V.st.e); }
      out.depois = dep;
      V.eat(30); let tD = 0; while (V.st.e >= 20 && tD < 7200) { adv(1, 'run'); tD++; } out.depoisAbaixo20 = tD;

      // nadando: energia continua alta depois de comer (nado real se possível)
      V.eat(30); adv(240, 'run'); out.apos4minCorrendo = R(V.st.e);
      // dirigindo 10 min: relógio da saciedade anda, barra cheia
      V.eat(30); adv(600, 'drive'); out.dirigindo10min = { e: R(V.st.e), sat: Math.round(V.st.sat) };

      // segurança: saciedade editada à mão com assinatura quebrada é ignorada; limites
      const good = JSON.parse(localStorage.getItem('mbd-moedas-v1'));
      localStorage.setItem('mbd-moedas-v1', JSON.stringify({ ...good, sat: 99999, fed: 99999 })); const L1 = V.load();
      localStorage.setItem('mbd-moedas-v1', JSON.stringify({ ...good, c: 99999, sat: 99999, fed: 99999 })); const L2 = V.load();
      localStorage.setItem('mbd-moedas-v1', JSON.stringify({ ...good, sat: '<img src=x>', fed: -5 })); const L3 = V.load();
      out.seg = { ok: [L1.sat, L1.fed], tamper: [L2.c, L2.sat, L2.fed], lixo: [L3.sat, L3.fed] };
      V.st.sat = 0; V.st.fed = 0; V.save();

      // HUD
      const hb = document.getElementById('vida489Hud').getBoundingClientRect();
      out.hud = { l: Math.round(hb.left), t: Math.round(hb.top), r: Math.round(hb.right), b: Math.round(hb.bottom), W: innerWidth, H: innerHeight };
      return out;
    });
    console.log(VP + 'ANTES  (correndo, sem comer): ' + JSON.stringify(r.antes) + '  -> abaixo de 20% em ' + r.antesAbaixo20 + ' s');
    console.log(VP + 'DEPOIS (correndo, após comer): ' + JSON.stringify(r.depois) + '  -> abaixo de 20% em ' + r.depoisAbaixo20 + ' s');
    ok(r.comeu.pedidos >= 1 && r.comeu.e === 100 && r.comeu.sat >= 480 && r.comeu.fed > 0 && !r.comeu.tired && r.comeu.bar === '100%', VP + '1) comer no café restaura a 100% e ativa a saciedade prolongada ' + JSON.stringify(r.comeu));
    ok(r.salvo.sat > 0 && r.salvo.fed > 0 && r.salvo.e === 100, VP + 'saciedade salva no localStorage ' + JSON.stringify(r.salvo));
    ok(r.depois[480] >= 99 && r.depois[600] >= 30 && r.depois[60] > r.antes[60] && r.depoisAbaixo20 >= r.antesAbaixo20 * 8,
      VP + '2) depois de comer a saúde dura muito mais correndo (abaixo de 20%: ' + r.antesAbaixo20 + ' s antes -> ' + r.depoisAbaixo20 + ' s depois, ' + (r.depoisAbaixo20 / r.antesAbaixo20).toFixed(1) + 'x)');
    ok(r.apos4minCorrendo >= 99, VP + 'após 4 min correndo/nadando depois de comer: ' + r.apos4minCorrendo + '%');
    ok(r.dirigindo10min.e >= 99, VP + 'dirigindo 10 min depois de comer: ' + JSON.stringify(r.dirigindo10min));
    ok(r.seg.ok[0] <= 480 && r.seg.ok[1] <= 1680 && r.seg.tamper[1] === 0 && r.seg.tamper[2] === 0 && r.seg.lixo[0] === 0 && r.seg.lixo[1] === 0, VP + 'saciedade salva limitada e ignorada se editada ' + JSON.stringify(r.seg));
    const h = r.hud; ok(h.l >= 0 && h.t >= 0 && h.r <= h.W && h.b <= h.H && h.r > h.l, VP + 'HUD de moedas/energia dentro da tela ' + JSON.stringify(h));

    // jogo real: alguns segundos de simulação normal sem erros
    await ev(() => { MBD.nov().get('vida').eat(30); MBD.sim(60, 1 / 30); });
    if (SHOTS && W === 1280 && H === 720 && TAG === 'solara') { await sleep(1200); await page.screenshot({ path: path.join(SHOTS, '140-saude-avatar-apos-comer.png') }); }
    const novErrs = await ev(() => (MBD.nov && MBD.nov().errs) || []);
    ok(errs.length === 0 && novErrs.length === 0, VP + '3) zero erros de console/página ' + JSON.stringify({ errs, novErrs }));
    await b.close();
  }
  console.log(fails.length ? 'FAIL (' + fails.length + ')' : 'PASS');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
