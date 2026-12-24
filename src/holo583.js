// holo583.js — 10 hologramas grandes e altos de animais típicos de Miami / Flórida espalhados em pontos estratégicos do mapa.
// Carregado só depois de Jogar via src/t483.js (0 KB no carregamento inicial). Arte 100% procedural (canvas), sem rede,
// sem innerHTML/eval, sem luzes dinâmicas, sem rAF próprio e SEM colisores (o feixe holográfico não bloqueia passagem).
import * as THREE from 'three';
import { surfaceY, WATER_Y } from './world.js';
import { canvasTex } from './util.js';

// animal, nome, região, x, z, altura do holograma (m), giro do conjunto (rad), largura/altura do painel
export const HOLOS583 = [
  { id: 'flamingo', nome: 'Flamingo-rosa', regiao: 'Praia / orla leste', x: 366, z: 60, h: 46, ry: Math.PI / 2, asp: 0.80 },
  { id: 'golfinho', nome: 'Golfinho', regiao: 'Mar, ao lado do Píer da Praia', x: 480, z: -240, h: 40, ry: Math.PI / 2, asp: 1.35 },
  { id: 'peixeboi', nome: 'Peixe-boi (Manatee)', regiao: 'Baía, perto da Marina', x: -140, z: 150, h: 22, ry: Math.PI / 2, asp: 1.45 },
  { id: 'tartaruga', nome: 'Tartaruga-marinha', regiao: 'Praia sul', x: 368, z: 520, h: 18, ry: Math.PI / 2, asp: 1.30 },
  { id: 'pelicano', nome: 'Pelicano', regiao: 'Praia norte', x: 370, z: -420, h: 24, ry: Math.PI / 2, asp: 1.20 },
  { id: 'jacare', nome: 'Jacaré dos Everglades', regiao: 'Glades, perto do Mirante', x: -940, z: -210, h: 20, ry: 0, asp: 2.10 },
  { id: 'iguana', nome: 'Iguana-verde', regiao: 'Orla oeste da ilha, junto à baía', x: 22, z: -225, h: 16, ry: 0, asp: 1.90 },
  { id: 'garca', nome: 'Garça-branca', regiao: 'Entrada da Ponte do Pôr do Sol, sobre a baía', x: -20, z: 482, h: 26, ry: Math.PI / 2, asp: 0.85 },
  { id: 'pantera', nome: 'Pantera-da-Flórida', regiao: 'Parque da Roda-gigante (Centro)', x: -398, z: -78, h: 52, ry: 0, asp: 1.55 },
  { id: 'arraia', nome: 'Arraia-manta', regiao: 'Baía, entre o Centro e a ilha', x: -115, z: -20, h: 36, ry: Math.PI / 2, asp: 1.40 },
];

const NEON_PAL = {
  flamingo: ['#ff5fc8', '#ffd1f0', '#ff2fa0'], golfinho: ['#5fe8ff', '#e6fbff', '#2f8cff'], peixeboi: ['#7dffd8', '#eafff8', '#2fd0a8'],
  tartaruga: ['#6dff8a', '#e2ffe8', '#19c9a0'], pelicano: ['#ffe27a', '#fff8e0', '#ff9a3f'], jacare: ['#9dff5f', '#efffdc', '#3fcf5f'],
  iguana: ['#b6ff4f', '#f2ffd6', '#3fe08a'], garca: ['#bfe9ff', '#f4fcff', '#5fbfff'], pantera: ['#c79bff', '#f1e6ff', '#7a4fff'],
  arraia: ['#5fb8ff', '#e4f2ff', '#9a6bff'],
};
const SOL_PAL = {
  flamingo: ['#ff4fae', '#ffd6ec', '#ff2f8f'], golfinho: ['#2fc8f0', '#e0f8ff', '#1f7fe0'], peixeboi: ['#3fd8b8', '#e6fff8', '#1fa890'],
  tartaruga: ['#3fd070', '#e0ffe8', '#12a888'], pelicano: ['#ffc94a', '#fff6dc', '#ff8a2f'], jacare: ['#6fdc3f', '#eeffdc', '#2fae4f'],
  iguana: ['#8fe83f', '#f0ffd0', '#2fc878'], garca: ['#bfe9ff', '#f4fcff', '#5fbfff'], pantera: ['#b58cff', '#f0e6ff', '#6a3fe0'],
  arraia: ['#3fa0f0', '#e0f0ff', '#8a5cf0'],
};

// ------------------------------------------------------------------ desenho procedural dos animais (vista lateral estilizada)
function ell(g, x, y, rx, ry, rot = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); }
function path(g, pts, close = true) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (close) g.closePath(); }
function curve(g, pts) { // pts: [x0,y0, cx1,cy1, cx2,cy2, x1,y1, ...]
  g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 6) g.bezierCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3], pts[i + 4], pts[i + 5]);
}

const DRAW = {
  flamingo(g, W, H) {
    // corpo
    ell(g, W * 0.50, H * 0.47, W * 0.24, H * 0.13, -0.12); g.fill(); g.stroke();
    // cauda
    path(g, [[W * 0.70, H * 0.40], [W * 0.84, H * 0.36], [W * 0.72, H * 0.50]]); g.fill(); g.stroke();
    // asa
    g.save(); g.globalAlpha *= 0.7; curve(g, [W * 0.34, H * 0.45, W * 0.44, H * 0.38, W * 0.62, H * 0.40, W * 0.68, H * 0.49]); g.stroke(); g.restore();
    // pescoço em S
    g.lineWidth *= 3.2; g.lineCap = 'round';
    curve(g, [W * 0.36, H * 0.42, W * 0.20, H * 0.34, W * 0.40, H * 0.22, W * 0.30, H * 0.13]); g.stroke();
    g.lineWidth /= 3.2;
    // cabeça e bico curvado para baixo
    ell(g, W * 0.29, H * 0.11, W * 0.055, H * 0.035, -0.2); g.fill(); g.stroke();
    path(g, [[W * 0.25, H * 0.10], [W * 0.17, H * 0.13], [W * 0.16, H * 0.20], [W * 0.19, H * 0.19], [W * 0.20, H * 0.145], [W * 0.26, H * 0.13]]); g.fill(); g.stroke();
    g.save(); g.fillStyle = '#ffffff'; ell(g, W * 0.285, H * 0.10, W * 0.012, W * 0.012); g.fill(); g.restore();
    // pernas longas (uma dobrada)
    g.lineWidth *= 1.4;
    path(g, [[W * 0.47, H * 0.58], [W * 0.46, H * 0.80], [W * 0.455, H * 0.95]], false); g.stroke();
    path(g, [[W * 0.56, H * 0.58], [W * 0.60, H * 0.72], [W * 0.55, H * 0.80]], false); g.stroke();
    path(g, [[W * 0.42, H * 0.955], [W * 0.49, H * 0.95]], false); g.stroke();
  },
  golfinho(g, W, H) {
    // corpo saltando em arco, cabeça à esquerda
    curve(g, [W * 0.08, H * 0.50, W * 0.12, H * 0.30, W * 0.40, H * 0.24, W * 0.62, H * 0.36]);
    g.bezierCurveTo(W * 0.74, H * 0.43, W * 0.80, H * 0.50, W * 0.86, H * 0.52);
    g.bezierCurveTo(W * 0.80, H * 0.56, W * 0.76, H * 0.52, W * 0.70, H * 0.52);
    g.bezierCurveTo(W * 0.60, H * 0.62, W * 0.36, H * 0.66, W * 0.20, H * 0.58);
    g.bezierCurveTo(W * 0.12, H * 0.56, W * 0.08, H * 0.54, W * 0.08, H * 0.50);
    g.closePath(); g.fill(); g.stroke();
    // rostro
    path(g, [[W * 0.10, H * 0.47], [W * 0.02, H * 0.52], [W * 0.11, H * 0.545]]); g.fill(); g.stroke();
    // nadadeira dorsal
    path(g, [[W * 0.42, H * 0.27], [W * 0.50, H * 0.10], [W * 0.55, H * 0.32]]); g.fill(); g.stroke();
    // nadadeira peitoral
    path(g, [[W * 0.30, H * 0.58], [W * 0.36, H * 0.76], [W * 0.42, H * 0.60]]); g.fill(); g.stroke();
    // cauda (lobos)
    path(g, [[W * 0.84, H * 0.52], [W * 0.97, H * 0.40], [W * 0.93, H * 0.53], [W * 0.98, H * 0.66], [W * 0.85, H * 0.55]]); g.fill(); g.stroke();
    // barriga clara e olho
    g.save(); g.globalAlpha *= 0.55; curve(g, [W * 0.16, H * 0.55, W * 0.34, H * 0.62, W * 0.56, H * 0.60, W * 0.68, H * 0.52]); g.stroke(); g.restore();
    g.save(); g.fillStyle = '#ffffff'; ell(g, W * 0.17, H * 0.43, W * 0.014, W * 0.014); g.fill(); g.restore();
    // respingos
    for (const [x, y, r] of [[0.10, 0.78, 0.018], [0.20, 0.84, 0.012], [0.62, 0.80, 0.014], [0.74, 0.74, 0.01]]) { ell(g, W * x, H * y, W * r, W * r); g.stroke(); }
  },
  peixeboi(g, W, H) {
    // corpo robusto em forma de batata, cabeça rombuda à esquerda, cauda em pá redonda à direita
    curve(g, [W * 0.05, H * 0.50, W * 0.05, H * 0.33, W * 0.16, H * 0.30, W * 0.24, H * 0.33]);
    g.bezierCurveTo(W * 0.36, H * 0.26, W * 0.58, H * 0.27, W * 0.68, H * 0.36);
    g.bezierCurveTo(W * 0.73, H * 0.41, W * 0.75, H * 0.46, W * 0.76, H * 0.50);
    g.bezierCurveTo(W * 0.74, H * 0.58, W * 0.70, H * 0.64, W * 0.62, H * 0.67);
    g.bezierCurveTo(W * 0.46, H * 0.73, W * 0.24, H * 0.72, W * 0.14, H * 0.66);
    g.bezierCurveTo(W * 0.07, H * 0.62, W * 0.05, H * 0.56, W * 0.05, H * 0.50);
    g.closePath(); g.fill(); g.stroke();
    // cauda em pá arredondada
    curve(g, [W * 0.74, H * 0.46, W * 0.80, H * 0.40, W * 0.90, H * 0.38, W * 0.96, H * 0.46]);
    g.bezierCurveTo(W * 0.99, H * 0.50, W * 0.98, H * 0.55, W * 0.94, H * 0.58);
    g.bezierCurveTo(W * 0.88, H * 0.63, W * 0.80, H * 0.60, W * 0.74, H * 0.55); g.closePath(); g.fill(); g.stroke();
    // nadadeira peitoral
    curve(g, [W * 0.27, H * 0.62, W * 0.27, H * 0.74, W * 0.31, H * 0.82, W * 0.36, H * 0.80]);
    g.bezierCurveTo(W * 0.39, H * 0.74, W * 0.40, H * 0.70, W * 0.40, H * 0.66); g.closePath(); g.fill(); g.stroke();
    // olho pequeno, narinas e boca com cerdas
    g.save(); g.fillStyle = '#0b1530'; ell(g, W * 0.15, H * 0.42, W * 0.013, W * 0.013); g.fill(); g.restore();
    g.save(); g.globalAlpha *= 0.85;
    ell(g, W * 0.075, H * 0.40, W * 0.008, W * 0.008); g.fill(); ell(g, W * 0.10, H * 0.385, W * 0.008, W * 0.008); g.fill();
    curve(g, [W * 0.055, H * 0.55, W * 0.09, H * 0.59, W * 0.14, H * 0.585, W * 0.18, H * 0.55]); g.stroke();
    for (let i = 0; i < 5; i++) { path(g, [[W * (0.06 + i * 0.014), H * 0.52], [W * (0.035 + i * 0.012), H * (0.50 + i * 0.014)]], false); g.stroke(); }
    g.restore();
    // dobras da pele
    g.save(); g.globalAlpha *= 0.45; for (const x of [0.36, 0.48, 0.60]) { curve(g, [W * x, H * 0.32, W * (x - 0.02), H * 0.46, W * (x - 0.02), H * 0.56, W * x, H * 0.68]); g.stroke(); } g.restore();
  },
  tartaruga(g, W, H) {
    // vista de cima: casco oval, cabeça à frente (topo), 4 nadadeiras
    ell(g, W * 0.50, H * 0.54, W * 0.22, H * 0.27); g.fill(); g.stroke();
    // placas do casco
    g.save(); g.globalAlpha *= 0.75;
    ell(g, W * 0.50, H * 0.54, W * 0.11, H * 0.15); g.stroke();
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; path(g, [[W * 0.50 + Math.cos(a) * W * 0.11, H * 0.54 + Math.sin(a) * H * 0.15], [W * 0.50 + Math.cos(a) * W * 0.22, H * 0.54 + Math.sin(a) * H * 0.27]], false); g.stroke(); }
    g.restore();
    // cabeça
    ell(g, W * 0.50, H * 0.20, W * 0.065, H * 0.07); g.fill(); g.stroke();
    path(g, [[W * 0.47, H * 0.27], [W * 0.53, H * 0.27]], false); g.stroke();
    g.save(); g.fillStyle = '#ffffff'; ell(g, W * 0.475, H * 0.19, W * 0.01, W * 0.01); g.fill(); ell(g, W * 0.525, H * 0.19, W * 0.01, W * 0.01); g.fill(); g.restore();
    // nadadeiras dianteiras longas
    curve(g, [W * 0.30, H * 0.40, W * 0.16, H * 0.30, W * 0.06, H * 0.22, W * 0.08, H * 0.34]); g.bezierCurveTo(W * 0.12, H * 0.44, W * 0.22, H * 0.50, W * 0.29, H * 0.50); g.closePath(); g.fill(); g.stroke();
    curve(g, [W * 0.70, H * 0.40, W * 0.84, H * 0.30, W * 0.94, H * 0.22, W * 0.92, H * 0.34]); g.bezierCurveTo(W * 0.88, H * 0.44, W * 0.78, H * 0.50, W * 0.71, H * 0.50); g.closePath(); g.fill(); g.stroke();
    // nadadeiras traseiras
    ell(g, W * 0.36, H * 0.82, W * 0.08, H * 0.06, 0.6); g.fill(); g.stroke();
    ell(g, W * 0.64, H * 0.82, W * 0.08, H * 0.06, -0.6); g.fill(); g.stroke();
  },
  pelicano(g, W, H) {
    // corpo
    ell(g, W * 0.52, H * 0.52, W * 0.22, H * 0.14, -0.1); g.fill(); g.stroke();
    // asa levantada
    curve(g, [W * 0.40, H * 0.46, W * 0.42, H * 0.22, W * 0.60, H * 0.10, W * 0.80, H * 0.08]);
    g.bezierCurveTo(W * 0.72, H * 0.22, W * 0.66, H * 0.36, W * 0.64, H * 0.46); g.closePath(); g.fill(); g.stroke();
    g.save(); g.globalAlpha *= 0.6; for (let i = 0; i < 4; i++) { curve(g, [W * (0.50 + i * 0.05), H * 0.40, W * (0.54 + i * 0.06), H * 0.28, W * (0.60 + i * 0.06), H * 0.18, W * (0.66 + i * 0.045), H * (0.10 + i * 0.005)]); g.stroke(); } g.restore();
    // cauda
    path(g, [[W * 0.70, H * 0.46], [W * 0.86, H * 0.44], [W * 0.72, H * 0.58]]); g.fill(); g.stroke();
    // pescoço
    g.lineWidth *= 3; g.lineCap = 'round'; curve(g, [W * 0.34, H * 0.46, W * 0.26, H * 0.40, W * 0.34, H * 0.30, W * 0.30, H * 0.24]); g.stroke(); g.lineWidth /= 3;
    // cabeça
    ell(g, W * 0.29, H * 0.21, W * 0.06, H * 0.05); g.fill(); g.stroke();
    // bico longo com bolsa
    path(g, [[W * 0.24, H * 0.19], [W * 0.02, H * 0.25], [W * 0.24, H * 0.24]]); g.fill(); g.stroke();
    curve(g, [W * 0.23, H * 0.24, W * 0.18, H * 0.40, W * 0.06, H * 0.36, W * 0.04, H * 0.26]); g.stroke();
    g.save(); g.fillStyle = '#ffffff'; ell(g, W * 0.28, H * 0.20, W * 0.011, W * 0.011); g.fill(); g.restore();
    // patas
    g.lineWidth *= 1.3; path(g, [[W * 0.50, H * 0.65], [W * 0.50, H * 0.80]], false); g.stroke(); path(g, [[W * 0.58, H * 0.65], [W * 0.58, H * 0.80]], false); g.stroke();
    path(g, [[W * 0.46, H * 0.81], [W * 0.54, H * 0.80]], false); g.stroke(); path(g, [[W * 0.54, H * 0.81], [W * 0.62, H * 0.80]], false); g.stroke();
  },
  jacare(g, W, H) {
    // corpo baixo e comprido, focinho à esquerda
    curve(g, [W * 0.03, H * 0.56, W * 0.04, H * 0.50, W * 0.16, H * 0.48, W * 0.26, H * 0.48]);
    g.bezierCurveTo(W * 0.40, H * 0.40, W * 0.60, H * 0.40, W * 0.72, H * 0.48);
    g.bezierCurveTo(W * 0.84, H * 0.50, W * 0.92, H * 0.52, W * 0.98, H * 0.60);
    g.bezierCurveTo(W * 0.90, H * 0.58, W * 0.82, H * 0.62, W * 0.72, H * 0.64);
    g.lineTo(W * 0.30, H * 0.64); g.bezierCurveTo(W * 0.16, H * 0.64, W * 0.04, H * 0.62, W * 0.03, H * 0.56);
    g.closePath(); g.fill(); g.stroke();
    // cristas dorsais serrilhadas
    g.beginPath(); for (let i = 0; i < 12; i++) { const x = W * (0.32 + i * 0.052), y = H * (i < 7 ? 0.42 : 0.44 + (i - 7) * 0.012); g.moveTo(x, y); g.lineTo(x + W * 0.02, y - H * 0.07); g.lineTo(x + W * 0.04, y); } g.stroke();
    // olho saltado
    ell(g, W * 0.27, H * 0.44, W * 0.022, H * 0.05); g.fill(); g.stroke();
    g.save(); g.fillStyle = '#ffffff'; ell(g, W * 0.27, H * 0.43, W * 0.008, W * 0.012); g.fill(); g.restore();
    // dentes
    g.save(); g.globalAlpha *= 0.85; g.beginPath(); for (let i = 0; i < 6; i++) { const x = W * (0.06 + i * 0.032); g.moveTo(x, H * 0.60); g.lineTo(x + W * 0.012, H * 0.635); g.lineTo(x + W * 0.024, H * 0.60); } g.stroke(); g.restore();
    // patas curtas
    for (const x of [0.36, 0.62]) { path(g, [[W * x, H * 0.63], [W * (x - 0.02), H * 0.76], [W * (x + 0.05), H * 0.77], [W * (x + 0.06), H * 0.64]]); g.fill(); g.stroke(); }
  },
  iguana(g, W, H) {
    // corpo, cabeça à esquerda
    ell(g, W * 0.42, H * 0.56, W * 0.20, H * 0.12, 0); g.fill(); g.stroke();
    // cabeça com papada
    ell(g, W * 0.17, H * 0.50, W * 0.09, H * 0.07, -0.1); g.fill(); g.stroke();
    curve(g, [W * 0.12, H * 0.55, W * 0.12, H * 0.70, W * 0.22, H * 0.70, W * 0.24, H * 0.56]); g.stroke();
    g.save(); g.fillStyle = '#ffffff'; ell(g, W * 0.16, H * 0.47, W * 0.012, W * 0.012); g.fill(); g.restore();
    // crista de espinhos do pescoço até a cauda
    g.beginPath(); for (let i = 0; i < 14; i++) { const x = W * (0.20 + i * 0.04), y = H * (0.45 + (i > 8 ? (i - 8) * 0.012 : 0)); const s = i < 4 ? 0.12 : 0.09; g.moveTo(x, y); g.lineTo(x + W * 0.012, y - H * s); g.lineTo(x + W * 0.028, y + H * 0.01); } g.stroke();
    // cauda longa curvando para cima
    curve(g, [W * 0.60, H * 0.52, W * 0.76, H * 0.56, W * 0.86, H * 0.50, W * 0.90, H * 0.30]);
    g.bezierCurveTo(W * 0.93, H * 0.20, W * 0.90, H * 0.40, W * 0.84, H * 0.56);
    g.bezierCurveTo(W * 0.76, H * 0.66, W * 0.66, H * 0.66, W * 0.60, H * 0.64); g.closePath(); g.fill(); g.stroke();
    // faixas da cauda
    g.save(); g.globalAlpha *= 0.6; for (const x of [0.66, 0.73, 0.80]) { path(g, [[W * x, H * 0.52], [W * (x + 0.01), H * 0.64]], false); g.stroke(); } g.restore();
    // patas com dedos
    path(g, [[W * 0.30, H * 0.64], [W * 0.26, H * 0.80], [W * 0.22, H * 0.84]], false); g.stroke();
    path(g, [[W * 0.26, H * 0.80], [W * 0.31, H * 0.85]], false); g.stroke();
    path(g, [[W * 0.52, H * 0.64], [W * 0.56, H * 0.80], [W * 0.62, H * 0.84]], false); g.stroke();
    path(g, [[W * 0.56, H * 0.80], [W * 0.52, H * 0.86]], false); g.stroke();
  },
  garca(g, W, H) {
    // corpo
    ell(g, W * 0.54, H * 0.50, W * 0.22, H * 0.12, -0.15); g.fill(); g.stroke();
    // plumas da cauda
    curve(g, [W * 0.70, H * 0.44, W * 0.84, H * 0.46, W * 0.90, H * 0.56, W * 0.80, H * 0.56]); g.stroke();
    // pescoço em S alto
    g.lineWidth *= 2.6; g.lineCap = 'round'; curve(g, [W * 0.38, H * 0.46, W * 0.26, H * 0.36, W * 0.44, H * 0.26, W * 0.34, H * 0.14]); g.stroke(); g.lineWidth /= 2.6;
    // cabeça e bico reto e pontudo
    ell(g, W * 0.33, H * 0.12, W * 0.05, H * 0.032); g.fill(); g.stroke();
    path(g, [[W * 0.29, H * 0.105], [W * 0.08, H * 0.13], [W * 0.29, H * 0.14]]); g.fill(); g.stroke();
    // penacho
    path(g, [[W * 0.36, H * 0.10], [W * 0.46, H * 0.07]], false); g.stroke();
    g.save(); g.fillStyle = '#ffd84a'; ell(g, W * 0.32, H * 0.11, W * 0.01, W * 0.01); g.fill(); g.restore();
    // pernas longas
    g.lineWidth *= 1.3; path(g, [[W * 0.50, H * 0.60], [W * 0.49, H * 0.80], [W * 0.48, H * 0.96]], false); g.stroke();
    path(g, [[W * 0.58, H * 0.60], [W * 0.62, H * 0.76], [W * 0.66, H * 0.86]], false); g.stroke();
    path(g, [[W * 0.44, H * 0.965], [W * 0.52, H * 0.96]], false); g.stroke();
  },
  pantera(g, W, H) {
    // corpo musculoso, cabeça à esquerda
    curve(g, [W * 0.20, H * 0.40, W * 0.34, H * 0.36, W * 0.56, H * 0.36, W * 0.70, H * 0.42]);
    g.bezierCurveTo(W * 0.76, H * 0.50, W * 0.74, H * 0.58, W * 0.68, H * 0.60);
    g.lineTo(W * 0.30, H * 0.60); g.bezierCurveTo(W * 0.22, H * 0.56, W * 0.18, H * 0.48, W * 0.20, H * 0.40); g.closePath(); g.fill(); g.stroke();
    // cabeça com orelhas redondas
    ell(g, W * 0.15, H * 0.38, W * 0.085, H * 0.075); g.fill(); g.stroke();
    ell(g, W * 0.10, H * 0.30, W * 0.028, H * 0.03); g.fill(); g.stroke();
    ell(g, W * 0.19, H * 0.295, W * 0.028, H * 0.03); g.fill(); g.stroke();
    path(g, [[W * 0.07, H * 0.40], [W * 0.04, H * 0.43], [W * 0.09, H * 0.45]]); g.fill(); g.stroke();
    g.save(); g.fillStyle = '#ffffff'; ell(g, W * 0.13, H * 0.37, W * 0.012, W * 0.012); g.fill(); g.restore();
    // patas
    for (const x of [0.28, 0.37, 0.60, 0.68]) { path(g, [[W * x, H * 0.58], [W * (x - 0.01), H * 0.84], [W * (x + 0.05), H * 0.85], [W * (x + 0.05), H * 0.58]]); g.fill(); g.stroke(); }
    // cauda longa curvada
    g.lineWidth *= 2.2; g.lineCap = 'round'; curve(g, [W * 0.72, H * 0.46, W * 0.86, H * 0.44, W * 0.92, H * 0.30, W * 0.86, H * 0.18]); g.stroke();
  },
  arraia(g, W, H) {
    // vista de cima: asas em losango, cabeça para cima
    curve(g, [W * 0.50, H * 0.16, W * 0.62, H * 0.30, W * 0.80, H * 0.36, W * 0.96, H * 0.50]);
    g.bezierCurveTo(W * 0.80, H * 0.56, W * 0.66, H * 0.66, W * 0.54, H * 0.70);
    g.lineTo(W * 0.46, H * 0.70);
    g.bezierCurveTo(W * 0.34, H * 0.66, W * 0.20, H * 0.56, W * 0.04, H * 0.50);
    g.bezierCurveTo(W * 0.20, H * 0.36, W * 0.38, H * 0.30, W * 0.50, H * 0.16); g.closePath(); g.fill(); g.stroke();
    // nadadeiras cefálicas (chifres)
    curve(g, [W * 0.44, H * 0.22, W * 0.40, H * 0.12, W * 0.42, H * 0.06, W * 0.46, H * 0.10]); g.stroke();
    curve(g, [W * 0.56, H * 0.22, W * 0.60, H * 0.12, W * 0.58, H * 0.06, W * 0.54, H * 0.10]); g.stroke();
    // cauda fina
    g.lineWidth *= 0.8; curve(g, [W * 0.50, H * 0.70, W * 0.50, H * 0.80, W * 0.52, H * 0.90, W * 0.50, H * 0.98]); g.stroke();
    // marcas do dorso
    g.save(); g.globalAlpha *= 0.6; for (const [x, y] of [[0.36, 0.44], [0.44, 0.40], [0.56, 0.40], [0.64, 0.44], [0.40, 0.54], [0.60, 0.54], [0.50, 0.50]]) { ell(g, W * x, H * y, W * 0.025, H * 0.02); g.stroke(); } g.restore();
  },
};

function animalTex(id, neon) {
  const pal = (neon ? NEON_PAL : SOL_PAL)[id];
  const asp = HOLOS583.find(h => h.id === id).asp;
  const H = 640, W = Math.round(640 * asp);
  return canvasTex(W, H, (g) => {
    g.clearRect(0, 0, W, H);
    // halo suave atrás do animal
    const rg = g.createRadialGradient(W / 2, H * 0.5, 10, W / 2, H * 0.5, Math.max(W, H) * 0.55);
    rg.addColorStop(0, pal[0] + '55'); rg.addColorStop(0.7, pal[0] + '18'); rg.addColorStop(1, pal[0] + '00');
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, pal[1]); grad.addColorStop(0.45, pal[0]); grad.addColorStop(1, pal[2]);
    g.lineJoin = 'round'; g.lineCap = 'round';
    // contorno escuro externo (legível de dia contra céu claro)
    g.save(); g.strokeStyle = neon ? 'rgba(4,6,20,0.85)' : 'rgba(10,16,40,0.9)'; g.lineWidth = 16; g.fillStyle = grad;
    g.shadowColor = pal[0]; g.shadowBlur = 0;
    if (id === 'garca') g.lineWidth = 22;
    DRAW[id](g, W, H); g.restore();
    // preenchimento translúcido holográfico + contorno luminoso com brilho
    g.save(); g.globalAlpha = 0.62; g.fillStyle = grad; g.strokeStyle = pal[1]; g.lineWidth = 6;
    g.shadowColor = pal[0]; g.shadowBlur = 26;
    DRAW[id](g, W, H); g.restore();
    g.save(); g.strokeStyle = '#ffffff'; g.lineWidth = 2.2; g.globalAlpha = 0.9; g.fillStyle = 'rgba(0,0,0,0)';
    DRAW[id](g, W, H); g.restore();
  }, { clamp: true });
}

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
const FS = [
  'uniform sampler2D map; uniform float uT; uniform float uA; uniform float uN; varying vec2 vUv;',
  'void main(){',
  '  vec4 c = texture2D(map, vUv);',
  '  float sl = 0.80 + 0.20 * step(0.5, fract(vUv.y * 160.0 - uT * 2.4));',
  '  float sw = smoothstep(0.045, 0.0, abs(fract(uT * 0.16) - vUv.y));',
  '  float fl = 0.94 + 0.06 * sin(uT * 11.0 + vUv.y * 3.0);',
  '  float edge = smoothstep(0.0, 0.04, vUv.x) * smoothstep(0.0, 0.04, 1.0 - vUv.x) * smoothstep(0.0, 0.03, vUv.y) * smoothstep(0.0, 0.03, 1.0 - vUv.y);',
  '  vec3 rgb = c.rgb * sl * fl * (1.0 + 0.25 * uN) + vec3(0.55, 0.95, 1.0) * sw * 0.7;',
  '  float a = min(1.0, c.a * (1.25 + 0.1 * uN) + sw * c.a * 0.5) * uA * edge;',
  '  gl_FragColor = vec4(rgb, a);',
  '}',
].join('\n');
const BEAM_FS = [
  'uniform float uT; uniform vec3 uC; uniform float uA; varying vec2 vUv;',
  'void main(){',
  '  float v = vUv.y;',
  '  float bands = 0.75 + 0.25 * sin(v * 60.0 - uT * 4.0);',
  '  float a = (1.0 - v) * (1.0 - v) * bands * uA;',
  '  gl_FragColor = vec4(uC * (0.8 + 0.4 * bands), a);',
  '}',
].join('\n');

export class Holo583 {
  constructor(G) {
    this.G = G;
    this.neon = /Neon/i.test(document.title) || /neon/i.test(location.pathname);
    this.root = new THREE.Group(); this.root.name = 'holo583';
    G.scene.add(this.root);
    this.items = []; this.frames = 0; this.t = 0;
    this._build();
  }

  _build() {
    const neon = this.neon;
    // geometrias compartilhadas
    this.planeG = new THREE.PlaneGeometry(1, 1);
    this.pedG = new THREE.CylinderGeometry(1, 1.18, 0.9, 20);
    this.ringG = new THREE.TorusGeometry(1, 0.035, 6, 48); this.ringG.rotateX(Math.PI / 2);
    this.beamG = new THREE.CylinderGeometry(0.62, 0.16, 1, 20, 1, true); this.beamG.translate(0, 0.5, 0);
    this.pedM = new THREE.MeshStandardMaterial({ color: 0x1a2030, roughness: 0.35, metalness: 0.75, emissive: neon ? 0x1a0a3a : 0x0a2233, emissiveIntensity: 0.8 });
    const beamC = new THREE.Color(neon ? 0x8a6bff : 0x49d8ff);
    this.beamM = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uC: { value: beamC }, uA: { value: neon ? 0.42 : 0.36 } }, vertexShader: VS, fragmentShader: BEAM_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    for (let i = 0; i < HOLOS583.length; i++) {
      const d = HOLOS583[i];
      const gy = surfaceY(d.x, d.z);
      const y0 = gy < WATER_Y + 0.05 ? WATER_Y + 0.05 : gy;
      const grp = new THREE.Group(); grp.name = 'holo583_' + d.id; grp.position.set(d.x, y0, d.z); grp.rotation.y = d.ry;
      this.root.add(grp);
      const h = d.h, R = Math.max(2.2, h * 0.13);
      const ped = new THREE.Mesh(this.pedG, this.pedM); ped.scale.set(R, 1 + h / 40, R); ped.position.y = 0.45 * (1 + h / 40); grp.add(ped);
      const pal = (neon ? NEON_PAL : SOL_PAL)[d.id];
      const col = new THREE.Color(pal[0]);
      const ringM = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const rings = [];
      for (let k = 0; k < 3; k++) { const r = new THREE.Mesh(this.ringG, ringM); const s = R * (1.25 + k * 0.45); r.scale.set(s, 1, s); r.position.y = 0.12 + k * 0.05; grp.add(r); rings.push(r); }
      // anel de energia vertical girando em volta do animal
      const halo = new THREE.Mesh(this.ringG, ringM); grp.add(halo);
      const beamTop = h * 0.22;
      const beam = new THREE.Mesh(this.beamG, this.beamM); beam.scale.set(R * 1.6, beamTop, R * 1.6); beam.position.y = 0.8; beam.renderOrder = 3; grp.add(beam);
      const tex = animalTex(d.id, neon);
      const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: tex }, uT: { value: 0 }, uA: { value: 1 }, uN: { value: neon ? 1 : 0 } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide });
      const ph = h - beamTop - 0.6; // altura do painel do animal
      const pw = ph * d.asp;
      const fig = new THREE.Group(); fig.position.y = beamTop + 0.6 + ph / 2; grp.add(fig);
      const mat2 = mat.clone(); mat2.uniforms = Object.assign({}, mat.uniforms, { uA: { value: 0.22 } });
      const planes = [];
      for (let k = 0; k < 2; k++) { const p = new THREE.Mesh(this.planeG, k ? mat2 : mat); p.scale.set(pw, ph, 1); p.rotation.y = k * Math.PI / 2; p.renderOrder = 4; fig.add(p); planes.push(p); }
      halo.scale.set(pw * 0.55, 1, pw * 0.55);
      this.items.push({ d, grp, fig, mat, rings, halo, ringM, beam, y0, ph, pw, baseFigY: fig.position.y, top: y0 + h });
    }
  }

  update(dt, t) {
    this.t += dt; this.frames++;
    const T = this.t;
    this.beamM.uniforms.uT.value = T;
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i], ph = i * 0.7;
      it.mat.uniforms.uT.value = T + ph;
      it.fig.position.y = it.baseFigY + Math.sin(T * 1.1 + ph) * it.ph * 0.025;
      it.fig.rotation.y = Math.sin(T * 0.35 + ph) * 0.22; // giro suave de vaivém: sempre mostra uma face legível
      for (let k = 0; k < it.rings.length; k++) { const r = it.rings[k]; r.rotation.y = T * (0.6 + k * 0.3) * (k % 2 ? -1 : 1); }
      it.halo.position.y = it.baseFigY + Math.sin(T * 0.8 + ph) * it.ph * 0.3;
      const s = it.pw * (0.56 + 0.04 * Math.sin(T * 2 + ph)); it.halo.scale.set(s, 1, s);
      it.ringM.opacity = 0.75 + 0.2 * Math.sin(T * 2.5 + ph);
    }
  }

  inspect() {
    return { frames: this.frames, neon: this.neon, count: this.items.length, items: this.items.map(it => ({ id: it.d.id, nome: it.d.nome, regiao: it.d.regiao, x: it.d.x, z: it.d.z, h: it.d.h, y0: +it.y0.toFixed(2), top: +it.top.toFixed(2), visible: it.grp.visible && it.fig.children.every(p => p.visible), figY: +it.fig.position.y.toFixed(3), figRy: +it.fig.rotation.y.toFixed(3), ringRy: +it.rings[0].rotation.y.toFixed(3) })) };
  }
}
