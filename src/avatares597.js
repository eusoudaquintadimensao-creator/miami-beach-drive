// t597 (ACDM-89): 2 novos avatares 3D totalmente customizáveis — Personalizada ♀ (custom_f) e Personalizado ♂ (custom_m).
// Estúdio de Avatares: modelo, rosto & pele, cabelo, roupas (cima/baixo/calçado), objetos & acessórios e poderes reais de G.powers.
// Os avatares já prontos (Ela, Ele, Marisol e os heróis) NÃO são alterados: o avatar customizado é uma malha 3D própria,
// presa ao mesmo grupo G.hero.g (anda, corre, faz Dash/Esquiva, entra e senta nos carros); a malha original só fica oculta
// enquanto um avatar customizado está em uso e volta a aparecer intacta ao escolher um avatar pronto.
// Carregado SOMENTE depois de Jogar via src/t483.js (0 KB inicial). 100% DOM API (createElement/textContent). Nomes 100% originais.
import * as THREE from 'three';
import { AVATARS } from './avatar.js';

// ------------------------------------------------------------------ catálogos (listas brancas)
export const CUSTOM_IDS = ['custom_f', 'custom_m'];
export const SKINS = [
  ['porcelana', 'Porcelana', '#f6dcc8'], ['clara', 'Clara', '#f1c9a5'], ['bege', 'Bege', '#e0ac7e'], ['dourada', 'Dourada', '#c68a55'],
  ['morena', 'Morena', '#a86b3f'], ['bronze', 'Bronze', '#8a5232'], ['castanha', 'Castanha', '#6b3f26'], ['negra', 'Negra', '#4a2c1c'],
];
export const EYES = [
  ['castanho', 'Castanho', '#4a2c17'], ['mel', 'Mel', '#a8742a'], ['verde', 'Verde', '#3d8b4f'], ['azul', 'Azul', '#2f6fd6'],
  ['cinza', 'Cinza', '#8a949e'], ['preto', 'Preto', '#15110e'], ['violeta', 'Violeta', '#7b52d9'],
];
export const FACES = [['confiante', 'Confiante'], ['sereno', 'Sereno'], ['sorridente', 'Sorridente'], ['futurista', 'Futurista']];
export const DETAILS = [['nenhum', 'Nenhum'], ['barba', 'Barba curta'], ['cavanhaque', 'Cavanhaque'], ['bigode', 'Bigode'], ['sardas', 'Sardas'], ['delineado', 'Delineado e blush']];
export const HAIRS = [['curto', 'Curto moderno'], ['longo', 'Longo liso'], ['rabo', 'Rabo de cavalo'], ['coque', 'Coque trançado'], ['afro', 'Crespo volumoso'], ['moicano', 'Undercut moicano'], ['bob', 'Bob com franja']];
export const HAIR_COLORS = [
  ['preto', 'Preto', '#17120f'], ['castanho', 'Castanho', '#4a2e1c'], ['loiro', 'Loiro', '#d9b46a'], ['ruivo', 'Ruivo', '#a8431f'], ['platinado', 'Platinado', '#e8e2d4'],
  ['azul', 'Azul', '#2b5fd9'], ['rosa', 'Rosa', '#f06ab0'], ['roxo', 'Roxo', '#7b4fd6'], ['verdeagua', 'Verde-água', '#2fc4b2'], ['dourado', 'Dourado', '#e0b23a'],
];
export const TOPS = [['camiseta', 'Camiseta'], ['jaqueta', 'Jaqueta urbana'], ['moletom', 'Moletom com capuz'], ['colete', 'Colete esportivo'], ['blazer', 'Blazer futurista']];
export const BOTTOMS = [['jeans', 'Calça jeans reta'], ['shorts', 'Shorts'], ['cargo', 'Calça cargo'], ['esportiva', 'Calça esportiva']];
export const SHOES = [['tenis', 'Tênis urbano'], ['bota', 'Bota'], ['neon', 'Tênis esportivo neon'], ['sandalia', 'Sandália de praia']];
export const CLOTH_COLORS = [
  ['branco', 'Branco', '#f2f0ea'], ['preto', 'Preto', '#1c1e24'], ['cinza', 'Cinza', '#8d97a3'], ['vermelho', 'Vermelho', '#d23b4a'], ['laranja', 'Laranja', '#f08a34'],
  ['amarelo', 'Amarelo', '#f2c744'], ['verde', 'Verde', '#2fa36b'], ['azul', 'Azul', '#2d62d6'], ['rosa', 'Rosa', '#e0569f'], ['roxo', 'Roxo', '#7b52d9'],
];
export const GLASSES = [['nenhum', 'Nenhum'], ['sol', 'Óculos de sol'], ['visor', 'Visor futurista'], ['classico', 'Armação clássica']];
export const HEADS = [['nenhum', 'Nenhum'], ['bone', 'Boné'], ['gorro', 'Gorro'], ['panama', 'Chapéu panamá'], ['tiara', 'Tiara / faixa']];
export const BACKS = [['nenhum', 'Nenhum'], ['mochila', 'Mochila urbana'], ['solar', 'Mochila solar'], ['bolsa', 'Bolsa transversal']];
export const EXTRAS = [['nenhum', 'Nenhum'], ['fones', 'Fones de ouvido'], ['relogio', 'Relógio esportivo'], ['bracelete', 'Bracelete solar']];
export const ACC_COLORS = [
  ['preto', 'Preto', '#1c1e24'], ['branco', 'Branco', '#f2f0ea'], ['dourado', 'Dourado', '#d4a63a'], ['prata', 'Prata', '#c5ccd4'], ['vermelho', 'Vermelho', '#d23b4a'],
  ['azul', 'Azul', '#2d62d6'], ['ciano', 'Ciano', '#29c8d6'], ['rosa', 'Rosa', '#e0569f'], ['verde', 'Verde', '#2fa36b'],
];
// poderes reais do jogo (G.powers): cada um aciona um poder já jogável, não violento
export const POWERS = [
  { id: 'nenhum', kind: null, nome: 'Sem poder', icon: '🙂', desc: 'Só caminhar, correr e dar Dash' },
  { id: 'velocidade', kind: 'turbo', nome: 'Super Velocidade', icon: '⚡', desc: 'Arrancada de luz para frente' },
  { id: 'pulo', kind: 'forca', nome: 'Super Pulo', icon: '💪', desc: 'Pulo bem alto ao saltar' },
  { id: 'escudo', kind: 'escudo', nome: 'Escudo / Aura Solar', icon: '🛡️', desc: 'Arrancada protegida que quica nas paredes' },
  { id: 'impulso', kind: 'teia', nome: 'Impulso Aéreo', icon: '🪝', desc: 'Impulso para cima e para frente, escala paredes' },
  { id: 'voo', kind: 'voo', nome: 'Voo Solar', icon: '🕊️', desc: 'Voa e paira pelo céu' },
  { id: 'levitar', kind: 'levitar', nome: 'Levitar', icon: '🌀', desc: 'Flutua devagar acima do chão' },
  { id: 'onda', kind: 'onda', nome: 'Onda de Luz', icon: '🌅', desc: 'Pisão que solta uma onda de luz' },
];
const LIST = {
  skin: SKINS.map(x => x[0]), eyes: EYES.map(x => x[0]), face: FACES.map(x => x[0]), detail: DETAILS.map(x => x[0]),
  hair: HAIRS.map(x => x[0]), hairColor: HAIR_COLORS.map(x => x[0]),
  top: TOPS.map(x => x[0]), topColor: CLOTH_COLORS.map(x => x[0]), bottom: BOTTOMS.map(x => x[0]), bottomColor: CLOTH_COLORS.map(x => x[0]),
  shoes: SHOES.map(x => x[0]), shoesColor: CLOTH_COLORS.map(x => x[0]),
  glasses: GLASSES.map(x => x[0]), glassesColor: ACC_COLORS.map(x => x[0]), head: HEADS.map(x => x[0]), headColor: ACC_COLORS.map(x => x[0]),
  back: BACKS.map(x => x[0]), backColor: ACC_COLORS.map(x => x[0]), extra: EXTRAS.map(x => x[0]), extraColor: ACC_COLORS.map(x => x[0]),
  power: POWERS.map(x => x.id),
};
const FIELDS = Object.keys(LIST);
const COLOR_OF = {};
for (const arr of [SKINS, EYES, HAIR_COLORS, CLOTH_COLORS, ACC_COLORS]) for (const [id, , hex] of arr) COLOR_OF[id] = hex;
const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const hexOf = (list, id) => { const f = list.find(x => x[0] === id); return f ? f[2] : '#888888'; };

export function defaultProfile(which) {
  if (which === 'custom_m') return { skin: 'dourada', eyes: 'castanho', face: 'confiante', detail: 'nenhum', hair: 'curto', hairColor: 'castanho', top: 'jaqueta', topColor: 'azul', bottom: 'jeans', bottomColor: 'cinza', shoes: 'tenis', shoesColor: 'branco', glasses: 'nenhum', glassesColor: 'preto', head: 'nenhum', headColor: 'preto', back: 'nenhum', backColor: 'preto', extra: 'nenhum', extraColor: 'dourado', power: 'velocidade' };
  return { skin: 'bege', eyes: 'verde', face: 'sorridente', detail: 'nenhum', hair: 'longo', hairColor: 'castanho', top: 'camiseta', topColor: 'rosa', bottom: 'jeans', bottomColor: 'azul', shoes: 'tenis', shoesColor: 'branco', glasses: 'nenhum', glassesColor: 'preto', head: 'nenhum', headColor: 'preto', back: 'nenhum', backColor: 'preto', extra: 'nenhum', extraColor: 'dourado', power: 'pulo' };
}
function validProfile(raw, which) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const d = defaultProfile(which);
  for (const k of Object.keys(raw)) {
    if (BAD_KEYS.has(k) || !FIELDS.includes(k) || !Object.prototype.hasOwnProperty.call(raw, k)) return null;
    if (typeof raw[k] !== 'string' || !LIST[k].includes(raw[k])) return null;
    d[k] = raw[k];
  }
  return d;
}
function canon(d) {
  return JSON.stringify({ active: d.active, lastReady: d.lastReady, f: FIELDS.map(f => d.f[f]), m: FIELDS.map(f => d.m[f]) });
}
function fnv(str, seed) { let h = seed >>> 0; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, '0'); }
function sigOf(d) { const s = 'av597|' + canon(d); return fnv(s, 2166136261) + fnv(s, 0x9747b28c); }
const el = (tag, cls, txt, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (parent) parent.appendChild(e); return e; };

// ------------------------------------------------------------------ geometrias leves reaproveitadas
const GEO = {};
function geo(key, make) { if (!GEO[key]) GEO[key] = make(); return GEO[key]; }
const sph = () => geo('sph', () => new THREE.SphereGeometry(1, 18, 14));
const sphLo = () => geo('sphLo', () => new THREE.SphereGeometry(1, 10, 8));
const cap = (r, l) => geo('cap' + r + '_' + l, () => new THREE.CapsuleGeometry(r, l, 4, 12));
const cyl = (rt, rb, h) => geo('cyl' + rt + '_' + rb + '_' + h, () => new THREE.CylinderGeometry(rt, rb, h, 16));
const box = () => geo('box', () => new THREE.BoxGeometry(1, 1, 1));
const tor = (r, t, arc) => geo('tor' + r + '_' + t + '_' + arc, () => new THREE.TorusGeometry(r, t, 8, 24, arc == null ? Math.PI * 2 : arc));
function mesh(g, m, parent, px, py, pz, sx, sy, sz) {
  const o = new THREE.Mesh(g, m); o.position.set(px || 0, py || 0, pz || 0);
  if (sx != null) o.scale.set(sx, sy == null ? sx : sy, sz == null ? sx : sz);
  o.castShadow = true; o.frustumCulled = false; if (parent) parent.add(o); return o;
}
const mat = (hex, rough, metal, extra) => new THREE.MeshStandardMaterial(Object.assign({ color: new THREE.Color(hex), roughness: rough == null ? 0.75 : rough, metalness: metal || 0 }, extra || {}));

// ------------------------------------------------------------------ construção do avatar 3D
function buildAvatar(which) {
  const fem = which === 'custom_f';
  const A = { which, fem, mats: {}, parts: {} };
  const root = new THREE.Group(); root.name = 'av597_' + which; A.root = root;
  const M = A.mats;
  M.skin = mat('#e0ac7e', 0.62); M.hair = mat('#4a2e1c', 0.55); M.top = mat('#e0569f', 0.85); M.bottom = mat('#2d62d6', 0.85);
  M.shoes = mat('#f2f0ea', 0.6); M.sole = mat('#f4f4f4', 0.5); M.glasses = mat('#1c1e24', 0.3, 0.2); M.lens = mat('#1c1e24', 0.12, 0.4, { transparent: true, opacity: 0.82 });
  M.head = mat('#1c1e24', 0.8); M.back = mat('#1c1e24', 0.8); M.extra = mat('#d4a63a', 0.35, 0.6); M.white = mat('#ffffff', 0.3);
  M.iris = mat('#3d8b4f', 0.25); M.pupil = mat('#0b0b0b', 0.2); M.lip = mat('#b5565a', 0.5); M.brow = mat('#3a2416', 0.7);
  M.detail = mat('#3a2416', 0.8); M.glow = mat('#29c8d6', 0.3, 0.2, { emissive: new THREE.Color('#29c8d6'), emissiveIntensity: 0.9 });
  M.blush = mat('#e58a8a', 0.8, 0, { transparent: true, opacity: 0.55 }); M.dark = mat('#20232b', 0.6);

  const hipY = fem ? 0.9 : 0.94;
  const hips = new THREE.Group(); hips.position.y = hipY; root.add(hips); A.hips = hips;
  const torso = new THREE.Group(); hips.add(torso); A.torso = torso;
  // tronco: silhueta feminina (cintura fina, quadril) e masculina (ombros largos)
  const pelvisW = fem ? 0.165 : 0.16, chestW = fem ? 0.165 : 0.205, chestD = fem ? 0.105 : 0.12;
  A.dims = { pelvisW, chestW, chestD, shoulder: fem ? 0.19 : 0.235 };
  mesh(sph(), M.bottom, hips, 0, -0.02, 0, pelvisW, 0.12, fem ? 0.115 : 0.11);
  const belly = mesh(cyl(chestW * 0.86, pelvisW * 0.92, 0.2), M.top, torso, 0, 0.12, 0); belly.scale.z = 0.66;
  const chest = mesh(sph(), M.top, torso, 0, 0.31, 0, chestW, 0.17, chestD); 
  if (fem) { mesh(sph(), M.top, torso, -0.065, 0.29, 0.07, 0.062, 0.058, 0.05); mesh(sph(), M.top, torso, 0.065, 0.29, 0.07, 0.062, 0.058, 0.05); }
  A.bodyTop = [belly, chest];
  // pescoço e cabeça
  mesh(cyl(0.045, 0.052, 0.09), M.skin, torso, 0, 0.47, 0);
  const head = new THREE.Group(); head.position.set(0, 0.62, 0); torso.add(head); A.head = head;
  const skull = mesh(sph(), M.skin, head, 0, 0, 0, fem ? 0.108 : 0.114, fem ? 0.128 : 0.132, fem ? 0.108 : 0.114);
  mesh(sph(), M.skin, head, 0, -0.07, 0.012, fem ? 0.08 : 0.09, 0.06, fem ? 0.085 : 0.092); // queixo/mandíbula
  mesh(sphLo(), M.skin, head, 0, -0.005, 0.108, 0.016, 0.022, 0.02); // nariz
  for (const s of [-1, 1]) mesh(sphLo(), M.skin, head, s * (fem ? 0.106 : 0.112), -0.01, 0, 0.018, 0.03, 0.014); // orelhas
  A.skull = skull;
  // olhos
  A.eyes = [];
  for (const s of [-1, 1]) {
    const ew = mesh(sphLo(), M.white, head, s * 0.042, 0.018, 0.096, 0.024, fem ? 0.017 : 0.015, 0.012);
    const ir = mesh(sphLo(), M.iris, head, s * 0.042, 0.018, 0.106, 0.012, 0.012, 0.006);
    const pu = mesh(sphLo(), M.pupil, head, s * 0.042, 0.018, 0.1105, 0.006, 0.006, 0.003);
    const br = mesh(box(), M.brow, head, s * 0.043, 0.052, 0.1, 0.04, fem ? 0.007 : 0.01, 0.008);
    const lid = mesh(box(), M.detail, head, s * 0.043, 0.034, 0.104, 0.046, 0.004, 0.004); lid.visible = false;
    const bl = mesh(sphLo(), M.blush, head, s * 0.066, -0.018, 0.086, 0.022, 0.012, 0.006); bl.visible = false;
    A.eyes.push({ ew, ir, pu, br, lid, bl, s });
  }
  const mouth = mesh(tor(0.026, 0.0055, Math.PI), M.lip, head, 0, -0.052, 0.1); A.mouth = mouth;
  const mouthLine = mesh(box(), M.lip, head, 0, -0.056, 0.103, 0.046, 0.006, 0.006); A.mouthLine = mouthLine;
  // detalhes faciais
  A.details = {};
  { const g = new THREE.Group(); head.add(g); A.details.barba = g;
    mesh(sph(), M.detail, g, 0, -0.078, 0.03, fem ? 0.084 : 0.094, 0.05, 0.086);
    mesh(box(), M.detail, g, 0, -0.036, 0.104, 0.05, 0.01, 0.006); }
  { const g = new THREE.Group(); head.add(g); A.details.cavanhaque = g;
    mesh(sph(), M.detail, g, 0, -0.088, 0.07, 0.03, 0.028, 0.022); mesh(box(), M.detail, g, 0, -0.04, 0.104, 0.044, 0.009, 0.006); }
  { const g = new THREE.Group(); head.add(g); A.details.bigode = g; mesh(box(), M.detail, g, 0, -0.04, 0.104, 0.052, 0.011, 0.006); }
  { const g = new THREE.Group(); head.add(g); A.details.sardas = g;
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) mesh(sphLo(), M.detail, g, s * (0.05 + i * 0.009), -0.012 - (i % 2) * 0.012, 0.097 - i * 0.004, 0.004, 0.004, 0.002); }
  A.details.delineado = null; // usa lid/bl dos olhos
  // cabelo
  A.hairG = {};
  const hairCap = (g, k) => mesh(sph(), M.hair, g, 0, 0.018, -0.008, (fem ? 0.114 : 0.12) * (k || 1), (fem ? 0.128 : 0.13) * (k || 1), (fem ? 0.114 : 0.12) * (k || 1));
  { const g = new THREE.Group(); head.add(g); A.hairG.curto = g; hairCap(g, 1.03); mesh(sph(), M.hair, g, 0, 0.07, 0.06, 0.09, 0.035, 0.05); }
  { const g = new THREE.Group(); head.add(g); A.hairG.longo = g; hairCap(g, 1.05);
    mesh(box(), M.hair, g, 0, -0.12, -0.085, 0.2, 0.36, 0.06);
    for (const s of [-1, 1]) mesh(box(), M.hair, g, s * 0.1, -0.1, 0.0, 0.035, 0.34, 0.13);
    mesh(sph(), M.hair, g, 0, 0.05, 0.085, 0.1, 0.03, 0.035); }
  { const g = new THREE.Group(); head.add(g); A.hairG.rabo = g; hairCap(g, 1.04);
    const p = mesh(cap(0.035, 0.22), M.hair, g, 0, -0.08, -0.16); p.rotation.x = 0.25;
    mesh(sphLo(), M.hair, g, 0, 0.05, -0.1, 0.04, 0.04, 0.04); }
  { const g = new THREE.Group(); head.add(g); A.hairG.coque = g; hairCap(g, 1.04);
    mesh(tor(0.05, 0.022), M.hair, g, 0, 0.1, -0.07).rotation.x = 1.1;
    mesh(sph(), M.hair, g, 0, 0.11, -0.075, 0.05, 0.05, 0.05); }
  { const g = new THREE.Group(); head.add(g); A.hairG.afro = g;
    mesh(sph(), M.hair, g, 0, 0.05, -0.02, 0.17, 0.16, 0.165);
    for (const s of [-1, 1]) mesh(sph(), M.hair, g, s * 0.1, 0.0, -0.02, 0.09, 0.11, 0.12); }
  { const g = new THREE.Group(); head.add(g); A.hairG.moicano = g;
    mesh(sph(), M.hair, g, 0, 0.0, -0.01, fem ? 0.11 : 0.116, fem ? 0.126 : 0.13, fem ? 0.11 : 0.116).scale.multiplyScalar(1.005);
    mesh(box(), M.hair, g, 0, 0.13, -0.01, 0.035, 0.07, 0.19);
    mesh(box(), M.hair, g, 0, 0.1, 0.08, 0.035, 0.05, 0.04); }
  { const g = new THREE.Group(); head.add(g); A.hairG.bob = g; hairCap(g, 1.06);
    for (const s of [-1, 1]) mesh(box(), M.hair, g, s * 0.105, -0.05, 0.0, 0.035, 0.2, 0.15);
    mesh(box(), M.hair, g, 0, -0.05, -0.095, 0.21, 0.2, 0.05);
    mesh(box(), M.hair, g, 0, 0.062, 0.092, 0.17, 0.045, 0.03); }
  // chapéus
  A.headG = {};
  { const g = new THREE.Group(); head.add(g); A.headG.bone = g; mesh(sph(), M.head, g, 0, 0.035, -0.005, 0.122, 0.12, 0.122);
    const aba = mesh(cyl(0.1, 0.1, 0.012), M.head, g, 0, 0.035, 0.12); aba.scale.z = 0.8; mesh(sphLo(), M.head, g, 0, 0.15, -0.005, 0.015); }
  { const g = new THREE.Group(); head.add(g); A.headG.gorro = g; mesh(sph(), M.head, g, 0, 0.05, -0.005, 0.124, 0.12, 0.124); mesh(tor(0.118, 0.02), M.head, g, 0, 0.03, 0).rotation.x = Math.PI / 2; }
  { const g = new THREE.Group(); head.add(g); A.headG.panama = g; mesh(cyl(0.1, 0.112, 0.1), M.head, g, 0, 0.1, 0); mesh(cyl(0.19, 0.19, 0.012), M.head, g, 0, 0.05, 0);
    mesh(cyl(0.113, 0.114, 0.025), M.dark, g, 0, 0.065, 0); }
  { const g = new THREE.Group(); head.add(g); A.headG.tiara = g; const t = mesh(tor(0.118, 0.014, Math.PI), M.head, g, 0, 0.0, 0); t.rotation.z = 0; t.rotation.y = 0; }
  // óculos
  A.glassesG = {};
  { const g = new THREE.Group(); head.add(g); A.glassesG.sol = g;
    for (const s of [-1, 1]) mesh(box(), M.lens, g, s * 0.043, 0.018, 0.118, 0.058, 0.034, 0.008);
    mesh(box(), M.glasses, g, 0, 0.022, 0.12, 0.03, 0.006, 0.006); for (const s of [-1, 1]) mesh(box(), M.glasses, g, s * 0.1, 0.024, 0.04, 0.006, 0.006, 0.15); }
  { const g = new THREE.Group(); head.add(g); A.glassesG.visor = g;
    const v = mesh(cyl(0.12, 0.12, 0.04, ), M.lens, g, 0, 0.02, 0.0); v.scale.z = 1.0; mesh(box(), M.glow, g, 0, 0.02, 0.121, 0.2, 0.006, 0.004); }
  { const g = new THREE.Group(); head.add(g); A.glassesG.classico = g;
    for (const s of [-1, 1]) { const r = mesh(tor(0.028, 0.004), M.glasses, g, s * 0.043, 0.018, 0.118); }
    mesh(box(), M.glasses, g, 0, 0.022, 0.12, 0.03, 0.005, 0.005); for (const s of [-1, 1]) mesh(box(), M.glasses, g, s * 0.1, 0.024, 0.04, 0.005, 0.005, 0.15); }
  // fones (extra na cabeça)
  { const g = new THREE.Group(); head.add(g); A.fones = g; const t = mesh(tor(0.125, 0.012, Math.PI), M.extra, g, 0, 0.0, 0);
    for (const s of [-1, 1]) { const c = mesh(cyl(0.035, 0.035, 0.025), M.extra, g, s * 0.122, 0.0, 0); c.rotation.z = Math.PI / 2; } }
  // braços
  A.arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * A.dims.shoulder, 0.4, 0); torso.add(sh);
    const armR = fem ? 0.04 : 0.048;
    mesh(sph(), M.skin, sh, 0, 0, 0, armR * 1.25);
    mesh(cap(armR, 0.2), M.skin, sh, 0, -0.13, 0);
    const fore = new THREE.Group(); fore.position.set(0, -0.27, 0); sh.add(fore);
    mesh(cap(armR * 0.88, 0.19), M.skin, fore, 0, -0.12, 0);
    mesh(sph(), M.skin, fore, 0, -0.25, 0.005, armR * 0.95, armR * 1.2, armR * 0.7);
    const sleeve = mesh(cap(armR * 1.22, 0.1), M.top, sh, 0, -0.07, 0);
    const sleeveLong = mesh(cap(armR * 1.25, 0.2), M.top, sh, 0, -0.13, 0);
    const sleeveFore = mesh(cap(armR * 1.1, 0.17), M.top, fore, 0, -0.11, 0);
    const watch = new THREE.Group(); fore.add(watch); watch.position.set(0, -0.21, 0);
    mesh(tor(armR * 1.05, 0.012), M.extra, watch, 0, 0, 0).rotation.x = Math.PI / 2; mesh(box(), M.glow, watch, 0, 0, armR * 1.1, 0.026, 0.022, 0.008);
    const brace = new THREE.Group(); fore.add(brace); brace.position.set(0, -0.2, 0);
    mesh(tor(armR * 1.08, 0.016), M.extra, brace, 0, 0, 0).rotation.x = Math.PI / 2;
    A.arms.push({ sh, fore, sleeve, sleeveLong, sleeveFore, watch, brace, s });
  }
  // roupas de cima (tronco)
  A.topG = {};
  const jacketShell = (m, grow) => { const g = new THREE.Group(); torso.add(g); const c = mesh(sph(), m, g, 0, 0.3, 0, chestW + grow, 0.185, chestD + grow); const b = mesh(cyl(chestW * 0.86 + grow, pelvisW * 0.95 + grow, 0.24), m, g, 0, 0.11, 0); b.scale.z = 0.68; return g; };
  A.topG.camiseta = new THREE.Group(); torso.add(A.topG.camiseta); // a própria malha do tronco pintada
  { const g = jacketShell(M.top, 0.018); A.topG.jaqueta = g; mesh(box(), M.dark, g, 0, 0.22, chestD + 0.02, 0.012, 0.36, 0.006);
    for (const s of [-1, 1]) { const l = mesh(box(), M.top, g, s * 0.05, 0.4, chestD + 0.012, 0.05, 0.08, 0.012); l.rotation.z = s * 0.4; } }
  { const g = jacketShell(M.top, 0.024); A.topG.moletom = g; const hood = mesh(sph(), M.top, g, 0, 0.45, -0.1, 0.1, 0.08, 0.07); mesh(box(), M.top, g, 0, 0.1, chestD + 0.028, 0.14, 0.08, 0.012);
    for (const s of [-1, 1]) mesh(cyl(0.004, 0.004, 0.1), M.white, g, s * 0.025, 0.36, chestD + 0.02); }
  { const g = new THREE.Group(); torso.add(g); A.topG.colete = g; mesh(sph(), M.top, g, 0, 0.3, 0, chestW + 0.014, 0.18, chestD + 0.014);
    const b = mesh(cyl(chestW * 0.86 + 0.014, pelvisW * 0.95 + 0.014, 0.2), M.top, g, 0, 0.12, 0); b.scale.z = 0.68; mesh(box(), M.glow, g, 0, 0.3, chestD + 0.018, chestW * 1.6, 0.018, 0.004); }
  { const g = jacketShell(M.top, 0.02); A.topG.blazer = g;
    for (const s of [-1, 1]) { const l = mesh(box(), M.dark, g, s * 0.045, 0.36, chestD + 0.02, 0.035, 0.16, 0.008); l.rotation.z = s * 0.3; }
    mesh(box(), M.glow, g, 0, 0.12, chestD + 0.024, (pelvisW) * 1.9, 0.01, 0.004); }
  // costas
  A.backG = {};
  { const g = new THREE.Group(); torso.add(g); A.backG.mochila = g; mesh(box(), M.back, g, 0, 0.26, -chestD - 0.07, 0.26, 0.34, 0.12);
    mesh(box(), M.dark, g, 0, 0.17, -chestD - 0.135, 0.2, 0.12, 0.02); for (const s of [-1, 1]) mesh(box(), M.dark, g, s * 0.1, 0.3, chestD * 0.6, 0.035, 0.3, 0.02); }
  { const g = new THREE.Group(); torso.add(g); A.backG.solar = g; mesh(box(), M.back, g, 0, 0.27, -chestD - 0.07, 0.24, 0.36, 0.12);
    mesh(box(), M.glow, g, 0, 0.3, -chestD - 0.135, 0.16, 0.2, 0.01);
    for (const s of [-1, 1]) { const j = mesh(cyl(0.03, 0.04, 0.1), M.dark, g, s * 0.08, 0.06, -chestD - 0.08); } }
  { const g = new THREE.Group(); torso.add(g); A.backG.bolsa = g; mesh(box(), M.back, g, 0.12, 0.02, -chestD - 0.05, 0.2, 0.16, 0.08);
    const st = mesh(box(), M.back, g, -0.02, 0.25, -chestD - 0.012, 0.035, 0.5, 0.012); st.rotation.z = -0.55;
    const st2 = mesh(box(), M.back, g, -0.02, 0.25, chestD * 0.7, 0.035, 0.5, 0.012); st2.rotation.z = -0.55; }
  // pernas
  A.legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * (fem ? 0.085 : 0.09), -0.04, 0); hips.add(hip);
    const lr = fem ? 0.062 : 0.066;
    mesh(cap(lr, 0.3), M.skin, hip, 0, -0.19, 0);
    const knee = new THREE.Group(); knee.position.set(0, -0.4, 0); hip.add(knee);
    mesh(cap(lr * 0.82, 0.3), M.skin, knee, 0, -0.18, 0);
    const ankle = new THREE.Group(); ankle.position.set(0, -0.4, 0); knee.add(ankle);
    // calças
    const thighP = mesh(cap(lr * 1.14, 0.3), M.bottom, hip, 0, -0.19, 0);
    const shinJean = mesh(cap(lr * 0.98, 0.3), M.bottom, knee, 0, -0.17, 0);
    const shinSport = mesh(cap(lr * 0.94, 0.3), M.bottom, knee, 0, -0.17, 0);
    const shorts = mesh(cap(lr * 1.2, 0.1), M.bottom, hip, 0, -0.08, 0);
    const pocket = mesh(box(), M.bottom, hip, s * lr * 1.1, -0.2, 0.0, 0.025, 0.1, 0.08);
    const stripe = mesh(box(), M.white, knee, s * lr * 0.95, -0.17, 0, 0.008, 0.32, 0.02);
    // calçados
    const shoes = {};
    { const g = new THREE.Group(); ankle.add(g); shoes.tenis = g; const b = mesh(box(), M.shoes, g, 0, -0.045, 0.05, 0.1, 0.07, 0.24); mesh(box(), M.sole, g, 0, -0.082, 0.05, 0.105, 0.02, 0.25); }
    { const g = new THREE.Group(); ankle.add(g); shoes.bota = g; mesh(box(), M.shoes, g, 0, -0.04, 0.05, 0.105, 0.08, 0.25); mesh(cyl(lr * 1.15, lr * 1.2, 0.16), M.shoes, g, 0, 0.05, 0); mesh(box(), M.dark, g, 0, -0.084, 0.05, 0.11, 0.025, 0.26); }
    { const g = new THREE.Group(); ankle.add(g); shoes.neon = g; mesh(box(), M.shoes, g, 0, -0.045, 0.05, 0.1, 0.07, 0.25); mesh(box(), M.glow, g, 0, -0.08, 0.05, 0.106, 0.018, 0.26); mesh(box(), M.glow, g, s * 0.051, -0.04, 0.04, 0.004, 0.02, 0.14); }
    { const g = new THREE.Group(); ankle.add(g); shoes.sandalia = g; mesh(box(), M.shoes, g, 0, -0.075, 0.05, 0.1, 0.022, 0.25); const stp = mesh(tor(0.045, 0.008, Math.PI), M.shoes, g, 0, -0.06, 0.04); }
    A.legs.push({ hip, knee, ankle, thighP, shinJean, shinSport, shorts, pocket, stripe, shoes, s });
  }
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  return A;
}

function applyProfile(A, P) {
  const M = A.mats;
  M.skin.color.set(hexOf(SKINS, P.skin));
  M.iris.color.set(hexOf(EYES, P.eyes));
  M.lip.color.set(A.fem ? '#b5505a' : '#a8605a');
  M.brow.color.set(hexOf(HAIR_COLORS, P.hairColor)).multiplyScalar(0.8);
  M.detail.color.set(hexOf(HAIR_COLORS, P.hairColor)).multiplyScalar(P.detail === 'sardas' ? 0.75 : 0.85);
  // expressão
  const f = P.face;
  A.mouth.visible = f === 'sorridente' || f === 'confiante';
  A.mouthLine.visible = !A.mouth.visible;
  A.mouth.rotation.z = Math.PI; // sorriso (arco para cima): toro de meio arco girado
  A.mouth.scale.setScalar(f === 'sorridente' ? 1.25 : 0.9);
  for (const e of A.eyes) {
    e.br.rotation.z = e.s * (f === 'confiante' ? -0.25 : f === 'sereno' ? 0.05 : 0);
    e.ew.scale.y = f === 'sereno' ? 0.013 : (A.fem ? 0.017 : 0.015);
    e.ir.material = f === 'futurista' ? M.glow : M.iris;
    if (f === 'futurista') { M.glow.color.copy(M.iris.color); M.glow.emissive.copy(M.iris.color); }
  }
  // detalhes
  for (const k of ['barba', 'cavanhaque', 'bigode', 'sardas']) A.details[k].visible = P.detail === k;
  for (const e of A.eyes) { e.lid.visible = P.detail === 'delineado' || f === 'futurista'; e.bl.visible = P.detail === 'delineado'; }
  // cabelo
  M.hair.color.set(hexOf(HAIR_COLORS, P.hairColor));
  for (const k in A.hairG) A.hairG[k].visible = P.hair === k;
  // chapéu cobre parte do cabelo volumoso: ok
  M.head.color.set(hexOf(ACC_COLORS, P.headColor));
  for (const k in A.headG) A.headG[k].visible = P.head === k;
  if (P.head !== 'nenhum' && P.hair === 'afro') A.hairG.afro.scale.setScalar(1);
  // óculos
  M.glasses.color.set(hexOf(ACC_COLORS, P.glassesColor));
  M.lens.color.set(P.glasses === 'visor' ? hexOf(ACC_COLORS, P.glassesColor) : '#15171c');
  for (const k in A.glassesG) A.glassesG[k].visible = P.glasses === k;
  // cima
  M.top.color.set(hexOf(CLOTH_COLORS, P.topColor));
  for (const k in A.topG) A.topG[k].visible = P.top === k;
  const longSleeve = P.top === 'jaqueta' || P.top === 'moletom' || P.top === 'blazer';
  const shortSleeve = P.top === 'camiseta';
  for (const a of A.arms) { a.sleeve.visible = shortSleeve; a.sleeveLong.visible = longSleeve; a.sleeveFore.visible = longSleeve; }
  // baixo
  M.bottom.color.set(hexOf(CLOTH_COLORS, P.bottomColor));
  for (const l of A.legs) {
    const sh = P.bottom === 'shorts';
    l.shorts.visible = sh; l.thighP.visible = !sh;
    l.shinJean.visible = P.bottom === 'jeans' || P.bottom === 'cargo';
    l.shinSport.visible = P.bottom === 'esportiva';
    l.pocket.visible = P.bottom === 'cargo';
    l.stripe.visible = P.bottom === 'esportiva';
    for (const k in l.shoes) l.shoes[k].visible = P.shoes === k;
  }
  M.shoes.color.set(hexOf(CLOTH_COLORS, P.shoesColor));
  // costas
  M.back.color.set(hexOf(ACC_COLORS, P.backColor));
  for (const k in A.backG) A.backG[k].visible = P.back === k;
  // extra
  M.extra.color.set(hexOf(ACC_COLORS, P.extraColor));
  A.fones.visible = P.extra === 'fones';
  for (const a of A.arms) { a.watch.visible = P.extra === 'relogio' && a.s === -1; a.brace.visible = P.extra === 'bracelete' && a.s === 1; }
}

// ------------------------------------------------------------------ classe principal
export class Avatares597 {
  constructor(G) {
    this.G = G;
    this.isNeon = !!(G.isNeon || /neon/i.test(document.title || ''));
    this.storeKey = this.isNeon ? 'nd-av597-v1' : 'mbd-av597-v1';
    this.gameKey = this.isNeon ? 'nd-save-v1' : 'mbd-solara-v1';
    this.data = { active: null, lastReady: 'ela', f: defaultProfile('custom_f'), m: defaultProfile('custom_m') };
    this.rejected = 0; this.open = false; this.tab = 'modelo'; this.edit = 'custom_f';
    this.avatars = {}; this.stats = { opens: 0, changes: 0, powers: 0, random: 0 };
    this._camAngle = 0; this._phase = 0; this._origVis = null; this._lastHeroId = null;
    this._register();
    this._load();
    this._css(); this._buildButton(); this._buildUI();
    this._hook();
    this._wrapBio();
    G.avatares597 = this;
    // restaura seleção salva
    const savedAv = this._savedAvatar();
    if (CUSTOM_IDS.includes(savedAv) && this.data.active !== savedAv) { this.data.active = savedAv; }
    if (savedAv && !CUSTOM_IDS.includes(savedAv) && AVATARS[savedAv]) { this.data.active = null; this.data.lastReady = savedAv; }
    if (this.data.active) this.select(this.data.active, true);
    this._injectCards();
  }
  _register() {
    if (!AVATARS.custom_f) AVATARS.custom_f = { id: 'custom_f', label: 'Personalizada ♀', name: 'Avatar Feminino', base: 'ela', file: AVATARS.ela.file, height: 1.68, custom597: true, hero: true, emoji: '✨', powerTxt: 'poder escolhido no Estúdio de Avatares', colors: Object.assign({}, AVATARS.ela.colors), fallback: Object.assign({}, AVATARS.ela.fallback) };
    if (!AVATARS.custom_m) AVATARS.custom_m = { id: 'custom_m', label: 'Personalizado ♂', name: 'Avatar Masculino', base: 'ele', file: AVATARS.ele.file, height: 1.78, custom597: true, hero: true, emoji: '✨', powerTxt: 'poder escolhido no Estúdio de Avatares', colors: Object.assign({}, AVATARS.ele.colors), fallback: Object.assign({}, AVATARS.ele.fallback) };
  }
  _savedAvatar() { try { const s = JSON.parse(localStorage.getItem(this.gameKey) || '{}'); return s && typeof s.avatar === 'string' ? s.avatar : null; } catch (e) { return null; } }
  profile(id) { return id === 'custom_m' ? this.data.m : this.data.f; }
  get activeCustom() { const h = this.G.hero; return !!(h && CUSTOM_IDS.includes(h.id)); }

  // ------------------------------------------------------------- persistência validada
  _load() {
    let raw = null;
    try { raw = localStorage.getItem(this.storeKey); } catch (e) { return false; }
    if (!raw) return true;
    try {
      if (raw.length > 6000) throw new Error('grande');
      const p = JSON.parse(raw);
      if (!p || typeof p !== 'object' || Array.isArray(p) || p.v !== 1 || typeof p.sig !== 'string') throw new Error('formato');
      for (const k of Object.keys(p)) if (BAD_KEYS.has(k) || !['v', 'd', 'sig'].includes(k)) throw new Error('chave');
      const d = p.d;
      if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('dados');
      for (const k of Object.keys(d)) if (BAD_KEYS.has(k) || !['active', 'lastReady', 'f', 'm'].includes(k)) throw new Error('chave');
      if (!(d.active === null || CUSTOM_IDS.includes(d.active))) throw new Error('ativo');
      if (typeof d.lastReady !== 'string' || !/^[a-z0-9_]{1,24}$/.test(d.lastReady) || CUSTOM_IDS.includes(d.lastReady)) throw new Error('pronto');
      const f = validProfile(d.f, 'custom_f'), m = validProfile(d.m, 'custom_m');
      if (!f || !m) throw new Error('perfil');
      const clean = { active: d.active, lastReady: d.lastReady, f, m };
      if (p.sig !== sigOf(clean)) throw new Error('assinatura');
      this.data = clean; return true;
    } catch (e) { this.rejected++; this.data = { active: null, lastReady: 'ela', f: defaultProfile('custom_f'), m: defaultProfile('custom_m') }; this._save(); return false; }
  }
  _save() { try { localStorage.setItem(this.storeKey, JSON.stringify({ v: 1, d: this.data, sig: sigOf(this.data) })); } catch (e) { } }
  reloadFromStorage() { const ok = this._load(); this._syncPower(); if (this.activeCustom) this._applyActive(); if (this.open) this._render(); return ok; }

  // ------------------------------------------------------------- seleção
  select(id, silent) {
    const G = this.G;
    if (CUSTOM_IDS.includes(id)) {
      this.data.active = id; this.edit = id;
      if (G.hero && G.hero.id !== id && typeof G.setAvatar === 'function') G.setAvatar(id);
      else if (G.save && G.save.avatar !== id) { G.save.avatar = id; try { G.saveNow && G.saveNow(); } catch (e) { } }
      this._applyActive(); this._syncPower();
    } else if (AVATARS[id] && !CUSTOM_IDS.includes(id)) {
      this.data.active = null; this.data.lastReady = id;
      if (G.hero && G.hero.id !== id && typeof G.setAvatar === 'function') G.setAvatar(id);
      this._restoreOriginal(); this._syncPower();
    } else return false;
    this._save(); this._markCards(); this._fixPortraits(); if (this.open) this._render();
    return true;
  }
  setField(field, value, which) {
    which = which || this.edit;
    if (!CUSTOM_IDS.includes(which) || !FIELDS.includes(field) || BAD_KEYS.has(field)) return false;
    if (typeof value !== 'string' || !LIST[field].includes(value)) return false;
    this.profile(which)[field] = value; this.stats.changes++;
    this._save();
    const A = this._avatar(which); applyProfile(A, this.profile(which));
    if (field === 'power') this._syncPower();
    if (this.open) this._render();
    return true;
  }
  randomize(which) {
    which = which || this.edit; if (!CUSTOM_IDS.includes(which)) return false;
    const P = this.profile(which);
    for (const f of FIELDS) { if (f === 'power') continue; const L = LIST[f]; P[f] = L[Math.floor(Math.random() * L.length)]; }
    this.stats.random++; this._save(); applyProfile(this._avatar(which), P); if (this.open) this._render(); return true;
  }
  reset(which) {
    which = which || this.edit; if (!CUSTOM_IDS.includes(which)) return false;
    const d = defaultProfile(which); const P = this.profile(which); for (const f of FIELDS) P[f] = d[f];
    this._save(); applyProfile(this._avatar(which), P); this._syncPower(); if (this.open) this._render(); return true;
  }
  _avatar(which) {
    if (!this.avatars[which]) { const A = buildAvatar(which); A.root.visible = false; this.avatars[which] = A; applyProfile(A, this.profile(which)); }
    const A = this.avatars[which]; const hg = this.G.hero && this.G.hero.g;
    if (hg && A.root.parent !== hg) hg.add(A.root);
    return A;
  }
  _applyActive() {
    const h = this.G.hero; if (!h) return;
    const id = h.id; if (!CUSTOM_IDS.includes(id)) return;
    for (const k of CUSTOM_IDS) { const A = this._avatar(k); A.root.visible = k === id; }
    this._hideOriginal();
  }
  _hideOriginal() {
    const h = this.G.hero; if (!h) return;
    if (h.rig && h.rig.model && h.rig.model.visible) h.rig.model.visible = false;
    if (h.fb && h.fb.g && h.fb.g.visible) h.fb.g.visible = false;
  }
  _restoreOriginal() {
    for (const k of CUSTOM_IDS) if (this.avatars[k]) this.avatars[k].root.visible = false;
    const h = this.G.hero; if (!h || CUSTOM_IDS.includes(h.id)) return;
    if (h.rig && h.rig.model) { h.rig.model.visible = true; if (h.fb && h.fb.g) h.fb.g.visible = false; }
    else if (h.fb && h.fb.g) h.fb.g.visible = true;
  }
  _syncPower() {
    const h = this.G.hero; if (!h) return;
    for (const k of CUSTOM_IDS) { const P = POWERS.find(p => p.id === this.profile(k).power) || POWERS[0]; const A = AVATARS[k]; if (A) { if (P.kind) A.power = P.kind; else delete A.power; A.emoji = P.icon; } }
    if (CUSTOM_IDS.includes(h.id)) { try { this.G.updatePowBtn && this.G.updatePowBtn(); } catch (e) { } }
  }
  usePower() {
    const G = this.G; if (!this.activeCustom || !G.powers) return false;
    const before = G.powers.cool; const r = G.powers.trigger(); if (r) this.stats.powers++;
    return !!r;
  }

  // ------------------------------------------------------------- integração com o herói
  _hook() {
    const G = this.G, self = this;
    if (typeof G.setAvatar === 'function' && !G.setAvatar._av597) {
      const orig = G.setAvatar;
      const wrapped = function (id) {
        const r = orig.apply(this, arguments);
        try {
          if (CUSTOM_IDS.includes(id)) { self.data.active = id; self.edit = id; self._applyActive(); self._syncPower(); }
          else { if (AVATARS[id]) { self.data.active = null; self.data.lastReady = id; } self._restoreOriginal(); }
          self._save(); self._markCards(); self._fixPortraits(); if (self.open) self._render();
        } catch (e) { }
        return r;
      };
      wrapped._av597 = true; G.setAvatar = wrapped;
    }
    const h = G.hero;
    if (h && typeof h.pose === 'function' && !h.pose._av597) {
      const op = h.pose;
      const wp = function (mode, amt, dt) { const r = op.apply(this, arguments); try { if (self.activeCustom) self._animate(mode, amt, dt); } catch (e) { } return r; };
      wp._av597 = true; h.pose = wp;
    }
  }
  _animate(mode, amt, dt) {
    const h = this.G.hero; const A = this.avatars[h.id]; if (!A) return;
    dt = Math.max(0, Math.min(0.1, dt || 0.016));
    const a = Math.max(0, Math.min(1, amt || 0));
    const moving = mode === 'walk';
    if (moving) this._phase += dt * (a > 0.8 ? 13 : 8);
    const sw = moving ? Math.sin(this._phase) * (0.35 + a * 0.55) : 0;
    const sit = mode === 'drive' || mode === 'sit';
    const jump = mode === 'jump';
    const breathe = Math.sin(performance.now() / 900) * 0.012;
    A.hips.position.y = (A.fem ? 0.9 : 0.94) + (moving ? Math.abs(Math.cos(this._phase)) * 0.025 : breathe) - (sit ? 0.36 : 0);
    A.torso.rotation.x = moving ? 0.06 + a * 0.12 : 0;
    A.legs.forEach((l, i) => {
      const s = i === 0 ? 1 : -1;
      if (sit) { l.hip.rotation.x = -1.45; l.knee.rotation.x = 1.35; l.ankle.rotation.x = 0.1; }
      else if (jump) { l.hip.rotation.x = -0.35 * s; l.knee.rotation.x = 0.5; l.ankle.rotation.x = 0.2; }
      else { l.hip.rotation.x = sw * s; l.knee.rotation.x = Math.max(0, -sw * s) * 0.9 + (moving ? 0.08 : 0); l.ankle.rotation.x = 0; }
    });
    A.arms.forEach((m, i) => {
      const s = i === 0 ? 1 : -1;
      m.sh.rotation.z = m.s * (sit ? 0.12 : 0.08);
      if (sit) { m.sh.rotation.x = -0.9; m.fore.rotation.x = -0.35; }
      else if (jump) { m.sh.rotation.x = -2.4; m.fore.rotation.x = -0.2; }
      else { m.sh.rotation.x = -sw * s * 0.8; m.fore.rotation.x = moving ? -0.25 - a * 0.5 : -0.08; }
    });
  }

  update(dt) {
    const G = this.G, h = G.hero; if (!h) return;
    if (h.id !== this._lastHeroId) {
      this._lastHeroId = h.id;
      if (CUSTOM_IDS.includes(h.id)) { this._applyActive(); this._syncPower(); }
      else this._restoreOriginal();
      this._markCards(); this._fixPortraits();
    }
    if (CUSTOM_IDS.includes(h.id)) {
      this._applyActive();
      const A = this.avatars[h.id];
      if (A && !h.mode) this._animate('idle', 0, dt);
    } else {
      // avatar pronto: garante que nada nosso ficou visível e que a malha original está intacta
      for (const k of CUSTOM_IDS) if (this.avatars[k] && this.avatars[k].root.visible) this.avatars[k].root.visible = false;
    }
    if (!this._cardsTick || (this._cardsTick = this._cardsTick + 1) % 30 === 0) this._injectCards();
    if (this.btn) { const hide = !G.started; if (this.btn.hidden !== hide && !this.open) this.btn.hidden = hide; if (this.open && !this.btn.hidden) this.btn.hidden = true; }
  }

  cam(camera, dt) {
    if (!this.open) return false;
    const h = this.G.hero; if (!h) return false;
    const wp = new THREE.Vector3(); h.g.getWorldPosition(wp);
    this._camAngle += Math.min(0.05, dt || 0.016) * 0.3;
    const portrait = innerHeight > innerWidth, land = !portrait && innerHeight < 480;
    const face = this.tab === 'rosto' || this.tab === 'cabelo';
    const dist = face ? (portrait ? 2.4 : 1.9) : (portrait ? 4.8 : 3.8);
    const base = (h.g.rotation.y || 0) + this._camAngle; // de frente para o rosto (o modelo olha para +Z local)
    const ty = wp.y + (face ? 1.5 : 0.95) * (G_inVehicle(this.G) ? 0.6 : 1);
    camera.position.set(wp.x + Math.sin(base) * dist, ty + 0.35, wp.z + Math.cos(base) * dist);
    camera.lookAt(wp.x, ty, wp.z);
    if (portrait) camera.translateY(-dist * 0.34); else camera.translateX(dist * (land ? 0.22 : 0.24));
    return true;
  }

  // ------------------------------------------------------------- cartões no seletor de avatares
  _fixPortraits() {
    const map = { custom_f: 'ela', custom_m: 'ele' };
    document.querySelectorAll('img[src*="assets/avatars/custom_"]').forEach(img => {
      const src = img.getAttribute('src') || '';
      const m = src.match(/assets\/avatars\/(custom_[fm])\.webp/);
      if (m && map[m[1]]) img.setAttribute('src', src.replace(m[1] + '.webp', map[m[1]] + '.webp'));
    });
  }
  _wrapBio() {
    const G = this.G;
    if (typeof G.avatarBioHtml !== 'function' || G.avatarBioHtml._av597) return;
    const orig = G.avatarBioHtml;
    const wrapped = function (cur) {
      let html = orig.apply(this, arguments);
      if (typeof html === 'string') html = html.replace(/assets\/avatars\/custom_f\.webp/g, 'assets/avatars/ela.webp').replace(/assets\/avatars\/custom_m\.webp/g, 'assets/avatars/ele.webp');
      return html;
    };
    wrapped._av597 = true; G.avatarBioHtml = wrapped;
  }
  _injectCards() {
    const picks = document.querySelectorAll('.avPick');
    for (const pk of picks) {
      for (const id of CUSTOM_IDS) {
        if (pk.querySelector('.avCard[data-av="' + id + '"]')) continue;
        const b = el('button', 'avCard av597Card'); b.type = 'button'; b.dataset.av = id; b.dataset.a = 'av'; b.dataset.v = id; b.setAttribute('role', 'radio');
        const ic = el('span', 'av597Ic', id === 'custom_f' ? '♀' : '♂', b);
        el('b', null, id === 'custom_f' ? 'Personalizada ♀' : 'Personalizado ♂', b);
        el('small', null, 'Customizável', b);
        b.title = id === 'custom_f' ? 'Avatar Feminino Customizável' : 'Avatar Masculino Customizável';
        b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); this.select(id); });
        pk.appendChild(b);
      }
      if (!pk.parentElement.querySelector(':scope > .av597OpenBtn')) {
        const ob = el('button', 'av597OpenBtn', '✨ Estúdio de Avatares'); ob.type = 'button';
        ob.addEventListener('click', (e) => { e.preventDefault(); this.openStudio(); });
        pk.parentElement.insertBefore(ob, pk.nextSibling);
      }
    }
    this._markCards();
    this._fixPortraits();
  }
  _markCards() {
    const cur = this.G.hero ? this.G.hero.id : null;
    document.querySelectorAll('.avCard[data-av="custom_f"], .avCard[data-av="custom_m"]').forEach(b => { const on = b.dataset.av === cur; b.classList.toggle('sel', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); });
  }

  // ------------------------------------------------------------- interface
  _buildButton() {
    const b = el('button', null, null, document.body); b.id = 'av597Btn'; b.type = 'button'; b.hidden = true;
    b.setAttribute('aria-label', 'Abrir Estúdio de Avatares'); b.title = 'Estúdio de Avatares';
    el('span', 'ic', '🧑‍🎨', b); el('span', 'tx', 'Avatar', b);
    b.addEventListener('click', () => this.openStudio());
    this.btn = b;
  }
  openStudio(tab) {
    const G = this.G;
    try { const a = G.avatar591; if (a && a.open && a.close) a.close(); } catch (e) { }
    this.open = true; this.stats.opens++;
    if (this.activeCustom) this.edit = G.hero.id;
    if (tab) this.tab = tab;
    this.root.hidden = false; document.body.classList.add('av597Open'); if (this.btn) this.btn.hidden = true;
    this._camAngle = 0.15;
    this._render();
    return true;
  }
  close() { if (!this.open) return; this.open = false; this.root.hidden = true; document.body.classList.remove('av597Open'); if (this.btn) this.btn.hidden = false; this._save(); }
  _buildUI() {
    const r = el('div', null, null, document.body); r.id = 'av597'; r.hidden = true; r.setAttribute('role', 'dialog'); r.setAttribute('aria-label', 'Estúdio de Avatares');
    const hd = el('header', null, null, r); el('b', null, '✨ Estúdio de Avatares', hd);
    const bx = el('button', 'x', '×', hd); bx.type = 'button'; bx.id = 'av597X'; bx.setAttribute('aria-label', 'Fechar Estúdio de Avatares'); bx.addEventListener('click', () => this.close());
    this.tabsEl = el('nav', 'tabs', null, r);
    this.tabs = [['modelo', '🧍 Avatar'], ['rosto', '😊 Rosto & Pele'], ['cabelo', '💇 Cabelo'], ['roupas', '👕 Roupas'], ['objetos', '🎒 Objetos'], ['poderes', '⚡ Poderes']];
    for (const [id, lb] of this.tabs) { const t = el('button', 'tab', lb, this.tabsEl); t.type = 'button'; t.dataset.tab = id; t.addEventListener('click', () => { this.tab = id; this._render(); }); }
    this.bodyEl = el('div', 'body', null, r);
    const ft = el('footer', null, null, r);
    const rd = el('button', null, '🎲 Aleatorizar', ft); rd.type = 'button'; rd.id = 'av597Rand'; rd.addEventListener('click', () => { if (!this.activeCustom || this.G.hero.id !== this.edit) this.select(this.edit); this.randomize(this.edit); });
    const rs = el('button', null, '↺ Resetar', ft); rs.type = 'button'; rs.id = 'av597Reset'; rs.addEventListener('click', () => { if (!this.activeCustom || this.G.hero.id !== this.edit) this.select(this.edit); this.reset(this.edit); });
    const go = el('button', 'go', '✔ Pronto', ft); go.type = 'button'; go.id = 'av597Done'; go.addEventListener('click', () => this.close());
    this.root = r;
  }
  _sec(title) { const s = el('section', 'sec', null, this.bodyEl); if (title) el('h4', null, title, s); return s; }
  _opts(parent, field, list, cur, which) {
    const g = el('div', 'opts', null, parent);
    for (const it of list) {
      const id = Array.isArray(it) ? it[0] : it.id, lb = Array.isArray(it) ? it[1] : (it.icon ? it.icon + ' ' : '') + it.nome;
      const b = el('button', 'opt' + (cur === id ? ' sel' : ''), lb, g); b.type = 'button'; b.dataset.f = field; b.dataset.v = id;
      b.addEventListener('click', () => { if (this.G.hero && this.G.hero.id !== which) this.select(which); this.setField(field, id, which); });
    }
  }
  _colors(parent, field, list, cur, which) {
    const g = el('div', 'cols', null, parent);
    for (const [id, lb, hex] of list) {
      const b = el('button', 'col' + (cur === id ? ' sel' : ''), null, g); b.type = 'button'; b.dataset.f = field; b.dataset.v = id; b.title = lb; b.setAttribute('aria-label', lb);
      b.style.background = hex;
      b.addEventListener('click', () => { if (this.G.hero && this.G.hero.id !== which) this.select(which); this.setField(field, id, which); });
    }
  }
  _render() {
    for (const t of this.tabsEl.children) t.classList.toggle('sel', t.dataset.tab === this.tab);
    const bd = this.bodyEl; while (bd.firstChild) bd.removeChild(bd.firstChild);
    const which = this.edit; const P = this.profile(which); const cur = this.G.hero ? this.G.hero.id : null;
    if (this.tab === 'modelo') {
      const s = this._sec('Escolha o avatar');
      const g = el('div', 'models', null, s);
      for (const id of CUSTOM_IDS) {
        const b = el('button', 'model' + (cur === id ? ' sel' : ''), null, g); b.type = 'button'; b.dataset.model = id;
        el('span', 'big', id === 'custom_f' ? '♀' : '♂', b);
        el('b', null, id === 'custom_f' ? 'Feminino 3D' : 'Masculino 3D', b);
        el('small', null, id === 'custom_f' ? 'Personalizada ♀' : 'Personalizado ♂', b);
        b.addEventListener('click', () => this.select(id));
      }
      el('p', 'note', 'Cada avatar customizável guarda o próprio visual. Toque em Feminino 3D ou Masculino 3D para editar.', s);
      const s2 = this._sec('Avatares prontos');
      const g2 = el('div', 'opts', null, s2);
      const ready = Object.keys(AVATARS).filter(id => !CUSTOM_IDS.includes(id));
      for (const id of ready) {
        const A = AVATARS[id];
        const b = el('button', 'opt' + (cur === id ? ' sel' : ''), (A.hero && A.emoji ? A.emoji + ' ' : '') + (A.label || id), g2); b.type = 'button'; b.dataset.ready = id;
        b.addEventListener('click', () => this.select(id));
      }
      el('p', 'note', 'Os avatares prontos mantêm o rosto e o visual originais. A personalização vale só para os dois avatares customizáveis.', s2);
      const s3 = this._sec('Editando agora');
      el('p', 'note', (which === 'custom_f' ? 'Personalizada ♀ (Feminino 3D)' : 'Personalizado ♂ (Masculino 3D)') + (CUSTOM_IDS.includes(cur) ? '' : ' — escolha um dos dois acima para vê-lo no jogo.'), s3);
    } else if (this.tab === 'rosto') {
      let s = this._sec('Tom de pele'); this._colors(s, 'skin', SKINS, P.skin, which);
      s = this._sec('Cor dos olhos'); this._colors(s, 'eyes', EYES, P.eyes, which);
      s = this._sec('Expressão do rosto'); this._opts(s, 'face', FACES, P.face, which);
      s = this._sec('Detalhes faciais'); this._opts(s, 'detail', DETAILS, P.detail, which);
    } else if (this.tab === 'cabelo') {
      let s = this._sec('Estilo de cabelo'); this._opts(s, 'hair', HAIRS, P.hair, which);
      s = this._sec('Cor do cabelo'); this._colors(s, 'hairColor', HAIR_COLORS, P.hairColor, which);
    } else if (this.tab === 'roupas') {
      let s = this._sec('Parte de cima'); this._opts(s, 'top', TOPS, P.top, which); this._colors(s, 'topColor', CLOTH_COLORS, P.topColor, which);
      s = this._sec('Parte de baixo'); this._opts(s, 'bottom', BOTTOMS, P.bottom, which); this._colors(s, 'bottomColor', CLOTH_COLORS, P.bottomColor, which);
      s = this._sec('Calçados'); this._opts(s, 'shoes', SHOES, P.shoes, which); this._colors(s, 'shoesColor', CLOTH_COLORS, P.shoesColor, which);
    } else if (this.tab === 'objetos') {
      let s = this._sec('Óculos'); this._opts(s, 'glasses', GLASSES, P.glasses, which); this._colors(s, 'glassesColor', ACC_COLORS, P.glassesColor, which);
      s = this._sec('Cabeça'); this._opts(s, 'head', HEADS, P.head, which); this._colors(s, 'headColor', ACC_COLORS, P.headColor, which);
      s = this._sec('Costas'); this._opts(s, 'back', BACKS, P.back, which); this._colors(s, 'backColor', ACC_COLORS, P.backColor, which);
      s = this._sec('Pulso & som'); this._opts(s, 'extra', EXTRAS, P.extra, which); this._colors(s, 'extraColor', ACC_COLORS, P.extraColor, which);
    } else if (this.tab === 'poderes') {
      const s = this._sec('Poder do avatar ' + (which === 'custom_f' ? 'Feminino' : 'Masculino'));
      const g = el('div', 'powers', null, s);
      for (const p of POWERS) {
        const b = el('button', 'pw' + (P.power === p.id ? ' sel' : ''), null, g); b.type = 'button'; b.dataset.power = p.id;
        el('b', null, p.icon + ' ' + p.nome, b); el('small', null, p.desc, b);
        b.addEventListener('click', () => { if (this.G.hero && this.G.hero.id !== which) this.select(which); this.setField('power', p.id, which); });
      }
      el('p', 'note', 'Use o poder com a tecla X ou o botão ⚡. Todos os poderes são de luz e movimento, sem violência.', s);
      const t = el('button', 'test', '▶ Testar poder agora', s); t.type = 'button'; t.id = 'av597TestPow';
      t.addEventListener('click', () => { if (this.G.hero && this.G.hero.id !== which) this.select(which); this.close(); this.usePower(); });
    }
  }
  _css() {
    const s = document.createElement('style'); s.id = 'av597css';
    s.textContent = [
      '#av597Btn{position:fixed;z-index:9;left:calc(var(--sal,0px) + 8px);top:46%;width:46px;height:46px;border-radius:14px;padding:0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font:800 9px/1 system-ui,sans-serif;background:linear-gradient(160deg,rgba(255,255,255,.28),rgba(255,255,255,.06)),rgba(16,20,32,.78);border:1.5px solid rgba(255,255,255,.85);cursor:pointer;pointer-events:auto}',
      '#av597Btn .ic{font-size:18px;line-height:1}#av597Btn .tx{margin-top:2px}',
      '#av597{position:fixed;z-index:60;top:0;right:0;bottom:0;width:min(400px,42vw);display:flex;flex-direction:column;background:rgba(18,21,30,.95);color:#eef1f6;font:500 13px/1.35 system-ui,sans-serif;border-left:1px solid #4a5160;box-shadow:-10px 0 30px rgba(0,0,0,.45)}',
      '#av597[hidden]{display:none}',
      '#av597 header{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid #343b4a}#av597 header b{flex:1;font-size:15px}',
      '#av597 button{font:inherit;color:#eef1f6;background:#262c3a;border:1px solid #4a5160;border-radius:10px;padding:7px 10px;cursor:pointer;min-height:36px}',
      '#av597 button.sel{border-color:#ffd166;background:#3a4154;box-shadow:0 0 0 1px #ffd166 inset}',
      '#av597 header .x{width:40px;height:40px;font-size:22px;line-height:1;padding:0}',
      '#av597 .tabs{display:flex;gap:4px;padding:6px;overflow-x:auto;border-bottom:1px solid #343b4a}#av597 .tab{white-space:nowrap;font-size:12px;padding:6px 8px}',
      '#av597 .body{flex:1;overflow:auto;padding:8px 10px;-webkit-overflow-scrolling:touch}',
      '#av597 h4{margin:8px 0 6px;font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:#c9d1df}',
      '#av597 .opts,#av597 .cols{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:4px}',
      '#av597 .opt{font-size:12px}',
      '#av597 .col{width:34px;height:34px;min-height:34px;border-radius:50%;padding:0;border:2px solid rgba(255,255,255,.35)}#av597 .col.sel{border-color:#ffd166;box-shadow:0 0 0 2px #ffd166}',
      '#av597 .models{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
      '#av597 .model{display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px}#av597 .model .big{font-size:30px;line-height:1}',
      '#av597 .powers{display:grid;grid-template-columns:1fr 1fr;gap:6px}#av597 .pw{display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:2px}#av597 .pw small{color:#b8c0cf;font-size:11px}',
      '#av597 .note{color:#b8c0cf;font-size:12px;margin:6px 0}',
      '#av597 footer{display:flex;gap:6px;padding:8px 10px;border-top:1px solid #343b4a}#av597 footer button{flex:1}#av597 footer .go{background:#2f6f4f;border-color:#4fae7a}',
      '#av597 .test{margin-top:8px;width:100%}',
      '.av597Card .av597Ic{display:flex;align-items:center;justify-content:center;width:64px;height:80px;margin:0 auto;border-radius:10px;font-size:40px;background:linear-gradient(160deg,#4b5568,#1f2430);color:#ffd166}',
      '.av597OpenBtn{display:block;margin:8px auto;padding:8px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.6);background:rgba(255,255,255,.12);color:inherit;font:700 13px system-ui,sans-serif;cursor:pointer}',
      '@media (orientation:portrait){#av597{top:auto;left:0;right:0;width:auto;height:52vh;border-left:0;border-top:1px solid #4a5160}#av597Btn{top:auto;bottom:calc(var(--sab,0px) + 250px);left:calc(var(--sal,0px) + 8px)}}',
      '@media (orientation:landscape) and (max-height:480px){#av597{width:min(380px,50vw)}#av597 header{padding:6px 10px}#av597Btn{top:40%}}',
      'body.av597Open #av597Btn{display:none}',
    ].join('');
    document.head.appendChild(s);
  }
  debug() {
    const h = this.G.hero; const id = h && h.id; const A = CUSTOM_IDS.includes(id) ? this.avatars[id] : null;
    const vis = (o) => !!(o && o.visible);
    const out = { heroId: id, active: this.data.active, edit: this.edit, open: this.open, rejected: this.rejected, storeKey: this.storeKey, f: Object.assign({}, this.data.f), m: Object.assign({}, this.data.m), powerKind: this.G.powers ? this.G.powers.kind : null, stats: this.stats };
    if (A) {
      let meshes = 0; A.root.traverse(o => { if (o.isMesh && o.visible) { let p = o, ok = true; while (p && p !== A.root.parent) { if (!p.visible) ok = false; p = p.parent; } if (ok) meshes++; } });
      out.custom = {
        visible: A.root.visible, meshes,
        hair: Object.keys(A.hairG).find(k => A.hairG[k].visible) || null, hairColor: '#' + A.mats.hair.color.getHexString(),
        skin: '#' + A.mats.skin.color.getHexString(), eyes: '#' + A.mats.iris.color.getHexString(),
        top: Object.keys(A.topG).find(k => A.topG[k].visible) || null, topColor: '#' + A.mats.top.color.getHexString(),
        bottom: this.profile(id).bottom, shoes: A.legs[0] ? Object.keys(A.legs[0].shoes).find(k => A.legs[0].shoes[k].visible) : null,
        glasses: Object.keys(A.glassesG).find(k => A.glassesG[k].visible) || 'nenhum', head: Object.keys(A.headG).find(k => A.headG[k].visible) || 'nenhum',
        back: Object.keys(A.backG).find(k => A.backG[k].visible) || 'nenhum', extra: this.profile(id).extra,
        rigHidden: !(h.rig && h.rig.model && h.rig.model.visible), fbHidden: !(h.fb && h.fb.g && h.fb.g.visible),
        legRot: A.legs[0].hip.rotation.x, parent: A.root.parent === h.g,
      };
    } else if (h) {
      out.ready = { rigVisible: !!(h.rig && h.rig.model && h.rig.model.visible), fbVisible: !!(h.fb && h.fb.g && h.fb.g.visible), customVisible: CUSTOM_IDS.some(k => this.avatars[k] && this.avatars[k].root.visible) };
    }
    return out;
  }
}
function G_inVehicle(G) { return !!(G.player && G.player.vehicle); }
