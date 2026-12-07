// t215u: Linha Panorâmica — metrô de passeio que dá a VOLTA na cidade pelos lugares mais bonitos: mar aberto e Píer da Praia
// (leste), Farol e Ponta Sul (sul), a baía com o skyline do Centro, a roda-gigante e as pontes (oeste) e a ponta norte com o
// Encontro de Clássicos. Viga alta (≈30 m, passa por cima da Linha Branca e dos píeres), 3 trens no circuito (espera curta),
// vagão de teto alto (3,5 m) com janelas do chão até perto do teto e faixa de vidro no teto. Dá para andar dentro com o trem
// andando; a câmera fica de frente para o avatar (rosto aparece) e gira arrastando; botão 👀 para olhar a paisagem.
// Embarque fácil: perto do quiosque aparece o botão grande "🚞 Entrar no metrô" (embarca sozinho quando o trem chega) e
// "⏩ Embarcar já" (entra direto no próximo trem). Anúncio da próxima estação e painel de destino dentro do vagão.
import * as THREE from 'three';
import { HOOKS, addBox, surfaceY, WATER_Y, isRoad, onPier, onBridge } from './world.js';
import { canvasTex } from './util.js';
import { partGeos, poseFor, bodyMat } from './people.js';

export const PANO = {
  XE: 436, XW: -8, ZN: -722, ZS: 724, RC: 110, YB: 30, vmax: 17, acc: 0.9, dwell: 16, trains: 3,
  line: 'Linha Panorâmica', icon: '🚞', body: 0xfdfdfb, accent: 0xffb547, glass: 0x0e1c26, led: 0xffd27a,
  // estações: ponto do trilho mais perto de (px,pz) e quiosque (elevador) em terra
  stations: [
    { name: 'Estação Orla', tag: 'Praia e Píer', px: 436, pz: 40, kx: 361, kz: 40 },
    { name: 'Estação Farol', tag: 'Ponta Sul · Encontro de Caminhonetes', px: 180, pz: 724, kx: 180, kz: 671 },
    { name: 'Estação Baía', tag: 'Skyline do Centro · Roda-gigante', px: -8, pz: -150, kx: 37, kz: -150 },
    { name: 'Estação Norte', tag: 'Encontro de Clássicos', px: 250, pz: -722, kx: 250, kz: -671 },
  ],
};
const P = PANO, LEN = 30, HL = LEN / 2, W = 3.6, CEIL = 3.5, FLOOR = P.YB + 0.5, NOSE = 3.6;
const bx = (sx, sy, sz, x, y, z) => new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z);
function merged(list) { const pos = [], nor = []; for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); g0.dispose(); if (g !== g0) g.dispose(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; }
const R = (k) => { const x = Math.sin(k * 12.9898) * 43758.5453; return x - Math.floor(x); };
const SKIN = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac, 0x6b3e26], HAIR = [0x1a1110, 0x3b2314, 0x6a4e2a, 0xd8b26e, 0x111111], CLOTH = [0xf8f6f0, 0x23395b, 0x0e6b5c, 0xe9dcc0, 0x3a3f46, 0x8ecae6, 0xff7f6e, 0xf7a8c4, 0xffd166];

// ---- trilho: retângulo de cantos arredondados em volta da ilha, amostrado a cada 2 m
function buildPath() {
  const { XE, XW, ZN, ZS, RC } = P, pts = [];
  const line = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 2); for (let i = 0; i < n; i++) pts.push([x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n]); };
  const arc = (cx, cz, a0, a1) => { const n = Math.ceil(Math.abs(a1 - a0) * RC / 2); for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + Math.cos(a) * RC, cz + Math.sin(a) * RC]); } };
  line(XE, ZS - RC, XE, ZN + RC); arc(XE - RC, ZN + RC, 0, -Math.PI / 2); line(XE - RC, ZN, XW + RC, ZN); arc(XW + RC, ZN + RC, -Math.PI / 2, -Math.PI);
  line(XW, ZN + RC, XW, ZS - RC); arc(XW + RC, ZS - RC, -Math.PI, -1.5 * Math.PI); line(XW + RC, ZS, XE - RC, ZS); arc(XE - RC, ZS - RC, Math.PI / 2, 0);
  const S = [0]; for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; S.push(S[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  return { pts, S, len: S[pts.length] };
}
const PATH = buildPath();
export function pathAt(s) { const { pts, S, len } = PATH; s = ((s % len) + len) % len; let lo = 0, hi = pts.length; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; } const a = pts[lo], b = pts[(lo + 1) % pts.length], t = (s - S[lo]) / (S[lo + 1] - S[lo] || 1); return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, h: Math.atan2(b[0] - a[0], b[1] - a[1]) }; }
function nearestS(x, z) { let best = 0, bd = 1e9; for (let i = 0; i < PATH.pts.length; i++) { const p = PATH.pts[i], d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < bd) { bd = d; best = PATH.S[i]; } } return best; }
// ---- horário: cada trem para em cada estação (dwell) e viaja com aceleração/frenagem entre elas
const ST = P.stations.map(s => ({ ...s, s: nearestS(s.px, s.pz) })).sort((a, b) => a.s - b.s);
const TA = P.vmax / P.acc, DA = 0.5 * P.acc * TA * TA;
function legT(d) { if (d <= 2 * DA) return 2 * Math.sqrt(d / P.acc); return 2 * TA + (d - 2 * DA) / P.vmax; }
function legS(d, u) { if (d <= 2 * DA) { const th = Math.sqrt(d / P.acc); return u < th ? 0.5 * P.acc * u * u : d - 0.5 * P.acc * (2 * th - u) ** 2; } const TC = (d - 2 * DA) / P.vmax; if (u < TA) return 0.5 * P.acc * u * u; if (u < TA + TC) return DA + P.vmax * (u - TA); const w = Math.min(TA, u - TA - TC); return DA + P.vmax * TC + P.vmax * w - 0.5 * P.acc * w * w; }
const LEGS = ST.map((s, i) => { const n = ST[(i + 1) % ST.length]; const d = ((n.s - s.s) % PATH.len + PATH.len) % PATH.len || PATH.len; return { from: i, to: (i + 1) % ST.length, d, T: legT(d) }; });
const CYCLE = LEGS.reduce((a, l) => a + P.dwell + l.T, 0);
export const PANO_INFO = { len: PATH.len, cycle: CYCLE, stations: ST.map(s => s.name) };
function trainState(t) { // t já com a defasagem do trem
  let c = ((t % CYCLE) + CYCLE) % CYCLE;
  for (const L of LEGS) {
    if (c < P.dwell) return { s: ST[L.from].s, v: 0, at: L.from, left: P.dwell - c, next: L.to };
    c -= P.dwell; if (c < L.T) { const a = legS(L.d, c), b = legS(L.d, c + 0.05); return { s: ST[L.from].s + a, v: (b - a) / 0.05, at: null, eta: L.T - c, next: L.to }; } c -= L.T;
  }
  return { s: ST[0].s, v: 0, at: 0, left: 0, next: 1 };
}

export class Panoramico {
  constructor(G) {
    this.G = G; this.built = false; this.ride = null; this.wait = null; this.tOff = 0; this.boards = 0; this.trips = 0; this.CEIL = CEIL; this.len = PATH.len;
    this.stations = ST; this.view = 'rosto';
    HOOKS.map.push((g, X, Z) => { g.save(); g.strokeStyle = '#ffd27a'; g.lineWidth = 4; g.setLineDash([10, 6]); g.beginPath(); PATH.pts.forEach((p, i) => i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1]))); g.closePath(); g.stroke(); g.setLineDash([]); g.font = '16px sans-serif'; g.textAlign = 'center'; for (const s of ST) { g.fillStyle = '#2a1a05'; g.beginPath(); g.arc(X(s.kx), Z(s.kz), 10, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillText(P.icon, X(s.kx), Z(s.kz) + 6); } g.restore(); });
    try { G.ui && G.ui.refreshMap && G.ui.refreshMap(); } catch (e) { }
    // colunas: em terra barram todo mundo; na água só os barcos
    this.cols = []; for (let s = 0; s < PATH.len; s += 38) { const q = pathAt(s); const cd = (a) => { const d = (((s - a) % PATH.len) + PATH.len) % PATH.len; return Math.min(d, PATH.len - d); }; if (onPier(q.x, q.z) || isRoad(q.x, q.z) || onBridge(q.x, q.z) || Math.abs(q.z - 215) < 6 || ST.some(t => cd(t.s) < 24)) continue; this.cols.push(q); const land = surfaceY(q.x, q.z) > -0.45; addBox(q.x - 0.9, q.z - 0.9, q.x + 0.9, q.z + 0.9, P.YB, !land); }
    for (const s of ST) addBox(s.kx - 1.5, s.kz - 1.5, s.kx + 1.5, s.kz + 1.5, FLOOR + 3);
    const card = this.card = document.createElement('div'); card.id = 'panoCard'; card.hidden = true; (document.getElementById('hud') || document.body).appendChild(card);
    card.addEventListener('pointerdown', e => e.stopPropagation()); card.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); this.button(b.dataset.a); });
  }
  // ------------------------------------------------------------ estado dos trens
  now() { return this.G.t + this.tOff; }
  stateOf(k) { return trainState(this.now() + k * CYCLE / P.trains); }
  poseOf(st) { const c = pathAt(st.s); return { x: c.x, z: c.z, y: FLOOR, h: c.h, v: st.v }; }
  trainPose() { const k = this.ride ? this.ride.k : 0; return this.poseOf(this.stateOf(k)); }
  // local (ax = lado, al = ao longo) → mundo
  toWorld(pose, ax, al) { const c = Math.cos(pose.h), s = Math.sin(pose.h); return [pose.x + c * ax + s * al, pose.z - s * ax + c * al]; }
  // ------------------------------------------------------------ montagem
  build() {
    if (this.built) return; this.built = true; const G = this.G, lo = (G.Q || {}).level === 'low', g = this.g = new THREE.Group(); G.scene.add(g);
    const white = lo ? new THREE.MeshStandardMaterial({ color: P.body, roughness: 0.3, metalness: 0.1 }) : new THREE.MeshPhysicalMaterial({ color: P.body, roughness: 0.22, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08 });
    const beamM = new THREE.MeshStandardMaterial({ color: 0xeeeae2, roughness: 0.45 }), ledM = new THREE.MeshBasicMaterial({ color: P.led, toneMapped: false }), glassM = new THREE.MeshStandardMaterial({ color: P.glass, roughness: 0.04, metalness: 0.5, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide }), accM = new THREE.MeshStandardMaterial({ color: P.accent, roughness: 0.4 });
    this.mats = { white, beamM, ledM, glassM, accM };
    // viga + LED: trechos de 8 m orientados pelo trilho
    const beam = [], led = []; for (let s = 0; s < PATH.len; s += 8) { const a = pathAt(s), b = pathAt(s + 8), mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, h = Math.atan2(b.x - a.x, b.z - a.z), L = Math.hypot(b.x - a.x, b.z - a.z) + 0.3;
      beam.push(new THREE.BoxGeometry(1.0, 1.7, L).rotateY(h).translate(mx, P.YB - 0.85, mz)); for (const sd of [-1, 1]) led.push(new THREE.BoxGeometry(0.03, 0.07, L).translate(sd * 0.52, 0, 0).rotateY(h).translate(mx, P.YB - 0.3, mz)); }
    for (const q of this.cols) { const gy = Math.max(WATER_Y - 3, surfaceY(q.x, q.z)); const hh = P.YB - 1.7 - gy; beam.push(new THREE.CylinderGeometry(0.6, 1.0, hh, 12).translate(q.x, gy + hh / 2, q.z), new THREE.CylinderGeometry(0.85, 0.6, 1.3, 12).translate(q.x, P.YB - 2.35, q.z)); }
    const bm = new THREE.Mesh(merged(beam), beamM); bm.receiveShadow = true; g.add(bm); g.add(new THREE.Mesh(merged(led), ledM));
    // estações: plataforma do lado da terra, cobertura, vidro, passarela até a torre do elevador (quiosque)
    const stW = [], stG = [], stL = [], stA = [];
    for (const st of ST) { const c = pathAt(st.s); const n = [Math.cos(c.h), -Math.sin(c.h)]; const side = Math.sign((st.kx - c.x) * n[0] + (st.kz - c.z) * n[1]) || 1; st.side = side; const off = side * (W / 2 + 1.7);
      const plat = (sx, sy, sz, ax, y, al) => new THREE.BoxGeometry(sx, sy, sz).translate(ax, y, al).rotateY(c.h).translate(c.x, 0, c.z);
      stW.push(plat(3.4, 0.4, 42, off, FLOOR - 0.2, 0), plat(0.25, 0.3, 42, off + side * 1.7, FLOOR + 4.3, 0), plat(4.2, 0.12, 44, off - side * 0.2, FLOOR + 4.5, 0));
      stG.push(plat(0.04, 2.4, 42, off + side * 1.68, FLOOR + 1.2, 0)); stL.push(plat(0.06, 0.06, 42, side * (W / 2 + 0.06), FLOOR + 0.03, 0), plat(0.08, 0.08, 44, off + side * 1.9, FLOOR + 4.42, 0));
      for (const al of [-18, -6, 6, 18]) stW.push(plat(0.18, 4.3, 0.18, off + side * 1.6, FLOOR + 2.15, al));
      // passarela da plataforma até a torre (em linha reta, na altura do piso)
      const ex = c.x + n[0] * (off + side * 1.7), ez = c.z + n[1] * (off + side * 1.7); const dx = st.kx - ex, dz = st.kz - ez, dl = Math.hypot(dx, dz), hh = Math.atan2(dx, dz), mx = (st.kx + ex) / 2, mz = (st.kz + ez) / 2;
      stW.push(new THREE.BoxGeometry(2.6, 0.35, dl).rotateY(hh).translate(mx, FLOOR - 0.18, mz)); for (const sd of [-1, 1]) { stG.push(new THREE.BoxGeometry(0.04, 1.2, dl).translate(sd * 1.28, 0, 0).rotateY(hh).translate(mx, FLOOR + 0.6, mz)); stL.push(new THREE.BoxGeometry(0.05, 0.05, dl).translate(sd * 1.28, 0, 0).rotateY(hh).translate(mx, FLOOR + 1.22, mz)); }
      for (let k = 12; k < dl - 4; k += 16) { const px = ex + dx * k / dl, pz = ez + dz * k / dl, gy = Math.max(WATER_Y - 3, surfaceY(px, pz)); stW.push(new THREE.CylinderGeometry(0.3, 0.45, FLOOR - gy, 8).translate(px, (FLOOR + gy) / 2, pz)); }
      // torre do elevador (vidro com moldura branca) e faixa de cor
      const ky = surfaceY(st.kx, st.kz); stG.push(bx(2.8, FLOOR + 3 - ky, 2.8, st.kx, (FLOOR + 3 + ky) / 2, st.kz)); stW.push(bx(3.2, 0.35, 3.2, st.kx, ky + 0.17, st.kz), bx(3.2, 0.4, 3.2, st.kx, FLOOR + 3.2, st.kz)); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) stA.push(bx(0.16, FLOOR + 3.2 - ky, 0.16, st.kx + a * 1.5, (FLOOR + 3.2 + ky) / 2, st.kz + b * 1.5));
      // placas com o nome da estação (na torre, no chão, e na plataforma)
      const tex = canvasTex(512, 160, (cx, w, h) => { cx.fillStyle = '#1d1405'; cx.fillRect(0, 0, w, h); cx.fillStyle = '#ffb547'; cx.fillRect(0, h - 10, w, 10); cx.fillStyle = '#fff'; let fs = 52; cx.font = `800 ${fs}px sans-serif`; while (cx.measureText(st.name).width > w - 30 && fs > 20) { fs -= 2; cx.font = `800 ${fs}px sans-serif`; } cx.textAlign = 'center'; cx.fillText(st.name, w / 2, 70); let f2 = 28; cx.font = `600 ${f2}px sans-serif`; while (cx.measureText(st.tag).width > w - 24 && f2 > 14) { f2 -= 1; cx.font = `600 ${f2}px sans-serif`; } cx.fillStyle = '#ffe2a8'; cx.fillText(st.tag, w / 2, 122); });
      const sm = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide }); for (const [y, ww] of [[ky + 3.4, 3.4], [FLOOR + 3.9, 3.4]]) for (const r of [0, Math.PI / 2]) { const pm = new THREE.Mesh(new THREE.PlaneGeometry(ww, ww * 0.31), sm); pm.position.set(st.kx, y, st.kz); pm.rotation.y = r; pm.translateZ(1.62); g.add(pm); const p2 = pm.clone(); p2.rotation.y = r + Math.PI; p2.position.set(st.kx, y, st.kz); p2.translateZ(1.62); g.add(p2); }
      const big = new THREE.Mesh(new THREE.PlaneGeometry(8, 2.5), sm); const [bxw, bzw] = [c.x + n[0] * (off + side * 1.62), c.z + n[1] * (off + side * 1.62)]; big.position.set(bxw, FLOOR + 3.3, bzw); big.rotation.y = c.h + Math.PI / 2; g.add(big);
    }
    const sw = new THREE.Mesh(merged(stW), white); sw.receiveShadow = true; g.add(sw); g.add(new THREE.Mesh(merged(stG), glassM), new THREE.Mesh(merged(stL), ledM), new THREE.Mesh(merged(stA), accM));
    // trens
    this.trains = []; for (let k = 0; k < P.trains; k++) this.trains.push(this.buildTrain(k, lo));
    this.inner = new THREE.Group(); this.innerOf = -1; this.innerBuilt = false;
  }
  buildTrain(k, lo) {
    const { white, ledM, glassM, accM } = this.mats; const tg = new THREE.Group(); this.g.add(tg);
    if (!this._tgeo) { const shell = [], strip = [], dark = [], acc = [];
      shell.push(bx(1.9, 0.9, LEN, 0, -0.55, 0), bx(W - 0.1, 0.16, LEN, 0, -0.08, 0)); // carenagem na viga + piso
      for (const s of [-1, 1]) { shell.push(bx(0.12, 0.75, LEN, s * (W / 2 - 0.06), 0.37, 0)); for (let z = -HL + 1.2; z <= HL - 1.2; z += 3.4) shell.push(bx(0.1, 2.3, 0.12, s * (W / 2 - 0.05), 1.9, z)); acc.push(bx(0.03, 0.18, LEN, s * (W / 2 + 0.005), 0.55, 0)); strip.push(bx(0.02, 0.05, LEN, s * (W / 2 + 0.01), 0.78, 0), bx(0.02, 0.05, LEN, s * (W / 2 - 0.01), 3.08, 0)); }
      // teto alto: borda + faixa de vidro no meio (céu aparece)
      for (const s of [-1, 1]) shell.push(new THREE.BoxGeometry(1.0, 0.42, LEN).translate(s * (W / 2 - 0.5), CEIL - 0.25, 0));
      for (const s of [1, -1]) { const n = new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(s > 0 ? Math.PI / 2 : -Math.PI / 2).scale(W / 2, CEIL / 2, NOSE).translate(0, CEIL / 2 - 0.2, s * HL); shell.push(n); const v = new THREE.SphereGeometry(1.01, 20, 8, 0, Math.PI * 2, 0.15, 0.9).rotateX(s > 0 ? Math.PI / 2 : -Math.PI / 2).scale(W / 2 * 0.97, CEIL / 2 * 0.8, NOSE).translate(0, CEIL / 2 + 0.2, s * HL); dark.push(v); }
      this._tgeo = { shell: merged(shell), strip: merged(strip), dark: merged(dark), acc: merged(acc), glass: merged([bx(0.03, 2.3, LEN, W / 2 - 0.02, 1.92, 0), bx(0.03, 2.3, LEN, -W / 2 + 0.02, 1.92, 0), bx(W - 1.9, 0.03, LEN - 0.4, 0, CEIL - 0.06, 0)]) }; }
    const T = this._tgeo; const body = new THREE.Mesh(T.shell, white); body.castShadow = !lo; tg.add(body, new THREE.Mesh(T.strip, ledM), new THREE.Mesh(T.acc, accM), new THREE.Mesh(T.glass, glassM));
    tg.add(new THREE.Mesh(T.dark, this._visM || (this._visM = new THREE.MeshStandardMaterial({ color: 0x0b1620, roughness: 0.05, metalness: 0.8 }))));
    return { g: tg, k };
  }
  // interior (só um, preso ao trem mais perto do jogador): piso, bancos junto às janelas, barras, painel de destino, passageiros
  buildInner() {
    if (this.innerBuilt) return; this.innerBuilt = true; const inner = this.inner, own = this.own = [];
    const fm = new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.7 }); const fl = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.25, LEN).rotateX(-Math.PI / 2).translate(0, 0.01, 0), fm); inner.add(fl); own.push(fm, fl.geometry);
    const barM = new THREE.MeshStandardMaterial({ color: 0xc9ced4, roughness: 0.3, metalness: 0.8 }), seatM = new THREE.MeshStandardMaterial({ color: 0xffb547, roughness: 0.7 }); own.push(barM, seatM);
    const seats = [], bars = []; for (let z = -HL + 2; z <= HL - 2; z += 4) { if (Math.abs(z) < 1.5) continue; for (const s of [-1, 1]) seats.push(bx(0.5, 0.45, 2.6, s * (W / 2 - 0.4), 0.22, z), bx(0.1, 0.4, 2.6, s * (W / 2 - 0.2), 0.65, z)); }
    for (let z = -HL + 3; z < HL - 2; z += 4) bars.push(new THREE.CylinderGeometry(0.025, 0.025, CEIL - 0.1, 8).translate(0, (CEIL - 0.1) / 2, z)); bars.push(bx(0.04, 0.04, LEN - 2, 0.55, CEIL - 0.6, 0), bx(0.04, 0.04, LEN - 2, -0.55, CEIL - 0.6, 0));
    const sm = new THREE.Mesh(merged(seats), seatM), bm = new THREE.Mesh(merged(bars), barM); inner.add(sm, bm); own.push(sm.geometry, bm.geometry);
    const ledL = new THREE.Mesh(merged([bx(0.1, 0.03, LEN - 1, W / 2 - 1.05, CEIL - 0.47, 0), bx(0.1, 0.03, LEN - 1, -W / 2 + 1.05, CEIL - 0.47, 0)]), new THREE.MeshBasicMaterial({ color: 0xfff3dc, toneMapped: false })); inner.add(ledL); own.push(ledL.geometry, ledL.material);
    this.destT = canvasTex(512, 96, () => {}); this.drawDest('—'); const dm = new THREE.MeshBasicMaterial({ map: this.destT, toneMapped: false }); own.push(this.destT, dm); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.42), dm); p.position.set(0, CEIL - 0.85, s * (HL - 0.4)); p.rotation.y = s > 0 ? Math.PI : 0; inner.add(p); own.push(p.geometry); }
    // passageiros (instanciados): sentados olhando a paisagem e alguns em pé
    const npcs = this.npcs = []; let i = 0; for (let z = -HL + 2; z <= HL - 2; z += 4) { if (Math.abs(z) < 1.5) continue; for (const s of [-1, 1]) { if (R(i++ + 3) < 0.45) npcs.push({ x: s * (W / 2 - 0.45), z: z + (R(i) - 0.5) * 1.6, h: s > 0 ? Math.PI / 2 : -Math.PI / 2, mode: 'sit', ph: R(i) * 6, man: R(i + 7) < 0.5 }); } }
    for (const z of [-9, 5]) npcs.push({ x: 0.3, z, h: R(z + 9) * 6, mode: R(z) < 0.5 ? 'phone' : 'chat', ph: R(z + 9) * 6, man: R(z + 4) < 0.5 });
    const GG = partGeos(), mat = bodyMat(0.78); own.push(mat); const n = npcs.length; const mk = (geo, cnt) => { const im = new THREE.InstancedMesh(geo, mat, cnt); inner.add(im); own.push(im, geo); return im; };
    const Pp = this.parts = { torso: mk(GG.torso, n), head: mk(GG.head, n), hair: mk(GG.hair, n), legs: mk(GG.leg, n * 2), arms: mk(GG.arm, n * 2) };
    const col = new THREE.Color(); npcs.forEach((p, i) => { const sk = SKIN[Math.floor(R(i + 50) * SKIN.length)]; Pp.torso.setColorAt(i, col.set(CLOTH[Math.floor(R(i + 60) * CLOTH.length)])); Pp.head.setColorAt(i, col.set(sk)); Pp.hair.setColorAt(i, col.set(HAIR[Math.floor(R(i + 80) * HAIR.length)])); const pants = CLOTH[Math.floor(R(i + 70) * CLOTH.length)]; for (const k of [0, 1]) { Pp.legs.setColorAt(i * 2 + k, col.set(pants)); Pp.arms.setColorAt(i * 2 + k, col.set(sk)); } p.scale = (p.man ? 1 : 0.94) + R(i + 90) * 0.08; });
    this.poseNpcs(0);
  }
  dropInner() { if (!this.innerBuilt || this.ride) return; this.innerBuilt = false; for (const o of this.own) if (o.dispose) o.dispose(); this.own = []; this.inner.clear(); if (this.inner.parent) this.inner.parent.remove(this.inner); this.innerOf = -1; this.npcs = this.parts = null; }
  drawDest(txt) { const t = this.destT; if (!t || t._txt === txt) return; t._txt = txt; const c = t.image.getContext('2d'); c.fillStyle = '#1a1205'; c.fillRect(0, 0, 512, 96); c.fillStyle = '#ffd27a'; let fs = 40; c.font = `700 ${fs}px sans-serif`; while (c.measureText(txt).width > 490 && fs > 16) { fs -= 2; c.font = `700 ${fs}px sans-serif`; } c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 256, 50); t.needsUpdate = true; }
  poseNpcs(t) {
    const Pp = this.parts; if (!Pp) return; const Mx = this._m || (this._m = new THREE.Matrix4()), B = this._b || (this._b = new THREE.Matrix4()), Qq = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), Wd = new THREE.Matrix4().makeScale(1.16, 1, 1.1);
    this.npcs.forEach((p, i) => { const ps = poseFor(p.mode, t + p.ph, 0); Qq.setFromAxisAngle(up, p.h); V.set(p.x, 0.03 + ps.yOff, p.z); Sc.setScalar(p.scale); B.compose(V, Qq, Sc);
      Pp.torso.setMatrixAt(i, p.man ? Mx.multiplyMatrices(B, Wd) : B); Pp.head.setMatrixAt(i, B); Pp.hair.setMatrixAt(i, B);
      for (const [k, sx, a] of [[0, -0.1, ps.legL], [1, 0.1, ps.legR]]) { Mx.makeRotationX(a).setPosition(sx, 0.93, 0); Pp.legs.setMatrixAt(i * 2 + k, Mx.premultiply(B)); }
      const aw = p.man ? 0.305 : 0.27; for (const [k, sx, a] of [[0, -aw, ps.armL], [1, aw, ps.armR]]) { Mx.makeRotationX(a).setPosition(sx, 1.49, 0); Pp.arms.setMatrixAt(i * 2 + k, Mx.premultiply(B)); } });
    for (const k of Object.keys(Pp)) { Pp[k].instanceMatrix.needsUpdate = true; if (Pp[k].instanceColor) Pp[k].instanceColor.needsUpdate = true; }
  }
  // ------------------------------------------------------------ embarque
  nearStation() { const p = this.G.player; if (!p) return null; const v = p.vehicle; if (v && (v.spec.boat || v.spec.air || v.type === 'heli' || v.type === 'plane')) return null; let best = null, bd = 13; for (let i = 0; i < ST.length; i++) { const d = Math.hypot(p.x - ST[i].kx, p.z - ST[i].kz); if (d < bd) { bd = d; best = i; } } return best; }
  trainAtStation(i) { for (let k = 0; k < P.trains; k++) { const s = this.stateOf(k); if (s.at === i) return k; } return -1; }
  etaTo(i) { let best = 1e9; for (let k = 0; k < P.trains; k++) { for (let e = 0; e < CYCLE / P.trains + P.dwell + 2; e += 1) { const s = trainState(this.now() + e + k * CYCLE / P.trains); if (s.at === i) { if (e < best) best = e; break; } } } return Math.ceil(best); }
  button(a) {
    const G = this.G; if (a === 'view') { this.view = this.view === 'rosto' ? 'vista' : 'rosto'; G.ui && G.ui.toast(this.view === 'vista' ? '👀 Olhando a paisagem — arraste para olhar para os lados' : '🤳 Câmera de frente para o seu avatar', 1600); return; }
    if (a === 'go') { const i = this.nearStation(); if (i == null) return; this.boardNow(i); return; }
    this.act();
  }
  act() {
    const G = this.G, p = G.player; if (!p) return false;
    if (this.ride) { const st = this.stateOf(this.ride.k); if (st.at != null) { this.leave(st.at); return true; } G.ui && G.ui.toast(`${P.icon} Próxima: <b>${ST[st.next].name}</b> em ${Math.ceil(st.eta || 0)} s — o metrô para e você desce pelo botão`, 1800); return true; }
    const i = this.nearStation(); if (i == null) return false;
    if (p.vehicle && G.leaveCar) G.leaveCar(true);
    const k = this.trainAtStation(i); if (k >= 0) { this.board(i, k); return true; }
    this.wait = i; G.ui && G.ui.toast(`${P.icon} O metrô chega em ~${this.etaTo(i)} s · fique perto do elevador que você embarca sozinho(a)`, 2600); return true;
  }
  // "Embarcar já": entra no trem que vai chegar primeiro nesta estação (sem esperar)
  boardNow(i) { const G = this.G; if (G.player.vehicle && G.leaveCar) G.leaveCar(true); let bestK = 0, best = 1e9; for (let k = 0; k < P.trains; k++) for (let e = 0; e < CYCLE; e += 1) { if (trainState(this.now() + e + k * CYCLE / P.trains).at === i) { if (e < best) { best = e; bestK = k; } break; } } this.board(i, bestK, true); }
  board(i, k, early) {
    const G = this.G, p = G.player; if (!this.built) this.build(); this.wait = null; this.ride = { k, lx: (ST[i].side || 1) * 0.6, lz: 0, cy: Math.PI, from: i, idle: 0, set: null, ann: -1 }; this.boards++;
    this.attachInner(k); G.camYaw = this.trainPose().h + Math.PI; this.ride.set = G.camYaw;
    G.ui && G.ui.toast(`${P.icon} Bem-vindo(a) à <b>${P.line}</b>! A volta passa pela praia, o farol, a baía e o skyline. Ande pelo vagão, arraste para olhar e toque 👀 para ver a paisagem.`, 4200);
    if (G.audio && G.audio.chime) G.audio.chime('coin'); this.syncPlayer();
  }
  leave(i) { const G = this.G, st = ST[i]; this.ride = null; this.view = 'rosto'; if (G.hero) G.hero.g.visible = true; const a = Math.atan2(st.kx - pathAt(st.s).x, st.kz - pathAt(st.s).z); G.teleport ? G.teleport(st.kx + Math.sin(a) * 2.6, st.kz + Math.cos(a) * 2.6, a) : Object.assign(G.player, { x: st.kx, z: st.kz + 2.6 }); this.trips++; G.snapCam && G.snapCam(); G.ui && G.ui.toast(`${P.icon} <b>${st.name}</b> · ${st.tag}. Desceu pelo elevador — bom passeio!`, 2600); }
  attachInner(k) { this.buildInner(); if (this.innerOf !== k) { if (this.inner.parent) this.inner.parent.remove(this.inner); this.trains[k].g.add(this.inner); this.innerOf = k; } }
  syncPlayer() { const G = this.G, p = G.player, r = this.ride, pose = this.trainPose(); const [x, z] = this.toWorld(pose, r.lx, r.lz); p.x = x; p.z = z; p.y = FLOOR; p.vx = p.vz = p.vy = 0; this._exp = [x, z]; return pose; }
  // ------------------------------------------------------------ dentro do vagão
  drive(dt, mx, my) {
    const r = this.ride; if (!r) return false; const G = this.G, p = G.player, hero = G.hero;
    if (this._exp && Math.hypot(p.x - this._exp[0], p.z - this._exp[1]) > 4) { this.ride = null; if (hero) hero.g.visible = true; return false; } // teleportado (destravar, teste): sai da viagem
    if (p.vehicle) { this.ride = null; return false; }
    const pose = this.trainPose(); if (r.set != null) { r.cy += Math.atan2(Math.sin(G.camYaw - r.set), Math.cos(G.camYaw - r.set)); } G.camYaw = pose.h + r.cy; r.set = G.camYaw; // a câmera gira junto com o trem nas curvas
    let moving = false; const fx = Math.sin(r.cy), fz = Math.cos(r.cy); let dx = fx * my - fz * mx, dz = fz * my + fx * mx; const l = Math.hypot(dx, dz);
    if (l > 0.08) { dx /= l; dz /= l; const sp = 2.6 * Math.min(1, l); r.lx = Math.max(-W / 2 + 0.75, Math.min(W / 2 - 0.75, r.lx + dx * sp * dt)); r.lz = Math.max(-HL + 1.2, Math.min(HL - 1.2, r.lz + dz * sp * dt)); r.ph = Math.atan2(dx, dz); moving = true; r.idle = 0; } else r.idle += dt;
    // parado: o avatar vira de frente para a câmera (o rosto aparece); andando: olha para onde vai
    if (!moving) { const want = r.cy + Math.PI; if (r.idle > 0.6) r.ph = (r.ph ?? want) + Math.atan2(Math.sin(want - (r.ph ?? want)), Math.cos(want - (r.ph ?? want))) * Math.min(1, dt * 3); }
    this.syncPlayer(); p.h = pose.h + (r.ph ?? Math.PI);
    hero.g.visible = this.view !== 'vista'; hero.g.position.set(p.x, p.y, p.z); hero.g.rotation.y = p.h; hero.pose(moving ? 'walk' : 'idle', moving ? 0.5 : 0, dt);
    G.engine = null; G.skid = 0; return true;
  }
  cam(camera, dt) {
    const r = this.ride; if (!r) return false; const G = this.G, p = G.player, pose = this.trainPose(); const pitch = Math.max(-0.5, Math.min(0.5, G.camPitch || 0));
    if (this.view === 'vista') { const [x, z] = this.toWorld(pose, r.lx, r.lz); camera.position.set(x, FLOOR + 1.65, z); camera.lookAt(x + Math.sin(G.camYaw) * 10, FLOOR + 1.4 - pitch * 6, z + Math.cos(G.camYaw) * 10); return true; }
    // câmera atrás do olhar, a 2,6 m do avatar, dentro do vagão (teto alto deixa ver o ambiente todo)
    let ax = r.lx - Math.sin(r.cy) * 2.6, al = r.lz - Math.cos(r.cy) * 2.6; ax = Math.max(-W / 2 + 0.3, Math.min(W / 2 - 0.3, ax)); al = Math.max(-HL + 0.5, Math.min(HL - 0.5, al));
    const [x, z] = this.toWorld(pose, ax, al); camera.position.set(x, FLOOR + 2.15 + pitch, z); camera.lookAt(p.x, FLOOR + 1.45, p.z); return true;
  }
  // teste: faz um trem chegar na estação de espera (ou na próxima da viagem)
  debugArrive(next) { const i = next && this.ride ? this.stateOf(this.ride.k).next : this.wait; if (i == null) return; const k = next && this.ride ? this.ride.k : 0; for (let e = 0; e < CYCLE; e += 0.5) { if (trainState(this.now() + e + k * CYCLE / P.trains).at === i) { this.tOff += e + 1; break; } } }
  // ------------------------------------------------------------ quadro a quadro
  update(dt, t, camera) {
    const G = this.G, p = G.player; if (!p || !G.started) return; const cx = camera.position.x, cz = camera.position.z;
    if (!this.built) { if (Math.hypot(cx - 214, cz) < 1500) this.build(); else return; }
    let nearK = -1, nd = 1e9; for (const T of this.trains) { const st = this.stateOf(T.k), ps = this.poseOf(st); T.g.position.set(ps.x, FLOOR, ps.z); T.g.rotation.y = ps.h; T.st = st; const d = Math.hypot(cx - ps.x, cz - ps.z); if (d < nd) { nd = d; nearK = T.k; } }
    if (this.ride) this.attachInner(this.ride.k); else if (nd < 120) this.attachInner(nearK); else if (this.innerBuilt && nd > 200) this.dropInner();
    if (this.innerBuilt) { const T = this.trains[this.innerOf], st = T.st; if (nd < 70 || this.ride) this.poseNpcs(t); this.drawDest(st.at != null ? ST[st.at].name + ' · portas abertas' : '→ ' + ST[st.next].name); }
    // embarque automático de quem está esperando
    if (this.wait != null && !this.ride) { const i = this.nearStation(); if (i !== this.wait) this.wait = null; else { const k = this.trainAtStation(i); if (k >= 0) this.board(i, k); } }
    // anúncio da próxima estação
    if (this.ride) { const st = this.stateOf(this.ride.k); if (st.at == null && st.eta < 12 && this.ride.ann !== st.next) { this.ride.ann = st.next; G.ui && G.ui.toast(`🔔 Próxima estação: <b>${ST[st.next].name}</b> · ${ST[st.next].tag}`, 3200); if (G.audio && G.audio.chime) G.audio.chime('coin'); } }
    // cartão grande (estação ou dentro do trem)
    let html = null; const i = this.ride ? null : this.nearStation();
    if (this.ride) { const st = this.stateOf(this.ride.k); html = `<div class="pcT">${P.icon} ${st.at != null ? `<b>${ST[st.at].name}</b> · portas abertas` : `Próxima: <b>${ST[st.next].name}</b> · ${Math.ceil(st.eta)} s`}</div><div class="pcB"><button data-a="view">${this.view === 'vista' ? '🤳 Rosto' : '👀 Paisagem'}</button>${st.at != null ? `<button data-a="act" class="big">🚪 Descer aqui${G.touch ? '' : ' (E)'}</button>` : ''}</div>`; }
    else if (i != null) { const k = this.trainAtStation(i); html = `<div class="pcT">${P.icon} <b>${ST[i].name}</b> · ${ST[i].tag}</div><div class="pcS">${k >= 0 ? 'Metrô na plataforma!' : this.wait === i ? `Esperando o metrô… chega em ~${this.etaTo(i)} s` : `${P.line} · próximo em ~${this.etaTo(i)} s`}</div><div class="pcB"><button data-a="act" class="big">🚞 Entrar no metrô${G.touch ? '' : ' (E)'}</button>${k >= 0 ? '' : '<button data-a="go">⏩ Embarcar já</button>'}</div>`; }
    if (!!html === this.card.hidden) this.card.hidden = !html; if (html && this.card._h !== html) { this.card._h = html; this.card.innerHTML = html; }
  }
}
