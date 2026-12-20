// t541 (pedido t537u): modo "Volante virtual" com dirigibilidade estilo Big Truck (volante541, lazy-load 0 KB inicial).
// Uso: PORT=8938 node test/t541.js [tag]   (SHOTS=/workspace/t495/email salva 182-volante-virtual-big-truck.png)
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8938;
const KEYP = process.env.KEYP || 'mbd';
const SHOTS = process.env.SHOTS || '';
const TAG = process.argv[2] || 'solara';
const VPS = [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const s541 = rd('volante541.js'), s483 = rd('t483.js'), sMain = rd('main.js');
ok(!/\.innerHTML\s*=|insertAdjacentHTML|document\.write|outerHTML\s*=/.test(s541), 'segurança: zero innerHTML em src/volante541.js');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(s541), 'segurança: zero eval/Function em src/volante541.js');
ok(!/requestAnimationFrame/.test(s541), 'fluidez: sem loop rAF próprio em src/volante541.js');
ok(!/PointLight|SpotLight/.test(s541), 'fluidez: sem luzes dinâmicas em src/volante541.js');
ok(!/monster truck|gta|forza|need for speed/i.test(s541), 'sem nomes comerciais em src/volante541.js');
ok(s483.includes("['volante541', './volante541.js', 'Volante541']") && !sMain.includes('volante541'), 'lazy-load: src/volante541.js registrado em src/t483.js (0 KB inicial)');

async function hudCheck(page) {
  return page.evaluate(() => {
    const W = innerWidth, H = innerHeight;
    const vis = el => { if (!el || el.hidden) return false; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return false; const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
    const wh = document.getElementById('drvWheel');
    const out = { wheel: vis(wh), ov: [], oob: [], scrollW: document.documentElement.scrollWidth, W };
    if (!vis(wh)) return out;
    const a = wh.getBoundingClientRect();
    if (a.left < -2 || a.top < -2 || a.right > W + 2 || a.bottom > H + 2) out.oob.push('drvWheel');
    const ids = ['drvCruise', 'drvBrake', 'drvRev', 'drvGear', 'drvBeam', 'mapw', 'topR', 'speedo', 'nitroW', 'driftW', 'bAct', 'btns', 'quick', 'icons'];
    for (const id of ids) {
      const el = document.getElementById(id); if (!vis(el)) continue;
      // btns contém botões; usa o retângulo do contêiner
      const b = el.getBoundingClientRect();
      const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ox > 4 && oy > 4) out.ov.push('drvWheel<>' + id);
    }
    return out;
  });
}

async function runViewport(w, h) {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  try {
    const page = await b.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource|suno\.com|aguia-solar-som|ERR_/.test(m.text())) errs.push(m.text()); });
    const touch = w < 900;
    await page.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
    await page.evaluateOnNewDocument(() => { try { localStorage.removeItem('mbd-dirigir-v1'); } catch (e) { } });
    await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 });
    await page.evaluate((K) => { localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })); }, KEYP);
    await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
    await page.evaluate(() => { if (MBD.home && MBD.home() && MBD.home().data) MBD.home().data.intro = true; });
    await page.click('#play');
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("volante541")', { timeout: 300000 });
    await sleep(800);
    const tag = TAG + ' ' + w + 'x' + h;
    const isTouch = await page.evaluate(() => document.body.classList.contains('touch'));
    console.log(tag + ' touch=' + isTouch);
    ok((await page.evaluate(() => MBD.nov().errs.slice())).length === 0, tag + ' novidades sem erro');

    // entra num carro numa rua
    await page.evaluate(async () => {
      const G = MBD.nov().G, N = MBD.nov();
      const m530 = N.get('monster530'); if (m530 && m530.activeTruck) m530.exitTruck(true);
      const car = G.vehicles.find(v => !v.spec.boat && !v.spec.air && !v.npc);
      if (G.player.vehicle && G.player.vehicle !== car) MBD.leaveCar(true);
      car.place(300, 700, 0); MBD.enterCar(car);
      car.place(300, 700, 0); G.player.x = 300; G.player.z = 700;
      await new Promise(r => setTimeout(r, 1500));
    });

    // abre as configurações de direção e escolhe Volante virtual pelo cartão
    await page.evaluate(() => MBD.drive().openSettings());
    await sleep(400);
    const setOpen = await page.evaluate(() => !document.getElementById('driveSet').hidden);
    ok(setOpen, tag + ' configurações de direção abrem');
    await page.click('.dsCard[data-mode="volante"]');
    await sleep(300);
    const mode = await page.evaluate(() => MBD.drive().mode);
    ok(mode === 'volante', tag + ' cartão Volante virtual selecionado (' + mode + ')');
    await page.click('#dsClose');
    await sleep(300);
    await page.waitForFunction('MBD.nov().get("volante541").active === true', { timeout: 30000 }).catch(() => { });
    const ins = await page.evaluate(() => MBD.nov().get('volante541').inspect());
    ok(ins.active, tag + ' adaptação estilo Big Truck ativa no modo volante ' + JSON.stringify(ins));
    const hc = await hudCheck(page);
    ok(hc.wheel, tag + ' volante virtual visível dirigindo');
    ok(hc.ov.length === 0 && hc.oob.length === 0 && hc.scrollW <= hc.W + 1, tag + ' HUD sem sobreposição/overflow ' + JSON.stringify(hc));

    // gira o volante: toque arrasta o volante; computador usa seta direita
    const before = await page.evaluate(() => { const v = MBD.nov().G.player.vehicle; return { h: v.h, x: v.x, z: v.z }; });
    const samples = [];
    if (isTouch) {
      const r = await page.evaluate(() => { const b = document.getElementById('drvWheel').getBoundingClientRect(); return { cx: b.left + b.width / 2, cy: b.top + b.height / 2, w: b.width }; });
      const R = r.w * 0.38;
      await page.touchscreen.touchStart(r.cx, r.cy - R);
      for (let i = 1; i <= 8; i++) { const a = -(i / 8) * 1.0; await page.touchscreen.touchMove(r.cx + Math.sin(a) * R, r.cy - Math.cos(a) * R); await sleep(60); }
    } else {
      await page.keyboard.down('ArrowRight');
    }
    // mantém acelerando e registra o esterço filtrado
    if (!isTouch) await page.keyboard.down('ArrowUp'); // computador: sem cruzeiro automático, acelera com a seta
    // passos de simulação determinísticos (a GPU emulada roda a ~2 FPS) + tempo real para os eventos de ponteiro
    for (let k = 0; k < 24; k++) {
      samples.push(await page.evaluate(() => { for (let i = 0; i < 4; i++) MBD.sim(1, 1 / 30); const q = MBD.nov().get('volante541'); const v = MBD.nov().G.player.vehicle; return { s: q.s, out: q.lastOut, wa: MBD.drive()._wheelA, h: v.h, vf: v.vf, st: v.steer }; }));
      await sleep(100);
    }
    if (SHOTS && w === 1280) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, '182-volante-virtual-big-truck.png') }); }
    if (SHOTS && w !== 1280) { await page.screenshot({ path: path.join(SHOTS, '182-volante-' + TAG + '-' + w + 'x' + h + '.png') }); }
    if (isTouch) await page.touchscreen.touchEnd(); else await page.keyboard.up('ArrowRight');
    const last = samples[samples.length - 1];
    const maxWa = Math.max(...samples.map(s => Math.abs(s.wa)));
    ok(maxWa > 0.3, tag + ' volante girou (ângulo máx ' + maxWa.toFixed(2) + ')');
    ok(Math.abs(last.s) > 0.15, tag + ' esterço filtrado estilo Big Truck respondeu (s=' + last.s.toFixed(2) + ', steer carro=' + last.st.toFixed(2) + ')');
    // suavidade: o esterço filtrado nunca salta mais que o limite por amostra
    let jump = 0; for (let i = 1; i < samples.length; i++) jump = Math.max(jump, Math.abs(samples[i].s - samples[i - 1].s));
    ok(jump < 0.6, tag + ' resposta suave, sem salto brusco (maior variação ' + jump.toFixed(2) + ')');
    const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
    let dh = 0; for (const sm of samples) { const d = wrap(sm.h - before.h); if (Math.abs(d) > Math.abs(dh)) dh = d; }
    const maxVf = Math.max(...samples.map(s => Math.abs(s.vf)));
    ok(Math.abs(dh) > 0.15, tag + ' carro virou dirigindo com o volante (Δrumo=' + dh.toFixed(2) + ', vf máx=' + maxVf.toFixed(1) + ')');
    const hc2 = await hudCheck(page);
    ok(hc2.ov.length === 0 && hc2.oob.length === 0, tag + ' HUD sem sobreposição durante a curva ' + JSON.stringify(hc2.ov.concat(hc2.oob)));

    // soltar: retorno ao centro
    await sleep(600);
    const rel = await page.evaluate(() => { for (let i = 0; i < 60; i++) MBD.sim(1, 1 / 30); const q = MBD.nov().get('volante541'); return { s: q.s, wa: MBD.drive()._wheelA }; });
    ok(Math.abs(rel.wa) < 0.1 && Math.abs(rel.s) < 0.12, tag + ' ao soltar, volante e esterço voltam ao centro ' + JSON.stringify(rel));

    // troca para outro modo: desativa e restaura
    await page.evaluate(() => MBD.drive().setMode('tocar', false));
    await sleep(1200);
    const off = await page.evaluate(() => { const q = MBD.nov().get('volante541'); const wh = document.getElementById('drvWheel'); return { ins: q.inspect(), whHidden: wh.hidden, desk: document.body.classList.contains('v541desk'), hudHidden: document.getElementById('driveHud').hidden }; });
    ok(!off.ins.active && !off.desk, tag + ' trocar para Tocar desativa a adaptação ' + JSON.stringify(off.ins));
    ok(off.whHidden && (isTouch ? !off.hudHidden : off.hudHidden), tag + ' volante escondido e HUD restaurado no modo Tocar ' + JSON.stringify(off));
    // direção normal pelas setas ainda funciona no computador / toque
    const h0 = await page.evaluate(() => MBD.nov().G.player.vehicle.h);
    if (!isTouch) { await page.keyboard.down('ArrowUp'); await page.keyboard.down('ArrowLeft'); }
    else { await page.evaluate(() => { const d = MBD.drive(); d._holds.set(9, { x: innerWidth * 0.85, y: innerHeight * 0.5, t: 0, kind: 'steer' }); }); }
    const oth = await page.evaluate(() => { const v = MBD.nov().G.player.vehicle; let m = 0; const h0 = v.h; for (let k = 0; k < 30; k++) { for (let i = 0; i < 3; i++) MBD.sim(1, 1 / 30); let d = v.h - h0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; if (Math.abs(d) > Math.abs(m)) m = d; } return { m, st: v.steer, q: MBD.nov().get('volante541').inspect() }; });
    if (!isTouch) { await page.keyboard.up('ArrowLeft'); await page.keyboard.up('ArrowUp'); } else await page.evaluate(() => MBD.drive()._holds.clear());
    ok(Math.abs(oth.m) > 0.1 && !oth.q.active, tag + ' outro modo de direção continua funcionando (Δrumo=' + oth.m.toFixed(2) + ', steer=' + oth.st.toFixed(2) + ')');

    ok(errs.length === 0, tag + ' sem erros no console ' + JSON.stringify(errs.slice(0, 5)));
  } finally { await b.close(); }
}

(async () => {
  for (const [w, h] of VPS) await runViewport(w, h);
  console.log(fails.length ? 'FALHAS ' + fails.length + ':\n' + fails.join('\n') : 'PASS t541 ' + TAG);
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
