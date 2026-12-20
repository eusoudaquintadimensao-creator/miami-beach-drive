// t525: 40 Rachas de Rua únicos (dois lados da cidade, rio/baía e pontes), 6 veículos tunados
// (incluindo caminhonetes tunadas), torcida animada de NPCs + Solara 3D na largada (3-2-1-JÁ!),
// falas imersivas dos corredores (100% respeitosas) e rampas de salto com placas de vidro quebráveis.
// Lazy-load via t483.js — zero KB no download inicial. 100% DOM API (zero innerHTML / eval / Function).
import * as THREE from 'three';
import { HOOKS, baseGroundY, surfaceY, collide } from './world.js';
import { Vehicle, SPECS } from './vehicles.js';
import { clamp, lerp, angDiff } from './util.js';

// ---- Utilitários puros (checksum anti-adulteração FNV-1a + DOM seguro)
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

// ---- 40 Rachas de Rua Únicos (todas as rotas strictly sobre a malha viária real de world.js)
// Lado Leste (Orla/Miami Beach): x ∈ {60, 180, 300}, z ∈ {-600..600 passo 150}
// Pontes sobre a Baía/Rio: z = -450 (Ponte Norte) e z = 450 (Ponte Sul), x ∈ [-300, 60]
// Lado Oeste (Centro/Brickell): x ∈ {-660, -540, -420, -300}, z ∈ {-600..600 passo 150}
function buildRachaDefs() {
  const raw = [
    // --- ZONA 1: ORLA & PRAIA (8 rachas únicos no Lado Leste) ---
    { id: 'racha01', name: 'Racha Ocean Drive Express', zone: 'Orla & Praia', side: 'leste', color: 0xff6b35, hex: '#ff6b35', prize: 260,
      pts: [[300,-450],[300,450],[180,450],[180,-450]] },
    { id: 'racha02', name: 'Corrida das Palmeiras Sul', zone: 'Orla & Praia', side: 'leste', color: 0xff9f1c, hex: '#ff9f1c', prize: 270,
      pts: [[300,0],[300,600],[60,600],[60,0]] },
    { id: 'racha03', name: 'Circuito Collins Norte', zone: 'Orla & Praia', side: 'leste', color: 0x00d4ff, hex: '#00d4ff', prize: 270,
      pts: [[60,-600],[300,-600],[300,0],[60,0]] },
    { id: 'racha04', name: 'Zigue-Zague da Orla', zone: 'Orla & Praia', side: 'leste', color: 0xff2e88, hex: '#ff2e88', prize: 290,
      pts: [[300,-600],[300,-150],[180,-150],[180,300],[300,300],[300,600],[60,600],[60,-600]] },
    { id: 'racha05', name: 'Sprint Washington Turbo', zone: 'Orla & Praia', side: 'leste', color: 0x2ec4b6, hex: '#2ec4b6', prize: 280,
      pts: [[180,-600],[300,-600],[300,600],[180,600]] },
    { id: 'racha06', name: 'Anel Completo da Ilha', zone: 'Orla & Praia', side: 'leste', color: 0xf72585, hex: '#f72585', prize: 300,
      pts: [[300,-600],[300,600],[60,600],[60,-600]] },
    { id: 'racha07', name: 'Chicane Solara Central', zone: 'Orla & Praia', side: 'leste', color: 0x3a86ff, hex: '#3a86ff', prize: 285,
      pts: [[60,-450],[300,-450],[300,-150],[180,-150],[180,150],[300,150],[300,450],[60,450]] },
    { id: 'racha08', name: 'Racha Brisa do Atlântico', zone: 'Orla & Praia', side: 'leste', color: 0x06d6a0, hex: '#06d6a0', prize: 295,
      pts: [[300,600],[300,-300],[180,-300],[180,-600],[60,-600],[60,300],[180,300],[180,600]] },

    // --- ZONA 2: PONTES & BAÍA (10 rachas únicos cruzando o rio/baía e os dois lados!) ---
    { id: 'racha09', name: 'Racha das Duas Pontes', zone: 'Pontes & Baía', side: 'ambos', color: 0xffbe0b, hex: '#ffbe0b', prize: 340,
      pts: [[60,-450],[60,450],[-300,450],[-300,-450]] },
    { id: 'racha10', name: 'Travessia da Baía Turbo', zone: 'Pontes & Baía', side: 'ambos', color: 0x00f5d4, hex: '#00f5d4', prize: 350,
      pts: [[300,-450],[300,450],[-300,450],[-300,-450]] },
    { id: 'racha11', name: 'Grande Baía Centro-Orla', zone: 'Pontes & Baía', side: 'ambos', color: 0xfb5607, hex: '#fb5607', prize: 360,
      pts: [[180,-450],[180,450],[-420,450],[-420,-450]] },
    { id: 'racha12', name: 'Racha Ponte Norte Express', zone: 'Pontes & Baía', side: 'ambos', color: 0x8338ec, hex: '#8338ec', prize: 355,
      pts: [[-300,-450],[60,-450],[60,-600],[300,-600],[300,450],[-420,450],[-420,-450]] },
    { id: 'racha13', name: 'Racha Ponte do Pôr do Sol', zone: 'Pontes & Baía', side: 'ambos', color: 0xff006e, hex: '#ff006e', prize: 365,
      pts: [[-300,450],[300,450],[300,600],[60,600],[60,-450],[-540,-450],[-540,450]] },
    { id: 'racha14', name: 'Maratona das Águas', zone: 'Pontes & Baía', side: 'ambos', color: 0x00bbf9, hex: '#00bbf9', prize: 375,
      pts: [[300,-450],[300,450],[-540,450],[-540,-450]] },
    { id: 'racha15', name: 'Bulevar & Collins Dual', zone: 'Pontes & Baía', side: 'ambos', color: 0x06d6a0, hex: '#06d6a0', prize: 360,
      pts: [[60,-450],[180,-450],[180,150],[60,150],[60,450],[-300,450],[-300,-150],[-420,-150],[-420,-450]] },
    { id: 'racha16', name: 'Circuito Marginal do Rio', zone: 'Pontes & Baía', side: 'ambos', color: 0xff9f1c, hex: '#ff9f1c', prize: 370,
      pts: [[-300,-450],[60,-450],[60,0],[300,0],[300,450],[-300,450],[-300,150],[-420,150],[-420,-450]] },
    { id: 'racha17', name: 'Super Giro Solara Total', zone: 'Pontes & Baía', side: 'ambos', color: 0xf72585, hex: '#f72585', prize: 390,
      pts: [[300,-450],[300,450],[-660,450],[-660,-450]] },
    { id: 'racha18', name: 'Racha Pontes Invertido', zone: 'Pontes & Baía', side: 'ambos', color: 0x4cc9f0, hex: '#4cc9f0', prize: 350,
      pts: [[-300,450],[-300,-450],[180,-450],[180,450]] },

    // --- ZONA 3: CENTRO & BRICKELL (8 rachas únicos no Lado Oeste) ---
    { id: 'racha19', name: 'Racha Bulevar da Baía', zone: 'Centro & Brickell', side: 'oeste', color: 0x3a86ff, hex: '#3a86ff', prize: 280,
      pts: [[-300,-600],[-300,600],[-420,600],[-420,-600]] },
    { id: 'racha20', name: 'Brickell High Speed', zone: 'Centro & Brickell', side: 'oeste', color: 0xff595e, hex: '#ff595e', prize: 290,
      pts: [[-300,-450],[-300,450],[-540,450],[-540,-450]] },
    { id: 'racha21', name: 'Anel do Centro Financeiro', zone: 'Centro & Brickell', side: 'oeste', color: 0xffca3a, hex: '#ffca3a', prize: 300,
      pts: [[-300,-600],[-300,600],[-660,600],[-660,-600]] },
    { id: 'racha22', name: 'Chicane das Torres Oeste', zone: 'Centro & Brickell', side: 'oeste', color: 0x8ac926, hex: '#8ac926', prize: 305,
      pts: [[-420,-600],[-300,-600],[-300,-150],[-540,-150],[-540,300],[-300,300],[-300,600],[-660,600],[-660,-600]] },
    { id: 'racha23', name: 'Racha Avenida 5 Centro', zone: 'Centro & Brickell', side: 'oeste', color: 0x1982c4, hex: '#1982c4', prize: 295,
      pts: [[-540,-600],[-540,600],[-660,600],[-660,-600]] },
    { id: 'racha24', name: 'Distrito Sul Brickell', zone: 'Centro & Brickell', side: 'oeste', color: 0x6a4c93, hex: '#6a4c93', prize: 285,
      pts: [[-300,0],[-300,600],[-660,600],[-660,0]] },
    { id: 'racha25', name: 'Distrito Norte Downtown', zone: 'Centro & Brickell', side: 'oeste', color: 0xff924c, hex: '#ff924c', prize: 285,
      pts: [[-300,-600],[-300,0],[-660,0],[-660,-600]] },
    { id: 'racha26', name: 'Labirinto de Avenidas', zone: 'Centro & Brickell', side: 'oeste', color: 0x00bbf9, hex: '#00bbf9', prize: 315,
      pts: [[-300,-450],[-300,-150],[-420,-150],[-420,150],[-300,150],[-300,450],[-540,450],[-540,150],[-660,150],[-660,-450]] },

    // --- ZONA 4: CIRCUITO NOTURNO (8 rachas técnicos urbanos) ---
    { id: 'racha27', name: 'Neon Rush da Orla', zone: 'Circuito Noturno', side: 'leste', color: 0xff4fb8, hex: '#ff4fb8', prize: 310,
      pts: [[60,-600],[300,-600],[300,-300],[180,-300],[180,300],[300,300],[300,600],[60,600]] },
    { id: 'racha28', name: 'Meia-Noite no Bulevar', zone: 'Circuito Noturno', side: 'oeste', color: 0x29f0ff, hex: '#29f0ff', prize: 310,
      pts: [[-300,600],[-300,-300],[-420,-300],[-420,-600],[-540,-600],[-540,300],[-420,300],[-420,600]] },
    { id: 'racha29', name: 'Drift das Ruas Centrais', zone: 'Circuito Noturno', side: 'leste', color: 0xb5179e, hex: '#b5179e', prize: 300,
      pts: [[60,-300],[300,-300],[300,300],[60,300]] },
    { id: 'racha30', name: 'Sombra do Viaduto', zone: 'Circuito Noturno', side: 'ambos', color: 0x7209b7, hex: '#7209b7', prize: 365,
      pts: [[-420,-450],[60,-450],[60,150],[300,150],[300,450],[-420,450]] },
    { id: 'racha31', name: 'Turbo Escadaria Urbana', zone: 'Circuito Noturno', side: 'oeste', color: 0x4cc9f0, hex: '#4cc9f0', prize: 315,
      pts: [[-660,-450],[-420,-450],[-420,-150],[-300,-150],[-300,450],[-540,450],[-540,150],[-660,150]] },
    { id: 'racha32', name: 'Racha Farol Baixo', zone: 'Circuito Noturno', side: 'leste', color: 0xf72585, hex: '#f72585', prize: 305,
      pts: [[180,-450],[300,-450],[300,150],[60,150],[60,600],[180,600]] },
    { id: 'racha33', name: 'Corredor de Neons', zone: 'Circuito Noturno', side: 'ambos', color: 0x00f5d4, hex: '#00f5d4', prize: 375,
      pts: [[60,450],[60,-450],[-300,-450],[-300,-600],[-540,-600],[-540,450]] },
    { id: 'racha34', name: 'Racha Relâmpago 2088', zone: 'Circuito Noturno', side: 'ambos', color: 0xffbe0b, hex: '#ffbe0b', prize: 380,
      pts: [[300,450],[300,-450],[-300,-450],[-300,0],[-540,0],[-540,450]] },

    // --- ZONA 5: DESAFIO URBANO & EXPRESSO (6 rachas únicos de longa distância) ---
    { id: 'racha35', name: 'Expresso Costa a Costa', zone: 'Desafio Urbano', side: 'ambos', color: 0xff6b35, hex: '#ff6b35', prize: 395,
      pts: [[300,-450],[60,-450],[-300,-450],[-300,-600],[-660,-600],[-660,450],[300,450]] },
    { id: 'racha36', name: 'Racha Industrial Oeste', zone: 'Desafio Urbano', side: 'oeste', color: 0x06d6a0, hex: '#06d6a0', prize: 320,
      pts: [[-420,-450],[-420,450],[-660,450],[-660,-450]] },
    { id: 'racha37', name: 'Circuito Duplo de Brickell', zone: 'Desafio Urbano', side: 'oeste', color: 0x3a86ff, hex: '#3a86ff', prize: 325,
      pts: [[-300,-600],[-300,0],[-420,0],[-420,600],[-660,600],[-660,-300],[-540,-300],[-540,-600]] },
    { id: 'racha38', name: 'Racha das Quatro Avenidas', zone: 'Desafio Urbano', side: 'leste', color: 0xff006e, hex: '#ff006e', prize: 315,
      pts: [[60,-600],[180,-600],[180,-150],[300,-150],[300,450],[180,450],[180,600],[60,600]] },
    { id: 'racha39', name: 'Copa Baía & Pontes Pro', zone: 'Desafio Urbano', side: 'ambos', color: 0x8338ec, hex: '#8338ec', prize: 410,
      pts: [[180,-450],[180,0],[300,0],[300,450],[-300,450],[-300,600],[-540,600],[-540,-450]] },
    { id: 'racha40', name: 'Grande Final 40 Rachas', zone: 'Desafio Urbano', side: 'ambos', color: 0xffd166, hex: '#ffd166', prize: 500,
      pts: [[300,-450],[300,600],[60,600],[60,450],[-300,450],[-300,600],[-660,600],[-660,-600],[-300,-600],[-300,-450]] },
  ];

  // Calcula distância do circuito e ajusta voltas para ~180 s (160–200 s em ritmo real de racha ~38 m/s)
  return raw.map((r, idx) => {
    let loopDist = 0;
    const n = r.pts.length;
    for (let i = 0; i < n; i++) {
      const a = r.pts[i], b = r.pts[(i + 1) % n];
      loopDist += Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
    const targetDist = 6840; // ~180 s * 38 m/s
    const laps = clamp(Math.round(targetDist / Math.max(loopDist, 1)), 1, 5);
    const totalDist = Math.round(loopDist * laps);
    const targetSec = clamp(Math.round(totalDist / 38), 160, 200);
    return {
      ...r,
      index: idx,
      num: idx + 1,
      loopDist: Math.round(loopDist),
      laps,
      totalDist,
      targetSec,
      crossesBay: r.pts.some(p => p[0] <= -300) && r.pts.some(p => p[0] >= 60),
    };
  });
}

export const RACHAS_LIST = buildRachaDefs();

// ---- Portais 3D de Racha de Rua nos dois lados da cidade (fora da faixa central)
const PORTAL_SPOTS = [
  { id: 'p_orla',  x: 312,  z: -225, h: -Math.PI / 2, label: 'Rachas Orla',     side: 'leste', defaultRace: 0 },
  { id: 'p_ponte', x: 72,   z: 375,  h: -Math.PI / 2, label: 'Rachas Pontes',   side: 'leste', defaultRace: 8 },
  { id: 'p_centro',x: -288, z: -225, h: Math.PI / 2,  label: 'Rachas Bulevar',  side: 'oeste', defaultRace: 18 },
  { id: 'p_brick', x: -528, z: 225,  h: Math.PI / 2,  label: 'Rachas Brickell', side: 'oeste', defaultRace: 19 },
];

// ---- 6 Rampas permanentes de salto de carro com placa de vidro da cidade (dois lados da cidade!)
const FREE_RAMPS = [
  { id: 'fr1', x: 300,  z: -75,  dirX: 0, dirZ: 1,  art: 0, side: 'leste' }, // Ocean Drive
  { id: 'fr2', x: 180,  z: 225,  dirX: 0, dirZ: -1, art: 1, side: 'leste' }, // Rua Washington
  { id: 'fr3', x: 60,   z: -225, dirX: 0, dirZ: 1,  art: 2, side: 'leste' }, // Av. Collins
  { id: 'fr4', x: -300, z: 75,   dirX: 0, dirZ: -1, art: 3, side: 'oeste' }, // Bulevar da Baía
  { id: 'fr5', x: -420, z: -225, dirX: 0, dirZ: 1,  art: 0, side: 'oeste' }, // Av. Centro
  { id: 'fr6', x: -540, z: 225,  dirX: 0, dirZ: -1, art: 2, side: 'oeste' }, // Brickell Oeste
];

// Dimensões calibradas da rampa de salto de carro (entrada suave, voo limpo, zero travamento)
const RAMP_W = 6.4;
const RAMP_L = 11.0;
const RAMP_TOP = 1.6;
const RAMP_H = 2.05;
const RAMP_HALF = RAMP_L + RAMP_TOP * 0.5;

// ---- Corredores originais (nomes + falas 100% respeitosas, zero palavrões, zero duplo sentido)
const RACER_PROFILES = [
  { name: 'Vega',   isPickup: true,  type: 'pickup',    paint: 0xff3b30, accent: 0xffd60a, glow: 0x00f5ff, rim: 0xffd60a, label: 'VEGA 07' },
  { name: 'Kairo',  isPickup: false, type: 'rc_gt',     paint: 0x00b4d8, accent: 0xffffff, glow: 0xff4fb8, rim: 0x111111, label: 'KAIRO 11' },
  { name: 'Toro',   isPickup: true,  type: 'pickup',    paint: 0x8338ec, accent: 0x00f5d4, glow: 0x00f5d4, rim: 0xffffff, label: 'TORO 88' },
  { name: 'Luna',   isPickup: false, type: 'rc_jdm',    paint: 0xff006e, accent: 0xffbe0b, glow: 0xffbe0b, rim: 0xffbe0b, label: 'LUNA 23' },
  { name: 'Rico',   isPickup: false, type: 'rc_muscle', paint: 0x2ec4b6, accent: 0x111111, glow: 0x39ff14, rim: 0x222222, label: 'RICO 42' },
  { name: 'Sienna', isPickup: true,  type: 'pickup',    paint: 0xff9f1c, accent: 0x111111, glow: 0xff2e88, rim: 0x111111, label: 'SIENNA 99' },
];

export const RACER_LINES = {
  start: [
    'Segura a poeira na ponte!',
    'Motor aquecido! Quero ver quem segura esse grid!',
    'A torcida está vibrando — bora acelerar limpo!',
    'Essa picape tunada vai dar show hoje!',
    'Largada no capricho, foco total na primeira curva!',
  ],
  pass: [
    'Passou lindo! Quero revanche!',
    'Bela ultrapassagem! Não vou facilitar na próxima reta!',
    'Curva fechada à frente, mostra o braço!',
    'Segura esse ritmo que o racha tá pegando fogo!',
    'Uau, passou voando! Vou colar no seu vácuo!',
  ],
  jump: [
    'Essa picape vai voar nessa rampa!',
    'Estilhaçou o vidro no ar! Que salto cinematográfico!',
    'Que decolagem absurda! A torcida foi à loucura!',
    'Salto limpo nas quatro rodas! Mandou muito!',
  ],
  finish: [
    'Corrida incrível! Respeito total na linha de chegada!',
    'Que racha disputado até o último metro!',
    'Belo pódio! Próximo racha já está nos esperando!',
    'Final de arrepiar! Te vejo no próximo desafio!',
  ],
};

// ---- Texturas procedurais (arte da cidade nos vidros, bandeira quadriculada, placa de portal)
const _artCache = new Map();
function getCityGlassTex(idx, isNeon) {
  const k = (isNeon ? 'n' : 's') + '_' + (idx % 4);
  if (_artCache.has(k)) return _artCache.get(k);
  const w = 512, h = 256;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const c = cv.getContext('2d');

  // Céu vibrante
  const sky = c.createLinearGradient(0, 0, 0, h);
  if (isNeon) {
    sky.addColorStop(0, '#0a0826');
    sky.addColorStop(0.55, '#2b0f5e');
    sky.addColorStop(1, '#ff2e88');
  } else {
    sky.addColorStop(0, '#0c4a8c');
    sky.addColorStop(0.52, '#f97316');
    sky.addColorStop(1, '#ffd166');
  }
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);

  // Sol / lua holográfica
  const sx = 120 + (idx % 3) * 135, sy = 96;
  const sunG = c.createRadialGradient(sx, sy, 8, sx, sy, 66);
  sunG.addColorStop(0, isNeon ? '#29f0ff' : '#fff8c5');
  sunG.addColorStop(0.55, isNeon ? 'rgba(255,79,184,0.8)' : 'rgba(255,190,60,0.85)');
  sunG.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = sunG;
  c.beginPath(); c.arc(sx, sy, 66, 0, Math.PI * 2); c.fill();

  // Skyline da cidade + ponte
  const baseY = 178;
  for (let i = 0; i < 16; i++) {
    const bx = 28 + i * 29;
    const bw = 20 + ((i * 7 + idx * 5) % 10);
    const bh = 36 + ((i * 31 + idx * 19) % 86);
    c.fillStyle = isNeon ? '#101436' : '#0f2744';
    c.fillRect(bx, baseY - bh, bw, bh);
    c.fillStyle = isNeon ? (i % 2 ? '#29f0ff' : '#ff4fb8') : '#ffe082';
    for (let wy = baseY - bh + 7; wy < baseY - 8; wy += 9) {
      for (let wx = bx + 4; wx < bx + bw - 5; wx += 6) {
        if ((wx + wy + i) % 3 !== 0) c.fillRect(wx, wy, 3, 5);
      }
    }
  }

  // Ponte estilizada no reflexo
  c.strokeStyle = isNeon ? '#29f0ff' : '#ffe599';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(0, baseY + 8);
  c.quadraticCurveTo(w * 0.25, baseY - 16, w * 0.5, baseY + 8);
  c.quadraticCurveTo(w * 0.75, baseY - 16, w, baseY + 8);
  c.stroke();

  // Palmeiras nas laterais
  c.strokeStyle = isNeon ? '#1a0f3a' : '#0c233a';
  c.lineWidth = 4;
  for (const px of [38, 472]) {
    c.beginPath();
    c.moveTo(px, baseY + 14);
    c.quadraticCurveTo(px + (px < 200 ? 12 : -12), baseY - 30, px + (px < 200 ? 5 : -5), baseY - 58);
    c.stroke();
    const tx = px + (px < 200 ? 5 : -5), ty = baseY - 58;
    c.fillStyle = isNeon ? '#241454' : '#103752';
    for (let a = 0; a < 5; a++) {
      const ang = -2.5 + a * 0.62;
      c.beginPath(); c.ellipse(tx + Math.cos(ang) * 14, ty + Math.sin(ang) * 6, 15, 4, ang, 0, Math.PI * 2); c.fill();
    }
  }

  // Água refletindo luz
  const sea = c.createLinearGradient(0, baseY, 0, h);
  sea.addColorStop(0, isNeon ? '#180f44' : '#0d5b8c');
  sea.addColorStop(1, isNeon ? '#08091a' : '#072a45');
  c.fillStyle = sea;
  c.fillRect(0, baseY, w, h - baseY);

  // Título da arte
  const titles = isNeon
    ? ['NEON DISTRITO', 'PONTE VIOLETA', 'ORLA CYBER 2088', 'SETOR NEON RUSH']
    : ['SOLARA BAY', 'PONTE DO SOL', 'ORLA DOURADA', 'BRICKELL RUSH'];
  c.font = '800 30px sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = 'rgba(255,255,255,0.95)';
  c.shadowColor = isNeon ? '#00e5ff' : '#092038';
  c.shadowBlur = 12;
  c.fillText(titles[idx % 4], w / 2, 34);
  c.shadowBlur = 0;

  // Reflexo diagonal de vidro + borda
  const sheen = c.createLinearGradient(0, 0, w, h);
  sheen.addColorStop(0, 'rgba(255,255,255,0.26)');
  sheen.addColorStop(0.4, 'rgba(255,255,255,0.03)');
  sheen.addColorStop(0.55, 'rgba(255,255,255,0.2)');
  sheen.addColorStop(1, 'rgba(255,255,255,0.14)');
  c.fillStyle = sheen;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = isNeon ? 'rgba(41,240,255,0.9)' : 'rgba(255,255,255,0.9)';
  c.lineWidth = 6;
  c.strokeRect(3, 3, w - 6, h - 6);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  _artCache.set(k, tex);
  return tex;
}

function makeCheckeredTex() {
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 80;
  const c = cv.getContext('2d');
  const s = 16;
  for (let y = 0; y < 80; y += s) {
    for (let x = 0; x < 128; x += s) {
      c.fillStyle = ((x / s + y / s) % 2 === 0) ? '#ffffff' : '#111827';
      c.fillRect(x, y, s, s);
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBannerTex(title, sub, isNeon) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 128;
  const c = cv.getContext('2d');
  const bg = c.createLinearGradient(0, 0, 512, 0);
  bg.addColorStop(0, isNeon ? '#1a093b' : '#10243d');
  bg.addColorStop(0.5, isNeon ? '#3b0d6b' : '#1f4068');
  bg.addColorStop(1, isNeon ? '#1a093b' : '#10243d');
  c.fillStyle = bg;
  c.fillRect(0, 0, 512, 128);
  c.strokeStyle = isNeon ? '#29f0ff' : '#ffd166';
  c.lineWidth = 6;
  c.strokeRect(4, 4, 504, 120);
  c.fillStyle = isNeon ? '#29f0ff' : '#ffd166';
  c.font = '900 40px sans-serif';
  c.textAlign = 'center';
  c.fillText(title, 256, 62);
  c.fillStyle = '#ffffff';
  c.font = '700 22px sans-serif';
  c.fillText(sub, 256, 100);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---- WebAudio procedural (vidro quebrando, largada + aplauso da torcida, rádio dos corredores)
function playGlassShatter(A, spd = 25) {
  if (!A || !A.ok || A.muted || !A.ctx) return;
  try {
    const ctx = A.ctx, t = ctx.currentTime, g = Math.min(0.45, 0.16 + spd * 0.008);
    if (A.noise) {
      A.noise(t, 0.10, g, 'highpass', 2600, A.bus);
      A.noise(t, 0.14, g * 0.55, 'lowpass', 520, A.bus);
    }
    for (let i = 0; i < 6; i++) {
      const o = ctx.createOscillator(), gn = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(1900 + i * 380 + Math.random() * 450, t + i * 0.025);
      o.frequency.exponentialRampToValueAtTime(650 + Math.random() * 350, t + i * 0.025 + 0.14);
      gn.gain.setValueAtTime(g * 0.25, t + i * 0.025);
      gn.gain.exponentialRampToValueAtTime(0.001, t + i * 0.025 + 0.15);
      o.connect(gn); gn.connect(A.bus || ctx.destination);
      o.start(t + i * 0.025); o.stop(t + i * 0.025 + 0.16);
    }
  } catch (e) {}
}

function playCountdownBeep(A, go = false) {
  if (!A || !A.ok || A.muted || !A.ctx) return;
  try {
    const ctx = A.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(), gn = ctx.createGain();
    o.type = go ? 'sawtooth' : 'sine';
    o.frequency.setValueAtTime(go ? 880 : 480, t);
    if (go) o.frequency.exponentialRampToValueAtTime(1180, t + 0.22);
    gn.gain.setValueAtTime(go ? 0.22 : 0.16, t);
    gn.gain.exponentialRampToValueAtTime(0.001, t + (go ? 0.38 : 0.18));
    o.connect(gn); gn.connect(A.bus || ctx.destination);
    o.start(t); o.stop(t + (go ? 0.4 : 0.2));
    // Aplauso / vibração da torcida no JÁ!
    if (go && A.noise) {
      A.noise(t, 0.9, 0.18, 'bandpass', 1200, A.bus);
      A.noise(t + 0.15, 0.8, 0.14, 'bandpass', 2100, A.bus);
    }
  } catch (e) {}
}

function playRadioBeep(A) {
  if (!A || !A.ok || A.muted || !A.ctx) return;
  try {
    const ctx = A.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(), gn = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(1320, t);
    o.frequency.setValueAtTime(1760, t + 0.05);
    gn.gain.setValueAtTime(0.07, t);
    gn.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    o.connect(gn); gn.connect(A.bus || ctx.destination);
    o.start(t); o.stop(t + 0.12);
  } catch (e) {}
}

// ---- Kit 3D de Caminhonete Tunada (santantônio + LED, aerofólio, escapamento duplo, neon inferior)
function dressTunedPickup(veh, accentHex = 0xffd60a, glowHex = 0x00f5ff) {
  const host = veh && (veh.body || veh.root); if (!host || veh._tunedPickup525) return;
  veh._tunedPickup525 = true;
  const g = new THREE.Group();
  g.name = 'tunedPickupKit525';

  const metalMat = new THREE.MeshStandardMaterial({ color: 0x1c1f26, metalness: 0.78, roughness: 0.28 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, metalness: 0.55, roughness: 0.25 });
  const ledMat = new THREE.MeshBasicMaterial({ color: glowHex });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, metalness: 0.9, roughness: 0.15 });

  // Santantônio esportivo na caçamba
  for (const sx of [-0.82, 0.82]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.78, 8), metalMat);
    post.position.set(sx, 1.48, -0.45);
    const diag = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.05, 8), metalMat);
    diag.position.set(sx, 1.32, -0.92);
    diag.rotation.x = 0.78;
    g.add(post, diag);
  }
  const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.72, 8), metalMat);
  topBar.rotation.z = Math.PI / 2;
  topBar.position.set(0, 1.84, -0.45);
  const ledBar = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.09, 0.10), ledMat);
  ledBar.position.set(0, 1.92, -0.39);
  g.add(topBar, ledBar);

  // Aerofólio esportivo traseiro na tampa da caçamba
  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.08, 0.32), accentMat);
  wing.position.set(0, 1.48, -2.48);
  wing.rotation.x = 0.16;
  for (const sx of [-0.68, 0.68]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.20), metalMat);
    strut.position.set(sx, 1.34, -2.44);
    g.add(strut);
  }
  g.add(wing);

  // Escapamento duplo cromado + ponteira brilhante
  for (const sx of [-0.58, 0.58]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.42, 8), chromeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(sx, 0.38, -2.62);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 8), ledMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(sx, 0.38, -2.82);
    g.add(pipe, tip);
  }

  // Faixas esportivas no capô + neon inferior
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.03, 1.55), accentMat);
  stripe.position.set(0, 1.18, 1.55);
  const underL = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.05, 3.3), ledMat);
  underL.position.set(-0.96, 0.22, 0);
  const underR = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.05, 3.3), ledMat);
  underR.position.set(0.96, 0.22, 0);
  g.add(stripe, underL, underR);

  host.add(g);
}

// ---- Solara 3D para a largada (visual respeitoso, consistente com t520)
function buildSolaraStarter() {
  const g = new THREE.Group();
  g.name = 'solaraStarter525';
  const skin = new THREE.MeshStandardMaterial({ color: 0xe6b48a, roughness: 0.55 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x241610, roughness: 0.65 });
  const jacket = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffb703, emissive: 0x5c3c00, roughness: 0.3, metalness: 0.6 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
  const shoe = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });

  for (const sx of [-0.13, 0.13]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.78, 8), pants);
    leg.position.set(sx, 0.48, 0);
    const snk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.26), shoe);
    snk.position.set(sx, 0.055, 0.04);
    g.add(leg, snk);
  }
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.56, 10), jacket);
  torso.position.set(0, 1.15, 0);
  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.10, 0.24), goldMat);
  sash.position.set(0, 1.18, 0);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.06, 10), goldMat);
  belt.position.set(0, 0.88, 0);
  g.add(torso, sash, belt);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.10, 8), skin);
  neck.position.set(0, 1.48, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), skin);
  head.position.set(0, 1.62, 0);
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.156, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), hair);
  hairTop.position.set(0, 1.64, -0.01);
  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.12), hair);
  hairBack.position.set(0, 1.48, -0.11);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 6, 16), goldMat);
  band.rotation.x = Math.PI / 2 - 0.15;
  band.position.set(0, 1.69, 0.01);
  g.add(neck, head, hairTop, hairBack, band);

  const armL = new THREE.Group();
  armL.position.set(-0.24, 1.38, 0);
  const aLMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.52, 8), jacket);
  aLMesh.position.set(0, -0.24, 0);
  const hL = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), skin);
  hL.position.set(0, -0.52, 0);
  armL.add(aLMesh, hL);
  g.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.24, 1.38, 0);
  const aRMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.52, 8), jacket);
  aRMesh.position.set(0, -0.24, 0);
  const hR = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), skin);
  hR.position.set(0, -0.52, 0);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.3, 6), goldMat);
  pole.position.set(0, -0.98, 0.08);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.56), new THREE.MeshBasicMaterial({ map: makeCheckeredTex(), side: THREE.DoubleSide }));
  flag.position.set(0.45, -1.36, 0.08);
  armR.add(aRMesh, hR, pole, flag);
  g.add(armR);

  g.scale.setScalar(1.25);
  return { group: g, armL, armR };
}

// ---- Torcida animada de NPCs (18 espectadores com braços levantando + bastões/bandeirinhas luminosas)
function buildCrowdSpectator(idx, isNeon) {
  const g = new THREE.Group();
  const shirtColors = isNeon
    ? [0x29f0ff, 0xff4fb8, 0xffd166, 0x8338ec, 0x06d6a0, 0xff6b35]
    : [0xff595e, 0xffca3a, 0x1982c4, 0x8ac926, 0xff924c, 0xf72585];
  const skinColors = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac];
  const skin = new THREE.MeshStandardMaterial({ color: skinColors[idx % skinColors.length], roughness: 0.65 });
  const shirt = new THREE.MeshStandardMaterial({ color: shirtColors[idx % shirtColors.length], roughness: 0.55 });
  const pants = new THREE.MeshStandardMaterial({ color: idx % 2 ? 0x1f2937 : 0x334155, roughness: 0.7 });
  const glowCol = isNeon ? (idx % 2 ? 0x29f0ff : 0xff4fb8) : (idx % 2 ? 0xffd166 : 0x00e5ff);
  const stickMat = new THREE.MeshBasicMaterial({ color: glowCol });

  for (const sx of [-0.11, 0.11]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.72, 6), pants);
    leg.position.set(sx, 0.36, 0);
    g.add(leg);
  }
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.52, 0.22), shirt);
  torso.position.set(0, 0.98, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 8, 8), skin);
  head.position.set(0, 1.42, 0);
  g.add(torso, head);

  const armL = new THREE.Group();
  armL.position.set(-0.23, 1.20, 0);
  const mL = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.48, 6), shirt);
  mL.position.set(0, 0.22, 0);
  armL.add(mL);

  const armR = new THREE.Group();
  armR.position.set(0.23, 1.20, 0);
  const mR = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.48, 6), shirt);
  mR.position.set(0, 0.22, 0);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 6), stickMat);
  stick.position.set(0, 0.54, 0);
  armR.add(mR, stick);

  g.add(armL, armR);
  return { group: g, armL, armR, phase: idx * 0.73 };
}

// ---- Classe principal Rachas525
export class Rachas525 {
  constructor(G) {
    this.G = G;
    this.isNeon = /neon/i.test(document.title || '') || String(G.SAVE_KEY || '').startsWith('nd');
    this.keyPrefix = this.isNeon ? 'nd' : 'mbd';
    this.storeKey = this.keyPrefix + '-rachas525-v1';
    this.races = RACHAS_LIST;

    this.root = new THREE.Group();
    this.root.name = 'rachas525';
    G.scene.add(this.root);

    this.raceGroup = new THREE.Group();
    this.raceGroup.name = 'rachas525Active';
    this.root.add(this.raceGroup);

    this.progress = this._loadProgress();
    this.menuOpen = false;
    this.filterMode = 'all'; // 'all' | 'pending' | 'done'
    this.selectedVehicleMode = 'current'; // 'current' | 'pickup'
    this.race = null; // estado do racha ativo
    this.ramps = []; // rampas permanentes + rampas do racha ativo
    this._freeRampsBuilt = false;
    this._shards = [];
    this._shardMesh = null;
    this._shardDummy = new THREE.Object3D();
    this._lastSpeechAt = 0;
    this._speechHideAt = 0;
    this._toastHideAt = 0;
    this._speechCount = 0;
    this._lastSpeechText = '';
    this._glassBreaks = 0;
    this._jumpCount = 0;
    this._maxJumpHeight = 0;
    this._nearPortal = null;
    this._playerPickup = null;

    this._buildPortals();
    this._buildFreeRamps();
    this._buildShardPool();
    this._registerGroundHook();
    this._buildUI();
    this._hookPhone();
    this._hookMap();
    this._hookKeys();
  }

  // ---- Persistência com checksum FNV-1a anti-adulteração (medalhas nunca regridem)
  _sign(results) {
    const keys = Object.keys(results).sort();
    const core = keys.map(k => {
      const r = results[k] || {};
      return k + ':' + (r.medal || 'none') + ':' + (r.bestSec || 0) + ':' + (r.runs || 0);
    }).join('|');
    return fnv1a('rachas525::' + this.keyPrefix + '::' + core);
  }

  _loadProgress() {
    try {
      const raw = localStorage.getItem(this.storeKey);
      if (!raw) return { results: {}, totalWins: 0, totalGlass: 0, tamperRejected: false };
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !parsed.results || typeof parsed.sig !== 'string') {
        return { results: {}, totalWins: 0, totalGlass: 0, tamperRejected: true };
      }
      const expected = this._sign(parsed.results);
      if (parsed.sig !== expected) {
        return { results: {}, totalWins: 0, totalGlass: 0, tamperRejected: true };
      }
      return {
        results: parsed.results,
        totalWins: Number(parsed.totalWins) || 0,
        totalGlass: Number(parsed.totalGlass) || 0,
        tamperRejected: false,
      };
    } catch (e) {
      return { results: {}, totalWins: 0, totalGlass: 0, tamperRejected: true };
    }
  }

  _saveProgress() {
    try {
      const payload = {
        v: 1,
        results: this.progress.results,
        totalWins: this.progress.totalWins,
        totalGlass: this.progress.totalGlass,
        sig: this._sign(this.progress.results),
      };
      localStorage.setItem(this.storeKey, JSON.stringify(payload));
    } catch (e) {}
  }

  recordResult(raceId, place, sec) {
    const prev = this.progress.results[raceId] || { medal: 'none', bestSec: 0, runs: 0 };
    const newMedal = place === 1 ? 'gold' : place === 2 ? 'silver' : place === 3 ? 'bronze' : 'none';
    const bestMedal = MEDAL_RANK[newMedal] > MEDAL_RANK[prev.medal || 'none'] ? newMedal : (prev.medal || 'none');
    const secInt = Math.max(1, Math.round(sec || 180));
    const bestSec = prev.bestSec ? Math.min(prev.bestSec, secInt) : secInt;
    this.progress.results[raceId] = { medal: bestMedal, bestSec, runs: (prev.runs || 0) + 1 };
    if (place === 1) this.progress.totalWins = (this.progress.totalWins || 0) + 1;
    this._saveProgress();
    return this.progress.results[raceId];
  }

  getSummary() {
    let completed = 0, gold = 0, silver = 0, bronze = 0;
    for (const r of this.races) {
      const st = this.progress.results[r.id];
      if (st && st.medal && st.medal !== 'none') {
        completed++;
        if (st.medal === 'gold') gold++;
        else if (st.medal === 'silver') silver++;
        else if (st.medal === 'bronze') bronze++;
      }
    }
    return { total: this.races.length, completed, gold, silver, bronze };
  }

  // ---- Portais 3D de Racha de Rua nos dois lados da cidade
  _buildPortals() {
    this.portals = [];
    const colA = this.isNeon ? 0x29f0ff : 0xff6b35;
    const colB = this.isNeon ? 0xff4fb8 : 0xffd166;
    const signTex = makeBannerTex('🔥 40 RACHAS', 'TORCIDA · PICAPES · VIDROS', this.isNeon);

    for (const sp of PORTAL_SPOTS) {
      const g = new THREE.Group();
      const gy = baseGroundY(sp.x, sp.z);
      g.position.set(sp.x, gy, sp.z);
      g.rotation.y = sp.h;

      const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });
      const glowMat = new THREE.MeshBasicMaterial({ color: colA });
      const ringMat = new THREE.MeshBasicMaterial({ color: colB, side: THREE.DoubleSide });

      for (const sx of [-2.4, 2.4]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.4, 0.32), pillarMat);
        p.position.set(sx, 2.2, 0);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.0, 0.36), glowMat);
        strip.position.set(sx, 2.2, 0);
        g.add(p, strip);
      }
      const top = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.2), new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }));
      top.position.set(0, 4.45, 0);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.08, 8, 28), ringMat);
      ring.position.set(0, 2.0, 0);
      g.add(top, ring);

      this.root.add(g);
      this.portals.push({ ...sp, group: g, ring, y: gy });
    }
  }

  // ---- Construção de Rampa de Salto de Carro + Placa de Vidro Quebrável com Arte da Cidade
  _createRampObj(spec, isRaceRamp = false) {
    const g = new THREE.Group();
    const gy = baseGroundY(spec.x, spec.z);
    const yaw = Math.atan2(spec.dirX, spec.dirZ);
    g.position.set(spec.x, gy, spec.z);
    g.rotation.y = yaw;

    // Rampa simétrica suave (sobe do chão 0 até RAMP_H em RAMP_L, platô RAMP_TOP, desce)
    const deckMat = new THREE.MeshStandardMaterial({
      color: this.isNeon ? 0x1e2448 : 0x334155,
      roughness: 0.55, metalness: 0.35,
    });
    const stripeMat = new THREE.MeshBasicMaterial({ color: this.isNeon ? 0x29f0ff : 0xffd166 });
    const frameMat = new THREE.MeshStandardMaterial({
      color: this.isNeon ? 0x29f0ff : 0xe2e8f0,
      emissive: this.isNeon ? 0x0e6b82 : 0x1e293b,
      metalness: 0.65, roughness: 0.25,
    });

    const slopeLen = Math.hypot(RAMP_L, RAMP_H);
    const slopeAng = Math.atan2(RAMP_H, RAMP_L);

    // Rampa de subida (z < 0 -> 0) e descida (z > 0 -> 0)
    for (const dir of [-1, 1]) {
      const slope = new THREE.Mesh(new THREE.BoxGeometry(RAMP_W, 0.22, slopeLen), deckMat);
      slope.position.set(0, RAMP_H * 0.5 - 0.11, dir * (RAMP_TOP * 0.5 + RAMP_L * 0.5));
      slope.rotation.x = dir * slopeAng;
      g.add(slope);

      // Faixas guia luminosas laterais
      for (const sx of [-RAMP_W * 0.45, RAMP_W * 0.45]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, slopeLen), stripeMat);
        rail.position.set(sx, RAMP_H * 0.5, dir * (RAMP_TOP * 0.5 + RAMP_L * 0.5));
        rail.rotation.x = dir * slopeAng;
        g.add(rail);
      }
    }
    const topDeck = new THREE.Mesh(new THREE.BoxGeometry(RAMP_W, 0.22, RAMP_TOP + 0.2), deckMat);
    topDeck.position.set(0, RAMP_H - 0.11, 0);
    g.add(topDeck);

    // Moldura metálica + Placa de vidro quebrável com arte da cidade montada no topo/saída
    const glassZ = RAMP_TOP * 0.5 + 1.8;
    const glassY = RAMP_H + 2.35;
    const glassW = RAMP_W - 0.3;
    const glassH = 3.1;

    for (const sx of [-glassW * 0.5 - 0.14, glassW * 0.5 + 0.14]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, glassH + 2.2, 0.24), frameMat);
      post.position.set(sx, (glassH + 2.2) * 0.5, glassZ);
      g.add(post);
    }
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(glassW + 0.52, 0.22, 0.26), frameMat);
    topBeam.position.set(0, glassH + 2.2, glassZ);
    g.add(topBeam);

    const glassMat = new THREE.MeshStandardMaterial({
      map: getCityGlassTex(spec.art || 0, this.isNeon),
      transparent: true,
      opacity: 0.92,
      roughness: 0.12,
      metalness: 0.18,
      side: THREE.DoubleSide,
    });
    const glassMesh = new THREE.Mesh(new THREE.PlaneGeometry(glassW, glassH), glassMat);
    glassMesh.position.set(0, glassY, glassZ);
    g.add(glassMesh);

    const parent = isRaceRamp ? this.raceGroup : this.root;
    parent.add(g);

    return {
      id: spec.id,
      x: spec.x,
      z: spec.z,
      y: gy,
      dirX: spec.dirX,
      dirZ: spec.dirZ,
      yaw,
      isRaceRamp,
      group: g,
      glassMesh,
      glassWorldX: spec.x + spec.dirX * glassZ,
      glassWorldZ: spec.z + spec.dirZ * glassZ,
      glassWorldY: gy + glassY,
      intact: true,
      regenAt: 0,
      lastLaunchAt: 0,
    };
  }

  _buildFreeRamps() {
    if (this._freeRampsBuilt) return;
    this._freeRampsBuilt = true;
    for (const sp of FREE_RAMPS) {
      this.ramps.push(this._createRampObj(sp, false));
    }
  }

  // ---- Pool de cacos 3D (InstancedMesh reaproveitado, baixa memória)
  _buildShardPool() {
    const MAX = 144;
    const geo = new THREE.TetrahedronGeometry(0.32, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: this.isNeon ? 0x8ef7ff : 0xd8f3ff,
      emissive: this.isNeon ? 0x1889a8 : 0x2b6e94,
      emissiveIntensity: 0.45,
      roughness: 0.15,
      metalness: 0.3,
      transparent: true,
      opacity: 0.9,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, MAX);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0;
    mesh.frustumCulled = false;
    this.root.add(mesh);
    this._shardMesh = mesh;
  }

  _spawnShards(x, y, z, dirX, dirZ, speed) {
    const count = 36;
    const baseSpd = clamp(speed * 0.55, 10, 26);
    for (let i = 0; i < count; i++) {
      if (this._shards.length >= 144) this._shards.shift();
      this._shards.push({
        x: x + (Math.random() - 0.5) * 4.8,
        y: y + (Math.random() - 0.5) * 2.4,
        z: z + (Math.random() - 0.5) * 1.2,
        vx: dirX * baseSpd * (0.5 + Math.random() * 0.8) + (Math.random() - 0.5) * 10,
        vy: 3.5 + Math.random() * 7.5,
        vz: dirZ * baseSpd * (0.5 + Math.random() * 0.8) + (Math.random() - 0.5) * 10,
        rx: Math.random() * 6,
        ry: Math.random() * 6,
        vrx: (Math.random() - 0.5) * 14,
        vry: (Math.random() - 0.5) * 14,
        s: 0.65 + Math.random() * 1.15,
        life: 2.6 + Math.random() * 0.9,
      });
    }
  }

  // ---- Registro da superfície das rampas em HOOKS.grounds (entrada suave sem travar!)
  _registerGroundHook() {
    HOOKS.grounds.push((x, z) => {
      for (const r of this.ramps) {
        const dx = x - r.x, dz = z - r.z;
        if (Math.abs(dx) > RAMP_HALF + 4 || Math.abs(dz) > RAMP_HALF + 4) continue;
        // Projeção no eixo da rampa (localZ = ao longo, localX = lateral)
        const localZ = dx * r.dirX + dz * r.dirZ;
        const localX = dx * r.dirZ - dz * r.dirX;
        if (Math.abs(localX) <= RAMP_W * 0.5 && Math.abs(localZ) <= RAMP_HALF) {
          const az = Math.abs(localZ);
          const h = az <= RAMP_TOP * 0.5 ? RAMP_H : Math.max(0, RAMP_H * (1 - (az - RAMP_TOP * 0.5) / RAMP_L));
          return baseGroundY(x, z) + h;
        }
      }
      return null;
    });
  }

  // ---- Verificação de rampa + lançamento aéreo + quebra de placa de vidro
  _updateRampsAndShards(dt, t) {
    const G = this.G;
    const car = G.player && G.player.vehicle;
    const mt = G.monster530 && G.monster530.activeTruck;
    const actor = mt || car;
    const isMT = !!mt;
    const now = t || performance.now() / 1000;

    for (const r of this.ramps) {
      // Regeneração automática da placa de vidro
      if (!r.intact && now >= r.regenAt) {
        r.intact = true;
        r.glassMesh.visible = true;
      }

      if (!actor) continue;
      const dx = actor.x - r.x, dz = actor.z - r.z;
      const localZ = dx * r.dirX + dz * r.dirZ;
      const localX = dx * r.dirZ - dz * r.dirX;
      const spd = Math.hypot(actor.vx || 0, actor.vz || 0);

      // Lançamento aéreo limpo ao atingir o topo da rampa (carros normais E Big Truck!)
      const wLim = isMT ? RAMP_W * 0.68 : RAMP_W * 0.60;
      const zLim = RAMP_TOP * 0.5 + (isMT ? 3.2 : 2.8);
      if (Math.abs(localX) <= wLim && Math.abs(localZ) <= zLim && spd >= 7 && (now - r.lastLaunchAt) > 1.0) {
        const base = baseGroundY(actor.x, actor.z);
        if (isMT) {
          if (!mt.airborne || (mt.vy || 0) < 4) {
            mt.y = Math.max(mt.y, base + RAMP_H);
            mt.vy = clamp(spd * 0.42, 8.8, 15.8);
            mt.airborne = true;
            mt.airStartY = mt.y;
            mt.bodyPitch = -0.22;
            r.lastLaunchAt = now;
            this._jumpCount++;
          }
        } else if (car.airVy == null) {
          car.airY = Math.max(car.y, base + RAMP_H);
          car.airVy = clamp(spd * 0.40, 8.2, 13.8);
          car.y = car.airY;
          car.roll = 0;
          car.pitch = -0.18;
          r.lastLaunchAt = now;
          this._jumpCount++;
          if (this.race && this.race.state === 'racing') {
            this._sayRacer('jump');
          }
        }
      }

      // Colisão aérea/alta com a placa de vidro da cidade -> ESTILHAÇA!
      if (r.intact) {
        const gx = actor.x - r.glassWorldX, gz = actor.z - r.glassWorldZ;
        const gDistXZ = Math.hypot(gx, gz);
        if (gDistXZ < (isMT ? 4.6 : 3.9) && actor.y >= r.y + 0.7) {
          r.intact = false;
          r.glassMesh.visible = false;
          r.regenAt = now + 9.0;
          this._glassBreaks++;
          this.progress.totalGlass = (this.progress.totalGlass || 0) + 1;
          this._saveProgress();

          this._spawnShards(r.glassWorldX, r.glassWorldY, r.glassWorldZ, r.dirX, r.dirZ, Math.max(spd, 18));
          playGlassShatter(G.A || G.audio, spd);

          // Recompensa real: +$80 + +120 pts + nitro extra!
          if (G.addMoney) G.addMoney(80);
          if (actor.nitro != null) actor.nitro = Math.min(1, actor.nitro + 0.45);
          if (this.race) this.race.bonusPts = (this.race.bonusPts || 0) + 120;
          this._showToast('💥 VIDRO ESTILHAÇADO! +$80 · +120 pts · +NITRO');
          if (this.race && this.race.state === 'racing') {
            this._sayRacer('jump', true);
          }
        }
      }
    }

    // Registra altura máxima aérea real do carro ou Big Truck (para telemetria e teste)
    if (actor && (isMT ? actor.airborne : actor.airVy != null)) {
      const hAbove = actor.y - baseGroundY(actor.x, actor.z);
      if (hAbove > this._maxJumpHeight) this._maxJumpHeight = hAbove;
    }

    // Atualiza física dos cacos 3D
    if (this._shardMesh) {
      const d = this._shardDummy;
      let alive = 0;
      for (let i = this._shards.length - 1; i >= 0; i--) {
        const s = this._shards[i];
        s.life -= dt;
        if (s.life <= 0) { this._shards.splice(i, 1); continue; }
        s.vy -= 18 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;
        const gy = baseGroundY(s.x, s.z) + 0.08;
        if (s.y < gy) { s.y = gy; s.vy = -s.vy * 0.35; s.vx *= 0.72; s.vz *= 0.72; }
        s.rx += s.vrx * dt;
        s.ry += s.vry * dt;
        const sc = s.s * Math.min(1, s.life * 1.2);
        d.position.set(s.x, s.y, s.z);
        d.rotation.set(s.rx, s.ry, 0);
        d.scale.setScalar(sc);
        d.updateMatrix();
        this._shardMesh.setMatrixAt(alive++, d.matrix);
      }
      this._shardMesh.count = alive;
      if (alive > 0) this._shardMesh.instanceMatrix.needsUpdate = true;
    }
  }

  // ---- Geração de Checkpoints ANTES das curvas + Rampas dentro do racha
  _buildRaceCheckpoints(def) {
    const pts = def.pts;
    const n = pts.length;
    const cps = [];
    for (let i = 0; i < n; i++) {
      const p0 = pts[i];
      const p1 = pts[(i + 1) % n];
      const dx = p1[0] - p0[0], dz = p1[1] - p0[1];
      const len = Math.hypot(dx, dz);
      const ux = dx / (len || 1), uz = dz / (len || 1);
      // Checkpoint posicionado ~14 m ANTES da curva (para o piloto ver a virada claramente!)
      const pull = Math.min(14, len * 0.18);
      cps.push({
        x: p1[0] - ux * pull,
        z: p1[1] - uz * pull,
        turnX: p1[0],
        turnZ: p1[1],
        dirX: ux,
        dirZ: uz,
        segLen: len,
      });
    }
    return cps;
  }

  // ---- Spawna ou reutiliza uma Caminhonete Tunada para o jogador
  _ensurePlayerVehicle(usePickup) {
    const G = this.G;
    if (usePickup) {
      if (!this._playerPickup) {
        const tune = {
          paint: this.isNeon ? 0x00e5ff : 0xff4500,
          glow: this.isNeon ? 0xff4fb8 : 0xffd166,
          spoiler: 2, kit: true, rim: 0xffd60a,
          text: 'SOLARA RUSH', style: 1, accent: 0xffffff, num: 1, livery: 1,
        };
        const v = new Vehicle('pickup', G.scene, G.Q, tune.paint, tune);
        // Melhora performance da Caminhonete Tunada para acompanhar os esportivos no racha!
        v.sp = { ...SPECS.pickup, name: 'Caminhonete Tunada Pro', max: 64, acc: 18, brake: 31, grip: 8.4, steer: 0.58 };
        dressTunedPickup(v, this.isNeon ? 0xff4fb8 : 0xffd166, this.isNeon ? 0x29f0ff : 0x00f5ff);
        G.vehicles.push(v);
        this._playerPickup = v;
      }
      if (G.player.vehicle !== this._playerPickup) G.enterCar(this._playerPickup);
      return this._playerPickup;
    }

    // Usa o carro atual se for terrestre; senão coloca em um esportivo tunado
    const cur = G.player.vehicle;
    if (cur && cur.type !== 'jetski' && cur.type !== 'boat') return cur;
    let car = G.vehicles.find(v => v && (v.type === 'rc_gt' || v.type === 'sport' || v.type === 'rc_muscle') && !v._rachaRival);
    if (!car) {
      const tune = { paint: 0xff2d55, glow: 0x00f5ff, spoiler: 2, kit: true, rim: 0x111111, text: 'RACHA 01', style: 1, accent: 0xffd166, num: 1, livery: 1 };
      car = new Vehicle('rc_gt', G.scene, G.Q, tune.paint, tune);
      G.vehicles.push(car);
    }
    G.enterCar(car);
    return car;
  }

  // ---- Inicia um dos 40 Rachas de Rua!
  startRace(indexOrId, opts = {}) {
    const def = typeof indexOrId === 'number'
      ? this.races[clamp(indexOrId, 0, this.races.length - 1)]
      : this.races.find(r => r.id === indexOrId) || this.races[0];

    this.stopRace(false);
    this.closeMenu();

    const G = this.G;
    const usePickup = opts.usePickup != null ? !!opts.usePickup : (this.selectedVehicleMode === 'pickup');
    const playerCar = this._ensurePlayerVehicle(usePickup);

    const p0 = def.pts[0], p1 = def.pts[1];
    const dx = p1[0] - p0[0], dz = p1[1] - p0[1];
    const len = Math.hypot(dx, dz) || 1;
    const ux = dx / len, uz = dz / len;
    const rx = uz, rz = -ux; // direita da pista
    const startH = Math.atan2(ux, uz);

    // Posiciona o grid de 6 veículos (2 colunas × 3 filas) na reta inicial
    const startBaseX = p0[0] + ux * 36;
    const startBaseZ = p0[1] + uz * 36;
    const gridOffsets = [
      { fwd: -13, lat: -2.2 }, // Jogador (fila 3 esquerda — ótima visão da torcida, rivais e Solara!)
      { fwd: -13, lat:  2.2 }, // Rival 1
      { fwd:  -6, lat: -2.2 }, // Rival 2
      { fwd:  -6, lat:  2.2 }, // Rival 3
      { fwd:   1, lat: -2.2 }, // Rival 4
      { fwd:   1, lat:  2.2 }, // Rival 5
    ];

    const pg = gridOffsets[0];
    const px = startBaseX + ux * pg.fwd + rx * pg.lat;
    const pz = startBaseZ + uz * pg.fwd + rz * pg.lat;
    const py = surfaceY(px, pz);
    playerCar.x = px; playerCar.z = pz; playerCar.y = py;
    playerCar.h = startH; playerCar.vx = 0; playerCar.vz = 0; playerCar.vf = 0;
    playerCar.airVy = null; playerCar.pitch = 0; playerCar.roll = 0;
    playerCar.nitro = 1;
    playerCar.sync(0.016);
    G.player.x = px; G.player.z = pz; G.player.y = py; G.player.h = startH;
    G.camYaw = startH;

    // 5 Rivais IA tunados (incluindo pelo menos 2 caminhonetes tunadas em todo racha!)
    const rivals = [];
    for (let i = 0; i < 5; i++) {
      const prof = RACER_PROFILES[(def.index + i) % RACER_PROFILES.length];
      const go = gridOffsets[i + 1];
      const x = startBaseX + ux * go.fwd + rx * go.lat;
      const z = startBaseZ + uz * go.fwd + rz * go.lat;
      const y = surfaceY(x, z);
      const tune = {
        paint: prof.paint, glow: prof.glow, spoiler: 2, kit: true,
        rim: prof.rim, text: prof.label, style: i % 3, accent: prof.accent, num: 10 + i, livery: i % 3,
      };
      const veh = new Vehicle(prof.type, this.raceGroup, G.Q, prof.paint, tune);
      veh._rachaRival = true;
      veh.npc = true;
      if (prof.isPickup) dressTunedPickup(veh, prof.accent, prof.glow);
      veh.x = x; veh.z = z; veh.y = y; veh.h = startH;
      veh.vx = 0; veh.vz = 0; veh.vf = 0;
      veh.sync(0.016);

      rivals.push({
        name: prof.name,
        isPickup: prof.isPickup,
        veh,
        wpIdx: 0,
        lap: 1,
        lane: (i % 2 === 0 ? -1 : 1) * (1.6 + (i % 3) * 0.45),
        baseSpeed: 35 + (i % 3) * 2.2,
        progress: 0,
        finished: false,
      });
    }

    // ---- Cenário de Largada: Arco de Racha + Barreiras + Refletores + Torcida (18 NPCs) + Solara 3D
    const startArch = new THREE.Group();
    startArch.name = 'rachaStartLine525';
    const archY = baseGroundY(startBaseX + ux * 8, startBaseZ + uz * 8);
    startArch.position.set(startBaseX + ux * 8, archY, startBaseZ + uz * 8);
    startArch.rotation.y = startH;

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.7, roughness: 0.3 });
    const glowMat = new THREE.MeshBasicMaterial({ color: def.color });
    for (const sx of [-7.4, 7.4]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.45, 6.2, 0.45), pillarMat);
      p.position.set(sx, 3.1, 0);
      const gl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 5.8, 0.50), glowMat);
      gl.position.set(sx, 3.1, 0);
      // Refletor de racha no topo do pilar
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(2.1, 6.5, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: this.isNeon ? 0x29f0ff : 0xffe599, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })
      );
      cone.position.set(sx * 0.86, 3.2, -1.8);
      cone.rotation.x = 0.25;
      startArch.add(p, gl, cone);
    }
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(14.8, 1.8),
      new THREE.MeshBasicMaterial({ map: makeBannerTex('🔥 ' + def.name.toUpperCase().slice(0, 22), '6 TUNADOS · LARGADA SOLARA', this.isNeon), side: THREE.DoubleSide })
    );
    banner.position.set(0, 5.6, 0);
    banner.rotation.y = Math.PI;
    // Faixa quadriculada no asfalto
    const lineMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(12.5, 1.6),
      new THREE.MeshBasicMaterial({ map: makeCheckeredTex(), side: THREE.DoubleSide })
    );
    lineMesh.rotation.x = -Math.PI / 2;
    lineMesh.position.set(0, 0.08, 0);
    startArch.add(banner, lineMesh);
    this.raceGroup.add(startArch);

    // Barreiras leves nas calçadas (fora da faixa de corrida — zero bloqueio!)
    const barMat = new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.45 });
    for (const side of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const bx = startBaseX + ux * (-14 + k * 7) + rx * (side * 7.6);
        const bz = startBaseZ + uz * (-14 + k * 7) + rz * (side * 7.6);
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.85, 5.8), barMat);
        bar.position.set(bx, baseGroundY(bx, bz) + 0.45, bz);
        bar.rotation.y = startH;
        this.raceGroup.add(bar);
      }
    }

    // Torcida animada de 18 NPCs (9 de cada lado nas calçadas!)
    const crowd = [];
    for (let i = 0; i < 18; i++) {
      const side = i < 9 ? -1 : 1;
      const slot = i % 9;
      const fwd = -15 + slot * 3.1;
      const lat = side * (8.5 + (slot % 2) * 0.9);
      const cx = startBaseX + ux * fwd + rx * lat;
      const cz = startBaseZ + uz * fwd + rz * lat;
      const cy = baseGroundY(cx, cz);
      const npc = buildCrowdSpectator(i, this.isNeon);
      npc.group.position.set(cx, cy, cz);
      npc.group.rotation.y = Math.atan2(-rx * side, -rz * side);
      this.raceGroup.add(npc.group);
      crowd.push(npc);
    }

    // Solara 3D à frente do grid com bandeira quadriculada conduzindo 3-2-1-JÁ!
    const solara = buildSolaraStarter();
    const sx = startBaseX + ux * 7.2;
    const sz = startBaseZ + uz * 7.2;
    solara.group.position.set(sx, baseGroundY(sx, sz), sz);
    solara.group.rotation.y = startH + Math.PI; // virada de frente para o grid!
    this.raceGroup.add(solara.group);

    // Checkpoints posicionados ANTES das curvas + portão luminoso 3D + seta direcional 3D
    const cps = this._buildRaceCheckpoints(def);
    const cpGate = new THREE.Group();
    const gateMat = new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
    const gL = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 6.2, 10), gateMat); gL.position.set(-5.8, 3.1, 0);
    const gR = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 6.2, 10), gateMat); gR.position.set(5.8, 3.1, 0);
    const gTop = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.45, 0.45), gateMat); gTop.position.set(0, 6.1, 0);
    cpGate.add(gL, gR, gTop);
    this.raceGroup.add(cpGate);

    const arrow3D = new THREE.Group();
    const arrMat = new THREE.MeshBasicMaterial({ color: this.isNeon ? 0x29f0ff : 0xffd166 });
    const arrCone = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.35, 8), arrMat);
    arrCone.rotation.x = Math.PI / 2;
    arrCone.position.set(0, 0, 0.65);
    const arrStem = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.85), arrMat);
    arrow3D.add(arrCone, arrStem);
    this.raceGroup.add(arrow3D);

    // Adiciona 2 rampas de salto com placa de vidro em trechos retos deste racha!
    const raceRamps = [];
    for (let s = 0; s < Math.min(2, def.pts.length); s++) {
      const a = def.pts[s], b = def.pts[(s + 1) % def.pts.length];
      const sdx = b[0] - a[0], sdz = b[1] - a[1];
      const slen = Math.hypot(sdx, sdz);
      if (slen >= 150) {
        const sux = sdx / slen, suz = sdz / slen;
        const frac = s === 0 ? 0.58 : 0.5;
        const rxp = a[0] + sux * slen * frac;
        const rzp = a[1] + suz * slen * frac;
        // Evita sobrepor rampa permanente muito próxima
        const clash = this.ramps.some(er => Math.hypot(er.x - rxp, er.z - rzp) < 35);
        if (!clash) {
          const ro = this._createRampObj({
            id: def.id + '_ramp_' + s,
            x: rxp, z: rzp, dirX: sux, dirZ: suz, art: (def.index + s) % 4,
          }, true);
          this.ramps.push(ro);
          raceRamps.push(ro);
        }
      }
    }

    this.race = {
      def,
      state: 'countdown', // 'countdown' | 'racing' | 'finished'
      countdown: 3.1,
      countdownEndAt: performance.now() + 3100,
      lastStep: 4,
      elapsed: 0,
      lap: 1,
      cpIdx: 0,
      cps,
      cpGate,
      arrow3D,
      rivals,
      crowd,
      solara,
      startBaseX, startBaseZ, startH, ux, uz,
      playerCar,
      playerStartPos: { x: px, z: pz, y: py, h: startH },
      place: 6,
      lastPlace: 6,
      bonusPts: 0,
      raceRamps,
      finishedAt: 0,
    };

    this._positionCpGate(0);
    this._showRaceHud(true);
    this._updateCountdownUI('3');
    playCountdownBeep(G.A, false);
    this._sayRacer('start', true);
  }

  _positionCpGate(idx) {
    if (!this.race) return;
    const cp = this.race.cps[idx % this.race.cps.length];
    const gy = baseGroundY(cp.x, cp.z);
    this.race.cpGate.position.set(cp.x, gy, cp.z);
    this.race.cpGate.rotation.y = Math.atan2(cp.dirX, cp.dirZ);
  }

  stopRace(showToast = true) {
    if (!this.race) return;
    // Remove rampas temporárias do racha
    this.ramps = this.ramps.filter(r => !r.isRaceRamp);
    while (this.raceGroup.children.length) {
      this.raceGroup.remove(this.raceGroup.children[0]);
    }
    this.race = null;
    this._showRaceHud(false);
    const c508 = document.getElementById('corr508Card'); if (c508) c508.style.display = '';
    if (this.countdownEl) this.countdownEl.hidden = true;
    if (this.speechEl) this.speechEl.hidden = true;
    if (showToast) this._showToast('↩ Você saiu do racha — pista 100% livre!');
  }

  // ---- Falas imersivas dos corredores (HUD discreto + beep de rádio)
  _sayRacer(category, force = false) {
    const now = performance.now() / 1000;
    if (!force && now - this._lastSpeechAt < 4.5) return;
    const pool = RACER_LINES[category] || RACER_LINES.pass;
    const line = pool[Math.floor(Math.random() * pool.length)];
    const prof = RACER_PROFILES[Math.floor(Math.random() * RACER_PROFILES.length)];
    this._lastSpeechAt = now;
    this._speechHideAt = now + 4.0;
    this._speechCount++;
    this._lastSpeechText = prof.name + ': ' + line;

    if (this.speechEl) {
      this.speechNameEl.textContent = (prof.isPickup ? '🛻 ' : '🏎️ ') + prof.name;
      this.speechTxtEl.textContent = '“' + line + '”';
      this.speechEl.hidden = false;
    }
    playRadioBeep(this.G.A);
  }

  _showToast(msg) {
    if (!this.toastEl) return;
    this.toastEl.textContent = msg;
    this.toastEl.hidden = false;
    this._toastHideAt = performance.now() / 1000 + 3.4;
  }

  _updateCountdownUI(txt) {
    if (!this.countdownEl) return;
    this.countdownEl.textContent = txt;
    this.countdownEl.hidden = false;
  }

  // ---- Loop principal chamado por t483.js a cada frame
  update(dt, t) {
    const safeDt = Math.min(dt || 0.016, 0.05);
    const now = performance.now() / 1000;

    // Anima portais 3D e detecta proximidade
    let nearP = null;
    const px = this.G.player ? this.G.player.x : 0;
    const pz = this.G.player ? this.G.player.z : 0;
    for (const p of this.portals) {
      p.ring.rotation.z += safeDt * 1.4;
      const d = Math.hypot(px - p.x, pz - p.z);
      if (d < 10 && !this.race && !this.menuOpen) nearP = p;
    }
    this._nearPortal = nearP;
    if (this.portalPromptEl) {
      if (nearP) {
        this.portalPromptEl.hidden = false;
        this.portalPromptTxt.textContent = '🔥 ' + nearP.label + ' — Abrir 40 Rachas';
      } else {
        this.portalPromptEl.hidden = true;
      }
    }

    // Esconde fala/toast após tempo
    if (this.speechEl && !this.speechEl.hidden && now >= this._speechHideAt) this.speechEl.hidden = true;
    if (this.toastEl && !this.toastEl.hidden && now >= this._toastHideAt) this.toastEl.hidden = true;

    // Atualiza rampas e cacos 3D
    this._updateRampsAndShards(safeDt, t || now);

    // Atualiza racha ativo
    if (this.race) this._updateRace(safeDt, t || now);
  }

  _updateRace(dt, t) {
    const R = this.race;
    const c508 = document.getElementById('corr508Card'); if (c508) { c508.hidden = true; c508.style.display = 'none'; }
    const G = this.G;
    const car = G.player && G.player.vehicle ? G.player.vehicle : R.playerCar;

    // Anima a torcida de NPCs (braços levantando e vibrando!)
    for (const npc of R.crowd) {
      const wave = Math.sin(t * 7.5 + npc.phase);
      npc.armL.rotation.z = 0.25 + wave * 0.35;
      npc.armR.rotation.z = -0.25 - wave * 0.42;
      npc.group.position.y = baseGroundY(npc.group.position.x, npc.group.position.z) + Math.max(0, Math.sin(t * 6 + npc.phase)) * 0.08;
    }

    // Fase 1: Contagem regressiva 3 - 2 - 1 - JÁ! com Solara 3D segurando o grid
    if (R.state === 'countdown') {
      R.countdown = Math.max(0, (R.countdownEndAt - performance.now()) / 1000);
      // Mantém carro do jogador parado no grid (sem avançar antes do JÁ!)
      if (car) {
        car.x = R.playerStartPos.x;
        car.z = R.playerStartPos.z;
        car.h = R.playerStartPos.h;
        car.vx = 0; car.vz = 0; car.vf = 0;
        car.sync(dt);
      }
      // Anima braço da Solara levantando a bandeira quadriculada
      if (R.solara) {
        R.solara.armR.rotation.x = -2.45 - Math.sin(t * 6) * 0.14;
        R.solara.armL.rotation.x = -0.6 + Math.sin(t * 4) * 0.15;
      }

      const step = Math.ceil(R.countdown);
      if (step < R.lastStep && step >= 1 && step <= 3) {
        R.lastStep = step;
        this._updateCountdownUI(String(step));
        playCountdownBeep(G.A, false);
      }
      if (R.countdown <= 0) {
        R.state = 'racing';
        this._updateCountdownUI('JÁ! 🏁');
        playCountdownBeep(G.A, true);
        if (R.solara) R.solara.armR.rotation.x = -0.25; // Solara abaixa a bandeira!
        setTimeout(() => { if (this.countdownEl) this.countdownEl.hidden = true; }, 950);
      }
      this._refreshRaceHud();
      return;
    }

    // Fase 2: Corrida em andamento!
    if (R.state === 'racing') {
      R.elapsed += dt;

      // Move a Solara discretamente para a calçada após a largada para nunca obstruir a pista
      if (R.solara && R.elapsed < 3) {
        const rx = R.uz, rz = -R.ux;
        const tx = R.startBaseX + R.ux * 7.2 + rx * 8.2;
        const tz = R.startBaseZ + R.uz * 7.2 + rz * 8.2;
        R.solara.group.position.x = lerp(R.solara.group.position.x, tx, dt * 3);
        R.solara.group.position.z = lerp(R.solara.group.position.z, tz, dt * 3);
      }

      // Atualiza os 5 rivais IA tunados
      const nPts = R.cps.length;
      for (const rv of R.rivals) {
        if (rv.finished) continue;
        const cp = R.cps[rv.wpIdx % nPts];
        const rx = cp.dirZ, rz = -cp.dirX;
        const tx = cp.x + rx * rv.lane;
        const tz = cp.z + rz * rv.lane;
        const dx = tx - rv.veh.x, dz = tz - rv.veh.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 18) {
          rv.wpIdx++;
          if (rv.wpIdx >= nPts) {
            rv.wpIdx = 0;
            rv.lap++;
            if (rv.lap > R.def.laps) {
              rv.finished = true;
              continue;
            }
          }
        }
        const wantH = Math.atan2(dx, dz);
        const diff = angDiff(rv.veh.h, wantH);
        rv.veh.h += clamp(diff, -2.8 * dt, 2.8 * dt);

        // Reduz velocidade nas curvas e acelera nas retas
        const cornerFactor = Math.abs(diff) > 0.35 ? 0.58 : 1.0;
        const targetSpd = rv.baseSpeed * cornerFactor;
        rv.veh.vf = lerp(rv.veh.vf || 0, targetSpd, dt * 2.5);
        rv.veh.vx = Math.sin(rv.veh.h) * rv.veh.vf;
        rv.veh.vz = Math.cos(rv.veh.h) * rv.veh.vf;
        rv.veh.x += rv.veh.vx * dt;
        rv.veh.z += rv.veh.vz * dt;
        rv.veh.y = surfaceY(rv.veh.x, rv.veh.z);
        rv.veh.spin = (rv.veh.spin || 0) + rv.veh.vf * dt / 0.38;
        rv.veh.sync(dt);

        rv.progress = (rv.lap - 1) * nPts + rv.wpIdx + clamp(1 - dist / Math.max(cp.segLen, 40), 0, 0.99);
      }

      // Checkpoint do jogador + seta 3D direcional
      if (car) {
        const curCp = R.cps[R.cpIdx % nPts];
        const distCp = Math.hypot(car.x - curCp.x, car.z - curCp.z);
        if (R.arrow3D) {
          R.arrow3D.position.set(car.x, car.y + 3.1, car.z);
          R.arrow3D.rotation.y = Math.atan2(curCp.x - car.x, curCp.z - car.z);
        }

        if (distCp < 22) {
          R.cpIdx++;
          if (R.cpIdx >= nPts) {
            R.cpIdx = 0;
            R.lap++;
            if (R.lap > R.def.laps) {
              this._finishRace();
              return;
            }
          }
          this._positionCpGate(R.cpIdx);
        }

        // Calcula colocação (1º..6º) e dispara fala imersiva nas ultrapassagens!
        const playerProg = (R.lap - 1) * nPts + R.cpIdx + clamp(1 - distCp / Math.max(curCp.segLen, 40), 0, 0.99);
        let ahead = 0;
        for (const rv of R.rivals) {
          if (rv.finished || rv.progress > playerProg) ahead++;
        }
        R.place = ahead + 1;
        if (R.place !== R.lastPlace && R.elapsed > 2.5) {
          R.lastPlace = R.place;
          this._sayRacer('pass');
        }
      }

      this._refreshRaceHud();
    }
  }

  _finishRace() {
    const R = this.race;
    if (!R || R.state === 'finished') return;
    R.state = 'finished';
    R.finishedAt = performance.now() / 1000;

    const place = R.place;
    const prizeMult = place === 1 ? 1.0 : place === 2 ? 0.7 : place === 3 ? 0.45 : 0.25;
    const earned = Math.round(R.def.prize * prizeMult) + (R.bonusPts || 0);
    if (this.G.addMoney) this.G.addMoney(earned);

    const rec = this.recordResult(R.def.id, place, R.elapsed);
    if (this.G.fama529) this.G.fama529.recordRace({ category: 'rua', name: R.def.name, place, medal: rec.medal, prize: earned, vehicleLabel: 'Carro de Racha' });
    playCountdownBeep(this.G.A, true);
    this._sayRacer('finish', true);
    this._showToast('🏁 ' + place + 'º lugar em ' + R.def.name + '! ' + MEDAL_ICON[rec.medal] + ' +$' + earned);
    this._refreshRaceHud();
  }

  // ---- Interface DOM 100% segura (zero innerHTML)
  _buildUI() {
    if (!document.getElementById('rc525Css')) {
      const st = document.createElement('style');
      st.id = 'rc525Css';
      st.textContent = [
        '#rc525Modal{position:fixed;inset:0;z-index:88;background:rgba(5,10,22,.82);display:flex;align-items:center;justify-content:center;padding:12px;font-family:system-ui,-apple-system,sans-serif;color:#f8fafc}',
        '#rc525Modal[hidden]{display:none}',
        '.rc525Card{width:min(680px,96vw);max-height:88vh;background:linear-gradient(160deg,#0f172a,#1e293b);border:1px solid rgba(255,209,102,.38);border-radius:16px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.6)}',
        '.rc525Head{padding:12px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:1px solid rgba(255,255,255,.12);background:rgba(0,0,0,.22)}',
        '.rc525Title{font-size:16px;font-weight:800;letter-spacing:.2px}',
        '.rc525Close{background:rgba(255,255,255,.12);color:#fff;border:none;border-radius:10px;padding:6px 11px;font-weight:800;cursor:pointer}',
        '.rc525Sub{padding:10px 16px;display:flex;flex-wrap:wrap;align-items:center;gap:8px;border-bottom:1px solid rgba(255,255,255,.08);font-size:12px}',
        '.rc525BarWrap{flex:1;min-width:120px;height:8px;background:rgba(255,255,255,.14);border-radius:99px;overflow:hidden}',
        '.rc525BarFill{height:100%;background:linear-gradient(90deg,#ff6b35,#ffd166);width:0%}',
        '.rc525Controls{padding:8px 16px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;border-bottom:1px solid rgba(255,255,255,.08)}',
        '.rc525Chip{background:rgba(255,255,255,.1);color:#e2e8f0;border:1px solid rgba(255,255,255,.15);border-radius:99px;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer}',
        '.rc525Chip.on{background:#ff6b35;color:#fff;border-color:#ffd166}',
        '.rc525List{flex:1;overflow-y:auto;padding:10px 14px;display:flex;flex-direction:column;gap:8px}',
        '.rc525Row{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:9px 11px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}',
        '.rc525Info{display:flex;flex-direction:column;gap:2px;min-width:170px;flex:1}',
        '.rc525Name{font-weight:800;font-size:13px}',
        '.rc525Meta{font-size:11px;color:#cbd5e1}',
        '.rc525Acts{display:flex;gap:6px;align-items:center}',
        '.rc525Btn{border:none;border-radius:8px;padding:6px 10px;font-size:12px;font-weight:800;cursor:pointer;background:rgba(255,255,255,.14);color:#fff}',
        '.rc525Btn.go{background:linear-gradient(135deg,#ff6b35,#f59e0b);color:#0f172a}',
        '#rc525Hud{position:fixed;top:6px;left:50%;transform:translateX(-50%);z-index:62;background:rgba(10,16,32,.84);border:1px solid rgba(255,209,102,.5);border-radius:12px;padding:6px 12px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;max-width:94vw;font-family:system-ui,sans-serif;color:#fff;font-size:12px;box-shadow:0 8px 24px rgba(0,0,0,.45)}',
        '#rc525Hud[hidden]{display:none}',
        '#rc525Speech{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:63;background:rgba(15,23,42,.92);border:1px solid rgba(41,240,255,.65);border-radius:12px;padding:7px 13px;display:flex;align-items:center;gap:8px;max-width:min(440px,92vw);font-family:system-ui,sans-serif;color:#f8fafc;font-size:12px;box-shadow:0 8px 22px rgba(0,0,0,.45);pointer-events:none}',
        '#rc525Speech[hidden]{display:none}',
        '.rc525SpName{font-weight:800;color:#ffd166;white-space:nowrap}',
        '#rc525Count{position:fixed;top:42%;left:50%;transform:translate(-50%,-50%);z-index:66;font-family:system-ui,sans-serif;font-size:64px;font-weight:900;color:#ffd166;text-shadow:0 6px 24px rgba(0,0,0,.85);pointer-events:none}',
        '#rc525Count[hidden]{display:none}',
        '#rc525Toast{position:fixed;top:156px;left:50%;transform:translateX(-50%);z-index:65;background:rgba(16,185,129,.92);color:#052e16;font-weight:900;font-family:system-ui,sans-serif;font-size:13px;padding:7px 14px;border-radius:99px;box-shadow:0 8px 24px rgba(0,0,0,.4);pointer-events:none;max-width:92vw;text-align:center}',
        '#rc525Toast[hidden]{display:none}',
        '#rc525PortalPrompt{position:fixed;bottom:92px;left:50%;transform:translateX(-50%);z-index:60;background:rgba(15,23,42,.9);border:1px solid #ffd166;border-radius:99px;padding:7px 14px;display:flex;align-items:center;gap:8px;color:#fff;font-family:system-ui,sans-serif;font-size:12px;font-weight:800}',
        '#rc525PortalPrompt[hidden]{display:none}',
      ].join(' ');
      document.head.appendChild(st);
    }

    // Modal do celular (40 Rachas de Rua)
    const modal = this.modalEl = makeEl('div', '');
    modal.id = 'rc525Modal';
    modal.hidden = true;
    const card = makeEl('div', 'rc525Card');

    const head = makeEl('div', 'rc525Head');
    const title = makeEl('div', 'rc525Title', '🔥 40 Rachas de Rua');
    const closeBtn = makeEl('button', 'rc525Close', '✕');
    closeBtn.onclick = () => this.closeMenu();
    head.append(title, closeBtn);

    const sub = makeEl('div', 'rc525Sub');
    this.progTextEl = makeEl('span', '', '0/40 concluídos');
    const barWrap = makeEl('div', 'rc525BarWrap');
    this.progBarEl = makeEl('div', 'rc525BarFill');
    barWrap.appendChild(this.progBarEl);
    this.medalsTextEl = makeEl('span', '', '🥇 0 · 🥈 0 · 🥉 0');
    sub.append(this.progTextEl, barWrap, this.medalsTextEl);

    const controls = makeEl('div', 'rc525Controls');
    this.filterBtns = {};
    for (const [k, lbl] of [['all', 'Todos (40)'], ['pending', 'Pendentes'], ['done', 'Concluídos']]) {
      const b = makeEl('button', 'rc525Chip' + (k === 'all' ? ' on' : ''), lbl);
      b.dataset.f = k;
      b.onclick = () => { this.filterMode = k; this._renderList(); };
      this.filterBtns[k] = b;
      controls.appendChild(b);
    }
    // Seletor de veículo: Carro Atual vs Caminhonete Tunada
    this.vehCurBtn = makeEl('button', 'rc525Chip on', '🚗 Carro Atual');
    this.vehCurBtn.onclick = () => { this.selectedVehicleMode = 'current'; this._renderList(); };
    this.vehPickBtn = makeEl('button', 'rc525Chip', '🛻 Caminhonete Tunada');
    this.vehPickBtn.onclick = () => { this.selectedVehicleMode = 'pickup'; this._renderList(); };
    controls.append(this.vehCurBtn, this.vehPickBtn);

    this.listEl = makeEl('div', 'rc525List');
    card.append(head, sub, controls, this.listEl);
    modal.appendChild(card);
    modal.onclick = (e) => { if (e.target === modal) this.closeMenu(); };
    document.body.appendChild(modal);

    // HUD da corrida ativa
    const hud = this.raceHudEl = makeEl('div', '');
    hud.id = 'rc525Hud';
    hud.hidden = true;
    this.hudTitleEl = makeEl('strong', '', '');
    this.hudStatEl = makeEl('span', '', '');
    const exitBtn = makeEl('button', 'rc525Btn', '↩ Sair');
    exitBtn.onclick = () => this.stopRace(true);
    hud.append(this.hudTitleEl, this.hudStatEl, exitBtn);
    document.body.appendChild(hud);

    // Banner discreto de falas dos corredores
    const sp = this.speechEl = makeEl('div', '');
    sp.id = 'rc525Speech';
    sp.hidden = true;
    this.speechNameEl = makeEl('span', 'rc525SpName', '');
    this.speechTxtEl = makeEl('span', '', '');
    sp.append(this.speechNameEl, this.speechTxtEl);
    document.body.appendChild(sp);

    // Contagem 3-2-1-JÁ!
    this.countdownEl = makeEl('div', '');
    this.countdownEl.id = 'rc525Count';
    this.countdownEl.hidden = true;
    document.body.appendChild(this.countdownEl);

    // Toast de bônus/vidro/chegada
    this.toastEl = makeEl('div', '');
    this.toastEl.id = 'rc525Toast';
    this.toastEl.hidden = true;
    document.body.appendChild(this.toastEl);

    // Prompt ao encostar em portal 3D
    this.portalPromptEl = makeEl('div', '');
    this.portalPromptEl.id = 'rc525PortalPrompt';
    this.portalPromptEl.hidden = true;
    this.portalPromptTxt = makeEl('span', '', '');
    const pOpen = makeEl('button', 'rc525Btn go', 'Abrir');
    pOpen.onclick = () => this.openMenu();
    this.portalPromptEl.append(this.portalPromptTxt, pOpen);
    document.body.appendChild(this.portalPromptEl);
  }

  _showRaceHud(show) {
    if (this.raceHudEl) this.raceHudEl.hidden = !show;
  }

  _refreshRaceHud() {
    if (!this.race || !this.raceHudEl) return;
    const R = this.race;
    this.hudTitleEl.textContent = '🔥 ' + R.def.name;
    const mm = String(Math.floor(R.elapsed / 60)).padStart(2, '0');
    const ss = String(Math.floor(R.elapsed % 60)).padStart(2, '0');
    this.hudStatEl.textContent = R.place + 'º/6 · Volta ' + Math.min(R.lap, R.def.laps) + '/' + R.def.laps + ' · CP ' + (R.cpIdx + 1) + '/' + R.cps.length + ' · ' + mm + ':' + ss;
  }

  _renderList() {
    const sum = this.getSummary();
    this.progTextEl.textContent = sum.completed + '/' + sum.total + ' concluídos';
    this.progBarEl.style.width = Math.round((sum.completed / Math.max(1, sum.total)) * 100) + '%';
    this.medalsTextEl.textContent = '🥇 ' + sum.gold + ' · 🥈 ' + sum.silver + ' · 🥉 ' + sum.bronze;

    for (const k in this.filterBtns) {
      this.filterBtns[k].classList.toggle('on', this.filterMode === k);
    }
    this.vehCurBtn.classList.toggle('on', this.selectedVehicleMode === 'current');
    this.vehPickBtn.classList.toggle('on', this.selectedVehicleMode === 'pickup');

    while (this.listEl.firstChild) this.listEl.removeChild(this.listEl.firstChild);

    for (const r of this.races) {
      const rec = this.progress.results[r.id];
      const done = !!(rec && rec.medal && rec.medal !== 'none');
      if (this.filterMode === 'pending' && done) continue;
      if (this.filterMode === 'done' && !done) continue;

      const row = makeEl('div', 'rc525Row');
      const info = makeEl('div', 'rc525Info');
      const medal = done ? MEDAL_ICON[rec.medal] + ' ' : '';
      const nm = makeEl('div', 'rc525Name', medal + '#' + String(r.num).padStart(2, '0') + ' ' + r.name);
      const minStr = '~' + Math.round(r.targetSec / 60) + ' min (' + r.targetSec + 's)';
      const meta = makeEl('div', 'rc525Meta', r.zone + ' · ' + r.laps + ' voltas · ' + minStr + ' · Prêmio $' + r.prize);
      info.append(nm, meta);

      const acts = makeEl('div', 'rc525Acts');
      const gpsBtn = makeEl('button', 'rc525Btn', '📍 GPS');
      gpsBtn.onclick = () => {
        if (this.G.gps && this.G.gps.setTarget) this.G.gps.setTarget(r.pts[0][0], r.pts[0][1], r.name);
        this.closeMenu();
        this._showToast('📍 GPS marcado para ' + r.name);
      };
      const goBtn = makeEl('button', 'rc525Btn go', '🏁 Iniciar');
      goBtn.onclick = () => this.startRace(r.index);
      acts.append(gpsBtn, goBtn);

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

  // ---- Gancho no celular do jogo (🔥 40 Rachas de Rua)
  _hookPhone() {
    const ui = this.G.ui;
    if (!ui || ui._rachas525Hooked) return;
    ui._rachas525Hooked = true;

    const origHome = ui.phoneHome.bind(ui);
    ui.phoneHome = () => {
      origHome();
      const apps = document.querySelector('#phBody .apps');
      if (!apps || apps.querySelector('[data-p="rachas525"]')) return;
      const btn = document.createElement('button');
      btn.className = 'app';
      btn.dataset.p = 'rachas525';
      const ic = document.createElement('i');
      ic.style.background = this.isNeon
        ? 'linear-gradient(135deg,#ff4fb8,#29f0ff)'
        : 'linear-gradient(135deg,#ff6b35,#ffd166)';
      ic.textContent = '🔥';
      btn.appendChild(ic);
      btn.appendChild(document.createTextNode('40 Rachas de Rua'));
      btn.onclick = () => {
        if (ui.closePhone) ui.closePhone();
        this.openMenu();
      };
      apps.insertBefore(btn, apps.firstChild);
    };

    const origPage = ui.phonePage.bind(ui);
    ui.phonePage = (p) => {
      if (p === 'rachas525') {
        if (ui.closePhone) ui.closePhone();
        this.openMenu();
        return;
      }
      origPage(p);
    };
  }

  _hookMap() {
    HOOKS.map.push((g, X, Z) => {
      g.fillStyle = this.isNeon ? '#ff4fb8' : '#ff6b35';
      for (const p of this.portals) {
        g.beginPath(); g.arc(X(p.x), Z(p.z), 4.5, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = this.isNeon ? '#29f0ff' : '#ffd166';
      for (const r of this.ramps) {
        if (!r.isRaceRamp) {
          g.beginPath(); g.arc(X(r.x), Z(r.z), 2.8, 0, Math.PI * 2); g.fill();
        }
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
      if (this.menuOpen && e.code === 'Escape') this.closeMenu();
    });
  }
}
