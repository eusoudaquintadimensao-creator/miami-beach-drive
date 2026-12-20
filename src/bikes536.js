// t536 (t528u): Bicicletas e Patinetes Elétricos jogáveis ao longo da praia, calçadão e píer
// Carregamento preguiçoso via src/t483.js (0 KB no download inicial). 100% DOM API, zero marcas registradas.
import * as THREE from 'three';
import {
  BOUNDS, SHORE_X, WATER_Y, HOOKS,
  surfaceY, groundY, walkable, collide, onPier, rayBlock,
} from './world.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const safeNum = (v, fb = 0) => (Number.isFinite(v) ? v : fb);
const angDiff = (a, b) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
};

function makeEl(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
}

// 7 estações distribuídas ao longo do calçadão, píer da praia e areia firme (14 veículos: 7 bikes + 7 patinetes)
const STATIONS = [
  { id: 'calcadao-central', name: 'Calçadão Central',    x: 318.5, z: -138,  h: 0.0,         zone: 'calcadao' },
  { id: 'pier-praia',       name: 'Píer da Praia',       x: 336.0, z: -299,  h: Math.PI / 2, zone: 'pier' },
  { id: 'calcadao-norte',   name: 'Calçadão Norte',      x: 318.5, z: -420,  h: 0.0,         zone: 'calcadao' },
  { id: 'areia-norte',      name: 'Praia Areia Norte',   x: 346.0, z: -260,  h: 0.0,         zone: 'praia' },
  { id: 'quiosques-orla',   name: 'Orla Quiosques',      x: 318.5, z: 20,    h: Math.PI,     zone: 'calcadao' },
  { id: 'areia-sul',        name: 'Praia Areia Sul',     x: 345.0, z: 140,   h: Math.PI,     zone: 'praia' },
  { id: 'calcadao-sul',     name: 'Mirante Orla Sul',    x: 318.5, z: 420,   h: Math.PI,     zone: 'calcadao' },
];

const PALETTE_SOLARA = {
  bike:    [0xff5c8a, 0x26d0c9, 0xffca3a, 0x45df93, 0x39a4ff, 0xff8642, 0xa878ff],
  scooter: [0x29e3d8, 0xff6e9c, 0xffd152, 0x58e68a, 0x50b4ff, 0xff9854, 0xb68bff],
  accent:  '#26d0c9',
  accent2: '#ffd166',
  rack:    0xdce6f2,
  beacon:  0x28e5d8,
};

const PALETTE_NEON = {
  bike:    [0x00f0ff, 0xff2e97, 0x7cff4f, 0xb55cff, 0xffae00, 0x00d9ff, 0xff4fd8],
  scooter: [0xff2e97, 0x00f0ff, 0xb55cff, 0x7cff4f, 0xffae00, 0x33f5ff, 0xff5ca8],
  accent:  '#00f0ff',
  accent2: '#ff2e97',
  rack:    0x27354f,
  beacon:  0x00f0ff,
};

export class Bikes536 {
  constructor(G) {
    this.G = G;
    this.isNeon = !!(G && G.SAVE_KEY && /neon|cyber|nd/i.test(G.SAVE_KEY)) || /neon/i.test(document.title || '');
    this.pal = this.isNeon ? PALETTE_NEON : PALETTE_SOLARA;
    this.vehicles = [];
    this.stations = [];
    this.beacons = [];
    this.active = null; // veículo montado atualmente
    this.near = null;   // veículo mais próximo a pé (< 3.6m)
    this._t = 0;
    this._audio = { ctx: null };
    this._bellCount = 0;
    this._jumpCount = 0;
    this._keys = { jump: false, boost: false, bell: false };
    this._btnBoost = false;
    this._camPos = new THREE.Vector3();
    this._camLook = new THREE.Vector3();
    this._camInit = false;
    this._steerVis = 0;

    this.root = new THREE.Group();
    this.root.name = 'bikes536';
    if (G && G.scene) G.scene.add(this.root);

    this._initSharedGeo();
    this._buildAll();
    this._registerMap();
    this._injectStyles();
    this._buildUI();
    this._bindKeys();

    if (G) G.bikes536 = this;
  }

  _initSharedGeo() {
    this._geo = {
      // Bicicleta
      bikeTire:   new THREE.TorusGeometry(0.34, 0.048, 8, 22),
      bikeRim:    new THREE.TorusGeometry(0.285, 0.016, 6, 20),
      bikeHub:    new THREE.CylinderGeometry(0.035, 0.035, 0.09, 8).rotateX(Math.PI / 2),
      bikeSpoke:  new THREE.BoxGeometry(0.56, 0.012, 0.012),
      bikeTube:   new THREE.CylinderGeometry(0.024, 0.024, 1, 8),
      bikeBar:    new THREE.CylinderGeometry(0.018, 0.018, 0.62, 8).rotateZ(Math.PI / 2),
      bikeGrip:   new THREE.CylinderGeometry(0.024, 0.024, 0.12, 8).rotateZ(Math.PI / 2),
      bikeSaddle: new THREE.BoxGeometry(0.15, 0.06, 0.27),
      bikePedal:  new THREE.BoxGeometry(0.09, 0.026, 0.075),
      bikeCrank:  new THREE.BoxGeometry(0.022, 0.18, 0.022),
      bikeRing:   new THREE.CylinderGeometry(0.085, 0.085, 0.018, 14).rotateZ(Math.PI / 2),
      bikeLight:  new THREE.SphereGeometry(0.048, 8, 8),
      // Patinete elétrico
      scTire:     new THREE.TorusGeometry(0.125, 0.038, 8, 16),
      scHub:      new THREE.CylinderGeometry(0.08, 0.08, 0.065, 10).rotateZ(Math.PI / 2),
      scDeck:     new THREE.BoxGeometry(0.24, 0.055, 0.88),
      scLed:      new THREE.BoxGeometry(0.26, 0.022, 0.82),
      scStem:     new THREE.CylinderGeometry(0.026, 0.032, 1.02, 8),
      scBar:      new THREE.CylinderGeometry(0.018, 0.018, 0.52, 8).rotateZ(Math.PI / 2),
      scDisp:     new THREE.BoxGeometry(0.11, 0.035, 0.075),
      // Bicicletário / Estação
      rackBase:   new THREE.BoxGeometry(1.1, 0.07, 4.4),
      rackHoop:   new THREE.TorusGeometry(0.36, 0.03, 6, 14, Math.PI),
      rackPost:   new THREE.CylinderGeometry(0.045, 0.055, 2.35, 8),
      rackSign:   new THREE.BoxGeometry(0.72, 0.36, 0.08),
      rackRing:   new THREE.TorusGeometry(0.26, 0.03, 6, 16),
    };
    this._mat = {
      tire:    new THREE.MeshStandardMaterial({ color: 0x1a1e26, roughness: 0.88, metalness: 0.08 }),
      metal:   new THREE.MeshStandardMaterial({ color: 0xcbd6e2, roughness: 0.32, metalness: 0.78 }),
      dark:    new THREE.MeshStandardMaterial({ color: 0x222938, roughness: 0.65, metalness: 0.25 }),
      saddle:  new THREE.MeshStandardMaterial({ color: 0x1c2028, roughness: 0.72, metalness: 0.1 }),
      head:    new THREE.MeshBasicMaterial({ color: 0xfff8d6, toneMapped: false }),
      tail:    new THREE.MeshBasicMaterial({ color: 0xff2d4a, toneMapped: false }),
      rack:    new THREE.MeshStandardMaterial({ color: this.pal.rack, roughness: 0.42, metalness: 0.55 }),
      beacon:  new THREE.MeshBasicMaterial({ color: this.pal.beacon, toneMapped: false }),
      disp:    new THREE.MeshBasicMaterial({ color: this.isNeon ? 0x00f0ff : 0x56f7d2, toneMapped: false }),
    };
  }

  _safeSpot(x, z, isPier) {
    let sx = x, sz = z;
    if (!isPier) {
      sx = clamp(sx, 308, SHORE_X - 24);
      const sy0 = safeNum(surfaceY(sx, sz), 0);
      const pos = { x: sx, z: sz };
      for (let i = 0; i < 4; i++) {
        const hit = collide(pos, 0.75, false, sy0 + 0.45);
        if (!hit) break;
      }
      sx = clamp(pos.x, 308, SHORE_X - 24);
      sz = clamp(pos.z, BOUNDS.z0 + 30, BOUNDS.z1 - 30);
    }
    const sy = safeNum(surfaceY(sx, sz), 0);
    return { x: sx, y: sy, z: sz };
  }

  _buildRack(st, idx) {
    const isPier = st.zone === 'pier';
    const spot = this._safeSpot(st.x, st.z, isPier);
    const g = new THREE.Group();
    g.position.set(spot.x, spot.y, spot.z);
    if (isPier) g.rotation.y = Math.PI / 2;

    const base = new THREE.Mesh(this._geo.rackBase, this._mat.dark);
    base.position.y = 0.035;
    g.add(base);

    // 3 arcos de bicicletário
    for (const dz of [-1.4, 0, 1.4]) {
      const hoop = new THREE.Mesh(this._geo.rackHoop, this._mat.rack);
      hoop.position.set(0, 0.06, dz);
      hoop.rotation.y = Math.PI / 2;
      g.add(hoop);
    }

    // Totem sinalizador da estação
    const post = new THREE.Mesh(this._geo.rackPost, this._mat.rack);
    post.position.set(-0.38, 1.18, -1.95);
    g.add(post);

    const signMat = new THREE.MeshStandardMaterial({
      color: this.isNeon ? 0x101c33 : 0x163854,
      emissive: this.isNeon ? 0x004e66 : 0x0a2e3d,
      roughness: 0.35,
      metalness: 0.3,
    });
    const sign = new THREE.Mesh(this._geo.rackSign, signMat);
    sign.position.set(-0.38, 2.25, -1.95);
    g.add(sign);

    const ring = new THREE.Mesh(this._geo.rackRing, this._mat.beacon);
    ring.position.set(-0.38, 2.66, -1.95);
    g.add(ring);
    this.beacons.push(ring);

    this.root.add(g);
    this.stations.push({ id: st.id, name: st.name, x: spot.x, y: spot.y, z: spot.z, zone: st.zone, group: g });
    return spot;
  }

  _makeWheel(tireGeo, rimGeo, hubGeo, spokeGeo, rimMat) {
    const w = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, this._mat.tire);
    tire.rotation.y = Math.PI / 2;
    w.add(tire);
    if (rimGeo) {
      const rim = new THREE.Mesh(rimGeo, rimMat || this._mat.metal);
      rim.rotation.y = Math.PI / 2;
      w.add(rim);
    }
    const hub = new THREE.Mesh(hubGeo, this._mat.metal);
    hub.rotation.z = Math.PI / 2;
    w.add(hub);
    if (spokeGeo) {
      for (let i = 0; i < 3; i++) {
        const sp = new THREE.Mesh(spokeGeo, this._mat.metal);
        sp.rotation.y = Math.PI / 2;
        sp.rotation.x = (i * Math.PI) / 3;
        w.add(sp);
      }
    }
    return w;
  }

  _addTube(parent, mat, p1, p2) {
    const a = new THREE.Vector3(p1[0], p1[1], p1[2]);
    const b = new THREE.Vector3(p2[0], p2[1], p2[2]);
    const len = a.distanceTo(b);
    const m = new THREE.Mesh(this._geo.bikeTube, mat);
    m.scale.set(1, len, 1);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    parent.add(m);
    return m;
  }

  _createBikeMesh(colorHex) {
    const g = new THREE.Group();
    const lean = new THREE.Group();
    g.add(lean);

    const frameMat = new THREE.MeshStandardMaterial({
      color: this.isNeon ? 0x182235 : colorHex,
      emissive: this.isNeon ? colorHex : 0x000000,
      emissiveIntensity: this.isNeon ? 0.35 : 0,
      roughness: 0.32,
      metalness: 0.55,
    });
    const ledMat = new THREE.MeshBasicMaterial({ color: colorHex, toneMapped: false });
    const rimMat = this.isNeon ? ledMat : this._mat.metal;

    // Roda traseira (z = -0.58)
    const rearW = this._makeWheel(this._geo.bikeTire, this._geo.bikeRim, this._geo.bikeHub, this._geo.bikeSpoke, rimMat);
    rearW.position.set(0, 0.36, -0.58);
    lean.add(rearW);

    // Quadro tubular em diamante (+Z = frente)
    this._addTube(lean, frameMat, [0, 0.38, -0.06], [0, 0.86, -0.26]); // tubo do selim
    this._addTube(lean, frameMat, [0, 0.84, -0.24], [0, 0.88, 0.34]);  // tubo superior
    this._addTube(lean, frameMat, [0, 0.38, -0.06], [0, 0.82, 0.34]);  // tubo inferior
    this._addTube(lean, frameMat, [0.06, 0.36, -0.58], [0, 0.38, -0.06]);  // chainstay D
    this._addTube(lean, frameMat, [-0.06, 0.36, -0.58], [0, 0.38, -0.06]); // chainstay E
    this._addTube(lean, frameMat, [0.06, 0.36, -0.58], [0, 0.82, -0.24]);  // seatstay D
    this._addTube(lean, frameMat, [-0.06, 0.36, -0.58], [0, 0.82, -0.24]); // seatstay E

    // Selim + canote
    this._addTube(lean, this._mat.metal, [0, 0.84, -0.25], [0, 0.98, -0.29]);
    const saddle = new THREE.Mesh(this._geo.bikeSaddle, this._mat.saddle);
    saddle.position.set(0, 1.0, -0.29);
    lean.add(saddle);

    // Lanterna traseira
    const tail = new THREE.Mesh(this._geo.bikeLight, this._mat.tail);
    tail.scale.setScalar(0.75);
    tail.position.set(0, 0.92, -0.44);
    lean.add(tail);

    // Pedivela e pedais giratórios
    const crank = new THREE.Group();
    crank.position.set(0, 0.38, -0.06);
    const ring = new THREE.Mesh(this._geo.bikeRing, this._mat.metal);
    ring.position.x = 0.06;
    crank.add(ring);
    const armL = new THREE.Mesh(this._geo.bikeCrank, this._mat.metal);
    armL.position.set(-0.09, 0.08, 0);
    crank.add(armL);
    const pedL = new THREE.Mesh(this._geo.bikePedal, this._mat.dark);
    pedL.position.set(-0.15, 0.16, 0);
    crank.add(pedL);
    const armR = new THREE.Mesh(this._geo.bikeCrank, this._mat.metal);
    armR.position.set(0.09, -0.08, 0);
    crank.add(armR);
    const pedR = new THREE.Mesh(this._geo.bikePedal, this._mat.dark);
    pedR.position.set(0.15, -0.16, 0);
    crank.add(pedR);
    lean.add(crank);

    // Garfo + guidão articulados (pivot em z = 0.36)
    const fork = new THREE.Group();
    fork.position.set(0, 0.86, 0.36);
    this._addTube(fork, frameMat, [0.06, -0.5, 0.22], [0, 0.04, 0]);
    this._addTube(fork, frameMat, [-0.06, -0.5, 0.22], [0, 0.04, 0]);
    this._addTube(fork, this._mat.metal, [0, 0.02, 0], [0, 0.22, -0.04]);

    const bar = new THREE.Mesh(this._geo.bikeBar, this._mat.metal);
    bar.position.set(0, 0.22, -0.05);
    fork.add(bar);
    const gripL = new THREE.Mesh(this._geo.bikeGrip, this._mat.dark);
    gripL.position.set(-0.29, 0.22, -0.05);
    fork.add(gripL);
    const gripR = new THREE.Mesh(this._geo.bikeGrip, this._mat.dark);
    gripR.position.set(0.29, 0.22, -0.05);
    fork.add(gripR);

    // Farol frontal
    const head = new THREE.Mesh(this._geo.bikeLight, this._mat.head);
    head.position.set(0, 0.16, 0.08);
    fork.add(head);

    // Roda dianteira dentro do garfo
    const frontW = this._makeWheel(this._geo.bikeTire, this._geo.bikeRim, this._geo.bikeHub, this._geo.bikeSpoke, rimMat);
    frontW.position.set(0, -0.5, 0.22);
    fork.add(frontW);
    lean.add(fork);

    // Descanso (pezinho) quando estacionada
    const stand = this._addTube(lean, this._mat.dark, [-0.05, 0.36, -0.22], [-0.22, 0.02, -0.28]);

    // Âncora do avatar montado
    const riderAnchor = new THREE.Group();
    riderAnchor.position.set(0, 0.56, -0.26);
    lean.add(riderAnchor);

    return { group: g, lean, fork, frontW, rearW, crank, stand, riderAnchor, ledMat: null };
  }

  _createScooterMesh(colorHex) {
    const g = new THREE.Group();
    const lean = new THREE.Group();
    g.add(lean);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: this.isNeon ? 0x161f30 : colorHex,
      emissive: this.isNeon ? colorHex : 0x000000,
      emissiveIntensity: this.isNeon ? 0.28 : 0,
      roughness: 0.35,
      metalness: 0.55,
    });
    const ledMat = new THREE.MeshBasicMaterial({ color: colorHex, toneMapped: false });

    // Deck + faixa LED luminosa
    const deck = new THREE.Mesh(this._geo.scDeck, this._mat.dark);
    deck.position.set(0, 0.16, -0.02);
    lean.add(deck);

    const deckLed = new THREE.Mesh(this._geo.scLed, ledMat);
    deckLed.position.set(0, 0.14, -0.02);
    lean.add(deckLed);

    // Roda traseira + para-lama com LED vermelho
    const rearW = this._makeWheel(this._geo.scTire, null, this._geo.scHub, null, null);
    rearW.position.set(0, 0.16, -0.46);
    lean.add(rearW);

    const tail = new THREE.Mesh(this._geo.bikeLight, this._mat.tail);
    tail.scale.set(0.65, 0.5, 0.65);
    tail.position.set(0, 0.27, -0.52);
    lean.add(tail);

    // Haste dianteira + guidão articulados
    const fork = new THREE.Group();
    fork.position.set(0, 0.16, 0.42);

    const stem = new THREE.Mesh(this._geo.scStem, bodyMat);
    stem.position.set(0, 0.52, -0.06);
    stem.rotation.x = -0.14;
    fork.add(stem);

    const bar = new THREE.Mesh(this._geo.scBar, this._mat.metal);
    bar.position.set(0, 1.02, -0.13);
    fork.add(bar);

    const gripL = new THREE.Mesh(this._geo.bikeGrip, this._mat.dark);
    gripL.position.set(-0.24, 1.02, -0.13);
    fork.add(gripL);
    const gripR = new THREE.Mesh(this._geo.bikeGrip, this._mat.dark);
    gripR.position.set(0.24, 1.02, -0.13);
    fork.add(gripR);

    // Display digital luminoso + farol LED
    const disp = new THREE.Mesh(this._geo.scDisp, this._mat.disp);
    disp.position.set(0, 1.05, -0.12);
    disp.rotation.x = 0.25;
    fork.add(disp);

    const head = new THREE.Mesh(this._geo.bikeLight, this._mat.head);
    head.scale.setScalar(0.8);
    head.position.set(0, 0.96, -0.06);
    fork.add(head);

    const frontW = this._makeWheel(this._geo.scTire, null, this._geo.scHub, null, null);
    frontW.position.set(0, 0, 0.04);
    fork.add(frontW);
    lean.add(fork);

    // Descanso
    const stand = this._addTube(lean, this._mat.dark, [-0.08, 0.15, -0.1], [-0.18, 0.01, -0.14]);

    // Âncora do avatar em pé sobre o deck
    const riderAnchor = new THREE.Group();
    riderAnchor.position.set(0, 0.18, -0.08);
    lean.add(riderAnchor);

    return { group: g, lean, fork, frontW, rearW, crank: null, stand, riderAnchor, ledMat };
  }

  _buildAll() {
    for (let i = 0; i < STATIONS.length; i++) {
      const st = STATIONS[i];
      const isPier = st.zone === 'pier';
      const base = this._buildRack(st, i);

      // Em cada estação: 1 bicicleta e 1 patinete elétrico estacionados ao lado do bicicletário
      const offsets = isPier
        ? [{ kind: 'bike', dx: -1.4, dz: 1.05, h: Math.PI / 2 }, { kind: 'scooter', dx: 1.4, dz: 1.05, h: Math.PI / 2 }]
        : [{ kind: 'bike', dx: 1.15, dz: 1.15, h: st.h }, { kind: 'scooter', dx: 1.15, dz: -1.15, h: st.h }];

      for (const o of offsets) {
        const spot = this._safeSpot(base.x + o.dx, base.z + o.dz, isPier);
        const col = o.kind === 'bike'
          ? this.pal.bike[i % this.pal.bike.length]
          : this.pal.scooter[i % this.pal.scooter.length];
        const parts = o.kind === 'bike' ? this._createBikeMesh(col) : this._createScooterMesh(col);
        parts.group.position.set(spot.x, spot.y, spot.z);
        parts.group.rotation.y = o.h;
        this.root.add(parts.group);

        const v = {
          id: o.kind + '-' + (i + 1),
          kind: o.kind,
          name: o.kind === 'bike'
            ? (this.isNeon ? 'Cyber Bike Orla' : 'Bike Praia Solara')
            : (this.isNeon ? 'Patinete Neon Pulse' : 'Patinete Elétrico Orla'),
          stationId: st.id,
          zone: st.zone,
          x: spot.x,
          y: spot.y,
          z: spot.z,
          h: o.h,
          speed: 0,
          vy: 0,
          grounded: true,
          boost: 100,
          boosting: false,
          wheelRot: 0,
          pedalRot: 0,
          steerAng: 0,
          leanAng: 0,
          parked: true,
          parts,
        };
        this.vehicles.push(v);
      }
    }
  }

  _registerMap() {
    if (!HOOKS || !Array.isArray(HOOKS.map)) return;
    HOOKS.map.push((g, X, Z) => {
      g.save();
      for (let i = 0; i < this.vehicles.length; i++) {
        const v = this.vehicles[i];
        const px = X(v.x), pz = Z(v.z);
        g.beginPath();
        g.arc(px, pz, v === this.active ? 5 : 3.4, 0, Math.PI * 2);
        g.fillStyle = v.kind === 'bike'
          ? (this.isNeon ? '#00f0ff' : '#26d0c9')
          : (this.isNeon ? '#ff2e97' : '#ffae00');
        g.fill();
        g.lineWidth = 1.2;
        g.strokeStyle = '#08121f';
        g.stroke();
      }
      g.restore();
    });
    try { this.G && this.G.ui && this.G.ui.refreshMap && this.G.ui.refreshMap(); } catch (_) {}
  }

  // ---- Áudio WebAudio (campainha metálica na bike, bip futurista no patinete) ----
  _ensureAudio() {
    const ga = this.G && this.G.audio;
    if (ga && ga.muted) return null;
    if (ga && ga.ok && ga.ctx) return ga.ctx;
    if (this._audio.ctx) return this._audio.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { this._audio.ctx = new AC(); } catch (_) { return null; }
    return this._audio.ctx;
  }

  ringBell() {
    const v = this.active;
    if (!v) return false;
    this._bellCount++;
    const ctx = this._ensureAudio();
    if (ctx) {
      try {
        if (ctx.state === 'suspended') ctx.resume();
        const now = ctx.currentTime;
        const vol = clamp(safeNum(this.G && this.G.audio && this.G.audio.vol, 0.7), 0.05, 1) * 0.22;
        if (v.kind === 'bike') {
          // Trim-trim metálico de campainha de bicicleta
          for (let hit = 0; hit < 2; hit++) {
            const t0 = now + hit * 0.14;
            for (const freq of [1860, 2790]) {
              const osc = ctx.createOscillator();
              const gn = ctx.createGain();
              osc.type = 'sine';
              osc.frequency.setValueAtTime(freq, t0);
              gn.gain.setValueAtTime(0.0001, t0);
              gn.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
              gn.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.26);
              osc.connect(gn);
              gn.connect(ctx.destination);
              osc.start(t0);
              osc.stop(t0 + 0.28);
            }
          }
        } else {
          // Bip elétrico simpático de patinete
          const osc = ctx.createOscillator();
          const gn = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(980, now);
          osc.frequency.exponentialRampToValueAtTime(1480, now + 0.09);
          osc.frequency.setValueAtTime(1240, now + 0.12);
          osc.frequency.exponentialRampToValueAtTime(1680, now + 0.2);
          gn.gain.setValueAtTime(0.0001, now);
          gn.gain.exponentialRampToValueAtTime(vol * 0.9, now + 0.015);
          gn.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
          osc.connect(gn);
          gn.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.26);
        }
      } catch (_) {}
    }

    // Pedestres próximos reagem educadamente (acenam e viram para o jogador)
    const peds = this.G && this.G.crowd && this.G.crowd.peds;
    let waved = 0;
    if (Array.isArray(peds)) {
      for (let i = 0; i < peds.length; i++) {
        const c = peds[i];
        if (!c || c.mode === 'dodge' || c.mode === 'lie') continue;
        const d = Math.hypot(c.x - v.x, c.z - v.z);
        if (d < 16) {
          c.mode = 'wave';
          c.t = 1.6;
          c.h = Math.atan2(v.x - c.x, v.z - c.z);
          waved++;
        }
      }
    }
    if (this.G && this.G.ui && this.G.ui.toast) {
      this.G.ui.toast(v.kind === 'bike' ? '🔔 Trim-trim!' : '🔔 Bip-bip!', 900);
    }
    return { ok: true, waved };
  }

  triggerJump() {
    const v = this.active;
    if (!v || !v.grounded) return false;
    v.vy = v.kind === 'bike' ? 6.8 : 6.2;
    v.grounded = false;
    this._jumpCount++;
    return true;
  }

  // ---- Montar / Desmontar ----
  mount(v) {
    const G = this.G;
    if (!G || !G.player || !v || this.active) return false;
    if (G.player.vehicle) return false;
    // Garante que não entra durante voo de paraquedas/asa-delta ou helicóptero da torre
    const voo = G.nov && G.nov.get && G.nov.get('voo535');
    if (voo && voo.active) return false;

    this.active = v;
    v.parked = false;
    v.speed = 0;
    v.vy = 0;
    v.grounded = true;
    if (v.parts.stand) v.parts.stand.visible = false;

    const p = G.player;
    p.x = v.x; p.y = v.y; p.z = v.z; p.h = v.h;
    p.vx = 0; p.vz = 0; p.vy = 0;
    G.camYaw = v.h;
    this._camInit = false;

    if (G.hero && G.hero.g) {
      v.parts.riderAnchor.add(G.hero.g);
      G.hero.g.visible = true;
      G.hero.g.position.set(0, 0, 0);
      G.hero.g.rotation.set(v.kind === 'bike' ? 0.22 : 0.08, 0, 0);
      G.hero.g.scale.setScalar(1);
    }

    if (G.ui && G.ui.toast) {
      G.ui.toast(
        v.kind === 'bike'
          ? '🚲 ' + v.name + ' · W/S pedalar · A/D virar · 🔔 B campainha · ⬆️ Espaço pulo · ⚡ Shift pedalada forte · E sair'
          : '🛴 ' + v.name + ' · W/S acelerar · A/D virar · 🔔 B bip · ⬆️ Espaço pulo · ⚡ Shift turbo · E sair',
        3400
      );
    }
    this._updateHUD();
    return true;
  }

  dismount() {
    const G = this.G;
    const v = this.active;
    if (!v || !G || !G.player) return false;

    // Estaciona o veículo exatamente onde está (em chão firme)
    const gy = safeNum(surfaceY(v.x, v.z), 0);
    v.y = gy;
    v.speed = 0;
    v.vy = 0;
    v.grounded = true;
    v.boosting = false;
    v.steerAng = 0;
    v.leanAng = 0;
    v.parked = true;
    v.parts.group.position.set(v.x, v.y, v.z);
    v.parts.group.rotation.y = v.h;
    v.parts.lean.rotation.z = 0;
    v.parts.fork.rotation.y = 0;
    if (v.parts.stand) v.parts.stand.visible = true;

    // Posiciona o avatar ao lado do veículo em local livre
    const sideX = Math.cos(v.h);
    const sideZ = -Math.sin(v.h);
    let px = v.x + sideX * 1.15;
    let pz = v.z + sideZ * 1.15;
    if (!walkable(px, pz)) {
      px = v.x - sideX * 1.15;
      pz = v.z - sideZ * 1.15;
    }
    const pos = { x: px, z: pz };
    collide(pos, 0.45, false, gy + 0.5);
    const py = safeNum(surfaceY(pos.x, pos.z), gy);

    if (G.hero && G.hero.g && G.scene) {
      G.scene.add(G.hero.g);
      G.hero.g.visible = true;
      G.hero.g.rotation.set(0, 0, 0);
      G.hero.g.scale.setScalar(1);
      G.hero.g.position.set(pos.x, py, pos.z);
    }

    const p = G.player;
    p.x = pos.x;
    p.y = py;
    p.z = pos.z;
    p.h = v.h;
    p.vx = 0;
    p.vz = 0;
    p.vy = 0;
    p.grounded = true;

    this.active = null;
    this._btnBoost = false;
    this._keys.boost = false;
    this._keys.jump = false;
    this._camInit = false;

    if (G.ui && G.ui.toast) {
      G.ui.toast(v.kind === 'bike' ? '🚲 Bicicleta estacionada!' : '🛴 Patinete estacionado!', 1600);
    }
    this._updateHUD();
    return true;
  }

  act() {
    if (this.active) return this.dismount();
    if (this.near) return this.mount(this.near);
    return false;
  }

  // ---- Loop principal: update, drive, cam ----
  update(dt, t, camera) {
    const step = clamp(safeNum(dt, 0.016), 0.001, 0.1);
    this._t = safeNum(t, this._t + step);
    const cp = (camera && camera.position) || (this.G && this.G.player);
    if (cp) { for (let i = 0; i < this.stations.length; i++) { const st = this.stations[i]; if (st.group) st.group.visible = Math.hypot(cp.x - st.x, cp.z - st.z) < 220; } }

    // Pulsa os aros das estações na praia
    const pulse = 0.88 + 0.22 * (0.5 + 0.5 * Math.sin(this._t * 3.6));
    for (let i = 0; i < this.beacons.length; i++) {
      this.beacons[i].scale.setScalar(pulse);
    }

    // Detecta bicicleta/patinete próximo quando a pé
    this.near = null;
    const G = this.G;
    const p = G && G.player;
    if (!this.active && p && !p.vehicle) {
      const voo = G.nov && G.nov.get && G.nov.get('voo535');
      const busyVoo = !!(voo && (voo.active || voo.nearSpot));
      if (!busyVoo) {
        let best = null, bestD = 3.6;
        for (let i = 0; i < this.vehicles.length; i++) {
          const v = this.vehicles[i];
          const d = Math.hypot(p.x - v.x, p.z - v.z);
          if (d < bestD && Math.abs(p.y - v.y) < 3.0) {
            best = v;
            bestD = d;
          }
        }
        this.near = best;
      }
    }

    this._updateHUD();
  }

  drive(dt, mx, my, input) {
    const v = this.active;
    if (!v) return false;
    const step = clamp(safeNum(dt, 0.016), 0.001, 0.06);
    const isBike = v.kind === 'bike';

    const steerIn = clamp(safeNum(mx, 0), -1, 1);
    const thrIn = clamp(safeNum(my, 0), -1, 1);

    // Boost / Pedalada Forte
    const wantBoost = (this._keys.boost || this._btnBoost || (input && input.nitro)) && thrIn > 0.1 && v.boost > 4;
    if (wantBoost) {
      v.boosting = true;
      v.boost = clamp(v.boost - step * 28, 0, 100);
    } else {
      v.boosting = false;
      v.boost = clamp(v.boost + step * 16, 0, 100);
    }

    // Parâmetros calibrados de velocidade e aceleração
    const maxFwd = isBike ? (v.boosting ? 23.5 : 16.5) : (v.boosting ? 20.8 : 14.5);
    const maxRev = isBike ? -4.5 : -4.0;
    const accel = isBike ? (v.boosting ? 18 : 12.5) : (v.boosting ? 21 : 15.5);
    const brakeDecel = 24;
    const coastDrag = isBike ? 4.2 : 5.2;

    if (thrIn > 0.05) {
      if (v.speed < 0) v.speed = Math.min(0, v.speed + brakeDecel * step);
      else v.speed = Math.min(maxFwd, v.speed + accel * thrIn * step);
    } else if (thrIn < -0.05) {
      if (v.speed > 0.3) v.speed = Math.max(0, v.speed - brakeDecel * Math.abs(thrIn) * step);
      else v.speed = Math.max(maxRev, v.speed + accel * 0.65 * thrIn * step);
    } else {
      if (Math.abs(v.speed) <= coastDrag * step) v.speed = 0;
      else v.speed -= Math.sign(v.speed) * coastDrag * step;
    }

    // Calibração 100% exata Three.js Y-up:
    // steerIn < 0 (esquerda) => v.h AUMENTA (vira para esquerda na tela)
    // steerIn > 0 (direita)  => v.h DIMINUI (vira para direita na tela)
    const turnRate = isBike ? 2.15 : 2.55;
    const spdFactor = clamp(0.35 + Math.abs(v.speed) / 8, 0.35, 1.15);
    const dirSign = v.speed < -0.25 ? -1 : 1;
    v.h -= steerIn * turnRate * spdFactor * dirSign * step;

    // Movimento horizontal
    const fx = Math.sin(v.h);
    const fz = Math.cos(v.h);
    let nx = v.x + fx * v.speed * step;
    let nz = v.z + fz * v.speed * step;

    // Limites do mapa
    nx = clamp(nx, BOUNDS.x0 + 12, BOUNDS.x1 - 12);
    nz = clamp(nz, BOUNDS.z0 + 12, BOUNDS.z1 - 12);

    // Impede entrar no mar profundo (fora de píeres e pontes)
    const pierHere = onPier(nx, nz);
    const nextG = safeNum(groundY(nx, nz), 0);
    if (!pierHere && (nextG < -0.44 || (nx > SHORE_X - 18 && nextG < -0.35))) {
      nx = Math.min(nx, v.x, SHORE_X - 20);
      v.speed *= 0.65;
    }

    // Colisão segura contra prédios, muros e postes sem travar
    const pos = { x: nx, z: nz };
    const hit = collide(pos, 0.6, false, v.y + 0.42);
    if (hit) {
      v.speed *= 0.6;
    }
    v.x = safeNum(pos.x, v.x);
    v.z = safeNum(pos.z, v.z);

    // Salto / Bunny-hop + acompanhamento suave do terreno/calçadão/areia/píer
    if (this._keys.jump && v.grounded) {
      this.triggerJump();
    }
    const surf = Math.max(safeNum(surfaceY(v.x, v.z), 0), WATER_Y + 0.16);
    if (!v.grounded || v.y > surf + 0.04) {
      v.vy -= 21 * step;
      v.y += v.vy * step;
      if (v.y <= surf) {
        v.y = surf;
        v.vy = 0;
        v.grounded = true;
      }
    } else {
      v.y += (surf - v.y) * Math.min(1, step * 16);
      v.vy = 0;
      v.grounded = true;
    }

    // Atualiza peças 3D (guidão, rodas, pedais, inclinação natural nas curvas)
    const targetSteer = -steerIn * 0.48;
    v.steerAng += (targetSteer - v.steerAng) * Math.min(1, step * 12);
    const targetLean = -steerIn * clamp(Math.abs(v.speed) / 14, 0, 1) * (isBike ? 0.24 : 0.17);
    v.leanAng += (targetLean - v.leanAng) * Math.min(1, step * 10);

    const wheelR = isBike ? 0.34 : 0.125;
    v.wheelRot += (v.speed * step) / wheelR;
    if (isBike && v.parts.crank) {
      v.pedalRot += Math.max(0, v.speed) * step * 1.45;
      v.parts.crank.rotation.x = v.pedalRot;
    }

    v.parts.group.position.set(v.x, v.y, v.z);
    v.parts.group.rotation.y = v.h;
    v.parts.lean.rotation.z = v.leanAng;
    v.parts.fork.rotation.y = v.steerAng;
    v.parts.frontW.rotation.x = v.wheelRot;
    v.parts.rearW.rotation.x = v.wheelRot;

    // Animação do avatar montado
    const G = this.G;
    if (G && G.hero) {
      if (isBike) {
        G.hero.pose('sit', 0, step);
        const bob = Math.sin(v.pedalRot * 2) * clamp(Math.abs(v.speed) / 16, 0, 1) * 0.025;
        G.hero.g.position.set(0, bob, 0);
        G.hero.g.rotation.set(0.22 + (v.boosting ? 0.08 : 0), 0, -v.leanAng * 0.25);
      } else {
        G.hero.pose('idle', 0, step);
        G.hero.g.position.set(0, 0, 0);
        G.hero.g.rotation.set(0.08 + (v.boosting ? 0.07 : 0), 0, -v.leanAng * 0.2);
      }
    }

    // Sincroniza player com o veículo para minimapa, áudio e triggers do mundo
    const p = G && G.player;
    if (p) {
      p.x = v.x; p.y = v.y; p.z = v.z; p.h = v.h;
      p.vx = fx * v.speed; p.vz = fz * v.speed; p.vy = v.vy;
      p.grounded = v.grounded;
    }

    // Suaviza G.camYaw atrás da bike/patinete quando em movimento
    if (G && Math.abs(v.speed) > 0.6) {
      G.camYaw += angDiff(G.camYaw, v.h) * Math.min(1, step * 4.5);
    }

    this._updateHUD();
    return true;
  }

  cam(camera, dt) {
    const v = this.active;
    if (!v || !camera) return false;
    const step = clamp(safeNum(dt, 0.016), 0.001, 0.08);
    const yaw = safeNum(this.G && this.G.camYaw, v.h);
    const pitch = clamp(safeNum(this.G && this.G.camPitch, 0.2), -0.15, 0.7);

    const dist = v.kind === 'bike' ? 5.2 : 4.8;
    const height = v.kind === 'bike' ? 2.25 : 2.15;
    const tx = v.x;
    const ty = v.y + 1.35;
    const tz = v.z;

    let cx = tx - Math.sin(yaw) * dist * Math.cos(pitch);
    let cz = tz - Math.cos(yaw) * dist * Math.cos(pitch);
    let cy = ty + height + Math.sin(pitch) * 2.2;

    const k = rayBlock(tx, tz, ty, cx, cz, cy);
    if (k < 0.96) {
      const f = Math.max(0.25, k - 0.06);
      cx = tx + (cx - tx) * f;
      cz = tz + (cz - tz) * f;
      cy = ty + (cy - ty) * f;
    }
    const gCam = safeNum(surfaceY(cx, cz), 0) + 0.5;
    if (cy < gCam) cy = gCam;

    if (!this._camInit) {
      this._camPos.set(cx, cy, cz);
      this._camLook.set(tx, ty, tz);
      this._camInit = true;
    } else {
      const alpha = Math.min(1, step * 10);
      this._camPos.lerp(new THREE.Vector3(cx, cy, cz), alpha);
      this._camLook.lerp(new THREE.Vector3(tx, ty, tz), alpha);
    }

    camera.position.copy(this._camPos);
    camera.lookAt(this._camLook);
    return true;
  }

  // ---- Interface 100% DOM API (zero innerHTML, zero sobreposição) ----
  _injectStyles() {
    if (document.getElementById('bikes536Css')) return;
    const acc = this.pal.accent;
    const acc2 = this.pal.accent2;
    const st = document.createElement('style');
    st.id = 'bikes536Css';
    st.textContent = [
      '#b536Prompt{position:fixed;bottom:92px;left:50%;transform:translateX(-50%);z-index:29;background:rgba(9,17,30,0.92);color:#fff;border:1.5px solid ' + acc + ';border-radius:999px;padding:8px 16px;font:800 13px system-ui,sans-serif;cursor:pointer;box-shadow:0 5px 18px rgba(0,0,0,0.42);white-space:nowrap;max-width:90vw;overflow:hidden;text-overflow:ellipsis}',
      '#b536Prompt[hidden]{display:none!important}',
      '#b536Hud{position:fixed;top:148px;left:50%;transform:translateX(-50%);z-index:29;background:rgba(9,17,30,0.88);color:#f3f8ff;border:1.5px solid ' + acc + ';border-radius:14px;padding:6px 12px;font:700 12px/1.3 system-ui,sans-serif;display:flex;align-items:center;gap:9px;max-width:90vw;box-shadow:0 6px 20px rgba(0,0,0,0.4);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);pointer-events:none}',
      '#b536Hud[hidden]{display:none!important}',
      '.b536Badge{background:rgba(38,208,201,0.18);color:#9bf8f0;padding:2px 8px;border-radius:999px;font-weight:800;white-space:nowrap}',
      '.b536Spd{font-variant-numeric:tabular-nums;white-space:nowrap}',
      '.b536Bar{width:54px;height:7px;border-radius:999px;background:rgba(255,255,255,0.16);overflow:hidden}',
      '.b536Fill{height:100%;width:100%;background:linear-gradient(90deg,' + acc + ',' + acc2 + ');border-radius:999px;transition:width 0.08s linear}',
      '#b536Btns{position:fixed;bottom:68px;right:14px;z-index:29;display:flex;flex-wrap:wrap;justify-content:flex-end;gap:7px;max-width:210px;user-select:none;-webkit-user-select:none}',
      '#b536Btns[hidden]{display:none!important}',
      '.b536Btn{appearance:none;border:1.5px solid rgba(255,255,255,0.26);background:rgba(10,18,34,0.88);color:#fff;border-radius:999px;padding:7px 11px;font:800 12px/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,0.36);touch-action:manipulation}',
      '.b536Btn:active,.b536Btn.on{border-color:' + acc + ';background:rgba(38,208,201,0.28)}',
      '.b536Exit{border-color:rgba(255,110,130,0.65);color:#ffd5dc}',
      '@media(max-width:720px){#b536Hud{top:246px;padding:5px 10px;font-size:11px;gap:6px}#b536Btns{bottom:22px;right:12px}}',
      '@media(max-height:440px){#b536Hud{top:46px;padding:4px 9px;font-size:11px;gap:6px}#b536Prompt{bottom:64px;padding:6px 12px;font-size:11px}#b536Btns{bottom:10px;right:10px;gap:5px}.b536Btn{padding:6px 9px;font-size:11px}}',
    ].join('');
    document.head.appendChild(st);
  }

  _buildUI() {
    this.promptEl = makeEl('button', null, '🚲 Pedalar [E]');
    this.promptEl.id = 'b536Prompt';
    this.promptEl.type = 'button';
    this.promptEl.hidden = true;
    this.promptEl.addEventListener('click', () => this.act());
    document.body.appendChild(this.promptEl);

    this.hudEl = makeEl('div', null);
    this.hudEl.id = 'b536Hud';
    this.hudEl.hidden = true;
    this.badgeEl = makeEl('span', 'b536Badge', '🚲 Bike');
    this.spdEl = makeEl('span', 'b536Spd', '0 km/h');
    const bar = makeEl('div', 'b536Bar');
    this.fillEl = makeEl('div', 'b536Fill');
    bar.appendChild(this.fillEl);
    this.hudEl.append(this.badgeEl, this.spdEl, bar);
    document.body.appendChild(this.hudEl);

    this.btnsEl = makeEl('div', null);
    this.btnsEl.id = 'b536Btns';
    this.btnsEl.hidden = true;

    const bBell = makeEl('button', 'b536Btn', '🔔');
    bBell.type = 'button';
    bBell.title = 'Campainha (B)';
    bBell.addEventListener('click', () => this.ringBell());

    const bJump = makeEl('button', 'b536Btn', '⬆️ Pulo');
    bJump.type = 'button';
    bJump.title = 'Pulo (Espaço)';
    bJump.addEventListener('click', () => this.triggerJump());

    const bBoost = makeEl('button', 'b536Btn', '⚡ Turbo');
    bBoost.type = 'button';
    bBoost.title = 'Pedalada Forte / Turbo (Shift)';
    const setB = (on) => { this._btnBoost = on; bBoost.classList.toggle('on', on); };
    bBoost.addEventListener('pointerdown', (e) => { e.preventDefault(); setB(true); });
    bBoost.addEventListener('pointerup', () => setB(false));
    bBoost.addEventListener('pointerleave', () => setB(false));
    bBoost.addEventListener('pointercancel', () => setB(false));

    const bExit = makeEl('button', 'b536Btn b536Exit', '↩ Sair');
    bExit.type = 'button';
    bExit.title = 'Desmontar (E)';
    bExit.addEventListener('click', () => this.dismount());

    this.btnsEl.append(bBell, bJump, bBoost, bExit);
    document.body.appendChild(this.btnsEl);
  }

  _bindKeys() {
    window.addEventListener('keydown', (e) => {
      if (!this.active) return;
      if (e.code === 'Space') { this._keys.jump = true; }
      else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { this._keys.boost = true; }
      else if ((e.code === 'KeyB' || e.code === 'KeyH') && !e.repeat) { this.ringBell(); }
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') { this._keys.jump = false; }
      else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { this._keys.boost = false; }
    });
  }

  _updateHUD() {
    const v = this.active;
    if (v) {
      this.promptEl.hidden = true;
      this.hudEl.hidden = false;
      this.btnsEl.hidden = false;
      this.badgeEl.textContent = (v.kind === 'bike' ? '🚲 ' : '🛴 ') + v.name;
      const kmh = Math.round(Math.abs(v.speed) * 3.6);
      this.spdEl.textContent = kmh + ' km/h';
      this.fillEl.style.width = Math.round(clamp(v.boost, 0, 100)) + '%';
    } else {
      this.hudEl.hidden = true;
      this.btnsEl.hidden = true;
      if (this.near) {
        this.promptEl.hidden = false;
        this.promptEl.textContent = this.near.kind === 'bike'
          ? '🚲 Pedalar · ' + this.near.name + ' [E]'
          : '🛴 Subir no Patinete · ' + this.near.name + ' [E]';
      } else {
        this.promptEl.hidden = true;
      }
    }
  }
}
