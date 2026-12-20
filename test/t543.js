// t543 (pedido t546u / ACDM-57): sem o recado "arrastar para cima" ao entrar, sem tela cheia automática,
// botão "Sair" discreto (sem cobrir o HUD) com confirmação que volta à tela inicial e permite jogar de novo.
// Uso: PORT=8938 node test/t543.js [tag]   (SHOTS=/workspace/t495/email salva 184-botao-sair-sem-aviso-tela-cheia.png)
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 8938;
const SHOTS = process.env.SHOTS || '';
const TAG = process.argv[2] || 'solara';
const VPS = [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const s = rd('sair543.js'), s483 = rd('t483.js'), sMain = rd('main.js');
ok(!/\.innerHTML\s*=|insertAdjacentHTML|document\.write|outerHTML\s*=/.test(s), 'segurança: zero innerHTML em src/sair543.js');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(s), 'segurança: zero eval/Function em src/sair543.js');
ok(!/requestAnimationFrame/.test(s), 'fluidez: sem loop rAF próprio em src/sair543.js');
ok(!/PointLight|SpotLight/.test(s), 'fluidez: sem luzes dinâmicas em src/sair543.js');
ok(s483.includes("['sair543', './sair543.js', 'Sair543']") && !/import[^\n]*sair543/.test(sMain), 'lazy-load: src/sair543.js registrado em src/t483.js (0 KB inicial)');
ok(!/arrastar para cima/.test(sMain.replace(/\/\/[^\n]*/g, '')), 'src/main.js: recado "arrastar para cima" removido');
ok(!/requestFullscreen/.test(sMain.slice(sMain.indexOf("$('play').onclick"), sMain.indexOf("$('play').onclick") + 1500)), 'src/main.js: Jogar não pede tela cheia');

const SPY = () => {
  window.__fsCalls = [];
  for (const k of ['requestFullscreen', 'webkitRequestFullscreen', 'mozRequestFullScreen', 'msRequestFullscreen']) {
    const o = Element.prototype[k];
    if (typeof o !== 'function') continue;
    Element.prototype[k] = function (...a) { window.__fsCalls.push(k + ':' + (new Error().stack || '').split('\n').slice(2, 4).join(' | ')); return o.apply(this, a); };
  }
  window.__notes = [];
  const scan = () => { for (const e of document.querySelectorAll('.solNote, #toast, #note, #say, #big')) { const t = (e.textContent || '').trim(); if (t && !window.__notes.includes(t)) window.__notes.push(t); } };
  new MutationObserver(scan).observe(document, { childList: true, subtree: true, characterData: true });
};

async function overlaps(page) {
  return page.evaluate(() => {
    const b = document.getElementById('sair543'); if (!b) return { missing: true };
    const r = b.getBoundingClientRect(), W = innerWidth, H = innerHeight, hits = [];
    const all = document.body.querySelectorAll('button, a, input, select, canvas, [role=button], .solNote, #stick, #knob, #mapw, #topR, #area, #vida489Hud, #spd, #toast, #note, #prompt, #radio, #radioSub, #mis, #say, #big, [id$="Hud"], [id$="Tip"], [id$="Card"], [id$="Prompt"], [id$="Hint"]');
    for (const e of all) {
      if (e === b || b.contains(e) || e.id === 'c' || e.closest('#start, #loader, #ldSol, #sair543Dlg')) continue;
      const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      let o = +cs.opacity; for (let p = e.parentElement; p && o > 0.05 && p !== document.body; p = p.parentElement) { const pc = getComputedStyle(p); if (pc.display === 'none' || pc.visibility === 'hidden') { o = 0; break; } o *= +pc.opacity; }
      if (!(o > 0.05)) continue;
      const q = e.getBoundingClientRect(); if (q.width < 3 || q.height < 3) continue;
      if (q.width > W * 0.92 && q.height > H * 0.92) continue;
      if (q.bottom < 0 || q.top > H || q.right < 0 || q.left > W) continue;
      if (r.left < q.right + 1 && r.right > q.left - 1 && r.top < q.bottom + 1 && r.bottom > q.top - 1) hits.push((e.id ? '#' + e.id : e.tagName + '.' + String(e.className).split(' ')[0]) + ' [' + [q.left, q.top, q.right, q.bottom].map(Math.round) + ']');
    }
    const cs = getComputedStyle(b);
    return { visible: !b.hidden && cs.display !== 'none' && cs.visibility !== 'hidden', rect: [r.left, r.top, r.right, r.bottom].map(Math.round), oob: r.left < 0 || r.top < 0 || r.right > W || r.bottom > H, hits, text: b.textContent };
  });
}

async function runViewport(w, h) {
  const tag = TAG + ' ' + w + 'x' + h;
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  try {
    const page = await b.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource|suno\.com|aguia-solar-som|ERR_/.test(m.text())) errs.push(m.text()); });
    await page.evaluateOnNewDocument(SPY);
    const touch = w < 900;
    await page.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
    await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 });
    await page.evaluate(() => { localStorage.setItem((document.title.match(/neon/i) ? 'mbd' : 'mbd') + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
    await page.evaluate(() => { if (MBD.home && MBD.home() && MBD.home().data) MBD.home().data.intro = true; });
    await sleep(800);
    const before = await page.evaluate(() => { const x = document.getElementById('sair543'); return !x || x.hidden || getComputedStyle(x).display === 'none'; });
    ok(before, tag + ' tela inicial: botão Sair oculto antes de Jogar');

    await page.click('#play');
    // observa os primeiros segundos: nenhuma mensagem "arraste/arrastar para sair"
    let dragMsg = [];
    for (let i = 0; i < 12; i++) {
      await sleep(500);
      const m = await page.evaluate(() => (window.__notes || []).filter(t => /arrast\w*\s+(para\s+)?(cima|baixo)|arraste para sair|para sair do jogo|sair da tela cheia/i.test(t)));
      dragMsg = dragMsg.concat(m);
    }
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("sair543")', { timeout: 300000 });
    await sleep(1500);
    const fs1 = await page.evaluate(() => window.__fsCalls.slice());
    ok(fs1.length === 0, tag + ' clicar em Jogar não chama requestFullscreen (chamadas: ' + fs1.length + ') ' + fs1.join(' ; '));
    const notes = await page.evaluate(() => (window.__notes || []).slice());
    console.log('     recados vistos: ' + JSON.stringify(notes));
    ok(dragMsg.length === 0 && !notes.some(t => /arrastar para cima/i.test(t)), tag + ' nenhuma mensagem "arraste para sair" ao entrar');
    ok(!notes.some(t => /eu sou a Solara/i.test(t)), tag + ' recado "Oi, eu sou a Solara!..." não aparece mais');
    ok((await page.evaluate(() => MBD.nov().errs.slice())).length === 0, tag + ' novidades sem erro');

    await sleep(2500);
    let o = await overlaps(page);
    ok(o.visible && /Sair/.test(o.text || ''), tag + ' a pé: botão Sair visível após entrar ' + JSON.stringify(o.rect));
    ok(!o.oob, tag + ' a pé: botão Sair dentro da tela');
    ok(o.hits && o.hits.length === 0, tag + ' a pé: botão Sair não sobrepõe o HUD ' + JSON.stringify(o.hits));
    if (SHOTS && TAG === 'solara' && w === 1280) await page.screenshot({ path: path.join(SHOTS, '184-botao-sair-sem-aviso-tela-cheia.png') });
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '184-sair-' + TAG + '-' + w + 'x' + h + '-pe.png') });

    // dirigindo
    await page.evaluate(() => { const vs = MBD.vehicles(); const arr = Array.isArray(vs) ? vs : (vs.list || []); const p = MBD.state; let best = null, bd = 1e9; for (const v of arr) { if (!v || v.driver) continue; const d = Math.hypot(v.x - p.x, v.z - p.z); if (d < bd) { bd = d; best = v; } } if (best) MBD.enterVehicle(best); });
    await sleep(5000);
    const veh = await page.evaluate(() => !!MBD.state.inVehicle);
    o = await overlaps(page);
    ok(veh, tag + ' dirigindo: entrou no veículo');
    ok(o.visible, tag + ' dirigindo: botão Sair visível ' + JSON.stringify(o.rect));
    ok(!o.oob, tag + ' dirigindo: botão Sair dentro da tela');
    ok(o.hits && o.hits.length === 0, tag + ' dirigindo: botão Sair não sobrepõe o HUD ' + JSON.stringify(o.hits));
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '184-sair-' + TAG + '-' + w + 'x' + h + '-dirigindo.png') });

    // confirmação
    const tap = async (sel) => { if (touch) await page.tap(sel); else await page.click(sel); };
    await tap('#sair543'); await sleep(600);
    let d = await page.evaluate(() => { const d = document.getElementById('sair543Dlg'); return { open: !!d && !d.hidden, txt: d ? d.textContent : '', go: !!document.getElementById('sair543Go'), stay: (document.getElementById('sair543Stay') || {}).textContent }; });
    ok(d.open && /Sair do jogo\?/.test(d.txt) && d.go && d.stay === 'Continuar jogando', tag + ' Sair abre a confirmação "Sair do jogo?" ' + JSON.stringify(d));
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '184-sair-' + TAG + '-' + w + 'x' + h + '-confirma.png') });
    await tap('#sair543Stay'); await sleep(600);
    d = await page.evaluate(() => ({ open: !document.getElementById('sair543Dlg').hidden, started: MBD.nov().G.started, paused: MBD.nov().G.paused, hud: !document.getElementById('hud').hidden }));
    ok(!d.open && d.started && !d.paused && d.hud, tag + ' "Continuar jogando" fecha sem sair ' + JSON.stringify(d));

    await tap('#sair543'); await sleep(500);
    await tap('#sair543Go'); await sleep(1500);
    d = await page.evaluate(() => ({ started: MBD.nov().G.started, start: !document.getElementById('start').hidden, hud: !document.getElementById('hud').hidden, btn: document.getElementById('sair543').hidden, paused: MBD.nov().G.paused, fs: !!(document.fullscreenElement || document.webkitFullscreenElement), play: document.getElementById('play').textContent }));
    ok(!d.started && d.start && !d.hud && d.btn && !d.paused && !d.fs, tag + ' confirmar "Sair" volta à tela inicial ' + JSON.stringify(d));
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '184-sair-' + TAG + '-' + w + 'x' + h + '-inicio.png') });

    // jogar de novo
    await page.click('#play'); await sleep(4000); await page.waitForFunction(() => { const b = document.getElementById('sair543'); return b && !b.hidden; }, { timeout: 60000 }).catch(() => { });
    d = await page.evaluate(() => ({ started: MBD.nov().G.started, hud: !document.getElementById('hud').hidden, start: !document.getElementById('start').hidden, paused: MBD.nov().G.paused, fs: window.__fsCalls.length, notes: (window.__notes || []).filter(t => /arrastar para cima/i.test(t)).length }));
    await sleep(1500);
    o = await overlaps(page);
    ok(d.started && d.hud && !d.start && !d.paused, tag + ' jogar de novo funciona ' + JSON.stringify(d));
    ok(d.fs === 0, tag + ' jogar de novo não chama requestFullscreen');
    ok(d.notes === 0, tag + ' jogar de novo sem a mensagem "arrastar para cima"');
    ok(o.visible && !o.oob && o.hits.length === 0, tag + ' jogar de novo: botão Sair visível e sem sobrepor ' + JSON.stringify(o));
    ok(errs.length === 0, tag + ' errs: ' + JSON.stringify(errs));
  } finally { await b.close(); }
}

(async () => {
  for (const [w, h] of VPS) await runViewport(w, h);
  console.log(fails.length ? 'RESULT FAIL (' + fails.length + ')' : 'RESULT PASS');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
