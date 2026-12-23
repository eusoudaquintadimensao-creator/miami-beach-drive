// t489: moedas/prêmios nas lojas, energia, barbearia, lanchonete energia, metrô (moedas a bordo + missão + quiz, marcador)
const puppeteer = require('puppeteer-core');
const PORT = process.env.PORT || 8795, KEY = process.env.KEYP || 'mbd', BASE = 'http://localhost:' + PORT + '/';
const [,, W = 1280, H = 720, out = 'd'] = process.argv; const sleep = ms => new Promise(r => setTimeout(r, ms)); const SHOTS = process.env.SHOTS || '';
(async () => {
  const fail = []; const ck = (n, ok, info) => { console.log((ok ? 'ok   ' : 'FAIL ') + n + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 300) : '')); if (!ok) fail.push(n); };
  const mobile = Math.min(+W, +H) < 600;
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage(); await page.setViewport({ width: +W, height: +H, isMobile: mobile, hasTouch: mobile });
  const errs = []; page.on('console', m => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) errs.push(m.text()); }); page.on('pageerror', e => errs.push('PAGE: ' + e.message));
  await page.goto(BASE + '?q=' + (process.env.Q || 'medium'), { waitUntil: 'load', timeout: 180000 });
  await page.evaluate((K) => { localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.removeItem('mbd-moedas-v1'); }, KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { MBD.home().data.intro = true; }); await page.click('#play'); await sleep(1500);
  const ev = (f, ...a) => page.evaluate(f, ...a);
  const shot = async (name) => { if (!SHOTS) return; await sleep(500); await page.screenshot({ path: SHOTS + '/' + name + '.jpg', type: 'jpeg', quality: 82 }); };
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("vida")', { timeout: 120000 });
  const h = await ev(() => { const N = MBD.nov(); const V = N.get('vida'); return { errs: N.errs, hud: !!document.getElementById('vida489Hud'), c: V.count, txt: document.querySelector('#vida489Hud .vc').textContent, coins: V.coins.length }; });
  ck('hub carrega vida489 sem erros + HUD de moedas', h.hud && !h.errs.length && h.c === 0 && h.coins >= 30, h);
  // moeda e prêmio dentro do Café Maré
  const c1 = await ev(async () => { const G = window.__G, V = MBD.nov().get('vida'); const E = G.estab || G.estabs; E.enter(E.shops.find(s => s.id === 'cafe')); MBD.sim(1, 1 / 20); const c = V.coins.find(c => c.id === 'e:cafe:1'), p = V.coins.find(c => c.id === 'e:cafe:p');
    MBD.teleport(c.x, c.z, 0); MBD.sim(0.5, 1 / 20); const a = V.count; MBD.teleport(p.x, p.z, 0); MBD.sim(0.5, 1 / 20); const b = V.count; const sv = JSON.parse(localStorage.getItem('mbd-moedas-v1')); return { a, b, saved: sv.c, got: Object.keys(sv.got).length, vis: c.m.visible }; });
  ck('moeda (+1) e prêmio (+10) dentro da loja, salvos', c1.a === 1 && c1.b === 11 && c1.saved === 11 && c1.got === 2 && !c1.vis, c1);
  await shot(out + '-loja-moedas');
  // energia: zera → cansado; comer no café → recarrega
  const en = await ev(() => { const G = window.__G, V = MBD.nov().get('vida'); V.st.e = 0; MBD.sim(0.3, 1 / 20); const tired = G.tired; G.save.money = 500; V.st.c = 300; const E = G.estab || G.estabs; const s = E.shops.find(s => s.id === 'cafe'); E.cool = 0; E.order(s); MBD.sim(0.3, 1 / 20); return { tired, e: Math.round(V.st.e), after: G.tired, bar: document.querySelector('#vida489Hud .ve i').style.width }; });
  ck('t562: energia zerada NÃO cansa nem impede correr; comida recarrega a barra', en.tired === false && en.e >= 29 && en.after === false, en);
  // lanchonete energia + barbearia existem e entram
  const bb = await ev(() => { const G = window.__G, V = MBD.nov().get('vida'); const E = G.estab || G.estabs; const s = E.shops.find(s => s.id === 'energia'); E.cool = 0; E.enter(s); MBD.sim(0.5, 1 / 20); V.st.e = 10; V.st.c = 300; E.cool = 0; E.order(s); const e2 = Math.round(V.st.e);
    const b = E.shops.find(s => s.id === 'barbearia'); E.enter(b); MBD.sim(0.6, 1 / 20); const here = E.here && E.here.id; E.act(); const open = !document.getElementById('vida489Card').hidden; const n = document.querySelectorAll('#vida489Card button[data-k="hair"]').length;
    V.st.c = 50; V.cool = 0; const c0 = V.count; document.querySelector('#vida489Card button[data-k="hair"][data-i="2"]').click(); const hc = V.st.hc; V.cool = 0; document.querySelector('#vida489Card button[data-k="beard"]').click();
    return { e2, here, open, n, hc, spent: c0 - V.count, bd: V.st.bd, beard: !!(V.beard && V.beard.parent), saved: JSON.parse(localStorage.getItem('mbd-moedas-v1')).hc }; });
  ck('Lanchonete Energia (+60) e barbearia (cor do cabelo + barba em moedas, salvo)', bb.e2 >= 69 && bb.here === 'barbearia' && bb.open && bb.n === 6 && bb.hc === 2 && bb.spent === 14 && bb.bd && bb.beard && bb.saved === 2, bb);
  await shot(out + '-barbearia');
  // segurança: valor editado / lixo no localStorage
  const sec = await ev(() => { const V = MBD.nov().get('vida'); localStorage.setItem('mbd-moedas-v1', JSON.stringify({ c: 99999, e: 500, hc: 77, bd: 'x', s: 'zzz', got: { '<img>': 1, ok: 'a' } })); const a = V.load(); localStorage.setItem('mbd-moedas-v1', '{quebrado'); const b = V.load(); const r = V.add(5000); V.save(); return { a, b, r, xss: document.querySelectorAll('#vida489Card img').length }; });
  ck('localStorage validado (assinatura, limites, lixo) + teto por chamada', sec.a.c <= 50 && sec.a.e === 100 && sec.a.hc === -1 && sec.a.bd === false && Object.keys(sec.a.got).length === 0 && sec.b.c === 0 && sec.xss === 0, sec);
  // metrô: marcador + embarque, moedas dentro do vagão, missão e quiz
  const mt = await ev(async () => { const G = window.__G, Mo = MBD.nov().get('metro'), V = MBD.nov().get('vida'); const m = await import(new URL('src/metro.js', location.href)); const E = G.estab || G.estabs; if (E.here) E.exit(E.here);
    MBD.teleport(m.METRO.kioskA[0] + 1, m.METRO.kioskA[1] - 4, 0); MBD.sim(0.5, 1 / 10); Mo.act(); const auto = !!(Mo.wait || Mo.ride); let guard = 0; while (!Mo.ride && guard++ < 3000) MBD.sim(1, 1 / 10); const rode = !!Mo.ride; MBD.sim(0.3, 1 / 20);
    const tc = V.trainCoins; const c0 = V.count; let n = 0; for (const c of tc.list) { if (n >= 9) break; Mo.ride.lx = c.lx; Mo.ride.lz = c.lz; Mo.ride.sit = null; MBD.sim(0.12, 1 / 20); n++; }
    const got = V.count - c0; const quiz = !document.getElementById('vida489Card').hidden && document.querySelectorAll('#vida489Card button[data-k="quiz"]').length === 3; return { auto, rode, LEN: Mo.LEN, coinsInTrain: tc.list.length, got, mis: V.mis, quiz, marks: (Mo.marks || []).length }; });
  ck('metrô: marcador, trem 44 m, moedas a bordo, missão (+20) e quiz', mt.rode && mt.LEN === 44 && mt.coinsInTrain >= 12 && mt.got >= 28 && mt.mis && mt.mis.done && mt.quiz && mt.marks === 2, mt);
  await shot(out + '-metro-quiz');
  const qz = await ev(() => { const V = MBD.nov().get('vida'); const c0 = V.count; V.cool = 0; const ok = V.quizQ[2]; document.querySelector('#vida489Card button[data-k="quiz"][data-i="' + ok + '"]').click(); return { d: V.count - c0, hidden: document.getElementById('vida489Card').hidden }; });
  ck('quiz certo = +10 moedas', qz.d === 10 && qz.hidden, qz);
  ck('sem erros de página', errs.length === 0, errs.slice(0, 4));
  console.log(fail.length ? 'FAILED: ' + fail.join(' | ') : 'ALL PASS'); await browser.close(); process.exit(fail.length ? 1 : 0);
})().catch(e => { console.log('FATAL', e.message); process.exit(2); });
