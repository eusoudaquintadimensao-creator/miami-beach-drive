// t544 (pedido t28u): botão "⛶ Tela inteira" no canto superior direito quando o jogo abre sem ocupar a tela toda
// (outra versão aberta pelo celular do jogo com ?via=celular, jogo dentro de iframe/janela menor, itch.io, /jogar/ do Solara Sky 2088)
// ou no celular/tablet enquanto o navegador ainda mostra a barra de endereço. Ao tocar: tela cheia (Fullscreen API);
// se o navegador não deixar (ex.: iPhone) e o jogo estiver dentro de um iframe, abre o jogo completo fora do iframe.
// Lazy-load por src/t483.js (0 KB inicial). Sem innerHTML, sem eval, sem rAF próprio, sem luzes.

const CSS = `
#fs544{position:fixed;z-index:45;display:flex;align-items:center;gap:5px;height:34px;padding:0 11px 0 9px;border-radius:17px;border:1.5px solid rgba(255,255,255,.92);background:linear-gradient(160deg,rgba(40,120,255,.92),rgba(120,60,230,.92));color:#fff;font:800 13px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:.01em;cursor:pointer;pointer-events:auto;box-shadow:0 2px 10px rgba(0,0,0,.55),0 0 0 2px rgba(0,0,0,.25);text-shadow:0 1px 2px rgba(0,0,0,.6);touch-action:manipulation;white-space:nowrap}
#fs544[hidden]{display:none!important}
#fs544 .f544ic{font-size:16px;line-height:1}
#fs544:active{transform:scale(.96)}
body.touch.land #fs544{height:30px;font-size:12px;padding:0 9px 0 8px}
body.clean #fs544{display:none!important}
#fs544Tip{position:fixed;z-index:59;max-width:min(320px,calc(100vw - 24px));padding:10px 12px;border-radius:14px;background:rgba(14,16,26,.94);border:1.5px solid rgba(255,255,255,.4);color:#fff;font:600 13px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.5)}
#fs544Tip[hidden]{display:none!important}
#fs544Tip a{color:#8fd3ff;font-weight:800}
`;

const KEY = 'fs544-via';
function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
const vis = (e) => { if (!e || !e.isConnected || e.hidden) return false; const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05; };
function framed() { try { return window.self !== window.top; } catch (e) { return true; } }
function isFs() { const d = document; return !!(d.fullscreenElement || d.webkitFullscreenElement); }
function standalone() { try { return matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: minimal-ui)').matches || navigator.standalone === true; } catch (e) { return false; } }
function fsSupported() { const e = document.documentElement; if (document.fullscreenEnabled === false && !framed()) return false; return !!(e.requestFullscreen || e.webkitRequestFullscreen); }

function cameFromPhone() {
  let via = false;
  try { via = new URLSearchParams(location.search).get('via') === 'celular'; } catch (e) { }
  try { if (via) sessionStorage.setItem(KEY, '1'); else via = sessionStorage.getItem(KEY) === '1'; } catch (e) { }
  return via;
}

export function withVia544(url) {
  try { const u = new URL(url); u.searchParams.set('via', 'celular'); return u.href; } catch (e) { return url; }
}

export class Tela544 {
  constructor(G) {
    this.G = G;
    this.via = cameFromPhone();
    this.framed = framed();
    this.dismissed = false;
    if (!document.getElementById('fs544css')) { const st = el('style'); st.id = 'fs544css'; st.textContent = CSS; document.head.appendChild(st); }
    const b = el('button', null); b.id = 'fs544'; b.type = 'button'; b.hidden = true;
    b.title = 'Abrir o jogo completo em tela inteira'; b.setAttribute('aria-label', b.title);
    b.appendChild(el('span', 'f544ic', '⛶')).setAttribute('aria-hidden', 'true');
    b.appendChild(el('span', 'f544tx', 'Tela inteira'));
    document.body.appendChild(b);
    this.btn = b;
    for (const ev of ['pointerdown', 'touchstart', 'mousedown']) b.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    b.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); this.open(); });
    this._markPhoneLinks();
    const upd = () => this.refresh();
    for (const ev of ['resize', 'orientationchange']) addEventListener(ev, upd);
    document.addEventListener('fullscreenchange', upd); document.addEventListener('webkitfullscreenchange', upd);
    try { if (window.visualViewport) visualViewport.addEventListener('resize', upd); } catch (e) { }
    this._iv = setInterval(() => { this._markPhoneLinks(); this.refresh(); }, 700);
    this.refresh();
  }

  _markPhoneLinks() {
    document.querySelectorAll('#phBody a.l542Card[href]').forEach((a) => { const h = a.getAttribute('href'); if (h && !/[?&]via=celular/.test(h)) a.setAttribute('href', withVia544(h)); });
  }

  touch() { return !!this.G.touch || ('ontouchstart' in window && matchMedia('(pointer: coarse)').matches); }
  smallerThanScreen() {
    try { if (!this.touch() && screen && screen.availWidth && (outerWidth < screen.availWidth * 0.9 || outerHeight < screen.availHeight * 0.85)) return true; } catch (e) { }
    return false;
  }

  shouldShow() {
    if (this.dismissed || isFs() || standalone()) return false;
    const hud = document.getElementById('hud');
    if (!hud || hud.hidden || !this.G.started) return false;
    for (const id of ['phone', 'pauseMenu', 'rotaBox', 'bigmap', 'photo', 'sair543Dlg']) { const e = document.getElementById(id); if (e && !e.hidden) return false; }
    if (this.G.phoneOpen || this.G.pauseOpen || this.G.rotaOpen || this.G.garageOpen) return false;
    if (this.framed || this.via) return true;
    if (this.touch()) return true;
    return this.smallerThanScreen();
  }

  refresh() {
    const show = this.shouldShow();
    if (this.btn.hidden === show) this.btn.hidden = !show;
    if (show) this.place();
    if (isFs() && this.tip) this.tip.hidden = true;
  }

  place() {
    // t544: fica no canto superior direito, à esquerda do relógio/dinheiro (#topR), sem cobrir minimapa, botões dos olhos,
    // barra de cima, recado da Solara (.solNote) nem outros botões; se não couber ao lado, desce só o necessário.
    const b = this.btn, W = innerWidth, H = innerHeight, cs = getComputedStyle(document.documentElement);
    const sat = parseFloat(cs.getPropertyValue('--sat')) || 0, sar = parseFloat(cs.getPropertyValue('--sar')) || 0;
    const bw = b.offsetWidth || 110, bh = b.offsetHeight || 34;
    const obs = [];
    const add = (e) => {
      if (!e || !vis(e) || e === b || b.contains(e) || e.contains(b)) return;
      const o = e.getBoundingClientRect(); if (o.width < 3 || o.height < 3) return;
      if (o.width > W * 0.98 || o.height > H * 0.6) return;
      if (o.top > H * 0.6 || o.bottom < 0) return;
      obs.push(o);
    };
    for (const e of document.body.querySelectorAll('#topR, #topR *, #money, #fol, #clock, #topBar, #edgeCol, #bClean, #bEye2, #bEye3, #eyeMenu, #mapw, #bPause, #qMore, .solNote, #say, #toast, #note, [id*="torres" i][id$="Btn" i], [id*="t539"], #t88TpBtn, #sair543, #d558Hud, #d558Invite')) add(e);
    for (const e of document.body.querySelectorAll('#hud button, #hud a, #hud [role="button"], body > button')) add(e);
    const gap = 6;
    const hits = (r) => obs.some((o) => Math.min(r.right, o.right) - Math.max(r.left, o.left) > 1 && Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top) > 1);
    let right0 = sar + 8;
    const tr = document.getElementById('topR');
    let top0 = sat + 8;
    if (vis(tr)) { const r = tr.getBoundingClientRect(); right0 = Math.max(right0, W - r.left + 8); top0 = Math.max(top0, r.top); }
    const rights = [right0];
    for (const o of obs) { const rr = W - o.left + gap; if (rr > right0 && rr < W * 0.5) rights.push(rr); }
    for (const o of obs) { const rr = W - (o.right + 4) - bw; if (rr >= sar + 4 && rr < right0) rights.push(rr); } // logo à direita de um obstáculo da esquerda (ex.: botões dos olhos do minimapa)
    rights.sort((a, c) => a - c);
    const tops = [top0];
    for (const o of obs) { const tt = o.bottom + gap; if (tt > top0 && tt < H * 0.5) tops.push(tt); }
    tops.sort((a, c) => a - c);
    let best = null;
    for (const t of tops) {
      for (const rr of rights) {
        const r = { left: W - rr - bw, right: W - rr, top: t, bottom: t + bh };
        if (r.left < 6) continue;
        if (!hits(r)) { best = { right: rr, top: t }; break; }
      }
      if (best) break;
    }
    if (!best) best = { right: right0, top: tops[tops.length - 1] };
    b.style.right = Math.round(best.right) + 'px'; b.style.top = Math.round(best.top) + 'px'; b.style.left = 'auto';
  }

  async open() {
    const e = document.documentElement;
    let ok = false;
    if (fsSupported()) {
      try {
        const r = e.requestFullscreen ? e.requestFullscreen({ navigationUI: 'hide' }) : (e.webkitRequestFullscreen ? e.webkitRequestFullscreen() : null);
        if (r && r.then) await r;
        ok = isFs();
      } catch (err) { ok = false; }
    }
    if (ok) { setTimeout(() => this.refresh(), 300); return 'fullscreen'; }
    if (this.framed) {
      const url = location.href;
      let same = false;
      try { same = window.top.location.origin === location.origin; } catch (err) { same = false; }
      if (same) { try { window.top.location.href = url; return 'top'; } catch (err) { } }
      let w = null; try { w = window.open(url, '_blank'); } catch (err) { }
      if (w) { try { w.opener = null; } catch (err) { } return 'blank'; }
      this.showTip(url);
      return 'tip';
    }
    this.showTip(null);
    return 'tip';
  }

  showTip(url) {
    if (!this.tip) { this.tip = el('div'); this.tip.id = 'fs544Tip'; document.body.appendChild(this.tip); }
    const t = this.tip; t.replaceChildren();
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (url) {
      t.appendChild(document.createTextNode('Para abrir o jogo completo, '));
      const a = el('a', null, 'toque aqui'); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; t.appendChild(a); t.appendChild(document.createTextNode('.'));
    } else if (ios) {
      t.appendChild(document.createTextNode('Neste aparelho, use Compartilhar → "Adicionar à Tela de Início" para jogar em tela inteira.'));
    } else {
      t.appendChild(document.createTextNode('Use o menu do navegador (⋮) e ative "Tela cheia".'));
    }
    t.hidden = false;
    const r = this.btn.getBoundingClientRect();
    t.style.top = Math.round(r.bottom + 6) + 'px'; t.style.right = Math.round(Math.max(8, innerWidth - r.right)) + 'px'; t.style.left = 'auto';
    clearTimeout(this._tipT); this._tipT = setTimeout(() => { t.hidden = true; }, 7000);
  }

  inspect() { const r = this.btn.getBoundingClientRect(); return { shown: !this.btn.hidden, via: this.via, framed: this.framed, fs: isFs(), rect: [r.left, r.top, r.right, r.bottom].map(Math.round), text: this.btn.textContent }; }
}
