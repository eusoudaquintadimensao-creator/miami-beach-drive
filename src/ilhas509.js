// t509: Novas ilhas artificiais grandes à beira da praia (Ilha das Palmeiras & Tênis + Ilha da Marina & Praças),
// pontes altas navegáveis por baixo (jet ski e barcos passam livres), praças, palmeiras, NPCs vivos,
// quadras jogáveis (Tênis jogável + Basquete jogável + quadras extras com NPCs), jet skis dirigíveis nas praias
// artificiais, 2 iates de luxo dirigíveis e 1 hidroavião dirigível sobre a água. Carregado depois do Play via t483.
import * as THREE from 'three';
import { PIERS, BEACH, HOOKS, WATER_Y, BOUNDS, boatable, groundY } from './world.js';
import { Vehicle } from './vehicles.js';
import { canvasTex } from './util.js';
import { partGeos, poseFor, bodyMat } from './people.js';

// ---- tema (o Neon Distrito troca só este bloco)
export const ILHAS509 = {
  i1Name: 'Ilha das Palmeiras & Tênis', i1Sign: 'ILHA DAS PALMEIRAS · TÊNIS',
  i2Name: 'Ilha da Marina & Praças', i2Sign: 'ILHA DA MARINA · PRAÇAS',
  tennisRival: 'Léo', basketRival: 'Davi',
  wood: 0x916138, wood2: 0x6f4726, sand: 0xebd8a4, sandWet: 0xd0bc8c,
  plaza: 0xf0e6d2, plazaAcc: 0x2ab3b8, neon: 0xffd23f, neon2: 0x29f0ff,
  courtBlue: 0x256aa8, courtClay: 0xd97a4a, courtBasket: 0x2d689c, courtSand: 0xf2dea8,
  palmTrunk: 0x8b6440, palmLeaf: 0x2f8f46, palmGlow: 0xffe082,
  yachtHull: 0xffffff, yachtTrim: 0x1d5f8a, yachtDeck: 0xc99c68,
  planeBody: 0xffffff, planeAcc: 0xff6b35, planeFloat: 0x1d5f8a,
  signBg: '#123a5a', signFg: '#ffd23f',
  jets: [0x00d4ff, 0xff5f9e, 0xffb703, 0x2ee68a],
  isNeon: false,
};
const T = ILHAS509;

// 2 ilhas artificiais grandes — 100% livres de Ponte do Mar, Píer dos Jets, Píer da Praia e Ilha dos Esportes
export const ILHA1 = { x0: 466, x1: 514, z0: 18, z1: 76, y: 0.72, bz: 47, bw: 4.4, bx0: 372, bx1: 394, bx2: 456, top: 8.4 };
export const ILHA2 = { x0: 466, x1: 506, z0: 456, z1: 548, y: 0.72, bz: 502, bw: 4.4, bx0: 372, bx1: 394, bx2: 456, top: 8.4 };
export const TENNIS = { cx: 492, cz: 34, hw: 5.5, hl: 11.0, y: ILHA1.y };
export const BASKET = { cx: 486, cz: 478, hw: 6.5, hl: 10.5, y: ILHA2.y, hoopZ: 469.2 };

// Registra pontes altas (over: true + overY: 3.0 nas rampas -> jet skis passam 100% livres por baixo!) + plataformas das ilhas + deques de marina
for (const I of [ILHA1, ILHA2]) {
  const hb = I.bw / 2;
  PIERS.push(
    { x0: I.bx0, x1: I.bx1, z0: I.bz - hb, z1: I.bz + hb, ramp: [I.bx0, -0.38, I.bx1, I.top], overY: 3.0 },
    { x0: I.bx1, x1: I.bx2, z0: I.bz - hb, z1: I.bz + hb, y: I.top, over: true },
    { x0: I.bx2, x1: I.x0, z0: I.bz - hb, z1: I.bz + hb, ramp: [I.bx2, I.top, I.x0, I.y], overY: 3.0 },
    { x0: I.x0, x1: I.x1, z0: I.z0, z1: I.z1, y: I.y }
  );
  if (BEACH && BEACH.keep) BEACH.keep.push({ x: 381, z: I.bz, hw: 11, hl: 4.5 });
}
// Pequenos píeres de embarque para os iates e o hidroavião
PIERS.push(
  { x0: 514, x1: 518, z0: 31, z1: 37, y: 0.48 }, // embarque Iate 1 (Ilha 1)
  { x0: 462, x1: 466, z0: 533, z1: 539, y: 0.48 }, // embarque Iate 2 (Ilha 2)
  { x0: 461, x1: 466, z0: 463, z1: 469, y: 0.48 }  // embarque Hidroavião (Ilha 2)
);

const SK = [0xf1c27d, 0x8d5524, 0xc68642, 0xe0ac69, 0x5c3a1e];
const SH = [0xff5fa2, 0x29b6f6, 0xffd23f, 0x2ee68a, 0xff7043, 0xab47bc, 0xffffff, 0x26c6da];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const el = (tag, txt) => { const e = document.createElement(tag); if (txt != null) e.textContent = txt; return e; };

function mergeBoxes(list) {
  const pos = [], nor = [], colA = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), nm = new THREE.Matrix3();
  const base = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
  const P = base.attributes.position, N = base.attributes.normal, v = new THREE.Vector3();
  for (const [x, y, z, sx, sy, sz, col, rz = 0, ry = 0, rx = 0] of list) {
    m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
    nm.getNormalMatrix(m); c.set(col);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
      colA.push(c.r, c.g, c.b);
    }
  }
  base.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colA, 3));
  g.computeBoundingSphere();
  return g;
}

function addPalm(B, EM, x, y, z, h = 6.2, seed = 0) {
  const lean = Math.sin(seed * 3.1) * 0.14;
  for (let i = 0; i < 4; i++) {
    const sy = h / 4, cy = y + sy * (i + 0.5), off = lean * i * 0.45, w = 0.42 - i * 0.05;
    B.push([x + off, cy, z, w, sy + 0.08, w, T.palmTrunk, -lean * 0.35]);
  }
  const tx = x + lean * 1.45, ty = y + h;
  for (let k = 0; k < 6; k++) {
    const a = k * (Math.PI / 3) + seed;
    const fx = tx + Math.cos(a) * 1.45, fz = ty, fzz = z + Math.sin(a) * 1.45;
    B.push([fx, fz - 0.15, fzz, 2.7, 0.12, 0.65, T.palmLeaf, -0.26, -a]);
  }
  EM.push([tx, ty - 0.35, z, 0.28, 0.28, 0.28, T.palmGlow]);
  if (T.isNeon) EM.push([x + lean * 0.7, y + h * 0.55, z, 0.46, 0.16, 0.46, T.neon2]);
}

function makeYachtMesh(accent) {
  const B = [], GL = [], EM = [];
  // Casco luxuoso em camadas (comprimento ~12m, eixo +Z = proa)
  B.push([0, 0.45, -0.4, 3.6, 1.15, 9.6, T.yachtHull]);
  B.push([0, 0.55, 5.2, 2.4, 1.05, 2.4, T.yachtHull]);
  B.push([0, 0.65, 6.7, 1.2, 0.88, 1.4, T.yachtHull]);
  B.push([0, 0.85, -0.2, 3.74, 0.22, 10.2, accent]); // faixa lateral esportiva
  B.push([0, 1.05, -0.2, 3.3, 0.12, 9.0, T.yachtDeck]); // convés de teca
  // Cabine principal + flybridge superior
  B.push([0, 1.85, -0.6, 2.7, 1.45, 5.6, T.yachtHull]);
  GL.push([0, 1.95, 2.25, 2.55, 0.85, 0.14, 0x1a3448]); // para-brisa
  GL.push([1.38, 1.95, -0.5, 0.08, 0.65, 4.8, 0x1a3448]);
  GL.push([-1.38, 1.95, -0.5, 0.08, 0.65, 4.8, 0x1a3448]);
  B.push([0, 2.68, -1.0, 2.4, 0.16, 4.8, T.yachtHull]); // teto flybridge
  B.push([0, 3.10, -1.8, 1.9, 0.72, 2.6, T.yachtHull]); // deck superior
  B.push([0, 3.15, 0.2, 1.5, 0.35, 0.8, accent]); // sofá superior
  B.push([0, 1.35, 3.6, 1.9, 0.28, 2.2, 0xf7f2e8]); // espreguiçadeira na proa
  // Luzes de navegação e faixa LED
  EM.push([-1.72, 1.25, 3.8, 0.16, 0.16, 0.22, 0xff2e44]);
  EM.push([1.72, 1.25, 3.8, 0.16, 0.16, 0.22, 0x2eff78]);
  EM.push([0, 3.68, -2.1, 0.22, 0.22, 0.22, 0xffffff]);
  EM.push([0, 1.02, -5.25, 3.2, 0.10, 0.10, T.neon2]);
  const g = new THREE.Group();
  g.add(new THREE.Mesh(mergeBoxes(B), new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true })));
  g.add(new THREE.Mesh(mergeBoxes(GL), new THREE.MeshStandardMaterial({ color: 0x1f3a52, roughness: 0.15, metalness: 0.6, transparent: true, opacity: 0.78 })));
  g.add(new THREE.Mesh(mergeBoxes(EM), new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, toneMapped: false })));
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 7.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe6fbff, transparent: true, opacity: 0.0, depthWrite: false }));
  wake.position.set(0, 0.08, -8.8);
  g.add(wake);
  return { g, wake };
}

function makeSeaplaneMesh() {
  const B = [], GL = [], EM = [];
  // Dois flutuadores (pontoons) + suportes
  for (const s of [-1, 1]) {
    B.push([s * 1.35, 0.22, 0.2, 0.56, 0.44, 6.2, T.planeFloat]);
    B.push([s * 1.35, 0.28, 3.6, 0.36, 0.32, 1.1, T.planeAcc]);
    B.push([s * 1.05, 0.78, 1.1, 0.12, 0.95, 0.16, 0x334155, -s * 0.28]);
    B.push([s * 1.05, 0.78, -0.9, 0.12, 0.95, 0.16, 0x334155, -s * 0.28]);
  }
  // Fuselagem (eixo +Z = nariz)
  B.push([0, 1.48, 0.4, 1.35, 1.25, 5.2, T.planeBody]);
  B.push([0, 1.42, 3.4, 1.05, 0.95, 1.4, T.planeAcc]);
  B.push([0, 1.56, -3.4, 0.72, 0.78, 3.4, T.planeBody]);
  B.push([0, 1.48, -0.2, 1.40, 0.24, 5.6, T.planeAcc]); // faixa lateral
  // Para-brisa e janelas da cabine
  GL.push([0, 1.85, 2.65, 1.22, 0.62, 0.14, 0x163046]);
  GL.push([0.69, 1.82, 0.9, 0.06, 0.52, 2.6, 0x163046]);
  GL.push([-0.69, 1.82, 0.9, 0.06, 0.52, 2.6, 0x163046]);
  // Asa alta + estabilizadores
  B.push([0, 2.26, 0.7, 11.4, 0.20, 1.85, T.planeBody]);
  B.push([-5.2, 2.26, 0.7, 1.1, 0.22, 1.85, T.planeAcc]);
  B.push([5.2, 2.26, 0.7, 1.1, 0.22, 1.85, T.planeAcc]);
  B.push([0, 1.85, -4.75, 3.8, 0.14, 0.95, T.planeBody]); // profundor
  B.push([0, 2.65, -4.65, 0.16, 1.85, 1.25, T.planeAcc]); // leme vertical
  // Luzes de ponta de asa + farol
  EM.push([-5.75, 2.28, 0.75, 0.18, 0.18, 0.18, 0xff2e44]);
  EM.push([5.75, 2.28, 0.75, 0.18, 0.18, 0.18, 0x2eff78]);
  EM.push([0, 3.62, -4.65, 0.18, 0.18, 0.18, 0xffffff]);
  const g = new THREE.Group();
  g.add(new THREE.Mesh(mergeBoxes(B), new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true })));
  g.add(new THREE.Mesh(mergeBoxes(GL), new THREE.MeshStandardMaterial({ color: 0x163046, roughness: 0.14, metalness: 0.58, transparent: true, opacity: 0.8 })));
  g.add(new THREE.Mesh(mergeBoxes(EM), new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, toneMapped: false })));
  // Hélice giratória
  const prop = new THREE.Group();
  prop.position.set(0, 1.46, 4.18);
  const pMat = new THREE.MeshLambertMaterial({ color: 0x222831 });
  prop.add(new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.14, 0.06), pMat));
  prop.add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.95, 0.06), pMat));
  g.add(prop);
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 6.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe6fbff, transparent: true, opacity: 0.0, depthWrite: false }));
  wake.position.set(0, 0.06, -5.2);
  g.add(wake);
  return { g, prop, wake };
}

export class Ilhas509 {
  constructor(G) {
    this.G = G;
    this.built = false;
    this.t = 0;
    this.meshes = 0;
    this.mode = null; // null | 'tennis' | 'basket' | 'yacht' | 'seaplane'
    this.jets = [];
    this.yachts = [];
    this.seaplane = null;
    this.activeYacht = null;
    this.tennis = null;
    this.basket = null;
    this.tennisPts = 0;
    this.basketPts = 0;
    this.climbBtn = 0;
    this._v1 = new THREE.Vector3();
    this._v2 = new THREE.Vector3();
    this._v3 = new THREE.Vector3();
    this._q = new THREE.Quaternion();
    this._m1 = new THREE.Matrix4();
    this._m2 = new THREE.Matrix4();
    this._up = new THREE.Vector3(0, 1, 0);
    this._sc = new THREE.Vector3(1, 1, 1);
  }

  beep(freq = 520, dur = 0.08, vol = 0.06, type = 'triangle') {
    try {
      const A = this.G.audio; if (!A || !A.ok || A.muted) return;
      const o = A.ctx.createOscillator(), g = A.ctx.createGain(), now = A.ctx.currentTime;
      o.type = type; o.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      o.connect(g); g.connect(A.bus); o.start(now); o.stop(now + dur + 0.01);
    } catch (e) { }
  }

  build() {
    this.built = true;
    const G = this.G;
    const g = this.g = new THREE.Group();
    g.name = 'ilhas509';
    G.scene.add(g);

    const B = [], EM = [];
    // ---- Constrói as 2 ilhas artificiais + pontes altas navegáveis por baixo
    const buildIslandAndBridge = (I, signTxt, palms, benches) => {
      const hb = I.bw / 2;
      // Base da ilha + borda molhada
      B.push([(I.x0 + I.x1) / 2, (I.y - 6) / 2, (I.z0 + I.z1) / 2, I.x1 - I.x0, I.y + 6, I.z1 - I.z0, T.sand]);
      B.push([(I.x0 + I.x1) / 2, I.y - 0.56, (I.z0 + I.z1) / 2, I.x1 - I.x0 + 3.2, 0.52, I.z1 - I.z0 + 3.2, T.sandWet]);
      // Ponte alta (rampa praia -> vão 8.4m -> rampa ilha)
      const deck = (xa, ya, xb, yb) => {
        const dx = xb - xa, dy = yb - ya, L = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
        B.push([(xa + xb) / 2 + Math.sin(a) * 0.2, (ya + yb) / 2 - Math.cos(a) * 0.2, I.bz, L, 0.42, I.bw, T.wood, a]);
        for (const s of [-1, 1]) {
          B.push([(xa + xb) / 2, (ya + yb) / 2 + 1.02, I.bz + s * (hb - 0.08), L, 0.12, 0.12, T.wood2, a]);
          for (let u = 0; u <= L; u += 4) {
            const px = xa + dx * u / L, py = ya + dy * u / L;
            B.push([px, py + 0.5, I.bz + s * (hb - 0.08), 0.14, 1.0, 0.14, T.wood2]);
          }
        }
      };
      deck(I.bx0, -0.38, I.bx1, I.top);
      deck(I.bx1, I.top, I.bx2, I.top);
      deck(I.bx2, I.top, I.x0, I.y);
      // Pilares SOMENTE fora do canal navegável profundo (x = 440..465 fica 100% LIVRE!)
      for (const x of [I.bx1, I.bx1 + 26, I.x0]) {
        const topY = x === I.x0 ? I.y : I.top;
        if (x !== I.x0) {
          for (const s of [-1, 1]) B.push([x, (topY - 0.4 - 5) / 2, I.bz + s * (hb - 0.3), 0.58, topY - 0.4 + 5, 0.58, T.wood2]);
          B.push([x, topY - 0.72, I.bz, 0.44, 0.42, I.bw, T.wood2]);
        }
      }
      // Luminárias no vão alto
      for (let x = I.bx1; x <= I.bx2; x += 8) {
        for (const s of [-1, 1]) EM.push([x, I.top + 1.38, I.bz + s * (hb - 0.08), 0.16, 0.16, 0.16, T.neon]);
      }
      // Portal com placa na entrada da ilha
      for (const s of [-1, 1]) B.push([I.x0 + 1.2, I.y + 2.1, I.bz + s * 2.5, 0.32, 4.2, 0.32, T.wood2]);
      B.push([I.x0 + 1.2, I.y + 4.35, I.bz, 0.32, 0.9, 5.4, T.wood2]);
      EM.push([I.x0 + 1.2, I.y + 4.86, I.bz, 0.18, 0.12, 5.4, T.neon2]);
      const st = canvasTex(512, 96, (c, w, h) => {
        c.fillStyle = T.signBg; c.fillRect(0, 0, w, h);
        c.strokeStyle = T.signFg; c.lineWidth = 6; c.strokeRect(4, 4, w - 8, h - 8);
        c.fillStyle = T.signFg; c.font = '900 30px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(signTxt, w / 2, h / 2 + 2);
      });
      const sm = new THREE.Mesh(new THREE.PlaneGeometry(5.1, 0.85), new THREE.MeshBasicMaterial({ map: st, side: THREE.DoubleSide }));
      sm.position.set(I.x0 + 1.0, I.y + 4.35, I.bz); sm.rotation.y = -Math.PI / 2; g.add(sm);
      // Palmeiras
      palms.forEach(([px, pz, ph], idx) => addPalm(B, EM, px, I.y, pz, ph, idx + I.bz * 0.01));
      // Bancos da praça
      for (const [bx, bz, ry] of benches) {
        B.push([bx, I.y + 0.42, bz, 2.2, 0.12, 0.56, T.wood, 0, ry]);
        B.push([bx, I.y + 0.22, bz, 1.9, 0.36, 0.44, T.wood2, 0, ry]);
      }
    };

    // ---- ILHA 1: Ilha das Palmeiras & Tênis (x: 468..520, z: 136..194)
    const palms1 = [
      [470, 22, 6.6], [480, 21, 6.0], [509, 22, 6.8], [510, 40, 6.2],
      [510, 56, 6.4], [509, 72, 6.5], [470, 72, 6.3], [482, 72, 5.9],
      [470, 38, 5.8], [470, 56, 6.1], [500, 21, 6.0], [500, 72, 6.2],
      [477, 42, 5.6], [477, 52, 5.7],
    ];
    const benches1 = [
      [475, 43.5, 0], [475, 50.5, 0], [481, 47, Math.PI / 2], [505, 47, Math.PI / 2],
    ];
    buildIslandAndBridge(ILHA1, T.i1Sign, palms1, benches1);

    // Praça central da Ilha 1 (calçadão + fonte luminosa + 2 quiosques)
    const Y1 = ILHA1.y + 0.02;
    B.push([478, Y1, 47, 14, 0.05, 16, T.plaza]);
    B.push([478, Y1 + 0.02, 47, 7.2, 0.04, 7.2, T.plazaAcc]);
    B.push([478, ILHA1.y + 0.35, 47, 3.4, 0.65, 3.4, 0xdbeafe]); // borda da fonte
    EM.push([478, ILHA1.y + 0.62, 47, 2.7, 0.14, 2.7, 0x38e4ff]); // água iluminada
    B.push([478, ILHA1.y + 1.15, 47, 0.55, 1.3, 0.55, 0xffffff]);
    // Quiosque de sucos na praça 1
    B.push([474, ILHA1.y + 1.1, 28, 3.6, 2.2, 2.6, 0xfff5e4]);
    B.push([474, ILHA1.y + 2.45, 28, 4.2, 0.35, 3.2, T.plazaAcc]);
    EM.push([474, ILHA1.y + 2.24, 29.35, 3.4, 0.14, 0.10, T.neon]);

    // Quadra de TÊNIS JOGÁVEL na Ilha 1 (cx: 496, cz: 152, hw: 5.5, hl: 11)
    B.push([TENNIS.cx, Y1, TENNIS.cz, TENNIS.hw * 2 + 2.4, 0.05, TENNIS.hl * 2 + 2.4, 0x1b4d7a]);
    B.push([TENNIS.cx, Y1 + 0.02, TENNIS.cz, TENNIS.hw * 2, 0.04, TENNIS.hl * 2, T.courtBlue]);
    const tLine = (x, z, sx, sz) => B.push([x, Y1 + 0.05, z, sx, 0.02, sz, 0xffffff]);
    tLine(TENNIS.cx - TENNIS.hw, TENNIS.cz, 0.12, TENNIS.hl * 2);
    tLine(TENNIS.cx + TENNIS.hw, TENNIS.cz, 0.12, TENNIS.hl * 2);
    tLine(TENNIS.cx, TENNIS.cz - TENNIS.hl, TENNIS.hw * 2, 0.12);
    tLine(TENNIS.cx, TENNIS.cz + TENNIS.hl, TENNIS.hw * 2, 0.12);
    tLine(TENNIS.cx, TENNIS.cz - 5.5, TENNIS.hw * 2, 0.10);
    tLine(TENNIS.cx, TENNIS.cz + 5.5, TENNIS.hw * 2, 0.10);
    tLine(TENNIS.cx, TENNIS.cz, 0.10, 11.0);
    // Rede de tênis + postes + cadeira de árbitro + arquibancada
    for (const s of [-1, 1]) B.push([TENNIS.cx + s * (TENNIS.hw + 0.5), ILHA1.y + 0.55, TENNIS.cz, 0.14, 1.1, 0.14, 0x222831]);
    B.push([TENNIS.cx, ILHA1.y + 0.52, TENNIS.cz, TENNIS.hw * 2 + 1.0, 0.88, 0.08, 0xf3f6fa]);
    B.push([TENNIS.cx, ILHA1.y + 0.96, TENNIS.cz, TENNIS.hw * 2 + 1.0, 0.10, 0.12, 0xffffff]);
    B.push([TENNIS.cx + TENNIS.hw + 1.8, ILHA1.y + 1.1, TENNIS.cz, 0.9, 2.2, 0.9, 0xe2e8f0]); // cadeira do juiz
    B.push([TENNIS.cx + TENNIS.hw + 3.8, ILHA1.y + 0.45, TENNIS.cz, 1.8, 0.9, 10, 0xd8e2ec]); // arquibancada
    B.push([TENNIS.cx + TENNIS.hw + 4.8, ILHA1.y + 0.95, TENNIS.cz, 1.2, 1.0, 10, 0xc3d0dc]);

    // Quadra extra de Beach Tennis / Padel na Ilha 1 (com NPCs jogando)
    const btX = 494, btZ = 63;
    B.push([btX, Y1, btZ, 10, 0.05, 16, T.courtClay]);
    B.push([btX, ILHA1.y + 0.72, btZ, 9.6, 0.75, 0.08, 0xffffff]);
    for (const s of [-1, 1]) B.push([btX + s * 4.8, ILHA1.y + 0.75, btZ, 0.12, 1.5, 0.12, 0x222831]);

    // Pequeno deque de marina da Ilha 1 (leste, para Iate 1)
    B.push([516, 0.2, 34, 4.2, 0.5, 6.2, T.wood]);

    // ---- ILHA 2: Ilha da Marina & Praças (x: 466..506, z: 456..548)
    const palms2 = [
      [470, 460, 6.6], [486, 460, 6.2], [501, 460, 6.8], [501, 476, 6.1],
      [501, 494, 6.4], [501, 512, 6.2], [501, 530, 6.5], [501, 544, 6.6],
      [470, 544, 6.3], [485, 544, 6.0], [470, 516, 6.1], [470, 488, 5.9],
      [476, 496, 5.7], [476, 508, 5.8], [494, 496, 5.9], [494, 508, 6.0],
    ];
    const benches2 = [
      [478, 498, 0], [478, 506, 0], [492, 498, 0], [492, 506, 0],
    ];
    buildIslandAndBridge(ILHA2, T.i2Sign, palms2, benches2);

    // Praça central da Ilha 2 (calçadão + pergolado luminoso + quiosque)
    const Y2 = ILHA2.y + 0.02;
    B.push([485, Y2, 502, 22, 0.05, 18, T.plaza]);
    B.push([485, Y2 + 0.02, 502, 10, 0.04, 10, T.plazaAcc]);
    for (const sx of [-3.5, 3.5]) for (const sz of [-3.5, 3.5]) B.push([485 + sx, ILHA2.y + 1.8, 502 + sz, 0.34, 3.6, 0.34, T.wood2]);
    for (let u = -3.5; u <= 3.5; u += 1.4) B.push([485 + u, ILHA2.y + 3.65, 502, 0.22, 0.20, 7.6, T.wood]);
    EM.push([485, ILHA2.y + 3.82, 502, 7.2, 0.10, 0.16, T.neon2]);
    B.push([485, ILHA2.y + 0.35, 502, 3.0, 0.65, 3.0, 0xe0f2fe]);
    EM.push([485, ILHA2.y + 0.62, 502, 2.3, 0.14, 2.3, 0x38e4ff]);

    // Quadra de BASQUETE JOGÁVEL na Ilha 2 (cx: 486, cz: 478, hw: 6.5, hl: 10.5)
    B.push([BASKET.cx, Y2, BASKET.cz, BASKET.hw * 2 + 2.0, 0.05, BASKET.hl * 2 + 2.0, 0x1e3a5f]);
    B.push([BASKET.cx, Y2 + 0.02, BASKET.cz, BASKET.hw * 2, 0.04, BASKET.hl * 2, T.courtBasket]);
    const bLine = (x, z, sx, sz) => B.push([x, Y2 + 0.05, z, sx, 0.02, sz, 0xffffff]);
    bLine(BASKET.cx - BASKET.hw, BASKET.cz, 0.12, BASKET.hl * 2);
    bLine(BASKET.cx + BASKET.hw, BASKET.cz, 0.12, BASKET.hl * 2);
    bLine(BASKET.cx, BASKET.cz - BASKET.hl, BASKET.hw * 2, 0.12);
    bLine(BASKET.cx, BASKET.cz + BASKET.hl, BASKET.hw * 2, 0.12);
    bLine(BASKET.cx, BASKET.cz, BASKET.hw * 2, 0.12);
    // Garrafão e tabela com aro (lado norte, onde o jogador arremessa)
    B.push([BASKET.cx, Y2 + 0.03, BASKET.hoopZ + 2.8, 4.4, 0.03, 5.4, 0xe76f51]);
    for (const s of [-1, 1]) {
      const hz = BASKET.cz + s * (BASKET.hl - 0.8);
      B.push([BASKET.cx, ILHA2.y + 1.85, hz + s * 0.9, 0.24, 3.7, 0.24, 0x334155]);
      B.push([BASKET.cx, ILHA2.y + 3.45, hz + s * 0.35, 0.22, 0.22, 1.1, 0x334155]);
      B.push([BASKET.cx, ILHA2.y + 3.45, hz, 1.9, 1.15, 0.12, 0xffffff]);
      B.push([BASKET.cx, ILHA2.y + 3.05, hz - s * 0.45, 0.56, 0.09, 0.56, 0xff5722]); // aro
    }

    // Quadra extra de Vôlei de Praia na Ilha 2 (com NPCs jogando)
    const vbX = 486, vbZ = 528;
    B.push([vbX, Y2, vbZ, 9.6, 0.05, 17, T.courtSand]);
    B.push([vbX, ILHA2.y + 1.75, vbZ, 9.2, 0.95, 0.08, 0xffffff]);
    for (const s of [-1, 1]) B.push([vbX + s * 4.6, ILHA2.y + 1.15, vbZ, 0.14, 2.3, 0.14, 0x334155]);

    // Pequenos deques de marina da Ilha 2 (oeste, para Iate 2 e Hidroavião)
    B.push([464, 0.2, 536, 4.2, 0.5, 6.2, T.wood]);
    B.push([463.5, 0.2, 466, 5.2, 0.5, 6.2, T.wood]);

    // Adiciona malhas fundidas (apenas 2 draw calls para toda a arquitetura das 2 ilhas + pontes + quadras + palmeiras!)
    const solidMat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
    const emMat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, toneMapped: false });
    const solidMesh = new THREE.Mesh(mergeBoxes(B), solidMat);
    solidMesh.receiveShadow = true;
    g.add(solidMesh, new THREE.Mesh(mergeBoxes(EM), emMat));

    // ---- NPCs vivos nas 2 ilhas (jogando nas quadras + passeando nas praças)
    this.ppl = [
      // Ilha 1: rival do tênis (idx 0) + 2 no beach tennis + 4 na praça
      { x: TENNIS.cx, z: TENNIS.cz + 7.5, y: ILHA1.y, h: Math.PI, role: 'tenRival', mode: 'idle', ph: 0, amt: 0, sty: 0, shirt: SH[0] },
      { x: btX - 1.2, z: btZ - 4.2, y: ILHA1.y, h: 0, role: 'bt', mode: 'idle', ph: 1, amt: 0, sty: 0, shirt: SH[1] },
      { x: btX + 1.2, z: btZ + 4.2, y: ILHA1.y, h: Math.PI, role: 'bt', mode: 'idle', ph: 2, amt: 0, sty: 0, shirt: SH[2] },
      { x: 475, z: 45, y: ILHA1.y, h: 0, role: 'stroll', cx: 478, cz: 47, rx: 4.5, rz: 6, sp: 0.45, ph: 0.5, mode: 'walk', amt: 0.8, sty: 0, shirt: SH[3] },
      { x: 481, z: 49, y: ILHA1.y, h: 0, role: 'stroll', cx: 478, cz: 47, rx: 4.5, rz: 6, sp: 0.4, ph: 3.4, mode: 'walk', amt: 0.8, sty: 0, shirt: SH[4] },
      { x: 504, z: 34, y: ILHA1.y, h: -Math.PI / 2, role: 'cheer', mode: 'idle', ph: 1.2, amt: 0, sty: 0, shirt: SH[5] },
      { x: 474, z: 31, y: ILHA1.y, h: 0, role: 'cheer', mode: 'idle', ph: 2.3, amt: 0, sty: 0, shirt: SH[6] },
      // Ilha 2: rival do basquete (idx 7) + 2 no vôlei + 4 na praça
      { x: BASKET.cx + 1.5, z: BASKET.hoopZ + 3.2, y: ILHA2.y, h: 0, role: 'baskRival', mode: 'idle', ph: 0.4, amt: 0, sty: 0, shirt: SH[1] },
      { x: vbX - 1.2, z: vbZ - 4.4, y: ILHA2.y, h: 0, role: 'vb', mode: 'idle', ph: 0.7, amt: 0, sty: 0, shirt: SH[2] },
      { x: vbX + 1.2, z: vbZ + 4.4, y: ILHA2.y, h: Math.PI, role: 'vb', mode: 'idle', ph: 1.9, amt: 0, sty: 0, shirt: SH[3] },
      { x: 482, z: 500, y: ILHA2.y, h: 0, role: 'stroll', cx: 485, cz: 502, rx: 6, rz: 5, sp: 0.42, ph: 0.2, mode: 'walk', amt: 0.8, sty: 0, shirt: SH[4] },
      { x: 488, z: 504, y: ILHA2.y, h: 0, role: 'stroll', cx: 485, cz: 502, rx: 6, rz: 5, sp: 0.38, ph: 3.1, mode: 'walk', amt: 0.8, sty: 0, shirt: SH[5] },
      { x: 478, z: 478, y: ILHA2.y, h: Math.PI / 2, role: 'cheer', mode: 'idle', ph: 0.8, amt: 0, sty: 0, shirt: SH[7] },
      { x: 495, z: 528, y: ILHA2.y, h: -Math.PI / 2, role: 'cheer', mode: 'idle', ph: 2.1, amt: 0, sty: 0, shirt: SH[0] },
    ];
    const GG = partGeos(), bm = bodyMat(0.78), nP = this.ppl.length;
    const mkIM = (geo, cnt) => { const im = new THREE.InstancedMesh(geo, bm, cnt); im.frustumCulled = false; g.add(im); return im; };
    const PP = this.parts = { torso: mkIM(GG.torso, nP), head: mkIM(GG.head, nP), hair: mkIM(GG.hair, nP), legs: mkIM(GG.leg, nP * 2), arms: mkIM(GG.arm, nP * 2) };
    const col = new THREE.Color();
    this.ppl.forEach((p, j) => {
      PP.torso.setColorAt(j, col.set(p.shirt));
      PP.head.setColorAt(j, col.set(SK[j % SK.length]));
      PP.hair.setColorAt(j, col.set(j % 3 ? 0x26180f : 0x6a4e2a));
      for (const q of [0, 1]) {
        PP.legs.setColorAt(j * 2 + q, col.set(j % 2 ? 0x1d3557 : 0x3a3f46));
        PP.arms.setColorAt(j * 2 + q, col.set(SK[j % SK.length]));
      }
    });

    // ---- Bolas das quadras (tênis, basquete, + 2 decorativas)
    this.tBall = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshLambertMaterial({ color: 0xd8ff3a }));
    this.tBall.position.set(TENNIS.cx, TENNIS.y + 0.9, TENNIS.cz);
    g.add(this.tBall);
    this.bBall = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 8), new THREE.MeshLambertMaterial({ color: 0xff7518 }));
    this.bBall.position.set(BASKET.cx, BASKET.y + 0.8, BASKET.cz);
    g.add(this.bBall);
    this.decoBalls = [
      { m: new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshLambertMaterial({ color: 0xe6ff3d })), x: btX, z: btZ, y: ILHA1.y },
      { m: new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshLambertMaterial({ color: 0xfff3c4 })), x: vbX, z: vbZ, y: ILHA2.y },
    ];
    this.decoBalls.forEach(d => g.add(d.m));

    // ---- 4 Jet skis dirigíveis reais (Vehicle('jetski')) estacionados nas praias artificiais das 2 ilhas
    this._jetQ = [
      [461, 32, Math.PI, 0], [461, 62, 0, 1],
      [461, 488, 0, 2], [461, 516, Math.PI, 3],
    ];

    // ---- 2 Iates de luxo dirigíveis atracados nas ilhas artificiais
    const yConfigs = [
      { id: 0, name: T.isNeon ? 'Iate Neon I' : 'Iate Solara I', x: 522, z: 34, h: 0, dockX: 515.5, dockZ: 34, dockY: ILHA1.y, acc: T.yachtTrim },
      { id: 1, name: T.isNeon ? 'Iate Neon II' : 'Iate Solara II', x: 457, z: 536, h: Math.PI, dockX: 464.5, dockZ: 536, dockY: ILHA2.y, acc: 0xe63946 },
    ];
    for (const yc of yConfigs) {
      const ym = makeYachtMesh(yc.acc);
      ym.g.position.set(yc.x, WATER_Y, yc.z);
      ym.g.rotation.y = yc.h;
      g.add(ym.g);
      this.yachts.push({ ...yc, homeX: yc.x, homeZ: yc.z, homeH: yc.h, spd: 0, yawV: 0, roll: 0, mesh: ym.g, wake: ym.wake });
    }

    // ---- 1 Hidroavião dirigível flutuando sobre a água ao lado da Ilha 2
    const spm = makeSeaplaneMesh();
    const sp = this.seaplane = {
      name: T.isNeon ? 'Hidroavião Neon' : 'Hidroavião Solara',
      x: 454, y: WATER_Y + 0.12, z: 466, h: Math.PI,
      homeX: 454, homeZ: 466, homeH: Math.PI,
      dockX: 464.5, dockZ: 466, dockY: ILHA2.y,
      spd: 0, vy: 0, pitch: 0, roll: 0, airborne: false,
      mesh: spm.g, prop: spm.prop, wake: spm.wake,
    };
    sp.mesh.position.set(sp.x, sp.y, sp.z);
    sp.mesh.rotation.y = sp.h;
    g.add(sp.mesh);

    // ---- Mapa (HOOKS.map)
    HOOKS.map.push((gg, X, Z) => {
      gg.save();
      for (const I of [ILHA1, ILHA2]) {
        gg.fillStyle = T.isNeon ? '#b9a896' : '#ebd8a4';
        gg.fillRect(X(I.x0), Z(I.z0), X(I.x1) - X(I.x0), Z(I.z1) - Z(I.z0));
        gg.fillStyle = '#8a5a33';
        gg.fillRect(X(I.bx0), Z(I.bz - 2), X(I.x0) - X(I.bx0), Math.max(2, Z(I.bz + 2) - Z(I.bz - 2)));
      }
      gg.font = '13px sans-serif'; gg.textAlign = 'center'; gg.fillStyle = '#000';
      gg.fillText('🎾', X(TENNIS.cx), Z(TENNIS.cz) + 4);
      gg.fillText('🏀', X(BASKET.cx), Z(BASKET.cz) + 4);
      gg.fillText('✈️', X(sp.x), Z(sp.z) + 4);
      gg.restore();
    });
    try { G.ui && G.ui.refreshMap && G.ui.refreshMap(); } catch (e) { }

    this.meshes = g.children.length;
    this.ui();
  }

  ui() {
    const hud = document.getElementById('hud') || document.body;
    const mkBtn = (txt, st) => {
      const b = el('button', txt);
      b.type = 'button';
      Object.assign(b.style, {
        position: 'absolute', zIndex: 43, border: '0', borderRadius: '999px',
        font: '700 14px system-ui,sans-serif', color: '#fff',
        background: 'rgba(14,28,46,.92)', padding: '10px 16px',
        boxShadow: '0 2px 10px rgba(0,0,0,.38)', pointerEvents: 'auto', cursor: 'pointer',
      }, st);
      b.hidden = true;
      b.addEventListener('pointerdown', e => e.stopPropagation());
      hud.appendChild(b);
      return b;
    };

    // Botão contextual principal (aparece perto da quadra/iate/hidroavião — fora da cabeça do avatar)
    this.bPrompt = mkBtn('', {
      left: '50%', transform: 'translateX(-50%)',
      bottom: 'calc(env(safe-area-inset-bottom,0px) + 118px)',
      background: 'rgba(22,126,158,.95)', font: '700 15px system-ui,sans-serif', padding: '10px 18px',
    });
    this.bPrompt.id = 'ilhas509Prompt';
    this.bPrompt.addEventListener('click', () => this.act());

    // Botão de ação esportiva (Rebater no Tênis / Arremessar no Basquete)
    this.bAction = mkBtn('🎾 Rebater', {
      right: '14px', bottom: 'calc(env(safe-area-inset-bottom,0px) + 206px)',
      width: '84px', height: '84px', padding: '0', font: '800 13px system-ui,sans-serif',
      background: 'rgba(24,158,92,.94)',
    });
    this.bAction.id = 'ilhas509Action';
    this.bAction.addEventListener('click', () => this.sportAction());

    // Placar compacto no topo (t492-safe, encostado no topo longe da cabeça)
    const sc = this.scoreEl = el('div');
    sc.id = 'ilhas509Score';
    sc.hidden = true;
    Object.assign(sc.style, {
      position: 'absolute', zIndex: 43, left: '50%', transform: 'translateX(-50%)',
      bottom: 'calc(env(safe-area-inset-bottom,0px) + 64px)',
      background: 'rgba(10,18,30,.88)', color: '#fff',
      font: '700 13px system-ui,sans-serif', padding: '7px 14px',
      borderRadius: '999px', whiteSpace: 'nowrap', pointerEvents: 'none',
      boxShadow: '0 2px 10px rgba(0,0,0,.35)',
    });
    hud.appendChild(sc);

    // Barra inferior de controles (Sair + Subir/Descer no hidroavião + telemetria — t492-safe na borda inferior!)
    const bar = this.bar = el('div');
    bar.id = 'ilhas509Bar';
    bar.hidden = true;
    Object.assign(bar.style, {
      position: 'absolute', zIndex: 43, left: '50%', transform: 'translateX(-50%)',
      bottom: 'calc(env(safe-area-inset-bottom,0px) + 16px)',
      display: 'none', gap: '8px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center',
      padding: '6px 12px', borderRadius: '18px', background: 'rgba(10,18,30,.88)',
      boxShadow: '0 2px 12px rgba(0,0,0,.42)', pointerEvents: 'auto', maxWidth: '94vw',
    });
    bar.addEventListener('pointerdown', e => e.stopPropagation());
    hud.appendChild(bar);

    this.barInfo = el('span', '');
    Object.assign(this.barInfo.style, { color: '#e2f1ff', font: '700 13px system-ui,sans-serif', padding: '0 4px' });
    bar.appendChild(this.barInfo);

    const mkSubBtn = (txt, id, bg) => {
      const b = el('button', txt);
      b.type = 'button'; b.id = id;
      Object.assign(b.style, { border: '0', borderRadius: '999px', padding: '7px 13px', font: '700 13px system-ui,sans-serif', color: '#fff', background: bg, cursor: 'pointer' });
      bar.appendChild(b);
      return b;
    };
    this.bUp = mkSubBtn('▲ Subir', 'ilhas509Up', 'rgba(30,136,229,.92)');
    this.bDown = mkSubBtn('▼ Descer', 'ilhas509Down', 'rgba(100,116,139,.92)');
    this.bExit = mkSubBtn('✕ Sair', 'ilhas509Exit', 'rgba(220,68,75,.92)');

    this.bUp.addEventListener('pointerdown', () => { this.climbBtn = 1; });
    this.bUp.addEventListener('pointerup', () => { this.climbBtn = 0; });
    this.bUp.addEventListener('pointerleave', () => { this.climbBtn = 0; });
    this.bDown.addEventListener('pointerdown', () => { this.climbBtn = -1; });
    this.bDown.addEventListener('pointerup', () => { this.climbBtn = 0; });
    this.bDown.addEventListener('pointerleave', () => { this.climbBtn = 0; });
    this.bExit.addEventListener('click', () => this.leave());

    this._kd = (e) => {
      if (!this.mode || this.G.paused) return;
      const k = (e.key || '').toLowerCase();
      if (k === 'escape') { this.leave(); e.preventDefault(); }
      else if ((k === 'k' || k === ' ') && (this.mode === 'tennis' || this.mode === 'basket')) {
        this.sportAction(); e.preventDefault();
      }
    };
    addEventListener('keydown', this._kd, true);
  }

  nearestOffer() {
    const G = this.G, p = G.player;
    if (!p || p.vehicle || this.mode || G.onBus || G.onMetro) return null;
    const dT = Math.hypot(p.x - TENNIS.cx, p.z - TENNIS.cz);
    if (dT < 15) return { kind: 'tennis', label: '🎾 Jogar tênis' };
    const dB = Math.hypot(p.x - BASKET.cx, p.z - BASKET.cz);
    if (dB < 14) return { kind: 'basket', label: '🏀 Jogar basquete' };
    for (const y of this.yachts) {
      if (Math.hypot(p.x - y.x, p.z - y.z) < 14) return { kind: 'yacht', yacht: y, label: '🛥️ Pilotar ' + y.name };
    }
    if (this.seaplane && Math.hypot(p.x - this.seaplane.x, p.z - this.seaplane.z) < 15) {
      return { kind: 'seaplane', label: '✈️ Pilotar ' + this.seaplane.name };
    }
    return null;
  }

  act() {
    if (!this.built) return false;
    if (this.mode) return false;
    const off = this.nearestOffer();
    if (!off) return false;
    if (off.kind === 'tennis') return this.startTennis();
    if (off.kind === 'basket') return this.startBasket();
    if (off.kind === 'yacht') return this.boardYacht(off.yacht);
    if (off.kind === 'seaplane') return this.boardSeaplane();
    return false;
  }

  // ================= TÊNIS JOGÁVEL =================
  startTennis() {
    const G = this.G, p = G.player;
    if (!p || p.vehicle || this.mode) return false;
    this.mode = 'tennis';
    this.tennis = {
      pScore: 0, aiScore: 0, pGames: 0, aiGames: 0, hits: 0,
      bx: TENNIS.cx, by: TENNIS.y + 1.1, bz: TENNIS.cz - 5.5,
      vx: 0, vy: 2.2, vz: 0, turn: 'player', serving: true, rallyT: 0,
    };
    p.x = TENNIS.cx; p.z = TENNIS.cz - 7.5; p.y = TENNIS.y; p.h = 0;
    G.camYaw = 0;
    this.bPrompt.hidden = true;
    this.bAction.textContent = '🎾 Rebater';
    this.bAction.hidden = false;
    this.scoreEl.hidden = false;
    this.bUp.hidden = true; this.bDown.hidden = true;
    this.bExit.textContent = '✕ Sair do tênis';
    this.barInfo.textContent = 'W/A/S/D mover · K ou botão Rebater';
    this.bar.hidden = false; this.bar.style.display = 'flex';
    this.updateTennisScore();
    try { G.ui && G.ui.toast('🎾 Partida de tênis iniciada! Aperte K ou 🎾 Rebater para sacar e rebater.', 2600); } catch (e) { }
    return true;
  }

  updateTennisScore() {
    const m = this.tennis; if (!m) return;
    const pts = ['0', '15', '30', '40'];
    const pTxt = pts[Math.min(3, m.pScore)], aTxt = pts[Math.min(3, m.aiScore)];
    this.scoreEl.textContent = '🎾 Você ' + pTxt + ' (' + m.pGames + 'g)  ×  ' + T.tennisRival + ' ' + aTxt + ' (' + m.aiGames + 'g)';
  }

  tennisPoint(who) {
    const m = this.tennis; if (!m) return;
    if (who === 'player') {
      m.pScore++; this.tennisPts++; this.beep(660, 0.12, 0.08);
      if (m.pScore >= 4) { m.pGames++; m.pScore = 0; m.aiScore = 0; this.beep(880, 0.2, 0.09); }
    } else {
      m.aiScore++; this.beep(310, 0.14, 0.06);
      if (m.aiScore >= 4) { m.aiGames++; m.pScore = 0; m.aiScore = 0; }
    }
    m.serving = true; m.turn = 'player';
    m.bx = this.G.player.x; m.bz = this.G.player.z + 1.2; m.by = TENNIS.y + 1.1; m.vx = m.vy = m.vz = 0;
    this.updateTennisScore();
  }

  // ================= BASQUETE JOGÁVEL =================
  startBasket() {
    const G = this.G, p = G.player;
    if (!p || p.vehicle || this.mode) return false;
    this.mode = 'basket';
    this.basket = {
      pScore: 0, aiScore: 0, shots: 0, made: 0, time: 60,
      bx: BASKET.cx, by: BASKET.y + 0.9, bz: BASKET.cz + 3.2,
      vx: 0, vy: 0, vz: 0, inAir: false, shotVal: 2, hasBall: true, aiT: 3.5,
    };
    p.x = BASKET.cx; p.z = BASKET.cz + 3.5; p.y = BASKET.y; p.h = Math.PI;
    G.camYaw = Math.PI;
    this.bPrompt.hidden = true;
    this.bAction.textContent = '🏀 Arremessar';
    this.bAction.hidden = false;
    this.scoreEl.hidden = false;
    this.bUp.hidden = true; this.bDown.hidden = true;
    this.bExit.textContent = '✕ Sair do basquete';
    this.barInfo.textContent = 'W/A/S/D mover · K ou botão Arremessar';
    this.bar.hidden = false; this.bar.style.display = 'flex';
    this.updateBasketScore();
    try { G.ui && G.ui.toast('🏀 Basquete iniciado! Aproxime-se do aro e aperte K ou 🏀 Arremessar.', 2600); } catch (e) { }
    return true;
  }

  updateBasketScore() {
    const m = this.basket; if (!m) return;
    const s = Math.max(0, Math.ceil(m.time));
    this.scoreEl.textContent = '🏀 Você ' + m.pScore + '  ×  ' + T.basketRival + ' ' + m.aiScore + '  ·  ' + s + 's';
  }

  sportAction() {
    const p = this.G.player;
    if (this.mode === 'tennis' && this.tennis) {
      const m = this.tennis;
      const d = Math.hypot(p.x - m.bx, p.z - m.bz);
      if (m.serving || d < 4.6) {
        m.serving = false;
        m.hits++;
        const aimX = TENNIS.cx + (Math.random() - 0.5) * (TENNIS.hw * 1.55);
        const aimZ = TENNIS.cz + 5.5 + Math.random() * 4.2;
        const flight = 0.85;
        m.bx = p.x; m.bz = p.z + 0.9; m.by = TENNIS.y + 1.15;
        m.vx = (aimX - m.bx) / flight;
        m.vz = (aimZ - m.bz) / flight;
        m.vy = 4.6;
        m.turn = 'ai';
        this.beep(560, 0.07, 0.08);
      }
    } else if (this.mode === 'basket' && this.basket) {
      const m = this.basket;
      if (!m.hasBall || m.inAir) return;
      m.hasBall = false; m.inAir = true; m.shots++;
      const dist = Math.hypot(p.x - BASKET.cx, p.z - BASKET.hoopZ);
      m.shotVal = dist > 6.8 ? 3 : 2;
      const flight = clamp(0.62 + dist * 0.04, 0.65, 1.15);
      // Mira com leve precisão natural (muito divertido de acertar!)
      const spread = clamp((dist - 5.5) * 0.05, 0, 0.35);
      const tx = BASKET.cx + (Math.random() - 0.5) * spread;
      const tz = BASKET.hoopZ + (Math.random() - 0.5) * spread;
      const ty = BASKET.y + 3.05;
      m.bx = p.x; m.bz = p.z - 0.5; m.by = BASKET.y + 1.85;
      m.vx = (tx - m.bx) / flight;
      m.vz = (tz - m.bz) / flight;
      m.vy = (ty - m.by + 0.5 * 11.5 * flight * flight) / flight;
      this.beep(420, 0.07, 0.07);
    }
  }

  // ================= IATE DIRIGÍVEL =================
  boardYacht(y) {
    const G = this.G, p = G.player;
    if (!p || p.vehicle || this.mode || !y) return false;
    this.mode = 'yacht';
    this.activeYacht = y;
    G.onIlhaCraft = true;
    G.camYaw = y.h;
    this.bPrompt.hidden = true;
    this.bAction.hidden = true;
    this.scoreEl.hidden = true;
    this.bUp.hidden = true; this.bDown.hidden = true;
    this.bExit.textContent = '✕ Sair do iate';
    this.barInfo.textContent = '🛥️ ' + y.name + ' · 0 km/h';
    this.bar.hidden = false; this.bar.style.display = 'flex';
    this.beep(360, 0.12, 0.06);
    try { G.ui && G.ui.toast('🛥️ Pilotando ' + y.name + '! Use W/A/S/D para navegar na água.', 2600); } catch (e) { }
    return true;
  }

  // ================= HIDROAVIÃO DIRIGÍVEL =================
  boardSeaplane() {
    const G = this.G, p = G.player, sp = this.seaplane;
    if (!p || p.vehicle || this.mode || !sp) return false;
    this.mode = 'seaplane';
    G.onIlhaCraft = true;
    G.camYaw = sp.h;
    this.climbBtn = 0;
    this.bPrompt.hidden = true;
    this.bAction.hidden = true;
    this.scoreEl.hidden = true;
    this.bUp.hidden = false; this.bDown.hidden = false;
    this.bExit.textContent = '✕ Sair do hidroavião';
    this.barInfo.textContent = '✈️ ' + sp.name + ' · 0 km/h · ALT 0 m';
    this.bar.hidden = false; this.bar.style.display = 'flex';
    this.beep(480, 0.14, 0.07);
    try { G.ui && G.ui.toast('✈️ Pilotando ' + sp.name + '! Acelere com W e suba com Espaço ou ▲ Subir.', 2800); } catch (e) { }
    return true;
  }

  leave() {
    const G = this.G, p = G.player, prev = this.mode;
    if (!prev) return;
    this.mode = null;
    G.onIlhaCraft = false;
    this.climbBtn = 0;
    this.bAction.hidden = true;
    this.scoreEl.hidden = true;
    this.bar.hidden = true; this.bar.style.display = 'none';
    if (prev === 'tennis') {
      this.tennis = null;
      p.x = TENNIS.cx - TENNIS.hw - 2.2; p.z = TENNIS.cz; p.y = ILHA1.y;
    } else if (prev === 'basket') {
      this.basket = null;
      p.x = BASKET.cx - BASKET.hw - 2.2; p.z = BASKET.cz; p.y = ILHA2.y;
    } else if (prev === 'yacht' && this.activeYacht) {
      const y = this.activeYacht;
      y.spd = 0; y.yawV = 0; y.roll = 0;
      y.wake.material.opacity = 0;
      p.x = y.dockX; p.z = y.dockZ; p.y = y.dockY;
      this.activeYacht = null;
    } else if (prev === 'seaplane' && this.seaplane) {
      const sp = this.seaplane;
      sp.spd = 0; sp.vy = 0; sp.pitch = 0; sp.roll = 0; sp.airborne = false;
      // Se saiu no ar ou longe, pousa o hidroavião de volta no ponto da ilha para fácil reembarque
      if (sp.y > WATER_Y + 2.0 || !boatable(sp.x, sp.z)) {
        sp.x = sp.homeX; sp.z = sp.homeZ; sp.h = sp.homeH;
      }
      sp.y = WATER_Y + 0.12;
      sp.mesh.position.set(sp.x, sp.y, sp.z);
      sp.mesh.rotation.set(0, sp.h, 0, 'YXZ');
      sp.wake.material.opacity = 0;
      p.x = sp.dockX; p.z = sp.dockZ; p.y = sp.dockY;
    }
    try { G.hero && G.hero.g && (G.hero.g.visible = true); } catch (e) { }
    try { G.snapCam && G.snapCam(); } catch (e) { }
  }

  drive(dt, mx, my, input) {
    if (!this.mode) return false;
    const G = this.G, p = G.player, keys = G.keys;
    if (this.mode === 'tennis' && this.tennis) {
      const spd = 7.2;
      p.x = clamp(p.x + mx * spd * dt, TENNIS.cx - TENNIS.hw + 0.4, TENNIS.cx + TENNIS.hw - 0.4);
      p.z = clamp(p.z + my * spd * dt, TENNIS.cz - TENNIS.hl + 0.4, TENNIS.cz - 1.2);
      p.y = TENNIS.y; p.h = 0;
      try { G.hero && G.hero.pose && G.hero.pose(Math.hypot(mx, my) > 0.1 ? 'walk' : 'idle', Math.hypot(mx, my) * 6, dt); } catch (e) { }
      return true;
    }
    if (this.mode === 'basket' && this.basket) {
      const spd = 6.8;
      p.x = clamp(p.x - mx * spd * dt, BASKET.cx - BASKET.hw + 0.5, BASKET.cx + BASKET.hw - 0.5);
      p.z = clamp(p.z - my * spd * dt, BASKET.hoopZ + 1.4, BASKET.cz + BASKET.hl - 1.0);
      p.y = BASKET.y; p.h = Math.atan2(BASKET.cx - p.x, BASKET.hoopZ - p.z);
      try { G.hero && G.hero.pose && G.hero.pose(Math.hypot(mx, my) > 0.1 ? 'walk' : 'idle', Math.hypot(mx, my) * 6, dt); } catch (e) { }
      return true;
    }
    if (this.mode === 'yacht' && this.activeYacht) {
      const y = this.activeYacht;
      const targetSpd = my > 0.05 ? my * 22 : my < -0.05 ? my * 7 : 0;
      y.spd += (targetSpd - y.spd) * Math.min(1, dt * (Math.abs(my) > 0.05 ? 2.6 : 1.8));
      const turnRate = (0.55 + Math.min(1, Math.abs(y.spd) / 10) * 0.75) * (y.spd < -0.5 ? -1 : 1);
      y.h -= mx * turnRate * dt;
      y.roll += (-mx * clamp(Math.abs(y.spd) / 18, 0, 1) * 0.12 - y.roll) * Math.min(1, dt * 5);
      const nx = y.x + Math.sin(y.h) * y.spd * dt;
      const nz = y.z + Math.cos(y.h) * y.spd * dt;
      if (boatable(nx, nz) && nx > BOUNDS.x0 + 20 && nx < BOUNDS.x1 - 10 && nz > BOUNDS.z0 + 20 && nz < BOUNDS.z1 - 20) {
        y.x = nx; y.z = nz;
      } else {
        y.spd *= -0.25;
      }
      const bob = Math.sin(this.t * 2.2 + y.id) * 0.10;
      y.mesh.position.set(y.x, WATER_Y + bob, y.z);
      y.mesh.rotation.set(clamp(-y.spd * 0.004, -0.09, 0.04), y.h, y.roll, 'YXZ');
      y.wake.material.opacity = clamp(Math.abs(y.spd) / 16, 0, 0.62);
      p.x = y.x; p.z = y.z; p.y = WATER_Y + 2.75 + bob; p.h = y.h;
      try { G.hero && G.hero.pose && G.hero.pose('drive', 0, dt); } catch (e) { }
      this.barInfo.textContent = '🛥️ ' + y.name + ' · ' + Math.round(Math.abs(y.spd) * 3.6) + ' km/h';
      return true;
    }
    if (this.mode === 'seaplane' && this.seaplane) {
      const sp = this.seaplane;
      const K = keys || (typeof window !== 'undefined' && window.MBD && window.MBD.keys);
      const ds = G && G.dualStick534 && G.dualStick534.active ? G.dualStick534 : null;
      const thr = clamp((my || 0) + (ds ? ds.ly : 0), -1, 1);
      const steer = clamp((mx || 0) + (ds ? ds.rx + ds.lx * 0.42 : 0), -1, 1);
      const up = (K && (K.has('Space') || K.has('KeyR'))) || (input && input.hb) || this.climbBtn > 0;
      const down = (K && (K.has('ShiftLeft') || K.has('ShiftRight') || K.has('KeyF'))) || (input && input.nitro) || this.climbBtn < 0;
      const pitchIn = clamp((up ? 1 : 0) - (down ? 1 : 0) + (ds ? ds.ry : 0), -1, 1);
      const minAirSpd = sp.airborne ? 18 : 0;
      const tgt = thr > 0.05 ? Math.max(minAirSpd, thr * 46) : thr < -0.05 ? (sp.airborne ? 16 : thr * 5) : (sp.airborne ? 24 : 0);
      sp.spd += (tgt - sp.spd) * Math.min(1, dt * (thr > 0.05 ? 2.2 : 1.5));
      sp.h -= steer * (sp.airborne ? 1.15 : 0.95) * dt;
      sp.roll += (steer * (sp.airborne ? 0.42 : 0.08) - sp.roll) * Math.min(1, dt * 5);

      let climb = 0;
      if (pitchIn > 0.08 && sp.spd > 12) climb = 14 * pitchIn;
      else if (pitchIn < -0.08) climb = 13 * pitchIn;
      else if (!sp.airborne && sp.spd > 28 && thr > 0.5) climb = 6; // decolagem suave automática em alta velocidade na água
      sp.vy += (climb - sp.vy) * Math.min(1, dt * 4.5);

      const nx = clamp(sp.x + Math.sin(sp.h) * sp.spd * dt, BOUNDS.x0 + 30, BOUNDS.x1 - 30);
      const nz = clamp(sp.z + Math.cos(sp.h) * sp.spd * dt, BOUNDS.z0 + 30, BOUNDS.z1 - 30);
      let ny = clamp(sp.y + sp.vy * dt, WATER_Y + 0.12, 145);

      if (ny <= WATER_Y + 0.55) {
        if (boatable(nx, nz)) {
          sp.x = nx; sp.z = nz; ny = WATER_Y + 0.12; sp.airborne = false; sp.vy = Math.max(0, sp.vy);
        } else if (sp.airborne) {
          // Sobre terra/ilha: mantém altura segura acima do chão
          const gy = Math.max(0.7, groundY(nx, nz));
          ny = Math.max(ny, gy + 5.0);
          sp.x = nx; sp.z = nz;
        } else {
          sp.spd *= -0.2;
        }
      } else {
        sp.x = nx; sp.z = nz; sp.airborne = true;
      }
      sp.y = ny;
      sp.pitch += (clamp(-sp.vy * 0.025, -0.32, 0.34) - sp.pitch) * Math.min(1, dt * 6);
      const bob = sp.airborne ? 0 : Math.sin(this.t * 2.6) * 0.07;
      sp.mesh.position.set(sp.x, sp.y + bob, sp.z);
      sp.mesh.rotation.set(sp.pitch, sp.h, sp.roll, 'YXZ');
      sp.prop.rotation.z += dt * (8 + Math.abs(sp.spd) * 1.4);
      sp.wake.material.opacity = sp.airborne ? 0 : clamp(Math.abs(sp.spd) / 18, 0, 0.65);
      p.x = sp.x; p.z = sp.z; p.y = sp.y + 1.1; p.h = sp.h;
      try { G.hero && G.hero.pose && G.hero.pose('drive', 0, dt); } catch (e) { }
      const alt = Math.max(0, Math.round(sp.y - WATER_Y));
      this.barInfo.textContent = '✈️ ' + sp.name + ' · ' + Math.round(Math.abs(sp.spd) * 3.6) + ' km/h · ALT ' + alt + ' m';
      return true;
    }
    return false;
  }

  cam(camera, dt) {
    if (!this.mode) return false;
    const p = this.G.player;
    const k = Math.min(1, dt * 6.5);
    if (this.mode === 'tennis') {
      this._v1.set(TENNIS.cx + (p.x - TENNIS.cx) * 0.45, TENNIS.y + 6.8, TENNIS.cz - TENNIS.hl - 5.2);
      this._v2.set(TENNIS.cx, TENNIS.y + 1.2, TENNIS.cz + 2.5);
      camera.position.lerp(this._v1, k);
      camera.lookAt(this._v2);
      return true;
    }
    if (this.mode === 'basket') {
      this._v1.set(BASKET.cx + (p.x - BASKET.cx) * 0.5, BASKET.y + 6.2, BASKET.cz + BASKET.hl + 3.0);
      this._v2.set(BASKET.cx, BASKET.y + 2.2, BASKET.hoopZ);
      camera.position.lerp(this._v1, k);
      camera.lookAt(this._v2);
      return true;
    }
    if (this.mode === 'yacht' && this.activeYacht) {
      const y = this.activeYacht;
      this._v1.set(y.x - Math.sin(y.h) * 19, WATER_Y + 7.5, y.z - Math.cos(y.h) * 19);
      this._v2.set(y.x + Math.sin(y.h) * 8, WATER_Y + 2.2, y.z + Math.cos(y.h) * 8);
      camera.position.lerp(this._v1, k);
      camera.lookAt(this._v2);
      return true;
    }
    if (this.mode === 'seaplane' && this.seaplane) {
      const sp = this.seaplane;
      this._v1.set(sp.x - Math.sin(sp.h) * 17, sp.y + 5.6, sp.z - Math.cos(sp.h) * 17);
      this._v2.set(sp.x + Math.sin(sp.h) * 10, sp.y + 1.8, sp.z + Math.cos(sp.h) * 10);
      camera.position.lerp(this._v1, k);
      camera.lookAt(this._v2);
      return true;
    }
    return false;
  }

  update(dt, t) {
    const G = this.G;
    if (!G.started) return;
    if (!this.built) {
      if (G._tryBuild && !G._tryBuild()) return;
      this.build();
      return;
    }
    if (this._jetQ && this._jetQ.length && (!G._tryBuild || G._tryBuild())) {
      const [jx, jz, jh, idx] = this._jetQ.shift();
      try {
        const v = new Vehicle('jetski', G.scene, G.Q, T.jets[idx % T.jets.length]);
        v.place(jx, jz, jh); v.parked = true; v.ilhaJet = idx;
        G.vehicles.push(v); this.jets.push(v);
      } catch (e) { }
    }
    this.t += dt;

    // Prompt contextual quando fora de um modo
    if (!this.mode) {
      const off = this.nearestOffer();
      if (off) {
        this.bPrompt.textContent = off.label;
        this.bPrompt.hidden = false;
      } else {
        this.bPrompt.hidden = true;
      }
    }

    // Atualiza física da partida de Tênis
    if (this.mode === 'tennis' && this.tennis) {
      const m = this.tennis, rival = this.ppl[0];
      if (m.serving) {
        m.bx = G.player.x; m.bz = G.player.z + 1.1; m.by = TENNIS.y + 1.05 + Math.sin(this.t * 6) * 0.12;
      } else {
        m.bx += m.vx * dt; m.bz += m.vz * dt; m.by += m.vy * dt; m.vy -= 10.5 * dt;
        if (m.by < TENNIS.y + 0.18) { m.by = TENNIS.y + 0.18; m.vy = Math.abs(m.vy) * 0.62; this.beep(320, 0.04, 0.04); }
        // Rival IA persegue e devolve a bola
        rival.x += clamp(m.bx - rival.x, -4.8 * dt, 4.8 * dt);
        rival.x = clamp(rival.x, TENNIS.cx - TENNIS.hw + 0.6, TENNIS.cx + TENNIS.hw - 0.6);
        if (m.turn === 'ai' && m.bz > TENNIS.cz + 5.2 && Math.abs(m.bx - rival.x) < 2.2) {
          // 22% chance de erro do rival para o jogador pontuar naturalmente em rallies!
          if (Math.random() < 0.22) {
            this.tennisPoint('player');
          } else {
            const aimX = TENNIS.cx + (Math.random() - 0.5) * (TENNIS.hw * 1.4);
            const aimZ = TENNIS.cz - 6.2 - Math.random() * 2.5;
            const fl = 0.95;
            m.vx = (aimX - m.bx) / fl; m.vz = (aimZ - m.bz) / fl; m.vy = 4.9;
            m.turn = 'player';
            this.beep(480, 0.06, 0.06);
          }
        }
        if (m.bz > TENNIS.cz + TENNIS.hl + 1.5) this.tennisPoint('player');
        else if (m.bz < TENNIS.cz - TENNIS.hl - 1.5) this.tennisPoint('ai');
      }
      this.tBall.position.set(m.bx, m.by, m.bz);
    } else {
      // Bola de tênis em repouso visível na quadra
      this.tBall.position.set(TENNIS.cx, TENNIS.y + 0.22, TENNIS.cz - 2.0);
    }

    // Atualiza física da partida de Basquete
    if (this.mode === 'basket' && this.basket) {
      const m = this.basket, rival = this.ppl[7];
      m.time -= dt;
      if (m.time <= 0) {
        try { G.ui && G.ui.toast('🏀 Fim de jogo! Placar: Você ' + m.pScore + ' × ' + m.aiScore + ' ' + T.basketRival, 3000); } catch (e) { }
        this.leave();
      } else {
        this.updateBasketScore();
        // Rival se move tentando marcar
        rival.x = BASKET.cx + Math.sin(this.t * 1.4) * 3.2;
        rival.z = BASKET.hoopZ + 3.4 + Math.cos(this.t * 1.1) * 1.4;
        m.aiT -= dt;
        if (m.aiT <= 0) { m.aiT = 6.5; if (Math.random() < 0.45) { m.aiScore += 2; this.beep(290, 0.09, 0.05); } }
        if (m.hasBall) {
          m.bx = G.player.x + 0.35; m.bz = G.player.z - 0.35;
          m.by = BASKET.y + 0.55 + Math.abs(Math.sin(this.t * 7)) * 0.45;
        } else if (m.inAir) {
          m.bx += m.vx * dt; m.bz += m.vz * dt; m.by += m.vy * dt; m.vy -= 11.5 * dt;
          const dHoop = Math.hypot(m.bx - BASKET.cx, m.bz - BASKET.hoopZ);
          if (dHoop < 0.78 && Math.abs(m.by - (BASKET.y + 3.05)) < 0.55 && m.vy < 0) {
            m.pScore += m.shotVal; m.made++; this.basketPts += m.shotVal;
            m.inAir = false; m.hasBall = true;
            this.beep(740, 0.14, 0.09);
            this.updateBasketScore();
          } else if (m.by < BASKET.y + 0.22) {
            m.inAir = false; m.hasBall = true;
            this.beep(260, 0.06, 0.05);
          }
        }
        this.bBall.position.set(m.bx, m.by, m.bz);
      }
    } else {
      this.bBall.position.set(BASKET.cx, BASKET.y + 0.22, BASKET.cz);
    }

    // Flutuação suave dos iates e hidroavião quando atracados
    for (const y of this.yachts) {
      if (this.mode === 'yacht' && this.activeYacht === y) continue;
      y.mesh.position.y = WATER_Y + Math.sin(this.t * 1.4 + y.id * 2) * 0.09;
      y.mesh.rotation.z = Math.sin(this.t * 1.0 + y.id) * 0.025;
    }
    if (this.seaplane && this.mode !== 'seaplane') {
      this.seaplane.mesh.position.y = WATER_Y + 0.12 + Math.sin(this.t * 1.8) * 0.08;
      this.seaplane.mesh.rotation.z = Math.sin(this.t * 1.2) * 0.02;
      this.seaplane.prop.rotation.z += dt * 3.5;
    }

    // Bolinhas decorativas nas quadras extras (beach tennis e vôlei)
    this.decoBalls.forEach((d, idx) => {
      const ph = (this.t * (idx ? 1.15 : 1.45) + idx) % 2;
      const u = ph < 1 ? ph : 2 - ph;
      d.m.position.set(d.x + Math.sin(this.t + idx) * 1.2, d.y + 1.1 + Math.sin(u * Math.PI) * 2.1, d.z - 4.0 + u * 8.0);
    });

    // Atualiza NPCs instanciados (zero alocações por frame!)
    const PP = this.parts, V = this._v3, Q = this._q, B = this._m1, M = this._m2, up = this._up, S = this._sc;
    this.ppl.forEach((p, i) => {
      if (p.role === 'stroll') {
        const a = this.t * p.sp + p.ph;
        const nx = p.cx + Math.cos(a) * p.rx, nz = p.cz + Math.sin(a) * p.rz;
        p.h = Math.atan2(nx - p.x, nz - p.z);
        p.x = nx; p.z = nz;
      } else if (p.role === 'bt' || p.role === 'vb') {
        p.x += Math.sin(this.t * 2 + p.ph) * 0.015;
      }
      const ps = poseFor(p.mode, p.ph + this.t * (p.amt ? 2.4 : 1), p.amt, 0, p.sty);
      Q.setFromAxisAngle(up, p.h);
      V.set(p.x, p.y + 0.04 + ps.yOff, p.z);
      B.compose(V, Q, S);
      PP.torso.setMatrixAt(i, B); PP.head.setMatrixAt(i, B); PP.hair.setMatrixAt(i, B);
      for (const [k, sx, ang] of [[0, -0.1, ps.legL], [1, 0.1, ps.legR]]) {
        M.makeRotationX(ang).setPosition(sx, 0.93, 0);
        PP.legs.setMatrixAt(i * 2 + k, M.premultiply(B));
      }
      for (const [k, sx, ang] of [[0, -0.27, ps.armL], [1, 0.27, ps.armR]]) {
        M.makeRotationX(ang).setPosition(sx, 1.49, 0);
        PP.arms.setMatrixAt(i * 2 + k, M.premultiply(B));
      }
    });
    for (const k in PP) PP[k].instanceMatrix.needsUpdate = true;
  }

  info() {
    return {
      built: this.built,
      mode: this.mode,
      malhas: this.meshes,
      pessoas: this.ppl ? this.ppl.length : 0,
      jets: this.jets.length,
      yachts: this.yachts.map(y => ({ name: y.name, x: +y.x.toFixed(1), z: +y.z.toFixed(1), spd: +y.spd.toFixed(1) })),
      seaplane: this.seaplane ? {
        name: this.seaplane.name, x: +this.seaplane.x.toFixed(1), y: +this.seaplane.y.toFixed(1), z: +this.seaplane.z.toFixed(1),
        spd: +this.seaplane.spd.toFixed(1), airborne: this.seaplane.airborne,
      } : null,
      tennis: this.tennis ? { pScore: this.tennis.pScore, aiScore: this.tennis.aiScore, pGames: this.tennis.pGames, hits: this.tennis.hits } : null,
      basket: this.basket ? { pScore: this.basket.pScore, aiScore: this.basket.aiScore, shots: this.basket.shots, made: this.basket.made } : null,
      tennisPts: this.tennisPts,
      basketPts: this.basketPts,
    };
  }
}
