// t523 (ACDM-27 — t517u): Corridas de Jet Ski Aquáticas (8 jogadores), Cones Flutuantes, Argolas Sonoras,
// Flecha Direcional 3D, Rampas Aquáticas com Placas de Vidro Quebráveis (artes da cidade) e 5 Hidroaviões Acrobáticos.
// 100% lazy-load via src/t483.js (0 KB no download inicial t432).
// 100% original (ecossistema Solara / Neon), 100% DOM API segura (zero innerHTML/eval/Function), anti-adulteração localStorage.
import * as THREE from 'three';
import { clamp, lerp, angDiff, canvasTex } from './util.js';
import { WATER_Y, HOOKS, boatable, SHORE_X } from './world.js';
import { Vehicle } from './vehicles.js';
import { waveH } from './env.js';

const ROAD_HALF_W = 18;
const RAMP_REGEN_SEC = 12;

export const JET_CIRCUITS = [
  { id: 'baia-solar', name: 'Baía Solar', neonName: 'Baía Neon', laps: 2, cx: -115, cz: 0, rx: 82, rz: 220, wx: 10, wz: 10, rings: 12, ramps: 3, prize: [750, 450, 260], desc: 'Circuito largo na baía entre os prédios com águas abertas.' },
  { id: 'orla-turbo', name: 'Orla Turbo', neonName: 'Orla Cyber', laps: 2, cx: -115, cz: -140, rx: 84, rz: 190, wx: 14, wz: 12, rings: 12, ramps: 3, prize: [900, 540, 320], desc: 'Curvas em S rápidas na baía norte com 3 rampas de vidro.' },
  { id: 'anel-ondas', name: 'Anel das Ondas', neonName: 'Anel Holográfico', laps: 2, cx: -115, cz: 140, rx: 84, rz: 190, wx: 14, wz: 12, rings: 12, ramps: 3, prize: [1050, 620, 360], desc: 'Pista sul técnica na baía com argolas sequenciais.' },
  { id: 'desafio-saltos', name: 'Desafio dos Saltos', neonName: 'Salto Quântico', laps: 2, cx: -115, cz: 0, rx: 92, rz: 310, wx: 12, wz: 14, rings: 14, ramps: 3, prize: [1200, 720, 420], desc: 'Retas longas de alta velocidade e grandes saltos na baía.' },
  { id: 'gp-oceano', name: 'GP da Praia', neonName: 'GP Orla Neon', laps: 2, cx: 485, cz: 295, rx: 62, rz: 115, wx: 10, wz: 10, rings: 12, ramps: 3, prize: [1500, 900, 520], desc: 'Grande prêmio de 8 pilotos nas águas abertas da praia sul.' },
];

const RIVAL_ROSTER = [
  { name: 'Lia Marola', neonName: 'Kira Volt', col: 0xff4b6e },
  { name: 'Davi Espuma', neonName: 'Zed Pulse', col: 0x1ee6d6 },
  { name: 'Nina Vento', neonName: 'Nova Flux', col: 0xffd23f },
  { name: 'Caio Onda', neonName: 'Rico Cyber', col: 0x39e578 },
  { name: 'Bia Coral', neonName: 'Lyra Prism', col: 0xff8a2b },
  { name: 'Léo Brisa', neonName: 'Vex Orbit', col: 0x4da6ff },
  { name: 'Mel Solar', neonName: 'Sora Synth', col: 0xb666ff },
];

const FREE_RAMPS = [
  { x: 438, z: 165, h: 0.04, art: 0 },
  { x: 438, z: 365, h: -0.04, art: 1 },
  { x: -95, z: -120, h: 0.0, art: 2 },
  { x: -135, z: 120, h: Math.PI, art: 3 },
];

export const SEAPLANE_SPECS = [
  { id: 'sp1', name: 'Águia Solar S1', neonName: 'Águia Neon S1', x: 416, z: 230, h: 1.35, body: 0xf6f8fb, accent: 0xff7b1c, trim: 0xffd23f, smoke: 0xffb84d },
  { id: 'sp2', name: 'Maré Turbo X2', neonName: 'Cyber Maré X2', x: 418, z: 250, h: 1.38, body: 0x1866b8, accent: 0x26e6d8, trim: 0xffffff, smoke: 0x4df2ff },
  { id: 'sp3', name: 'Brisa Rubi R3', neonName: 'Laser Rubi R3', x: 420, z: 270, h: 1.42, body: 0xd92646, accent: 0x1f2530, trim: 0xe6edf5, smoke: 0xff5c8a },
  { id: 'sp4', name: 'Horizonte Esmeralda E4', neonName: 'Vértice Esmeralda E4', x: 422, z: 290, h: 1.45, body: 0x18a367, accent: 0xffd23f, trim: 0x15222b, smoke: 0x52ffa8 },
  { id: 'sp5', name: 'Prismático 2088 P5', neonName: 'Prisma 2088 P5', x: 424, z: 310, h: 1.48, body: 0x6b46e5, accent: 0x29f0ff, trim: 0xf4f7fb, smoke: 0xc27dff },
];

const PORTAL_POS = { x: 428, z: 205 };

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

const CITY_ART_CACHE = new Map();
function getCityArtTex(idx, isNeon) {
  const key = (isNeon ? 'nd_' : 'sb_') + (idx % 4);
  if (CITY_ART_CACHE.has(key)) return CITY_ART_CACHE.get(key);
  const tex = canvasTex(256, 128, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h * 0.72);
    if (isNeon) {
      const palettes = [
        ['#090d28', '#2a1259', '#ff2e97'],
        ['#07172e', '#103b66', '#00e5ff'],
        ['#14092c', '#5b146b', '#ff6b35'],
        ['#081024', '#1f2366', '#38f9d7'],
      ][idx % 4];
      sky.addColorStop(0, palettes[0]);
      sky.addColorStop(0.58, palettes[1]);
      sky.addColorStop(1, palettes[2]);
    } else {
      const palettes = [
        ['#0e3b70', '#ff6b4a', '#ffd166'],
        ['#0b6aa8', '#2ec4b6', '#ffea99'],
        ['#1d2b64', '#f88379', '#ffe19c'],
        ['#005f99', '#38b6ff', '#fff0b3'],
      ][idx % 4];
      sky.addColorStop(0, palettes[0]);
      sky.addColorStop(0.55, palettes[1]);
      sky.addColorStop(1, palettes[2]);
    }
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);

    const sx = w * (0.28 + (idx % 3) * 0.22), sy = h * 0.42, sr = 42;
    const sun = c.createRadialGradient(sx, sy, 4, sx, sy, sr);
    sun.addColorStop(0, '#fffdf2');
    sun.addColorStop(0.65, isNeon ? '#ff4db8' : '#ffd23f');
    sun.addColorStop(1, 'rgba(255,210,63,0)');
    c.fillStyle = sun;
    c.beginPath(); c.arc(sx, sy, sr, 0, Math.PI * 2); c.fill();

    const baseY = h * 0.72;
    const seed = (idx + 1) * 37;
    for (let i = 0; i < 18; i++) {
      const bw = 18 + ((seed + i * 19) % 24);
      const bh = 38 + ((seed + i * 31) % 92);
      const bx = i * 28 + ((i % 2) * 4);
      c.fillStyle = isNeon ? '#0f132e' : '#142a46';
      c.fillRect(bx, baseY - bh, bw, bh);
      c.fillStyle = isNeon ? (i % 2 ? '#29f0ff' : '#ff4fb8') : '#ffe89c';
      for (let wy = baseY - bh + 8; wy < baseY - 8; wy += 10) {
        for (let wx = bx + 4; wx < bx + bw - 5; wx += 7) {
          if (((wx + wy + i) % 3) !== 0) c.fillRect(wx, wy, 3, 5);
        }
      }
    }

    c.strokeStyle = isNeon ? '#1a0f3a' : '#0d2238';
    c.lineWidth = 4;
    for (const px of [44, 462]) {
      c.beginPath(); c.moveTo(px, baseY); c.quadraticCurveTo(px + (px < 200 ? 12 : -12), baseY - 36, px + (px < 200 ? 6 : -6), baseY - 62); c.stroke();
      const tx = px + (px < 200 ? 6 : -6), ty = baseY - 62;
      c.fillStyle = isNeon ? '#22154d' : '#10344f';
      for (let a = 0; a < 5; a++) {
        const ang = -2.6 + a * 0.65;
        c.beginPath(); c.ellipse(tx + Math.cos(ang) * 14, ty + Math.sin(ang) * 6, 15, 4, ang, 0, Math.PI * 2); c.fill();
      }
    }

    const sea = c.createLinearGradient(0, baseY, 0, h);
    sea.addColorStop(0, isNeon ? '#1a0f44' : '#0e5b8c');
    sea.addColorStop(1, isNeon ? '#080a1c' : '#082c4a');
    c.fillStyle = sea;
    c.fillRect(0, baseY, w, h - baseY);
    c.fillStyle = isNeon ? 'rgba(41,240,255,0.35)' : 'rgba(255,220,120,0.4)';
    for (let k = 0; k < 8; k++) {
      const rw = 64 - k * 6;
      c.fillRect(sx - rw / 2, baseY + 6 + k * 8, rw, 3);
    }

    const labels = isNeon
      ? ['NEON DISTRITO', 'ORLA CYBER 2088', 'BAÍA HOLOGRÁFICA', 'HORIZONTE NEON']
      : ['SOLARA BAY', 'ORLA DO SOL', 'BAÍA DE MIAMI', 'HORIZONTE SOLAR'];
    c.font = '800 28px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = 'rgba(255,255,255,0.92)';
    c.shadowColor = isNeon ? '#00e5ff' : '#0b2239';
    c.shadowBlur = 10;
    c.fillText(labels[idx % 4], w / 2, 34);
    c.shadowBlur = 0;

    const sheen = c.createLinearGradient(0, 0, w, h);
    sheen.addColorStop(0, 'rgba(255,255,255,0.22)');
    sheen.addColorStop(0.35, 'rgba(255,255,255,0.03)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0.18)');
    sheen.addColorStop(0.65, 'rgba(255,255,255,0.02)');
    sheen.addColorStop(1, 'rgba(255,255,255,0.15)');
    c.fillStyle = sheen;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = isNeon ? 'rgba(41,240,255,0.85)' : 'rgba(255,255,255,0.85)';
    c.lineWidth = 8;
    c.strokeRect(4, 4, w - 8, h - 8);
  });
  CITY_ART_CACHE.set(key, tex);
  return tex;
}

function buildCircuitPath(def) {
  const N = 160;
  const pts = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const x = def.cx + Math.cos(a) * def.rx + Math.sin(a * 2) * def.wx;
    const z = def.cz + Math.sin(a) * def.rz + Math.cos(a * 3) * def.wz;
    pts.push({ x, z, s: 0, h: 0 });
  }
  let L = 0;
  for (let i = 0; i < N; i++) {
    const p = pts[i], q = pts[(i + 1) % N];
    p.s = L;
    p.h = Math.atan2(q.x - p.x, q.z - p.z);
    L += Math.hypot(q.x - p.x, q.z - p.z);
  }
  function at(s, lat = 0) {
    let ss = ((s % L) + L) % L;
    let lo = 0, hi = N - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (pts[mid].s <= ss) lo = mid; else hi = mid - 1;
    }
    const i = lo, j = (i + 1) % N;
    const a = pts[i], b = pts[j];
    const segLen = (j === 0 ? L : b.s) - a.s;
    const u = segLen > 1e-4 ? (ss - a.s) / segLen : 0;
    const x0 = a.x + (b.x - a.x) * u;
    const z0 = a.z + (b.z - a.z) * u;
    const h = a.h + angDiff(a.h, b.h) * u;
    const rx = Math.cos(h), rz = -Math.sin(h);
    return { x: x0 + rx * lat, z: z0 + rz * lat, h, s: ss };
  }
  function locate(x, z, hint = 0) {
    let bestI = 0, bestD2 = Infinity;
    const span = hint != null ? 24 : N;
    for (let k = -span; k <= span; k++) {
      const i = ((hint + k) % N + N) % N;
      const dx = pts[i].x - x, dz = pts[i].z - z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) { bestD2 = d2; bestI = i; }
    }
    if (bestD2 > 1600) {
      for (let i = 0; i < N; i++) {
        const dx = pts[i].x - x, dz = pts[i].z - z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestD2) { bestD2 = d2; bestI = i; }
      }
    }
    const p = pts[bestI];
    return { i: bestI, s: p.s, d: Math.sqrt(bestD2) };
  }
  return { pts, N, L, at, locate };
}

export class Agua523 {
  constructor(G) {
    this.G = G;
    this.isNeon = /neon/i.test(document.title || '') || String(G.SAVE_KEY || '').startsWith('nd');
    this.keyPrefix = this.isNeon ? 'nd' : 'mbd';
    this.storeKey = this.keyPrefix + '-agua523-v1';

    this.root = new THREE.Group();
    this.root.name = 'agua523';
    G.scene.add(this.root);

    this.raceGroup = new THREE.Group();
    this.raceGroup.name = 'agua523Race';
    this.root.add(this.raceGroup);

    this.tampered = false;
    this.progress = this._loadProgress();

    this._ringSoundsPlayed = 0;
    this._glassSoundsPlayed = 0;
    this._splashSoundsPlayed = 0;
    this._maneuversCount = 0;
    this._glassBrokenTotal = 0;
    this._noiseBuf = null;

    this.race = null;
    this.menuOpen = false;
    this.nearPortal = false;
    this.nearPlane = null;
    this.activePlane = null;
    this._planeKeys = { up: false, down: false, roll: false, loop: false };

    this.freeRamps = [];
    this.raceRamps = [];
    this.shards = [];
    this.splashes = [];
    this.smokePuffs = [];
    this.seaplanes = [];

    this._initSharedVisuals();
    this._buildPortal();
    this._buildFreeRamps();
    this._buildSeaplanes();
    this._buildArrow3D();
    this._injectStyles();
    this._buildUI();
    this._hookPhone();
    this._hookMap();
    this._hookKeys();
  }

  _defaultProgress() {
    return { v: 1, medals: {}, bestPlace: {}, wins: 0, glassBroken: 0, maneuvers: 0 };
  }

  _sign(data) {
    const core = JSON.stringify({
      v: data.v,
      medals: data.medals,
      bestPlace: data.bestPlace,
      wins: data.wins,
      glassBroken: data.glassBroken,
      maneuvers: data.maneuvers,
    });
    return fnv1a('agua523::' + this.keyPrefix + '::' + core);
  }

  _loadProgress() {
    try {
      const raw = localStorage.getItem(this.storeKey);
      if (!raw) return this._defaultProgress();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || parsed.v !== 1 || typeof parsed.sig !== 'string') {
        this.tampered = true;
        const clean = this._defaultProgress();
        this._saveProgress(clean);
        return clean;
      }
      const expected = this._sign(parsed);
      if (parsed.sig !== expected) {
        this.tampered = true;
        const clean = this._defaultProgress();
        this._saveProgress(clean);
        return clean;
      }
      return {
        v: 1,
        medals: parsed.medals && typeof parsed.medals === 'object' ? parsed.medals : {},
        bestPlace: parsed.bestPlace && typeof parsed.bestPlace === 'object' ? parsed.bestPlace : {},
        wins: Number.isFinite(parsed.wins) && parsed.wins >= 0 ? Math.floor(parsed.wins) : 0,
        glassBroken: Number.isFinite(parsed.glassBroken) && parsed.glassBroken >= 0 ? Math.floor(parsed.glassBroken) : 0,
        maneuvers: Number.isFinite(parsed.maneuvers) && parsed.maneuvers >= 0 ? Math.floor(parsed.maneuvers) : 0,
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
        bestPlace: data.bestPlace || {},
        wins: data.wins || 0,
        glassBroken: data.glassBroken || 0,
        maneuvers: data.maneuvers || 0,
      };
      payload.sig = this._sign(payload);
      localStorage.setItem(this.storeKey, JSON.stringify(payload));
    } catch (_) {}
  }

  reloadProgress() {
    this.tampered = false;
    this.progress = this._loadProgress();
    return { tampered: this.tampered, progress: this.progress };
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
    const len = Math.floor(ctx.sampleRate * 0.35);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1);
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
      const freqs = [660, 880, 1320];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx === 2 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.045);
        osc.frequency.exponentialRampToValueAtTime(f * 1.12, now + idx * 0.045 + 0.14);
        g.gain.setValueAtTime(0.001, now + idx * 0.045);
        g.gain.linearRampToValueAtTime(0.14, now + idx * 0.045 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.045 + 0.22);
        osc.connect(g);
        g.connect(dest);
        osc.start(now + idx * 0.045);
        osc.stop(now + idx * 0.045 + 0.24);
      });
    } catch (_) {}
  }

  _playGlassBreakSound() {
    this._glassSoundsPlayed++;
    const ctx = this._getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const dest = (this.G.audio && this.G.audio.master) ? this.G.audio.master : ctx.destination;
      const src = ctx.createBufferSource();
      src.buffer = this._getNoiseBuf(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2400, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      src.connect(hp); hp.connect(g); g.connect(dest);
      src.start(now); src.stop(now + 0.28);
      const pings = [2950, 3820, 4650, 5400, 3310];
      pings.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const og = ctx.createGain();
        osc.type = 'triangle';
        const st = now + idx * 0.028;
        osc.frequency.setValueAtTime(f, st);
        osc.frequency.exponentialRampToValueAtTime(f * 0.72, st + 0.14);
        og.gain.setValueAtTime(0.09, st);
        og.gain.exponentialRampToValueAtTime(0.0008, st + 0.16);
        osc.connect(og); og.connect(dest);
        osc.start(st); osc.stop(st + 0.17);
      });
    } catch (_) {}
  }

  _playSplashSound() {
    this._splashSoundsPlayed++;
    const ctx = this._getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const dest = (this.G.audio && this.G.audio.master) ? this.G.audio.master : ctx.destination;
      const src = ctx.createBufferSource();
      src.buffer = this._getNoiseBuf(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(750, now);
      bp.frequency.exponentialRampToValueAtTime(260, now + 0.3);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      src.connect(bp); bp.connect(g); g.connect(dest);
      src.start(now); src.stop(now + 0.34);
    } catch (_) {}
  }

  _playBeep(high = false) {
    const ctx = this._getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const dest = (this.G.audio && this.G.audio.master) ? this.G.audio.master : ctx.destination;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(high ? 980 : 520, now);
      g.gain.setValueAtTime(0.13, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (high ? 0.28 : 0.14));
      osc.connect(g); g.connect(dest);
      osc.start(now); osc.stop(now + 0.3);
    } catch (_) {}
  }

  _initSharedVisuals() {
    this._dummy = new THREE.Object3D();
    const shardGeo = new THREE.BoxGeometry(0.48, 0.42, 0.08);
    const shardMat = new THREE.MeshStandardMaterial({
      color: this.isNeon ? 0x9ef6ff : 0xdbf4ff,
      emissive: this.isNeon ? 0x199cb8 : 0x2b6e94,
      emissiveIntensity: 0.4,
      roughness: 0.12,
      metalness: 0.35,
      transparent: true,
      opacity: 0.85,
    });
    this.shardPool = new THREE.InstancedMesh(shardGeo, shardMat, 112);
    this.shardPool.count = 0;
    this.shardPool.frustumCulled = false;
    this.root.add(this.shardPool);

    const spGeo = new THREE.TorusGeometry(1.2, 0.18, 6, 16);
    spGeo.rotateX(Math.PI / 2);
    const spMat = new THREE.MeshBasicMaterial({ color: 0xe8fbff, transparent: true, opacity: 0.72, depthWrite: false });
    this.splashPool = new THREE.InstancedMesh(spGeo, spMat, 24);
    this.splashPool.count = 0;
    this.splashPool.frustumCulled = false;
    this.root.add(this.splashPool);

    const smGeo = new THREE.SphereGeometry(0.75, 8, 6);
    const smMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.62, depthWrite: false });
    this.smokePool = new THREE.InstancedMesh(smGeo, smMat, 90);
    const _wCol = new THREE.Color(0xffffff);
    for (let i = 0; i < 90; i++) this.smokePool.setColorAt(i, _wCol);
    this.smokePool.instanceColor.needsUpdate = true;
    this.smokePool.count = 0;
    this.smokePool.frustumCulled = false;
    this.root.add(this.smokePool);
  }

  _spawnShards(x, y, z, heading) {
    const fx = Math.sin(heading), fz = Math.cos(heading);
    const rx = Math.cos(heading), rz = -Math.sin(heading);
    for (let i = 0; i < 28; i++) {
      if (this.shards.length >= 112) this.shards.shift();
      const spread = (Math.random() - 0.5) * 7.2;
      const sy = (Math.random() - 0.5) * 3.4;
      const spd = 8 + Math.random() * 14;
      this.shards.push({
        x: x + rx * spread,
        y: y + sy,
        z: z + rz * spread,
        vx: fx * spd + rx * (Math.random() - 0.5) * 9,
        vy: 2.5 + Math.random() * 7.5,
        vz: fz * spd + rz * (Math.random() - 0.5) * 9,
        rx: Math.random() * 6,
        ry: Math.random() * 6,
        rz: Math.random() * 6,
        vr: (Math.random() - 0.5) * 14,
        sc: 0.55 + Math.random() * 0.9,
        life: 2.6,
      });
    }
  }

  _spawnSplash(x, z, scale = 1) {
    if (this.splashes.length >= 24) this.splashes.shift();
    this.splashes.push({ x, z, t: 0, maxT: 0.85, scale });
  }

  _spawnSmoke(x, y, z, colHex) {
    if (this.smokePuffs.length >= 90) this.smokePuffs.shift();
    this.smokePuffs.push({ x, y, z, t: 0, maxT: 2.2, col: new THREE.Color(colHex) });
  }

  _buildPortal() {
    const g = new THREE.Group();
    g.position.set(PORTAL_POS.x, WATER_Y, PORTAL_POS.z);
    const colA = this.isNeon ? 0x29f0ff : 0x19d4c6;
    const colB = this.isNeon ? 0xff4fb8 : 0xffc93c;
    const matA = new THREE.MeshStandardMaterial({ color: colA, emissive: colA, emissiveIntensity: 0.55, roughness: 0.3 });
    const matB = new THREE.MeshStandardMaterial({ color: colB, emissive: colB, emissiveIntensity: 0.5, roughness: 0.25 });

    for (const s of [-1, 1]) {
      const buoy = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 1.0, 12), matB);
      buoy.position.set(s * 8, 0.3, 0);
      g.add(buoy);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 7.6, 10), matA);
      pillar.position.set(s * 8, 4.1, 0);
      g.add(pillar);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.65, 0.65), matA);
    bar.position.set(0, 7.9, 0);
    g.add(bar);

    const signTex = canvasTex(512, 96, (c, w, h) => {
      c.fillStyle = this.isNeon ? '#100c2b' : '#0b2540';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = this.isNeon ? '#29f0ff' : '#ffd23f';
      c.lineWidth = 6;
      c.strokeRect(3, 3, w - 6, h - 6);
      c.font = '800 32px sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#ffffff';
      c.fillText('🚤 CORRIDAS JET SKI · 8 PILOTOS', w / 2, h / 2);
    });
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(14.5, 2.7),
      new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
    );
    sign.position.set(0, 6.2, 0);
    g.add(sign);

    this.portalGroup = g;
    this.root.add(g);
  }

  _createRampWithGlass(x, z, h, artIdx, parentGroup) {
    const g = new THREE.Group();
    g.position.set(x, WATER_Y, z);
    g.rotation.y = h;

    const deckTex = canvasTex(256, 256, (c, w, h2) => {
      c.fillStyle = this.isNeon ? '#151a38' : '#184b73';
      c.fillRect(0, 0, w, h2);
      c.fillStyle = this.isNeon ? '#29f0ff' : '#ffd23f';
      for (let y = 24; y < h2; y += 54) {
        c.beginPath();
        c.moveTo(w * 0.18, y + 26);
        c.lineTo(w * 0.5, y);
        c.lineTo(w * 0.82, y + 26);
        c.lineTo(w * 0.82, y + 40);
        c.lineTo(w * 0.5, y + 14);
        c.lineTo(w * 0.18, y + 40);
        c.closePath();
        c.fill();
      }
    });
    const rampMat = new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.45, metalness: 0.15 });
    const rampMesh = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.5, 9.2), rampMat);
    rampMesh.position.set(0, 1.05, 0);
    rampMesh.rotation.x = -0.26;
    g.add(rampMesh);

    const flMat = new THREE.MeshStandardMaterial({
      color: this.isNeon ? 0xff4fb8 : 0xff7a1f,
      emissive: this.isNeon ? 0xff4fb8 : 0x552200,
      emissiveIntensity: this.isNeon ? 0.4 : 0.1,
      roughness: 0.35,
    });
    for (const s of [-3.7, 3.7]) {
      const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 9.4, 10), flMat);
      fl.rotation.x = Math.PI / 2;
      fl.position.set(s, 0.15, 0);
      g.add(fl);
    }

    const glassZ = 11.2;
    const glassY = 4.5;
    const frameMat = new THREE.MeshStandardMaterial({
      color: this.isNeon ? 0x29f0ff : 0xe9eef4,
      emissive: this.isNeon ? 0x168ea8 : 0x223344,
      emissiveIntensity: 0.35,
      metalness: 0.65,
      roughness: 0.25,
    });
    // Open-sky side pylons (no overhead crossbar, pushed wider, zero collision)
    const capMat = new THREE.MeshStandardMaterial({
      color: this.isNeon ? 0xff4fb8 : 0xffd23f,
      emissive: this.isNeon ? 0xff4fb8 : 0xff9d00,
      emissiveIntensity: 0.75,
      roughness: 0.25,
    });
    for (const s of [-5.6, 5.6]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.24, 3.6, 8), frameMat);
      post.position.set(s, 1.8, glassZ);
      g.add(post);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), capMat);
      cap.position.set(s, 3.7, glassZ);
      g.add(cap);
    }

    const glassMat = new THREE.MeshStandardMaterial({
      map: getCityArtTex(artIdx, this.isNeon),
      transparent: true,
      opacity: 0.88,
      roughness: 0.12,
      metalness: 0.2,
      side: THREE.DoubleSide,
    });
    const glassMesh = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 4.2), glassMat);
    glassMesh.position.set(0, glassY, glassZ);
    g.add(glassMesh);

    parentGroup.add(g);

    const fx = Math.sin(h), fz = Math.cos(h);
    return {
      group: g,
      glassMesh,
      x,
      z,
      h,
      artIdx,
      gx: x + fx * glassZ,
      gy: WATER_Y + glassY,
      gz: z + fz * glassZ,
      broken: false,
      regenT: 0,
      cd: 0,
    };
  }

  _buildFreeRamps() {
    for (const r of FREE_RAMPS) {
      this.freeRamps.push(this._createRampWithGlass(r.x, r.z, r.h, r.art, this.root));
    }
  }

  _breakGlassPane(ramp, triggerVehicle) {
    if (!ramp || ramp.broken) return false;
    ramp.broken = true;
    ramp.regenT = RAMP_REGEN_SEC;
    if (ramp.glassMesh) ramp.glassMesh.visible = false;
    this._spawnShards(ramp.gx, ramp.gy, ramp.gz, ramp.h);
    this._playGlassBreakSound();
    this._glassBrokenTotal++;
    this.progress.glassBroken = (this.progress.glassBroken || 0) + 1;
    this._saveProgress();
    if (this.G.addMoney) this.G.addMoney(75);
    if (this.race) this.race.pts += 100;
    if (this.G.ui && this.G.ui.toast) {
      this.G.ui.toast('💥 Vidro da Cidade estilhaçado! +$75 · +100 pts', 1900);
    }
    if (triggerVehicle && this.G.shake) this.G.shake(0.28);
    return true;
  }

  _updateRampList(list, dt, v) {
    for (const r of list) {
      if (r.cd > 0) r.cd = Math.max(0, r.cd - dt);
      if (r.broken) {
        r.regenT -= dt;
        if (r.regenT <= 0) {
          r.broken = false;
          if (r.glassMesh) r.glassMesh.visible = true;
        }
      }
      if (!v || !v.spec || !v.spec.boat) continue;
      const dx = v.x - r.x, dz = v.z - r.z;
      if (r.cd <= 0 && dx * dx + dz * dz < 34) {
        const spd = Math.hypot(v.vx || 0, v.vz || 0);
        if (spd > 4 || Math.abs(v.vf || 0) > 4) {
          r.cd = 1.6;
          const boostVy = clamp(11.5 + spd * 0.22, 12.2, 16.5);
          v.jvy = Math.max(v.jvy || 0, boostVy);
          v.jy = Math.max(v.jy || 0, 0.35);
          this._spawnSplash(v.x, v.z, 1.3);
          this._playSplashSound();
        }
      }
      if (!r.broken) {
        const gx = v.x - r.gx, gz = v.z - r.gz;
        const distXZ = Math.hypot(gx, gz);
        if (distXZ < 7.2 && (v.y > WATER_Y + 0.9 || (v.jy || 0) > 0.45)) {
          this._breakGlassPane(r, v);
        }
      }
    }
  }

  _buildSeaplaneMesh(spec) {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: spec.body, metalness: 0.55, roughness: 0.24 });
    const accMat = new THREE.MeshStandardMaterial({ color: spec.accent, metalness: 0.5, roughness: 0.28, emissive: this.isNeon ? spec.accent : 0x000000, emissiveIntensity: this.isNeon ? 0.28 : 0 });
    const trimMat = new THREE.MeshStandardMaterial({ color: spec.trim, metalness: 0.6, roughness: 0.22 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x8be2ff, metalness: 0.25, roughness: 0.08, transparent: true, opacity: 0.68 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a1e26, metalness: 0.4, roughness: 0.45 });

    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.42, 6.4, 14), bodyMat);
    fuse.rotation.x = Math.PI / 2;
    fuse.position.set(0, 1.25, 0);
    g.add(fuse);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.6, 14), accMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 1.25, 4.0);
    g.add(nose);

    const tailCone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.0, 12), bodyMat);
    tailCone.rotation.x = -Math.PI / 2;
    tailCone.position.set(0, 1.32, -4.2);
    g.add(tailCone);

    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.64, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), glassMat);
    canopy.scale.set(0.95, 0.9, 2.2);
    canopy.position.set(0, 1.56, 0.75);
    g.add(canopy);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.55, 0.65), darkMat);
    seat.position.set(0, 1.48, 0.55);
    g.add(seat);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.16, 1.55), bodyMat);
    wing.position.set(0, 1.72, 0.6);
    g.add(wing);
    const wingStripe = new THREE.Mesh(new THREE.BoxGeometry(10.64, 0.17, 0.36), accMat);
    wingStripe.position.set(0, 1.73, 0.95);
    g.add(wingStripe);

    for (const s of [-1, 1]) {
      const wl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 0.9), trimMat);
      wl.position.set(s * 5.3, 2.05, 0.5);
      wl.rotation.z = s * -0.22;
      g.add(wl);
      const navCol = s < 0 ? 0xff2b4a : 0x26ff7a;
      const nav = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ color: navCol }));
      nav.position.set(s * 5.38, 1.78, 1.15);
      g.add(nav);
    }

    const hStab = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.12, 0.88), bodyMat);
    hStab.position.set(0, 1.48, -4.45);
    g.add(hStab);
    const vStab = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.85, 1.25), accMat);
    vStab.position.set(0, 2.25, -4.35);
    vStab.rotation.x = -0.25;
    g.add(vStab);

    for (const s of [-1.45, 1.45]) {
      const flBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.48, 5.8), trimMat);
      flBody.position.set(s, 0.18, 0.35);
      g.add(flBody);
      const flTip = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.25, 10), accMat);
      flTip.rotation.x = Math.PI / 2;
      flTip.position.set(s, 0.22, 3.85);
      g.add(flTip);
      for (const sz of [-0.9, 1.6]) {
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.3, 6), darkMat);
        strut.position.set(s * 0.72, 0.75, sz);
        strut.rotation.z = s > 0 ? 0.38 : -0.38;
        g.add(strut);
      }
    }

    const propGroup = new THREE.Group();
    propGroup.position.set(0, 1.25, 4.82);
    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.55, 10), trimMat);
    spinner.rotation.x = Math.PI / 2;
    propGroup.add(spinner);
    for (let i = 0; i < 3; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.35, 0.05), darkMat);
      blade.rotation.z = (i * Math.PI * 2) / 3;
      blade.position.set(Math.sin((i * Math.PI * 2) / 3) * 0.62, Math.cos((i * Math.PI * 2) / 3) * 0.62, -0.05);
      propGroup.add(blade);
    }
    g.add(propGroup);

    return { group: g, prop: propGroup };
  }

  _buildSeaplanes() {
    for (let i = 0; i < SEAPLANE_SPECS.length; i++) {
      const sp = SEAPLANE_SPECS[i];
      const built = this._buildSeaplaneMesh(sp);
      built.group.position.set(sp.x, WATER_Y, sp.z);
      built.group.rotation.y = sp.h;
      this.root.add(built.group);
      this.seaplanes.push({
        idx: i,
        id: sp.id,
        name: this.isNeon ? sp.neonName : sp.name,
        spec: sp,
        group: built.group,
        prop: built.prop,
        x: sp.x,
        y: WATER_Y,
        z: sp.z,
        h: sp.h,
        pitch: 0,
        roll: 0,
        spd: 0,
        vy: 0,
        airborne: false,
        smokeOn: false,
        smokeT: 0,
        maneuver: null,
      });
    }
  }

  teleportToSeaplanes() {
    if (this.activePlane) this.exitSeaplane();
    if (this.G.player && this.G.player.vehicle && this.G.exitVehicle) {
      this.G.exitVehicle();
    }
    const sp = this.seaplanes[0];
    if (!sp || !this.G.player) return false;
    this.G.player.x = SHORE_X + 8;
    this.G.player.z = sp.z + 20;
    this.G.player.y = 0.5;
    this.G.player.h = Math.PI * 0.5;
    if (this.G.snapCam) this.G.snapCam();
    if (this.G.ui && this.G.ui.toast) {
      this.G.ui.toast('✈️ 5 Hidroaviões Acrobáticos na orla! Chegue perto ou clique para pilotar.', 2600);
    }
    return true;
  }

  enterSeaplane(idx = 0) {
    const sp = this.seaplanes[clamp(idx, 0, this.seaplanes.length - 1)];
    if (!sp) return false;
    if (this.race) this.cancelRace('✈️ Corrida encerrada para pilotar hidroavião.');
    if (this.menuOpen) this.closeMenu();
    if (this.G.player && this.G.player.vehicle && this.G.exitVehicle) {
      this.G.exitVehicle();
    }
    this.activePlane = sp;
    this._camSnap = true;
    sp.maneuver = null;
    if (this.G.player) {
      this.G.player.x = sp.x;
      this.G.player.y = sp.y + 1.4;
      this.G.player.z = sp.z;
      this.G.player.h = sp.h;
    }
    if (this.G.hero && this.G.hero.root) this.G.hero.root.visible = false;
    if (this.G.ui && this.G.ui.toast) {
      this.G.ui.toast('✈️ Pilotando ' + sp.name + '! W acelera/decola · Espaço sobe · Q Barril · R Looping', 3000);
    }
    this._updatePlaneHud();
    return true;
  }

  exitSeaplane() {
    const sp = this.activePlane;
    if (!sp) return false;
    this.activePlane = null;
    sp.maneuver = null;
    sp.pitch = 0;
    sp.roll = 0;
    if (sp.y > WATER_Y + 0.5) {
      sp.y = WATER_Y;
      sp.airborne = false;
      sp.spd = 0;
      sp.vy = 0;
    }
    if (this.G.hero && this.G.hero.root) this.G.hero.root.visible = true;
    if (this.G.player) {
      this.G.player.x = Math.min(sp.x - 4, SHORE_X + 6);
      this.G.player.z = sp.z;
      this.G.player.y = Math.max(WATER_Y + 0.5, 0.2);
    }
    if (this.planeHudEl) this.planeHudEl.hidden = true;
    if (this.G.snapCam) this.G.snapCam();
    return true;
  }

  triggerManeuver(type = 'roll') {
    const sp = this.activePlane;
    if (!sp) return false;
    if (!sp.airborne) {
      sp.spd = Math.max(sp.spd, 34);
      sp.y = Math.max(sp.y, WATER_Y + 12);
      sp.airborne = true;
    }
    if (sp.maneuver) return false;
    const dur = type === 'loop' ? 1.8 : 1.3;
    sp.maneuver = { type, t: 0, dur, startY: sp.y };
    sp.smokeOn = true;
    this._maneuversCount++;
    this.progress.maneuvers = (this.progress.maneuvers || 0) + 1;
    this._saveProgress();
    this._playRingSound();
    if (this.G.ui && this.G.ui.toast) {
      this.G.ui.toast(type === 'loop' ? '🔄 Looping 360° Acrobático!' : '🌀 Barril Acrobático (Barrel Roll)!', 1800);
    }
    return true;
  }

  togglePlaneSmoke() {
    if (!this.activePlane) return false;
    this.activePlane.smokeOn = !this.activePlane.smokeOn;
    return this.activePlane.smokeOn;
  }

  _buildArrow3D() {
    const g = new THREE.Group();
    const col = this.isNeon ? 0x29f0ff : 0xffd23f;
    const mat = new THREE.MeshBasicMaterial({ color: col, toneMapped: false });
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 1.55), mat);
    shaft.position.set(0, 0, -0.35);
    g.add(shaft);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.35, 4), mat);
    head.rotation.x = Math.PI / 2;
    head.rotation.y = Math.PI / 4;
    head.position.set(0, 0, 0.85);
    g.add(head);
    g.scale.setScalar(0.68);
    g.visible = false;
    this.arrow3D = g;
    this.root.add(g);
  }

  _clearRaceVisuals() {
    while (this.raceGroup.children.length) {
      this.raceGroup.remove(this.raceGroup.children[0]);
    }
    this.raceRamps = [];
    if (this.arrow3D) this.arrow3D.visible = false;
  }

  _ensurePlayerJetSki(startPos) {
    const G = this.G;
    let v = G.player && G.player.vehicle;
    if (v && v.type === 'jetski') {
      v.place(startPos.x, startPos.z, startPos.h);
      v.vx = v.vz = v.vf = 0;
      return v;
    }
    if (v && G.exitVehicle) G.exitVehicle();
    if (!this._racePlayerJet) {
      this._racePlayerJet = new Vehicle('jetski', G.scene, G.Q, this.isNeon ? 0x29f0ff : 0xff5a7a);
      G.vehicles.push(this._racePlayerJet);
    }
    v = this._racePlayerJet;
    v.place(startPos.x, startPos.z, startPos.h);
    v.vx = v.vz = v.vf = 0;
    if (G.enterVehicle) G.enterVehicle(v);
    return v;
  }

  startRace(circuitIdx = 0) {
    if (this.activePlane) this.exitSeaplane();
    if (this.menuOpen) this.closeMenu();
    if (this.race) this.cancelRace(null);

    const def = JET_CIRCUITS[clamp(circuitIdx, 0, JET_CIRCUITS.length - 1)];
    const track = buildCircuitPath(def);
    this._clearRaceVisuals();
    if (this.G.breaks && this.G.breaks.restoreMarinaDecks) this.G.breaks.restoreMarinaDecks();

    const coneStep = 22;
    const coneCount = Math.floor(track.L / coneStep);
    const conePositions = [];
    for (let i = 0; i < coneCount; i++) {
      const s = i * coneStep;
      for (const side of [-1, 1]) {
        const p = track.at(s, side * ROAD_HALF_W);
        conePositions.push({ x: p.x, z: p.z, side, phase: i * 0.45 + side });
      }
    }
    const coneGeo = new THREE.ConeGeometry(0.85, 2.2, 8);
    coneGeo.translate(0, 1.0, 0);
    const coneMat = new THREE.MeshStandardMaterial({
      color: this.isNeon ? 0xff4fb8 : 0xff6b1a,
      emissive: this.isNeon ? 0xff2a9d : 0x662200,
      emissiveIntensity: this.isNeon ? 0.55 : 0.2,
      roughness: 0.35,
    });
    const coneInst = new THREE.InstancedMesh(coneGeo, coneMat, conePositions.length);
    coneInst.frustumCulled = false;
    this.raceGroup.add(coneInst);

    const baseGeo = new THREE.CylinderGeometry(1.05, 1.15, 0.38, 10);
    const baseMat = new THREE.MeshStandardMaterial({
      color: this.isNeon ? 0x29f0ff : 0xffffff,
      emissive: this.isNeon ? 0x107a8c : 0x222222,
      emissiveIntensity: 0.3,
      roughness: 0.3,
    });
    const baseInst = new THREE.InstancedMesh(baseGeo, baseMat, conePositions.length);
    baseInst.frustumCulled = false;
    this.raceGroup.add(baseInst);

    const rings = [];
    const ringGeo = new THREE.TorusGeometry(4.0, 0.28, 10, 28);
    for (let i = 0; i < def.rings; i++) {
      const s = ((i + 0.6) / def.rings) * track.L;
      const lat = Math.sin(i * 1.4) * 5.5;
      const p = track.at(s, lat);
      const col = (i % 3 === 0) ? (this.isNeon ? 0x29f0ff : 0x2ee6d6) : (this.isNeon ? 0xff4fb8 : 0xffd23f);
      const mat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.7,
        roughness: 0.2,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.position.set(p.x, WATER_Y + 3.0, p.z);
      mesh.rotation.y = p.h;
      this.raceGroup.add(mesh);
      rings.push({ idx: i, s, x: p.x, z: p.z, h: p.h, mesh, mat, baseCol: col, pulseT: 0 });
    }

    for (let r = 0; r < def.ramps; r++) {
      const s = ((r + 0.35) / def.ramps) * track.L;
      const p = track.at(s, 0);
      const rampObj = this._createRampWithGlass(p.x, p.z, p.h, (circuitIdx + r) % 4, this.raceGroup);
      rampObj.s = s;
      this.raceRamps.push(rampObj);
    }

    const gridSlots = [
      { s: 18, lat: -6 }, { s: 18, lat: 6 },
      { s: 10, lat: -6 }, { s: 10, lat: 6 },
      { s: 2, lat: -6 },  { s: 2, lat: 6 },
      { s: -6, lat: -6 }, { s: -6, lat: 6 },
    ];
    const playerSlot = gridSlots[5];
    const startPos = track.at(playerSlot.s, playerSlot.lat);
    const playerVeh = this._ensurePlayerJetSki(startPos);

    const rivals = [];
    let slotCursor = 0;
    for (let k = 0; k < 7; k++) {
      if (slotCursor === 5) slotCursor++;
      const sl = gridSlots[slotCursor++];
      const rp = track.at(sl.s, sl.lat);
      const info = RIVAL_ROSTER[k];
      const rv = new Vehicle('jetski', this.G.scene, this.G.Q, info.col);
      rv.npc = true;
      rv.ghost = true;
      rv.place(rp.x, rp.z, rp.h);
      rv.sync(0);
      rivals.push({
        veh: rv,
        name: this.isNeon ? info.neonName : info.name,
        s: sl.s,
        lat0: sl.lat,
        lat: sl.lat,
        spd: 0,
        baseSpd: 24.5 + (k % 4) * 1.15,
      });
    }

    this.race = {
      circuitIdx,
      def,
      track,
      total: track.L * def.laps,
      t: -3.1,
      beep: 4,
      prog: playerSlot.s,
      lastS: ((playerSlot.s % track.L) + track.L) % track.L,
      hint: 0,
      lap: 1,
      place: 6,
      pts: 0,
      ringsPassed: 0,
      nextRingIdx: 0,
      boostT: 0,
      conePositions,
      coneInst,
      baseInst,
      rings,
      rivals,
      playerVeh,
      finished: false,
    };

    if (this.arrow3D) this.arrow3D.visible = true;
    if (this.G.snapCam) this.G.snapCam();
    this._updateRaceHud();
    return true;
  }

  cancelRace(msg = '🌊 Corrida de Jet Ski encerrada.') {
    const R = this.race;
    if (!R) return;
    for (const rv of R.rivals) {
      if (rv.veh && rv.veh.root && rv.veh.root.parent) {
        rv.veh.root.parent.remove(rv.veh.root);
      }
    }
    this.race = null;
    this._clearRaceVisuals();
    if (this.raceHudEl) this.raceHudEl.hidden = true;
    if (msg && this.G.ui && this.G.ui.toast) this.G.ui.toast(msg, 2200);
  }

  _finishRace() {
    const R = this.race;
    if (!R || R.finished) return;
    R.finished = true;
    const place = R.place;
    const id = R.def.id;
    let medal = null;
    let prize = 120;
    if (place === 1) { medal = 'gold'; prize = R.def.prize[0]; }
    else if (place === 2) { medal = 'silver'; prize = R.def.prize[1]; }
    else if (place === 3) { medal = 'bronze'; prize = R.def.prize[2]; }
    else prize = Math.max(80, 200 - place * 15);

    const bonus = Math.floor(R.pts * 0.5);
    const totalPrize = prize + bonus;

    const rankOrder = { gold: 3, silver: 2, bronze: 1 };
    const prevMedal = this.progress.medals[id];
    if (medal && (!prevMedal || rankOrder[medal] > rankOrder[prevMedal])) {
      this.progress.medals[id] = medal;
    }
    const prevBest = this.progress.bestPlace[id];
    if (!prevBest || place < prevBest) this.progress.bestPlace[id] = place;
    if (place === 1) this.progress.wins = (this.progress.wins || 0) + 1;
    this._saveProgress();

    if (this.G.addMoney) this.G.addMoney(totalPrize);
    if (this.G.fama529) this.G.fama529.recordRace({ category: 'jetski', name: this.isNeon ? R.def.neonName : R.def.name, place, medal: medal || 'none', prize: totalPrize, score: R.pts, vehicleLabel: 'Jet Ski' });
    if (this.G.saveNow) this.G.saveNow();
    this._playBeep(true);

    const medalTxt = medal === 'gold' ? '🥇 Ouro' : medal === 'silver' ? '🥈 Prata' : medal === 'bronze' ? '🥉 Bronze' : (place + 'º lugar');
    const cname = this.isNeon ? R.def.neonName : R.def.name;
    const msg = '🏁 ' + cname + ': ' + place + 'º/8 (' + medalTxt + ') · +$' + totalPrize + '!';
    this.cancelRace(msg);
  }

  _updateRace(dt, t) {
    const R = this.race;
    if (!R) return;
    const v = this.G.player && this.G.player.vehicle;
    if (!v || v.type !== 'jetski') {
      this.cancelRace('🌊 Você saiu do jet ski — corrida encerrada.');
      return;
    }

    const d = this._dummy;
    for (let i = 0; i < R.conePositions.length; i++) {
      const c = R.conePositions[i];
      const bob = Math.sin(t * 2.5 + c.phase) * 0.16;
      d.position.set(c.x, WATER_Y + bob, c.z);
      d.rotation.set(Math.sin(t * 2 + c.phase) * 0.08, 0, Math.cos(t * 1.8 + c.phase) * 0.08);
      d.scale.set(1, 1, 1);
      d.updateMatrix();
      R.coneInst.setMatrixAt(i, d.matrix);
      R.baseInst.setMatrixAt(i, d.matrix);
    }
    R.coneInst.instanceMatrix.needsUpdate = true;
    R.baseInst.instanceMatrix.needsUpdate = true;

    for (const rg of R.rings) {
      if (rg.pulseT > 0) {
        rg.pulseT = Math.max(0, rg.pulseT - dt);
        const s = 1 + Math.sin(rg.pulseT * Math.PI * 3) * 0.28;
        rg.mesh.scale.setScalar(s);
        rg.mat.emissiveIntensity = 1.6;
      } else {
        const isNext = rg.idx === (R.nextRingIdx % R.rings.length);
        rg.mesh.scale.setScalar(isNext ? 1.12 + Math.sin(t * 6) * 0.08 : 1.0);
        rg.mat.emissiveIntensity = isNext ? 1.2 : 0.55;
      }
    }

    R.t += dt;
    if (R.t < 0) {
      const k = Math.ceil(-R.t);
      if (k < R.beep && k <= 3) {
        R.beep = k;
        this._playBeep(false);
        if (this.G.ui && this.G.ui.big) this.G.ui.big(String(k));
      }
      const st = R.track.at(2, 6);
      v.x = st.x; v.z = st.z; v.h = st.h; v.vx = v.vz = v.vf = 0; v.sync(0);
      for (const rv of R.rivals) rv.veh.sync(dt);
      this._updateArrow(v, R.rings[R.nextRingIdx % R.rings.length], t);
      this._updateRaceHud();
      return;
    }
    if (R.beep > 0) {
      R.beep = 0;
      this._playBeep(true);
      if (this.G.ui && this.G.ui.big) this.G.ui.big('JÁ! 🚤');
    }

    const loc = R.track.locate(v.x, v.z, R.hint);
    R.hint = loc.i;
    let ds = loc.s - R.lastS;
    if (ds > R.track.L * 0.5) ds -= R.track.L;
    if (ds < -R.track.L * 0.5) ds += R.track.L;
    if (Math.abs(ds) < 48) R.prog += ds;
    R.lastS = loc.s;

    const curRing = R.rings[R.nextRingIdx % R.rings.length];
    const rDist = Math.hypot(v.x - curRing.x, v.z - curRing.z);
    if (rDist < 8.5) {
      curRing.pulseT = 0.65;
      R.ringsPassed++;
      R.pts += 50;
      R.boostT = 1.35;
      R.nextRingIdx++;
      this._playRingSound();
      this._spawnSplash(v.x, v.z, 1.0);
    }

    if (R.boostT > 0) {
      R.boostT = Math.max(0, R.boostT - dt);
      const maxSpd = v.spec.max * 1.35;
      const [fx, fz] = v.fwd();
      const curSpd = Math.hypot(v.vx, v.vz);
      if (curSpd < maxSpd) {
        v.vx += fx * 20 * dt;
        v.vz += fz * 20 * dt;
        v.vf = Math.min(maxSpd, (v.vf || 0) + 20 * dt);
      }
    }

    this._updateRampList(this.raceRamps, dt, v);

    for (let k = 0; k < R.rivals.length; k++) {
      const rv = R.rivals[k];
      const gap = rv.s - R.prog;
      let targetSpd = rv.baseSpd;
      if (gap > 95) targetSpd *= 0.72;
      else if (gap > 35) targetSpd *= 0.88;
      else if (gap < -85) targetSpd *= 1.24;
      else if (gap < -30) targetSpd *= 1.1;
      rv.spd += clamp(targetSpd - rv.spd, -10 * dt, 10 * dt);
      rv.s += rv.spd * dt;
      const wantLat = clamp(rv.lat0 + Math.sin(t * 0.8 + k * 1.7) * 4.2, -ROAD_HALF_W + 4, ROAD_HALF_W - 4);
      rv.lat = lerp(rv.lat, wantLat, Math.min(1, dt * 1.8));
      const p = R.track.at(rv.s, rv.lat);
      const dh = angDiff(rv.veh.h, p.h);
      rv.veh.x = p.x;
      rv.veh.z = p.z;
      rv.veh.y = WATER_Y + waveH(p.x, p.z, t) + 0.15;
      rv.veh.h += dh * Math.min(1, dt * 6);
      rv.veh.vx = Math.sin(rv.veh.h) * rv.spd;
      rv.veh.vz = Math.cos(rv.veh.h) * rv.spd;
      rv.veh.vf = rv.spd;
      rv.veh.steer = clamp(dh * 3, -1, 1);
      rv.veh.sync(dt);
    }

    let ahead = 0;
    for (const rv of R.rivals) {
      if (rv.s > R.prog) ahead++;
    }
    R.place = ahead + 1;
    R.lap = clamp(1 + Math.floor(Math.max(0, R.prog) / R.track.L), 1, R.def.laps);

    const nextRing = R.rings[R.nextRingIdx % R.rings.length];
    this._updateArrow(v, nextRing, t);
    this._updateRaceHud();

    if (R.prog >= R.total - 6) {
      this._finishRace();
    }
  }

  _updateArrow(v, targetRing, t) {
    if (!this.arrow3D || !v || !targetRing) return;
    this.arrow3D.visible = true;
    const dx = targetRing.x - v.x;
    const dz = targetRing.z - v.z;
    const ang = Math.atan2(dx, dz);
    this.arrow3D.position.set(v.x, v.y + 3.4 + Math.sin(t * 5) * 0.22, v.z);
    this.arrow3D.rotation.set(0, ang, 0);
    this.arrowTargetAngle = ang;
    this.arrowTargetDist = Math.round(Math.hypot(dx, dz));
  }

  update(dt, t) {
    const G = this.G;
    if (!G || !G.player) return;

    if (this.race) this._updateRace(dt, t);

    const v = G.player.vehicle;
    this._updateRampList(this.freeRamps, dt, v);
    if (v && v.spec && v.spec.boat && v._landed) {
      v._landed = false;
      this._spawnSplash(v.x, v.z, 1.45);
      this._playSplashSound();
    }

    const px = G.player.x, pz = G.player.z;
    this.nearPortal = !this.race && !this.activePlane && Math.hypot(px - PORTAL_POS.x, pz - PORTAL_POS.z) < 22;

    let bestPlane = null, bestPD = 16;
    for (const sp of this.seaplanes) {
      if (sp !== this.activePlane) {
        const bob = Math.sin(t * 1.9 + sp.idx * 1.3) * 0.14;
        sp.group.position.set(sp.x, WATER_Y + bob, sp.z);
        sp.group.rotation.set(Math.sin(t * 1.5 + sp.idx) * 0.025, sp.h, Math.cos(t * 1.7 + sp.idx) * 0.03);
        sp.prop.rotation.z += dt * 3.5;
        const dd = Math.hypot(px - sp.x, pz - sp.z);
        if (dd < bestPD) { bestPD = dd; bestPlane = sp; }
      }
    }
    this.nearPlane = !this.activePlane ? bestPlane : null;

    const d = this._dummy;
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      s.life -= dt;
      if (s.life <= 0) { this.shards.splice(i, 1); continue; }
      s.vy -= 18 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      if (s.y < WATER_Y) { s.y = WATER_Y; s.vy *= -0.15; s.vx *= 0.6; s.vz *= 0.6; }
      s.rx += s.vr * dt;
      s.ry += s.vr * 0.8 * dt;
    }
    this.shardPool.count = this.shards.length;
    for (let i = 0; i < this.shards.length; i++) {
      const s = this.shards[i];
      d.position.set(s.x, s.y, s.z);
      d.rotation.set(s.rx, s.ry, s.rz);
      const sc = s.sc * Math.min(1, s.life);
      d.scale.set(sc, sc, sc);
      d.updateMatrix();
      this.shardPool.setMatrixAt(i, d.matrix);
    }
    if (this.shards.length) this.shardPool.instanceMatrix.needsUpdate = true;

    for (let i = this.splashes.length - 1; i >= 0; i--) {
      const sp = this.splashes[i];
      sp.t += dt;
      if (sp.t >= sp.maxT) this.splashes.splice(i, 1);
    }
    this.splashPool.count = this.splashes.length;
    for (let i = 0; i < this.splashes.length; i++) {
      const sp = this.splashes[i];
      const u = sp.t / sp.maxT;
      d.position.set(sp.x, WATER_Y + 0.08, sp.z);
      d.rotation.set(0, 0, 0);
      const r = sp.scale * (0.8 + u * 3.8);
      d.scale.set(r, 1 - u * 0.7, r);
      d.updateMatrix();
      this.splashPool.setMatrixAt(i, d.matrix);
    }
    if (this.splashes.length) this.splashPool.instanceMatrix.needsUpdate = true;

    for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
      const sm = this.smokePuffs[i];
      sm.t += dt;
      if (sm.t >= sm.maxT) this.smokePuffs.splice(i, 1);
    }
    this.smokePool.count = this.smokePuffs.length;
    for (let i = 0; i < this.smokePuffs.length; i++) {
      const sm = this.smokePuffs[i];
      const u = sm.t / sm.maxT;
      d.position.set(sm.x, sm.y, sm.z);
      d.rotation.set(0, 0, 0);
      const sc = (0.7 + u * 2.4) * (1 - u * 0.45);
      d.scale.setScalar(Math.max(0.05, sc));
      d.updateMatrix();
      this.smokePool.setMatrixAt(i, d.matrix);
      this.smokePool.setColorAt(i, sm.col);
    }
    if (this.smokePuffs.length) {
      this.smokePool.instanceMatrix.needsUpdate = true;
      if (this.smokePool.instanceColor) this.smokePool.instanceColor.needsUpdate = true;
    }

    this._updatePrompt();
  }

  drive(dt, mx, my, input) {
    const sp = this.activePlane;
    if (!sp) return false;

    const ds = this.G && this.G.dualStick534 && this.G.dualStick534.active ? this.G.dualStick534 : null;
    const kUp = this._planeKeys.up || (input && input.hb);
    const kDown = this._planeKeys.down || (input && input.down);
    const thr = clamp((my || 0) + (ds ? ds.ly : 0), -1, 1);
    const steer = clamp((mx || 0) + (ds ? ds.rx + ds.lx * 0.42 : 0), -1, 1);
    const pitchIn = clamp((kUp ? 1 : 0) - (kDown ? 1 : 0) + (ds ? ds.ry : 0), -1, 1);

    const maxSpd = sp.airborne ? 68 : 42;
    if (thr > 0.05) sp.spd = clamp(sp.spd + 26 * thr * dt, 0, maxSpd);
    else if (thr < -0.05) sp.spd = clamp(sp.spd + 24 * thr * dt, 0, maxSpd);
    else sp.spd = lerp(sp.spd, sp.airborne ? Math.max(28, sp.spd * 0.992) : 0, Math.min(1, dt * (sp.airborne ? 0.5 : 1.5)));

    const turnRate = (sp.airborne ? 1.25 : 0.95) * clamp(sp.spd / 14, 0.25, 1);
    sp.h -= steer * turnRate * dt;

    let targetPitch = 0;
    let targetRoll = steer * (sp.airborne ? 0.52 : 0.08);
    if (sp.maneuver) {
      sp.maneuver.t += dt;
      const u = clamp(sp.maneuver.t / sp.maneuver.dur, 0, 1);
      if (sp.maneuver.type === 'roll') {
        targetRoll = u * Math.PI * 2;
        sp.roll = targetRoll;
      } else {
        targetPitch = u * Math.PI * 2;
        sp.pitch = targetPitch;
        sp.y = sp.maneuver.startY + Math.sin(u * Math.PI) * 18;
      }
      if (u >= 1) {
        sp.maneuver = null;
        sp.roll = 0;
        sp.pitch = 0;
      }
    } else {
      if (!sp.airborne) {
        if (sp.spd > 20 && (kUp || thr > 0.5)) {
          sp.airborne = true;
          sp.vy = 8.5;
          this._spawnSplash(sp.x, sp.z, 1.5);
          this._playSplashSound();
        }
      }
      if (sp.airborne) {
        if (Math.abs(pitchIn) > 0.08) { sp.vy = lerp(sp.vy, 15 * pitchIn, dt * 4); targetPitch = 0.28 * pitchIn; }
        else { sp.vy = lerp(sp.vy, 0, dt * 3.5); targetPitch = 0; }
        sp.y += sp.vy * dt;
        const overWater = boatable(sp.x, sp.z) || sp.x > SHORE_X + 2;
        const floorY = overWater ? WATER_Y : 3.2;
        if (sp.y <= floorY + 0.15 && sp.vy <= 0) {
          sp.y = floorY;
          sp.vy = 0;
          if (overWater) {
            sp.airborne = false;
            sp.spd = Math.min(sp.spd, 18);
            this._spawnSplash(sp.x, sp.z, 1.6);
            this._playSplashSound();
          }
        }
        sp.y = clamp(sp.y, floorY, 180);
      } else {
        sp.y = WATER_Y;
        sp.vy = 0;
      }
      sp.pitch = lerp(sp.pitch, targetPitch, Math.min(1, dt * 6));
      sp.roll = lerp(sp.roll, targetRoll, Math.min(1, dt * 6));
    }

    sp.x = clamp(sp.x + Math.sin(sp.h) * sp.spd * dt, -950, 1420);
    sp.z = clamp(sp.z + Math.cos(sp.h) * sp.spd * dt, -980, 1040);

    sp.group.position.set(sp.x, sp.y, sp.z);
    sp.group.rotation.order = 'YXZ';
    sp.group.rotation.set(-sp.pitch, sp.h, sp.roll);
    sp.prop.rotation.z += dt * (14 + sp.spd * 0.9);

    if (sp.smokeOn && sp.airborne) {
      sp.smokeT += dt;
      if (sp.smokeT >= 0.055) {
        sp.smokeT = 0;
        this._spawnSmoke(
          sp.x - Math.sin(sp.h) * 4.8,
          sp.y + 1.2,
          sp.z - Math.cos(sp.h) * 4.8,
          sp.spec.smoke
        );
      }
    }

    if (this.G.player) {
      this.G.player.x = sp.x;
      this.G.player.y = sp.y + 1.4;
      this.G.player.z = sp.z;
      this.G.player.h = sp.h;
    }
    this._updatePlaneHud();
    return true;
  }

  cam(camera, dt) {
    const sp = this.activePlane;
    if (!sp) return false;
    const dist = sp.airborne ? 15.5 : 13.0;
    const hOff = sp.airborne ? 4.8 : 4.2;
    const tx = sp.x - Math.sin(sp.h) * dist;
    const tz = sp.z - Math.cos(sp.h) * dist;
    const ty = sp.y + hOff;
    if (this._camSnap) { camera.position.set(tx, ty, tz); this._camSnap = false; } else { camera.position.lerp(new THREE.Vector3(tx, ty, tz), Math.min(1, dt * 6)); }
    camera.lookAt(sp.x + Math.sin(sp.h) * 6, sp.y + 1.6, sp.z + Math.cos(sp.h) * 6);
    return true;
  }

  act() {
    if (this.activePlane) {
      this.exitSeaplane();
      return true;
    }
    if (this.nearPlane) {
      this.enterSeaplane(this.nearPlane.idx);
      return true;
    }
    if (this.nearPortal) {
      this.openMenu();
      return true;
    }
    return false;
  }

  _injectStyles() {
    if (document.getElementById('agua523Css')) return;
    const st = document.createElement('style');
    st.id = 'agua523Css';
    st.textContent = [
      '.ag523Hud{position:fixed;top:138px;left:50%;transform:translateX(-50%);z-index:26;background:rgba(10,18,32,0.86);color:#f3f8ff;border:1px solid rgba(46,230,214,0.45);border-radius:12px;padding:6px 12px;font:600 13px/1.35 system-ui,sans-serif;display:flex;align-items:center;gap:10px;flex-wrap:wrap;max-width:92vw;box-shadow:0 6px 20px rgba(0,0,0,0.35);backdrop-filter:blur(6px)}',
      '.ag523Hud[hidden]{display:none!important}',
      '.ag523Badge{background:rgba(46,230,214,0.2);color:#7ef9ec;padding:2px 7px;border-radius:99px;font-weight:700}',
      '.ag523Btn{background:rgba(255,255,255,0.14);color:#fff;border:1px solid rgba(255,255,255,0.26);border-radius:8px;padding:4px 9px;font:700 12px system-ui,sans-serif;cursor:pointer}',
      '.ag523Btn:hover{background:rgba(46,230,214,0.28)}',
      '.ag523Btn.pri{background:linear-gradient(135deg,#00b4d8,#0077b6);border-color:#7ef9ec}',
      '.ag523Prompt{position:fixed;bottom:92px;left:50%;transform:translateX(-50%);z-index:26;background:rgba(10,18,32,0.88);color:#fff;border:1px solid rgba(255,210,63,0.65);border-radius:99px;padding:7px 14px;font:700 13px system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,0.35)}',
      '.ag523Prompt[hidden]{display:none!important}',
      '.ag523Modal{position:fixed;inset:0;z-index:48;background:rgba(6,11,22,0.68);display:flex;align-items:center;justify-content:center;padding:12px;backdrop-filter:blur(5px)}',
      '.ag523Modal[hidden]{display:none!important}',
      '.ag523Card{width:min(520px,95vw);max-height:84vh;overflow:auto;background:#0e1726;color:#f1f6ff;border:1px solid rgba(46,230,214,0.45);border-radius:16px;padding:14px;box-shadow:0 16px 40px rgba(0,0,0,0.5);font-family:system-ui,sans-serif}',
      '.ag523Head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}',
      '.ag523Title{font-size:17px;font-weight:800}',
      '.ag523Row{display:flex;align-items:center;justify-content:space-between;gap:8px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:11px;padding:9px 10px;margin-bottom:8px}',
      '.ag523Sub{font-size:12px;opacity:0.8;margin-top:2px}',
      '@media(max-height:440px){.ag523Hud{top:44px;padding:4px 9px;font-size:11px;gap:6px}.ag523Prompt{bottom:64px;font-size:11px;padding:5px 11px}}',
    ].join('');
    document.head.appendChild(st);
  }

  _buildUI() {
    this.raceHudEl = makeEl('div', 'ag523Hud');
    this.raceHudEl.id = 'ag523RaceHud';
    this.raceHudEl.hidden = true;
    this.racePosEl = makeEl('span', 'ag523Badge', '1º/8');
    this.raceLapEl = makeEl('span', '', 'Volta 1/2');
    this.raceDirEl = makeEl('span', 'ag523Badge', '⬆️ 0m');
    this.racePtsEl = makeEl('span', '', '⭐ 0');
    const exitRaceBtn = makeEl('button', 'ag523Btn', '✕ Sair');
    exitRaceBtn.onclick = () => this.cancelRace();
    this.raceHudEl.append(this.racePosEl, this.raceLapEl, this.raceDirEl, this.racePtsEl, exitRaceBtn);
    document.body.appendChild(this.raceHudEl);

    this.planeHudEl = makeEl('div', 'ag523Hud');
    this.planeHudEl.id = 'ag523PlaneHud';
    this.planeHudEl.hidden = true;
    this.planeNameEl = makeEl('span', 'ag523Badge', '✈️ Hidroavião');
    this.planeStatEl = makeEl('span', '', '0 km/h · 0m');
    const btnUp = makeEl('button', 'ag523Btn', '⬆ Subir');
    btnUp.onpointerdown = () => { this._planeKeys.up = true; };
    btnUp.onpointerup = btnUp.onpointerleave = () => { this._planeKeys.up = false; };
    const btnDn = makeEl('button', 'ag523Btn', '⬇ Descer');
    btnDn.onpointerdown = () => { this._planeKeys.down = true; };
    btnDn.onpointerup = btnDn.onpointerleave = () => { this._planeKeys.down = false; };
    const btnRoll = makeEl('button', 'ag523Btn pri', '🌀 Barril');
    btnRoll.onclick = () => this.triggerManeuver('roll');
    const btnLoop = makeEl('button', 'ag523Btn pri', '🔄 Looping');
    btnLoop.onclick = () => this.triggerManeuver('loop');
    const btnExitP = makeEl('button', 'ag523Btn', '↩ Sair');
    btnExitP.onclick = () => this.exitSeaplane();
    this.planeHudEl.append(this.planeNameEl, this.planeStatEl, btnUp, btnDn, btnRoll, btnLoop, btnExitP);
    document.body.appendChild(this.planeHudEl);

    this.promptEl = makeEl('button', 'ag523Prompt');
    this.promptEl.id = 'ag523Prompt';
    this.promptEl.hidden = true;
    this.promptEl.onclick = () => this.act();
    document.body.appendChild(this.promptEl);

    this.modalEl = makeEl('div', 'ag523Modal');
    this.modalEl.id = 'ag523Modal';
    this.modalEl.hidden = true;
    this.cardEl = makeEl('div', 'ag523Card');
    this.modalEl.appendChild(this.cardEl);
    this.modalEl.onclick = (e) => { if (e.target === this.modalEl) this.closeMenu(); };
    document.body.appendChild(this.modalEl);
  }

  _updateRaceHud() {
    const R = this.race;
    if (!this.raceHudEl) return;
    if (!R) { this.raceHudEl.hidden = true; return; }
    this.raceHudEl.hidden = false;
    this.racePosEl.textContent = R.place + 'º/8';
    this.raceLapEl.textContent = 'Volta ' + R.lap + '/' + R.def.laps;
    const v = this.G.player && this.G.player.vehicle;
    let arrowIcon = '⬆️';
    if (v && this.arrowTargetAngle != null) {
      const diff = angDiff(v.h, this.arrowTargetAngle);
      if (diff > 0.35) arrowIcon = '⬅️';
      else if (diff < -0.35) arrowIcon = '➡️';
    }
    this.raceDirEl.textContent = arrowIcon + ' ' + (this.arrowTargetDist || 0) + 'm';
    this.racePtsEl.textContent = '⭐ ' + R.pts + ' · Argolas ' + R.ringsPassed;
  }

  _updatePlaneHud() {
    const sp = this.activePlane;
    if (!this.planeHudEl) return;
    if (!sp) { this.planeHudEl.hidden = true; return; }
    this.planeHudEl.hidden = false;
    this.planeNameEl.textContent = '✈️ ' + sp.name;
    const kmh = Math.round(sp.spd * 3.6);
    const alt = Math.max(0, Math.round(sp.y - WATER_Y));
    this.planeStatEl.textContent = kmh + ' km/h · ' + alt + 'm ' + (sp.airborne ? '☁️' : '🌊');
  }

  _updatePrompt() {
    if (!this.promptEl) return;
    if (this.menuOpen || this.activePlane || this.race) {
      this.promptEl.hidden = true;
      return;
    }
    if (this.nearPlane) {
      this.promptEl.textContent = '✈️ Pilotar ' + this.nearPlane.name + ' [E]';
      this.promptEl.hidden = false;
    } else if (this.nearPortal) {
      this.promptEl.textContent = '🚤 Abrir Corridas de Jet Ski (8 Pilotos) [E]';
      this.promptEl.hidden = false;
    } else {
      this.promptEl.hidden = true;
    }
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

    const head = makeEl('div', 'ag523Head');
    head.appendChild(makeEl('div', 'ag523Title', '🚤 Corridas de Jet Ski (8 Pilotos) & ✈️ Hidroaviões'));
    const closeBtn = makeEl('button', 'ag523Btn', '✕');
    closeBtn.onclick = () => this.closeMenu();
    head.appendChild(closeBtn);
    card.appendChild(head);

    for (let i = 0; i < JET_CIRCUITS.length; i++) {
      const c = JET_CIRCUITS[i];
      const row = makeEl('div', 'ag523Row');
      const left = makeEl('div');
      const medal = this.progress.medals[c.id];
      const medalIcon = medal === 'gold' ? ' 🥇' : medal === 'silver' ? ' 🥈' : medal === 'bronze' ? ' 🥉' : '';
      const best = this.progress.bestPlace[c.id] ? (' · Melhor: ' + this.progress.bestPlace[c.id] + 'º/8') : '';
      left.appendChild(makeEl('div', '', (i + 1) + '. ' + (this.isNeon ? c.neonName : c.name) + medalIcon));
      left.appendChild(makeEl('div', 'ag523Sub', c.desc + ' Prêmio 1º: $' + c.prize[0] + best));
      const goBtn = makeEl('button', 'ag523Btn pri', '▶ Correr');
      goBtn.dataset.circuit = String(i);
      goBtn.onclick = () => this.startRace(i);
      row.append(left, goBtn);
      card.appendChild(row);
    }

    const spRow = makeEl('div', 'ag523Row');
    const spLeft = makeEl('div');
    spLeft.appendChild(makeEl('div', '', '✈️ 5 Hidroaviões Acrobáticos na Praia'));
    spLeft.appendChild(makeEl('div', 'ag523Sub', 'Decole da água, faça Barril (Q) e Looping (R) e pouse no mar!'));
    const spBtns = makeEl('div');
    spBtns.style.display = 'flex';
    spBtns.style.gap = '6px';
    const goBeach = makeEl('button', 'ag523Btn', '📍 Ir à Praia');
    goBeach.onclick = () => { this.closeMenu(); this.teleportToSeaplanes(); };
    const flyNow = makeEl('button', 'ag523Btn pri', '✈️ Pilotar');
    flyNow.onclick = () => { this.closeMenu(); this.enterSeaplane(0); };
    spBtns.append(goBeach, flyNow);
    spRow.append(spLeft, spBtns);
    card.appendChild(spRow);
  }

  _hookPhone() {
    const ui = this.G.ui;
    if (!ui || ui._agua523Hooked) return;
    ui._agua523Hooked = true;

    const origHome = ui.phoneHome.bind(ui);
    ui.phoneHome = () => {
      origHome();
      const apps = document.querySelector('#phBody .apps');
      if (!apps || apps.querySelector('[data-p="agua523"]')) return;
      const btn = document.createElement('button');
      btn.className = 'app';
      btn.dataset.p = 'agua523';
      const ic = document.createElement('i');
      ic.style.background = this.isNeon
        ? 'linear-gradient(135deg,#00e5ff,#ff4fb8)'
        : 'linear-gradient(135deg,#00b4d8,#ffd166)';
      ic.textContent = '🚤';
      btn.appendChild(ic);
      btn.appendChild(document.createTextNode('Corridas Jet Ski'));
      btn.onclick = () => {
        if (ui.closePhone) ui.closePhone();
        this.openMenu();
      };
      apps.insertBefore(btn, apps.firstChild);
    };

    const origPage = ui.phonePage.bind(ui);
    ui.phonePage = (p) => {
      if (p === 'agua523') {
        if (ui.closePhone) ui.closePhone();
        this.openMenu();
        return;
      }
      origPage(p);
    };
  }

  _hookMap() {
    HOOKS.map.push((g, X, Z) => {
      g.fillStyle = this.isNeon ? '#29f0ff' : '#ffd23f';
      g.beginPath(); g.arc(X(PORTAL_POS.x), Z(PORTAL_POS.z), 4.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff';
      for (const sp of this.seaplanes) {
        g.beginPath(); g.arc(X(sp.x), Z(sp.z), 3, 0, Math.PI * 2); g.fill();
      }
    });
  }

  _hookKeys() {
    window.addEventListener('keydown', (e) => {
      if (this.menuOpen && e.code === 'Escape') { this.closeMenu(); return; }
      if (!this.activePlane) return;
      if (e.code === 'Space') this._planeKeys.up = true;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyC') this._planeKeys.down = true;
      if (e.code === 'KeyQ') this.triggerManeuver('roll');
      if (e.code === 'KeyR') this.triggerManeuver('loop');
      if (e.code === 'KeyF') this.togglePlaneSmoke();
      if (e.code === 'KeyE') this.exitSeaplane();
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') this._planeKeys.up = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyC') this._planeKeys.down = false;
    });
  }
}
