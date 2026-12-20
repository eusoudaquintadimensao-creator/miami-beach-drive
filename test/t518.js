// t518 (t511u): lojas 3D walk-in na Orla (frente para a praia/calçadão), interior mobiliado,
// NPCs animados (atendente + clientes sentados comendo/interagindo), compra/refeição (vida489.eat),
// bloqueio de carros na porta, zero sobreposição na HUD e zero erros em 1280x720, 390x844 e 844x390.
// Uso: PORT=8818 node test/t518.js [W H tag]   (SHOTS=/workspace/t495/email salva 143 e 144 em 1280x720)
const puppeteer = require('puppeteer-core');
const path = require('path');
const PORT = process.env.PORT || 8818, KEY = process.env.KEYP || 'mbd', SHOTS = process.env.SHOTS || '';
const argW = +process.argv[2] || 0, argH = +process.argv[3] || 0, TAG = process.argv[4] || 'solara';
const VPS = argW && argH ? [[argW, argH]] : [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

async function launch(w, h) {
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
  await page.evaluate((K) => { localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })); }, KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { if (MBD.home && MBD.home() && MBD.home().data) MBD.home().data.intro = true; });
  await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("lojasOrla518") && MBD.nov().get("vida")', { timeout: 240000 });
  await sleep(1200);
  return { b, page, errs };
}

(async () => {
  for (const [W, H] of VPS) {
    const VP = '[' + TAG + ' ' + W + 'x' + H + '] ';
    const { b, page, errs } = await launch(W, H);
    const ev = (fn, ...a) => page.evaluate(fn, ...a);

    // 1. Verificar todas as 5 lojas na Orla (construir todas, mobília, NPCs)
    const r1 = await ev(() => {
      const G = window.__G, L = MBD.nov().get('lojasOrla518'), cam = MBD.cam();
      for (const s of L.shops) L.build(s);
      L.update(0.05, 1.0, cam);
      return L.info();
    });
    ok(r1.total >= 5, VP + 'pelo menos 5 lojas na Orla (' + r1.total + ')');
    ok(r1.built === r1.total, VP + 'todas as lojas construídas (' + r1.built + '/' + r1.total + ')');
    ok(r1.shops.every(s => s.furniture >= 25), VP + 'todas com interior mobiliado completo (min=' + Math.min(...r1.shops.map(s => s.furniture)) + ')');
    ok(r1.shops.every(s => s.npcs >= 5), VP + 'todas com 5+ NPCs dentro (atendente + clientes sentados)');

    // 2. Avatar entra caminhando pela porta aberta, circula no interior, come no balcão (energia -> 100%) e sai caminhando
    const r2 = await ev(() => {
      const G = window.__G, L = MBD.nov().get('lojasOrla518'), V = MBD.nov().get('vida'), p = G.player, cam = MBD.cam();
      if (p.vehicle) G.toggleVehicle && G.toggleVehicle();
      const s = L.shops[0]; // Brisa Solar Café / Cyber Brisa Café
      // Começar do lado de fora no calçadão, voltado para a porta (+x)
      G.teleport(s.outsideX, s.outsideZ, Math.PI / 2);
      L.update(0.05, 1.1, cam);
      const beforeInside = L.here ? L.here.id : null;

      // Caminhar passo a passo através da porta aberta (+x) usando a física/colisão real do avatar
      const walkTo = (tx, tz, steps) => {
        for (let i = 0; i < steps; i++) {
          const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
          if (d < 0.25) break;
          const step = Math.min(0.32, d);
          p.x += (dx / d) * step; p.z += (dz / d) * step;
          if (G.collidePlayer) G.collidePlayer();
          else if (window.__collide) window.__collide(p, 0.36, false, p.y);
          L.update(0.05, 1.2 + i * 0.05, cam);
        }
      };
      walkTo(s.x, s.z, 40);
      const inCenter = { here: L.here ? L.here.id : null, x: +p.x.toFixed(2), z: +p.z.toFixed(2), roofVisible: !!(s.roof && s.roof.visible) };

      // Circular pelo interior (lado esquerdo -> frente do balcão -> lado direito)
      walkTo(s.x + 1.5, s.z - 2.0, 20);
      const atCounter = { here: L.here ? L.here.id : null, x: +p.x.toFixed(2), z: +p.z.toFixed(2) };
      walkTo(s.x - 1.0, s.z + 2.0, 20);
      const afterWalk = { here: L.here ? L.here.id : null, x: +p.x.toFixed(2), z: +p.z.toFixed(2) };

      // Baixar energia e comer no balcão (buy(0) -> vida489.eat -> 100%)
      V.st.e = 22; V.st.sat = 0; V.st.fed = 0;
      const bought = L.buy(0);
      const energyAfter = Math.round(V.st.e);

      // Checar sobreposição do cartão da loja com a viewport e elementos da HUD
      const card = document.getElementById('lojaOrla518Card');
      const cr = card && !card.hidden ? card.getBoundingClientRect() : null;
      const overlaps = [];
      if (cr) {
        const ids = ['vida489Hud', 'minimap', 'btnAct', 'btnVeh', 'joy'];
        for (const id of ids) {
          const el = document.getElementById(id);
          if (!el) continue;
          const st = getComputedStyle(el);
          if (st.display === 'none' || st.visibility === 'hidden' || el.hidden) continue;
          const r = el.getBoundingClientRect();
          if (r.width < 2 || r.height < 2) continue;
          const ox = Math.min(cr.right, r.right) - Math.max(cr.left, r.left);
          const oy = Math.min(cr.bottom, r.bottom) - Math.max(cr.top, r.top);
          if (ox > 4 && oy > 4) overlaps.push(id);
        }
      }

      // Checar animação dos NPCs comendo ao longo do tempo
      const armSamples = [];
      for (let k = 0; k < 16; k++) {
        L.update(0.4, 3 + k * 0.4, cam);
        armSamples.push(s.npcs[1].lastArmR);
      }
      const armSpan = Math.max(...armSamples) - Math.min(...armSamples);

      // Sair caminhando de volta para o calçadão pela porta aberta
      walkTo(s.doorX, s.doorZ, 25);
      walkTo(s.outsideX, s.outsideZ, 25);
      const afterExit = { here: L.here ? L.here.id : null, x: +p.x.toFixed(2), z: +p.z.toFixed(2), roofVisible: !!(s.roof && s.roof.visible), cardHidden: !!(card && card.hidden) };

      // Testar bloqueio de carro na porta
      const fakeVeh = { x: s.doorX + 0.5, z: s.doorZ, speed: 12 };
      const origVeh = p.vehicle;
      p.vehicle = fakeVeh;
      L._keepCarsOut();
      const carPushedOut = fakeVeh.x < s.doorX - 1.2;
      p.vehicle = origVeh;

      return {
        beforeInside, inCenter, atCounter, afterWalk, bought, energyAfter, armSpan: +armSpan.toFixed(3),
        cardInBounds: !!(cr && cr.left >= 0 && cr.top >= 0 && cr.right <= innerWidth + 1 && cr.bottom <= innerHeight + 1),
        overlaps, afterExit, carPushedOut,
      };
    });

    ok(r2.beforeInside === null, VP + 'fora da loja inicialmente');
    ok(r2.inCenter.here === 'brisa518' && !r2.inCenter.roofVisible, VP + 'entrou caminhando pela porta aberta (teto oculto p/ câmera)');
    ok(r2.atCounter.here === 'brisa518' && r2.afterWalk.here === 'brisa518', VP + 'circulou no interior sem travar');
    ok(r2.bought && r2.energyAfter === 100, VP + 'comeu no balcão e energia subiu para 100% (' + r2.energyAfter + ')');
    ok(r2.armSpan > 0.4, VP + 'NPCs sentados animados comendo (amplitude braço=' + r2.armSpan + ' rad)');
    ok(r2.cardInBounds && r2.overlaps.length === 0, VP + 'HUD da loja dentro da tela e sem sobreposição (' + (r2.overlaps.join(',') || 'ok') + ')');
    ok(r2.afterExit.here === null && r2.afterExit.roofVisible && r2.afterExit.cardHidden, VP + 'saiu caminhando livremente (teto restaurado, card oculto)');
    ok(r2.carPushedOut, VP + 'carros bloqueados de entrar pela porta aberta');

    // 3. Capturar 2 prints limpos em 1280x720 quando SHOTS estiver definido
    if (SHOTS && W === 1280 && H === 720) {
      // Print 143: Fachada das lojas na Orla de frente para a praia/calçadão
      await ev(() => {
        const G = window.__G, L = MBD.nov().get('lojasOrla518'), cam = MBD.cam();
        if (G.env) { G.env.hour = 11.2; G.env.time = 11.2; }
        const s = L.shops[0];
        if (s.roof) s.roof.visible = true;
        G.teleport(s.outsideX - 2.5, s.outsideZ + 4.5, Math.PI / 2);
        L.update(0.05, 5.0, cam);
        G.pause = true;
        cam.position.set(s.doorX - 18.5, s.y + 4.6, s.z + 10.5);
        cam.lookAt(s.x, s.y + 3.0, s.z - 0.3);
        G.renderer.render(G.scene, cam);
      });
      await sleep(300);
      await page.screenshot({ path: path.join(SHOTS, '143-lojas-orla-fachada.png') });

      // Print 144: Interior 3D mobiliado com NPCs sentados comendo/interagindo
      await ev(() => {
        const G = window.__G, L = MBD.nov().get('lojasOrla518'), cam = MBD.cam();
        const s = L.shops[0];
        G.teleport(s.x - 1.2, s.z + 0.5, Math.PI / 2);
        L.update(0.05, 6.2, cam);
        if (s.roof) s.roof.visible = false;
        if (s.lightObj) s.lightObj.visible = true;
        G.pause = true;
        cam.position.set(s.doorX + 0.4, s.y + 3.4, s.z + 0.3);
        cam.lookAt(s.x + 2.2, s.y + 1.2, s.z - 2.0);
        G.renderer.render(G.scene, cam);
      });
      await sleep(300);
      await page.screenshot({ path: path.join(SHOTS, '144-loja-orla-interior-npcs.png') });
      console.log('SHOTS saved to ' + SHOTS);
    }

    ok(errs.length === 0, VP + 'zero erros de console/página (' + errs.length + ')' + (errs.length ? ': ' + errs.join(' | ') : ''));
    await b.close();
  }
  console.log((fails.length ? 'FAIL' : 'PASS') + ' t518 ' + TAG + ' (' + fails.length + ' fails)');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.log('FAIL t518', e.message); process.exit(1); });
