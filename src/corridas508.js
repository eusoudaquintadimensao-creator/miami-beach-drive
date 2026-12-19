// t514: FESTIVAL SOLARA — 50 corridas de mundo aberto estilo festival espalhadas pela orla, centro, pontes, marina e glades.
// Pool leve de portais 3D (8 ativos mais próximos), cartão "Aceitar corrida" a ~30 m (a pé ou de carro)
// com escolha de dificuldade (Fácil/Média/Difícil) e distâncias (Curta/Média/Longa/Ultra Longa),
// sinalização de curvas auditada geometricamente (100% direção certa, de frente ao piloto e zero obstruções),
// cones luminosos + carros/caminhões bloqueando saídas erradas com colisão, 3 rivais IA, carros de evento dirigíveis e recordes salvos.
import * as THREE from 'three';
import { HOOKS, groundY, surfaceY, isRoad, addBox, removeBox, BOXES, rayBlock, collide } from './world.js';
import { Vehicle } from './vehicles.js';
import { canvasTex } from './util.js';

export const FESTIVAL = {
  brand: 'FESTIVAL SOLARA',
  storageKey: 'solara-corridas510-v1',
  signBg: '#0c2338',
  signBorder: '#ffb703',
  rivalColors: [0xff3b5c, 0x00c8ff, 0x8be836],
  rivalNames: ['Léo Turbo', 'Maya Brisa', 'Rafa Onda'],
  eventCarTexts: ['FESTIVAL SOLARA', 'ORLA GT', 'SOLARA RUSH'],
  races: [
    // 1-7: Sprint na Orla
    { id: 'orla', name: 'Sprint da Orla Dourada', cat: 'Sprint na Orla', laps: 1, color: 0xffb703, hex: '#ffb703', rewards: [35,22,14,8], pts: [[300,390],[300,150],[300,-150],[300,-450],[300,-600]] },
    { id: 'r06', name: 'Sprint Sol Nascente', cat: 'Sprint na Orla', laps: 1, color: 0xfb8500, hex: '#fb8500', rewards: [35,22,14,8], pts: [[300,-560],[300,-300],[300,0],[300,300],[300,560]] },
    { id: 'r07', name: 'Reta dos Coqueiros', cat: 'Sprint na Orla', laps: 1, color: 0x00e5a0, hex: '#00e5a0', rewards: [38,24,15,9], pts: [[180,560],[180,300],[180,0],[180,-300],[300,-300],[300,-600]] },
    { id: 'r08', name: 'Corrida Brisa do Mar', cat: 'Sprint na Orla', laps: 1, color: 0x00b4d8, hex: '#00b4d8', rewards: [40,25,16,10], pts: [[300,520],[300,300],[180,300],[180,0],[300,0],[300,-300],[180,-300]] },
    { id: 'r09', name: 'Disparo da Praia Sul', cat: 'Sprint na Orla', laps: 1, color: 0xff595e, hex: '#ff595e', rewards: [38,24,15,9], pts: [[60,540],[60,300],[180,300],[180,150],[300,150],[300,-150]] },
    { id: 'r10', name: 'Sprint Ocean Drive', cat: 'Sprint na Orla', laps: 1, color: 0x06d6a0, hex: '#06d6a0', rewards: [36,22,14,8], pts: [[300,240],[300,0],[180,0],[180,-150],[60,-150],[60,-450]] },
    { id: 'r11', name: 'Flecha do Farol', cat: 'Sprint na Orla', laps: 1, color: 0xff9f1c, hex: '#ff9f1c', rewards: [40,25,16,10], pts: [[180,-540],[180,-300],[60,-300],[60,0],[180,0],[180,300]] },

    // 8-15: Circuito de Rua (2 voltas)
    { id: 'palmeiras', name: 'Circuito das Palmeiras', cat: 'Circuito de Rua', laps: 2, color: 0x00e5a0, hex: '#00e5a0', rewards: [48,30,18,10], pts: [[300,-240],[300,-450],[180,-450],[180,150],[300,150],[300,-240]] },
    { id: 'r12', name: 'Circuito Areia Branca', cat: 'Circuito de Rua', laps: 2, color: 0xffb703, hex: '#ffb703', rewards: [46,28,17,10], pts: [[300,210],[300,450],[180,450],[180,150],[300,150],[300,210]] },
    { id: 'r13', name: 'Anel de Washington', cat: 'Circuito de Rua', laps: 2, color: 0x118ab2, hex: '#118ab2', rewards: [50,32,19,11], pts: [[180,-60],[180,-300],[60,-300],[60,150],[180,150],[180,-60]] },
    { id: 'r14', name: 'Circuito Sol Norte', cat: 'Circuito de Rua', laps: 2, color: 0x10b981, hex: '#10b981', rewards: [48,30,18,10], pts: [[300,-360],[300,-600],[60,-600],[60,-300],[300,-300],[300,-360]] },
    { id: 'r15', name: 'Circuito Coral Sul', cat: 'Circuito de Rua', laps: 2, color: 0xf59e0b, hex: '#f59e0b', rewards: [48,30,18,10], pts: [[60,360],[60,600],[300,600],[300,300],[60,300],[60,360]] },
    { id: 'r16', name: 'Volta das Lojas da Orla', cat: 'Circuito de Rua', laps: 2, color: 0xec4899, hex: '#ec4899', rewards: [45,28,16,10], pts: [[300,60],[300,300],[180,300],[180,-150],[300,-150],[300,60]] },
    { id: 'r17', name: 'Circuito Av. Collins', cat: 'Circuito de Rua', laps: 2, color: 0x3b82f6, hex: '#3b82f6', rewards: [48,30,18,10], pts: [[180,90],[180,300],[60,300],[60,-150],[180,-150],[180,90]] },
    { id: 'r18', name: 'Anel Completo da Ilha', cat: 'Circuito de Rua', laps: 1, color: 0x14b8a6, hex: '#14b8a6', rewards: [52,34,20,12], pts: [[300,-90],[300,-600],[60,-600],[60,600],[300,600],[300,-90]] },

    // 16-23: Circuito Urbano (Centro)
    { id: 'centro', name: 'Volta do Centro', cat: 'Circuito Urbano', laps: 2, color: 0xff595e, hex: '#ff595e', rewards: [48,30,18,10], pts: [[-300,30],[-300,300],[-540,300],[-540,-300],[-300,-300],[-300,30]] },
    { id: 'r19', name: 'Circuito Centro Norte', cat: 'Circuito Urbano', laps: 2, color: 0x00b4d8, hex: '#00b4d8', rewards: [48,30,18,10], pts: [[-300,-390],[-300,-600],[-540,-600],[-540,-300],[-300,-300],[-300,-390]] },
    { id: 'r20', name: 'Circuito Centro Sul', cat: 'Circuito Urbano', laps: 2, color: 0xff6b6b, hex: '#ff6b6b', rewards: [48,30,18,10], pts: [[-300,390],[-300,600],[-540,600],[-540,300],[-300,300],[-300,390]] },
    { id: 'r21', name: 'Labirinto dos Arranha-Céus', cat: 'Circuito Urbano', laps: 1, color: 0xf59e0b, hex: '#f59e0b', rewards: [50,32,19,11], pts: [[-420,-520],[-420,-300],[-300,-300],[-300,0],[-420,0],[-420,300],[-660,300],[-660,-300]] },
    { id: 'r22', name: 'Anel do Parque Central', cat: 'Circuito Urbano', laps: 2, color: 0x22c55e, hex: '#22c55e', rewards: [46,28,17,10], pts: [[-420,60],[-420,300],[-660,300],[-660,-150],[-420,-150],[-420,60]] },
    { id: 'r23', name: 'Circuito das Avenidas', cat: 'Circuito Urbano', laps: 2, color: 0xf97316, hex: '#f97316', rewards: [50,32,19,11], pts: [[-540,-210],[-540,-450],[-660,-450],[-660,150],[-540,150],[-540,-210]] },
    { id: 'r24', name: 'Circuito Mega Garagem', cat: 'Circuito Urbano', laps: 2, color: 0x38bdf8, hex: '#38bdf8', rewards: [48,30,18,10], pts: [[-660,210],[-660,600],[-420,600],[-420,300],[-660,300],[-660,210]] },
    { id: 'r25', name: 'Grande Anel Urbano', cat: 'Endurance Ultra', laps: 2, color: 0xef4444, hex: '#ef4444', rewards: [95,62,40,24], pts: [[-300,-180],[-300,-600],[-660,-600],[-660,600],[-300,600],[-300,-180]] },

    // 24-29: Circuito das Pontes
    { id: 'ponte', name: 'Desafio da Ponte do Mar', cat: 'Circuito das Pontes', laps: 1, color: 0x00b4d8, hex: '#00b4d8', rewards: [52,34,20,12], pts: [[60,-450],[-300,-450],[-300,450],[60,450],[60,150]] },
    { id: 'r26', name: 'Travessia Ponte Norte', cat: 'Circuito das Pontes', laps: 1, color: 0x0ea5e9, hex: '#0ea5e9', rewards: [46,29,18,10], pts: [[300,-450],[60,-450],[-300,-450],[-540,-450],[-540,-150]] },
    { id: 'r27', name: 'Travessia Pôr do Sol', cat: 'Circuito das Pontes', laps: 1, color: 0xfb923c, hex: '#fb923c', rewards: [46,29,18,10], pts: [[-540,450],[-300,450],[60,450],[300,450],[300,150]] },
    { id: 'r28', name: 'Circuito das Duas Pontes', cat: 'Circuito das Pontes', laps: 1, color: 0x06b6d4, hex: '#06b6d4', rewards: [56,36,22,13], pts: [[-120,-450],[-300,-450],[-300,450],[60,450],[60,-450],[-120,-450]] },
    { id: 'r29', name: 'Ponte & Praia Express', cat: 'Circuito das Pontes', laps: 1, color: 0xfacc15, hex: '#facc15', rewards: [50,32,19,11], pts: [[-120,450],[60,450],[300,450],[300,-450],[60,-450],[-300,-450]] },
    { id: 'r30', name: 'Expresso da Baía Azul', cat: 'Circuito das Pontes', laps: 1, color: 0x3b82f6, hex: '#3b82f6', rewards: [52,34,20,12], pts: [[-420,-450],[-300,-450],[60,-450],[180,-450],[180,450],[-300,450]] },

    // 30-35: Rali & Trilha (Glades)
    { id: 'r31', name: 'Rali Trilha dos Glades', cat: 'Rali & Trilha', laps: 1, color: 0x4ade80, hex: '#4ade80', rewards: [44,28,17,10], pts: [[-660,0],[-860,0],[-860,-360],[-860,0],[-1020,0]] },
    { id: 'r32', name: 'Sprint Estrada do Pântano', cat: 'Rali & Trilha', laps: 1, color: 0x34d399, hex: '#34d399', rewards: [42,26,16,9], pts: [[-1000,0],[-860,0],[-860,360]] },
    { id: 'r33', name: 'Rali Reserva Norte', cat: 'Rali & Trilha', laps: 1, color: 0xa3e635, hex: '#a3e635', rewards: [46,29,18,10], pts: [[-860,-380],[-860,0],[-660,0],[-660,300],[-540,300]] },
    { id: 'r34', name: 'Expedição Glades Sul', cat: 'Rali & Trilha', laps: 1, color: 0x2dd4bf, hex: '#2dd4bf', rewards: [45,28,17,10], pts: [[-860,380],[-860,0],[-660,0],[-660,-300],[-540,-300]] },
    { id: 'r35', name: 'Rali Costa Oeste', cat: 'Rali & Trilha', laps: 1, color: 0xfbbf24, hex: '#fbbf24', rewards: [48,30,18,11], pts: [[-660,-450],[-660,0],[-860,0],[-860,380]] },
    { id: 'r36', name: 'Desafio Trilha & Cidade', cat: 'Rali & Trilha', laps: 1, color: 0xfb923c, hex: '#fb923c', rewards: [50,32,19,11], pts: [[-980,0],[-660,0],[-420,0],[-420,-300],[-300,-300]] },

    // 36-40: Desafio de Velocidade
    { id: 'r37', name: 'Velocidade Máxima Collins', cat: 'Desafio de Velocidade', laps: 1, color: 0xef4444, hex: '#ef4444', rewards: [42,26,16,9], pts: [[60,-560],[60,-150],[60,150],[60,560]] },
    { id: 'r38', name: 'Velocidade Máxima Bulevar', cat: 'Desafio de Velocidade', laps: 1, color: 0xf43f5e, hex: '#f43f5e', rewards: [42,26,16,9], pts: [[-300,560],[-300,150],[-300,-150],[-300,-560]] },
    { id: 'r39', name: 'Chicane das Palmeiras', cat: 'Desafio de Velocidade', laps: 1, color: 0x06b6d4, hex: '#06b6d4', rewards: [46,29,18,10], pts: [[300,-480],[300,-450],[180,-450],[180,-300],[60,-300],[60,0],[180,0],[180,300],[300,300]] },
    { id: 'r40', name: 'Corredor Turbo Centro', cat: 'Desafio de Velocidade', laps: 1, color: 0xff9f1c, hex: '#ff9f1c', rewards: [48,30,18,10], pts: [[-660,-480],[-660,-450],[-540,-450],[-540,-150],[-420,-150],[-420,150],[-300,150],[-300,540]] },
    { id: 'r41', name: 'Flecha do Entardecer', cat: 'Desafio de Velocidade', laps: 1, color: 0xf59e0b, hex: '#f59e0b', rewards: [44,28,17,10], pts: [[-540,560],[-540,0],[-420,0],[-420,-450],[-300,-450]] },

    // 41-45: Circuito da Marina
    { id: 'r42', name: 'Circuito Marina Norte', cat: 'Circuito da Marina', laps: 2, color: 0x0ea5e9, hex: '#0ea5e9', rewards: [48,30,18,10], pts: [[60,-180],[60,-450],[180,-450],[180,-150],[60,-150],[60,-180]] },
    { id: 'r43', name: 'Circuito Marina Sul', cat: 'Circuito da Marina', laps: 2, color: 0x38bdf8, hex: '#38bdf8', rewards: [48,30,18,10], pts: [[60,180],[60,450],[180,450],[180,150],[60,150],[60,180]] },
    { id: 'r44', name: 'Baía dos Iates', cat: 'Circuito da Marina', laps: 1, color: 0x2dd4bf, hex: '#2dd4bf', rewards: [46,29,18,10], pts: [[-300,-330],[-300,0],[-300,300],[-420,300],[-420,0],[-420,-300]] },
    { id: 'r45', name: 'Volta da Costa Dourada', cat: 'Circuito da Marina', laps: 1, color: 0x60a5fa, hex: '#60a5fa', rewards: [48,30,18,10], pts: [[60,60],[60,-300],[300,-300],[300,300],[60,300],[60,60]] },
    { id: 'r46', name: 'Sprint do Cais Solara', cat: 'Circuito da Marina', laps: 1, color: 0x00b4d8, hex: '#00b4d8', rewards: [44,28,17,10], pts: [[-300,-90],[-300,150],[-300,450],[60,450],[60,300]] },

    // 46-50: Endurance Ultra (Volta Panorâmica Ultra Longa — 2 voltas, >= 6,0 km)
    { id: 'tour', name: 'Grande Tour Solara', cat: 'Endurance Ultra', laps: 2, color: 0xff9f1c, hex: '#ff9f1c', rewards: [105,68,44,26], pts: [[240,450],[60,450],[-300,450],[-300,-450],[60,-450],[300,-450],[300,450],[240,450]] },
    { id: 'r47', name: 'Maratona Solara Bay', cat: 'Endurance Ultra', laps: 2, color: 0xff595e, hex: '#ff595e', rewards: [115,75,48,28], pts: [[300,0],[300,-450],[-300,-450],[-540,-450],[-540,450],[-300,450],[300,450],[300,0]] },
    { id: 'r48', name: 'Tour Ilha & Metrópole', cat: 'Endurance Ultra', laps: 2, color: 0x10b981, hex: '#10b981', rewards: [105,68,44,26], pts: [[-420,-150],[-420,-450],[60,-450],[180,-450],[180,450],[-420,450],[-420,-150]] },
    { id: 'r49', name: 'Grande Circuito Tropical', cat: 'Endurance Ultra', laps: 2, color: 0xffb703, hex: '#ffb703', rewards: [118,78,50,30], pts: [[180,-240],[180,-450],[-300,-450],[-660,-450],[-660,450],[-300,450],[180,450],[180,-240]] },
    { id: 'r50', name: 'Copa Festival Solara', cat: 'Endurance Ultra', laps: 2, color: 0xf97316, hex: '#f97316', rewards: [125,82,54,32], pts: [[300,-30],[300,450],[60,450],[-300,450],[-300,0],[-540,0],[-540,-450],[60,-450],[300,-450],[300,-30]] },
  ],
};
const T = FESTIVAL;
const VALID_IDS = new Set(T.races.map(r => r.id));

// t514: Dificuldades e Categorias de Distância
export const DIFFICULTIES = {
  facil:   { id: 'facil',   label: 'Fácil',   speedMult: 0.78, rubberMin: 0.75, rubberMax: 1.02, coinMult: 1.00, color: '#4ade80' },
  media:   { id: 'media',   label: 'Média',   speedMult: 1.00, rubberMin: 0.86, rubberMax: 1.14, coinMult: 1.35, color: '#ffb703' },
  dificil: { id: 'dificil', label: 'Difícil', speedMult: 1.22, rubberMin: 0.95, rubberMax: 1.26, coinMult: 1.80, color: '#ff4d6d' },
};
export const DIFF_ORDER = ['facil', 'media', 'dificil'];

export const DIST_TIERS = {
  curta: { id: 'curta', label: 'Curta',       color: '#38bdf8' },
  media: { id: 'media', label: 'Média',       color: '#4ade80' },
  longa: { id: 'longa', label: 'Longa',       color: '#ffb703' },
  ultra: { id: 'ultra', label: 'Ultra Longa', color: '#ff4d6d' },
};
export const DIST_ORDER = ['curta', 'media', 'longa', 'ultra'];

function classifyDist(km) {
  if (km < 1.2) return 'curta';
  if (km < 2.5) return 'media';
  if (km < 5.0) return 'longa';
  return 'ultra';
}

function fmtKm(km) {
  return km.toFixed(2).replace('.', ',') + ' km';
}

// Expande voltas (laps > 1) em pontos contínuos para checkpoints e rivais
function expandPts(basePts, laps) {
  if (!laps || laps <= 1) return basePts;
  const out = basePts.slice();
  for (let l = 1; l < laps; l++) {
    for (let i = 1; i < basePts.length; i++) out.push(basePts[i]);
  }
  return out;
}

export const RACES = T.races.map(r => {
  const fullPts = expandPts(r.pts, r.laps || 1);
  const segs = [];
  let total = 0;
  for (let i = 0; i < fullPts.length - 1; i++) {
    const [x0, z0] = fullPts[i], [x1, z1] = fullPts[i + 1];
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz) || 1;
    segs.push({ x0, z0, x1, z1, dx, dz, len, h: Math.atan2(dx, dz), s0: total, s1: total + len });
    total += len;
  }
  const km = Math.round((total / 1000) * 100) / 100;
  const distTier = classifyDist(km);
  const tierMeta = DIST_TIERS[distTier];
  return Object.assign({}, r, {
    basePts: r.pts,
    pts: fullPts,
    segs,
    totalLen: total,
    km,
    distTier,
    distLabel: tierMeta.label,
    distColor: tierMeta.color,
    lapLen: total / (r.laps || 1),
    startX: fullPts[0][0],
    startZ: fullPts[0][1],
    startH: segs[0].h,
  });
});

export function sampleRacePath(race, dist, out) {
  const d = Math.max(0, Math.min(race.totalLen, dist));
  const segs = race.segs;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (d <= s.s1 || i === segs.length - 1) {
      const u = Math.max(0, Math.min(1, (d - s.s0) / s.len));
      out.x = s.x0 + s.dx * u;
      out.z = s.z0 + s.dz * u;
      out.h = s.h;
      out.seg = i;
      out.u = u;
      const gy = groundY(out.x, out.z);
      out.y = gy > 0 ? gy : 0;
      return out;
    }
  }
  return out;
}

function el(tag, txt) {
  const e = document.createElement(tag);
  if (txt != null) e.textContent = txt;
  return e;
}

function mergeBoxes(list) {
  const n = list.length;
  const pos = new Float32Array(n * 24 * 3);
  const nor = new Float32Array(n * 24 * 3);
  const col = new Float32Array(n * 24 * 3);
  const idx = new Uint32Array(n * 36);
  const tmp = new THREE.BoxGeometry(1, 1, 1);
  const bp = tmp.attributes.position.array;
  const bn = tmp.attributes.normal.array;
  const bi = tmp.index.array;
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const [w, h, d, x, y, z, hex] = list[i];
    c.setHex(hex);
    const vOff = i * 24;
    for (let k = 0; k < 24; k++) {
      const p3 = (vOff + k) * 3;
      const k3 = k * 3;
      pos[p3]     = bp[k3]     * w + x;
      pos[p3 + 1] = bp[k3 + 1] * h + y;
      pos[p3 + 2] = bp[k3 + 2] * d + z;
      nor[p3]     = bn[k3];
      nor[p3 + 1] = bn[k3 + 1];
      nor[p3 + 2] = bn[k3 + 2];
      col[p3]     = c.r;
      col[p3 + 1] = c.g;
      col[p3 + 2] = c.b;
    }
    const iOff = i * 36;
    for (let k = 0; k < 36; k++) idx[iOff + k] = bi[k] + vOff;
  }
  tmp.dispose();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  return geo;
}

function makePortalTex(title, sub, borderHex) {
  return canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = T.signBg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = borderHex;
    g.lineWidth = 8;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#ffffff';
    g.font = '900 34px system-ui,sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(title, w / 2, 46);
    g.fillStyle = borderHex;
    g.font = 'bold 20px system-ui,sans-serif';
    g.fillText(sub, w / 2, 88);
  });
}

// dir: 'right' (>>>), 'left' (<<<), 'uturn' (retorno 180°)
function makeChevronTex(dir) {
  return canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#0b1324';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffbe0b';
    g.lineWidth = 9;
    g.strokeRect(5, 5, w - 10, h - 10);
    if (dir === 'uturn') {
      g.strokeStyle = '#ffbe0b';
      g.lineWidth = 16;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(164, 102);
      g.lineTo(164, 52);
      g.arc(128, 52, 36, 0, Math.PI, true);
      g.lineTo(92, 92);
      g.stroke();
      g.fillStyle = '#ffbe0b';
      g.beginPath();
      g.moveTo(68, 76); g.lineTo(116, 76); g.lineTo(92, 108);
      g.closePath();
      g.fill();
      return;
    }
    const dirRight = (dir === 'right' || dir === true);
    for (let k = 0; k < 3; k++) {
      const cx = 56 + k * 72;
      g.fillStyle = '#ffbe0b';
      g.beginPath();
      if (dirRight) {
        g.moveTo(cx - 24, 20);
        g.lineTo(cx + 22, h / 2);
        g.lineTo(cx - 24, h - 20);
        g.lineTo(cx - 2, h - 20);
        g.lineTo(cx + 42, h / 2);
        g.lineTo(cx - 2, 20);
      } else {
        g.moveTo(cx + 24, 20);
        g.lineTo(cx - 22, h / 2);
        g.lineTo(cx + 24, h - 20);
        g.lineTo(cx + 2, h - 20);
        g.lineTo(cx - 42, h / 2);
        g.lineTo(cx + 2, 20);
      }
      g.closePath();
      g.fill();
      // Filete branco sutil para máximo contraste dia/noite
      g.strokeStyle = 'rgba(255,255,255,0.65)';
      g.lineWidth = 2;
      g.stroke();
    }
  });
}

// t515: Textura holográfica amarela flutuante no alto (~20 m antes da curva)
function makeHoloArrowTex(dir) {
  return canvasTex(256, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    // Fundo translúcido estilo holograma + moldura dourada luminosa
    g.fillStyle = 'rgba(18, 22, 34, 0.46)';
    g.fillRect(6, 6, w - 12, h - 12);
    g.strokeStyle = 'rgba(255, 234, 0, 0.92)';
    g.lineWidth = 4;
    g.strokeRect(8, 8, w - 16, h - 16);
    // Scanlines horizontais estilo holograma
    g.fillStyle = 'rgba(255, 234, 0, 0.13)';
    for (let y = 12; y < h - 12; y += 6) g.fillRect(10, y, w - 20, 2);

    g.shadowColor = '#ffea00';
    g.shadowBlur = 12;
    g.fillStyle = '#ffea00';
    if (dir === 'uturn') {
      g.strokeStyle = '#ffea00';
      g.lineWidth = 13;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(156, 86);
      g.lineTo(156, 42);
      g.arc(128, 42, 28, 0, Math.PI, true);
      g.lineTo(100, 74);
      g.stroke();
      g.beginPath();
      g.moveTo(80, 62); g.lineTo(120, 62); g.lineTo(100, 90);
      g.closePath();
      g.fill();
    } else if (dir === 'right') {
      g.beginPath();
      g.moveTo(46, 38); g.lineTo(148, 38); g.lineTo(148, 16);
      g.lineTo(216, 52); g.lineTo(148, 88); g.lineTo(148, 66); g.lineTo(46, 66);
      g.closePath();
      g.fill();
    } else {
      g.beginPath();
      g.moveTo(210, 38); g.lineTo(108, 38); g.lineTo(108, 16);
      g.lineTo(40, 52); g.lineTo(108, 88); g.lineTo(108, 66); g.lineTo(210, 66);
      g.closePath();
      g.fill();
    }
    g.shadowBlur = 0;
    g.fillStyle = '#fff9c4';
    g.font = '900 18px system-ui,sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const lbl = dir === 'right' ? 'VIRE À DIREITA' : (dir === 'uturn' ? 'RETORNO 180°' : 'VIRE À ESQUERDA');
    g.fillText(lbl, w / 2, 106);
  });
}

function ptSegDist2D(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
  let t = ((px - ax) * dx + (pz - az) * dz) / l2;
  if (t < 0) t = 0; else if (t > 1) t = 1;
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

function minDistToSegs(x, z, segs) {
  let best = 1e9;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    const d = ptSegDist2D(x, z, s.x0, s.z0, s.x1, s.z1);
    if (d < best) best = d;
  }
  return best;
}

function loadRecords() {
  const out = {};
  try {
    const raw = localStorage.getItem(T.storageKey);
    if (!raw) return out;
    const obj = JSON.parse(raw);
    if (!obj || typeof obj !== 'object') return out;
    for (const k of Object.keys(obj)) {
      if (!VALID_IDS.has(k)) continue;
      const v = Number(obj[k]);
      if (isFinite(v) && v > 0 && v < 7200) out[k] = v;
    }
  } catch (e) { }
  return out;
}

function saveRecords(rec) {
  try { localStorage.setItem(T.storageKey, JSON.stringify(rec)); } catch (e) { }
}

function loadDifficulty() {
  try {
    const d = localStorage.getItem(T.storageKey + '-diff');
    if (d && DIFFICULTIES[d]) return d;
  } catch (e) { }
  return 'media';
}

function saveDifficulty(d) {
  try { localStorage.setItem(T.storageKey + '-diff', d); } catch (e) { }
}

function fmtTime(sec) {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const rem = s - m * 60;
  return m + ':' + (rem < 10 ? '0' : '') + rem.toFixed(1);
}

const MAX_PORTALS = 8;
const MAX_CONES = 160;
const MAX_ARROWS = 64;
const MAX_BLOCKERS = 28;
const ACCEPT_DIST = 32; // ~30 m (a pé ou de carro)
const SIGN_W = 4.8;
const SIGN_H = 2.0;

// Candidatos relativos (fwd ao longo de I, lat ao longo de R = (-iz, ix), altura do centro da placa)
// Prioriza o centro da faixa logo à frente da curva e acima dos bloqueadores/cones, passando limpo pelo arco do portal.
const SIGN_CANDIDATES = [
  [ 9.6,  0.0, 3.2],
  [ 8.8,  0.0, 3.2],
  [10.4,  0.0, 3.4],
  [ 8.0,  0.0, 3.5],
  [ 9.6,  1.8, 3.4],
  [ 9.6, -1.8, 3.4],
  [ 9.0,  2.4, 3.8],
  [ 9.0, -2.4, 3.8],
  [ 7.5, -7.4, 3.6],
  [ 7.5,  7.4, 3.6],
  [ 6.0, -8.2, 4.0],
  [ 6.0,  8.2, 4.0],
  [ 7.0,  0.0, 4.2],
  [11.5,  0.0, 4.4],
  [ 6.0,  0.0, 4.8],
  [ 8.5,  0.0, 5.2],
];
const TURN_MIN_ANG = 0.436; // 25°

export class Corridas508 {
  constructor(G) {
    this.G = G;
    this.built = false;
    this.root = null;
    this.portalPool = [];
    this.arrowPool = [];
    this.blockerPool = [];
    this.blockerBoxes = [];
    this.rivals = [];
    this.eventCars = [];
    this.active = null;
    this.nearPortal = null;
    this._selectedRace = null;
    this.difficulty = loadDifficulty();
    this.records = loadRecords();
    this.lastResult = null;
    this.meshes = 0;
    this.activeCones = 0;
    this.activeArrows = 0;
    this.activeBlockers = 0;
    this._placedSigns = [];
    this.lastVoiceCue = null;
    this._holoState = { visible: false, dir: null, dist: null, x: 0, y: 0, z: 0 };
    this._cueTimer = null;
    this._portalTick = 0;
    this._hudTick = 0;
    this._pose = { x: 0, y: 0, z: 0, h: 0, seg: 0, u: 0 };
    this._pose2 = { x: 0, y: 0, z: 0, h: 0, seg: 0, u: 0 };
    this._mat4 = new THREE.Matrix4();
    this._pos3 = new THREE.Vector3();
    this._quat = new THREE.Quaternion();
    this._scl = new THREE.Vector3(1, 1, 1);
    this._lastPlaceTxt = '';
    this._lastCpTxt = '';
    this._lastTimeTxt = '';
    this._lastDistTxt = '';
  }

  build() {
    if (this.built) return;
    this.built = true;
    const G = this.G;
    const root = this.root = new THREE.Group();
    root.name = 'corridas508';
    G.scene.add(root);

    // 1. Pool leve de 8 portais 3D do Festival (os 8 mais próximos do jogador)
    const archGeo = mergeBoxes([
      [0.85, 8.2, 0.85, -7.2, 4.1, 0, 0x1b2434],
      [0.85, 8.2, 0.85,  7.2, 4.1, 0, 0x1b2434],
      [15.4, 1.35, 0.85, 0, 7.25, 0, 0x111a2a],
      [1.8, 0.5, 1.8, -7.2, 0.25, 0, 0x303c50],
      [1.8, 0.5, 1.8,  7.2, 0.25, 0, 0x303c50],
    ]);
    const archMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.35 });
    const flagGeo = new THREE.BoxGeometry(0.45, 2.2, 0.45);
    const pillarGeo = new THREE.CylinderGeometry(0.42, 0.72, 26, 8, 1, true);
    const signGeo = new THREE.PlaneGeometry(12.2, 2.0);
    const sharedSignTex = makePortalTex(T.brand, '50 CORRIDAS · ACEITE A 30 M', T.signBorder);
    const signMat = new THREE.MeshBasicMaterial({ map: sharedSignTex, side: THREE.DoubleSide });

    for (let i = 0; i < MAX_PORTALS; i++) {
      const g = new THREE.Group();
      const arch = new THREE.Mesh(archGeo, archMat);
      g.add(arch);
      const colMat = new THREE.MeshBasicMaterial({ color: 0xffb703 });
      const bL = new THREE.Mesh(flagGeo, colMat); bL.position.set(-7.2, 5.2, 0.35);
      const bR = new THREE.Mesh(flagGeo, colMat); bR.position.set( 7.2, 5.2, 0.35);
      g.add(bL, bR);
      const signF = new THREE.Mesh(signGeo, signMat); signF.position.set(0, 7.25, 0.46);
      const signB = new THREE.Mesh(signGeo, signMat); signB.position.set(0, 7.25, -0.46); signB.rotation.y = Math.PI;
      g.add(signF, signB);
      const pMat = new THREE.MeshBasicMaterial({ color: 0xffb703, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false });
      const pillar = new THREE.Mesh(pillarGeo, pMat); pillar.position.set(0, 14, 0);
      g.add(pillar);
      g.visible = false;
      root.add(g);
      this.portalPool.push({ g, colMat, pMat, raceId: null });
      this.meshes += 6;
    }

    // 2. Checkpoints ativos (atual + próximo)
    const cpGroup = this.cpGroup = new THREE.Group();
    cpGroup.visible = false;
    const cpMat = this.cpMat = new THREE.MeshBasicMaterial({ color: 0xffb703, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
    const cpRing = this.cpRing = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.38, 8, 20, Math.PI), cpMat);
    cpRing.position.set(0, 0.3, 0);
    const cpBeamL = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 15, 8), cpMat); cpBeamL.position.set(-6.8, 7.5, 0);
    const cpBeamR = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 15, 8), cpMat); cpBeamR.position.set( 6.8, 7.5, 0);
    const cpFloor = new THREE.Mesh(new THREE.RingGeometry(4.8, 7.2, 20), cpMat); cpFloor.rotation.x = -Math.PI / 2; cpFloor.position.y = 0.14;
    cpGroup.add(cpRing, cpBeamL, cpBeamR, cpFloor);
    root.add(cpGroup);
    this.meshes += 4;

    const nextCpGroup = this.nextCpGroup = new THREE.Group();
    nextCpGroup.visible = false;
    const nextCpMat = this.nextCpMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false });
    const nextPillar = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 22, 8, 1, true), nextCpMat);
    nextPillar.position.y = 11;
    nextCpGroup.add(nextPillar);
    root.add(nextCpGroup);
    this.meshes += 1;

    // 3. Pool de Cones luminosos nas curvas (InstancedMesh = 1 único draw call!)
    const coneGeo = mergeBoxes([
      [0.64, 0.10, 0.64, 0, 0.05, 0, 0x1a1e24],
      [0.44, 0.28, 0.44, 0, 0.24, 0, 0xff5a00],
      [0.34, 0.16, 0.34, 0, 0.46, 0, 0xffffff],
      [0.22, 0.28, 0.22, 0, 0.68, 0, 0xff5a00],
    ]);
    const coneMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.coneInst = new THREE.InstancedMesh(coneGeo, coneMat, MAX_CONES);
    this.coneInst.count = 0;
    this.coneInst.visible = false;
    this.coneInst.frustumCulled = false;
    root.add(this.coneInst);
    this.meshes += 1;

    // 4. Pool de Flechas / Placas Chevron luminosas elevadas nas curvas (pórtico limpo sem obstrução)
    const arrGeo = new THREE.PlaneGeometry(SIGN_W, SIGN_H);
    const backGeo = new THREE.BoxGeometry(SIGN_W + 0.12, SIGN_H + 0.12, 0.08);
    const postGeo = new THREE.BoxGeometry(0.16, 1.0, 0.16);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
    const backMat = new THREE.MeshStandardMaterial({ color: 0x0b1324, roughness: 0.7 });
    this.arrMatR = new THREE.MeshBasicMaterial({ map: makeChevronTex('right'), side: THREE.DoubleSide });
    this.arrMatL = new THREE.MeshBasicMaterial({ map: makeChevronTex('left'), side: THREE.DoubleSide });
    this.arrMatU = new THREE.MeshBasicMaterial({ map: makeChevronTex('uturn'), side: THREE.DoubleSide });
    this.arrowPool = [];
    for (let i = 0; i < MAX_ARROWS; i++) {
      const g = new THREE.Group();
      const postL = new THREE.Mesh(postGeo, postMat); postL.position.set(-1.85, 1.5, -0.10);
      const postR = new THREE.Mesh(postGeo, postMat); postR.position.set( 1.85, 1.5, -0.10);
      const back = new THREE.Mesh(backGeo, backMat); back.position.set(0, 4.1, -0.02);
      const board = new THREE.Mesh(arrGeo, this.arrMatR); board.position.set(0, 4.1, 0.04);
      g.add(postL, postR, back, board);
      g.visible = false;
      root.add(g);
      this.arrowPool.push({ g, postL, postR, back, board, dir: 'right', boardY: 4.1 });
      this.meshes += 4;
    }

    // 4b. t515: Flecha amarela estilo holograma flutuando no alto (~20 m antes de virar)
    const holoGroup = this.holoGroup = new THREE.Group();
    holoGroup.visible = false;
    this.holoMatR = new THREE.MeshBasicMaterial({ map: makeHoloArrowTex('right'), transparent: true, opacity: 0.90, side: THREE.DoubleSide, depthWrite: false });
    this.holoMatL = new THREE.MeshBasicMaterial({ map: makeHoloArrowTex('left'), transparent: true, opacity: 0.90, side: THREE.DoubleSide, depthWrite: false });
    this.holoMatU = new THREE.MeshBasicMaterial({ map: makeHoloArrowTex('uturn'), transparent: true, opacity: 0.90, side: THREE.DoubleSide, depthWrite: false });
    this.holoBoard = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.5), this.holoMatR);
    this.holoGlowMat = new THREE.MeshBasicMaterial({ color: 0xffea00, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false });
    this.holoGlow = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 0.22), this.holoGlowMat);
    this.holoGlow.position.set(0, -1.42, 0);
    holoGroup.add(this.holoBoard, this.holoGlow);
    root.add(holoGroup);
    this.meshes += 2;

    // 5. Pool de Carros e Caminhões atravessados bloqueando saídas erradas nas curvas
    const truckGeo = mergeBoxes([
      [2.55, 2.35, 5.2, 0, 1.85, -1.1, 0xf1f5f9],
      [2.60, 0.35, 5.24, 0, 1.85, -1.1, 0xff5a00],
      [2.35, 1.75, 2.1, 0, 1.45, 2.55, 0xe63946],
      [2.10, 0.72, 0.15, 0, 1.82, 3.60, 0x1e293b],
      [2.65, 0.45, 7.6, 0, 0.55, 0.0, 0x1e293b],
    ]);
    const carBlockGeo = mergeBoxes([
      [2.05, 0.72, 4.4, 0, 0.62, 0, 0xffb703],
      [1.76, 0.56, 2.2, 0, 1.22, -0.15, 0x1e293b],
      [2.08, 0.20, 4.44, 0, 0.68, 0, 0x111827],
    ]);
    const blkMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3 });
    const beaconGeo = new THREE.BoxGeometry(1.15, 0.22, 0.28);
    this.beaconMatA = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
    this.beaconMatB = new THREE.MeshBasicMaterial({ color: 0xffcc00 });
    this.blockerPool = [];
    for (let i = 0; i < MAX_BLOCKERS; i++) {
      const isTruck = (i % 2 === 0);
      const g = new THREE.Group();
      const body = new THREE.Mesh(isTruck ? truckGeo : carBlockGeo, blkMat);
      const beacon = new THREE.Mesh(beaconGeo, i % 2 === 0 ? this.beaconMatA : this.beaconMatB);
      beacon.position.set(0, isTruck ? 2.48 : 1.58, isTruck ? 2.5 : -0.1);
      g.add(body, beacon);
      g.visible = false;
      root.add(g);
      this.blockerPool.push({ g, isTruck, len: isTruck ? 7.8 : 4.6, w: isTruck ? 2.7 : 2.15, topY: isTruck ? 3.05 : 1.65 });
      this.meshes += 2;
    }

    // 6. 3 carros rivais de IA (pool reutilizado em todas as 50 corridas)
    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x161a20, roughness: 0.85 });
    const wPos = [[-0.96, 0.36, 1.32], [0.96, 0.36, 1.32], [-0.96, 0.36, -1.32], [0.96, 0.36, -1.32]];
    for (let i = 0; i < 3; i++) {
      const col = T.rivalColors[i];
      const carGeo = mergeBoxes([
        [1.92, 0.62, 4.35, 0, 0.56, 0, col],
        [1.62, 0.50, 2.05, 0, 1.06, -0.18, 0x152236],
        [1.82, 0.14, 0.36, 0, 1.05, -2.02, 0x101824],
        [1.88, 0.16, 0.22, 0, 0.48,  2.14, 0xfff3c4],
        [1.88, 0.16, 0.20, 0, 0.54, -2.14, 0xff2840],
      ]);
      const g = new THREE.Group();
      const body = new THREE.Mesh(carGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.45 }));
      g.add(body);
      const wheels = [];
      for (let w = 0; w < 4; w++) {
        const wm = new THREE.Mesh(wheelGeo, wheelMat);
        wm.position.set(wPos[w][0], wPos[w][1], wPos[w][2]);
        g.add(wm);
        wheels.push(wm);
      }
      g.visible = false;
      root.add(g);
      this.rivals.push({
        name: T.rivalNames[i],
        group: g, wheels,
        s: 0, speed: 0, baseSpeed: 31 + i * 3.4,
        lane: (i - 1) * 3.1, phase: i * 1.9,
        finished: false, finishTime: 0, x: 0, y: 0, z: 0, h: 0,
      });
      this.meshes += 5;
    }

    // 7. Carros de evento do Festival dirigíveis (estacionados na área do portal principal na Orla)
    const evSpecs = [
      { type: 'rc_gt', x: 314, z: 380, h: -Math.PI * 0.5, tune: { paint: 0xffb703, accent: 0x111111, glow: 0x00f0ff, spoiler: 2, kit: true, rim: 0x111111, text: T.eventCarTexts[0], style: 0, num: 50, livery: 1 } },
      { type: 'rc_jdm', x: 314, z: 388, h: -Math.PI * 0.5, tune: { paint: 0x00c8ff, accent: 0xffffff, glow: 0xff3fa8, spoiler: 2, kit: true, rim: 0xffffff, text: T.eventCarTexts[1], style: 1, num: 10, livery: 2 } },
      { type: 'rc_hyper', x: 314, z: 396, h: -Math.PI * 0.5, tune: { paint: 0xff3b5c, accent: 0xffd23f, glow: 0xffd23f, spoiler: 2, kit: true, rim: 0x1a1a1a, text: T.eventCarTexts[2], style: 2, num: 1, livery: 0 } },
    ];
    if (G.vehicles && G.Q) {
      for (const ec of evSpecs) {
        try {
          const v = new Vehicle(ec.type, G.scene, G.Q, undefined, ec.tune);
          v.place(ec.x, ec.z, ec.h);
          v.parked = true;
          v.eventCar = true;
          v.nitro = 1;
          G.vehicles.push(v);
          this.eventCars.push(v);
        } catch (e) { }
      }
    }

    // 8. Marcadores das 50 corridas no mapa (desenho 2D leve)
    this._mapFn = (g, M) => {
      for (let i = 0; i < RACES.length; i++) {
        const r = RACES[i];
        const [mx, my] = M(r.startX, r.startZ);
        g.fillStyle = r.hex;
        g.beginPath();
        g.arc(mx, my, r.distTier === 'ultra' ? 4.6 : 3.6, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = '#ffffff';
        g.lineWidth = 1;
        g.stroke();
      }
      if (this.active) {
        const A = this.active;
        const pts = A.race.pts;
        g.strokeStyle = A.race.hex;
        g.lineWidth = 2.5;
        g.beginPath();
        for (let i = 0; i < pts.length; i++) {
          const [px, py] = M(pts[i][0], pts[i][1]);
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.stroke();
      }
    };
    HOOKS.map.push(this._mapFn);

    this._buildUI();
    this._updatePortalPool();
  }

  _buildUI() {
    const hud = document.getElementById('hud') || document.body;

    // Cartão compacto pré-corrida (aparece a ~30 m de qualquer portal, a pé ou de carro)
    // Contém: título + selo de distância, dificuldade (Fácil/Média/Difícil), filtro de distância (Curta/Média/Longa/Ultra Longa) e botão Aceitar corrida.
    const card = this.card = el('div');
    card.id = 'corr508Card';
    card.hidden = true;
    Object.assign(card.style, {
      position: 'absolute', zIndex: 43, left: '50%', transform: 'translateX(-50%)',
      bottom: 'calc(env(safe-area-inset-bottom,0px) + 122px)',
      display: 'none', flexDirection: 'column', alignItems: 'stretch', gap: '5px',
      padding: '8px 10px', borderRadius: '16px',
      background: 'rgba(10,18,34,.92)', border: '1.5px solid ' + T.signBorder,
      boxShadow: '0 6px 22px rgba(0,0,0,.55)', color: '#fff',
      font: '700 12px system-ui,sans-serif', pointerEvents: 'auto',
      width: 'min(92vw, 392px)', boxSizing: 'border-box',
    });
    card.addEventListener('pointerdown', e => e.stopPropagation());

    // Linha 1: nome da corrida + selo de distância e km
    const hdr = el('div');
    Object.assign(hdr.style, { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' });
    this.cardTitle = el('span', '');
    Object.assign(this.cardTitle.style, { font: '800 13px system-ui,sans-serif', color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' });
    this.cardBadge = el('span', '');
    this.cardBadge.id = 'corr508DistBadge';
    Object.assign(this.cardBadge.style, {
      flexShrink: '0', padding: '2px 7px', borderRadius: '999px',
      font: '800 11px system-ui,sans-serif', color: '#0b1324', background: '#ffb703', whiteSpace: 'nowrap',
    });
    hdr.append(this.cardTitle, this.cardBadge);

    // Linha 2: Dificuldade (Fácil / Média / Difícil)
    const diffRow = el('div');
    Object.assign(diffRow.style, { display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'nowrap' });
    const diffLbl = el('span', 'Nível:');
    Object.assign(diffLbl.style, { font: '700 11px system-ui,sans-serif', color: '#94a3b8', marginRight: '2px', flexShrink: '0' });
    diffRow.appendChild(diffLbl);
    this.diffBtns = {};
    for (const id of DIFF_ORDER) {
      const d = DIFFICULTIES[id];
      const b = el('button', d.label);
      b.type = 'button';
      b.id = 'corr508Diff-' + id;
      Object.assign(b.style, {
        flex: '1', border: '1px solid rgba(255,255,255,.22)', borderRadius: '999px',
        padding: '4px 6px', font: '800 11px system-ui,sans-serif', cursor: 'pointer',
        background: 'rgba(255,255,255,.08)', color: '#e2e8f0', whiteSpace: 'nowrap',
      });
      b.addEventListener('click', () => this.setDifficulty(id));
      diffRow.appendChild(b);
      this.diffBtns[id] = b;
    }

    // Linha 3: Distância (Curta / Média / Longa / Ultra Longa)
    const tierRow = el('div');
    Object.assign(tierRow.style, { display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'nowrap' });
    const tierLbl = el('span', 'Dist.:');
    Object.assign(tierLbl.style, { font: '700 11px system-ui,sans-serif', color: '#94a3b8', marginRight: '2px', flexShrink: '0' });
    tierRow.appendChild(tierLbl);
    this.tierBtns = {};
    for (const id of DIST_ORDER) {
      const t = DIST_TIERS[id];
      const b = el('button', t.label);
      b.type = 'button';
      b.id = 'corr508Tier-' + id;
      Object.assign(b.style, {
        flex: '1', border: '1px solid rgba(255,255,255,.22)', borderRadius: '999px',
        padding: '4px 5px', font: '800 10.5px system-ui,sans-serif', cursor: 'pointer',
        background: 'rgba(255,255,255,.08)', color: '#e2e8f0', whiteSpace: 'nowrap',
      });
      b.addEventListener('click', () => this.selectDistTier(id));
      tierRow.appendChild(b);
      this.tierBtns[id] = b;
    }

    // Botão principal "🏁 Aceitar corrida" (mantém id #corr508Start para compatibilidade)
    const bStart = this.bStart = el('button', '🏁 Aceitar corrida');
    bStart.type = 'button';
    bStart.id = 'corr508Start';
    bStart.hidden = true;
    Object.assign(bStart.style, {
      border: '0', borderRadius: '999px', padding: '8px 14px',
      font: '800 13px system-ui,sans-serif', color: '#0b1324',
      background: T.signBorder, boxShadow: '0 3px 12px rgba(0,0,0,.35)',
      cursor: 'pointer', pointerEvents: 'auto', whiteSpace: 'nowrap',
      overflow: 'hidden', textOverflow: 'ellipsis', width: '100%',
    });
    bStart.addEventListener('pointerdown', e => e.stopPropagation());
    bStart.addEventListener('click', () => {
      const target = this._selectedRace || this.nearPortal;
      if (target) this.startRace(target.id);
    });

    card.append(hdr, diffRow, tierRow, bStart);
    hud.appendChild(card);

    // Barra HUD da corrida ativa (posicionada no topo sem cobrir o rosto, compacta h <= 30px)
    const bar = this.bar = el('div');
    bar.id = 'corr508Bar';
    bar.hidden = true;
    Object.assign(bar.style, {
      position: 'absolute', zIndex: 42, left: '50%', transform: 'translateX(-50%)',
      top: 'calc(env(safe-area-inset-top,0px) + 54px)',
      display: 'none', alignItems: 'center', gap: '7px', flexWrap: 'nowrap', justifyContent: 'center',
      padding: '3px 11px', borderRadius: '999px', background: 'rgba(8,14,26,.78)',
      border: '1px solid ' + T.signBorder, boxShadow: '0 3px 12px rgba(0,0,0,.4)',
      color: '#fff', font: '700 12px system-ui,sans-serif', pointerEvents: 'none',
      maxWidth: '94vw', whiteSpace: 'nowrap',
    });
    bar.addEventListener('pointerdown', e => e.stopPropagation());

    this.elPos = el('span', '1º / 4');
    Object.assign(this.elPos.style, { color: '#ffd166', fontWeight: '900' });
    this.elDiff = el('span', 'Média');
    this.elDiff.id = 'corr508BarDiff';
    Object.assign(this.elDiff.style, {
      padding: '0 5px', borderRadius: '999px', fontSize: '10.5px', fontWeight: '800',
      color: '#0b1324', background: '#ffb703', lineHeight: '16px',
    });
    this.elCp = el('span', 'Portal 1 / 6');
    this.elTime = el('span', '0:00.0');
    const dirWrap = el('span');
    Object.assign(dirWrap.style, { display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#8ef5ff' });
    this.elArrow = el('span', '▲');
    Object.assign(this.elArrow.style, { display: 'inline-block', fontSize: '14px', transition: 'transform 60ms linear' });
    this.elDist = el('span', '0 m');
    dirWrap.append(this.elArrow, this.elDist);

    this.bExit = el('button', '✕ Desistir da corrida');
    this.bExit.type = 'button';
    this.bExit.id = 'corr508Exit';
    Object.assign(this.bExit.style, {
      border: '0', borderRadius: '999px', padding: '6px 13px',
      font: '800 13px system-ui,sans-serif', color: '#fff',
      background: 'rgba(220,48,62,.96)', cursor: 'pointer', whiteSpace: 'nowrap',
    });
    this.bExit.addEventListener('click', () => this.stopRace('cancel'));
    bar.append(this.elPos, this.elDiff, this.elCp, this.elTime, dirWrap);
    this.bExit.hidden = true; this.bExit.style.display = 'none'; this.bExit.tabIndex = -1; this.bExit.setAttribute('aria-hidden', 'true');
    hud.appendChild(this.bExit);
    hud.appendChild(bar);

    // t515: Legenda discreta da Solara falando a próxima curva da corrida (sem cobrir HUD nem botões)
    const cue = this.solaraCue = el('div', '');
    cue.id = 'corr508SolaraCue';
    cue.hidden = true;
    Object.assign(cue.style, {
      position: 'absolute', zIndex: 41, left: '50%', transform: 'translateX(-50%)',
      bottom: 'calc(env(safe-area-inset-bottom,0px) + 18px)',
      display: 'none', alignItems: 'center', gap: '6px',
      padding: '3px 11px', borderRadius: '999px',
      background: 'rgba(12, 18, 32, .84)', border: '1px solid rgba(255, 234, 0, .82)',
      boxShadow: '0 3px 12px rgba(0,0,0,.42)', color: '#fff9c4',
      font: '700 12px system-ui,sans-serif', pointerEvents: 'none',
      maxWidth: '90vw', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
    });
    hud.appendChild(cue);

    // Banner de pódio/chegada (parte inferior, sem cobrir o rosto)
    const fin = this.finCard = el('div');
    fin.id = 'corr508Finish';
    fin.hidden = true;
    Object.assign(fin.style, {
      position: 'absolute', zIndex: 44, left: '50%', transform: 'translateX(-50%)',
      bottom: 'calc(env(safe-area-inset-bottom,0px) + 22px)',
      display: 'none', flexDirection: 'column', alignItems: 'center', gap: '6px',
      padding: '12px 18px', borderRadius: '18px', background: 'rgba(10,18,32,.93)',
      border: '2px solid #ffd166', boxShadow: '0 6px 24px rgba(0,0,0,.55)',
      color: '#fff', font: '700 14px system-ui,sans-serif', pointerEvents: 'auto',
      maxWidth: '92vw', textAlign: 'center',
    });
    fin.addEventListener('pointerdown', e => e.stopPropagation());
    this.finTitle = el('div', '');
    Object.assign(this.finTitle.style, { font: '900 19px system-ui,sans-serif', color: '#ffd166' });
    this.finSub = el('div', '');
    Object.assign(this.finSub.style, { font: '600 13px system-ui,sans-serif', color: '#d8e6f5' });
    const finBtns = el('div');
    Object.assign(finBtns.style, { display: 'flex', gap: '8px', marginTop: '4px' });
    const bAgain = el('button', '↻ Correr de novo');
    bAgain.type = 'button'; bAgain.id = 'corr508Again';
    Object.assign(bAgain.style, {
      border: '0', borderRadius: '999px', padding: '7px 14px',
      font: '700 13px system-ui,sans-serif', color: '#101822', background: '#ffd166', cursor: 'pointer',
    });
    bAgain.addEventListener('click', () => {
      const id = this._lastRaceId;
      this.hideFinish();
      if (id) this.startRace(id);
    });
    const bClose = el('button', '✕ Fechar');
    bClose.type = 'button'; bClose.id = 'corr508CloseFin';
    Object.assign(bClose.style, {
      border: '0', borderRadius: '999px', padding: '7px 14px',
      font: '700 13px system-ui,sans-serif', color: '#fff', background: 'rgba(255,255,255,.16)', cursor: 'pointer',
    });
    bClose.addEventListener('click', () => this.hideFinish());
    finBtns.append(bAgain, bClose);
    fin.append(this.finTitle, this.finSub, finBtns);
    hud.appendChild(fin);

    this._syncCardUI();

    this._kd = (e) => {
      if (this.G.paused) return;
      const k = (e.key || '').toLowerCase();
      if (this.active && k === 'escape') {
        this.stopRace('cancel');
        e.preventDefault();
        e.stopPropagation();
      } else if (!this.finCard.hidden && k === 'escape') {
        this.hideFinish();
        e.preventDefault();
      }
    };
    addEventListener('keydown', this._kd, true);
  }

  setDifficulty(id) {
    if (!DIFFICULTIES[id]) return false;
    this.difficulty = id;
    saveDifficulty(id);
    this._syncCardUI();
    return true;
  }

  selectDistTier(tier) {
    if (!DIST_TIERS[tier]) return null;
    const p = this.G.player;
    const px = p ? p.x : 300, pz = p ? p.z : 380;
    const list = RACES.filter(r => r.distTier === tier).slice();
    if (!list.length) return null;
    list.sort((a, b) => Math.hypot(a.startX - px, a.startZ - pz) - Math.hypot(b.startX - px, b.startZ - pz));
    const cur = this._selectedRace;
    let pick = list[0];
    if (cur && cur.distTier === tier && list.length > 1) {
      const idx = list.findIndex(r => r.id === cur.id);
      pick = list[(idx + 1) % list.length];
    }
    this._selectedRace = pick;
    this._syncCardUI();
    return pick;
  }

  _syncCardUI() {
    if (!this.card) return;
    const diff = DIFFICULTIES[this.difficulty] || DIFFICULTIES.media;
    for (const id of DIFF_ORDER) {
      const b = this.diffBtns[id];
      if (!b) continue;
      const on = (id === diff.id);
      b.style.background = on ? DIFFICULTIES[id].color : 'rgba(255,255,255,.08)';
      b.style.color = on ? '#0b1324' : '#e2e8f0';
      b.style.borderColor = on ? DIFFICULTIES[id].color : 'rgba(255,255,255,.22)';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    const race = this._selectedRace || this.nearPortal;
    if (race) {
      const multTxt = diff.coinMult > 1 ? (' · ' + diff.coinMult.toFixed(2).replace(/\.00$/, '').replace('.', ',') + 'x') : '';
      this.cardTitle.textContent = '🏁 ' + race.name;
      this.cardBadge.textContent = race.distLabel + ' · ' + fmtKm(race.km);
      this.cardBadge.style.background = race.distColor;
      for (const id of DIST_ORDER) {
        const b = this.tierBtns[id];
        if (!b) continue;
        const on = (id === race.distTier);
        b.style.background = on ? DIST_TIERS[id].color : 'rgba(255,255,255,.08)';
        b.style.color = on ? '#0b1324' : '#e2e8f0';
        b.style.borderColor = on ? DIST_TIERS[id].color : 'rgba(255,255,255,.22)';
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
      const label = '🏁 Aceitar corrida · ' + race.name + ' (' + diff.label + multTxt + ') [E]';
      if (this.bStart.textContent !== label) this.bStart.textContent = label;
    }
    if (this.elDiff) {
      this.elDiff.textContent = diff.label;
      this.elDiff.style.background = diff.color;
    }
    // Em tela landscape baixa (celular deitado), aproxima o cartão da base para nunca tocar o topo
    const shortH = typeof innerHeight === 'number' && innerHeight <= 440;
    this.card.style.bottom = shortH
      ? 'calc(env(safe-area-inset-bottom,0px) + 56px)'
      : 'calc(env(safe-area-inset-bottom,0px) + 122px)';
  }

  hideFinish() {
    if (!this.finCard) return;
    this.finCard.hidden = true;
    this.finCard.style.display = 'none';
  }

  _updatePortalPool() {
    const p = this.G.player;
    const px = p ? p.x : 300, pz = p ? p.z : 380;
    const ranked = RACES.map(r => {
      const dx = r.startX - px, dz = r.startZ - pz;
      return { r, d2: dx * dx + dz * dz };
    });
    ranked.sort((a, b) => a.d2 - b.d2);
    for (let i = 0; i < this.portalPool.length; i++) {
      const slot = this.portalPool[i];
      const item = ranked[i];
      if (!item || this.active) {
        slot.g.visible = false;
        continue;
      }
      const r = item.r;
      if (slot.raceId !== r.id) {
        slot.raceId = r.id;
        const gy = Math.max(0, groundY(r.startX, r.startZ));
        slot.g.position.set(r.startX, gy, r.startZ);
        slot.g.rotation.y = r.startH;
        slot.colMat.color.setHex(r.color);
        slot.pMat.color.setHex(r.color);
      }
      slot.g.visible = true;
    }
  }

  _clearCourseProps() {
    for (let i = 0; i < this.blockerBoxes.length; i++) removeBox(this.blockerBoxes[i]);
    this.blockerBoxes.length = 0;
    if (this.coneInst) { this.coneInst.count = 0; this.coneInst.visible = false; }
    for (let i = 0; i < this.arrowPool.length; i++) this.arrowPool[i].g.visible = false;
    for (let i = 0; i < this.blockerPool.length; i++) this.blockerPool[i].g.visible = false;
    this.activeCones = 0;
    this.activeArrows = 0;
    this.activeBlockers = 0;
    this._placedSigns = [];
  }

  // t515: Verifica linha de visão 100% desobstruída E fora de qualquer corredor transitável da corrida
  _checkSignClear(ax, az, boardY, ix, iz, blockers, placedSigns, allSegs) {
    const gy = Math.max(0, groundY(ax, az));
    const sy = gy + boardY;
    const rx = -iz, rz = ix; // direita do piloto olhando ao longo de I
    const halfW = SIGN_W * 0.5;
    const bBot = sy - SIGN_H * 0.5;
    const bTop = sy + SIGN_H * 0.5;

    // 0. Não invadir o corredor transitável de NENHUM segmento da corrida
    if (allSegs && minDistToSegs(ax, az, allSegs) < 6.5) return 'on_track';

    // 1. Sobreposição com outras placas já colocadas nesta corrida
    for (let i = 0; i < placedSigns.length; i++) {
      const sp = placedSigns[i];
      if (Math.hypot(ax - sp.x, az - sp.z) < SIGN_W + 0.6) return 'overlap_sign';
    }

    // 2. Dentro ou colado em alguma caixa sólida (prédio, monumento, guarda-corpo)
    for (let i = 0; i < BOXES.length; i++) {
      const b = BOXES[i];
      if (b.boatOnly) continue;
      if (bBot >= b.h) continue;
      if (b.y0 != null && bTop <= b.y0) continue;
      if (ax > b.x0 - 1.2 && ax < b.x1 + 1.2 && az > b.z0 - 1.2 && az < b.z1 + 1.2) return 'inside_box';
    }

    // 3. Raycast 3D contra BOXES (prédios/muros/bloqueadores) do carro aproximando-se (24m, 14m, 6m -> placa)
    const eyeY = gy + 1.85;
    for (const d of [24, 14, 6]) {
      const ex = ax - ix * d, ez = az - iz * d;
      for (const lat of [-1.8, 0, 1.8]) {
        const tx = ax + rx * lat, tz = az + rz * lat;
        if (rayBlock(ex, ez, eyeY, tx, tz, sy) < 0.99) return 'ray_box';
      }
    }

    // 4. Postes, sinaleiras e palmeiras na linha de visão (de 24m à frente até 1m atrás da placa)
    const W = this.G && this.G.world;
    const checkPointList = (list, latPad, reason) => {
      if (!list) return null;
      for (let i = 0; i < list.length; i++) {
        const o = list[i];
        if (!o || o.fallen || o.off) continue;
        const ox = Array.isArray(o) ? o[0] : o.x;
        const oz = Array.isArray(o) ? o[1] : o.z;
        const dx = ox - ax, dz = oz - az;
        const fwd = dx * (-ix) + dz * (-iz);
        if (fwd < -1.0 || fwd > 24.0) continue;
        const lat = Math.abs(dx * rx + dz * rz);
        if (lat < halfW + latPad) return reason;
      }
      return null;
    };
    const rLamp = checkPointList(W && W.lampPoles && W.lampPoles.list, 0.35, 'lamp_pole');
    if (rLamp) return rLamp;
    const rTl = checkPointList(W && W.tlPoles && W.tlPoles.list, 0.35, 'tl_pole');
    if (rTl) return rTl;
    const rPalm = checkPointList(W && W.palms && W.palms.list, 0.55, 'palm');
    if (rPalm) return rPalm;

    // 5. Veículos bloqueadores (caminhões/carros) na frente da placa na mesma faixa de altura
    for (let i = 0; i < blockers.length; i++) {
      const blk = blockers[i];
      const dx = blk.x - ax, dz = blk.z - az;
      const fwd = dx * (-ix) + dz * (-iz);
      if (fwd < -1.2 || fwd > 24.0) continue;
      const lat = Math.abs(dx * rx + dz * rz);
      if (lat < halfW + blk.len * 0.45 && (gy + blk.topY) >= bBot - 0.15) return 'blocker_vehicle';
    }

    return null; // 100% desobstruída e fora do corredor da pista!
  }

  // t515: Resolve geometria de curvas, bloqueadores, cones e placas validando TODOS os segmentos da corrida
  _planCourse(race) {
    const pts = race.basePts || race.pts;
    const allSegs = race.segs;
    const seenCorner = new Set();
    const seenBlock = new Set();
    const corners = [];
    const blockers = [];
    const cones = [];

    const pushCone = (cx, cz) => {
      if (cones.length >= MAX_CONES) return;
      if (minDistToSegs(cx, cz, allSegs) < 5.2) return; // nunca invade nenhum corredor transitável
      cones.push({ x: cx, z: cz });
    };

    for (let i = 1; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i - 1];
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      const d1x = x1 - x0, d1z = z1 - z0, l1 = Math.hypot(d1x, d1z) || 1;
      const d2x = x2 - x1, d2z = z2 - z1, l2 = Math.hypot(d2x, d2z) || 1;
      const ix = d1x / l1, iz = d1z / l1;
      const ox = d2x / l2, oz = d2z / l2;
      const dot = Math.max(-1, Math.min(1, ix * ox + iz * oz));
      const ang = Math.acos(dot);
      if (ang < TURN_MIN_ANG) continue; // apenas curvas reais (>= 25°)

      const cKey = Math.round(x1 / 6) + ',' + Math.round(z1 / 6) + ',' + Math.round(ix * 4) + ',' + Math.round(iz * 4);
      if (seenCorner.has(cKey)) continue;
      seenCorner.add(cKey);

      const cross = ix * oz - iz * ox;
      const isUTurn = (dot < -0.95 && Math.abs(cross) <= 0.08);
      const dir = isUTurn ? 'uturn' : (cross > 0 ? 'right' : 'left');
      corners.push({ i, x1, z1, ix, iz, ox, oz, cross, dot, ang, dir });

      // Cones na borda externa da curva (filtrados contra todos os segmentos)
      if (isUTurn) {
        const rx = -iz, rz = ix;
        for (const sOff of [-3.2, -1.6, 0, 1.6, 3.2]) pushCone(x1 + ix * 7.5 + rx * sOff, z1 + iz * 7.5 + rz * sOff);
      } else {
        for (let k = -2; k <= 2; k++) {
          const u = k * 0.25;
          const cx = x1 + ix * (8.5 - Math.abs(u) * 3.5) - ox * (7.2 - u * 4.5);
          const cz = z1 + iz * (8.5 - Math.abs(u) * 3.5) - oz * (7.2 - u * 4.5);
          pushCone(cx, cz);
        }
      }

      // Bloqueadores nas saídas erradas — APENAS se estiverem >= 8,5 m longe de TODOS os segmentos da corrida!
      const addBlk = (bx, bz, bh) => {
        if (blockers.length >= MAX_BLOCKERS) return;
        const bkKey = Math.round(bx / 5) + ',' + Math.round(bz / 5);
        if (seenBlock.has(bkKey) || !isRoad(bx, bz)) return;
        if (minDistToSegs(bx, bz, allSegs) < 8.5) return; // saída usada por outro trecho da corrida!
        seenBlock.add(bkKey);
        const isTruck = (blockers.length % 2 === 0);
        blockers.push({ x: bx, z: bz, h: bh, isTruck, len: isTruck ? 7.8 : 4.6, w: isTruck ? 2.7 : 2.15, topY: isTruck ? 3.05 : 1.65 });
        const nx = -Math.cos(bh), nz = Math.sin(bh);
        const fx = Math.sin(bh), fz = Math.cos(bh);
        for (const sOff of [-2.4, 0, 2.4]) pushCone(bx + fx * sOff + nx * 2.2, bz + fz * sOff + nz * 2.2);
      };
      addBlk(x1 + ix * 13.5, z1 + iz * 13.5, Math.atan2(iz, -ix));
      if (!isUTurn) addBlk(x1 - ox * 13.5, z1 - oz * 13.5, Math.atan2(oz, -ox));
    }

    // Resolve posição 100% desobstruída e fora do corredor transitável para a placa de cada curva
    const signs = [];
    for (let k = 0; k < corners.length; k++) {
      const c = corners[k];
      const rx = -c.iz, rz = c.ix;
      let chosen = null;
      for (let ci = 0; ci < SIGN_CANDIDATES.length; ci++) {
        const [fwd, lat, boardY] = SIGN_CANDIDATES[ci];
        const ax = c.x1 + c.ix * fwd + rx * lat;
        const az = c.z1 + c.iz * fwd + rz * lat;
        const reason = this._checkSignClear(ax, az, boardY, c.ix, c.iz, blockers, signs, allSegs);
        if (!reason) {
          chosen = { x: ax, z: az, boardY, rotY: Math.atan2(-c.ix, -c.iz), dir: c.dir, ix: c.ix, iz: c.iz, ox: c.ox, oz: c.oz, cross: c.cross, cornerX: c.x1, cornerZ: c.z1, obstructed: false, reason: null };
          break;
        }
      }
      if (!chosen) {
        // Fallback lateral elevado fora da pista
        const sideSign = c.dir === 'right' ? -1 : 1;
        const ax = c.x1 + c.ix * 6.0 + rx * (sideSign * 8.5);
        const az = c.z1 + c.iz * 6.0 + rz * (sideSign * 8.5);
        const reason = this._checkSignClear(ax, az, 5.2, c.ix, c.iz, blockers, signs, allSegs);
        chosen = { x: ax, z: az, boardY: 5.2, rotY: Math.atan2(-c.ix, -c.iz), dir: c.dir, ix: c.ix, iz: c.iz, ox: c.ox, oz: c.oz, cross: c.cross, cornerX: c.x1, cornerZ: c.z1, obstructed: !!reason, reason };
      }
      signs.push(chosen);
    }

    return { corners, blockers, cones, signs };
  }

  _setupCourseProps(race) {
    this._clearCourseProps();
    const plan = this._planCourse(race);
    let coneIdx = 0, arrIdx = 0, blkIdx = 0;

    // 1. Cones validados fora do corredor da pista
    for (let i = 0; i < plan.cones.length && coneIdx < MAX_CONES; i++) {
      const cn = plan.cones[i];
      const gy = Math.max(0, groundY(cn.x, cn.z));
      this._pos3.set(cn.x, gy, cn.z);
      this._quat.identity();
      this._mat4.compose(this._pos3, this._quat, this._scl);
      this.coneInst.setMatrixAt(coneIdx++, this._mat4);
    }

    // 2. Carros e caminhões bloqueadores nas saídas erradas com colisão física
    for (let i = 0; i < plan.blockers.length && blkIdx < MAX_BLOCKERS; i++) {
      const bk = plan.blockers[i];
      const b = this.blockerPool[blkIdx++];
      const gy = Math.max(0, groundY(bk.x, bk.z));
      b.g.position.set(bk.x, gy, bk.z);
      b.g.rotation.y = bk.h;
      b.g.visible = true;
      const alongX = Math.abs(Math.sin(bk.h)) > 0.7;
      const rx = (alongX ? b.len : b.w) * 0.5 + 0.35;
      const rz = (alongX ? b.w : b.len) * 0.5 + 0.35;
      this.blockerBoxes.push(addBox(bk.x - rx, bk.z - rz, bk.x + rx, bk.z + rz, 3.0));
    }

    // 3. Placas Chevron elevadas 100% desobstruídas e voltadas de frente ao piloto
    this._placedSigns = [];
    for (let i = 0; i < plan.signs.length && arrIdx < MAX_ARROWS; i++) {
      const sp = plan.signs[i];
      const a = this.arrowPool[arrIdx++];
      const gy = Math.max(0, groundY(sp.x, sp.z));
      const postH = Math.max(1.2, sp.boardY - SIGN_H * 0.5 + 0.08);
      a.postL.scale.y = postH; a.postL.position.y = postH * 0.5;
      a.postR.scale.y = postH; a.postR.position.y = postH * 0.5;
      a.back.position.y = sp.boardY;
      a.board.position.y = sp.boardY;
      a.board.material = sp.dir === 'right' ? this.arrMatR : (sp.dir === 'uturn' ? this.arrMatU : this.arrMatL);
      a.dir = sp.dir;
      a.boardY = sp.boardY;
      a.g.position.set(sp.x, gy, sp.z);
      a.g.rotation.y = sp.rotY;
      a.g.visible = true;
      this._placedSigns.push(sp);
    }

    this.coneInst.count = coneIdx;
    this.coneInst.instanceMatrix.needsUpdate = true;
    this.coneInst.visible = coneIdx > 0;
    this.activeCones = coneIdx;
    this.activeArrows = arrIdx;
    this.activeBlockers = blkIdx;
  }

  // t515: Auditoria geométrica completa de TODAS as 50 corridas (placas + bloqueadores + cones contra todos os segmentos)
  auditSignage() {
    let totalSigns = 0, correctDirection = 0, wrongSignDir = 0, facingDriver = 0;
    let unobstructed = 0, obstructed = 0, overlappingBoards = 0;
    let totalBlockers = 0, blockersOnTrack = 0, totalCones = 0, conesOnTrack = 0, signsOnTrack = 0;
    const details = [];
    for (let rIdx = 0; rIdx < RACES.length; rIdx++) {
      const race = RACES[rIdx];
      const plan = this._planCourse(race);
      const segs = race.segs;

      for (let i = 0; i < plan.blockers.length; i++) {
        const bk = plan.blockers[i];
        totalBlockers++;
        const d = minDistToSegs(bk.x, bk.z, segs);
        if (d < 8.5) {
          blockersOnTrack++;
          details.push({ race: race.id, kind: 'blockerOnTrack', x: Math.round(bk.x), z: Math.round(bk.z), d: Math.round(d * 10) / 10 });
        }
      }

      for (let i = 0; i < plan.cones.length; i++) {
        const cn = plan.cones[i];
        totalCones++;
        const d = minDistToSegs(cn.x, cn.z, segs);
        if (d < 5.2) {
          conesOnTrack++;
          details.push({ race: race.id, kind: 'coneOnTrack', x: Math.round(cn.x), z: Math.round(cn.z), d: Math.round(d * 10) / 10 });
        }
      }

      for (let i = 0; i < plan.signs.length; i++) {
        const sp = plan.signs[i];
        totalSigns++;
        const expectedDir = (Math.abs(sp.cross) <= 0.08 && (sp.ix * sp.ox + sp.iz * sp.oz) < -0.95)
          ? 'uturn'
          : (sp.cross > 0 ? 'right' : 'left');
        const dirOk = (sp.dir === expectedDir);
        if (dirOk) correctDirection++; else wrongSignDir++;
        const fnx = Math.sin(sp.rotY), fnz = Math.cos(sp.rotY);
        const faceDot = fnx * (-sp.ix) + fnz * (-sp.iz);
        const faceOk = faceDot >= 0.99;
        if (faceOk) facingDriver++;
        const dTrack = minDistToSegs(sp.x, sp.z, segs);
        const onTrack = dTrack < 6.5;
        if (onTrack) signsOnTrack++;
        let ov = false;
        for (let j = i + 1; j < plan.signs.length; j++) {
          if (Math.hypot(sp.x - plan.signs[j].x, sp.z - plan.signs[j].z) < SIGN_W + 0.5) ov = true;
        }
        if (ov) overlappingBoards++;
        if (!sp.obstructed) unobstructed++; else obstructed++;
        if (!dirOk || !faceOk || sp.obstructed || ov || onTrack) {
          details.push({ race: race.id, kind: 'sign', x: Math.round(sp.x), z: Math.round(sp.z), dirOk, faceOk, obstructed: sp.obstructed, reason: sp.reason, ov, onTrack });
        }
      }
    }
    return {
      racesChecked: RACES.length,
      totalSigns,
      correctDirection,
      wrongSignDir,
      facingDriver,
      unobstructed,
      obstructed,
      overlappingBoards,
      totalBlockers,
      blockersOnTrack,
      totalCones,
      conesOnTrack,
      signsOnTrack,
      details,
    };
  }

  // t515: Aviso de voz da Solara + legenda discreta na aproximação das curvas (1x por curva, sem spam)
  _speakSolaraTurn(dir, cpIdx, dist) {
    const text = dir === 'right'
      ? 'Próxima rua à direita'
      : (dir === 'uturn' ? 'Retorno à frente, prepare-se' : 'Próxima rua à esquerda');
    this.lastVoiceCue = { text, dir, cpIdx, dist: Math.round(dist), spokenAt: Date.now() };

    // Legenda discreta da Solara
    if (this.solaraCue) {
      this.solaraCue.textContent = '☀️ Solara: ' + text;
      this.solaraCue.hidden = false;
      this.solaraCue.style.display = 'flex';
      clearTimeout(this._cueTimer);
      this._cueTimer = setTimeout(() => {
        if (this.solaraCue) {
          this.solaraCue.hidden = true;
          this.solaraCue.style.display = 'none';
        }
      }, 3200);
    }

    // Fala real via voice.js (se existir gravada) com fallback suave pt-BR feminino via speechSynthesis
    const G = this.G;
    const muted = !!(G.audio && G.audio.muted);
    if (muted) return;
    const tryFallbackTTS = () => {
      try {
        if (typeof window === 'undefined' || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return;
        const ss = window.speechSynthesis;
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'pt-BR';
        u.rate = 1.06;
        u.pitch = 1.08;
        u.volume = 0.9;
        const vs = ss.getVoices ? ss.getVoices() : [];
        const pt = vs.find(v => /pt[-_]?br/i.test(v.lang) && /maria|luciana|francisca|female|google|vitoria|camila/i.test(v.name))
          || vs.find(v => /pt[-_]?br/i.test(v.lang))
          || vs.find(v => /^pt/i.test(v.lang));
        if (pt) u.voice = pt;
        ss.cancel();
        ss.speak(u);
      } catch (e) { }
    };
    if (G.voice && typeof G.voice.say === 'function') {
      Promise.resolve(G.voice.say(text, { name: 'Solara', model: 'ela' }, { vol: 0.95 }))
        .then(ok => { if (!ok) tryFallbackTTS(); })
        .catch(() => tryFallbackTTS());
    } else {
      tryFallbackTTS();
    }
  }

  // t515: Atualiza flecha amarela holográfica flutuante (~20 m antes da curva) e voz da Solara
  _updateTurnHoloAndVoice(t) {
    const A = this.active;
    const p = this.G.player;
    if (!A || !p || !this.holoGroup) {
      if (this.holoGroup) this.holoGroup.visible = false;
      this._holoState.visible = false;
      return;
    }
    const pts = A.race.pts;
    const i = A.cpIdx;
    if (i <= 0 || i >= pts.length - 1) {
      this.holoGroup.visible = false;
      this._holoState.visible = false;
      return;
    }
    const [x0, z0] = pts[i - 1];
    const [x1, z1] = pts[i];
    const [x2, z2] = pts[i + 1];
    const d1x = x1 - x0, d1z = z1 - z0, l1 = Math.hypot(d1x, d1z) || 1;
    const d2x = x2 - x1, d2z = z2 - z1, l2 = Math.hypot(d2x, d2z) || 1;
    const ix = d1x / l1, iz = d1z / l1;
    const ox = d2x / l2, oz = d2z / l2;
    const dot = Math.max(-1, Math.min(1, ix * ox + iz * oz));
    const ang = Math.acos(dot);
    if (ang < TURN_MIN_ANG) {
      this.holoGroup.visible = false;
      this._holoState.visible = false;
      return;
    }
    const cross = ix * oz - iz * ox;
    const isUTurn = (dot < -0.95 && Math.abs(cross) <= 0.08);
    const dir = isUTurn ? 'uturn' : (cross > 0 ? 'right' : 'left');
    const dist = Math.hypot(x1 - p.x, z1 - p.z);

    // Flecha amarela holográfica flutuando no alto (~20 m antes da esquina; visível de 58 m até 5 m)
    if (dist <= 58 && dist >= 5) {
      const back = Math.min(20, Math.max(4, dist - 7));
      const hx = x1 - ix * back;
      const hz = z1 - iz * back;
      const gy = Math.max(0, groundY(hx, hz));
      const hy = gy + 4.35 + 0.16 * Math.sin(t * 4.5);
      this.holoGroup.position.set(hx, hy, hz);
      this.holoGroup.rotation.y = Math.atan2(-ix, -iz);
      const mat = dir === 'right' ? this.holoMatR : (dir === 'uturn' ? this.holoMatU : this.holoMatL);
      this.holoBoard.material = mat;
      mat.opacity = 0.80 + 0.12 * Math.sin(t * 6.0);
      this.holoGlowMat.opacity = 0.28 + 0.16 * Math.sin(t * 6.0);
      this.holoGroup.visible = true;
      this._holoState = { visible: true, dir, dist: Math.round(dist), x: Math.round(hx), y: Math.round(hy * 10) / 10, z: Math.round(hz) };
    } else {
      this.holoGroup.visible = false;
      this._holoState.visible = false;
    }

    // Voz da Solara 1x por curva na aproximação (~48 m até 6 m antes de virar)
    if (dist <= 48 && dist >= 6 && !A.spokenCp.has(i)) {
      A.spokenCp.add(i);
      this._speakSolaraTurn(dir, i, dist);
    }
  }

  _syncRaceRoute() {
    const A = this.active;
    if (!A) { this.G.raceRoute = null; return; }
    const pts = A.race.pts;
    const arr = pts.slice();
    const ci = Math.min(pts.length - 1, Math.max(1, A.cpIdx));
    arr._seg = [pts[ci - 1], pts[ci]];
    arr._next = pts[ci];
    this.G.raceRoute = arr;
  }

  _ensureCar(x, z, h) {
    const G = this.G, p = G.player;
    if (!p) return null;
    const isLandCar = (v) => v && !v.isHeli && !v.isPlane && !(v.spec && (v.spec.boat || v.spec.air)) && v.type !== 'boat' && v.type !== 'jet';
    let car = isLandCar(p.vehicle) ? p.vehicle : null;
    if (!car) {
      if (p.vehicle && G.leaveCar) G.leaveCar(true);
      if (isLandCar(G.sigCar)) car = G.sigCar;
      if (!car && Array.isArray(G.vehicles)) {
        car = G.vehicles.find(v => v.mine && isLandCar(v)) || G.vehicles.find(v => isLandCar(v));
      }
      if (car && G.enterCar) G.enterCar(car);
    }
    if (car && car.place) {
      car.place(x, z, h);
      car.vx = 0; car.vz = 0; car.vf = 0; car.steer = 0;
      p.x = car.x; p.y = car.y; p.z = car.z; p.h = car.h;
      G.camYaw = h;
      if (G.snapCam) G.snapCam();
    }
    return car;
  }

  startRace(raceId, diffId) {
    if (!this.built) this.build();
    if (diffId && DIFFICULTIES[diffId]) this.setDifficulty(diffId);
    const race = RACES.find(r => r.id === raceId) || RACES[0];
    if (!race) return false;
    const G = this.G;
    if (G.onBus || G.onMetro) return false;

    this.hideFinish();
    if (this.active) this.stopRace('restart');

    const diff = DIFFICULTIES[this.difficulty] || DIFFICULTIES.media;
    const startH = race.startH;
    const fx = Math.sin(startH), fz = Math.cos(startH);
    const rx = -fz, rz = fx;
    const px = race.startX - fx * 6 + rx * 2.4;
    const pz = race.startZ - fz * 6 + rz * 2.4;
    this._ensureCar(px, pz, startH);

    // posiciona os 3 rivais no grid de largada
    const gridOffsets = [
      { back: 1.5, side: -2.4 },
      { back: 6.5, side: -2.4 },
      { back: 1.5, side:  2.4 },
    ];
    for (let i = 0; i < this.rivals.length; i++) {
      const rv = this.rivals[i];
      const go = gridOffsets[i];
      rv.s = Math.max(0, 4 - go.back);
      rv.speed = 6 * diff.speedMult;
      rv.finished = false;
      rv.finishTime = 0;
      rv.x = race.startX - fx * go.back + rx * go.side;
      rv.z = race.startZ - fz * go.back + rz * go.side;
      const gy = groundY(rv.x, rv.z);
      rv.y = gy > 0 ? gy : 0;
      rv.h = startH;
      rv.group.position.set(rv.x, rv.y, rv.z);
      rv.group.rotation.y = rv.h;
      rv.group.visible = true;
    }

    this.active = {
      race, diff, cpIdx: 1, t: 0, playerS: 0, pos: 4,
      finished: false, lastCoins: 0,
      bestBefore: this.records[race.id] || null,
      spokenCp: new Set(),
    };
    this._syncRaceRoute();
    this._lastRaceId = race.id;
    this._setupCourseProps(race);
    this._syncCheckpointVisuals();
    this._updatePortalPool();

    this.card.hidden = true;
    this.card.style.display = 'none';
    this.bStart.hidden = true;
    this.bar.hidden = false;
    this.bar.style.display = 'flex';
    this._syncCardUI();
    this._hudTick = 99;
    this._updateHud(0, 0);

    try { G.ui && G.ui.toast('🏁 ' + race.name + ' · ' + race.distLabel + ' (' + fmtKm(race.km) + ') · ' + diff.label + ' — Largada!', 3000); } catch (e) { }
    return true;
  }

  _syncCheckpointVisuals() {
    const A = this.active;
    if (!A) {
      this.cpGroup.visible = false;
      this.nextCpGroup.visible = false;
      return;
    }
    const pts = A.race.pts;
    const i = A.cpIdx;
    if (i >= pts.length) {
      this.cpGroup.visible = false;
      this.nextCpGroup.visible = false;
      return;
    }
    const [cx, cz] = pts[i];
    const [px, pz] = pts[i - 1];
    const h = Math.atan2(cx - px, cz - pz);
    const gy = Math.max(0, groundY(cx, cz));
    this.cpGroup.position.set(cx, gy, cz);
    this.cpGroup.rotation.y = h;
    this.cpMat.color.setHex(i === pts.length - 1 ? 0x00ff9d : A.race.color);
    this.cpGroup.visible = true;

    if (i + 1 < pts.length) {
      const [nx, nz] = pts[i + 1];
      const ngy = Math.max(0, groundY(nx, nz));
      this.nextCpGroup.position.set(nx, ngy, nz);
      this.nextCpMat.color.setHex(A.race.color);
      this.nextCpGroup.visible = true;
    } else {
      this.nextCpGroup.visible = false;
    }
  }

  stopRace(reason = 'cancel') {
    if (!this.active) return false;
    const raceName = this.active.race.name;
    this.active = null;
    this.cpGroup.visible = false;
    this.nextCpGroup.visible = false;
    if (this.holoGroup) this.holoGroup.visible = false;
    this._holoState.visible = false;
    this.G.raceRoute = null;
    clearTimeout(this._cueTimer);
    if (this.solaraCue) { this.solaraCue.hidden = true; this.solaraCue.style.display = 'none'; }
    this._clearCourseProps();
    for (let i = 0; i < this.rivals.length; i++) this.rivals[i].group.visible = false;
    this.bar.hidden = true;
    this.bar.style.display = 'none';
    this._updatePortalPool();
    if (reason === 'cancel') {
      try { this.G.ui && this.G.ui.toast('✕ Você desistiu da corrida: ' + raceName, 2200); } catch (e) { }
    }
    return true;
  }

  _finishRace() {
    const A = this.active;
    if (!A || A.finished) return;
    A.finished = true;
    const place = A.pos;
    const race = A.race;
    const diff = A.diff || DIFFICULTIES.media;
    const finalT = Math.max(1, Math.round(A.t * 10) / 10);
    const prevBest = this.records[race.id];
    const isRecord = !prevBest || finalT < prevBest;
    if (isRecord) {
      this.records[race.id] = finalT;
      saveRecords(this.records);
    }

    const baseCoins = race.rewards[Math.min(race.rewards.length - 1, Math.max(0, place - 1))] || 10;
    const coins = Math.round(baseCoins * diff.coinMult);
    let granted = false;
    try {
      const vida = this.G.nov && this.G.nov.get('vida');
      if (vida && typeof vida.add === 'function') granted = !!vida.add(coins, 'corrida508');
    } catch (e) { }
    A.lastCoins = granted ? coins : 0;

    const medals = ['🏆 1º LUGAR!', '🥈 2º LUGAR!', '🥉 3º LUGAR!', '🏁 4º LUGAR!'];
    this.finTitle.textContent = (medals[place - 1] || ('🏁 ' + place + 'º LUGAR!')) + ' · ' + race.name;
    const recTxt = isRecord ? ' · ⭐ Novo recorde!' : (' · Recorde: ' + fmtTime(prevBest));
    const coinTxt = granted ? (' · +' + coins + ' moedas') : '';
    this.finSub.textContent = diff.label + ' · ' + race.distLabel + ' (' + fmtKm(race.km) + ') · Tempo: ' + fmtTime(finalT) + recTxt + coinTxt;

    this.lastResult = { raceId: race.id, difficulty: diff.id, distTier: race.distTier, place, time: finalT, record: isRecord, coins: A.lastCoins };
    this.stopRace('finish');
    this.finCard.hidden = false;
    this.finCard.style.display = 'flex';
  }

  _updateRivals(dt, t) {
    const A = this.active;
    const race = A.race;
    const diff = A.diff || DIFFICULTIES.media;
    const p = this.G.player;
    const px = p ? p.x : 0, pz = p ? p.z : 0;

    for (let i = 0; i < this.rivals.length; i++) {
      const rv = this.rivals[i];
      if (rv.finished) continue;
      sampleRacePath(race, rv.s, this._pose);
      sampleRacePath(race, Math.min(race.totalLen, rv.s + 28), this._pose2);
      let dh = Math.abs(this._pose2.h - this._pose.h);
      if (dh > Math.PI) dh = Math.abs(dh - Math.PI * 2);
      const turnFactor = dh > 0.35 ? 0.60 : 1.0;

      const gap = A.playerS - rv.s;
      const rubber = Math.max(diff.rubberMin, Math.min(diff.rubberMax, 1 + gap * 0.0012));
      const wave = 1 + 0.06 * Math.sin(t * 0.8 + rv.phase);
      const targetSpd = rv.baseSpeed * diff.speedMult * turnFactor * rubber * wave;
      rv.speed += (targetSpd - rv.speed) * Math.min(1, dt * 2.4);
      rv.s += rv.speed * dt;

      if (rv.s >= race.totalLen) {
        rv.s = race.totalLen;
        rv.finished = true;
        rv.finishTime = A.t;
      }
      sampleRacePath(race, rv.s, this._pose);
      const rx = -Math.cos(this._pose.h), rz = Math.sin(this._pose.h);
      let tx = this._pose.x + rx * rv.lane;
      let tz = this._pose.z + rz * rv.lane;

      const dxp = tx - px, dzp = tz - pz;
      const d2 = dxp * dxp + dzp * dzp;
      if (d2 > 0.01 && d2 < 20.25) {
        const d = Math.sqrt(d2);
        const push = (4.5 - d) * 0.55;
        tx += (dxp / d) * push;
        tz += (dzp / d) * push;
      }

      rv.x = tx; rv.y = this._pose.y; rv.z = tz; rv.h = this._pose.h;
      rv.group.position.set(rv.x, rv.y, rv.z);
      rv.group.rotation.y = rv.h;
      const wr = rv.speed * dt * 2.4;
      for (let w = 0; w < rv.wheels.length; w++) rv.wheels[w].rotation.x += wr;
    }
  }

  _updateHud(dx, dz) {
    const A = this.active;
    if (!A) return;
    const totalCp = A.race.pts.length - 1;
    const curCp = Math.min(totalCp, A.cpIdx);
    const laps = A.race.laps || 1;
    const curLap = laps > 1 ? Math.min(laps, Math.floor(A.playerS / A.race.lapLen) + 1) : 1;
    const placeTxt = A.pos + 'º / 4';
    const cpTxt = (laps > 1 ? ('Volta ' + curLap + '/' + laps + ' · ') : '') + 'Portal ' + curCp + '/' + totalCp;
    const timeTxt = fmtTime(A.t);
    const dist = Math.round(Math.hypot(dx, dz));
    const distTxt = dist + ' m';

    if (placeTxt !== this._lastPlaceTxt) { this.elPos.textContent = placeTxt; this._lastPlaceTxt = placeTxt; }
    if (cpTxt !== this._lastCpTxt) { this.elCp.textContent = cpTxt; this._lastCpTxt = cpTxt; }
    if (timeTxt !== this._lastTimeTxt) { this.elTime.textContent = timeTxt; this._lastTimeTxt = timeTxt; }
    if (distTxt !== this._lastDistTxt) { this.elDist.textContent = distTxt; this._lastDistTxt = distTxt; }

    const p = this.G.player;
    const ph = p && p.vehicle ? p.vehicle.h : (p ? p.h : 0);
    const targetH = Math.atan2(dx, dz);
    let rel = ph - targetH;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    this.elArrow.style.transform = 'rotate(' + Math.round((rel * 180) / Math.PI) + 'deg)';
  }

  act() {
    if (!this.built || this.active) return false;
    const target = this._selectedRace || this.nearPortal;
    if (this.nearPortal && target) return this.startRace(target.id);
    return false;
  }

  update(dt, t) {
    if (!this.built) {
      if (this.G._tryBuild && !this.G._tryBuild()) return;
      this.build();
    }
    const G = this.G, p = G.player;
    if (!p) return;

    const pulse = 0.22 + 0.08 * Math.sin(t * 2.6);
    for (let i = 0; i < this.portalPool.length; i++) {
      if (this.portalPool[i].g.visible) this.portalPool[i].pMat.opacity = pulse;
    }

    if (!this.active) {
      this._portalTick += dt;
      if (this._portalTick >= 0.35) {
        this._portalTick = 0;
        this._updatePortalPool();
      }
      // Detecta portal de corrida a ~30 m (<= 32 m), a pé ou dirigindo um carro
      let best = null, bestD2 = ACCEPT_DIST * ACCEPT_DIST;
      for (let i = 0; i < RACES.length; i++) {
        const r = RACES[i];
        const dx = p.x - r.startX, dz = p.z - r.startZ;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestD2) { bestD2 = d2; best = r; }
      }
      const nextNear = (!G.onBus && !G.onMetro && best) ? best : null;
      const changed = (nextNear ? nextNear.id : null) !== (this.nearPortal ? this.nearPortal.id : null);
      this.nearPortal = nextNear;
      if (this.nearPortal) {
        if (changed || !this._selectedRace) this._selectedRace = this.nearPortal;
        if (this.card.hidden || changed) {
          this.card.hidden = false;
          this.card.style.display = 'flex';
          this.bStart.hidden = false;
          this._syncCardUI();
        }
      } else {
        this._selectedRace = null;
        if (!this.card.hidden) {
          this.card.hidden = true;
          this.card.style.display = 'none';
          this.bStart.hidden = true;
        }
      }
      return;
    }

    // ---- Corrida ativa
    const A = this.active;
    A.t += dt;

    // Pisca giroflex dos caminhões/carros bloqueadores
    const blink = Math.floor(t * 6) % 2 === 0;
    this.beaconMatA.color.setHex(blink ? 0xff2a2a : 0xffaa00);
    this.beaconMatB.color.setHex(blink ? 0xffcc00 : 0xff2a2a);

    if (this.cpGroup.visible) {
      const s = 1 + 0.08 * Math.sin(t * 5.0);
      this.cpRing.scale.set(s, s, 1);
    }

    const segIdx = Math.min(A.race.segs.length - 1, Math.max(0, A.cpIdx - 1));
    const seg = A.race.segs[segIdx];
    const proj = ((p.x - seg.x0) * seg.dx + (p.z - seg.z0) * seg.dz) / (seg.len * seg.len);
    const u = Math.max(0, Math.min(1, proj));
    A.playerS = seg.s0 + u * seg.len;

    this._updateRivals(dt, t);
    this._updateTurnHoloAndVoice(t);

    let ahead = 0;
    for (let i = 0; i < this.rivals.length; i++) {
      if (this.rivals[i].s > A.playerS) ahead++;
    }
    A.pos = 1 + ahead;

    const target = A.race.pts[A.cpIdx];
    const dx = target[0] - p.x, dz = target[1] - p.z;
    if (dx * dx + dz * dz <= 18 * 18) {
      A.cpIdx++;
      if (A.cpIdx >= A.race.pts.length) {
        this._finishRace();
        return;
      }
      this._syncCheckpointVisuals();
      this._syncRaceRoute();
      try { G.ui && G.ui.toast('⚡ Portal ' + (A.cpIdx - 1) + '/' + (A.race.pts.length - 1) + '!', 1000); } catch (e) { }
    }

    this._hudTick += dt;
    if (this._hudTick >= 0.065) {
      this._hudTick = 0;
      const curTarget = A.race.pts[A.cpIdx];
      this._updateHud(curTarget[0] - p.x, curTarget[1] - p.z);
    }
  }

  getState() {
    return {
      active: this.active ? {
        id: this.active.race.id, name: this.active.race.name,
        cpIdx: this.active.cpIdx, totalCp: this.active.race.pts.length - 1,
        pos: this.active.pos, distTier: this.active.race.distTier,
        difficulty: this.active.diff ? this.active.diff.id : this.difficulty,
      } : null,
      difficulty: this.difficulty,
      nearPortal: this.nearPortal ? this.nearPortal.id : null,
      selectedRace: this._selectedRace ? this._selectedRace.id : null,
      holo: Object.assign({}, this._holoState),
      lastVoiceCue: this.lastVoiceCue ? Object.assign({}, this.lastVoiceCue) : null,
    };
  }

  info() {
    const A = this.active;
    const distCounts = { curta: 0, media: 0, longa: 0, ultra: 0 };
    for (let i = 0; i < RACES.length; i++) distCounts[RACES[i].distTier]++;
    return {
      built: this.built,
      races: RACES.length,
      distCounts,
      difficulty: this.difficulty,
      selectedRace: this._selectedRace ? this._selectedRace.id : null,
      portals: this.portalPool.length,
      rivals: this.rivals.length,
      eventCars: this.eventCars.length,
      meshes: this.meshes,
      nearPortal: this.nearPortal ? this.nearPortal.id : null,
      activeCones: this.activeCones,
      activeArrows: this.activeArrows,
      activeBlockers: this.activeBlockers,
      blockerBoxes: this.blockerBoxes.length,
      active: A ? {
        id: A.race.id, name: A.race.name, cat: A.race.cat, laps: A.race.laps || 1,
        km: A.race.km, distTier: A.race.distTier, distLabel: A.race.distLabel,
        difficulty: A.diff ? A.diff.id : this.difficulty,
        cpIdx: A.cpIdx, totalCp: A.race.pts.length - 1,
        pos: A.pos, t: Math.round(A.t * 10) / 10,
        rivalsVisible: this.rivals.filter(r => r.group.visible).length,
      } : null,
      records: this.records,
      lastResult: this.lastResult || null,
    };
  }
}
