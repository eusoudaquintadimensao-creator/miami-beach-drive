// t515: Auditoria 50/50 corridas (0 bloqueadores/cones/placas na pista), GPS linha amarela no minimapa,
// flecha amarela estilo holograma flutuando ~20 m antes da curva e voz + legenda discreta da Solara.
// uso: PORT=8818 node test/t515.js W H tag   (SHOTS=/workspace/t495/email salva 129 e 130 no Solara 1280x720)
const puppeteer = require('puppeteer-core');
const PORT = process.env.PORT || 8818, KEY = process.env.KEYP || 'mbd', SHOTS = process.env.SHOTS || '';
const W = +process.argv[2] || 1280, H = +process.argv[3] || 720, TAG = process.argv[4] || 'solara';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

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
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("corridas") && MBD.nov().get("corridas").built', { timeout: 240000 });
  await sleep(600);
  const ev = (f, ...a) => page.evaluate(f, ...a);
  const VP = '[' + TAG + ' ' + W + 'x' + H + '] ';

  // 1. Auditoria 50/50 corridas: 0 bloqueadores/cones/placas invadindo pista, 0 direção errada, 0 obstrução, 0 sobreposição
  const audit = await ev(() => MBD.nov().get('corridas').auditSignage());
  ok(audit.racesChecked === 50 &&
     audit.blockersOnTrack === 0 &&
     audit.conesOnTrack === 0 &&
     audit.signsOnTrack === 0 &&
     audit.wrongSignDir === 0 &&
     audit.obstructed === 0 &&
     audit.overlappingBoards === 0 &&
     audit.totalSigns >= 140,
    VP + 'auditoria 50/50 corridas (0 bloqueadores/cones/placas na pista, 0 direção errada, 0 obstruções) ' + JSON.stringify({
      racesChecked: audit.racesChecked, totalSigns: audit.totalSigns, totalBlockers: audit.totalBlockers,
      blockersOnTrack: audit.blockersOnTrack, conesOnTrack: audit.conesOnTrack, signsOnTrack: audit.signsOnTrack,
      wrongSignDir: audit.wrongSignDir, obstructed: audit.obstructed, overlappingBoards: audit.overlappingBoards,
      bad: audit.details.slice(0, 4),
    }));

  // 2. Corrida ativa (palmeiras): linha amarela GPS no minimapa + flecha holográfica amarela à ESQUERDA + voz da Solara (sem spam)
  const leftCheck = await ev(() => {
    const C = MBD.nov().get('corridas');
    MBD.setHour(16.2);
    C.startRace('palmeiras', 'media');
    // Aproxima-se da 1ª curva [300, -450] vindo de [300, -240] (Norte -Z -> vira Oeste -X = ESQUERDA)
    MBD.teleport(300, -416, Math.PI); // 34 m antes da esquina
    MBD.sim(8, 1 / 30);
    const st1 = C.getState();
    const spoken1 = st1.lastVoiceCue ? st1.lastVoiceCue.spokenAt : 0;
    // Aproxima mais da mesma curva (22 m) — voz da Solara NÃO pode repetir na mesma curva!
    MBD.teleport(300, -428, Math.PI);
    MBD.sim(6, 1 / 30);
    const st2 = C.getState();
    const spoken2 = st2.lastVoiceCue ? st2.lastVoiceCue.spokenAt : 0;

    // Conta pixels amarelos da linha de GPS no canvas do minimapa (#mini)
    const cv = document.getElementById('mini');
    let yellowPx = 0;
    if (cv) {
      const ctx = cv.getContext('2d');
      const d = ctx.getImageData(0, 0, cv.width, cv.height).data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i] >= 220 && d[i + 1] >= 200 && d[i + 2] <= 90) yellowPx++;
      }
    }

    // Verifica legenda da Solara sem sobrepor #corr508Bar nem #rm512Btn/#re513Btn
    const cue = document.getElementById('corr508SolaraCue');
    const bar = document.getElementById('corr508Bar');
    const rm = document.getElementById('rm512Btn');
    const cr = cue ? cue.getBoundingClientRect() : null;
    const br = bar ? bar.getBoundingClientRect() : null;
    const rr = rm ? rm.getBoundingClientRect() : null;
    const ov = (a, b) => !!(a && b && a.width > 0 && b.width > 0 && !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom));
    return {
      holo: st2.holo,
      holoMatOk: C.holoBoard && C.holoBoard.material === C.holoMatL,
      cue: st2.lastVoiceCue,
      noSpam: spoken1 > 0 && spoken1 === spoken2,
      yellowPx,
      cueVisible: !!(cue && !cue.hidden),
      ovBar: ov(cr, br),
      ovRm: ov(cr, rr),
    };
  });
  ok(leftCheck.yellowPx >= 40, VP + 'linha amarela GPS visível no minimapa ' + JSON.stringify({ yellowPx: leftCheck.yellowPx }));
  ok(leftCheck.holo.visible && leftCheck.holo.dir === 'left' && leftCheck.holoMatOk && leftCheck.holo.y >= 4.0,
    VP + 'flecha holográfica amarela no alto apontando ESQUERDA ' + JSON.stringify({ holo: leftCheck.holo, holoMatOk: leftCheck.holoMatOk }));
  ok(leftCheck.cue && leftCheck.cue.text === 'Próxima rua à esquerda' && leftCheck.cue.dir === 'left' &&
     leftCheck.noSpam && leftCheck.cueVisible && !leftCheck.ovBar && !leftCheck.ovRm,
    VP + 'voz e legenda da Solara na curva à esquerda sem spam e sem sobreposição ' + JSON.stringify({
      cue: leftCheck.cue, noSpam: leftCheck.noSpam, cueVisible: leftCheck.cueVisible, ovBar: leftCheck.ovBar, ovRm: leftCheck.ovRm,
    }));

  // Screenshot 129: GPS amarelo no minimapa + flecha holográfica amarela no alto + legenda da Solara
  if (SHOTS && TAG === 'solara' && W === 1280 && H === 720) {
    await sleep(3200); // deixa o toast de largada sumir
    await ev(() => {
      const C = MBD.nov().get('corridas');
      C.active.spokenCp.delete(1); // reexibe a legenda discreta da Solara limpa para o print
      MBD.teleport(300, -412, Math.PI); // 38 m antes da esquina: holograma a ~18 m à frente, placa na esquina
      MBD.sim(4, 1 / 30);
    });
    await sleep(1200);
    await ev(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    await page.screenshot({ path: SHOTS + '/129-corrida-gps-minimapa-holograma.png' });
  }

  // 3. Curva à DIREITA (r12): flecha holográfica à DIREITA + voz da Solara "Próxima rua à direita"
  const rightCheck = await ev(() => {
    const C = MBD.nov().get('corridas');
    C.startRace('r12', 'media'); // [300,210] -> [300,450] -> [180,450] (Sul +Z -> Oeste -X = DIREITA)
    MBD.teleport(300, 416, 0);
    MBD.sim(8, 1 / 30);
    const st = C.getState();
    return {
      holo: st.holo,
      holoMatOk: C.holoBoard && C.holoBoard.material === C.holoMatR,
      cue: st.lastVoiceCue,
    };
  });
  ok(rightCheck.holo.visible && rightCheck.holo.dir === 'right' && rightCheck.holoMatOk &&
     rightCheck.cue && rightCheck.cue.text === 'Próxima rua à direita' && rightCheck.cue.dir === 'right',
    VP + 'flecha holográfica + voz da Solara na curva à DIREITA ' + JSON.stringify(rightCheck));

  // 4. Regressão específica r24 (trecho reto onde antes havia bloqueador indevido em [-660, 313.5])
  const r24Check = await ev(() => {
    const C = MBD.nov().get('corridas');
    C.startRace('r24', 'media');
    // Verifica que nenhum blockerBox cobre o ponto [-660, 313.5] na reta inicial
    const blocked = C.blockerBoxes.some(b => -660 >= b.x0 - 2 && -660 <= b.x1 + 2 && 313.5 >= b.z0 - 2 && 313.5 <= b.z1 + 2);
    MBD.teleport(-660, 275, 0); // olhando reto para Sul (+Z) passando por [-660, 300..313.5]
    MBD.sim(8, 1 / 30);
    return { blocked, activeBlockers: C.activeBlockers, activeArrows: C.activeArrows };
  });
  ok(!r24Check.blocked, VP + 'r24 reta inicial 100% livre de bloqueador indevido ' + JSON.stringify(r24Check));

  if (SHOTS && TAG === 'solara' && W === 1280 && H === 720) {
    await sleep(3200);
    await ev(() => {
      MBD.teleport(-660, 275, 0);
      MBD.sim(4, 1 / 30);
      return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    });
    await sleep(200);
    await page.screenshot({ path: SHOTS + '/130-corrida-pista-livre-bloqueadores.png' });
  }

  await ev(() => { MBD.nov().get('corridas').stopRace('cancel'); });
  ok(errs.length === 0, VP + 'zero erros de console/página ' + JSON.stringify(errs));
  await b.close();
  if (fails.length) {
    console.error('FAILS:', fails.length);
    process.exit(1);
  }
  console.log('ALL OK (' + TAG + ' ' + W + 'x' + H + ')');
})();
