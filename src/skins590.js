// t590 (ACDM-82): Skins 3D em Alta Resolução + Sistema Completo de Tunagem na Oficina e na Garagem 50.
// 12 skins procedurais 1024×1024 (CanvasTexture com cache LRU e dispose seguro), 6 acabamentos, cor base + cor de detalhe,
// peças 3D modulares (aerofólio, body kit, capô, rodas, suspensão, neon sob o chassi sem luz dinâmica, escapamento com estouros),
// desempenho real (motor, turbo/nitro, freios, pneus), estúdio com pré-visualização 3D ao vivo, presets e persistência validada por veículo.
// Carregado SOMENTE depois de Jogar via src/t483.js (0 KB inicial). 100% DOM API (createElement/textContent). Nomes 100% originais.
import * as THREE from 'three';
import { Vehicle, NITRO } from './vehicles.js';

// ------------------------------------------------------------------ catálogos (listas brancas)
export const SKINS = [
  { id: 'solida', nome: 'Sólida Clássica', desc: 'Sem adesivo, destaca a cor base' },
  { id: 'faixas', nome: 'Faixas Corrida Duplas', desc: 'Faixas centralizadas com contorno fino' },
  { id: 'carbono', nome: 'Fibra de Carbono 3D', desc: 'Trama diagonal de alta definição com verniz' },
  { id: 'degrade', nome: 'Degradê Solara', desc: 'Transição suave pôr do sol e oceano' },
  { id: 'camuflado', nome: 'Camuflado Urbano', desc: 'Geométrico moderno de rua' },
  { id: 'chamas', nome: 'Chamas Estilizadas', desc: 'Grafismo lateral e no capô' },
  { id: 'raio', nome: 'Raio Elétrico', desc: 'Linhas de energia e faíscas geométricas' },
  { id: 'tribal', nome: 'Tribal Ondas', desc: 'Grafismo costeiro estilizado' },
  { id: 'xadrez', nome: 'Xadrez Circuito', desc: 'Bandeira quadriculada esportiva' },
  { id: 'camaleao', nome: 'Metálico Camaleão', desc: 'Efeito iridescente multi-tom' },
  { id: 'toquio', nome: 'Estilo Tóquio Drift', desc: 'Grafismo geométrico moderno do Distrito Tóquio' },
  { id: 'neon2088', nome: 'Circuito Neon 2088', desc: 'Malha luminosa de circuitos' },
];
export const FINISHES = [
  { id: 'brilho', nome: 'Brilho Esportivo', metalness: 0.45, roughness: 0.22, clearcoat: 1 },
  { id: 'metalico', nome: 'Metálico', metalness: 0.88, roughness: 0.3, clearcoat: 0.6 },
  { id: 'fosco', nome: 'Fosco (Matte)', metalness: 0.05, roughness: 0.9, clearcoat: 0 },
  { id: 'cromado', nome: 'Cromado', metalness: 1, roughness: 0.06, clearcoat: 1 },
  { id: 'perolado', nome: 'Perolado', metalness: 0.5, roughness: 0.18, clearcoat: 1, iri: 0.7 },
  { id: 'neon', nome: 'Neon Glow', metalness: 0.35, roughness: 0.3, clearcoat: 0.8, glow: 1 },
];
export const PALETTE = [
  ['#f2f4f8', 'Branco'], ['#1a1c22', 'Preto'], ['#9aa3ad', 'Prata'], ['#d91c3a', 'Vermelho'], ['#ff6b1a', 'Laranja'], ['#f5c518', 'Amarelo'],
  ['#16a85a', 'Verde'], ['#00c7be', 'Turquesa'], ['#0a6cff', 'Azul'], ['#7d4dff', 'Violeta'], ['#ff4fb8', 'Rosa'], ['#8b1e3f', 'Vinho'],
];
export const PARTS = {
  spoiler: { nome: 'Aerofólio', opts: [['nenhum', 'Nenhum'], ['lip', 'Lip Esportivo'], ['gt', 'GT Alto'], ['dupla', 'Asa Dupla de Corrida']] },
  kit: { nome: 'Body Kit', opts: [['original', 'Original'], ['street', 'Street'], ['wide', 'Wide Sport'], ['pro', 'Corrida Pro']] },
  capo: { nome: 'Capô', opts: [['original', 'Original'], ['entrada', 'Entrada de Ar'], ['duplo', 'Duplo Turbo Vent'], ['carbono', 'Carbono']] },
  rodas: { nome: 'Rodas / Aros', opts: [['original', 'Original'], ['sport5', '5 Raios Sport'], ['multi', 'Multirraio Drift'], ['dourado', 'Dourado Luxo'], ['neon', 'Neon Rim']] },
  susp: { nome: 'Suspensão', opts: [['original', 'Original'], ['street', 'Rebaixada Street'], ['corrida', 'Corrida Baixa'], ['offroad', 'Off-Road Alta']] },
  under: { nome: 'Neon sob o chassi', opts: [['off', 'Desligado'], ['ciano', 'Ciano'], ['rosa', 'Rosa'], ['roxo', 'Roxo'], ['verde', 'Verde'], ['dourado', 'Dourado'], ['branco', 'Branco']] },
  escape: { nome: 'Escapamento', opts: [['original', 'Original'], ['duplo', 'Duplo'], ['quadruplo', 'Quádruplo']] },
};
export const PERF = [
  { id: 'motor', nome: 'Motor', desc: 'Velocidade máxima e aceleração' },
  { id: 'turbo', nome: 'Turbo / Nitro', desc: 'Força e recarga do nitro' },
  { id: 'freios', nome: 'Freios', desc: 'Frenagem' },
  { id: 'pneus', nome: 'Pneus / Aderência', desc: 'Curvas e estabilidade' },
];
const UNDER_HEX = { ciano: 0x00f0ff, rosa: 0xff3fbf, roxo: 0x9a4dff, verde: 0x22ff66, dourado: 0xffc21a, branco: 0xffffff };
export const PRESETS = {
  street: { nome: 'Street Racer', d: { skin: 'faixas', finish: 'brilho', base: '#1a1c22', detail: '#f2f4f8', spoiler: 'gt', kit: 'street', capo: 'entrada', rodas: 'sport5', susp: 'street', under: 'ciano', escape: 'duplo', motor: 2, turbo: 1, freios: 1, pneus: 1 } },
  drift: { nome: 'Drift Tóquio', d: { skin: 'toquio', finish: 'brilho', base: '#f2f4f8', detail: '#d91c3a', spoiler: 'dupla', kit: 'wide', capo: 'carbono', rodas: 'multi', susp: 'corrida', under: 'roxo', escape: 'quadruplo', motor: 2, turbo: 2, freios: 2, pneus: 3 } },
  luxo: { nome: 'Luxo Ouro', d: { skin: 'camaleao', finish: 'perolado', base: '#1a1c22', detail: '#f5c518', spoiler: 'lip', kit: 'original', capo: 'original', rodas: 'dourado', susp: 'street', under: 'dourado', escape: 'duplo', motor: 1, turbo: 1, freios: 2, pneus: 1 } },
  cyber: { nome: 'Cyber 2088', d: { skin: 'neon2088', finish: 'neon', base: '#1a1c22', detail: '#00c7be', spoiler: 'gt', kit: 'pro', capo: 'duplo', rodas: 'neon', susp: 'corrida', under: 'ciano', escape: 'quadruplo', motor: 3, turbo: 3, freios: 2, pneus: 2 } },
};
const SKIN_IDS = new Set(SKINS.map(s => s.id));
const FIN_IDS = new Set(FINISHES.map(s => s.id));
const PART_IDS = {}; for (const k in PARTS) PART_IDS[k] = new Set(PARTS[k].opts.map(o => o[0]));
const HEX_RE = /^#[0-9a-f]{6}$/i;
const KEY_RE = /^[gt]:[a-z0-9_-]{1,40}$/;
const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const FIELDS = ['skin', 'finish', 'base', 'detail', 'spoiler', 'kit', 'capo', 'rodas', 'susp', 'under', 'escape', 'motor', 'turbo', 'freios', 'pneus'];

export function defaultData() {
  return { skin: 'solida', finish: 'brilho', base: '#d91c3a', detail: '#f2f4f8', spoiler: 'nenhum', kit: 'original', capo: 'original', rodas: 'original', susp: 'original', under: 'off', escape: 'original', motor: 0, turbo: 0, freios: 0, pneus: 0 };
}
function validField(f, v) {
  if (f === 'skin') return typeof v === 'string' && SKIN_IDS.has(v);
  if (f === 'finish') return typeof v === 'string' && FIN_IDS.has(v);
  if (f === 'base' || f === 'detail') return typeof v === 'string' && HEX_RE.test(v);
  if (f === 'motor' || f === 'turbo' || f === 'freios' || f === 'pneus') return Number.isInteger(v) && v >= 0 && v <= 3;
  return typeof v === 'string' && !!PART_IDS[f] && PART_IDS[f].has(v);
}
// valida um registro salvo: só campos conhecidos, tipos e limites estritos; qualquer coisa fora -> null
function sanitize(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const d = defaultData();
  for (const k of Object.keys(raw)) {
    if (BAD_KEYS.has(k) || !FIELDS.includes(k)) return null;
    if (!validField(k, raw[k])) return null;
    d[k] = (k === 'base' || k === 'detail') ? raw[k].toLowerCase() : raw[k];
  }
  return d;
}
function fnv(str) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, '0'); }
function sigOf(cars) { const keys = Object.keys(cars).sort(); return fnv('sk590|' + keys.map(k => k + '=' + FIELDS.map(f => String(cars[k][f])).join(',')).join(';')); }

// ------------------------------------------------------------------ texturas procedurais 1024×1024
const TEX_SIZE = 1024;
const TEX_CACHE = new Map(); // chave -> { tex, refs, used }
const TEX_MAX = 28;
let texMade = 0, texDisposed = 0, texClock = 0;
function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function shade(hex, k) { const c = new THREE.Color(hex); if (k >= 0) c.lerp(new THREE.Color(0xffffff), k); else c.multiplyScalar(1 + k); return '#' + c.getHexString(); }

function drawSkin(g, S, skin, base, detail, neon) {
  const D = detail, W = '#ffffff';
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  const rnd = mulberry(1337);
  if (skin === 'solida') {
    const gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, 'rgba(255,255,255,.10)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.10)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
  } else if (skin === 'faixas') {
    // duas faixas verticais no centro (v corre ao longo do carro) com contorno fino
    for (const [x, w] of [[S * 0.40, S * 0.075], [S * 0.525, S * 0.075]]) {
      g.fillStyle = shade(D, -0.55); g.fillRect(x - 7, 0, w + 14, S);
      g.fillStyle = D; g.fillRect(x, 0, w, S);
    }
  } else if (skin === 'carbono') {
    const t = 16; g.fillStyle = '#101216'; g.fillRect(0, 0, S, S);
    for (let y = -t; y < S + t; y += t) for (let x = -t; x < S + t; x += t) {
      const horiz = ((x / t + y / t) & 1) === 0;
      const grd = horiz ? g.createLinearGradient(x, y, x, y + t) : g.createLinearGradient(x, y, x + t, y);
      grd.addColorStop(0, '#3a3f48'); grd.addColorStop(0.5, '#1b1e24'); grd.addColorStop(1, '#0b0c0f');
      g.fillStyle = grd; g.fillRect(x + 1, y + 1, t - 2, t - 2);
      g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1;
      g.beginPath(); if (horiz) { g.moveTo(x + 2, y + t * 0.3); g.lineTo(x + t - 2, y + t * 0.3); } else { g.moveTo(x + t * 0.3, y + 2); g.lineTo(x + t * 0.3, y + t - 2); } g.stroke();
    }
    // verniz: reflexo diagonal + leve tom da cor base
    g.globalCompositeOperation = 'overlay'; g.fillStyle = base; g.globalAlpha = 0.35; g.fillRect(0, 0, S, S); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    const v = g.createLinearGradient(0, 0, S, S); v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(0.45, 'rgba(255,255,255,.16)'); v.addColorStop(0.55, 'rgba(255,255,255,.05)'); v.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = v; g.fillRect(0, 0, S, S);
  } else if (skin === 'degrade') {
    const gr = g.createLinearGradient(0, S, 0, 0);
    gr.addColorStop(0, '#0b3d91'); gr.addColorStop(0.3, '#1f8fd1'); gr.addColorStop(0.52, '#ff8a5c'); gr.addColorStop(0.72, '#ff4f81'); gr.addColorStop(0.88, '#ffb347'); gr.addColorStop(1, base);
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.fillStyle = D; g.globalAlpha = 0.85; g.beginPath(); g.arc(S * 0.5, S * 0.62, S * 0.11, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 4;
    for (let i = 0; i < 5; i++) { const y = S * (0.72 + i * 0.05); g.beginPath(); for (let x = 0; x <= S; x += 8) { const yy = y + Math.sin(x / 40 + i) * 6; if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy); } g.stroke(); }
  } else if (skin === 'camuflado') {
    const cols = [shade(base, -0.45), shade(base, 0.25), D, shade(D, -0.4)];
    for (let i = 0; i < 90; i++) {
      g.fillStyle = cols[i % cols.length]; g.beginPath();
      const cx = rnd() * S, cy = rnd() * S, n = 5 + Math.floor(rnd() * 3);
      for (let k = 0; k < n; k++) { const a = rnd() * Math.PI * 2, r = 40 + rnd() * 110; const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.7; if (k === 0) g.moveTo(x, y); else g.lineTo(x, y); }
      g.closePath(); g.fill();
    }
  } else if (skin === 'chamas') {
    // chamas estilizadas subindo das laterais (esquerda/direita) em direção ao centro/capô
    for (const side of [0, 1]) {
      for (let layer = 0; layer < 3; layer++) {
        g.fillStyle = layer === 0 ? shade(D, -0.5) : layer === 1 ? D : shade(D, 0.45);
        const inset = layer * 26;
        g.beginPath();
        const x0 = side ? S : 0, dir = side ? -1 : 1;
        g.moveTo(x0, 0);
        for (let y = 0; y <= S; y += S / 8) { const reach = S * (0.2 + 0.16 * Math.abs(Math.sin(y / S * Math.PI * 4 + layer))); g.lineTo(x0 + dir * (reach - inset + (y % (S / 4) < S / 8 ? 40 : 0)), y + S / 16); g.lineTo(x0 + dir * (reach * 0.45 - inset), y + S / 8); }
        g.lineTo(x0, S); g.closePath(); g.fill();
      }
    }
  } else if (skin === 'raio') {
    g.strokeStyle = shade(D, -0.5); g.lineWidth = 26; g.lineJoin = 'miter';
    const bolt = (ox) => { g.beginPath(); let x = ox, y = 0; g.moveTo(x, y); while (y < S) { y += 70 + rnd() * 60; x += (rnd() - 0.5) * 180; g.lineTo(x, y); if (rnd() > 0.6) { g.lineTo(x + (rnd() - 0.5) * 200, y + 60); g.moveTo(x, y); } } };
    for (const ox of [S * 0.3, S * 0.7]) { bolt(ox); g.stroke(); }
    g.strokeStyle = D; g.lineWidth = 12; for (const ox of [S * 0.3, S * 0.7]) { bolt(ox); g.stroke(); }
    g.fillStyle = W; for (let i = 0; i < 40; i++) { const x = rnd() * S, y = rnd() * S, r = 4 + rnd() * 8; g.beginPath(); g.moveTo(x, y - r * 2); g.lineTo(x + r * 0.5, y); g.lineTo(x + r * 2, y); g.lineTo(x + r * 0.6, y + r * 0.6); g.lineTo(x, y + r * 2); g.lineTo(x - r * 0.5, y); g.lineTo(x - r * 2, y); g.closePath(); g.fill(); }
  } else if (skin === 'tribal') {
    for (let band = 0; band < 4; band++) {
      const yb = S * (0.12 + band * 0.24);
      g.fillStyle = band % 2 ? D : shade(D, -0.45);
      g.beginPath(); g.moveTo(0, yb);
      for (let x = 0; x <= S; x += 6) g.lineTo(x, yb + Math.sin(x / S * Math.PI * 6 + band) * 46);
      for (let x = S; x >= 0; x -= 6) g.lineTo(x, yb + 70 + Math.sin(x / S * Math.PI * 6 + band + 0.8) * 46);
      g.closePath(); g.fill();
      // pontas tribais
      g.fillStyle = band % 2 ? shade(D, -0.45) : D;
      for (let x = 20; x < S; x += 64) { const yy = yb + 80 + Math.sin(x / S * Math.PI * 6 + band + 0.8) * 46; g.beginPath(); g.moveTo(x, yy); g.quadraticCurveTo(x + 30, yy + 20, x + 10, yy + 70); g.quadraticCurveTo(x + 4, yy + 30, x - 14, yy + 6); g.closePath(); g.fill(); }
    }
  } else if (skin === 'xadrez') {
    const n = 16, t = S / n; g.fillStyle = D;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if ((x + y) & 1) g.fillRect(x * t, y * t, t, t);
    // faixa central com a cor base para dar leitura esportiva
    g.fillStyle = base; g.fillRect(0, S * 0.44, S, S * 0.12);
    g.fillStyle = D; g.fillRect(0, S * 0.435, S, 6); g.fillRect(0, S * 0.555, S, 6);
  } else if (skin === 'camaleao') {
    const gr = g.createLinearGradient(0, 0, S, S);
    gr.addColorStop(0, base); gr.addColorStop(0.22, '#6a3cff'); gr.addColorStop(0.42, '#00c2ff'); gr.addColorStop(0.6, '#19d27a'); gr.addColorStop(0.78, D); gr.addColorStop(1, shade(base, -0.3));
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    const gr2 = g.createLinearGradient(S, 0, 0, S); gr2.addColorStop(0, 'rgba(255,80,200,.28)'); gr2.addColorStop(0.5, 'rgba(255,255,255,.10)'); gr2.addColorStop(1, 'rgba(40,80,255,.28)');
    g.fillStyle = gr2; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 2600; i++) { g.fillStyle = 'rgba(255,255,255,' + (rnd() * 0.18).toFixed(3) + ')'; g.fillRect(rnd() * S, rnd() * S, 2, 2); }
  } else if (skin === 'toquio') {
    // grafismo geométrico moderno: blocos diagonais, círculo do sol e faixas de velocidade
    g.save(); g.translate(S / 2, S / 2); g.rotate(-0.42); g.translate(-S / 2, -S / 2);
    g.fillStyle = D; g.fillRect(-S * 0.2, S * 0.30, S * 1.4, S * 0.16);
    g.fillStyle = shade(D, -0.55); g.fillRect(-S * 0.2, S * 0.48, S * 1.4, S * 0.05);
    g.fillStyle = shade(base, base === '#1a1c22' ? 0.3 : -0.6); g.fillRect(-S * 0.2, S * 0.56, S * 1.4, S * 0.09);
    for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? D : W; g.globalAlpha = 0.9; g.fillRect(S * 0.05 + i * 26, S * 0.70, 12, S * 0.22); }
    g.globalAlpha = 1; g.restore();
    g.fillStyle = D; g.beginPath(); g.arc(S * 0.70, S * 0.26, S * 0.15, 0, Math.PI * 2); g.fill();
    g.fillStyle = base; g.beginPath(); g.arc(S * 0.70, S * 0.26, S * 0.11, 0, Math.PI * 2); g.fill();
    g.strokeStyle = W; g.lineWidth = 6; g.strokeRect(S * 0.08, S * 0.06, S * 0.22, S * 0.12);
  } else if (skin === 'neon2088') {
    g.fillStyle = shade(base, -0.6); g.fillRect(0, 0, S, S);
    const glow = neon ? 22 : 12;
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (let pass = 0; pass < 2; pass++) {
      g.shadowColor = D; g.shadowBlur = pass === 0 ? glow * 2 : 0;
      g.strokeStyle = pass === 0 ? D : shade(D, 0.6); g.lineWidth = pass === 0 ? 9 : 3;
      const r2 = mulberry(2088);
      for (let i = 0; i < 26; i++) {
        let x = Math.floor(r2() * 16) * 64, y = Math.floor(r2() * 16) * 64;
        g.beginPath(); g.moveTo(x, y);
        const steps = 3 + Math.floor(r2() * 4);
        for (let k = 0; k < steps; k++) { if (r2() > 0.5) x += (r2() > 0.5 ? 1 : -1) * 64 * (1 + Math.floor(r2() * 2)); else y += (r2() > 0.5 ? 1 : -1) * 64 * (1 + Math.floor(r2() * 2)); g.lineTo(x, y); }
        g.stroke();
        g.fillStyle = pass === 0 ? D : W; g.beginPath(); g.arc(x, y, pass === 0 ? 12 : 6, 0, Math.PI * 2); g.fill();
      }
    }
    g.shadowBlur = 0;
    // grade sutil
    g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1; for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, S); g.moveTo(0, i * 64); g.lineTo(S, i * 64); g.stroke(); }
  }
}

export function getSkinTexture(skin, base, detail, neon) {
  if (!SKIN_IDS.has(skin)) skin = 'solida';
  if (!HEX_RE.test(base)) base = '#d91c3a';
  if (!HEX_RE.test(detail)) detail = '#f2f4f8';
  const key = skin + '|' + base.toLowerCase() + '|' + detail.toLowerCase() + '|' + (neon && skin === 'neon2088' ? 1 : 0);
  let e = TEX_CACHE.get(key);
  if (!e) {
    const c = document.createElement('canvas'); c.width = TEX_SIZE; c.height = TEX_SIZE;
    drawSkin(c.getContext('2d'), TEX_SIZE, skin, base, detail, neon);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.name = 'sk590_' + key;
    e = { tex, refs: 0, used: 0 }; TEX_CACHE.set(key, e); texMade++;
    trimCache();
  }
  e.used = ++texClock;
  return e;
}
function trimCache() {
  if (TEX_CACHE.size <= TEX_MAX) return;
  const arr = [...TEX_CACHE.entries()].filter(([, e]) => e.refs <= 0).sort((a, b) => a[1].used - b[1].used);
  while (TEX_CACHE.size > TEX_MAX && arr.length) { const [k, e] = arr.shift(); e.tex.dispose(); TEX_CACHE.delete(k); texDisposed++; }
}
function thumbDataURL(skin, base, detail, neon) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  drawSkin(c.getContext('2d'), 128, skin, base, detail, neon);
  return c.toDataURL('image/png');
}

// ------------------------------------------------------------------ util
const el = (tag, cls, txt, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (parent) parent.appendChild(e); return e; };
const isCar = (v) => !!(v && v.body && v.spec && !v.spec.boat && !v.spec.air && v.type !== 'moto' && Array.isArray(v.wheels));

function carBounds(v) {
  const sp = v.spec || {};
  const w = sp.w || 1.92, len = sp.len || 4.55, Bd = sp.body;
  const nose = Bd ? Bd.nose : len * 0.5, tail = Bd ? Bd.tail : -len * 0.5;
  const deck = Bd ? Bd.deck : (sp.offroad ? 1.32 : 0.92);
  const hoodY = Bd ? (Bd.hoodF + Bd.belt) * 0.5 + 0.03 : deck + 0.02;
  const hoodZ = Bd ? (Bd.nose + Bd.cabF) * 0.5 : len * 0.27;
  return { w, len, nose, tail, deck, hoodY, hoodZ, wr: sp.wr || 0.35 };
}

let HALO = null;
function glowHaloTex() {
  if (HALO) return HALO;
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 10, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.45, 'rgba(255,255,255,.55)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  HALO = new THREE.CanvasTexture(c); HALO.colorSpace = THREE.SRGBColorSpace;
  return HALO;
}

export class Skins590 {
  constructor(G) {
    this.G = G;
    this.isNeon = !!(G.isNeon || (G.SAVE_KEY && String(G.SAVE_KEY).startsWith('nd-')) || /neon/i.test(document.title || ''));
    this.storeKey = this.isNeon ? 'nd-skins590-v1' : 'mbd-skins590-v1';
    this.accent = this.isNeon ? '#29f0ff' : '#d4af5a';
    this.cars = Object.create(null);
    this.rejected = 0;
    this.open = false; this.tab = 'skins'; this.from = null;
    this.target = null; this.targetKey = null; this.garageId = null;
    this.stats = { opens: 0, oficina: 0, garagem: 0, celular: 0, pintura: 0, applied: 0, presets: 0, pops: 0, drives: 0 };
    this._camAngle = 0.8; this._applied = new Map(); this._tick = 0; this._spin = 0;
    this._load();
    this._css(); this._buildUI();
    this._hookVehicles();
    G.skins590 = this;
  }

  // ------------------------------------------------------------- persistência validada
  _load() {
    this.cars = Object.create(null);
    let raw = null;
    try { raw = localStorage.getItem(this.storeKey); } catch (e) { return false; }
    if (!raw) return true;
    try {
      if (raw.length > 200000) throw new Error('grande');
      const p = JSON.parse(raw);
      if (!p || typeof p !== 'object' || Array.isArray(p) || p.v !== 1 || !p.cars || typeof p.cars !== 'object' || Array.isArray(p.cars) || typeof p.sig !== 'string') throw new Error('formato');
      const clean = Object.create(null);
      const keys = Object.keys(p.cars);
      if (keys.length > 300) throw new Error('muitos');
      for (const k of keys) {
        if (BAD_KEYS.has(k) || !KEY_RE.test(k) || !Object.prototype.hasOwnProperty.call(p.cars, k)) { this.rejected++; continue; }
        const d = sanitize(p.cars[k]);
        if (!d) { this.rejected++; continue; }
        clean[k] = d;
      }
      if (this.rejected || p.sig !== sigOf(clean)) { this.rejected++; this.cars = Object.create(null); this._save(); return false; }
      this.cars = clean;
      return true;
    } catch (e) { this.rejected++; this.cars = Object.create(null); this._save(); return false; }
  }
  _save() {
    try { localStorage.setItem(this.storeKey, JSON.stringify({ v: 1, cars: this.cars, sig: sigOf(this.cars) })); } catch (e) { }
  }
  reloadFromStorage() { const ok = this._load(); this._applied.clear(); if (this.open) this._render(); return ok; }

  keyOf(v) {
    if (v && typeof v.g589 === 'string' && /^[a-z0-9_-]{1,40}$/.test(v.g589)) return 'g:' + v.g589;
    const t = v && v.type ? String(v.type).toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40) : 'sport';
    return 't:' + (t || 'sport');
  }
  has(key) { return typeof key === 'string' && Object.prototype.hasOwnProperty.call(this.cars, key); }
  dataOf(key) { return this.has(key) ? this.cars[key] : defaultData(); }
  getData(key) { if (!this.has(key)) { if (typeof key !== 'string' || !KEY_RE.test(key) || BAD_KEYS.has(key)) return defaultData(); this.cars[key] = defaultData(); } return this.cars[key]; }

  // altera um campo (validação estrita). Retorna true se aplicado.
  setField(key, field, value) {
    if (typeof key !== 'string' || !KEY_RE.test(key) || BAD_KEYS.has(key)) return false;
    if (typeof field !== 'string' || !FIELDS.includes(field) || BAD_KEYS.has(field)) return false;
    if ((field === 'base' || field === 'detail') && typeof value === 'string') value = value.toLowerCase();
    if (!validField(field, value)) return false;
    const d = this.getData(key);
    d[field] = value;
    this._save(); this.stats.applied++;
    this._applyKey(key);
    if (this.open) this._render();
    return true;
  }
  applyPreset(key, id) {
    if (typeof id !== 'string' || !Object.prototype.hasOwnProperty.call(PRESETS, id) || BAD_KEYS.has(id)) return false;
    if (typeof key !== 'string' || !KEY_RE.test(key)) return false;
    const src = PRESETS[id].d, d = this.getData(key);
    for (const f of FIELDS) if (validField(f, src[f])) d[f] = src[f];
    this._save(); this.stats.presets++;
    this._applyKey(key);
    if (this.open) this._render();
    return true;
  }
  resetKey(key) {
    if (typeof key !== 'string' || !KEY_RE.test(key)) return false;
    if (this.has(key)) delete this.cars[key];
    this._save(); this._applyKey(key, true);
    if (this.open) this._render();
    return true;
  }

  // ------------------------------------------------------------- aplicação visual
  _applyKey(key, force) {
    const G = this.G;
    for (const v of (G.vehicles || [])) if (isCar(v) && this.keyOf(v) === key) this.applyTo(v, force);
    const pv = G.player && G.player.vehicle;
    if (isCar(pv) && this.keyOf(pv) === key) this.applyTo(pv, force);
    if (key.startsWith('g:')) this._paintDisplay(key.slice(2));
  }

  _bodyMeshes(v) {
    const out = [];
    const grp = v._tun521Group;
    v.body.traverse(o => {
      if (!o.isMesh || !o.material) return;
      let cur = o, skip = false;
      while (cur && cur !== v.body) { if (cur === grp || cur === v._sk590Group || (cur.name && (cur.name.startsWith('tun_') || cur.name.startsWith('sk590')))) { skip = true; break; } cur = cur.parent; }
      if (skip) return;
      if (o.userData._sk590Base === undefined) o.userData._sk590Base = o.material;
      const m = o.userData._sk590Base;
      if (!m || Array.isArray(m) || !m.isMeshStandardMaterial || m.transparent || m.map) return;
      const em = m.emissive ? (m.emissive.r + m.emissive.g + m.emissive.b) : 0;
      if (em >= 0.25) return;
      if (!(m.roughness < 0.7 && m.metalness > 0.12)) return;
      if (!o.geometry || !o.geometry.attributes || !o.geometry.attributes.uv) return;
      out.push(o);
    });
    return out;
  }

  // Projeção planar de cima (u = largura, v = comprimento) em geometria clonada por malha,
  // para a skin aparecer igual em carrocerias extrudadas (UV em metros) e em caixas (UV 0..1).
  _projectUV(o, v) {
    try {
      if (!o.userData._sk590Geo0) o.userData._sk590Geo0 = o.geometry;
      if (o.userData._sk590GeoP) { o.geometry = o.userData._sk590GeoP; return; }
      const src = o.userData._sk590Geo0; const g = src.clone();
      v.body.updateMatrixWorld(true); o.updateMatrixWorld(true);
      const inv = v.body.matrixWorld.clone().invert();
      const m = inv.multiply(o.matrixWorld);
      const Bd = carBounds(v);
      const pos = g.attributes.position; const uv = new Float32Array(pos.count * 2);
      const p = new THREE.Vector3(), q = new THREE.Vector3(), r3 = new THREE.Vector3();
      const halfW = Math.max(0.5, Bd.w / 2 + 0.12), zLen = Math.max(1, Bd.nose - Bd.tail);
      const yMid = 0.75, ySpan = 1.5;
      const P = (i, out) => out.fromBufferAttribute(pos, i).applyMatrix4(m);
      const idx = g.index;
      const triCount = idx ? idx.count / 3 : pos.count / 3;
      // cada triângulo recebe a projeção do eixo dominante da sua normal (triplanar simplificado),
      // assim o desenho aparece no teto, no capô e também nas laterais.
      for (let t = 0; t < triCount; t++) {
        const ia = idx ? idx.getX(t * 3) : t * 3, ib = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, ic = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
        P(ia, p); P(ib, q); P(ic, r3);
        const e1 = q.clone().sub(p), e2 = r3.clone().sub(p); const n = e1.cross(e2);
        const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
        for (const i of [ia, ib, ic]) {
          P(i, p);
          let u, vv;
          if (ay >= ax && ay >= az) { u = 0.5 + p.x / (halfW * 2); vv = (p.z - Bd.tail) / zLen; }
          else if (ax >= az) { u = (p.z - Bd.tail) / zLen; vv = (p.y - yMid) / ySpan + 0.5; }
          else { u = 0.5 + p.x / (halfW * 2); vv = (p.y - yMid) / ySpan + 0.5; }
          uv[i * 2] = u; uv[i * 2 + 1] = vv;
        }
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      o.userData._sk590GeoP = g; o.geometry = g;
    } catch (e) { }
  }

  _releaseTex(v) {
    if (v._sk590TexEntry) { v._sk590TexEntry.refs--; v._sk590TexEntry = null; }
  }

  applyTo(v, force) {
    if (!isCar(v)) return false;
    const key = this.keyOf(v);
    if (!this.has(key)) { if (v._sk590Key) this._clear(v); this._applied.set(v, key + '|none'); return false; }
    const d = this.cars[key];
    const sig = key + '|' + FIELDS.map(f => d[f]).join(',');
    if (!force && v._sk590Sig === sig && v._sk590Group && v._sk590Group.parent) return true;
    this._clear(v, true);
    v._sk590Sig = sig; v._sk590Key = key;

    // 1) skin na carroceria
    const entry = getSkinTexture(d.skin, d.base, d.detail, this.isNeon);
    entry.refs++; v._sk590TexEntry = entry;
    const fin = FINISHES.find(f => f.id === d.finish) || FINISHES[0];
    const Phys = THREE.MeshPhysicalMaterial;
    const mat = new Phys({ color: 0xffffff, map: entry.tex, metalness: fin.metalness, roughness: fin.roughness, clearcoat: fin.clearcoat, clearcoatRoughness: 0.08 });
    if (fin.iri) { mat.iridescence = fin.iri; mat.iridescenceIOR = 1.6; }
    if (d.skin === 'camaleao') { mat.iridescence = Math.max(mat.iridescence || 0, 0.85); mat.iridescenceIOR = 1.8; mat.metalness = Math.max(mat.metalness, 0.7); }
    if (fin.id === 'cromado') { mat.color.setHex(0xdfe6ee); }
    const glowSkin = d.skin === 'neon2088';
    if (fin.glow || glowSkin) {
      mat.emissive = new THREE.Color(0xffffff); mat.emissiveMap = entry.tex;
      mat.emissiveIntensity = fin.glow ? (this.isNeon ? 0.95 : 0.45) : (this.isNeon ? 0.7 : 0.28);
    }
    mat.name = 'sk590_paint';
    v._sk590Mat = mat;
    const meshes = this._bodyMeshes(v);
    for (const o of meshes) { o.material = mat; this._projectUV(o, v); }
    v._sk590Meshes = meshes;

    // 2) peças 3D
    const Bd = carBounds(v);
    const grp = new THREE.Group(); grp.name = 'sk590_parts'; v.body.add(grp); v._sk590Group = grp;
    const carbon = new THREE.MeshStandardMaterial({ color: 0x15181e, metalness: 0.5, roughness: 0.35 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x0d0f13, metalness: 0.3, roughness: 0.6 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xd8e0ea, metalness: 0.95, roughness: 0.12 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xf2c230, metalness: 0.92, roughness: 0.18 });
    const detailMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(d.detail), metalness: 0.5, roughness: 0.3 });
    const neonRim = new THREE.MeshStandardMaterial({ color: this.isNeon ? 0x29f0ff : 0x66e6ff, emissive: this.isNeon ? 0x29f0ff : 0x33c8ee, emissiveIntensity: this.isNeon ? 2.2 : 1.1, metalness: 0.3, roughness: 0.2 });
    const add = (geo, m, x, y, z, name, rx = 0) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); if (rx) me.rotation.x = rx; if (name) me.name = name; grp.add(me); return me; };
    const w = Bd.w;

    // aerofólio
    if (d.spoiler !== 'nenhum') {
      const z = Bd.tail + 0.18, y = Bd.deck + 0.05, ws = w * 0.94;
      if (d.spoiler === 'lip') add(new THREE.BoxGeometry(ws * 0.9, 0.05, 0.22), mat, 0, y + 0.03, z - 0.05, 'sk590_spoiler_lip', 0.25);
      if (d.spoiler === 'gt' || d.spoiler === 'dupla') {
        const hgt = d.spoiler === 'gt' ? 0.36 : 0.42;
        for (const sx of [-1, 1]) { add(new THREE.BoxGeometry(0.05, hgt, 0.16), carbon, sx * ws * 0.32, y + hgt / 2, z, 'sk590_spoiler_st'); add(new THREE.BoxGeometry(0.035, 0.14, 0.36), detailMat, sx * ws * 0.5, y + hgt, z - 0.02, 'sk590_spoiler_ep'); }
        add(new THREE.BoxGeometry(ws, 0.04, 0.3), d.spoiler === 'gt' ? mat : carbon, 0, y + hgt, z - 0.03, 'sk590_spoiler_' + d.spoiler, -0.1);
        if (d.spoiler === 'dupla') add(new THREE.BoxGeometry(ws, 0.035, 0.24), carbon, 0, y + hgt * 0.55, z + 0.02, 'sk590_spoiler_dupla2', -0.05);
      }
    }
    // body kit: splitter dianteiro + saias + difusor
    if (d.kit !== 'original') {
      const lvl = d.kit === 'street' ? 1 : d.kit === 'wide' ? 2 : 3;
      const ext = 0.04 * lvl;
      add(new THREE.BoxGeometry(w + ext * 2, 0.05, 0.28 + lvl * 0.06), carbon, 0, 0.2, Bd.nose + 0.08 + lvl * 0.03, 'sk590_kit_splitter');
      for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.08 + ext, 0.1 + lvl * 0.02, Math.max(1.2, (Bd.nose - Bd.tail) * 0.55)), lvl === 3 ? detailMat : carbon, sx * (w / 2 + ext / 2), 0.26, (Bd.nose + Bd.tail) * 0.1, 'sk590_kit_saia');
      add(new THREE.BoxGeometry(w * 0.92, 0.12 + lvl * 0.03, 0.26), carbon, 0, 0.24, Bd.tail - 0.08, 'sk590_kit_difusor');
      if (lvl >= 2) for (let i = -2; i <= 2; i++) add(new THREE.BoxGeometry(0.025, 0.14, 0.24), dark, i * w * 0.16, 0.22, Bd.tail - 0.1, 'sk590_kit_aleta');
      if (lvl === 3) for (const sx of [-1, 1]) { add(new THREE.BoxGeometry(0.03, 0.22, 0.3), detailMat, sx * (w / 2 + 0.1), 0.36, Bd.nose - 0.05, 'sk590_kit_canard'); }
    }
    // capô
    if (d.capo !== 'original') {
      const hy = Bd.hoodY + 0.02, hz = Bd.hoodZ;
      if (d.capo === 'entrada') { add(new THREE.BoxGeometry(w * 0.42, 0.07, 0.5), carbon, 0, hy + 0.035, hz, 'sk590_capo_entrada'); add(new THREE.BoxGeometry(w * 0.36, 0.03, 0.08), dark, 0, hy + 0.075, hz + 0.2, 'sk590_capo_boca'); }
      if (d.capo === 'duplo') for (const sx of [-1, 1]) { add(new THREE.BoxGeometry(w * 0.22, 0.08, 0.42), carbon, sx * w * 0.2, hy + 0.04, hz, 'sk590_capo_duplo'); add(new THREE.BoxGeometry(w * 0.18, 0.03, 0.07), dark, sx * w * 0.2, hy + 0.085, hz + 0.17, 'sk590_capo_boca'); }
      if (d.capo === 'carbono') { const cm = new THREE.MeshStandardMaterial({ color: 0x1a1d23, metalness: 0.55, roughness: 0.32 }); const tx = getSkinTexture('carbono', '#1a1d23', '#888888', false); cm.map = tx.tex; cm.color.setHex(0xffffff); add(new THREE.BoxGeometry(w * 0.8, 0.025, Math.max(0.8, (Bd.nose - hz) * 1.3)), cm, 0, hy, hz - 0.05, 'sk590_capo_carbono'); }
    }
    // rodas
    v._sk590WheelOverlays = [];
    if (d.rodas !== 'original' && Array.isArray(v.wheels)) {
      const r = Bd.wr * 0.64;
      const rm = d.rodas === 'dourado' ? gold : d.rodas === 'neon' ? neonRim : d.rodas === 'multi' ? chrome : chrome;
      const spokes = d.rodas === 'sport5' ? 5 : d.rodas === 'multi' ? 12 : d.rodas === 'dourado' ? 7 : 6;
      for (const wh of v.wheels) {
        if (!wh) continue;
        const rg = new THREE.Group(); rg.name = 'sk590_roda_' + d.rodas;
        for (const side of [-1, 1]) {
          const xo = side * 0.16;
          const ring = new THREE.Mesh(new THREE.TorusGeometry(r, d.rodas === 'neon' ? 0.03 : 0.022, 6, 20), rm); ring.rotation.y = Math.PI / 2; ring.position.x = xo; rg.add(ring);
          const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.22, r * 0.22, 0.03, 10), d.rodas === 'dourado' ? gold : dark); hub.rotation.z = Math.PI / 2; hub.position.x = xo; rg.add(hub);
          for (let s = 0; s < spokes; s++) {
            const a = (s / spokes) * Math.PI * 2;
            const spk = new THREE.Mesh(new THREE.BoxGeometry(0.022, r * 0.9, d.rodas === 'multi' ? 0.02 : 0.04), rm);
            spk.position.set(xo, Math.sin(a) * r * 0.45, Math.cos(a) * r * 0.45); spk.rotation.x = a + (d.rodas === 'multi' ? 0.3 : 0); rg.add(spk);
          }
        }
        wh.add(rg); v._sk590WheelOverlays.push(rg);
      }
    }
    // neon sob o chassi: plano emissivo + halo aditivo (zero luz dinâmica)
    v._sk590Under = null;
    if (d.under !== 'off' && UNDER_HEX[d.under] != null) {
      const hex = UNDER_HEX[d.under];
      const ug = new THREE.Group(); ug.name = 'sk590_underglow';
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(w + 1.6, (Bd.nose - Bd.tail) + 1.0), new THREE.MeshBasicMaterial({ color: hex, map: glowHaloTex(), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      halo.rotation.x = -Math.PI / 2; halo.position.y = 0.06; halo.name = 'sk590_under_halo'; ug.add(halo);
      const stripMat = new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 2.4, toneMapped: false });
      for (const sx of [-1, 1]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, (Bd.nose - Bd.tail) * 0.7), stripMat); s.position.set(sx * w * 0.42, 0.17, 0); ug.add(s); }
      for (const zz of [Bd.nose * 0.8, Bd.tail * 0.8]) { const s = new THREE.Mesh(new THREE.BoxGeometry(w * 0.8, 0.03, 0.06), stripMat); s.position.set(0, 0.17, zz); ug.add(s); }
      v.root.add(ug); v._sk590Under = ug;
    }
    // escapamento
    v._sk590Flames = [];
    if (d.escape !== 'original') {
      const tips = d.escape === 'duplo' ? [-0.32, 0.32] : [-0.46, -0.3, 0.3, 0.46];
      for (const tx of tips) {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.07, 0.26, 12, 1, true), chrome); pipe.rotation.x = Math.PI / 2; pipe.position.set(tx * w, 0.3, Bd.tail - 0.1); pipe.name = 'sk590_escape'; grp.add(pipe);
        const fl = new THREE.Group(); fl.name = 'sk590_chama';
        const outer = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.55, 8), new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
        const core = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.36, 8), new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
        outer.rotation.x = -Math.PI / 2; core.rotation.x = -Math.PI / 2; outer.position.z = -0.28; core.position.z = -0.18;
        fl.add(outer, core); fl.position.set(tx * w, 0.3, Bd.tail - 0.24); fl.visible = false;
        grp.add(fl); v._sk590Flames.push(fl);
      }
    }
    this._applied.set(v, sig);
    return true;
  }

  _clear(v, keepSig) {
    if (v._sk590Meshes) for (const o of v._sk590Meshes) { if (o.userData._sk590Base) o.material = o.userData._sk590Base; if (o.userData._sk590Geo0) o.geometry = o.userData._sk590Geo0; }
    v._sk590Meshes = null;
    if (v._sk590Mat) { v._sk590Mat.dispose(); v._sk590Mat = null; }
    this._releaseTex(v);
    const drop = (g) => { if (!g) return; if (g.parent) g.parent.remove(g); g.traverse(o => { if (o.isMesh) { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.name !== 'sk590_shared') o.material.dispose(); } }); };
    drop(v._sk590Group); v._sk590Group = null;
    drop(v._sk590Under); v._sk590Under = null;
    if (v._sk590WheelOverlays) for (const g of v._sk590WheelOverlays) drop(g);
    v._sk590WheelOverlays = null; v._sk590Flames = null;
    if (!keepSig) { v._sk590Sig = null; v._sk590Key = null; }
  }

  // vitrines da Garagem 50: aplica a skin no carro exposto
  _paintDisplay(id) {
    const GR = this.G.garagem589; if (!GR || !Array.isArray(GR.slots)) return;
    const s = GR.slots.find(s => s.c && s.c.id === id); if (!s || !s.mesh || s.kind !== 'car') return;
    const key = 'g:' + id;
    if (!this.has(key)) { if (s._sk590) { GR._paintDisplay(s); s._sk590 = null; if (s._sk590Entry) { s._sk590Entry.refs--; s._sk590Entry = null; } } return; }
    const d = this.cars[key];
    const entry = getSkinTexture(d.skin, d.base, d.detail, this.isNeon);
    if (s._sk590Entry !== entry) { if (s._sk590Entry) s._sk590Entry.refs--; entry.refs++; s._sk590Entry = entry; }
    const fin = FINISHES.find(f => f.id === d.finish) || FINISHES[0];
    if (!s._sk590Mat) s._sk590Mat = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const m = s._sk590Mat; m.map = entry.tex; m.metalness = fin.metalness; m.roughness = fin.roughness; m.vertexColors = true;
    if (fin.glow || d.skin === 'neon2088') { m.emissive = new THREE.Color(0xffffff); m.emissiveMap = entry.tex; m.emissiveIntensity = this.isNeon ? 0.8 : 0.35; } else { m.emissiveMap = null; m.emissive = new THREE.Color(0x000000); }
    m.needsUpdate = true;
    s.mesh.material = m; s._sk590 = true;
  }

  // ------------------------------------------------------------- hooks de física/visual
  _hookVehicles() {
    const self = this;
    if (!Vehicle.prototype._sk590DriveHooked) {
      Vehicle.prototype._sk590DriveHooked = true;
      const od = Vehicle.prototype.drive;
      Vehicle.prototype.drive = function (dt, inp, others, t) {
        let saved = null, savedN = null, d = null;
        if (!this.npc && isCar(this)) {
          const key = self.keyOf(this);
          if (self.has(key)) {
            d = self.cars[key];
            if (d.turbo >= 1 && !this.tune) this.tune = { paint: this.color || 0xff2d55, accent: 0xffffff, rim: 0xd0d6e0, style: 0, text: 'SOLARA', num: 59, _sk590: true };
            saved = { max: this.spec.max, acc: this.spec.acc, brake: this.spec.brake, grip: this.spec.grip, steer: this.spec.steer };
            savedN = NITRO.lvl;
            this.spec.max = saved.max * (1 + d.motor * 0.07);
            this.spec.acc = saved.acc * (1 + d.motor * 0.06 + d.turbo * 0.09);
            this.spec.brake = saved.brake * (1 + d.freios * 0.14);
            this.spec.grip = saved.grip * (1 + d.pneus * 0.10);
            this.spec.steer = saved.steer * (1 + d.pneus * 0.04);
            if (d.turbo > NITRO.lvl) NITRO.lvl = d.turbo;
          }
        }
        const wasBoost = !!this.boosting;
        const r = od.call(this, dt, inp, others, t);
        if (saved) {
          this.spec.max = saved.max; this.spec.acc = saved.acc; this.spec.brake = saved.brake; this.spec.grip = saved.grip; this.spec.steer = saved.steer;
          NITRO.lvl = savedN;
          if (d.turbo > 0 && this.tune && !this.boosting) this.nitro = Math.min(1, this.nitro + dt * 0.035 * d.turbo);
          if (d.escape !== 'original') {
            const thr = inp && inp.y > 0.3;
            if ((this.boosting && Math.random() < dt * 3) || (wasBoost && !this.boosting) || (thr && Math.random() < dt * 0.35 && (this.vf || 0) > 8)) { this._sk590PopUntil = performance.now() + 110; self.stats.pops++; }
          }
          this._sk590Thr = !!(inp && inp.y > 0.3);
        }
        return r;
      };
      const os = Vehicle.prototype.sync;
      Vehicle.prototype.sync = function (dt) {
        os.call(this, dt);
        if (this._sk590Key) {
          const d = self.has(this._sk590Key) ? self.cars[this._sk590Key] : null;
          if (d) {
            const off = d.susp === 'street' ? -0.07 : d.susp === 'corrida' ? -0.13 : d.susp === 'offroad' ? 0.16 : 0;
            if (off) this.body.position.y += off;
            this._sk590SyncSusp = true;
            if (d.susp === 'offroad' && Array.isArray(this.wheels)) { /* altura já aplicada no corpo */ }
            if (this._sk590Flames && this._sk590Flames.length) {
              const on = !!this.boosting || (this._sk590PopUntil || 0) > performance.now();
              for (const f of this._sk590Flames) { f.visible = on; if (on) { const k = 0.8 + Math.random() * 0.7 + (this.boosting ? 0.6 : 0); f.scale.set(1, 1, k); } }
            }
          }
        }
      };
    }
  }

  // manutenção: reaplica quando outro sistema troca material/peças, reaplica vitrines, integra botões
  _maintain() {
    const G = this.G;
    this._integrate();
    const list = (G.vehicles || []).slice();
    const pv = G.player && G.player.vehicle; if (pv && !list.includes(pv)) list.push(pv);
    for (const v of list) {
      if (!isCar(v)) continue;
      const key = this.keyOf(v);
      if (!this.has(key)) { if (v._sk590Key) this._clear(v); continue; }
      const d = this.cars[key];
      const sig = key + '|' + FIELDS.map(f => d[f]).join(',');
      let stale = v._sk590Sig !== sig || !v._sk590Group || !v._sk590Group.parent;
      if (!stale && v._sk590Meshes && v._sk590Mat) for (const o of v._sk590Meshes) if (o.material !== v._sk590Mat) { stale = true; break; }
      if (!stale && v._sk590Meshes && v._sk590Meshes.length === 0) { stale = (this._tick % 8) === 0; }
      if (stale) this.applyTo(v, true);
    }
    // limpa registros de veículos removidos
    if ((this._tick % 20) === 0) for (const v of [...this._applied.keys()]) if (!list.includes(v)) { this._releaseTex(v); this._applied.delete(v); }
    const GR = G.garagem589;
    if (GR && Array.isArray(GR.slots)) for (const k of Object.keys(this.cars)) if (k.startsWith('g:')) { const s = GR.slots.find(s => s.c && s.c.id === k.slice(2)); if (s && s.mesh && s.kind === 'car' && s.mesh.material !== s._sk590Mat) this._paintDisplay(k.slice(2)); }
  }

  // carros parados nem sempre passam por sync: aplica a altura da suspensão sem acumular
  _suspParked() {
    const G = this.G; const list = (G.vehicles || []).slice();
    const pv = G.player && G.player.vehicle; if (pv && !list.includes(pv)) list.push(pv);
    if (this.target && !list.includes(this.target)) list.push(this.target);
    for (const v of list) {
      if (!isCar(v) || !v._sk590Key) continue;
      if (v._sk590SyncSusp) { v._sk590SyncSusp = false; v._sk590ParkOff = 0; continue; }
      const d = this.has(v._sk590Key) ? this.cars[v._sk590Key] : null; if (!d) continue;
      const off = d.susp === 'street' ? -0.07 : d.susp === 'corrida' ? -0.13 : d.susp === 'offroad' ? 0.16 : 0;
      const prev = v._sk590ParkOff || 0;
      if (off !== prev) { v.body.position.y += off - prev; v._sk590ParkOff = off; }
    }
  }

  // ------------------------------------------------------------- integração com oficina, pintura e garagem
  _integrate() {
    const G = this.G;
    // Oficina de tunagem (tunagem521): botão no topo do painel
    const panel = document.getElementById('tun521Panel');
    if (panel && !document.getElementById('sk590BtnOficina')) {
      const tabs = panel.querySelector('.tun521Tabs');
      const b = el('button', 'sk590Entry', '🎨 Skins 3D & Tunagem'); b.type = 'button'; b.id = 'sk590BtnOficina';
      b.onclick = () => this.openStudio('oficina');
      if (tabs) panel.insertBefore(b, tabs); else panel.appendChild(b);
    }
    // Cabine de pintura (G.paint)
    const pp = document.getElementById('pintPanel');
    if (pp && !document.getElementById('sk590BtnPintura')) {
      const b = el('button', 'sk590Entry pint', '🎨 Skins 3D & Tunagem'); b.type = 'button'; b.id = 'sk590BtnPintura';
      b.onclick = (e) => { e.stopPropagation(); this.openStudio('pintura'); };
      pp.appendChild(b);
    }
    // Garagem 50: botão no detalhe do veículo selecionado
    const GR = G.garagem589;
    if (GR && GR.detEl && GR.open) {
      const c = GR.catalog[GR.sel];
      const land = c && !['heli', 'plane', 'boat', 'jetski', 'fly'].includes(c.tipo);
      let b = document.getElementById('sk590BtnGaragem');
      if (land && !b) {
        const act = GR.detEl.querySelector('.act') || GR.detEl;
        b = el('button', 'sk590Entry', '🎨 Skins 3D & Tunagem'); b.type = 'button'; b.id = 'sk590BtnGaragem';
        b.onclick = () => this.openStudio('garagem', c.id);
        act.appendChild(b);
      } else if (!land && b) b.remove();
    }
  }

  _hookPhone() {
    const ui = this.G.ui;
    if (!ui || typeof ui.phoneHome !== 'function' || ui._sk590Hooked) return;
    ui._sk590Hooked = true;
    const oh = ui.phoneHome.bind(ui);
    ui.phoneHome = () => {
      oh();
      const apps = document.querySelector('#phBody .apps'); if (!apps || apps.querySelector('[data-p="skins590"]')) return;
      const b = document.createElement('button'); b.className = 'app'; b.type = 'button'; b.dataset.p = 'skins590';
      const i = document.createElement('i'); i.style.background = 'linear-gradient(135deg,#6b7280,' + this.accent + ')'; i.textContent = '🎨'; b.appendChild(i); b.appendChild(document.createTextNode('Oficina 3D'));
      b.onclick = (e) => { e.stopPropagation(); if (ui.closePhone) ui.closePhone(); this.openStudio('celular'); };
      apps.appendChild(b);
    };
    if (typeof ui.phonePage === 'function') { const op = ui.phonePage.bind(ui); ui.phonePage = (p) => { if (p === 'skins590') { if (ui.closePhone) ui.closePhone(); this.openStudio('celular'); return; } op(p); }; }
  }

  _resolvePlayerCar() {
    const G = this.G;
    if (isCar(G.player && G.player.vehicle)) return G.player.vehicle;
    if (isCar(G.sigCar)) return G.sigCar;
    if (Array.isArray(G.vehicles)) { const f = G.vehicles.find(v => isCar(v) && !v.npc) || G.vehicles.find(v => isCar(v)); if (f) return f; }
    if (typeof G.callCar === 'function') { try { G.callCar(); } catch (e) { } if (isCar(G.sigCar)) return G.sigCar; }
    return null;
  }

  openStudio(from, garageId) {
    const G = this.G;
    from = ['oficina', 'garagem', 'celular', 'pintura'].includes(from) ? from : 'celular';
    let v = null;
    if (from === 'garagem' && typeof garageId === 'string' && G.garagem589 && G.garagem589.byId && G.garagem589.byId.has(garageId)) {
      const GR = G.garagem589;
      GR.close();
      const c = GR.byId.get(garageId);
      if (['heli', 'plane', 'boat', 'jetski', 'fly'].includes(c.tipo)) return false;
      GR.drive(garageId);
      v = G.player.vehicle;
      if (!isCar(v)) return false;
      v.g589 = garageId;
      this.garageId = garageId;
    } else {
      this.garageId = null;
      const T = G._tun521; if (T && T.open && typeof T.closeGarage === 'function') T.closeGarage();
      if (G.paint && G.paint.state === 'menu' && typeof G.paint.close === 'function') { try { G.paint.close(true); } catch (e) { } }
      if (G.phoneOpen && G.ui && G.ui.closePhone) G.ui.closePhone();
      v = this._resolvePlayerCar();
      if (!v) { if (G.ui && G.ui.toast) G.ui.toast('Entre em um carro ou chame seu veículo para abrir a Oficina 3D.', 2400); return false; }
    }
    this.target = v; this.targetKey = this.keyOf(v); this.from = from;
    this.getData(this.targetKey);
    this.applyTo(v, true);
    this.open = true; this.stats.opens++; if (this.stats[from] != null) this.stats[from]++;
    this._wasPaused = !!G.paused;
    this.root.hidden = false;
    document.body.classList.add('sk590Open');
    this._render();
    return true;
  }
  close(drive) {
    if (!this.open) return;
    this.open = false; this.root.hidden = true;
    document.body.classList.remove('sk590Open');
    if (drive) { this.stats.drives++; const G = this.G; if (this.target && G.player && G.player.vehicle !== this.target && typeof G.enterCar === 'function' && this.target.root && this.target.root.parent) { try { if (G.player.vehicle) G.leaveCar && G.leaveCar(true); G.enterCar(this.target); if (G.snapCam) G.snapCam(); } catch (e) { } } }
    if (this.from === 'oficina' && !drive) { const T = this.G._tun521; if (T && typeof T.openGarage === 'function') { try { T.openGarage(); } catch (e) { } } }
    if (this.from === 'garagem' && !drive && this.G.garagem589) { try { this.G.garagem589.openPanel(this.garageId); } catch (e) { } }
  }

  cam(camera, dt) {
    if (!this.open || !this.target) return false;
    const v = this.target;
    this._camAngle += Math.min(0.05, dt || 0.016) * 0.38;
    const len = (v.spec && v.spec.len) || 4.5;
    const portrait = innerHeight > innerWidth;
    const dist = len * (portrait ? 1.75 : 1.5);
    const ang = (v.h || 0) + this._camAngle;
    camera.position.set(v.x + Math.sin(ang) * dist, v.y + (portrait ? 2.6 : 2.0), v.z + Math.cos(ang) * dist);
    // desloca o enquadramento para o carro aparecer na área livre (esquerda no PC, topo no celular)
    const tx = v.x, tz = v.z;
    camera.lookAt(tx, v.y + 0.7, tz);
    if (!portrait) { camera.rotation.y += 0.0; camera.translateX(dist * 0.22); }
    else camera.translateY(-dist * 0.28);
    return true;
  }

  update(dt) {
    this._tick++;
    if (!this._phoneDone) { this._hookPhone(); this._phoneDone = !!(this.G.ui && this.G.ui._sk590Hooked); }
    if ((this._tick % 6) === 0 || this.open) this._maintain();
    this._suspParked();
    if (this.open && this.target && (!this.target.root || !this.target.root.parent)) this.close(true);
  }

  // ------------------------------------------------------------- interface
  _css() {
    if (document.getElementById('sk590css')) return;
    const s = document.createElement('style'); s.id = 'sk590css';
    const a = this.accent;
    s.textContent = '.sk590Entry{display:block;width:calc(100% - 20px);margin:6px 10px;padding:9px 10px;font:600 14px system-ui,sans-serif;color:#fff;background:linear-gradient(135deg,#3a4150,#2a2f3a);border:1px solid ' + a + ';border-radius:10px;cursor:pointer}'
      + '#g589 .sk590Entry{width:auto;margin:0}#pintPanel .sk590Entry{width:auto;margin:8px auto}'
      + '#sk590{position:fixed;top:0;right:0;bottom:0;width:min(420px,44vw);z-index:70;display:flex;flex-direction:column;background:rgba(24,27,33,.94);color:#e8eaee;border-left:1px solid #4a5160;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;box-shadow:-8px 0 30px #0008}'
      + '#sk590[hidden]{display:none}#sk590 header{display:flex;align-items:center;gap:6px;padding:8px 10px;background:#262b34;border-bottom:1px solid #3a4150}#sk590 header b{flex:1;font-size:15px}'
      + '#sk590 button{font:inherit;color:inherit;background:#343b48;border:1px solid #4c5566;border-radius:9px;padding:6px 9px;cursor:pointer}#sk590 button.on{background:#56607a;border-color:' + a + '}'
      + '#sk590 .tabs{display:flex;flex-wrap:wrap;gap:4px;padding:6px 8px}#sk590 .tabs button{font-size:13px;padding:5px 8px}'
      + '#sk590 .body{flex:1;overflow:auto;padding:4px 10px 10px}#sk590 h4{margin:8px 0 4px;font-size:13px;opacity:.85;font-weight:600}'
      + '#sk590 .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}#sk590 .sk{display:flex;flex-direction:column;align-items:center;gap:3px;padding:4px;font-size:11px;text-align:center}#sk590 .sk img{width:100%;aspect-ratio:1;border-radius:6px;display:block;background:#111}@media (min-width:641px) and (orientation:landscape){#sk590 .sk img{aspect-ratio:auto;height:74px;object-fit:cover}#sk590 .sk{font-size:10.5px;padding:3px}}'
      + '#sk590 .row{display:flex;flex-wrap:wrap;gap:5px;margin:3px 0}#sk590 .row button{font-size:13px}'
      + '#sk590 .sw button{width:30px;height:30px;padding:0;border-radius:50%}#sk590 .sw button.on{outline:3px solid #fff}'
      + '#sk590 .pf{display:flex;align-items:center;gap:6px;margin:4px 0}#sk590 .pf span{flex:1;font-size:13px}#sk590 .pf i{display:inline-block;width:22px;height:8px;border-radius:3px;background:#2c323d;margin-right:2px}#sk590 .pf i.f{background:' + a + '}'
      + '#sk590 footer{display:flex;gap:6px;padding:8px 10px;border-top:1px solid #3a4150;background:#22262e}#sk590 footer button{flex:1}#sk590 .go{background:#3f6b4a;border-color:#6fae7e}'
      + '#sk590 .pre{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}'
      + '@media (max-width:640px),(orientation:portrait){#sk590{top:auto;left:0;right:0;width:auto;height:56vh;border-left:0;border-top:1px solid #4a5160}#sk590 .grid{grid-template-columns:repeat(4,1fr)}}';
    document.head.appendChild(s);
  }
  _buildUI() {
    const r = el('div', null, null, document.body); r.id = 'sk590'; r.hidden = true; r.setAttribute('role', 'dialog'); r.setAttribute('aria-label', 'Skins 3D e Tunagem');
    const hd = el('header', null, null, r); this.titleEl = el('b', null, '🎨 Skins 3D & Tunagem', hd);
    const rs = el('button', null, '↺ Original', hd); rs.type = 'button'; rs.onclick = () => this.resetKey(this.targetKey);
    const bx = el('button', null, '✕', hd); bx.type = 'button'; bx.setAttribute('aria-label', 'Fechar'); bx.onclick = () => this.close(false);
    const tabs = el('div', 'tabs', null, r); this.tabBtns = {};
    for (const [id, lab] of [['skins', '🎨 Skins'], ['pintura', '✨ Acabamento & Cores'], ['pecas', '🔧 Peças 3D'], ['perf', '⚡ Desempenho'], ['presets', '⭐ Presets']]) {
      const b = el('button', null, lab, tabs); b.type = 'button'; b.dataset.tab = id; b.onclick = () => { this.tab = id; this._render(); }; this.tabBtns[id] = b;
    }
    this.bodyEl = el('div', 'body', null, r);
    const ft = el('footer', null, null, r);
    const back = el('button', null, '↩ Voltar', ft); back.type = 'button'; back.onclick = () => this.close(false);
    const go = el('button', 'go', '🚗 Dirigir agora', ft); go.type = 'button'; go.onclick = () => this.close(true);
    this.root = r;
    window.addEventListener('keydown', (e) => { if (e.code === 'Escape' && this.open) { e.preventDefault(); e.stopPropagation(); this.close(false); } }, true);
  }
  _render() {
    if (!this.targetKey) return;
    const d = this.dataOf(this.targetKey), key = this.targetKey;
    for (const k in this.tabBtns) this.tabBtns[k].classList.toggle('on', k === this.tab);
    const v = this.target;
    const nm = this.garageId && this.G.garagem589 && this.G.garagem589.byId.get(this.garageId) ? this.G.garagem589.byId.get(this.garageId).nome : (v && v.spec && v.spec.name) || 'Veículo';
    this.titleEl.textContent = '🎨 Skins 3D & Tunagem · ' + nm;
    const bd = this.bodyEl; bd.replaceChildren();
    const pick = (f, val) => () => this.setField(key, f, val);
    if (this.tab === 'skins') {
      el('h4', null, 'Skins 3D em alta resolução (1024×1024) — ' + SKINS.length + ' skins originais', bd);
      const g = el('div', 'grid', null, bd);
      for (const s of SKINS) {
        const b = el('button', 'sk' + (d.skin === s.id ? ' on' : ''), null, g); b.type = 'button'; b.dataset.skin = s.id; b.title = s.desc;
        const im = el('img', null, null, b); im.alt = s.nome; im.src = thumbDataURL(s.id, d.base, d.detail, this.isNeon);
        el('span', null, s.nome, b);
        b.onclick = pick('skin', s.id);
      }
    } else if (this.tab === 'pintura') {
      el('h4', null, 'Acabamento da pintura', bd);
      const fr = el('div', 'row', null, bd);
      for (const f of FINISHES) { const b = el('button', d.finish === f.id ? 'on' : '', f.nome + (f.id === 'neon' && this.isNeon ? ' 2088' : ''), fr); b.type = 'button'; b.dataset.finish = f.id; b.onclick = pick('finish', f.id); }
      el('h4', null, 'Cor base', bd);
      const sw = el('div', 'row sw', null, bd);
      for (const [hex, n] of PALETTE) { const b = el('button', d.base === hex ? 'on' : '', null, sw); b.type = 'button'; b.dataset.base = hex; b.style.background = hex; b.title = n; b.setAttribute('aria-label', 'Cor base ' + n); b.onclick = pick('base', hex); }
      el('h4', null, 'Cor secundária / detalhe', bd);
      const sw2 = el('div', 'row sw', null, bd);
      for (const [hex, n] of PALETTE) { const b = el('button', d.detail === hex ? 'on' : '', null, sw2); b.type = 'button'; b.dataset.detail = hex; b.style.background = hex; b.title = n; b.setAttribute('aria-label', 'Cor de detalhe ' + n); b.onclick = pick('detail', hex); }
    } else if (this.tab === 'pecas') {
      for (const k of Object.keys(PARTS)) {
        el('h4', null, PARTS[k].nome, bd);
        const r = el('div', 'row', null, bd);
        for (const [id, n] of PARTS[k].opts) { const b = el('button', d[k] === id ? 'on' : '', n, r); b.type = 'button'; b.dataset.part = k; b.dataset.opt = id; b.onclick = pick(k, id); }
      }
    } else if (this.tab === 'perf') {
      el('h4', null, 'Tunagem de desempenho (níveis 0 a 3) — efeito real ao dirigir', bd);
      for (const p of PERF) {
        const row = el('div', 'pf', null, bd);
        const lab = el('span', null, p.nome + ' · ' + p.desc, row);
        for (let i = 1; i <= 3; i++) el('i', i <= d[p.id] ? 'f' : '', null, row);
        const m = el('button', null, '−', row); m.type = 'button'; m.onclick = () => this.setField(key, p.id, Math.max(0, d[p.id] - 1));
        el('b', null, String(d[p.id]), row);
        const pl = el('button', null, '+', row); pl.type = 'button'; pl.dataset.perf = p.id; pl.onclick = () => this.setField(key, p.id, Math.min(3, d[p.id] + 1));
      }
    } else if (this.tab === 'presets') {
      el('h4', null, 'Presets rápidos', bd);
      const g = el('div', 'pre', null, bd);
      for (const id of Object.keys(PRESETS)) { const b = el('button', null, PRESETS[id].nome, g); b.type = 'button'; b.dataset.preset = id; b.onclick = () => this.applyPreset(key, id); }
    }
  }

  debug() {
    const v = this.target || (this.G.player && this.G.player.vehicle);
    const parts = [];
    if (v && v._sk590Group) v._sk590Group.traverse(o => { if (o.name) parts.push(o.name); });
    if (v && v._sk590Under) parts.push('sk590_underglow');
    if (v && v._sk590WheelOverlays) parts.push('rodas:' + v._sk590WheelOverlays.length);
    let mapped = 0, canvas = 0, total = 0;
    if (v && v._sk590Meshes) for (const o of v._sk590Meshes) { total++; if (o.material && o.material.map) { mapped++; if (o.material.map.isCanvasTexture) canvas++; } }
    return {
      open: this.open, from: this.from, key: this.targetKey, data: this.targetKey ? Object.assign({}, this.dataOf(this.targetKey)) : null,
      parts, bodyMeshes: total, mappedMeshes: mapped, canvasTextures: canvas, texCache: TEX_CACHE.size, texMade, texDisposed,
      rejected: this.rejected, saved: Object.keys(this.cars).length, stats: Object.assign({}, this.stats), storeKey: this.storeKey,
      finish: v && v._sk590Mat ? { metalness: v._sk590Mat.metalness, roughness: v._sk590Mat.roughness, emissive: v._sk590Mat.emissiveIntensity } : null,
    };
  }
}
