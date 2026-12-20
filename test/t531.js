// t531: (1) carro/SUV/moto passando livres por baixo da ponte da Ilha dos Esportes na areia (norte<->sul),
//       subida/descida por cima da ponte (a pé) normal e barcos livres por baixo no vão da água;
// (2) rádio Águia Solar Som (Suno): player com botão ✕ no canto superior direito, sem sobrepor a HUD;
//     ✕ pausa a música e esconde o player.
// uso: PORT=8816 node test/t531.js [W H tag]   (SHOTS=/workspace/t495/email salva 138 e 139 no Solara 1280x720)
const puppeteer = require('puppeteer-core');
const fs = require('fs'), path = require('path');
const PORT = process.env.PORT || 8816, KEY = process.env.KEYP || 'mbd', SHOTS = process.env.SHOTS || '';
const argW = +process.argv[2] || 0, argH = +process.argv[3] || 0, TAG = process.argv[4] || 'solara';
const VPS = argW && argH ? [[argW, argH]] : [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

async function launch(w, h) {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const page = await b.newPage(); const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource|suno\.com|aguia-solar-som|ERR_/.test(m.text())) errs.push(m.text()); });
  const touch = w < 900;
  await page.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 });
  await page.evaluate((K) => localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })), KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { MBD.home().data.intro = true; });
  await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("esportes") && MBD.nov().get("esportes").built', { timeout: 240000 });
  await sleep(2000);
  return { b, page, errs };
}

(async () => {
  for (const [W, H] of VPS) {
    const VP = '[' + TAG + ' ' + W + 'x' + H + '] ';
    const { b, page, errs } = await launch(W, H);
    const ev = (fn, ...a) => page.evaluate(fn, ...a);

    // ---------- 1) carros por baixo da ponte na areia ----------
    const geo = await ev(async () => { const m = await import('/src/world.js'); const r = [];
      for (let x = 372.5; x <= 393.5; x += 1.5) r.push([x, m.underBridgeY(x, -364), +m.groundY(x, -364).toFixed(2)]);
      return r; });
    const minClear = Math.min(...geo.filter(g => g[1] != null).map(g => g[2] - 0.45 - g[1]));
    ok(geo.every(g => g[1] != null) && minClear >= 2.75, VP + 'vão livre sob a ponte na areia (x 372..394): altura livre mínima ' + minClear.toFixed(2) + ' m');

    const runs = [];
    for (const t of ['sport', 'suv', 'moto', 'sedan']) for (const x of [374, 378, 382, 386, 389]) for (const dir of [1, -1]) {
      const r = await ev(async ([t, x, dir]) => { const G = window.__G;
        const v = G.vehicles.find(v => v.type === t); if (!v) return { err: 'sem ' + t };
        if (G.player.vehicle && G.player.vehicle !== v) MBD.leaveCar(true);
        MBD.enterCar(v); MBD.sim(2, 1 / 30);
        v.place(x, dir > 0 ? -382 : -346, dir > 0 ? 0 : Math.PI); MBD.keys.add('KeyW');
        let crossed = false, maxY = -9, minSpd = 99;
        for (let i = 0; i < 900; i++) { MBD.sim(1, 1 / 30); maxY = Math.max(maxY, v.y);
          if (Math.abs(v.z + 364) < 3 && i > 5) minSpd = Math.min(minSpd, Math.abs(v.speed));
          if (dir > 0 ? v.z > -348 : v.z < -380) { crossed = true; break; }
          if (i > 90 && Math.abs(v.speed) < 0.3) break; }
        MBD.keys.delete('KeyW');
        const out = { crossed, maxY: +maxY.toFixed(2), dx: +(v.x - x).toFixed(2), minSpd: +minSpd.toFixed(1), end: [+v.x.toFixed(1), +v.z.toFixed(1)] };
        MBD.leaveCar(true); v.place(1500, 1500, 0); return out; }, [t, x, dir]);
      runs.push({ t, x, dir, r });
    }
    for (const t of ['sport', 'suv', 'moto', 'sedan']) for (const dir of [1, -1]) {
      const rs = runs.filter(o => o.t === t && o.dir === dir);
      const bad = rs.filter(o => !(o.r.crossed && o.r.maxY < 0.2 && Math.abs(o.r.dx) < 1.0 && o.r.minSpd > 1));
      ok(bad.length === 0, VP + t + ' passa por baixo da ponte na areia ' + (dir > 0 ? 'sul→norte' : 'norte→sul') + ' (' + (rs.length - bad.length) + '/' + rs.length + ', sem subir no tabuleiro, sem desviar) ' + (bad.length ? JSON.stringify(bad) : ''));
    }

    if (SHOTS && W === 1280 && H === 720 && TAG === 'solara') {
      await ev(() => { const G = window.__G; const v = G.vehicles.find(v => v.type === 'suv'); if (G.player.vehicle && G.player.vehicle !== v) MBD.leaveCar(true);
        MBD.setHour(11); MBD.enterCar(v); MBD.sim(2, 1 / 30); v.place(382, -364, Math.PI); MBD.sim(5, 1 / 30);
        const cam = MBD.cam(); const fix = () => { cam.position.set(360, 2.4, -384); cam.lookAt(384, 1.2, -363); };
        const prev = G.env.update.bind(G.env); G.env.update = function (...a) { const r = prev(...a); fix(); return r; }; fix(); });
      await sleep(2500); await page.screenshot({ path: path.join(SHOTS, '138-carro-sob-ponte-areia.png') });
      await ev(() => { const G = window.__G; if (G.player.vehicle) MBD.leaveCar(true); });
    }

    // por cima da ponte (a pé): sobe pela escada/rampa da praia até a ilha e volta
    const walk = await ev(async () => { const G = window.__G, p = G.player; const out = [];
      if (p.vehicle) MBD.leaveCar(true);
      for (const [sx, h, dir] of [[355, Math.PI / 2, 1], [494, -Math.PI / 2, -1]]) {
        MBD.teleport(sx, -364, h); MBD.sim(10, 1 / 30); MBD.keys.add('KeyW'); let top = -9;
        for (let i = 0; i < 200; i++) { MBD.sim(10, 1 / 30); top = Math.max(top, p.y); if (dir > 0 ? p.x > 490 : p.x < 356) break; }
        MBD.keys.delete('KeyW');
        out.push({ dir, reached: dir > 0 ? p.x > 488 : p.x < 358, top: +top.toFixed(2), end: [+p.x.toFixed(1), +p.y.toFixed(2)] });
      }
      return out; });
    ok(walk.every(w => w.reached && w.top > 7.5), VP + 'a pé: sobe a escada/ponte da praia até a Ilha dos Esportes e volta descendo ' + JSON.stringify(walk));

    // barcos por baixo no vão da água
    const boats = [];
    for (const kn of ['lancha', 'jetski']) for (const dir of [1, -1]) {
      const r = await ev(async ([kn, dir]) => { const G = window.__G, p = G.player;
        const v = kn === 'lancha' ? G.vehicles.find(v => v.type === 'boat' && !v.spec.lux) : G.vehicles.find(v => v.type === 'jetski');
        if (p.vehicle && p.vehicle !== v) MBD.leaveCar(true); MBD.enterCar(v); MBD.sim(2, 1 / 30);
        v.place(440, dir > 0 ? -400 : -330, dir > 0 ? 0 : Math.PI); v.vf = 8; MBD.keys.add('KeyW'); let crossed = false;
        for (let i = 0; i < 900; i++) { MBD.sim(1, 1 / 30); if (dir > 0 ? v.z > -334 : v.z < -396) { crossed = true; break; } if (i > 90 && Math.abs(v.speed) < 0.4) break; }
        MBD.keys.delete('KeyW'); const o = { crossed, end: [+v.x.toFixed(1), +v.z.toFixed(1)] }; MBD.leaveCar(true); v.place(1500, 1500, 0); return o; }, [kn, dir]);
      boats.push({ kn, dir, r });
    }
    ok(boats.every(b => b.r.crossed), VP + 'lancha e jet ski continuam passando livres por baixo da ponte na água, nos dois sentidos (' + boats.filter(b => b.r.crossed).length + '/4)');

    // ---------- 2) rádio Suno: botão ✕ ----------
    await ev(() => { const G = window.__G; if (G.player.vehicle) MBD.leaveCar(true); document.getElementById('bPhone').click(); });
    await sleep(400); await ev(() => { const a = document.querySelector('#phBody .app[data-p=radio]'); if (a) a.click(); });
    await sleep(400); await ev(() => { const a = document.querySelector('#phBody .app[data-p=radio]'); if (a) a.click(); });
    await sleep(500);
    const stIdx = await ev(async () => { const a = await import('/src/audio.js'); return a.STATIONS.findIndex(s => s.kind === 'suno'); });
    ok(stIdx >= 0, VP + 'estação Águia Solar Som (músicas do Suno) existe no rádio (índice ' + stIdx + ')');
    await page.click('#phBody button[data-a="st"][data-i="' + stIdx + '"]');
    await sleep(800);
    const nTrk = await ev(() => document.querySelectorAll('#phBody button[data-a="trk"]').length);
    ok(nTrk > 0, VP + 'lista de músicas do Suno aparece no rádio (' + nTrk + ')');
    await page.click('#phBody button[data-a="trk"][data-i="0"]');
    await sleep(600);
    await ev(() => document.getElementById('phClose') && document.getElementById('phClose').click());
    try { await page.waitForSelector('#sunoRadio:not([hidden])', { timeout: 15000 }); } catch (e) { }
    await sleep(1500);
    const ui = await ev(() => {
      const W = innerWidth, H = innerHeight;
      const vis = (e) => { if (!e) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.08) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
      const box = document.getElementById('sunoRadio'), x = document.getElementById('sunoClose');
      if (!box || !x) return { box: !!box, x: !!x };
      const br = box.getBoundingClientRect(), xr = x.getBoundingClientRect();
      const hits = [];
      for (const e of document.querySelectorAll('body *')) {
        if (e === box || box.contains(e) || e.contains(box)) continue;
        if (['CANVAS', 'SCRIPT', 'STYLE', 'LINK'].includes(e.tagName)) continue;
        if (!vis(e)) continue;
        const r = e.getBoundingClientRect();
        if (r.width > W * 0.6 && r.height > H * 0.6) continue;
        if (r.left < br.right && r.right > br.left && r.top < br.bottom && r.bottom > br.top) hits.push((e.id || e.className || e.tagName) + ':' + (e.textContent || '').trim().slice(0, 16));
      }
      const top = document.elementFromPoint(xr.left + xr.width / 2, xr.top + xr.height / 2);
      return { box: true, boxVis: vis(box), x: true, xVis: vis(x), txt: x.textContent.trim(),
        br: [br.left, br.top, br.right, br.bottom].map(v => +v.toFixed(1)), xr: [xr.left, xr.top, xr.right, xr.bottom].map(v => +v.toFixed(1)),
        xInBoxTopRight: xr.right <= br.right + 0.5 && xr.top >= br.top - 0.5 && br.right - xr.right < 14 && xr.top - br.top < 8 && xr.left > (br.left + br.right) / 2,
        inScreen: br.left >= 0 && br.top >= 0 && br.right <= W && br.bottom <= H, xw: +xr.width.toFixed(1), xh: +xr.height.toFixed(1),
        topmost: !!(top && (top === x || x.contains(top))), hits, W, H,
        iframe: (box.querySelector('iframe') || {}).src || '', playing: !!window.__G.audio._sunoPlaying };
    });
    ok(ui.box && ui.x && ui.boxVis && ui.xVis && ui.txt === '✕', VP + 'player do Suno aparece com botão ✕ visível ' + JSON.stringify({ boxVis: ui.boxVis, xVis: ui.xVis, txt: ui.txt, iframe: (ui.iframe || '').slice(0, 40) }));
    ok(ui.xInBoxTopRight && ui.inScreen && ui.xw >= 28 && ui.xh >= 28 && ui.topmost, VP + '✕ no canto superior direito do player, dentro da tela e clicável ' + JSON.stringify({ xr: ui.xr, br: ui.br, topmost: ui.topmost }));
    ok(ui.hits && ui.hits.length === 0, VP + 'player do Suno e ✕ sem sobrepor a HUD ' + JSON.stringify(ui.hits));

    if (SHOTS && W === 1280 && H === 720 && TAG === 'solara') { await sleep(1500); await page.screenshot({ path: path.join(SHOTS, '139-radio-suno-botao-fechar.png') }); }

    // pausa opcional pelo próprio player não é necessária; clicar no ✕
    const playingBefore = await ev(() => { const a = window.__G.audio; return { playing: !!a._sunoPlaying, audioPaused: a._sunoAudio ? a._sunoAudio.paused : null }; });
    await page.click('#sunoClose');
    await sleep(500);
    const after = await ev(() => { const a = window.__G.audio; const box = document.getElementById('sunoRadio'); const f = box && box.querySelector('iframe');
      const cs = box && getComputedStyle(box);
      return { playingBefore: null, hidden: !box || box.hidden || cs.display === 'none', playing: !!a._sunoPlaying, audioPaused: a._sunoAudio ? a._sunoAudio.paused : null, iframe: f ? f.getAttribute('src') : null, timer: !!a._sunoTimer }; });
    ok(playingBefore.playing && after.hidden && !after.playing && (after.iframe === 'about:blank' || after.iframe === null) && !after.timer && after.audioPaused !== false,
      VP + '✕ pausa a música do Suno e esconde o player ' + JSON.stringify({ playingBefore, after }));

    // clicar de novo numa música reabre o player com o ✕
    await ev(() => document.getElementById('bPhone').click()); await sleep(400);
    await sleep(400); await ev(() => { const a = document.querySelector('#phBody .app[data-p=radio]'); if (a) a.click(); });
    await page.click('#phBody button[data-a="trk"][data-i="0"]'); await sleep(400);
    await ev(() => document.getElementById('phClose') && document.getElementById('phClose').click()); await sleep(1200);
    const re = await ev(() => { const box = document.getElementById('sunoRadio'), x = document.getElementById('sunoClose'); return { vis: !!box && !box.hidden, x: !!x && x.getBoundingClientRect().width > 0, n: document.querySelectorAll('#sunoClose').length }; });
    ok(re.vis && re.x && re.n === 1, VP + 'escolher a música de novo reabre o player com um único ✕ ' + JSON.stringify(re));
    await page.click('#sunoClose'); await sleep(300);

    const novErrs = await ev(() => (MBD.nov && MBD.nov().errs) || []);
    ok(errs.length === 0 && novErrs.length === 0, VP + 'zero erros de console/página ' + JSON.stringify({ errs, novErrs }));
    await b.close();
  }
  console.log(fails.length ? 'FAIL (' + fails.length + ')' : 'PASS');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
