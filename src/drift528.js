// t528: +10 Corridas de Drift Únicas na Cidade (sem repetição, nos melhores locais de drift),
// sistema real de ângulo de derrapagem (slip angle), combo/multiplicador 1x-5x, zonas luminosas de clipping point,
// fumaça de pneu, marcas/rastros luminosos de derrapagem, som WebAudio proporcional ao ângulo,
// botão dedicado de Freio de Mão/Drift (Espaço / touch), 3 rivais IA derrapando juntos,
// saída livre da pista + mecanismo auto-ajustável anti-trava, app no celular e portais 3D.
// Lazy-load via t483.js — zero KB no download inicial. 100% DOM API (zero innerHTML / eval / Function).
import * as THREE from 'three';
import { HOOKS, baseGroundY, surfaceY } from './world.js';
import { Vehicle, SPECS } from './vehicles.js';
import { clamp, lerp, angDiff } from './util.js';

// ---- Utilitários puros (FNV-1a anti-adulteração + DOM seguro)
function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function makeEl(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = String(text);
  return el;
}

const MEDAL_RANK = { none: 0, bronze: 1, silver: 2, gold: 3 };
const MEDAL_ICON = { none: '—', bronze: '🥉', silver: '🥈', gold: '🥇' };

// ---- 10 Corridas de Drift Únicas nos Melhores Spots da Cidade (sem repetição de início ou traçado)
// Todas as rotas seguem estritamente a malha viária pavimentada real (world.js):
// Leste: x ∈ {60, 180, 300}, Oeste: x ∈ {-660, -540, -420, -300}, Ruas z ∈ {-600..600 passo 150},
// Pontes sobre a Baía: z = -450 (Ponte Norte) e z = 450 (Ponte Sul) entre x = -300 e x = 60.
function buildDriftDefs() {
  const raw = [
    {
      id: 'drift01',
      name: 'Curva da Orla Sul',
      neonName: 'Drift Holofote Sul',
      zone: 'Orla Sul & Farol',
      neonZone: 'Orla Neon Sul',
      color: 0xff6b35, hex: '#ff6b35',
      prize: 420,
      laps: 2,
      targets: { bronze: 2200, silver: 4200, gold: 6800 },
      desc: 'Sequência técnica de 8 curvas de 90° à beira-mar perto do Farol, ideal para encadear combos.',
      pts: [[300,450],[300,600],[180,600],[180,450],[60,450],[60,300],[180,300],[180,150],[300,150]],
    },
    {
      id: 'drift02',
      name: 'Serpentina Beira-Mar Norte',
      neonName: 'Serpentina Antenas Norte',
      zone: 'Orla Norte & Píer',
      neonZone: 'Setor Antenas Norte',
      color: 0x00d4ff, hex: '#00d4ff',
      prize: 440,
      laps: 2,
      targets: { bronze: 2300, silver: 4400, gold: 7000 },
      desc: 'Curvas rápidas ao longo da Ocean Drive Norte passando pelo Píer com zonas de clipping amplas.',
      pts: [[300,-450],[300,-600],[180,-600],[180,-450],[60,-450],[60,-300],[180,-300],[180,-150],[300,-150]],
    },
    {
      id: 'drift03',
      name: 'Rotatória da Marina & Baía',
      neonName: 'Anel do Canal Cyber',
      zone: 'Marina & Parque',
      neonZone: 'Canal Cyber',
      color: 0x06d6a0, hex: '#06d6a0',
      prize: 450,
      laps: 2,
      targets: { bronze: 2400, silver: 4600, gold: 7400 },
      desc: 'Traçado ritmado em frente à Marina e ao Parque Central com transições rápidas esquerda-direita.',
      pts: [[-300,0],[-300,150],[-420,150],[-420,0],[-540,0],[-540,-150],[-420,-150],[-420,-300],[-300,-300]],
    },
    {
      id: 'drift04',
      name: 'Zig-Zag do Centro Financeiro',
      neonName: 'Zig-Zag Distrito Core',
      zone: 'Centro Financeiro',
      neonZone: 'Distrito Core',
      color: 0xf72585, hex: '#f72585',
      prize: 480,
      laps: 2,
      targets: { bronze: 2800, silver: 5200, gold: 8200 },
      desc: 'Escadaria de 10 curvas fechadas entre os arranha-céus do Centro com eco de pneu cantando.',
      pts: [[-420,-450],[-540,-450],[-540,-300],[-660,-300],[-660,-150],[-540,-150],[-540,0],[-420,0],[-420,-150],[-300,-150],[-300,-450]],
    },
    {
      id: 'drift05',
      name: 'Curvas da Ponte da Baía',
      neonName: 'Circuito Ponte Violeta',
      zone: 'Pontes & Baía',
      neonZone: 'Viaduto Violeta',
      color: 0xffbe0b, hex: '#ffbe0b',
      prize: 520,
      laps: 1,
      targets: { bronze: 2600, silver: 5000, gold: 8000 },
      desc: 'Drift em alta velocidade cruzando as duas pontes sobre a baía com saídas largas nas cabeceiras.',
      pts: [[60,450],[-300,450],[-300,600],[-420,600],[-420,300],[-300,300],[-300,-450],[60,-450],[60,0],[180,0],[180,450]],
    },
    {
      id: 'drift06',
      name: 'Circuito do Porto & Brickell',
      neonName: 'Circuito Cais Nexus',
      zone: 'Porto & Brickell Sul',
      neonZone: 'Cais Nexus Sul',
      color: 0x3a86ff, hex: '#3a86ff',
      prize: 500,
      laps: 2,
      targets: { bronze: 3000, silver: 5600, gold: 8800 },
      desc: 'Doze curvas técnicas contornando a Mega Garagem e o setor portuário sul para combos 5x.',
      pts: [[-540,300],[-660,300],[-660,600],[-540,600],[-540,450],[-420,450],[-420,600],[-300,600],[-300,300],[-420,300],[-420,150],[-540,150]],
    },
    {
      id: 'drift07',
      name: 'S-Curves da Mega Torre 2088',
      neonName: 'S-Curves Torre Nexus',
      zone: 'Mega Torre 2088',
      neonZone: 'Torre Nexus 2088',
      color: 0x8338ec, hex: '#8338ec',
      prize: 510,
      laps: 2,
      targets: { bronze: 2600, silver: 4900, gold: 7800 },
      desc: 'Esplanada norte aos pés da Mega Torre Ondulada de 582 m com curvas em S velozes.',
      pts: [[-300,-600],[-660,-600],[-660,-450],[-540,-450],[-540,-300],[-420,-300],[-420,-450],[-300,-450]],
    },
    {
      id: 'drift08',
      name: 'Anel do Parque das Palmeiras',
      neonName: 'Anel Parque Sintético',
      zone: 'Orla Central',
      neonZone: 'Setor Sintético',
      color: 0x2ec4b6, hex: '#2ec4b6',
      prize: 460,
      laps: 2,
      targets: { bronze: 2300, silver: 4300, gold: 6900 },
      desc: 'Anel fluido no coração da ilha entre Ocean Drive e Av. Collins com ritmo constante.',
      pts: [[180,-150],[300,-150],[300,150],[180,150],[180,300],[60,300],[60,0],[180,0]],
    },
    {
      id: 'drift09',
      name: 'Espiral do Viaduto Norte',
      neonName: 'Espiral Viaduto Cyber',
      zone: 'Viaduto Norte',
      neonZone: 'Viaduto Cyber',
      color: 0xfb5607, hex: '#fb5607',
      prize: 560,
      laps: 1,
      targets: { bronze: 2900, silver: 5500, gold: 8900 },
      desc: 'Largada na cabeceira da Ponte Norte, espiral pelo Centro Norte e retorno pela Ponte Sul.',
      pts: [[60,-450],[-300,-450],[-300,-600],[-420,-600],[-420,-300],[-300,-300],[-300,450],[60,450],[60,150],[180,150],[180,-150],[60,-150]],
    },
    {
      id: 'drift10',
      name: 'Grande Circuito Drift Noturno Solara 2088',
      neonName: 'Grande Circuito Drift Nexus 2088',
      zone: 'Grande Circuito 2088',
      neonZone: 'Circuito Nexus 2088',
      color: 0xff006e, hex: '#ff006e',
      prize: 720,
      laps: 1,
      targets: { bronze: 3500, silver: 6600, gold: 10500 },
      desc: 'A grande final de drift cruzando toda a cidade: Orla, Ponte Sul, Brickell, Mega Torre e Ponte Norte.',
      pts: [[300,0],[300,450],[-300,450],[-300,600],[-660,600],[-660,-600],[-300,-600],[-300,-450],[60,-450],[60,-600],[300,-600]],
    },
  ];

  return raw.map((d, idx) => {
    let loopDist = 0;
    const n = d.pts.length;
    for (let i = 0; i < n; i++) {
      const a = d.pts[i], b = d.pts[(i + 1) % n];
      loopDist += Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
    const totalDist = Math.round(loopDist * d.laps);
    const estSec = clamp(Math.round(totalDist / 28), 75, 210);
    return {
      ...d,
      index: idx,
      num: idx + 1,
      loopDist: Math.round(loopDist),
      totalDist,
      estSec,
      startX: d.pts[0][0],
      startZ: d.pts[0][1],
    };
  });
}

export const DRIFT_RACES = buildDriftDefs();

// ---- 5 Portais 3D de Drift nos principais spots da cidade (fora da faixa central)
const DRIFT_PORTALS = [
  { id: 'dp_orla_s', x: 313,  z: 450,  h: -Math.PI / 2, label: 'Drift Orla Sul',     neonLabel: 'Drift Holofote Sul', defaultRace: 0 },
  { id: 'dp_orla_n', x: 313,  z: -450, h: -Math.PI / 2, label: 'Drift Beira-Mar N',  neonLabel: 'Drift Antenas N',    defaultRace: 1 },
  { id: 'dp_marina', x: -287, z: 0,    h: Math.PI / 2,  label: 'Drift Marina',       neonLabel: 'Drift Canal Cyber',  defaultRace: 2 },
  { id: 'dp_torre',  x: -287, z: -600, h: Math.PI / 2,  label: 'Drift Mega Torre',   neonLabel: 'Drift Torre Nexus',  defaultRace: 6 },
  { id: 'dp_porto',  x: -527, z: 300,  h: Math.PI / 2,  label: 'Drift Porto Sul',    neonLabel: 'Drift Cais Nexus',   defaultRace: 5 },
];

// ---- Perfis dos 3 rivais IA de Drift (100% originais e respeitosos)
const DRIFT_RIVALS = [
  { name: 'Kairo',  type: 'sport',  paint: 0xff2e88, accent: 0x00f5d4, glow: 0xff2e88, rim: 0xffd166, label: 'DRIFT01', skill: 0.92 },
  { name: 'Lia',    type: 'rc_jdm',  paint: 0x00d4ff, accent: 0xffbe0b, glow: 0x00d4ff, rim: 0xffffff, label: 'DRIFT02', skill: 0.84 },
  { name: 'Dante',  type: 'rc_muscle', paint: 0xff9f1c, accent: 0x8338ec, glow: 0xff9f1c, rim: 0x00f5d4, label: 'DRIFT03', skill: 0.78 },
  { name: 'Sora',   type: 'rc_gt',  paint: 0x8338ec, accent: 0x06d6a0, glow: 0x8338ec, rim: 0xffd166, label: 'DRIFT04', skill: 0.88 },
  { name: 'Breno',  type: 'sport',  paint: 0x06d6a0, accent: 0xff006e, glow: 0x06d6a0, rim: 0xffffff, label: 'DRIFT05', skill: 0.81 },
];

const DRIFT_SPEECH = {
  start: [
    'Pneu quente! Vamos mostrar quem domina as curvas!',
    'Fumaça no asfalto e controle total, boa corrida!',
    'Olho nas zonas luminosas de clipping para multiplicar os pontos!',
  ],
  combo: [
    'Que ângulo incrível nessa curva!',
    'Combo subindo forte, continua segurando a traseira!',
    'Drift limpo demais na zona de clipping!',
  ],
  finish: [
    'Show de controle nas curvas! Corrida memorável!',
    'Essa pista ficou marcada no asfalto!',
  ],
};

// ---- Construção de waypoints + zonas de clipping nos vértices das curvas
function buildCourseGeometry(def) {
  const pts = def.pts;
  const n = pts.length;
  const cps = [];
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const cur = pts[i];
    const next = pts[(i + 1) % n];
    const dx = next[0] - cur[0], dz = next[1] - cur[1];
    const segLen = Math.hypot(dx, dz) || 1;
    const ux = dx / segLen, uz = dz / segLen;
    const pdx = cur[0] - prev[0], pdz = cur[1] - prev[1];
    const plen = Math.hypot(pdx, pdz) || 1;
    const pux = pdx / plen, puz = pdz / plen;
    const dot = clamp(pux * ux + puz * uz, -1, 1);
    const turnRad = Math.acos(dot);
    const isCorner = turnRad > 0.35;
    // Bissetriz externa para posicionar o indicador de clipping na curva
    let bx = ux - pux, bz = uz - puz;
    const bl = Math.hypot(bx, bz) || 1;
    bx /= bl; bz /= bl;
    cps.push({
      i,
      x: cur[0],
      z: cur[1],
      ux, uz,
      h: Math.atan2(ux, uz),
      segLen,
      isCorner,
      bx, bz,
      clipR: isCorner ? 22 : 16,
    });
  }
  return cps;
}

// ---- Textura procedural de placa do portal (canvas 2D)
function makePortalSignTex(title, sub, isNeon) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 160;
  const ctx = c.getContext('2d');
  const gr = ctx.createLinearGradient(0, 0, 512, 160);
  if (isNeon) {
    gr.addColorStop(0, '#0a0824');
    gr.addColorStop(0.5, '#1d0d42');
    gr.addColorStop(1, '#091f38');
  } else {
    gr.addColorStop(0, '#0f172a');
    gr.addColorStop(0.5, '#1e293b');
    gr.addColorStop(1, '#0c2438');
  }
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = isNeon ? '#29f0ff' : '#ffd166';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 148);
  ctx.fillStyle = isNeon ? '#ff4fb8' : '#ff6b35';
  ctx.font = '900 38px system-ui,sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 74);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 24px system-ui,sans-serif';
  ctx.fillText(sub, 256, 122);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Drift528 {
  constructor(G) {
    this.G = G;
    this.isNeon = /neon/i.test(document.title || '') || String(G.SAVE_KEY || '').startsWith('nd');
    this.keyPrefix = this.isNeon ? 'nd' : 'mbd';
    this.storeKey = this.keyPrefix + '-drift528-v1';

    this.root = new THREE.Group();
    this.root.name = 'drift528';
    G.scene.add(this.root);

    this.raceGroup = new THREE.Group();
    this.raceGroup.name = 'drift528Race';
    this.root.add(this.raceGroup);

    this.fxGroup = new THREE.Group();
    this.fxGroup.name = 'drift528Fx';
    this.root.add(this.fxGroup);

    this.progress = this._loadProgress();
    this.race = null;
    this.menuOpen = false;
    this.filterMode = 'all';
    this.nearPortal = null;
    this._driftBtnDown = false;
    this._spaceDown = false;
    this._shotCam = null;

    // Telemetria para HUD e verificação
    this.stats = {
      screechPlays: 0,
      chimePlays: 0,
      smokeSpawned: 0,
      skidsSpawned: 0,
      autoAdjusts: 0,
      clippingHits: 0,
    };

    // Pools leves de fumaça de pneu e marcas/rastros no asfalto
    this._smokePool = [];
    this._smokeIdx = 0;
    this._smokeT = 0;
    this._skidPool = [];
    this._skidIdx = 0;
    this._skidT = 0;

    // Sintetizador WebAudio dedicado de pneu cantando
    this._audioNodes = null;
    this._screechActive = false;

    this.portals = [];
    this._buildPortals();
    this._initFxPools();
    this._buildUI();
    this._hookPhone();
    this._hookMap();
    this._hookKeys();
  }

  // ---- Nome localizado para Solara Bay vs Neon Distrito
  raceName(def) {
    return this.isNeon && def.neonName ? def.neonName : def.name;
  }

  raceZone(def) {
    return this.isNeon && def.neonZone ? def.neonZone : def.zone;
  }

  // ---- Persistência com checksum FNV-1a anti-adulteração (medalhas nunca regridem)
  _sign(results) {
    const keys = Object.keys(results).sort();
    const core = keys.map(k => {
      const r = results[k] || {};
      return k + ':' + (r.medal || 'none') + ':' + (r.bestScore || 0) + ':' + (r.runs || 0);
    }).join('|');
    return fnv1a('drift528::' + this.keyPrefix + '::' + core);
  }

  _loadProgress() {
    try {
      const raw = localStorage.getItem(this.storeKey);
      if (!raw) return { results: {}, totalPoints: 0, tamperRejected: false };
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !parsed.results || typeof parsed.sig !== 'string') {
        return { results: {}, totalPoints: 0, tamperRejected: true };
      }
      if (parsed.sig !== this._sign(parsed.results)) {
        return { results: {}, totalPoints: 0, tamperRejected: true };
      }
      return {
        results: parsed.results,
        totalPoints: Number(parsed.totalPoints) || 0,
        tamperRejected: false,
      };
    } catch (e) {
      return { results: {}, totalPoints: 0, tamperRejected: true };
    }
  }

  _saveProgress() {
    try {
      const payload = {
        v: 1,
        results: this.progress.results,
        totalPoints: this.progress.totalPoints || 0,
        sig: this._sign(this.progress.results),
      };
      localStorage.setItem(this.storeKey, JSON.stringify(payload));
    } catch (e) {}
  }

  recordResult(raceId, score, def) {
    const prev = this.progress.results[raceId] || { medal: 'none', bestScore: 0, runs: 0 };
    const s = Math.max(0, Math.round(score || 0));
    const t = def.targets;
    const earned = s >= t.gold ? 'gold' : s >= t.silver ? 'silver' : s >= t.bronze ? 'bronze' : 'none';
    const bestMedal = MEDAL_RANK[earned] > MEDAL_RANK[prev.medal || 'none'] ? earned : (prev.medal || 'none');
    const bestScore = Math.max(prev.bestScore || 0, s);
    this.progress.results[raceId] = { medal: bestMedal, bestScore, runs: (prev.runs || 0) + 1 };
    this.progress.totalPoints = (this.progress.totalPoints || 0) + s;
    this._saveProgress();
    return { earned, record: this.progress.results[raceId] };
  }

  getSummary() {
    let completed = 0, gold = 0, silver = 0, bronze = 0;
    for (const d of DRIFT_RACES) {
      const r = this.progress.results[d.id];
      if (r && r.medal && r.medal !== 'none') {
        completed++;
        if (r.medal === 'gold') gold++;
        else if (r.medal === 'silver') silver++;
        else if (r.medal === 'bronze') bronze++;
      }
    }
    return { total: DRIFT_RACES.length, completed, gold, silver, bronze, totalPoints: this.progress.totalPoints || 0 };
  }

  // ---- Portais 3D nos principais spots de drift da cidade
  _buildPortals() {
    const accent = this.isNeon ? 0xff4fb8 : 0xff6b35;
    const sec = this.isNeon ? 0x29f0ff : 0xffd166;
    const postGeo = new THREE.CylinderGeometry(0.24, 0.3, 5.2, 10);
    const ringGeo = new THREE.TorusGeometry(2.3, 0.16, 10, 28);
    const padGeo = new THREE.RingGeometry(2.0, 3.2, 24);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.3 });
    const ringMat = new THREE.MeshBasicMaterial({ color: accent });
    const padMat = new THREE.MeshBasicMaterial({ color: sec, side: THREE.DoubleSide, transparent: true, opacity: 0.72 });

    for (const sp of DRIFT_PORTALS) {
      const g = new THREE.Group();
      const y = baseGroundY(sp.x, sp.z);
      g.position.set(sp.x, y, sp.z);
      g.rotation.y = sp.h;

      const p1 = new THREE.Mesh(postGeo, postMat); p1.position.set(-2.3, 2.6, 0); g.add(p1);
      const p2 = new THREE.Mesh(postGeo, postMat); p2.position.set(2.3, 2.6, 0); g.add(p2);

      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(0, 3.2, 0);
      g.add(ring);

      const pad = new THREE.Mesh(padGeo, padMat);
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(0, 0.08, 0);
      g.add(pad);

      const lbl = this.isNeon ? sp.neonLabel : sp.label;
      const signTex = makePortalSignTex('💨 ' + lbl, '10 CORRIDAS DE DRIFT', this.isNeon);
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(4.8, 1.5),
        new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
      );
      sign.position.set(0, 5.7, 0);
      g.add(sign);

      this.root.add(g);
      this.portals.push({ ...sp, lbl, group: g, ring, pad, y });
    }
  }

  // ---- Pools de fumaça de pneu e marcas/rastros no asfalto (zero alocação em runtime)
  _initFxPools() {
    const puffGeo = new THREE.SphereGeometry(0.55, 7, 6);
    const puffColor = this.isNeon ? 0xd8f3ff : 0xe2e8f0;
    for (let i = 0; i < 64; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: puffColor,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const m = new THREE.Mesh(puffGeo, mat);
      m.visible = false;
      this.fxGroup.add(m);
      this._smokePool.push({ mesh: m, mat, life: 0, maxLife: 0.75, vx: 0, vy: 0, vz: 0, s0: 0.5 });
    }

    const skidGeo = new THREE.PlaneGeometry(0.42, 1.55);
    skidGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 120; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: this.isNeon ? 0x29f0ff : 0x111827,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const m = new THREE.Mesh(skidGeo, mat);
      m.visible = false;
      this.fxGroup.add(m);
      this._skidPool.push({ mesh: m, mat, life: 0, maxLife: 5.5 });
    }
  }

  _spawnSmoke(x, y, z, intensity, isNeonCombo) {
    const p = this._smokePool[this._smokeIdx];
    this._smokeIdx = (this._smokeIdx + 1) % this._smokePool.length;
    p.life = p.maxLife = 0.55 + Math.random() * 0.35;
    p.s0 = 0.45 + intensity * 0.55;
    p.vx = (Math.random() - 0.5) * 1.6;
    p.vy = 1.0 + Math.random() * 1.1;
    p.vz = (Math.random() - 0.5) * 1.6;
    p.mesh.position.set(x, y + 0.32, z);
    p.mesh.scale.setScalar(p.s0);
    p.mat.color.setHex(this.isNeon ? (isNeonCombo ? 0xff4fb8 : 0x7ef2ff) : (isNeonCombo ? 0xfef3c7 : 0xe2e8f0));
    p.mat.opacity = clamp(0.32 + intensity * 0.36, 0.25, 0.72);
    p.mesh.visible = true;
    this.stats.smokeSpawned++;
  }

  _spawnSkid(x, y, z, heading, intensity, combo) {
    const s = this._skidPool[this._skidIdx];
    this._skidIdx = (this._skidIdx + 1) % this._skidPool.length;
    s.life = s.maxLife = this.isNeon ? 4.2 : 6.0;
    s.mesh.position.set(x, y + 0.06, z);
    s.mesh.rotation.y = heading;
    if (this.isNeon) {
      s.mat.color.setHex(combo >= 4 ? 0xff4fb8 : combo >= 2 ? 0x29f0ff : 0x8338ec);
      s.mat.opacity = clamp(0.45 + intensity * 0.4, 0.35, 0.85);
    } else {
      s.mat.color.setHex(combo >= 4 ? 0x7c2d12 : 0x111827);
      s.mat.opacity = clamp(0.38 + intensity * 0.35, 0.3, 0.75);
    }
    s.mesh.visible = true;
    this.stats.skidsSpawned++;
  }

  _updateFx(dt) {
    for (let i = 0; i < this._smokePool.length; i++) {
      const p = this._smokePool[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      const u = 1 - p.life / p.maxLife;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(p.s0 * (1 + u * 2.2));
      p.mat.opacity = (1 - u) * 0.55;
    }
    for (let i = 0; i < this._skidPool.length; i++) {
      const s = this._skidPool[i];
      if (s.life <= 0) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.mesh.visible = false;
        continue;
      }
      if (s.life < 1.2) s.mat.opacity = (s.life / 1.2) * 0.55;
    }
  }

  // ---- WebAudio: pneu cantando proporcional ao ângulo + sino de clipping/combo
  _updateScreechAudio(intensity, slipDeg) {
    if (!Number.isFinite(intensity)) intensity = 0;
    if (!Number.isFinite(slipDeg)) slipDeg = 0;
    const au = this.G.audio;
    if (!au || !au.ok || !au.ctx) {
      if (intensity > 0.15) {
        if (!this._screechActive) {
          this._screechActive = true;
          this.stats.screechPlays++;
        }
      } else {
        this._screechActive = false;
      }
      return;
    }
    const ctx = au.ctx;
    if (!this._audioNodes) {
      try {
        const len = Math.floor(ctx.sampleRate * 0.6);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.6;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1350;
        bp.Q.value = 6.5;
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = 920;
        const oscGain = ctx.createGain();
        oscGain.gain.value = 0.08;
        const master = ctx.createGain();
        master.gain.value = 0;
        src.connect(bp);
        bp.connect(master);
        osc.connect(oscGain);
        oscGain.connect(bp);
        master.connect(au.bus || au.master || ctx.destination);
        src.start();
        osc.start();
        this._audioNodes = { bp, osc, master };
      } catch (e) {
        return;
      }
    }
    const now = ctx.currentTime;
    const n = this._audioNodes;
    if (intensity > 0.12) {
      if (!this._screechActive) {
        this._screechActive = true;
        this.stats.screechPlays++;
      }
      const freq = clamp(1050 + slipDeg * 14, 1050, 2100);
      const gainVal = clamp(intensity * 0.14, 0.01, 0.16);
      if (Number.isFinite(now) && Number.isFinite(freq) && Number.isFinite(gainVal)) {
        n.bp.frequency.setTargetAtTime(freq, now, 0.04);
        n.osc.frequency.setTargetAtTime(freq * 0.68, now, 0.04);
        n.master.gain.setTargetAtTime(gainVal, now, 0.04);
      }
    } else {
      this._screechActive = false;
      if (Number.isFinite(now)) n.master.gain.setTargetAtTime(0, now, 0.06);
    }
  }

  _playChime(freq, dur = 0.18) {
    this.stats.chimePlays++;
    const au = this.G.audio;
    if (!au || !au.ok || !au.ctx) return;
    try {
      const ctx = au.ctx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.32, now + dur);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g);
      g.connect(au.bus || au.master || ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (e) {}
  }

  // ---- Teleporte GPS até o ponto de largada de uma corrida de drift
  goToStart(idx) {
    const def = DRIFT_RACES[idx];
    if (!def) return;
    const G = this.G;
    const cps = buildCourseGeometry(def);
    const c0 = cps[0];
    const x = c0.x, z = c0.z, y = surfaceY(x, z);
    const car = G.player.vehicle;
    if (car && !car.spec.boat && !car.spec.air) {
      car.x = x; car.z = z; car.y = y; car.h = c0.h;
      car.vx = car.vz = car.vf = 0;
      car.sync(0.016);
    }
    G.player.x = x; G.player.z = z; G.player.y = y; G.player.h = c0.h;
    G.camYaw = c0.h;
    this.closeMenu();
    if (G.ui && G.ui.toast) G.ui.toast('📍 GPS Drift: ' + this.raceName(def), 2200);
  }

  // ---- Garante um carro esportivo pronto para drift se o jogador estiver a pé ou em barco/avião
  _ensureDriftCar(x, z, h) {
    const G = this.G;
    let car = G.player.vehicle;
    if (!car || car.spec.boat || car.spec.air || car.type === 'moto') {
      // Se estiver em veículo inadequado, sai dele primeiro
      if (car) {
        car.driver = null;
        car.parked = true;
        G.player.vehicle = null;
      }
      // Cria ou reutiliza um carro de drift exclusivo do t528
      if (!this._driftCar) {
        const tune = {
          paint: this.isNeon ? 0xff4fb8 : 0xff6b35,
          glow: this.isNeon ? 0x29f0ff : 0xffd166,
          spoiler: 2, kit: true, rim: 0xffd166, text: 'DRIFT', style: 1,
          accent: this.isNeon ? 0x29f0ff : 0x06d6a0, num: 88, livery: 1,
        };
        this._driftCar = new Vehicle('sport', G.scene, G.Q, tune.paint, tune);
        this._driftCar._drift528Car = true;
        G.vehicles.push(this._driftCar);
      }
      car = this._driftCar;
      G.player.vehicle = car;
      car.driver = G.player;
      car.parked = false;
    }
    const y = surfaceY(x, z);
    car.x = x; car.z = z; car.y = y; car.h = h;
    car.vx = car.vz = car.vf = 0;
    car.rpm = 0.15; car.steer = 0; car.drift = 0; car.driftAng = 0; car.drifting = false;
    car.airVy = null; car.pitch = 0; car.roll = 0;
    car.nitro = 1;
    car.sync(0.016);
    G.player.x = x; G.player.z = z; G.player.y = y; G.player.h = h;
    G.camYaw = h;
    return car;
  }

  // ---- Inicia uma das 10 Corridas de Drift Únicas
  startRace(idx) {
    const def = DRIFT_RACES[idx];
    if (!def) return false;
    this.exitRace(true);
    this.closeMenu();

    const G = this.G;
    const cps = buildCourseGeometry(def);
    const c0 = cps[0];
    const ux = c0.ux, uz = c0.uz;
    const rx = -uz, rz = ux;

    // Grid de largada 2x2 (jogador + 3 rivais IA de drift)
    const grid = [
      { fwd: -2.0, lat: -2.2 }, // Jogador
      { fwd: -2.0, lat: 2.2 },  // Rival 1
      { fwd: -9.0, lat: -2.2 }, // Rival 2
      { fwd: -9.0, lat: 2.2 },  // Rival 3
    ];

    const px = c0.x + ux * grid[0].fwd + rx * grid[0].lat;
    const pz = c0.z + uz * grid[0].fwd + rz * grid[0].lat;
    const playerCar = this._ensureDriftCar(px, pz, c0.h);

    // 3 Rivais IA de Drift derrapando nas curvas
    const rivals = [];
    for (let i = 0; i < 3; i++) {
      const prof = DRIFT_RIVALS[(def.index + i) % DRIFT_RIVALS.length];
      const go = grid[i + 1];
      const x = c0.x + ux * go.fwd + rx * go.lat;
      const z = c0.z + uz * go.fwd + rz * go.lat;
      const tune = {
        paint: prof.paint, glow: prof.glow, spoiler: 2, kit: true,
        rim: prof.rim, text: prof.label, style: i % 3, accent: prof.accent, num: 20 + i, livery: i % 3,
      };
      const veh = new Vehicle(prof.type, this.raceGroup, G.Q, prof.paint, tune);
      veh._driftRival = true;
      veh.npc = true;
      veh.ghost = true; // Nunca trava nem bloqueia o jogador nas curvas!
      veh.x = x; veh.z = z; veh.y = surfaceY(x, z); veh.h = c0.h;
      veh.vx = veh.vz = veh.vf = 0;
      veh.sync(0.016);
      rivals.push({
        name: prof.name,
        veh,
        cpIdx: 1 % cps.length,
        lap: 1,
        lane: (i - 1) * 2.1,
        baseSpeed: 28 + i * 1.8,
        driftVis: 0,
        score: 0,
        skill: prof.skill,
        finished: false,
      });
    }

    // ---- Zonas Luminosas de Clipping Point no chão em TODAS as curvas do circuito
    const clipZones = [];
    const zoneRingGeo = new THREE.RingGeometry(4.2, 6.4, 24);
    const zoneInnerGeo = new THREE.CircleGeometry(4.2, 24);
    const coneGeo = new THREE.ConeGeometry(0.42, 1.35, 8);
    const coneMat = new THREE.MeshBasicMaterial({ color: this.isNeon ? 0xff4fb8 : 0xff6b35 });

    for (let i = 0; i < cps.length; i++) {
      const cp = cps[i];
      const zg = new THREE.Group();
      const y = baseGroundY(cp.x, cp.z);
      zg.position.set(cp.x, y + 0.08, cp.z);

      const ringMat = new THREE.MeshBasicMaterial({
        color: def.color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
      });
      const ring = new THREE.Mesh(zoneRingGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      zg.add(ring);

      const innerMat = new THREE.MeshBasicMaterial({
        color: this.isNeon ? 0x29f0ff : 0xffd166,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.22,
      });
      const inner = new THREE.Mesh(zoneInnerGeo, innerMat);
      inner.rotation.x = -Math.PI / 2;
      zg.add(inner);

      // 4 cones luminosos demarcando a zona de clipping na curva
      for (let k = 0; k < 4; k++) {
        const ang = (k * Math.PI) / 2 + Math.PI / 4;
        const cn = new THREE.Mesh(coneGeo, coneMat);
        cn.position.set(Math.cos(ang) * 6.5, 0.68, Math.sin(ang) * 6.5);
        zg.add(cn);
      }

      this.raceGroup.add(zg);
      clipZones.push({ group: zg, ring, ringMat, innerMat, cp, hitThisLap: false });
    }

    // ---- Portão luminoso do checkpoint ativo
    const gate = new THREE.Group();
    const gPostGeo = new THREE.CylinderGeometry(0.28, 0.34, 6.2, 10);
    const gMat = new THREE.MeshBasicMaterial({ color: this.isNeon ? 0x29f0ff : 0xffd166 });
    const gp1 = new THREE.Mesh(gPostGeo, gMat); gp1.position.set(-6.5, 3.1, 0); gate.add(gp1);
    const gp2 = new THREE.Mesh(gPostGeo, gMat); gp2.position.set(6.5, 3.1, 0); gate.add(gp2);
    const gBar = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.55, 0.55), new THREE.MeshBasicMaterial({ color: def.color }));
    gBar.position.set(0, 6.2, 0); gate.add(gBar);
    this.raceGroup.add(gate);

    // ---- Seta 3D direcional acima do carro apontando para o próximo ponto de drift
    const arrow3D = new THREE.Group();
    const aMat = new THREE.MeshBasicMaterial({ color: this.isNeon ? 0x29f0ff : 0xffd166 });
    const aShaft = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 1.8), aMat);
    aShaft.position.set(0, 0, -0.35);
    const aHead = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.3, 6), aMat);
    aHead.rotation.x = Math.PI / 2;
    aHead.position.set(0, 0, 1.1);
    arrow3D.add(aShaft, aHead);
    this.raceGroup.add(arrow3D);

    this.race = {
      def,
      cps,
      cpIdx: 1 % cps.length,
      lap: 1,
      state: 'racing',
      elapsed: 0,
      playerCar,
      rivals,
      clipZones,
      gate,
      arrow3D,
      // Pontuação de drift
      bankedScore: 0,
      chainScore: 0,
      chainTime: 0,
      graceTime: 0,
      multiplier: 1,
      peakMult: 1,
      bestChain: 0,
      slipDeg: 0,
      inClipZone: false,
      driftingNow: false,
      clipsHit: 0,
      checkpointsHit: 0,
      // Anti-trava auto-ajustável
      stuckTimer: 0,
      // Colocação
      place: 1,
      finishedAt: 0,
    };

    this._positionGate(this.race.cpIdx);
    this._showRaceHud(true);
    this._sayDrift('start');
    this._playChime(520, 0.22);
    if (G.ui && G.ui.toast) G.ui.toast('💨 ' + this.raceName(def) + ' · Segure ESPAÇO ou 💨 Drift nas curvas!', 2800);
    return true;
  }

  _positionGate(cpIdx) {
    const R = this.race;
    if (!R || !R.gate) return;
    const cp = R.cps[cpIdx % R.cps.length];
    const y = baseGroundY(cp.x, cp.z);
    R.gate.position.set(cp.x, y, cp.z);
    R.gate.rotation.y = cp.h;
  }

  exitRace(silent = false) {
    if (!this.race) return;
    this._updateScreechAudio(0, 0);
    this._driftBtnDown = false;
    while (this.raceGroup.children.length) {
      this.raceGroup.remove(this.raceGroup.children[0]);
    }
    this.race = null;
    this._showRaceHud(false);
    if (this.bannerEl) this.bannerEl.hidden = true;
    if (!silent && this.G.ui && this.G.ui.toast) {
      this.G.ui.toast('🚪 Saída livre da pista de drift concluída!', 1800);
    }
  }

  // ---- Acumula a cadeia atual na pontuação total
  _bankChain() {
    const R = this.race;
    if (!R || R.chainScore <= 0) return;
    const gain = Math.round(R.chainScore * R.multiplier);
    R.bankedScore += gain;
    if (gain > R.bestChain) R.bestChain = gain;
    R.chainScore = 0;
    R.chainTime = 0;
    R.graceTime = 0;
    R.multiplier = 1;
  }

  // ---- Finalização da corrida: medalha, prêmio $, persistência anti-tamper
  _finishRace() {
    const R = this.race;
    if (!R || R.state === 'finished') return;
    this._bankChain();
    R.state = 'finished';
    R.finishedAt = performance.now() / 1000;
    this._updateScreechAudio(0, 0);

    const score = Math.round(R.bankedScore);
    const { earned, record } = this.recordResult(R.def.id, score, R.def);
    const multPrize = earned === 'gold' ? 1.0 : earned === 'silver' ? 0.72 : earned === 'bronze' ? 0.48 : 0.25;
    const prize = Math.round(R.def.prize * multPrize);
    if (this.G.addMoney) this.G.addMoney(prize);
    if (this.G.fama529) this.G.fama529.recordRace({ category: 'drift', name: this.raceName(R.def), place: R.place, medal: earned, prize, score, vehicleLabel: 'Carro de Drift' });

    this._playChime(780, 0.35);
    this._sayDrift('finish');
    this._showFinishBanner(score, earned, prize, record);
    if (this.G.ui && this.G.ui.toast) {
      this.G.ui.toast('🏁 Drift concluído! ' + score + ' pts · ' + MEDAL_ICON[earned] + ' · +$' + prize, 3600);
    }
    this._renderList();
  }

  // ---- Atualiza assistência controlada de drift quando o botão 💨 Drift ou Espaço está ativo
  _applyDriftAssist(car, dt, t) {
    if (!car || car.spec.boat || car.spec.air) return;
    const holdDrift = this._driftBtnDown || this._spaceDown;
    const spd = Math.hypot(car.vx, car.vz);

    // 1) Mecanismo auto-ajustável anti-trava: se o carro ficar preso contra prédio/obstáculo
    // tentando acelerar em corrida de drift, reposiciona suavemente na direção do próximo ponto!
    if (this.race && this.race.state === 'racing') {
      const R = this.race;
      const thr = car._thr || 0;
      if (spd < 1.8 && Math.abs(thr) > 0.25) {
        R.stuckTimer += dt;
        if (R.stuckTimer > 0.85) {
          const cp = R.cps[R.cpIdx % R.cps.length];
          const toX = cp.x - car.x, toZ = cp.z - car.z;
          const dist = Math.hypot(toX, toZ) || 1;
          const targetH = Math.atan2(toX, toZ);
          car.h += angDiff(car.h, targetH) * 0.55;
          car.x += (toX / dist) * 1.4;
          car.z += (toZ / dist) * 1.4;
          car.vx = Math.sin(car.h) * 8.5;
          car.vz = Math.cos(car.h) * 8.5;
          car.vf = 8.5;
          car.y = surfaceY(car.x, car.z);
          R.stuckTimer = 0;
          this.stats.autoAdjusts++;
        }
      } else {
        R.stuckTimer = Math.max(0, R.stuckTimer - dt * 2);
      }
    }

    if (!holdDrift || spd < 5.5) return;

    // 2) Física de Drift Controlada (sem girar descontroladamente):
    // Mantém um ângulo de derrapagem prazeroso (22°–38°) acompanhando o esterço ou a curva
    const velAng = Math.atan2(car.vx, car.vz);
    let dir = Math.abs(car.steer || 0) > 0.08 ? Math.sign(car.steer) : (car._lastDriftDir || 1);
    if (Math.abs(car.steer || 0) > 0.08) car._lastDriftDir = dir;
    const targetSlip = dir * 0.48; // ~27.5° controlado
    const desiredH = velAng - targetSlip;
    car.h += angDiff(car.h, desiredH) * Math.min(1, dt * 5.2);

    // Curva suave do vetor velocidade sem perder o controle
    const turnRate = dir * 0.88 * clamp(spd / 16, 0.45, 1.15);
    const newVelAng = velAng - turnRate * dt;
    const keepSpd = clamp(spd * (1 - 0.04 * dt), 10, (car.spec.max || 42) * 0.88);
    car.vx = Math.sin(newVelAng) * keepSpd;
    car.vz = Math.cos(newVelAng) * keepSpd;
    const fx = Math.sin(car.h), fz = Math.cos(car.h);
    car.vf = car.vx * fx + car.vz * fz;
    car.drift = Math.abs(car.vx * -fz + car.vz * fx);
    car.driftAng = Math.abs(angDiff(newVelAng, car.h));
    car.drifting = true;
  }

  // ---- Loop principal chamado por t483.js a cada frame
  update(dt, t) {
    const G = this.G;
    if (!G || !G.started) return;

    // Anima portais 3D e detecta proximidade do jogador
    let foundPortal = null;
    const px = G.player.x, pz = G.player.z;
    for (const p of this.portals) {
      p.ring.rotation.z = t * 1.4;
      p.pad.scale.setScalar(1 + Math.sin(t * 3.2) * 0.06);
      if (!this.race && Math.hypot(px - p.x, pz - p.z) < 12) {
        foundPortal = p;
      }
    }
    this.nearPortal = foundPortal;
    if (this.portalPromptEl) {
      if (foundPortal && !this.menuOpen && !this.race) {
        this.portalPromptEl.hidden = false;
        this.portalPromptText.textContent = '💨 ' + foundPortal.lbl + ' · Abrir 10 Corridas Drift';
      } else {
        this.portalPromptEl.hidden = true;
      }
    }

    // Atualiza pools visuais (fumaça e marcas)
    this._updateFx(dt);

    // Mostra botão touch/desktop 💨 Drift quando estiver dirigindo carro (especialmente em corrida)
    const activeCar = G.player.vehicle;
    const canDrift = !!(activeCar && !activeCar.spec.boat && !activeCar.spec.air);
    if (this.driftBtnEl) {
      this.driftBtnEl.hidden = !(canDrift && (this.race || this._driftBtnDown));
    }

    if (canDrift) {
      this._applyDriftAssist(activeCar, dt, t);
    }

    // Atualiza corrida de drift ativa
    const R = this.race;
    if (!R) {
      if (this._screechActive) this._updateScreechAudio(0, 0);
      return;
    }

    // Se o jogador saiu do carro em modo livre, mantém corrida acessível sem travar
    const car = G.player.vehicle || R.playerCar;

    if (R.state === 'racing') {
      R.elapsed += dt;

      // 1) Atualiza os 3 rivais IA de drift (derrapando de verdade nas curvas!)
      const nPts = R.cps.length;
      for (const rv of R.rivals) {
        if (rv.finished) continue;
        const cp = R.cps[rv.cpIdx % nPts];
        const rx = -cp.uz, rz = cp.ux;
        const tx = cp.x + rx * rv.lane;
        const tz = cp.z + rz * rv.lane;
        const dx = tx - rv.veh.x, dz = tz - rv.veh.z;
        const dist = Math.hypot(dx, dz);
        const dirH = Math.atan2(dx, dz);
        const nearCorner = dist < 34;
        const spdTarget = nearCorner ? rv.baseSpeed * 0.8 : rv.baseSpeed;
        rv.veh.vf = lerp(rv.veh.vf || 0, spdTarget, Math.min(1, dt * 3.2));
        const targetVis = nearCorner ? 0.44 * (rv.lane >= 0 ? 1 : -1) : 0;
        rv.driftVis = lerp(rv.driftVis, targetVis, Math.min(1, dt * 4.5));
        rv.veh.h = dirH + rv.driftVis;
        rv.veh.vx = Math.sin(dirH) * rv.veh.vf;
        rv.veh.vz = Math.cos(dirH) * rv.veh.vf;
        rv.veh.x += rv.veh.vx * dt;
        rv.veh.z += rv.veh.vz * dt;
        rv.veh.y = surfaceY(rv.veh.x, rv.veh.z);
        rv.veh.spin = (rv.veh.spin || 0) + rv.veh.vf * dt / 0.38;
        rv.veh.sync(dt);

        if (nearCorner) {
          rv.score += dt * (210 * rv.skill);
          if (Math.random() < dt * 8) {
            this._spawnSmoke(rv.veh.x - Math.sin(rv.veh.h) * 1.9, rv.veh.y, rv.veh.z - Math.cos(rv.veh.h) * 1.9, 0.55, false);
          }
        }

        if (dist < 18) {
          rv.cpIdx++;
          if (rv.cpIdx >= nPts) {
            rv.cpIdx = 0;
            rv.lap++;
            if (rv.lap > R.def.laps) rv.finished = true;
          }
        }
      }

      // 2) Detecção real de Drift do jogador (ângulo de derrapagem + velocidade + zona de clipping)
      if (car) {
        const spd = Math.hypot(car.vx, car.vz);
        const velAng = spd > 1 ? Math.atan2(car.vx, car.vz) : car.h;
        const rawSlip = spd > 5.5 ? Math.abs(angDiff(velAng, car.h)) : 0;
        const slipRad = Math.max(rawSlip, car.driftAng || 0);
        const slipDeg = Math.min(75, slipRad * (180 / Math.PI));
        R.slipDeg = slipDeg;

        // Verifica proximidade das zonas de clipping luminosas
        let inClip = false;
        for (const z of R.clipZones) {
          const d = Math.hypot(car.x - z.cp.x, car.z - z.cp.z);
          z.ring.rotation.z = t * 1.6;
          if (d < z.cp.clipR) {
            inClip = true;
            z.innerMat.opacity = 0.58;
            if (!z.hitThisLap && slipDeg >= 10 && spd >= 6.5) {
              z.hitThisLap = true;
              R.clipsHit++;
              this.stats.clippingHits++;
              R.chainScore += 180;
              this._playChime(660, 0.14);
            }
          } else {
            z.innerMat.opacity = 0.2;
          }
        }
        R.inClipZone = inClip;

        const isDrifting = spd >= 6.5 && (slipDeg >= 10 || (this._driftBtnDown || this._spaceDown));
        R.driftingNow = isDrifting;

        if (isDrifting) {
          const effectiveDeg = Math.max(slipDeg, (this._driftBtnDown || this._spaceDown) ? 18 : slipDeg);
          const intensity = clamp((effectiveDeg - 8) / 34, 0.15, 1.0);
          const clipBonus = inClip ? 1.55 : 1.0;
          const ptsDelta = (95 + effectiveDeg * 7.5 + spd * 3.8) * clipBonus * dt;
          R.chainScore += ptsDelta;
          R.chainTime += dt;
          R.graceTime = 1.25;

          const prevMult = R.multiplier;
          if (R.chainTime >= 7.2 || R.chainScore >= 2600) R.multiplier = 5;
          else if (R.chainTime >= 5.0 || R.chainScore >= 1500) R.multiplier = 4;
          else if (R.chainTime >= 3.0 || R.chainScore >= 800) R.multiplier = 3;
          else if (R.chainTime >= 1.4 || R.chainScore >= 320) R.multiplier = 2;
          else R.multiplier = 1;

          if (R.multiplier > R.peakMult) R.peakMult = R.multiplier;
          if (R.multiplier > prevMult) {
            this._playChime(460 + R.multiplier * 110, 0.18);
            if (R.multiplier >= 3) this._sayDrift('combo');
          }

          // Fumaça nas duas rodas traseiras + marcas/rastros no asfalto
          const fx = Math.sin(car.h), fz = Math.cos(car.h);
          const rx = -fz, rz = fx;
          const rearX = car.x - fx * 1.85;
          const rearZ = car.z - fz * 1.85;
          this._smokeT += dt;
          if (this._smokeT >= 0.045) {
            this._smokeT = 0;
            this._spawnSmoke(rearX + rx * 0.78, car.y, rearZ + rz * 0.78, intensity, R.multiplier >= 3);
            this._spawnSmoke(rearX - rx * 0.78, car.y, rearZ - rz * 0.78, intensity, R.multiplier >= 3);
          }
          this._skidT += dt;
          if (this._skidT >= 0.055) {
            this._skidT = 0;
            this._spawnSkid(rearX + rx * 0.78, car.y, rearZ + rz * 0.78, velAng, intensity, R.multiplier);
            this._spawnSkid(rearX - rx * 0.78, car.y, rearZ - rz * 0.78, velAng, intensity, R.multiplier);
          }
          this._updateScreechAudio(intensity, effectiveDeg);
        } else {
          this._updateScreechAudio(0, 0);
          if (R.chainScore > 0) {
            R.graceTime -= dt;
            if (R.graceTime <= 0) this._bankChain();
          }
        }

        // 3) Seta 3D direcional + Checkpoint atual
        const curCp = R.cps[R.cpIdx % nPts];
        const distCp = Math.hypot(car.x - curCp.x, car.z - curCp.z);
        if (R.arrow3D) {
          R.arrow3D.position.set(car.x, car.y + 3.25, car.z);
          R.arrow3D.rotation.y = Math.atan2(curCp.x - car.x, curCp.z - car.z);
        }

        if (distCp < 24) {
          R.checkpointsHit++;
          this._playChime(580, 0.12);
          R.cpIdx++;
          if (R.cpIdx >= nPts) {
            R.cpIdx = 0;
            R.lap++;
            for (const z of R.clipZones) z.hitThisLap = false;
            if (R.lap > R.def.laps) {
              this._finishRace();
              return;
            }
          }
          this._positionGate(R.cpIdx);
        }

        // Colocação por pontuação total de drift (jogador vs 3 rivais)
        const liveScore = R.bankedScore + R.chainScore * R.multiplier;
        let ahead = 0;
        for (const rv of R.rivals) {
          if (rv.score > liveScore) ahead++;
        }
        R.place = ahead + 1;
      }

      this._refreshRaceHud();
    }
  }

  // ---- Falas curtas e 100% respeitosas durante o drift
  _sayDrift(kind) {
    const arr = DRIFT_SPEECH[kind];
    if (!arr || !arr.length || !this.speechEl) return;
    const msg = arr[Math.floor(Math.random() * arr.length)];
    this.speechEl.textContent = '🏎️ ' + msg;
    this.speechEl.hidden = false;
    clearTimeout(this._speechTO);
    this._speechTO = setTimeout(() => {
      if (this.speechEl) this.speechEl.hidden = true;
    }, 3200);
  }

  // ---- UI 100% DOM API (zero innerHTML), responsiva em 1280x720, 390x844 e 844x390
  _buildUI() {
    if (!document.getElementById('dr528Style')) {
      const st = document.createElement('style');
      st.id = 'dr528Style';
      const acc = this.isNeon ? '#ff4fb8' : '#ff6b35';
      const sec = this.isNeon ? '#29f0ff' : '#ffd166';
      st.textContent = [
        '#dr528Modal{position:fixed;inset:0;z-index:88;background:rgba(4,9,20,.78);display:flex;align-items:center;justify-content:center;padding:10px;backdrop-filter:blur(6px)}',
        '#dr528Modal[hidden]{display:none}',
        '.dr528Card{width:min(680px,96vw);max-height:88vh;background:rgba(11,18,34,.96);color:#f8fafc;border:1px solid ' + sec + ';border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:8px;font-family:system-ui,sans-serif;box-shadow:0 18px 48px rgba(0,0,0,.6)}',
        '.dr528Head{display:flex;align-items:center;justify-content:space-between;gap:8px}',
        '.dr528Title{font-size:17px;font-weight:900;color:' + sec + '}',
        '.dr528Close{background:rgba(255,255,255,.12);color:#fff;border:0;border-radius:9px;width:32px;height:32px;font-size:16px;font-weight:900;cursor:pointer}',
        '.dr528Sub{display:flex;align-items:center;gap:8px;font-size:12px;color:#cbd5e1;flex-wrap:wrap}',
        '.dr528BarWrap{flex:1;min-width:90px;height:8px;background:rgba(255,255,255,.12);border-radius:99px;overflow:hidden}',
        '.dr528BarFill{height:100%;background:linear-gradient(90deg,' + acc + ',' + sec + ');width:0%}',
        '.dr528Filters{display:flex;gap:6px;flex-wrap:wrap}',
        '.dr528FBtn{background:rgba(255,255,255,.08);color:#e2e8f0;border:1px solid rgba(255,255,255,.16);border-radius:99px;padding:5px 11px;font-size:12px;font-weight:700;cursor:pointer}',
        '.dr528FBtn.on{background:' + acc + ';color:#08101f;border-color:' + acc + '}',
        '.dr528List{overflow-y:auto;display:flex;flex-direction:column;gap:7px;padding-right:2px;flex:1}',
        '.dr528Row{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.11);border-radius:12px;padding:9px 11px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}',
        '.dr528Info{display:flex;flex-direction:column;gap:2px;min-width:190px;flex:1}',
        '.dr528Name{font-size:13.5px;font-weight:800;color:#fff}',
        '.dr528Meta{font-size:11.5px;color:#94a3b8}',
        '.dr528Acts{display:flex;gap:6px;align-items:center}',
        '.dr528Btn{border:0;border-radius:9px;padding:6px 11px;font-size:12px;font-weight:800;cursor:pointer}',
        '.dr528Btn.gps{background:rgba(255,255,255,.12);color:#f8fafc}',
        '.dr528Btn.go{background:linear-gradient(135deg,' + acc + ',' + sec + ');color:#08101f}',
        '#dr528Hud{position:fixed;top:62px;left:50%;transform:translateX(-50%);z-index:62;background:rgba(8,14,28,.88);color:#f8fafc;border:1px solid ' + sec + ';border-radius:14px;padding:6px 12px;font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;gap:4px;max-width:94vw;box-shadow:0 8px 24px rgba(0,0,0,.45);backdrop-filter:blur(6px)}',
        '#dr528Hud[hidden]{display:none}',
        '.dr528HudRow{display:flex;align-items:center;gap:9px;flex-wrap:wrap;justify-content:center;font-size:12px;font-weight:800}',
        '.dr528Mult{background:' + acc + ';color:#08101f;padding:2px 8px;border-radius:99px;font-weight:900;font-size:12px}',
        '.dr528Live{color:' + sec + ';font-size:13px;font-weight:900}',
        '.dr528MeterWrap{width:190px;max-width:68vw;height:6px;background:rgba(255,255,255,.14);border-radius:99px;overflow:hidden}',
        '.dr528MeterFill{height:100%;width:0%;background:linear-gradient(90deg,#06d6a0,' + sec + ',' + acc + ')}',
        '.dr528ExitBtn{background:rgba(239,68,68,.9);color:#fff;border:0;border-radius:8px;padding:3px 9px;font-size:11px;font-weight:800;cursor:pointer}',
        '#dr528DriftBtn{position:fixed;bottom:148px;right:14px;z-index:63;background:linear-gradient(135deg,' + acc + ',' + sec + ');color:#08101f;border:2px solid #fff;border-radius:99px;padding:10px 16px;font:900 13px system-ui,sans-serif;cursor:pointer;box-shadow:0 8px 22px rgba(0,0,0,.45);user-select:none;touch-action:none}',
        '#dr528DriftBtn[hidden]{display:none}',
        '#dr528DriftBtn.on{transform:scale(0.95);box-shadow:0 0 20px ' + sec + '}',
        '#dr528Speech{position:fixed;top:148px;left:50%;transform:translateX(-50%);z-index:64;background:rgba(9,16,32,.9);color:#ffd166;border:1px solid rgba(255,209,102,.55);border-radius:99px;padding:5px 13px;font:800 12px system-ui,sans-serif;pointer-events:none;max-width:90vw;text-align:center}',
        '#dr528Speech[hidden]{display:none}',
        '#dr528Banner{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:70;background:rgba(9,16,32,.96);color:#f8fafc;border:2px solid ' + sec + ';border-radius:16px;padding:16px 20px;font-family:system-ui,sans-serif;text-align:center;min-width:260px;max-width:92vw;box-shadow:0 18px 46px rgba(0,0,0,.7)}',
        '#dr528Banner[hidden]{display:none}',
        '#dr528PortalPrompt{position:fixed;bottom:92px;left:50%;transform:translateX(-50%);z-index:60;background:rgba(11,18,34,.92);border:1px solid ' + sec + ';border-radius:99px;padding:7px 14px;display:flex;align-items:center;gap:8px;color:#fff;font:800 12px system-ui,sans-serif;cursor:pointer}',
        '#dr528PortalPrompt[hidden]{display:none}',
        '@media(max-height:440px){#dr528Hud{top:34px;padding:4px 8px}.dr528HudRow{font-size:10.5px;gap:6px}#dr528DriftBtn{bottom:108px;right:10px;padding:7px 12px;font-size:11.5px}#dr528Speech{top:102px;font-size:11px}}',
        '@media(max-width:460px){#dr528Hud{top:46px;padding:5px 8px}.dr528HudRow{font-size:11px;gap:6px}#dr528DriftBtn{bottom:164px;right:10px;padding:8px 13px;font-size:12px}}',
      ].join(' ');
      document.head.appendChild(st);
    }

    // ---- Modal do App do Celular (10 Corridas de Drift)
    const modal = this.modalEl = makeEl('div', '');
    modal.id = 'dr528Modal';
    modal.hidden = true;
    const card = makeEl('div', 'dr528Card');

    const head = makeEl('div', 'dr528Head');
    const title = makeEl('div', 'dr528Title', '💨 10 Corridas de Drift Únicas');
    const closeBtn = makeEl('button', 'dr528Close', '✕');
    closeBtn.onclick = () => this.closeMenu();
    head.append(title, closeBtn);

    const sub = makeEl('div', 'dr528Sub');
    this.progTextEl = makeEl('span', '', '0/10 concluídas');
    const barWrap = makeEl('div', 'dr528BarWrap');
    this.progBarEl = makeEl('div', 'dr528BarFill');
    barWrap.appendChild(this.progBarEl);
    this.medalsTextEl = makeEl('span', '', '🥇 0 · 🥈 0 · 🥉 0');
    sub.append(this.progTextEl, barWrap, this.medalsTextEl);

    const filters = makeEl('div', 'dr528Filters');
    this.filterBtns = {};
    for (const [k, lbl] of [['all', 'Todas (10)'], ['pending', 'Pendentes'], ['done', 'Concluídas']]) {
      const b = makeEl('button', 'dr528FBtn' + (k === 'all' ? ' on' : ''), lbl);
      b.onclick = () => {
        this.filterMode = k;
        for (const fk in this.filterBtns) this.filterBtns[fk].classList.toggle('on', fk === k);
        this._renderList();
      };
      this.filterBtns[k] = b;
      filters.appendChild(b);
    }

    this.listEl = makeEl('div', 'dr528List');
    card.append(head, sub, filters, this.listEl);
    modal.appendChild(card);
    modal.addEventListener('click', (e) => { if (e.target === modal) this.closeMenu(); });
    document.body.appendChild(modal);

    // ---- HUD Ativo de Drift
    const hud = this.hudEl = makeEl('div', '');
    hud.id = 'dr528Hud';
    hud.hidden = true;
    const row1 = makeEl('div', 'dr528HudRow');
    this.hudTitleEl = makeEl('span', '', '');
    this.hudScoreEl = makeEl('span', '', '0 pts');
    this.hudPlaceEl = makeEl('span', '', '1º/4');
    this.hudLapEl = makeEl('span', '', 'Volta 1/2');
    const exitBtn = makeEl('button', 'dr528ExitBtn', '🚪 Sair');
    exitBtn.onclick = () => this.exitRace(false);
    row1.append(this.hudTitleEl, this.hudScoreEl, this.hudPlaceEl, this.hudLapEl, exitBtn);

    const row2 = makeEl('div', 'dr528HudRow');
    this.hudMultEl = makeEl('span', 'dr528Mult', '1x');
    this.hudChainEl = makeEl('span', 'dr528Live', '+0');
    this.hudAngleEl = makeEl('span', '', '0°');
    this.hudClipEl = makeEl('span', '', '');
    row2.append(this.hudMultEl, this.hudChainEl, this.hudAngleEl, this.hudClipEl);

    const mWrap = makeEl('div', 'dr528MeterWrap');
    this.hudMeterEl = makeEl('div', 'dr528MeterFill');
    mWrap.appendChild(this.hudMeterEl);
    hud.append(row1, row2, mWrap);
    document.body.appendChild(hud);

    // ---- Botão dedicado de Freio de Mão / Drift (Desktop + Mobile Touch)
    const dBtn = this.driftBtnEl = makeEl('button', '', '💨 Drift');
    dBtn.id = 'dr528DriftBtn';
    dBtn.hidden = true;
    const setHold = (v) => {
      this._driftBtnDown = v;
      dBtn.classList.toggle('on', v);
    };
    dBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); setHold(true); });
    dBtn.addEventListener('pointerup', () => setHold(false));
    dBtn.addEventListener('pointercancel', () => setHold(false));
    dBtn.addEventListener('pointerleave', () => setHold(false));
    document.body.appendChild(dBtn);

    // ---- Fala respeitosa / Feedback de Drift
    this.speechEl = makeEl('div', '');
    this.speechEl.id = 'dr528Speech';
    this.speechEl.hidden = true;
    document.body.appendChild(this.speechEl);

    // ---- Banner de Conclusão da Corrida
    const ban = this.bannerEl = makeEl('div', '');
    ban.id = 'dr528Banner';
    ban.hidden = true;
    document.body.appendChild(ban);

    // ---- Prompt de Portal 3D
    const pp = this.portalPromptEl = makeEl('button', '');
    pp.id = 'dr528PortalPrompt';
    pp.hidden = true;
    this.portalPromptText = makeEl('span', '', '💨 Abrir 10 Corridas Drift');
    pp.appendChild(this.portalPromptText);
    pp.onclick = () => this.openMenu();
    document.body.appendChild(pp);

    this._renderList();
  }

  _showRaceHud(show) {
    if (this.hudEl) this.hudEl.hidden = !show;
    if (this.driftBtnEl) this.driftBtnEl.hidden = !show;
  }

  _refreshRaceHud() {
    const R = this.race;
    if (!R || !this.hudEl) return;
    const totalLive = Math.round(R.bankedScore + R.chainScore * R.multiplier);
    this.hudTitleEl.textContent = '💨 ' + this.raceName(R.def);
    this.hudScoreEl.textContent = totalLive.toLocaleString('pt-BR') + ' pts';
    this.hudPlaceEl.textContent = R.place + 'º/4';
    this.hudLapEl.textContent = 'V' + Math.min(R.lap, R.def.laps) + '/' + R.def.laps + ' · CP ' + R.checkpointsHit;
    this.hudMultEl.textContent = R.multiplier + 'x';
    this.hudChainEl.textContent = R.chainScore > 0 ? ('+' + Math.round(R.chainScore)) : 'Pronto';
    this.hudAngleEl.textContent = Math.round(R.slipDeg) + '°';
    this.hudClipEl.textContent = R.inClipZone ? '✨ CLIPPING!' : ('Meta 🥇 ' + R.def.targets.gold);
    const meterPct = R.driftingNow
      ? clamp((R.chainScore / Math.max(400, R.def.targets.bronze)) * 100, 12, 100)
      : clamp((totalLive / R.def.targets.gold) * 100, 0, 100);
    this.hudMeterEl.style.width = meterPct.toFixed(1) + '%';
  }

  _showFinishBanner(score, medal, prize) {
    const ban = this.bannerEl;
    if (!ban) return;
    while (ban.firstChild) ban.removeChild(ban.firstChild);
    const h = makeEl('div', '', '🏁 CORRIDA DE DRIFT CONCLUÍDA!');
    h.style.cssText = 'font-size:16px;font-weight:900;color:#ffd166;margin-bottom:8px';
    const sc = makeEl('div', '', score.toLocaleString('pt-BR') + ' pts · ' + MEDAL_ICON[medal] + ' · +$' + prize);
    sc.style.cssText = 'font-size:18px;font-weight:900;margin-bottom:10px';
    const row = makeEl('div', '');
    row.style.cssText = 'display:flex;gap:8px;justify-content:center';
    const bAgain = makeEl('button', 'dr528Btn go', 'Repetir');
    bAgain.onclick = () => {
      const idx = this.race ? this.race.def.index : 0;
      ban.hidden = true;
      this.startRace(idx);
    };
    const bList = makeEl('button', 'dr528Btn gps', '10 Pistas');
    bList.onclick = () => {
      ban.hidden = true;
      this.exitRace(true);
      this.openMenu();
    };
    const bFree = makeEl('button', 'dr528Btn gps', 'Modo Livre');
    bFree.onclick = () => {
      ban.hidden = true;
      this.exitRace(true);
    };
    row.append(bAgain, bList, bFree);
    ban.append(h, sc, row);
    ban.hidden = false;
  }

  _renderList() {
    if (!this.listEl) return;
    const sum = this.getSummary();
    if (this.progTextEl) this.progTextEl.textContent = sum.completed + '/' + sum.total + ' concluídas';
    if (this.progBarEl) this.progBarEl.style.width = ((sum.completed / sum.total) * 100).toFixed(0) + '%';
    if (this.medalsTextEl) this.medalsTextEl.textContent = '🥇 ' + sum.gold + ' · 🥈 ' + sum.silver + ' · 🥉 ' + sum.bronze;

    while (this.listEl.firstChild) this.listEl.removeChild(this.listEl.firstChild);

    for (const d of DRIFT_RACES) {
      const rec = this.progress.results[d.id] || { medal: 'none', bestScore: 0, runs: 0 };
      const done = rec.medal && rec.medal !== 'none';
      if (this.filterMode === 'pending' && done) continue;
      if (this.filterMode === 'done' && !done) continue;

      const row = makeEl('div', 'dr528Row');
      const info = makeEl('div', 'dr528Info');
      const nm = makeEl('div', 'dr528Name', '#' + d.num + ' ' + this.raceName(d) + ' ' + MEDAL_ICON[rec.medal || 'none']);
      const meta = makeEl(
        'div',
        'dr528Meta',
        this.raceZone(d) + ' · ' + (d.totalDist / 1000).toFixed(1) + ' km · ~' + Math.round(d.estSec / 60) + ' min · 🥇 ' + d.targets.gold + ' pts · Prêmio $' + d.prize + (rec.bestScore ? (' · Recorde: ' + rec.bestScore) : '')
      );
      info.append(nm, meta);

      const acts = makeEl('div', 'dr528Acts');
      const bGps = makeEl('button', 'dr528Btn gps', '📍 GPS');
      bGps.onclick = () => this.goToStart(d.index);
      const bGo = makeEl('button', 'dr528Btn go', '💨 Drift');
      bGo.onclick = () => this.startRace(d.index);
      acts.append(bGps, bGo);

      row.append(info, acts);
      this.listEl.appendChild(row);
    }
  }

  openMenu() {
    this.menuOpen = true;
    this._renderList();
    if (this.modalEl) this.modalEl.hidden = false;
  }

  closeMenu() {
    this.menuOpen = false;
    if (this.modalEl) this.modalEl.hidden = true;
  }

  // ---- App no celular do jogo (💨 10 Corridas Drift)
  _hookPhone() {
    const ui = this.G.ui;
    if (!ui || ui._drift528Hooked) return;
    ui._drift528Hooked = true;

    const origHome = ui.phoneHome.bind(ui);
    ui.phoneHome = () => {
      origHome();
      const apps = document.querySelector('#phBody .apps');
      if (!apps || apps.querySelector('[data-p="drift528"]')) return;
      const btn = document.createElement('button');
      btn.className = 'app';
      btn.dataset.p = 'drift528';
      const ic = document.createElement('i');
      ic.style.background = this.isNeon
        ? 'linear-gradient(135deg,#ff4fb8,#29f0ff)'
        : 'linear-gradient(135deg,#ff6b35,#ffd166)';
      ic.textContent = '💨';
      btn.appendChild(ic);
      btn.appendChild(document.createTextNode('10 Corridas Drift'));
      btn.onclick = () => {
        if (ui.closePhone) ui.closePhone();
        this.openMenu();
      };
      apps.insertBefore(btn, apps.firstChild);
    };

    const origPage = ui.phonePage.bind(ui);
    ui.phonePage = (p) => {
      if (p === 'drift528') {
        if (ui.closePhone) ui.closePhone();
        this.openMenu();
        return;
      }
      origPage(p);
    };
  }

  // ---- Marcadores dos 5 portais 3D + traçado da corrida ativa no minimapa
  _hookMap() {
    HOOKS.map.push((g, X, Z) => {
      // Portais de drift (losangos brilhantes)
      g.fillStyle = this.isNeon ? '#29f0ff' : '#ffd166';
      for (const p of this.portals) {
        const px = X(p.x), pz = Z(p.z);
        g.beginPath();
        g.moveTo(px, pz - 5);
        g.lineTo(px + 5, pz);
        g.lineTo(px, pz + 5);
        g.lineTo(px - 5, pz);
        g.closePath();
        g.fill();
      }
      // Traçado da corrida de drift ativa
      if (this.race && this.race.cps.length) {
        g.strokeStyle = this.race.def.hex || '#ff6b35';
        g.lineWidth = 2.5;
        g.beginPath();
        const cps = this.race.cps;
        g.moveTo(X(cps[0].x), Z(cps[0].z));
        for (let i = 1; i < cps.length; i++) g.lineTo(X(cps[i].x), Z(cps[i].z));
        g.closePath();
        g.stroke();
      }
    });
  }

  cam(camera) {
    if (!this._shotCam || !camera) return false;
    const s = this._shotCam;
    camera.position.set(s.pos[0], s.pos[1], s.pos[2]);
    camera.lookAt(s.look[0], s.look[1], s.look[2]);
    return true;
  }

  _hookKeys() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') this._spaceDown = true;
      if (this.menuOpen && e.code === 'Escape') this.closeMenu();
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') this._spaceDown = false;
    });
  }
}
