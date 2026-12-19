// t483: Metrô Solara — monotrilho futurista branco (nariz aerodinâmico, corpo liso e curvo, janelas panorâmicas,
// faixas de LED) num viaduto ALTO sobre a baía (≈19 m de vão livre: barcos e jet skis passam por baixo), ligando a
// ilha da praia ao centro do outro lado. t494: agora dá a VOLTA pela cidade (4 estações, atravessa a baía duas vezes).
// Embarque pelo elevador da estação (E / botão), ande dentro do trem (2 carros articulados, corredor e lugares virados
// para as janelas), sente para ver a cidade passando e desça na outra estação. Interior e passageiros só existem
// perto do trem. Duas lanchas passam por baixo do viaduto.
import * as THREE from 'three';
import { addBox, HOOKS, surfaceY, WATER_Y, isRoad, BOXES, inTrackZone } from './world.js';
import { canvasTex } from './util.js';
import { partGeos, poseFor, bodyMat } from './people.js';

// ---- tema (o Neon Distrito troca só este bloco)
export const METRO = {
  yB: 21, // topo da viga (vão livre ~18 m sobre a água: barcos e jet skis passam por baixo)
  nameA: 'Estação Ilha', nameB: 'Estação Centro', line: 'Metrô Solara · Linha Branca', icon: '🚝',
  body: 0xf7f8fa, glass: 0x10202c, led: 0x7fe9ff, ledDoor: 0x7dffb0, ledWarn: 0xffb35c, beam: 0xf1f2f4, seat: 0x2ab3b8, accent: 0x2ab3b8,
  // t494: VOLTA FECHADA pela cidade (sentido do trem): sobe a orla oeste da ilha, atravessa a baía (o trecho antigo), desce pelo
  // Centro, volta pelo sul atravessando a baía de novo. [x, z, raio da curva]
  way: [[40, 215, 60], [-390, 215, 55], [-390, 620, 70], [40, 620, 70]],
  stations: [
    { id: 'A', name: 'Estação Ilha', tag: 'orla oeste da ilha', at: [40, 400], kiosk: [53, 400] },
    { id: 'B', name: 'Estação Centro', tag: 'travessia da baía', at: [-280, 215], kiosk: [-274, 228] },
    { id: 'C', name: 'Estação Centro Sul', tag: 'ruas do Centro', at: [-390, 420], kiosk: [-377, 420] },
    { id: 'D', name: 'Estação Baía Sul', tag: 'segunda travessia da baía', at: [-330, 620], kiosk: [-330, 633] },
  ],
  dwell: 14, vmax: 16, acc: 1.0, callT: 3,
  boats: [{ col: 0xffffff, acc: 0x1d5f8a, ph: 0 }, { col: 0xffe8c2, acc: 0xd8442b, ph: 0.5 }], boatC: [-130, 215], boatR: [62, 110],
};
const M = METRO, LEN = 44, HL = LEN / 2, NOSE = 4.6, W = 3.2, FLOOR = M.yB + 0.5, DOORS = [-14.5, 0, 14.5], TK = 1.27; // t490: vagão 27% mais alto // t489: trem de 44 m
M.kioskA = M.stations[0].kiosk; M.kioskB = M.stations[1].kiosk; // compatibilidade (testes antigos)
// ---- trilho: cantos arredondados, amostrado a cada ~2 m (mesma técnica da Linha Panorâmica, outro traçado e mais baixo)
function buildPath() {
  const Wp = M.way, n = Wp.length, F = [];
  for (let i = 0; i < n; i++) { const p0 = Wp[(i + n - 1) % n], p1 = Wp[i], p2 = Wp[(i + 1) % n]; let r = p1[2];
    const ax = p0[0] - p1[0], az = p0[1] - p1[1], bxv = p2[0] - p1[0], bz = p2[1] - p1[1], la = Math.hypot(ax, az), lb = Math.hypot(bxv, bz); const ua = [ax / la, az / la], ub = [bxv / lb, bz / lb];
    const ang = Math.acos(Math.max(-1, Math.min(1, ua[0] * ub[0] + ua[1] * ub[1]))); let t = r / Math.tan(ang / 2); t = Math.min(t, la * 0.45, lb * 0.45); r = t * Math.tan(ang / 2);
    const A = [p1[0] + ua[0] * t, p1[1] + ua[1] * t], B = [p1[0] + ub[0] * t, p1[1] + ub[1] * t]; const bi = [ua[0] + ub[0], ua[1] + ub[1]], lbi = Math.hypot(bi[0], bi[1]), d = r / Math.sin(ang / 2); const C = [p1[0] + bi[0] / lbi * d, p1[1] + bi[1] / lbi * d];
    const a0 = Math.atan2(A[1] - C[1], A[0] - C[0]), a1 = Math.atan2(B[1] - C[1], B[0] - C[0]); let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; F.push({ A, B, C, r, a0, da }); }
  const pts = []; F.forEach((f, i) => { const k = Math.max(2, Math.ceil(Math.abs(f.da) * f.r / 2)); for (let j = 0; j < k; j++) { const a = f.a0 + f.da * j / k; pts.push([f.C[0] + Math.cos(a) * f.r, f.C[1] + Math.sin(a) * f.r]); }
    const nB = F[(i + 1) % n].A, L = Math.hypot(nB[0] - f.B[0], nB[1] - f.B[1]), m = Math.max(1, Math.ceil(L / 2)); for (let j = 0; j < m; j++) pts.push([f.B[0] + (nB[0] - f.B[0]) * j / m, f.B[1] + (nB[1] - f.B[1]) * j / m]); });
  const S = [0]; for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; S.push(S[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  return { pts, S, len: S[pts.length] };
}
const PATH = buildPath();
export function pathAt(s) { const { pts, S, len } = PATH; s = ((s % len) + len) % len; let lo = 0, hi = pts.length; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; } const a = pts[lo], b = pts[(lo + 1) % pts.length], t = (s - S[lo]) / (S[lo + 1] - S[lo] || 1); return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, h: Math.atan2(b[0] - a[0], b[1] - a[1]) }; }
function nearestS(x, z) { let best = 0, bd = 1e18; for (let i = 0; i < PATH.pts.length; i++) { const p = PATH.pts[i], d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < bd) { bd = d; best = PATH.S[i]; } } return best; }
const sDist = (a, b) => { const d = (((a - b) % PATH.len) + PATH.len) % PATH.len; return Math.min(d, PATH.len - d); };
// pose do trem rígido de 44 m: centro e rumo pela corda entre os dois truques (±13 m) — nas curvas fica rente à viga
export function poseAt(s) { const a = pathAt(s - 13), b = pathAt(s + 13); return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, h: Math.atan2(b.x - a.x, b.z - a.z) }; }
// ---- horário: para em cada estação e acelera/freia entre elas. T_OFF adianta o relógio quando alguém chama o trem.
const ST = M.stations.map(s => ({ ...s, s: nearestS(s.at[0], s.at[1]) })).sort((a, b) => a.s - b.s);
const LEGD = ST.map((s, i) => { const n = ST[(i + 1) % ST.length]; return ((n.s - s.s) % PATH.len + PATH.len) % PATH.len || PATH.len; });
const TA = M.vmax / M.acc, DA = 0.5 * M.acc * TA * TA;
const legT = (d) => d <= 2 * DA ? 2 * Math.sqrt(d / M.acc) : 2 * TA + (d - 2 * DA) / M.vmax;
function legS(d, u) { if (d <= 2 * DA) { const th = Math.sqrt(d / M.acc); return u < th ? 0.5 * M.acc * u * u : d - 0.5 * M.acc * (2 * th - u) ** 2; } const TC = (d - 2 * DA) / M.vmax; if (u < TA) return 0.5 * M.acc * u * u; if (u < TA + TC) return DA + M.vmax * (u - TA); const w = Math.min(TA, u - TA - TC); return DA + M.vmax * TC + M.vmax * w - 0.5 * M.acc * w * w; }
const LEGS = ST.map((s, i) => ({ from: i, to: (i + 1) % ST.length, d: LEGD[i], T: legT(LEGD[i]) }));
const CYCLE = LEGS.reduce((a, l) => a + M.dwell + l.T, 0);
const NSETS = Math.max(3, Math.ceil(CYCLE / 170)), SPACE = CYCLE / NSETS; // t497: vários trens na linha, igualmente espaçados (≤ ~3 min)
let T_OFF = 0;
// estado do trem no tempo t: s no trilho, posição/rumo, velocidade, parado em qual estação (id 'A'..'D'), próxima e tempo
export function trainAt(t) {
  let c = (((t + T_OFF) % CYCLE) + CYCLE) % CYCLE; let o = null;
  for (const L of LEGS) { if (c < M.dwell) { o = { s: ST[L.from].s, v: 0, at: ST[L.from].id, ai: L.from, left: M.dwell - c, to: ST[L.to].id, ni: L.to }; break; } c -= M.dwell;
    if (c < L.T) { const a = legS(L.d, c), b = legS(L.d, c + 0.05); o = { s: ST[L.from].s + a, v: (b - a) / 0.05, at: null, ai: null, eta: L.T - c, to: ST[L.to].id, ni: L.to }; break; } c -= L.T; }
  if (!o) o = { s: ST[0].s, v: 0, at: ST[0].id, ai: 0, left: 0, to: ST[1].id, ni: 1 };
  const q = poseAt(o.s); o.x = q.x; o.z = q.z; o.h = q.h; return o;
}
export const METRO_TIMES = { CYCLE, NSETS, SPACE, LEN: PATH.len, STATIONS: ST.map(s => s.id) };
export const METRO_GEOM = { PATH, ST, FLOOR, W, LEN };
const stById = (id) => ST.find(s => s.id === id);
const SKIN = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac, 0x6b3e26], HAIR = [0x1a1110, 0x3b2314, 0x6a4e2a, 0xd8b26e, 0x111111], CLOTH = [0xf8f6f0, 0x23395b, 0x0e6b5c, 0xe9dcc0, 0x3a3f46, 0x8ecae6, 0xff7f6e, 0xf7a8c4, 0xffd166];

function merged(list) { const pos = [], nor = []; for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); g0.dispose(); if (g !== g0) g.dispose(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; }
const bx = (sx, sy, sz, x, y, z) => new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z);

export class Metro {
  constructor(G) {
    this.G = G; this.LEN = LEN; this.built = false; this.ride = null; this.wait = null; this.trips = 0; this.boards = 0; this.passUnder = 0; this.calls = 0;
    this.stations = ST; this.len = PATH.len; this.cycle = CYCLE;
    // colunas ao longo da volta (fora das ruas, dos prédios e das plataformas); em terra barram todo mundo, na água só os barcos
    this.cols = []; let s = 0; const nearSt = (s) => ST.some(t => sDist(s, t.s) < HL + NOSE + 8);
    const okAt = (x, z) => { if (inTrackZone(x, z, 6)) return false; try { if (this.G.serp && this.G.serp.locate) { const ls = this.G.serp.locate(x, z); if (ls && Math.abs(ls.lat) < 15.5) return false; } } catch (e) { } for (const [ox, oz] of [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]]) if (isRoad(x + ox, z + oz)) return false; for (const b of BOXES) { if (b.boatOnly || b.h < 1) continue; if (x > b.x0 - 2 && x < b.x1 + 2 && z > b.z0 - 2 && z < b.z1 + 2) return false; } return true; };
    while (s < PATH.len) { let got = null; if (!nearSt(s)) for (const o of [0, 3, -3, 6, -6, 9, -9, 12, -12]) { const q = pathAt(s + o); if (okAt(q.x, q.z)) { got = { x: q.x, z: q.z, h: q.h, s: s + o }; break; } }
      if (got) { got.gy = Math.max(WATER_Y - 3, surfaceY(got.x, got.z)); got.water = got.gy < -0.45; this.cols.push(got); s = got.s + 34; } else s += 5; }
    for (const c of this.cols) addBox(c.x - 0.9, c.z - 0.9, c.x + 0.9, c.z + 0.9, M.yB, c.water);
    for (const st of ST) { const c = pathAt(st.s); st.c = c; const nx = -Math.cos(c.h), nz = Math.sin(c.h); st.side = Math.sign((st.kiosk[0] - c.x) * nx + (st.kiosk[1] - c.z) * nz) || 1;
      for (const al of [-16, 16]) { const x = c.x + Math.sin(c.h) * al + nx * st.side * 3.4, z = c.z + Math.cos(c.h) * al + nz * st.side * 3.4, land = surfaceY(x, z) > -0.45; addBox(x - 0.5, z - 0.5, x + 0.5, z + 0.5, FLOOR, !land); }
      addBox(st.kiosk[0] - 1.4, st.kiosk[1] - 1.4, st.kiosk[0] + 1.4, st.kiosk[1] + 1.4, FLOOR); } // torre do elevador é sólida
    HOOKS.map.push((g, X, Z) => { g.save(); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); PATH.pts.forEach((p, i) => i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1]))); g.closePath(); g.stroke(); g.font = '15px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ffffff'; for (const st of ST) g.fillText(M.icon, X(st.kiosk[0]), Z(st.kiosk[1]) + 6); g.restore(); });
    try { G.ui && G.ui.refreshMap && G.ui.refreshMap(); } catch (e) { }
    const card = this.card = document.createElement('div'); card.id = 'metroCard'; card.style.zIndex = '10' /* t500: o cartão do metrô fica acima da barra de ícones (z 9), senão o botão do mapa cobria "Sentar" no desktop */; card.hidden = true; (document.getElementById('hud') || document.body).appendChild(card);
    card.addEventListener('pointerdown', e => e.stopPropagation()); card.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); this.act(); });
    this.camModes = ['dentro', 'fora', 'janela']; this.camMode = 0; // t492
    const cb = this.camBtn = document.createElement('button'); cb.id = 'trainCamBtn'; cb.type = 'button'; cb.hidden = true; cb.textContent = '🎥 1/3'; cb.title = 'Trocar câmera do trem (N)'; cb.setAttribute('aria-label', 'Trocar câmera do trem');
    Object.assign(cb.style, { position: 'fixed', right: 'calc(env(safe-area-inset-right,0px) + 12px)', top: '50%', transform: 'translateY(-50%)', zIndex: 8, padding: '10px 12px', borderRadius: '14px', border: '2px solid ' + '#' + M.led.toString(16).padStart(6, '0'), background: 'rgba(10,14,24,.62)', color: '#fff', font: '700 15px system-ui,sans-serif', pointerEvents: 'auto' });
    document.body.appendChild(cb); cb.addEventListener('pointerdown', e => e.stopPropagation()); cb.addEventListener('click', e => { e.stopPropagation(); if (this.ride) this.cycleCam(); }); this.mkExit();
    addEventListener('keydown', e => { if (e.code === 'KeyN' && this.ride && !this.G.paused) { this.cycleCam(); e.preventDefault(); } });
  }
  // local do trem (lx ao longo, lz de lado) → mundo
  toWorld(tr, lx, lz) { const sh = Math.sin(tr.h), ch = Math.cos(tr.h); return [tr.x + lx * sh - lz * ch, tr.z + lx * ch + lz * sh]; }
  // ---------------------------------------------------------------- montagem (viga da volta, colunas, estações, trem, lanchas)
  build() {
    if (this.built) return; this.built = true; const G = this.G, lo = (G.Q || {}).level === 'low', g = this.g = new THREE.Group(); G.scene.add(g);
    const white = lo ? new THREE.MeshStandardMaterial({ color: M.body, roughness: 0.25, metalness: 0.1 }) : new THREE.MeshPhysicalMaterial({ color: M.body, roughness: 0.22, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08 });
    const beamM = new THREE.MeshStandardMaterial({ color: M.beam, roughness: 0.4 }), ledM = new THREE.MeshBasicMaterial({ color: M.led, toneMapped: false }), glassM = new THREE.MeshStandardMaterial({ color: M.glass, roughness: 0.04, metalness: 0.6, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide });
    this.mats = { white, beamM, ledM, glassM }; const yb = M.yB;
    // viga do monotrilho em trechos de 8 m (uma malha só) + faixas de LED
    const beam = [], led = []; for (let s = 0; s < PATH.len; s += 8) { const a = pathAt(s), b = pathAt(Math.min(s + 8, PATH.len)), mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, h = Math.atan2(b.x - a.x, b.z - a.z), L = Math.hypot(b.x - a.x, b.z - a.z) + 0.3;
      beam.push(new THREE.BoxGeometry(0.95, 1.7, L).rotateY(h).translate(mx, yb - 0.85, mz)); for (const sd of [-1, 1]) led.push(new THREE.BoxGeometry(0.02, 0.06, L).translate(sd * 0.49, 0, 0).rotateY(h).translate(mx, yb - 0.25, mz)); }
    const cl = []; for (const c of this.cols) { const hh = yb - 1.7 - c.gy; cl.push(new THREE.CylinderGeometry(0.55, 0.9, hh, 12).translate(c.x, c.gy + hh / 2, c.z), new THREE.CylinderGeometry(0.75, 0.55, 1.2, 12).translate(c.x, yb - 2.3, c.z), new THREE.BoxGeometry(2.2, 0.5, 0.8).rotateY(c.h + Math.PI / 2).translate(c.x, yb - 1.9, c.z)); }
    const bm = new THREE.Mesh(merged(beam.concat(cl)), beamM); bm.castShadow = !lo; bm.receiveShadow = true; g.add(bm); g.add(new THREE.Mesh(merged(led), ledM));
    for (const st of ST) this.buildStation(st, lo);
    this.buildTrain(lo); this.buildBoats(lo);
  }
  // estação: plataforma do lado do quiosque, cobertura curva, vidro, LED, passarela até a torre do elevador, anel de embarque
  buildStation(st, lo) {
    const { white, glassM, ledM } = this.mats, g = this.g, c = st.c, sd = st.side, SL = LEN + 16; const grp = new THREE.Group(); grp.position.set(c.x, 0, c.z); grp.rotation.y = c.h - Math.PI / 2; g.add(grp);
    const list = [], gl = [], lg = []; list.push(bx(SL, 0.4, 3.2, 0, FLOOR - 0.2, sd * 3.35)); gl.push(bx(SL, 2.4, 0.04, 0, FLOOR + 1.2, sd * 4.95)); lg.push(bx(SL, 0.05, 0.05, 0, FLOOR + 0.02, sd * 1.78));
    list.push(new THREE.CylinderGeometry(5.6, 5.6, SL + 2, 28, 1, true, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.55, 1).translate(0, FLOOR + 4.2, 0)); lg.push(bx(SL + 2, 0.08, 0.08, 0, FLOOR + 4.2, 5.55), bx(SL + 2, 0.08, 0.08, 0, FLOOR + 4.2, -5.55));
    for (const al of [-16, 16]) { const wx = c.x + Math.sin(c.h) * al - Math.cos(c.h) * sd * 3.4, wz = c.z + Math.cos(c.h) * al + Math.sin(c.h) * sd * 3.4, gy = Math.max(WATER_Y - 3, surfaceY(wx, wz)); list.push(new THREE.CylinderGeometry(0.35, 0.5, FLOOR - gy, 10).translate(al, (FLOOR + gy) / 2, sd * 3.4)); }
    // passarela da beira da plataforma até a torre do elevador (no quiosque)
    const k = st.kiosk, dx = k[0] - c.x, dz = k[1] - c.z, sh = Math.sin(c.h), ch = Math.cos(c.h); const kl = [dx * sh + dz * ch, -dx * ch + dz * sh]; // quiosque no local da estação
    const e0 = [kl[0], sd * 4.95], wl = Math.hypot(kl[0] - e0[0], kl[1] - e0[1]); if (wl > 0.5) { const hh = Math.atan2(kl[0] - e0[0], kl[1] - e0[1]); list.push(new THREE.BoxGeometry(2.4, 0.25, wl).rotateY(hh).translate((kl[0] + e0[0]) / 2, FLOOR - 0.12, (kl[1] + e0[1]) / 2)); }
    const ky = surfaceY(k[0], k[1]); list.push(bx(2.8, 0.3, 2.8, kl[0], ky + 0.15, kl[1]), bx(2.8, 0.3, 2.8, kl[0], FLOOR + 3.3, kl[1])); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) list.push(bx(0.12, FLOOR + 3.3 - ky, 0.12, kl[0] + a * 1.35, (FLOOR + 3.3 + ky) / 2, kl[1] + b * 1.35));
    gl.push(bx(2.6, FLOOR + 3 - ky, 2.6, kl[0], (FLOOR + 3 + ky) / 2, kl[1]));
    const ms = new THREE.Mesh(merged(list), white); ms.castShadow = !lo; ms.receiveShadow = true; grp.add(ms); grp.add(new THREE.Mesh(merged(gl), glassM), new THREE.Mesh(merged(lg), ledM));
    // anel de embarque bem visível ao lado da torre (ficar dentro dele já chama o trem)
    const mm = new THREE.MeshBasicMaterial({ color: M.led, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const ring = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.7, 40).rotateX(-Math.PI / 2), mm);
    const rx = k[0] + (k[0] - c.x) / (Math.hypot(k[0] - c.x, k[1] - c.z) || 1) * 4, rz = k[1] + (k[1] - c.z) / (Math.hypot(k[0] - c.x, k[1] - c.z) || 1) * 4; st.ring = [rx, rz]; ring.position.set(rx, surfaceY(rx, rz) + 0.06, rz); g.add(ring); (this.marks || (this.marks = [])).push(ring);
    const be = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 14, 12, 1, true), new THREE.MeshBasicMaterial({ color: M.led, transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false })); be.position.set(rx, surfaceY(rx, rz) + 7, rz); g.add(be);
    const sign = canvasTex(512, 128, (cx, w, h) => { cx.fillStyle = '#0d1b24'; cx.fillRect(0, 0, w, h); cx.fillStyle = '#' + M.led.toString(16).padStart(6, '0'); cx.fillRect(0, h - 8, w, 8); cx.fillStyle = '#fff'; let fs = 44; cx.font = '800 ' + fs + 'px sans-serif'; while (cx.measureText(M.icon + ' ' + st.name).width > w - 20 && fs > 20) { fs -= 2; cx.font = '800 ' + fs + 'px sans-serif'; } cx.textAlign = 'center'; cx.fillText(M.icon + ' ' + st.name, w / 2, 56); cx.font = '500 24px sans-serif'; cx.fillStyle = '#e6f6ff'; cx.fillText(M.line, w / 2, 100); });
    const sm = new THREE.MeshBasicMaterial({ map: sign, toneMapped: false, side: THREE.DoubleSide }); const p1 = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.15), sm); p1.position.set(kl[0], ky + 3.1, kl[1] + 1.45); grp.add(p1); const p2 = p1.clone(); p2.position.z = kl[1] - 1.45; grp.add(p2);
    const big = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.25), sm); big.position.set(0, FLOOR + 3.6, sd * 5.0); grp.add(big);
  }
  buildTrain(lo) {
    const { white, ledM, glassM } = this.mats; const tg = this.train = new THREE.Group(); this.g.add(tg);
    const shell = [], dark = [], strip = [];
    // corpo: saia sobre a viga, faixa inferior, teto curvo, colunas finas entre janelas panorâmicas, piso
    shell.push(bx(LEN, 0.9, 1.9, 0, -0.55, 0)); // carenagem que abraça a viga
    for (const s of [-1, 1]) { shell.push(bx(LEN, 1.0, 0.12, 0, 0.5, s * (W / 2 - 0.06))); for (let x = -HL + 1; x <= HL - 1; x += 2.5) if (!DOORS.some(d => Math.abs(x - d) < 1.2)) shell.push(bx(0.12, 1.6, 0.1, x, 1.8, s * (W / 2 - 0.05))); for (const d of DOORS) for (const e of [-1, 1]) shell.push(bx(0.16, 2.2, 0.12, d + e * 0.95, 1.1, s * (W / 2 - 0.05))); }
    shell.push(new THREE.CylinderGeometry(W / 2, W / 2, LEN, 24, 1, true, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.42, 1).translate(0, 2.6, 0));
    shell.push(bx(LEN, 0.16, W - 0.1, 0, -0.08, 0), bx(LEN, 0.6, 0.1, 0, -0.35, W / 2 - 0.1), bx(LEN, 0.6, 0.1, 0, -0.35, -W / 2 + 0.1));
    for (const s of [-1, 1]) shell.push(bx(0.3, 2.6, W / 2 - 0.75, 0, 1.3, s * (0.75 + (W / 2 - 0.75) / 2))); shell.push(bx(0.3, 0.42, 1.5, 0, 2.39, 0)); // t499: anel da articulação com vão de porta (1,5 m)
    // narizes aerodinâmicos nas duas pontas (meia-elipsoide) + viseira escura
    for (const s of [1, -1]) { const n = new THREE.SphereGeometry(1, 28, 16, Math.PI / 2, Math.PI, 0, Math.PI).scale(NOSE, 1.62, W / 2); if (s < 0) n.rotateY(Math.PI); n.translate(s * HL, 1.25, 0); shell.push(n);
      const v = new THREE.SphereGeometry(1.01, 24, 10, Math.PI / 2, Math.PI, 0.45, 0.62).scale(NOSE, 1.62, W / 2 * 0.98); if (s < 0) v.rotateY(Math.PI); v.translate(s * HL, 1.25, 0); dark.push(v);
      strip.push(bx(0.05, 0.05, W * 0.7, s * (HL + NOSE * 0.86), 0.62, 0)); }
    // faixas de LED: linha de cintura, beira do teto e contorno das portas
    for (const s of [-1, 1]) { strip.push(bx(LEN, 0.05, 0.02, 0, 0.98, s * (W / 2 + 0.005)), bx(LEN, 0.04, 0.02, 0, 2.62, s * (W / 2 - 0.02))); }
    const body = new THREE.Mesh(merged(shell).scale(1, TK, 1), white); body.castShadow = true; tg.add(body);
    const visor = new THREE.Mesh(merged(dark).scale(1, TK, 1), new THREE.MeshStandardMaterial({ color: 0x0b1620, roughness: 0.05, metalness: 0.8 })); tg.add(visor);
    tg.add(new THREE.Mesh(merged(strip).scale(1, TK, 1), ledM));
    // janelas panorâmicas (vidro dos dois lados, de ponta a ponta)
    const gw = []; for (const s of [-1, 1]) gw.push(bx(LEN, 1.6, 0.03, 0, 1.8, s * (W / 2 - 0.02))); const glass = new THREE.Mesh(merged(gw).scale(1, TK, 1), glassM); tg.add(glass);
    // portas: faixa de LED verde (aberta) / âmbar (fechando)
    const dl = []; for (const d of DOORS) for (const s of [-1, 1]) dl.push(bx(1.8, 0.05, 0.03, d, 2.25, s * (W / 2 + 0.02))); this.doorM = new THREE.MeshBasicMaterial({ color: M.ledDoor, toneMapped: false }); tg.add(new THREE.Mesh(merged(dl).scale(1, TK, 1), this.doorM));
    // t499: porta automática de vidro com contorno neon no meio do trem (abre sozinha quando a personagem chega perto; nunca bloqueia)
    { const dg = this.midDoor = new THREE.Group(); dg.scale.y = TK; tg.add(dg); const gm = new THREE.MeshStandardMaterial({ color: 0x9fe8ff, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide, emissive: 0x0a3040 });
      const nc = new THREE.MeshBasicMaterial({ color: M.doorNeon || 0x29f0ff, toneMapped: false }), nm = new THREE.MeshBasicMaterial({ color: M.doorNeon2 || 0xff3fa8, toneMapped: false });
      dg.add(new THREE.Mesh(merged([bx(0.06, 2.2, 0.05, 0, 1.1, 0.77), bx(0.06, 2.2, 0.05, 0, 1.1, -0.77), bx(0.06, 0.05, 1.6, 0, 2.2, 0), bx(0.06, 0.04, 1.6, 0, 0.02, 0)]), nc));
      this.leaves = [-1, 1].map(s => { const lg = new THREE.Group(); lg.add(new THREE.Mesh(bx(0.03, 2.14, 0.74, 0, 1.08, 0), gm), new THREE.Mesh(merged([bx(0.05, 2.14, 0.03, 0, 1.08, -s * 0.36), bx(0.05, 0.03, 0.74, 0, 2.14, 0), bx(0.05, 0.03, 0.74, 0, 0.03, 0)]), nm)); lg.position.z = s * 0.375; lg.userData.s = s; dg.add(lg); return lg; }); this.midOpen = 0; }
    this.inner = new THREE.Group(); tg.add(this.inner); this.innerBuilt = false;
    // farol / lanterna
    this.headM = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }); this.tailM = new THREE.MeshBasicMaterial({ color: 0xff3344, toneMapped: false });
    for (const s of [1, -1]) { const hm = new THREE.Mesh(bx(0.06, 0.08, 1.4, 0, 0, 0), s > 0 ? this.headM : this.tailM); hm.position.set(s * (HL + NOSE * 0.93), 0.9, 0); hm.userData.s = s; tg.add(hm); (this.lamps || (this.lamps = [])).push(hm); }
  }
  // interior: piso claro, teto com LED, assentos virados para as janelas, barras, passageiros (instanciados)
  buildInner() {
    if (this.innerBuilt) return; this.innerBuilt = true; const inner = this.inner, own = this.own = [];
    const floorT = canvasTex(64, 256, (c, w, h) => { c.fillStyle = '#d9dde1'; c.fillRect(0, 0, w, h); c.fillStyle = '#7fe9ff'; c.fillRect(0, 0, 3, h); c.fillRect(w - 3, 0, 3, h); c.fillStyle = 'rgba(0,0,0,.05)'; for (let i = 0; i < 300; i++) c.fillRect(Math.random() * w, Math.random() * h, 1, 1); }); floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(1, 8);
    const fm = new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.6 }); const fl = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.25, LEN).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(0, 0.01, 0), fm); inner.add(fl); own.push(fm, floorT, fl.geometry);
    const ceil = new THREE.Mesh(bx(LEN, 0.04, W - 0.3, 0, 2.58 * TK, 0), new THREE.MeshStandardMaterial({ color: 0xf2f4f6, roughness: 0.7, side: THREE.DoubleSide })); inner.add(ceil); own.push(ceil.geometry, ceil.material);
    const ledL = new THREE.Mesh(merged([bx(LEN - 1, 0.03, 0.12, 0, 2.55 * TK, 0.55), bx(LEN - 1, 0.03, 0.12, 0, 2.55 * TK, -0.55)]), new THREE.MeshBasicMaterial({ color: 0xeafcff, toneMapped: false })); inner.add(ledL); own.push(ledL.geometry, ledL.material);
    // assentos: fileiras dos dois lados, virados para o vidro (para ver a cidade)
    const seats = this.seats = []; for (let x = -HL + 1.6; x <= HL - 1.6; x += 0.85) { if (DOORS.some(d => Math.abs(x - d) < 1.5)) continue; for (const s of [-1, 1]) seats.push({ x, z: s * 1.02, h: s > 0 ? 0 : Math.PI, s }); }
    const shellG = merged([bx(0.5, 0.08, 0.48, 0, 0.44, 0), bx(0.5, 0.62, 0.07, 0, 0.75, -0.26), new THREE.CylinderGeometry(0.05, 0.08, 0.42, 8).translate(0, 0.21, -0.05)]); const cushG = merged([bx(0.44, 0.06, 0.42, 0, 0.51, 0.01), bx(0.44, 0.5, 0.05, 0, 0.78, -0.21)]); own.push(shellG, cushG);
    const cushM = new THREE.MeshStandardMaterial({ color: M.seat, roughness: 0.75 }); own.push(cushM);
    const mk = (geo, mat, n) => { const im = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); im.count = n; im.receiveShadow = true; inner.add(im); own.push(im); return im; };
    const A = mk(shellG, this.mats.white, seats.length), B = mk(cushG, cushM, seats.length); const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
    seats.forEach((st, i) => { q.setFromAxisAngle(up, st.h); mtx.compose(P.set(st.x, 0, st.z - st.s * 0.1), q, S); A.setMatrixAt(i, mtx); B.setMatrixAt(i, mtx); });
    // balcão de apoio sob a janela (na frente dos assentos) e barras verticais no corredor
    const bar = merged([bx(LEN - 2, 0.04, 0.22, 0, 0.98, 1.42), bx(LEN - 2, 0.04, 0.22, 0, 0.98, -1.42)]); const barM = new THREE.MeshStandardMaterial({ color: 0xc9ced4, roughness: 0.3, metalness: 0.8 }); const bm = new THREE.Mesh(bar, barM); inner.add(bm); own.push(bar, barM);
    const poles = []; for (let x = -HL + 3; x < HL - 2; x += 3.2) poles.push(new THREE.CylinderGeometry(0.025, 0.025, 2.56 * TK, 8).translate(x, 1.28 * TK, 0)); const pm = new THREE.Mesh(merged(poles), barM); inner.add(pm); own.push(pm.geometry);
    // painel de destino nas pontas
    this.destT = canvasTex(512, 96, () => {}); this.drawDest('—'); const dm = new THREE.MeshBasicMaterial({ map: this.destT, toneMapped: false }); own.push(this.destT, dm); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.34), dm); p.position.set(s * (HL - 0.6), 2.3 * TK, 0); p.rotation.y = -s * Math.PI / 2; inner.add(p); own.push(p.geometry); }
    // passageiros: sentados olhando a vista e alguns em pé perto das portas
    const R = (k) => { const x = Math.sin(k * 12.9898) * 43758.5453; return x - Math.floor(x); };
    const npcs = this.npcs = []; seats.forEach((st, i) => { if (R(i + 3) < 0.36) { npcs.push({ x: st.x, z: st.z, h: st.h, mode: 'sit', ph: R(i) * 6, man: R(i + 7) < 0.5 }); st.taken = true; } });
    for (const d of DOORS) if (R(d + 50) < 0.8) npcs.push({ x: d + 0.4, z: 0.9, h: -Math.PI / 2, mode: R(d) < 0.5 ? 'phone' : 'chat', ph: R(d + 9) * 6, man: R(d + 4) < 0.5 });
    const GG = partGeos(), mat = bodyMat(0.78); own.push(mat); const n = npcs.length; const Pp = this.parts = { torso: mk(GG.torso, mat, n), head: mk(GG.head, mat, n), hair: mk(GG.hair, mat, n), legs: mk(GG.leg, mat, n * 2), arms: mk(GG.arm, mat, n * 2) };
    const col = new THREE.Color(); npcs.forEach((p, i) => { Pp.torso.setColorAt(i, col.set(CLOTH[Math.floor(R(i + 60) * CLOTH.length)])); Pp.head.setColorAt(i, col.set(SKIN[Math.floor(R(i + 50) * SKIN.length)])); Pp.hair.setColorAt(i, col.set(HAIR[Math.floor(R(i + 80) * HAIR.length)])); const pants = CLOTH[Math.floor(R(i + 70) * CLOTH.length)]; for (const k of [0, 1]) { Pp.legs.setColorAt(i * 2 + k, col.set(pants)); Pp.arms.setColorAt(i * 2 + k, col.set(SKIN[Math.floor(R(i + 50) * SKIN.length)])); } p.scale = (p.man ? 1 : 0.94) + R(i + 90) * 0.08; });
    this.poseNpcs(0);
  }
  dropInner() { if (!this.innerBuilt || this.ride) return; this.innerBuilt = false; for (const o of this.own) if (o.dispose) o.dispose(); this.own = []; this.inner.clear(); this.npcs = null; this.parts = null; this.seats = null; }
  drawDest(txt) { const t = this.destT; if (!t || t._txt === txt) return; t._txt = txt; const c = t.image.getContext('2d'); c.fillStyle = '#05121a'; c.fillRect(0, 0, 512, 96); c.fillStyle = '#7fe9ff'; c.font = '700 40px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 256, 50); t.needsUpdate = true; }
  poseNpcs(t) {
    const P = this.parts; if (!P) return; const Mx = this._m || (this._m = new THREE.Matrix4()), B = this._b || (this._b = new THREE.Matrix4()), Qq = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), Wd = new THREE.Matrix4().makeScale(1.16, 1, 1.1);
    this.npcs.forEach((p, i) => { const ps = poseFor(p.mode, t + p.ph, 1); Qq.setFromAxisAngle(up, p.h); V.set(p.x, 0.03 + ps.yOff + (p.mode === 'sit' ? 0.02 : 0), p.z); Sc.setScalar(p.scale); B.compose(V, Qq, Sc);
      P.torso.setMatrixAt(i, p.man ? Mx.multiplyMatrices(B, Wd) : B); P.head.setMatrixAt(i, B); P.hair.setMatrixAt(i, B);
      for (const [k, sx, a] of [[0, -0.1, ps.legL], [1, 0.1, ps.legR]]) { Mx.makeRotationX(a).setPosition(sx, 0.93, 0); P.legs.setMatrixAt(i * 2 + k, Mx.premultiply(B)); }
      const aw = p.man ? 0.305 : 0.27; for (const [k, sx, a] of [[0, -aw, ps.armL], [1, aw, ps.armR]]) { Mx.makeRotationX(a).setPosition(sx, 1.49, 0); P.arms.setMatrixAt(i * 2 + k, Mx.premultiply(B)); } });
    for (const k of Object.keys(P)) { P[k].instanceMatrix.needsUpdate = true; if (P[k].instanceColor) P[k].instanceColor.needsUpdate = true; }
  }
  buildBoats(lo) {
    this.boats = M.boats.map((b) => { const g = new THREE.Group(); const hull = new THREE.Mesh(merged([bx(6.4, 0.9, 2.2, 0, 0.2, 0), new THREE.ConeGeometry(1.1, 2.0, 4).rotateZ(-Math.PI / 2).rotateX(Math.PI / 4).scale(1, 0.45, 1).translate(4.2, 0.35, 0)]), new THREE.MeshStandardMaterial({ color: b.col, roughness: 0.35 }));
      const cab = new THREE.Mesh(merged([bx(2.4, 0.9, 1.7, -0.4, 1.1, 0)]), new THREE.MeshStandardMaterial({ color: b.acc, roughness: 0.4 })); const wake = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.2).rotateX(-Math.PI / 2).translate(-7.5, 0.02, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }));
      g.add(hull, cab, wake); this.g.add(g); return { ...b, g }; });
  }
  boatPos(b, t) { const a = (t / 70 + b.ph) * Math.PI * 2; const [cx, cz] = M.boatC, [rx, rz] = M.boatR; return { x: cx + Math.cos(a) * rx, z: cz + Math.sin(a) * rz, h: Math.atan2(-Math.sin(a) * rx, Math.cos(a) * rz) }; }
  // ---------------------------------------------------------------- embarque / viagem
  // ---------------------------------------------------------------- embarque / viagem
  nearKiosk() { const p = this.G.player; if (!p || p.vehicle) return null; let best = null, bd = 8; for (const st of ST) { const d = Math.min(Math.hypot(p.x - st.kiosk[0], p.z - st.kiosk[1]), st.ring ? Math.hypot(p.x - st.ring[0], p.z - st.ring[1]) + 1 : 1e9); if (d < bd) { bd = d; best = st.id; } } return best; } // área de embarque grande: torre ou anel
  // chama o trem: se ele ainda vai demorar, o relógio da linha é adiantado para ele encostar em ~3 s (ninguém está a bordo)
  call(id) { if (this.ride) return 0; const tr = trainAt(this.G.t); if (tr.at === id && tr.left > 2) return 0; let e = 0, bk = 0; found: for (; e < SPACE + M.dwell + 1; e += 0.5) for (let k = 0; k < NSETS; k++) if (trainAt(this.G.t + e + k * SPACE).at === id) { bk = k; break found; } // t497: o trem mais perto vem (troca de papel com o principal)
    if (bk) T_OFF += bk * SPACE; if (e > M.callT) T_OFF += e - M.callT; this.calls++; this.lastCall = { id, eta: Math.min(e, M.callT), k: bk }; return Math.min(e, M.callT); }
  board(at) { const G = this.G; if (!this.built) this.build(); this.buildInner(); const tr = trainAt(G.t); const d = DOORS[1]; this.ride = { lx: d, lz: 0, sit: null, from: at, h0: tr.h }; this.wait = null; this.boards++; G.camYaw = tr.h; /* olhando ao longo do vagão: câmera atrás da personagem, longe do rosto */ this.ride.h0 = tr.h; if (G.ui) G.ui.toast(M.icon + ' Bem-vindo(a) ao ' + M.line + '! A linha dá a volta na cidade. Ande pelo trem, sente perto da janela e desça em qualquer estação.', 3400); if (G.audio && G.audio.chime) G.audio.chime('coin'); this.syncPlayer(0); }
  // t500: sair a qualquer hora — na estação (ou a ≤ 15 s dela) desce nela; senão, na estação mais perto (com transição)
  exitTarget() { const G = this.G, tr = trainAt(G.t); if (tr.at) return { id: tr.at, adv: 0, now: true }; if (tr.eta != null && tr.eta <= 15) return { id: tr.to, adv: Math.max(0, tr.eta - 0.3), now: false };
    let bd = 1e9, bi = 0; ST.forEach((s, i) => { const d = Math.hypot(tr.x - s.kiosk[0], tr.z - s.kiosk[1]); if (d < bd) { bd = d; bi = i; } }); const id = ST[bi].id; let adv = 0, g = 0; while (trainAt(G.t + adv).at !== id && g++ < 4000) adv += 0.5; return { id, adv, now: false }; }
  exitRide() { const r = this.ride; if (!r || this._exiting) return false; const G = this.G; if (r.sit != null) { const s = this.seats && this.seats[r.sit]; if (s) s.taken = false; r.sit = null; } const tg = this.exitTarget(); this.exits = (this.exits || 0) + 1; this.lastExit = tg;
    const go = () => { this._exiting = false; if (!this.ride) return; if (!tg.now) T_OFF += tg.adv; this.leave(); G.snapCam && G.snapCam(); this.lastExitPos = [G.player.x, G.player.z]; };
    if (tg.now) go(); else { this._exiting = true; this.fade(go); } return true; }
  leave() { const G = this.G, tr = trainAt(G.t); const st = stById(tr.at) || ST[0]; this.ride = null; if (G.hero) G.hero.g.rotation.x = 0; const k = st.ring || st.kiosk; G.teleport ? G.teleport(k[0], k[1], Math.PI) : Object.assign(G.player, { x: k[0], z: k[1] }); this.trips++; if (G.ui) G.ui.toast(M.icon + ' ' + st.name + ' · desceu pelo elevador. Boa visita!', 2400); }
  syncPlayer(dt) { const G = this.G, p = G.player, r = this.ride, tr = trainAt(G.t); const [x, z] = this.toWorld(tr, r.lx, r.lz); p.x = x; p.z = z; p.y = FLOOR; p.vx = p.vz = p.vy = 0; this._exp = [p.x, p.z]; }
  nearSeat(r) { if (!this.seats || !r || r.sit != null) return -1; let best = -1, bd = 1.1; this.seats.forEach((s, i) => { if (s.taken) return; const d = Math.hypot(s.x - r.lx, s.z - r.lz); if (d < bd) { bd = d; best = i; } }); return best; } // t499
  doorAt(lx) { return DOORS.find(d => Math.abs(lx - d) < 1.0); }
  drive(dt, mx, my) {
    const r = this.ride; if (!r) return false; const G = this.G, p = G.player, hero = G.hero;
    if (this._exp && Math.hypot(p.x - this._exp[0], p.z - this._exp[1]) > 3) { this.ride = null; return false; } // alguém teleportou o jogador (destravar, teste): sai da viagem
    if (p.vehicle) { this.ride = null; return false; }
    const tr = trainAt(G.t); { let dh = tr.h - r.h0; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI; G.camYaw += dh; r.h0 = tr.h; } // a câmera gira junto com o trem nas curvas
    let moving = false; const sh = Math.sin(tr.h), ch = Math.cos(tr.h);
    if (r.sit != null && (Math.abs(mx) > 0.3 || Math.abs(my) > 0.3)) { const s = this.seats && this.seats[r.sit]; if (s) { s.taken = false; r.lz = s.s * 0.45; } r.sit = null; }
    if (r.sit == null) { const fx = Math.sin(G.camYaw), fz = Math.cos(G.camYaw); let wx = fx * my - fz * mx, wz = fz * my + fx * mx; const l = Math.hypot(wx, wz);
      if (l > 0.08) { wx /= l; wz /= l; const dx = wx * sh + wz * ch, dz = -wx * ch + wz * sh; const sp = 3.4 * Math.min(1, l); let nx = r.lx + dx * sp * dt, nz = r.lz + dz * sp * dt; nx = Math.max(-HL + 1.2, Math.min(HL - 1.2, nx)); const lim = this.doorAt(nx) != null ? 1.3 : 0.55; nz = Math.max(-lim, Math.min(lim, nz)); r.lx = nx; r.lz = nz; p.h = Math.atan2(wx, wz); moving = true; } }
    this.syncPlayer(dt);
    if (r.sit != null) { const s = this.seats[r.sit]; const [x, z] = this.toWorld(tr, s.x, s.z); p.x = x; p.z = z; p.h = tr.h - Math.PI / 2 + s.h; this._exp = [p.x, p.z]; }
    hero.g.position.set(p.x, p.y + (r.sit != null ? 0.02 : 0), p.z); hero.g.rotation.y = p.h; hero.pose(r.sit != null ? 'drive' : moving ? 'walk' : 'idle', moving ? 0.55 : 0, dt);
    G.engine = null; G.skid = 0; return true;
  }
  // t492: 3 câmeras no trem — ① dentro do vagão (segue a personagem andando), ② fora em 3ª pessoa (o trem inteiro passando
  // pela paisagem, arraste para girar em volta), ③ janela (vista da janela para a cidade, arraste para olhar em volta).

  // t500: transição curta (escurece e clareia) ao sair do metrô
  fade(fn) { let f = this._fade; if (!f) { f = this._fade = document.createElement('div'); f.id = 'sairFade'; f.setAttribute('aria-hidden', 'true'); Object.assign(f.style, { position: 'fixed', inset: '0', background: '#000', opacity: '0', pointerEvents: 'none', zIndex: 40, transition: 'opacity .22s ease' }); document.body.appendChild(f); } f.style.opacity = '1'; setTimeout(() => { try { fn(); } catch (e) { } setTimeout(() => { f.style.opacity = '0'; }, 140); }, 240); }
  mkExit() { const b = this.exitBtn = document.createElement('button'); b.id = 'metroExitBtn'; b.type = 'button'; b.hidden = true; b.textContent = '🚪 Sair'; b.title = 'Sair do metrô a qualquer hora (Q)'; b.setAttribute('aria-label', 'Sair do metrô');
    Object.assign(b.style, { position: 'fixed', right: 'calc(env(safe-area-inset-right,0px) + 12px)', top: 'calc(50% + 52px)', transform: 'translateY(-50%)', zIndex: 8, padding: '10px 12px', borderRadius: '14px', border: '2px solid ' + '#' + M.led.toString(16).padStart(6, '0') + '', background: 'rgba(10,14,24,.62)', color: '#fff', font: '700 15px system-ui,sans-serif', pointerEvents: 'auto' });
    document.body.appendChild(b); b.addEventListener('pointerdown', e => e.stopPropagation()); b.addEventListener('click', e => { e.stopPropagation(); this.exitRide(); });
    addEventListener('keydown', e => { if (e.code === 'KeyQ' && this.ride && !this.G.paused && !e.repeat) { this.exitRide(); e.preventDefault(); } }); }
  cycleCam() { this.camMode = ((this.camMode || 0) + 1) % this.camModes.length; const G = this.G; this._camBlend = 0; const tr = trainAt(G.t); if (this.camMode === 1) G.camYaw = tr.h + Math.PI * 0.62; if (this.camMode === 2) G.camYaw = tr.h + (this.ride && this.ride.lz < 0 ? -Math.PI / 2 : Math.PI / 2) * -1; if (G.ui) G.ui.toast(['🧍 Câmera 1 · dentro do vagão', '🚝 Câmera 2 · o trem por fora (arraste para girar)', '🪟 Câmera 3 · janela (arraste para olhar em volta)'][this.camMode], 1600); this.camBtn && (this.camBtn.textContent = '🎥 ' + (this.camMode + 1) + '/3'); return this.camMode; }
  camTarget(r, tr, yaw, p) {
    const m = this.camMode || 0, sh = Math.sin(tr.h), ch = Math.cos(tr.h); const L2W = (lx, lz) => this.toWorld(tr, lx, lz);
    if (m === 1) { const D = 58, hgt = 17; return { pos: [tr.x - Math.sin(yaw) * D, FLOOR + hgt, tr.z - Math.cos(yaw) * D], look: [tr.x, FLOOR + 2, tr.z] }; }
    // direção do olhar em coordenadas do trem
    const ly = Math.sin(yaw) * sh + Math.cos(yaw) * ch, lzd = -Math.sin(yaw) * ch + Math.cos(yaw) * sh;
    if (m === 2) { const lx = r.sit != null ? this.seats[r.sit].x : r.lx; const side = lzd >= 0 ? 1 : -1; const ez = side * (W / 2 - 0.45); const [x, z] = L2W(lx, ez); return { pos: [x, FLOOR + 1.75 * TK, z], look: [x + Math.sin(yaw) * 20, FLOOR + 1.2, z + Math.cos(yaw) * 20] }; }
    const lx = r.sit != null ? this.seats[r.sit].x : r.lx, lz = r.sit != null ? this.seats[r.sit].z * 0.2 : r.lz;
    let cx = lx - ly * 3.7, cz = lz - lzd * 3.7; cx = Math.max(-HL + 0.8, Math.min(HL - 0.8, cx)); cz = Math.max(-(W / 2 - 0.3), Math.min(W / 2 - 0.3, cz)); // sem sair pelas paredes
    const [x, z] = L2W(cx, cz); return { pos: [x, FLOOR + 2.95, z], look: [p.x, FLOOR + 1.0, p.z], lc: [cx, cz] };
  }
  cam(camera, dt) {
    const r = this.ride; if (!r) return false; const G = this.G, p = G.player, tr = trainAt(G.t);
    const T = this.camTarget(r, tr, G.camYaw, p); const c = this._cp || (this._cp = { pos: T.pos.slice(), look: T.look.slice(), x: null, z: null });
    if (c.x != null) { const dx = tr.x - c.x, dz = tr.z - c.z; c.pos[0] += dx; c.look[0] += dx; c.pos[2] += dz; c.look[2] += dz; } c.x = tr.x; c.z = tr.z; // o trem anda junto
    this._camBlend = Math.min(1, (this._camBlend == null ? 1 : this._camBlend) + dt * 2.2); const k = this._camBlend >= 1 ? 1 : Math.min(1, dt * 7);
    for (let i = 0; i < 3; i++) { c.pos[i] += (T.pos[i] - c.pos[i]) * k; c.look[i] += (T.look[i] - c.look[i]) * k; }
    if ((this.camMode || 0) !== 1) { c.pos[1] = Math.max(FLOOR + 0.6, Math.min(FLOOR + 2.55 * TK, c.pos[1])); if (k >= 1 && T.lc) { c.pos[0] = T.pos[0]; c.pos[2] = T.pos[2]; } } // dentro do vagão: nunca atravessa vidro/teto
    camera.position.set(c.pos[0], c.pos[1], c.pos[2]); camera.lookAt(c.look[0], c.look[1], c.look[2]); return true;
  }
  act() {
    const G = this.G, p = G.player; if (!p) return false; const r = this.ride;
    if (r) { const tr = trainAt(G.t); const nx = stById(tr.to);
      if (r.sit != null) { const s = this.seats[r.sit]; s.taken = false; r.lz = s.s * 0.45; r.lx = s.x; r.sit = null; return true; }
      if (this.doorAt(r.lx) != null && Math.abs(r.lz) > 0.5) { if (tr.at) { this.leave(); return true; } G.ui && G.ui.toast(M.icon + ' Espere o metrô parar na ' + nx.name + ' (' + Math.ceil(tr.eta || 0) + ' s)', 1600); return true; }
      { const best = this.nearSeat(r); if (best >= 0) { r.sit = best; this.seats[best].taken = true; G.ui && G.ui.toast('🪟 Sentado(a) de frente para a janela — aproveite a vista!', 1600); return true; } }
      if (tr.at) { this.leave(); return true; } G.ui && G.ui.toast(M.icon + ' Próxima: ' + nx.name + ' em ' + Math.ceil(tr.eta || 0) + ' s · vá até uma porta para descer', 1600); return true; }
    const k = this.nearKiosk(); if (!k) return false; const tr = trainAt(G.t);
    if (tr.at === k) { this.board(k); return true; }
    this.wait = k; const eta = Math.ceil(this.call(k)); G.ui && G.ui.toast(M.icon + ' O metrô chega em ~' + Math.max(1, eta) + ' s · fique aqui perto do elevador que você embarca sozinho(a)', 2600); return true;
  }
  // ---------------------------------------------------------------- quadro a quadro
  update(dt, t, camera) {
    const G = this.G, p = G.player; if (!p) return; const cx = camera.position.x, cz = camera.position.z;
    if (!this.built) { if (G.started && cx > -900 && cx < 500 && cz > -300 && cz < 1100) this.build(); else return; }
    this.g.visible = cx > -1500 && cx < 1100 && cz > -900 && cz < 1700; const tr = trainAt(G.t);
    this.train.position.set(tr.x, FLOOR, tr.z); this.train.rotation.y = tr.h - Math.PI / 2;
    if (!this.ghosts) { // t498: trens de fundo = 1 InstancedMesh por peça exterior do trem (geometria/material compartilhados; sem interior, sem sombra)
      this.ghosts = []; for (const m of this.train.children) { if (!m.isMesh || m.material === this.doorM) continue; m.updateMatrix(); const im = new THREE.InstancedMesh(m.geometry, m.material, NSETS - 1); im.count = 0; im.frustumCulled = false; im.castShadow = false; im.userData.local = m.matrix.clone(); this.g.add(im); this.ghosts.push(im); } this._gm = new THREE.Matrix4(); this._gq = new THREE.Quaternion(); this._gv = new THREE.Vector3(); this._gs = new THREE.Vector3(1, 1, 1); this._ge = new THREE.Euler(); }
    { let n = 0; for (let k = 1; k < NSETS; k++) { const q = trainAt(G.t + k * SPACE); if (Math.hypot(cx - q.x, cz - q.z) > 650) continue; this._ge.set(0, q.h - Math.PI / 2, 0); this._gq.setFromEuler(this._ge); this._gv.set(q.x, FLOOR, q.z); this._gm.compose(this._gv, this._gq, this._gs); for (const im of this.ghosts) { if (!im._tmp) im._tmp = new THREE.Matrix4(); im.setMatrixAt(n, im._tmp.multiplyMatrices(this._gm, im.userData.local)); } n++; }
      for (const im of this.ghosts) { im.count = n; im.instanceMatrix.needsUpdate = true; } }
    const dT = Math.hypot(cx - tr.x, cz - tr.z); const near = this.ride || dT < 140; if (near) this.buildInner(); else if (this.innerBuilt && dT > 220) this.dropInner();
    const at = stById(tr.at), nx = stById(tr.to);
    if (this.innerBuilt) { this.inner.visible = !!this.ride || dT < 160; if (this.inner.visible && dT < 60) this.poseNpcs(t); this.drawDest(at ? at.name + ' · portas abertas' : '→ ' + nx.name); }
    { const r = this.ride, want = r && Math.abs((r.sit != null && this.seats ? this.seats[r.sit].x : r.lx)) < 1.9 ? 1 : 0; this.midOpen += (want - this.midOpen) * Math.min(1, dt * 6); if (Math.abs(want - this.midOpen) < 0.01) this.midOpen = want; for (const lg of this.leaves) lg.position.z = lg.userData.s * (0.375 + this.midOpen * 0.72); } // t499
    const closing = tr.at && tr.left < 3; this.doorM.color.setHex(tr.at ? (closing ? M.ledWarn : M.ledDoor) : 0x4a6670);
    for (const l of this.lamps) l.material = l.userData.s > 0 ? this.headM : this.tailM;
    if (this.boats) for (const b of this.boats) { const q = this.boatPos(b, t); b.g.position.set(q.x, WATER_Y + 0.1 + Math.sin(t * 1.3 + b.ph * 9) * 0.06, q.z); b.g.rotation.y = q.h - Math.PI / 2; b.g.rotation.z = Math.sin(t * 1.1 + b.ph) * 0.03; }
    if (this.marks) for (const m of this.marks) m.material.opacity = 0.4 + Math.sin(t * 3) * 0.2;
    if (this.wait && !this.ride) { const k = this.nearKiosk(); if (k !== this.wait) this.wait = null; else if (tr.at === k) this.board(k); }
    else if (!this.ride && !this.wait) { const rs = ST.find(st => st.ring && Math.hypot(p.x - st.ring[0], p.z - st.ring[1]) < 2.8 && !p.vehicle); const k = rs && rs.id; if (k && this._autoK !== k && tr.at !== k) { this._autoK = k; this.wait = k; this.call(k); } else if (!k) this._autoK = null; } // t489/t494: chegar no anel já chama o trem
    // passou por baixo da travessia da baía (de barco / jet ski)?
    const pv = p.vehicle; if (pv && pv.spec.boat) { const s = Math.sign(pv.z - 215); if (this._ps && s !== this._ps && pv.x < 20 && pv.x > -250) { this.passUnder++; G.ui && G.ui.toast('🌉 Passou por baixo do viaduto do metrô!', 1400); } this._ps = s; } else this._ps = 0;
    if (this.exitBtn && this.exitBtn.hidden === !!this.ride) this.exitBtn.hidden = !this.ride; // t500
    if (this.camBtn && this.camBtn.hidden === !!this.ride) { this.camBtn.hidden = !this.ride; if (!this.ride) { this.camMode = 0; this._cp = null; this.camBtn.textContent = '🎥 1/3'; } }
    // cartão (perto do elevador ou dentro do trem) — só texto do próprio jogo (nomes fixos do tema), sem dados de fora
    const k = this.nearKiosk(); let html = null; const sfx = G.touch ? '' : ' (E)';
    if (this.ride) { const r = this.ride; const head = at ? at.name + ' · portas abertas' : 'Próxima: ' + nx.name + ' · ' + Math.ceil(tr.eta) + ' s'; const ns = this.nearSeat(r), dr = this.doorAt(r.lx) != null && Math.abs(r.lz) > 0.5; html = M.icon + ' <b>' + head + '</b><div class="stAsk"><button>' + (r.sit != null ? '🧍 Levantar' : dr && at ? '🚪 Descer' : ns >= 0 ? '🪑 Sentar' : at ? '🚪 Descer' : dr ? '🚪 Porta · espere a estação' : '🚶 Vá até um banco ou porta') + sfx + '</button></div>'; }
    else if (k) { const st = stById(k); html = M.icon + ' <b>' + st.name + '</b> · ' + (tr.at === k ? 'metrô na plataforma' : this.wait ? 'o metrô está chegando…' : 'elevador para a plataforma') + '<div class="stAsk"><button>⬆️ ' + (tr.at === k ? 'Embarcar' : '🚆 Chamar trem (chega em ~' + M.callT + ' s)') + sfx + '</button></div>'; }
    if (!!html === this.card.hidden) this.card.hidden = !html; if (html && this.card._h !== html) { this.card._h = html; this.card.innerHTML = html; }
  }
}
