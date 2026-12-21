// t553 (ACDM-62): Mini TV inteligente da Solara no canto superior direito ao entrar no jogo.
// Uso: PORT=8953 node test/t553.js [tag]   (SHOTS=/workspace/t495/email salva 187-mini-tv-solara-inicio.png)
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8953;
const SHOTS = process.env.SHOTS || '';
const TAG = process.argv[2] || 'solara';
const VPS = [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const s = rd('solara553.js'), s483 = rd('t483.js'), sMain = rd('main.js');
ok(!/\.innerHTML\s*=|insertAdjacentHTML|document\.write|outerHTML\s*=/.test(s), 'segurança: zero innerHTML em src/solara553.js');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(s), 'segurança: zero eval/Function em src/solara553.js');
ok(!/requestAnimationFrame/.test(s), 'fluidez: sem loop rAF próprio em src/solara553.js');
ok(!/PointLight|SpotLight/.test(s), 'fluidez: sem luzes dinâmicas em src/solara553.js');
ok(s483.includes("['solara553', './solara553.js', 'Solara553']") && !/import[^\n]*solara553/.test(sMain), 'lazy-load: src/solara553.js registrado em src/t483.js e fora de src/main.js');

async function openAndWait(browser, w, h, seedMem) {
  const page = await browser.newPage();
  const touch = w < 900;
  await page.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  const errs = [];
  const audioRes = [];
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => {
    if (m.type() === 'error' && !/favicon|suno\.com|aguia-solar-som|ERR_/.test(m.text())) {
      errs.push('console: ' + m.text());
    }
  });
  page.on('response', r => {
    const u = r.url();
    if (u.includes('assets/solara/')) audioRes.push({ url: u, status: r.status() });
  });

  await page.evaluateOnNewDocument((memJson) => {
    try { localStorage.clear(); } catch (e) { }
    try {
      localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 }));
      localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 }));
    } catch (e) { }
    if (memJson) {
      try { localStorage.setItem('solara_ai_memory_v1', memJson); } catch (e) { }
    }
  }, seedMem ? JSON.stringify(seedMem) : null);

  await page.goto(`http://127.0.0.1:${PORT}/?q=low`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction('window.MBD_READY === true', { timeout: 120000 });
  await page.evaluate(() => {
    try { if (window.MBD && MBD.home && MBD.home() && MBD.home().data) MBD.home().data.intro = true; } catch (e) { }
  });
  await sleep(300);
  await page.click('#play');

  await page.waitForFunction(() => {
    if (!window.MBD || !MBD.nov || !MBD.nov()) return false;
    const mod = MBD.nov().get('solara553');
    if (!mod) return false;
    const inf = mod.inspect();
    return inf.visible && inf.imgOk;
  }, { timeout: 90000 });
  // Aguarda um ciclo de reposicionamento (sair543 + solara553)
  await sleep(1100);

  const report = await page.evaluate(() => {
    const mod = MBD.nov().get('solara553');
    const inf = mod.inspect();
    const novErrs = MBD.nov().errs.slice();
    const tv = document.getElementById('solara553Card');
    const tr = tv.getBoundingClientRect();
    const W = window.innerWidth, H = window.innerHeight;
    const overlaps = [];
    const sel = 'button, a, input, select, [role=button], #mapw, #topR, #topBar, #edgeCol, #bPause, #sair543, #fs544, #vida489Hud, #spd, #btns';
    for (const e of document.body.querySelectorAll(sel)) {
      if (e === tv || tv.contains(e) || e.closest('#start, #loader, #ldSol, #sair543Dlg, #tv545')) continue;
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity <= 0.05) continue;
      let vis = true;
      for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
        const pc = getComputedStyle(p);
        if (pc.display === 'none' || pc.visibility === 'hidden' || +pc.opacity <= 0.05) { vis = false; break; }
      }
      if (!vis) continue;
      const r = e.getBoundingClientRect();
      if (r.width < 6 || r.height < 6) continue;
      if (r.width > W * 0.85 && r.height > H * 0.85) continue;
      const ox = Math.min(tr.right, r.right) - Math.max(tr.left, r.left);
      const oy = Math.min(tr.bottom, r.bottom) - Math.max(tr.top, r.top);
      if (ox > 1 && oy > 1) {
        overlaps.push({ id: e.id || e.className || e.tagName, ox: Math.round(ox), oy: Math.round(oy) });
      }
    }
    const overflowX = document.documentElement.scrollWidth > W + 1;
    return { inf, novErrs, overlaps, overflowX, W, H };
  });

  return { page, errs, audioRes, report };
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    protocolTimeout: 300000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  });

  try {
    for (const [w, h] of VPS) {
      const { page, errs, audioRes, report } = await openAndWait(browser, w, h, null);
      const { inf, novErrs, overlaps, overflowX } = report;
      const [l, t, r, b] = inf.rect;
      const inTopRight = r > w * 0.5 && t < h * 0.65 && l >= 0 && r <= w + 1 && t >= 0 && b <= h + 1;
      const badAudio = audioRes.filter(x => x.status >= 400);

      ok(inf.visible, `[${w}x${h}] mini TV visível ao entrar`);
      ok(inf.scenario === 'first', `[${w}x${h}] cenário 1ª vez (got ${inf.scenario})`);
      ok(inf.imgOk && inf.imgW > 0, `[${w}x${h}] imagem Solara carregada (naturalWidth=${inf.imgW})`);
      ok(!!inf.audioSrc && badAudio.length === 0, `[${w}x${h}] áudio Solara sem 404 (${inf.audioSrc}, res=${audioRes.map(x => x.status).join(',')})`);
      ok(inTopRight, `[${w}x${h}] mini TV posicionada no canto superior direito sem sair da tela rect=[${inf.rect}]`);
      ok(overlaps.length === 0, `[${w}x${h}] 0 sobreposição com HUD (${JSON.stringify(overlaps)})`);
      ok(!overflowX, `[${w}x${h}] 0 overflow horizontal`);
      ok(errs.length === 0 && novErrs.length === 0, `[${w}x${h}] errs: [] (${errs.concat(novErrs).join(' | ')})`);

      if (SHOTS && w === 1280 && h === 720) {
        fs.mkdirSync(SHOTS, { recursive: true });
        const shotPath = path.join(SHOTS, '187-mini-tv-solara-inicio.png');
        await page.screenshot({ path: shotPath });
        console.log('SHOT ' + shotPath);
      }

      // Em 1280x720, testa também os 5 cenários de memória inteligente na mesma sessão
      if (w === 1280 && h === 720) {
        const now = Date.now();
        const scenarios = [
          { name: 'retorno 5 min', mem: { firstSeenAt: now - 3600000, lastSeenAt: now - 5 * 60000, visitCount: 2, lastPhraseId: 'first-solara', city: 'solara-bay' }, want: 'quick', audio: 'quick.mp3', textRe: /5 minutos|6 minutos|rapidinho/i },
          { name: 'retorno 3 horas', mem: { firstSeenAt: now - 86400000, lastSeenAt: now - 3 * 3600000, visitCount: 3, lastPhraseId: 'quick', city: 'solara-bay' }, want: 'soon', audio: 'soon.mp3', textRe: /3 horas/i },
          { name: 'retorno 10 horas (mesmo dia)', mem: { firstSeenAt: now - 86400000 * 2, lastSeenAt: now - 10 * 3600000, visitCount: 4, lastPhraseId: 'soon', city: 'solara-bay' }, want: 'same_day', audio: 'day-', textRe: /mesmo dia|10h/i },
          { name: 'retorno 2 dias', mem: { firstSeenAt: now - 86400000 * 5, lastSeenAt: now - 2 * 86400000, visitCount: 5, lastPhraseId: 'day-noite', city: 'solara-bay' }, want: 'next_day', audio: 'next-day.mp3', textRe: /2 dias|dia seguinte/i },
          { name: 'retorno 7 dias', mem: { firstSeenAt: now - 86400000 * 14, lastSeenAt: now - 7 * 86400000, visitCount: 6, lastPhraseId: 'next-day', city: 'solara-bay' }, want: 'days', audio: 'days.mp3', textRe: /7 dias|saudade/i },
        ];
        const seenTexts = new Set();
        for (const sc of scenarios) {
          const res = await page.evaluate(async (mem) => {
            localStorage.setItem('solara_ai_memory_v1', JSON.stringify(mem));
            const mod = MBD.nov().get('solara553');
            mod.shownForEntry = false;
            mod.closed = false;
            mod.triggerEntry();
            const inf = mod.inspect();
            const r = await fetch(inf.audioSrc);
            return { inf, status: r.status, size: (await r.arrayBuffer()).byteLength };
          }, sc.mem);
          ok(res.inf.scenario === sc.want, `[IA ${sc.name}] cenário=${res.inf.scenario} (esperado ${sc.want})`);
          ok(sc.textRe.test(res.inf.text || ''), `[IA ${sc.name}] texto coerente: "${res.inf.text}"`);
          ok((res.inf.audioSrc || '').includes(sc.audio) && res.status === 200 && res.size > 5000, `[IA ${sc.name}] áudio ${res.inf.audioSrc} HTTP ${res.status} (${res.size} B)`);
          seenTexts.add(res.inf.text);
        }
        ok(seenTexts.size === scenarios.length, `[IA] todos os ${scenarios.length} cenários geraram textos distintos`);
      }

      // Testar fechar no ✕
      await page.click('#solara553Card .stvBtn[aria-label^="Fechar"]');
      await sleep(320);
      const afterClose = await page.evaluate(() => MBD.nov().get('solara553').inspect());
      ok(!afterClose.visible && afterClose.closed, `[${w}x${h}] botão ✕ fecha a mini TV limpo`);
      await page.close();
    }
  } finally {
    await browser.close();
  }

  if (fails.length) {
    console.error('FAILS (' + TAG + '):', fails.length);
    process.exit(1);
  }
  console.log('ALL PASS (' + TAG + ')');
})();
