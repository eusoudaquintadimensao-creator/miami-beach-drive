// t589 (ACDM-81): Mansão da Ilha Estrela (Star Island) + Garagem de 50 Veículos.
// Ilha privativa ao sul da cidade (mar aberto, longe da Ponte da Ilha Off-Road), ponte privativa ligada à costa sul,
// mansão moderna branca com vidro, piscina infinita, jardim com palmeiras, varanda e térreo acessível,
// garagem coberta com baias sinalizadas, doca privativa (3 lanchas + 4 jet skis) e heliponto/pista (2 helicópteros + 1 avião leve).
// Painel da Garagem: filtros por categoria, busca, atributos, cor/acabamento (salvo com lista branca) e Dirigir / Chamar agora.
// Carregado SOMENTE depois de Jogar via src/t483.js (0 KB inicial). 100% DOM API (textContent), sem innerHTML/eval/rede. Nomes 100% originais.
import * as THREE from 'three';
import { Vehicle } from './vehicles.js';
import { Heli } from './heli.js';
import { Plane } from './plane.js';
import { HOOKS, WATER_Y, groundY, addBox, surfaceY } from './world.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ---------------------------------------------------------------- posição (mundo)
export const ISLE = { x0: -300, x1: 20, z0: 958, z1: 1132, y: 1.2, r: 14 };
export const BRIDGE = { x: -292, hw: 5.5, z0: 862, z1: 962, y: 1.2 };
export const SPOT = { x: -292, z: 975, h: 0 }; // chegada da ponte na ilha (teleporte)
const MANS = { x0: -286, x1: -198, z0: 1000, z1: 1068, h: 7.2 };
const GAR = { x0: -180, x1: 8, z0: 992, z1: 1092, h: 7.6 };
const POOL = { x0: -282, x1: -202, z0: 1076, z1: 1108 };
const DOCK = { x0: -82, x1: 4, z0: 1130, z1: 1146 };
const HELI = [{ x: -272, z: 976 }, { x: -246, z: 976 }];
const PLANE = { x: -54, z: 976 };

export const PAINTS = [0xf5f5f7, 0x1c1c1e, 0xc0c4c8, 0xff2d55, 0xff8a00, 0xffd60a, 0x30d158, 0x00c7be, 0x0a84ff, 0x7d4dff, 0xff4fb8, 0x8b1e3f, 0x1d5f8a, 0xd4c5a0];
export const PAINT_NAMES = ['Branco Pérola', 'Preto Grafite', 'Prata', 'Vermelho Coral', 'Laranja Sol', 'Amarelo Sol', 'Verde Palma', 'Turquesa', 'Azul Mar', 'Violeta', 'Rosa Orla', 'Vinho', 'Azul Profundo', 'Areia'];

// ---------------------------------------------------------------- catálogo (nomes 100% originais)
// [nome, categoria, tipo base, velocidade, aceleração, drift, estilo]
const LAND_SOLARA = [
  ['Vento GT', 'esportivos', 'sport', 86, 78, 62, 'Cupê esportivo leve'],
  ['Brisa RS', 'esportivos', 'sport', 84, 80, 66, 'Esportivo de estrada'],
  ['Alvorada Turbo', 'esportivos', 'sport', 88, 84, 60, 'Turbo de resposta rápida'],
  ['Miragem R', 'esportivos', 'rc_gt', 90, 82, 70, 'GT de pista'],
  ['Águia Sport', 'esportivos', 'sport', 85, 79, 64, 'Esportivo elegante'],
  ['Costa Sprint', 'esportivos', 'sport', 82, 77, 68, 'Sprint costeiro'],
  ['Maré Cupê', 'esportivos', 'sport', 83, 76, 65, 'Cupê compacto'],
  ['Horizonte GT', 'esportivos', 'rc_gt', 91, 83, 69, 'Gran turismo'],
  ['Relâmpago Z', 'tunados', 'rc_jdm', 87, 85, 92, 'Tunado para drift'],
  ['Pulso Turbo', 'tunados', 'rc_jdm', 85, 86, 90, 'Tunado urbano'],
  ['Faísca Street', 'tunados', 'rc_jdm', 83, 84, 94, 'Street de drift'],
  ['Ritmo RS', 'tunados', 'sport', 84, 83, 86, 'Tunado com kit largo'],
  ['Cometa Drift', 'tunados', 'rc_jdm', 86, 85, 95, 'Especialista em drift'],
  ['Raio Urbano', 'tunados', 'sedan', 80, 80, 84, 'Sedã tunado'],
  ['Furacão GT', 'tunados', 'rc_gt', 89, 86, 82, 'GT tunado'],
  ['Tempestade X', 'tunados', 'rc_muscle', 90, 90, 80, 'Muscle tunado'],
  ['Costa Clássico', 'classicos', 'classic', 62, 55, 58, 'Clássico de coleção'],
  ['Pôr do Sol Cabrio', 'classicos', 'classic', 66, 58, 55, 'Conversível clássico'],
  ['Brisa Retrô', 'classicos', 'classic', 60, 54, 57, 'Retrô charmoso'],
  ['Aurora Antiga', 'classicos', 'classic', 64, 56, 54, 'Clássico restaurado'],
  ['Maré Vintage', 'classicos', 'classic', 63, 55, 56, 'Vintage de praia'],
  ['Lua Clássica', 'classicos', 'classic', 61, 53, 55, 'Clássico noturno'],
  ['Jardim Roadster', 'classicos', 'classic', 67, 60, 60, 'Roadster clássico'],
  ['Farol 68', 'classicos', 'classic', 65, 57, 56, 'Clássico dos anos 60'],
  ['Solara Apex', 'super', 'rc_hyper', 98, 95, 72, 'Super carro topo de linha'],
  ['Trovão Coupe', 'super', 'rc_muscle', 94, 96, 74, 'Cupê V8 potente'],
  ['Infinito S', 'super', 'rc_hyper', 97, 94, 71, 'Super veloz'],
  ['Galáxia XR', 'super', 'rc_hyper', 96, 93, 73, 'Super de linhas baixas'],
  ['Cometa Prime', 'super', 'rc_hyper', 95, 92, 75, 'Super equilibrado'],
  ['Estrela Super', 'super', 'rc_hyper', 97, 95, 70, 'Super de luxo'],
  ['Zênite X', 'super', 'rc_gt', 93, 91, 76, 'Super GT'],
  ['Maré V8', 'super', 'rc_muscle', 92, 94, 72, 'V8 de arrancada'],
  ['Duna 4x4', 'suv', 'jipe', 70, 66, 50, 'Jipe 4x4 de dunas'],
  ['Serra Trail', 'suv', 'trilha', 72, 67, 48, 'Picape de trilha'],
  ['Mangue XL', 'suv', 'suv', 71, 65, 46, 'SUV grande'],
  ['Trilha Norte', 'suv', 'trilha', 73, 68, 47, 'Picape off-road'],
  ['Pico 4x4', 'suv', 'jipe', 69, 66, 52, 'Jipe de montanha'],
  ['Campo SUV', 'suv', 'suv', 72, 66, 45, 'SUV familiar'],
  ['Rocha Off', 'suv', 'pickup', 74, 69, 49, 'Caminhonete off-road'],
  ['Vale Aventura', 'suv', 'suv', 71, 65, 46, 'SUV aventureiro'],
];
const LAND_NEON = LAND_SOLARA.filter(c => !['Lua Clássica', 'Campo SUV'].includes(c[0])).map(c => [c[0] + ' 2088', c[1], c[2], Math.min(99, c[3] + 3), Math.min(99, c[4] + 3), c[5], c[6] + ' · acabamento 2088']);
const FLYERS = [
  ['Prisma Celeste 2088', 'voadores', 'fly', 95, 90, 40, 'Carro voador futurista'],
  ['Órbita Serena 2088', 'voadores', 'fly', 96, 91, 40, 'Carro voador futurista'],
];
const AIRSEA = [
  ['Horizonte Heli', 'helicopteros', 'heli', 78, 70, 30, 'Helicóptero executivo'],
  ['Brisa Heli', 'helicopteros', 'heli', 76, 72, 30, 'Helicóptero leve'],
  ['Asa Branca Light', 'aviao', 'plane', 88, 74, 25, 'Avião leve anfíbio'],
  ['Lancha Aurora', 'lanchas', 'boat', 80, 72, 55, 'Lancha de alta velocidade'],
  ['Lancha Maré Alta', 'lanchas', 'boat', 82, 74, 52, 'Lancha esportiva'],
  ['Lancha Sol Nascente', 'lanchas', 'boat', 79, 71, 56, 'Lancha de passeio veloz'],
  ['Onda Jet', 'jetskis', 'jetski', 74, 86, 80, 'Jet ski ágil'],
  ['Espuma Jet', 'jetskis', 'jetski', 72, 85, 82, 'Jet ski leve'],
  ['Coral Jet', 'jetskis', 'jetski', 73, 84, 81, 'Jet ski esportivo'],
  ['Marola Jet', 'jetskis', 'jetski', 75, 87, 79, 'Jet ski de corrida'],
];
export const CATS = [
  { id: 'todos', nome: 'Todos' }, { id: 'esportivos', nome: 'Esportivos' }, { id: 'tunados', nome: 'Tunados' }, { id: 'classicos', nome: 'Clássicos' },
  { id: 'super', nome: 'Super' }, { id: 'suv', nome: 'SUV / Off-Road' }, { id: 'voadores', nome: 'Voadores 2088' }, { id: 'helicopteros', nome: 'Helicópteros' },
  { id: 'aviao', nome: 'Avião' }, { id: 'lanchas', nome: 'Lanchas' }, { id: 'jetskis', nome: 'Jet skis' },
];
const CAT_NAME = {}; for (const c of CATS) CAT_NAME[c.id] = c.nome;
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// t592 (ACDM-84): preço de compra por categoria + posição dentro da categoria (progressivo). Revenda = 60%.
const PRICE_BASE = { classicos: 6000, jetskis: 9000, suv: 12000, esportivos: 18000, tunados: 26000, lanchas: 32000, helicopteros: 65000, aviao: 95000, super: 90000, voadores: 150000 };
const PRICE_STEP = { classicos: 900, jetskis: 1200, suv: 1500, esportivos: 2000, tunados: 2400, lanchas: 3500, helicopteros: 8000, aviao: 0, super: 9000, voadores: 25000 };
export const MAX_GARAGEM = 50;
export const REVENDA = 0.6;
export const INICIAIS = 3;
const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const fnv = (str) => { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, '0'); };
const fmt$ = (n) => '$' + Math.floor(n).toLocaleString('pt-BR');
const DEF_COLOR = { esportivos: 0, tunados: 9, classicos: 5, super: 1, suv: 6, voadores: 8, helicopteros: 0, aviao: 0, lanchas: 0, jetskis: 7 };

function buildCatalog(neon) {
  const land = neon ? LAND_NEON : LAND_SOLARA;
  const list = neon ? land.concat(FLYERS) : land.slice();
  const all = list.concat(AIRSEA);
  const seen = {};
  return all.map((c, i) => { const k = seen[c[1]] || 0; seen[c[1]] = k + 1; const preco = Math.round(((PRICE_BASE[c[1]] || 10000) + k * (PRICE_STEP[c[1]] || 1000)) / 100) * 100; return { i, id: slug(c[0]), nome: c[0], cat: c[1], tipo: c[2], vel: c[3], acc: c[4], drift: c[5], estilo: c[6], cor: DEF_COLOR[c[1]] || 0, preco }; });
}

// ---------------------------------------------------------------- geometria utilitária
const tint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), col = new THREE.Color(c); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const merge = (list) => { const L = list.map(g => { let x = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'color'].includes(k)) x.deleteAttribute(k); if (!x.attributes.color) tint(x, 0xffffff); if (!x.attributes.normal) x.computeVertexNormals(); return x; }); const m = mergeGeometries(L); for (const g of list) g.dispose(); return m; };
const B = (w, h, d, x, y, z, c, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); return tint(g, c); };
const mergeKeepUV = (list) => { const L = list.map(g => { const x = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'uv'].includes(k)) x.deleteAttribute(k); return x; }); const m = mergeGeometries(L); for (const g of list) g.dispose(); return m; };
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// carro de vitrine (leve): carroceria + cabine; o nariz aponta para +z
function displayCarGeo(kind) {
  const P = [];
  const L = kind === 'suv' ? 5.0 : kind === 'classicos' ? 4.3 : 4.6, W = kind === 'suv' ? 2.05 : 1.95;
  const bh = kind === 'suv' ? 1.0 : 0.62, by = kind === 'suv' ? 0.95 : 0.62;
  P.push(B(W, bh, L, 0, by, 0, 0xffffff));
  if (kind === 'suv') P.push(B(W - 0.2, 0.75, L * 0.62, 0, by + bh / 2 + 0.36, -0.3, 0x1b2733));
  else if (kind === 'classicos') { P.push(B(W - 0.25, 0.55, L * 0.42, 0, by + bh / 2 + 0.27, -0.25, 0x22303c)); }
  else { P.push(B(W - 0.3, 0.5, L * 0.45, 0, by + bh / 2 + 0.24, -0.2, 0x1b2733)); }
  if (kind === 'tunados' || kind === 'super') { P.push(B(W + 0.1, 0.08, 0.45, 0, by + bh / 2 + 0.55, -L / 2 + 0.3, 0x222222)); P.push(B(0.08, 0.4, 0.1, -W / 2 + 0.2, by + bh / 2 + 0.3, -L / 2 + 0.3, 0x222222)); P.push(B(0.08, 0.4, 0.1, W / 2 - 0.2, by + bh / 2 + 0.3, -L / 2 + 0.3, 0x222222)); }
  if (kind === 'super') P.push(B(W - 0.1, 0.12, 0.7, 0, by - bh / 2 + 0.05, L / 2 - 0.2, 0x222222));
  P.push(B(W - 0.3, 0.12, 0.05, 0, by + 0.05, L / 2 + 0.01, 0xfff6c8));
  P.push(B(W - 0.3, 0.1, 0.05, 0, by + 0.05, -L / 2 - 0.01, 0xff3030));
  const wr = kind === 'suv' ? 0.46 : 0.35;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const g = new THREE.CylinderGeometry(wr, wr, 0.28, 12); g.rotateZ(Math.PI / 2); g.translate(sx * (W / 2 - 0.02), wr, sz * L * 0.31); P.push(tint(g, 0x151515)); }
  return merge(P);
}
function displayBoatGeo(jet) {
  const P = [];
  if (jet) { P.push(B(1.2, 0.45, 3.0, 0, 0.1, 0, 0xffffff)); P.push(B(0.5, 0.5, 0.7, 0, 0.5, -0.2, 0x222a33)); }
  else { P.push(B(2.3, 0.9, 6.4, 0, 0.2, 0, 0xffffff)); const bow = new THREE.CylinderGeometry(0.05, 1.15, 1.8, 3); bow.rotateX(Math.PI / 2); bow.rotateY(Math.PI); bow.translate(0, 0.2, 4.0); P.push(tint(bow, 0xffffff)); P.push(B(1.7, 0.7, 1.8, 0, 0.95, -0.3, 0x203040)); }
  return merge(P);
}
function displayHeliGeo() {
  const P = [];
  const f = new THREE.SphereGeometry(1.3, 12, 8); f.scale(1, 0.9, 1.8); f.translate(0, 1.6, 0.6); P.push(tint(f, 0xffffff));
  P.push(B(0.35, 0.35, 4.2, 0, 1.9, -2.6, 0xffffff)); P.push(B(0.08, 1.0, 0.8, 0, 2.4, -4.5, 0xffffff));
  P.push(B(7.6, 0.06, 0.28, 0, 3.0, 0.4, 0x222222)); P.push(B(0.28, 0.06, 7.6, 0, 3.0, 0.4, 0x222222));
  for (const sx of [-1, 1]) P.push(B(0.1, 0.1, 3.6, sx * 1.0, 0.25, 0.4, 0x333333));
  for (const sx of [-1, 1]) P.push(B(0.08, 1.0, 0.08, sx * 1.0, 0.75, 0.4, 0x333333));
  return merge(P);
}
function displayPlaneGeo() {
  const P = [];
  const f = new THREE.CylinderGeometry(0.7, 0.5, 7.6, 10); f.rotateX(Math.PI / 2); f.translate(0, 1.7, 0); P.push(tint(f, 0xffffff));
  P.push(B(11.4, 0.16, 1.6, 0, 2.5, 0.4, 0xffffff)); P.push(B(3.6, 0.12, 1.0, 0, 2.0, -3.4, 0xffffff)); P.push(B(0.12, 1.4, 1.0, 0, 2.6, -3.4, 0xffffff));
  for (const sx of [-1, 1]) { P.push(B(0.6, 0.5, 4.2, sx * 1.5, 0.3, 0.2, 0xdde6ee)); P.push(B(0.08, 1.0, 0.08, sx * 1.5, 1.0, 0.2, 0x555555)); }
  P.push(B(0.08, 2.2, 0.25, 0, 1.7, 3.9, 0x222222));
  return merge(P);
}
function displayFlyGeo() {
  const P = [];
  P.push(B(2.2, 0.5, 4.8, 0, 0.8, 0, 0xffffff)); P.push(B(1.5, 0.45, 2.0, 0, 1.25, -0.2, 0x102030));
  for (const sx of [-1, 1]) { const w = B(2.2, 0.1, 1.2, sx * 2.0, 0.9, -0.6, 0xffffff, sx * 0.25); P.push(w); P.push(B(0.5, 0.5, 0.9, sx * 1.0, 0.45, -1.8, 0x223344)); }
  P.push(B(2.0, 0.06, 0.1, 0, 0.62, 0, 0x66f0ff));
  return merge(P);
}
function palmGeo() {
  const P = [];
  const t = new THREE.CylinderGeometry(0.16, 0.26, 5.2, 6); t.translate(0, 2.6, 0); P.push(tint(t, 0x8b6440));
  for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; const l = new THREE.BoxGeometry(0.5, 0.06, 2.8); l.translate(0, 0, 1.3); l.rotateX(0.35); l.rotateY(a); l.translate(0, 5.2, 0); P.push(tint(l, k % 2 ? 0x2f8f46 : 0x3aa354)); }
  return merge(P);
}

export class Garagem589 {
  constructor(G) {
    this.G = G;
    this.isNeon = !!(G.isNeon || (typeof document !== 'undefined' && /neon/i.test(document.title || '')));
    this.accent = this.isNeon ? '#29f0ff' : '#d4af5a';
    this.catalog = buildCatalog(this.isNeon);
    this.byId = new Map(this.catalog.map(c => [c.id, c]));
    this.root = new THREE.Group(); this.root.name = 'garagem589'; G.scene.add(this.root);
    this.live = new Map(); this.disp = []; this.slots = [];
    this.open = false; this.filter = 'todos'; this.query = ''; this.sel = 0;
    this.maximo = MAX_GARAGEM; this.tab = 'minha'; this.msg = ''; this.msgKind = ''; this._sellAsk = null; this._moneySeen = null;
    this.storeKey = this.isNeon ? 'nd-garagem592-v1' : 'mbd-garagem592-v1';
    this.ownStats = { compras: 0, vendas: 0, gasto: 0, recebido: 0, rejeitados: 0 };
    this._loadOwn();
    this.stats = { opens: 0, drives: 0, calls: 0, colors: 0, teleports: 0, enters: 0, phoneOpens: 0 };
    this._near = null; this._hintT = 0; this._built = false;
    this._loadSave();
    this._hookGround();
    this._build();
    this._css(); this._buildUI(); this._hookPhone();
    this._hookMap();
    G.garagem589 = this;
  }

  // ---------------------------------------------------------------- salvo (lista branca)
  _loadSave() {
    const sv = this.G.save; let d = sv && sv.garagem589; if (!d || typeof d !== 'object' || Array.isArray(d)) d = {};
    const cols = d.cores && typeof d.cores === 'object' && !Array.isArray(d.cores) ? d.cores : {};
    for (const c of this.catalog) { const v = Object.prototype.hasOwnProperty.call(cols, c.id) ? cols[c.id] : null; if (Number.isInteger(v) && v >= 0 && v < PAINTS.length) c.cor = v; }
    this.visits = Number.isInteger(d.visitas) && d.visitas >= 0 && d.visitas < 1e6 ? d.visitas : 0;
  }
  _persist() {
    const G = this.G; if (!G.save) return; const cores = {};
    for (const c of this.catalog) if (Number.isInteger(c.cor) && c.cor >= 0 && c.cor < PAINTS.length) cores[c.id] = c.cor;
    const prev = G.save.garagem589 && typeof G.save.garagem589 === 'object' && !Array.isArray(G.save.garagem589) ? G.save.garagem589 : {};
    G.save.garagem589 = Object.assign({}, prev, { cores, visitas: this.visits });
    try { G.persist && G.persist(); } catch (e) { }
  }

  // ---------------------------------------------------------------- terreno: ilha + ponte
  _hookGround() {
    const I = ISLE, Br = BRIDGE;
    const inIsle = (x, z) => {
      if (x < I.x0 - I.r || x > I.x1 + I.r || z < I.z0 - I.r || z > I.z1 + I.r) return false;
      const cx = clamp(x, I.x0, I.x1), cz = clamp(z, I.z0, I.z1); return Math.hypot(x - cx, z - cz) <= I.r;
    };
    this.inIsle = inIsle;
    this.onBridge = (x, z) => Math.abs(x - Br.x) <= Br.hw && z >= Br.z0 && z <= Br.z1;
    const coastY = Math.max(0, groundY(Br.x, Br.z0 - 2));
    this.coastY = coastY;
    HOOKS.grounds.push((x, z) => {
      if (this.onBridge(x, z)) { const t = clamp((z - Br.z0) / 26, 0, 1); return coastY + (Br.y - coastY) * t * t * (3 - 2 * t); }
      if (inIsle(x, z)) {
        const cx = clamp(x, I.x0, I.x1), cz = clamp(z, I.z0, I.z1), d = Math.hypot(x - cx, z - cz);
        if (d <= 0.01) return I.y;
        return I.y - (I.y + 1.6) * Math.pow(d / I.r, 1.6); // praia descendo até o mar
      }
      return null;
    });
  }

  // ---------------------------------------------------------------- construção
  _build() {
    const neon = this.isNeon, I = ISLE;
    const matV = new THREE.MeshBasicMaterial({ vertexColors: true }); // sem depender de luz: interior da garagem e da mansão sempre claros
    this.matV = matV;
    const add = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat || matV); m.name = name || ''; this.root.add(m); return m; };
    const y = I.y;
    // ilha: areia + gramado
    const isl = [];
    const shape = (inset, yy, c, h) => { const w = I.x1 - I.x0 + 2 * (I.r - inset), d = I.z1 - I.z0 + 2 * (I.r - inset); const g = new THREE.CylinderGeometry(1, 1.04, h, 40); g.scale(w / 2, 1, d / 2); g.translate((I.x0 + I.x1) / 2, yy - h / 2, (I.z0 + I.z1) / 2); return tint(g, c); };
    isl.push(shape(0, y - 0.02, 0xead9a8, 2.4));
    isl.push(shape(7, y + 0.02, 0x6fae4e, 2.4));
    add(merge(isl), matV, 'g589_ilha');
    // ponte privativa
    const Br = BRIDGE, bp = [];
    const n = 24; for (let k = 0; k < n; k++) { const za = Br.z0 + (Br.z1 - Br.z0) * k / n, zb = Br.z0 + (Br.z1 - Br.z0) * (k + 1) / n; const ya = groundY(Br.x, za), yb = groundY(Br.x, zb); const len = Math.hypot(zb - za, yb - ya); const g = new THREE.BoxGeometry(Br.hw * 2, 0.5, len + 0.2); g.rotateX(-Math.atan2(yb - ya, zb - za)); g.translate(Br.x, (ya + yb) / 2 - 0.25, (za + zb) / 2); bp.push(tint(g, neon ? 0x2a2f3d : 0x55585f)); }
    for (const sx of [-1, 1]) { bp.push(B(0.3, 0.9, Br.z1 - Br.z0, Br.x + sx * (Br.hw - 0.15), Br.y + 0.45, (Br.z0 + Br.z1) / 2, neon ? 0x29f0ff : 0xf2f2f2)); }
    for (let z = Br.z0 + 8; z < Br.z1; z += 14) for (const sx of [-1, 1]) bp.push(B(0.8, 8, 0.8, Br.x + sx * (Br.hw - 0.6), Br.y - 4.2, z, 0xd8d4cc));
    add(merge(bp), matV, 'g589_ponte');
    // via interna da ponte até a praça
    const roads = [];
    roads.push(B(9, 0.06, 40, -292, y + 0.03, 978, neon ? 0x2a2f3d : 0x4a4d55));
    roads.push(B(210, 0.06, 7, -190, y + 0.03, 990 - 3.5 + 3.5, neon ? 0x2a2f3d : 0x4a4d55));
    add(merge(roads), matV, 'g589_vias');

    // ---------------- mansão
    const M = MANS, wh = [];
    const wall = neon ? 0xe8ecf5 : 0xf7f5f0, glass = 0x7fb6d6;
    const fy = y + 0.1;
    wh.push(B(M.x1 - M.x0 + 4, 0.3, M.z1 - M.z0 + 6, (M.x0 + M.x1) / 2, y + 0.05, (M.z0 + M.z1) / 2 + 1, 0xe9e4da)); // piso/varanda
    const t = 0.4, H1 = 3.6;
    // térreo: paredes com porta larga ao norte (z0) e porta ao sul (z1) para a piscina
    const doorW = 4.2, mx = (M.x0 + M.x1) / 2;
    for (const zz of [M.z0, M.z1]) { const seg = (M.x1 - M.x0 - doorW) / 2; wh.push(B(seg, H1, t, M.x0 + seg / 2, fy + H1 / 2, zz, wall)); wh.push(B(seg, H1, t, M.x1 - seg / 2, fy + H1 / 2, zz, wall)); wh.push(B(doorW, H1 - 2.8, t, mx, fy + 2.8 + (H1 - 2.8) / 2, zz, glass)); }
    wh.push(B(t, H1, M.z1 - M.z0, M.x0, fy + H1 / 2, (M.z0 + M.z1) / 2, wall));
    wh.push(B(t, H1, M.z1 - M.z0, M.x1, fy + H1 / 2, (M.z0 + M.z1) / 2, wall));
    // janelas de vidro na fachada norte e no fundo sul (térreo), com molduras claras
    for (const [zz, sg] of [[M.z0, -1], [M.z1, 1]]) for (const dx of [-36, -27, -18, 18, 27, 36]) {
      wh.push(B(6.6, 2.3, 0.12, mx + dx, fy + 2.0, zz + sg * 0.26, 0xffffff));
      wh.push(B(6.0, 1.9, 0.14, mx + dx, fy + 2.0, zz + sg * 0.28, glass));
      wh.push(B(0.12, 1.9, 0.16, mx + dx, fy + 2.0, zz + sg * 0.3, 0xffffff));
    }
    // porta de entrada (folha escura) e marquise sobre a entrada norte
    wh.push(B(doorW - 0.4, 2.7, 0.1, mx, fy + 1.35, M.z0 + 0.3, 0x3b2a1e));
    wh.push(B(doorW + 3, 0.25, 2.6, mx, fy + 3.05, M.z0 - 1.3, 0xffffff));
    for (const sx of [-1, 1]) wh.push(B(0.22, 3.0, 0.22, mx + sx * (doorW / 2 + 1.1), fy + 1.5, M.z0 - 2.3, 0xffffff));
    // janelas de vidro nas laterais
    wh.push(B(0.08, 1.8, 30, M.x0 - 0.2, fy + 2.0, (M.z0 + M.z1) / 2, glass)); wh.push(B(0.08, 1.8, 30, M.x1 + 0.2, fy + 2.0, (M.z0 + M.z1) / 2, glass));
    // laje entre andares e andar superior com vidro
    wh.push(B(M.x1 - M.x0 + 3, 0.35, M.z1 - M.z0 + 3, mx, fy + H1 + 0.17, (M.z0 + M.z1) / 2, 0xffffff));
    const H2 = 3.0, y2 = fy + H1 + 0.35;
    wh.push(B(M.x1 - M.x0 - 8, H2, M.z1 - M.z0 - 6, mx - 2, y2 + H2 / 2, (M.z0 + M.z1) / 2, glass));
    wh.push(B(M.x1 - M.x0 - 7.6, 0.3, M.z1 - M.z0 - 5.6, mx - 2, y2 + H2 + 0.15, (M.z0 + M.z1) / 2, 0xffffff));
    wh.push(B(M.x1 - M.x0 + 3.4, 0.25, M.z1 - M.z0 + 3.4, mx, y2 + H2 + 0.42, (M.z0 + M.z1) / 2, neon ? 0x29f0ff : 0xfafafa));
    // colunas da varanda
    for (let x = M.x0 - 1; x <= M.x1 + 1; x += 11) wh.push(B(0.35, H1, 0.35, x, fy + H1 / 2, M.z1 + 2.6, 0xffffff));
    // móveis do térreo
    const cz = (M.z0 + M.z1) / 2;
    wh.push(B(6, 0.8, 2.2, mx - 14, fy + 0.4, cz + 8, 0xd9c7b0)); wh.push(B(6, 0.9, 0.6, mx - 14, fy + 0.45, cz + 9.4, 0xc2ad93));
    wh.push(B(4, 0.1, 2.4, mx - 14, fy + 0.35, cz + 4.5, 0x8a6a4a));
    wh.push(B(7, 1.0, 1.2, mx + 16, fy + 0.5, cz - 8, 0xf0f0f0)); wh.push(B(3.2, 1.8, 0.15, mx + 16, fy + 2.2, M.z0 + 0.5, 0x111418));
    wh.push(B(5, 0.8, 1.6, mx + 2, fy + 0.4, cz + 2, 0xb08d57));
    add(merge(wh), matV, 'g589_mansao');
    // vidro translúcido por cima das janelas (material próprio)
    // piscina infinita voltada para o mar (sul)
    const P = POOL, pg = [];
    pg.push(B(P.x1 - P.x0 + 2, 0.25, P.z1 - P.z0 + 2, (P.x0 + P.x1) / 2, y + 0.02, (P.z0 + P.z1) / 2, 0xf4f1ea));
    add(merge(pg), matV, 'g589_deck_piscina');
    const water = new THREE.Mesh(new THREE.BoxGeometry(P.x1 - P.x0, 0.2, P.z1 - P.z0), new THREE.MeshLambertMaterial({ color: neon ? 0x29c8ff : 0x27c4d8, transparent: true, opacity: 0.82, emissive: neon ? 0x0a4a66 : 0x063a44 }));
    water.position.set((P.x0 + P.x1) / 2, y + 0.08, (P.z0 + P.z1) / 2); water.name = 'g589_piscina'; this.root.add(water);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(P.x1 - P.x0 + 0.4, 0.5, 0.3), new THREE.MeshLambertMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.55 }));
    edge.position.set((P.x0 + P.x1) / 2, y - 0.1, P.z1 + 0.1); this.root.add(edge);
    // espreguiçadeiras
    const lg = []; for (let k = 0; k < 4; k++) lg.push(B(0.8, 0.35, 2.0, P.x1 + 3 + (k % 2) * 1.6, y + 0.25, P.z0 + 6 + Math.floor(k / 2) * 12, 0xffffff));
    add(merge(lg), matV, 'g589_espreguicadeiras');

    // ---------------- garagem coberta
    const Gr = GAR, gg = [];
    const gw = Gr.x1 - Gr.x0, gd = Gr.z1 - Gr.z0, gx = (Gr.x0 + Gr.x1) / 2, gz = (Gr.z0 + Gr.z1) / 2;
    gg.push(B(gw, 0.12, gd, gx, y + 0.06, gz, neon ? 0x232838 : 0x6d7078));
    const gwall = neon ? 0x1a2030 : 0xeceae4;
    gg.push(B(gw, Gr.h, 0.5, gx, y + Gr.h / 2, Gr.z1, gwall)); // fundo sul
    gg.push(B(0.5, Gr.h, gd, Gr.x0, y + Gr.h / 2, gz, gwall));
    gg.push(B(0.5, Gr.h, gd, Gr.x1, y + Gr.h / 2, gz, gwall));
    // frente norte aberta com pilares
    for (let x = Gr.x0; x <= Gr.x1 + 0.1; x += (gw / 5)) gg.push(B(0.7, Gr.h, 0.7, x, y + Gr.h / 2, Gr.z0, 0xffffff));
    gg.push(B(gw + 1, 1.2, 0.6, gx, y + Gr.h - 0.6, Gr.z0, neon ? 0x141a2a : 0xf7f7f7));
    // teto
    gg.push(B(gw + 3, 0.45, gd + 3, gx, y + Gr.h + 0.2, gz, neon ? 0x20263a : 0xf2f2f2));
    // faixas de luz no teto (emissivas separadas)
    add(merge(gg), matV, 'g589_garagem');
    const lights = [];
    for (let k = 0; k < 4; k++) lights.push(B(gw - 12, 0.08, 0.5, gx, y + Gr.h - 0.05, Gr.z0 + 14 + k * 24, 0xffffff));
    const lm = new THREE.Mesh(merge(lights), new THREE.MeshBasicMaterial({ color: neon ? 0x9ff6ff : 0xfff4d6 })); lm.name = 'g589_luzes'; this.root.add(lm);
    if (neon) { const strip = new THREE.Mesh(new THREE.BoxGeometry(gw + 1.2, 0.18, 0.2), new THREE.MeshBasicMaterial({ color: 0xff3bd0 })); strip.position.set(gx, y + Gr.h - 1.3, Gr.z0 - 0.35); this.root.add(strip); }

    // ---------------- doca privativa
    const D = DOCK, dg = [];
    dg.push(B(D.x1 - D.x0, 0.35, D.z1 - D.z0, (D.x0 + D.x1) / 2, 0.55, (D.z0 + D.z1) / 2, 0xa87a4c));
    for (let x = D.x0 + 2; x < D.x1; x += 6) dg.push(B(0.05, 0.02, D.z1 - D.z0, x, 0.735, (D.z0 + D.z1) / 2, 0x7a5530));
    for (const x of [D.x0 + 1, D.x1 - 1]) for (const z of [D.z0 + 1, D.z1 - 1]) dg.push(B(0.4, 2.2, 0.4, x, -0.3, z, 0x6f4726));
    // píeres dos jet skis
    for (let k = 0; k < 4; k++) dg.push(B(0.8, 0.25, 7, -210 + k * 9, 0.45, 1136, 0xa87a4c));
    add(merge(dg), matV, 'g589_doca');

    // ---------------- heliponto e pista
    const hg = [];
    for (const h of HELI) { const c = new THREE.CylinderGeometry(9, 9, 0.12, 28); c.translate(h.x, y + 0.08, h.z); hg.push(tint(c, 0x3b3f47)); }
    hg.push(B(118, 0.1, 14, -54, y + 0.06, 976, 0x44484f)); // pista / faixa de decolagem
    for (let x = -108; x < 0; x += 12) hg.push(B(6, 0.02, 0.5, x, y + 0.12, 976, 0xf4f4f4));
    add(merge(hg), matV, 'g589_heliponto');
    const htex = canvasTex(128, 128, (g, w) => { g.fillStyle = '#3b3f47'; g.fillRect(0, 0, w, w); g.strokeStyle = '#ffd23f'; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 50, 0, 7); g.stroke(); g.fillStyle = '#ffffff'; g.font = 'bold 70px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', 64, 68); });
    for (const h of HELI) { const m = new THREE.Mesh(new THREE.CircleGeometry(8.6, 28), new THREE.MeshBasicMaterial({ map: htex })); m.rotation.x = -Math.PI / 2; m.position.set(h.x, y + 0.15, h.z); this.root.add(m); }

    // ---------------- palmeiras
    const palms = [];
    const spots = [[-292, 990], [-292, 1090], [-190, 1118], [-150, 1118], [-120, 1118], [10, 1110], [12, 1010], [10, 1060], [-120, 966], [-180, 966], [-290, 1040], [-210, 1118], [-30, 1118]];
    const pg2 = palmGeo();
    const pm = new THREE.InstancedMesh(pg2, matV, spots.length); const mm = new THREE.Matrix4();
    spots.forEach((s, i) => { mm.makeRotationY(i * 1.3); mm.setPosition(s[0], y, s[1]); pm.setMatrixAt(i, mm); });
    pm.name = 'g589_palmeiras'; this.root.add(pm);

    // ---------------- placas
    this._sign('MANSÃO ILHA ESTRELA', 'Ponte privativa · Garagem 50 veículos', Br.x + 9.5, groundY(Br.x, Br.z0 + 4) , Br.z0 + 4);
    this._sign('GARAGEM · 50 VEÍCULOS', neon ? 'Ilha Estrela · Neon Distrito 2088' : 'Ilha Estrela · Solara Bay', Gr.x0 - 8, y, Gr.z0 - 2.5); // ao lado da entrada, sem tapar a garagem

    this._colliders();
    this._clearGreen();
    this._placeVehicles();
    this._built = true;
  }

  _sign(a, b, x, y, z) {
    const tex = canvasTex(512, 128, (g, w, h) => { g.fillStyle = this.isNeon ? '#0b1020' : '#123a5a'; g.fillRect(0, 0, w, h); g.strokeStyle = this.accent; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = 'bold 44px sans-serif'; g.fillText(a, w / 2, 56); g.font = '26px sans-serif'; g.fillStyle = this.accent; g.fillText(b, w / 2, 100); });
    const m = new THREE.Mesh(new THREE.BoxGeometry(8, 2, 0.2), new THREE.MeshBasicMaterial({ map: tex }));
    m.position.set(x, y + 3.4, z); this.root.add(m);
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.6, 0.25), new THREE.MeshBasicMaterial({ color: 0x888888 })); p.position.set(x, y + 1.3, z); this.root.add(p);
  }

  _colliders() {
    const M = MANS, Gr = GAR, I = ISLE, y = I.y;
    const doorW = 4.2, mx = (M.x0 + M.x1) / 2, t = 0.4;
    for (const zz of [M.z0, M.z1]) { const seg = (M.x1 - M.x0 - doorW) / 2; addBox(M.x0, zz - t, M.x0 + seg, zz + t, y + 4); addBox(M.x1 - seg, zz - t, M.x1, zz + t, y + 4); }
    addBox(M.x0 - t, M.z0, M.x0 + t, M.z1, y + 4); addBox(M.x1 - t, M.z0, M.x1 + t, M.z1, y + 4);
    addBox(Gr.x0 - 0.3, Gr.z0, Gr.x0 + 0.3, Gr.z1, y + 7); addBox(Gr.x1 - 0.3, Gr.z0, Gr.x1 + 0.3, Gr.z1, y + 7); addBox(Gr.x0, Gr.z1 - 0.3, Gr.x1, Gr.z1 + 0.3, y + 7);
    // bordas da ilha: impedem barcos/jet skis de atravessar a ilha (deixa livre a doca ao sul e a ponte ao norte)
    const e = 1.0, ix0 = I.x0 - 4, ix1 = I.x1 + 4, iz0 = I.z0 - 4, iz1 = I.z1 + 4;
    addBox(ix0 - e, iz0, ix0 + e, iz1, 3); addBox(ix1 - e, iz0, ix1 + e, iz1, 3);
    addBox(ix0, iz1 - e, DOCK.x0 - 2, iz1 + e, 3); addBox(DOCK.x1 + 2, iz1 - e, ix1, iz1 + e, 3);
    addBox(ix0, iz0 - e, BRIDGE.x - BRIDGE.hw - 0.5, iz0 + e, 3); addBox(BRIDGE.x + BRIDGE.hw + 0.5, iz0 - e, ix1, iz0 + e, 3);
    // laterais da ponte
    addBox(BRIDGE.x - BRIDGE.hw - 0.3, BRIDGE.z0, BRIDGE.x - BRIDGE.hw, BRIDGE.z1, 4); addBox(BRIDGE.x + BRIDGE.hw, BRIDGE.z0, BRIDGE.x + BRIDGE.hw + 0.3, BRIDGE.z1, 4);
  }

  // ---------------- posições dos veículos
  _placeVehicles() {
    const y = ISLE.y;
    const land = this.catalog.filter(c => ['esportivos', 'tunados', 'classicos', 'super', 'suv', 'voadores'].includes(c.cat));
    const cols = 10, dx = (GAR.x1 - GAR.x0 - 16) / (cols - 1), rows = Math.ceil(land.length / cols);
    land.forEach((c, k) => { const r = Math.floor(k / cols), q = k % cols; const x = GAR.x0 + 8 + q * dx; const z = GAR.z0 + 16 + r * ((GAR.z1 - GAR.z0 - 30) / Math.max(1, rows - 1)); this.slots.push({ c, x, z, h: 0, y, kind: c.tipo === 'fly' ? 'fly' : 'car' }); });
    const helis = this.catalog.filter(c => c.cat === 'helicopteros');
    helis.forEach((c, k) => this.slots.push({ c, x: HELI[k].x, z: HELI[k].z, h: 0, y: y + 0.15, kind: 'heli' }));
    const pl = this.catalog.find(c => c.cat === 'aviao'); this.slots.push({ c: pl, x: PLANE.x, z: PLANE.z, h: Math.PI / 2, y: y + 0.1, kind: 'plane' });
    const boats = this.catalog.filter(c => c.cat === 'lanchas');
    boats.forEach((c, k) => this.slots.push({ c, x: DOCK.x0 + 12 + k * 30, z: DOCK.z1 + 5.5, h: Math.PI, y: WATER_Y, kind: 'boat' }));
    const jets = this.catalog.filter(c => c.cat === 'jetskis');
    jets.forEach((c, k) => this.slots.push({ c, x: -210 + k * 9 + 2.2, z: 1148, h: Math.PI, y: WATER_Y, kind: 'jet' })); // t589: afastados da borda/pier para navegar livremente
    // baias: linhas pintadas + número
    const bay = [];
    for (const s of this.slots) if (s.kind === 'car' || s.kind === 'fly') { for (const sx of [-1, 1]) bay.push(B(0.12, 0.02, 6.2, s.x + sx * 1.75, y + 0.13, s.z, this.isNeon ? 0x29f0ff : 0xf5f5f5)); }
    if (bay.length) { const m = new THREE.Mesh(merge(bay), this.matV); m.name = 'g589_baias'; this.root.add(m); }
    // números das baias (uma textura só, atlas)
    const baySlots = this.slots.filter(s => s.kind === 'car' || s.kind === 'fly');
    const atlas = canvasTex(1024, 256, (g) => { g.clearRect(0, 0, 1024, 256); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 44px sans-serif'; baySlots.forEach((s, k) => { const cx = (k % 16) * 64 + 32, cy = Math.floor(k / 16) * 64 + 32; g.fillStyle = this.isNeon ? '#29f0ff' : '#ffd23f'; g.fillText(String(k + 1), cx, cy); }); });
    const quads = [];
    baySlots.forEach((s, k) => { const g = new THREE.PlaneGeometry(1.3, 1.3); const uv = g.attributes.uv; const u0 = (k % 16) / 16, v1 = 1 - Math.floor(k / 16) / 4, v0 = v1 - 0.25; for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) / 16, v0 + uv.getY(i) * 0.25); g.rotateX(-Math.PI / 2); g.translate(s.x, y + 0.14, s.z - 4.2); quads.push(g); });
    const bm = new THREE.Mesh(mergeKeepUV(quads), new THREE.MeshBasicMaterial({ map: atlas, transparent: true, depthWrite: false }));
    bm.name = 'g589_numeros'; this.root.add(bm);
    this._numbers = bm;
    this._buildDisplays();
  }

  _buildDisplays() {
    const geos = {};
    const get = (k, f) => geos[k] || (geos[k] = f());
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.dispMat = mat;
    for (const s of this.slots) {
      let g;
      if (s.kind === 'car') g = get('car_' + s.c.cat, () => displayCarGeo(s.c.cat));
      else if (s.kind === 'fly') g = get('fly', displayFlyGeo);
      else if (s.kind === 'boat') g = get('boat', () => displayBoatGeo(false));
      else if (s.kind === 'jet') g = get('jet', () => displayBoatGeo(true));
      else if (s.kind === 'heli') g = get('heli', displayHeliGeo);
      else g = get('plane', displayPlaneGeo);
      const m = new THREE.Mesh(g, mat);
      m.position.set(s.x, s.y, s.z); m.rotation.y = s.h;
      m.name = 'g589_v_' + s.c.id;
      this.root.add(m); s.mesh = m;
      this._paintDisplay(s);
    }
  }
  _paintDisplay(s) { s.mesh.material = this.dispMat; const col = new THREE.Color(PAINTS[s.c.cor]); s.tint = col; this._tintMesh(s.mesh, col, s); this._ownLook(s); }
  _tintMesh(mesh, col, s) {
    // material por cor compartilhado (cache) — evita 1 material por veículo
    const key = col.getHex(); this._mats = this._mats || new Map();
    let m = this._mats.get(key);
    if (!m) { m = new THREE.MeshBasicMaterial({ vertexColors: true, color: col.clone() }); this._mats.set(key, m); }
    mesh.material = m;
  }

  // ---------------------------------------------------------------- mapa
  _hookMap() {
    HOOKS.map.push((g, X, Z) => {
      const I = ISLE; g.save();
      g.fillStyle = '#e8d6a0'; g.fillRect(X(I.x0 - 8), Z(I.z0 - 8), X(I.x1 + 8) - X(I.x0 - 8), Z(I.z1 + 8) - Z(I.z0 - 8));
      g.fillStyle = '#cfcfcf'; g.fillRect(X(BRIDGE.x - BRIDGE.hw), Z(BRIDGE.z0), X(BRIDGE.x + BRIDGE.hw) - X(BRIDGE.x - BRIDGE.hw), Z(BRIDGE.z1) - Z(BRIDGE.z0));
      g.font = '16px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🏠', X(-240), Z(1034));
      g.restore();
    });
    try { this.G.ui && this.G.ui.refreshMap && this.G.ui.refreshMap(); } catch (e) { }
  }

  // ---------------------------------------------------------------- DOM seguro
  _el(tag, cls, txt, parent) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (parent) parent.appendChild(e); return e; }
  _css() {
    if (document.getElementById('g589css')) return;
    const s = document.createElement('style'); s.id = 'g589css';
    s.textContent = '#g589{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(8,10,14,.55);font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}'
      + '#g589[hidden]{display:none}#g589 .box{width:min(920px,96vw);max-height:92vh;display:flex;flex-direction:column;background:#1d2128;color:#e8eaee;border:1px solid #4a5160;border-radius:14px;box-shadow:0 10px 40px #000a;overflow:hidden}'
      + '#g589 header{display:flex;align-items:center;gap:8px;padding:10px 14px;background:#262b34;border-bottom:1px solid #3a4150}#g589 header h2{font-size:17px;margin:0;flex:1}'
      + '#g589 button{font:inherit;color:inherit;background:#343b48;border:1px solid #4c5566;border-radius:9px;padding:7px 10px;cursor:pointer}#g589 button.on{background:#5a6478;border-color:#aab3c4}'
      + '#g589 .x{width:38px;height:38px;padding:0}'
      + '#g589 .tools{display:flex;flex-wrap:wrap;gap:6px;padding:8px 12px}#g589 .tools input{flex:1;min-width:140px;background:#14171c;color:#fff;border:1px solid #4c5566;border-radius:9px;padding:7px 10px;font:inherit}'
      + '#g589 .cats{display:flex;flex-wrap:wrap;gap:5px;padding:0 12px 8px}#g589 .cats button{padding:5px 9px;font-size:13px}'
      + '#g589 .main{display:flex;gap:10px;padding:0 12px 12px;min-height:0;flex:1}#g589 .list{flex:1.2;overflow:auto;display:flex;flex-direction:column;gap:4px;min-height:120px}'
      + '#g589 .it{display:flex;align-items:center;gap:8px;text-align:left;padding:6px 8px}#g589 .it i{width:18px;height:18px;border-radius:50%;border:1px solid #fff6;flex:none}#g589 .it small{margin-left:auto;opacity:.7}'
      + '#g589 .det{flex:1;background:#161a20;border-radius:10px;padding:10px;overflow:auto}#g589 .det h3{margin:0 0 4px;font-size:18px}#g589 .bar{height:8px;background:#2c323d;border-radius:4px;overflow:hidden;margin:2px 0 7px}#g589 .bar b{display:block;height:100%;background:linear-gradient(90deg,#8f9bb0,#e3e8f0)}'
      + '#g589 .sw{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}#g589 .sw button{width:30px;height:30px;padding:0;border-radius:50%}#g589 .sw button.on{outline:3px solid #fff}'
      + '#g589 .act{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}#g589 .go{background:#3f6b4a;border-color:#6fae7e}'
      + '#g589hint{position:fixed;left:50%;bottom:22%;transform:translateX(-50%);z-index:40;background:#1d2128dd;color:#fff;padding:6px 12px;border-radius:10px;font:14px system-ui,sans-serif;pointer-events:none}#g589hint[hidden]{display:none}'
      + '#g589 .tabs{display:flex;gap:6px;padding:8px 12px 0}#g589 .tabs button{flex:1;font-weight:600}#g589 .tabs button.on{background:#4b5568;border-color:#c9d1e0}'
      + '#g589 .saldo{display:flex;flex-wrap:wrap;gap:6px 14px;padding:6px 12px;font-size:14px}#g589 .saldo b{color:#ffd76a}#g589 .saldo .vg b{color:#9fe0b0}'
      + '#g589 .fb{margin:0 12px 6px;padding:6px 10px;border-radius:8px;background:#2a3140;font-weight:700;text-align:center}#g589 .fb[hidden]{display:none}#g589 .fb.ok{background:#234a30;color:#bdf5cc}#g589 .fb.bad{background:#4d2630;color:#ffc2cc}'
      + '#g589 .it small.pr{margin-left:8px;opacity:.9;color:#ffd76a}#g589 .it small.own{margin-left:8px;color:#9fe0b0;opacity:1}'
      + '#g589 .buy{background:#2f5d8a;border-color:#6aa0d8}#g589 .sell{background:#7a3b2e;border-color:#d08a72}#g589 .lock{opacity:.85}'
      + '#g589 .precos{margin:6px 0;padding:6px 8px;background:#1f2530;border-radius:8px;font-size:14px}'
      + '@media (max-width:640px),(orientation:portrait){#g589 .main{flex-direction:column}#g589 .list{max-height:30vh}#g589 header h2{font-size:15px}#g589 .tabs button{padding:7px 6px;font-size:13px}}';
    document.head.appendChild(s);
  }
  _buildUI() {
    const r = this._el('div', null, null, document.body); r.id = 'g589'; r.hidden = true; r.setAttribute('role', 'dialog'); r.setAttribute('aria-label', 'Painel da Garagem');
    const box = this._el('div', 'box', null, r);
    const hd = this._el('header', null, null, box); this._el('h2', null, '🏠 Mansão Ilha Estrela · Garagem 50 Veículos', hd);
    const bt = this._el('button', null, '📍 Ir à Mansão', hd); bt.type = 'button'; bt.onclick = () => { this.close(); this.teleportHome(); };
    const bx = this._el('button', 'x', '✕', hd); bx.type = 'button'; bx.setAttribute('aria-label', 'Fechar'); bx.onclick = () => this.close();
    const tabs = this._el('div', 'tabs', null, box); tabs.setAttribute('role', 'tablist');
    this.tabBtns = {};
    for (const [tid, lab] of [['minha', 'Minha Garagem'], ['loja', 'Concessionária / Comprar']]) { const b = this._el('button', null, lab, tabs); b.type = 'button'; b.dataset.tab = tid; b.setAttribute('role', 'tab'); b.onclick = () => { this.tab = tid; this._sellAsk = null; this._renderList(); }; this.tabBtns[tid] = b; }
    const saldo = this._el('div', 'saldo', null, box);
    const s1 = this._el('span', null, null, saldo); this._el('span', null, 'Saldo: ', s1); this.saldoEl = this._el('b', null, '$0', s1);
    const s2 = this._el('span', 'vg', null, saldo); this._el('span', null, 'Vagas: ', s2); this.vagasEl = this._el('b', null, '0/50', s2);
    this.fbEl = this._el('div', 'fb', null, box); this.fbEl.hidden = true; this.fbEl.setAttribute('role', 'status'); this.fbEl.setAttribute('aria-live', 'polite');
    const tools = this._el('div', 'tools', null, box);
    const inp = this._el('input', null, null, tools); inp.type = 'search'; inp.placeholder = 'Buscar veículo pelo nome'; inp.maxLength = 30; inp.setAttribute('aria-label', 'Buscar veículo');
    inp.oninput = () => { this.query = String(inp.value || '').slice(0, 30); this._renderList(); };
    this.inp = inp;
    const cats = this._el('div', 'cats', null, box); this.catBtns = {};
    for (const c of CATS) { if (c.id === 'voadores' && !this.isNeon) continue; const b = this._el('button', null, c.nome, cats); b.type = 'button'; b.dataset.cat = c.id; b.onclick = () => { this.filter = c.id; this._renderList(); }; this.catBtns[c.id] = b; }
    const main = this._el('div', 'main', null, box);
    this.listEl = this._el('div', 'list', null, main); this.detEl = this._el('div', 'det', null, main);
    r.addEventListener('pointerdown', (e) => { if (e.target === r) this.close(); });
    this.panel = r;
    this.hint = this._el('div', null, null, document.body); this.hint.id = 'g589hint'; this.hint.hidden = true;
    this._kd = (e) => { if (e.code === 'Escape' && this.open) { e.preventDefault(); e.stopPropagation(); this.close(); } };
    window.addEventListener('keydown', this._kd, true);
  }
  openPanel(id) {
    this.open = true; this.stats.opens++; this.panel.hidden = false; this.hint.hidden = true;
    if (id && this.byId.has(id)) this.sel = this.byId.get(id).i;
    this._wasPaused = !!this.G.paused; this.G.paused = true;
    this._renderList();
  }
  close() { if (!this.open) return; this.open = false; this.panel.hidden = true; if (!this._wasPaused) this.G.paused = false; }
  _visible() {
    const base = this.tab === 'minha' ? this.catalog.filter(c => this.possui(c.id)) : this.catalog;
    const q = this.query.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return base.filter(c => (this.filter === 'todos' || c.cat === this.filter) && (!q || c.nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q)));
  }
  _syncSaldo() {
    if (this.saldoEl) this.saldoEl.textContent = fmt$(this.dinheiro);
    if (this.vagasEl) this.vagasEl.textContent = this.espacoUsado + '/' + this.maximo;
    if (this.tabBtns) { this.tabBtns.minha.textContent = 'Minha Garagem (' + this.espacoUsado + '/' + this.maximo + ')'; this.tabBtns.loja.textContent = 'Concessionária / Comprar (' + this.catalog.length + ')'; for (const k in this.tabBtns) { this.tabBtns[k].classList.toggle('on', k === this.tab); this.tabBtns[k].setAttribute('aria-selected', k === this.tab ? 'true' : 'false'); } }
    if (this.fbEl) { this.fbEl.hidden = !this.msg; this.fbEl.textContent = this.msg || ''; this.fbEl.className = 'fb' + (this.msgKind ? ' ' + this.msgKind : ''); }
    this._moneySeen = this.dinheiro;
  }
  _feedback(msg, kind) { this.msg = String(msg || ''); this.msgKind = kind || ''; const u = this.G.ui; if (u && u.toast && msg) { try { u.toast(msg, 2400); } catch (e) { } } }
  _renderList() {
    this._syncSaldo();
    for (const k in this.catBtns) this.catBtns[k].classList.toggle('on', k === this.filter);
    const L = this._visible(); this.listEl.replaceChildren();
    if (!L.some(c => c.i === this.sel) && L.length) this.sel = L[0].i;
    for (const c of L) { const b = this._el('button', 'it' + (c.i === this.sel ? ' on' : ''), null, this.listEl); b.type = 'button'; b.dataset.id = c.id; const i = this._el('i', null, null, b); i.style.background = '#' + PAINTS[c.cor].toString(16).padStart(6, '0'); this._el('span', null, c.nome, b); this._el('small', null, CAT_NAME[c.cat], b); if (this.possui(c.id)) this._el('small', 'own', '✔ Seu', b); else this._el('small', 'pr', fmt$(c.preco), b); b.dataset.own = this.possui(c.id) ? '1' : '0'; b.onclick = () => { this.sel = c.i; this._renderList(); }; }
    if (!L.length) this._el('p', null, 'Nenhum veículo encontrado.', this.listEl);
    this._renderDet();
  }
  _renderDet() {
    const d = this.detEl; d.replaceChildren(); const c = this.catalog[this.sel]; if (!c) return;
    this._el('h3', null, c.nome, d); this._el('div', null, CAT_NAME[c.cat] + ' · ' + c.estilo, d);
    const own = this.possui(c.id), venda = Math.floor(c.preco * REVENDA);
    const pr = this._el('div', 'precos', null, d); pr.dataset.own = own ? '1' : '0';
    this._el('div', null, own ? 'Situação: ✔ Seu veículo' : 'Situação: disponível na concessionária', pr);
    this._el('div', null, 'Preço de compra: ' + fmt$(c.preco), pr);
    this._el('div', null, 'Valor de revenda (60%): ' + fmt$(venda), pr);
    const act = this._el('div', 'act', null, d);
    if (own) {
      const go = this._el('button', 'go', '🚗 Dirigir', act); go.type = 'button'; go.dataset.act = 'dirigir'; go.onclick = () => { this.close(); this.drive(c.id); };
      const see = this._el('button', null, '📍 Ir até o veículo', act); see.type = 'button'; see.onclick = () => { this.close(); this.goTo(c.id); };
      if (this.meusCarros.length > 1) {
        if (this._sellAsk === c.id) {
          const cf = this._el('button', 'sell', 'Confirmar venda (+' + fmt$(venda) + ')', act); cf.type = 'button'; cf.dataset.act = 'confirmar-venda';
          cf.onclick = () => { this._sellAsk = null; const r = this.VenderCarro(c.id); this._feedback(r, /^VENDIDO/.test(r) ? 'ok' : 'bad'); this._renderList(); };
          const cc = this._el('button', null, 'Cancelar', act); cc.type = 'button'; cc.dataset.act = 'cancelar-venda'; cc.onclick = () => { this._sellAsk = null; this._renderDet(); };
        } else {
          const sv = this._el('button', 'sell', 'Vender (+' + fmt$(venda) + ' · 60%)', act); sv.type = 'button'; sv.dataset.act = 'vender'; sv.onclick = () => { this._sellAsk = c.id; this._renderDet(); };
        }
      } else this._el('div', null, 'Você precisa manter pelo menos 1 veículo.', d);
    } else {
      const by = this._el('button', 'buy', 'Comprar (' + fmt$(c.preco) + ')', act); by.type = 'button'; by.dataset.act = 'comprar';
      by.onclick = () => { const r = this.ComprarCarro(c.id); this._feedback(r, /^COMPROU/.test(r) ? 'ok' : 'bad'); if (/^COMPROU/.test(r)) this.tab = this.tab; this._renderList(); };
      const see = this._el('button', null, '📍 Ver na vaga', act); see.type = 'button'; see.onclick = () => { this.close(); this.goTo(c.id); };
    }
      for (const [lab, v] of [['Velocidade', c.vel], ['Aceleração', c.acc], ['Drift', c.drift]]) { this._el('div', null, lab + ': ' + v + '/100', d); const b = this._el('div', 'bar', null, d); const f = this._el('b', null, null, b); f.style.width = v + '%'; }
    this._el('div', null, 'Cor / acabamento: ' + PAINT_NAMES[c.cor], d);
    const sw = this._el('div', 'sw', null, d);
    PAINTS.forEach((p, k) => { const b = this._el('button', k === c.cor ? 'on' : '', null, sw); b.type = 'button'; b.style.background = '#' + p.toString(16).padStart(6, '0'); b.title = PAINT_NAMES[k]; b.setAttribute('aria-label', 'Cor ' + PAINT_NAMES[k]); b.onclick = () => this.setColor(c.id, k); });
  }
  setColor(id, k) {
    const c = this.byId.get(id); if (!c || !Number.isInteger(k) || k < 0 || k >= PAINTS.length) return false;
    c.cor = k; this.stats.colors++;
    const s = this.slots.find(s => s.c === c); if (s) this._tintMesh(s.mesh, new THREE.Color(PAINTS[k]), s);
    const lv = this.live.get(id); if (lv && lv.v && lv.kind !== 'fly') this._recolorLive(id);
    this._persist(); if (this.open) this._renderList(); return true;
  }
  _recolorLive(id) {
    const G = this.G, lv = this.live.get(id), c = this.byId.get(id); if (!lv || !lv.v || !c) return;
    const v = lv.v, col = PAINTS[c.cor];
    if (lv.kind === 'car' || lv.kind === 'boat' || lv.kind === 'jet') {
      const wasDriver = G.player.vehicle === v;
      if (G.replaceVehicle) { const tune = v.tune ? Object.assign({}, v.tune, { paint: col }) : null; const nv = G.replaceVehicle(v, tune, col); nv.g589 = id; lv.v = nv; if (wasDriver) nv.driver = G.player; }
    } else { v.color = col; v.root.traverse(o => { if (o.isMesh && o.material && o.material.color && !o.material.map && o.material.transparent !== true && o.material.color.getHex() !== 0x111418) { if (!o.material._g589) { o.material = o.material.clone(); o.material._g589 = true; } o.material.color.setHex(col); } }); }
  }

  // ---------------------------------------------------------------- veículos reais
  _slotOf(id) { return this.slots.find(s => s.c.id === id); }
  _spawn(c, x, z, h) {
    const G = this.G, col = PAINTS[c.cor]; let v = null;
    const kind = c.tipo === 'heli' ? 'heli' : c.tipo === 'plane' ? 'plane' : c.tipo === 'fly' ? 'fly' : c.tipo === 'boat' ? 'boat' : c.tipo === 'jetski' ? 'jet' : 'car';
    if (kind === 'fly') return { v: null, kind };
    if (kind === 'heli') { v = new Heli(G.scene, G.Q, { color: col, stripe: 0xffffff }); }
    else if (kind === 'plane') { v = new Plane(G.scene, G.Q, { color: col }); }
    else { v = new Vehicle(c.tipo, G.scene, G.Q, col); }
    v.place(x, z, h); v.parked = true; v.g589 = c.id;
    try { v.spec = Object.assign({}, v.spec, { name: c.nome }); } catch (e) { }
    if (kind === 'heli' || kind === 'plane') this._recolorObj(v, col);
    G.vehicles.push(v);
    return { v, kind };
  }
  _recolorObj(v, col) { try { v.root.traverse(o => { if (o.isMesh && o.material && o.material.color && !o.material.map && o.material.transparent !== true) { if (o.userData.g589base == null) o.userData.g589base = o.material.color.getHex(); } }); } catch (e) { } }
  _alive(lv) { return lv && lv.v && this.G.vehicles.includes(lv.v); }
  _returnToSlot(id) {
    const lv = this.live.get(id), s = this._slotOf(id); if (!lv || !s) return;
    if (this._alive(lv)) { const k = this.G.vehicles.indexOf(lv.v); if (k >= 0) this.G.vehicles.splice(k, 1); try { lv.v.dispose(this.G.scene); } catch (e) { } }
    this.live.delete(id); s.mesh.visible = true;
  }
  // Dirigir / Chamar agora: o veículo volta para a sua vaga e o jogador entra nele
  drive(id) {
    const G = this.G, c = this.byId.get(id), s = this._slotOf(id); if (!c || !s) return false;
    if (G.player.vehicle) { try { G.leaveCar && G.leaveCar(true); } catch (e) { } }
    if (c.tipo === 'fly') {
      const V = G.nov && G.nov.get && G.nov.get('voadores559'); if (!V || typeof V.enterCar !== 'function') return false;
      if (G.teleport) G.teleport(s.x, s.z - 7, 0);
      const idx = FLYERS.findIndex(f => slug(f[0]) === id);
      const ok = V.enterCar(Math.max(0, idx), true); this.stats.drives++; return !!ok;
    }
    const lv = this.live.get(id);
    if (lv && this._alive(lv) && lv.v.driver && lv.v.driver !== G.player) return false;
    this._returnToSlot(id);
    const n = this._spawn(c, s.x, s.z, s.h); if (!n.v) return false;
    this.live.set(id, n); s.mesh.visible = false; if (s.ring) s.ring.visible = false;
    if (n.kind === 'heli' || n.kind === 'plane') this._recolorLive(id);
    G.enterCar(n.v); this.stats.drives++; this.stats.calls++;
    if (G.snapCam) G.snapCam();
    const u = G.ui; if (u && u.toast) u.toast('🔑 ' + c.nome + ' pronto! Boa viagem.', 2200);
    return true;
  }
  goTo(id) { const s = this._slotOf(id); if (!s) return false; const G = this.G; if (G.player.vehicle) { try { G.leaveCar && G.leaveCar(true); } catch (e) { } } const dz = s.kind === 'boat' || s.kind === 'jet' ? -3.5 : -5; if (G.teleport) G.teleport(s.x, s.z + dz, 0); this.stats.teleports++; return true; }
  teleportHome() { const G = this.G; if (G.player.vehicle) { try { G.leaveCar && G.leaveCar(true); } catch (e) { } } if (G.teleport) G.teleport(SPOT.x, SPOT.z, SPOT.h); this.stats.teleports++; this.visits++; this._persist(); const u = G.ui; if (u && u.toast) u.toast('🏠 Bem-vindo à Mansão da Ilha Estrela!', 2400); return true; }

  _hookPhone() {
    const ui = this.G.ui; if (!ui || ui._g589 || typeof ui.phonePage !== 'function') return; ui._g589 = true;
    const op = ui.phonePage.bind(ui); ui.phonePage = (p) => { if (p === 'garagem589') { this.stats.phoneOpens++; ui.closePhone && ui.closePhone(); this.openPanel(); return; } if (p === 'mansao589') { ui.closePhone && ui.closePhone(); this.teleportHome(); return; } op(p); };
    if (typeof ui.phoneHome === 'function') {
      const oh = ui.phoneHome.bind(ui);
      ui.phoneHome = () => {
        oh(); const apps = document.querySelector('#phBody .apps'); if (!apps) return;
        const mk = (pid, icon, label, bg) => { if (apps.querySelector('[data-p="' + pid + '"]')) return; const b = document.createElement('button'); b.className = 'app'; b.type = 'button'; b.dataset.p = pid; const i = document.createElement('i'); i.style.background = bg; i.textContent = icon; b.appendChild(i); b.appendChild(document.createTextNode(label)); b.onclick = (e) => { e.stopPropagation(); ui.phonePage(pid); }; apps.appendChild(b); };
        mk('garagem589', '🔑', 'Garagem 50', 'linear-gradient(135deg,#9aa3b5,' + this.accent + ')');
        mk('mansao589', '🏠', 'Mansão', 'linear-gradient(135deg,#cfd5df,#8f9bb0)');
      };
    }
  }

  // ---------------------------------------------------------------- vegetação antiga do mundo dentro da ilha/ponte
  // A cidade planta árvores/palmeiras por coordenada; com a ilha nova elas ficariam dentro da garagem, da mansão e da piscina.
  // Esconde (escala 0) só as instâncias dentro da área da Ilha Estrela e zera a matriz guardada para não voltarem depois de quebradas.
  _clearGreen() {
    const I = ISLE, Br = BRIDGE;
    const inside = (x, z) => (x >= I.x0 - I.r - 3 && x <= I.x1 + I.r + 3 && z >= I.z0 - I.r - 3 && z <= I.z1 + I.r + 16) || (Math.abs(x - Br.x) <= Br.hw + 3 && z >= Br.z0 - 3 && z <= Br.z1);
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    const m = new THREE.Matrix4(), p = new THREE.Vector3(), sc = new THREE.Vector3(), qq = new THREE.Quaternion();
    let n = 0;
    this.root.parent && this.root.parent.traverse(o => {
      if (!o.isInstancedMesh || o.name !== 'verde499') return;
      let ch = false;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m); p.setFromMatrixPosition(m);
        if (o.matrixWorld) p.applyMatrix4(o.matrixWorld);
        if (!inside(p.x, p.z)) continue;
        m.decompose(p, qq, sc); if (sc.x === 0 && sc.y === 0 && sc.z === 0) continue;
        o.setMatrixAt(i, zero); ch = true; n++;
      }
      if (ch) o.instanceMatrix.needsUpdate = true;
    });
    const C = this.G.nov && this.G.nov.get && this.G.nov.get('cidade499');
    if (C && Array.isArray(C.inst)) for (const it of C.inst) if (it && typeof it.x === 'number' && inside(it.x, it.z) && it.m && it.m.makeScale) { it.m.makeScale(0, 0, 0); it.down = true; it.back = Infinity; }
    this.clearedGreen = (this.clearedGreen || 0) + n;
    return n;
  }

  // ---------------------------------------------------------------- quadro a quadro
  act() {
    if (this.open || !this._near) return false;
    const s = this._near, G = this.G; if (G.player.vehicle) return false;
    if (!this.possui(s.c.id)) { this.openPanel(s.c.id); this.tab = 'loja'; this._feedback('Este veículo está à venda na concessionária: ' + fmt$(s.c.preco), 'bad'); this._renderList(); return true; }
    this.stats.enters++;
    this.drive(s.c.id);
    return true;
  }
  update(dt) {
    const G = this.G, p = G.player; if (!p || !this._built) return;
    const nowMs = performance.now(); // tempo real: não depende do dt (quadros lentos/headless)
    if (!this._greenNext || nowMs >= this._greenNext) { this._greenNext = nowMs + (this._greenN < 30 || !this._greenN ? 1500 : 6000); this._greenN = (this._greenN || 0) + 1; try { this._clearGreen(); } catch (e) { } } // a vegetação da cidade pode ser montada depois da ilha
    // veículos da garagem devolvidos quando somem do mundo
    for (const [id, lv] of this.live) if (!this._alive(lv)) { this.live.delete(id); const s = this._slotOf(id); if (s) { s.mesh.visible = true; if (s.ring) s.ring.visible = this.possui(id); } }
    let near = null;
    if (!p.vehicle && !this.open) {
      let bd = 4.6;
      for (const s of this.slots) { if (!s.mesh.visible && s.kind !== 'fly') continue; const d = Math.hypot(p.x - s.x, p.z - s.z); const lim = s.kind === 'boat' ? 7 : s.kind === 'heli' || s.kind === 'plane' ? 6.5 : 4.6; if (d < Math.min(bd, lim) || (d < lim && !near)) { if (d < lim && (!near || d < bd)) { bd = d; near = s; } } }
      // painel da garagem: perto da entrada da garagem
      const dg = Math.hypot(p.x - (GAR.x0 + GAR.x1) / 2, p.z - (GAR.z0 - 3));
      this._nearPanel = dg < 9 && !p.vehicle;
    } else this._nearPanel = false;
    this._near = near;
    if (near) { this.hint.hidden = false; this.hint.textContent = (G.touch ? '▶' : 'E') + ' Entrar no ' + near.c.nome + ' · Painel: app 🔑 Garagem 50 no celular'; }
    else if (this._nearPanel) { this.hint.hidden = false; this.hint.textContent = '🔑 Garagem 50 Veículos · abra o painel pelo celular (app 🔑 Garagem 50)'; }
    else if (!this.hint.hidden) this.hint.hidden = true;
    if (this.open && G.phoneOpen) this.close();
    if (this.open && this._moneySeen !== this.dinheiro) this._syncSaldo();
  }

  // ---------------------------------------------------------------- t592: compra e venda (posse com checksum anti-tamper)
  get dinheiro() { const m = this.G && this.G.save ? Number(this.G.save.money) : 0; return Number.isFinite(m) && m > 0 ? Math.floor(m) : 0; }
  get espacoUsado() { return this.meusCarros.length; }
  _sigOwn(list) { return fnv('g592|' + this.storeKey + '|' + list.join(',')); }
  _defaults() { return this.catalog.slice(0, INICIAIS).map(c => c.id); }
  // validação estrita: objeto {v,d,sig}; d = {meusCarros:[ids]}; sem __proto__/constructor/prototype; ids válidos, únicos, 1..50; checksum confere
  _validateOwn(p) {
    if (!p || typeof p !== 'object' || Array.isArray(p)) return null;
    for (const k of Object.keys(p)) if (BAD_KEYS.has(k) || !['v', 'd', 'sig'].includes(k)) return null;
    if (p.v !== 1 || typeof p.sig !== 'string' || !/^[0-9a-f]{8}$/.test(p.sig)) return null;
    const d = p.d; if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
    for (const k of Object.keys(d)) if (BAD_KEYS.has(k) || k !== 'meusCarros') return null;
    const L = d.meusCarros; if (!Array.isArray(L) || L.length < 1 || L.length > MAX_GARAGEM) return null;
    const out = [], seen = new Set();
    for (let i = 0; i < L.length; i++) { const id = L[i]; if (typeof id !== 'string' || id.length > 48 || BAD_KEYS.has(id) || !this.byId.has(id) || seen.has(id)) return null; seen.add(id); out.push(id); }
    if (p.sig !== this._sigOwn(out)) return null;
    return out;
  }
  _loadOwn() {
    let list = null, raw = null;
    try { raw = localStorage.getItem(this.storeKey); } catch (e) { raw = null; }
    if (typeof raw === 'string' && raw.length > 0) {
      if (raw.length <= 4000) { try { list = this._validateOwn(JSON.parse(raw)); } catch (e) { list = null; } }
      if (!list) { this.ownStats.rejeitados++; try { localStorage.removeItem(this.storeKey); } catch (e) { } }
    }
    this.meusCarros = list || this._defaults();
    this._ownSet = new Set(this.meusCarros);
  }
  _saveOwn() {
    this._ownSet = new Set(this.meusCarros);
    const d = { meusCarros: this.meusCarros.slice() };
    try { localStorage.setItem(this.storeKey, JSON.stringify({ v: 1, d, sig: this._sigOwn(d.meusCarros) })); } catch (e) { }
  }
  _car(id) { return typeof id === 'string' && !BAD_KEYS.has(id) && this.byId.has(id) ? this.byId.get(id) : null; }
  possui(id) { return typeof id === 'string' && this._ownSet.has(id); }
  _setMoney(n) {
    const G = this.G; if (!G.save || !Number.isFinite(n) || n < 0) return false;
    G.save.money = Math.floor(n);
    try { if (G.ui && G.ui.stats) G.ui.stats(G.save.money, G.save.followers); } catch (e) { }
    try { G.persist && G.persist(); } catch (e) { }
    return true;
  }
  ComprarCarro(id) {
    const c = this._car(id); if (!c) return 'VEÍCULO INVÁLIDO';
    if (this.possui(c.id)) return 'VOCÊ JÁ POSSUI ESTE CARRO';
    if (this.espacoUsado >= this.maximo) return 'GARAGEM CHEIA';
    const preco = c.preco; if (!Number.isFinite(preco) || preco < 0) return 'VEÍCULO INVÁLIDO';
    const saldo = this.dinheiro;
    if (!(saldo >= preco)) return 'DINHEIRO INSUFICIENTE';
    if (!this._setMoney(saldo - preco)) return 'DINHEIRO INSUFICIENTE';
    this.meusCarros.push(c.id);
    this._saveOwn();
    this.ownStats.compras++; this.ownStats.gasto += preco;
    this._refreshOwnVisual();
    return 'COMPROU COM SUCESSO!';
  }
  VenderCarro(id) {
    const c = this._car(id); if (!c) return 'VEÍCULO INVÁLIDO';
    if (!this.possui(c.id)) return 'VOCÊ NÃO POSSUI ESTE CARRO';
    if (this.meusCarros.length <= 1) return 'VOCÊ PRECISA MANTER PELO MENOS 1 VEÍCULO';
    const preco = c.preco; if (!Number.isFinite(preco) || preco < 0) return 'VEÍCULO INVÁLIDO';
    const valorVenda = Math.floor(preco * REVENDA);
    const G = this.G;
    // se o jogador estiver dirigindo este veículo, sai dele e ele volta para a vaga
    const lv = this.live.get(c.id);
    if (lv && this._alive(lv) && G.player && G.player.vehicle === lv.v) { try { G.leaveCar && G.leaveCar(true); } catch (e) { } }
    if (lv) this._returnToSlot(c.id);
    this.meusCarros = this.meusCarros.filter(x => x !== c.id);
    this._setMoney(this.dinheiro + valorVenda);
    this._saveOwn();
    this.ownStats.vendas++; this.ownStats.recebido += valorVenda;
    this._refreshOwnVisual();
    return 'VENDIDO! +$' + valorVenda;
  }
  comprarCarro(id) { return this.ComprarCarro(id); }
  venderCarro(id) { return this.VenderCarro(id); }
  garagemInfo() { return { maximo: this.maximo, espacoUsado: this.espacoUsado, dinheiro: this.dinheiro, meusCarros: this.meusCarros.slice(), precos: this.catalog.map(c => ({ id: c.id, nome: c.nome, cat: c.cat, preco: c.preco, revenda: Math.floor(c.preco * REVENDA) })), stats: Object.assign({}, this.ownStats) }; }
  // vagas 3D: possuídos em tamanho normal + anel luminoso; não possuídos reduzidos/apagados (vitrine da concessionária)
  _ownLook(s) {
    if (!s || !s.mesh) return;
    const own = this.possui(s.c.id);
    s.mesh.userData.g592own = own;
    s.mesh.scale.setScalar(own ? 1 : 0.82);
    if (own && !s.ring) {
      if (!this._ringGeo) { this._ringGeo = new THREE.RingGeometry(2.3, 2.7, 28); this._ringGeo.rotateX(-Math.PI / 2); this._ringMat = new THREE.MeshBasicMaterial({ color: this.isNeon ? 0x29f0ff : 0xffd23f, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }); }
      const r = new THREE.Mesh(this._ringGeo, this._ringMat); r.position.set(s.x, s.y + (s.kind === 'boat' || s.kind === 'jet' ? 0.25 : 0.16), s.z); r.name = 'g592_anel_' + s.c.id; this.root.add(r); s.ring = r;
    }
    if (s.ring) s.ring.visible = own && s.mesh.visible;
  }
  _refreshOwnVisual() { for (const s of this.slots) { if (!s.mesh) continue; if (s._sk590) { s.mesh.scale.setScalar(this.possui(s.c.id) ? 1 : 0.82); if (this.possui(s.c.id) && !s.ring) this._ownLook(s); if (s.ring) s.ring.visible = this.possui(s.c.id) && s.mesh.visible; s.mesh.userData.g592own = this.possui(s.c.id); } else this._paintDisplay(s); } }

  catalogInfo() { return this.catalog.map(c => ({ id: c.id, nome: c.nome, cat: c.cat, tipo: c.tipo, cor: c.cor, preco: c.preco, seu: this.possui(c.id) })); }
}
