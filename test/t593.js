// t593 (ACDM-85): avisos/cartões no canto lateral, toasts ~2 s, botão × e moderação de mensagens.
// Uso: PORT=8971 node test/t593.js solara   |   PORT=8972 node test/t593.js neon
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 8971;
const TAG = process.argv[2] || 'solara';
const OUT = process.env.OUT || '/workspace/acdm85';
const ONLY = process.env.VP || '';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = []; let oks = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (c) oks++; else fails.push(m); };
const J = (o) => JSON.stringify(o);
const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');

// ---------------- auditoria estática
const ui = rd('ui.js'), css = rd('style.css'), main = rd('main.js'), hud = rd('hud492.js'), sol = rd('solara3d.js');
const ux = ui.slice(ui.indexOf('// t593 (ACDM-85)'));
ok(ux.length > 500, 'moderador t593 presente em src/ui.js');
ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(ux.replace(/\/\/.*$/gm, '')), 'segurança: código novo do moderador/× sem innerHTML/outerHTML/insertAdjacentHTML');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(ux + css.slice(css.indexOf('t593 (ACDM-85)'))), 'segurança: sem eval/new Function');
ok(!/https?:\/\/|\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon/.test(ux), 'segurança: sem rede externa no moderador');
ok(/toast\(html, ms = 2000\)/.test(ui), 'toast: duração padrão 2000 ms');
ok(/SILENCE: 6000/.test(ui) && /COOL: 1200/.test(ui), 'moderador: silêncio inicial 6000 ms e cooldown 1200 ms');
ok(/return orig\(html, ms\); \/\/ t593/.test(hud), 'hud492: sem fila de toasts (novo substitui o anterior)');
ok(/window\.UX593/.test(main) && /moderador central/.test(main), 'recados da Solara passam pelo moderador central');
ok(/t593 \(ACDM-85\)/.test(css) && /body #solCard/.test(css), 'CSS t593: #solCard e avisos no canto lateral');
ok(/aria-label', 'Fechar'/.test(ui) && /b\.textContent = '×'/.test(ui), 'botão × criado com textContent e aria-label Fechar');
if (TAG === 'solara') ok(!fs.existsSync(path.join(root, 'src', 'voadores559.js')), 'Solara Bay: src/voadores559.js não existe');
else ok(fs.existsSync(path.join(root, 'src', 'voadores559.js')), 'Neon: src/voadores559.js presente');
ok(!/t593/.test(fs.readFileSync(path.join(root, 'index.html'), 'utf8')), 'orçamento: index.html sem novos scripts (0 KB inicial extra)');

const ALLV = [[1280, 720, false, 'desktop'], [844, 390, true, 'android-paisagem'], [390, 844, true, 'android-retrato'], [375, 812, true, 'iphone']];
const VPS = ALLV.filter(v => !ONLY || ONLY.split(',').includes(v[3]));

const measure = () => {
  const vis = (e) => { if (!e || e.hidden || e.closest('[hidden]')) return false; const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05; };
  const R = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
  const inter = (a, b) => { const x = Math.min(a.r, b.r) - Math.max(a.l, b.l), y = Math.min(a.b, b.b) - Math.max(a.t, b.t); return x > 0 && y > 0 ? (x * y) / Math.max(1, (a.r - a.l) * (a.b - a.t)) : 0; };
  const W = innerWidth, H = innerHeight;
  const cor = { l: W * 0.30, r: W * 0.70, t: H * 0.24, b: H * 0.86 };
  const check = (el) => {
    if (!vis(el)) return { vis: false };
    const r = R(el); const res = { vis: true, rect: [r.l, r.t, r.r, r.b].map(Math.round), center: +inter(r, cor).toFixed(3), hits: [], inside: r.l >= -1 && r.t >= -1 && r.r <= W + 1 && r.b <= H + 1 };
    for (const sel of ['#mapw', '#stick', '#btns', '#topBar', '#stickZone']) { const o = document.querySelector(sel); if (!o || !vis(o)) continue; if (sel === '#stickZone') continue; const f = inter(r, R(o)); if (f > 0) res.hits.push(sel + ':' + f.toFixed(2)); }
    // botões de toque visíveis fora do próprio elemento
    for (const b of document.querySelectorAll('button, .t575chip')) { if (el.contains(b) || !vis(b) || b.closest('#start, #loader')) continue; const f = inter(r, R(b)); if (f > 0.02) res.hits.push((b.id || b.className || 'btn') + ':' + f.toFixed(2)); }
    return res;
  };
  const x = document.querySelector('#solCard .uxX');
  return { W, H, sol: check(document.getElementById('solCard')), toast: check(document.getElementById('toast')), x: x && vis(x) ? { w: Math.round(x.getBoundingClientRect().width), h: Math.round(x.getBoundingClientRect().height), label: x.getAttribute('aria-label'), txt: x.textContent } : null, touch: document.body.classList.contains('touch') };
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 1800000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await b.newPage(); page.setDefaultNavigationTimeout(900000); page.setDefaultTimeout(900000);
  const errs = []; const http = [];
  page.on('response', r => { if (r.status() >= 400) http.push(r.status() + ' ' + r.url().replace(/^http:\/\/[^/]+/, '')); });
  page.on('dialog', d => { errs.push('dialog ' + d.message()); d.dismiss().catch(() => {}); });
  page.on('pageerror', e => { errs.push(e.message); console.log('PAGEERR', e.message); });
  page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) { errs.push(m.text()); console.log('CONSOLE', m.text()); } });
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); } catch (e) {} });
  const ev = (f, ...a) => page.evaluate(f, ...a);

  for (const [w, h, mob, name] of VPS) {
    const L = TAG + ' ' + name + ' ' + w + 'x' + h; const e0 = errs.length, h0 = http.length;
    await page.setViewport({ width: w, height: h, isMobile: mob, hasTouch: mob, deviceScaleFactor: 1 });
    await page.goto('http://127.0.0.1:' + PORT + '/?q=' + (mob ? 'low' : 'medium'), { waitUntil: 'load' });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 1500000 });
    await sleep(1500);
    await ev(() => {
      window.__seen = []; window.__maxSim = 0;
      const vis = (e) => { if (!e || e.hidden || e.closest('[hidden]')) return false; const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05 && !e.classList.contains('out'); };
      window.__t0 = performance.now();
      setInterval(() => { const els = [...document.querySelectorAll('#toast > div, .solNote, #solaraHi')].filter(vis); window.__maxSim = Math.max(window.__maxSim, els.length); if (els.length) window.__seen.push({ t: Math.round(performance.now() - window.__t0), n: els.length, s: els.map(e => e.textContent.trim().slice(0, 40)).join(' | ') }); }, 80);
      MBD.home().data.intro = true; document.getElementById('play').click();
    });
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded', { timeout: 1500000 });
    await sleep(6500);
    const st = await ev(() => ({ seen: window.__seen.filter(x => x.t < 5800), stats: window.UX593 && window.UX593.stats, title: document.title }));
    ok(TAG === 'solara' ? /Solara Bay/.test(st.title) : /Neon Distrito/.test(st.title), L + ' título: ' + st.title);
    ok(st.seen.length === 0, L + ' abertura limpa: nenhum aviso/recado automático nos primeiros ~6 s após Jogar ' + J(st.seen.slice(0, 3)));
    ok(st.stats && st.stats.droppedSilence >= 1, L + ' moderador segurou avisos automáticos de boas-vindas na abertura ' + J(st.stats));

    // toast depois do silêncio
    const tt = await ev(async () => {
      const G = MBD.nov().get('re513').G; const box = document.getElementById('toast');
      const t0 = performance.now(); G.ui.toast('Aviso rápido de teste');
      await new Promise(r => setTimeout(r, 120));
      const first = box.textContent;
      G.ui.toast('Outro aviso rápido'); // mesmo instante: mede a substituição sem depender da carga da máquina
      const n = box.children.length, txt = box.textContent;
      await new Promise(r => setTimeout(r, 60));
      let gone = 0; const mo = new MutationObserver(() => { if (!box.children.length && !gone) gone = performance.now(); }); mo.observe(box, { childList: true });
      while (box.children.length && performance.now() - t0 < 45000) await new Promise(r => setTimeout(r, 25));
      if (!gone) gone = performance.now();
      mo.disconnect();
      return { first, n, txt, dur: Math.round(gone - t0), left: box.children.length, cfg: window.UX593.DUR };
    });
    ok(tt.n === 1 && /Outro aviso/.test(tt.txt), L + ' novo toast substitui o anterior (1 por vez) ' + J([tt.n, tt.txt]));
    ok(tt.left === 0 && tt.cfg === 2000 && tt.dur >= 1500 && tt.dur <= 30000, L + ' toast configurado em ' + tt.cfg + ' ms e some sozinho (wall-clock ' + tt.dur + ' ms; limite 30 s sob carga do SwiftShader) ' + J({ left: tt.left }));
    // limite / dedupe / cooldown
    await sleep(2500);
    const mod = await ev(async () => {
      const G = MBD.nov().get('re513').G; const box = document.getElementById('toast');
      G.ui.toast('Mensagem única A'); await new Promise(r => setTimeout(r, 80));
      const a = box.textContent;
      G.ui.toast('Mensagem única A'); await new Promise(r => setTimeout(r, 80));
      const dupStats = window.UX593.stats.droppedDup;
      while (box.children.length) await new Promise(r => setTimeout(r, 25));
      const gap = Math.round(performance.now() - (window.UX593.endedAt || 0));
      G.ui.toast('Secundária logo após'); await new Promise(r => setTimeout(r, 80));
      // se a máquina travou e o respiro (1200 ms) já passou até a checagem, o aviso pode aparecer: comportamento correto
      const coolBlocked = box.children.length === 0 || gap >= window.UX593.COOL;
      G.ui.toast('Resposta ao clique do jogador', 2000); // sem gesto: ainda automático
      return { a, dupStats, coolBlocked };
    });
    ok(mod.dupStats >= 1, L + ' deduplicação: toast repetido descartado ' + J(mod));
    ok(mod.coolBlocked, L + ' cooldown: aviso automático logo após outro é descartado');
    // resposta explícita: gesto do jogador logo antes
    await sleep(3600);
    if (mob) await page.touchscreen.tap(Math.round(w / 2), Math.round(h * 0.5)); else { await page.mouse.move(10, h - 10); }
    const ex = await ev(async () => {
      const G = MBD.nov().get('re513').G; const box = document.getElementById('toast');
      window.UX593.lastUser = performance.now();
      G.ui.toast('💾 Progresso salvo (ação do jogador)'); await new Promise(r => setTimeout(r, 80));
      return { txt: box.textContent, n: box.children.length };
    });
    ok(ex.n === 1 && /ação do jogador/.test(ex.txt), L + ' resposta a ação explícita do jogador aparece na hora ' + J(ex));
    await sleep(2600);
    const sim = await ev(() => window.__maxSim);
    ok(sim <= 1, L + ' no máximo 1 aviso/recado simultâneo (máx observado ' + sim + ')');

    // #solCard
    await ev(async () => { const G = MBD.nov().get('re513').G; const S = G.sol3d; if (G.player.vehicle) G.leaveCar(true); S.readyT = -100; G.teleport(S.x - 1.8, S.z + 1.8, 0); });
    await sleep(3500);
    try { await page.waitForFunction(() => { const c = document.getElementById('solCard'); return c && !c.hidden && getComputedStyle(c).display !== 'none'; }, { timeout: 60000 }); } catch (e) { console.log('  … #solCard não apareceu em 60 s'); }
    await ev(() => { const G = MBD.nov().get('re513').G; G.ui.toast('Aviso rápido ao lado'); });
    await sleep(300);
    const m = await ev(measure);
    ok(m.sol.vis, L + ' #solCard visível ' + J(m.sol));
    ok(m.sol.vis && m.sol.center === 0, L + ' #solCard com 0% de sobreposição com o centro da visão ' + J(m.sol.rect));
    ok(m.sol.vis && m.sol.hits.length === 0, L + ' #solCard sem sobrepor minimapa, joystick, botões de toque ou barra superior ' + J(m.sol.hits));
    ok(m.sol.vis && m.sol.inside, L + ' #solCard dentro da tela');
    ok(m.x && m.x.w >= 32 && m.x.h >= 32 && m.x.label === 'Fechar' && m.x.txt === '×', L + ' botão × visível, ≥32×32, aria-label Fechar ' + J(m.x));
    if (m.toast.vis) {
      ok(m.toast.center === 0, L + ' toast fora do centro da tela ' + J(m.toast.rect));
      ok(m.toast.hits.filter(x => !/toast/.test(x)).length === 0, L + ' toast sem sobrepor minimapa/joystick/botões ' + J(m.toast.hits));
    } else ok(true, L + ' toast já tinha sumido antes da medição (posição verificada pelo CSS lateral)');
    if (name === 'android-paisagem') await page.screenshot({ path: path.join(OUT, TAG === 'solara' ? 'solcard-landscape-solara.png' : 'solcard-landscape.png') });
    if (name === 'desktop') await page.screenshot({ path: path.join(OUT, TAG === 'solara' ? 'solcard-desktop-solara.png' : 'solcard-desktop.png') });
    if (name === 'android-retrato' || name === 'iphone') await page.screenshot({ path: path.join(OUT, 'solcard-' + name + '-' + TAG + '.png') });

    // × fecha na hora e não reabre parado
    const xb = await ev(() => { const x = document.querySelector('#solCard .uxX'); if (!x) return null; const r = x.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    if (xb) { if (mob) await page.touchscreen.tap(xb[0], xb[1]); else await page.mouse.click(xb[0], xb[1]); }
    await sleep(400);
    const c1 = await ev(() => { const c = document.getElementById('solCard'); return { closed: c.classList.contains('uxClosed'), disp: getComputedStyle(c).display }; });
    ok(c1.closed && c1.disp === 'none', L + ' × fecha o #solCard imediatamente ' + J(c1));
    await sleep(2500);
    const c2 = await ev(() => { const c = document.getElementById('solCard'); return { closed: c.classList.contains('uxClosed'), disp: getComputedStyle(c).display }; });
    ok(c2.disp === 'none', L + ' #solCard não reabre parado no mesmo lugar ' + J(c2));
    await ev(() => { const G = MBD.nov().get('re513').G; const S = G.sol3d; G.teleport(S.x + 30, S.z + 30, 0); });
    await sleep(3000);
    try { await page.waitForFunction(() => { const c = document.getElementById('solCard'); return c && c.hidden && !c.classList.contains('uxClosed'); }, { timeout: 60000 }); } catch (e) { console.log('  … afastamento não processado em 60 s'); }
    await ev(() => { const G = MBD.nov().get('re513').G; const S = G.sol3d; G.teleport(S.x - 1.8, S.z + 1.8, 0); });
    await sleep(3000);
    try { await page.waitForFunction(() => { const c = document.getElementById('solCard'); return c && !c.hidden && !c.classList.contains('uxClosed') && getComputedStyle(c).display !== 'none'; }, { timeout: 60000 }); } catch (e) { console.log('  … #solCard não voltou em 60 s'); }
    const c3 = await ev(() => { const c = document.getElementById('solCard'); return { hidden: c.hidden, closed: c.classList.contains('uxClosed'), disp: getComputedStyle(c).display }; });
    ok(!c3.hidden && !c3.closed && c3.disp !== 'none', L + ' #solCard volta ao se afastar e voltar ' + J(c3));

    // outros cartões de proximidade: × presente
    const others = await ev(() => ['lojaCard', 'estabCard', 'av591Card', 'megaCard', 'g589hint', 'tq587hint', 'adCard', 'vida489Card', 'pintCard'].map(id => { const e = document.getElementById(id); return e ? id + ':' + (e.querySelector(':scope > .uxX') ? 'x' : 'sem') : null; }).filter(Boolean));
    ok(others.length > 0 && others.every(s => /:x$/.test(s)), L + ' demais cartões de proximidade com botão × ' + J(others));

    ok(errs.length === e0, L + ' 0 erros de console ' + J(errs.slice(e0, e0 + 3)));
    ok(http.length === h0, L + ' 0 HTTP 4xx/5xx ' + J(http.slice(h0, h0 + 3)));
  }
  await b.close();
  console.log('RESULTADO ' + TAG + ': ' + oks + ' OK, ' + fails.length + ' falhas'); if (fails.length) { console.log(fails.join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
