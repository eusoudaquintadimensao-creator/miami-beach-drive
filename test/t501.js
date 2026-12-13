// t501: ✈️ Jogo de Avião (Solara Rota 5D, cópia do app Lourdes dentro do Solara Bay) pelo celular do jogo: abre em tela cheia, voa um pouco,
// o Solara Bay fica parado (sem desenhar), ✕ fecha e o jogo volta. Nada é carregado do site da Lourdes nem do Google.
const puppeteer = require('puppeteer-core'); const fs = require('fs');
const PORT = process.env.PORT || 8811, KEY = process.env.KEYP || 'mbd', SHOTS = process.env.SHOTS || ''; const W = +process.argv[2] || 390, H = +process.argv[3] || 844, TAG = process.argv[4] || 'x';
const sleep = ms => new Promise(r => setTimeout(r, ms)); const fails = []; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
(async () => { const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await b.newPage(); const errs = [], ferrs = [], hosts = new Set(), bad = []; const touch = W < 900;
  page.on('pageerror', e => (String(e.message).includes('maplibre') ? ferrs : errs).push(e.message));
  page.on('request', q => { try { const u = new URL(q.url()); hosts.add(u.host); if (/conhecimento-solar|google\.com\/maps|\/api\/rota/.test(q.url())) bad.push(q.url().slice(0, 90)); } catch (e) { } });
  await page.setViewport({ width: W, height: H, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 }); await page.evaluate((K) => localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })), KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 }); await page.evaluate(() => { MBD.home().data.intro = true; }); await page.click('#play');
  await page.waitForFunction('window.__G && window.__G.started', { timeout: 180000 }); await sleep(1500);
  const ev = (f, ...a) => page.evaluate(f, ...a);
  const shot = async (n) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: SHOTS + '/' + n + '-' + TAG + '.png' }); };
  const before = await ev(() => performance.getEntriesByType('resource').filter(e => /\/aviao\//.test(e.name)).length); ok(before === 0, 'nada do jogo de avião baixado antes de abrir (' + before + ')');
  await ev(() => document.getElementById('bPhone').click()); await sleep(800);
  const app = await ev(() => { const a = document.querySelector('#phBody .app[data-p="aviao"]'); if (!a) return null; const r = a.getBoundingClientRect(); return { txt: a.textContent, inView: r.width > 20 && r.bottom <= innerHeight && r.top >= 0 }; });
  ok(app && /Avi/.test(app.txt), 'celular mostra o app ✈️ Jogo de Avião ' + JSON.stringify(app));
  if (app && !app.inView) await ev(() => document.querySelector('#phBody .app[data-p="aviao"]').scrollIntoView({ block: 'center' }));
  await shot('celular-app-aviao');
  const t0 = await ev(() => window.__G.t);
  await page.click('#phBody .app[data-p="aviao"]'); await sleep(500);
  const box = await ev(() => ({ open: !document.getElementById('rotaBox').hidden, rotaOpen: !!window.__G.rotaOpen, phone: !document.getElementById('phone').hidden, tit: document.getElementById('rotaTit').textContent, src: document.getElementById('rotaFrame').src }));
  ok(box.open && box.rotaOpen && !box.phone && /Avi/.test(box.tit) && /\/aviao\/index\.html\?embed=1&auto=aviao&miami=1/.test(box.src) && !/conhecimento-solar/.test(box.src), 'abre em tela cheia a cópia local ' + JSON.stringify(box));
  let fr = null; for (let i = 0; i < 60 && !fr; i++) { fr = page.frames().find(f => /\/aviao\/index\.html/.test(f.url())); if (!fr) await sleep(500); }
  ok(!!fr, 'iframe do jogo de avião carregou');
  let st = null; for (let i = 0; fr && i < 90; i++) { st = await fr.evaluate(() => { const R = window.Rota; return R && R.jogo ? { modo: R.jogo.modo, rodando: !!R.jogo.rodando, ab: !document.getElementById('abertura') || document.getElementById('abertura').hidden, p: R.aviao && R.aviao.p ? R.aviao.p.slice() : null, map: !!R.map } : null; }).catch(() => null); if (st && st.modo === 'aviao' && st.rodando) break; await sleep(1000); }
  ok(st && st.modo === 'aviao' && st.rodando && st.map && st.p && Math.abs(st.p[0] - 25.79) < 0.3 && Math.abs(st.p[1] + 80.13) < 0.3, 'jogo de avião rodando no modo avião sobre Miami Beach ' + JSON.stringify(st));
  // voar um pouco: acelera pelo teclado dentro do jogo e (no toque) também pela simulação do próprio jogo
  if (fr) { await fr.evaluate(() => { window.focus(); }); for (const k of ['KeyW', 'ShiftLeft', 'ArrowUp']) { await page.keyboard.down(k); } await sleep(6000); for (const k of ['KeyW', 'ShiftLeft', 'ArrowUp']) await page.keyboard.up(k); }
  const st2 = fr ? await fr.evaluate(() => { const A = window.Rota.aviao; return { p: A.p.slice(), V: +(A.V || 0).toFixed(1), alt: +(A.alt || 0).toFixed(0) }; }).catch(e => ({ e: e.message })) : null;
  const moved = st && st.p && st2 && st2.p ? Math.hypot((st2.p[0] - st.p[0]) * 111000, (st2.p[1] - st.p[1]) * 111000 * Math.cos(st.p[0] * Math.PI / 180)) : 0;
  ok(st2 && st2.V > 0 && moved > 1, 'o avião anda (V ' + (st2 && st2.V) + ' m/s, ' + moved.toFixed(0) + ' m)');
  await sleep(2500); await shot('aviao-dentro-do-solara-bay');
  const cover = await ev(() => { const r = []; for (const x of [[0.5, 0.08], [0.5, 0.5], [0.1, 0.9], [0.9, 0.9]]) { const e = document.elementFromPoint(innerWidth * x[0], innerHeight * x[1]); if (e && !e.closest('#rotaBox')) r.push((e.id || e.className || e.tagName) + ''); } return r; }); ok(!cover.length, 'nada do Solara Bay por cima do avião ' + JSON.stringify(cover));
  const t1 = await ev(() => window.__G.t); ok(Math.abs(t1 - t0) < 0.05, 'Solara Bay parado enquanto o avião está aberto (t ' + t0.toFixed(2) + ' → ' + t1.toFixed(2) + ')');
  await page.click('#rotaClose'); await sleep(1500);
  const cl = await ev(() => ({ hidden: document.getElementById('rotaBox').hidden, rotaOpen: !!window.__G.rotaOpen, paused: !!window.__G.paused, src: document.getElementById('rotaFrame').getAttribute('src') }));
  ok(cl.hidden && !cl.rotaOpen && !cl.paused && (!cl.src || cl.src === 'about:blank'), '✕ fecha e solta o jogo de avião ' + JSON.stringify(cl));
  const t2 = await ev(() => window.__G.t); await sleep(2000); const t3 = await ev(() => window.__G.t); ok(t3 > t2, 'Solara Bay voltou a rodar (t ' + t2.toFixed(2) + ' → ' + t3.toFixed(2) + ')');
  // abrir de novo pelo celular e fechar com Esc
  await ev(() => document.getElementById('bPhone').click()); await sleep(600); await ev(() => document.querySelector('#phBody .app[data-p="aviao"]').click()); await sleep(3000);
  await ev(() => document.getElementById('rotaClose').focus()); await page.keyboard.press('Escape'); await sleep(800);
  ok(await ev(() => document.getElementById('rotaBox').hidden && !window.__G.paused), 'abre de novo e Esc volta ao jogo');
  ok(!bad.length, 'nada carregado do site da Lourdes, da API de chat ou do Google ' + JSON.stringify(bad.slice(0, 3)));
  console.log('hosts', [...hosts].join(' '));
  const nerr = await ev(() => (MBD.nov() && MBD.nov().errs) || []); ok(!nerr.length && !errs.length, 'sem erros ' + JSON.stringify(nerr.concat(errs).slice(0, 3)) + (ferrs.length ? ' (mapa: ' + ferrs.length + ')' : ''));
  console.log(fails.length ? 'FAIL t501 ' + TAG + ' (' + fails.length + ')' : 'PASS t501 ' + TAG); await b.close(); process.exit(fails.length ? 1 : 0); })().catch(e => { console.log('ERR', e.message); process.exit(1); });
