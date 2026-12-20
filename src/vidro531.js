// t531: 30 Animais e Pássaros de Vidro Colecionáveis pelo Mapa com Som do Animal ao Quebrar,
// Contagem Persistente no Mapa/Minimapa, App no Celular (💎 30 Animais de Vidro) e Prêmios Exclusivos:
// 10/30: +$3.000 + Buzina Selvagem de Cristal | 20/30: +$6.000 + Aura Prismática de Cristal |
// 30/30: +$15.000 + Supercarro Exclusivo de Cristal (Solara Cristal GT / Nexus Prisma GT) + Troféu Mestre dos 30 Cristais.
// Lazy-load via t483.js — zero KB no download inicial. 100% DOM API (zero innerHTML / eval / Function). Sem marcas reais.
import * as THREE from 'three';
import { BOUNDS, MAPSCALE, surfaceY, collide, drivable } from './world.js';
import { Vehicle } from './vehicles.js';
import { clamp } from './util.js';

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

export const REWARD_PER_ANIMAL = 250;
export const MILESTONES = [
  { count: 10, cash: 3000, id: 'horn', icon: '📯', title: 'Buzina Selvagem de Cristal', desc: '+$3.000 · Dispare sons divertidos dos animais de vidro enquanto dirige!' },
  { count: 20, cash: 6000, id: 'aura', icon: '✨', title: 'Aura Prismática de Cristal', desc: '+$6.000 · Brilho cristalino prismático ativável ao redor do seu carro!' },
  { count: 30, cash: 15000, id: 'supercar', icon: '🏎️', title: 'Solara Cristal GT', neonTitle: 'Nexus Prisma GT', desc: '+$15.000 · Supercarro Exclusivo de Cristal + Troféu Mestre dos 30 Cristais!' },
];

// ---- 30 Espécies Únicas de Animais e Pássaros de Vidro em pontos abertos e acessíveis de carro
export const GLASS_ANIMALS = [
  { id: 'vaca', name: 'Vaca', emoji: '🐄', shape: 'cow', zone: 'Ocean Drive Central', x: 300, z: -180, hue: 0x93f5ff, neonHue: 0x00f5ff },
  { id: 'cavalo', name: 'Cavalo', emoji: '🐎', shape: 'horse', zone: 'Ocean Drive Norte', x: 300, z: -380, hue: 0xa5b4fc, neonHue: 0x8338ec },
  { id: 'cachorro', name: 'Cachorro', emoji: '🐕', shape: 'dog', zone: 'Orla da Praia Central', x: 300, z: 120, hue: 0xfde68a, neonHue: 0xffbe0b },
  { id: 'macaco', name: 'Macaco', emoji: '🐒', shape: 'monkey', zone: 'Palmeiras da Orla Sul', x: 300, z: 400, hue: 0xfdba74, neonHue: 0xff6d00 },
  { id: 'gato', name: 'Gato', emoji: '🐈', shape: 'cat', zone: 'Hotel Flamingo · Ocean Drive', x: 300, z: 20, hue: 0xf9a8d4, neonHue: 0xff2a85 },
  { id: 'leao', name: 'Leão', emoji: '🦁', shape: 'lion', zone: 'Praça da Rua Washington', x: 180, z: 0, hue: 0xfcd34d, neonHue: 0xffd166 },
  { id: 'elefante', name: 'Elefante', emoji: '🐘', shape: 'elephant', zone: 'Bulevar da Baía Centro', x: -300, z: 0, hue: 0xbae6fd, neonHue: 0x38bdf8 },
  { id: 'aguia', name: 'Águia', emoji: '🦅', shape: 'eagle', zone: 'Ponte Central da Baía', x: -120, z: 0, hue: 0x7dd3fc, neonHue: 0x00e5ff },
  { id: 'arara', name: 'Arara', emoji: '🦜', shape: 'macaw', zone: 'Av. Collins Norte', x: 60, z: -300, hue: 0x67e8f9, neonHue: 0x00f5d4 },
  { id: 'coruja', name: 'Coruja', emoji: '🦉', shape: 'owl', zone: 'Praça Norte do Centro', x: -420, z: -450, hue: 0xc4b5fd, neonHue: 0xa855f7 },
  { id: 'falcao', name: 'Falcão', emoji: '🪶', shape: 'falcon', zone: 'Ponte do Pôr do Sol', x: -120, z: 450, hue: 0x99f6e4, neonHue: 0x2dd4bf },
  { id: 'golfinho', name: 'Golfinho', emoji: '🐬', shape: 'dolphin', zone: 'Píer da Praia', x: 346, z: -260, hue: 0x38bdf8, neonHue: 0x00bbf9 },
  { id: 'tubarao', name: 'Tubarão', emoji: '🦈', shape: 'shark', zone: 'Marina Solara', x: -280, z: 10, hue: 0x818cf8, neonHue: 0x6366f1 },
  { id: 'tartaruga', name: 'Tartaruga', emoji: '🐢', shape: 'turtle', zone: 'Areia da Praia Central', x: 346, z: 20, hue: 0x6ee7b7, neonHue: 0x39ff14 },
  { id: 'flamingo', name: 'Flamingo', emoji: '🦩', shape: 'flamingo', zone: 'Orla Sul · Lagoa', x: 346, z: 480, hue: 0xf472b6, neonHue: 0xf72585 },
  { id: 'tucano', name: 'Tucano', emoji: '🐦', shape: 'toucan', zone: 'Rua Washington Norte', x: 180, z: -300, hue: 0xfef08a, neonHue: 0xffe600 },
  { id: 'lobo', name: 'Lobo', emoji: '🐺', shape: 'wolf', zone: 'Estrada do Pântano Norte', x: -860, z: -240, hue: 0xcbd5e1, neonHue: 0x94a3b8 },
  { id: 'urso', name: 'Urso', emoji: '🐻', shape: 'bear', zone: 'Entrada da Arena Monster', x: -694, z: 318, hue: 0xfed7aa, neonHue: 0xfb923c },
  { id: 'tigre', name: 'Tigre', emoji: '🐯', shape: 'tiger', zone: 'Av. 3 Centro', x: -420, z: 0, hue: 0xfb923c, neonHue: 0xff5400 },
  { id: 'girafa', name: 'Girafa', emoji: '🦒', shape: 'giraffe', zone: 'Av. 4 Centro', x: -540, z: -150, hue: 0xfde047, neonHue: 0xfacc15 },
  { id: 'cervo', name: 'Cervo', emoji: '🦌', shape: 'deer', zone: 'Estrada do Pântano Central', x: -860, z: 0, hue: 0x86efac, neonHue: 0x4ade80 },
  { id: 'cisne', name: 'Cisne', emoji: '🦢', shape: 'swan', zone: 'Av. Collins · Baía', x: 60, z: 150, hue: 0xe0f2fe, neonHue: 0xe0f7ff },
  { id: 'pinguim', name: 'Pinguim', emoji: '🐧', shape: 'penguin', zone: 'Farol de Solara', x: 180, z: 560, hue: 0x93c5fd, neonHue: 0x60a5fa },
  { id: 'beija_flor', name: 'Beija-Flor', emoji: '🕊️', shape: 'hummingbird', zone: 'Jardim da Av. Collins', x: 60, z: -150, hue: 0x5eead4, neonHue: 0x00f5d4 },
  { id: 'pavao', name: 'Pavão', emoji: '🦚', shape: 'peacock', zone: 'Bulevar da Baía Norte', x: -300, z: -300, hue: 0x22d3ee, neonHue: 0x06b6d4 },
  { id: 'pantera', name: 'Pantera', emoji: '🐆', shape: 'panther', zone: 'Av. 5 Centro Sul', x: -660, z: 150, hue: 0xd8b4fe, neonHue: 0xc084fc },
  { id: 'rinoceronte', name: 'Rinoceronte', emoji: '🦏', shape: 'rhino', zone: 'Estrada do Pântano Sul', x: -860, z: 220, hue: 0xa5f3fc, neonHue: 0x67e8f9 },
  { id: 'raposa', name: 'Raposa', emoji: '🦊', shape: 'fox', zone: 'Rua Washington Sul', x: 180, z: 300, hue: 0xfca5a5, neonHue: 0xf43f5e },
  { id: 'garca', name: 'Garça', emoji: '🦩', shape: 'heron', zone: 'Ponte Norte da Baía', x: -120, z: -450, hue: 0xf0f9ff, neonHue: 0x7dd3fc },
  { id: 'fenix_solar', name: 'Fênix Solar', emoji: '🔥', shape: 'phoenix', zone: 'Praça da Mega Torre 2088', x: -360, z: -600, hue: 0xffd166, neonHue: 0xff006e },
];

// ---- Geometrias compartilhadas (baixo uso de memória)
let _GEO = null;
function sharedGeo() {
  if (_GEO) return _GEO;
  _GEO = {
    box: new THREE.BoxGeometry(1, 1, 1),
    sph: new THREE.SphereGeometry(0.5, 10, 8),
    cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 10),
    cone: new THREE.ConeGeometry(0.5, 1, 8),
    oct: new THREE.OctahedronGeometry(0.5, 0),
    torus: new THREE.TorusGeometry(0.5, 0.14, 8, 16),
    pedestal: new THREE.CylinderGeometry(1.15, 1.38, 0.28, 14),
    ring: new THREE.RingGeometry(1.22, 1.52, 24),
    shard: new THREE.OctahedronGeometry(0.24, 0),
  };
  return _GEO;
}

function addPart(group, geo, mat, sx, sy, sz, px, py, pz, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.scale.set(sx, sy, sz);
  m.position.set(px, py, pz);
  if (rx || ry || rz) m.rotation.set(rx, ry, rz);
  group.add(m);
  return m;
}

function buildQuadruped(g, geo, mat, accent, opts) {
  const { bl = 1.65, bh = 0.72, bw = 0.66, legH = 0.85, legR = 0.16, neckH = 0.6, neckAng = 0.45, headS = 0.52, tailL = 0.6 } = opts;
  const bodyY = legH + bh * 0.45;
  addPart(g, geo.box, mat, bw, bh, bl, 0, bodyY, 0);
  // 4 pernas
  const lx = bw * 0.34, lz = bl * 0.36;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addPart(g, geo.cyl, mat, legR, legH, legR, sx * lx, legH * 0.5, sz * lz);
    }
  }
  // pescoço e cabeça
  const ny = bodyY + bh * 0.35 + neckH * 0.32;
  const nz = bl * 0.46 + Math.sin(neckAng) * neckH * 0.35;
  addPart(g, geo.cyl, mat, bw * 0.45, neckH, bw * 0.45, 0, ny, nz, neckAng, 0, 0);
  const hy = ny + neckH * 0.42;
  const hz = nz + Math.sin(neckAng) * neckH * 0.4 + headS * 0.28;
  addPart(g, geo.box, mat, headS * 0.85, headS * 0.75, headS * 1.15, 0, hy, hz);
  // cauda
  addPart(g, geo.cyl, accent, 0.1, tailL, 0.1, 0, bodyY + 0.05, -bl * 0.52 - tailL * 0.2, -0.7, 0, 0);
  return { bodyY, hy, hz, bl, bw, bh };
}

function buildAnimalSculpture(spec, mat, accent) {
  const geo = sharedGeo();
  const g = new THREE.Group();
  const s = spec.shape;

  if (s === 'cow') {
    const p = buildQuadruped(g, geo, mat, accent, { bl: 1.85, bh: 0.86, bw: 0.82, legH: 0.82, legR: 0.19, neckH: 0.5, headS: 0.58 });
    addPart(g, geo.cone, accent, 0.12, 0.42, 0.12, -0.26, p.hy + 0.3, p.hz - 0.05, 0, 0, 0.55);
    addPart(g, geo.cone, accent, 0.12, 0.42, 0.12, 0.26, p.hy + 0.3, p.hz - 0.05, 0, 0, -0.55);
    addPart(g, geo.sph, accent, 0.36, 0.24, 0.34, 0, p.bodyY - 0.42, -0.3);
  } else if (s === 'horse') {
    const p = buildQuadruped(g, geo, mat, accent, { bl: 1.9, bh: 0.76, bw: 0.68, legH: 1.12, legR: 0.15, neckH: 0.95, neckAng: 0.38, headS: 0.55, tailL: 0.88 });
    addPart(g, geo.box, accent, 0.14, 0.85, 0.22, 0, p.bodyY + 0.7, p.hz - 0.45, 0.35, 0, 0);
    addPart(g, geo.cone, accent, 0.1, 0.26, 0.1, -0.14, p.hy + 0.28, p.hz - 0.08);
    addPart(g, geo.cone, accent, 0.1, 0.26, 0.1, 0.14, p.hy + 0.28, p.hz - 0.08);
  } else if (s === 'dog') {
    const p = buildQuadruped(g, geo, mat, accent, { bl: 1.35, bh: 0.56, bw: 0.52, legH: 0.68, legR: 0.13, neckH: 0.45, headS: 0.48, tailL: 0.55 });
    addPart(g, geo.cone, accent, 0.14, 0.28, 0.14, -0.18, p.hy + 0.24, p.hz - 0.08, 0, 0, 0.2);
    addPart(g, geo.cone, accent, 0.14, 0.28, 0.14, 0.18, p.hy + 0.24, p.hz - 0.08, 0, 0, -0.2);
  } else if (s === 'cat') {
    const p = buildQuadruped(g, geo, mat, accent, { bl: 1.15, bh: 0.46, bw: 0.44, legH: 0.62, legR: 0.11, neckH: 0.38, headS: 0.42, tailL: 0.78 });
    addPart(g, geo.cone, accent, 0.14, 0.26, 0.12, -0.14, p.hy + 0.24, p.hz - 0.05);
    addPart(g, geo.cone, accent, 0.14, 0.26, 0.12, 0.14, p.hy + 0.24, p.hz - 0.05);
    addPart(g, geo.cyl, accent, 0.09, 0.75, 0.09, 0, p.bodyY + 0.42, -p.bl * 0.55, 0.25, 0, 0);
  } else if (s === 'lion') {
    const p = buildQuadruped(g, geo, mat, accent, { bl: 1.75, bh: 0.75, bw: 0.72, legH: 0.85, legR: 0.18, neckH: 0.52, headS: 0.56, tailL: 0.85 });
    addPart(g, geo.torus, accent, 0.92, 0.92, 0.6, 0, p.hy - 0.04, p.hz - 0.15);
  } else if (s === 'elephant') {
    const p = buildQuadruped(g, geo, mat, accent, { bl: 2.05, bh: 1.15, bw: 1.1, legH: 0.95, legR: 0.3, neckH: 0.45, neckAng: 0.2, headS: 0.82, tailL: 0.55 });
    addPart(g, geo.cyl, mat, 0.22, 1.15, 0.22, 0, p.hy - 0.45, p.hz + 0.58, 0.38, 0, 0);
    addPart(g, geo.box, accent, 0.14, 0.72, 0.58, -0.62, p.hy + 0.04, p.hz - 0.12, 0, 0.35, 0);
    addPart(g, geo.box, accent, 0.14, 0.72, 0.58, 0.62, p.hy + 0.04, p.hz - 0.12, 0, -0.35, 0);
    addPart(g, geo.cone, accent, 0.12, 0.56, 0.12, -0.22, p.hy - 0.22, p.hz + 0.54, 1.1, 0, 0.15);
    addPart(g, geo.cone, accent, 0.12, 0.56, 0.12, 0.22, p.hy - 0.22, p.hz + 0.54, 1.1, 0, -0.15);
  } else if (s === 'monkey') {
    addPart(g, geo.sph, mat, 0.72, 0.95, 0.64, 0, 1.15, 0);
    addPart(g, geo.sph, mat, 0.58, 0.58, 0.56, 0, 1.88, 0.12);
    addPart(g, geo.sph, accent, 0.22, 0.22, 0.1, -0.32, 1.9, 0.1);
    addPart(g, geo.sph, accent, 0.22, 0.22, 0.1, 0.32, 1.9, 0.1);
    addPart(g, geo.cyl, mat, 0.16, 0.85, 0.16, -0.45, 1.12, 0.12, 0, 0, 0.35);
    addPart(g, geo.cyl, mat, 0.16, 0.85, 0.16, 0.45, 1.12, 0.12, 0, 0, -0.35);
    addPart(g, geo.cyl, mat, 0.18, 0.75, 0.18, -0.22, 0.42, 0.08);
    addPart(g, geo.cyl, mat, 0.18, 0.75, 0.18, 0.22, 0.42, 0.08);
    addPart(g, geo.torus, accent, 0.65, 0.65, 0.4, 0, 0.95, -0.58, 0, Math.PI / 2, 0);
  } else if (s === 'giraffe') {
    const p = buildQuadruped(g, geo, mat, accent, { bl: 1.5, bh: 0.74, bw: 0.62, legH: 1.25, legR: 0.14, neckH: 1.65, neckAng: 0.2, headS: 0.44, tailL: 0.55 });
    addPart(g, geo.cyl, accent, 0.07, 0.26, 0.07, -0.1, p.hy + 0.24, p.hz - 0.04);
    addPart(g, geo.cyl, accent, 0.07, 0.26, 0.07, 0.1, p.hy + 0.24, p.hz - 0.04);
  } else if (s === 'deer') {
    const p = buildQuadruped(g, geo, mat, accent, { bl: 1.5, bh: 0.62, bw: 0.54, legH: 1.05, legR: 0.12, neckH: 0.82, neckAng: 0.3, headS: 0.46, tailL: 0.3 });
    for (const sx of [-1, 1]) {
      addPart(g, geo.cyl, accent, 0.07, 0.68, 0.07, sx * 0.22, p.hy + 0.45, p.hz - 0.08, -0.15, 0, -sx * 0.45);
      addPart(g, geo.cyl, accent, 0.06, 0.36, 0.06, sx * 0.36, p.hy + 0.65, p.hz, 0.2, 0, -sx * 0.15);
    }
  } else if (s === 'wolf' || s === 'fox') {
    const isFox = s === 'fox';
    const p = buildQuadruped(g, geo, mat, accent, {
      bl: isFox ? 1.28 : 1.58, bh: isFox ? 0.5 : 0.64, bw: isFox ? 0.48 : 0.58,
      legH: isFox ? 0.64 : 0.82, legR: 0.13, neckH: 0.48, headS: isFox ? 0.46 : 0.54, tailL: 0.78,
    });
    addPart(g, geo.cone, accent, 0.15, 0.3, 0.14, -0.16, p.hy + 0.28, p.hz - 0.1);
    addPart(g, geo.cone, accent, 0.15, 0.3, 0.14, 0.16, p.hy + 0.28, p.hz - 0.1);
    addPart(g, geo.sph, accent, 0.34, 0.34, 0.72, 0, p.bodyY + 0.08, -p.bl * 0.72);
  } else if (s === 'bear') {
    const p = buildQuadruped(g, geo, mat, accent, { bl: 1.85, bh: 0.98, bw: 0.96, legH: 0.78, legR: 0.26, neckH: 0.42, headS: 0.66, tailL: 0.22 });
    addPart(g, geo.sph, accent, 0.24, 0.24, 0.16, -0.26, p.hy + 0.3, p.hz - 0.08);
    addPart(g, geo.sph, accent, 0.24, 0.24, 0.16, 0.26, p.hy + 0.3, p.hz - 0.08);
  } else if (s === 'tiger' || s === 'panther') {
    const p = buildQuadruped(g, geo, mat, accent, { bl: 1.85, bh: 0.64, bw: 0.64, legH: 0.76, legR: 0.16, neckH: 0.46, headS: 0.54, tailL: 1.0 });
    addPart(g, geo.sph, accent, 0.18, 0.18, 0.12, -0.2, p.hy + 0.24, p.hz - 0.1);
    addPart(g, geo.sph, accent, 0.18, 0.18, 0.12, 0.2, p.hy + 0.24, p.hz - 0.1);
    if (s === 'tiger') {
      for (const z of [-0.5, 0, 0.45]) addPart(g, geo.box, accent, 0.68, 0.68, 0.1, 0, p.bodyY, z);
    }
  } else if (s === 'rhino') {
    const p = buildQuadruped(g, geo, mat, accent, { bl: 1.98, bh: 1.0, bw: 0.98, legH: 0.74, legR: 0.26, neckH: 0.4, neckAng: 0.15, headS: 0.74, tailL: 0.4 });
    addPart(g, geo.cone, accent, 0.22, 0.68, 0.22, 0, p.hy + 0.16, p.hz + 0.52, 0.48, 0, 0);
    addPart(g, geo.cone, accent, 0.14, 0.34, 0.14, 0, p.hy + 0.22, p.hz + 0.22, 0.3, 0, 0);
  } else if (s === 'dolphin' || s === 'shark') {
    const isShark = s === 'shark';
    addPart(g, geo.sph, mat, 0.74, 0.72, 2.35, 0, 1.38, 0, isShark ? 0 : -0.22, 0, 0);
    addPart(g, geo.cone, mat, 0.42, 0.75, 0.42, 0, isShark ? 1.35 : 1.54, 1.18, Math.PI / 2, 0, 0);
    addPart(g, geo.cone, accent, 0.16, isShark ? 0.85 : 0.52, 0.52, 0, 1.9, -0.05, -0.35, 0, 0);
    addPart(g, geo.box, accent, 1.15, 0.1, 0.36, 0, 1.24, 0.2, 0, 0, 0);
    addPart(g, geo.box, accent, isShark ? 0.12 : 0.95, isShark ? 0.92 : 0.12, 0.42, 0, 1.38, -1.28);
  } else if (s === 'turtle') {
    addPart(g, geo.sph, mat, 1.48, 0.84, 1.72, 0, 0.82, 0);
    addPart(g, geo.oct, accent, 1.18, 0.56, 1.32, 0, 1.05, 0);
    addPart(g, geo.sph, mat, 0.48, 0.4, 0.56, 0, 0.82, 1.04);
    for (const sx of [-1, 1]) {
      addPart(g, geo.box, accent, 0.65, 0.16, 0.36, sx * 0.85, 0.56, 0.45, 0, sx * 0.35, 0);
      addPart(g, geo.box, accent, 0.52, 0.16, 0.32, sx * 0.75, 0.52, -0.58, 0, -sx * 0.35, 0);
    }
  } else if (s === 'flamingo' || s === 'heron') {
    addPart(g, geo.cyl, accent, 0.08, 1.25, 0.08, -0.14, 0.65, 0);
    addPart(g, geo.cyl, accent, 0.08, 1.25, 0.08, 0.14, 0.65, 0.06);
    addPart(g, geo.sph, mat, 0.68, 0.56, 0.96, 0, 1.42, 0);
    addPart(g, geo.cyl, mat, 0.14, 0.92, 0.14, 0, 1.98, 0.42, 0.25, 0, 0);
    addPart(g, geo.sph, mat, 0.34, 0.32, 0.38, 0, 2.42, 0.52);
    addPart(g, geo.cone, accent, 0.12, 0.42, 0.12, 0, 2.34, 0.82, Math.PI * 0.65, 0, 0);
  } else if (s === 'swan') {
    addPart(g, geo.sph, mat, 0.84, 0.66, 1.25, 0, 0.88, 0);
    addPart(g, geo.box, accent, 0.16, 0.52, 0.95, -0.45, 1.12, -0.1, 0.15, 0, 0.3);
    addPart(g, geo.box, accent, 0.16, 0.52, 0.95, 0.45, 1.12, -0.1, 0.15, 0, -0.3);
    addPart(g, geo.cyl, mat, 0.16, 0.95, 0.16, 0, 1.56, 0.54, 0.18, 0, 0);
    addPart(g, geo.sph, mat, 0.34, 0.32, 0.38, 0, 2.02, 0.64);
    addPart(g, geo.cone, accent, 0.12, 0.3, 0.12, 0, 1.98, 0.92, Math.PI / 2, 0, 0);
  } else if (s === 'penguin') {
    addPart(g, geo.sph, mat, 0.78, 1.32, 0.72, 0, 0.98, 0);
    addPart(g, geo.sph, mat, 0.52, 0.52, 0.52, 0, 1.72, 0.06);
    addPart(g, geo.cone, accent, 0.16, 0.34, 0.16, 0, 1.7, 0.42, Math.PI / 2, 0, 0);
    addPart(g, geo.box, accent, 0.14, 0.72, 0.28, -0.46, 1.02, 0, 0, 0, 0.32);
    addPart(g, geo.box, accent, 0.14, 0.72, 0.28, 0.46, 1.02, 0, 0, 0, -0.32);
  } else if (s === 'owl') {
    addPart(g, geo.sph, mat, 0.88, 1.18, 0.82, 0, 1.08, 0);
    addPart(g, geo.sph, mat, 0.66, 0.58, 0.62, 0, 1.74, 0.04);
    addPart(g, geo.cone, accent, 0.14, 0.28, 0.14, -0.24, 2.06, 0.04, 0, 0, 0.25);
    addPart(g, geo.cone, accent, 0.14, 0.28, 0.14, 0.24, 2.06, 0.04, 0, 0, -0.25);
    addPart(g, geo.cone, accent, 0.14, 0.26, 0.14, 0, 1.66, 0.38, Math.PI * 0.62, 0, 0);
    addPart(g, geo.box, accent, 0.16, 0.78, 0.52, -0.48, 1.1, -0.05, 0, 0, 0.12);
    addPart(g, geo.box, accent, 0.16, 0.78, 0.52, 0.48, 1.1, -0.05, 0, 0, -0.12);
  } else if (s === 'peacock') {
    addPart(g, geo.sph, mat, 0.66, 0.62, 1.02, 0, 0.98, 0.15);
    addPart(g, geo.cyl, mat, 0.15, 0.78, 0.15, 0, 1.56, 0.56, 0.15, 0, 0);
    addPart(g, geo.sph, mat, 0.34, 0.32, 0.36, 0, 1.98, 0.62);
    addPart(g, geo.cone, accent, 0.1, 0.28, 0.1, 0, 1.95, 0.88, Math.PI / 2, 0, 0);
    // Leque cristalino de penas da cauda
    for (let i = -3; i <= 3; i++) {
      const ang = i * 0.24;
      addPart(g, geo.oct, accent, 0.26, 1.35, 0.12, Math.sin(ang) * 0.88, 1.48 + Math.cos(ang) * 0.55, -0.58, -0.25, 0, -ang);
    }
  } else {
    // Aves voadoras: Águia, Arara, Falcão, Tucano, Beija-Flor, Fênix Solar
    const isPhoenix = s === 'phoenix';
    const isToucan = s === 'toucan';
    const isHum = s === 'hummingbird';
    const wingSpan = isPhoenix ? 1.55 : isHum ? 0.95 : 1.32;
    addPart(g, geo.sph, mat, 0.64, 0.56, 1.18, 0, 1.52, 0, -0.2, 0, 0);
    addPart(g, geo.sph, mat, 0.44, 0.42, 0.48, 0, 1.88, 0.62);
    addPart(g, geo.cone, accent, isToucan ? 0.26 : 0.14, isToucan ? 0.72 : isHum ? 0.62 : 0.36, isToucan ? 0.26 : 0.14, 0, 1.82, 0.98 + (isToucan ? 0.16 : 0), Math.PI * 0.55, 0, 0);
    // Asas abertas de cristal
    addPart(g, geo.box, accent, wingSpan, 0.1, 0.58, -wingSpan * 0.58, 1.72, 0.05, 0.1, -0.18, 0.34);
    addPart(g, geo.box, accent, wingSpan, 0.1, 0.58, wingSpan * 0.58, 1.72, 0.05, 0.1, 0.18, -0.34);
    // Cauda plumada
    addPart(g, geo.box, accent, 0.48, 0.08, isPhoenix ? 1.25 : 0.78, 0, 1.35, -0.88, -0.3, 0, 0);
    if (isPhoenix) {
      addPart(g, geo.oct, accent, 0.36, 0.65, 0.36, 0, 2.24, 0.52);
      addPart(g, geo.box, mat, 0.32, 0.08, 1.45, -0.35, 1.22, -1.05, -0.35, -0.2, 0);
      addPart(g, geo.box, mat, 0.32, 0.08, 1.45, 0.35, 1.22, -1.05, -0.35, 0.2, 0);
    }
  }

  return g;
}

// ---- Classe principal Vidro531
export class Vidro531 {
  constructor(G) {
    this.G = G;
    this.isNeon = typeof document !== 'undefined' && /neon/i.test(document.title || '');
    this.storeKey = (this.isNeon ? 'nd' : 'mbd') + '-vidro531-v1';
    this.supercarName = this.isNeon ? 'Nexus Prisma GT' : 'Solara Cristal GT';
    this.menuOpen = false;
    this.filterMode = 'all';
    this.state = this._loadState();

    this.items = [];
    this.shards = [];
    this.shardMesh = null;
    this.auraGroup = null;
    this.crystalCar = null;
    this.trailParts = [];
    this.trailMesh = null;
    this.trailT = 0;

    this.stats = {
      brokenThisSession: 0,
      glassSoundsPlayed: 0,
      animalSoundsPlayed: 0,
      lastAnimalSound: '',
      shardsSpawned: 0,
      hornBlasts: 0,
      crystalCarSpawns: 0,
    };

    this._audioCtx = null;
    this._matCache = new Map();
    this._dummy = new THREE.Object3D();
    this._tmpCol = new THREE.Color();
    this._toastTimer = null;

    this._buildItems();
    this._buildShards();
    this._buildCrystalTrail();
    this._buildAura();
    this._injectStyles();
    this._buildUI();
    this._hookPhone();
    this._hookMap();
    this._hookKeys();

    G.vidro531 = this;
  }

  // ---- Estado persistente com checksum FNV-1a anti-adulteração
  _defaultState(tamperRejected = false) {
    return {
      v: 1,
      collected: [],
      rewardsClaimed: [],
      auraOn: false,
      trophy: false,
      tamperRejected,
    };
  }

  _sign(st) {
    const payload = JSON.stringify({
      v: st.v,
      collected: st.collected,
      rewardsClaimed: st.rewardsClaimed,
      auraOn: !!st.auraOn,
      trophy: !!st.trophy,
    });
    return fnv1a(payload + '|vidro531|' + this.storeKey);
  }

  _loadState() {
    try {
      const raw = localStorage.getItem(this.storeKey);
      if (!raw) return this._defaultState(false);
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.collected) || !Array.isArray(parsed.rewardsClaimed)) {
        return this._defaultState(true);
      }
      const validIds = new Set(GLASS_ANIMALS.map(a => a.id));
      const cleanCollected = [...new Set(parsed.collected.filter(id => validIds.has(id)))];
      const cleanRewards = [...new Set(parsed.rewardsClaimed.filter(n => n === 10 || n === 20 || n === 30))];
      const candidate = {
        v: 1,
        collected: cleanCollected,
        rewardsClaimed: cleanRewards,
        auraOn: !!parsed.auraOn,
        trophy: !!parsed.trophy,
      };
      if (parsed.sig !== this._sign(candidate)) {
        return this._defaultState(true);
      }
      return { ...candidate, tamperRejected: false };
    } catch (_) {
      return this._defaultState(true);
    }
  }

  _saveState() {
    try {
      const payload = {
        v: 1,
        collected: this.state.collected,
        rewardsClaimed: this.state.rewardsClaimed,
        auraOn: !!this.state.auraOn,
        trophy: !!this.state.trophy,
      };
      const sig = this._sign(payload);
      localStorage.setItem(this.storeKey, JSON.stringify({ ...payload, sig }));
    } catch (_) { /* ignore storage quota */ }
  }

  getProgress() {
    const collected = this.state.collected.length;
    const total = GLASS_ANIMALS.length;
    return {
      collected,
      remaining: Math.max(0, total - collected),
      total,
      hornUnlocked: collected >= 10 || this.state.rewardsClaimed.includes(10),
      auraUnlocked: collected >= 20 || this.state.rewardsClaimed.includes(20),
      supercarUnlocked: collected >= 30 || this.state.rewardsClaimed.includes(30),
      auraOn: !!this.state.auraOn,
      trophy: !!this.state.trophy,
      tamperRejected: !!this.state.tamperRejected,
    };
  }

  // ---- Garante posição aberta e acessível de carro (nunca dentro de prédios ou água)
  _findFreeSpot(x, z) {
    const isFree = (px, pz) => {
      if (!drivable(px, pz)) return false;
      const probe = { x: px, z: pz };
      collide(probe, 2.1, false, surfaceY(px, pz));
      return Math.hypot(probe.x - px, probe.z - pz) < 0.35;
    };
    if (isFree(x, z)) return { x, z };
    for (const r of [4, 8, 12, 16, 22, 30]) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const nx = Math.round(x + Math.cos(a) * r);
        const nz = Math.round(z + Math.sin(a) * r);
        if (isFree(nx, nz)) return { x: nx, z: nz };
      }
    }
    return { x, z };
  }

  _getCrystalMat(hex, isAccent = false) {
    const key = hex + (isAccent ? '_a' : '_m');
    if (this._matCache.has(key)) return this._matCache.get(key);
    const low = this.G.Q && this.G.Q.level === 'low';
    const mat = low
      ? new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: isAccent ? 0.55 : 0.32,
          roughness: 0.08,
          metalness: 0.35,
          transparent: true,
          opacity: isAccent ? 0.86 : 0.72,
        })
      : new THREE.MeshPhysicalMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: isAccent ? 0.45 : 0.25,
          roughness: 0.06,
          metalness: 0.12,
          clearcoat: 1,
          clearcoatRoughness: 0.05,
          transparent: true,
          opacity: isAccent ? 0.84 : 0.68,
        });
    this._matCache.set(key, mat);
    return mat;
  }

  _buildItems() {
    const scene = this.G.scene;
    const geo = sharedGeo();
    const pedMat = new THREE.MeshStandardMaterial({
      color: this.isNeon ? 0x1e1b4b : 0xe0f2fe,
      emissive: this.isNeon ? 0x00f5ff : 0x38bdf8,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.6,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: this.isNeon ? 0x00f5ff : 0x7dd3fc,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
      toneMapped: false,
    });

    const collectedSet = new Set(this.state.collected);
    this.root = new THREE.Group();
    this.root.name = 'vidro531_root';
    scene.add(this.root);

    for (let i = 0; i < GLASS_ANIMALS.length; i++) {
      const def = GLASS_ANIMALS[i];
      const pos = this._findFreeSpot(def.x, def.z);
      const y = surfaceY(pos.x, pos.z);
      const hex = this.isNeon ? def.neonHue : def.hue;
      const mat = this._getCrystalMat(hex, false);
      const accent = this._getCrystalMat(0xffffff, true);

      const holder = new THREE.Group();
      holder.position.set(pos.x, y, pos.z);

      const ped = new THREE.Mesh(geo.pedestal, pedMat);
      ped.position.y = 0.14;
      holder.add(ped);

      const ring = new THREE.Mesh(geo.ring, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.06;
      holder.add(ring);

      const fig = buildAnimalSculpture(def, mat, accent);
      fig.position.y = 0.28;
      fig.scale.setScalar(1.08);
      holder.add(fig);

      const collected = collectedSet.has(def.id);
      holder.visible = !collected;
      this.root.add(holder);

      this.items.push({
        idx: i,
        def,
        x: pos.x,
        y,
        z: pos.z,
        hex,
        holder,
        fig,
        ring,
        collected,
        phase: i * 0.71,
      });
    }
  }

  // ---- Sistema de estilhaços 3D de vidro (InstancedMesh reaproveitado, 36+ cacos por impacto)
  _buildShards() {
    const geo = sharedGeo().shard;
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x7dd3fc,
      emissiveIntensity: 0.65,
      roughness: 0.08,
      metalness: 0.35,
      transparent: true,
      opacity: 0.88,
    });
    const max = 144;
    this.shardMesh = new THREE.InstancedMesh(geo, mat, max);
    this.shardMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.shardMesh.frustumCulled = false;
    this.shardMesh.count = 0;
    this.G.scene.add(this.shardMesh);
  }

  _spawnShards(x, y, z, hex, count = 36) {
    const col = this._tmpCol.setHex(hex);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 3.2 + Math.random() * 8.5;
      const vy = 3.5 + Math.random() * 6.8;
      this.shards.push({
        x: x + (Math.random() - 0.5) * 1.1,
        y: y + 0.5 + Math.random() * 1.4,
        z: z + (Math.random() - 0.5) * 1.1,
        vx: Math.cos(a) * spd,
        vy,
        vz: Math.sin(a) * spd,
        rx: Math.random() * 6,
        ry: Math.random() * 6,
        rz: Math.random() * 6,
        vrx: (Math.random() - 0.5) * 14,
        vry: (Math.random() - 0.5) * 14,
        vrz: (Math.random() - 0.5) * 14,
        scale: 0.55 + Math.random() * 0.95,
        life: 2.6 + Math.random() * 1.1,
        maxLife: 3.4,
        groundY: y + 0.08,
        r: col.r, g: col.g, b: col.b,
      });
    }
    if (this.shards.length > 144) this.shards.splice(0, this.shards.length - 144);
    this.stats.shardsSpawned += count;
  }

  // ---- Rastro cristalino para o Supercarro Exclusivo de Cristal
  _buildCrystalTrail() {
    const geo = sharedGeo().oct;
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
      toneMapped: false,
    });
    this.trailMesh = new THREE.InstancedMesh(geo, mat, 72);
    this.trailMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.trailMesh.frustumCulled = false;
    this.trailMesh.count = 0;
    this.G.scene.add(this.trailMesh);
  }

  // ---- Aura Prismática de Cristal (Prêmio 20/30)
  _buildAura() {
    const geo = sharedGeo();
    this.auraGroup = new THREE.Group();
    this.auraGroup.visible = false;
    const ringMat = new THREE.MeshBasicMaterial({
      color: this.isNeon ? 0x00f5ff : 0x7dd3fc,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.4, 2.95, 32), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.16;
    this.auraGroup.add(ring);
    this._auraRingMat = ringMat;

    this._auraGems = [];
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(
        geo.oct,
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, toneMapped: false })
      );
      m.scale.setScalar(0.32);
      this.auraGroup.add(m);
      this._auraGems.push(m);
    }
    this.G.scene.add(this.auraGroup);
  }

  // ---- Síntese WebAudio: vidro estilhaçando + som característico de cada um dos 30 animais
  _getAudioCtx() {
    if (this._audioCtx) {
      if (this._audioCtx.state === 'suspended') this._audioCtx.resume().catch(() => {});
      return this._audioCtx;
    }
    const existing = this.G.audio && (this.G.audio.ctx || this.G.audio.ac);
    if (existing) {
      this._audioCtx = existing;
      if (existing.state === 'suspended') existing.resume().catch(() => {});
      return existing;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      this._audioCtx = new AC();
      if (this._audioCtx.state === 'suspended') this._audioCtx.resume().catch(() => {});
      return this._audioCtx;
    } catch (_) {
      return null;
    }
  }

  _playGlassShatter() {
    this.stats.glassSoundsPlayed++;
    const ctx = this._getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1) Estalo inicial de impacto (ruído branco filtrado agudo)
    try {
      const len = Math.floor(ctx.sampleRate * 0.14);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = 'highpass';
      filt.frequency.value = 2400;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      src.connect(filt);
      filt.connect(g);
      g.connect(ctx.destination);
      src.start(now);
    } catch (_) {}

    // 2) Cascata de 9 tilintares cristalinos
    const freqs = [2150, 2790, 3340, 4120, 4890, 5620, 3080, 6240, 3780];
    for (let i = 0; i < freqs.length; i++) {
      try {
        const t0 = now + i * 0.024 + Math.random() * 0.015;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = i % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freqs[i] * (0.94 + Math.random() * 0.12), t0);
        osc.frequency.exponentialRampToValueAtTime(freqs[i] * 0.72, t0 + 0.22);
        g.gain.setValueAtTime(0.09, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.25);
      } catch (_) {}
    }
  }

  playAnimalSound(animalOrId) {
    const def = typeof animalOrId === 'string'
      ? GLASS_ANIMALS.find(a => a.id === animalOrId) || GLASS_ANIMALS[0]
      : (animalOrId || GLASS_ANIMALS[0]);
    this.stats.animalSoundsPlayed++;
    this.stats.lastAnimalSound = def.id;

    const ctx = this._getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime + 0.05;

    const tone = (type, f0, f1, dur, delay = 0, vol = 0.2, lpf = 0) => {
      try {
        const t0 = now + delay;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(Math.max(30, f0), t0);
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.03, dur * 0.2));
        g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
        if (lpf > 0) {
          const fl = ctx.createBiquadFilter();
          fl.type = 'lowpass';
          fl.frequency.value = lpf;
          osc.connect(fl);
          fl.connect(g);
        } else {
          osc.connect(g);
        }
        g.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + dur + 0.02);
      } catch (_) {}
    };

    const id = def.id;
    if (id === 'vaca') {
      tone('sawtooth', 148, 102, 0.72, 0, 0.18, 420);
      tone('triangle', 296, 204, 0.68, 0.02, 0.1, 600);
    } else if (id === 'cavalo') {
      for (let i = 0; i < 6; i++) tone('sawtooth', 920 - i * 80, 620 - i * 65, 0.09, i * 0.075, 0.14, 1800);
    } else if (id === 'cachorro') {
      tone('sawtooth', 320, 145, 0.14, 0, 0.22, 950);
      tone('sawtooth', 350, 155, 0.16, 0.18, 0.22, 950);
    } else if (id === 'macaco') {
      for (let i = 0; i < 4; i++) tone('triangle', 620 + i * 110, 1380 + i * 90, 0.1, i * 0.11, 0.18);
    } else if (id === 'gato') {
      tone('triangle', 540, 790, 0.22, 0, 0.18, 1900);
      tone('triangle', 790, 420, 0.34, 0.2, 0.16, 1500);
    } else if (id === 'leao' || id === 'tigre' || id === 'urso' || id === 'pantera') {
      const base = id === 'urso' ? 78 : id === 'leao' ? 105 : id === 'tigre' ? 132 : 185;
      tone('sawtooth', base * 1.25, base * 0.65, 0.62, 0, 0.22, 520);
      tone('square', base * 0.8, base * 0.5, 0.55, 0.04, 0.11, 380);
    } else if (id === 'elefante') {
      tone('sawtooth', 310, 760, 0.24, 0, 0.2, 2200);
      tone('sawtooth', 760, 460, 0.42, 0.22, 0.18, 1800);
    } else if (id === 'aguia' || id === 'falcao') {
      const f = id === 'aguia' ? 2550 : 3050;
      tone('sine', f, f * 0.56, 0.34, 0, 0.17);
      tone('triangle', f * 0.92, f * 0.52, 0.26, 0.22, 0.14);
    } else if (id === 'arara' || id === 'tucano') {
      tone('sawtooth', 1120, 760, 0.14, 0, 0.16, 2200);
      tone('sawtooth', 1360, 880, 0.18, 0.17, 0.16, 2400);
    } else if (id === 'coruja') {
      tone('sine', 430, 390, 0.18, 0, 0.2);
      tone('sine', 410, 330, 0.44, 0.22, 0.2);
    } else if (id === 'golfinho') {
      for (let i = 0; i < 4; i++) tone('sine', 3200, 1800, 0.03, i * 0.045, 0.14);
      tone('sine', 2200, 4200, 0.26, 0.2, 0.16);
    } else if (id === 'tubarao') {
      tone('sawtooth', 110, 52, 0.45, 0, 0.22, 320);
      tone('triangle', 220, 85, 0.16, 0.28, 0.18, 600);
    } else if (id === 'tartaruga') {
      tone('sine', 380, 620, 0.12, 0, 0.18);
      tone('sine', 520, 840, 0.16, 0.14, 0.16);
    } else if (id === 'flamingo' || id === 'garca' || id === 'cisne') {
      const f = id === 'cisne' ? 680 : id === 'garca' ? 540 : 480;
      tone('sawtooth', f, f * 0.78, 0.26, 0, 0.15, 1300);
      tone('triangle', f * 1.15, f * 0.85, 0.24, 0.24, 0.14, 1400);
    } else if (id === 'lobo') {
      tone('sine', 350, 590, 0.34, 0, 0.2);
      tone('sine', 590, 310, 0.48, 0.32, 0.18);
    } else if (id === 'girafa' || id === 'cervo' || id === 'rinoceronte') {
      const f = id === 'cervo' ? 560 : id === 'girafa' ? 190 : 120;
      tone('sawtooth', f, f * (id === 'cervo' ? 1.55 : 0.72), 0.42, 0, 0.18, 950);
    } else if (id === 'pinguim') {
      tone('square', 640, 880, 0.1, 0, 0.12, 1600);
      tone('square', 720, 520, 0.16, 0.12, 0.12, 1400);
    } else if (id === 'beija_flor') {
      tone('sine', 3600, 4700, 0.09, 0, 0.14);
      tone('sine', 4200, 5100, 0.11, 0.1, 0.14);
    } else if (id === 'pavao') {
      tone('sawtooth', 980, 620, 0.34, 0, 0.16, 2100);
      tone('sawtooth', 920, 560, 0.28, 0.34, 0.14, 1800);
    } else if (id === 'raposa') {
      tone('triangle', 780, 1280, 0.12, 0, 0.18);
      tone('triangle', 840, 1340, 0.14, 0.15, 0.18);
    } else {
      // Fênix Solar: acorde cristalino solar + canto majestoso
      tone('sine', 1046, 2093, 0.45, 0, 0.16);
      tone('triangle', 1318, 2637, 0.5, 0.08, 0.13);
      tone('sine', 1568, 3136, 0.55, 0.16, 0.12);
    }
  }

  // ---- Quebrar / coletar um animal de vidro
  collectItem(itemOrId) {
    const item = typeof itemOrId === 'string'
      ? this.items.find(it => it.def.id === itemOrId)
      : itemOrId;
    if (!item || item.collected) return false;

    item.collected = true;
    item.holder.visible = false;
    if (!this.state.collected.includes(item.def.id)) {
      this.state.collected.push(item.def.id);
    }

    this.stats.brokenThisSession++;
    this._spawnShards(item.x, item.y, item.z, item.hex, 36);
    this._playGlassShatter();
    this.playAnimalSound(item.def);

    if (this.G.addMoney) this.G.addMoney(REWARD_PER_ANIMAL);

    const prog = this.getProgress();
    const remainTxt = prog.remaining === 0 ? 'COMPLETOU TODOS OS 30!' : ('Faltam ' + prog.remaining);
    this._showToast(
      '💎 ' + item.def.emoji + ' ' + item.def.name + ' de Vidro! ' +
      prog.collected + '/30 · ' + remainTxt + ' · +$' + REWARD_PER_ANIMAL
    );

    this._checkMilestones(prog.collected);
    this._saveState();
    if (this.G.saveNow) this.G.saveNow();
    if (this.menuOpen) this._renderMenu();
    this._updateQuickHud();
    return true;
  }

  _checkMilestones(count) {
    for (const ms of MILESTONES) {
      if (count >= ms.count && !this.state.rewardsClaimed.includes(ms.count)) {
        this.state.rewardsClaimed.push(ms.count);
        if (this.G.addMoney) this.G.addMoney(ms.cash);

        const title = (this.isNeon && ms.neonTitle) ? ms.neonTitle : ms.title;
        if (ms.count === 20) this.state.auraOn = true;
        if (ms.count === 30) this.state.trophy = true;

        // Integração com o sistema de Fama nas Redes Sociais (G.fama529)
        if (this.G.fama529 && typeof this.G.fama529.recordRace === 'function') {
          try {
            this.G.fama529.recordRace({
              category: 'street',
              name: ms.count === 30
                ? ('Mestre dos 30 Cristais · ' + this.supercarName)
                : ('Marco ' + ms.count + '/30 Animais de Vidro · ' + title),
              place: 1,
              medal: ms.count === 30 ? 'gold' : ms.count === 20 ? 'silver' : 'bronze',
              score: ms.count * 1000,
              vehicleLabel: ms.count === 30 ? this.supercarName : 'Caçador de Cristais',
            });
          } catch (_) {}
        }

        this._showToast(
          '🏆 PRÊMIO ' + ms.count + '/30 DESBLOQUEADO! ' + ms.icon + ' ' + title +
          ' · +$' + ms.cash.toLocaleString('pt-BR'),
          4600
        );
      }
    }
  }

  // ---- Prêmio 10/30: Buzina Selvagem de Cristal
  triggerWildHorn() {
    const prog = this.getProgress();
    if (!prog.hornUnlocked) {
      this._showToast('🔒 Colete 10/30 animais de vidro para liberar a Buzina Selvagem!', 2600);
      return false;
    }
    const pool = this.state.collected.length
      ? this.state.collected
      : GLASS_ANIMALS.map(a => a.id);
    const pickId = pool[Math.floor(Math.random() * pool.length)];
    const def = GLASS_ANIMALS.find(a => a.id === pickId) || GLASS_ANIMALS[0];
    this.stats.hornBlasts++;
    this.playAnimalSound(def);

    const pos = this._getPlayerPos();
    this._spawnShards(pos.x, pos.y + 0.6, pos.z, this.isNeon ? def.neonHue : def.hue, 12);
    this._showToast('📯 Buzina Selvagem: ' + def.emoji + ' ' + def.name + '!', 2000);
    return true;
  }

  // ---- Prêmio 20/30: Aura Prismática de Cristal
  toggleAura(forceState) {
    const prog = this.getProgress();
    if (!prog.auraUnlocked) {
      this._showToast('🔒 Colete 20/30 animais de vidro para liberar a Aura Prismática!', 2600);
      return false;
    }
    this.state.auraOn = typeof forceState === 'boolean' ? forceState : !this.state.auraOn;
    this._saveState();
    this._showToast(
      this.state.auraOn ? '✨ Aura Prismática de Cristal ATIVADA!' : '✨ Aura Prismática desativada',
      2200
    );
    if (this.menuOpen) this._renderMenu();
    return this.state.auraOn;
  }

  // ---- Prêmio 30/30: Invocar Supercarro Exclusivo de Cristal (Solara Cristal GT / Nexus Prisma GT)
  spawnCrystalSupercar() {
    const prog = this.getProgress();
    if (!prog.supercarUnlocked) {
      this._showToast('🔒 Colete todos os 30 animais de vidro para liberar o ' + this.supercarName + '!', 2800);
      return null;
    }
    const G = this.G;
    const pl = G.player;
    const basePos = this._getPlayerPos();
    const h = pl.vehicle ? pl.vehicle.h : (pl.h || 0);
    const sp = this._findFreeSpot(basePos.x + Math.cos(h) * 4, basePos.z - Math.sin(h) * 4);

    if (!this.crystalCar || !G.vehicles.includes(this.crystalCar)) {
      const crystalHex = this.isNeon ? 0x00f5ff : 0x7dd3fc;
      const v = new Vehicle('rc_hyper', G.scene, G.Q, crystalHex, {
        paint: crystalHex,
        glow: this.isNeon ? 0xff2a85 : 0x38bdf8,
        spoiler: 2,
        kit: true,
        rim: 0xffffff,
      });
      v.spec = { ...v.spec, name: this.supercarName, max: 80, acc: 21, grip: 9.2 };
      v.sigName = this.supercarName;
      v.isCrystalGT = true;

      // Acabamento translúcido prismático de cristal na carroceria
      const crystalMat = this._getCrystalMat(crystalHex, false);
      v.body.traverse((obj) => {
        if (obj.isMesh && obj.material && obj.material.color) {
          const c = obj.material.color;
          // Troca apenas a lataria/pintura principal, mantendo pneus e detalhes escuros nítidos
          if (c.r + c.g + c.b > 0.35 && obj.material !== crystalMat) {
            obj.material = crystalMat;
          }
        }
      });

      // Cristais prismáticos decorativos discretos no teto/aerofólio
      const gem = new THREE.Mesh(sharedGeo().oct, this._getCrystalMat(0xffffff, true));
      gem.scale.set(0.28, 0.22, 0.65);
      gem.position.set(0, 1.24, -0.35);
      v.body.add(gem);

      G.vehicles.push(v);
      this.crystalCar = v;
    }

    this.crystalCar.place(sp.x, sp.z, h);
    this.crystalCar.vx = 0;
    this.crystalCar.vz = 0;
    this.crystalCar.vf = 0;
    this.crystalCar.parked = false;

    if (G.enterCar) G.enterCar(this.crystalCar);
    else if (G.enterVehicle) G.enterVehicle(this.crystalCar);

    this.stats.crystalCarSpawns++;
    this._spawnShards(sp.x, surfaceY(sp.x, sp.z) + 0.6, sp.z, this.isNeon ? 0x00f5ff : 0x7dd3fc, 24);
    this._showToast('🏎️ ' + this.supercarName + ' invocado! Acelere no cristal!', 3200);
    this.closeMenu();
    return this.crystalCar;
  }

  // ---- GPS para um animal específico ou o mais próximo faltante
  setGpsToAnimal(id) {
    let target = null;
    if (id) {
      target = this.items.find(it => it.def.id === id);
    } else {
      const pos = this._getPlayerPos();
      let bestD = Infinity;
      for (const it of this.items) {
        if (it.collected) continue;
        const d = Math.hypot(it.x - pos.x, it.z - pos.z);
        if (d < bestD) { bestD = d; target = it; }
      }
    }
    if (!target) {
      this._showToast('🏆 Você já coletou todos os 30 animais de vidro!', 2600);
      return null;
    }
    const ui = this.G.ui;
    if (ui) {
      ui.waypoint = [target.x, target.z];
      if (this.G.setRoute && (!this.G.missions || !this.G.missions.active)) {
        this.G.setRoute([target.x, target.z]);
      }
      if (ui.drawBig) ui.drawBig();
    }
    this._showToast('📍 GPS: ' + target.def.emoji + ' ' + target.def.name + ' (' + target.def.zone + ')', 2600);
    this.closeMenu();
    return target;
  }

  _getPlayerPos() {
    const G = this.G;
    const mt = G.nov && G.nov.get && G.nov.get('monster530');
    if (mt && mt.activeTruck) {
      return { x: mt.activeTruck.x, y: mt.activeTruck.y || 0, z: mt.activeTruck.z, r: 3.4, speed: Math.abs(mt.activeTruck.speed || 0), inVehicle: true };
    }
    const pl = G.player;
    if (pl && pl.vehicle) {
      return { x: pl.vehicle.x, y: pl.vehicle.y || 0, z: pl.vehicle.z, r: 2.9, speed: Math.abs(pl.vehicle.speed || 0), inVehicle: true, veh: pl.vehicle };
    }
    return { x: pl ? pl.x : 0, y: pl ? pl.y : 0, z: pl ? pl.z : 0, r: 1.75, speed: 0, inVehicle: false };
  }

  // ---- Loop de atualização por quadro
  update(dt, t) {
    const safeDt = clamp(dt || 0.016, 0.001, 0.1);
    const pos = this._getPlayerPos();

    // 1) Animação suave + detecção de colisão dos 30 animais de vidro
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      if (it.collected) continue;
      const dx = pos.x - it.x;
      const dz = pos.z - it.z;
      const d2 = dx * dx + dz * dz;

      // Quebra ao passar com o carro, Monster Truck ou a pé!
      const hitR = pos.r + 1.35;
      if (d2 <= hitR * hitR) {
        this.collectItem(it);
        continue;
      }

      // Culling de distância: só renderiza e anima esculturas até 220m (economiza ~280 draw calls em celulares fracos)
      const near = d2 < 220 * 220;
      if (it.holder.visible !== near) it.holder.visible = near;
      if (near) {
        it.fig.rotation.y = t * 1.15 + it.phase;
        it.fig.position.y = 0.32 + Math.sin(t * 2.4 + it.phase) * 0.12;
        const pulse = 1 + Math.sin(t * 3.2 + it.phase) * 0.08;
        it.ring.scale.set(pulse, pulse, 1);
      }
    }

    // 2) Física dos cacos de vidro 3D voando com gravidade e brilho
    if (this.shards.length && this.shardMesh) {
      let alive = 0;
      for (let i = this.shards.length - 1; i >= 0; i--) {
        const sh = this.shards[i];
        sh.life -= safeDt;
        if (sh.life <= 0) {
          this.shards.splice(i, 1);
          continue;
        }
        sh.vy -= 14.5 * safeDt;
        sh.x += sh.vx * safeDt;
        sh.y += sh.vy * safeDt;
        sh.z += sh.vz * safeDt;
        if (sh.y < sh.groundY) {
          sh.y = sh.groundY;
          sh.vy = Math.abs(sh.vy) * 0.34;
          sh.vx *= 0.72;
          sh.vz *= 0.72;
        }
        sh.rx += sh.vrx * safeDt;
        sh.ry += sh.vry * safeDt;
        sh.rz += sh.vrz * safeDt;

        const fade = clamp(sh.life / 0.8, 0, 1);
        this._dummy.position.set(sh.x, sh.y, sh.z);
        this._dummy.rotation.set(sh.rx, sh.ry, sh.rz);
        this._dummy.scale.setScalar(sh.scale * fade);
        this._dummy.updateMatrix();
        this.shardMesh.setMatrixAt(alive, this._dummy.matrix);
        this._tmpCol.setRGB(sh.r, sh.g, sh.b);
        this.shardMesh.setColorAt(alive, this._tmpCol);
        alive++;
      }
      this.shardMesh.count = alive;
      this.shardMesh.instanceMatrix.needsUpdate = true;
      if (this.shardMesh.instanceColor) this.shardMesh.instanceColor.needsUpdate = true;
    } else if (this.shardMesh && this.shardMesh.count !== 0) {
      this.shardMesh.count = 0;
    }

    // 3) Aura Prismática de Cristal ao redor do carro (Prêmio 20/30)
    if (this.auraGroup) {
      const showAura = this.state.auraOn && pos.inVehicle;
      this.auraGroup.visible = showAura;
      if (showAura) {
        this.auraGroup.position.set(pos.x, pos.y + 0.08, pos.z);
        const hue = (t * 0.25) % 1;
        this._auraRingMat.color.setHSL(hue, 0.95, 0.65);
        for (let i = 0; i < this._auraGems.length; i++) {
          const a = t * 2.1 + (i / this._auraGems.length) * Math.PI * 2;
          const g = this._auraGems[i];
          g.position.set(Math.cos(a) * 2.65, 0.55 + Math.sin(t * 3 + i) * 0.25, Math.sin(a) * 2.65);
          g.rotation.y = a * 2;
          g.material.color.setHSL((hue + i * 0.16) % 1, 0.95, 0.72);
        }
      }
    }

    // 4) Rastro prismático de cristal do Solara Cristal GT / Nexus Prisma GT
    if (this.crystalCar && pos.veh === this.crystalCar && pos.speed > 4) {
      this.trailT += safeDt;
      if (this.trailT >= 0.04) {
        this.trailT = 0;
        const h = this.crystalCar.h || 0;
        const bx = this.crystalCar.x - Math.sin(h) * 2.4;
        const bz = this.crystalCar.z - Math.cos(h) * 2.4;
        this.trailParts.push({
          x: bx + (Math.random() - 0.5) * 0.9,
          y: (this.crystalCar.y || 0) + 0.35 + Math.random() * 0.35,
          z: bz + (Math.random() - 0.5) * 0.9,
          life: 0.75,
          hue: (t * 0.4 + Math.random() * 0.2) % 1,
        });
        if (this.trailParts.length > 72) this.trailParts.shift();
      }
    }
    if (this.trailMesh) {
      let tc = 0;
      for (let i = this.trailParts.length - 1; i >= 0; i--) {
        const p = this.trailParts[i];
        p.life -= safeDt;
        if (p.life <= 0) { this.trailParts.splice(i, 1); continue; }
        p.y += safeDt * 0.6;
        this._dummy.position.set(p.x, p.y, p.z);
        this._dummy.rotation.set(t * 3, t * 2, 0);
        this._dummy.scale.setScalar(0.28 * (p.life / 0.75));
        this._dummy.updateMatrix();
        this.trailMesh.setMatrixAt(tc, this._dummy.matrix);
        this._tmpCol.setHSL(p.hue, 0.95, 0.72);
        this.trailMesh.setColorAt(tc, this._tmpCol);
        tc++;
      }
      this.trailMesh.count = tc;
      if (tc > 0) {
        this.trailMesh.instanceMatrix.needsUpdate = true;
        if (this.trailMesh.instanceColor) this.trailMesh.instanceColor.needsUpdate = true;
      }
    }

    // 5) Botão rápido da Buzina Selvagem enquanto dirige (quando 10/30 desbloqueado)
    this._updateQuickHud(pos.inVehicle);
  }

  // ---- Marcadores brilhantes no Mapa Grande e no Minimapa (ocultando os já coletados!)
  _hookMap() {
    const ui = this.G.ui;
    if (!ui || ui._vidro531MapHooked) return;
    ui._vidro531MapHooked = true;

    const drawDiamond = (ctx, px, pz, r, col) => {
      ctx.save();
      ctx.translate(px, pz);
      ctx.fillStyle = col;
      ctx.strokeStyle = '#05101a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.25);
      ctx.lineTo(r, 0);
      ctx.lineTo(0, r * 1.25);
      ctx.lineTo(-r, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    // 1) Mapa completo da cidade (drawBig -> blips)
    if (typeof ui.blips === 'function') {
      const origBlips = ui.blips.bind(ui);
      ui.blips = (ctx, X, Z, scale, mini) => {
        origBlips(ctx, X, Z, scale, mini);
        const col = this.isNeon ? '#00f5ff' : '#38bdf8';
        for (let i = 0; i < this.items.length; i++) {
          const it = this.items[i];
          if (it.collected) continue;
          drawDiamond(ctx, X(it.x), Z(it.z), mini ? 4.2 : 5.6, col);
        }
        // Selo de contagem no topo do mapa grande
        if (!mini) {
          const prog = this.getProgress();
          ctx.save();
          ctx.fillStyle = 'rgba(6, 16, 30, 0.84)';
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect ? ctx.roundRect(12, 12, 232, 28, 8) : ctx.rect(12, 12, 232, 28);
          ctx.fill();
          ctx.stroke();
          ctx.font = 'bold 13px sans-serif';
          ctx.fillStyle = '#e0f2fe';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText('💎 Vidro: ' + prog.collected + '/30 · Faltam ' + prog.remaining, 22, 26);
          ctx.restore();
        }
      };
    }

    // 2) Minimapa em tempo real (drawMini)
    if (typeof ui.drawMini === 'function') {
      const origMini = ui.drawMini.bind(ui);
      ui.drawMini = (cam) => {
        origMini(cam);
        const G = this.G;
        const c = ui.mctx;
        const W = ui.mini.width;
        const H = ui.mini.height;
        const pl = G.player;
        if (!c || !pl) return;
        const sp = pl.vehicle ? pl.vehicle.speed : 0;
        const zoom = (W / 220) * (1.25 - Math.min(0.55, sp / 80)) * (G.miniZoom || 1);
        const cs = Math.cos(G.camYaw + Math.PI);
        const sn = Math.sin(G.camYaw + Math.PI);
        const S = W / 220;
        const col = this.isNeon ? '#00f5ff' : '#38bdf8';

        for (let i = 0; i < this.items.length; i++) {
          const it = this.items[i];
          if (it.collected) continue;
          const dx = (it.x - pl.x) * MAPSCALE * zoom;
          const dz = (it.z - pl.z) * MAPSCALE * zoom;
          const sx = dx * cs - dz * sn;
          const sz = dx * sn + dz * cs;
          const px = W / 2 + sx;
          const pz = H * 0.62 + sz;
          if (px >= 8 && px <= W - 8 && pz >= 8 && pz <= H - 8) {
            drawDiamond(c, px, pz, 4.2 * S, col);
          }
        }
      };
    }
  }

  // ---- App no celular do jogo (💎 30 Animais de Vidro)
  _hookPhone() {
    const ui = this.G.ui;
    if (!ui || ui._vidro531PhoneHooked) return;
    ui._vidro531PhoneHooked = true;

    const origHome = ui.phoneHome.bind(ui);
    ui.phoneHome = () => {
      origHome();
      const apps = document.querySelector('#phBody .apps');
      if (!apps || apps.querySelector('[data-p="vidro531"]')) return;
      const btn = document.createElement('button');
      btn.className = 'app';
      btn.dataset.p = 'vidro531';
      const ic = document.createElement('i');
      ic.style.background = this.isNeon
        ? 'linear-gradient(135deg,#00f5ff,#8338ec)'
        : 'linear-gradient(135deg,#38bdf8,#818cf8)';
      ic.textContent = '💎';
      btn.appendChild(ic);
      btn.appendChild(document.createTextNode('30 Animais de Vidro'));
      btn.onclick = () => {
        if (ui.closePhone) ui.closePhone();
        this.openMenu();
      };
      apps.insertBefore(btn, apps.firstChild);
    };

    const origPage = ui.phonePage.bind(ui);
    ui.phonePage = (p) => {
      if (p === 'vidro531') {
        if (ui.closePhone) ui.closePhone();
        this.openMenu();
        return;
      }
      origPage(p);
    };
  }

  // ---- UI (100% DOM API — zero innerHTML)
  _injectStyles() {
    if (document.getElementById('vidro531-css')) return;
    const accent = this.isNeon ? '#00f5ff' : '#38bdf8';
    const accent2 = this.isNeon ? '#ff2a85' : '#818cf8';
    const st = document.createElement('style');
    st.id = 'vidro531-css';
    st.textContent =
      '#vidro531Toast{position:fixed;top:108px;left:50%;transform:translateX(-50%);z-index:95;max-width:min(92vw,520px);padding:9px 16px;border-radius:999px;background:rgba(8,18,34,.92);border:1.5px solid ' + accent + ';color:#f0f9ff;font:700 13px/1.3 system-ui,sans-serif;text-align:center;box-shadow:0 8px 28px rgba(0,0,0,.45);pointer-events:none;transition:opacity .25s}' +
      '#vidro531Toast[hidden]{display:none}' +
      '#vidro531HornBtn{position:fixed;left:14px;bottom:148px;z-index:55;padding:7px 12px;border-radius:999px;border:1.5px solid ' + accent + ';background:rgba(8,20,38,.86);color:#e0f2fe;font:700 12px/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.35)}' +
      '#vidro531HornBtn[hidden]{display:none}' +
      '#vidro531Modal{position:fixed;inset:0;z-index:92;background:rgba(3,9,20,.78);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:10px;box-sizing:border-box}' +
      '#vidro531Modal[hidden]{display:none}' +
      '.v531Card{width:min(640px,96vw);max-height:min(88vh,680px);display:flex;flex-direction:column;background:linear-gradient(160deg,#081529,#0f172a);border:1.5px solid ' + accent + ';border-radius:16px;color:#f8fafc;font-family:system-ui,sans-serif;overflow:hidden;box-shadow:0 18px 48px rgba(0,0,0,.6)}' +
      '.v531Head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px;border-bottom:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04)}' +
      '.v531Title{font-size:16px;font-weight:800;display:flex;align-items:center;gap:6px}' +
      '.v531Close{background:rgba(255,255,255,.12);border:0;color:#fff;width:32px;height:32px;border-radius:8px;font-size:16px;cursor:pointer}' +
      '.v531Body{padding:12px 14px;overflow-y:auto;display:flex;flex-direction:column;gap:10px}' +
      '.v531ProgBox{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:10px 12px}' +
      '.v531ProgRow{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px;font-weight:700;margin-bottom:6px;flex-wrap:wrap}' +
      '.v531Bar{height:9px;border-radius:999px;background:rgba(255,255,255,.12);overflow:hidden}' +
      '.v531Fill{height:100%;background:linear-gradient(90deg,' + accent + ',' + accent2 + ');transition:width .25s}' +
      '.v531Actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}' +
      '.v531Btn{border:0;border-radius:9px;padding:7px 11px;font:700 12px/1.1 system-ui,sans-serif;cursor:pointer;background:rgba(255,255,255,.12);color:#f8fafc}' +
      '.v531Btn.pri{background:linear-gradient(135deg,' + accent + ',' + accent2 + ');color:#04101f}' +
      '.v531Btn.on{outline:2px solid ' + accent + ';background:rgba(56,189,248,.22)}' +
      '.v531RewGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:8px}' +
      '.v531Rew{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:11px;padding:9px 10px;display:flex;flex-direction:column;gap:4px}' +
      '.v531Rew.done{border-color:' + accent + ';background:rgba(56,189,248,.12)}' +
      '.v531RewTit{font-size:12px;font-weight:800}' +
      '.v531RewDesc{font-size:11px;color:#cbd5e1;line-height:1.3}' +
      '.v531List{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:6px}' +
      '.v531Row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;border-radius:10px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08)}' +
      '.v531Row.got{border-color:rgba(74,222,128,.45);background:rgba(74,222,128,.08)}' +
      '.v531Info{min-width:0;display:flex;flex-direction:column;gap:2px}' +
      '.v531Name{font-size:12.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.v531Zone{font-size:11px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '@media(max-height:460px){.v531Card{max-height:94vh}.v531Head{padding:8px 12px}.v531Body{padding:8px 12px;gap:7px}#vidro531HornBtn{bottom:92px}}';
    document.head.appendChild(st);
  }

  _buildUI() {
    this.toastEl = makeEl('div', null, '');
    this.toastEl.id = 'vidro531Toast';
    this.toastEl.hidden = true;
    document.body.appendChild(this.toastEl);

    this.hornBtn = makeEl('button', null, '📯 Buzina Cristal');
    this.hornBtn.id = 'vidro531HornBtn';
    this.hornBtn.hidden = true;
    this.hornBtn.onclick = () => this.triggerWildHorn();
    document.body.appendChild(this.hornBtn);

    this.modalEl = makeEl('div', null);
    this.modalEl.id = 'vidro531Modal';
    this.modalEl.hidden = true;
    this.modalEl.onclick = (e) => { if (e.target === this.modalEl) this.closeMenu(); };
    document.body.appendChild(this.modalEl);
  }

  _updateQuickHud(inVehicle) {
    if (!this.hornBtn) return;
    const prog = this.getProgress();
    const show = prog.hornUnlocked && !this.menuOpen && (inVehicle !== undefined ? inVehicle : this._getPlayerPos().inVehicle);
    this.hornBtn.hidden = !show;
  }

  _showToast(msg, ms = 4500) {
    if (!this.toastEl) return;
    this.toastEl.textContent = String(msg);
    this.toastEl.hidden = false;
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => { if (this.toastEl) this.toastEl.hidden = true; }, ms);
  }

  openMenu() {
    this.menuOpen = true;
    this._renderMenu();
    if (this.modalEl) this.modalEl.hidden = false;
    this._updateQuickHud(false);
  }

  closeMenu() {
    this.menuOpen = false;
    if (this.modalEl) this.modalEl.hidden = true;
    this._updateQuickHud();
  }

  _renderMenu() {
    if (!this.modalEl) return;
    while (this.modalEl.firstChild) this.modalEl.removeChild(this.modalEl.firstChild);

    const prog = this.getProgress();
    const card = makeEl('div', 'v531Card');

    const head = makeEl('div', 'v531Head');
    const title = makeEl('div', 'v531Title', '💎 30 Animais e Pássaros de Vidro');
    const close = makeEl('button', 'v531Close', '✕');
    close.setAttribute('aria-label', 'Fechar');
    close.onclick = () => this.closeMenu();
    head.appendChild(title);
    head.appendChild(close);
    card.appendChild(head);

    const body = makeEl('div', 'v531Body');

    // Progresso + GPS Mais Próximo + Filtros
    const pBox = makeEl('div', 'v531ProgBox');
    const pRow = makeEl('div', 'v531ProgRow');
    pRow.appendChild(makeEl('span', null, 'Coletados: ' + prog.collected + '/30'));
    pRow.appendChild(makeEl('span', null, prog.remaining === 0 ? '🏆 Mestre dos 30 Cristais!' : ('Faltam: ' + prog.remaining)));
    pBox.appendChild(pRow);

    const bar = makeEl('div', 'v531Bar');
    const fill = makeEl('div', 'v531Fill');
    fill.style.width = Math.round((prog.collected / prog.total) * 100) + '%';
    bar.appendChild(fill);
    pBox.appendChild(bar);

    const acts = makeEl('div', 'v531Actions');
    const gpsNear = makeEl('button', 'v531Btn pri', '📍 GPS no Mais Próximo');
    gpsNear.dataset.act = 'gps-nearest';
    gpsNear.onclick = () => this.setGpsToAnimal();
    acts.appendChild(gpsNear);

    const filters = [
      ['all', 'Todos (30)'],
      ['left', 'Faltam (' + prog.remaining + ')'],
      ['got', 'Coletados (' + prog.collected + ')'],
    ];
    for (const [fk, flabel] of filters) {
      const fb = makeEl('button', 'v531Btn' + (this.filterMode === fk ? ' on' : ''), flabel);
      fb.onclick = () => { this.filterMode = fk; this._renderMenu(); };
      acts.appendChild(fb);
    }
    pBox.appendChild(acts);
    body.appendChild(pBox);

    // Painel de Prêmios Exclusivos (10 / 20 / 30)
    const rewGrid = makeEl('div', 'v531RewGrid');
    for (const ms of MILESTONES) {
      const unlocked = prog.collected >= ms.count || this.state.rewardsClaimed.includes(ms.count);
      const box = makeEl('div', 'v531Rew' + (unlocked ? ' done' : ''));
      const mTitle = (this.isNeon && ms.neonTitle) ? ms.neonTitle : ms.title;
      box.appendChild(makeEl('div', 'v531RewTit', (unlocked ? '✅ ' : '🔒 ') + ms.count + '/30 · ' + ms.icon + ' ' + mTitle));
      box.appendChild(makeEl('div', 'v531RewDesc', ms.desc));

      if (ms.id === 'horn' && unlocked) {
        const b = makeEl('button', 'v531Btn pri', '📯 Testar Buzina Selvagem');
        b.dataset.act = 'wild-horn';
        b.onclick = () => this.triggerWildHorn();
        box.appendChild(b);
      } else if (ms.id === 'aura' && unlocked) {
        const b = makeEl('button', 'v531Btn pri', prog.auraOn ? '✨ Aura Ativa (Desligar)' : '✨ Ativar Aura Prismática');
        b.dataset.act = 'toggle-aura';
        b.onclick = () => this.toggleAura();
        box.appendChild(b);
      } else if (ms.id === 'supercar' && unlocked) {
        const b = makeEl('button', 'v531Btn pri', '🚗 Invocar ' + this.supercarName);
        b.dataset.act = 'spawn-crystal-gt';
        b.onclick = () => this.spawnCrystalSupercar();
        box.appendChild(b);
      }
      rewGrid.appendChild(box);
    }
    body.appendChild(rewGrid);

    // Lista dos 30 animais
    const list = makeEl('div', 'v531List');
    for (const it of this.items) {
      if (this.filterMode === 'left' && it.collected) continue;
      if (this.filterMode === 'got' && !it.collected) continue;
      const row = makeEl('div', 'v531Row' + (it.collected ? ' got' : ''));
      const info = makeEl('div', 'v531Info');
      info.appendChild(makeEl('div', 'v531Name', it.def.emoji + ' ' + it.def.name + (it.collected ? ' ✅' : ' 💎')));
      info.appendChild(makeEl('div', 'v531Zone', it.def.zone));
      row.appendChild(info);

      if (it.collected) {
        const bSnd = makeEl('button', 'v531Btn', '🔊 Som');
        bSnd.onclick = () => this.playAnimalSound(it.def);
        row.appendChild(bSnd);
      } else {
        const bGps = makeEl('button', 'v531Btn pri', '📍 GPS');
        bGps.onclick = () => this.setGpsToAnimal(it.def.id);
        row.appendChild(bGps);
      }
      list.appendChild(row);
    }
    body.appendChild(list);

    card.appendChild(body);
    this.modalEl.appendChild(card);
  }

  _hookKeys() {
    window.addEventListener('keydown', (e) => {
      if (this.menuOpen && e.code === 'Escape') this.closeMenu();
      if (!this.menuOpen && e.code === 'KeyB' && this.getProgress().hornUnlocked && this._getPlayerPos().inVehicle) {
        this.triggerWildHorn();
      }
    });
  }
}
