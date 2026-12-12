// t490 (parte 3): Tunagem de jet ski no Píer dos Jets — cor, adesivo, luzes (neon) e nitro.
// Salvo só neste aparelho (localStorage 'mbd-jettune-v1'), sempre validado (índices inteiros dentro das listas, só jets 0-5).
// Interface feita com createElement/textContent (sem innerHTML com dados). Tudo original (formas desenhadas em canvas).
import * as THREE from 'three';
import { JETPIER } from './jetpier.js';

const KEY = 'mbd-jettune-v1';
export const JT = {
  colors: [null, 0xff3b5c, 0xff8a1f, 0xffd23f, 0x2ee67a, 0x1e9bff, 0x9b5cff, 0xf4f6f8, 0x1b1f24, 0x00d6c8],
  colorNames: ['Original', 'Coral', 'Sol', 'Areia', 'Palma', 'Mar', 'Luar', 'Pérola', 'Grafite', 'Turquesa'],
  stickers: ['Nenhum', 'Raios', 'Chamas', 'Ondas', 'Estrelas', 'Sol'],
  lights: [null, 0x00e5ff, 0xff2bd6, 0x39ff7a, 0xffc93c, 0xffffff],
  lightNames: ['Desligadas', 'Ciano', 'Rosa', 'Verde', 'Dourado', 'Branco'],
};
const DEF = { c: 0, s: 0, l: 0, n: 0 };
const int = (v, max) => (Number.isInteger(v) && v >= 0 && v <= max ? v : 0);
export function cleanTune(o) { o = o && typeof o === 'object' ? o : {}; return { c: int(o.c, JT.colors.length - 1), s: int(o.s, JT.stickers.length - 1), l: int(o.l, JT.lights.length - 1), n: o.n === 1 ? 1 : 0 }; }
export function loadTunes() { const out = {}; try { const raw = localStorage.getItem(KEY); if (!raw || raw.length > 2000) return out; const d = JSON.parse(raw); if (!d || d.v !== 1 || typeof d.jets !== 'object') return out; for (const k of Object.keys(d.jets)) { if (!/^[0-5]$/.test(k)) continue; out[k] = cleanTune(d.jets[k]); } } catch (e) { /* dado estragado: ignora */ } return out; }
function saveTunes(t) { try { const jets = {}; for (const k of Object.keys(t)) if (/^[0-5]$/.test(k)) jets[k] = cleanTune(t[k]); localStorage.setItem(KEY, JSON.stringify({ v: 1, jets })); } catch (e) { /* armazenamento cheio/bloqueado */ } }

function stickerTex(s) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 192; const c = cv.getContext('2d'); const w = 256, h = 192; c.lineJoin = 'round';
  c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 6;
  const shape = (pts, fill) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = fill; c.fill(); c.stroke(); };
  if (s === 1) { shape([[40, 20], [150, 20], [110, 85], [170, 85], [70, 175], [100, 105], [45, 105]], '#ffe14d'); shape([[175, 30], [235, 30], [212, 70], [240, 70], [190, 130], [200, 90], [172, 90]], '#ffffff'); }
  else if (s === 2) { for (let k = 0; k < 3; k++) { const y = 40 + k * 55; c.beginPath(); c.moveTo(10, y + 20); c.quadraticCurveTo(80, y - 30, 140, y + 5); c.quadraticCurveTo(190, y - 25, 246, y + 10); c.quadraticCurveTo(170, y + 25, 120, y + 30); c.quadraticCurveTo(60, y + 40, 10, y + 20); c.fillStyle = ['#ff3b1f', '#ff8a1f', '#ffd23f'][k]; c.fill(); c.stroke(); } }
  else if (s === 3) { for (let k = 0; k < 3; k++) { c.beginPath(); const y = 45 + k * 50; c.moveTo(0, y); for (let x = 0; x <= w; x += 32) c.quadraticCurveTo(x + 16, y - 26, x + 32, y); c.lineWidth = 14; c.strokeStyle = ['#ffffff', '#7fe7ff', '#1e9bff'][k]; c.stroke(); } }
  else if (s === 4) { const star = (cx, cy, r, col) => { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; p.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); } shape(p, col); }; star(70, 95, 60, '#ffd23f'); star(170, 60, 36, '#ffffff'); star(200, 140, 30, '#ff8ad8'); }
  else if (s === 5) { c.fillStyle = '#ffb21f'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.save(); c.translate(128, 96); c.rotate(a); c.fillRect(48, -6, 34, 12); c.restore(); } c.beginPath(); c.arc(128, 96, 44, 0, Math.PI * 2); c.fillStyle = '#ffd23f'; c.fill(); c.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export class JetTune490 {
  constructor(G) {
    this.G = G; this.tunes = loadTunes(); this.applied = {}; this.texs = {}; this.open = false; this.cur = -1; this.stats = { applied: 0, boostT: 0 };
    const hud = document.getElementById('hud') || document.body;
    this.btn = document.createElement('button'); this.btn.id = 'jetTuneBtn'; this.btn.type = 'button'; this.btn.textContent = '🎨 Tunar jet ski'; this.btn.hidden = true; hud.appendChild(this.btn);
    this.btn.addEventListener('click', (e) => { e.stopPropagation(); this.show(this.cur); });
    this.panel = document.createElement('div'); this.panel.id = 'jetTunePanel'; this.panel.hidden = true; hud.appendChild(this.panel);
    this.panel.addEventListener('pointerdown', e => e.stopPropagation());
  }
  pier() { const n = this.G.nov; return n && n.get ? n.get('jetpier') : null; }
  jets() { const p = this.pier(); return p && p.jets ? p.jets : []; }
  // jet a tunar: o que você pilota (se for do píer) ou o mais perto de você no deque
  target() { const G = this.G, p = G.player; if (!p) return -1; const v = p.vehicle; if (v && v.pierJet != null) return v.pierJet; if (v) return -1; const D = JETPIER.dock; if (p.x < D.x0 - 3 || p.x > D.x1 + 4 || p.z < D.z0 - 4 || p.z > D.z1 + 3) return -1; let b = -1, bd = 1e9; for (const j of this.jets()) { const d = Math.hypot(j.x - p.x, j.z - p.z); if (d < bd) { bd = d; b = j.pierJet; } } return b; }
  get(i) { return this.tunes[i] ? { ...this.tunes[i] } : { ...DEF }; }
  set(i, patch) { if (!Number.isInteger(i) || i < 0 || i > 5) return; this.tunes[i] = cleanTune({ ...this.get(i), ...patch }); saveTunes(this.tunes); this.apply(i); if (this.open) this.render(); }
  apply(i) {
    const v = this.jets().find(j => j.pierJet === i); if (!v) return; const T = this.get(i); const J = JETPIER.jets[i]; const A = this.applied[i] || (this.applied[i] = {});
    if (!A.hull) { v.body.traverse(o => { if (!A.hull && o.isMesh && o.material && o.material.color && o.material.color.getHex() === J.col && !o.material.map) A.hull = o; }); if (A.hull) { A.origMat = A.hull.material; A.mat = A.origMat.clone(); } }
    if (A.hull) { const col = JT.colors[T.c]; if (col == null) A.hull.material = A.origMat; else { A.mat.color.setHex(col); A.hull.material = A.mat; } }
    // adesivo no capô (frente do casco)
    if (A.st) { v.body.remove(A.st); A.st = null; }
    if (T.s > 0) { const tx = this.texs[T.s] || (this.texs[T.s] = stickerTex(T.s)); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.54), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.46, 1.0); m.renderOrder = 3; v.body.add(m); A.st = m; }
    // luzes: neon embaixo do casco + reflexo na água (sem luz dinâmica nova, para não pesar)
    const lc = JT.lights[T.l];
    if (!A.neon) { A.neonM = new THREE.MeshBasicMaterial({ color: 0xffffff }); A.neon = new THREE.Group(); for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 2.4), A.neonM); b.position.set(s * 0.63, -0.08, -0.1); A.neon.add(b); } A.glowM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }); const gl = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 3.8), A.glowM); gl.rotation.x = -Math.PI / 2; gl.position.y = -0.22; A.neon.add(gl); v.body.add(A.neon); }
    A.neon.visible = lc != null; if (lc != null) { A.neonM.color.setHex(lc); A.glowM.color.setHex(lc); }
    // nitro: liga o botão/medidor de nitro do jogo para este jet (o motor já trata "tune" como nitro)
    if (T.n) { if (!v.tune || v.tune.jet490) v.tune = { jet490: true, paint: JT.colors[T.c] != null ? JT.colors[T.c] : J.col }; if (!A.fl) { const fm = new THREE.MeshBasicMaterial({ color: 0x7fe7ff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }); A.fl = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.4, 10, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -0.7), fm); A.fl.position.set(0, 0.0, -1.55); A.fl.visible = false; v.body.add(A.fl); } }
    else { if (v.tune && v.tune.jet490) v.tune = null; if (A.fl) A.fl.visible = false; }
    this.stats.applied++;
  }
  row(title, names, curI, onPick, swatch) {
    const r = document.createElement('div'); r.className = 'jtRow'; const h = document.createElement('div'); h.className = 'jtT'; h.textContent = title; r.appendChild(h); const box = document.createElement('div'); box.className = 'jtOpts';
    names.forEach((n, k) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = String(k); b.textContent = n; if (k === curI) b.classList.add('on'); const sw = swatch && swatch[k]; if (sw != null) { const i = document.createElement('i'); i.style.background = '#' + sw.toString(16).padStart(6, '0'); b.prepend(i); } b.addEventListener('click', (e) => { e.stopPropagation(); onPick(k); }); box.appendChild(b); });
    r.appendChild(box); return r;
  }
  render() {
    const i = this.edit, T = this.get(i), P = this.panel; P.replaceChildren(); const J = JETPIER.jets[i];
    const top = document.createElement('div'); top.className = 'jtHead'; const tt = document.createElement('b'); tt.textContent = '🎨 Tunagem · ' + J.txt; const x = document.createElement('button'); x.type = 'button'; x.className = 'jtX'; x.textContent = '✕'; x.addEventListener('click', (e) => { e.stopPropagation(); this.hide(); }); top.append(tt, x); P.appendChild(top);
    P.appendChild(this.row('Cor', JT.colorNames, T.c, k => this.set(i, { c: k }), JT.colors.map((c, k) => (k ? c : J.col))));
    P.appendChild(this.row('Adesivo', JT.stickers, T.s, k => this.set(i, { s: k })));
    P.appendChild(this.row('Luzes', JT.lightNames, T.l, k => this.set(i, { l: k }), JT.lights));
    P.appendChild(this.row('Nitro', ['Sem nitro', 'Com nitro 🔥'], T.n, k => this.set(i, { n: k })));
    const f = document.createElement('div'); f.className = 'jtF'; f.textContent = 'Salvo neste aparelho. ' + (this.G.touch ? 'Toque no botão de nitro' : 'Aperte a tecla do nitro') + ' pilotando o jet.'; P.appendChild(f);
  }
  show(i) { if (i < 0) return; this.edit = i; this.open = true; this.render(); this.panel.hidden = false; }
  hide() { this.open = false; this.panel.hidden = true; }
  update(dt) {
    const js = this.jets(); if (!js.length) return;
    if (!this.done) { this.done = true; for (const k of Object.keys(this.tunes)) this.apply(+k); }
    this._t = (this._t || 0) + dt; if (this._t > 0.2) { this._t = 0; const i = this.target(); this.cur = i; const show = i >= 0 && !this.G.paused; if (this.btn.hidden === show) this.btn.hidden = !show; if (!show && this.open) this.hide(); }
    for (const k in this.applied) { const A = this.applied[k]; if (!A.fl) continue; const v = js.find(j => j.pierJet === +k); const on = !!(v && v.boosting); A.fl.visible = on; if (on) { A.fl.scale.set(1, 1, 0.8 + Math.random() * 0.5); this.stats.boostT += dt; } }
  }
}
