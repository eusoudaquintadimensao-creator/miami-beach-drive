// ACDM-97: Animais de Poder — modelos 3D 100% procedurais (feitos à mão em código, sem arquivos baixados).
// Tigre, lobo, raposa, urso (quadrúpedes com esqueleto de grupos: pernas com joelho, pescoço, cabeça, mandíbula, cauda em 3 partes)
// e águia, coruja (aves com asas em 2 painéis de penas recortadas, cauda em leque, pernas com garras).
// Pelagens/plumagens pintadas em canvas (gradiente dorso→barriga, listras, máscara do focinho, penas com fios), 2–3 variações por espécie.
// Neon Distrito: brilho holográfico sutil (emissivo) opcional. Sem rede, sem eval, sem innerHTML.
import * as THREE from 'three';

export const ESPECIES = ['lobo', 'tigre', 'raposa', 'urso', 'aguia', 'coruja'];
export const AVES = { aguia: true, coruja: true };
export const NOMES = { lobo: 'Lobo', tigre: 'Tigre', raposa: 'Raposa', urso: 'Urso', aguia: 'Águia', coruja: 'Coruja' };
export const ICONES = { lobo: '🐺', tigre: '🐯', raposa: '🦊', urso: '🐻', aguia: '🦅', coruja: '🦉' };
export const PELAGENS = {
  lobo: [
    { id: 'cinza', nome: 'Lobo-cinzento', back: '#55504b', side: '#8b847b', belly: '#e2dccf', dark: '#25211f', mask: '#efe9dc', eye: '#d39a2c', ear: '#3a3431' },
    { id: 'artico', nome: 'Lobo-ártico', back: '#d3cfc6', side: '#e9e6df', belly: '#f8f6f1', dark: '#8f887e', mask: '#fbfaf6', eye: '#c79a3c', ear: '#b8b0a4' },
    { id: 'negro', nome: 'Lobo-negro', back: '#1d1b1a', side: '#2b2826', belly: '#4b4643', dark: '#0f0e0d', mask: '#3d3936', eye: '#e2b13a', ear: '#141211' },
  ],
  tigre: [
    { id: 'laranja', nome: 'Tigre-de-bengala', back: '#cf6716', side: '#e68a2e', belly: '#f7f0e4', dark: '#16100b', stripe: '#16100b', mask: '#f7f1e6', eye: '#d9b23c', ear: '#1d140e' },
    { id: 'branco', nome: 'Tigre-branco', back: '#e9e3d6', side: '#f2ede4', belly: '#fbf9f5', dark: '#2a2521', stripe: '#2c2724', mask: '#fdfcf9', eye: '#5d9fd6', ear: '#2a2521' },
    { id: 'dourado', nome: 'Tigre-dourado', back: '#e2a654', side: '#ecbd73', belly: '#fbf3e3', dark: '#9a5a26', stripe: '#a8622a', mask: '#fcf6ea', eye: '#c9a23a', ear: '#8a5524' },
  ],
  raposa: [
    { id: 'vermelha', nome: 'Raposa-vermelha', back: '#bb4a16', side: '#d96a2a', belly: '#f4ede3', dark: '#24170f', mask: '#f7f2ea', eye: '#c88a1e', ear: '#1e130d', tip: '#f7f2ea' },
    { id: 'artica', nome: 'Raposa-do-ártico', back: '#e4e1db', side: '#f1efea', belly: '#fbfaf7', dark: '#a49d93', mask: '#fdfcfa', eye: '#b8862e', ear: '#c9c3ba', tip: '#ffffff' },
    { id: 'prateada', nome: 'Raposa-prateada', back: '#2c2b2e', side: '#4a494d', belly: '#6c6a6e', dark: '#141315', mask: '#b9b7b4', eye: '#d0a03a', ear: '#18171a', tip: '#f4f2ee' },
  ],
  urso: [
    { id: 'pardo', nome: 'Urso-pardo', back: '#4e3220', side: '#664330', belly: '#5a3b28', dark: '#1d140e', mask: '#7a5638', eye: '#2a180e', ear: '#3c2618' },
    { id: 'polar', nome: 'Urso-polar', back: '#ece6d6', side: '#f2ede1', belly: '#e6dfcc', dark: '#24211e', mask: '#f4efe4', eye: '#1c1612', ear: '#ddd5c2' },
    { id: 'negro', nome: 'Urso-negro', back: '#1b1716', side: '#25201e', belly: '#211c1a', dark: '#0c0a09', mask: '#9a7454', eye: '#2a1a10', ear: '#151110' },
  ],
  aguia: [
    { id: 'cabecabranca', nome: 'Águia de cabeça branca', body: '#3a2617', wing: '#33210f', tipc: '#1b120a', head: '#f6f3ec', tail: '#f4f1ea', belly: '#3d2919', beak: '#f2b42a', feet: '#f1c232', eye: '#f2d25a', bar: null },
    { id: 'dourada', nome: 'Águia-dourada', body: '#4c311e', wing: '#45301f', tipc: '#20150c', head: '#b98238', tail: '#3e2b1c', belly: '#4a3020', beak: '#3a3532', feet: '#f0c23a', eye: '#a86a1e', bar: '#2c1f14' },
    { id: 'harpia', nome: 'Águia-harpia', body: '#3a3c41', wing: '#34363b', tipc: '#17181b', head: '#a7abb1', tail: '#3a3c41', belly: '#f1f0ea', beak: '#232326', feet: '#efc13c', eye: '#e8b43a', bar: '#e9e8e2', band: '#26272b' },
  ],
  coruja: [
    { id: 'neves', nome: 'Coruja-das-neves', body: '#f4f2ec', wing: '#f1efe8', tipc: '#d8d4cb', head: '#f7f5f0', tail: '#efede6', belly: '#fbfaf7', beak: '#2b2927', feet: '#f4f2ec', eye: '#f2c419', bar: '#3c3833', disc: '#ffffff' },
    { id: 'parda', nome: 'Coruja-parda', body: '#8a6644', wing: '#7d5c3c', tipc: '#4a3420', head: '#93704c', tail: '#7a5a3a', belly: '#d9c4a2', beak: '#d8c9a8', feet: '#d9c4a2', eye: '#1c1410', bar: '#4a3422', disc: '#e9dcc3' },
    { id: 'orelhuda', nome: 'Corujão-orelhudo', body: '#76573a', wing: '#6c4f34', tipc: '#3c2a1a', head: '#7e5e3e', tail: '#6a4e34', belly: '#cdb48d', beak: '#2a2622', feet: '#cdb48d', eye: '#f08c1c', bar: '#33251a', disc: '#c79a62', tufts: true },
  ],
};

// ---------------------------------------------------------------- utilidades de cor
const hx = (s) => { const n = parseInt(s.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function hash(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }

// textura por pixel: fn(u, v, out) -> rgb; adiciona "pelo" (fios ao longo de v) e variação suave
function pixTex(w, h, fn, fur = 1, wrapU = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); const img = g.createImageData(w, h); const d = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x + 0.5) / w, v = (y + 0.5) / h;
    const col = fn(u, v, x, y);
    const strand = (hash(x, Math.floor(y / 3)) - 0.5) * 0.16 * fur + (vnoise(x / 9, y / 9) - 0.5) * 0.12 * fur;
    const k = 1 + strand; const i = (y * w + x) * 4;
    d[i] = Math.max(0, Math.min(255, col[0] * k)); d[i + 1] = Math.max(0, Math.min(255, col[1] * k)); d[i + 2] = Math.max(0, Math.min(255, col[2] * k)); d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = wrapU ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 4;
  return t;
}

// ---------------------------------------------------------------- loft: tubo orgânico com seção elíptica (dorso ryT, barriga ryB)
function cr(p0, p1, p2, p3, t) { const t2 = t * t, t3 = t2 * t; return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); }
// keys: [[z, y, rx, ryT, ryB, (x)]] em ordem; u=0.25 é o dorso (topo), u=0.75 a barriga; v vai do 1º ao último key
export function loft(keys, rings = 18, seg = 14, v0 = 0, v1 = 1) {
  const n = keys.length, S = [];
  const g = (j) => keys[Math.max(0, Math.min(n - 1, j))];
  for (let i = 0; i <= rings; i++) {
    const tt = i / rings * (n - 1); const k = Math.min(n - 2, Math.floor(tt)); const f = tt - k; const row = [];
    for (let c = 0; c < 6; c++) row.push(cr(g(k - 1)[c] || 0, g(k)[c] || 0, g(k + 1)[c] || 0, g(k + 2)[c] || 0, f));
    for (let c = 2; c < 5; c++) row[c] = Math.max(0.002, row[c]);
    S.push(row);
  }
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= rings; i++) {
    const r = S[i];
    for (let j = 0; j <= seg; j++) {
      const a = j / seg * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
      pos.push(r[5] + r[2] * c, r[1] + (s > 0 ? r[3] : r[4]) * s, r[0]); uv.push(j / seg, v0 + (v1 - v0) * i / rings);
    }
  }
  const W = seg + 1;
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * W + j, b = a + W; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const c0 = pos.length / 3; pos.push(S[0][5], S[0][1], S[0][0]); uv.push(0.5, v0);
  const c1 = c0 + 1; pos.push(S[rings][5], S[rings][1], S[rings][0]); uv.push(0.5, v1);
  for (let j = 0; j < seg; j++) { idx.push(c0, j + 1, j); const a = rings * W + j; idx.push(c1, a, a + 1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  geo.computeVertexNormals();
  const nr = geo.attributes.normal;
  for (let i = 0; i <= rings; i++) { const a = i * W, b = a + seg; const x = nr.getX(a) + nr.getX(b), y = nr.getY(a) + nr.getY(b), z = nr.getZ(a) + nr.getZ(b); const l = Math.hypot(x, y, z) || 1; nr.setXYZ(a, x / l, y / l, z / l); nr.setXYZ(b, x / l, y / l, z / l); }
  geo.computeBoundingSphere();
  return geo;
}
// tubo vertical (pernas): constrói ao longo de +z e gira para descer em -y
function legGeo(keys, rings = 8, seg = 10, v0 = 0, v1 = 1) { const g = loft(keys, rings, seg, v0, v1); g.rotateX(Math.PI / 2); return g; }

// ---------------------------------------------------------------- pintura das pelagens
const TEX = new Map();
function texOnce(key, mk) { if (!TEX.has(key)) TEX.set(key, mk()); return TEX.get(key); }
function furBase(P, u, v) {
  const d = Math.sin(u * Math.PI * 2); // 1 dorso, -1 barriga
  const back = hx(P.back), side = hx(P.side), belly = hx(P.belly);
  let c = mixc(belly, side, sstep(-0.62, -0.15, d));
  c = mixc(c, back, sstep(0.3, 0.9, d));
  return c;
}
function bodyTex(sp, P) {
  return texOnce('b' + sp + P.id, () => pixTex(256, 128, (u, v) => {
    const d = Math.sin(u * Math.PI * 2); let c = furBase(P, u, v);
    if (sp === 'lobo') { const sad = sstep(0.45, 0.85, d) * sstep(0.15, 0.4, v) * (1 - sstep(0.75, 0.95, v)); c = mixc(c, hx(P.dark), sad * 0.55); }
    if (sp === 'tigre') {
      const wob = Math.sin(u * 37 + v * 9) * 0.012 + (vnoise(u * 20, v * 30) - 0.5) * 0.03;
      const s = Math.abs(Math.sin((v * 15.5 + wob * 15 + (u > 0.5 ? 0.35 : 0)) * Math.PI));
      const thr = 0.93 - sstep(-0.5, 0.9, d) * 0.16; // listras mais grossas no dorso, somem na barriga
      if (s > thr && d > -0.55) c = mixc(c, hx(P.stripe), Math.min(1, (s - thr) * 18));
    }
    if (sp === 'raposa') { const chest = sstep(0.62, 0.95, v) * sstep(0.1, -0.6, d); c = mixc(c, hx(P.belly), chest); }
    if (sp === 'urso') { c = mixc(c, hx(P.back), sstep(0.55, 0.85, v) * sstep(0.2, 0.9, d) * 0.4); }
    return c;
  }, sp === 'urso' ? 1.5 : 1.15));
}
function legTex(sp, P) {
  return texOnce('l' + sp + P.id, () => pixTex(64, 128, (u, v) => {
    let c = mixc(hx(P.side), hx(P.belly), sstep(0.2, 0.9, Math.sin(u * Math.PI * 2 + Math.PI)) * 0.3 * sstep(0.15, 0.5, v)); c = mixc(hx(P.back), c, sstep(0.0, 0.22, v));
    if (sp === 'raposa') c = mixc(c, hx(P.dark), sstep(0.62, 0.75, v));
    if (sp === 'lobo') c = mixc(c, hx(P.belly), sstep(0.6, 0.95, v) * 0.5);
    if (sp === 'tigre') { const s = Math.abs(Math.sin((v * 6.5 + Math.sin(u * 12) * 0.08) * Math.PI)); const out = Math.sin(u * Math.PI * 2 - Math.PI / 2); if (s > 0.9 && out > -0.2 && v < 0.8 && v > 0.08) c = mixc(c, hx(P.stripe), 0.9); }
    if (sp === 'urso') c = mixc(c, hx(P.dark), sstep(0.6, 0.95, v) * 0.35);
    return c;
  }, 1.1));
}
function headTex(sp, P) {
  return texOnce('h' + sp + P.id, () => pixTex(128, 128, (u, v) => {
    const d = Math.sin(u * Math.PI * 2); let c = furBase(P, u, v);
    c = mixc(c, hx(P.side), sstep(-0.4, 0.4, d) * (1 - sstep(0.3, 0.6, v)) * 0.6);
    if (sp === 'raposa') { const m = sstep(0.05, -0.35, d) * sstep(0.25, 0.45, v); c = mixc(c, hx(P.mask), m); c = mixc(c, hx(P.dark), sstep(0.93, 0.99, v)); }
    if (sp === 'lobo') { const m = sstep(0.15, -0.4, d) * sstep(0.3, 0.55, v); c = mixc(c, hx(P.mask), m * 0.9); const brow = sstep(0.6, 0.95, d) * sstep(0.35, 0.5, v) * (1 - sstep(0.7, 0.85, v)); c = mixc(c, hx(P.dark), brow * 0.5); }
    if (sp === 'tigre') {
      const m = sstep(0.1, -0.35, d) * sstep(0.35, 0.6, v); c = mixc(c, hx(P.mask), m);
      const s = Math.abs(Math.sin((u * 18 + (vnoise(u * 9, v * 9) - 0.5) * 0.6) * Math.PI)); if (s > 0.86 && d > 0.25 && v < 0.55 && v > 0.08) c = mixc(c, hx(P.stripe), 0.95);
      const cheek = Math.abs(Math.sin((v * 9 + u * 2) * Math.PI)); if (cheek > 0.92 && Math.abs(d) < 0.35 && v < 0.5) c = mixc(c, hx(P.stripe), 0.9);
    }
    if (sp === 'urso') { c = mixc(c, hx(P.mask), sstep(0.55, 0.8, v) * 0.85); }
    return c;
  }, 0.8));
}
function tailTex(sp, P) {
  return texOnce('t' + sp + P.id, () => pixTex(64, 128, (u, v) => {
    const d = Math.sin(u * Math.PI * 2); let c = mixc(hx(P.side), hx(P.back), sstep(0, 0.9, d) * 0.6);
    if (sp === 'raposa') c = mixc(c, hx(P.tip), sstep(0.8, 0.88, v));
    if (sp === 'lobo') c = mixc(c, hx(P.dark), sstep(0.8, 0.95, v) * 0.8);
    if (sp === 'tigre') { const s = Math.abs(Math.sin(v * 7.5 * Math.PI)); if (s > 0.82 && v > 0.35) c = mixc(c, hx(P.stripe), 1); if (v > 0.9) c = hx(P.stripe); }
    return c;
  }, 1.3));
}
// penas: corpo com escamas de penas; asa com penas recortadas (alpha)
function featherBodyTex(sp, P) {
  return texOnce('fb' + sp + P.id, () => pixTex(256, 128, (u, v) => {
    const d = Math.sin(u * Math.PI * 2);
    let c = mixc(hx(P.belly), hx(P.body), sstep(-0.5, 0.2, d));
    // escamas de pena
    const fu = u * 26, fv = v * 14 + (Math.floor(u * 26) % 2) * 0.5; const ex = fu - Math.floor(fu) - 0.5, ey = fv - Math.floor(fv);
    const edge = sstep(0.55, 0.95, Math.hypot(ex * 1.2, ey - 0.15));
    c = mixc(c, mixc(c, [0, 0, 0], 0.35), edge * 0.6);
    if (P.band && v > 0.78 && v < 0.9) c = mixc(c, hx(P.band), 0.9 * sstep(-0.9, -0.2, -Math.abs(d)));
    if (P.bar && (sp === 'coruja' || P.id === 'harpia')) { const b = Math.abs(Math.sin((v * 22 + Math.sin(u * 40) * 0.2) * Math.PI)); const spots = sp === 'coruja' && P.id === 'neves' ? (d > -0.3 ? 0.88 : 0.97) : 0.9; if (b > spots && hash(Math.floor(u * 30), Math.floor(v * 22)) > 0.35) c = mixc(c, hx(P.bar), sp === 'coruja' ? 0.7 : 0.35); }
    if (sp === 'aguia' && v < 0.16) c = mixc(c, hx(P.tail), sstep(0.16, 0.05, v));
    return c;
  }, 0.5));
}
function featherHeadTex(sp, P) {
  return texOnce('fh' + sp + P.id, () => pixTex(128, 128, (u, v) => {
    const d = Math.sin(u * Math.PI * 2);
    let c = hx(P.head);
    if (P.id === 'dourada') c = mixc(hx(P.body), hx(P.head), sstep(0.1, 0.7, d) * (1 - sstep(0.55, 0.85, v)));
    if (sp === 'coruja') {
      // disco facial na frente (v alto)
      const disc = sstep(0.62, 0.8, v) * sstep(-0.95, -0.2, -Math.abs(d - 0) * 0.0 - 0.3); c = mixc(c, hx(P.disc), sstep(0.6, 0.78, v));
      const rim = Math.abs(v - 0.62) < 0.03 ? 1 : 0; c = mixc(c, hx(P.bar), rim * 0.6 * (1 - disc * 0));
      const b = Math.abs(Math.sin((v * 18 + u * 3) * Math.PI)); if (b > 0.93 && v < 0.6 && hash(Math.floor(u * 30), Math.floor(v * 18)) > 0.3) c = mixc(c, hx(P.bar), 0.55);
    }
    if (P.id === 'harpia') c = mixc(c, hx(P.body), sstep(0.2, 0.0, v));
    return c;
  }, 0.35));
}
function featherWingTex(sp, P, outer) {
  return texOnce('fw' + sp + P.id + (outer ? 'o' : 'i'), () => {
    const W = 256, H = 128; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const wing = P.wing, tip = P.tipc, bar = P.bar;
    const owl = sp === 'coruja';
    // u = envergadura (0 raiz → 1 ponta), v = corda (0 bordo de ataque → 1 bordo de fuga)
    const nF = outer ? (owl ? 9 : 7) : 12;
    for (let i = 0; i < nF; i++) {
      const t = (i + 0.5) / nF;
      const x = t * W;
      let len = outer ? (owl ? 0.97 - t * t * 0.45 : 1.0 - Math.pow(Math.abs(t - 0.45), 1.6) * 0.7) : 0.9 + Math.sin(t * Math.PI) * 0.06 + (i % 2) * 0.03;
      const wF = outer ? (owl ? W / nF * 1.35 : W / nF * (t > 0.55 ? 0.8 : 1.3)) : W / nF * 1.3;
      const y0 = H * 0.25, y1 = H * Math.min(1, len);
      const grd = g.createLinearGradient(0, y0, 0, y1); grd.addColorStop(0, wing); grd.addColorStop(0.75, wing); grd.addColorStop(1, tip);
      g.fillStyle = grd; g.beginPath(); g.moveTo(x - wF * 0.5, y0); g.lineTo(x + wF * 0.5, y0); g.lineTo(x + wF * 0.48, y1 - wF * 0.5); g.quadraticCurveTo(x, y1 + wF * 0.15, x - wF * 0.48, y1 - wF * 0.5); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1 - 4); g.stroke();
      if (bar) { g.fillStyle = bar; g.globalAlpha = owl ? 0.55 : 0.4; for (let k = 0; k < 5; k++) { const yy = y0 + (y1 - y0) * (0.25 + k * 0.16); g.fillRect(x - wF * 0.42, yy, wF * 0.84, 3); } g.globalAlpha = 1; }
    }
    // coberteiras (bordo de ataque)
    g.fillStyle = P.body; g.beginPath(); g.moveTo(0, 0); if (outer) { g.lineTo(W * 0.7, H * 0.02); g.quadraticCurveTo(W * 0.98, H * 0.08, W, H * 0.3); } else g.lineTo(W, 0); g.lineTo(W, H * (outer ? 0.3 : 0.45)); g.lineTo(0, H * 0.5); g.closePath(); g.fill();
    for (let r = 0; r < 3; r++) for (let i = 0; i < 18; i++) { const x = (i + (r % 2) * 0.5) / 18 * W, y = H * (0.12 + r * 0.12); g.fillStyle = r === 2 ? wing : P.body; g.beginPath(); g.ellipse(x, y, W / 36 + 1, H * 0.09, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.18)'; g.stroke(); }
    if (owl && bar) { g.fillStyle = bar; g.globalAlpha = 0.5; for (let i = 0; i < 60; i++) { const x = hash(i, 3) * W, y = hash(i, 7) * H * 0.5; g.fillRect(x, y, 4, 2); } g.globalAlpha = 1; }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  });
}
function featherTailTex(sp, P) {
  return texOnce('ft' + sp + P.id, () => {
    const W = 128, H = 128; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const n = sp === 'coruja' ? 9 : 12;
    for (let i = 0; i < n; i++) {
      const a = (i / (n - 1) - 0.5) * 0.9; const cx = W / 2, len = H * 0.95;
      g.save(); g.translate(cx, 0); g.rotate(-a);
      const grd = g.createLinearGradient(0, 0, 0, len); grd.addColorStop(0, P.tail); grd.addColorStop(0.85, P.tail); grd.addColorStop(1, P.bar && P.id !== 'cabecabranca' ? P.bar : P.tail);
      g.fillStyle = grd; const w = W / n * 1.6; g.beginPath(); g.moveTo(-w * 0.35, 0); g.lineTo(w * 0.35, 0); g.lineTo(w * 0.5, len - w * 0.5); g.quadraticCurveTo(0, len + w * 0.2, -w * 0.5, len - w * 0.5); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, len - 6); g.stroke();
      if (P.bar && P.id !== 'cabecabranca') { g.fillStyle = P.bar; g.globalAlpha = 0.45; for (let k = 1; k < 5; k++) g.fillRect(-w * 0.45, len * k / 5.2, w * 0.9, 3); g.globalAlpha = 1; }
      g.restore();
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
}

// ---------------------------------------------------------------- materiais
function mat(opts, neon) {
  const m = new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.88, metalness: 0 }, opts));
  if (neon && !opts.emissive) { m.emissive = new THREE.Color(0x1ad8ff); m.emissiveIntensity = 0.07; }
  return m;
}

// ---------------------------------------------------------------- proporções dos quadrúpedes (metros)
// torso: [z, y, rx, ryT, ryB]; legs: comprimento superior/inferior e raios; head: chaves do crânio→focinho
const QUAD = {
  lobo: {
    torso: [[-0.6, 0.03, 0.03, 0.03, 0.03], [-0.55, 0.04, 0.12, 0.14, 0.13], [-0.42, 0.03, 0.15, 0.17, 0.16], [-0.18, 0.02, 0.135, 0.155, 0.12], [0.1, 0.03, 0.17, 0.195, 0.22], [0.33, 0.06, 0.175, 0.215, 0.24], [0.5, 0.09, 0.12, 0.17, 0.17], [0.58, 0.11, 0.04, 0.05, 0.05]],
    bodyY: 0.74, front: { z: 0.36, x: 0.1, y: -0.06 }, rear: { z: -0.4, x: 0.105, y: -0.02 },
    leg: { u: 0.34, l: 0.33, ru: 0.065, rl: 0.035, paw: 0.05 }, hleg: { u: 0.36, l: 0.36, ru: 0.085, rl: 0.034 },
    neck: { z: 0.42, y: 0.12, len: 0.32, tilt: 0.75, r0: 0.13, r1: 0.085 }, head: [[0, 0, 0.1, 0.11, 0.1], [0.08, 0.005, 0.115, 0.12, 0.105], [0.15, -0.01, 0.09, 0.085, 0.08], [0.24, -0.03, 0.052, 0.05, 0.05], [0.32, -0.035, 0.035, 0.035, 0.035], [0.345, -0.035, 0.012, 0.012, 0.012]],
    ear: { type: 'pt', h: 0.12, r: 0.05, x: 0.06, y: 0.1, z: 0.05, tilt: -0.15 }, eye: { x: 0.07, y: 0.035, z: 0.15, r: 0.016 }, nose: { z: 0.335, y: -0.03, r: 0.022 },
    tail: { len: 0.52, r: 0.065, droop: 0.95, bushy: 1.35 }, speed: { walk: 1.6, trot: 4.5, run: 12 }, scale: 1, headK: 1.18,
  },
  tigre: {
    torso: [[-0.86, 0.03, 0.04, 0.04, 0.04], [-0.8, 0.05, 0.17, 0.2, 0.18], [-0.6, 0.04, 0.21, 0.23, 0.22], [-0.25, 0.02, 0.2, 0.22, 0.2], [0.15, 0.03, 0.22, 0.24, 0.27], [0.5, 0.07, 0.22, 0.25, 0.28], [0.72, 0.1, 0.16, 0.2, 0.2], [0.82, 0.12, 0.05, 0.06, 0.06]],
    bodyY: 0.86, front: { z: 0.52, x: 0.14, y: -0.08 }, rear: { z: -0.6, x: 0.15, y: -0.03 },
    leg: { u: 0.4, l: 0.36, ru: 0.1, rl: 0.06, paw: 0.085 }, hleg: { u: 0.42, l: 0.4, ru: 0.13, rl: 0.055 },
    neck: { z: 0.62, y: 0.14, len: 0.26, tilt: 0.45, r0: 0.2, r1: 0.15 }, head: [[0, 0, 0.15, 0.15, 0.14], [0.1, 0.01, 0.17, 0.155, 0.15], [0.2, -0.01, 0.15, 0.12, 0.13], [0.28, -0.04, 0.1, 0.08, 0.09], [0.34, -0.05, 0.075, 0.06, 0.07], [0.37, -0.05, 0.02, 0.02, 0.02]],
    ear: { type: 'rd', h: 0.07, r: 0.055, x: 0.1, y: 0.12, z: 0.06, tilt: 0 }, eye: { x: 0.095, y: 0.045, z: 0.2, r: 0.02 }, nose: { z: 0.36, y: -0.035, r: 0.03 },
    tail: { len: 0.95, r: 0.045, droop: 1.15, bushy: 0.9, curl: 0.5 }, speed: { walk: 1.5, trot: 4.5, run: 13 }, scale: 1,
  },
  raposa: {
    torso: [[-0.32, 0.02, 0.02, 0.02, 0.02], [-0.29, 0.02, 0.075, 0.085, 0.08], [-0.2, 0.02, 0.09, 0.1, 0.095], [-0.05, 0.01, 0.08, 0.09, 0.075], [0.12, 0.02, 0.09, 0.105, 0.11], [0.25, 0.04, 0.085, 0.1, 0.11], [0.32, 0.055, 0.03, 0.035, 0.035]],
    bodyY: 0.4, front: { z: 0.2, x: 0.055, y: -0.03 }, rear: { z: -0.2, x: 0.06, y: -0.01 },
    leg: { u: 0.19, l: 0.18, ru: 0.035, rl: 0.018, paw: 0.026 }, hleg: { u: 0.2, l: 0.2, ru: 0.05, rl: 0.018 },
    neck: { z: 0.22, y: 0.06, len: 0.17, tilt: 0.85, r0: 0.075, r1: 0.05 }, head: [[0, 0, 0.065, 0.065, 0.06], [0.05, 0.003, 0.075, 0.07, 0.062], [0.1, -0.008, 0.052, 0.045, 0.045], [0.16, -0.02, 0.026, 0.025, 0.025], [0.205, -0.022, 0.014, 0.014, 0.014], [0.218, -0.022, 0.005, 0.005, 0.005]],
    ear: { type: 'pt', h: 0.1, r: 0.042, x: 0.042, y: 0.06, z: 0.035, tilt: -0.25 }, eye: { x: 0.045, y: 0.022, z: 0.09, r: 0.011 }, nose: { z: 0.212, y: -0.02, r: 0.012 },
    tail: { len: 0.42, r: 0.06, droop: 0.75, bushy: 1.7 }, speed: { walk: 1.2, trot: 3.6, run: 10 }, scale: 1.15, headK: 1.12,
  },
  urso: {
    torso: [[-0.74, 0.03, 0.05, 0.05, 0.05], [-0.68, 0.05, 0.22, 0.25, 0.24], [-0.48, 0.05, 0.3, 0.32, 0.32], [-0.15, 0.04, 0.3, 0.32, 0.32], [0.2, 0.1, 0.32, 0.38, 0.33], [0.45, 0.1, 0.29, 0.34, 0.32], [0.62, 0.06, 0.2, 0.23, 0.23], [0.72, 0.05, 0.06, 0.06, 0.06]],
    bodyY: 0.86, front: { z: 0.42, x: 0.19, y: -0.12 }, rear: { z: -0.5, x: 0.2, y: -0.08 },
    leg: { u: 0.36, l: 0.3, ru: 0.13, rl: 0.1, paw: 0.11 }, hleg: { u: 0.38, l: 0.32, ru: 0.15, rl: 0.095 },
    neck: { z: 0.55, y: 0.08, len: 0.28, tilt: 0.12, r0: 0.24, r1: 0.18 }, head: [[0, 0, 0.17, 0.17, 0.16], [0.1, 0.01, 0.18, 0.17, 0.16], [0.2, -0.01, 0.13, 0.11, 0.12], [0.3, -0.04, 0.085, 0.07, 0.075], [0.37, -0.045, 0.06, 0.05, 0.05], [0.39, -0.045, 0.02, 0.02, 0.02]],
    ear: { type: 'rd', h: 0.065, r: 0.055, x: 0.12, y: 0.14, z: 0.05, tilt: 0 }, eye: { x: 0.09, y: 0.045, z: 0.2, r: 0.016 }, nose: { z: 0.385, y: -0.03, r: 0.034 },
    tail: { len: 0.12, r: 0.06, droop: 0.9, bushy: 1.0 }, speed: { walk: 1.3, trot: 3.8, run: 10 }, scale: 1,
  },
};

function mesh(geo, m, parent, cast = true) { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = false; if (parent) parent.add(o); return o; }

// ---------------------------------------------------------------- quadrúpede
function buildQuad(sp, P, neon) {
  const Q = QUAD[sp];
  const mBody = mat({ map: bodyTex(sp, P) }, neon), mLeg = mat({ map: legTex(sp, P) }, neon), mHead = mat({ map: headTex(sp, P) }, neon), mTail = mat({ map: tailTex(sp, P) }, neon);
  const mDark = mat({ color: P.dark, roughness: 0.45 }, false), mNose = mat({ color: sp === 'urso' && P.id === 'polar' ? '#1a1816' : '#141110', roughness: 0.3 }, false);
  const mEar = mat({ color: P.ear }, neon), mEarIn = mat({ color: sp === 'urso' || sp === 'tigre' ? P.mask : '#e7d6c8' }, false);
  const mIris = mat({ color: P.eye, roughness: 0.15, emissive: neon ? new THREE.Color(0x29f0ff) : new THREE.Color(P.eye), emissiveIntensity: neon ? 0.6 : 0.12 }, false), mPupil = mat({ color: '#050505', roughness: 0.1 }, false);
  const root = new THREE.Group(); root.name = 'an97_' + sp;
  const body = new THREE.Group(); body.position.y = Q.bodyY; root.add(body);
  mesh(loft(Q.torso, 22, 16), mBody, body);
  // pescoço
  const N = Q.neck; const neck = new THREE.Group(); neck.position.set(0, N.y, N.z); neck.rotation.x = -N.tilt; body.add(neck);
  mesh(loft([[-0.06, 0, N.r0 * 0.9, N.r0, N.r0 * 1.05], [N.len * 0.4, 0, N.r0 * 0.85, N.r0 * 0.9, N.r0 * 0.95], [N.len, 0, N.r1, N.r1, N.r1 * 1.05], [N.len + 0.04, 0, N.r1 * 0.7, N.r1 * 0.7, N.r1 * 0.7]], 10, 12), mBody, neck);
  // cabeça
  const head = new THREE.Group(); head.position.set(0, 0, N.len * 0.92); neck.add(head);
  const headIn = new THREE.Group(); headIn.rotation.x = N.tilt - 0.12; headIn.scale.setScalar(Q.headK || 1); head.add(headIn);
  const skull = mesh(loft(Q.head, 16, 14), mHead, headIn); skull.position.z = -0.04;
  const E = Q.eye;
  for (const s of [-1, 1]) {
    const iris = mesh(new THREE.SphereGeometry(E.r, 12, 9), mIris, headIn, false); iris.position.set(s * E.x, E.y, E.z - 0.04); iris.scale.set(0.7, 1, 1);
    const pup = mesh(new THREE.SphereGeometry(E.r * 0.55, 8, 6), mPupil, iris, false); pup.position.set(s * E.r * 0.25, 0, E.r * 0.6); if (sp === 'raposa' || sp === 'tigre') pup.scale.set(0.45, 1.25, 0.6);
    const A = Q.ear; const ear = new THREE.Group(); ear.position.set(s * A.x, A.y, A.z - 0.04); ear.rotation.z = -s * (0.18 + A.tilt * -1); headIn.add(ear);
    if (A.type === 'pt') { const o = mesh(new THREE.ConeGeometry(A.r, A.h, 7), mEar, ear); o.position.y = A.h * 0.45; o.scale.z = 0.42; const i = mesh(new THREE.ConeGeometry(A.r * 0.68, A.h * 0.8, 6), mEarIn, ear, false); i.position.set(0, A.h * 0.4, A.r * 0.15); i.scale.z = 0.25; }
    else { const o = mesh(new THREE.SphereGeometry(A.r, 12, 8), mEar, ear); o.scale.set(1, 1, 0.38); o.position.y = A.h * 0.35; const i = mesh(new THREE.SphereGeometry(A.r * 0.6, 10, 6), mEarIn, ear, false); i.scale.set(1, 1, 0.3); i.position.set(0, A.h * 0.3, A.r * 0.14); }
    ear.userData.side = s;
  }
  const nose = mesh(new THREE.SphereGeometry(Q.nose.r, 10, 8), mNose, headIn, false); nose.position.set(0, Q.nose.y, Q.nose.z - 0.04); nose.scale.set(1.25, 0.8, 0.9);
  // mandíbula (abre ao uivar/rugir)
  const jaw = new THREE.Group(); const h0 = Q.head[2]; jaw.position.set(0, h0[1] - h0[4] * 0.55, h0[0] - 0.04); headIn.add(jaw);
  const jl = Q.head[4][0] - h0[0]; mesh(loft([[0, 0, h0[2] * 0.6, 0.02, h0[4] * 0.35], [jl * 0.6, -0.005, Q.head[3][2] * 0.75, 0.015, Q.head[3][4] * 0.4], [jl * 0.95, -0.01, Q.head[4][2] * 0.6, 0.01, 0.02], [jl, -0.01, 0.006, 0.006, 0.006]], 8, 10), mHead, jaw);
  const tongue = mesh(new THREE.SphereGeometry(1, 8, 6), mat({ color: '#c8576a', roughness: 0.5 }, false), jaw, false); tongue.scale.set(h0[2] * 0.35, 0.008, jl * 0.38); tongue.position.set(0, 0.012, jl * 0.45);
  // pernas
  const legs = [];
  const mkLeg = (L, sx, front) => {
    const g = new THREE.Group(); g.position.set(sx * L.x, L.y, L.z); body.add(g);
    const S = front ? Q.leg : Q.hleg; const reach = Q.bodyY + L.y; // do ombro ao chão
    const a1 = front ? -0.05 : -0.42, b1 = front ? 0.12 : 0.78; // ângulos base (traseira em zigue-zague)
    const k = reach / (S.u * Math.cos(a1) + S.l * Math.cos(a1 + b1) + Q.leg.paw * 0.6); const uL = S.u * k, lL = S.l * k;
    const up = new THREE.Group(); up.rotation.x = a1; g.add(up);
    mesh(legGeo([[-0.14 * Q.scale, 0, S.ru * 1.15, S.ru * 1.45, S.ru * 1.3], [-0.02, 0, S.ru * 1.05, S.ru * 1.25, S.ru * 1.15], [uL * 0.35, 0, S.ru * 0.85, S.ru * 0.95, S.ru * 0.9], [uL * 0.8, 0, S.rl * 1.15, S.rl * 1.2, S.rl * 1.15], [uL + 0.03, 0, S.rl * 1.02, S.rl * 1.05, S.rl * 1.02]], 10, 10, 0, 0.5), mLeg, up);
    const lo = new THREE.Group(); lo.position.y = -uL; lo.rotation.x = b1; up.add(lo);
    mesh(legGeo([[-0.03, 0, S.rl * 1.0, S.rl * 1.02, S.rl * 1.0], [lL * 0.5, 0, S.rl * 0.92, S.rl * 0.95, S.rl * 0.92], [lL, 0, S.rl * 0.9, S.rl, S.rl * 0.9], [lL + 0.02, 0, S.rl * 0.55, S.rl * 0.55, S.rl * 0.55]], 8, 9, 0.5, 1), mLeg, lo);
    const paw = new THREE.Group(); paw.position.y = -lL; paw.rotation.x = -(a1 + b1); lo.add(paw);
    const pr = Q.leg.paw * 0.78; const pm = mesh(new THREE.SphereGeometry(pr, 12, 8), mLeg, paw); pm.scale.set(0.85, 0.62, 1.2); pm.position.set(0, -pr * 0.2, pr * 0.3);
    for (let c = -1; c <= 1; c += 2) { const cl = mesh(new THREE.ConeGeometry(pr * 0.12, pr * 0.35, 5), mDark, paw, false); cl.rotation.x = Math.PI / 2 + 0.6; cl.position.set(c * pr * 0.3, -pr * 0.45, pr * 1.3); }
    legs.push({ g, up, lo, paw, a1, b1, front, side: sx, uL, lL });
  };
  mkLeg(Q.front, -1, true); mkLeg(Q.front, 1, true); mkLeg(Q.rear, -1, false); mkLeg(Q.rear, 1, false);
  // cauda (3 segmentos)
  const T = Q.tail; const tailRoot = new THREE.Group(); const t0 = Q.torso[1]; tailRoot.position.set(0, t0[1] + t0[3] * 0.55, t0[0] + 0.03); tailRoot.rotation.set(0, Math.PI, 0); body.add(tailRoot);
  const tailPitch = new THREE.Group(); tailPitch.rotation.x = T.droop; tailRoot.add(tailPitch);
  const tail = []; let par = tailPitch; const sl = T.len / 3;
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group(); if (i > 0) g.position.z = sl * 0.96; par.add(g);
    const r0 = T.r * (i === 0 ? 0.8 : i === 1 ? T.bushy : T.bushy * 0.95), r1 = T.r * (i === 0 ? T.bushy : i === 1 ? T.bushy * 0.95 : 0.25);
    mesh(loft([[-0.02, 0, r0, r0, r0], [sl * 0.5, 0, (r0 + r1) * 0.55, (r0 + r1) * 0.55, (r0 + r1) * 0.55], [sl, 0, r1, r1, r1], [sl + 0.02, 0, r1 * 0.5, r1 * 0.5, r1 * 0.5]], 6, 10, i / 3, (i + 1) / 3), mTail, g);
    g.rotation.x = i === 0 ? 0 : -(T.curl || 0.15) * (i === 2 ? 1.2 : 0.6); tail.push(g); par = g;
  }
  root.scale.setScalar(Q.scale);
  const mats = [mBody, mLeg, mHead, mTail, mDark, mNose, mEar, mEarIn, mIris, mPupil];
  return { sp, kind: 'quad', root, body, neck, head, headIn, jaw, legs, tail, tailPitch, Q, mats, P, baseBodyY: Q.bodyY, ears: headIn.children.filter(o => o.userData.side) };
}

// ---------------------------------------------------------------- aves
const BIRD = {
  aguia: { len: 0.62, rx: 0.12, ry: 0.14, head: 0.088, beak: 0.1, inner: [0.46, 0.34], outer: [0.62, 0.3], tail: [0.3, 0.26], leg: 0.15, scale: 1.25, perchPitch: -0.75 },
  coruja: { len: 0.44, rx: 0.14, ry: 0.15, head: 0.118, beak: 0.04, inner: [0.32, 0.3], outer: [0.4, 0.27], tail: [0.17, 0.2], leg: 0.08, scale: 1.3, perchPitch: -1.2 },
};
function wingGeo(span, chord, sweep, outer) {
  const nx = 6, nz = 3, pos = [], uv = [], idx = [];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    const u = i / nx, v = j / nz; const lead = chord * 0.32 - sweep * u - (outer ? u * u * chord * 0.15 : 0);
    const cu = outer ? chord * (1 - u * 0.25) : chord;
    pos.push(u * span, -Math.sin(v * Math.PI) * 0.03 * chord / 0.3 - u * 0.01, lead - v * cu); uv.push(u, 1 - v);
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = i * (nz + 1) + j, b = a + nz + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function buildBird(sp, P, neon) {
  const B = BIRD[sp]; const owl = sp === 'coruja';
  const mBody = mat({ map: featherBodyTex(sp, P), roughness: 0.92 }, neon), mHead = mat({ map: featherHeadTex(sp, P), roughness: 0.92 }, neon);
  const mWi = mat({ map: featherWingTex(sp, P, false), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }, neon), mWo = mat({ map: featherWingTex(sp, P, true), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }, neon);
  const mTail = mat({ map: featherTailTex(sp, P), alphaTest: 0.5, side: THREE.DoubleSide }, neon);
  const mBeak = mat({ color: P.beak, roughness: 0.4 }, false), mFeet = mat({ color: P.feet, roughness: 0.6 }, false), mClaw = mat({ color: '#1a1714', roughness: 0.35 }, false);
  const mIris = mat({ color: P.eye, roughness: 0.1, emissive: neon ? new THREE.Color(0x29f0ff) : new THREE.Color(P.eye), emissiveIntensity: neon ? 0.6 : 0.15 }, false), mPupil = mat({ color: '#050505', roughness: 0.05 }, false);
  const root = new THREE.Group(); root.name = 'an97_' + sp;
  const body = new THREE.Group(); root.add(body);
  const L = B.len, rx = B.rx, ry = B.ry;
  // corpo: z de trás (cauda) para frente (peito)
  mesh(loft([[-L * 0.5, 0.02, 0.02, 0.02, 0.02], [-L * 0.42, 0.015, rx * 0.45, ry * 0.35, ry * 0.4], [-L * 0.2, 0, rx * 0.85, ry * 0.8, ry * 0.9], [L * 0.05, 0, rx, ry * 0.95, ry * 1.05], [L * 0.28, 0.01, rx * 0.95, ry * 0.9, ry], [L * 0.42, 0.03, rx * 0.62, ry * 0.65, ry * 0.7], [L * 0.5, 0.05, rx * 0.4, ry * 0.4, ry * 0.4]], 18, 14), mBody, body);
  // cabeça
  const head = new THREE.Group(); head.position.set(0, 0.06 + (owl ? 0.02 : 0), L * 0.48); body.add(head);
  const headIn = new THREE.Group(); head.add(headIn);
  const hr = B.head;
  mesh(loft(owl ? [[-hr * 0.95, 0, hr * 0.2, hr * 0.2, hr * 0.2], [-hr * 0.7, 0, hr * 0.85, hr * 0.8, hr * 0.8], [-hr * 0.1, 0, hr * 1.12, hr, hr * 1.0], [hr * 0.45, 0, hr * 1.1, hr * 0.92, hr * 0.95], [hr * 0.62, 0, hr * 0.9, hr * 0.75, hr * 0.8], [hr * 0.7, 0, hr * 0.2, hr * 0.2, hr * 0.2]]
    : [[-hr * 1.0, -0.01, hr * 0.4, hr * 0.45, hr * 0.5], [-hr * 0.5, 0, hr * 0.85, hr * 0.85, hr * 0.85], [hr * 0.25, 0.005, hr * 0.9, hr * 0.88, hr * 0.8], [hr * 0.8, -0.005, hr * 0.6, hr * 0.55, hr * 0.55], [hr * 1.05, -0.01, hr * 0.25, hr * 0.25, hr * 0.25]], 14, 14), mHead, headIn);
  // bico em gancho
  const bk = B.beak; const beakG = loft([[0, 0, bk * 0.32, bk * 0.32, bk * 0.3], [bk * 0.45, -0.002, bk * 0.25, bk * 0.27, bk * 0.2], [bk * 0.8, -0.01, bk * 0.14, bk * 0.16, bk * 0.1], [bk, -0.03, bk * 0.05, bk * 0.06, bk * 0.04], [bk * 1.05, -0.05, bk * 0.02, bk * 0.02, bk * 0.02]], 8, 10);
  const pa = beakG.attributes.position; for (let i = 0; i < pa.count; i++) { const z = pa.getZ(i); pa.setY(i, pa.getY(i) - Math.pow(Math.max(0, z / bk), 2.4) * bk * 0.35); } beakG.computeVertexNormals();
  const beak = mesh(beakG, mBeak, headIn, false); beak.position.set(0, owl ? -hr * 0.18 : -hr * 0.12, owl ? hr * 0.55 : hr * 0.75);
  for (const s of [-1, 1]) {
    const er = owl ? hr * 0.26 : hr * 0.17; const iris = mesh(new THREE.SphereGeometry(er, 12, 9), mIris, headIn, false);
    if (owl) { iris.position.set(s * hr * 0.42, hr * 0.12, hr * 0.5); iris.scale.set(1, 1, 0.55); } else { iris.position.set(s * hr * 0.6, hr * 0.18, hr * 0.38); iris.rotation.y = s * 0.9; iris.scale.set(1, 1, 0.6); }
    const pup = mesh(new THREE.SphereGeometry(er * 0.55, 8, 6), mPupil, iris, false); pup.position.z = er * 0.62;
    if (owl) { const disc = mesh(new THREE.CircleGeometry(hr * 0.5, 20), mat({ color: P.disc, roughness: 0.95 }, neon), headIn, false); disc.position.set(s * hr * 0.4, hr * 0.06, hr * 0.47); disc.rotation.y = s * 0.28; }
    else { const brow = mesh(new THREE.SphereGeometry(hr * 0.3, 8, 6), mHead, headIn, false); brow.scale.set(1, 0.35, 1.1); brow.position.set(s * hr * 0.55, hr * 0.38, hr * 0.38); }
    if (P.tufts) { const tf = mesh(new THREE.ConeGeometry(hr * 0.18, hr * 0.55, 5), mat({ color: P.body }, neon), headIn); tf.position.set(s * hr * 0.55, hr * 0.92, hr * 0.15); tf.rotation.z = -s * 0.35; tf.scale.z = 0.5; }
  }
  // asas (painel interno + externo com primárias); grupo lateral espelhado
  const wings = [];
  for (const s of [-1, 1]) {
    const sideG = new THREE.Group(); sideG.position.set(s * rx * 0.75, ry * 0.45, L * 0.17); sideG.scale.x = s; body.add(sideG);
    const inner = new THREE.Group(); sideG.add(inner);
    mesh(wingGeo(B.inner[0], B.inner[1], 0.02, false), mWi, inner);
    const outer = new THREE.Group(); outer.position.set(B.inner[0] * 0.98, -0.005, -0.03); inner.add(outer);
    mesh(wingGeo(B.outer[0], B.outer[1], owl ? 0.06 : 0.1, true), mWo, outer);
    wings.push({ sideG, inner, outer, s });
  }
  // cauda em leque
  const tailG = new THREE.Group(); tailG.position.set(0, 0.02, -L * 0.42); body.add(tailG);
  const tg = new THREE.PlaneGeometry(B.tail[1], B.tail[0]); tg.rotateX(-Math.PI / 2); tg.translate(0, 0, -B.tail[0] / 2); const tuv = tg.attributes.uv; for (let i = 0; i < tuv.count; i++) tuv.setY(i, 1 - tuv.getY(i));
  mesh(tg, mTail, tailG);
  // pernas com garras
  const legs = [];
  for (const s of [-1, 1]) {
    const lg = new THREE.Group(); lg.position.set(s * rx * 0.45, -ry * 0.75, L * 0.04); body.add(lg);
    const thigh = mesh(new THREE.SphereGeometry(rx * 0.42, 10, 8), mBody, lg); thigh.scale.set(1, 1.3, 1);
    const shin = new THREE.Group(); shin.position.y = -rx * 0.2; lg.add(shin);
    const sm = mesh(new THREE.CylinderGeometry(0.014 * (owl ? 1.6 : 1.2), 0.012 * (owl ? 1.6 : 1.1), B.leg, 7), owl ? mBody : mFeet, shin); sm.position.y = -B.leg / 2;
    const foot = new THREE.Group(); foot.position.y = -B.leg; shin.add(foot);
    for (let k = 0; k < 4; k++) {
      const a = k === 3 ? Math.PI : (k - 1) * 0.42; const toe = new THREE.Group(); toe.rotation.y = a; foot.add(toe);
      const tl = owl ? 0.045 : 0.055; const tm = mesh(new THREE.CylinderGeometry(0.009, 0.011, tl, 6), mFeet, toe, false); tm.rotation.x = Math.PI / 2; tm.position.z = tl / 2;
      const cl = mesh(new THREE.ConeGeometry(0.007, 0.028, 5), mClaw, toe, false); cl.rotation.x = Math.PI / 2 + 0.9; cl.position.set(0, -0.01, tl + 0.006);
    }
    legs.push({ lg, shin, foot, s });
  }
  root.scale.setScalar(B.scale);
  const mats = [mBody, mHead, mWi, mWo, mTail, mBeak, mFeet, mClaw, mIris, mPupil];
  const perchY = (ry * 0.75 + B.leg + rx * 0.2) * 0.98;
  return { sp, kind: 'bird', root, body, head, headIn, wings, tailG, legs, B, mats, P, perchY };
}

export function buildAnimal(sp, skinIdx, neon) {
  if (!ESPECIES.includes(sp)) sp = 'lobo';
  const list = PELAGENS[sp]; const P = list[Math.max(0, Math.min(list.length - 1, skinIdx | 0))];
  const a = AVES[sp] ? buildBird(sp, P, !!neon) : buildQuad(sp, P, !!neon);
  a.root.traverse(o => { if (o.isMesh) o.frustumCulled = true; });
  return a;
}
export function disposeAnimal(a) {
  if (!a) return;
  // libera depois de alguns segundos: o renderer.compileAsync (motor92) ainda pode estar consultando os programas
  // destes materiais; liberar na hora gerava "reading 'isReady'" dentro do three.js
  const geos = []; a.root.traverse(o => { if (o.isMesh) geos.push(o.geometry); });
  const mats = a.mats.slice();
  setTimeout(() => { for (const g of geos) g.dispose(); for (const m of mats) m.dispose(); }, 12000); // texturas ficam no cache (reuso ao chamar de novo)
}

// ---------------------------------------------------------------- animação (procedural)
// st: { speed, phase, air, perched, vy, bank, look, jaw, sit, t, flap, climb }
export function animate(a, st, dt) {
  const t = st.t;
  if (a.kind === 'quad') {
    const Q = a.Q; const sp = st.speed; const run = sp > Q.speed.trot * 1.15;
    const stride = run ? 1.9 : 1.1; const freq = sp < 0.05 ? 0 : (sp / (stride * Q.scale)) * Math.PI * 2 * (run ? 0.55 : 0.75);
    st.phase = (st.phase + dt * freq) % (Math.PI * 2);
    const ph = st.phase; const amp = Math.min(1, sp / (Q.speed.walk * 1.2)) * (run ? 0.75 : 0.5);
    const sit = st.sit || 0, air = st.air ? 1 : 0;
    for (let i = 0; i < 4; i++) {
      const L = a.legs[i];
      let off = run ? (L.front ? (L.side < 0 ? 0 : 0.45) : (L.side < 0 ? Math.PI : Math.PI + 0.45)) : ((L.front === (L.side < 0)) ? 0 : Math.PI);
      const p = ph + off; const sw = -Math.sin(p) * amp; const lift = Math.max(0, Math.cos(p)) * amp * (run ? 1.5 : 1.25);
      let ua = L.a1 + sw, la = L.b1 + (L.front ? lift : -lift * 0.6 + lift * 0.0);
      if (!L.front) la = L.b1 + lift * 0.9; // jarrete dobra para cima ao levantar
      if (air) { ua = L.a1 + (L.front ? -0.7 : 0.55); la = L.b1 + (L.front ? 1.1 : 0.4); }
      if (sit > 0 && !L.front) { ua = ua + (-1.35 - ua) * sit; la = la + (2.3 - la) * sit; }
      if (sit > 0 && L.front) { ua = ua + (0.35 - ua) * sit; }
      L.up.rotation.x += (ua - L.up.rotation.x) * Math.min(1, dt * 18); L.lo.rotation.x += (la - L.lo.rotation.x) * Math.min(1, dt * 18);
      L.paw.rotation.x = -(L.up.rotation.x + L.lo.rotation.x) * 0.85;
    }
    const bob = sp > 0.1 ? Math.abs(Math.sin(ph)) * (run ? 0.05 : 0.02) * Q.scale : Math.sin(t * 2.2) * 0.004;
    a.body.position.y = Q.bodyY - (run ? 0.03 : 0) + bob - sit * Q.bodyY * 0.28;
    a.body.rotation.x = (run ? Math.sin(ph) * 0.07 : 0) - sit * 0.55 + (st.slope || 0);
    a.body.rotation.z = (st.bank || 0) * 0.5;
    // cabeça olha (st.look = yaw local) e acompanha a passada; uivo levanta a cabeça
    const how = st.howl || 0;
    a.head.rotation.y += ((st.look || 0) - a.head.rotation.y) * Math.min(1, dt * 4);
    a.head.rotation.x += ((run ? 0.15 : 0) + Math.sin(ph * 2) * 0.03 * amp - how * 0.9 + sit * 0.45 - (st.headUp || 0) - a.head.rotation.x) * Math.min(1, dt * 6);
    a.neck.rotation.x = -Q.neck.tilt - how * 0.35;
    a.jaw.rotation.x += ((st.jaw || 0) * 0.5 - a.jaw.rotation.x) * Math.min(1, dt * 12);
    // cauda balança (mais solta correndo)
    const wag = st.happy ? 0.5 : 0.18;
    for (let i = 0; i < a.tail.length; i++) a.tail[i].rotation.y = Math.sin(t * (st.happy ? 9 : 2.2) - i * 0.8) * wag * (i + 1) * 0.45 + (run ? 0 : 0);
    a.tailPitch.rotation.x = Q.tail.droop - (run ? 0.55 : 0) + sit * 0.4;
    // orelhas: tremidinha ocasional
    for (const e of a.ears) e.rotation.x = Math.max(0, Math.sin(t * 0.7 + e.userData.side * 2) - 0.96) * 6;
  } else {
    const B = a.B; const perched = !!st.perched;
    const pk = st.perchK = (st.perchK == null ? (perched ? 1 : 0) : st.perchK) + ((perched ? 1 : 0) - (st.perchK || 0)) * Math.min(1, dt * 5);
    // batida de asas: forte subindo/devagar, planando quase parada
    const flapAmt = perched ? 0 : Math.max(0.08, Math.min(1, st.flap == null ? 0.5 : st.flap));
    st.phase = (st.phase + dt * (a.sp === 'coruja' ? 7.5 : 6) * (0.5 + flapAmt)) % (Math.PI * 2);
    const f = Math.sin(st.phase) * flapAmt;
    for (const w of a.wings) {
      const openZ = 0.08 + f * 0.95, openO = Math.sin(st.phase - 0.7) * flapAmt * 0.55 + 0.04;
      const fzI = -0.95, fyI = 1.42, fyO = -0.15, fzO = 0.2; // asa recolhida ao lado do corpo
      w.inner.rotation.z = openZ * (1 - pk) + fzI * pk; w.inner.rotation.y = 0.06 * (1 - pk) + fyI * pk; w.inner.rotation.x = 0;
      w.outer.rotation.z = openO * (1 - pk) + fzO * pk; w.outer.rotation.y = (st.flap > 0.6 ? -0.15 : 0.05) * (1 - pk) + fyO * pk;
      w.outer.scale.setScalar(1 - pk * 0.35);
    }
    const pp = B.perchPitch * pk + (perched ? 0 : (st.pitch || 0));
    a.body.rotation.x = pp; a.body.rotation.z = (st.bank || 0) * (1 - pk);
    a.headIn.rotation.x = -pp * 0.95;
    a.head.rotation.y += ((st.look || 0) - a.head.rotation.y) * Math.min(1, dt * 5);
    a.body.position.y = a.perchY * pk + Math.sin(st.phase) * flapAmt * 0.03 * (1 - pk);
    a.tailG.rotation.x = -pp * 0.6 * pk + (perched ? 0.2 : -0.05 + (st.pitch || 0) * 0.4);
    a.tailG.scale.x = 1 + (1 - pk) * 0.35;
    for (const L of a.legs) { L.lg.rotation.x = -pp * pk + (1 - pk) * 1.55; L.lg.scale.setScalar(0.55 + 0.45 * pk); const hop = perched && st.speed > 0.2 ? Math.max(0, Math.sin(t * 12 + (L.s > 0 ? Math.PI : 0))) * 0.25 : 0; L.shin.rotation.x = -hop; L.foot.rotation.x = (1 - pk) * 0.6; }
  }
}
