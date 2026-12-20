// t539 (pedido t536u): o aviso/popup de proximidade de corrida (informações + Aceitar/Recusar) só aparece quando o jogador
// chega bem perto da largada (~10 m). Se passar reto e se afastar (~5 m além do raio, ou seja, mais de ~15 m), o aviso
// some sozinho. Vale para rachas de rua, lanchas, jet ski, corridas do mar, drift na ponte, portais de corridas,
// rachas e drift. Carregado depois do Play via t483 (0 KB inicial): não mexe nos módulos do carregamento inicial.
const SHOW = 10, HIDE = 15;
const vis = (el) => !!el && !el.hidden && el.style.display !== 'none' && getComputedStyle(el).display !== 'none';
const dist = (p, x, z) => Math.hypot(p.x - x, p.z - z);

export class Aviso539 {
  constructor(G) {
    this.G = G; this.armed = {}; this.stats = { hidden: 0 }; this.mo = null; this.watched = new Set();
    this.list = [
      { id: 'stTip', d: () => { const s = G.street; if (!s || s.race) return null; const n = s.nearRival(1e6); return n ? n.d : null; } },
      { id: 'boatTip', d: () => { const b = G.boatRace; return b && !b.race ? b.near() : null; } },
      { id: 'jetTip', d: () => { const j = G.jetRace; return j && !j.race && j.start ? j.near() : null; } },
      { id: 'marTip', d: () => { const m = G.mar; return m && !m.race && m.list ? m.nearest().d : null; } },
      { id: 'ponteHud', d: () => { const b = G.ponte; return b && !b.on ? b.nearGate() : null; } },
      { id: 'corr508Card', d: () => { const c = G.nov && G.nov.get('corridas'); if (!c || !c.nearPortal || c.active) return null; const p = G.player; return dist(p, c.nearPortal.startX, c.nearPortal.startZ); } },
      { id: 'rc525PortalPrompt', d: () => this.portalD('rachas525') },
      { id: 'dr528PortalPrompt', d: () => this.portalD('drift528') },
    ];
    this._st = 0; this._mq = false;
  }
  portalD(k) {
    const m = this.G.nov && this.G.nov.get(k); if (!m || !m.portals || m.race) return null;
    const p = this.G.player; let bd = 1e9; for (const q of m.portals) { const d = dist(p, q.x, q.z); if (d < bd) bd = d; } return bd;
  }
  // decide se o aviso pode ficar na tela: entra com <= 10 m, sai quando passa de 15 m (histerese de ~5 m)
  allow(key, d) {
    if (d == null) { this.armed[key] = false; return true; }
    if (d <= SHOW) this.armed[key] = true; else if (d > HIDE) this.armed[key] = false;
    return !!this.armed[key];
  }
  check(it) {
    const el = document.getElementById(it.id); if (!el) return;
    if (!this.watched.has(el)) { this.watched.add(el); if (!this.mo) this.mo = new MutationObserver(() => { if (this._mq) return; this._mq = true; queueMicrotask(() => { this._mq = false; this.sweep(); this._lt = 0; this.layout(); }); }); this.mo.observe(el, { attributes: true, attributeFilter: ['hidden', 'style'] }); }
    const d = it.d();
    if (!vis(el)) { if (d == null || d > HIDE) this.armed[it.id] = false; return; }
    if (!this.allow(it.id, d)) { el.hidden = true; if (el.style.display && el.style.display !== 'none') el.style.display = 'none'; this.stats.hidden++; }
  }
  sweep() { if (this._in) return; this._in = true; for (const it of this.list) { try { this.check(it); } catch (e) { } } this._in = false; }
  layout() { const n = performance.now(); if (this._lt && n - this._lt < 120) return; this._lt = n; try { this.fixLayout(); } catch (e) { } }
  tick() { this.sweep(); this.layout(); }
  update() { const n = performance.now(); if (n - this._st >= 80) { this._st = n; this.sweep(); } this.layout(); }
  state() { const o = {}; for (const it of this.list) { const el = document.getElementById(it.id); let d = null; try { d = it.d(); } catch (e) { d = 'err'; } o[it.id] = { vis: vis(el), d: typeof d === 'number' ? +d.toFixed(1) : d }; } return o; }
}

// t539b: deixa o aviso de corrida sempre legível — se o protetor de mensagens o escondeu (visibility) ou se dois avisos
// de corrida ficaram um em cima do outro (ex.: racha de rua + cartão das corridas no mesmo ponto da orla), reposiciona
// o aviso para um espaço livre da tela, sem cobrir botões/HUD.
if (!document.getElementById('t539css')) { const st = document.createElement('style'); st.id = 't539css'; st.textContent = '.t539show{visibility:visible !important}'; document.head.appendChild(st); }
const TIPS = ['stTip', 'boatTip', 'jetTip', 'marTip', 'ponteHud', 'corr508Card', 'rc525PortalPrompt', 'dr528PortalPrompt'];
const HUDSEL = ['#mapw', '#topR', '#topBar', '#btns', '#icons', '#quick', '.drvRight', '#stickZone', '#say', '#toast', '#note'];
const shown = (el) => !!el && !el.hidden && el.style.display !== 'none' && getComputedStyle(el).display !== 'none';
const rectOf = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; };
const hits = (a, b, m = 2) => a.left < b.right + m && a.right > b.left - m && a.top < b.bottom + m && a.bottom > b.top - m;
const shift = (r, dx, dy) => ({ left: r.left + dx, top: r.top + dy, right: r.right + dx, bottom: r.bottom + dy });

Aviso539.prototype.fixLayout = function () {
  const W = innerWidth, H = innerHeight;
  const all = TIPS.map(id => document.getElementById(id)).filter(Boolean);
  let any = false;
  for (const el of all) {
    const s = shown(el);
    if (s) any = true;
    else if (el._t539) { el.classList.remove('t539show'); el.style.removeProperty('translate'); if (el._t539.tr) el.style.translate = el._t539.tr; el._t539 = null; }
  }
  if (!any) return;
  let tips = all.filter(shown);
  // cartões maiores primeiro: os menores se acomodam em volta deles
  tips = tips.map((el, i) => [el, i]).sort((a, b) => { const ra = rectOf(a[0]), rb = rectOf(b[0]); return rb.width * rb.height - ra.width * ra.height || a[1] - b[1]; }).map(x => x[0]);
  const obstacles = [];
  for (const s of HUDSEL) { const e = document.querySelector(s); if (!e || e.hidden) continue; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') continue; const r = rectOf(e); if (r.width > 2 && r.height > 2 && r.width < W * 0.98) obstacles.push(r); }
  const placed = [];
  for (const el of tips) {
    const guardHid = !el.classList.contains('t539show') && getComputedStyle(el).visibility === 'hidden';
    if (!el._t539) el._t539 = { tr: el.style.translate || '' };
    el.classList.add('t539show'); // regra !important: o protetor de mensagens reescreve style.visibility e apagaria um !important inline
    const r = rectOf(el);
    const bad = (q) => q.top < 4 || q.left < 4 || q.right > W - 4 || q.bottom > H - 4 || placed.some(p => hits(q, p, 6)) || obstacles.some(o => hits(q, o, 2));
    if (!guardHid && !bad(r)) { placed.push(r); continue; }
    const cur = getComputedStyle(el).translate; const cp = (cur && cur !== 'none' ? cur : '').split(' ').map(parseFloat);
    const cx = cp[0] || 0, cy = cp[1] || 0;
    const base = shift(r, -cx, -cy);
    const cands = [[0, 0]];
    for (let dy = -Math.ceil(base.top); dy <= H - base.bottom; dy += 8) cands.push([0, dy]);
    for (let dy = -Math.ceil(base.top); dy <= H - base.bottom; dy += 16) for (const dx of [-(base.left - 6), W - 6 - base.right, -base.width * 0.5, base.width * 0.5]) cands.push([dx, dy]);
    cands.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
    let best = null;
    for (const [dx, dy] of cands) { const q = shift(base, dx, dy); if (!bad(q)) { best = [dx, dy, q]; break; } }
    if (!best) { // sem espaço sem cobrir HUD: aceita cobrir HUD, mas nunca outro aviso de corrida
      for (const [dx, dy] of cands) { const q = shift(base, dx, dy); if (q.top >= 4 && q.left >= 4 && q.right <= W - 4 && q.bottom <= H - 4 && !placed.some(p => hits(q, p, 6))) { best = [dx, dy, q]; break; } }
    }
    if (best) {
      const nx = Math.round(best[0]), ny = Math.round(best[1]);
      const want = nx || ny ? nx + 'px ' + ny + 'px' : '';
      if (want) el.style.setProperty('translate', want, 'important'); else el.style.removeProperty('translate');
      placed.push(best[2]);
    } else placed.push(r);
  }
};
