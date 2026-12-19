// t215u → t216u: Linha Panorâmica — metrô de passeio que dá a VOLTA COMPLETA na cidade (~10,7 km, ~30 min por volta):
// a praia inteira ao lado da Ocean Drive (e um trecho por cima dos prédios baixos da orla), o mar aberto por cima da
// Ponte do Mar, as ilhas (Atol Turquesa, Ilha Estrela, Ilha do Morro, Ilha Comprida, Ilha Meia-Lua), o mar do norte, os
// Glades, o sul e a Baía por cima das pontes. Viaduto branco alto (30 m: barcos e jet skis passam por baixo, as colunas
// ficam fora das rotas dos barcos), colunas brancas instanciadas e viga em trechos fundidos (recorte por distância).
// Trem de ~100 m: 5 vagões ligados por passagens, teto de 6,5 m (≈3 m mais alto), cada vagão com um tema (Mirante da
// Cidade, Ilhas, Espaço, Lições, Lojas). Dá para andar o trem inteiro com a câmera de corpo inteiro. Interior detalhado
// só no vagão do jogador e nos vizinhos. Chamada do trem: chega à plataforma em até 3 s. Lições de inglês e quiz da
// cidade a bordo, loja de armaduras (usa o guarda-roupa/trajes e o dinheiro do jogo, fica salvo).
import * as THREE from 'three';
import { HOOKS, addBox, surfaceY, WATER_Y, isRoad, onPier, onBridge, inTrackZone, BOXES } from './world.js';
import { canvasTex } from './util.js';
import { partGeos, poseFor, bodyMat } from './people.js';
import { SUITS, ALLOYS, PERKS, suitsFor, isHero } from './wardrobe.js';
import { BOAT_RACE } from './boatrace.js';

const AGUIA = 'https://eusoudaquintadimensao-creator.github.io/aguia-primordial-english/#topo';
export const PANO = {
  key: 'mbd-pano-v2', line: 'Linha Panorâmica', icon: '🚞', YB: 30, loopT: 1800, acc: 0.45, dwell: 12, trains: 2, callT: 2.6,
  body: 0xfdfdfb, accent: 0xffb547, glass: 0x0e1c26, led: 0xffd27a,
  // [x, z, raio da curva] em volta da cidade (sentido do trem)
  way: [[-215, -800, 120], [313, -800, 110], [313, 150, 70], [282, 230, 70], [282, 470, 70], [313, 545, 70], [313, 780, 110], [700, 870, 140], [1214, 641, 140], [1361, 327, 140], [1150, 20, 140], [1059, -325, 140], [1296, -757, 140], [1050, -960, 120], [675, -772, 120], [420, -940, 120], [-900, -940, 130], [-900, 830, 130], [-215, 830, 130]],
  stations: [
    { name: 'Estação Praia Norte', tag: 'Encontro de Clássicos · areia e mar', px: 313, pz: -540, kx: 334, kz: -540 },
    { name: 'Estação Orla', tag: 'Praia, Píer e Ocean Drive', px: 313, pz: 30, kx: 334, kz: 30 },
    { name: 'Estação Praia Sul', tag: 'Ponte do Mar · Ponta Sul', px: 313, pz: 600, kx: 334, kz: 600 },
    { name: 'Estação Glades', tag: 'Pântano · Encontro de Caminhonetes', px: -900, pz: -40, kx: -876, kz: -40 },
    { name: 'Estação Centro', tag: 'Skyline e Baía', px: -215, pz: 150, kx: -276, kz: 150 },
  ],
  // pontos bonitos anunciados no caminho (sem parada)
  pois: [
    { n: 'Ponte do Mar', e: '🌉', x: 514, z: 850, t: 'a pista de drift passa lá embaixo' }, { n: 'Atol Turquesa', e: '🦩', x: 1214, z: 641, t: 'lagoa azul com flamingos' },
    { n: 'Ilha Estrela', e: '⭐', x: 1361, z: 327, t: 'a ilha em forma de estrela' }, { n: 'Ilha do Morro', e: '⛰️', x: 1059, z: -325, t: 'o morro verde no meio do mar' },
    { n: 'Ilha Comprida', e: '🏝️', x: 1296, z: -757, t: 'a ilha mais longa do arquipélago' }, { n: 'Ilha Meia-Lua', e: '🌙', x: 675, z: -772, t: 'praia em curva e mansões' },
    { n: 'Skyline do Centro', e: '🏙️', x: -470, z: -930, t: 'os arranha-céus do Centro' }, { n: 'Glades', e: '🐊', x: -900, z: 400, t: 'o pântano dos jacarés' },
    { n: 'Pontes da Baía', e: '🌉', x: -215, z: 444, t: 'barcos passando por baixo' }, { n: 'Prédios da orla', e: '🏢', x: 282, z: 350, t: 'o trem passa por cima dos prédios baixos' },
  ],
  cars: [
    { id: 'mirante', n: 'Mirante da Cidade', e: '🏙️', col: 0xffb547, floor: 0xd8d2c4, seat: 0xffb547 },
    { id: 'ilhas', n: 'Ilhas', e: '🏝️', col: 0x2ec4b6, floor: 0xe9d7a8, seat: 0x2ec4b6 },
    { id: 'espaco', n: 'Espaço', e: '🪐', col: 0x6c4cff, floor: 0x1a1d33, seat: 0x3a2f8f },
    { id: 'licoes', n: 'Lições', e: '📚', col: 0x3fa34d, floor: 0xcfd6c4, seat: 0x3fa34d },
    { id: 'lojas', n: 'Lojas', e: '🛡️', col: 0xff5a7a, floor: 0xd9cfd6, seat: 0xff5a7a },
  ],
};
const P = PANO, NC = 5, CL = 19.2, GAP = 0.8, PITCH = CL + GAP, TL = NC * CL + (NC - 1) * GAP, W = 3.8, CEIL = 6.5, FLOOR = P.YB + 0.55, HC = CL / 2;
const CAR_OFF = [...Array(NC)].map((_, i) => (NC - 1) / 2 * PITCH - i * PITCH); // vagão 0 = frente (+s)
const bx = (sx, sy, sz, x, y, z) => new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z);
function merged(list) { const pos = [], nor = []; for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); g0.dispose(); if (g !== g0) g.dispose(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.computeBoundingSphere(); return g; }
const R = (k) => { const x = Math.sin(k * 12.9898) * 43758.5453; return x - Math.floor(x); };
const SKIN = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac, 0x6b3e26], HAIR = [0x1a1110, 0x3b2314, 0x6a4e2a, 0xd8b26e, 0x111111], CLOTH = [0xf8f6f0, 0x23395b, 0x0e6b5c, 0xe9dcc0, 0x3a3f46, 0x8ecae6, 0xff7f6e, 0xf7a8c4, 0xffd166];
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---- trilho: cantos arredondados nos pontos de passagem, amostrado a cada ~2 m
function buildPath() {
  const Wp = P.way, n = Wp.length, F = [];
  for (let i = 0; i < n; i++) { const p0 = Wp[(i + n - 1) % n], p1 = Wp[i], p2 = Wp[(i + 1) % n]; let r = p1[2];
    const ax = p0[0] - p1[0], az = p0[1] - p1[1], bxv = p2[0] - p1[0], bz = p2[1] - p1[1], la = Math.hypot(ax, az), lb = Math.hypot(bxv, bz); const ua = [ax / la, az / la], ub = [bxv / lb, bz / lb];
    const ang = Math.acos(Math.max(-1, Math.min(1, ua[0] * ub[0] + ua[1] * ub[1]))); let t = r / Math.tan(ang / 2); t = Math.min(t, la * 0.45, lb * 0.45); r = t * Math.tan(ang / 2);
    const A = [p1[0] + ua[0] * t, p1[1] + ua[1] * t], B = [p1[0] + ub[0] * t, p1[1] + ub[1] * t]; const bi = [ua[0] + ub[0], ua[1] + ub[1]], lbi = Math.hypot(bi[0], bi[1]), d = r / Math.sin(ang / 2); const C = [p1[0] + bi[0] / lbi * d, p1[1] + bi[1] / lbi * d];
    const a0 = Math.atan2(A[1] - C[1], A[0] - C[0]), a1 = Math.atan2(B[1] - C[1], B[0] - C[0]); let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; F.push({ A, B, C, r, a0, da }); }
  const pts = []; F.forEach((f, i) => { const k = Math.max(2, Math.ceil(Math.abs(f.da) * f.r / 2)); for (let j = 0; j < k; j++) { const a = f.a0 + f.da * j / k; pts.push([f.C[0] + Math.cos(a) * f.r, f.C[1] + Math.sin(a) * f.r]); }
    const nB = F[(i + 1) % n].A, L = Math.hypot(nB[0] - f.B[0], nB[1] - f.B[1]), m = Math.max(1, Math.ceil(L / 2)); for (let j = 0; j < m; j++) pts.push([f.B[0] + (nB[0] - f.B[0]) * j / m, f.B[1] + (nB[1] - f.B[1]) * j / m]); });
  const S = [0]; for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; S.push(S[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  return { pts, S, len: S[pts.length], minR: Math.min(...F.map(f => f.r)) };
}
const PATH = buildPath();
export function pathAt(s) { const { pts, S, len } = PATH; s = ((s % len) + len) % len; let lo = 0, hi = pts.length; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; } const a = pts[lo], b = pts[(lo + 1) % pts.length], t = (s - S[lo]) / (S[lo + 1] - S[lo] || 1); return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, h: Math.atan2(b[0] - a[0], b[1] - a[1]) }; }
function nearestS(x, z) { let best = 0, bd = 1e18; for (let i = 0; i < PATH.pts.length; i++) { const p = PATH.pts[i], d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < bd) { bd = d; best = PATH.S[i]; } } return best; }
const sDist = (a, b) => { const d = (((a - b) % PATH.len) + PATH.len) % PATH.len; return Math.min(d, PATH.len - d); };

// ---- horário: para em cada estação (dwell) e acelera/freia entre elas; vmax calculado para a volta dar ~30 min
const ST = P.stations.map(s => ({ ...s, s: nearestS(s.px, s.pz) })).sort((a, b) => a.s - b.s);
const LEGD = ST.map((s, i) => { const n = ST[(i + 1) % ST.length]; return ((n.s - s.s) % PATH.len + PATH.len) % PATH.len || PATH.len; });
const legTv = (d, v) => { const TA = v / P.acc, DA = 0.5 * P.acc * TA * TA; return d <= 2 * DA ? 2 * Math.sqrt(d / P.acc) : 2 * TA + (d - 2 * DA) / v; };
const cycleV = (v) => LEGD.reduce((a, d) => a + P.dwell + legTv(d, v), 0);
let VMAX = 8; { let lo = 2, hi = 40; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (cycleV(m) > P.loopT) lo = m; else hi = m; } VMAX = (lo + hi) / 2; }
const TA = VMAX / P.acc, DA = 0.5 * P.acc * TA * TA;
function legS(d, u) { if (d <= 2 * DA) { const th = Math.sqrt(d / P.acc); return u < th ? 0.5 * P.acc * u * u : d - 0.5 * P.acc * (2 * th - u) ** 2; } const TC = (d - 2 * DA) / VMAX; if (u < TA) return 0.5 * P.acc * u * u; if (u < TA + TC) return DA + VMAX * (u - TA); const w = Math.min(TA, u - TA - TC); return DA + VMAX * TC + VMAX * w - 0.5 * P.acc * w * w; }
const LEGS = ST.map((s, i) => ({ from: i, to: (i + 1) % ST.length, d: LEGD[i], T: legTv(LEGD[i], VMAX) }));
const CYCLE = LEGS.reduce((a, l) => a + P.dwell + l.T, 0);
P.trains = Math.max(P.trains, Math.ceil(CYCLE / 170)); // t497: um trem a cada ≤ ~3 min (vagões com geometria/material compartilhados)
// t493: viaduto que SOBE e DESCE — nas estações fica a 30 m (plataformas iguais); entre elas sobe suave em pilares altos:
// ~52 m sobre a cidade e até ~66 m sobre o mar e as pontes para as ilhas (dá para ver a cidade inteira). Rampa em cosseno
// de ~380 m (inclinação máx. ~7 %). DH[] é calculado uma vez (amostra a cada ~2 m) depois do Play.
let DH = null; const RAMP = 380, NEAR = TL / 2 + 14, H_LAND = 22, H_SEA = 36;
function buildDH() {
  const n = PATH.pts.length, wet = new Float32Array(n), base = new Float32Array(n); for (let i = 0; i < n; i++) { const q = PATH.pts[i]; wet[i] = surfaceY(q[0], q[1]) < -0.45 ? 1 : 0; }
  const win = Math.round(160 / (PATH.len / n)); const pre = new Float32Array(n * 3 + 1); for (let i = 0; i < n * 3; i++) pre[i + 1] = pre[i] + wet[i % n];
  for (let i = 0; i < n; i++) { const a = i + n - win, b = i + n + win; const f = (pre[b + 1] - pre[a]) / (b - a + 1); base[i] = H_LAND + (H_SEA - H_LAND) * f; }
  DH = new Float32Array(n); for (let i = 0; i < n; i++) { let d = 1e9; for (const t of ST) d = Math.min(d, sDist(PATH.S[i], t.s)); const u = Math.max(0, Math.min(1, (d - NEAR) / RAMP)); DH[i] = base[i] * (0.5 - 0.5 * Math.cos(Math.PI * u)); }
}
export function deckH(s) { if (!DH) buildDH(); const { S, len, pts } = PATH; s = ((s % len) + len) % len; let lo = 0, hi = pts.length; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; } const t = (s - S[lo]) / ((S[lo + 1] || len) - S[lo] || 1); return DH[lo] + (DH[(lo + 1) % pts.length] - DH[lo]) * t; }
const slopeAt = (s) => (deckH(s + 4) - deckH(s - 4)) / 8;
export const PANO_GEOM = { ST, CAR_OFF, FLOOR, W, TL }; // t490: usado por src/bordo490.js (plataforma andável, figurantes, missões)
export const PANO_INFO = { len: PATH.len, cycle: CYCLE, vmax: VMAX, minR: PATH.minR, trainLen: TL, cars: NC, ceil: CEIL, deck: P.YB, stations: ST.map(s => s.name) };
function trainState(t) {
  let c = ((t % CYCLE) + CYCLE) % CYCLE;
  for (const L of LEGS) {
    if (c < P.dwell) return { s: ST[L.from].s, v: 0, at: L.from, left: P.dwell - c, next: L.to };
    c -= P.dwell; if (c < L.T) { const a = legS(L.d, c), b = legS(L.d, c + 0.05); return { s: ST[L.from].s + a, v: (b - a) / 0.05, at: null, eta: L.T - c, next: L.to }; } c -= L.T;
  }
  return { s: ST[0].s, v: 0, at: 0, left: 0, next: 1 };
}

// ---- conteúdo a bordo: lições de inglês e quiz da cidade
const EN = [['Bom dia!', 'Good morning!'], ['Onde fica a praia?', 'Where is the beach?'], ['Quanto custa?', 'How much is it?'], ['Eu queria um suco, por favor.', 'I would like a juice, please.'], ['Próxima estação', 'Next station'],
  ['Obrigado(a)!', 'Thank you!'], ['Que vista linda!', 'What a beautiful view!'], ['Posso tirar uma foto?', 'Can I take a picture?'], ['ilha', 'island'], ['ponte', 'bridge'], ['trem', 'train'], ['barco', 'boat'],
  ['armadura', 'armor'], ['estrelas', 'stars'], ['mar', 'sea'], ['Estou perdido(a).', 'I am lost.'], ['A que horas o trem sai?', 'What time does the train leave?'], ['janela', 'window'], ['pôr do sol', 'sunset'], ['Vamos para a praia!', "Let's go to the beach!"]];
const QUIZ = [['Qual é o nome da pista de drift sobre o mar?', 'Ponte do Mar', 'Linha Branca', 'Raia das Lanchas'], ['Qual avenida passa ao lado da praia?', 'Ocean Drive', 'Rua do Centro', 'Estrada dos Glades'],
  ['Onde fica o Encontro de Clássicos?', 'Na praia, ao norte', 'No Centro', 'No Atol Turquesa'], ['Qual ilha tem uma lagoa azul com flamingos?', 'Atol Turquesa', 'Ilha do Morro', 'Ilha Comprida'],
  ['Como se chama o metrô branco que liga a ilha ao Centro?', 'Linha Branca', 'Linha Panorâmica', 'Linha Glades'], ['Onde os jacarés tomam sol?', 'Nos Glades e na Ilha dos Jacarés', 'Na Ocean Drive', 'No Píer'],
  ['Quanto tempo leva a volta completa da Linha Panorâmica?', 'Cerca de 30 minutos', 'Cerca de 5 minutos', 'Cerca de 2 horas'], ['Qual é a corrida de lanchas da baía?', 'Raia das Lanchas', 'Copa Jet Maré', 'Ponte do Mar'],
  ['Em qual vagão fica a loja de armaduras?', 'Vagão Lojas', 'Vagão Espaço', 'Mirante da Cidade'], ['Por que o viaduto do metrô é tão alto?', 'Para barcos e jet skis passarem por baixo', 'Para fugir da chuva', 'Para os aviões pousarem'],
  ['Qual corrida de jet ski acontece perto da praia?', 'Copa Jet Maré', 'Raia das Lanchas', 'Volta da Ilha'], ['Onde ficam os arranha-céus mais altos?', 'No Centro', 'Na Ilha Estrela', 'Nos Glades']];
const SPACE = ['🪐 Saturno tem anéis feitos de gelo e rocha.', '🌕 A Lua se afasta da Terra cerca de 4 cm por ano.', '☀️ A luz do Sol leva uns 8 minutos para chegar aqui.', '⭐ As estrelas que você vê à noite são sóis bem distantes.', '🔴 Marte tem o maior vulcão do Sistema Solar.', '🌌 A Via Láctea tem centenas de bilhões de estrelas.'];
const shuffle = (a, r = Math.random) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function loadData() { try { return Object.assign({ en: 0, quiz: 0, ok: 0, trips: 0, snacks: 0 }, JSON.parse(localStorage.getItem(P.key) || '{}')); } catch (e) { return { en: 0, quiz: 0, ok: 0, trips: 0, snacks: 0 }; } }

export class Panoramico {
  constructor(G) {
    this.G = G; this.built = false; this.ride = null; this.wait = null; this.tOff = 0; this.boards = 0; this.trips = 0; this.CEIL = CEIL; this.len = PATH.len; this.cycle = CYCLE; this.TL = TL; this.NC = NC;
    this.stations = ST; this.view = 'corpo'; this.data = loadData(); this.calls = 0; this.lastCall = null; this.inner = {}; this._near = null;
    HOOKS.map.push((g, X, Z) => { g.save(); g.lineJoin = 'round'; g.strokeStyle = 'rgba(42,26,5,.85)'; g.lineWidth = 7; const line = () => { g.beginPath(); PATH.pts.forEach((p, i) => i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1]))); g.closePath(); }; line(); g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 3.5; line(); g.stroke(); g.font = '16px sans-serif'; g.textAlign = 'center'; for (const s of ST) { g.fillStyle = '#2a1a05'; g.beginPath(); g.arc(X(s.kx), Z(s.kz), 11, 0, 7); g.fill(); g.strokeStyle = '#ffd27a'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#fff'; g.fillText(P.icon, X(s.kx), Z(s.kz) + 6); } g.restore(); });
    try { G.ui && G.ui.refreshMap && G.ui.refreshMap(); } catch (e) { }
    for (const s of ST) addBox(s.kx - 1.5, s.kz - 1.5, s.kx + 1.5, s.kz + 1.5, FLOOR + 3);
    const card = this.card = document.createElement('div'); card.id = 'panoCard'; card.style.zIndex = '10' /* t500: o cartão do metrô fica acima da barra de ícones (z 9), senão o botão do mapa cobria "Sentar" no desktop */; card.hidden = true; (document.getElementById('hud') || document.body).appendChild(card);
    card.addEventListener('pointerdown', e => e.stopPropagation()); card.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); this.button(b.dataset.a); });
    { const cb = this.camBtn = document.createElement('button'); cb.id = 'panoCamBtn'; cb.type = 'button'; cb.hidden = true; cb.textContent = '🎥 1/3'; cb.title = 'Trocar câmera do trem (N)'; cb.setAttribute('aria-label', 'Trocar câmera do trem');
      Object.assign(cb.style, { position: 'fixed', right: 'calc(env(safe-area-inset-right,0px) + 12px)', top: '50%', transform: 'translateY(-50%)', zIndex: 8, padding: '10px 12px', borderRadius: '14px', border: '2px solid #ffd27a', background: 'rgba(24,16,4,.62)', color: '#fff', font: '700 15px system-ui,sans-serif', pointerEvents: 'auto' });
      document.body.appendChild(cb); cb.addEventListener('pointerdown', e => e.stopPropagation()); cb.addEventListener('click', e => { e.stopPropagation(); if (this.ride) this.cycleCam(); });
      addEventListener('keydown', e => { if (e.code === 'KeyN' && this.ride && !this.G.paused) { this.cycleCam(); e.preventDefault(); } }); this.mkExit(); }
    const pn = this.panel = document.createElement('div'); pn.id = 'panoPanel'; pn.hidden = true; document.body.appendChild(pn);
    for (const ev of ['pointerdown', 'touchstart', 'wheel', 'keydown']) pn.addEventListener(ev, e => e.stopPropagation(), { passive: true });
    pn.addEventListener('click', e => this.panelClick(e));
  }
  // ------------------------------------------------------------ estado dos trens
  now() { return this.G.t + this.tOff; }
  stateOf(k) { return trainState(this.now() + k * CYCLE / P.trains); }
  carPose(st, i) { const c = pathAt(st.s + CAR_OFF[i]); return { x: c.x, z: c.z, h: c.h }; }
  trainPose() { const k = this.ride ? this.ride.k : 0; const st = this.stateOf(k), c = pathAt(st.s); return { x: c.x, z: c.z, y: FLOOR + deckH(st.s), h: c.h, v: st.v }; }
  carOf(lz) { return Math.max(0, Math.min(NC - 1, Math.round((CAR_OFF[0] - lz) / PITCH))); }
  // local do trem (lx = lado, lz = ao longo do trem inteiro) → mundo, pelo vagão em que o ponto está
  toWorld(st, lx, lz, i = this.carOf(lz)) { const c = this.carPose(st, i), al = lz - CAR_OFF[i], co = Math.cos(c.h), si = Math.sin(c.h), sc = st.s + CAR_OFF[i]; return [c.x + co * lx + si * al, c.z - si * lx + co * al, c.h, FLOOR + deckH(sc) + al * slopeAt(sc)]; }
  // ------------------------------------------------------------ montagem
  build() {
    if (this.built) return; this.built = true; const G = this.G, lo = (G.Q || {}).level === 'low', g = this.g = new THREE.Group(); g.name = 'panoramico'; G.scene.add(g); this.lo = lo;
    const white = lo ? new THREE.MeshStandardMaterial({ color: P.body, roughness: 0.3, metalness: 0.1 }) : new THREE.MeshPhysicalMaterial({ color: P.body, roughness: 0.22, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08 });
    const beamM = new THREE.MeshStandardMaterial({ color: 0xf6f4ef, roughness: 0.42 }), ledM = new THREE.MeshBasicMaterial({ color: P.led, toneMapped: false }), glassM = new THREE.MeshStandardMaterial({ color: P.glass, roughness: 0.04, metalness: 0.5, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide }), accM = new THREE.MeshStandardMaterial({ color: P.accent, roughness: 0.4 }), darkM = new THREE.MeshStandardMaterial({ color: 0x1b1f26, roughness: 0.6 });
    const noseGlass = new THREE.MeshStandardMaterial({ color: 0x0b1620, roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide });
    this.mats = { white, beamM, ledM, glassM, accM, darkM, noseGlass, carM: P.cars.map(c => new THREE.MeshStandardMaterial({ color: c.col, roughness: 0.35, emissive: c.col, emissiveIntensity: 0.15 })) };
    this.buildColumns(); this.buildBeam(); this.buildStations();
    this.trains = []; for (let k = 0; k < P.trains; k++) this.trains.push({ k, cars: null, st: null, vis: false, d: 1e9 }); this.buildLod(); // t498: vagões completos só para o trem em que o jogador está
  }
  // rotas de barcos da IA (as colunas ficam longe delas: lanchas e jet skis passam por baixo do viaduto)
  boatLanes() {
    const G = this.G, L = [];
    try { const J = G.jetRace; if (J && J.px) { const a = []; for (let i = 0; i < J.N; i += 2) a.push([J.px[i], J.pz[i]]); L.push({ n: 'Copa Jet Maré', pts: a, closed: true }); } } catch (e) { }
    try { L.push({ n: 'Raia das Lanchas', pts: BOAT_RACE.pts.map(p => [p[0], p[1]]), closed: true }); } catch (e) { }
    try { for (const b of (G.ilhas && G.ilhas.boatsP) || []) { const a = []; for (let k = 0; k < 48; k++) a.push([b.I.x + Math.cos(k / 48 * 6.283) * b.r, b.I.z + Math.sin(k / 48 * 6.283) * b.r]); L.push({ n: 'barco das ilhas', pts: a, closed: true }); } } catch (e) { }
    { const a = []; for (let k = 0; k < 48; k++) a.push([-130 + Math.cos(k / 48 * 6.283) * 62, 215 + Math.sin(k / 48 * 6.283) * 110]); L.push({ n: 'lanchas da Linha Branca', pts: a, closed: true }); }
    return L;
  }
  laneDist(x, z) { let d = 1e9; for (const ln of this.lanes) { const a = ln.pts, n = a.length; for (let i = 0; i < n - (ln.closed ? 0 : 1); i++) { const p = a[i], q = a[(i + 1) % n], vx = q[0] - p[0], vz = q[1] - p[1], l2 = vx * vx + vz * vz || 1; let t = ((x - p[0]) * vx + (z - p[1]) * vz) / l2; t = Math.max(0, Math.min(1, t)); const dd = Math.hypot(x - p[0] - vx * t, z - p[1] - vz * t); if (dd < d) d = dd; } } return d; }
  colOk(x, z) {
    const G = this.G;
    for (const [ox, oz] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]]) { if (isRoad(x + ox, z + oz) || onPier(x + ox, z + oz) || onBridge(x + ox, z + oz)) return false; }
    if (Math.abs(z - 215) < 8 && x > -290 && x < 50) return false; // Linha Branca
    if (inTrackZone(x, z, 6)) return false;
    // t516: nenhuma coluna da ponte do trem dentro da faixa/zebras/muros do Circuito Solara Bay ou Autódromo
    try { if (G.serp && G.serp.locate) { const ls = G.serp.locate(x, z); if (ls && Math.abs(ls.lat) < 15.5) return false; } } catch (e) { }
    try { if (G.track && G.track.locate) { const lt = G.track.locate(x, z); if (lt && Math.abs(lt.lat) < 15.5) return false; } } catch (e) { }
    try { if (G.ponte) for (const [ox, oz] of [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7]]) if (G.ponte.groundAt(x + ox, z + oz) != null) return false; } catch (e) { }
    for (const b of this.nearBoxes) if (x > b.x0 - 1.6 && x < b.x1 + 1.6 && z > b.z0 - 1.6 && z < b.z1 + 1.6) return false;
    if (this.laneDist(x, z) < 16) return false;
    return true;
  }
  buildColumns() {
    this.lanes = this.boatLanes();
    // caixas (prédios, muros) perto do trilho, para as colunas não entrarem neles
    this.nearBoxes = []; for (const b of BOXES) { if (b.boatOnly || b.h < 1) continue; const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, r = Math.hypot(b.x1 - b.x0, b.z1 - b.z0) / 2 + 6; let near = false; for (let i = 0; i < PATH.pts.length; i += 4) { const q = PATH.pts[i]; if (Math.abs(q[0] - cx) < r + 8 && Math.abs(q[1] - cz) < r + 8) { near = true; break; } } if (near) this.nearBoxes.push(b); }
    const cols = this.cols = []; let s = 0;
    while (s < PATH.len) {
      const q0 = pathAt(s), water = surfaceY(q0.x, q0.z) < -0.45, step = water ? 44 : 36; let got = null;
      if (!ST.some(t => sDist(s, t.s) < TL / 2 + 6)) for (const o of [0, 2, -2, 4, -4, 6, -6, 8, -8, 10, -10, 12, -12, 14, -14]) { const q = pathAt(s + o); if (this.colOk(q.x, q.z)) { got = { ...q, s: s + o }; break; } }
      if (got) { got.water = surfaceY(got.x, got.z) < -0.45; got.gy = Math.max(WATER_Y - 3, surfaceY(got.x, got.z)); cols.push(got); got.dh = deckH(got.s); addBox(got.x - 1.1, got.z - 1.1, got.x + 1.1, got.z + 1.1, P.YB - 1.8 + got.dh, got.water); s = got.s + step; } else s += 6;
    }
    const shaft = new THREE.CylinderGeometry(0.72, 1.0, 1, 14, 1).translate(0, 0.5, 0), cap = merged([bx(3.4, 1.0, 1.7, 0, -0.5, 0), bx(1.9, 0.5, 1.9, 0, -1.25, 0)]);
    const im = new THREE.InstancedMesh(shaft, this.mats.beamM, cols.length), ic = new THREE.InstancedMesh(cap, this.mats.beamM, cols.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    cols.forEach((c, i) => { const top = P.YB - 1.8 + c.dh, hh = top - c.gy, th = 1 + c.dh / 45; Q.setFromAxisAngle(up, c.h); M.compose(new THREE.Vector3(c.x, c.gy, c.z), Q, new THREE.Vector3(th, hh, th)); im.setMatrixAt(i, M); M.compose(new THREE.Vector3(c.x, top, c.z), Q, new THREE.Vector3(1, 1, 1)); ic.setMatrixAt(i, M); });
    im.receiveShadow = true; im.computeBoundingSphere(); ic.computeBoundingSphere(); this.g.add(im, ic); this.colMesh = im;
  }
  buildBeam() {
    // viga branca em trechos de 8 m, fundidos em blocos de ~400 m (cada bloco some longe da câmera)
    this.chunks = []; const SEG = 8, PER = 50;
    for (let s0 = 0; s0 < PATH.len; s0 += SEG * PER) {
      const beam = [], led = []; let cx = 0, cz = 0, n = 0;
      for (let s = s0; s < Math.min(PATH.len, s0 + SEG * PER); s += SEG) { const a = pathAt(s), b = pathAt(Math.min(s + SEG, PATH.len)), mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, h = Math.atan2(b.x - a.x, b.z - a.z), L = Math.hypot(b.x - a.x, b.z - a.z) + 0.35;
        const dh = deckH(s + SEG / 2), sl = -Math.atan((deckH(Math.min(s + SEG, PATH.len)) - deckH(s)) / SEG); beam.push(new THREE.BoxGeometry(2.6, 1.8, L).rotateX(sl).rotateY(h).translate(mx, P.YB - 0.9 + dh, mz), new THREE.BoxGeometry(3.4, 0.25, L).rotateX(sl).rotateY(h).translate(mx, P.YB - 1.65 + dh, mz));
        for (const sd of [-1, 1]) led.push(new THREE.BoxGeometry(0.03, 0.08, L).translate(sd * 1.32, 0, 0).rotateX(sl).rotateY(h).translate(mx, P.YB - 0.35 + dh, mz)); cx += mx; cz += mz; n++; }
      const grp = new THREE.Group(); const bm = new THREE.Mesh(merged(beam), this.mats.beamM); bm.receiveShadow = true; grp.add(bm, new THREE.Mesh(merged(led), this.mats.ledM)); this.g.add(grp); this.chunks.push({ g: grp, x: cx / n, z: cz / n });
    }
  }
  buildStations() {
    const { white, glassM, ledM, accM } = this.mats, g = this.g, PL = TL + 6; const stW = [], stG = [], stL = [], stA = [];
    for (const st of ST) { const c = pathAt(st.s); const n = [Math.cos(c.h), -Math.sin(c.h)]; const side = Math.sign((st.kx - c.x) * n[0] + (st.kz - c.z) * n[1]) || 1; st.side = side; const off = side * (W / 2 + 1.8);
      const plat = (sx, sy, sz, ax, y, al) => new THREE.BoxGeometry(sx, sy, sz).translate(ax, y, al).rotateY(c.h).translate(c.x, 0, c.z);
      stW.push(plat(3.4, 0.4, PL, off, FLOOR - 0.2, 0), plat(0.25, 0.3, PL, off + side * 1.7, CEIL + FLOOR + 0.3, 0), plat(4.4, 0.14, PL + 2, off - side * 0.3, CEIL + FLOOR + 0.6, 0));
      stG.push(plat(0.04, 2.6, PL, off + side * 1.68, FLOOR + 1.3, 0)); stL.push(plat(0.06, 0.06, PL, side * (W / 2 + 0.06), FLOOR + 0.03, 0), plat(0.08, 0.08, PL + 2, off + side * 1.9, CEIL + FLOOR + 0.5, 0));
      for (let al = -PL / 2 + 3; al <= PL / 2 - 3; al += 12) stW.push(plat(0.2, CEIL + 0.4, 0.2, off + side * 1.6, FLOOR + CEIL / 2 + 0.2, al));
      // pilares da plataforma até o chão / mar
      for (let al = -PL / 2 + 8; al <= PL / 2 - 8; al += 24) { const px = c.x + n[0] * off + Math.sin(c.h) * al, pz = c.z + n[1] * off + Math.cos(c.h) * al, gy = Math.max(WATER_Y - 3, surfaceY(px, pz)); stW.push(new THREE.CylinderGeometry(0.45, 0.7, FLOOR - 0.4 - gy, 10).translate(px, (FLOOR - 0.4 + gy) / 2, pz)); }
      // passarela da plataforma até a torre do elevador (quiosque em terra)
      const ex = c.x + n[0] * (off + side * 1.7), ez = c.z + n[1] * (off + side * 1.7); const dx = st.kx - ex, dz = st.kz - ez, dl = Math.hypot(dx, dz), hh = Math.atan2(dx, dz), mx = (st.kx + ex) / 2, mz = (st.kz + ez) / 2;
      stW.push(new THREE.BoxGeometry(2.6, 0.35, dl).rotateY(hh).translate(mx, FLOOR - 0.18, mz)); for (const sd of [-1, 1]) { stG.push(new THREE.BoxGeometry(0.04, 1.2, dl).translate(sd * 1.28, 0, 0).rotateY(hh).translate(mx, FLOOR + 0.6, mz)); stL.push(new THREE.BoxGeometry(0.05, 0.05, dl).translate(sd * 1.28, 0, 0).rotateY(hh).translate(mx, FLOOR + 1.22, mz)); }
      for (let k = 12; k < dl - 4; k += 16) { const px = ex + dx * k / dl, pz = ez + dz * k / dl, gy = Math.max(WATER_Y - 3, surfaceY(px, pz)); stW.push(new THREE.CylinderGeometry(0.3, 0.45, FLOOR - gy, 8).translate(px, (FLOOR + gy) / 2, pz)); }
      const ky = surfaceY(st.kx, st.kz); stG.push(bx(2.8, FLOOR + 3 - ky, 2.8, st.kx, (FLOOR + 3 + ky) / 2, st.kz)); stW.push(bx(3.2, 0.35, 3.2, st.kx, ky + 0.17, st.kz), bx(3.2, 0.4, 3.2, st.kx, FLOOR + 3.2, st.kz)); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) stA.push(bx(0.16, FLOOR + 3.2 - ky, 0.16, st.kx + a * 1.5, (FLOOR + 3.2 + ky) / 2, st.kz + b * 1.5));
      const tex = canvasTex(512, 160, (cx, w, h) => { cx.fillStyle = '#1d1405'; cx.fillRect(0, 0, w, h); cx.fillStyle = '#ffb547'; cx.fillRect(0, h - 10, w, 10); cx.fillStyle = '#fff'; let fs = 52; cx.font = `800 ${fs}px sans-serif`; while (cx.measureText(st.name).width > w - 30 && fs > 20) { fs -= 2; cx.font = `800 ${fs}px sans-serif`; } cx.textAlign = 'center'; cx.fillText(st.name, w / 2, 70); let f2 = 28; cx.font = `600 ${f2}px sans-serif`; while (cx.measureText(st.tag).width > w - 24 && f2 > 14) { f2 -= 1; cx.font = `600 ${f2}px sans-serif`; } cx.fillStyle = '#ffe2a8'; cx.fillText(st.tag, w / 2, 122); });
      const sm = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide }); for (const [y, ww] of [[ky + 3.4, 3.4], [FLOOR + 3.9, 3.4]]) for (const r of [0, Math.PI / 2]) { const pm = new THREE.Mesh(new THREE.PlaneGeometry(ww, ww * 0.31), sm); pm.position.set(st.kx, y, st.kz); pm.rotation.y = r; pm.translateZ(1.62); g.add(pm); const p2 = pm.clone(); p2.rotation.y = r + Math.PI; p2.position.set(st.kx, y, st.kz); p2.translateZ(1.62); g.add(p2); }
      for (const al of [-30, 0, 30]) { const big = new THREE.Mesh(new THREE.PlaneGeometry(8, 2.5), sm); big.position.set(c.x + n[0] * (off + side * 1.62) + Math.sin(c.h) * al, FLOOR + 4.2, c.z + n[1] * (off + side * 1.62) + Math.cos(c.h) * al); big.rotation.y = c.h + Math.PI / 2; g.add(big); }
    }
    const sw = new THREE.Mesh(merged(stW), white); sw.receiveShadow = true; g.add(sw); g.add(new THREE.Mesh(merged(stG), glassM), new THREE.Mesh(merged(stL), ledM), new THREE.Mesh(merged(stA), accM));
  }
  // ------------------------------------------------------------ trem: 5 vagões de 19,2 m ligados por passagens (~100 m)
  carGeo(kind) { // kind: 'f' frente (nariz de vidro), 'm' meio, 'b' fundo (nariz branco)
    this._cg = this._cg || {}; if (this._cg[kind]) return this._cg[kind];
    const shell = [], glass = [], led = [], dark = [], acc = [], nose = [], gang = [];
    shell.push(bx(2.4, 1.0, CL, 0, -0.6, 0), bx(W, 0.16, CL, 0, -0.08, 0));
    for (const s of [-1, 1]) { shell.push(bx(0.12, 0.9, CL, s * (W / 2 - 0.06), 0.45, 0)); for (let z = -HC + 0.8; z <= HC - 0.79; z += (CL - 1.6) / 6) shell.push(bx(0.12, CEIL - 1.4, 0.16, s * (W / 2 - 0.06), 0.9 + (CEIL - 1.4) / 2, z));
      shell.push(bx(1.05, 0.5, CL, s * (W / 2 - 0.52), CEIL - 0.25, 0)); glass.push(bx(0.03, CEIL - 1.4, CL - 0.2, s * (W / 2 - 0.03), 0.9 + (CEIL - 1.4) / 2, 0));
      led.push(bx(0.02, 0.05, CL, s * (W / 2 + 0.01), 0.93, 0), bx(0.02, 0.05, CL, s * (W / 2 + 0.01), CEIL - 0.52, 0)); acc.push(bx(0.03, 0.24, CL, s * (W / 2 + 0.006), 0.55, 0)); }
    glass.push(bx(W - 2.1, 0.03, CL - 0.3, 0, CEIL - 0.04, 0));
    // paredes das pontas com porta de passagem (1,6 m x 2,5 m)
    for (const e of [-1, 1]) { const z = e * HC, outer = (kind === 'f' && e > 0) || (kind === 'b' && e < 0);
      if (kind === 'f' && e > 0) { glass.push(bx(W - 0.2, CEIL - 0.3, 0.04, 0, CEIL / 2, z)); shell.push(bx(W, 0.3, 0.14, 0, CEIL - 0.15, z)); continue; } // frente toda de vidro (mirante)
      for (const s of [-1, 1]) shell.push(bx(1.1, CEIL, 0.14, s * 1.35, CEIL / 2, z)); shell.push(bx(1.6, CEIL - 2.5, 0.14, 0, 2.5 + (CEIL - 2.5) / 2, z));
      if (outer) glass.push(bx(1.6, 2.5, 0.04, 0, 1.25, z)); }
    if (kind !== 'b') { gang.push(bx(1.9, 0.1, GAP + 0.4, 0, 2.9, -HC - GAP / 2)); for (const s of [-1, 1]) gang.push(bx(0.1, 2.9, GAP + 0.4, s * 0.9, 1.45, -HC - GAP / 2)); // t499: passagem clara e aberta (antes era um bloco escuro = porta preta)
 shell.push(bx(1.8, 0.16, GAP + 0.4, 0, -0.08, -HC - GAP / 2)); }
    const NOSE = 4.6;
    if (kind === 'f') { nose.push(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(W / 2, CEIL / 2, NOSE).translate(0, CEIL / 2, HC)); shell.push(new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1.25, 0.6, NOSE * 0.8).translate(0, -0.45, HC)); }
    if (kind === 'b') { shell.push(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2).scale(W / 2, CEIL / 2, NOSE).translate(0, CEIL / 2 - 0.2, -HC)); dark.push(new THREE.SphereGeometry(1.01, 20, 8, 0, Math.PI * 2, 0.15, 0.9).rotateX(-Math.PI / 2).scale(W / 2 * 0.97, CEIL / 2 * 0.8, NOSE).translate(0, CEIL / 2 + 0.2, -HC)); }
    const o = { shell: merged(shell), glass: merged(glass), led: merged(led), dark: dark.length ? merged(dark) : null, acc: merged(acc), nose: nose.length ? merged(nose) : null, gang: gang.length ? merged(gang) : null };
    return (this._cg[kind] = o);
  }
  // t498: trens "de fundo": 1 InstancedMesh por vagão (cada posição = 1 trem), só casca + cores por vértice (sem interior, vidro opaco)
  buildLod() {
    const cl = (g, c, n = 1) => { const k = g.attributes.position.count, a = new Float32Array(k * 3), col = new THREE.Color(c).multiplyScalar(n); for (let i = 0; i < k; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } return a; };
    const lm = this.lodMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.15, emissive: 0x16202a }); this.lod = [];
    for (let i = 0; i < NC; i++) { const G0 = this.carGeo(i === 0 ? 'f' : i === NC - 1 ? 'b' : 'm'); const parts = [[G0.shell, P.body, 1], [G0.glass, P.glass, 0.45], [G0.led, P.led, 1], [G0.acc, P.cars[i].col, 1], [G0.dark, 0x0b1620, 1], [G0.nose, 0x0b1620, 1], [G0.gang, 0xdfe6ee, 1]].filter(q => q[0]);
      const pos = [], nor = [], col = []; for (const [g, c, n] of parts) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); col.push(...cl(g, c, n)); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeBoundingSphere();
      const im = new THREE.InstancedMesh(geo, lm, P.trains); im.count = 0; im.frustumCulled = false; im.castShadow = false; im.name = 'panoLod' + i; this.g.add(im); this.lod.push(im); }
  }
  ensureFull(T) { if (!T.cars) { const B = this.buildTrain(T.k); T.cars = B.cars; T.doors = B.doors; } return T; }
  buildTrain(k) {
    const M = this.mats, cars = [], doors = [];
    for (let i = 0; i < NC; i++) { const G0 = this.carGeo(i === 0 ? 'f' : i === NC - 1 ? 'b' : 'm'), cg = new THREE.Group(); this.g.add(cg);
      const body = new THREE.Mesh(G0.shell, M.white); body.castShadow = !this.lo; cg.add(body, new THREE.Mesh(G0.glass, M.glassM), new THREE.Mesh(G0.led, M.ledM), new THREE.Mesh(G0.acc, M.carM[i]));
      if (G0.dark) cg.add(new THREE.Mesh(G0.dark, M.darkM)); if (G0.nose) cg.add(new THREE.Mesh(G0.nose, M.noseGlass));
      if (G0.gang) cg.add(new THREE.Mesh(G0.gang, M.gangM || (M.gangM = new THREE.MeshStandardMaterial({ color: 0xdfe6ee, roughness: 0.6, side: THREE.DoubleSide }))));
      // t499: portas automáticas de vidro com contorno neon nas passagens entre vagões (abrem sozinhas a ~1,9 m; só visual, nunca bloqueiam)
      for (const e of [-1, 1]) { if ((i === 0 && e > 0) || (i === NC - 1 && e < 0)) continue; const dg = new THREE.Group(); dg.position.z = e * (HC - 0.12); cg.add(dg);
        dg.add(new THREE.Mesh(this.doorFrameGeo || (this.doorFrameGeo = merged([bx(0.06, 2.5, 0.06, 0.82, 1.25, 0), bx(0.06, 2.5, 0.06, -0.82, 1.25, 0), bx(1.7, 0.06, 0.06, 0, 2.5, 0), bx(1.7, 0.04, 0.06, 0, 0.03, 0)])), M.neonC || (M.neonC = new THREE.MeshBasicMaterial({ color: 0x29f0ff, toneMapped: false }))));
        const leaves = [-1, 1].map(s => { const lg = new THREE.Group(); lg.add(new THREE.Mesh(this.leafGeo || (this.leafGeo = bx(0.8, 2.44, 0.03, 0, 1.24, 0)), M.doorGlass || (M.doorGlass = new THREE.MeshStandardMaterial({ color: 0x9fe8ff, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide, emissive: 0x0a3040 }))));
          lg.add(new THREE.Mesh(this.leafEdge || (this.leafEdge = merged([bx(0.03, 2.44, 0.05, 0.385, 1.24, 0), bx(0.8, 0.03, 0.05, 0, 2.45, 0), bx(0.8, 0.03, 0.05, 0, 0.04, 0)])), M.neonM || (M.neonM = new THREE.MeshBasicMaterial({ color: 0xff3fa8, toneMapped: false })))); lg.scale.x = -s; lg.position.x = s * 0.4; lg.userData.s = s; dg.add(lg); return lg; });
        doors.push({ i, lz: CAR_OFF[i] + e * HC, leaves, o: 0 }); }
      cars.push(cg); }
    return { k, cars, doors, st: null, vis: true };
  }
  placeTrains(cx, cz) {
    let nearK = -1, nd = 1e9; const riding = this.ride ? this.ride.k : -1, lo = this.lo, m4 = this._m4 || (this._m4 = new THREE.Matrix4()), eu = this._eu || (this._eu = new THREE.Euler(0, 0, 0, 'YXZ')), qq = this._qq || (this._qq = new THREE.Quaternion()), vv = this._vv || (this._vv = new THREE.Vector3()), sc1 = this._sc1 || (this._sc1 = new THREE.Vector3(1, 1, 1)), cnt = this._cnt || (this._cnt = new Array(NC).fill(0)); cnt.fill(0);
    for (const T of this.trains) { const st = T.st = this.stateOf(T.k), c = pathAt(st.s), d = Math.hypot(cx - c.x, cz - c.z); const full = T.k === riding; const vis = full || d < (lo ? 550 : 650); T.vis = vis; T.d = d; if (d < nd) { nd = d; nearK = T.k; }
      if (T.cars) { const show = full; for (const cg of T.cars) cg.visible = show; }
      if (!vis) continue; // t498: trem longe = nenhum cálculo de pose e nenhuma chamada de desenho
      if (full) { this.ensureFull(T); for (const cg of T.cars) cg.visible = true; }
      for (let i = 0; i < NC; i++) { const q = this.carPose(st, i), sc = st.s + CAR_OFF[i];
        if (full) { const cg = T.cars[i]; cg.position.set(q.x, FLOOR + deckH(sc), q.z); cg.rotation.order = 'YXZ'; cg.rotation.y = q.h; cg.rotation.x = -Math.atan(slopeAt(sc)); }
        else { eu.set(-Math.atan(slopeAt(sc)), q.h, 0, 'YXZ'); qq.setFromEuler(eu); vv.set(q.x, FLOOR + deckH(sc), q.z); m4.compose(vv, qq, sc1); this.lod[i].setMatrixAt(cnt[i]++, m4); } } }
    for (let i = 0; i < NC; i++) { const im = this.lod[i]; im.count = cnt[i]; im.instanceMatrix.needsUpdate = true; }
    return { nearK, nd };
  }
  // ------------------------------------------------------------ interiores temáticos (só o vagão do jogador e os vizinhos)
  buildInterior(i) {
    const C = P.cars[i], g = new THREE.Group(), own = []; const std = (c, o = {}) => { const m = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6 }, o)); own.push(m); return m; };
    const add = (geoList, m) => { if (!geoList.length) return; const ms = new THREE.Mesh(merged(geoList), m); g.add(ms); own.push(ms.geometry); return ms; };
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.25, CL - 0.2).rotateX(-Math.PI / 2).translate(0, 0.01, 0), std(C.floor, { roughness: 0.75 })); g.add(fl); own.push(fl.geometry);
    const barM = std(0xc9ced4, { roughness: 0.3, metalness: 0.8 }), seatM = std(C.seat, { roughness: 0.7 }), seats = [], bars = [], props = [], glow = [];
    const bl = (this.benches || (this.benches = {}))[i] = []; const seatAt = (s, z, len = 2.4) => bl.push({ s, z, len }) && seats.push(bx(0.55, 0.45, len, s * (W / 2 - 0.42), 0.22, z), bx(0.1, 0.45, len, s * (W / 2 - 0.17), 0.68, z));
    const npcs = []; let ni = i * 31; const sitNpc = (s, z) => { if (R(ni++ + 3) < 0.55) { const bn = bl.find(q => q.s === s && q.z === z); if (bn) bn.taken = true; } if (R(ni - 1 + 3) < 0.55) npcs.push({ x: s * (W / 2 - 0.48), z: z + (R(ni) - 0.5) * 1.2, h: s > 0 ? Math.PI / 2 : -Math.PI / 2, mode: 'sit', ph: R(ni) * 6, man: R(ni + 7) < 0.5 }); };
    for (const z of [-HC + 2, HC - 2]) bars.push(new THREE.CylinderGeometry(0.03, 0.03, CEIL - 0.6, 8).translate(0.9, (CEIL - 0.6) / 2, z), new THREE.CylinderGeometry(0.03, 0.03, CEIL - 0.6, 8).translate(-0.9, (CEIL - 0.6) / 2, z));
    bars.push(bx(0.04, 0.04, CL - 2, 0.6, 2.25, 0), bx(0.04, 0.04, CL - 2, -0.6, 2.25, 0)); for (let z = -HC + 3; z < HC - 2; z += 3) for (const s of [-1, 1]) bars.push(bx(0.04, CEIL - 2.25, 0.04, s * 0.6, 2.25 + (CEIL - 2.25) / 2, z));
    glow.push(bx(0.12, 0.03, CL - 1, W / 2 - 1.1, CEIL - 0.52, 0), bx(0.12, 0.03, CL - 1, -W / 2 + 1.1, CEIL - 0.52, 0));
    const zones = [];
    if (C.id === 'mirante') {
      for (const z of [-5.5, -2.5, 0.5, 3.5]) for (const s of [-1, 1]) { seatAt(s, z, 2.2); sitNpc(s, z); }
      // poltronas viradas para o vidro da frente
      for (const s of [-1, 1]) seats.push(bx(0.9, 0.45, 0.6, s * 1.1, 0.22, HC - 1.4), bx(0.9, 0.7, 0.1, s * 1.1, 0.75, HC - 1.75));
      this.mapT = this.mapT || canvasTex(512, 320, () => { }); this.drawMapBoard(true); const mm = new THREE.MeshBasicMaterial({ map: this.mapT, toneMapped: false }); own.push(mm); const mp = new THREE.Mesh(new THREE.PlaneGeometry(1.6 * 1.6, 1.6), mm); mp.position.set(0, 3.55, -HC + 0.1); g.add(mp); own.push(mp.geometry);
      zones.push({ a: 'mapa', z0: -HC, z1: HC });
    } else if (C.id === 'ilhas') {
      for (const z of [-7, 6.5]) for (const s of [-1, 1]) { seatAt(s, z, 2.2); sitNpc(s, z); }
      const trunkM = std(0x8a6a44, { roughness: 0.9 }), leafM = std(0x2f9e44, { roughness: 0.8, side: THREE.DoubleSide }), potM = std(0xf1e3c6), trunks = [], leaves = [], pots = [];
      for (const [s, z] of [[1, -3.8], [-1, -3.8], [1, 3.4], [-1, 3.4]]) { const x = s * (W / 2 - 0.45); pots.push(new THREE.CylinderGeometry(0.34, 0.28, 0.6, 12).translate(x, 0.3, z)); trunks.push(new THREE.CylinderGeometry(0.06, 0.09, 2.8, 8).translate(x, 2.0, z)); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; leaves.push(new THREE.PlaneGeometry(0.35, 1.5).translate(0, 0.75, 0).rotateX(1.1).rotateY(a).translate(x, 3.35, z)); } }
      add(pots, potM); add(trunks, trunkM); add(leaves, leafM);
      const aq = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.3, 3.6).translate(W / 2 - 0.5, 1.15, 0), std(0x3fd0e0, { transparent: true, opacity: 0.45, roughness: 0.05, depthWrite: false })); g.add(aq); own.push(aq.geometry); props.push(bx(0.66, 0.5, 3.7, W / 2 - 0.5, 0.25, 0)); const fish = []; for (let k = 0; k < 9; k++) fish.push(bx(0.18, 0.08, 0.04, W / 2 - 0.5 + (R(k) - 0.5) * 0.3, 0.75 + R(k + 3) * 0.8, (R(k + 5) - 0.5) * 3)); add(fish, std(0xff8a3c, { emissive: 0xff6a1c, emissiveIntensity: 0.3 }));
      const sand = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.14, 3.5).translate(W / 2 - 0.5, 0.57, 0), std(0xf2dfb0)); g.add(sand); own.push(sand.geometry);
      for (let k = 0; k < 2; k++) props.push(new THREE.CapsuleGeometry(0.24, 1.2, 4, 10).rotateZ(Math.PI / 2).translate(-W / 2 + 0.5, 0.35, -0.6 + k * 1.2)); // pufes de praia
      zones.push({ a: 'ilhas', z0: -HC, z1: HC });
    } else if (C.id === 'espaco') {
      for (const z of [-6.5, -3, 3, 6.5]) for (const s of [-1, 1]) { seatAt(s, z, 2.4); if (z !== 3) sitNpc(s, z); }
      const darkM2 = std(0x0b0e22, { roughness: 0.9, side: THREE.DoubleSide }); add([bx(W - 0.3, 0.05, CL - 0.4, 0, CEIL - 0.12, 0), bx(0.04, CEIL - 4.4, CL - 0.4, W / 2 - 0.12, 4.4 + (CEIL - 4.4) / 2 - 0.12, 0), bx(0.04, CEIL - 4.4, CL - 0.4, -W / 2 + 0.12, 4.4 + (CEIL - 4.4) / 2 - 0.12, 0)], darkM2);
      const sp = []; for (let k = 0; k < 420; k++) { const u = R(k * 3 + 1); if (u < 0.55) sp.push((R(k) - 0.5) * (W - 0.4), CEIL - 0.16, (R(k + 7) - 0.5) * (CL - 0.6)); else { const s = u < 0.78 ? 1 : -1; sp.push(s * (W / 2 - 0.16), 4.4 + R(k + 2) * (CEIL - 4.6), (R(k + 9) - 0.5) * (CL - 0.6)); } }
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); const pm = new THREE.PointsMaterial({ color: 0xffffff, size: 0.07, sizeAttenuation: true, toneMapped: false }); own.push(pg, pm); g.add(new THREE.Points(pg, pm));
      const planet = (r, c, x, y, z, ring) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), std(c, { emissive: c, emissiveIntensity: 0.35, roughness: 0.8 })); m.position.set(x, y, z); g.add(m); own.push(m.geometry); if (ring) { const rg = new THREE.Mesh(new THREE.RingGeometry(r * 1.4, r * 2.1, 40), std(0xe8d7a8, { side: THREE.DoubleSide, emissive: 0xe8d7a8, emissiveIntensity: 0.3 })); rg.rotation.x = -1.2; m.add(rg); own.push(rg.geometry); } bars.push(new THREE.CylinderGeometry(0.008, 0.008, CEIL - 0.1 - y - r, 4).translate(x, y + r + (CEIL - 0.1 - y - r) / 2, z)); };
      planet(0.5, 0xd9b26e, 0, 5.1, -4.5, true); planet(0.38, 0x2f7de1, 0.2, 5.3, 1.5); planet(0.14, 0xd8d8d8, 0.75, 5.6, 2.2); planet(0.3, 0xd0553b, -0.4, 5.25, 5.5);
      const tel = [new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6).translate(W / 2 - 0.5, 0.55, 0.3), new THREE.CylinderGeometry(0.11, 0.15, 1.0, 14).rotateX(-0.9).translate(W / 2 - 0.5, 1.35, 0.55)]; add(tel, std(0xeeeeee, { metalness: 0.6, roughness: 0.3 }));
      zones.push({ a: 'espaco', z0: -HC, z1: HC });
    } else if (C.id === 'licoes') {
      for (const z of [-6, -3.4, -0.8, 1.8]) { seats.push(bx(0.55, 0.45, 1.4, -(W / 2 - 0.42), 0.22, z), bx(0.6, 0.06, 1.4, -(W / 2 - 0.42) + 0.1, 0.78, z + 0.0)); sitNpc(-1, z); }
      for (const z of [6.5]) for (const s of [-1, 1]) { seatAt(s, z, 2.4); sitNpc(s, z); }
      this.lessonT = this.lessonT || canvasTex(512, 256, (cx, w, h) => { cx.fillStyle = '#123b20'; cx.fillRect(0, 0, w, h); cx.strokeStyle = '#c89b5a'; cx.lineWidth = 14; cx.strokeRect(0, 0, w, h); cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.font = '800 38px sans-serif'; cx.fillText('📚 Lições a bordo', w / 2, 62); cx.font = '600 26px sans-serif'; cx.fillStyle = '#e8ffe8'; cx.fillText('Inglês: Good morning! · Next station', w / 2, 116); cx.fillText('Quiz da cidade · prêmios em $', w / 2, 160); cx.fillStyle = '#ffd27a'; cx.fillText('Toque em 📚 ou 🧠 no cartão', w / 2, 208); });
      const lm = new THREE.MeshBasicMaterial({ map: this.lessonT, toneMapped: false }); own.push(lm); const lb = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), lm); lb.position.set(W / 2 - 0.12, 2.1, -2.2); lb.rotation.y = -Math.PI / 2; g.add(lb); own.push(lb.geometry); props.push(bx(0.06, 2.4, 4.6, W / 2 - 0.08, 2.1, -2.2));
      zones.push({ a: 'licoes', z0: -HC, z1: HC });
    } else if (C.id === 'lojas') {
      for (const z of [-7.2]) for (const s of [-1, 1]) { seatAt(s, z, 2.2); sitNpc(s, z); }
      const ctrM = std(0x2b2f38, { roughness: 0.35, metalness: 0.4 }); add([bx(0.5, 1.0, 5.2, W / 2 - 0.55, 0.5, -0.4), bx(0.6, 0.06, 5.3, W / 2 - 0.55, 1.03, -0.4)], ctrM);
      add([bx(0.45, 0.95, 2.2, W / 2 - 0.5, 0.48, 6.6), bx(0.5, 0.06, 2.3, W / 2 - 0.5, 0.98, 6.6)], std(0x7ac74f, { roughness: 0.6 }));
      const ped = []; for (const z of [-4.6, -1.6, 1.4, 4.2]) ped.push(new THREE.CylinderGeometry(0.4, 0.45, 0.25, 16).translate(-(W / 2 - 0.55), 0.12, z)); add(ped, std(0xe9e4da, { metalness: 0.3, roughness: 0.3 }));
      const sign = canvasTex(512, 128, (cx, w, h) => { cx.fillStyle = '#1a0f16'; cx.fillRect(0, 0, w, h); cx.fillStyle = '#ff5a7a'; cx.fillRect(0, h - 10, w, 10); cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.font = '800 44px sans-serif'; cx.fillText('🛡️ Arsenal Sobre Trilhos', w / 2, 62); cx.font = '600 24px sans-serif'; cx.fillStyle = '#ffd1dc'; cx.fillText('armaduras e trajes · 🥥 água de coco', w / 2, 102); });
      const sgm = new THREE.MeshBasicMaterial({ map: sign, toneMapped: false, side: THREE.DoubleSide }); own.push(sign, sgm); const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), sgm); sg.position.set(0, 4.5, -0.4); g.add(sg); own.push(sg.geometry);
      // vitrine: manequins com as ligas das armaduras
      const GGm = partGeos(), mmat = new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.85, vertexColors: true }); own.push(mmat); const cols = [ALLOYS.nano.c, ALLOYS.aurilio.c, ALLOYS.lunar.c, ALLOYS.cobalto.c];
      const mk = (geo, cnt) => { const im = new THREE.InstancedMesh(geo, mmat, cnt); g.add(im); own.push(im, geo); return im; }; const mq = { torso: mk(GGm.torso, 4), head: mk(GGm.head, 4), legs: mk(GGm.leg, 8), arms: mk(GGm.arm, 8) }; GGm.hair.dispose();
      const B = new THREE.Matrix4(), Mx = new THREE.Matrix4(), col = new THREE.Color(); [-4.6, -1.6, 1.4, 4.2].forEach((z, k) => { B.compose(new THREE.Vector3(-(W / 2 - 0.55), 0.25, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), new THREE.Vector3(1.05, 1.05, 1.05)); const c = cols[k];
        mq.torso.setMatrixAt(k, B); mq.head.setMatrixAt(k, B); mq.torso.setColorAt(k, col.set(c)); mq.head.setColorAt(k, col.set(0x2a2f36));
        for (const [j, sx] of [[0, -0.1], [1, 0.1]]) { Mx.makeTranslation(sx, 0.93, 0); mq.legs.setMatrixAt(k * 2 + j, Mx.clone().premultiply(B)); mq.legs.setColorAt(k * 2 + j, col.set(c)); }
        for (const [j, sx, a] of [[0, -0.3, -0.2], [1, 0.3, 0.2]]) { Mx.makeRotationZ(a).setPosition(sx, 1.49, 0); mq.arms.setMatrixAt(k * 2 + j, Mx.clone().premultiply(B)); mq.arms.setColorAt(k * 2 + j, col.set(c)); } });
      npcs.push({ x: W / 2 - 0.25, z: -0.4, h: -Math.PI / 2, mode: 'chat', ph: 1.3, man: false, fixed: true }, { x: W / 2 - 0.25, z: 6.6, h: -Math.PI / 2, mode: 'idle', ph: 2.1, man: true, fixed: true });
      zones.push({ a: 'loja', z0: -HC, z1: HC });
    }
    const sm = add(seats, seatM); add(bars, barM); add(props, std(0xf1ece2)); const gl = new THREE.MeshBasicMaterial({ color: C.id === 'espaco' ? 0x8f7dff : 0xfff3dc, toneMapped: false }); own.push(gl); add(glow, gl);
    // painel de destino nas duas pontas
    this.destT = this.destT || canvasTex(512, 96, () => { }); const dm = new THREE.MeshBasicMaterial({ map: this.destT, toneMapped: false }); own.push(dm); for (const s of [-1, 1]) { if (C.id === 'mirante' && s < 0) continue; const p = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.31), dm); p.position.set(0, 2.85, s * (HC - 0.1)); p.rotation.y = s > 0 ? Math.PI : 0; g.add(p); own.push(p.geometry); }
    // nome do vagão em cima da porta
    const nt = canvasTex(512, 96, (cx, w, h) => { cx.fillStyle = '#' + C.col.toString(16).padStart(6, '0'); cx.fillRect(0, 0, w, h); cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.font = '800 46px sans-serif'; cx.fillText(`${C.e} ${i + 1} · ${C.n}`, w / 2, h / 2 + 2); }); const nm = new THREE.MeshBasicMaterial({ map: nt, toneMapped: false }); own.push(nt, nm);
    for (const s of [-1, 1]) { if (C.id === 'mirante' && s > 0) continue; const p = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.3), nm); p.position.set(0, 4.9, s * (HC - 0.1)); p.rotation.y = s > 0 ? Math.PI : 0; g.add(p); own.push(p.geometry); }
    // passageiros instanciados
    let parts = null; if (npcs.length) { const GG = partGeos(), mat = bodyMat(0.78); own.push(mat); const n = npcs.length; const mk = (geo, cnt) => { const im = new THREE.InstancedMesh(geo, mat, cnt); g.add(im); own.push(im, geo); return im; };
      parts = { torso: mk(GG.torso, n), head: mk(GG.head, n), hair: mk(GG.hair, n), legs: mk(GG.leg, n * 2), arms: mk(GG.arm, n * 2) };
      const col = new THREE.Color(); npcs.forEach((p, j) => { const q = j + i * 17, sk = SKIN[Math.floor(R(q + 50) * SKIN.length)]; parts.torso.setColorAt(j, col.set(CLOTH[Math.floor(R(q + 60) * CLOTH.length)])); parts.head.setColorAt(j, col.set(sk)); parts.hair.setColorAt(j, col.set(HAIR[Math.floor(R(q + 80) * HAIR.length)])); const pants = CLOTH[Math.floor(R(q + 70) * CLOTH.length)]; for (const k of [0, 1]) { parts.legs.setColorAt(j * 2 + k, col.set(pants)); parts.arms.setColorAt(j * 2 + k, col.set(sk)); } p.scale = (p.man ? 1 : 0.94) + R(q + 90) * 0.08; }); }
    const I = { i, g, own, npcs, parts, zones, built: performance.now() }; this.poseNpcs(I, 0); return I;
  }
  dropInterior(I) { if (I.g.parent) I.g.parent.remove(I.g); for (const o of I.own) if (o && o.dispose) o.dispose(); I.own = []; }
  poseNpcs(I, t) {
    const Pp = I.parts; if (!Pp) return; const Mx = this._m || (this._m = new THREE.Matrix4()), B = this._b || (this._b = new THREE.Matrix4()), Qq = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), Wd = this._wd || (this._wd = new THREE.Matrix4().makeScale(1.16, 1, 1.1));
    I.npcs.forEach((p, i) => { const ps = poseFor(p.mode, t + p.ph, 0); Qq.setFromAxisAngle(up, p.h); V.set(p.x, 0.03 + ps.yOff, p.z); Sc.setScalar(p.scale); B.compose(V, Qq, Sc);
      Pp.torso.setMatrixAt(i, p.man ? Mx.multiplyMatrices(B, Wd) : B); Pp.head.setMatrixAt(i, B); Pp.hair.setMatrixAt(i, B);
      for (const [k, sx, a] of [[0, -0.1, ps.legL], [1, 0.1, ps.legR]]) { Mx.makeRotationX(a).setPosition(sx, 0.93, 0); Pp.legs.setMatrixAt(i * 2 + k, Mx.premultiply(B)); }
      const aw = p.man ? 0.305 : 0.27; for (const [k, sx, a] of [[0, -aw, ps.armL], [1, aw, ps.armR]]) { Mx.makeRotationX(a).setPosition(sx, 1.49, 0); Pp.arms.setMatrixAt(i * 2 + k, Mx.premultiply(B)); } });
    for (const k of Object.keys(Pp)) { Pp[k].instanceMatrix.needsUpdate = true; if (Pp[k].instanceColor) Pp[k].instanceColor.needsUpdate = true; }
  }
  // LOD dos interiores: vagão do jogador ±1 detalhados; o resto só a casca de vidro
  syncInteriors() {
    const want = new Set(); let T = null;
    if (this.ride) { T = this.trains[this.ride.k]; const ci = this.carOf(this.ride.lz); for (const j of [ci - 1, ci, ci + 1]) if (j >= 0 && j < NC) want.add(j); }
    for (const key of Object.keys(this.inner)) { const I = this.inner[key]; if (!want.has(I.i) || !T || I.T !== T) { this.dropInterior(I); delete this.inner[key]; } }
    if (T) for (const j of want) if (!this.inner[j]) { const I = this.buildInterior(j); I.T = T; T.cars[j].add(I.g); this.inner[j] = I; break; } // um por quadro
  }
  drawDest(txt) { const t = this.destT; if (!t || t._txt === txt) return; t._txt = txt; const c = t.image.getContext('2d'); c.fillStyle = '#1a1205'; c.fillRect(0, 0, 512, 96); c.fillStyle = '#ffd27a'; let fs = 40; c.font = `700 ${fs}px sans-serif`; while (c.measureText(txt).width > 490 && fs > 16) { fs -= 2; c.font = `700 ${fs}px sans-serif`; } c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 256, 50); t.needsUpdate = true; }
  drawMapBoard(force) {
    const t = this.mapT; if (!t) return; const c = t.image.getContext('2d'), w = 512, h = 320; const x0 = -1000, x1 = 1460, z0 = -1040, z1 = 930, k = Math.min((w - 30) / (x1 - x0), (h - 54) / (z1 - z0)); const X = x => 15 + (x - x0) * k, Z = z => 44 + (z - z0) * k;
    c.fillStyle = '#0d2a3d'; c.fillRect(0, 0, w, h); c.fillStyle = '#d9c9a0'; c.fillRect(X(-681), Z(-719), (420) * k, 1435 * k); c.fillRect(X(30), Z(-681), 360 * k, 1360 * k); c.fillStyle = '#5c7a45'; c.fillRect(X(-1000), Z(-719), 319 * k, 1435 * k);
    c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); PATH.pts.forEach((p, i) => i % 4 === 0 && (i ? c.lineTo(X(p[0]), Z(p[1])) : c.moveTo(X(p[0]), Z(p[1])))); c.closePath(); c.stroke();
    c.fillStyle = '#ffd27a'; for (const s of ST) { const q = pathAt(s.s); c.beginPath(); c.arc(X(q.x), Z(q.z), 5, 0, 7); c.fill(); }
    if (this.ride) { const q = pathAt(this.stateOf(this.ride.k).s); c.fillStyle = '#ff4f8b'; c.beginPath(); c.arc(X(q.x), Z(q.z), 8, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); }
    c.fillStyle = '#fff'; c.font = '800 24px sans-serif'; c.textAlign = 'left'; c.fillText('🚞 Linha Panorâmica · você está aqui', 12, 28); t.needsUpdate = true;
  }
  // ------------------------------------------------------------ estação e embarque (o trem chega em até 3 s)
  nearStation() { const p = this.G.player; if (!p) return null; const v = p.vehicle; if (v && (v.spec && (v.spec.boat || v.spec.air) || v.type === 'heli' || v.type === 'plane')) return null; let best = null, bd = 13; for (let i = 0; i < ST.length; i++) { const d = Math.hypot(p.x - ST[i].kx, p.z - ST[i].kz); if (d < bd) { bd = d; best = i; } } return best; }
  trainAtStation(i, minLeft = 0) { for (let k = 0; k < P.trains; k++) { const s = this.stateOf(k); if (s.at === i && s.left >= minLeft) return k; } return -1; }
  arrivalIn(k, i, whole) { for (let e = 0; e < (whole ? CYCLE + 1 : Math.min(CYCLE + 1, CYCLE / P.trains + P.dwell + 2)); e += 0.5) { const a = trainState(this.now() + e + k * CYCLE / P.trains), b = trainState(this.now() + e + 0.5 + k * CYCLE / P.trains); if (a.at !== i && b.at === i) return e + 0.5; } return CYCLE; }
  // chama o trem: o mais próximo de chegar é adiantado para encostar na plataforma em até 3 s
  call(i) {
    if (this.ride || i == null) return 0; if (this.trainAtStation(i, 2) >= 0) return 0;
    let bk = 0, be = 1e9; for (let k = 0; k < P.trains; k++) { const e = this.arrivalIn(k, i); if (e < be) { be = e; bk = k; } }
    if (be > P.callT) this.tOff += be - P.callT; this.calls++; this.lastCall = { i, t: this.G.t, eta: Math.min(be, P.callT) }; return Math.min(be, P.callT);
  }
  etaTo(i) { if (this.trainAtStation(i) >= 0) return 0; let be = 1e9; for (let k = 0; k < P.trains; k++) be = Math.min(be, this.arrivalIn(k, i)); return Math.ceil(be); }
  button(a) {
    const G = this.G;
    if (a === 'view') { return this.cycleCam(); G.ui && G.ui.toast(this.view === 'vista' ? '👀 Olhando a paisagem — arraste para olhar para os lados' : '🧍 Câmera de corpo inteiro', 1600); return; }
    if (a === 'skip') return this.skipNext(); if (a === 'sit') return this.sit(); if (a === 'stand') return this.stand();
    if (a === 'lesson') return this.openLesson('en'); if (a === 'quiz') return this.openLesson('quiz'); if (a === 'aguia') { try { window.open(AGUIA, '_blank', 'noopener,noreferrer'); } catch (e) { } return; }
    if (a === 'shop') return this.openShop(); if (a === 'coco') return this.snack(); if (a === 'tel') return this.telescope(); if (a === 'map') { G.ui && G.ui.toast(`🗺️ Volta completa: <b>${(PATH.len / 1000).toFixed(1)} km</b> em ~${Math.round(CYCLE / 60)} min · ${ST.length} estações · praia, ilhas, pontes e Glades`, 3200); return; }
    this.act();
  }
  act() {
    const G = this.G, p = G.player; if (!p) return false;
    if (this.ride) { const st = this.stateOf(this.ride.k); if (this.ride.sit) { this.stand(); return true; } if (st.at != null) { this.leave(st.at); return true; } if (this.sit()) return true; G.ui && G.ui.toast(`${P.icon} Próxima: <b>${ST[st.next].name}</b> em ${Math.ceil(st.eta || 0)} s — toque ⏩ para chegar já`, 1800); return true; }
    const i = this.nearStation(); if (i == null) return false;
    if (p.vehicle && G.leaveCar) G.leaveCar(true);
    const k = this.trainAtStation(i, 0.5); if (k >= 0) { this.board(i, k); return true; }
    const e = this.call(i); this.wait = i; G.ui && G.ui.toast(`${P.icon} O metrô está chegando — embarque em ${Math.max(1, Math.ceil(e))} s`, 1800); return true;
  }
  board(i, k) {
    const G = this.G; if (!this.built) this.build(); this.wait = null; this.ride = { k, lx: (ST[i].side || 1) * 0.7, lz: CAR_OFF[2], cy: Math.PI * 0.85, from: i, idle: 0, set: null, ann: -1, poi: {}, ci: 2 }; this.boards++; this.boardT = G.t;
    const st = this.stateOf(k); const c = this.carPose(st, 2); G.camYaw = c.h + this.ride.cy; this.ride.set = G.camYaw; this.syncPlayer();
    G.ui && G.ui.toast(`${P.icon} Bem-vindo(a) à <b>${P.line}</b>! Volta completa ~${Math.round(CYCLE / 60)} min. 5 vagões: ${P.cars.map(c => c.e).join(' ')} — ande pelo trem, faça lições e visite a loja de armaduras.`, 4600);
    if (G.audio && G.audio.chime) G.audio.chime('coin');
  }
  // t500: sair a qualquer hora — na estação (ou a ≤ 15 s dela) desce nela; senão, na estação mais perto (com transição)
  exitTarget() { const k = this.ride.k, st = this.stateOf(k); if (st.at != null) return { i: st.at, adv: 0, now: true }; if (st.eta != null && st.eta <= 15) return { i: st.next, adv: 0, now: false };
    const q = pathAt(st.s); let bd = 1e9, bi = 0; ST.forEach((s, i) => { const d = Math.hypot(q.x - s.kx, q.z - s.kz); if (d < bd) { bd = d; bi = i; } }); return { i: bi, adv: Math.max(0, this.arrivalIn(k, bi, true) - 0.3), now: false }; }
  exitRide() { const r = this.ride; if (!r || this._exiting) return false; const G = this.G; if (r.sit) this.stand(); if (this.panel && !this.panel.hidden) this.closePanel(); const tg = this.exitTarget(), k = r.k; this.exits = (this.exits || 0) + 1; this.lastExit = tg;
    const go = () => { this._exiting = false; if (!this.ride) return; if (!tg.now) this.tOff += tg.adv; this.leave(tg.i); const B = G.nov && G.nov.get('bordo'); if (B && !B.dead && !B.plat) { try { B.enterPlat(tg.i); } catch (e) { } } this.lastExitPos = [G.player.x, G.player.z]; this.lastExitPlat = !!(B && B.plat); };
    if (tg.now) go(); else { this._exiting = true; this.fade(go); } return true; }
  leave(i) { const G = this.G, st = ST[i]; this.closePanel(); this.ride = null; this.view = 'corpo'; if (G.hero) G.hero.g.visible = true; const q = pathAt(st.s), a = Math.atan2(st.kx - q.x, st.kz - q.z); G.teleport ? G.teleport(st.kx + Math.sin(a) * 2.6, st.kz + Math.cos(a) * 2.6, a) : Object.assign(G.player, { x: st.kx, z: st.kz + 2.6 }); this.trips++; this.data.trips++; this.saveData(); G.snapCam && G.snapCam(); this.syncInteriors(); G.ui && G.ui.toast(`${P.icon} <b>${st.name}</b> · ${st.tag}. Desceu pelo elevador — bom passeio!`, 2600); }
  // pular: o trem chega na próxima estação em 2 s (o jogador vai junto, dentro do vagão)
  skipNext() { if (!this.ride) return; const k = this.ride.k, st = this.stateOf(k); if (st.at != null && st.left > 1) { this.tOff += st.left - 0.2; return; } const i = st.next; const e = this.arrivalIn(k, i, true); if (e > 2) this.tOff += e - 2; this.ride.ann = -1; }
  syncPlayer() { const G = this.G, p = G.player, r = this.ride, st = this.stateOf(r.k); const [x, z, h, y] = this.toWorld(st, r.lx, r.lz); p.x = x; p.z = z; p.y = y; p.vx = p.vz = p.vy = 0; this._exp = [x, z]; r.hC = h; return st; }
  // ------------------------------------------------------------ andar dentro do trem (todos os vagões)
  drive(dt, mx, my, input) {
    const r = this.ride; if (!r) return false; const G = this.G, p = G.player, hero = G.hero;
    if (this._exp && Math.hypot(p.x - this._exp[0], p.z - this._exp[1]) > 6) { this.ride = null; this.closePanel(); if (hero) hero.g.visible = true; return false; } // teleportado: sai da viagem
    if (p.vehicle) { this.ride = null; return false; }
    const st = this.stateOf(r.k), ci = this.carOf(r.lz), hC = this.carPose(st, ci).h; if (r.set != null) r.cy += Math.atan2(Math.sin(G.camYaw - r.set), Math.cos(G.camYaw - r.set)); G.camYaw = hC + r.cy; r.set = G.camYaw; // a câmera gira junto com o vagão nas curvas
    if (r.sit) { if (Math.hypot(mx, my) > 0.3) this.stand(); else { r.lx = r.sit.lx; r.lz = r.sit.lz; this.syncPlayer(); p.h = r.hC + (r.sit.s > 0 ? -Math.PI / 2 : Math.PI / 2); r.ci = this.carOf(r.lz); if (hero) { hero.g.visible = this.view !== 'vista'; hero.g.position.set(p.x, p.y + 0.02, p.z); hero.g.rotation.y = p.h; hero.pose('drive', 0, dt); } G.engine = null; G.skid = 0; return true; } } // t499: sentado
    let moving = false; const fx = Math.sin(r.cy), fz = Math.cos(r.cy); let dx = fx * my - fz * mx, dz = fz * my + fx * mx; const l = Math.hypot(dx, dz);
    if (l > 0.08) { dx /= l; dz /= l; const run = input && (input.run || input.boost); const sp = (run ? 5 : 3.2) * Math.min(1, l); this.step(r, dx * sp * dt, dz * sp * dt); r.ph = Math.atan2(dx, dz); moving = true; r.idle = 0; } else r.idle += dt;
    if (!moving) { const want = r.cy + Math.PI; if (r.idle > 0.6) r.ph = (r.ph ?? want) + Math.atan2(Math.sin(want - (r.ph ?? want)), Math.cos(want - (r.ph ?? want))) * Math.min(1, dt * 3); } // parado: vira de frente para a câmera
    this.syncPlayer(); p.h = r.hC + (r.ph ?? Math.PI); r.ci = this.carOf(r.lz);
    if (hero) { hero.g.visible = this.view !== 'vista'; hero.g.position.set(p.x, p.y, p.z); hero.g.rotation.y = p.h; hero.pose(moving ? 'walk' : 'idle', moving ? 0.5 : 0, dt); }
    G.engine = null; G.skid = 0; return true;
  }
  // t499: bancos — chegar perto mostra "Sentar"; mexer o controle ou "Levantar" fica de pé
  nearBench(r = this.ride) { if (!r || r.sit || !this.benches) return null; const ci = this.carOf(r.lz), al = r.lz - CAR_OFF[ci]; for (const b of this.benches[ci] || []) { if (b.taken) continue; const bx0 = b.s * (W / 2 - 0.42); if (Math.abs(al - b.z) < b.len / 2 + 0.4 && Math.abs(r.lx - bx0) < 1.3) return { ci, b, z: Math.max(b.z - b.len / 2 + 0.3, Math.min(b.z + b.len / 2 - 0.3, al)) }; } return null; }
  sit() { const r = this.ride, nb = this.nearBench(r); if (!nb) return false; r.sit = { lx: nb.b.s * (W / 2 - 0.55), lz: CAR_OFF[nb.ci] + nb.z, s: nb.b.s }; this.sits = (this.sits || 0) + 1; this.G.ui && this.G.ui.toast('🪑 Sentado(a) — aproveite a vista! Mexa o controle ou toque 🧍 Levantar', 1800); return true; }
  stand() { const r = this.ride; if (!r || !r.sit) return false; r.lx = r.sit.s * (W / 2 - 0.8); r.lz = r.sit.lz; r.sit = null; return true; }
  // passo dentro do trem: corredor livre, portas de passagem de 1,6 m entre vagões, pontas fechadas
  step(r, ddx, ddz) {
    const LIM = W / 2 - 0.75, DOOR = 0.62, END = TL / 2 - 0.7;
    let nx = Math.max(-LIM, Math.min(LIM, r.lx + ddx)), nz = Math.max(-END, Math.min(END, r.lz + ddz));
    { const i = this.carOf(nz), al = nz - CAR_OFF[i], toGap = HC - Math.abs(al); if (toGap < 1.6 && Math.abs(ddz) > Math.abs(ddx) * 0.5 && Math.abs(nx) > DOOR - 0.05 && Math.sign(al) === Math.sign(ddz)) nx -= Math.sign(nx) * Math.min(Math.abs(nx) - (DOOR - 0.05), Math.abs(ddz) * 1.2); } // afunila para a porta
    const inGap = (lz) => { const i = this.carOf(lz), al = lz - CAR_OFF[i]; return Math.abs(al) > HC - 0.45; };
    if (inGap(nz)) { if (Math.abs(nx) > DOOR) { if (!inGap(r.lz)) nz = r.lz; else nx = Math.sign(nx) * DOOR; } }
    r.lx = nx; r.lz = nz;
  }
  cam(camera, dt) {
    if (this.shotCam) { const c = this.shotCam; camera.position.set(c.pos[0], c.pos[1], c.pos[2]); camera.lookAt(c.look[0], c.look[1], c.look[2]); return true; } // só testes/fotos
    const r = this.ride; if (!r) return false; const G = this.G, p = G.player, st = this.stateOf(r.k); const pitch = Math.max(-0.5, Math.min(0.5, G.camPitch || 0));
    if (this.view === 'fora') { // t493: câmera 2 — o trem inteiro por fora, no alto do viaduto (arraste para girar em volta)
      const c = pathAt(st.s), y0 = FLOOR + deckH(st.s), yaw = G.camYaw, D = 78 + pitch * 30; let cx = c.x - Math.sin(yaw) * D, cz = c.z - Math.cos(yaw) * D, cy = y0 + 20 + pitch * 30; cy = Math.max(cy, Math.max(surfaceY(cx, cz), WATER_Y) + 4);
      const T = [cx, cy, cz], L = [c.x, y0 + 2.5, c.z]; this.blendCam(camera, T, L, dt); return true; }
    if (this.view === 'vista') { const [x, z, , y] = this.toWorld(st, r.lx, r.lz); this.blendCam(camera, [x, y + 1.65, z], [x + Math.sin(G.camYaw) * 10, y + 1.4 - pitch * 6, z + Math.cos(G.camYaw) * 10], dt); return true; }
    // corpo inteiro: câmera 4,4 m atrás do olhar, a 2,7 m do piso (teto de 6,5 m deixa a câmera alta), mínimo 3,4 m do avatar
    const D = 4.4, lim = W / 2 - 0.3; let cx = r.lx - Math.sin(r.cy) * D, cz = r.lz - Math.cos(r.cy) * D; cx = Math.max(-lim, Math.min(lim, cx));
    const ddx = cx - r.lx; let dd = Math.hypot(ddx, cz - r.lz); if (dd < 3.4) { const sg = Math.sign(cz - r.lz) || (Math.cos(r.cy) >= 0 ? -1 : 1); cz = r.lz + sg * Math.sqrt(Math.max(0, 3.4 * 3.4 - ddx * ddx)); }
    cz = Math.max(-TL / 2 + 0.5, Math.min(TL / 2 - 0.5, cz)); const pc = this.carOf(r.lz), cc = this.carOf(cz);
    if (cc !== pc && Math.abs(cx) > 0.6) cz = Math.max(CAR_OFF[pc] - HC + 0.3, Math.min(CAR_OFF[pc] + HC - 0.3, cz));
    const [x, z, , y] = this.toWorld(st, cx, cz); this.blendCam(camera, [x, y + 2.7 + pitch * 1.6, z], [p.x, p.y + 0.95, p.z], dt); return true;
  }
  // transição suave entre as câmeras (posições relativas ao trem, que anda junto)
  blendCam(camera, T, L, dt) {
    const b = this._cb = Math.min(1, (this._cb == null ? 1 : this._cb) + dt * 1.6); const c = this._cpp;
    if (b >= 1 || !c) { this._cpp = { T: T.slice(), L: L.slice(), view: this.view }; camera.position.set(T[0], T[1], T[2]); camera.lookAt(L[0], L[1], L[2]); return; }
    const e = b * b * (3 - 2 * b), lp = (a, q) => a.map((v, i) => v + (q[i] - v) * e); const Tp = lp(c.T, T), Lp = lp(c.L, L); camera.position.set(Tp[0], Tp[1], Tp[2]); camera.lookAt(Lp[0], Lp[1], Lp[2]);
  }
  // t493: 3 câmeras — ① corpo inteiro dentro do vagão, ② o trem por fora no alto do viaduto, ③ janela (olhar a cidade, arraste)

  // t500: transição curta (escurece e clareia) ao sair do metrô
  fade(fn) { let f = this._fade; if (!f) { f = this._fade = document.createElement('div'); f.id = 'sairFade'; f.setAttribute('aria-hidden', 'true'); Object.assign(f.style, { position: 'fixed', inset: '0', background: '#000', opacity: '0', pointerEvents: 'none', zIndex: 40, transition: 'opacity .22s ease' }); document.body.appendChild(f); } f.style.opacity = '1'; setTimeout(() => { try { fn(); } catch (e) { } setTimeout(() => { f.style.opacity = '0'; }, 140); }, 240); }
  mkExit() { const b = this.exitBtn = document.createElement('button'); b.id = 'panoExitBtn'; b.type = 'button'; b.hidden = true; b.textContent = '🚪 Sair'; b.title = 'Sair do metrô a qualquer hora (Q)'; b.setAttribute('aria-label', 'Sair do metrô');
    Object.assign(b.style, { position: 'fixed', right: 'calc(env(safe-area-inset-right,0px) + 12px)', top: 'calc(50% + 52px)', transform: 'translateY(-50%)', zIndex: 8, padding: '10px 12px', borderRadius: '14px', border: '2px solid #ffd27a', background: 'rgba(10,14,24,.62)', color: '#fff', font: '700 15px system-ui,sans-serif', pointerEvents: 'auto' });
    document.body.appendChild(b); b.addEventListener('pointerdown', e => e.stopPropagation()); b.addEventListener('click', e => { e.stopPropagation(); this.exitRide(); });
    addEventListener('keydown', e => { if (e.code === 'KeyQ' && this.ride && !this.G.paused && !e.repeat) { this.exitRide(); e.preventDefault(); } }); }
  cycleCam() { const V = ['corpo', 'fora', 'vista'], G = this.G; const i = (V.indexOf(this.view) + 1) % 3; if (this._cpp) { this._cb = 0; } this.view = V[i]; if (G.hero) G.hero.g.visible = this.view !== 'vista'; if (this.camBtn) this.camBtn.textContent = '🎥 ' + (i + 1) + '/3'; G.ui && G.ui.toast(['🧍 Câmera 1 · dentro do vagão', '🚞 Câmera 2 · o trem lá no alto, por fora (arraste para girar)', '🪟 Câmera 3 · janela — arraste para olhar a cidade'][i], 1700); return i; }
  get camModes() { return ['corpo', 'fora', 'vista']; }
  // ------------------------------------------------------------ coisas para fazer a bordo
  saveData() { try { localStorage.setItem(P.key, JSON.stringify(this.data)); } catch (e) { } }
  charId() { return this.G.hero ? this.G.hero.id : 'ela'; }
  closePanel() { if (this.panel) { this.panel.hidden = true; this.panel.innerHTML = ''; } this.lesson = null; this.shopOpen = false; }
  openLesson(kind) {
    const G = this.G; const qs = kind === 'en' ? shuffle(EN).slice(0, 3).map(([pt, en]) => { const opts = shuffle([en, ...shuffle(EN.filter(e => e[1] !== en)).slice(0, 2).map(e => e[1])]); return { q: `Como se diz em inglês: <b>“${esc(pt)}”</b>?`, ok: en, opts }; })
      : shuffle(QUIZ).slice(0, 3).map(([q, ok, a, b]) => ({ q: esc(q), ok, opts: shuffle([ok, a, b]) }));
    this.lesson = { kind, qs, n: 0, right: 0, done: false, picked: null }; this.renderLesson();
  }
  renderLesson() {
    const L = this.lesson; if (!L) return; const pn = this.panel; pn.hidden = false; const title = L.kind === 'en' ? '📚 Lição de inglês a bordo' : '🧠 Quiz da cidade';
    if (L.done) { pn.innerHTML = `<div class="ppH"><b>${title}</b><button data-p="close" aria-label="Fechar">✕</button></div><div class="ppQ">Você acertou <b>${L.right} de ${L.qs.length}</b>! ${L.right ? `Ganhou <b>$${L.right * 40}</b> 💰` : 'Tente de novo — a viagem é longa 😉'}</div><div class="ppO"><button data-p="again">🔁 Outra ${L.kind === 'en' ? 'lição' : 'rodada'}</button>${L.kind === 'en' ? '<button data-p="aguia">🦅 Abrir o Águia English</button>' : ''}<button data-p="close">Continuar a viagem</button></div>`; return; }
    const Q = L.qs[L.n]; pn.innerHTML = `<div class="ppH"><b>${title}</b> <small>${L.n + 1}/${L.qs.length}</small><button data-p="close" aria-label="Fechar">✕</button></div><div class="ppQ">${Q.q}</div><div class="ppO">${Q.opts.map((o, j) => `<button data-p="ans" data-j="${j}" class="${L.picked != null ? (o === Q.ok ? 'ok' : j === L.picked ? 'no' : '') : ''}">${esc(o)}</button>`).join('')}</div>${L.picked != null ? `<div class="ppF">${Q.opts[L.picked] === Q.ok ? '✅ Isso mesmo!' : `❌ A resposta é <b>${esc(Q.ok)}</b>`}</div><div class="ppO"><button data-p="next" class="go">Próxima ➜</button></div>` : ''}`;
  }
  answer(j) { const L = this.lesson; if (!L || L.picked != null) return; const Q = L.qs[L.n]; L.picked = j; const ok = Q.opts[j] === Q.ok; if (ok) { L.right++; this.data.ok++; this.G.addMoney && this.G.addMoney(40); this.G.audio && this.G.audio.chime && this.G.audio.chime('coin'); } else this.G.audio && this.G.audio.chime && this.G.audio.chime('fail'); this.renderLesson(); }
  nextQ() { const L = this.lesson; if (!L) return; L.n++; L.picked = null; if (L.n >= L.qs.length) { L.done = true; if (L.kind === 'en') this.data.en++; else this.data.quiz++; this.saveData(); } this.renderLesson(); }
  openShop() { this.shopOpen = true; this.lesson = null; this.renderShop(); }
  renderShop() {
    const G = this.G, W0 = G.wardrobe, pn = this.panel; if (!W0) { G.ui && G.ui.toast('🛡️ Loja indisponível agora', 1600); return; } pn.hidden = false; const id = this.charId(), L = W0.look(id), list = suitsFor(id), money = (G.save.money || 0).toLocaleString('pt-BR');
    const items = list.map(st => { const A2 = ALLOYS[st.alloy], pk = st.perk ? PERKS[st.perk] : null, c = A2 ? A2.c : 0x888888, own = W0.owns(id, st.id), on = L.mode === 'suit' && L.suit === st.id, can = (G.save.money || 0) >= st.p;
      const btn = on ? `<button class="on" data-p="eq" data-id="${st.id}">✔ Vestida</button>` : own ? `<button data-p="eq" data-id="${st.id}">Vestir</button>` : `<button class="buy${can ? '' : ' off'}" data-p="buy" data-id="${st.id}">💳 $${st.p.toLocaleString('pt-BR')}</button>`;
      return `<div class="ppI${on ? ' on' : ''}"><i style="background:linear-gradient(135deg,#${c.toString(16).padStart(6, '0')},#${(st.glow || 0xffffff).toString(16).padStart(6, '0')})"></i><div><b>${esc(st.n)}</b><small>${A2 ? esc(A2.n) : 'o traje original'}${pk ? ` · ${pk.e} ${pk.n}` : ''}</small></div>${btn}</div>`; }).join('');
    pn.innerHTML = `<div class="ppH"><b>🛡️ Arsenal Sobre Trilhos</b><button data-p="close" aria-label="Fechar">✕</button></div><div class="ppS">Armaduras para <b>${esc(id)}</b> · 💰 $${money}</div><div class="ppL">${items || '<p>Nenhuma armadura para este personagem.</p>'}</div><div class="ppO"><button data-p="civil" class="${L.mode === 'civil' ? 'on' : ''}">👔 Tirar a armadura</button><button data-p="coco">🥥 Água de coco $12</button></div><div class="ppS">Fica salvo no aparelho · troque de personagem no 📱 celular</div>`;
  }
  shopAct(a, sid) { const G = this.G, W0 = G.wardrobe, id = this.charId(); if (!W0) return; if (a === 'buy') W0.buy(id, sid); else if (a === 'eq') W0.equip(id, sid); else if (a === 'civil') W0.setMode(id, 'civil'); G.persist && G.persist(); this.renderShop(); }
  snack() { const G = this.G; if ((G.save.money || 0) < 12) { G.ui && G.ui.toast('🥥 Faltam uns trocados para a água de coco', 1600); return; } G.addMoney && G.addMoney(-12); this.data.snacks++; this.saveData(); G.ui && G.ui.toast('🥥 Água de coco geladinha! Vista linda daqui de cima 😎', 2200); G.audio && G.audio.chime && G.audio.chime('coin'); if (this.shopOpen) this.renderShop(); }
  telescope() { const G = this.G; this._tel = ((this._tel ?? Math.floor(Math.random() * SPACE.length)) + 1) % SPACE.length; G.ui && G.ui.toast('🔭 ' + SPACE[this._tel], 3600); }
  panelClick(e) {
    const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const d = b.dataset;
    if (d.p === 'close') return this.closePanel(); if (d.p === 'ans') return this.answer(+d.j); if (d.p === 'next') return this.nextQ(); if (d.p === 'again') return this.openLesson(this.lesson ? this.lesson.kind : 'en');
    if (d.p === 'aguia') { try { window.open(AGUIA, '_blank', 'noopener,noreferrer'); } catch (er) { } return; }
    if (d.p === 'buy' || d.p === 'eq' || d.p === 'civil') return this.shopAct(d.p, d.id); if (d.p === 'coco') return this.snack();
  }
  // ------------------------------------------------------------ quadro a quadro
  update(dt, t, camera) {
    if (this.exitBtn && this.exitBtn.hidden === !!this.ride) this.exitBtn.hidden = !this.ride; // t500
    if (this.camBtn && this.camBtn.hidden === !!this.ride) { this.camBtn.hidden = !this.ride; if (!this.ride) this._cpp = null; this.camBtn.textContent = '🎥 ' + (['corpo', 'fora', 'vista'].indexOf(this.view) + 1) + '/3'; } // t493
    const G = this.G, p = G.player; if (!p || !G.started) return; const cx = camera.position.x, cz = camera.position.z;
    if (!this.built) this.build();
    const { nearK, nd } = this.placeTrains(cx, cz);
    for (const c of this.chunks) c.g.visible = Math.hypot(c.x - cx, c.z - cz) < 1500;
    this.syncInteriors();
    if (this.ride) { for (const k in this.inner) this.poseNpcs(this.inner[k], t); const st = this.trains[this.ride.k].st; this.drawDest(st.at != null ? ST[st.at].name + ' · portas abertas' : '→ ' + ST[st.next].name); if ((this._mapT = (this._mapT || 0) + dt) > 0.5) { this._mapT = 0; this.drawMapBoard(); } }
    // chegando perto do elevador o trem já é chamado (chega em até 3 s); com o botão, embarca sozinho quando encosta
    const ns = this.ride ? null : this.nearStation(); if (ns !== this._near) { this._near = ns; if (ns != null) this.call(ns); }
    if (this.wait != null && !this.ride) { if (ns !== this.wait) this.wait = null; else { const k = this.trainAtStation(this.wait, 0.3); if (k >= 0) this.board(this.wait, k); } }
    if (this.ride) { const T = this.trains[this.ride.k], r = this.ride; if (T && T.doors) for (const d of T.doors) { const want = Math.abs(r.lz - d.lz) < 1.9 && Math.abs(r.lx) < 1.7 ? 1 : 0; d.o += (want - d.o) * Math.min(1, dt * 6); if (Math.abs(want - d.o) < 0.01) d.o = want; for (const lg of d.leaves) lg.position.x = lg.userData.s * (0.4 + d.o * 0.78); } } // t499
    G.onMetro = !!this.ride; if (this.ride) this.announce();
    this.renderCard(ns);
  }
  announce() {
    const G = this.G, r = this.ride, st = this.stateOf(r.k);
    if (st.at == null && st.eta < 14 && r.ann !== st.next) { r.ann = st.next; G.ui && G.ui.toast(`🔔 Próxima estação: <b>${ST[st.next].name}</b> · ${ST[st.next].tag}`, 3400); if (G.audio && G.audio.chime) G.audio.chime('coin'); }
    const lap = Math.floor((this.now() + r.k * CYCLE / P.trains) / CYCLE);
    for (let j = 0; j < P.pois.length; j++) { const o = P.pois[j]; o.s = o.s ?? nearestS(o.x, o.z); const ahead = ((o.s - st.s) % PATH.len + PATH.len) % PATH.len; if (ahead < 90 && r.poi[j] !== lap) { r.poi[j] = lap;
      const q = pathAt(st.s), rx = Math.cos(q.h), rz = -Math.sin(q.h), lat = (o.x - q.x) * rx + (o.z - q.z) * rz, side = Math.abs(lat) < 30 ? 'logo abaixo' : lat > 0 ? 'à direita' : 'à esquerda';
      G.ui && G.ui.toast(`${o.e} <b>${o.n}</b> ${side} — ${o.t}`, 3000); } }
  }
  cardHtml(ns) {
    const G = this.G;
    if (this.ride) { const r = this.ride, st = this.stateOf(r.k), C = P.cars[this.carOf(r.lz)], at = st.at != null; const acts = { mapa: '<button data-a="map">🗺️ Rota</button>', ilhas: '<button data-a="map">🗺️ Rota</button>', espaco: '<button data-a="tel">🔭 Telescópio</button>', licoes: '<button data-a="lesson">📚 Inglês</button><button data-a="quiz">🧠 Quiz</button>', loja: '<button data-a="shop" class="big2">🛡️ Armaduras</button><button data-a="coco">🥥</button>' };
      const z = (C && ({ mirante: 'mapa', ilhas: 'ilhas', espaco: 'espaco', licoes: 'licoes', lojas: 'loja' })[C.id]) || 'mapa';
      return `<div class="pcT">${C.e} Vagão ${this.carOf(r.lz) + 1}/${NC} · <b>${C.n}</b></div><div class="pcS">${at ? `<b>${ST[st.at].name}</b> · portas abertas` : `Próxima: <b>${ST[st.next].name}</b> · ${Math.ceil(st.eta)} s`}</div><div class="pcB">${r.sit ? '<button data-a="stand" class="big">🧍 Levantar</button>' : this.nearBench(r) ? '<button data-a="sit" class="big">🪑 Sentar</button>' : ''}${acts[z]}<button data-a="view">${this.view === 'vista' ? '🧍 Corpo' : '👀 Paisagem'}</button>${at ? `<button data-a="act" class="big">🚪 Descer${G.touch ? '' : ' (E)'}</button>` : '<button data-a="skip">⏩ Próx.</button>'}</div>`; }
    if (ns != null) { const k = this.trainAtStation(ns, 0.3); return `<div class="pcT">${P.icon} <b>${ST[ns].name}</b> · ${ST[ns].tag}</div><div class="pcS">${k >= 0 ? 'Metrô na plataforma — portas abertas!' : this.wait === ns ? `Metrô chegando… ${this.etaTo(ns)} s` : `${P.line} · chega em ${Math.min(P.callT, this.etaTo(ns))} s`}</div><div class="pcB"><button data-a="act" class="big">${k >= 0 ? '🚞 Entrar no metrô' : '🚆 Chamar trem'}${G.touch ? '' : ' (E)'}</button></div>`; }
    return null;
  }
  renderCard(ns) { const html = this.cardHtml(ns); if (!!html === this.card.hidden) this.card.hidden = !html; if (html && this.card._h !== html) { this.card._h = html; this.card.innerHTML = html; } }
  // ------------------------------------------------------------ testes / diagnóstico
  info() {
    const lanes = this.lanes || []; let laneMin = 1e9; for (const c of this.cols || []) laneMin = Math.min(laneMin, this.laneDist(c.x, c.z));
    // cruzamentos: pontos das rotas de barco que passam por baixo do viaduto
    const cross = []; for (const ln of lanes) for (let i = 0; i < ln.pts.length; i++) { const a = ln.pts[i]; const s = nearestS(a[0], a[1]), q = pathAt(s); if (Math.hypot(q.x - a[0], q.z - a[1]) < 6) { cross.push({ n: ln.n, x: Math.round(a[0]), z: Math.round(a[1]) }); } }
    return { len: Math.round(PATH.len), cycle: Math.round(CYCLE), vmax: +VMAX.toFixed(2), minR: Math.round(PATH.minR), trainLen: +TL.toFixed(1), cars: NC, ceil: CEIL, deck: P.YB, clearance: +(P.YB - 1.8 - WATER_Y).toFixed(1), cols: (this.cols || []).length, waterCols: (this.cols || []).filter(c => c.water).length, chunks: (this.chunks || []).length, laneMin: Math.round(laneMin), lanes: lanes.length, cross: cross.slice(0, 20), crossN: cross.length, inner: Object.keys(this.inner).map(Number), calls: this.calls, stations: ST.map(s => ({ n: s.name, s: Math.round(s.s), kx: s.kx, kz: s.kz })) };
  }
  // ponto sobre mar aberto embaixo do viaduto, entre duas colunas (teste de barco/jet ski)
  waterSpan() { const c = this.cols || []; let best = null; for (let i = 0; i < c.length - 1; i++) { const a = c[i], b = c[i + 1]; if (!a.water || !b.water || b.s - a.s < 30) continue; const m = pathAt((a.s + b.s) / 2); const n = [Math.cos(m.h), -Math.sin(m.h)]; let ok = true; for (let d = -40; d <= 40; d += 5) if (surfaceY(m.x + n[0] * d, m.z + n[1] * d) > -1.5) ok = false; if (ok && this.laneDist(m.x, m.z) > 30) { best = { x: m.x, z: m.z, h: m.h, nx: n[0], nz: n[1], span: Math.round(b.s - a.s), gap: Math.round(Math.min(Math.hypot(a.x - m.x, a.z - m.z), Math.hypot(b.x - m.x, b.z - m.z))) }; if (m.x > 450) break; } } return best; }
  debugArrive() { const i = this.wait ?? this.nearStation(); if (i != null) this.call(i); }
  walkTest(dt = 0.05) { // anda da ponta de trás até a frente e volta (lógica pura)
    const r = this.ride; if (!r) return null; const cars = []; r.cy = 0; r.set = this.G.camYaw; r.lz = -TL / 2 + 1; r.lx = 0.7; let n = 0; while (r.lz < TL / 2 - 0.8 && n < 4000) { this.drive(dt, 0, 1, {}); const c = this.carOf(r.lz); if (cars[cars.length - 1] !== c) cars.push(c); n++; } const front = r.lz; return { cars, front: +front.toFixed(2), steps: n, secs: +(n * dt).toFixed(1) };
  }
}
