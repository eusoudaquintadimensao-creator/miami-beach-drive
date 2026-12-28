// ACDM-94: Água realista com física, natação no mar e no rio/canal (baía), mergulho subaquático
// e peixes 3D diversos (grandes, médios e pequenos em cardumes) no mar e no rio.
// Carregado DEPOIS do JOGAR pelo hub src/t483.js (lazy): 0 KB no download inicial.
// Leveza: geometrias/materiais compartilhados, instâncias, cenário subaquático em janela móvel ao redor do jogador.
// Sem innerHTML, sem eval, sem rede. 100% original.
import * as THREE from 'three';
import { clamp, lerp, angDiff, canvasTex } from './util.js';
import { WATER_Y, BOUNDS, surfaceY, baseGroundY, onPier, onBridge } from './world.js';
import { waveH } from './env.js';

const IS_NEON = /neon/i.test(document.title || '');
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- detecção de água
export function waterBodyAt(x, z) {
  if (!(x > BOUNDS.x0 + 5 && x < BOUNDS.x1 && z > BOUNDS.z0 && z < BOUNDS.z1)) return null;
  if (onPier(x, z)) return null;
  if (surfaceY(x, z) >= -0.45) return null;
  return x >= 322 ? 'sea' : 'river';
}
export function getWaveHeight(x, z, t) { return waveH(x, z, t); }

// ---------------------------------------------------------------- geometrias de peixe
function fishBodyGeo(prof, seg = 14) {
  const pts = prof.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y));
  const g = new THREE.LatheGeometry(pts, seg);
  g.rotateX(Math.PI / 2); // comprimento ao longo de Z (nariz em +Z)
  return g;
}
function shapeGeo(pts, depth = 0.02) {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) { const p = pts[i]; if (p.length === 4) s.quadraticCurveTo(p[0], p[1], p[2], p[3]); else s.lineTo(p[0], p[1]); }
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 });
}
function buildFishGeos() {
  const g = {};
  // corpo fusiforme: cauda fina -> ventre -> cabeça arredondada
  g.body = fishBodyGeo([[0.0, -0.5], [0.05, -0.46], [0.09, -0.36], [0.15, -0.18], [0.19, 0.02], [0.185, 0.2], [0.14, 0.36], [0.07, 0.47], [0.0, 0.52]]);
  // peixe alto e comprimido (tipo peixe-anjo / garoupa achatada)
  g.bodyTall = fishBodyGeo([[0.0, -0.46], [0.04, -0.42], [0.08, -0.3], [0.12, -0.1], [0.14, 0.08], [0.12, 0.26], [0.07, 0.4], [0.0, 0.46]]);
  g.bodyTall.scale(0.55, 1.35, 1);
  // garoupa robusta
  g.bodyFat = fishBodyGeo([[0.0, -0.5], [0.07, -0.44], [0.14, -0.3], [0.22, -0.1], [0.25, 0.08], [0.23, 0.24], [0.16, 0.4], [0.06, 0.49], [0.0, 0.52]]);
  // peixe-espada / dourado alongado
  g.bodyLong = fishBodyGeo([[0.0, -0.62], [0.04, -0.56], [0.08, -0.4], [0.12, -0.15], [0.13, 0.1], [0.11, 0.3], [0.07, 0.42], [0.0, 0.5]]);
  g.bill = new THREE.ConeGeometry(0.022, 0.42, 7); g.bill.rotateX(Math.PI / 2); g.bill.translate(0, 0, 0.68);
  // cauda em crescente (bifurcada), pivô na base z=0, estende para -Z
  g.tail = shapeGeo([[0, 0.05], [-0.2, 0.34], [-0.12, 0.2], [0, 0.17], [0.12, 0.2], [0.2, 0.34], [0, 0.05]], 0.018);
  g.tail.rotateX(Math.PI / 2);
  g.tailRound = shapeGeo([[0, 0.04], [-0.16, 0.3], [0, 0.26], [0.16, 0.3], [0, 0.04]], 0.018);
  g.tailRound.rotateX(Math.PI / 2);
  // dorsal (plano vertical)
  g.dorsal = shapeGeo([[0, 0], [-0.05, 0.2], [-0.2, 0.12], [-0.3, 0.02], [0, 0]], 0.016);
  g.dorsal.rotateY(-Math.PI / 2); // fica no plano YZ
  g.dorsalSail = shapeGeo([[0.2, 0], [0.12, 0.3], [-0.1, 0.26], [-0.3, 0.05], [0.2, 0]], 0.016);
  g.dorsalSail.rotateY(-Math.PI / 2);
  // peitoral (horizontal)
  g.pect = shapeGeo([[0, 0.04], [0.2, -0.02], [0.26, -0.14], [0.1, -0.12], [0, -0.05]], 0.012);
  g.pect.rotateX(Math.PI / 2);
  g.eye = new THREE.SphereGeometry(0.035, 8, 6);
  g.pupil = new THREE.SphereGeometry(0.02, 6, 5);
  g.stripe = fishBodyGeo([[0.0, -0.3], [0.1, -0.26], [0.16, -0.1], [0.19, 0.05], [0.17, 0.18], [0.1, 0.24], [0.0, 0.26]], 12);
  g.stripe.scale(1.015, 1.015, 0.32);
  // arraia-manta: corpo achatado em losango + asas
  g.mantaBody = new THREE.SphereGeometry(0.5, 16, 10); g.mantaBody.scale(1.0, 0.2, 1.25);
  g.mantaWing = shapeGeo([[0, 0.55], [1.5, 0.05], [1.25, -0.12], [0.6, -0.42], [0, -0.5], [0, 0.55]], 0.05);
  g.mantaWing.rotateX(Math.PI / 2);
  g.mantaTail = new THREE.CylinderGeometry(0.012, 0.03, 1.6, 5); g.mantaTail.rotateX(Math.PI / 2); g.mantaTail.translate(0, 0, -1.3);
  g.mantaHorn = new THREE.ConeGeometry(0.05, 0.28, 6); g.mantaHorn.rotateX(Math.PI / 2);
  // tartaruga marinha
  g.shell = new THREE.SphereGeometry(0.5, 16, 10); g.shell.scale(0.85, 0.36, 1.05);
  g.belly = new THREE.SphereGeometry(0.46, 12, 8); g.belly.scale(0.8, 0.18, 1.0);
  g.tHead = new THREE.SphereGeometry(0.16, 10, 8); g.tHead.scale(0.9, 0.85, 1.25);
  g.flipF = shapeGeo([[0, 0.08], [0.75, 0.02], [0.95, -0.18], [0.55, -0.2], [0, -0.08]], 0.035);
  g.flipF.rotateX(Math.PI / 2);
  g.flipB = shapeGeo([[0, 0.06], [0.32, -0.02], [0.36, -0.16], [0.12, -0.14], [0, -0.06]], 0.03);
  g.flipB.rotateX(Math.PI / 2);
  return g;
}

// espécies: size em metros (comprimento), body geometria, cores [dorso, barriga/faixa]
export const SPECIES = [
  { id: 'manta', name: 'Arraia-manta', kind: 'manta', size: 4.2, big: true, where: 'sea', top: 0x243447, belly: 0xe8eef2 },
  { id: 'espada', name: 'Peixe-espada-azul', kind: 'bill', size: 3.1, big: true, where: 'sea', top: 0x1d4f9c, belly: 0xc9dcf2, sail: true },
  { id: 'garoupa', name: 'Garoupa-gigante', kind: 'fat', size: 1.9, big: true, where: 'sea', top: 0x8a5a32, belly: 0xd9b98a, stripe: 0x5a3418 },
  { id: 'tartaruga', name: 'Tartaruga-marinha', kind: 'turtle', size: 1.5, big: true, where: 'sea', top: 0x4f7a3a, belly: 0xd8cf9a },
  { id: 'tucunare', name: 'Tucunaré-dourado', kind: 'fat', size: 1.1, big: true, where: 'river', top: 0xd9a21b, belly: 0xf2dc7a, stripe: 0x2b2b2b },
  { id: 'dourado-rio', name: 'Dourado-do-rio', kind: 'long', size: 1.3, big: true, where: 'river', top: 0xe0b23a, belly: 0xfff0b0 },
  { id: 'listrado', name: 'Tropical listrado', kind: 'tall', size: 0.34, school: true, top: 0xffd23f, belly: 0xfff4c2, stripe: 0x1b1b22 },
  { id: 'azul', name: 'Cirurgião-azul', kind: 'tall', size: 0.38, school: true, top: 0x1f5fe0, belly: 0x6fa8ff, stripe: 0xffd23f },
  { id: 'dourado', name: 'Cardume dourado', kind: 'body', size: 0.3, school: true, top: 0xffb627, belly: 0xffe08a },
  { id: 'coral', name: 'Peixe-coral', kind: 'body', size: 0.32, school: true, top: 0xff6f4f, belly: 0xffc2a8, stripe: 0xffffff },
  { id: 'neon', name: 'Néon-turquesa', kind: 'body', size: 0.24, school: true, top: 0x19e3d2, belly: 0xb8fff7, stripe: 0xff3fa8 },
  { id: 'palhaco', name: 'Peixe-palhaço', kind: 'body', size: 0.28, school: true, top: 0xff7a1a, belly: 0xffa85a, stripe: 0xffffff },
  { id: 'prata', name: 'Lambari-prateado', kind: 'body', size: 0.22, school: true, where: 'river', top: 0xb9c6cf, belly: 0xf0f4f6 },
];

function stdMat(c, extra) { return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.38, metalness: 0.18 }, extra || {})); }

function makeFish(sp, G0, mats) {
  const root = new THREE.Group(); root.name = 'agua94_' + sp.id;
  const top = stdMat(sp.top), bel = stdMat(sp.belly), fin = stdMat(sp.top, { transparent: true, opacity: 0.82, side: THREE.DoubleSide, roughness: 0.5 });
  const anim = [];
  if (sp.kind === 'manta') {
    const b = new THREE.Mesh(G0.mantaBody, top); root.add(b);
    const bl = new THREE.Mesh(G0.mantaBody, bel); bl.scale.set(0.8, 0.6, 0.9); bl.position.y = -0.06; root.add(bl);
    const wings = [];
    for (const s of [-1, 1]) {
      const piv = new THREE.Group(); const w = new THREE.Mesh(G0.mantaWing, top); if (s < 0) w.scale.x = -1; piv.add(w); root.add(piv); wings.push(piv);
      const h = new THREE.Mesh(G0.mantaHorn, top); h.position.set(s * 0.22, 0.02, 0.62); root.add(h);
    }
    root.add(new THREE.Mesh(G0.mantaTail, top));
    for (const s of [-1, 1]) { const e = new THREE.Mesh(G0.eye, mats.eye); e.position.set(s * 0.42, 0.04, 0.36); root.add(e); }
    anim.push((t, k) => { const a = Math.sin(t * (1.6 + k)) * 0.42; wings[0].rotation.z = a; wings[1].rotation.z = -a; });
  } else if (sp.kind === 'turtle') {
    root.add(new THREE.Mesh(G0.shell, top));
    const be = new THREE.Mesh(G0.belly, bel); be.position.y = -0.1; root.add(be);
    const hd = new THREE.Mesh(G0.tHead, stdMat(0x6b8f4a)); hd.position.set(0, -0.02, 0.62); root.add(hd);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(G0.pupil, mats.eye); e.position.set(s * 0.1, 0.03, 0.72); root.add(e); }
    const fl = [];
    for (const s of [-1, 1]) {
      const p1 = new THREE.Group(); p1.position.set(s * 0.36, -0.04, 0.25); const f1 = new THREE.Mesh(G0.flipF, stdMat(0x5d8a42)); if (s < 0) f1.scale.x = -1; p1.add(f1); root.add(p1); fl.push(p1);
      const p2 = new THREE.Group(); p2.position.set(s * 0.3, -0.05, -0.42); const f2 = new THREE.Mesh(G0.flipB, stdMat(0x5d8a42)); if (s < 0) f2.scale.x = -1; p2.add(f2); root.add(p2);
    }
    anim.push((t, k) => { const a = Math.sin(t * (1.8 + k)) * 0.5; fl[0].rotation.z = a; fl[1].rotation.z = -a; });
  } else {
    const bg = sp.kind === 'tall' ? G0.bodyTall : sp.kind === 'fat' ? G0.bodyFat : sp.kind === 'long' || sp.kind === 'bill' ? G0.bodyLong : G0.body;
    root.add(new THREE.Mesh(bg, top));
    const belly = new THREE.Mesh(bg, bel); belly.scale.set(0.86, 0.62, 0.9); belly.position.y = -0.045 * (sp.kind === 'tall' ? 1.3 : 1); root.add(belly);
    if (sp.stripe != null) {
      const sm = stdMat(sp.stripe);
      for (const zz of sp.kind === 'fat' ? [-0.2, 0.05, 0.26] : [-0.12, 0.14]) { const st = new THREE.Mesh(G0.stripe, sm); st.position.z = zz; if (sp.kind === 'tall') st.scale.set(0.56, 1.36, 0.5); root.add(st); }
    }
    const tailP = new THREE.Group(); tailP.position.z = -0.46 * (sp.kind === 'long' || sp.kind === 'bill' ? 1.15 : 1);
    tailP.add(new THREE.Mesh(sp.big ? G0.tail : G0.tailRound, fin)); root.add(tailP);
    const dor = new THREE.Mesh(sp.sail ? G0.dorsalSail : G0.dorsal, fin); dor.position.set(0, sp.kind === 'tall' ? 0.2 : 0.15, 0.08); root.add(dor);
    const pecs = [];
    for (const s of [-1, 1]) { const pv = new THREE.Group(); pv.position.set(s * 0.13, -0.04, 0.14); const f = new THREE.Mesh(G0.pect, fin); if (s < 0) f.scale.x = -1; pv.add(f); root.add(pv); pecs.push([pv, s]); }
    if (sp.kind === 'bill') root.add(new THREE.Mesh(G0.bill, stdMat(0x2a3a55)));
    const ex = sp.kind === 'tall' ? 0.065 : 0.1;
    for (const s of [-1, 1]) {
      const e = new THREE.Mesh(G0.eye, mats.eyeW); e.position.set(s * ex, 0.05, 0.34); root.add(e);
      const pu = new THREE.Mesh(G0.pupil, mats.eye); pu.position.set(s * (ex + 0.018), 0.05, 0.345); root.add(pu);
    }
    anim.push((t, k) => {
      const a = Math.sin(t * (7 + k * 6)) * (0.35 + k * 0.3); tailP.rotation.y = a;
      const b = Math.sin(t * (5 + k * 4)) * 0.35; pecs[0][0].rotation.z = b; pecs[1][0].rotation.z = -b;
    });
  }
  root.scale.setScalar(sp.school ? sp.size * 1.9 : sp.size);
  return { root, sp, anim, phase: Math.random() * TAU };
}

// ---------------------------------------------------------------- módulo
export class Agua94 {
  constructor(G) {
    this.G = G;
    this.t = 0; this.state = 'dry'; this.body = null; this.sub = 0; this.subTarget = 0;
    this.diveHeld = false; this.riseHeld = false; this.mDive = false; this.mRise = false;
    this.under = false; this.underK = 0;
    this.keys = new Set();
    this.lowQ = !!(G.Q && G.Q.level === 'low') || (navigator.hardwareConcurrency || 8) <= 4;
    this.fish = []; this.schools = [];
    this._fogSaved = null; this._tipShown = false; this._lastSplash = 0; this._bubT = 0; this._ripT = 0;
    this._v = new THREE.Vector3();
    this.geos = buildFishGeos();
    this.mats = { eye: new THREE.MeshStandardMaterial({ color: 0x05070a, roughness: 0.1 }), eyeW: new THREE.MeshStandardMaterial({ color: 0xf4f6f0, roughness: 0.2 }) };
    this.root = new THREE.Group(); this.root.name = 'agua94'; G.scene.add(this.root);
    // a névoa do ambiente é recalculada depois do nosso update; aplica a névoa subaquática logo antes de desenhar
    const hook = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3)), new THREE.MeshBasicMaterial({ visible: true })); hook.name = 'agua94_fog'; hook.frustumCulled = false;
    hook.onBeforeRender = () => { if (this.under) this._applyFog(); if (this.submerged || this._skyHidden) this._r2Env(0, this.t); };
    G.scene.add(hook);
    this._buildUnderwater();
    this._buildFish();
    this._buildFx();
    this._buildUI();
    this._bindKeys();
    this._r2Init();
    this._expose();
  }

  // ---------------- cenário subaquático (janela móvel)
  _buildUnderwater() {
    const U = this.uw = new THREE.Group(); U.name = 'agua94_sub'; U.visible = false; this.root.add(U);
    // superfície vista de baixo
    const surfTex = canvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) { const x = Math.random() * w, y = Math.random() * h, r = 6 + Math.random() * 22; c.strokeStyle = 'rgba(210,250,255,' + (0.12 + Math.random() * 0.25).toFixed(2) + ')'; c.lineWidth = 1 + Math.random() * 2; c.beginPath(); c.ellipse(x, y, r, r * (0.4 + Math.random() * 0.5), Math.random() * 3, 0, TAU); c.stroke(); }
    });
    surfTex.wrapS = surfTex.wrapT = THREE.RepeatWrapping; surfTex.repeat.set(14, 14);
    const surfMat = new THREE.MeshBasicMaterial({ color: 0x2aa9c8, map: surfTex, side: THREE.BackSide, transparent: true, opacity: 0.9, depthWrite: false, fog: true });
    this.surfMat = surfMat;
    const sg = new THREE.CircleGeometry(170, 48); sg.rotateX(Math.PI / 2);
    this.surf = new THREE.Mesh(sg, surfMat); this.surf.renderOrder = 2; U.add(this.surf);
    // fundo: areia ondulada
    const fg = new THREE.PlaneGeometry(150, 150, this.lowQ ? 24 : 44, this.lowQ ? 24 : 44); fg.rotateX(-Math.PI / 2);
    const pos = fg.attributes.position;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); pos.setY(i, Math.sin(x * 0.55 + z * 0.2) * 0.12 + Math.sin(z * 0.8) * 0.06); }
    fg.computeVertexNormals();
    this.floorMat = new THREE.MeshStandardMaterial({ color: 0xe2cf9c, roughness: 0.95 });
    this.floor = new THREE.Mesh(fg, this.floorMat); this.floor.receiveShadow = false; U.add(this.floor);
    // cáusticas projetadas no fundo
    const cg = new THREE.PlaneGeometry(90, 90, 1, 1); cg.rotateX(-Math.PI / 2);
    this.caustMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uT: { value: 0 }, uTint: { value: new THREE.Color(0xbfffee) } },
      vertexShader: 'varying vec2 vP; void main(){ vP = (modelMatrix*vec4(position,1.)).xz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 vP; uniform float uT; uniform vec3 uTint; void main(){ vec2 p=vP*0.9; float a=sin(p.x*1.3+uT*0.8+sin(p.y*1.1-uT*0.5))*sin(p.y*1.5-uT*0.7+sin(p.x*0.9+uT*0.6)); float b=sin((p.x-p.y)*2.2+uT*1.1)*sin((p.x+p.y)*1.8-uT*0.9); float c=pow(clamp(a*0.5+0.5,0.,1.),6.0)+pow(clamp(b*0.5+0.5,0.,1.),7.0); float d=length(p)*0.08; gl_FragColor=vec4(uTint, clamp(c*0.55,0.,0.7)*(1.0-clamp(d*0.12,0.,0.8))); }',
    });
    this.caust = new THREE.Mesh(cg, this.caustMat); this.caust.position.y = 0.25; U.add(this.caust);
    // pedras, corais, algas (instanciados)
    const rockG = new THREE.DodecahedronGeometry(0.6, 0);
    this.rocks = new THREE.InstancedMesh(rockG, new THREE.MeshStandardMaterial({ color: 0x7d7568, roughness: 0.9 }), this.lowQ ? 14 : 26);
    const coralG = new THREE.ConeGeometry(0.22, 1.1, 6); coralG.translate(0, 0.55, 0);
    const nCoral = this.lowQ ? 18 : 36;
    this.corals = new THREE.InstancedMesh(coralG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }), nCoral);
    const weedG = new THREE.PlaneGeometry(0.22, 1.6, 1, 4); weedG.translate(0, 0.8, 0);
    this.weedMat = new THREE.MeshStandardMaterial({ color: 0x2f9a55, side: THREE.DoubleSide, roughness: 0.8 });
    this.weedMat.onBeforeCompile = (sh) => {
      sh.uniforms.uT94 = this._uT = this._uT || { value: 0 };
      sh.vertexShader = 'uniform float uT94;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float sw = transformed.y*transformed.y*0.25; transformed.x += sin(uT94*1.6 + instanceMatrix[3].x*0.7 + instanceMatrix[3].z*0.5)*sw; transformed.z += cos(uT94*1.2 + instanceMatrix[3].z*0.6)*sw*0.6;');
    };
    const nWeed = this.lowQ ? 40 : 90;
    this.weeds = new THREE.InstancedMesh(weedG, this.weedMat, nWeed);
    const coralCols = IS_NEON ? [0xff3fa8, 0x29f0ff, 0xb45cff, 0xff9a3c, 0x45ff9a] : [0xff7f6b, 0xffb347, 0xd86bd8, 0xff5f8f, 0xf2d16b, 0x7ad7c4];
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), col = new THREE.Color();
    let seed = 94; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    this._decor = [];
    const place = (mesh, n, fn) => { for (let i = 0; i < n; i++) { const a = rnd() * TAU, r = 4 + Math.sqrt(rnd()) * 62; const o = { dx: Math.cos(a) * r, dz: Math.sin(a) * r, ry: rnd() * TAU, s: 0.6 + rnd() * 0.9, c: i }; fn && fn(o, i); this._decor.push({ mesh, i, o }); } };
    place(this.rocks, this.rocks.count);
    place(this.corals, nCoral, (o, i) => { this.corals.setColorAt(i, col.setHex(coralCols[i % coralCols.length])); });
    place(this.weeds, nWeed);
    for (const d of this._decor) { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), d.o.ry); s.set(d.o.s, d.o.s * (d.mesh === this.weeds ? 0.8 + d.o.s * 0.5 : 1), d.o.s); m4.compose(v.set(d.o.dx, 0, d.o.dz), q, s); d.mesh.setMatrixAt(d.i, m4); }
    this.rocks.frustumCulled = this.corals.frustumCulled = this.weeds.frustumCulled = false;
    U.add(this.rocks, this.corals, this.weeds);
    this._m4 = m4; this._q = q; this._s = s; this._vv = v;
    // raios de sol (god rays)
    this.rays = new THREE.Group(); U.add(this.rays);
    const rayG = new THREE.PlaneGeometry(1.5, 8.5, 1, 1);
    const rc = rayG.attributes.uv; const rcol = []; for (let i = 0; i < rc.count; i++) { const u = rc.getX(i), v = rc.getY(i); const a = Math.sin(u * Math.PI) * Math.pow(v, 1.6); rcol.push(a, a, a); } rayG.setAttribute('color', new THREE.Float32BufferAttribute(rcol, 3));
    this.rayMat = new THREE.MeshBasicMaterial({ color: IS_NEON ? 0x9ffcff : 0xdffcff, vertexColors: true, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    for (let i = 0; i < (this.lowQ ? 5 : 9); i++) { const g2 = new THREE.Group(); const a = i * 2.4, rr = 3 + (i % 4) * 3.2; for (const ry of [0, Math.PI / 2]) { const r = new THREE.Mesh(rayG, this.rayMat); r.rotation.y = ry; g2.add(r); } g2.position.set(Math.cos(a) * rr, -4.0, Math.sin(a) * rr); g2.rotation.z = 0.2; this.rays.add(g2); }
    // bolhas
    const nB = this.lowQ ? 40 : 80;
    const bp = new Float32Array(nB * 3);
    this.bub = [];
    for (let i = 0; i < nB; i++) this.bub.push({ x: 0, y: -99, z: 0, vy: 0.6, life: 0, ph: Math.random() * TAU });
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3));
    this.bubPts = new THREE.Points(bg, new THREE.PointsMaterial({ color: 0xe8fdff, size: 0.16, transparent: true, opacity: 0.75, depthWrite: false }));
    this.bubPts.frustumCulled = false; U.add(this.bubPts);
  }

  _buildFish() {
    const F = this.fishRoot = new THREE.Group(); F.name = 'agua94_peixes'; F.visible = false; this.root.add(F);
    const low = this.lowQ;
    const add = (sp, school) => { const f = makeFish(sp, this.geos, this.mats); F.add(f.root); const o = Object.assign(f, { x: 0, y: -3, z: 0, h: 0, pitch: 0, spd: 1, school, ph: Math.random() * TAU, jump: 0, dash: 0, placed: false }); this.fish.push(o); return o; };
    const byId = (id) => SPECIES.find(s => s.id === id);
    // grandes do mar
    this.seaBig = ['manta', 'espada', 'garoupa', 'tartaruga'].slice(0, low ? 3 : 4).map(id => add(byId(id), null));
    // grandes/médios do rio
    this.riverBig = ['tucunare', 'dourado-rio', 'tucunare'].slice(0, low ? 2 : 3).map(id => add(byId(id), null));
    const schoolIds = ['listrado', 'azul', 'dourado', 'coral', 'neon', 'palhaco', 'prata'];
    const nSchools = low ? 4 : 6, per = low ? 6 : 9;
    for (let s = 0; s < nSchools; s++) {
      const sp = byId(schoolIds[s % schoolIds.length]);
      const sc = { sp, members: [], cx: 0, cy: -2.5, cz: 0, a: Math.random() * TAU, turn: 0, burst: 0, river: sp.where === 'river' };
      for (let i = 0; i < per; i++) sc.members.push(add(sp, sc));
      this.schools.push(sc);
    }
  }

  _buildFx() {
    // anéis de ondulação ao redor do personagem
    this.rings = [];
    const rg = new THREE.RingGeometry(0.8, 1.0, 28); rg.rotateX(-Math.PI / 2);
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0xeafcff, transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.renderOrder = 3; this.root.add(m); this.rings.push({ m, t: 99 }); }
    // respingos
    const n = 36; const p = new Float32Array(n * 3);
    this.drops = []; for (let i = 0; i < n; i++) this.drops.push({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, life: 0 });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.dropPts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xf2feff, size: 0.14, transparent: true, opacity: 0.9, depthWrite: false }));
    this.dropPts.frustumCulled = false; this.root.add(this.dropPts);
  }

  // ---------------- interface: botões Mergulhar / Subir (só na água, só toque)
  _buildUI() {
    const st = document.createElement('style'); st.id = 'agua94Css';
    st.textContent = '.a94btn{position:fixed;z-index:24;width:66px;height:66px;border-radius:50%;border:2px solid rgba(190,245,255,.85);background:rgba(12,60,84,.62);color:#eafcff;font:700 11px/1.1 system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:0;touch-action:none;user-select:none;-webkit-user-select:none;box-shadow:0 0 12px rgba(41,200,255,.35)}.a94btn b{font-size:22px;font-weight:700;line-height:1}.a94btn.on{background:rgba(41,200,255,.55)}.a94btn[hidden]{display:none}';
    document.head.appendChild(st);
    const mk = (id, icon, label) => { const b = document.createElement('button'); b.type = 'button'; b.id = id; b.className = 'a94btn'; b.hidden = true; b.setAttribute('aria-label', label); const i = document.createElement('b'); i.textContent = icon; const s = document.createElement('span'); s.textContent = label; b.appendChild(i); b.appendChild(s); document.body.appendChild(b); return b; };
    this.btnDive = mk('a94Dive', '⤓', 'Mergulhar');
    this.btnRise = mk('a94Rise', '⤒', 'Subir');
    const hold = (b, set) => {
      const on = (e) => { e.preventDefault(); set(true); b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (_) { } };
      const off = () => { set(false); b.classList.remove('on'); };
      b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
      b.addEventListener('contextmenu', e => e.preventDefault());
    };
    hold(this.btnDive, (v) => { this.mDive = v; });
    hold(this.btnRise, (v) => { this.mRise = v; });
    this._placeT = 0;
  }

  _bindKeys() {
    addEventListener('keydown', (e) => { this.keys.add(e.code); });
    addEventListener('keyup', (e) => { this.keys.delete(e.code); });
    addEventListener('blur', () => { this.keys.clear(); this.mDive = false; this.mRise = false; });
  }

  _visible(el) { if (!el || el.hidden) return false; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2; }
  _placeButtons() {
    const W = innerWidth, H = innerHeight, bw = 66, gap = 10;
    const obs = [];
    const els = document.querySelectorAll('button, #stick, #stickZone, #knob, a, input, [role=button]');
    for (const el of els) { if (el === this.btnDive || el === this.btnRise) continue; if (!this._visible(el)) continue; if (el.id === 'stickZone') continue; obs.push(el.getBoundingClientRect()); }
    const pad = 6;
    const hit = (l, t, w, h) => { for (const o of obs) if (l < o.right + pad && l + w > o.left - pad && t < o.bottom + pad && t + h > o.top - pad) return true; return false; };
    const cands = [];
    // coluna vertical e linha horizontal em vários pontos
    for (let y = 70; y < H - 2 * bw - gap - 6; y += 14) { cands.push([W - bw - 10, y, 'v']); cands.push([10, y, 'v']); cands.push([W * 0.5 - bw - 5, y, 'h']); }
    for (let x = 10; x < W - 2 * bw - gap - 6; x += 14) { cands.push([x, H - bw - 10, 'h']); cands.push([x, 70, 'h']); }
    // preferência: perto do grupo de botões da direita, acima dele
    const btns = document.getElementById('btns');
    if (btns && this._visible(btns)) { const r = btns.getBoundingClientRect(); cands.unshift([r.left - bw - 12, r.bottom - 2 * bw - gap, 'v'], [r.right - bw, r.top - 2 * bw - gap - 10, 'v'], [r.left - 2 * bw - gap - 12, r.bottom - bw, 'h']); }
    for (const [x0, y0, mode] of cands) {
      const x = Math.round(x0), y = Math.round(y0);
      const w = mode === 'v' ? bw : 2 * bw + gap, h = mode === 'v' ? 2 * bw + gap : bw;
      if (x < 4 || y < 4 || x + w > W - 4 || y + h > H - 4) continue;
      if (hit(x, y, w, h)) continue;
      this.btnDive.style.left = x + 'px'; this.btnDive.style.top = y + 'px';
      this.btnRise.style.left = (mode === 'v' ? x : x + bw + gap) + 'px'; this.btnRise.style.top = (mode === 'v' ? y + bw + gap : y) + 'px';
      this._placed = { x, y, mode }; return true;
    }
    return false;
  }

  overlaps() {
    const out = [];
    const mine = [this.btnDive, this.btnRise].filter(b => !b.hidden);
    if (!mine.length) return out;
    const els = document.querySelectorAll('button, #stick, #knob, a, input, [role=button]');
    for (const b of mine) {
      const r = b.getBoundingClientRect();
      for (const el of els) { if (el === this.btnDive || el === this.btnRise) continue; if (!this._visible(el)) continue; const o = el.getBoundingClientRect(); if (r.left < o.right && r.right > o.left && r.top < o.bottom && r.bottom > o.top) out.push((b.id) + ' x ' + (el.id || el.className || el.tagName)); }
    }
    if (mine.length === 2) { const a = mine[0].getBoundingClientRect(), b = mine[1].getBoundingClientRect(); if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) out.push('dive x rise'); }
    return out;
  }

  // ---------------- som procedural leve
  _snd(kind) {
    try {
      const A = this.G.audio; const ctx = A && A.ctx; if (!ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      if (kind === 'splash') {
        const len = Math.floor(ctx.sampleRate * 0.45); const buf = ctx.createBuffer(1, len, ctx.sampleRate); const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
        const src = ctx.createBufferSource(); src.buffer = buf; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 0.7;
        const g = ctx.createGain(); g.gain.value = 0.22; src.connect(f); f.connect(g); g.connect(ctx.destination); src.start(now);
      } else {
        const o = ctx.createOscillator(); o.type = 'sine'; const g = ctx.createGain();
        o.frequency.setValueAtTime(420 + Math.random() * 300, now); o.frequency.exponentialRampToValueAtTime(1100 + Math.random() * 400, now + 0.09);
        g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(this.under ? 0.05 : 0.035, now + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
        o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + 0.13);
      }
    } catch (_) { }
  }

  _splash(x, y, z, k = 1) {
    let n = 0;
    for (const d of this.drops) { if (d.life > 0) continue; const a = Math.random() * TAU, s = (0.8 + Math.random() * 1.6) * k; d.x = x; d.y = y; d.z = z; d.vx = Math.cos(a) * s; d.vz = Math.sin(a) * s; d.vy = (1.8 + Math.random() * 1.8) * k; d.life = 0.7; if (++n >= 14) break; }
  }
  _ripple(x, z, y) { const r = this.rings.find(r => r.t > 2.2) || this.rings[0]; r.t = 0; r.m.visible = true; r.m.position.set(x, y + 0.04, z); }

  _eligible() {
    const G = this.G, p = G.player;
    if (!G.started || !p || p.vehicle) return false;
    if (G.jet && G.jet.on) return false;
    const pr = G.nov && G.nov.get && G.nov.get('prancha517'); if (pr && pr.on) return false;
    if (G.powers && (G.powers.fly || G.powers.lev)) return false;
    if (G.bail && G.bail.mode && G.bail.mode !== 'swim') return false;
    return true;
  }

  update(dt, t) {
    this.t = t;
    const G = this.G, p = G.player;
    if (!p) return;
    const body = this._eligible() ? waterBodyAt(p.x, p.z) : null;
    const inWater = !!body && p.y < WATER_Y + 0.6;
    const surf = WATER_Y + waveH(p.x, p.z, t);
    const floor = baseGroundY(p.x, p.z);
    const depth = inWater ? Math.max(0, surf - floor) : 0;
    const hk = clamp(G.hero && G.hero.heightK || 1, 0.8, 1.5), swimD = 1.25 * hk;
    const wasIn = this.state !== 'dry';
    if (!inWater) {
      this.state = 'dry'; this.body = null; this.sub = 0; this.subTarget = 0;
    } else {
      this.body = body;
      const swimming = !!p.swim || depth >= swimD - 0.05;
      const K = this.keys;
      const dive = swimming && (K.has('ShiftLeft') || K.has('ShiftRight') || K.has('KeyC') || K.has('KeyQ') || this.mDive);
      const rise = K.has('Space') || K.has('KeyE') || this.mRise;
      const maxSub = Math.max(0, Math.min(depth - 0.55, surf - 0.35 - floor - 0.3));
      if (dive && !rise) this.subTarget = Math.min(maxSub, this.subTarget + dt * 1.7);
      else if (rise) this.subTarget = Math.max(0, this.subTarget - dt * 2.1);
      else if (this.subTarget > 0) this.subTarget = Math.max(0, this.subTarget - dt * 0.28); // empuxo leve
      if (!swimming) this.subTarget = 0;
      this.subTarget = Math.min(this.subTarget, maxSub);
      this.sub = lerp(this.sub, this.subTarget, Math.min(1, dt * 3.2));
      if (this.sub < 0.01 && this.subTarget === 0) this.sub = 0;
      if (this.sub > 0.45) this.state = 'diving'; else if (swimming) this.state = 'swimming'; else this.state = 'wading';
      if (!wasIn) { this._splash(p.x, surf, p.z, 1.2); this._ripple(p.x, p.z, surf); this._snd('splash'); }
      if (!this._tipShown && swimming) { this._tipShown = true; G.ui && G.ui.toast && G.ui.toast('🤿 Para mergulhar: segure Shift, C ou Q (ou o botão Mergulhar). Para subir: Espaço, E (ou Subir).', 5200); }
      // física: segue as ondas na superfície; mergulho leva o corpo para baixo
      if (swimming || this.sub > 0) {
        const base = Math.max(floor + 0.05, surf - swimD);
        const targetY = this.sub > 0 ? base - this.sub : base + (surf - WATER_Y) * 0.55;
        p.y = lerp(p.y, targetY, Math.min(1, dt * (this.sub > 0 ? 6 : 4)));
        p.vy = 0; p.grounded = true;
        const hero = G.hero;
        if (hero && hero.g) {
          const sp = Math.hypot(p.vx || 0, p.vz || 0);
          if (this.sub > 0.2) {
            hero.g.position.set(p.x, p.y + 0.55 * hk, p.z);
            hero.g.rotation.x = lerp(hero.g.rotation.x, 1.35, Math.min(1, dt * 4));
            hero.pose('walk', 0.45 + Math.min(0.4, sp * 0.1), dt); // braçadas e pernas
          } else if (swimming) {
            hero.g.position.y = p.y + (hero.g.position.y - p.y) * 0.0 + 0.7 * hk * (hero.g.rotation.x > 0.3 ? 1 : 0.6);
          }
        }
      }
      // ondulações e respingos
      const spd = Math.hypot(p.vx || 0, p.vz || 0);
      this._ripT -= dt;
      if (this._ripT <= 0 && this.sub < 0.3) { this._ripT = spd > 0.4 ? 0.45 : 1.1; this._ripple(p.x, p.z, surf); }
      if (spd > 1.2 && this.sub < 0.3) { this._lastSplash -= dt; if (this._lastSplash <= 0) { this._lastSplash = 0.3; this._splash(p.x - Math.sin(p.h) * 0.4, surf, p.z - Math.cos(p.h) * 0.4, 0.6); } }
    }
    this._updateFx(dt, surf);
    // botões
    const touch = document.body.classList.contains('touch');
    const show = touch && inWater && (this.state === 'swimming' || this.state === 'diving' || this.state === 'wading');
    if (show) {
      this.btnDive.hidden = false; this.btnRise.hidden = false;
      this._placeT -= dt; if (this._placeT <= 0 || !this._placed) { this._placeT = 0.5; this._placeButtons(); }
    } else if (!this.btnDive.hidden) { this.btnDive.hidden = true; this.btnRise.hidden = true; this.mDive = this.mRise = false; }
    // peixes e cenário
    const cam = G.camera;
    const camUnder = cam && cam.position.y < WATER_Y + waveH(cam.position.x, cam.position.z, t) - 0.05;
    const wantUnder = this.state === 'diving' && camUnder;
    this._updateUnderwater(dt, t, inWater, camUnder);
    this._updateFish(dt, t, inWater || camUnder, body || this._lastBody);
    if (body) this._lastBody = body;
    this.depth = depth;
    this._animateSwim(dt);
    this._r2Env(dt, t);
  }

  _updateFx(dt, surf) {
    for (const r of this.rings) { if (!r.m.visible) continue; r.t += dt; const k = r.t / 2.2; if (k >= 1) { r.m.visible = false; continue; } const s = 0.6 + k * 2.6; r.m.scale.set(s, 1, s); r.m.material.opacity = 0.55 * (1 - k); }
    const arr = this.dropPts.geometry.attributes.position.array; let any = false;
    this.drops.forEach((d, i) => { if (d.life > 0) { any = true; d.life -= dt; d.vy -= 9 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.y < WATER_Y - 0.2) d.life = 0; } arr[i * 3] = d.x; arr[i * 3 + 1] = d.life > 0 ? d.y : -999; arr[i * 3 + 2] = d.z; });
    if (any || this._dropsWere) this.dropPts.geometry.attributes.position.needsUpdate = true;
    this._dropsWere = any;
  }

  _applyFog() {
    const scene = this.G.scene, fog = scene.fog;
    const f = this._fogFor(this.body || this._lastBody);
    if (fog) { fog.color.setHex(f.c); if (fog.isFogExp2) fog.density = f.d; else { fog.near = 2; fog.far = 70; } }
    if (scene.background && scene.background.isColor) scene.background.setHex(f.c);
  }
  _fogFor(body) {
    if (body === 'river') return { c: 0x0e4d45, d: 0.05 };
    if (IS_NEON) return { c: 0x062b42, d: 0.05 };
    return { c: 0x0a4c6e, d: 0.048 };
  }

  _updateUnderwater(dt, t, inWater, camUnder) {
    const G = this.G, p = G.player, cam = G.camera;
    const scene = G.scene;
    const active = !!camUnder && (inWater || this.state === 'diving' || (cam && waterBodyAt(cam.position.x, cam.position.z)));
    this.under = !!active;
    this.uw.visible = !!active || (this.fishRoot.visible && false);
    if (active) {
      const fog = scene.fog;
      if (fog && !this._fogSaved) this._fogSaved = { fog, color: fog.color.clone(), density: fog.density, near: fog.near, far: fog.far, bg: scene.background && scene.background.isColor ? scene.background.clone() : null };
      const f = this._fogFor(this.body || this._lastBody);
      if (fog) { fog.color.lerp(this._fc || (this._fc = new THREE.Color()), 0); fog.color.setHex(f.c); if (fog.isFogExp2) fog.density = f.d; else { fog.near = 2; fog.far = 70; } }
      if (scene.background && scene.background.isColor) scene.background.setHex(f.c);
      const river = (this.body || this._lastBody) === 'river';
      this.surfMat.color.setHex(river ? 0x3f9f86 : IS_NEON ? 0x1f8fd0 : 0x1f9fc4);
      
      this.floorMat.color.setHex(river ? 0x9c8a62 : 0xe2cf9c);
      this.surfMat.map.offset.set((t * 0.012) % 1, (t * 0.008) % 1); this.caustMat.uniforms.uT.value = t; if (this._uT) this._uT.value = t;
      const cx = p.x, cz = p.z;
      this.surf.position.set(cx, WATER_Y + waveH(cx, cz, t) - 0.02, cz);
      // fundo acompanha o relevo local
      const fy = Math.min(baseGroundY(cx, cz), WATER_Y - 1.2);
      this.uw.userData.fy = fy;
      this.floor.position.set(Math.round(cx / 4) * 4, fy + 0.04, Math.round(cz / 4) * 4);
      this.caust.position.set(cx, fy + 0.3, cz);
      this.rays.position.set(cx, WATER_Y, cz);
      this.rayMat.opacity = 0.1 + 0.04 * Math.sin(t * 0.7);
      // decoração pousada no fundo real
      const m4 = this._m4;
      for (const d of this._decor) {
        const x = cx + d.o.dx, z = cz + d.o.dz;
        const gy = waterBodyAt(x, z) ? baseGroundY(x, z) : 999;
        this._q.setFromAxisAngle(this._up || (this._up = new THREE.Vector3(0, 1, 0)), d.o.ry);
        const sc = gy > 900 ? 0.0001 : d.o.s;
        this._s.set(sc, sc * (d.mesh === this.weeds ? 0.8 + d.o.s * 0.5 : 1), sc);
        m4.compose(this._vv.set(x, gy > 900 ? -50 : gy, z), this._q, this._s); d.mesh.setMatrixAt(d.i, m4);
      }
      this.rocks.instanceMatrix.needsUpdate = this.corals.instanceMatrix.needsUpdate = this.weeds.instanceMatrix.needsUpdate = true;
      // bolhas do personagem
      this._bubT -= dt;
      if (this.state === 'diving' && this._bubT <= 0) { this._bubT = 0.16; const b = this.bub.find(b => b.life <= 0); if (b) { b.x = p.x + Math.sin(p.h) * 0.35 + (Math.random() - 0.5) * 0.2; b.y = p.y + 1.25; b.z = p.z + Math.cos(p.h) * 0.35 + (Math.random() - 0.5) * 0.2; b.vy = 0.9 + Math.random() * 0.5; b.life = 4; b.ph = Math.random() * TAU; } if (Math.random() < 0.25) this._snd('bubble'); }
    } else if (this._fogSaved) {
      const s = this._fogSaved; s.fog.color.copy(s.color); if (s.fog.isFogExp2) s.fog.density = s.density; else { s.fog.near = s.near; s.fog.far = s.far; }
      if (s.bg && scene.background && scene.background.isColor) scene.background.copy(s.bg);
      this._fogSaved = null;
    }
    const arr = this.bubPts.geometry.attributes.position.array; let anyB = false;
    this.bub.forEach((b, i) => { if (b.life > 0) { anyB = true; b.life -= dt; b.y += b.vy * dt; if (b.y > WATER_Y - 0.05) b.life = 0; arr[i * 3] = b.x + Math.sin(t * 3 + b.ph) * 0.06; arr[i * 3 + 1] = b.y; arr[i * 3 + 2] = b.z + Math.cos(t * 2.6 + b.ph) * 0.06; } else { arr[i * 3 + 1] = -999; } });
    if (anyB || this._bubWere) this.bubPts.geometry.attributes.position.needsUpdate = true;
    this._bubWere = anyB;
    this.bubPts.visible = !!active;
  }

  _depthRange(x, z, t) {
    const surf = WATER_Y + waveH(x, z, t);
    const fl = baseGroundY(x, z);
    return { surf, fl, top: surf - 0.7, bot: fl + 0.45 };
  }

  _updateFish(dt, t, active, body) {
    const G = this.G, p = G.player;
    const show = !!active;
    this.fishRoot.visible = show;
    if (!show) return;
    const b = body || 'sea';
    const diving = this.state === 'diving';
    // realoca peixes quando o jogador muda de corpo d'água ou se afastou
    if (this._fishBody !== b || !this._fishAnchor || Math.hypot(p.x - this._fishAnchor[0], p.z - this._fishAnchor[1]) > 70) {
      this._fishBody = b; this._fishAnchor = [p.x, p.z];
      for (const f of this.fish) f.placed = false;
      for (const sc of this.schools) sc.placed = false;
    }
    const findSpot = (minR, maxR, wantBody) => {
      for (let k = 0; k < 24; k++) { const a = Math.random() * TAU, r = minR + Math.random() * (maxR - minR); const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (waterBodyAt(x, z) === wantBody && WATER_Y - baseGroundY(x, z) > 2.2) return [x, z]; }
      return null;
    };
    const px = p.x, py = p.y + 0.8, pz = p.z;
    const yaw = this.G.camYaw || 0, fwx = Math.sin(yaw), fwz = Math.cos(yaw);
    const anim = (f, spdK) => { for (const a of f.anim) a(t + f.phase, spdK); };
    // grandes
    for (const f of this.fish) {
      if (f.school) continue;
      const mine = f.sp.where === b;
      f.root.visible = mine;
      if (!mine) continue;
      if (!f.placed) { const s = findSpot(7, 22, b); if (!s) continue; f.x = s[0]; f.z = s[1]; f.h = Math.random() * TAU; f.placed = true; f.cx = s[0]; f.cz = s[1]; f.slot = this.fish.filter(q => !q.school).indexOf(f); }
      if (diving) { const side = ((f.slot || 0) - 1) * 4.5, fwd = 9 + (f.slot || 0) * 2.5; const ax = px + fwx * fwd + fwz * side, az = pz + fwz * fwd - fwx * side; if (waterBodyAt(ax, az) === b) { f.cx = lerp(f.cx, ax, 0.05); f.cz = lerp(f.cz, az, 0.05); } }
      f.ph += dt;
      // órbita lenta em torno de um centro, com curvas suaves
      const R = f.sp.kind === 'manta' ? 13 : 9;
      const w = (f.sp.kind === 'turtle' ? 0.12 : 0.2);
      const tx = f.cx + Math.cos(t * w + f.phase) * R, tz = f.cz + Math.sin(t * w * 1.3 + f.phase) * R * 0.7;
      let dx = tx - f.x, dz = tz - f.z;
      // curioso quando o jogador mergulha: aproxima-se, mas desvia se muito perto
      const dpx = px - f.x, dpz = pz - f.z, dp = Math.hypot(dpx, dpz);
      if (diving && dp < 26) { const k = dp < 4.5 + f.sp.size ? -1.2 : 0.55; dx += dpx / (dp || 1) * k * 8; dz += dpz / (dp || 1) * k * 8; }
      if (waterBodyAt(f.x + Math.sin(f.h) * 4, f.z + Math.cos(f.h) * 4) !== b) { dx += (p.x - f.x) * 0.5; dz += (p.z - f.z) * 0.5; }
      const want = Math.atan2(dx, dz);
      const dh = angDiff(f.h, want); f.h += dh * Math.min(1, dt * 1.2);
      const spd = (f.sp.kind === 'turtle' ? 0.8 : f.sp.kind === 'manta' ? 1.5 : 1.7) * (diving ? 1.15 : 1);
      f.spd = lerp(f.spd, spd, Math.min(1, dt * 2));
      f.x += Math.sin(f.h) * f.spd * dt; f.z += Math.cos(f.h) * f.spd * dt;
      const dr = this._depthRange(f.x, f.z, t);
      let ty = lerp(dr.bot, dr.top, f.sp.kind === 'manta' ? 0.62 : 0.45) + Math.sin(t * 0.5 + f.phase) * 0.35;
      if (diving && dp < 20) ty = lerp(ty, clamp(py, dr.bot, dr.top), 0.35);
      const prevY = f.y; f.y = lerp(f.y, clamp(ty, dr.bot, dr.top), Math.min(1, dt * 1.5));
      f.pitch = lerp(f.pitch, clamp(Math.atan2(f.y - prevY, Math.max(0.01, f.spd * dt)) * 0.5, -0.4, 0.4), Math.min(1, dt * 3));
      f.root.position.set(f.x, f.y, f.z); f.root.rotation.set(0, 0, 0); f.root.rotation.y = f.h; f.root.rotation.x = -f.pitch;
      if (f.sp.kind !== 'turtle' && f.sp.kind !== 'manta') f.root.rotation.z = clamp(-dh * 0.6, -0.35, 0.35);
      anim(f, clamp(f.spd / 2, 0.2, 1));
    }
    // cardumes
    for (const sc of this.schools) {
      const okBody = sc.sp.where ? sc.sp.where === b : true;
      if (!okBody) { for (const m of sc.members) m.root.visible = false; continue; }
      if (!sc.placed) { const s = findSpot(5, 16, b); if (!s) { for (const m of sc.members) m.root.visible = false; continue; } sc.cx = s[0]; sc.cz = s[1]; sc.placed = true; sc.idx = this.schools.indexOf(sc); sc.a = Math.random() * TAU; for (const m of sc.members) { m.x = sc.cx + (Math.random() - 0.5) * 2; m.z = sc.cz + (Math.random() - 0.5) * 2; m.y = -2.5; } }
      sc.burst -= dt;
      if (sc.burst < -3 - Math.random() * 3) { sc.burst = 1.2; } // disparada brincalhona periódica
      const burst = sc.burst > 0;
      // centro do cardume: órbita + curvas; perto do jogador quando ele mergulha
      let gx = px, gz = pz;
      const dpc = Math.hypot(px - sc.cx, pz - sc.cz);
      if (!diving) { gx = sc.cx + Math.cos(t * 0.15 + sc.members[0].phase) * 6; gz = sc.cz + Math.sin(t * 0.15 + sc.members[0].phase) * 6; }
      else if (dpc < 3.2) { gx = sc.cx + (sc.cx - px) * 2; gz = sc.cz + (sc.cz - pz) * 2; } // desvia suave
      else { const k = (sc.idx || 0) - 2.5, side = k * 2.6, fwd = 6.5 + Math.abs(k) * 1.2; const ax = px + fwx * fwd + fwz * side, az = pz + fwz * fwd - fwx * side; if (waterBodyAt(ax, az) === b) { gx = ax + Math.cos(t * 0.7 + k) * 1.2; gz = az + Math.sin(t * 0.7 + k) * 1.2; } }
      const dx = gx - sc.cx, dz = gz - sc.cz;
      const want = Math.atan2(dx, dz);
      sc.a += angDiff(sc.a, want) * Math.min(1, dt * (burst ? 2.2 : 0.9));
      const cs = (burst ? 3.4 : 1.3) * (diving ? 1.1 : 1);
      const nx = sc.cx + Math.sin(sc.a) * cs * dt, nz = sc.cz + Math.cos(sc.a) * cs * dt;
      if (waterBodyAt(nx, nz) === b) { sc.cx = nx; sc.cz = nz; } else { sc.a += 1.2 * dt + 0.05; sc.cx += (p.x - sc.cx) * dt * 0.3; sc.cz += (p.z - sc.cz) * dt * 0.3; }
      const dr = this._depthRange(sc.cx, sc.cz, t);
      const tyC = diving ? clamp(py + 0.2, dr.bot + 0.3, dr.top) : lerp(dr.bot, dr.top, 0.55);
      sc.cy = lerp(sc.cy, tyC + Math.sin(t * 0.6 + sc.members[0].phase) * 0.25, Math.min(1, dt * 1.2));
      sc.members.forEach((m, i) => {
        m.root.visible = true;
        const oa = i * 2.399 + t * 0.3, orr = 0.45 + (i % 4) * 0.32;
        const fx = Math.sin(sc.a), fz = Math.cos(sc.a);
        const tx = sc.cx + Math.cos(oa) * orr * 0.8 - fx * (i % 3) * 0.35, tz = sc.cz + Math.sin(oa) * orr * 0.8 - fz * (i % 3) * 0.35;
        const ty = sc.cy + Math.sin(oa * 1.3) * 0.3;
        const k = Math.min(1, dt * (burst ? 4 : 2.6));
        const ox = m.x, oz = m.z;
        m.x = lerp(m.x, tx, k); m.z = lerp(m.z, tz, k); m.y = lerp(m.y, clamp(ty, dr.bot, dr.top + 0.2), k);
        const mvx = m.x - ox, mvz = m.z - oz; const ms = Math.hypot(mvx, mvz) / Math.max(dt, 1e-3);
        if (ms > 0.05) m.h += angDiff(m.h, Math.atan2(mvx, mvz)) * Math.min(1, dt * 6);
        // pequenos saltos brincalhões perto da superfície quando o jogador está por perto
        m.jump -= dt;
        let jy = 0;
        if (m.jump < -6 - (i % 5) && !diving && Math.hypot(m.x - px, m.z - pz) < 18) m.jump = 1.0;
        if (m.jump > 0) { const u = 1 - m.jump; jy = Math.sin(u * Math.PI) * Math.max(0, dr.surf + 0.35 - m.y); }
        m.root.position.set(m.x, m.y + jy, m.z);
        m.root.rotation.set(0, m.h, 0);
        if (m.jump > 0) m.root.rotation.x = -Math.cos((1 - m.jump) * Math.PI) * 0.6;
        anim(m, clamp(ms / 1.6, 0.25, 1.2));
      });
    }
  }

  cam(camera, dt) {
    if (this.state !== 'diving' || this.sub < 0.5) { this._camUnder = false; return false; }
    const G = this.G, p = G.player;
    const t = this.t;
    const yaw = G.camYaw || 0, pit = clamp(G.camPitch || 0.15, -0.3, 0.9);
    const D = 4.6;
    const fx = p.x, fy = p.y + 0.9, fz = p.z;
    // vista 3/4 lateral: mostra o perfil do mergulhador deitado (braçadas e pernadas bem visíveis)
    const bx = -Math.sin(yaw), bz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    let cx = fx + (bx * 0.62 + rx * 0.78) * D, cz = fz + (bz * 0.62 + rz * 0.78) * D, cy = fy + 0.25 + Math.sin(pit) * D * 0.3;
    const surf = WATER_Y + waveH(cx, cz, t);
    const fl = baseGroundY(cx, cz);
    cy = Math.min(cy, fy - 0.15); // câmera na altura do corpo, dentro do volume
    cy = clamp(cy, fl + 0.45, Math.min(surf - 0.85, WATER_Y - 0.7));
    if (!this._camUnder) { this._cp = new THREE.Vector3(cx, cy, cz); this._camUnder = true; }
    const k = Math.min(1, (dt || 0.016) * 5);
    this._cp.x = lerp(this._cp.x, cx, k); this._cp.y = lerp(this._cp.y, cy, k); this._cp.z = lerp(this._cp.z, cz, k);
    const s2 = WATER_Y + waveH(this._cp.x, this._cp.z, t);
    if (this._cp.y > Math.min(s2 - 0.75, WATER_Y - 0.62)) this._cp.y = Math.min(s2 - 0.75, WATER_Y - 0.62);
    camera.position.copy(this._cp);
    camera.lookAt(fx + Math.sin(yaw) * 1.2, fy + 0.55, fz + Math.cos(yaw) * 1.2);
    return true;
  }

  info() {
    const cam = this.G.camera;
    const vis = this.fish.filter(f => f.root.visible && this.fishRoot.visible);
    const species = {};
    for (const f of vis) species[f.sp.id] = (species[f.sp.id] || 0) + 1;
    return {
      state: this.state, body: this.body, sub: +this.sub.toFixed(2), depth: +(this.depth || 0).toFixed(2), under: this.under,
      player: { x: +this.G.player.x.toFixed(1), y: +this.G.player.y.toFixed(2), z: +this.G.player.z.toFixed(1) },
      camY: cam ? +cam.position.y.toFixed(2) : null, waterY: WATER_Y,
      fishVisible: vis.length, bigVisible: vis.filter(f => f.sp.big).length, smallVisible: vis.filter(f => !f.sp.big).length,
      species, speciesNames: [...new Set(vis.map(f => f.sp.name))],
      sizes: vis.map(f => f.sp.size),
      buttons: { dive: !this.btnDive.hidden, rise: !this.btnRise.hidden, placed: this._placed || null },
      overlaps: this.overlaps(), submerged: !!this.submerged, skyHidden: !!this._skyHidden, pose: this._dbgPose || null, heroRotX: this.G.hero && this.G.hero.g ? +this.G.hero.g.rotation.x.toFixed(3) : null,
      fog: this.G.scene.fog ? { color: '#' + this.G.scene.fog.color.getHexString(), density: this.G.scene.fog.density } : null,
    };
  }

  _expose() {
    const self = this;
    const api = {
      info: () => self.info(),
      getWaveHeight,
      waterBodyAt,
      species: SPECIES.map(s => ({ id: s.id, name: s.name, size: s.size, big: !!s.big })),
      // teste: teleporta o jogador a pé para dentro da água (mar ou rio)
      goto(body) {
        const G = self.G, p = G.player;
        const cands = body === 'river' ? [[-115, 0], [-115, 60], [-100, -60], [-130, 100]] : [[620, 160], [640, 200], [660, -200], [600, 280], [540, -120], [500, 200]];
        const ib = []; self.G.scene.traverse(o => { if (o.isMesh && o.name && o.name.startsWith('ilha')) { o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); ib.push(bb); } });
        const inIsle = (x, z) => ib.some(b => x > b.min.x - 14 && x < b.max.x + 14 && z > b.min.z - 14 && z < b.max.z + 14);
        for (const [x, z] of cands) if (waterBodyAt(x, z) === body && WATER_Y - baseGroundY(x, z) > 2.2 && !inIsle(x, z)) { if (p.vehicle && G.exitCar) G.exitCar(); G.teleport(x, z, body === 'river' ? Math.PI / 2 : Math.PI / 2); p.y = WATER_Y - 1.3; self.sub = self.subTarget = 0; return { x, z }; }
        return null;
      },
      setDive(v) { self.mDive = !!v; },
      setRise(v) { self.mRise = !!v; },
    };
    window.__agua94 = api; this.G.agua94 = api;
  }
}


// ======================= ACDM-94 rodada 2: imersão total + braçadas/pernadas =======================
const _v94a = new THREE.Vector3(), _v94b = new THREE.Vector3(), _v94c = new THREE.Vector3(), _v94d = new THREE.Vector3();
const _q94a = new THREE.Quaternion(), _q94b = new THREE.Quaternion(), _q94c = new THREE.Quaternion();

// gira o objeto para que a direção local 'axisLocal' (do osso até o filho) aponte para 'dirW' (mundo)
function aimAxis(obj, axisLocal, dirW) {
  if (!obj || !obj.parent) return;
  obj.updateWorldMatrix(true, false);
  obj.getWorldQuaternion(_q94a);
  _v94a.copy(axisLocal).applyQuaternion(_q94a).normalize();
  _v94b.copy(dirW).normalize();
  _q94b.setFromUnitVectors(_v94a, _v94b);
  _q94a.premultiply(_q94b);
  obj.parent.getWorldQuaternion(_q94c).invert();
  obj.quaternion.copy(_q94c.multiply(_q94a));
  obj.updateWorldMatrix(false, true);
}
function axisToChild(obj, child, out) {
  obj.updateWorldMatrix(true, false); child.updateWorldMatrix(true, false);
  obj.getWorldPosition(_v94c); child.getWorldPosition(_v94d);
  out.copy(_v94d).sub(_v94c);
  // para o espaço local do objeto
  obj.getWorldQuaternion(_q94c).invert();
  out.applyQuaternion(_q94c);
  if (out.lengthSq() < 1e-8) out.set(0, 1, 0);
  return out.normalize();
}

export function installRound2(A) {
  const P = A.prototype;

  P._r2Init = function () {
    // cúpula de água: envolve a câmera 360°, esconde céu/cidade distante acima da linha d'água
    const domeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
      uniforms: { uCol: { value: new THREE.Color(0x0a4c6e) }, uTop: { value: new THREE.Color(0x2f9fc4) }, uSurfY: { value: 0 }, uT: { value: 0 } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: 'varying vec3 vW; uniform vec3 uCol; uniform vec3 uTop; uniform float uSurfY; uniform float uT; void main(){ float up = normalize(vW - cameraPosition).y; float k = smoothstep(-0.55, 0.75, up); vec3 c = mix(uCol*0.72, uTop, k); float band = 0.5+0.5*sin(vW.x*0.35+vW.z*0.27+uT*0.8); c += vec3(0.03,0.07,0.08)*band*k; gl_FragColor = vec4(c,1.0); }',
    });
    this.domeMat = domeMat;
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(60, 24, 16), domeMat);
    this.dome.name = 'agua94_cupula'; this.dome.renderOrder = -1000; this.dome.frustumCulled = false; this.dome.visible = false;
    this.root.add(this.dome);
    // teto da superfície visto por baixo (janela de Snell)
    const ceilMat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false,
      uniforms: { uT: { value: 0 }, uCol: { value: new THREE.Color(0x1d7fa6) }, uLite: { value: new THREE.Color(0xbdf3ff) }, uDeep: { value: new THREE.Color(0x0a4c6e) } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: [
        'varying vec3 vW; uniform float uT; uniform vec3 uCol; uniform vec3 uLite; uniform vec3 uDeep;',
        'void main(){',
        ' vec2 p = vW.xz;',
        ' float w1 = sin(p.x*0.9 + uT*1.1 + sin(p.y*0.7 - uT*0.6));',
        ' float w2 = sin(p.y*1.3 - uT*0.9 + sin(p.x*0.8 + uT*0.5));',
        ' float w3 = sin((p.x+p.y)*2.1 + uT*1.7)*sin((p.x-p.y)*1.7 - uT*1.3);',
        ' float rip = w1*0.4 + w2*0.4 + w3*0.35;',
        ' vec3 V = normalize(vW - cameraPosition);',
        ' float up = clamp(V.y, 0.0, 1.0);',
        ' float snell = smoothstep(0.42, 0.95, up + rip*0.08);', // janela de Snell: círculo claro acima
        ' float glint = pow(clamp(rip*0.5+0.5,0.0,1.0), 5.0);',
        ' vec3 c = mix(uDeep*1.15, uCol, smoothstep(0.0, 0.6, up));',
        ' c = mix(c, uLite, snell*0.75);',
        ' c += uLite * glint * (0.25 + 0.55*up);',
        ' float d = length(vW.xz - cameraPosition.xz);',
        ' c = mix(c, uDeep, smoothstep(18.0, 55.0, d));',
        ' gl_FragColor = vec4(c, 0.97);',
        '}'].join('\n'),
    });
    this.ceilMat = ceilMat;
    const cg = new THREE.CircleGeometry(140, 64, 0, TAU); cg.rotateX(Math.PI / 2);
    this.ceil = new THREE.Mesh(cg, ceilMat); this.ceil.name = 'agua94_teto'; this.ceil.renderOrder = -900; this.ceil.frustumCulled = false; this.ceil.visible = false;
    this.root.add(this.ceil);
    // plâncton em suspensão
    const nP = this.lowQ ? 90 : 180;
    const pp = new Float32Array(nP * 3); this.plankton = [];
    for (let i = 0; i < nP; i++) { const o = { dx: (Math.random() - 0.5) * 26, dy: -Math.random() * 7, dz: (Math.random() - 0.5) * 26, ph: Math.random() * TAU }; this.plankton.push(o); pp[i * 3] = 0; pp[i * 3 + 1] = -999; pp[i * 3 + 2] = 0; }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    this.plankPts = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xd8fbff, size: 0.07, transparent: true, opacity: 0.7, depthWrite: false, fog: false }));
    this.plankPts.frustumCulled = false; this.plankPts.visible = false; this.root.add(this.plankPts);
    // overlay CSS subaquático
    if (!document.getElementById('agua94OverlayCss')) {
      const st = document.createElement('style'); st.id = 'agua94OverlayCss';
      st.textContent = '#agua94Overlay{position:fixed;inset:0;pointer-events:none;z-index:5;opacity:0;transition:opacity .45s ease;background:radial-gradient(ellipse at 50% 38%, rgba(120,220,245,.10) 0%, rgba(20,120,160,.10) 45%, rgba(4,40,64,.42) 100%), linear-gradient(to bottom, rgba(170,240,255,.16) 0%, rgba(0,0,0,0) 28%)}#agua94Overlay.on{opacity:1}';
      document.head.appendChild(st);
    }
    let ov = document.getElementById('agua94Overlay');
    if (!ov) { ov = document.createElement('div'); ov.id = 'agua94Overlay'; ov.setAttribute('aria-hidden', 'true'); document.body.appendChild(ov); }
    this.overlay = ov;
    this.wallMat = new THREE.MeshBasicMaterial({ color: 0x0a4c6e, side: THREE.BackSide, fog: false });
    this.wall = new THREE.Mesh(new THREE.CylinderGeometry(46, 46, 70, 40, 1, true), this.wallMat);
    this.wall.name = 'agua94_parede'; this.wall.frustumCulled = false; this.wall.visible = false; this.wall.renderOrder = -950;
    this.root.add(this.wall);
    // bolhas redondas
    const bt = canvasTex(64, 64, (c) => { c.clearRect(0, 0, 64, 64); const g = c.createRadialGradient(32, 32, 6, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,0.15)'); g.addColorStop(0.7, 'rgba(220,250,255,0.55)'); g.addColorStop(0.9, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(32, 32, 30, 0, TAU); c.fill(); });
    this.bubPts.material.map = bt; this.bubPts.material.size = 0.22; this.bubPts.material.needsUpdate = true;
    this._skyHidden = null;
    this._strokePh = 0; this._kickPh = 0; this._posed = false; this._r2Limb = null;
    this._lastStroke = 0;
  };

  // ---------- céu / astros: esconder enquanto a câmera está submersa
  P._findSky = function () {
    if (this._skyObjs) return this._skyObjs;
    const out = [];
    for (const o of this.G.scene.children) {
      const m = o.material; const u = m && m.uniforms;
      if (u && u.turbidity) out.push(o);
      else if (o.isPoints && m && m.fog === false && m.sizeAttenuation === false) out.push(o);
      else if (o.isMesh && o.geometry && o.geometry.type === 'CircleGeometry' && m && m.fog === false && o.geometry.parameters && o.geometry.parameters.radius === 60) out.push(o);
      else if (o.isMesh && o.geometry && o.geometry.type === 'PlaneGeometry' && o.geometry.parameters && o.geometry.parameters.width === 8000) out.push(o);
    }
    this._skyObjs = out; return out;
  };
  P._hideSky = function (hide) {
    const objs = this._findSky();
    if (hide) {
      if (!this._skyHidden) { this._skyHidden = objs.map(o => o.visible); }
      for (const o of objs) o.visible = false;
    } else if (this._skyHidden) {
      objs.forEach((o, i) => { o.visible = this._skyHidden[i]; });
      this._skyHidden = null;
    }
  };

  P._r2Colors = function () {
    const body = this.body || this._lastBody;
    if (body === 'river') return { deep: 0x0e4d45, top: 0x2f9a86, ceil: 0x2a8f7a, lite: 0xc8ffe8 };
    if (IS_NEON) return { deep: 0x062b42, top: 0x0f5f86, ceil: 0x0e5a80, lite: 0x9ff0ff };
    return { deep: 0x0a4c6e, top: 0x1f86ad, ceil: 0x1d7fa6, lite: 0xbdf3ff };
  };

  // ---------- membros
  P._limbs = function () {
    const hero = this.G.hero; if (!hero) return null;
    const nov = this.G.nov; const av = nov && nov.get && nov.get('avatares597');
    if (av && av.activeCustom && av.avatars && av.avatars[hero.id]) {
      const A = av.avatars[hero.id];
      if (A.arms && A.legs && A.root && A.root.visible !== false) {
        const L = A.arms.find(a => a.s < 0) || A.arms[0], R = A.arms.find(a => a.s > 0) || A.arms[1];
        const lL = A.legs[0], lR = A.legs[1];
        return { kind: 'custom', armL: L.sh, foreL: L.fore, armR: R.sh, foreR: R.fore, legL: lL.hip, kneeL: lL.knee, legR: lR.hip, kneeR: lR.knee, head: A.head || null, torso: A.torso, axis: new THREE.Vector3(0, -1, 0), headAxis: new THREE.Vector3(0, 1, 0) };
      }
    }
    if (hero.rig && hero.rig.model) {
      let B = this._boneCache && this._boneCache.model === hero.rig.model ? this._boneCache : null;
      if (!B) {
        const bones = {}; hero.rig.model.traverse(o => { if (o.isBone) bones[o.name] = o; });
        if (bones.UpperArmL && bones.LowerArmL && bones.UpperLegL && bones.LowerLegL) {
          B = { model: hero.rig.model, b: bones, ax: {} };
          const ax = (a, c) => axisToChild(bones[a], bones[c], new THREE.Vector3());
          B.ax.armL = ax('UpperArmL', 'LowerArmL'); B.ax.armR = ax('UpperArmR', 'LowerArmR');
          B.ax.foreL = bones.PalmL ? ax('LowerArmL', 'PalmL') : B.ax.armL.clone(); B.ax.foreR = bones.PalmR ? ax('LowerArmR', 'PalmR') : B.ax.armR.clone();
          B.ax.legL = ax('UpperLegL', 'LowerLegL'); B.ax.legR = ax('UpperLegR', 'LowerLegR');
          B.ax.kneeL = bones.FootL ? ax('LowerLegL', 'FootL') : B.ax.legL.clone(); B.ax.kneeR = bones.FootR ? ax('LowerLegR', 'FootR') : B.ax.legR.clone();
          B.ax.head = bones.Head && bones.Head.children.length ? axisToChild(bones.Head, bones.Head.children.find(c => c.isBone) || bones.Head.children[0], new THREE.Vector3()) : new THREE.Vector3(0, 1, 0);
          this._boneCache = B;
        }
      }
      if (B) { const b = B.b; return { kind: 'rig', armL: b.UpperArmL, foreL: b.LowerArmL, armR: b.UpperArmR, foreR: b.LowerArmR, legL: b.UpperLegL, kneeL: b.LowerLegL, legR: b.UpperLegR, kneeR: b.LowerLegR, head: b.Head, torso: b.Torso || b.Abdomen, axis: null, ax: B.ax }; }
    }
    const fb = hero.fb;
    if (fb && fb.armL) return { kind: 'fb', armL: fb.armL, armR: fb.armR, legL: fb.legL, legR: fb.legR, head: fb.head, torso: fb.inner, axis: new THREE.Vector3(0, -1, 0), headAxis: new THREE.Vector3(0, 1, 0) };
    return null;
  };

  P._animateSwim = function (dt) {
    const G = this.G, p = G.player, hero = G.hero;
    if (!hero || !hero.g) return;
    const st = this.state;
    if (st !== 'swimming' && st !== 'diving') {
      if (this._posed) { this._posed = false; this._r2Restore = 1.2; hero.g.rotation.z = 0; hero.g.rotation.order = 'XYZ'; hero.g.rotation.x = 0; hero.g.quaternion.setFromEuler(hero.g.rotation); }
      else if (this._r2Restore > 0) { this._r2Restore -= dt; if (!p.swim && Math.abs(hero.g.rotation.x) > 0.001) { hero.g.rotation.x = 0; hero.g.rotation.z = 0; hero.g.quaternion.setFromEuler(hero.g.rotation); } }
      return;
    }
    const hk = clamp(hero.heightK || 1, 0.8, 1.5);
    const sp = Math.hypot(p.vx || 0, p.vz || 0);
    const diving = st === 'diving';
    const surf = WATER_Y + waveH(p.x, p.z, this.t);
    // ritmo das braçadas acompanha o movimento; parado mantém braçada suave de equilíbrio
    const rate = diving ? 2.2 + Math.min(2.2, sp * 0.55) : 2.6 + Math.min(3.2, sp * 0.8);
    this._strokePh = (this._strokePh + dt * rate) % TAU;
    this._kickPh = (this._kickPh + dt * (diving ? 7.5 : 9.5) * (0.75 + Math.min(0.6, sp * 0.15))) % TAU;
    const ph = this._strokePh;
    // postura do corpo
    hero.g.rotation.order = 'YXZ';
    let pitch;
    if (diving) {
      const dv = this.subTarget - this.sub; // >0 descendo
      pitch = Math.PI / 2 - 0.06 + (dv > 0.05 ? 0.3 : dv < -0.05 ? -0.28 : 0) + Math.sin(ph) * 0.04; // descendo: inclina para baixo; subindo: para cima
      // corpo deitado: a origem do grupo fica nos pés; ergue para o centro do corpo ficar na profundidade
      hero.g.position.set(p.x - Math.sin(p.h) * 0.85 * hk, p.y + 0.62 * hk, p.z - Math.cos(p.h) * 0.85 * hk);
    } else {
      pitch = Math.PI / 2 - 0.16 + Math.sin(ph) * 0.03; // deitado na linha d'água, leve inclinação
      hero.g.position.set(p.x - Math.sin(p.h) * 0.8 * hk, surf - 0.02 * hk + Math.sin(this.t * 2.2) * 0.025, p.z - Math.cos(p.h) * 0.8 * hk);
    }
    hero.g.rotation.x = pitch;
    hero.g.rotation.y = p.h;
    hero.g.rotation.z = Math.sin(this._kickPh) * 0.05; // leve ondulação do quadril
    hero.g.updateMatrixWorld(true);
    this._posed = true;

    const L = this._limbs(); if (!L) return;
    this._r2Limb = L.kind;
    const fwd = _fwd94 || (_fwd94 = new THREE.Vector3()); fwd.set(Math.sin(p.h), 0, Math.cos(p.h));
    const right = _rgt94 || (_rgt94 = new THREE.Vector3()); right.set(Math.cos(p.h), 0, -Math.sin(p.h));
    const up = _up94 || (_up94 = new THREE.Vector3(0, 1, 0));
    const D = _dir94 || (_dir94 = new THREE.Vector3());
    const ax = (name) => L.axis || L.ax[name];
    // ---- braços
    if (diving) {
      // nado peito: estende à frente juntos -> abre em arco para os lados -> empurra para trás -> recolhe
      const u = ph / TAU; // 0..1
      let f, s, d;
      if (u < 0.25) { const k = u / 0.25; f = 0.55 + 0.45 * k; s = 0.55 - 0.4 * k; d = 0.25 - 0.2 * k; }            // recuperação à frente
      else if (u < 0.5) { const k = (u - 0.25) / 0.25; f = 1.0 - 0.35 * k; s = 0.15 + 0.85 * k; d = 0.05 + 0.1 * k; }   // abre para os lados
      else if (u < 0.75) { const k = (u - 0.5) / 0.25; f = 0.65 - 1.25 * k; s = 1.0 - 0.35 * k; d = 0.15 + 0.25 * k; }  // empurra para trás
      else { const k = (u - 0.75) / 0.25; f = -0.6 + 1.15 * k; s = 0.65 - 0.1 * k; d = 0.4 - 0.15 * k; }               // volta
      for (const side of [-1, 1]) {
        const arm = side < 0 ? L.armL : L.armR, fore = side < 0 ? L.foreL : L.foreR;
        D.copy(fwd).multiplyScalar(f).addScaledVector(right, s * side).addScaledVector(up, -d);
        aimAxis(arm, ax(side < 0 ? 'armL' : 'armR'), D);
        if (fore) {
          const bend = u > 0.5 && u < 0.8 ? 0.55 : 0.12;
          D.copy(fwd).multiplyScalar(f + bend * 0.6).addScaledVector(right, s * side * (1 - bend * 0.5)).addScaledVector(up, -d - bend * 0.3);
          aimAxis(fore, ax(side < 0 ? 'foreL' : 'foreR'), D);
        }
      }
    } else {
      // nado crawl: braços alternados girando (entram à frente, puxam por baixo até atrás)
      for (const side of [-1, 1]) {
        const a = ph + (side < 0 ? 0 : Math.PI);
        const c = Math.cos(a), sn = Math.sin(a);
        const arm = side < 0 ? L.armL : L.armR, fore = side < 0 ? L.foreL : L.foreR;
        // c=1 braço à frente; c=-1 braço atrás; sn>0 fase de recuperação por cima/fora
        D.copy(fwd).multiplyScalar(c * 1.0).addScaledVector(up, -0.55 + Math.max(0, sn) * 0.35 + (c < 0 ? 0.1 : 0)).addScaledVector(right, side * (0.22 + Math.max(0, sn) * 0.45));
        aimAxis(arm, ax(side < 0 ? 'armL' : 'armR'), D);
        if (fore) {
          D.copy(fwd).multiplyScalar(c * 0.9 + 0.15).addScaledVector(up, -0.7 + Math.max(0, sn) * 0.6).addScaledVector(right, side * (0.15 + Math.max(0, sn) * 0.3));
          aimAxis(fore, ax(side < 0 ? 'foreL' : 'foreR'), D);
        }
      }
    }
    // ---- pernas: batida alternada (flutter kick)
    const kickAmp = diving ? 0.42 : 0.5;
    for (const side of [-1, 1]) {
      const k = Math.sin(this._kickPh + (side < 0 ? 0 : Math.PI));
      const leg = side < 0 ? L.legL : L.legR, knee = side < 0 ? L.kneeL : L.kneeR;
      // pernas apontam para trás (-fwd), oscilando para cima/baixo
      D.copy(fwd).multiplyScalar(-1).addScaledVector(up, k * kickAmp - 0.04).addScaledVector(right, side * 0.08);
      aimAxis(leg, ax(side < 0 ? 'legL' : 'legR'), D);
      if (knee) {
        const kk = Math.sin(this._kickPh + (side < 0 ? 0 : Math.PI) - 0.9); // joelho acompanha com atraso (chicote)
        D.copy(fwd).multiplyScalar(-1).addScaledVector(up, kk * kickAmp * 1.25 - 0.06).addScaledVector(right, side * 0.06);
        aimAxis(knee, ax(side < 0 ? 'kneeL' : 'kneeR'), D);
      }
    }
    // ---- cabeça: no mergulho alinhada ao corpo olhando à frente/baixo; na superfície erguida para respirar
    if (L.head) {
      const hax = L.headAxis || L.ax.head;
      if (diving) D.copy(fwd).multiplyScalar(1).addScaledVector(up, 0.25);
      else D.copy(fwd).multiplyScalar(0.55).addScaledVector(up, 0.85);
      // eixo da cabeça aponta para cima do crânio; quando deitado, "para cima do crânio" aponta para frente
      aimAxis(L.head, hax, D);
    }
    // bolhas a cada braçada (mãos) e pernada (pés)
    if (diving) {
      const cyc = Math.floor(ph / Math.PI);
      if (cyc !== this._lastStroke) { this._lastStroke = cyc; this._emitLimbBubbles(3); }
      this._kickBub = (this._kickBub || 0) - dt;
      if (this._kickBub <= 0) { this._kickBub = 0.22; this._emitLimbBubbles(1, true); }
    }
    // guarda ângulos para teste
    this._dbgPose = { kind: L.kind, pitch: +hero.g.rotation.x.toFixed(3), strokePh: +ph.toFixed(3), kickPh: +this._kickPh.toFixed(3), armL: L.armL ? [+L.armL.quaternion.x.toFixed(3), +L.armL.quaternion.y.toFixed(3), +L.armL.quaternion.z.toFixed(3), +L.armL.quaternion.w.toFixed(3)] : null, armR: L.armR ? [+L.armR.quaternion.x.toFixed(3), +L.armR.quaternion.y.toFixed(3), +L.armR.quaternion.z.toFixed(3), +L.armR.quaternion.w.toFixed(3)] : null, legL: L.legL ? [+L.legL.quaternion.x.toFixed(3), +L.legL.quaternion.y.toFixed(3), +L.legL.quaternion.z.toFixed(3), +L.legL.quaternion.w.toFixed(3)] : null, legR: L.legR ? [+L.legR.quaternion.x.toFixed(3), +L.legR.quaternion.y.toFixed(3), +L.legR.quaternion.z.toFixed(3), +L.legR.quaternion.w.toFixed(3)] : null, gy: +hero.g.position.y.toFixed(2) };
  };
  let _fwd94, _rgt94, _up94, _dir94;

  P._emitLimbBubbles = function (n, feet) {
    const p = this.G.player;
    for (let i = 0; i < n; i++) {
      const b = this.bub.find(b => b.life <= 0); if (!b) return;
      const back = feet ? -0.9 : 0.5;
      b.x = p.x + Math.sin(p.h) * back + (Math.random() - 0.5) * 0.6;
      b.y = p.y + 0.5 + Math.random() * 0.3;
      b.z = p.z + Math.cos(p.h) * back + (Math.random() - 0.5) * 0.6;
      b.vy = 0.8 + Math.random() * 0.6; b.life = 5; b.ph = Math.random() * TAU;
    }
  };

  // ---------- ambiente subaquático rodada 2
  P._r2Env = function (dt, t) {
    const G = this.G, cam = G.camera, p = G.player;
    const surfC = WATER_Y + waveH(cam.position.x, cam.position.z, t);
    const camUnder = cam.position.y < surfC - 0.05;
    const submerged = this.state === 'diving' && camUnder;
    this.submerged = submerged;
    const C = this._r2Colors();
    if (submerged) {
      this._hideSky(true);
      this.dome.visible = true; this.ceil.visible = true; this.plankPts.visible = true; this.wall.visible = true;
      this.wall.position.set(cam.position.x, WATER_Y - 33, cam.position.z); this.wallMat.color.setHex(C.deep);
      this.dome.position.copy(cam.position);
      this.domeMat.uniforms.uCol.value.setHex(C.deep); this.domeMat.uniforms.uTop.value.setHex(C.top); this.domeMat.uniforms.uT.value = t;
      const cx = cam.position.x, cz = cam.position.z;
      this.ceil.position.set(cx, WATER_Y + waveH(cx, cz, t) - 0.04, cz);
      this.ceilMat.uniforms.uT.value = t; this.ceilMat.uniforms.uCol.value.setHex(C.ceil); this.ceilMat.uniforms.uLite.value.setHex(C.lite); this.ceilMat.uniforms.uDeep.value.setHex(C.deep);
      // cenário subaquático sempre visível quando submerso
      this.uw.visible = true;
      this.rayMat.opacity = (IS_NEON ? 0.22 : 0.34) + 0.06 * Math.sin(t * 0.7);
      // plâncton acompanha a câmera
      const arr = this.plankPts.geometry.attributes.position.array;
      this.plankton.forEach((o, i) => {
        let x = cx + o.dx + Math.sin(t * 0.3 + o.ph) * 0.4, y = cam.position.y + o.dy + 2.5 + Math.sin(t * 0.5 + o.ph) * 0.2, z = cz + o.dz + Math.cos(t * 0.25 + o.ph) * 0.4;
        if (y > WATER_Y - 0.1) y -= 6;
        arr[i * 3] = x; arr[i * 3 + 1] = y; arr[i * 3 + 2] = z;
      });
      this.plankPts.geometry.attributes.position.needsUpdate = true;
      // névoa densa na cor profunda
      const fog = G.scene.fog;
      if (fog) { fog.color.setHex(C.deep); if (fog.isFogExp2) fog.density = 0.05; else { fog.near = 1.5; fog.far = 55; } }
      if (G.scene.background && G.scene.background.isColor) G.scene.background.setHex(C.deep);
      if (!this.overlay.classList.contains('on')) this.overlay.classList.add('on');
    } else {
      this._hideSky(false);
      if (this.dome.visible) { this.dome.visible = false; this.ceil.visible = false; this.plankPts.visible = false; this.wall.visible = false; }
      if (this.overlay.classList.contains('on')) this.overlay.classList.remove('on');
    }
  };
}

installRound2(Agua94);
