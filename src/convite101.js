// ACDM-101 (pedido t609u): convite de corrida compacto. Perto de uma largada, em vez do painel grande "Aceitar corrida"
// aparecer sozinho na frente do jogo (parecendo propaganda), acende só UM botãozinho 🏁 "Corrida!" logo abaixo do botão da
// Solara. Tocar (ou tecla 9 no computador) abre o painel de sempre para escolher/aceitar; ✕ (ou tocar de novo) minimiza.
// O botão só acende dentro da zona de largada (~10 m; apaga acima de ~15 m, mesma histerese do aviso539) e some ao sair.
// Vale para Festival (corr508Card), racha de rua, lancha, jet ski, mar, ponte, rachas, drift e drift de rua.
// Carregado depois do JOGAR via src/t483.js (0 KB no download inicial). Só DOM API (createElement/textContent),
// sem innerHTML, sem eval, sem rede, sem localStorage; não cria materiais 3D. Os atalhos de aceitar de cada corrida
// continuam valendo (o painel só fica recolhido visualmente, a lógica das corridas não muda).
const SHOW = 10, HIDE = 15;
const $ = (id) => document.getElementById(id);
const live = (e) => !!e && e.isConnected && !e.hidden && e.style.display !== 'none' && !e.closest('[hidden]');
function vis(e) {
  if (!e || !e.isConnected || e.closest('[hidden]')) return false;
  const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false;
  const r = e.getBoundingClientRect(); return r.width > 3 && r.height > 3;
}
const box = (r) => ({ l: r.left, t: r.top, r: r.right, b: r.bottom });
const ov = (a, b, p = 0) => a.l < b.r + p && a.r > b.l - p && a.t < b.b + p && a.b > b.t - p;

export class Convite101 {
  constructor(G) {
    this.G = G; G.convite101 = this;
    this.tips = [
      { id: 'corr508Card', own: 'corr508Close', inv: () => { const c = this.fest(); return !!(c && !c.active); } },
      { id: 'stTip', inv: () => !(G.street && G.street.race) },
      { id: 'boatTip', inv: () => !(G.boatRace && G.boatRace.race) },
      { id: 'jetTip', inv: () => !(G.jetRace && G.jetRace.race) },
      { id: 'marTip', inv: () => !(G.mar && G.mar.race) },
      { id: 'ponteHud', inv: () => !!(G.ponte && !G.ponte.on) },
      { id: 'rc525PortalPrompt', inv: () => true },
      { id: 'dr528PortalPrompt', inv: () => true },
      { id: 'd558Invite', inv: () => true },
    ];
    this.armed = {}; this.open = false; this.lit = false; this.cur = []; this._t = 0;
    this.stats = { lit: 0, opens: 0, closes: 0, gated: 0, place: null };
    this._css();
    const b = this.btn = document.createElement('button');
    b.id = 'cv101Btn'; b.type = 'button'; b.hidden = true;
    b.title = 'Corrida por perto! Toque para ver e aceitar (tecla 9)';
    b.setAttribute('aria-label', 'Corrida por perto: abrir o convite da corrida'); b.setAttribute('aria-expanded', 'false');
    const ic = document.createElement('span'); ic.className = 'ic'; ic.textContent = '🏁';
    const tx = document.createElement('span'); tx.className = 'tx'; tx.textContent = 'Corrida!';
    b.append(ic, tx);
    const x = this.xBtn = document.createElement('button');
    x.id = 'cv101X'; x.type = 'button'; x.hidden = true; x.textContent = '✕';
    x.title = 'Fechar o convite (a corrida continua no botão 🏁)'; x.setAttribute('aria-label', 'Fechar o convite da corrida');
    for (const e of [b, x]) {
      e.addEventListener('pointerdown', (ev) => ev.stopPropagation());
      e.addEventListener('touchstart', (ev) => ev.stopPropagation(), { passive: true });
      document.body.appendChild(e);
    }
    b.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); this.setOpen(!this.open); });
    x.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); this.setOpen(false); });
    // o ✕ próprio do cartão do Festival passa a MINIMIZAR (volta para o botão) em vez de dispensar a corrida
    this._cap = (ev) => {
      const t = ev.target && ev.target.closest ? ev.target.closest('#corr508Close') : null;
      if (!t || !this.open) return;
      ev.preventDefault(); ev.stopImmediatePropagation(); this.setOpen(false);
    };
    document.addEventListener('click', this._cap, true);
    this._key = (e) => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.code !== 'Digit9' && e.code !== 'Numpad9') return;
      const a = document.activeElement; if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable)) return;
      if (!this.lit) return;
      e.preventDefault(); this.setOpen(!this.open);
    };
    addEventListener('keydown', this._key);
  }
  fest() { try { const n = this.G.nov; return n && n.get ? n.get('corridas') : null; } catch (e) { return null; } }
  // já está numa corrida? então nenhum convite acende (evita começar outra corrida no meio de uma)
  racing() {
    const G = this.G, f = this.fest();
    if (f && f.active) return true;
    for (const k of ['street', 'boatRace', 'jetRace', 'mar']) if (G[k] && G[k].race) return true;
    try { const n = G.nov; if (n && n.get) for (const k of ['rachas525', 'drift528', 'drift558']) { const m = n.get(k); if (m && m.race) return true; } } catch (e) { }
    return false;
  }
  aviso() { try { const n = this.G.nov; return n && n.get ? n.get('aviso539') : null; } catch (e) { return null; } }
  dist(id) {
    const A = this.aviso(); if (!A || !A.list) return null;
    const it = A.list.find(q => q.id === id); if (!it) return null;
    try { const d = it.d(); return typeof d === 'number' && isFinite(d) ? d : null; } catch (e) { return null; }
  }
  _css() {
    if ($('cv101Css')) return;
    const s = document.createElement('style'); s.id = 'cv101Css';
    // recolhido vence qualquer regra de exibição dos outros módulos (ex.: #corr508Card.t539show no celular em pé)
    const gate = this.tips.map(t => 'html body #' + t.id + '.cv101gate:not(#cv101n1):not(#cv101n2)').join(',');
    s.textContent = '.cv101gate{display:none!important}' + gate + '{display:none!important;visibility:hidden!important;pointer-events:none!important}' +
      '#cv101Btn{position:fixed;z-index:47;left:8px;top:120px;width:48px;height:48px;padding:0;border-radius:14px;border:2px solid #ffd166;' +
      'background:radial-gradient(circle at 50% 35%,rgba(255,209,102,.55),rgba(240,120,30,.78) 70%);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;' +
      'cursor:pointer;box-shadow:0 0 10px 3px rgba(255,200,80,.75),0 2px 8px rgba(0,0,0,.45);animation:cv101p 1.2s ease-in-out infinite;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
      '#cv101Btn[hidden]{display:none!important}' +
      '#cv101Btn .ic{font-size:21px;line-height:22px}#cv101Btn .tx{font:800 9.5px/11px system-ui,sans-serif;letter-spacing:.2px;text-shadow:0 1px 2px rgba(0,0,0,.6)}' +
      '#cv101Btn[aria-expanded="true"]{animation:none;background:rgba(240,120,30,.95);box-shadow:0 0 0 3px rgba(255,255,255,.85),0 2px 8px rgba(0,0,0,.45)}' +
      '@keyframes cv101p{0%,100%{box-shadow:0 0 6px 2px rgba(255,200,80,.55),0 2px 8px rgba(0,0,0,.45);transform:scale(1)}50%{box-shadow:0 0 16px 6px rgba(255,210,90,.95),0 2px 8px rgba(0,0,0,.45);transform:scale(1.05)}}' +
      '@media (prefers-reduced-motion:reduce){#cv101Btn{animation:none}}' +
      '#cv101X{position:fixed;z-index:70;width:44px;height:44px;border-radius:22px;border:2px solid rgba(255,255,255,.85);background:rgba(200,48,62,.95);color:#fff;font:800 18px/1 system-ui,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;box-shadow:0 2px 8px rgba(0,0,0,.5)}' +
      '#cv101X[hidden]{display:none!important}' +
      'body.hudmin595 #cv101Btn,body.clean #cv101Btn,body.hudmin595 #cv101X,body.clean #cv101X{display:none!important}';
    document.head.appendChild(s);
  }
  // convites que o jogo quer mostrar agora e que estão dentro da zona de largada
  scan() {
    const out = [];
    for (const t of this.tips) {
      const el = $(t.id); if (!el) continue;
      let want = false;
      try { want = live(el) && t.inv(); } catch (e) { want = false; }
      const d = this.dist(t.id);
      if (d != null) { if (d <= SHOW) this.armed[t.id] = true; else if (d > HIDE) this.armed[t.id] = false; }
      const inZone = d == null ? true : !!this.armed[t.id];
      if (want && inZone) out.push({ t, el }); else if (el.classList.contains('cv101gate')) el.classList.remove('cv101gate');
    }
    return out;
  }
  setOpen(v) {
    v = !!v && this.lit;
    if (v === this.open) return;
    this.open = v;
    if (v) { this.stats.opens++; const A = this.aviso(); if (A && A.armed) for (const c of this.cur) A.armed[c.t.id] = true; }
    else this.stats.closes++;
    this.btn.setAttribute('aria-expanded', v ? 'true' : 'false');
    this._gate(); this._t = 0;
  }
  _gate() {
    for (const c of this.cur) { const g = !this.open; if (c.el.classList.contains('cv101gate') !== g) { c.el.classList.toggle('cv101gate', g); if (g) this.stats.gated++; } }
  }
  update(dt) {
    const n = performance.now(); if (n - this._t < 90) return; this._t = n;
    const G = this.G;
    const playing = !!G.started && !G.paused && !(G.onBus || G.onMetro) && !this.racing();
    this.cur = playing ? this.scan() : [];
    const lit = this.cur.length > 0;
    if (lit !== this.lit) { this.lit = lit; if (lit) this.stats.lit++; else if (this.open) { this.open = false; this.btn.setAttribute('aria-expanded', 'false'); } }
    this._gate();
    if (this.btn.hidden === lit) this.btn.hidden = !lit;
    if (lit) this.place(); else if (!this.xBtn.hidden) this.xBtn.hidden = true;
    if (lit && this.open) this.placeX(); else if (!this.xBtn.hidden) this.xBtn.hidden = true;
  }
  _blocks() {
    const out = [], me = this.btn, x = this.xBtn;
    for (const e of document.querySelectorAll('#hud button, #hud [role=button], body > button, #mapw, #topR, #o99col > button, #drvWheel, #volante541, #ds534StickL, #ds534StickR, #stick, #mis, #rm512')) {
      if (e === me || e === x || e.id === 'c') continue;
      if (!vis(e) || e.classList.contains('o99hide')) continue;
      const r = e.getBoundingClientRect(); if (r.width > innerWidth * 0.9) continue;
      out.push(box(r));
    }
    for (const c of this.cur) if (this.open && vis(c.el)) out.push(box(c.el.getBoundingClientRect()));
    return out;
  }
  // logo abaixo do botão da Solara (ou do olho 👁5 que o guarda); se o lugar estiver ocupado, desce/desvia pela borda
  place() {
    const W = innerWidth, H = innerHeight, w = 48, h = 48, m = 7;
    let a = null, src = '';
    for (const id of ['solaraAskBtn', 'o99e5']) { const e = $(id); if (e && vis(e) && !e.classList.contains('o99hide')) { a = box(e.getBoundingClientRect()); src = id; break; } }
    if (!a) { const e = $('solaraAskBtn'); if (e && e.isConnected) { const r = e.getBoundingClientRect(); if (r.width > 3) { a = box(r); src = 'solaraSlot'; } } }
    const blocks = this._blocks();
    const ok = (l, t) => { const q = { l, t, r: l + w, b: t + h }; return l >= 4 && t >= 4 && q.r <= W - 4 && q.b <= H - 4 && !blocks.some(o => ov(q, o, 3)); };
    const cand = [];
    const thumb = H * (W > H ? 0.62 : 0.72);
    if (a) {
      const cx = Math.round(Math.max(4, Math.min(W - w - 4, (a.l + a.r) / 2 - w / 2)));
      const leftSide = (a.l + a.r) / 2 < W / 2;
      // 1º logo abaixo; 2º abaixo e ao lado (coluna vizinha, mais para dentro); 3º ao lado; só depois mais para baixo
      for (let t = a.b + m; t <= a.b + m + 18; t += 6) cand.push([cx, Math.round(t)]);
      for (let dx = 1; dx <= 2; dx++) { const l = leftSide ? cx + dx * (w + m) : cx - dx * (w + m); cand.push([l, Math.round(a.b + m)]); cand.push([l, Math.round(a.t)]); }
      for (let t = a.b + m + 24; t + h <= Math.max(thumb, a.b + m + h); t += 6) cand.push([cx, Math.round(t)]);
    }
    // reserva: bordas laterais (fora do centro e acima da zona do polegar), depois o topo
    for (let t = 60; t + h <= thumb; t += 6) { cand.push([8, t]); cand.push([W - 8 - w, t]); }
    for (let l = 8; l + w <= W - 8; l += 6) cand.push([l, 8]);
    const prev = this._pos;
    let q = null;
    if (!q) { const f = cand.find(([l, t]) => ok(l, t)); if (f) q = { l: f[0], t: f[1], src }; }
    if (!q) q = { l: 8, t: Math.round(H * 0.3), src: 'fallback' };
    this._pos = q;
    const L = q.l + 'px', T = q.t + 'px';
    if (this.btn.style.left !== L) this.btn.style.left = L;
    if (this.btn.style.top !== T) this.btn.style.top = T;
    this.stats.place = [q.src, q.l, q.t];
  }
  placeX() {
    const c = this.cur.find(c => vis(c.el));
    if (!c || c.t.own) { if (!this.xBtn.hidden) this.xBtn.hidden = true; return; }
    const r = c.el.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    const l = Math.round(Math.max(4, Math.min(W - 48, r.right - 22))), t = Math.round(Math.max(4, Math.min(H - 48, r.top - 22)));
    this.xBtn.style.left = l + 'px'; this.xBtn.style.top = t + 'px';
    if (this.xBtn.hidden) this.xBtn.hidden = false;
  }
  state() { return { lit: this.lit, open: this.open, cur: this.cur.map(c => c.t.id), btn: !this.btn.hidden, x: !this.xBtn.hidden, stats: this.stats }; }
}
