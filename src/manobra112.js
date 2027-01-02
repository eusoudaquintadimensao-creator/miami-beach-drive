// ACDM-112 (t633u): manobras radicais da prancha voadora — Giro 360°/720°, mortais, tonel, saca-rolha e pirueta.
// Celular: deslize rápido do analógico direito (flick) na direção, círculo rápido = pirueta, toque duplo = 720°;
// ou segure 🤸 e empurre o analógico. PC: segure T + setas/WASD (T + Espaço = pirueta, T duas vezes = 720°).
// Sempre pousa nivelada (ângulos terminam em voltas completas), nunca afunda (altura mínima durante a manobra)
// e não atravessa prédios (a colisão da prancha continua a mesma: a manobra só gira o visual).
// Importado pela prancha517 (lazy, depois do JOGAR): 0 KB no download inicial. Sem innerHTML com dados, sem rede.
import * as THREE from 'three';
import { clamp } from './util.js';

const TAU = Math.PI * 2;
export const TRICKS112 = {
  spinL: { name: 'Giro 360°', emoji: '🌀', dur: 0.62, spin: TAU, flip: 0, roll: 0, pts: 150 },
  spinR: { name: 'Giro 360°', emoji: '🌀', dur: 0.62, spin: -TAU, flip: 0, roll: 0, pts: 150 },
  back: { name: 'Mortal para trás', emoji: '🤸', dur: 0.78, spin: 0, flip: -TAU, roll: 0, pts: 220 },
  front: { name: 'Mortal para frente', emoji: '🤸', dur: 0.78, spin: 0, flip: TAU, roll: 0, pts: 220 },
  rollL: { name: 'Tonel', emoji: '🌪️', dur: 0.7, spin: 0, flip: 0, roll: -TAU, pts: 200 },
  rollR: { name: 'Tonel', emoji: '🌪️', dur: 0.7, spin: 0, flip: 0, roll: TAU, pts: 200 },
  corkL: { name: 'Saca-rolha', emoji: '🍥', dur: 0.95, spin: 0, flip: -TAU, roll: -TAU, pts: 320 },
  corkR: { name: 'Saca-rolha', emoji: '🍥', dur: 0.95, spin: 0, flip: -TAU, roll: TAU, pts: 320 },
  s720: { name: 'Giro 720°', emoji: '💫', dur: 0.95, spin: -2 * TAU, flip: 0, roll: 0, pts: 300 },
  pirueta: { name: 'Pirueta 1080°', emoji: '🌟', dur: 1.15, spin: 3 * TAU, flip: 0, roll: 0, wob: 0.35, pts: 420 },
};
// direção (8 setores, 0 = cima, sentido horário) -> manobra
const DIR8 = ['back', 'corkR', 'spinR', 'rollR', 'front', 'rollL', 'spinL', 'corkL'];
const STORE = 'prancha112_v1';
const ease = (u) => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; // easeInOutCubic: começa e termina suave
const CSS = '' +
  '#mb112Pop{position:fixed;left:50%;top:17%;transform:translate(-50%,0) scale(1);z-index:46;pointer-events:none;text-align:center;font:900 22px/1.15 system-ui,sans-serif;color:#fff;text-shadow:0 2px 8px rgba(0,0,0,.7),0 0 18px rgba(41,240,255,.55);opacity:0;transition:opacity .18s ease,transform .18s ease;white-space:nowrap}' +
  '#mb112Pop.on{opacity:1}#mb112Pop.pulse{transform:translate(-50%,0) scale(1.14)}' +
  '#mb112Pop b{display:block;font-size:15px;color:#ffe27a;letter-spacing:.04em}#mb112Pop small{display:block;font:800 12.5px system-ui,sans-serif;color:#bff6ff}' +
  '#mb112Lines{position:fixed;inset:0;z-index:20;pointer-events:none;opacity:0;transition:opacity .2s ease;' +
  'background:repeating-conic-gradient(from 0deg at 50% 52%,rgba(255,255,255,.0) 0deg 5deg,rgba(255,255,255,.55) 5.4deg 5.9deg,rgba(255,255,255,0) 6.3deg 11deg);' +
  '-webkit-mask:radial-gradient(ellipse at 50% 52%,transparent 34%,#000 78%);mask:radial-gradient(ellipse at 50% 52%,transparent 34%,#000 78%)}' +
  '@media(max-width:520px){#mb112Pop{font-size:18px;top:21%}#mb112Pop b{font-size:13px}}';

export class Manobra112 {
  constructor(G, pr) {
    this.G = G; this.pr = pr;
    this.cur = null; this.queue = null; this.t = 0;
    this.combo = 0; this.comboPts = 0; this.comboT = 0; this.comboNames = [];
    this.total = 0; this.count = 0; this.last = null; this.log = [];
    this._q = new THREE.Quaternion(); this._e = new THREE.Euler(0, 0, 0, 'YXZ'); this._qb = new THREE.Quaternion(); this._qh = new THREE.Quaternion();
    this._v = new THREE.Vector3(); this._yAx = new THREE.Vector3(0, 1, 0);
    // gesto do analógico direito
    this._st = 'c'; this._tLeave = 0; this._arm = null; this._armT = 0; this._circ = 0; this._circA = null; this._circT = 0; this._lowT = 0;
    this._btnFired = false; this._btnWas = false; this._btnDirUsed = false; this._tap2 = 0;
    // teclado (T segurado)
    this.holdT = false; this._kdirs = new Set(); this._kT = 0; this._tDown = 0; this._tUsed = false;
    this.btnHeld = false; // 🤸 segurado (celular)
    this.rewardWin = []; // [t, $] últimos 60 s (limite anti-abuso)
    this.best = this._load();
    this._css(); this._bindKeys();
  }

  _load() {
    try {
      const o = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (o && typeof o === 'object' && !Array.isArray(o)) {
        const n = (v, m) => (typeof v === 'number' && Number.isFinite(v) ? clamp(Math.floor(v), 0, m) : 0);
        return { combo: n(o.combo, 99), pts: n(o.pts, 1e6), tricks: n(o.tricks, 1e7) };
      }
    } catch (e) { }
    return { combo: 0, pts: 0, tricks: 0 };
  }
  _save() { try { localStorage.setItem(STORE, JSON.stringify(this.best)); } catch (e) { } }

  _css() {
    if (!document.getElementById('mb112Css')) { const s = document.createElement('style'); s.id = 'mb112Css'; s.textContent = CSS; document.head.appendChild(s); }
    const mk = (id) => { let e = document.getElementById(id); if (!e) { e = document.createElement('div'); e.id = id; document.body.appendChild(e); } return e; };
    this.pop = mk('mb112Pop'); this.lines = mk('mb112Lines');
    this.pop.setAttribute('aria-live', 'polite');
  }

  _bindKeys() {
    const dirOf = (c) => ({ ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' })[c];
    this._kd = (e) => {
      if (!this.pr.on) return;
      const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable)) return;
      if (e.code === 'KeyT') {
        e.stopImmediatePropagation(); e.preventDefault(); // na prancha, T = manobra (não o "destravar")
        if (e.repeat) return;
        const now = performance.now();
        if (now - this._tDown < 330 && !this._tUsed) this.trigger('s720', 'kb2'); // T duas vezes = 720°
        this._tDown = now; this._tUsed = false; this.holdT = true; this._kdirs.clear();
        return;
      }
      if (!this.holdT) return;
      if (e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) { this._tUsed = true; this.trigger('pirueta', 'kb'); } return; }
      const d = dirOf(e.code);
      if (d && !e.repeat) { e.preventDefault(); this._kdirs.add(d); if (!this._kT) this._kT = performance.now(); this._tUsed = true; }
    };
    this._ku = (e) => { if (e.code === 'KeyT') { this.holdT = false; if (this.pr.on) e.stopImmediatePropagation(); } };
    this._blur = () => { this.holdT = false; this._kdirs.clear(); this._kT = 0; this.btnHeld = false; };
    addEventListener('keydown', this._kd, true);
    addEventListener('keyup', this._ku, true);
    addEventListener('blur', this._blur);
  }

  dirTrick(x, y) { // x: -1 esq..+1 dir ; y: -1 baixo..+1 cima
    let a = Math.atan2(x, y); if (a < 0) a += TAU;
    return DIR8[Math.round(a / (TAU / 8)) % 8];
  }

  // chamado todo quadro pela prancha (entrada já lida)
  input(dt, ds) {
    const now = performance.now();
    // teclado: junta as teclas por 90 ms (diagonal = duas setas)
    if (this._kT && now - this._kT > 90) {
      const k = this._kdirs; const x = (k.has('r') ? 1 : 0) - (k.has('l') ? 1 : 0), y = (k.has('u') ? 1 : 0) - (k.has('d') ? 1 : 0);
      if (x || y) this.trigger(this.dirTrick(x, y), 'kb');
      this._kdirs.clear(); this._kT = 0;
    }
    if (!ds) { this._st = 'c'; this._arm = null; return; }
    const x = ds.rxT || 0, y = ds.ryT != null ? ds.ryT : (ds.ry || 0), m = Math.hypot(x, y);
    // toque duplo no analógico direito = Giro 720°
    if (ds.rTap2 && ds.rTap2 !== this._tap2) { this._tap2 = ds.rTap2; this.trigger('s720', 'tap2'); }
    if (this.btnHeld && !this._btnWas) this._btnDirUsed = false; // acabou de apertar 🤸
    // 🤸 segurado + empurrar = manobra na hora
    if (this.btnHeld) {
      if (m > 0.7 && !this._btnFired) { this._btnFired = true; this._btnDirUsed = true; this.trigger(this.dirTrick(x, y), 'btn'); }
      if (m < 0.35) this._btnFired = false;
    }
    if (this._btnWas && !this.btnHeld) { if (!this._btnDirUsed) this.trigger('spinR', 'btnTap'); }
    this._btnWas = this.btnHeld;
    // círculo rápido = pirueta
    if (m > 0.6) {
      const a = Math.atan2(x, y);
      if (this._circA == null) { this._circA = a; this._circT = now; this._circ = 0; }
      else { let d = a - this._circA; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; this._circ += d; this._circA = a; }
      this._lowT = 0;
      if (now - this._circT > 1000) { this._circT = now; this._circ = 0; }
      if (Math.abs(this._circ) > TAU * 0.8) { this._circA = null; this._circ = 0; this._arm = null; this._st = 'h'; this.trigger('pirueta', 'circle'); return; }
    } else if (m < 0.4) { this._lowT += dt; if (this._lowT > 0.15) { this._circA = null; this._circ = 0; } }
    if (this.btnHeld) return;
    // flick: sai do centro e chega na borda em < 0,26 s, volta ao centro em < 0,42 s
    if (this._st === 'c') {
      if (m > 0.35) { this._st = 'o'; this._tLeave = now; }
    } else if (this._st === 'o') {
      if (m > 0.8) { if (now - this._tLeave < 260) { this._st = 'a'; this._arm = this.dirTrick(x, y); this._armT = now; } else this._st = 'h'; }
      else if (m < 0.3) this._st = 'c';
      else if (now - this._tLeave > 260) this._st = 'h';
    } else if (this._st === 'a') {
      if (m > 0.8) this._arm = this.dirTrick(x, y);
      if (m < 0.3) { if (now - this._armT < 420 && this._arm) this.trigger(this._arm, 'flick'); this._st = 'c'; this._arm = null; }
      else if (now - this._armT > 420) { this._st = 'h'; this._arm = null; }
    } else if (m < 0.3) this._st = 'c'; // 'h' = empurrão normal (sobe/desce), sem manobra
  }

  canStart() {
    const pr = this.pr, p = this.G.player;
    if (!pr.on) return false;
    const u = pr._under(p.x, p.z, p.y);
    if (u != null && u - p.y < 3.6) return false; // por baixo da ponte: sem espaço para girar
    return true;
  }

  trigger(id, src) {
    const T = TRICKS112[id]; if (!T || !this.pr.on) return false;
    if (this.cur) { if (!this.queue && this.cur.t > this.cur.T.dur * 0.35) this.queue = { id, src }; return !!this.queue; }
    if (!this.canStart()) { if (this.G.ui) this.G.ui.toast('↕️ Sem espaço para manobra aqui', 1000); return false; }
    const chain = this.combo > 0 && this.comboT < 1.0;
    if (!chain) { this.combo = 0; this.comboPts = 0; this.comboNames = []; }
    this.cur = { id, T, t: 0, src, nitro: !!this.pr.nitroOn };
    this.combo++;
    const mult = this.combo * (this.cur.nitro ? 1.5 : 1);
    const pts = Math.round(T.pts * mult);
    this.comboPts += pts; this.comboNames.push(T.name);
    this.count++; this.last = { id, name: T.name, pts, combo: this.combo, src };
    this.log.push({ id, src, t: +(performance.now() / 1000).toFixed(2) }); if (this.log.length > 40) this.log.shift();
    this._show(T.emoji + ' ' + T.name + ' +' + pts, this.combo > 1 ? 'COMBO x' + this.combo + ' · ' + this.comboPts + ' pts' : '', this.cur.nitro ? '🔥 Nitro x1,5' : '');
    try { const a = this.G.audio; if (a && a.chime) a.chime(this.combo > 1 ? 'win' : 'coin'); } catch (e) { }
    return true;
  }

  _show(main, sub, small) {
    const P = this.pop; P.textContent = main;
    if (sub) { const b = document.createElement('b'); b.textContent = sub; P.appendChild(b); }
    if (small) { const s = document.createElement('small'); s.textContent = small; P.appendChild(s); }
    P.classList.add('on', 'pulse'); clearTimeout(this._pT); clearTimeout(this._pT2);
    this._pT2 = setTimeout(() => P.classList.remove('pulse'), 160);
    this._pT = setTimeout(() => P.classList.remove('on'), 1500);
  }

  _finishCombo() {
    const pts = this.comboPts, n = this.combo;
    this.combo = 0; this.comboPts = 0; this.comboNames = [];
    if (pts <= 0) return;
    const now = performance.now() / 1000;
    this.rewardWin = this.rewardWin.filter(r => now - r[0] < 60);
    const used = this.rewardWin.reduce((s, r) => s + r[1], 0);
    const money = Math.max(0, Math.min(Math.round(pts * 0.4), 2000 - used)); // no máx. $2000 por minuto
    const fol = money > 0 ? Math.max(1, Math.round(pts / 120)) : 0;
    this.rewardWin.push([now, money]);
    if (money > 0) { try { this.G.addMoney && this.G.addMoney(money); this.G.addFollowers && this.G.addFollowers(fol); this.G.persist && this.G.persist(); } catch (e) { } }
    this.total += pts;
    const rec = n > this.best.combo || pts > this.best.pts;
    this.best.combo = Math.max(this.best.combo, n); this.best.pts = Math.max(this.best.pts, pts); this.best.tricks = Math.min(1e7, this.best.tricks + n); this._save();
    this.lastReward = { pts, n, money, fol, rec };
    this._show('✔ Pouso perfeito!', (n > 1 ? 'Combo x' + n + ' · ' : '') + pts + ' pts', money > 0 ? '+$' + money + ' · +' + fol + ' seguidores' + (rec ? ' · recorde!' : '') : (rec ? 'recorde!' : ''));
  }

  // avança a manobra; devolve a altura mínima extra exigida sobre o chão/mar
  step(dt) {
    const c = this.cur;
    if (c && this.freeze != null) { /* teste/foto: segura a manobra no meio */ }
    else if (c) {
      c.t += dt;
      if (c.t >= c.T.dur) {
        this.cur = null; this.comboT = 0;
        if (this.queue) { const q = this.queue; this.queue = null; this.trigger(q.id, q.src); }
      }
    } else if (this.combo > 0) {
      this.comboT += dt;
      if (this.comboT >= 1.0) this._finishCombo();
    }
    const nk = this.pr._nitroK || 0;
    const lk = this.cur ? 0.85 : nk > 0.3 ? 0.35 * nk : 0;
    if (Math.abs((this._lk || 0) - lk) > 0.02) { this._lk = lk; this.lines.style.opacity = lk.toFixed(2); }
    return this.cur ? 2.6 : 0;
  }

  active() { return !!this.cur; }
  // quaternion da manobra (local da prancha); identidade quando parada
  quat() {
    const c = this.cur; if (!c) return null;
    const u = this.freeze != null ? this.freeze : clamp(c.t / c.T.dur, 0, 1), e = ease(u), T = c.T;
    const wob = T.wob ? Math.sin(u * Math.PI) * T.wob : 0;
    this._e.set(T.flip * e, T.spin * e, T.roll * e + wob, 'YXZ');
    return this._q.setFromEuler(this._e);
  }
  hop() { const c = this.cur; if (!c) return 0; const u = this.freeze != null ? this.freeze : clamp(c.t / c.T.dur, 0, 1); return Math.sin(u * Math.PI) * 0.9; }

  reset() {
    if (this.combo > 0 && this.comboPts > 0) this._finishCombo();
    this.cur = null; this.queue = null; this.combo = 0; this.comboPts = 0; this.holdT = false; this.btnHeld = false;
    this._st = 'c'; this._arm = null; this._circA = null;
    if (this.lines) { this.lines.style.opacity = '0'; this._lk = 0; }
  }

  info() {
    const c = this.cur;
    return { cur: c ? c.id : null, t: c ? +c.t.toFixed(2) : 0, combo: this.combo, comboPts: this.comboPts, count: this.count, total: this.total, last: this.last, lastReward: this.lastReward || null, best: this.best, queue: this.queue ? this.queue.id : null };
  }
}
