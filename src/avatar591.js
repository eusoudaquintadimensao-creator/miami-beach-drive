// t591 (ACDM-41): Avatar 3D — Estúdio de Estilo 3D (roupas procedurais em alta resolução, cores, acessórios, acabamentos),
// 4 exo-armaduras estilosas originais com poderes jogáveis (supervelocidade, salto impulsionado/escalada, pulso de energia, voo/pairar suave),
// Salão de Cabeleireiro 3D "Salão Solara Hair Studio" no mapa (8+ penteados, 12 cores) e upgrade realista da personagem Solara 3D
// (pele PBR física, textura facial realçada, cabelo com mechas e brilho, tecido fino, piscada, respiração e olhar).
// Carregado SOMENTE depois de Jogar via src/t483.js (0 KB inicial). 100% DOM API (createElement/textContent). Nomes 100% originais.
import * as THREE from 'three';
import { attach } from './heroes.js';
import { HOOKS, surfaceY, walkable, addBox } from './world.js';

// ------------------------------------------------------------------ catálogos (listas brancas)
export const STYLES = [
  { id: 'original', nome: 'Visual Original', desc: 'A roupa original do personagem' },
  { id: 'praia', nome: 'Praia Solara', desc: 'Linho leve com listras de pôr do sol' },
  { id: 'street', nome: 'Streetwear Urbano', desc: 'Moletom com grafismo geométrico' },
  { id: 'esportivo', nome: 'Esportivo Corrida', desc: 'Tecido técnico com faixas laterais' },
  { id: 'gala', nome: 'Gala Noturno', desc: 'Cetim elegante com lapela acetinada' },
  { id: 'couro', nome: 'Jaqueta Couro Neo', desc: 'Couro com costuras e zíper' },
  { id: 'techwear', nome: 'Tóquio Techwear', desc: 'Camadas técnicas com fitas e fivelas' },
  { id: 'minimal', nome: 'Minimalista Branco', desc: 'Algodão limpo com costura discreta' },
  { id: 'cyber', nome: 'Cyber Neon 2088', desc: 'Malha escura com circuitos luminosos' },
];
export const FINISHES = [
  { id: 'fosco', nome: 'Tecido fosco', r: 0.92, m: 0.0, sheen: 0.25 },
  { id: 'couro', nome: 'Couro acetinado', r: 0.42, m: 0.06, sheen: 0.5 },
  { id: 'metalico', nome: 'Metálico', r: 0.3, m: 0.85, sheen: 0 },
  { id: 'neon', nome: 'Brilho neon', r: 0.38, m: 0.2, sheen: 0.3, glow: 1 },
];
export const PALETTE = [
  ['#f4f1ea', 'Branco'], ['#1d1f25', 'Preto'], ['#8d97a3', 'Cinza'], ['#d94b5f', 'Coral'], ['#ff8a3c', 'Laranja'], ['#f2c744', 'Amarelo'],
  ['#2fa36b', 'Verde'], ['#27c2c9', 'Turquesa'], ['#2d62d6', 'Azul'], ['#7b52d9', 'Violeta'], ['#e0569f', 'Rosa'], ['#7a2f45', 'Vinho'],
];
export const ACCESSORIES = {
  glasses: { nome: 'Óculos', opts: [['nenhum', 'Sem óculos'], ['estilo', 'Óculos estilosos'], ['esportivo', 'Óculos esportivos']] },
  jacket: { nome: 'Jaqueta / colete', opts: [['nenhum', 'Nenhum'], ['jaqueta', 'Jaqueta aberta'], ['colete', 'Colete']] },
  bag: { nome: 'Mochila', opts: [['nenhum', 'Nenhuma'], ['mochila', 'Mochila tech']] },
  cap: { nome: 'Boné / viseira', opts: [['nenhum', 'Nenhum'], ['bone', 'Boné'], ['viseira', 'Viseira']] },
};
export const ARMORS = [
  { id: 'nenhuma', nome: 'Sem armadura', desc: 'Roupa escolhida no estúdio', icon: '👕' },
  { id: 'vanguarda', nome: 'Vanguarda Solar', desc: 'Dourado e grafite · núcleo âmbar', icon: '☀️', primary: 0xd4a63a, secondary: 0x3a3f48, dark: 0x1c1f25, glow: 0xffb23a, metal: 0.92, rough: 0.24 },
  { id: 'tita', nome: 'Titã Ônix', desc: 'Carbono e azul elétrico', icon: '🛡️', primary: 0x23272f, secondary: 0x1f6bff, dark: 0x0e1014, glow: 0x2f8cff, metal: 0.7, rough: 0.42 },
  { id: 'prisma', nome: 'Prisma Ártico', desc: 'Prata cromado e ciano', icon: '❄️', primary: 0xdde4ea, secondary: 0x9fb4c4, dark: 0x4a5560, glow: 0x4df3ff, metal: 1.0, rough: 0.1 },
  { id: 'pulso', nome: 'Pulso 2088', desc: 'Titânio e magenta neon', icon: '💠', primary: 0x8c939c, secondary: 0x3b3f47, dark: 0x202329, glow: 0xff3fd0, metal: 0.88, rough: 0.28 },
];
export const HAIRS = [
  { id: 'original', nome: 'Penteado Original' },
  { id: 'curto', nome: 'Curto Moderno' },
  { id: 'degrade', nome: 'Degradê Urbano' },
  { id: 'topete', nome: 'Topete Clássico' },
  { id: 'longo', nome: 'Longo Liso' },
  { id: 'ondulado', nome: 'Ondulado Praia' },
  { id: 'rabo', nome: 'Rabo de Cavalo' },
  { id: 'trancas', nome: 'Tranças Estilosas' },
  { id: 'moicano', nome: 'Moicano Futurista' },
];
export const HAIR_COLORS = [
  ['preto', 'Preto', '#14100d'], ['castanho', 'Castanho escuro', '#3a2416'], ['chocolate', 'Chocolate', '#5a3822'], ['caramelo', 'Caramelo', '#9a6534'],
  ['loiro', 'Loiro', '#d8b26a'], ['platinado', 'Platinado', '#e6e0d2'], ['ruivo', 'Ruivo', '#a8431f'], ['acobreado', 'Acobreado', '#c46a3a'],
  ['grisalho', 'Grisalho', '#9a9a9a'], ['neon-rosa', 'Mechas neon rosa', '#ff4fc3'], ['neon-ciano', 'Mechas neon ciano', '#33e6ff'], ['neon-violeta', 'Mechas neon violeta', '#9b6bff'],
];
export const POWERS = [
  { id: 'velocidade', nome: 'Supervelocidade', icon: '💨', key: '6', code: 'Digit6' },
  { id: 'salto', nome: 'Salto Impulsionado', icon: '⬆️', key: '7', code: 'Digit7' },
  { id: 'pulso', nome: 'Pulso de Energia', icon: '🔆', key: '8', code: 'Digit8' },
  { id: 'voo', nome: 'Voo / Pairar', icon: '🕊️', key: 'Voo', code: '' },
];
const STYLE_IDS = new Set(STYLES.map(s => s.id));
const FIN_IDS = new Set(FINISHES.map(s => s.id));
const ARMOR_IDS = new Set(ARMORS.map(s => s.id));
const HAIR_IDS = new Set(HAIRS.map(s => s.id));
const HCOL_IDS = new Set(HAIR_COLORS.map(s => s[0]));
const ACC_IDS = {}; for (const k in ACCESSORIES) ACC_IDS[k] = new Set(ACCESSORIES[k].opts.map(o => o[0]));
const HEX_RE = /^#[0-9a-f]{6}$/i;
const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const FIELDS = ['style', 'finish', 'base', 'detail', 'glasses', 'jacket', 'bag', 'cap', 'armor', 'helmet', 'hair', 'hairColor'];

export function defaultData() {
  return { style: 'original', finish: 'fosco', base: '#2d62d6', detail: '#f4f1ea', glasses: 'nenhum', jacket: 'nenhum', bag: 'nenhum', cap: 'nenhum', armor: 'nenhuma', helmet: true, hair: 'original', hairColor: 'castanho' };
}
function validField(f, v) {
  if (f === 'style') return typeof v === 'string' && STYLE_IDS.has(v);
  if (f === 'finish') return typeof v === 'string' && FIN_IDS.has(v);
  if (f === 'armor') return typeof v === 'string' && ARMOR_IDS.has(v);
  if (f === 'hair') return typeof v === 'string' && HAIR_IDS.has(v);
  if (f === 'hairColor') return typeof v === 'string' && HCOL_IDS.has(v);
  if (f === 'helmet') return typeof v === 'boolean';
  if (f === 'base' || f === 'detail') return typeof v === 'string' && HEX_RE.test(v);
  return typeof v === 'string' && !!ACC_IDS[f] && ACC_IDS[f].has(v);
}
function sanitize(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const d = defaultData();
  for (const k of Object.keys(raw)) {
    if (BAD_KEYS.has(k) || !FIELDS.includes(k) || !Object.prototype.hasOwnProperty.call(raw, k)) return null;
    if (!validField(k, raw[k])) return null;
    d[k] = (k === 'base' || k === 'detail') ? raw[k].toLowerCase() : raw[k];
  }
  return d;
}
function fnv(str) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, '0'); }
function sigOf(d) { return fnv('av591|' + FIELDS.map(f => String(d[f])).join(',')); }
const el = (tag, cls, txt, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (parent) parent.appendChild(e); return e; };

// ------------------------------------------------------------------ texturas procedurais (cache LRU + dispose)
const TEX_CACHE = new Map(); const TEX_MAX = 24;
let texMade = 0, texDisposed = 0, texClock = 0;
function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function shade(hex, k) { const c = new THREE.Color(hex); if (k >= 0) c.lerp(new THREE.Color(0xffffff), k); else c.multiplyScalar(1 + k); return '#' + c.getHexString(); }
function texGet(key, make) {
  const hit = TEX_CACHE.get(key);
  if (hit) { hit.used = ++texClock; return hit.tex; }
  const tex = make(); texMade++;
  TEX_CACHE.set(key, { tex, used: ++texClock });
  while (TEX_CACHE.size > TEX_MAX) {
    let oldK = null, oldU = Infinity;
    for (const [k, v] of TEX_CACHE) if (v.used < oldU && !v.keep) { oldU = v.used; oldK = k; }
    if (oldK == null) break;
    TEX_CACHE.get(oldK).tex.dispose(); TEX_CACHE.delete(oldK); texDisposed++;
  }
  return tex;
}
function canvas(S) { const c = document.createElement('canvas'); c.width = S; c.height = S; return c; }
function weave(g, S, kind, alpha) {
  const rnd = mulberry(77);
  g.save(); g.globalAlpha = alpha;
  if (kind === 'couro') {
    for (let i = 0; i < 2600; i++) { const x = rnd() * S, y = rnd() * S, r = 2 + rnd() * 5; g.strokeStyle = rnd() > 0.5 ? '#000' : '#fff'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 1.4); g.stroke(); }
  } else if (kind === 'cetim') {
    for (let i = 0; i < 7; i++) { const x = (i / 7) * S; const gr = g.createLinearGradient(x, 0, x + S / 7, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x, 0, S / 7, S); }
  } else {
    const step = kind === 'linho' ? 5 : 3;
    g.strokeStyle = '#000'; g.lineWidth = 1;
    for (let y = 0; y < S; y += step) { g.beginPath(); g.moveTo(0, y + (kind === 'linho' ? rnd() * 1.5 : 0)); g.lineTo(S, y); g.stroke(); }
    g.strokeStyle = '#fff';
    for (let x = 0; x < S; x += step) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (kind === 'linho' ? rnd() * 1.5 : 0), S); g.stroke(); }
  }
  g.restore();
}
function stitches(g, S, col) {
  g.save(); g.strokeStyle = col; g.lineWidth = 2; g.setLineDash([7, 6]);
  for (const x of [S * 0.08, S * 0.92]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, S); g.stroke(); }
  g.beginPath(); g.moveTo(0, S * 0.5); g.lineTo(S, S * 0.5); g.stroke();
  g.restore();
}
export function drawOutfit(g, S, style, base, detail, part) {
  const D = detail;
  g.fillStyle = style === 'minimal' ? shade(base, 0.55) : base; g.fillRect(0, 0, S, S);
  if (style === 'praia') {
    weave(g, S, 'linho', 0.16);
    const cols = [D, '#ff9f6b', '#ffd27a'];
    for (let i = 0; i < 6; i++) { g.fillStyle = cols[i % 3]; g.globalAlpha = 0.85; g.fillRect(0, S * (0.12 + i * 0.13), S, S * 0.035); }
    g.globalAlpha = 1;
    g.fillStyle = shade(D, 0.3); g.beginPath(); g.arc(S * 0.5, S * 0.3, S * 0.07, 0, Math.PI * 2); g.fill();
  } else if (style === 'street') {
    weave(g, S, 'algodao', 0.12);
    g.fillStyle = D;
    for (let i = 0; i < 5; i++) { const y = S * (0.18 + i * 0.15); g.beginPath(); g.moveTo(0, y); g.lineTo(S * 0.5, y + S * 0.07); g.lineTo(S, y); g.lineTo(S, y + S * 0.03); g.lineTo(S * 0.5, y + S * 0.1); g.lineTo(0, y + S * 0.03); g.closePath(); g.fill(); }
    g.fillStyle = shade(base, -0.35); g.fillRect(S * 0.36, S * 0.55, S * 0.28, S * 0.2);
    stitches(g, S, shade(D, -0.2));
  } else if (style === 'esportivo') {
    weave(g, S, 'tecnico', 0.14);
    for (const x of [S * 0.14, S * 0.8]) { g.fillStyle = D; g.fillRect(x, 0, S * 0.06, S); g.fillStyle = shade(D, -0.4); g.fillRect(x + S * 0.065, 0, S * 0.012, S); }
    g.strokeStyle = D; g.lineWidth = S * 0.02; g.beginPath(); g.moveTo(S * 0.3, S * 0.42); g.lineTo(S * 0.5, S * 0.34); g.lineTo(S * 0.7, S * 0.42); g.stroke();
  } else if (style === 'gala') {
    weave(g, S, 'cetim', 0.22);
    if (part === 'top') {
      g.fillStyle = shade(D, 0.1); g.beginPath(); g.moveTo(S * 0.36, 0); g.lineTo(S * 0.5, S * 0.42); g.lineTo(S * 0.64, 0); g.closePath(); g.fill();
      g.fillStyle = shade(base, -0.3); g.beginPath(); g.moveTo(S * 0.36, 0); g.lineTo(S * 0.47, S * 0.3); g.lineTo(S * 0.5, S * 0.42); g.lineTo(S * 0.4, S * 0.12); g.closePath(); g.fill();
      g.fillStyle = D; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(S * 0.5, S * (0.52 + i * 0.1), S * 0.012, 0, Math.PI * 2); g.fill(); }
    } else { g.fillStyle = D; g.fillRect(0, S * 0.04, S, S * 0.02); }
  } else if (style === 'couro') {
    g.fillStyle = shade(base, -0.25); g.fillRect(0, 0, S, S);
    weave(g, S, 'couro', 0.12);
    stitches(g, S, D);
    g.fillStyle = '#c9ced6'; for (let y = S * 0.05; y < S; y += S * 0.035) g.fillRect(S * 0.5 - 3, y, 6, S * 0.018);
  } else if (style === 'techwear') {
    weave(g, S, 'tecnico', 0.16);
    g.fillStyle = shade(base, -0.3); g.fillRect(0, S * 0.3, S, S * 0.12); g.fillRect(0, S * 0.7, S, S * 0.08);
    g.fillStyle = D; for (let x = S * 0.1; x < S; x += S * 0.16) { g.fillRect(x, S * 0.33, S * 0.05, S * 0.06); }
    g.strokeStyle = D; g.lineWidth = 3; g.strokeRect(S * 0.2, S * 0.48, S * 0.22, S * 0.16); g.strokeRect(S * 0.58, S * 0.48, S * 0.22, S * 0.16);
  } else if (style === 'minimal') {
    weave(g, S, 'algodao', 0.1);
    stitches(g, S, shade(base, -0.25));
    g.fillStyle = D; g.fillRect(S * 0.62, S * 0.2, S * 0.12, S * 0.1);
  } else if (style === 'cyber') {
    g.fillStyle = shade(base, -0.6); g.fillRect(0, 0, S, S);
    g.strokeStyle = D; g.lineWidth = 3; g.shadowColor = D; g.shadowBlur = 10;
    const rnd = mulberry(2088);
    for (let i = 0; i < 26; i++) { let x = Math.floor(rnd() * 16) * S / 16, y = Math.floor(rnd() * 16) * S / 16; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { if (rnd() > 0.5) x += (rnd() > 0.5 ? 1 : -1) * S / 16 * 2; else y += (rnd() > 0.5 ? 1 : -1) * S / 16 * 2; g.lineTo(x, y); } g.stroke(); g.fillStyle = D; g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill(); }
    g.shadowBlur = 0;
  }
}
function outfitTex(style, base, detail, part, size) {
  const S = size || 512;
  return texGet(['o', S, style, base, detail, part].join('|'), () => { const c = canvas(S); drawOutfit(c.getContext('2d'), S, style, base, detail, part); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; });
}
function fabricBump() {
  return texGet('bump', () => { const c = canvas(256); const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); weave(g, 256, 'algodao', 0.5); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); return t; });
}
function hairTex(hex, neon) {
  return texGet('hair|' + hex + '|' + (neon || ''), () => {
    const S = 512, c = canvas(S), g = c.getContext('2d');
    g.fillStyle = hex; g.fillRect(0, 0, S, S);
    const rnd = mulberry(5);
    for (let i = 0; i < 900; i++) { const x = rnd() * S; g.strokeStyle = rnd() > 0.45 ? shade(hex, 0.28) : shade(hex, -0.35); g.globalAlpha = 0.35 + rnd() * 0.4; g.lineWidth = 1 + rnd() * 1.5; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, S * 0.3, x - 6, S * 0.7, x + 2, S); g.stroke(); }
    g.globalAlpha = 1;
    // brilho anisotrópico simulado: faixa clara horizontal
    const gr = g.createLinearGradient(0, S * 0.18, 0, S * 0.42); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.28)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
    if (neon) { g.strokeStyle = neon; g.shadowColor = neon; g.shadowBlur = 12; g.lineWidth = 5; for (let x = 20; x < S; x += 64) { g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 10, S * 0.4, x - 10, S * 0.7, x, S); g.stroke(); } g.shadowBlur = 0; }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  });
}
function signTex(title, sub) {
  return texGet('sign|' + title, () => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, '#2b2230'); gr.addColorStop(1, '#3d2c3a'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
    g.strokeStyle = '#f3c6d8'; g.lineWidth = 10; g.strokeRect(14, 14, 996, 228);
    g.textAlign = 'center'; g.fillStyle = '#ffe3ef'; g.shadowColor = '#ff7fb5'; g.shadowBlur = 24; g.font = 'bold 92px system-ui, sans-serif'; g.fillText(title, 512, 120);
    g.shadowBlur = 10; g.fillStyle = '#9ff3ff'; g.font = '600 52px system-ui, sans-serif'; g.fillText(sub, 512, 200);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  });
}

// ------------------------------------------------------------------ utilidades de malha
const mk = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; return o; };
function ensureUV(geo) {
  if (geo.getAttribute('uv')) return;
  geo.computeBoundingBox(); const bb = geo.boundingBox, p = geo.getAttribute('position');
  const sx = Math.max(1e-5, bb.max.x - bb.min.x), sy = Math.max(1e-5, bb.max.y - bb.min.y), sz = Math.max(1e-5, bb.max.z - bb.min.z);
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    // projeção cilíndrica simples em volta do corpo
    const u = (Math.atan2(x - (bb.min.x + bb.max.x) / 2, z - (bb.min.z + bb.max.z) / 2) / (Math.PI * 2)) + 0.5;
    uv[i * 2] = u; uv[i * 2 + 1] = (y - bb.min.y) / sy;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  void sx; void sz;
}
function disposeTree(o) { o.traverse(n => { if (n.isMesh) { if (n.geometry) n.geometry.dispose(); } }); if (o.parent) o.parent.remove(o); }

// ------------------------------------------------------------------ módulo
export class Avatar591 {
  constructor(G) {
    this.G = G;
    this.isNeon = !!(G.isNeon || (G.SAVE_KEY && String(G.SAVE_KEY).startsWith('nd-')) || /neon/i.test(document.title || ''));
    this.storeKey = this.isNeon ? 'nd-avatar591-v1' : 'mbd-avatar591-v1';
    this.accent = this.isNeon ? '#29f0ff' : '#e08bb0';
    this.data = defaultData(); this.rejected = 0;
    this.open = false; this.mode = 'estilo'; this.tab = 'roupas'; this.from = null;
    this.stats = { opens: 0, salonOpens: 0, styles: 0, armors: 0, hairs: 0, powers: { velocidade: 0, salto: 0, pulso: 0, voo: 0 } };
    this._model = null; this._avatarId = null; this._clothNodes = []; this._armorNodes = []; this._hairNodes = []; this._armorParts = null;
    this._origMats = new Map(); this._clothMats = [];
    this.speedOn = false; this.flying = false; this._trail = []; this._pulse = null; this._pulseT = 0; this._climb = 0;
    this._camAngle = 0.2; this._tick = 0; this._blink = 0; this._nextBlink = 2.5; this.blinks = 0; this._breath = 0;
    this._load();
    this._css(); this._buildUI(); this._buildHud();
    this._buildSalon();
    this._keys();
    G.avatar591 = this;
  }

  // ------------------------------------------------------------- persistência validada
  _load() {
    this.data = defaultData();
    let raw = null;
    try { raw = localStorage.getItem(this.storeKey); } catch (e) { return false; }
    if (!raw) return true;
    try {
      if (raw.length > 4000) throw new Error('grande');
      const p = JSON.parse(raw);
      if (!p || typeof p !== 'object' || Array.isArray(p) || p.v !== 1 || typeof p.sig !== 'string') throw new Error('formato');
      for (const k of Object.keys(p)) if (BAD_KEYS.has(k) || !['v', 'd', 'sig'].includes(k)) throw new Error('chave');
      const d = sanitize(p.d);
      if (!d || p.sig !== sigOf(d)) throw new Error('dados');
      this.data = d; return true;
    } catch (e) { this.rejected++; this.data = defaultData(); this._save(); return false; }
  }
  _save() { try { localStorage.setItem(this.storeKey, JSON.stringify({ v: 1, d: this.data, sig: sigOf(this.data) })); } catch (e) { } }
  reloadFromStorage() { const ok = this._load(); this._applyAll(true); if (this.open) this._render(); return ok; }
  setField(f, v) {
    if (!FIELDS.includes(f) || BAD_KEYS.has(f) || !validField(f, v)) return false;
    this.data[f] = (f === 'base' || f === 'detail') ? v.toLowerCase() : v;
    this._save();
    if (f === 'style') this.stats.styles++;
    if (f === 'armor') { this.stats.armors++; if (v === 'nenhuma') this._stopPowers(); }
    if (f === 'hair' || f === 'hairColor') this.stats.hairs++;
    this._applyAll(true);
    if (this.open) this._render();
    return true;
  }
  armorOn() { return this.data.armor !== 'nenhuma'; }

  // ------------------------------------------------------------- avatar: roupas, acessórios, armadura, cabelo
  _heroModel() { const h = this.G.hero; return h && h.rig && h.rig.model ? h.rig.model : null; }
  _k() { const h = this.G.hero; return ((h && h.def && h.def.height) || 1.7) / 1.7; }
  _setupModel(model) {
    this._clearNodes(this._clothNodes); this._clearNodes(this._armorNodes); this._clearNodes(this._hairNodes);
    this._model = model; this._avatarId = this.G.hero.id;
    this._origMats = new Map();
    model.traverse(o => { if (o.isMesh && o.material && !o.userData.av591) { for (const m of [].concat(o.material)) if (!this._origMats.has(m)) this._origMats.set(m, { map: m.map, color: m.color ? m.color.getHex() : null, roughness: m.roughness, metalness: m.metalness }); } });
    this._applyAll(true);
  }
  _clearNodes(list) { for (const n of list) disposeTree(n); list.length = 0; }
  _applyAll(force) {
    const model = this._model; if (!model || model !== this._model) return;
    this._applyClothes(model);
    this._applyHair(model);
    this._applyArmor(model);
  }
  _restoreMats() {
    for (const [m, o] of this._origMats) { m.map = o.map; if (o.color != null && m.color) m.color.setHex(o.color); m.roughness = o.roughness; m.metalness = o.metalness; m.emissive && m.emissive.setHex(0x000000); m.needsUpdate = true; }
  }
  _applyClothes(model) {
    this._restoreMats();
    for (const m of this._clothMats) m.dispose(); this._clothMats = [];
    this._clearNodes(this._clothNodes);
    const d = this.data, k = this._k();
    const armored = this.armorOn();
    if (d.style !== 'original' && !armored) {
      const fin = FINISHES.find(f => f.id === d.finish) || FINISHES[0];
      const hi = this.G.qualityLevel === 'low' || (this.G.Q && this.G.Q.level === 'low') ? 512 : 1024;
      model.traverse(o => {
        if (!o.isMesh || !o.material || o.userData.av591) return;
        const mats = [].concat(o.material);
        let changed = false;
        const nm = mats.map(m => {
          const n = m.name || '';
          if (n !== 'Shirt' && n !== 'Pants' && n !== 'Socks') return m;
          if (!o.geometry.userData.av591uv) { o.geometry = o.geometry.clone(); ensureUV(o.geometry); o.geometry.userData.av591uv = true; }
          const part = n === 'Shirt' ? 'top' : 'bottom';
          const c = new THREE.MeshPhysicalMaterial({ map: outfitTex(d.style, d.base, d.detail, part, hi), roughness: fin.r, metalness: fin.m, sheen: fin.sheen || 0, sheenRoughness: 0.6, clearcoat: fin.id === 'couro' ? 0.35 : 0.05 });
          c.name = n; c.bumpMap = fabricBump(); c.bumpScale = 0.004;
          if (fin.glow) { c.emissive = new THREE.Color(d.detail); c.emissiveMap = c.map; c.emissiveIntensity = 0.55; }
          this._clothMats.push(c); changed = true; return c;
        });
        if (changed) o.material = Array.isArray(o.material) ? nm : nm[0];
      });
    }
    if (armored) return;
    const acc = new THREE.Color(d.detail), base = new THREE.Color(d.base);
    const accMat = new THREE.MeshStandardMaterial({ color: acc, roughness: 0.5, metalness: 0.2 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.35, metalness: 0.3 });
    const put = (bone, obj, off) => { obj.userData.av591 = true; obj.traverse(n => { n.userData.av591 = true; }); attach(model, bone, obj, off, k); this._clothNodes.push(obj); };
    if (d.glasses !== 'nenhum') {
      const g = new THREE.Group();
      const lensMat = new THREE.MeshPhysicalMaterial({ color: d.glasses === 'esportivo' ? 0x29c7ff : 0x2a2320, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.78, clearcoat: 1 });
      for (const s of [-1, 1]) {
        if (d.glasses === 'esportivo') g.add(mk(new THREE.BoxGeometry(0.062, 0.03, 0.012), lensMat, s * 0.036, 0, 0, 0, 0, s * 0.05));
        else g.add(mk(new THREE.TorusGeometry(0.027, 0.0045, 6, 18), darkMat, s * 0.036, 0, 0));
        if (d.glasses !== 'esportivo') g.add(mk(new THREE.CircleGeometry(0.025, 18), lensMat, s * 0.036, 0, 0.001));
        g.add(mk(new THREE.BoxGeometry(0.07, 0.005, 0.005), darkMat, s * 0.075, 0.012, -0.035, 0, s * 1.25, 0));
      }
      g.add(mk(new THREE.BoxGeometry(0.018, 0.005, 0.005), darkMat, 0, 0.004, 0.002));
      put('Head', g, [0, 0.106, 0.128]);
    }
    if (d.jacket !== 'nenhum') {
      const jm = new THREE.MeshPhysicalMaterial({ color: base, roughness: d.jacket === 'jaqueta' ? 0.42 : 0.8, metalness: 0.05, clearcoat: d.jacket === 'jaqueta' ? 0.3 : 0, sheen: 0.3 });
      const g = new THREE.Group();
      if (d.jacket === 'jaqueta') {
        for (const s of [-1, 1]) g.add(mk(new THREE.BoxGeometry(0.075, 0.34, 0.2), jm, s * 0.085, -0.02, 0.0));
        g.add(mk(new THREE.BoxGeometry(0.25, 0.34, 0.05), jm, 0, -0.02, -0.085));
        for (const s of [-1, 1]) g.add(mk(new THREE.BoxGeometry(0.06, 0.05, 0.2), accMat, s * 0.085, 0.15, 0.0));
      } else {
        for (const s of [-1, 1]) g.add(mk(new THREE.BoxGeometry(0.07, 0.28, 0.19), jm, s * 0.08, 0.0, 0.0));
        g.add(mk(new THREE.BoxGeometry(0.24, 0.28, 0.04), jm, 0, 0.0, -0.085));
        g.add(mk(new THREE.BoxGeometry(0.2, 0.025, 0.2), accMat, 0, -0.1, 0.0));
      }
      put('Torso', g, [0, 0.0, 0]);
    }
    if (d.bag === 'mochila') {
      const bm = new THREE.MeshStandardMaterial({ color: shade(d.base, -0.35), roughness: 0.7 });
      const g = new THREE.Group();
      g.add(mk(new THREE.BoxGeometry(0.24, 0.3, 0.12), bm, 0, 0, 0));
      g.add(mk(new THREE.BoxGeometry(0.2, 0.12, 0.05), accMat, 0, -0.06, -0.08));
      g.add(mk(new THREE.BoxGeometry(0.16, 0.012, 0.125), new THREE.MeshStandardMaterial({ color: 0x39e6ff, emissive: 0x39e6ff, emissiveIntensity: 1.2 }), 0, 0.08, -0.002));
      for (const s of [-1, 1]) g.add(mk(new THREE.BoxGeometry(0.03, 0.3, 0.02), darkMat, s * 0.08, 0.0, 0.13));
      put('Torso', g, [0, 0.02, -0.17]);
    }
    if (d.cap !== 'nenhum') {
      const cm = new THREE.MeshStandardMaterial({ color: base, roughness: 0.8 });
      const g = new THREE.Group();
      if (d.cap === 'bone') {
        g.add(mk(new THREE.SphereGeometry(0.125, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), cm, 0, 0, 0));
        g.add(mk(new THREE.CylinderGeometry(0.12, 0.13, 0.012, 18, 1, false, -Math.PI * 0.35, Math.PI * 0.7), accMat, 0, 0.0, 0.07, 0.12, 0, 0));
        g.add(mk(new THREE.SphereGeometry(0.012, 8, 6), accMat, 0, 0.125, 0));
      } else {
        g.add(mk(new THREE.CylinderGeometry(0.124, 0.124, 0.035, 20, 1, true), cm, 0, 0, 0));
        const vm = new THREE.MeshPhysicalMaterial({ color: acc, roughness: 0.1, transparent: true, opacity: 0.7, clearcoat: 1 });
        g.add(mk(new THREE.CylinderGeometry(0.135, 0.14, 0.012, 20, 1, false, -Math.PI * 0.4, Math.PI * 0.8), vm, 0, -0.012, 0.06, 0.2, 0, 0));
      }
      put('Head', g, [0, 0.2, -0.005]);
    }
  }

  _hairColorInfo() {
    const c = HAIR_COLORS.find(h => h[0] === this.data.hairColor) || HAIR_COLORS[1];
    const neon = c[0].startsWith('neon-');
    return { hex: neon ? '#2a1d22' : c[2], neon: neon ? c[2] : null };
  }
  _applyHair(model) {
    this._clearNodes(this._hairNodes);
    const d = this.data, k = this._k();
    const custom = d.hair !== 'original';
    const ci = this._hairColorInfo();
    // materiais originais do cabelo
    const hairMeshes = [];
    model.traverse(o => { if (o.isMesh && o.material && !o.userData.av591) for (const m of [].concat(o.material)) if (/^hair/i.test(m.name || '')) hairMeshes.push([o, m]); });
    for (const [o, m] of hairMeshes) {
      if (custom) { if (o.userData.av591HairVis == null) o.userData.av591HairVis = o.visible; o.visible = false; }
      else {
        if (o.userData.av591HairVis != null) { o.visible = o.userData.av591HairVis; o.userData.av591HairVis = null; }
        if (d.hairColor !== 'castanho' || m.userData.av591Tinted) { m.map = hairTex(ci.hex, ci.neon); if (m.color) m.color.setHex(0xffffff); m.userData.av591Tinted = d.hairColor !== 'castanho'; if (ci.neon) { m.emissive = new THREE.Color(ci.neon); m.emissiveIntensity = 0.25; } else if (m.emissive) m.emissive.setHex(0); m.roughness = 0.38; m.needsUpdate = true; }
      }
    }
    // realismo: detalhes de cabelo do armaduras519 acompanham a cor
    model.traverse(o => { if (o.userData && o.userData.av591) return; });
    if (!custom) return;
    const hm = new THREE.MeshPhysicalMaterial({ map: hairTex(ci.hex, ci.neon), roughness: 0.36, metalness: 0.05, sheen: 0.8, sheenColor: new THREE.Color(ci.neon || shade(ci.hex, 0.5)), sheenRoughness: 0.4 });
    if (ci.neon) { hm.emissive = new THREE.Color(ci.neon); hm.emissiveIntensity = 0.18; }
    const g = new THREE.Group();
    const cap = (r, y, z, sy = 1) => { const m = mk(new THREE.SphereGeometry(r, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), hm, 0, y, z); m.scale.set(1.02, sy, 1.06); return m; };
    const strand = (r, len, x, y, z, rx = 0, rz = 0) => mk(new THREE.CapsuleGeometry(r, len, 4, 10), hm, x, y, z, rx, 0, rz);
    const id = d.hair;
    if (id === 'curto') { g.add(cap(0.122, 0.15, -0.008, 0.95)); }
    else if (id === 'degrade') { g.add(cap(0.118, 0.15, -0.008, 0.8)); g.add(mk(new THREE.SphereGeometry(0.1, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), hm, 0, 0.2, -0.005)); g.children[1].scale.set(1, 0.55, 1.05); }
    else if (id === 'topete') { g.add(cap(0.12, 0.15, -0.008, 0.95)); const t = mk(new THREE.SphereGeometry(0.075, 16, 10), hm, 0, 0.235, 0.06); t.scale.set(1.25, 0.55, 0.9); t.rotation.x = -0.35; g.add(t); }
    else if (id === 'longo') { g.add(cap(0.124, 0.15, -0.01, 1)); g.add(strand(0.05, 0.3, 0, 0.0, -0.1, 0.08, 0)); for (const s of [-1, 1]) g.add(strand(0.03, 0.28, s * 0.1, 0.0, -0.02, 0, s * 0.05)); g.add(mk(new THREE.SphereGeometry(0.118, 16, 10, Math.PI, Math.PI, 0, Math.PI * 0.62), hm, 0, 0.15, -0.012)); }
    else if (id === 'ondulado') {
      g.add(cap(0.126, 0.15, -0.01, 1.02));
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const w = mk(new THREE.SphereGeometry(0.04, 10, 8), hm, s * 0.105, 0.08 - i * 0.075, -0.02 + (i % 2) * 0.03); w.scale.set(0.8, 1.25, 0.9); g.add(w); }
      for (let i = 0; i < 3; i++) { const w = mk(new THREE.SphereGeometry(0.05, 10, 8), hm, (i - 1) * 0.06, -0.12 - (i % 2) * 0.02, -0.1); w.scale.set(0.9, 1.3, 0.8); g.add(w); }
    } else if (id === 'rabo') { g.add(cap(0.122, 0.15, -0.008, 0.98)); g.add(mk(new THREE.SphereGeometry(0.045, 12, 8), hm, 0, 0.17, -0.12)); const p = strand(0.035, 0.26, 0, 0.02, -0.16, 0.25, 0); g.add(p); }
    else if (id === 'trancas') {
      g.add(cap(0.122, 0.15, -0.008, 0.98));
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) g.add(mk(new THREE.SphereGeometry(0.024, 8, 6), i % 2 && ci.neon ? new THREE.MeshStandardMaterial({ color: ci.neon, emissive: ci.neon, emissiveIntensity: 0.5 }) : hm, s * 0.105, 0.1 - i * 0.055, -0.03 - (i % 2) * 0.012));
      for (let j = -2; j <= 2; j++) for (let i = 0; i < 4; i++) g.add(mk(new THREE.SphereGeometry(0.02, 8, 6), hm, j * 0.04, 0.08 - i * 0.05, -0.115));
    } else if (id === 'moicano') {
      g.add(cap(0.116, 0.15, -0.008, 0.72));
      for (let i = 0; i < 6; i++) { const f = mk(new THREE.ConeGeometry(0.028, 0.11 - Math.abs(i - 2) * 0.012, 6), hm, 0, 0.25, 0.08 - i * 0.045, -0.25); f.scale.x = 0.55; g.add(f); }
      if (ci.neon) g.add(mk(new THREE.BoxGeometry(0.012, 0.012, 0.26), new THREE.MeshStandardMaterial({ color: ci.neon, emissive: ci.neon, emissiveIntensity: 1.4 }), 0, 0.2, -0.03));
    }
    g.userData.av591 = true; g.traverse(n => { n.userData.av591 = true; });
    attach(model, 'Head', g, [0, 0, 0], k);
    this._hairNodes.push(g);
  }

  _applyArmor(model) {
    this._clearNodes(this._armorNodes); this._armorParts = null;
    const hud = this.hud; if (hud) hud.hidden = !this.armorOn() || this.open;
    if (!this.armorOn()) { this._stopPowers(); return; }
    const A = ARMORS.find(a => a.id === this.data.armor); if (!A) return;
    const k = this._k();
    const prim = new THREE.MeshPhysicalMaterial({ color: A.primary, metalness: A.metal, roughness: A.rough, clearcoat: 0.6, clearcoatRoughness: 0.2 });
    const sec = new THREE.MeshPhysicalMaterial({ color: A.secondary, metalness: Math.min(1, A.metal + 0.05), roughness: Math.max(0.08, A.rough - 0.05), clearcoat: 0.5 });
    const dark = new THREE.MeshStandardMaterial({ color: A.dark, metalness: 0.6, roughness: 0.5 });
    const glow = new THREE.MeshStandardMaterial({ color: A.glow, emissive: A.glow, emissiveIntensity: 2.2, metalness: 0.2, roughness: 0.3 });
    const put = (bone, obj, off) => { obj.userData.av591 = true; obj.traverse(n => { n.userData.av591 = true; }); attach(model, bone, obj, off, k); this._armorNodes.push(obj); return obj; };
    // peitoral com núcleo luminoso
    const chest = new THREE.Group();
    chest.add(mk(new THREE.BoxGeometry(0.31, 0.3, 0.22), prim, 0, 0.0, 0.0));
    chest.add(mk(new THREE.BoxGeometry(0.33, 0.05, 0.235), sec, 0, 0.13, 0.0));
    chest.add(mk(new THREE.BoxGeometry(0.2, 0.16, 0.02), dark, 0, 0.0, 0.112));
    const core = mk(new THREE.CylinderGeometry(0.045, 0.045, 0.025, 20), glow, 0, 0.01, 0.125, Math.PI / 2, 0, 0); chest.add(core);
    chest.add(mk(new THREE.TorusGeometry(0.058, 0.008, 8, 24), sec, 0, 0.01, 0.124));
    for (const s of [-1, 1]) chest.add(mk(new THREE.BoxGeometry(0.012, 0.2, 0.012), glow, s * 0.11, -0.02, 0.112));
    put('Torso', chest, [0, 0.02, 0]);
    // abdômen
    const abd = new THREE.Group(); abd.add(mk(new THREE.BoxGeometry(0.26, 0.14, 0.19), dark, 0, 0, 0)); for (let i = 0; i < 2; i++) abd.add(mk(new THREE.BoxGeometry(0.22, 0.03, 0.02), sec, 0, 0.03 - i * 0.05, 0.095));
    put('Abdomen', abd, [0, 0, 0]);
    // costas: placa + propulsores
    const back = new THREE.Group(); const jets = [];
    back.add(mk(new THREE.BoxGeometry(0.22, 0.24, 0.06), sec, 0, 0.02, 0));
    for (const s of [-1, 1]) {
      back.add(mk(new THREE.CylinderGeometry(0.04, 0.05, 0.16, 14), prim, s * 0.075, 0.0, -0.06));
      const fl = mk(new THREE.ConeGeometry(0.035, 0.22, 12), new THREE.MeshBasicMaterial({ color: A.glow, transparent: true, opacity: 0.85 }), s * 0.075, -0.18, -0.06, Math.PI, 0, 0); fl.visible = false; back.add(fl); jets.push(fl);
    }
    put('Torso', back, [0, 0.02, -0.15]);
    // ombreiras imponentes
    for (const s of [-1, 1]) {
      const sh = new THREE.Group();
      const dome = mk(new THREE.SphereGeometry(0.1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), prim, 0, 0, 0); dome.scale.set(1.15, 0.8, 1.1); sh.add(dome);
      sh.add(mk(new THREE.TorusGeometry(0.1, 0.012, 6, 20), sec, 0, -0.01, 0, Math.PI / 2, 0, 0));
      sh.add(mk(new THREE.BoxGeometry(0.08, 0.012, 0.012), glow, 0, 0.035, 0.07));
      put(s < 0 ? 'UpperArmL' : 'UpperArmR', sh, [s * 0.03, 0.06, 0]);
      // antebraços
      const fa = new THREE.Group(); fa.add(mk(new THREE.CylinderGeometry(0.052, 0.045, 0.2, 12), prim, 0, 0, 0)); fa.add(mk(new THREE.BoxGeometry(0.012, 0.14, 0.012), glow, 0, 0, 0.05));
      put(s < 0 ? 'LowerArmL' : 'LowerArmR', fa, [0, -0.12, 0]);
      // coxas e botas
      const th = new THREE.Group(); th.add(mk(new THREE.CylinderGeometry(0.075, 0.068, 0.26, 12), sec, 0, 0, 0));
      put(s < 0 ? 'UpperLegL' : 'UpperLegR', th, [0, -0.17, 0]);
      const bt = new THREE.Group(); bt.add(mk(new THREE.CylinderGeometry(0.066, 0.06, 0.3, 12), prim, 0, 0, 0)); bt.add(mk(new THREE.BoxGeometry(0.07, 0.05, 0.16), sec, 0, -0.14, 0.04));
      bt.add(mk(new THREE.TorusGeometry(0.064, 0.008, 6, 18), glow, 0, 0.1, 0, Math.PI / 2, 0, 0));
      const bj = mk(new THREE.ConeGeometry(0.04, 0.2, 12), new THREE.MeshBasicMaterial({ color: A.glow, transparent: true, opacity: 0.85 }), 0, -0.24, -0.02, Math.PI, 0, 0); bj.visible = false; bt.add(bj); jets.push(bj);
      put(s < 0 ? 'LowerLegL' : 'LowerLegR', bt, [0, -0.2, 0]);
    }
    // capacete / visor removível
    let helmet = null;
    if (this.data.helmet) {
      helmet = new THREE.Group();
      const shell = mk(new THREE.SphereGeometry(0.14, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), prim, 0, 0.15, -0.005); shell.scale.set(1.02, 1.05, 1.08); helmet.add(shell);
      for (const s of [-1, 1]) helmet.add(mk(new THREE.BoxGeometry(0.03, 0.16, 0.17), prim, s * 0.125, 0.07, -0.005));
      helmet.add(mk(new THREE.SphereGeometry(0.13, 20, 12, Math.PI, Math.PI, 0, Math.PI * 0.62), prim, 0, 0.15, -0.005));
      const visor = mk(new THREE.SphereGeometry(0.128, 20, 12, Math.PI * 0.18, Math.PI * 0.64, Math.PI * 0.3, Math.PI * 0.26), new THREE.MeshPhysicalMaterial({ color: A.glow, emissive: A.glow, emissiveIntensity: 0.9, metalness: 0.6, roughness: 0.08, clearcoat: 1, side: THREE.DoubleSide }), 0, 0.15, -0.005);
      helmet.add(visor);
      helmet.add(mk(new THREE.BoxGeometry(0.03, 0.1, 0.02), sec, 0, 0.27, 0.02));
      put('Head', helmet, [0, 0, 0]);
    }
    this._armorParts = { core, jets, glow: A.glow, helmet };
  }

  // ------------------------------------------------------------- poderes
  _stopPowers() { this.speedOn = false; if (this.flying) this._land(); this._syncHud(); }
  _toast(m, t) { const ui = this.G.ui; if (ui && ui.toast) ui.toast(m, t || 1800); }
  usePower(id) {
    const G = this.G, p = G.player;
    if (!this.armorOn()) { this._toast('🛡️ Vista uma exo-armadura no Estúdio de Estilo 3D para usar os poderes.', 2200); return false; }
    if (!p || p.vehicle) { this._toast('Saia do veículo para usar os poderes da armadura.', 1800); return false; }
    if (this.open) return false;
    if (id === 'velocidade') { this.speedOn = !this.speedOn; this.stats.powers.velocidade++; this._toast(this.speedOn ? '💨 Supervelocidade ativada!' : '💨 Supervelocidade desligada.', 1400); }
    else if (id === 'salto') {
      this.stats.powers.salto++;
      p.vy = 11.5; p.grounded = false; p.jumpT = 0; this._climb = 0.55;
      this._toast('⬆️ Salto impulsionado!', 1000);
    } else if (id === 'pulso') { this.stats.powers.pulso++; this._startPulse(); this._toast('🔆 Pulso de energia!', 1000); }
    else if (id === 'voo') {
      this.stats.powers.voo++;
      if (this.flying) { this._land(); this._toast('🕊️ Pouso suave.', 1200); }
      else { if (G.jet && G.jet.on) { try { G.jet.toggle(); } catch (e) { } } this.flying = true; this._flyY = Math.max(p.y, surfaceY(p.x, p.z)) + 0.2; p.grounded = false; p.vy = 0; this._toast('🕊️ Voo suave ativado: Espaço sobe, C ou Ctrl desce. Toque de novo para pousar.', 2600); }
    }
    this._syncHud();
    return true;
  }
  _land() { this.flying = false; this._descending = false; }
  _startPulse() {
    const A = ARMORS.find(a => a.id === this.data.armor) || ARMORS[1];
    if (!this._pulse) {
      const grp = new THREE.Group();
      const m1 = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 48), new THREE.MeshBasicMaterial({ color: A.glow, transparent: true, opacity: 0.9, depthWrite: false })); m1.rotation.x = Math.PI / 2; grp.add(m1);
      const m2 = new THREE.Mesh(new THREE.RingGeometry(0.2, 1, 48), new THREE.MeshBasicMaterial({ color: A.glow, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })); m2.rotation.x = -Math.PI / 2; m2.position.y = 0.05; grp.add(m2);
      const m3 = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), new THREE.MeshBasicMaterial({ color: A.glow, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.BackSide })); grp.add(m3);
      grp.name = 'av591_pulso'; this.G.hero.g.parent.add(grp); this._pulse = grp;
    }
    this._pulse.children[0].material.color.setHex(A.glow); this._pulse.children[1].material.color.setHex(A.glow); this._pulse.children[2].material.color.setHex(A.glow);
    this._pulseT = 1.2; this._pulse.visible = true;
  }
  _powers(dt, t) {
    const G = this.G, p = G.player; if (!p) return;
    const onFoot = !p.vehicle;
    if (!this.armorOn() || !onFoot) { if (this.flying) this._land(); if (this.hud) this.hud.hidden = true; }
    else if (this.hud) this.hud.hidden = this.open;
    // supervelocidade
    if (this.speedOn && this.armorOn() && onFoot) {
      const sp = Math.hypot(p.vx || 0, p.vz || 0);
      if (sp > 0.5 && sp < 13.5) { const f = Math.min(13.5 / sp, 1 + dt * 6); p.vx *= f; p.vz *= f; }
      this._trailT = (this._trailT || 0) + dt;
      if (this._trailT > 0.05 && sp > 1) { this._trailT = 0; this._spawnTrail(); }
    }
    for (let i = this._trail.length - 1; i >= 0; i--) { const tr = this._trail[i]; tr.life -= dt; tr.m.material.opacity = Math.max(0, tr.life / 0.5) * 0.6; tr.m.scale.multiplyScalar(1 + dt * 0.8); if (tr.life <= 0) { tr.m.parent && tr.m.parent.remove(tr.m); tr.m.geometry.dispose(); tr.m.material.dispose(); this._trail.splice(i, 1); } }
    // salto / escalada: impulso extra enquanto sobe e, encostado em obstáculo, sobe suave
    if (this._climb > 0 && onFoot) {
      this._climb -= dt;
      if (p.vy > 0) p.vy += 6 * dt;
    }
    // voo / pairar
    if (this.flying && onFoot) {
      const gy = surfaceY(p.x, p.z);
      const up = this._keysDown.has('Space') || this._touchUp;
      const down = this._keysDown.has('ControlLeft') || this._keysDown.has('ControlRight') || this._keysDown.has('KeyC') || this._touchDown;
      const target = gy + 4.5;
      if (up) this._flyY += 5 * dt; else if (down) this._flyY -= 5 * dt; else this._flyY += (Math.max(this._flyY, target) - this._flyY) * Math.min(1, dt * 2);
      this._flyY = Math.min(gy + 60, this._flyY);
      if (this._flyY <= gy + 0.05 && down) { this._land(); p.y = gy; p.vy = 0; p.grounded = true; }
      else { this._flyY = Math.max(this._flyY, gy + 0.6); p.y += (this._flyY - p.y) * Math.min(1, dt * 8); p.vy = 0; p.grounded = false; }
    }
    // propulsores visíveis
    if (this._armorParts) {
      const show = this.flying || this._climb > 0 || (this.speedOn && Math.hypot(p.vx || 0, p.vz || 0) > 4);
      for (const j of this._armorParts.jets) { j.visible = !!show && onFoot; if (show) j.scale.set(1, 0.8 + Math.sin(t * 40) * 0.2, 1); }
      if (this._armorParts.core) this._armorParts.core.material.emissiveIntensity = 2.0 + Math.sin(t * 4) * 0.5;
    }
    // pulso
    if (this._pulse && this._pulseT > 0) {
      this._pulseT -= dt; const u = 1 - Math.max(0, this._pulseT) / 1.2; const r = 0.4 + u * 6;
      this._pulse.position.set(p.x, p.y + 0.1, p.z);
      this._pulse.children[0].scale.setScalar(r); this._pulse.children[1].scale.setScalar(r); this._pulse.children[2].scale.setScalar(0.3 + u * 2.2);
      this._pulse.children[0].material.opacity = 0.9 * (1 - u); this._pulse.children[1].material.opacity = 0.28 * (1 - u); this._pulse.children[2].material.opacity = 0.12 * (1 - u);
      if (this._pulseT <= 0) this._pulse.visible = false;
    }
  }
  _spawnTrail() {
    const p = this.G.player; const A = ARMORS.find(a => a.id === this.data.armor) || ARMORS[1];
    if (this._trail.length > 18) return;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: A.glow, transparent: true, opacity: 0.6, depthWrite: false }));
    m.position.set(p.x, p.y + 0.9, p.z); m.scale.set(1, 1.8, 1); this.G.hero.g.parent.add(m); this._trail.push({ m, life: 0.5 });
  }

  // ------------------------------------------------------------- Salão de Cabeleireiro 3D
  _buildSalon() {
    const G = this.G;
    const cands = this.isNeon ? [[318, -186], [318, -210], [300, 205], [230, -100]] : [[318, -186], [318, -210], [300, 205], [230, -100]];
    let spot = null;
    for (const [x, z] of cands) { if (this._spotFree(x, z)) { spot = { x, z }; break; } }
    if (!spot) spot = { x: cands[0][0], z: cands[0][1] };
    this.salon = { x: spot.x, z: spot.z, y: surfaceY(spot.x, spot.z), w: 8, d: 7 };
    const S = this.salon;
    const g = new THREE.Group(); g.name = 'av591_salao'; g.position.set(S.x, S.y, S.z); G.hero.g.parent.add(g); this.salonGroup = g;
    const wall = new THREE.MeshStandardMaterial({ color: 0xf6e6ec, roughness: 0.8 });
    const trim = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.8, roughness: 0.3 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x2a2630, roughness: 0.6 });
    const floor = new THREE.MeshStandardMaterial({ color: 0xfaf7f2, roughness: 0.35 });
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xbfefff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.28, clearcoat: 1 });
    const W = S.w, D = S.d, H = 4.2;
    g.add(mk(new THREE.BoxGeometry(W, 0.12, D), floor, 0, 0.06, 0));
    g.add(mk(new THREE.BoxGeometry(W, H, 0.25), wall, 0, H / 2, -D / 2));
    for (const s of [-1, 1]) g.add(mk(new THREE.BoxGeometry(0.25, H, D), wall, s * W / 2, H / 2, 0));
    // fachada frontal com vitrine e porta aberta ao centro
    for (const s of [-1, 1]) {
      g.add(mk(new THREE.BoxGeometry(2.6, H, 0.2), wall, s * 2.7, H / 2, D / 2));
      g.add(mk(new THREE.BoxGeometry(2.2, 2.0, 0.06), glass, s * 2.7, 1.9, D / 2 + 0.1));
      g.add(mk(new THREE.BoxGeometry(2.4, 0.08, 0.1), trim, s * 2.7, 2.95, D / 2 + 0.12));
      // vitrine iluminada (faixa emissiva, sem luz dinâmica)
      g.add(mk(new THREE.BoxGeometry(2.2, 0.06, 0.06), new THREE.MeshStandardMaterial({ color: 0xfff1c9, emissive: 0xffd98a, emissiveIntensity: 1.6 }), s * 2.7, 2.85, D / 2 + 0.14));
    }
    g.add(mk(new THREE.BoxGeometry(2.8, 1.0, 0.2), wall, 0, H - 0.5, D / 2));
    // toldo
    const awn = mk(new THREE.BoxGeometry(W + 0.4, 0.08, 1.3), new THREE.MeshStandardMaterial({ color: 0xe58bb0, roughness: 0.8 }), 0, 3.35, D / 2 + 0.65, 0.18, 0, 0); g.add(awn);
    // letreiro
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.6), new THREE.MeshStandardMaterial({ map: signTex('Salão Solara', 'HAIR STUDIO'), emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.5 }));
    sign.material.emissiveMap = sign.material.map; sign.position.set(0, 3.95, D / 2 + 0.16); g.add(sign);
    const sign2 = sign.clone(); sign2.rotation.y = Math.PI; sign2.position.z = -D / 2 - 0.16; g.add(sign2);
    // teto
    g.add(mk(new THREE.BoxGeometry(W + 0.3, 0.2, D + 0.3), dark, 0, H + 0.1, 0));
    // interior: espelho, cadeira, balcão, luminárias emissivas
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.4), new THREE.MeshStandardMaterial({ color: 0xdfe9f2, metalness: 1, roughness: 0.04 }));
    mirror.position.set(0, 1.9, -D / 2 + 0.15); g.add(mirror);
    g.add(mk(new THREE.BoxGeometry(2.4, 2.6, 0.05), trim, 0, 1.9, -D / 2 + 0.12));
    const chair = new THREE.Group();
    const leather = new THREE.MeshPhysicalMaterial({ color: 0xb8324f, roughness: 0.4, clearcoat: 0.4 });
    chair.add(mk(new THREE.CylinderGeometry(0.32, 0.36, 0.05, 20), trim, 0, 0.03, 0));
    chair.add(mk(new THREE.CylinderGeometry(0.06, 0.06, 0.45, 12), trim, 0, 0.27, 0));
    chair.add(mk(new THREE.BoxGeometry(0.62, 0.14, 0.6), leather, 0, 0.56, 0));
    chair.add(mk(new THREE.BoxGeometry(0.62, 0.7, 0.12), leather, 0, 0.95, -0.26, -0.1, 0, 0));
    for (const s of [-1, 1]) chair.add(mk(new THREE.BoxGeometry(0.08, 0.06, 0.5), trim, s * 0.34, 0.78, 0));
    chair.position.set(0, 0.1, -1.4); g.add(chair);
    const counter = mk(new THREE.BoxGeometry(1.8, 0.95, 0.6), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }), -2.6, 0.58, -2.4); g.add(counter);
    for (let i = 0; i < 4; i++) g.add(mk(new THREE.CylinderGeometry(0.04, 0.045, 0.22, 10), new THREE.MeshStandardMaterial({ color: [0xff7fb5, 0x7fd8ff, 0xffd27a, 0xb59cff][i], roughness: 0.3 }), -3.2 + i * 0.4, 1.17, -2.4));
    for (const s of [-1, 1]) g.add(mk(new THREE.BoxGeometry(1.6, 0.04, 0.2), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4e0, emissiveIntensity: 1.5 }), s * 2.0, H - 0.15, 0));
    // planta decorativa
    g.add(mk(new THREE.CylinderGeometry(0.22, 0.18, 0.4, 12), new THREE.MeshStandardMaterial({ color: 0xc98b5a }), 3.2, 0.3, -2.6));
    g.add(mk(new THREE.SphereGeometry(0.45, 10, 8), new THREE.MeshStandardMaterial({ color: 0x3f8f4a, roughness: 0.9 }), 3.2, 0.9, -2.6));
    // colisões: paredes (frente com abertura central de 2,6 m)
    const x0 = S.x - W / 2, x1 = S.x + W / 2, z0 = S.z - D / 2, z1 = S.z + D / 2;
    addBox(x0 - 0.1, z0 - 0.1, x1 + 0.1, z0 + 0.15, H);
    addBox(x0 - 0.1, z0, x0 + 0.15, z1, H); addBox(x1 - 0.15, z0, x1 + 0.1, z1, H);
    addBox(x0, z1 - 0.15, S.x - 1.3, z1 + 0.1, H); addBox(S.x + 1.3, z1 - 0.15, x1, z1 + 0.1, H);
    this.salonDoor = { x: S.x, z: z1 + 2.2 };
    this.salonInside = { x: S.x, z: S.z + 0.6 };
    // marcador no minimapa / mapa
    HOOKS.map.push((gg, X, Z) => {
      const px = X(S.x), py = Z(S.z), k = Math.max(0.6, Math.abs(X(1) - X(0)));
      gg.save(); gg.fillStyle = '#ff8fc0'; gg.strokeStyle = '#ffffff'; gg.lineWidth = Math.max(1, 1.5 * k);
      gg.beginPath(); gg.arc(px, py, 6 * k + 3, 0, Math.PI * 2); gg.fill(); gg.stroke();
      gg.fillStyle = '#3a1d2b'; gg.font = 'bold ' + Math.round(9 * k + 4) + 'px system-ui, sans-serif'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText('✂', px, py + 1);
      gg.restore();
    });
    try { G.ui && G.ui.refreshMap && G.ui.refreshMap(); } catch (e) { }
    // cartão de entrada
    const c = el('div', null, null, document.getElementById('hud') || document.body); c.id = 'av591Card'; c.hidden = true;
    el('b', null, '💇 Salão Solara Hair Studio', c);
    const b = el('button', null, 'Entrar e mudar o penteado', c); b.type = 'button'; b.onclick = (e) => { e.stopPropagation(); this.openStudio('salao', 'cabelo'); };
    c.addEventListener('pointerdown', e => e.stopPropagation());
    this.card = c;
  }
  _spotFree(x, z) {
    try { for (let dx = -5; dx <= 5; dx += 2) for (let dz = -4.5; dz <= 6; dz += 2) if (!walkable(x + dx, z + dz)) return false; } catch (e) { }
    return true;
  }
  teleportSalon() {
    const G = this.G, p = G.player;
    if (p.vehicle && G.leaveCar) { try { G.leaveCar(true); } catch (e) { } }
    const d = this.salonDoor;
    if (G.teleport) G.teleport(d.x, d.z, Math.PI); else if (G.placeOnFoot) G.placeOnFoot(d.x, d.z, Math.PI);
    p.h = Math.PI; G.camYaw = Math.PI;
    this._toast('💇 Você chegou ao Salão Solara Hair Studio. Entre pela porta e escolha seu penteado.', 2600);
    return true;
  }
  nearSalon() { const p = this.G.player; if (!p || p.vehicle || !this.salon) return false; return Math.hypot(p.x - this.salonDoor.x, p.z - this.salonDoor.z) < 4.5 || this.insideSalon(); }
  insideSalon() { const p = this.G.player, S = this.salon; if (!p || p.vehicle || !S) return false; return Math.abs(p.x - S.x) < S.w / 2 && Math.abs(p.z - S.z) < S.d / 2 + 0.3; }
  act() {
    if (this.open) return false;
    if (this.nearSalon()) { this.openStudio(this.insideSalon() ? 'salao' : 'porta', 'cabelo'); return true; }
    return false;
  }

  // ------------------------------------------------------------- estúdio
  openStudio(from, tab) {
    const G = this.G;
    from = ['loja', 'celular', 'salao', 'porta', 'armadura'].includes(from) ? from : 'celular';
    if (G.player && G.player.vehicle) { this._toast('Saia do veículo para abrir o Estúdio de Estilo 3D.', 2000); return false; }
    if (G.boutique && G.boutique.isOpen && typeof G.boutique.close === 'function') { try { G.boutique.close(); } catch (e) { } }
    if (G.phoneOpen && G.ui && G.ui.closePhone) G.ui.closePhone();
    this.from = from; this.mode = (tab === 'cabelo' || from === 'salao' || from === 'porta') ? 'salao' : 'estilo';
    this.tab = this.mode === 'salao' ? 'cabelo' : (tab && ['roupas', 'cores', 'acessorios', 'armaduras'].includes(tab) ? tab : (from === 'armadura' ? 'armaduras' : 'roupas'));
    this.open = true; this.stats.opens++; if (this.mode === 'salao') this.stats.salonOpens++;
    if (this.flying) this._land();
    this.root.hidden = false; document.body.classList.add('av591Open');
    if (this.card) this.card.hidden = true;
    this._camAngle = 0.0;
    this._render();
    return true;
  }
  close() { if (!this.open) return; this.open = false; this.root.hidden = true; document.body.classList.remove('av591Open'); this._save(); }
  cam(camera, dt) {
    if (this.solShot) return this._camSolara(camera);
    if (!this.open) return false;
    const p = this.G.player; if (!p) return false;
    this._camAngle += Math.min(0.05, dt || 0.016) * 0.35;
    const portrait = innerHeight > innerWidth;
    const face = this.tab === 'cabelo';
    const dist = face ? (portrait ? 2.6 : 2.0) : (portrait ? 5.2 : 4.0);
    const base = (p.h || 0) + this._camAngle + (this._faceFlip || 0); // de frente para o personagem
    const ty = p.y + (face ? 1.5 : 0.95);
    camera.position.set(p.x + Math.sin(base) * dist, ty + (portrait ? 0.5 : 0.35), p.z + Math.cos(base) * dist);
    camera.lookAt(p.x, ty, p.z);
    if (!portrait) camera.translateX(dist * 0.2); else camera.translateY(-dist * 0.32);
    return true;
  }

  _camSolara(camera) {
    const S = this.G.sol3d; if (!S) return false;
    const h = S.h || 0; const fx = Math.sin(h), fz = Math.cos(h);
    const side = this._solSide == null ? -0.6 : this._solSide; // close 3/4 frontal
    camera.position.set(S.x + fx * 1.2 + fz * side, S.y + 1.55, S.z + fz * 1.2 - fx * side);
    camera.lookAt(S.x, S.y + 1.5, S.z);
    return true;
  }

  // ------------------------------------------------------------- upgrade da Solara 3D
  _upgradeSolara() {
    const S = this.G.sol3d; if (!S || !S.model || this._solDone === S.model) return;
    this._solDone = S.model;
    const info = { skin: false, hair: false, cloth: false, faceTex: 0 };
    S.model.traverse(o => {
      if (!o.isMesh) return;
      const m = o.material; const n = m.name || '';
      if (n === 'Solara_pele' && !m.userData.av591) {
        const pm = new THREE.MeshPhysicalMaterial({ map: m.map, normalMap: m.normalMap, normalScale: m.normalScale ? m.normalScale.clone() : undefined, color: m.color.clone(), roughness: 0.52, metalness: 0, clearcoat: 0.12, clearcoatRoughness: 0.55, sheen: 0.35, sheenColor: new THREE.Color(0xffb8a0), sheenRoughness: 0.7 });
        pm.name = n; pm.userData.av591 = true; pm.envMapIntensity = 0.8;
        const enh = this._enhanceFace(m.map);
        if (enh) { pm.map = enh; info.faceTex = enh.image.width; }
        o.material = pm; info.skin = true;
      } else if (n === 'Solara_cabelo' && !m.userData.av591) {
        m.roughness = 0.34; m.metalness = 0.02; m.userData.av591 = true;
        if ('sheen' in m) { m.sheen = 1; m.sheenRoughness = 0.35; }
        info.hair = true;
        this._solHairMesh = o;
      } else if (n === 'Solara_roupa' && !m.userData.av591) {
        m.roughness = Math.min(1, (m.roughness || 1) * 0.9); m.userData.av591 = true;
        if ('sheen' in m) { m.sheen = 0.6; m.sheenRoughness = 0.5; }
        if (!m.bumpMap) { m.bumpMap = fabricBump(); m.bumpScale = 0.003; }
        m.needsUpdate = true; info.cloth = true;
      }
    });
    // mechas extras de cabelo (camadas fluidas) presas à cabeça
    try {
      const head = S.B && S.B.Head;
      if (head && !this._solStrands) {
        const src = this._solHairMesh && this._solHairMesh.material;
        const col = src && src.color ? src.color.clone() : new THREE.Color(0x3a2416);
        const hm = new THREE.MeshPhysicalMaterial({ color: col, map: src && src.map ? src.map : hairTex('#5a3822', null), roughness: 0.34, sheen: 1, sheenColor: new THREE.Color(0xc89a6a), sheenRoughness: 0.35 });
        if (src && src.map) hm.color.setHex(0xffffff);
        const grp = new THREE.Group(); grp.name = 'av591_solara_mechas';
        for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
          // mechas finas e levemente afiladas, encostadas na lateral da cabeça (nada de tubos grossos)
          const st = mk(new THREE.CylinderGeometry(0.0035, 0.0075 - i * 0.0004, 0.27 + i * 0.025, 7, 1), hm, s * (0.086 + i * 0.0045), -0.005 - i * 0.008, 0.05 - i * 0.024, 0.05, 0, s * 0.05);
          st.castShadow = false; grp.add(st);
        }
        grp.traverse(n => { n.userData.av591 = true; });
        attach(S.model, head.name, grp, [0, 0, 0], 1);
        this._solStrands = grp;
      }
    } catch (e) { }
    // pálpebras para piscada natural
    try {
      const head = S.B && S.B.Head;
      if (head && !this._lids) {
        const skinMat = new THREE.MeshStandardMaterial({ color: 0xc98a66, roughness: 0.55 });
        const lashMat = new THREE.MeshStandardMaterial({ color: 0x2a1a12, roughness: 0.6 });
        this._lids = [];
        for (const [ex, ez] of [[-0.026, 0.118], [0.05, 0.096]]) {
          const lid = new THREE.Group();
          const ball = mk(new THREE.SphereGeometry(0.0145, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), skinMat, 0, 0, 0); ball.rotation.x = -Math.PI / 2 + 0.25; ball.scale.set(1.05, 0.7, 1); ball.castShadow = false; lid.add(ball);
          const lash = mk(new THREE.TorusGeometry(0.0135, 0.0016, 4, 12, Math.PI), lashMat, 0, -0.001, 0.0095); lash.castShadow = false; lid.add(lash);
          lid.traverse(n => { n.userData.av591 = true; });
          attach(S.model, head.name, lid, [ex, 0.083, ez], 1);
          lid.scale.y *= 0.001; lid.visible = false;
          this._lids.push(lid);
        }
      }
    } catch (e) { }
    this.solaraInfo = info;
  }
  _enhanceFace(tex) {
    try {
      if (!tex || !tex.image || !tex.image.width) return null;
      const img = tex.image; const S = 1024; const c = canvas(S); const g = c.getContext('2d');
      g.drawImage(img, 0, 0, S, S);
      const id = g.getImageData(0, 0, S, S), a = id.data;
      // realce suave de contraste local e calor na pele (respeitoso, sem alterar traços)
      for (let i = 0; i < a.length; i += 4) {
        const r = a[i], gg = a[i + 1], b = a[i + 2];
        a[i] = Math.max(0, Math.min(255, (r - 128) * 1.06 + 128 + 2));
        a[i + 1] = Math.max(0, Math.min(255, (gg - 128) * 1.06 + 128));
        a[i + 2] = Math.max(0, Math.min(255, (b - 128) * 1.06 + 128 - 1));
      }
      g.putImageData(id, 0, 0);
      // região do rosto (UV ~ u 0.80..0.88, v 0.47..0.58 -> pixels). Rosto girado: olhos em torno de (858, 490)
      // cílios: traço fino escuro acima de cada olho; íris com brilho
      g.save();
      g.translate(858, 492); g.rotate(Math.PI / 2);
      // depois da rotação, desenhar relativo; usar coordenadas absolutas em vez disso
      g.restore();
      const eyes = [[846, 470], [872, 520]];
      for (const [x, y] of eyes) {
        g.strokeStyle = 'rgba(40,22,14,.55)'; g.lineWidth = 2.2; g.beginPath(); g.ellipse(x, y, 7, 13, 0, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
        g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(x + 2, y - 3, 1.8, 0, Math.PI * 2); g.fill();
      }
      const t = new THREE.CanvasTexture(c); t.colorSpace = tex.colorSpace; t.flipY = tex.flipY; t.wrapS = tex.wrapS; t.wrapT = tex.wrapT; t.anisotropy = 4;
      t.channel = tex.channel || 0;
      return t;
    } catch (e) { return null; }
  }
  _solaraMicro(dt, t) {
    const S = this.G.sol3d; if (!S || !S.model || !S.model.visible) return;
    // respiração suave no torso
    const sp = S.B && (S.B.Spine2 || S.B.Spine1);
    if (sp) { this._breath += dt * 1.5; const b = Math.sin(this._breath) * 0.012; sp.scale.set(1 + b * 0.6, 1 + b * 0.2, 1 + b); }
    // piscada natural
    if (this._lids) {
      this._nextBlink -= dt;
      if (this._nextBlink <= 0 && this._blink <= 0) { this._blink = 0.16; this._nextBlink = 2.2 + Math.random() * 3.2; this.blinks++; }
      let k = 0;
      if (this._blink > 0) { this._blink -= dt; k = Math.sin(Math.max(0, 1 - this._blink / 0.16) * Math.PI); }
      for (const lid of this._lids) { lid.visible = k > 0.05; lid.scale.y = Math.max(0.001, k) * Math.abs(lid.scale.x); }
      this.lidK = k;
    }
    if (this._solStrands) this._solStrands.rotation.z = Math.sin(t * 0.9) * 0.02;
  }

  // ------------------------------------------------------------- integrações
  _integrate() {
    const lp = document.getElementById('lojaPanel');
    if (lp && !lp.hidden && !document.getElementById('av591BtnLoja')) {
      const b = el('button', 'av591Entry', '💇 Estúdio de Estilo 3D · Roupas & Armaduras'); b.type = 'button'; b.id = 'av591BtnLoja';
      b.onclick = (e) => { e.stopPropagation(); const hero = this.G.boutique && this.G.boutique.cur && this.G.boutique.cur.id === 'trajes'; this.openStudio(hero ? 'armadura' : 'loja', hero ? 'armaduras' : 'roupas'); };
      const head = lp.querySelector('.lojaHead'); if (head && head.nextSibling) lp.insertBefore(b, head.nextSibling); else lp.appendChild(b);
    }
  }
  _hookPhone() {
    const ui = this.G.ui;
    if (!ui || typeof ui.phoneHome !== 'function' || ui._av591Hooked) return;
    ui._av591Hooked = true;
    const oh = ui.phoneHome.bind(ui);
    const mkApp = (apps, key, icon, label, fn, col) => {
      if (apps.querySelector('[data-p="' + key + '"]')) return;
      const b = document.createElement('button'); b.className = 'app'; b.type = 'button'; b.dataset.p = key;
      const i = document.createElement('i'); i.style.background = 'linear-gradient(135deg,#6b7280,' + col + ')'; i.textContent = icon; b.appendChild(i); b.appendChild(document.createTextNode(label));
      b.onclick = (e) => { e.stopPropagation(); fn(); };
      apps.appendChild(b);
    };
    ui.phoneHome = () => {
      oh();
      const apps = document.querySelector('#phBody .apps'); if (!apps) return;
      mkApp(apps, 'avatar591', '💇', 'Estilo 3D', () => { if (ui.closePhone) ui.closePhone(); this.openStudio('celular', 'roupas'); }, this.accent);
      mkApp(apps, 'salao591', '💇', 'Salão', () => { if (ui.closePhone) ui.closePhone(); this.teleportSalon(); }, '#f3c6d8');
    };
    if (typeof ui.phonePage === 'function') { const op = ui.phonePage.bind(ui); ui.phonePage = (p) => { if (p === 'avatar591') { if (ui.closePhone) ui.closePhone(); this.openStudio('celular', 'roupas'); return; } if (p === 'salao591') { if (ui.closePhone) ui.closePhone(); this.teleportSalon(); return; } op(p); }; }
  }
  _keys() {
    this._keysDown = new Set();
    window.addEventListener('keydown', (e) => {
      this._keysDown.add(e.code);
      if (e.code === 'Escape' && this.open) { e.preventDefault(); e.stopPropagation(); this.close(); return; }
      if (!this.G.started || this.open || e.repeat) return;
      const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA')) return;
      const pw = POWERS.find(p => p.code === e.code);
      if (pw && this.armorOn() && !this.G.player.vehicle) { this.usePower(pw.id); }
    }, true);
    window.addEventListener('keyup', (e) => { this._keysDown.delete(e.code); }, true);
  }

  update(dt, t) {
    this._tick++;
    dt = Math.min(0.05, dt || 0.016);
    if (!this._phoneDone) { this._hookPhone(); this._phoneDone = !!(this.G.ui && this.G.ui._av591Hooked); }
    const model = this._heroModel();
    if (model && (model !== this._model || this.G.hero.id !== this._avatarId)) this._setupModel(model);
    if ((this._tick % 10) === 0) this._integrate();
    this._powers(dt, t || 0);
    this._upgradeSolara();
    this._solaraMicro(dt, t || 0);
    // cartão do salão
    if (this.card) {
      const show = !this.open && this.nearSalon() && !this.G.paused;
      if (this.card.hidden === show) this.card.hidden = !show;
    }
    if (this.open && this.G.player && this.G.player.vehicle) this.close();
  }

  // ------------------------------------------------------------- interface
  _css() {
    if (document.getElementById('av591css')) return;
    const s = document.createElement('style'); s.id = 'av591css'; const a = this.accent;
    s.textContent = '.av591Entry{display:block;width:calc(100% - 20px);margin:6px 10px;padding:9px 10px;font:600 14px system-ui,sans-serif;color:#fff;background:linear-gradient(135deg,#3a4150,#2a2f3a);border:1px solid ' + a + ';border-radius:10px;cursor:pointer}'
      + '#av591{position:fixed;top:0;right:0;bottom:0;width:min(420px,44vw);z-index:72;display:flex;flex-direction:column;background:rgba(24,27,33,.94);color:#e8eaee;border-left:1px solid #4a5160;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;box-shadow:-8px 0 30px #0008}'
      + '#av591[hidden]{display:none}#av591 header{display:flex;align-items:center;gap:6px;padding:8px 10px;background:#262b34;border-bottom:1px solid #3a4150}#av591 header b{flex:1;font-size:15px}'
      + '#av591 button{font:inherit;color:inherit;background:#343b48;border:1px solid #4c5566;border-radius:9px;padding:6px 9px;cursor:pointer}#av591 button.on{background:#56607a;border-color:' + a + '}'
      + '#av591 .tabs{display:flex;flex-wrap:wrap;gap:4px;padding:6px 8px}#av591 .tabs button{font-size:13px;padding:5px 8px}'
      + '#av591 .body{flex:1;overflow:auto;padding:4px 10px 10px}#av591 h4{margin:8px 0 4px;font-size:13px;opacity:.85;font-weight:600}'
      + '#av591 .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}#av591 .sk{display:flex;flex-direction:column;align-items:center;gap:3px;padding:4px;font-size:11px;text-align:center}#av591 .sk canvas{width:100%;aspect-ratio:1;border-radius:6px;display:block;background:#111}'
      + '#av591 .row{display:flex;flex-wrap:wrap;gap:5px;margin:3px 0}#av591 .row button{font-size:13px}'
      + '#av591 .sw button{width:30px;height:30px;padding:0;border-radius:50%}#av591 .sw button.on{outline:3px solid #fff}'
      + '#av591 .arm{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;padding:8px}#av591 .arm small{opacity:.75;font-size:11px}'
      + '#av591 footer{display:flex;gap:6px;padding:8px 10px;border-top:1px solid #3a4150;background:#22262e}#av591 footer button{flex:1}#av591 .go{background:#3f6b4a;border-color:#6fae7e}'
      + '#av591Card{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:40;background:rgba(30,26,34,.9);color:#fff;border:1px solid #f3c6d8;border-radius:12px;padding:8px 12px;font:14px system-ui,sans-serif;display:flex;flex-direction:column;gap:6px;align-items:center}#av591Card[hidden]{display:none}#av591Card button{font:600 13px system-ui;padding:6px 10px;border-radius:8px;border:1px solid #f3c6d8;background:#5a3a4a;color:#fff;cursor:pointer}'
      + '#av591Hud{position:fixed;left:50%;transform:translateX(-50%);bottom:118px;z-index:41;display:flex;gap:6px;padding:5px;border-radius:14px;background:rgba(22,24,30,.72);border:1px solid #4a5160}#av591Hud[hidden]{display:none}'
      + '#av591Hud button{display:flex;flex-direction:column;align-items:center;gap:1px;min-width:58px;padding:5px 6px;border-radius:10px;border:1px solid #55607a;background:#2f3542;color:#fff;font:600 11px system-ui,sans-serif;cursor:pointer}#av591Hud button i{font-style:normal;font-size:18px}#av591Hud button.on{background:#4d5d86;border-color:#ffd27a}'
      + '#av591Hud .fly{flex-direction:row;gap:4px;align-items:center}#av591Hud .fly button{min-width:40px;font-size:16px}'
      + '@media (max-width:640px),(orientation:portrait){#av591{top:auto;left:0;right:0;width:auto;height:54vh;border-left:0;border-top:1px solid #4a5160}#av591 .grid{grid-template-columns:repeat(3,1fr)}#av591Hud{bottom:auto;top:118px;gap:4px}#av591Hud button{min-width:50px;padding:4px}#av591Card{bottom:auto;top:170px}}'
      + 'body.av591Open #av591Card{display:none}';
    document.head.appendChild(s);
  }
  _buildUI() {
    const r = el('div', null, null, document.body); r.id = 'av591'; r.hidden = true; r.setAttribute('role', 'dialog'); r.setAttribute('aria-label', 'Estúdio de Estilo 3D');
    const hd = el('header', null, null, r); this.titleEl = el('b', null, '💇 Estúdio de Estilo 3D', hd);
    const rs = el('button', null, '↺ Original', hd); rs.type = 'button'; rs.onclick = () => { const keep = this.mode; this.data = defaultData(); this._save(); this._stopPowers(); this._applyAll(true); this.mode = keep; this._render(); };
    const bx = el('button', null, '✕', hd); bx.type = 'button'; bx.setAttribute('aria-label', 'Fechar'); bx.onclick = () => this.close();
    this.tabsEl = el('div', 'tabs', null, r);
    this.bodyEl = el('div', 'body', null, r);
    const ft = el('footer', null, null, r);
    const go = el('button', 'go', '✔ Pronto', ft); go.type = 'button'; go.onclick = () => this.close();
    this.root = r;
  }
  _buildHud() {
    const h = el('div', null, null, document.body); h.id = 'av591Hud'; h.hidden = true; h.setAttribute('aria-label', 'Poderes da exo-armadura');
    this.hudBtns = {};
    for (const p of POWERS) {
      const b = el('button', null, null, h); b.type = 'button'; b.dataset.power = p.id;
      el('i', null, p.icon, b); el('span', null, p.nome.split(' ')[0], b); el('small', null, p.key, b);
      b.title = p.nome;
      b.addEventListener('pointerdown', e => e.stopPropagation());
      b.onclick = (e) => { e.stopPropagation(); this.usePower(p.id); };
      this.hudBtns[p.id] = b;
    }
    const fl = el('div', 'fly', null, h); this.flyCtl = fl;
    const up = el('button', null, '⤒', fl); up.type = 'button'; up.setAttribute('aria-label', 'Subir');
    const dn = el('button', null, '⤓', fl); dn.type = 'button'; dn.setAttribute('aria-label', 'Descer');
    up.addEventListener('pointerdown', e => { e.stopPropagation(); this._touchUp = true; }); dn.addEventListener('pointerdown', e => { e.stopPropagation(); this._touchDown = true; });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) { up.addEventListener(ev, () => { this._touchUp = false; }); dn.addEventListener(ev, () => { this._touchDown = false; }); }
    this.hud = h;
  }
  _syncHud() {
    if (!this.hudBtns) return;
    this.hudBtns.velocidade.classList.toggle('on', this.speedOn);
    this.hudBtns.voo.classList.toggle('on', this.flying);
    this.flyCtl.hidden = !this.flying;
  }
  _thumb(style) {
    const c = canvas(96); drawOutfit(c.getContext('2d'), 96, style, this.data.base, this.data.detail, 'top'); return c;
  }
  _render() {
    const d = this.data, bd = this.bodyEl;
    this.titleEl.textContent = this.mode === 'salao' ? '💇 Salão Solara Hair Studio' : '💇 Estúdio de Estilo 3D';
    while (this.tabsEl.firstChild) this.tabsEl.removeChild(this.tabsEl.firstChild);
    const tabs = this.mode === 'salao' ? [['cabelo', '💇 Penteados'], ['cor', '🎨 Cores do cabelo'], ['roupas', '👕 Roupas']] : [['roupas', '👕 Roupas 3D'], ['cores', '🎨 Cores & Acabamento'], ['acessorios', '🕶️ Acessórios'], ['armaduras', '🛡️ Exo-Armaduras'], ['cabelo', '💇 Cabelo']];
    if (!tabs.some(t => t[0] === this.tab)) this.tab = tabs[0][0];
    for (const [id, lab] of tabs) { const b = el('button', id === this.tab ? 'on' : '', lab, this.tabsEl); b.type = 'button'; b.dataset.tab = id; b.onclick = () => { this.tab = id; this._render(); }; }
    while (bd.firstChild) bd.removeChild(bd.firstChild);
    const pick = (parent, label, on, fn, data) => { const b = el('button', on ? 'on' : '', label, parent); b.type = 'button'; if (data) for (const k in data) b.dataset[k] = data[k]; b.onclick = fn; return b; };
    if (this.tab === 'roupas') {
      el('h4', null, 'Estilos de roupa 3D em alta resolução', bd);
      const g = el('div', 'grid', null, bd);
      for (const s of STYLES) {
        const b = el('button', 'sk' + (d.style === s.id ? ' on' : ''), null, g); b.type = 'button'; b.dataset.style = s.id; b.title = s.desc;
        if (s.id === 'original') { const c = canvas(96); const cx = c.getContext('2d'); cx.fillStyle = '#3a4150'; cx.fillRect(0, 0, 96, 96); cx.fillStyle = '#fff'; cx.font = '40px system-ui'; cx.textAlign = 'center'; cx.fillText('👕', 48, 62); b.appendChild(c); }
        else b.appendChild(this._thumb(s.id));
        el('span', null, s.nome, b);
        b.onclick = () => this.setField('style', s.id);
      }
      if (this.armorOn()) el('p', null, 'A exo-armadura está equipada. Escolha "Sem armadura" na aba Exo-Armaduras para mostrar a roupa.', bd);
    } else if (this.tab === 'cores') {
      for (const [f, lab] of [['base', 'Cor principal'], ['detail', 'Cor secundária / detalhes']]) {
        el('h4', null, lab, bd); const row = el('div', 'row sw', null, bd);
        for (const [hex, nome] of PALETTE) { const b = pick(row, '', d[f] === hex, () => this.setField(f, hex), { color: hex, f }); b.style.background = hex; b.title = nome; b.setAttribute('aria-label', lab + ' ' + nome); }
      }
      el('h4', null, 'Acabamento', bd); const row = el('div', 'row', null, bd);
      for (const f of FINISHES) pick(row, f.nome, d.finish === f.id, () => this.setField('finish', f.id), { finish: f.id });
    } else if (this.tab === 'acessorios') {
      for (const k of Object.keys(ACCESSORIES)) {
        el('h4', null, ACCESSORIES[k].nome, bd); const row = el('div', 'row', null, bd);
        for (const [id, lab] of ACCESSORIES[k].opts) pick(row, lab, d[k] === id, () => this.setField(k, id), { acc: k, opt: id });
      }
    } else if (this.tab === 'armaduras') {
      el('h4', null, 'Exo-armaduras estilosas com poderes', bd);
      const g = el('div', 'grid', null, bd); g.style.gridTemplateColumns = 'repeat(2,1fr)';
      for (const a of ARMORS) { const b = el('button', 'arm' + (d.armor === a.id ? ' on' : ''), null, g); b.type = 'button'; b.dataset.armor = a.id; el('span', null, a.icon + ' ' + a.nome, b); el('small', null, a.desc, b); b.onclick = () => this.setField('armor', a.id); }
      el('h4', null, 'Capacete / visor', bd); const row = el('div', 'row', null, bd);
      pick(row, '🪖 Com capacete', d.helmet === true, () => this.setField('helmet', true), { helmet: 'on' });
      pick(row, '🙂 Sem capacete', d.helmet === false, () => this.setField('helmet', false), { helmet: 'off' });
      el('h4', null, 'Poderes (com a armadura equipada)', bd);
      const pr = el('div', 'row', null, bd);
      for (const p of POWERS) pick(pr, p.icon + ' ' + p.nome + ' (' + p.key + ')', false, () => { this.close(); this.usePower(p.id); }, { power: p.id });
      el('p', null, 'Supervelocidade: corrida rápida com rastro luminoso. Salto Impulsionado: sobe obstáculos altos. Pulso de Energia: onda luminosa ao redor. Voo / Pairar: propulsores nas costas; Espaço sobe e Ctrl desce.', bd);
    } else if (this.tab === 'cabelo' || this.tab === 'cor') {
      if (this.tab === 'cabelo') {
        el('h4', null, 'Penteados 3D', bd);
        const g = el('div', 'grid', null, bd);
        for (const h of HAIRS) pick(g, h.nome, d.hair === h.id, () => this.setField('hair', h.id), { hair: h.id });
      }
      el('h4', null, 'Cores de cabelo', bd);
      const row = el('div', 'row sw', null, bd);
      for (const [id, nome, hex] of HAIR_COLORS) { const b = pick(row, '', d.hairColor === id, () => this.setField('hairColor', id), { haircolor: id }); b.style.background = hex; b.title = nome; b.setAttribute('aria-label', nome); }
      el('p', null, 'O penteado e a cor são aplicados na hora e ficam salvos neste aparelho.', bd);
    }
    this._syncHud();
  }

  debug() {
    const model = this._model;
    let cloth = 0; if (model) model.traverse(o => { if (o.isMesh && o.material && [].concat(o.material).some(m => m.map && m.map.isCanvasTexture && /^(Shirt|Pants|Socks)$/.test(m.name || ''))) cloth++; });
    const names = []; for (const n of this._armorNodes) n.traverse(o => { if (o.isMesh) names.push(o.geometry.type); });
    let tex = 0; try { tex = this.G.renderer && this.G.renderer.info.memory.textures; } catch (e) { }
    const S = this.G.sol3d;
    return {
      open: this.open, mode: this.mode, tab: this.tab, from: this.from, data: Object.assign({}, this.data), storeKey: this.storeKey, rejected: this.rejected,
      clothMeshes: cloth, accessories: this._clothNodes.length, armorPieces: this._armorNodes.length, armorMeshes: names.length, helmet: !!(this._armorParts && this._armorParts.helmet),
      hairNodes: this._hairNodes.length, armorOn: this.armorOn(), speedOn: this.speedOn, flying: this.flying, trail: this._trail.length, pulse: !!(this._pulse && this._pulse.visible),
      salon: this.salon ? { x: this.salon.x, z: this.salon.z, built: !!this.salonGroup, children: this.salonGroup.children.length } : null,
      solara: { state: S ? S.state : null, upgraded: !!(S && S.model && this._solDone === S.model), info: this.solaraInfo || null, lids: this._lids ? this._lids.length : 0, blinks: this.blinks, strands: !!this._solStrands },
      texCache: TEX_CACHE.size, texMade, texDisposed, textures: tex, stats: JSON.parse(JSON.stringify(this.stats)), modelReady: !!model,
    };
  }
}
