// t492: nenhuma mensagem nem botão cobre o rosto (cabeça) da personagem — celular em pé (retrato), deitado (paisagem) e PC.
// Projeta a caixa da cabeça na tela e verifica que nenhum elemento visível do HUD (texto, botão, painel) cruza esse retângulo.
// Cenas: a pé, com mensagens (toast + aviso grande + prompt + nota), celular aberto, dentro do metrô (e trocando as câmeras do trem, se houver).
// uso: node t492.js W H out   (PORT, KEYP, SHOTS, STRICT=0 só relata)
const puppeteer = require('puppeteer-core');
const PORT = process.env.PORT || 8795, KEY = process.env.KEYP || 'mbd', BASE = 'http://localhost:' + PORT + '/';
const [,, W = 1280, H = 720, out = 'd'] = process.argv; const sleep = ms => new Promise(r => setTimeout(r, ms)); const SHOTS = process.env.SHOTS || '';
const UA = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';
(async () => {
  const fail = []; const ck = (n, ok, info) => { console.log((ok ? 'ok   ' : 'FAIL ') + n + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 420) : '')); if (!ok) fail.push(n); };
  const mobile = Math.min(+W, +H) < 600;
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage(); if (mobile) await page.setUserAgent(UA);
  await page.setViewport({ width: +W, height: +H, isMobile: mobile, hasTouch: mobile });
  const errs = []; page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource/.test(m.text())) errs.push(m.text()); }); page.on('pageerror', e => errs.push('PAGE: ' + e.message));
  await page.goto(BASE + '?q=' + (process.env.Q || 'medium'), { waitUntil: 'load', timeout: 180000 });
  await page.evaluate((K) => { localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })); }, KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { MBD.home().data.intro = true; }); await page.click('#play'); await sleep(1500);
  const ev = (f, ...a) => page.evaluate(f, ...a);
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded', { timeout: 120000 });
  await ev(() => { const s = document.createElement('style'); s.textContent = '*{animation-duration:0s!important;transition-duration:0s!important}'; document.head.appendChild(s); });
  // mede: cabeça projetada x elementos visíveis do HUD
  const probe = () => ev(() => {
    const G = window.__G, cam = MBD.cam(), hero = G.hero, p = G.player; const hk = Math.max(0.9, Math.min(1.5, hero.heightK || 1));
    cam.updateMatrixWorld(); const Vc = cam.position.clone();
    const gp = hero.g.getWorldPosition(Vc.clone()); const pts = [];
    for (const dx of [-0.2, 0.2]) for (const dz of [-0.2, 0.2]) for (const dy of [1.42, 1.9]) { const q = gp.clone(); q.x += dx; q.z += dz; q.y += dy * hk; q.project(cam); if (q.z < 1 && q.z > -1) pts.push([(q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight]); }
    if (pts.length < 4) return { head: null };
    const hd = { left: Math.min(...pts.map(a => a[0])), right: Math.max(...pts.map(a => a[0])), top: Math.min(...pts.map(a => a[1])), bottom: Math.max(...pts.map(a => a[1])) };
    const VW = innerWidth, VH = innerHeight, AREA = VW * VH; const ov = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    const op = (el) => { let o = 1; for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || e.hidden) return 0; o *= +cs.opacity; } return o; };
    const off = []; const seen = new Set();
    const name = (el) => (el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : '')) + (el.closest('[id]') && !el.id ? '<' + el.closest('[id]').id : '');
    for (const el of document.body.querySelectorAll('*')) {
      if (el.tagName === 'CANVAS' && el.width > VW * 0.6) continue; if (el.id === 't492box' || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') continue;
      const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || !ov(r, { left: 0, top: 0, right: VW, bottom: VH })) continue;
      const cs = getComputedStyle(el); const rects = [];
      const bg = cs.backgroundColor, bga = /rgba?\(([^)]+)\)/.exec(bg); const bgOn = (bga && (bga[1].split(',')[3] === undefined || +bga[1].split(',')[3] > 0.06)) || cs.backgroundImage !== 'none';
      const painted = bgOn || ['BUTTON', 'IMG', 'SVG', 'VIDEO', 'INPUT', 'SELECT', 'CANVAS'].includes(el.tagName) || (parseFloat(cs.borderTopWidth) > 0 && !/rgba\(0, 0, 0, 0\)/.test(cs.borderTopColor));
      if (painted && r.width * r.height < AREA * 0.55) rects.push(r);
      for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { const rg = document.createRange(); rg.selectNodeContents(n); for (const q of rg.getClientRects()) if (q.width > 1) rects.push(q); }
      if (!rects.length) continue; const hit = rects.find(q => ov(q, hd)); if (!hit) continue; if (op(el) < 0.06) continue;
      const nm = name(el); if (seen.has(nm)) continue; seen.add(nm); off.push(nm + ' "' + (el.textContent || '').trim().slice(0, 24) + '"');
    }
    return { head: { x0: Math.round(hd.left), y0: Math.round(hd.top), x1: Math.round(hd.right), y1: Math.round(hd.bottom) }, off, inView: hd.left >= 0 && hd.right <= VW && hd.top >= 0 && hd.bottom <= VH };
  });
  const shot = async (name, pr) => { if (!SHOTS) return; if (pr && pr.head) await ev((h) => { const d = document.createElement('div'); d.id = 't492box'; Object.assign(d.style, { position: 'fixed', left: h.x0 + 'px', top: h.y0 + 'px', width: (h.x1 - h.x0) + 'px', height: (h.y1 - h.y0) + 'px', border: '2px dashed #00ff88', zIndex: 99, pointerEvents: 'none' }); document.body.appendChild(d); }, pr.head);
    await page.screenshot({ path: SHOTS + '/' + out + '-' + name + '.jpg', type: 'jpeg', quality: 80 }); await ev(() => { const d = document.getElementById('t492box'); if (d) d.remove(); }); };
  const scene = async (name, setup, settle = 900, noHeadOk = false) => { await ev(setup); await sleep(settle); let pr = await probe(); for (let i = 0; i < 6 && pr.head && pr.off.length; i++) { await sleep(350); pr = await probe(); } ck(name + (noHeadOk ? ': (vista da janela: personagem fora do quadro ou) ' : ': ') + 'cabeça na tela e sem HUD por cima', (noHeadOk && !pr.head) || (pr.head && pr.inView && pr.off.length === 0), pr); await shot(name, pr); return pr; };
  // 1) a pé
  await scene('a-pe', () => { MBD.sim(20, 1 / 30); });
  // 2) mensagens
  await scene('mensagens', () => { const G = window.__G; G.ui.toast('🌴 Bem-vindo(a) à orla! Toque no balcão para comprar e ganhar energia.', 9000); G.ui.toast('🪙 +5 moedas', 9000); G.ui.big('MISSÃO!'); clearTimeout(G.ui._bt); G.ui.prompt('<kbd>E</kbd> Entrar na loja da orla'); }, 500);
  const clutter = () => ev(() => { const vis = (e) => { if (!e) return false; const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05 && r.width > 4 && r.height > 4; };
    const toasts = [...document.querySelectorAll('#toast > div')].filter(vis).length, big = document.getElementById('big').classList.contains('on'), notes = [...document.querySelectorAll('.solNote')].filter(vis).length; return { toasts, big, notes, banners: (big ? 1 : 0) + notes }; });
  if (mobile && +W > +H) { await ev(() => { window.__G.ui.big('MISSÃO!'); clearTimeout(window.__G.ui._bt); window.__G.ui.toast('🪙 +5 moedas', 9000); }); await sleep(600); const cl = await clutter(); ck('paisagem: no máximo 1 aviso grande + 1 mensagem por vez (o resto em fila)', cl.toasts <= 1 && cl.banners <= 1, cl); }
  await ev(() => { const G = window.__G; G.ui.prompt(''); document.getElementById('big').classList.remove('on'); document.getElementById('toast').innerHTML = ''; if (G.hud492) G.hud492.q.length = 0; });
  // 3) celular aberto
  await scene('celular', () => { window.__G.ui.openPhone(); });
  if (mobile && +W > +H) { const po = await ev(() => { const ph = document.querySelector('#phone .ph'); const r = ph && ph.getBoundingClientRect(); const ns = [...document.querySelectorAll('.solNote')].map(n => n.getBoundingClientRect()).filter(q => q.width > 4); return { ov: ns.some(q => r && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top), n: ns.length }; }); ck('paisagem: recado da Solara não fica em cima do celular encostado', !po.ov, po); }
  await ev(() => window.__G.ui.closePhone()); await sleep(300);
  // 4) no metrô (e com mensagem)
  const hasMetro = await ev(() => !!(MBD.nov().get('metro')));
  if (hasMetro) {
    await scene('metro', () => { const Me = MBD.nov().get('metro'); Me.board('A'); for (let i = 0; i < 40; i++) MBD.sim(1, 1 / 30); });
    await scene('metro-msg', () => { window.__G.ui.toast('🚝 Próxima estação: Centro', 9000); window.__G.ui.big('ESTAÇÃO!'); clearTimeout(window.__G.ui._bt); }, 500);
    await ev(() => { document.getElementById('big').classList.remove('on'); document.getElementById('toast').innerHTML = ''; });
    const cams = await ev(() => { const Me = MBD.nov().get('metro'); return Me.camModes ? Me.camModes.length : 0; });
    for (let c = 1; c < cams; c++) { await scene('metro-cam' + c, () => { const Me = MBD.nov().get('metro'); Me.cycleCam(); for (let i = 0; i < 30; i++) MBD.sim(1, 1 / 30); }, 1200, c === 2); }
  }
  // 5) Linha Panorâmica (t493): viaduto alto, 3 câmeras
  const hasPano = await ev(() => !!(MBD.nov().get('panoramico')));
  if (hasPano) {
    await ev(() => { const Me = MBD.nov().get('metro'); if (Me && Me.ride) { Me.ride = null; } MBD.teleport(300, 0, 0); MBD.sim(5, 1 / 30); });
    const hi = await ev(async () => { const Pn = MBD.nov().get('panoramico'), G = window.__G; Pn.build(); const m = await import(new URL('src/panoramico.js', location.href)); let k = Pn.trainAtStation(1, 0); if (k < 0) { Pn.call(1); for (let i = 0; i < 80 && Pn.trainAtStation(1, 0) < 0; i++) MBD.sim(2, 1 / 20); k = Pn.trainAtStation(1, 0); }
      if (k < 0) return { err: 'sem trem' }; Pn.board(1, k); const st0 = Pn.stateOf(k); let best = 0, bs = 0; for (let u = 0; u < 400; u += 4) { const st = Pn.stateOf(k); } // procura o trecho mais alto adiante
      let maxH = 0, maxS = 0; for (let d = 0; d < m.PANO_INFO.len; d += 20) { const h = m.deckH(st0.s + d); if (h > maxH) { maxH = h; maxS = d; } }
      for (let e = 0; e < 1800; e += 2) { G.t += 2; const st = Pn.stateOf(k); if (st.at == null && m.deckH(st.s) > maxH * 0.9) break; } MBD.sim(10, 1 / 30);
      const st = Pn.stateOf(k); return { ride: !!Pn.ride, y: +G.player.y.toFixed(1), floor: m.PANO_GEOM.FLOOR, h: +m.deckH(st.s).toFixed(1), maxH: +maxH.toFixed(1), errs: MBD.nov().errs }; });
    ck('Panorâmica: no alto do viaduto (sobe bem acima das estações de 30 m) e a personagem vai junto', hi.ride && hi.h > 15 && Math.abs(hi.y - (hi.floor + hi.h)) < 2.5 && !hi.errs.length, hi);
    await scene('pano-cam1', () => { MBD.sim(10, 1 / 30); });
    await scene('pano-cam2', () => { MBD.nov().get('panoramico').cycleCam(); for (let i = 0; i < 40; i++) MBD.sim(1, 1 / 30); }, 1200);
    await scene('pano-cam3', () => { MBD.nov().get('panoramico').cycleCam(); for (let i = 0; i < 40; i++) MBD.sim(1, 1 / 30); }, 1200, true);
    if (SHOTS && out === 'd') { await ev(async () => { const m = await import(new URL('src/panoramico.js', location.href)); const c = document.createElement('canvas'); c.id = 't492map'; c.width = 1000; c.height = 800; Object.assign(c.style, { position: 'fixed', inset: '0', zIndex: 99, background: '#0d2a3d', width: '1000px', height: '800px' }); document.body.appendChild(c);
      const g = c.getContext('2d'), x0 = -1000, x1 = 1460, z0 = -1040, z1 = 930, k = Math.min(960 / (x1 - x0), 700 / (z1 - z0)), X = x => 20 + (x - x0) * k, Z = z => 80 + (z - z0) * k; g.fillStyle = '#d9c9a0'; g.fillRect(X(-681), Z(-719), 420 * k, 1435 * k); g.fillRect(X(30), Z(-681), 360 * k, 1360 * k); g.fillStyle = '#5c7a45'; g.fillRect(X(-1000), Z(-719), 319 * k, 1435 * k);
      const L = m.PANO_INFO.len; g.lineWidth = 6; for (let s = 0; s < L; s += 6) { const a = m.pathAt(s), b2 = m.pathAt(s + 6), h = m.deckH(s); g.strokeStyle = 'hsl(' + (200 - h * 5) + ',90%,' + (55 + h * 0.6) + '%)'; g.beginPath(); g.moveTo(X(a.x), Z(a.z)); g.lineTo(X(b2.x), Z(b2.z)); g.stroke(); }
      g.font = '700 15px sans-serif'; for (const st of m.PANO_GEOM.ST) { const q = m.pathAt(st.s); g.fillStyle = '#ffd27a'; g.beginPath(); g.arc(X(q.x), Z(q.z), 8, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillText(st.name + ' (30 m)', X(q.x) + 10, Z(q.z) - 8); }
      g.fillStyle = '#fff'; g.font = '800 26px sans-serif'; g.fillText('🚞 Linha Panorâmica · volta da cidade e ilhas · ' + (L / 1000).toFixed(1) + ' km', 20, 40); g.font = '600 17px sans-serif'; g.fillText('cor = altura do viaduto: azul 30 m (estações) → laranja ~66 m (mar e ilhas)', 20, 66); });
      await page.setViewport({ width: 1000, height: 800 }); await sleep(500); await page.screenshot({ path: SHOTS + '/' + out + '-pano-mapa.jpg', type: 'jpeg', quality: 85 }); await page.setViewport({ width: +W, height: +H }); await ev(() => document.getElementById('t492map').remove()); }
    const back = await ev(() => { const Pn = MBD.nov().get('panoramico'); Pn.cycleCam(); return Pn.view; }); ck('ciclo das 3 câmeras volta para dentro do vagão', back === 'corpo', back);
  }
  ck('sem erros de página', errs.length === 0, errs.slice(0, 4));
  console.log(fail.length ? 'FAILED: ' + fail.join(' | ') : 'ALL PASS'); await browser.close(); process.exit(fail.length ? 1 : 0);
})().catch(e => { console.log('FATAL', e.message); process.exit(2); });
