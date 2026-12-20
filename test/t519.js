// t519 (t512u): avatares jogáveis mais realistas + 4 Exo-Armaduras metálicas high-tech articuladas (Solara).
// Valida em 1280x720, 390x844 e 844x390: realismo no avatar normal, 4 armaduras articuladas, núcleo/visor/jet-boots,
// impulso no pulo, compatibilidade com carro, persistência + anti-adulteração no localStorage, volta ao Visual Normal,
// zero sobreposição na HUD e zero erros de console/página.
// Uso: PORT=8819 node test/t519.js [W H tag]   (SHOTS=/workspace/t495/email salva 145 e 146 em 1280x720)
const puppeteer = require('puppeteer-core');
const path = require('path');
const PORT = process.env.PORT || 8819;
const KEYP = process.env.KEYP || 'mbd';
const STORE_KEY = KEYP + '-exo519-v1';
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
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("armaduras519") && MBD.hero() && MBD.hero().rig && MBD.hero().rig.model', { timeout: 120000 });
  await sleep(600);

  const label = TAG + ' ' + w + 'x' + h;

  // 1. Realismo no Visual Normal
  const stNormal = await page.evaluate(() => MBD.nov().get('armaduras519').status());
  ok(stNormal.suitId === 'normal' && !stNormal.armorEquipped, label + ': inicia no Visual Normal');
  ok(stNormal.realismApplied && stNormal.realismMeshes >= 10 && stNormal.realismVisible, label + ': detalhes de realismo aplicados no avatar normal (' + stNormal.realismMeshes + ' malhas)');

  // Troca de avatar mantém realismo (ele -> ela)
  await page.evaluate(async () => {
    MBD.nov().get('armaduras519').G.setAvatar('ele');
    for (let i = 0; i < 40; i++) {
      if (MBD.hero().id === 'ele' && MBD.hero().rig && MBD.hero().rig.model) break;
      await new Promise(r => setTimeout(r, 100));
    }
  });
  await sleep(400);
  const stEle = await page.evaluate(() => MBD.nov().get('armaduras519').status());
  ok(stEle.avatarId === 'ele' && stEle.realismApplied && stEle.realismMeshes >= 10, label + ': realismo reaplicado ao trocar para avatar Ele');

  // Volta para Ela e tira print 145 (se 1280x720 e SHOTS)
  await page.evaluate(async () => {
    MBD.nov().get('armaduras519').G.setAvatar('ela');
    for (let i = 0; i < 40; i++) {
      if (MBD.hero().id === 'ela' && MBD.hero().rig && MBD.hero().rig.model) break;
      await new Promise(r => setTimeout(r, 100));
    }
    const G = MBD.nov().get('armaduras519').G;
    if (G.env) { G.env.hour = 15.2; G.env.speed = 0; }
    if (G.placeOnFoot) G.placeOnFoot(318, -148, 0);
    G.camYaw = Math.PI - 0.35; // câmera na frente 3/4 do avatar
    G.camPitch = 0.08;
    G.camZoom = 0.56;
  });
  await sleep(600);
  if (SHOTS && w === 1280 && h === 720) {
    await page.screenshot({ path: path.join(SHOTS, '145-avatar-realista.png') });
    console.log('SHOT 145-avatar-realista.png salvo');
  }

  // Mede impulso base do pulo no Visual Normal
  const jumpNormal = await page.evaluate(() => {
    const G = MBD.nov().get('armaduras519').G;
    return G.gifts && G.gifts.jumpV ? G.gifts.jumpV() : 0;
  });

  // 2. Equipar todas as 4 Exo-Armaduras metálicas articuladas
  const armorIds = ['aguia-rubi', 'titanio-solar', 'onix-prisma', 'cobalto-2088'];
  for (const id of armorIds) {
    await page.evaluate((aid) => MBD.nov().get('armaduras519').equip(aid, true), id);
    await sleep(250);
    const st = await page.evaluate(() => MBD.nov().get('armaduras519').status());
    ok(st.suitId === id && st.armorEquipped, label + ': armadura ' + id + ' equipada');
    ok(st.metalMeshes >= 20 && st.hasCore && st.hasVisor && st.hasJetBoots && st.hasBackJets && st.attachedBones.length >= 12,
      label + ': ' + id + ' geometria articulada completa (metal=' + st.metalMeshes + ', ossos=' + st.attachedBones.length + ')');
    ok(!st.realismVisible, label + ': ' + id + ' oculta detalhes faciais sob o capacete');
  }

  // Equipa Águia Rubi para teste de pulo, corrida, articulação e print 146
  await page.evaluate(() => MBD.nov().get('armaduras519').equip('aguia-rubi', true));
  await sleep(350);
  if (SHOTS && w === 1280 && h === 720) {
    await page.evaluate(() => {
      const G = MBD.nov().get('armaduras519').G;
      G.camYaw = Math.PI - 0.35;
      G.camPitch = 0.08;
      G.camZoom = 0.56;
    });
    await sleep(450);
    await page.screenshot({ path: path.join(SHOTS, '146-exo-armadura-metalica.png') });
    console.log('SHOT 146-exo-armadura-metalica.png salvo');
  }

  // Teste de impulso de pulo (jet-boots) e articulação em corrida
  const jumpArmor = await page.evaluate(() => {
    const G = MBD.nov().get('armaduras519').G;
    return G.gifts && G.gifts.jumpV ? G.gifts.jumpV() : 0;
  });
  ok(jumpArmor > jumpNormal * 1.35, label + ': impulso jet-boots ativo (' + jumpNormal.toFixed(2) + ' -> ' + jumpArmor.toFixed(2) + ')');

  // Testa articulação real dos braços/pernas durante corrida + pulo
  const artCheck = await page.evaluate(async () => {
    const G = MBD.nov().get('armaduras519').G;
    const model = MBD.hero().rig.model;
    const arm = model.getObjectByName('LowerArmL');
    const leg = model.getObjectByName('LowerLegR');
    const p0a = arm ? arm.getWorldPosition(model.position.clone().set(0,0,0)) : null;
    const p0l = leg ? leg.getWorldPosition(model.position.clone().set(0,0,0)) : null;
    // Simula corrida e pulo
    G.hero.pose('walk', 0.95, 0.25);
    model.updateMatrixWorld(true);
    const p1a = arm ? arm.getWorldPosition(model.position.clone().set(0,0,0)) : null;
    const p1l = leg ? leg.getWorldPosition(model.position.clone().set(0,0,0)) : null;
    const da = p0a && p1a ? p0a.distanceTo(p1a) : 0;
    const dl = p0l && p1l ? p0l.distanceTo(p1l) : 0;
    return { da, dl };
  });
  ok(artCheck.da > 0.01 || artCheck.dl > 0.01, label + ': braços/pernas articulam na corrida (dArm=' + artCheck.da.toFixed(3) + ', dLeg=' + artCheck.dl.toFixed(3) + ')');

  // Compatibilidade com entrar/sair de carro
  const carOk = await page.evaluate(() => {
    const G = MBD.nov().get('armaduras519').G;
    const v = G.vehicles && G.vehicles.find(x => x && !x.spec.air && !x.spec.boat);
    if (!v) return false;
    G.enterCar(v);
    const inCar = G.player.vehicle === v;
    G.leaveCar(true);
    const outCar = !G.player.vehicle;
    return inCar && outCar && MBD.nov().get('armaduras519').isArmorEquipped();
  });
  ok(carOk, label + ': compatível com entrar e sair de carro');

  // 3. Persistência no localStorage + validação contra adulteração
  const savedOk = await page.evaluate((SK) => {
    const raw = localStorage.getItem(SK);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && parsed.suit === 'aguia-rubi';
  }, STORE_KEY);
  ok(savedOk, label + ': armadura salva no localStorage');

  // Adulteração do localStorage + equip com payload malicioso
  const secOk = await page.evaluate((SK) => {
    const mod = MBD.nov().get('armaduras519');
    mod.equip('<img src=x onerror=alert(1)>', true);
    const afterBad = mod.get();
    localStorage.setItem(SK, '{"suit":"__proto__"}');
    const badCheck = mod.equip('inexistente_999', true);
    return afterBad === 'normal' && badCheck === 'normal';
  }, STORE_KEY);
  ok(secOk, label + ': validação anti-adulteração bloqueia IDs inválidos e volta ao normal');

  // 4. UI no celular do jogo (aba Avatar tem os 5 botões e volta ao Visual Normal)
  const uiRes = await page.evaluate(() => {
    const G = MBD.nov().get('armaduras519').G;
    G.ui.openPhone('avatar');
    const btns = [...document.querySelectorAll('#exo519Sec .exo519Btn')];
    const has5 = btns.length === 5;
    const cob = btns.find(b => b.dataset.exo === 'cobalto-2088');
    if (cob) cob.click();
    const afterClick = MBD.nov().get('armaduras519').get();
    const norm = [...document.querySelectorAll('#exo519Sec .exo519Btn')].find(b => b.dataset.exo === 'normal');
    if (norm) norm.click();
    const afterNorm = MBD.nov().get('armaduras519').status();
    G.ui.closePhone();
    return { has5, afterClick, normId: afterNorm.suitId, normRealism: afterNorm.realismVisible, normMetal: afterNorm.metalMeshes };
  });
  ok(uiRes.has5 && uiRes.afterClick === 'cobalto-2088' && uiRes.normId === 'normal' && uiRes.normRealism && uiRes.normMetal === 0,
    label + ': seletor no celular funciona e volta limpa ao Visual Normal');

  // 5. Checagem de sobreposição na HUD (nenhum botão novo sobreposto)
  await sleep(250);
  const hudOverlap = await page.evaluate(() => {
    const ids = ['btns', 'topBar', 'topR', 'edgeCol', 'mapw'];
    const rects = [];
    for (const id of ids) {
      const el = document.getElementById(id);
      if (!el || el.hidden) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      for (const btn of el.querySelectorAll('button')) {
        if (btn.hidden) continue;
        const bc = getComputedStyle(btn);
        if (bc.display === 'none' || bc.visibility === 'hidden') continue;
        const r = btn.getBoundingClientRect();
        if (r.width > 4 && r.height > 4) rects.push({ id: btn.id || btn.textContent.slice(0, 12), r });
      }
    }
    let bad = 0;
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i].r, b = rects[j].r;
        const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ox > 4 && oy > 4) bad++;
      }
    }
    return bad;
  });
  ok(hudOverlap === 0, label + ': zero sobreposição na HUD (overlaps=' + hudOverlap + ')');
  ok(errs.length === 0, label + ': zero erros de console/página' + (errs.length ? ' (' + errs.slice(0, 3).join('; ') + ')' : ''));

  await b.close();
}

(async () => {
  for (const [w, h] of VPS) await runViewport(w, h);
  console.log('\nRESUMO t519 (' + TAG + '): ' + (fails.length ? fails.length + ' FALHAS' : 'TUDO OK'));
  if (fails.length) { console.error(fails.join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
