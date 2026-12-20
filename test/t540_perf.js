// t540_perf.js: validação de desempenho e prevenção de travamentos (Solara Bay / Neon Distrito).
// Verifica carregamento, pós-Play, direção, câmera, estabilidade de luzes/shaders, rAF vivo, zero erros em novidades e zero pageerrors.
// Uso: PORT=8940 node test/t540_perf.js [tag]   (SHOTS=/workspace/t495/email salva 181-otimizacao-sem-travamentos.png)
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8940;
const BASE = process.env.BASE || ('http://127.0.0.1:' + PORT + '/');
const TAG = process.argv[2] || 't540';
const SHOTS = process.env.SHOTS || '';
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

const root = path.join(__dirname, '..');
const isNeon = fs.existsSync(path.join(root, 'src', 'torres2088.js'));
const s483 = fs.readFileSync(path.join(root, 'src', 't483.js'), 'utf8');
const s539 = fs.readFileSync(path.join(root, 'src', 'aviso539.js'), 'utf8');
ok(!/\.innerHTML\s*=|insertAdjacentHTML|document\.write/.test(s483 + s539), 'segurança: zero innerHTML em t483/aviso539');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(s483 + s539), 'segurança: zero eval/Function em t483/aviso539');
ok(!/requestAnimationFrame\s*\(\s*this\.tick\s*\)/.test(s539), 'otimização: aviso539 sem rAF duplicado');
if (isNeon) ok(s483.includes('torres2088'), 'Neon Distrito: torres2088 preservado em src/t483.js');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader']
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
    const errs = [];
    page.on('pageerror', e => errs.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errs.push('console.error: ' + m.text()); });

    await page.evaluateOnNewDocument(() => {
      window.__T540 = { longTasks: [], rafTicks: 0, postGaps: [], playT: 0 };
      try {
        new PerformanceObserver(list => {
          for (const e of list.getEntries()) {
            window.__T540.longTasks.push({ start: Math.round(e.startTime), dur: Math.round(e.duration) });
          }
        }).observe({ entryTypes: ['longtask'] });
      } catch (_) {}
      const tick = () => { window.__T540.rafTicks++; requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });

    const t0 = Date.now();
    await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 60000, polling: 100 });
    const readyMs = Date.now() - t0;

    const lightsStart = await page.evaluate(() => {
      let n = 0; window.__G.scene.traverse(o => { if (o.isLight) n++; });
      window.__T540.playT = performance.now();
      return n;
    });

    await page.click('#play');
    await page.waitForFunction('window.MBD && window.MBD.nov && window.MBD.nov() && window.MBD.nov().loaded', { timeout: 90000, polling: 100 });
    const loadedMs = await page.evaluate(() => { window.__T540.loadedT = performance.now(); return Math.round(window.__T540.loadedT - window.__T540.playT); });

    // Dirigir + girar câmera por 4 segundos e medir rAF vivo + estabilidade de luzes
    const ticksBeforeDrive = await page.evaluate(() => window.__T540.rafTicks);
    await page.evaluate(() => {
      window.__T540.driveLoop = setInterval(() => {
        if (window.__G && window.__G.input) {
          window.__G.input.fwd = 1;
          window.__G.input.left = Math.sin(performance.now() / 900) > 0.2 ? 0.6 : 0;
        }
      }, 100);
      let last = performance.now();
      const end = last + 4000;
      const probe = (now) => {
        window.__T540.postGaps.push(Math.round(now - last));
        last = now;
        if (now < end) requestAnimationFrame(probe);
        else window.__T540.probeDone = true;
      };
      requestAnimationFrame(probe);
    });
    await page.waitForFunction('window.__T540.probeDone === true', { timeout: 30000, polling: 100 });
    await page.evaluate(() => {
      clearInterval(window.__T540.driveLoop);
      if (window.__G && window.__G.input) { window.__G.input.fwd = 0; window.__G.input.left = 0; }
    });

    if (SHOTS) {
      fs.mkdirSync(SHOTS, { recursive: true });
      await page.screenshot({ path: path.join(SHOTS, '181-otimizacao-sem-travamentos.png') });
    }

    const stats = await page.evaluate((ticks0) => {
      const G = window.__G, nov = MBD.nov();
      let lightsEnd = 0; G.scene.traverse(o => { if (o.isLight) lightsEnd++; });
      const gaps = window.__T540.postGaps.slice().sort((a, b) => a - b);
      const pct = p => gaps.length ? gaps[Math.min(gaps.length - 1, Math.floor(gaps.length * p))] : 0;
      const postLongTasks = window.__T540.longTasks.filter(t => t.start >= window.__T540.loadedT);
      const maxJsPost = postLongTasks.reduce((m, x) => Math.max(m, x.dur), 0);
      const a539 = nov.get('aviso539');
      return {
        rafDelta: window.__T540.rafTicks - ticks0,
        lightsEnd,
        progs: G.renderer.info.programs ? G.renderer.info.programs.length : 0,
        calls: G.renderer.info.render.calls,
        tris: G.renderer.info.render.triangles,
        heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
        novCount: Object.keys(nov.parts).length,
        novErrs: nov.errs,
        hasAviso539: !!a539,
        avisoHasRaf: !!(a539 && a539.raf),
        hasTorres2088: !!nov.get('torres2088'),
        postFrames: gaps.length,
        postP50: pct(0.5),
        postMax: gaps.length ? gaps[gaps.length - 1] : 0,
        postLongTasksCount: postLongTasks.length,
        maxJsPostMs: maxJsPost,
      };
    }, ticksBeforeDrive);

    console.log(JSON.stringify({ tag: TAG, readyMs, loadedMs, lightsStart, ...stats, errs }, null, 2));
    ok(errs.length === 0, 'zero pageerrors/console errors');
    ok(stats.novErrs.length === 0, 'novidades.errs vazio');
    ok(stats.rafDelta >= 3, 'requestAnimationFrame vivo durante direção (' + stats.rafDelta + ' frames)');
    ok(stats.lightsEnd === lightsStart, 'zero adição dinâmica de luzes pós-Play (' + lightsStart + ' -> ' + stats.lightsEnd + ')');
    ok(stats.hasAviso539 && !stats.avisoHasRaf, 'aviso539 ativo sem rAF duplicado');
    ok(stats.maxJsPostMs < 1500, 'sem congelamento prolongado dirigindo pós-carga (max=' + stats.maxJsPostMs + 'ms)');
    if (isNeon) ok(stats.hasTorres2088, 'Neon Distrito: torres2088 carregado e ativo');

    if (fails.length) { console.error('FAILS:', fails); process.exit(1); }
    console.log('PASS t540_perf ' + TAG);
  } finally {
    await browser.close();
  }
})();
