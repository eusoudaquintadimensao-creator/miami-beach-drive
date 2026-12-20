// t545 (pedido t548u / ACDM-59): 📺 Modo TV dentro do celular do jogo, com as músicas da estação Águia Solar Som.
// Uso: PORT=8971 node test/t545.js [solara|neon]   (SHOTS=/workspace/t495/email salva os prints)
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 8971;
const SHOTS = process.env.SHOTS || '';
const TAG = process.argv[2] || 'solara';
const VPS = [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const s = rd('tv545.js'), s483 = rd('t483.js'), sMain = rd('main.js');
ok(!/\.innerHTML\s*=|insertAdjacentHTML|document\.write|outerHTML\s*=/.test(s), 'segurança: zero innerHTML/insertAdjacentHTML/document.write em src/tv545.js');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(s), 'segurança: zero eval/Function em src/tv545.js');
ok(!/requestAnimationFrame/.test(s), 'fluidez: sem loop rAF próprio em src/tv545.js');
ok(s483.includes("['tv545', './tv545.js', 'Tv545']") && !/import[^\n]*tv545/.test(sMain), 'lazy-load: src/tv545.js registrado em src/t483.js (0 KB inicial)');
ok(/Águia Solar Som/.test(s) && /STATIONS/.test(s) && /nextSuno/.test(s) && /prevSuno/.test(s), 'músicas: Modo TV ligado à estação Águia Solar Som da rádio do jogo');

const vis = (el) => { if (!el) return false; const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return !el.hidden && cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05 && r.width > 2 && r.height > 2; };

const loose = () => {
  const vis = (el) => { if (!el) return false; const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return !el.hidden && cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05 && r.width > 2 && r.height > 2; };
  const list = Array.from(document.querySelectorAll('body button, body a, body [role=button]')).filter(el => !el.closest('#phone') && !el.closest('#tv545') && /Modo TV/i.test(el.textContent || '') && vis(el));
  return list.map(e => e.id || e.className);
};

const tvState = () => {
  const G = MBD.nov().G, tv = MBD.nov().get('tv545');
  const vis = (el) => { if (!el) return false; const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return !el.hidden && cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05 && r.width > 2 && r.height > 2; };
  const root = document.getElementById('tv545');
  const hud = document.getElementById('hud');
  const btns = root ? Array.from(root.querySelectorAll('button')).filter(vis) : [];
  const rects = btns.map(b => ({ id: b.id, r: b.getBoundingClientRect() }));
  const overlaps = [];
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) { const a = rects[i].r, b = rects[j].r; if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1) overlaps.push(rects[i].id + '/' + rects[j].id); }
  const chEl = document.getElementById('tv545Ch'), top = root && root.querySelector('.tvTop');
  if (chEl && top) { const a = chEl.getBoundingClientRect(), x = document.getElementById('tv545Exit').getBoundingClientRect(); if (a.left < x.right - 1 && a.right > x.left + 1 && a.top < x.bottom - 1 && a.bottom > x.top + 1) overlaps.push('canal/sair'); }
  const oob = rects.filter(o => o.r.left < -1 || o.r.right > innerWidth + 1 || o.r.top < -1 || o.r.bottom > innerHeight + 1).map(o => o.id);
  const bar = document.getElementById('tv545Bar');
  const suno = document.getElementById('sunoRadio');
  const cam = MBD.cam();
  const info = tv ? tv.inspect() : null;
  return {
    on: !!tv && tv.on, tvVisible: vis(root), phoneClosed: document.getElementById('phone').hidden && !G.phoneOpen, paused: !!G.paused,
    camOverride: !!G.camOverride, camOverrideArr: G.camOverride ? Array.from(G.camOverride) : [0, 0, 0], camPos: [cam.position.x, cam.position.y, cam.position.z].map(v => +v.toFixed(1)),
    hudHidden: !vis(hud),
    sunoHidden: !suno || !vis(suno),
    ch: info && info.ch, chText: chEl && chEl.textContent, song: document.getElementById('tv545Song') && document.getElementById('tv545Song').textContent,
    songInfo: info && info.song, aguia: info && info.aguia, station: info && info.station, muted: info && info.muted, pausedMusic: info && info.pausedMusic,
    exit: vis(document.getElementById('tv545Exit')), buttons: btns.map(b => b.id), overlaps, oob,
    overflowX: document.documentElement.scrollWidth > innerWidth + 1 || document.body.scrollWidth > innerWidth + 1 || (bar && bar.scrollWidth > bar.clientWidth + 1),
    inVehicle: !!MBD.state.inVehicle,
  };
};

async function runViewport(w, h) {
  const tag = TAG + ' ' + w + 'x' + h;
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  try {
    const page = await b.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource|suno\.com|aguia-solar-som|ERR_/.test(m.text())) errs.push(m.text()); });
    const touch = w < 900;
    await page.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
    await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 });
    await page.evaluate(() => { localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
    await page.evaluate(() => { if (MBD.home && MBD.home() && MBD.home().data) MBD.home().data.intro = true; });
    await page.click('#play');
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("tv545")', { timeout: 300000 });
    await sleep(3000);
    ok((await page.evaluate(() => MBD.nov().errs.slice())).length === 0, tag + ' novidades sem erro');
    const tap = async (sel) => { await page.evaluate((s) => { const e = document.querySelector(s); if (e && e.scrollIntoView) e.scrollIntoView({ block: 'center' }); }, sel); await sleep(250); if (touch) await page.tap(sel); else await page.click(sel); };

    let L = await page.evaluate(loose);
    ok(L.length === 0, tag + ' a pé: nenhum botão solto de TV no HUD ' + JSON.stringify(L));

    // celular: app presente
    await page.evaluate(() => MBD.nov().G.ui.openPhone());
    await sleep(900);
    const app = await page.evaluate(() => {
      const ph = document.getElementById('phone');
      const btn = document.querySelector('#phone #phBody .apps [data-p="tv545"]');
      if (!btn) return { found: false, phoneOpen: !ph.hidden };
      btn.scrollIntoView({ block: 'nearest' });
      const r = btn.getBoundingClientRect();
      const others = Array.from(document.querySelectorAll('#phBody .apps .app')).filter(e => e !== btn);
      const hits = others.filter(e => { const q = e.getBoundingClientRect(); return r.left < q.right - 1 && r.right > q.left + 1 && r.top < q.bottom - 1 && r.bottom > q.top + 1; }).map(e => e.dataset.p);
      const pr = ph.getBoundingClientRect();
      return { found: true, phoneOpen: !ph.hidden, text: btn.textContent.trim(), inPhone: r.left >= pr.left - 1 && r.right <= pr.right + 1, inView: r.top >= 0 && r.bottom <= innerHeight, hits, torres: !!document.querySelector('#phBody .apps [data-p="torres2088"]'), links: !!document.querySelector('#phBody .apps [data-p="links542"]') };
    });
    console.log('  app:', JSON.stringify(app));
    ok(app.found && app.phoneOpen && /Modo TV/.test(app.text || ''), tag + ' celular aberto mostra o app 📺 Modo TV na grade');
    ok(app.found && app.inPhone && app.hits.length === 0, tag + ' app Modo TV dentro do celular e sem sobrepor outros apps');
    ok(app.torres && app.links, tag + ' apps 8 Torres 2088 e Versões do jogo continuam presentes');
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '186-tv-' + TAG + '-' + w + 'x' + h + '-celular.png') });

    // abrir Modo TV
    await tap('#tv545PhoneBtn');
    await sleep(3500);
    let st = await page.evaluate(tvState);
    console.log('  tv:', JSON.stringify(st));
    ok(st.on && st.tvVisible && st.phoneClosed && !st.paused, tag + ' abrir o Modo TV fecha o celular e mostra a transmissão');
    ok(st.camOverride, tag + ' câmera de TV ativa (camOverride)');
    ok(st.hudHidden, tag + ' HUD normal oculto durante a TV');
    ok(st.aguia, tag + ' estação Águia Solar Som ligada automaticamente (estação ' + st.station + ')');
    ok(st.song && st.songInfo && st.song.includes(st.songInfo.title) && st.songInfo.title !== 'Águia Solar Som', tag + ' barra da TV mostra o nome real da música: ' + JSON.stringify(st.song));
    ok(st.exit && ['tv545Prev', 'tv545Play', 'tv545Next', 'tv545Mute', 'tv545ChPrev', 'tv545ChNext'].every(id => st.buttons.includes(id)), tag + ' controles de música, canal e ✕ Sair da TV presentes');
    ok(!st.overflowX && st.overlaps.length === 0 && st.oob.length === 0, tag + ' TV sem estouro lateral, sem sobreposição e sem botão fora da tela ' + JSON.stringify({ o: st.overlaps, oob: st.oob, ox: st.overflowX }));
    if (SHOTS) {
      await page.screenshot({ path: path.join(SHOTS, '186-tv-' + TAG + '-' + w + 'x' + h + '.png') });
      if (TAG === 'solara' && w === 1280) await page.screenshot({ path: path.join(SHOTS, '186-modo-tv-nossas-musicas.png') });
    }

    // trocar canal
    const before = st;
    await tap('#tv545ChNext');
    await sleep(2500);
    st = await page.evaluate(tvState);
    const moved = Math.hypot(...[0, 1, 2].map(i => st.camOverrideArr[i] - before.camOverrideArr[i]));
    ok(st.ch === (before.ch + 1) % 6 && st.chText !== before.chText && moved > 5, tag + ' Canal ▶ troca de canal e a câmera muda (' + st.chText + ', moveu ' + moved.toFixed(1) + ')');
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '186-tv-' + TAG + '-' + w + 'x' + h + '-canal2.png') });
    await tap('#tv545ChPrev'); await sleep(1500);
    st = await page.evaluate(tvState);
    ok(st.ch === before.ch, tag + ' ◀ Canal volta ao canal anterior');
    // passa por todos os canais
    const seen = [];
    for (let i = 0; i < 6; i++) { await page.evaluate((k) => MBD.nov().get('tv545').setChannel(k), i); await sleep(2200); const q = await page.evaluate(tvState); seen.push({ ch: q.ch, cam: q.camPos, ov: q.camOverride, ox: q.overflowX, ov2: q.overlaps.length }); if (SHOTS && i >= 1) await page.screenshot({ path: path.join(SHOTS, '186-tv-' + TAG + '-' + w + 'x' + h + '-canal' + (i + 1) + '.png') }); }
    console.log('  canais:', JSON.stringify(seen));
    ok(seen.every(q => q.ov && !q.ox && q.ov2 === 0), tag + ' os 6 canais mantêm a câmera de TV, sem estouro nem sobreposição');

    // música
    const s0 = await page.evaluate(tvState);
    await tap('#tv545Next'); await sleep(1200);
    let s1 = await page.evaluate(tvState);
    const n = s0.songInfo.count;
    ok(n > 1 ? (s1.songInfo.index !== s0.songInfo.index && s1.song !== s0.song) : s1.aguia, tag + ' ⏭ avança a música (' + JSON.stringify(s0.song) + ' → ' + JSON.stringify(s1.song) + ', faixas: ' + n + ')');
    await tap('#tv545Prev'); await sleep(1000);
    s1 = await page.evaluate(tvState);
    ok(n > 1 ? s1.songInfo.index === s0.songInfo.index : s1.aguia, tag + ' ⏮ volta a música anterior');
    await tap('#tv545Play'); await sleep(600);
    s1 = await page.evaluate(tvState);
    ok(s1.pausedMusic, tag + ' ⏯ pausa a música');
    await tap('#tv545Play'); await sleep(800);
    s1 = await page.evaluate(tvState);
    ok(!s1.pausedMusic, tag + ' ⏯ volta a tocar');
    await tap('#tv545Mute'); await sleep(600);
    s1 = await page.evaluate(tvState);
    ok(s1.muted, tag + ' 🔊 deixa mudo');
    await tap('#tv545Mute'); await sleep(800);
    s1 = await page.evaluate(tvState);
    ok(!s1.muted, tag + ' 🔇 volta o som');

    // sair
    await tap('#tv545Exit'); await sleep(1500);
    st = await page.evaluate(() => { const G = MBD.nov().G, hud = document.getElementById('hud'); return { on: MBD.nov().get('tv545').on, tvHidden: document.getElementById('tv545').hidden, camOverride: G.camOverride, hudVisible: getComputedStyle(hud).visibility !== 'hidden' && !hud.hidden, paused: !!G.paused, cls: document.body.classList.contains('tv545on') }; });
    console.log('  sair:', JSON.stringify(st));
    ok(!st.on && st.tvHidden && st.camOverride == null && st.hudVisible && !st.paused && !st.cls, tag + ' ✕ Sair da TV restaura HUD, limpa camOverride e devolve o controle');
    const x0 = await page.evaluate(() => [MBD.state.x, MBD.state.z]);
    await page.mouse.click(Math.round(w / 2), Math.round(h / 2)); await sleep(300); await page.keyboard.down('KeyW'); await sleep(5000); await page.keyboard.up('KeyW'); await sleep(300);
    const x1 = await page.evaluate(() => [MBD.state.x, MBD.state.z]);
    if (!touch) ok(Math.hypot(x1[0] - x0[0], x1[1] - x0[1]) > 0.3, tag + ' depois de sair o jogador anda (controle devolvido) ' + JSON.stringify([x0, x1]));
    await page.evaluate(() => MBD.nov().G.ui.openPhone()); await sleep(800);
    ok(await page.evaluate(() => !document.getElementById('phone').hidden && !!document.querySelector('#phBody .apps [data-p="tv545"]')), tag + ' depois de sair o celular reabre normalmente com o app Modo TV');

    // Escape sai da TV
    await tap('#tv545PhoneBtn'); await sleep(2500);
    await page.keyboard.press('Escape'); await sleep(1200);
    st = await page.evaluate(() => { const G = MBD.nov().G; const pm = document.getElementById('pause') ; return { on: MBD.nov().get('tv545').on, camOverride: G.camOverride, paused: !!G.paused, pauseOpen: !!G.pauseOpen }; });
    ok(!st.on && st.camOverride == null && !st.pauseOpen, tag + ' Escape sai da TV sem abrir o menu de pausa ' + JSON.stringify(st));

    // dirigindo
    await page.evaluate(() => { const vs = MBD.vehicles(); const arr = Array.isArray(vs) ? vs : (vs.list || []); const p = MBD.state; let best = null, bd = 1e9; for (const v of arr) { if (!v || v.driver) continue; const d = Math.hypot(v.x - p.x, v.z - p.z); if (d < bd) { bd = d; best = v; } } if (best) MBD.enterVehicle(best); });
    await sleep(4000);
    L = await page.evaluate(loose);
    ok(L.length === 0, tag + ' dirigindo: nenhum botão solto de TV no HUD');
    await page.evaluate(() => MBD.nov().G.ui.openPhone()); await sleep(800);
    await tap('#tv545PhoneBtn'); await sleep(3000);
    st = await page.evaluate(tvState);
    console.log('  dirigindo tv:', JSON.stringify(st));
    ok(st.inVehicle && st.on && st.camOverride && st.phoneClosed && !st.overflowX && st.overlaps.length === 0 && st.oob.length === 0, tag + ' dirigindo: Modo TV abre e funciona sem estouro nem sobreposição');
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '186-tv-' + TAG + '-' + w + 'x' + h + '-dirigindo.png') });
    await page.evaluate(() => MBD.nov().get('tv545').setChannel(5)); await sleep(2000);
    await tap('#tv545Exit'); await sleep(1500);
    st = await page.evaluate(() => { const G = MBD.nov().G; return { on: MBD.nov().get('tv545').on, camOverride: G.camOverride, paused: !!G.paused, inVehicle: !!MBD.state.inVehicle }; });
    ok(!st.on && st.camOverride == null && !st.paused && st.inVehicle, tag + ' dirigindo: sair da TV devolve o controle do veículo ' + JSON.stringify(st));
    ok(errs.length === 0, tag + ' errs: ' + JSON.stringify(errs));
  } finally { await b.close(); }
}

(async () => {
  for (const [w, h] of VPS) await runViewport(w, h);
  console.log(fails.length ? 'RESULT FAIL (' + fails.length + ')' : 'RESULT PASS');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
