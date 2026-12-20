// t521 (ACDM-25 — t513u + t520u):
// Garagem Completa de Tunagem 3D (celular + portal 3D), compras com saldo $, melhorias reais de física,
// personalização 3D (aerofólio, rodas, body kit, escapamento, neon, vidro fumê, pintura especial, adesivo procedural),
// Nitro Máximo Nível 4 (chama forte + estouros de escapamento esportivo pops & bangs),
// persistência + anti-adulteração em localStorage, zero sobreposição HUD e zero erros.
// Uso: PORT=8821 node test/t521.js [W H tag]   (SHOTS=/workspace/t495/email salva 149 e 150 em 1280x720)
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 8821;
const KEYP = process.env.KEYP || 'mbd';
const STORE_KEY = KEYP + '-tun521-v1';
const SHOTS = process.env.SHOTS || '';
const argW = +process.argv[2] || 0, argH = +process.argv[3] || 0, TAG = process.argv[4] || 'solara';
const VPS = argW && argH ? [[argW, argH]] : [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

async function runViewport(w, h) {
  const b = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'],
  });
  const page = await b.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error' && !/404|favicon|Failed to load resource|suno\.com|aguia-solar-som|ERR_/.test(m.text())) errs.push(m.text());
  });
  const touch = w < 900;
  await page.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 });
  await page.evaluate((K, SK) => {
    localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 }));
    localStorage.removeItem(SK);
  }, KEYP, STORE_KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { if (MBD.home && MBD.home() && MBD.home().data) MBD.home().data.intro = true; });
  await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("tunagem521")', { timeout: 120000 });
  await sleep(600);

  const label = TAG + ' ' + w + 'x' + h;

  // 1. Garantir carro esportivo para o jogador e abrir Garagem pelo celular
  const phoneRes = await page.evaluate(() => {
    const T = MBD.nov().get('tunagem521');
    // Entrar no carro do jogador / esportivo
    const vs = MBD.vehicles ? MBD.vehicles() : [];
    const car = MBD.sigCar || vs.find(v => v && v.spec && !v.spec.boat && v.type !== 'moto');
    if (car && MBD.enterCar) MBD.enterCar(car);
    // Abrir celular via UI
    const uiBtn = document.getElementById('btnPhone') || document.querySelector('[data-act="phone"]');
    if (uiBtn) uiBtn.click();
    else if (T.G && T.G.ui && T.G.ui.openPhone) T.G.ui.openPhone();
    const appBtn = document.querySelector('#phBody .apps [data-p="tun521"]');
    const hasAppBtn = !!appBtn;
    if (appBtn) appBtn.click();
    const st = T.getDebugState();
    const topEl = document.getElementById('tun521Top');
    const panEl = document.getElementById('tun521Panel');
    const rTop = topEl ? topEl.getBoundingClientRect() : null;
    const rPan = panEl ? panEl.getBoundingClientRect() : null;
    const overlap = !!(rTop && rPan && !(rTop.right <= rPan.left || rTop.left >= rPan.right || rTop.bottom <= rPan.top || rTop.top >= rPan.bottom));
    return { hasAppBtn, open: st.open, portalBuilt: st.portalBuilt, overlap, brandName: st.brandName };
  });
  ok(phoneRes.hasAppBtn, label + ': app Garagem Tunagem presente no celular');
  ok(phoneRes.open, label + ': Garagem 3D abre pelo celular');
  ok(phoneRes.portalBuilt, label + ': Portal 3D da oficina construído na cidade');
  ok(!phoneRes.overlap, label + ': sem sobreposição entre topo e painel da garagem');

  // 2. Medir velocidade/aceleração base vs após Motor L4 + Turbo L4 + desconto de saldo $
  const perfRes = await page.evaluate(() => {
    const T = MBD.nov().get('tunagem521');
    const G = T.G;
    const v = G.player.vehicle || T._resolvePlayerCar(true);
    // Colocar carro em pista reta limpa para teste determinístico de aceleração
    v.place(306.3, -120, 0);
    v.vx = 0; v.vz = 0; v.vf = 0;
    for (let i = 0; i < 40; i++) v.drive(0.05, { x: 0, y: 1, nitro: false }, [], i * 0.05);
    const baseSpeed = v.speed;

    // Testar bloqueio com saldo insuficiente ($10)
    G.save.money = 10;
    if (G.ui && G.ui.stats) G.ui.stats(G.save.money, G.save.followers);
    const failBuy = T.buyPerf('motor');
    const moneyAfterFail = G.save.money;

    // Dar prêmio de corridas ($25.000) e comprar Motor L4, Turbo L4, Freios L2, Suspensão L2, Pneus L2, Nitro L4
    G.addMoney(25000);
    const startMoney = G.save.money;
    let totalSpent = 0;
    const buyN = (id, n) => {
      for (let i = 0; i < n; i++) {
        const r = T.buyPerf(id);
        if (r.ok) totalSpent += r.price;
      }
    };
    buyN('motor', 4);
    buyN('turbo', 4);
    buyN('freios', 2);
    buyN('suspensao', 2);
    buyN('pneus', 2);
    buyN('nitro', 4);
    const afterMoney = G.save.money;

    // Re-medir aceleração na mesma reta com Motor L4 + Turbo L4
    v.place(306.3, -120, 0);
    v.vx = 0; v.vz = 0; v.vf = 0;
    for (let i = 0; i < 40; i++) v.drive(0.05, { x: 0, y: 1, nitro: false }, [], i * 0.05);
    const tunedSpeed = v.speed;

    const st = T.getDebugState();
    return {
      baseSpeed: +baseSpeed.toFixed(2),
      tunedSpeed: +tunedSpeed.toFixed(2),
      failBuyOk: failBuy.ok,
      moneyAfterFail,
      startMoney,
      afterMoney,
      totalSpent,
      perf: st.perf,
      stats: st.stats,
    };
  });
  ok(!perfRes.failBuyOk && perfRes.moneyAfterFail >= 0, label + ': bloqueia compra sem saldo e impede saldo negativo');
  ok(perfRes.startMoney - perfRes.afterMoney === perfRes.totalSpent && perfRes.totalSpent > 0, label + ': desconta exatamente o valor gasto do saldo $ (' + perfRes.totalSpent + ')');
  ok(perfRes.perf.motor === 4 && perfRes.perf.turbo === 4 && perfRes.perf.nitro === 4, label + ': upgrades de desempenho aplicados até Nível 4 (Nitro Máximo)');
  ok(perfRes.tunedSpeed > perfRes.baseSpeed * 1.15, label + ': aumento real de velocidade/aceleração (' + perfRes.baseSpeed + ' -> ' + perfRes.tunedSpeed + ')');

  // 3. Personalização Visual 3D completa + adesivo procedural
  const visRes = await page.evaluate(() => {
    const T = MBD.nov().get('tunagem521');
    T.buyOrEquipVisual('spoiler', 'solar_cyber');
    T.buyOrEquipVisual('wheel', 'solar_gold');
    T.buyOrEquipVisual('bodykit', 'hyper_full');
    T.buyOrEquipVisual('exhaust', 'titanium_blue');
    T.buyOrEquipVisual('neon', 'cyan');
    T.buyOrEquipVisual('tint', 'dark');
    T.buyOrEquipVisual('paint', 'chrome');
    T.buyOrEquipVisual('color', 'solara_blue');
    T.buyOrEquipVisual('decal', 'flames');
    T.openGarage();
    return T.getDebugState();
  });
  const hasPart = p => visRes.parts.some(n => n.includes(p));
  ok(hasPart('tun_spoiler_solar_cyber'), label + ': aerofólio 3D equipado na malha');
  ok(visRes.wheelOverlays === 4, label + ': 4 rodas/aros 3D aplicados (' + visRes.wheelOverlays + ')');
  ok(hasPart('tun_splitter') && hasPart('tun_skirts') && hasPart('tun_diffuser') && hasPart('tun_scoop'), label + ': body kit 3D completo (splitter, saias, difusor, capô scoop)');
  ok(hasPart('tun_exhaust_titanium_blue') && visRes.flameCount === 4, label + ': escapamento 3D Quádruplo Titânio Azul com 4 ponteiras');
  ok(hasPart('tun_neon_cyan'), label + ': neon underbody glow 3D aplicado');
  ok(hasPart('tun_decal_flames'), label + ': adesivo/vinil procedural 3D aplicado');

  // Print 149 em 1280x720: Garagem 3D aberta com carro tunado
  if (SHOTS && w === 1280 && h === 720) {
    await sleep(500);
    await page.screenshot({ path: path.join(SHOTS, '149-garagem-tunagem-3d.png') });
    console.log('SHOT 149-garagem-tunagem-3d.png salvo');
  }

  // 4. Testar Nitro Máximo Nível 4 (chama forte + estouros pops & bangs ao desacelerar/terminar)
  const nitroRes = await page.evaluate(async () => {
    const T = MBD.nov().get('tunagem521');
    T.closeGarage();
    const G = T.G;
    const v = G.player.vehicle || T._resolvePlayerCar(true);
    v.place(306.3, -120, 0);
    v.nitro = 1.0;
    v.vx = 0; v.vz = 15; v.vf = 15;
    // Acelerar com Super Nitro por ~0.6s
    for (let i = 0; i < 12; i++) {
      v.drive(0.05, { x: 0, y: 1, nitro: true }, [], i * 0.05);
      v.sync(0.05);
    }
    const midState = {
      boosting: !!v.boosting,
      superFlameActive: T._superFlameActive,
      flameMaxScale: +T._flameMaxScale.toFixed(2),
      rearLightOn: !!(v._tun521RearLight && v._tun521RearLight.visible && v._tun521RearLight.intensity > 2),
    };
    return midState;
  });
  ok(nitroRes.boosting && nitroRes.superFlameActive && nitroRes.flameMaxScale >= 2.0, label + ': Nitro Máximo ativa chama reforçada (' + nitroRes.flameMaxScale + 'x)');
  ok(nitroRes.rearLightOn, label + ': iluminação dinâmica traseira ativa durante Super Nitro');

  // Print 150 em 1280x720: Carro em ação com chama máxima / estouro no escapamento
  if (SHOTS && w === 1280 && h === 720) {
    await page.keyboard.down('KeyW');
    await page.keyboard.down('ShiftLeft');
    await page.evaluate(() => {
      const T = MBD.nov().get('tunagem521');
      const G = T.G;
      const v = G.player.vehicle || T._resolvePlayerCar(true);
      v.place(301, -240, 0);
      v.vx = 0; v.vz = 32; v.vf = 32;
      const rx = document.querySelector('#re513 button, #re513X, .c508X'); if (rx) rx.click();
      v.nitro = 0.9;
      v.boosting = true;
      v._tun521PopUntil = performance.now() + 2500;
      T.triggerBackfireSequence(v, 3);
      v.sync(0.016);
    });
    await sleep(220);
    await page.screenshot({ path: path.join(SHOTS, '150-nitro-maximo-chama-estouro.png') });
    await page.keyboard.up('ShiftLeft');
    await page.keyboard.up('KeyW');
    console.log('SHOT 150-nitro-maximo-chama-estouro.png salvo');
  }

  // Soltar o nitro e confirmar disparo automático de 2–4 estouros (pops & bangs)
  const popRes = await page.evaluate(async () => {
    const T = MBD.nov().get('tunagem521');
    const G = T.G;
    const v = G.player.vehicle || T._resolvePlayerCar(true);
    const beforePops = T._backfireCount;
    const beforeAudio = T._audioPopsPlayed;
    // Simular uso e soltura do Super Nitro em pista livre
    v.place(306.3, -120, 0);
    v.nitro = 0.9;
    v.vx = 0; v.vz = 22; v.vf = 22;
    for (let i = 0; i < 6; i++) v.drive(0.05, { x: 0, y: 1, nitro: true }, [], i * 0.05);
    // Soltar nitro / desacelerar
    v.drive(0.05, { x: 0, y: 0, nitro: false }, [], 0.4);
    // Esperar a fila de 2-4 estouros ser disparada pelo loop de update (garante drenagem mesmo sob SwiftShader)
    for (let k = 0; k < 16; k++) {
      await new Promise(r => setTimeout(r, 55));
      T.update(0.05, k * 0.05);
    }
    return {
      addedPops: T._backfireCount - beforePops,
      addedAudio: T._audioPopsPlayed - beforeAudio,
    };
  });
  ok(popRes.addedPops >= 2 && popRes.addedAudio >= 2, label + ': estouros de escapamento pops & bangs disparados ao soltar Super Nitro (' + popRes.addedPops + ' estouros)');

  // 5. Persistência + Rejeição de adulteração em localStorage
  const secRes = await page.evaluate((SK) => {
    const T = MBD.nov().get('tunagem521');
    const okReload = T.reloadFromStorage();
    const savedMotor = T.getDebugState().perf.motor;
    const savedSpoiler = T.getDebugState().vis.spoiler;

    // Adulterar localStorage com nível forjado (99) e assinatura inválida
    localStorage.setItem(SK, JSON.stringify({
      v: 1,
      cars: { sport: { perf: { motor: 99, turbo: 4, freios: 4, suspensao: 4, pneus: 4, nitro: 4 }, vis: { spoiler: 'solar_cyber' }, owned: [] } },
      sig: 'deadbeef'
    }));
    const tamperOk = T.reloadFromStorage();
    const afterTamper = T.getDebugState();
    return { okReload, savedMotor, savedSpoiler, tamperOk, tamperRejected: afterTamper.tamperRejected, resetMotor: afterTamper.perf.motor };
  }, STORE_KEY);
  ok(secRes.okReload && secRes.savedMotor === 4 && secRes.savedSpoiler === 'solar_cyber', label + ': persistência válida em localStorage preservada');
  ok(!secRes.tamperOk && secRes.tamperRejected && secRes.resetMotor === 0, label + ': adulteração em localStorage detectada e rejeitada');

  // 6. Zero erros de console/página + zero innerHTML no módulo
  ok(errs.length === 0, label + ': zero erros de console/página' + (errs.length ? ' (' + errs.slice(0, 2).join('; ') + ')' : ''));

  await b.close();
}

(async () => {
  // Verificação estática: zero innerHTML / eval no tunagem521.js
  const srcPath = path.resolve(__dirname, '../src/tunagem521.js');
  const srcText = fs.readFileSync(srcPath, 'utf8');
  ok(!/innerHTML|eval\(|new Function/.test(srcText), TAG + ': código tunagem521.js livre de innerHTML/eval/Function');

  for (const [w, h] of VPS) {
    await runViewport(w, h);
  }
  console.log('\n=== RESULTADO t521 (' + TAG + '): ' + (fails.length === 0 ? 'PASS' : 'FAIL (' + fails.length + ')') + ' ===');
  if (fails.length) process.exit(1);
})();
