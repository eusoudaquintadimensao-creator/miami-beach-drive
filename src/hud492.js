// t492: o rosto da personagem nunca fica embaixo de mensagem, cartão nem botão — celular em pé (retrato), deitado
// (paisagem) e PC. A cada 100 ms projeta a cabeça na tela (caixa de ~40 cm) e:
//  • mensagens/cartões que cruzam a cabeça deslizam (CSS translate) para cima, para baixo ou para o lado — o menor deslocamento
//    que caiba na tela sem cair em cima dos botões; sem lugar, o texto fica meio transparente até liberar;
//  • com o celular do jogo aberto, o celular encosta embaixo (retrato) ou à direita (paisagem) e a câmera desloca a imagem
//    (setViewOffset, sem mexer na posição da câmera) para a personagem aparecer na parte livre da tela;
//  • botões fixos nunca vão para cima do rosto: se algum cruzar, a imagem é deslocada até sair.
// Dentro de carro/moto/barco quem cuida é o msgguard (zona do veículo); aqui é a pé, no metrô e na Linha Panorâmica.
const MSG = ['loja496Card', 'arcadeCard', 'ride495Card', 'toast', 'big', 'note', 'say', 'prompt', 'radio', 'radioSub', 'mis', 'misTime', 'area', 'metroCard', 'panoCard', 'bordoCard', 'giftHud', 'stTip', 'lojaCard', 'orlaCard', 'adCard', 'megaCard', 'pintCard', 'lojaReact', 'dsHint', 'gymGame', 'trainCam492', 'solaraHi'];
const FIXED = ['btns', 'touch', 'mapw', 'topR', 'topBar', 'icons', 'quick', 'bPause', 'bEye2', 'bEye3', 'eyeMenu', 'edgeCol', 'bClean', 'drvRightBox', 'trainCamBtn', 'panoCamBtn', 'vida489Hud', 'ride495Btn'];
export class Hud492 {
  constructor(G) {
    this.G = G; this.off = [0, 0]; this.tgt = [0, 0]; this.moved = 0; this.stats = { ticks: 0, shifts: 0 };
    const st = document.createElement('style'); st.id = 'hud492css';
    st.textContent = '#phone.h492p{align-items:flex-end;padding-bottom:calc(var(--sab,0px) + 8px)}#phone.h492p .ph{height:min(56vh,520px);width:min(380px,96vw);border-radius:28px}' +
      '#phone.h492l{justify-content:flex-end;padding-right:calc(var(--sar,0px) + 10px)}#phone.h492l .ph{height:min(700px,94vh);width:min(360px,46vw);border-radius:28px}' +
      '#phone.h492p,#phone.h492l{background:rgba(0,0,0,.18)}';
    document.head.appendChild(st);
    // t494: celular deitado (paisagem) — no máximo UM aviso grande (MISSÃO! ou recado da Solara) e UMA mensagem por vez; as outras
    // entram numa fila curta e aparecem em sequência (repetidas são descartadas)
    this.q = []; this.stats.queued = 0; const ui = G.ui; if (ui && ui.toast && !ui._t494) { const orig = ui.toast.bind(ui); ui._t494 = orig;
      ui.toast = (html, ms = 2000) => { return orig(html, ms); // t593: sem fila — o novo aviso substitui o anterior (~2 s)
        if (!this.land()) return orig(html, ms); const box = document.getElementById('toast'); if (this.q.some(x => x[0] === html) || (box && [...box.children].some(c => c._h494 === html))) return; this.q.push([html, ms]); if (this.q.length > 4) this.q.shift(); this.stats.queued++; this.pump(); }; }
    G.hud492 = this; this._iv = setInterval(() => { try { this.tick(); } catch (e) { } }, 100);
  }
  land() { return innerWidth > innerHeight && innerHeight < 600; }
  pump() { const box = document.getElementById('toast'); if (!box || !this.G.ui || !this.G.ui._t494) return; if ([...box.children].some(c => !c._gone)) return; const it = this.q.shift(); if (!it) return; this.G.ui._t494(it[0], Math.max(1600, Math.min(it[1], 3200))); const d = box.lastElementChild; if (d) d._h494 = it[0]; }
  declutter(phOn, ph) {
    const land = this.land(), big = document.getElementById('big'), bigOn = big && big.classList.contains('on'), notes = document.querySelectorAll('.solNote'); const box = document.getElementById('toast');
    if (land) { this.pump(); if (box && box.children.length > 1) { const kids = [...box.children]; kids.slice(0, -1).forEach(c => { c._gone = true; c.remove(); }); } } // sobra de antes da fila: fica só a mais nova
    for (const n of notes) { const hide = land && bigOn; n.style.visibility = hide ? 'hidden' : '';
      { const mt = this.G.nov && this.G.nov.get && this.G.nov.get('metro'); const out = !!(mt && mt.ride && (mt.camMode || 0) === 1); // t496: câmera de fora do trem — aviso compacto no canto, longe do trem
        if (out) { n.style.maxWidth = Math.min(300, Math.max(210, Math.round(innerWidth * 0.42))) + 'px'; n.style.translate = ''; const q = n.getBoundingClientRect(); n.style.translate = Math.round(8 - q.left) + 'px 0'; n.style.opacity = '0.92'; n._t496 = 1; continue; } else if (n._t496) { n.style.maxWidth = ''; n.style.translate = ''; n.style.opacity = ''; n._t496 = 0; } }
      if (phOn && land && ph) { const pr = ph.querySelector('.ph'); const r = pr && pr.getBoundingClientRect(); n.style.translate = ''; const q = n.getBoundingClientRect(); if (r && q.right > r.left - 8) { const maxW = Math.max(220, r.left - 16); n.style.maxWidth = maxW + 'px'; const q2 = n.getBoundingClientRect(); n.style.translate = Math.round(8 - q2.left) + 'px 0'; n._t494 = 1; } }
      else if (n._t494) { n.style.translate = ''; n.style.maxWidth = ''; n._t494 = 0; } }
  }
  head() { // retângulo da cabeça na tela (com a câmera como está agora)
    const G = this.G, cam = G.camera, h = G.hero; if (!h || !cam) return null; const hk = Math.max(0.9, Math.min(1.5, h.heightK || 1));
    const V = G.tmpV || (G.tmpV = new cam.position.constructor()); const g = h.g.getWorldPosition(this._p || (this._p = cam.position.clone()));
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, n = 0; cam.updateMatrixWorld();
    for (const dx of [-0.22, 0.22]) for (const dz of [-0.22, 0.22]) for (const dy of [1.38, 1.95]) { V.set(g.x + dx, g.y + dy * hk, g.z + dz).project(cam); if (V.z >= 1 || V.z <= -1) continue; const x = (V.x + 1) / 2 * innerWidth, y = (1 - V.y) / 2 * innerHeight; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); n++; }
    return n >= 4 ? { left: x0 - 8, right: x1 + 8, top: y0 - 8, bottom: y1 + 8 } : null;
  }
  vis(el) { if (!el || el.hidden) return null; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return null; let r = el.getBoundingClientRect(); let L = r.left, T = r.top, R = r.right, B = r.bottom; for (const k of el.children) { const q = k.getBoundingClientRect(); if (q.width < 2 || q.height < 2) continue; L = Math.min(L, q.left); T = Math.min(T, q.top); R = Math.max(R, q.right); B = Math.max(B, q.bottom); } if (R - L < 4 || B - T < 4) return null; return { left: L, top: T, right: R, bottom: B }; }
  tick() {
    const G = this.G; this.stats.ticks++; if (!G.started) return; const cam = G.camera; const W = innerWidth, H = innerHeight, port = H > W;
    const ph = document.getElementById('phone'), phOn = ph && !ph.hidden && G.phoneOpen; if (ph) { ph.classList.toggle('h492p', !!phOn && port); ph.classList.toggle('h492l', !!phOn && !port); }
    this.declutter(phOn, ph); const inVeh = !!(G.player && G.player.vehicle);
    // 1) enquadramento: tira a cabeça de baixo do celular aberto e dos botões fixos
    const raw = this.headRaw(); let want = [0, 0];
    if (raw) {
      const obs = []; if (phOn) { const r = this.vis(ph.querySelector('.ph')); if (r) obs.push(r); const nt = document.querySelector('.phNote,#phNote'); const rn = this.vis(nt); if (rn) obs.push(rn); }
      if (!inVeh) for (const id of FIXED) { const e = id === 'drvRightBox' ? document.querySelector('.drvRight') : document.getElementById(id); const r = this.vis(e); if (r && (r.right - r.left) * (r.bottom - r.top) < W * H * 0.5) obs.push(...this.kids(e, r)); }
      if (obs.some(o => ov(raw, o))) want = this.findShift(raw, obs, W, H, phOn && port ? 'up' : phOn ? 'left' : null);
    }
    this.tgt = want; const k = 0.5; this.off[0] += (want[0] - this.off[0]) * k; this.off[1] += (want[1] - this.off[1]) * k; if (Math.abs(this.off[0] - want[0]) < 1) this.off[0] = want[0]; if (Math.abs(this.off[1] - want[1]) < 1) this.off[1] = want[1];
    if (this.off[0] || this.off[1]) { cam.setViewOffset(W, H, -Math.round(this.off[0]), -Math.round(this.off[1]), W, H); this.moved = 1; } else if (this.moved) { cam.clearViewOffset(); this.moved = 0; }
    // 2) mensagens: deslizam para fora da cabeça (a pé / trem; no veículo é o msgguard)
    const Z = this.head(); const els = MSG.map(id => document.getElementById(id)).filter(Boolean);
    if (inVeh || !Z) { for (const el of els) this.reset(el); return; }
    const hud = []; for (const id of FIXED) { const e = id === 'drvRightBox' ? document.querySelector('.drvRight') : document.getElementById(id); const r = this.vis(e); if (r && (r.right - r.left) * (r.bottom - r.top) < W * H * 0.5) hud.push(...this.kids(e, r)); }
    if (phOn) { const r = this.vis(ph.querySelector('.ph')); if (r) hud.push(r); }
    const placed = [];
    for (const el of els) {
      if (el._h96) { this.reset(el); continue; } // ACDM-99: cartão já posicionado pelo hud96 (celular)
      if (el._g || el._t494) continue; // msgguard (ou o celular deitado) é o dono agora
      const g = el._h492 || { dx: 0, dy: 0 }; const r1 = this.vis(el); if (!r1) { continue; }
      const r = mv(r1, -g.dx, -g.dy);
      if (!ov(r, Z) && !placed.some(p => ov(r, p))) { this.reset(el); placed.push(r); continue; }
      const cands = [[0, 0]]; for (const o of [Z, ...placed]) cands.push([0, o.top - 6 - r.bottom], [0, o.bottom + 6 - r.top], [o.left - 6 - r.right, 0], [o.right + 6 - r.left, 0]);
      const top = 6; const ok = (d, strict) => { const q = mv(r, d[0], d[1]); if (q.top < top || q.left < 2 || q.right > W - 2 || q.bottom > H - 4) return false; if (ov(q, Z)) return false; for (const o of placed) if (ov(q, o)) return false; if (strict) for (const o of hud) if (ov(q, o)) return false; return true; };
      const pick = (s) => cands.filter(d => ok(d, s)).sort((a, b) => Math.hypot(a[0], a[1] * 1.2) - Math.hypot(b[0], b[1] * 1.2))[0];
      const d = pick(true) || pick(false);
      if (d) { const dx = Math.round(d[0]), dy = Math.round(d[1]); el.style.translate = dx || dy ? dx + 'px ' + dy + 'px' : ''; el.style.opacity = ''; el._h492 = { dx, dy }; placed.push(mv(r, dx, dy)); this.stats.shifts++; }
      else { el.style.translate = ''; el.style.opacity = '0'; el._h492 = { dx: 0, dy: 0, hid: 1 }; }
    }
  }
  kids(e, r) { // botões soltos de um grupo (o grupo inteiro pode ter um vão no meio)
    const out = []; for (const b of e.querySelectorAll('button,.knob,#knob,canvas')) { const q = this.vis(b); if (q && (q.right - q.left) < innerWidth * 0.6) out.push(q); } return out.length ? out : [r];
  }
  headRaw() { // cabeça sem o deslocamento atual (para decidir o deslocamento)
    const Z = this.head(); if (!Z) return null; return mv(Z, -this.off[0], -this.off[1]);
  }
  findShift(r, obs, W, H, pref) {
    const cand = []; const step = 12; const mx = W * 0.42, my = H * 0.42;
    for (let dy = -my; dy <= my; dy += step) for (let dx = -mx; dx <= mx; dx += step) cand.push([dx, dy]);
    const okc = (d) => { const q = mv(r, d[0], d[1]); if (q.left < 6 || q.right > W - 6 || q.top < 6 || q.bottom > H - 6) return false; return !obs.some(o => ov(q, o)); };
    const cost = (d) => Math.hypot(d[0], d[1]) + (pref === 'up' && d[1] > 0 ? 400 : 0) + (pref === 'left' && d[0] > 0 ? 400 : 0);
    let best = null, bc = 1e9; for (const d of cand) { if (!okc(d)) continue; const c = cost(d); if (c < bc) { bc = c; best = d; } }
    if (best && pref) { // com o celular aberto, centraliza a personagem na parte livre (fica mais bonito que colada na borda)
      const o = obs[0]; if (pref === 'up') { const cy = (6 + o.top) / 2 - (r.top + r.bottom) / 2 + 20; const d2 = [best[0], Math.min(best[1], cy)]; if (okc(d2)) best = d2; } else { const cx = (6 + o.left) / 2 - (r.left + r.right) / 2; const d2 = [Math.min(best[0], cx), best[1]]; if (okc(d2)) best = d2; } }
    return best || [0, 0];
  }
  reset(el) { if (el._h492) { el.style.translate = ''; el.style.opacity = ''; el._h492 = null; } }
}
const ov = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
const mv = (r, dx, dy) => ({ left: r.left + dx, right: r.right + dx, top: r.top + dy, bottom: r.bottom + dy });
