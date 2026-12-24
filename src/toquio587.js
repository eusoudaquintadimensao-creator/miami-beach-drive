// t587 (ACDM-79): Distrito Tóquio — quarteirão japonês 3D no Centro (x -660..-540, z -150..0, entre a Rua 1 Centro e a Rua 2 Norte Centro).
// Estudo de local: quarteirão de torres sem uso por outros módulos (vida, prédios da rota do ônibus, Mega Garagem, parque, Arena, Ilha Off-Road
// e pistas ficam fora); o world.js só deixa de desenhar as torres dele (mesmos sorteios, cidade idêntica). Referências: Shibuya (faixa diagonal),
// Shinjuku/Omoide Yokocho (beco de lanternas), Asakusa/Nakamise (portal, rua de lojas, santuário) e Akihabara (fliperama e neon vertical).
// Tudo original: nomes, letreiros, kanjis e armaduras são criação própria (sem marcas). Portal Torii, placas bilíngues, mapa, lanternas chōchin,
// nobori, noren, fios de luz, cerejeiras com pétalas, máquinas de venda, santuário com sino, jardim zen com tsukubai e carpas, pagode,
// 4 lojas entráveis mobiliadas, moradores de yukata e roupa urbana, 12 relíquias secretas, Armadura Samurai e Armadura Shinobi equipáveis.
// Carregado SOMENTE depois de Jogar via src/t483.js (0 KB inicial). DOM só com textContent (sem innerHTML), sem eval, sem rede.
import * as THREE from 'three';
import { addBox, addCircle, surfaceY, HOOKS } from './world.js';
import { attach, limbTube } from './heroes.js';
import { partGeos, poseFor, bodyMat } from './people.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// ---------------------------------------------------------------- local
export const TQ = { x0: -649, x1: -551, z0: -139, z1: -11, cx: -600, cz: -75, mx: -600, mw: 6, az: -75, aw: 3 }; // rua principal x -606..-594; beco z -78..-72
export const GATE = { x: -600, z: -12.5 }; // portal Torii voltado para a Rua 1 Centro (z = 0)
const inTQ = (x, z, m = 0) => x > TQ.x0 - m && x < TQ.x1 + m && z > TQ.z0 - m && z < TQ.z1 + m;

const THEMES = {
  solara: { nome: 'Distrito Tóquio', jp: '東京地区', sub: 'Rua Sakura · 桜通り', accent: '#ff5d73', accent2: '#ffd36b', neon: false,
    tower: [0xc9c1b4, 0x9aa0a6, 0xd8d0c4, 0x8a8580, 0xbfb3a3, 0xa9b1b8, 0xe3dccf], plaster: 0xefe8da, wood: 0x4a2f22, wood2: 0x5d3b2a, roof: 0x3d434c, torii: 0xd2381e,
    lant: [0xff3b2e, 0xff5a3a, 0xfff1d6, 0xff3b2e, 0xffd36b], bulb: 0xffd9a0, neonCols: ['#ff3b5c', '#ffd23f', '#3ee8ff', '#ff8a2a', '#a66bff', '#4dff9a'], sky: '#1b2030' },
  neon: { nome: 'Distrito Tóquio 2088', jp: '東京地区 2088', sub: 'Rua Sakura · 桜通り 2088', accent: '#29f0ff', accent2: '#ff3fa8', neon: true,
    tower: [0x2a2e3c, 0x343a4c, 0x23262f, 0x3a3046, 0x2d3842, 0x1f2430, 0x433a52], plaster: 0xcfd6e6, wood: 0x2b1f2a, wood2: 0x3a2836, roof: 0x22262f, torii: 0xff2e63,
    lant: [0xff2e63, 0x29f0ff, 0xff3fa8, 0xb45cff, 0xfff1d6], bulb: 0x9ff8ff, neonCols: ['#29f0ff', '#ff3fa8', '#b45cff', '#45ff9a', '#fff15a', '#ff9a3c'], sky: '#0a0f2c' },
};

// lojas entráveis: porta na fachada da Rua Sakura
export const SHOPS = [
  { id: 'lamen', nome: 'Lámen Lua Cheia', jp: '満月ラーメン', tipo: 'Casa de Lámen & Izakaya', icon: '🍜', x0: -622, x1: -606, z0: -50, z1: -36, door: 'E', dz: -43, floor: 'wood', wall: 0x7a4a30 },
  { id: 'cha', nome: 'Casa de Chá Folha de Jade', jp: '翠葉茶房', tipo: 'Matcha & Wagashi', icon: '🍵', x0: -594, x1: -578, z0: -50, z1: -36, door: 'W', dz: -43, floor: 'tatami', wall: 0xe9dfc8 },
  { id: 'dojo', nome: 'Dojô Vento Sereno', jp: '風静道場', tipo: 'Dojô & Armaduras Tradicionais', icon: '⛩️', x0: -626, x1: -606, z0: -120, z1: -100, door: 'E', dz: -110, floor: 'tatami', wall: 0xe9dfc8 },
  { id: 'arcade', nome: 'Fliperama Pixel Sakura', jp: 'ピクセル桜', tipo: 'Fliperama & Eletrônicos', icon: '🕹️', x0: -594, x1: -578, z0: -118, z1: -102, door: 'W', dz: -110, floor: 'arcade', wall: 0x1c1a2e },
];
const SHOP_BY = Object.fromEntries(SHOPS.map(s => [s.id, s]));
const inShop = (s, x, z, m = 0) => x > s.x0 + 0.3 - m && x < s.x1 - 0.3 + m && z > s.z0 + 0.3 - m && z < s.z1 - 0.3 + m;

// relíquias secretas (12)
export const RELICS = [
  { id: 'shinobi1', nome: 'Pergaminho Shinobi I', tipo: 'pergaminho', x: -646.2, z: -77.1, $: 60, dica: 'no fim oeste do beco das lanternas' },
  { id: 'shinobi2', nome: 'Pergaminho Shinobi II', tipo: 'pergaminho', x: -554.6, z: -118.5, $: 60, dica: 'atrás do pagode do jardim' },
  { id: 'shinobi3', nome: 'Pergaminho Shinobi III', tipo: 'pergaminho', x: -579.6, z: -116.6, $: 60, dica: 'no canto do fliperama, atrás da máquina de pelúcias' },
  { id: 'lanterna1', nome: 'Lanterna Dourada I', tipo: 'lanterna', x: -603.6, z: -136.2, $: 80, dica: 'aos pés do portal norte' },
  { id: 'lanterna2', nome: 'Lanterna Dourada II', tipo: 'lanterna', x: -620.6, z: -48.6, $: 80, dica: 'na cozinha do lámen' },
  { id: 'lanterna3', nome: 'Lanterna Dourada III', tipo: 'lanterna', x: -553.4, z: -73.6, $: 80, dica: 'no arco leste do beco das lanternas' },
  { id: 'sino1', nome: 'Sino do Santuário', tipo: 'sino', x: -564.8, z: -127.4, $: 40, dica: 'em frente ao santuário' },
  { id: 'sino2', nome: 'Sino da Fonte', tipo: 'sino', x: -572.4, z: -84.6, $: 40, dica: 'ao lado da fonte tsukubai' },
  { id: 'leque', nome: 'Leque Sakura', tipo: 'leque', x: -579.4, z: -48.8, $: 50, dica: 'no canto da casa de chá, perto do cardápio' },
  { id: 'daruma', nome: 'Amuleto Daruma', tipo: 'daruma', x: -624.6, z: -103.2, $: 50, dica: 'na estante do dojô' },
  { id: 'ficha', nome: 'Ficha de Ouro do Fliperama', tipo: 'ficha', x: -583.6, z: -103.6, $: 50, dica: 'entre os gabinetes do fliperama' },
  { id: 'koi', nome: 'Carpa Koi de Jade', tipo: 'koi', x: -569.2, z: -92.4, $: 50, dica: 'na beira do lago das carpas' },
];
const RELIC_IDS = new Set(RELICS.map(r => r.id));
export const ARMORS = {
  samurai: { id: 'samurai', nome: 'Armadura Samurai Aurora', icon: '🏯', precisa: ['lanterna1', 'lanterna2', 'lanterna3'], requisito: '3 Lanternas Douradas',
    efeito: 'corrida +15%, pulo +20%, fôlego (gasta metade da energia) e anel dourado ao pular', speed: 1.15, jump: 1.2 },
  ninja: { id: 'ninja', nome: 'Armadura Shinobi Noturna', icon: '🥷', precisa: ['shinobi1', 'shinobi2', 'shinobi3'], requisito: '3 Pergaminhos Shinobi',
    efeito: 'corrida +32%, pulo ágil +35% e nuvem de fumaça ao pular', speed: 1.32, jump: 1.35 },
};

// ---------------------------------------------------------------- construtor de malhas (posição, normal, cor e uv numa só geometria)
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _n3 = new THREE.Matrix3(), _c = new THREE.Color();
class GB {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }
  get count() { return this.p.length / 3; }
  add(geo, x, y, z, col, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo; geo !== g && geo.dispose();
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0); _q.setFromEuler(_e); _v.set(x, y, z); _s.set(1, 1, 1); _m4.compose(_v, _q, _s); _n3.getNormalMatrix(_m4);
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; _c.set(col);
    const cv = o.shade || 1;
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(_m4); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, i).applyMatrix3(_n3).normalize(); this.n.push(_v.x, _v.y, _v.z);
      const k = o.grad ? (1 - o.grad * (1 - (P.getY(i) + 0.5))) : 1;
      this.c.push(_c.r * cv * k, _c.g * cv * k, _c.b * cv * k);
      if (o.uv) { const r = o.uv(U ? U.getX(i) : 0, U ? U.getY(i) : 0, i, P.getX(i), P.getY(i), P.getZ(i)); this.u.push(r[0], r[1]); } else this.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
    }
    g.dispose(); return this;
  }
  box(x, y, z, w, h, d, col, o) { return this.add(new THREE.BoxGeometry(w, h, d), x, y, z, col, o); }
  cyl(x, y, z, rt, rb, h, seg, col, o) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), x, y, z, col, o); }
  sph(x, y, z, r, col, o = {}) { const g = new THREE.SphereGeometry(r, o.ws || 10, o.hs || 7); if (o.sc) g.scale(o.sc[0], o.sc[1], o.sc[2]); return this.add(g, x, y, z, col, o); }
  quad(a, b, c, d, col, uv) { // a,b,c,d anti-horário visto da frente
    const e1 = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), e2 = new THREE.Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2]), n = e1.cross(e2).normalize(); _c.set(col);
    const U = uv || [0, 0, 1, 1], V = [[a, U[0], U[1]], [b, U[2], U[1]], [c, U[2], U[3]], [a, U[0], U[1]], [c, U[2], U[3]], [d, U[0], U[3]]];
    for (const [p, u, v] of V) { this.p.push(p[0], p[1], p[2]); this.n.push(n.x, n.y, n.z); this.c.push(_c.r, _c.g, _c.b); this.u.push(u, v); }
    return this;
  }
  // placa vertical voltada para (fx, fz), centro (x, y, z), largura w e altura h
  panel(x, y, z, w, h, fx, fz, col, uv, off = 0) {
    const rx = fz, rz = -fx, hw = w / 2, hh = h / 2; x += fx * off; z += fz * off;
    return this.quad([x - rx * hw, y - hh, z - rz * hw], [x + rx * hw, y - hh, z + rz * hw], [x + rx * hw, y + hh, z + rz * hw], [x - rx * hw, y + hh, z - rz * hw], col, uv);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.computeBoundingSphere(); return g;
  }
}

function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } return t;
}
const JPF = '"Hiragino Sans","Noto Sans CJK JP","Noto Sans JP","Yu Gothic","Meiryo",sans-serif';
function vText(g, txt, x, y, size, col, glow) { // texto vertical (um caractere por linha)
  g.save(); g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 ' + size + 'px ' + JPF; if (glow) { g.shadowColor = glow; g.shadowBlur = size * 0.35; }
  [...txt].forEach((ch, i) => g.fillText(ch, x, y + i * size * 1.08)); g.restore();
}

// ================================================================ classe principal
export class Toquio587 {
  constructor(G) {
    this.G = G;
    this.isNeon = !!(G.isNeon || (typeof document !== 'undefined' && /neon/i.test(document.title)));
    this.TH = this.isNeon ? THEMES.neon : THEMES.solara;
    this.low = !!(G.Q && G.Q.level === 'low');
    this.GY = surfaceY(TQ.cx, TQ.cz);
    this.built = false; this.meshes = []; this.boxes = []; this.stats = { colliders: 0 };
    this.root = new THREE.Group(); this.root.name = 'toquio587'; this.root.visible = false;
    this.interior = {}; this.npcs = []; this.relicObjs = []; this.buff = { t: 0, k: 1, nome: '' }; this.zone = null; this.shopIn = null;
    this.armor = null; this._armNodes = []; this._armModel = null; this._smoke = []; this.fx = { smoke: 0, rings: 0 };
    this._loadSave();
    this._gen = this._build();
    this._hookPlayer();
    this._hookPhone();
    G.toquio587 = this;
  }

  // ---------------------------------------------------------------- progresso salvo (validado por lista branca)
  _loadSave() {
    const sv = this.G.save; let d = sv && sv.toquio587;
    if (!d || typeof d !== 'object' || Array.isArray(d)) d = {};
    const f = Array.isArray(d.f) ? [...new Set(d.f.filter(x => typeof x === 'string' && RELIC_IDS.has(x)))] : [];
    const arm = d.arm === 'samurai' || d.arm === 'ninja' ? d.arm : null;
    this.data = { f, arm, done: !!d.done && f.length === RELICS.length, v: Number.isFinite(d.v) ? clamp(d.v | 0, 0, 1e6) : 0, food: Number.isFinite(d.food) ? clamp(d.food | 0, 0, 1e6) : 0 };
    if (this.data.arm && !this.unlocked(this.data.arm)) this.data.arm = null;
    if (sv) sv.toquio587 = this.data;
  }
  _persist() { const G = this.G; if (G.save) G.save.toquio587 = this.data; try { G.persist && G.persist(); } catch (e) { } }
  found(id) { return this.data.f.includes(id); }
  unlocked(id) { const A = ARMORS[id]; return !!A && A.precisa.every(r => this.data.f.includes(r)); }

  // ---------------------------------------------------------------- construção progressiva (sem travar quadros)
  *_build() {
    const G = this.G, T = this.TH;
    this._mats(); yield;
    this._ground(); yield;
    this._buildings(); yield;
    for (const s of SHOPS) { this._shop(s); yield; }
    this._torii(); yield;
    this._signsAndBanners(); yield;
    this._lanterns(); yield;
    this._sakura(); yield;
    this._vending(); yield;
    this._garden(); yield;
    this._crossings(); yield;
    this._npcsBuild(); yield;
    this._relicsBuild(); yield;
    this._mannequins(); yield;
    this._smokeBuild();
    G.scene.add(this.root);
    HOOKS.map.push((g, X, Z) => this._drawMap(g, X, Z));
    this.built = true;
  }
  buildAll() { let n = 0; while (!this.built && n++ < 200) this._gen.next(); return this.built; }

  _mats() {
    const T = this.TH, neon = this.isNeon;
    // janelas (fachada) e brilho noturno
    const winDraw = (lit) => (g, w, h) => {
      g.fillStyle = lit ? '#000' : '#cfc8bc'; g.fillRect(0, 0, w, h);
      const R = rng(lit ? 11 : 7);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const x = i * 64 + 8, y = j * 64 + 14; const on = R() < (neon ? 0.62 : 0.5);
        if (lit) { g.fillStyle = on ? (R() < 0.3 ? (neon ? '#7ff6ff' : '#ffe1a6') : (neon ? '#ff8ad8' : '#ffc77a')) : '#000'; g.fillRect(x + 2, y + 2, 40, 36); }
        else { g.fillStyle = '#3a3f46'; g.fillRect(x - 2, y - 2, 48, 44); g.fillStyle = on ? '#e9c98f' : '#5d6b78'; g.fillRect(x + 2, y + 2, 40, 36); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + 2, y + 2, 40, 6); g.fillStyle = '#2b2f35'; g.fillRect(x + 21, y + 2, 2, 36); }
      }
      if (!lit) { g.fillStyle = '#cfc8bc'; g.fillRect(0, 252, 8, 4); }
    };
    const winTex = canvasTex(256, 256, winDraw(false), true), winGlow = canvasTex(256, 256, winDraw(true), true);
    const koshi = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#e8e2d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#3b2519'; for (let x = 0; x < w; x += 10) g.fillRect(x, 0, 6, h); g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8); }, true);
    const shoji = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#f7f1e3'; g.fillRect(0, 0, w, h); g.fillStyle = '#6b4a33'; for (let x = 0; x <= w; x += 32) g.fillRect(x - 2, 0, 4, h); for (let y = 0; y <= h; y += 32) g.fillRect(0, y - 2, w, 4); }, true);
    const tatami = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#b9b277'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 3) { g.fillStyle = y % 6 ? 'rgba(90,85,40,.18)' : 'rgba(255,255,220,.12)'; g.fillRect(0, y, w, 2); } g.fillStyle = '#2d3b2a'; g.fillRect(0, 0, w, 7); g.fillRect(0, h - 7, w, 7); }, true);
    const pave = canvasTex(256, 256, (g, w, h) => { g.fillStyle = neon ? '#2c2f38' : '#8f8a82'; g.fillRect(0, 0, w, h); const R = rng(5); for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { const o = j % 2 ? 32 : 0; const s = 0.85 + R() * 0.25; g.fillStyle = neon ? 'rgb(' + (48 * s | 0) + ',' + (52 * s | 0) + ',' + (64 * s | 0) + ')' : 'rgb(' + (170 * s | 0) + ',' + (162 * s | 0) + ',' + (150 * s | 0) + ')'; g.fillRect(i * 64 + o + 2, j * 32 + 2, 60, 28); } }, true);
    const gravel = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d9d3c4'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,110,95,.45)'; g.lineWidth = 2; for (let y = 6; y < h; y += 12) { g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x / 40) * 3); g.stroke(); } }, true);
    const wood = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#8a5a3a'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = y % 32 ? '#7a4d31' : '#94643f'; g.fillRect(0, y, w, 15); g.fillStyle = 'rgba(40,20,10,.35)'; g.fillRect(0, y + 15, w, 1); } }, true);
    const M = this.M = {
      facade: new THREE.MeshStandardMaterial({ map: winTex, vertexColors: true, roughness: 0.82, emissive: 0xffffff, emissiveMap: winGlow, emissiveIntensity: 0.2 }),
      plain: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }),
      gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.25 }),
      roof: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.18, side: THREE.DoubleSide }),
      koshi: new THREE.MeshStandardMaterial({ map: koshi, vertexColors: true, roughness: 0.8, emissive: neon ? 0x221018 : 0x2a1608, emissiveMap: koshi, emissiveIntensity: 0.25 }),
      shoji: new THREE.MeshStandardMaterial({ map: shoji, vertexColors: true, roughness: 0.9, emissive: 0xffe9c2, emissiveMap: shoji, emissiveIntensity: 0.22 }),
      tatami: new THREE.MeshStandardMaterial({ map: tatami, vertexColors: true, roughness: 0.92, emissive: 0x2a2410, emissiveIntensity: 0.35 }),
      woodF: new THREE.MeshStandardMaterial({ map: wood, vertexColors: true, roughness: 0.6, emissive: 0x24140a, emissiveIntensity: 0.4 }),
      pave: new THREE.MeshStandardMaterial({ map: pave, vertexColors: true, roughness: 0.88 }),
      gravel: new THREE.MeshStandardMaterial({ map: gravel, vertexColors: true, roughness: 0.95 }),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
      water: new THREE.MeshStandardMaterial({ color: neon ? 0x1a4a6a : 0x2f6f7a, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.82 }),
      inner: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, emissive: 0xffe2b8, emissiveIntensity: 0.12 }),
    };
    this._signTex(); this._bannerTex(); this._boardTex();
  }

  _signTex() { // atlas de 8 letreiros verticais luminosos (128x512 cada) — textos originais
    const T = this.TH, L = [['桜通り', 'SAKURA'], ['東京横丁', 'BECO'], ['満月', 'LÁMEN'], ['茶房', 'CHÁ'], ['道場', 'DOJÔ'], ['電気街', 'PIXEL'], ['焼き鳥', 'ESPETOS'], ['居酒屋', 'IZAKAYA']];
    this.signTex = canvasTex(1024, 512, (g) => {
      L.forEach(([jp, pt], i) => {
        const x = i * 128, c = T.neonCols[i % T.neonCols.length];
        g.fillStyle = this.isNeon ? '#07070f' : (i % 2 ? '#1b1b22' : '#7a1010'); g.fillRect(x, 0, 128, 512);
        g.strokeStyle = c; g.lineWidth = 8; g.strokeRect(x + 8, 8, 112, 496);
        vText(g, jp, x + 64, 80, jp.length > 3 ? 86 : 100, '#fff8ec', c);
        g.save(); g.fillStyle = c; g.font = '800 22px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText(pt, x + 64, 488); g.restore();
      });
    });
    this.M.sign = new THREE.MeshBasicMaterial({ map: this.signTex, toneMapped: false, side: THREE.DoubleSide });
  }
  _bannerTex() { // nobori (4) + noren (4) + placas das lojas (4)
    const T = this.TH;
    this.banTex = canvasTex(1024, 1024, (g) => {
      const nob = [['らーめん', '#f4efe4', '#b3121b'], ['抹茶', '#2f6b3a', '#f6f1df'], ['祭', '#1d2f6b', '#ffd36b'], ['桜まつり', '#ffd6e4', '#b3123d']];
      nob.forEach(([t, bg, fg], i) => { const x = i * 128; g.fillStyle = bg; g.fillRect(x, 0, 128, 512); g.fillStyle = fg; g.fillRect(x, 0, 128, 22); g.fillRect(x + 6, 30, 10, 470); vText(g, t, x + 70, 90, t.length > 3 ? 84 : 100, fg); });
      const nor = [['満月', '#1e2a4a', '#fff6e0'], ['茶', '#355e3b', '#f6f1df'], ['道場', '#4a1f1f', '#f6ead8'], ['遊', '#3d1c5e', '#ffd6f4']];
      nor.forEach(([t, bg, fg], i) => { const x = 512 + (i % 2) * 256, y = (i >> 1) * 256; g.fillStyle = bg; g.fillRect(x, y, 256, 256); g.fillStyle = 'rgba(0,0,0,.35)'; for (const sx of [85, 170]) g.fillRect(x + sx - 2, y + 40, 4, 216); g.fillStyle = fg; g.font = '900 120px ' + JPF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t.length > 1 ? t[0] : t, x + 128 - (t.length > 1 ? 50 : 0), y + 140); if (t.length > 1) g.fillText(t[1], x + 178, y + 140); });
      SHOPS.forEach((s, i) => { const y = 512 + i * 128; g.fillStyle = i === 3 ? '#160f2a' : '#2a1a10'; g.fillRect(0, y, 1024, 128); g.strokeStyle = i === 3 ? '#ff5bd6' : '#d8a34a'; g.lineWidth = 6; g.strokeRect(6, y + 6, 1012, 116);
        g.fillStyle = i === 3 ? '#7ff6ff' : '#ffe8b8'; g.font = '900 64px ' + JPF; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(s.jp, 30, y + 66);
        g.fillStyle = '#ffffff'; g.font = '800 44px system-ui,sans-serif'; g.textAlign = 'right'; g.fillText(s.icon + ' ' + s.nome, 1000, y + 66); });
    });
    this.M.banner = new THREE.MeshStandardMaterial({ map: this.banTex, side: THREE.DoubleSide, roughness: 0.9, emissive: 0xffffff, emissiveMap: this.banTex, emissiveIntensity: 0.18 });
    this.M.bannerGlow = new THREE.MeshBasicMaterial({ map: this.banTex, toneMapped: false });
  }
  _boardTex() { // placa do portal + mapa bilíngue + cardápios + telas do fliperama + biombo + pergaminho
    const T = this.TH;
    this.boardTex = canvasTex(1024, 1024, (g) => {
      // [0,0,1024,256] placa do portal
      g.fillStyle = '#121212'; g.fillRect(0, 0, 1024, 256); g.strokeStyle = '#d8a34a'; g.lineWidth = 10; g.strokeRect(8, 8, 1008, 240);
      g.fillStyle = '#ffd36b'; g.font = '900 108px ' + JPF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(T.jp, 512, 92);
      g.fillStyle = '#ffffff'; g.font = '900 64px system-ui,sans-serif'; g.fillText(T.nome.toUpperCase(), 512, 196);
      // [0,256,512,768] mapa do quarteirão
      const ox = 0, oy = 256; g.fillStyle = '#f4ecd8'; g.fillRect(ox, oy, 512, 512); g.strokeStyle = '#2a1a10'; g.lineWidth = 8; g.strokeRect(ox + 4, oy + 4, 504, 504);
      g.fillStyle = '#2a1a10'; g.font = '900 34px ' + JPF; g.textAlign = 'center'; g.fillText('案内図 · MAPA', ox + 256, oy + 40);
      const mx = (x) => ox + 40 + (x - TQ.x0) / (TQ.x1 - TQ.x0) * 432, mz = (z) => oy + 470 - (z - TQ.z0) / (TQ.z1 - TQ.z0) * 400;
      g.fillStyle = '#bdb4a2'; g.fillRect(mx(-606), mz(-11), mx(-594) - mx(-606), mz(-139) - mz(-11)); g.fillRect(mx(-649), mz(-72), mx(-551) - mx(-649), mz(-78) - mz(-72));
      g.fillStyle = '#9cc58a'; g.fillRect(mx(-576), mz(-80), mx(-552) - mx(-576), mz(-137) - mz(-80));
      const cols = ['#c0392b', '#3c8d4f', '#7a3b1a', '#6b3fa0'];
      SHOPS.forEach((s, i) => { g.fillStyle = cols[i]; g.fillRect(mx(s.x0), mz(s.z1), mx(s.x1) - mx(s.x0), mz(s.z0) - mz(s.z1)); g.font = '30px sans-serif'; g.fillText(s.icon, (mx(s.x0) + mx(s.x1)) / 2, (mz(s.z0) + mz(s.z1)) / 2 + 10); });
      g.fillStyle = '#d2381e'; g.font = '900 30px sans-serif'; g.fillText('⛩', mx(-600), mz(-14)); g.fillText('⛩', mx(-565), mz(-128));
      g.fillStyle = '#2a1a10'; g.font = '700 20px system-ui,sans-serif'; g.fillText('VOCÊ ESTÁ AQUI ▼', mx(-600), mz(-24)); g.fillText('Jardim · 庭園', mx(-564), mz(-106));
      g.font = '700 17px system-ui,sans-serif'; g.fillText('Beco das Lanternas · 横丁', ox + 256, mz(-72) - 8);
      // [512,256,1024,512] cardápio do lámen   [512,512,1024,768] cardápio do chá
      const menu = (x, y, tit, jp, items, bg) => { g.fillStyle = bg; g.fillRect(x, y, 512, 256); g.strokeStyle = '#d8a34a'; g.lineWidth = 6; g.strokeRect(x + 6, y + 6, 500, 244); g.fillStyle = '#ffe8b8'; g.font = '900 44px ' + JPF; g.textAlign = 'center'; g.fillText(jp, x + 256, y + 50); g.fillStyle = '#fff'; g.font = '700 26px system-ui,sans-serif'; g.fillText(tit, x + 256, y + 88); g.textAlign = 'left'; g.font = '600 24px system-ui,sans-serif'; items.forEach((t, i) => g.fillText(t, x + 30, y + 130 + i * 36)); };
      menu(512, 256, 'CARDÁPIO', 'お品書き', ['🍜 Lámen Lua Cheia ...... $8', '🥟 Guioza na chapa ......... $6', '🍢 Espetinhos yakitori ... $7', '🍵 Chá verde gelado ....... $3'], '#2a1408');
      menu(512, 512, 'MATCHA & WAGASHI', '翠葉茶房', ['🍵 Matcha cerimonial ...... $5', '🍡 Dango tricolor .......... $4', '🍥 Doce de feijão (wagashi) $4', '🧊 Raspadinha de matcha ... $5'], '#1d3a24');
      // [0,768,512,1024] tela de fliperama (4 telas 256x128)
      const games = [['COMETA PIXEL', '#ff4fd8'], ['DRAGÃO DE NEON', '#29f0ff'], ['CORRIDA ESTELAR', '#ffd23f'], ['NINJA SALTITANTE', '#45ff9a']];
      games.forEach(([t, c], i) => { const x = (i % 2) * 256, y = 768 + (i >> 1) * 128; g.fillStyle = '#07071a'; g.fillRect(x, y, 256, 128); const R = rng(i + 3); for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(255,255,255,' + (R() * 0.6) + ')'; g.fillRect(x + R() * 256, y + R() * 128, 2, 2); } g.fillStyle = c; for (let k = 0; k < 6; k++) g.fillRect(x + 30 + k * 34, y + 70 + Math.sin(k + i) * 12, 18, 18); g.font = '900 24px monospace'; g.textAlign = 'center'; g.fillText(t, x + 128, y + 36); });
      // [512,768,768,1024] biombo (montanha e cerejeira)  [768,768,1024,1024] pergaminho pendurado
      { const x = 512, y = 768; const gr = g.createLinearGradient(0, y, 0, y + 256); gr.addColorStop(0, '#e9d9a8'); gr.addColorStop(1, '#d4be82'); g.fillStyle = gr; g.fillRect(x, y, 256, 256); g.fillStyle = '#5b6b7a'; g.beginPath(); g.moveTo(x + 20, y + 200); g.lineTo(x + 120, y + 70); g.lineTo(x + 220, y + 200); g.fill(); g.fillStyle = '#f4f4f4'; g.beginPath(); g.moveTo(x + 95, y + 102); g.lineTo(x + 120, y + 70); g.lineTo(x + 145, y + 102); g.fill(); g.strokeStyle = '#3b2519'; g.lineWidth = 7; g.beginPath(); g.moveTo(x + 250, y + 30); g.quadraticCurveTo(x + 190, y + 60, x + 160, y + 120); g.stroke(); g.fillStyle = '#ff9ec0'; const R = rng(9); for (let k = 0; k < 40; k++) { g.beginPath(); g.arc(x + 160 + R() * 95, y + 25 + R() * 100, 5 + R() * 6, 0, 7); g.fill(); } }
      { const x = 768, y = 768; g.fillStyle = '#f6efdc'; g.fillRect(x, y, 256, 256); g.fillStyle = '#6b4a33'; g.fillRect(x, y, 256, 16); g.fillRect(x, y + 240, 256, 16); vText(g, '和', x + 128, y + 80, 110, '#1b1b1b'); g.fillStyle = '#c0392b'; g.fillRect(x + 160, y + 190, 26, 26); }
    });
    this.M.board = new THREE.MeshStandardMaterial({ map: this.boardTex, roughness: 0.7, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: this.boardTex, emissiveIntensity: 0.28 });
    this.M.screen = new THREE.MeshBasicMaterial({ map: this.boardTex, toneMapped: false });
  }

  _mesh(geo, mat, name, shadow = true) { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = shadow && !this.low; m.receiveShadow = true; this.root.add(m); this.meshes.push(m); return m; }
  _box(x0, z0, x1, z1, h) { const b = addBox(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), this.GY + h); this.boxes.push(b); return b; }

  // ---------------------------------------------------------------- chão: calçamento japonês na rua e no beco
  _ground() {
    const y = this.GY + 0.025, P = new GB(), Gv = new GB();
    const rect = (gb, x0, z0, x1, z1, s) => gb.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], 0xffffff, [x0 / s, z1 / s, x1 / s, z0 / s]);
    rect(P, TQ.mx - TQ.mw - 0.5, TQ.z0, TQ.mx + TQ.mw + 0.5, TQ.z1 + 0.5, 4);
    rect(P, TQ.x0, TQ.az - TQ.aw - 0.5, TQ.x1, TQ.az + TQ.aw + 0.5, 4);
    rect(P, -594, -136.5, -576, -120.5, 4); // caminho para o jardim
    rect(Gv, -576, -137, -552, -80, 6);
    const pm = this._mesh(P.geometry(), this.M.pave, 'tq587_calcamento', false); pm.castShadow = false;
    const gm = this._mesh(Gv.geometry(), this.M.gravel, 'tq587_jardim_zen', false); gm.castShadow = false;
    // guia de pedra e sarjeta ao longo da rua principal
    const K = new GB(); for (const sx of [-1, 1]) K.box(TQ.mx + sx * (TQ.mw + 0.25), this.GY + 0.06, (TQ.z0 + TQ.z1) / 2, 0.5, 0.1, TQ.z1 - TQ.z0, 0x6f6a62);
    this._mesh(K.geometry(), this.M.plain, 'tq587_guias', false);
  }

  // ---------------------------------------------------------------- prédios: fachadas estreitas, machiya de madeira e torres com neon vertical
  _buildings() {
    const T = this.TH, R = rng(587), GY = this.GY;
    const F = new GB(), Pn = new GB(), Rf = new GB(), Gl = new GB(), Sg = new GB(), Kx = new GB(), Vs = this._vs = new GB();
    this.bldgs = [];
    // [x0, z0, x1, z1, tipo, frente: 'E'|'W' (para onde a fachada olha)]
    const L = [
      [-620, -71.5, -606, -61.5, 't', 'E'], [-620, -61, -606, -51, 'm', 'E'], [-620, -35.5, -606, -24.5, 'm', 'E'], [-620, -24, -606, -13, 't', 'E'],
      [-649, -71.5, -620.5, -51.5, 'T', 'W'], [-649, -51, -622.5, -35.5, 'T', 'W'], [-649, -35, -620.5, -13, 'T', 'W'],
      [-620, -87.5, -606, -78.5, 't', 'E'], [-620, -98.5, -606, -88, 'm', 'E'], [-626, -137.5, -606, -121, 't', 'E'],
      [-649, -98.5, -620.5, -78.5, 'T', 'W'], [-649, -137.5, -626.5, -99, 'T', 'W'],
      [-594, -71.5, -580, -61.5, 't', 'W'], [-594, -61, -580, -51, 'm', 'W'], [-594, -35.5, -580, -24.5, 'm', 'W'], [-594, -24, -580, -13, 't', 'W'],
      [-579.5, -71.5, -551, -51.5, 'T', 'E'], [-577.5, -51, -551, -35.5, 'T', 'E'], [-579.5, -35, -551, -13, 'T', 'E'],
      [-594, -87.5, -580, -78.5, 'm', 'W'], [-594, -98.5, -580, -88, 't', 'W'],
    ];
    let si = 0;
    for (const [x0, z0, x1, z1, k, fr] of L) {
      const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, fx = fr === 'E' ? 1 : -1, faceX = fr === 'E' ? x1 : x0;
      if (k === 'm') { // machiya: térreo de madeira com treliça koshi, andar de cima rebocado, beiral e telhado kawara
        const h1 = 3.4, h2 = 3.2, hh = h1 + h2;
        Kx.box(cx, GY + h1 / 2, cz, w, h1, d, 0xffffff, { uv: this._uvBox(w, h1, d, 2.4, 2.4) });
        Pn.box(cx, GY + h1 + h2 / 2, cz, w - 0.3, h2, d - 0.3, T.plaster);
        for (const zz of [z0 + 0.2, z1 - 0.2]) Pn.box(faceX - fx * 0.05, GY + h1 + h2 / 2, zz, 0.3, h2, 0.3, T.wood);
        Pn.box(faceX - fx * 0.05, GY + hh - 0.15, cz, 0.3, 0.3, d, T.wood);
        // janela de treliça no andar de cima
        Kx.box(faceX + fx * 0.02, GY + h1 + 1.6, cz, 0.12, 1.4, d * 0.6, 0xffffff, { uv: this._uvBox(0.12, 1.4, d * 0.6, 1.2, 1.2) });
        this._kawara(Rf, faceX + fx * 0.7, cz, d + 0.6, 1.6, GY + h1 + 0.1, 0.55, fx > 0 ? Math.PI / 2 : -Math.PI / 2, true); // beiral (hisashi)
        this._kawara(Rf, cx, cz, d + 1.2, w + 1.4, GY + hh, 1.9, Math.PI / 2);
        this._box(x0, z0, x1, z1, hh + 1.9);
        this.bldgs.push({ x0, z0, x1, z1, h: hh + 1.9, k });
        // lanterna na porta + noren
        Gl.sph(faceX + fx * 0.6, GY + 2.6, cz + d * 0.28, 0.26, 0xff4030, { sc: [1, 1.3, 1] });
        this._noren(Sg, faceX + fx * 0.06, GY + 2.25, cz - d * 0.12, 2.2, 0.9, fx, 0, (si++) % 4);
      } else { // torre estreita moderna com janelas, ar-condicionado, letreiro vertical e placa horizontal
        const h = k === 'T' ? 14 + R() * 16 : 9 + R() * 8, col = T.tower[(R() * T.tower.length) | 0];
        F.box(cx, GY + h / 2, cz, w, h, d, col, { uv: this._uvBox(w, h, d, 16, 14) });
        Pn.box(cx, GY + h + 0.4, cz, w + 0.3, 0.8, d + 0.3, 0x4a4a4e);
        Pn.box(faceX + fx * 0.5, GY + 3.3, cz, 1.0, 0.25, d * 0.94, T.wood2); // marquise do térreo
        for (let y = 5; y < h - 2; y += 3.5) if (R() < 0.6) Pn.box(faceX + fx * 0.3, GY + y, z0 + 0.8 + R() * (d - 1.6), 0.6, 0.5, 0.8, 0xd7d7d2); // aparelhos de ar
        const sh = Math.min(h - 4, 7 + R() * 6), sy = GY + 4 + sh / 2 + R() * Math.max(0, h - sh - 6); const sc = (si++) % 8;
        const szs = [cz - d * 0.32, cz + d * 0.32][(R() * 2) | 0];
        Pn.box(faceX + fx * 1.05, sy, szs, 0.25, sh, 1.6, 0x111111);
        this._vsign(Vs, faceX + fx * 1.2, sy, szs, 1.5, sh, fx, 0, sc);
        this._vsign(Vs, faceX + fx * 1.05, sy, szs + 0.81, 1.5, sh, 0, 1, (sc + 3) % 8, true);
        this._vsign(Vs, faceX + fx * 1.05, sy, szs - 0.81, 1.5, sh, 0, -1, (sc + 5) % 8, true);
        // placas horizontais empilhadas (estilo Shinjuku) e luminoso no topo
        for (let y = 5.2, n = 0; y < h - 1.5 && n < 4; y += 3.5, n++) { const zz = szs > cz ? cz - d * 0.3 : cz + d * 0.3; Pn.box(faceX + fx * 0.45, GY + y, zz, 0.9, 0.08, 0.08, 0x222222); Gl.box(faceX + fx * 0.95, GY + y - 0.05, zz, 0.12, 0.85, 1.7, new THREE.Color(T.neonCols[(si + n) % T.neonCols.length]).getHex()); }
        Gl.box(faceX + fx * 0.03, GY + h - 0.6, cz, 0.08, 0.16, d * 0.9, new THREE.Color(T.neonCols[(si + 2) % T.neonCols.length]).getHex());
        if (R() < 0.6) { const tx = cx + (R() - 0.5) * w * 0.4, tz = cz + (R() - 0.5) * d * 0.4; Pn.cyl(tx, GY + h + 2.0, tz, 1.1, 1.1, 2.0, 12, 0x9aa0a6); for (const [ax, az] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) Pn.box(tx + ax, GY + h + 0.8, tz + az, 0.12, 1.0, 0.12, 0x555a60); } // caixa d'água
        else { Pn.box(cx, GY + h + 2.2, cz, 0.15, 2.8, d * 0.7, 0x333333); this._vsign(Vs, cx - fx * 0.1, GY + h + 2.4, cz, d * 0.6, 2.2, fx, 0, (si + 1) % 8, false, true); } // painel no telhado
        for (let i = 0; i < 3; i++) Pn.box(cx - fx * w * 0.25, GY + h + 0.95, z0 + 1.5 + i * 2.2, 1.1, 0.7, 1.4, 0xc9cdd2); // condensadoras
        this._box(x0, z0, x1, z1, h + 0.8);
        this.bldgs.push({ x0, z0, x1, z1, h: h + 0.8, k });
        // fachada para o beco: barraquinhas de yakitori (balcão, lanterna e noren)
        const nearAlley = Math.abs(z0 - (TQ.az + TQ.aw)) < 1 ? 1 : Math.abs(z1 - (TQ.az - TQ.aw)) < 1 ? -1 : 0;
        if (nearAlley) { const zf = nearAlley > 0 ? z0 : z1, fz = -nearAlley;
          for (let x = x0 + 2.2; x < x1 - 2; x += 4.5) { Pn.box(x, GY + 0.55, zf + fz * 0.45, 3.2, 1.1, 0.8, T.wood); Pn.box(x, GY + 1.12, zf + fz * 0.5, 3.4, 0.06, 0.95, 0xb98a5a);
            Gl.sph(x - 1.2, GY + 2.5, zf + fz * 0.9, 0.24, 0xff3b2e, { sc: [1, 1.35, 1] }); Gl.sph(x + 1.2, GY + 2.5, zf + fz * 0.9, 0.24, 0xff3b2e, { sc: [1, 1.35, 1] });
            this._noren(Sg, x, GY + 2.2, zf + fz * 0.08, 2.6, 0.75, 0, fz, 3 - ((x | 0) & 1)); }
        }
      }
    }
    this._mesh(F.geometry(), this.M.facade, 'tq587_torres');
    this._mesh(Kx.geometry(), this.M.koshi, 'tq587_machiya_madeira');
    this._mesh(Pn.geometry(), this.M.plain, 'tq587_detalhes');
    this._mesh(Rf.geometry(), this.M.roof, 'tq587_telhados_kawara');
    this._mesh(Gl.geometry(), this.M.glow, 'tq587_lanternas_portas', false);
    this._signs = Sg;
  }
  _uvBox(w, h, d, tw, th) { // u/v em metros (repetição) para cada face; topo/base na cor lisa do canto
    return (u, v, i, x, y, z) => { const f = Math.floor(i / 6); if (f === 2 || f === 3) return [0.005, 0.005]; const span = f < 2 ? d : w; return [u * span / tw, v * h / th]; };
  }
  // telhado kawara curvo: cumeeira ao longo de x local (comprimento len), águas para ±z local (largura wid), beirais levantados nas pontas
  _kawara(gb, cx, cz, len, wid, y, rh, ry, shed = false) {
    const T = this.TH, nu = 12, nt = 6, cs = Math.cos(ry), sn = Math.sin(ry), base = new THREE.Color(T.roof);
    const P = (a, b, yy) => [cx + a * cs + b * sn, yy, cz - a * sn + b * cs];
    const sides = shed ? [1] : [-1, 1];
    for (const sd of sides) for (let i = 0; i < nu; i++) for (let j = 0; j < nt; j++) {
      const pt = (ii, jj) => { const u = ii / nu * 2 - 1, t = jj / nt; const a = u * len / 2, b = sd * (shed ? t * wid - wid / 2 : t * wid / 2); const lift = Math.pow(Math.abs(u), 6) * rh * 0.35 * (0.3 + t); return P(a, b, y + rh * Math.pow(1 - t, 1.5) + lift); };
      const k = (i % 2 ? 0.86 : 1) * (0.92 + 0.08 * (1 - j / nt)); const col = base.clone().multiplyScalar(k).getHex();
      const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1);
      if (sd > 0) gb.quad(a, b, c, d, col); else gb.quad(b, a, d, c, col);
    }
    if (!shed) { const [rx, , rz] = P(0, 0, 0); gb.box(rx, y + rh + 0.1, rz, Math.abs(cs) > 0.5 ? len + 0.2 : 0.35, 0.3, Math.abs(cs) > 0.5 ? 0.35 : len + 0.2, 0x2a2e34);
      for (const s of [-1, 1]) { const [ex, , ez] = P(s * len / 2, 0, 0); gb.box(ex, y + rh + 0.3, ez, 0.4, 0.5, 0.4, 0x2a2e34); } } // onigawara nas pontas
  }
  _vsign(gb, x, y, z, w, h, fx, fz, cell, small, wide) { const u0 = cell / 8 + 0.002, u1 = (cell + 1) / 8 - 0.002; gb.panel(x, y, z, small ? 0.22 : w, h, fx, fz, 0xffffff, small ? [u0, 0.02, u0 + 0.02, 0.98] : [u0, 0.02, u1, 0.98], 0.01); this.signCount = (this.signCount || 0) + 1; }
  _noren(gb, x, y, z, w, h, fx, fz, cell) { // cortina em 3 faixas com fenda (atlas: noren na metade direita)
    const ux = 0.5 + (cell % 2) * 0.25, uy = (cell >> 1) * 0.25, rx = fz, rz = -fx; const sw = w / 3;
    for (let i = 0; i < 3; i++) { const a = -w / 2 + i * sw + sw / 2; const px = x + rx * a + fx * 0.02, pz = z + rz * a + fz * 0.02;
      gb.panel(px, y, pz, sw * 0.97, h, fx, fz, 0xffffff, [ux + i / 3 * 0.25, 1 - uy - 0.25 + 0.01, ux + (i + 1) / 3 * 0.25, 1 - uy - 0.04]); }
    this.norenCount = (this.norenCount || 0) + 1;
  }

  // ---------------------------------------------------------------- lojas entráveis (casca com porta, interior mobiliado)
  _shop(s) {
    const T = this.TH, GY = this.GY, Hh = 4.6, th = 0.3, dw = 2.8;
    const ext = new GB(), inn = new GB(), fl = new GB(), gl = new GB(), tx = new GB(), wd = new GB(), sh = new GB();
    const fx = s.door === 'E' ? 1 : -1, faceX = s.door === 'E' ? s.x1 : s.x0, backX = s.door === 'E' ? s.x0 : s.x1, cz = (s.z0 + s.z1) / 2, cx = (s.x0 + s.x1) / 2, w = s.x1 - s.x0, d = s.z1 - s.z0;
    const walls = [];
    // paredes (colisores com vão da porta)
    walls.push([s.x0, s.z0, s.x1, s.z0 + th], [s.x0, s.z1 - th, s.x1, s.z1], [backX - (fx > 0 ? 0 : th), s.z0, backX + (fx > 0 ? th : 0), s.z1]);
    walls.push([faceX - (fx > 0 ? th : 0), s.z0, faceX + (fx > 0 ? 0 : th), s.dz - dw / 2], [faceX - (fx > 0 ? th : 0), s.dz + dw / 2, faceX + (fx > 0 ? 0 : th), s.z1]);
    for (const [a, b, c, e] of walls) { const ww = c - a, dd = e - b; ext.box((a + c) / 2, GY + Hh / 2, (b + e) / 2, ww, Hh, dd, s.id === 'arcade' ? 0x2a2440 : T.wood); this._box(a, b, c, e, Hh); }
    ext.box(faceX - fx * th / 2, GY + Hh - 0.6, s.dz, th, 1.2, dw, s.id === 'arcade' ? 0x2a2440 : T.wood); // verga da porta
    ext.box(cx, GY + Hh + 0.15, cz, w + 0.2, 0.3, d + 0.2, 0x3a3a3e); // laje
    if (s.id === 'arcade') { // fachada moderna de Akihabara com neon
      ext.box(cx, GY + Hh + 2.2, cz, w, 4.2, d, 0x1d1b2e);
      const c1 = new THREE.Color(T.neonCols[1]).getHex(), c2 = new THREE.Color(T.neonCols[0]).getHex();
      for (let k = 0; k < 4; k++) gl.box(faceX + fx * 0.08, GY + Hh + 0.6 + k * 1.0, cz, 0.08, 0.12, d * 0.96, k % 2 ? c1 : c2);
      gl.box(faceX + fx * 0.1, GY + Hh * 0.45, s.dz - dw / 2 - 0.1, 0.1, Hh * 0.9, 0.1, c2); gl.box(faceX + fx * 0.1, GY + Hh * 0.45, s.dz + dw / 2 + 0.1, 0.1, Hh * 0.9, 0.1, c2);
    } else {
      ext.box(cx, GY + Hh + 1.1, cz, w - 0.4, 2.0, d - 0.4, T.plaster);
      this._kawara(sh, cx, cz, d + 1.4, w + 1.6, GY + Hh + 2.1, 2.0, Math.PI / 2);
      this._kawara(sh, faceX + fx * 0.8, cz, d + 0.8, 1.8, GY + Hh - 0.2, 0.6, fx > 0 ? Math.PI / 2 : -Math.PI / 2, true);
    }
    // placa com o nome (kanban) e noren na porta
    const si = SHOPS.indexOf(s); const v0 = 1 - (512 + (si + 1) * 128) / 1024, v1 = 1 - (512 + si * 128) / 1024;
    tx.panel(faceX + fx * 0.06, GY + Hh + 0.55, cz, Math.min(d - 0.6, 11), 1.35, fx, 0, 0xffffff, [0.004, v0 + 0.004, 0.996, v1 - 0.004]);
    this._noren(this._signs, faceX + fx * 0.12, GY + 2.55, s.dz, dw, 0.95, fx, 0, [0, 1, 2, 3][si]);
    // grande chōchin na porta
    gl.sph(faceX + fx * 0.9, GY + 3.2, s.dz - dw / 2 - 0.7, 0.36, s.id === 'cha' ? 0xfff1d6 : 0xff3b2e, { sc: [1, 1.4, 1] });
    gl.sph(faceX + fx * 0.9, GY + 3.2, s.dz + dw / 2 + 0.7, 0.36, s.id === 'cha' ? 0xfff1d6 : 0xff3b2e, { sc: [1, 1.4, 1] });
    // interior: piso, forro, revestimento
    const ix0 = s.x0 + th, ix1 = s.x1 - th, iz0 = s.z0 + th, iz1 = s.z1 - th, y0 = GY + 0.03;
    const flMat = s.floor === 'tatami' ? this.M.tatami : s.floor === 'wood' ? this.M.woodF : this.M.inner;
    fl.quad([ix0, y0, iz1], [ix1, y0, iz1], [ix1, y0, iz0], [ix0, y0, iz0], s.floor === 'arcade' ? 0x2a2550 : 0xffffff, s.floor === 'tatami' ? [0, 0, (ix1 - ix0) / 1.8, (iz1 - iz0) / 0.9] : [0, 0, (ix1 - ix0) / 2.5, (iz1 - iz0) / 2.5]);
    inn.quad([ix0, GY + Hh - 0.2, iz0], [ix1, GY + Hh - 0.2, iz0], [ix1, GY + Hh - 0.2, iz1], [ix0, GY + Hh - 0.2, iz1], s.id === 'arcade' ? 0x15132a : 0xd8c8a8);
    const wallIn = (x, z, ww, nx, nz, len) => wd.panel(x, GY + 2.1, z, len, 4.1, nx, nz, 0xffffff, [0, 0, len / 1.8, 4.1 / 1.8]);
    if (s.id !== 'arcade') { wallIn(backX + fx * (th + 0.02), cz, 0, fx, 0, d - 0.7); wallIn(cx, iz0 + 0.02, 0, 0, 1, w - 0.7); wallIn(cx, iz1 - 0.02, 0, 0, -1, w - 0.7); }
    const interior = { s, ix0, ix1, iz0, iz1, furn: 0, seats: [], spots: [] };
    this['_in_' + s.id](inn, gl, tx, interior, { fx, faceX, backX, cx, cz, GY, Hh });
    const grp = new THREE.Group(); grp.name = 'tq587_loja_' + s.id;
    const add = (gb, mat, nm, sh2 = true) => { if (!gb.count) return; const m = new THREE.Mesh(gb.geometry(), mat); m.name = nm; m.castShadow = sh2 && !this.low; m.receiveShadow = true; grp.add(m); this.meshes.push(m); return m; };
    add(ext, this.M.plain, 'tq587_casca_' + s.id); add(sh, this.M.roof, 'tq587_telhado_' + s.id); add(tx, this.M.bannerGlow, 'tq587_placa_' + s.id, false);
    const ig = new THREE.Group(); ig.name = 'tq587_interior_' + s.id; grp.add(ig);
    const addI = (gb, mat, nm) => { if (!gb.count) return; const m = new THREE.Mesh(gb.geometry(), mat); m.name = nm; m.receiveShadow = true; ig.add(m); this.meshes.push(m); return m; };
    addI(fl, flMat, 'tq587_piso_' + s.id); addI(inn, this.M.inner, 'tq587_moveis_' + s.id); addI(wd, s.id === 'lamen' ? this.M.woodF : this.M.shoji, 'tq587_paredes_' + s.id);
    addI(gl, this.M.glow, 'tq587_luzes_' + s.id); if (interior.tex) addI(interior.tex, this.M.board, 'tq587_quadros_' + s.id); if (interior.scr) addI(interior.scr, this.M.screen, 'tq587_telas_' + s.id);
    this.root.add(grp); interior.group = ig; this.interior[s.id] = interior;
  }
  _in_lamen(B, L, X, I, o) { // balcão em L, banquetas, cozinha aberta, panelas, prateleiras, tigelas, lanternas e cardápio
    const { GY } = o, s = I.s, cz = o.cz; const kx = s.x0 + 3.3; I.tex = new GB();
    B.box(kx + 1.0, GY + 0.55, cz - 0.5, 0.9, 1.1, 10, 0x6b3a22); B.box(kx + 1.05, GY + 1.12, cz - 0.5, 1.15, 0.06, 10.3, 0xc8955e); I.furn += 2; // balcão
    this._box(kx + 0.5, cz - 5.6, kx + 1.6, cz + 4.6, 1.15);
    for (let i = 0; i < 6; i++) { const z = cz - 4.5 + i * 1.6; B.cyl(kx + 2.3, GY + 0.38, z, 0.22, 0.2, 0.08, 12, 0xb3121b); B.cyl(kx + 2.3, GY + 0.18, z, 0.04, 0.06, 0.36, 6, 0x222222); I.seats.push({ x: kx + 2.35, z, h: -Math.PI / 2 }); I.furn++; }
    for (let i = 0; i < 6; i++) { const z = cz - 4.5 + i * 1.6; B.sph(kx + 1.15, GY + 1.22, z, 0.17, 0xf4efe6, { hs: 6, sc: [1, 0.55, 1] }); B.cyl(kx + 1.15, GY + 1.27, z, 0.15, 0.15, 0.02, 12, 0xd9a24a); B.box(kx + 1.15, GY + 1.3, z + 0.08, 0.12, 0.02, 0.05, 0xf2c94c); B.box(kx + 1.25, GY + 1.36, z, 0.01, 0.01, 0.3, 0x8a5a3a); } // tigelas com caldo, ovo e hashi
    // cozinha: fogões, panelas fumegantes, bancada inox, prateleira de tigelas
    B.box(s.x0 + 1.1, GY + 0.5, cz - 1, 1.4, 1.0, 9, 0x9aa1a8); for (let i = 0; i < 4; i++) { B.cyl(s.x0 + 1.1, GY + 1.25, cz - 4.2 + i * 2.1, 0.3, 0.28, 0.5, 14, 0xb9c0c7); B.cyl(s.x0 + 1.1, GY + 1.5, cz - 4.2 + i * 2.1, 0.27, 0.27, 0.02, 14, 0xd8b27a); } I.furn += 5;
    for (let k = 0; k < 3; k++) { B.box(s.x0 + 0.45, GY + 1.9 + k * 0.6, cz - 1, 0.4, 0.05, 9, 0x5a3a26); for (let i = 0; i < 12; i++) B.cyl(s.x0 + 0.45, GY + 2.0 + k * 0.6, cz - 5.2 + i * 0.75, 0.13, 0.08, 0.14, 10, i % 3 ? 0xf4efe6 : 0x2b3a6b); } I.furn += 3;
    this._box(s.x0 + 0.3, cz - 5.6, s.x0 + 1.85, cz + 3.6, 1.1);
    for (let i = 0; i < 4; i++) L.sph(kx + 1.1, GY + 3.4, cz - 4.2 + i * 2.6, 0.3, 0xff4a30, { sc: [1, 1.35, 1] }); // lanternas internas
    for (let i = 0; i < 2; i++) { B.box(s.x1 - 3 - i * 4.5, GY + 0.75, s.z1 - 2.2, 1.4, 0.06, 1.4, 0x6b3a22); B.cyl(s.x1 - 3 - i * 4.5, GY + 0.37, s.z1 - 2.2, 0.08, 0.1, 0.74, 8, 0x3a2416); this._box(s.x1 - 3.7 - i * 4.5, s.z1 - 2.9, s.x1 - 2.3 - i * 4.5, s.z1 - 1.5, 0.8); I.furn += 1; } // mesas do izakaya
    I.tex.panel(s.x0 + 0.33, GY + 3.1, cz + 3.8, 3.0, 1.5, 1, 0, 0xffffff, [0.5, 1 - 0.5, 1, 1 - 0.25]); // cardápio (atlas 512..1024, 256..512)
    I.spots.push({ id: 'lamen-menu', x: kx + 2.6, z: cz, r: 3.2, txt: '🍜 Cardápio do Lámen Lua Cheia', act: () => this.openMenu('lamen') });
  }
  _in_cha(B, L, X, I, o) { // mesas baixas chabudai, almofadas zabuton, bules, vitrine de doces, pergaminho, ikebana
    const { GY } = o, s = I.s; I.tex = new GB();
    const tables = [[s.x0 + 4.5, s.z0 + 3.5], [s.x0 + 9.5, s.z0 + 3.5], [s.x0 + 4.5, s.z1 - 3.8], [s.x0 + 9.5, s.z1 - 3.8]];
    for (const [x, z] of tables) { B.cyl(x, GY + 0.36, z, 0.75, 0.75, 0.06, 18, 0x5a3420); B.cyl(x, GY + 0.17, z, 0.1, 0.14, 0.34, 8, 0x3a2416); this._box(x - 0.6, z - 0.6, x + 0.6, z + 0.6, 0.4);
      for (const [dx, dz] of [[1.05, 0], [-1.05, 0], [0, 1.05], [0, -1.05]]) { B.box(x + dx, GY + 0.07, z + dz, 0.6, 0.1, 0.6, dz ? 0x7a2a3a : 0x2f5b3a); I.seats.push({ x: x + dx, z: z + dz, h: Math.atan2(-dx, -dz), sit: true }); }
      B.sph(x + 0.15, GY + 0.48, z, 0.12, 0x3c4a3a, { sc: [1, 0.85, 1] }); B.cyl(x + 0.32, GY + 0.5, z, 0.015, 0.015, 0.14, 6, 0x3c4a3a, { rz: 1.0 }); B.cyl(x - 0.25, GY + 0.43, z + 0.15, 0.05, 0.04, 0.07, 10, 0x6f8f4a); B.cyl(x - 0.2, GY + 0.43, z - 0.2, 0.05, 0.04, 0.07, 10, 0x6f8f4a); I.furn += 6; }
    // vitrine de wagashi
    const vx = s.x1 - 2.2, vz = (s.z0 + s.z1) / 2 + 3.5; B.box(vx, GY + 0.5, vz, 1.0, 1.0, 3.6, 0x5a3420); B.box(vx, GY + 1.25, vz, 0.95, 0.5, 3.5, 0xdff4ff); this._box(vx - 0.55, vz - 1.85, vx + 0.55, vz + 1.85, 1.5);
    const sweets = [0xff9ec0, 0xf6f1df, 0x7fb069, 0xd98c5f, 0xffd36b, 0xb5838d]; for (let i = 0; i < 12; i++) B.sph(vx + ((i % 2) - 0.5) * 0.4, GY + 1.12, vz - 1.5 + (i >> 1) * 0.55, 0.09, sweets[i % sweets.length], { hs: 6 }); I.furn += 2;
    for (let i = 0; i < 3; i++) B.cyl(vx, GY + 1.08, vz - 1.1 + i * 1.1, 0.03, 0.03, 0.18, 6, i === 1 ? 0xffffff : 0x7fb069, { rz: Math.PI / 2 }); // dango
    // pergaminho pendurado e ikebana
    I.tex.panel(s.x0 + 0.33, GY + 2.4, s.z0 + 7, 1.2, 1.2, 1, 0, 0xffffff, [0.75, 0, 1, 0.25]); B.box(s.x0 + 0.6, GY + 0.35, s.z0 + 7, 0.8, 0.7, 1.6, 0x3a2416); B.cyl(s.x0 + 0.6, GY + 0.8, s.z0 + 7, 0.1, 0.08, 0.2, 10, 0x2f3a5a);
    for (let i = 0; i < 5; i++) B.cyl(s.x0 + 0.6 + Math.sin(i) * 0.1, GY + 1.05, s.z0 + 7 + Math.cos(i) * 0.12, 0.01, 0.01, 0.5, 4, 0x3c6b3a, { rz: (i - 2) * 0.18 }); B.sph(s.x0 + 0.6, GY + 1.32, s.z0 + 7.1, 0.08, 0xff7aa8); I.furn += 2;
    I.tex.panel(s.x1 - 0.33, GY + 2.6, s.z0 + 3.5, 3.0, 1.5, -1, 0, 0xffffff, [0.5, 1 - 0.75, 1, 1 - 0.5]); // cardápio do chá
    for (let i = 0; i < 3; i++) L.sph(s.x0 + 4 + i * 4, GY + 3.5, (s.z0 + s.z1) / 2, 0.28, 0xfff1d6, { sc: [1, 1.3, 1] });
    I.spots.push({ id: 'cha-menu', x: vx - 1.2, z: vz, r: 3.0, txt: '🍵 Cardápio da Casa de Chá Folha de Jade', act: () => this.openMenu('cha') });
  }
  _in_dojo(B, L, X, I, o) { // tatame, biombos, estantes de leques e pergaminhos, kamidana; manequins com as armaduras (montados em _mannequins)
    const { GY } = o, s = I.s; I.tex = new GB();
    for (let i = 0; i < 3; i++) { const z = s.z0 + 4 + i * 6; for (let k = 0; k < 3; k++) I.tex.panel(s.x0 + 0.47, GY + 1.3, z - 1.1 + k * 1.1, 1.08, 2.2, 1, 0, 0xffffff, [0.5 + k / 3 * 0.25, 0, 0.5 + (k + 1) / 3 * 0.25, 0.25]); B.box(s.x0 + 0.42, GY + 1.3, z, 0.06, 2.3, 3.4, 0x3a2416); I.furn++; } // biombos pintados
    for (let k = 0; k < 4; k++) { B.box(s.x0 + 0.6, GY + 1.0 + k * 0.7, s.z1 - 3.0, 0.6, 0.06, 3.6, 0x4a2f22); for (let i = 0; i < 5; i++) { if (k % 2) B.cyl(s.x0 + 0.6, GY + 1.12 + k * 0.7, s.z1 - 4.4 + i * 0.7, 0.05, 0.05, 0.5, 8, 0xf2e6c8, { rx: Math.PI / 2 }); else B.box(s.x0 + 0.6, GY + 1.2 + k * 0.7, s.z1 - 4.4 + i * 0.7, 0.04, 0.3, 0.5, [0xc0392b, 0x2b3a6b, 0xd8a34a, 0x3c6b3a, 0xff9ec0][i]); } } I.furn += 4;
    this._box(s.x0 + 0.3, s.z1 - 5, s.x0 + 1.0, s.z1 - 1, 3.6);
    B.box(s.x0 + 0.6, GY + 3.4, (s.z0 + s.z1) / 2, 0.7, 0.4, 2.4, 0x6b4a33); B.box(s.x0 + 0.6, GY + 3.75, (s.z0 + s.z1) / 2, 0.5, 0.35, 0.8, 0xd8c8a8); I.furn += 1; // kamidana
    for (const z of [s.z0 + 2, s.z1 - 2]) { B.box((s.x0 + s.x1) / 2 + 3, GY + 0.06, z, 6, 0.1, 0.9, 0x6b3a22); I.furn++; } // bancos baixos
    for (let i = 0; i < 4; i++) L.sph(s.x0 + 5 + i * 3.6, GY + 3.6, (s.z0 + s.z1) / 2, 0.3, 0xfff1d6, { sc: [1, 1.3, 1] });
  }
  _in_arcade(B, L, X, I, o) { // gabinetes iluminados, máquinas de pelúcia, vitrines de colecionáveis, neon no teto
    const { GY } = o, s = I.s, T = this.TH; I.scr = new GB();
    const cabs = []; for (let i = 0; i < 4; i++) cabs.push([s.x1 - 1.0, s.z0 + 2.4 + i * 2.2, -1]); for (let i = 0; i < 4; i++) cabs.push([s.x0 + 5.5 + i * 2.0, s.z1 - 1.0, 0]);
    cabs.forEach(([x, z, side], i) => { const fx = side === -1 ? -1 : 0, fz = side === 0 ? -1 : 0; const col = [0x2b1a5e, 0x1a3a5e, 0x5e1a3a, 0x1a5e3a][i % 4];
      B.box(x, GY + 0.95, z, side === -1 ? 1.0 : 1.2, 1.9, side === -1 ? 1.2 : 1.0, col); B.box(x + fx * 0.45, GY + 0.95, z + fz * 0.45, side === -1 ? 0.3 : 1.1, 0.12, side === -1 ? 1.1 : 0.3, 0x222222);
      const c = i % 4; I.scr.panel(x + fx * 0.51, GY + 1.45, z + fz * 0.51, 0.95, 0.6, fx, fz, 0xffffff, [(c % 2) * 0.25, 1 - (0.75 + ((c >> 1) + 1) * 0.125), (c % 2) * 0.25 + 0.25, 1 - (0.75 + (c >> 1) * 0.125)]);
      L.box(x, GY + 1.98, z, side === -1 ? 1.0 : 1.2, 0.1, side === -1 ? 1.2 : 1.0, new THREE.Color(T.neonCols[i % T.neonCols.length]).getHex());
      this._box(x - 0.6, z - 0.6, x + 0.6, z + 0.6, 2.0); I.spots.push({ id: 'arcade-' + i, x: x + fx * 1.3, z: z + fz * 1.3, r: 1.4, txt: '🕹️ Jogar uma partida', act: () => this.playArcade(i) }); I.furn++; });
    // máquinas de pelúcia (vidro e bichinhos)
    for (const [x, z] of [[s.x1 - 1.4, s.z1 - 1.4], [s.x0 + 3.2, s.z0 + 1.4]]) { B.box(x, GY + 0.45, z, 1.3, 0.9, 1.3, 0xff5bd6); B.box(x, GY + 1.45, z, 1.25, 1.1, 1.25, 0xdff4ff); B.box(x, GY + 2.1, z, 1.3, 0.2, 1.3, 0xff5bd6); for (let k = 0; k < 6; k++) B.sph(x - 0.35 + (k % 3) * 0.35, GY + 1.0, z - 0.2 + (k >> 1) % 2 * 0.4, 0.14, [0xffd36b, 0x7ff6ff, 0xff9ec0][k % 3]); this._box(x - 0.7, z - 0.7, x + 0.7, z + 0.7, 2.2); I.furn += 1; }
    // vitrines de colecionáveis (figuras originais) no meio
    const vx = (s.x0 + s.x1) / 2 - 1, vz = (s.z0 + s.z1) / 2 - 1.5; B.box(vx, GY + 0.45, vz, 1.0, 0.9, 3.0, 0x222233); B.box(vx, GY + 1.35, vz, 0.95, 0.9, 2.9, 0xcfefff); for (let k = 0; k < 8; k++) { const zz = vz - 1.2 + (k >> 1) * 0.8, xx = vx + ((k % 2) - 0.5) * 0.4; B.cyl(xx, GY + 1.05, zz, 0.05, 0.07, 0.25, 8, [0xff4f8b, 0x29f0ff, 0xffd23f, 0x45ff9a][k % 4]); B.sph(xx, GY + 1.25, zz, 0.07, 0xffe0c0); } this._box(vx - 0.55, vz - 1.55, vx + 0.55, vz + 1.55, 1.8); I.furn += 1;
    for (let k = 0; k < 3; k++) L.box((s.x0 + s.x1) / 2, GY + 4.3, s.z0 + 3 + k * 5, s.x1 - s.x0 - 1.5, 0.08, 0.12, new THREE.Color(T.neonCols[k]).getHex()); // neon no teto
    B.box((s.x0 + s.x1) / 2, GY + 0.02, (s.z0 + s.z1) / 2, s.x1 - s.x0 - 0.7, 0.01, 0.6, 0xff5bd6);
  }

  // ---------------------------------------------------------------- portal Torii, portal norte, arcos do beco e placas bilíngues
  _torii() {
    const T = this.TH, GY = this.GY, B = new GB(), K = new GB(), X = new GB(), L = new GB();
    const torii = (x, z, span, h, ry, big) => { const cs = Math.cos(ry), sn = Math.sin(ry), P = (a, b) => [x + a * cs + b * sn, z - a * sn + b * cs];
      for (const s of [-1, 1]) { const [px, pz] = P(s * span / 2, 0); B.cyl(px, GY + h / 2, pz, big ? 0.42 : 0.28, big ? 0.5 : 0.34, h, 16, T.torii); K.cyl(px, GY + 0.5, pz, big ? 0.62 : 0.42, big ? 0.66 : 0.46, 1.0, 16, 0x1a1a1a); this.boxes.push(addCircle(px, pz, big ? 0.6 : 0.42)); }
      const [nx, nz] = P(0, 0); B.box(nx, GY + h * 0.78, nz, Math.abs(cs) > 0.5 ? span + 1.6 : 0.45, 0.5, Math.abs(cs) > 0.5 ? 0.45 : span + 1.6, T.torii, {}); // nuki
      const nu = 16, top = span + 3.6; for (let i = 0; i < nu; i++) { const u0 = i / nu * 2 - 1, u1 = (i + 1) / nu * 2 - 1, um = (u0 + u1) / 2; const lift = Math.pow(Math.abs(um), 3) * 0.9; const [qx, qz] = P(um * top / 2, 0);
        B.box(qx, GY + h + 0.2 + lift, qz, Math.abs(cs) > 0.5 ? top / nu + 0.02 : 0.75, 0.55, Math.abs(cs) > 0.5 ? 0.75 : top / nu + 0.02, T.torii, { rz: Math.abs(cs) > 0.5 ? -Math.sign(um) * 0.12 * Math.abs(um) * 2 : 0, rx: Math.abs(cs) > 0.5 ? 0 : Math.sign(um) * 0.12 * Math.abs(um) * 2 });
        K.box(qx, GY + h + 0.6 + lift * 1.08, qz, Math.abs(cs) > 0.5 ? top / nu + 0.02 : 0.9, 0.3, Math.abs(cs) > 0.5 ? 0.9 : top / nu + 0.02, 0x161616); } // kasagi negro
      return P; };
    const Pm = torii(GATE.x, GATE.z, 10.5, 9.2, 0, true); this.gateTop = GY + 9.2;
    // placa central (gakuzuka) com o nome bilíngue
    B.box(GATE.x, GY + 9.2 * 0.78 + 1.3, GATE.z, 0.5, 2.1, 0.3, 0x161616); X.panel(GATE.x, GY + 9.2 * 0.78 + 1.3, GATE.z, 5.6, 1.45, 0, 1, 0xffffff, [0, 0.75, 1, 1], 0.17); X.panel(GATE.x, GY + 9.2 * 0.78 + 1.3, GATE.z, 5.6, 1.45, 0, -1, 0xffffff, [0, 0.75, 1, 1], 0.17);
    K.box(GATE.x, GY + 9.2 * 0.78 + 1.3, GATE.z, 5.8, 1.6, 0.25, 0x161616);
    // grande lanterna vermelha sob o portal (desenho próprio)
    L.cyl(GATE.x, GY + 5.3, GATE.z, 1.15, 1.15, 2.4, 20, 0xd02010); L.sph(GATE.x, GY + 6.5, GATE.z, 1.15, 0xd02010, { sc: [1, 0.25, 1] }); L.sph(GATE.x, GY + 4.1, GATE.z, 1.15, 0xd02010, { sc: [1, 0.25, 1] });
    K.cyl(GATE.x, GY + 6.65, GATE.z, 0.9, 0.9, 0.25, 20, 0x161616); K.cyl(GATE.x, GY + 3.95, GATE.z, 0.9, 0.9, 0.25, 20, 0x161616); K.cyl(GATE.x, GY + 7.6, GATE.z, 0.03, 0.03, 1.8, 4, 0x161616);
    // portal norte (menor) e o do jardim
    torii(-600, -137.6, 8.5, 6.8, 0, false); torii(-565, -80.6, 4.2, 4.2, 0, false);
    // arcos de lanternas nas entradas do beco (oeste e leste) com placa 横丁
    for (const x of [TQ.x0 + 0.6, TQ.x1 - 0.6]) { for (const s of [-1, 1]) { B.box(x, GY + 2.6, TQ.az + s * 3.1, 0.3, 5.2, 0.3, 0x2a1a10); this._box(x - 0.2, TQ.az + s * 3.1 - 0.2, x + 0.2, TQ.az + s * 3.1 + 0.2, 5.2); }
      B.box(x, GY + 5.3, TQ.az, 0.35, 0.4, 6.8, 0x2a1a10); for (const s of [-1, 1]) this._vsign(this._vs, x + (x < TQ.cx ? -0.2 : 0.2), GY + 2.8, TQ.az + s * 3.1, 0.62, 2.6, x < TQ.cx ? -1 : 1, 0, 1);
      for (let k = 0; k < 5; k++) L.sph(x, GY + 4.75 - (k === 2 ? 0.1 : 0), TQ.az - 2.4 + k * 1.2, 0.26, k % 2 ? 0xfff1d6 : 0xff3b2e, { sc: [1, 1.35, 1] }); }
    // placa bilíngue + mapa de rua ao lado do portal (fora da faixa da rua)
    const bx = -605.6, bz = -16.5; K.box(bx, GY + 1.3, bz, 0.12, 2.6, 0.12, 0x2a1a10); K.box(bx + 2.6, GY + 1.3, bz, 0.12, 2.6, 0.12, 0x2a1a10); K.box(bx + 1.3, GY + 2.75, bz, 3.0, 0.15, 0.4, 0x2a1a10);
    X.panel(bx + 1.3, GY + 1.6, bz, 2.4, 2.4, 0, 1, 0xffffff, [0, 0.25, 0.5, 0.75], 0.02); this._box(bx - 0.1, bz - 0.15, bx + 2.7, bz + 0.15, 2.8); this.mapBoard = { x: bx + 1.3, z: bz + 0.6 };
    this._mesh(B.geometry(), this.M.gloss, 'tq587_torii'); this._mesh(K.geometry(), this.M.plain, 'tq587_torii_preto'); this._mesh(X.geometry(), this.M.board, 'tq587_placas_bilingues', false); this._mesh(L.geometry(), this.M.glow, 'tq587_lanterna_portal', false);
    this.toriiCount = 3;
    // placa do portal: textos para o DOM/teste
    this.gate = { nome: this.TH.nome, jp: this.TH.jp, x: GATE.x, z: GATE.z, h: 9.2 };
  }

  _signsAndBanners() {
    const GY = this.GY, S = this._signs, P = new GB(); let nob = 0;
    // nobori nas calçadas das lojas e do beco
    const spots = [[-605.4, -26], [-605.4, -60], [-605.4, -95], [-605.4, -118], [-594.6, -32], [-594.6, -66], [-594.6, -88], [-594.6, -122], [-640, -72.6], [-630, -77.4], [-560, -72.6], [-588, -77.4]];
    spots.forEach(([x, z], i) => { P.cyl(x, GY + 2.2, z, 0.04, 0.05, 4.4, 6, 0x2a1a10); P.box(x, GY + 4.25, z + 0.35, 0.03, 0.03, 0.75, 0x2a1a10); const fx = x < TQ.mx ? 1 : -1; const c = i % 4;
      S.panel(x, GY + 2.75, z + 0.4, 0.7, 2.8, 1, 0, 0xffffff, [c * 0.125, 0.5 + 0.02, (c + 1) * 0.125, 0.98]); this.boxes.push(addCircle(x, z, 0.12)); nob++; });
    this.noboriCount = nob;
    this._mesh(S.geometry(), this.M.banner, 'tq587_letreiros_noren_nobori', false);
    this._mesh(P.geometry(), this.M.plain, 'tq587_mastros', false);
    this._mesh(this._vs.geometry(), this.M.sign, 'tq587_letreiros_verticais_neon', false);
  }

  // ---------------------------------------------------------------- lanternas chōchin em fios de ponta a ponta + fios de luz
  _lanterns() {
    const T = this.TH, GY = this.GY, pts = [], wires = [], bulbs = [];
    const wire = (ax, ay, az, bx, by, bz, nL, nB) => { wires.push([ax, ay, az, bx, by, bz]); const sag = 0.45;
      for (let i = 1; i <= nL; i++) { const t = i / (nL + 1); pts.push([ax + (bx - ax) * t, ay + (by - ay) * t - Math.sin(Math.PI * t) * sag - 0.45, az + (bz - az) * t]); }
      for (let i = 1; i <= nB; i++) { const t = i / (nB + 1); bulbs.push([ax + (bx - ax) * t, ay + (by - ay) * t - Math.sin(Math.PI * t) * sag, az + (bz - az) * t]); } };
    for (let z = -18; z > -136; z -= 5.2) { if (Math.abs(z - TQ.az) < 3.5) continue; wire(TQ.mx - TQ.mw - 0.3, GY + 6.2, z, TQ.mx + TQ.mw + 0.3, GY + 6.2, z - 2.6, 4, 6); } // zigue-zague sobre a Rua Sakura
    for (let z = -18; z > -134; z -= 10.4) wire(TQ.mx, GY + 7.0, z, TQ.mx, GY + 7.0, z - 10.4, 3, 10); // linha central
    for (let x = TQ.x0 + 1; x < TQ.x1 - 2; x += 4.9) { if (Math.abs(x - TQ.mx) < 7) continue; wire(x, GY + 5.0, TQ.az - TQ.aw - 0.4, x + 2.45, GY + 5.0, TQ.az + TQ.aw + 0.4, 2, 4); wire(x + 2.45, GY + 5.0, TQ.az + TQ.aw + 0.4, x + 4.9, GY + 5.0, TQ.az - TQ.aw - 0.4, 2, 4); } // beco
    for (let x = TQ.x0 + 1; x < TQ.x1 - 1; x += 12) { if (Math.abs(x + 6 - TQ.mx) < 6) continue; wire(x, GY + 5.6, TQ.az, x + 12, GY + 5.6, TQ.az, 5, 8); }
    const n = pts.length; this.lanternCount = n; this.wireCount = wires.length; this.bulbCount = bulbs.length;
    const lg = new THREE.SphereGeometry(0.3, this.low ? 8 : 12, this.low ? 6 : 9); lg.scale(1, 1.38, 1);
    const L = new THREE.InstancedMesh(lg, new THREE.MeshBasicMaterial({ toneMapped: false }), n); L.name = 'tq587_chochin';
    const cg = new THREE.CylinderGeometry(0.2, 0.2, 0.09, 10); const cg2 = cg.clone(); cg.translate(0, 0.42, 0); cg2.translate(0, -0.42, 0); const capG = this._mergeSimple([cg, cg2]);
    const C = new THREE.InstancedMesh(capG, new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.5 }), n); C.name = 'tq587_chochin_tampas';
    const m = new THREE.Matrix4(), col = new THREE.Color();
    pts.forEach((p, i) => { m.makeTranslation(p[0], p[1], p[2]); L.setMatrixAt(i, m); C.setMatrixAt(i, m); L.setColorAt(i, col.setHex(T.lant[i % T.lant.length])); });
    const W = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.025, 0.025), new THREE.MeshBasicMaterial({ color: 0x111111 }), wires.length); W.name = 'tq587_fios';
    const q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    wires.forEach(([ax, ay, az, bx, by, bz], i) => { const dx = bx - ax, dy = by - ay, dz = bz - az, len = Math.hypot(dx, dy, dz); q.setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(dx / len, dy / len, dz / len)); v.set((ax + bx) / 2, (ay + by) / 2 - 0.25, (az + bz) / 2); sc.set(len, 1, 1); m.compose(v, q, sc); W.setMatrixAt(i, m); });
    const Bm = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: T.bulb, toneMapped: false }), bulbs.length); Bm.name = 'tq587_fios_de_luz';
    bulbs.forEach((p, i) => { m.makeTranslation(p[0], p[1], p[2]); Bm.setMatrixAt(i, m); });
    for (const im of [L, C, W, Bm]) { im.frustumCulled = false; this.root.add(im); this.meshes.push(im); }
    this.lanternMesh = L; this.lanternPts = pts; this.bulbMesh = Bm;
  }
  _mergeSimple(list) { const B = new GB(); for (const g of list) B.add(g, 0, 0, 0, 0xffffff); return B.geometry(); }

  // ---------------------------------------------------------------- cerejeiras (sakura) e bordos + pétalas caindo
  _sakura() {
    const GY = this.GY, R = rng(33), trees = [];
    for (let z = -20; z > -134; z -= 11.5) { if (Math.abs(z - TQ.az) < 5 || SHOPS.some(s => Math.abs(z - s.dz) < 2.6)) continue; trees.push([TQ.mx - TQ.mw + 0.9, z, 0], [TQ.mx + TQ.mw - 0.9, z - 5.7, 0]); }
    for (const [x, z] of [[-572, -112], [-558, -86], [-572, -124], [-555, -132], [-590, -128.5], [-582, -124.5], [-554.5, -102], [-575, -90]]) trees.push([x, z, 0]);
    for (const [x, z] of [[-557, -98], [-574, -132]]) trees.push([x, z, 1]); // bordos vermelhos (momiji)
    this.treeCount = trees.length;
    const TB = new GB(); for (const [x, z] of trees) { const h = 2.4 + R() * 0.6; TB.cyl(x, GY + h / 2, z, 0.12, 0.2, h, 7, 0x4a3328, { rz: (R() - 0.5) * 0.18 }); TB.cyl(x + 0.4, GY + h - 0.2, z, 0.05, 0.09, 1.4, 5, 0x4a3328, { rz: -0.8 }); TB.cyl(x - 0.35, GY + h - 0.1, z + 0.2, 0.05, 0.09, 1.3, 5, 0x4a3328, { rz: 0.8, rx: 0.3 }); this.boxes.push(addCircle(x, z, 0.3)); }
    this._mesh(TB.geometry(), this.M.plain, 'tq587_troncos');
    const per = this.low ? 4 : 6, cl = new THREE.IcosahedronGeometry(1, 1);
    const C = new THREE.InstancedMesh(cl, new THREE.MeshStandardMaterial({ roughness: 0.9, emissive: this.isNeon ? 0x3a0a2a : 0x40121e, emissiveIntensity: 0.6 }), trees.length * per); C.name = 'tq587_copas_sakura';
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color(); let k = 0;
    const pinks = [0xffc0d6, 0xffb0c9, 0xffd6e6, 0xf9a8c6, 0xfff0f5], reds = [0xd8452b, 0xe86a2c, 0xc23020];
    for (const [x, z, maple] of trees) for (let i = 0; i < per; i++) { const a = i / per * 6.28 + R(), r = i === 0 ? 0 : 0.9 + R() * 0.5; v.set(x + Math.cos(a) * r, GY + 3.1 + R() * 0.9 + (i === 0 ? 0.6 : 0), z + Math.sin(a) * r); const sz = 0.85 + R() * 0.55; s.set(sz * 1.15, sz * 0.8, sz * 1.15); q.setFromEuler(new THREE.Euler(R(), R(), R())); m.compose(v, q, s); C.setMatrixAt(k, m); C.setColorAt(k, col.setHex(maple ? reds[(R() * 3) | 0] : pinks[(R() * 5) | 0])); k++; }
    C.frustumCulled = false; C.castShadow = !this.low; this.root.add(C); this.meshes.push(C); this.trees = trees;
    // pétalas: pontos que caem girando e voltam ao topo
    const N = this.low ? 260 : 620, pos = new Float32Array(N * 3); this.pet = { N, pos, ph: new Float32Array(N), base: [] };
    for (let i = 0; i < N; i++) { const t = trees[(R() * trees.length) | 0]; this.pet.base.push(t); pos[i * 3] = t[0] + (R() - 0.5) * 4; pos[i * 3 + 1] = GY + R() * 4; pos[i * 3 + 2] = t[1] + (R() - 0.5) * 4; this.pet.ph[i] = R() * 6.28; }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pm = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffc6da, size: 0.13, sizeAttenuation: true, transparent: true, opacity: 0.95, depthWrite: false })); pm.name = 'tq587_petalas'; pm.frustumCulled = false;
    this.root.add(pm); this.meshes.push(pm); this.petals = pm;
  }

  // ---------------------------------------------------------------- máquinas de venda automática (jidōhanbaiki)
  _vending() {
    const GY = this.GY, list = [[-646.5, -72.9, 0, -1], [-644.9, -72.9, 0, -1], [-605.4, -69.5, 1, 0], [-594.6, -56, -1, 0], [-594.6, -82.5, -1, 0], [-556.5, -72.9, 0, -1], [-605.4, -128, 1, 0]];
    const tex = canvasTex(128, 256, (g) => { g.fillStyle = '#e9f4ff'; g.fillRect(0, 0, 128, 256); g.fillStyle = '#16233a'; g.fillRect(0, 0, 128, 30); g.fillStyle = '#fff'; g.font = '900 18px ' + JPF; g.textAlign = 'center'; g.fillText('つめた〜い', 64, 21);
      const cols = ['#e63946', '#2a9d8f', '#f4a261', '#457b9d', '#8ac926', '#ff70a6']; for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) { const x = 8 + c * 23, y = 40 + r * 38; g.fillStyle = cols[(r * 5 + c) % 6]; g.fillRect(x, y, 16, 28); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + 2, y + 2, 4, 24); g.fillStyle = '#ff3b3b'; g.fillRect(x + 4, y + 31, 8, 3); }
      g.fillStyle = '#1b1b1b'; g.fillRect(10, 200, 108, 46); g.fillStyle = '#7ff6ff'; g.fillRect(84, 206, 26, 12); g.fillStyle = '#444'; g.fillRect(18, 226, 60, 14); });
    const body = new THREE.InstancedMesh(new THREE.BoxGeometry(1.0, 1.9, 0.75), new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.2 }), list.length); body.name = 'tq587_maquinas_venda';
    const front = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.86, 1.72), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), list.length); front.name = 'tq587_maquinas_venda_frente';
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(), cols = [0xd62828, 0x1d4ed8, 0xf1f1f1, 0x2a9d8f, 0xd62828, 0x6a4c93, 0x1d4ed8];
    list.forEach(([x, z, fx, fz], i) => { const ry = Math.atan2(fx, fz); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry); m.compose(new THREE.Vector3(x, GY + 0.95, z), q, new THREE.Vector3(1, 1, 1)); body.setMatrixAt(i, m); body.setColorAt(i, col.setHex(cols[i % cols.length]));
      m.compose(new THREE.Vector3(x + fx * 0.38, GY + 1.0, z + fz * 0.38), q, new THREE.Vector3(1, 1, 1)); front.setMatrixAt(i, m); const hw = fx ? 0.38 : 0.5, hd = fx ? 0.5 : 0.38; this._box(x - hw, z - hd, x + hw, z + hd, 1.9); });
    for (const im of [body, front]) { im.frustumCulled = false; this.root.add(im); this.meshes.push(im); }
    this.vendingCount = list.length; this.vendingPos = list;
  }

  // ---------------------------------------------------------------- jardim zen: santuário com sino, pagode, lago de carpas, tsukubai, lanternas de pedra
  _garden() {
    const GY = this.GY, B = new GB(), S = new GB(), Rf = new GB(), Gl = new GB(), T = this.TH;
    // muro baixo (tsuiji) no lado da avenida e do caminho
    B.box(-552.2, GY + 0.9, -108.5, 0.4, 1.8, 57, T.plaster); B.box(-552.2, GY + 1.85, -108.5, 0.7, 0.15, 57.4, 0x2a2e34); this._box(-552.4, -137, -552, -80, 1.8);
    // santuário (honden) com caixa de oferendas e corda do sino
    const sx = -565, sz = -133; B.box(sx, GY + 0.35, sz, 10, 0.7, 7.6, 0x8a8580); B.box(sx, GY + 2.5, sz - 0.4, 8.4, 3.6, 6, T.torii); B.box(sx, GY + 2.4, sz + 2.62, 6.6, 2.8, 0.1, 0xf7f1e3);
    for (const dx of [-4.1, -1.4, 1.4, 4.1]) B.cyl(sx + dx, GY + 2.4, sz + 2.9, 0.16, 0.16, 3.6, 10, T.torii);
    this._kawara(Rf, sx, sz, 11, 9.4, GY + 4.4, 2.4, 0); B.box(sx, GY + 0.95, sz + 3.6, 1.6, 0.8, 0.8, 0x4a2f22); B.box(sx, GY + 1.37, sz + 3.6, 1.7, 0.06, 0.9, 0x2a1a10);
    Gl.sph(sx, GY + 4.0, sz + 3.3, 0.24, 0xffd36b); B.cyl(sx, GY + 2.6, sz + 3.3, 0.05, 0.05, 2.6, 6, 0xd8442b); this._box(sx - 5, sz - 3.8, sx + 5, sz + 3.0, 4.3);
    for (const dx of [-3, 3]) { S.box(sx + dx, GY + 0.6, sz + 4.2, 0.7, 1.2, 0.7, 0x9a958c); S.box(sx + dx, GY + 1.5, sz + 4.2, 0.4, 0.6, 0.4, 0x9a958c); } // komainu estilizados (pedestais)
    // pagode de 3 andares (marco visual do jardim)
    const px = -557.6, pz = -110; for (let i = 0; i < 3; i++) { const w = 5 - i * 1.1, y = GY + i * 3.4; B.box(px, y + 1.4, pz, w, 2.8, w, i ? T.torii : 0xefe6d2); const r = new THREE.ConeGeometry((w + 2.4) * 0.72, 1.3, 4, 1, true); r.rotateY(Math.PI / 4); Rf.add(r, px, y + 3.25, pz, T.roof); Rf.box(px, y + 2.75, pz, w + 1.6, 0.18, w + 1.6, 0x2a2e34); }
    for (let i = 0; i < 6; i++) S.cyl(px, GY + 10.6 + i * 0.45, pz, 0.32 - i * 0.03, 0.32 - i * 0.03, 0.12, 10, 0xd8a34a); S.cyl(px, GY + 11.8, pz, 0.06, 0.06, 3.0, 6, 0xd8a34a);
    this._box(px - 2.6, pz - 2.6, px + 2.6, pz + 2.6, 11);
    // lago das carpas (koi) com margem de pedras
    const kx = -568.6, kz = -100, kr = 3.6, kd = 6.5; const wg = new THREE.CircleGeometry(1, 28); wg.rotateX(-Math.PI / 2); wg.scale(kr, 1, kd); const wm = new THREE.Mesh(wg, this.M.water); wm.position.set(kx, GY + 0.06, kz); wm.name = 'tq587_lago_koi'; this.root.add(wm); this.meshes.push(wm);
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; S.sph(kx + Math.cos(a) * (kr + 0.25), GY + 0.1, kz + Math.sin(a) * (kd + 0.25), 0.34 + (i % 3) * 0.08, 0x8f8a82, { sc: [1, 0.55, 1], hs: 5, ws: 7 }); }
    this._box(kx - kr, kz - kd, kx + kr, kz + kd, 1.0); this.pond = { x: kx, z: kz, rx: kr, rz: kd };
    B.box(kx + kr + 0.2, GY + 0.35, kz, 2.4, 0.12, 1.2, T.torii); // ponte de madeira em arco (decorativa)
    // tsukubai (bacia de pedra) com bambu
    const tx = -571, tz = -86.6; S.cyl(tx, GY + 0.3, tz, 0.55, 0.62, 0.6, 14, 0x7f7a72); const tw = new THREE.CircleGeometry(0.42, 16); tw.rotateX(-Math.PI / 2); const twm = new THREE.Mesh(tw, this.M.water); twm.position.set(tx, GY + 0.58, tz); this.root.add(twm); this.meshes.push(twm);
    B.cyl(tx + 0.7, GY + 0.9, tz, 0.05, 0.05, 1.0, 6, 0x6b8f3a, { rz: 1.1 }); B.cyl(tx + 1.2, GY + 0.5, tz, 0.06, 0.06, 1.0, 6, 0x6b8f3a); B.cyl(tx + 0.25, GY + 0.62, tz + 0.1, 0.02, 0.02, 0.5, 4, 0x8a5a3a, { rx: 0.4 });
    for (let i = 0; i < 5; i++) S.sph(tx - 0.8 + i * 0.4, GY + 0.08, tz + 0.9 + (i % 2) * 0.2, 0.2, 0x8f8a82, { sc: [1, 0.4, 1] });
    this.boxes.push(addCircle(tx, tz, 0.65)); this.tsukubai = { x: tx, z: tz };
    // lanternas de pedra (tōrō) e pedras do caminho
    for (const [x, z] of [[-568.5, -90], [-561.5, -90], [-568.5, -120], [-561.5, -120]]) { S.cyl(x, GY + 0.15, z, 0.45, 0.5, 0.3, 6, 0x9a958c); S.cyl(x, GY + 0.75, z, 0.14, 0.18, 0.9, 6, 0x9a958c); S.box(x, GY + 1.4, z, 0.55, 0.45, 0.55, 0x9a958c); Gl.box(x, GY + 1.4, z, 0.3, 0.25, 0.58, 0xffd9a0); S.cyl(x, GY + 1.8, z, 0.05, 0.5, 0.35, 4, 0x8a857c, { ry: Math.PI / 4 }); this.boxes.push(addCircle(x, z, 0.45)); }
    for (let z = -83; z > -126; z -= 1.6) S.cyl(-565 + Math.sin(z * 0.3) * 0.3, GY + 0.05, z, 0.45, 0.5, 0.08, 9, 0xb5b0a6);
    this._mesh(B.geometry(), this.M.gloss, 'tq587_santuario_pagode'); this._mesh(S.geometry(), this.M.plain, 'tq587_pedras_jardim'); this._mesh(Rf.geometry(), this.M.roof, 'tq587_telhados_jardim'); this._mesh(Gl.geometry(), this.M.glow, 'tq587_luzes_jardim', false);
    this.shrine = { x: sx, z: sz + 4.2 };
    // carpas koi (instanciadas, nadando)
    const fg = new THREE.SphereGeometry(0.16, 8, 6); fg.scale(0.6, 0.4, 1.8);
    const K = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ roughness: 0.4 }), 9); K.name = 'tq587_carpas'; const col = new THREE.Color(), kc = [0xff7a1a, 0xffffff, 0xff3b1a, 0xffd36b, 0xff7a1a, 0xffffff, 0x222222, 0xff5a1a, 0xffe0b0];
    for (let i = 0; i < 9; i++) K.setColorAt(i, col.setHex(kc[i])); K.frustumCulled = false; this.root.add(K); this.meshes.push(K); this.koi = K;
  }

  // ---------------------------------------------------------------- faixas: travessia na frente do portal + cruzamento diagonal estilo Shibuya
  _crossings() {
    const B = new GB(), y0 = surfaceY(-600, 0) + 0.035;
    for (let x = -605.5; x <= -594.5; x += 1.2) B.box(x, y0, 0, 0.6, 0.02, 12, 0xf4f4f4); // travessia para o portal
    const ix = -540, iz = 0, y1 = surfaceY(ix, iz) + 0.035; // cruzamento da Av. 4 Centro com a Rua 1 Centro
    for (const ry of [Math.PI / 4, -Math.PI / 4]) for (let a = -8; a <= 8; a += 1.25) B.box(ix + Math.cos(ry) * a, y1, iz - Math.sin(ry) * a, 0.55, 0.02, 3.4, 0xf4f4f4, { ry });
    for (const [dx, dz, ry] of [[0, -10, 0], [0, 10, 0], [-10, 0, Math.PI / 2], [10, 0, Math.PI / 2]]) for (let a = -5.5; a <= 5.5; a += 1.2) B.box(ix + dx + (ry ? 0 : a), y1, iz + dz + (ry ? a : 0), ry ? 3 : 0.6, 0.02, ry ? 0.6 : 3, 0xf4f4f4);
    const m = this._mesh(B.geometry(), this.M.plain, 'tq587_faixa_shibuya', false); m.castShadow = false; m.renderOrder = 1;
  }

  // ---------------------------------------------------------------- moradores: yukata/quimono estilizado e roupa urbana (instanciados)
  _npcsBuild() {
    const GY = this.GY, R = rng(77), geos = partGeos(), mat = bodyMat();
    const robeG = new THREE.CylinderGeometry(0.2, 0.27, 0.86, 10, 1, true); robeG.translate(0, 0.5, 0); const obiG = new THREE.CylinderGeometry(0.205, 0.205, 0.13, 10); obiG.translate(0, 1.0, 0);
    const route = [[-600.5, -15], [-600.5, -75], [-600.5, -133], [-640, -75], [-556, -75], [-565, -84], [-565, -118], [-585, -128.5]];
    const yuk = [0x2b3a6b, 0xb3123d, 0x355e3b, 0xf2e6c8, 0x6a4c93, 0x1d4e89, 0xd98c5f, 0xff9ec0], urb = [0x222222, 0xe8e8e8, 0x3a6ea5, 0x8a2be2, 0x2f2f3a, 0xff6b35];
    const L = [];
    const paths = [[0, 1, 2], [2, 1, 0], [3, 1, 4], [4, 1, 3], [1, 5, 6, 7], [7, 6, 5, 1], [0, 1, 4], [3, 1, 2]];
    for (let i = 0; i < (this.low ? 12 : 18); i++) { const p = paths[i % paths.length].map(k => route[k]); L.push({ kind: 'walk', path: p, seg: 0, t: R(), lane: (R() - 0.5) * 4, spd: 0.9 + R() * 0.5, yukata: R() < 0.55, man: R() < 0.5, ph: R() * 6.28, x: p[0][0], z: p[0][1], h: 0, sc: 0.92 + R() * 0.14 }); }
    const sit = (s, n) => { const I = this.interior[s]; if (!I) return; I.seats.slice(0, n).forEach((st, k) => L.push({ kind: 'sit', x: st.x, z: st.z, h: st.h, yukata: s === 'cha' || k % 2 === 0, man: k % 2 === 1, ph: R() * 6, sc: 0.95, shop: s, y: st.sit ? -0.32 : 0 })); };
    sit('lamen', 3); sit('cha', 3);
    // atendentes e visitantes parados
    L.push({ kind: 'stand', x: SHOP_BY.lamen.x0 + 2.4, z: -43, h: Math.PI / 2, yukata: false, man: true, ph: 1, sc: 1, mode: 'wave', shop: 'lamen' });
    L.push({ kind: 'stand', x: SHOP_BY.cha.x1 - 3.4, z: -39.5, h: -Math.PI / 2, yukata: true, man: false, ph: 2, sc: 0.97, mode: 'chat', shop: 'cha' });
    L.push({ kind: 'stand', x: -612, z: -110, h: -Math.PI / 2, yukata: true, man: true, ph: 3, sc: 1.02, mode: 'idle', shop: 'dojo' });
    L.push({ kind: 'stand', x: -588, z: -107, h: Math.PI, yukata: false, man: false, ph: 4, sc: 0.95, mode: 'phone', shop: 'arcade' }, { kind: 'stand', x: -585.5, z: -112, h: 0.3, yukata: false, man: true, ph: 5, sc: 1, mode: 'chat', shop: 'arcade' });
    L.push({ kind: 'stand', x: -566, z: -126.5, h: Math.PI, yukata: true, man: false, ph: 6, sc: 0.95, mode: 'idle' }, { kind: 'stand', x: -603.6, z: -20, h: 0, yukata: false, man: true, ph: 7, sc: 1, mode: 'phone' });
    const n = L.length; this.npcs = L;
    const mk = (geo, c, nm) => { const im = new THREE.InstancedMesh(geo, mat, c); im.name = nm; im.frustumCulled = false; im.castShadow = !this.low; this.root.add(im); this.meshes.push(im); return im; };
    const P = this.npcP = { torso: mk(geos.torso, n, 'tq587_npc_tronco'), head: mk(geos.head, n, 'tq587_npc_cabeca'), hair: mk(geos.hair, n, 'tq587_npc_cabelo'), legs: mk(geos.leg, n * 2, 'tq587_npc_pernas'), arms: mk(geos.arm, n * 2, 'tq587_npc_bracos'), robe: mk(robeG, n, 'tq587_npc_yukata'), obi: mk(obiG, n, 'tq587_npc_obi') };
    const col = new THREE.Color(), SK = [0xf1c9a5, 0xe0ac82, 0xc68642, 0x8d5524, 0xf6d7b8], HR = [0x111111, 0x2b1a10, 0x3a2a1a, 0x6b4a2a, 0xd8d0c0];
    L.forEach((p, i) => { const c = p.yukata ? yuk[i % yuk.length] : urb[i % urb.length]; P.torso.setColorAt(i, col.setHex(c)); P.robe.setColorAt(i, col.setHex(c)); P.obi.setColorAt(i, col.setHex(p.yukata ? [0xd8a34a, 0xb3123d, 0xf2e6c8, 0x2b3a6b][i % 4] : 0x111111));
      P.head.setColorAt(i, col.setHex(SK[i % SK.length])); P.hair.setColorAt(i, col.setHex(HR[i % HR.length])); for (const k of [0, 1]) { P.legs.setColorAt(i * 2 + k, col.setHex(p.yukata ? SK[i % SK.length] : [0x1f2a44, 0x333333, 0x5a4a3a][i % 3])); P.arms.setColorAt(i * 2 + k, col.setHex(p.yukata ? c : SK[i % SK.length])); } });
    this._m = new THREE.Matrix4(); this._b = new THREE.Matrix4(); this._qq = new THREE.Quaternion(); this._vv = new THREE.Vector3(); this._ss = new THREE.Vector3(); this._up = new THREE.Vector3(0, 1, 0); this._wd = new THREE.Matrix4().makeScale(1.14, 1, 1.08); this._zero = new THREE.Matrix4().makeScale(0, 0, 0);
    this._poseNpcs(0, 0);
  }
  _poseNpcs(dt, t) {
    const P = this.npcP; if (!P) return; const GY = this.GY;
    for (let i = 0; i < this.npcs.length; i++) {
      const p = this.npcs[i]; let mode = p.mode || 'idle', amt = 0;
      if (p.kind === 'walk') { const a = p.path[p.seg], b = p.path[p.seg + 1]; if (!b) { p.path.reverse(); p.seg = 0; p.t = 0; continue; }
        const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz) || 1; p.t += dt * p.spd / len; if (p.t >= 1) { p.t = 0; p.seg++; if (p.seg >= p.path.length - 1) { p.path.reverse(); p.seg = 0; } }
        const nx = -dz / len, nz = dx / len; p.x = a[0] + dx * p.t + nx * p.lane * 0.5; p.z = a[1] + dz * p.t + nz * p.lane * 0.5; p.h = Math.atan2(dx, dz); mode = 'walk'; amt = 0.6; p.ph += dt * p.spd * 5.2; }
      else if (p.kind === 'sit') { mode = 'sit'; p.ph += dt; } else p.ph += dt;
      const ps = poseFor(mode, p.ph, amt, 0, (i * 0.37) % 1);
      this._qq.setFromAxisAngle(this._up, p.h); this._vv.set(p.x, GY + 0.02 + ps.yOff + (p.y || 0), p.z); this._ss.setScalar(p.sc); this._b.compose(this._vv, this._qq, this._ss);
      const B = this._b; P.torso.setMatrixAt(i, p.man ? this._m.multiplyMatrices(B, this._wd) : B); P.head.setMatrixAt(i, B); P.hair.setMatrixAt(i, B);
      P.robe.setMatrixAt(i, p.yukata && mode !== 'sit' ? B : this._zero); P.obi.setMatrixAt(i, p.yukata ? B : this._zero);
      for (let k = 0; k < 2; k++) { this._m.makeRotationX(k ? ps.legR : ps.legL).setPosition(k ? 0.1 : -0.1, 0.93, 0); P.legs.setMatrixAt(i * 2 + k, this._m.premultiply(B)); }
      const aw = p.man ? 0.305 : 0.27; for (let k = 0; k < 2; k++) { this._m.makeRotationX(k ? ps.armR : ps.armL).setPosition(k ? aw : -aw, 1.49, 0); P.arms.setMatrixAt(i * 2 + k, this._m.premultiply(B)); }
    }
    for (const k in P) P[k].instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------- relíquias (pequenas, com brilho suave)
  _relicsBuild() {
    const GY = this.GY;
    const gold = new THREE.MeshStandardMaterial({ color: 0xffd36b, metalness: 0.85, roughness: 0.25, emissive: 0xffa31a, emissiveIntensity: 0.6 });
    const paper = new THREE.MeshStandardMaterial({ color: 0xf6efdc, roughness: 0.7, emissive: 0x6b4a20, emissiveIntensity: 0.3 }), red = new THREE.MeshStandardMaterial({ color: 0xd02010, roughness: 0.5, emissive: 0x500000, emissiveIntensity: 0.4 }), jade = new THREE.MeshStandardMaterial({ color: 0x3fbf7f, metalness: 0.3, roughness: 0.25, emissive: 0x0a5a30, emissiveIntensity: 0.7 });
    const halo = new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false });
    for (const r of RELICS) {
      const g = new THREE.Group(); g.name = 'tq587_reliquia_' + r.id;
      if (r.tipo === 'pergaminho') { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 10), paper); c.rotation.z = Math.PI / 2; g.add(c); for (const s of [-1, 1]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 10), red); k.rotation.z = Math.PI / 2; k.position.x = s * 0.22; g.add(k); } }
      else if (r.tipo === 'lanterna') { const l = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 9), gold); l.scale.set(1, 1.35, 1); g.add(l); }
      else if (r.tipo === 'sino') { const b = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8, 0, 6.283, 0, 1.9), gold); g.add(b); }
      else if (r.tipo === 'leque') { const f = new THREE.Mesh(new THREE.CircleGeometry(0.3, 14, 0, Math.PI * 0.8), new THREE.MeshStandardMaterial({ color: 0xff9ec0, side: THREE.DoubleSide, emissive: 0x501020, emissiveIntensity: 0.5 })); f.rotation.z = Math.PI * 0.1; g.add(f); }
      else if (r.tipo === 'daruma') { const d = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 9), red); d.scale.set(1, 1.15, 0.95); g.add(d); const fc = new THREE.Mesh(new THREE.CircleGeometry(0.09, 12), new THREE.MeshStandardMaterial({ color: 0xf6efdc })); fc.position.z = 0.152; fc.position.y = 0.03; g.add(fc); }
      else if (r.tipo === 'ficha') { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.035, 18), gold); f.rotation.x = Math.PI / 2; g.add(f); }
      else { const k = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), jade); k.scale.set(0.7, 0.55, 1.9); g.add(k); }
      const hm = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), halo); g.add(hm);
      const y = r.y != null ? r.y : (inShop(SHOP_BY.dojo, r.x, r.z) ? 1.6 : inShop(SHOP_BY.cha, r.x, r.z) ? 1.15 : 0.55);
      g.position.set(r.x, GY + y, r.z); g.visible = !this.found(r.id); this.root.add(g); this.relicObjs.push({ r, g, y: GY + y });
    }
  }

  // ---------------------------------------------------------------- manequins do dojô com as duas armaduras em exposição
  _mannequins() {
    const s = SHOP_BY.dojo, GY = this.GY; this.manq = {};
    [['samurai', s.x0 + 4.2, s.z0 + 5.2], ['ninja', s.x0 + 4.2, s.z1 - 7.2]].forEach(([id, x, z]) => {
      const m = this._dummyModel(); m.position.set(x, GY + 0.35, z); m.rotation.y = Math.PI / 2; m.name = 'tq587_manequim_' + id; this.root.add(m); m.updateMatrixWorld(true);
      const nodes = []; this._buildArmor(id, m, 1, nodes); const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.35, 16), this.M.plain); base.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Array(base.geometry.attributes.position.count * 3).fill(0.25), 3)); base.position.set(x, GY + 0.175, z); this.root.add(base);
      this._box(x - 0.6, z - 0.6, x + 0.6, z + 0.6, 2.2);
      this.manq[id] = { x, z, model: m, nodes };
      this.interior.dojo.spots.push({ id: 'manequim-' + id, x: x + 1.6, z, r: 1.9, txt: () => (this.armor === id ? '❎ Tirar a ' : this.unlocked(id) ? '✅ Vestir a ' : '🔒 ') + ARMORS[id].nome + (this.unlocked(id) || this.armor === id ? '' : ' — precisa de ' + ARMORS[id].requisito), act: () => this.toggleArmor(id) });
    });
  }
  _dummyModel() { // esqueleto simples com os mesmos nomes de ossos do avatar + corpo de madeira do manequim
    const root = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0xc89b6a, roughness: 0.6 });
    const bone = (name, parent, x, y, z) => { const b = new THREE.Object3D(); b.name = name; b.position.set(x, y, z); parent.add(b); return b; };
    const hips = bone('Hips', root, 0, 0.95, 0), ab = bone('Abdomen', hips, 0, 0.1, 0), torso = bone('Torso', ab, 0, 0.12, 0), head = bone('Head', torso, 0, 0.42, 0);
    for (const [s, sx] of [['L', 1], ['R', -1]]) { const ua = bone('UpperArm' + s, torso, sx * 0.2, 0.3, 0), la = bone('LowerArm' + s, ua, sx * 0.04, -0.28, 0), pa = bone('Palm' + s, la, 0, -0.25, 0); void pa;
      const ul = bone('UpperLeg' + s, hips, sx * 0.1, -0.05, 0), ll = bone('LowerLeg' + s, ul, 0, -0.42, 0), ft = bone('Foot' + s, ll, 0, -0.42, 0.02); void ft; }
    const parts = [[0.15, 0.36, 0.1, 0, 1.3, 0, 'b'], [0.11, 0.1, 0.1, 0, 1.68, 0, 's']]; for (const [a, b2, c, x, y, z, k] of parts) { const g = k === 's' ? new THREE.SphereGeometry(a, 12, 9) : new THREE.CylinderGeometry(a, c, b2, 12); const mm = new THREE.Mesh(g, wood); mm.position.set(x, y, z); root.add(mm); }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 8), wood); pole.position.y = 0.5; root.add(pole);
    root.userData.masc = true; return root;
  }

  // ---------------------------------------------------------------- armaduras originais (montadas nos ossos do avatar ou do manequim)
  _buildArmor(id, model, k, nodes) {
    const A = (bone, obj, off, rot) => { const o = attach(model, bone, obj, off, k, rot); if (o) nodes.push({ bone, obj: o }); return o; };
    const LT = (b, nx, r0, r1, m, ex, up) => { const o = limbTube(model, k, b, nx, r0, r1, m, ex, up); if (o) nodes.push({ bone: b, obj: o }); return o; };
    const Mt = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.45, metalness: 0.2 }, o));
    const grp = (...m) => { const g = new THREE.Group(); for (const x of m) if (x) g.add(x); return g; };
    const mesh = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; return o; };
    const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    if (id === 'samurai') { // kabuto com crista dourada, placas lacadas vermelhas e pretas, sode, kote, haidate, suneate e faixa
      const red = Mt(0xa3141c, { roughness: 0.28, metalness: 0.35 }), blk = Mt(0x141414, { roughness: 0.3, metalness: 0.4 }), gold = Mt(0xe0b04a, { metalness: 0.9, roughness: 0.22, emissive: 0x3a2400, emissiveIntensity: 0.4 }), cord = Mt(0x2b3a8a, { roughness: 0.7 }), cloth = Mt(0x3b1016, { roughness: 0.85, side: THREE.DoubleSide });
      const kab = grp(mesh(new THREE.SphereGeometry(0.16, 16, 10, 0, 6.283, 0, 1.6), blk, 0, 0, 0), mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 18), gold, 0, -0.005, 0),
        mesh(new THREE.CylinderGeometry(0.18, 0.27, 0.13, 18, 1, true, Math.PI * 0.62, Math.PI * 1.76), red, 0, -0.08, -0.01), mesh(new THREE.CylinderGeometry(0.27, 0.275, 0.018, 18, 1, true, Math.PI * 0.62, Math.PI * 1.76), gold, 0, -0.145, -0.01),
        mesh(bx(0.03, 0.03, 0.1), gold, 0, 0.1, 0.12), mesh(new THREE.ConeGeometry(0.035, 0.34, 4), gold, -0.12, 0.2, 0.14, 0.3, 0, 0.55), mesh(new THREE.ConeGeometry(0.035, 0.34, 4), gold, 0.12, 0.2, 0.14, 0.3, 0, -0.55),
        mesh(new THREE.CircleGeometry(0.045, 12), gold, 0, 0.06, 0.162), mesh(bx(0.2, 0.06, 0.05), blk, 0, -0.1, 0.13, 0.2, 0, 0));
      A('Head', kab, [0, 0.12, 0]);
      A('Head', grp(mesh(bx(0.15, 0.07, 0.04), red, 0, 0, 0), mesh(bx(0.12, 0.012, 0.045), gold, 0, -0.02, 0)), [0, -0.02, 0.11]); // menpo (meia máscara)
      const dou = grp(); for (let i = 0; i < 5; i++) { dou.add(mesh(new THREE.CylinderGeometry(0.2 - i * 0.004, 0.205 - i * 0.004, 0.072, 18, 1, true), i % 2 ? blk : red, 0, 0.16 - i * 0.075, 0)); dou.add(mesh(new THREE.TorusGeometry(0.203 - i * 0.004, 0.006, 4, 22), cord, 0, 0.125 - i * 0.075, 0, Math.PI / 2)); }
      dou.add(mesh(bx(0.24, 0.16, 0.03), red, 0, 0.27, 0.15, -0.2, 0, 0)); dou.add(mesh(new THREE.CircleGeometry(0.04, 14), gold, 0, 0.27, 0.168, -0.2)); A('Torso', dou, [0, 0.08, 0.01]);
      for (const [s, sx] of [['L', 1], ['R', -1]]) { const sode = grp(); for (let i = 0; i < 4; i++) sode.add(mesh(bx(0.17, 0.05, 0.2), i % 2 ? blk : red, sx * 0.02 * i, -i * 0.052, 0, 0, 0, sx * 0.18)); sode.add(mesh(bx(0.172, 0.012, 0.205), gold, 0, 0.028, 0, 0, 0, sx * 0.18)); A('UpperArm' + s, sode, [sx * 0.06, 0.02, 0]);
        A('LowerArm' + s, grp(mesh(new THREE.CylinderGeometry(0.058, 0.05, 0.2, 10), blk), mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 10), gold, 0, 0.08, 0), mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 10), gold, 0, -0.06, 0)), [0, -0.12, 0]);
        const hai = grp(); for (let i = 0; i < 3; i++) hai.add(mesh(bx(0.15, 0.06, 0.025), i % 2 ? blk : red, 0, -i * 0.065, 0)); A('UpperLeg' + s, hai, [0, -0.1, 0.1]);
        A('LowerLeg' + s, grp(mesh(bx(0.11, 0.26, 0.03), blk), mesh(bx(0.08, 0.012, 0.035), gold, 0, 0.06, 0), mesh(bx(0.08, 0.012, 0.035), gold, 0, -0.06, 0)), [0, -0.17, 0.065]); }
      const kus = grp(); for (const a of [-1.2, -0.4, 0.4, 1.2, 2.6, 3.7]) { const pl = grp(); for (let i = 0; i < 3; i++) pl.add(mesh(bx(0.13, 0.055, 0.02), i % 2 ? blk : red, 0, -i * 0.06, 0)); pl.position.set(Math.sin(a) * 0.2, -0.05, Math.cos(a) * 0.19); pl.rotation.y = a; kus.add(pl); } A('Hips', kus, [0, 0.02, 0]); // kusazuri (saiote de placas)
      A('Hips', mesh(new THREE.TorusGeometry(0.19, 0.022, 6, 24), Mt(0xe0b04a, { roughness: 0.5 }), 0, 0, 0, Math.PI / 2), [0, 0.1, 0]);
      A('Torso', mesh(new THREE.PlaneGeometry(0.42, 0.85, 1, 6), cloth, 0, 0, 0, 0.08), [0, -0.12, -0.2]); // capa/faixa nas costas
      A('Torso', grp(mesh(bx(0.03, 0.62, 0.02), gold, 0, 0, 0), mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.012, 14), Mt(0xb3123d, { roughness: 0.6 }), 0, 0.36, 0, Math.PI / 2)), [0.12, 0.25, -0.2], [0, 0, -0.1]); // sashimono (estandarte de costas, sem arma)
    } else { // Shinobi: traje escuro, capuz e máscara, faixa, ombreiras e braçadeiras, caneleiras com amarração
      const suit = Mt(0x15171d, { roughness: 0.85, metalness: 0.05, side: THREE.DoubleSide }), wrap = Mt(0x2a2d36, { roughness: 0.8 }), sash = Mt(this.isNeon ? 0x29f0ff : 0x7a1424, { roughness: 0.7, side: THREE.DoubleSide }), plate = Mt(0x2e3440, { roughness: 0.4, metalness: 0.6 }), eye = Mt(0x111111, { roughness: 0.3 });
      for (const s of ['L', 'R']) { LT('UpperArm' + s, 'LowerArm' + s, 0.068, 0.058, suit, 0.1, 0.03); LT('LowerArm' + s, 'Palm' + s, 0.058, 0.046, suit, 0, 0.03); LT('UpperLeg' + s, 'LowerLeg' + s, 0.098, 0.076, suit, 0.1, 0.02); LT('LowerLeg' + s, 'Foot' + s, 0.074, 0.06, suit, 0, 0.05); }
      A('Head', grp(mesh(new THREE.SphereGeometry(0.152, 16, 11, 0, 6.283, 0, 2.0), suit), mesh(bx(0.2, 0.09, 0.06), wrap, 0, -0.07, 0.1), mesh(bx(0.16, 0.03, 0.01), eye, 0, 0.005, 0.142), mesh(new THREE.PlaneGeometry(0.07, 0.3), sash, 0.02, -0.02, -0.16, 0.3, 0, 0.3), mesh(new THREE.PlaneGeometry(0.06, 0.26), sash, -0.03, -0.04, -0.16, 0.35, 0, -0.2)), [0, 0.1, 0]);
      A('Head', mesh(new THREE.TorusGeometry(0.152, 0.014, 6, 24), sash, 0, 0, 0, Math.PI / 2, 0, 0), [0, 0.16, 0]);
      A('Torso', grp(mesh(new THREE.CylinderGeometry(0.17, 0.18, 0.48, 16, 1, true), suit, 0, 0, 0), mesh(bx(0.06, 0.5, 0.03), wrap, 0.05, 0, 0.17, 0, 0, 0.55), mesh(bx(0.06, 0.5, 0.03), wrap, -0.05, 0, 0.17, 0, 0, -0.55)), [0, 0.12, 0.005]);
      A('Hips', grp(mesh(new THREE.TorusGeometry(0.18, 0.03, 6, 24), sash, 0, 0, 0, Math.PI / 2), mesh(new THREE.PlaneGeometry(0.08, 0.35), sash, 0.1, -0.16, -0.17, 0.1, 0, 0.12), mesh(new THREE.PlaneGeometry(0.08, 0.3), sash, 0.17, -0.14, -0.12, 0.1, 0.6, 0.2)), [0, 0.1, 0]);
      for (const [s, sx] of [['L', 1], ['R', -1]]) { A('UpperArm' + s, grp(mesh(new THREE.SphereGeometry(0.09, 12, 8, 0, 6.283, 0, 1.2), plate), mesh(bx(0.012, 0.06, 0.1), wrap, sx * 0.07, -0.02, 0)), [sx * 0.015, 0.03, 0]);
        const br = grp(mesh(new THREE.CylinderGeometry(0.06, 0.052, 0.17, 10), plate)); for (let i = 0; i < 3; i++) br.add(mesh(new THREE.TorusGeometry(0.06, 0.007, 4, 16), wrap, 0, -0.06 + i * 0.06, 0, Math.PI / 2)); A('LowerArm' + s, br, [0, -0.12, 0]);
        const sh = grp(mesh(bx(0.1, 0.24, 0.025), plate)); for (let i = 0; i < 4; i++) sh.add(mesh(new THREE.TorusGeometry(0.072, 0.006, 4, 16), wrap, 0, -0.1 + i * 0.065, -0.03, Math.PI / 2)); A('LowerLeg' + s, sh, [0, -0.17, 0.06]);
        A('Foot' + s, mesh(new THREE.BoxGeometry(0.1, 0.07, 0.22), suit), [0, -0.01, 0.05]); }
    }
    return nodes;
  }
  _clearArmor() { for (const n of this._armNodes) { if (n.obj && n.obj.parent) n.obj.parent.remove(n.obj); n.obj && n.obj.traverse(o => { if (o.isMesh) { o.geometry && o.geometry.dispose(); } }); } this._armNodes = []; }
  _applyArmorToHero() {
    this._clearArmor(); const G = this.G, hero = G.hero, model = hero && hero.rig && hero.rig.model; this._armModel = model || null; if (!model || !this.armor) return;
    const k = ((hero.def && hero.def.height) || 1.72) / 1.72; this._buildArmor(this.armor, model, k, this._armNodes);
  }
  toggleArmor(id) { if (this.armor === id) return this.unequip(); return this.equip(id); }
  equip(id, silent) {
    const A = ARMORS[id]; if (!A) return false; const G = this.G;
    if (!this.unlocked(id)) { if (!silent) this._toast('🔒 ' + A.nome + ': encontre ' + A.requisito + ' no Distrito Tóquio.', 2600); return false; }
    const ex = G.armaduras519 || (G.nov && G.nov.get && G.nov.get('armaduras519')); if (ex && ex.isArmorEquipped && ex.isArmorEquipped()) { try { ex.equip('normal', true); } catch (e) { } }
    this.armor = id; this.data.arm = id; this._persist(); this._applyArmorToHero();
    if (!silent) { this._toast(A.icon + ' ' + A.nome + ' equipada! ' + A.efeito + '.', 3000); G.audio && G.audio.chime && G.audio.chime('win'); }
    this._refreshPhone(); return true;
  }
  unequip(silent) { const had = this.armor; this.armor = null; this.data.arm = null; this._persist(); this._clearArmor(); if (had && !silent) this._toast('🧑 Armadura guardada. Visual normal de volta.', 1800); this._refreshPhone(); return true; }
  armorStatus() {
    let meshes = 0; const bones = new Set(); for (const n of this._armNodes) { bones.add(n.bone); n.obj.traverse(o => { if (o.isMesh) meshes++; }); }
    const p = this.G.player; return { armor: this.armor, meshes, bones: [...bones], onHero: !!(this._armModel && this._armNodes.length && this._armNodes.every(n => { let o = n.obj; while (o && o !== this._armModel) o = o.parent; return o === this._armModel; })), speedMul: this.speedMul(), jumpMul: this.jumpMul(), smokePuffs: this.fx.smoke, rings: this.fx.rings, energySaved: +(this.fx.saved || 0).toFixed(2), unlocked: { samurai: this.unlocked('samurai'), ninja: this.unlocked('ninja') }, vehicle: !!(p && p.vehicle) };
  }
  speedMul() { const A = this.armor && ARMORS[this.armor]; const p = this.G.player; if (p && p.vehicle) return 1; return (A ? A.speed : 1) * (this.buff.t > 0 ? this.buff.k : 1); }
  jumpMul() { const A = this.armor && ARMORS[this.armor]; return A ? A.jump : 1; }
  _hookPlayer() {
    const G = this.G, gf = G.gifts; if (!gf || gf._tq587) return; gf._tq587 = true;
    if (typeof gf.speedK === 'function') { const o = gf.speedK.bind(gf); gf.speedK = () => o() * this.speedMul(); }
    if (typeof gf.jumpV === 'function') { const o = gf.jumpV.bind(gf); gf.jumpV = () => { const v = o() * this.jumpMul(); if (this.armor) this._onJump(); return v; }; }
  }
  _onJump() { const p = this.G.player; if (!p || p.vehicle) return; if (this.armor === 'ninja') this._puff(p.x, p.y, p.z, 8); else if (this.armor === 'samurai') { const P = this.G.powers; if (P && P.ring) { P.ring(p.x, p.y + 0.05, p.z, 0xffd36b, 2.4, 0.5); this.fx.rings++; } } }
  _smokeBuild() { const N = 36; const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshBasicMaterial({ color: this.isNeon ? 0x9a8cff : 0xb9bcc4, transparent: true, opacity: 0.5, depthWrite: false }), N); im.name = 'tq587_fumaca_ninja'; im.frustumCulled = false; const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < N; i++) im.setMatrixAt(i, z); this.G.scene.add(im); this.smokeIM = im; this._sm = []; for (let i = 0; i < N; i++) this._sm.push({ t: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }); this._smi = 0; }
  _puff(x, y, z, n) { if (!this._sm) return; for (let i = 0; i < n; i++) { const s = this._sm[this._smi++ % this._sm.length]; const a = Math.random() * 6.283; s.t = 0.9; s.x = x; s.y = y + 0.3; s.z = z; s.vx = Math.cos(a) * 1.4; s.vz = Math.sin(a) * 1.4; s.vy = 0.5 + Math.random() * 0.6; } this.fx.smoke++; }
  _updSmoke(dt) { if (!this.smokeIM) return; const m = this._m || new THREE.Matrix4(); let any = false; for (let i = 0; i < this._sm.length; i++) { const s = this._sm[i]; if (s.t > 0) { s.t -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.vx *= 0.94; s.vz *= 0.94; const k = Math.max(0, s.t) > 0 ? 0.6 + (0.9 - s.t) * 2.2 : 0; m.makeScale(k, k, k).setPosition(s.x, s.y, s.z); any = true; } else m.makeScale(0, 0, 0); this.smokeIM.setMatrixAt(i, m); } if (any || this._smAny) this.smokeIM.instanceMatrix.needsUpdate = true; this._smAny = any; }

  // ---------------------------------------------------------------- cardápios, fliperama e bônus
  openMenu(kind) {
    const items = kind === 'lamen' ? [['🍜 Lámen Lua Cheia', 8, 'energia cheia + bônus de corrida (+10% por 90 s)', 1.1, 90], ['🥟 Guioza na chapa', 6, 'energia cheia', 1, 0], ['🍢 Espetinhos yakitori', 7, 'energia cheia + corrida +5% por 60 s', 1.05, 60], ['🍵 Chá verde gelado', 3, 'energia cheia', 1, 0]]
      : [['🍵 Matcha cerimonial', 5, 'energia cheia + foco (+8% por 120 s)', 1.08, 120], ['🍡 Dango tricolor', 4, 'energia cheia', 1, 0], ['🍥 Wagashi de feijão', 4, 'energia cheia', 1, 0], ['🧊 Raspadinha de matcha', 5, 'energia cheia + corrida +5% por 60 s', 1.05, 60]];
    const s = SHOP_BY[kind === 'lamen' ? 'lamen' : 'cha'];
    this._panel(s.icon + ' ' + s.nome + ' · ' + s.jp, 'Escolha no cardápio (pago com o seu dinheiro do jogo):', items.map(([n, $, d, k, t]) => ({ t: n + ' — $' + $, sub: d, on: () => this.buy(kind, n, $, k, t) })));
    return true;
  }
  buy(kind, nome, price, k, t) {
    const G = this.G, sv = G.save; if (!sv || !(sv.money >= price)) { this._toast('💸 ' + nome + ' custa $' + price + '. Encontre as relíquias do Distrito Tóquio para ganhar dinheiro!', 2600); return false; }
    G.addMoney(-price); this.data.food++; this._persist();
    const V = G.moedas; if (V && V.eat) { try { V.eat(kind === 'lamen' ? 60 : 40); } catch (e) { } }
    if (t > 0) this.buff = { t, k, nome };
    this._toast(nome + ' servido! Itadakimasu! ' + (t > 0 ? '⚡ Bônus ativo por ' + t + ' s.' : '⚡ Energia recarregada.'), 2600); G.audio && G.audio.chime && G.audio.chime('coin'); this._closePanel(); return true;
  }
  playArcade(i) {
    const now = performance.now(); if (this._arcT && now - this._arcT < 4000) { this._toast('🕹️ Aguarde a próxima partida…', 1200); return true; } this._arcT = now;
    const names = ['Cometa Pixel', 'Dragão de Neon', 'Corrida Estelar', 'Ninja Saltitante']; const pts = 200 + Math.floor(Math.random() * 800); const fol = Math.round(pts / 80);
    this.G.addFollowers && this.G.addFollowers(fol); this.arcadeBest = Math.max(this.arcadeBest || 0, pts); this._toast('🕹️ ' + names[i % 4] + ': ' + pts + ' pontos! +' + fol + ' seguidores.', 2400); this.G.audio && this.G.audio.chime && this.G.audio.chime('start'); return true;
  }

  // ---------------------------------------------------------------- relíquias: coleta a pé
  collect(r) {
    if (this.found(r.id)) return false; const G = this.G; this.data.f.push(r.id); G.addMoney && G.addMoney(r.$); G.addFollowers && G.addFollowers(10);
    const o = this.relicObjs.find(o => o.r.id === r.id); if (o) o.g.visible = false; G.audio && G.audio.chime && G.audio.chime('win');
    let msg = '✨ Relíquia encontrada: ' + r.nome + ' (+$' + r.$ + ') · ' + this.data.f.length + '/' + RELICS.length;
    for (const id of ['samurai', 'ninja']) if (ARMORS[id].precisa.includes(r.id) && this.unlocked(id)) msg += ' · 🔓 ' + ARMORS[id].nome + ' desbloqueada! Vista no Dojô Vento Sereno ou no celular (Avatar).';
    if (this.data.f.length === RELICS.length && !this.data.done) { this.data.done = true; G.addMoney && G.addMoney(500); G.addFollowers && G.addFollowers(200); msg += ' · 🏆 Coleção Tóquio completa! +$500'; }
    this._persist(); this._toast(msg, 3600); this._refreshPhone(); return true;
  }

  // ---------------------------------------------------------------- interface (sem innerHTML)
  _toast(t, ms) { const u = this.G.ui; if (u && u.toast) u.toast(String(t).replace(/[<>&]/g, ''), ms); }
  _el(tag, cls, txt, parent) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (parent) parent.appendChild(e); return e; }
  _ui() {
    if (this.hint) return; const T = this.TH;
    const st = document.createElement('style'); st.id = 'tq587css';
    st.textContent = '.tq587h{position:fixed;z-index:39;left:50%;bottom:calc(132px + env(safe-area-inset-bottom));transform:translateX(-50%);display:none;max-width:78vw;background:rgba(14,10,12,.78);color:#fff;border:1px solid ' + T.accent + ';border-radius:10px;padding:5px 11px;font:600 12px system-ui,sans-serif;text-align:center;pointer-events:none;white-space:normal}@media (pointer:coarse),(max-width:820px){.tq587h{bottom:auto;top:calc(30vh + env(safe-area-inset-top));max-width:70vw}}'
      + '.tq587p{position:fixed;z-index:60;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,94vw);max-height:82vh;display:none;flex-direction:column;background:rgba(18,12,14,.96);color:#eee;border:2px solid ' + T.accent + ';border-radius:16px;font:14px system-ui,sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.6)}'
      + '.tq587p h3{margin:12px 46px 2px 14px;font-size:16px;color:' + T.accent2 + '}.tq587p p{margin:2px 14px 6px;opacity:.8;font-size:12.5px}.tq587p .x{position:absolute;right:8px;top:6px;width:34px;height:34px;border-radius:50%;border:0;background:#333;color:#fff;font-size:18px}'
      + '.tq587p .ls{overflow-y:auto;margin:6px 12px 12px;display:grid;gap:6px}.tq587p .ls button{text-align:left;padding:9px 11px;border-radius:10px;border:1px solid #4a3a3e;background:#221a1d;color:#eee;font:600 13px system-ui;line-height:1.35}.tq587p .ls button small{display:block;font-weight:400;opacity:.75}'
      + '.tq587s{margin-top:12px;padding-top:10px;border-top:1px solid rgba(255,255,255,.14)}.tq587s h4{margin:0 0 6px;font-size:13px;color:' + T.accent2 + '}.tq587s .g{display:grid;gap:6px}.tq587s button{width:100%;padding:8px 10px;border-radius:11px;border:1px solid rgba(255,255,255,.16);background:rgba(30,20,24,.85);color:#fff;text-align:left;font:600 12.5px system-ui}.tq587s button.on{border-color:' + T.accent + ';background:rgba(70,20,34,.9)}.tq587s small{display:block;font-weight:400;opacity:.75}';
    document.head.appendChild(st);
    this.hint = this._el('div', 'tq587h', '', document.body); this.hint.id = 'tq587hint';
    const p = this.panel = this._el('div', 'tq587p', null, document.body); p.id = 'tq587panel';
    const x = this._el('button', 'x', '✕', p); x.type = 'button'; x.onclick = () => this._closePanel();
    this.pT = this._el('h3', null, '', p); this.pS = this._el('p', null, '', p); this.pL = this._el('div', 'ls', null, p);
  }
  _panel(title, sub, items) { this._ui(); this.pT.textContent = title; this.pS.textContent = sub; this.pL.replaceChildren(); for (const it of items) { const b = this._el('button', null, it.t, this.pL); b.type = 'button'; if (it.sub) this._el('small', null, it.sub, b); b.onclick = () => it.on(); } this.panel.style.display = 'flex'; this.panelOpen = true; }
  _closePanel() { if (this.panel) this.panel.style.display = 'none'; this.panelOpen = false; }
  _hookPhone() {
    const ui = this.G.ui; if (!ui || ui._tq587 || typeof ui.phonePage !== 'function') return; ui._tq587 = true;
    const op = ui.phonePage.bind(ui); ui.phonePage = (p) => { if (p === 'toquio587') { op('avatar'); this._mountPhone(); const s = document.getElementById('tq587Sec'); s && s.scrollIntoView && s.scrollIntoView({ block: 'start' }); return; } op(p); if (p === 'avatar') this._mountPhone(); };
    if (typeof ui.phoneHome === 'function') { const oh = ui.phoneHome.bind(ui); ui.phoneHome = () => { oh(); const apps = document.querySelector('#phBody .apps'); if (!apps || apps.querySelector('[data-p="toquio587"]')) return; const b = document.createElement('button'); b.className = 'app'; b.dataset.p = 'toquio587'; const i = document.createElement('i'); i.style.background = 'linear-gradient(135deg,#d2381e,#ffb3cc)'; i.textContent = '⛩️'; b.appendChild(i); b.appendChild(document.createTextNode('Tóquio')); b.onclick = () => ui.phonePage('toquio587'); apps.appendChild(b); }; }
  }
  _mountPhone() {
    const body = document.getElementById('phBody'); if (!body) return; const old = document.getElementById('tq587Sec'); if (old) old.remove();
    const sec = this._el('div', 'tq587s', null, body); sec.id = 'tq587Sec'; this._el('h4', null, '⛩️ ' + this.TH.nome + ' · ' + this.TH.jp, sec);
    this._el('small', null, 'Relíquias: ' + this.data.f.length + '/' + RELICS.length + (this.data.done ? ' · coleção completa 🏆' : ''), sec);
    const g = this._el('div', 'g', null, sec);
    for (const id of ['samurai', 'ninja']) { const A = ARMORS[id], u = this.unlocked(id), on = this.armor === id; const b = this._el('button', on ? 'on' : null, (u ? (on ? '❎ Tirar ' : '✅ Vestir ') : '🔒 ') + A.icon + ' ' + A.nome, g); b.type = 'button'; b.dataset.tq = id; this._el('small', null, u ? A.efeito : 'Desbloqueie com ' + A.requisito, b); b.onclick = () => { this.toggleArmor(id); }; }
    const go = this._el('button', null, '🧭 Ir ao portal do ' + this.TH.nome, g); go.type = 'button'; go.dataset.tq = 'go'; this._el('small', null, 'Rua 1 Centro, entre a Av. 5 e a Av. 4 do Centro', go); go.onclick = () => { const ui = this.G.ui; ui && ui.closePhone && ui.closePhone(); this.goTo('portal'); };
  }
  _refreshPhone() { if (document.getElementById('tq587Sec')) this._mountPhone(); }
  goTo(where) { const G = this.G; if (G.player && G.player.vehicle && where !== 'portal') G.leaveCar && G.leaveCar(true); const P = { portal: [-600, -6, Math.PI], rua: [-600, -30, Math.PI], beco: [-630, -75, Math.PI / 2], jardim: [-565, -84, Math.PI] }; for (const s of SHOPS) P[s.id] = [s.door === 'E' ? s.x1 + 1.5 : s.x0 - 1.5, s.dz, s.door === 'E' ? -Math.PI / 2 : Math.PI / 2]; const d = P[where] || P.portal; G.teleport(d[0], d[1], d[2]); return d; }
  _drawMap(g, X, Z) { g.save(); g.fillStyle = this.isNeon ? 'rgba(255,63,168,.55)' : 'rgba(210,56,30,.5)'; g.fillRect(X(TQ.x0), Z(TQ.z0), X(TQ.x1) - X(TQ.x0), Z(TQ.z1) - Z(TQ.z0)); g.fillStyle = '#fff'; g.font = '16px sans-serif'; g.textAlign = 'center'; g.fillText('⛩️', X(TQ.cx), Z(TQ.cz) + 6); g.font = 'bold 10px sans-serif'; g.fillText('Tóquio', X(TQ.cx), Z(TQ.cz) + 18); g.restore(); }

  // ---------------------------------------------------------------- interação (tecla de ação)
  _nearSpot() {
    const p = this.G.player; if (!p || p.vehicle || !this.built || !inTQ(p.x, p.z, 4)) return null; let best = null, bd = 1e9;
    for (const k in this.interior) for (const s of this.interior[k].spots) { const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < s.r && d < bd) { bd = d; best = s; } }
    if (!best && this.shrine && Math.hypot(p.x - this.shrine.x, p.z - this.shrine.z) < 2.6) best = { id: 'sino', txt: '🔔 Tocar o sino do santuário', act: () => { this.G.audio && this.G.audio.chime && this.G.audio.chime('win'); this._toast('🔔 O sino ecoa pelo jardim. Boa sorte nas corridas!', 2200); return true; } };
    if (!best && this.mapBoard && Math.hypot(p.x - this.mapBoard.x, p.z - this.mapBoard.z) < 2.4) best = { id: 'mapa', txt: '🗺️ Ver o mapa do ' + this.TH.nome, act: () => { this._panel('🗺️ ' + this.TH.nome + ' · ' + this.TH.jp, 'Escolha um lugar do quarteirão:', [['portal', '⛩️ Portal Torii (entrada)'], ['lamen', '🍜 Lámen Lua Cheia'], ['cha', '🍵 Casa de Chá Folha de Jade'], ['dojo', '🏯 Dojô Vento Sereno (armaduras)'], ['arcade', '🕹️ Fliperama Pixel Sakura'], ['beco', '🏮 Beco das Lanternas'], ['jardim', '🌸 Jardim Zen e Santuário']].map(([k, t]) => ({ t, on: () => { this._closePanel(); this.goTo(k); } }))); return true; } };
    return best;
  }
  act() { if (!this.built) return false; const s = this._nearSpot(); if (!s) return false; s.act(); return true; }

  // remove a vegetação sorteada pela cidade dentro do quarteirão (as torres antigas não existem mais aqui)
  _cleanGreens() {
    const G = this.G, z = new THREE.Matrix4().makeScale(0, 0, 0), m = new THREE.Matrix4(), v = new THREE.Vector3(); let n = 0;
    const C = G.nov && G.nov.get ? G.nov.get('cidade') : null;
    if (C && C.inst) for (const it of C.inst) if (inTQ(it.x, it.z, 1) && !it._tq587) { it._tq587 = true; it.m = z.clone(); it.down = true; it.back = 1e9; }
    if (C && C.grid) for (const [k, gl] of C.grid) { const f = gl.filter(it => !it._tq587); if (f.length !== gl.length) C.grid.set(k, f); }
    G.scene.traverse(o => { if (!o.isInstancedMesh || o.name !== 'verde499') return; let ch = false; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); v.setFromMatrixPosition(m); if (inTQ(v.x, v.z, 1) && m.elements[0] !== 0) { o.setMatrixAt(i, z); ch = true; n++; } } if (ch) o.instanceMatrix.needsUpdate = true; });
    this.greensRemoved = (this.greensRemoved || 0) + n; return n;
  }

  // ---------------------------------------------------------------- quadro a quadro
  update(dt, t, camera) {
    const G = this.G; this._age = (this._age || 0) + dt;
    if (!this.built) { const p0 = G.player; const near = p0 && Math.hypot(p0.x - TQ.cx, p0.z - TQ.cz) < 500; if (this._age < 3 && !near) return; const t0 = performance.now(); while (!this.built && performance.now() - t0 < 6) { const r = this._gen.next(); if (r.done) break; } if (!this.built) return; }
    this._ui();
    this._cleanT = (this._cleanT || 0) - dt; if (this._cleanT <= 0) { this._cleanT = this._age < 90 ? 2 : 20; this._cleanGreens(); }
    const cam = camera || G.camera, cx = cam ? cam.position.x : 0, cz = cam ? cam.position.z : 0, dCam = Math.hypot(cx - TQ.cx, cz - TQ.cz);
    this.root.visible = dCam < 900; const near = dCam < 220;
    for (const k in this.interior) { const I = this.interior[k]; I.group.visible = Math.hypot(cx - (I.s.x0 + I.s.x1) / 2, cz - (I.s.z0 + I.s.z1) / 2) < 70; }
    const night = !!(G.env && G.env.night); if (night !== this._night) { this._night = night; this.M.facade.emissiveIntensity = night ? 0.85 : 0.2; this.M.shoji.emissiveIntensity = night ? 0.55 : 0.22; this.M.banner.emissiveIntensity = night ? 0.4 : 0.18; if (this.lanternMesh) this.lanternMesh.material.color.setScalar(night ? 1.15 : 0.92); }
    const p = G.player;
    if (near) {
      // pétalas
      const P = this.pet, pos = P.pos, GY = this.GY; for (let i = 0; i < P.N; i++) { P.ph[i] += dt * 1.7; pos[i * 3 + 1] -= dt * (0.32 + (i % 5) * 0.04); pos[i * 3] += Math.sin(P.ph[i]) * dt * 0.35 + dt * 0.12; pos[i * 3 + 2] += Math.cos(P.ph[i] * 0.7) * dt * 0.25; if (pos[i * 3 + 1] < GY + 0.04) { const tr = P.base[i]; pos[i * 3] = tr[0] + (Math.random() - 0.5) * 3.6; pos[i * 3 + 1] = GY + 3.2 + Math.random() * 1.2; pos[i * 3 + 2] = tr[1] + (Math.random() - 0.5) * 3.6; } }
      this.petals.geometry.attributes.position.needsUpdate = true;
      // carpas
      if (this.koi && this.pond) { const m = this._m, q = this._qq, v = this._vv, s = this._ss.set(1, 1, 1); for (let i = 0; i < 9; i++) { const a = t * (0.25 + i * 0.03) + i * 0.7, r = 0.45 + (i % 3) * 0.17; v.set(this.pond.x + Math.cos(a) * this.pond.rx * r, GY + 0.0, this.pond.z + Math.sin(a) * this.pond.rz * r); q.setFromAxisAngle(this._up, Math.atan2(-Math.sin(a) * this.pond.rx, Math.cos(a) * this.pond.rz) + Math.sin(t * 3 + i) * 0.2); m.compose(v, q, s); this.koi.setMatrixAt(i, m); } this.koi.instanceMatrix.needsUpdate = true; }
      this._poseNpcs(dt, t);
      // relíquias girando + coleta a pé
      for (const o of this.relicObjs) { if (!o.g.visible) continue; o.g.rotation.y += dt * 1.6; o.g.position.y = o.y + Math.sin(t * 2.2 + o.r.x) * 0.06; if (p && !p.vehicle && Math.hypot(p.x - o.r.x, p.z - o.r.z) < 1.7 && Math.abs(p.y - o.y) < 2.6) this.collect(o.r); }
    }
    // zona do quarteirão / lojas
    const inside = p && inTQ(p.x, p.z); if (inside && this.zone !== 'tq') { this.data.v++; this._toast('⛩️ Bem-vindo ao ' + this.TH.nome + ' · ' + this.TH.jp + ' — Rua Sakura, Beco das Lanternas, 4 lojas e um jardim zen.', 3200); }
    this.zone = inside ? 'tq' : null; const shop = inside ? SHOPS.find(s => inShop(s, p.x, p.z)) : null; if (shop && shop !== this.shopIn) this._toast(shop.icon + ' ' + shop.nome + ' · ' + shop.jp + ' — ' + shop.tipo, 2200); this.shopIn = shop || null;
    // dica de ação (não captura toques)
    const sp = inside ? this._nearSpot() : null; if (this.hint) { const txt = sp ? (typeof sp.txt === 'function' ? sp.txt() : sp.txt) + ' · E / ▶' : ''; if (txt !== this._hintTxt) { this._hintTxt = txt; this.hint.textContent = txt; this.hint.style.display = txt ? 'block' : 'none'; } }
    if (this.panelOpen && !inside) this._closePanel();
    // armadura: segue o avatar (troca de personagem), conflito com as exo-armaduras, efeitos
    const hero = G.hero, model = hero && hero.rig && hero.rig.model;
    if (this.data.arm && !this.armor && model && this.unlocked(this.data.arm)) this.equip(this.data.arm, true);
    if (this.armor && model && model !== this._armModel) this._applyArmorToHero();
    const ex = G.armaduras519; if (this.armor && ex && ex.isArmorEquipped && ex.isArmorEquipped()) { this.unequip(true); this._toast('🛡️ Exo-Armadura equipada: a armadura do Distrito Tóquio foi guardada.', 2200); }
    if (this.armor === 'samurai' && G.moedas && G.moedas.st) { const e = G.moedas.st.e; if (this._lastE != null && e < this._lastE && this._lastE - e < 5) { const back = (this._lastE - e) * 0.5; G.moedas.st.e = e + back; this.fx.saved = (this.fx.saved || 0) + back; } this._lastE = G.moedas.st.e; } else this._lastE = null;
    if (this.armor === 'ninja' && p && !p.vehicle && p.grounded && Math.hypot(p.vx || 0, p.vz || 0) > 8.5) { this._trail = (this._trail || 0) - dt; if (this._trail <= 0) { this._trail = 0.35; this._puff(p.x, p.y - 0.2, p.z, 2); } }
    this._updSmoke(dt);
    if (this.buff.t > 0) this.buff.t = Math.max(0, this.buff.t - dt);
  }

  // ---------------------------------------------------------------- inspeção para os testes
  inspect() {
    const meshNames = new Set(this.meshes.map(m => m.name)); let tris = 0; for (const m of this.meshes) { const g = m.geometry; if (g) tris += ((g.index ? g.index.count : g.attributes.position.count) / 3) * (m.isInstancedMesh ? m.count : 1); }
    const shops = {}; for (const k in this.interior) { const I = this.interior[k]; shops[k] = { nome: I.s.nome, jp: I.s.jp, furn: I.furn, seats: I.seats.length, spots: I.spots.length, meshes: I.group.children.length, door: I.s.door, dz: I.s.dz }; }
    return { built: this.built, nome: this.TH.nome, jp: this.TH.jp, gate: this.gate, area: TQ, lanterns: this.lanternCount, wires: this.wireCount, bulbs: this.bulbCount, noren: this.norenCount, nobori: this.noboriCount, signs: this.signCount, trees: this.treeCount, petals: this.pet ? this.pet.N : 0,
      vending: this.vendingCount, torii: this.toriiCount, shops, npcs: this.npcs.length, npcYukata: this.npcs.filter(n => n.yukata).length, npcWalk: this.npcs.filter(n => n.kind === 'walk').length, relics: RELICS.length, found: this.data.f.length, colliders: this.boxes.length, meshes: this.meshes.length, tris: Math.round(tris),
      instanced: this.meshes.filter(m => m.isInstancedMesh).length, names: [...meshNames], koi: this.koi ? this.koi.count : 0, buildings: (this.bldgs || []).length };
  }
}
