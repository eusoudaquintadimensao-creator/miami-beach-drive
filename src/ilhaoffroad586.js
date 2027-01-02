// t586 (ACDM-77): Ilha Off-Road — ponte alta de 150 m que sai da rua sem saída ao lado da Arena do Big Truck (x=-860, z=420),
// ilha de ~3 km com terreno 3D variado, estradas largas de terra batida, ondulações (whoops), rampas altas (table-tops), morros íngremes,
// curvas com poças d'água (reflexo, respingo, arrasto e aquaplanagem) e trechos de lama (aderência reduzida, tração off-road, respingos),
// objetos quebráveis e coletáveis, ecossistema vivo (árvores, palmeiras, pinheiros, lagoas, pássaros, crocodilos, capivaras, garças,
// tartarugas, iguanas) e espectadores torcendo; 30 corridas de Motocross (moto alta + manobras no ar: Backflip, Superman, Whip,
// Heel Clicker, No-Hander) e 50 corridas de Rally (carro de rally dedicado), todas com traçados únicos e verificáveis.
// Física própria na ponte e na ilha (fora do mapa da cidade, sem colidir com estradas, prédios, corridas ou spawns existentes).
// Carregado SOMENTE depois de Jogar via src/t483.js (0 KB inicial). 100% DOM API (textContent), sem innerHTML/eval/rede. Sem marcas reais.
import * as THREE from 'three';
import { Vehicle, SPECS } from './vehicles.js';
import { WATER_Y } from './world.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------------------------------------------------------------- utilidades
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ad = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const bell = (p) => Math.sin(Math.PI * clamp(p, 0, 1));
const ease = (p) => { p = clamp(p, 0, 1); return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; };
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const h2 = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  return lerp(lerp(h2(ix, iz), h2(ix + 1, iz), ux), lerp(h2(ix, iz + 1), h2(ix + 1, iz + 1), ux), uz) * 2 - 1;
}
const fbm = (x, z) => vnoise(x, z) * 0.6 + vnoise(x * 2.03 + 7.1, z * 2.03 - 3.3) * 0.28 + vnoise(x * 4.1 - 1.7, z * 4.1 + 9.2) * 0.12;
const tint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), col = new THREE.Color(c); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const merge = (list) => { const L = list.map(g => { let x = g.index ? g.toNonIndexed() : g; if (x.attributes.uv) x.deleteAttribute('uv'); if (!x.attributes.color) tint(x, 0xffffff); if (x.attributes.normal == null) x.computeVertexNormals(); return x; }); const m = mergeGeometries(L); for (const g of list) g.dispose(); return m; };
function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } return t; }

// ---------------------------------------------------------------- tema (Neon Distrito troca só este bloco)
const THEMES = {
  solara: { label: 'Solara Bay', accent: '#ffd23f', accent2: '#ff6b35', lamp: 0xfff1c9, led: 0xffc861, led2: 0x7fe7ff, pylon: 0xf4f1ea, cap: 0xd6a740, cable: 0xf8f8f8, deck: '#3a3d42', line: '#ffd23f',
    bg: '#123a5a', rider: [0x2b6cb0, 0xd8442b, 0x2e7d5b, 0xf2b134, 0x7b3fa0], mx: [0xff5a1f, 0x2b6cb0, 0x2e9e44, 0xf2c230, 0xd8442b, 0x7b3fa0], ra: [0xf4f4f6, 0x1d5f8a, 0xd8442b, 0x2e7d5b, 0xf2b134, 0x1c1c1e], neon: false },
  neon: { label: 'Neon Distrito', accent: '#29f0ff', accent2: '#ff3fa8', lamp: 0xbff8ff, led: 0x29f0ff, led2: 0xff3fa8, pylon: 0x2a3148, cap: 0xff3fa8, cable: 0x9fefff, deck: '#24262e', line: '#29f0ff',
    bg: '#0a0f2c', rider: [0x29f0ff, 0xff3fa8, 0xb45cff, 0x45ff9a, 0xff9a3c], mx: [0x29f0ff, 0xff3fa8, 0xb45cff, 0x45ff9a, 0xff9a3c, 0xfff15a], ra: [0x111522, 0x29f0ff, 0xff3fa8, 0xb45cff, 0x45ff9a, 0xff9a3c], neon: true },
};

// ---------------------------------------------------------------- ponte (rua sem saída ao norte da Arena do Big Truck)
export const DEAD_END = { x: -860, z: 420 }; // fim da via rural x=-860 (z -420..420), 60 m ao norte do ginásio do Big Truck
export const BX = -850, BZ0 = 430, BZ1 = 3172, BHW = 8.2; // eixo (a 4,5 m do pilar do metrô em x=-863), início, fim, meia pista (16,4 m)
const KNOTS = [[300, 0], [440, 0], [482, 0.5], [900, 34], [1700, 150], [2200, 150], [3120, 8], [3400, 8]]; // passa por BAIXO da Linha Panorâmica (50 m) e sobre o Circuito sem pilares
const DK0 = BZ0 - 100, DKS = 2;
const DECK = (() => {
  const n = Math.ceil((BZ1 - DK0 + 160) / DKS), raw = new Float32Array(n), out = new Float32Array(n);
  for (let i = 0; i < n; i++) { const z = DK0 + i * DKS; let y = 0; for (let k = 0; k < KNOTS.length - 1; k++) { const [za, ya] = KNOTS[k], [zb, yb] = KNOTS[k + 1]; if (z >= za && z <= zb) { y = lerp(ya, yb, (z - za) / (zb - za)); break; } if (z > KNOTS[KNOTS.length - 1][0]) y = 8; } raw[i] = y; }
  const W = 15; for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = -W; j <= W; j++) { const k = clamp(i + j, 0, n - 1); s += raw[k]; c++; } out[i] = s / c; }
  return out;
})();
export function deckY(z) { const f = clamp((z - DK0) / DKS, 0, DECK.length - 1.001), i = Math.floor(f); return lerp(DECK[i], DECK[i + 1], f - i); }
const halfW = (z) => (z < 440 ? 18 : z < 490 ? lerp(18, BHW, (z - 440) / 50) : BHW); // funil de entrada: a rua sem saída (x=-860) entra direto
const PYLONS = [1875, 2025]; // vão central de 150 m entre as torres
const SERP_GAP = [560, 915]; // sem pilares sobre o Circuito Solara Bay (arco por baixo do tabuleiro)

// ---------------------------------------------------------------- ilha
// ACDM-113: ilha deslocada 1200 m para oeste (a ponte e a praça continuam iguais) para abrir espaço à Orla Nova (praia estendida até z 5680)
export const ISL = { x0: -3550, x1: -550, z0: 3150, z1: 6150, cx: -2050, cz: 4650, hw: 1500, hh: 1500, R: 420 };
const PLAZA = { x: -850, z: 3262, r: 72, y: 8 };
const NG = 7, GX0 = -3250, GZ0 = 3480, GS = 400, RW = 8; // grade 7x7 de cruzamentos, estradas com 16 m de largura
const SURF = { deck: { grip: 1.0, drag: 0.02, max: 1 }, dirt: { grip: 0.9, drag: 0.05, max: 1 }, grass: { grip: 0.72, drag: 0.14, max: 0.78 }, sand: { grip: 0.6, drag: 0.22, max: 0.62 },
  mud: { grip: 0.46, drag: 0.42, max: 0.55 }, water: { grip: 0.82, drag: 0.2, max: 0.86 }, plaza: { grip: 1.0, drag: 0.03, max: 1 }, sea: { grip: 0.5, drag: 1, max: 0.2 }, lagoon: { grip: 0.5, drag: 1, max: 0.2 } };
const PLACES = ['Vale das Ondulações', 'Morro do Vento', 'Lagoa dos Jacarés', 'Trilha das Capivaras', 'Curva das Poças', 'Baixada da Lama', 'Serra Verde', 'Mirante do Sol',
  'Bosque dos Pinheiros', 'Praia Selvagem', 'Cânion Dourado', 'Rampa do Trovão', 'Colina das Garças', 'Riacho Escondido', 'Planalto Solar', 'Pista das Palmeiras',
  'Desfiladeiro Azul', 'Mata Tropical', 'Cume do Falcão', 'Várzea das Tartarugas', 'Estrada das Iguanas', 'Ladeira Brava', 'Clareira do Eco', 'Duna Vermelha', 'Pedra Alta',
  'Alto da Brisa', 'Recanto das Aves', 'Travessia do Barro', 'Volta da Lagoa', 'Serra do Arco'];
const MX_STYLE = ['Estádio', 'Enduro', 'Clássico', 'Freestyle', 'Pro', 'Desafio'];
const RIVALS_MX = ['Kaio', 'Bruna', 'Tiago', 'Lara', 'Rafa', 'Duda', 'Igor', 'Nina'];
const RIVALS_RA = ['Equipe Aurora', 'Equipe Brisa', 'Equipe Coral', 'Equipe Duna', 'Equipe Falcão', 'Equipe Maré'];
export const TRICKS = [
  { id: 'backflip', nome: 'Backflip', key: 'Digit1', em: '🔄', dur: 1.05, pts: 1500, nitro: 0.35 },
  { id: 'superman', nome: 'Superman', key: 'Digit2', em: '🦸', dur: 0.8, pts: 900, nitro: 0.22 },
  { id: 'whip', nome: 'Whip', key: 'Digit3', em: '〰️', dur: 0.7, pts: 700, nitro: 0.18 },
  { id: 'heel', nome: 'Heel Clicker', key: 'Digit4', em: '👟', dur: 0.62, pts: 600, nitro: 0.15 },
  { id: 'nohander', nome: 'No-Hander', key: 'Digit5', em: '🙌', dur: 0.58, pts: 500, nitro: 0.12 },
];
const BREAK_TYPES = { crate: { pts: 50, nome: 'caixote' }, sign: { pts: 40, nome: 'placa de treino' }, cone: { pts: 20, nome: 'cone' }, barrel: { pts: 60, nome: 'barril' }, token: { pts: 100, nome: 'ficha', coll: true }, trophy: { pts: 500, nome: 'troféu', coll: true } };
const ANIMALS = { croc: 'crocodilo', capi: 'capivara', heron: 'garça', turtle: 'tartaruga', iguana: 'iguana' };

// ================================================================ classe principal
export class IlhaOffroad586 {
  constructor(G) {
    this.G = G;
    this.isNeon = !!(G.isNeon || (typeof document !== 'undefined' && /neon/i.test(document.title)));
    this.TH = this.isNeon ? THEMES.neon : THEMES.solara;
    this.low = !!(G.Q && G.Q.level === 'low');
    this.root = new THREE.Group(); this.root.name = 'ofr586';
    this.bridgeG = new THREE.Group(); this.bridgeG.name = 'ofr586_ponte';
    this.islandG = new THREE.Group(); this.islandG.name = 'ofr586_ilha';
    this.root.add(this.bridgeG, this.islandG); G.scene.add(this.root);
    this.keys = new Set(); this.deck = false; this.zone = null; this.auto = null; this.race = null; this.pts = 0; this.trick = null; this.combo = []; this._trickReq = null; this._stunT = 0;
    this.stats = { jumps: 0, maxAir: 0, tricksOk: {}, tricksFail: 0, splashes: 0, aqua: 0, mudSprays: 0, mudTime: 0, breaks: 0, collects: 0, treeHits: 0, races: 0, wins: 0, rewards: 0, deckEnter: 0, islandEnter: 0, cheers: 0 };
    this.mats = {}; this.geo = {}; this.tex = {};
    this.dataReady = false; this.built = false; this._gen = this._build(); this._s = { y: 0, kind: 'grass', e: -1, s: 0, d: 0, dist: 1e9 };
    const kd = (e) => { this.keys.add(e.code); const tr = TRICKS.find(t => t.key === e.code || ('Numpad' + t.key.slice(5)) === e.code); if (tr && this.zone) this._trickReq = tr.id; };
    const ku = (e) => this.keys.delete(e.code);
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('blur', () => this.keys.clear());
    this._wrapHooks();
  }

  // ---------------------------------------------------------------- dados da ilha (determinísticos)
  _genData() {
    const r = rng(586);
    // cruzamentos
    this.nodes = [];
    for (let j = 0; j < NG; j++) for (let i = 0; i < NG; i++) {
      const fixed = i === 3 && j === 0;
      this.nodes.push({ i, j, x: GX0 + i * GS + (fixed ? 0 : (r() - 0.5) * 80), z: GZ0 + j * GS + (fixed ? 0 : (r() - 0.5) * 80), id: j * NG + i });
    }
    const N = (i, j) => this.nodes[j * NG + i];
    // morros íngremes (perto do meio de algumas estradas)
    this.hills = [];
    const hillEdges = [[0, 1, 1, 1], [2, 2, 3, 2], [5, 0, 5, 1], [1, 3, 1, 4], [4, 4, 5, 4], [3, 5, 3, 6], [6, 2, 6, 3], [0, 5, 1, 5], [2, 4, 2, 5], [4, 1, 4, 2], [5, 5, 6, 5], [1, 0, 2, 0]];
    for (const [a, b, c, d] of hillEdges) { const A = N(a, b), B = N(c, d); this.hills.push({ x: (A.x + B.x) / 2 + (r() - 0.5) * 40, z: (A.z + B.z) / 2 + (r() - 0.5) * 40, a: 30 + r() * 26, s: 58 + r() * 22 }); }
    // estradas (curvas de Bézier entre cruzamentos vizinhos)
    this.edges = []; this.ekey = new Map();
    const addEdge = (A, B, off, access) => {
      const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz), px = -dz / L, pz = dx / L;
      const cx = mx + px * off, cz = mz + pz * off, n = Math.max(12, Math.ceil(L / 5));
      const pts = []; for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t; pts.push([u * u * A.x + 2 * u * t * cx + t * t * B.x, u * u * A.z + 2 * u * t * cz + t * t * B.z]); }
      const cum = [0]; for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
      const e = { id: this.edges.length, a: A ? A.id : -1, b: B.id, A, B, pts, cum, len: cum[cum.length - 1], access: !!access, f: {} };
      this.edges.push(e); if (!access) { this.ekey.set(A.id + '-' + B.id, e.id); this.ekey.set(B.id + '-' + A.id, e.id); }
      return e;
    };
    this.access = addEdge({ x: PLAZA.x, z: PLAZA.z + PLAZA.r - 6, id: -1 }, N(6, 0), 0, true);
    for (let j = 0; j < NG; j++) for (let i = 0; i < NG; i++) {
      if (i < NG - 1) addEdge(N(i, j), N(i + 1, j), (r() < 0.5 ? -1 : 1) * (22 + r() * 48));
      if (j < NG - 1) addEdge(N(i, j), N(i, j + 1), (r() < 0.5 ? -1 : 1) * (22 + r() * 48));
    }
    this.adj = this.nodes.map(() => []);
    for (const e of this.edges) if (!e.access) { this.adj[e.a].push(e.b); this.adj[e.b].push(e.a); }
    // grade espacial dos segmentos de estrada
    this._buildRoadGrid();
    // lagoas no meio dos quarteirões (longe das estradas e dos morros)
    this.lagoons = [];
    const cells = [[0, 1], [2, 0], [4, 1], [5, 3], [1, 4], [3, 5], [2, 2], [4, 4], [0, 5], [5, 0]];
    for (const [ci, cj] of cells) {
      const a = N(ci, cj), b = N(ci + 1, cj), c = N(ci, cj + 1), d = N(ci + 1, cj + 1);
      const x = (a.x + b.x + c.x + d.x) / 4, z = (a.z + b.z + c.z + d.z) / 4;
      let rad = 78;
      const q = this.roadQ(x, z); rad = Math.min(rad, (q.dist - RW - 14) / 1.3);
      if (this.hills.some(hh => Math.hypot(hh.x - x, hh.z - z) < hh.s * 2.2 + rad)) rad = Math.min(rad, 40);
      if (rad < 34) continue;
      this.lagoons.push({ x, z, r: rad, wy: 0 });
    }
    for (const L of this.lagoons) { let mn = 1e9; for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; mn = Math.min(mn, this._T(L.x + Math.cos(a) * L.r * 1.35, L.z + Math.sin(a) * L.r * 1.35, true)); } L.wy = Math.max(1.6, mn - 0.7); }
    // trechos especiais em cada estrada
    for (const e of this.edges) {
      const L = e.len, f = e.f, rr = rng(1000 + e.id * 7);
      if (e.access) { f.puddles = [{ s: L * 0.55, off: 2, r: 6 }]; continue; }
      if (rr() < 0.78) { const a = 52 + rr() * 20; f.whoop = [a, a + 62 + rr() * 30, 0.62 + rr() * 0.26]; }
      if (L > 300 && rr() < 0.72) { const k = f.whoop ? f.whoop[1] + 34 : 120; const mega = rr() < 0.3; f.jump = { s: k, h: mega ? 6 : 4.2 + rr() * 0.9, kl: mega ? 17 : 14, tl: 22, ll: 28 }; }
      if (rr() < 0.55) { const a = f.jump ? f.jump.s + f.jump.kl + f.jump.tl + f.jump.ll + 26 : L * 0.55; if (a + 70 < L - 30) f.mud = [a, a + 46 + rr() * 26]; }
      f.puddles = [];
      if (rr() < 0.75) f.puddles.push({ s: 24 + rr() * 8, off: (rr() - 0.5) * 6, r: 5.5 + rr() * 3 });
      if (rr() < 0.75) f.puddles.push({ s: L - 24 - rr() * 8, off: (rr() - 0.5) * 6, r: 5.5 + rr() * 3 });
      for (const p of f.puddles) { const [x, z, tx, tz] = this.edgeAt(e, p.s); p.x = x - tz * p.off; p.z = z + tx * p.off; p.h = Math.atan2(tx, tz); }
    }
    this.puddles = []; for (const e of this.edges) for (const p of e.f.puddles) { p.e = e.id; this.puddles.push(p); }
    this._pudGrid = new Map(); for (const p of this.puddles) { const k = Math.floor(p.x / 40) + ',' + Math.floor(p.z / 40); if (!this._pudGrid.has(k)) this._pudGrid.set(k, []); this._pudGrid.get(k).push(p); }
    this._genRoutes();
    this.dataReady = true;
  }
  edgeAt(e, s) { // posição e tangente na estrada, por distância
    const c = e.cum; s = clamp(s, 0, e.len); let lo = 0, hi = c.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] <= s) lo = m; else hi = m; }
    const t = (s - c[lo]) / Math.max(1e-6, c[hi] - c[lo]), a = e.pts[lo], b = e.pts[hi], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), dx / L, dz / L];
  }
  _buildRoadGrid() {
    const C = 32, x0 = ISL.x0 - 200, z0 = ISL.z0 - 300, W = Math.ceil((ISL.x1 - x0 + 200) / C), H = Math.ceil((ISL.z1 - z0 + 200) / C);
    this.rg = { C, x0, z0, W, H, cells: new Array(W * H) };
    const segs = []; for (const e of this.edges) for (let k = 0; k < e.pts.length - 1; k++) segs.push([e.pts[k][0], e.pts[k][1], e.pts[k + 1][0], e.pts[k + 1][1], e.id, e.cum[k]]);
    const n = segs.length; this.sg = { ax: new Float32Array(n), az: new Float32Array(n), bx: new Float32Array(n), bz: new Float32Array(n), e: new Int16Array(n), s0: new Float32Array(n) };
    const M = RW + 14;
    segs.forEach((s, i) => {
      this.sg.ax[i] = s[0]; this.sg.az[i] = s[1]; this.sg.bx[i] = s[2]; this.sg.bz[i] = s[3]; this.sg.e[i] = s[4]; this.sg.s0[i] = s[5];
      const ix0 = Math.floor((Math.min(s[0], s[2]) - M - x0) / C), ix1 = Math.floor((Math.max(s[0], s[2]) + M - x0) / C), iz0 = Math.floor((Math.min(s[1], s[3]) - M - z0) / C), iz1 = Math.floor((Math.max(s[1], s[3]) + M - z0) / C);
      for (let ix = ix0; ix <= ix1; ix++) for (let iz = iz0; iz <= iz1; iz++) { if (ix < 0 || iz < 0 || ix >= W || iz >= H) continue; const k = iz * W + ix; (this.rg.cells[k] || (this.rg.cells[k] = [])).push(i); }
    });
    this._rq = { e: -1, s: 0, d: 0, dist: 1e9 };
  }
  roadQ(x, z) { // estrada mais próxima: {e, s (ao longo), d (lateral com sinal), dist}
    const R = this.rg, q = this._rq; q.e = -1; q.dist = 1e9; q.s = 0; q.d = 0;
    const ix = Math.floor((x - R.x0) / R.C), iz = Math.floor((z - R.z0) / R.C); if (ix < 0 || iz < 0 || ix >= R.W || iz >= R.H) return q;
    const L = R.cells[iz * R.W + ix]; if (!L) return q; const S = this.sg;
    for (let k = 0; k < L.length; k++) { const i = L[k], ax = S.ax[i], az = S.az[i], dx = S.bx[i] - ax, dz = S.bz[i] - az, l2 = dx * dx + dz * dz || 1; let t = ((x - ax) * dx + (z - az) * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = ax + dx * t - x, qz = az + dz * t - z, d2 = qx * qx + qz * qz; if (d2 < q.dist) { q.dist = d2; q.e = S.e[i]; const l = Math.sqrt(l2); q.s = S.s0[i] + t * l; q.d = (dx * (z - az) - dz * (x - ax)) / l; } }
    q.dist = Math.sqrt(q.dist); return q;
  }
  inIsland(x, z) { return x > ISL.x0 - 260 && x < ISL.x1 + 260 && z > ISL.z0 - 120 && z < ISL.z1 + 260; }
  inBand(x, z) { return z > BZ0 - 9 && z < BZ1 && Math.abs(x - BX) <= halfW(z) + 0.5; }
  _islandD(x, z) {
    const dx = Math.abs(x - ISL.cx) - (ISL.hw - ISL.R), dz = Math.abs(z - ISL.cz) - (ISL.hh - ISL.R);
    let d = Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0) - ISL.R;
    return d + fbm(x * 0.0032, z * 0.0032) * 70;
  }
  _T(x, z, noLag) { // altura do terreno (sem os trechos da pista)
    const d = this._islandD(x, z); let y;
    if (d > 0) y = -0.9 - Math.min(d, 320) * 0.034;
    else {
      const beach = sm(0, 120, -d), h0 = 7.5 + fbm(x / 560, z / 560) * 11 + fbm(x / 150 + 3, z / 150 - 5) * 2.2;
      y = lerp(-0.9, Math.max(1.9, h0), beach);
      for (const H of this.hills) { const dd = (x - H.x) ** 2 + (z - H.z) ** 2; if (dd < 9 * H.s * H.s) y += H.a * Math.exp(-dd / (2 * H.s * H.s)) * beach; }
      if (!noLag) for (const L of this.lagoons) { const dl = Math.hypot(x - L.x, z - L.z) / L.r; if (dl < 1.6) y = Math.min(y, L.wy - 2.4 + 2.9 * sm(0.6, 1.25, dl)); }
    }
    const dp = Math.hypot(x - PLAZA.x, z - PLAZA.z); if (dp < PLAZA.r + 70) y = lerp(PLAZA.y, y, sm(PLAZA.r, PLAZA.r + 70, dp));
    const ca = Math.abs(x - BX); if (ca < 70 && z > ISL.z0 - 70 && z < PLAZA.z) y = lerp(Math.max(y, PLAZA.y), y, sm(18, 70, ca));
    return y;
  }
  _feat(e, s) { // altura extra dos trechos (ondulações e rampas) ao longo da estrada
    const f = this.edges[e].f; let y = 0;
    if (f.whoop) { const [a, b, amp] = f.whoop; if (s > a && s < b) y += amp * (0.5 - 0.5 * Math.cos((s - a) / 7.2 * Math.PI * 2)) * sm(a, a + 8, s) * (1 - sm(b - 8, b, s)); }
    const J = f.jump; if (J && s > J.s && s < J.s + J.kl + J.tl + J.ll) {
      const u = s - J.s;
      if (u < J.kl) y += J.h * Math.pow(u / J.kl, 1.55); // rampa de saída (curva cada vez mais inclinada)
      else if (u < J.kl + J.tl) y += J.h - 0.75; // mesa (table-top): quem não alcança pousa em segurança
      else y += (J.h - 0.75) * (1 - sm(0, 1, (u - J.kl - J.tl) / J.ll)); // rampa de pouso
    }
    return y;
  }
  surf(x, z, onDeck) { // superfície que o veículo pisa
    const o = this._s;
    if (onDeck) { o.y = deckY(z); o.kind = 'deck'; o.e = -1; o.dist = 0; return o; }
    let y = this._T(x, z); o.kind = 'grass'; o.e = -1; o.dist = 1e9;
    const dp = Math.hypot(x - PLAZA.x, z - PLAZA.z);
    const q = this.roadQ(x, z);
    if (q.e >= 0 && q.dist < RW + 1.5) {
      const w = 1 - sm(RW - 1, RW + 1.5, q.dist); y += this._feat(q.e, q.s) * w; o.kind = 'dirt'; o.e = q.e; o.s = q.s; o.dist = q.dist;
      const f = this.edges[q.e].f; if (f.mud && q.s > f.mud[0] && q.s < f.mud[1] && q.dist < RW - 0.5) o.kind = 'mud';
    }
    if (dp < PLAZA.r) o.kind = 'plaza';
    const pl = this._pudGrid.get(Math.floor(x / 40) + ',' + Math.floor(z / 40));
    if (pl) for (const p of pl) if ((x - p.x) ** 2 + (z - p.z) ** 2 < p.r * p.r) { o.kind = 'water'; break; }
    if (o.kind === 'grass') {
      if (y < 1.3) o.kind = 'sand';
      if (y < -0.35) o.kind = 'sea';
      for (const L of this.lagoons) { const dl = Math.hypot(x - L.x, z - L.z) / L.r; if (dl < 1.4) { if (y < L.wy - 0.45) o.kind = 'lagoon'; else if (y < L.wy + 0.05) o.kind = 'water'; } }
    }
    o.y = Math.max(y, o.kind === 'water' && y < WATER_Y ? WATER_Y : y);
    return o;
  }
  surfY(x, z, onDeck) { return this.surf(x, z, onDeck).y; }

  // ---------------------------------------------------------------- traçados (30 motocross + 50 rally)
  _routeFromNodes(seq, loop) {
    const pts = [];
    for (let k = 0; k < seq.length - 1; k++) {
      const a = seq[k], b = seq[k + 1], e = this.edges[this.ekey.get(a + '-' + b)];
      const P = e.a === a ? e.pts : e.pts.slice().reverse();
      for (let i = (k === 0 ? 0 : 1); i < P.length; i++) pts.push(P[i]);
    }
    // reamostragem a cada 4 m
    const out = [[pts[0][0], pts[0][1]]]; let acc = 0;
    for (let i = 1; i < pts.length; i++) { let ax = pts[i - 1][0], az = pts[i - 1][1]; const bx = pts[i][0], bz = pts[i][1]; let seg = Math.hypot(bx - ax, bz - az);
      while (acc + seg >= 4) { const t = (4 - acc) / seg; ax = lerp(ax, bx, t); az = lerp(az, bz, t); out.push([ax, az]); seg = Math.hypot(bx - ax, bz - az); acc = 0; } acc += seg; }
    const n = out.length, xs = new Float32Array(n), zs = new Float32Array(n), vmax = new Float32Array(n);
    out.forEach((p, i) => { xs[i] = p[0]; zs[i] = p[1]; });
    for (let i = 0; i < n; i++) { // curvatura -> velocidade de curva
      const a = (i - 3 + n) % n, b = (i + 3) % n; const i0 = loop ? a : Math.max(0, i - 3), i1 = loop ? b : Math.min(n - 1, i + 3);
      const h0 = Math.atan2(xs[i] - xs[i0], zs[i] - zs[i0]), h1 = Math.atan2(xs[i1] - xs[i], zs[i1] - zs[i]); const k = Math.abs(ad(h0, h1)) / Math.max(4, (i1 - i0) * 2);
      vmax[i] = k > 1e-4 ? Math.sqrt(13 / k) : 99;
    }
    const sm2 = Float32Array.from(vmax); for (let it = 0; it < 3; it++) for (let i = n - 2; i >= 0; i--) sm2[i] = Math.min(sm2[i], Math.sqrt(sm2[i + 1] * sm2[i + 1] + 2 * 11 * 4)); // antecipa a frenagem
    return { xs, zs, vmax: sm2, n, len: (n - 1) * 4, nodes: seq.slice(), loop };
  }
  _routeStats(seq) { const s = { jumps: 0, whoops: 0, mud: 0, puddles: 0, hills: 0, edges: [] }; for (let k = 0; k < seq.length - 1; k++) { const e = this.edges[this.ekey.get(seq[k] + '-' + seq[k + 1])]; s.edges.push(e.id); if (e.f.jump) s.jumps++; if (e.f.whoop) s.whoops++; if (e.f.mud) s.mud++; s.puddles += e.f.puddles.length; const m = this.edgeAt(e, e.len / 2); if (this.hills.some(h => Math.hypot(h.x - m[0], h.z - m[1]) < h.s * 1.3)) s.hills++; } return s; }
  _genRoutes() {
    const N = (i, j) => j * NG + i, sig = new Set(); this.mx = []; this.ra = [];
    // motocross: voltas em retângulos de quarteirões (1x1, 1x2, 2x1, 2x2), sentido e canto de largada variando
    const cand = [];
    for (const [w, h] of [[1, 1], [2, 1], [1, 2], [2, 2]]) for (let j = 0; j + h < NG; j++) for (let i = 0; i + w < NG; i++) {
      const ring = []; for (let a = 0; a < w; a++) ring.push(N(i + a, j)); for (let b = 0; b < h; b++) ring.push(N(i + w, j + b)); for (let a = w; a > 0; a--) ring.push(N(i + a, j + h)); for (let b = h; b > 0; b--) ring.push(N(i, j + b));
      cand.push({ ring, w, h, key: h2(i * 3.1 + w, j * 5.7 + h) });
    }
    cand.sort((a, b) => a.key - b.key);
    for (const c of cand) {
      if (this.mx.length >= 30) break;
      let ring = c.ring.slice(); const k = this.mx.length; const rot = k % ring.length; ring = ring.slice(rot).concat(ring.slice(0, rot)); if (k % 2) ring = [ring[0]].concat(ring.slice(1).reverse());
      const seq = ring.concat([ring[0]]); const st = this._routeStats(seq); if (st.jumps < 1 || st.whoops < 1) continue;
      const es = st.edges.slice().sort((a, b) => a - b).join(','); if (sig.has('L' + es)) continue; sig.add('L' + es);
      const R = this._routeFromNodes(seq, true); const laps = ring.length <= 4 ? 2 : 1;
      this.mx.push(Object.assign(R, { kind: 'mx', idx: k, id: 'mx' + String(k + 1).padStart(2, '0'), laps, st, sig: seq.join('>'),
        nome: 'MX ' + String(k + 1).padStart(2, '0') + ' · ' + PLACES[(k * 7 + 3) % PLACES.length] + ' ' + MX_STYLE[k % MX_STYLE.length] }));
    }
    // rally: especiais ponto a ponto (caminhos sem repetir cruzamento), 8 a 12 trechos
    let seed = 1;
    while (this.ra.length < 50 && seed < 4000) {
      const rr = rng(9000 + seed * 13); seed++;
      const want = 8 + Math.floor(rr() * 5); let cur = Math.floor(rr() * this.nodes.length); const seq = [cur], used = new Set([cur]); let lastDir = null;
      while (seq.length <= want) {
        const opts = this.adj[cur].filter(n => !used.has(n)); if (!opts.length) break;
        opts.sort((a, b) => { const da = this.nodes[a].i - this.nodes[cur].i + (this.nodes[a].j - this.nodes[cur].j) * 3, db = this.nodes[b].i - this.nodes[cur].i + (this.nodes[b].j - this.nodes[cur].j) * 3; return (da === lastDir ? -0.35 : 0) - (db === lastDir ? -0.35 : 0) + (rr() - 0.5); });
        const nx = opts[0]; lastDir = this.nodes[nx].i - this.nodes[cur].i + (this.nodes[nx].j - this.nodes[cur].j) * 3; seq.push(nx); used.add(nx); cur = nx;
      }
      if (seq.length < 9) continue;
      const st = this._routeStats(seq); if (st.mud + st.puddles < 2) continue;
      const s1 = seq.join('>'), s2 = seq.slice().reverse().join('>'); if (sig.has('P' + s1) || sig.has('P' + s2)) continue; sig.add('P' + s1);
      const k = this.ra.length, R = this._routeFromNodes(seq, false);
      const A = PLACES[(seq[0] * 11 + 5) % PLACES.length], B = PLACES[(seq[seq.length - 1] * 7 + 2) % PLACES.length];
      this.ra.push(Object.assign(R, { kind: 'ra', idx: k, id: 'ra' + String(k + 1).padStart(2, '0'), laps: 1, st, sig: s1, nome: 'RALLY ' + String(k + 1).padStart(2, '0') + ' · ' + A + (A === B ? ' (volta)' : ' → ' + B) }));
    }
  }

  // ---------------------------------------------------------------- construção em fatias (<= ~6 ms por quadro)
  *_build() {
    this._genData(); yield;
    this._mats(); yield;
    yield* this._buildBridge();
    yield* this._buildTerrain();
    yield* this._buildRoads();
    this._buildPlaza(); yield;
    yield* this._buildVegetation();
    this._buildLagoons(); yield;
    this._buildAnimals(); yield;
    this._buildBreakables(); yield;
    this._buildStands(); yield;
    this._buildRaceProps(); this._buildParticles(); yield;
    this._buildUI();
    this.built = true;
  }
  buildAll() { if (this.built) return true; let n = 0; while (!this.built && n++ < 100000) { const r = this._gen.next(); if (r.done) break; } return this.built; }
  _mats() {
    const T = this.TH, M = this.mats, nightE = this.isNeon ? 1.6 : 1.2;
    const std = (o) => new THREE.MeshStandardMaterial(o);
    this.tex.road = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#9a7650'; c.fillRect(0, 0, w, h); const r = rng(77);
      for (let i = 0; i < 2600; i++) { const v = 110 + r() * 80 | 0; c.fillStyle = 'rgba(' + v + ',' + (v * 0.78 | 0) + ',' + (v * 0.52 | 0) + ',0.5)'; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
      c.fillStyle = 'rgba(70,48,28,0.35)'; for (const x of [70, 96, 160, 186]) c.fillRect(x, 0, 14, h); c.fillStyle = 'rgba(200,170,120,0.25)'; c.fillRect(118, 0, 20, h); }, true);
    this.tex.detail = canvasTex(128, 128, (c, w, h) => { const r = rng(91); c.fillStyle = '#cfcfcf'; c.fillRect(0, 0, w, h); for (let i = 0; i < 1800; i++) { const v = 150 + r() * 105 | 0; c.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } }, true);
    this.tex.deck = canvasTex(256, 256, (c, w, h) => { c.fillStyle = T.deck; c.fillRect(0, 0, w, h); const r = rng(5); for (let i = 0; i < 1500; i++) { c.fillStyle = 'rgba(255,255,255,' + (r() * 0.06) + ')'; c.fillRect(r() * w, r() * h, 2, 2); }
      c.fillStyle = '#f2f2f2'; c.fillRect(6, 0, 5, h); c.fillRect(w - 11, 0, 5, h); c.fillStyle = T.line; c.fillRect(w / 2 - 5, 0, 4, h); c.fillRect(w / 2 + 1, 0, 4, h); c.fillStyle = 'rgba(242,242,242,0.85)'; for (const x of [w * 0.25, w * 0.75]) c.fillRect(x - 2, 0, 4, h * 0.45); }, true);
    const banner = (title, sub) => canvasTex(1024, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, T.bg); g.addColorStop(1, this.isNeon ? '#220b38' : '#0f2a3f'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.strokeStyle = T.accent; c.lineWidth = 12; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = T.accent; c.font = '900 96px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(title, w / 2, 118); c.fillStyle = '#f8fafc'; c.font = '700 44px system-ui, sans-serif'; c.fillText(sub, w / 2, 196); });
    this.tex.b1 = banner('ILHA OFF-ROAD', '▲ PONTE 150 m · MOTOCROSS · RALLY');
    this.tex.b2 = banner('ILHA OFF-ROAD', '30 MOTOCROSS · 50 RALLY · 🏁 TOQUE NO PORTAL');
    this.tex.plate = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#f4f4f4'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; c.font = '900 64px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('MX', w / 2, 86); });
    M.deck = std({ map: this.tex.deck, roughness: 0.82, metalness: 0.05 }); M.deck.map.repeat.set(1, 1);
    M.concrete = std({ color: this.isNeon ? 0x3a4258 : 0xe9e6df, roughness: 0.85 });
    M.pylon = std({ color: T.pylon, roughness: 0.45, metalness: 0.25 });
    M.cap = std({ color: T.cap, roughness: 0.3, metalness: 0.85, emissive: new THREE.Color(T.cap), emissiveIntensity: this.isNeon ? 0.55 : 0.08 });
    M.cable = std({ color: T.cable, roughness: 0.35, metalness: 0.6, emissive: new THREE.Color(T.cable), emissiveIntensity: this.isNeon ? 0.45 : 0.05 });
    M.steel = std({ color: 0xc9ced6, roughness: 0.3, metalness: 0.85 });
    M.glass = std({ color: 0xbfe6ff, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.32, depthWrite: false });
    M.led = new THREE.MeshBasicMaterial({ color: T.led }); M.led2 = new THREE.MeshBasicMaterial({ color: T.led2 });
    M.lamp = new THREE.MeshBasicMaterial({ color: T.lamp });
    M.banner1 = new THREE.MeshBasicMaterial({ map: this.tex.b1 }); M.banner2 = new THREE.MeshBasicMaterial({ map: this.tex.b2 });
    M.terrain = std({ vertexColors: true, map: this.tex.detail, roughness: 0.96, metalness: 0 });
    M.road = std({ vertexColors: true, map: this.tex.road, roughness: 0.97, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    M.mud = std({ vertexColors: true, color: 0x6b4a30, roughness: 0.22, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    M.puddle = std({ color: 0x4a5f6a, roughness: 0.06, metalness: 0.35, transparent: true, opacity: 0.82, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
    M.lagoon = std({ color: 0x2f6d6a, roughness: 0.06, metalness: 0.35, transparent: true, opacity: 0.9 });
    M.vc = std({ vertexColors: true, roughness: 0.85, metalness: 0 });
    M.vcShiny = std({ vertexColors: true, roughness: 0.35, metalness: 0.4 });
    M.ramp = std({ vertexColors: true, roughness: 0.95 });
    M.part = new THREE.MeshLambertMaterial({ vertexColors: false, color: 0xffffff });
    M.glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(T.accent), transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
    void nightE;
  }
  // ---------------------------------------------------------------- ponte estaiada + arco
  *_buildBridge() {
    const G = this.bridgeG, M = this.mats, step = 5, zs = []; for (let z = BZ0 - 6; z <= BZ1; z += step) zs.push(z); zs.push(BZ1);
    // tabuleiro: pista (asfalto com faixas) + laterais e fundo de concreto
    const top = [], tuv = [], side = [], idxT = [], idxS = [];
    const TH = 2.4;
    for (let k = 0; k < zs.length; k++) { const z = zs[k], y = deckY(z) + 0.06, w = halfW(z) + 0.6;
      top.push(BX - w, y, z, BX + w, y, z); tuv.push(0, z / 18, 1, z / 18);
      side.push(BX - w, y, z, BX - w, y - TH, z, BX + w, y, z, BX + w, y - TH, z);
      if (k) { const a = (k - 1) * 2, b = k * 2; idxT.push(a, b, a + 1, a + 1, b, b + 1); const c = (k - 1) * 4, d = k * 4; idxS.push(c, c + 1, d, d, c + 1, d + 1, c + 2, d + 2, c + 3, c + 3, d + 2, d + 3, c + 1, c + 3, d + 1, d + 1, c + 3, d + 3); }
    }
    const gT = new THREE.BufferGeometry(); gT.setAttribute('position', new THREE.Float32BufferAttribute(top, 3)); gT.setAttribute('uv', new THREE.Float32BufferAttribute(tuv, 2)); gT.setIndex(idxT); gT.computeVertexNormals();
    const gS = new THREE.BufferGeometry(); gS.setAttribute('position', new THREE.Float32BufferAttribute(side, 3)); gS.setIndex(idxS); gS.computeVertexNormals();
    const deckM = new THREE.Mesh(gT, M.deck); deckM.name = 'ofr586_tabuleiro'; deckM.receiveShadow = true; G.add(deckM, new THREE.Mesh(gS, M.concrete));
    yield;
    // guarda-corpo: corrimão de aço + vidro + faixa de LED (a partir de onde o tabuleiro sobe)
    const rail = (yb, yt, off, m) => { const P = [], I = []; let n = 0; for (const z of zs) { if (z < 486) continue; const y = deckY(z); for (const sgn of [-1, 1]) { const x = BX + sgn * (BHW + off); P.push(x, y + yb, z, x, y + yt, z); } if (n) { const a = (n - 1) * 4, b = n * 4; I.push(a, b, a + 1, a + 1, b, b + 1, a + 2, a + 3, b + 2, b + 2, a + 3, b + 3); } n++; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const mm = new THREE.Mesh(g, m); mm.material.side = THREE.DoubleSide; return mm; };
    G.add(rail(0.15, 1.15, 0.35, M.glass), rail(1.1, 1.28, 0.35, M.steel), rail(0.02, 0.16, 0.3, M.led));
    const under = rail(-2.5, -2.3, 0.55, M.led2); G.add(under);
    yield;
    // postes de luz a cada 40 m (cabeças emissivas, sem luz dinâmica)
    const lampZ = []; for (let z = 500; z < BZ1 - 20; z += 40) lampZ.push(z);
    const poleG = merge([new THREE.CylinderGeometry(0.12, 0.16, 9, 6).translate(0, 4.5, 0), new THREE.BoxGeometry(0.12, 0.12, 2.2).translate(0, 8.9, 1.0)]);
    const headG = new THREE.BoxGeometry(0.5, 0.18, 1.0).translate(0, 8.8, 1.9);
    const poles = new THREE.InstancedMesh(poleG, M.steel, lampZ.length * 2), heads = new THREE.InstancedMesh(headG, M.lamp, lampZ.length * 2);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3(); let n = 0;
    for (const z of lampZ) for (const s of [-1, 1]) { e.set(0, s < 0 ? Math.PI / 2 : -Math.PI / 2, 0); q.setFromEuler(e); m4.compose(pv.set(BX + s * (BHW + 0.9), deckY(z), z), q, sc); poles.setMatrixAt(n, m4); heads.setMatrixAt(n, m4); n++; }
    G.add(poles, heads); this.lampHeads = heads;
    // pilares (fora do vão sobre o Circuito)
    const pierZ = []; for (let z = 470; z < BZ1 - 40; z += 60) { if (z > SERP_GAP[0] - 10 && z < SERP_GAP[1] + 10) continue; if (PYLONS.some(p => Math.abs(p - z) < 30)) continue; if (deckY(z) < 3) continue; pierZ.push(z); }
    const pierG = new THREE.CylinderGeometry(1.6, 2.1, 1, 10).translate(0, 0.5, 0);
    const piers = new THREE.InstancedMesh(pierG, M.concrete, pierZ.length * 2); n = 0;
    for (const z of pierZ) { const base = z < 900 ? 0 : -6, top = deckY(z) - 2.3; for (const s of [-1, 1]) { m4.compose(pv.set(BX + s * 4.5, base, z), q.identity(), sc.set(1, Math.max(1, top - base), 1)); piers.setMatrixAt(n++, m4); } }
    sc.set(1, 1, 1); G.add(piers); this.pierCount = pierZ.length;
    yield;
    // arco sob o tabuleiro sobre o Circuito Solara Bay (sem pilares na pista)
    const [za, zb] = SERP_GAP, zm = (za + zb) / 2, hm = Math.max(4, deckY(zm) - 4);
    for (const s of [-1, 1]) { const pts = []; for (let k = 0; k <= 40; k++) { const z = lerp(za, zb, k / 40), u = (z - zm) / ((zb - za) / 2); pts.push(new THREE.Vector3(BX + s * 6, hm * (1 - u * u), z)); }
      G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.9, 8, false), M.pylon)); }
    const strutN = 14, struts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 1, 0.5).translate(0, 0.5, 0), M.steel, strutN * 2); n = 0;
    for (let k = 1; k <= strutN; k++) { const z = lerp(za, zb, k / (strutN + 1)), u = (z - zm) / ((zb - za) / 2), ya = hm * (1 - u * u), yt = deckY(z) - 2.3; for (const s of [-1, 1]) { m4.compose(pv.set(BX + s * 6, ya, z), q.identity(), sc.set(1, Math.max(0.5, yt - ya), 1)); struts.setMatrixAt(n++, m4); } }
    sc.set(1, 1, 1); G.add(struts);
    yield;
    // dois mastros em A (estaiada) com leques de cabos
    const cabN = 9, cables = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.11, 1, 5).translate(0, 0.5, 0), M.cable, PYLONS.length * 4 * cabN); n = 0;
    const up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
    for (const zp of PYLONS) {
      const yd = deckY(zp), topY = yd + 112;
      for (const s of [-1, 1]) { // pernas inclinadas
        const a = new THREE.Vector3(BX + s * 20, -6, zp), b = new THREE.Vector3(BX + s * 2.2, topY, zp); dir.subVectors(b, a); const L = dir.length();
        const leg = new THREE.Mesh(new THREE.BoxGeometry(3.2, L, 4.2).translate(0, L / 2, 0), M.pylon); leg.position.copy(a); leg.quaternion.setFromUnitVectors(up, dir.normalize()); G.add(leg);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(42, 2.6, 4.6), M.pylon); beam.position.set(BX, yd - 3.6, zp); G.add(beam);
      const beam2 = new THREE.Mesh(new THREE.BoxGeometry(9, 3, 4.6), M.pylon); beam2.position.set(BX, yd + 52, zp); G.add(beam2);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(3.4, 14, 4).translate(0, 7, 0), M.cap); cap.position.set(BX, topY - 1, zp); cap.rotation.y = Math.PI / 4; G.add(cap);
      for (const s of [-1, 1]) for (const f of [-1, 1]) for (let k = 0; k < cabN; k++) {
        const zc = zp + f * (9 + k * 7.4), /* leque em harpa: alcança até 68 m, sem cruzar com o da outra torre (vão de 150 m) */ a = new THREE.Vector3(BX + s * (BHW + 0.3), deckY(zc) + 1.2, zc), b = new THREE.Vector3(BX + s * 2.4, topY - 8 - (cabN - 1 - k) * 9, zp);
        dir.subVectors(b, a); const L = dir.length(); q.setFromUnitVectors(up, dir.clone().normalize()); m4.compose(a, q, sc.set(1, L, 1)); cables.setMatrixAt(n++, m4);
      }
    }
    sc.set(1, 1, 1); G.add(cables); this.cableCount = n;
    yield;
    // pórtico de entrada na rua sem saída + placas
    const gate = new THREE.Group(); gate.name = 'ofr586_portico';
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.2, 11, 1.2).translate(0, 5.5, 0), M.pylon); p.position.set(BX + s * 17, 0, 446); gate.add(p); }
    const top2 = new THREE.Mesh(new THREE.BoxGeometry(35.5, 1.2, 1.4), M.cap); top2.position.set(BX, 11, 446); gate.add(top2);
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(22, 5.5), M.banner1); ban.position.set(BX, 8, 445.2); ban.rotation.y = Math.PI; gate.add(ban);
    const ban2 = ban.clone(); ban2.rotation.y = 0; ban2.position.z = 446.8; gate.add(ban2);
    const led = new THREE.Mesh(new THREE.BoxGeometry(35.5, 0.2, 0.2), M.led); led.position.set(BX, 11.7, 446); gate.add(led);
    // placa na própria rua sem saída (vista de quem vem da Arena do Big Truck)
    const sign = new THREE.Group(); const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5, 0.3).translate(0, 2.5, 0), M.steel); sign.add(post);
    const pan = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), M.banner1); pan.position.set(0, 4.2, -0.2); pan.rotation.y = Math.PI; sign.add(pan);
    sign.position.set(-866.5, 0, 405); gate.add(sign);
    // tapete de acesso (rua sem saída -> funil da ponte)
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(38, 44).rotateX(-Math.PI / 2), M.deck); pad.position.set(BX - 2, 0.045, 424); gate.add(pad);
    G.add(gate);
    this.bridgeInfo = () => ({ start: [BX, BZ0], deadEnd: [DEAD_END.x, DEAD_END.z], distStart: Math.hypot(BX - DEAD_END.x, BZ0 - DEAD_END.z), maxY: Math.max(...DECK), spanZ: PYLONS.slice(), span: PYLONS[1] - PYLONS[0], end: [BX, BZ1], len: BZ1 - BZ0, piers: this.pierCount, cables: this.cableCount, width: BHW * 2, landY: deckY(BZ1), islandZ0: ISL.z0, arena: [-772, 280], distArena: Math.hypot(BX + 772, BZ0 - 360) });
  }

  // ---------------------------------------------------------------- terreno 3D (altura + cores por vértice)
  *_buildTerrain() {
    const step = this.low ? 20 : 15, x0 = ISL.x0 - 160, x1 = ISL.x1 + 160, z0 = ISL.z0 - 160, z1 = ISL.z1 + 160;
    const nx = Math.ceil((x1 - x0) / step) + 1, nz = Math.ceil((z1 - z0) / step) + 1;
    const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2);
    const c = new THREE.Color(), grass = new THREE.Color(0x4f8a3a), grass2 = new THREE.Color(0x6f9c3f), sand = new THREE.Color(0xe2cf98), rock = new THREE.Color(0x8b8378), dirt = new THREE.Color(0x8a6a45), sea = new THREE.Color(0xc9b98a);
    if (this.isNeon) { grass.set(0x2f5a3a); grass2.set(0x3f6a45); }
    let t0 = performance.now();
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const x = x0 + i * step, z = z0 + j * step, k = j * nx + i; let y = this._T(x, z);
        const q = this.roadQ(x, z); const nearR = q.e >= 0 ? 1 - sm(RW + 3, RW + 9, q.dist) : 0; y -= nearR * 0.55;
        pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; uv[k * 2] = x / 9; uv[k * 2 + 1] = z / 9;
        const n = fbm(x / 90, z / 90) * 0.5 + 0.5; c.copy(grass).lerp(grass2, n);
        const sl = Math.abs(this._T(x + 3, z) - this._T(x - 3, z)) / 6 + Math.abs(this._T(x, z + 3) - this._T(x, z - 3)) / 6;
        c.lerp(rock, sm(0.32, 0.6, sl)); c.lerp(sand, 1 - sm(1.0, 2.6, y)); if (y < -0.4) c.copy(sea); c.lerp(dirt, nearR * 0.8);
        col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
      }
      if (performance.now() - t0 > 6) { yield; t0 = performance.now(); }
    }
    const idx = new Uint32Array((nx - 1) * (nz - 1) * 6); let p = 0;
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, cc = a + nx, d = cc + 1; idx[p++] = a; idx[p++] = cc; idx[p++] = b; idx[p++] = b; idx[p++] = cc; idx[p++] = d; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, this.mats.terrain); m.name = 'ofr586_terreno'; m.receiveShadow = true; this.islandG.add(m); this.terrainVerts = nx * nz;
    yield;
  }
  // ---------------------------------------------------------------- estradas de terra (faixa com acostamento), lama, poças, laterais das rampas
  *_buildRoads() {
    const P = [], C = [], U = [], I = [], mP = [], mC = [], mI = [], rP = [], rC = [], rI = [];
    const cD = new THREE.Color(0xffffff), cS = new THREE.Color(0xb7a27a), cM = new THREE.Color(0x4a3322), cM2 = new THREE.Color(0x5e4029), cR = new THREE.Color(0x8a6238);
    let t0 = performance.now();
    for (const e of this.edges) {
      const n = Math.max(2, Math.ceil(e.len / 3)); let base = P.length / 3; const mud = e.f.mud, J = e.f.jump; let mBase = -1, mk = 0;
      for (let k = 0; k <= n; k++) {
        const s = e.len * k / n, [x, z, tx, tz] = this.edgeAt(e, s), nx = -tz, nz = tx, fy = this._feat(e.id, s), lift = 0.3 + (e.id % 3) * 0.015;
        for (const o of [-RW - 3.2, -RW, RW, RW + 3.2]) { const X = x + nx * o, Z = z + nz * o, Tg = this._T(X, Z); const y = Math.abs(o) <= RW ? Tg + fy + lift : Tg + 0.08 + fy * 0.25; P.push(X, y, Z); const cc = Math.abs(o) <= RW ? cD : cS; C.push(cc.r, cc.g, cc.b); U.push((o + RW + 3.2) / (2 * RW + 6.4), s / 14); }
        if (k) { const a = base + (k - 1) * 4, b = base + k * 4; for (let q = 0; q < 3; q++) I.push(a + q, b + q, a + q + 1, a + q + 1, b + q, b + q + 1); }
        if (mud && s >= mud[0] && s <= mud[1]) { // lama: sobreposição escura e brilhante (molhada)
          if (mBase < 0) { mBase = mP.length / 3; mk = 0; }
          for (const o of [-RW + 0.6, 0, RW - 0.6]) { const X = x + nx * o, Z = z + nz * o; mP.push(X, this._T(X, Z) + fy + 0.36, Z); const cc = (mk + (o > 0 ? 1 : 0)) % 2 ? cM : cM2; mC.push(cc.r, cc.g, cc.b); }
          if (mk) { const a = mBase + (mk - 1) * 3, b = mBase + mk * 3; for (let q = 0; q < 2; q++) mI.push(a + q, b + q, a + q + 1, a + q + 1, b + q, b + q + 1); } mk++;
        } else mBase = -1;
      }
      if (J) { // laterais sólidas das rampas (terra batida com bordas de madeira)
        const s0 = J.s, s1 = J.s + J.kl + J.tl + J.ll; let rb = -1, rk = 0;
        for (let s = s0; s <= s1; s += 1.5) { const [x, z, tx, tz] = this.edgeAt(e, s), nx = -tz, nz = tx, fy = this._feat(e.id, s);
          if (rb < 0) rb = rP.length / 3;
          for (const o of [-RW, RW]) { const X = x + nx * o, Z = z + nz * o, Tg = this._T(X, Z); rP.push(X, Tg + fy + 0.3, Z, X, Tg - 0.3, Z); rC.push(cR.r, cR.g, cR.b, cR.r * 0.7, cR.g * 0.7, cR.b * 0.7); }
          if (rk) { const a = rb + (rk - 1) * 4, b = rb + rk * 4; rI.push(a, b, a + 1, a + 1, b, b + 1, a + 2, a + 3, b + 2, b + 2, a + 3, b + 3); } rk++; }
      }
      if (performance.now() - t0 > 6) { yield; t0 = performance.now(); }
    }
    const mk = (Pp, Cc, Ii, mat, uv) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(Ii); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; this.islandG.add(m); return m; };
    mk(P, C, I, this.mats.road, U).name = 'ofr586_estradas'; if (mI.length) mk(mP, mC, mI, this.mats.mud).name = 'ofr586_lama';
    if (rI.length) { const rm = mk(rP, rC, rI, this.mats.ramp); rm.material.side = THREE.DoubleSide; rm.name = 'ofr586_rampas'; }
    // cruzamentos (discos) e poças d'água espelhadas
    const dG = new THREE.CircleGeometry(RW + 4, 20).rotateX(-Math.PI / 2); dG.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(dG.attributes.position.count * 3).fill(0.92), 3)); const disc = new THREE.InstancedMesh(dG, this.mats.road, this.nodes.length);
    const m4 = new THREE.Matrix4(); this.nodes.forEach((nd, i) => { m4.makeTranslation(nd.x, this._T(nd.x, nd.z) + 0.34, nd.z); disc.setMatrixAt(i, m4); }); this.islandG.add(disc);
    const pud = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 22).rotateX(-Math.PI / 2), this.mats.puddle, this.puddles.length);
    const q = new THREE.Quaternion(), sc = new THREE.Vector3(), pv = new THREE.Vector3();
    this.puddles.forEach((p, i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.h); m4.compose(pv.set(p.x, this.surfY(p.x, p.z) + 0.38, p.z), q, sc.set(p.r, 1, p.r * 0.78)); pud.setMatrixAt(i, m4); });
    pud.name = 'ofr586_pocas'; this.islandG.add(pud);
    this.jumps = []; this.whoops = []; this.muds = [];
    for (const e of this.edges) { if (e.f.jump) this.jumps.push({ e: e.id, s: e.f.jump.s, h: e.f.jump.h }); if (e.f.whoop) this.whoops.push({ e: e.id, a: e.f.whoop[0], b: e.f.whoop[1] }); if (e.f.mud) this.muds.push({ e: e.id, a: e.f.mud[0], b: e.f.mud[1] }); }
  }
  // ---------------------------------------------------------------- praça da cabeceira: portal, placas, garagem off-road
  _buildPlaza() {
    const G = this.islandG, M = this.mats;
    const floor = new THREE.Mesh(new THREE.CircleGeometry(PLAZA.r, 48).rotateX(-Math.PI / 2), M.deck); floor.position.set(PLAZA.x, PLAZA.y + 0.05, PLAZA.z); floor.receiveShadow = true; G.add(floor);
    this.portal = { x: PLAZA.x, z: PLAZA.z + 40, r: 8 };
    const ring = new THREE.Mesh(new THREE.TorusGeometry(7.5, 0.55, 10, 40), M.cap); ring.position.set(this.portal.x, PLAZA.y + 8, this.portal.z); G.add(ring);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(7, 32), M.glow); glow.position.copy(ring.position); G.add(glow); this.portalGlow = glow;
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(26, 6.5), M.banner2); ban.position.set(PLAZA.x, PLAZA.y + 20, this.portal.z + 0.6); ban.rotation.y = Math.PI; G.add(ban);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(1, 23, 1).translate(0, 11.5, 0), M.pylon); p.position.set(PLAZA.x + s * 13.5, PLAZA.y, this.portal.z + 0.6); G.add(p); }
  }
  // ---------------------------------------------------------------- vegetação (InstancedMesh): palmeiras, pinheiros, árvores tropicais, arbustos e pedras
  *_buildVegetation() {
    const r = rng(4242), M = this.mats, k = this.low ? 0.5 : 1;
    const palmG = (() => { const L = []; const tr = new THREE.CylinderGeometry(0.22, 0.38, 9, 6, 6); const P = tr.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i) + 4.5; P.setX(i, P.getX(i) + (y / 9) ** 2 * 1.4); P.setY(i, y); } tr.computeVertexNormals(); L.push(tint(tr, 0x8b6440));
      for (let a = 0; a < 8; a++) { const lf = new THREE.BoxGeometry(0.9, 0.06, 4.4).translate(0, 0, 2.2); lf.rotateX(0.35 + (a % 2) * 0.2); lf.rotateY(a / 8 * Math.PI * 2); lf.translate(1.4, 9.1, 0); L.push(tint(lf, a % 2 ? 0x2f8f46 : 0x3fa152)); }
      const co = new THREE.SphereGeometry(0.45, 6, 5).translate(1.4, 8.9, 0); L.push(tint(co, 0x6b4a2a)); return merge(L); })();
    const pineG = merge([tint(new THREE.CylinderGeometry(0.2, 0.32, 3, 6).translate(0, 1.5, 0), 0x6b4a2a), tint(new THREE.ConeGeometry(2.6, 4.2, 7).translate(0, 4.2, 0), 0x2b5f35), tint(new THREE.ConeGeometry(2.0, 3.6, 7).translate(0, 6.4, 0), 0x306b3b), tint(new THREE.ConeGeometry(1.3, 3.0, 7).translate(0, 8.4, 0), 0x387842)]);
    const leafG = merge([tint(new THREE.CylinderGeometry(0.25, 0.4, 4, 6).translate(0, 2, 0), 0x6b4a2a), tint(new THREE.IcosahedronGeometry(2.6, 0).translate(0, 5.4, 0), 0x3d8a3c), tint(new THREE.IcosahedronGeometry(2.0, 0).translate(1.6, 4.6, 0.6), 0x4b9a44), tint(new THREE.IcosahedronGeometry(1.9, 0).translate(-1.4, 4.9, -0.8), 0x357c36)]);
    const bushG = tint(new THREE.IcosahedronGeometry(1, 0), 0x3f7f35), rockG = tint(new THREE.DodecahedronGeometry(1, 0), 0x8f877c);
    const okSpot = (x, z, mr) => { if (!this.inIsland(x, z) || this._islandD(x, z) > -25) return false; const q = this.roadQ(x, z); if (q.e >= 0 && q.dist < RW + mr) return false; if (Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + 25) return false; if (Math.abs(x - BX) < 30 && z < PLAZA.z) return false; for (const L of this.lagoons) if (Math.hypot(x - L.x, z - L.z) < L.r * 1.3) return false; return true; };
    const kinds = [['palm', palmG, Math.round(820 * k), 7], ['pine', pineG, Math.round(560 * k), 8], ['leaf', leafG, Math.round(760 * k), 8], ['bush', bushG, Math.round(1100 * k), 3], ['rock', rockG, Math.round(380 * k), 4]];
    this.treeGrid = new Map(); this.veg = {};
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), pv = new THREE.Vector3(), cc = new THREE.Color(); let t0 = performance.now();
    for (const [nm, geo, cnt, mr] of kinds) {
      const im = new THREE.InstancedMesh(geo, M.vc, cnt); im.name = 'ofr586_' + nm; let n = 0, tries = 0;
      while (n < cnt && tries++ < cnt * 30) {
        const x = lerp(ISL.x0 + 60, ISL.x1 - 60, r()), z = lerp(ISL.z0 + 60, ISL.z1 - 60, r()); if (!okSpot(x, z, mr)) continue;
        const y = this._T(x, z); if (nm === 'palm' && y > 14 && r() < 0.6) continue; if (nm === 'pine' && y < 8 && r() < 0.7) continue;
        const s = nm === 'bush' ? 0.6 + r() * 0.9 : nm === 'rock' ? 0.4 + r() * 1.6 : 0.8 + r() * 0.55;
        e.set(nm === 'rock' ? r() * 3 : 0, r() * Math.PI * 2, nm === 'rock' ? r() * 3 : 0); q.setFromEuler(e); m4.compose(pv.set(x, y - 0.15, z), q, sc.set(s, nm === 'bush' ? s * 0.7 : s, s)); im.setMatrixAt(n, m4);
        cc.setHSL(0.25 + (r() - 0.5) * 0.06, 0.4 + r() * 0.2, 0.42 + r() * 0.2); if (nm === 'rock') cc.setRGB(0.95 + r() * 0.1, 0.95 + r() * 0.1, 0.95); im.setColorAt(n, nm === 'rock' ? cc : cc.setRGB(0.85 + r() * 0.3, 0.85 + r() * 0.3, 0.85 + r() * 0.2));
        if (nm === 'palm' || nm === 'pine' || nm === 'leaf') { const key = Math.floor(x / 20) + ',' + Math.floor(z / 20); if (!this.treeGrid.has(key)) this.treeGrid.set(key, []); this.treeGrid.get(key).push([x, z, (nm === 'palm' ? 0.45 : 0.55) * s]); }
        n++;
        if (performance.now() - t0 > 6) { yield; t0 = performance.now(); }
      }
      im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; this.islandG.add(im); this.veg[nm] = n;
    }
  }
  _treeHit(x, z, r) { const gx = Math.floor(x / 20), gz = Math.floor(z / 20); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = this.treeGrid && this.treeGrid.get((gx + a) + ',' + (gz + b)); if (!L) continue; for (const t of L) { const dx = x - t[0], dz = z - t[1], d = Math.hypot(dx, dz); if (d < r + t[2]) return [t[0], t[1], t[2], dx / (d || 1), dz / (d || 1), d]; } } return null; }
  // ---------------------------------------------------------------- lagoas (água espelhada + juncos)
  _buildLagoons() {
    const r = rng(31), reeds = [];
    for (const L of this.lagoons) {
      const w = new THREE.Mesh(new THREE.CircleGeometry(L.r * 1.12, 40).rotateX(-Math.PI / 2), this.mats.lagoon); w.position.set(L.x, L.wy, L.z); w.name = 'ofr586_lagoa'; this.islandG.add(w);
      for (let k = 0; k < 40; k++) { const a = r() * Math.PI * 2, d = L.r * (1.02 + r() * 0.18); reeds.push([L.x + Math.cos(a) * d, L.z + Math.sin(a) * d]); }
    }
    const rg = merge([tint(new THREE.ConeGeometry(0.06, 1.6, 3).translate(0, 0.8, 0), 0x6f8f3a), tint(new THREE.ConeGeometry(0.06, 1.3, 3).translate(0.2, 0.65, 0.1), 0x7f9f45), tint(new THREE.ConeGeometry(0.05, 1.1, 3).translate(-0.15, 0.55, -0.12), 0x5f7f30)]);
    const im = new THREE.InstancedMesh(rg, this.mats.vc, reeds.length); const m4 = new THREE.Matrix4();
    reeds.forEach((p, i) => { m4.makeTranslation(p[0], this._T(p[0], p[1]) - 0.1, p[1]); im.setMatrixAt(i, m4); }); this.islandG.add(im);
  }

  // ---------------------------------------------------------------- animais: crocodilos, capivaras, garças, tartarugas, iguanas + pássaros
  _buildAnimals() {
    const r = rng(808), M = this.mats, lag = this.lagoons;
    const crocG = merge([tint(new THREE.BoxGeometry(0.9, 0.38, 2.4).translate(0, 0.25, 0), 0x3d4a2a), tint(new THREE.BoxGeometry(0.6, 0.3, 0.9).translate(0, 0.25, 1.55), 0x45522f), tint(new THREE.BoxGeometry(0.42, 0.16, 0.9).translate(0, 0.2, 2.35), 0x4c5a33),
      tint(new THREE.ConeGeometry(0.34, 2.2, 5).rotateX(-Math.PI / 2).translate(0, 0.22, -2.2), 0x3a4628), tint(new THREE.SphereGeometry(0.09, 5, 4).translate(0.2, 0.42, 1.75), 0xd8c84a), tint(new THREE.SphereGeometry(0.09, 5, 4).translate(-0.2, 0.42, 1.75), 0xd8c84a),
      ...[[-0.55, 0.8], [0.55, 0.8], [-0.55, -0.7], [0.55, -0.7]].map(([x, z]) => tint(new THREE.BoxGeometry(0.22, 0.18, 0.4).translate(x, 0.1, z), 0x34402a)), ...[0, 1, 2, 3].map(i => tint(new THREE.BoxGeometry(0.1, 0.12, 0.3).translate(0, 0.48, 0.9 - i * 0.55), 0x2f3a22))]);
    const capiG = merge([tint(new THREE.SphereGeometry(0.55, 8, 6).scale(1, 0.8, 1.45).translate(0, 0.62, 0), 0x8a5f3a), tint(new THREE.BoxGeometry(0.42, 0.42, 0.55).translate(0, 0.78, 0.82), 0x7d5434), tint(new THREE.BoxGeometry(0.34, 0.3, 0.2).translate(0, 0.72, 1.12), 0x5a3c25),
      ...[[-0.25, 0.45], [0.25, 0.45], [-0.25, -0.45], [0.25, -0.45]].map(([x, z]) => tint(new THREE.CylinderGeometry(0.08, 0.08, 0.4, 5).translate(x, 0.2, z), 0x5a3c25))]);
    const heronG = merge([tint(new THREE.SphereGeometry(0.28, 7, 5).scale(1, 0.9, 1.6).translate(0, 1.05, 0), 0xf6f6f2), tint(new THREE.CylinderGeometry(0.05, 0.06, 0.7, 5).rotateX(-0.5).translate(0, 1.45, 0.25), 0xf6f6f2), tint(new THREE.SphereGeometry(0.1, 6, 5).translate(0, 1.78, 0.42), 0xf6f6f2),
      tint(new THREE.ConeGeometry(0.035, 0.32, 4).rotateX(Math.PI / 2).translate(0, 1.76, 0.62), 0xe8b23a), tint(new THREE.CylinderGeometry(0.02, 0.02, 0.85, 4).translate(0.08, 0.42, 0), 0x2a2a2a), tint(new THREE.CylinderGeometry(0.02, 0.02, 0.85, 4).translate(-0.08, 0.42, 0), 0x2a2a2a)]);
    const turtleG = merge([tint(new THREE.SphereGeometry(0.45, 8, 5).scale(1, 0.45, 1.25).translate(0, 0.2, 0), 0x5b6b2f), tint(new THREE.SphereGeometry(0.13, 6, 5).translate(0, 0.16, 0.62), 0x7f8f55), ...[[-0.35, 0.3], [0.35, 0.3], [-0.35, -0.3], [0.35, -0.3]].map(([x, z]) => tint(new THREE.BoxGeometry(0.14, 0.06, 0.2).translate(x, 0.06, z), 0x7f8f55))]);
    const iguG = merge([tint(new THREE.BoxGeometry(0.22, 0.16, 0.7).translate(0, 0.14, 0), 0x5fa045), tint(new THREE.BoxGeometry(0.16, 0.14, 0.24).translate(0, 0.18, 0.46), 0x6fb052), tint(new THREE.ConeGeometry(0.08, 0.9, 4).rotateX(-Math.PI / 2).translate(0, 0.12, -0.8), 0x4f8a3a), ...[0, 1, 2, 3, 4].map(i => tint(new THREE.BoxGeometry(0.03, 0.08, 0.06).translate(0, 0.27, 0.4 - i * 0.16), 0x3f6f2f))]);
    const A = this.animals = []; const mk = (type, geo, n, place) => { const im = new THREE.InstancedMesh(geo, M.vc, n); im.name = 'ofr586_' + type; im.frustumCulled = false; this.islandG.add(im); for (let i = 0; i < n; i++) { const p = place(i); A.push({ type, im, i, x: p[0], z: p[1], h: r() * 6.28, home: [p[0], p[1]], spd: 0, t: r() * 10, L: p[2] }); } };
    const shore = (i, k) => { const L = lag[i % lag.length]; const a = r() * Math.PI * 2, d = L.r * k; return [L.x + Math.cos(a) * d, L.z + Math.sin(a) * d, L]; };
    if (lag.length) {
      mk('croc', crocG, 18, (i) => shore(i, 0.85 + r() * 0.35));
      mk('heron', heronG, 16, (i) => shore(i + 3, 1.05 + r() * 0.2));
      mk('turtle', turtleG, 14, (i) => shore(i + 5, 1.1 + r() * 0.25));
    }
    mk('capi', capiG, 26, (i) => { const L = lag[i % Math.max(1, lag.length)]; const a = r() * 6.28, d = (L ? L.r * 1.6 : 40) + r() * 40; return [(L ? L.x : -850) + Math.cos(a) * d, (L ? L.z : 3600) + Math.sin(a) * d, L]; });
    mk('iguana', iguG, 16, () => { const e = this.edges[1 + Math.floor(r() * (this.edges.length - 1))]; const [x, z, tx, tz] = this.edgeAt(e, r() * e.len); const o = (r() < 0.5 ? -1 : 1) * (RW + 4 + r() * 4); return [x - tz * o, z + tx * o, null]; });
    // pássaros em revoada sobre as lagoas e a mata
    const nb = this.low ? 28 : 48; const bodyG = tint(new THREE.SphereGeometry(0.22, 6, 4).scale(0.8, 0.7, 1.6), 0xf2f2f2);
    const wingG = tint(new THREE.BoxGeometry(1.2, 0.04, 0.45).translate(0.6, 0, 0), 0xe8e8e8);
    this.birdB = new THREE.InstancedMesh(bodyG, M.vc, nb); this.birdL = new THREE.InstancedMesh(wingG, M.vc, nb); this.birdR = new THREE.InstancedMesh(wingG, M.vc, nb);
    for (const b of [this.birdB, this.birdL, this.birdR]) { b.frustumCulled = false; this.islandG.add(b); }
    this.birds = []; for (let i = 0; i < nb; i++) { const L = lag.length ? lag[i % lag.length] : { x: -850, z: 4600, r: 60 }; this.birds.push({ cx: L.x + (r() - 0.5) * 120, cz: L.z + (r() - 0.5) * 120, R: 40 + r() * 90, y: L.wy + 22 + r() * 40, w: (0.15 + r() * 0.2) * (r() < 0.5 ? -1 : 1), a: r() * 6.28, f: r() * 6 }); }
    this.animalCount = { crocodilos: A.filter(a => a.type === 'croc').length, capivaras: A.filter(a => a.type === 'capi').length, garcas: A.filter(a => a.type === 'heron').length, tartarugas: A.filter(a => a.type === 'turtle').length, iguanas: A.filter(a => a.type === 'iguana').length, passaros: nb };
    this._updAnimals(0.016, 0, true);
  }
  _updAnimals(dt, t, force) {
    const m4 = this._m4 || (this._m4 = new THREE.Matrix4()), q = this._q || (this._q = new THREE.Quaternion()), e = this._e || (this._e = new THREE.Euler()), sc = this._sc || (this._sc = new THREE.Vector3(1, 1, 1)), pv = this._pv3 || (this._pv3 = new THREE.Vector3());
    const p = this.G.player, dirty = new Set();
    for (const a of this.animals) {
      a.t += dt; const dpl = Math.hypot(p.x - a.x, p.z - a.z);
      if (!force && dpl > 700) continue;
      const flee = dpl < (a.type === 'croc' ? 9 : 16) && a.type !== 'turtle';
      if (flee) { a.h = Math.atan2(a.x - p.x, a.z - p.z); a.spd = a.type === 'capi' ? 5 : a.type === 'heron' ? 3 : 2.2; }
      else if (a.t > 4 + (a.i % 5)) { a.t = 0; const hx = a.home[0] - a.x, hz = a.home[1] - a.z; a.h = Math.hypot(hx, hz) > 25 ? Math.atan2(hx, hz) : a.h + (Math.sin(a.i * 7.1 + t) * 1.4); a.spd = a.type === 'croc' ? 0.35 : a.type === 'heron' ? 0.25 : a.type === 'turtle' ? 0.15 : 0.6; }
      if (a.spd > 0) { const nx = a.x + Math.sin(a.h) * a.spd * dt, nz = a.z + Math.cos(a.h) * a.spd * dt; const k = this.surf(nx, nz).kind; const ok = a.type === 'croc' || a.type === 'turtle' ? k !== 'sea' : k !== 'lagoon' && k !== 'sea'; if (ok) { a.x = nx; a.z = nz; } else a.h += 2; a.spd *= Math.exp(-dt * 0.15); }
      let y = this._T(a.x, a.z); if (a.L && (a.type === 'croc' || a.type === 'turtle') && y < a.L.wy) y = a.L.wy - (a.type === 'croc' ? 0.28 : 0.12);
      e.set(0, a.h + (a.type === 'croc' ? Math.sin(t * 0.8 + a.i) * 0.08 : 0), 0); q.setFromEuler(e); m4.compose(pv.set(a.x, y, a.z), q, sc.set(1, 1, 1)); a.im.setMatrixAt(a.i, m4); dirty.add(a.im);
    }
    for (const im of dirty) im.instanceMatrix.needsUpdate = true;
    if (this.birds && (force || this.zone || this.camNear)) {
      for (let i = 0; i < this.birds.length; i++) { const b = this.birds[i]; b.a += b.w * dt; b.f += dt * 9; const x = b.cx + Math.cos(b.a) * b.R, z = b.cz + Math.sin(b.a) * b.R, y = b.y + Math.sin(b.a * 3) * 3, h = b.a + (b.w > 0 ? 0 : Math.PI) + Math.PI / 2 * (b.w > 0 ? -1 : 1) * -1;
        e.set(0, Math.atan2(-Math.sin(b.a) * Math.sign(b.w), Math.cos(b.a) * Math.sign(b.w)) , 0); q.setFromEuler(e); m4.compose(pv.set(x, y, z), q, sc.set(1, 1, 1)); this.birdB.setMatrixAt(i, m4);
        const fl = Math.sin(b.f) * 0.7; e.set(0, Math.atan2(-Math.sin(b.a) * Math.sign(b.w), Math.cos(b.a) * Math.sign(b.w)), fl); q.setFromEuler(e); m4.compose(pv, q, sc); this.birdR.setMatrixAt(i, m4);
        e.set(0, Math.atan2(-Math.sin(b.a) * Math.sign(b.w), Math.cos(b.a) * Math.sign(b.w)) + Math.PI, -fl); q.setFromEuler(e); m4.compose(pv, q, sc); this.birdL.setMatrixAt(i, m4); void h; }
      this.birdB.instanceMatrix.needsUpdate = this.birdL.instanceMatrix.needsUpdate = this.birdR.instanceMatrix.needsUpdate = true;
    }
  }
  // ---------------------------------------------------------------- quebráveis e coletáveis ao longo das pistas
  _buildBreakables() {
    const r = rng(1313), M = this.mats;
    const geos = {
      crate: merge([tint(new THREE.BoxGeometry(1.3, 1.3, 1.3).translate(0, 0.65, 0), 0xb98346), tint(new THREE.BoxGeometry(1.36, 0.16, 1.36).translate(0, 1.2, 0), 0x7a5228), tint(new THREE.BoxGeometry(1.36, 0.16, 1.36).translate(0, 0.1, 0), 0x7a5228)]),
      sign: merge([tint(new THREE.BoxGeometry(0.12, 1.6, 0.12).translate(-0.7, 0.8, 0), 0x6b4a2a), tint(new THREE.BoxGeometry(0.12, 1.6, 0.12).translate(0.7, 0.8, 0), 0x6b4a2a), tint(new THREE.BoxGeometry(1.8, 0.8, 0.08).translate(0, 1.7, 0), this.isNeon ? 0x29f0ff : 0xffd23f), tint(new THREE.BoxGeometry(1.2, 0.2, 0.1).translate(0, 1.7, 0.01), 0x1c1c1e)]),
      cone: merge([tint(new THREE.ConeGeometry(0.32, 0.9, 10).translate(0, 0.5, 0), 0xff6a1a), tint(new THREE.CylinderGeometry(0.22, 0.25, 0.12, 10).translate(0, 0.55, 0), 0xffffff), tint(new THREE.BoxGeometry(0.7, 0.06, 0.7).translate(0, 0.03, 0), 0x222222)]),
      barrel: merge([tint(new THREE.CylinderGeometry(0.42, 0.42, 1.15, 12).translate(0, 0.58, 0), this.isNeon ? 0xff3fa8 : 0x2b6cb0), tint(new THREE.CylinderGeometry(0.44, 0.44, 0.08, 12).translate(0, 0.3, 0), 0xdddddd), tint(new THREE.CylinderGeometry(0.44, 0.44, 0.08, 12).translate(0, 0.86, 0), 0xdddddd)]),
      token: merge([tint(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 18).rotateX(Math.PI / 2).translate(0, 1.4, 0), 0xffc61a), tint(new THREE.TorusGeometry(0.42, 0.06, 6, 18).translate(0, 1.4, 0.07), 0xfff0a0)]),
      trophy: merge([tint(new THREE.CylinderGeometry(0.42, 0.22, 0.6, 12).translate(0, 1.8, 0), 0xffcf3a), tint(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 8).translate(0, 1.3, 0), 0xffcf3a), tint(new THREE.BoxGeometry(0.6, 0.18, 0.6).translate(0, 1.0, 0), 0x2a2a2a), tint(new THREE.TorusGeometry(0.18, 0.04, 5, 10).rotateY(Math.PI / 2).translate(0.45, 1.85, 0), 0xffcf3a), tint(new THREE.TorusGeometry(0.18, 0.04, 5, 10).rotateY(Math.PI / 2).translate(-0.45, 1.85, 0), 0xffcf3a)]),
    };
    const list = { crate: [], sign: [], cone: [], barrel: [], token: [], trophy: [] };
    for (const e of this.edges) {
      if (e.access) continue; const L = e.len;
      const side = (type, n, o0, o1) => { for (let k = 0; k < n; k++) { const s = 30 + r() * (L - 60), [x, z, tx, tz] = this.edgeAt(e, s), o = (r() < 0.5 ? -1 : 1) * (o0 + r() * (o1 - o0)); list[type].push({ x: x - tz * o, z: z + tx * o, h: Math.atan2(tx, tz) + (r() - 0.5), e: e.id, s }); } };
      side('crate', 2, 3, 7); side('sign', 1, RW - 1.2, RW + 1.5); side('cone', 3, 2, 7.2); side('barrel', 2, 3, 7);
      for (let k = 0; k < 2; k++) { const s = 40 + r() * (L - 80); if (e.f.jump && s > e.f.jump.s - 5 && s < e.f.jump.s + 70) continue; const [x, z, tx, tz] = this.edgeAt(e, s); list.token.push({ x, z, h: Math.atan2(tx, tz), e: e.id, s }); }
      if (e.f.jump && e.id % 3 === 0) { const J = e.f.jump, s = J.s + J.kl + J.tl + J.ll + 12; const [x, z, tx, tz] = this.edgeAt(e, s); list.trophy.push({ x, z, h: Math.atan2(tx, tz), e: e.id, s }); }
    }
    this.brk = []; this.brkGrid = new Map(); this.brkIM = {};
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3(), ax = new THREE.Vector3(0, 1, 0);
    for (const type in list) {
      const L = list[type], im = new THREE.InstancedMesh(geos[type], type === 'token' || type === 'trophy' ? M.vcShiny : M.vc, L.length); im.name = 'ofr586_' + type; this.brkIM[type] = im;
      L.forEach((o, i) => { o.type = type; o.i = i; o.im = im; o.y = this.surfY(o.x, o.z); o.alive = true; o.respawn = 0; q.setFromAxisAngle(ax, o.h); m4.compose(pv.set(o.x, o.y, o.z), q, sc); im.setMatrixAt(i, m4);
        this.brk.push(o); const key = Math.floor(o.x / 40) + ',' + Math.floor(o.z / 40); if (!this.brkGrid.has(key)) this.brkGrid.set(key, []); this.brkGrid.get(key).push(o); });
      im.instanceMatrix.needsUpdate = true; this.islandG.add(im);
    }
    this.brkCount = {}; for (const t in list) this.brkCount[t] = list[t].length;
  }
  _setBrk(o) { const m4 = this._m4b || (this._m4b = new THREE.Matrix4()), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), o.h + (o.spin || 0)); m4.compose(new THREE.Vector3(o.x, o.y, o.z), q, o.alive ? new THREE.Vector3(1, 1, 1) : new THREE.Vector3(0.0001, 0.0001, 0.0001)); o.im.setMatrixAt(o.i, m4); o.im.instanceMatrix.needsUpdate = true; }
  _checkBreak(x, z, y, spd, isPlayer) {
    const L = this.brkGrid && this.brkGrid.get(Math.floor(x / 40) + ',' + Math.floor(z / 40)); if (!L) return;
    for (const o of L) { if (!o.alive) continue; const dx = o.x - x, dz = o.z - z; if (dx * dx + dz * dz > 4.4 || Math.abs(o.y - y) > 3.5) continue;
      o.alive = false; o.respawn = 90; this._setBrk(o); const B = BREAK_TYPES[o.type];
      if (!isPlayer) { this._burst(o.x, o.y + 0.8, o.z, o.type, 10); continue; }
      this.pts += B.pts; if (this.race) this.race.pts += B.pts; if (B.coll) this.stats.collects++; else this.stats.breaks++;
      this._burst(o.x, o.y + 0.8, o.z, o.type, B.coll ? 14 : 18);
      const A = this.G.audio; if (B.coll) { if (A && A.chime) A.chime(); } else if (A && A.thud) A.thud(Math.min(9, 3 + spd * 0.15));
      this._pop((B.coll ? '✨ ' : '💥 ') + B.nome.charAt(0).toUpperCase() + B.nome.slice(1) + ' +' + B.pts + ' · Pontos ' + this.pts.toLocaleString('pt-BR'));
    }
  }

  // ---------------------------------------------------------------- arquibancadas e espectadores (torcida)
  _buildStands() {
    const M = this.mats, NS = 6, PER = 36;
    const stG = merge([tint(new THREE.BoxGeometry(14, 0.5, 2).translate(0, 0.25, 0), 0x9aa3ad), tint(new THREE.BoxGeometry(14, 0.5, 2).translate(0, 0.75, -1.6), 0x8a939d), tint(new THREE.BoxGeometry(14, 0.5, 2).translate(0, 1.25, -3.2), 0x7a838d),
      tint(new THREE.BoxGeometry(14.4, 0.25, 6).translate(0, 4.6, -1.6), this.isNeon ? 0xff3fa8 : 0xd8442b), ...[-7, 7].map(x => tint(new THREE.BoxGeometry(0.2, 4.6, 0.2).translate(x, 2.3, -4.3), 0x555555)), ...[-7, 7].map(x => tint(new THREE.BoxGeometry(0.2, 4.6, 0.2).translate(x, 2.3, 1), 0x555555))]);
    this.standIM = new THREE.InstancedMesh(stG, M.vc, NS); this.standIM.name = 'ofr586_arquibancadas'; this.standIM.frustumCulled = false; this.islandG.add(this.standIM);
    const body = merge([tint(new THREE.BoxGeometry(0.42, 0.55, 0.26).translate(0, 0.95, 0), 0xffffff), tint(new THREE.BoxGeometry(0.4, 0.5, 0.26).translate(0, 0.45, 0.1), 0x34495e)]);
    const head = tint(new THREE.SphereGeometry(0.15, 8, 6).translate(0, 1.42, 0), 0xffffff);
    const arms = merge([tint(new THREE.BoxGeometry(0.1, 0.5, 0.1).translate(0.27, 0.25, 0), 0xffffff), tint(new THREE.BoxGeometry(0.1, 0.5, 0.1).translate(-0.27, 0.25, 0), 0xffffff)]);
    const n = NS * PER; this.specB = new THREE.InstancedMesh(body, M.vc, n); this.specH = new THREE.InstancedMesh(head, M.vc, n); this.specA = new THREE.InstancedMesh(arms, M.vc, n);
    for (const m of [this.specB, this.specH, this.specA]) { m.frustumCulled = false; m.name = 'ofr586_espectadores'; this.islandG.add(m); }
    const r = rng(55), c = new THREE.Color(), skins = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac, 0x6b4423];
    const shirts = this.isNeon ? [0x29f0ff, 0xff3fa8, 0xb45cff, 0x45ff9a, 0xff9a3c, 0xffffff] : [0xd8442b, 0x2b6cb0, 0xf2b134, 0x2e7d5b, 0xffffff, 0x7b3fa0, 0xff7aa8];
    this.spec = []; for (let i = 0; i < n; i++) { const sh = shirts[i % shirts.length], sk = skins[(i * 7) % skins.length]; this.specB.setColorAt(i, c.set(sh)); this.specA.setColorAt(i, c.set(sk)); this.specH.setColorAt(i, c.set(sk)); this.spec.push({ ph: r() * 6.28, sp: 4 + r() * 4, stand: Math.floor(i / PER), row: (i % PER) % 3, col: Math.floor((i % PER) / 3) }); }
    this.stands = []; for (let k = 0; k < NS; k++) this.stands.push({ x: 0, z: -1e5, y: -500, h: 0, on: false });
    // 2 arquibancadas fixas na praça da cabeceira
    this._placeStand(0, PLAZA.x - 30, PLAZA.z + 10, Math.PI / 2); this._placeStand(1, PLAZA.x + 30, PLAZA.z + 10, -Math.PI / 2);
    this._updStands(0, true);
  }
  _placeStand(k, x, z, h) { const S = this.stands[k]; S.x = x; S.z = z; S.h = h; S.y = this._T(x, z); S.on = true;
    const m4 = new THREE.Matrix4().compose(new THREE.Vector3(x, S.y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), h), new THREE.Vector3(1, 1, 1)); this.standIM.setMatrixAt(k, m4); this.standIM.instanceMatrix.needsUpdate = true; }
  _hideStand(k) { const S = this.stands[k]; S.on = false; S.y = -500; this.standIM.setMatrixAt(k, new THREE.Matrix4().makeTranslation(0, -500, 0)); this.standIM.instanceMatrix.needsUpdate = true; }
  _updStands(t, force) {
    const m4 = this._m4s || (this._m4s = new THREE.Matrix4()), q = new THREE.Quaternion(), qa = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3(), off = new THREE.Vector3();
    const p = this.G.player; let any = false; const excite = this.race && this.race.phase !== 'count' ? 1.4 : 1;
    for (let i = 0; i < this.spec.length; i++) {
      const s = this.spec[i], S = this.stands[s.stand]; if (!force && !S.on) continue; if (!force && Math.hypot(p.x - S.x, p.z - S.z) > 500) continue; any = true;
      const near = Math.hypot(p.x - S.x, p.z - S.z) < 60 ? 1.6 : 1; const j = Math.max(0, Math.sin(t * s.sp * excite + s.ph)) * 0.18 * near;
      off.set(-6.2 + s.col * 1.12 + (s.row % 2) * 0.4, 0.5 + s.row * 0.5 + j, -s.row * 1.6 - 0.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), S.h);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), S.h + Math.PI); pv.set(S.x + off.x, S.y + off.y, S.z + off.z); m4.compose(pv, q, sc); this.specB.setMatrixAt(i, m4); this.specH.setMatrixAt(i, m4);
      e.set(Math.PI + Math.sin(t * s.sp * 1.3 + s.ph) * 0.5 * near, S.h + Math.PI, 0); qa.setFromEuler(e); m4.compose(pv.set(pv.x, pv.y + 1.18, pv.z), qa, sc); this.specA.setMatrixAt(i, m4);
    }
    if (any || force) { this.specB.instanceMatrix.needsUpdate = this.specH.instanceMatrix.needsUpdate = this.specA.instanceMatrix.needsUpdate = true; }
  }
  // ---------------------------------------------------------------- portões de checkpoint, setas de curva e bloqueios (cones)
  _buildRaceProps() {
    const M = this.mats, NG2 = 60;
    this.gatePost = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 6, 0.5).translate(0, 3, 0), M.steel, NG2 * 2);
    this.gateBar = new THREE.InstancedMesh(new THREE.BoxGeometry(2 * RW + 2, 1.1, 0.25), M.banner2, NG2);
    this.chev = new THREE.InstancedMesh(merge([tint(new THREE.BoxGeometry(2.4, 1.2, 0.12).translate(0, 1.9, 0), this.isNeon ? 0x29f0ff : 0xffd23f), tint(new THREE.BoxGeometry(0.12, 1.4, 0.12).translate(0, 0.7, 0), 0x333333)]), M.vc, 60);
    this.block = new THREE.InstancedMesh(merge([tint(new THREE.ConeGeometry(0.34, 0.95, 10).translate(0, 0.5, 0), 0xff5a1a), tint(new THREE.CylinderGeometry(0.24, 0.27, 0.12, 10).translate(0, 0.55, 0), 0xffffff)]), M.vc, 200);
    this.nextRing = new THREE.Mesh(new THREE.TorusGeometry(RW + 1.5, 0.35, 8, 36), M.glow); this.nextRing.visible = false;
    for (const m of [this.gatePost, this.gateBar, this.chev, this.block]) { m.count = 0; m.frustumCulled = false; this.islandG.add(m); }
    this.islandG.add(this.nextRing);
  }
  // ---------------------------------------------------------------- partículas (lama, água, poeira, lascas, brilho)
  _buildParticles() {
    const n = this.low ? 220 : 380; this.parts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), this.mats.part, n); this.parts.frustumCulled = false; this.parts.name = 'ofr586_particulas'; this._col = new THREE.Color();
    const c = new THREE.Color(1, 1, 1), m0 = new THREE.Matrix4().makeTranslation(0, -999, 0); for (let i = 0; i < n; i++) { this.parts.setMatrixAt(i, m0); this.parts.setColorAt(i, c); }
    this.islandG.add(this.parts); this.pp = []; for (let i = 0; i < n; i++) this.pp.push({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1 }); this._pi = 0;
  }
  _emit(x, y, z, vx, vy, vz, col, s, life) { if (!this.pp) return; const P = this.pp[this._pi], i = this._pi; this._pi = (this._pi + 1) % this.pp.length; P.life = life || 0.9; P.x = x; P.y = y; P.z = z; P.vx = vx; P.vy = vy; P.vz = vz; P.s = s || 1; this.parts.setColorAt(i, this._col.set(col)); this.parts.instanceColor.needsUpdate = true; }
  _burst(x, y, z, type, n) { const cols = { crate: 0xb98346, sign: 0xffd23f, cone: 0xff6a1a, barrel: 0x2b6cb0, token: 0xffe066, trophy: 0xffcf3a, mud: 0x4a3322, water: 0xdff4ff }; for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, sp = 2 + Math.random() * 5; this._emit(x, y, z, Math.cos(a) * sp, 3 + Math.random() * 5, Math.sin(a) * sp, cols[type] || 0xffffff, 0.8 + Math.random() * 1.4, 0.8 + Math.random() * 0.6); } }
  _updParticles(dt) {
    if (!this.pp) return; const m4 = this._m4p || (this._m4p = new THREE.Matrix4()); let any = false;
    for (let i = 0; i < this.pp.length; i++) { const P = this.pp[i]; if (P.life <= 0) continue; any = true; P.life -= dt; P.vy -= 14 * dt; P.x += P.vx * dt; P.y += P.vy * dt; P.z += P.vz * dt;
      if (P.life <= 0) m4.makeTranslation(0, -999, 0); else { const s = P.s * Math.min(1, P.life * 2); m4.makeScale(s, s, s); m4.setPosition(P.x, P.y, P.z); } this.parts.setMatrixAt(i, m4); }
    if (any) this.parts.instanceMatrix.needsUpdate = true;
  }
  // ---------------------------------------------------------------- veículos dedicados
  _mxModel(v, color, num) { // moto de motocross alta (suspensão longa, rodas cravadas, para-lama alto, placas de número)
    for (const ch of v.body.children.slice()) if (!ch.isGroup || ch !== this.G.hero.g) ch.visible = false;
    const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.15 }), dark = this.mats.dark || (this.mats.dark = new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.6, metalness: 0.4 }));
    const gold = this.mats.gold || (this.mats.gold = new THREE.MeshStandardMaterial({ color: 0xd6a740, roughness: 0.25, metalness: 0.9 })), white = this.mats.white || (this.mats.white = new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.4 }));
    const tire = this.mats.tire || (this.mats.tire = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.92 })), plateM = this.mats.plateM || (this.mats.plateM = new THREE.MeshStandardMaterial({ map: this.tex.plate, roughness: 0.5 }));
    const g = new THREE.Group(); g.name = 'ofr586_mx';
    const G2 = this.geo; if (!G2.mxPaint) {
      G2.mxPaint = merge([new THREE.BoxGeometry(0.36, 0.26, 0.62).translate(0, 1.08, 0.28), new THREE.BoxGeometry(0.5, 0.28, 0.42).rotateY(0).translate(0, 1.02, 0.42), new THREE.BoxGeometry(0.3, 0.12, 0.9).rotateX(-0.28).translate(0, 1.12, -0.78), new THREE.BoxGeometry(0.06, 0.34, 0.5).translate(0.2, 0.86, -0.42), new THREE.BoxGeometry(0.06, 0.34, 0.5).translate(-0.2, 0.86, -0.42)]);
      G2.mxDark = merge([new THREE.BoxGeometry(0.12, 0.12, 1.1).rotateX(0.5).translate(0, 0.82, 0.18), new THREE.BoxGeometry(0.14, 0.1, 0.8).rotateX(-0.12).translate(0, 0.55, -0.42), new THREE.BoxGeometry(0.3, 0.1, 0.42).translate(0, 0.42, 0.08), new THREE.BoxGeometry(0.34, 0.08, 0.78).translate(0, 1.2, -0.2),
        new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8).rotateX(Math.PI / 2 - 0.3).translate(0.24, 0.92, -0.55), new THREE.BoxGeometry(0.06, 0.06, 0.24).translate(0.22, 0.48, 0), new THREE.BoxGeometry(0.06, 0.06, 0.24).translate(-0.22, 0.48, 0)]);
      G2.mxShock = new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8).rotateX(0.55).translate(0, 0.85, -0.2);
      G2.mxFork = merge([new THREE.CylinderGeometry(0.045, 0.045, 0.95, 8).rotateX(-0.42).translate(0.12, 0.88, 0.6), new THREE.CylinderGeometry(0.045, 0.045, 0.95, 8).rotateX(-0.42).translate(-0.12, 0.88, 0.6)]);
      G2.mxFront = merge([new THREE.BoxGeometry(0.26, 0.06, 0.66).rotateX(0.12).translate(0, 1.02, 0.82), new THREE.BoxGeometry(0.34, 0.3, 0.05).rotateX(-0.25).translate(0, 1.25, 0.47)]);
      G2.mxBar = merge([new THREE.CylinderGeometry(0.025, 0.025, 0.82, 6).rotateZ(Math.PI / 2).translate(0, 1.42, 0.36), new THREE.BoxGeometry(0.14, 0.08, 0.12).translate(0.38, 1.42, 0.38), new THREE.BoxGeometry(0.14, 0.08, 0.12).translate(-0.38, 1.42, 0.38), new THREE.BoxGeometry(0.14, 0.12, 0.12).translate(0, 1.3, 0.4)]);
      G2.mxPlate = new THREE.PlaneGeometry(0.3, 0.26).rotateX(-0.25).translate(0, 1.25, 0.5);
      const tor = new THREE.TorusGeometry(0.37, 0.1, 8, 22).rotateY(Math.PI / 2), kn = []; for (let a = 0; a < 26; a++) { const ang = a / 26 * Math.PI * 2; kn.push(new THREE.BoxGeometry(0.2, 0.06, 0.07).translate(0, Math.cos(ang) * 0.47, Math.sin(ang) * 0.47).rotateX(0)); }
      G2.wTire = merge([tor, ...kn]); G2.wRim = merge([new THREE.TorusGeometry(0.27, 0.025, 5, 22).rotateY(Math.PI / 2), new THREE.CylinderGeometry(0.06, 0.06, 0.18, 8).rotateZ(Math.PI / 2), ...[0, 1, 2, 3, 4, 5].map(k => new THREE.BoxGeometry(0.01, 0.54, 0.012).rotateX(k / 6 * Math.PI))]);
    }
    g.add(new THREE.Mesh(G2.mxPaint, paint), new THREE.Mesh(G2.mxDark, dark), new THREE.Mesh(G2.mxShock, gold));
    const front = new THREE.Group(); front.position.set(0, 0, 0.45); const fk = new THREE.Group(); fk.add(new THREE.Mesh(G2.mxFork, gold), new THREE.Mesh(G2.mxFront, paint), new THREE.Mesh(G2.mxBar, dark), new THREE.Mesh(G2.mxPlate, plateM)); fk.position.z = -0.45; front.add(fk);
    const wF = new THREE.Group(); wF.add(new THREE.Mesh(G2.wTire, tire), new THREE.Mesh(G2.wRim, this.mats.steel)); wF.position.set(0, 0.47, 0.29); front.add(wF);
    const wR = new THREE.Group(); wR.add(new THREE.Mesh(G2.wTire, tire), new THREE.Mesh(G2.wRim, this.mats.steel)); wR.position.set(0, 0.47, -0.74); g.add(wR, front);
    for (const s of [-1, 1]) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.28), plateM); pl.position.set(s * 0.235, 0.92, -0.42); pl.rotation.y = s * Math.PI / 2; g.add(pl); }
    v.body.add(g); v.wheels = [wR, wF]; v.front = [front]; v.mxModel = g; void num;
    v.spec = Object.assign({}, SPECS.moto, { name: 'Moto Motocross Trovão 450', max: 41, acc: 19, brake: 27, grip: 8.6, steer: 0.78, wb: 1.48, wr: 0.47, cam: 5.6, seat: [0, 0.7, -0.3], susp: 0.06 });
    v.ofr586 = 'mx'; v.ofrLift = 0.0; v.nitro586 = 1; return v;
  }
  _rider(v, col) { // piloto simples para os rivais (capacete, jaqueta, calça, botas)
    const G2 = this.geo; if (!G2.rider) G2.rider = merge([tint(new THREE.SphereGeometry(0.19, 10, 8).scale(1, 1, 1.1).translate(0, 1.95, -0.12), 0xffffff), tint(new THREE.BoxGeometry(0.22, 0.1, 0.14).translate(0, 1.92, 0.08), 0x222222), tint(new THREE.BoxGeometry(0.42, 0.56, 0.28).rotateX(0.45).translate(0, 1.55, -0.18), 0xffffff),
      tint(new THREE.BoxGeometry(0.1, 0.5, 0.1).rotateX(-1.0).translate(0.26, 1.52, 0.02), 0xffffff), tint(new THREE.BoxGeometry(0.1, 0.5, 0.1).rotateX(-1.0).translate(-0.26, 1.52, 0.02), 0xffffff), tint(new THREE.BoxGeometry(0.16, 0.5, 0.16).rotateX(1.2).translate(0.17, 1.18, -0.12), 0x2a2a2a), tint(new THREE.BoxGeometry(0.16, 0.5, 0.16).rotateX(1.2).translate(-0.17, 1.18, -0.12), 0x2a2a2a),
      tint(new THREE.BoxGeometry(0.14, 0.5, 0.18).rotateX(-0.3).translate(0.2, 0.8, 0.02), 0x111111), tint(new THREE.BoxGeometry(0.14, 0.5, 0.18).rotateX(-0.3).translate(-0.2, 0.8, 0.02), 0x111111)]);
    const m = new THREE.Mesh(G2.rider, new THREE.MeshStandardMaterial({ color: col, roughness: 0.6, vertexColors: true })); m.position.y = 0; v.mxModel.add(m); v.riderMesh = m;
  }
  _rallyKit(v, accent) { // gaiola, aerofólio alto, faróis auxiliares, snorkel, para-barros, protetor de cárter, rodas de terra
    const G2 = this.geo; if (!G2.rally) {
      G2.rally = merge([tint(new THREE.BoxGeometry(1.86, 0.06, 0.5).translate(0, 1.55, -2.05), 0x1c1c1e), tint(new THREE.BoxGeometry(0.08, 0.42, 0.08).translate(0.7, 1.3, -2.05), 0x1c1c1e), tint(new THREE.BoxGeometry(0.08, 0.42, 0.08).translate(-0.7, 1.3, -2.05), 0x1c1c1e),
        tint(new THREE.BoxGeometry(0.06, 0.32, 0.6).translate(0.93, 1.6, -2.05), 0x1c1c1e), tint(new THREE.BoxGeometry(0.06, 0.32, 0.6).translate(-0.93, 1.6, -2.05), 0x1c1c1e),
        tint(new THREE.BoxGeometry(1.1, 0.08, 0.12).translate(0, 0.98, 2.02), 0x111111), ...[-0.42, -0.14, 0.14, 0.42].map(x => tint(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 12).rotateX(Math.PI / 2).translate(x, 1.1, 2.06), 0x222222)),
        tint(new THREE.BoxGeometry(0.42, 0.14, 0.7).translate(0, 1.36, 0.1), 0x1c1c1e), tint(new THREE.BoxGeometry(1.7, 0.08, 1.2).translate(0, 0.16, 1.4), 0x7a7f86),
        ...[[-0.86, 1.45], [0.86, 1.45], [-0.86, -1.38], [0.86, -1.38]].map(([x, z]) => tint(new THREE.BoxGeometry(0.42, 0.34, 0.04).translate(x, 0.32, z - 0.45), 0x101010)),
        tint(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 6).translate(0.98, 0.95, 0.8).rotateZ(0), 0x1c1c1e), tint(new THREE.CylinderGeometry(0.035, 0.035, 1.6, 6).rotateX(Math.PI / 2).translate(0.62, 1.12, -0.4), 0x2a2a2a), tint(new THREE.CylinderGeometry(0.035, 0.035, 1.6, 6).rotateX(Math.PI / 2).translate(-0.62, 1.12, -0.4), 0x2a2a2a)]);
      G2.rallyLights = merge([-0.42, -0.14, 0.14, 0.42].map(x => new THREE.CircleGeometry(0.095, 14).translate(x, 1.1, 2.115)));
      G2.rallyStripe = new THREE.BoxGeometry(0.5, 0.012, 4.3).translate(0, 1.32, 0);
    }
    const kit = new THREE.Group(); kit.name = 'ofr586_rally';
    kit.add(new THREE.Mesh(G2.rally, this.mats.vc), new THREE.Mesh(G2.rallyLights, this.mats.lamp), new THREE.Mesh(G2.rallyStripe, new THREE.MeshStandardMaterial({ color: accent, roughness: 0.4 })));
    v.body.add(kit); v.rallyKit = kit;
    v.spec = Object.assign({}, SPECS.rc_jdm, { name: 'Rally ' + (this.isNeon ? 'Neon' : 'Solara') + ' R5 4x4', max: 46, acc: 17, brake: 30, grip: 7.8, steer: 0.62, drift: 1.1, cam: 6.6 });
    v.ofr586 = 'ra'; v.ofrLift = 0.2; v.nitro586 = 1; return v;
  }
  _newMX(color) { const v = new Vehicle('moto', this.G.scene, this.G.Q, color); this._mxModel(v, color); return v; }
  _newRally(color, accent) { const tune = { paint: color, glow: accent, spoiler: 2, kit: true, rim: 0x1c1c1e, text: 'RALLY', style: 1, accent, num: 5, livery: 1 }; let v; try { v = new Vehicle('rc_jdm', this.G.scene, this.G.Q, color, tune); } catch (e) { v = new Vehicle('rc_jdm', this.G.scene, this.G.Q, color); } this._rallyKit(v, accent); return v; }
  _playerVeh(kind) {
    const G = this.G; const key = kind === 'mx' ? 'pMX' : 'pRA';
    if (!this[key]) { const v = kind === 'mx' ? this._newMX(this.TH.mx[0]) : this._newRally(this.TH.ra[0], this.isNeon ? 0xff3fa8 : 0xffd23f); v.place(PLAZA.x + (kind === 'mx' ? 12 : -12), PLAZA.z - 20, 0); v.y = this._T(v.x, v.z); v.sync(0); v.parked = true; v.mine = false; this[key] = v; G.vehicles.push(v); }
    return this[key];
  }

  // ---------------------------------------------------------------- integração com o jogo (desvirar, descer do veículo)
  _wrapHooks() {
    const G = this.G, self = this;
    const wrap = (name) => { const prev = G[name]; if (typeof prev !== 'function' || prev._ofr586) return; const fn = function (...a) { if (self.zone) return self.reposition(); return prev.apply(this, a); }; fn._ofr586 = true; G[name] = fn; };
    this._wrapT = () => { wrap('repositionCar'); wrap('unstuck'); const B = G.bail; if (B && typeof B.tryStart === 'function' && !B.tryStart._ofr586) { const prev = B.tryStart.bind(B); const fn = (v) => { if (self.zone && v && !v.spec.air && !v.spec.boat) { self._exitVehicle(v); return true; } return prev(v); }; fn._ofr586 = true; B.tryStart = fn; } };
    this._wrapT();
  }
  _exitVehicle(v) {
    const G = this.G, p = G.player; if (v.speed > 6) { G.ui && G.ui.toast && G.ui.toast('Pare o veículo para descer', 1500); return; }
    if (this.race && v === this.race.veh) this.stopRace(true, 'Você desceu do veículo · corrida encerrada');
    const fx = Math.sin(v.h), fz = Math.cos(v.h); G.leaveCar(true);
    let x = v.x + fz * 1.8, z = v.z - fx * 1.8; if (this.deck) { x = clamp(x, BX - BHW + 0.8, BX + BHW - 0.8); }
    p.x = x; p.z = z; p.y = this.deck ? deckY(z) : this.surfY(x, z); p.h = v.h; p.vx = p.vz = p.vy = 0; p.grounded = true;
    G.hero.g.position.set(p.x, p.y, p.z); v.vx = v.vz = v.vf = 0; v.parked = true; v.sync(0);
  }
  reposition() { // 🔄 destravar na ilha/ponte: na corrida volta ao traçado na posição certa; fora, sobe na estrada mais perto
    const G = this.G, p = G.player, v = p.vehicle;
    let x = p.x, z = p.z, h = p.h;
    if (this.deck) { x = BX; }
    else if (this.race && this.race.phase === 'run') { const R = this.race, i = Math.max(0, R.pIdx); x = R.def.xs[i]; z = R.def.zs[i]; const j = Math.min(R.def.n - 1, i + 2); h = Math.atan2(R.def.xs[j] - x, R.def.zs[j] - z); }
    else { const q = this.roadQ(x, z); if (q.e >= 0) { const e = this.edges[q.e]; const r = this.edgeAt(e, q.s); x = r[0]; z = r[1]; h = Math.atan2(r[2], r[3]); if (Math.cos(h - p.h) < 0) h += Math.PI; } else { x = PLAZA.x; z = PLAZA.z; h = 0; } }
    this._place(v, x, z, h); G.ui && G.ui.toast && G.ui.toast('🔄 De volta à pista', 1400); this.stats.repos = (this.stats.repos || 0) + 1; return true;
  }
  _place(v, x, z, h) { const G = this.G, p = G.player; const y = this.deck ? deckY(z) : this.surfY(x, z);
    if (v) { v.x = x; v.z = z; v.h = h; v.y = y; v.vx = v.vz = v.vf = 0; v.yawV = 0; v.pitch = v.roll = 0; v._air = false; v.vy586 = 0; v.airVy = null; v.sync(0); }
    p.x = x; p.z = z; p.y = y; p.h = h; p.vx = p.vz = p.vy = 0; G.camYaw = h; this._camSnap = true; this.trick = null; this.combo = []; this._resetHero(v); }
  _resetHero(v) { const g = this.G.hero && this.G.hero.g; if (!g || !v || g.parent !== v.body) return; const s = v.spec.seat || [0, 0.42, -0.32]; g.position.set(s[0], s[1], s[2]); g.rotation.set(0, 0, 0); this._heroMod = false; }
  goPlaza(kind) { // atalho: praça da cabeceira (com a moto de motocross ou o carro de rally, se pedido)
    this.buildAll(); const G = this.G, p = G.player; this.deck = false;
    if (kind) { const v = this._playerVeh(kind); if (p.vehicle !== v) { if (p.vehicle) G.leaveCar(true); v.parked = false; G.enterCar(v); } this._place(v, PLAZA.x, PLAZA.z - 10, 0); }
    else { if (p.vehicle) G.leaveCar(true); this._place(null, PLAZA.x - 4, PLAZA.z - 16, 0); G.hero.g.position.set(p.x, p.y, p.z); }
    this.zone = 'ilha'; return true;
  }
  goCity() { const G = this.G, p = G.player; this.stopRace(false); this.deck = false; this.zone = null; if (G.teleport) G.teleport(DEAD_END.x, DEAD_END.z - 25, Math.PI); return true; }

  // ---------------------------------------------------------------- gancho de direção do t483 (física própria na ponte e na ilha)
  drive(dt, mx, my, input) {
    if (!this.dataReady) return false;
    const G = this.G, p = G.player, v = p.vehicle;
    if (G.bail && G.bail.mode) return false;
    if (v && (v.spec.air || v.spec.boat || v.type === 'heli' || v.type === 'plane')) { this.deck = false; return false; }
    if (!v && G.powers && (G.powers.fly || (G.jet && G.jet.airPose))) return false;
    if (!this.deck && this.inBand(p.x, p.z) && p.z > BZ0 - 8 && p.y > deckY(p.z) - 2.6 && p.y < deckY(p.z) + 3.2) { this.deck = true; this.stats.deckEnter++; }
    if (this.deck) {
      if (p.z < BZ0 - 9.5) { this.deck = false; this._leaveZone(); return false; }
      if (deckY(p.z) < 0.9 && Math.abs(p.x - BX) > halfW(p.z) + 0.4) { this.deck = false; this._leaveZone(); return false; }
      if (p.z > BZ1 - 1.5) { this.deck = false; this.stats.islandEnter++; }
    }
    const isl = !this.deck && this.inIsland(p.x, p.z);
    if (!this.deck && !isl) { if (this.zone) this._leaveZone(); return false; }
    if (!this.zone) { this._wrapT(); if (isl) this.stats.islandEnter++; }
    this.zone = this.deck ? 'ponte' : 'ilha';
    if (!this.built) this.buildAll();
    if (v) this._driveVeh(v, dt, mx, my, input); else this._driveFoot(dt, mx, my, input);
    return true;
  }
  _leaveZone() { const G = this.G, v = G.player.vehicle; this.zone = null; if (this.race) this.stopRace(false); if (v) { v.airVy = null; v._air = false; this._resetHero(v); } this._ui(false); }
  _driveFoot(dt, mx, my, input) {
    const G = this.G, p = G.player, D = G.drive; if (D && D.setDriving) D.setDriving(false);
    G.engine = null; G.skid = 0;
    const run = !!G.sprintOn || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const fx = Math.sin(G.camYaw), fz = Math.cos(G.camYaw), rx = -fz, rz = fx; let dx = fx * my + rx * mx, dz = fz * my + rz * mx; const dl = Math.hypot(dx, dz);
    const spd = (run ? 7.2 : 4.3) * Math.min(1, dl); if (dl > 0.01) { dx /= dl; dz /= dl; p.h += ad(p.h, Math.atan2(dx, dz)) * Math.min(1, dt * 10); }
    p.vx = lerp(p.vx || 0, dx * spd, Math.min(1, dt * 8)); p.vz = lerp(p.vz || 0, dz * spd, Math.min(1, dt * 8));
    let nx = p.x + p.vx * dt, nz = p.z + p.vz * dt;
    if (this.deck) { if (deckY(nz) > 0.9) nx = clamp(nx, BX - BHW + 0.4, BX + BHW - 0.4); }
    else { const k = this.surf(nx, nz).kind; if (k === 'sea' || k === 'lagoon') { nx = p.x; nz = p.z; } if (this._treeHit(nx, nz, 0.35)) { nx = p.x; nz = p.z; } }
    p.x = nx; p.z = nz; const gy = this.deck ? deckY(p.z) : this.surfY(p.x, p.z);
    if ((this.keys.has('Space') || input.jump) && p.grounded !== false && (p.vy || 0) <= 0) { p.vy = 6.2; p.grounded = false; }
    if (p.grounded === false) { p.vy = (p.vy || 0) - 17 * dt; p.y += p.vy * dt; if (p.y <= gy) { p.y = gy; p.vy = 0; p.grounded = true; } } else { p.y = gy; p.vy = 0; p.grounded = true; }
    const hero = G.hero; hero.g.position.set(p.x, p.y, p.z); hero.g.rotation.set(0, p.h, 0);
    const sp = Math.hypot(p.vx, p.vz); hero.pose(!p.grounded ? 'jump' : sp > 0.3 ? 'walk' : 'idle', sp > 5.2 ? 0.95 : 0.6 * Math.min(1, sp / 4.2), dt);
  }
  _driveVeh(v, dt, mx, my, input) {
    const G = this.G, p = G.player, D = G.drive, touch = !!G.touch;
    let steer = mx, thr = my, hb = this.keys.has('Space') || !!input.hb, nitro = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('KeyN') || !!input.nitro;
    if (touch && D && D.setDriving) { D.setDriving(true, v); if (D.tick) D.tick(dt); const d = D.input ? D.input() : null; if (d) { steer = d.x; thr = d.y; hb = hb || !!d.hb; nitro = nitro || !!d.nitro; if (d.hardBrake || d.reverse) thr = Math.min(thr, -0.6); } }
    else if (input.stick) { steer = Math.sign(mx) * Math.min(1, Math.abs(mx) * 1.25) ** 1.4; thr = Math.abs(my) < 0.18 ? 0 : my; }
    if (this.auto) { const a = this._autopilot(v); steer = a.x; thr = a.y; hb = false; nitro = !!a.n; }
    const R = this.race; if (R && R.phase === 'count' && v === R.veh) { thr = 0; v.vx = v.vz = v.vf = 0; }
    if (this._stunT > 0) { this._stunT -= dt; thr = Math.min(thr, 0); }
    if (this._trickReq) { this._startTrick(v, this._trickReq); this._trickReq = null; }
    const F = 1 / 60; v._acc586 = (v._acc586 || 0) + dt; let n = 0, imp = 0;
    while (v._acc586 >= F && n < 3) { imp = Math.max(imp, this._phys(v, { x: steer, y: thr, hb, nitro }, F, true)); v._acc586 -= F; n++; }
    if (n >= 3) v._acc586 = 0;
    v.airVy = null; v.boosting = !!v._boost; v.nStage = v._boost ? 1 : 0; v.nitro = v.nitro586 != null ? v.nitro586 : v.nitro;
    if (R && R.phase === 'count') v.rpm = lerp(v.rpm || 0, Math.max(0.12, my) * 0.85, Math.min(1, dt * 6));
    v.sync(dt);
    this._trickVisual(v, dt);
    p.x = v.x; p.z = v.z; p.y = v.y; p.h = v.h;
    const pose = this.trick && (this.trick.id === 'heel' || this.trick.id === 'nohander') ? 'jump' : this.trick && this.trick.id === 'superman' ? 'idle' : 'drive';
    G.hero.pose(pose, 0, dt);
    G.engine = { type: v.type, rpm: v.rpm || 0, thr: Math.max(0, thr) }; G.skid = !v._air && (v.drift || 0) > 4 && v._kind !== 'deck' ? v.drift : 0;
    if (imp > 3) { const A = G.audio; if (A && A.thud) A.thud(imp); if (G.shake) G.shake(Math.min(0.6, imp * 0.05)); }
    this._fx(v, dt, true);
    this._checkBreak(v.x, v.z, v.y, v.speed, true);
  }
  _phys(v, inp, dt, isPlayer) { // física off-road: terra, grama, lama, poças (aquaplanagem), areia, morros, rampas e voo
    const sp = v.spec, bike = v.type === 'moto', ofr = !!v.ofr586, onDeck = isPlayer && this.deck;
    const fx = Math.sin(v.h), fz = Math.cos(v.h), rx = -fz, rz = fx;
    let vf = v.vx * fx + v.vz * fz, vl = v.vx * rx + v.vz * rz;
    const S = this.surf(v.x, v.z, onDeck); const kind = S.kind; v._kind = kind; const K = SURF[kind] || SURF.grass;
    let grip = K.grip, drag = K.drag, mxK = K.max;
    if (ofr && kind !== 'deck' && kind !== 'plaza') { grip = Math.min(1.05, grip * 1.2 + 0.05); mxK = Math.min(1, mxK + (kind === 'mud' ? 0.17 : 0.12)); drag *= 0.55; }
    else if (!ofr && (kind === 'mud' || kind === 'grass' || kind === 'sand') && !sp.offroad) { grip *= 0.85; mxK *= 0.9; }
    let aqua = false; if (kind === 'water' && Math.abs(vf) > 24) { grip *= 0.42; aqua = true; }
    v._aqua = aqua; if (aqua && isPlayer) this.stats.aqua += dt;
    const boost = !!(inp.nitro && (v.nitro586 || 0) > 0.02 && inp.y > 0.05 && vf > 1); v._boost = boost;
    if (v.nitro586 != null) v.nitro586 = boost ? Math.max(0, v.nitro586 - dt / 4.2) : Math.min(1, v.nitro586 + dt / 26);
    const max = sp.max * mxK * (boost ? 1.24 : 1), acc = sp.acc * (boost ? 1.6 : 1) * (kind === 'mud' && !ofr ? 0.6 : 1);
    let imp = 0;
    if (!v._air) {
      const thr = inp.y;
      if (thr > 0.05) { if (vf < -0.5) vf = Math.min(0, vf + sp.brake * dt); else vf += acc * thr * Math.max(0, 1 - (vf / max) ** 2) * dt; }
      else if (thr < -0.05) { if (vf > 0.35) vf = Math.max(0, vf - sp.brake * -thr * dt); else vf = Math.max(-Math.max(9, max * 0.3), vf - sp.acc * 0.7 * -thr * dt); }
      else { const c = 2.2 * dt; vf = Math.abs(vf) < c ? 0 : vf - Math.sign(vf) * c; }
      if (vf > max) vf = lerp(vf, max, dt * 2.2);
      vf -= vf * drag * dt * (Math.abs(vf) > 4 ? 1 : 0.4);
      const yF = this.surfY(v.x + fx * sp.wb * 0.5, v.z + fz * sp.wb * 0.5, onDeck), yB = this.surfY(v.x - fx * sp.wb * 0.5, v.z - fz * sp.wb * 0.5, onDeck);
      const slope = clamp((yF - yB) / sp.wb, -0.9, 0.9); vf -= 9.8 * slope * 0.92 * dt; v._slope = slope;
      v.steer = lerp(v.steer || 0, inp.x, Math.min(1, dt * 9));
      const ang = v.steer * sp.steer / (1 + Math.abs(vf) * 0.035); let yaw = vf * Math.tan(ang) / sp.wb;
      let gk = grip; if (inp.hb) { gk *= bike ? 0.55 : 0.32; yaw *= 1.32; }
      v.yawV = lerp(v.yawV ?? yaw, yaw, Math.min(1, dt * (gk < 0.6 ? 4 : 8)));
      const wx = fx * vf + rx * vl, wz = fz * vf + rz * vl; v.h -= v.yawV * dt;
      const nfx = Math.sin(v.h), nfz = Math.cos(v.h); vf = wx * nfx + wz * nfz; vl = wx * -nfz + wz * nfx;
      const vl0 = vl; vl *= Math.exp(-sp.grip * gk * dt); vf -= Math.sign(vf) * Math.min(Math.abs(vf), Math.abs(vl0 - vl) * 0.1);
      v.drift = Math.abs(vl); v.pitchT = Math.atan2(yB - yF, sp.wb);
      const nfx2 = Math.sin(v.h), nfz2 = Math.cos(v.h); v.vx = nfx2 * vf - nfz2 * vl; v.vz = nfz2 * vf + nfx2 * vl;
      if (!bike) { const yL = this.surfY(v.x - nfz2 * 0.9, v.z + nfx2 * 0.9, onDeck), yR = this.surfY(v.x + nfz2 * 0.9, v.z - nfx2 * 0.9, onDeck); v.rollT = clamp(Math.atan2(yL - yR, 1.8) * 0.8 + clamp(v.yawV * vf, -25, 25) * 0.008, -0.4, 0.4); }
      else v.rollT = clamp(-v.yawV * Math.abs(vf) * 0.03, -0.6, 0.6);
    } else { v.h -= (inp.x || 0) * 0.5 * dt; v.pitchT = clamp(-(v.vy586 || 0) * 0.02, -0.35, 0.35); v.rollT = bike ? 0 : v.rollT * 0.98; }
    v.vf = v.vx * Math.sin(v.h) + v.vz * Math.cos(v.h);
    const px = v.x, pz = v.z; v.x += v.vx * dt; v.z += v.vz * dt;
    if (onDeck) { const hw = halfW(v.z) - (bike ? 0.6 : 1.05), off = v.x - BX; if (deckY(v.z) > 0.9 && Math.abs(off) > hw) { v.x = BX + Math.sign(off) * hw; imp = Math.abs(v.vx) * 0.5; v.vx *= -0.15; v.vz *= 0.97; } }
    else {
      const k2 = this.surf(v.x, v.z, false).kind;
      if (k2 === 'sea' || k2 === 'lagoon') { v.x = px; v.z = pz; imp = Math.hypot(v.vx, v.vz) * 0.4; v.vx *= -0.2; v.vz *= -0.2; if (isPlayer && !this._seaTip) { this._seaTip = 4; this._pop(k2 === 'sea' ? '🌊 Água funda — volte para a terra' : '🐊 Lagoa funda (e com crocodilos!) — contorne pela margem'); } }
      const th = isPlayer && !v._air ? this._treeHit(v.x, v.z, bike ? 0.5 : 1.0) : null;
      if (th) { const pen = (bike ? 0.5 : 1.0) + th[2] - th[5]; v.x += th[3] * pen; v.z += th[4] * pen; const vn = v.vx * th[3] + v.vz * th[4]; if (vn < 0) { v.vx -= th[3] * vn * 1.5; v.vz -= th[4] * vn * 1.5; imp = Math.max(imp, -vn); } v.vx *= 0.7; v.vz *= 0.7; this.stats.treeHits++; }
    }
    // vertical: chão, decolagem nas rampas/ondulações e pouso
    const gy = onDeck ? deckY(v.z) : this.surfY(v.x, v.z, false);
    if (!v._air) {
      const vy = v.vy586 || 0, ny = v.y + (vy - 42 * dt) * dt; // pneus e suspensão seguram no chão nas lombadas; só decola em rampa/ondulação forte
      if (ny > gy + 0.06 && vy > 1.5) { v._air = true; v.y = ny; v.airT = 0; v.airMax = 0; v.vy586 = Math.min(vy, 13.5); /* saída de rampa realista: ~1,6 s no ar */ }
      else { v.vy586 = clamp((gy - v.y) / dt, -28, 28); v.y = gy; }
    }
    if (v._air) {
      v.vy586 -= 17 * dt; v.y += v.vy586 * dt; v.airT += dt; v.airMax = Math.max(v.airMax || 0, v.y - gy);
      if (v.y <= gy) { const lv = -v.vy586; v.y = gy; v._air = false; v.vy586 = 0; if (lv > 15) imp = Math.max(imp, (lv - 12) * 0.6); this._onLand(v, lv, isPlayer); }
    }
    if (isPlayer && !v._air && !onDeck && this._lastKind !== kind) { this._lastKind = kind; }
    v.pitch = lerp(v.pitch || 0, v.pitchT || 0, Math.min(1, dt * 9)); v.roll = lerp(v.roll || 0, v.rollT || 0, Math.min(1, dt * 7));
    v.spin = (v.spin || 0) + vf * dt / (sp.wr || 0.4); v.rpm = clamp(Math.abs(vf) / sp.max, 0, 1);
    v.bob = (v.ofrLift || 0) + (kind === 'dirt' || kind === 'mud' || kind === 'grass' ? Math.sin(performance.now() * 0.03) * 0.01 * Math.min(1, Math.abs(vf) / 15) : 0);
    return imp;
  }
  _onLand(v, lv, isPlayer) {
    if (!isPlayer) return; const air = v.airT || 0; this.stats.jumps += air > 0.45 ? 1 : 0; this.stats.maxAir = Math.max(this.stats.maxAir, v.airMax || 0); this.stats.maxAirT = Math.max(this.stats.maxAirT || 0, air);
    const T = this.trick; let fail = false;
    if (T) { const pr = T.t / T.dur; if (pr >= 0.82) { this.combo.push(T); } else fail = true; this.trick = null; }
    if (fail) { this.stats.tricksFail++; this._stunT = 1.3; v.vx *= 0.25; v.vz *= 0.25; this.combo = []; this._resetHero(v); this._pop('💥 Queda! A manobra não terminou antes do pouso'); this._burst(v.x, v.y + 0.5, v.z, v._kind === 'mud' ? 'mud' : 'crate', 12); return; }
    if (this.combo.length) {
      let pts = 0, nit = 0; const names = []; for (const c of this.combo) { const d = TRICKS.find(t => t.id === c.id); pts += d.pts; nit += d.nitro; names.push(d.nome); this.stats.tricksOk[c.id] = (this.stats.tricksOk[c.id] || 0) + 1; }
      const mult = 1 + (this.combo.length - 1) * 0.25; pts = Math.round(pts * mult); this.pts += pts; if (this.race) this.race.pts += pts; v.nitro586 = Math.min(1, (v.nitro586 || 0) + nit);
      const G = this.G; if (G.ui && G.ui.big) G.ui.big(names.join(' + ') + '!'); this._pop('✅ Pouso perfeito: ' + names.join(' + ') + ' +' + pts.toLocaleString('pt-BR') + ' pts' + (mult > 1 ? ' (combo x' + mult.toFixed(2) + ')' : '') + ' · nitro +' + Math.round(nit * 100) + '%');
      this.combo = []; this.lastTrickOk = names.slice(); this._cheer();
    }
    this._resetHero(v);
    if (lv > 6) { const k = v._kind; if (k === 'mud') this._spray(v, 'mud', 16); else if (k === 'water') this._spray(v, 'water', 16); else this._spray(v, 'dust', 8); }
  }
  _startTrick(v, id) {
    if (!v || v.ofr586 !== 'mx') { if (id && this.zone) this._pop('As manobras no ar são da moto de motocross 🏍️'); return false; }
    if (!v._air) { this._pop('Manobras só no ar: acelere numa rampa e toque durante o salto'); return false; }
    if (this.trick) return false; const d = TRICKS.find(t => t.id === id); if (!d) return false;
    this.trick = { id, t: 0, dur: d.dur }; this.stats.trickStarts = (this.stats.trickStarts || 0) + 1; return true;
  }
  _trickVisual(v, dt) {
    const T = this.trick, g = this.G.hero && this.G.hero.g;
    if (v.mxModel) { v.body.position.z = 0; v.body.rotation.y = 0; }
    if (!T) { if (this._heroMod) this._resetHero(v); return; }
    T.t += dt; const pr = T.t / T.dur, b = bell(pr), s = v.spec.seat || [0, 0.7, -0.3];
    if (g && g.parent === v.body) { g.position.set(s[0], s[1], s[2]); g.rotation.set(0, 0, 0); this._heroMod = true; }
    if (T.id === 'backflip') { const a = -Math.PI * 2 * ease(pr); v.body.rotation.x = v.pitch + a; v.body.position.y = v.bob + 0.85 - 0.85 * Math.cos(a); v.body.position.z = -0.85 * Math.sin(a); this._lastRot = a; }
    else if (T.id === 'superman') { if (g) { g.rotation.x = -1.35 * b; g.position.z = s[2] - 0.6 * b; g.position.y = s[1] + 0.38 * b; } }
    else if (T.id === 'whip') { v.body.rotation.z = v.roll + 1.05 * b; v.body.rotation.y = 0.5 * b; }
    else if (T.id === 'heel') { if (g) { g.position.y = s[1] + 0.42 * b; g.rotation.x = 0.25 * b; } }
    else if (T.id === 'nohander') { if (g) { g.position.y = s[1] + 0.26 * b; g.rotation.x = -0.42 * b; } }
    T.maxB = Math.max(T.maxB || 0, b);
    if (pr >= 1) { this.combo.push(T); this.trick = null; v.body.rotation.set(v.pitch, 0, v.roll); v.body.position.set(0, v.bob, 0); if (g) this._resetHero(v); this._pop(TRICKS.find(t => t.id === T.id).em + ' ' + TRICKS.find(t => t.id === T.id).nome + ' completo — pouse para pontuar!'); }
  }

  // ---------------------------------------------------------------- piloto automático (testes e "demonstração")
  _autopilot(v) {
    const A = this.auto; let tx, tz, vT = 30;
    if (A.mode === 'bridge') { tx = BX; tz = v.z + 30; vT = A.v || 38; }
    else if (A.mode === 'edge') { const e = this.edges[A.e]; const q = this.roadQ(v.x, v.z); const s = (q.e === A.e ? q.s : A.s0) + (A.dir > 0 ? 1 : -1) * (14 + v.speed * 0.5); const r = this.edgeAt(e, s); tx = r[0]; tz = r[1]; vT = A.v || 30; }
    else { const R = this.race || A.R; if (!R) return { x: 0, y: 0 }; const D = R.def; const i = Math.min(D.n - 1, R.pIdx + Math.round((12 + v.speed * 0.55) / 4)); const j = D.loop ? (R.pIdx + Math.round((12 + v.speed * 0.55) / 4)) % D.n : i; tx = D.xs[j]; tz = D.zs[j];
      let vm = 99; for (let k = 0; k < 14; k++) { const q2 = D.loop ? (R.pIdx + k) % D.n : Math.min(D.n - 1, R.pIdx + k); vm = Math.min(vm, D.vmax[q2]); } vT = Math.min(A.v || 34, vm * (v.ofr586 === 'mx' ? 0.95 : 1)); }
    const hd = Math.atan2(tx - v.x, tz - v.z), d = ad(v.h, hd); const x = clamp(-d * 2.4, -1, 1);
    const sp = v.vf || 0; const y = sp < vT ? 1 : sp > vT + 3 ? -0.6 : 0.2;
    return { x, y, n: !!A.nitro && Math.abs(d) < 0.2 };
  }
  // ---------------------------------------------------------------- efeitos: respingos de lama e água, poeira, aquaplanagem
  _spray(v, type, n) { const col = type === 'mud' ? 0x4a3322 : type === 'water' ? 0xe6f6ff : 0xc9ad80; const bx = v.x - Math.sin(v.h) * 0.9, bz = v.z - Math.cos(v.h) * 0.9;
    for (let k = 0; k < n; k++) this._emit(bx + (Math.random() - 0.5), v.y + 0.3, bz + (Math.random() - 0.5), -Math.sin(v.h) * (2 + Math.random() * 3) + (Math.random() - 0.5) * 3, 2 + Math.random() * (type === 'water' ? 5 : 4), -Math.cos(v.h) * (2 + Math.random() * 3) + (Math.random() - 0.5) * 3, col, type === 'dust' ? 1.6 : 0.8 + Math.random(), type === 'dust' ? 0.7 : 0.9); }
  _fx(v, dt, isPlayer) {
    const sp = v.speed, k = v._kind; v._fxT = (v._fxT || 0) - dt; if (v._air || sp < 3 || v._fxT > 0) return; v._fxT = 0.05;
    if (k === 'mud') { this._spray(v, 'mud', 3); if (isPlayer) { this.stats.mudSprays++; this.stats.mudTime += 0.05; } }
    else if (k === 'water') { this._spray(v, 'water', 4); if (isPlayer) { this.stats.splashes++; const B = this.G.breaks; if (B && B.splash && Math.random() < 0.5) B.splash(v.x, v.y, v.z, v.vx, v.vz, 4); const A = this.G.audio; if (A && A.water && Math.random() < 0.3) A.water(0.1); if (v._aqua && !this._aquaTip) { this._aquaTip = 6; this._pop('💦 Aquaplanagem! Alivie o acelerador na poça'); } } }
    else if ((k === 'dirt' || k === 'sand') && sp > 16 && Math.random() < 0.5) this._spray(v, 'dust', 1);
  }
  // ---------------------------------------------------------------- corridas
  list(kind) { return (kind === 'mx' ? this.mx : this.ra) || []; }
  startRace(kind, idx, opts = {}) {
    this.buildAll(); const G = this.G, p = G.player; const def = this.list(kind)[idx]; if (!def) return false;
    this.stopRace(false); this._closeMenu();
    const v = this._playerVeh(kind); if (p.vehicle !== v) { if (p.vehicle) G.leaveCar(true); v.parked = false; G.enterCar(v); }
    this.deck = false; this.zone = 'ilha';
    const grid = (k) => { const s = 6 + Math.floor(k / 2) * 9, lane = (k % 2 ? -1 : 1) * 3.2, i = Math.max(0, Math.round((def.loop ? def.len - s : 0) / 4) - (def.loop ? 0 : 0)); let x, z, h; if (def.loop) { const ii = ((Math.round((def.len - s) / 4)) % def.n + def.n) % def.n, jj = (ii + 2) % def.n; x = def.xs[ii]; z = def.zs[ii]; h = Math.atan2(def.xs[jj] - x, def.zs[jj] - z); } else { const ii = 0, jj = 2; x = def.xs[ii] - Math.sin(Math.atan2(def.xs[jj] - def.xs[ii], def.zs[jj] - def.zs[ii])) * (s - 6); z = def.zs[ii] - Math.cos(Math.atan2(def.xs[jj] - def.xs[ii], def.zs[jj] - def.zs[ii])) * (s - 6); h = Math.atan2(def.xs[jj] - def.xs[ii], def.zs[jj] - def.zs[ii]); } void i; return [x + Math.cos(h) * lane, z - Math.sin(h) * lane, h, -(s - 6)]; };
    const g0 = grid(0); this._place(v, g0[0], g0[1], g0[2]); v.nitro586 = 1;
    const total = def.len * def.laps, ncp = Math.max(6, Math.round(total / 230)); const cps = []; for (let k = 1; k <= ncp; k++) { const s = total * k / ncp, i = Math.round((s % (def.len + 1e-6)) / 4) % def.n; cps.push({ s, i: Math.min(def.n - 1, i), x: def.xs[Math.min(def.n - 1, i)], z: def.zs[Math.min(def.n - 1, i)] }); }
    if (!def.loop) { const c = cps[cps.length - 1]; c.i = def.n - 1; c.x = def.xs[def.n - 1]; c.z = def.zs[def.n - 1]; } else { const c = cps[cps.length - 1]; c.i = 0; c.x = def.xs[0]; c.z = def.zs[0]; }
    const ai = []; const cols = kind === 'mx' ? this.TH.mx : this.TH.ra; const names = kind === 'mx' ? RIVALS_MX : RIVALS_RA;
    for (let k = 1; k <= 5; k++) { const gk = grid(k); let av = null; if (!opts.headless) { av = kind === 'mx' ? this._newMX(cols[k % cols.length]) : this._newRally(cols[k % cols.length], 0xffffff); av.npc = true; if (kind === 'mx') this._rider(av, this.TH.rider[k % this.TH.rider.length]); av.place(gk[0], gk[1], gk[2]); av.y = this.surfY(gk[0], gk[1]); av.sync(0); }
      ai.push({ v: av, name: names[(idx + k) % names.length], s: gk[3], lane: (k % 2 ? -1 : 1) * 3.2 * (0.6 + 0.4 * ((k * 37) % 5) / 4), spd: 0, skill: 0.86 + ((idx * 7 + k * 13) % 10) / 100, y: this.surfY(gk[0], gk[1]), vy: 0, air: false, done: false, ft: 0, x: gk[0], z: gk[1], h: gk[2], whip: 0 }); }
    const R = this.race = { def, kind, idx, veh: v, ai, cps, cpi: 0, total, laps: def.laps, phase: 'count', countT: opts.headless ? 0 : 3.2, t: 0, pIdx: 0, pts: 0, pos: 0, offT: 0, stillT: 0, headless: !!opts.headless, money0: G.save ? G.save.money : 0 };
    if (opts.headless) R.phase = 'run';
    if (!opts.headless) { this._raceProps(def); this._ui(true); this._camSnap = true; if (G.ui && G.ui.toast) G.ui.toast('🏁 ' + def.nome + ' · ' + (def.len / 1000).toFixed(1).replace('.', ',') + ' km' + (def.laps > 1 ? ' · ' + def.laps + ' voltas' : '') + (kind === 'mx' ? ' · manobras: teclas 1-5 ou botões no ar' : ' · tração 4x4: cuidado com lama e poças'), 3600); }
    this.stats.races++; return true;
  }
  stopRace(done, msg) { const R = this.race; if (!R) return; for (const a of R.ai) if (a.v) a.v.dispose(this.G.scene); this.race = null; this._clearProps(); if (msg && this.G.ui && this.G.ui.toast) this.G.ui.toast(msg, 2200); this._ui(!!this.zone); void done; }
  _raceProps(def) {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), ax = new THREE.Vector3(0, 1, 0), pv = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
    const R = this.race; let n = 0, nb = 0;
    for (const cp of R.cps.slice(0, 60)) { const i = Math.min(def.n - 1, Math.round((cp.s % def.len) / 4)), j = Math.min(def.n - 1, i + 1), h = Math.atan2(def.xs[j] - def.xs[Math.max(0, j - 2)], def.zs[j] - def.zs[Math.max(0, j - 2)]);
      const y = this.surfY(cp.x, cp.z); q.setFromAxisAngle(ax, h); for (const s of [-1, 1]) { m4.compose(pv.set(cp.x + Math.cos(h) * s * (RW + 0.8), this.surfY(cp.x + Math.cos(h) * s * (RW + 0.8), cp.z - Math.sin(h) * s * (RW + 0.8)), cp.z - Math.sin(h) * s * (RW + 0.8)), q, sc); this.gatePost.setMatrixAt(n * 2 + (s > 0 ? 1 : 0), m4); }
      m4.compose(pv.set(cp.x, y + 5.6, cp.z), q, sc); this.gateBar.setMatrixAt(n, m4); n++; }
    this.gatePost.count = n * 2; this.gateBar.count = n; this.gatePost.instanceMatrix.needsUpdate = this.gateBar.instanceMatrix.needsUpdate = true;
    // setas nas curvas fortes (lado de fora)
    let nc = 0; for (let i = 6; i < def.n - 6 && nc < 60; i += 3) { const h0 = Math.atan2(def.xs[i] - def.xs[i - 5], def.zs[i] - def.zs[i - 5]), h1 = Math.atan2(def.xs[i + 5] - def.xs[i], def.zs[i + 5] - def.zs[i]), dd = ad(h0, h1); if (Math.abs(dd) < 0.32) continue;
      const o = (dd > 0 ? -1 : 1) * (RW + 2.5), x = def.xs[i] + Math.cos(h0) * o, z = def.zs[i] - Math.sin(h0) * o; q.setFromAxisAngle(ax, h0 + Math.PI); m4.compose(pv.set(x, this.surfY(x, z), z), q, sc); this.chev.setMatrixAt(nc++, m4); i += 9; }
    this.chev.count = nc; this.chev.instanceMatrix.needsUpdate = true;
    // bloqueios de cones nas saídas que não fazem parte do traçado
    const onR = new Set(); for (let k = 0; k < def.nodes.length - 1; k++) { onR.add(def.nodes[k] + '-' + def.nodes[k + 1]); onR.add(def.nodes[k + 1] + '-' + def.nodes[k]); }
    for (const nd of new Set(def.nodes)) for (const nb2 of this.adj[nd]) { if (onR.has(nd + '-' + nb2) || nb >= 196) continue; const e = this.edges[this.ekey.get(nd + '-' + nb2)], s = e.a === nd ? 24 : e.len - 24; const [x, z, tx, tz] = this.edgeAt(e, s);
      for (let c = -3; c <= 3; c++) { const X = x - tz * c * 2.4, Z = z + tx * c * 2.4; m4.compose(pv.set(X, this.surfY(X, Z), Z), q.identity(), sc); this.block.setMatrixAt(nb++, m4); } }
    this.block.count = nb; this.block.instanceMatrix.needsUpdate = true; this.blockCount = nb;
    // arquibancadas: largada/chegada e pontos de destaque (rampas no motocross, lama/poças no rally)
    const spots = [0]; const hl = []; for (let i = 10; i < def.n - 10; i += 2) { const q2 = this.roadQ(def.xs[i], def.zs[i]); if (q2.e < 0) continue; const f = this.edges[q2.e].f; if (def.kind === 'mx' && f.jump && Math.abs(q2.s - f.jump.s - f.jump.kl) < 6) hl.push(i); if (def.kind === 'ra' && ((f.mud && q2.s > f.mud[0] && q2.s < f.mud[1]) || f.puddles.some(p => Math.abs(p.s - q2.s) < 4))) hl.push(i); }
    for (const i of hl) if (spots.length < 4 && spots.every(s => Math.abs(s - i) > 60)) spots.push(i);
    for (let k = 2; k < 6; k++) this._hideStand(k);
    spots.forEach((i, k) => { const j = Math.min(def.n - 1, i + 2), h = Math.atan2(def.xs[j] - def.xs[i], def.zs[j] - def.zs[i]), o = (k % 2 ? -1 : 1) * (RW + 9); const x = def.xs[i] + Math.cos(h) * o, z = def.zs[i] - Math.sin(h) * o; if (this._treeHit(x, z, 6)) { /* árvore no caminho: tudo bem, a torcida fica à frente */ } this._placeStand(2 + k, x, z, h + (o > 0 ? Math.PI / 2 : -Math.PI / 2)); });
    this.raceStands = spots.length;
  }
  _clearProps() { if (!this.gatePost) return; this.gatePost.count = this.gateBar.count = this.chev.count = this.block.count = 0; this.nextRing.visible = false; for (let k = 2; k < 6; k++) this._hideStand(k); }
  _raceStep(dt) {
    const R = this.race; if (!R) return; const G = this.G, v = R.veh, D = R.def;
    if (R.phase === 'count') { const before = Math.ceil(R.countT); R.countT -= dt; const after = Math.ceil(R.countT); if (after !== before && G.ui && G.ui.big) G.ui.big(after > 0 ? String(after) : 'VAI!'); if (R.countT <= 0) R.phase = 'run'; this._aiStep(R, 0); return; }
    if (R.phase !== 'run') { this._aiStep(R, dt); return; }
    R.t += dt;
    // progresso do jogador no traçado
    let best = 1e9, bi = R.pIdx; const cpI = R.cps[Math.min(R.cpi, R.cps.length - 1)].i; for (let k = -6; k <= 40; k++) { let i = R.pIdx + k; if (D.loop) i = (i + D.n) % D.n; else if (i < 0 || i >= D.n) continue; if (k > 0 && (D.loop ? ((i - cpI + D.n) % D.n) === 12 : i > cpI + 12)) break; /* nunca pula o próximo checkpoint */ const d = (D.xs[i] - v.x) ** 2 + (D.zs[i] - v.z) ** 2; if (d < best) { best = d; bi = i; } } R.pIdx = bi; R.offD = Math.sqrt(best);
    const cp = R.cps[R.cpi]; if (cp && Math.hypot(cp.x - v.x, cp.z - v.z) < RW + 13) { R.cpi++; const A = G.audio; if (A && A.chime) A.chime(); if (R.cpi >= R.cps.length) return this._finish(R); }
    // fora do traçado ou parado por muito tempo: volta para a pista na posição certa
    R.offT = R.offD > 45 ? R.offT + dt : 0; R.stillT = v.speed < 1.2 && !v._air ? R.stillT + dt : 0;
    if (R.offT > 7 || R.stillT > 4.5) { R.offT = R.stillT = 0; if (R.headless) { const i = R.pIdx, j = Math.min(D.n - 1, i + 2); v.x = D.xs[i]; v.z = D.zs[i]; v.h = Math.atan2(D.xs[j] - v.x, D.zs[j] - v.z); v.y = this.surfY(v.x, v.z); v.vx = v.vz = v.vf = 0; v._air = false; v.vy586 = 0; this.stats.repos = (this.stats.repos || 0) + 1; } else this.reposition(); }
    this._aiStep(R, dt);
    const prev = R.cpi ? R.cps[R.cpi - 1].s : 0, nxt = R.cps[R.cpi], seg = nxt.s - prev; R.prog = prev + clamp(seg - Math.hypot(nxt.x - v.x, nxt.z - v.z), 0, seg);
    R.pos = 1 + R.ai.filter(a => a.done || a.s > R.prog).length;
  }
  _aiStep(R, dt) {
    const D = R.def, cam = this.G.camera;
    for (const a of R.ai) {
      if (dt > 0 && R.phase === 'run') {
        if (a.done) a.spd = Math.max(0, a.spd - 12 * dt);
        else { const i = ((Math.round(Math.max(0, a.s) / 4) % D.n) + D.n) % D.n; let vm = 99; for (let k = 0; k < 10; k++) vm = Math.min(vm, D.vmax[D.loop ? (i + k) % D.n : Math.min(D.n - 1, i + k)]); const S = this.surf(a.x, a.z); const kf = S.kind === 'mud' ? 0.62 : S.kind === 'water' ? 0.85 : S.kind === 'grass' ? 0.8 : 1;
          const top = (R.kind === 'mx' ? 38 : 44.5) * a.skill * kf, band = R.prog != null ? clamp((R.prog - a.s) / 250, -0.1, 0.12) : 0; const tgt = Math.min(top * (1 + band), vm * (R.kind === 'mx' ? 1.0 : 1.05));
          a.spd = a.spd < tgt ? Math.min(tgt, a.spd + (R.kind === 'mx' ? 13 : 11) * dt) : Math.max(tgt, a.spd - 20 * dt); a.kind = S.kind; }
        a.s += a.spd * dt; if (!a.done && a.s >= R.total) { a.done = true; a.ft = R.t; }
      }
      const sl = D.loop ? ((a.s % D.len) + D.len) % D.len : clamp(a.s, 0, D.len); const f = sl / 4, i0 = Math.floor(f) % D.n, i1 = D.loop ? (i0 + 1) % D.n : Math.min(D.n - 1, i0 + 1), t = f - Math.floor(f);
      const cx = lerp(D.xs[i0], D.xs[i1], t), cz = lerp(D.zs[i0], D.zs[i1], t), i2 = D.loop ? (i0 + 2) % D.n : Math.min(D.n - 1, i0 + 2), h = Math.atan2(D.xs[i2] - D.xs[i0], D.zs[i2] - D.zs[i0]) || a.h;
      const lane = a.lane + Math.sin(a.s * 0.013 + a.lane) * 1.2; a.x = cx + Math.cos(h) * lane; a.z = cz - Math.sin(h) * lane; const dh = ad(a.h, h); a.h = h;
      const gy = this.surfY(a.x, a.z);
      if (!a.air) { const ny = a.y + (a.vy - 42 * dt) * dt; if (dt > 0 && ny > gy + 0.06 && a.vy > 1.5) { a.air = true; a.y = ny; a.at = 0; a.vy = Math.min(a.vy, 13.5); a.whip = R.kind === 'mx' && (a.s * 7 % 10) < 4 ? 1 : 0; } else { a.vy = dt > 0 ? clamp((gy - a.y) / dt, -28, 28) : 0; a.y = gy; } }
      if (a.air) { a.vy -= 17 * dt; a.y += a.vy * dt; a.at += dt; if (a.y <= gy) { a.y = gy; a.air = false; a.vy = 0; } }
      const v = a.v; if (!v) continue;
      v.x = a.x; v.z = a.z; v.y = a.y; v.h = a.h; v.vx = Math.sin(h) * a.spd; v.vz = Math.cos(h) * a.spd; v.vf = a.spd; v.steer = clamp(dh * 12, -1, 1);
      const yF = this.surfY(a.x + Math.sin(h) * 1.2, a.z + Math.cos(h) * 1.2), yB = this.surfY(a.x - Math.sin(h) * 1.2, a.z - Math.cos(h) * 1.2);
      v.pitch = lerp(v.pitch || 0, a.air ? clamp(-a.vy * 0.02, -0.35, 0.35) : Math.atan2(yB - yF, 2.4), 0.3); v.roll = R.kind === 'mx' ? clamp(-dh * 14, -0.5, 0.5) : 0; v.spin = (v.spin || 0) + a.spd * dt / 0.45; v.bob = v.ofrLift || 0; v.rpm = clamp(a.spd / 40, 0, 1);
      v.sync(dt);
      if (a.air && a.whip) v.body.rotation.z = v.roll + 0.9 * bell(clamp((a.at || 0) / 0.8, 0, 1));
      if (cam && dt > 0 && (cam.position.x - a.x) ** 2 + (cam.position.z - a.z) ** 2 < 14400) { v._kind = a.kind; v._air = a.air; this._fx(v, dt, false); }
      const P = R.veh; const dx = P.x - a.x, dz = P.z - a.z, d = Math.hypot(dx, dz); if (d < 2.1 && d > 0.01 && Math.abs(P.y - a.y) < 1.5) { const pen = 2.1 - d; P.x += dx / d * pen * 0.6; P.z += dz / d * pen * 0.6; a.lane -= Math.sign(Math.cos(h) * dx - Math.sin(h) * dz) * pen * 0.4; a.spd *= 0.96; }
    }
  }
  _finish(R) {
    const G = this.G; R.phase = 'done'; const pos = 1 + R.ai.filter(a => a.done).length; R.pos = pos;
    const base = [0, 2500, 1600, 1100, 800, 650, 500][pos] || 500, km = R.total / 1000, reward = Math.round(base * (0.7 + km * 0.15)) + Math.round(R.pts / 10);
    if (G.addMoney) G.addMoney(reward); if (G.addFollowers) G.addFollowers(pos === 1 ? 120 : 40); R.reward = reward; this.stats.rewards += reward; if (pos === 1) this.stats.wins++;
    const sv = G.save; if (sv) { sv.offroad586 = sv.offroad586 || { mx: {}, ra: {}, pts: 0 }; const b = sv.offroad586[R.kind]; if (!b[R.def.id] || pos < b[R.def.id]) b[R.def.id] = pos; sv.offroad586.pts = Math.max(sv.offroad586.pts || 0, this.pts); if (G.persist && !R.headless) try { G.persist(); } catch (e) { /* salva no próximo ciclo */ } }
    this.lastResult = { id: R.def.id, kind: R.kind, pos, time: R.t, reward, pts: R.pts };
    if (!R.headless) { if (G.ui && G.ui.big) G.ui.big(pos + 'º LUGAR!'); if (G.ui && G.ui.toast) G.ui.toast('🏆 ' + R.def.nome + ' · ' + pos + 'º lugar · ' + this._fmtT(R.t) + ' · +$' + reward.toLocaleString('pt-BR'), 5200); this._cheer(); setTimeout(() => { if (this.race === R) this.stopRace(true); }, 6000); }
    return this.lastResult;
  }
  _fmtT(t) { const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1).replace('.', ','); }
  _cheer() { this.stats.cheers++; this._cheerT = 3; }
  simRace(kind, idx, o = {}) { // corrida completa sem desenhar: física real do jogador (piloto automático) + rivais; confere largada, checkpoints, chegada e prêmio
    this.buildAll(); const save = this.race, saveAuto = this.auto, saveDeck = this.deck;
    const sp = kind === 'mx' ? Object.assign({}, SPECS.moto, { max: 41, acc: 19, brake: 27, grip: 8.6, steer: 0.78, wb: 1.48, wr: 0.47 }) : Object.assign({}, SPECS.rc_jdm, { max: 46, acc: 17, brake: 30, grip: 7.8, steer: 0.62 });
    const pv = { x: 0, z: 0, y: 0, h: 0, vx: 0, vz: 0, vf: 0, steer: 0, yawV: 0, pitch: 0, roll: 0, spin: 0, spec: sp, type: kind === 'mx' ? 'moto' : 'rc_jdm', ofr586: kind, ofrLift: 0, nitro586: 1, get speed() { return Math.hypot(this.vx, this.vz); }, sync() {} };
    const realVeh = this._playerVeh; const G = this.G; const m0 = G.save ? G.save.money : 0;
    this._playerVeh = () => pv; const realEnter = G.enterCar, realLeave = G.leaveCar, realPV = G.player.vehicle; G.enterCar = () => {}; G.leaveCar = () => {};
    let res = null, steps = 0, maxAir = 0, minY = 1e9, maxY = -1e9; const kinds = {}; const dt = o.dt || 1 / 30;
    try {
      this.race = null; this.startRace(kind, idx, { headless: true }); const R = this.race; R.veh = pv; this.auto = { mode: 'race', R, v: o.v || (kind === 'mx' ? 36 : 40), nitro: true };
      const g0 = R.def; pv.x = g0.loop ? g0.xs[g0.n - 2] : g0.xs[0]; pv.z = g0.loop ? g0.zs[g0.n - 2] : g0.zs[0]; pv.h = Math.atan2(g0.xs[1] - g0.xs[0], g0.zs[1] - g0.zs[0]); pv.y = this.surfY(pv.x, pv.z); R.pIdx = g0.loop ? g0.n - 2 : 0;
      const limit = o.limit || 900; this.deck = false;
      while (this.race === R && R.phase === 'run' && R.t < limit) { const a = this._autopilot(pv); this._phys(pv, { x: a.x, y: a.y, hb: false, nitro: a.n }, dt / 2, false); this._phys(pv, { x: a.x, y: a.y, hb: false, nitro: a.n }, dt / 2, false); this._raceStep(dt); steps++; kinds[pv._kind] = (kinds[pv._kind] || 0) + 1; if (pv._air) maxAir = Math.max(maxAir, pv.y - this.surfY(pv.x, pv.z)); minY = Math.min(minY, pv.y); maxY = Math.max(maxY, pv.y); }
      const RR = R; res = { id: RR.def.id, finished: RR.phase === 'done', t: +RR.t.toFixed(1), cps: RR.cps.length, cpi: RR.cpi, pos: RR.pos, reward: RR.reward || 0, money: (G.save ? G.save.money : 0) - m0, steps, maxAir: +maxAir.toFixed(2), climb: +(maxY - minY).toFixed(1), kinds, aiDone: RR.ai.filter(a => a.done).length, aiMoved: RR.ai.every(a => a.s > 100), repos: this.stats.repos || 0 };
    } finally { this.race = save; this.auto = saveAuto; this.deck = saveDeck; this._playerVeh = realVeh; G.enterCar = realEnter; G.leaveCar = realLeave; G.player.vehicle = realPV; }
    return res;
  }

  // ---------------------------------------------------------------- câmera própria (ponte e ilha: chão do terreno da ilha)
  cam(camera, dt) {
    if (!this.zone || this.G.camOverride) return false;
    const G = this.G, p = G.player, v = p.vehicle; if (!this._cp) { this._cp = new THREE.Vector3(); this._cl = new THREE.Vector3(); }
    const mult = [1, 1.45, 0.7][G.camMode || 0] || 1, portrait = innerHeight > innerWidth;
    let D, fy;
    if (v) { D = ((v.spec.cam || 6) * mult + Math.min(v.speed, 40) * 0.06) * (portrait ? 1.12 : 1); fy = v.ofr586 === 'mx' ? 1.9 : 1.7;
      if (v.speed > 2) { const velA = Math.atan2(v.vx, v.vz), tgt = v.h + ad(v.h, velA) * 0.6; G.camYaw += ad(G.camYaw, tgt) * Math.min(1, dt * 2.8); const lag = ad(tgt, G.camYaw), lm = portrait ? 0.34 : 0.5; if (Math.abs(lag) > lm) G.camYaw = tgt + Math.sign(lag) * lm; }
      G.camPitch = lerp(G.camPitch || 0.25, v._air ? 0.3 : 0.22, Math.min(1, dt * 2)); }
    else { D = 4.6 * mult; fy = 1.6; }
    const yaw = G.camYaw, pit = clamp(G.camPitch || 0.25, -0.2, 1.2);
    const fx = p.x, fz = p.z, fyy = p.y + fy;
    const cx = fx - Math.sin(yaw) * Math.cos(pit) * D, cz = fz - Math.cos(yaw) * Math.cos(pit) * D; let cy = fyy + Math.sin(pit) * D + (v ? 0.7 : 0.2);
    const floor = (this.deck ? deckY(cz) : this.surfY(cx, cz)) + 0.8; if (cy < floor) cy = floor;
    if (this._camSnap) { this._cp.set(cx, cy, cz); this._camSnap = false; } else { const k = Math.min(1, dt * (v ? 9 : 13)); this._cp.x = lerp(this._cp.x, cx, k); this._cp.y = lerp(this._cp.y, cy, k); this._cp.z = lerp(this._cp.z, cz, k); }
    camera.position.copy(this._cp);
    const ld = v ? Math.min(4.5, 2 + v.speed * 0.06) * (portrait ? 0.6 : 1) : 0; this._cl.set(fx + Math.sin(v ? v.h : 0) * ld, fyy, fz + Math.cos(v ? v.h : 0) * ld); camera.lookAt(this._cl);
    const f = (portrait ? 72 : 60) + (v ? Math.min(14, v.speed * 0.28) + (v._boost ? 8 : 0) : 0); if (Math.abs(camera.fov - f) > 0.05) { camera.fov = lerp(camera.fov, f, Math.min(1, dt * 3)); camera.updateProjectionMatrix(); }
    return true;
  }
  // ---------------------------------------------------------------- quadro a quadro
  update(dt, t, camera) {
    const G = this.G; this._age = (this._age || 0) + dt;
    if (!this.built) { if (this._age < 5 && !this.zone) return; const t0 = performance.now(); while (!this.built && performance.now() - t0 < 4) { const r = this._gen.next(); if (r.done) break; } if (!this.built) return; }
    if (!this.ui) this._buildUI();
    const cam = camera || G.camera, cx = cam ? cam.position.x : 0, cz = cam ? cam.position.z : 0;
    this.camNear = cx > ISL.x0 - 400 && cx < ISL.x1 + 400 && cz > ISL.z0 - 400 && cz < ISL.z1 + 400;
    const dR = Math.hypot(Math.max(ISL.x0 - cx, 0, cx - ISL.x1), Math.max(ISL.z0 - cz, 0, cz - ISL.z1)); this.islandG.visible = this.camNear || !!this.zone || dR < 2300; // além disso a neblina já esconde
    if (this._seaTip > 0) this._seaTip -= dt; if (this._aquaTip > 0) this._aquaTip -= dt; if (this._cheerT > 0) this._cheerT -= dt;
    const night = !!(G.env && G.env.night); if (night !== this._night) { this._night = night; const M = this.mats; if (M.lamp) M.lamp.color.setHex(night ? this.TH.lamp : 0x9a9a8c); if (M.led) M.led.color.setHex(night ? this.TH.led : 0x7a8a92); if (M.led2) M.led2.color.setHex(night ? this.TH.led2 : 0x6a7680); }
    const R = this.race; if (R && !R.headless) { this._raceStep(dt); if (this.race === R) { const cp = R.cps[R.cpi]; if (cp && R.phase === 'run') { this.nextRing.visible = true; this.nextRing.position.set(cp.x, this.surfY(cp.x, cp.z) + 5, cp.z); this.nextRing.rotation.y = t * 1.5; } } }
    if (this.camNear) { this._updStands(t); this._updAnimals(dt, t); this._updParticles(dt); }
    if (this.portalGlow) this.portalGlow.material.opacity = 0.55 + Math.sin(t * 3) * 0.25;
    this._respT = (this._respT || 0) + dt; if (this._respT > 1) { for (const o of this.brk) if (!o.alive && (o.respawn -= this._respT) <= 0) { o.alive = true; this._setBrk(o); } this._respT = 0; }
    // portal da praça: passa por dentro -> abre o seletor de corridas
    const p = G.player; if (this.zone === 'ilha' && !this.race) { const dP = Math.hypot(p.x - this.portal.x, p.z - this.portal.z); if (dP < this.portal.r && !this._inPortal) { this._inPortal = true; this._openMenu(); } else if (dP > this.portal.r + 6) this._inPortal = false; }
    // dica na cabeceira (rua sem saída perto do ginásio do Big Truck)
    const dE = Math.hypot(p.x - DEAD_END.x, p.z - DEAD_END.z); if (dE < 45 && !this.zone && !this._hintT) { this._hintT = 40; this._pop('🌉 Ponte da Ilha Off-Road à frente · siga para o norte pela rampa'); } if (this._hintT > 0 && dE > 80) this._hintT = Math.max(0, this._hintT - dt);
    this._uiTick(dt);
  }
  act() { // tecla de ação (E / Enter / botão ▶): perto do portal ou da placa da cabeceira abre o seletor
    const G = this.G, p = G.player; if (!this.built || this.race) return false;
    const nearPortal = this.zone === 'ilha' && Math.hypot(p.x - this.portal.x, p.z - this.portal.z) < 16, nearSign = !this.zone && Math.hypot(p.x - (BX - 16.5), p.z - 405) < 9 && !p.vehicle;
    if (nearPortal || nearSign) { this._openMenu(); return true; } return false;
  }
  _pop(msg) { const now = performance.now(); if (msg === this._lastPop && now - this._lastPopT < 2500) return; this._lastPop = msg; this._lastPopT = now; const u = this.G.ui; if (u && u.toast) u.toast(msg, 2000); }

  // ---------------------------------------------------------------- interface (DOM sem innerHTML)
  _el(tag, cls, txt, parent) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (parent) parent.appendChild(e); return e; }
  _buildUI() {
    const T = this.TH, acc = this.isNeon ? '#29f0ff' : '#ffb347', acc2 = this.isNeon ? '#ff3fa8' : '#2b6cb0';
    const st = document.createElement('style'); st.id = 'ofr586css';
    st.textContent = '.o586b{position:fixed;z-index:40;width:40px;height:40px;border-radius:12px;border:2px solid ' + acc + ';background:rgba(15,18,24,.72);color:#fff;font:700 18px system-ui,sans-serif;display:flex;align-items:center;justify-content:center;padding:0;touch-action:manipulation;-webkit-tap-highlight-color:transparent;user-select:none}'
      + '.o586b:active{transform:scale(.93)}.o586t{position:fixed;z-index:40;display:none;gap:5px}.o586t button{width:40px;height:40px;border-radius:50%;border:2px solid ' + acc + ';background:rgba(15,18,24,.7);color:#fff;font:16px system-ui;padding:0;touch-action:manipulation;user-select:none}.o586t button.on{background:' + acc + ';color:#111}'
      + '.o586h{position:fixed;z-index:39;left:50%;transform:translateX(-50%);display:none;background:rgba(10,12,16,.72);color:#fff;border:1px solid ' + acc + ';border-radius:10px;padding:4px 10px;font:600 12px system-ui,sans-serif;white-space:nowrap;pointer-events:none;text-align:center}'
      + '.o586p{position:fixed;z-index:60;left:50%;top:50%;transform:translate(-50%,-50%);width:min(560px,94vw);max-height:84vh;display:none;flex-direction:column;background:rgba(14,16,22,.96);color:#eee;border:2px solid ' + acc + ';border-radius:16px;font:14px system-ui,sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.6)}'
      + '.o586p h3{margin:10px 14px 4px;font-size:17px;color:' + acc + '}.o586p .x{position:absolute;right:8px;top:6px;width:34px;height:34px;border-radius:50%;border:0;background:#333;color:#fff;font-size:18px}'
      + '.o586p .tabs,.o586p .go{display:flex;gap:6px;margin:4px 12px;flex-wrap:wrap}.o586p .tabs button,.o586p .go button{flex:1;min-width:90px;padding:8px;border-radius:10px;border:1px solid #555;background:#23262e;color:#eee;font:600 13px system-ui}.o586p .tabs button.on{background:' + acc2 + ';border-color:' + acc + ';color:#fff}'
      + '.o586p .ls{overflow-y:auto;margin:6px 12px 12px;display:grid;gap:6px;-webkit-overflow-scrolling:touch}.o586p .ls button{text-align:left;padding:8px 10px;border-radius:10px;border:1px solid #444;background:#1b1d24;color:#eee;font:13px system-ui;line-height:1.35}.o586p .ls button b{color:' + acc + '}.o586p .ls small{color:#aaa}.o586p .nt{margin:0 14px;color:#bbb;font-size:12px}';
    document.head.appendChild(st);
    const q = this._el('button', 'o586b', '🏁', document.body); q.id = 'ofr586Btn'; q.title = 'Ilha Off-Road: corridas'; q.setAttribute('aria-label', 'Ilha Off-Road: corridas de motocross e rally'); q.addEventListener('click', (e) => { e.stopPropagation(); this._openMenu(); });
    const tr = this._el('div', 'o586t', null, document.body); tr.id = 'ofr586Tricks'; this.trickBtns = {};
    for (const T2 of TRICKS) { const b = this._el('button', null, T2.em, tr); b.title = T2.nome + ' (tecla ' + T2.key.slice(5) + ')'; b.setAttribute('aria-label', T2.nome); const go = (e) => { e.preventDefault(); e.stopPropagation(); this._trickReq = T2.id; b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 250); }; b.addEventListener('touchstart', go, { passive: false }); b.addEventListener('mousedown', go); this.trickBtns[T2.id] = b; }
    const hud = this._el('div', 'o586h', '', document.body); hud.id = 'ofr586Hud';
    const P = this._el('div', 'o586p', null, document.body); P.id = 'ofr586Menu'; this._el('h3', null, '🏝️ Ilha Off-Road · ' + (this.isNeon ? 'Neon Distrito' : 'Solara Bay'), P);
    const x = this._el('button', 'x', '✕', P); x.setAttribute('aria-label', 'Fechar'); x.addEventListener('click', () => this._closeMenu());
    this._el('div', 'nt', 'Ponte de 150 m de vão na rua sem saída perto do ginásio do Big Truck. 30 motocross + 50 rally, 5 rivais em cada corrida.', P);
    const go = this._el('div', 'go', null, P); const gb = (txt, fn) => { const b = this._el('button', null, txt, go); b.addEventListener('click', () => { this._closeMenu(); fn(); }); };
    gb('🏍️ Ir com a moto MX', () => this.goPlaza('mx')); gb('🚙 Ir com o rally', () => this.goPlaza('ra')); gb('🚶 Ir a pé', () => this.goPlaza(null)); gb('🌆 Voltar à cidade', () => this.goCity());
    const tabs = this._el('div', 'tabs', null, P); const ls = this._el('div', 'ls', null, P); this.menuLs = ls; this.menuTabs = {};
    for (const [k, txt] of [['mx', '🏍️ Motocross (30)'], ['ra', '🚙 Rally (50)']]) { const b = this._el('button', null, txt, tabs); b.addEventListener('click', () => this._fillMenu(k)); this.menuTabs[k] = b; }
    const key = (e) => { if (e.code === 'Escape' && this.menuOpen) this._closeMenu(); else if (e.code === 'KeyO' && (this.zone || this.menuOpen) && !e.repeat) { this.menuOpen ? this._closeMenu() : this._openMenu(); } };
    window.addEventListener('keydown', key);
    this.ui = { q, tr, hud, P }; this._layT = 0; this._layout();
  }
  _fillMenu(kind) {
    this.menuKind = kind; for (const k in this.menuTabs) this.menuTabs[k].classList.toggle('on', k === kind);
    const ls = this.menuLs; while (ls.firstChild) ls.removeChild(ls.firstChild);
    const best = (this.G.save && this.G.save.offroad586 && this.G.save.offroad586[kind]) || {};
    this.list(kind).forEach((d, i) => { const b = this._el('button', null, null, ls); this._el('b', null, d.nome, b); b.appendChild(document.createElement('br'));
      const f = [(d.len * d.laps / 1000).toFixed(1).replace('.', ',') + ' km', d.laps > 1 ? d.laps + ' voltas' : (d.loop ? 'circuito' : 'ponto a ponto'), d.st.jumps ? '🦘 ' + d.st.jumps + ' saltos' : '', d.st.whoops ? '〰️ ' + d.st.whoops + ' ondulações' : '', d.st.mud ? '🟫 ' + d.st.mud + ' lama' : '', d.st.puddles ? '💧 ' + d.st.puddles + ' poças' : '', d.st.hills ? '⛰️ ' + d.st.hills + ' morros' : ''].filter(Boolean).join(' · ');
      this._el('small', null, f + (best[d.id] ? ' · melhor: ' + best[d.id] + 'º' : ''), b); b.addEventListener('click', () => this.startRace(kind, i)); });
    ls.scrollTop = 0;
  }
  _openMenu() { if (!this.ui) { this.buildAll(); this._buildUI(); } this.ui.P.style.display = 'flex'; this.menuOpen = true; this._fillMenu(this.menuKind || (this.G.player.vehicle && this.G.player.vehicle.ofr586 === 'ra' ? 'ra' : 'mx')); }
  _closeMenu() { if (this.ui) this.ui.P.style.display = 'none'; this.menuOpen = false; }
  _ui(on) { this._uiOn = on; this._layT = 0; }
  _rects() { const out = []; const own = new Set([this.ui.q, this.ui.hud, this.ui.tr, this.ui.P]); for (const e of document.querySelectorAll('button, [role=button], .btn, #joy, #stick, .joy')) { if (own.has(e) || this.ui.tr.contains(e) || this.ui.P.contains(e)) continue; const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4) continue; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue; out.push(r); } return out; }
  _free(rs, x, y, w, h) { for (const r of rs) if (x < r.right + 3 && x + w > r.left - 3 && y < r.bottom + 3 && y + h > r.top - 3) return false; return x >= 2 && y >= 2 && x + w <= innerWidth - 2 && y + h <= innerHeight - 2; }
  _layout() { // posiciona os botões sem cobrir os existentes (refeito a cada 1,5 s e na troca de modo)
    const U = this.ui; if (!U) return; const started = !!this.G.started, rs = this._rects(), W = innerWidth, H = innerHeight;
    U.q.style.display = started && !this.menuOpen ? 'flex' : 'none';
    if (started) { const ref = document.getElementById('bEye3') || document.getElementById('bEye2') || document.getElementById('bClean'); let x = 8, y = 214; if (ref) { const r = ref.getBoundingClientRect(); if (r.width) { x = r.left; y = r.bottom + 8; } }
      let ok = false; for (let k = 0; k < 40 && !ok; k++) { const yy = y + k * 22, xx = x; if (this._free(rs, xx, yy, 40, 40)) { U.q.style.left = xx + 'px'; U.q.style.top = yy + 'px'; ok = true; } }
      for (let k = 0; k < 40 && !ok; k++) { const yy = 60 + k * 18; for (const xx of [8, W - 48, 56]) if (!ok && this._free(rs, xx, yy, 40, 40)) { U.q.style.left = xx + 'px'; U.q.style.top = yy + 'px'; ok = true; } }
      this.uiQRect = ok ? [parseFloat(U.q.style.left), parseFloat(U.q.style.top), 40, 40] : null; }
    const v = this.G.player.vehicle, showT = !!this.zone && v && v.ofr586 === 'mx';
    if (showT) { U.tr.style.display = 'flex'; const w = 5 * 40 + 4 * 5; let ok = false; const touch = !!this.G.touch;
      const ys = []; if (touch) for (let f = 0.74; f >= 0.5; f -= 0.012) ys.push(Math.round(H * f)); else { ys.push(H - 64); for (let f = 0.86; f >= 0.6; f -= 0.02) ys.push(Math.round(H * f)); }
      const xs = [Math.round(W / 2 - w / 2)]; for (let d = 8; d < W / 2; d += 8) { xs.push(Math.round(W / 2 - w / 2 - d)); xs.push(Math.round(W / 2 - w / 2 + d)); }
      for (const y of ys) { for (const x of xs) if (this._free(rs, x, y, w, 40)) { U.tr.style.left = x + 'px'; U.tr.style.top = y + 'px'; U.tr.style.flexDirection = 'row'; ok = true; break; } if (ok) break; }
      if (!ok) { U.tr.style.flexDirection = 'column'; for (const x of [W - 52, 8, W - 100, 56]) { for (let y = 60; y < H - 220 && !ok; y += 10) if (this._free(rs, x, y, 40, 220)) { U.tr.style.left = x + 'px'; U.tr.style.top = y + 'px'; ok = true; } if (ok) break; } }
      if (!ok) { U.tr.style.left = Math.round(W / 2 - w / 2) + 'px'; U.tr.style.top = Math.round(H * 0.55) + 'px'; U.tr.style.flexDirection = 'row'; } }
    else U.tr.style.display = 'none';
    const R = this.race; if (R && !R.headless) { U.hud.style.display = 'block'; let top = 8; const hw = Math.min(W - 16, 300), x0 = W / 2 - hw / 2; for (let y = 8; y < H * 0.4; y += 6) if (this._free(rs, x0, y, hw, 38)) { top = y; break; } U.hud.style.top = top + 'px'; } else U.hud.style.display = 'none';
  }
  _uiTick(dt) {
    if (!this.ui) return; this._layT -= dt; if (this._layT <= 0) { this._layT = 1.5; this._layout(); }
    const R = this.race; if (R && !R.headless && this.ui.hud.style.display === 'block') { this._hudT = (this._hudT || 0) - dt; if (this._hudT <= 0) { this._hudT = 0.2;
      const lap = R.def.laps > 1 ? ' · Volta ' + Math.min(R.def.laps, 1 + Math.floor((R.prog || 0) / R.def.len)) + '/' + R.def.laps : '';
      const v = R.veh; const nit = Math.round((v.nitro586 || 0) * 100);
      this.ui.hud.textContent = (R.phase === 'count' ? '⏱️ Prepare-se · ' : '') + R.def.nome + lap + ' · CP ' + Math.min(R.cpi, R.cps.length) + '/' + R.cps.length + ' · ' + (R.pos || 1) + 'º/6 · ' + this._fmtT(R.t) + ' · ' + R.pts.toLocaleString('pt-BR') + ' pts · ⚡' + nit + '%' + (R.kind === 'mx' && !this.G.touch ? ' · manobras 1-5' : ''); } }
  }

  // ---------------------------------------------------------------- inspeção para testes (t586)
  inspect() {
    this.buildAll(); const mxM = this._playerVeh('mx'); const box = new THREE.Box3().setFromObject(mxM.body); const stock = new Vehicle('moto', new THREE.Scene(), this.G.Q, 0xffffff); const box2 = new THREE.Box3().setFromObject(stock.body); stock.dispose && stock.dispose(new THREE.Scene());
    const cnt = (o) => { const c = {}; for (const a of o) c[a.type] = (c[a.type] || 0) + 1; return c; };
    let tris = 0, meshes = 0, inst = 0; this.root.traverse(o => { if (o.isMesh) { meshes++; if (o.isInstancedMesh) inst++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); } });
    return { bridge: this.bridgeInfo(), island: { x0: ISL.x0, x1: ISL.x1, z0: ISL.z0, z1: ISL.z1, w: ISL.x1 - ISL.x0, h: ISL.z1 - ISL.z0, nodes: this.nodes.length, edges: this.edges.length, hills: this.hills.length, lagoons: this.lagoons.length, maxH: +Math.max(...this.hills.map(h => h.a)).toFixed(1) },
      mx: this.mx.length, ra: this.ra.length, jumps: this.jumps.length, whoops: this.whoops.length, muds: this.muds.length, puddles: this.puddles.length, tricks: TRICKS.map(t => t.nome), trickKeys: TRICKS.map(t => t.key),
      bikeH: +(box.max.y - box.min.y).toFixed(2), stockBikeH: +(box2.max.y - box2.min.y).toFixed(2), bikeSpec: mxM.spec.nome || mxM.spec.name, rallySpec: (this._playerVeh('ra').spec.nome || this._playerVeh('ra').spec.name),
      breakables: cnt(this.brk), animals: cnt(this.animals), birds: this.birds ? this.birds.length : 0, stands: this.stands.length, spectators: this.specB ? this.specB.count : 0, tris: Math.round(tris), meshes, instanced: inst, tex: Object.keys(this.tex).length, ui: !!this.ui, uiQ: this.uiQRect };
  }
  validate() { // todas as 80 corridas: traçado único, checkpoints sobre a estrada da ilha, largada e chegada válidas
    this.buildAll(); const out = {};
    for (const kind of ['mx', 'ra']) { const L = this.list(kind), sigs = new Set(), bad = []; let minLen = 1e9, maxLen = 0;
      for (const d of L) { const why = []; const key = kind === 'mx' ? d.st.edges.slice().sort((a, b) => a - b).join(',') : [d.sig, d.nodes.slice().reverse().join('>')].sort()[0]; if (sigs.has(key)) why.push('repetida'); sigs.add(key);
        let off = 0, outI = 0, wet = 0; for (let i = 0; i < d.n; i += 2) { const q = this.roadQ(d.xs[i], d.zs[i]); if (q.e < 0 || q.d > RW + 1) off++; if (!this.inIsland(d.xs[i], d.zs[i])) outI++; const k = this.surf(d.xs[i], d.zs[i]).kind; if (k === 'sea' || k === 'lagoon') wet++; }
        if (off > 2) why.push('fora da estrada ' + off); if (outI) why.push('fora da ilha ' + outI); if (wet) why.push('água funda ' + wet);
        const cps = Math.max(6, Math.round(d.len * d.laps / 230)); if (cps < 6) why.push('poucos cps');
        if (d.len < 900) why.push('curta ' + d.len); if (kind === 'mx' && (!d.st.jumps || !d.st.whoops)) why.push('sem salto/ondulação'); if (kind === 'ra' && d.st.mud + d.st.puddles < 2) why.push('sem lama/poças');
        if (d.loop && Math.hypot(d.xs[0] - d.xs[d.n - 1], d.zs[0] - d.zs[d.n - 1]) > 6) why.push('volta aberta'); if (!d.loop && Math.hypot(d.xs[0] - d.xs[d.n - 1], d.zs[0] - d.zs[d.n - 1]) < 100) why.push('chegada na largada');
        minLen = Math.min(minLen, d.len * d.laps); maxLen = Math.max(maxLen, d.len * d.laps); if (why.length) bad.push(d.id + ': ' + why.join(', ')); }
      out[kind] = { n: L.length, unique: sigs.size, names: new Set(L.map(d => d.nome)).size, bad, minKm: +(minLen / 1000).toFixed(2), maxKm: +(maxLen / 1000).toFixed(2) }; }
    return out;
  }
  setupJump(kind = 'mx') { // coloca a moto antes de uma rampa alta com piloto automático (para testar salto e manobras)
    this.buildAll(); const J = this.jumps.slice().sort((a, b) => b.h - a.h)[0]; const e = this.edges[J.e], s0 = Math.max(4, J.s - 70); const [x, z, tx, tz] = this.edgeAt(e, s0);
    const G = this.G, v = this._playerVeh(kind); if (G.player.vehicle !== v) { if (G.player.vehicle) G.leaveCar(true); v.parked = false; G.enterCar(v); }
    this.deck = false; this.zone = 'ilha'; this._place(v, x, z, Math.atan2(tx, tz)); this.auto = { mode: 'edge', e: e.id, s0, dir: 1, v: 34 }; return { e: e.id, s0, jumpS: J.s, h: J.h };
  }
}
