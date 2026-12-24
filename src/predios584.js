// predios584.js — Prédios 3D da praia, torres de luxo envidraçadas e apartamentos 3D mobiliados ao longo da rota do
// ônibus turístico de 3 andares.
//  1) Janelas-vitrine 3D com profundidade real (caixa que avança da fachada, interior com fundo, piso, teto, laterais) e
//     móveis 3D: sofá, mesa, TV acesa, luminária/lustre, quadros, cortinas, plantas, estante, cama... 5 variações distintas.
//  2) Prédios da beira da praia: varandas 3D com guarda-corpo de vidro, brises/molduras verticais, janelas em relevo e
//     coberturas/terraços com pergolado, espreguiçadeiras e plantas.
//  3) Torres altas: fachada envidraçada com montantes e travessas em relevo, salas panorâmicas de luxo visíveis pelo vidro
//     (mármore, madeira nobre, lustres quentes, mobiliário de alto padrão) e coroas envidraçadas com terraço.
// Carregado só depois de Jogar via src/t483.js (0 KB no carregamento inicial). 100% procedural, sem rede, sem
// innerHTML/eval, sem luzes dinâmicas e SEM colisores (tudo acima de 3,8 m ou sobre coberturas; nada invade ruas).
import * as THREE from 'three';
import { BOXES, DECO } from './world.js';

// rota fechada do ônibus (src/onibus507.js): x = ±303.2, z = ±453.2
const XE = 303.2, XW = -303.2, ZN = -453.2, ZS = 453.2;
export const VARIACOES = ['sala de estar', 'sala de jantar', 'quarto', 'home office / estúdio', 'sala com plantas'];
export const LUXO = ['sala panorâmica', 'sala de jantar de gala', 'suíte máster', 'lounge com lareira'];

// ------------------------------------------------------------------ construtor de geometria com cor por vértice
const _c = new THREE.Color();
class GB {
  constructor() { this.p = []; this.n = []; this.c = []; }
  quad(a, b, c, d, nx, ny, nz, col, sh = 1) {
    _c.set(col).multiplyScalar(sh);
    for (const v of [a, b, c, a, c, d]) { this.p.push(v[0], v[1], v[2]); this.n.push(nx, ny, nz); this.c.push(_c.r, _c.g, _c.b); }
  }
  // caixa centrada; faces: +z,-z,+x,-x,+y,-y com sombreamento fixo (leitura 3D sem depender da luz)
  box(cx, cy, cz, sx, sy, sz, col, o = {}) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
    const f = o.faces || 'all';
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], 0, 0, 1, col, 1.0);
    if (f === 'front') return;
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], 0, 0, -1, col, 0.7);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], 1, 0, 0, col, 0.84);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], -1, 0, 0, col, 0.76);
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 0, 1, 0, col, 1.08);
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], 0, -1, 0, col, 0.55);
  }
  // plano horizontal (piso/teto) virado para baixo ou para cima
  hplane(cx, y, cz, sx, sz, col, down, sh = 1) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
    if (down) this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], 0, -1, 0, col, sh);
    else this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], 0, 1, 0, col, sh);
  }
  vplaneX(x, cy, cz, sy, sz, col, dir, sh = 1) { // parede lateral, dir=+1 normal para +x
    const y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
    if (dir > 0) this.quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], 1, 0, 0, col, sh);
    else this.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], -1, 0, 0, col, sh);
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere(); return g;
  }
  get empty() { return this.p.length === 0; }
}

// ------------------------------------------------------------------ móveis (coordenadas locais: x lateral, y altura, z profundidade; frente = +z)
function planta(g, x, z, s = 1, vaso = 0xb5714a) {
  g.box(x, 0.22 * s, z, 0.34 * s, 0.44 * s, 0.34 * s, vaso);
  g.box(x, 0.62 * s, z, 0.06 * s, 0.4 * s, 0.06 * s, 0x5a3d24);
  g.box(x, 1.0 * s, z, 0.62 * s, 0.5 * s, 0.62 * s, 0x3f9a4a);
  g.box(x + 0.12 * s, 1.32 * s, z - 0.08 * s, 0.38 * s, 0.34 * s, 0.38 * s, 0x55b85a);
}
function lustre(g, x, z, ceilY, drop, lux) {
  g.box(x, ceilY - drop / 2, z, 0.03, drop, 0.03, 0x444444);
  if (lux) {
    g.box(x, ceilY - drop - 0.05, z, 0.7, 0.08, 0.7, 0xd8b25a);
    for (const [dx, dz] of [[-0.28, -0.28], [0.28, -0.28], [-0.28, 0.28], [0.28, 0.28], [0, 0]]) g.box(x + dx, ceilY - drop - 0.22, z + dz, 0.09, 0.26, 0.09, 0xfff1c0);
    g.box(x, ceilY - drop - 0.42, z, 0.34, 0.14, 0.34, 0xffe7a0);
  } else {
    g.box(x, ceilY - drop - 0.12, z, 0.42, 0.24, 0.42, 0xffe2a0);
  }
}
function sofa(g, x, z, w, col, ry = 0) { // sofá simples virado para +z (encosto em -z)
  g.box(x, 0.26, z, w, 0.3, 0.85, col);
  g.box(x, 0.62, z - 0.34, w, 0.5, 0.2, col);
  g.box(x - w / 2 + 0.08, 0.5, z, 0.16, 0.22, 0.85, col);
  g.box(x + w / 2 - 0.08, 0.5, z, 0.16, 0.22, 0.85, col);
  g.box(x - w * 0.22, 0.47, z - 0.18, w * 0.3, 0.16, 0.12, 0xf4efe6); // almofadas
  g.box(x + w * 0.22, 0.47, z - 0.18, w * 0.3, 0.16, 0.12, 0xe8d7b0);
}
function tv(g, x, y, z, w, h) { // TV acesa na parede do fundo (virada para +z)
  g.box(x, y, z, w, h, 0.06, 0x0c0c10);
  g.quad([x - w / 2 + 0.05, y - h / 2 + 0.05, z + 0.035], [x + w / 2 - 0.05, y - h / 2 + 0.05, z + 0.035], [x + w / 2 - 0.05, y + h / 2 - 0.05, z + 0.035], [x - w / 2 + 0.05, y + h / 2 - 0.05, z + 0.035], 0, 0, 1, 0x5fd0ff, 1.25);
  g.quad([x - w / 2 + 0.05, y - h / 2 + 0.05, z + 0.037], [x - w * 0.05, y - h / 2 + 0.05, z + 0.037], [x + w * 0.2, y + h / 2 - 0.05, z + 0.037], [x - w * 0.1, y + h / 2 - 0.05, z + 0.037], 0, 0, 1, 0xff8ad0, 1.2);
}
function quadro(g, x, y, z, w, h, col, moldura = 0x3a2a1c) {
  g.box(x, y, z, w + 0.08, h + 0.08, 0.04, moldura);
  g.quad([x - w / 2, y - h / 2, z + 0.025], [x + w / 2, y - h / 2, z + 0.025], [x + w / 2, y + h / 2, z + 0.025], [x - w / 2, y + h / 2, z + 0.025], 0, 0, 1, col, 1.05);
}
function cortinas(g, W, H, D, col) {
  for (const s of [-1, 1]) { g.box(s * (W / 2 - 0.2), H / 2, D - 0.12, 0.32, H - 0.1, 0.08, col); for (let k = 0; k < 3; k++) g.box(s * (W / 2 - 0.1 - k * 0.1), H / 2, D - 0.07, 0.03, H - 0.1, 0.02, col, {}); }
  g.box(0, H - 0.06, D - 0.12, W - 0.05, 0.06, 0.06, 0x6b5236);
}
function luminaria(g, x, z, h = 1.5) {
  g.box(x, h / 2, z, 0.05, h, 0.05, 0x3a3a3a);
  g.box(x, 0.02, z, 0.3, 0.04, 0.3, 0x3a3a3a);
  g.box(x, h + 0.12, z, 0.38, 0.26, 0.38, 0xffd98a);
}

// casco da janela-vitrine: interior (fundo, piso, teto, laterais) + moldura externa em relevo
function casco(g, W, H, D, pal, frame) {
  const t = 0.08;
  g.quad([-W / 2, 0, t], [W / 2, 0, t], [W / 2, H, t], [-W / 2, H, t], 0, 0, 1, pal.wall, 0.95); // fundo
  g.hplane(0, t, D / 2, W, D, pal.floor, false, 0.95); // piso
  g.hplane(0, H - t, D / 2, W, D, pal.ceil, true, 0.8); // teto
  g.vplaneX(-W / 2 + t, H / 2, D / 2, H, D, pal.side, 1, 0.8);
  g.vplaneX(W / 2 - t, H / 2, D / 2, H, D, pal.side, -1, 0.86);
  // moldura externa (relevo na frente)
  const fw = 0.12;
  g.box(0, H + fw / 2, D, W + 2 * fw, fw, 0.16, frame);
  g.box(0, -fw / 2, D, W + 2 * fw, fw, 0.16, frame);
  g.box(-W / 2 - fw / 2, H / 2, D, fw, H, 0.16, frame);
  g.box(W / 2 + fw / 2, H / 2, D, fw, H, 0.16, frame);
  g.box(0, -fw - 0.05, D + 0.08, W + 2 * fw + 0.1, 0.1, 0.34, frame); // peitoril
}

const PAL_APT = [
  { wall: 0xf1e3c8, floor: 0xa8744a, ceil: 0xfaf6ee, side: 0xe6d3b2 },
  { wall: 0xd9e6ee, floor: 0x8a5a38, ceil: 0xf6f8fa, side: 0xc8d8e2 },
  { wall: 0xefe0ea, floor: 0xc9a37a, ceil: 0xfbf6f8, side: 0xe2cfdd },
  { wall: 0xe4ecd8, floor: 0x7d5234, ceil: 0xf8faf4, side: 0xd2dcc4 },
  { wall: 0xf6ead2, floor: 0xb98a5e, ceil: 0xfcf8f0, side: 0xeadabd },
];

function aptGeometry(v, W, H, D) {
  const g = new GB(), pal = PAL_APT[v];
  casco(g, W, H, D, pal, 0xf7f4ec);
  const bz = 0.12; // junto à parede do fundo
  if (v === 0) { // sala de estar
    sofa(g, -0.25, bz + 0.55, 1.6, 0x3f6fa8);
    g.box(-0.25, 0.22, bz + 1.45, 0.8, 0.08, 0.45, 0x6b4528); g.box(-0.25, 0.1, bz + 1.45, 0.06, 0.2, 0.06, 0x3a2a1c); // mesa de centro
    tv(g, 0.95, 1.35, bz + 0.02, 0.8, 0.5); g.box(0.95, 0.35, bz + 0.25, 0.95, 0.45, 0.4, 0x4a3322); // TV + rack
    luminaria(g, -W / 2 + 0.4, bz + 0.4, 1.45);
    quadro(g, -0.5, 1.75, bz + 0.01, 0.6, 0.42, 0x2f8fb0);
    g.box(-0.2, 0.1, bz + 1.4, 1.7, 0.02, 1.2, 0xb84a4a); // tapete
  } else if (v === 1) { // sala de jantar
    g.box(0, 0.72, D * 0.48, 1.3, 0.07, 0.8, 0x7a4e2c); for (const [dx, dz] of [[-0.55, -0.3], [0.55, -0.3], [-0.55, 0.3], [0.55, 0.3]]) g.box(dx, 0.36, D * 0.48 + dz, 0.07, 0.7, 0.07, 0x4a2e1a);
    for (const s of [-1, 1]) { g.box(s * 0.9, 0.45, D * 0.48, 0.42, 0.06, 0.42, 0x5a3a22); g.box(s * 1.08, 0.72, D * 0.48, 0.06, 0.55, 0.42, 0x5a3a22); g.box(s * 0.9, 0.22, D * 0.48, 0.06, 0.44, 0.06, 0x3a2a1c); }
    g.box(0, 0.8, D * 0.48, 0.3, 0.1, 0.3, 0xf2c14e); // fruteira
    lustre(g, 0, D * 0.48, H, 0.45, false);
    quadro(g, -0.6, 1.7, bz + 0.01, 0.55, 0.45, 0xd98b3a); quadro(g, 0.3, 1.72, bz + 0.01, 0.4, 0.5, 0x4a9a6a);
    cortinas(g, W, H, D, 0xc94f5a);
    planta(g, W / 2 - 0.45, bz + 0.35, 0.9);
  } else if (v === 2) { // quarto
    g.box(-0.2, 0.3, bz + 0.95, 1.5, 0.36, 1.7, 0x6a4a8a); // base da cama
    g.box(-0.2, 0.52, bz + 1.0, 1.42, 0.14, 1.55, 0xf3eee6); // colchão
    g.box(-0.2, 0.62, bz + 1.45, 1.44, 0.1, 0.7, 0xd8557a); // coberta
    g.box(-0.55, 0.64, bz + 0.35, 0.5, 0.14, 0.32, 0xffffff); g.box(0.15, 0.64, bz + 0.35, 0.5, 0.14, 0.32, 0xffffff);
    g.box(-0.2, 0.85, bz + 0.08, 1.56, 1.0, 0.1, 0x4a3258); // cabeceira
    for (const s of [-1, 1]) { g.box(-0.2 + s * 0.98, 0.3, bz + 0.25, 0.38, 0.5, 0.38, 0x8a6a4a); g.box(-0.2 + s * 0.98, 0.68, bz + 0.25, 0.22, 0.26, 0.22, 0xffdf9a); }
    quadro(g, 0.2, 1.9, bz + 0.01, 0.7, 0.4, 0x3a78b8);
    cortinas(g, W, H, D, 0x6f5aa8);
  } else if (v === 3) { // home office / estúdio
    g.box(-0.3, 0.72, bz + 0.45, 1.4, 0.06, 0.6, 0x3b3b44); g.box(-0.9, 0.36, bz + 0.45, 0.06, 0.7, 0.55, 0x2a2a30); g.box(0.3, 0.36, bz + 0.45, 0.06, 0.7, 0.55, 0x2a2a30);
    g.box(-0.3, 1.0, bz + 0.22, 0.62, 0.42, 0.04, 0x101018); g.quad([-0.58, 0.81, bz + 0.245], [-0.02, 0.81, bz + 0.245], [-0.02, 1.19, bz + 0.245], [-0.58, 1.19, bz + 0.245], 0, 0, 1, 0x7dffb0, 1.2);
    g.box(-0.3, 0.45, bz + 1.05, 0.45, 0.08, 0.45, 0x222228); g.box(-0.3, 0.75, bz + 1.25, 0.45, 0.55, 0.07, 0x222228); g.box(-0.3, 0.22, bz + 1.05, 0.06, 0.44, 0.06, 0x555555);
    g.box(W / 2 - 0.35, 1.0, bz + 0.25, 0.5, 1.9, 0.36, 0x6b4528); for (let k = 0; k < 4; k++) g.box(W / 2 - 0.35, 0.35 + k * 0.45, bz + 0.44, 0.44, 0.26, 0.02, [0xc94f4f, 0x3f7fc9, 0xe0b040, 0x4f9f5f][k]);
    luminaria(g, -W / 2 + 0.35, bz + 0.4, 1.5);
    planta(g, -W / 2 + 0.4, D - 0.45, 0.8, 0x888888);
  } else { // sala com plantas
    sofa(g, 0.35, bz + 0.55, 1.4, 0xd9a441);
    g.box(0.35, 0.2, bz + 1.4, 0.7, 0.06, 0.7, 0xe8e0d0);
    planta(g, -W / 2 + 0.4, bz + 0.4, 1.15); planta(g, -W / 2 + 0.45, D - 0.5, 0.85, 0xd8d0c0); planta(g, W / 2 - 0.35, bz + 0.4, 0.75);
    lustre(g, 0.1, D * 0.5, H, 0.4, false);
    quadro(g, 0.45, 1.75, bz + 0.01, 0.8, 0.5, 0x3aa08a);
    cortinas(g, W, H, D, 0x4f9f7a);
  }
  return g.geo();
}

// ------------------------------------------------------------------ luxo (torres)
const PAL_LUX = { wall: 0xefe6d6, floor: 0xe9e4dc, ceil: 0xfaf8f4, side: 0x8a6848 };
function luxGeometry(v, W, H, D) {
  const g = new GB();
  const bz = 0.1;
  // fundo: painéis de madeira nobre com filetes dourados; piso de mármore com veios
  g.quad([-W / 2, 0, bz], [W / 2, 0, bz], [W / 2, H, bz], [-W / 2, H, bz], 0, 0, 1, PAL_LUX.wall, 1.0);
  for (let x = -W / 2 + 0.5; x < W / 2 - 0.2; x += 0.9) g.box(x, H * 0.42, bz + 0.02, 0.78, H * 0.8, 0.03, 0x5a3b26);
  g.box(0, H * 0.86, bz + 0.03, W - 0.1, 0.05, 0.03, 0xd4af5a);
  g.hplane(0, 0.06, D / 2, W, D, 0xeeeae3, false, 1.0);
  for (let k = 0; k < 3; k++) g.box(-W / 2 + 0.6 + k * (W / 3), 0.065, D * (0.3 + 0.2 * k), W * 0.55, 0.004, 0.03, 0xb9b2a8);
  g.hplane(0, H - 0.06, D / 2, W, D, 0xf8f6f2, true, 0.9);
  g.box(0, H - 0.12, D / 2, W - 0.2, 0.04, 0.08, 0xffe2a0); // sanca de luz quente
  g.vplaneX(-W / 2 + 0.06, H / 2, D / 2, H, D, PAL_LUX.side, 1, 0.95);
  g.vplaneX(W / 2 - 0.06, H / 2, D / 2, H, D, PAL_LUX.side, -1, 1.0);
  if (v === 0) { // sala panorâmica
    sofa(g, -0.6, bz + 0.7, 2.2, 0xf1ece2); sofa(g, 1.6, D * 0.55, 1.3, 0x2e3d59);
    g.box(-0.4, 0.3, D * 0.6, 1.2, 0.36, 0.7, 0xd8d2c8); g.box(-0.4, 0.5, D * 0.6, 1.26, 0.05, 0.76, 0x2a2a2e); // mesa de mármore
    g.box(W / 2 - 0.7, 0.35, bz + 0.35, 1.1, 0.6, 0.45, 0x3a2a20); quadro(g, -1.4, 2.0, bz + 0.05, 1.0, 0.7, 0xc89a4a, 0xd4af5a);
    lustre(g, -0.2, D * 0.5, H, 0.55, true);
    planta(g, -W / 2 + 0.45, D - 0.5, 1.1, 0xcfc8bc); planta(g, W / 2 - 0.45, bz + 0.45, 1.0, 0xcfc8bc);
  } else if (v === 1) { // sala de jantar de gala
    g.box(0, 0.74, D * 0.5, 2.4, 0.08, 1.0, 0x3a261a); for (const [dx, dz] of [[-1.0, -0.35], [1.0, -0.35], [-1.0, 0.35], [1.0, 0.35]]) g.box(dx, 0.37, D * 0.5 + dz, 0.1, 0.72, 0.1, 0xc9a24a);
    for (const s of [-1, 1]) for (const k of [-0.7, 0, 0.7]) { g.box(k, 0.46, D * 0.5 + s * 0.8, 0.44, 0.08, 0.44, 0xefe6d6); g.box(k, 0.8, D * 0.5 + s * 1.0, 0.44, 0.66, 0.06, 0xefe6d6); }
    g.box(0, 0.86, D * 0.5, 0.5, 0.16, 0.3, 0xf4d27a);
    lustre(g, 0, D * 0.5, H, 0.6, true);
    g.box(-W / 2 + 0.4, 0.5, bz + 0.35, 0.6, 0.9, 0.45, 0x2c1e16); quadro(g, 1.2, 2.0, bz + 0.05, 0.9, 0.8, 0x7a3a6a, 0xd4af5a);
  } else if (v === 2) { // suíte máster
    g.box(-0.4, 0.32, bz + 1.1, 2.2, 0.4, 2.0, 0x4a3a30); g.box(-0.4, 0.58, bz + 1.15, 2.1, 0.16, 1.9, 0xf6f2ea);
    g.box(-0.4, 0.7, bz + 1.6, 2.12, 0.1, 0.9, 0xbfa06a);
    g.box(-0.4, 1.1, bz + 0.1, 2.6, 1.6, 0.12, 0x5a3b26); // painel cabeceira
    for (const s of [-1, 1]) { g.box(-0.4 + s * 1.45, 0.32, bz + 0.35, 0.5, 0.55, 0.45, 0x3a261a); g.box(-0.4 + s * 1.45, 0.75, bz + 0.35, 0.24, 0.3, 0.24, 0xffe6b0); }
    g.box(-0.4, 0.35, bz + 2.35, 1.4, 0.4, 0.45, 0xd9cbb4); // recamier
    lustre(g, 1.6, D * 0.55, H, 0.5, true);
    quadro(g, -0.4, 2.35, bz + 0.17, 1.2, 0.5, 0x3a6a8a, 0xd4af5a);
  } else { // lounge com lareira
    g.box(-1.3, 0.6, bz + 0.12, 1.6, 1.1, 0.18, 0xdad4ca); g.box(-1.3, 0.45, bz + 0.22, 1.0, 0.6, 0.04, 0xff8a2a); // lareira em mármore
    sofa(g, 0.9, bz + 0.7, 1.9, 0x8a2f3a); g.box(0.9, 0.25, D * 0.62, 1.0, 0.3, 0.6, 0x1f1f24);
    g.box(W / 2 - 0.4, 1.1, bz + 0.3, 0.55, 2.1, 0.4, 0x2c1e16); for (let k = 0; k < 4; k++) g.box(W / 2 - 0.4, 0.4 + k * 0.5, bz + 0.51, 0.48, 0.3, 0.02, [0xd4af5a, 0x8a2f3a, 0x2e3d59, 0xcfc8bc][k]);
    lustre(g, 0.4, D * 0.5, H, 0.55, true);
    planta(g, -W / 2 + 0.45, D - 0.5, 1.1, 0xcfc8bc);
  }
  return g.geo();
}

// ------------------------------------------------------------------ utilidades de fachada
function distToRoute(x, z) {
  // distância ao retângulo da rota
  let best = 1e9, leg = '';
  const dE = Math.abs(x - XE), dW = Math.abs(x - XW), dN = Math.abs(z - ZN), dS = Math.abs(z - ZS);
  if (z > ZN - 20 && z < ZS + 20) { if (dE < best) { best = dE; leg = 'L'; } if (dW < best) { best = dW; leg = 'O'; } }
  if (x > XW - 20 && x < XE + 20) { if (dN < best) { best = dN; leg = 'N'; } if (dS < best) { best = dS; leg = 'S'; } }
  return { d: best, leg };
}
const hsh = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

export class Predios584 {
  constructor(G) {
    this.G = G;
    this.neon = /Neon/i.test(document.title) || /neon/i.test(location.pathname);
    this.root = new THREE.Group(); this.root.name = 'predios584';
    G.scene.add(this.root);
    this.meshes = []; this.stats = {};
    try { this._build(); } catch (e) { this.stats.err = e.message; throw e; }
  }

  _inst(geo, mat, list, name) {
    if (!list.length) return null;
    const im = new THREE.InstancedMesh(geo, mat, list.length); im.name = name;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
    list.forEach((it, i) => { p.set(it.x, it.y, it.z); q.setFromAxisAngle(up, it.ry); s.set(it.sx || 1, it.sy || 1, it.sz || 1); m.compose(p, q, s); im.setMatrixAt(i, m); });
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.frustumCulled = true; im.castShadow = false; im.receiveShadow = false;
    this.root.add(im); this.meshes.push(im); return im;
  }

  // fachadas voltadas para a rota do ônibus
  _faces() {
    const faces = [], towers = [], faces0Shop = [];
    const boxes = BOXES.filter(b => !b.off && !b.boatOnly && !b.rail && (b.h || 0) >= 10 && (b.x1 - b.x0) >= 6 && (b.z1 - b.z0) >= 6);
    // lojas térreas da orla (altura 6,6 a 8,9 m): recebem uma fileira de janelas 3D acima da marquise, logo abaixo da platibanda
    const shops = BOXES.filter(b => !b.off && !b.boatOnly && !b.rail && (b.h || 0) >= 6 && (b.h || 0) < 10 && b.x1 > 287 && b.x1 < 291 && (b.z1 - b.z0) >= 8 && (b.x1 - b.x0) < 2);
    for (const b of shops) faces0Shop.push({ x: b.x1, z: (b.z0 + b.z1) / 2, nx: 1, nz: 0, a0: b.z0, a1: b.z1, h: b.h, leg: 'L', beach: false, shop: true });
    const cand = [];
    for (const b of boxes) {
      const tower = (b.h || 0) >= 55 && b.x1 < -320 && b.x1 > -420 && b.z0 > -620 && b.z1 < 620; // torres altas junto ao Bulevar da Baía (perna oeste da rota)
      const fs = [
        { nx: 1, nz: 0, x: b.x1, z: (b.z0 + b.z1) / 2, a0: b.z0, a1: b.z1 },
        { nx: -1, nz: 0, x: b.x0, z: (b.z0 + b.z1) / 2, a0: b.z0, a1: b.z1 },
        { nx: 0, nz: 1, x: (b.x0 + b.x1) / 2, z: b.z1, a0: b.x0, a1: b.x1 },
        { nx: 0, nz: -1, x: (b.x0 + b.x1) / 2, z: b.z0, a0: b.x0, a1: b.x1 },
      ];
      if (tower) { towers.push({ b, fs }); continue; }
      for (const f of fs) {
        // a face precisa "olhar" para a rota: ponto à frente da face mais perto da rota do que a própria face
        const r0 = distToRoute(f.x, f.z), r1 = distToRoute(f.x + f.nx * 6, f.z + f.nz * 6);
        if (r1.d >= r0.d - 1) continue;
        if (r0.d > 46) continue;
        cand.push({ b, f, d: r0.d, leg: r0.leg });
      }
    }
    // descarta faces escondidas atrás de outro prédio (entre a face e a rota)
    for (const c of cand) {
      const f = c.f; let hidden = false;
      const px = f.x + f.nx * 3, pz = f.z + f.nz * 3;
      for (const o of boxes) {
        if (o === c.b) continue;
        if (px > o.x0 && px < o.x1 && pz > o.z0 && pz < o.z1 && (o.h || 0) >= (c.b.h || 0) * 0.8) { hidden = true; break; }
      }
      if (hidden) continue;
      const beach = f.nx === 1 && f.x > 284 && f.x < 291 && (c.b.h || 0) < 30;
      faces.push({ x: f.x, z: f.z, nx: f.nx, nz: f.nz, a0: f.a0, a1: f.a1, h: c.b.h, leg: c.leg, beach, back: c.d > 24 });
    }
    for (const f of faces0Shop) faces.push(f);
    return { faces, towers };
  }

  _build() {
    const neon = this.neon;
    const { faces, towers } = this._faces();
    const solid = new THREE.MeshBasicMaterial({ vertexColors: true }); // sombreamento fixo por face: interiores sempre legíveis
    const apt = [[], [], [], [], []], lux = [[], [], [], []];
    const aptGlass = [], luxRooms = [], mullV = [], mullH = [], glassT = [], balc = [], rail = [], railTop = [], brise = [], terr = [], crown = [], crownG = [], shop = [];
    const RY = (nx, nz) => Math.atan2(nx, nz);
    let aptCount = 0; const varCount = [0, 0, 0, 0, 0], legs = { L: 0, O: 0, N: 0, S: 0 };
    const beachB = new Set(); let balcCount = 0, terrCount = 0;
    const APT_W = 2.7, APT_H = 2.45, APT_D = 1.35;
    faces.forEach((F, fi) => {
      const ry = RY(F.nx, F.nz);
      const along = F.a1 - F.a0; // comprimento da fachada
      const span = along - 1.6; if (span < 2.6) return;
      const n = Math.max(1, Math.floor(span / 3.6)), step = span / n;
      const floors = []; if (F.shop) { if (F.h >= 6.4) floors.push(3.95); } else for (let y = 3.9; y + APT_H < F.h - 0.9; y += 3.5) floors.push(y);
      if (!floors.length) return;
      // eixo ao longo da fachada
      const pos = (a, out, y) => F.nx !== 0 ? { x: F.x + F.nx * out, y, z: a } : { x: a, y, z: F.z + F.nz * out };
      for (let fl = 0; fl < floors.length; fl++) {
        const y = floors[fl];
        for (let k = 0; k < n; k++) {
          const a = F.a0 + 0.8 + step * (k + 0.5);
          const v = Math.floor(hsh(fi * 7.1 + k * 1.7, fl * 3.3 + 0.5) * 5) % 5;
          const wScale = Math.min(1, (step - 0.7) / APT_W);
          const p = pos(a, 0.05, y);
          apt[v].push({ x: p.x, y, z: p.z, ry, sx: wScale, sy: 1, sz: 1 });
          const pg = pos(a, 0.05 + APT_D + 0.02, y);
          aptGlass.push({ x: pg.x, y, z: pg.z, ry, sx: APT_W * wScale, sy: APT_H, sz: 1 });
          aptCount++; varCount[v]++; legs[F.leg] = (legs[F.leg] || 0) + 1;
          if (F.beach) { // varanda na frente da janela
            const pb = pos(a, 0.05 + APT_D + 0.55, y - 0.08); balc.push({ x: pb.x, y: pb.y, z: pb.z, ry, sx: Math.min(step - 0.3, APT_W * wScale + 0.9) });
            const pr = pos(a, 0.05 + APT_D + 1.05, y); rail.push({ x: pr.x, y, z: pr.z, ry, sx: Math.min(step - 0.3, APT_W * wScale + 0.9) });
            const pt = pos(a, 0.05 + APT_D + 1.05, y + 1.08); railTop.push({ x: pt.x, y: pt.y, z: pt.z, ry, sx: Math.min(step - 0.3, APT_W * wScale + 0.9) });
            balcCount++;
          }
        }
        if (F.beach) for (let k = 0; k <= n; k++) { const a = F.a0 + 0.8 + step * k; const pb = pos(a, 0.32, y + APT_H / 2); brise.push({ x: pb.x, y: pb.y, z: pb.z, ry }); }
      }
      if (F.beach) {
        beachB.add(fi);
        // terraço na cobertura: deque, guarda-corpo de vidro, pergolado, espreguiçadeiras e plantas
        const a = (F.a0 + F.a1) / 2, w = Math.min(along - 1.2, 14);
        const add = (arr, out, y, sx = 1, da = 0) => { const p = pos(a + da, out, y); arr.push({ x: p.x, y, z: p.z, ry, sx }); };
        add(terr, -1.6, F.h + 1.25, w); terrCount++;
      }
    });

    // ---- torres de luxo
    const LUX_W = 4.2, LUX_H = 3.0, LUX_D = 1.9;
    let towerCount = 0, luxCount = 0; const luxVar = [0, 0, 0, 0]; const towerInfo = [];
    towers.forEach((T, ti) => {
      const b = T.b; towerCount++;
      towerInfo.push({ x0: +b.x0.toFixed(1), z0: +b.z0.toFixed(1), x1: +b.x1.toFixed(1), z1: +b.z1.toFixed(1), h: +b.h.toFixed(1) });
      T.fs.forEach((f, fj) => {
        const ry = RY(f.nx, f.nz), along = f.a1 - f.a0, span = along - 1.2;
        const n = Math.max(1, Math.floor(span / 4.6)), step = span / n;
        const pos = (a, out, y) => f.nx !== 0 ? { x: f.x + f.nx * out, y, z: a } : { x: a, y, z: f.z + f.nz * out };
        const y0 = 15; let rows = 0;
        for (let y = y0, fl = 0; y + LUX_H < b.h - 1.2; y += 3.6, fl++) {
          rows++;
          for (let k = 0; k < n; k++) {
            const a = f.a0 + 0.6 + step * (k + 0.5);
            const wS = Math.min(1, (step - 0.25) / LUX_W);
            const lit = hsh(ti * 3.7 + fj * 1.3 + k, fl * 2.1);
            const p = pos(a, 0.06, y);
            if (lit > 0.28) { const v = Math.floor(hsh(k * 5.3 + fj, fl * 1.9 + ti) * 4) % 4; lux[v].push({ x: p.x, y, z: p.z, ry, sx: wS }); luxCount++; luxVar[v]++; }
            else luxRooms.push({ x: p.x, y, z: p.z, ry, sx: LUX_W * wS });
            // montantes verticais nas bordas de cada módulo
            const pm = pos(f.a0 + 0.6 + step * k, 0.06 + LUX_D + 0.08, y + LUX_H / 2); mullV.push({ x: pm.x, y: pm.y, z: pm.z, ry });
            const ph = pos(a, 0.06 + LUX_D + 0.06, y + LUX_H + 0.3); mullH.push({ x: ph.x, y: ph.y, z: ph.z, ry, sx: step });
          }
          const pe = pos(f.a1 - 0.6, 0.06 + LUX_D + 0.08, y + LUX_H / 2); mullV.push({ x: pe.x, y: pe.y, z: pe.z, ry });
        }
        // vidro contínuo da fachada (reflexo leve por cima das salas)
        if (rows) { const yc = y0 + (rows * 3.6) / 2 - 0.3; const p = pos((f.a0 + f.a1) / 2, 0.06 + LUX_D + 0.03, yc); glassT.push({ x: p.x, y: yc, z: p.z, ry, sx: along - 0.6, sy: rows * 3.6 }); }
        // base: faixa de vidro do lobby já existe; coroa
      });
      // coroa / cobertura sofisticada: terraço envidraçado recuado + faixa de luz
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, w = b.x1 - b.x0, d = b.z1 - b.z0;
      crown.push({ x: cx, y: b.h + 0.9, z: cz, ry: 0, sx: w * 0.72, sy: 1.8, sz: d * 0.72 });
      crownG.push({ x: cx, y: b.h + 2.3, z: cz, ry: 0, sx: w * 0.8, sy: 1.0, sz: d * 0.8 });
    });

    // ---- geometrias compartilhadas
    for (let v = 0; v < 5; v++) this._inst(aptGeometry(v, APT_W, APT_H, APT_D), solid, apt[v], 'apt584_' + v);
    const glassAptM = new THREE.MeshBasicMaterial({ color: neon ? 0x9fd8ff : 0xbfe4f5, transparent: true, opacity: neon ? 0.16 : 0.13, depthWrite: false, side: THREE.DoubleSide });
    const pg = new THREE.PlaneGeometry(1, 1); pg.translate(0, 0.5, 0);
    this.aptGlass = this._inst(pg, glassAptM, aptGlass, 'aptGlass584');
    for (let v = 0; v < 4; v++) this._inst(luxGeometry(v, LUX_W, LUX_H, LUX_D), solid, lux[v], 'lux584_' + v);
    // salas apagadas: interior escuro com vidro refletindo
    { const g = new GB(); casco(g, LUX_W, LUX_H, LUX_D, { wall: 0x3d4656, floor: 0x4a4e58, ceil: 0x3a404a, side: 0x38404c }, 0xb8c2cc); this._inst(g.geo(), solid, luxRooms, 'luxOff584'); }
    const frameM = new THREE.MeshBasicMaterial({ color: 0xd6dde3 });
    const mv = new THREE.BoxGeometry(0.14, LUX_H + 0.6, 0.16); mv.translate(0, 0, 0);
    this._inst(mv, frameM, mullV, 'montantes584');
    const mh = new THREE.BoxGeometry(1, 0.16, 0.14); this._inst(mh, frameM, mullH, 'travessas584');
    const gt = new THREE.PlaneGeometry(1, 1);
    const glassTM = new THREE.MeshBasicMaterial({ color: neon ? 0x6fb8ff : 0xa8d4ea, transparent: true, opacity: neon ? 0.13 : 0.1, depthWrite: false, side: THREE.DoubleSide });
    this._inst(gt, glassTM, glassT, 'vidroTorre584');
    // praia
    const slabM = new THREE.MeshBasicMaterial({ color: 0xf2efe8 });
    const sb = new THREE.BoxGeometry(1, 0.16, 1.1); this._inst(sb, slabM, balc, 'varandas584');
    const rg = new THREE.BoxGeometry(1, 1.0, 0.04); rg.translate(0, 0.54, 0);
    const railM = new THREE.MeshBasicMaterial({ color: neon ? 0x8fe6ff : 0xbfe8f2, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
    this._inst(rg, railM, rail, 'guardaCorpo584');
    const rt = new THREE.BoxGeometry(1, 0.06, 0.08); this._inst(rt, frameM, railTop, 'corrimao584');
    const br = new THREE.BoxGeometry(0.16, 3.3, 0.5); this._inst(br, new THREE.MeshBasicMaterial({ color: 0xfaf8f2 }), brise, 'brises584');
    // terraços (geometria local: +z para fora da fachada; o prédio fica em -z)
    {
      const g = new GB();
      g.box(0, 0.08, 0, 1, 0.16, 4.2, 0xc9a37a); // deque
      for (const s of [-1, 1]) g.box(s * 0.5, 0.62, 0, 0.04, 1.0, 4.2, 0xbfe8f2);
      g.box(0, 0.62, 2.08, 1, 1.0, 0.04, 0xbfe8f2);
      for (const s of [-1, 1]) g.box(s * 0.5, 1.14, 0, 0.08, 0.06, 4.2, 0xe8eaec);
      g.box(0, 1.14, 2.08, 1, 0.06, 0.08, 0xe8eaec);
      // pergolado
      for (const s of [-1, 1]) for (const t of [-1, 1]) g.box(s * 0.42, 1.35, t * 1.6, 0.12, 2.5, 0.12, 0xf6f3ec);
      for (let k = -3; k <= 3; k++) g.box(0, 2.62, k * 0.55, 0.96, 0.08, 0.12, 0xf6f3ec);
      // espreguiçadeiras e plantas
      for (const s of [-1, 1]) { g.box(s * 0.22, 0.32, 1.0, 0.62, 0.16, 1.6, 0xf4f1ea); g.box(s * 0.22, 0.62, 0.35, 0.62, 0.6, 0.12, 0xf4f1ea); g.box(s * 0.22, 0.42, 1.1, 0.5, 0.06, 1.2, s > 0 ? 0x2aa7c9 : 0xff7a59); }
      planta(g, -0.42, -1.6, 1.0, 0xd8d0c4); planta(g, 0.42, -1.6, 1.0, 0xd8d0c4);
      g.box(0, 0.45, -1.5, 0.3, 0.6, 0.9, 0x3a3a40); // sofá externo
      this._inst(g.geo(), solid, terr, 'terracos584');
    }
    { const g = new GB(); g.box(0, 0, 0, 1, 1, 1, 0x5a3b26); g.box(0, 0.55, 0, 1.02, 0.08, 1.02, 0xd4af5a); this._inst(g.geo(), solid, crown, 'coroa584'); }
    { const g = new GB(); g.box(0, 0, 0, 1, 1, 1, neon ? 0x7fdcff : 0xbfe6f5); this._inst(g.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55 }), crownG, 'coroaVidro584'); }

    this.windows = aptGlass.map((w, i) => w); this.aptList = apt;
    this.stats = {
      apartamentos: aptCount, variacoes: varCount, pernas: legs, fachadas: faces.length, fachadasPraia: beachB.size,
      varandas: balcCount, brises: brise.length, terracos: terrCount, torres: towerCount, salasLuxo: luxCount, salasLuxoVariacoes: luxVar,
      montantes: mullV.length, torresInfo: towerInfo, malhas: this.meshes.length, faces: faces.map(f => ({ x: +f.x.toFixed(1), z: +f.z.toFixed(1), nx: f.nx, nz: f.nz, a0: +f.a0.toFixed(1), a1: +f.a1.toFixed(1), h: +f.h.toFixed(1), leg: f.leg, beach: f.beach })),
    };
  }

  update() { this.frames = (this.frames || 0) + 1; }
  inspect() { const s = Object.assign({}, this.stats); s.frames = this.frames || 0; s.neon = this.neon; s.visiveis = this.meshes.filter(m => m.visible).length; return s; }
}
