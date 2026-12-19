// t511: 6 lojas 3D integradas diretamente nas fachadas térreas de prédios existentes com acesso a pé,
// interior 3D completo (balcão, produtos temáticos, atendente e clientes), compra no balcão e saída limpa.
const puppeteer = require('puppeteer-core');
const PORT = process.env.PORT || 8818, KEY = process.env.KEYP || 'mbd', SHOTS = process.env.SHOTS || '';
const W = +process.argv[2] || 1280, H = +process.argv[3] || 720, TAG = process.argv[4] || 'solara';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

const FORBIDDEN = /\b(starbucks|apple|nike|adidas|zara|gucci|prada|samsung|sony|mcdonalds|burger king|subway|walmart|amazon|ikea|sephora|h&m|uniqlo|rolex|chanel)\b/i;

(async () => {
  const b = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader']
  });
  const page = await b.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const touch = W < 900;
  await page.setViewport({ width: W, height: H, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 });
  await page.evaluate((K) => localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })), KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { MBD.home().data.intro = true; });
  await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("lojas511")', { timeout: 240000 });
  const novErrs = await page.evaluate(() => MBD.nov().errs || []);
  if (novErrs.length) console.log('NOV ERRS:', novErrs);
  await page.waitForFunction('MBD.nov().get("lojas511").built', { timeout: 240000 });
  await sleep(300);
  const ev = (f, ...a) => page.evaluate(f, ...a);

  // 1. Verificar as 6 lojas construídas, integradas às fachadas dos prédios, sem flutuar, sem invadir pista e sem marcas proibidas
  const inf = await ev((forbSrc) => {
    const forb = new RegExp(forbSrc, 'i');
    const L = MBD.nov().get('lojas511');
    const i = L.info();
    let badBrand = 0, onRoad = 0, floating = 0, badAttach = 0;
    for (const s of i.shops) {
      if (forb.test(s.name)) badBrand++;
      if (s.onRoad) onRoad++;
      if (s.y < -0.05 || s.y > 2.0) floating++;
      const expWx = s.bldg.cx + Math.sin(s.bldg.ry) * (s.bldg.d / 2);
      const expWz = s.bldg.cz + Math.cos(s.bldg.ry) * (s.bldg.d / 2);
      if (Math.hypot(s.wx - expWx, s.wz - expWz) > 0.1) badAttach++;
    }
    return { built: i.built, count: i.count, badBrand, onRoad, floating, badAttach, names: i.shops.map(s => s.name), shops: i.shops };
  }, FORBIDDEN.source);
  ok(inf.built && inf.count === 6 && inf.badBrand === 0 && inf.onRoad === 0 && inf.floating === 0 && inf.badAttach === 0,
    '6 lojas integradas em prédios reais sem flutuar, sem bloquear pista e sem marcas proibidas ' + JSON.stringify({ count: inf.count, badBrand: inf.badBrand, onRoad: inf.onRoad, floating: inf.floating, badAttach: inf.badAttach, names: inf.names }));

  // 2. Aproximação a pé na porta da Loja 1 (Café) -> prompt de entrada aparece
  const shop1 = inf.shops[0];
  const near1 = await ev((s) => {
    if (MBD.state.inVehicle) MBD.leaveCar(true);
    // Posiciona na calçada a ~2.8 m da porta, olhando para a fachada da loja
    const fx = Math.sin(s.ry), fz = Math.cos(s.ry);
    const px = s.wx + fx * 3.8, pz = s.wz + fz * 3.8;
    const h = Math.atan2(-fx, -fz);
    MBD.teleport(px, pz, h);
    MBD.sim(12, 1 / 30);
    const pr = document.getElementById('loja511Prompt');
    return { visible: !!(pr && !pr.hidden), text: pr ? pr.textContent : '' };
  }, shop1);
  ok(near1.visible && near1.text.includes('Entrar em') && near1.text.includes(shop1.name),
    'prompt de entrada aparece na calçada da loja 1 ' + JSON.stringify(near1));

  await ev(() => MBD.sim(8, 1 / 30));
  await sleep(500);
  if (SHOTS && TAG === 'solara') {
    await page.screenshot({ path: SHOTS + '/120-lojas-3d-fachada-predio.png' });
  }

  // 3. Entrar na Loja 1 clicando no prompt -> caminhar no interior 3D -> verificar balcão, produtos, NPCs, botão Sair sem sobrepor rosto
  await page.click('#loja511Prompt');
  await ev(() => { MBD.sim(10, 1 / 30); });
  const in1Start = await ev(() => {
    const L = MBD.nov().get('lojas511');
    const ii = L.interiorInfo();
    const ex = document.getElementById('loja511Exit');
    const er = ex ? ex.getBoundingClientRect() : null;
    const head = MBD.nov().get('hud') && MBD.nov().get('hud').head ? MBD.nov().get('hud').head() : null;
    const overlapFace = !!(er && head && !(er.right < head.left || er.left > head.right || er.bottom < head.top || er.top > head.bottom));
    return { ii, exitTxt: ex ? ex.textContent : '', overlapFace };
  });
  ok(in1Start.ii.active && in1Start.ii.counterCount >= 1 && in1Start.ii.propCount >= 6 &&
     in1Start.ii.npcCount >= 3 && in1Start.ii.exitBtnVisible && /Sair da loja/.test(in1Start.exitTxt) && !in1Start.overlapFace,
    'interior 3D da loja 1 com balcão, produtos, NPCs e botão Sair sem cobrir o rosto ' + JSON.stringify(in1Start));

  // Caminhar livremente dentro da loja 1 até perto do balcão
  await page.keyboard.down('KeyW');
  await ev(() => { MBD.sim(35, 1 / 30); });
  await page.keyboard.up('KeyW');
  const walk1 = await ev((p0) => {
    const L = MBD.nov().get('lojas511');
    const ii = L.interiorInfo();
    const dist = Math.hypot(ii.playerLocal.x - p0.x, ii.playerLocal.z - p0.z);
    return { dist: +dist.toFixed(2), nearCounter: ii.nearCounter, cardVisible: ii.cardVisible, pos: ii.playerLocal };
  }, in1Start.ii.playerLocal);
  ok(walk1.dist > 1.8 && walk1.nearCounter && walk1.cardVisible,
    'caminhada livre dentro da loja 1 até o balcão com menu de itens ' + JSON.stringify(walk1));

  await sleep(250);
  if (SHOTS && TAG === 'solara') {
    await page.screenshot({ path: SHOTS + '/121-loja-3d-interior-cafe.png' });
  }

  // Interagir no balcão (comprar 1º item)
  const buy1 = await ev(() => {
    const V = MBD.nov().get('vida');
    if (V && V.add) V.add(25, 't511-test');
    const btn = document.querySelector('#loja511Card button');
    if (btn) btn.click();
    MBD.sim(6, 1 / 30);
    return { clicked: !!btn };
  });
  ok(buy1.clicked, 'interação de compra no balcão da loja 1 sem erros');

  // 4. Sair da loja 1 pelo botão "✕ Sair da loja" -> retorna para a calçada em frente ao prédio
  await page.click('#loja511Exit');
  const out1 = await ev((s) => {
    MBD.sim(8, 1 / 30);
    const L = MBD.nov().get('lojas511');
    const ii = L.interiorInfo();
    const distExit = Math.hypot(MBD.state.x - s.exitX, MBD.state.z - s.exitZ);
    return { active: ii.active, exitBtnVisible: ii.exitBtnVisible, distExit: +distExit.toFixed(2) };
  }, shop1);
  ok(!out1.active && !out1.exitBtnVisible && out1.distExit < 1.5,
    'saída da loja 1 devolve jogador à calçada em frente ao prédio ' + JSON.stringify(out1));

  // 5. Testar Loja 2 diferente (Surf / Galeria Holo) -> aproximação, entrada, caminhada, screenshot e saída por Esc
  const shop2 = inf.shops.find(s => s.kind === 'surf') || inf.shops[1];
  const near2 = await ev((s) => {
    const fx = Math.sin(s.ry), fz = Math.cos(s.ry);
    MBD.teleport(s.wx + fx * 3.4, s.wz + fz * 3.4, Math.atan2(-fx, -fz));
    MBD.sim(10, 1 / 30);
    const pr = document.getElementById('loja511Prompt');
    return { visible: !!(pr && !pr.hidden), text: pr ? pr.textContent : '' };
  }, shop2);
  ok(near2.visible && near2.text.includes(shop2.name), 'prompt de entrada aparece na loja 2 ' + JSON.stringify(near2));

  await page.click('#loja511Prompt');
  await ev(() => { MBD.sim(10, 1 / 30); });
  await page.keyboard.down('KeyW');
  await page.keyboard.down('KeyD');
  await ev(() => { MBD.sim(26, 1 / 30); });
  await page.keyboard.up('KeyW');
  await page.keyboard.up('KeyD');
  const in2 = await ev(() => MBD.nov().get('lojas511').interiorInfo());
  ok(in2.active && in2.shopId === shop2.id && in2.propCount >= 6 && in2.npcCount >= 3,
    'interior 3D da loja 2 ativo com móveis/produtos e NPCs ' + JSON.stringify(in2));

  await sleep(250);
  if (SHOTS && TAG === 'solara') {
    await page.screenshot({ path: SHOTS + '/122-loja-3d-interior-surf-tech.png' });
  }

  // Saída via tecla Escape
  await page.keyboard.press('Escape');
  const out2 = await ev((s) => {
    MBD.sim(8, 1 / 30);
    const ii = MBD.nov().get('lojas511').interiorInfo();
    return { active: ii.active, distExit: +Math.hypot(MBD.state.x - s.exitX, MBD.state.z - s.exitZ).toFixed(2) };
  }, shop2);
  ok(!out2.active && out2.distExit < 1.5, 'saída da loja 2 via Esc devolve jogador à calçada ' + JSON.stringify(out2));

  // 6. Zero erros de console/página/módulo
  ok(errs.length === 0 && novErrs.length === 0, 'zero erros de console/página ' + JSON.stringify({ errs, novErrs }));

  await b.close();
  if (fails.length) { console.error('FAILS:', fails); process.exit(1); }
  console.log('ALL PASS t511 (' + TAG + ')');
})().catch(e => { console.error(e); process.exit(1); });
