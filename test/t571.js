// t571: um toque no botão vermelho Freio (#drvBrake) durante o drift cancela o drift e estabiliza o carro.
// Confere em 1280x720 (desktop com toque), 390x844 (celular retrato) e 844x390 (celular paisagem):
// carro entra em drift de verdade, UM toque no Freio -> drifting=false, velocidade lateral e giro ~0 em fração de segundo,
// carro segue andando estável sem rodar; fora do drift o botão continua igual (toque curto = drift, segurar = freia até parar, continuar = ré);
// no computador sem toque, S/↓ continua freando normalmente. 0 erros JS.
// Uso: PORT=8971 node test/t571.js solara   |   PORT=8972 node test/t571.js neon
const puppeteer = require('puppeteer-core');
const PORT = process.env.PORT || 8971;
const TAG = process.argv[2] || 'solara';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

async function open(w, h, touch) {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await b.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
  await page.setViewport({ width: w, height: h, isMobile: touch && w < 900, hasTouch: touch, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); } catch (e) {} });
  await page.goto('http://127.0.0.1:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { MBD.home().data.intro = true; });
  await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().get("re513")', { timeout: 240000 });
  await sleep(1500);
  return { b, page, errs };
}

const place = () => {
  const p = MBD.player ? MBD.player() : null;
  const G = MBD.nov().get('re513') ? MBD.nov().get('re513').G : null;
  const pl = G ? G.player : p;
  if (!pl.vehicle) { const c = MBD.sigCar || MBD.vehicles().find(v => !v.spec.boat && !v.spec.air); if (c) MBD.enterCar(c); }
  const v = pl.vehicle;
  v.place(300, 400, Math.PI); v.vx = 0; v.vz = 0; v.vf = 0; v.drifting = false; v.swD = false; v.steer = 0;
  pl.x = v.x; pl.z = v.z; pl.h = v.h;
  MBD.sim(60, 1 / 60);
  return v.type;
};

const snap = (v) => {
  const fx = Math.sin(v.h), fz = Math.cos(v.h);
  const vl = v.vx * -fz + v.vz * fx;
  return { drifting: !!v.drifting, swD: !!v.swD, vl: +vl.toFixed(2), driftAng: +((v.driftAng || 0) * 57.3).toFixed(1), yawV: +(v.yawV || 0).toFixed(2), spd: +Math.hypot(v.vx, v.vz).toFixed(2), vf: +(v.vf || 0).toFixed(2), h: v.h };
};

(async () => {
  for (const [w, h] of [[1280, 720], [390, 844], [844, 390]]) {
    const { b, page, errs } = await open(w, h, true);
    const VP = '[' + TAG + ' ' + w + 'x' + h + ' touch] ';
    try {
      const type = await page.evaluate(place);
      const vis = await page.evaluate(() => { const br = document.getElementById('drvBrake'); const r = br.getBoundingClientRect(); const cs = getComputedStyle(br); return { driving: MBD.drive().driving, w: r.width, h: r.height, shown: cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 20, inView: r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 }; });
      ok(vis.driving && vis.shown && vis.inView, VP + 'botão vermelho Freio visível e dentro da tela (' + type + ') ' + JSON.stringify(vis));

      // entra em drift de verdade (deslize para baixo = drift longo) e segura o volante para dentro
      const before = await page.evaluate(() => {
        const G = MBD.nov().get('re513').G, v = G.player.vehicle, D = MBD.drive();
        v.vx = 0; v.vz = -20; v.vf = 20; v.drifting = false; v.swD = false;
        D.fireDrift();
        for (let i = 0; i < 40; i++) { D.steer = 0.6; MBD.sim(1, 1 / 60); }
        const fx = Math.sin(v.h), fz = Math.cos(v.h);
        return { drifting: !!v.drifting, swD: !!v.swD, vl: +(v.vx * -fz + v.vz * fx).toFixed(2), driftAng: +((v.driftAng || 0) * 57.3).toFixed(1), spd: +Math.hypot(v.vx, v.vz).toFixed(2), detected: D.isDriftingNow() };
      });
      ok((before.drifting || Math.abs(before.vl) > 2.6 || before.driftAng > 10) && before.detected, VP + 'carro está em drift antes do toque ' + JSON.stringify(before));

      // UM toque (toque real do navegador no centro do botão: pointerdown + pointerup)
      const r = await page.evaluate(() => { const b = document.getElementById('drvBrake').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
      const stops0 = await page.evaluate(() => MBD.drive().driftStops || 0);
      if (w < 900) await page.touchscreen.touchStart(r.x, r.y); else { await page.mouse.move(r.x, r.y); await page.mouse.down(); }
      await sleep(70);
      const mid = await page.evaluate(() => { const G = MBD.nov().get('re513').G; const v = G.player.vehicle; const fx = Math.sin(v.h), fz = Math.cos(v.h); return { drifting: !!v.drifting, vl: +(v.vx * -fz + v.vz * fx).toFixed(2), stops: MBD.drive().driftStops || 0 }; });
      if (w < 900) await page.touchscreen.touchEnd(); else await page.mouse.up();
      const after = await page.evaluate(() => {
        const G = MBD.nov().get('re513').G, v = G.player.vehicle, D = MBD.drive();
        const out = [];
        const snap = () => { const fx = Math.sin(v.h), fz = Math.cos(v.h); return { drifting: !!v.drifting, swD: !!v.swD, vl: +(v.vx * -fz + v.vz * fx).toFixed(2), driftAng: +((v.driftAng || 0) * 57.3).toFixed(1), yawV: +(v.yawV || 0).toFixed(2), spd: +Math.hypot(v.vx, v.vz).toFixed(2), h: v.h }; };
        const h0 = v.h; let maxTurn = 0, hp = v.h;
        out.push(snap());
        for (let i = 0; i < 30; i++) { MBD.sim(1, 1 / 60); const s = snap(); if (i === 8) out.push(s); let d = s.h - hp; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; maxTurn += Math.abs(d); hp = s.h; }
        out.push(snap());
        return { t0: out[0], t15: out[1], t50: out[2], maxTurnDeg: +(maxTurn * 57.3).toFixed(1), stops: D.driftStops || 0, taps: D.driftTaps || 0, stage: D._brStage, kick: !!D._kick };
      });
      ok(mid.stops === stops0 + 1 && !mid.drifting && Math.abs(mid.vl) < 0.6, VP + 'logo ao encostar no Freio (pointerdown) o drift já foi cancelado ' + JSON.stringify(mid));
      ok(!after.t0.drifting && !after.t0.swD && !after.t15.drifting && !after.t50.drifting, VP + 'depois de UM toque: drifting=false ' + JSON.stringify({ t0: after.t0.drifting, t15: after.t15.drifting, t50: after.t50.drifting }));
      ok(Math.abs(after.t15.vl) < 1.0 && Math.abs(after.t50.vl) < 1.0 && after.t50.driftAng < 8, VP + 'velocidade lateral estabilizada perto de zero ' + JSON.stringify({ vl15: after.t15.vl, vl50: after.t50.vl, ang50: after.t50.driftAng }));
      ok(Math.abs(after.t15.yawV) < 1.2 && after.maxTurnDeg < 35, VP + 'sem giro/rodopio depois do toque ' + JSON.stringify({ yawV: after.t15.yawV, maxTurnDeg: after.maxTurnDeg }));
      ok(after.t50.spd > 5, VP + 'carro segue andando (não precisou parar) ' + JSON.stringify({ spd: after.t50.spd }));
      ok(!after.kick && after.stage === 'idle', VP + 'soltar o toque não dispara drift de novo ' + JSON.stringify({ kick: after.kick, stage: after.stage }));

      // fora do drift: toque curto continua fazendo drift (comportamento anterior)
      const nd = await page.evaluate(() => {
        const G = MBD.nov().get('re513').G, v = G.player.vehicle, D = MBD.drive(), br = document.getElementById('drvBrake');
        v.place(300, 400, Math.PI); v.vx = 0; v.vz = -18; v.vf = 18; v.drifting = false; v.swD = false; v.steer = 0.4; v.brakeExitT = 0; v.stabT = 0;
        G.player.x = v.x; G.player.z = v.z;
        MBD.sim(20, 1 / 60);
        v.drifting = false; v.swD = false; v.recover = 1;
        const wasD = D.isDriftingNow();
        const t0 = D.driftTaps || 0, s0 = D.driftStops || 0;
        br.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch' }));
        MBD.sim(3, 1 / 60);
        br.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch' }));
        MBD.sim(6, 1 / 60);
        return { wasD, tapDrift: (D.driftTaps || 0) - t0, stops: (D.driftStops || 0) - s0, drifting: !!v.drifting, vf: +v.vf.toFixed(2) };
      });
      ok(!nd.wasD && nd.tapDrift === 1 && nd.stops === 0 && nd.drifting && nd.vf > 8, VP + 'fora do drift: toque curto no Freio continua iniciando o drift ' + JSON.stringify(nd));

      // fora do drift: segurar freia até parar e continuar segurando engata a ré
      const hb = await page.evaluate(() => {
        const G = MBD.nov().get('re513').G, v = G.player.vehicle, D = MBD.drive(), br = document.getElementById('drvBrake');
        v.place(300, 400, Math.PI); v.vx = 0; v.vz = -16; v.vf = 16; v.drifting = false; v.swD = false; v.steer = 0; v.recover = 1; v.brakeExitT = 0;
        G.player.x = v.x; G.player.z = v.z;
        for (let i = 0; i < 10; i++) { v.drifting = false; MBD.sim(1, 1 / 60); }
        v.drifting = false; v.swD = false; v.recover = 1; v.vx = 0; v.vz = Math.min(-12, v.vz); v.vf = -v.vz;
        const vf0 = v.vf, s0 = D.driftStops || 0;
        br.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 8, pointerType: 'touch' }));
        let vfMin = vf0;
        for (let i = 0; i < 40; i++) { MBD.sim(1, 1 / 60); vfMin = Math.min(vfMin, v.vf); }
        const stB = D._brStage, vfB = vfMin, hard = vfMin < vf0 - 3; // freou (pode já ter chegado a parar e engatado a ré)
        let rev = false, vfR = vfB;
        for (let i = 0; i < 150; i++) { MBD.sim(1, 1 / 60); if (D._brStage === 'rev') { rev = true; } vfR = v.vf; if (rev && vfR < -2) break; }
        br.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, pointerId: 8, pointerType: 'touch' }));
        MBD.sim(3, 1 / 60);
        return { vf0: +vf0.toFixed(2), stB, hard, vfB: +vfB.toFixed(2), rev, vfR: +vfR.toFixed(2), stops: (D.driftStops || 0) - s0, stage: D._brStage };
      });
      ok(hb.stops === 0 && hb.hard && hb.vfB < hb.vf0 - 3, VP + 'fora do drift: segurar o Freio freia normalmente ' + JSON.stringify(hb));
      ok(hb.rev && hb.vfR < -2 && hb.stage === 'idle', VP + 'fora do drift: continuar segurando engata a ré e soltar limpa ' + JSON.stringify(hb));
      ok(errs.length === 0, VP + '0 erros JS ' + JSON.stringify(errs.slice(0, 3)));
    } catch (e) { ok(false, VP + 'exceção ' + e.message); }
    await b.close();
  }

  // computador sem toque: S / seta para baixo freia normalmente
  {
    const { b, page, errs } = await open(1280, 720, false);
    const VP = '[' + TAG + ' 1280x720 desk] ';
    try {
      await page.evaluate(place);
      await page.evaluate(() => { const G = MBD.nov().get('re513').G, v = G.player.vehicle; v.place(300, 400, Math.PI); v.vx = 0; v.vz = -16; v.vf = 16; G.player.x = v.x; G.player.z = v.z; });
      await page.keyboard.down('KeyW');
      await sleep(700);
      await page.keyboard.up('KeyW');
      const v1 = await page.evaluate(() => { const v = MBD.nov().get('re513').G.player.vehicle; return Math.abs(v.vf || 0); });
      await page.keyboard.down('KeyS');
      await page.evaluate(() => MBD.sim(40, 1 / 60));
      await sleep(300);
      const v2 = await page.evaluate(() => { const v = MBD.nov().get('re513').G.player.vehicle; return v.vf || 0; });
      await page.keyboard.up('KeyS');
      ok(v1 > 4 && v2 < v1 - 2, VP + 'S freia normalmente no computador ' + JSON.stringify({ antes: +v1.toFixed(2), depois: +v2.toFixed(2) }));
      ok(errs.length === 0, VP + '0 erros JS ' + JSON.stringify(errs.slice(0, 3)));
    } catch (e) { ok(false, VP + 'exceção ' + e.message); }
    await b.close();
  }
  console.log(fails.length ? 'RESULT FAIL ' + fails.length : 'RESULT PASS');
  process.exit(fails.length ? 1 : 0);
})();
