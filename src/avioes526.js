// t526 (ACDM-30 — t520u): 10 Corridas de Avião/Hidroavião Únicas (~4 min cada),
// 5 aviões largando lado a lado na água e decolando juntos, argolas luminosas no céu + flecha 3D,
// 3 manobras acrobáticas radicais (Barril Q, Looping R, Giro Radical T), opção Sem Fumaça (F) e Turbo/Nitro (Shift/N).
// 100% lazy-load via src/t483.js (0 KB no download inicial t432).
// 100% DOM API segura (zero innerHTML / eval / Function), persistência FNV-1a anti-adulteração, design 100% original.
import * as THREE from 'three';
import { clamp, lerp, angDiff } from './util.js';
import { WATER_Y, HOOKS, SHORE_X, boatable } from './world.js';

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
  if (txt != null) el.textContent = String(txt);
  return el;
}

const MEDAL_RANK = { none: 0, bronze: 1, silver: 2, gold: 3 };
const MEDAL_ICON = { none: '—', bronze: '🥉', silver: '🥈', gold: '🥇' };

// Coordenadas da Mega Torre Ondulada (Torre Solara 2088 / Torre Nexus 2088): (-360, -668), topo 582m
const TOWER_X = -360;
const TOWER_Z = -668;

// Portal aquático 3D perto dos hidroaviões na praia sul (água aberta)
export const AIR_PORTAL_POS = { x: 408, z: 205 };

// 5 Aviões/Hidroaviões acrobáticos originais (1 jogador + 4 IA)
export const AIR_FLEET = [
  { id: 'player', name: 'Águia Solar Turbo', neonName: 'Águia Neon Turbo', body: 0xf7f9fc, accent: 0xff7b1c, trim: 0xffd23f, flame: 0xff8c1a, neonBody: 0x131d33, neonAccent: 0x00e5ff, neonTrim: 0xff2e93, neonFlame: 0x00f0ff },
  { id: 'ai1', name: 'Lia Horizonte', neonName: 'Kira Pulse', body: 0x1971c2, accent: 0x22e6d8, trim: 0xffffff, flame: 0x38d9ff, neonBody: 0x1971c2, neonAccent: 0x22e6d8, neonTrim: 0xffffff, neonFlame: 0x38d9ff },
  { id: 'ai2', name: 'Davi Nuvem', neonName: 'Zed Orbit', body: 0xd92646, accent: 0xffd23f, trim: 0x1b2430, flame: 0xff6b35, neonBody: 0xd92646, neonAccent: 0xffd23f, neonTrim: 0x1b2430, neonFlame: 0xff6b35 },
  { id: 'ai3', name: 'Nina Brisa', neonName: 'Nova Synth', body: 0x18a367, accent: 0x52ffa8, trim: 0x15222b, flame: 0x52ffa8, neonBody: 0x18a367, neonAccent: 0x52ffa8, neonTrim: 0x15222b, neonFlame: 0x52ffa8 },
  { id: 'ai4', name: 'Caio Trovão', neonName: 'Vex Prism', body: 0x6b46e5, accent: 0x38d9ff, trim: 0xf4f7fb, flame: 0xc27dff, neonBody: 0x6b46e5, neonAccent: 0x38d9ff, neonTrim: 0xf4f7fb, neonFlame: 0xc27dff },
];

function makeSpiralAroundTower(r, yStart, yEnd, turns, count, startAng = 0) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const u = i / Math.max(1, count - 1);
    const a = startAng + u * Math.PI * 2 * turns;
    out.push([
      Math.round(TOWER_X + Math.cos(a) * r),
      Math.round(lerp(yStart, yEnd, u)),
      Math.round(TOWER_Z + Math.sin(a) * r),
    ]);
  }
  return out;
}

// 10 Corridas Aéreas Únicas (~4 min cada: 220–260 s, 18–26 argolas no céu, sem repetir percurso)
export const AIR_RACES = [
  {
    id: 'air01',
    name: 'Circuito Praia do Sol',
    neonName: 'Orla Cyber Express',
    zone: 'Praia & Orla',
    laps: 2,
    targetSec: 228,
    prize: [1200, 750, 450],
    desc: 'Decolagem na Praia Sul, rasante sobre o mar, subida na Ocean Drive e curva ampla pela baía.',
    startWater: { x: 465, z: -260, h: 0 },
    rings: [
      [465, 22, -90], [490, 48, 80], [510, 78, -160], [470, 96, -340], [340, 110, -480],
      [190, 118, -540], [40, 102, -460], [-100, 82, -320], [-125, 58, -120], [-110, 44, 100],
      [-90, 62, 300], [-30, 86, 470], [130, 94, 540], [290, 82, 520], [440, 64, 480],
      [540, 52, 410], [560, 42, 300], [530, 34, 210], [490, 28, 270], [465, 24, 340],
    ],
  },
  {
    id: 'air02',
    name: 'Espiral da Mega Torre 582m',
    neonName: 'Espiral Nexus 582m',
    zone: 'Mega Torre',
    laps: 2,
    targetSec: 242,
    prize: [1500, 920, 560],
    desc: 'Subida em espiral espetacular contornando a Mega Torre Ondulada (582 m) e mergulho para a baía.',
    startWater: { x: -115, z: -120, h: Math.PI },
    rings: [
      [-115, 24, -280], [-145, 58, -440], [-210, 98, -560], [-265, 138, -640],
      ...makeSpiralAroundTower(98, 175, 485, 1.5, 10, 0.25),
      [-255, 410, -590], [-180, 300, -460], [-120, 195, -310], [-100, 115, -140],
      [-105, 68, 40], [-120, 48, 180], [-135, 38, 60], [-120, 28, -80],
    ],
  },
  {
    id: 'air03',
    name: 'Slalom das Pontes da Baía',
    neonName: 'Slalom Pontes Neon',
    zone: 'Baía & Pontes',
    laps: 2,
    targetSec: 232,
    prize: [1400, 860, 520],
    desc: 'Passagens rápidas sobre a Ponte Sul e Ponte Norte com curvas técnicas entre as duas margens.',
    startWater: { x: -115, z: 60, h: 0 },
    rings: [
      [-115, 22, 230], [-120, 42, 410], [-95, 65, 560], [-210, 92, 620], [-360, 108, 520],
      [-430, 122, 320], [-380, 114, 100], [-240, 96, -40], [-115, 58, -160], [-110, 38, -330],
      [-125, 54, -490], [-210, 88, -590], [-330, 112, -520], [-260, 104, -340], [-120, 74, -220],
      [20, 82, -120], [110, 90, 40], [40, 72, 180], [-65, 44, 140], [-115, 26, 40],
    ],
  },
  {
    id: 'air04',
    name: 'Rota das Ilhas Artificiais',
    neonName: 'Rota Ilhas Cyber',
    zone: 'Ilhas & Oceano',
    laps: 2,
    targetSec: 245,
    prize: [1650, 1020, 620],
    desc: 'Travessia sobre o mar aberto e as ilhas artificiais ao leste com mergulhos panorâmicos.',
    startWater: { x: 640, z: 260, h: 0.45 },
    rings: [
      [590, 24, 390], [690, 52, 490], [820, 84, 520], [950, 102, 420], [1040, 118, 250],
      [1060, 106, 60], [1010, 92, -140], [920, 110, -320], [780, 128, -460], [620, 104, -520],
      [480, 86, -440], [440, 66, -260], [460, 52, -80], [510, 70, 90], [640, 95, 190],
      [760, 88, 300], [720, 68, 410], [610, 54, 420], [520, 42, 340], [485, 34, 240],
      [500, 28, 180], [520, 24, 250],
    ],
  },
  {
    id: 'air05',
    name: 'Mergulho dos Arranha-Céus',
    neonName: 'Mergulho Metrópole',
    zone: 'Centro & Skyline',
    laps: 2,
    targetSec: 250,
    prize: [1800, 1120, 680],
    desc: 'Voo alto sobre o skyline do Centro e Brickell contornando os arranha-céus e a Mega Torre.',
    startWater: { x: -115, z: 210, h: Math.PI },
    rings: [
      [-115, 24, 40], [-140, 64, -130], [-220, 115, -280], [-360, 160, -360], [-520, 185, -340],
      [-640, 195, -200], [-660, 180, 0], [-620, 165, 210], [-520, 175, 400], [-380, 190, 520],
      [-240, 165, 480], [-170, 130, 320], [-240, 155, 120], [-380, 195, -80], [-480, 225, -280],
      [-480, 255, -520], [-420, 275, -750], [-265, 245, -720], [-180, 185, -560], [-125, 130, -380],
      [-110, 88, -190], [-110, 58, 10], [-115, 40, 150], [-115, 26, 220],
    ],
  },
  {
    id: 'air06',
    name: 'Rasante Oceânico Turbo',
    neonName: 'Rasante Quântico',
    zone: 'Mar Aberto',
    laps: 3,
    targetSec: 226,
    prize: [1700, 1050, 640],
    desc: 'Circuito veloz em baixa altitude sobre o oceano com curvas abertas perfeitas para Turbo contínuo.',
    startWater: { x: 520, z: -240, h: Math.PI },
    rings: [
      [485, 20, 120], [510, 32, -60], [560, 44, -240], [650, 56, -400], [780, 64, -480],
      [920, 58, -420], [1000, 46, -260], [1020, 38, -60], [980, 44, 150], [900, 56, 350],
      [780, 62, 500], [640, 52, 560], [520, 40, 520], [450, 32, 430], [440, 26, 340],
      [460, 24, 260], [475, 22, 310], [485, 20, 290],
    ],
  },
  {
    id: 'air07',
    name: 'Coroa da Torre Ondulada',
    neonName: 'Coroa Nexus 2088',
    zone: 'Mega Torre Topo',
    laps: 2,
    targetSec: 254,
    prize: [2100, 1300, 780],
    desc: 'Escalada épica até os 595 m acima da coroa da Mega Torre Ondulada seguida de um mergulho radical.',
    startWater: { x: -115, z: -260, h: Math.PI },
    rings: [
      [-115, 28, -420], [-160, 95, -560], [-235, 175, -668], [-255, 260, -760], [-360, 340, -785],
      [-465, 420, -730], [-470, 490, -610], [-360, 545, -555], [-265, 588, -625], [-310, 602, -735],
      [-420, 596, -720], [-430, 560, -600], [-320, 495, -530], [-220, 400, -440], [-150, 300, -320],
      [-115, 210, -180], [-115, 135, -30], [-145, 92, 120], [-210, 78, 220], [-160, 64, 100],
      [-120, 52, -40], [-115, 42, -160], [-115, 34, -220], [-115, 28, -260],
    ],
  },
  {
    id: 'air08',
    name: 'Horizonte Norte-Sul',
    neonName: 'Horizonte Bipolar',
    zone: 'Cidade Inteira',
    laps: 2,
    targetSec: 240,
    prize: [1950, 1200, 720],
    desc: 'Travessia completa de extremo norte a extremo sul passando por praias, pontes e avenidas.',
    startWater: { x: 520, z: -380, h: 0 },
    rings: [
      [520, 26, -210], [490, 58, -10], [460, 82, 220], [450, 96, 460], [380, 110, 680],
      [210, 118, 790], [10, 112, 770], [-180, 98, 660], [-320, 120, 480], [-380, 140, 240],
      [-370, 148, 0], [-350, 152, -240], [-280, 144, -480], [-180, 130, -680], [-20, 118, -790],
      [180, 110, -780], [360, 96, -700], [480, 76, -580], [540, 56, -480], [545, 42, -410],
      [530, 32, -370], [520, 26, -380],
    ],
  },
  {
    id: 'air09',
    name: 'Acrobacia da Baía Dourada',
    neonName: 'Acrobacia Holográfica',
    zone: 'Baía Acrobática',
    laps: 3,
    targetSec: 236,
    prize: [2200, 1380, 820],
    desc: 'Circuito em oito sobre a baía e a ilha com variações rápidas de altitude para manobras radicais.',
    startWater: { x: -115, z: -40, h: 0 },
    rings: [
      [-115, 24, 130], [-60, 68, 280], [70, 115, 340], [210, 130, 260], [240, 96, 110],
      [140, 62, -10], [0, 84, -80], [-140, 126, -180], [-240, 142, -320], [-180, 112, -460],
      [-40, 78, -480], [110, 94, -380], [170, 120, -230], [90, 96, -110], [-40, 64, -40],
      [-135, 86, 60], [-160, 72, 160], [-140, 50, 80], [-120, 36, 0], [-115, 26, -40],
    ],
  },
  {
    id: 'air10',
    name: 'Grand Tour Solara 2088',
    neonName: 'Grand Tour Nexus 2088',
    zone: 'Grand Tour',
    laps: 2,
    targetSec: 258,
    prize: [2800, 1750, 1050],
    desc: 'A grande final aérea: Praia, Ilhas, Ponte Sul, Centro, espiral na Mega Torre 582 m e chegada no mar.',
    startWater: { x: 620, z: 330, h: 0 },
    rings: [
      [485, 28, 490], [610, 68, 610], [780, 108, 560], [880, 132, 360], [840, 124, 120],
      [680, 108, -80], [490, 96, -240], [320, 115, -420], [130, 128, -560], [-80, 145, -620],
      [-235, 210, -668], [-360, 310, -780], [-475, 410, -668], [-360, 515, -555], [-245, 565, -668],
      [-360, 490, -770], [-490, 360, -540], [-560, 240, -260], [-520, 180, 40], [-420, 155, 320],
      [-250, 125, 510], [-40, 102, 580], [180, 88, 560], [360, 68, 490], [450, 46, 400],
      [470, 28, 330],
    ],
  },
];

export class Avioes526 {
  constructor(G) {
    this.G = G;
    this.isNeon = /neon/i.test(document.title || '') || String(G.SAVE_KEY || '').startsWith('nd');
    this.keyPrefix = this.isNeon ? 'nd' : 'mbd';
    this.storeKey = this.keyPrefix + '-avioes526-v1';

    this.root = new THREE.Group();
    this.root.name = 'avioes526';
    G.scene.add(this.root);

    this.raceGroup = new THREE.Group();
    this.raceGroup.name = 'avioes526Race';
    this.root.add(this.raceGroup);

    this.tampered = false;
    this.progress = this._loadProgress();
    this.smokeOn = this.progress.smokeOn !== false;

    this.race = null;
    this.menuOpen = false;
    this.filterMode = 'all';
    this.nearPortal = false;
    this._camSnap = false;
    this._baseFov = null;

    this._keys = { up: false, down: false, turbo: false, left: false, right: false, thr: false, brk: false };
    this._tapTurboTimer = 0;

    this._ringSoundsPlayed = 0;
    this._turboSoundsPlayed = 0;
    this._maneuverCounts = { roll: 0, loop: 0, radical: 0 };
    this._noiseBuf = null;
    this._turboSoundT = 0;

    this.smokePuffs = [];
    this.waterSprays = [];

    this._initSharedVisuals();
    this._buildPortal();
    this._buildArrow3D();
    this._injectStyles();
    this._buildUI();
    this._hookPhone();
    this._hookMap();
    this._hookKeys();
    this._syncAguaSmoke();
  }

  _defaultProgress() {
    return { v: 1, medals: {}, bestTime: {}, bestPlace: {}, wins: 0, maneuvers: 0, smokeOn: true };
  }

  _sign(d) {
    const core = JSON.stringify({
      v: d.v,
      medals: d.medals,
      bestTime: d.bestTime,
      bestPlace: d.bestPlace,
      wins: d.wins,
      maneuvers: d.maneuvers,
      smokeOn: d.smokeOn !== false,
    });
    return fnv1a('avioes526::' + this.keyPrefix + '::' + core);
  }

  _loadProgress() {
    try {
      const raw = localStorage.getItem(this.storeKey);
      if (!raw) return this._defaultProgress();
      const p = JSON.parse(raw);
      if (!p || typeof p !== 'object' || p.v !== 1 || typeof p.sig !== 'string') {
        this.tampered = true;
        const clean = this._defaultProgress();
        this._saveProgress(clean);
        return clean;
      }
      if (p.sig !== this._sign(p)) {
        this.tampered = true;
        const clean = this._defaultProgress();
        this._saveProgress(clean);
        return clean;
      }
      return {
        v: 1,
        medals: p.medals && typeof p.medals === 'object' ? p.medals : {},
        bestTime: p.bestTime && typeof p.bestTime === 'object' ? p.bestTime : {},
        bestPlace: p.bestPlace && typeof p.bestPlace === 'object' ? p.bestPlace : {},
        wins: Number.isFinite(p.wins) && p.wins >= 0 ? Math.floor(p.wins) : 0,
        maneuvers: Number.isFinite(p.maneuvers) && p.maneuvers >= 0 ? Math.floor(p.maneuvers) : 0,
        smokeOn: p.smokeOn !== false,
      };
    } catch (_) {
      this.tampered = true;
      const clean = this._defaultProgress();
      this._saveProgress(clean);
      return clean;
    }
  }

  _saveProgress(data = this.progress) {
    try {
      const payload = {
        v: 1,
        medals: data.medals || {},
        bestTime: data.bestTime || {},
        bestPlace: data.bestPlace || {},
        wins: data.wins || 0,
        maneuvers: data.maneuvers || 0,
        smokeOn: data.smokeOn !== false,
      };
      payload.sig = this._sign(payload);
      localStorage.setItem(this.storeKey, JSON.stringify(payload));
    } catch (_) {}
  }

  reloadProgress() {
    this.tampered = false;
    this.progress = this._loadProgress();
    this.smokeOn = this.progress.smokeOn !== false;
    this._syncAguaSmoke();
    this._updateSmokeButtons();
    return { tampered: this.tampered, progress: this.progress, smokeOn: this.smokeOn };
  }

  _getAudioCtx() {
    const A = this.G.audio;
    if (A && A.ctx) {
      if (A.ctx.state === 'suspended') { try { A.ctx.resume(); } catch (_) {} }
      return A.ctx;
    }
    return null;
  }

  _getNoiseBuf(ctx) {
    if (this._noiseBuf && this._noiseBuf.sampleRate === ctx.sampleRate) return this._noiseBuf;
    const len = Math.floor(ctx.sampleRate * 0.4);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    this._noiseBuf = buf;
    return buf;
  }

  _playRingSound() {
    this._ringSoundsPlayed++;
    const ctx = this._getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const dest = (this.G.audio && this.G.audio.master) ? this.G.audio.master : ctx.destination;
      [660, 880, 1320].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx === 2 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.04);
        osc.frequency.exponentialRampToValueAtTime(f * 1.14, now + idx * 0.04 + 0.14);
        g.gain.setValueAtTime(0.001, now + idx * 0.04);
        g.gain.linearRampToValueAtTime(0.13, now + idx * 0.04 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.04 + 0.22);
        osc.connect(g);
        g.connect(dest);
        osc.start(now + idx * 0.04);
        osc.stop(now + idx * 0.04 + 0.24);
      });
    } catch (_) {}
  }

  _playCountdownTone(go = false) {
    const ctx = this._getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const dest = (this.G.audio && this.G.audio.master) ? this.G.audio.master : ctx.destination;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = go ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(go ? 988 : 523, now);
      if (go) osc.frequency.exponentialRampToValueAtTime(1318, now + 0.22);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + (go ? 0.34 : 0.18));
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + (go ? 0.36 : 0.2));
    } catch (_) {}
  }

  _playTurboBurst() {
    this._turboSoundsPlayed++;
    const ctx = this._getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const dest = (this.G.audio && this.G.audio.master) ? this.G.audio.master : ctx.destination;
      const src = ctx.createBufferSource();
      src.buffer = this._getNoiseBuf(ctx);
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(420, now);
      flt.frequency.exponentialRampToValueAtTime(1250, now + 0.26);
      flt.Q.value = 1.6;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      src.connect(flt);
      flt.connect(g);
      g.connect(dest);
      src.start(now);
      src.stop(now + 0.36);

      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.28);
      og.gain.setValueAtTime(0.001, now);
      og.gain.linearRampToValueAtTime(0.06, now + 0.03);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(og);
      og.connect(dest);
      osc.start(now);
      osc.stop(now + 0.32);
    } catch (_) {}
  }

  _initSharedVisuals() {
    this._smokeGeo = new THREE.SphereGeometry(0.65, 7, 6);
    this._sprayGeo = new THREE.SphereGeometry(0.55, 6, 5);
    this._ringGeo = new THREE.TorusGeometry(12.5, 0.78, 12, 36);
    this._ringInnerGeo = new THREE.TorusGeometry(11.1, 0.24, 8, 32);
    this._matRingActive = new THREE.MeshBasicMaterial({ color: this.isNeon ? 0x00f5ff : 0xffd23f, toneMapped: false });
    this._matRingNext = new THREE.MeshBasicMaterial({ color: this.isNeon ? 0xff4fb8 : 0x26e6d8, transparent: true, opacity: 0.72, toneMapped: false });
    this._matRingIdle = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.34, toneMapped: false });
    this._matRingInner = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.58, toneMapped: false });
  }

  _buildPortal() {
    const g = new THREE.Group();
    g.position.set(AIR_PORTAL_POS.x, WATER_Y + 0.3, AIR_PORTAL_POS.z);

    const buoyMat = new THREE.MeshStandardMaterial({ color: this.isNeon ? 0x162238 : 0xf4f8fc, roughness: 0.35, metalness: 0.3 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.9, 0.7, 20), buoyMat);
    g.add(base);

    const col = this.isNeon ? 0x00f0ff : 0xffb703;
    const archMat = new THREE.MeshBasicMaterial({ color: col, toneMapped: false });
    const arch = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.24, 10, 28, Math.PI), archMat);
    arch.position.y = 0.6;
    g.add(arch);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.14, 8, 32), new THREE.MeshBasicMaterial({ color: this.isNeon ? 0xff4fb8 : 0x26e6d8, toneMapped: false }));
    halo.rotation.x = Math.PI * 0.5;
    halo.position.y = 0.45;
    g.add(halo);

    this.portalGroup = g;
    this.portalArch = arch;
    this.root.add(g);
  }

  _buildArrow3D() {
    const g = new THREE.Group();
    const col = this.isNeon ? 0x00f0ff : 0xffd23f;
    const mat = new THREE.MeshBasicMaterial({ color: col, toneMapped: false });
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.24, 1.75), mat);
    shaft.position.set(0, 0, -0.35);
    g.add(shaft);

    const head = new THREE.Mesh(new THREE.ConeGeometry(0.88, 1.55, 4), mat);
    head.rotation.x = Math.PI * 0.5;
    head.position.set(0, 0, 1.15);
    g.add(head);

    g.visible = false;
    this.arrow3D = g;
    this.root.add(g);
  }

  _buildSeaplaneMesh(spec) {
    const g = new THREE.Group();
    const bodyCol = this.isNeon ? spec.neonBody : spec.body;
    const accCol = this.isNeon ? spec.neonAccent : spec.accent;
    const trimCol = this.isNeon ? spec.neonTrim : spec.trim;
    const flameCol = this.isNeon ? spec.neonFlame : spec.flame;

    const mBody = new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.28, metalness: 0.35 });
    const mAcc = new THREE.MeshStandardMaterial({ color: accCol, roughness: 0.25, metalness: 0.42, emissive: accCol, emissiveIntensity: this.isNeon ? 0.38 : 0.14 });
    const mTrim = new THREE.MeshStandardMaterial({ color: trimCol, roughness: 0.35, metalness: 0.5 });
    const mGlass = new THREE.MeshStandardMaterial({ color: 0x0d2238, roughness: 0.12, metalness: 0.72, transparent: true, opacity: 0.84 });

    const fuse = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.26, 6.9), mBody);
    fuse.position.set(0, 1.38, 0);
    g.add(fuse);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.76, 1.9, 10), mAcc);
    nose.rotation.x = Math.PI * 0.5;
    nose.position.set(0, 1.36, 4.38);
    g.add(nose);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.72, 2.3), mGlass);
    canopy.position.set(0, 2.15, 0.75);
    g.add(canopy);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.24, 1.95), mBody);
    wing.position.set(0, 1.82, 0.55);
    g.add(wing);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(10.85, 0.26, 0.48), mAcc);
    stripe.position.set(0, 1.83, 1.15);
    g.add(stripe);

    for (const s of [-1, 1]) {
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.92, 1.35), mAcc);
      tip.position.set(s * 5.4, 2.15, 0.45);
      tip.rotation.z = -s * 0.22;
      g.add(tip);

      const nav = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 6, 5),
        new THREE.MeshBasicMaterial({ color: s < 0 ? 0xff3b30 : 0x34c759, toneMapped: false })
      );
      nav.position.set(s * 5.48, 2.48, 0.65);
      g.add(nav);
    }

    const hTail = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.18, 1.05), mTrim);
    hTail.position.set(0, 1.85, -3.1);
    g.add(hTail);

    const vTail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.88, 1.45), mAcc);
    vTail.position.set(0, 2.55, -2.95);
    g.add(vTail);

    for (const s of [-1, 1]) {
      const flt = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.6, 6.2), mTrim);
      flt.position.set(s * 1.48, 0.3, 0.38);
      g.add(flt);
      const fltTip = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.15, 6), mAcc);
      fltTip.rotation.x = Math.PI * 0.5;
      fltTip.position.set(s * 1.48, 0.32, 3.95);
      g.add(fltTip);
      const strut1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 0.2), mTrim);
      strut1.position.set(s * 1.12, 0.88, 1.45);
      strut1.rotation.z = s * 0.34;
      g.add(strut1);
      const strut2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 0.2), mTrim);
      strut2.position.set(s * 1.12, 0.88, -1.0);
      strut2.rotation.z = s * 0.34;
      g.add(strut2);
    }

    const prop = new THREE.Group();
    prop.position.set(0, 1.36, 5.36);
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.19, 0.08), mTrim);
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.19, 2.35, 0.08), mTrim);
    prop.add(blade1, blade2);
    g.add(prop);

    const flameGroup = new THREE.Group();
    flameGroup.position.set(0, 1.36, -3.55);
    const outerFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.68, 4.8, 10),
      new THREE.MeshBasicMaterial({ color: flameCol, transparent: true, opacity: 0.88, toneMapped: false })
    );
    outerFlame.rotation.x = -Math.PI * 0.5;
    outerFlame.position.z = -2.4;
    const innerFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.36, 3.2, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, toneMapped: false })
    );
    innerFlame.rotation.x = -Math.PI * 0.5;
    innerFlame.position.z = -1.6;
    flameGroup.add(outerFlame, innerFlame);
    flameGroup.visible = false;
    g.add(flameGroup);

    return { group: g, prop, flameGroup, outerFlame, innerFlame };
  }

  _clearRaceScene() {
    while (this.raceGroup.children.length) {
      this.raceGroup.remove(this.raceGroup.children[0]);
    }
    this._clearSmokePuffs();
    this._clearWaterSprays();
    if (this.arrow3D) this.arrow3D.visible = false;
  }

  _clearSmokePuffs() {
    for (const s of this.smokePuffs) {
      if (s.mesh && s.mesh.parent) s.mesh.parent.remove(s.mesh);
      if (s.mesh && s.mesh.material) s.mesh.material.dispose();
    }
    this.smokePuffs.length = 0;
  }

  _clearWaterSprays() {
    for (const s of this.waterSprays) {
      if (s.mesh && s.mesh.parent) s.mesh.parent.remove(s.mesh);
      if (s.mesh && s.mesh.material) s.mesh.material.dispose();
    }
    this.waterSprays.length = 0;
  }

  _syncAguaSmoke() {
    try {
      const ag = this.G.nov && this.G.nov.get ? this.G.nov.get('agua523') : null;
      if (!ag) return;
      ag._smokeDisabledBy526 = !this.smokeOn;
      if (!this.smokeOn) {
        if (ag.activePlane) ag.activePlane.smokeOn = false;
        if (Array.isArray(ag.seaplanes)) {
          for (const sp of ag.seaplanes) sp.smokeOn = false;
        }
        if (Array.isArray(ag.smokePuffs)) {
          for (const p of ag.smokePuffs) {
            if (p.mesh) {
              p.mesh.visible = false;
              if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
            }
          }
          ag.smokePuffs.length = 0;
        }
      }
    } catch (_) {}
  }

  setSmokeEnabled(on) {
    this.smokeOn = !!on;
    this.progress.smokeOn = this.smokeOn;
    this._saveProgress();
    if (!this.smokeOn) {
      this._clearSmokePuffs();
    }
    this._syncAguaSmoke();
    this._updateSmokeButtons();
    if (this.G.ui && this.G.ui.toast) {
      this.G.ui.toast(this.smokeOn ? '💨 Fumaça de voo LIGADA' : '🚫 Modo SEM FUMAÇA ativado (100% limpo)', 1700);
    }
    return this.smokeOn;
  }

  toggleSmoke() {
    return this.setSmokeEnabled(!this.smokeOn);
  }

  _updateSmokeButtons() {
    const label = this.smokeOn ? '💨 Fumaça: ON' : '🚫 Sem Fumaça';
    if (this.hudSmokeBtn) {
      this.hudSmokeBtn.textContent = label;
      this.hudSmokeBtn.classList.toggle('off', !this.smokeOn);
    }
    if (this.menuSmokeBtn) {
      this.menuSmokeBtn.textContent = this.smokeOn ? '💨 Fumaça: Ligada' : '🚫 Sem Fumaça (Ativo)';
      this.menuSmokeBtn.classList.toggle('off', !this.smokeOn);
    }
  }

  _spawnSmoke(x, y, z, col) {
    if (!this.smokeOn) return;
    if (this.smokePuffs.length > 70) {
      const old = this.smokePuffs.shift();
      if (old.mesh && old.mesh.parent) old.mesh.parent.remove(old.mesh);
      if (old.mesh && old.mesh.material) old.mesh.material.dispose();
    }
    const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.52 });
    const m = new THREE.Mesh(this._smokeGeo, mat);
    m.position.set(x, y, z);
    this.root.add(m);
    this.smokePuffs.push({ mesh: m, age: 0, life: 1.5 });
  }

  _spawnWaterSpray(x, z, h) {
    if (this.waterSprays.length > 60) {
      const old = this.waterSprays.shift();
      if (old.mesh && old.mesh.parent) old.mesh.parent.remove(old.mesh);
      if (old.mesh && old.mesh.material) old.mesh.material.dispose();
    }
    const mat = new THREE.MeshBasicMaterial({ color: 0xeaf8ff, transparent: true, opacity: 0.72 });
    const m = new THREE.Mesh(this._sprayGeo, mat);
    const side = (Math.random() < 0.5 ? -1 : 1) * 1.5;
    const rx = Math.cos(h), rz = -Math.sin(h);
    m.position.set(x + rx * side - Math.sin(h) * 2.4, WATER_Y + 0.35, z + rz * side - Math.cos(h) * 2.4);
    this.root.add(m);
    this.waterSprays.push({ mesh: m, age: 0, life: 0.65, vx: rx * side * 1.8, vy: 2.2 + Math.random() * 1.4, vz: rz * side * 1.8 });
  }

  _showBanner(text, color = '#ffd23f') {
    if (!this.bannerEl) return;
    this.bannerEl.textContent = text;
    this.bannerEl.style.color = color;
    this.bannerEl.hidden = false;
    clearTimeout(this._bannerTimer);
    this._bannerTimer = setTimeout(() => { if (this.bannerEl) this.bannerEl.hidden = true; }, 1650);
  }

  startRace(raceIdx = 0) {
    const idx = clamp(Math.floor(raceIdx), 0, AIR_RACES.length - 1);
    const def = AIR_RACES[idx];
    if (!def) return false;

    if (this.menuOpen) this.closeMenu();
    if (this.race) this.cancelRace();
    const ag = this.G.nov && this.G.nov.get ? this.G.nov.get('agua523') : null;
    if (ag) {
      if (ag.activePlane && ag.exitSeaplane) ag.exitSeaplane();
      if (ag.race && ag.cancelRace) ag.cancelRace();
    }
    const rc = this.G.nov && this.G.nov.get ? this.G.nov.get('rachas525') : null;
    if (rc && rc.race && rc.cancelRace) rc.cancelRace();
    if (this.G.player && this.G.player.vehicle && this.G.exitVehicle) this.G.exitVehicle();

    this._clearRaceScene();
    this._syncAguaSmoke();

    const ringObjs = [];
    for (let i = 0; i < def.rings.length; i++) {
      const [rx, ry, rz] = def.rings[i];
      const next = def.rings[(i + 1) % def.rings.length];
      const grp = new THREE.Group();
      grp.position.set(rx, ry, rz);
      grp.lookAt(next[0], next[1], next[2]);

      const outer = new THREE.Mesh(this._ringGeo, i === 0 ? this._matRingActive : (i === 1 ? this._matRingNext : this._matRingIdle));
      const inner = new THREE.Mesh(this._ringInnerGeo, this._matRingInner);
      grp.add(outer, inner);
      this.raceGroup.add(grp);
      ringObjs.push({ grp, outer, inner, x: rx, y: ry, z: rz });
    }

    const sw = def.startWater;
    const h0 = sw.h;
    const rightX = Math.cos(h0);
    const rightZ = -Math.sin(h0);
    const latOffsets = [0, -14, 14, -28, 28];
    const planes = [];

    for (let i = 0; i < 5; i++) {
      const spec = AIR_FLEET[i];
      const built = this._buildSeaplaneMesh(spec);
      const lat = latOffsets[i];
      const px = sw.x + rightX * lat;
      const pz = sw.z + rightZ * lat;
      built.group.position.set(px, WATER_Y, pz);
      built.group.rotation.order = 'YXZ';
      built.group.rotation.set(0, h0, 0);
      this.raceGroup.add(built.group);

      planes.push({
        idx: i,
        isPlayer: i === 0,
        id: spec.id,
        name: this.isNeon ? spec.neonName : spec.name,
        spec,
        group: built.group,
        prop: built.prop,
        flameGroup: built.flameGroup,
        outerFlame: built.outerFlame,
        innerFlame: built.innerFlame,
        x: px,
        y: WATER_Y,
        z: pz,
        h: h0,
        pitch: 0,
        roll: 0,
        spd: 0,
        vy: 0,
        airborne: false,
        everAirborne: false,
        turbo: 100,
        turboActive: false,
        maneuver: null,
        ringIdx: 0,
        lap: 1,
        ringsPassed: 0,
        finished: false,
        finishTime: 0,
        score: 0,
        smokeT: 0,
        sprayT: 0,
        aiSkill: 0.92 + (i * 0.032),
        aiOffsetX: (i - 2) * 3.8,
        aiOffsetY: ((i % 2) ? 2.4 : -1.8),
        aiTurboCd: 3 + i * 2.1,
        onWaterStart: boatable(px, pz) || px > SHORE_X + 5,
      });
    }

    if (this.G.hero && this.G.hero.root) this.G.hero.root.visible = false;
    if (this.G.player) {
      this.G.player.x = planes[0].x;
      this.G.player.y = WATER_Y + 1.5;
      this.G.player.z = planes[0].z;
      this.G.player.h = h0;
    }

    this.race = {
      idx,
      def,
      name: this.isNeon ? def.neonName : def.name,
      planes,
      player: planes[0],
      rings: ringObjs,
      totalRings: def.rings.length * def.laps,
      state: 'countdown',
      countdown: 3.1,
      lastCdNum: 4,
      elapsed: 0,
      finishOrder: [],
    };

    this._camSnap = true;
    this._tapTurboTimer = 0;
    if (this.arrow3D) this.arrow3D.visible = true;
    if (this.hudEl) this.hudEl.hidden = false;
    if (this.ctrlBarEl) this.ctrlBarEl.hidden = false;
    if (this.promptEl) this.promptEl.hidden = true;
    this._updateSmokeButtons();
    this._showBanner('✈️ ' + this.race.name + ' — Prepare-se na água!', '#7ef9ec');
    return true;
  }

  cancelRace(msg) {
    if (!this.race) return false;
    const p = this.race.player;
    this.race = null;
    this._clearRaceScene();
    if (this.hudEl) this.hudEl.hidden = true;
    if (this.ctrlBarEl) this.ctrlBarEl.hidden = true;
    if (this.bannerEl) this.bannerEl.hidden = true;
    if (this.G.camera && this._baseFov != null) {
      this.G.camera.fov = this._baseFov;
      this.G.camera.updateProjectionMatrix();
    }
    if (this.G.hero && this.G.hero.root) this.G.hero.root.visible = true;
    if (this.G.player && p) {
      this.G.player.x = SHORE_X - 8;
      this.G.player.z = clamp(p.z, -580, 580);
      this.G.player.y = 0.6;
    }
    if (this.G.snapCam) this.G.snapCam();
    if (msg && this.G.ui && this.G.ui.toast) this.G.ui.toast(msg, 2200);
    return true;
  }

  triggerManeuver(type = 'roll') {
    const allowed = type === 'loop' || type === 'radical' ? type : 'roll';
    if (this.race && this.race.player) {
      const pl = this.race.player;
      if (this.race.state === 'countdown') return false;
      if (!pl.airborne) {
        pl.airborne = true;
        pl.everAirborne = true;
        pl.y = Math.max(pl.y, WATER_Y + 14);
        pl.spd = Math.max(pl.spd, 44);
      }
      if (pl.maneuver) return false;
      const dur = allowed === 'roll' ? 1.2 : (allowed === 'loop' ? 1.65 : 1.6);
      const bonusPts = allowed === 'roll' ? 180 : (allowed === 'loop' ? 260 : 320);
      const bonusTurbo = allowed === 'roll' ? 20 : (allowed === 'loop' ? 28 : 32);
      pl.maneuver = { type: allowed, t: 0, dur, startY: pl.y, startH: pl.h };
      pl.score += bonusPts;
      pl.turbo = clamp(pl.turbo + bonusTurbo, 0, 100);
      this._maneuverCounts[allowed]++;
      this.progress.maneuvers = (this.progress.maneuvers || 0) + 1;
      this._saveProgress();
      this._playRingSound();
      const label = allowed === 'roll'
        ? '🌀 Barril 360°! +' + bonusPts + ' pts · +' + bonusTurbo + '% Turbo'
        : (allowed === 'loop'
          ? '🔄 Looping 360°! +' + bonusPts + ' pts · +' + bonusTurbo + '% Turbo'
          : '⚡ Giro Radical (Immelmann)! +' + bonusPts + ' pts · +' + bonusTurbo + '% Turbo');
      this._showBanner(label, '#52ffa8');
      return true;
    }

    const ag = this.G.nov && this.G.nov.get ? this.G.nov.get('agua523') : null;
    if (ag && ag.activePlane && ag.triggerManeuver) {
      const ok = ag.triggerManeuver(allowed === 'radical' ? 'loop' : allowed);
      if (ok) {
        this._maneuverCounts[allowed]++;
        if (!this.smokeOn) this._syncAguaSmoke();
      }
      return ok;
    }
    return false;
  }

  activateTurbo(durationSec = 1.8) {
    if (!this.race || !this.race.player) return false;
    const pl = this.race.player;
    if (pl.turbo < 5) return false;
    this._tapTurboTimer = Math.max(this._tapTurboTimer, durationSec);
    if (!pl.turboActive) {
      pl.turboActive = true;
      this._playTurboBurst();
    }
    return true;
  }

  _updateRingVisuals() {
    if (!this.race) return;
    const cur = this.race.player.ringIdx;
    const nxt = (cur + 1) % this.race.rings.length;
    const t = performance.now() * 0.004;
    for (let i = 0; i < this.race.rings.length; i++) {
      const r = this.race.rings[i];
      if (i === cur) {
        r.outer.material = this._matRingActive;
        const sc = 1.04 + Math.sin(t) * 0.05;
        r.grp.scale.setScalar(sc);
      } else if (i === nxt) {
        r.outer.material = this._matRingNext;
        r.grp.scale.setScalar(1.0);
      } else {
        r.outer.material = this._matRingIdle;
        r.grp.scale.setScalar(0.94);
      }
    }
  }

  _onPlanePassRing(pl) {
    const r = this.race;
    if (!r || pl.finished) return;
    pl.ringsPassed++;
    pl.ringIdx++;
    if (pl.ringIdx >= r.rings.length) {
      pl.ringIdx = 0;
      pl.lap++;
    }
    if (pl.isPlayer) {
      pl.turbo = clamp(pl.turbo + 25, 0, 100);
      pl.score += 150;
      this._playRingSound();
      if (pl.ringsPassed < r.totalRings) {
        this._showBanner('⭕ Argola ' + pl.ringsPassed + '/' + r.totalRings + ' · +25% Turbo!', '#ffd23f');
      }
    }
    if (pl.ringsPassed >= r.totalRings) {
      pl.finished = true;
      pl.finishTime = r.elapsed;
      r.finishOrder.push(pl);
      if (pl.isPlayer) {
        this._finishPlayerRace(r.finishOrder.length);
      }
    }
  }

  _finishPlayerRace(place) {
    const r = this.race;
    if (!r) return;
    r.state = 'finished';
    const def = r.def;
    const prize = place === 1 ? def.prize[0] : (place === 2 ? def.prize[1] : (place === 3 ? def.prize[2] : 180));
    const medal = place === 1 ? 'gold' : (place === 2 ? 'silver' : (place === 3 ? 'bronze' : 'none'));

    const prevMedal = this.progress.medals[def.id] || 'none';
    if (MEDAL_RANK[medal] > MEDAL_RANK[prevMedal]) {
      this.progress.medals[def.id] = medal;
    }
    const prevBest = this.progress.bestPlace[def.id];
    if (!prevBest || place < prevBest) this.progress.bestPlace[def.id] = place;
    const prevTime = this.progress.bestTime[def.id];
    if (!prevTime || r.elapsed < prevTime) this.progress.bestTime[def.id] = Math.round(r.elapsed * 10) / 10;
    if (place === 1) this.progress.wins = (this.progress.wins || 0) + 1;
    this._saveProgress();

    if (this.G.addMoney) this.G.addMoney(prize);
    if (this.G.fama529) this.G.fama529.recordRace({ category: 'aviao', name: r.name, place, medal, prize, vehicleLabel: 'Hidroavião' });
    const medalStr = medal !== 'none' ? (' ' + MEDAL_ICON[medal]) : '';
    this._showBanner('🏁 Chegada em ' + place + 'º/5!' + medalStr + ' +$' + prize, '#ffd23f');
    if (this.G.ui && this.G.ui.toast) {
      this.G.ui.toast('✈️ ' + r.name + ': ' + place + 'º lugar' + medalStr + ' · Prêmio $' + prize, 3500);
    }
  }

  _computeStandings() {
    if (!this.race) return 1;
    const r = this.race;
    const scored = r.planes.map(pl => {
      const target = r.rings[pl.ringIdx % r.rings.length];
      const dist = target ? Math.hypot(target.x - pl.x, target.y - pl.y, target.z - pl.z) : 0;
      const metric = pl.finished ? (1e9 - pl.finishTime * 100) : (pl.ringsPassed * 10000 - dist);
      return { pl, metric };
    });
    scored.sort((a, b) => b.metric - a.metric);
    const pos = scored.findIndex(s => s.pl.isPlayer) + 1;
    return pos > 0 ? pos : 1;
  }

  _updatePlaneAI(pl, dt) {
    const r = this.race;
    if (!r) return;
    if (r.state === 'countdown') {
      pl.y = WATER_Y + Math.sin(performance.now() * 0.003 + pl.idx) * 0.08;
      pl.spd = 0;
      pl.prop.rotation.z += dt * 16;
      pl.flameGroup.visible = false;
      pl.group.position.set(pl.x, pl.y, pl.z);
      pl.group.rotation.set(0, pl.h, 0);
      return;
    }

    const ring = r.rings[pl.ringIdx % r.rings.length];
    const tx = ring.x + pl.aiOffsetX;
    const ty = ring.y + pl.aiOffsetY;
    const tz = ring.z;

    if (!pl.airborne) {
      pl.spd = Math.min(46, pl.spd + 22 * dt);
      pl.sprayT += dt;
      if (pl.sprayT > 0.07) {
        pl.sprayT = 0;
        this._spawnWaterSpray(pl.x, pl.z, pl.h);
      }
      if (pl.spd >= 24) {
        pl.airborne = true;
        pl.everAirborne = true;
        pl.vy = 11.5;
      }
      pl.x += Math.sin(pl.h) * pl.spd * dt;
      pl.z += Math.cos(pl.h) * pl.spd * dt;
      pl.y = WATER_Y;
      pl.pitch = pl.spd > 18 ? 0.16 : 0.04;
      pl.roll = 0;
    } else {
      const dx = tx - pl.x;
      const dy = ty - pl.y;
      const dz = tz - pl.z;
      const horiz = Math.hypot(dx, dz) + 0.001;
      const wantH = Math.atan2(dx, dz);
      const dh = angDiff(pl.h, wantH);
      pl.h += clamp(dh, -2.2 * dt, 2.2 * dt);

      pl.aiTurboCd -= dt;
      if (pl.aiTurboCd <= 0 && pl.turbo > 35) {
        pl.turboActive = true;
        pl.aiTurboCd = 6.5 + pl.idx * 1.4;
      }
      if (pl.turboActive) {
        pl.turbo = Math.max(0, pl.turbo - 28 * dt);
        if (pl.turbo <= 8) pl.turboActive = false;
      } else {
        pl.turbo = Math.min(100, pl.turbo + 7 * dt);
      }

      const targetSpd = (pl.turboActive ? 74 : 53) * pl.aiSkill;
      pl.spd = lerp(pl.spd, targetSpd, Math.min(1, dt * 2.8));

      const wantVy = clamp((dy / Math.max(25, horiz)) * pl.spd, -26, 28);
      pl.vy = lerp(pl.vy, wantVy, Math.min(1, dt * 3.5));

      pl.x += Math.sin(pl.h) * pl.spd * dt;
      pl.z += Math.cos(pl.h) * pl.spd * dt;
      pl.y = clamp(pl.y + pl.vy * dt, WATER_Y + 4, 640);
      pl.pitch = lerp(pl.pitch, clamp(pl.vy / 48, -0.45, 0.45), Math.min(1, dt * 5));
      pl.roll = lerp(pl.roll, clamp(-dh * 1.4, -0.68, 0.68), Math.min(1, dt * 5));

      if (Math.hypot(ring.x - pl.x, ring.y - pl.y, ring.z - pl.z) < 22) {
        this._onPlanePassRing(pl);
      }
    }

    pl.group.position.set(pl.x, pl.y, pl.z);
    pl.group.rotation.order = 'YXZ';
    pl.group.rotation.set(-pl.pitch, pl.h, pl.roll);
    pl.prop.rotation.z += dt * (18 + pl.spd * 0.55);
    pl.flameGroup.visible = pl.turboActive;
    if (pl.turboActive) {
      const f = 0.88 + Math.random() * 0.3;
      pl.flameGroup.scale.set(1, 1, f);
    }

    if (this.smokeOn && pl.airborne) {
      pl.smokeT += dt;
      if (pl.smokeT > 0.14) {
        pl.smokeT = 0;
        this._spawnSmoke(pl.x - Math.sin(pl.h) * 3.8, pl.y + 1.2, pl.z - Math.cos(pl.h) * 3.8, this.isNeon ? pl.spec.neonAccent : pl.spec.accent);
      }
    }
  }

  drive(dt, mx, my, input) {
    if (!this.race || !this.race.player) return false;
    const r = this.race;
    const pl = r.player;

    if (r.state === 'countdown') {
      pl.y = WATER_Y + Math.sin(performance.now() * 0.003) * 0.08;
      pl.spd = 0;
      pl.turboActive = false;
      pl.flameGroup.visible = false;
      pl.prop.rotation.z += dt * 18;
      pl.group.position.set(pl.x, pl.y, pl.z);
      pl.group.rotation.set(0, pl.h, 0);
      return true;
    }

    const ds = this.G && this.G.dualStick534 && this.G.dualStick534.active ? this.G.dualStick534 : null;
    const steer = clamp((mx || 0) + (this._keys.right ? 1 : 0) - (this._keys.left ? 1 : 0) + (ds ? ds.rx + ds.lx * 0.42 : 0), -1, 1);
    const thr = clamp((my || 0) + (this._keys.thr ? 1 : 0) - (this._keys.brk ? 1 : 0) + (ds ? ds.ly : 0), -1, 1);
    const kUp = this._keys.up || (input && input.jump);
    const kDown = this._keys.down;
    const pitchIn = clamp((kUp ? 1 : 0) - (kDown ? 1 : 0) + (ds ? ds.ry : 0), -1, 1);

    if (this._tapTurboTimer > 0) this._tapTurboTimer = Math.max(0, this._tapTurboTimer - dt);
    const wantTurbo = (this._keys.turbo || this._tapTurboTimer > 0) && pl.turbo > 1;

    if (wantTurbo) {
      if (!pl.turboActive) this._playTurboBurst();
      pl.turboActive = true;
      pl.turbo = Math.max(0, pl.turbo - 26 * dt);
      this._turboSoundT += dt;
      if (this._turboSoundT > 0.55) {
        this._turboSoundT = 0;
        this._playTurboBurst();
      }
      if (pl.turbo <= 0.5) {
        pl.turboActive = false;
        this._tapTurboTimer = 0;
      }
    } else {
      pl.turboActive = false;
      this._turboSoundT = 0;
      pl.turbo = Math.min(100, pl.turbo + 5.5 * dt);
    }

    const maxSpd = pl.turboActive ? 92 : 58;
    const cruiseSpd = pl.turboActive ? 86 : 46;

    if (!pl.airborne) {
      const accel = (thr >= -0.2 ? 26 : -14) * (pl.turboActive ? 1.45 : 1);
      pl.spd = clamp(pl.spd + accel * dt, 0, maxSpd);
      pl.sprayT += dt;
      if (pl.sprayT > 0.055 && pl.spd > 4) {
        pl.sprayT = 0;
        this._spawnWaterSpray(pl.x, pl.z, pl.h);
      }
      if (pl.spd >= 23) {
        pl.airborne = true;
        pl.everAirborne = true;
        pl.vy = 12.5;
      }
    } else {
      if (thr > 0.1) pl.spd = clamp(pl.spd + (pl.turboActive ? 42 : 24) * thr * dt, 24, maxSpd);
      else if (thr < -0.1) pl.spd = clamp(pl.spd + 22 * thr * dt, 22, maxSpd);
      else pl.spd = lerp(pl.spd, cruiseSpd, Math.min(1, dt * (pl.turboActive ? 3.8 : 1.8)));
    }

    pl.h -= steer * (pl.airborne ? 1.65 : 1.05) * dt;

    let targetRoll = clamp(steer * 0.58, -0.65, 0.65);
    let targetPitch = 0;

    if (pl.maneuver) {
      pl.maneuver.t += dt;
      const u = clamp(pl.maneuver.t / pl.maneuver.dur, 0, 1);
      if (pl.maneuver.type === 'roll') {
        pl.roll = u * Math.PI * 2;
        pl.pitch = 0.08;
      } else if (pl.maneuver.type === 'loop') {
        pl.pitch = u * Math.PI * 2;
        pl.y = pl.maneuver.startY + Math.sin(u * Math.PI) * 20;
        pl.roll = 0;
      } else {
        pl.pitch = Math.sin(u * Math.PI) * 1.35;
        pl.roll = u * Math.PI * 4;
        pl.y = pl.maneuver.startY + Math.sin(u * Math.PI) * 18;
      }
      if (u >= 1) {
        pl.maneuver = null;
        pl.roll = 0;
        pl.pitch = 0;
      }
    } else if (pl.airborne) {
      const ring = r.rings[pl.ringIdx % r.rings.length];
      if (Math.abs(pitchIn) > 0.08) { pl.vy = lerp(pl.vy, 24 * pitchIn, dt * 4.5); targetPitch = 0.34 * pitchIn; }
      else {
        const dy = ring ? (ring.y - pl.y) : 0;
        const autoVy = clamp(dy * 0.16, -9, 9);
        pl.vy = lerp(pl.vy, autoVy, dt * 2.5);
        targetPitch = clamp(pl.vy / 58, -0.25, 0.25);
      }
      pl.y = clamp(pl.y + pl.vy * dt, WATER_Y + 3.5, 650);
      pl.pitch = lerp(pl.pitch, targetPitch, Math.min(1, dt * 6));
      pl.roll = lerp(pl.roll, targetRoll, Math.min(1, dt * 6));
    } else {
      pl.y = WATER_Y;
      pl.pitch = lerp(pl.pitch, pl.spd > 15 ? 0.15 : 0.03, dt * 6);
      pl.roll = lerp(pl.roll, 0, dt * 6);
    }

    pl.x = clamp(pl.x + Math.sin(pl.h) * pl.spd * dt, -1080, 1460);
    pl.z = clamp(pl.z + Math.cos(pl.h) * pl.spd * dt, -1060, 1120);

    pl.group.position.set(pl.x, pl.y, pl.z);
    pl.group.rotation.order = 'YXZ';
    pl.group.rotation.set(-pl.pitch, pl.h, pl.roll);
    pl.prop.rotation.z += dt * (20 + pl.spd * 0.65);

    pl.flameGroup.visible = pl.turboActive;
    if (pl.turboActive) {
      const flick = 0.85 + Math.random() * 0.38;
      pl.flameGroup.scale.set(1.05, 1.05, flick);
    }

    if (this.smokeOn && pl.airborne) {
      pl.smokeT += dt;
      if (pl.smokeT > 0.08) {
        pl.smokeT = 0;
        this._spawnSmoke(pl.x - Math.sin(pl.h) * 3.8, pl.y + 1.2, pl.z - Math.cos(pl.h) * 3.8, this.isNeon ? pl.spec.neonAccent : pl.spec.accent);
      }
    }

    const c508 = this.G.nov && this.G.nov.get ? this.G.nov.get('corridas') : null;
    if (c508 && c508.pop && !c508.pop.hidden) c508.pop.hidden = true;
    document.querySelectorAll('[id*="508"][class*="pop"],.c508Pop,#c508Pop,.cr508').forEach(el => { el.hidden = true; });
    if (this.G.player) {
      this.G.player.x = pl.x;
      this.G.player.y = pl.y + 1.5;
      this.G.player.z = pl.z;
      this.G.player.h = pl.h;
    }

    const target = r.rings[pl.ringIdx % r.rings.length];
    if (target && Math.hypot(target.x - pl.x, target.y - pl.y, target.z - pl.z) < 18.5) {
      this._onPlanePassRing(pl);
    }

    return true;
  }

  cam(camera, dt) {
    if (!this.race || !this.race.player) return false;
    const pl = this.race.player;
    if (this._baseFov == null) this._baseFov = camera.fov || 62;
    const wantFov = pl.turboActive ? this._baseFov + 13 : this._baseFov;
    if (Math.abs(camera.fov - wantFov) > 0.05) {
      camera.fov = lerp(camera.fov, wantFov, Math.min(1, dt * 6));
      camera.updateProjectionMatrix();
    }

    const isCd = this.race.state === 'countdown';
    const dist = isCd ? 24.5 : (pl.airborne ? (pl.turboActive ? 17.5 : 16.0) : 18.5);
    const hOff = isCd ? 7.2 : (pl.airborne ? 5.0 : 5.4);
    const tx = pl.x - Math.sin(pl.h) * dist;
    const tz = pl.z - Math.cos(pl.h) * dist;
    const ty = pl.y + hOff;

    if (this._camSnap) {
      camera.position.set(tx, ty, tz);
      this._camSnap = false;
    } else {
      camera.position.lerp(new THREE.Vector3(tx, ty, tz), Math.min(1, dt * 6.5));
    }
    camera.lookAt(pl.x + Math.sin(pl.h) * 14, pl.y + (isCd ? 1.8 : 2.0), pl.z + Math.cos(pl.h) * 14);
    return true;
  }

  act() {
    if (this.race) return false;
    if (this.nearPortal) {
      this.openMenu();
      return true;
    }
    return false;
  }

  update(dt, t) {
    if (this.portalArch) {
      this.portalArch.rotation.y = t * 0.65;
    }

    if (!this.race && this.G.player) {
      const d = Math.hypot(this.G.player.x - AIR_PORTAL_POS.x, this.G.player.z - AIR_PORTAL_POS.z);
      this.nearPortal = d < 16;
      if (this.promptEl) {
        this.promptEl.hidden = !this.nearPortal;
      }
    } else if (this.promptEl) {
      this.promptEl.hidden = true;
    }

    if (!this.smokeOn) this._syncAguaSmoke();

    for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
      const s = this.smokePuffs[i];
      s.age += dt;
      if (!this.smokeOn || s.age >= s.life) {
        if (s.mesh.parent) s.mesh.parent.remove(s.mesh);
        s.mesh.material.dispose();
        this.smokePuffs.splice(i, 1);
      } else {
        const u = s.age / s.life;
        s.mesh.scale.setScalar(1 + u * 2.1);
        s.mesh.material.opacity = 0.52 * (1 - u);
      }
    }

    for (let i = this.waterSprays.length - 1; i >= 0; i--) {
      const s = this.waterSprays[i];
      s.age += dt;
      if (s.age >= s.life) {
        if (s.mesh.parent) s.mesh.parent.remove(s.mesh);
        s.mesh.material.dispose();
        this.waterSprays.splice(i, 1);
      } else {
        const u = s.age / s.life;
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y += (s.vy - 4.5 * u) * dt;
        s.mesh.position.z += s.vz * dt;
        s.mesh.scale.setScalar(1 + u * 1.4);
        s.mesh.material.opacity = 0.72 * (1 - u);
      }
    }

    if (!this.race) return;
    const r = this.race;

    if (r.state === 'countdown') {
      r.countdown -= dt;
      const num = Math.ceil(r.countdown);
      if (num !== r.lastCdNum && num >= 1 && num <= 3) {
        r.lastCdNum = num;
        this._playCountdownTone(false);
        this._showBanner('✈️ ' + num + '...', '#ffd23f');
      }
      if (r.countdown <= 0) {
        r.state = 'racing';
        this._playCountdownTone(true);
        this._showBanner('🚀 JÁ! Decole da água rumo às argolas!', '#52ffa8');
      }
    } else if (r.state === 'racing') {
      r.elapsed += dt;
    }

    for (let i = 1; i < r.planes.length; i++) {
      this._updatePlaneAI(r.planes[i], dt);
    }

    this._updateRingVisuals();

    const pl = r.player;
    const target = r.rings[pl.ringIdx % r.rings.length];
    if (this.arrow3D && target) {
      this.arrow3D.visible = true;
      this.arrow3D.position.set(pl.x, pl.y + 4.4, pl.z);
      this.arrow3D.lookAt(target.x, target.y, target.z);
    }

    this._updateHud(target);
  }

  _updateHud(target) {
    if (!this.race || !this.hudEl) return;
    const r = this.race;
    const pl = r.player;
    const pos = this._computeStandings();
    const mm = String(Math.floor(r.elapsed / 60)).padStart(2, '0');
    const ss = String(Math.floor(r.elapsed % 60)).padStart(2, '0');
    const kmh = Math.round(pl.spd * 3.6);
    const alt = Math.max(0, Math.round(pl.y - WATER_Y));

    let dirTxt = '⬆️ 0m';
    if (target) {
      const dist = Math.round(Math.hypot(target.x - pl.x, target.y - pl.y, target.z - pl.z));
      const dy = target.y - pl.y;
      const vSym = dy > 16 ? '⬆️' : (dy < -16 ? '⬇️' : '➡️');
      dirTxt = vSym + ' ' + dist + 'm';
    }

    this.hudPosEl.textContent = pos + 'º/5';
    this.hudRingEl.textContent = '⭕ ' + pl.ringsPassed + '/' + r.totalRings;
    this.hudLapEl.textContent = 'V' + Math.min(pl.lap, r.def.laps) + '/' + r.def.laps;
    this.hudTimeEl.textContent = mm + ':' + ss;
    this.hudSpdEl.textContent = kmh + ' km/h · ' + alt + 'm';
    this.hudDirEl.textContent = dirTxt;
    this.hudTurboFill.style.width = Math.round(pl.turbo) + '%';
    this.hudTurboVal.textContent = '🔥 ' + Math.round(pl.turbo) + '%';
    if (this.hudTurboBtn) {
      this.hudTurboBtn.classList.toggle('active', !!pl.turboActive);
    }
  }

  _injectStyles() {
    if (document.getElementById('avioes526Css')) return;
    const st = document.createElement('style');
    st.id = 'avioes526Css';
    st.textContent = [
      '.av526Hud{position:fixed;top:134px;left:50%;transform:translateX(-50%);z-index:28;background:rgba(9,17,32,0.88);color:#f3f8ff;border:1px solid rgba(56,217,255,0.48);border-radius:12px;padding:5px 10px;font:700 12px/1.3 system-ui,sans-serif;display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;max-width:94vw;box-shadow:0 6px 20px rgba(0,0,0,0.4);backdrop-filter:blur(6px)}',
      '.av526Hud[hidden]{display:none!important}',
      '.av526Badge{background:rgba(56,217,255,0.2);color:#7ef9ec;padding:2px 7px;border-radius:99px;font-weight:800;white-space:nowrap}',
      '.av526TurboBox{display:flex;align-items:center;gap:5px;white-space:nowrap}',
      '.av526TurboBar{width:64px;height:8px;background:rgba(255,255,255,0.16);border-radius:99px;overflow:hidden}',
      '.av526TurboFill{height:100%;width:100%;background:linear-gradient(90deg,#ff7b1c,#ffd23f,#38d9ff);transition:width 0.08s linear}',
      '.av526Ctrl{position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:28;background:rgba(9,17,32,0.86);border:1px solid rgba(255,210,63,0.45);border-radius:14px;padding:5px 8px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:center;max-width:95vw;backdrop-filter:blur(6px)}',
      '.av526Ctrl[hidden]{display:none!important}',
      '.av526Btn{background:rgba(255,255,255,0.13);color:#fff;border:1px solid rgba(255,255,255,0.25);border-radius:8px;padding:5px 9px;font:700 11.5px system-ui,sans-serif;cursor:pointer;white-space:nowrap}',
      '.av526Btn:hover{background:rgba(56,217,255,0.26)}',
      '.av526Btn.pri{background:linear-gradient(135deg,#ff7b1c,#ff4b6e);border-color:#ffd23f}',
      '.av526Btn.active{background:linear-gradient(135deg,#ff9f1c,#00e5ff);color:#091120;border-color:#fff}',
      '.av526Btn.off{background:rgba(255,80,80,0.25);border-color:rgba(255,120,120,0.65);color:#ffd6d6}',
      '.av526Banner{position:fixed;top:178px;left:50%;transform:translateX(-50%);z-index:29;background:rgba(9,17,32,0.9);color:#ffd23f;border:1px solid rgba(255,210,63,0.6);border-radius:99px;padding:6px 15px;font:800 14px system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,0.45);pointer-events:none;text-align:center;max-width:90vw}',
      '.av526Banner[hidden]{display:none!important}',
      '.av526Prompt{position:fixed;bottom:92px;left:50%;transform:translateX(-50%);z-index:26;background:rgba(10,18,32,0.9);color:#fff;border:1px solid rgba(56,217,255,0.7);border-radius:99px;padding:7px 14px;font:700 13px system-ui,sans-serif;cursor:pointer}',
      '.av526Prompt[hidden]{display:none!important}',
      '.av526Modal{position:fixed;inset:0;z-index:50;background:rgba(6,11,22,0.72);display:flex;align-items:center;justify-content:center;padding:10px;backdrop-filter:blur(5px)}',
      '.av526Modal[hidden]{display:none!important}',
      '.av526Card{width:min(580px,96vw);max-height:86vh;display:flex;flex-direction:column;background:#0c1628;color:#f1f6ff;border:1px solid rgba(56,217,255,0.48);border-radius:16px;padding:13px;box-shadow:0 18px 44px rgba(0,0,0,0.55);font-family:system-ui,sans-serif}',
      '.av526Head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}',
      '.av526Title{font-size:17px;font-weight:800}',
      '.av526Toolbar{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:8px}',
      '.av526Filters{display:flex;gap:5px;flex-wrap:wrap}',
      '.av526ProgWrap{background:rgba(255,255,255,0.1);border-radius:99px;height:8px;overflow:hidden;margin-bottom:9px}',
      '.av526ProgFill{height:100%;background:linear-gradient(90deg,#00e5ff,#ffd23f);transition:width 0.2s}',
      '.av526List{overflow:auto;flex:1;padding-right:2px}',
      '.av526Row{display:flex;align-items:center;justify-content:space-between;gap:8px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:11px;padding:8px 10px;margin-bottom:7px}',
      '.av526Sub{font-size:11.5px;opacity:0.82;margin-top:2px}',
      '.av526Acts{display:flex;gap:5px;flex-shrink:0}',
      '@media(max-height:440px){.av526Hud{top:38px;padding:3px 7px;font-size:10.5px;gap:5px}.av526Banner{top:76px;font-size:12px;padding:4px 11px}.av526Ctrl{bottom:6px;padding:3px 6px;gap:4px}.av526Btn{padding:3px 7px;font-size:10.5px}}',
      '@media(max-width:460px){.av526Hud{top:46px;font-size:11px;gap:5px}.av526TurboBar{width:46px}.av526Btn{padding:4px 7px;font-size:11px}}',
    ].join('');
    document.head.appendChild(st);
  }

  _buildUI() {
    this.hudEl = makeEl('div', 'av526Hud');
    this.hudEl.id = 'av526Hud';
    this.hudEl.hidden = true;

    this.hudPosEl = makeEl('span', 'av526Badge', '1º/5');
    this.hudRingEl = makeEl('span', '', '⭕ 0/40');
    this.hudLapEl = makeEl('span', '', 'V1/2');
    this.hudTimeEl = makeEl('span', '', '00:00');
    this.hudSpdEl = makeEl('span', '', '0 km/h · 0m');
    this.hudDirEl = makeEl('span', 'av526Badge', '⬆️ 0m');

    const tBox = makeEl('div', 'av526TurboBox');
    this.hudTurboVal = makeEl('span', '', '🔥 100%');
    const tBar = makeEl('div', 'av526TurboBar');
    this.hudTurboFill = makeEl('div', 'av526TurboFill');
    tBar.appendChild(this.hudTurboFill);
    tBox.append(this.hudTurboVal, tBar);

    this.hudEl.append(this.hudPosEl, this.hudRingEl, this.hudLapEl, this.hudTimeEl, this.hudSpdEl, this.hudDirEl, tBox);
    document.body.appendChild(this.hudEl);

    this.ctrlBarEl = makeEl('div', 'av526Ctrl');
    this.ctrlBarEl.id = 'av526Ctrl';
    this.ctrlBarEl.hidden = true;

    this.hudTurboBtn = makeEl('button', 'av526Btn pri', '🔥 Turbo [Shift]');
    this.hudTurboBtn.onclick = () => this.activateTurbo(2.2);

    const bRoll = makeEl('button', 'av526Btn', '🌀 Barril [Q]');
    bRoll.onclick = () => this.triggerManeuver('roll');

    const bLoop = makeEl('button', 'av526Btn', '🔄 Looping [R]');
    bLoop.onclick = () => this.triggerManeuver('loop');

    const bRad = makeEl('button', 'av526Btn', '⚡ Radical [T]');
    bRad.onclick = () => this.triggerManeuver('radical');

    this.hudSmokeBtn = makeEl('button', 'av526Btn', '💨 Fumaça: ON');
    this.hudSmokeBtn.id = 'av526SmokeBtn';
    this.hudSmokeBtn.onclick = () => this.toggleSmoke();

    const bExit = makeEl('button', 'av526Btn', '✕ Sair');
    bExit.onclick = () => this.cancelRace('✈️ Corrida aérea encerrada.');

    this.ctrlBarEl.append(this.hudTurboBtn, bRoll, bLoop, bRad, this.hudSmokeBtn, bExit);
    document.body.appendChild(this.ctrlBarEl);

    this.bannerEl = makeEl('div', 'av526Banner');
    this.bannerEl.id = 'av526Banner';
    this.bannerEl.hidden = true;
    document.body.appendChild(this.bannerEl);

    this.promptEl = makeEl('button', 'av526Prompt', '✈️ Abrir 10 Corridas Aéreas [E]');
    this.promptEl.id = 'av526Prompt';
    this.promptEl.hidden = true;
    this.promptEl.onclick = () => this.openMenu();
    document.body.appendChild(this.promptEl);

    this.modalEl = makeEl('div', 'av526Modal');
    this.modalEl.id = 'av526Modal';
    this.modalEl.hidden = true;
    this.modalEl.onclick = (e) => { if (e.target === this.modalEl) this.closeMenu(); };
    this.cardEl = makeEl('div', 'av526Card');
    this.modalEl.appendChild(this.cardEl);
    document.body.appendChild(this.modalEl);
  }

  openMenu() {
    this.menuOpen = true;
    this._renderMenu();
    this.modalEl.hidden = false;
  }

  closeMenu() {
    this.menuOpen = false;
    this.modalEl.hidden = true;
  }

  _renderMenu() {
    const card = this.cardEl;
    while (card.firstChild) card.removeChild(card.firstChild);

    const doneCount = AIR_RACES.filter(r => this.progress.medals[r.id] && this.progress.medals[r.id] !== 'none').length;

    const head = makeEl('div', 'av526Head');
    head.appendChild(makeEl('div', 'av526Title', '✈️ 10 Corridas Aéreas (' + doneCount + '/10)'));
    const closeBtn = makeEl('button', 'av526Btn', '✕');
    closeBtn.onclick = () => this.closeMenu();
    head.appendChild(closeBtn);
    card.appendChild(head);

    const progWrap = makeEl('div', 'av526ProgWrap');
    const progFill = makeEl('div', 'av526ProgFill');
    progFill.style.width = (doneCount * 10) + '%';
    progWrap.appendChild(progFill);
    card.appendChild(progWrap);

    const toolbar = makeEl('div', 'av526Toolbar');
    const filters = makeEl('div', 'av526Filters');
    const defs = [
      ['all', 'Todos (10)'],
      ['pending', 'Pendentes (' + (10 - doneCount) + ')'],
      ['done', 'Concluídas (' + doneCount + ')'],
    ];
    for (const [key, lbl] of defs) {
      const fb = makeEl('button', 'av526Btn' + (this.filterMode === key ? ' pri' : ''), lbl);
      fb.onclick = () => { this.filterMode = key; this._renderMenu(); };
      filters.appendChild(fb);
    }

    this.menuSmokeBtn = makeEl('button', 'av526Btn' + (this.smokeOn ? '' : ' off'), this.smokeOn ? '💨 Fumaça: Ligada' : '🚫 Sem Fumaça (Ativo)');
    this.menuSmokeBtn.id = 'av526MenuSmokeBtn';
    this.menuSmokeBtn.onclick = () => { this.toggleSmoke(); this._renderMenu(); };

    toolbar.append(filters, this.menuSmokeBtn);
    card.appendChild(toolbar);

    const list = makeEl('div', 'av526List');
    for (let i = 0; i < AIR_RACES.length; i++) {
      const r = AIR_RACES[i];
      const medal = this.progress.medals[r.id] || 'none';
      const isDone = medal !== 'none';
      if (this.filterMode === 'pending' && isDone) continue;
      if (this.filterMode === 'done' && !isDone) continue;

      const row = makeEl('div', 'av526Row');
      const info = makeEl('div');
      const mIcon = isDone ? (' ' + MEDAL_ICON[medal]) : '';
      const nm = makeEl('div', '', (i + 1) + '. ' + (this.isNeon ? r.neonName : r.name) + mIcon);
      nm.style.fontWeight = '800';
      const minStr = Math.floor(r.targetSec / 60) + 'm' + String(r.targetSec % 60).padStart(2, '0') + 's';
      const best = this.progress.bestPlace[r.id] ? (' · Melhor: ' + this.progress.bestPlace[r.id] + 'º/5') : '';
      const sub = makeEl('div', 'av526Sub', r.zone + ' · ' + r.rings.length + ' argolas · ' + r.laps + ' voltas · ~' + minStr + ' · 1º $' + r.prize[0] + best);
      info.append(nm, sub);

      const acts = makeEl('div', 'av526Acts');
      const gpsBtn = makeEl('button', 'av526Btn', '📍 GPS');
      gpsBtn.onclick = () => {
        if (this.G.gps && this.G.gps.setTarget) this.G.gps.setTarget(r.startWater.x, r.startWater.z, this.isNeon ? r.neonName : r.name);
        this.closeMenu();
        if (this.G.ui && this.G.ui.toast) this.G.ui.toast('📍 GPS marcado para ' + (this.isNeon ? r.neonName : r.name), 2000);
      };
      const goBtn = makeEl('button', 'av526Btn pri', '✈️ Iniciar');
      goBtn.dataset.airRace = String(i);
      goBtn.onclick = () => this.startRace(i);
      acts.append(gpsBtn, goBtn);

      row.append(info, acts);
      list.appendChild(row);
    }
    card.appendChild(list);
  }

  _hookPhone() {
    const ui = this.G.ui;
    if (!ui || ui._avioes526Hooked) return;
    ui._avioes526Hooked = true;

    const origHome = ui.phoneHome.bind(ui);
    ui.phoneHome = () => {
      origHome();
      const apps = document.querySelector('#phBody .apps');
      if (!apps || apps.querySelector('[data-p="avioes526"]')) return;
      const btn = document.createElement('button');
      btn.className = 'app';
      btn.dataset.p = 'avioes526';
      const ic = document.createElement('i');
      ic.style.background = this.isNeon
        ? 'linear-gradient(135deg,#00e5ff,#7048e8)'
        : 'linear-gradient(135deg,#ff7b1c,#ffd23f)';
      ic.textContent = '✈️';
      btn.appendChild(ic);
      btn.appendChild(document.createTextNode('10 Corridas Aéreas'));
      btn.onclick = () => {
        if (ui.closePhone) ui.closePhone();
        this.openMenu();
      };
      apps.insertBefore(btn, apps.firstChild);
    };

    const origPage = ui.phonePage.bind(ui);
    ui.phonePage = (p) => {
      if (p === 'avioes526') {
        if (ui.closePhone) ui.closePhone();
        this.openMenu();
        return;
      }
      origPage(p);
    };
  }

  _hookMap() {
    HOOKS.map.push((g, X, Z) => {
      g.fillStyle = this.isNeon ? '#00f0ff' : '#ff9f1c';
      g.beginPath();
      g.arc(X(AIR_PORTAL_POS.x), Z(AIR_PORTAL_POS.z), 4.6, 0, Math.PI * 2);
      g.fill();
      if (this.race && this.race.rings) {
        const cur = this.race.rings[this.race.player.ringIdx % this.race.rings.length];
        if (cur) {
          g.strokeStyle = '#ffd23f';
          g.lineWidth = 2;
          g.beginPath();
          g.arc(X(cur.x), Z(cur.z), 5.5, 0, Math.PI * 2);
          g.stroke();
        }
      }
    });
  }

  _hookKeys() {
    window.addEventListener('keydown', (e) => {
      if (this.menuOpen && e.code === 'Escape') { this.closeMenu(); return; }
      if (e.code === 'KeyF' && (this.race || (this.G.nov && this.G.nov.get && this.G.nov.get('agua523') && this.G.nov.get('agua523').activePlane))) {
        this.toggleSmoke();
        return;
      }
      if (!this.race) return;
      if (e.code === 'Space' || e.code === 'ArrowUp') this._keys.up = true;
      if (e.code === 'KeyC' || e.code === 'ControlLeft' || e.code === 'ArrowDown') this._keys.down = true;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyN') this._keys.turbo = true;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') this._keys.left = true;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') this._keys.right = true;
      if (e.code === 'KeyW') this._keys.thr = true;
      if (e.code === 'KeyS') this._keys.brk = true;
      if (e.code === 'KeyQ') this.triggerManeuver('roll');
      if (e.code === 'KeyR') this.triggerManeuver('loop');
      if (e.code === 'KeyT') this.triggerManeuver('radical');
      if (e.code === 'Escape') this.cancelRace('✈️ Corrida aérea encerrada.');
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') this._keys.up = false;
      if (e.code === 'KeyC' || e.code === 'ControlLeft' || e.code === 'ArrowDown') this._keys.down = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyN') this._keys.turbo = false;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') this._keys.left = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') this._keys.right = false;
      if (e.code === 'KeyW') this._keys.thr = false;
      if (e.code === 'KeyS') this._keys.brk = false;
    });
  }
}
