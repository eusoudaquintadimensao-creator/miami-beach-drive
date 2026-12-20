// t533 (ACDM-42 — t531u parte 1): Expansão 3D de Luxo estilo Miami / Cyberpunk na Mega Torre (Torre Solara/Nexus 2088)
// Arquitetura 3D realista, mobília e decoração de luxo do térreo ao topo (Grand Lobby, Sky Lounge VIP 250m, Cobertura 506m, Deck Piscina, Passarela & Heliponto 530m)
// e Helicóptero Executivo de Luxo realista no topo. 100% DOM API (zero innerHTML/eval/Function), lazy-load via t483.js.
import * as THREE from 'three';
import { TOWER_SPEC } from './torre524.js';
import { canvasTex } from './util.js';

function makeMarbleTex(isDark, isNeon) {
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = isNeon ? (isDark ? '#0a1020' : '#18243a') : (isDark ? '#1a1c22' : '#f4efe6');
    c.fillRect(0, 0, w, h);
    // Veios sutis de mármore
    for (let i = 0; i < 18; i++) {
      c.beginPath();
      let x = (i * 37) % w, y = 0;
      c.moveTo(x, y);
      for (let s = 0; s < 8; s++) {
        x += Math.sin(i * 1.7 + s * 0.9) * 22;
        y += h / 8;
        c.lineTo(x, y);
      }
      c.strokeStyle = isNeon
        ? (isDark ? 'rgba(0,240,255,0.16)' : 'rgba(255,46,151,0.14)')
        : (isDark ? 'rgba(218,176,94,0.22)' : 'rgba(186,162,126,0.24)');
      c.lineWidth = (i % 3 === 0) ? 2.2 : 1.1;
      c.stroke();
    }
    // Grid sutil de placas de mármore polido
    c.strokeStyle = isNeon ? 'rgba(0,240,255,0.12)' : 'rgba(180,150,100,0.14)';
    c.lineWidth = 1;
    for (let p = 0; p < w; p += 64) {
      c.beginPath(); c.moveTo(p, 0); c.lineTo(p, h); c.stroke();
      c.beginPath(); c.moveTo(0, p); c.lineTo(w, p); c.stroke();
    }
  });
}

function makeWoodSlatTex(isNeon) {
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = isNeon ? '#0c1324' : '#3a2417';
    c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      c.fillStyle = isNeon ? '#16233d' : (x % 32 === 0 ? '#8c5e3c' : '#7a5031');
      c.fillRect(x + 2, 0, 11, h);
      c.fillStyle = isNeon ? 'rgba(0,240,255,0.22)' : 'rgba(255,220,170,0.12)';
      c.fillRect(x + 2, 0, 2, h);
    }
  });
}

function makeMiamiArtTex(isNeon) {
  return canvasTex(256, 256, (c, w, h) => {
    const grd = c.createLinearGradient(0, 0, w, h);
    if (isNeon) {
      grd.addColorStop(0, '#091128'); grd.addColorStop(0.5, '#1d1145'); grd.addColorStop(1, '#082538');
    } else {
      grd.addColorStop(0, '#f7e9d4'); grd.addColorStop(0.5, '#3ec6c0'); grd.addColorStop(1, '#e89b6c');
    }
    c.fillStyle = grd;
    c.fillRect(0, 0, w, h);
    // Arcos Art Déco / Miami modernos
    c.strokeStyle = isNeon ? '#00f0ff' : '#d8aa4a';
    c.lineWidth = 6;
    c.beginPath(); c.arc(w * 0.5, h * 0.62, 74, Math.PI, 0); c.stroke();
    c.fillStyle = isNeon ? 'rgba(255,46,151,0.55)' : 'rgba(255,210,120,0.65)';
    c.beginPath(); c.arc(w * 0.5, h * 0.42, 34, 0, Math.PI * 2); c.fill();
    c.strokeStyle = isNeon ? '#ff2e97' : '#ffffff';
    c.lineWidth = 3;
    for (let y = 165; y < 230; y += 14) {
      c.beginPath(); c.moveTo(36, y); c.lineTo(w - 36, y); c.stroke();
    }
  });
}

export class Torre533 {
  constructor(G) {
    this.G = G;
    this.isNeon = !!(G.SAVE_KEY && /neon|cyber|nd/i.test(G.SAVE_KEY)) || /Neon/i.test(document.title || '');
    this.built = false;
    this._t = 0;
    this._chandeliers = [];
    this._strobeLight = null;
    this._windsock = null;
    this.group = new THREE.Group();
    this.group.name = 'Torre533Luxo';
    this.stats = {
      floorsDecorated: 0,
      furnitureCount: 0,
      chandeliers: 0,
      palms: 0,
      artworks: 0,
      skyLoungeBuilt: false,
      skybridgeBuilt: false,
      heliUpgraded: false,
    };
    this._tryAttach();
  }

  _tryAttach() {
    if (this.built) return;
    const nov = this.G.nov;
    const torre = nov && nov.get ? nov.get('torre524') : null;
    if (!torre || !torre.group) return;
    this.torre = torre;
    this.built = true;
    this._initMaterials();
    torre.group.add(this.group);
    this._buildGroundLuxuryLobby();
    this._buildSkyLounge250();
    this._buildPenthouseLuxuryMiami();
    this._buildHelipadSkybridgeAndVip();
    this._upgradeLuxuryHelicopter();
    this.stats.floorsDecorated = 4;
  }

  _initMaterials() {
    const N = this.isNeon;
    const marbleL = makeMarbleTex(false, N);
    const marbleD = makeMarbleTex(true, N);
    const woodTex = makeWoodSlatTex(N);
    const artTex = makeMiamiArtTex(N);

    this.M = {
      marbleLight: new THREE.MeshStandardMaterial({ map: marbleL, roughness: 0.16, metalness: 0.14 }),
      marbleDark: new THREE.MeshStandardMaterial({ map: marbleD, roughness: 0.18, metalness: 0.22 }),
      woodSlat: new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.42, metalness: N ? 0.45 : 0.1 }),
      gold: new THREE.MeshStandardMaterial({
        color: N ? 0x00e5ff : 0xe3b95c, metalness: 0.88, roughness: 0.18,
        emissive: N ? 0x005577 : 0x3a2608, emissiveIntensity: N ? 0.35 : 0.12,
      }),
      accent: new THREE.MeshStandardMaterial({
        color: N ? 0xff2e97 : 0x2ec4b6, metalness: 0.55, roughness: 0.22,
        emissive: N ? 0xff2e97 : 0x168077, emissiveIntensity: N ? 0.45 : 0.18,
      }),
      sofaFabric: new THREE.MeshStandardMaterial({ color: N ? 0x1b2240 : 0xf3ece1, roughness: 0.78, metalness: 0.04 }),
      sofaAccent: new THREE.MeshStandardMaterial({ color: N ? 0x331c4f : 0xdcc8ad, roughness: 0.72, metalness: 0.05 }),
      pillow: new THREE.MeshStandardMaterial({ color: N ? 0x00d9ff : 0x2eb8b0, roughness: 0.65, metalness: 0.08 }),
      pillowGold: new THREE.MeshStandardMaterial({ color: N ? 0xff2e97 : 0xd9a84e, roughness: 0.55, metalness: 0.25 }),
      rug: new THREE.MeshStandardMaterial({ color: N ? 0x131d36 : 0xe5d8c3, roughness: 0.92, metalness: 0.02 }),
      glass: new THREE.MeshStandardMaterial({
        color: N ? 0x8ef7ff : 0xdaf6ff, transparent: true, opacity: 0.26,
        metalness: 0.25, roughness: 0.06, side: THREE.DoubleSide, depthWrite: false,
      }),
      glow: new THREE.MeshBasicMaterial({ color: N ? 0x00f0ff : 0xfff0cc, toneMapped: false }),
      glowWarm: new THREE.MeshBasicMaterial({ color: N ? 0xff2e97 : 0xffd27d, toneMapped: false }),
      leaf: new THREE.MeshStandardMaterial({ color: N ? 0x00c8a8 : 0x2c8c53, roughness: 0.52, metalness: N ? 0.25 : 0.05 }),
      leafDark: new THREE.MeshStandardMaterial({ color: N ? 0x0b7d80 : 0x1e6b3d, roughness: 0.58, metalness: N ? 0.2 : 0.04 }),
      pot: new THREE.MeshStandardMaterial({ color: N ? 0x16223a : 0xf2ebe0, roughness: 0.25, metalness: 0.28 }),
      art: new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.3, metalness: 0.12 }),
      darkWood: new THREE.MeshStandardMaterial({ color: N ? 0x12182b : 0x4b2e1e, roughness: 0.35, metalness: 0.18 }),
      cabanaCloth: new THREE.MeshStandardMaterial({ color: N ? 0x1b2b4a : 0xfbf7f0, roughness: 0.85, side: THREE.DoubleSide }),
    };
  }

  // ---- Peças 3D reutilizáveis de luxo estilo Miami ----
  _addPalmPlanter(parent, x, y, z, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.44, 1.05, 14), this.M.pot);
    pot.position.y = 0.52;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 6, 18), this.M.gold);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 1.04;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 1.55, 8), this.M.darkWood);
    trunk.position.y = 1.65;
    g.add(pot, rim, trunk);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.45, 5), i % 2 === 0 ? this.M.leaf : this.M.leafDark);
      frond.position.set(Math.cos(a) * 0.55, 2.38 + (i % 2) * 0.14, Math.sin(a) * 0.55);
      frond.rotation.z = -Math.cos(a) * 0.92;
      frond.rotation.x = Math.sin(a) * 0.92;
      g.add(frond);
    }
    parent.add(g);
    this.stats.palms++;
    this.stats.furnitureCount++;
  }

  _addChandelier(parent, x, y, z, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.0, 8), this.M.gold);
    rod.position.y = 1.0;
    g.add(rod);
    const rings = [[2.2, 0.0], [1.5, -0.55], [0.85, -1.05]];
    for (const [r, ry] of rings) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.075, 8, 28), this.M.gold);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      const glow = new THREE.Mesh(new THREE.TorusGeometry(r - 0.06, 0.035, 6, 28), this.M.glow);
      glow.rotation.x = Math.PI / 2;
      glow.position.y = ry - 0.04;
      g.add(ring, glow);
    }
    // Pingentes de cristal
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const crys = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), this.M.glowWarm);
      crys.position.set(Math.cos(a) * 1.5, -0.82, Math.sin(a) * 1.5);
      g.add(crys);
    }
    parent.add(g);
    this._chandeliers.push(g);
    this.stats.chandeliers++;
    this.stats.furnitureCount++;
  }

  _addLuxuryLoungeSet(parent, x, y, z, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    // Tapete designer com borda dourada/neon
    const rug = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.05, 5.2), this.M.rug);
    rug.position.y = 0.025;
    const rugTrim = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.03, 5.4), this.M.gold);
    rugTrim.position.y = 0.015;
    g.add(rugTrim, rug);

    // Sofá curvo / modular principal com encosto estofado e almofadas
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.45, 1.35), this.M.sofaFabric);
    base.position.set(0, 0.32, -1.55);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.12, 1.25), this.M.gold);
    plinth.position.set(0, 0.08, -1.55);
    const back = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.65, 0.32), this.M.sofaFabric);
    back.position.set(0, 0.72, -2.08);
    g.add(plinth, base, back);
    for (const ax of [-2.22, 2.22]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 1.35), this.M.sofaFabric);
      arm.position.set(ax, 0.56, -1.55);
      g.add(arm);
    }
    for (let i = -1; i <= 1; i++) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.38, 0.2), i === 0 ? this.M.pillowGold : this.M.pillow);
      pil.position.set(i * 1.35, 0.72, -1.78);
      pil.rotation.x = -0.18;
      g.add(pil);
    }

    // 2 Poltronas esculturais laterais
    for (const sx of [-2.45, 2.45]) {
      const chair = new THREE.Group();
      chair.position.set(sx, 0, 0.45);
      chair.rotation.y = sx < 0 ? Math.PI * 0.38 : -Math.PI * 0.38;
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.56, 0.42, 14), this.M.sofaAccent);
      seat.position.y = 0.3;
      const cBack = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.62, 0.55, 14, 1, true, Math.PI * 0.85, Math.PI * 1.3), this.M.sofaAccent);
      cBack.position.y = 0.68;
      const cBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.1, 14), this.M.gold);
      cBase.position.y = 0.06;
      chair.add(cBase, seat, cBack);
      g.add(chair);
    }

    // Mesa de centro de mármore com base dourada + vaso decorativo
    const tblTop = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.1, 20), this.M.marbleLight);
    tblTop.position.set(0, 0.48, 0.2);
    const tblRim = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.035, 6, 24), this.M.gold);
    tblRim.rotation.x = Math.PI / 2;
    tblRim.position.set(0, 0.48, 0.2);
    const tblBase = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.66, 0.44, 16), this.M.marbleDark);
    tblBase.position.set(0, 0.22, 0.2);
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.42, 12), this.M.gold);
    vase.position.set(0.22, 0.72, 0.15);
    g.add(tblBase, tblTop, tblRim, vase);

    // Luminária de piso escultural
    const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.2, 8), this.M.gold);
    lampPole.position.set(2.9, 1.1, -1.65);
    const lampOrb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), this.M.glowWarm);
    lampOrb.position.set(2.9, 2.25, -1.65);
    g.add(lampPole, lampOrb);

    parent.add(g);
    this.stats.furnitureCount += 6;
  }

  _addFramedArt(parent, x, y, z, rotY = 0, w = 3.2, h = 2.1) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.1), this.M.gold);
    const art = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), this.M.art);
    g.add(frame, art);
    parent.add(g);
    this.stats.artworks++;
    this.stats.furnitureCount++;
  }

  _addSculpturePedestal(parent, x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 0.95), this.M.marbleDark);
    ped.position.y = 0.58;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.08, 1.02), this.M.gold);
    trim.position.y = 1.15;
    const sculp = new THREE.Mesh(new THREE.TorusKnotGeometry(0.36, 0.1, 36, 8), this.M.gold);
    sculp.position.y = 1.72;
    g.add(ped, trim, sculp);
    parent.add(g);
    this.stats.furnitureCount++;
  }

  // ---- 1) TÉRREO: Grand Lobby & Shopping de Luxo Estilo Miami ----
  _buildGroundLuxuryLobby() {
    const { x: TX, z: TZ, groundY: GY } = TOWER_SPEC;
    const g = new THREE.Group();
    g.position.set(TX, GY, TZ);
    this.group.add(g);

    // Balcão de Concierge em mármore + painel ripado iluminado (deslocado a noroeste da entrada para corredor 100% livre)
    const desk = new THREE.Group();
    desk.position.set(-10.5, 0, 12.5);
    desk.rotation.y = 0.42;
    const dBody = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.12, 1.25), this.M.marbleLight);
    dBody.position.y = 0.56;
    const dTop = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.1, 1.45), this.M.marbleDark);
    dTop.position.y = 1.16;
    const dGlow = new THREE.Mesh(new THREE.BoxGeometry(5.65, 0.07, 1.3), this.M.glowWarm);
    dGlow.position.y = 0.16;
    const slatWall = new THREE.Mesh(new THREE.BoxGeometry(6.2, 4.6, 0.24), this.M.woodSlat);
    slatWall.position.set(0, 2.3, -1.65);
    const wallGold = new THREE.Mesh(new THREE.BoxGeometry(6.35, 0.12, 0.28), this.M.gold);
    wallGold.position.set(0, 4.62, -1.65);
    desk.add(dBody, dTop, dGlow, slatWall, wallGold);
    g.add(desk);
    this.stats.furnitureCount += 2;

    // 2 Lounges de Luxo Miami simétricos no átrio térreo
    this._addLuxuryLoungeSet(g, -14.5, 0, -9.5, Math.PI * 0.28);
    this._addLuxuryLoungeSet(g, 13.5, 0, 13.2, -Math.PI * 0.72);

    // Grande Lustre Escultural no teto do Átrio Central
    this._addChandelier(g, 0, 14.5, 0, 1.55);

    // 8 Colunas arquitetônicas de mármore com capitéis dourados/neon
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      // Deixa o corredor da entrada sul (a ~ PI/2) e do elevador (a ~ 0) completamente abertos
      if (Math.abs(a - Math.PI / 2) < 0.35) continue;
      const cx = Math.cos(a) * 19.2, cz = Math.sin(a) * 19.2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 17.2, 12), this.M.marbleLight);
      col.position.set(cx, 8.6, cz);
      const baseC = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.86, 0.55, 12), this.M.gold);
      baseC.position.set(cx, 0.28, cz);
      const capC = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.72, 0.55, 12), this.M.gold);
      capC.position.set(cx, 16.9, cz);
      g.add(col, baseC, capC);
    }

    // Palmeiras tropicais em vasos cerâmicos/dourados flanqueando a entrada e o hall do elevador
    for (const [px, pz] of [[-8.2, 23.5], [8.2, 23.5], [17.8, -5.2], [17.8, 5.2], [-18.0, 2.0], [2.5, -18.5]]) {
      this._addPalmPlanter(g, px, 0, pz, 1.15);
    }

    // Quadros Miami Art Déco & pedestais com esculturas douradas
    this._addFramedArt(g, -10.5, 2.75, 10.95, 0.42, 3.0, 1.9);
    this._addSculpturePedestal(g, 9.2, 0, -11.5);
    this._addSculpturePedestal(g, -9.2, 0, -11.5);
  }

  // ---- 2) ANDAR INTERMEDIÁRIO: Sky Lounge VIP Panorâmico 360° (250m) ----
  _buildSkyLounge250() {
    const { x: TX, z: TZ, skyLoungeY: SY, skyLoungeH: SH, skyLoungeR: SR } = TOWER_SPEC;
    const g = new THREE.Group();
    g.position.set(TX, SY, TZ);
    this.group.add(g);

    // Laje de mármore polido 360° + teto + fachada de vidro panorâmica
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(SR, SR - 1.2, 1.2, 36), this.M.marbleDark);
    slab.position.y = -0.6;
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(SR - 0.5, SR - 0.5, 0.14, 36), this.M.marbleLight);
    floor.position.y = 0.02;
    const pRing = new THREE.Mesh(new THREE.TorusGeometry(SR - 0.8, 0.14, 8, 44), this.M.glow);
    pRing.rotation.x = Math.PI / 2;
    pRing.position.y = 0.12;
    const ceil = new THREE.Mesh(new THREE.CylinderGeometry(SR, SR, 0.9, 36), this.M.marbleDark);
    ceil.position.y = SH;
    const glassWall = new THREE.Mesh(
      new THREE.CylinderGeometry(SR - 0.4, SR - 0.4, SH - 0.6, 36, 1, true, 0.24, Math.PI * 2 - 0.48),
      this.M.glass
    );
    glassWall.position.y = SH / 2;
    g.add(slab, floor, pRing, ceil, glassWall);

    // Passarela de vidro ligando o Sky Lounge ao poço do Elevador Panorâmico (+X)
    const br = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.45, 5.4), this.M.marbleDark);
    br.position.set(SR - 0.8, -0.22, 0);
    g.add(br);

    // Lustre central + Sky-Bar iluminado + Piano de Cauda + 3 Lounges VIP
    this._addChandelier(g, 0, SH - 1.2, 0, 1.35);

    // Sky-Bar circular/curvo no setor Norte
    const bar = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.15, 1.4), this.M.marbleDark);
    bar.position.set(0, 0.58, -14.5);
    const barTop = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.1, 1.65), this.M.marbleLight);
    barTop.position.set(0, 1.18, -14.5);
    const barBack = new THREE.Mesh(new THREE.BoxGeometry(8.6, 4.0, 0.35), this.M.woodSlat);
    barBack.position.set(0, 2.0, -16.8);
    const barGlow = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.12, 0.4), this.M.glowWarm);
    barGlow.position.set(0, 2.6, -16.55);
    g.add(bar, barTop, barBack, barGlow);
    for (let i = -2; i <= 2; i++) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.82, 10), this.M.gold);
      st.position.set(i * 1.55, 0.41, -13.1);
      g.add(st);
    }

    // Piano de Cauda de Luxo no centro-oeste
    const piano = new THREE.Group();
    piano.position.set(-7.5, 0, 0);
    const pBody = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.38, 1.75), this.M.marbleDark);
    pBody.position.y = 0.95;
    const pKeys = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.1, 1.55), this.M.marbleLight);
    pKeys.position.set(1.22, 0.82, 0);
    const pLid = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.06, 1.65), this.M.gold);
    pLid.position.set(-0.1, 1.48, 0);
    pLid.rotation.z = 0.36;
    for (const [lx, lz] of [[-0.9, -0.65], [-0.9, 0.65], [0.9, 0]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.85, 8), this.M.gold);
      leg.position.set(lx, 0.42, lz);
      piano.add(leg);
    }
    piano.add(pBody, pKeys, pLid);
    g.add(piano);
    this.stats.furnitureCount += 3;

    // 2 Lounges VIP panorâmicos no Sky Lounge
    this._addLuxuryLoungeSet(g, -4.5, 0, 12.5, Math.PI);
    this._addLuxuryLoungeSet(g, 9.5, 0, 10.5, -Math.PI * 0.72);

    for (const [px, pz] of [[-15.5, -10.5], [15.5, -10.5], [-16.0, 9.5], [14.0, -5.5]]) {
      this._addPalmPlanter(g, px, 0, pz, 1.05);
    }
    this._addFramedArt(g, 0, 3.0, -16.58, 0, 3.8, 2.0);
    this.stats.skyLoungeBuilt = true;
  }

  // ---- 3) COBERTURA MANSÃO 360° + DECK PISCINA (506m): Decoração Miami Luxo ----
  _buildPenthouseLuxuryMiami() {
    const { x: TX, z: TZ, penthouseY: PY, penthouseH: PH } = TOWER_SPEC;
    const g = new THREE.Group();
    g.position.set(TX, PY, TZ);
    this.group.add(g);

    // Painéis arquitetônicos ripados de madeira/carbono com frisos luminosos
    for (const [wx, wz, ry] of [[-12.5, -16.5, 0.48], [10.5, -17.5, -0.45]]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(7.2, 6.2, 0.28), this.M.woodSlat);
      panel.position.set(wx, 3.1, wz);
      panel.rotation.y = ry;
      const strip = new THREE.Mesh(new THREE.BoxGeometry(7.3, 0.1, 0.34), this.M.glowWarm);
      strip.position.set(wx, 6.22, wz);
      strip.rotation.y = ry;
      g.add(panel, strip);
    }

    // Grande Lustre Escultural 3-anéis na sala principal da Cobertura
    this._addChandelier(g, 0, PH - 1.4, 2, 1.5);

    // Conjunto Lounge Luxo Miami adicional no setor Sudoeste
    this._addLuxuryLoungeSet(g, -11.5, 0, 11.5, Math.PI * 0.72);

    // Sala de Jantar Formal de Mármore Carrara (Nordeste) com 6 cadeiras e pendente linear
    const din = new THREE.Group();
    din.position.set(10.5, 0, -10.2);
    din.rotation.y = -0.35;
    const dTop = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.12, 1.75), this.M.marbleLight);
    dTop.position.y = 0.82;
    const dRim = new THREE.Mesh(new THREE.BoxGeometry(5.28, 0.06, 1.82), this.M.gold);
    dRim.position.y = 0.78;
    for (const bx of [-1.6, 1.6]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.76, 12), this.M.marbleDark);
      leg.position.set(bx, 0.38, 0);
      din.add(leg);
    }
    for (let i = -1; i <= 1; i++) {
      for (const sz of [-1.18, 1.18]) {
        const chSeat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.46, 0.56), this.M.sofaFabric);
        chSeat.position.set(i * 1.55, 0.32, sz);
        const chBack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.1), this.M.gold);
        chBack.position.set(i * 1.55, 0.72, sz + (sz > 0 ? 0.24 : -0.24));
        din.add(chSeat, chBack);
      }
    }
    // Arranjo central + luminária linear suspensa
    const centerBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.18, 0.22, 12), this.M.gold);
    centerBowl.position.set(0, 0.96, 0);
    const pend = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.1, 0.28), this.M.glowWarm);
    pend.position.set(0, 3.6, 0);
    din.add(dTop, dRim, centerBowl, pend);
    g.add(din);
    this.stats.furnitureCount += 7;

    // Estante iluminada de bebidas / adega atrás do Bar Gourmet (Noroeste)
    const shelf = new THREE.Group();
    shelf.position.set(-14, 0, -14.8);
    shelf.rotation.y = 0.48;
    const sBack = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.8, 0.25), this.M.marbleDark);
    sBack.position.y = 1.9;
    shelf.add(sBack);
    for (const sy of [1.2, 2.05, 2.9]) {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.08, 0.42), this.M.gold);
      sh.position.set(0, sy, 0.22);
      shelf.add(sh);
      for (let b = -4; b <= 4; b++) {
        const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.36, 8), b % 2 === 0 ? this.M.accent : this.M.glowWarm);
        bot.position.set(b * 0.52, sy + 0.22, 0.24);
        shelf.add(bot);
      }
    }
    g.add(shelf);
    this.stats.furnitureCount += 2;

    // Palmeiras tropicais, quadros de galeria e esculturas na Cobertura
    for (const [px, pz] of [[-18.5, 6.5], [-18.5, -6.5], [16.5, 13.5], [16.5, -14.5], [22.0, -8.5], [22.0, 8.5]]) {
      this._addPalmPlanter(g, px, 0, pz, 1.1);
    }
    this._addFramedArt(g, 10.5, 3.1, -17.3, -0.45, 3.6, 2.2);
    this._addFramedArt(g, -12.5, 3.1, -16.3, 0.48, 3.4, 2.1);
    this._addSculpturePedestal(g, 17.5, 0, 5.5);
    this._addSculpturePedestal(g, -17.5, 0, 0);

    // ---- Deck da Piscina Suspensa: Cabana/Pérgola Resort Miami + Guarda-sóis ----
    const cabana = new THREE.Group();
    cabana.position.set(41.5, 0, -8.6);
    for (const [cx, cz] of [[-3.2, -1.5], [3.2, -1.5], [-3.2, 1.5], [3.2, 1.5]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.9, 8), this.M.gold);
      post.position.set(cx, 1.45, cz);
      cabana.add(post);
    }
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.14, 3.4), this.M.cabanaCloth);
    canopy.position.y = 2.92;
    const dayBed = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.42, 2.3), this.M.sofaFabric);
    dayBed.position.y = 0.24;
    const bedTrim = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.14, 2.5), this.M.darkWood);
    bedTrim.position.y = 0.08;
    cabana.add(canopy, bedTrim, dayBed);
    g.add(cabana);

    // 2 Guarda-sóis resort no lado Sul do deck da piscina
    for (const ux of [35.5, 46.5]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), this.M.gold);
      pole.position.set(ux, 1.3, 8.8);
      const umb = new THREE.Mesh(new THREE.ConeGeometry(2.1, 0.65, 10), this.M.cabanaCloth);
      umb.position.set(ux, 2.65, 8.8);
      g.add(pole, umb);
    }
    this.stats.furnitureCount += 4;
  }

  // ---- 4) HELIPONTO VIP (530m): Passarela Panorâmica Elevador↔Heliponto + Área VIP ----
  _buildHelipadSkybridgeAndVip() {
    const { x: TX, z: TZ, helipadY: HY, helipadR: HR } = TOWER_SPEC;
    const g = new THREE.Group();
    g.position.set(TX, HY, TZ);
    this.group.add(g);

    // Passarela panorâmica de vidro & ouro/neon cobrindo o vão entre a borda do Heliponto (+20.5) e o Poço do Elevador (+27)
    const bridgeLen = 6.8;
    const bridgeX = 22.8;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(bridgeLen, 0.55, 5.4), this.M.marbleDark);
    deck.position.set(bridgeX, -0.28, 0);
    const runner = new THREE.Mesh(new THREE.BoxGeometry(bridgeLen - 0.3, 0.06, 3.6), this.M.marbleLight);
    runner.position.set(bridgeX, 0.02, 0);
    g.add(deck, runner);
    for (const sz of [-2.55, 2.55]) {
      const railGlass = new THREE.Mesh(new THREE.BoxGeometry(bridgeLen, 1.15, 0.1), this.M.glass);
      railGlass.position.set(bridgeX, 0.58, sz);
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(bridgeLen, 0.09, 0.14), this.M.gold);
      railTop.position.set(bridgeX, 1.18, sz);
      const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(bridgeLen, 0.08, 0.08), this.M.glow);
      ledStrip.position.set(bridgeX, 0.08, sz * 0.92);
      g.add(railGlass, railTop, ledStrip);
    }

    // Biruta aeronáutica (windsock) animada na borda Noroeste do heliponto (fora do círculo dos rotores)
    const wsGroup = new THREE.Group();
    wsGroup.position.set(-HR + 3.2, 0, -10.5);
    const wsPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.6, 8), this.M.gold);
    wsPole.position.y = 1.8;
    const wsCone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.45, 10, 1, true), this.M.accent);
    wsCone.rotation.z = -Math.PI / 2;
    wsCone.position.set(0.75, 3.45, 0);
    wsGroup.add(wsPole, wsCone);
    g.add(wsGroup);
    this._windsock = wsCone;

    // Banco VIP + vasos decorativos na borda Oeste (fora do raio do rotor)
    const vipBench = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.48, 4.4), this.M.marbleLight);
    vipBench.position.set(-HR + 3.5, 0.24, 0);
    const vipTrim = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 4.5), this.M.gold);
    vipTrim.position.set(-HR + 3.5, 0.5, 0);
    g.add(vipBench, vipTrim);
    this._addPalmPlanter(g, -HR + 3.5, 0, -3.4, 0.85);
    this._addPalmPlanter(g, -HR + 3.5, 0, 3.4, 0.85);

    this.stats.skybridgeBuilt = true;
    this.stats.furnitureCount += 3;
  }

  // ---- 5) HELICÓPTERO DE LUXO REALISTA NO TOPO ----
  _upgradeLuxuryHelicopter() {
    const hg = this.torre && this.torre.heliMesh;
    if (!hg) return;
    // Remove geometria antiga simplificada e constrói helicóptero executivo de luxo detalhado
    while (hg.children.length) hg.remove(hg.children[0]);

    const N = this.isNeon;
    const hullMat = new THREE.MeshStandardMaterial({ color: N ? 0x101728 : 0xf7f5f0, metalness: 0.72, roughness: 0.16 });
    const darkHull = new THREE.MeshStandardMaterial({ color: N ? 0x090e1c : 0x182230, metalness: 0.78, roughness: 0.22 });
    const trimMat = new THREE.MeshStandardMaterial({
      color: N ? 0x00f0ff : 0xe5b84b, metalness: 0.9, roughness: 0.14,
      emissive: N ? 0x0088aa : 0x4a3206, emissiveIntensity: N ? 0.45 : 0.18,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: N ? 0xff2e97 : 0x1e3a56, metalness: 0.75, roughness: 0.22,
      emissive: N ? 0x88104a : 0x000000, emissiveIntensity: N ? 0.4 : 0,
    });
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0x0a1c30, metalness: 0.85, roughness: 0.06, transparent: true, opacity: 0.44, side: THREE.DoubleSide,
    });
    const leatherMat = new THREE.MeshStandardMaterial({ color: N ? 0x1e2845 : 0xd8c3a5, roughness: 0.62, metalness: 0.08 });
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0x181e27, metalness: 0.75, roughness: 0.26 });

    // 1) Fuselagem aerodinâmica esculpida (barriga + cabine + nariz cônico + carenagem das turbinas)
    const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.72, 4.9), darkHull);
    lowerHull.position.set(0, 0.95, 0.15);
    const midCabin = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.98, 3.6), hullMat);
    midCabin.position.set(0, 1.56, -0.35);
    const noseCone = new THREE.Mesh(new THREE.SphereGeometry(1.18, 18, 14), hullMat);
    noseCone.scale.set(0.98, 0.56, 1.65);
    noseCone.position.set(0, 1.08, 2.55);
    const upperCowling = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.95, 3.1, 14), hullMat);
    upperCowling.rotation.x = Math.PI / 2;
    upperCowling.position.set(0, 2.26, -0.45);
    hg.add(lowerHull, midCabin, noseCone, upperCowling);

    // Frisos dourados / neon aerodinâmicos laterais
    for (const sx of [-1.18, 1.18]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 4.8), trimMat);
      stripe.position.set(sx, 1.18, 0.25);
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 2.1), trimMat);
      step.position.set(sx * 0.98, 0.52, 0.35);
      hg.add(stripe, step);
    }

    // 2) Cabine panorâmica envidraçada com INTERIOR VISÍVEL (4 assentos VIP + painel iluminado + manche)
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.16, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), canopyMat);
    canopy.scale.set(0.98, 0.95, 1.55);
    canopy.position.set(0, 1.38, 1.65);
    hg.add(canopy);

    // Assentos internos de couro VIP (2 pilotos + 2 passageiros)
    for (const [sx, sz] of [[-0.48, 1.55], [0.48, 1.55], [-0.52, 0.35], [0.52, 0.35]]) {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.48), leatherMat);
      seat.position.set(sx, 1.24, sz);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.62, 0.12), leatherMat);
      back.position.set(sx, 1.56, sz - 0.2);
      hg.add(seat, back);
    }
    // Painel de instrumentos iluminado
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.34, 0.48), darkHull);
    dash.position.set(0, 1.36, 2.38);
    const mfd = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 0.04), new THREE.MeshBasicMaterial({ color: 0x00e5ff, toneMapped: false }));
    mfd.position.set(0, 1.44, 2.13);
    hg.add(dash, mfd);

    // Escapamentos duplos das turbinas
    for (const sx of [-0.46, 0.46]) {
      const exh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.72, 10), darkHull);
      exh.rotation.x = Math.PI / 2;
      exh.position.set(sx, 2.28, -2.1);
      hg.add(exh);
    }

    // 3) Cauda aerodinâmica afilada + Estabilizadores + Fenestron detalhado
    const tailBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.56, 5.6, 12), hullMat);
    tailBoom.rotation.x = Math.PI / 2;
    tailBoom.position.set(0, 1.78, -4.65);
    const tailStripe = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 4.8), trimMat);
    tailStripe.position.set(0, 1.78, -4.65);
    const hStab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.09, 0.62), accentMat);
    hStab.position.set(0, 1.82, -5.85);
    for (const wx of [-1.2, 1.2]) {
      const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 0.55), trimMat);
      winglet.position.set(wx, 1.98, -5.85);
      hg.add(winglet);
    }
    const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.1, 1.35), accentMat);
    vFin.position.set(0, 2.38, -7.35);
    vFin.rotation.x = -0.18;
    const fenestron = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.14, 10, 24), trimMat);
    fenestron.rotation.y = Math.PI / 2;
    fenestron.position.set(0, 2.18, -7.3);
    hg.add(tailBoom, tailStripe, hStab, vFin, fenestron);

    // Rotor de cauda multi-pás dentro do Fenestron
    const tailRotorGroup = new THREE.Group();
    tailRotorGroup.position.set(0.04, 2.18, -7.3);
    for (let i = 0; i < 4; i++) {
      const tb = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.96, 0.14), bladeMat);
      tb.rotation.x = (i * Math.PI) / 4;
      tailRotorGroup.add(tb);
    }
    hg.add(tailRotorGroup);
    this.torre.tailRotor = tailRotorGroup;

    // 4) Esquis de pouso detalhados com pontas curvas e 4 montantes aerodinâmicos
    for (const sx of [-1.14, 1.14]) {
      const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 4.6, 10), darkHull);
      skid.rotation.x = Math.PI / 2;
      skid.position.set(sx, 0.1, 0.35);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.075, 0.65, 8), trimMat);
      tip.rotation.x = Math.PI / 3.2;
      tip.position.set(sx, 0.28, 2.85);
      hg.add(skid, tip);
      for (const sz of [-0.95, 1.55]) {
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.96, 8), darkHull);
        strut.position.set(sx * 0.84, 0.52, sz);
        strut.rotation.z = sx > 0 ? 0.28 : -0.28;
        hg.add(strut);
      }
    }

    // 5) Mastro + Rotor Principal Executivo de 5 Pás com pontas douradas/neon
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.72, 12), darkHull);
    mast.position.set(0, 2.82, 0.05);
    hg.add(mast);

    const mainRotor = new THREE.Group();
    mainRotor.position.set(0, 3.18, 0.05);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.38, 0.22, 14), trimMat);
    mainRotor.add(hub);
    for (let i = 0; i < 5; i++) {
      const bg = new THREE.Group();
      bg.rotation.y = (i / 5) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 5.4), bladeMat);
      blade.position.z = 2.75;
      const tipMark = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.05, 0.42), trimMat);
      tipMark.position.z = 5.25;
      bg.add(blade, tipMark);
      mainRotor.add(bg);
    }
    hg.add(mainRotor);
    this.torre.mainRotor = mainRotor;

    // 6) Luzes LED de navegação (vermelha bombordo, verde boreste, farol de pouso no nariz e estrobo branco na cauda)
    const navRed = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2233, toneMapped: false }));
    navRed.position.set(-1.25, 1.82, -5.85);
    const navGreen = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: 0x00ff66, toneMapped: false }));
    navGreen.position.set(1.25, 1.82, -5.85);
    const landingLamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
    landingLamp.position.set(0, 0.88, 4.35);
    const tailStrobe = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
    tailStrobe.position.set(0, 3.42, -7.55);
    hg.add(navRed, navGreen, landingLamp, tailStrobe);
    this._strobeLight = tailStrobe;

    this.stats.heliUpgraded = true;
  }

  update(dt, t) {
    if (!this.built) {
      this._tryAttach();
      if (!this.built) return;
    }
    this._t = t || (this._t + dt);
    // Rotação sutil dos lustres esculturais
    for (let i = 0; i < this._chandeliers.length; i++) {
      this._chandeliers[i].rotation.y += dt * (0.14 + i * 0.03);
    }
    // Biruta do heliponto balançando com a brisa de altitude
    if (this._windsock) {
      this._windsock.rotation.y = Math.sin(this._t * 2.2) * 0.28;
    }
    // Estrobo aeronáutico na cauda do helicóptero
    if (this._strobeLight) {
      const pulse = Math.sin(this._t * 9.0) > 0.65 ? 1.35 : 0.45;
      this._strobeLight.scale.setScalar(pulse);
    }
  }
}
