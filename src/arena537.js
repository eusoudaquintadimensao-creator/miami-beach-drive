// t537: Melhorias gráficas da Arena Monster Truck + 68 novos objetos destrutíveis (caixas, barris, barreiras,
// cones, painéis de espuma pós-rampa e cercas quebráveis) compatíveis com carros normais E Big Truck.
// Lazy-load via t483.js — 0 KB no carregamento inicial. 100% DOM API (zero innerHTML / eval / Function). Sem marcas reais.
import * as THREE from 'three';
import { ARENA_SPEC } from './monster530.js';
import { clamp } from './util.js';

function makeTrackOverlayTex(isNeon) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);

  // Anel oval da pista de terra batida com marcas de pneu
  ctx.save();
  ctx.strokeStyle = isNeon ? 'rgba(0, 245, 255, 0.28)' : 'rgba(68, 44, 24, 0.42)';
  ctx.lineWidth = 42;
  ctx.beginPath();
  ctx.ellipse(256, 256, 198, 206, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Trilha dupla de pneus (marcas escuras)
  ctx.strokeStyle = isNeon ? 'rgba(255, 42, 133, 0.24)' : 'rgba(46, 28, 14, 0.34)';
  ctx.lineWidth = 6;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.ellipse(256, 256, 186, 194, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(256, 256, 210, 218, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Linha de borda interna e externa do anel
  ctx.strokeStyle = isNeon ? 'rgba(0, 245, 255, 0.65)' : 'rgba(255, 210, 63, 0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(256, 256, 174, 182, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(256, 256, 222, 230, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Faixa quadriculada de largada/chegada na ala leste
  const sx = 418, sy = 250;
  for (let r = 0; r < 2; r++) {
    for (let k = 0; k < 8; k++) {
      ctx.fillStyle = (r + k) % 2 === 0 ? '#f8fafc' : '#0f172a';
      ctx.fillRect(sx + k * 7, sy + r * 8, 7, 8);
    }
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return tex;
}

function makeBannerTex(title, sub, isNeon, accent) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  const gr = ctx.createLinearGradient(0, 0, 512, 128);
  gr.addColorStop(0, isNeon ? '#0a0f2c' : '#1e293b');
  gr.addColorStop(1, isNeon ? '#220b38' : '#0f172a');
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 502, 118);
  ctx.fillStyle = accent;
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 62);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText(sub, 256, 100);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return tex;
}

function makeCrateTex() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b98346';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#6f471e';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 118, 118);
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(10, 10); ctx.lineTo(118, 118);
  ctx.moveTo(118, 10); ctx.lineTo(10, 118);
  ctx.stroke();
  ctx.fillStyle = '#8d5b28';
  for (let y = 26; y < 110; y += 26) ctx.fillRect(10, y, 108, 3);
  return new THREE.CanvasTexture(c);
}

function makeFoamTargetTex(isNeon) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  const gr = ctx.createLinearGradient(0, 0, 256, 128);
  gr.addColorStop(0, isNeon ? '#ff2a85' : '#ff6b35');
  gr.addColorStop(1, isNeon ? '#00f5ff' : '#ffd166');
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 244, 116);
  // Alvo concêntrico + texto
  ctx.beginPath();
  ctx.arc(128, 64, 38, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ALVO SALTO!', 128, 74);
  return new THREE.CanvasTexture(c);
}

export class Arena537 {
  constructor(G) {
    this.G = G;
    this.isNeon = !!(G.isNeon || (typeof document !== 'undefined' && /neon/i.test(document.title)));
    this.group = null;
    this.props = [];
    this.debris = [];
    this.debrisIdx = 0;
    this.lights = [];
    this.pennants = [];
    this.boardCanvas = null;
    this.boardCtx = null;
    this.boardTex = null;
    this.boardDirty = false;
    this.stats = {
      totalProps: 0,
      brokenCount: 0,
      combo: 0,
      bestCombo: 0,
      score: 0,
      comboTimer: 0,
      byType: { crate: 0, barrel: 0, barrier: 0, cone: 0, foam_wall: 0, fence: 0 },
    };
    this._build();
    G.arena537 = this;
  }

  _build() {
    const scene = this.G.scene;
    if (!scene) return;
    const { cx, cz, x0, x1, z0, z1, floorY } = ARENA_SPEC;
    const W = x1 - x0;
    const L = z1 - z0;

    const g = new THREE.Group();
    g.name = 'Arena537Upgrades';
    this.group = g;

    // 1. Pista de terra/areia batida com anel de corrida + marcas de pneu + largada quadriculada
    const trackTex = makeTrackOverlayTex(this.isNeon);
    const trackMat = new THREE.MeshStandardMaterial({
      map: trackTex,
      transparent: true,
      roughness: 0.9,
      metalness: 0.05,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const trackPlane = new THREE.Mesh(new THREE.PlaneGeometry(W - 8, L - 8), trackMat);
    trackPlane.rotation.x = -Math.PI / 2;
    trackPlane.position.set(cx, floorY + 0.03, cz);
    g.add(trackPlane);

    // 2. 4 Torres de Refletores de Estádio com Feixes Luminosos Volumétricos
    const poleMat = new THREE.MeshStandardMaterial({ color: this.isNeon ? 0x1e293b : 0x475569, roughness: 0.5, metalness: 0.65 });
    const lampMat = new THREE.MeshBasicMaterial({ color: this.isNeon ? 0x9bf6ff : 0xfff8dc });
    const beamMat = new THREE.MeshBasicMaterial({
      color: this.isNeon ? 0x00f5ff : 0xffe8a3,
      transparent: true,
      opacity: this.isNeon ? 0.13 : 0.10,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const towerCoords = [
      [x0 + 6, z0 + 6],
      [x1 - 6, z0 + 6],
      [x0 + 6, z1 - 6],
      [x1 - 6, z1 - 6],
    ];
    for (const [tx, tz] of towerCoords) {
      const tg = new THREE.Group();
      tg.position.set(tx, floorY, tz);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.72, 24, 6), poleMat);
      shaft.position.y = 12;
      tg.add(shaft);

      const head = new THREE.Group();
      head.position.set(0, 24.2, 0);
      const ang = Math.atan2(cx - tx, cz - tz);
      head.rotation.y = ang;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.4, 0.9), poleMat);
      const led = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.05), lampMat);
      led.position.set(0, 0, 0.48);
      head.add(bar, led);

      // Feixe volumétrico suave apontado para o centro da arena
      const beam = new THREE.Mesh(new THREE.ConeGeometry(13, 34, 12, 1, true), beamMat);
      beam.position.set(0, -14.5, 11.5);
      beam.rotation.x = -0.68;
      head.add(beam);

      tg.add(head);
      g.add(tg);
      this.lights.push(beam);
    }

    // 3. Placar / Telão Luminoso Dinâmico na arquibancada Norte (sem marcas registradas)
    const bc = document.createElement('canvas');
    bc.width = 512;
    bc.height = 192;
    this.boardCanvas = bc;
    this.boardCtx = bc.getContext('2d');
    this.boardTex = new THREE.CanvasTexture(bc);
    this.boardTex.anisotropy = 4;
    this._redrawScoreboard();

    const boardFrame = new THREE.Mesh(
      new THREE.BoxGeometry(26, 9.6, 1.2),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.6 })
    );
    boardFrame.position.set(cx, floorY + 20.8, z0 + 2.5);
    const boardScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(24.6, 8.4),
      new THREE.MeshBasicMaterial({ map: this.boardTex })
    );
    boardScreen.position.set(cx, floorY + 20.8, z0 + 3.16);
    g.add(boardFrame, boardScreen);

    // 4. Faixas Originais + Bandeirinhas Coloridas nas Arquibancadas
    const bannerSpecs = [
      { title: 'SHOW DE SALTOS', sub: 'RAMPAS & ATERRISSAGEM REAL', x: cx, z: z1 - 3.2, ry: Math.PI, acc: this.isNeon ? '#00f5ff' : '#ffd166' },
      { title: 'DESTRUIÇÃO LIVRE', sub: 'CAIXAS · BARRIS · ALVOS DE ESPUMA', x: x0 + 3.2, z: z0 + 42, ry: Math.PI / 2, acc: this.isNeon ? '#ff2a85' : '#ff6b35' },
      { title: 'ARENA MONSTER V8', sub: 'CARROS & BIG TRUCKS LIBERADOS', x: x1 - 3.2, z: z0 + 42, ry: -Math.PI / 2, acc: this.isNeon ? '#38bdf8' : '#22c55e' },
    ];
    for (const bs of bannerSpecs) {
      const bm = new THREE.Mesh(
        new THREE.PlaneGeometry(22, 5.2),
        new THREE.MeshBasicMaterial({ map: makeBannerTex(bs.title, bs.sub, this.isNeon, bs.acc), side: THREE.DoubleSide })
      );
      bm.position.set(bs.x, floorY + 9.2, bs.z);
      bm.rotation.y = bs.ry;
      g.add(bm);
    }

    // Bandeirinhas triangulares ao longo das bordas Norte e Sul
    const flagColors = this.isNeon
      ? [0x00f5ff, 0xff2a85, 0xffe600, 0x8338ec]
      : [0xff6b35, 0xffd166, 0x06d6a0, 0x38bdf8];
    const flagGeo = new THREE.ConeGeometry(0.65, 1.35, 3);
    flagGeo.rotateX(Math.PI);
    const flagMats = flagColors.map(col => new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
    for (let fx = x0 + 10; fx <= x1 - 10; fx += 6) {
      const fN = new THREE.Mesh(flagGeo, flagMats[Math.abs(Math.floor(fx)) % flagMats.length]);
      fN.position.set(fx, floorY + 10.6, z0 + 6.5);
      const fS = new THREE.Mesh(flagGeo, flagMats[(Math.abs(Math.floor(fx)) + 2) % flagMats.length]);
      fS.position.set(fx, floorY + 10.6, z1 - 6.5);
      g.add(fN, fS);
      this.pennants.push(fN, fS);
    }

    // 5. Materiais e Geometrias compartilhadas dos 6 tipos de Objetos Destrutíveis
    const crateMat = new THREE.MeshStandardMaterial({ map: makeCrateTex(), roughness: 0.85 });
    const crateGeo = new THREE.BoxGeometry(1.55, 1.55, 1.55);

    const barrelGeo = new THREE.CylinderGeometry(0.56, 0.56, 1.42, 10);
    const barrelCols = this.isNeon ? [0xff2a85, 0x00f5ff, 0xffe600] : [0xe63946, 0xf59e0b, 0x0ea5e9];
    const barrelMats = barrelCols.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.55 }));

    const barrierGeo = new THREE.BoxGeometry(2.8, 1.05, 0.55);
    const barrierMatA = new THREE.MeshStandardMaterial({ color: this.isNeon ? 0xff2a85 : 0xef4444, roughness: 0.5 });
    const barrierMatB = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });

    const coneGeo = new THREE.ConeGeometry(0.38, 1.05, 8);
    const coneMat = new THREE.MeshStandardMaterial({
      color: this.isNeon ? 0x00f5ff : 0xff6b00,
      emissive: this.isNeon ? 0x00f5ff : 0x7c2d12,
      emissiveIntensity: this.isNeon ? 0.35 : 0.15,
      roughness: 0.5,
    });

    const foamMat = new THREE.MeshStandardMaterial({ map: makeFoamTargetTex(this.isNeon), roughness: 0.75 });
    const foamGeo = new THREE.BoxGeometry(8.2, 2.4, 0.45);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.6 });

    const fenceGeo = new THREE.BoxGeometry(4.4, 1.15, 0.24);
    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x9c6644, roughness: 0.9 });

    const addProp = (type, mesh, x, y, z, radius, minY, maxY, colorHex, points, sfxType) => {
      mesh.position.set(x, y, z);
      g.add(mesh);
      this.props.push({
        type,
        mesh,
        x, y, z,
        origY: y,
        origRotY: mesh.rotation.y,
        radius,
        minY,
        maxY,
        colorHex,
        points,
        sfxType,
        intact: true,
        respawnTimer: 0,
        respawnAnim: 1,
      });
    };

    // A) 4 Pilhas de Caixas de Madeira Quebráveis (16 caixas no total)
    const crateClusters = [
      [-818, 224],
      [-726, 224],
      [-818, 336],
      [-726, 336],
    ];
    for (const [bx, bz] of crateClusters) {
      const offsets = [
        [-0.9, 0.78, 0],
        [0.9, 0.78, 0],
        [0, 0.78, 1.5],
        [0, 2.33, 0.45],
      ];
      for (const [ox, oy, oz] of offsets) {
        const m = new THREE.Mesh(crateGeo, crateMat);
        addProp('crate', m, bx + ox, floorY + oy, bz + oz, 1.85, floorY - 0.5, floorY + 3.6, 0xc68b59, 45, 'wood');
      }
    }

    // B) 14 Barris Metálicos / Tambores Coloridos em 4 grupos
    const barrelClusters = [
      [-788, 226, 4],
      [-756, 226, 4],
      [-788, 342, 3],
      [-756, 342, 3],
    ];
    let bIdx = 0;
    for (const [bx, bz, cnt] of barrelClusters) {
      for (let i = 0; i < cnt; i++) {
        const ang = (i / cnt) * Math.PI * 2;
        const m = new THREE.Mesh(barrelGeo, barrelMats[bIdx % barrelMats.length]);
        addProp('barrel', m, bx + Math.cos(ang) * 1.4, floorY + 0.71, bz + Math.sin(ang) * 1.4, 1.55, floorY - 0.5, floorY + 2.8, barrelCols[bIdx % barrelCols.length], 55, 'metal');
        bIdx++;
      }
    }

    // C) 10 Barreiras Plásticas / Cavaletes de Pista (sem bloquear Portões Leste/Oeste!)
    const barrierCoords = [
      [-792, 214, 0], [-772, 214, 0], [-752, 214, 0],
      [-792, 348, 0], [-772, 348, 0], [-752, 348, 0],
      [-826, 240, Math.PI / 2], [-826, 322, Math.PI / 2],
      [-718, 240, Math.PI / 2], [-718, 336, Math.PI / 2],
    ];
    for (let i = 0; i < barrierCoords.length; i++) {
      const [bx, bz, ry] = barrierCoords[i];
      const bg = new THREE.Group();
      const body = new THREE.Mesh(barrierGeo, i % 2 === 0 ? barrierMatA : barrierMatB);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.07, 0.58), i % 2 === 0 ? barrierMatB : barrierMatA);
      bg.add(body, stripe);
      bg.rotation.y = ry;
      addProp('barrier', bg, bx, floorY + 0.52, bz, 2.1, floorY - 0.5, floorY + 2.6, this.isNeon ? 0xff2a85 : 0xef4444, 60, 'plastic');
    }

    // D) 16 Cones em 4 fileiras de 4 ao longo das faixas internas
    const coneRows = [
      [-756, 248], [-788, 248],
      [-756, 304], [-788, 304],
    ];
    for (const [rx, rz0] of coneRows) {
      for (let k = 0; k < 4; k++) {
        const m = new THREE.Mesh(coneGeo, coneMat);
        addProp('cone', m, rx, floorY + 0.52, rz0 + k * 4.0, 1.45, floorY - 0.5, floorY + 2.4, this.isNeon ? 0x00f5ff : 0xff6b00, 30, 'plastic');
      }
    }

    // E) 4 Painéis/Muros de Espuma ("Alvo de Salto") logo após as rampas principais — quebram no ar!
    const foamSpots = [
      [-772, 260], // após a rampa central Norte (-772, 276)
      [-740, 280], // após a rampa Leste (-740, 295)
      [-804, 280], // após a rampa Oeste (-804, 295)
      [-772, 314], // após a rampa Sul (-772, 328)
    ];
    for (const [fx, fz] of foamSpots) {
      const fg = new THREE.Group();
      const panel = new THREE.Mesh(foamGeo, foamMat);
      panel.position.y = 2.65;
      const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.8, 6), postMat);
      pL.position.set(-4.1, 1.9, 0);
      const pR = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.8, 6), postMat);
      pR.position.set(4.1, 1.9, 0);
      fg.add(panel, pL, pR);
      addProp('foam_wall', fg, fx, floorY, fz, 4.3, floorY - 0.5, floorY + 7.5, this.isNeon ? 0x00f5ff : 0xffd166, 120, 'foam');
    }

    // F) 8 Cercas/Tábuas Quebráveis nos cantos internos
    const fenceSpots = [
      [-816, 250, Math.PI / 2], [-816, 312, Math.PI / 2],
      [-728, 250, Math.PI / 2], [-728, 316, Math.PI / 2],
      [-798, 218, 0], [-746, 218, 0],
      [-798, 344, 0], [-746, 344, 0],
    ];
    for (const [fx, fz, ry] of fenceSpots) {
      const fg = new THREE.Group();
      const plank1 = new THREE.Mesh(fenceGeo, fenceMat);
      plank1.position.y = 0.85;
      const plank2 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.35, 0.24), fenceMat);
      plank2.position.y = 0.3;
      fg.add(plank1, plank2);
      fg.rotation.y = ry;
      addProp('fence', fg, fx, floorY, fz, 2.5, floorY - 0.5, floorY + 2.6, 0x9c6644, 50, 'wood');
    }

    this.stats.totalProps = this.props.length;

    // 6. Pool de fragmentos 3D voando + poeira/faíscas (48 partículas reutilizáveis)
    const debGeo = new THREE.BoxGeometry(0.46, 0.28, 0.52);
    for (let i = 0; i < 48; i++) {
      const mat = new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.65 });
      const mesh = new THREE.Mesh(debGeo, mat);
      mesh.visible = false;
      g.add(mesh);
      this.debris.push({
        mesh, mat,
        vx: 0, vy: 0, vz: 0,
        rx: 0, ry: 0,
        life: 0, maxLife: 1,
      });
    }

    scene.add(g);
  }

  _redrawScoreboard() {
    const ctx = this.boardCtx;
    if (!ctx) return;
    const isNeon = this.isNeon;
    ctx.fillStyle = isNeon ? '#070b1e' : '#0f172a';
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = isNeon ? '#00f5ff' : '#ffbe0b';
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, 502, 182);

    ctx.fillStyle = isNeon ? '#ff2a85' : '#ff6b35';
    ctx.font = '900 28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isNeon ? 'ARENA CYBER MONSTER' : 'ARENA MONSTER SOLARA', 256, 44);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 34px system-ui, sans-serif';
    ctx.fillText('PONTOS: ' + this.stats.score, 256, 98);

    ctx.fillStyle = isNeon ? '#00f5ff' : '#ffd166';
    ctx.font = '700 24px system-ui, sans-serif';
    const comboTxt = this.stats.combo > 1 ? ' · COMBO x' + this.stats.combo + '!' : '';
    ctx.fillText('QUEBRADOS: ' + this.stats.brokenCount + comboTxt, 256, 146);

    if (this.boardTex) this.boardTex.needsUpdate = true;
    this.boardDirty = false;
  }

  _spawnDebris(x, y, z, colorHex, vxBase, vzBase, count = 7) {
    for (let k = 0; k < count; k++) {
      const d = this.debris[this.debrisIdx];
      this.debrisIdx = (this.debrisIdx + 1) % this.debris.length;
      d.life = d.maxLife = 0.85 + Math.random() * 0.65;
      d.vx = vxBase * 0.35 + (Math.random() - 0.5) * 11;
      d.vy = 4.2 + Math.random() * 6.5;
      d.vz = vzBase * 0.35 + (Math.random() - 0.5) * 11;
      d.rx = (Math.random() - 0.5) * 14;
      d.ry = (Math.random() - 0.5) * 14;
      d.mat.color.setHex(colorHex);
      d.mesh.position.set(x + (Math.random() - 0.5) * 0.9, y + 0.4, z + (Math.random() - 0.5) * 0.9);
      d.mesh.scale.setScalar(0.75 + Math.random() * 0.7);
      d.mesh.visible = true;
    }
  }

  _playBreakSound(sfxType) {
    const au = this.G.audio || this.G.A;
    if (!au || !au.ok || !au.ctx || au.muted) return;
    try {