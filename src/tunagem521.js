// t521 (t513u + t520u): Garagem Completa de Tunagem 3D + Adesivos Procedurais + Nitro Máximo (chama forte + estouros na surdina).
// 100% lazy-load via src/t483.js (0 KB no download inicial t432).
// 100% original (ecossistema Solara / Neon), 100% DOM API segura, persistência validada com checksum anti-adulteração.
import * as THREE from 'three';
import { Vehicle, NITRO, MOTOR } from './vehicles.js';
import { surfaceY } from './world.js';

export const PERF_ITEMS = [
  { id: 'motor', name: 'Motor', sub: 'Velocidade máxima', icon: '⚙️', prices: [0, 350, 750, 1300, 2100] },
  { id: 'turbo', name: 'Turbo', sub: 'Aceleração e arrancada', icon: '🌀', prices: [0, 320, 700, 1250, 2000] },
  { id: 'freios', name: 'Freios', sub: 'Potência de frenagem', icon: '🛑', prices: [0, 260, 580, 1000, 1650] },
  { id: 'suspensao', name: 'Suspensão', sub: 'Estabilidade e curva', icon: '🔩', prices: [0, 280, 620, 1100, 1750] },
  { id: 'pneus', name: 'Pneus / Tração', sub: 'Aderência no asfalto', icon: '🛞', prices: [0, 300, 650, 1150, 1850] },
  { id: 'nitro', name: 'Nitro', sub: 'Nível 4: Super Nitro + chama forte + estouros', icon: '🔥', prices: [0, 400, 850, 1500, 2400] },
];

export const SPOILERS = [
  { id: 'stock', name: 'Estoque', price: 0 },
  { id: 'lip', name: 'Discreto Lip', price: 320 },
  { id: 'gt', name: 'Asa GT', price: 680 },
  { id: 'dual_carbon', name: 'Duplo Carbono', price: 1150 },
  { id: 'solar_cyber', name: 'Asa Solar Cyber', price: 1650 },
];

export const WHEELS = [
  { id: 'stock', name: 'Estoque', price: 0 },
  { id: 'sport5', name: 'Esportiva 5-Raios', price: 420 },
  { id: 'racing', name: 'Raiada Racing', price: 720 },
  { id: 'turbine', name: 'Turbina Aero', price: 960 },
  { id: 'solar_gold', name: 'Dourada Solar', price: 1320 },
  { id: 'neon_rim', name: 'Neon Rim', price: 1580 },
];

export const BODYKITS = [
  { id: 'stock', name: 'Estoque', sub: 'Visual original', price: 0 },
  { id: 'sport_lip', name: 'Splitter Esportivo', sub: 'Para-choque dianteiro', price: 450 },
  { id: 'aero_pro', name: 'Kit Aero Pro', sub: 'Splitter + saias + difusor', price: 980 },
  { id: 'hyper_full', name: 'Kit Hyper Full', sub: 'Splitter + saias + difusor + capô scoop', price: 1680 },
];

export const EXHAUSTS = [
  { id: 'stock', name: 'Estoque', tips: 1, price: 0 },
  { id: 'dual_chrome', name: 'Duplo Cromado', tips: 2, price: 380 },
  { id: 'quad_racing', name: 'Quádruplo Racing', tips: 4, price: 820 },
  { id: 'titanium_blue', name: 'Titânio Azul', tips: 4, price: 1350 },
];

export const NEONS = [
  { id: 'off', name: 'Desligado', hex: null, css: '#2b303a', price: 0 },
  { id: 'cyan', name: 'Ciano', hex: 0x00f0ff, css: '#00f0ff', price: 480 },
  { id: 'solar_gold', name: 'Dourado Solar', hex: 0xffb800, css: '#ffb800', price: 540 },
  { id: 'ruby', name: 'Vermelho Rubi', hex: 0xff1f4b, css: '#ff1f4b', price: 540 },
  { id: 'violet', name: 'Violeta Neon', hex: 0xb04dff, css: '#b04dff', price: 620 },
  { id: 'emerald', name: 'Verde Esmeralda', hex: 0x10f580, css: '#10f580', price: 580 },
];

export const TINTS = [
  { id: 'clear', name: 'Claro', price: 0 },
  { id: 'medium', name: 'Médio', price: 220 },
  { id: 'dark', name: 'Escuro', price: 360 },
  { id: 'mirror', name: 'Espelhado', price: 560 },
];

export const PAINTS = [
  { id: 'metallic', name: 'Metálica', metalness: 0.72, roughness: 0.24, price: 0 },
  { id: 'pearlescent', name: 'Perolada', metalness: 0.62, roughness: 0.16, emissiveBoost: 0.14, price: 520 },
  { id: 'matte', name: 'Fosca (Matte)', metalness: 0.12, roughness: 0.82, price: 420 },
  { id: 'chrome', name: 'Cromada', metalness: 0.96, roughness: 0.07, price: 980 },
];

export const PAINT_COLORS = [
  { id: 'ruby', name: 'Rubi', hex: 0xd91c3a, css: '#d91c3a' },
  { id: 'solara_blue', name: 'Azul Solara', hex: 0x0a84ff, css: '#0a84ff' },
  { id: 'solar_gold', name: 'Dourado', hex: 0xf5b700, css: '#f5b700' },
  { id: 'pearl_white', name: 'Branco', hex: 0xf2f5fa, css: '#f2f5fa' },
  { id: 'onyx', name: 'Ônix', hex: 0x181c24, css: '#181c24' },
  { id: 'turbo_orange', name: 'Laranja', hex: 0xff6b1a, css: '#ff6b1a' },
  { id: 'emerald', name: 'Esmeralda', hex: 0x16c768, css: '#16c768' },
  { id: 'plasma_violet', name: 'Violeta', hex: 0x8a3ffc, css: '#8a3ffc' },
  { id: 'titanium', name: 'Titânio', hex: 0x9aa6b8, css: '#9aa6b8' },
  { id: 'cyber_cyan', name: 'Ciano', hex: 0x00d9f5, css: '#00d9f5' },
];

export const DECALS = [
  { id: 'none', name: 'Sem adesivo', price: 0 },
  { id: 'stripes', name: 'Faixas Esportivas Duplas', price: 340 },
  { id: 'flames', name: 'Chamas Racing', price: 520 },
  { id: 'lightning', name: 'Raios Elétricos', price: 560 },
  { id: 'tribal', name: 'Tribal Solar', price: 640 },
  { id: 'camo', name: 'Camuflagem Urbana', price: 680 },
  { id: 'cyber', name: 'Linhas Cyber Neon', price: 780 },
  { id: 'number', name: 'Número de Corrida (#88)', price: 460 },
];

const VALID_PERF = new Set(PERF_ITEMS.map(x => x.id));
const VALID_SPOILERS = new Set(SPOILERS.map(x => x.id));
const VALID_WHEELS = new Set(WHEELS.map(x => x.id));
const VALID_BODYKITS = new Set(BODYKITS.map(x => x.id));
const VALID_EXHAUSTS = new Set(EXHAUSTS.map(x => x.id));
const VALID_NEONS = new Set(NEONS.map(x => x.id));
const VALID_TINTS = new Set(TINTS.map(x => x.id));
const VALID_PAINTS = new Set(PAINTS.map(x => x.id));
const VALID_COLORS = new Set(PAINT_COLORS.map(x => x.id));
const VALID_DECALS = new Set(DECALS.map(x => x.id));

const SPOILER_MAP = new Map(SPOILERS.map(x => [x.id, x]));
const WHEEL_MAP = new Map(WHEELS.map(x => [x.id, x]));
const BODYKIT_MAP = new Map(BODYKITS.map(x => [x.id, x]));
const EXHAUST_MAP = new Map(EXHAUSTS.map(x => [x.id, x]));
const NEON_MAP = new Map(NEONS.map(x => [x.id, x]));
const TINT_MAP = new Map(TINTS.map(x => [x.id, x]));
const PAINT_MAP = new Map(PAINTS.map(x => [x.id, x]));
const COLOR_MAP = new Map(PAINT_COLORS.map(x => [x.id, x]));
const DECAL_MAP = new Map(DECALS.map(x => [x.id, x]));
const PERF_MAP = new Map(PERF_ITEMS.map(x => [x.id, x]));

const MAX_LVL = 4;
const SIG_SALT = 'solara-tun521-v1-k9x';

function fnv1a(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

function defaultCarData() {
  return {
    perf: { motor: 0, turbo: 0, freios: 0, suspensao: 0, pneus: 0, nitro: 0 },
    vis: {
      spoiler: 'stock',
      wheel: 'stock',
      bodykit: 'stock',
      exhaust: 'stock',
      neon: 'off',
      tint: 'clear',
      paint: 'metallic',
      color: 'ruby',
      decal: 'none',
    },
    owned: [
      'spoiler:stock', 'wheel:stock', 'bodykit:stock', 'exhaust:stock',
      'neon:off', 'tint:clear', 'paint:metallic', 'decal:none',
    ],
  };
}

function isValidOwnedToken(tok) {
  if (typeof tok !== 'string' || tok.length > 40) return false;
  const i = tok.indexOf(':');
  if (i <= 0) return false;
  const cat = tok.slice(0, i), id = tok.slice(i + 1);
  if (cat === 'spoiler') return VALID_SPOILERS.has(id);
  if (cat === 'wheel') return VALID_WHEELS.has(id);
  if (cat === 'bodykit') return VALID_BODYKITS.has(id);
  if (cat === 'exhaust') return VALID_EXHAUSTS.has(id);
  if (cat === 'neon') return VALID_NEONS.has(id);
  if (cat === 'tint') return VALID_TINTS.has(id);
  if (cat === 'paint') return VALID_PAINTS.has(id);
  if (cat === 'decal') return VALID_DECALS.has(id);
  return false;
}

function sanitizeCarData(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const def = defaultCarData();
  if (!raw.perf || typeof raw.perf !== 'object' || Array.isArray(raw.perf)) return null;
  if (!raw.vis || typeof raw.vis !== 'object' || Array.isArray(raw.vis)) return null;
  if (!Array.isArray(raw.owned)) return null;

  for (const k of VALID_PERF) {
    const v = raw.perf[k];
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > MAX_LVL) return null;
    def.perf[k] = v;
  }

  const vis = raw.vis;
  if (!VALID_SPOILERS.has(vis.spoiler)) return null;
  if (!VALID_WHEELS.has(vis.wheel)) return null;
  if (!VALID_BODYKITS.has(vis.bodykit)) return null;
  if (!VALID_EXHAUSTS.has(vis.exhaust)) return null;
  if (!VALID_NEONS.has(vis.neon)) return null;
  if (!VALID_TINTS.has(vis.tint)) return null;
  if (!VALID_PAINTS.has(vis.paint)) return null;
  if (!VALID_COLORS.has(vis.color)) return null;
  if (!VALID_DECALS.has(vis.decal)) return null;

  def.vis = {
    spoiler: vis.spoiler,
    wheel: vis.wheel,
    bodykit: vis.bodykit,
    exhaust: vis.exhaust,
    neon: vis.neon,
    tint: vis.tint,
    paint: vis.paint,
    color: vis.color,
    decal: vis.decal,
  };

  const ownedSet = new Set(def.owned);
  for (const tok of raw.owned) {
    if (!isValidOwnedToken(tok)) return null;
    ownedSet.add(tok);
  }
  // Equipped items must be owned
  const mustOwn = [
    'spoiler:' + def.vis.spoiler,
    'wheel:' + def.vis.wheel,
    'bodykit:' + def.vis.bodykit,
    'exhaust:' + def.vis.exhaust,
    'neon:' + def.vis.neon,
    'tint:' + def.vis.tint,
    'paint:' + def.vis.paint,
    'decal:' + def.vis.decal,
  ];
  for (const m of mustOwn) {
    if (!ownedSet.has(m)) return null;
  }
  def.owned = Array.from(ownedSet).sort();
  return def;
}

function computeStoreSig(cars) {
  const keys = Object.keys(cars).sort();
  const norm = {};
  for (const k of keys) norm[k] = cars[k];
  return fnv1a(SIG_SALT + '|' + JSON.stringify(norm));
}

// Cache de texturas procedurais 256x256 de adesivos/vinis
const DECAL_TEX_CACHE = new Map();

function getDecalTexture(id, accentHex) {
  if (!id || id === 'none') return null;
  const key = id + '_' + (accentHex || 0xffffff).toString(16);
  if (DECAL_TEX_CACHE.has(key)) return DECAL_TEX_CACHE.get(key);

  let tex = null;
  try {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 256, 256);

    const acc = '#' + ((accentHex || 0xffffff) & 0xffffff).toString(16).padStart(6, '0');

    if (id === 'stripes') {
      g.fillStyle = '#ffffff';
      g.fillRect(86, 0, 32, 256);
      g.fillRect(138, 0, 32, 256);
      g.fillStyle = '#ffb800';
      g.fillRect(76, 0, 6, 256);
      g.fillRect(174, 0, 6, 256);
    } else if (id === 'flames') {
      const gr = g.createLinearGradient(0, 256, 0, 20);
      gr.addColorStop(0, '#ff1e00');
      gr.addColorStop(0.55, '#ff8c00');
      gr.addColorStop(1, '#fff266');
      g.fillStyle = gr;
      for (let i = 0; i < 5; i++) {
        const x = 24 + i * 52;
        g.beginPath();
        g.moveTo(x - 18, 256);
        g.quadraticCurveTo(x - 28, 150, x - 6, 70 + (i % 2) * 35);
        g.quadraticCurveTo(x + 8, 120, x + 16, 40 + (i % 3) * 25);
        g.quadraticCurveTo(x + 34, 145, x + 22, 256);
        g.closePath();
        g.fill();
      }
    } else if (id === 'lightning') {
      g.strokeStyle = '#00f2ff';
      g.lineWidth = 10;
      g.shadowColor = '#00f2ff';
      g.shadowBlur = 12;
      for (const ox of [72, 168]) {
        g.beginPath();
        g.moveTo(ox, 10);
        g.lineTo(ox - 28, 92);
        g.lineTo(ox + 16, 104);
        g.lineTo(ox - 24, 188);
        g.lineTo(ox + 22, 198);
        g.lineTo(ox - 10, 248);
        g.stroke();
      }
      g.strokeStyle = '#ffffff';
      g.lineWidth = 3.5;
      g.stroke();
    } else if (id === 'tribal') {
      g.fillStyle = '#ffb800';
      g.strokeStyle = '#141820';
      g.lineWidth = 4;
      for (const s of [-1, 1]) {
        g.save();
        g.translate(128, 128);
        g.scale(s, 1);
        g.beginPath();
        g.moveTo(8, -112);
        g.bezierCurveTo(66, -86, 104, -36, 98, 22);
        g.bezierCurveTo(72, -10, 44, -22, 22, 18);
        g.bezierCurveTo(64, 48, 86, 84, 52, 114);
        g.bezierCurveTo(38, 76, 14, 58, 6, 94);
        g.closePath();
        g.fill();
        g.stroke();
        g.restore();
      }
    } else if (id === 'camo') {
      const cols = ['#2b313a', '#4d5866', '#8d99a8', '#1b2026'];
      const pts = [
        [20, 18, 92, 68], [130, 10, 112, 74], [55, 92, 118, 66],
        [170, 96, 82, 84], [12, 152, 98, 88], [116, 174, 124, 72],
        [82, 46, 68, 52], [180, 188, 64, 58],
      ];
      pts.forEach(([x, y, w, h], idx) => {
        g.fillStyle = cols[idx % cols.length];
        g.beginPath();
        g.moveTo(x, y + h * 0.2);
        g.lineTo(x + w * 0.45, y);
        g.lineTo(x + w, y + h * 0.35);
        g.lineTo(x + w * 0.8, y + h);
        g.lineTo(x + w * 0.15, y + h * 0.85);
        g.closePath();
        g.fill();
      });
    } else if (id === 'cyber') {
      g.strokeStyle = '#00f0ff';
      g.lineWidth = 5;
      for (let i = 0; i < 6; i++) {
        const y = 26 + i * 40;
        g.beginPath();
        g.moveTo(12, y);
        g.lineTo(74, y);
        g.lineTo(98, y + 18);
        g.lineTo(158, y + 18);
        g.lineTo(182, y);
        g.lineTo(244, y);
        g.stroke();
      }
      g.strokeStyle = '#ff2a85';
      g.lineWidth = 3;
      g.strokeRect(24, 24, 208, 208);
      g.fillStyle = '#00f0ff';
      for (let i = 0; i < 6; i++) {
        g.beginPath();
        g.arc(98, 44 + i * 40, 4, 0, Math.PI * 2);
        g.arc(158, 44 + i * 40, 4, 0, Math.PI * 2);
        g.fill();
      }
    } else if (id === 'number') {
      g.fillStyle = 'rgba(255,255,255,0.95)';
      g.beginPath();
      g.arc(128, 128, 96, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = 10;
      g.strokeStyle = '#111622';
      g.stroke();
      g.fillStyle = '#111622';
      g.font = 'italic 900 108px "Arial Black", Impact, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('#88', 128, 134);
      g.fillStyle = acc;
      g.fillRect(46, 22, 164, 10);
      g.fillRect(46, 224, 164, 10);
    }

    tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    DECAL_TEX_CACHE.set(key, tex);
  } catch (_) {
    tex = null;
  }
  return tex;
}

let _neonGlowTex = null;
function getNeonGlowTex() {
  if (_neonGlowTex) return _neonGlowTex;
  try {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 8, 64, 64, 62);
    gr.addColorStop(0, 'rgba(255,255,255,0.95)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0.45)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    _neonGlowTex = new THREE.CanvasTexture(c);
  } catch (_) {
    _neonGlowTex = null;
  }
  return _neonGlowTex;
}

function getCarBounds(v) {
  const sp = v.spec || {};
  const w = sp.w || 1.92;
  const len = sp.len || 4.55;
  const B = sp.body;
  const nose = B ? B.nose : len * 0.5;
  const tail = B ? B.tail : -len * 0.5;
  const ride = B ? B.ride : (sp.offroad ? 0.58 : 0.24);
  const deck = B ? B.deck : (sp.offroad ? 1.32 : 0.92);
  const roof = B ? B.roof : (sp.offroad ? 1.85 : 1.32);
  const hoodZ = B ? (B.nose + B.cabF) * 0.5 : len * 0.27;
  const hoodY = B ? (B.hoodF + B.belt) * 0.5 + 0.03 : deck + 0.02;
  const roofZ = B ? (B.roofF + B.roofR) * 0.5 : -0.15;
  return { w, len, nose, tail, ride, deck, roof, hoodZ, hoodY, roofZ, wr: sp.wr || 0.35, wb: sp.wb || 2.65 };
}

function makeElem(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

export class Tunagem521 {
  constructor(G) {
    this.G = G;
    this.isNeon = !!(G.SAVE_KEY && String(G.SAVE_KEY).startsWith('nd-'));
    this.storeKey = this.isNeon ? 'nd-tun521-v1' : 'mbd-tun521-v1';
    this.brandName = this.isNeon ? 'Garagem Neon Tuning' : 'Garagem Solara Tuning';
    this.accentCss = this.isNeon ? '#00f0ff' : '#ffb800';

    this.open = false;
    this.activeTab = 'perf';
    this.tamperRejected = false;
    this.cars = {};
    this._targetCar = null;
    this._camAngle = 0.65;
    this._studioLight = null;
    this._turntable = null;
    this._portal = null;
    this._portalPos = { x: 294, z: 58 };
    this._nearPortal = false;
    this._noiseBuf = null;
    this._backfireQueue = [];
    this._backfireCount = 0;
    this._lastBackfireAt = 0;
    this._audioPopsPlayed = 0;
    this._superFlameActive = false;
    this._flameMaxScale = 0;

    this._loadStore();
    this._injectStyles();
    this._buildUI();
    this._hookPhone();
    this._hookVehiclePrototype();
    this._buildPortal3D();

    // Expor referência limpa para testes e integração
    G._tun521 = this;
  }

  _loadStore() {
    this.cars = {};
    try {
      const raw = localStorage.getItem(this.storeKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || parsed.v !== 1 || !parsed.cars || typeof parsed.cars !== 'object' || Array.isArray(parsed.cars) || typeof parsed.sig !== 'string') {
        this.tamperRejected = true;
        this._saveStore();
        return;
      }
      const cleanCars = {};
      for (const k of Object.keys(parsed.cars)) {
        if (typeof k !== 'string' || k.length > 32 || !/^[a-z0-9_]+$/i.test(k)) {
          this.tamperRejected = true;
          this.cars = {};
          this._saveStore();
          return;
        }
        const c = sanitizeCarData(parsed.cars[k]);
        if (!c) {
          this.tamperRejected = true;
          this.cars = {};
          this._saveStore();
          return;
        }
        cleanCars[k] = c;
      }
      const expectedSig = computeStoreSig(cleanCars);
      if (parsed.sig !== expectedSig) {
        this.tamperRejected = true;
        this.cars = {};
        this._saveStore();
        return;
      }
      this.cars = cleanCars;
    } catch (_) {
      this.tamperRejected = true;
      this.cars = {};
      this._saveStore();
    }
  }

  _saveStore() {
    try {
      const sig = computeStoreSig(this.cars);
      localStorage.setItem(this.storeKey, JSON.stringify({ v: 1, cars: this.cars, sig }));
    } catch (_) {}
  }

  reloadFromStorage() {
    this.tamperRejected = false;
    this._loadStore();
    const v = this._resolvePlayerCar(false);
    if (v) this.applyAllToVehicle(v);
    if (this.open) this._renderPanel();
    return !this.tamperRejected;
  }

  getCarKey(v) {
    if (!v || !v.type) return 'sport';
    return String(v.type).toLowerCase().replace(/[^a-z0-9_]/g, '') || 'sport';
  }

  getCarData(key) {
    if (!this.cars[key]) {
      this.cars[key] = defaultCarData();
    }
    return this.cars[key];
  }

  _resolvePlayerCar(allowCall) {
    const G = this.G;
    if (G.player && G.player.vehicle && !G.player.vehicle.spec.boat && G.player.vehicle.type !== 'moto') {
      return G.player.vehicle;
    }
    if (this._targetCar && this._targetCar.root && this._targetCar.root.parent && !this._targetCar.spec.boat && this._targetCar.type !== 'moto') {
      return this._targetCar;
    }
    if (G.sigCar && !G.sigCar.spec.boat && G.sigCar.type !== 'moto') return G.sigCar;
    if (Array.isArray(G.vehicles)) {
      const found = G.vehicles.find(v => v && !v.npc && v.spec && !v.spec.boat && v.type !== 'moto')
        || G.vehicles.find(v => v && v.spec && !v.spec.boat && v.type !== 'moto');
      if (found) return found;
    }
    if (allowCall && typeof G.callCar === 'function') {
      try { G.callCar(); } catch (_) {}
      if (G.sigCar && !G.sigCar.spec.boat) return G.sigCar;
    }
    return null;
  }

  getStats(carKey) {
    const d = this.getCarData(carKey);
    const p = d.perf;
    return {
      velocidade: Math.min(100, 48 + p.motor * 12 + (p.nitro === 4 ? 4 : p.nitro)),
      aceleracao: Math.min(100, 45 + p.turbo * 12.5 + p.nitro * 1.2),
      aderencia: Math.min(100, 46 + p.pneus * 11 + p.suspensao * 2.5),
      frenagem: Math.min(100, 48 + p.freios * 12.5),
      nitro: Math.min(100, 20 + p.nitro * 20),
    };
  }

  // ==================== COMPRA E EQUIPAR ====================
  buyPerf(perfId) {
    if (!VALID_PERF.has(perfId)) return { ok: false, reason: 'invalid' };
    const v = this._resolvePlayerCar(true);
    const key = this.getCarKey(v);
    const data = this.getCarData(key);
    const cur = data.perf[perfId] | 0;
    if (cur >= MAX_LVL) return { ok: false, reason: 'max' };
    const next = cur + 1;
    const item = PERF_MAP.get(perfId);
    const price = item.prices[next];
    if (typeof price !== 'number' || price < 0 || !Number.isFinite(price)) return { ok: false, reason: 'price' };
    const money = (this.G.save && typeof this.G.save.money === 'number') ? this.G.save.money : 0;
    if (money < price) {
      if (this.G.ui && this.G.ui.toast) this.G.ui.toast('Saldo insuficiente ($' + price + '). Vença corridas para ganhar mais!', 2400);
      return { ok: false, reason: 'funds', price, money };
    }
    this.G.addMoney(-price);
    if (this.G.save.money < 0) this.G.save.money = 0;
    if (this.G.persist) this.G.persist();

    data.perf[perfId] = next;
    this._saveStore();
    if (v) this.applyAllToVehicle(v);
    this._playUiConfirm(perfId === 'nitro' && next === 4);
    if (perfId === 'nitro' && next === 4 && v) {
      this.triggerBackfireSequence(v, 3);
      if (this.G.ui && this.G.ui.toast) this.G.ui.toast('🔥 SUPER NITRO NÍVEL 4 EQUIPADO! Chama máxima + estouros na surdina!', 3000);
    }
    if (this.open) this._renderPanel();
    return { ok: true, level: next, price, money: this.G.save.money };
  }

  buyOrEquipVisual(cat, id) {
    let map = null;
    if (cat === 'spoiler') map = SPOILER_MAP;
    else if (cat === 'wheel') map = WHEEL_MAP;
    else if (cat === 'bodykit') map = BODYKIT_MAP;
    else if (cat === 'exhaust') map = EXHAUST_MAP;
    else if (cat === 'neon') map = NEON_MAP;
    else if (cat === 'tint') map = TINT_MAP;
    else if (cat === 'paint') map = PAINT_MAP;
    else if (cat === 'decal') map = DECAL_MAP;
    else if (cat === 'color') map = COLOR_MAP;
    else return { ok: false, reason: 'cat' };

    const item = map.get(id);
    if (!item) return { ok: false, reason: 'id' };

    const v = this._resolvePlayerCar(true);
    const key = this.getCarKey(v);
    const data = this.getCarData(key);

    if (cat === 'color') {
      data.vis.color = id;
      this._saveStore();
      if (v) this.applyAllToVehicle(v);
      this._playUiConfirm(false);
      if (this.open) this._renderPanel();
      return { ok: true, equipped: id };
    }

    const tok = cat + ':' + id;
    const owned = data.owned.includes(tok);
    if (!owned) {
      const price = item.price || 0;
      const money = (this.G.save && typeof this.G.save.money === 'number') ? this.G.save.money : 0;
      if (money < price) {
        if (this.G.ui && this.G.ui.toast) this.G.ui.toast('Saldo insuficiente ($' + price + ').', 2200);
        return { ok: false, reason: 'funds', price, money };
      }
      if (price > 0) {
        this.G.addMoney(-price);
        if (this.G.save.money < 0) this.G.save.money = 0;
        if (this.G.persist) this.G.persist();
      }
      data.owned.push(tok);
      data.owned.sort();
    }

    data.vis[cat] = id;
    this._saveStore();
    if (v) this.applyAllToVehicle(v);
    this._playUiConfirm(false);
    if (this.open) this._renderPanel();
    return { ok: true, equipped: id, bought: !owned, money: this.G.save.money };
  }

  // ==================== FÍSICA + SUPER NITRO + BACKFIRE ====================
  _hookVehiclePrototype() {
    if (Vehicle.prototype._tun521Hooked) return;
    Vehicle.prototype._tun521Hooked = true;

    const origDrive = Vehicle.prototype.drive;
    const origSync = Vehicle.prototype.sync;
    const self = this;

    Vehicle.prototype.drive = function (dt, inp, others, t) {
      const isPlayerCar = !this.npc && this.spec && !this.spec.boat && this.type !== 'moto';
      let savedSpec = null;
      let savedMotorLvl = null;
      let savedNitroLvl = null;
      let data = null;

      if (isPlayerCar) {
        const key = self.getCarKey(this);
        data = self.getCarData(key);
        const pf = data.perf;

        // Habilita nitro em qualquer carro com Nitro Nível >= 1 (mesmo carros civis sem this.tune)
        if (pf.nitro >= 1 && !this.tune) {
          this.tune = { paint: this.color || 0xff2d55, accent: 0xffffff, rim: 0xd0d6e0, style: 0, text: 'SOLARA', num: 88, _tun521: true };
        }
        if (this._tun521AppliedKey !== key) {
          self.applyAllToVehicle(this);
        }

        // Aplicar multiplicadores reais de desempenho de forma limpa durante este step
        savedSpec = { max: this.spec.max, acc: this.spec.acc, brake: this.spec.brake, grip: this.spec.grip, steer: this.spec.steer };
        savedMotorLvl = MOTOR.lvl;
        savedNitroLvl = NITRO.lvl;

        const superBoostExtra = (pf.nitro >= 4 && inp && inp.nitro && this.nitro > 0.02) ? 1.12 : 1.0;
        this.spec.max = savedSpec.max * (1 + pf.motor * 0.085) * superBoostExtra;
        this.spec.acc = savedSpec.acc * (1 + pf.turbo * 0.11) * (pf.nitro >= 4 && inp && inp.nitro ? 1.18 : 1.0);
        this.spec.brake = savedSpec.brake * (1 + pf.freios * 0.12);
        this.spec.grip = savedSpec.grip * (1 + pf.pneus * 0.095 + pf.suspensao * 0.035);
        this.spec.steer = savedSpec.steer * (1 + pf.suspensao * 0.045);

        if (pf.nitro > NITRO.lvl) NITRO.lvl = pf.nitro;
        if (pf.motor > MOTOR.lvl) MOTOR.lvl = pf.motor;

        // Para Super Nitro Nível 4, permitir ativar mesmo em velocidade baixa (> 0.3) e com reserva extra
        if (pf.nitro >= 4 && inp && inp.nitro && this.nitro > 0.02 && (inp.y > 0.05 || this.vf > 1.0)) {
          this._tun521SuperWant = true;
        } else {
          this._tun521SuperWant = false;
        }
      }

      const prevBoosting = !!this.boosting;
      const prevNitro = this.nitro;

      const res = origDrive.call(this, dt, inp, others, t);

      if (savedSpec) {
        this.spec.max = savedSpec.max;
        this.spec.acc = savedSpec.acc;
        this.spec.brake = savedSpec.brake;
        this.spec.grip = savedSpec.grip;
        this.spec.steer = savedSpec.steer;
        MOTOR.lvl = savedMotorLvl;
        NITRO.lvl = savedNitroLvl;
      }

      if (isPlayerCar && data) {
        const pf = data.perf;
        const isSuperNitro = pf.nitro >= 4;
        // Estabilidade de suspensão (reduz rolagem excessiva)
        if (pf.suspensao > 0) {
          this.roll *= (1 - pf.suspensao * 0.1);
        }

        if (isSuperNitro) {
          if (this.boosting) {
            this._tun521UsedSuper = true;
            this._tun521SuperTimer = (this._tun521SuperTimer || 0) + dt;
            // Quando o nitro entra nos últimos 18% enquanto acelera, dispara sequência de estouros!
            if (prevNitro >= 0.18 && this.nitro < 0.18 && !this._tun521LowPopped) {
              this._tun521LowPopped = true;
              self.triggerBackfireSequence(this, 3);
            }
          } else {
            // Ao soltar o nitro ou desacelerar logo após usar Super Nitro -> 2 a 4 estouros esportivos!
            if (prevBoosting && this._tun521UsedSuper && (this._tun521SuperTimer || 0) > 0.08) {
              const pops = 2 + Math.floor(Math.random() * 3); // 2 a 4 estouros
              self.triggerBackfireSequence(this, pops);
              this._tun521UsedSuper = false;
              this._tun521SuperTimer = 0;
            }
            if (this.nitro > 0.35) this._tun521LowPopped = false;
          }
        }
      }

      return res;
    };

    Vehicle.prototype.sync = function (dt) {
      origSync.call(this, dt);
      if (!this.npc && this._tun521Flames && this._tun521Flames.length) {
        const key = self.getCarKey(this);
        const data = self.getCarData(key);
        const nitroLvl = data.perf.nitro | 0;
        const isSuper = nitroLvl >= 4;
        const now = performance.now();
        const backfireOn = (this._tun521PopUntil || 0) > now;
        const active = !!this.boosting || backfireOn;

        // Ocultar chamas originais quando estamos renderizando nossas chamas calibradas nas ponteiras
        if (this.flames && active && (isSuper || backfireOn || data.vis.exhaust !== 'stock')) {
          for (const f of this.flames) f.visible = false;
        }

        let maxSc = 0;
        for (const fl of this._tun521Flames) {
          fl.group.visible = active;
          if (!active) continue;
          if (backfireOn && !this.boosting) {
            // Rajada explosiva de estouro (laranja/amarela intensa saindo da surdina)
            const k = 1.45 + Math.random() * 0.95;
            const w = 1.45 + Math.random() * 0.45;
            fl.group.scale.set(w, w, k);
            fl.outer.material.color.setHex(0xff9a1a);
            fl.outer.material.opacity = 0.96;
            fl.core.material.color.setHex(0xfff5b8);
            fl.core.material.opacity = 1.0;
            maxSc = Math.max(maxSc, k);
          } else if (isSuper) {
            // Chama de Super Nitro Nível 4: muito mais longa, intensa, núcleo azul-branco + labareda laranja/dourada pulsante
            const pulse = 0.88 + Math.random() * 0.45;
            const lenScale = (2.35 + (this.nStage || 1) * 0.12) * pulse;
            const wScale = 1.55 + Math.random() * 0.3;
            fl.group.scale.set(wScale, wScale, lenScale);
            fl.outer.material.color.setHex(Math.random() > 0.35 ? 0xff7b00 : 0xffb703);
            fl.outer.material.opacity = 0.94;
            fl.core.material.color.setHex(0xc8f0ff);
            fl.core.material.opacity = 1.0;
            maxSc = Math.max(maxSc, lenScale);
          } else {
            const lenScale = (1.1 + nitroLvl * 0.22) * (0.85 + Math.random() * 0.35);
            fl.group.scale.set(1.05, 1.05, lenScale);
            fl.outer.material.color.setHex(0xff6b1a);
            fl.outer.material.opacity = 0.84;
            fl.core.material.color.setHex(0x7cc8ff);
            fl.core.material.opacity = 0.92;
            maxSc = Math.max(maxSc, lenScale);
          }
        }

        if (this._tun521RearLight) {
          this._tun521RearLight.visible = active;
          if (active) {
            this._tun521RearLight.intensity = backfireOn ? 5.2 : (isSuper ? 3.8 + Math.random() * 1.4 : 1.5);
            this._tun521RearLight.color.setHex(backfireOn ? 0xffaa22 : (isSuper ? 0xff8822 : 0xff6611));
          }
        }

        if (isSuper && this.boosting) {
          self._superFlameActive = true;
          self._flameMaxScale = Math.max(self._flameMaxScale, maxSc);
        } else if (!this.boosting && !backfireOn) {
          self._superFlameActive = false;
        }
      }
    };
  }

  // ==================== ÁUDIO DE ESTOUROS DE ESCAPAMENTO (POPS & BANGS ESPORTIVO) ====================
  _getAudioCtx() {
    const A = this.G.audio;
    if (A && (A.muted || A.hold)) return null;
    if (A && A.ctx) {
      if (A.ctx.state === 'suspended') {
        try { A.ctx.resume(); } catch (_) {}
      }
      return A.ctx;
    }
    return null;
  }

  _playSportsCarPop(intensity = 1.0) {
    this._audioPopsPlayed++;
    const ctx = this._getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const dest = (this.G.audio && this.G.audio.master) ? this.G.audio.master : ctx.destination;

      // 1) Sub-thump grave de escapamento esportivo V8/turbo (70–130 Hz, seco e encorpado — NÃO agudo de moto)
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      osc.type = 'triangle';
      const fStart = 115 + Math.random() * 18;
      const fEnd = 68 + Math.random() * 12;
      osc.frequency.setValueAtTime(fStart, now);
      osc.frequency.exponentialRampToValueAtTime(fEnd, now + 0.085);

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(280, now);
      lp.Q.setValueAtTime(1.8, now);

      oscGain.gain.setValueAtTime(0.001, now);
      oscGain.gain.linearRampToValueAtTime(0.58 * intensity, now + 0.008);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

      osc.connect(lp);
      lp.connect(oscGain);
      oscGain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.12);

      // 2) Estalo seco filtrado de backfire no escapamento (bandpass 420–680 Hz, decaimento rápido 45 ms)
      if (!this._noiseBuf || this._noiseBuf.sampleRate !== ctx.sampleRate) {
        const len = Math.floor(ctx.sampleRate * 0.12);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.028));
        }
        this._noiseBuf = buf;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = this._noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(460 + Math.random() * 200, now);
      bp.Q.setValueAtTime(1.4, now);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.42 * intensity, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(dest);
      noise.start(now);
      noise.stop(now + 0.09);
    } catch (_) {}
  }

  _playUiConfirm(epic) {
    const ctx = this._getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const dest = (this.G.audio && this.G.audio.master) ? this.G.audio.master : ctx.destination;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(epic ? 520 : 620, now);
      osc.frequency.exponentialRampToValueAtTime(epic ? 1040 : 880, now + (epic ? 0.18 : 0.09));
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (epic ? 0.22 : 0.11));
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + (epic ? 0.23 : 0.12));
    } catch (_) {}
  }

  triggerBackfireSequence(v, count = 3) {
    const n = Math.max(2, Math.min(4, count | 0));
    const now = performance.now();
    let delay = 0;
    for (let i = 0; i < n; i++) {
      this._backfireQueue.push({
        at: now + delay,
        v,
        intensity: 0.85 + Math.random() * 0.25,
      });
      delay += 95 + Math.floor(Math.random() * 75);
    }
  }

  // ==================== APLICAÇÃO VISUAL 3D NO CARRO ====================
  applyAllToVehicle(v) {
    if (!v || !v.body || !v.spec || v.spec.boat || v.type === 'moto') return;
    const key = this.getCarKey(v);
    const data = this.getCarData(key);
    const vis = data.vis;
    const B = getCarBounds(v);

    v._tun521AppliedKey = key;

    // 1. Limpar grupo anterior sem vazar
    if (v._tun521Group && v._tun521Group.parent) {
      v._tun521Group.parent.remove(v._tun521Group);
    }
    if (v._tun521Under && v._tun521Under.parent) {
      v._tun521Under.parent.remove(v._tun521Under);
    }
    if (v._tun521WheelOverlays) {
      for (const o of v._tun521WheelOverlays) {
        if (o && o.parent) o.parent.remove(o);
      }
    }
    v._tun521WheelOverlays = [];
    v._tun521Flames = [];

    const grp = new THREE.Group();
    grp.name = 'tun521_parts';
    v.body.add(grp);
    v._tun521Group = grp;

    const under = new THREE.Group();
    under.name = 'tun521_under';
    v.root.add(under);
    v._tun521Under = under;

    // 2. Pintura especial + Cor na carroceria (clonada por veículo, sem alterar S.paint global)
    const pDef = PAINT_MAP.get(vis.paint) || PAINTS[0];
    const cDef = COLOR_MAP.get(vis.color) || PAINT_COLORS[0];
    const hasCustomPaint = vis.paint !== 'metallic' || vis.color !== 'ruby' || data.owned.length > 8;
    const paintMat = new THREE.MeshStandardMaterial({
      color: cDef.hex,
      metalness: pDef.metalness,
      roughness: pDef.roughness,
      emissive: pDef.emissiveBoost ? new THREE.Color(cDef.hex).multiplyScalar(pDef.emissiveBoost) : 0x000000,
    });

    // 3. Vidro fumê
    const tintId = vis.tint || 'clear';
    let glassMat = null;
    if (tintId === 'clear') {
      glassMat = new THREE.MeshStandardMaterial({ color: 0x2a455a, roughness: 0.14, metalness: 0.55, transparent: true, opacity: 0.38 });
    } else if (tintId === 'medium') {
      glassMat = new THREE.MeshStandardMaterial({ color: 0x161e26, roughness: 0.12, metalness: 0.65, transparent: true, opacity: 0.68 });
    } else if (tintId === 'dark') {
      glassMat = new THREE.MeshStandardMaterial({ color: 0x070a0e, roughness: 0.1, metalness: 0.72, transparent: true, opacity: 0.9 });
    } else {
      glassMat = new THREE.MeshStandardMaterial({ color: 0x90c8f0, roughness: 0.06, metalness: 0.96, transparent: false, opacity: 1.0 });
    }

    // Identificar e atualizar materiais de pintura e vidro no corpo original do carro
    v.body.traverse(obj => {
      if (!obj.isMesh || obj.parent === grp || obj.name.startsWith('tun_')) return;
      // Pular peças filhas do nosso grupo
      let cur = obj;
      while (cur) { if (cur === grp) return; cur = cur.parent; }
      const m = obj.material;
      if (!m) return;
      if (obj.userData._origMat521 === undefined) {
        obj.userData._origMat521 = m;
      }
      const orig = obj.userData._origMat521;
      if (!orig) return;

      // Detectar vidro (transparente com opacity < 0.85 ou nome/cor azulada escura)
      const isGlass = (!!orig.transparent && orig.opacity > 0.15 && orig.opacity < 0.88 && !orig.map) || (!!orig.color && orig.color.getHex() === 0x111820 && orig.roughness <= 0.15);
      if (isGlass) {
        if (tintId !== 'clear') obj.material = glassMat;
        else obj.material = orig;
        return;
      }
      // Detectar pintura da carroceria (MeshStandardMaterial opaco sem mapa, não muito escuro como pneu/trim)
      const isPaintCandidate = orig.isMeshStandardMaterial && !orig.transparent && !orig.map && orig.roughness < 0.65 && orig.metalness > 0.15;
      if (isPaintCandidate && hasCustomPaint) {
        // Preservar faróis / lanternas (emissive forte)
        const em = orig.emissive ? (orig.emissive.r + orig.emissive.g + orig.emissive.b) : 0;
        if (em < 0.25) {
          obj.material = paintMat;
        }
      }
    });

    const matCarbon = new THREE.MeshStandardMaterial({ color: 0x161920, metalness: 0.45, roughness: 0.36 });
    const matChrome = new THREE.MeshStandardMaterial({ color: 0xdce4ee, metalness: 0.94, roughness: 0.12 });
    const matTitanium = new THREE.MeshStandardMaterial({ color: 0x4b93ff, metalness: 0.92, roughness: 0.14, emissive: 0x123268, emissiveIntensity: 0.35 });
    const matGold = new THREE.MeshStandardMaterial({ color: 0xf4c430, metalness: 0.9, roughness: 0.18 });
    const matNeonCyan = new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.6, metalness: 0.3, roughness: 0.2 });

    // 4. Aerofólio / Spoiler 3D
    if (vis.spoiler && vis.spoiler !== 'stock') {
      const spG = new THREE.Group();
      spG.name = 'tun_spoiler_' + vis.spoiler;
      const zSp = B.tail + 0.22;
      const ySp = B.deck + 0.04;
      const wSp = B.w * 0.92;

      if (vis.spoiler === 'lip') {
        const lip = new THREE.Mesh(new THREE.BoxGeometry(wSp * 0.92, 0.06, 0.18), matCarbon);
        lip.position.set(0, ySp + 0.02, zSp - 0.04);
        lip.rotation.x = 0.22;
        spG.add(lip);
      } else if (vis.spoiler === 'gt') {
        for (const sx of [-1, 1]) {
          const st = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.16), matCarbon);
          st.position.set(sx * wSp * 0.3, ySp + 0.16, zSp);
          spG.add(st);
          const ep = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.34), paintMat);
          ep.position.set(sx * wSp * 0.5, ySp + 0.34, zSp - 0.03);
          spG.add(ep);
        }
        const wing = new THREE.Mesh(new THREE.BoxGeometry(wSp, 0.045, 0.28), matCarbon);
        wing.position.set(0, ySp + 0.34, zSp - 0.03);
        wing.rotation.x = -0.08;
        spG.add(wing);
      } else if (vis.spoiler === 'dual_carbon') {
        for (const sx of [-1, 1]) {
          const st = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.44, 0.18), matCarbon);
          st.position.set(sx * wSp * 0.32, ySp + 0.21, zSp);
          spG.add(st);
          const ep = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.24, 0.38), matCarbon);
          ep.position.set(sx * wSp * 0.52, ySp + 0.38, zSp - 0.04);
          spG.add(ep);
        }
        const w1 = new THREE.Mesh(new THREE.BoxGeometry(wSp * 1.04, 0.042, 0.28), matCarbon);
        w1.position.set(0, ySp + 0.32, zSp - 0.02);
        const w2 = new THREE.Mesh(new THREE.BoxGeometry(wSp * 1.02, 0.038, 0.22), matCarbon);
        w2.position.set(0, ySp + 0.44, zSp - 0.08);
        w2.rotation.x = -0.14;
        spG.add(w1, w2);
      } else if (vis.spoiler === 'solar_cyber') {
        for (const sx of [-1, 1]) {
          const st = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.22), matCarbon);
          st.position.set(sx * wSp * 0.34, ySp + 0.2, zSp + 0.02);
          st.rotation.x = -0.18;
          spG.add(st);
          const ep = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.22, 0.42), matGold);
          ep.position.set(sx * wSp * 0.53, ySp + 0.38, zSp - 0.04);
          spG.add(ep);
        }
        const blade = new THREE.Mesh(new THREE.BoxGeometry(wSp * 1.06, 0.048, 0.3), matCarbon);
        blade.position.set(0, ySp + 0.4, zSp - 0.05);
        const led = new THREE.Mesh(new THREE.BoxGeometry(wSp * 1.02, 0.02, 0.03), matNeonCyan);
        led.position.set(0, ySp + 0.4, zSp - 0.205);
        spG.add(blade, led);
      }
      grp.add(spG);
    }

    // 5. Body Kit 3D (Splitter dianteiro, Saias laterais, Difusor traseiro, Capô Scoop)
    if (vis.bodykit && vis.bodykit !== 'stock') {
      const bkG = new THREE.Group();
      bkG.name = 'tun_bodykit_' + vis.bodykit;

      // Splitter dianteiro
      const splitter = new THREE.Mesh(new THREE.BoxGeometry(B.w * 1.02, 0.05, 0.38), matCarbon);
      splitter.name = 'tun_splitter';
      splitter.position.set(0, B.ride + 0.03, B.nose + 0.04);
      bkG.add(splitter);

      if (vis.bodykit === 'aero_pro' || vis.bodykit === 'hyper_full') {
        // Saias laterais
        const skirts = new THREE.Group();
        skirts.name = 'tun_skirts';
        for (const sx of [-1, 1]) {
          const sk = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, B.wb * 0.78), matCarbon);
          sk.position.set(sx * (B.w * 0.5 + 0.02), B.ride + 0.05, 0);
          skirts.add(sk);
        }
        bkG.add(skirts);

        // Difusor traseiro
        const diff = new THREE.Group();
        diff.name = 'tun_diffuser';
        const dBase = new THREE.Mesh(new THREE.BoxGeometry(B.w * 0.86, 0.06, 0.34), matCarbon);
        dBase.position.set(0, B.ride + 0.04, B.tail - 0.02);
        diff.add(dBase);
        for (let i = -2; i <= 2; i++) {
          const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.3), matCarbon);
          fin.position.set(i * (B.w * 0.16), B.ride + 0.1, B.tail - 0.02);
          diff.add(fin);
        }
        bkG.add(diff);
      }

      if (vis.bodykit === 'hyper_full') {
        // Capô com entrada de ar (scoop)
        const scoop = new THREE.Group();
        scoop.name = 'tun_scoop';
        const sBody = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.11, 0.68), matCarbon);
        sBody.position.set(0, B.hoodY + 0.05, B.hoodZ);
        const sIn = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.05), matChrome);
        sIn.position.set(0, B.hoodY + 0.055, B.hoodZ + 0.34);
        scoop.add(sBody, sIn);
        bkG.add(scoop);
      }
      grp.add(bkG);
    }

    // 6. Escapamentos 3D + Chamas calibradas nas ponteiras
    const exhDef = EXHAUST_MAP.get(vis.exhaust) || EXHAUSTS[0];
    const exhG = new THREE.Group();
    exhG.name = 'tun_exhaust_' + exhDef.id;
    const exhMat = exhDef.id === 'titanium_blue' ? matTitanium : matChrome;
    const ez = B.tail - 0.06;
    const ey = B.ride + 0.15;
    let tipXs = [B.w * 0.28];
    if (exhDef.id === 'dual_chrome') tipXs = [-B.w * 0.26, B.w * 0.26];
    else if (exhDef.id === 'quad_racing' || exhDef.id === 'titanium_blue') {
      tipXs = [-B.w * 0.32, -B.w * 0.19, B.w * 0.19, B.w * 0.32];
    }

    const tipGeo = new THREE.CylinderGeometry(0.055, 0.062, 0.26, 12);
    tipGeo.rotateX(Math.PI / 2);
    const outerFlameGeo = new THREE.ConeGeometry(0.115, 1.05, 10, 1, true);
    outerFlameGeo.rotateX(-Math.PI / 2);
    outerFlameGeo.translate(0, 0, -0.52);
    const coreFlameGeo = new THREE.ConeGeometry(0.062, 0.68, 8, 1, true);
    coreFlameGeo.rotateX(-Math.PI / 2);
    coreFlameGeo.translate(0, 0, -0.34);

    for (const sx of tipXs) {
      if (exhDef.id !== 'stock') {
        const pipe = new THREE.Mesh(tipGeo, exhMat);
        pipe.position.set(sx, ey, ez);
        exhG.add(pipe);
      }
      const fm = new THREE.MeshBasicMaterial({ color: 0xff7b00, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const cm = new THREE.MeshBasicMaterial({ color: 0xc8f0ff, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const fg = new THREE.Group();
      fg.position.set(sx, ey, ez - 0.12);
      const outerM = new THREE.Mesh(outerFlameGeo, fm);
      const coreM = new THREE.Mesh(coreFlameGeo, cm);
      fg.add(outerM, coreM);
      fg.visible = false;
      exhG.add(fg);
      v._tun521Flames.push({ group: fg, outer: outerM, core: coreM });
    }

    // Luz traseira dinâmica para o Super Nitro e estouros
    const rearLight = new THREE.PointLight(0xff8822, 0, 9.5, 1.8);
    rearLight.position.set(0, ey + 0.18, ez - 0.65);
    rearLight.visible = false;
    exhG.add(rearLight);
    v._tun521RearLight = rearLight;
    grp.add(exhG);

    // 7. Rodas / Aros 3D (acoplados dentro de cada v.wheels[i] para girar com as rodas!)
    if (vis.wheel && vis.wheel !== 'stock' && Array.isArray(v.wheels)) {
      const r = B.wr * 0.62;
      const rimMat = vis.wheel === 'solar_gold' ? matGold
        : vis.wheel === 'neon_rim' ? matNeonCyan
        : vis.wheel === 'racing' ? matCarbon
        : matChrome;

      for (let wi = 0; wi < v.wheels.length; wi++) {
        const wh = v.wheels[wi];
        if (!wh) continue;
        const rimG = new THREE.Group();
        rimG.name = 'tun_wheel_' + vis.wheel;
        const spokes = vis.wheel === 'sport5' ? 5 : vis.wheel === 'racing' ? 8 : vis.wheel === 'turbine' ? 7 : 6;

        for (const side of [-1, 1]) {
          const xOff = side * 0.155;
          const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.022, 6, 16), rimMat);
          ring.rotation.y = Math.PI / 2;
          ring.position.x = xOff;
          rimG.add(ring);

          const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.24, r * 0.24, 0.03, 10), matGold);
          hub.rotation.z = Math.PI / 2;
          hub.position.x = xOff;
          rimG.add(hub);

          for (let s = 0; s < spokes; s++) {
            const ang = (s / spokes) * Math.PI * 2;
            const spk = new THREE.Mesh(new THREE.BoxGeometry(0.024, r * 0.92, vis.wheel === 'turbine' ? 0.055 : 0.034), rimMat);
            spk.position.set(xOff, Math.sin(ang) * r * 0.45, Math.cos(ang) * r * 0.45);
            spk.rotation.x = ang + (vis.wheel === 'turbine' ? 0.35 : 0);
            rimG.add(spk);
          }
        }
        wh.add(rimG);
        v._tun521WheelOverlays.push(rimG);
      }
    }

    // 8. Neon / Underbody Glow
    const neonDef = NEON_MAP.get(vis.neon);
    if (neonDef && neonDef.hex != null) {
      const glowTex = getNeonGlowTex();
      const gm = new THREE.MeshBasicMaterial({
        map: glowTex,
        color: neonDef.hex,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(B.w + 2.2, B.len + 2.0), gm);
      plane.rotation.x = -Math.PI / 2;
      plane.position.y = 0.06;
      plane.name = 'tun_neon_' + neonDef.id;
      under.add(plane);

      const barMat = new THREE.MeshBasicMaterial({ color: neonDef.hex, toneMapped: false });
      for (const sx of [-1, 1]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, B.wb * 0.8), barMat);
        bar.position.set(sx * (B.w * 0.46), B.ride + 0.02, 0);
        grp.add(bar);
      }
    }

    // 9. Adesivo / Vinil 3D procedural (CanvasTexture 256x256 em cache)
    if (vis.decal && vis.decal !== 'none') {
      const dTex = getDecalTexture(vis.decal, cDef.hex);
      if (dTex) {
        const dm = new THREE.MeshBasicMaterial({
          map: dTex,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -4,
        });
        const decG = new THREE.Group();
        decG.name = 'tun_decal_' + vis.decal;

        // Painel no capô
        const hoodPanel = new THREE.Mesh(new THREE.PlaneGeometry(B.w * 0.66, 1.05), dm);
        hoodPanel.rotation.x = -Math.PI / 2 + 0.08;
        hoodPanel.position.set(0, B.hoodY + 0.045, B.hoodZ);
        decG.add(hoodPanel);

        // Painel no teto
        const roofPanel = new THREE.Mesh(new THREE.PlaneGeometry(B.w * 0.56, 0.86), dm);
        roofPanel.rotation.x = -Math.PI / 2;
        roofPanel.position.set(0, B.roof + 0.055, B.roofZ);
        decG.add(roofPanel);

        // Painéis laterais (portas)
        const sideW = Math.min(1.42, B.wb * 0.56);
        const sideH = 0.42;
        for (const sx of [-1, 1]) {
          const sp = new THREE.Mesh(new THREE.PlaneGeometry(sideW, sideH), dm);
          sp.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
          sp.position.set(sx * (B.w * 0.5 + 0.015), B.ride + 0.38, 0);
          decG.add(sp);
        }
        grp.add(decG);
      }
    }
  }

  // ==================== PORTAL 3D DA OFICINA NA CIDADE ====================
  _buildPortal3D() {
    const G = this.G;
    if (!G.scene) return;
    const { x, z } = this._portalPos;
    const y = surfaceY(x, z);
    const root = new THREE.Group();
    root.name = 'tun521_portal';
    root.position.set(x, y, z);

    const accent = this.isNeon ? 0x00f0ff : 0xffb800;
    const matFrame = new THREE.MeshStandardMaterial({ color: 0x1a202c, metalness: 0.78, roughness: 0.25 });
    const matGlow = new THREE.MeshBasicMaterial({ color: accent, toneMapped: false });

    // Arco moderno de oficina
    for (const sx of [-2.4, 2.4]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.8, 0.32), matFrame);
      col.position.set(sx, 1.9, 0);
      root.add(col);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.4, 0.36), matGlow);
      strip.position.set(sx, 1.9, 0);
      root.add(strip);
    }
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.42, 0.42), matFrame);
    topBar.position.set(0, 3.9, 0);
    root.add(topBar);
    const topGlow = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.1, 0.46), matGlow);
    topGlow.position.set(0, 3.68, 0);
    root.add(topGlow);

    // Anel luminoso no chão
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.3, 2.65, 32), new THREE.MeshBasicMaterial({ color: accent, side: THREE.DoubleSide, transparent: true, opacity: 0.72, toneMapped: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    root.add(ring);

    // Emblema giratório no topo
    const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.85, metalness: 0.8, roughness: 0.2 }));
    badge.position.set(0, 4.75, 0);
    root.add(badge);

    G.scene.add(root);
    this._portal = { root, badge, ring };
  }

  // ==================== INTERFACE DA GARAGEM (100% DOM API) ====================
  _injectStyles() {
    if (document.getElementById('tun521css')) return;
    const st = document.createElement('style');
    st.id = 'tun521css';
    const acc = this.accentCss;
    st.textContent = [
      '#tun521Wrap{position:fixed;inset:0;z-index:88;display:none;pointer-events:none;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}',
      '#tun521Wrap.open{display:flex;flex-direction:row;justify-content:flex-end;align-items:stretch}',
      'body.tun521Open #re513, body.tun521Open #rm512, body.tun521Open [id^="c508Inv"]{display:none!important}',
      '#tun521Top{position:fixed;top:12px;left:12px;z-index:90;display:none;align-items:center;gap:10px;padding:8px 14px;border-radius:14px;background:rgba(12,16,26,.88);border:1px solid rgba(255,255,255,.16);backdrop-filter:blur(10px);color:#f4f7ff;pointer-events:auto;box-shadow:0 8px 28px rgba(0,0,0,.45)}',
      '#tun521Wrap.open #tun521Top{display:flex}',
      '#tun521Top b{font-size:14px;letter-spacing:.3px}',
      '#tun521Money{font-size:13px;font-weight:800;padding:3px 9px;border-radius:999px;background:rgba(22,199,104,.22);color:#5ef2a0;border:1px solid rgba(94,242,160,.35)}',
      '#tun521Close{margin-left:6px;padding:6px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(255,60,90,.24);color:#fff;font-weight:700;font-size:12px;cursor:pointer}',
      '#tun521Panel{pointer-events:auto;width:368px;max-width:44vw;height:100%;background:linear-gradient(180deg,rgba(13,18,29,.94),rgba(9,13,22,.96));border-left:1px solid rgba(255,255,255,.14);color:#f2f6ff;display:flex;flex-direction:column;backdrop-filter:blur(12px);box-shadow:-10px 0 34px rgba(0,0,0,.5)}',
      '.tun521Head{padding:12px 14px 8px;border-bottom:1px solid rgba(255,255,255,.1);display:flex;flex-direction:column;gap:8px}',
      '.tun521CarRow{display:flex;align-items:center;justify-content:space-between;gap:8px}',
      '.tun521CarRow strong{font-size:14px;color:' + acc + '}',
      '.tun521TestBtn{padding:5px 10px;border-radius:8px;border:1px solid rgba(255,140,30,.5);background:rgba(255,120,20,.22);color:#ffd29d;font-size:11px;font-weight:700;cursor:pointer}',
      '.tun521Stats{display:grid;grid-template-columns:1fr 1fr;gap:5px 10px}',
      '.tun521Stat{display:flex;flex-direction:column;gap:2px}',
      '.tun521StatTop{display:flex;justify-content:space-between;font-size:10.5px;opacity:.85}',
      '.tun521Bar{height:5px;border-radius:999px;background:rgba(255,255,255,.12);overflow:hidden}',
      '.tun521Fill{height:100%;border-radius:999px;background:linear-gradient(90deg,' + acc + ',#ff5e3a);transition:width .2s}',
      '.tun521Tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:8px 10px;border-bottom:1px solid rgba(255,255,255,.1)}',
      '.tun521Tab{padding:7px 4px;border-radius:9px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#cfd8ea;font-size:10.5px;font-weight:700;cursor:pointer;text-align:center}',
      '.tun521Tab.on{border-color:' + acc + ';background:rgba(255,184,0,.18);color:#fff}',
      '.tun521Body{flex:1;overflow-y:auto;padding:10px 12px 18px;display:flex;flex-direction:column;gap:10px}',
      '.tun521SecTitle{font-size:11.5px;font-weight:800;letter-spacing:.4px;text-transform:uppercase;color:#9eb3d6;margin:4px 0 2px}',
      '.tun521Card{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 10px;border-radius:11px;background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.1)}',
      '.tun521Card.eq{border-color:' + acc + ';background:rgba(255,184,0,.12)}',
      '.tun521CardL{min-width:0;flex:1}',
      '.tun521CardL b{display:block;font-size:12.5px;line-height:1.2}',
      '.tun521CardL small{display:block;font-size:10.5px;opacity:.75;margin-top:2px}',
      '.tun521Pips{display:flex;gap:3px;margin-top:4px}',
      '.tun521Pip{width:16px;height:4px;border-radius:999px;background:rgba(255,255,255,.16)}',
      '.tun521Pip.on{background:' + acc + '}',
      '.tun521Btn{padding:6px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.1);color:#fff;font-size:11px;font-weight:800;cursor:pointer;white-space:nowrap}',
      '.tun521Btn.buy{background:linear-gradient(135deg,#18b865,#0f8f4c);border-color:rgba(120,255,180,.4)}',
      '.tun521Btn.eq{background:rgba(255,184,0,.22);border-color:' + acc + ';color:#fff}',
      '.tun521Btn:disabled{opacity:.45;cursor:default}',
      '.tun521Swatches{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}',
      '.tun521Sw{height:30px;border-radius:8px;border:2px solid rgba(255,255,255,.22);cursor:pointer}',
      '.tun521Sw.on{border-color:#fff;box-shadow:0 0 0 2px ' + acc + '}',
      '@media (max-width:700px) and (orientation:portrait){',
      '  #tun521Wrap.open{flex-direction:column;justify-content:flex-end}',
      '  #tun521Panel{width:100%;max-width:100%;height:54%;border-left:none;border-top:1px solid rgba(255,255,255,.18)}',
      '  #tun521Top{top:8px;left:8px;right:8px;justify-content:space-between;padding:6px 10px}',
      '}',
      '@media (max-height:460px){',
      '  #tun521Panel{width:340px;max-width:52vw}',
      '  .tun521Head{padding:8px 10px 6px;gap:4px}',
      '  .tun521Tabs{padding:5px 8px}',
      '  .tun521Body{padding:6px 10px 12px;gap:6px}',
      '}',
    ].join('');
    document.head.appendChild(st);
  }

  _buildUI() {
    if (document.getElementById('tun521Wrap')) return;
    const wrap = makeElem('div');
    wrap.id = 'tun521Wrap';

    const top = makeElem('div');
    top.id = 'tun521Top';
    const title = makeElem('b', null, '🔧 ' + this.brandName);
    const money = makeElem('span');
    money.id = 'tun521Money';
    money.textContent = '$0';
    const closeBtn = makeElem('button', null, '✕ Sair');
    closeBtn.id = 'tun521Close';
    closeBtn.type = 'button';
    closeBtn.onclick = () => this.closeGarage();
    top.append(title, money, closeBtn);

    const panel = makeElem('div');
    panel.id = 'tun521Panel';

    const head = makeElem('div', 'tun521Head');
    const carRow = makeElem('div', 'tun521CarRow');
    const carName = makeElem('strong', null, 'Veículo');
    carName.id = 'tun521CarName';
    const testBtn = makeElem('button', 'tun521TestBtn', '🔥 Testar Chama & Estouro');
    testBtn.type = 'button';
    testBtn.onclick = () => {
      const v = this._resolvePlayerCar(true);
      if (v) this.triggerBackfireSequence(v, 3);
    };
    carRow.append(carName, testBtn);

    const statsBox = makeElem('div', 'tun521Stats');
    statsBox.id = 'tun521Stats';
    head.append(carRow, statsBox);

    const tabs = makeElem('div', 'tun521Tabs');
    const tabDefs = [
      ['perf', '⚡ Desempenho'],
      ['aero', '🏎️ Aero & Visual'],
      ['paint', '🎨 Pintura & Vinis'],
      ['nitro', '🔥 Nitro & Neon'],
    ];
    this._tabBtns = {};
    for (const [id, label] of tabDefs) {
      const tb = makeElem('button', 'tun521Tab' + (id === this.activeTab ? ' on' : ''), label);
      tb.type = 'button';
      tb.dataset.tab = id;
      tb.onclick = () => {
        this.activeTab = id;
        for (const k in this._tabBtns) this._tabBtns[k].classList.toggle('on', k === id);
        this._renderBody();
      };
      tabs.appendChild(tb);
      this._tabBtns[id] = tb;
    }

    const body = makeElem('div', 'tun521Body');
    body.id = 'tun521Body';

    panel.append(head, tabs, body);
    wrap.append(top, panel);
    document.body.appendChild(wrap);

    this._elWrap = wrap;
    this._elMoney = money;
    this._elCarName = carName;
    this._elStats = statsBox;
    this._elBody = body;
  }

  _renderPanel() {
    const v = this._resolvePlayerCar(false);
    const key = this.getCarKey(v);
    const money = (this.G.save && typeof this.G.save.money === 'number') ? this.G.save.money : 0;
    if (this._elMoney) this._elMoney.textContent = '$' + money.toLocaleString('pt-BR');
    if (this._elCarName) this._elCarName.textContent = (v && v.spec && v.spec.name) ? v.spec.name : 'Veículo Esportivo';

    // Barras de status em tempo real
    if (this._elStats) {
      this._elStats.textContent = '';
      const st = this.getStats(key);
      const rows = [
        ['Velocidade', st.velocidade],
        ['Aceleração', st.aceleracao],
        ['Aderência', st.aderencia],
        ['Frenagem', st.frenagem],
        ['Nitro', st.nitro],
      ];
      for (const [label, val] of rows) {
        const box = makeElem('div', 'tun521Stat');
        const top = makeElem('div', 'tun521StatTop');
        top.append(makeElem('span', null, label), makeElem('b', null, Math.round(val) + '%'));
        const bar = makeElem('div', 'tun521Bar');
        const fill = makeElem('div', 'tun521Fill');
        fill.style.width = Math.round(val) + '%';
        bar.appendChild(fill);
        box.append(top, bar);
        this._elStats.appendChild(box);
      }
    }

    this._renderBody();
  }

  _renderBody() {
    const body = this._elBody;
    if (!body) return;
    body.textContent = '';

    const v = this._resolvePlayerCar(false);
    const key = this.getCarKey(v);
    const data = this.getCarData(key);
    const money = (this.G.save && typeof this.G.save.money === 'number') ? this.G.save.money : 0;

    const addPerfCard = (item) => {
      const lvl = data.perf[item.id] | 0;
      const isMax = lvl >= MAX_LVL;
      const nextPrice = isMax ? 0 : item.prices[lvl + 1];
      const card = makeElem('div', 'tun521Card' + (isMax ? ' eq' : ''));
      const left = makeElem('div', 'tun521CardL');
      const titleTxt = item.icon + ' ' + item.name + ' · Nível ' + lvl + '/' + MAX_LVL;
      left.append(makeElem('b', null, titleTxt), makeElem('small', null, item.sub));
      const pips = makeElem('div', 'tun521Pips');
      for (let i = 1; i <= MAX_LVL; i++) {
        pips.appendChild(makeElem('span', 'tun521Pip' + (i <= lvl ? ' on' : '')));
      }
      left.appendChild(pips);

      const btn = makeElem('button', 'tun521Btn' + (isMax ? ' eq' : ' buy'), isMax ? 'MÁXIMO ✓' : ('Subir $' + nextPrice));
      btn.type = 'button';
      btn.dataset.perf = item.id;
      if (isMax || money < nextPrice) btn.disabled = true;
      btn.onclick = () => this.buyPerf(item.id);

      card.append(left, btn);
      body.appendChild(card);
    };

    const addVisList = (title, cat, list) => {
      body.appendChild(makeElem('div', 'tun521SecTitle', title));
      for (const it of list) {
        const eq = data.vis[cat] === it.id;
        const owned = data.owned.includes(cat + ':' + it.id);
        const card = makeElem('div', 'tun521Card' + (eq ? ' eq' : ''));
        const left = makeElem('div', 'tun521CardL');
        left.appendChild(makeElem('b', null, it.name));
        if (it.sub) left.appendChild(makeElem('small', null, it.sub));

        const btnLabel = eq ? 'Equipado ✓' : (owned ? 'Equipar' : ('Comprar $' + it.price));
        const btn = makeElem('button', 'tun521Btn' + (eq ? ' eq' : (owned ? '' : ' buy')), btnLabel);
        btn.type = 'button';
        btn.dataset.cat = cat;
        btn.dataset.id = it.id;
        if (eq || (!owned && money < it.price)) btn.disabled = true;
        btn.onclick = () => this.buyOrEquipVisual(cat, it.id);

        card.append(left, btn);
        body.appendChild(card);
      }
    };

    if (this.activeTab === 'perf') {
      body.appendChild(makeElem('div', 'tun521SecTitle', 'Upgrades de Desempenho (Nível 0 a 4)'));
      for (const item of PERF_ITEMS) addPerfCard(item);
    } else if (this.activeTab === 'aero') {
      addVisList('Aerofólios / Spoilers 3D', 'spoiler', SPOILERS);
      addVisList('Rodas / Aros 3D', 'wheel', WHEELS);
      addVisList('Body Kit 3D (Splitter, Saias, Difusor, Capô)', 'bodykit', BODYKITS);
      addVisList('Vidro Fumê', 'tint', TINTS);
    } else if (this.activeTab === 'paint') {
      body.appendChild(makeElem('div', 'tun521SecTitle', 'Cor da Carroceria'));
      const swGrid = makeElem('div', 'tun521Swatches');
      for (const c of PAINT_COLORS) {
        const sw = makeElem('button', 'tun521Sw' + (data.vis.color === c.id ? ' on' : ''));
        sw.type = 'button';
        sw.title = c.name;
        sw.style.background = c.css;
        sw.dataset.color = c.id;
        sw.onclick = () => this.buyOrEquipVisual('color', c.id);
        swGrid.appendChild(sw);
      }
      body.appendChild(swGrid);
      addVisList('Acabamento da Pintura', 'paint', PAINTS);
      addVisList('Adesivos & Vinis 3D', 'decal', DECALS);
    } else if (this.activeTab === 'nitro') {
      body.appendChild(makeElem('div', 'tun521SecTitle', 'Super Nitro (Nível 4 = Chama Forte + Estouros)'));
      addPerfCard(PERF_MAP.get('nitro'));
      addVisList('Escapamentos 3D (Surdina)', 'exhaust', EXHAUSTS);
      addVisList('Neon / Underbody Glow', 'neon', NEONS);
    }
  }

  _hookPhone() {
    const ui = this.G.ui;
    if (!ui || ui._tun521Hooked) return;
    ui._tun521Hooked = true;

    const origHome = ui.phoneHome.bind(ui);
    ui.phoneHome = () => {
      origHome();
      const apps = document.querySelector('#phBody .apps');
      if (!apps || apps.querySelector('[data-p="tun521"]')) return;
      const btn = document.createElement('button');
      btn.className = 'app';
      btn.dataset.p = 'tun521';
      const ic = document.createElement('i');
      ic.style.background = this.isNeon
        ? 'linear-gradient(135deg,#00c6ff,#8a3ffc)'
        : 'linear-gradient(135deg,#ff7a00,#ffb800)';
      ic.textContent = '🔧';
      btn.appendChild(ic);
      btn.appendChild(document.createTextNode('Garagem Tunagem'));
      btn.onclick = () => {
        if (ui.closePhone) ui.closePhone();
        this.openGarage();
      };
      apps.insertBefore(btn, apps.firstChild);
    };

    const origPage = ui.phonePage.bind(ui);
    ui.phonePage = (p) => {
      if (p === 'tun521') {
        if (ui.closePhone) ui.closePhone();
        this.openGarage();
        return;
      }
      origPage(p);
    };
  }

  openGarage() {
    const v = this._resolvePlayerCar(true);
    if (!v) {
      if (this.G.ui && this.G.ui.toast) this.G.ui.toast('Entre em um carro ou chame seu veículo para usar a Garagem!', 2400);
      return false;
    }
    this._targetCar = v;
    this.open = true;
    this.applyAllToVehicle(v);

    // Iluminação de estúdio + plataforma luminosa ao redor do carro
    if (!this._studioLight && this.G.scene) {
      this._studioLight = new THREE.PointLight(0xfff4e0, 2.4, 18, 1.4);
      this.G.scene.add(this._studioLight);
    }
    if (!this._turntable && this.G.scene) {
      const accent = this.isNeon ? 0x00f0ff : 0xffb800;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(2.6, 3.05, 48),
        new THREE.MeshBasicMaterial({ color: accent, side: THREE.DoubleSide, transparent: true, opacity: 0.65, toneMapped: false })
      );
      ring.rotation.x = -Math.PI / 2;
      this.G.scene.add(ring);
      this._turntable = ring;
    }
    if (this._studioLight) this._studioLight.visible = true;
    if (this._turntable) this._turntable.visible = true;

    if (this._elWrap) this._elWrap.classList.add('open');
    document.body.classList.add('tun521Open');
    this._renderPanel();
    return true;
  }

  closeGarage() {
    this.open = false;
    if (this._elWrap) this._elWrap.classList.remove('open');
    document.body.classList.remove('tun521Open');
    if (this._studioLight) this._studioLight.visible = false;
    if (this._turntable) this._turntable.visible = false;
  }

  // ==================== HOOKS DO LOOP t483 ====================
  act() {
    if (this.open) {
      this.closeGarage();
      return true;
    }
    if (this._nearPortal) {
      this.openGarage();
      return true;
    }
    return false;
  }

  cam(camera, dt) {
    if (!this.open || !this._targetCar) return false;
    const v = this._targetCar;
    this._camAngle += Math.min(0.05, dt || 0.016) * 0.42;
    const dist = (v.spec && v.spec.len ? v.spec.len : 4.5) * 1.42;
    const ang = (v.h || 0) + this._camAngle;
    const cx = v.x + Math.sin(ang) * dist;
    const cz = v.z + Math.cos(ang) * dist;
    const cy = v.y + 1.95;

    camera.position.set(cx, cy, cz);
    camera.lookAt(v.x, v.y + 0.78, v.z);

    if (this._studioLight) {
      this._studioLight.position.set(cx, cy + 2.4, cz);
    }
    if (this._turntable) {
      this._turntable.position.set(v.x, v.y + 0.07, v.z);
    }
    return true;
  }

  update(dt, t) {
    const now = performance.now();

    // Processar fila de estouros de escapamento (pops & bangs)
    if (this._backfireQueue.length) {
      for (let i = this._backfireQueue.length - 1; i >= 0; i--) {
        const item = this._backfireQueue[i];
        if (now >= item.at) {
          this._backfireQueue.splice(i, 1);
          this._backfireCount++;
          this._lastBackfireAt = now;
          if (item.v) {
            item.v._tun521PopUntil = now + 95;
          }
          this._playSportsCarPop(item.intensity);
        }
      }
    }

    // Garantir que o carro atual do jogador receba visual salvo ao entrar
    const pv = this.G.player && this.G.player.vehicle;
    if (pv && !pv.npc && pv.spec && !pv.spec.boat && pv.type !== 'moto') {
      const key = this.getCarKey(pv);
      if (pv._tun521AppliedKey !== key) {
        this.applyAllToVehicle(pv);
      }
    }

    // Animar portal 3D da oficina e detectar proximidade
    if (this._portal) {
      this._portal.badge.rotation.y = (t || 0) * 1.4;
      this._portal.badge.position.y = 4.75 + Math.sin((t || 0) * 2.5) * 0.18;
      const p = this.G.player;
      if (p) {
        const d = Math.hypot(p.x - this._portalPos.x, p.z - this._portalPos.z);
        this._nearPortal = d < 6.5;
        if (this._nearPortal && !this.open && this.G.ui && this.G.ui.prompt) {
          this.G.ui.prompt('🔧 ' + this.brandName + ' — aperte E');
        }
      }
    }
  }

  // Estado para diagnóstico e testes automatizados
  getDebugState() {
    const v = this._resolvePlayerCar(false);
    const key = this.getCarKey(v);
    const data = this.getCarData(key);
    const parts = [];
    if (v && v._tun521Group) {
      v._tun521Group.traverse(o => { if (o.name) parts.push(o.name); });
    }
    if (v && v._tun521Under) {
      v._tun521Under.traverse(o => { if (o.name) parts.push(o.name); });
    }
    return {
      open: this.open,
      storeKey: this.storeKey,
      brandName: this.brandName,
      carKey: key,
      perf: Object.assign({}, data.perf),
      vis: Object.assign({}, data.vis),
      stats: this.getStats(key),
      money: this.G.save ? this.G.save.money : 0,
      parts,
      wheelOverlays: v && v._tun521WheelOverlays ? v._tun521WheelOverlays.length : 0,
      flameCount: v && v._tun521Flames ? v._tun521Flames.length : 0,
      superFlameActive: this._superFlameActive,
      flameMaxScale: this._flameMaxScale,
      backfireCount: this._backfireCount,
      audioPopsPlayed: this._audioPopsPlayed,
      lastBackfireAt: this._lastBackfireAt,
      tamperRejected: this.tamperRejected,
      portalBuilt: !!this._portal,
    };
  }
}
