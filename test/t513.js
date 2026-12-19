// t513: correção da ré travada após batida + botão vermelho de Freio em 3 estágios (Drift / Freio / Ré)
// + botão discreto de reposicionar/destravar carro na pista (sem perder progresso da corrida)
// uso: PORT=8816 node test/t513.js W H tag     (SHOTS=/workspace/t495/email salva capturas 125 e 126 em 1280x720)
const puppeteer = require('puppeteer-core');
const PORT = process.env.PORT || 8816, KEY = process.env.KEYP || 'mbd', SHOTS = process.env.SHOTS || '';
const W = +process.argv[2] || 1280, H = +process.argv[3] || 720, TAG = process.argv[4] || 'solara';
const FORCE_TOUCH = process.env.TOUCH === '1';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

async function launch(w, h, forceTouch = false) {
  const b = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader']
  });
  const page = await b.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const touch = forceTouch || w < 900;
  await page.setViewport({ width: w, height: h, isMobile: w < 900, hasTouch: touch, deviceScaleFactor: 1 });
  await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 });
  await page.evaluate((K) => localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })), KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { MBD.home().data.intro = true; });
  await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().get("corridas") && MBD.nov().get("corridas").built && MBD.nov().get("racemenu512") && MBD.nov().get("re513")', { timeout: 240000 });
  await sleep(2200);
  return { b, page, errs, touch };
}

// verifica zero sobreposição do #re513Btn e do #rm512Btn/#rm512Menu contra toda a HUD visível
const checkHud = (page) => page.evaluate(() => {
  const W = innerWidth, H = innerHeight;
  const reRoot = document.getElementById('re513'), reBtn = document.getElementById('re513Btn');
  const rmRoot = document.getElementById('rm512'), rmBtn = document.getElementById('rm512Btn'), rmMenu = document.getElementById('rm512Menu');
  const hud = document.getElementById('hud');
  const vis = (e) => { if (!e) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.08) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const TRANSIENT = new Set(['toast', 'big', 'note', 'prompt', 'say', 'talk', 'radioSub', 'bfPop', 'turnCue']);
  const collect = (skipEl) => {
    const out = [];
    const scan = (el, d) => {
      for (const c of el.children) {
        if (c === skipEl || !vis(c)) continue;
        const r = c.getBoundingClientRect();
        const full = r.width > W * 0.6 && r.height > H * 0.6;
        if (c.id === 'driveHud') { scan(c, d + 1); continue; }
        if (TRANSIENT.has(c.id)) continue;
        if (!full) out.push({ id: c.id || c.className || c.tagName, r });
        if (d < 3) scan(c, d + 1);
      }
    };
    if (hud) scan(hud, 0);
    return out;
  };
  const hit = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
  const rr = (r) => ({ l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) });
  const reVisible = !!(reRoot && !reRoot.hidden && vis(reBtn));
  const reRect = reVisible ? reBtn.getBoundingClientRect() : null;
  const reHits = reVisible ? collect(reRoot).filter(o => hit(reRect, o.r)).map(o => o.id) : [];
  const rmVisible = !!(rmRoot && !rmRoot.hidden && vis(rmBtn));
  const rmMenuOpen = !!(rmMenu && !rmMenu.hidden && vis(rmMenu));
  const rmMenuRect = rmMenuOpen ? rmMenu.getBoundingClientRect() : null;
  const rmMenuHits = rmMenuOpen ? collect(rmRoot).filter(o => hit(rmMenuRect, o.r)).map(o => o.id) : [];
  return {
    reVisible, reRect: reRect ? rr(reRect) : null, reHits,
    rmVisible, rmMenuOpen, rmMenuHits,
    rmMenuText: rmMenu ? rmMenu.textContent.trim() : '',
    inBounds: reRect ? (reRect.left >= 0 && reRect.top >= 0 && reRect.right <= W + 1 && reRect.bottom <= H + 1) : false,
  };
});

(async () => {
  const { b, page, errs, touch } = await launch(W, H, FORCE_TOUCH);
  const VP = '[' + TAG + ' ' + W + 'x' + H + (touch ? ' touch' : ' desk') + '] ';
  const ev = (fn, ...a) => page.evaluate(fn, ...a);

  try {
    // Garante carro pronto no mundo aberto
    await ev(() => {
      const p = MBD.nov().get('re513').G.player;
      if (!p.vehicle) { const c = MBD.sigCar || MBD.vehicles().find(v => !v.spec.boat && !v.spec.air); if (c) MBD.enterCar(c); }
      const v = p.vehicle;
      if (v) { v.place(300, 120, 0); v.vx = v.vz = v.vf = 0; p.x = v.x; p.z = v.z; p.h = v.h; }
      MBD.sim(6, 1 / 30);
    });

    // =========================================================================
    // 1. BATER DE FRENTE EM OBSTÁCULO / PRÉDIO E DAR RÉ (SEM TRAVAR)
    // =========================================================================
    const crashRev = await ev(async () => {
      const p = MBD.nov().get('re513').G.player, v = p.vehicle;
      // Encontra um ponto de prédio/caixa próximo na cidade e posiciona o carro de frente encostado nele
      // Av. Collins (x=300) tem prédios logo a oeste (x~282); posicionamos em x=292 olhando para oeste (-Math.PI/2)
      v.place(292, 120, -Math.PI / 2);
      p.x = v.x; p.z = v.z; p.h = v.h;
      const fx = Math.sin(v.h), fz = Math.cos(v.h);
      // Acelera de frente contra o prédio até bater (usando input direto via drive)
      let maxImp = 0;
      for (let i = 0; i < 45; i++) {
        const imp = v.drive(1 / 60, { x: 0, y: 1, hb: false, nitro: false, hardBrake: false, reverse: false, limit: 1 }, [], i / 60);
        if (imp > maxImp) maxImp = imp;
      }
      const xHit = v.x, zHit = v.z, vfAfterHit = v.vf;
      // Agora engata RÉ continuamente após a batida
      for (let i = 0; i < 55; i++) {
        v.drive(1 / 60, { x: 0, y: -0.9, hb: false, nitro: false, hardBrake: false, reverse: true, limit: 1 }, [], (45 + i) / 60);
      }
      const dx = v.x - xHit, dz = v.z - zHit;
      // projeção na direção de ré (-fx, -fz)
      const backDist = -(dx * fx + dz * fz);
      return { maxImp: +maxImp.toFixed(2), vfAfterHit: +vfAfterHit.toFixed(2), vfAfterRev: +v.vf.toFixed(2), backDist: +backDist.toFixed(2) };
    });
    ok(crashRev.maxImp > 0.5 && crashRev.vfAfterRev < -2.0 && crashRev.backDist > 2.0,
      VP + 'Batida frontal + ré descola e anda para trás sem travar ' + JSON.stringify(crashRev));

    // =========================================================================
    // 2. BOTÃO VERMELHO DE FREIO EM 3 ESTÁGIOS (TOQUE=DRIFT / SEGURAR=FREIO / CONTINUAR=RÉ)
    // =========================================================================
    if (touch) {
      // Coloca o carro em reta livre a boa velocidade para frente
      await ev(() => {
        const p = MBD.nov().get('re513').G.player, v = p.vehicle;
        v.place(300, 120, 0); v.vx = 0; v.vz = 18; v.vf = 18; v.steer = 0.45;
        p.x = v.x; p.z = v.z; p.h = v.h;
        MBD.sim(2, 1 / 60);
      });

      // Estágio 1: Toque curto (< 0.22s) -> Drift
      const st1 = await ev(async () => {
        const br = document.getElementById('drvBrake');
        const D = MBD.drive();
        const v = MBD.nov().get('re513').G.player.vehicle;
        v.vx = 0; v.vz = 18; v.vf = 18; v.drifting = false;
        const taps0 = D.driftTaps || 0;
        br.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 1 }));
        MBD.sim(3, 1 / 60); // 0.05s (< 0.22s)
        const stageMid = D._brStage;
        br.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, pointerId: 1 }));
        MBD.sim(4, 1 / 60);
        return { stageMid, driftTapsDelta: (D.driftTaps || 0) - taps0, drifting: !!v.drifting, stageAfter: D._brStage, vf: +v.vf.toFixed(2) };
      });
      ok(st1.stageMid === 'tap' && st1.driftTapsDelta === 1 && st1.drifting && st1.stageAfter === 'idle' && st1.vf > 8,
        VP + 'Botão vermelho Estágio 1 (toque curto -> Drift sem parar o carro) ' + JSON.stringify(st1));

      // Estágio 2 (segurar -> Freia) e Estágio 3 (continuar segurando -> engata Ré)
      const st23 = await ev(async () => {
        const br = document.getElementById('drvBrake');
        const D = MBD.drive();
        const v = MBD.nov().get('re513').G.player.vehicle;
        v.place(300, 120, 0); v.vx = 0; v.vz = 18; v.vf = 18; v.drifting = false;
        const z0 = v.z;
        br.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 2 }));
        // Segura ~0.35s: deve entrar em Estágio 2 (brake) e reduzir bastante a velocidade
        MBD.sim(22, 1 / 60);
        const s2Stage = D._brStage, s2Hard = D.hardBrake, s2Vf = +v.vf.toFixed(2);
        // Continua segurando mais ~1.4s: deve parar e engatar automaticamente Estágio 3 (rev) e andar para trás!
        MBD.sim(85, 1 / 60);
        const zStopOrRev = v.z;
        const s3Stage = D._brStage, s3Rev = D.brakeReverse, s3Vf = +v.vf.toFixed(2);
        // Mais 0.6s em ré para confirmar deslocamento real para trás
        MBD.sim(36, 1 / 60);
        const revDelta = +(zStopOrRev - v.z).toFixed(2);
        const s3Vf2 = +v.vf.toFixed(2);
        const labelRev = br.querySelector('small') ? br.querySelector('small').textContent : '';
        return { s2Stage, s2Hard, s2Vf, s3Stage, s3Rev, s3Vf, s3Vf2, revDelta, labelRev };
      });
      ok(st23.s2Stage === 'brake' && st23.s2Hard && st23.s2Vf < 14,
        VP + 'Botão vermelho Estágio 2 (segurar -> freia firme) ' + JSON.stringify({ s2Stage: st23.s2Stage, s2Hard: st23.s2Hard, s2Vf: st23.s2Vf }));
      ok(st23.s3Stage === 'rev' && st23.s3Rev && st23.s3Vf2 < -2.0 && st23.revDelta > 1.5 && st23.labelRev === 'Ré',
        VP + 'Botão vermelho Estágio 3 (continuar segurando -> engata Ré e anda para trás) ' + JSON.stringify(st23));

      // Se estamos capturando screenshots em 1280x720 touch, tiramos o print 125 aqui enquanto o botão vermelho está no estágio Ré!
      if (SHOTS && W === 1280 && H === 720) {
        await sleep(300);
        await page.screenshot({ path: SHOTS + '/125-freio-re-3estagios.png' });
        console.log('SHOT ' + SHOTS + '/125-freio-re-3estagios.png');
      }

      // Solta o botão vermelho -> deve limpar tudo sem travar estado
      const rel = await ev(() => {
        const br = document.getElementById('drvBrake');
        const D = MBD.drive();
        br.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, pointerId: 2 }));
        MBD.sim(3, 1 / 60);
        return { stage: D._brStage, hardBrake: D.hardBrake, brakeReverse: D.brakeReverse, label: br.querySelector('small')?.textContent };
      });
      ok(rel.stage === 'idle' && !rel.hardBrake && !rel.brakeReverse && rel.label === 'Freio',
        VP + 'Soltar botão vermelho limpa estado sem travar ' + JSON.stringify(rel));
    }

    // Verifica botão #re513Btn no modo livre (visível e sem sobreposição)
    const freeHud = await checkHud(page);
    ok(freeHud.reVisible && freeHud.inBounds && freeHud.reHits.length === 0,
      VP + 'Modo livre: botão discreto #re513Btn visível sem sobreposição ' + JSON.stringify({ rect: freeHud.reRect, hits: freeHud.reHits }));

    // =========================================================================
    // 3. BOTÃO DE REPOSICIONAR / DESTRAVAR CARRO NA CORRIDA (FESTIVAL + AUTÓDROMO)
    // =========================================================================
    // 3a. Festival (corridas508)
    await ev(() => { MBD.nov().get('corridas').startRace('orla'); MBD.sim(10, 1 / 30); });
    await sleep(600);
    // Simula carro batido/torto fora da pista no meio da corrida com tempo já correndo
    const festBefore = await ev(() => {
      const C = MBD.nov().get('corridas');
      C.active.t = 14.5;
      const v = MBD.nov().get('re513').G.player.vehicle;
      v.place(286, 260, 1.9); v.vx = 5; v.vz = -4; v.roll = 0.35; v.pitch = 0.25;
      MBD.sim(3, 1 / 30);
      return { active: !!C.active, t: C.active.t, cpIdx: C.active.cpIdx, x: v.x, z: v.z, h: v.h };
    });
    const festHud1 = await checkHud(page);
    ok(festHud1.reVisible && festHud1.rmVisible && festHud1.reHits.length === 0,
      VP + 'Festival: #re513Btn e #rm512Btn visíveis sem sobreposição ' + JSON.stringify({ reRect: festHud1.reRect, reHits: festHud1.reHits }));

    // Clica em #re513Btn -> carro volta alinhado na pista e corrida CONTINUA com tempo e checkpoint preservados!
    await page.click('#re513Btn');
    await sleep(300);
    const festAfter = await ev(() => {
      MBD.sim(4, 1 / 30);
      const C = MBD.nov().get('corridas');
      const v = MBD.nov().get('re513').G.player.vehicle;
      const pts = C.active.race.pts;
      const p0 = pts[C.active.cpIdx - 1], p1 = pts[C.active.cpIdx];
      const expectedH = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]);
      let diff = Math.abs(v.h - expectedH);
      while (diff > Math.PI) diff = Math.abs(diff - Math.PI * 2);
      return {
        active: !!C.active, t: +C.active.t.toFixed(1), cpIdx: C.active.cpIdx,
        x: +v.x.toFixed(1), z: +v.z.toFixed(1), hDiff: +diff.toFixed(3),
        spd: +v.speed.toFixed(2), roll: +Math.abs(v.roll).toFixed(3),
      };
    });
    ok(festAfter.active && festAfter.t >= 14.5 && festAfter.cpIdx === festBefore.cpIdx && festAfter.hDiff < 0.25 && festAfter.roll < 0.05 && Math.abs(festAfter.x - 300) < 6,
      VP + 'Festival: #re513Btn reposiciona alinhado na pista mantendo corrida ativa ' + JSON.stringify(festAfter));

    // Abre menu #rm512 e verifica opção "🚗 Reposicionar carro" + zero sobreposição
    await page.click('#rm512Btn');
    await sleep(350);
    const festMenu = await checkHud(page);
    ok(festMenu.rmMenuOpen && festMenu.rmMenuHits.length === 0 && festMenu.reHits.length === 0 && /Reposicionar carro/.test(festMenu.rmMenuText) && /Reiniciar corrida/.test(festMenu.rmMenuText) && /Desistir da corrida/.test(festMenu.rmMenuText),
      VP + 'Festival: menu #rm512 aberto com Reposicionar/Reiniciar/Desistir sem sobreposição ' + JSON.stringify({ menuHits: festMenu.rmMenuHits, reHits: festMenu.reHits, text: festMenu.rmMenuText }));

    if (SHOTS && W === 1280 && H === 720 && !FORCE_TOUCH) {
      await sleep(300);
      await page.screenshot({ path: SHOTS + '/126-destravar-carro-corrida.png' });
      console.log('SHOT ' + SHOTS + '/126-destravar-carro-corrida.png');
    }

    // Testa clique na opção #rm512Unstuck dentro do menu
    await page.click('#rm512Unstuck');
    await sleep(300);
    const afterMenuUnstuck = await ev(() => {
      const C = MBD.nov().get('corridas');
      return { active: !!C.active, menuHidden: document.getElementById('rm512Menu').hidden, count: MBD.nov().get('re513').count };
    });
    ok(afterMenuUnstuck.active && afterMenuUnstuck.menuHidden && afterMenuUnstuck.count >= 2,
      VP + 'Festival: opção #rm512Unstuck no menu reposiciona e fecha menu mantendo corrida ' + JSON.stringify(afterMenuUnstuck));

    // Testa atalho de teclado R enquanto dirige
    const beforeKeyR = await ev(() => MBD.nov().get('re513').count);
    await page.keyboard.press('KeyR');
    await sleep(250);
    const afterKeyR = await ev(() => ({ count: MBD.nov().get('re513').count, active: !!MBD.nov().get('corridas').active }));
    ok(afterKeyR.count === beforeKeyR + 1 && afterKeyR.active,
      VP + 'Atalho de teclado R reposiciona o carro sem encerrar corrida ' + JSON.stringify({ beforeKeyR, afterKeyR }));

    // Encerra Festival
    await ev(() => { MBD.nov().get('corridas').stopRace('cancel'); MBD.sim(4, 1 / 30); });

    // 3b. Autódromo (G.race)
    const autOk = await ev(() => {
      const R = MBD.race && MBD.race();
      if (!R) return false;
      R.openMenu(); R.start('race'); MBD.sim(150, 1 / 30);
      R.t = 22.0; R.lap = 1;
      MBD.sim(6, 1 / 30);
      return true;
    });
    if (autOk) {
      await sleep(500);
      await page.click('#rm512Btn'); await sleep(300);
      const autMenu = await checkHud(page);
      ok(autMenu.rmMenuOpen && autMenu.rmMenuHits.length === 0 && autMenu.reHits.length === 0,
        VP + 'Autódromo: menu com Reposicionar e #re513Btn sem sobreposição ' + JSON.stringify({ menuHits: autMenu.rmMenuHits, reHits: autMenu.reHits }));
      await page.click('#rm512Unstuck'); await sleep(300);
      const autAfter = await ev(() => {
        const R = MBD.race();
        return { active: R.active, t: +R.t.toFixed(1), lap: R.lap, count: MBD.nov().get('re513').count, roll: +(R.car ? Math.abs(R.car.roll) : 0).toFixed(3) };
      });
      ok(autAfter.active && autAfter.t >= 22 && autAfter.lap === 1 && autAfter.count >= 4 && autAfter.roll < 0.05,
        VP + 'Autódromo: Reposicionar carro mantém volta e tempo intactos ' + JSON.stringify(autAfter));
      await ev(() => { MBD.race().leave(); MBD.sim(4, 1 / 30); });
    } else ok(false, VP + 'MBD.race indisponível');

    ok(errs.length === 0, VP + 'Zero erros de console/página ' + JSON.stringify(errs));
  } finally {
    await b.close();
  }
  console.log(fails.length ? ('FAILS(' + fails.length + '): ' + fails.join(' | ')) : 'ALL OK');
  process.exit(fails.length ? 1 : 0);
})();
