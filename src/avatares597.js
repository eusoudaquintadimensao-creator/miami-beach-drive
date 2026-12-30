// t597 (ACDM-89): 2 novos avatares 3D totalmente customizáveis — Personalizada ♀ (custom_f) e Personalizado ♂ (custom_m).
// Estúdio de Avatares: modelo, rosto & pele, cabelo, roupas (cima/baixo/calçado), objetos & acessórios e poderes reais de G.powers.
// Os avatares já prontos (Ela, Ele, Marisol e os heróis) NÃO são alterados: o avatar customizado é uma malha 3D própria,
// presa ao mesmo grupo G.hero.g (anda, corre, faz Dash/Esquiva, entra e senta nos carros); a malha original só fica oculta
// enquanto um avatar customizado está em uso e volta a aparecer intacta ao escolher um avatar pronto.
// Carregado SOMENTE depois de Jogar via src/t483.js (0 KB inicial). 100% DOM API (createElement/textContent). Nomes 100% originais.
import * as THREE from 'three';
import { AVATARS } from './avatar.js';

// ------------------------------------------------------------------ catálogos (listas brancas)
export const CUSTOM_IDS = ['custom_f', 'custom_m', 'maya'];
// ACDM-102 (pedido t609u): Maya — avatar pronto que representa a assistente Maya (produtora musical). Usa a mesma malha 3D
// realista dos customizáveis, mas com visual FIXO (não editável): cachos escuros num coque alto, fones de estúdio no pescoço,
// moletom cinza com detalhes turquesa, calça confortável, tênis e pingente de nota musical. Personagem original, sem marcas.
export const EDIT_IDS = ['custom_f', 'custom_m'];
export const MAYA_PROFILE = Object.freeze({ skin: 'morena', eyes: 'castanho', face: 'sorridente', detail: 'nenhum', hair: 'maya', hairColor: 'preto', top: 'moletom', topColor: 'cinza', bottom: 'esportiva', bottomColor: 'preto', shoes: 'tenis', shoesColor: 'branco', glasses: 'nenhum', glassesColor: 'preto', head: 'nenhum', headColor: 'preto', back: 'nenhum', backColor: 'preto', extra: 'nenhum', extraColor: 'ciano', power: 'onda' });
export const MAYA_DESC = 'Maya — produtora musical, cria trilhas para a cidade';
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
  const fem = which !== 'custom_m';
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
  if (A.real) { try { applyReal(A.real, P); } catch (e) { console.info('visual realista parcial:', e && e.message); } }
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
  { const hk = A.hairG[P.hair] ? P.hair : 'coque'; for (const k in A.hairG) A.hairG[k].visible = hk === k; }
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
    this._camAngle = 0; this._camYaw = 0.42; this._camYawCur = 0.42; this.camView = 'auto'; this._phase = 0; this._origVis = null; this._lastHeroId = null;
    this._register();
    this._load();
    this._css(); this._buildButton(); this._buildUI();
    this._hook();
    this._wrapBio();
    // ACDM-102: o app Avatar do celular refaz os cartões com innerHTML mesmo com o jogo pausado -> injeta os cartões extras logo depois
    if (typeof G.avatarCards === 'function' && !G.avatarCards._av102) { const self = this, o = G.avatarCards; const w = function () { setTimeout(() => { try { self._injectCards(); } catch (e) { } }, 0); return o.apply(this, arguments); }; w._av102 = true; G.avatarCards = w; }
    G.avatares597 = this;
    // restaura seleção salva
    const savedAv = this._savedAvatar();
    if (CUSTOM_IDS.includes(savedAv) && this.data.active !== savedAv) { this.data.active = savedAv; }
    if (savedAv && !CUSTOM_IDS.includes(savedAv) && AVATARS[savedAv]) { this.data.active = null; this.data.lastReady = savedAv; }
    if (this.data.active) this.select(this.data.active, true);
    this._injectCards();
  }
  _register() {
    if (!AVATARS.maya) AVATARS.maya = { id: 'maya', label: 'Maya', name: 'Maya', base: 'ela', file: AVATARS.ela.file, height: 1.66, custom597: true, hero: true, power: 'som', emoji: '🎵', powerTxt: 'Onda Sonora: anéis de som turquesa saem da mão (ninguém se machuca)', desc: MAYA_DESC, bio: MAYA_DESC, colors: Object.assign({}, AVATARS.ela.colors, { Shirt: 0x8d97a3, Pants: 0x1c1e24, Shoes: 0xf2f0ea, Hair: 0x17120f, HairBase: 0x17120f, Skin: 0xa86b3f }), fallback: { skin: 0xa86b3f, shirt: 0x8d97a3, pants: 0x1c1e24, hair: 0x17120f, stripe: 0x19d3c5 } };
    if (!AVATARS.custom_f) AVATARS.custom_f = { id: 'custom_f', label: 'Personalizada ♀', name: 'Avatar Feminino', base: 'ela', file: AVATARS.ela.file, height: 1.68, custom597: true, hero: true, emoji: '✨', powerTxt: 'poder escolhido no Estúdio de Avatares', colors: Object.assign({}, AVATARS.ela.colors), fallback: Object.assign({}, AVATARS.ela.fallback) };
    if (!AVATARS.custom_m) AVATARS.custom_m = { id: 'custom_m', label: 'Personalizado ♂', name: 'Avatar Masculino', base: 'ele', file: AVATARS.ele.file, height: 1.78, custom597: true, hero: true, emoji: '✨', powerTxt: 'poder escolhido no Estúdio de Avatares', colors: Object.assign({}, AVATARS.ele.colors), fallback: Object.assign({}, AVATARS.ele.fallback) };
  }
  _savedAvatar() { try { const s = JSON.parse(localStorage.getItem(this.gameKey) || '{}'); return s && typeof s.avatar === 'string' ? s.avatar : null; } catch (e) { return null; } }
  profile(id) { return id === 'maya' ? MAYA_PROFILE : id === 'custom_m' ? this.data.m : this.data.f; }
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
      this.data.active = id; if (EDIT_IDS.includes(id)) this.edit = id;
      if (id === 'maya' && !silent) { try { G.ui && G.ui.toast && G.ui.toast('🎧 ' + MAYA_DESC + '. Vamos dar o play?', 2600); } catch (e) { } }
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
    if (!EDIT_IDS.includes(which) || !FIELDS.includes(field) || BAD_KEYS.has(field)) return false;
    if (typeof value !== 'string' || !LIST[field].includes(value)) return false;
    this.profile(which)[field] = value; this.stats.changes++;
    this._save();
    const A = this._avatar(which); applyProfile(A, this.profile(which));
    if (field === 'power') this._syncPower();
    if (this.open) this._render();
    return true;
  }
  randomize(which) {
    which = which || this.edit; if (!EDIT_IDS.includes(which)) return false;
    const P = this.profile(which);
    for (const f of FIELDS) { if (f === 'power') continue; const L = LIST[f]; P[f] = L[Math.floor(Math.random() * L.length)]; }
    this.stats.random++; this._save(); applyProfile(this._avatar(which), P); if (this.open) this._render(); return true;
  }
  reset(which) {
    which = which || this.edit; if (!EDIT_IDS.includes(which)) return false;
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
    const A = this.avatars[id];
    const rig = h.rig && h.rig.model;
    if (rig) {
      if (!A.real || A.real.model !== rig) {
        if (A.real) { disposeReal(A.real); A.real = null; } // libera geometrias/materiais/texturas do rig anterior (sem leak)
        try { A.real = buildReal(rig, id, A); buildClothes(A.real); applyProfile(A, this.profile(id)); }
        catch (e) { console.info('avatar realista indisponível:', e && e.message); A.real = null; }
      }
      if (A.real) {
        // corpo humanoide glTF realista visível; o boneco geométrico antigo fica recolhido (só guarda o estado)
        if (!rig.visible) rig.visible = true;
        if (h.fb && h.fb.g && h.fb.g.visible) h.fb.g.visible = false;
        A.root.scale.setScalar(0.0001);
        A.realistic = true;
        return;
      }
    }
    A.realistic = false; A.root.scale.setScalar(1);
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
    for (const k of EDIT_IDS) { const P = POWERS.find(p => p.id === this.profile(k).power) || POWERS[0]; const A = AVATARS[k]; if (A) { if (P.kind) A.power = P.kind; else delete A.power; A.emoji = P.icon; } }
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
    const wp = this._camWp || (this._camWp = new THREE.Vector3()); h.g.getWorldPosition(wp);
    const k = Math.min(1, (dt || 0.016) * 6);
    this._camYawCur += (this._camYaw - this._camYawCur) * k;
    const portrait = innerHeight > innerWidth, land = !portrait && innerHeight < 480;
    const view = this.camView || 'auto';
    const face = view === 'rosto' || (view === 'auto' && (this.tab === 'rosto' || this.tab === 'cabelo'));
    const A = this.avatars[h.id]; const R = A && A.realistic && A.real;
    const veh = G_inVehicle(this.G);
    let cx = wp.x, cz = wp.z, ty, dist;
    if (face && R && R.faceAnchor && !veh) {
      const fa = this._camFa || (this._camFa = new THREE.Vector3()); R.faceAnchor.getWorldPosition(fa);
      cx = fa.x; cz = fa.z; ty = fa.y + 0.03; dist = portrait ? 1.05 : land ? 0.95 : 0.85;
    } else if (face) { ty = wp.y + 1.5 * (veh ? 0.6 : 1); dist = portrait ? 2.2 : 1.7; }
    else { ty = wp.y + 0.95 * (veh ? 0.6 : 1); dist = portrait ? 4.6 : 3.6; }
    // área livre da tela (fora do painel) para enquadrar o avatar sem ficar atrás do Estúdio
    let fx0 = 0, fx1 = innerWidth, fy0 = 0, fy1 = innerHeight;
    if (this.root && !this.root.hidden) { const pr = this.root.getBoundingClientRect(); if (pr.width > innerWidth * 0.7) fy1 = Math.max(innerHeight * 0.3, pr.top); else if (pr.left > innerWidth * 0.3) fx1 = Math.max(innerWidth * 0.3, pr.left); else fx0 = Math.min(innerWidth * 0.7, pr.right); }
    const tanH = Math.tan(((camera.fov || 60) * Math.PI / 180) / 2), asp = camera.aspect || innerWidth / innerHeight;
    const freeH = (fy1 - fy0) / innerHeight, freeW = (fx1 - fx0) / innerWidth;
    if (!face) fy0 = Math.max(fy0, Math.min(innerHeight * 0.15, 78)); // deixa livre a barra superior do HUD no corpo inteiro
    const freeH2 = (fy1 - fy0) / innerHeight;
    const want = face && R && !veh ? 0.44 : face ? 0.9 : 2.45;
    dist = Math.max(face ? 0.42 : 1.6, Math.min(face ? 2.4 : 9, Math.max(want / ((face ? freeH : freeH2) * 2 * tanH), want * 0.5 / (freeW * asp * tanH))));
    const base = (h.g.rotation.y || 0) + this._camYawCur; // de frente / 3-4 para o rosto (o modelo olha para +Z local)
    const ndcX = ((fx0 + fx1) / 2) / innerWidth * 2 - 1, ndcY = 1 - ((fy0 + fy1) / 2) / innerHeight * 2;
    const tg = this._camT || (this._camT = new THREE.Vector3());
    if (!face) {
      // corpo inteiro: câmera nivelada na altura do peito (sem olhar de baixo para cima); o enquadramento na área livre
      // é feito girando a câmera (pitch/yaw pequenos), não descendo/deslocando a câmera
      camera.position.set(cx + Math.sin(base) * dist, wp.y + 1.15 * (veh ? 0.6 : 1), cz + Math.cos(base) * dist);
      camera.lookAt(cx, ty, cz);
      camera.rotateY(Math.atan(ndcX * tanH * asp)); camera.rotateX(-Math.atan(ndcY * tanH));
      for (let it = 0; it < 4; it++) {
        camera.updateMatrixWorld(true); tg.set(cx, ty, cz).project(camera);
        const ex = tg.x - ndcX, ey = tg.y - ndcY; if (Math.abs(ex) < 0.01 && Math.abs(ey) < 0.01) break;
        camera.rotateY(Math.atan(ex * tanH * asp) * 0.9); camera.rotateX(-Math.atan(ey * tanH) * 0.9);
      }
      camera.updateMatrixWorld(true);
      return true;
    }
    camera.position.set(cx + Math.sin(base) * dist, ty + 0.02, cz + Math.cos(base) * dist);
    camera.lookAt(cx, ty, cz);
    camera.translateX(-ndcX * dist * tanH * asp); camera.translateY(-ndcY * dist * tanH);
    // correção fina: projeta o alvo e ajusta até cair no centro da área livre
    for (let it = 0; it < 4; it++) {
      camera.updateMatrixWorld(true); tg.set(cx, ty, cz).project(camera);
      const ex = tg.x - ndcX, ey = tg.y - ndcY; if (Math.abs(ex) < 0.01 && Math.abs(ey) < 0.01) break;
      camera.translateX(ex * dist * tanH * asp); camera.translateY(ey * dist * tanH);
    }
    camera.updateMatrixWorld(true);
    return true;
  }
  camRotate(d) { this._camYaw = Math.max(-Math.PI, Math.min(Math.PI, (this._camYaw || 0) + d)); this._markCam(); return this._camYaw; }
  camSet(view) { if (view === 'rosto' || view === 'corpo' || view === 'auto') this.camView = view; if (view === 'frente') { this._camYaw = 0; } this._markCam(); return this.camView; }
  _markCam() { if (!this.camBar) return; for (const b of this.camBar.children) { const v = b.dataset.cam; b.classList.toggle('sel', v === this.camView); } }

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
        if (id === 'maya') {
          b.classList.add('av102Maya');
          const im = el('img', 'av102Img', null, b); im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; im.setAttribute('src', 'assets/avatars/maya.webp');
          el('b', null, 'Maya 🎧', b); el('small', null, 'Produtora musical', b); b.title = MAYA_DESC;
        } else {
        const ic = el('span', 'av597Ic', id === 'custom_f' ? '♀' : '♂', b);
        el('b', null, id === 'custom_f' ? 'Personalizada ♀' : 'Personalizado ♂', b);
        el('small', null, 'Customizável', b);
        b.title = id === 'custom_f' ? 'Avatar Feminino Customizável' : 'Avatar Masculino Customizável';
        }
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
    document.querySelectorAll('.avCard[data-av="custom_f"], .avCard[data-av="custom_m"], .avCard[data-av="maya"]').forEach(b => { const on = b.dataset.av === cur; b.classList.toggle('sel', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); });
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
    if (this.activeCustom && EDIT_IDS.includes(G.hero.id)) this.edit = G.hero.id;
    if (tab) this.tab = tab;
    this.root.hidden = false; document.body.classList.add('av597Open'); if (this.btn) this.btn.hidden = true;
    this._camYaw = 0.42; this._camYawCur = 0.42; this.camView = 'auto'; this._markCam();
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
    const cb = el('div', 'camBar', null, r); cb.setAttribute('role', 'group'); cb.setAttribute('aria-label', 'Câmera do Estúdio');
    for (const [v, lb, al] of [['rosto', '🙂 Rosto', 'Ver o rosto de perto'], ['corpo', '🧍 Corpo', 'Ver o corpo inteiro'], ['esq', '⟲', 'Girar para a esquerda'], ['dir', '⟳', 'Girar para a direita'], ['frente', '⊙', 'Ver de frente']]) {
      const b = el('button', 'cam', lb, cb); b.type = 'button'; b.dataset.cam = v; b.setAttribute('aria-label', al); b.title = al;
      b.addEventListener('click', () => { if (v === 'esq') this.camRotate(-0.5); else if (v === 'dir') this.camRotate(0.5); else if (v === 'frente') this.camSet('frente'); else this.camSet(this.camView === v ? 'auto' : v); });
    }
    this.camBar = cb;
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
      for (const id of EDIT_IDS) {
        const b = el('button', 'model' + (cur === id ? ' sel' : ''), null, g); b.type = 'button'; b.dataset.model = id;
        el('span', 'big', id === 'custom_f' ? '♀' : '♂', b);
        el('b', null, id === 'custom_f' ? 'Feminino 3D' : 'Masculino 3D', b);
        el('small', null, id === 'custom_f' ? 'Personalizada ♀' : 'Personalizado ♂', b);
        b.addEventListener('click', () => this.select(id));
      }
      el('p', 'note', 'Cada avatar customizável guarda o próprio visual. Toque em Feminino 3D ou Masculino 3D para editar.', s);
      const s2 = this._sec('Avatares prontos');
      const g2 = el('div', 'opts', null, s2);
      const ready = Object.keys(AVATARS).filter(id => !EDIT_IDS.includes(id));
      for (const id of ready) {
        const A = AVATARS[id];
        const b = el('button', 'opt' + (cur === id ? ' sel' : ''), (A.hero && A.emoji ? A.emoji + ' ' : '') + (A.label || id), g2); b.type = 'button'; b.dataset.ready = id;
        b.addEventListener('click', () => this.select(id));
      }
      el('p', 'note', 'Os avatares prontos mantêm o rosto e o visual originais. A personalização vale só para os dois avatares customizáveis.', s2);
      const s3 = this._sec('Editando agora');
      el('p', 'note', (which === 'custom_f' ? 'Personalizada ♀ (Feminino 3D)' : 'Personalizado ♂ (Masculino 3D)') + (EDIT_IDS.includes(cur) ? '' : ' — escolha um dos dois acima para vê-lo no jogo.'), s3);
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
      '#av597 .camBar{display:flex;gap:4px;padding:4px 6px;border-bottom:1px solid #343b4a}#av597 .camBar .cam{flex:1 1 auto;white-space:nowrap;font-size:12px;padding:4px 6px;min-height:32px}',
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
      '.av597Card .av102Img{display:block;width:64px;height:80px;margin:0 auto;border-radius:10px;object-fit:cover;background:#2a303c}',
      '.av597Card .av597Ic{display:flex;align-items:center;justify-content:center;width:64px;height:80px;margin:0 auto;border-radius:10px;font-size:40px;background:linear-gradient(160deg,#4b5568,#1f2430);color:#ffd166}',
      '.av597OpenBtn{display:block;margin:8px auto;padding:8px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.6);background:rgba(255,255,255,.12);color:inherit;font:700 13px system-ui,sans-serif;cursor:pointer}',
      '@media (orientation:portrait){#av597{top:auto;left:0;right:0;width:auto;height:52vh;border-left:0;border-top:1px solid #4a5160}#av597Btn{top:auto;bottom:calc(var(--sab,0px) + 250px);left:calc(var(--sal,0px) + 8px)}}',
      '@media (orientation:landscape) and (max-height:480px){#av597 .camBar{padding:2px 6px}#av597 .camBar .cam{min-height:28px;padding:2px 4px}#av597{width:min(380px,50vw)}#av597 header{padding:6px 10px}#av597Btn{top:40%}}',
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
        rigHidden: A.realistic ? true : !(h.rig && h.rig.model && h.rig.model.visible), fbHidden: !(h.fb && h.fb.g && h.fb.g.visible),
        legRot: A.legs[0].hip.rotation.x, parent: A.root.parent === h.g,
      };
    } else if (h) {
      out.ready = { rigVisible: !!(h.rig && h.rig.model && h.rig.model.visible), fbVisible: !!(h.fb && h.fb.g && h.fb.g.visible), customVisible: CUSTOM_IDS.some(k => this.avatars[k] && this.avatars[k].root.visible) };
    }
    return out;
  }
}
// ================================================================== t597-R: base humanoide glTF realista + rosto realista
// custom_f usa o modelo glTF da base feminina (ela.glb) e custom_m o da base masculina (ele.glb), já clonados de forma
// independente pelo próprio jogo (SkeletonUtils.clone + materiais clonados). Aqui só mexemos NESSE clone: a malha da cabeça
// original é recolhida para dentro de uma cabeça esculpida de alta resolução (proporções humanas, nariz, lábios, pálpebras,
// orelhas), com olhos realistas, sobrancelhas, textura procedural de pele e cabelo/roupas/acessórios presos aos ossos.
import { attach as attachBone } from './heroes.js';

const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion();
const gauss = (x, s) => Math.exp(-(x * x) / (2 * s * s));
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ================= cabeça anatômica suave (espaço canônico em metros; origem = centro do crânio na altura das orelhas; +Z = frente)
const TAU = Math.PI * 2;
function faceSpec(fem) {
  const S = fem
    ? { fem: true, hw: 0.0705, zf: 0.093, zb: 0.104, top: 0.100, chin: -0.124, y0: -0.012, jaw: 0.64, chinW: 0.015, eyeX: 0.0300, eyeY: -0.004, eyeR: 0.0121, noseY: -0.049, noseH: 0.0160, mouthY: -0.079, lipW: 0.0212, browY: 0.0150, hairY: 0.060, neckR: 0.041, cheek: 1.0, brow: 0.6 }
    : { fem: false, hw: 0.0755, zf: 0.096, zb: 0.108, top: 0.104, chin: -0.133, y0: -0.012, jaw: 0.80, chinW: 0.021, eyeX: 0.0312, eyeY: -0.004, eyeR: 0.0119, noseY: -0.053, noseH: 0.0185, mouthY: -0.086, lipW: 0.0232, browY: 0.0130, hairY: 0.064, neckR: 0.050, cheek: 1.1, brow: 1.4 };
  S.cy = 0; S.ch = S.chin; S.H = S.top - S.chin; S.earY = S.eyeY - 0.017;
  S.eyeZ = faceZ(S, S.eyeX, S.eyeY);
  return S;
}
// perfil por altura: [semieixo lateral, frente, trás, centro z]
function prof(S, y) {
  if (y >= S.y0) {
    const t = Math.min(1, (y - S.y0) / (S.top - S.y0)); const r = Math.sqrt(Math.max(0, 1 - t * t));
    return [S.hw * r * (1 - 0.05 * t), S.zf * r, -S.zb * r, 0];
  }
  const s = Math.min(1, (S.y0 - y) / (S.y0 - S.chin));
  const zp = 0.036;
  const close = Math.sqrt(Math.max(0, 1 - Math.pow(s, 6)));
  const rx = S.hw * (1 - (1 - S.jaw) * Math.pow(s, 1.35)) * Math.sqrt(Math.max(0, 1 - Math.pow(s, 5)));
  const zF = zp + (S.zf * (1 - 0.08 * s) - zp) * close;
  const zB = -S.zb * Math.pow(1 - s, 0.85) + zp * Math.pow(s, 4);
  return [rx, zF, zB, zp * Math.pow(s, 4)];
}
// relevo do rosto (só na frente)
function sculpt(S, x, y) {
  let z = 0; const ax = Math.abs(x);
  for (const s of [-1, 1]) z -= 0.0058 * gauss(x - s * S.eyeX, 0.0135) * gauss(y - S.eyeY, 0.0095);
  z += 0.0026 * S.brow * gauss(y - (S.browY + 0.003), 0.0075) * gauss(x, 0.040);
  z += 0.0030 * gauss(x, 0.0085) * gauss(y - (S.eyeY + 0.004), 0.010);
  const tipY = S.noseY + 0.0065, rootY = S.eyeY + 0.008;
  let ridge, sig;
  if (y >= tipY) { const t = Math.min(1, Math.max(0, (rootY - y) / (rootY - tipY))); ridge = S.noseH * Math.pow(t, 1.4); sig = 0.0048 + 0.0042 * t; }
  else { ridge = S.noseH * gauss(y - tipY, 0.0056); sig = 0.0090; }
  z += ridge * gauss(x, sig);
  for (const s of [-1, 1]) z += 0.0058 * gauss(x - s * 0.0102, 0.0048) * gauss(y - (S.noseY + 0.0025), 0.0044);
  for (const s of [-1, 1]) z += 0.0034 * S.cheek * gauss(x - s * 0.040, 0.016) * gauss(y - (S.eyeY - 0.026), 0.014);
  const my = S.mouthY;
  const m = 1 - sstep(S.lipW * 0.70, S.lipW * 1.15, ax);
  z -= 0.0011 * gauss(x, 0.0032) * gauss(y - (my + 0.012), 0.005);
  z += (S.fem ? 0.0040 : 0.0032) * gauss(y - (my + 0.0042), 0.0030) * m;
  z += (S.fem ? 0.0048 : 0.0040) * gauss(y - (my - 0.0056), 0.0036) * m;
  z -= 0.0018 * gauss(y - my, 0.0011) * m;
  z -= 0.0014 * gauss(y - (my - 0.0145), 0.0040) * gauss(x, 0.018);
  z += 0.0040 * gauss(x, S.chinW) * gauss(y - (S.chin + 0.022), 0.011);
  return z;
}
function baseXZ(S, phi, y) {
  const [rx, zF, zB, zm] = prof(S, y); const sn = Math.sin(phi), c = Math.cos(phi);
  const x = rx * sn;
  const z = c >= 0 ? zm + (zF - zm) * c * (1 + 0.18 * sn * sn) : zm + (zm - zB) * c;
  return [x, z, c];
}
// superfície frontal (sobrancelhas, olhos, óculos)
function faceZ(S, x, y) {
  const [rx, zF, , zm] = prof(S, y);
  const s = Math.max(-1, Math.min(1, x / Math.max(1e-5, rx))); const c = Math.sqrt(1 - s * s);
  return zm + (zF - zm) * c * (1 + 0.18 * s * s) + sculpt(S, x, y) * c * c;
}
// coordenada de textura (u cilíndrica com mais resolução na frente, v pela altura)
function uOfPhi(phi) { return 0.5 + (phi + 0.9 * Math.sin(phi)) / TAU; }
function uvOf(S, x, y) {
  const [rx] = prof(S, y); const s = Math.max(-1, Math.min(1, x / Math.max(1e-5, rx)));
  return [uOfPhi(Math.asin(s)), (y - S.chin) / S.H];
}
function buildHeadGeometry(S) {
  const NU = 128, N1 = 40, N2 = 46, NV = N1 + N2;
  const cnt = (NU + 1) * (NV + 1);
  const pos = new Float32Array(cnt * 3), uv = new Float32Array(cnt * 2), idx = [];
  let k = 0;
  for (let j = 0; j <= NV; j++) {
    let y;
    if (j <= N1) { const psi = (j / N1) * Math.PI / 2; y = S.y0 + (S.top - S.y0) * Math.cos(psi); }
    else { const s = (j - N1) / N2; y = S.y0 - (S.y0 - S.chin) * s; }
    for (let i = 0; i <= NU; i++) {
      const phi = -Math.PI + TAU * i / NU;
      const [x, z0, c] = baseXZ(S, phi, y);
      const fw = c > 0 ? c * c : 0;
      const z = z0 + (fw > 0 ? sculpt(S, x, y) * fw : 0);
      pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
      uv[k * 2] = uOfPhi(phi); uv[k * 2 + 1] = (y - S.chin) / S.H;
      k++;
    }
  }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + NU + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  geo.computeVertexNormals(); seamNormals(geo, NU, NV);
  geo.computeBoundingSphere();
  return geo;
}
function seamNormals(geo, NU, NV) {
  const n = geo.attributes.normal;
  for (let j = 0; j <= NV; j++) {
    const a = j * (NU + 1), b = a + NU;
    _v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, _v.x, _v.y, _v.z); n.setXYZ(b, _v.x, _v.y, _v.z);
  }
  n.needsUpdate = true;
}
function earGeometry() {
  const g = new THREE.SphereGeometry(1, 22, 16);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const top = Math.max(0, y); p.setXYZ(i, x * (0.0085 - 0.002 * Math.max(0, -y)), y * 0.029, z * (0.016 + 0.003 * top) - 0.002 * top); }
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- texturas procedurais
function canvasTex(w, h, draw, srgb) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
  t.anisotropy = 4;
  return t;
}
let _skinTex = null, _skinBump = null, _irisTex = null, _hairTex = null, _denimTex = null, _clothTex = null;
let _poreTex = null;
function poreTexture() {
  if (_poreTex) return _poreTex;
  let seed = 4242; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  _poreTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) { const x = rnd() * w, y = rnd() * h; const v = 96 + Math.floor(rnd() * 40); g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(x, y, 1.3, 1.3); }
  }, false);
  _poreTex.wrapT = THREE.RepeatWrapping; _poreTex.repeat.set(7, 7);
  return _poreTex;
}
function hexRGB(hex) { const n = parseInt(String(hex).replace('#', ''), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgba(c, f, a) { return 'rgba(' + Math.round(Math.min(255, c[0] * f)) + ',' + Math.round(Math.min(255, c[1] * f)) + ',' + Math.round(Math.min(255, c[2] * f)) + ',' + a.toFixed(3) + ')'; }
function mixRGB(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
const BEARDS = ['barba', 'cavanhaque', 'bigode'];
function lidOpen(face) { return face === 'sereno' ? [0.30, -0.46] : face === 'sorridente' ? [0.40, -0.30] : face === 'futurista' ? [0.52, -0.50] : [0.46, -0.48]; }
// região da barba (coordenadas canônicas)
function inBeard(S, kind, x, y) {
  const ax = Math.abs(x), my = S.mouthY;
  const [rx] = prof(S, y); if (ax > rx * 0.985) return 0;
  const lips = ax < S.lipW * 1.08 && y < my + 0.0068 && y > my - 0.0098;
  if (lips) return 0;
  const must = y < S.noseY - 0.0035 && y > my + 0.0062 && ax < S.lipW + 0.0045; // bigode
  if (kind === 'bigode') return must ? 1 : 0;
  if (kind === 'cavanhaque') {
    if (must) return 1;
    if (ax < 0.0215 && y < my - 0.0095 && y > S.chin - 0.004) return 1;
    if (ax > S.lipW && ax < S.lipW + 0.0045 && y < my + 0.007 && y > my - 0.013) return 1;
    return 0;
  }
  const yTop = (S.noseY - 0.003) + ((S.eyeY - 0.020) - (S.noseY - 0.003)) * sstep(0.020, 0.058, ax);
  if (ax < 0.017 && y > S.noseY - 0.0035) return 0;
  return y < yTop ? (1 - 0.6 * sstep(yTop - 0.010, yTop, y)) : 0;
}
function drawBeard(g, S, P, kind, col, W, dense) {
  let seed = kind === 'barba' ? 31 : kind === 'cavanhaque' ? 57 : 91; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const px = W / 1024;
  // base suave
  for (let y = S.chin - 0.006; y < S.eyeY; y += 0.0016) for (let x = -S.hw; x <= S.hw; x += 0.0016) {
    const k = inBeard(S, kind, x, y); if (!k) continue;
    const [a, b] = P(x, y); g.fillStyle = rgba(col, 1, (kind === 'barba' ? 0.20 : 0.30) * k * dense); g.fillRect(a - 3 * px, b - 3 * px, 6 * px, 6 * px);
  }
  const N = (kind === 'barba' ? 9000 : kind === 'cavanhaque' ? 4200 : 2600) * dense;
  g.lineCap = 'round';
  for (let i = 0; i < N; i++) {
    const x = (rnd() * 2 - 1) * S.hw, y = S.chin - 0.004 + rnd() * (S.eyeY - S.chin);
    const k = inBeard(S, kind, x, y); if (!k || rnd() > k) continue;
    const L = 0.0012 + rnd() * 0.0016, ang = -Math.PI / 2 + (x > 0 ? 0.35 : -0.35) * Math.min(1, Math.abs(x) / 0.03) + (rnd() - 0.5) * 0.6;
    const [a, b] = P(x, y), [c, d] = P(x + Math.cos(ang) * L, y + Math.sin(ang) * L);
    g.strokeStyle = rgba(col, 0.7 + rnd() * 0.5, 0.25 + rnd() * 0.4); g.lineWidth = (0.9 + rnd() * 0.9) * px;
    g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke();
  }
}
// textura facial 1024x1024: pele, sombreamento, maquiagem, lábios, sobrancelhas, barba e sardas
function faceTexture(S, o) {
  const W = 1024;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = W; const g = cv.getContext('2d');
  const P = (x, y) => { const t = uvOf(S, x, y); return [t[0] * W, (1 - t[1]) * W]; };
  const mpx = (x, y, r) => { const a = P(x, y), b = P(x + r, y), c = P(x, y + r); return [Math.max(1, Math.abs(b[0] - a[0])), Math.max(1, Math.abs(c[1] - a[1]))]; };
  const skin = hexRGB(o.skin), hair = hexRGB(o.hair), lip = hexRGB(o.lip);
  const dark = skin.map(v => v * 0.62);
  let seed = 1234; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  g.fillStyle = rgba(skin, 1, 1); g.fillRect(0, 0, W, W);
  const blob = (x, y, r, color, ry) => {
    const [cx, cy] = P(x, y); const [sx, sy] = mpx(x, y, r); const k = (ry || 1) * sy / sx;
    g.save(); g.translate(cx, cy); g.scale(1, k);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, sx); gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, sx, 0, TAU); g.fill(); g.restore();
  };
  // variação natural do tom
  for (let i = 0; i < 70; i++) { const x = (rnd() * 2 - 1) * 0.07, y = S.chin + rnd() * S.H; blob(x, y, 0.010 + rnd() * 0.02, rnd() > 0.5 ? 'rgba(200,110,90,0.05)' : 'rgba(120,90,60,0.04)'); }
  // sombreamento anatômico suave
  for (const s of [-1, 1]) {
    blob(s * S.eyeX, S.eyeY + 0.002, 0.020, rgba(dark, 0.9, 0.20), 0.75); // órbita
    blob(s * (S.eyeX + 0.004), S.eyeY - 0.011, 0.012, rgba(dark, 0.9, 0.10), 0.5); // olheira leve
    blob(s * 0.040, S.eyeY - 0.030, 0.021, o.fem ? 'rgba(214,92,96,0.20)' : 'rgba(196,96,86,0.10)'); // maçãs
    blob(s * 0.0095, S.noseY + 0.004, 0.006, rgba(dark, 0.9, 0.22)); // asas do nariz
    blob(s * 0.058, S.eyeY + 0.010, 0.018, rgba(dark, 1, 0.10)); // têmporas
    blob(s * (S.lipW + 0.004), S.mouthY + 0.0015, 0.005, rgba(dark, 0.8, 0.18)); // cantos da boca
  }
  blob(0, S.noseY + 0.006, 0.0085, 'rgba(206,96,86,0.13)'); // ponta do nariz
  blob(0, S.browY + 0.028, 0.030, 'rgba(255,240,225,0.05)', 0.6); // testa iluminada
  blob(0, S.eyeY - 0.020, 0.005, 'rgba(255,240,225,0.10)', 2.4); // dorso do nariz
  blob(0, S.chin + 0.024, 0.014, 'rgba(255,236,220,0.08)'); // queixo
  { const a = P(0, S.chin + 0.012), b = P(0, S.chin); const gr = g.createLinearGradient(0, a[1], 0, b[1]); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, rgba(dark, 0.7, 0.35)); g.fillStyle = gr; g.fillRect(0, a[1], W, b[1] - a[1] + 4); }
  // sobrancelhas
  const brow = mixRGB(hair, [40, 26, 18], (o.hairBright ? 0.55 : 0.25)).map(v => v * 0.8);
  const [eUp] = lidOpen(o.face);
  for (const s of [-1, 1]) {
    const archH = o.fem ? 0.0046 : 0.0026, thick = o.fem ? 0.0030 : 0.0050;
    const bx = (t) => s * (S.eyeX - 0.0150 + t * 0.0318);
    const by = (t) => S.browY - 0.0006 + archH * (t < 0.62 ? Math.sin(t / 0.62 * Math.PI / 2) : Math.cos((t - 0.62) / 0.38 * Math.PI / 2) * 0.85 + 0.15) - 0.0030 * t * t + (o.face === 'sereno' ? -0.0008 : o.face === 'sorridente' ? 0.0006 : 0);
    g.beginPath();
    for (let i = 0; i <= 20; i++) { const t = i / 20; const [a, b] = P(bx(t), by(t) + thick * (1 - 0.6 * t) * 0.5); i ? g.lineTo(a, b) : g.moveTo(a, b); }
    for (let i = 20; i >= 0; i--) { const t = i / 20; const [a, b] = P(bx(t), by(t) - thick * (1 - 0.6 * t) * 0.5); g.lineTo(a, b); }
    g.closePath(); g.fillStyle = rgba(brow, 1, 0.30); g.fill();
    const N = o.fem ? 300 : 420;
    g.lineCap = 'round';
    for (let i = 0; i < N; i++) {
      const t = Math.pow(rnd(), 0.9); const th = thick * (1 - 0.6 * t);
      const x0 = bx(t), y0 = by(t) + (rnd() - 0.5) * th;
      const dir = t < 0.18 ? Math.PI / 2 - s * 0.35 : (s > 0 ? 0.22 - t * 0.5 : Math.PI - 0.22 + t * 0.5);
      const L = 0.0022 + rnd() * 0.0022;
      const [a, b] = P(x0, y0), [c, d] = P(x0 + Math.cos(dir) * L, y0 + Math.sin(dir) * L);
      g.strokeStyle = rgba(brow, 0.8 + rnd() * 0.5, 0.35 + rnd() * 0.45); g.lineWidth = 1.1 + rnd() * 0.9;
      g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke();
    }
  }
  // olhos: dobra da pálpebra, sombra, delineado e cílios inferiores
  const aw = S.eyeR * 0.86 * 1.2, eyTop = S.eyeY + S.eyeR * 1.06 * Math.sin(eUp), eyBot = S.eyeY - S.eyeR * 0.9 * 0.42;
  const liner = o.detail === 'delineado' || o.face === 'futurista';
  for (const s of [-1, 1]) {
    const ex = (t) => s * (S.eyeX + (t - 0.5) * 2 * aw);
    const upY = (t) => S.eyeY + 0.0004 + (eyTop - S.eyeY + 0.0010) * Math.sin(Math.PI * Math.pow(t, s > 0 ? 0.9 : 0.9)) + 0.0008 * t;
    if (o.fem || liner) blob(s * S.eyeX, eyTop + 0.0035, 0.0125, liner ? 'rgba(96,52,70,0.34)' : 'rgba(150,86,92,0.20)', 0.55);
    // dobra
    g.beginPath(); for (let i = 0; i <= 16; i++) { const t = i / 16; const [a, b] = P(s * (S.eyeX + (t - 0.5) * 2 * aw * 1.05), upY(t) + 0.0040 + 0.0010 * Math.sin(Math.PI * t)); i ? g.lineTo(a, b) : g.moveTo(a, b); }
    g.strokeStyle = rgba(dark, 0.75, 0.42); g.lineWidth = 3.2; g.stroke();
    // linha dos cílios superiores
    g.beginPath(); for (let i = 0; i <= 18; i++) { const t = i / 18; const [a, b] = P(ex(t), upY(t) + 0.0006); i ? g.lineTo(a, b) : g.moveTo(a, b); }
    if (o.fem || liner) { const t = s > 0 ? 1 : 0; const [a, b] = P(ex(t) + s * (liner ? 0.0055 : 0.0030), upY(t) + (liner ? 0.0035 : 0.0018)); g.lineTo(a, b); }
    g.strokeStyle = 'rgba(22,14,12,0.92)'; g.lineWidth = liner ? 6 : o.fem ? 4.2 : 3.0; g.stroke();
    // cílios superiores (fios)
    for (let i = 0; i < (o.fem ? 26 : 14); i++) { const t = 0.12 + 0.86 * i / (o.fem ? 25 : 13); const x0 = ex(t), y0 = upY(t) + 0.0008; const [a, b] = P(x0, y0), [c, d] = P(x0 + s * 0.0012 * (t - 0.3), y0 + (o.fem ? 0.0024 : 0.0013)); g.strokeStyle = 'rgba(18,12,10,0.8)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
    // linha inferior e canto interno
    g.beginPath(); for (let i = 0; i <= 14; i++) { const t = 0.08 + 0.9 * i / 14; const [a, b] = P(ex(t), eyBot - 0.0004 - 0.0008 * Math.sin(Math.PI * t)); i ? g.lineTo(a, b) : g.moveTo(a, b); }
    g.strokeStyle = liner ? 'rgba(30,18,16,0.55)' : 'rgba(60,34,28,0.30)'; g.lineWidth = 2; g.stroke();
    blob(s * (S.eyeX - aw * 0.98), S.eyeY - 0.0003, 0.0017, 'rgba(214,120,120,0.7)');
  }
  // lábios
  {
    const my = S.mouthY + (o.face === 'sorridente' ? 0.0004 : 0); const lw = S.lipW * (o.face === 'sorridente' ? 1.08 : 1);
    const corner = o.face === 'sorridente' ? 0.0026 : o.face === 'sereno' ? -0.0004 : 0.0006;
    const upH = o.fem ? 0.0062 : 0.0050, loH = o.fem ? 0.0086 : 0.0070;
    const line = (u) => my + corner * Math.pow(Math.abs(u), 3);
    const upE = (u) => line(u) + upH * Math.pow(Math.max(0, 1 - u * u), 0.55) * (1 - 0.30 * Math.exp(-u * u / 0.012)) * (1 + 0.15 * Math.exp(-Math.pow(Math.abs(u) - 0.25, 2) / 0.01));
    const loE = (u) => line(u) - loH * Math.pow(Math.max(0, 1 - u * u), 0.65);
    const shape = (fn) => { g.beginPath(); for (let i = 0; i <= 40; i++) { const u = -1 + 2 * i / 40; const [a, b] = P(u * lw, line(u)); i ? g.lineTo(a, b) : g.moveTo(a, b); } for (let i = 40; i >= 0; i--) { const u = -1 + 2 * i / 40; const [a, b] = P(u * lw, fn(u)); g.lineTo(a, b); } g.closePath(); };
    const a0 = P(0, line(0) + upH), a1 = P(0, line(0) - loH);
    shape(upE); { const gr = g.createLinearGradient(0, a0[1], 0, P(0, my)[1]); gr.addColorStop(0, rgba(lip, 0.92, 0.9)); gr.addColorStop(1, rgba(lip, 0.70, 0.95)); g.fillStyle = gr; g.fill(); }
    shape(loE); { const gr = g.createLinearGradient(0, P(0, my)[1], 0, a1[1]); gr.addColorStop(0, rgba(lip, 0.78, 0.95)); gr.addColorStop(0.55, rgba(lip, 1.0, 0.92)); gr.addColorStop(1, rgba(lip, 0.95, 0.6)); g.fillStyle = gr; g.fill(); }
    blob(0, line(0) - loH * 0.45, 0.0060, 'rgba(255,255,255,' + (o.fem ? 0.30 : 0.16) + ')', 0.35);
    blob(0, line(0) + upH * 0.55, 0.0035, 'rgba(255,255,255,0.10)', 0.4);
    g.beginPath(); for (let i = 0; i <= 40; i++) { const u = -1.02 + 2.04 * i / 40; const [a, b] = P(u * lw, line(u)); i ? g.lineTo(a, b) : g.moveTo(a, b); }
    g.strokeStyle = rgba(lip, 0.38, 0.85); g.lineWidth = 2.4; g.stroke();
  }
  // detalhes
  if (BEARDS.includes(o.detail)) drawBeard(g, S, P, o.detail, mixRGB(hair, [30, 20, 14], o.hairBright ? 0.5 : 0.1), W, 1);
  if (o.detail === 'sardas') {
    for (let i = 0; i < 140; i++) { const x = (rnd() * 2 - 1) * 0.052, y = S.eyeY - 0.036 + rnd() * 0.030; if (Math.abs(x) < 0.006 && y > S.eyeY - 0.01) continue; if (Math.abs(Math.abs(x) - S.eyeX) < 0.013 && y > S.eyeY - 0.012) continue; const w = 1 - Math.min(1, Math.abs(x) / 0.055); if (rnd() > w + 0.2) continue; blob(x, y, 0.0006 + rnd() * 0.0007, 'rgba(140,72,44,' + (0.35 + rnd() * 0.3).toFixed(2) + ')'); }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}
// camada 3D suave de barba (alfa) sobre o rosto
function beardTexture(S, kind, hairHex, bright) {
  const W = 512;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = W; const g = cv.getContext('2d');
  const P = (x, y) => { const t = uvOf(S, x, y); return [t[0] * W, (1 - t[1]) * W]; };
  drawBeard(g, S, P, kind, mixRGB(hexRGB(hairHex), [30, 20, 14], bright ? 0.5 : 0.1), W, 0.8);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
  return t;
}
function irisTexture() {
  if (_irisTex) return _irisTex;
  _irisTex = canvasTex(256, 256, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    g.fillStyle = '#bdbdbd'; g.fillRect(0, 0, w, h);
    // íris em tons de cinza (multiplicada pela cor escolhida)
    const R = 118;
    const grd = g.createRadialGradient(cx, cy, 10, cx, cy, R);
    grd.addColorStop(0, '#e8e8e8'); grd.addColorStop(0.55, '#b0b0b0'); grd.addColorStop(0.88, '#8a8a8a'); grd.addColorStop(1, '#3a3a3a');
    g.fillStyle = grd; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 220; i++) {
      const a = Math.random() * Math.PI * 2; const r0 = 34 + Math.random() * 10, r1 = R - 4 - Math.random() * 20;
      g.strokeStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.28)' : 'rgba(20,20,20,0.25)'; g.lineWidth = 1 + Math.random() * 1.6;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a + (Math.random() - 0.5) * 0.08) * r1, cy + Math.sin(a) * r1); g.stroke();
    }
    g.fillStyle = '#050505'; g.beginPath(); g.arc(cx, cy, 40, 0, Math.PI * 2); g.fill();
  });
  return _irisTex;
}
function strandTexture(kind) {
  let seed = 777; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = kind === 'hair' ? '#d8d8d8' : '#e6e6e6'; g.fillRect(0, 0, w, h);
    if (kind === 'hair') {
      for (let i = 0; i < 420; i++) {
        const x = rnd() * w; const v = rnd();
        g.strokeStyle = v > 0.5 ? 'rgba(255,255,255,' + (0.12 + rnd() * 0.25).toFixed(2) + ')' : 'rgba(40,40,40,' + (0.12 + rnd() * 0.3).toFixed(2) + ')';
        g.lineWidth = 0.8 + rnd() * 2.2;
        g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (rnd() - 0.5) * 14, h * 0.33, x + (rnd() - 0.5) * 14, h * 0.66, x + (rnd() - 0.5) * 10, h); g.stroke();
      }
    } else if (kind === 'denim') {
      g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 1;
      for (let i = -h; i < w; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); }
      g.strokeStyle = 'rgba(0,0,0,0.12)';
      for (let i = -h; i < w; i += 4) { g.beginPath(); g.moveTo(i + 2, 0); g.lineTo(i + 2 + h, h); g.stroke(); }
    } else {
      for (let i = 0; i < w; i += 3) { g.fillStyle = 'rgba(0,0,0,0.07)'; g.fillRect(i, 0, 1, h); g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(0, i, w, 1); }
    }
  });
}

// ---------------------------------------------------------------- utilidades de ossos
function boneOf(model, name) { return model.getObjectByName(name); }
function modelScale(model) { return model.getWorldScale(_v2).y || 1; }
// posição do osso em metros, no espaço alinhado ao modelo
function boneInModel(model, bone) {
  model.updateMatrixWorld(true);
  const ms = modelScale(model);
  const wp = bone.getWorldPosition(new THREE.Vector3());
  const lp = model.worldToLocal(wp);
  return lp.multiplyScalar(ms);
}
// libera só o que o pacote criou (marcado com userData.av597); texturas compartilhadas em cache (_skinTex, _hairTex...) ficam
function disposeReal(R) {
  try {
    const own = [];
    if (R.model) R.model.traverse(o => { if (o.userData && o.userData.av597) own.push(o); });
    const mats = new Set();
    for (const o of own) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) for (const m of (Array.isArray(o.material) ? o.material : [o.material])) mats.add(m);
    }
    for (const m of mats) m.dispose();
    for (const o of own) if (o.parent && !(o.parent.userData && o.parent.userData.av597)) o.parent.remove(o);
    if (R.faceTex) { R.faceTex.dispose(); R.faceTex = null; }
    if (R.beardTex) { R.beardTex.dispose(); R.beardTex = null; }
  } catch (e) { /* rig já descartado */ }
}
function place(model, boneName, obj, off) {
  obj.userData.av597 = true;
  obj.traverse(o => { o.userData.av597 = true; });
  return attachBone(model, boneName, obj, off, 1);
}
const M = (color, rough, metal, extra) => new THREE.MeshStandardMaterial(Object.assign({ color: new THREE.Color(color), roughness: rough == null ? 0.8 : rough, metalness: metal || 0 }, extra || {}));
function mk(geo, mat, x, y, z, sx, sy, sz) { const o = new THREE.Mesh(geo, mat); o.position.set(x || 0, y || 0, z || 0); if (sx != null) o.scale.set(sx, sy == null ? sx : sy, sz == null ? sx : sz); o.castShadow = true; o.frustumCulled = false; return o; }
function group(parent) { const g = new THREE.Group(); if (parent) parent.add(g); return g; }

// casca de cabelo: segue a superfície exata do crânio (mesma escala), da coroa até a linha do cabelo
function hairGeo(S, o) {
  const NU = 120, NV = 44;
  const cnt = (NU + 1) * (NV + 1);
  const pos = new Float32Array(cnt * 3), uv = new Float32Array(cnt * 2), idx = [];
  let k = 0;
  for (let j = 0; j <= NV; j++) {
    const w = j / NV;
    for (let i = 0; i <= NU; i++) {
      const phi = -Math.PI + TAU * i / NU; const a = Math.abs(phi) / Math.PI;
      const lim = o.front - (o.arch || 0.005) * sstep(0.03, o.fa, a) + (o.side - o.front) * sstep(o.fa, o.fb, a) + (o.back - o.side) * sstep(o.ba || 0.55, o.bb || 0.95, a);
      const y = S.top - (S.top - lim) * (1 - Math.cos(w * Math.PI / 2));
      const ys = o.fall ? Math.max(y, S.y0) : Math.max(y, S.chin + 0.02);
      const [x0, z0, c] = baseXZ(S, phi, ys);
      const [rx, zF, zB, zm] = prof(S, ys);
      const rz = c >= 0 ? S.zf : S.zb;
      let nx = x0 / (S.hw * S.hw), ny = (ys - S.y0 * 0.5) / (0.11 * 0.11), nz = (z0 - zm) / (rz * rz);
      if (ys < S.y0) ny *= 0.2;
      const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      const up = Math.max(0, (ys - S.eyeY) / (S.top - S.eyeY));
      let th = o.th + (o.vol || 0) * Math.pow(up, 1.4) + (o.backVol || 0) * Math.max(0, -c) * up;
      if (o.str) th += o.str * (0.5 + 0.5 * Math.sin(phi * (o.strN || 40) + w * 2.0)) * sstep(0.15, 0.6, w);
      if (!o.hardEdge) th *= 1 - 0.82 * sstep(0.80, 1, w);
      let px = x0 + nx * th, py = ys + ny * th, pz = z0 + nz * th;
      if (o.fall && y < S.y0) {
        const d = S.y0 - y; py = y;
        px *= 1 + (o.flare || 0) * Math.min(1, d / 0.25);
        const back = sstep(o.backFrom || 0.05, (o.backFrom || 0.05) + 0.14, d);
        const zBack = -0.075 - 0.03 * Math.max(0, -c);
        if (back > 0 && pz > zBack) pz = pz + (zBack - pz) * back;
        if (back > 0) px *= 1 - 0.18 * back;
      }
      pos[k * 3] = px; pos[k * 3 + 1] = py; pos[k * 3 + 2] = pz;
      uv[k * 2] = i / NU * (o.rep || 10); uv[k * 2 + 1] = w;
      k++;
    }
  }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + NU + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  geo.computeVertexNormals(); seamNormals(geo, NU, NV); geo.computeBoundingSphere();
  return geo;
}

// tubo ao longo de uma curva (rabos, mechas longas, crista)
function tube(points, r0, r1, seg, rad) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0], p[1], p[2])));
  const n = seg || 24, m = rad || 12;
  const frames = curve.computeFrenetFrames(n, false);
  const pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n; const c = curve.getPointAt(t);
    const r = (r0 + (r1 - r0) * t) * (1 - 0.85 * Math.pow(Math.max(0, t - 0.8) / 0.2, 2));
    const N = frames.normals[i], B = frames.binormals[i];
    for (let j = 0; j <= m; j++) {
      const a = j / m * Math.PI * 2; const cs = Math.cos(a), sn = Math.sin(a);
      const nx = cs * N.x + sn * B.x, ny = cs * N.y + sn * B.y, nz = cs * N.z + sn * B.z;
      pos.push(c.x + r * nx, c.y + r * ny, c.z + r * nz); nor.push(nx, ny, nz); uv.push(j / m * 3, t);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = (i + 1) * (m + 1) + j; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); return g;
}

const matName = (o) => [].concat(o.material)[0].name;
function headWeight(si, sw, i, hi) { let w = 0; for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === hi) w += sw.getComponent(i, k); return w; }
// mede a cabeça original do glTF (posada) no referencial do osso Head alinhado ao modelo, nas unidades do attach
function measureHead(model, head, skins) {
  model.updateMatrixWorld(true);
  const hw = head.getWorldPosition(new THREE.Vector3());
  const iq = model.getWorldQuaternion(new THREE.Quaternion()).invert();
  const ms = model.getWorldScale(new THREE.Vector3()); const bx = ms.x / ms.y, bz = ms.z / ms.y;
  const box = new THREE.Box3(); const v = new THREE.Vector3(); let n = 0;
  for (const o of skins) {
    if (matName(o) !== 'Skin') continue;
    const sk = o.skeleton; const hi = sk.bones.indexOf(head); if (hi < 0) continue;
    o.updateMatrixWorld(true); sk.update();
    const g = o.geometry, p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    for (let i = 0; i < p.count; i++) {
      if (headWeight(si, sw, i, hi) < 0.5) continue;
      v.fromBufferAttribute(p, i); o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld).sub(hw).applyQuaternion(iq);
      v.x /= bx; v.z /= bz; box.expandByPoint(v); n++;
    }
  }
  return n > 20 ? box : null;
}
// recolhe 100% dos vértices da cabeça original (osso Head) para um ponto dentro da nova cabeça; pescoço e corpo intactos
function collapseHead(mesh, head) {
  if (mesh.userData.av597Shrunk) return;
  const sk = mesh.skeleton; const hi = sk.bones.indexOf(head); if (hi < 0) return;
  const geo = mesh.geometry.clone(); mesh.geometry = geo; mesh.userData.av597Shrunk = true;
  const p = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
  const c = new THREE.Vector3(); let n = 0;
  for (let i = 0; i < p.count; i++) if (headWeight(si, sw, i, hi) >= 0.5) { c.x += p.getX(i); c.y += p.getY(i); c.z += p.getZ(i); n++; }
  if (!n) return;
  c.multiplyScalar(1 / n);
  for (let i = 0; i < p.count; i++) {
    const w = headWeight(si, sw, i, hi); if (w < 0.2) continue;
    const t = w >= 0.5 ? 1 : (w - 0.2) / 0.3;
    p.setXYZ(i, p.getX(i) + (c.x - p.getX(i)) * t, p.getY(i) + (c.y - p.getY(i)) * t, p.getZ(i) + (c.z - p.getZ(i)) * t);
  }
  p.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
}

// ---------------------------------------------------------------- construção do visual realista sobre o clone glTF
function buildReal(model, which, proxy) {
  const fem = which !== 'custom_m';
  const S = faceSpec(fem);
  const R = { model, which, fem, S, proxy, parts: {}, owned: [] };
  model.updateMatrixWorld(true);
  const head = boneOf(model, 'Head'); if (!head) throw new Error('sem osso Head');
  R.head = head; R.ms = modelScale(model);
  R.hidden = [];
  const skins = []; model.traverse(o => { if (o.isSkinnedMesh) skins.push(o); }); R.skins = skins;
  const box = measureHead(model, head, skins); if (!box) throw new Error('cabeça original não medida');
  R.box = box;
  // 1) esconder cabelo/olhos/sobrancelhas originais e recolher 100% dos vértices da cabeça low-poly
  for (const o of skins) {
    const nm = matName(o);
    if (nm === 'Hair' || nm === 'HairBase' || nm === 'Eyes' || (nm === 'Shoes' && isHeadPiece(o, model))) { o.visible = false; R.hidden.push(o); }
  }
  for (const o of skins) if (o.visible) collapseHead(o, head);
  // peças presas pelo guarda-roupa/relógio no clone (óculos, chapéus, relógio): escondidas só neste clone
  R.foreign = [];
  model.traverse(o => {
    if (!o.isMesh || o.isSkinnedMesh || o.userData.av597) return;
    let p = o, underBone = false; while (p && p !== model) { if (p.isBone) { underBone = true; break; } p = p.parent; }
    if (underBone) { o.userData.av597Foreign = o.visible; R.foreign.push(o); o.visible = false; }
  });

  // 2) raiz da cabeça: mesma escala e posição medidas da cabeça original (sem descompasso)
  const root = new THREE.Group(); place(model, 'Head', root, [0, 0, 0]); R.headRoot = root;
  const headC = new THREE.Group(); root.add(headC); R.headC = headC;
  const hH = box.max.y - box.min.y;
  const u = hH * 0.97 / S.H; R.u = u;
  headC.scale.setScalar(u);
  headC.position.set((box.min.x + box.max.x) / 2, box.min.y + hH * 0.015 - S.chin * u, (box.min.z + box.max.z) / 2 - 0.004 * u);
  headC.userData.av597 = true;

  const pore = poreTexture();
  const faceMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.56, metalness: 0, bumpMap: pore, bumpScale: 0.35, sheen: 0.10, sheenRoughness: 0.7, sheenColor: new THREE.Color('#e8b8a0'), clearcoat: 0.05, clearcoatRoughness: 0.6 });
  R.faceMat = faceMat;
  const skinMat = new THREE.MeshPhysicalMaterial({ color: 0xe0ac7e, roughness: 0.58, metalness: 0, bumpMap: pore, bumpScale: 0.25, sheen: 0.10, sheenRoughness: 0.7, sheenColor: new THREE.Color('#e8b8a0') });
  R.skinMat = skinMat;
  const headGeo = buildHeadGeometry(S);
  const scalp = mk(headGeo, faceMat); headC.add(scalp); R.scalp = scalp; R.headMesh = scalp;
  // camada 3D de barba (alfa), mesma malha levemente expandida
  const beardMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, transparent: true, depthWrite: false, opacity: 0.95, polygonOffset: true, polygonOffsetFactor: -2 });
  R.beardMat = beardMat;
  const beard = mk(headGeo, beardMat); beard.scale.set(1.012, 1.004, 1.010); beard.visible = false; beard.castShadow = false; beard.renderOrder = 2; headC.add(beard); R.beard = beard;
  // orelhas
  const earG = earGeometry();
  for (const s of [-1, 1]) { const [rxE] = prof(S, S.earY); const e = mk(earG, skinMat, s * (rxE + 0.0035), S.earY, -0.010); e.rotation.y = s * 0.38; e.rotation.z = -s * 0.06; headC.add(e); }
  // pescoço de ligação
  const nH = 0.15;
  const neck = mk(new THREE.CylinderGeometry(S.neckR * 0.96, S.neckR * 1.06, nH, 32, 1, true), skinMat, 0, S.chin + 0.050 - nH / 2, -0.020); neck.scale.z = 0.95; headC.add(neck); R.neck = neck;

  // 3) olhos 3D na superfície da órbita (nunca enterrados)
  R.eyes = [];
  const scleraMat = new THREE.MeshPhysicalMaterial({ color: 0xf6f2ec, roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.08 });
  const irisMat = new THREE.MeshPhysicalMaterial({ color: 0x3d8b4f, map: irisTexture(), roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.04 });
  R.irisMat = irisMat;
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x030303 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lashMat = new THREE.MeshStandardMaterial({ color: 0x140d0b, roughness: 0.7 }); R.lashMat = lashMat;
  const lidMat = new THREE.MeshPhysicalMaterial({ color: 0xd49a70, roughness: 0.6, sheen: 0.1, sheenColor: new THREE.Color('#e8b8a0') }); R.lidMat = lidMat;
  const er = S.eyeR;
  for (const s of [-1, 1]) {
    const zs = faceZ(S, s * S.eyeX, S.eyeY);
    const eg = new THREE.Group(); eg.position.set(s * S.eyeX, S.eyeY + 0.0004, zs - er * 0.42); eg.scale.set(1.2, 1, 1); headC.add(eg);
    const ball = mk(new THREE.SphereGeometry(er, 32, 24), scleraMat); eg.add(ball);
    const gz = new THREE.Group(); gz.rotation.y = s * 0.16; gz.rotation.x = -0.04; eg.add(gz);
    const iris = mk(new THREE.SphereGeometry(er * 1.003, 32, 10, 0, TAU, 0, 0.64), irisMat); iris.rotation.x = Math.PI / 2; gz.add(iris);
    const pupil = mk(new THREE.SphereGeometry(er * 1.008, 24, 6, 0, TAU, 0, 0.24), pupilMat); pupil.rotation.x = Math.PI / 2; gz.add(pupil);
    const gl = mk(new THREE.SphereGeometry(er * 0.12, 10, 8), glintMat, -s * er * 0.20, er * 0.28, er * 0.96); gz.add(gl);
    const up = mk(new THREE.SphereGeometry(er * 1.07, 36, 14, 0, TAU, 0, Math.PI / 2), lidMat); eg.add(up);
    const lo = mk(new THREE.SphereGeometry(er * 1.025, 36, 12, 0, TAU, Math.PI / 2, Math.PI / 2), lidMat); eg.add(lo);
    const lashG = new THREE.Group(); eg.add(lashG);
    const lash = mk(new THREE.TorusGeometry(er * 1.075, fem ? 0.00062 : 0.00048, 6, 40, Math.PI), lashMat); lash.rotation.x = Math.PI / 2; lashG.add(lash);
    R.eyes.push({ eg, up, lo, lash: lashG, liner: lashG, s });
  }
  R.faceAnchor = new THREE.Object3D(); R.faceAnchor.position.set(0, S.eyeY - 0.022, 0.06); headC.add(R.faceAnchor);

  // 4) cabelos (todas as cascas seguem o crânio na mesma escala)
  if (!_hairTex) _hairTex = strandTexture('hair');
  const hairMat = new THREE.MeshPhysicalMaterial({ color: 0x4a2e1c, map: _hairTex, roughness: 0.48, metalness: 0.0, sheen: 0.9, sheenRoughness: 0.32, sheenColor: new THREE.Color('#fff1dc'), side: THREE.DoubleSide });
  R.hairMat = hairMat;
  const stubbleMat = new THREE.MeshStandardMaterial({ color: 0x3a2416, map: _hairTex, roughness: 0.95, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  R.stubbleMat = stubbleMat;
  R.hairG = {};
  const HG = (k) => { const g = new THREE.Group(); headC.add(g); R.hairG[k] = g; return g; };
  const hy = S.hairY;
  { const g = HG('curto'); g.add(mk(hairGeo(S, { front: hy + 0.002, side: -0.006, back: -0.058, fa: 0.27, fb: 0.46, th: 0.0045, vol: fem ? 0.012 : 0.017, str: 0.0018, strN: 46 }), hairMat));
    const q = mk(new THREE.SphereGeometry(1, 28, 16), hairMat, 0.006, S.hairY + 0.018, faceZ(S, 0, S.hairY) - 0.016); q.scale.set(S.hw * 0.70, 0.013, 0.034); q.rotation.set(-0.40, 0, 0.06); g.add(q); }
  { const g = HG('longo'); g.add(mk(hairGeo(S, { front: hy + 0.002, arch: 0.014, side: -0.30, back: -0.31, fa: 0.30, fb: 0.47, th: 0.0060, vol: 0.013, str: 0.0014, strN: 52, fall: true, flare: 0.22, backFrom: 0.06 }), hairMat)); }
  { const g = HG('rabo'); g.add(mk(hairGeo(S, { front: hy, side: -0.004, back: -0.052, fa: 0.27, fb: 0.46, th: 0.0032, vol: 0.004, str: 0.0009, strN: 60 }), hairMat));
    const z0 = -(S.zb + 0.004);
    const tie = mk(new THREE.TorusGeometry(0.010, 0.0042, 8, 20), hairMat, 0, 0.038, z0); tie.rotation.x = 0.5; g.add(tie);
    g.add(mk(tube([[0, 0.040, z0 - 0.002], [0, 0.0, -0.140], [0, -0.09, -0.150], [0, -0.20, -0.128]], 0.020, 0.011, 28, 14), hairMat)); }
  { const g = HG('coque'); g.add(mk(hairGeo(S, { front: hy, side: -0.004, back: -0.052, fa: 0.27, fb: 0.46, th: 0.0032, vol: 0.004, str: 0.0009, strN: 60 }), hairMat));
    const bun = mk(new THREE.SphereGeometry(1, 28, 20), hairMat, 0, 0.074, -0.086); bun.scale.set(0.034, 0.031, 0.029); g.add(bun);
    const braid = mk(new THREE.TorusKnotGeometry(0.026, 0.0075, 96, 10, 3, 5), hairMat, 0, 0.074, -0.090); braid.rotation.x = 1.0; g.add(braid); }
  { const g = HG('afro'); g.add(mk(hairGeo(S, { front: hy - 0.004, side: -0.022, back: -0.060, fa: 0.28, fb: 0.47, th: 0.020, vol: 0.030, backVol: 0.012, str: 0.004, strN: 34, rep: 16 }), hairMat)); }
  { const g = HG('moicano'); g.add(mk(hairGeo(S, { front: hy + 0.002, side: -0.004, back: -0.056, fa: 0.27, fb: 0.46, th: 0.0012 }), stubbleMat));
    const pts = [];
    for (let i = 0; i <= 10; i++) { const a = -0.15 + i / 10 * (Math.PI * 0.5 + 0.95); const y = S.y0 + (S.top - S.y0) * Math.cos(a - 0.0) ; }
    const yF = hy + 0.004, zFr = faceZ(S, 0, yF);
    const crest = mk(tube([[0, yF, zFr + 0.004], [0, S.top - 0.018, 0.058], [0, S.top + 0.010, 0.0], [0, S.top - 0.020, -0.062], [0, 0.020, -(S.zb + 0.006)], [0, -0.035, -(S.zb * 0.80)]], 0.015, 0.008, 30, 14), hairMat); crest.scale.x = 0.62; g.add(crest); }
  { const g = HG('bob'); g.add(mk(hairGeo(S, { front: 0.034, arch: 0.010, side: -0.112, back: -0.118, fa: 0.30, fb: 0.46, th: 0.0070, vol: 0.012, str: 0.0016, strN: 50, fall: true, flare: 0.10, backFrom: 0.25, hardEdge: true }), hairMat)); }

  if (which === 'maya') { // ACDM-102: cachos escuros num coque alto + cachinhos soltos nas têmporas
    const g = HG('maya'); g.add(mk(hairGeo(S, { front: hy + 0.001, side: -0.006, back: -0.050, fa: 0.27, fb: 0.46, th: 0.0058, vol: 0.011, str: 0.0024, strN: 40 }), hairMat));
    const bx = 0, by = S.top + 0.020, bz = -0.034;
    const base = mk(new THREE.SphereGeometry(1, 24, 16), hairMat, bx, by, bz); base.scale.set(0.040, 0.034, 0.038); g.add(base);
    const curl = new THREE.TorusGeometry(0.0105, 0.0058, 8, 16);
    for (let i = 0; i < 26; i++) { // cachos distribuídos numa esfera (semente fixa, sem aleatório)
      const t = (i + 0.5) / 26, ph = Math.acos(1 - 2 * t * 0.82), th = i * 2.39996;
      const x = Math.sin(ph) * Math.cos(th), y = Math.cos(ph), z = Math.sin(ph) * Math.sin(th);
      const c = mk(curl, hairMat, bx + x * 0.040, by + y * 0.034 + 0.002, bz + z * 0.038); c.rotation.set(th, ph, i * 0.7); g.add(c);
    }
    const tie = mk(new THREE.TorusGeometry(0.028, 0.004, 8, 28), hairMat, bx, by - 0.026, bz); tie.rotation.x = Math.PI / 2; g.add(tie);
    for (const s of [-1, 1]) { // cachinhos em espiral na frente das orelhas
      const rx = prof(S, hy - 0.02)[0], pts = [];
      for (let k = 0; k <= 14; k++) { const a = k * 0.9; pts.push([s * (rx + 0.004 + Math.cos(a) * 0.005), hy - 0.006 - k * 0.0046, 0.040 + Math.sin(a) * 0.005]); }
      g.add(mk(tube(pts, 0.0042, 0.0030, 40, 8), hairMat));
    }
  }
  R.anchors = { head: headC };
  return R;
}

function isHeadPiece(o, model) {
  o.geometry.computeBoundingBox();
  const c = o.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(o.matrixWorld);
  const head = model.getObjectByName('Head'); const hp = head.getWorldPosition(new THREE.Vector3());
  return c.y > hp.y - 0.2;
}

// ---------------------------------------------------------------- roupas, calçados e acessórios presos aos ossos
function limbBetween(model, R, boneName, nextName, r0, r1, mat, extStart, extEnd) {
  model.updateMatrixWorld(true);
  const a = boneOf(model, boneName), b = boneOf(model, nextName); if (!a || !b) return null;
  const pa = a.getWorldPosition(new THREE.Vector3()), pb = b.getWorldPosition(new THREE.Vector3());
  const L = pa.distanceTo(pb) + (extStart || 0) + (extEnd || 0);
  const dirWorld = pb.clone().sub(pa).normalize();
  const g = new THREE.CylinderGeometry(r1, r0, L, 22, 1, false);
  // cilindro: +Y aponta para o osso seguinte
  g.translate(0, L / 2 - (extStart || 0), 0);
  const o = new THREE.Mesh(g, mat); o.castShadow = true; o.frustumCulled = false;
  // orientação: alinhar +Y do cilindro com a direção do osso, no espaço do modelo
  const mq = model.getWorldQuaternion(new THREE.Quaternion());
  const dirModel = dirWorld.clone().applyQuaternion(mq.invert());
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirModel);
  place(model, boneName, o, [0, 0, 0]);
  return o;
}


// ---------------------------------------------------------------- ACDM-103: roupas com a MESMA pele (skinning) do corpo
// As peças rígidas presas aos ossos deixavam pele à mostra nas dobras (manga, costas, coxa). Agora cada roupa é uma casca
// copiada da própria malha do corpo (mesmos ossos e pesos), afastada um pouco pela normal — acompanha qualquer pose
// (parado, andando, correndo, pulando). A pele coberta do corpo base deixa de ser desenhada (sem nada vazando por dentro).
const RG = { Body: 'T', Hips: 'H', Abdomen: 'T', Torso: 'T', Shoulder: 'T', Neck: 'N', Head: 'X', UpperArm: 'UA', LowerArm: 'LA', Palm: 'P', MiddleHand: 'P', Fingers: 'P', Thumb1: 'P', Thumb2: 'P', UpperLeg: 'UL', LowerLeg: 'LL', Foot: 'F' };
const regionOf = (name) => { const n = String(name || '').replace(/[._]/g, '').replace(/(L|R)$/, ''); return RG[n] || 'X'; };
const COVER = { topShort: ['T', 'H', 'UA', 'UL'], topLong: ['T', 'H', 'UA', 'LA', 'UL'], pants: ['H', 'UL', 'LL', 'F'], shorts: ['H', 'UL', 'LL'] };
const LEGR = { H: 1, UL: 1, LL: 1, F: 1 };

// ACDM-103: corte geométrico reto (pose de ligação): triângulos cortados no plano y = lo, pesos interpolados
function clipTris(tri, lo) {
  if (lo == null) return [tri];
  const inn = tri.map(v => v.y0 >= lo);
  const n = inn.filter(Boolean).length; if (n === 3) return [tri]; if (n === 0) return [];
  const lerpV = (a, b) => { const t = (lo - a.y0) / (b.y0 - a.y0); const w = new Map(); for (const [k, v] of a.w) w.set(k, (w.get(k) || 0) + v * (1 - t)); for (const [k, v] of b.w) w.set(k, (w.get(k) || 0) + v * t);
    return { y0: lo, p: a.p.map((x, i) => x + (b.p[i] - x) * t), n: a.n.map((x, i) => x + (b.n[i] - x) * t), w }; };
  const poly = []; for (let i = 0; i < 3; i++) { const a = tri[i], b = tri[(i + 1) % 3]; if (inn[i]) poly.push(a); if (inn[i] !== inn[(i + 1) % 3]) poly.push(lerpV(a, b)); }
  const out = []; for (let i = 1; i + 1 < poly.length; i++) out.push([poly[0], poly[i], poly[i + 1]]); return out;
}
function shellGeo(tris) {
  const pos = [], nor = [], sI = [], sW = [];
  for (const t of tris) for (const v of t) {
    pos.push(v.p[0], v.p[1], v.p[2]); const l = Math.hypot(v.n[0], v.n[1], v.n[2]) || 1; nor.push(v.n[0] / l, v.n[1] / l, v.n[2] / l);
    const top = [...v.w.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4); const s = top.reduce((a, e) => a + e[1], 0) || 1;
    for (let k = 0; k < 4; k++) { sI.push(top[k] ? top[k][0] : 0); sW.push(top[k] ? top[k][1] / s : 0); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(sI, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sW, 4));
  return g;
}
let R_AX = '';
function skinShells(R) {
  const srcs = R.skins.filter(o => o.visible && ['Skin', 'Shirt', 'Pants'].includes(matName(o)));
  if (!srcs.length) return;
  // normal suave por posição (as malhas do glTF são separadas por material; sem isso a casca racharia nas costuras)
  const key = (x, y, z) => Math.round(x * 2000) + ',' + Math.round(y * 2000) + ',' + Math.round(z * 2000);
  const acc = new Map(); let minY = Infinity, maxY = -Infinity;
  const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const info = srcs.map(o => {
    const g = o.geometry, p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    const idx = g.index ? Array.from(g.index.array) : Array.from({ length: p.count }, (_, i) => i);
    const reg = o.skeleton.bones.map(b => regionOf(b.name));
    // peso de cada região por vértice
    const W = []; for (let i = 0; i < p.count; i++) { const w = {}; for (let k = 0; k < 4; k++) { const r = reg[si.getComponent(i, k)]; const v = sw.getComponent(i, k); if (v > 0) w[r] = (w[r] || 0) + v; } W.push(w); minY = Math.min(minY, p.getY(i)); maxY = Math.max(maxY, p.getY(i)); }
    for (let t = 0; t < idx.length; t += 3) {
      va.fromBufferAttribute(p, idx[t]); vb.fromBufferAttribute(p, idx[t + 1]); vc.fromBufferAttribute(p, idx[t + 2]);
      const n = e1.subVectors(vb, va).cross(e2.subVectors(vc, va));
      for (const v of [va, vb, vc]) { const k = key(v.x, v.y, v.z); const a = acc.get(k) || acc.set(k, [0, 0, 0]).get(k); a[0] += n.x; a[1] += n.y; a[2] += n.z; }
    }
    return { o, g, p, si, sw, idx, W };
  });
  const H0 = (maxY - minY) || 1; void H0;
  // ACDM-103: o eixo "para cima" da malha pode não ser Y (o glTF pode vir em pé no eixo Z): medimos pelo maior comprimento e pelo lado da cabeça
  // eixo vertical = o que mais separa tronco e pés (os braços abertos na pose T não contam)
  const dif = [0, 1, 2].map(a => { let sT = 0, nT = 0, sF = 0, nF = 0; for (const I of info) for (let i = 0; i < I.p.count; i++) { const w = I.W[i], v = I.p.getComponent(i, a); if ((w.T || 0) > 0.6) { sT += v; nT++; } if (((w.LL || 0) + (w.F || 0)) > 0.6) { sF += v; nF++; } } return nT && nF ? sT / nT - sF / nF : 0; });
  const ax = [0, 1, 2].reduce((b, a) => Math.abs(dif[a]) > Math.abs(dif[b]) ? a : b, 1);
  const sgn = dif[ax] < 0 ? -1 : 1; R_AX = ax + ':' + sgn;
  const V = (p, i) => sgn * p.getComponent(i, ax);
  minY = Infinity; maxY = -Infinity; for (const I of info) for (let i = 0; i < I.p.count; i++) { const v = V(I.p, i); if (v < minY) minY = v; if (v > maxY) maxY = v; }
  const H = (maxY - minY) || 1;
  const cov = (w, set) => set.reduce((s, r) => s + (w[r] || 0), 0);
  // alturas do esqueleto na pose de ligação (bainha reta do moletom e dos shorts)
  const ref0 = info[0].o, bim = ref0.bindMatrixInverse;
  const boneY = (nm) => { const i = ref0.skeleton.bones.findIndex(b => b.name.replace(/[._]/g, '') === nm); if (i < 0) return null; const m = ref0.skeleton.boneInverses[i].clone().invert(); return new THREE.Vector3().setFromMatrixPosition(m).applyMatrix4(bim).y; };
  // medido nos próprios vértices (coxa e canela), no mesmo espaço da malha
  const avgY = (reg) => { let s = 0, n = 0; for (const I of info) for (let i = 0; i < I.p.count; i++) if ((I.W[i][reg] || 0) >= 0.9) { s += V(I.p, i); n++; } return n ? s / n : null; };
  const yUL = avgY('UL'), yLL = avgY('LL');
  const yKnee = yUL != null && yLL != null ? (yUL + yLL) / 2 : null, yHip = yKnee != null ? yUL + (yUL - yKnee) : null;
  const bIdx = (nm) => ref0.skeleton.bones.findIndex(b => b.name.replace(/[._]/g, '') === nm);
  const iHips = Math.max(0, bIdx('Hips')), iULL = Math.max(0, bIdx('UpperLegL')), iULR = Math.max(0, bIdx('UpperLegR'));
  const bX = (nm) => { const i = bIdx(nm); if (i < 0) return 0; const m = ref0.skeleton.boneInverses[i].clone().invert(); return new THREE.Vector3().setFromMatrixPosition(m).applyMatrix4(bim).x; };
  let sideX = 1; { const i0 = iULL; let s = 0, n = 0; for (const I of info) for (let i = 0; i < I.p.count; i++) for (let k = 0; k < 4; k++) if (I.si.getComponent(i, k) === i0 && I.sw.getComponent(i, k) > 0.9) { s += I.p.getX(i); n++; } if (n) sideX = Math.sign(s / n) || 1; }
  void bX; void boneY;
  const legW = (w) => (w.H || 0) + (w.UL || 0) + (w.LL || 0) + (w.F || 0);
  const cutTop = null, hemY = yHip != null && yKnee != null ? yHip - (yHip - yKnee) * 0.03 : null;
  const cutShorts = yHip != null && yKnee != null ? yHip - (yHip - yKnee) * 0.78 : null;
  const cuffY = yLL != null && yKnee != null ? yLL - (yKnee - yLL) * 0.8 : null;
  const build = (set, off, mat, lo) => {
    const tris = [];
    for (const I of info) {
      for (let t = 0; t < I.idx.length; t += 3) {
        const ids = [I.idx[t], I.idx[t + 1], I.idx[t + 2]];
        if ((cov(I.W[ids[0]], set) + cov(I.W[ids[1]], set) + cov(I.W[ids[2]], set)) / 3 < 0.5) continue;
        const tri = ids.map(i => { const x = I.p.getX(i), y = I.p.getY(i), z = I.p.getZ(i); const a = acc.get(key(x, y, z)); const l = Math.hypot(a[0], a[1], a[2]) || 1;
          const w = new Map(); for (let k = 0; k < 4; k++) { const v = I.sw.getComponent(i, k); if (v > 0) { const b = I.si.getComponent(i, k); w.set(b, (w.get(b) || 0) + v); } }
          return { y0: V(I.p, i), p: [x + a[0] / l * off * H, y + a[1] / l * off * H, z + a[2] / l * off * H], n: [a[0] / l, a[1] / l, a[2] / l], w }; });
        for (const c of clipTris(tri, lo)) tris.push(c);
      }
    }
    const g = shellGeo(tris);
    const uv = [], pa = g.attributes.position.array; for (let i = 0; i < pa.length; i += 3) uv.push(Math.atan2(pa[i], pa[i + 2]) / Math.PI * 2, pa[i + 1] / H * 6);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeBoundingSphere();
    const ref = info[0].o;
    const m = new THREE.SkinnedMesh(g, mat); m.name = 'av103Shell'; m.frustumCulled = false; m.castShadow = true;
    m.position.copy(ref.position); m.quaternion.copy(ref.quaternion); m.scale.copy(ref.scale);
    m.userData.av597 = true; m.userData.noLote98 = true;
    ref.parent.add(m); m.bind(ref.skeleton, ref.bindMatrix);
    return m;
  };
  R.shell = {
    topShort: build(COVER.topShort, 0.0085, R.cm.top, hemY), topLong: build(COVER.topLong, 0.0085, R.cm.top, hemY),
    pants: build(COVER.pants, 0.0050, R.cm.bottom, cuffY), shorts: build(COVER.shorts, 0.0050, R.cm.bottom, cutShorts),
  };
  for (const k in R.shell) R.shell[k].visible = false;
  // máscara do corpo base: triângulos totalmente cobertos somem
  R.shellSrc = info.map(I => ({ o: I.o, idx: I.idx, W: I.W, key: '' }));
  R.shellCov = cov; R.ax = R_AX;
}
function maskBody(R, sets) {
  if (!R.shellSrc) return;
  const all = [].concat(...sets); const k = all.join(',');
  for (const S of R.shellSrc) {
    if (S.key === k) continue; S.key = k;
    const keep = [];
    for (let t = 0; t < S.idx.length; t += 3) {
      const a = S.idx[t], b = S.idx[t + 1], c = S.idx[t + 2];
      const hid = sets.some(set => R.shellCov(S.W[a], set) >= 0.98 && R.shellCov(S.W[b], set) >= 0.98 && R.shellCov(S.W[c], set) >= 0.98);
      if (!hid) keep.push(a, b, c);
    }
    S.o.geometry.setIndex(keep);
  }
}

function buildClothes(R) {
  const model = R.model, fem = R.fem;
  if (!_denimTex) _denimTex = strandTexture('denim');
  if (!_clothTex) _clothTex = strandTexture('cloth');
  const top = new THREE.MeshStandardMaterial({ color: 0xe0569f, map: _clothTex, roughness: 0.86 });
  const bottom = new THREE.MeshStandardMaterial({ color: 0x2d62d6, map: _denimTex, roughness: 0.9 });
  const shoes = new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.55 });
  const dark = M('#20232b', 0.6);
  const glow = M('#29c8d6', 0.3, 0.2, { emissive: new THREE.Color('#29c8d6'), emissiveIntensity: 0.9 });
  const glasses = M('#1c1e24', 0.3, 0.2), lens = M('#15171c', 0.12, 0.4, { transparent: true, opacity: 0.82 });
  const headM = M('#1c1e24', 0.8), backM = M('#1c1e24', 0.8), extra = M('#d4a63a', 0.35, 0.6), white = M('#f4f4f4', 0.5);
  R.cm = { top, bottom, shoes, dark, glow, glasses, lens, head: headM, back: backM, extra, white };

  // materiais do corpo glTF (clone próprio)
  R.body = {};
  for (const o of R.skins) { const m = [].concat(o.material)[0]; if (!R.body[m.name]) R.body[m.name] = []; R.body[m.name].push(m); }

  const mk2 = fem ? 1 : 1.12;
  // ---- mangas
  R.sleeves = { short: [], long: [], fore: [] };
  for (const s of ['L', 'R']) {
    const up = limbBetween(model, R, 'UpperArm' + s, 'LowerArm' + s, 0.058 * mk2, 0.050 * mk2, top, 0.03, -0.02);
    const upL = limbBetween(model, R, 'UpperArm' + s, 'LowerArm' + s, 0.060 * mk2, 0.050 * mk2, top, 0.03, 0.0);
    const fo = limbBetween(model, R, 'LowerArm' + s, 'Palm' + s, 0.048 * mk2, 0.040 * mk2, top, 0.0, -0.012);
    if (up) R.sleeves.short.push(up); if (upL) R.sleeves.long.push(upL); if (fo) R.sleeves.fore.push(fo);
  }
  // ---- peças de cima sobre o tronco
  const torsoBone = boneOf(model, 'Torso');
  const tb = boneInModel(model, torsoBone), hb = boneInModel(model, boneOf(model, 'Hips'));
  R.topG = {};
  const chestW = (fem ? 0.165 : 0.19) * mk2, chestD = fem ? 0.112 : 0.125;
  const shellTop = (grow, mat, fromY, toY) => {
    const g = new THREE.Group();
    const hgt = toY - fromY;
    const c = mk(new THREE.CylinderGeometry(chestW + grow, chestW * 0.92 + grow, hgt, 28, 1, false), mat || top, 0, (fromY + toY) / 2, 0.0);
    c.scale.z = (chestD + grow) / (chestW + grow);
    g.add(c); return g;
  };
  // coordenadas relativas ao osso Torso (y ~ peito). Tronco vai do quadril até ombros.
  const hipRel = hb.y - tb.y; // negativo
  R.topG.camiseta = new THREE.Group();
  { const g = shellTop(0.012, top, hipRel + 0.02, 0.20); R.topG.jaqueta = g;
    g.add(mk(new THREE.BoxGeometry(0.010, 0.36, 0.006), dark, 0, hipRel * 0.5 + 0.08, chestD + 0.016));
    for (const s of [-1, 1]) { const l = mk(new THREE.BoxGeometry(0.05, 0.09, 0.01), top, s * 0.045, 0.15, chestD + 0.012); l.rotation.z = s * 0.45; g.add(l); }
    // gola
    const col = mk(new THREE.TorusGeometry(0.062, 0.014, 8, 24, Math.PI * 1.3), top, 0, 0.19, -0.005); col.rotation.x = Math.PI / 2; col.rotation.z = -Math.PI * 0.65; g.add(col); }
  { const g = shellTop(0.018, top, hipRel + 0.0, 0.20); R.topG.moletom = g;
    const hood = mk(new THREE.SphereGeometry(1, 24, 16), top, 0, 0.17, -0.10); hood.scale.set(0.10, 0.075, 0.07); g.add(hood);
    g.add(mk(new THREE.BoxGeometry(0.14, 0.08, 0.012), top, 0, hipRel + 0.10, chestD + 0.024));
    for (const s of [-1, 1]) g.add(mk(new THREE.CylinderGeometry(0.0035, 0.0035, 0.11, 8), white, s * 0.022, 0.12, chestD + 0.018)); }
  { const g = shellTop(0.010, top, hipRel + 0.03, 0.19); R.topG.colete = g; g.add(mk(new THREE.BoxGeometry(chestW * 1.5, 0.016, 0.004), glow, 0, 0.05, chestD + 0.014)); }
  { const g = shellTop(0.014, top, hipRel + 0.0, 0.20); R.topG.blazer = g;
    for (const s of [-1, 1]) { const l = mk(new THREE.BoxGeometry(0.04, 0.17, 0.008), dark, s * 0.04, 0.10, chestD + 0.016); l.rotation.z = s * 0.32; g.add(l); }
    g.add(mk(new THREE.BoxGeometry(0.012, 0.012, 0.006), extra, 0.0, hipRel * 0.4 + 0.05, chestD + 0.018)); }
  for (const k in R.topG) place(model, 'Torso', R.topG[k], [0, 0, 0]);

  // ---- parte de baixo: calças por cima das pernas
  R.legsC = [];
  for (const s of ['L', 'R']) {
    const thigh = limbBetween(model, R, 'UpperLeg' + s, 'LowerLeg' + s, 0.088 * (fem ? 1 : 1.05), 0.072, bottom, 0.04, 0.03);
    const shin = limbBetween(model, R, 'LowerLeg' + s, 'Foot' + s, 0.072, 0.061, bottom, 0.03, -0.005);
    const shinSport = limbBetween(model, R, 'LowerLeg' + s, 'Foot' + s, 0.069, 0.057, bottom, 0.03, -0.005);
    // ACDM-103 joelho: esfera da calça no joelho (sem vão de pele entre coxa e canela quando a perna dobra)
    const knee = new THREE.Group(); knee.add(mk(new THREE.SphereGeometry(0.074, 18, 12), bottom, 0, 0, 0)); place(model, 'LowerLeg' + s, knee, [0, 0, 0]);
    const shorts = limbBetween(model, R, 'UpperLeg' + s, 'LowerLeg' + s, 0.090, 0.080, bottom, 0.04, -0.20);
    const pocket = new THREE.Group();
    pocket.add(mk(new THREE.BoxGeometry(0.022, 0.09, 0.07), bottom, (s === 'L' ? 1 : -1) * 0.075, -0.20, 0));
    place(model, 'UpperLeg' + s, pocket, [0, 0, 0]);
    const stripe = limbBetween(model, R, 'LowerLeg' + s, 'Foot' + s, 0.006, 0.006, white, 0.0, -0.03);
    if (stripe) stripe.position.x += (s === 'L' ? 1 : -1) * 0.066;
    // calçados extras
    const shoeG = {};
    const boot = new THREE.Group();
    const shaft = limbBetween(model, R, 'LowerLeg' + s, 'Foot' + s, 0.060, 0.066, shoes, -0.16, -0.02);
    shoeG.bota = shaft;
    const neon = new THREE.Group();
    const sole = mk(new THREE.BoxGeometry(0.10, 0.016, 0.25), glow, 0, -0.035, 0.05); neon.add(sole);
    place(model, 'Foot' + s, neon, [0, 0, 0]);
    shoeG.neon = neon;
    const sand = new THREE.Group(); shoeG.sandalia = sand; // sandália: mostra o pé do modelo, sola fina
    const sd = mk(new THREE.BoxGeometry(0.095, 0.018, 0.25), shoes, 0, -0.045, 0.05); sand.add(sd);
    const strap = mk(new THREE.TorusGeometry(0.046, 0.007, 6, 18, Math.PI), shoes, 0, -0.02, 0.03); strap.rotation.y = Math.PI / 2; sand.add(strap);
    place(model, 'Foot' + s, sand, [0, 0, 0]);
    R.legsC.push({ thigh, shin, shinSport, knee, shorts, pocket, stripe, shoes: shoeG, s });
  }
  // quadril / cós
  const waist = mk(new THREE.CylinderGeometry(0.16, 0.165, 0.14, 26), bottom, 0, 0.02, 0); waist.scale.z = 0.78;
  R.waist = waist; place(model, 'Hips', waist, [0, 0.02, 0]);
  try { skinShells(R); } catch (e) { R.shell = null; }
  if (R.shell) for (const k in R.topG) { const c = R.topG[k].children[0]; if (c) c.userData.av103Body = true; }

  // ---- chapéus (presos à cabeça realista, mesma escala do crânio)
  const S = R.S, HC = R.headC;
  const rAt = (y) => prof(S, y)[0];
  R.headG = {};
  { const g = new THREE.Group(); R.headG.bone = g;
    const dome = mk(new THREE.SphereGeometry(1, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.5), headM, 0, 0.030, -0.004); dome.scale.set(S.hw + 0.016, S.top - 0.030 + 0.026, S.zb + 0.012); g.add(dome);
    const brim = mk(new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), headM, 0, 0.032, S.zf + 0.030); brim.scale.set(0.070, 0.010, 0.060); brim.rotation.x = 0.10; g.add(brim);
    g.add(mk(new THREE.SphereGeometry(0.008, 10, 8), headM, 0, S.top + 0.026, -0.004)); }
  { const g = new THREE.Group(); R.headG.gorro = g;
    const dome = mk(new THREE.SphereGeometry(1, 36, 22, 0, Math.PI * 2, 0, Math.PI * 0.5), headM, 0, 0.034, -0.006); dome.scale.set(S.hw + 0.018, S.top - 0.034 + 0.040, S.zb + 0.016); g.add(dome);
    const band = mk(new THREE.TorusGeometry(S.hw + 0.016, 0.011, 10, 40), headM, 0, 0.040, -0.006); band.rotation.x = Math.PI / 2; band.scale.set(1, (S.zb + 0.014) / (S.hw + 0.016), 1); g.add(band); }
  { const g = new THREE.Group(); R.headG.panama = g;
    const crown = mk(new THREE.CylinderGeometry(0.074, 0.084, 0.085, 36), headM, 0, S.top + 0.002, -0.006); crown.scale.set((S.hw + 0.012) / 0.084, 1, (S.zb + 0.014) / 0.084); g.add(crown);
    const brim = mk(new THREE.CylinderGeometry(0.165, 0.17, 0.008, 44), headM, 0, S.top - 0.040, -0.006); brim.scale.z = 1.08; g.add(brim);
    const band = mk(new THREE.CylinderGeometry(0.0845, 0.0855, 0.018, 36), dark, 0, S.top - 0.028, -0.006); band.scale.set((S.hw + 0.013) / 0.084, 1, (S.zb + 0.015) / 0.084); g.add(band); }
  { const g = new THREE.Group(); R.headG.tiara = g;
    const rr = S.hw + 0.012; const t = mk(new THREE.TorusGeometry(rr, 0.0055, 8, 48, Math.PI), headM, 0, S.y0, 0.010); t.scale.y = (S.top - S.y0 + 0.017) / rr; t.rotation.x = -0.32; g.add(t); }
  for (const k in R.headG) { const g = R.headG[k]; g.userData.av597 = true; g.traverse(o => { o.userData.av597 = true; }); HC.add(g); }

  // ---- óculos (alinhados à frente dos olhos)
  R.glassesG = {};
  const ey = S.eyeY + 0.0005, ez = S.eyeZ + 0.020, bridgeZ = faceZ(S, 0, S.eyeY) + 0.006;
  const templeX = rAt(S.eyeY) + 0.004;
  const temples = (g, m, th) => { for (const s of [-1, 1]) { const tz0 = ez - 0.004, tz1 = -0.012; const L = tz0 - tz1; const b = mk(new THREE.BoxGeometry(th, th * 1.3, L), m, s * templeX, ey + 0.004, (tz0 + tz1) / 2); g.add(b); const hinge = mk(new THREE.BoxGeometry(Math.abs(templeX - (S.eyeX + 0.024)) + 0.004, th * 1.3, th * 1.3), m, s * (templeX + S.eyeX + 0.024) / 2, ey + 0.004, tz0); g.add(hinge); } };
  { const g = new THREE.Group(); R.glassesG.sol = g;
    for (const s of [-1, 1]) { const l = mk(new THREE.SphereGeometry(1, 24, 12), lens, s * (S.eyeX + 0.001), ey, ez); l.scale.set(0.024, 0.017, 0.004); g.add(l);
      const rim = mk(new THREE.TorusGeometry(0.0235, 0.0022, 6, 32), glasses, s * (S.eyeX + 0.001), ey, ez); rim.scale.y = 0.74; g.add(rim); }
    g.add(mk(new THREE.BoxGeometry(2 * S.eyeX - 0.046, 0.0032, 0.0032), glasses, 0, ey + 0.004, bridgeZ + 0.004));
    temples(g, glasses, 0.0032); }
  { const g = new THREE.Group(); R.glassesG.visor = g;
    const R0 = templeX + 0.006;
    const v = mk(new THREE.CylinderGeometry(R0, R0, 0.030, 48, 1, true, -Math.PI * 0.46, Math.PI * 0.92), lens, 0, ey, 0); v.scale.z = (ez + 0.004) / R0; lens.side = THREE.DoubleSide; g.add(v);
    g.add(mk(new THREE.BoxGeometry(0.10, 0.0026, 0.0026), glow, 0, ey + 0.0125, ez + 0.006)); }
  { const g = new THREE.Group(); R.glassesG.classico = g;
    for (const s of [-1, 1]) { const r = mk(new THREE.TorusGeometry(0.0205, 0.0018, 6, 32), glasses, s * (S.eyeX + 0.001), ey, ez - 0.002); r.scale.y = 0.82; g.add(r);
      const l = mk(new THREE.CircleGeometry(0.020, 28), lens, s * (S.eyeX + 0.001), ey, ez - 0.002); l.scale.y = 0.82; l.material = lens; g.add(l); }
    g.add(mk(new THREE.BoxGeometry(2 * S.eyeX - 0.040, 0.0024, 0.0024), glasses, 0, ey + 0.004, bridgeZ + 0.003));
    temples(g, glasses, 0.0026); }
  for (const k in R.glassesG) { const g = R.glassesG[k]; g.userData.av597 = true; g.traverse(o => { o.userData.av597 = true; }); HC.add(g); }

  // ---- fones (nas orelhas, arco por cima do cabelo)
  { const g = new THREE.Group(); R.fones = g;
    const ex = rAt(S.earY) + 0.014, cy = S.earY, ry = S.top + 0.024 - cy;
    const t = mk(new THREE.TorusGeometry(ex + 0.004, 0.0065, 8, 40, Math.PI), extra, 0, cy, -0.010); t.scale.y = ry / (ex + 0.004); g.add(t);
    for (const s of [-1, 1]) { const c = mk(new THREE.CylinderGeometry(0.026, 0.026, 0.018, 28), extra, s * ex, cy, -0.010); c.rotation.z = Math.PI / 2; g.add(c);
      const pad = mk(new THREE.CylinderGeometry(0.022, 0.022, 0.006, 24), dark, s * (ex - 0.011), cy, -0.010); pad.rotation.z = Math.PI / 2; g.add(pad); }
    g.userData.av597 = true; g.traverse(o => { o.userData.av597 = true; }); HC.add(g); }

  // ---- costas
  R.backG = {};
  const backZ = -(chestD + 0.075);
  { const g = new THREE.Group(); R.backG.mochila = g;
    const body = mk(new THREE.SphereGeometry(1, 24, 18), backM, 0, -0.02, backZ); body.scale.set(0.13, 0.18, 0.065); g.add(body);
    g.add(mk(new THREE.BoxGeometry(0.18, 0.10, 0.02), dark, 0, -0.10, backZ - 0.055));
    for (const s of [-1, 1]) { const st = mk(new THREE.BoxGeometry(0.03, 0.30, 0.014), dark, s * 0.085, 0.0, chestD * 0.55); g.add(st); } }
  { const g = new THREE.Group(); R.backG.solar = g;
    const body = mk(new THREE.BoxGeometry(0.24, 0.36, 0.11), backM, 0, -0.02, backZ); g.add(body);
    g.add(mk(new THREE.BoxGeometry(0.17, 0.22, 0.008), glow, 0, 0.0, backZ - 0.058)); }
  { const g = new THREE.Group(); R.backG.bolsa = g;
    const bag = mk(new THREE.BoxGeometry(0.19, 0.15, 0.07), backM, 0.13, hipRel - 0.02, backZ + 0.02); g.add(bag);
    const st = mk(new THREE.BoxGeometry(0.03, 0.52, 0.01), backM, -0.01, 0.0, backZ + 0.05); st.rotation.z = -0.55; g.add(st);
    const st2 = mk(new THREE.BoxGeometry(0.03, 0.50, 0.01), backM, -0.01, 0.0, chestD * 0.8); st2.rotation.z = -0.55; g.add(st2); }
  for (const k in R.backG) place(model, 'Torso', R.backG[k], [0, 0, 0]);

  // ---- pulso
  R.watch = new THREE.Group();
  { const w = mk(new THREE.TorusGeometry(0.036 * mk2, 0.008, 8, 24), extra); R.watch.add(w);
    R.watch.add(mk(new THREE.BoxGeometry(0.026, 0.006, 0.022), glow, 0, 0.036 * mk2, 0));
    place(model, 'LowerArmL', R.watch, [0, -0.20, 0]);
    // alinhar anel ao antebraço
    orientAlongBone(model, R.watch, 'LowerArmL', 'PalmL'); }
  R.brace = new THREE.Group();
  { R.brace.add(mk(new THREE.TorusGeometry(0.037 * mk2, 0.011, 8, 24), extra));
    place(model, 'LowerArmR', R.brace, [0, -0.19, 0]);
    orientAlongBone(model, R.brace, 'LowerArmR', 'PalmR'); }

  if (R.which === 'maya') buildMayaExtras(model, R, chestD, hipRel, mk2);
  // poder: aura
  R.aura = mk(new THREE.TorusGeometry(0.42, 0.012, 8, 48), glow.clone(), 0, 0.03, 0); R.aura.rotation.x = Math.PI / 2; R.aura.visible = false;
  place(model, 'Hips', R.aura, [0, -0.85, 0]);
}
// ACDM-102: fones de estúdio no pescoço, pingente de nota musical e detalhes turquesa no moletom (malhas próprias, presas aos ossos)
function buildMayaExtras(model, R, chestD, hipRel, mk2) {
  const neon = /neon/i.test(document.title || ''); // Neon Distrito: detalhes turquesa em neon (mais brilho)
  const tq = M('#19d3c5', 0.35, 0.1, { emissive: new THREE.Color(neon ? '#19d3c5' : '#0d8f86'), emissiveIntensity: neon ? 1.1 : 0.35 });
  const phone = M('#23262e', 0.45, 0.3), silver = M('#d9dde3', 0.25, 0.85), padM = M('#15171c', 0.9);
  R.cm.maya = { tq, phone, silver, padM };
  const g = new THREE.Group(); R.maya = g;
  // fones: arco apoiado na nuca e conchas caídas sobre as clavículas
  const arc = mk(new THREE.TorusGeometry(0.078, 0.0085, 10, 40, Math.PI * 1.15), phone, 0, 0.235, -0.012); arc.rotation.x = Math.PI / 2 + 0.35; arc.rotation.z = Math.PI * 0.93; g.add(arc);
  for (const s of [-1, 1]) {
    const cup = mk(new THREE.CylinderGeometry(0.034, 0.034, 0.022, 28), phone, s * 0.072, 0.205, 0.050); cup.rotation.x = Math.PI / 2 - 0.5; cup.rotation.z = s * 0.35; g.add(cup);
    const ring = mk(new THREE.TorusGeometry(0.033, 0.0042, 8, 28), tq, s * 0.072, 0.209, 0.062); ring.rotation.x = -0.5; ring.rotation.y = s * 0.35; g.add(ring);
    const pad = mk(new THREE.CylinderGeometry(0.028, 0.028, 0.008, 24), padM, s * 0.072, 0.196, 0.040); pad.rotation.x = Math.PI / 2 - 0.5; pad.rotation.z = s * 0.35; g.add(pad);
  }
  // cordão e pingente de nota musical (colcheia)
  for (const s of [-1, 1]) { const c = mk(new THREE.CylinderGeometry(0.0016, 0.0016, 0.105, 6), silver, s * 0.030, 0.168, chestD + 0.020); c.rotation.z = s * 0.42; c.rotation.x = -0.22; g.add(c); }
  const note = new THREE.Group(); note.position.set(0.0, 0.112, chestD + 0.034); g.add(note);
  const head = mk(new THREE.SphereGeometry(0.0105, 16, 12), silver, -0.006, -0.010, 0); head.scale.set(1.25, 0.9, 0.55); head.rotation.z = 0.4; note.add(head);
  note.add(mk(new THREE.BoxGeometry(0.0032, 0.036, 0.004), silver, 0.0055, 0.008, 0));
  const flag = mk(new THREE.BoxGeometry(0.014, 0.004, 0.004), silver, 0.011, 0.024, 0); flag.rotation.z = -0.6; note.add(flag);
  // detalhes turquesa do moletom: zíper, cordões do capuz e acabamento do bolso
  g.add(mk(new THREE.BoxGeometry(0.010, 0.30, 0.006), tq, 0, hipRel * 0.5 + 0.09, chestD + 0.026));
  for (const s of [-1, 1]) g.add(mk(new THREE.CylinderGeometry(0.0038, 0.0038, 0.11, 8), tq, s * 0.034, 0.12, chestD + 0.030));
  g.add(mk(new THREE.BoxGeometry(0.15, 0.008, 0.014), tq, 0, hipRel + 0.142, chestD + 0.030));
  for (const s of [-1, 1]) g.add(mk(new THREE.BoxGeometry(0.008, 0.012, 0.32), tq, s * 0.178 * mk2, 0.19, -0.01)); // costura turquesa nos ombros
  g.traverse(o => { o.userData.av597 = true; });
  place(model, 'Torso', g, [0, 0, 0]);
  // punhos turquesa nas mangas longas
  R.mayaCuffs = [];
  for (const s of ['L', 'R']) {
    const c = new THREE.Group(); c.add(mk(new THREE.TorusGeometry(0.044 * mk2, 0.009, 8, 24), tq));
    place(model, 'LowerArm' + s, c, [0, -0.215, 0]); orientAlongBone(model, c, 'LowerArm' + s, 'Palm' + s); R.mayaCuffs.push(c);
  }
}
function orientAlongBone(model, obj, boneName, nextName) {
  const a = boneOf(model, boneName), b = boneOf(model, nextName); if (!a || !b) return;
  const pa = a.getWorldPosition(new THREE.Vector3()), pb = b.getWorldPosition(new THREE.Vector3());
  const dir = pb.sub(pa).normalize();
  const mq = model.getWorldQuaternion(new THREE.Quaternion());
  dir.applyQuaternion(mq.invert());
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
  obj.quaternion.copy(q);
}

function applyReal(R, P) {
  if (!R) return;
  const S = R.S, fem = R.fem;
  const skinHex = hexOf(SKINS, P.skin);
  R.skinMat.color.set(skinHex);
  if (R.lidMat) R.lidMat.color.set(skinHex).multiplyScalar(0.86);
  for (const m of (R.body.Skin || [])) { m.color.set(skinHex); m.roughness = 0.55; }
  R.irisMat.color.set(hexOf(EYES, P.eyes));
  const hairHex = hexOf(HAIR_COLORS, P.hairColor);
  const bright = ['loiro', 'platinado', 'azul', 'rosa', 'roxo', 'verdeagua', 'dourado'].includes(P.hairColor);
  const skinC = hexRGB(skinHex);
  const lipRGB = fem ? mixRGB(skinC, [192, 64, 90], 0.52) : mixRGB(skinC, [150, 76, 72], 0.40);
  const lipHex = '#' + lipRGB.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const f = P.face;
  const key = [skinHex, hairHex, P.detail, f, fem ? 1 : 0].join('|');
  if (R.faceKey !== key) {
    R.faceKey = key;
    const t = faceTexture(S, { skin: skinHex, hair: hairHex, lip: lipHex, detail: P.detail, face: f, fem, hairBright: bright });
    if (R.faceTex) R.faceTex.dispose();
    R.faceTex = t; R.faceMat.map = t; R.faceMat.needsUpdate = true;
    if (R.beardTex) { R.beardTex.dispose(); R.beardTex = null; }
    if (BEARDS.includes(P.detail)) { R.beardTex = beardTexture(S, P.detail, hairHex, bright); R.beardMat.map = R.beardTex; R.beardMat.needsUpdate = true; }
  }
  R.beard.visible = BEARDS.includes(P.detail);
  R.lashMat.color.set('#120c0a');
  R.stubbleMat.color.set(hairHex).multiplyScalar(0.85);
  R.hairMat.color.set(hairHex);
  const [eUp, eLo] = lidOpen(f);
  for (const e of R.eyes) { e.up.rotation.x = -eUp; e.lash.rotation.x = -eUp; e.lo.rotation.x = -eLo; }
  if (!R.irisMat.emissive) R.irisMat.emissive = new THREE.Color();
  R.irisMat.emissive.copy(f === 'futurista' ? R.irisMat.color : new THREE.Color(0x000000));
  R.irisMat.emissiveIntensity = f === 'futurista' ? 0.8 : 0;
  for (const k in R.hairG) R.hairG[k].visible = P.hair === k;
  // chapéu esconde parte do cabelo volumoso: mantém
  R.cm.head.color.set(hexOf(ACC_COLORS, P.headColor));
  for (const k in R.headG) R.headG[k].visible = P.head === k;
  R.cm.glasses.color.set(hexOf(ACC_COLORS, P.glassesColor));
  R.cm.lens.color.set(P.glasses === 'visor' ? hexOf(ACC_COLORS, P.glassesColor) : '#15171c');
  for (const k in R.glassesG) R.glassesG[k].visible = P.glasses === k;
  // cima: corpo glTF pintado com a cor da roupa
  const topHex = hexOf(CLOTH_COLORS, P.topColor);
  R.cm.top.color.set(topHex);
  for (const m of (R.body.Shirt || [])) { m.color.set(topHex); m.roughness = 0.84; m.map = _clothTex; m.needsUpdate = true; }
  for (const k in R.topG) R.topG[k].visible = P.top === k;
  const longSleeve = P.top === 'jaqueta' || P.top === 'moletom' || P.top === 'blazer';
  const shortSleeve = P.top === 'camiseta' || P.top === 'colete';
  const SH = R.shell;
  for (const o of R.sleeves.short) o.visible = !SH && shortSleeve;
  for (const o of R.sleeves.long) o.visible = !SH && longSleeve;
  for (const o of R.sleeves.fore) o.visible = !SH && longSleeve;
  if (SH) for (const k in R.topG) { const c = R.topG[k].children[0]; if (c && c.userData.av103Body) c.visible = false; }
  // baixo
  const botHex = hexOf(CLOTH_COLORS, P.bottomColor);
  R.cm.bottom.color.set(botHex);
  const shorts = P.bottom === 'shorts';
  for (const m of (R.body.Pants || [])) { m.color.set(shorts ? botHex : botHex); m.roughness = 0.88; }
  for (const l of R.legsC) {
    if (l.thigh) l.thigh.visible = !SH && !shorts;
    if (l.shorts) l.shorts.visible = !SH && shorts;
    if (l.shin) l.shin.visible = !SH && (P.bottom === 'jeans' || P.bottom === 'cargo');
    if (l.shinSport) l.shinSport.visible = !SH && P.bottom === 'esportiva';
    if (l.knee) l.knee.visible = !SH && P.bottom !== 'shorts';
    if (l.pocket) l.pocket.visible = P.bottom === 'cargo';
    if (l.stripe) l.stripe.visible = P.bottom === 'esportiva';
    if (l.shoes.bota) l.shoes.bota.visible = P.shoes === 'bota';
    if (l.shoes.neon) l.shoes.neon.visible = P.shoes === 'neon';
    if (l.shoes.sandalia) l.shoes.sandalia.visible = P.shoes === 'sandalia';
  }
  if (R.waist) R.waist.visible = !SH && !shorts;
  if (SH) {
    const topSet = longSleeve ? ['T', 'UA', 'LA'] : (shortSleeve ? ['T', 'UA'] : null);
    SH.topLong.visible = longSleeve; SH.topShort.visible = shortSleeve && !longSleeve;
    SH.pants.visible = !shorts; SH.shorts.visible = shorts;
    maskBody(R, [topSet, shorts ? ['H'] : ['H', 'UL']].filter(Boolean));
    for (const k in R.topG) R.topG[k].visible = false; // detalhes rígidos (zíper, lapela, bolso) flutuavam fora da casca
    for (const l of R.legsC) { if (l.stripe) l.stripe.visible = false; if (l.pocket) l.pocket.visible = false; }
  }
  const shoeHex = hexOf(CLOTH_COLORS, P.shoesColor);
  R.cm.shoes.color.set(shoeHex);
  for (const m of (R.body.Shoes || [])) { m.color.set(P.shoes === 'sandalia' ? skinHex : shoeHex); m.roughness = 0.5; }
  for (const m of (R.body.Socks || [])) { m.color.set(shoeHex); }
  R.cm.back.color.set(hexOf(ACC_COLORS, P.backColor));
  for (const k in R.backG) R.backG[k].visible = P.back === k;
  R.cm.extra.color.set(hexOf(ACC_COLORS, P.extraColor));
  R.fones.visible = P.extra === 'fones';
  R.watch.visible = P.extra === 'relogio';
  R.brace.visible = P.extra === 'bracelete';
  R.aura.visible = P.power && P.power !== 'nenhum';
  const pw = POWERS.find(p => p.id === P.power);
  if (pw) { const col = { velocidade: '#ffd23f', pulo: '#ff7a3d', escudo: '#4fd1ff', impulso: '#b8f2ff', voo: '#ffe08a', levitar: '#c9a0ff', onda: '#ffb347' }[pw.id] || '#29c8d6'; R.aura.material.color.set(col); R.aura.material.emissive.set(col); }
}

function G_inVehicle(G) { return !!(G.player && G.player.vehicle); }
