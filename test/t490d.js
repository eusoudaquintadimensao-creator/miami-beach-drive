// t490d: pacote de realismo (gfx490) — liga no alto/médio, desliga no baixo, desfaz no modo leve, sem erros
const puppeteer = require('puppeteer-core'); const PORT = process.env.PORT || 8805; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => { const fail = []; const ck = (n, ok, i) => { console.log((ok ? 'ok   ' : 'FAIL ') + n + ' ' + JSON.stringify(i).slice(0, 260)); if (!ok) fail.push(n); };
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  for (const q of ['high', 'low']) { const p = await b.newPage(); await p.setViewport({ width: 1280, height: 720 }); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:' + PORT + '/?q=' + q, { waitUntil: 'load', timeout: 180000 }); await p.evaluate((K) => localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })), process.env.KEYP || 'mbd');
    await p.waitForFunction('window.MBD_READY === true', { timeout: 300000 }); await p.evaluate(() => { MBD.home().data.intro = true; }); await p.click('#play');
    await p.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("gfx")', { timeout: 120000 });
    const s = await p.evaluate(() => { const g = MBD.nov().get('gfx'); for (let k = 0; k < 60 && !g.done && g.on; k++) g.update(); return { ...g.stats, errs: MBD.nov().errs }; });
    if (q === 'high') { ck('alto: microrrelevo, vidros e metais aplicados', s.on && s.done && s.detail > 20 && s.glass > 0 && s.metal > 0 && s.shadow === 0, s);
      const u = await p.evaluate(() => { const G = window.__G, g = MBD.nov().get('gfx'); G.lightened = true; g.update(); const left = g.touched.length; G.lightened = false; return { ...g.stats, left }; }); ck('modo leve desfaz o pacote', u.undone && !u.on && u.left === 0, u); }
    else ck('baixo: pacote desligado (nada alterado)', !s.on && s.detail === 0, s);
    ck(q + ': sem erros', !errs.length && !s.errs.length, errs.slice(0, 3)); await p.close(); }
  console.log(fail.length ? 'FAILED: ' + fail.join(' | ') : 'ALL PASS'); await b.close(); process.exit(fail.length ? 1 : 0); })().catch(e => { console.log('FATAL', e.message); process.exit(2); });