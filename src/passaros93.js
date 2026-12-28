// ACDM-93: Pássaros mansos acompanhantes — quando o jogador voa com a mochila a jato (G.jet.on)
// ou com a prancha voadora (nov prancha517 .on), um bando de 3–4 pássaros 3D se aproxima e acompanha
// por ~30 s, com a cabeça virada para o jogador ("pássaro manso olhando para a pessoa"); depois o bando
// sobe em arco e vai embora; ~30 s depois volta outro bando com paleta de cores diferente (nunca repete seguida).
// Carregado DEPOIS do JOGAR pelo hub src/t483.js (lazy): 0 KB no download inicial.
// Leveza: 4 aves em pool, geometrias e materiais compartilhados, zero alocação por quadro, sem luzes novas.
// Sem innerHTML, sem eval, sem rede.
import * as THREE from 'three';
import { clamp, lerp, angDiff } from './util.js';

export const PALETAS_93 = [
  { name: 'Arara Azul-Dourada', body: 0x1f5fd1, breast: 0xffc928, wing: 0x1646a8, tip: 0x0b2a6b, tail: 0x1b4fb8, head: 0x2f74e0, beak: 0x2a2a30 },
  { name: 'Tropical Esmeralda-Laranja', body: 0x12a35a, breast: 0xff8a1f, wing: 0x0c7d45, tip: 0x07532e, tail: 0x0f8f50, head: 0x1fbf6a, beak: 0xf2b233 },
  { name: 'Cardeal Rubi-Marfim', body: 0xd1182b, breast: 0xfff1dc, wing: 0xa8101f, tip: 0x3a0a10, tail: 0xb8121f, head: 0xe0233a, beak: 0xff9a2a },
  { name: 'Colibri Violeta-Turquesa', body: 0x7b3fd6, breast: 0x2fe0d0, wing: 0x5e2aa8, tip: 0x34155f, tail: 0x6a33bd, head: 0x8d52e6, beak: 0x1c1c22 },
  { name: 'Celeste Ciano-Prata', body: 0x22c8e6, breast: 0xe6edf5, wing: 0x159fbb, tip: 0x0c6478, tail: 0x1ab3cf, head: 0x3fd6f0, beak: 0xd9a441 },
  { name: 'Solara Ouro-Coral', body: 0xf2b632, breast: 0xff6f61, wing: 0xd99a1c, tip: 0x8a5a0a, tail: 0xe0a526, head: 0xffc94d, beak: 0x3a2a1a },
];

const ACCOMPANY_S = 30, COOLDOWN_S = 30, DEPART_S = 7;
// formação lateral/frontal (lado, frente, altura) relativa ao rumo do jogador — próxima, mas fora do centro da visão
const FORM = [[-2.3, 7.4, 2.3], [2.3, 7.4, 2.3], [-3.2, 5.6, 3.0], [3.2, 5.6, 3.0]];

function buildShared() {
  const g = {};
  g.body = new THREE.SphereGeometry(0.17, 14, 10); g.body.scale(1, 0.92, 1.75);
  g.breast = new THREE.SphereGeometry(0.13, 12, 8); g.breast.scale(0.95, 0.9, 1.25); g.breast.translate(0, -0.06, 0.1);
  // asa: leque alongado com penas, pivô na raiz (x=0)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.06); wingShape.quadraticCurveTo(0.32, 0.16, 0.78, 0.02);
  wingShape.quadraticCurveTo(0.7, -0.06, 0.6, -0.05); wingShape.quadraticCurveTo(0.52, -0.14, 0.42, -0.1);
  wingShape.quadraticCurveTo(0.3, -0.18, 0.2, -0.12); wingShape.quadraticCurveTo(0.08, -0.14, 0, -0.06); wingShape.closePath();
  g.wing = new THREE.ExtrudeGeometry(wingShape, { depth: 0.025, bevelEnabled: false, curveSegments: 6 }); g.wing.scale(1.25, 1.6, 1); // plano vertical: silhueta cheia vista de tras/frente
  g.wingTip = new THREE.ExtrudeGeometry(wingShape, { depth: 0.03, bevelEnabled: false, curveSegments: 6 }); g.wingTip.scale(0.52, 1.5, 1); g.wingTip.translate(0.56, -0.01, 0.004);
  const tailShape = new THREE.Shape();
  tailShape.moveTo(-0.05, 0); tailShape.lineTo(-0.2, -0.42); tailShape.quadraticCurveTo(0, -0.36, 0.2, -0.42); tailShape.lineTo(0.05, 0); tailShape.closePath();
  g.tail = new THREE.ExtrudeGeometry(tailShape, { depth: 0.025, bevelEnabled: false, curveSegments: 6 }); g.tail.rotateX(Math.PI); g.tail.scale(1.3, 1.2, 1); // leque vertical visivel por tras
  g.neck = new THREE.CylinderGeometry(0.055, 0.075, 0.16, 8);
  g.head = new THREE.SphereGeometry(0.105, 12, 9); g.head.scale(1, 0.98, 1.08);
  g.beak = new THREE.ConeGeometry(0.035, 0.13, 7); g.beak.rotateX(Math.PI / 2); g.beak.translate(0, -0.01, 0.15);
  g.eye = new THREE.SphereGeometry(0.026, 8, 6);
  g.eyeHi = new THREE.SphereGeometry(0.01, 6, 4);
  return g;
}

export class Passaros93 {
  constructor(G) {
    this.G = G;
    this.state = 'idle'; this.timer = 0; this.flockIndex = 0; this.paletteIdx = -1; this.count = 0;
    this.timeScale = 1; this.departByOff = false; this.t = 0;
    this.geo = buildShared();
    const mk = (c, extra) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55, metalness: 0.05, emissive: c, emissiveIntensity: 0.28 }, extra || {}));
    this.mat = {
      body: mk(0xffffff), breast: mk(0xffffff), wing: mk(0xffffff, { side: THREE.DoubleSide }), tip: mk(0xffffff, { side: THREE.DoubleSide }),
      tail: mk(0xffffff, { side: THREE.DoubleSide }), head: mk(0xffffff), beak: mk(0xffffff, { roughness: 0.35 }),
      eye: new THREE.MeshStandardMaterial({ color: 0x0a0a0e, roughness: 0.1, metalness: 0.2 }),
      eyeHi: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    };
    this.root = new THREE.Group(); this.root.name = 'passaros93'; this.root.visible = false;
    G.scene.add(this.root);
    this.birds = [];
    for (let i = 0; i < 4; i++) this.birds.push(this._makeBird(i));
    this._v = new THREE.Vector3(); this._prevH = 0; this._turn = 0;
    const self = this;
    G.passaros93 = {
      get state() { return self.state; }, get timer() { return Math.round(self.timer * 10) / 10; },
      get flockIndex() { return self.flockIndex; }, get paletteName() { return self.paletteIdx >= 0 ? PALETAS_93[self.paletteIdx].name : null; },
      get paletteIndex() { return self.paletteIdx; },
      get count() { return self.count; }, get active() { return self.root.visible; },
      get flying() { return self._flying(); }, get timeScale() { return self.timeScale; },
      palettes: PALETAS_93.map(p => p.name),
      // helper de teste: acelera o ciclo (ex.: 10 = 30 s viram 3 s) sem mudar o tempo real padrão (1)
      setTimeScale(s) { s = Number(s); self.timeScale = Number.isFinite(s) ? clamp(s, 0.1, 60) : 1; return self.timeScale; },
      info() { return self.info(); },
    };
  }

  _makeBird(i) {
    const g = this.geo, m = this.mat;
    const root = new THREE.Group(); root.visible = false;
    const body = new THREE.Group(); root.add(body);
    body.add(new THREE.Mesh(g.body, m.body), new THREE.Mesh(g.breast, m.breast));
    const tail = new THREE.Mesh(g.tail, m.tail); tail.position.set(0, -0.02, -0.27); body.add(tail);
    const wings = [];
    for (const s of [-1, 1]) {
      const piv = new THREE.Group(); piv.position.set(s * 0.1, 0.06, 0.04);
      const w = new THREE.Mesh(g.wing, m.wing), tip = new THREE.Mesh(g.wingTip, m.tip);
      if (s < 0) { w.scale.x = -1; tip.scale.x = -1; }
      piv.add(w, tip); body.add(piv); wings.push(piv);
    }
    const neck = new THREE.Group(); neck.position.set(0, 0.07, 0.24); body.add(neck);
    const nk = new THREE.Mesh(g.neck, m.body); nk.position.set(0, 0.05, 0.02); nk.rotation.x = 0.35; neck.add(nk);
    const head = new THREE.Mesh(g.head, m.head); head.position.set(0, 0.12, 0.06); neck.add(head);
    const beak = new THREE.Mesh(g.beak, m.beak); beak.position.copy(head.position); neck.add(beak);
    for (const s of [-1, 1]) {
      const e = new THREE.Mesh(g.eye, m.eye); e.position.set(s * 0.075, 0.14, 0.11); neck.add(e);
      const hi = new THREE.Mesh(g.eyeHi, m.eyeHi); hi.position.set(s * 0.083, 0.15, 0.125); neck.add(hi);
    }
    root.scale.setScalar(1.75);
    this.root.add(root);
    return { root, body, neck, wings, tail, phase: i * 1.7, x: 0, y: 0, z: 0, h: 0, vx: 0, vz: 0, side: i % 2 ? 1 : -1, dx: 0, dy: 0, dz: 0 };
  }

  _applyPalette(idx) {
    const p = PALETAS_93[idx], m = this.mat;
    m.body.color.setHex(p.body); m.body.emissive.setHex(p.body); m.breast.color.setHex(p.breast); m.breast.emissive.setHex(p.breast); m.wing.color.setHex(p.wing); m.wing.emissive.setHex(p.wing); m.tip.color.setHex(p.tip); m.tip.emissive.setHex(p.tip);
    m.tail.color.setHex(p.tail); m.tail.emissive.setHex(p.tail); m.head.color.setHex(p.head); m.head.emissive.setHex(p.head); m.beak.color.setHex(p.beak); m.beak.emissive.setHex(p.beak);
    this.paletteIdx = idx;
  }

  _flying() {
    const G = this.G, p = G.player;
    if (!G.started || !p || p.vehicle) return false;
    if (G.jet && G.jet.on) return true;
    const pr = G.nov && G.nov.get && G.nov.get('prancha517');
    return !!(pr && pr.on);
  }

  _nextPalette() {
    const n = PALETAS_93.length;
    if (this.paletteIdx < 0) return Math.floor(Math.random() * n);
    // nunca repete a anterior: escolhe entre as outras n-1
    return (this.paletteIdx + 1 + Math.floor(Math.random() * (n - 1))) % n;
  }

  _spawn() {
    const G = this.G, p = G.player;
    this.flockIndex++;
    this._applyPalette(this._nextPalette());
    this.count = (this.flockIndex % 2) ? 4 : 3;
    const s = Math.sin(p.h), c = Math.cos(p.h);
    for (let i = 0; i < 4; i++) {
      const b = this.birds[i];
      b.root.visible = i < this.count;
      if (i >= this.count) continue;
      // chegam de trás/lado, longe, e se aproximam suavemente
      const f = FORM[i];
      // chegam pela frente/lados, longe (nunca por tras da camera), e se aproximam suavemente
      b.x = p.x + s * (22 + i * 3) + c * f[0] * 2.4;
      b.z = p.z + c * (22 + i * 3) - s * f[0] * 2.4;
      b.y = p.y + 6 + i * 0.6;
      b.h = p.h; b.vx = 0; b.vz = 0;
    }
    this.root.visible = true;
    this.state = 'accompanying'; this.timer = 0; this.departByOff = false;
  }

  _startDepart(byOff) {
    this.state = 'departing'; this.timer = 0; this.departByOff = !!byOff;
    for (let i = 0; i < this.count; i++) {
      const b = this.birds[i];
      // arco suave: cada ave guarda sua direção de fuga (para cima e para o lado/frente)
      const a = b.h + b.side * (0.5 + i * 0.12);
      b.dx = Math.sin(a); b.dz = Math.cos(a); b.dy = 0;
    }
  }

  _hideAll() {
    for (const b of this.birds) b.root.visible = false;
    this.root.visible = false;
  }

  update(dt, t) {
    const G = this.G, p = G.player; if (!p) return;
    dt = Math.max(0, Math.min(0.05, dt || 0));
    this.t += dt;
    const now = performance.now();
    const wall = this._lastWall ? Math.min(2.5, (now - this._lastWall) / 1000) : dt;
    this._lastWall = now;
    this._wallDt = wall;
    const sdt = G.paused ? 0 : wall * this.timeScale;
    const flying = this._flying();

    switch (this.state) {
      case 'idle':
        if (flying) this._spawn();
        break;
      case 'accompanying':
        if (!flying) { this._startDepart(true); break; }
        this.timer += sdt;
        if (this.timer >= ACCOMPANY_S) this._startDepart(false);
        break;
      case 'departing':
        this.timer += sdt;
        if (this.timer >= DEPART_S) {
          this._hideAll();
          if (this.departByOff) { this.state = 'idle'; this.timer = 0; }
          else if (flying) { this.state = 'cooldown'; this.timer = 0; }
          else { this.state = 'idle'; this.timer = 0; }
        }
        break;
      case 'cooldown':
        if (!flying) { this.state = 'idle'; this.timer = 0; break; }
        this.timer += sdt;
        if (this.timer >= COOLDOWN_S) this._spawn();
        break;
    }

    if (this.state === 'accompanying' || this.state === 'departing') this._moveBirds(dt, p);
  }

  _moveBirds(dt, p) {
    dt = Math.max(dt, Math.min(0.25, this._wallDt || dt));
    const turnRaw = angDiff(this._prevH, p.h) / Math.max(dt, 1e-3); this._prevH = p.h;
    this._turn = lerp(this._turn, clamp(turnRaw, -3, 3), Math.min(1, dt * 4));
    const s = Math.sin(p.h), c = Math.cos(p.h);
    const k = 1 - Math.exp(-dt * 2.2);
    for (let i = 0; i < this.count; i++) {
      const b = this.birds[i]; if (!b.root.visible) continue;
      const f = FORM[i];
      let tx, ty, tz;
      if (this.state === 'accompanying') {
        const bob = Math.sin(this.t * 1.6 + b.phase) * 0.18;
        tx = p.x + c * f[0] + s * f[1];
        tz = p.z - s * f[0] + c * f[1];
        ty = p.y + f[2] + bob;
      } else {
        const u = this.timer;
        b.dx = b.dx; // direção fixa de fuga
        tx = b.x + b.dx * 14 * dt * 3; tz = b.z + b.dz * 14 * dt * 3;
        ty = b.y + (3 + u * 1.2) * dt * 3;
      }
      const ox = b.x, oz = b.z;
      b.x += (tx - b.x) * k; b.z += (tz - b.z) * k; b.y += (ty - b.y) * k;
      const mvx = b.x - ox, mvz = b.z - oz;
      if (mvx * mvx + mvz * mvz > 1e-6) {
        const want = Math.atan2(mvx, mvz);
        b.h += angDiff(b.h, want) * Math.min(1, dt * 5);
      } else if (this.state === 'accompanying') {
        b.h += angDiff(b.h, p.h) * Math.min(1, dt * 3);
      }
      b.root.position.set(b.x, b.y, b.z);
      b.root.rotation.set(0, b.h, 0);
      // leve inclinação do corpo nas curvas
      const bank = this.state === 'accompanying' ? clamp(-this._turn * 0.22, -0.5, 0.5) : b.side * -0.25;
      b.body.rotation.z = lerp(b.body.rotation.z, bank, Math.min(1, dt * 4));
      b.body.rotation.x = lerp(b.body.rotation.x, this.state === 'departing' ? -0.18 : 0, Math.min(1, dt * 3));
      // asas batendo suavemente com fase própria
      const flap = Math.sin(this.t * (this.state === 'departing' ? 11 : 8.5) + b.phase);
      const ang = 0.35 + flap * 0.5;
      b.wings[0].rotation.z = -ang; b.wings[1].rotation.z = ang;
      b.tail.rotation.z = Math.sin(this.t * 2.1 + b.phase) * 0.08;
      // cabeça olhando para o jogador (manso)
      let hy = 0, hp = 0;
      if (this.state === 'accompanying') {
        const wx = p.x - b.x, wz = p.z - b.z, wy = (p.y + 1.3) - (b.y + 0.2);
        const local = angDiff(b.h, Math.atan2(wx, wz));
        hy = clamp(local, -1.35, 1.35);
        hp = clamp(-Math.atan2(wy, Math.hypot(wx, wz)), -0.6, 0.6);
      } else { hy = b.side * 0.1; }
      b.neck.rotation.y = lerp(b.neck.rotation.y, hy, Math.min(1, dt * 3.5));
      b.neck.rotation.x = lerp(b.neck.rotation.x, hp, Math.min(1, dt * 3.5));
      b.neck.rotation.z = -b.body.rotation.z * 0.6;
    }
  }

  info() {
    const p = this.G.player;
    const birds = [];
    for (let i = 0; i < this.count; i++) {
      const b = this.birds[i]; if (!b.root.visible) continue;
      const wx = p.x - b.x, wz = p.z - b.z;
      const lookErr = Math.abs(angDiff(b.h + b.neck.rotation.y, Math.atan2(wx, wz)));
      birds.push({ x: +b.x.toFixed(2), y: +b.y.toFixed(2), z: +b.z.toFixed(2), dist: +Math.hypot(wx, b.y - p.y, wz).toFixed(2), lookErrDeg: Math.round(lookErr * 180 / Math.PI), headYaw: +b.neck.rotation.y.toFixed(2) });
    }
    return { state: this.state, timer: Math.round(this.timer * 10) / 10, flockIndex: this.flockIndex, paletteName: this.paletteIdx >= 0 ? PALETAS_93[this.paletteIdx].name : null, paletteIndex: this.paletteIdx, count: this.count, visible: birds.length, active: this.root.visible, flying: this._flying(), timeScale: this.timeScale, birds };
  }
}
