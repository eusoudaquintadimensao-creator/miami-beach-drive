// t524: Mega Torre Futurística Ondulada — Torre Solara 2088 / Torre Nexus 2088
// Arranha-céu surreal futurístico ondulado (~2x o prédio mais alto do mapa), shopping térreo acessível a pé,
// elevador panorâmico de vidro funcional, cobertura mansão 360°, piscina suspensa em balanço e heliponto com helicóptero de luxo pilotável.
// 100% DOM API (zero innerHTML, zero eval/Function), lazy-load via t483.js.
import * as THREE from 'three';
import { BOXES, HOOKS, LANDMARKS, WATER_Y, addBox, groundY, surfaceY, walkable } from './world.js';
import { canvasTex, clamp, lerp } from './util.js';

export const TOWER_POS = { x: -360, z: -668 };
export const TOWER_SPEC = {
  x: TOWER_POS.x,
  z: TOWER_POS.z,
  groundY: 0.16,
  mallH: 18,
  mallR: 29,
  skyLoungeY: 250,
  skyLoungeH: 14,
  skyLoungeR: 25.5,
  penthouseY: 506,
  penthouseH: 18,
  penthouseR: 28,
  helipadY: 530,
  helipadR: 22,
  crownTopY: 582,
  shaftX: TOWER_POS.x + 27, // -333 (fachada leste voltada para a baía e praia)
  shaftZ: TOWER_POS.z,      // -668
  poolSlab: { x0: TOWER_POS.x + 26, x1: TOWER_POS.x + 56, z0: TOWER_POS.z - 11, z1: TOWER_POS.z + 11 },
  poolWater: { x0: TOWER_POS.x + 31, x1: TOWER_POS.x + 52, z0: TOWER_POS.z - 6.5, z1: TOWER_POS.z + 6.5 },
};

function fnv1a(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return ('00000000' + h.toString(16)).slice(-8);
}

function makeEl(tag, cls, txt) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (txt != null) el.textContent = txt;
  return el;
}

function waveProfile(y, ang) {
  const t = clamp((y - 18) / (TOWER_SPEC.penthouseY - 18), 0, 1);
  const baseR = 23.5 + 4.8 * Math.sin(t * Math.PI * 3.2) + 2.4 * Math.cos(t * Math.PI * 6.0) - 2.0 * Math.sin(t * Math.PI);
  const twist = t * Math.PI * 1.15 + 0.35 * Math.sin(t * Math.PI * 2.5);
  const a = ang + twist;
  const lobe = 1 + 0.14 * Math.cos(3 * a) + 0.06 * Math.sin(2 * a - t * 4.0);
  const swayX = Math.sin(t * Math.PI * 2.0) * 3.2;
  const swayZ = Math.cos(t * Math.PI * 1.5) * 2.2 - 2.2;
  const r = baseR * lobe;
  return { x: swayX + Math.cos(ang) * r, z: swayZ + Math.sin(ang) * r, r };
}

function makeFacadeTex(isNeon) {
  return canvasTex(256, 256, (c, w, h) => {
    const grd = c.createLinearGradient(0, 0, w, h);
    if (isNeon) {
      grd.addColorStop(0, '#0a1633');
      grd.addColorStop(0.5, '#13284f');
      grd.addColorStop(1, '#1d1848');
    } else {
      grd.addColorStop(0, '#1b3c59');
      grd.addColorStop(0.5, '#2d6386');
      grd.addColorStop(1, '#17324a');
    }
    c.fillStyle = grd;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = isNeon ? 'rgba(0,240,255,0.28)' : 'rgba(215,244,255,0.32)';
    c.lineWidth = 2;
    for (let x = 0; x <= w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let y = 0; y <= h; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 8; col++) {
        if ((row * 7 + col * 13) % 5 === 0) {
          c.fillStyle = isNeon ? 'rgba(255,46,151,0.22)' : 'rgba(255,214,112,0.24)';
          c.fillRect(col * 32 + 4, row * 24 + 4, 24, 16);
        } else if ((row * 3 + col * 5) % 4 === 0) {
          c.fillStyle = 'rgba(130,245,255,0.20)';
          c.fillRect(col * 32 + 4, row * 24 + 4, 24, 16);
        }
      }
    }
  });
}

function makeSignTex(title, sub, isNeon) {
  return canvasTex(512, 128, (c, w, h) => {
    const grd = c.createLinearGradient(0, 0, w, 0);
    if (isNeon) {
      grd.addColorStop(0, '#090d24'); grd.addColorStop(0.5, '#1b1140'); grd.addColorStop(1, '#09182e');
    } else {
      grd.addColorStop(0, '#0c1f35'); grd.addColorStop(0.5, '#133252'); grd.addColorStop(1, '#0c1f35');
    }
    c.fillStyle = grd;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = isNeon ? '#00f0ff' : '#ffd166';
    c.lineWidth = 6;
    c.strokeRect(5, 5, w - 10, h - 10);
    c.fillStyle = isNeon ? '#ff5cc8' : '#ffd166';
    c.font = '900 34px system-ui,sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(title, w / 2, 48);
    c.fillStyle = '#dffbff';
    c.font = '700 20px system-ui,sans-serif';
    c.fillText(sub, w / 2, 90);
  });
}

function makeHelipadTex(isNeon) {
  return canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = isNeon ? '#14192d' : '#26303d';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = isNeon ? '#00f0ff' : '#ffd166';
    c.lineWidth = 18;
    c.beginPath(); c.arc(w / 2, h / 2, 200, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.35)';
    c.lineWidth = 6;
    c.setLineDash([22, 16]);
    c.beginPath(); c.arc(w / 2, h / 2, 232, 0, Math.PI * 2); c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#ffffff';
    c.fillRect(184, 136, 36, 240);
    c.fillRect(292, 136, 36, 240);
    c.fillRect(184, 236, 144, 40);
  });
}

function makeArtScreenTex(isNeon) {
  return canvasTex(256, 128, (c, w, h) => {
    const grd = c.createLinearGradient(0, 0, w, h);
    if (isNeon) {
      grd.addColorStop(0, '#0c0829'); grd.addColorStop(0.5, '#ff2e97'); grd.addColorStop(1, '#00f0ff');
    } else {
      grd.addColorStop(0, '#0f2847'); grd.addColorStop(0.5, '#ff9f43'); grd.addColorStop(1, '#28e8ff');
    }
    c.fillStyle = grd;
    c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,0.88)';
    c.beginPath(); c.arc(w * 0.5, h * 0.45, 28, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(10,18,34,0.45)';
    for (let i = 0; i < 6; i++) {
      c.fillRect(20 + i * 38, h * 0.62 - (i % 3) * 10, 26, h * 0.38 + 10);
    }
  });
}

export class Torre524 {
  constructor(G) {
    this.G = G;
    this.isNeon = !!(G.SAVE_KEY && /neon|cyber|nd/i.test(G.SAVE_KEY)) || /Neon/i.test(document.title || '');
    this.name = this.isNeon ? 'Torre Nexus 2088' : 'Torre Solara 2088';
    this.heliName = this.isNeon ? 'Nexus AeroLux H1' : 'Solara SkyLux H1';
    this.storageKey = this.isNeon ? 'nd-torre524-v1' : 'mbd-torre524-v1';

    // Medir a altura do maior prédio existente no mapa antes de adicionar a Mega Torre
    this.maxExistingBuildingH = 250;
    for (const b of BOXES) {
      if (!b.boatOnly && b.h && b.h > this.maxExistingBuildingH && b.h < 450) {
        this.maxExistingBuildingH = b.h;
      }
    }
    this.height = TOWER_SPEC.crownTopY;
    this.heightRatio = +(this.height / this.maxExistingBuildingH).toFixed(2);

    this.state = this._loadState();
    this.group = new THREE.Group();
    this.group.name = 'MegaTorre524';
    G.scene.add(this.group);

    // Estado de navegação do jogador na torre
    this.deck = 'ground'; // 'ground' | 'skylounge' | 'penthouse' | 'helipad'
    this.inPool = false;
    this._keys = { shift: false, jump: false };
    this._deckVy = 0;
    this.elev = {
      y: TOWER_SPEC.groundY,
      targetY: TOWER_SPEC.groundY,
      fromY: TOWER_SPEC.groundY,
      riding: false,
      progress: 0,
      dur: 4.2,
      targetFloor: 'ground',
      doorOpen: 1,
    };

    // Estado do helicóptero de luxo
    this.heli = {
      active: false,
      x: TOWER_SPEC.x,
      y: TOWER_SPEC.helipadY,
      z: TOWER_SPEC.z,
      vx: 0,
      vy: 0,
      vz: 0,
      h: Math.PI * 0.25,
      pitch: 0,
      roll: 0,
      spool: 0.25,
      rotorAng: 0,
      onHelipad: true,
      keys: { up: false, down: false },
    };

    this.nearElev = false;
    this.nearHeli = false;
    this.nearStair = false;
    this.menuOpen = false;
    this.elevMenuOpen = false;
    this._t = 0;
    this._beacons = [];
    this._audio = { ctx: null, osc: null, gain: null, rotorOsc: null, rotorGain: null };

    this._buildTower();
    this._buildGroundMall();
    this._buildElevatorShaftAndCabin();
    this._buildPenthouseAndPool();
    this._buildHelipadAndHelicopter();
    this._registerCollidersAndMap();
    this._injectStyles();
    this._buildUI();
    this._hookPhone();
    this._hookKeys();

    window.__TORRE524 = this;
  }

  _loadState() {
    const def = { visitedMall: false, rodeElev: false, visitedPenthouse: false, swamPool: false, flewHeli: false };
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.d !== 'object' || typeof parsed.c !== 'string') return def;
      const str = JSON.stringify(parsed.d);
      if (fnv1a(str + '|' + this.storageKey) !== parsed.c) return def;
      return Object.assign(def, parsed.d);
    } catch {
      return def;
    }
  }

  _saveState() {
    try {
      const str = JSON.stringify(this.state);
      localStorage.setItem(this.storageKey, JSON.stringify({ d: this.state, c: fnv1a(str + '|' + this.storageKey) }));
    } catch { /* ignore storage quota */ }
  }

  _markDiscovery(key, toastMsg) {
    if (this.state[key]) return;
    this.state[key] = true;
    this._saveState();
    if (toastMsg && this.G.ui && this.G.ui.toast) this.G.ui.toast(toastMsg, 2600);
  }

  _palette() {
    if (this.isNeon) {
      return {
        accent1: 0x00f0ff,
        accent2: 0xff2e97,
        metal: 0x253048,
        metalLight: 0x8ea8c8,
        glass: 0x163258,
        floorDark: 0x151a2e,
        floorLight: 0x242c44,
        warm: 0xffa6e8,
        water: 0x00f0ff,
        heliBody: 0x151b2c,
        heliTrim: 0x00f0ff,
        heliAccent: 0xff2e97,
      };
    }
    return {
      accent1: 0x28e8ff,
      accent2: 0xffd166,
      metal: 0x304154,
      metalLight: 0xcbd9e6,
      glass: 0x2c6c94,
      floorDark: 0x222c38,
      floorLight: 0xe6dfd3,
      warm: 0xffe4b5,
      water: 0x24e5f0,
      heliBody: 0xf4f7fb,
      heliTrim: 0xffc845,
      heliAccent: 0x1e2b3b,
    };
  }

  _buildTower() {
    const P = this._palette();
    const { x: TX, z: TZ, mallH, penthouseY, helipadY, crownTopY } = TOWER_SPEC;
    const g = new THREE.Group();
    g.position.set(TX, 0, TZ);
    this.group.add(g);

    // 1) Pele contínua envidraçada metálica ondulada (1 BufferGeometry lofted)
    const rings = 56;
    const segs = 32;
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= rings; i++) {
      const y = mallH + (penthouseY - mallH) * (i / rings);
      for (let j = 0; j <= segs; j++) {
        const ang = (j / segs) * Math.PI * 2;
        const p = waveProfile(y, ang);
        positions.push(p.x, y, p.z);
        const nx = Math.cos(ang), nz = Math.sin(ang);
        normals.push(nx, 0.08, nz);
        uvs.push((j / segs) * 8, (i / rings) * 28);
      }
    }
    for (let i = 0; i < rings; i++) {
      for (let j = 0; j < segs; j++) {
        const a = i * (segs + 1) + j;
        const b = a + segs + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const skinGeo = new THREE.BufferGeometry();
    skinGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    skinGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    skinGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    skinGeo.setIndex(indices);
    skinGeo.computeVertexNormals();

    const facadeTex = makeFacadeTex(this.isNeon);
    facadeTex.wrapS = facadeTex.wrapT = THREE.RepeatWrapping;
    const skinMat = new THREE.MeshStandardMaterial({
      map: facadeTex,
      color: this.isNeon ? 0x9ac8ff : 0xd8f0ff,
      metalness: 0.78,
      roughness: 0.16,
      emissive: this.isNeon ? 0x10284e : 0x0b2238,
      emissiveIntensity: 0.35,
    });
    const skinMesh = new THREE.Mesh(skinGeo, skinMat);
    g.add(skinMesh);

    // 2) Lajes / anéis ondulados esculturais + faixas LED dourado-ciano (InstancedMesh)
    const slabCount = 44;
    const slabGeo = new THREE.CylinderGeometry(1, 1.03, 1.4, 24, 1, false);
    const slabMat = new THREE.MeshStandardMaterial({ color: P.metalLight, metalness: 0.72, roughness: 0.24 });
    const slabInst = new THREE.InstancedMesh(slabGeo, slabMat, slabCount);

    const ledGeo = new THREE.TorusGeometry(1.02, 0.045, 6, 32);
    ledGeo.rotateX(Math.PI / 2);
    const ledMat1 = new THREE.MeshBasicMaterial({ color: P.accent1, toneMapped: false });
    const ledMat2 = new THREE.MeshBasicMaterial({ color: P.accent2, toneMapped: false });
    const ledInst1 = new THREE.InstancedMesh(ledGeo, ledMat1, Math.ceil(slabCount / 2));
    const ledInst2 = new THREE.InstancedMesh(ledGeo, ledMat2, Math.floor(slabCount / 2));

    const dummy = new THREE.Object3D();
    let i1 = 0, i2 = 0;
    for (let i = 0; i < slabCount; i++) {
      const y = mallH + 6 + (penthouseY - mallH - 12) * (i / (slabCount - 1));
      const t = (y - mallH) / (penthouseY - mallH);
      const r = 24.4 + 4.8 * Math.sin(t * Math.PI * 3.2) + 2.4 * Math.cos(t * Math.PI * 6.0) - 1.8 * Math.sin(t * Math.PI);
      const sx = r * (1.08 + 0.1 * Math.cos(t * 9.0));
      const sz = r * (0.94 + 0.1 * Math.sin(t * 7.5));
      const swayX = Math.sin(t * Math.PI * 2.0) * 3.2;
      const swayZ = Math.cos(t * Math.PI * 1.5) * 2.2 - 2.2;
      dummy.position.set(swayX, y, swayZ);
      dummy.rotation.set(0, t * Math.PI * 1.15, 0);
      dummy.scale.set(sx, 1, sz);
      dummy.updateMatrix();
      slabInst.setMatrixAt(i, dummy.matrix);
      if (i % 2 === 0) ledInst1.setMatrixAt(i1++, dummy.matrix);
      else ledInst2.setMatrixAt(i2++, dummy.matrix);
    }
    slabInst.instanceMatrix.needsUpdate = true;
    ledInst1.instanceMatrix.needsUpdate = true;
    ledInst2.instanceMatrix.needsUpdate = true;
    g.add(slabInst, ledInst1, ledInst2);

    // 3) 4 Exo-costelas espiraladas metálicas luminosas
    const ribMat = new THREE.MeshStandardMaterial({ color: P.metalLight, metalness: 0.85, roughness: 0.18 });
    for (let k = 0; k < 4; k++) {
      const pts = [];
      const baseAng = (k / 4) * Math.PI * 2 + 0.35;
      for (let s = 0; s <= 40; s++) {
        const y = mallH + (penthouseY - mallH) * (s / 40);
        const p = waveProfile(y, baseAng + (s / 40) * Math.PI * 0.9);
        pts.push(new THREE.Vector3(p.x * 1.04, y, p.z * 1.04));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tubeGeo = new THREE.TubeGeometry(curve, 48, 0.85, 6, false);
      g.add(new THREE.Mesh(tubeGeo, ribMat));
    }

    // 4) Coroa surreal futurística ondulada e pináculo no quadrante NW do topo (livre do heliponto)
    const crownGroup = new THREE.Group();
    const crownMat = new THREE.MeshStandardMaterial({ color: P.metalLight, metalness: 0.84, roughness: 0.16 });
    const spireGlowMat = new THREE.MeshBasicMaterial({ color: P.accent1, toneMapped: false });
    const spireGoldMat = new THREE.MeshBasicMaterial({ color: P.accent2, toneMapped: false });
    for (let k = 0; k < 3; k++) {
      const ang = Math.PI * 0.95 + (k - 1) * 0.42;
      const pts = [
        new THREE.Vector3(Math.cos(ang) * 23, helipadY - 6, Math.sin(ang) * 23),
        new THREE.Vector3(Math.cos(ang) * 25, helipadY + 18, Math.sin(ang) * 25),
        new THREE.Vector3(Math.cos(ang) * 19, helipadY + 38, Math.sin(ang) * 19),
        new THREE.Vector3(Math.cos(ang) * 14, crownTopY - 6, Math.sin(ang) * 14),
      ];
      const fin = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 1.35 - k * 0.15, 6, false), crownMat);
      crownGroup.add(fin);
    }
    // Pináculo principal a NW (-15, y, -15) alcançando crownTopY = 582m
    const spireH = crownTopY - helipadY;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 1.3, spireH, 10), crownMat);
    spire.position.set(-15, helipadY + spireH / 2, -15);
    crownGroup.add(spire);
    const beaconOrb = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 10), spireGlowMat);
    beaconOrb.position.set(-15, crownTopY, -15);
    crownGroup.add(beaconOrb);
    this._beacons.push(beaconOrb);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.28, 8, 28), spireGoldMat);
    halo.position.set(-15, crownTopY - 12, -15);
    halo.rotation.x = Math.PI / 2;
    crownGroup.add(halo);
    g.add(crownGroup);
  }

  _buildGroundMall() {
    const P = this._palette();
    const { x: TX, z: TZ, groundY: GY, mallH, mallR } = TOWER_SPEC;
    const g = new THREE.Group();
    g.position.set(TX, 0, TZ);
    this.group.add(g);

    const floorMat = new THREE.MeshStandardMaterial({ color: P.floorLight, roughness: 0.22, metalness: 0.18 });
    const darkMat = new THREE.MeshStandardMaterial({ color: P.floorDark, roughness: 0.35, metalness: 0.45 });
    const metalMat = new THREE.MeshStandardMaterial({ color: P.metalLight, metalness: 0.78, roughness: 0.22 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: P.glass, transparent: true, opacity: 0.36, metalness: 0.65, roughness: 0.1, side: THREE.DoubleSide,
    });
    const glow1 = new THREE.MeshBasicMaterial({ color: P.accent1, toneMapped: false });
    const glow2 = new THREE.MeshBasicMaterial({ color: P.accent2, toneMapped: false });

    // Esplanada externa de chegada ligando à Rua 5 N Centro (z = -600 -> local z = +68)
    const plaza = new THREE.Mesh(new THREE.BoxGeometry(68, 0.18, 88), darkMat);
    plaza.position.set(0, 0.06, 16);
    g.add(plaza);

    // Piso circular interno do Shopping Ondulado
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(mallR + 1.5, mallR + 2.2, 0.28, 36), floorMat);
    floor.position.set(0, GY - 0.14, 0);
    g.add(floor);

    // Anéis luminosos no piso
    for (const [r, mat] of [[9, glow1], [17.5, glow2], [25.5, glow1]]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.11, 6, 48), mat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = GY + 0.02;
      g.add(ring);
    }

    // Parede curva envidraçada do térreo com grande abertura sul (arco de entrada de 16m: z = +mallR)
    // Abertura sul está em ang = Math.PI/2 (±0.34 rad -> ~20m livre!)
    const arcStart = Math.PI * 0.5 + 0.34;
    const arcLen = Math.PI * 2 - 0.68;
    const wallGeo = new THREE.CylinderGeometry(mallR, mallR, mallH, 36, 1, true, arcStart, arcLen);
    const wall = new THREE.Mesh(wallGeo, glassMat);
    wall.position.y = mallH / 2;
    g.add(wall);

    // Colunas esculturais curvas ao redor do átrio
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      if (Math.abs(Math.atan2(Math.sin(ang - Math.PI / 2), Math.cos(ang - Math.PI / 2))) < 0.38) continue;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.05, mallH, 10), metalMat);
      col.position.set(Math.cos(ang) * (mallR - 0.5), mallH / 2, Math.sin(ang) * (mallR - 0.5));
      g.add(col);
    }

    // Teto ondulado luminoso do Shopping (anéis concêntricos em curvas)
    const ceil = new THREE.Mesh(new THREE.CylinderGeometry(mallR + 2, mallR + 2.5, 1.6, 36), darkMat);
    ceil.position.y = mallH;
    g.add(ceil);
    for (let i = 0; i < 4; i++) {
      const r = 7 + i * 5.8;
      const waveRing = new THREE.Mesh(new THREE.TorusGeometry(r, 0.32, 8, 44), i % 2 === 0 ? glow1 : glow2);
      waveRing.rotation.x = Math.PI / 2;
      waveRing.position.y = mallH - 1.1 - Math.sin(i * 1.1) * 0.7;
      g.add(waveRing);
    }

    // Grande pórtico futurístico ondulado de entrada (lado Sul, z = +mallR)
    for (let i = 0; i < 3; i++) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(10.5 - i * 1.1, 0.45, 8, 28, Math.PI), i === 1 ? glow2 : metalMat);
      arch.position.set(0, GY, mallR + 2.5 + i * 3.2);
      g.add(arch);
    }
    const signTex = makeSignTex(this.name.toUpperCase(), 'SHOPPING ONDULADO · ELEVADOR 360° · COBERTURA', this.isNeon);
    const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(18, 4.4), new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false }));
    signMesh.position.set(0, 12.2, mallR + 4.5);
    g.add(signMesh);

    // 6 Lojas / Vitrines futurísticas iluminadas ao longo do perímetro interno
    const shops = [
      { ang: -Math.PI * 0.78, name: 'GALERIA SOLAR', sub: 'DESIGN & ARTE', col: P.accent2 },
      { ang: -Math.PI * 0.50, name: 'MODA 2088', sub: 'ALTA COSTURA', col: P.accent1 },
      { ang: -Math.PI * 0.22, name: 'TECH PRISMA', sub: 'FUTURO & SOM', col: P.accent2 },
      { ang: Math.PI * 0.16, name: 'CAFÉ HORIZONTE', sub: 'LOUNGE GOURMET', col: P.accent1 },
      { ang: Math.PI * 0.84, name: 'JOIAS AURORA', sub: 'CRISTAIS & LUZ', col: P.accent2 },
      { ang: Math.PI * 1.02, name: 'ARTE FUTURA', sub: 'ESCULTURAS 3D', col: P.accent1 },
    ];
    for (const s of shops) {
      const sg = new THREE.Group();
      const sr = mallR - 4.4;
      sg.position.set(Math.cos(s.ang) * sr, GY, Math.sin(s.ang) * sr);
      sg.rotation.y = -s.ang - Math.PI / 2;
      const box = new THREE.Mesh(new THREE.BoxGeometry(8.4, 5.2, 3.6), darkMat);
      box.position.set(0, 2.6, -1.6);
      sg.add(box);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 3.4), new THREE.MeshBasicMaterial({ color: s.col, transparent: true, opacity: 0.26, toneMapped: false }));
      win.position.set(0, 2.3, 0.24);
      sg.add(win);
      const counter = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.0, 1.1), metalMat);
      counter.position.set(0, 0.5, 0.9);
      sg.add(counter);
      const sTex = makeSignTex(s.name, s.sub, this.isNeon);
      const sSign = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 1.5), new THREE.MeshBasicMaterial({ map: sTex, toneMapped: false }));
      sSign.position.set(0, 5.6, 0.28);
      sg.add(sSign);
      g.add(sg);
    }

    // Fonte luminosa zen central + jardins internos + bancos modernos
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.2, 0.75, 28), metalMat);
    basin.position.set(0, GY + 0.37, -1);
    g.add(basin);
    const fWater = new THREE.Mesh(
      new THREE.CylinderGeometry(5.0, 5.0, 0.14, 28),
      new THREE.MeshBasicMaterial({ color: P.water, transparent: true, opacity: 0.8, toneMapped: false })
    );
    fWater.position.set(0, GY + 0.72, -1);
    g.add(fWater);
    this._fountainRing = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.16, 8, 28), glow1);
    this._fountainRing.rotation.x = Math.PI / 2;
    this._fountainRing.position.set(0, GY + 1.5, -1);
    g.add(this._fountainRing);

    const sculp = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 1), new THREE.MeshStandardMaterial({ color: P.accent2, metalness: 0.9, roughness: 0.12, emissive: P.accent2, emissiveIntensity: 0.35 }));
    sculp.position.set(0, GY + 3.2, -1);
    g.add(sculp);
    this._mallSculp = sculp;

    // Bancos modernos e vasos com palmeiras internas
    const leafMat = new THREE.MeshStandardMaterial({ color: this.isNeon ? 0x16b898 : 0x2ca858, roughness: 0.65 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.5;
      const bx = Math.cos(a) * 12.2, bz = Math.sin(a) * 12.2 - 1;
      const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.55, 1.05), darkMat);
      bench.position.set(bx, GY + 0.28, bz);
      bench.rotation.y = -a + Math.PI / 2;
      g.add(bench);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.65, 1.1, 10), metalMat);
      pot.position.set(Math.cos(a) * 15.2, GY + 0.55, Math.sin(a) * 15.2 - 1);
      g.add(pot);
      const plant = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.8, 7), leafMat);
      plant.position.set(Math.cos(a) * 15.2, GY + 2.4, Math.sin(a) * 15.2 - 1);
      g.add(plant);
    }

    // Hall do Elevador Panorâmico de Vidro (lado Leste, local x = +22, z = 0)
    const elevArch = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.26, 8, 24, Math.PI), glow1);
    elevArch.rotation.y = Math.PI / 2;
    elevArch.position.set(22.5, GY + 0.2, 0);
    g.add(elevArch);
    const eSignTex = makeSignTex('ELEVADOR PANORÂMICO', 'VIDRO 360° · COBERTURA · HELIPONTO', this.isNeon);
    const eSign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.6), new THREE.MeshBasicMaterial({ map: eSignTex, toneMapped: false }));
    eSign.rotation.y = -Math.PI / 2;
    eSign.position.set(22.2, GY + 4.8, 0);
    g.add(eSign);
  }

  _buildElevatorShaftAndCabin() {
    const P = this._palette();
    const { shaftX, shaftZ, groundY: GY, helipadY } = TOWER_SPEC;
    const shaftH = helipadY + 8;

    const sg = new THREE.Group();
    sg.position.set(shaftX, 0, shaftZ);
    this.group.add(sg);

    // Poço panorâmico de vidro externo (visível de fora e com vista livre durante a subida)
    const shaftGlassMat = new THREE.MeshStandardMaterial({
      color: 0xaef4ff, transparent: true, opacity: 0.16, metalness: 0.4, roughness: 0.08, side: THREE.DoubleSide, depthWrite: false,
    });
    const railMat = new THREE.MeshStandardMaterial({ color: P.metalLight, metalness: 0.85, roughness: 0.2 });
    const ledMat = new THREE.MeshBasicMaterial({ color: P.accent1, toneMapped: false });

    const shaftTube = new THREE.Mesh(new THREE.BoxGeometry(5.8, shaftH, 5.8), shaftGlassMat);
    shaftTube.position.y = shaftH / 2;
    sg.add(shaftTube);

    for (const [cx, cz] of [[-2.9, -2.9], [2.9, -2.9], [-2.9, 2.9], [2.9, 2.9]]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, shaftH, 0.28), railMat);
      col.position.set(cx, shaftH / 2, cz);
      sg.add(col);
    }
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.14, shaftH, 0.14), ledMat);
    strip.position.set(2.98, shaftH / 2, 0);
    sg.add(strip);

    // Cabine panorâmica de vidro móvel
    const cab = new THREE.Group();
    cab.position.set(shaftX, GY, shaftZ);
    this.group.add(cab);
    this.elevCabin = cab;

    const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.28, 5.0), new THREE.MeshStandardMaterial({ color: P.floorDark, metalness: 0.6, roughness: 0.25 }));
    cabFloor.position.y = 0.14;
    cab.add(cabFloor);
    const cabCeil = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.26, 5.0), railMat);
    cabCeil.position.y = 3.9;
    cab.add(cabCeil);
    const cabHalo = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.11, 6, 28), new THREE.MeshBasicMaterial({ color: P.accent2, toneMapped: false }));
    cabHalo.rotation.x = Math.PI / 2;
    cabHalo.position.y = 3.74;
    cab.add(cabHalo);
    const cabGlass = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 3.5, 4.8),
      new THREE.MeshStandardMaterial({ color: 0xcff8ff, transparent: true, opacity: 0.22, metalness: 0.3, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false })
    );
    cabGlass.position.y = 2.05;
    cab.add(cabGlass);
  }

  _buildPenthouseAndPool() {
    const P = this._palette();
    const { x: TX, z: TZ, penthouseY: PY, penthouseH: PH, penthouseR: PR } = TOWER_SPEC;
    const g = new THREE.Group();
    g.position.set(TX, PY, TZ);
    this.group.add(g);

    const floorMat = new THREE.MeshStandardMaterial({ color: this.isNeon ? 0x1a2238 : 0xd8c7b0, roughness: 0.28, metalness: 0.18 });
    const darkMat = new THREE.MeshStandardMaterial({ color: P.floorDark, roughness: 0.32, metalness: 0.5 });
    const metalMat = new THREE.MeshStandardMaterial({ color: P.metalLight, metalness: 0.82, roughness: 0.18 });
    const sofaMat = new THREE.MeshStandardMaterial({ color: this.isNeon ? 0x2c365a : 0xf4f0e8, roughness: 0.78 });
    const rugMat = new THREE.MeshStandardMaterial({ color: this.isNeon ? 0x1e1638 : 0x3b4d63, roughness: 0.92 });
    const glow1 = new THREE.MeshBasicMaterial({ color: P.accent1, toneMapped: false });
    const glow2 = new THREE.MeshBasicMaterial({ color: P.accent2, toneMapped: false });
    const panoGlass = new THREE.MeshStandardMaterial({
      color: 0xbcf2ff, transparent: true, opacity: 0.16, metalness: 0.35, roughness: 0.06, side: THREE.DoubleSide, depthWrite: false,
    });

    // Laje principal da Cobertura Mansão 360°
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(PR + 1.4, PR + 0.5, 2.2, 40), darkMat);
    slab.position.y = -1.1;
    g.add(slab);
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(PR, PR, 0.18, 40), floorMat);
    floor.position.y = -0.05;
    g.add(floor);

    // Anel LED perimetral no piso e no teto
    const pRing = new THREE.Mesh(new THREE.TorusGeometry(PR - 0.6, 0.14, 6, 48), glow2);
    pRing.rotation.x = Math.PI / 2;
    pRing.position.y = 0.08;
    g.add(pRing);

    // Parede panorâmica de vidro 360° (com abertura leste para a piscina suspensa em balanço!)
    const openAngle = 0.42; // abertura centrada em ang = 0 (+X, lado da piscina suspensa)
    const glassWall = new THREE.Mesh(
      new THREE.CylinderGeometry(PR, PR, PH, 40, 1, true, openAngle, Math.PI * 2 - openAngle * 2),
      panoGlass
    );
    glassWall.position.y = PH / 2;
    g.add(glassWall);

    // Pilares finos metálicos 360° (vista livre!)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < openAngle) continue;
      const mullion = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, PH, 8), metalMat);
      mullion.position.set(Math.cos(a) * PR, PH / 2, Math.sin(a) * PR);
      g.add(mullion);
    }

    // Teto da Cobertura
    const ceil = new THREE.Mesh(new THREE.CylinderGeometry(PR + 1.5, PR + 1.5, 1.4, 40), darkMat);
    ceil.position.y = PH + 0.5;
    g.add(ceil);
    const ceilRing = new THREE.Mesh(new THREE.TorusGeometry(14, 0.35, 8, 40), glow1);
    ceilRing.rotation.x = Math.PI / 2;
    ceilRing.position.y = PH - 0.3;
    g.add(ceilRing);

    // ---- Mobília Luxuosa Moderna da Mansão 360° ----
    // Sala de estar panorâmica (centro-sul)
    const rug = new THREE.Mesh(new THREE.BoxGeometry(13, 0.08, 9), rugMat);
    rug.position.set(-2, 0.04, 6);
    g.add(rug);

    // Sofás modernos em L
    const sofa1 = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.05, 2.2), sofaMat);
    sofa1.position.set(-2, 0.55, 9.6);
    const sofa1Back = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.9, 0.45), sofaMat);
    sofa1Back.position.set(-2, 1.25, 10.5);
    const sofa2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.05, 6.2), sofaMat);
    sofa2.position.set(-7.2, 0.55, 6.2);
    g.add(sofa1, sofa1Back, sofa2);

    // Mesa de centro de vidro e ouro
    const tableBase = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.45, 2.0), metalMat);
    tableBase.position.set(-2, 0.25, 5.8);
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 2.4), panoGlass);
    tableTop.position.set(-2, 0.55, 5.8);
    g.add(tableBase, tableTop);

    // Lareira holográfica / escultura luminosa central
    const hearth = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.8, 0.65, 20), darkMat);
    hearth.position.set(-2, 0.32, 0.8);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.1, 8), glow2);
    flame.position.set(-2, 1.65, 0.8);
    g.add(hearth, flame);
    this._penthouseFlame = flame;

    // Telão panorâmico de arte moderna
    const screenFrame = new THREE.Mesh(new THREE.BoxGeometry(9.6, 4.8, 0.3), darkMat);
    screenFrame.position.set(-2, 3.6, -4.5);
    const screenPanel = new THREE.Mesh(new THREE.PlaneGeometry(9.0, 4.2), new THREE.MeshBasicMaterial({ map: makeArtScreenTex(this.isNeon), toneMapped: false }));
    screenPanel.position.set(-2, 3.6, -4.32);
    g.add(screenFrame, screenPanel);

    // Bar / Ilha Gourmet moderna (noroeste)
    const bar = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.15, 2.4), floorMat);
    bar.position.set(-10, 0.58, -11);
    const barLed = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.12, 2.5), glow1);
    barLed.position.set(-10, 0.12, -11);
    g.add(bar, barLed);
    for (let i = 0; i < 4; i++) {
      const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.25, 0.85, 10), metalMat);
      stool.position.set(-13 + i * 2, 0.42, -9.1);
      g.add(stool);
    }

    // Placa indicando Elevador & Escada Panorâmica para o Heliponto
    const stairSign = makeSignTex('ACESSO AO HELIPONTO', 'ELEVADOR LESTE · RAMPA OESTE', this.isNeon);
    const stMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 1.5), new THREE.MeshBasicMaterial({ map: stairSign, toneMapped: false }));
    stMesh.rotation.y = Math.PI / 2;
    stMesh.position.set(-23, 4.0, 0);
    g.add(stMesh);

    // Rampa / Escada panorâmica de vidro no lado Oeste subindo da Cobertura (506m) ao Heliponto (530m)
    const rampLen = 24;
    const rampMesh = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.35, rampLen), metalMat);
    rampMesh.position.set(-22, 12, -8);
    rampMesh.rotation.x = -0.82;
    g.add(rampMesh);

    // ---- PISCINA SUSPENSA EM BALANÇO (projetada 28m para fora da fachada Leste!) ----
    const slabW = 30; // local x: +26 .. +56
    const slabD = 22; // local z: -11 .. +11
    const slabCX = 41;

    // Laje estrutural em balanço com fundo transparente de vidro sob a piscina
    const deckFrameMat = new THREE.MeshStandardMaterial({ color: P.floorDark, metalness: 0.72, roughness: 0.22 });
    const deckRimN = new THREE.Mesh(new THREE.BoxGeometry(slabW, 1.4, 4.5), deckFrameMat);
    deckRimN.position.set(slabCX, -0.7, -8.75);
    const deckRimS = new THREE.Mesh(new THREE.BoxGeometry(slabW, 1.4, 4.5), deckFrameMat);
    deckRimS.position.set(slabCX, -0.7, 8.75);
    const deckRimW = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.4, 13.0), deckFrameMat);
    deckRimW.position.set(28.75, -0.7, 0);
    const deckRimE = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.4, 13.0), deckFrameMat);
    deckRimE.position.set(53.9, -0.7, 0);
    g.add(deckRimN, deckRimS, deckRimW, deckRimE);

    // Fundo de vidro transparente da piscina suspensa (dá para ver a cidade lá embaixo!)
    const poolGlassBottom = new THREE.Mesh(
      new THREE.BoxGeometry(21, 0.35, 13),
      new THREE.MeshStandardMaterial({ color: 0xa6f4ff, transparent: true, opacity: 0.32, metalness: 0.25, roughness: 0.08 })
    );
    poolGlassBottom.position.set(41.5, -1.35, 0);
    g.add(poolGlassBottom);

    // Água luminosa animada da piscina infinita suspensa
    const poolWaterMat = new THREE.MeshStandardMaterial({
      color: P.water,
      emissive: P.water,
      emissiveIntensity: 0.42,
      transparent: true,
      opacity: 0.74,
      roughness: 0.12,
      metalness: 0.25,
    });
    this._poolWater = new THREE.Mesh(new THREE.BoxGeometry(20.6, 1.05, 12.6), poolWaterMat);
    this._poolWater.position.set(41.5, -0.62, 0);
    g.add(this._poolWater);

    // Faixa LED estrutural ao redor da laje suspensa
    const cantLed = new THREE.Mesh(new THREE.BoxGeometry(slabW + 0.3, 0.22, slabD + 0.3), glow1);
    cantLed.position.set(slabCX, -1.42, 0);
    g.add(cantLed);

    // Treliças diagonais futurísticas de aço sustentando o balanço por baixo
    for (const tz of [-9.5, 9.5]) {
      const pts = [new THREE.Vector3(24, -18, tz), new THREE.Vector3(38, -9, tz), new THREE.Vector3(54, -1.4, tz)];
      const strut = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.72, 6, false), metalMat);
      g.add(strut);
    }

    // Guarda-corpos de vidro panorâmico de segurança ao redor de toda a laje suspensa
    const railMat = new THREE.MeshStandardMaterial({ color: 0xd0f8ff, transparent: true, opacity: 0.32, metalness: 0.3, roughness: 0.08, side: THREE.DoubleSide });
    const railN = new THREE.Mesh(new THREE.BoxGeometry(slabW, 1.35, 0.14), railMat);
    railN.position.set(slabCX, 0.68, -10.9);
    const railS = new THREE.Mesh(new THREE.BoxGeometry(slabW, 1.35, 0.14), railMat);
    railS.position.set(slabCX, 0.68, 10.9);
    const railE = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, slabD), railMat);
    railE.position.set(55.9, 0.68, 0);
    g.add(railN, railS, railE);

    // Espreguiçadeiras modernas ao lado da piscina suspensa
    for (let i = 0; i < 4; i++) {
      const lx = 33 + i * 5.2;
      for (const lz of [-8.8, 8.8]) {
        const lounger = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.38, 1.05), sofaMat);
        lounger.position.set(lx, 0.22, lz);
        g.add(lounger);
      }
    }
  }

  _buildHelipadAndHelicopter() {
    const P = this._palette();
    const { x: TX, z: TZ, helipadY: HY, helipadR: HR } = TOWER_SPEC;
    const g = new THREE.Group();
    g.position.set(TX, HY, TZ);
    this.group.add(g);

    const padTex = makeHelipadTex(this.isNeon);
    const padMat = new THREE.MeshStandardMaterial({ map: padTex, roughness: 0.55, metalness: 0.25 });
    const padMesh = new THREE.Mesh(new THREE.CylinderGeometry(HR, HR + 1.5, 1.6, 40), padMat);
    padMesh.position.y = -0.8;
    g.add(padMesh);

    const edgeGlow = new THREE.Mesh(new THREE.TorusGeometry(HR - 0.3, 0.22, 8, 48), new THREE.MeshBasicMaterial({ color: P.accent1, toneMapped: false }));
    edgeGlow.rotation.x = Math.PI / 2;
    edgeGlow.position.y = 0.1;
    g.add(edgeGlow);

    // Luzes de balizamento aeronáutico ao redor do heliponto
    const bMat = new THREE.MeshBasicMaterial({ color: P.accent2, toneMapped: false });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 8), bMat);
      b.position.set(Math.cos(a) * (HR - 0.8), 0.35, Math.sin(a) * (HR - 0.8));
      g.add(b);
      this._beacons.push(b);
    }

    // ---- Helicóptero de Luxo Moderno Pilotável ----
    const hg = new THREE.Group();
    hg.position.set(this.heli.x, this.heli.y, this.heli.z);
    hg.rotation.y = this.heli.h;
    this.group.add(hg);
    this.heliMesh = hg;

    const bodyMat = new THREE.MeshStandardMaterial({ color: P.heliBody, metalness: 0.65, roughness: 0.2 });
    const trimMat = new THREE.MeshStandardMaterial({ color: P.heliTrim, metalness: 0.8, roughness: 0.18, emissive: P.heliTrim, emissiveIntensity: 0.25 });
    const accentMat = new THREE.MeshStandardMaterial({ color: P.heliAccent, metalness: 0.6, roughness: 0.28 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x0d2036, metalness: 0.9, roughness: 0.08, transparent: true, opacity: 0.82 });
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0x1c222b, metalness: 0.7, roughness: 0.3 });

    // Fuselagem aerodinâmica
    const fuse = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.55, 5.4), bodyMat);
    fuse.position.set(0, 1.45, 0.2);
    hg.add(fuse);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(1.18, 14, 12), canopyMat);
    nose.scale.set(0.95, 0.68, 1.45);
    nose.position.set(0, 1.48, 2.75);
    hg.add(nose);

    // Faixa esportiva luminosa
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.26, 4.9), trimMat);
    stripe.position.set(0, 1.25, 0.2);
    hg.add(stripe);

    // Cauda aerodinâmica + Fenestron luminoso
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.58, 5.4), bodyMat);
    tail.position.set(0, 1.72, -4.6);
    hg.add(tail);

    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.9, 1.3), accentMat);
    fin.position.set(0, 2.25, -7.0);
    hg.add(fin);

    const fenestron = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.12, 8, 20), trimMat);
    fenestron.rotation.y = Math.PI / 2;
    fenestron.position.set(0, 2.15, -7.0);
    hg.add(fenestron);

    this.tailRotor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 0.18), bladeMat);
    this.tailRotor.position.set(0.18, 2.15, -7.0);
    hg.add(this.tailRotor);

    // Esquis de pouso duplos
    for (const sx of [-1.05, 1.05]) {
      const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.4, 8), accentMat);
      skid.rotation.x = Math.PI / 2;
      skid.position.set(sx, 0.12, 0.4);
      hg.add(skid);
      for (const sz of [-0.8, 1.5]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.95, 6), accentMat);
        leg.position.set(sx * 0.85, 0.55, sz);
        leg.rotation.z = sx > 0 ? 0.25 : -0.25;
        hg.add(leg);
      }
    }

    // Mastro e rotor principal de 4 pás
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.85, 10), accentMat);
    mast.position.set(0, 2.6, 0.1);
    hg.add(mast);

    this.mainRotor = new THREE.Group();
    this.mainRotor.position.set(0, 3.0, 0.1);
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 10.6), bladeMat);
      b.rotation.y = (i * Math.PI) / 4;
      this.mainRotor.add(b);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.24, 12), trimMat);
    this.mainRotor.add(hub);
    hg.add(this.mainRotor);
  }

  _registerCollidersAndMap() {
    const { x: TX, z: TZ, mallR, crownTopY } = TOWER_SPEC;
    // Paredes externas do térreo (altura mallH = 18m para não bloquear cobertura 506m, piscina nem câmera!)
    const mH = TOWER_SPEC.mallH;
    addBox(TX - mallR - 1, TZ - mallR - 1, TX - mallR + 1.5, TZ + mallR + 1, mH); // Oeste
    addBox(TX + mallR - 1.5, TZ - mallR - 1, TX + mallR + 1, TZ + mallR + 1, mH); // Leste
    addBox(TX - mallR, TZ - mallR - 1, TX + mallR, TZ - mallR + 1.5, mH);         // Norte
    addBox(TX - mallR, TZ + mallR - 1.5, TX - 9.5, TZ + mallR + 1, mH);           // Sul-Oeste
    addBox(TX + 9.5, TZ + mallR - 1.5, TX + mallR, TZ + mallR + 1, mH);           // Sul-Leste
    // Corpo fechado da torre apenas entre os andares acessíveis (preserva 0m, 250m, 506m e 530m livres)
    addBox(TX - 21, TZ - 21, TX + 21, TZ + 21, TOWER_SPEC.skyLoungeY - 3, false, mH + 1);
    addBox(TX - 21, TZ - 21, TX + 21, TZ + 21, TOWER_SPEC.penthouseY - 3, false, TOWER_SPEC.skyLoungeY + TOWER_SPEC.skyLoungeH + 1);
    // Fonte central (colisão baixa e compacta para circulação fluida)
    addBox(TX - 4.2, TZ - 4.2, TX + 4.2, TZ + 4.2, 1.8);

    // Landmark e marcador chamativo no minimapa e mapa completo
    if (!LANDMARKS.some(l => l.id === 'torre524')) {
      LANDMARKS.push({ id: 'torre524', name: this.name, x: TX, z: TZ + 40, r: 36, look: [TX, 260, TZ] });
    }
    HOOKS.map.push((g, X, Z) => {
      const px = X(TX), pz = Z(TZ);
      g.save();
      g.fillStyle = this.isNeon ? '#00f0ff' : '#ffd166';
      g.strokeStyle = this.isNeon ? '#ff2e97' : '#0b2540';
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(px, pz - 10);
      g.lineTo(px + 9, pz);
      g.lineTo(px, pz + 10);
      g.lineTo(px - 9, pz);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = '#091524';
      g.font = 'bold 10px system-ui,sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('T', px, pz + 0.5);
      g.restore();
    });
    try { this.G.ui && this.G.ui.refreshMap && this.G.ui.refreshMap(); } catch { }
  }

  // ---- Audio WebAudio suave (elevador + turbina do helicóptero + splash) ----
  _ensureAudio() {
    if (this._audio.ctx) return this._audio.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { this._audio.ctx = new AC(); } catch { return null; }
    return this._audio.ctx;
  }

  _playChime(freq1 = 523.25, freq2 = 783.99, dur = 0.28) {
    const ctx = this._ensureAudio();
    if (!ctx || ctx.state === 'suspended') { try { ctx && ctx.resume(); } catch { } }
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq1, now);
      o.frequency.exponentialRampToValueAtTime(freq2, now + dur * 0.6);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.06, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now);
      o.stop(now + dur + 0.02);
    } catch { }
  }

  _updateHeliAudio(active, spool) {
    if (!active) {
      if (this._audio.rotorGain && this._audio.ctx) {
        try { this._audio.rotorGain.gain.setTargetAtTime(0.0001, this._audio.ctx.currentTime, 0.08); } catch { }
      }
      return;
    }
    const ctx = this._ensureAudio();
    if (!ctx) return;
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch { } }
    if (!this._audio.rotorOsc) {
      try {
        const osc = ctx.createOscillator();
        const filt = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.value = 34;
        filt.type = 'lowpass';
        filt.frequency.value = 180;
        gain.gain.value = 0.0001;
        osc.connect(filt);
        filt.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        this._audio.rotorOsc = osc;
        this._audio.rotorGain = gain;
      } catch { return; }
    }
    try {
      const now = ctx.currentTime;
      this._audio.rotorOsc.frequency.setTargetAtTime(26 + spool * 32, now, 0.06);
      this._audio.rotorGain.gain.setTargetAtTime(0.035 * spool, now, 0.08);
    } catch { }
  }

  // ---- Teleporte / GPS / Elevador / Helicóptero ----
  setGPS() {
    const ui = this.G.ui;
    if (ui) {
      ui.waypoint = [TOWER_SPEC.x, TOWER_SPEC.z + 44];
      if (this.G.setRoute && (!this.G.missions || !this.G.missions.active)) {
        this.G.setRoute([TOWER_SPEC.x, TOWER_SPEC.z + 44]);
      }
      if (ui.toast) ui.toast('📍 ' + this.name + ' marcada no GPS!', 2400);
    }
  }

  teleportTo(dest) {
    const p = this.G.player;
    if (!p) return;
    if (p.vehicle && this.G.leaveCar) this.G.leaveCar(true);
    if (this.heli.active) this.exitHelicopter(true);
    this.elev.riding = false;
    this.inPool = false;

    if (dest === 'entrance') {
      this.deck = 'ground';
      p.x = TOWER_SPEC.x;
      p.z = TOWER_SPEC.z + 44;
      p.y = surfaceY(p.x, p.z);
      p.h = Math.PI;
    } else if (dest === 'mall') {
      this.deck = 'ground';
      p.x = TOWER_SPEC.x;
      p.z = TOWER_SPEC.z + 18;
      p.y = TOWER_SPEC.groundY;
      p.h = Math.PI;
      this._markDiscovery('visitedMall', '🛍️ Bem-vindo ao Shopping Ondulado da ' + this.name + '!');
    } else if (dest === 'elevator') {
      this.deck = 'ground';
      p.x = TOWER_SPEC.shaftX - 5.5;
      p.z = TOWER_SPEC.shaftZ;
      p.y = TOWER_SPEC.groundY;
      p.h = Math.PI / 2;
      this.elev.y = TOWER_SPEC.groundY;
      this.elevCabin.position.y = TOWER_SPEC.groundY;
    } else if (dest === 'skylounge') {
      this.deck = 'skylounge';
      p.x = TOWER_SPEC.x + 12;
      p.z = TOWER_SPEC.z;
      p.y = TOWER_SPEC.skyLoungeY;
      p.h = -Math.PI / 2;
      this.elev.y = TOWER_SPEC.skyLoungeY;
      this.elevCabin.position.y = TOWER_SPEC.skyLoungeY;
      this._deckVy = 0;
    } else if (dest === 'penthouse') {
      this.deck = 'penthouse';
      p.x = TOWER_SPEC.x + 6;
      p.z = TOWER_SPEC.z + 2;
      p.y = TOWER_SPEC.penthouseY;
      p.h = Math.PI / 2;
      this.elev.y = TOWER_SPEC.penthouseY;
      this.elevCabin.position.y = TOWER_SPEC.penthouseY;
      this._markDiscovery('visitedPenthouse', '🛋️ Cobertura Mansão 360° alcançada (506m)!');
    } else if (dest === 'pool') {
      this.deck = 'penthouse';
      p.x = TOWER_SPEC.poolWater.x0 + 8;
      p.z = TOWER_SPEC.z;
      p.y = TOWER_SPEC.penthouseY - 0.55;
      p.h = Math.PI / 2;
      this.inPool = true;
      this._markDiscovery('swamPool', '🏊 Mergulho na Piscina Suspensa a 506m de altura!');
    } else if (dest === 'helipad') {
      this.deck = 'helipad';
      p.x = TOWER_SPEC.x + 9;
      p.z = TOWER_SPEC.z + 6;
      p.y = TOWER_SPEC.helipadY;
      p.h = -Math.PI * 0.7;
      this.elev.y = TOWER_SPEC.helipadY;
      this.elevCabin.position.y = TOWER_SPEC.helipadY;
    }
    p.vx = 0; p.vy = 0; p.vz = 0; p.grounded = !this.inPool; this._deckVy = 0;
    if (this.G.hero && this.G.hero.g) {
      this.G.hero.g.position.set(p.x, p.y, p.z);
      this.G.hero.g.rotation.y = p.h;
    }
    this.G.camYaw = p.h;
    if (this.G.snapCam) this.G.snapCam();
  }

  startElevator(targetFloor) {
    const mapY = {
      ground: TOWER_SPEC.groundY,
      skylounge: TOWER_SPEC.skyLoungeY,
      penthouse: TOWER_SPEC.penthouseY,
      helipad: TOWER_SPEC.helipadY,
    };
    const ty = mapY[targetFloor];
    if (ty == null) return;
    this.closeElevMenu();
    this.closeMenu();
    const p = this.G.player;
    if (p && p.vehicle && this.G.leaveCar) this.G.leaveCar(true);
    if (this.heli.active) this.exitHelicopter(true);

    const curY = this.deck === 'skylounge' ? TOWER_SPEC.skyLoungeY : this.deck === 'penthouse' ? TOWER_SPEC.penthouseY : this.deck === 'helipad' ? TOWER_SPEC.helipadY : TOWER_SPEC.groundY;
    this.elev.fromY = curY;
    this.elev.targetY = ty;
    this.elev.y = curY;
    this.elev.targetFloor = targetFloor;
    this.elev.progress = 0;
    const dist = Math.abs(ty - curY);
    this.elev.dur = dist < 1 ? 0.4 : clamp(1.2 + (dist / 530) * 3.2, 1.4, 4.4);
    this.elev.riding = true;
    this.inPool = false;

    if (p) {
      p.x = TOWER_SPEC.shaftX;
      p.z = TOWER_SPEC.shaftZ;
      p.y = curY + 0.28;
      p.h = Math.PI / 2;
      p.vx = 0; p.vy = 0; p.vz = 0;
    }
    this._playChime(440, 660, 0.3);
    this._markDiscovery('rodeElev', '🛗 Elevador Panorâmico de Vidro em movimento!');
  }

  enterHelicopter() {
    const p = this.G.player;
    if (!p || this.heli.active) return;
    if (p.vehicle && this.G.leaveCar) this.G.leaveCar(true);
    this.elev.riding = false;
    this.inPool = false;
    this.heli.active = true;
    this.heli.spool = Math.max(this.heli.spool, 0.45);
    this.heli.keys.up = false;
    this.heli.keys.down = false;
    if (this.G.hero && this.G.hero.g) this.G.hero.g.visible = false;
    this._playChime(320, 640, 0.32);
    this._markDiscovery('flewHeli', '🚁 Decolando do Heliponto com o ' + this.heliName + '!');
    if (this.G.ui && this.G.ui.toast) {
      this.G.ui.toast('🚁 ' + this.heliName + ' · WASD voa · Espaço sobe · Shift desce · E pousa/sai', 3200);
    }
  }

  exitHelicopter(silent = false) {
    if (!this.heli.active) return;
    const H = this.heli;
    const dPad = Math.hypot(H.x - TOWER_SPEC.x, H.z - TOWER_SPEC.z);
    const nearPad = dPad < TOWER_SPEC.helipadR - 1.5 && Math.abs(H.y - TOWER_SPEC.helipadY) < 6;
    const gy = nearPad ? TOWER_SPEC.helipadY : surfaceY(H.x, H.z);

    if (!silent && !nearPad && H.y - gy > 6.0) {
      const v535 = this.G && this.G.nov && this.G.nov.get('voo535');
      if (v535 && v535.startParachuteFromHeli) {
        const hx = H.x, hy = H.y, hz = H.z, hh = H.h, hvx = H.vx, hvz = H.vz;
        H.active = false;
        H.vx = 0; H.vy = 0; H.vz = 0; H.pitch = 0; H.roll = 0;
        H.onHelipad = false;
        this._heliReturnTimer = 4.0;
        this._updateHeliAudio(false, 0);
        this.deck = 'ground';
        this._updateHUD();
        v535.startParachuteFromHeli(hx, hy, hz, hh, hvx, hvz);
        return;
      }
      if (this.G.ui && this.G.ui.toast) this.G.ui.toast('⬇️ Desça mais perto do chão ou do heliponto para sair!', 2200);
      return;
    }

    H.active = false;
    H.vx = 0; H.vy = 0; H.vz = 0; H.pitch = 0; H.roll = 0;
    H.y = Math.max(gy, nearPad ? TOWER_SPEC.helipadY : WATER_Y + 0.5);
    H.onHelipad = nearPad;
    this.heliMesh.position.set(H.x, H.y, H.z);
    this.heliMesh.rotation.set(0, H.h, 0);
    this._updateHeliAudio(false, 0);

    const p = this.G.player;
    if (p) {
      let ex = H.x + Math.cos(H.h) * 3.8;
      let ez = H.z - Math.sin(H.h) * 3.8;
      if (nearPad) {
        const dx = ex - TOWER_SPEC.x, dz = ez - TOWER_SPEC.z;
        const r = Math.hypot(dx, dz), lim = TOWER_SPEC.helipadR - 2.2;
        if (r > lim && r > 0.001) { ex = TOWER_SPEC.x + (dx / r) * lim; ez = TOWER_SPEC.z + (dz / r) * lim; }
      }
      p.x = ex;
      p.z = ez;
      p.y = nearPad ? TOWER_SPEC.helipadY : H.y;
      p.vx = 0; p.vy = 0; p.vz = 0; p.grounded = true; this._deckVy = 0;
      this.deck = nearPad ? 'helipad' : 'ground';
      if (this.G.hero && this.G.hero.g) {
        this.G.hero.g.visible = true;
        this.G.hero.g.position.set(p.x, p.y, p.z);
        this.G.hero.g.rotation.set(0, p.h, 0);
      }
    }
  }

  recallHelicopterToPad() {
    if (this.heli.active) this.exitHelicopter(true);
    this.heli.x = TOWER_SPEC.x;
    this.heli.y = TOWER_SPEC.helipadY;
    this.heli.z = TOWER_SPEC.z;
    this.heli.vx = 0; this.heli.vy = 0; this.heli.vz = 0;
    this.heli.pitch = 0; this.heli.roll = 0;
    this.heli.onHelipad = true;
    this.heliMesh.position.set(this.heli.x, this.heli.y, this.heli.z);
    this.heliMesh.rotation.set(0, this.heli.h, 0);
    if (this.G.ui && this.G.ui.toast) this.G.ui.toast('🚁 ' + this.heliName + ' estacionado no Heliponto!', 2200);
  }

  // ---- Loop principal (update, drive, cam, act) ----
  update(dt, t, camera) {
    this._t = t || (this._t + dt);
    const p = this.G.player;
    const cp = (camera && camera.position) || p;
    if (cp && this.group && this.group.children.length > 1) {
      const nearT = this.heli.active || (this.elev && this.elev.riding) || this.deck !== 'ground' || Math.hypot(cp.x - TOWER_SPEC.x, cp.z - TOWER_SPEC.z) < 240;
      for (let i = 1; i < this.group.children.length; i++) this.group.children[i].visible = nearT;
    }

    // Animações sutis da torre (fonte, escultura, lareira, água da piscina, beacons, rotores)
    if (this._mallSculp) this._mallSculp.rotation.y += dt * 0.7;
    if (this._fountainRing) this._fountainRing.position.y = TOWER_SPEC.groundY + 1.35 + Math.sin(this._t * 2.4) * 0.35;
    if (this._penthouseFlame) this._penthouseFlame.scale.y = 0.88 + Math.sin(this._t * 8.0) * 0.16;
    if (this._poolWater) this._poolWater.position.y = -0.62 + Math.sin(this._t * 2.1) * 0.04;

    const blink = 0.55 + 0.45 * Math.sin(this._t * 3.8);
    for (let i = 0; i < this._beacons.length; i++) {
      this._beacons[i].scale.setScalar(0.85 + 0.25 * blink);
    }

    // Rotores do helicóptero
    const targetSpool = this.heli.active ? 1.0 : 0.18;
    this.heli.spool = lerp(this.heli.spool, targetSpool, clamp(dt * 2.2, 0, 1));
    this.heli.rotorAng += dt * (4 + this.heli.spool * 26);
    if (this.mainRotor) this.mainRotor.rotation.y = this.heli.rotorAng;
    if (this.tailRotor) this.tailRotor.rotation.x = this.heli.rotorAng * 1.8;

    // Elevador em movimento suave
    if (this.elev.riding) {
      this.elev.progress = Math.min(1, this.elev.progress + dt / this.elev.dur);
      const u = this.elev.progress;
      const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      this.elev.y = lerp(this.elev.fromY, this.elev.targetY, ease);
      this.elevCabin.position.y = this.elev.y;
      if (p) {
        p.x = TOWER_SPEC.shaftX;
        p.z = TOWER_SPEC.shaftZ;
        p.y = this.elev.y + 0.28;
        p.vx = 0; p.vy = 0; p.vz = 0;
        const lookYaw = this.G.camYaw != null ? this.G.camYaw : Math.PI / 2;
        p.h = lookYaw;
        if (this.G.hero && this.G.hero.g) {
          this.G.hero.g.position.set(p.x, p.y, p.z);
          this.G.hero.g.rotation.y = lookYaw;
        }
      }
      if (this.elev.progress >= 1) {
        this.elev.riding = false;
        this.deck = this.elev.targetFloor;
        this._deckVy = 0;
        this._playChime(587.33, 880, 0.35);
        if (p) {
          const exitX = this.deck === 'helipad' ? TOWER_SPEC.x + 17.5
            : this.deck === 'skylounge' ? TOWER_SPEC.x + 19.5
            : TOWER_SPEC.shaftX - 5.5;
          p.x = exitX;
          p.z = TOWER_SPEC.shaftZ;
          p.y = this.elev.targetY;
          p.h = -Math.PI / 2;
          p.vx = 0; p.vy = 0; p.vz = 0; p.grounded = true;
          this.G.camYaw = p.h;
          if (this.G.hero && this.G.hero.g) {
            this.G.hero.g.position.set(p.x, p.y, p.z);
            this.G.hero.g.rotation.set(0, p.h, 0);
          }
        }
        if (this.deck === 'penthouse') this._markDiscovery('visitedPenthouse', '🛋️ Bem-vindo à Cobertura Mansão 360° (506m)!');
        if (this.deck === 'ground') this._markDiscovery('visitedMall', '🛍️ De volta ao Shopping Ondulado!');
      }
    }

    // Sincronização automática de andar + detecção de proximidade
    this.nearElev = false;
    this.nearHeli = false;
    this.nearStair = false;
    if (this._heliReturnTimer > 0 && !this.heli.active) {
      this._heliReturnTimer -= dt;
      if (this._heliReturnTimer <= 0) {
        this._heliReturnTimer = 0;
        this.heli.x = TOWER_SPEC.x; this.heli.y = TOWER_SPEC.helipadY; this.heli.z = TOWER_SPEC.z;
        this.heli.vx = 0; this.heli.vy = 0; this.heli.vz = 0; this.heli.pitch = 0; this.heli.roll = 0;
        this.heli.onHelipad = true;
        this.heliMesh.position.set(this.heli.x, this.heli.y, this.heli.z);
        this.heliMesh.rotation.set(0, this.heli.h, 0);
      }
    }
    const v535u = this.G && this.G.nov && this.G.nov.get('voo535');
    const vooActiveU = !!(v535u && v535u.active);
    if (p && !p.vehicle && !this.elev.riding && !this.heli.active && !vooActiveU) {
      const distCenter = Math.hypot(p.x - TOWER_SPEC.x, p.z - TOWER_SPEC.z);
      if (this.deck === 'ground' && distCenter < 35) {
        if (Math.abs(p.y - TOWER_SPEC.helipadY) < 6) this.deck = 'helipad';
        else if (Math.abs(p.y - TOWER_SPEC.penthouseY) < 6) this.deck = 'penthouse';
        else if (Math.abs(p.y - TOWER_SPEC.skyLoungeY) < 6) this.deck = 'skylounge';
      } else if (this.deck !== 'ground' && p.y < 100) {
        this.deck = 'ground';
      }
      if (this.deck === 'ground' && distCenter < TOWER_SPEC.mallR - 2 && Math.abs(p.y - TOWER_SPEC.groundY) < 4) {
        this._markDiscovery('visitedMall', '🛍️ Você entrou no Shopping Futurístico Ondulado!');
      }
      const elevDoorX = this.deck === 'helipad' ? TOWER_SPEC.x + 19.0 : TOWER_SPEC.shaftX - 3.5;
      const dElev = Math.hypot(p.x - elevDoorX, p.z - TOWER_SPEC.shaftZ);
      if (dElev < 7.5) this.nearElev = true;

      if (this.deck === 'penthouse' && Math.hypot(p.x - (TOWER_SPEC.x - 22), p.z - TOWER_SPEC.z) < 5.5) {
        this.nearStair = true;
      }
      const dHeli = Math.hypot(p.x - this.heli.x, p.z - this.heli.z);
      if (dHeli < 7.5 && Math.abs(p.y - this.heli.y) < 5.5) {
        this.nearHeli = true;
      }
    }

    this._updateHUD();
  }

  drive(dt, mx, my, input) {
    const p = this.G.player;
    if (!p) return false;
    const v535d = this.G && this.G.nov && this.G.nov.get('voo535');
    if (v535d && v535d.active) return false;

    // 1) Durante a viagem de elevador, permite girar 360° livremente para admirar a cidade (mouse, toque, teclado ou analógico)
    if (this.elev.riding) {
      if (Math.abs(mx) > 0.04) this.G.camYaw = (this.G.camYaw != null ? this.G.camYaw : Math.PI / 2) - mx * dt * 2.2;
      if (Math.abs(my) > 0.04) this.G.camPitch = clamp((this.G.camPitch != null ? this.G.camPitch : 0.08) - my * dt * 1.1, -0.45, 0.65);
      const lookYaw = this.G.camYaw != null ? this.G.camYaw : Math.PI / 2;
      p.h = lookYaw;
      if (this.G.hero && this.G.hero.g) {
        this.G.hero.g.rotation.y = lookYaw;
        this.G.hero.g.rotation.x = 0;
        if (this.G.hero.pose) this.G.hero.pose('idle', 0, dt);
      }
      return true;
    }

    // 2) Pilotando o Helicóptero de Luxo (t534: calibrado 100% + Dual-Stick analógico)
    if (this.heli.active) {
      const H = this.heli;
      const ds = this.G && this.G.dualStick534 && this.G.dualStick534.active ? this.G.dualStick534 : null;
      const hover = !!(ds && ds.hoverBrake);
      const fwd = hover ? 0 : clamp((my || 0) + (ds ? ds.ly : 0), -1, 1);
      const strafe = hover ? 0 : clamp(ds ? ds.lx : 0, -1, 1);
      const yawIn = clamp((mx || 0) + (ds ? ds.rx : 0), -1, 1);
      // Esquerda (yawIn < 0) => H.h aumenta (nariz gira para esquerda na tela); Direita (yawIn > 0) => H.h diminui (nariz gira para direita)
      H.h -= yawIn * dt * 1.9;

      const maxSpd = 52;
      const sinH = Math.sin(H.h), cosH = Math.cos(H.h);
      // Vetor direita da tela relativo ao nariz (sinH, 0, cosH) em Y-up: (-cosH, 0, sinH)
      const targetVx = (sinH * fwd - cosH * strafe * 0.65) * maxSpd;
      const targetVz = (cosH * fwd + sinH * strafe * 0.65) * maxSpd;
      const damp = hover ? 6.5 : 3.2;
      H.vx = lerp(H.vx, targetVx, clamp(dt * damp, 0, 1));
      H.vz = lerp(H.vz, targetVz, clamp(dt * damp, 0, 1));

      const upPressed = H.keys.up || (input && input.jump);
      const dnPressed = H.keys.down;
      const climbIn = hover ? 0 : clamp((upPressed ? 1 : 0) - (dnPressed ? 1 : 0) + (ds ? ds.ry : 0), -1, 1);
      const targetVy = climbIn >= 0 ? climbIn * 24 : climbIn * 22;
      H.vy = lerp(H.vy, targetVy, clamp(dt * (hover ? 6.5 : 3.8), 0, 1));

      H.x = clamp(H.x + H.vx * dt, -1060, 1460);
      H.z = clamp(H.z + H.vz * dt, -1060, 1120);
      H.y += H.vy * dt;

      // Chão / Heliponto
      const dPad = Math.hypot(H.x - TOWER_SPEC.x, H.z - TOWER_SPEC.z);
      let floorY = Math.max(surfaceY(H.x, H.z), WATER_Y + 0.8);
      if (dPad < TOWER_SPEC.helipadR - 1.0 && H.y >= TOWER_SPEC.helipadY - 3.5) {
        floorY = TOWER_SPEC.helipadY;
      }
      if (H.y < floorY) {
        H.y = floorY;
        H.vy = 0;
        H.vx *= 0.85;
        H.vz *= 0.85;
      }
      if (H.y > 760) { H.y = 760; H.vy = 0; }

      H.pitch = lerp(H.pitch, fwd * 0.22, clamp(dt * 4, 0, 1));
      // Inclinação lateral (roll) coerente com a direção da curva/strafe (+rotation.z inclina para a direita da tela)
      H.roll = lerp(H.roll, clamp(yawIn * 0.24 + strafe * 0.24, -0.34, 0.34), clamp(dt * 4.5, 0, 1));

      this.heliMesh.position.set(H.x, H.y, H.z);
      this.heliMesh.rotation.order = 'YXZ';
      this.heliMesh.rotation.set(H.pitch, H.h, H.roll);

      p.x = H.x; p.y = H.y + 1.2; p.z = H.z; p.h = H.h;
      this._updateHeliAudio(true, clamp(0.45 + Math.hypot(H.vx, H.vy, H.vz) / 60, 0.45, 1));
      return true;
    }

    // 3) Caminhando no Sky Lounge VIP (250m), Cobertura Mansão 360° (506m), Piscina Suspensa ou Heliponto (530m)
    if (this.deck === 'skylounge' || this.deck === 'penthouse' || this.deck === 'helipad') {
      const camYaw = this.G.camYaw != null ? this.G.camYaw : p.h;
      const run = !!(this.G.sprintOn || this._keys.shift || (input && input.run));
      const baseSpd = this.inPool ? 4.2 : (run ? 8.8 : 5.4);
      // Direção idêntica ao main.js (W/S frente/trás, A/D esquerda/direita relativas à câmera)
      const fx = Math.sin(camYaw), fz = Math.cos(camYaw), rx = -fz, rz = fx;
      let mdx = fx * my + rx * mx, mdz = fz * my + rz * mx;
      const mdl = Math.hypot(mdx, mdz);
      const mag = Math.min(1, mdl);
      let tvx = 0, tvz = 0;
      if (mdl > 0.05) {
        mdx /= mdl; mdz /= mdl;
        tvx = mdx * baseSpd * mag;
        tvz = mdz * baseSpd * mag;
      }
      const accel = mdl > 0.05 ? 22 : 28;
      const ax = tvx - (p.vx || 0), az = tvz - (p.vz || 0), al = Math.hypot(ax, az), md = accel * dt;
      if (al > md && al > 1e-4) { p.vx = (p.vx || 0) + (ax / al) * md; p.vz = (p.vz || 0) + (az / al) * md; }
      else { p.vx = tvx; p.vz = tvz; }

      const speed = Math.hypot(p.vx, p.vz);
      if (speed > 0.2) {
        const targetH = Math.atan2(p.vx, p.vz);
        let dh = targetH - p.h;
        while (dh > Math.PI) dh -= Math.PI * 2;
        while (dh < -Math.PI) dh += Math.PI * 2;
        p.h += dh * Math.min(1, dt * 12);
      }

      let nx = p.x + p.vx * dt;
      let nz = p.z + p.vz * dt;
      let deckY = TOWER_SPEC.penthouseY;

      if (this.deck === 'penthouse') {
        const dx = nx - TOWER_SPEC.x;
        const dz = nz - TOWER_SPEC.z;
        const r = Math.hypot(dx, dz);
        const S = TOWER_SPEC.poolSlab;
        const maxR = TOWER_SPEC.penthouseR - 1.0;
        const inPortal = dx > 0 && Math.abs(dz) < 9.8 && nx <= S.x1 - 0.8;
        const inSlab = nx >= S.x0 - 2.0 && nx <= S.x1 - 0.8 && nz >= S.z0 + 0.8 && nz <= S.z1 - 0.8;

        if (!inSlab && !inPortal && r > maxR) {
          const k = maxR / r;
          nx = TOWER_SPEC.x + dx * k;
          nz = TOWER_SPEC.z + dz * k;
        }
        if (nx > TOWER_SPEC.x + 26.5) {
          nx = clamp(nx, TOWER_SPEC.x + 26.5, S.x1 - 0.8);
          nz = clamp(nz, S.z0 + 0.8, S.z1 - 0.8);
        }

        const W = TOWER_SPEC.poolWater;
        const nowPool = nx >= W.x0 && nx <= W.x1 && nz >= W.z0 && nz <= W.z1;
        if (nowPool && !this.inPool) {
          this._playChime(280, 420, 0.22);
          this._markDiscovery('swamPool', '🏊 Nadando na Piscina Suspensa em Balanço (506m)!');
        }
        this.inPool = nowPool;
        deckY = nowPool ? TOWER_SPEC.penthouseY - 0.55 : TOWER_SPEC.penthouseY;
      } else if (this.deck === 'skylounge') {
        const dx = nx - TOWER_SPEC.x;
        const dz = nz - TOWER_SPEC.z;
        const r = Math.hypot(dx, dz);
        const maxR = TOWER_SPEC.skyLoungeR - 1.1;
        const onBridge = nx >= TOWER_SPEC.x + 21 && nx <= TOWER_SPEC.shaftX - 2.3 && Math.abs(dz) <= 2.9;
        if (!onBridge && r > maxR) {
          const k = maxR / r;
          nx = TOWER_SPEC.x + dx * k;
          nz = TOWER_SPEC.z + dz * k;
        }
        this.inPool = false;
        deckY = TOWER_SPEC.skyLoungeY;
      } else {
        // Heliponto (círculo seguro raio 20.8m + passarela panorâmica de vidro até o elevador)
        const dx = nx - TOWER_SPEC.x;
        const dz = nz - TOWER_SPEC.z;
        const r = Math.hypot(dx, dz);
        const maxR = TOWER_SPEC.helipadR - 1.2;
        const onBridge = nx >= TOWER_SPEC.x + 17.5 && nx <= TOWER_SPEC.shaftX - 2.3 && Math.abs(dz) <= 2.8;
        if (!onBridge && r > maxR) {
          const k = maxR / r;
          nx = TOWER_SPEC.x + dx * k;
          nz = TOWER_SPEC.z + dz * k;
        }
        this.inPool = false;
        deckY = TOWER_SPEC.helipadY;
      }

      // Pulo natural com gravidade + piso 100% sólido (zero queda)
      const wantJump = !this.inPool && (this._keys.jump || (input && input.jump));
      if (wantJump && p.y <= deckY + 0.08) {
        this._deckVy = 6.4;
        this._keys.jump = false;
        if (input) input.jump = false;
      }
      if (this.inPool) {
        this._deckVy = 0;
        p.y = lerp(p.y, deckY, clamp(dt * 12, 0, 1));
        p.grounded = false;
      } else if (this._deckVy > 0 || p.y > deckY + 0.03) {
        this._deckVy -= 16 * dt;
        p.y += this._deckVy * dt;
        if (p.y <= deckY) { p.y = deckY; this._deckVy = 0; p.grounded = true; }
        else p.grounded = false;
      } else {
        p.y = deckY;
        this._deckVy = 0;
        p.grounded = true;
      }

      p.x = nx;
      p.z = nz;
      p.vy = this._deckVy;

      const hero = this.G.hero;
      if (hero && hero.g) {
        hero.g.visible = true;
        hero.g.position.set(p.x, p.y, p.z);
        hero.g.rotation.y = p.h;
        hero.g.rotation.x = lerp(hero.g.rotation.x || 0, this.inPool ? 0.85 : (run && speed > 5.8 ? 0.1 : 0), Math.min(1, dt * 8));
        hero.ph = (hero.ph || 0) + dt * (this.inPool ? 6 : (speed > 6.2 ? 13 : 8.5)) * (speed > 0.1 ? 1 : 0);
        if (hero.pose) {
          const poseName = !p.grounded && !this.inPool ? 'jump' : (speed > 0.25 ? 'walk' : 'idle');
          const poseAmt = speed > 6.2 ? 0.95 : 0.65 * Math.min(1, speed / 4.8);
          hero.pose(poseName, poseAmt, dt);
        }
      }
      return true;
    }

    return false;
  }

  cam(camera, dt) {
    // 1) Câmera panorâmica 360° no elevador de vidro (gira livremente com mouse, toque, A/D ou analógico)
    if (this.elev.riding) {
      const yaw = this.G.camYaw != null ? this.G.camYaw : Math.PI / 2;
      const pit = clamp(this.G.camPitch != null ? this.G.camPitch : 0.08, -0.45, 0.65);
      const cx = TOWER_SPEC.shaftX, cy = this.elev.y + 1.85, cz = TOWER_SPEC.shaftZ;
      const camR = 2.05;
      const targetPos = new THREE.Vector3(
        cx - Math.sin(yaw) * Math.cos(pit) * camR,
        cy + 0.35 + Math.sin(pit) * 1.15,
        cz - Math.cos(yaw) * Math.cos(pit) * camR
      );
      const lookAt = new THREE.Vector3(
        cx + Math.sin(yaw) * Math.cos(pit) * 60,
        cy - Math.sin(pit) * 32,
        cz + Math.cos(yaw) * Math.cos(pit) * 60
      );
      camera.position.lerp(targetPos, clamp(dt * 10, 0.25, 1));
      camera.lookAt(lookAt);
      return true;
    }
    // 2) Câmera suave seguindo o Helicóptero de Luxo
    if (this.heli.active) {
      const H = this.heli;
      const dist = 16.5;
      const desired = new THREE.Vector3(
        H.x - Math.sin(H.h) * dist,
        H.y + 5.8,
        H.z - Math.cos(H.h) * dist
      );
      camera.position.lerp(desired, clamp(dt * 5.5, 0.12, 1));
      camera.lookAt(H.x + Math.sin(H.h) * 6, H.y + 1.8, H.z + Math.cos(H.h) * 6);
      return true;
    }
    return false;
  }

  act() {
    if (this.heli.active) {
      this.exitHelicopter();
      return true;
    }
    if (this.elev.riding) return true;
    if (this.nearHeli) {
      this.enterHelicopter();
      return true;
    }
    if (this.nearElev) {
      this.openElevMenu();
      return true;
    }
    if (this.nearStair) {
      this.teleportTo('helipad');
      return true;
    }
    return false;
  }

  // ---- Interface 100% DOM API (zero innerHTML) ----
  _injectStyles() {
    if (document.getElementById('torre524Css')) return;
    const st = document.createElement('style');
    st.id = 'torre524Css';
    st.textContent = [
      '.t524Hud{position:fixed;top:138px;left:50%;transform:translateX(-50%);z-index:27;background:rgba(10,18,32,0.88);color:#f3f8ff;border:1px solid rgba(255,209,102,0.52);border-radius:12px;padding:6px 12px;font:600 13px/1.35 system-ui,sans-serif;display:flex;align-items:center;gap:9px;flex-wrap:wrap;max-width:92vw;box-shadow:0 6px 22px rgba(0,0,0,0.38);backdrop-filter:blur(6px)}',
      '.t524Hud[hidden]{display:none!important}',
      '.t524Badge{background:rgba(40,232,255,0.2);color:#8ff4ff;padding:2px 8px;border-radius:99px;font-weight:800}',
      '.t524Btn{background:rgba(255,255,255,0.14);color:#fff;border:1px solid rgba(255,255,255,0.26);border-radius:8px;padding:5px 10px;font:700 12px system-ui,sans-serif;cursor:pointer}',
      '.t524Btn:hover{background:rgba(40,232,255,0.28)}',
      '.t524Btn.pri{background:linear-gradient(135deg,#00b4d8,#0077b6);border-color:#8ff4ff}',
      '.t524Btn.gold{background:linear-gradient(135deg,#f59e0b,#d97706);border-color:#fde68a;color:#0b1320}',
      '.t524Prompt{position:fixed;bottom:92px;left:50%;transform:translateX(-50%);z-index:27;background:rgba(10,18,32,0.9);color:#fff;border:1px solid rgba(255,209,102,0.72);border-radius:99px;padding:7px 15px;font:700 13px system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,0.38)}',
      '.t524Prompt[hidden]{display:none!important}',
      '.t524Modal{position:fixed;inset:0;z-index:49;background:rgba(6,11,22,0.68);display:flex;align-items:center;justify-content:center;padding:12px;backdrop-filter:blur(5px)}',
      '.t524Modal[hidden]{display:none!important}',
      '.t524Card{width:min(490px,94vw);max-height:84vh;overflow:auto;background:#0e1726;color:#f1f6ff;border:1px solid rgba(40,232,255,0.45);border-radius:16px;padding:14px;box-shadow:0 16px 40px rgba(0,0,0,0.5);font-family:system-ui,sans-serif}',
      '.t524Head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}',
      '.t524Title{font-size:17px;font-weight:800}',
      '.t524Row{display:flex;align-items:center;justify-content:space-between;gap:8px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:11px;padding:9px 10px;margin-bottom:8px}',
      '.t524Sub{font-size:12px;opacity:0.82;margin-top:2px}',
      'body.t524-helifly .ds534Btn{background:rgba(10,18,36,0.28)!important;border:1px solid rgba(255,255,255,0.35)!important;color:#fff!important;text-shadow:0 1px 3px #000,0 0 4px #000;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);box-shadow:none}',
      'body.t524-helifly .ds534Btn.exit{border-color:rgba(255,209,102,0.6)!important;color:#ffe89e!important}',
      'body.t524-helifly .ds534Pad{background:radial-gradient(circle at 50% 42%,rgba(22,36,60,0.26),rgba(8,14,26,0.30))!important;border-color:rgba(255,255,255,0.38)!important}',
      'body.t524-helifly .ds534Lbl{background:rgba(8,14,26,0.28)!important;text-shadow:0 1px 3px #000}',
      'body.t524-helifly #t524HeliHud{background:rgba(10,18,36,0.28)!important;border-color:rgba(255,255,255,0.35)!important;text-shadow:0 1px 3px #000;backdrop-filter:blur(4px)}',
      'body.t524-helifly #t524HeliHud .t524Badge{background:rgba(40,232,255,0.18)}',
      'body.t524-helifly #t88TpBtn{display:none!important}',
      '@media(max-height:440px){.t524Hud{top:44px;padding:4px 9px;font-size:11px;gap:6px}.t524Prompt{bottom:64px;font-size:11px;padding:5px 11px}}',
    ].join('');
    document.head.appendChild(st);
  }

  _buildUI() {
    // HUD de status (Elevador / Cobertura / Piscina Suspensa / Helicóptero)
    this.statusHud = makeEl('div', 't524Hud');
    this.statusHud.id = 't524StatusHud';
    this.statusHud.hidden = true;
    this.statusBadge = makeEl('span', 't524Badge', '');
    this.statusInfo = makeEl('span', '', '');
    this.statusHud.append(this.statusBadge, this.statusInfo);
    document.body.appendChild(this.statusHud);

    // HUD de pilotagem do Helicóptero de Luxo
    this.heliHud = makeEl('div', 't524Hud');
    this.heliHud.id = 't524HeliHud';
    this.heliHud.hidden = true;
    this.heliNameEl = makeEl('span', 't524Badge', '🚁 ' + this.heliName);
    this.heliStatEl = makeEl('span', '', '0 km/h · 530m');
    const bUp = makeEl('button', 't524Btn pri', '▲ Subir');
    bUp.onpointerdown = () => { this.heli.keys.up = true; };
    bUp.onpointerup = bUp.onpointerleave = () => { this.heli.keys.up = false; };
    const bDn = makeEl('button', 't524Btn', '▼ Descer');
    bDn.onpointerdown = () => { this.heli.keys.down = true; };
    bDn.onpointerup = bDn.onpointerleave = () => { this.heli.keys.down = false; };
    const bExit = makeEl('button', 't524Btn gold', '↩ Sair');
    bExit.onclick = () => this.exitHelicopter();
    this.heliHud.append(this.heliNameEl, this.heliStatEl, bUp, bDn, bExit);
    document.body.appendChild(this.heliHud);

    // Prompt de ação contextual
    this.promptEl = makeEl('button', 't524Prompt');
    this.promptEl.id = 't524Prompt';
    this.promptEl.hidden = true;
    this.promptEl.onclick = () => this.act();
    document.body.appendChild(this.promptEl);

    // Modal do Celular (Torre 2088)
    this.modalEl = makeEl('div', 't524Modal');
    this.modalEl.id = 't524Modal';
    this.modalEl.hidden = true;
    this.cardEl = makeEl('div', 't524Card');
    this.modalEl.appendChild(this.cardEl);
    this.modalEl.onclick = (e) => { if (e.target === this.modalEl) this.closeMenu(); };
    document.body.appendChild(this.modalEl);

    // Modal Seletor de Andares do Elevador Panorâmico
    this.elevModalEl = makeEl('div', 't524Modal');
    this.elevModalEl.id = 't524ElevModal';
    this.elevModalEl.hidden = true;
    this.elevCardEl = makeEl('div', 't524Card');
    this.elevModalEl.appendChild(this.elevCardEl);
    this.elevModalEl.onclick = (e) => { if (e.target === this.elevModalEl) this.closeElevMenu(); };
    document.body.appendChild(this.elevModalEl);
  }

  _updateHUD() {
    document.body.classList.toggle('t524-helifly', !!this.heli.active);
    if (this.heli.active) {
      this.heliHud.hidden = false;
      this.statusHud.hidden = true;
      this.promptEl.hidden = true;
      const kmh = Math.round(Math.hypot(this.heli.vx, this.heli.vz) * 3.6);
      const alt = Math.max(0, Math.round(this.heli.y));
      this.heliStatEl.textContent = kmh + ' km/h · ' + alt + 'm';
      return;
    }
    this.heliHud.hidden = true;

    if (this.elev.riding) {
      this.statusHud.hidden = false;
      this.promptEl.hidden = true;
      const dir = this.elev.targetY >= this.elev.fromY ? '⬆️ Subindo' : '⬇️ Descendo';
      this.statusBadge.textContent = '🛗 Elevador Panorâmico';
      this.statusInfo.textContent = dir + ' · ' + Math.round(this.elev.y) + 'm · Vista 360°';
      return;
    }

    if (this.deck === 'skylounge') {
      this.statusHud.hidden = false;
      this.statusBadge.textContent = '🥂 Sky Lounge VIP 360°';
      this.statusInfo.textContent = this.name + ' · 250m';
    } else if (this.deck === 'penthouse') {
      this.statusHud.hidden = false;
      this.statusBadge.textContent = this.inPool ? '🏊 Piscina Suspensa' : '🛋️ Cobertura Mansão 360°';
      this.statusInfo.textContent = this.inPool ? 'Balanço transparente · 506m de altura' : this.name + ' · 506m';
    } else if (this.deck === 'helipad') {
      this.statusHud.hidden = false;
      this.statusBadge.textContent = '🚁 Heliponto do Topo';
      this.statusInfo.textContent = this.name + ' · 530m';
    } else {
      this.statusHud.hidden = true;
    }

    if (this.menuOpen || this.elevMenuOpen) {
      this.promptEl.hidden = true;
      return;
    }
    if (this.nearHeli) {
      this.promptEl.textContent = '🚁 Pilotar ' + this.heliName + ' [E]';
      this.promptEl.hidden = false;
    } else if (this.nearElev) {
      this.promptEl.textContent = '🛗 Elevador Panorâmico de Vidro [E]';
      this.promptEl.hidden = false;
    } else if (this.nearStair) {
      this.promptEl.textContent = '🪜 Subir ao Heliponto (530m) [E]';
      this.promptEl.hidden = false;
    } else {
      this.promptEl.hidden = true;
    }
  }

  openElevMenu() {
    this.elevMenuOpen = true;
    const card = this.elevCardEl;
    while (card.firstChild) card.removeChild(card.firstChild);

    const head = makeEl('div', 't524Head');
    head.appendChild(makeEl('div', 't524Title', '🛗 Elevador Panorâmico de Vidro'));
    const close = makeEl('button', 't524Btn', '✕');
    close.onclick = () => this.closeElevMenu();
    head.appendChild(close);
    card.appendChild(head);

    const floors = [
      { id: 'ground', icon: '🛍️', name: 'Térreo — Grand Lobby & Shopping de Luxo', sub: '0m · Recepção em mármore, lounge Miami, vitrines e fonte zen' },
      { id: 'skylounge', icon: '🥂', name: 'Andar VIP — Sky Lounge Panorâmico 360°', sub: '250m · Bar iluminado, piano lounge e vista aérea da cidade' },
      { id: 'penthouse', icon: '🛋️', name: 'Cobertura Mansão 360° & Piscina Suspensa', sub: '506m · Arquitetura de luxo, mobília Miami e piscina em balanço' },
      { id: 'helipad', icon: '🚁', name: 'Topo — Heliponto & Helicóptero de Luxo', sub: '530m · Decole sobre toda a cidade com o ' + this.heliName },
    ];
    for (const f of floors) {
      const row = makeEl('div', 't524Row');
      const left = makeEl('div');
      left.appendChild(makeEl('div', '', f.icon + ' ' + f.name));
      left.appendChild(makeEl('div', 't524Sub', f.sub));
      const btn = makeEl('button', 't524Btn pri', this.deck === f.id ? 'Andar Atual' : 'Ir');
      btn.onclick = () => this.startElevator(f.id);
      row.append(left, btn);
      card.appendChild(row);
    }
    this.elevModalEl.hidden = false;
  }

  closeElevMenu() {
    this.elevMenuOpen = false;
    this.elevModalEl.hidden = true;
  }

  openMenu() {
    this.menuOpen = true;
    const card = this.cardEl;
    while (card.firstChild) card.removeChild(card.firstChild);

    const head = makeEl('div', 't524Head');
    head.appendChild(makeEl('div', 't524Title', '🏙️ ' + this.name + ' (' + this.height + 'm)'));
    const close = makeEl('button', 't524Btn', '✕');
    close.onclick = () => this.closeMenu();
    head.appendChild(close);
    card.appendChild(head);

    const doneCount = [this.state.visitedMall, this.state.rodeElev, this.state.visitedPenthouse, this.state.swamPool, this.state.flewHeli].filter(Boolean).length;
    const prog = makeEl('div', 't524Sub', 'Mega Torre Futurística Ondulada (~' + this.heightRatio + '× mais alta) · Exploração: ' + doneCount + '/5');
    prog.style.marginBottom = '10px';
    card.appendChild(prog);

    const actions = [
      { label: '📍 Marcar no GPS', sub: 'Traça rota até a esplanada norte do Centro', fn: () => { this.setGPS(); this.closeMenu(); }, cls: 't524Btn' },
      { label: '🛍️ Ir ao Shopping Térreo', sub: 'Entrar a pé no shopping futurístico ondulado', fn: () => { this.teleportTo('mall'); this.closeMenu(); }, cls: 't524Btn pri' },
      { label: '🛗 Elevador Panorâmico', sub: 'Ir ao hall de vidro e escolher o andar', fn: () => { this.teleportTo('elevator'); this.closeMenu(); this.openElevMenu(); }, cls: 't524Btn pri' },
      { label: '🥂 Sky Lounge VIP (250m)', sub: 'Andar intermediário panorâmico com bar e piano lounge', fn: () => { this.teleportTo('skylounge'); this.closeMenu(); }, cls: 't524Btn pri' },
      { label: '🛋️ Cobertura Mansão 360°', sub: 'Vista panorâmica luxuosa a 506m de altura', fn: () => { this.teleportTo('penthouse'); this.closeMenu(); }, cls: 't524Btn pri' },
      { label: '🏊 Piscina Suspensa em Balanço', sub: 'Nadar na laje transparente a 506m sobre a cidade', fn: () => { this.teleportTo('pool'); this.closeMenu(); }, cls: 't524Btn pri' },
      { label: '🚁 Topo — Heliponto & Helicóptero', sub: 'Decolar com o ' + this.heliName + ' a 530m', fn: () => { this.teleportTo('helipad'); this.closeMenu(); }, cls: 't524Btn gold' },
      { label: '🔄 Chamar Helicóptero ao Topo', sub: 'Estaciona o helicóptero de volta no heliponto', fn: () => { this.recallHelicopterToPad(); this.closeMenu(); }, cls: 't524Btn' },
    ];
    for (const a of actions) {
      const row = makeEl('div', 't524Row');
      const left = makeEl('div');
      left.appendChild(makeEl('div', '', a.label));
      left.appendChild(makeEl('div', 't524Sub', a.sub));
      const btn = makeEl('button', a.cls, 'Abrir');
      btn.onclick = a.fn;
      row.append(left, btn);
      card.appendChild(row);
    }
    this.modalEl.hidden = false;
  }

  closeMenu() {
    this.menuOpen = false;
    this.modalEl.hidden = true;
  }

  _hookPhone() {
    const ui = this.G.ui;
    if (!ui || !ui.phoneHome) return;
    const origHome = ui.phoneHome.bind(ui);
    ui.phoneHome = () => {
      origHome();
      const apps = document.querySelector('#phBody .apps');
      if (!apps || apps.querySelector('[data-app="torre524"]')) return;
      const btn = makeEl('button', 'app');
      btn.dataset.app = 'torre524';
      const ic = makeEl('span', 'ic', '🏙️');
      btn.appendChild(ic);
      btn.appendChild(document.createTextNode(this.isNeon ? 'Torre Nexus 2088' : 'Torre Solara 2088'));
      btn.onclick = () => {
        if (ui.closePhone) ui.closePhone();
        this.openMenu();
      };
      apps.insertBefore(btn, apps.firstChild);
    };
  }

  _hookKeys() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (this.elevMenuOpen) { this.closeElevMenu(); return; }
        if (this.menuOpen) { this.closeMenu(); return; }
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this._keys.shift = true;
      if (e.code === 'Space' && !this.heli.active) this._keys.jump = true;
      if (!this.heli.active) return;
      if (e.code === 'Space') this.heli.keys.up = true;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyC') this.heli.keys.down = true;
      if (e.code === 'KeyE') this.exitHelicopter();
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this._keys.shift = false;
      if (e.code === 'Space') this._keys.jump = false;
      if (!this.heli.active) return;
      if (e.code === 'Space') this.heli.keys.up = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyC') this.heli.keys.down = false;
    });
  }
}
