// ACDM-93 → ACDM-112 (t633u): aves marinhas 3D realistas que acompanham a prancha voadora / mochila a jato.
// 3 espécies reais da costa de Miami — Gaivota-alegre, Trinta-réis-real e Pelicano-pardo — com corpo, cabeça, bico,
// cauda e asas de verdade (ombro + punho), textura de penas procedural (canvas, sem arquivos de terceiros) e cores por
// vertice. Batida de asa real no shader (asa interna + ponta com atraso, ciclo bater/planar por espécie) e inclinação nas
// curvas. Bando com comportamento de boids (separação, alinhamento e coesão em torno de "vagas" ao lado do jogador; em
// pairar, o bando circula), chega de longe pela frente e vai embora subindo — sem aparecer/sumir na frente da câmera.
// Leve: 1 InstancedMesh por espécie (3 draw calls no total), zero alocação por quadro, sem luzes novas.
// Carregado DEPOIS do JOGAR pelo hub src/t483.js (lazy): 0 KB no download inicial. Sem innerHTML, sem eval, sem rede.
import * as THREE from 'three';
import { clamp, lerp, angDiff } from './util.js';

const ACCOMPANY_S = 40, COOLDOWN_S = 22, DEPART_S = 12;
const TAU = Math.PI * 2;

// ---------- espécies (medidas reais aproximadas, m) ----------
export const ESPECIES_112 = [
  { id: 'gaivota', name: 'Gaivota-alegre', sci: 'Leucophaeus atricilla', span: 1.02, len: 0.42, bodyR: 0.065, freq: 3.1, amp: 0.72, glide: 0.45, flapS: 1.6, glideS: 1.4,
    c: { body: 0xf4f5f2, belly: 0xffffff, head: 0x1d1d22, mantle: 0x6d727c, tip: 0x111114, spot: 0xf2f2f2, trail: 0xf0f0ee, beak: 0x8a1c1c, tail: 0xf7f7f4 }, hood: true, fork: 0.0, beakL: 0.05, neck: 0.03 },
  { id: 'trinta', name: 'Trinta-réis-real', sci: 'Thalasseus maximus', span: 1.12, len: 0.48, bodyR: 0.058, freq: 3.5, amp: 0.66, glide: 0.35, flapS: 2.2, glideS: 0.9,
    c: { body: 0xfbfbfa, belly: 0xffffff, head: 0xfbfbfa, cap: 0x141416, mantle: 0xc9ced4, tip: 0x5a5f68, spot: 0xdfe3e7, trail: 0xffffff, beak: 0xf08a1e, tail: 0xf2f4f5 }, cap: true, fork: 0.16, beakL: 0.07, neck: 0.025 },
  { id: 'pelicano', name: 'Pelicano-pardo', sci: 'Pelecanus occidentalis', span: 2.1, len: 1.15, bodyR: 0.14, freq: 1.9, amp: 0.55, glide: 0.7, flapS: 1.5, glideS: 3.2,
    c: { body: 0x7b756c, belly: 0x5e5a54, head: 0xf3e7c4, mantle: 0x8e877d, tip: 0x2b2824, spot: 0x3b3731, trail: 0x4a4640, beak: 0xc9a56a, tail: 0x5d5851, neckc: 0x5a3d2b }, pelican: true, fork: 0.0, beakL: 0.32, neck: 0.1 },
];
// composição dos bandos (alterna a cada bando)
const BANDOS = [[6, 2, 0], [3, 0, 3], [2, 5, 0], [4, 2, 2]];
const CAP = [8, 8, 4];

// ---------- textura de penas (uma só, 256 px): metade de cima = penas de voo, metade de baixo = penas de contorno ----------
function featherTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256);
  // penas de voo (u = envergadura, v = corda): rêmiges longas com raque e barbas
  for (let i = 0; i < 34; i++) {
    const x = i * 7.6 + 2;
    const gr = g.createLinearGradient(x, 0, x + 7, 0); gr.addColorStop(0, 'rgba(0,0,0,.20)'); gr.addColorStop(0.35, 'rgba(0,0,0,.04)'); gr.addColorStop(1, 'rgba(0,0,0,.14)');
    g.fillStyle = gr; g.fillRect(x, 0, 7.6, 128);
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x + 2.2, 0); g.lineTo(x + 3.2, 126); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 0.5;
    for (let y = 4; y < 124; y += 3.2) { g.beginPath(); g.moveTo(x + 2.6, y); g.lineTo(x + 7, y + 2.2); g.stroke(); }
  }
  // fileiras de coberteiras (escamas) na parte da frente da asa
  for (let r = 0; r < 3; r++) for (let i = 0; i < 24; i++) { g.fillStyle = 'rgba(0,0,0,.10)'; g.beginPath(); g.arc(i * 11 + (r % 2) * 5, 10 + r * 11, 6.5, 0, Math.PI); g.fill(); }
  // penas de contorno do corpo (escamas pequenas)
  for (let y = 132; y < 256; y += 6) for (let x = ((y / 6) % 2) * 4; x < 256; x += 8) {
    g.fillStyle = 'rgba(0,0,0,.09)'; g.beginPath(); g.arc(x, y, 4.2, 0, Math.PI); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 0.6; g.beginPath(); g.arc(x, y - 0.5, 3.6, 0.2, Math.PI - 0.2); g.stroke();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// ---------- geometria procedural de uma ave (local: +z frente, +y cima, x envergadura) ----------
function birdGeometry(S) {
  const P = [], N = [], U = [], C = [], W = [];
  const col = new THREE.Color(), tmpN = new THREE.Vector3();
  const pushGeo = (geo, colorFn, uvMode) => {
    const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      P.push(x, y, z); N.push(n.getX(i), n.getY(i), n.getZ(i));
      const uu = uv ? uv.getX(i) : 0.5, vv = uv ? uv.getY(i) : 0.5;
      U.push(uvMode === 'body' ? uu * 2 : uu, uvMode === 'body' ? vv * 0.5 : 0.5 + vv * 0.5);
      colorFn(col, x, y, z); C.push(col.r, col.g, col.b); W.push(0, 0);
    }
  };
  const L = S.len, R = S.bodyR, c = S.c;
  // corpo fusiforme (lathe ao longo de z)
  const prof = [];
  for (let i = 0; i <= 14; i++) { const u = i / 14; const r = R * (u < 0.62 ? Math.pow(Math.sin(Math.PI / 2 * u / 0.62), 0.62) : Math.pow(Math.cos(Math.PI / 2 * (u - 0.62) / 0.38), 0.55)); prof.push(new THREE.Vector2(Math.max(0.002, r), (u - 0.55) * L * 0.78)); } // fuso: cauda fina, peito cheio, frente arredondada que encaixa no pescoço
  const body = new THREE.LatheGeometry(prof, 14).rotateX(Math.PI / 2); // eixo y -> z
  body.scale(1, 0.92, 1);
  pushGeo(body, (cc, x, y, z) => { cc.setHex(y < -R * 0.2 ? c.belly : y > R * 0.55 && z < L * 0.1 ? c.mantle : c.body); if (S.pelican && y > 0) cc.lerp(new THREE.Color(c.mantle), 0.5); }, 'body');
  // pescoço + cabeça
  const hz = L * 0.78 * 0.4 + S.neck * 0.8, hy = R * 0.55 + (S.pelican ? 0.06 : 0.01), hr = R * (S.pelican ? 0.62 : 0.78);
  if (S.neck > 0.05) { const nk = new THREE.CylinderGeometry(R * 0.38, R * 0.55, S.neck * 1.6, 8).rotateX(-1.1).translate(0, hy * 0.6, hz - S.neck * 0.7); pushGeo(nk, (cc) => cc.setHex(c.neckc || c.body), 'body'); }
  const head = new THREE.SphereGeometry(hr, 12, 9).scale(0.9, 0.92, 1.15).translate(0, hy, hz);
  pushGeo(head, (cc, x, y, z) => {
    cc.setHex(c.head);
    if (S.cap && y > hy + hr * 0.1) cc.setHex(c.cap);
    if (S.cap && z < hz - hr * 0.5 && y > hy) cc.setHex(c.cap); // crista para trás
    if (S.hood) { cc.setHex(c.head); if (Math.abs(x) > hr * 0.72 && y > hy + hr * 0.28 && y < hy + hr * 0.5 && z > hz + hr * 0.05 && z < hz + hr * 0.42) cc.setHex(0xffffff); } // arcos brancos finos do olho
  }, 'body');
  // olhos
  for (const s of [-1, 1]) { const e = new THREE.SphereGeometry(hr * 0.16, 6, 5).translate(s * hr * 0.78, hy + hr * 0.18, hz + hr * 0.45); pushGeo(e, (cc) => cc.setHex(0x0a0a0c), 'body'); }
  // bico
  const bl = S.beakL, bz = hz + hr * 0.95;
  const beak = new THREE.ConeGeometry(hr * (S.pelican ? 0.32 : 0.34), bl, 8).rotateX(Math.PI / 2).translate(0, hy - hr * 0.12, bz + bl * 0.5);
  pushGeo(beak, (cc) => cc.setHex(c.beak), 'body');
  if (S.pelican) { const pouch = new THREE.SphereGeometry(hr * 0.35, 8, 6).scale(0.9, 0.7, bl / (hr * 0.7)).translate(0, hy - hr * 0.42, bz + bl * 0.42); pushGeo(pouch, (cc) => cc.setHex(0x8a6a48), 'body'); }
  // cauda (leque, bifurcada no trinta-réis)
  const tz = -L * 0.78 * 0.55, tl = L * (S.pelican ? 0.16 : 0.3), tw = R * 1.6;
  const ts = new THREE.Shape(); ts.moveTo(-R * 0.5, 0); ts.lineTo(-tw, -tl); ts.lineTo(-tw * 0.35, -tl + S.fork * L); ts.lineTo(0, -tl * (S.fork ? 0.55 : 1.04)); ts.lineTo(tw * 0.35, -tl + S.fork * L); ts.lineTo(tw, -tl); ts.lineTo(R * 0.5, 0); ts.lineTo(-R * 0.5, 0);
  const tail = new THREE.ShapeGeometry(ts).rotateX(Math.PI / 2).translate(0, R * 0.1, tz);
  // ShapeGeometry: y do shape virou -z (para trás) após a rotação
  pushGeo(tail, (cc) => cc.setHex(c.tail), 'wing');
  // pernas recolhidas (pés para trás sob a cauda)
  for (const s of [-1, 1]) { const lg = new THREE.CylinderGeometry(R * 0.08, R * 0.08, L * 0.2, 4).rotateX(Math.PI / 2).translate(s * R * 0.35, -R * 0.55, tz + L * 0.05); pushGeo(lg, (cc) => cc.setHex(S.pelican ? 0x3a3a3a : 0x2a2a2a), 'body'); }
  // asas: malha de envergadura (ombro -> punho -> ponta) com corda variável e arqueamento; aW = lado*dist, aSeg = peso da "mão"
  const half = S.span / 2, sh = R * 0.7, wrist = half * (S.pelican ? 0.5 : 0.44), NS = 10, NC = 4;
  const chordAt = (u) => { // u 0..1 ao longo da envergadura
    const root = L * (S.pelican ? 0.42 : 0.36), mid = root * (S.pelican ? 0.95 : 0.9);
    if (u < 0.45) return lerp(root, mid, u / 0.45);
    const k = (u - 0.45) / 0.55; return mid * (1 - Math.pow(k, S.pelican ? 1.6 : 1.15) * (S.pelican ? 0.55 : 0.92)); // pelicano: ponta larga com "dedos"; gaivota/trinta: ponta fina
  };
  const sweepAt = (u) => (u > 0.45 ? -(u - 0.45) * L * (S.pelican ? 0.1 : 0.55) : 0); // ponta varrida para trás (asa em M)
  for (const side of [-1, 1]) {
    const grid = [];
    for (let i = 0; i <= NS; i++) {
      const u = i / NS, x = sh + (half - sh) * u, ch = Math.max(0.012, chordAt(u)), lead = R * 0.9 + sweepAt(u) + (u < 0.45 ? u * 0.05 * L : 0.0225 * L);
      const row = [];
      for (let j = 0; j <= NC; j++) {
        const v = j / NC, z = lead - v * ch, y = R * 0.45 + Math.sin(v * Math.PI) * ch * 0.08 - u * 0.02;
        row.push([side * x, y, z, u, v]);
      }
      grid.push(row);
    }
    const colorW = (cc, u, v) => {
      cc.setHex(c.mantle);
      if (u > 0.78) cc.setHex(c.tip);
      if (S.id === 'gaivota' && u > 0.86 && v > 0.35 && v < 0.6) cc.setHex(c.spot);
      if (v > 0.82 && u < 0.8) cc.setHex(c.trail);
      if (S.id === 'trinta' && u > 0.7 && v < 0.35) cc.setHex(c.tip);
      if (S.pelican && v > 0.55) cc.setHex(c.tip);
    };
    const tri = (a, b, d) => {
      const va = new THREE.Vector3(a[0], a[1], a[2]), vb = new THREE.Vector3(b[0], b[1], b[2]), vd = new THREE.Vector3(d[0], d[1], d[2]);
      tmpN.subVectors(vb, va).cross(new THREE.Vector3().subVectors(vd, va)).normalize(); if (tmpN.y < 0) tmpN.multiplyScalar(-1);
      for (const q of [a, b, d]) {
        P.push(q[0], q[1], q[2]); N.push(tmpN.x, tmpN.y, tmpN.z); U.push(q[3], 0.5 + q[4] * 0.5);
        colorW(col, q[3], q[4]); C.push(col.r, col.g, col.b);
        const ax = Math.abs(q[0]); const seg = THREE.MathUtils.smoothstep(ax, wrist - 0.04 * half, wrist + 0.06 * half);
        W.push(side, seg);
      }
    };
    for (let i = 0; i < NS; i++) for (let j = 0; j < NC; j++) {
      const a = grid[i][j], b = grid[i + 1][j], d = grid[i + 1][j + 1], e = grid[i][j + 1];
      tri(a, b, d); tri(a, d, e);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geo.setAttribute('aWing', new THREE.Float32BufferAttribute(W, 2));
  geo.computeBoundingSphere();
  geo.userData = { shoulder: sh, wrist, shY: R * 0.45 };
  return geo;
}

// material com batida de asa no vertex shader (aAnim por instância: x = ângulo do ombro, y = ângulo extra da mão, z = cauda)
function birdMaterial(tex, geo) {
  const m = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.86, metalness: 0.0, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.05 });
  const U = geo.userData;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aWing;\nattribute vec3 aAnim;\n' +
        'vec3 flap112(vec3 p, float side, float seg, float a1, float a2){\n' +
        '  if (side == 0.0) return p;\n' +
        '  vec2 wr = vec2(side*' + U.wrist.toFixed(4) + ', ' + U.shY.toFixed(4) + ');\n' +
        '  float b = side*a2*seg; vec2 d = p.xy - wr; p.xy = wr + vec2(d.x*cos(b) - d.y*sin(b), d.x*sin(b) + d.y*cos(b));\n' +
        '  vec2 s0 = vec2(side*' + U.shoulder.toFixed(4) + ', ' + U.shY.toFixed(4) + ');\n' +
        '  float a = side*a1; d = p.xy - s0; p.xy = s0 + vec2(d.x*cos(a) - d.y*sin(a), d.x*sin(a) + d.y*cos(a));\n' +
        '  return p; }\n' +
        'vec3 flapN112(vec3 n, float side, float seg, float a1, float a2){ if (side == 0.0) return n; float a = side*(a1 + a2*seg); return vec3(n.x*cos(a) - n.y*sin(a), n.x*sin(a) + n.y*cos(a), n.z); }\n')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = flapN112(objectNormal, aWing.x, aWing.y, aAnim.x, aAnim.y);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = flap112(transformed, aWing.x, aWing.y, aAnim.x, aAnim.y);');
  };
  m.customProgramCacheKey = () => 'ave112';
  return m;
}

export class Passaros93 {
  constructor(G) {
    this.G = G;
    this.state = 'idle'; this.timer = 0; this.flockIndex = 0; this.count = 0; this.comp = [0, 0, 0];
    this.timeScale = 1; this.departByOff = false; this.t = 0;
    const tex = featherTexture();
    this.root = new THREE.Group(); this.root.name = 'passaros112'; this.root.visible = false; this.root.userData.noLote98 = true;
    this.meshes = ESPECIES_112.map((S, k) => {
      const geo = birdGeometry(S);
      const anim = new THREE.InstancedBufferAttribute(new Float32Array(CAP[k] * 3), 3); anim.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('aAnim', anim);
      const im = new THREE.InstancedMesh(geo, birdMaterial(tex, geo), CAP[k]);
      im.count = 0; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; im.userData.noLote98 = true; im.name = 'ave112_' + S.id;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.root.add(im);
      return { im, anim, S };
    });
    G.scene.add(this.root);
    this.birds = [];
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(0, 0, 0, 'YXZ'); this._s = new THREE.Vector3(); this._p = new THREE.Vector3();
    this._pv = { x: 0, y: 0, z: 0, ok: false }; this._bv = { x: 0, y: 0, z: 0 }; this._orb = 0;
    const self = this;
    G.passaros93 = {
      get state() { return self.state; }, get timer() { return Math.round(self.timer * 10) / 10; },
      get flockIndex() { return self.flockIndex; }, get paletteName() { return self.flockName(); },
      get count() { return self.count; }, get active() { return self.root.visible; },
      get flying() { return self._flying(); }, get timeScale() { return self.timeScale; },
      species: ESPECIES_112.map(s => s.name),
      setTimeScale(s) { s = Number(s); self.timeScale = Number.isFinite(s) ? clamp(s, 0.1, 60) : 1; return self.timeScale; },
      info() { return self.info(); },
    };
  }

  flockName() { return this.comp.map((n, k) => n ? n + ' ' + ESPECIES_112[k].name : '').filter(Boolean).join(' + ') || null; }

  _flying() {
    const G = this.G, p = G.player;
    if (!G.started || !p || p.vehicle) return false;
    if (G.jet && G.jet.on) return true;
    const pr = G.nov && G.nov.get && G.nov.get('prancha517');
    return !!(pr && pr.on);
  }

  _spawn() {
    const p = this.G.player;
    this.comp = BANDOS[this.flockIndex % BANDOS.length].slice();
    this.flockIndex++;
    this.birds.length = 0;
    const s = Math.sin(p.h), c = Math.cos(p.h);
    let slot = 0;
    for (let k = 0; k < 3; k++) {
      const S = ESPECIES_112[k];
      for (let j = 0; j < this.comp[k]; j++) {
        const side = slot % 2 ? 1 : -1, rank = Math.floor(slot / 2);
        // nascem longe, à frente e no alto (fora do quadro da câmera que está atrás) e chegam voando
        const fwd = 70 + Math.random() * 25, lat = side * (15 + rank * 6 + Math.random() * 8);
        const b = {
          k, S, idx: j, side, rank, slot,
          x: p.x + s * fwd + c * lat, z: p.z + c * fwd - s * lat, y: p.y + 14 + Math.random() * 8,
          vx: -s * 8, vy: 0, vz: -c * 8, h: p.h + Math.PI, pitch: 0, roll: 0,
          ph: Math.random() * TAU, amp: S.amp, a1: 0, a2: 0, tail: 0, cyc: Math.random() * (S.flapS + S.glideS), glide: false,
          wob: Math.random() * 100, lagK: 0.85 + Math.random() * 0.3,
        };
        this.birds.push(b); slot++;
      }
    }
    this.count = this.birds.length;
    this.root.visible = true; this.state = 'accompanying'; this.timer = 0; this.departByOff = false; this._pv.ok = false;
  }

  _startDepart(byOff) {
    this.state = 'departing'; this.timer = 0; this.departByOff = !!byOff;
    for (const b of this.birds) { const a = b.h + b.side * (0.6 + b.rank * 0.15); b.dx = Math.sin(a); b.dz = Math.cos(a); }
  }

  _hideAll() { for (const M of this.meshes) M.im.count = 0; this.root.visible = false; this.birds.length = 0; this.count = 0; }

  update(dt, t, camera) {
    const G = this.G, p = G.player; if (!p) return;
    dt = Math.max(0, Math.min(0.05, dt || 0));
    const now = performance.now();
    const wall = this._lastWall ? Math.min(2.5, (now - this._lastWall) / 1000) : dt;
    this._lastWall = now;
    const sdt = G.paused ? 0 : wall * this.timeScale;
    const flying = this._flying();
    switch (this.state) {
      case 'idle': if (flying) this._spawn(); break;
      case 'accompanying':
        if (!flying) { this._startDepart(true); break; }
        this.timer += sdt; if (this.timer >= ACCOMPANY_S) this._startDepart(false); break;
      case 'departing': {
        this.timer += sdt;
        let far = true; const cam = camera || G.camera;
        if (cam) for (const b of this.birds) { if (Math.hypot(b.x - cam.position.x, b.y - cam.position.y, b.z - cam.position.z) < 85) { far = false; break; } }
        if (this.timer >= DEPART_S || (far && this.timer > 2)) {
          this._hideAll();
          this.state = !this.departByOff && flying ? 'cooldown' : 'idle'; this.timer = 0;
        }
        break;
      }
      case 'cooldown':
        if (!flying) { this.state = 'idle'; this.timer = 0; break; }
        this.timer += sdt; if (this.timer >= COOLDOWN_S) this._spawn(); break;
    }
    if (this.state === 'accompanying' || this.state === 'departing') this._sim(Math.max(dt, Math.min(0.1, wall)), p, camera || G.camera);
  }

  _sim(dt, p, cam) {
    this.t += dt;
    // velocidade do jogador (derivada suave da posição — funciona na prancha e na mochila)
    const pv = this._pv, bv = this._bv;
    if (pv.ok) { const k = 1 - Math.exp(-dt * 4); bv.x += ((p.x - pv.x) / dt - bv.x) * k; bv.y += ((p.y - pv.y) / dt - bv.y) * k; bv.z += ((p.z - pv.z) / dt - bv.z) * k; }
    pv.x = p.x; pv.y = p.y; pv.z = p.z; pv.ok = true;
    const bs = Math.hypot(bv.x, bv.z);
    const s = Math.sin(p.h), c = Math.cos(p.h);
    const orbitK = clamp(1 - (bs - 3) / 6, 0, 1); // parado/pairando: o bando circula em volta
    this._orb += dt * 0.42;
    const B = this.birds, n = B.length, acc = this.state === 'accompanying';
    for (let i = 0; i < n; i++) {
      const b = B[i];
      let tx, ty, tz;
      if (acc) {
        // vaga em "V" aberto ao lado/à frente do jogador (visível da câmera que fica atrás)
        const lat = b.side * (2.8 + b.rank * 2.0 + (b.S.pelican ? 1.4 : 0)), fwd = 2.5 - b.rank * 1.4, up = 1.9 + b.rank * 0.6 + (b.S.pelican ? 1.0 : 0);
        const fx = p.x + c * lat + s * fwd, fz = p.z - s * lat + c * fwd;
        const oa = this._orb + (i / n) * TAU, orr = 8 + (i % 3) * 1.6;
        const ox = p.x + Math.sin(oa) * orr, oz = p.z + Math.cos(oa) * orr;
        tx = lerp(fx, ox, orbitK); tz = lerp(fz, oz, orbitK);
        ty = p.y + up + Math.sin(this.t * 0.7 + b.wob) * 0.5;
        // antecipação: mira onde o jogador vai estar
        tx += bv.x * 0.18 * b.lagK; tz += bv.z * 0.18 * b.lagK;
      } else {
        tx = b.x + b.dx * 30; tz = b.z + b.dz * 30; ty = b.y + 12;
      }
      // boids: mola até a vaga + alinhamento com o jogador + separação dos vizinhos e do piloto
      let ax = (tx - b.x) * 1.5 + ((acc ? bv.x : b.dx * 16) - b.vx) * 1.1;
      let ay = (ty - b.y) * 1.6 + ((acc ? bv.y : 3) - b.vy) * 1.2;
      let az = (tz - b.z) * 1.5 + ((acc ? bv.z : b.dz * 16) - b.vz) * 1.1;
      for (let j = 0; j < n; j++) {
        if (j === i) continue; const o = B[j];
        const dx = b.x - o.x, dy = b.y - o.y, dz = b.z - o.z, d2 = dx * dx + dy * dy + dz * dz, mind = (b.S.span + o.S.span) * 1.05; // envergadura já na escala da tela (1,45x): asas nunca se cruzam
        if (d2 < mind * mind && d2 > 1e-4) { const d = Math.sqrt(d2), f = (mind - d) / mind * 28; ax += dx / d * f; ay += dy / d * f * 0.6; az += dz / d * f; }
      }
      { const dx = b.x - p.x, dy = b.y - (p.y + 1), dz = b.z - p.z, d = Math.hypot(dx, dy, dz); if (d < 2.6 && d > 1e-3) { const f = (2.6 - d) * 30; ax += dx / d * f; ay += dy / d * f; az += dz / d * f; } }
      const al = Math.hypot(ax, ay, az), amax = 26; if (al > amax) { ax *= amax / al; ay *= amax / al; az *= amax / al; }
      const ovx = b.vx, ovz = b.vz;
      b.vx += ax * dt; b.vy += ay * dt; b.vz += az * dt;
      // velocidade de voo: nunca para no ar (mín. 5 m/s), máx. acompanha o nitro com folga
      let sp = Math.hypot(b.vx, b.vz); const vmax = Math.max(16, bs * 1.15 + 7);
      if (sp > vmax) { b.vx *= vmax / sp; b.vz *= vmax / sp; sp = vmax; }
      if (sp < 5) { const hx = Math.sin(b.h), hz = Math.cos(b.h); b.vx += hx * (5 - sp); b.vz += hz * (5 - sp); sp = 5; }
      b.vy = clamp(b.vy, -9, 9);
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.y < p.y - 3 && acc) b.y = p.y - 3;
      // orientação: rumo = velocidade; inclinação lateral = aceleração centrípeta; nariz segue a subida
      const wantH = Math.atan2(b.vx, b.vz), dh = angDiff(b.h, wantH);
      const yawRate = clamp(dh * 5, -4, 4); b.h += yawRate * dt;
      b.roll += (clamp(-yawRate * sp * 0.045, -1.0, 1.0) - b.roll) * (1 - Math.exp(-dt * 5));
      b.pitch += (clamp(-b.vy / Math.max(6, sp) * 0.9, -0.6, 0.6) - b.pitch) * (1 - Math.exp(-dt * 4));
      // ciclo bater/planar: bate mais ao subir, acelerar ou voar devagar; plana em descida/cruzeiro
      const along = ((b.vx - ovx) * Math.sin(b.h) + (b.vz - ovz) * Math.cos(b.h)) / dt;
      const effort = clamp(0.25 + along / 12 + b.vy / 5 + (sp < 8 ? 0.35 : 0) + (acc ? 0 : 0.4), 0, 1);
      b.cyc += dt; const per = b.S.flapS + b.S.glideS * (1 - effort);
      if (b.cyc > per) b.cyc -= per;
      const wantGlide = effort < 0.75 && b.cyc > b.S.flapS && Math.random() < 0.9 + b.S.glide * 0.1;
      b.glide = wantGlide;
      const ampT = b.glide ? 0.06 : b.S.amp * (0.6 + effort * 0.5);
      b.amp += (ampT - b.amp) * (1 - Math.exp(-dt * 4));
      b.ph += dt * TAU * b.S.freq * (0.85 + effort * 0.35);
      const f = Math.sin(b.ph);
      // ombro: batida (desce mais forte que sobe) + diedro na planagem; mão: atraso de fase (dobra no "upstroke")
      b.a1 = (f * b.amp + (b.glide ? 0.1 : 0.12)) * (f < 0 ? 1.15 : 0.9);
      b.a2 = Math.sin(b.ph - 0.9) * b.amp * 0.55 - (b.glide ? 0.05 : Math.max(0, Math.cos(b.ph)) * 0.18);
      b.tail = Math.sin(this.t * 1.3 + b.wob) * 0.05 + b.roll * 0.1;
    }
    this._write(cam);
  }

  _write(cam) {
    const m = this._m, q = this._q, e = this._e, sc = this._s, pp = this._p;
    const cnt = [0, 0, 0];
    for (const b of this.birds) {
      const M = this.meshes[b.k], i = cnt[b.k]; if (i >= CAP[b.k]) continue;
      // LOD simples: longe da câmera (> 160 m) some (o bando nunca fica tão longe enquanto acompanha)
      const far = cam ? Math.hypot(b.x - cam.position.x, b.y - cam.position.y, b.z - cam.position.z) > 160 : false;
      e.set(b.pitch, b.h, b.roll, 'YXZ'); q.setFromEuler(e);
      sc.setScalar(far ? 0.0001 : (b.S.pelican ? 1.15 : 1.45)); pp.set(b.x, b.y, b.z); // um pouco maiores que o real para ler bem na tela do celular
      m.compose(pp, q, sc); M.im.setMatrixAt(i, m);
      M.anim.setXYZ(i, b.a1, b.a2, b.tail);
      cnt[b.k]++;
    }
    for (let k = 0; k < 3; k++) { const M = this.meshes[k]; M.im.count = cnt[k]; if (cnt[k]) { M.im.instanceMatrix.needsUpdate = true; M.anim.needsUpdate = true; } }
  }

  info() {
    const p = this.G.player; const birds = [];
    for (const b of this.birds) birds.push({ sp: b.S.id, x: +b.x.toFixed(1), y: +b.y.toFixed(1), z: +b.z.toFixed(1), dist: +Math.hypot(p.x - b.x, p.y - b.y, p.z - b.z).toFixed(1), a1: +b.a1.toFixed(2), a2: +b.a2.toFixed(2), glide: b.glide, roll: +b.roll.toFixed(2) });
    let minSep = 1e9; for (let i = 0; i < this.birds.length; i++) for (let j = i + 1; j < this.birds.length; j++) { const a = this.birds[i], o = this.birds[j]; minSep = Math.min(minSep, Math.hypot(a.x - o.x, a.y - o.y, a.z - o.z)); }
    return { state: this.state, timer: Math.round(this.timer * 10) / 10, flockIndex: this.flockIndex, flock: this.flockName(), count: this.count, comp: this.comp, visible: this.root.visible ? birds.length : 0, active: this.root.visible, minSep: minSep < 1e8 ? +minSep.toFixed(2) : null, drawCalls: this.meshes.filter(M => M.im.count > 0).length, birds };
  }
}
