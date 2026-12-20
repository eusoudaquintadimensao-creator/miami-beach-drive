// t527: direção por inclinação do celular calibrada (zero automático, orientação da tela, zona morta, botão 🎯 Zerar).
// uso: PORT=8816 node test/t527.js [W H tag]    (SHOTS=/workspace/t495/email salva 137 no Solara 390x844)
const puppeteer = require('puppeteer-core');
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
  page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await page.setViewport({ width: w, height: h, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await page.setUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36');
  // calibração antiga salva de outra postura (causa do carro puxar para o lado)
  await page.evaluateOnNewDocument((K) => {
    localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 }));
    localStorage.setItem(K + '-dirigir-v1', JSON.stringify({ mode: 'tocar', cruise: 0.6, cal: { b: 90, g: 0 } }));
    window.__scrAng = 0;
    try { Object.defineProperty(screen, 'orientation', { configurable: true, get: () => ({ angle: window.__scrAng, type: window.__scrAng % 180 ? 'landscape-primary' : 'portrait-primary', addEventListener() { } }) }); } catch (e) { }
  }, KEY);
  await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { MBD.home().data.intro = true; });
  await page.click('#play');
  await sleep(2500);
  return { b, page, errs };
}

// gera beta/gamma (convenção W3C: R = Rx(beta)·Ry(gamma)) para uma rolagem física da tela
// roll > 0 = lado direito da tela para baixo; pitch = inclinação da tela para trás a partir da vertical
function bg(roll, scrAng, pitch = 45) {
  const r = Math.PI / 180;
  const axis = (u, t) => { const c = Math.cos(t), s = Math.sin(t); const [x, y, z] = u;
    const K = [[0, -z, y], [z, 0, -x], [-y, x, 0]];
    return [[0, 1, 2].map(i => (i === 0 ? 1 : 0) * c + s * K[0][i]), 0]; };
  const rot = (u, t) => { const c = Math.cos(t), s = Math.sin(t); const [x, y, z] = u; const K = [[0, -z, y], [z, 0, -x], [-y, x, 0]];
    return [0, 1, 2].map(i => [0, 1, 2].map(j => (i === j ? c : 0) + s * K[i][j] + (1 - c) * u[i] * u[j])); };
  const mul = (A, B) => A.map((row, i) => B[0].map((_, j) => row.reduce((s, _, k) => s + A[i][k] * B[k][j], 0)));
  const z = scrAng === 90 ? 90 : scrAng === 270 ? -90 : scrAng === 180 ? 180 : 0;
  let R = mul(rot([0, 0, 1], z * r), rot([1, 0, 0], pitch * r));
  R = mul(R, rot([0, 0, 1], -roll * r));
  const beta = Math.asin(Math.max(-1, Math.min(1, R[2][1])));
  const gamma = Math.atan2(-R[2][0], R[2][2]);
  return { beta: beta / r, gamma: gamma / r };
}

(async () => {
  for (const [W, H] of VPS) {
    const VP = '[' + TAG + ' ' + W + 'x' + H + '] ';
    const { b, page, errs } = await launch(W, H);
    const ev = (fn, ...a) => page.evaluate(fn, ...a);
    const land = W > H;
    const scr = land ? 90 : 0;

    const send = async (roll, ang, pitch) => { const o = bg(roll, ang, pitch); await ev((o, ang) => { window.__scrAng = ang; dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: o.beta, gamma: o.gamma })); }, o, ang); };
    const sendMotion = async (roll, ang) => {
      // gravidade no aparelho para a mesma postura física
      const o = bg(roll, ang, 45);
      const br = o.beta * Math.PI / 180, gr = o.gamma * Math.PI / 180;
      const up = [-Math.cos(br) * Math.sin(gr), Math.sin(br), Math.cos(br) * Math.cos(gr)];
      await ev((up) => { dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: null, beta: null, gamma: null }));
        const e = new Event('devicemotion'); e.accelerationIncludingGravity = { x: up[0] * 9.81, y: up[1] * 9.81, z: up[2] * 9.81 }; dispatchEvent(e); }, up);
    };
    const state = () => ev(() => { const d = MBD.drive(), v = window.__G.player.vehicle; return { steer: +d.steer.toFixed(3), tilt: d.inspect().tilt, h: v ? v.h : null, x: v ? v.x : null, z: v ? v.z : null, vf: v ? +v.vf.toFixed(2) : null, mode: d.mode, driving: d.driving }; });
    const run = (n) => ev((n) => MBD.sim(n, 1 / 30), n);
    const place = (ang) => ev((ang) => {
      window.__scrAng = ang;
      const G = window.__G; if (MBD.state.inVehicle) MBD.leaveCar(true);
      MBD.callCar(); const v = G.sigCar || MBD.vehicles().find(c => c && !c.spec.boat && !c.spec.air);
      MBD.teleport(300, -426, Math.PI); MBD.sim(5, 1 / 30); MBD.enterCar(v); MBD.sim(3, 1 / 30);
      document.body.classList.add('touch');
      return !!MBD.state.inVehicle;
    }, ang);

    // ---------- 1) ativar Inclinar com o celular já inclinado ----------
    const cases = land ? [[90, -15], [270, 14]] : [[0, 12], [180, 12]];
    for (const [ang, roll] of cases) {
      await send(roll, ang);
      const inCar = await place(ang);
      await send(roll, ang);
      await ev(async () => { const d = MBD.drive(); d.setDriving(false); await d.setMode('tocar', false); d.setDriving(true, window.__G.player.vehicle); await d.setMode('inclinar', true); d.setCruise(0.5); });
      await send(roll, ang);
      await run(6);
      const s0 = await state();
      await run(120); // 4 s acelerando
      const s1 = await state();
      const fx = -Math.sin(s0.h), fz = -Math.cos(s0.h);
      const dx = s1.x - s0.x, dz = s1.z - s0.z;
      const fwd = Math.abs(dx * fx + dz * fz), lat = dx * fz - dz * fx;
      const dh = Math.atan2(Math.sin(s1.h - s0.h), Math.cos(s1.h - s0.h));
      console.log(VP + 'caso', ang, roll, JSON.stringify({ s0, s1, fwd: +fwd.toFixed(2), lat: +lat.toFixed(2), dh: +dh.toFixed(3) }));
      ok(inCar && s1.driving && s1.mode === 'inclinar', VP + 'entrou no carro no modo Inclinar (tela ' + ang + '°)');
      ok(Math.abs(s1.steer) < 0.05, VP + 'tela ' + ang + '° segurando a ' + roll + '°: carro anda reto |steer|=' + Math.abs(s1.steer) + ' < 0.05');
      ok(Math.abs(dh) < 0.08 && Math.abs(lat) < Math.max(1.5, Math.abs(fwd) * 0.06), VP + 'tela ' + ang + '°: desvio lateral mínimo (lat=' + lat.toFixed(2) + ' m em ' + fwd.toFixed(1) + ' m, Δrumo=' + dh.toFixed(3) + ')');
    }

    // ---------- 2) esquerda / direita em 0°, 90°, 270° ----------
    for (const ang of [0, 90, 270]) {
      const base = ang === 90 ? -15 : ang === 270 ? 14 : 12;
      await send(base, ang);
      await place(ang);
      await send(base, ang);
      await ev(async () => { const d = MBD.drive(); d.setDriving(false); await d.setMode('inclinar', true); d.setDriving(true, window.__G.player.vehicle); d.requestTiltCal(); });
      await run(10);
      const c = await state();
      await send(base - 16, ang); await run(20); const L = await state();
      await send(base, ang); await run(30); const N1 = await state();
      await send(base + 16, ang); await run(20); const Rr = await state();
      await send(base, ang); await run(30); const N2 = await state();
      // zona morta: 2° não vira
      await send(base + 2, ang); await run(20); const DZ = await state();
      await send(base, ang); await run(10);
      console.log(VP + 'lados', ang, JSON.stringify({ c: c.steer, L: L.steer, N1: N1.steer, R: Rr.steer, N2: N2.steer, DZ: DZ.steer, screen: c.tilt.screen }));
      ok(c.tilt.screen === ang, VP + 'orientação da tela lida = ' + ang + '°');
      ok(Math.abs(c.steer) < 0.05, VP + 'tela ' + ang + '°: neutro calibrado anda reto');
      ok(L.steer < -0.2, VP + 'tela ' + ang + '°: inclinar para a ESQUERDA vira à esquerda (steer=' + L.steer + ')');
      ok(Rr.steer > 0.2, VP + 'tela ' + ang + '°: inclinar para a DIREITA vira à direita (steer=' + Rr.steer + ')');
      ok(Math.abs(N1.steer) < 0.05 && Math.abs(N2.steer) < 0.05, VP + 'tela ' + ang + '°: voltar ao neutro anda reto de novo (' + N1.steer + ', ' + N2.steer + ')');
      ok(Math.abs(DZ.steer) < 0.05, VP + 'tela ' + ang + '°: zona morta de ~2° não vira (' + DZ.steer + ')');
    }

    // ---------- 2b) girar a tela retrato -> paisagem recalibra ----------
    {
      await send(12, 0); await place(0); await send(12, 0);
      await ev(async () => { const d = MBD.drive(); d.setDriving(false); await d.setMode('inclinar', true); d.setDriving(true, window.__G.player.vehicle); });
      await run(10);
      await send(-20, 90); await ev(() => dispatchEvent(new Event('orientationchange'))); await run(10);
      const t = await state();
      ok(Math.abs(t.steer) < 0.05 && t.tilt.screen === 90, VP + 'girar para paisagem 90° recalibra o zero (steer=' + t.steer + ')');
    }

    // ---------- 2c) reserva devicemotion ----------
    {
      await sendMotion(10, 0); await place(0); await sendMotion(10, 0);
      await ev(async () => { const d = MBD.drive(); d.setDriving(false); await d.setMode('inclinar', true); d.setDriving(true, window.__G.player.vehicle); d.requestTiltCal(); });
      await run(10); const c = await state();
      await sendMotion(28, 0); await run(20); const Rr = await state();
      await sendMotion(-8, 0); await run(20); const L = await state();
      console.log(VP + 'motion', JSON.stringify({ c: c.steer, R: Rr.steer, L: L.steer }));
      ok(Math.abs(c.steer) < 0.05 && Rr.steer > 0.2 && L.steer < -0.2, VP + 'reserva devicemotion: neutro reto, direita/esquerda corretas');
      await send(0, 0);
    }

    // ---------- 3) botão 🎯 Zerar, sobreposição e erros ----------
    {
      const ang = land ? 90 : 0;
      await send(ang === 90 ? -15 : 12, ang); await place(ang); await send(ang === 90 ? -15 : 12, ang);
      await ev(async () => { const d = MBD.drive(); d.setDriving(false); await d.setMode('inclinar', true); d.setDriving(true, window.__G.player.vehicle); });
      await run(10);
      const before = await ev(() => { const b = document.getElementById('drvTiltCal'); return { hidden: b.hidden, tilt: MBD.drive().inspect().tilt }; });
      ok(!before.hidden && before.tilt.btn, VP + 'botão 🎯 Zerar visível dirigindo no modo Inclinar');
      // nova postura inclinada
      await send(ang === 90 ? 8 : 30, ang); await run(20);
      const tilted = await state();
      await page.tap('#drvTiltCal').catch(() => page.click('#drvTiltCal'));
      await run(20);
      const after = await state();
      const msg = await ev(() => { const m = document.getElementById('drvTiltMsg'); return { t: m.textContent, on: m.classList.contains('on') }; });
      console.log(VP + 'recal', JSON.stringify({ tilted: tilted.steer, after: after.steer, msg }));
      ok(Math.abs(tilted.steer) > 0.2, VP + 'nova postura inclinada antes de recalibrar vira (' + tilted.steer + ')');
      ok(Math.abs(after.steer) < 0.05, VP + '🎯 Zerar recentraliza na postura atual (steer=' + after.steer + ')');
      ok(msg.t === 'Direção calibrada' && msg.on, VP + 'feedback discreto "Direção calibrada"');
      await sleep(300);
      // o cartão pré-corrida (corr508Card) só aparece a ~30 m de um portal de corrida: mede a HUD com o carro longe de portais
      const away = await ev(async () => {
        const v = window.__G.player.vehicle; MBD.drive().setCruise(0.18);
        const card = () => document.getElementById('corr508Card');
        const shown = () => { const c = card(); return !!c && !c.hidden && getComputedStyle(c).display !== 'none'; };
        const pts = [];
        for (let x = -800; x <= 800; x += 50) for (let z = -800; z <= 800; z += 50) pts.push([x, z]);
        pts.sort((a, b) => Math.hypot(a[0] - v.x, a[1] - v.z) - Math.hypot(b[0] - v.x, b[1] - v.z));
        for (const [x, z] of pts) {
          MBD.teleport(x, z, Math.PI / 2); MBD.sim(20, 1 / 30);
          await new Promise(r => setTimeout(r, 450));
          if (MBD.state.inVehicle && !shown() ) return { x, z, card: shown() };
        }
        return { none: true, card: shown() };
      });
      console.log(VP + 'longe de portal', JSON.stringify(away));
      const geo = await ev(() => {
        const vis = (e) => { if (!e) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.08) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
        const bx = document.getElementById('drvTiltCal'); const br = bx.getBoundingClientRect(); const hits = [];
        for (const e of document.querySelectorAll('body *')) {
          if (e === bx || bx.contains(e) || e.contains(bx)) continue;
          if (['CANVAS', 'SCRIPT', 'STYLE', 'LINK'].includes(e.tagName)) continue;
          if (e.id === 'drivePad' || e.id === 'drvTiltMsg') continue;
          if (!vis(e)) continue;
          const r = e.getBoundingClientRect();
          if (r.width > innerWidth * 0.6 && r.height > innerHeight * 0.6) continue;
          if (r.left < br.right && r.right > br.left && r.top < br.bottom && r.bottom > br.top) hits.push((e.id || e.className || e.tagName) + ':' + (e.textContent || '').trim().slice(0, 16));
        }
        return { r: [br.left, br.top, br.right, br.bottom].map(v => +v.toFixed(1)), inside: br.left >= 0 && br.top >= 0 && br.right <= innerWidth && br.bottom <= innerHeight, hits };
      });
      console.log(VP + 'geo', JSON.stringify(geo));
      ok(geo.inside && geo.hits.length === 0, VP + 'botão 🎯 dentro da tela e sem sobrepor a HUD ' + JSON.stringify(geo.hits));
      if (SHOTS && W === 390) { await sleep(400); await page.screenshot({ path: SHOTS + '/137-direcao-inclinacao-calibrada.png' }); }
      await ev(async () => { await MBD.drive().setMode('tocar', true); });
      const hid = await ev(() => document.getElementById('drvTiltCal').hidden);
      ok(hid, VP + 'botão 🎯 some fora do modo Inclinar');
    }
    ok(errs.length === 0, VP + 'zero erros de console ' + JSON.stringify(errs.slice(0, 4)));
    await b.close();
  }
  console.log(fails.length ? 'T527 FAIL ' + fails.length : 'T527 PASS');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
