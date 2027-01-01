// ACDM-106 (pedido t619u): Marina de iates de luxo ao lado da Mega Torre (o prédio mais alto do mapa).
// Píer novo na baía leste da torre, 10 iates de luxo pilotáveis (cada um com cor e estilo próprios, um de ouro),
// NPCs no cais, interior andável de cada iate (src/iate106i.js, importado só ao embarcar), motor com partida
// sintetizada em código, âncora, atracação e 4 provas (slalom, entrega, passeio de fotos, atracação de precisão)
// ligadas ao botão 🏁 do convite101. Carregado depois do JOGAR via src/t483.js (0 KB no download inicial).
// Modelos 100% procedurais (sem arquivos externos). Só DOM API (createElement/textContent), sem innerHTML/eval/rede.
// Materiais só são criados quando o motor92 não está compilando (nunca durante o compileAsync) e nunca são liberados.
import * as THREE from 'three';
import { PIERS, WATER_Y, HOOKS, boatable, collide, walkable, surfaceY } from './world.js';
import { Vehicle, SPECS } from './vehicles.js';
import { canvasTex } from './util.js';
import { waveH } from './env.js';
import { DriveUI, respawnFade } from './driveui.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const angD = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const $ = (id) => document.getElementById(id);
function el(tag, id, cls, txt) { const e = document.createElement(tag); if (id) e.id = id; if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

// ---------------------------------------------------------------- dados
export const MARINA = { x0: -263, ramp: 10, x1: -36, w: 5, y: 0.55, zPref: -640, slot0: -204, gap: 5 };
const YACHTS = [
  { id: 'ouro', side: 1, style: 'ouro', name: 'Ouro Imperial 88', nn: 'Ouro Quântico 2088', len: 27, w: 6.6, hull: 0xd9a93a, sup: 0xfff4dc, acc: 0x9c7526, glow: 0xffd36b, max: 20, acc_: 2.8, steer: 0.4, cam: 30, pal: 'ouro' },
  { id: 'estrela', side: 1, style: 'super', name: 'Estrela do Mar 120', nn: 'Estrela Neon 120', len: 34, w: 7.4, hull: 0xf7f7f4, sup: 0xffffff, acc: 0x1b2c48, glow: 0x29f0ff, max: 21, acc_: 2.6, steer: 0.36, cam: 36, pal: 'branco' },
  { id: 'mogno', side: 1, style: 'classic', name: 'Clássico Mogno 48', nn: 'Mogno Retrô 2088', len: 17, w: 4.6, hull: 0x7a3418, sup: 0xf4ecd8, acc: 0xc9a063, glow: 0xff9a3c, max: 19, acc_: 3.4, steer: 0.5, cam: 22, pal: 'mogno' },
  { id: 'artico', side: 1, style: 'explorer', name: 'Explorador Ártico 90', nn: 'Explorador Polar 2088', len: 28, w: 7, hull: 0xe8602c, sup: 0xf2f2ee, acc: 0x2d3640, glow: 0xff5a3c, max: 17, acc_: 2.4, steer: 0.38, cam: 32, pal: 'explorer' },
  { id: 'majestade', side: 1, style: 'mega', name: 'Majestade 150', nn: 'Majestade Hyper 150', len: 38, w: 8.4, hull: 0x27313f, sup: 0xfafafa, acc: 0xc0c6cf, glow: 0xb45cff, max: 20, acc_: 2.2, steer: 0.32, cam: 44, pal: 'mega' },
  { id: 'flecha', side: -1, style: 'sport', name: 'Flecha Azul 52', nn: 'Flecha Plasma 52', len: 18, w: 4.8, hull: 0x1c5fd6, sup: 0xf5f7fa, acc: 0x0d1622, glow: 0x29f0ff, max: 26, acc_: 4.2, steer: 0.52, cam: 22, pal: 'sport' },
  { id: 'brisa', side: -1, style: 'fly', name: 'Brisa Flybridge 64', nn: 'Brisa Holo 64', len: 21, w: 5.5, hull: 0xffffff, sup: 0xffffff, acc: 0x138a8a, glow: 0x45ff9a, max: 23, acc_: 3.4, steer: 0.46, cam: 26, pal: 'brisa' },
  { id: 'gemeos', side: -1, style: 'cat', name: 'Gêmeos do Sol 66', nn: 'Gêmeos Neon 66', len: 20, w: 9, hull: 0xff7a5c, sup: 0xffffff, acc: 0x2b2b33, glow: 0xff3fa8, max: 21, acc_: 3.2, steer: 0.42, cam: 28, pal: 'coral' },
  { id: 'vento', side: -1, style: 'sail', name: 'Vento Alto 70', nn: 'Vento Solar 70', len: 22, w: 5.4, hull: 0x0f3d2e, sup: 0xf4f1e8, acc: 0xb98a5a, glow: 0x45ff9a, max: 17, acc_: 2.8, steer: 0.46, cam: 30, pal: 'vela' },
  { id: 'aurora', side: -1, style: 'futuro', name: 'Aurora X Conceito', nn: 'Aurora X 2088', len: 26, w: 6.4, hull: 0x16181d, sup: 0x2a2e36, acc: 0x29f0ff, glow: 0x29f0ff, max: 25, acc_: 3.2, steer: 0.42, cam: 30, pal: 'futuro' },
];
const NPC_NAMES = ['Seu Almir', 'Dona Lúcia', 'Capitã Rosa', 'Tião', 'Bia', 'Rafael', 'Marta', 'Júlio', 'Nina', 'Caetano', 'Helena', 'Dudu', 'Lara', 'Otávio'];
const LINES = {
  walk: ['Bem-vindo à marina! Escolha um iate e boa navegação. ⚓', 'Que dia bonito para navegar, não acha?', 'Dá para entrar em todos os iates. Tem até geladeira cheia de sucos!', 'Passeando pelo cais para ver os iates. São lindos!'],
  chat: ['Estamos combinando um passeio até a praia sul. 🌊', 'Você viu o iate de ouro? Brilha de longe!', 'Meu favorito é o veleiro. O mastro é altíssimo!', 'Se quiser um desafio, pilote até a ponta do píer e procure o botão 🏁.'],
  wave: ['Olá! 👋 Seja bem-vindo!', 'Oi! Boa navegação!', 'Olá! Quer conhecer o Majestade 150? Ele é enorme!'],
  rope: ['Estou conferindo as amarras. Segurança em primeiro lugar!', 'Nó bem feito segura o barco a noite toda. 🪢', 'Atraque devagar, sem pressa, que a gente ajuda.'],
  crew: ['Marinheiro de plantão! Qualquer iate pode ser pilotado. 🧭', 'Lembre: colete, calma e atenção às boias.', 'O motor dos iates é forte, mas eles são pesados. Faça curvas largas!'],
};

// ---------------------------------------------------------------- geometria
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0);
function colorize(g, hex) { const c = new THREE.Color(hex); const n = g.attributes.position.count; const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
function prep(g, hex) { let n = g.index ? g.toNonIndexed() : g; if (n !== g) g.dispose(); for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); if (!n.attributes.normal) n.computeVertexNormals(); if (hex != null) colorize(n, hex); return n; }
function mergeList(list) {
  if (!list.length) return null;
  const L = list.map(g => { const n = g.index ? g.toNonIndexed() : g; if (n !== g) g.dispose(); if (!n.attributes.normal) n.computeVertexNormals(); return n; });
  const anyColor = L.some(g => g.attributes.color);
  const common = Object.keys(L[0].attributes).filter(k => L.every(g => g.attributes[k]));
  for (const g of L) { if (anyColor && !g.attributes.color) colorize(g, 0xffffff); for (const k of Object.keys(g.attributes)) if (!common.includes(k) && !(k === 'color' && anyColor)) g.deleteAttribute(k); for (const k of Object.keys(g.morphAttributes)) delete g.morphAttributes[k]; }
  const m = mergeGeometries(L, false); for (const g of L) g.dispose(); return m;
}
function tube(a, b, r, seg = 6) { const d = _v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = d.length(); const g = new THREE.CylinderGeometry(r, r, Math.max(L, 0.001), seg, 1, true); _q.setFromUnitVectors(_up, d.normalize()); g.applyQuaternion(_q); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return g; }
function box(sx, sy, sz, x, y, z, ry = 0, rx = 0) { const g = new THREE.BoxGeometry(sx, sy, sz); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(x, y, z); return g; }
// casco por seções (loft): popa em z=-L/2, proa em z=+L/2, linha d'água em y=0
function hullGeo(L, W, H, o = {}) {
  const NS = 30, bowRise = o.bowRise ?? H * 0.35, keel = o.keel ?? 1.1, tr = o.transom ?? 0.92, fine = o.fine ?? 0.85, flare = o.flare ?? 1.03;
  const pos = [], idx = [], NP = 9, deck = [];
  const sheer = (s) => { let b = s < 0.55 ? 1 : Math.pow(Math.max(0, 1 - (s - 0.55) / 0.45), fine); b = Math.max(b, 0.012); if (s < 0.1) b *= tr + (1 - tr) * (s / 0.1); return { b: b * W / 2, ys: H + bowRise * Math.pow(s, 2.2), z: -L / 2 + s * L }; };
  for (let i = 0; i <= NS; i++) {
    const s = i / NS, { b, ys, z } = sheer(s);
    const yk = -keel * (s > 0.7 ? Math.max(0.05, 1 - Math.pow((s - 0.7) / 0.3, 1.3)) : 1), yc = yk * 0.22;
    const rake = o.rake ? o.rake * Math.pow(s, 4) : 0;
    const P = [[-b * flare, ys, rake], [-b, (ys + yc) / 2, rake * 0.5], [-b * 0.93, yc, 0], [-b * 0.5, yk * 0.8, 0], [0, yk, 0], [b * 0.5, yk * 0.8, 0], [b * 0.93, yc, 0], [b, (ys + yc) / 2, rake * 0.5], [b * flare, ys, rake]];
    for (const p of P) pos.push(p[0], p[1], z + p[2]);
    deck.push([b * flare * 0.97, ys - 0.12, z + rake * 0.9]);
  }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NP - 1; j++) { const a = i * NP + j, b2 = a + 1, c = a + NP, d = c + 1; idx.push(a, c, b2, b2, c, d); }
  // espelho de popa
  const base = pos.length / 3; const s0 = sheer(0); pos.push(0, (s0.ys - keel * 0.6) / 2, -L / 2); for (let j = 0; j < NP - 1; j++) idx.push(base, j + 1, j);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const dp = []; for (let i = 0; i < NS; i++) { const [b1, y1, z1] = deck[i], [b2, y2, z2] = deck[i + 1]; dp.push(-b1, y1, z1, b1, y1, z1, -b2, y2, z2, b1, y1, z1, b2, y2, z2, -b2, y2, z2); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3)); dg.computeVertexNormals();
  return { hull: g, deck: dg, sheer };
}
// superestrutura: perfil lateral (z,y) extrudado na largura w; fs/rs = recuo do topo na frente/atrás
function cabin(z0, z1, y0, h, w, fs = 0.5, rs = 0.15) {
  const s = new THREE.Shape(); s.moveTo(z0, y0); s.lineTo(z1, y0); s.lineTo(z1 - fs, y0 + h); s.lineTo(z0 + rs, y0 + h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.applyMatrix4(new THREE.Matrix4().set(0, 0, -1, w / 2, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)); return g;
}
function band(z0, z1, y0, h, w, fs, rs, t0, t1) {
  const ya = y0 + h * t0, yb = y0 + h * t1, fz = (y) => z1 - fs * (y - y0) / h + 0.035, rz = (y) => z0 + rs * (y - y0) / h + 0.5;
  const s = new THREE.Shape(); s.moveTo(rz(ya), ya); s.lineTo(fz(ya), ya); s.lineTo(fz(yb), yb); s.lineTo(rz(yb), yb); s.closePath();
  const W = w + 0.07; const g = new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: false }); g.applyMatrix4(new THREE.Matrix4().set(0, 0, -1, W / 2, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)); return g;
}
function railRect(out, x0, x1, z0, z1, y, h = 0.95, r = 0.028) { const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; for (let k = 0; k < 4; k++) { const a = c[k], b = c[(k + 1) % 4]; if (k === 3 && z0 < z1 && false) continue; out.push(tube([a[0], y + h, a[1]], [b[0], y + h, b[1]], r)); out.push(tube([a[0], y + h * 0.5, a[1]], [b[0], y + h * 0.5, b[1]], r * 0.7)); const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.6)); for (let i = 0; i < n; i++) { const t = i / n; out.push(tube([lerp(a[0], b[0], t), y, lerp(a[1], b[1], t)], [lerp(a[0], b[0], t), y + h, lerp(a[1], b[1], t)], r * 0.8)); } } }

// monta um iate: devolve listas de geometria por grupo (hull, body[cor], glass, chrome, glow[cor])
function buildYachtGeo(d, neon) {
  const L = d.len, W = d.w, G = { hull: [], body: [], glass: [], chrome: [], glow: [] };
  const body = (g, hex) => G.body.push(prep(g, hex)), glass = (g) => G.glass.push(prep(g)), chrome = (g) => G.chrome.push(prep(g)), glow = (g, hex) => G.glow.push(prep(g, hex));
  const teak = 0xb07a48, dark = 0x1f242b, sup = d.sup, acc = d.acc, st = d.style;
  let H = st === 'sport' ? 1.5 : st === 'classic' ? 1.35 : st === 'sail' ? 1.45 : st === 'explorer' ? 2.5 : st === 'mega' ? 2.7 : st === 'cat' ? 1.7 : 2.2;
  let helm = [0.5, H + 0.1, 0];
  const railsAlong = (hf, s0, s1, off = 0.85, xo = 0) => { let prev = null; for (let i = 0; i <= 16; i++) { const s = lerp(s0, s1, i / 16), q = hf.sheer(s); for (const sx of [-1, 1]) { const p = [sx * (q.b * 0.97) + xo, q.ys + off, q.z]; if (i % 2 === 0) chrome(tube([p[0], q.ys - 0.1, p[2]], p, 0.025)); if (prev) chrome(tube(prev[sx > 0 ? 1 : 0], p, 0.03)); } prev = [[-q.b * 0.97 + xo, q.ys + off, q.z], [q.b * 0.97 + xo, q.ys + off, q.z]]; } };
  const portholes = (hf, s0, s1, n, y, hex = 0x0b1118, round = true) => { for (let i = 0; i < n; i++) { const s = lerp(s0, s1, (i + 0.5) / n), q = hf.sheer(s); for (const sx of [-1, 1]) { const g = round ? new THREE.CylinderGeometry(0.16, 0.16, 0.08, 10).rotateZ(Math.PI / 2) : new THREE.BoxGeometry(0.08, 0.32, 1.1); g.translate(sx * (q.b * 1.0 + 0.01), y, q.z); body(g, hex); } } };
  const navLights = (z, y, wd) => { glow(new THREE.SphereGeometry(0.11, 8, 6).translate(-wd / 2, y, z), 0xff2a2a); glow(new THREE.SphereGeometry(0.11, 8, 6).translate(wd / 2, y, z), 0x22ff66); glow(new THREE.SphereGeometry(0.1, 8, 6).translate(0, y + 0.1, z - 0.6), 0xffffff); };
  const swim = () => body(box(W * 0.78, 0.14, 1.6, 0, 0.32, -L / 2 - 0.75), teak);
  const tender = (x, y, z, len, hex) => { const t = hullGeo(len, len * 0.42, 0.55, { keel: 0.35, bowRise: 0.1 }); t.hull.translate(x, y + 0.4, z); body(prep(t.hull), hex); t.deck.translate(x, y + 0.4, z); body(prep(t.deck), 0x30343a); };
  const deckLevel = (z0, z1, y, w, fs, rs, h, tBand = [0.28, 0.82], col = sup) => { body(cabin(z0, z1, y, h, w, fs, rs), col); glass(band(z0, z1, y, h, w, fs, rs, tBand[0], tBand[1])); };
  const slab = (z0, z1, y, w, col = sup) => body(box(w, 0.18, z1 - z0, 0, y + 0.09, (z0 + z1) / 2), col);
  const radarArch = (z, y, w, h) => { for (const sx of [-1, 1]) body(box(0.32, h, 0.9, sx * w / 2, y + h / 2, z, 0, sx * 0 - 0.18), sup); body(box(w + 0.32, 0.32, 1.0, 0, y + h, z - 0.15), sup); chrome(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6).translate(0, y + h + 0.95, z - 0.2)); body(box(1.6, 0.1, 0.22, 0, y + h + 0.55, z - 0.2), 0xf0f0f0); body(new THREE.SphereGeometry(0.42, 12, 8).scale(1, 0.7, 1).translate(0.9, y + h + 0.45, z - 0.2), 0xf4f4f4); };
  const jacuzzi = (x, y, z, r) => { body(new THREE.CylinderGeometry(r + 0.15, r + 0.15, 0.5, 20).translate(x, y + 0.25, z), sup); body(new THREE.CylinderGeometry(r, r, 0.06, 20).translate(x, y + 0.48, z), 0x2fb8d6); };
  const loungers = (x, y, z, n, col) => { for (let i = 0; i < n; i++) { body(box(0.75, 0.22, 1.9, x + i * 0.9, y + 0.2, z), col); body(box(0.75, 0.12, 0.6, x + i * 0.9, y + 0.42, z - 0.7, 0, -0.5), col); } };
  const helmConsole = (x, y, z) => { body(box(1.2, 1.0, 0.6, x, y + 0.5, z + 0.5), dark); chrome(new THREE.TorusGeometry(0.28, 0.03, 6, 16).rotateX(-0.9).translate(x, y + 1.05, z + 0.2)); body(box(0.55, 0.05, 0.35, x, y + 1.02, z + 0.55, 0, -0.5), 0x0e2a3a); helm = [x, y, z - 0.35]; };

  if (st === 'cat') {
    for (const sx of [-1, 1]) { const h = hullGeo(L, W * 0.3, H, { keel: 0.9, bowRise: 0.4, fine: 0.7 }); h.hull.translate(sx * W * 0.35, 0, 0); G.hull.push(prep(h.hull)); h.deck.translate(sx * W * 0.35, 0, 0); body(prep(h.deck), teak); }
    body(box(W * 0.92, 0.5, L * 0.72, 0, H + 0.05, -L * 0.1), sup); body(box(W * 0.9, 0.06, L * 0.7, 0, H + 0.33, -L * 0.1), teak);
    body(box(W * 0.62, 0.04, L * 0.2, 0, H - 0.1, L * 0.34), 0x2a2d33); // rede de trampolim
    deckLevel(-L * 0.18, L * 0.2, H + 0.36, W * 0.78, 1.4, 0.2, 2.2, [0.2, 0.86]);
    slab(-L * 0.42, L * 0.12, H + 2.56, W * 0.84); railRect(G.chrome, -W * 0.4, W * 0.4, -L * 0.42, -L * 0.05, H + 2.74, 0.9);
    body(box(W * 0.7, 0.08, L * 0.22, 0, H + 5.0, -L * 0.22), acc); for (const sx of [-1, 1]) for (const z of [-L * 0.32, -L * 0.12]) chrome(tube([sx * W * 0.32, H + 2.74, z], [sx * W * 0.32, H + 4.96, z], 0.04));
    helmConsole(0.9, H + 2.74, L * 0.02); loungers(-W * 0.3, H + 0.36, -L * 0.36, 3, 0xffffff); navLights(L * 0.15, H + 2.2, W * 0.8);
    for (const sx of [-1, 1]) body(box(0.1, 0.5, 0.8, sx * W * 0.35, 0.35, -L / 2 - 0.3), teak);
    return { G, H, helm: [helm[0], helm[1], helm[2]] };
  }
  const hf = hullGeo(L, W, H, { keel: st === 'sail' ? 1.6 : H * 0.5, bowRise: st === 'futuro' ? -0.25 : st === 'explorer' ? 1.3 : st === 'classic' ? 0.55 : H * 0.32, fine: st === 'futuro' ? 1.4 : st === 'classic' ? 0.7 : 0.85, rake: st === 'futuro' ? -1.2 : st === 'classic' ? 0.6 : 0, transom: st === 'classic' ? 0.7 : 0.92 });
  G.hull.push(prep(hf.hull)); body(prep(hf.deck), teak); swim();
  const dy = H - 0.12; // altura do convés principal
  if (st === 'super' || st === 'ouro' || st === 'mega') {
    const lv = st === 'mega' ? 4 : st === 'super' ? 3 : 2;
    portholes(hf, 0.25, 0.7, st === 'mega' ? 10 : 7, H * 0.55, st === 'ouro' ? 0x3a2a10 : 0x0b1118, st !== 'mega');
    if (st === 'mega') for (const sx of [-1, 1]) glass(box(0.06, 0.55, L * 0.5, sx * (W / 2 + 0.005), H * 0.3, -L * 0.04));
    let z0 = -L * 0.3, z1 = L * 0.24, y = dy, w = W * 0.86, h = st === 'mega' ? 2.6 : 2.4;
    for (let k = 0; k < lv; k++) {
      const fs = 1.5 + k * 0.3;
      deckLevel(z0, z1, y, w, fs, 0.25, h, [0.26, 0.84], st === 'ouro' && k === 0 ? 0xfff0cf : sup);
      // deque de sol (balanço) atrás de cada nível, com guarda-corpo
      slab(z0 - (k === 0 ? 0 : L * 0.08), z1 - fs, y + h, w + 0.5, sup);
      if (k < lv - 1) railRect(G.chrome, -(w + 0.5) / 2 + 0.1, (w + 0.5) / 2 - 0.1, z0 - (k === 0 ? 0 : L * 0.08) + 0.1, z0 + 1.2, y + h + 0.18, 0.95);
      if (st === 'ouro') body(box(w + 0.56, 0.1, z1 - fs - z0 + 0.06, 0, y + h + 0.2, (z0 + z1 - fs) / 2), 0xd9a93a);
      y += h + 0.18; z0 += L * (k === 0 ? 0.06 : 0.05); z1 -= L * (0.08 + k * 0.02) ; w *= 0.88; h = 2.1;
    }
    radarArch(z0 + (z1 - z0) * 0.3, y, w * 0.8, 1.2);
    helmConsole(0.6, y, z1 - 1.8); railRect(G.chrome, -w / 2, w / 2, z0 - 0.5, z1 - 1, y, 0.95);
    tender(-W * 0.1, dy + 2.4 + 0.18, -L * 0.36, Math.min(5.5, L * 0.16), 0xf7f7f7);
    if (st === 'mega') { body(new THREE.CylinderGeometry(W * 0.38, W * 0.38, 0.25, 28).translate(0, H + bowRiseAt(hf, 0.78) + 0.9, L * 0.3), 0x3a3f47); glow(box(0.35, 0.02, 2.4, -0.6, H + bowRiseAt(hf, 0.78) + 1.04, L * 0.3), 0xffffff); glow(box(0.35, 0.02, 2.4, 0.6, H + bowRiseAt(hf, 0.78) + 1.04, L * 0.3), 0xffffff); glow(box(1.2, 0.02, 0.35, 0, H + bowRiseAt(hf, 0.78) + 1.04, L * 0.3), 0xffffff); for (const sx of [-1, 1]) chrome(tube([sx * 1.2, dy, L * 0.24], [sx * 1.6, H + bowRiseAt(hf, 0.78) + 0.8, L * 0.3], 0.08)); }
    else jacuzzi(0, dy + bowRiseAt(hf, 0.72) * 0.6, L * 0.3, 0.95);
    loungers(-1.3, dy, -L * 0.42, 3, st === 'ouro' ? 0xfff1d6 : 0xf5f5f5);
    railsAlong(hf, 0.05, 0.96, 0.85);
    navLights(z1, y - 1.0, w + 0.2);
    if (st === 'ouro') { for (const sx of [-1, 1]) glow(box(0.04, 0.06, L * 0.8, sx * (W / 2 + 0.03), H * 0.78, -L * 0.04), neon ? d.glow : 0xfff0b0); }
  } else if (st === 'sport') {
    portholes(hf, 0.35, 0.7, 1, H * 0.55, 0x0b1118, false); for (const sx of [-1, 1]) glass(box(0.05, 0.28, L * 0.32, sx * (hf.sheer(0.52).b + 0.01), H * 0.6, L * 0.02));
    body(box(W * 0.86, 0.5, L * 0.32, 0, dy + 0.25, L * 0.2), sup); body(box(W * 0.7, 0.16, L * 0.22, 0, dy + 0.55, L * 0.24), acc); // solário de proa
    glass(band(-L * 0.04, L * 0.06, dy + 0.5, 0.9, W * 0.84, 0.7, 0.1, 0.0, 1.0));
    body(box(W * 0.86, 0.1, L * 0.24, 0, dy + 2.15, -L * 0.06), sup); for (const sx of [-1, 1]) { body(box(0.14, 1.65, 0.3, sx * W * 0.4, dy + 1.35, -L * 0.17, 0, 0.25), sup); }
    body(box(W * 0.8, 0.6, 1.2, 0, dy + 0.3, -L * 0.3), 0xf5f5f5); body(box(W * 0.8, 0.5, 0.35, 0, dy + 0.75, -L * 0.35), 0xf5f5f5);
    helmConsole(0.7, dy, L * 0.0); railsAlong(hf, 0.55, 0.96, 0.5); navLights(L * 0.06, dy + 1.1, W * 0.8);
    for (const sx of [-1, 1]) body(box(0.04, 0.16, L * 0.55, sx * (hf.sheer(0.4).b + 0.02), H * 0.25, -L * 0.1), acc);
  } else if (st === 'fly') {
    portholes(hf, 0.4, 0.75, 4, H * 0.55, 0x0b1118, false);
    deckLevel(-L * 0.22, L * 0.22, dy, W * 0.84, 1.6, 0.2, 2.2, [0.24, 0.86]);
    slab(-L * 0.36, L * 0.05, dy + 2.2, W * 0.9); railRect(G.chrome, -W * 0.43, W * 0.43, -L * 0.36, L * 0.02, dy + 2.38, 0.9);
    helmConsole(0.8, dy + 2.38, L * 0.0); body(box(W * 0.8, 0.5, 1.4, 0, dy + 2.63, -L * 0.2), 0xf3f3f3);
    body(box(W * 0.76, 0.07, L * 0.24, 0, dy + 4.7, -L * 0.1), acc); for (const sx of [-1, 1]) for (const z of [-L * 0.2, L * 0.0]) chrome(tube([sx * W * 0.36, dy + 2.38, z], [sx * W * 0.36, dy + 4.68, z], 0.035));
    body(box(W * 0.6, 0.14, L * 0.16, 0, dy + bowRiseAt(hf, 0.7) * 0.7 + 0.1, L * 0.3), acc); railsAlong(hf, 0.3, 0.96, 0.85); loungers(-1, dy, -L * 0.4, 2, 0xffffff);
    for (const sx of [-1, 1]) body(box(0.05, 0.2, L * 0.7, sx * (hf.sheer(0.4).b + 0.02), H * 0.2, -L * 0.05), acc);
    navLights(L * 0.1, dy + 2.0, W * 0.86);
  } else if (st === 'classic') {
    portholes(hf, 0.3, 0.7, 5, H * 0.6, 0xd8b36a);
    body(cabin(-L * 0.12, L * 0.22, dy, 1.05, W * 0.68, 0.35, 0.15), 0x8a3c1c); glass(band(-L * 0.12, L * 0.22, dy, 1.05, W * 0.68, 0.35, 0.15, 0.3, 0.75)); body(box(W * 0.72, 0.08, L * 0.32, 0, dy + 1.08, L * 0.04), sup);
    body(box(W * 0.74, 0.5, L * 0.26, 0, dy + 0.25, -L * 0.28), 0x8a3c1c); body(box(W * 0.6, 0.1, L * 0.2, 0, dy + 0.55, -L * 0.28), 0xefe4cc);
    glass(band(L * 0.12, L * 0.28, dy + 1.1, 0.5, W * 0.62, 0.3, 0, 0, 1)); chrome(tube([0, dy + 1.1, L * 0.02], [0, dy + 4.6, L * 0.02], 0.05)); glow(box(0.02, 0.4, 0.6, 0, dy + 4.3, L * 0.02 - 0.35), 0x2b6cff);
    for (const sx of [-1, 1]) body(box(0.04, 0.08, L * 0.85, sx * (hf.sheer(0.45).b + 0.02), H * 0.85, -L * 0.02), 0xefe4cc);
    helmConsole(0.5, dy, -L * 0.14); railsAlong(hf, 0.55, 0.96, 0.45); navLights(L * 0.2, dy + 0.9, W * 0.7);
  } else if (st === 'sail') {
    portholes(hf, 0.35, 0.7, 4, H * 0.7, 0x0b1118, false);
    body(cabin(-L * 0.12, L * 0.2, dy, 0.75, W * 0.62, 0.6, 0.1), sup); glass(band(-L * 0.12, L * 0.2, dy, 0.75, W * 0.62, 0.6, 0.1, 0.35, 0.8));
    body(box(W * 0.7, 0.5, L * 0.22, 0, dy - 0.1, -L * 0.3), 0x3a3f44); // cockpit rebaixado
    const mz = L * 0.08, mh = L * 1.25; chrome(tube([0, dy, mz], [0, dy + mh, mz], 0.16, 10)); chrome(tube([0, dy + 1.6, mz], [0, dy + 1.5, -L * 0.34], 0.09)); body(new THREE.CylinderGeometry(0.28, 0.24, L * 0.38, 10).rotateX(Math.PI / 2).translate(0, dy + 1.8, mz - L * 0.21), 0xf4f1e8);
    chrome(tube([0, dy + mh, mz], [0, hf.sheer(1).ys, L / 2 - 0.2], 0.05)); body(tube([0, dy + mh * 0.92, mz + 0.2], [0, hf.sheer(0.98).ys + 0.3, L / 2 - 0.6], 0.14, 8), 0xeae4d6);
    for (const sx of [-1, 1]) { chrome(tube([0, dy + mh * 0.95, mz], [sx * W * 0.47, H, mz - 0.4], 0.02)); chrome(tube([0, dy + mh * 0.6, mz], [sx * W * 0.47, H, mz + 1.2], 0.02)); chrome(tube([sx * 0.2, dy + mh * 0.6, mz], [sx * 1.4, dy + mh * 0.6, mz], 0.05)); }
    chrome(tube([0, dy + mh, mz], [0, H + 1.2, -L / 2 + 0.3], 0.02)); glow(new THREE.SphereGeometry(0.12, 8, 6).translate(0, dy + mh + 0.15, mz), 0xffffff);
    chrome(new THREE.TorusGeometry(0.7, 0.04, 6, 20).translate(0, dy + 0.75, -L * 0.36)); helm = [0, dy - 0.05, -L * 0.4];
    railsAlong(hf, 0.05, 0.96, 0.7); navLights(L * 0.45, H + 0.6, W * 0.3);
    for (const sx of [-1, 1]) body(box(0.04, 0.12, L * 0.85, sx * (hf.sheer(0.45).b + 0.02), H * 0.88, -L * 0.02), acc);
  } else if (st === 'explorer') {
    portholes(hf, 0.3, 0.75, 6, H * 0.6);
    deckLevel(-L * 0.12, L * 0.26, dy, W * 0.86, -0.4, 0.1, 2.5, [0.3, 0.82]); slab(-L * 0.3, L * 0.2, dy + 2.5, W * 0.92);
    deckLevel(-L * 0.02, L * 0.2, dy + 2.68, W * 0.8, -0.5, 0.1, 2.3, [0.35, 0.9]); body(box(W * 0.84, 0.16, L * 0.28, 0, dy + 5.06, L * 0.06), sup);
    body(cabin(L * 0.02, L * 0.12, dy + 5.14, 2.2, 0.4, 0.1, 0.1), dark); chrome(tube([0, dy + 7.2, L * 0.07], [0, dy + 9.5, L * 0.07], 0.07)); body(box(2.0, 0.12, 0.25, 0, dy + 8.2, L * 0.07), 0xf2f2f2); body(new THREE.SphereGeometry(0.5, 12, 8).translate(0.9, dy + 7.6, L * 0.02), 0xf4f4f4);
    body(box(0.5, 2.8, 0.5, W * 0.3, dy + 1.4, -L * 0.3), 0xf2c230); body(tube([W * 0.3, dy + 2.8, -L * 0.3], [-W * 0.2, dy + 4.2, -L * 0.36], 0.18, 8), 0xf2c230); chrome(tube([-W * 0.2, dy + 4.2, -L * 0.36], [-W * 0.2, dy + 2.0, -L * 0.36], 0.02));
    tender(-W * 0.12, dy, -L * 0.36, 5.2, 0xff8a1f); helmConsole(0.7, dy + 2.68, L * 0.16);
    railsAlong(hf, 0.3, 0.98, 0.9); railRect(G.chrome, -W * 0.44, W * 0.44, -L * 0.3, -L * 0.02, dy + 2.68, 0.9);
    for (const sx of [-1, 1]) body(box(0.05, 0.45, L * 0.92, sx * (hf.sheer(0.45).b + 0.02), H * 0.88, -L * 0.04), acc);
    navLights(L * 0.2, dy + 4.6, W * 0.86);
  } else if (st === 'futuro') {
    for (const sx of [-1, 1]) { glow(box(0.04, 0.05, L * 0.86, sx * (hf.sheer(0.4).b + 0.03), H * 0.62, -L * 0.04), d.glow); glow(box(0.04, 0.04, L * 0.5, sx * (hf.sheer(0.3).b + 0.03), H * 0.25, -L * 0.2), d.glow); }
    const s = new THREE.Shape(); s.moveTo(-L * 0.32, dy); s.lineTo(L * 0.28, dy); s.quadraticCurveTo(L * 0.06, dy + 2.2, -L * 0.12, dy + 2.35); s.lineTo(-L * 0.3, dy + 2.1); s.closePath();
    const ww = W * 0.8; const cg = new THREE.ExtrudeGeometry(s, { depth: ww, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.25, bevelSegments: 2 }); cg.applyMatrix4(new THREE.Matrix4().set(0, 0, -1, ww / 2, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)); body(cg, sup);
    const s2 = new THREE.Shape(); s2.moveTo(-L * 0.2, dy + 0.9); s2.lineTo(L * 0.2, dy + 0.9); s2.quadraticCurveTo(L * 0.05, dy + 2.1, -L * 0.1, dy + 2.2); s2.lineTo(-L * 0.2, dy + 2.0); s2.closePath();
    const gw = ww + 0.56; const gg = new THREE.ExtrudeGeometry(s2, { depth: gw, bevelEnabled: false }); gg.applyMatrix4(new THREE.Matrix4().set(0, 0, -1, gw / 2, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)); glass(gg);
    body(box(W * 0.9, 0.1, L * 0.2, 0, dy + 3.4, -L * 0.2), 0x101216); for (const sx of [-1, 1]) body(box(0.18, 1.1, 0.6, sx * W * 0.38, dy + 2.85, -L * 0.2, 0, -0.35), 0x101216); glow(box(W * 0.9, 0.03, 0.05, 0, dy + 3.34, -L * 0.1), d.glow);
    helmConsole(0.7, dy, -L * 0.2); loungers(-1.2, dy, -L * 0.42, 3, 0x30343c); navLights(L * 0.1, dy + 2.3, W * 0.84);
  }
  return { G, H, helm };
}
export { prep, box, tube, mergeList, colorize };
function bowRiseAt(hf, s) { return hf.sheer(s).ys - hf.sheer(0.5).ys; }

// ---------------------------------------------------------------- módulo
export class Marina106 {
  constructor(G) {
    this.G = G; G.marina106 = this; window.__marina106 = this;
    this.neon = /neon/i.test(document.title || '') || String(G.SAVE_KEY || '').startsWith('nd');
    this.name = this.neon ? 'Marina Aurora 2088' : 'Marina Coroa Dourada';
    this.built = false; this.yachts = []; this.npcs = []; this.mis = null; this.inner = null; this.innerLoading = null; this.anchor = new Set(); this.dock = null; this.startT = 0; this.stats = { boards: 0, drives: 0, docks: 0, interiors: 0, missions: {} };
    this.best = this._loadBest();
    // escolhe a faixa do píer livre de pilares (viaduto da Linha Panorâmica passa em x≈-215)
    const M = MARINA; this.z = M.zPref;
    for (const zc of [M.zPref, M.zPref + 12, M.zPref - 12, M.zPref + 24, M.zPref - 24]) { let ok = true; for (let x = M.x0 + 2; x < M.x1; x += 1.5) { if (collide({ x, z: zc }, M.w / 2 + 0.4, false, M.y + 0.5)) { ok = false; break; } } if (ok) { this.z = zc; break; } }
    const z0 = this.z - M.w / 2, z1 = this.z + M.w / 2;
    this.piers = [{ x0: M.x0, x1: M.x0 + M.ramp, z0, z1, ramp: [M.x0, 0.12, M.x0 + M.ramp, M.y] }, { x0: M.x0 + M.ramp, x1: M.x1, z0, z1, y: M.y }, { x0: M.x1, x1: M.x1 + 11, z0: this.z - 12, z1: this.z + 12, y: M.y }];
    PIERS.push(...this.piers);
    // vagas: lado norte (+z) e sul (-z), a partir do leste do viaduto
    const cur = { 1: M.slot0, '-1': M.slot0 };
    for (const d of YACHTS) { const cx = cur[d.side] + d.len / 2; cur[d.side] += d.len + M.gap; d.bx = cx; d.bz = this.z + d.side * (M.w / 2 + 1.3 + d.w / 2); d.bh = Math.PI / 2; }
    this.slalom = []; for (let k = 0; k < 10; k++) this.slalom.push([k % 2 ? -18 : -66, this.z + 72 + k * 11]); // água aberta a nordeste do píer, longe da ponta em T e das vagas
    this.route = [[-15, this.z - 40], [60, this.z - 100], [250, this.z - 100], [400, this.z - 95], [470, this.z + 60]];
    this.photos = [{ x: -175, z: this.z - 55, n: 'a Mega Torre vista do mar' }, { x: -20, z: this.z - 110, n: 'o viaduto da Linha Panorâmica' }, { x: 200, z: this.z - 100, n: 'a ponta sul da ilha' }, { x: 440, z: this.z - 60, n: 'a praia ao pôr do sol' }];
    this.missionStart = [-5, this.z + 38];
    HOOKS.map.push((g, X, Z) => { g.save(); g.fillStyle = this.neon ? '#29f0ff' : '#d9a93a'; g.fillRect(X(M.x0), Z(z0), (M.x1 - M.x0) * (X(1) - X(0)), Math.max(2, M.w * (X(1) - X(0)))); g.font = '15px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000b'; g.beginPath(); g.arc(X(-150), Z(this.z - 24), 10, 0, 7); g.fill(); g.fillText('🛥️', X(-150), Z(this.z - 24) + 1); g.restore(); });
    this._ui(); this._hookDrive();
  }
  // ---------------------------------------------------------------- UI
  _ui() {
    const s = el('style', 'i106Css'); const n = this.neon;
    const C = n ? '41,240,255' : '217,169,58';
    s.textContent = '#i106Card{position:fixed;left:50%;top:62px;transform:translateX(-50%);z-index:46;max-width:min(92vw,380px);padding:8px 10px;border-radius:14px;background:rgba(8,14,24,.82);border:1px solid rgba(' + C + ',.8);color:#fff;font:600 13px/1.3 system-ui,sans-serif;text-align:center;box-shadow:0 4px 14px rgba(0,0,0,.4)}' +
      '#i106Card[hidden],#i106Tip[hidden],#i106Hud[hidden],#i106Bar button[hidden]{display:none!important}#i106Card .row{display:flex;gap:8px;justify-content:center;margin-top:6px}' +
      '#i106Card button,#i106Tip button{min-height:44px;min-width:44px;padding:0 12px;border-radius:12px;border:1px solid rgba(255,255,255,.5);background:rgba(' + C + ',.28);color:#fff;font:700 13px system-ui,sans-serif;cursor:pointer}' +
      '#i106Tip{position:fixed;left:50%;top:62px;transform:translateX(-50%);z-index:46;width:min(92vw,360px);padding:10px;border-radius:14px;background:rgba(8,14,24,.88);border:1px solid rgba(' + C + ',.9);color:#fff;font:600 13px/1.3 system-ui,sans-serif}' +
      '#i106Tip .g{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px}#i106Tip small{opacity:.8}' +
      '#i106Hud{position:fixed;left:50%;top:62px;transform:translateX(-50%);z-index:48;padding:6px 10px 6px 14px;border-radius:20px;background:rgba(8,14,24,.8);border:1px solid rgba(' + C + ',.9);color:#fff;font:700 13px system-ui,sans-serif;display:flex;align-items:center;gap:8px;white-space:nowrap}' +
      '#i106Hud button{width:44px;height:44px;border-radius:22px;border:1px solid rgba(255,255,255,.6);background:rgba(200,48,62,.9);color:#fff;font:800 16px system-ui;cursor:pointer}' +
      '#i106Bar{position:fixed;right:10px;top:38%;display:flex;flex-direction:column;gap:6px;z-index:45}#i106Bar button{min-width:48px;min-height:48px;border-radius:14px;border:1px solid rgba(' + C + ',.9);background:rgba(8,14,24,.7);color:#fff;font:700 11px/1.1 system-ui,sans-serif;cursor:pointer;padding:2px 4px}#i106Bar button b{display:block;font-size:19px}' +
      '#i106Bar button.on{background:rgba(' + C + ',.45)}body.hudmin595 #i106Bar,body.clean #i106Bar{display:none!important}';
    document.head.appendChild(s);
    const hud = $('hud') || document.body;
    const stop = (e) => { e.addEventListener('pointerdown', (ev) => ev.stopPropagation()); e.addEventListener('touchstart', (ev) => ev.stopPropagation(), { passive: true }); };
    // cartão de embarque (no cais)
    const card = this.card = el('div', 'i106Card'); card.hidden = true; this.cardT = el('div', null, null, ''); const row = el('div', null, 'row');
    const bIn = el('button', 'i106In', null, '🛋️ Entrar'); bIn.type = 'button'; const bGo = el('button', 'i106Go', null, '🧭 Pilotar'); bGo.type = 'button';
    bIn.addEventListener('click', (e) => { e.stopPropagation(); if (this.near) this.board(this.near, 'in'); }); bGo.addEventListener('click', (e) => { e.stopPropagation(); if (this.near) this.board(this.near, 'go'); });
    row.append(bIn, bGo); card.append(this.cardT, row); stop(card); document.body.appendChild(card);
    // botões de bordo (anel de bordas do hud96 no celular)
    const bar = this.bar = el('div', 'i106Bar'); document.body.appendChild(bar); this._hud = hud; // fora do #hud: posição própria, sem o anel do hud96
    const mk = (id, ic, tx, fn) => { const b = el('button', id); b.type = 'button'; b.hidden = true; const i = el('b', null, null, ic); b.append(i, document.createTextNode(tx)); b.title = tx; b.setAttribute('aria-label', tx); b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); fn(); }); stop(b); bar.appendChild(b); return b; };
    this.bAnc = mk('i106Anc', '⚓', 'Âncora', () => this.toggleAnchor());
    this.bDoc = mk('i106Doca', '🅿️', 'Atracar', () => this.autoDock());
    this.bInt = mk('i106Int', '🛋️', 'Interior', () => this.interiorFromHelm());
    this.bUse = mk('i106Use', '✋', 'Usar', () => { if (this.inner && this.inner.on) this.inner.use(); });
    this.bOut = mk('i106Out', '🚪', 'Sair', () => { if (this.inner && this.inner.on) this.leaveInterior(); });
    // convite das provas (recolhido pelo botão 🏁 do convite101)
    const tip = this.tip = el('div', 'i106Tip'); tip.hidden = true; tip.append(el('b', null, null, '🛥️ Provas da ' + this.name), el('br'), el('small', null, null, 'Escolha uma prova com o seu iate:'));
    const g = el('div', null, 'g'); tip.appendChild(g);
    for (const [k, t] of [['slalom', '🏁 Slalom das Boias'], ['entrega', '📦 Entrega na Praia Sul'], ['fotos', '📸 Passeio de Fotos'], ['atracar', '⚓ Atracação Perfeita']]) { const b = el('button', 'i106M_' + k, null, t); b.type = 'button'; b.addEventListener('click', (e) => { e.stopPropagation(); this.startMission(k); }); g.appendChild(b); }
    stop(tip); document.body.appendChild(tip);
    const hudM = this.hudM = el('div', 'i106Hud'); hudM.hidden = true; this.hudT = el('span', null, null, ''); const x = el('button', 'i106Hx', null, '✕'); x.type = 'button'; x.title = 'Cancelar a prova'; x.addEventListener('click', (e) => { e.stopPropagation(); this.endMission(false, 'Prova cancelada'); }); hudM.append(this.hudT, x); stop(hudM); document.body.appendChild(hudM);
  }
  _hookDrive() { // âncora, partida do motor e atracação automática seguram o acelerador do iate
    const P = Vehicle.prototype; if (P._i106Hooked) return; P._i106Hooked = true; const orig = P.drive, self = this;
    P.drive = function (dt, inp, others, t) { if (this.m106 && inp && self.hold(this)) { inp = Object.assign({}, inp, { x: 0, y: 0, nitro: false, hb: true }); this.vx *= 0.9; this.vz *= 0.9; this.vf *= 0.9; } return orig.call(this, dt, inp, others, t); };
  }
  hold(v) { return this.anchor.has(v) || (this.startT > 0 && this.G.player.vehicle === v) || (this.dock && this.dock.v === v); }
  _loadBest() { try { const o = JSON.parse(localStorage.getItem('marina106-v1') || '{}'); const r = {}; for (const k of ['slalom', 'entrega', 'fotos', 'atracar']) if (typeof o[k] === 'number' && isFinite(o[k]) && o[k] > 0 && o[k] < 3600) r[k] = o[k]; return r; } catch (e) { return {}; } }
  _saveBest() { try { localStorage.setItem('marina106-v1', JSON.stringify(this.best)); } catch (e) { } }
  // ---------------------------------------------------------------- construção (só perto, e nunca durante o compileAsync do motor92)
  build() {
    if (this.built) return; const G = this.G; if (G.motor92 && G.motor92.busy) return; this.built = true; const t0 = performance.now();
    const M = MARINA, neon = this.neon, z = this.z;
    const mats = this.mats = {
      chrome: new THREE.MeshStandardMaterial({ color: 0xdfe4ea, metalness: 0.95, roughness: 0.16 }),
      glass: new THREE.MeshStandardMaterial({ color: 0x0f1c28, metalness: 0.75, roughness: 0.06, envMapIntensity: 1.5 }),
      body: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.08 }),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
      gold: new THREE.MeshStandardMaterial({ color: 0xe3b23c, metalness: 1, roughness: 0.2, envMapIntensity: 1.4 }),
      deck: new THREE.MeshStandardMaterial({ map: this._plankTex(), roughness: 0.85 }),
      people: new THREE.MeshStandardMaterial({ roughness: 0.75 }),
      foam: new THREE.MeshBasicMaterial({ map: this._foamTex(), transparent: true, depthWrite: false, opacity: 0, color: neon ? 0xaef9ff : 0xffffff }),
      mark: new THREE.MeshBasicMaterial({ color: neon ? 0x29f0ff : 0xffc53d, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }),
    };
    mats.hull = new Map();
    // ---- píer
    const gp = { deck: [], body: [], chrome: [], glow: [] }; const B = (a, g, hex) => a.push(prep(g, hex));
    const L = M.x1 - (M.x0 + M.ramp);
    { const g = new THREE.BoxGeometry(L, 0.26, M.w); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / 2.4, uv.getY(i) * M.w / 2.4); g.translate(M.x0 + M.ramp + L / 2, M.y - 0.13, z); gp.deck.push(g); }
    { const g = new THREE.BoxGeometry(11, 0.26, 24); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 11 / 2.4, uv.getY(i) * 24 / 2.4); g.translate(M.x1 + 5.5, M.y - 0.13, z); gp.deck.push(g); }
    { const Lr = Math.hypot(M.ramp, M.y - 0.12); const g = new THREE.BoxGeometry(Lr, 0.24, M.w); g.rotateZ(Math.atan2(M.y - 0.12, M.ramp)); g.translate(M.x0 + M.ramp / 2, (M.y + 0.12) / 2 - 0.12, z); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Lr / 2.4, uv.getY(i) * M.w / 2.4); gp.deck.push(g); }
    for (let x = M.x0 + M.ramp + 1; x < M.x1 + 10; x += 5) for (const s of [-1, 1]) { const zz = x > M.x1 ? z + s * 11.6 : z + s * (M.w / 2 - 0.2); B(gp.body, new THREE.CylinderGeometry(0.22, 0.22, 3.2, 8).translate(x, M.y - 1.7, zz), 0x5b4a3a); if (x < M.x1) { B(gp.body, new THREE.CylinderGeometry(0.13, 0.16, 0.35, 8).translate(x, M.y + 0.17, zz + s * 0.05), 0x2a2f36); } }
    for (const s of [-1, 1]) B(gp.body, box(L + 11, 0.22, 0.18, M.x0 + M.ramp + (L + 11) / 2, M.y - 0.3, z + s * (M.w / 2 + 0.05)), 0xe9e4da);
    // postes de luz
    for (let x = M.x0 + M.ramp + 4, k = 0; x < M.x1; x += 14, k++) { const s = k % 2 ? 1 : -1, zz = z + s * (M.w / 2 - 0.35); B(gp.body, new THREE.CylinderGeometry(0.06, 0.09, 3.6, 8).translate(x, M.y + 1.8, zz), 0x23272d); B(gp.body, box(0.9, 0.06, 0.12, x, M.y + 3.6, zz - s * 0.3), 0x23272d); B(gp.glow, box(0.5, 0.08, 0.3, x, M.y + 3.52, zz - s * 0.55), neon ? (k % 2 ? 0xff3fa8 : 0x29f0ff) : 0xfff1c9); }
    // bombas de combustível e capitania na ponta (T)
    for (const s of [-1, 1]) { B(gp.body, box(0.8, 1.5, 0.6, M.x1 + 8, M.y + 0.75, z + s * 6), 0xf2f2f2); B(gp.glow, box(0.5, 0.3, 0.02, M.x1 + 8, M.y + 1.15, z + s * 6 - 0.31), neon ? 0x45ff9a : 0x1fa8ff); }
    B(gp.body, box(4.2, 2.8, 3.2, M.x1 + 3, M.y + 1.4, z + 8.5), neon ? 0x1a1f2b : 0xf6f1e6); B(gp.body, box(4.8, 0.2, 3.8, M.x1 + 3, M.y + 2.9, z + 8.5), neon ? 0x29f0ff : 0x1b2c48); B(gp.chrome, box(0.06, 0.9, 2.4, M.x1 + 0.88, M.y + 1.6, z + 8.5), 0);
    // farolete de entrada da marina
    B(gp.body, new THREE.CylinderGeometry(0.5, 0.7, 6, 12).translate(M.x1 + 10, M.y + 3, z - 10), 0xf2f2f2); B(gp.body, new THREE.CylinderGeometry(0.52, 0.52, 1.2, 12).translate(M.x1 + 10, M.y + 3.2, z - 10), 0xd62828); B(gp.glow, new THREE.SphereGeometry(0.45, 10, 8).translate(M.x1 + 10, M.y + 6.4, z - 10), 0x2eff6a);
    // portal com o nome (bandeiras e canteiros)
    const gx = M.x0 - 1.2; for (const s of [-1, 1]) { B(gp.body, box(0.6, 5.6, 0.6, gx, 2.8, z + s * 3.6), neon ? 0x12161f : 0xfaf7f0); B(gp.body, new THREE.CylinderGeometry(0.8, 0.7, 0.8, 12).translate(gx - 1.4, 0.4, z + s * 4.6), 0xe8e0d0); B(gp.body, new THREE.SphereGeometry(0.9, 10, 8).translate(gx - 1.4, 1.3, z + s * 4.6), 0x2f7d3a); B(gp.chrome, new THREE.CylinderGeometry(0.05, 0.05, 7, 6).translate(gx - 3, 3.5, z + s * 6), 0); }
    B(gp.body, box(1.0, 1.3, 8.2, gx, 5.9, z), neon ? 0x12161f : 0x1b2c48);
    const merge = (arr, mat) => { if (!arr.length) return null; const g = mergeList(arr); const m = new THREE.Mesh(g, mat); m.userData.noLote98 = true; m.receiveShadow = true; return m; };
    const pg = this.pierG = new THREE.Group(); pg.name = 'marina106'; pg.userData.noLote98 = true; G.scene.add(pg);
    for (const [a, m] of [[gp.deck, mats.deck], [gp.body, mats.body], [gp.chrome, mats.chrome], [gp.glow, mats.glow]]) { const me = merge(a, m); if (me) pg.add(me); }
    // placas (nome da marina) dos dois lados do portal
    const sign = canvasTex(1024, 160, (c, w, h) => { c.fillStyle = neon ? '#0a0f1a' : '#1b2c48'; c.fillRect(0, 0, w, h); c.strokeStyle = neon ? '#29f0ff' : '#d9a93a'; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12); c.textAlign = 'center'; c.fillStyle = neon ? '#29f0ff' : '#f3d27a'; c.font = '800 74px sans-serif'; c.fillText((neon ? '◈ ' : '⚓ ') + this.name.toUpperCase(), w / 2, 90); c.font = '600 32px sans-serif'; c.fillStyle = '#ffffff'; c.fillText(neon ? 'Iates de luxo · docas holográficas' : 'Iates de luxo · Solara Bay', w / 2, 136); }, { clamp: true });
    const sm = new THREE.MeshBasicMaterial({ map: sign, toneMapped: false, transparent: neon, opacity: neon ? 0.92 : 1 }); this.signM = sm;
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.25), sm); p.position.set(gx + s * 0.52, 5.9, z); p.rotation.y = s * Math.PI / 2; p.userData.noLote98 = true; pg.add(p); }
    if (neon) { const holo = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.6), new THREE.MeshBasicMaterial({ map: sign, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); holo.position.set(M.x0 + 12, 6.5, z); holo.rotation.y = -Math.PI / 2; holo.userData.noLote98 = true; pg.add(holo); this.holo = holo; }
    // ---- iates
    for (const d of YACHTS) this._makeYacht(d);
    // amarras e passarelas (instanciadas: somem quando o iate sai)
    this.ropes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 5), new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.9 }), YACHTS.length * 2);
    this.ramps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.08, 1), mats.chrome, YACHTS.length);
    for (const m of [this.ropes, this.ramps]) { m.userData.noLote98 = true; m.frustumCulled = false; pg.add(m); }
    this._npcs();
    // espuma (esteira e borrifo) do iate pilotado
    const wk = this.wake = new THREE.Group(); wk.userData.noLote98 = true; wk.visible = false; G.scene.add(wk);
    const wg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, -0.5); this.wakeV = new THREE.Mesh(wg, mats.foam); wk.add(this.wakeV);
    this.spray = []; for (const s of [-1, 1]) { const sp = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), mats.foam); sp.rotation.y = s * 0.5; wk.add(sp); this.spray.push(sp); }
    // marcadores das provas
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(7, 0.35, 8, 36), mats.mark); this.ring.visible = false; this.ring.userData.noLote98 = true; G.scene.add(this.ring);
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 40, 10, 1, true).translate(0, 20, 0), mats.mark); this.beam.visible = false; this.beam.userData.noLote98 = true; G.scene.add(this.beam);
    this.buoys = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.55, 0.7, 1.6, 10).translate(0, 0.3, 0), new THREE.MeshStandardMaterial({ roughness: 0.5 }), 24); this.buoys.count = 0; this.buoys.userData.noLote98 = true; this.buoys.frustumCulled = false; G.scene.add(this.buoys);
    this.dockBox = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mats.mark); this.dockBox.visible = false; this.dockBox.userData.noLote98 = true; G.scene.add(this.dockBox);
    this.buildMs = Math.round(performance.now() - t0);
  }
  _plankTex() { const n = this.neon; return canvasTex(256, 256, (c, w, h) => { c.fillStyle = n ? '#2a2f3a' : '#b58a5a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { const y = i * 32; c.fillStyle = n ? (i % 2 ? '#303645' : '#262b36') : (i % 2 ? '#bd9262' : '#a97f52'); c.fillRect(0, y + 1, w, 30); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, y, w, 2); c.fillRect((i * 97) % w, y, 2, 32); for (let k = 0; k < 6; k++) { c.fillStyle = 'rgba(60,35,15,.12)'; c.fillRect((i * 53 + k * 41) % w, y + 6 + (k * 7) % 20, 40, 1); } } if (n) { c.fillStyle = 'rgba(41,240,255,.5)'; c.fillRect(0, 0, w, 1); } }); }
  _foamTex() { return canvasTex(128, 256, (c, w, h) => { c.clearRect(0, 0, w, h); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; for (let i = 0; i < 70; i++) { const x = (i * 37) % w, y = (i * 53) % h, r = 3 + (i % 5) * 2; c.globalAlpha = 0.25 + (i % 3) * 0.2; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.globalAlpha = 1; c.fillRect(0, 0, 10, h); c.fillRect(w - 10, 0, 10, h); }, { clamp: true }); }
  _hullMat(d) { const k = d.style === 'ouro' ? 'gold' : d.hull; let m = this.mats.hull.get(k); if (m) return m; m = d.style === 'ouro' ? this.mats.gold : new THREE.MeshStandardMaterial({ color: d.hull, metalness: d.style === 'classic' ? 0.05 : 0.35, roughness: d.style === 'classic' ? 0.22 : 0.26, side: THREE.DoubleSide }); if (d.style === 'ouro') m.side = THREE.DoubleSide; this.mats.hull.set(k, m); return m; }
  _makeYacht(d) {
    const G = this.G, mats = this.mats; const base = SPECS.boat;
    const v = new Vehicle('boat', G.scene, G.Q, d.hull);
    const built = buildYachtGeo(d, this.neon);
    v.spec = Object.assign({}, base, { name: this.neon ? d.nn : d.name, len: d.len, w: d.w, max: d.max, acc: d.acc_, steer: d.steer, grip: 1.15, cam: d.cam, brake: 2.6, lux: 'yacht', seat: built.helm, sit: false });
    v.r = d.w * 0.5 + 0.05; v.m106 = d; v.noEnter = true; d.v = v; d.H = built.H;
    const body = v.body, keep = v.tailMesh; while (body.children.length) body.remove(body.children[0]);
    const add = (list, mat) => { if (!list.length) return; const g = mergeList(list); const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = false; m.userData.noLote98 = true; body.add(m); };
    add(built.G.hull, this._hullMat(d)); add(built.G.body, mats.body); add(built.G.glass, mats.glass); add(built.G.chrome, d.style === 'ouro' ? mats.gold : mats.chrome); add(built.G.glow, mats.glow);
    if (keep) { keep.position.set(0, built.H + 0.6, -d.len / 2 + 0.2); keep.scale.setScalar(0.5); body.add(keep); }
    v.root.userData.noLote98 = true; v.body.userData.noLote98 = true;
    v.place(d.bx, d.bz, d.bh); v.parked = true; G.vehicles.push(v); this.yachts.push(v);
  }
  _npcs() {
    const G = this.G, M = MARINA, z = this.z, N = NPC_NAMES.length; const mat = this.mats.people;
    const mk = (g, n) => { const m = new THREE.InstancedMesh(g, mat, n); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); m.userData.noLote98 = true; m.frustumCulled = false; m.castShadow = true; this.pierG.add(m); return m; };
    this.P = { torso: mk(new THREE.CapsuleGeometry(0.19, 0.42, 3, 8).translate(0, 1.2, 0), N), head: mk(new THREE.SphereGeometry(0.125, 10, 8).translate(0, 1.7, 0), N), hair: mk(new THREE.SphereGeometry(0.138, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55).translate(0, 1.72, -0.01), N), legs: mk(new THREE.BoxGeometry(0.15, 0.84, 0.17).translate(0, -0.42, 0), N * 2), arms: mk(new THREE.BoxGeometry(0.1, 0.6, 0.11).translate(0, -0.3, 0), N * 2) };
    const skins = [0xf1c7a4, 0xd9a07a, 0xa8714e, 0x7b4a2e, 0xe8b894, 0x5a3520], shirts = [0xffffff, 0x1b2c48, 0xd64545, 0x2e8b57, 0xf2b134, 0x6a5acd, 0x20b2aa, 0xff7f50], pants = [0xf4f0e6, 0x2b3440, 0x3d5a80, 0xc8b28a, 0x1c1c1e], hairs = [0x1a1110, 0x3b2314, 0x6b4423, 0xc9a25b, 0x2a2a2a, 0x8a8a8a];
    const roles = ['walk', 'walk', 'walk', 'walk', 'chat', 'chat', 'chat', 'chat', 'wave', 'wave', 'rope', 'rope', 'crew', 'crew'];
    const C = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const role = roles[i]; const d = YACHTS[(i * 3) % YACHTS.length]; let x, zz, h = 0, a = 0, b = 0;
      if (role === 'walk') { a = M.x0 + M.ramp + 4 + i * 9; b = M.x1 - 6 - i * 11; x = lerp(a, b, (i * 0.37) % 1); zz = z + (i % 2 ? 1.2 : -1.2); }
      else if (role === 'chat') { const k = i - 4, pair = k >> 1; x = M.x0 + M.ramp + 18 + pair * 70 + (k % 2) * 1.1; zz = z + (pair % 2 ? 1.5 : -1.5); h = (k % 2) ? -Math.PI / 2 : Math.PI / 2; }
      else if (role === 'wave') { x = M.x1 + 4 - (i - 8) * 60; zz = z + (i % 2 ? 1.9 : -1.9); h = 0; }
      else if (role === 'rope') { const y = YACHTS[i === 10 ? 1 : 7]; x = y.bx + y.len * 0.3; zz = z + y.side * (M.w / 2 - 0.5); h = y.side > 0 ? 0 : Math.PI; }
      else { const y = YACHTS[i === 12 ? 0 : 6]; x = y.bx - y.len * 0.1 + 1.4; zz = z + y.side * (M.w / 2 - 0.9); h = y.side > 0 ? 0 : Math.PI; }
      const crew = role === 'crew';
      this.npcs.push({ i, role, name: NPC_NAMES[i], x, z: zz, h, h0: h, a, b, dir: i % 2 ? 1 : -1, sp: 1.05 + (i % 3) * 0.15, ph: i * 1.7, talkT: 0, waveT: 0 });
      C.setHex(crew ? 0xffffff : shirts[(i * 3) % shirts.length]); this.P.torso.setColorAt(i, C);
      C.setHex(skins[(i * 5) % skins.length]); this.P.head.setColorAt(i, C); this.P.arms.setColorAt(i * 2, C); this.P.arms.setColorAt(i * 2 + 1, C);
      C.setHex(hairs[(i * 7) % hairs.length]); this.P.hair.setColorAt(i, C);
      C.setHex(crew ? 0x1b2c48 : pants[(i * 2) % pants.length]); this.P.legs.setColorAt(i * 2, C); this.P.legs.setColorAt(i * 2 + 1, C);
    }
    for (const k in this.P) this.P[k].instanceColor.needsUpdate = true;
  }
  _poseNpcs(dt, t) {
    const P = this.P, p = this.G.player, M = MARINA, Mx = new THREE.Matrix4(), B = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), T = new THREE.Vector3(), E = new THREE.Euler();
    const foot = !p.vehicle && !(this.inner && this.inner.on);
    for (const n of this.npcs) {
      const dp = Math.hypot(p.x - n.x, p.z - n.z); let walk = 0, crouch = 0, wave = 0, gest = 0;
      if (n.role === 'walk') { if (!(foot && dp < 1.4)) { n.x += n.dir * n.sp * dt; if (n.x > Math.max(n.a, n.b)) n.dir = -1; if (n.x < Math.min(n.a, n.b)) n.dir = 1; walk = 1; n.h = n.dir > 0 ? Math.PI / 2 : -Math.PI / 2; } }
      else if (n.role === 'chat') gest = 1; else if (n.role === 'rope') crouch = 1;
      if (foot && dp < 9 && n.role !== 'rope') { const tgt = Math.atan2(p.x - n.x, p.z - n.z); if (n.role !== 'walk' || dp < 1.4) n.h += angD(n.h, tgt) * Math.min(1, dt * 3); if (n.role === 'wave' || n.role === 'crew' || dp < 3) wave = 1; }
      else if (n.role !== 'walk') n.h += angD(n.h, n.h0) * Math.min(1, dt * 1.5);
      if (foot && dp < 2.8 && t - n.talkT > 30 && t - (this._talkAll || -99) > 5) { n.talkT = t; this._talkAll = t; const L = LINES[n.role]; this.G.ui.toast('💬 <b>' + n.name + '</b>: ' + L[(n.i + Math.floor(t)) % L.length], 3600); }
      const ph = t * 6.5 * n.sp + n.ph, sw = walk ? Math.sin(ph) * 0.55 : 0, bob = walk ? Math.abs(Math.cos(ph)) * 0.04 : 0;
      const y = M.y + bob - crouch * 0.38;
      B.compose(T.set(n.x, y, n.z), Q.setFromEuler(E.set(0, n.h, 0)), S);
      const tilt = crouch * 0.55 + (gest ? Math.sin(t * 1.3 + n.ph) * 0.04 : 0);
      Mx.compose(T.set(0, 0, 0), Q.setFromEuler(E.set(tilt, 0, 0)), S); const BT = this._bt || (this._bt = new THREE.Matrix4()); BT.copy(Mx).premultiply(B);
      P.torso.setMatrixAt(n.i, Mx.copy(BT)); P.head.setMatrixAt(n.i, BT); P.hair.setMatrixAt(n.i, BT);
      for (const [k, sx] of [[0, -0.1], [1, 0.1]]) { const a = crouch ? -1.35 : (k ? sw : -sw); Mx.compose(T.set(sx, 0.92, 0), Q.setFromEuler(E.set(a, 0, 0)), S); P.legs.setMatrixAt(n.i * 2 + k, Mx.premultiply(B)); }
      for (const [k, sx] of [[0, -0.27], [1, 0.27]]) {
        let ax = walk ? (k ? -sw : sw) * 0.9 : 0, az = 0;
        if (crouch) ax = -1.1 + Math.sin(t * 4 + k * 2 + n.ph) * 0.35;
        if (gest && k === 1) ax = -0.5 + Math.sin(t * 2.2 + n.ph) * 0.35;
        if (wave && k === 1) { ax = -0.2; az = -2.6 + Math.sin(t * 9 + n.ph) * 0.35; }
        Mx.compose(T.set(sx, 1.46, 0), Q.setFromEuler(E.set(ax, 0, sx > 0 ? -az : az)), S); P.arms.setMatrixAt(n.i * 2 + k, Mx.premultiply(BT));
      }
    }
    for (const k in P) P[k].instanceMatrix.needsUpdate = true;
  }
  // ---------------------------------------------------------------- embarque / interior
  atBerth(v) { const d = v.m106; return Math.hypot(v.x - d.bx, v.z - d.bz) < 2.5 && Math.abs(angD(v.h, d.bh)) < 0.3; }
  hullDist(v, x, z) { const dx = x - v.x, dz = z - v.z, s = Math.sin(v.h), c = Math.cos(v.h); const lz = dx * s + dz * c, lx = dx * c - dz * s; return Math.hypot(Math.max(0, Math.abs(lx) - v.spec.w / 2), Math.max(0, Math.abs(lz) - v.spec.len / 2)); }
  nearYacht() { const p = this.G.player; if (p.vehicle || !this.built) return null; let best = null, bd = 4.2; for (const v of this.yachts) { if (v.driver) continue; const d = this.hullDist(v, p.x, p.z); if (d < bd) { bd = d; best = v; } } return best; }
  gangway(v) { const d = v.m106; return [d.bx - d.len * 0.1, this.z + d.side * (MARINA.w / 2 - 0.6)]; }
  async loadInner() { if (this.inner) return this.inner; if (!this.innerLoading) this.innerLoading = import(new URL('./iate106i.js', import.meta.url).href).then(async (mod) => { for (let i = 0; i < 40 && this.G.motor92 && this.G.motor92.busy; i++) await new Promise(r => setTimeout(r, 100)); this.inner = new mod.Iate106I(this.G, this); this.inner._makeMats(); return this.inner; }); return this.innerLoading; }
  board(v, how) {
    const G = this.G; if (!v || G.player.vehicle) return; this.stats.boards++;
    if (how === 'go') { this._pilot(v); return; }
    this.loadInner().then(I => respawnFade(() => { I.enter(v, false); this.stats.interiors++; })).catch(e => { this.err = String(e && e.message || e); console.warn('[i106]', e); });
  }
  _pilot(v) { const G = this.G; this.anchor.delete(v); G.enterVehicle(v); this.startT = 1.6; this._startSound(); this.stats.drives++; G.ui.toast('🔑 <b>' + v.spec.name + '</b> · motor ligado! ' + (G.touch ? 'Acelere devagar: o iate é pesado. ⚓ âncora · 🅿️ atracar · 🛋️ interior' : 'W/S acelera e ré · A/D leme · botões ⚓ 🅿️ 🛋️ na lateral'), 4200); }
  interiorFromHelm() { const G = this.G, p = G.player, v = p.vehicle; if (!v || !v.m106) return; if (v.speed > 1.5) { G.ui.toast('Pare o iate (ou solte a ⚓ âncora) para descer ao interior', 1800); return; }
    this.loadInner().then(I => respawnFade(() => { this._detach(v); this.anchor.add(v); I.enter(v, true); this.stats.interiors++; })); }
  _detach(v) { const G = this.G, p = G.player; G.scene.add(G.hero.g); G.hero.g.rotation.set(0, 0, 0); G.hero.g.scale.setScalar(1); v.driver = null; v.parked = true; p.vehicle = null; v.vx = v.vz = v.vf = 0; v.steer = 0; try { DriveUI.setDriving(false, v); } catch (e) { } }
  leaveInterior(toHelm) { const I = this.inner; if (!I || !I.on) return; const v = I.v; respawnFade(() => { I.exit(); if (toHelm || !this.atBerth(v)) { this._pilot(v); } else { const [x, z] = this.gangway(v); this.G.placeOnFoot(x, z, v.m106.side > 0 ? Math.PI : 0); this.G.player.y = MARINA.y; } }); }
  toggleAnchor() { const v = this.G.player.vehicle; if (!v || !v.m106) return; if (this.anchor.has(v)) { this.anchor.delete(v); this.G.ui.toast('⚓ Âncora recolhida · pode acelerar', 1500); } else { this.anchor.add(v); this.G.ui.toast('⚓ Âncora lançada · o iate fica parado', 1500); this._horn(0.5); } }
  autoDock() { const G = this.G, v = G.player.vehicle; if (!v || !v.m106 || this.dock) return; const d = v.m106; if (Math.hypot(v.x - d.bx, v.z - d.bz) > 90) { G.ui.toast('Chegue perto da ' + this.name + ' para atracar na sua vaga 🅿️', 2000); return; }
    this.anchor.delete(v); this.dock = { v, t: 0, dur: 4.5, x0: v.x, z0: v.z, h0: v.h }; G.ui.toast('🅿️ Atracando na vaga… os marinheiros já vão amarrar', 2200); }
  _finishDock(v) { const G = this.G; this.dock = null; v.place(v.m106.bx, v.m106.bz, v.m106.bh); this._detach(v); const [x, z] = this.gangway(v); G.placeOnFoot(x, z, v.m106.side > 0 ? Math.PI : 0); G.player.y = MARINA.y; this.stats.docks++; G.ui.toast('⚓ <b>' + v.spec.name + '</b> atracado e amarrado. Bem-vindo de volta!', 2600); }
  _startSound() { const A = this.G.audio; try { if (!A || !A.ctx || A.muted) return; const c = A.ctx, t = c.currentTime, out = A.master || c.destination; const o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(16, t); o.frequency.exponentialRampToValueAtTime(58, t + 1.0); o.frequency.exponentialRampToValueAtTime(40, t + 1.9); lp.type = 'lowpass'; lp.frequency.value = 420; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.3); g.gain.setValueAtTime(0.32, t + 1.4); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.3); lfo.frequency.value = 11; lg.gain.value = 0.1; lfo.connect(lg); lg.connect(g.gain); o.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t + 2.4); lfo.start(t); lfo.stop(t + 2.4); this._horn(1.9); } catch (e) { } }
  _horn(delay = 0) { const A = this.G.audio; try { if (!A || !A.ctx || A.muted) return; const c = A.ctx, t = c.currentTime + delay, out = A.master || c.destination; for (const f of [146.8, 185]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.08, t + 0.05); g.gain.setValueAtTime(0.08, t + 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; o.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t + 1); } } catch (e) { } }
  // ---------------------------------------------------------------- provas
  canMission() { const v = this.G.player.vehicle; return !!(v && v.m106 && !this.mis && !this.dock && Math.hypot(v.x - this.missionStart[0], v.z - this.missionStart[1]) < 130); }
  startMission(k) {
    const G = this.G, v = G.player.vehicle; if (!v || !v.m106 || this.mis) return; this.anchor.delete(v);
    const m = this.mis = { k, t: 0, i: 0, v, pts: [], r: 9, limit: 180 };
    if (k === 'slalom') { m.pts = this.slalom.map(p => p.slice()); m.r = 9; m.limit = 150; m.min = 22; this._buoys(true); }
    else if (k === 'entrega') { m.pts = this.route.map(p => p.slice()); m.r = 16; m.limit = 200; m.min = 30; }
    else if (k === 'fotos') { m.pts = this.photos.map(p => [p.x, p.z]); m.r = 22; m.limit = 260; m.min = 30; }
    else { const d = v.m106; if (this.hullDist(v, d.bx, d.bz) < 30) { this.mis = null; G.ui.toast('Para a Atracação Perfeita, afaste-se pelo menos 40 m da sua vaga e aceite de novo ⚓', 2600); return; } m.pts = [[d.bx, d.bz]]; m.r = 2.2; m.limit = 150; m.min = 6; m.hold = 0; this.dockBox.visible = true; this.dockBox.scale.set(d.w + 1.6, 1, d.len + 2.4); this.dockBox.position.set(d.bx, WATER_Y + 0.35, d.bz); this.dockBox.rotation.y = d.bh; }
    this.stats.missions[k] = (this.stats.missions[k] || 0) + 1; this.tip.hidden = true; this.hudM.hidden = false; G.audio && G.audio.chime && G.audio.chime('coin');
    G.ui.big({ slalom: 'SLALOM DAS BOIAS', entrega: 'ENTREGA NA PRAIA SUL', fotos: 'PASSEIO DE FOTOS', atracar: 'ATRACAÇÃO PERFEITA' }[k]);
    G.ui.toast({ slalom: '🏁 Passe pelos 10 portões de boias (anel brilhante) em zigue-zague!', entrega: '📦 Leve as caixas de frutas até o quiosque da Praia Sul. Siga os anéis!', fotos: '📸 Passe pelos 4 mirantes no mar para fotografar a costa', atracar: '⚓ Volte para a sua vaga (retângulo brilhante) e pare dentro dele, alinhado' }[k], 3600);
  }
  _buoys(on) { const B = this.buoys; if (!on) { B.count = 0; return; } const Mx = new THREE.Matrix4(), C = new THREE.Color(); let n = 0; for (const [x, z] of this.slalom) for (const s of [-1, 1]) { Mx.makeTranslation(x + s * 7, WATER_Y, z); B.setMatrixAt(n, Mx); B.setColorAt(n, C.setHex(s < 0 ? 0xe63946 : 0x2a9d8f)); n++; } B.count = n; B.instanceMatrix.needsUpdate = true; if (B.instanceColor) B.instanceColor.needsUpdate = true; }
  endMission(ok, why) {
    const G = this.G, m = this.mis; if (!m) return; this.mis = null; this.hudM.hidden = true; this.ring.visible = this.beam.visible = this.dockBox.visible = false; this._buoys(false);
    if (!ok) { G.ui.toast('🏁 ' + (why || 'Prova encerrada'), 2000); return; }
    if (m.t < m.min) { G.ui.toast('Prova anulada: tempo impossível 🤔', 2000); return; } // anti-trapaça: teleporte/atalho
    const prize = { slalom: 650, entrega: 800, fotos: 500, atracar: 450 }[m.k], fol = { slalom: 40, entrega: 50, fotos: 80, atracar: 30 }[m.k];
    let stars = 3; if (m.k === 'atracar') stars = m.score; else stars = m.t < m.limit * 0.45 ? 3 : m.t < m.limit * 0.7 ? 2 : 1;
    const money = Math.round(prize * (0.6 + stars * 0.2)); G.addMoney && G.addMoney(money); G.addFollowers && G.addFollowers(fol); G.persist && G.persist();
    const rec = !this.best[m.k] || m.t < this.best[m.k]; if (rec) { this.best[m.k] = Math.round(m.t * 10) / 10; this._saveBest(); }
    this.last = { k: m.k, t: m.t, stars, money }; G.audio && G.audio.chime && G.audio.chime('win'); G.ui.big('PROVA CONCLUÍDA ' + '⭐'.repeat(stars));
    G.ui.toast('🛥️ ' + (why || 'Muito bem!') + '<br>' + '⭐'.repeat(stars) + ' · ' + m.t.toFixed(1) + ' s' + (rec ? ' · <b>novo recorde!</b>' : '') + '<br><b>+$' + money + '</b> · +' + fol + ' seguidores', 4200);
  }
  _missionTick(dt) {
    const G = this.G, m = this.mis, v = G.player.vehicle; if (!m) return;
    if (v !== m.v) { this.endMission(false, 'Prova cancelada: você saiu do iate'); return; }
    m.t += dt; if (m.t > m.limit) { this.endMission(false, 'O tempo acabou! Tente de novo pelo 🏁'); return; }
    const [x, z] = m.pts[m.i]; const d = Math.hypot(v.x - x, v.z - z);
    if (m.k === 'atracar') {
      const dd = v.m106, off = Math.hypot(v.x - dd.bx, v.z - dd.bz), ang = Math.abs(angD(v.h, dd.bh)), angB = Math.min(ang, Math.PI - ang);
      if (off < 3.2 && angB < 0.35 && v.speed < 1.5) { m.hold += dt; if (m.hold > 2) { m.score = off < 1.2 && angB < 0.12 ? 3 : off < 2.2 && angB < 0.22 ? 2 : 1; this.endMission(true, 'Atracação ' + ['', 'boa', 'ótima', 'perfeita'][m.score] + '!'); this._finishDock(v); return; } } else m.hold = 0;
      this.hudT.textContent = '⚓ Atracação · ' + off.toFixed(1) + ' m · ' + Math.round(angB * 57) + '° · ' + Math.ceil(m.limit - m.t) + ' s';
      return;
    }
    this.ring.visible = this.beam.visible = true; this.ring.position.set(x, WATER_Y + 1.6, z); this.beam.position.set(x, WATER_Y, z); const nx = m.pts[m.i + 1]; this.ring.rotation.y = nx ? Math.atan2(nx[0] - x, nx[1] - z) : 0; this.ring.scale.setScalar(m.k === 'slalom' ? 0.9 : m.k === 'fotos' ? 1.5 : 1.2);
    if (d < m.r) {
      m.i++; G.audio && G.audio.chime && G.audio.chime('coin');
      if (m.k === 'fotos') { const ph = this.photos[m.i - 1]; G.ui.toast('📸 Foto: ' + ph.n + '!', 1800); try { G.audio && G.audio.chime && G.audio.chime('photo'); } catch (e) { } }
      if (m.i >= m.pts.length) { this.endMission(true, { slalom: 'Slalom completo!', entrega: 'Entrega feita! O quiosque agradece 🍍', fotos: 'Álbum da costa completo!' }[m.k]); return; }
    }
    const lab = { slalom: '🏁 Slalom · portão ', entrega: '📦 Entrega · ponto ', fotos: '📸 Fotos · mirante ' }[m.k];
    this.hudT.textContent = lab + (m.i + 1) + '/' + m.pts.length + ' · ' + Math.floor(m.t / 60) + ':' + String(Math.floor(m.t % 60)).padStart(2, '0') + ' · ' + Math.round(d) + ' m';
  }
  // ---------------------------------------------------------------- por quadro
  update(dt, t, camera) {
    this._barT = (this._barT || 0) - dt; if (this._barT <= 0 && this.bar) { this._barT = 0.5; // não cobre a coluna dos olhos (#edgeCol)
      const W = innerWidth, H = innerHeight, hudOff = !this._hud || this._hud.hidden || getComputedStyle(this._hud).display === 'none'; this.bar.style.display = hudOff ? 'none' : '';
      // obstáculos da borda direita: olhos, coluna da borda, dinheiro/vida (#topR e filhos) e qualquer barra fixa no alto à direita
      let bot = 0, leftMost = W; for (const id of ['o99col', 'edgeCol', 'topR', 'topBar', 'bPause', 'bBack']) { const e = document.getElementById(id); if (!e || e.hidden) continue; const r = e.getBoundingClientRect(); if (r.height < 2 || r.width < 2 || r.right < W - 140) continue; bot = Math.max(bot, r.bottom); leftMost = Math.min(leftMost, r.left); }
      for (const e of document.querySelectorAll('#topR *, #hud > div')) { if (e === this.bar || e.contains(this.bar)) continue; const r = e.getBoundingClientRect(); if (r.height < 2 || r.width < 2 || r.width > 260 || r.top > H * 0.3 || r.right < W - 140 || getComputedStyle(e).position !== 'fixed' && !e.closest('#topR')) continue; bot = Math.max(bot, r.bottom); }
      const bh = this.bar.offsetHeight || 0, limit = H * (document.body.classList.contains('touch') ? 0.62 : 0.86); let top = Math.max(Math.round(H * 0.3), Math.round(bot + 10)), right = 10; let lim = limit; for (const id of ['drvBrake', 'drvRev', 'drvCruise', 'drvRight', 'drvBeam', 'drivePad', 'stick', 'drvWheel']) { const e = document.getElementById(id); if (!e || !e.offsetParent) continue; const q = e.getBoundingClientRect(); if (q.width > 3 && q.right > W - 200 && q.top > bot) lim = Math.min(lim, q.top - 8); } const limit2 = Math.max(lim, bot + 10 + bh) > lim ? lim : lim;
      if (top + bh > limit2) { right = Math.round(W - Math.min(leftMost, W - 70) + 8); top = Math.max(Math.round(bot > H * 0.5 ? 60 : Math.min(bot + 10, H * 0.3)), 60); if (top + bh > limit) top = Math.max(60, Math.round(limit - bh)); }
      this.bar.style.top = top + 'px'; this.bar.style.right = right + 'px';
      if (this.hudM && !this.hudM.hidden) { const pr = this.hudM.getBoundingClientRect(); let pt = 62; // painel da prova: abaixo de tudo que está no alto e cruza a mesma faixa
        for (const e of document.querySelectorAll('button, #topBar, #topR, #mapw')) { if (e === this.hudM || this.hudM.contains(e) || this.bar.contains(e) || !e.offsetParent) continue; const q = e.getBoundingClientRect(); if (q.width < 3 || q.height < 3 || q.top > H * 0.3 || q.right < pr.left || q.left > pr.right) continue; pt = Math.max(pt, Math.round(q.bottom + 6)); }
        if (document.body.classList.contains('touch')) { this.hudM.style.top = 'auto'; this.hudM.style.bottom = Math.round(H * 0.3) + 'px'; } else { this.hudM.style.bottom = ''; this.hudM.style.top = Math.min(pt, Math.round(H * 0.4)) + 'px'; } } }
    const G = this.G, p = G.player; if (!p || !camera) return;
    const cx = camera.position.x, cz = camera.position.z, dm = Math.hypot(cx - (-150), cz - this.z);
    if (!this.built) { if (dm < 520 || (p.vehicle && p.vehicle.m106)) this.build(); if (!this.built) return; }
    const I = this.inner && this.inner.on ? this.inner : null;
    if (I) I.update(dt, t);
    if (!this._cv && G.convite101 && G.convite101.tips) { G.convite101.tips.push({ id: 'i106Tip', inv: () => !this.mis }); this._cv = true; }
    const near = dm < 700; this.pierG.visible = near || !!I;
    const pv = p.vehicle;
    // iates parados: balançam nas ondas; longe da câmera somem; fora da vaga e longe do jogador voltam para a vaga
    for (const v of this.yachts) {
      const dv = Math.hypot(v.x - cx, v.z - cz); const mine = pv === v || (I && I.v === v);
      v.root.visible = mine || dv < 900;
      if (!v.driver && !mine && !(this.dock && this.dock.v === v)) {
        if (!this.atBerth(v) && Math.hypot(v.x - p.x, v.z - p.z) > 320 && dv > 320) { v.place(v.m106.bx, v.m106.bz, v.m106.bh); this.anchor.delete(v); }
        if (dv < 420) { const w0 = waveH(v.x, v.z, t); v.y = WATER_Y + 0.15 + w0 * 0.7; v.pitch = Math.sin(t * 0.8 + v.m106.bx) * 0.012; v.roll = Math.sin(t * 0.63 + v.m106.bz) * 0.02; v.sync(dt); }
      }
    }
    // amarras e passarelas
    if (near) { const Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), T = new THREE.Vector3(), D = new THREE.Vector3(); let ri = 0;
      YACHTS.forEach((d, k) => { const v = d.v, on = this.atBerth(v) && !v.driver; const [gx, gz] = this.gangway(v); const hz = d.bz - d.side * d.w / 2;
        if (on) { T.set(gx, MARINA.y + 0.1, (gz + hz) / 2 + d.side * 0.2); S.set(1, 1, Math.abs(hz - gz) + 0.6); Mx.compose(T, Q.identity(), S); } else Mx.makeScale(0, 0, 0); this.ramps.setMatrixAt(k, Mx);
        for (const e of [-1, 1]) { if (on) { const a = new THREE.Vector3(d.bx + e * d.len * 0.38, MARINA.y + 0.2, this.z + d.side * (MARINA.w / 2 - 0.2)), b = new THREE.Vector3(d.bx + e * d.len * 0.42, v.y + (d.H || 2) * 0.9, hz + d.side * 0.3); D.subVectors(b, a); const L = D.length(); Q.setFromUnitVectors(_up, D.normalize()); Mx.compose(T.addVectors(a, b).multiplyScalar(0.5), Q, S.set(1, L, 1)); } else Mx.makeScale(0, 0, 0); this.ropes.setMatrixAt(ri++, Mx); } });
      this.ropes.instanceMatrix.needsUpdate = this.ramps.instanceMatrix.needsUpdate = true;
      if (dm < 260) this._poseNpcs(dt, t);
      if (this.holo) this.holo.material.opacity = 0.35 + Math.sin(t * 2.4) * 0.12;
    }
    // cartão de embarque
    const pr111 = G.nov && G.nov.get && G.nov.get('prancha517'); const ny = !I && !pv && !(pr111 && pr111.on) && !(G.bail && G.bail.mode && G.bail.mode !== 'swim') ? this.nearYacht() : null; // ACDM-111: na prancha não oferece embarque
    if (ny !== this.near) { this.near = ny; this.card.hidden = !ny; if (ny) this.cardT.textContent = '🛥️ ' + ny.spec.name + ' · ' + (G.touch ? 'toque em Entrar para conhecer por dentro' : 'E = entrar') + ' · ou pilote agora'; }
    // pilotando um iate da marina
    const mine = pv && pv.m106 ? pv : null;
    if (this.startT > 0) this.startT -= dt;
    if (this.dock) { const D = this.dock, v = D.v, d = v.m106; D.t += dt; const u = Math.min(1, D.t / D.dur), e = u * u * (3 - 2 * u); v.x = lerp(D.x0, d.bx, e); v.z = lerp(D.z0, d.bz, e); v.h = D.h0 + angD(D.h0, d.bh) * e; v.vx = v.vz = v.vf = 0; v.sync(dt); if (u >= 1) this._finishDock(v); }
    const spd = mine ? mine.speed || 0 : 0;
    const show = (b, on) => { if (b.hidden === on) b.hidden = !on; };
    show(this.bAnc, !!mine && !this.dock); if (mine) this.bAnc.classList.toggle('on', this.anchor.has(mine));
    show(this.bDoc, !!mine && !this.dock && !this.mis && Math.hypot(mine.x - mine.m106.bx, mine.z - mine.m106.bz) < 90 && spd < 7);
    show(this.bInt, !!mine && !this.dock && spd < 1.5);
    show(this.bUse, !!I && !!I.cur); if (I && I.cur && this._useLab !== I.cur.label) { this._useLab = I.cur.label; this.bUse.lastChild.textContent = I.cur.label; this.bUse.firstChild.textContent = I.cur.icon; }
    show(this.bOut, !!I);
    // convite das provas (o convite101 recolhe no botão 🏁)
    const wantTip = this.canMission(); if (this.tip.hidden === wantTip) this.tip.hidden = !wantTip;
    this._missionTick(dt);
    // esteira
    const W = this.wake; if (mine && spd > 1 && !(G.agua111 && G.agua111.on)) { W.visible = true; const [fx, fz] = [Math.sin(mine.h), Math.cos(mine.h)], L = mine.spec.len, k = clamp(spd / 18, 0, 1); W.position.set(mine.x - fx * L * 0.48, WATER_Y + 0.05 + waveH(mine.x, mine.z, t) * 0.7, mine.z - fz * L * 0.48); W.rotation.y = mine.h; this.wakeV.scale.set(mine.spec.w * (1 + k * 1.6), 1, 8 + k * 26); this.mats.foam.opacity = 0.25 + k * 0.6; for (const [i, sp] of this.spray.entries()) { const s = i ? 1 : -1; sp.position.set(s * mine.spec.w * 0.42, -0.1, L * 0.86); sp.scale.set(1.2 + k * 2.5, 0.2 + k * 1.6 * (0.8 + Math.sin(t * 17 + i) * 0.2), 1); sp.rotation.y = s * 0.9; } } else if (W.visible) { W.visible = false; this.mats.foam.opacity = 0; }
  }
  act() { // E / botão de ação a pé: embarcar no iate ao lado; dentro do interior: usar o objeto da frente
    if (this.inner && this.inner.on) { this.inner.use(); return true; }
    if (this.near && !this.G.player.vehicle) { this.board(this.near, 'in'); return true; }
    return false;
  }
  drive(dt, mx, my, input) { return !!(this.inner && this.inner.on && this.inner.drive(dt, mx, my, input)); }
  cam(camera, dt) { return !!(this.inner && this.inner.on && this.inner.cam(camera, dt)); }
  // ---------------------------------------------------------------- testes
  info() { return { built: this.built, z: this.z, buildMs: this.buildMs, yachts: this.yachts.map(v => ({ n: v.spec.name, x: +v.x.toFixed(1), z: +v.z.toFixed(1), berth: this.atBerth(v), len: v.spec.len })), npcs: this.npcs.length, near: this.near ? this.near.spec.name : null, mis: this.mis ? { k: this.mis.k, i: this.mis.i, t: +this.mis.t.toFixed(1) } : null, last: this.last || null, inner: this.inner ? this.inner.info() : null, stats: this.stats, anchor: this.anchor.size, dock: !!this.dock, tip: !this.tip.hidden, err: this.err || null }; }
}
