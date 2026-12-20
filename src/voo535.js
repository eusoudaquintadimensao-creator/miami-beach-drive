// t535: Paraquedas automático ao sair do helicóptero em voo + Plataformas de Salto de Paraquedas e Asa-Delta no topo da torre
// Física de planeio real em Asa-Delta com Voo Raso (efeito solo 1.8m–8m, indicador Voo Raso 2m–12m) e correntes térmicas.
// 100% DOM API (zero innerHTML, zero eval/Function), 100% original (zero marcas), lazy-load via src/t483.js (0 KB inicial).
import * as THREE from 'three';
import { BOXES, BOUNDS, SHORE_X, WATER_Y, baseGroundY, surfaceY, walkable } from './world.js';
import { TOWER_SPEC } from './torre524.js';
import { clamp, lerp } from './util.js';

function makeEl(tag, cls, txt) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (txt != null) el.textContent = txt;
  return el;
}

function safeNum(v, fallback = 0) {
  return Number.isFinite(v) ? v : fallback;
}

export class Voo535 {
  constructor(G) {
    this.G = G;
    this.isNeon = !!(G && (G.isNeon || (typeof document !== 'undefined' && /neon/i.test(document.title || ''))));
    this.active = false;
    this.mode = null; // null | 'parachute' | 'glider'
    this.vooRaso = false;
    this.groundEffect = 0;
    this.thermalBoost = 0;
    this.thermalCooldown = 0;
    this.nearSpot = null;
    this._t = 0;
    this._keys = { up: false, down: false, thermal: false };
    this._windNode = null;
    this._windGain = null;

    this.st = {
      x: 0, y: 0, z: 0,
      vx: 0, vy: 0, vz: 0,
      h: 0, pitch: 0, roll: 0,
      speed: 0, agl: 0,
      openT: 0,
      fromHeli: false,
      flightTime: 0,
    };

    // Correntes térmicas naturais espalhadas pela cidade e pela praia
    this.thermals = [
      { x: -160, z: -380, r: 58, lift: 2.6 },
      { x: 40, z: -160, r: 64, lift: 2.8 },
      { x: 180, z: 120, r: 66, lift: 2.6 },
      { x: 345, z: -260, r: 70, lift: 3.0 }, // brisa térmica na praia norte
      { x: 350, z: 180, r: 72, lift: 3.0 },  // brisa térmica na praia sul
      { x: -120, z: 260, r: 60, lift: 2.5 },
    ];

    this.group = new THREE.Group();
    this.group.name = 'voo535_group';
    if (G && G.scene) G.scene.add(this.group);

    this.spots = [];
    this._parkedGlider = null;
    this._beacons = [];
    this._wingTrails = [];

    this._buildPlatforms();
    this._buildParachuteRig();
    this._buildGliderRig();

    if (typeof document !== 'undefined') {
      this._injectStyles();
      this._buildUI();
      this._bindKeys();
    }
  }

  // ---- 1) Plataformas 3D na borda panorâmica alta do prédio mais alto (530m e 506m) ----
  _buildPlatforms() {
    const N = this.isNeon;
    const { x: TX, z: TZ, helipadY: HY, penthouseY: PY } = TOWER_SPEC;

    const deckMat = new THREE.MeshStandardMaterial({
      color: N ? 0x101c36 : 0x1d2d44,
      metalness: 0.72,
      roughness: 0.24,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: N ? 0x22e8ff : 0x9ceeff,
      metalness: 0.35,
      roughness: 0.1,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: N ? 0xff2e97 : 0xffb703,
      metalness: 0.78,
      roughness: 0.2,
      emissive: N ? 0x991255 : 0x7a4c00,
      emissiveIntensity: 0.55,
    });
    const glowMat = new THREE.MeshBasicMaterial({
      color: N ? 0x00f5ff : 0x29f0ff,
      toneMapped: false,
    });
    const packMat = new THREE.MeshStandardMaterial({
      color: N ? 0xff2e97 : 0xff6b35,
      roughness: 0.45,
      metalness: 0.2,
    });
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0xdbe6f2,
      metalness: 0.88,
      roughness: 0.18,
    });

    // A) Plataforma de Salto de Paraquedas na borda Sudeste do Heliponto (530m) — fora de paredes/guarda-corpos
    const angP = 0.72; // SE (+X, +Z) apontando para a cidade e praia
    const dirPx = Math.cos(angP), dirPz = Math.sin(angP);
    const yawP = Math.atan2(dirPx, dirPz);
    const paraDeck = new THREE.Group();
    paraDeck.position.set(TX + dirPx * 22.8, HY, TZ + dirPz * 22.8);
    paraDeck.rotation.y = yawP;

    // Deck em balanço (projeta 4.5m além da borda 22m do heliponto)
    const pBase = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.42, 8.2), deckMat);
    pBase.position.set(0, -0.21, 0);
    const pGlass = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 7.6), glassMat);
    pGlass.position.set(0, 0.03, 0);
    paraDeck.add(pBase, pGlass);
    for (const sx of [-2.05, 2.05]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 8.0), glowMat);
      strip.position.set(sx, 0.06, 0);
      paraDeck.add(strip);
    }
    // Setas luminosas apontando para o salto livre
    for (let i = 0; i < 3; i++) {
      const chev = new THREE.Mesh(new THREE.BoxGeometry(1.6 - i * 0.2, 0.06, 0.22), accentMat);
      chev.position.set(0, 0.08, -1.2 + i * 2.0);
      paraDeck.add(chev);
    }
    // Estande 3D de mochilas de paraquedas + placa luminosa
    const standPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.3, 10), metalMat);
    standPost.position.set(-1.55, 1.15, -2.6);
    const standBar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.1), metalMat);
    standBar.position.set(-1.1, 1.55, -2.6);
    const pack1 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.78, 0.34), packMat);
    pack1.position.set(-1.35, 1.28, -2.6);
    const pack2 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.78, 0.34), accentMat);
    pack2.position.set(-0.72, 1.28, -2.6);
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.52, 0.1), deckMat);
    signBoard.position.set(-1.1, 2.25, -2.6);
    const signGlow = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.14), glowMat);
    signGlow.position.set(-1.1, 2.48, -2.6);
    const beaconP = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), glowMat);
    beaconP.position.set(0, 0.35, 3.85);
    this._beacons.push(beaconP);
    paraDeck.add(standPost, standBar, pack1, pack2, signBoard, signGlow, beaconP);
    this.group.add(paraDeck);

    this.spots.push({
      id: 'helipad_parachute',
      type: 'parachute',
      deck: 'helipad',
      label: '🪂 Saltar de Paraquedas (530m) [E]',
      x: TX + dirPx * 19.0,
      y: HY,
      z: TZ + dirPz * 19.0,
      radius: 5.8,
      launchX: TX + dirPx * 27.6,
      launchY: HY + 1.6,
      launchZ: TZ + dirPz * 27.6,
      launchH: yawP,
    });

    // B) Rampa Panorâmica de Lançamento de Asa-Delta na borda Sul-Sudeste do Heliponto (530m)
    const angG = 1.48; // S-SE (+Z/+X) apontando direto sobre os arranha-céus e avenidas
    const dirGx = Math.cos(angG), dirGz = Math.sin(angG);
    const yawG = Math.atan2(dirGx, dirGz);
    const gliderDeck = new THREE.Group();
    gliderDeck.position.set(TX + dirGx * 23.6, HY, TZ + dirGz * 23.6);
    gliderDeck.rotation.y = yawG;

    // Rampa aerodinâmica em balanço (projeta 6.5m além da borda do heliponto)
    const gRamp = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.45, 10.6), deckMat);
    gRamp.position.set(0, -0.15, 0);
    gRamp.rotation.x = -0.05; // leve elevação na ponta de decolagem
    const gGlass = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 9.8), glassMat);
    gGlass.position.set(0, 0.12, 0);
    gGlass.rotation.x = -0.05;
    gliderDeck.add(gRamp, gGlass);
    for (const sx of [-2.7, 2.7]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 10.4), accentMat);
      rail.position.set(sx, 0.16, 0);
      rail.rotation.x = -0.05;
      gliderDeck.add(rail);
    }
    const beaconG = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), accentMat);
    beaconG.position.set(0, 0.55, 5.0);
    this._beacons.push(beaconG);
    gliderDeck.add(beaconG);

    // Modelo 3D real da Asa-Delta estacionada na rampa, pronta para decolar!
    const parked = this._createGliderMesh(true);
    parked.position.set(0, 1.55, 1.2);
    parked.rotation.x = -0.08;
    gliderDeck.add(parked);
    this._parkedGlider = parked;
    this.group.add(gliderDeck);

    this.spots.push({
      id: 'helipad_glider',
      type: 'glider',
      deck: 'helipad',
      label: '🪁 Decolar de Asa-Delta (530m) [E]',
      x: TX + dirGx * 18.8,
      y: HY,
      z: TZ + dirGz * 18.8,
      radius: 6.2,
      launchX: TX + dirGx * 29.4,
      launchY: HY + 1.8,
      launchZ: TZ + dirGz * 29.4,
      launchH: yawG,
    });

    // C) Ponto Extra de Salto de Paraquedas na borda da Cobertura (506m, ponta do deck suspenso da piscina voltada para a praia!)
    const pentDeck = new THREE.Group();
    pentDeck.position.set(TX + 56.2, PY, TZ + 8.4);
    pentDeck.rotation.y = Math.PI / 2; // aponta para Leste (+X, praia e oceano)
    const pdBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.36, 4.4), deckMat);
    pdBase.position.set(0, -0.18, 0.6);
    const pdGlow = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 0.24), glowMat);
    pdGlow.position.set(0, 0.04, 2.6);
    const pdPack = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.78, 0.34), packMat);
    pdPack.position.set(-1.1, 0.55, -0.8);
    const beaconPent = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), glowMat);
    beaconPent.position.set(0, 0.28, 2.65);
    this._beacons.push(beaconPent);
    pentDeck.add(pdBase, pdGlow, pdPack, beaconPent);
    this.group.add(pentDeck);

    this.spots.push({
      id: 'penthouse_parachute',
      type: 'parachute',
      deck: 'penthouse',
      label: '🪂 Saltar de Paraquedas da Cobertura (506m) [E]',
      x: TX + 53.6,
      y: PY,
      z: TZ + 8.4,
      radius: 5.2,
      launchX: TX + 59.2,
      launchY: PY + 1.4,
      launchZ: TZ + 8.4,
      launchH: Math.PI / 2,
    });
  }

  // ---- 2) Modelo 3D do Paraquedas (velame arqueado multicelular + cordas + mochila) ----
  _buildParachuteRig() {
    const N = this.isNeon;
    const g = new THREE.Group();
    g.visible = false;
    g.rotation.order = 'YXZ';

    const canopyGroup = new THREE.Group();
    canopyGroup.position.set(0, 5.1, 0);
    g.add(canopyGroup);

    const palette = N
      ? [0x00f0ff, 0xff2e97, 0x7b2cbf, 0x00f0ff, 0x7b2cbf, 0xff2e97, 0x00f0ff]
      : [0xff6b35, 0xffd166, 0x06d6a0, 0xffffff, 0x06d6a0, 0xffd166, 0xff6b35];

    const cells = 7;
    const span = 6.4;
    const chord = 2.6;
    const cellW = span / cells;
    for (let i = 0; i < cells; i++) {
      const u = (i - (cells - 1) / 2) / ((cells - 1) / 2); // -1..+1
      const x = u * (span * 0.45);
      const archY = -u * u * 0.85;
      const tiltZ = -u * 0.42;
      const mat = new THREE.MeshStandardMaterial({
        color: palette[i % palette.length],
        roughness: 0.42,
        metalness: 0.08,
        emissive: N ? palette[i % palette.length] : 0x000000,
        emissiveIntensity: N ? 0.28 : 0,
        side: THREE.DoubleSide,
      });
      const cell = new THREE.Mesh(new THREE.BoxGeometry(cellW * 1.04, 0.34, chord), mat);
      cell.position.set(x, archY, 0);
      cell.rotation.z = tiltZ;
      canopyGroup.add(cell);
    }

    // Cordas de suspensão conectando o velame ao arreio nas costas do avatar
    const lineMat = new THREE.MeshBasicMaterial({ color: N ? 0x9ef7ff : 0xf4f4f6 });
    const attachPts = [
      [-2.75, 4.35, 1.05], [-2.75, 4.35, -1.05],
      [-1.35, 4.95, 1.05], [-1.35, 4.95, -1.05],
      [1.35, 4.95, 1.05],  [1.35, 4.95, -1.05],
      [2.75, 4.35, 1.05],  [2.75, 4.35, -1.05],
    ];
    for (const [ax, ay, az] of attachPts) {
      const sx = ax < 0 ? -0.24 : 0.24;
      const sy = 1.48;
      const sz = -0.12;
      const dx = ax - sx, dy = ay - sy, dz = az - sz;
      const len = Math.hypot(dx, dy, dz);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, len, 4), lineMat);
      cyl.position.set((ax + sx) * 0.5, (ay + sy) * 0.5, (az + sz) * 0.5);
      cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize());
      g.add(cyl);
    }

    // Mochila/arreio nas costas do avatar
    const harness = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.72, 0.26),
      new THREE.MeshStandardMaterial({ color: N ? 0x162038 : 0x222c3c, roughness: 0.55, metalness: 0.25 })
    );
    harness.position.set(0, 1.32, -0.26);
    g.add(harness);

    this.paraRig = g;
    this._paraCanopy = canopyGroup;
    this.group.add(g);
  }

  // ---- 3) Modelo 3D da Asa-Delta (asa delta real com estrutura tubular, velame colorido e barra de controle) ----
  _createGliderMesh(isStatic = false) {
    const N = this.isNeon;
    const g = new THREE.Group();
    g.rotation.order = 'YXZ';

    const tubeMat = new THREE.MeshStandardMaterial({ color: 0xe6edf5, metalness: 0.88, roughness: 0.16 });
    const sailMainMat = new THREE.MeshStandardMaterial({
      color: N ? 0x00e5ff : 0xff7b29,
      roughness: 0.35,
      metalness: 0.12,
      emissive: N ? 0x007799 : 0x3b1800,
      emissiveIntensity: N ? 0.38 : 0.12,
      side: THREE.DoubleSide,
    });
    const sailAccentMat = new THREE.MeshStandardMaterial({
      color: N ? 0xff2e97 : 0xffd166,
      roughness: 0.32,
      metalness: 0.15,
      emissive: N ? 0x88104a : 0x442a00,
      emissiveIntensity: N ? 0.42 : 0.15,
      side: THREE.DoubleSide,
    });
    const sailTipMat = new THREE.MeshStandardMaterial({
      color: N ? 0x7b2cbf : 0x00c2d1,
      roughness: 0.35,
      metalness: 0.12,
      side: THREE.DoubleSide,
    });

    // Velame delta triangular segmentado (nariz em +Z = +2.15, pontas em X = ±4.5, Z = -1.65)
    const makeTri = (pts, mat) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      geo.computeVertexNormals();
      return new THREE.Mesh(geo, mat);
    };
    // Painéis internos esquerdo e direito
    const yTop = 0.88;
    g.add(makeTri([0, yTop + 0.08, 2.2,  -2.25, yTop - 0.04, -0.9,  0, yTop + 0.04, -1.15], sailAccentMat));
    g.add(makeTri([0, yTop + 0.08, 2.2,  0, yTop + 0.04, -1.15,  2.25, yTop - 0.04, -0.9], sailAccentMat));
    // Painéis médios
    g.add(makeTri([0, yTop + 0.08, 2.2,  -4.4, yTop - 0.22, -1.65,  -2.25, yTop - 0.04, -0.9], sailMainMat));
    g.add(makeTri([0, yTop + 0.08, 2.2,  2.25, yTop - 0.04, -0.9,  4.4, yTop - 0.22, -1.65], sailMainMat));
    // Pontas de asa estilizadas
    g.add(makeTri([-3.3, yTop - 0.13, -0.4,  -4.6, yTop - 0.26, -1.8,  -2.8, yTop - 0.08, -1.15], sailTipMat));
    g.add(makeTri([3.3, yTop - 0.13, -0.4,  2.8, yTop - 0.08, -1.15,  4.6, yTop - 0.26, -1.8], sailTipMat));

    // Estrutura tubular: bordos de ataque (leading edges), quilha central, mastro superior (kingpost) e barra A-frame
    const addTube = (ax, ay, az, bx, by, bz, r = 0.045) => {
      const dx = bx - ax, dy = by - ay, dz = bz - az;
      const len = Math.hypot(dx, dy, dz);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), tubeMat);
      m.position.set((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize());
      g.add(m);
    };
    addTube(0, yTop + 0.09, 2.22, -4.55, yTop - 0.24, -1.72, 0.055);
    addTube(0, yTop + 0.09, 2.22,  4.55, yTop - 0.24, -1.72, 0.055);
    addTube(0, yTop + 0.06, 2.15, 0, yTop + 0.02, -1.25, 0.05); // quilha
    addTube(-2.5, yTop - 0.05, -0.25, 2.5, yTop - 0.05, -0.25, 0.04); // travessa interna
    addTube(0, yTop + 0.06, 0.25, 0, yTop + 1.02, 0.15, 0.035); // kingpost
    // Cabos de aço do kingpost às pontas
    addTube(0, yTop + 1.0, 0.15, -4.3, yTop - 0.2, -1.55, 0.014);
    addTube(0, yTop + 1.0, 0.15,  4.3, yTop - 0.2, -1.55, 0.014);
    // Barra de controle triangular (A-frame) onde o avatar segura
    addTube(0, yTop + 0.04, 0.55, -0.82, -0.35, 0.55, 0.036);
    addTube(0, yTop + 0.04, 0.55,  0.82, -0.35, 0.55, 0.036);
    addTube(-0.85, -0.35, 0.55, 0.85, -0.35, 0.55, 0.042);

    if (!isStatic) {
      // Rastros sutis de vento nas pontas da asa (brilham no Voo Raso!)
      const trailMat = new THREE.MeshBasicMaterial({
        color: N ? 0x00f5ff : 0xffffff,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      for (const sx of [-4.5, 4.5]) {
        const tr = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 4.2), trailMat.clone());
        tr.rotation.x = Math.PI / 2;
        tr.position.set(sx, yTop - 0.24, -3.8);
        g.add(tr);
        this._wingTrails.push(tr);
      }
    }
    return g;
  }

  _buildGliderRig() {
    this.gliderRig = this._createGliderMesh(false);
    this.gliderRig.visible = false;
    this.group.add(this.gliderRig);
  }

  // ---- 4) Início de Voo (Helicóptero -> Paraquedas, Plataforma Paraquedas, Plataforma Asa-Delta) ----
  _detachTowerState() {
    const tr = this.G && this.G.nov && this.G.nov.get('torre524');
    if (tr) {
      tr.deck = 'ground';
      tr.inPool = false;
      if (tr.elev) tr.elev.riding = false;
    }
    const p = this.G && this.G.player;
    if (p && p.vehicle && this.G.leaveCar) this.G.leaveCar(true);
  }

  startParachuteFromHeli(x, y, z, h, vx = 0, vz = 0) {
    this._detachTowerState();
    this.active = true;
    this.mode = 'parachute';
    this.vooRaso = false;
    this.groundEffect = 0;

    const hh = safeNum(h, 0);
    const sinH = Math.sin(hh), cosH = Math.cos(hh);
    this.st = {
      x: safeNum(x, TOWER_SPEC.x) + cosH * 2.2,
      y: Math.max(safeNum(y, 120) - 1.2, WATER_Y + 8),
      z: safeNum(z, TOWER_SPEC.z) - sinH * 2.2,
      vx: clamp(safeNum(vx, 0) * 0.45 + sinH * 7.5, -22, 22),
      vy: -3.5,
      vz: clamp(safeNum(vz, 0) * 0.45 + cosH * 7.5, -22, 22),
      h: hh,
      pitch: 0,
      roll: 0,
      speed: 10,
      agl: 0,
      openT: 0.01,
      fromHeli: true,
      flightTime: 0,
    };

    this.paraRig.visible = true;
    this.gliderRig.visible = false;
    if (this._parkedGlider) this._parkedGlider.visible = true;
    if (this.G && this.G.hero && this.G.hero.g) this.G.hero.g.visible = true;
    this._syncVisuals(0.016);
    this._playChime(520, 780, 0.25);
    if (this.G && this.G.ui && this.G.ui.toast) {
      this.G.ui.toast('🪂 Salto de Paraquedas! A/D ou analógico dirige · W/S acelera/freia · E solta', 3400);
    }
    return true;
  }

  launchParachute(spotId) {
    const spot = this.spots.find(s => s.id === spotId && s.type === 'parachute')
      || this.spots.find(s => s.type === 'parachute');
    if (!spot) return false;
    this._detachTowerState();
    this.active = true;
    this.mode = 'parachute';
    this.vooRaso = false;
    this.groundEffect = 0;

    const sinH = Math.sin(spot.launchH), cosH = Math.cos(spot.launchH);
    this.st = {
      x: spot.launchX,
      y: spot.launchY,
      z: spot.launchZ,
      vx: sinH * 12.5,
      vy: -1.8,
      vz: cosH * 12.5,
      h: spot.launchH,
      pitch: 0,
      roll: 0,
      speed: 12.5,
      agl: spot.launchY,
      openT: 0.01,
      fromHeli: false,
      flightTime: 0,
    };

    this.paraRig.visible = true;
    this.gliderRig.visible = false;
    if (this._parkedGlider) this._parkedGlider.visible = true;
    if (this.G && this.G.hero && this.G.hero.g) this.G.hero.g.visible = true;
    this._syncVisuals(0.016);
    this._playChime(540, 820, 0.28);
    if (this.G && this.G.ui && this.G.ui.toast) {
      this.G.ui.toast('🪂 Salto livre da Torre! Controle o planeio com A/D e W/S', 3200);
    }
    return true;
  }

  launchGlider(spotId) {
    const spot = this.spots.find(s => s.id === spotId && s.type === 'glider')
      || this.spots.find(s => s.type === 'glider');
    if (!spot) return false;
    this._detachTowerState();
    this.active = true;
    this.mode = 'glider';
    this.vooRaso = false;
    this.groundEffect = 0;
    this.thermalBoost = 0.8; // leve impulso inicial de decolagem
    this.thermalCooldown = 0;

    const sinH = Math.sin(spot.launchH), cosH = Math.cos(spot.launchH);
    this.st = {
      x: spot.launchX,
      y: spot.launchY,
      z: spot.launchZ,
      vx: sinH * 26,
      vy: -0.5,
      vz: cosH * 26,
      h: spot.launchH,
      pitch: -0.04,
      roll: 0,
      speed: 26,
      agl: spot.launchY,
      openT: 1,
      fromHeli: false,
      flightTime: 0,
    };

    this.paraRig.visible = false;
    this.gliderRig.visible = true;
    if (this._parkedGlider) this._parkedGlider.visible = false;
    if (this.G && this.G.hero && this.G.hero.g) this.G.hero.g.visible = true;
    this._syncVisuals(0.016);
    this._playChime(440, 660, 0.3);
    if (this.G && this.G.ui && this.G.ui.toast) {
      this.G.ui.toast('🪁 Asa-Delta em voo! Mergulhe para Voo Raso sobre a cidade · Espaço = Térmica', 3600);
    }
    return true;
  }

  triggerThermal() {
    if (!this.active || this.mode !== 'glider') return false;
    if (this.thermalCooldown > 0.1) return false;
    this.thermalBoost = 2.6;
    this.thermalCooldown = 4.0;
    this._playChime(480, 740, 0.24);
    if (this.G && this.G.ui && this.G.ui.toast) {
      this.G.ui.toast('🌬️ Corrente Térmica! Ganhando altitude...', 1600);
    }
    return true;
  }

  exitFlight(forceLand = true) {
    if (!this.active) return false;
    const S = this.st;
    const wasMode = this.mode;
    this.active = false;
    this.mode = null;
    this.vooRaso = false;
    this.groundEffect = 0;
    this.thermalBoost = 0;
    this.paraRig.visible = false;
    this.gliderRig.visible = false;
    if (this._parkedGlider) this._parkedGlider.visible = true;
    this._updateWindAudio(false, 0, false);

    const p = this.G && this.G.player;
    if (p && forceLand) {
      let lx = clamp(safeNum(S.x, 0), BOUNDS.x0 + 25, BOUNDS.x1 - 25);
      let lz = clamp(safeNum(S.z, 0), BOUNDS.z0 + 25, BOUNDS.z1 - 25);
      let landedOnBeach = false;

      // Se pousar sobre mar profundo, leva suavemente à areia da orla para nunca travar o avatar
      if (!walkable(lx, lz) && baseGroundY(lx, lz) < -0.5) {
        lx = Math.min(lx, SHORE_X - 24);
        landedOnBeach = true;
      }

      const gy = Math.max(surfaceY(lx, lz), WATER_Y + 0.15);
      p.x = lx;
      p.z = lz;
      p.y = gy;
      p.h = safeNum(S.h, 0);
      p.vx = 0; p.vy = 0; p.vz = 0;
      p.grounded = true;

      if (this.G.hero && this.G.hero.g) {
        this.G.hero.g.visible = true;
        this.G.hero.g.position.set(p.x, p.y, p.z);
        this.G.hero.g.rotation.set(0, p.h, 0);
      }
      if (this.G.ui && this.G.ui.toast) {
        this.G.ui.toast(
          landedOnBeach
            ? '🏖️ Pouso suave na praia!'
            : (wasMode === 'glider' ? '🪁 Pouso suave de Asa-Delta!' : '🪂 Pouso suave de Paraquedas!'),
          2200
        );
      }
    }
    this._updateHUD();
    return true;
  }

  // ---- 5) Loop principal: update, drive, cam, act ----
  update(dt, t) {
    const step = clamp(safeNum(dt, 0.016), 0.001, 0.1);
    this._t = safeNum(t, this._t + step);

    // Anima beacons das plataformas
    const pulse = 0.85 + 0.3 * (0.5 + 0.5 * Math.sin(this._t * 4.2));
    for (let i = 0; i < this._beacons.length; i++) {
      this._beacons[i].scale.setScalar(pulse);
    }

    if (this.thermalCooldown > 0) this.thermalCooldown = Math.max(0, this.thermalCooldown - step);
    if (this.thermalBoost > 0) this.thermalBoost = Math.max(0, this.thermalBoost - step);

    // Detecta proximidade dos pontos de salto quando a pé na torre
    this.nearSpot = null;
    const p = this.G && this.G.player;
    const tr = this.G && this.G.nov && this.G.nov.get('torre524');
    const busyTower = !!(tr && (tr.heli.active || tr.elev.riding || tr.nearHeli || tr.nearElev));
    if (!this.active && p && !p.vehicle && !busyTower) {
      let best = null, bestD = 999;
      for (const s of this.spots) {
        if (Math.abs(p.y - s.y) > 4.5) continue;
        const d = Math.hypot(p.x - s.x, p.z - s.z);
        if (d < s.radius && d < bestD) { best = s; bestD = d; }
      }
      this.nearSpot = best;
    }

    this._updateHUD();
  }

  _groundRef(x, z) {
    const sy = safeNum(surfaceY(x, z), 0);
    return Math.max(sy, WATER_Y);
  }

  _avoidBuildings(S, dt, isGlider) {
    // Evita atravessar ou travar em paredes de prédios: desliza suavemente para fora ou sobe por cima de obstáculos baixos
    const pad = isGlider ? 4.2 : 2.2;
    for (let i = 0; i < BOXES.length; i++) {
      const b = BOXES[i];
      if (!b || b.boatOnly) continue;
      if (S.x < b.x0 - pad || S.x > b.x1 + pad || S.z < b.z0 - pad || S.z > b.z1 + pad) continue;
      const topY = safeNum(b.h, 0);
      if (S.y >= topY + 0.8) continue;
      if (S.y >= topY - 2.2 && topY > 2) {
        // Sobrevoa o telhado suavemente
        S.y = Math.max(S.y, topY + (isGlider ? 2.4 : 0.4));
        if (!isGlider && S.vy < 0 && S.y <= topY + 0.7) {
          // Pouso suave no telhado em paraquedas
          return { landedRoof: topY };
        }
        continue;
      }
      // Desvia horizontalmente para a face mais próxima
      const dx0 = Math.abs(S.x - (b.x0 - pad));
      const dx1 = Math.abs((b.x1 + pad) - S.x);
      const dz0 = Math.abs(S.z - (b.z0 - pad));
      const dz1 = Math.abs((b.z1 + pad) - S.z);
      const m = Math.min(dx0, dx1, dz0, dz1);
      if (m === dx0) S.x = b.x0 - pad;
      else if (m === dx1) S.x = b.x1 + pad;
      else if (m === dz0) S.z = b.z0 - pad;
      else S.z = b.z1 + pad;
      if (isGlider) S.vy = Math.max(S.vy, 1.8);
    }
    return null;
  }

  drive(dt, mx, my, input) {
    if (!this.active) return false;
    const step = clamp(safeNum(dt, 0.016), 0.001, 0.06);
    const S = this.st;
    S.flightTime += step;

    const ds = this.G && this.G.dualStick534 && this.G.dualStick534.active ? this.G.dualStick534 : null;
    // Calibração exata Three.js Y-up:
    // steer < 0 (esquerda) => S.h AUMENTA; steer > 0 (direita) => S.h DIMINUI
    const steer = clamp(safeNum(mx, 0) + (ds ? safeNum(ds.rx, 0) + safeNum(ds.lx, 0) * 0.45 : 0), -1, 1);
    const fwdIn = clamp(safeNum(my, 0) + (ds ? safeNum(ds.ly, 0) : 0), -1, 1);
    const altIn = clamp(
      (ds ? safeNum(ds.ry, 0) : 0) + (this._keys.up ? 1 : 0) - (this._keys.down ? 1 : 0),
      -1, 1
    );

    if (this.mode === 'parachute') {
      S.openT = Math.min(1, S.openT + step / 0.65);
      S.h -= steer * 1.55 * step;
      const sinH = Math.sin(S.h), cosH = Math.cos(S.h);

      const targetSpd = fwdIn > 0 ? lerp(11.5, 18.5, fwdIn) : lerp(11.5, 5.2, -fwdIn);
      const targetSink = fwdIn > 0 ? lerp(-3.8, -6.2, fwdIn) : lerp(-3.8, -2.3, -fwdIn);
      const openScale = 0.45 + 0.55 * S.openT;

      S.vx = lerp(S.vx, sinH * targetSpd, clamp(step * 3.8, 0, 1));
      S.vz = lerp(S.vz, cosH * targetSpd, clamp(step * 3.8, 0, 1));
      S.vy = lerp(S.vy, targetSink * openScale, clamp(step * 4.5, 0, 1));

      S.x = clamp(S.x + S.vx * step, BOUNDS.x0 + 20, BOUNDS.x1 - 20);
      S.z = clamp(S.z + S.vz * step, BOUNDS.z0 + 20, BOUNDS.z1 - 20);
      S.y += S.vy * step;

      S.roll = lerp(S.roll, steer * 0.34, clamp(step * 6, 0, 1));
      S.pitch = lerp(S.pitch, fwdIn * 0.22, clamp(step * 6, 0, 1));
      S.speed = Math.hypot(S.vx, S.vz);
      this.vooRaso = false;
      this.groundEffect = 0;

      const roofHit = this._avoidBuildings(S, step, false);
      const gRef = this._groundRef(S.x, S.z);
      S.agl = Math.max(0, S.y - gRef);

      this._syncVisuals(step);
      this._updateWindAudio(true, S.speed, false);

      if ((roofHit && roofHit.landedRoof != null) || S.y <= gRef + 0.38) {
        S.y = roofHit && roofHit.landedRoof != null ? roofHit.landedRoof : gRef;
        this.exitFlight(true);
      }
      return true;
    }

    if (this.mode === 'glider') {
      // Espaço / botão ativa corrente térmica ascendente
      if ((input && input.jump) || this._keys.thermal) {
        this.triggerThermal();
        this._keys.thermal = false;
        if (input) input.jump = false;
      }

      // Curva fluida e calibrada (esquerda -> h aumenta, direita -> h diminui)
      S.h -= steer * 1.38 * step;
      const sinH = Math.sin(S.h), cosH = Math.cos(S.h);

      const gRef = this._groundRef(S.x, S.z);
      const agl = Math.max(0, S.y - gRef);
      S.agl = agl;

      // Verifica correntes térmicas naturais da cidade/praia
      let naturalThermal = 0;
      for (let i = 0; i < this.thermals.length; i++) {
        const th = this.thermals[i];
        const d = Math.hypot(S.x - th.x, S.z - th.z);
        if (d < th.r) {
          naturalThermal = Math.max(naturalThermal, th.lift * (1 - d / th.r));
        }
      }

      // Efeito Solo (Ground Effect) no Voo Raso: entre 1.8m e 8.0m acima do solo/mar, sustentação natural extra!
      let ge = 0;
      if (agl >= 1.2 && agl <= 8.5) {
        ge = clamp(1 - (agl - 1.8) / 6.7, 0, 1);
      }
      this.groundEffect = ge;
      this.vooRaso = agl >= 1.5 && agl <= 12.0;

      // Controle de arfagem/velocidade:
      // fwdIn > 0 (W / stick L cima) ou altIn < 0 (Shift / stick R baixo) => acelera & mergulha suave (entra em voo raso)
      // fwdIn < 0 (S / stick L baixo) ou altIn > 0 (stick R cima) => puxa nariz / freia suave / sobe em térmica
      const diveIn = clamp(fwdIn * 0.65 - altIn * 0.85, -1, 1);
      const thermalLift = (this.thermalBoost > 0 ? 7.2 : 0) + naturalThermal;

      const targetSpd = clamp(25.5 + diveIn * 11.5 + ge * 4.5, 13.5, 42.0);
      let targetVy = -1.32 - diveIn * 4.8 + thermalLift;

      // Almofada aerodinâmica de efeito solo impede bater no asfalto/água durante o voo raso!
      if (ge > 0 && targetVy < 0) {
        targetVy *= (1 - ge * 0.88);
      }
      if (agl < 2.2 && !(fwdIn < -0.65 && S.speed < 16)) {
        // Sustenta voo raso limpo em ~2.0m–2.6m (pousa só se frear forte ou clicar em Pousar)
        targetVy = Math.max(targetVy, (2.3 - agl) * 3.8);
      }

      S.speed = lerp(S.speed || 25, targetSpd, clamp(step * 2.6, 0, 1));
      S.vx = lerp(S.vx, sinH * S.speed, clamp(step * 4.2, 0, 1));
      S.vz = lerp(S.vz, cosH * S.speed, clamp(step * 4.2, 0, 1));
      S.vy = lerp(S.vy, targetVy, clamp(step * 3.6, 0, 1));

      S.x = clamp(S.x + S.vx * step, BOUNDS.x0 + 25, BOUNDS.x1 - 25);
      S.z = clamp(S.z + S.vz * step, BOUNDS.z0 + 25, BOUNDS.z1 - 25);
      S.y = clamp(S.y + S.vy * step, gRef + 0.2, 690);

      // Inclinação visual natural
      S.roll = lerp(S.roll, steer * 0.56, clamp(step * 5.2, 0, 1));
      const targetPitch = clamp(-S.vy * 0.038 + diveIn * 0.14, -0.32, 0.36);
      S.pitch = lerp(S.pitch, targetPitch, clamp(step * 5.0, 0, 1));

      this._avoidBuildings(S, step, true);
      S.agl = Math.max(0, S.y - this._groundRef(S.x, S.z));
      this.vooRaso = S.agl >= 1.5 && S.agl <= 12.0;

      this._syncVisuals(step);
      this._updateWindAudio(true, S.speed, this.vooRaso);

      // Pouso suave se frear forte bem baixo (agl < 1.8m)
      if (S.agl < 1.4 && fwdIn < -0.55 && S.speed < 17) {
        this.exitFlight(true);
      }
      return true;
    }

    return false;
  }

  _syncVisuals(dt) {
    const S = this.st;
    const p = this.G && this.G.player;
    if (p) {
      p.x = S.x;
      p.y = S.y;
      p.z = S.z;
      p.h = S.h;
      p.vx = S.vx;
      p.vy = S.vy;
      p.vz = S.vz;
      p.grounded = false;
    }

    if (this.mode === 'parachute') {
      const sc = 0.25 + 0.75 * S.openT;
      this.paraRig.position.set(S.x, S.y, S.z);
      this.paraRig.rotation.set(S.pitch * 0.35, S.h, S.roll);
      if (this._paraCanopy) {
        const sway = Math.sin(this._t * 2.4) * 0.035;
        this._paraCanopy.scale.set(sc, sc, sc);
        this._paraCanopy.rotation.z = sway;
      }
      if (this.G && this.G.hero && this.G.hero.g) {
        this.G.hero.g.visible = true;
        this.G.hero.g.position.set(S.x, S.y, S.z);
        this.G.hero.g.rotation.set(S.pitch * 0.3, S.h, S.roll * 0.45);
        if (this.G.hero.pose) this.G.hero.pose('idle', 0, dt);
      }
    } else if (this.mode === 'glider') {
      this.gliderRig.position.set(S.x, S.y + 1.15, S.z);
      this.gliderRig.rotation.set(S.pitch, S.h, S.roll);
      const trailOp = this.vooRaso ? 0.65 : 0.24;
      for (let i = 0; i < this._wingTrails.length; i++) {
        const tr = this._wingTrails[i];
        tr.material.opacity = trailOp;
        tr.scale.y = this.vooRaso ? 1.55 : 0.95;
      }
      if (this.G && this.G.hero && this.G.hero.g) {
        this.G.hero.g.visible = true;
        this.G.hero.g.position.set(S.x, S.y - 0.15, S.z);
        this.G.hero.g.rotation.set(0.32 + S.pitch * 0.65, S.h, S.roll * 0.75);
        if (this.G.hero.pose) this.G.hero.pose('idle', 0, dt);
      }
    }
  }

  cam(camera, dt) {
    if (!this.active) return false;
    const S = this.st;
    const sinH = Math.sin(S.h), cosH = Math.cos(S.h);
    const isGlider = this.mode === 'glider';

    const dist = isGlider ? (this.vooRaso ? 9.6 : 11.4) : 11.2;
    const height = isGlider ? (this.vooRaso ? 4.1 : 5.0) : 5.2;
    const desired = new THREE.Vector3(
      S.x - sinH * dist,
      Math.max(S.y + height, WATER_Y + 1.6),
      S.z - cosH * dist
    );
    camera.position.lerp(desired, clamp(safeNum(dt, 0.016) * 6.0, 0.14, 1));
    camera.lookAt(
      S.x + sinH * (isGlider ? 10 : 5),
      S.y + (isGlider ? 0.55 : 2.6),
      S.z + cosH * (isGlider ? 10 : 5)
    );
    return true;
  }

  act() {
    if (this.active) {
      this.exitFlight(true);
      return true;
    }
    if (this.nearSpot) {
      if (this.nearSpot.type === 'glider') this.launchGlider(this.nearSpot.id);
      else this.launchParachute(this.nearSpot.id);
      return true;
    }
    return false;
  }

  // ---- 6) Áudio seguro de vento / chimes (zero NaN) ----
  _playChime(f0, f1, dur) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = this.G && this.G.audio && this.G.audio.ctx;
      if (!ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(safeNum(f0, 440), now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(80, safeNum(f1, 660)), now + safeNum(dur, 0.25));
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + safeNum(dur, 0.25));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + safeNum(dur, 0.25) + 0.02);
    } catch (_) {}
  }

  _updateWindAudio(on, speed, lowSkim) {
    try {
      const ctx = this.G && this.G.audio && this.G.audio.ctx;
      if (!ctx || ctx.state !== 'running') return;
      if (!on) {
        if (this._windGain) this._windGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
        return;
      }
      if (!this._windNode) {
        const len = ctx.sampleRate;
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const filt = ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.value = 340;
        filt.Q.value = 1.4;
        const gain = ctx.createGain();
        gain.gain.value = 0.0001;
        src.connect(filt);
        filt.connect(gain);
        gain.connect(ctx.destination);
        src.start();
        this._windNode = src;
        this._windFilt = filt;
        this._windGain = gain;
      }
      const sp = clamp(safeNum(speed, 10) / 40, 0.1, 1);
      const targetG = (lowSkim ? 0.055 : 0.032) * sp;
      const targetF = 240 + sp * 460 + (lowSkim ? 180 : 0);
      if (Number.isFinite(targetG) && Number.isFinite(targetF)) {
        this._windGain.gain.setTargetAtTime(targetG, ctx.currentTime, 0.08);
        this._windFilt.frequency.setTargetAtTime(targetF, ctx.currentTime, 0.08);
      }
    } catch (_) {}
  }

  // ---- 7) Interface 100% DOM API (zero innerHTML, zero sobreposição) ----
  _injectStyles() {
    if (document.getElementById('voo535Css')) return;
    const acc = this.isNeon ? '#ff3fa8' : '#ffd166';
    const st = document.createElement('style');
    st.id = 'voo535Css';
    st.textContent = [
      '#v535Hud{position:fixed;top:148px;left:50%;transform:translateX(-50%);z-index:28;background:rgba(9,16,30,0.88);color:#f3f8ff;border:1.5px solid rgba(41,240,255,0.52);border-radius:14px;padding:6px 12px;font:700 12px/1.3 system-ui,sans-serif;display:flex;align-items:center;gap:9px;flex-wrap:wrap;justify-content:center;max-width:92vw;box-shadow:0 6px 20px rgba(0,0,0,0.42);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);pointer-events:none}',
      '#v535Hud[hidden]{display:none!important}',
      '.v535Badge{background:rgba(41,240,255,0.18);color:#8ff4ff;padding:2px 8px;border-radius:999px;font-weight:800;white-space:nowrap}',
      '.v535Meta{opacity:0.92;white-space:nowrap}',
      '.v535Raso{background:linear-gradient(135deg,' + acc + ',#29f0ff);color:#08111e;padding:2px 9px;border-radius:999px;font-weight:900;white-space:nowrap;box-shadow:0 0 12px rgba(41,240,255,0.55)}',
      '.v535Raso[hidden]{display:none!important}',
      '#v535Prompt{position:fixed;bottom:92px;left:50%;transform:translateX(-50%);z-index:28;background:rgba(9,16,30,0.92);color:#fff;border:1.5px solid ' + acc + ';border-radius:999px;padding:8px 16px;font:800 13px system-ui,sans-serif;cursor:pointer;box-shadow:0 5px 18px rgba(0,0,0,0.42);white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis}',
      '#v535Prompt[hidden]{display:none!important}',
      '@media(max-width:720px){#v535Hud{top:144px;padding:5px 10px;font-size:11px;gap:6px}}',
      '@media(max-height:440px){#v535Hud{top:46px;padding:4px 9px;font-size:11px;gap:6px}#v535Prompt{bottom:64px;padding:6px 12px;font-size:11px}}',
    ].join('');
    document.head.appendChild(st);
  }

  _buildUI() {
    this.hudEl = makeEl('div', null);
    this.hudEl.id = 'v535Hud';
    this.hudEl.hidden = true;

    this.badgeEl = makeEl('span', 'v535Badge', '🪂 Paraquedas');
    this.metaEl = makeEl('span', 'v535Meta', 'ALT 0m · 0 km/h');
    this.rasoEl = makeEl('span', 'v535Raso', '⚡ Voo Raso!');
    this.rasoEl.hidden = true;

    this.hudEl.append(this.badgeEl, this.metaEl, this.rasoEl);
    document.body.appendChild(this.hudEl);

    this.promptEl = makeEl('button', null, '🪂 Saltar de Paraquedas [E]');
    this.promptEl.id = 'v535Prompt';
    this.promptEl.type = 'button';
    this.promptEl.hidden = true;
    this.promptEl.addEventListener('click', () => this.act());
    document.body.appendChild(this.promptEl);
  }

  _bindKeys() {
    const onKey = (e, down) => {
      if (!this.active) return;
      if (e.code === 'Space') { this._keys.thermal = down; }
      else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { this._keys.down = down; }
      else if (e.code === 'KeyQ') { this._keys.up = down; }
    };
    window.addEventListener('keydown', e => onKey(e, true));
    window.addEventListener('keyup', e => onKey(e, false));
  }

  _updateHUD() {
    if (!this.hudEl || !this.promptEl) return;
    if (this.active) {
      this.hudEl.hidden = false;
      this.promptEl.hidden = true;
      const S = this.st;
      const kmh = Math.round(safeNum(S.speed, 0) * 3.6);
      const agl = Math.round(safeNum(S.agl, 0));
      this.badgeEl.textContent = this.mode === 'glider' ? '🪁 Asa-Delta' : '🪂 Paraquedas';
      this.metaEl.textContent = 'ALT ' + agl + 'm · ' + kmh + ' km/h';
      this.rasoEl.hidden = !(this.mode === 'glider' && this.vooRaso);
      return;
    }
    this.hudEl.hidden = true;
    if (this.nearSpot) {
      this.promptEl.textContent = this.nearSpot.label;
      this.promptEl.hidden = false;
    } else {
      this.promptEl.hidden = true;
    }
  }

  getState() {
    return {
      active: this.active,
      mode: this.mode,
      vooRaso: this.vooRaso,
      groundEffect: +this.groundEffect.toFixed(3),
      thermalBoost: +this.thermalBoost.toFixed(2),
      x: +this.st.x.toFixed(2),
      y: +this.st.y.toFixed(2),
      z: +this.st.z.toFixed(2),
      h: +this.st.h.toFixed(3),
      vx: +this.st.vx.toFixed(2),
      vy: +this.st.vy.toFixed(2),
      vz: +this.st.vz.toFixed(2),
      speed: +this.st.speed.toFixed(2),
      agl: +this.st.agl.toFixed(2),
      pitch: +this.st.pitch.toFixed(3),
      roll: +this.st.roll.toFixed(3),
      openT: +this.st.openT.toFixed(2),
      spots: this.spots.map(s => ({ id: s.id, type: s.type, deck: s.deck, x: +s.x.toFixed(1), y: s.y, z: +s.z.toFixed(1) })),
    };
  }
}
