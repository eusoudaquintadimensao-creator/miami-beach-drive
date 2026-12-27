// t543 (pedido t546u / ACDM-57): botão discreto "Sair" no jogo, no lugar do recado
// "Oi, eu sou a Solara! Se precisar sair do jogo, é só arrastar para cima." que aparecia ao entrar.
// O botão procura sozinho um lugar livre do HUD (sem cobrir botões, analógicos, volante, minimapa, avisos…)
// e, ao tocar, pede confirmação ("Sair do jogo?" — Sair / Continuar jogando). Confirmando, salva o progresso,
// sai da tela cheia (se estiver) e volta à tela inicial; dá para jogar de novo normalmente.
// Lazy-load por src/t483.js (0 KB inicial). Sem innerHTML, sem eval, sem rAF próprio, sem luzes.

const CSS = `
#sair543{position:fixed;z-index:5;display:flex;align-items:center;gap:5px;height:32px;padding:0 11px 0 9px;border-radius:16px;border:1.5px solid rgba(255,255,255,.55);background:rgba(14,16,26,.55);color:#fff;font:700 13px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:.02em;cursor:pointer;pointer-events:auto;touch-action:manipulation;box-shadow:0 2px 8px rgba(0,0,0,.35);-webkit-tap-highlight-color:transparent;opacity:.88}
#sair543:hover,#sair543:focus-visible{opacity:1;background:rgba(30,34,50,.8)}
#sair543[hidden]{display:none!important}
#sair543 .s543ic{font-size:14px;line-height:1}
body.touch #sair543{height:32px;padding:0 10px 0 8px;font-size:12.5px}
#sair543Dlg{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(4,6,14,.5);pointer-events:auto;padding:16px;box-sizing:border-box}
#sair543Dlg[hidden]{display:none!important}
#sair543Dlg .s543Box{display:flex;flex-direction:column;gap:10px;min-width:min(280px,calc(100vw - 40px));max-width:340px;padding:18px 18px 16px;border-radius:18px;background:rgba(18,20,34,.94);border:1.5px solid rgba(255,255,255,.35);color:#fff;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.5);text-align:center}
#sair543Dlg b{font-size:18px}
#sair543Dlg small{font-size:12.5px;opacity:.8}
#sair543Dlg button{min-height:42px;border-radius:12px;border:1.5px solid rgba(255,255,255,.45);font:800 15px system-ui,sans-serif;color:#fff;cursor:pointer;touch-action:manipulation}
#sair543Dlg .s543Go{background:linear-gradient(135deg,#d9534f,#b23a48)}
#sair543Dlg .s543Stay{background:rgba(255,255,255,.14)}
@media (max-height:420px){#sair543Dlg .s543Box{flex-direction:row;flex-wrap:wrap;justify-content:center;max-width:520px;padding:12px 16px}#sair543Dlg b{width:100%}#sair543Dlg small{width:100%}#sair543Dlg button{flex:1 1 160px}}
`;

function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
const vis = (e) => { if (!e || !e.isConnected) return false; if (e.hidden) return false; const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05; };
const shown = (id) => { const e = document.getElementById(id); return !!e && vis(e); };

export class Sair543 {
  constructor(G) {
    this.G = G;
    this.t = 0; this.exits = 0; this.wasPaused = false; this.open = false;
    if (!document.getElementById('sair543css')) { const st = el('style'); st.id = 'sair543css'; st.textContent = CSS; document.head.appendChild(st); }
    const b = this.btn = el('button', null); b.id = 'sair543'; b.type = 'button'; b.hidden = true;
    b.title = 'Sair do jogo (volta à tela inicial)'; b.setAttribute('aria-label', 'Sair do jogo');
    const ic = el('span', 's543ic', '⏻'); ic.setAttribute('aria-hidden', 'true');
    b.appendChild(ic); b.appendChild(el('span', null, 'Sair'));
    b.addEventListener('pointerdown', e => e.stopPropagation());
    b.addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
    b.addEventListener('click', e => { e.stopPropagation(); this.ask(); });
    document.body.appendChild(b);
    this.mkDlg();
    addEventListener('resize', () => { this.place(); });
    addEventListener('keydown', e => { if (e.code === 'Escape' && this.open) { this.stay(); e.stopPropagation(); } }, true);
    this.place();
  }

  mkDlg() {
    const d = this.dlg = el('div'); d.id = 'sair543Dlg'; d.hidden = true; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'sair543Tit');
    const box = el('div', 's543Box');
    const t = el('b', null, 'Sair do jogo?'); t.id = 'sair543Tit';
    box.appendChild(t);
    box.appendChild(el('small', null, 'Seu progresso fica salvo. Você volta para a tela inicial.'));
    const go = el('button', 's543Go', 'Sair'); go.type = 'button'; go.id = 'sair543Go';
    const st = el('button', 's543Stay', 'Continuar jogando'); st.type = 'button'; st.id = 'sair543Stay';
    go.addEventListener('click', e => { e.stopPropagation(); this.confirm(); });
    st.addEventListener('click', e => { e.stopPropagation(); this.stay(); });
    d.addEventListener('pointerdown', e => { e.stopPropagation(); if (e.target === d) this.stay(); });
    box.appendChild(go); box.appendChild(st); d.appendChild(box);
    document.body.appendChild(d);
  }

  inGame() { const G = this.G, st = document.getElementById('start'), hud = document.getElementById('hud'); return !!G.started && !!st && st.hidden && !!hud && !hud.hidden; }

  // telas grandes por cima do jogo (celular, mapa, pausa, garagem, menus): o botão some enquanto elas estiverem abertas
  blocked() {
    const G = this.G;
    if (G.pauseOpen || G.phoneOpen || G.garageOpen || G.rotaOpen) return true;
    for (const id of ['pauseMenu', 'phone', 'bigmap', 'garage', 'raceSel']) if (shown(id)) return true;
    return false;
  }

  update(dt) {
    if (!this.G.started) { if (!this.btn.hidden) this.btn.hidden = true; if (this.open) this.closeDlg(false); return; }
    this.t += dt || 0; this.w = (this.w || 0) + (performance.now() - (this._lw || performance.now())); this._lw = performance.now();
    if (this.t < 0.2 && this.w < 250) return; this.t = 0; this.w = 0; // t543: também reavalia a cada ~250 ms de tempo real (FPS baixo não atrasa o reposicionamento)
    const show = this.inGame() && !this.blocked();
    if (this.btn.hidden === show) this.btn.hidden = !show;
    if (this.open && !this.inGame()) this.closeDlg(false);
    if (show) this.place();
  }

  obstacles() {
    const out = [], W = innerWidth, H = innerHeight;
    const all = document.body.querySelectorAll('button, a, input, select, canvas, [role=button], .solNote, #stick, #knob, #stickZone, #ds534StickL, #ds534StickR, .ds534Lbl, #mapw, #topR, #area, #vida489Hud, #spd, #toast, #note, #prompt, #radio, #radioSub, #mis, #say, #big, [id$="Hud"], [id$="Tip"], [id$="Card"], [id$="Prompt"], [id$="Hint"], #d558Invite, #d558Hud, #d558Result');
    for (const e of all) {
      if (e === this.btn || this.btn.contains(e) || this.dlg.contains(e) || e.id === 'c') continue;
      if (e.closest('#start, #loader, #ldSol, #sair543Dlg')) continue;
      const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      let o = +cs.opacity; for (let p = e.parentElement; p && o > 0.05 && p !== document.body; p = p.parentElement) { const pc = getComputedStyle(p); if (pc.display === 'none' || pc.visibility === 'hidden') { o = 0; break; } o *= +pc.opacity; }
      if (!(o > 0.05)) continue;
      const r = e.getBoundingClientRect(); if (r.width < 3 || r.height < 3) continue;
      if (r.width > W * 0.92 && r.height > H * 0.92) continue; // camadas de tela inteira
      if (r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) continue;
      out.push(r);
    }
    return out;
  }

  candidates(bw, bh) {
    const W = innerWidth, H = innerHeight, m = 8;
    const touch = document.body.classList.contains('touch') || W < 900 || H < 520;
    const land = W > H;
    const R = (right, top) => ({ l: W - right - bw, t: top });
    const L = (left, top) => ({ l: left, t: top });
    const list = [];
    if (!touch) { // computador: à esquerda, ao lado da coluna dos olhos
      list.push(L(50, 10), L(50, 48), L(50, 86), L(50, 122), L(50, 160), L(50, 200), L(50, 240), R(m, 90), L(m, H - bh - m));
    } else if (!land) { // celular em pé: borda direita, abaixo de ⏸ / ↩
      for (let t = 322; t <= Math.min(H - bh - 200, 560); t += 44) list.push(R(m, t));
      for (let t = 280; t <= 600; t += 44) list.push(L(m, t));
      list.push(R(m, H - bh - m), L(m, 50));
    } else { // celular deitado: faixa esquerda, entre os olhos e o controle de velocidade
      list.push(L(6, 124), L(6, 160), L(6, 186), L(6, 100), L(6, 64));
      for (let t = 120; t <= 230; t += 36) list.push(R(m, t));
      list.push(L(6, H - bh - 6));
    }
    return list.map(c => ({ l: Math.max(m / 2, Math.min(W - bw - m / 2, c.l)), t: Math.max(m / 2, Math.min(H - bh - m / 2, c.t)) }));
  }

  place() {
    const b = this.btn; if (b.hidden) { return; }
    const bw = b.offsetWidth || 66, bh = b.offsetHeight || 32;
    const key = innerWidth + 'x' + innerHeight;
    const obs = this.obstacles();
    const pad = 5;
    const hits = (c) => obs.some(r => c.l < r.right + pad && c.l + bw > r.left - pad && c.t < r.bottom + pad && c.t + bh > r.top - pad);
    const cands = this.candidates(bw, bh);
    let pick = null;
    // mantém a posição atual se continuar livre (evita o botão "pular" de lugar)
    if (this.cur && this.curKey === key && !hits(this.cur)) pick = this.cur;
    if (!pick) for (const c of cands) if (!hits(c)) { pick = c; break; }
    if (!pick) { // nenhum livre: escolhe o que menos cobre
      let best = 1e9; for (const c of cands) { let a = 0; for (const r of obs) { const w = Math.min(c.l + bw, r.right) - Math.max(c.l, r.left), h = Math.min(c.t + bh, r.bottom) - Math.max(c.t, r.top); if (w > 0 && h > 0) a += w * h; } if (a < best) { best = a; pick = c; } }
    }
    if (!pick) return;
    this.cur = pick; this.curKey = key;
    const ls = Math.round(pick.l) + 'px', ts = Math.round(pick.t) + 'px';
    if (b.style.left !== ls) b.style.left = ls; if (b.style.top !== ts) b.style.top = ts;
  }

  ask() {
    const G = this.G; if (!this.inGame() || this.open) return;
    this.wasPaused = !!G.paused; this.open = true;
    G.paused = true; try { G.audio && G.audio.setHold && G.audio.setHold(true); } catch (e) { }
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { }
    this.dlg.hidden = false;
    const st = document.getElementById('sair543Stay'); if (st) try { st.focus({ preventScroll: true }); } catch (e) { }
  }

  closeDlg(unpause) {
    this.open = false; this.dlg.hidden = true;
    if (unpause) { const G = this.G; G.paused = this.wasPaused; try { G.audio && G.audio.setHold && G.audio.setHold(document.hidden || !!G.pauseOpen || this.wasPaused); } catch (e) { } }
  }
  stay() { if (this.open) this.closeDlg(true); }

  confirm() {
    const G = this.G; if (!this.open) return;
    this.closeDlg(false); this.exits++;
    // 1) salva o progresso
    try { G.persist && G.persist(); } catch (e) { }
    try { const k = G.SAVE_KEY; if (k) { const s = JSON.parse(localStorage.getItem(k) || '{}'); s.live = 0; localStorage.setItem(k, JSON.stringify(s)); if (G.save) G.save.live = 0; } } catch (e) { } // recarregar depois mostra a tela inicial, sem retomar sozinho
    // 2) sai da tela cheia se estiver ativa
    try { const d = document; if (d.fullscreenElement || d.webkitFullscreenElement) { const x = d.exitFullscreen || d.webkitExitFullscreen; if (x) { const p = x.call(d); if (p && p.catch) p.catch(() => { }); } } } catch (e) { }
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { }
    // 3) fecha telas abertas e volta à tela inicial
    const ui = G.ui;
    try { if (G.phoneOpen && ui && ui.closePhone) ui.closePhone(); } catch (e) { }
    try { const bm = document.getElementById('bigmap'); if (bm && !bm.hidden && ui && ui.closeMap) ui.closeMap(); } catch (e) { }
    try { if (G.pauseOpen && G.closePause) G.closePause(); } catch (e) { }
    const pm = document.getElementById('pauseMenu'); if (pm) pm.hidden = true; G.pauseOpen = false;
    G.started = false; G.paused = false;
    const hud = document.getElementById('hud'); if (hud) hud.hidden = true;
    const st = document.getElementById('start'); if (st) st.hidden = false;
    document.body.classList.add('ldDone', 'menuIn');
    try { G.audio && G.audio.setHold && G.audio.setHold(document.hidden); } catch (e) { }
    try { history.replaceState(null, '', location.href); } catch (e) { }
    this.btn.hidden = true;
    G.sair543Exits = this.exits;
  }

  inspect() { const r = this.btn.getBoundingClientRect(); return { visible: !this.btn.hidden && vis(this.btn), rect: [r.left, r.top, r.right, r.bottom].map(Math.round), open: this.open, exits: this.exits, started: !!this.G.started }; }
}
