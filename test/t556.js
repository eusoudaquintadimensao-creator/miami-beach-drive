// t556: HUD dentro do carro — N Neutro abaixo do R Ré (toque), Buzina Cristal fora do VEL/Ré/Freio/N/marcha e demais botões,
// ⏸/↩ (edgeCol) sem descer sobre Sair/Freio/Ré/N. Zero erros de console.
// Uso: PORT=8956 node test/t556.js [tag]   (SHOTS=/workspace/t556 salva t556-<tag>-<WxH>.png)
const puppeteer = require('puppeteer-core');
const path = require('path');
const PORT = process.env.PORT || 8956, SHOTS = process.env.SHOTS || '';
const TAG = process.argv[2] || 'solara';
const VPS = [[1280, 720, false], [844, 390, true], [390, 844, true]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
async function closeOverlays(page) {
  await page.evaluate(() => { const c = document.getElementById('corr508Close'); if (c) c.click(); const tv = MBD.nov && MBD.nov() && MBD.nov().get('solara553'); try { if (tv && tv.close) tv.close(true); } catch (e) {} for (const b of document.querySelectorAll('#solara553Card button')) { if (/fechar/i.test(b.getAttribute('aria-label') || b.title || '')) { b.click(); break; } } });
}
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

(async () => {
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  try {
    for (const [w, h, touch] of VPS) {
      const vp = w + 'x' + h;
      const page = await browser.newPage();
      await page.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
      const errs = [];
      page.on('pageerror', e => errs.push('pageerror: ' + e.message));
      page.on('console', m => { if (m.type() === 'error' && !/favicon|suno\.com|aguia-solar-som|ERR_/.test(m.text())) errs.push('console: ' + m.text()); });
      await page.evaluateOnNewDocument(() => { try { localStorage.clear(); localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); } catch (e) {} });
      await page.goto('http://127.0.0.1:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 120000 });
      await page.waitForFunction('window.MBD_READY === true', { timeout: 120000 });
      await sleep(500);
      if (touch) await page.tap('#play'); else await page.click('#play');
      await sleep(3000);
      await page.evaluate(() => {
        const G = window.__G; const p = G.player;
        const cars = G.vehicles.filter(v => !v.spec.air && !v.spec.boat && !v.npc && !v.driver && !/moto|bike|scooter/i.test(v.type));
        cars.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
        if (p.vehicle) G.leaveCar(true);
        MBD.enterVehicle(cars[0]);
        for (let i = 0; i < 300 && (!G.player.vehicle || G.enterAnim); i++) MBD.sim(1, 1 / 30);
      });
      try { await page.waitForFunction(() => !!(window.__G && window.__G.vidro531 && window.__G.vidro531.items), { timeout: 90000 }); } catch (e) {}
      // desbloqueia a Buzina Cristal (10 colecionáveis) e fecha janelas que cobrem o HUD (corrida/TV da Solara)
      await page.evaluate(() => { const v = window.__G.vidro531; let n = 0; for (const it of v.items) { if (v.getProgress().hornUnlocked) break; if (v.collectItem(it)) n++; } try { v.closeMenu && v.closeMenu(); } catch (e) {} });
      await sleep(1500);
      await page.evaluate(() => { const c = document.getElementById('corr508Close'); if (c) c.click(); for (const b of document.querySelectorAll('#solara553Card button')) { if (/[×x✕]/i.test(b.textContent) || /fechar/i.test(b.getAttribute('aria-label') || b.title || '')) { b.click(); break; } } });
      await sleep(12000);
      await closeOverlays(page); await sleep(700);
      const res = await page.evaluate(() => {
        const vis = e => { if (!e || e.hidden) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.08) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
        const R = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
        const area = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
        const name = e => e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '');
        const all = [...new Set([...document.querySelectorAll('button, [role=button], a.btn, #drvCruise, #drvRev, #drvBrake, #drvGear, #bNeutral, #bAct, #edgeCol')])].filter(vis);
        const driving = !!(window.__G && window.__G.player && window.__G.player.vehicle); window.__cls556 = document.body.className;
        const horn = document.getElementById('vidro531HornBtn');
        let out_cls = ''; const out = { driving, hornPresent: !!horn, hornVisible: vis(horn), hornHits: [], edgeHits: [], visibleButtons: all.map(name) };
        if (vis(horn)) {
          const hr = R(horn);
          out.hornRect = hr;
          for (const b of all) { if (b === horn || horn.contains(b)) continue; const a = area(hr, R(b)); if (a > 0) out.hornHits.push(name(b) + ':' + Math.round(a)); }
        }
        const ids = ['drvCruise', 'drvRev', 'drvBrake', 'bNeutral', 'drvGear'].map(i => document.getElementById(i)).filter(vis);
        out.keyVisible = ids.map(name);
        const ec = ['bPause', 'bBack'].map(i => document.getElementById(i)).filter(vis);
        const col = document.getElementById('edgeCol');
        const targets = ['bAct', 'drvBrake', 'drvRev', 'bNeutral'].map(i => document.getElementById(i)).filter(vis);
        for (const e of ec.concat(vis(col) ? [col] : [])) for (const t of targets) { if (e.contains(t)) continue; const a = area(R(e), R(t)); if (a > 0) out.edgeHits.push(name(e) + 'x' + name(t) + ':' + Math.round(a)); }
        out.cls = window.__cls556; out.edge = ec.map(e => name(e) + ' ' + JSON.stringify(R(e)));
        const n = document.getElementById('bNeutral'), rev = document.getElementById('drvRev');
        out.nVis = vis(n); out.revVis = vis(rev);
        if (out.nVis && out.revVis) {
          const a = R(n), b = R(rev);
          out.n = a; out.rev = b;
          out.below = a.t >= b.b - 1;
          out.dxCenter = Math.abs((a.l + a.r) / 2 - (b.l + b.r) / 2);
          out.dxRight = Math.abs(a.r - b.r);
        }
        return out;
      });
      console.log('[' + vp + '] ' + JSON.stringify(res));
      ok(res.driving, '[' + vp + '] dentro do carro (jogador no veículo)');
      ok(res.hornPresent && res.hornVisible, '[' + vp + '] vidro531 carregado e #vidro531HornBtn visível');
      ok(res.hornHits.length === 0, '[' + vp + '] Buzina com interseção 0 com todos os botões visíveis ' + JSON.stringify(res.hornHits));
      ok(res.edgeHits.length === 0, '[' + vp + '] ⏸/↩ (#edgeCol) com interseção 0 com Sair/Freio/Ré/N ' + JSON.stringify(res.edgeHits));
      if (touch) {
        ok(res.nVis && res.revVis, '[' + vp + '] N Neutro e R Ré visíveis (toque)');
        ok(res.below, '[' + vp + '] N abaixo do R (N.top=' + (res.n && Math.round(res.n.t)) + ', R.bottom=' + (res.rev && Math.round(res.rev.b)) + ')');
        ok(res.dxCenter <= 3 || res.dxRight <= 3, '[' + vp + '] N alinhado na coluna do R (Δcentro=' + Math.round(res.dxCenter || 0) + ', Δdireita=' + Math.round(res.dxRight || 0) + ')');
      } else {
        console.log('INFO [' + vp + '] desktop: N visível=' + res.nVis + ', Ré visível=' + res.revVis + ' (regra do N abaixo da Ré vale para toque)');
      }
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 't556-' + TAG + '-' + vp + '.png') });
      ok(errs.length === 0, '[' + vp + '] errs: ' + JSON.stringify(errs));
      await page.close();
    }
  } finally { await browser.close(); }
  console.log(fails.length ? 'RESULT FAIL (' + fails.length + ')' : 'RESULT PASS');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
