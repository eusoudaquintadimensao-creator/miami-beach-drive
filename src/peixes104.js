// ACDM-104 (pedido t617u): "No fundo do mar coloquemos várias espécies de peixes, de diversas cores e tipos, e tubarões."
// Complementa o src/agua94.js (mar/rio, mergulho e as primeiras 13 espécies) com mais 9 espécies de recife/oceano e
// 3 tubarões, todos instanciados: 1 malha por espécie (12 desenhos no total), 1 único material/programa compartilhado,
// cores por vértice e nado da cauda (ou bater de asas das arraias) feito no vertex shader.
// Tubarões são calmos: nunca atacam, nunca encostam e desviam do jogador (jogo para todas as idades).
// Só fica ativo com o jogador no mar (nadando/mergulhando, de barco ou jet ski) ou com a câmera debaixo d'água.
// Carregado DEPOIS do JOGAR pelo hub src/t483.js (0 KB no download inicial). Malhas/materiais criados UMA vez no
// construtor (nunca criados/descartados durante o compileAsync do motor92). Sem innerHTML, sem eval, sem rede. 100% original.
import * as THREE from 'three';
import { WATER_Y, baseGroundY } from './world.js';
import { waveH } from './env.js';
import { waterBodyAt } from './agua94.js';

const NEON = /neon/i.test(document.title || '');
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, k) => a + (b - a) * k;
const angD = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const mixHex = (a, b, k) => { k = clamp(k, 0, 1); const ar = a >> 16 & 255, ag = a >> 8 & 255, ab = a & 255, br = b >> 16 & 255, bg = b >> 8 & 255, bb = b & 255; return (Math.round(ar + (br - ar) * k) << 16) | (Math.round(ag + (bg - ag) * k) << 8) | Math.round(ab + (bb - ab) * k); };
const frac = (v) => v - Math.floor(v);
const hash3 = (x, y, z) => frac(Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453);

// ------------------------------------------------------------------ construção de geometria com cor por vértice
const _col = new THREE.Color();
class Bld {
  constructor() { this.p = []; this.c = []; this.i = []; }
  add(g, col) {
    const pa = g.attributes.position, b = this.p.length / 3;
    for (let k = 0; k < pa.count; k++) {
      const x = pa.getX(k), y = pa.getY(k), z = pa.getZ(k); this.p.push(x, y, z);
      _col.setHex(typeof col === 'function' ? col(x, y, z) : col); this.c.push(_col.r, _col.g, _col.b);
    }
    if (g.index) { const ia = g.index.array; for (let k = 0; k < ia.length; k++) this.i.push(b + ia[k]); } else for (let k = 0; k < pa.count; k++) this.i.push(b + k);
    g.dispose(); return this;
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  }
}
// perfil fusiforme: t=0 cauda .. t=1 focinho; a/b controlam onde fica a parte mais alta e o quanto o focinho é rombudo
function prof(a, b, tail = 0.035, n = 12) {
  const raw = []; let mx = 0;
  for (let i = 0; i <= n; i++) { const t = i / n; const r = Math.pow(t + 0.0001, a) * Math.pow(1 - t, b); raw.push([r, t]); mx = Math.max(mx, r); }
  return raw.map(([r, t]) => [Math.max(0.001, (r / mx) * 0.5 * (1 - tail) + (1 - t) * tail * (t < 0.999 ? 1 : 0)), t - 0.5]);
}
// corpo: comprimento 1 em Z (focinho em +Z), w = largura total, h = altura total
function body(pr, w, h, seg = 14) {
  const g = new THREE.LatheGeometry(pr.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y)), seg);
  g.rotateX(Math.PI / 2); g.scale(w, h, 1); return g;
}
// nadadeira plana: pts 2D [u,v] mapeados para 3D por map(u,v)
function plane(pts, map) {
  const v2 = pts.map(([u, v]) => new THREE.Vector2(u, v));
  if (THREE.ShapeUtils.isClockWise(v2)) v2.reverse();
  const faces = THREE.ShapeUtils.triangulateShape(v2, []);
  const pos = [];
  for (const f of faces) for (const k of f) { const q = map(v2[k].x, v2[k].y); pos.push(q[0], q[1], q[2]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g;
}
const finYZ = (pts, x = 0) => plane(pts, (z, y) => [x, y, z]); // vertical (dorsal, anal, cauda): pts [z,y]
const finXZ = (pts, y = 0, droop = 0) => plane(pts, (x, z) => [x, y - Math.abs(x) * droop, z]); // horizontal (peitorais): pts [x,z]
const mirX = (pts) => pts.map(([x, z]) => [-x, z]);
function eyes(B, x, y, z, r = 0.025, ring = 0xffffff) {
  for (const s of [-1, 1]) {
    const w = new THREE.SphereGeometry(r * 1.35, 8, 6); w.translate(s * x, y, z); B.add(w, ring);
    const e = new THREE.SphereGeometry(r, 8, 6); e.translate(s * (x + r * 0.55), y, z + r * 0.1); B.add(e, 0x0b0d12);
  }
}

// ------------------------------------------------------------------ espécies (todas originais, procedurais)
// sw: [frequência do nado, amplitude (unidade do modelo), modo 0=cauda 1=asas]
const SP = [
  { id: 'cirurgiao-amarelo', name: 'Cirurgião-amarelo', size: 0.32, sw: [11, 0.07, 0], g: 2, per: 7, perLow: 5, dk: 0.42, spd: 0.9, spread: 1.4, ring: [4, 22], minD: 1.1,
    build(B) {
      const Y = 0xffd319;
      B.add(body(prof(1.0, 0.55), 0.15, 0.62), (x, y, z) => z < -0.36 && Math.abs(y) < 0.03 ? 0xffffff : z > 0.38 ? 0xffe36a : Y);
      B.add(finYZ([[0.28, 0.2], [0.05, 0.4], [-0.3, 0.3], [-0.38, 0.07], [0.1, 0.18]]), 0xffc800);
      B.add(finYZ([[0.12, -0.18], [-0.05, -0.36], [-0.3, -0.28], [-0.38, -0.07], [0.05, -0.18]]), 0xffc800);
      B.add(finYZ([[-0.45, 0.02], [-0.66, 0.2], [-0.6, 0], [-0.66, -0.2], [-0.45, -0.02]]), 0xffcf10);
      B.add(finXZ([[0.0, 0.18], [0.14, 0.05], [0.1, 0.02], [0.0, 0.1]], -0.04, 0.3), 0xffe066); B.add(finXZ(mirX([[0.0, 0.18], [0.14, 0.05], [0.1, 0.02], [0.0, 0.1]]), -0.04, 0.3), 0xffe066);
      eyes(B, 0.05, 0.07, 0.32, 0.026);
    } },
  { id: 'anjo-rainha', name: 'Peixe-anjo-rainha', size: 0.42, sw: [8, 0.06, 0], g: 2, per: 2, perLow: 2, dk: 0.35, spd: 0.5, spread: 1.6, ring: [4, 20], minD: 1.3,
    build(B) {
      const blu = 0x2c74d8, yel = 0xf6c51b;
      B.add(body(prof(1.0, 0.5), 0.13, 0.7), (x, y, z) => { if (z > 0.3 && y > 0.12) return 0x1a3fae; const k = clamp((0.35 - z) * 1.4 + (y < -0.1 ? 0.2 : 0), 0, 1); return hash3(Math.round(z * 30), Math.round(y * 30), 1) > 0.8 ? 0x8fd2ff : mixHex(blu, yel, k * 0.75); });
      B.add(finYZ([[0.2, 0.25], [0.0, 0.42], [-0.42, 0.5], [-0.62, 0.62], [-0.38, 0.14], [0.1, 0.24]]), (x, y, z) => y > 0.45 ? 0x2a5fd0 : yel);
      B.add(finYZ([[0.1, -0.22], [-0.1, -0.4], [-0.62, -0.62], [-0.38, -0.12], [0.05, -0.2]]), (x, y, z) => y < -0.45 ? 0x2a5fd0 : yel);
      B.add(finYZ([[-0.44, 0.03], [-0.62, 0.17], [-0.64, -0.17], [-0.44, -0.03]]), yel);
      B.add(finXZ([[0, 0.12], [0.13, 0.0], [0.08, -0.03], [0, 0.04]], -0.03, 0.4), yel); B.add(finXZ(mirX([[0, 0.12], [0.13, 0.0], [0.08, -0.03], [0, 0.04]]), -0.03, 0.4), yel);
      eyes(B, 0.045, 0.06, 0.3, 0.026, 0x1a3fae);
    } },
  { id: 'papagaio', name: 'Peixe-papagaio', size: 0.62, sw: [8, 0.06, 0], g: 2, per: 3, perLow: 2, dk: 0.25, spd: 0.7, spread: 2.0, ring: [5, 24], minD: 1.4,
    build(B) {
      B.add(body(prof(0.9, 0.42), 0.2, 0.3), (x, y, z) => { if (z > 0.44) return 0xf1e7d8; const sc = frac(z * 16 + (y > 0 ? 0.5 : 0)) < 0.18 || frac(y * 22) < 0.12; if (z > 0.3 && Math.abs(y) < 0.05) return 0xff86b4; return sc ? 0xff7fb0 : mixHex(0x18c6a6, 0x2b9be0, clamp(y * 3 + 0.5, 0, 1)); });
      B.add(finYZ([[0.32, 0.13], [0.1, 0.19], [-0.32, 0.17], [-0.38, 0.08], [0.32, 0.1]]), (x, y, z) => y > 0.16 ? 0xff7fb0 : 0x2bb7c8);
      B.add(finYZ([[0.0, -0.12], [-0.3, -0.17], [-0.36, -0.07], [0.0, -0.1]]), 0x2bb7c8);
      B.add(finYZ([[-0.45, 0.03], [-0.66, 0.2], [-0.6, 0.0], [-0.66, -0.2], [-0.45, -0.03]]), (x, y, z) => Math.abs(y) > 0.15 ? 0xff7fb0 : 0x22c3a8);
      B.add(finXZ([[0, 0.16], [0.18, 0.02], [0.14, -0.02], [0, 0.07]], -0.02, 0.15), 0xff9cc2); B.add(finXZ(mirX([[0, 0.16], [0.18, 0.02], [0.14, -0.02], [0, 0.07]]), -0.02, 0.15), 0xff9cc2);
      eyes(B, 0.07, 0.05, 0.36, 0.022, 0xffd34a);
    } },
  { id: 'borboleta', name: 'Peixe-borboleta', size: 0.22, sw: [12, 0.07, 0], g: 3, per: 2, perLow: 2, dk: 0.32, spd: 0.6, spread: 0.6, ring: [4, 18], minD: 1.0,
    build(B) {
      B.add(body(prof(1.1, 0.7), 0.12, 0.66), (x, y, z) => { if (z > 0.22 && z < 0.32) return 0x111111; if (z < -0.12 && z > -0.26 && y > 0.12) return 0x111111; return z < 0.0 ? mixHex(0xfff8e6, 0xffd21f, clamp(-z * 3, 0, 1)) : 0xfff8e6; });
      B.add(finYZ([[0.18, 0.24], [-0.05, 0.38], [-0.34, 0.26], [-0.38, 0.06], [0.1, 0.2]]), 0xffd21f);
      B.add(finYZ([[0.1, -0.22], [-0.1, -0.36], [-0.34, -0.24], [-0.38, -0.06], [0.05, -0.2]]), 0xffd21f);
      B.add(finYZ([[-0.44, 0.03], [-0.6, 0.15], [-0.6, -0.15], [-0.44, -0.03]]), (x, y, z) => z < -0.56 ? 0xfff8e6 : 0xffd21f);
      eyes(B, 0.04, 0.05, 0.27, 0.02, 0x111111);
    } },
  { id: 'sardinha', name: 'Cardume de sardinhas', size: 0.2, sw: [13, 0.06, 0], g: 1, per: 44, perLow: 24, dk: 0.72, spd: 1.6, spread: 2.2, ring: [5, 22], minD: 1.6, ball: true,
    build(B) {
      B.add(body(prof(0.9, 0.45), 0.11, 0.17, 10), (x, y, z) => y > 0.035 ? 0x2c5e93 : y > 0.012 ? 0x7fb6d9 : 0xe4edf3);
      B.add(finYZ([[0.05, 0.07], [-0.05, 0.14], [-0.12, 0.07]]), 0x6d9cc2);
      B.add(finYZ([[-0.46, 0.01], [-0.62, 0.13], [-0.56, 0], [-0.62, -0.13], [-0.46, -0.01]]), 0x9cbad1);
      eyes(B, 0.035, 0.02, 0.36, 0.016, 0xdfe8ee);
    } },
  { id: 'atum', name: 'Atum-azul', size: 1.7, sw: [9, 0.035, 0], g: 1, per: 6, perLow: 4, dk: 0.58, spd: 3.0, spread: 3.2, ring: [10, 34], minD: 3.0,
    build(B) {
      B.add(body(prof(0.85, 0.42, 0.03, 14), 0.24, 0.27, 16), (x, y, z) => y > 0.04 ? 0x1a2d58 : y > 0.0 ? 0x5b7aa4 : (frac(z * 20) < 0.2 && y > -0.06 ? 0xb8c4cf : 0xe7ecf1));
      B.add(finYZ([[0.12, 0.1], [0.0, 0.24], [-0.06, 0.1]]), 0x24386a);
      B.add(finYZ([[-0.05, 0.1], [-0.12, 0.22], [-0.16, 0.08]]), 0xd8b021);
      B.add(finYZ([[-0.05, -0.1], [-0.12, -0.22], [-0.16, -0.08]]), 0xd8b021);
      for (let i = 0; i < 5; i++) { const z = -0.22 - i * 0.045; B.add(finYZ([[z, 0.06 - i * 0.008], [z - 0.02, 0.1 - i * 0.01], [z - 0.035, 0.055 - i * 0.008]]), 0xffd21c); B.add(finYZ([[z, -0.06 + i * 0.008], [z - 0.02, -0.1 + i * 0.01], [z - 0.035, -0.055 + i * 0.008]]), 0xffd21c); }
      B.add(finYZ([[-0.47, 0.01], [-0.62, 0.3], [-0.55, 0.02], [-0.62, -0.3], [-0.47, -0.01]]), 0x1e3263);
      B.add(finXZ([[0.05, 0.18], [0.28, -0.08], [0.06, 0.1]], 0.0, 0.1), 0x24386a); B.add(finXZ(mirX([[0.05, 0.18], [0.28, -0.08], [0.06, 0.1]]), 0.0, 0.1), 0x24386a);
      eyes(B, 0.08, 0.04, 0.36, 0.02, 0xc9d3dc);
    } },
  { id: 'baiacu', name: 'Baiacu', size: 0.48, sw: [6, 0.03, 0], g: 3, per: 1, perLow: 1, dk: 0.3, spd: 0.35, spread: 0.5, ring: [4, 16], minD: 1.2,
    build(B) {
      const pr = []; for (let i = 0; i <= 12; i++) { const t = i / 12; const r = Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.55) / 0.45, 2))); pr.push([Math.max(0.001, 0.5 * r * (t < 0.15 ? 0.6 + t * 2.6 : 1)), t * 0.84 - 0.42]); }
      B.add(body(pr, 0.62, 0.56), (x, y, z) => { if (y < -0.08) return 0xf6f2e6; const sp = hash3(Math.round(x * 26), Math.round(y * 26), Math.round(z * 26)) > 0.72; return sp ? 0x4a3420 : mixHex(0xd8bf86, 0xb99a5e, clamp(y * 3, 0, 1)); });
      B.add(finYZ([[-0.38, 0.02], [-0.56, 0.12], [-0.56, -0.12], [-0.38, -0.02]]), 0xc8a96a);
      B.add(finYZ([[-0.2, 0.2], [-0.3, 0.3], [-0.34, 0.18]]), 0xc8a96a);
      B.add(finXZ([[0.27, 0.08], [0.38, 0.0], [0.27, -0.02]], 0.0), 0xe0c890); B.add(finXZ(mirX([[0.27, 0.08], [0.38, 0.0], [0.27, -0.02]]), 0.0), 0xe0c890);
      eyes(B, 0.2, 0.1, 0.24, 0.05, 0x2f8f5f);
    } },
  { id: 'arraia-pintada', name: 'Arraia-pintada', size: 2.0, sw: [1.6, 0.35, 1], g: 2, per: 1, perLow: 1, dk: 0.22, spd: 1.0, spread: 0.5, ring: [8, 30], minD: 2.0,
    build(B) {
      const wing = [[0.0, 0.26], [0.18, 0.12], [0.5, -0.06], [0.42, -0.12], [0.16, -0.12], [0.0, -0.2]];
      const top = (x, y, z) => { const sp = frac(x * 9 + 0.3) < 0.28 && frac(z * 9 + 0.6) < 0.28; return sp ? 0xf2f2ec : 0x15181f; };
      B.add(finXZ(wing, 0.012), top); B.add(finXZ(mirX(wing), 0.012), top);
      B.add(finXZ(wing, -0.004), 0xf0f0ea); B.add(finXZ(mirX(wing), -0.004), 0xf0f0ea);
      const hd = new THREE.SphereGeometry(0.1, 12, 8); hd.scale(0.9, 0.55, 1.6); hd.translate(0, 0.01, 0.16); B.add(hd, (x, y, z) => y < 0 ? 0xf0f0ea : 0x1a1d24);
      const tl = new THREE.CylinderGeometry(0.004, 0.012, 1.0, 5); tl.rotateX(Math.PI / 2); tl.translate(0, 0.005, -0.66); B.add(tl, 0x15181f);
      eyes(B, 0.07, 0.04, 0.24, 0.014, 0x2a2d35);
    } },
  { id: 'barracuda', name: 'Barracuda', size: 1.3, sw: [7, 0.04, 0], g: 1, per: 4, perLow: 3, dk: 0.55, spd: 0.9, spread: 2.6, ring: [8, 28], minD: 2.0,
    build(B) {
      B.add(body(prof(0.7, 0.75, 0.04), 0.1, 0.13), (x, y, z) => { if (y > 0.01 && frac(z * 9) < 0.35 && z < 0.3) return 0x4b5966; return y > 0.03 ? 0x6f7f8e : 0xd7dee4; });
      B.add(finYZ([[0.05, 0.05], [-0.02, 0.13], [-0.08, 0.05]]), 0x4b5966);
      B.add(finYZ([[-0.18, 0.05], [-0.22, 0.11], [-0.27, 0.04]]), 0x4b5966);
      B.add(finYZ([[-0.46, 0.01], [-0.62, 0.15], [-0.57, 0], [-0.62, -0.15], [-0.46, -0.01]]), 0x1f2328);
      eyes(B, 0.035, 0.025, 0.34, 0.016, 0xe8d87a);
    } },
  // ---------------- tubarões (calmos, nunca atacam)
  { id: 'tubarao-recife', name: 'Tubarão-de-recife', shark: true, size: 2.3, sw: [3.4, 0.07, 0], g: 2, per: 1, perLow: 1, dk: 0.45, spd: 1.3, spread: 0.5, ring: [10, 32], minD: 2.6,
    build(B) {
      const tip = (y0) => (x, y, z) => Math.abs(y) > y0 ? 0x1b2026 : 0x67788a;
      B.add(body(prof(0.8, 0.55, 0.04, 14), 0.15, 0.16, 16), (x, y, z) => { if (z > 0.18 && z < 0.27 && y > -0.03 && y < 0.04 && Math.abs(x) > 0.045 && frac(z * 55) < 0.3) return 0x3b4552; return y < -0.015 ? 0xf1f3f3 : 0x67788a; });
      B.add(finYZ([[0.1, 0.06], [-0.04, 0.27], [-0.1, 0.06]]), tip(0.22));
      B.add(finYZ([[-0.28, 0.04], [-0.32, 0.08], [-0.34, 0.035]]), 0x67788a);
      B.add(finYZ([[-0.44, 0.02], [-0.66, 0.26], [-0.6, 0.02], [-0.56, -0.12], [-0.48, -0.02]]), (x, y, z) => y > 0.21 || y < -0.09 ? 0x1b2026 : 0x67788a);
      const pf = [[0.04, 0.16], [0.26, -0.02], [0.2, -0.04], [0.04, 0.06]];
      B.add(finXZ(pf, -0.04, 0.22), (x, y, z) => Math.abs(x) > 0.2 ? 0x1b2026 : 0x67788a); B.add(finXZ(mirX(pf), -0.04, 0.22), (x, y, z) => Math.abs(x) > 0.2 ? 0x1b2026 : 0x67788a);
      B.add(finXZ([[0.02, -0.12], [0.07, -0.2], [0.02, -0.18]], -0.05, 0.3), 0x67788a); B.add(finXZ(mirX([[0.02, -0.12], [0.07, -0.2], [0.02, -0.18]]), -0.05, 0.3), 0x67788a);
      eyes(B, 0.045, 0.02, 0.36, 0.012, 0x67788a);
    } },
  { id: 'tubarao-martelo', name: 'Tubarão-martelo', shark: true, size: 3.4, sw: [3.0, 0.07, 0], g: 1, per: 2, perLow: 1, dk: 0.5, spd: 1.4, spread: 4.0, ring: [12, 36], minD: 3.0,
    build(B) {
      const C = 0x7b8786, W = 0xeef0ee;
      B.add(body(prof(0.8, 0.5, 0.04, 14), 0.13, 0.14, 16), (x, y, z) => y < -0.015 ? W : C);
      const hd = new THREE.SphereGeometry(0.5, 16, 6); hd.scale(0.34, 0.035, 0.09); hd.translate(0, 0.0, 0.42); B.add(hd, (x, y, z) => y < -0.004 ? W : C);
      B.add(finYZ([[0.1, 0.05], [-0.02, 0.34], [-0.06, 0.3], [-0.1, 0.05]]), C);
      B.add(finYZ([[-0.44, 0.02], [-0.68, 0.28], [-0.61, 0.02], [-0.56, -0.12], [-0.48, -0.02]]), C);
      const pf = [[0.04, 0.16], [0.24, -0.02], [0.18, -0.04], [0.04, 0.06]];
      B.add(finXZ(pf, -0.04, 0.25), C); B.add(finXZ(mirX(pf), -0.04, 0.25), C);
      for (const s of [-1, 1]) { const e = new THREE.SphereGeometry(0.012, 6, 5); e.translate(s * 0.168, 0.0, 0.42); B.add(e, 0x0b0d12); }
    } },
  { id: 'tubarao-baleia', name: 'Tubarão-baleia', shark: true, size: 8.5, sw: [1.5, 0.06, 0], g: 1, per: 1, perLow: 1, dk: 0.55, spd: 0.9, spread: 0.5, ring: [16, 40], minD: 4.5,
    build(B) {
      const g = body(prof(0.75, 0.22, 0.035, 14), 0.2, 0.17, 18);
      const pa = g.attributes.position; for (let k = 0; k < pa.count; k++) { const z = pa.getZ(k); if (z > 0.2) { const f = 1 - (z - 0.2) * 1.2; pa.setY(k, pa.getY(k) * f); pa.setX(k, pa.getX(k) * (1 + (z - 0.2) * 0.5)); } }
      B.add(g, (x, y, z) => { if (y < -0.02) return 0xe4e9ec; if (z > 0.47 && Math.abs(y) < 0.012) return 0x1b2228; const sp = Math.sin(z * 60) * Math.sin((y + Math.abs(x)) * 62) > 0.86; const st = frac(z * 14) < 0.07 && z < 0.3; return sp || st ? 0xeef3f6 : 0x2c4352; });
      B.add(finYZ([[-0.02, 0.07], [-0.12, 0.2], [-0.2, 0.06]]), 0x37505f);
      B.add(finYZ([[-0.3, 0.04], [-0.33, 0.08], [-0.36, 0.035]]), 0x37505f);
      B.add(finYZ([[-0.44, 0.02], [-0.66, 0.28], [-0.6, 0.02], [-0.6, -0.16], [-0.48, -0.02]]), 0x37505f);
      const pf = [[0.06, 0.2], [0.3, -0.04], [0.24, -0.06], [0.06, 0.08]];
      B.add(finXZ(pf, -0.04, 0.2), 0x37505f); B.add(finXZ(mirX(pf), -0.04, 0.2), 0x37505f);
      eyes(B, 0.11, 0.01, 0.42, 0.008, 0x37505f);
    } },
];
export const SPECIES104 = SP.map(s => ({ id: s.id, name: s.name, size: s.size, shark: !!s.shark }));

export class Peixes104 {
  constructor(G) {
    this.G = G; G.peixes104 = this;
    this.lowQ = !!(G.Q && G.Q.level === 'low') || (navigator.hardwareConcurrency || 8) <= 4;
    this.active = false; this.t = 0; this._warm0 = performance.now(); this._warm = true; this.vitT = 0;
    this.stats = { activations: 0, minSharkDist: 999, instances: 0 };
    this.uT = { value: 0 }; this.uGlow = { value: NEON ? 0.28 : 0.07 };
    // UM material para todas as espécies (1 programa de shader)
    const mat = this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.08, side: THREE.DoubleSide });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uT = this.uT; sh.uniforms.uGlow = this.uGlow;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSw;\nuniform float uT;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float tl = clamp(0.5 - position.z, 0.0, 1.0);\n if (aSw.w < 0.5) { float w = tl * tl * 0.85 + tl * 0.15; transformed.x += sin(uT * aSw.y + aSw.x - position.z * 5.5) * aSw.z * w; }\n else { float ax = abs(position.x); transformed.y += sin(uT * aSw.y + aSw.x - ax * 2.2) * aSw.z * ax * ax * 3.0; transformed.x += sin(uT * aSw.y * 0.7 + aSw.x - position.z * 3.0) * 0.02 * clamp(-position.z * 2.0, 0.0, 1.0); } }');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlow;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR\n totalEmissiveRadiance += vColor.rgb * uGlow;\n#endif');
    };
    mat.customProgramCacheKey = () => 'peixes104';
    this.root = new THREE.Group(); this.root.name = 'peixes104'; this.root.userData.noLote98 = true;
    this.kinds = []; this.groups = [];
    const m4 = new THREE.Matrix4();
    for (const sp of SP) {
      const B = new Bld(); sp.build(B); const geo = B.geo();
      const nG = sp.g, per = this.lowQ ? sp.perLow : sp.per, n = nG * per;
      const sw = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { sw[i * 4] = Math.random() * TAU; sw[i * 4 + 1] = sp.sw[0] * (0.85 + Math.random() * 0.3); sw[i * 4 + 2] = sp.sw[1]; sw[i * 4 + 3] = sp.sw[2]; }
      geo.setAttribute('aSw', new THREE.InstancedBufferAttribute(sw, 4));
      const mesh = new THREE.InstancedMesh(geo, mat, n);
      mesh.name = 'peixes104_' + sp.id; mesh.frustumCulled = false; mesh.userData.noLote98 = true; mesh.castShadow = false; mesh.receiveShadow = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.count = 0;
      m4.makeTranslation(0, -999, 0); for (let i = 0; i < n; i++) mesh.setMatrixAt(i, m4);
      this.root.add(mesh);
      const kind = { sp, mesh, n }; this.kinds.push(kind);
      for (let gi = 0; gi < nG; gi++) {
        const gr = { sp, kind, members: [], cx: 0, cy: WATER_Y - 2, cz: 0, a: Math.random() * TAU, pitch: 0, tx: 0, tz: 0, ret: 0, placed: false, ph: Math.random() * TAU, spdK: 0.85 + Math.random() * 0.3 };
        for (let i = 0; i < per; i++) {
          const r = sp.spread * Math.cbrt(Math.random()), u = Math.random() * TAU, v = Math.acos(2 * Math.random() - 1);
          gr.members.push({ ox: i === 0 && per > 1 && !sp.ball ? 0 : r * Math.sin(v) * Math.cos(u), oy: r * Math.cos(v) * (sp.ball ? 0.7 : 0.35), oz: r * Math.sin(v) * Math.sin(u) * (sp.ball ? 1 : 0.8), ph: Math.random() * TAU, sc: 0.85 + Math.random() * 0.3 });
        }
        this.groups.push(gr);
      }
    }
    this.root.visible = true; // primeiros segundos: count=0 visível para o motor92 compilar o programa sem travadinha
    G.scene.add(this.root);
    this._m4 = m4; this._q = new THREE.Quaternion(); this._e = new THREE.Euler(0, 0, 0, 'YXZ'); this._v = new THREE.Vector3(); this._s = new THREE.Vector3();
    this.stats.instances = this.kinds.reduce((a, k) => a + k.n, 0);
    this._expose();
  }

  _agua() { const n = this.G.nov; return n && n.parts ? n.parts.agua94 : null; }
  _okSpot(x, z, minD) { return waterBodyAt(x, z) === 'sea' && WATER_Y - baseGroundY(x, z) >= minD; }
  _range(x, z, sp) {
    const surf = WATER_Y + waveH(x, z, this.t), fl = baseGroundY(x, z);
    const half = sp.size * (sp.shark ? 0.12 : 0.25);
    let bot = fl + 0.35 + half, top = surf - 0.45 - half;
    if (top < bot) { const m = (top + bot) / 2; top = bot = m; }
    return { bot, top, fl, surf };
  }
  _pick(gr, nearCam) {
    const G = this.G, p = G.player, sp = gr.sp;
    const cam = G.camera, yaw = G.camYaw || 0;
    for (let k = 0; k < 20; k++) {
      let x, z;
      if (nearCam && cam) { const d = sp.shark ? 9 + Math.random() * 10 : 3.5 + Math.random() * 7; const a = yaw + (Math.random() - 0.5) * 1.6; x = cam.position.x + Math.sin(a) * d; z = cam.position.z + Math.cos(a) * d; }
      else { const a = Math.random() * TAU, r = sp.ring[0] + Math.random() * (sp.ring[1] - sp.ring[0]); x = p.x + Math.cos(a) * r; z = p.z + Math.sin(a) * r; }
      if (this._okSpot(x, z, sp.minD)) return [x, z];
    }
    return null;
  }
  _place(gr, nearCam) {
    const s = this._pick(gr, nearCam);
    if (!s) { gr.placed = false; gr.hidden = true; return; }
    gr.cx = s[0]; gr.cz = s[1]; gr.hidden = false; gr.placed = true;
    const r = this._range(gr.cx, gr.cz, gr.sp); gr.cy = lerp(r.bot, r.top, gr.sp.dk);
    const t = this._pick(gr, nearCam); if (t) { gr.tx = t[0]; gr.tz = t[1]; } else { gr.tx = gr.cx + 5; gr.tz = gr.cz; }
    gr.a = Math.atan2(gr.tx - gr.cx, gr.tz - gr.cz); gr.ret = 6 + Math.random() * 8;
  }

  update(dt, t) {
    this.t = t; this.uT.value = t;
    const G = this.G, p = G.player, cam = G.camera; if (!p || !cam) return;
    if (this._warm) { if (performance.now() - this._warm0 < 3000) return; this._warm = false; this.root.visible = false; } // 3 s de relógio (não de quadros)
    const ag = this._agua();
    const inSea = waterBodyAt(p.x, p.z) === 'sea';
    const camUnder = !!(ag && ag.under) && waterBodyAt(cam.position.x, cam.position.z) === 'sea';
    const want = this.vitT > 0 || camUnder || (inSea && (!!(ag && ag.fishRoot && ag.fishRoot.visible) || !!p.vehicle || cam.position.y < WATER_Y + 14));
    if (want !== this.active) {
      this.active = want; this.root.visible = want;
      if (want) { this.stats.activations++; for (const gr of this.groups) gr.placed = false; this._anchor = [p.x, p.z]; }
    }
    if (!want) return;
    if (this.vitT > 0) this.vitT -= dt;
    dt = Math.min(dt, 0.05);
    if (Math.hypot(p.x - this._anchor[0], p.z - this._anchor[1]) > 60) { this._anchor = [p.x, p.z]; for (const gr of this.groups) if (Math.hypot(gr.cx - p.x, gr.cz - p.z) > gr.sp.ring[1]) gr.placed = false; }
    const diving = !!(ag && ag.state === 'diving') || camUnder;
    const m4 = this._m4, q = this._q, e = this._e, v = this._v, s = this._s;
    const cursor = new Map();
    let minShark = 999;
    for (const gr of this.groups) {
      const sp = gr.sp;
      if (!gr.placed) { this._place(gr, this.vitT > 0); if (!gr.placed) continue; }
      // alvo: novo ponto a cada tanto (perto da câmera quando mergulhando, para os peixes passarem à vista)
      gr.ret -= dt;
      const dT = Math.hypot(gr.tx - gr.cx, gr.tz - gr.cz);
      if (gr.ret <= 0 || dT < 2.5) { const tg = this._pick(gr, (diving && Math.random() < (sp.shark ? 0.35 : 0.6)) || this.vitT > 0); if (tg) { gr.tx = tg[0]; gr.tz = tg[1]; } gr.ret = 7 + Math.random() * 9; }
      const dP = Math.hypot(gr.cx - p.x, gr.cz - p.z);
      let want2 = Math.atan2(gr.tx - gr.cx, gr.tz - gr.cz);
      // tubarões (e peixes grandes): mantêm distância educada do jogador e nunca vão na direção dele
      const keep = sp.shark ? 5 + sp.size * 0.5 : sp.size > 1 ? 3 : 0;
      if (keep && dP < keep + 3) { const away = Math.atan2(gr.cx - p.x, gr.cz - p.z); want2 = away + (Math.sin(gr.ph) > 0 ? 0.6 : -0.6); gr.ret = Math.min(gr.ret, 1.5); }
      const spd = sp.spd * gr.spdK * (dP < keep + 3 ? 1.4 : 1);
      // olha adiante: se for sair do mar ou ficar raso demais, vira e troca de alvo
      const look = Math.max(2, sp.size * 1.2);
      if (!this._okSpot(gr.cx + Math.sin(gr.a) * look, gr.cz + Math.cos(gr.a) * look, sp.minD * 0.8)) { gr.a += dt * 1.8; gr.ret = Math.min(gr.ret, 0.2); }
      else gr.a += angD(gr.a, want2) * Math.min(1, dt * (sp.shark ? 0.5 : 1.0));
      const nx = gr.cx + Math.sin(gr.a) * spd * dt, nz = gr.cz + Math.cos(gr.a) * spd * dt;
      if (this._okSpot(nx, nz, sp.minD * 0.6)) { gr.cx = nx; gr.cz = nz; }
      if (dP > sp.ring[1] * 1.8) { gr.placed = false; continue; }
      const r = this._range(gr.cx, gr.cz, sp);
      const ty = lerp(r.bot, r.top, sp.dk) + Math.sin(t * 0.3 + gr.ph) * Math.min(0.6, (r.top - r.bot) * 0.25);
      const oy = gr.cy; gr.cy = lerp(gr.cy, ty, Math.min(1, dt * 0.8));
      gr.pitch = lerp(gr.pitch, clamp(-(gr.cy - oy) / Math.max(0.001, spd * dt) * 0.6, -0.35, 0.35), Math.min(1, dt * 2));
      if (sp.shark) minShark = Math.min(minShark, Math.hypot(dP, gr.cy - p.y));
      // membros
      const k = gr.kind, ca = Math.cos(gr.a), sa = Math.sin(gr.a);
      const sw = sp.ball ? t * 0.5 + gr.ph : 0, cs = Math.cos(sw), ss = Math.sin(sw);
      let idx = cursor.get(k) || 0;
      for (const m of gr.members) {
        let ox = m.ox, oz = m.oz;
        if (sp.ball) { const x2 = ox * cs - oz * ss; oz = ox * ss + oz * cs; ox = x2; }
        ox += Math.sin(t * 0.7 + m.ph) * sp.spread * 0.12; oz += Math.cos(t * 0.5 + m.ph) * sp.spread * 0.1;
        const wx = gr.cx + ox * ca + oz * sa, wz = gr.cz - ox * sa + oz * ca;
        const rr = this._range(wx, wz, sp);
        const wy = clamp(gr.cy + m.oy + Math.sin(t * 0.9 + m.ph) * 0.12, Math.min(rr.bot, rr.top), Math.max(rr.bot, rr.top));
        e.set(gr.pitch + Math.sin(t * 0.8 + m.ph) * 0.05, gr.a + Math.sin(t * 0.6 + m.ph) * (sp.ball ? 0.25 : 0.12), sp.sw[2] === 1 ? Math.sin(t * 0.4 + m.ph) * 0.12 : 0);
        q.setFromEuler(e); const sc = sp.size * m.sc; s.set(sc, sc, sc); v.set(wx, wy, wz);
        m4.compose(v, q, s); k.mesh.setMatrixAt(idx++, m4);
      }
      cursor.set(k, idx);
    }
    for (const k of this.kinds) { const c = cursor.get(k) || 0; k.mesh.count = c; if (c) k.mesh.instanceMatrix.needsUpdate = true; }
    if (minShark < this.stats.minSharkDist) this.stats.minSharkDist = +minShark.toFixed(2);
    this._minShark = minShark;
  }

  info() {
    const vis = this.kinds.filter(k => this.root.visible && k.mesh.count > 0);
    return { active: this.active, lowQ: this.lowQ, species: SPECIES104.length, sharks: SPECIES104.filter(s => s.shark).map(s => s.name), drawCalls: vis.length, visibleInstances: vis.reduce((a, k) => a + k.mesh.count, 0), perSpecies: Object.fromEntries(this.kinds.map(k => [k.sp.id, k.mesh.count])), minSharkDistNow: this._minShark === undefined ? null : +this._minShark.toFixed(2), stats: this.stats };
  }
  _expose() {
    const self = this;
    const api = { info: () => self.info(), species: SPECIES104, vitrine(sec) { self.vitT = Math.max(0, Math.min(60, +sec || 20)); for (const gr of self.groups) gr.placed = false; return true; } };
    try { Object.defineProperty(window, '__peixes104', { value: Object.freeze(api), configurable: true }); } catch (e) { window.__peixes104 = api; }
  }
}
