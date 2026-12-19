// t507: Ônibus turístico de 3 andares — linha turística fechada pelos pontos mais bonitos da cidade
// (Orla, Lojas da Praia, Ilha dos Esportes & Píer, Ponte Norte, Centro/Arranha-Céus e Ponte do Pôr do Sol).
// 1º andar (cabine e embarque), 2º andar (panorâmico fechado) e 3º andar (topo aberto 360°).
// Carregado sob demanda após o Play via hub t483 com G._tryBuild(). Zero alocações no loop update().
import * as THREE from 'three';
import { HOOKS, groundY, surfaceY, walkable, isRoad } from './world.js';
import { canvasTex } from './util.js';

// ---- tema (o Neon Distrito troca só este bloco)
export const ONIBUS = {
  name: 'Ônibus Turístico Solara · 3 Andares',
  banner: 'TURISMO SOLARA · 3 ANDARES',
  frontSign: 'TURISMO 3 ANDARES · ORLA',
  body: 0xf4c430, body2: 0x159fb5, trim: 0xfaf8f2, dark: 0x1e2833,
  rail: 0xffe066, accent: 0xff6b4a, seat: 0x1d7ea6, glass: 0x132c3d,
  led: 0xfff099, signBg: '#0f4c64', signFg: '#ffd644', routeCol: '#f4c430',
  stops: [
    { id: 'orla_sul', name: 'Orla Sul & Lojas da Praia', tag: 'Lojas à beira-mar e Ocean Drive', x: 303.2, z: 220, sx: 308.8, sz: 220, side: 1 },
    { id: 'praia_central', name: 'Praia Central & Calçadão', tag: 'Praia movimentada e prédios 3D', x: 303.2, z: -60, sx: 308.8, sz: -60, side: 1 },
    { id: 'ilha_esportes', name: 'Ilha dos Esportes & Píer', tag: 'Ponte da Ilha dos Esportes e Píer', x: 303.2, z: -340, sx: 308.8, sz: -340, side: 1 },
    { id: 'ponte_norte', name: 'Mirante da Ponte Norte', tag: 'Área comercial e travessia da Baía', x: 120, z: -453.2, sx: 120, sz: -458.8, side: 1 },
    { id: 'centro', name: 'Centro & Arranha-Céus', tag: 'Bulevar da Baía, Marina e Metrô', x: -303.2, z: -80, sx: -308.8, sz: -80, side: 1 },
    { id: 'por_do_sol', name: 'Ponte do Pôr do Sol & Hotéis', tag: 'Vista da Baía e distrito hoteleiro', x: 120, z: 453.2, sx: 120, sz: 458.8, side: 1 },
  ],
};
const T = ONIBUS;

// ---- rota fechada 100% sobre as avenidas e pontes reais (faixa da direita, cantos arredondados R=6 m)
const XE = 303.2, XW = -303.2, ZN = -453.2, ZS = 453.2, RC = 6;
const L_NS = (ZS - ZN) - 2 * RC; // 894.4 m
const L_EW = (XE - XW) - 2 * RC; // 594.4 m
const L_ARC = Math.PI * 0.5 * RC; // ~9.425 m
const SEG = [
  { t: 'line', x0: XE, z0: ZS - RC, x1: XE, z1: ZN + RC, len: L_NS, h: Math.PI },
  { t: 'arc', cx: XE - RC, cz: ZN + RC, a0: 0, a1: -Math.PI * 0.5, len: L_ARC },
  { t: 'line', x0: XE - RC, z0: ZN, x1: XW + RC, z1: ZN, len: L_EW, h: -Math.PI * 0.5 },
  { t: 'arc', cx: XW + RC, cz: ZN + RC, a0: -Math.PI * 0.5, a1: -Math.PI, len: L_ARC },
  { t: 'line', x0: XW, z0: ZN + RC, x1: XW, z1: ZS - RC, len: L_NS, h: 0 },
  { t: 'arc', cx: XW + RC, cz: ZS - RC, a0: Math.PI, a1: Math.PI * 0.5, len: L_ARC },
  { t: 'line', x0: XW + RC, z0: ZS, x1: XE - RC, z1: ZS, len: L_EW, h: Math.PI * 0.5 },
  { t: 'arc', cx: XE - RC, cz: ZS - RC, a0: Math.PI * 0.5, a1: 0, len: L_ARC },
];
export const ROUTE_LEN = SEG.reduce((a, s) => a + s.len, 0);
const SEG_S = []; { let acc = 0; for (const s of SEG) { SEG_S.push(acc); acc += s.len; } }

export function sampleRoute(s, out) {
  let d = ((s % ROUTE_LEN) + ROUTE_LEN) % ROUTE_LEN;
  for (let i = 0; i < SEG.length; i++) {
    const seg = SEG[i];
    if (d <= seg.len || i === SEG.length - 1) {
      const u = Math.max(0, Math.min(1, d / seg.len));
      if (seg.t === 'line') {
        out.x = seg.x0 + (seg.x1 - seg.x0) * u;
        out.z = seg.z0 + (seg.z1 - seg.z0) * u;
        out.h = seg.h;
      } else {
        const a = seg.a0 + (seg.a1 - seg.a0) * u;
        out.x = seg.cx + Math.cos(a) * RC;
        out.z = seg.cz + Math.sin(a) * RC;
        const dx = Math.sin(a), dz = -Math.cos(a); // tangente no sentido anti-horário (a decresce)
        out.h = Math.atan2(dx, dz);
      }
      const gy = groundY(out.x, out.z);
      out.y = gy > 0 ? gy : 0;
      return out;
    }
    d -= seg.len;
  }
  return out;
}

// calcula a distância s de cada parada ao longo da rota
function stopS(st) {
  if (Math.abs(st.x - XE) < 1) return (ZS - RC) - st.z;
  if (Math.abs(st.z - ZN) < 1) return SEG_S[2] + ((XE - RC) - st.x);
  if (Math.abs(st.x - XW) < 1) return SEG_S[4] + (st.z - (ZN + RC));
  return SEG_S[6] + (st.x - (XW + RC));
}
export const STOPS = T.stops.map((st, idx) => ({ ...st, idx, s: stopS(st) }));

// ---- utilitários de geometria fundida (1 malha por grupo, zero desperdício)
const el = (tag, txt) => { const e = document.createElement(tag); if (txt != null) e.textContent = txt; return e; };
function mergeBoxes(list) {
  const pos = [], nor = [], colA = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), nm = new THREE.Matrix3();
  const base = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
  const P = base.attributes.position, N = base.attributes.normal, v = new THREE.Vector3(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  for (const [x, y, z, sx, sy, sz, col, rz = 0, ry = 0] of list) {
    m.compose(p.set(x, y, z), q.setFromEuler(e.set(0, ry, rz)), sc.set(sx, sy, sz));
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

const CRUISE = 13.5; // m/s (~48 km/h, passeio turístico confortável)
const DWELL = 5.0;   // segundos parado em cada ponto turístico
const DECK_Y = { 1: 0.92, 2: 3.36, 3: 5.74 };
const DECK_NAMES = { 1: '1º Andar · Cabine e Embarque', 2: '2º Andar · Salão Panorâmico', 3: '3º Andar · Topo Aberto 360°' };
const SHIRTS = [0xff5fa2, 0x29b6f6, 0xffca28, 0x66bb6a, 0xab47bc, 0xff7043, 0x26c6da, 0xf06292];
const SKINS = [0xf1c27d, 0x8d5524, 0xc68642, 0xe0ac69, 0x5c3a1e];

export class Onibus507 {
  constructor(G) {
    this.G = G;
    this.built = false;
    this.t0 = 0;
    this.s = STOPS[0].s - 35; // começa na Ocean Drive chegando à Parada 1 (Orla Sul)
    this.speed = CRUISE;
    this.dwell = 0;
    this.atStop = null;
    this.lastStopIdx = -1;
    this.wheelRot = 0;
    this.riding = false;
    this.deck = 3;
    this.meshes = 0;
    this._pose = { x: XE, y: 0, z: 255, h: Math.PI };
    this._exp = null;
    this._lastH = Math.PI;
    this._camPos = new THREE.Vector3();
    this._camLook = new THREE.Vector3();
    this._camInit = false;
    this._nearBus = false;
    this._nearStop = null;
    this._toastStop = -1;
  }

  build() {
    this.built = true;
    const G = this.G;
    const root = this.root = new THREE.Group();
    root.name = 'onibus507';
    G.scene.add(root);

    // ---- 1. Ônibus turístico de 3 andares (local +z = frente, -x = lado direito / calçada)
    const bus = this.bus = new THREE.Group();
    bus.name = 'onibus507Bus';
    root.add(bus);

    const B = []; // caixas opacas com cor por vértice
    const GL = []; // vidros panorâmicos
    const EM = []; // faróis, lanternas e frisos luminosos

    // Chassi e para-choques
    B.push([0, 0.56, 0, 2.94, 0.36, 13.0, T.dark]);
    B.push([0, 0.62, 6.52, 2.98, 0.42, 0.24, T.dark]);
    B.push([0, 0.62, -6.52, 2.98, 0.42, 0.24, T.dark]);

    // 1º ANDAR (y = 0.74 .. 3.12)
    B.push([0, 0.80, 0, 2.86, 0.14, 12.6, 0x3b444f]); // piso interno 1º andar
    B.push([1.43, 1.32, 0, 0.14, 1.06, 12.7, T.body2]); // lateral esquerda inferior
    B.push([-1.43, 1.32, -1.65, 0.14, 1.06, 9.4, T.body2]); // lateral direita inferior (deixa vão da porta na frente)
    B.push([-1.43, 1.32, 5.55, 0.14, 1.06, 1.6, T.body2]); // painel à frente da porta
    B.push([-1.36, 0.88, 3.9, 0.26, 0.10, 1.7, T.rail]); // degrau da porta direita
    B.push([0, 1.35, 6.44, 2.96, 1.12, 0.18, T.body2]); // frente inferior
    B.push([0, 1.94, -6.44, 2.96, 2.34, 0.18, T.body2]); // traseira 1º andar
    // Colunas 1º andar
    for (const z of [-6.35, -4.1, -1.8, 0.5, 2.8, 4.9, 6.35]) {
      B.push([1.42, 2.46, z, 0.16, 1.32, 0.22, T.trim]);
      if (Math.abs(z - 3.9) > 0.6) B.push([-1.42, 2.46, z, 0.16, 1.32, 0.22, T.trim]);
    }
    // Cabine do motorista e assentos 1º andar
    B.push([0.65, 1.45, 5.75, 0.72, 0.55, 0.55, T.dark]); // painel
    B.push([0.65, 1.85, 5.42, 0.34, 0.08, 0.34, 0x111111]); // volante
    B.push([0.65, 1.65, 4.95, 0.44, 0.58, 0.34, 0x1f3a5f]); // tronco motorista
    B.push([0.65, 2.08, 4.95, 0.28, 0.28, 0.28, SKINS[2]]); // cabeça motorista
    for (let z = -5.0; z <= 2.0; z += 1.75) {
      B.push([0.92, 1.24, z, 0.75, 0.48, 0.55, T.seat]);
      B.push([-0.92, 1.24, z, 0.75, 0.48, 0.55, T.seat]);
    }
    // Vidros 1º andar
    GL.push([1.44, 2.45, 0.0, 0.06, 1.18, 12.2, T.glass]);
    GL.push([-1.44, 2.45, -1.65, 0.06, 1.18, 9.0, T.glass]);
    GL.push([-1.44, 2.15, 3.9, 0.06, 1.78, 1.55, T.glass]); // porta de vidro
    GL.push([0, 2.45, 6.46, 2.66, 1.18, 0.06, T.glass]); // para-brisa 1º andar

    // Laje / faixa divisória 1º -> 2º andar (y = 3.12 .. 3.36)
    B.push([0, 3.24, 0, 3.04, 0.24, 13.06, T.trim]);

    // 2º ANDAR — DECK PANORÂMICO FECHADO (y = 3.36 .. 5.62)
    B.push([1.43, 3.84, 0, 0.14, 0.96, 12.9, T.body]); // lateral esquerda 2º andar
    B.push([-1.43, 3.84, 0, 0.14, 0.96, 12.9, T.body]); // lateral direita 2º andar
    B.push([0, 3.84, 6.44, 2.98, 0.96, 0.18, T.body]); // frente 2º andar
    B.push([0, 4.46, -6.44, 2.98, 2.24, 0.18, T.body]); // traseira 2º andar
    // Colunas 2º andar
    for (const z of [-6.35, -3.9, -1.4, 1.1, 3.6, 6.35]) {
      B.push([1.42, 4.94, z, 0.15, 1.32, 0.20, T.trim]);
      B.push([-1.42, 4.94, z, 0.15, 1.32, 0.20, T.trim]);
    }
    // Assentos e passageiros 2º andar
    let pi = 0;
    for (let z = -4.8; z <= 4.4; z += 1.85) {
      B.push([0.92, 3.74, z, 0.76, 0.50, 0.55, T.seat]);
      B.push([-0.92, 3.74, z, 0.76, 0.50, 0.55, T.seat]);
      if (pi % 2 === 0) {
        const sx = pi % 4 === 0 ? 0.95 : -0.95;
        B.push([sx, 4.24, z, 0.40, 0.54, 0.30, SHIRTS[pi % SHIRTS.length]]);
        B.push([sx, 4.66, z, 0.26, 0.26, 0.26, SKINS[pi % SKINS.length]]);
      }
      pi++;
    }
    // Vidros panorâmicos 2º andar
    GL.push([1.44, 4.94, 0, 0.06, 1.24, 12.4, T.glass]);
    GL.push([-1.44, 4.94, 0, 0.06, 1.24, 12.4, T.glass]);
    GL.push([0, 4.94, 6.46, 2.70, 1.24, 0.06, T.glass]); // vidro frontal panorâmico 2º andar

    // Laje / faixa divisória 2º -> 3º andar (y = 5.62 .. 5.84)
    B.push([0, 5.73, 0, 3.06, 0.22, 13.08, T.trim]);
    B.push([0, 5.73, 0, 3.08, 0.10, 13.10, T.accent]); // faixa vibrante de destaque

    // 3º ANDAR — DECK SUPERIOR ABERTO PANORÂMICO 360° (y = 5.84 .. 8.20)
    // Defletor frontal aerodinâmico + guarda-corpo completo
    B.push([0, 6.18, 6.42, 2.98, 0.68, 0.18, T.body2]);
    GL.push([0, 6.72, 6.42, 2.80, 0.52, 0.08, T.glass]); // para-brisa baixo aberto do 3º andar
    // Guarda-corpo lateral e traseiro (mureta baixa + corrimão + montantes)
    B.push([1.44, 6.08, 0, 0.12, 0.48, 12.8, T.body]);
    B.push([-1.44, 6.08, 0, 0.12, 0.48, 12.8, T.body]);
    B.push([0, 6.08, -6.42, 2.96, 0.48, 0.14, T.body]);
    B.push([1.44, 6.84, 0, 0.10, 0.09, 12.8, T.rail]); // corrimão esquerdo
    B.push([-1.44, 6.84, 0, 0.10, 0.09, 12.8, T.rail]); // corrimão direito
    B.push([0, 6.84, -6.42, 2.96, 0.09, 0.10, T.rail]); // corrimão traseiro
    for (let z = -6.35; z <= 6.35; z += 1.58) {
      B.push([1.44, 6.56, z, 0.08, 0.56, 0.08, T.trim]);
      B.push([-1.44, 6.56, z, 0.08, 0.56, 0.08, T.trim]);
    }
    // Pequeno toldo/arco decorativo apenas na traseira (80%+ do 3º andar é céu aberto!)
    B.push([1.38, 7.36, -6.2, 0.12, 1.5, 0.16, T.trim]);
    B.push([-1.38, 7.36, -6.2, 0.12, 1.5, 0.16, T.trim]);
    B.push([1.38, 7.36, -4.4, 0.12, 1.5, 0.16, T.trim]);
    B.push([-1.38, 7.36, -4.4, 0.12, 1.5, 0.16, T.trim]);
    B.push([0, 8.12, -5.3, 2.94, 0.14, 2.1, T.accent]);

    // Bancos e turistas aproveitando a vista no 3º andar aberto (deixa o banco frontal central livre para o jogador!)
    for (let i = 0, z = -4.2; z <= 3.6; z += 1.55, i++) {
      B.push([0.92, 6.18, z, 0.78, 0.52, 0.55, T.seat]);
      B.push([-0.92, 6.18, z, 0.78, 0.52, 0.55, T.seat]);
      // turistas sentados em bancos variados no 3º andar
      if (i !== 4) {
        const side = i % 2 === 0 ? 0.96 : -0.96;
        B.push([side, 6.68, z, 0.40, 0.56, 0.30, SHIRTS[(i + 3) % SHIRTS.length]]);
        B.push([side, 7.12, z, 0.27, 0.27, 0.27, SKINS[(i + 1) % SKINS.length]]);
        if (i % 3 === 0) B.push([side, 7.30, z, 0.38, 0.08, 0.38, 0xfff3c4]); // chapéu de sol / boné
      }
      if (i === 1 || i === 3) {
        const side2 = i % 2 === 0 ? -0.96 : 0.96;
        B.push([side2, 6.68, z, 0.40, 0.56, 0.30, SHIRTS[(i + 5) % SHIRTS.length]]);
        B.push([side2, 7.12, z, 0.27, 0.27, 0.27, SKINS[(i + 2) % SKINS.length]]);
      }
    }
    // Banco panorâmico dianteiro do 3º andar (onde o jogador fica!)
    B.push([0.92, 6.18, 4.95, 0.78, 0.52, 0.55, T.accent]);
    B.push([-0.92, 6.18, 4.95, 0.78, 0.52, 0.55, T.accent]);

    // Faróis, lanternas e frisos LED
    EM.push([1.05, 1.05, 6.55, 0.48, 0.22, 0.08, 0xfff6cc]);
    EM.push([-1.05, 1.05, 6.55, 0.48, 0.22, 0.08, 0xfff6cc]);
    EM.push([1.08, 1.12, -6.55, 0.44, 0.26, 0.08, 0xff2b3a]);
    EM.push([-1.08, 1.12, -6.55, 0.44, 0.26, 0.08, 0xff2b3a]);
    EM.push([1.51, 5.74, 0, 0.04, 0.08, 12.6, T.led]);
    EM.push([-1.51, 5.74, 0, 0.04, 0.08, 12.6, T.led]);
    EM.push([0, 8.21, -5.3, 2.86, 0.06, 0.10, T.led]);

    const bodyM = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
    const glassM = new THREE.MeshStandardMaterial({ color: T.glass, roughness: 0.12, metalness: 0.55, transparent: true, opacity: 0.68 });
    const emM = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, toneMapped: false });

    bus.add(new THREE.Mesh(mergeBoxes(B), bodyM));
    bus.add(new THREE.Mesh(mergeBoxes(GL), glassM));
    bus.add(new THREE.Mesh(mergeBoxes(EM), emM));

    // Faixas laterais com letreiro "TURISMO SOLARA · 3 ANDARES"
    const sideTex = canvasTex(512, 96, (c, w, h) => {
      c.fillStyle = T.signBg; c.fillRect(0, 0, w, h);
      c.fillStyle = T.signFg; c.fillRect(0, 0, w, 8); c.fillRect(0, h - 8, w, 8);
      c.font = '900 34px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(T.banner, w / 2, h / 2 + 2);
    });
    const sideMat = new THREE.MeshBasicMaterial({ map: sideTex });
    const sideGeo = new THREE.PlaneGeometry(11.4, 0.78);
    const sL = new THREE.Mesh(sideGeo, sideMat); sL.position.set(1.52, 3.84, 0); sL.rotation.y = Math.PI / 2; bus.add(sL);
    const sR = new THREE.Mesh(sideGeo, sideMat); sR.position.set(-1.52, 3.84, 0); sR.rotation.y = -Math.PI / 2; bus.add(sR);

    // Letreiro LED frontal
    const frontTex = canvasTex(256, 48, (c, w, h) => {
      c.fillStyle = '#091118'; c.fillRect(0, 0, w, h);
      c.fillStyle = T.signFg; c.font = '800 18px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(T.frontSign, w / 2, h / 2 + 1);
    });
    const fSign = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.38), new THREE.MeshBasicMaterial({ map: frontTex }));
    fSign.position.set(0, 3.25, 6.55); bus.add(fSign);

    // 6 Rodas giratórias (eixo dianteiro + eixo traseiro duplo)
    const wGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.34, 14).rotateZ(Math.PI / 2);
    const hubGeo = new THREE.BoxGeometry(0.38, 0.14, 0.62);
    const tireM = new THREE.MeshLambertMaterial({ color: 0x191d22 });
    const rimM = new THREE.MeshLambertMaterial({ color: 0xd8dee6 });
    this.wheels = [];
    for (const z of [4.2, -2.8, -4.3]) {
      for (const sx of [-1.42, 1.42]) {
        const wg = new THREE.Group();
        wg.position.set(sx, 0.52, z);
        wg.add(new THREE.Mesh(wGeo, tireM));
        wg.add(new THREE.Mesh(hubGeo, rimM));
        bus.add(wg);
        this.wheels.push(wg);
      }
    }

    // ---- 2. Paradas Turísticas sinalizadas (totens + bancos na calçada)
    const SB = [];
    for (const st of STOPS) {
      const sy = Math.max(0, surfaceY(st.sx, st.sz));
      SB.push([st.sx, sy + 1.8, st.sz, 0.20, 3.6, 0.20, T.body2]); // poste
      SB.push([st.sx, sy + 3.65, st.sz, 1.5, 0.16, 1.5, T.body]); // cobertura pequena
      SB.push([st.sx, sy + 0.45, st.sz + 1.2, 0.55, 0.12, 1.4, T.trim]); // banco
      SB.push([st.sx, sy + 0.22, st.sz + 0.65, 0.45, 0.42, 0.10, T.dark]);
      SB.push([st.sx, sy + 0.22, st.sz + 1.75, 0.45, 0.42, 0.10, T.dark]);
    }
    root.add(new THREE.Mesh(mergeBoxes(SB), bodyM));

    // Placas das paradas
    const stopSignTex = canvasTex(256, 96, (c, w, h) => {
      c.fillStyle = T.signBg; c.fillRect(0, 0, w, h);
      c.strokeStyle = T.signFg; c.lineWidth = 6; c.strokeRect(4, 4, w - 8, h - 8);
      c.fillStyle = '#ffffff'; c.font = '900 22px system-ui,sans-serif'; c.textAlign = 'center';
      c.fillText('PARADA TURÍSTICA', w / 2, 36);
      c.fillStyle = T.signFg; c.font = '800 20px system-ui,sans-serif';
      c.fillText('ÔNIBUS 3 ANDARES', w / 2, 68);
    });
    const stopSignM = new THREE.MeshBasicMaterial({ map: stopSignTex, side: THREE.DoubleSide });
    const stopSignG = new THREE.PlaneGeometry(1.75, 0.66);
    for (const st of STOPS) {
      const sy = Math.max(0, surfaceY(st.sx, st.sz));
      const pl = new THREE.Mesh(stopSignG, stopSignM);
      pl.position.set(st.sx, sy + 3.05, st.sz);
      if (Math.abs(st.sx) > 250) pl.rotation.y = Math.PI / 2;
      root.add(pl);
    }

    // ---- 3. Linha turística no mapa da cidade
    HOOKS.map.push((gg, X, Z) => {
      gg.save();
      gg.strokeStyle = T.routeCol;
      gg.lineWidth = 2.5;
      gg.setLineDash([6, 4]);
      gg.strokeRect(X(XW), Z(ZN), X(XE) - X(XW), Z(ZS) - Z(ZN));
      gg.setLineDash([]);
      gg.fillStyle = T.signBg;
      for (const st of STOPS) {
        gg.beginPath(); gg.arc(X(st.x), Z(st.z), 4, 0, Math.PI * 2); gg.fill();
        gg.strokeStyle = T.signFg; gg.lineWidth = 1.5; gg.stroke();
      }
      gg.restore();
    });
    try { G.ui && G.ui.refreshMap && G.ui.refreshMap(); } catch (e) { }

    this.meshes = bus.children.length + root.children.length - 1;
    this.syncBus();
    if (this.riding) this.syncPlayerOnBus();
    this.ui();
  }

  ui() {
    const hud = document.getElementById('hud') || document.body;
    const mkBtn = (txt, st) => {
      const b = el('button', txt);
      b.type = 'button';
      Object.assign(b.style, {
        position: 'absolute', zIndex: 42, border: '0', borderRadius: '999px',
        font: '700 14px system-ui,sans-serif', color: '#fff',
        background: 'rgba(15,28,44,.90)', padding: '9px 15px',
        boxShadow: '0 2px 10px rgba(0,0,0,.38)', pointerEvents: 'auto', cursor: 'pointer',
      }, st);
      b.hidden = true;
      b.addEventListener('pointerdown', e => e.stopPropagation());
      hud.appendChild(b);
      return b;
    };

    const sfx = matchMedia('(pointer: coarse)').matches ? '' : ' (E)';
    this.bBoard = mkBtn('🚌 Subir no ônibus' + sfx, {
      left: '50%', transform: 'translateX(-50%)',
      bottom: 'calc(env(safe-area-inset-bottom,0px) + 118px)',
      background: 'rgba(21,130,152,.94)', font: '700 15px system-ui,sans-serif', padding: '10px 18px',
    });
    this.bBoard.id = 'bus507Board';
    this.bBoard.addEventListener('click', () => {
      if (this._nearBus) this.board(3);
      else if (this._nearStop) this.callToStop(this._nearStop.idx);
    });

    // Barra inferior de andares + sair (fica na borda inferior, longe da cabeça do avatar -> t492 safe!)
    const bar = this.bar = el('div');
    bar.id = 'bus507Bar';
    bar.hidden = true;
    Object.assign(bar.style, {
      position: 'absolute', zIndex: 42, left: '50%', transform: 'translateX(-50%)',
      bottom: 'calc(env(safe-area-inset-bottom,0px) + 16px)',
      display: 'none', gap: '6px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center',
      padding: '6px 10px', borderRadius: '18px', background: 'rgba(10,18,30,.86)',
      boxShadow: '0 2px 12px rgba(0,0,0,.42)', pointerEvents: 'auto', maxWidth: '94vw',
    });
    bar.addEventListener('pointerdown', e => e.stopPropagation());
    hud.appendChild(bar);

    this.deckBtns = {};
    for (const d of [1, 2, 3]) {
      const b = el('button', d === 3 ? '3º Andar (Topo)' : d + 'º Andar');
      b.type = 'button';
      b.id = 'bus507Deck' + d;
      Object.assign(b.style, {
        border: '0', borderRadius: '999px', padding: '7px 12px',
        font: '700 13px system-ui,sans-serif', color: '#fff',
        background: 'rgba(255,255,255,.14)', cursor: 'pointer',
      });
      b.addEventListener('click', () => this.setDeck(d));
      bar.appendChild(b);
      this.deckBtns[d] = b;
    }

    this.bExit = el('button', '✕ Descer do ônibus');
    this.bExit.type = 'button';
    this.bExit.id = 'bus507Exit';
    Object.assign(this.bExit.style, {
      border: '0', borderRadius: '999px', padding: '7px 13px',
      font: '700 13px system-ui,sans-serif', color: '#fff',
      background: 'rgba(220,68,75,.92)', cursor: 'pointer',
    });
    this.bExit.addEventListener('click', () => this.leave());
    bar.appendChild(this.bExit);

    // Banner discreto no topo indicando ponto turístico atual / próximo
    const info = this.infoEl = el('div');
    info.id = 'bus507Info';
    info.hidden = true;
    Object.assign(info.style, {
      position: 'absolute', zIndex: 42, left: '50%', transform: 'translateX(-50%)',
      bottom: 'calc(env(safe-area-inset-bottom,0px) + 66px)',
      background: 'rgba(10,18,30,.82)', color: '#fff',
      font: '700 13px system-ui,sans-serif', padding: '6px 14px',
      borderRadius: '999px', whiteSpace: 'nowrap', pointerEvents: 'none',
      maxWidth: '92vw', overflow: 'hidden', textOverflow: 'ellipsis',
    });
    hud.appendChild(info);

    this._kd = (e) => {
      if (!this.riding || this.G.paused) return;
      const k = (e.key || '').toLowerCase();
      if (k === '1' || k === '2' || k === '3') { this.setDeck(+k); e.preventDefault(); }
      else if (k === 'c') { this.setDeck((this.deck % 3) + 1); e.preventDefault(); }
      else if (k === 'escape') { this.leave(); e.preventDefault(); }
    };
    addEventListener('keydown', this._kd, true);
  }

  refreshDeckUI() {
    for (const d of [1, 2, 3]) {
      const b = this.deckBtns[d];
      if (!b) continue;
      b.style.background = d === this.deck ? 'rgba(244,196,48,.95)' : 'rgba(255,255,255,.14)';
      b.style.color = d === this.deck ? '#111822' : '#fff';
    }
  }

  board(deck = 3) {
    const G = this.G, p = G.player;
    if (!p || p.vehicle || this.riding) return false;
    this.riding = true;
    this.deck = deck;
    G.onBus = true;
    this._camInit = false;
    this._lastH = this._pose.h;
    G.camYaw = this._pose.h;
    this.bBoard.hidden = true;
    this.bar.hidden = false; this.bar.style.display = 'flex';
    this.infoEl.hidden = false;
    this.refreshDeckUI();
    this.syncPlayerOnBus();
    try { G.ui && G.ui.toast('🚌 ' + T.name + ' · ' + DECK_NAMES[this.deck], 2600); } catch (e) { }
    return true;
  }

  setDeck(d) {
    if (!this.riding || (d !== 1 && d !== 2 && d !== 3)) return;
    this.deck = d;
    this._camInit = false;
    this.refreshDeckUI();
    this.syncPlayerOnBus();
    try { this.G.ui && this.G.ui.toast('🚌 ' + DECK_NAMES[d], 1800); } catch (e) { }
  }

  leave() {
    if (!this.riding) return false;
    const G = this.G, p = G.player;
    this.riding = false;
    G.onBus = false;
    this.bar.hidden = true; this.bar.style.display = 'none';
    this.infoEl.hidden = true;
    this._exp = null;
    this._camInit = false;
    // Desembarca com segurança na calçada à direita (nunca dentro do ônibus nem na água)
    const h = this._pose.h;
    const rx = -Math.cos(h), rz = Math.sin(h);
    let tx = this._pose.x + rx * 4.8, tz = this._pose.z + rz * 4.8;
    if (!walkable(tx, tz)) {
      tx = this._pose.x + rx * 3.0; tz = this._pose.z + rz * 3.0;
    }
    if (!walkable(tx, tz)) {
      tx = this._pose.x - rx * 3.2; tz = this._pose.z - rz * 3.2;
    }
    p.x = tx; p.z = tz; p.y = Math.max(0, surfaceY(tx, tz)); p.h = h;
    if (G.hero && G.hero.g) { G.hero.g.position.set(p.x, p.y, p.z); G.hero.g.rotation.y = p.h; }
    try { G.ui && G.ui.toast('🚌 Você desceu do ônibus turístico', 1800); } catch (e) { }
    return true;
  }

  callToStop(idx) {
    const st = STOPS[idx];
    if (!st) return false;
    this.s = ((st.s - 24) % ROUTE_LEN + ROUTE_LEN) % ROUTE_LEN;
    this.dwell = 0;
    this.atStop = null;
    this.lastStopIdx = -1;
    this.speed = CRUISE;
    this.syncBus();
    try { this.G.ui && this.G.ui.toast('🚌 Ônibus chegando em ' + st.name + '…', 2000); } catch (e) { }
    return true;
  }

  syncBus() {
    sampleRoute(this.s, this._pose);
    if (this.bus) {
      this.bus.position.set(this._pose.x, this._pose.y, this._pose.z);
      this.bus.rotation.y = this._pose.h;
    }
  }

  syncPlayerOnBus() {
    const G = this.G, p = G.player;
    const h = this._pose.h, fx = Math.sin(h), fz = Math.cos(h);
    const localZ = this.deck === 3 ? 4.4 : this.deck === 2 ? 3.2 : 2.6;
    p.x = this._pose.x + fx * localZ;
    p.z = this._pose.z + fz * localZ;
    p.y = this._pose.y + DECK_Y[this.deck];
    p.h = h;
    this._exp = [p.x, p.z];
    if (G.hero && G.hero.g) {
      G.hero.g.position.set(p.x, p.y, p.z);
      G.hero.g.rotation.y = p.h;
    }
  }

  nextStop() {
    let best = STOPS[0], bestD = ROUTE_LEN + 1;
    for (const st of STOPS) {
      const d = ((st.s - this.s) % ROUTE_LEN + ROUTE_LEN) % ROUTE_LEN;
      if (d > 2 && d < bestD) { bestD = d; best = st; }
    }
    return best;
  }

  act() {
    const G = this.G, p = G.player;
    if (!this.built || !p) return false;
    if (this.riding) return this.leave();
    if (p.vehicle) return false;
    if (this._nearBus) return this.board(3);
    if (this._nearStop) return this.callToStop(this._nearStop.idx);
    return false;
  }

  drive(dt) {
    if (!this.riding) return false;
    const G = this.G, p = G.player;
    if (p.vehicle || (this._exp && Math.hypot(p.x - this._exp[0], p.z - this._exp[1]) > 6)) {
      this.riding = false;
      G.onBus = false;
      this.bar.hidden = true; this.bar.style.display = 'none';
      this.infoEl.hidden = true;
      this._exp = null;
      return false;
    }
    let dh = this._pose.h - this._lastH;
    while (dh > Math.PI) dh -= 2 * Math.PI;
    while (dh < -Math.PI) dh += 2 * Math.PI;
    G.camYaw += dh;
    this._lastH = this._pose.h;
    this.syncPlayerOnBus();
    if (G.hero && G.hero.pose) G.hero.pose('idle', 0, dt);
    G.engine = null; G.skid = 0;
    return true;
  }

  cam(camera, dt) {
    if (!this.riding) return false;
    const G = this.G, p = G.player, yaw = G.camYaw;
    const sy = Math.sin(yaw), cy = Math.cos(yaw);
    const dist = this.deck === 3 ? 6.2 : this.deck === 2 ? 4.8 : 4.6;
    const hgt = this.deck === 3 ? 2.55 : 1.75;
    const tx = p.x - sy * dist, ty = p.y + hgt, tz = p.z - cy * dist;
    const lx = p.x + sy * 14, ly = p.y + (this.deck === 3 ? 1.15 : 1.25), lz = p.z + cy * 14;
    if (!this._camInit) {
      this._camPos.set(tx, ty, tz);
      this._camLook.set(lx, ly, lz);
      this._camInit = true;
    } else {
      const k = Math.min(1, dt * 8);
      this._camPos.x += (tx - this._camPos.x) * k;
      this._camPos.y += (ty - this._camPos.y) * k;
      this._camPos.z += (tz - this._camPos.z) * k;
      this._camLook.x += (lx - this._camLook.x) * k;
      this._camLook.y += (ly - this._camLook.y) * k;
      this._camLook.z += (lz - this._camLook.z) * k;
    }
    camera.position.copy(this._camPos);
    camera.lookAt(this._camLook);
    return true;
  }

  update(dt, t, camera) {
    const G = this.G;
    if (!G.started) return;
    if (!this.built) {
      const now = performance.now();
      if (!this.t0) this.t0 = now;
      if (now - this.t0 > 2400 && (!G._tryBuild || G._tryBuild())) this.build();
      return;
    }
    if (G.paused) return;
    dt = Math.min(dt, 0.05);

    // Movimento contínuo + paradas turísticas
    if (this.dwell > 0) {
      this.dwell -= dt;
      this.speed = 0;
      if (this.dwell <= 0) {
        this.dwell = 0;
        this.atStop = null;
      }
    } else {
      const prevS = this.s;
      this.speed = Math.min(CRUISE, this.speed + 8 * dt);
      this.s = (this.s + this.speed * dt) % ROUTE_LEN;
      for (const st of STOPS) {
        const crossed = prevS <= this.s ? (prevS < st.s && this.s >= st.s) : (prevS < st.s || this.s >= st.s);
        if (crossed && this.lastStopIdx !== st.idx) {
          this.s = st.s;
          this.dwell = DWELL;
          this.atStop = st;
          this.lastStopIdx = st.idx;
          this.speed = 0;
          if (this.riding || (G.player && Math.hypot(G.player.x - st.x, G.player.z - st.z) < 28)) {
            try { G.ui && G.ui.toast('🚌 Parada: ' + st.name + ' — ' + st.tag, 2600); } catch (e) { }
          }
          break;
        }
      }
      if (this.lastStopIdx >= 0 && Math.abs(this.s - STOPS[this.lastStopIdx].s) > 25) this.lastStopIdx = -1;
    }

    this.syncBus();

    // Girar rodas proporcionalmente à velocidade
    if (this.speed > 0.05 && this.wheels) {
      this.wheelRot += (this.speed * dt) / 0.52;
      for (let i = 0; i < this.wheels.length; i++) this.wheels[i].rotation.x = this.wheelRot;
    }

    // Proximidade do jogador para embarque ou chamar ônibus
    const p = G.player;
    if (p && !this.riding) {
      const dBus = Math.hypot(p.x - this._pose.x, p.z - this._pose.z);
      this._nearBus = !p.vehicle && !G.onMetro && dBus < 15 && Math.abs(p.y - this._pose.y) < 4;
      let ns = null;
      if (!this._nearBus && !p.vehicle && !G.onMetro) {
        for (const st of STOPS) {
          if (Math.hypot(p.x - st.sx, p.z - st.sz) < 9.5) { ns = st; break; }
        }
      }
      this._nearStop = ns;
      const showBtn = (this._nearBus || !!ns) && !G.paused;
      this.bBoard.hidden = !showBtn;
      if (showBtn) {
        const sfx = G.touch ? '' : ' (E)';
        this.bBoard.textContent = this._nearBus ? ('🚌 Subir no ônibus' + sfx) : ('🚌 Chamar ônibus · ' + ns.name);
      }
    } else if (this.riding) {
      this.bBoard.hidden = true;
      const nx = this.atStop || this.nextStop();
      const txt = this.atStop
        ? ('🚌 Parada: ' + this.atStop.name + ' (' + Math.ceil(this.dwell) + 's) · ' + this.deck + 'º Andar')
        : ('🚌 Próx.: ' + nx.name + ' · ' + this.deck + 'º Andar');
      if (this.infoEl.textContent !== txt) this.infoEl.textContent = txt;
    }
  }

  info() {
    return {
      built: this.built,
      s: +this.s.toFixed(1),
      x: +this._pose.x.toFixed(1),
      y: +this._pose.y.toFixed(2),
      z: +this._pose.z.toFixed(1),
      h: +this._pose.h.toFixed(2),
      speed: +this.speed.toFixed(1),
      dwell: +this.dwell.toFixed(1),
      atStop: this.atStop ? this.atStop.id : null,
      riding: this.riding,
      deck: this.deck,
      stops: STOPS.length,
      routeLen: Math.round(ROUTE_LEN),
      meshes: this.meshes,
      onRoad: isRoad(this._pose.x, this._pose.z),
    };
  }
}
