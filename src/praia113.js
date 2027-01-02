// ACDM-113: Orla Nova — a praia de Solara Bay continua ~5 km para o sul do jogo (z 680 → 5680), copiando a sequência
// real de Miami Beach ao norte de South Beach: calçadão de pedestres (tipo Lincoln Road), parque e museu, calçadão de tábuas,
// a curva da avenida, um canal com pontes baixas (tipo Indian Creek), a fileira de torres de hotel, torres de salva-vidas
// coloridas, dunas com capim, parques, concha acústica e um molhe de pesca no fim. Nomes inventados, nada de marcas.
// Tudo carregado DEPOIS do Play (t483), em trechos de 250 m construídos perto do jogador (1 por quadro) e descartados
// longe; silhueta distante única; materiais do mundo reaproveitados (zero textura nova, fora 1 atlas de placas).
// Terra, vias (trânsito automático pelos SEGS), colisores, mapa, 4 corridas e 5 missões.
import * as THREE from 'three';
import { HOOKS, BOUNDS, LINES, NODES, SEGS, BLOCKS, PIERS, addBox, addCircle, groundY, baseGroundY, surfaceY, WATER_Y } from './world.js';
import { MeshBuilder, C, canvasTex } from './util.js';
import { AIRSPACE } from './heli.js';

// ---- tema (o Neon Distrito troca só este bloco)
export const P113 = {
  key: 'mbd-praia113-v1', neon: false,
  area: { beach: 'Praia da Orla Nova', hotels: 'Praia dos Hotéis', gulls: 'Praia das Gaivotas', end: 'Praia do Molhe', deco: 'Orla Nova (Art Déco Norte)', mall: 'Passeio Limoeiro', canal: 'Canal Riacho Azul', row: 'Fileira dos Hotéis', north: 'Ponta Norte' },
  signs: ['HOTEL MARÉ ALTA', 'PALÁCIO CORAL', 'BRISA ATLÂNTICA', 'SOLAR DAS GAIVOTAS', 'ONDA AZUL', 'AREIA DOURADA', 'ESTRELA DO MAR', 'TORRE CONCHA', 'HOTEL VELEIRO', 'PORTO DO SOL', 'RECANTO DA ORLA', 'MEIA-LUA', 'MUSEU DA MARÉ', 'CONCHA ACÚSTICA', 'PASSEIO LIMOEIRO', 'SALVA-VIDAS'],
  pastel: [0xf7c6d9, 0xa8e6e1, 0xfff1b8, 0xc9b8f2, 0xffd0a8, 0xbfe8c0, 0xf9e0f0, 0xffffff, 0xd6f0ff, 0xffe0c4],
  accent: [0x2ab3b8, 0xff6fa6, 0xffb347, 0x7d6cf0, 0x46c08c, 0x3a8fd8],
  glass: [0xffffff, 0xdff2ff, 0xe8fff4, 0xfff1e0, 0xe6e0ff],
  lg: [0xf7a1c4, 0xffd84d, 0x7fe0c8, 0xffa347, 0xc6a8ff, 0x8fd3ff],
  umb: [0xff5a5f, 0x2bb3ff, 0xffd23f, 0x2fd18a, 0xff8fc0, 0xffffff, 0xff9a3c],
  signBg: '#f7f1e6', signFg: '#1f5f7a',
};

// ---- geometria da orla nova (metros; +x = mar, +z = sul na numeração do jogo)
export const Z0 = 680, Z1 = 5680, ZE = 5600, CH = 250;
const CAN = { x0: 76, x1: 118, z0: 2424, z1: 5576 };
const AZ = [750, 900, 1200, 1350, 1500, 1650, 1800, 1950, 2100, 2250]; // ruas da zona A (60 → 296)
const BRZ = [2700, 3000, 3300, 3600, 3900, 4200, 4500, 4800, 5100, 5400]; // pontes do canal (60 → 180) + acessos à praia (180 → 296)
const MALL = { z0: 1038, z1: 1062 }; // Passeio Limoeiro
const onBr = (z) => { for (const b of BRZ) if (Math.abs(z - b) < 11.5) return true; return false; };
export const inCanal113 = (x, z) => x > CAN.x0 && x < CAN.x1 && z > CAN.z0 && z < CAN.z1 && !onBr(z);
const XW = (z) => (z > 930 && z < 1160 ? 44 : 30); // perto da ilha privativa (garagem589) fica um canal de água
const isLand = (x, z) => z > 679.5 && z <= Z1 && x >= XW(z) && x < 590 && !inCanal113(x, z);
const WALKX = 316; // eixo do calçadão
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pk = (r, a) => a[Math.floor(r() * a.length)];
const sname = (z) => 'Rua ' + (Math.round(z / 150) + 1) + ' Sul';

// ---- plano determinístico (mesma tabela desenha e cria colisores: nada de colisor invisível)
function makePlan() {
  const r = rng(113), T = P113;
  const P = { bld: [], palms: [], lg: [], kiosks: [], parks: [], pools: [], umb: [], lamps: [], boats: [], hedges: [], fit: [], benches: [], marks: {} };
  const bands = (streets, z0, z1) => { const out = []; let a = z0; for (const s of streets) { if (s - 11 > a + 20) out.push([a, s - 11]); a = s + 11; } if (z1 > a + 20) out.push([a, z1]); return out; };
  const B = (o) => { o.id = P.bld.length; P.bld.push(o); return o; };
  // zona A (art déco norte): coluna oeste (x 71–169, duas fileiras) e leste (x 191–306, hotéis de frente para a Washington)
  const bandsA = bands([...AZ, 2400], 684, 2400).flatMap(([a, b]) => (a < MALL.z1 && b > MALL.z0) ? [[a, MALL.z0 - 2], [MALL.z1 + 2, b]] : [[a, b]]);
  for (const [a, b] of bandsA) {
    const park = a >= 1500 && a < 1520, first = a < 690;
    // oeste
    if (park) { P.parks.push({ x0: 71, z0: a, x1: 169, z1: b, kind: 'artes' }); P.marks.artes = { x: 120, z: (a + b) / 2 }; }
    else for (const [x0, x1, face] of [[73, 117, -1], [123, 167, 1]]) {
      let z = a + 2; while (z < b - 14) { const w = Math.min(b - 2 - z, 24 + r() * 18); if (w < 14) break; const h = 9 + Math.floor(r() * 5) * 3.5; B({ kind: 'deco', x0, x1, z0: z, z1: z + w, h, face, col: pk(r, T.pastel), acc: pk(r, T.accent), ni: Math.floor(r() * 6) }); z += w + 3 + r() * 5; }
    }
    // leste
    if (first) { P.parks.push({ x0: 191, z0: a, x1: 280, z1: b, kind: 'farol' }); continue; }
    if (park) { B({ kind: 'museu', x0: 196, x1: 262, z0: a + 14, z1: b - 14, h: 16, face: -1, col: 0xf6f2ea, acc: 0x2ab3b8, sign: 12 }); P.marks.museu = { x: 229, z: (a + b) / 2 }; P.parks.push({ x0: 266, z0: a, x1: 304, z1: b, kind: 'jardim' }); continue; }
    if (a >= 761 && a < 780) { B({ kind: 'deco', x0: 195, x1: 236, z0: a + 20, z1: a + 62, h: 13, face: -1, col: 0xfff6e0, acc: 0xff5a5a, ni: 1, sign: 15, hq: true }); P.marks.hq = { x: 240, z: a + 41 }; }
    let z = a + 2; let n = 0; while (z < b - 20) { if (a >= 761 && a < 780 && z < a + 66) { z = a + 66; continue; } const w = Math.min(b - 2 - z, 34 + r() * 22); if (w < 20) break; const tall = r() < 0.35; const h = tall ? 30 + Math.floor(r() * 4) * 3.2 : 13 + Math.floor(r() * 4) * 3.5; const x1 = 238 + r() * 18;
      B({ kind: tall ? 'mimo' : 'deco', x0: 193, x1, z0: z, z1: z + w, h, face: -1, col: pk(r, T.pastel), acc: pk(r, T.accent), ni: Math.floor(r() * 6), sign: (n++ % 3 === 0) ? Math.floor(r() * 11) : -1 });
      P.pools.push({ x0: x1 + 8, x1: x1 + 8 + Math.min(18, 300 - x1 - 14), z0: z + w * 0.25, z1: z + w * 0.75 }); z += w + 4 + r() * 5; }
  }
  // zona B: canal (x 76–118), margem leste com prédios de apartamentos (122–167), fileira de torres de hotel (193–306)
  const bandsB = bands([...BRZ, ZE], 2411, ZE);
  for (const [a, b] of bandsB) {
    let z = a + 3; while (z < b - 18) { const w = Math.min(b - 3 - z, 30 + r() * 20); if (w < 18) break; B({ kind: 'condo', x0: 124, x1: 166, z0: z, z1: z + w, h: 20 + Math.floor(r() * 7) * 3.2, face: 1, col: pk(r, T.pastel), acc: pk(r, T.accent), ni: Math.floor(r() * 6) }); z += w + 5 + r() * 6; }
    for (let zz = a + 10; zz < b - 6; zz += 26 + r() * 14) P.boats.push([97 + (r() < 0.5 ? -13 : 13), zz, r()]);
    if (a >= 3011 && a < 3020) { B({ kind: 'meialua', x0: 196, x1: 272, z0: a + 18, z1: b - 18, h: 52, face: -1, col: 0xffffff, acc: 0x2ab3b8, sign: 11 }); P.marks.meialua = { x: 234, z: (a + b) / 2 }; P.pools.push({ x0: 276, x1: 300, z0: a + 60, z1: b - 60 }); continue; }
    if (a >= 4211 && a < 4220) { P.parks.push({ x0: 191, z0: a, x1: 306, z1: b, kind: 'gaivotas' }); P.marks.gaivotas = { x: 250, z: (a + b) / 2 }; continue; }
    if (a >= 5111 && a < 5120) { P.parks.push({ x0: 191, z0: a, x1: 306, z1: b, kind: 'oceanico' }); B({ kind: 'concha', x0: 214, x1: 246, z0: (a + b) / 2 - 20, z1: (a + b) / 2 + 20, h: 14, face: 1, col: 0xffffff, acc: 0xff6fa6 }); P.marks.concha = { x: 262, z: (a + b) / 2 };
      for (let zz = a + 20; zz < b - 10; zz += 24) P.fit.push([300, zz]); continue; }
    if (a >= 5411) { B({ kind: 'deco', x0: 196, x1: 232, z0: a + 20, z1: a + 60, h: 8, face: -1, col: 0xfff1b8, acc: 0x2ab3b8, ni: 2 }); P.parks.push({ x0: 240, z0: a, x1: 306, z1: b, kind: 'molhe' }); continue; }
    let zz = a + 6; let n = 0; while (zz < b - 30) { const w = Math.min(b - 6 - zz, 44 + r() * 30); if (w < 30) break; const h = 48 + Math.floor(r() * 12) * 4.5, d = 34 + r() * 12;
      B({ kind: r() < 0.55 ? 'torre' : 'mimo', x0: 196, x1: 196 + d, z0: zz, z1: zz + w, h, face: -1, col: pk(r, r() < 0.5 ? T.glass : T.pastel), acc: pk(r, T.accent), ni: Math.floor(r() * 6), sign: (n++ % 2 === 0) ? Math.floor(r() * 11) : -1 });
      P.pools.push({ x0: 196 + d + 10, x1: Math.min(302, 196 + d + 34), z0: zz + w * 0.2, z1: zz + w * 0.8 }); zz += w + 8 + r() * 10; }
  }
  // quiosques do Passeio Limoeiro
  for (const x of [96, 138, 214, 252]) P.kiosks.push({ x, z: (MALL.z0 + MALL.z1) / 2, w: 5, d: 4, col: pk(r, T.umb), name: 'kiosk' });
  P.marks.passeio = { x: 240, z: 1050 };
  // quiosques de praia (cocos, aluguel de cadeiras)
  for (const z of [1290, 2010, 2860, 3740, 4660, 5480]) P.kiosks.push({ x: 303, z, w: 5, d: 5, col: pk(r, T.umb), name: 'beach' });
  // torres de salva-vidas coloridas (a cada 250 m, 6 formatos)
  for (let i = 0, z = 840; z < 5600; z += 250, i++) P.lg.push({ x: 368, z, type: i % 6, col: T.lg[(i * 5) % 6], col2: T.lg[(i * 5 + 2) % 6] });
  // palmeiras: calçadão, avenidas, margens do canal
  for (let z = 830; z < Z1 - 20; z += 13 + r() * 4) P.palms.push([306.5 + (r() - 0.5) * 1.2, z, 0.9 + r() * 0.4]);
  for (const x of [50, 190]) for (let z = 700; z < ZE - 10; z += 24) { const xx = x === 190 ? 190 : (z > 2410 ? 46 : 50); P.palms.push([xx + (r() - 0.5) * 0.6, z + (r() - 0.5) * 3, 0.85 + r() * 0.3]); }
  for (let z = CAN.z0 + 10; z < CAN.z1 - 6; z += 19) { if (onBr(z) || onBr(z + 6)) continue; P.palms.push([120.5, z + (r() - 0.5) * 3, 0.8 + r() * 0.3]); }
  for (const p of P.parks) { const n = Math.floor((p.x1 - p.x0) * (p.z1 - p.z0) / 260); for (let k = 0; k < n; k++) P.palms.push([p.x0 + 4 + r() * (p.x1 - p.x0 - 8), p.z0 + 4 + r() * (p.z1 - p.z0 - 8), 0.8 + r() * 0.5]); }
  // guarda-sóis em fileiras na frente dos hotéis
  for (let z = 860; z < 5590; z += 7) { if (P.lg.some(l => Math.abs(l.z - z) < 9)) continue; const band = Math.floor(z / 150); if (band % 3 === 2) continue; const c = T.umb[band % T.umb.length];
    for (const x of [346, 353, 360]) if (r() < 0.72) P.umb.push([x + (r() - 0.5) * 1.2, z + (r() - 0.5) * 1.2, c, r()]); }
  // postes do calçadão
  for (let z = 830; z < Z1 - 10; z += 30) P.lamps.push([307.6, z]);
  // bancos e sebes de uva-da-praia (zona A)
  for (let z = 840; z < 2400; z += 18) if (Math.floor(z / 150) % 1 === 0) P.hedges.push([307, z, 9 + r() * 4]);
  return P;
}

// ---- geometrias compartilhadas (criadas uma vez)
let GEO = null;
function sharedGeo() {
  if (GEO) return GEO; const W = C(0xffffff); GEO = {};
  { const b = new MeshBuilder(); b.addGeo(new THREE.CylinderGeometry(0.035, 0.035, 2.3, 5).translate(0, 1.15, 0), new THREE.Matrix4(), C(0xf2f2f2)); GEO.pole = b.geometry(); }
  { const b = new MeshBuilder(); const g = new THREE.ConeGeometry(1.35, 0.55, 8, 1, true).translate(0, 2.35, 0); b.addGeo(g, new THREE.Matrix4(), W); b.addGeo(g.clone().scale(1, -1, 1).translate(0, 4.7, 0), new THREE.Matrix4(), W); GEO.canopy = b.geometry(); }
  { const b = new MeshBuilder(); const c = C(0xffffff); b.box(0, 0.32, 0.15, 0.62, 0.06, 1.25, c); b.box(0, 0.52, -0.6, 0.62, 0.06, 0.62, c, { ry: 0 }); for (const [x, z] of [[-0.27, 0.6], [0.27, 0.6], [-0.27, -0.3], [0.27, -0.3]]) b.box(x, 0.15, z, 0.05, 0.3, 0.05, C(0xdddddd)); GEO.chair = b.geometry(); }
  { const b = new MeshBuilder(); const c1 = C(0xb9a06a), c2 = C(0x7f9a4a); for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, rr = 0.18 + (k % 3) * 0.08, h = 0.8 + (k % 4) * 0.22, lx = Math.cos(a) * rr, lz = Math.sin(a) * rr, px = -Math.sin(a) * 0.05, pz = Math.cos(a) * 0.05, col = k % 2 ? c1 : c2;
      const A = [lx * 0.2 - px, 0, lz * 0.2 - pz], B2 = [lx * 0.2 + px, 0, lz * 0.2 + pz], T = [lx * 1.6, h, lz * 1.6];
      b.tri(A, B2, T, [0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 0], [1, 0], [0.5, 1], col); b.tri(B2, A, T, [0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 0], [1, 0], [0.5, 1], col);
      b.tri([lx * 1.6 - px, h, lz * 1.6 - pz], [lx * 1.6 + px, h, lz * 1.6 + pz], [lx * 1.9, h + 0.25, lz * 1.9], [0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 0], [1, 0], [0.5, 1], C(0xd9c38a)); }
    GEO.tuft = b.geometry(); }
  { const b = new MeshBuilder(); b.box(0, 2.6, 0, 0.16, 5.2, 0.16, C(0x5d646b)); b.box(0.45, 5.15, 0, 1.0, 0.1, 0.12, C(0x5d646b)); GEO.lampPole = b.geometry(); GEO.lampHead = new THREE.BoxGeometry(0.42, 0.14, 0.32).translate(0.9, 5.05, 0); }
  { const b = new MeshBuilder(); const w = C(0xffffff); b.box(0, 0.55, 0, 2.3, 1.1, 7.5, w); b.box(0, 1.5, -0.6, 1.8, 0.9, 3.0, C(0xf0f0f0)); b.box(0, 1.5, 0.9, 1.7, 0.6, 0.1, C(0x5d7f95)); GEO.boat = b.geometry(); }
  // gente: corpo (camiseta+bermuda, recebe cor) e pele (cabeça, braços, pernas)
  { const b = new MeshBuilder(), k = new MeshBuilder(); const w = C(0xffffff), sh = C(0x6f7f8f);
    b.box(0, 1.18, 0, 0.42, 0.56, 0.24, w); b.box(0, 0.8, 0, 0.4, 0.22, 0.24, sh);
    k.addGeo(new THREE.SphereGeometry(0.13, 8, 6), new THREE.Matrix4().makeTranslation(0, 1.62, 0), w); k.box(-0.27, 1.15, 0, 0.1, 0.55, 0.1, w); k.box(0.27, 1.15, 0, 0.1, 0.55, 0.1, w); k.box(-0.1, 0.36, 0, 0.13, 0.72, 0.14, w); k.box(0.1, 0.36, 0, 0.13, 0.72, 0.14, w);
    GEO.body = b.geometry(); GEO.skin = k.geometry(); }
  GEO.towel = new THREE.BoxGeometry(0.9, 0.03, 1.9).translate(0, 0.02, 0);
  return GEO;
}
const SKIN = [0xf1c7a5, 0xd9a27e, 0xb07a55, 0x8d5a3b, 0x6b4229, 0xf4d3b8];
const SHIRT = [0xff5a5f, 0x2bb3ff, 0xffd23f, 0x2fd18a, 0xff8fc0, 0xffffff, 0x7d6cf0, 0xff9a3c, 0x1f2a44];

// ---- torres de salva-vidas (6 formatos, cores candy), feitas em código
function lifeguard(b, L, W) {
  const x = L.x, z = L.z, c = C(L.col), c2 = C(L.col2), wh = C(0xffffff), wood = C(0xcfc6b4); const y0 = 2.3;
  for (const [dx, dz] of [[-1.3, -1.1], [1.3, -1.1], [-1.3, 1.1], [1.3, 1.1]]) b.box(x + dx, y0 / 2, z + dz, 0.2, y0, 0.2, wh);
  b.box(x, y0 + 0.08, z, 3.8, 0.16, 3.0, wood); // piso
  b.box(x - 1.1 - 2.0, y0 / 2, z, 4.2, 0.12, 1.1, wood, { ry: 0 }); // rampa (visual)
  for (let i = 0; i < 6; i++) b.box(x - 3.0 - i * 0.02, (i + 1) * 0.36, z, 0.6, 0.08, 1.1, wood);
  b.box(x + 2.05, y0 + 0.55, z, 0.08, 0.9, 3.0, wh); // guarda-corpo do mar
  const t = L.type, yc = y0 + 0.16;
  if (t === 0) { b.box(x - 0.2, yc + 1.3, z, 3.0, 2.6, 2.6, c); b.box(x - 0.2, yc + 2.75, z, 3.6, 0.3, 3.2, c2); b.box(x + 1.31, yc + 1.5, z, 0.04, 1.0, 1.9, C(0x2b4556)); }
  else if (t === 1) { b.addGeo(new THREE.CylinderGeometry(1.5, 1.5, 2.6, 14), new THREE.Matrix4().makeTranslation(x - 0.2, yc + 1.3, z), c); b.addGeo(new THREE.ConeGeometry(1.9, 1.0, 14), new THREE.Matrix4().makeTranslation(x - 0.2, yc + 3.1, z), c2); b.box(x + 1.27, yc + 1.5, z, 0.2, 0.9, 1.6, C(0x2b4556)); }
  else if (t === 2) { b.box(x - 0.3, yc + 1.2, z, 2.8, 2.4, 2.6, c); b.box(x - 0.3, yc + 2.7, z, 2.0, 0.6, 1.9, c2); b.box(x - 0.3, yc + 3.2, z, 1.2, 0.4, 1.2, c); b.addGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 12).rotateZ(Math.PI / 2), new THREE.Matrix4().makeTranslation(x + 1.12, yc + 1.4, z), C(0x2b4556)); }
  else if (t === 3) { b.box(x - 0.2, yc + 1.1, z, 3.0, 2.2, 2.6, c); b.addGeo(new THREE.CylinderGeometry(1.6, 1.6, 3.3, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), new THREE.Matrix4().makeTranslation(x - 0.2, yc + 2.2, z), c2); b.box(x + 1.31, yc + 1.3, z, 0.04, 0.9, 1.9, C(0x2b4556)); }
  else if (t === 4) { const cols = [0xff5a5a, 0xffa347, 0xffd84d, 0x4fcf6a, 0x3f8cff, 0x9c6cff]; for (let i = 0; i < 6; i++) b.box(x - 0.2, yc + 1.3, z - 1.25 + i * 0.5 + 0.25, 3.0, 2.6, 0.5, C(cols[i])); b.box(x - 0.2, yc + 2.75, z, 3.5, 0.3, 3.2, wh); b.box(x + 1.31, yc + 1.5, z, 0.04, 1.0, 1.9, C(0x2b4556)); }
  else { b.box(x - 0.6, yc + 1.3, z, 2.2, 2.6, 2.6, c); const g = new THREE.CylinderGeometry(1.5, 1.5, 2.6, 3, 1); b.addGeo(g, new THREE.Matrix4().makeTranslation(x + 0.55, yc + 1.3, z), c); b.box(x - 0.3, yc + 2.75, z, 3.6, 0.3, 3.0, c2); }
  b.box(x + 1.7, yc + 3.3, z + 1.2, 0.06, 4.0, 0.06, wh); b.box(x + 1.7, yc + 4.9, z + 1.55, 0.03, 0.55, 0.7, C(0xffd23f)); // mastro + bandeira
}

export class Praia113 {
  constructor(G) {
    this.G = G; this.P = makePlan(); this.chunks = new Map(); this.t = 0; this.mapDone = false; this.stats = { built: 0, freed: 0, maxMs: 0 };
    this.group = new THREE.Group(); this.group.name = 'praia113'; G.scene.add(this.group);
    // terra + distrito + limites (barcos, aviões, prancha, minimapa)
    HOOKS.lands.push(isLand); this._dist = HOOKS.dist; HOOKS.dist = (x, z) => this.dist(x, z) || (this._dist ? this._dist(x, z) : null);
    BOUNDS.z1 = Math.max(BOUNDS.z1, Z1 + 220); if (AIRSPACE) AIRSPACE.z1 = Math.max(AIRSPACE.z1, Z1 + 600);
    this.addRoads(); this.addBlocks(); this.addColliders(); this.addPier(); this.addFence();
    this.P.palms = this.P.palms.filter(([x, z]) => !this.nearRoad(x, z, 1.2) && !this.fenceAt(x, z));
    for (const [x, z] of this.P.palms) addCircle(x, z, 0.4);
    this.buildLOD();
    this.initActs();
  }
  dist(x, z) {
    if (z < Z0 || z > Z1 + 40 || x < 25 || x > 700) return null; const A = P113.area;
    if (x > 322) return z < 2400 ? A.beach : z < 4200 ? A.hotels : z < 5100 ? A.gulls : A.end;
    if (z > MALL.z0 - 8 && z < MALL.z1 + 8) return A.mall;
    if (z < 2400) return A.deco; if (x < 122 && z < ZE) return A.canal; return z < 5100 ? A.row : A.north;
  }
  // vias novas: reaproveitam os nós finais da Collins e da Washington (z = 600); trânsito e GPS funcionam sozinhos
  addRoads() {
    const defs = [['z', 60, 600, 2400, 'Av. Collins Solara'], ['z', 180, 600, 2400, 'Rua Washington'], ['x', 2400, 60, 180, 'Rua 17 Sul · Curva da Collins'],
      ['z', 60, 2400, ZE, 'Av. do Canal'], ['z', 180, 2400, ZE, 'Av. Collins Norte'], ['x', ZE, 60, 180, 'Rua 38 Sul · Retorno do Molhe'], ['x', ZE, 180, 296, 'Acesso ao Molhe']];
    for (const z of AZ) defs.push(['x', z, 60, 296, sname(z)]);
    for (const z of BRZ) { defs.push(['x', z, 60, 180, 'Ponte da ' + sname(z)]); defs.push(['x', z, 180, 296, sname(z) + ' · acesso à praia']); }
    defs.push(['x', 2400, 180, 296, 'Rua 17 Sul · acesso à praia']);
    const mine = this.lines = defs.map(([axis, c, a, b, name]) => { const l = { axis, c, a, b, kind: 'city', w: 7, name, p113: true }; LINES.push(l); return l; });
    const nodeAt = (x, z) => { for (const n of NODES) if (Math.abs(n.x - x) < 0.5 && Math.abs(n.z - z) < 0.5) return n; const n = { id: NODES.length, x, z, segs: [], light: false, phase: (NODES.length * 7.3) % 22 }; NODES.push(n); return n; };
    this.segs = [];
    for (const l of mine) {
      const ts = new Set([l.a, l.b]);
      for (const o of mine) { if (o.axis === l.axis) continue; if (o.c >= l.a && o.c <= l.b && l.c >= o.a && l.c <= o.b) ts.add(o.c); }
      const arr = [...ts].sort((a, b) => a - b); l.nodes = arr.map(t => l.axis === 'z' ? nodeAt(l.c, t) : nodeAt(t, l.c));
      for (let i = 0; i < arr.length - 1; i++) { const A = l.nodes[i], B = l.nodes[i + 1]; const s = { id: SEGS.length, a: A, b: B, line: l, axis: l.axis, len: Math.hypot(B.x - A.x, B.z - A.z), w: l.w, kind: 'city', p113: true }; SEGS.push(s); A.segs.push(s); B.segs.push(s); this.segs.push(s); }
    }
  }
  nearRoad(x, z, m = 0) { for (const l of this.lines) { if (l.axis === 'z') { if (Math.abs(x - l.c) <= l.w + 4 + m && z >= l.a - l.w - 4 - m && z <= l.b + l.w + 4 + m) return true; } else if (Math.abs(z - l.c) <= l.w + 4 + m && x >= l.a - l.w - 4 - m && x <= l.b + l.w + 4 + m) return true; } return false; }
  addBlocks() {
    this.blocks = []; const push = (x0, x1, z0, z1) => { const b = { x0, x1, z0, z1, kind: 'p113', ix0: x0, ix1: x1, iz0: z0, iz1: z1 }; BLOCKS.push(b); this.blocks.push(b); };
    const sA = [600, ...AZ, 2400]; for (let i = 0; i < sA.length - 1; i++) { const z0 = Math.max(sA[i], Z0 + 2), z1 = sA[i + 1]; push(60, 180, z0, z1); push(180, z0 < 740 ? 286 : 306, z0, z1); }
    const sB = [2400, ...BRZ, ZE]; for (let i = 0; i < sB.length - 1; i++) { push(118, 180, sB[i], sB[i + 1]); push(180, 306, sB[i], sB[i + 1]); }
  }
  // colisores: mesmos retângulos que desenham os prédios
  addColliders() {
    const P = this.P;
    for (const b of P.bld) {
      if (b.kind === 'meialua') { for (const s of this.crescent(b)) addBox(s.bx0, s.bz0, s.bx1, s.bz1, b.h + 1); continue; }
      addBox(b.x0, b.z0, b.x1, b.z1, b.h + 1);
      if (b.kind === 'torre' || b.kind === 'mimo' || b.kind === 'condo') { /* pódio igual ao corpo */ }
    }
    for (const k of P.kiosks) addBox(k.x - k.w / 2, k.z - k.d / 2, k.x + k.w / 2, k.z + k.d / 2, 3.4);
    for (const L of P.lg) { addBox(L.x - 1.9, L.z - 1.5, L.x + 2.1, L.z + 1.5, 6.5); }
  }
  crescent(b) { // Grande Hotel Meia-Lua: 12 blocos num arco côncavo voltado para o mar
    if (b._segs) return b._segs; const out = [], zm = (b.z0 + b.z1) / 2, cx = 362, R0 = 148, R1 = 166, n = 12;
    for (let i = 0; i < n; i++) { const a0 = (140 + i * 80 / n) * Math.PI / 180, a1 = (140 + (i + 1) * 80 / n) * Math.PI / 180, am = (a0 + a1) / 2;
      const rm = (R0 + R1) / 2, x = cx + Math.cos(am) * rm, z = zm + Math.sin(am) * rm, len = 2 * R1 * Math.sin((a1 - a0) / 2) + 0.6, dep = R1 - R0;
      const ry = -am; const hx = Math.abs(Math.cos(ry)) * dep / 2 + Math.abs(Math.sin(ry)) * len / 2, hz = Math.abs(Math.sin(ry)) * dep / 2 + Math.abs(Math.cos(ry)) * len / 2;
      out.push({ x, z, len, dep, ry: Math.PI / 2 - am, h: b.h - Math.abs(i - (n - 1) / 2) * 1.6, bx0: x - hx * 0.82, bx1: x + hx * 0.82, bz0: z - hz * 0.82, bz1: z + hz * 0.82 }); }
    return (b._segs = out);
  }
  addPier() { // Molhe da Ponta Norte: píer de pesca de tábuas
    const p = this.pier = { x0: 324, x1: 562, z0: 5637, z1: 5643, y: 1.3, ramp: [324, 0.25, 352, 1.3], p113: true }; PIERS.push(p);
    for (const [a, b] of [[p.z0 - 0.35, p.z0], [p.z1, p.z1 + 0.35]]) { const r = addBox(352, a, p.x1, b, 40); r.rail = true; r.y0 = 1.0; }
    const end = addBox(p.x1, p.z0 - 0.35, p.x1 + 0.35, p.z1 + 0.35, 40); end.rail = true; end.y0 = 1.0;
  }
  // embaixo da rampa da Ponte do Mar (onde ela passa alta sobre a areia nova): canteiro cercado, só para quem está no chão
  addFence() {
    this.fence = []; const pt = this.G.ponte; if (!pt || !pt._deck) return;
    for (let z = 681; z < 840; z += 2) {
      let xa = null, xb = null, ya = 0, yb = 0;
      for (let x = 286; x < 470; x += 0.5) { const r = pt._deck(x, z + 1); if (r) { if (xa == null) { xa = x; ya = r.y; } xb = x; yb = r.y; } }
      if (xa == null) continue;
      for (const [xe, ye, sd] of [[xa, ya, -1], [xb, yb, 1]]) {
        const base = baseGroundY(xe, z + 1); if (ye - Math.max(base, WATER_Y) < 0.75 || xe > 458) continue;
        const x0 = sd < 0 ? xe - 1.5 : xe + 0.5, x1 = sd < 0 ? xe - 0.5 : xe + 1.5; const b = addBox(x0, z, x1, z + 2, 1.3); b.land = true; b.rail = true; this.fence.push(b);
      }
    }
  }
  fenceAt(x, z) { for (const b of this.fence) if (x > b.x0 - 2 && x < b.x1 + 2 && z > b.z0 - 2 && z < b.z1 + 2) return true; const pt = this.G.ponte; return !!(pt && pt._deck && z < 860 && pt._deck(x, z)); }
  // silhueta distante: uma malha só, caixas um pouco menores por dentro dos prédios detalhados
  buildLOD() {
    const b = new MeshBuilder();
    for (const o of this.P.bld) { if (o.h < 10) continue; const col = C(o.col).multiplyScalar(0.82);
      if (o.kind === 'meialua') { for (const s of this.crescent(o)) b.box(s.x, s.h / 2, s.z, s.len - 1.2, s.h - 0.6, s.dep - 1.2, col, { ry: s.ry }); continue; }
      b.box((o.x0 + o.x1) / 2, o.h / 2, (o.z0 + o.z1) / 2, o.x1 - o.x0 - 1.2, o.h - 0.6, o.z1 - o.z0 - 1.2, col); }
    const m = this.lod = new THREE.Mesh(b.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true })); m.name = 'praia113-silhueta'; this.group.add(m);
  }

  // ---------------------------------------------------------------- trechos (chunks) de 250 m
  mats() {
    if (this.M) return this.M; const S = this.G.world || {}, WM = S.M || {};
    const fb = (c) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, color: c || 0xffffff });
    const M = this.M = { deco: WM.deco || fb(), tower: WM.tower || fb(), misc: WM.misc || fb(), metal: WM.metal || fb(), road: WM.road || fb(0x555555), walk: WM.walk || fb(), grass: WM.grass || fb(0x6a9a4a), plaza: WM.plaza || fb(), sand: WM.sand || fb(0xecd9a6), pool: WM.pool || fb(0x38d4e8), shop: WM.shop || null, neon: WM.neon || [fb()], lampHead: WM.lampHead || new THREE.MeshBasicMaterial({ color: 0xfff1d0 }) };
    const names = P113.signs; M.signTex = canvasTex(512, 1024, (g, w) => { names.forEach((n, i) => { g.fillStyle = P113.signBg; g.fillRect(0, i * 64, w, 64); g.fillStyle = P113.signFg; g.font = '800 38px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, w / 2, i * 64 + 34, w - 20); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, i * 64 + 60, w, 4); }); }, { clamp: true });
    M.sign = new THREE.MeshBasicMaterial({ map: M.signTex, toneMapped: false });
    return M;
  }
  chunkRange(i) { return [Z0 + i * CH, Z0 + (i + 1) * CH]; }
  buildChunk(i) {
    const t0 = performance.now(); const [za, zb] = this.chunkRange(i); const M = this.mats(), Gg = sharedGeo(); const P = this.P; const W = C(0xffffff);
    const B = { deco: new MeshBuilder(), tower: new MeshBuilder(), misc: new MeshBuilder(), metal: new MeshBuilder(), road: new MeshBuilder(), walk: new MeshBuilder(), grass: new MeshBuilder(), plaza: new MeshBuilder(), sand: new MeshBuilder(), pool: new MeshBuilder(), shop: new MeshBuilder(), sign: new MeshBuilder(), neon: M.neon.map(() => new MeshBuilder()) };
    const inZ = (z) => z >= za && z < zb; const g = new THREE.Group(); g.name = 'praia113-' + i;
    // chão: cidade (concreto claro), areia inclinada, fundo raso
    const zA = Math.max(za, Z0), zB = Math.min(zb, Z1);
    const plaza = (x0, x1, z0, z1) => { if (z1 > z0 && x1 > x0) B.plaza.hrect(x0, z0, x1, z1, -0.01, W, 24); };
    if (zb <= CAN.z0 || za >= CAN.z1) { const k0 = Math.max(zA, 930), k1 = Math.min(zB, 1160); if (k1 > k0) { plaza(30, 332, zA, k0); plaza(44, 332, k0, k1); plaza(30, 332, k1, zB); } else plaza(30, 332, zA, zB); } else { plaza(30, 332, zA, Math.max(zA, CAN.z0)); plaza(30, 332, Math.min(zB, CAN.z1), zB); const c0 = Math.max(zA, CAN.z0), c1 = Math.min(zB, CAN.z1); plaza(30, CAN.x0, c0, c1); plaza(CAN.x1, 332, c0, c1); for (const bz of BRZ) if (bz + 11.5 > c0 && bz - 11.5 < c1) plaza(CAN.x0, CAN.x1, Math.max(c0, bz - 11.5), Math.min(c1, bz + 11.5)); }
    { const xs = [322, 330, 360, 390, 420, 480, 590]; for (let k = 0; k < xs.length - 1; k++) { const xa = xs[k], xb = xs[k + 1], ya = xa > 330 ? -(xa - 330) * 0.011 : 0, yb = xb > 330 ? -(xb - 330) * 0.011 : 0; const n = new THREE.Vector3(ya - yb, xb - xa, 0).normalize();
      B.sand.quad([xa, ya, zB], [xb, yb, zB], [xb, yb, zA], [xa, ya, zA], [n.x, n.y, 0], [[xa / 20, zB / 20], [xb / 20, zB / 20], [xb / 20, zA / 20], [xa / 20, zA / 20]], W); } }
    // mureta oeste (baía) e grade
    for (let z = zA; z < zB; z += 10) { const z2 = Math.min(zB, z + 10), xw = XW(z + 5); B.misc.box(xw - 1, -1.5, (z + z2) / 2, 2, 3, z2 - z, C(0xb9b2a4)); B.misc.box(xw + 0.2, 1.0, (z + z2) / 2, 0.18, 0.08, z2 - z, W); for (let zz = z; zz < z2; zz += 3) B.misc.box(xw + 0.2, 0.5, zz, 0.12, 1, 0.12, C(0xeeeeee)); }
    // canal: paredes, bordas e pontes
    if (zb > CAN.z0 && za < CAN.z1) { const c0 = Math.max(za, CAN.z0), c1 = Math.min(zb, CAN.z1); const wc = C(0xcfc7b8);
      let z = c0; const cuts = BRZ.filter(bz => bz > c0 - 12 && bz < c1 + 12).flatMap(bz => [bz - 11.5, bz + 11.5]); const stops = [c0, ...cuts.filter(v => v > c0 && v < c1), c1].sort((a, b) => a - b);
      for (let k = 0; k < stops.length - 1; k++) { const s0 = stops[k], s1 = stops[k + 1]; if (onBr((s0 + s1) / 2)) continue; for (const xw of [CAN.x0 + 0.5, CAN.x1 - 0.5]) { B.misc.box(xw, -1.4, (s0 + s1) / 2, 1, 3.0, s1 - s0, wc); B.misc.box(xw + (xw < 97 ? -0.2 : 0.2), 0.12, (s0 + s1) / 2, 1.4, 0.24, s1 - s0, W); } }
      if (inZ(CAN.z0)) B.misc.box(97, -1.4, CAN.z0 - 0.5, CAN.x1 - CAN.x0, 3, 1, wc); if (inZ(CAN.z1)) B.misc.box(97, -1.4, CAN.z1 + 0.5, CAN.x1 - CAN.x0, 3, 1, wc);
      for (const bz of BRZ) { if (!inZ(bz)) continue; B.misc.box(97, -0.55, bz, CAN.x1 - CAN.x0, 1.0, 23, C(0xd8d0c2)); for (const sd of [-1, 1]) { B.misc.box(97, 0.55, bz + sd * 11.3, CAN.x1 - CAN.x0 + 4, 0.9, 0.5, C(0xf2ece0)); for (let x = CAN.x0 + 2; x < CAN.x1 - 1; x += 4) B.misc.box(x, 1.15, bz + sd * 11.3, 0.3, 0.3, 0.6, C(0xe2c178)); }
        B.misc.box(97, -1.0, bz - 11.6, 20, 1.4, 0.4, C(0xbfb6a6)); B.misc.box(97, -1.0, bz + 11.6, 20, 1.4, 0.4, C(0xbfb6a6)); }
    }
    // vias e calçadas (os SEGS novos, cortados no trecho)
    for (const s of this.segs) this.drawSeg(B, s, za, zb);
    for (const n of new Set(this.segs.flatMap(s => [s.a, s.b]))) { if (!inZ(n.z) || n.segs.length < 2) continue; const w = 7; const mine = n.segs.every(s => s.p113); if (!mine && n.z < 620) continue;
      B.road.quad([n.x - w, 0.02, n.z + w], [n.x + w, 0.02, n.z + w], [n.x + w, 0.02, n.z - w], [n.x - w, 0.02, n.z - w], [0, 1, 0], [[0.3, 0.1], [0.36, 0.1], [0.36, 0.16], [0.3, 0.16]], W);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const cx = n.x + sx * 9, cz = n.z + sz * 9; B.walk.box(cx, 0.08, cz, 4, 0.16, 4, C(0xe8e2d6), { noTop: true }); B.walk.hrect(cx - 2, cz - 2, cx + 2, cz + 2, 0.16, W, 4); } }
    if (i === 0) for (const x of [60, 180]) B.road.quad([x - 7, 0.07, 690], [x + 7, 0.07, 690], [x + 7, 0.07, 619], [x - 7, 0.07, 619], [0, 1, 0], [[0, 690 / 20], [1, 690 / 20], [1, 619 / 20], [0, 619 / 20]], W); // ACDM-113: Collins e Washington atravessam a faixa verde antiga (z 615–680)
    if (i === 0) for (const x of [60, 180]) { B.road.quad([x - 7, 0.18, 615], [x + 7, 0.18, 615], [x + 7, 0.18, 603], [x - 7, 0.18, 603], [0, 1, 0], [[0, 615 / 20], [1, 615 / 20], [1, 603 / 20], [0, 603 / 20]], W); B.road.quad([x - 7, 0.025, 619], [x + 7, 0.025, 619], [x + 7, 0.18, 615], [x - 7, 0.18, 615], [0, 0.999, 0.04], [[0, 619 / 20], [1, 619 / 20], [1, 615 / 20], [0, 615 / 20]], W); } // emenda com a calçada da Rua 5 Sul
    // lotes (calçada de pedra portuguesa clara) com meio-fio
    for (const b of this.blocks) { const z0 = Math.max(za, b.z0 + 11), z1 = Math.min(zb, b.z1 - 11); if (z1 <= z0) continue; const x0 = b.x0 + 11, x1 = b.x1 >= 300 ? b.x1 : b.x1 - 11; if (x1 <= x0) continue;
      B.walk.hrect(x0, z0, x1, z1, 0.16, C(0xf3ece0), 4); if (b.x1 >= 300) B.walk.box(b.x1, 0.08, (z0 + z1) / 2, 0.3, 0.16, z1 - z0, C(0xe8e2d6), { noTop: true }); }
    // calçadão: pedra clara ondulada (zona A) e tábuas (zona B)
    this.drawWalk(B, za, zb, i);
    // parques
    for (const p of P.parks) { const z0 = Math.max(za, p.z0), z1 = Math.min(zb, p.z1); if (z1 <= z0) continue; B.grass.hrect(p.x0 + 1, z0 + 1, p.x1 - 1, z1 - 1, 0.19, W, 6); this.parkDeco(B, p, za, zb); }
    // Passeio Limoeiro (pedestres)
    if (za < MALL.z1 && zb > MALL.z0) { for (const [x0, x1] of [[67, 173], [187, 300]]) { B.walk.hrect(x0, MALL.z0, x1, MALL.z1, 0.05, C(0xf6efe2), 3); for (let x = x0 + 3; x < x1 - 2; x += 6) B.misc.box(x, 0.07, (MALL.z0 + MALL.z1) / 2, 2.6, 0.04, MALL.z1 - MALL.z0 - 2, C(0x3b3b3b)); } }
    // piscinas
    for (const q of P.pools) { const cz = (q.z0 + q.z1) / 2; if (!inZ(cz) || q.x1 - q.x0 < 6) continue; B.misc.box((q.x0 + q.x1) / 2, 0.24, cz, q.x1 - q.x0 + 4, 0.16, q.z1 - q.z0 + 4, C(0xf4efe6)); B.pool.hrect(q.x0, q.z0, q.x1, q.z1, 0.33, W); }
    // prédios
    for (const b of P.bld) { const cz = (b.z0 + b.z1) / 2; if (inZ(cz)) this.drawBld(B, b); }
    for (const k of P.kiosks) if (inZ(k.z)) { B.misc.box(k.x, 1.4, k.z, k.w, 2.8, k.d, C(0xfaf6ee)); B.misc.box(k.x, 3.0, k.z, k.w + 1.6, 0.25, k.d + 1.6, C(k.col)); B.misc.box(k.x, 3.35, k.z, 1.2, 0.5, 1.2, C(k.col)); }
    const lgB = B.misc; for (const L of P.lg) if (inZ(L.z)) lifeguard(lgB, L, W);
    for (const [x, z, len] of P.hedges) if (inZ(z)) { B.misc.box(x, 0.55, z, 1.6, 0.9, len, C(0x3f7d3a)); B.misc.box(x, 1.05, z, 1.2, 0.3, len - 1, C(0x5a9a45)); }
    // molhe (píer de pesca) e pedras do fim da ilha
    if (inZ(5640) || inZ(Z1 - 1)) this.drawEnd(B, za, zb);
    if (i === 0) this.drawFence(B);
    // meshes
    const add = (mb, mat, shadow) => { if (!mb.count || !mat) return; const m = new THREE.Mesh(mb.geometry(), mat); m.receiveShadow = true; if (shadow) m.castShadow = true; g.add(m); };
    add(B.plaza, M.plaza); add(B.sand, M.sand); add(B.road, M.road); add(B.walk, M.walk); add(B.grass, M.grass); add(B.pool, M.pool); add(B.deco, M.deco, true); add(B.tower, M.tower, true); add(B.misc, M.misc, true); add(B.metal, M.metal); add(B.sign, M.sign); if (M.shop) add(B.shop, M.shop);
    B.neon.forEach((mb, k) => add(mb, M.neon[k]));
    this.instChunk(g, za, zb, i);
    this.group.add(g); this.chunks.set(i, { g, za, zb });
    const ms = performance.now() - t0; this.stats.built++; this.stats.maxMs = Math.max(this.stats.maxMs, ms);
  }
  drawSeg(B, s, za, zb) {
    const W = C(0xffffff), w = s.w, along = s.axis === 'z'; let lo = along ? Math.min(s.a.z, s.b.z) : Math.min(s.a.x, s.b.x), hi = along ? Math.max(s.a.z, s.b.z) : Math.max(s.a.x, s.b.x); const c = along ? s.a.x : s.a.z;
    if (!along) { if (c < za || c >= zb) return; } else { if (hi < za || lo >= zb) return; }
    const nA = along ? (s.a.z < s.b.z ? s.a : s.b) : (s.a.x < s.b.x ? s.a : s.b), nB = nA === s.a ? s.b : s.a;
    let l0 = lo + (nA.segs.length > 1 ? w : 0), l1 = hi - (nB.segs.length > 1 ? w : 0); if (along) { l0 = Math.max(l0, za); l1 = Math.min(l1, zb); }
    if (l1 > l0) { const vr = 1 / 20; if (along) B.road.quad([c - w, 0.02, l1], [c + w, 0.02, l1], [c + w, 0.02, l0], [c - w, 0.02, l0], [0, 1, 0], [[0, l1 * vr], [1, l1 * vr], [1, l0 * vr], [0, l0 * vr]], W);
      else B.road.quad([l0, 0.02, c + w], [l1, 0.02, c + w], [l1, 0.02, c - w], [l0, 0.02, c - w], [0, 1, 0], [[1, l0 * vr], [1, l1 * vr], [0, l1 * vr], [0, l0 * vr]], W); }
    const sl0 = along ? Math.max(lo, za, 613) : lo, sl1 = along ? Math.min(hi, zb) : hi; if (sl1 <= sl0) return;
    for (const sd of [-1, 1]) { const off = c + sd * (w + 2); const cx = along ? off : (sl0 + sl1) / 2, cz = along ? (sl0 + sl1) / 2 : off;
      if (!along && sd < 0 && false) continue;
      B.walk.box(cx, 0.08, cz, along ? 4 : sl1 - sl0, 0.16, along ? sl1 - sl0 : 4, C(0xe8e2d6), { noTop: true });
      B.walk.hrect(along ? off - 2 : sl0, along ? sl0 : off - 2, along ? off + 2 : sl1, along ? sl1 : off + 2, 0.16, W, 4); }
    // postes da rua
    for (let t = Math.ceil((sl0 + 15) / 32) * 32; t < sl1 - 10; t += 32) for (const sd of [-1, 1]) { const off = c + sd * (w + 0.7); (this._lampQ || (this._lampQ = [])).push(along ? [off, t, sd > 0 ? Math.PI : 0] : [t, off, sd > 0 ? -Math.PI / 2 : Math.PI / 2]); }
  }
  drawWalk(B, za, zb, i) {
    const zs = Math.max(za, 830), ze = Math.min(zb, Z1 - 10); const W = C(0xffffff);
    if (ze > zs) {
      const zAe = Math.min(ze, 2400); if (zAe > zs) { B.walk.hrect(309, zs, 323.5, zAe, 0.04, C(0xf6eee0), 4); for (let z = Math.ceil(zs / 6) * 6; z < zAe; z += 6) B.misc.box(316 + Math.sin(z * 0.21) * 4.2, 0.055, z, 3.2, 0.02, 1.2, C(0x2f3336)); }
      const zBs = Math.max(zs, 2400); if (ze > zBs) { B.misc.box(316.2, 0.02, (zBs + ze) / 2, 14.4, 0.08, ze - zBs, C(0xa5804f)); for (let z = Math.ceil(zBs / 0.9) * 0.9; z < ze; z += 0.9) B.misc.box(316.2, 0.065, z, 14, 0.02, 0.78, C(((z / 0.9) | 0) % 3 ? 0xb88f5a : 0xc79d66)); B.misc.box(309.1, 0.2, (zBs + ze) / 2, 0.2, 0.3, ze - zBs, C(0x8a6a40)); B.misc.box(323.3, 0.2, (zBs + ze) / 2, 0.2, 0.3, ze - zBs, C(0x8a6a40)); }
    }
    if (i === 0) { // desvio do calçadão em volta do pé da rampa da Ponte do Mar
      const pts = [[316, 662], [300, 668], [284, 680], [284, 790], [300, 815], [316, 830]];
      for (let k = 0; k < pts.length - 1; k++) { const [x0, z0] = pts[k], [x1, z1] = pts[k + 1]; const len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0); B.walk.box((x0 + x1) / 2, 0.03, (z0 + z1) / 2, 9, 0.06, len + 4, C(0xf6eee0), { ry, u: 4, v: 4 }); }
    }
    // dunas com capim (aveia-do-mar) e cerquinha de ripas, com passagens nas ruas e torres
    const gap = (z) => AZ.concat(BRZ, [2400, ZE]).some(s => Math.abs(z - s) < 6) || this.P.lg.some(l => Math.abs(l.z - z) < 4);
    for (let z = Math.max(za, 850); z < Math.min(zb, Z1 - 30); z += 10) { if (gap(z) || gap(z + 10)) continue; B.misc.box(331, 0.12, z + 5, 10, 0.34, 10.4, C(0xe6d3a0)); B.misc.box(331, 0.3, z + 5, 6, 0.2, 10.4, C(0xdcc790)); for (let zz = z; zz < z + 10; zz += 2.5) B.misc.box(336.6, 0.45, zz, 0.08, 0.9, 0.12, C(0xbfa77a)); B.misc.box(336.6, 0.75, z + 5, 0.05, 0.08, 10, C(0xbfa77a)); }
  }
  parkDeco(B, p, za, zb) {
    const W = C(0xffffff); const cz = (p.z0 + p.z1) / 2, cx = (p.x0 + p.x1) / 2; if (!(cz >= za && cz < zb)) return;
    if (p.kind === 'artes') { B.misc.addGeo(new THREE.CylinderGeometry(7, 7.5, 0.7, 24), new THREE.Matrix4().makeTranslation(cx, 0.5, cz), C(0xf1ece2)); B.pool.addGeo(new THREE.CircleGeometry(6.4, 24).rotateX(-Math.PI / 2), new THREE.Matrix4().makeTranslation(cx, 0.86, cz), W); B.misc.addGeo(new THREE.CylinderGeometry(0.5, 0.8, 3, 10), new THREE.Matrix4().makeTranslation(cx, 2.2, cz), C(0xf1ece2));
      for (const [dx, dz] of [[-30, -30], [30, -30], [-30, 30], [30, 30]]) { B.misc.box(cx + dx, 1.8, cz + dz, 0.8, 3.6, 0.8, C(0x7a5a3a)); B.misc.addGeo(new THREE.IcosahedronGeometry(4.5, 0).scale(1.4, 0.7, 1.4), new THREE.Matrix4().makeTranslation(cx + dx, 5, cz + dz), C(0x3f7d3a)); } }
    if (p.kind === 'gaivotas' || p.kind === 'oceanico') { for (let z = p.z0 + 30; z < p.z1 - 20; z += 46) { const x = p.x0 + 30 + ((z / 46) | 0) % 2 * 40; for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) B.misc.box(x + dx, 1.4, z + dz, 0.25, 2.8, 0.25, W); B.misc.box(x, 3.0, z, 8.4, 0.3, 8.4, C(P113.accent[((z / 46) | 0) % 6])); B.misc.box(x, 0.55, z, 3.6, 0.1, 1.2, C(0x9a7652)); } }
    if (p.kind === 'gaivotas') { const x = p.x0 + 70, z = cz; for (const [dx, h] of [[-4, 3], [0, 4.2], [4, 3]]) B.misc.box(x + dx, h / 2, z, 0.3, h, 0.3, C(0xff6fa6)); B.misc.box(x, 4.3, z, 9, 0.3, 0.3, C(0xffd23f)); B.misc.box(x + 6, 1, z + 6, 4, 0.3, 1.2, C(0x2ab3b8)); }
    if (p.kind === 'farol' || p.kind === 'jardim' || p.kind === 'molhe') { for (let z = p.z0 + 8; z < p.z1 - 4; z += 14) B.misc.box(p.x1 - 6, 0.45, z, 0.6, 0.5, 2.2, C(0x9a7652)); }
  }
  drawFence(B) { for (const f of this.fence) { const x = (f.x0 + f.x1) / 2, z = (f.z0 + f.z1) / 2, y = Math.max(baseGroundY(x, z), WATER_Y - 0.5); B.misc.box(x, y + 0.45, z, 0.9, 0.9 + Math.max(0, -y), 2.0, C(0xd9d2c4)); B.misc.box(x, y + 1.0, z, 0.5, 0.35, 2.0, C(0x5a9a45)); } }
  drawEnd(B, za, zb) {
    const W = C(0xffffff); const p = this.pier, wood = C(0xa07a4e); const cx = (p.x0 + p.x1) / 2;
    if (5640 >= za && 5640 < zb) { B.misc.box((352 + p.x1) / 2, p.y - 0.12, 5640, p.x1 - 352, 0.24, p.z1 - p.z0, wood); const rl = 352 - p.x0; B.misc.box(p.x0 + rl / 2, (p.ramp[1] + p.y) / 2 - 0.12, 5640, rl + 0.4, 0.24, p.z1 - p.z0, wood, {});
      for (let x = 356; x < p.x1; x += 8) for (const sd of [-1, 1]) { B.misc.box(x, (p.y - 4) / 2, 5640 + sd * 3.2, 0.5, p.y + 4, 0.5, C(0x6e5438)); }
      for (const sd of [-1, 1]) { B.misc.box((352 + p.x1) / 2, p.y + 0.55, 5640 + sd * 3.15, p.x1 - 352, 0.1, 0.12, W); for (let x = 352; x < p.x1; x += 3) B.misc.box(x, p.y + 0.3, 5640 + sd * 3.15, 0.1, 0.6, 0.1, W); }
      B.misc.box(p.x1 - 6, p.y + 1.6, 5640, 4, 3.0, 5, C(0xfaf6ee)); B.misc.box(p.x1 - 6, p.y + 3.25, 5640, 5, 0.3, 6, C(0x2ab3b8)); }
    if (Z1 - 1 >= za && Z1 - 1 < zb) { const r = rng(5680); for (let x = 30; x < 470; x += 3.2) { const y = x > 330 ? -(x - 330) * 0.011 : 0; B.misc.addGeo(new THREE.DodecahedronGeometry(1.6 + r() * 1.1, 0), new THREE.Matrix4().makeTranslation(x, y - 0.2, Z1 + 0.8 + r() * 1.5), C(0x8d8a84).multiplyScalar(0.85 + r() * 0.3)); } B.misc.box(180, -1.5, Z1 + 0.5, 300, 3, 1, C(0xb9b2a4)); }
  }

  // prédios: art déco (vitrines no térreo, marquise, faixas, neon), MiMo (varandas), torres de vidro, apartamentos do canal, museu, concha, Meia-Lua
  drawBld(B, b) {
    const W = C(0xffffff), col = C(b.col), acc = C(b.acc || 0x2ab3b8); const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2; const ry = b.face < 0 ? -Math.PI / 2 : Math.PI / 2; const w = b.z1 - b.z0, d = b.x1 - b.x0, h = b.h;
    const fx = Math.sin(ry); const front = cx + fx * d / 2; // x da fachada
    const sign = (si, x, y, z, sw, face) => { if (si < 0) return; const sh = sw / 8; const v0 = 1 - (si + 1) / 16, v1 = 1 - si / 16, f = face; B.sign.quad([x + f * 0.08, y - sh / 2, z + f * sw / 2], [x + f * 0.08, y - sh / 2, z - f * sw / 2], [x + f * 0.08, y + sh / 2, z - f * sw / 2], [x + f * 0.08, y + sh / 2, z + f * sw / 2], [f, 0, 0], [[0, v0], [1, v0], [1, v1], [0, v1]], W); };
    const shops = (x, f, z0, z1) => { if (!this.M.shop) return; const span = z1 - z0, n = Math.max(2, Math.round(span / 4)), bw = span / n; for (let k = 0; k < n; k++) { const c = k === Math.floor(n / 2) ? 1 : (k % 2 ? 2 : 0); const a0 = z0 + k * bw, a1 = a0 + bw, u0 = c / 4 + 0.002, u1 = (c + 1) / 4 - 0.002; const xx = x + f * 0.05; B.shop.quad([xx, 0.18, f > 0 ? a1 : a0], [xx, 0.18, f > 0 ? a0 : a1], [xx, 3.0, f > 0 ? a0 : a1], [xx, 3.0, f > 0 ? a1 : a0], [f, 0, 0], [[u0, 0], [u1, 0], [u1, 1], [u0, 1]], W); } };
    if (b.kind === 'deco' || b.kind === 'museu') {
      B.deco.box(cx, h / 2, cz, w, h, d, col, { u: 16, v: 14, ry, v0: 0.02, ao: 0.62 });
      for (let y = 3.6; y < h - 1; y += 3.5) B.misc.box(front + fx * 0.35, y, cz, 0.7, 0.18, w * 0.98, W);
      B.misc.box(cx, h + 0.6, cz, d + 0.4, 1.2, w + 0.4, acc);
      if (b.kind === 'museu') { for (let z = b.z0 + 4; z < b.z1 - 2; z += 6) B.misc.box(front + fx * 2.2, (h - 2) / 2 + 0.2, z, 1.1, h - 2, 1.1, W); B.misc.box(front + fx * 2.2, h - 0.6, cz, 2.2, 1.0, w, W); for (let k = 0; k < 4; k++) B.misc.box(front + fx * (3.6 + k * 0.9), 0.1 + k * 0.12, cz, 0.9, 0.2 + k * 0.24, w * 0.5, C(0xeeeae2)); sign(b.sign, front + fx * 2.8, h + 2.2, cz, Math.min(w * 0.7, 22), fx); }
      else { shops(front, fx, b.z0 + 1, b.z1 - 1); B.misc.box(front + fx * 1.6, 3.2, cz, 3.2, 0.25, w * 0.9, acc); B.neon[(b.ni + 2) % B.neon.length].box(front + fx * 3.2, 3.05, cz, 0.12, 0.12, w * 0.9, W);
        if (h > 12) { const tw = Math.min(5, w * 0.25), th = 4 + (b.id % 4) * 1.5; B.misc.box(front - fx * 1.5, h + th / 2, cz, 3, th, tw, col); B.misc.box(front - fx * 1.5, h + th + 0.6, cz, 2.4, 1.2, tw * 0.6, acc); B.neon[b.ni % B.neon.length].box(front + fx * 0.06, h * 0.5 + th / 2, cz, 0.2, h + th - 2, 0.25, W); }
        else B.neon[b.ni % B.neon.length].box(front + fx * 0.7, h + 1.25, cz, 0.18, 0.18, w + 0.4, W);
        if (b.sign != null && b.sign >= 0) sign(b.sign, front + fx * 0.5, 4.4, cz, Math.min(w * 0.8, 14), fx); }
      return;
    }
    if (b.kind === 'torre' || b.kind === 'mimo' || b.kind === 'condo') {
      const pod = b.kind === 'condo' ? 4 : 9; const back = cx - fx * d / 2;
      B.misc.box(cx, pod / 2, cz, d + 3, pod, w + 3, C(0xe9e3d8), { ao: 0.6 }); shops(cx + fx * (d / 2 + 1.5), fx, b.z0, b.z1);
      if (b.kind === 'torre') { B.tower.box(cx, pod + (h - pod) / 2, cz, d, h - pod, w, col, { u: 32, v: 32, roof: 0.004 }); B.tower.box(cx, h + 5, cz, d * 0.7, 10, w * 0.7, col, { u: 32, v: 32 }); B.neon[b.ni % B.neon.length].box(cx, h + 10.2, cz, d * 0.72, 0.4, w * 0.72, W); }
      else { B.deco.box(cx, pod + (h - pod) / 2, cz, w, h - pod, d, col, { u: 16, v: 14, ry, v0: 0.02, ao: 0.7 }); const bal = C(0xffffff);
        for (let y = pod + 3.2; y < h - 0.5; y += 3.2) { B.misc.box(front + fx * 0.9, y, cz, 1.8, 0.16, w * 0.92, bal); B.misc.box(back - fx * 0.9, y, cz, 1.8, 0.16, w * 0.92, bal); B.misc.box(front + fx * 1.75, y + 0.55, cz, 0.06, 1.0, w * 0.92, C(0x9fd6e6)); }
        B.misc.box(front + fx * 1.0, (pod + h) / 2, b.z0 + 2, 2.2, h - pod, 0.8, acc); B.misc.box(front + fx * 1.0, (pod + h) / 2, b.z1 - 2, 2.2, h - pod, 0.8, acc); B.misc.box(cx, h + 0.8, cz, d + 0.6, 1.6, w + 0.6, acc); }
      if (b.sign != null && b.sign >= 0) { sign(b.sign, back - fx * 0.2 - (d > 0 ? 0 : 0), h + 3.2, cz, Math.min(w * 0.8, 26), -fx); sign(b.sign, b.kind === 'torre' ? cx + fx * (d * 0.35) : front + fx * 0.2, h + 3.2, cz, Math.min(w * 0.8, 26), fx); }
      return;
    }
    if (b.kind === 'meialua') {
      for (const s of this.crescent(b)) { B.deco.box(s.x, s.h / 2, s.z, s.len, s.h, s.dep, col, { u: 16, v: 14, ry: s.ry, v0: 0.02, ao: 0.7 }); for (let y = 6.4; y < s.h - 0.5; y += 3.2) B.misc.box(s.x + Math.cos(Math.atan2(0, 1)) * 0, y, s.z, s.len * 0.96, 0.16, s.dep + 2.4, W, { ry: s.ry }); B.misc.box(s.x, s.h + 0.7, s.z, s.len + 0.3, 1.4, s.dep + 0.3, acc, { ry: s.ry }); }
      const zm = (b.z0 + b.z1) / 2; B.misc.box(186 + 10, 3.4, zm, 6, 0.4, 30, acc); sign(b.sign, 194, 7.5, zm, 30, -1); sign(b.sign, 202, b.h + 4, zm, 34, 1); B.misc.box(202, b.h + 4, zm, 0.4, 5, 36, W);
      return;
    }
    if (b.kind === 'concha') { const x = b.x0, z = cz; B.misc.box(cx, 0.6, cz, d, 1.2, w, C(0xe9e3d8)); const sh = new THREE.SphereGeometry(16, 20, 10, 0, Math.PI, 0, Math.PI / 2); sh.rotateY(Math.PI / 2); B.misc.addGeo(sh, new THREE.Matrix4().makeTranslation(x + 2, 1.1, z).multiply(new THREE.Matrix4().makeScale(0.75, 0.85, 1.2)), W);
      for (let k = 0; k < 4; k++) { const tr = new THREE.TorusGeometry(12 + k * 1.6, 0.22, 6, 24, Math.PI); tr.rotateY(Math.PI / 2); B.neon[k % B.neon.length].addGeo(tr, new THREE.Matrix4().makeTranslation(x + 4 + k * 2.6, 1.2, z).multiply(new THREE.Matrix4().makeScale(1, 0.72, 0.95)), W); }
      sign(13, b.x1 + 0.2, 1.0 + 0.55, cz, 12, 1); return; }
  }
  // instanciados do trecho: palmeiras (mesma malha/balanço do mundo), guarda-sóis, cadeiras, capim, postes, barcos, gente
  instChunk(g, za, zb, i) {
    const S = this.G.world || {}, PS = S.palms, Gg = sharedGeo(), M = this.M, r = rng(9000 + i), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
    const inZ = (z) => z >= za && z < zb; const mk = (geo, mat, n, name, shadow) => { const im = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); im.count = n; im.name = name; if (shadow) im.castShadow = true; im.receiveShadow = true; g.add(im); return im; };
    const palms = this.P.palms.filter(p => inZ(p[1]));
    if (PS && palms.length) { const T = mk(PS.tgeo, PS.tm, palms.length, 'palmeira113', true), Cm = mk(PS.cgeo, PS.cm, palms.length, 'palmeira113', true);
      palms.forEach(([x, z, s], k) => { q.setFromAxisAngle(up, r() * 6.283); v.set(x, surfaceY(x, z), z); sc.setScalar(s); m4.compose(v, q, sc); T.setMatrixAt(k, m4); Cm.setMatrixAt(k, m4); }); T.computeBoundingSphere(); Cm.computeBoundingSphere(); }
    const umb = this.P.umb.filter(u => inZ(u[1])); if (umb.length) { const Pm = mk(Gg.pole, M.misc, umb.length, 'guardaSol113'), U = mk(Gg.canopy, M.misc, umb.length, 'guardaSol113', true), CHm = mk(Gg.chair, M.misc, umb.length * 2, 'cadeira113');
      umb.forEach(([x, z, c, rr], k) => { const y = surfaceY(x, z) - 0.05; q.setFromAxisAngle(up, rr * 6.28); v.set(x, y, z); sc.set(1, 1, 1); m4.compose(v, q, sc); Pm.setMatrixAt(k, m4); U.setMatrixAt(k, m4); U.setColorAt(k, col.set(c));
        for (let j = 0; j < 2; j++) { q.setFromAxisAngle(up, -Math.PI / 2 + (r() - 0.5) * 0.4); v.set(x + 0.9, y, z + (j ? 0.55 : -0.55)); m4.compose(v, q, sc); CHm.setMatrixAt(k * 2 + j, m4); CHm.setColorAt(k * 2 + j, col.set(j ? 0xffffff : c)); } });
      for (const m of [Pm, U, CHm]) m.computeBoundingSphere(); }
    // capim das dunas
    { const pts = []; for (let z = Math.max(za, 850); z < Math.min(zb, Z1 - 30); z += 1.7) { if (AZ.concat(BRZ, [2400, ZE]).some(s => Math.abs(z - s) < 6) || this.P.lg.some(l => Math.abs(l.z - z) < 4)) continue; pts.push([327 + r() * 8.5, z + (r() - 0.5)]); if (r() < 0.6) pts.push([328 + r() * 7, z + (r() - 0.5)]); }
      if (pts.length) { const T = mk(Gg.tuft, M.misc, pts.length, 'capim113'); pts.forEach(([x, z], k) => { q.setFromAxisAngle(up, r() * 6.28); v.set(x, 0.32, z); sc.setScalar(0.8 + r() * 0.6); m4.compose(v, q, sc); T.setMatrixAt(k, m4); }); T.computeBoundingSphere(); } }
    // postes (calçadão + ruas)
    { const L = this.P.lamps.filter(p => inZ(p[1])).map(([x, z]) => [x, z, Math.PI]).concat(this._lampQ || []); this._lampQ = [];
      if (L.length) { const Pm = mk(Gg.lampPole, M.metal, L.length, 'poste113'), H = mk(Gg.lampHead, M.lampHead, L.length, 'poste113'); L.forEach(([x, z, a], k) => { q.setFromAxisAngle(up, a); v.set(x, surfaceY(x, z), z); sc.set(1, 1, 1); m4.compose(v, q, sc); Pm.setMatrixAt(k, m4); H.setMatrixAt(k, m4); }); Pm.computeBoundingSphere(); H.computeBoundingSphere(); } }
    // barcos atracados no canal
    { const bs = this.P.boats.filter(b => inZ(b[1])); if (bs.length) { const Bm = mk(Gg.boat, M.misc, bs.length, 'barco113'); bs.forEach(([x, z, rr], k) => { q.setFromAxisAngle(up, (rr < 0.5 ? 0 : Math.PI)); v.set(x, WATER_Y - 0.25, z); sc.setScalar(0.8 + rr * 0.5); m4.compose(v, q, sc); Bm.setMatrixAt(k, m4); Bm.setColorAt(k, col.set(P113.umb[Math.floor(rr * 7) % P113.umb.length]).lerp(new THREE.Color(0xffffff), 0.55)); }); Bm.computeBoundingSphere(); } }
    // gente: banhistas deitados nas toalhas e caminhantes/corredores no calçadão (animados em update)
    { const low = (this.G.Q || {}).level === 'low'; const lying = [], walk = [];
      for (const u of this.P.umb) if (inZ(u[1]) && r() < (low ? 0.25 : 0.45)) lying.push([u[0] + 2.2, u[1] + (r() - 0.5) * 1.5, r()]);
      for (let z = Math.max(za, 840); z < Math.min(zb, Z1 - 20); z += low ? 22 : 13) walk.push([310.5 + r() * 11, z + r() * 8, r() < 0.5 ? 1 : -1, 1.1 + r() * 1.6, r()]);
      const n = lying.length + walk.length; if (n) { const Bd = mk(Gg.body, M.misc, n, 'gente113'), Sk = mk(Gg.skin, M.misc, n, 'gente113'), Tw = lying.length ? mk(Gg.towel, M.misc, lying.length, 'toalha113') : null;
        lying.forEach(([x, z, rr], k) => { const y = surfaceY(x, z); q.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, (rr - 0.5) * 0.6)); v.set(x, y + 0.14, z + 0.85); sc.set(1, 1, 1); m4.compose(v, q, sc); Bd.setMatrixAt(k, m4); Sk.setMatrixAt(k, m4); Bd.setColorAt(k, col.set(SHIRT[Math.floor(rr * 9)])); Sk.setColorAt(k, col.set(SKIN[Math.floor(rr * 37) % 6]));
          q.setFromAxisAngle(up, (rr - 0.5) * 0.6); v.set(x, y, z); m4.compose(v, q, sc); Tw.setMatrixAt(k, m4); Tw.setColorAt(k, col.set(P113.umb[Math.floor(rr * 53) % P113.umb.length])); });
        walk.forEach((w, k) => { const j = lying.length + k; Bd.setColorAt(j, col.set(SHIRT[Math.floor(w[4] * 9)])); Sk.setColorAt(j, col.set(SKIN[Math.floor(w[4] * 29) % 6])); });
        for (const m of [Bd, Sk, Tw]) if (m) { m.frustumCulled = false; }
        this.chunkPeople = this.chunkPeople || new Map(); this.chunkPeople.set(i, { Bd, Sk, walk, off: lying.length, za: Math.max(za, 840), zb: Math.min(zb, Z1 - 20) }); this.animPeople(i, 0); } }
  }
  animPeople(i, t) { const cp = this.chunkPeople && this.chunkPeople.get(i); if (!cp) return; const m4 = this._m4 || (this._m4 = new THREE.Matrix4()), q = this._q || (this._q = new THREE.Quaternion()), v = this._v || (this._v = new THREE.Vector3()), s = this._s || (this._s = new THREE.Vector3(1, 1, 1)), up = this._up || (this._up = new THREE.Vector3(0, 1, 0));
    const L = cp.zb - cp.za; cp.walk.forEach((w, k) => { let z = w[1] + w[2] * w[3] * t; z = cp.za + ((((z - cp.za) % L) + L) % L); const bob = Math.abs(Math.sin(t * 6 * w[3] + k)) * 0.05; q.setFromAxisAngle(up, w[2] > 0 ? 0 : Math.PI); v.set(w[0], surfaceY(w[0], z) + bob, z); m4.compose(v, q, s); cp.Bd.setMatrixAt(cp.off + k, m4); cp.Sk.setMatrixAt(cp.off + k, m4); });
    cp.Bd.instanceMatrix.needsUpdate = true; cp.Sk.instanceMatrix.needsUpdate = true; }
  freeChunk(i) { const c = this.chunks.get(i); if (!c) return; this.group.remove(c.g); c.g.traverse(o => { if (o.isMesh && o.geometry && !Object.values(GEO || {}).includes(o.geometry) && !(this.G.world && this.G.world.palms && (o.geometry === this.G.world.palms.tgeo || o.geometry === this.G.world.palms.cgeo))) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose && o.dispose(); }); this.chunks.delete(i); if (this.chunkPeople) this.chunkPeople.delete(i); this.stats.freed++; }
  stream(cam) {
    const x = cam.position.x, z = cam.position.z; const far = x < -300 ? 0 : 1; const near = (this.G.Q || {}).level === 'low' ? 560 : 700;
    const dz = (k) => { const [a, b] = this.chunkRange(k); return z < a ? a - z : z > b ? z - b : 0; };
    for (const k of [...this.chunks.keys()]) if (dz(k) > near + 300 || Math.abs(x - 300) > 1400) this.freeChunk(k);
    if (!far) return; let best = -1, bd = 1e9; const nCh = Math.ceil((Z1 - Z0) / CH);
    for (let k = 0; k < nCh; k++) { if (this.chunks.has(k)) continue; const d = dz(k); if (d < near && d < bd && Math.abs(x - 300) < 1100) { bd = d; best = k; } }
    if (best >= 0 && (!this.G._tryBuild || this.G._tryBuild())) { this._lampQ = []; this.buildChunk(best); }
  }

  // ---------------------------------------------------------------- corridas e missões
  initActs() {
    const G = this.G; this.save = { best: {}, done: {} };
    try { const d = JSON.parse(localStorage.getItem(P113.key) || '{}'); if (d && typeof d === 'object') { for (const k of ['best', 'done']) if (d[k] && typeof d[k] === 'object') for (const [a, b] of Object.entries(d[k])) if (/^[a-z0-9]{2,12}$/.test(a) && Number.isFinite(+b) && +b >= 0 && +b < 1e6) this.save[k][a] = +b; } } catch (e) { }
    const S = this.P.marks;
    this.RACES = [
      { id: 'r113a', name: 'Sprint da Orla Nova', start: [60, 640, 0], pts: [[60, 900], [60, 1500], [60, 2100], [60, 2392], [180, 2400], [180, 3000], [180, 3600], [180, 4200], [180, 4800], [180, 5300], [180, 5588], [132, 5600]], medals: [150, 185, 230] },
      { id: 'b113', name: 'Travessia Costeira de Jet Ski', boat: true, start: [482, 852, 0], pts: [[478, 1000], [470, 1350], [520, 1700], [470, 2100], [525, 2500], [470, 2900], [525, 3300], [470, 3700], [525, 4100], [470, 4500], [525, 4900], [480, 5300], [500, 5560]], medals: [200, 245, 300] },
    ];
    this.ACTS = {
      calcadao: { name: 'Corrida do Calçadão', icon: '🏃', col: '#ffd23f', x: 316, z: 846, kind: 'race', mode: 'foot', pts: [840, 1020, 1200, 1390, 1580, 1770, 1960, 2150, 2340, 2530, 2720, 2900].slice(1).map((z, k) => [316 + (k % 2 ? 3 : -3), z, 0]), medals: [150, 200, 300], money: [520, 360, 240, 140], vmax: 32 },
      aereo: { name: 'Desafio Aéreo da Prancha', icon: '🏄', col: '#29f0ff', x: 342, z: 1180, kind: 'race', mode: 'board', pts: [[380, 1320, 14], [420, 1500, 22], [360, 1700, 34], [440, 1900, 18], [400, 2100, 42], [350, 2300, 26], [430, 2500, 12], [380, 2700, 30], [450, 2900, 46], [360, 3100, 20], [420, 3300, 36], [380, 3500, 16], [400, 3650, 10]], medals: [75, 95, 125], money: [700, 480, 300, 180], vmax: 140 },
      salva: { name: 'Patrulha dos Salva-vidas', icon: '🛟', col: '#ff5a5f', x: 288, z: 802, kind: 'visit', money: 450, fol: 40 },
      cocos: { name: 'Cocos Gelados', icon: '🥥', col: '#2fd18a', x: 313, z: 1298, kind: 'cocos', money: 380, fol: 30 },
      fotos: { name: 'Tour de Fotos da Orla Nova', icon: '📸', col: '#ff8fc0', x: 250, z: 1052, kind: 'fotos', money: 600, fol: 120 },
      limpa: { name: 'Praia Limpa', icon: '♻️', col: '#7cff6b', x: 316, z: 2018, kind: 'limpa', money: 300, fol: 60 },
      taxi: { name: 'Táxi da Fileira dos Hotéis', icon: '🚖', col: '#ffd60a', x: 190, z: 3150, kind: 'taxi', money: 420, fol: 25 },
    };
    this.cool = {}; this._job = null;
    const ms = G.missions; if (!ms || !ms.starts) return;
    const mkStart = (s) => { const y = groundY(s.x, s.z); const m = new THREE.Mesh(ms.beamGeo, new THREE.MeshBasicMaterial({ color: s.col, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false })); m.position.set(s.x, y, s.z); m.scale.set(0.6, 1, 0.6); this.group.add(m); s.beam = m;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.icon(s.icon, s.col), depthTest: true, fog: false, toneMapped: false })); sp.scale.setScalar(3); sp.position.set(s.x, y + 4.5, s.z); this.group.add(sp); s.sprite = sp; s.p113 = true; ms.starts.push(s); return s; };
    for (const r of this.RACES) mkStart({ type: 'corrida', race: r, name: r.name, x: r.start[0], z: r.start[1], icon: r.boat ? '🚤' : '🏁', col: '#29f0ff' });
    for (const [id, a] of Object.entries(this.ACTS)) mkStart({ type: 'p113', act: id, name: a.name, x: a.x, z: a.z, icon: a.icon, col: a.col });
    const o = ms.start.bind(ms); ms.start = (s) => (s && s.type === 'p113') ? this.begin(s.act) : o(s);
    const ui = G.ui; if (ui && ui.setMission) { const os = ui.setMission.bind(ui); this._setM = os; ui.setMission = (t, ...a) => { if (!t && this._job) return; os(t, ...a); }; }
    // marcadores próprios (anel de checkpoint e coluna de destino)
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(5, 0.4, 8, 36), new THREE.MeshBasicMaterial({ color: 0xffd23f, toneMapped: false, transparent: true, opacity: 0.9 })); this.ring.visible = false; this.group.add(this.ring);
    this.beam = new THREE.Mesh(ms.beamGeo, new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false })); this.beam.visible = false; this.group.add(this.beam);
    const tg = new THREE.CylinderGeometry(0.12, 0.14, 0.42, 8).translate(0, 0.21, 0); this.trash = new THREE.InstancedMesh(tg, new THREE.MeshLambertMaterial({ color: 0xffffff }), 12); this.trash.count = 0; this.trash.frustumCulled = false; this.group.add(this.trash);
  }
  icon(emoji, ring) { this._icons = this._icons || {}; if (this._icons[emoji]) return this._icons[emoji]; return (this._icons[emoji] = canvasTex(96, 96, (g) => { g.fillStyle = ring; g.beginPath(); g.arc(48, 48, 44, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(48, 48, 36, 0, 7); g.fill(); g.font = '48px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(emoji, 48, 52); })); }
  board() { const n = this.G.nov; const p = n && n.get && n.get('prancha517'); return !!(p && p.on); }
  persist() { try { localStorage.setItem(P113.key, JSON.stringify(this.save)); } catch (e) { } }
  get job() { return this._job ? { id: this._job.id, k: this._job.k, n: this._job.pts ? this._job.pts.length : 0, t: +this._job.t.toFixed(1) } : null; }
  begin(id) {
    const G = this.G, a = this.ACTS[id], p = G.player, v = p.vehicle; if (!a || this._job) return false; const now = performance.now() / 1000;
    if (this.cool[id] && now < this.cool[id]) { G.ui.toast('Aguarde um pouquinho para repetir 😉'); return false; }
    const need = a.mode === 'foot' ? (v || this.board() ? 'A Corrida do Calçadão é a pé ou de bicicleta 🚲' : null) : a.mode === 'board' ? (this.board() ? null : 'Suba na prancha voadora para o desafio aéreo 🏄') : a.kind === 'taxi' ? (v && !v.spec.boat && !v.spec.air ? null : 'Precisa estar de carro para levar os hóspedes 🚖') : (v && (v.spec.boat || v.spec.air) ? 'Desça do barco/aeronave para esta missão' : null);
    if (need) { G.ui.toast(need); return false; }
    const J = { id, a, t: 0, k: 0, lx: p.x, lz: p.z, legs: 0 };
    if (a.kind === 'race') { J.pts = a.pts; J.title = a.icon + ' ' + a.name; }
    else if (a.kind === 'visit') { const L = this.P.lg.filter(l => l.z > a.z && l.z < a.z + 1400).slice(0, 5); J.pts = L.map(l => [l.x - 4, l.z, 0]); J.title = '🛟 ' + a.name; J.time = 70 + Math.hypot(L[L.length - 1].z - a.z, 60) / 5; }
    else if (a.kind === 'cocos') { const r = rng(Math.floor(now)); const U = this.P.umb.filter(u => Math.abs(u[1] - a.z) < 380 && Math.abs(u[1] - a.z) > 40); const pick = []; for (let k = 0; k < 4 && U.length; k++) pick.push(U.splice(Math.floor(r() * U.length), 1)[0]); pick.sort((m, n) => Math.abs(m[1] - a.z) - Math.abs(n[1] - a.z)); J.pts = pick.map(u => [u[0] + 2.2, u[1], 0]); J.title = '🥥 ' + a.name; J.time = 150; }
    else if (a.kind === 'fotos') { const S = this.P.marks; const SPX = { museu: 186, meialua: 186, gaivotas: 222, concha: 292 }; J.pts = ['museu', 'meialua', 'gaivotas', 'concha'].filter(k => S[k]).map(k => [SPX[k], S[k].z, 0]); J.pts.splice(1, 0, [100, 3000, 0]); J.pts.push([340, 5630, 0]); J.names = ['Museu da Maré', 'Canal Riacho Azul', 'Grande Hotel Meia-Lua', 'Parque das Gaivotas', 'Concha Acústica', 'Molhe da Ponta Norte']; J.title = '📸 ' + a.name; }
    else if (a.kind === 'limpa') { const r = rng(Math.floor(now) + 7); J.items = []; for (let k = 0; k < 12; k++) { const x = 328 + r() * 50, z = a.z - 230 + r() * 460; if (this.P.lg.some(l => Math.abs(l.z - z) < 4 && Math.abs(l.x - x) < 4)) { k--; continue; } J.items.push([x, z, false]); } J.got = 0; J.title = '♻️ ' + a.name; J.time = 200; this.trash.count = 12; this.drawTrash(J); }
    else if (a.kind === 'taxi') { const D = [['Passeio Limoeiro', 190, 1050], ['Concha Acústica', 190, 5250], ['Museu da Maré', 190, 1575], ['Molhe da Ponta Norte', 150, 5600]]; const d = D[Math.floor(now * 7) % D.length]; J.pts = [[d[1], d[2], 0]]; J.names = [d[0]]; J.title = '🚖 ' + a.name; J.time = Math.round(Math.abs(d[2] - p.z) / 14 + 40); }
    if (a.kind !== 'limpa' && (!J.pts || !J.pts.length)) return false;
    J.len = 0; if (J.pts) { let px = p.x, pz = p.z; for (const q of J.pts) { J.len += Math.hypot(q[0] - px, q[1] - pz); px = q[0]; pz = q[1]; } } if (a.kind === 'cocos') J.time = Math.round(50 + J.len / 4.2);
    this._job = J; G.audio && G.audio.chime && G.audio.chime('start'); G.ui.big(a.kind === 'race' ? 'VAI!' : a.icon); G.ui.toast(a.name + (a.kind === 'race' ? ' · passe pelos anéis!' : a.kind === 'taxi' ? ' · leve o hóspede até ' + J.names[0] : a.kind === 'limpa' ? ' · recolha os 12 lixos na areia' : ''), 2600);
    this.target(); return true;
  }
  target() { const J = this._job; this.ring.visible = this.beam.visible = false; if (!J || !J.pts || J.k >= J.pts.length) { if (this.G.setRoute) this.G.setRoute(null); return; } const q = J.pts[J.k];
    if (J.a.kind === 'race') { this.ring.visible = true; const y = J.a.mode === 'board' ? q[2] : groundY(q[0], q[1]) + 3.2; this.ring.position.set(q[0], y, q[1]); const pv = J.k ? J.pts[J.k - 1] : [J.a.x, J.a.z]; this.ring.rotation.set(0, Math.atan2(q[0] - pv[0], q[1] - pv[1]), 0); }
    else { this.beam.visible = true; this.beam.position.set(q[0], groundY(q[0], q[1]), q[1]); }
    if (this.G.setRoute) this.G.setRoute([q[0], q[1]]); }
  drawTrash(J) { const m4 = new THREE.Matrix4(), col = new THREE.Color(); J.items.forEach(([x, z, got], k) => { m4.makeRotationZ(1.3).setPosition(x, got ? -99 : groundY(x, z) + 0.12, z); this.trash.setMatrixAt(k, m4); this.trash.setColorAt(k, col.set([0x2fd18a, 0x2bb3ff, 0xd9d9d9][k % 3])); }); this.trash.instanceMatrix.needsUpdate = true; if (this.trash.instanceColor) this.trash.instanceColor.needsUpdate = true; }
  stop(msg, fail) { const G = this.G; const J = this._job; this._job = null; this.ring.visible = this.beam.visible = false; this.trash.count = 0; if (G.setRoute) G.setRoute(null); if (this._setM) this._setM(null); if (J) this.cool[J.id] = performance.now() / 1000 + (fail ? 4 : 20); if (msg) { if (fail && G.audio && G.audio.chime) G.audio.chime('fail'); G.ui.toast(msg, 2600); } }
  finish(money, fol, text, ok) { const G = this.G, J = this._job; if (!J) return; const vmax = J.a.vmax || 110; if (J.len && J.t < J.len / vmax) { this.stop('Resultado não conta (rápido demais para ser verdade) 🤔', true); return; } if (ok) ok(); this.save.done[J.id] = (this.save.done[J.id] || 0) + 1; this.persist(); this.stop(null); if (G.missions && G.missions.reward) G.missions.reward(money, fol, text); }
  tick(dt) {
    const J = this._job; if (!J) return; const G = this.G, p = G.player, v = p.vehicle; const ms = G.missions; if (ms) ms.cool = Math.max(ms.cool || 0, 0.6);
    if (ms && ms.active) { this.stop('Missão da orla pausada (outra missão começou)'); return; }
    const mv = Math.hypot(p.x - J.lx, p.z - J.lz); J.lx = p.x; J.lz = p.z; if (mv > 70) { this.stop('Missão cancelada (teleporte não vale) 😉', true); return; }
    J.t += dt; const a = J.a; const set = (txt, left) => this._setM && this._setM(J.title, txt, left, left == null ? J.t : null);
    const q = J.pts && J.pts[J.k]; const d = q ? Math.hypot(q[0] - p.x, q[1] - p.z) : 0; const slow = !v || v.speed < 6;
    if (a.kind === 'race') {
      if (a.mode === 'foot' && (v || this.board())) { this.stop('Corrida cancelada: é a pé ou de bicicleta 🚲', true); return; }
      if (a.mode === 'board' && !this.board()) { this.stop('Desafio cancelado: você desceu da prancha', true); return; }
      set('Anel ' + (J.k + 1) + '/' + J.pts.length + ' · ' + Math.round(d) + ' m'); this.ring.rotation.z += dt;
      const dy = a.mode === 'board' ? Math.abs((p.y || 0) - q[2]) : 0; if (d < 6.5 && dy < 7) { J.k++; G.audio && G.audio.chime && G.audio.chime('coin'); if (J.k >= J.pts.length) { const T = J.t, [g1, s1, b1] = a.medals; const k = T <= g1 ? 0 : T <= s1 ? 1 : T <= b1 ? 2 : 3; this.finish(a.money[k], [80, 50, 30, 15][k], a.name + ': ' + T.toFixed(1) + 's · ' + ['🥇 Ouro', '🥈 Prata', '🥉 Bronze', 'Concluída'][k], () => { const best = this.save.best[J.id]; if (!best || T < best) this.save.best[J.id] = Math.round(T * 10) / 10; }); return; } this.target(); }
      return;
    }
    if (a.kind === 'limpa') { const left = J.time - J.t; set('Lixo recolhido ' + J.got + '/12', left); if (v) { set('Desça do carro para recolher o lixo · ' + J.got + '/12', left); }
      else for (const it of J.items) if (!it[2] && Math.hypot(it[0] - p.x, it[1] - p.z) < 2.6) { it[2] = true; J.got++; G.audio && G.audio.chime && G.audio.chime('coin'); this.drawTrash(J); }
      if (J.got >= 12) { this.finish(a.money + Math.round(Math.max(0, left)), a.fol, 'Praia limpa! As tartarugas agradecem 🐢'); return; }
      if (left <= 0) this.stop('⏱️ O tempo acabou — tente de novo!', true); return; }
    const left = J.time != null ? J.time - J.t : null;
    if (a.kind === 'taxi' && (!v || v.spec.boat || v.spec.air)) { this.stop('Corrida de táxi encerrada (você saiu do carro)', true); return; }
    const label = a.kind === 'visit' ? 'Leve o kit à torre ' + (J.k + 1) + '/' + J.pts.length : a.kind === 'cocos' ? 'Entregue o coco ' + (J.k + 1) + '/' + J.pts.length : a.kind === 'fotos' ? 'Foto ' + (J.k + 1) + '/' + J.pts.length + ': ' + J.names[J.k] : 'Leve o hóspede até ' + J.names[0];
    set(label + ' · ' + Math.round(d) + ' m', left);
    const reach = a.kind === 'fotos' ? 34 : a.kind === 'taxi' ? 11 : 7; const okSpeed = a.kind === 'fotos' ? (!v || v.speed < 4) : slow;
    if (d < reach && okSpeed) { J.k++; G.audio && G.audio.chime && G.audio.chime('coin'); if (a.kind === 'fotos') { G.ui.big('📸'); const f = document.getElementById('flash'); if (f) { f.classList.add('on'); setTimeout(() => f.classList.remove('on'), 160); } }
      if (J.k >= J.pts.length) { const bonus = left != null ? Math.round(Math.max(0, left) * 2) : 0; const txt = a.kind === 'visit' ? 'Kits entregues! Os salva-vidas agradecem 🛟' : a.kind === 'cocos' ? 'Cocos entregues geladinhos! 🥥' : a.kind === 'fotos' ? 'Tour de fotos completo! A galera amou 📸' : 'Hóspede entregue com conforto! ⭐'; this.finish(a.money + bonus, a.fol, txt); return; }
      this.target(); }
    else if (left != null && left <= 0) this.stop('⏱️ O tempo acabou — tente de novo!', true);
  }
  // ---------------------------------------------------------------- mapa
  drawMap(g, X, Z) {
    const P = this.P; const R = (x0, z0, x1, z1, c) => { g.fillStyle = c; g.fillRect(X(x0), Z(z0), X(x1) - X(x0), Math.max(1, Z(z1) - Z(z0))); };
    R(30, Z0, 330, Z1, '#d6cdb9'); R(30, 930, 44, 1160, '#2b7fb8'); R(322, Z0, 390, Z1, '#ecd9a6'); R(CAN.x0, CAN.z0, CAN.x1, CAN.z1, '#2b7fb8');
    for (const p of P.parks) R(p.x0, p.z0, p.x1, p.z1, '#7d9150');
    for (const b of P.bld) { if (b.kind === 'meialua') { for (const s of this.crescent(b)) R(s.bx0, s.bz0, s.bx1, s.bz1, '#9a8f7c'); continue; } R(b.x0, b.z0, b.x1, b.z1, '#9a8f7c'); }
    g.strokeStyle = '#f4f4f4'; g.lineCap = 'square'; for (const s of this.segs) { g.lineWidth = s.w * 2 * 0.5 + 1; g.beginPath(); g.moveTo(X(s.a.x), Z(s.a.z)); g.lineTo(X(s.b.x), Z(s.b.z)); g.stroke(); }
    R(this.pier.x0, this.pier.z0, this.pier.x1, this.pier.z1 + 2, '#7a5a3a');
    g.fillStyle = '#ff6fa6'; for (const L of P.lg) { g.beginPath(); g.arc(X(L.x), Z(L.z), 2.2, 0, 7); g.fill(); }
    try { if (this.G.ponte && this.G.ponte.drawMap) this.G.ponte.drawMap(g, X, Z); } catch (e) { }
    g.save(); g.font = 'bold 13px sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.shadowColor = '#000'; g.shadowBlur = 4;
    for (const [t, x, z] of [['ORLA NOVA', 200, 1300], ['PASSEIO LIMOEIRO', 180, 1030], ['CANAL RIACHO AZUL', 97, 3450], ['FILEIRA DOS HOTÉIS', 250, 3950], ['PARQUE DAS GAIVOTAS', 250, 4350], ['PONTA NORTE', 200, 5520]]) g.fillText(t, X(x), Z(z)); g.restore();
  }
  update(dt, t, cam) {
    const G = this.G; if (!G.started || !cam) return; this.t += dt;
    if (!this.mapDone && this.t > 1) { this.mapDone = true; HOOKS.map.push((g, X, Z) => this.drawMap(g, X, Z)); try { G.ui && G.ui.refreshMap && G.ui.refreshMap(); } catch (e) { console.warn('praia113 mapa', e); } }
    this.stream(cam);
    if (this.chunkPeople) for (const [i, cp] of this.chunkPeople) if (Math.abs((cp.za + cp.zb) / 2 - cam.position.z) < 380 && Math.abs(cam.position.x - 316) < 500) this.animPeople(i, this.t);
    try { this.tick(dt); } catch (e) { console.warn('praia113 missão', e); this.stop(); }
  }
  info() { return { chunks: [...this.chunks.keys()], built: this.stats.built, freed: this.stats.freed, maxMs: +this.stats.maxMs.toFixed(1), predios: this.P.bld.length, segs: this.segs.length, cerca: this.fence.length, torres: this.P.lg.length, palmeiras: this.P.palms.length, guardaSois: this.P.umb.length, boundsZ1: BOUNDS.z1, job: this.job, best: this.save.best, done: this.save.done }; }
}
