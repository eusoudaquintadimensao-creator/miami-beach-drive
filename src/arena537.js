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
      jumps: 0, epicJumps: 0, bestAir: 0, bestJumpH: 0, pyroShots: 0, cheers: 0, flashes: 0, resets: 0, messages: [], breaks: [],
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
    if (this.boardMsgT > 0 && this.boardMsg) {
      ctx.fillStyle = '#ffe066';
      ctx.font = '900 36px system-ui, sans-serif';
      ctx.fillText(this.boardMsg, 256, 150);
    } else {
      ctx.fillText('QUEBRADOS: ' + this.stats.brokenCount + comboTxt, 256, 146);
    }
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText('SALTOS: ' + (this.stats.jumps || 0) + '   ÉPICOS: ' + (this.stats.epicJumps || 0), 256, 180);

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
      const ctx = au.ctx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const metal = sfxType === 'metal' || sfxType === 'scrap';
      osc.type = metal ? 'square' : 'triangle';
      osc.frequency.setValueAtTime(metal ? 320 : 190, now);
      osc.frequency.exponentialRampToValueAtTime(metal ? 70 : 55, now + 0.2);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.16, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      const dest = au.master || au.sfx || ctx.destination;
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.26);
      if (metal) {
        // estouro curto de ruído (impacto metálico)
        const len = Math.floor(ctx.sampleRate * 0.12);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = ctx.createBufferSource(); src.buffer = buf;
        const g2 = ctx.createGain(); g2.gain.value = 0.12;
        src.connect(g2); g2.connect(dest); src.start(now);
      }
    } catch (e) { /* áudio opcional */ }
  }

  // ===================== t538: show de campeonato, plateia viva, pirotecnia, HUD =====================
  _tone(freq, dur, type = 'sine', vol = 0.08, slide = 0) {
    const au = this.G.audio;
    if (!au || !au.ok || !au.ctx || au.muted) return;
    try {
      const ctx = au.ctx, now = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, now);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), now + dur);
      g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(vol, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      o.connect(g); g.connect(au.master || au.sfx || ctx.destination); o.start(now); o.stop(now + dur + 0.02);
    } catch (e) { /* opcional */ }
  }

  _cheer(power) {
    // rugido da torcida: ruído filtrado com envelope
    const au = this.G.audio;
    if (!au || !au.ok || !au.ctx || au.muted) return;
    try {
      const ctx = au.ctx, now = ctx.currentTime;
      const dur = 1.2 + power * 1.4;
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      let lp = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; lp += 0.08 * (w - lp); d[i] = lp * 3; }
      const src = ctx.createBufferSource(); src.buffer = buf;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.7;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.05 + 0.08 * power, now + 0.25);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(bp); bp.connect(g); g.connect(au.master || au.sfx || ctx.destination);
      src.start(now);
      this.stats.cheers++;
    } catch (e) { /* opcional */ }
  }

  _mt() {
    const nov = this.G.nov;
    if (!nov || !nov.parts) return null;
    return nov.parts.monster530 || null;
  }

  _inside(x, z) {
    const { x0, x1, z0, z1 } = ARENA_SPEC;
    return x > x0 && x < x1 && z > z0 && z < z1;
  }

  _buildShow() {
    const g = this.group;
    if (!g) return;
    const { cx, cz, x0, x1, z0, z1, floorY } = ARENA_SPEC;
    this.isLow = !!(this.G.Q && this.G.Q.level === 'low');

    // --- Detalhes da pista: estrelas/marcas de campeonato, setas pintadas, logos de terra
    const c = document.createElement('canvas'); c.width = 1024; c.height = 1024;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 1024, 1024);
    const star = (sx, sy, r, col) => {
      ctx.fillStyle = col; ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? r * 0.45 : r; ctx.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill();
    };
    // manchas de terra / sulcos
    for (let i = 0; i < 90; i++) {
      const a = i * 2.399, rr = 120 + (i * 37) % 380;
      ctx.fillStyle = i % 3 ? 'rgba(70,45,25,0.18)' : 'rgba(120,85,50,0.16)';
      ctx.beginPath(); ctx.ellipse(512 + Math.cos(a) * rr, 512 + Math.sin(a) * rr, 18 + (i % 5) * 6, 7, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.ellipse(512, 512, 300, 330, 0, 0, Math.PI * 2); ctx.stroke();
    star(512, 512, 70, 'rgba(255, 80, 60, 0.55)');
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; star(512 + Math.cos(a) * 420, 512 + Math.sin(a) * 440, 26, 'rgba(255, 214, 80, 0.7)'); }
    // setas de direção pintadas
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (const [ax, ay, rot] of [[512, 190, 0], [512, 840, Math.PI], [180, 512, -Math.PI / 2], [850, 512, Math.PI / 2]]) {
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(rot);
      ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(34, 10); ctx.lineTo(14, 10); ctx.lineTo(14, 40); ctx.lineTo(-14, 40); ctx.lineTo(-14, 10); ctx.lineTo(-34, 10); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4;
    const det = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 - 8, z1 - z0 - 8), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    det.rotation.x = -Math.PI / 2; det.position.set(cx, floorY + 0.045, cz);
    g.add(det);

    // --- Rampas caprichadas: faixas laterais zebradas + setas luminosas de decolagem sobre a rampa
    const mt = this._mt();
    this.rampFx = [];
    const arrowTex = (() => {
      const a = document.createElement('canvas'); a.width = 64; a.height = 64; const k = a.getContext('2d');
      k.clearRect(0, 0, 64, 64); k.fillStyle = '#fff36b'; k.shadowColor = '#ff9d00'; k.shadowBlur = 8;
      k.beginPath(); k.moveTo(32, 4); k.lineTo(60, 36); k.lineTo(42, 36); k.lineTo(42, 60); k.lineTo(22, 60); k.lineTo(22, 36); k.lineTo(4, 36); k.closePath(); k.fill();
      return new THREE.CanvasTexture(a);
    })();
    const zebraTex = (() => {
      const a = document.createElement('canvas'); a.width = 64; a.height = 256; const k = a.getContext('2d');
      for (let i = 0; i < 8; i++) { k.fillStyle = i % 2 ? '#111827' : '#fde047'; k.fillRect(0, i * 32, 64, 32); }
      const t = new THREE.CanvasTexture(a); t.wrapT = THREE.RepeatWrapping; return t;
    })();
    const arrowMat = new THREE.MeshBasicMaterial({ map: arrowTex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const zebraMat = new THREE.MeshStandardMaterial({ map: zebraTex, roughness: 0.6 });
    if (mt && mt.ramps) {
      for (const r of mt.ramps) {
        const rg = new THREE.Group();
        const slope = Math.atan2(r.h, r.hl * 2);
        const len = Math.hypot(r.h, r.hl * 2);
        // faixas zebradas nas laterais (ao longo da inclinação)
        for (const s of [-1, 1]) {
          const strip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.5, len), zebraMat);
          strip.position.set(r.x + s * (r.hw + 0.12), floorY + r.h * 0.5, r.z);
          strip.rotation.x = -r.dirZ * slope;
          rg.add(strip);
        }
        // 2 setas luminosas sobre a superfície, apontando para a decolagem
        for (let k = 0; k < 2; k++) {
          const f = 0.3 + k * 0.35; // fração da subida
          const zz = r.z + r.dirZ * (r.hl * 2 * (f - 0.5));
          const ar = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(3.2, r.hw * 0.9), 2.4), arrowMat);
          ar.rotation.order = 'YXZ';
          ar.rotation.x = -Math.PI / 2;
          ar.rotation.z = 0;
          ar.position.set(r.x, floorY + r.h * f + 0.08, zz);
          // orientar a seta para a borda alta: dirZ<0 => aponta -z (textura aponta -y do plano = +z após rot x -90? ) 
          ar.rotation.z = r.dirZ < 0 ? Math.PI : 0;
          // inclinar com a rampa
          ar.rotateX(-r.dirZ * slope);
          rg.add(ar);
          this.rampFx.push(ar);
        }
        g.add(rg);
      }
    }

    // --- Arcos de campeonato sobre os portões (quebráveis? não: são estrutura; os arcos de show da pista sim)
    const archMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6, roughness: 0.35 });
    const archTxt = (txt, col) => makeBannerTex(txt, 'CAMPEONATO SOLARA · SHOW DE BIG TRUCK', this.isNeon, col);
    const mkArch = (ax, az, ry, txt, col) => {
      const ag = new THREE.Group();
      for (const s of [-1, 1]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 11, 8), archMat);
        p.position.set(s * 9.5, 5.5, 0); ag.add(p);
      }
      const top = new THREE.Mesh(new THREE.BoxGeometry(20, 0.7, 0.7), archMat);
      top.position.set(0, 11, 0); ag.add(top);
      const ban = new THREE.Mesh(new THREE.PlaneGeometry(19, 3.6), new THREE.MeshBasicMaterial({ map: archTxt(txt, col), side: THREE.DoubleSide }));
      ban.position.set(0, 8.8, 0); ag.add(ban);
      const lights = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }), 14);
      const m = new THREE.Matrix4();
      for (let i = 0; i < 14; i++) { m.makeTranslation(-9.5 + i * (19 / 13), 11.6, 0); lights.setMatrixAt(i, m); }
      ag.add(lights);
      this.archLights.push(lights);
      ag.position.set(ax, floorY, az); ag.rotation.y = ry;
      g.add(ag);
    };
    this.archLights = this.archLights || [];
    mkArch(x1 + 2, 300, Math.PI / 2, 'GRANDE PRÊMIO MONSTER', this.isNeon ? '#00f5ff' : '#ffd166');
    mkArch(x0 - 2, 280, Math.PI / 2, 'ARENA DOS GIGANTES', this.isNeon ? '#ff2a85' : '#ff6b35');

    // --- Arcos de show quebráveis na pista (painéis de papel/placas que estilhaçam)
    const showArchSpots = [[-756, 262, 0], [-788, 298, 0], [-772, 236, 0], [-772, 330, 0]];
    const paperCols = [0xff4d6d, 0x4cc9f0, 0xffd166, 0x80ed99];
    showArchSpots.forEach(([sx, sz, ry], i) => {
      const sg = new THREE.Group();
      const colMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
      for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.2, 0.35), colMat); p.position.set(s * 3.6, 2.1, 0); sg.add(p); }
      const top = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.3, 0.3), colMat); top.position.y = 4.2; sg.add(top);
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(6.9, 2.2), new THREE.MeshStandardMaterial({ color: paperCols[i % 4], side: THREE.DoubleSide, roughness: 0.8 }));
      sheet.position.y = 3.0; sg.add(sheet);
      const band = new THREE.Mesh(new THREE.PlaneGeometry(6.9, 0.35), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
      band.position.y = 3.0; band.position.z = 0.01; sg.add(band);
      sg.rotation.y = ry;
      this._addProp('show_arch', sg, sx, floorY, sz, 3.9, floorY - 0.5, floorY + 4.6, paperCols[i % 4], 150, 'plastic');
    });

    // --- Filas de carros-sucata esmagáveis (3 filas de 3)
    const scrapRows = [[-740, 262, 0], [-804, 300, 0], [-790, 320, Math.PI / 2]];
    const scrapCols = [0x9ca3af, 0xb45309, 0x6b7280, 0x7c3aed, 0x0f766e, 0xbe123c, 0xa16207, 0x475569, 0x94a3b8];
    let si = 0;
    for (const [rx, rz, ry] of scrapRows) {
      for (let k = -1; k <= 1; k++) {
        const cg = new THREE.Group();
        const bodyMat = new THREE.MeshStandardMaterial({ color: scrapCols[si % scrapCols.length], roughness: 0.55, metalness: 0.45 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.75, 4.2), bodyMat); body.position.y = 0.72;
        const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 1.9), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.3 })); cab.position.set(0, 1.38, -0.2);
        const hood = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 1.0), bodyMat); hood.position.set(0, 1.12, 1.5);
        cg.add(body, cab, hood);
        const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.3, 8); wheelGeo.rotateZ(Math.PI / 2);
        const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
        for (const wx of [-0.92, 0.92]) for (const wz of [-1.3, 1.3]) { const w = new THREE.Mesh(wheelGeo, wheelMat); w.position.set(wx, 0.36, wz); cg.add(w); }
        cg.rotation.y = ry;
        const p = this._addProp('scrap_car', cg, rx + (ry ? 0 : k * 2.6), floorY, rz + (ry ? k * 2.6 : 0), 2.6, floorY - 0.5, floorY + 3.2, scrapCols[si % scrapCols.length], 200, 'scrap');
        p.crush = true;
        si++;
      }
    }

    // --- Torres de fogo / pirotecnia (4 jatos junto às torres de luz + 2 nas laterais da rampa central)
    this.pyro = [];
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffa02a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    const pyroSpots = [[x0 + 9, z0 + 9], [x1 - 9, z0 + 9], [x0 + 9, z1 - 9], [x1 - 9, z1 - 9], [-779.5, 270.5], [-764.5, 270.5]];
    for (const [px, pz] of pyroSpots) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 0.8, 8), archMat);
      base.position.set(px, floorY + 0.4, pz); g.add(base);
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.9, 5.5, 8, 1, true), flameMat.clone());
      fl.position.set(px, floorY + 3.4, pz); fl.visible = false; g.add(fl);
      const core = new THREE.Mesh(new THREE.ConeGeometry(0.45, 3.6, 6, 1, true), coreMat.clone());
      core.position.set(px, floorY + 2.5, pz); fl.add(core); core.position.set(0, -0.8, 0);
      this.pyro.push({ flame: fl, t: 0 });
    }
    // faíscas e fumaça (pool de partículas em Points)
    const mkPts = (n, col, size) => {
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) pos[i * 3 + 1] = -100;
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: col, size, transparent: true, opacity: 0.9, depthWrite: false, blending: col === 0x888888 ? THREE.NormalBlending : THREE.AdditiveBlending }));
      pts.frustumCulled = false; g.add(pts);
      const arr = []; for (let i = 0; i < n; i++) arr.push({ x: 0, y: -100, z: 0, vx: 0, vy: 0, vz: 0, life: 0 });
      return { pts, arr, idx: 0 };
    };
    this.sparks = mkPts(this.isLow ? 90 : 180, 0xffd27a, 0.45);
    this.smoke = mkPts(this.isLow ? 30 : 60, 0xb8b8b8, 2.2);

    // --- Plateia melhorada: mais torcedores, variados, com braços, bandeiras e flashes
    this._buildCrowd();

    // --- HUD do show
    this._buildHud();
  }

  _addProp(type, mesh, x, y, z, radius, minY, maxY, colorHex, points, sfxType) {
    mesh.position.set(x, y, z);
    this.group.add(mesh);
    const p = { type, mesh, x, y, z, origY: y, origRotY: mesh.rotation.y, radius, minY, maxY, colorHex, points, sfxType, intact: true, respawnTimer: 0, respawnAnim: 1, crush: false, crushT: 0 };
    this.props.push(p);
    this.stats.totalProps = this.props.length;
    if (this.stats.byType[type] === undefined) this.stats.byType[type] = 0;
    return p;
  }

  _buildCrowd() {
    const g = this.group;
    const mt = this._mt();
    if (!mt || !mt.crowdData || !mt.crowdData.length) return;
    const { floorY } = ARENA_SPEC;
    // esconde a torcida antiga (poucos bonecos) e substitui pela nova, mais densa
    if (mt.crowdInst) mt.crowdInst.visible = false;
    if (mt.crowdHeadsInst) mt.crowdHeadsInst.visible = false;
    const slots = [];
    for (const s of mt.crowdData) {
      const dx = s.x - ARENA_SPEC.cx, dz = s.z - ARENA_SPEC.cz;
      const alongX = Math.abs(dz) > Math.abs(dx) - 0; // arquibancadas norte/sul se estendem em x
      const n = this.isLow ? 5 : 7;
      for (let k = 0; k < n; k++) {
        const off = (k - (n - 1) / 2) * 1.05;
        slots.push({ x: alongX ? s.x + off : s.x, z: alongX ? s.z : s.z + off, y: s.y, phase: s.phase + k * 0.9, alongX });
      }
    }
    const N = slots.length;
    this.crowd = slots;
    const bodyGeo = new THREE.BoxGeometry(0.5, 0.85, 0.34);
    const headGeo = new THREE.SphereGeometry(0.2, 6, 5);
    const armGeo = new THREE.BoxGeometry(0.13, 0.62, 0.13); armGeo.translate(0, 0.31, 0);
    const legGeo = new THREE.BoxGeometry(0.44, 0.45, 0.3);
    const mk = (geo, mat) => { const im = new THREE.InstancedMesh(geo, mat, N); im.frustumCulled = false; im.castShadow = false; g.add(im); return im; };
    this.cr = {
      body: mk(bodyGeo, new THREE.MeshStandardMaterial({ roughness: 0.7 })),
      head: mk(headGeo, new THREE.MeshStandardMaterial({ roughness: 0.8 })),
      armL: mk(armGeo, new THREE.MeshStandardMaterial({ roughness: 0.7 })),
      armR: mk(armGeo, new THREE.MeshStandardMaterial({ roughness: 0.7 })),
      legs: mk(legGeo, new THREE.MeshStandardMaterial({ roughness: 0.85 })),
    };
    const shirts = this.isNeon ? [0x00f5ff, 0xff2a85, 0xffbe0b, 0x39ff14, 0x9b5de5, 0xf8fafc, 0xff6b35] : [0xff6b35, 0x00b4d8, 0xffd166, 0x06d6a0, 0xe63946, 0xf8fafc, 0x3b82f6, 0xf472b6, 0x111827, 0xfacc15];
    const skins = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac, 0x5c3a21];
    const pants = [0x1e3a8a, 0x334155, 0x78350f, 0x111827, 0x4b5563];
    const c = new THREE.Color();
    let seed = 12345; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < N; i++) {
      const sh = shirts[Math.floor(rnd() * shirts.length)];
      c.setHex(sh); this.cr.body.setColorAt(i, c); this.cr.armL.setColorAt(i, c); this.cr.armR.setColorAt(i, c);
      c.setHex(skins[Math.floor(rnd() * skins.length)]); this.cr.head.setColorAt(i, c);
      c.setHex(pants[Math.floor(rnd() * pants.length)]); this.cr.legs.setColorAt(i, c);
      slots[i].scale = 0.9 + rnd() * 0.22;
      slots[i].wave = rnd() < 0.35;
    }
    for (const k in this.cr) if (this.cr[k].instanceColor) this.cr[k].instanceColor.needsUpdate = true;
    // bandeirinhas nas mãos de parte da torcida
    const flagSlots = slots.map((s, i) => i).filter(i => i % 6 === 2);
    this.flagIdx = flagSlots;
    const fg = new THREE.PlaneGeometry(0.55, 0.36); fg.translate(0.28, 0.62, 0);
    this.crFlags = new THREE.InstancedMesh(fg, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), flagSlots.length);
    this.crFlags.frustumCulled = false;
    flagSlots.forEach((si, j) => this.crFlags.setColorAt(j, c.setHex(shirts[(si * 3) % shirts.length])));
    g.add(this.crFlags);
    // flashes de câmera
    const FN = this.isLow ? 10 : 18;
    this.flashes = [];
    const flashGeo = new THREE.PlaneGeometry(0.9, 0.9);
    this.flashMesh = new THREE.InstancedMesh(flashGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }), FN);
    this.flashMesh.frustumCulled = false;
    for (let i = 0; i < FN; i++) this.flashes.push({ slot: Math.floor(rnd() * N), life: 0 });
    g.add(this.flashMesh);
    this.crowdHype = 0.2;
    this._animCrowd(0);
  }

  _animCrowd(t) {
    if (!this.crowd) return;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
    const mt = this._mt();
    const hype = Math.max(this.crowdHype, mt ? mt.crowdHype * 0.8 : 0);
    const N = this.crowd.length;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < N; i++) {
      const s = this.crowd[i];
      const sp = 3.0 + hype * 6.0;
      const amp = 0.08 + hype * 0.55;
      const jump = Math.max(0, Math.sin(t * sp + s.phase)) * amp;
      const k = s.scale;
      const yb = s.y + jump;
      // leve giro para a pista
      const face = s.alongX ? (s.z < ARENA_SPEC.cz ? 0 : Math.PI) : (s.x > ARENA_SPEC.cx ? -Math.PI / 2 : Math.PI / 2);
      q.setFromEuler(e.set(0, face, 0));
      sc.set(k, k, k);
      p.set(s.x, yb + 0.88 * k, s.z); m.compose(p, q, sc); this.cr.body.setMatrixAt(i, m);
      p.set(s.x, yb + 1.52 * k, s.z); m.compose(p, q, sc); this.cr.head.setMatrixAt(i, m);
      p.set(s.x, yb + 0.22 * k, s.z); m.compose(p, q, sc); this.cr.legs.setMatrixAt(i, m);
      // braços: levantados e balançando conforme o hype
      const raise = 0.5 + hype * 2.2 + (s.wave ? 0.3 : 0);
      const sway = Math.sin(t * sp * 0.8 + s.phase) * (0.15 + hype * 0.35);
      for (const [side, mesh] of [[-1, this.cr.armL], [1, this.cr.armR]]) {
        const ang = side * Math.min(2.9, raise + sway * side);
        const lq = new THREE.Quaternion().setFromEuler(e.set(0, face, ang));
        const off = new THREE.Vector3(side * 0.3 * k, 0, 0).applyQuaternion(q);
        p.set(s.x + off.x, yb + 1.15 * k, s.z + off.z);
        m.compose(p, lq, sc); mesh.setMatrixAt(i, m);
      }
    }
    for (const key in this.cr) this.cr[key].instanceMatrix.needsUpdate = true;
    if (this.crFlags) {
      this.flagIdx.forEach((si, j) => {
        const s = this.crowd[si];
        const sp = 3.0 + hype * 6.0;
        const jump = Math.max(0, Math.sin(t * sp + s.phase)) * (0.08 + hype * 0.55);
        const face = s.alongX ? (s.z < ARENA_SPEC.cz ? 0 : Math.PI) : (s.x > ARENA_SPEC.cx ? -Math.PI / 2 : Math.PI / 2);
        const ang = -Math.min(2.9, 0.5 + hype * 2.2 + Math.sin(t * sp * 0.8 + s.phase) * 0.3);
        q.setFromEuler(e.set(0, face + Math.sin(t * 5 + si) * 0.3, ang));
        const off = new THREE.Vector3(-0.3 * s.scale, 0, 0).applyQuaternion(new THREE.Quaternion().setFromEuler(e.set(0, face, 0)));
        p.set(s.x + off.x, s.y + jump + 1.15 * s.scale, s.z + off.z);
        m.compose(p, q, sc.set(1, 1, 1)); this.crFlags.setMatrixAt(j, m);
      });
      this.crFlags.instanceMatrix.needsUpdate = true;
    }
    if (this.flashMesh) {
      const cam = this.G.camera;
      this.flashes.forEach((f, i) => {
        if (f.life > 0) {
          f.life -= this._dt || 0.016;
          const s = this.crowd[f.slot];
          const sz = Math.max(0, f.life / 0.18) * (1.2 + hype);
          q.identity(); if (cam) q.copy(cam.quaternion);
          m.compose(p.set(s.x, s.y + 1.7, s.z), q, sc.set(sz, sz, sz));
          this.flashMesh.setMatrixAt(i, m);
        } else this.flashMesh.setMatrixAt(i, zero);
      });
      this.flashMesh.instanceMatrix.needsUpdate = true;
      this.flashTimer = (this.flashTimer || 0) - (this._dt || 0.016);
      if (this.flashTimer <= 0) {
        this.flashTimer = (0.25 + Math.random() * 0.6) / (0.4 + hype * 2.2);
        const f = this.flashes[Math.floor(Math.random() * this.flashes.length)];
        f.slot = Math.floor(Math.random() * N); f.life = 0.18;
        this.stats.flashes++;
      }
    }
  }

  _burstFlash() {
    if (!this.flashes || !this.crowd) return;
    for (const f of this.flashes) { f.slot = Math.floor(Math.random() * this.crowd.length); f.life = 0.2; }
  }

  _buildHud() {
    if (typeof document === 'undefined' || !document.body) return;
    const mk = (tag, css, txt) => { const d = document.createElement(tag); d.style.cssText = css; if (txt) d.textContent = txt; return d; };
    const box = mk('div', 'position:fixed;top:92px;left:50%;transform:translateX(-50%);z-index:40;pointer-events:none;display:none;flex-direction:column;align-items:center;gap:4px;font-family:system-ui,sans-serif;text-align:center;');
    box.id = 'arena538hud';
    const score = mk('div', 'background:rgba(10,15,30,.72);border:2px solid #ffd166;border-radius:12px;padding:4px 14px;color:#fff;font-weight:800;font-size:15px;letter-spacing:.5px;');
    const msg = mk('div', 'color:#ffe066;font-weight:900;font-size:40px;text-shadow:0 3px 0 #b91c1c,0 0 18px #ff9f1c;opacity:0;transition:opacity .15s,transform .15s;transform:scale(.6);');
    const btn = mk('button', 'pointer-events:auto;margin-top:2px;background:#ff6b35;color:#fff;border:0;border-radius:10px;padding:5px 12px;font-weight:800;cursor:pointer;font-size:13px;', '↺ Recompor pista');
    btn.id = 'arena538reset';
    btn.addEventListener('click', () => this.resetProps());
    // BP-19 (Big Truck): no celular em pé/deitado, placar, avisos e 'Recompor pista' ficam compactos no canto superior direito
    if (!document.getElementById('arena538css')) {
      const st = document.createElement('style'); st.id = 'arena538css';
      st.textContent =
        '@media (pointer:coarse),(max-width:900px),(max-height:500px){' +
        '#arena538hud.bt19{left:auto!important;transform:none!important;align-items:flex-end!important;text-align:right;gap:3px!important;max-width:min(210px,46vw)}' +
        '#arena538hud.bt19 .bt19score{font-size:11px!important;padding:3px 8px!important;border-width:1.5px!important;border-radius:9px!important;background:rgba(10,15,30,.55)!important;line-height:1.3;letter-spacing:.2px!important;max-width:100%;box-sizing:border-box}' +
        '#arena538hud.bt19 .bt19msg{font-size:14px!important;text-shadow:0 2px 0 #b91c1c,0 0 10px #ff9f1c!important;line-height:1.15;max-width:100%;pointer-events:auto;cursor:pointer}' +
        '#arena538hud.bt19 .bt19msg:empty{display:none}' +
        '#arena538hud.bt19 .bt19btn{font-size:10.5px!important;padding:3px 8px!important;border-radius:8px!important;margin-top:0!important;opacity:.88}' +
        '}' +
        '@media (max-height:500px){#arena538hud.bt19{max-width:min(200px,30vw)}}';
      document.head.appendChild(st);
    }
    score.classList.add('bt19score'); msg.classList.add('bt19msg'); btn.classList.add('bt19btn');
    msg.title = 'Toque para fechar';
    msg.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.hud.msgT = 0; msg.style.opacity = '0'; msg.style.transform = 'scale(.6)'; });
    box.append(score, msg, btn);
    document.body.appendChild(box);
    this.hud = { box, score, msg, btn, msgT: 0 };
  }


  _hudMobile() {
    if (typeof window === 'undefined') return false;
    try { if (window.matchMedia && window.matchMedia('(pointer:coarse)').matches) return true; } catch (e) { }
    return window.innerWidth <= 900 || window.innerHeight <= 500;
  }

  // BP-19: posiciona o HUD do show do Big Truck no canto superior direito do celular, sem cobrir outros botões/painéis
  _placeHud() {
    const hud = this.hud; if (!hud || typeof window === 'undefined') return;
    const box = hud.box;
    if (!this._hudMobile()) {
      if (box.classList.contains('bt19')) { box.classList.remove('bt19'); box.style.right = ''; box.style.top = ''; box.style.maxWidth = ''; }
      return;
    }
    box.classList.add('bt19');
    const W = window.innerWidth, H = window.innerHeight, land = W > H;
    const cs = getComputedStyle(document.documentElement);
    const sat = parseFloat(cs.getPropertyValue('--sat')) || 0, sar = parseFloat(cs.getPropertyValue('--sar')) || 0;
    const vis = (e) => { if (!e || e.hidden) return false; const c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden' || parseFloat(c.opacity) < 0.05) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
    const rects = [];
    for (const e of document.querySelectorAll('#topR, #topBar, #edgeCol, #bPause, #mapw, #eyes, #bClean, #bEye2, #bEye3, #vida489Hud, #mt530Hud, #fs544, #fs544Tip, #sair543, .solNote, #solaraHi, #note, #mt530ExitVehBtn, #mt530NitroBtn, #btns')) {
      if (box.contains(e) || !vis(e)) continue;
      const r = e.getBoundingClientRect(); if (r.width > W * 0.97 && r.height > H * 0.6) continue;
      rects.push(r);
    }
    const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
    // BP-19: reserva a altura com o aviso visível, para o HUD não crescer por cima de outro painel quando o aviso aparece
    const msg = hud.msg, msgHidden = getComputedStyle(msg).display === 'none';
    if (msgHidden) msg.style.setProperty('display', 'block', 'important');
    const maxW = land ? Math.min(200, W * 0.30) : Math.min(210, W * 0.46);
    box.style.maxWidth = Math.round(maxW) + 'px';
    const br = box.getBoundingClientRect();
    const bw = Math.min(br.width || maxW, maxW), bh = br.height || 40;
    if (msgHidden) msg.style.removeProperty('display');
    const clear = (r) => r.left >= W * 0.34 && r.right <= W && r.bottom <= H * 0.62 && !rects.some(o => hit(r, o));
    const top0 = Math.round(sat + 6);
    const rights = [Math.round(W - sar - (land ? 46 : 8))];
    const tops = [top0];
    for (const o of rects) { rights.push(Math.round(o.left - 6)); tops.push(Math.round(o.bottom + 4)); }
    let best = null;
    for (const t of tops) for (const re of rights) {
      const c = { left: re - bw, right: re, top: t, bottom: t + bh };
      if (!clear(c)) continue;
      // mais alto primeiro; empate: mais à direita
      if (!best || c.top < best.top - 1 || (Math.abs(c.top - best.top) <= 1 && c.right > best.right)) best = c;
    }
    if (!best) best = { left: W - rights[0] - bw, right: W - rights[0], top: top0, bottom: top0 + bh };
    box.style.right = Math.round(W - best.right) + 'px';
    const chosen = best.top;
    box.style.top = chosen + 'px';
  }

  _say(text, big) {
    this.boardMsg = text; this.boardMsgT = 2.6; this.boardDirty = true;
    if (!this.hud) return;
    this.hud.msg.textContent = text;
    this.hud.msg.style.fontSize = big ? '44px' : '32px';
    this._sayBig = !!big;
    this.hud.msg.style.opacity = '1'; this.hud.msg.style.transform = 'scale(1)';
    this.hud.msgT = this._hudMobile() ? 1.3 : 1.8;
    this.stats.messages.push(text);
    if (this.stats.messages.length > 30) this.stats.messages.shift();
  }

  _refreshHud() {
    if (!this.hud) return;
    const s = this.stats;
    const combo = s.combo > 1 ? '  ·  COMBO x' + s.combo : '';
    this.hud.score.textContent = '🏆 SHOW: ' + s.score + ' pts  ·  ' + s.brokenCount + '/' + s.totalProps + ' destruídos' + combo + (s.bestAir > 0 ? '  ·  ✈ ' + s.bestAir.toFixed(1) + 's no ar' : '');
  }

  resetProps() {
    for (const p of this.props) {
      p.intact = true; p.respawnTimer = 0; p.respawnAnim = 1; p.crushT = 0;
      p.mesh.visible = true; p.mesh.position.set(p.x, p.origY, p.z); p.mesh.rotation.set(0, p.origRotY, 0); p.mesh.scale.set(1, 1, 1);
    }
    this.stats.resets++;
    this._say('PISTA RECOMPOSTA!', false);
  }

  _breakProp(p, vx, vz, byTruck) {
    if (!p.intact) return;
    p.intact = false;
    p.respawnTimer = 14;
    const s = this.stats;
    s.combo = s.comboTimer > 0 ? s.combo + 1 : 1;
    s.comboTimer = 3.5;
    s.bestCombo = Math.max(s.bestCombo, s.combo);
    const mult = Math.min(5, s.combo);
    const gained = p.points * mult;
    s.score += gained;
    s.brokenCount++;
    s.byType[p.type] = (s.byType[p.type] || 0) + 1;
    s.lastGain = gained;
    if (p.crush) {
      // carro-sucata: amassa e cospe peças
      p.crushT = 1.2;
      p.mesh.scale.set(1.15, 0.28, 1.08);
      p.mesh.position.y = p.origY;
      this._spawnDebris(p.x, p.origY + 1.0, p.z, p.colorHex, vx, vz, 9);
      this._spawnDebris(p.x, p.origY + 1.0, p.z, 0x111111, vx, vz, 3);
    } else {
      p.mesh.visible = false;
      this._spawnDebris(p.x, p.origY + 0.6, p.z, p.colorHex, vx, vz, p.type === 'show_arch' || p.type === 'foam_wall' ? 12 : 7);
    }
    this._spawnFx(this.sparks, p.x, p.origY + 0.8, p.z, 8, 5);
    this._playBreakSound(p.sfxType);
    this._burstFlash();
    this.crowdHype = 1;
    const mt = this._mt(); if (mt) mt.crowdHype = 1;
    if (s.combo >= 3) this._cheer(0.7); else if (p.crush || p.type === 'show_arch') this._cheer(0.45);
    const label = p.crush ? 'ESMAGOU!' : p.type === 'show_arch' ? 'ARCO DESTRUÍDO!' : 'QUEBROU!';
    this._say(s.combo >= 3 ? label + '  COMBO x' + s.combo + '  +' + gained : label + '  +' + gained, p.crush);
    this.boardDirty = true;
    s.breaks.push({ type: p.type, x: +p.x.toFixed(1), z: +p.z.toFixed(1), byTruck: !!byTruck, gained });
    if (s.breaks.length > 40) s.breaks.shift();
  }

  _spawnFx(pool, x, y, z, count, up) {
    if (!pool) return;
    for (let k = 0; k < count; k++) {
      const a = pool.arr[pool.idx]; pool.idx = (pool.idx + 1) % pool.arr.length;
      a.x = x; a.y = y; a.z = z;
      a.vx = (Math.random() - 0.5) * 6; a.vy = up * (0.5 + Math.random()); a.vz = (Math.random() - 0.5) * 6;
      a.life = 0.6 + Math.random() * 0.6;
    }
  }

  _stepFx(pool, dt, grav) {
    if (!pool) return;
    const pos = pool.pts.geometry.attributes.position;
    let alive = 0;
    pool.arr.forEach((a, i) => {
      if (a.life > 0) {
        a.life -= dt; a.vy -= grav * dt;
        a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt;
        pos.setXYZ(i, a.x, a.y, a.z); alive++;
      } else pos.setXYZ(i, 0, -100, 0);
    });
    pos.needsUpdate = true;
    pool.alive = alive;
  }

  _firePyro() {
    if (!this.pyro) return;
    for (const j of this.pyro) j.t = 1.6;
    for (const j of this.pyro) {
      this._spawnFx(this.sparks, j.flame.position.x, j.flame.position.y + 2, j.flame.position.z, 6, 9);
      this._spawnFx(this.smoke, j.flame.position.x, j.flame.position.y + 3, j.flame.position.z, 2, 2);
    }
    this._tone(90, 0.9, 'sawtooth', 0.09, 60);
    this.stats.pyroShots++;
  }

  _onJump(air, height, isTruck) {
    const s = this.stats;
    const big = air > 0.9 || height > 3.2;
    const pts = Math.round(air * 250 + height * 60) * (isTruck ? 1 : 1);
    s.score += pts;
    s.jumps++;
    s.bestAir = Math.max(s.bestAir, air);
    s.bestJumpH = Math.max(s.bestJumpH, height);
    if (big) {
      s.epicJumps++;
      this._say(air > 1.6 ? 'SALTO INSANO!  +' + pts : 'SALTO ÉPICO!  +' + pts, true);
      this._firePyro();
      this._burstFlash();
      this._cheer(Math.min(1, air));
      this.crowdHype = 1;
      const mt = this._mt(); if (mt) mt.crowdHype = 1;
    } else {
      this._say('BOM SALTO!  +' + pts, false);
      this.crowdHype = Math.max(this.crowdHype, 0.6);
    }
    this.boardDirty = true;
  }

  _trackJumps(dt) {
    const G = this.G;
    const mt = this._mt();
    const list = [];
    if (mt && mt.activeTruck) { const t = mt.activeTruck; list.push({ key: 'truck', x: t.x, y: t.y, z: t.z, air: !!t.airborne, truck: true }); }
    const car = G.player && G.player.vehicle;
    if (car && !car.spec?.boat && !car.spec?.air) list.push({ key: 'car', x: car.x, y: car.y, z: car.z, air: car.y > (this._groundRef(car.x, car.z) + 0.45), truck: false });
    this._js = this._js || {};
    for (const v of list) {
      const st = this._js[v.key] || (this._js[v.key] = { air: false, t: 0, maxY: 0, wasIn: false });
      const inside = this._inside(v.x, v.z);
      if (v.air && inside && !st.air) {
        st.air = true; st.t = 0; st.maxY = v.y;
        // t538: jatos de fogo já na decolagem do Big Truck
        if (v.truck && v.y > ARENA_SPEC.floorY + 1.2) { this._firePyro(); this._burstFlash(); this.crowdHype = 1; }
      }
      if (st.air) {
        st.t += dt; st.maxY = Math.max(st.maxY, v.y);
        if (!v.air || !inside || st.t > 6) {
          st.air = false;
          if (st.t > 0.35 && st.maxY > ARENA_SPEC.floorY + 1.6) this._onJump(st.t, st.maxY - ARENA_SPEC.floorY, v.truck);
        }
      }
    }
  }

  _groundRef(x, z) {
    try { if (typeof this.G.surfaceY === 'function') return this.G.surfaceY(x, z) || 0; } catch (e) { /* */ }
    return ARENA_SPEC.floorY;
  }

  _hitProps() {
    const G = this.G;
    const mt = this._mt();
    const hits = [];
    if (mt && mt.activeTruck) { const t = mt.activeTruck; hits.push({ x: t.x, y: t.y, z: t.z, r: 2.6, vx: Math.sin(t.h || 0) * (t.speed || 0) * -1, vz: Math.cos(t.h || 0) * (t.speed || 0) * -1, truck: true, spd: Math.abs(t.speed || 0) }); }
    const car = G.player && G.player.vehicle;
    if (car && !car.spec?.boat && !car.spec?.air) hits.push({ x: car.x, y: car.y, z: car.z, r: 1.7, vx: car.vx || 0, vz: car.vz || 0, truck: false, spd: Math.hypot(car.vx || 0, car.vz || 0) });
    // a pé também pode empurrar? não.
    for (const v of hits) {
      if (!this._inside(v.x, v.z)) continue;
      for (const p of this.props) {
        if (!p.intact) continue;
        const dx = v.x - p.x, dz = v.z - p.z;
        const rr = p.radius + v.r * 0.55;
        if (dx * dx + dz * dz > rr * rr) continue;
        if (v.y > p.maxY || v.y + 3.2 < p.minY) continue;
        // painéis de espuma no ar também quebram se o veículo passar por baixo/através
        this._breakProp(p, v.vx, v.vz, v.truck);
      }
    }
  }

  update(dt, t, camera) {
    if (!this.group) return;
    const G0 = this.G;
    if (!this._showBuilt) {
      if (G0 && G0._tryBuild && !G0._tryBuild()) return;
      this._showBuilt = true;
      try { this._buildShow(); } catch (e) { this.stats.showErr = String(e && e.message || e); console.warn('arena538 show', e); }
    }
    const camP = (camera && camera.position) || (G0 && G0.player);
    if (camP) { const acx = (ARENA_SPEC.x0 + ARENA_SPEC.x1) * 0.5, acz = (ARENA_SPEC.z0 + ARENA_SPEC.z1) * 0.5; const dA = Math.hypot(camP.x - acx, camP.z - acz); this.group.visible = dA < 380; if (!this.group.visible) { if (this.hud) this.hud.box.style.display = 'none'; return; } }
    dt = Math.min(dt || 0.016, 0.1);
    this._dt = dt;
    this.time = (this.time || 0) + dt;
    const tt = this.time;
    const G = this.G;
    const px = G.player ? G.player.x : 0, pz = G.player ? G.player.z : 0;
    const near = px > ARENA_SPEC.x0 - 60 && px < ARENA_SPEC.x1 + 60 && pz > ARENA_SPEC.z0 - 60 && pz < ARENA_SPEC.z1 + 60;
    const insideAny = this._inside(px, pz) || !!(this._mt() && this._mt().activeTruck && this._inside(this._mt().activeTruck.x, this._mt().activeTruck.z));
    if (this.hud) { this.hud.box.style.display = insideAny ? 'flex' : 'none'; if (insideAny) this._placeHud(); }

    // props: respawn e animações
    for (const p of this.props) {
      if (p.intact) continue;
      p.respawnTimer -= dt;
      if (p.crush && p.crushT > 0) {
        p.crushT -= dt;
        if (p.crushT <= 0) p.mesh.visible = false;
      }
      if (p.respawnTimer <= 0) {
        p.intact = true; p.mesh.visible = true; p.crushT = 0;
        p.mesh.scale.set(1, 1, 1); p.mesh.rotation.set(0, p.origRotY, 0);
        p.respawnAnim = 0;
      }
    }
    for (const p of this.props) {
      if (p.intact && p.respawnAnim < 1) {
        p.respawnAnim = Math.min(1, p.respawnAnim + dt * 2.2);
        const k = p.respawnAnim;
        p.mesh.scale.set(k, k, k);
        p.mesh.position.y = p.origY;
      }
    }
    if (this.stats.comboTimer > 0) { this.stats.comboTimer -= dt; if (this.stats.comboTimer <= 0) { this.stats.combo = 0; this.boardDirty = true; } }

    this._hitProps();
    this._trackJumps(dt);

    // destroços
    for (const d of this.debris) {
      if (d.life <= 0) continue;
      d.life -= dt;
      d.vy -= 18 * dt;
      d.mesh.position.x += d.vx * dt; d.mesh.position.y += d.vy * dt; d.mesh.position.z += d.vz * dt;
      d.mesh.rotation.x += d.rx * dt; d.mesh.rotation.y += d.ry * dt;
      if (d.mesh.position.y < ARENA_SPEC.floorY + 0.12) { d.mesh.position.y = ARENA_SPEC.floorY + 0.12; d.vy *= -0.35; d.vx *= 0.7; d.vz *= 0.7; }
      if (d.life <= 0) d.mesh.visible = false;
      else if (d.life < 0.3) d.mesh.scale.setScalar(Math.max(0.05, d.life / 0.3));
    }
    this._stepFx(this.sparks, dt, 9);
    this._stepFx(this.smoke, dt, -0.6);

    if (!near) return;

    // pirotecnia
    if (this.pyro) for (const j of this.pyro) {
      if (j.t > 0) {
        j.t -= dt; j.flame.visible = true;
        const f = 0.8 + Math.random() * 0.5;
        j.flame.scale.set(f, Math.min(1.4, 0.4 + j.t), f);
        if (Math.random() < dt * 12) this._spawnFx(this.sparks, j.flame.position.x, j.flame.position.y + 2, j.flame.position.z, 1, 7);
      } else j.flame.visible = false;
    }
    // setas das rampas pulsando
    if (this.rampFx) { const o = 0.6 + 0.4 * Math.sin(tt * 5); for (const a of this.rampFx) a.material.opacity = o; }
    if (this.archLights) for (const L of this.archLights) L.material.color.setHSL((tt * 0.3) % 1, 0.2, 0.6 + 0.35 * Math.abs(Math.sin(tt * 6)));
    // feixes varrendo
    for (let i = 0; i < this.lights.length; i++) { const b = this.lights[i]; b.rotation.z = Math.sin(tt * 0.6 + i * 1.5) * 0.35; b.material.opacity = (this.isNeon ? 0.13 : 0.1) + this.crowdHype * 0.06; }
    for (let i = 0; i < this.pennants.length; i++) this.pennants[i].rotation.y = Math.sin(tt * 2 + i) * 0.35;

    this.crowdHype = Math.max(0.15, this.crowdHype - dt * 0.22);
    this._animCrowd(tt);

    // telão
    if (this.boardMsgT > 0) { this.boardMsgT -= dt; if (this.boardMsgT <= 0) this.boardDirty = true; }
    this._boardTick = (this._boardTick || 0) + dt;
    if (this.boardDirty || this._boardTick > 0.5) { this._boardTick = 0; this._redrawScoreboard(); this._refreshHud(); }
    if (this.hud && this.hud.msgT > 0) { this.hud.msgT -= dt; if (this.hud.msgT <= 0) { this.hud.msg.style.opacity = '0'; this.hud.msg.style.transform = 'scale(.6)'; } }
  }
}
