// t476: estabelecimentos da orla com interior (café, lanchonete, surf shop, sorveteria). Fachada leve (caixas fundidas numa malha por material)
// sempre; o INTERIOR (balcão, mesas, cadeiras, prateleiras, produtos, luzes e figurantes) só é montado quando você chega perto e é desmontado
// quando se afasta. Móveis e figurantes são instanciados (poucas chamadas de desenho). Entra a pé pela porta (ou botão "Entrar" no celular / E).
import * as THREE from 'three';
import { addBox, HOOKS, surfaceY } from './world.js';
import { canvasTex } from './util.js';
import { partGeos, poseFor, bodyMat } from './people.js';
const $ = (id) => document.getElementById(id);

// ---- tema (o Neon Distrito troca só este bloco)
export const ESTAB = {
  x0: 265, x1: 289, H: 6.2, money: '🪙', avoid: [[291, 60]], /* marcador da oficina na calçada: o letreiro desvia dele */ neon: false,
  shops: [
    { id: 'cafe', kind: 'cafe', name: 'Café Maré', short: 'CAFÉ MARÉ', sub: 'CAFÉ · PÃO DE QUEIJO · BOLO', icon: '☕', z0: 21, z1: 47, wall: 0xf3e6d6, facade: 0xe9c9a8, trim: 0x8a5a3c, neon: '#ffb36b', floor: ['#c9a27a', '#b88f66'], light: 0xffe2b8,
      menu: [['Cafezinho', 4], ['Pão de queijo', 5], ['Bolo de cenoura', 6]], hi: ['Bom dia! O que vai ser hoje?', 'Café fresquinho saindo!', 'Fica à vontade, a mesa da janela tem vista pro mar.'] },
    { id: 'lanche', kind: 'lanche', name: 'Lanchonete Onda', short: 'LANCHONETE ONDA', sub: 'SANDUÍCHE · AÇAÍ · ÁGUA DE COCO', icon: '🥪', z0: 48, z1: 74, wall: 0xf7f4ea, facade: 0x9fe0d0, trim: 0x1f8f7a, neon: '#3fe0c5', floor: ['#e8e2d4', '#d24a4a'], light: 0xf4fbff,
      menu: [['Misto quente', 8], ['Açaí na tigela', 12], ['Água de coco', 5]], hi: ['Olá! Lanche pra viagem ou pra comer aqui?', 'O açaí hoje está ótimo!', 'Pode sentar que eu levo na mesa.'] },
    { id: 'surf', kind: 'surf', name: 'Surf Shop Prancha do Sol', short: 'PRANCHA DO SOL', sub: 'PRANCHAS · PARAFINA · ROUPA DE PRAIA', icon: '🏄', z0: 75, z1: 101, wall: 0xeef3f6, facade: 0x7fc4e8, trim: 0x1d5f8a, neon: '#5fd0ff', floor: ['#cfa978', '#c19a68'], light: 0xffffff,
      menu: [['Parafina', 6], ['Leash', 18], ['Camiseta de surf', 25]], hi: ['E aí! O mar está com ondas boas hoje.', 'Precisa de parafina? Tem de coco.', 'As pranchas novas chegaram ontem.'] },
    { id: 'sorvete', kind: 'sorvete', name: 'Sorveteria Coco Gelado', short: 'COCO GELADO', sub: 'SORVETE · PICOLÉ · AÇAÍ', icon: '🍦', z0: 102, z1: 128, wall: 0xfff6fa, facade: 0xffc4dc, trim: 0xe0568f, neon: '#ff8fc0', floor: ['#fff0f5', '#ffd1e3'], light: 0xfff4f8,
      menu: [['Picolé de fruta', 4], ['Casquinha', 6], ['Taça de sorvete', 10]], hi: ['Oi! Quer provar um sabor antes?', 'O de coco é o mais pedido!', 'Casquinha ou copinho?'] },
    // t483: mais 4 no quarteirão vizinho (z -150..0), mesma fachada leve e interior sob demanda; base = planta reaproveitada
    { id: 'padaria', kind: 'padaria', base: 'cafe', name: 'Padaria Pão do Sol', short: 'PÃO DO SOL', sub: 'PÃO FRANCÊS · BOLO · CAFÉ', icon: '🥖', z0: -129, z1: -103, wall: 0xfbf3e4, facade: 0xf2d39b, trim: 0xa0522d, neon: '#ffc66b', floor: ['#e9d8bd', '#d9c3a0'], light: 0xffe6c0,
      menu: [['Pão na chapa', 5], ['Sonho de creme', 6], ['Café com leite', 5]], hi: ['Bom dia! Pão quentinho saindo agora.', 'O sonho de creme acabou de sair do forno!', 'Senta aí, o café já vem.'] },
    { id: 'livros', kind: 'livros', base: 'surf', name: 'Livraria Maresia', short: 'LIVRARIA MARESIA', sub: 'LIVROS · MAPAS · CARTÕES-POSTAIS', icon: '📚', z0: -102, z1: -76, wall: 0xf4efe6, facade: 0x6d8b74, trim: 0x2f4f3a, neon: '#9fe3b0', floor: ['#a9825a', '#946f4a'], light: 0xfff1d6,
      menu: [['Cartão-postal', 3], ['Mapa da cidade', 8], ['Livro de histórias', 20]], hi: ['Olá! Fique à vontade para folhear.', 'Os livros de viagem estão na estante da esquerda.', 'Temos cartões-postais da orla!'] },
    { id: 'flores', kind: 'flores', base: 'surf', name: 'Floricultura Brisa', short: 'FLORICULTURA BRISA', sub: 'FLORES · PLANTAS · VASOS', icon: '🌺', z0: -75, z1: -49, wall: 0xfdf7f2, facade: 0xf7b2c4, trim: 0x3f8f4a, neon: '#ffb3c8', floor: ['#e6e0d6', '#d8d0c2'], light: 0xfff4ea,
      menu: [['Girassol', 6], ['Buquê de hibisco', 15], ['Vaso de suculenta', 9]], hi: ['Oi! Chegaram girassóis fresquinhos.', 'Quer montar um buquê?', 'As suculentas aguentam bem o sol da praia.'] },
    { id: 'pizza', kind: 'pizza', base: 'lanche', name: 'Pizzaria Forno da Orla', short: 'FORNO DA ORLA', sub: 'PIZZA · CALZONE · SUCO', icon: '🍕', z0: -48, z1: -22, wall: 0xfff8ee, facade: 0xe76f51, trim: 0x264653, neon: '#ff9f6b', floor: ['#f1e6d2', '#2a9d8f'], light: 0xffe0b8,
      menu: [['Fatia de muçarela', 7], ['Pizza de margherita', 22], ['Suco de laranja', 5]], hi: ['Boa noite! O forno está quentinho.', 'A margherita é a especialidade da casa.', 'Mesa para quantos?'] },
    // t489: barbearia (muda cabelo/barba do avatar, paga em moedas) e lanchonete de energia, no quarteirão z 300..450
    { id: 'barbearia', kind: 'barbearia', base: 'surf', name: 'Barbearia Navalha do Sol', short: 'NAVALHA DO SOL', sub: 'CORTE · BARBA · COR DO CABELO', icon: '💈', z0: 321, z1: 347, wall: 0xf4f1ec, facade: 0x2f3e46, trim: 0xc0392b, neon: '#ff6b6b', floor: ['#2b2b2b', '#e8e8e8'], light: 0xfff6ea,
      menu: [['Corte e cor (moedas)', 0]], hi: ['Fala! Senta aí que o visual vai ficar top.', 'Quer mudar a cor do cabelo hoje?', 'Barba feita na navalha, bem caprichada!'] },
    { id: 'energia', kind: 'energia', base: 'lanche', name: 'Lanchonete Energia', short: 'LANCHONETE ENERGIA', sub: 'VITAMINA · SANDUÍCHE NATURAL · FRUTAS', icon: '⚡', z0: 348, z1: 374, wall: 0xf7fff4, facade: 0xb8f28a, trim: 0x2e8b57, neon: '#7dff9a', floor: ['#eef7e6', '#2e8b57'], light: 0xf6fff0,
      menu: [['Vitamina de banana', 6], ['Sanduíche natural', 9], ['Salada de frutas', 7]], hi: ['Oi! Bora recarregar a energia?', 'A vitamina hoje está caprichada!', 'Comida leve para correr na orla!'] },
  ],
  thanks: ['Obrigado! Volte sempre 😊', 'Aqui está, bom proveito!', 'Prontinho! Tenha um ótimo dia na praia 🌴'],
  open: [7, 23],
};

const SKIN = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac, 0x6b3e26, 0xd9a066];
const HAIR = [0x1a1110, 0x3b2314, 0x6a4e2a, 0xd8b26e, 0x111111, 0x8a3b12, 0xcccccc];
const CLOTH = [0xf8f6f0, 0x23395b, 0x0e6b5c, 0xe9dcc0, 0x3a3f46, 0x8ecae6, 0xff7f6e, 0xf7a8c4, 0xffd166, 0x5f6f3e];
const BUILD_D = 70, DROP_D = 130, ANIM_D = 55; // monta perto, desmonta longe, anima só bem perto

// funde caixas (x0,y0,z0,x1,y1,z1) numa geometria só (sem índices), para a fachada e os móveis custarem 1 chamada por material
function boxes(list) {
  const pos = [], nor = [], uv = [];
  for (const [x0, y0, z0, x1, y1, z1] of list) { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).toNonIndexed(); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeBoundingSphere(); return g;
}
function mergeGeos(gs) { const pos = [], nor = []; for (const g0 of gs) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.computeBoundingSphere(); return g; }

// kit de móveis compartilhado (criado uma vez, na primeira loja montada)
let KIT = null;
function kit() {
  if (KIT) return KIT;
  const cyl = (rt, rb, h, y, s = 12) => new THREE.CylinderGeometry(rt, rb, h, s).translate(0, y, 0);
  KIT = {
    table: mergeGeos([cyl(0.42, 0.42, 0.04, 0.74, 16), cyl(0.035, 0.035, 0.72, 0.37, 6), cyl(0.26, 0.26, 0.03, 0.015, 12)]),
    chair: boxes([[-0.2, 0.44, -0.2, 0.2, 0.48, 0.2], [-0.2, 0.48, 0.17, 0.2, 0.9, 0.2], [-0.19, 0, -0.19, -0.16, 0.44, -0.16], [0.16, 0, -0.19, 0.19, 0.44, -0.16], [-0.19, 0, 0.16, -0.16, 0.44, 0.19], [0.16, 0, 0.16, 0.19, 0.44, 0.19]]),
    stool: mergeGeos([cyl(0.18, 0.18, 0.06, 0.72, 12), cyl(0.03, 0.03, 0.7, 0.36, 6), cyl(0.2, 0.2, 0.02, 0.01, 12)]),
    item: new THREE.BoxGeometry(1, 1, 1),
    cup: cyl(0.045, 0.035, 0.1, 0.05, 8),
    board: new THREE.CapsuleGeometry(0.26, 1.6, 2, 8).scale(1, 1, 0.16),
    tub: cyl(0.16, 0.16, 0.12, 0.06, 10),
    mat: {
      wood: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62 }),
      metal: new THREE.MeshStandardMaterial({ color: 0xc9ced4, roughness: 0.35, metalness: 0.75 }),
      paint: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 }),
      cloth: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }),
      glass: new THREE.MeshStandardMaterial({ color: 0xcfeeff, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.28, depthWrite: false }),
    },
  };
  return KIT;
}

export class Estab {
  constructor(G) {
    this.G = G; const E = ESTAB; this.here = null; this.near = null; this.cool = 0;
    this.shops = E.shops.map(s => Object.assign({ cx: (E.x0 + E.x1) / 2, cz: (s.z0 + s.z1) / 2, door: (s.z0 + s.z1) / 2, inside: false, visits: 0, built: false, orders: 0, k: s.base || s.kind }, s)); // t483: k = planta base (café/lanchonete/loja)
    for (const s of this.shops) { this.shell(s); this.layout(s); this.collide(s); }
    this.ui();
    HOOKS.map.push((g, X, Z) => { const k = X(1) - X(0); for (const s of this.shops) { g.fillStyle = '#' + s.facade.toString(16).padStart(6, '0'); g.fillRect(X(E.x0), Z(s.z0), (E.x1 - E.x0) * k, (s.z1 - s.z0) * k); g.strokeStyle = s.neon; g.lineWidth = 1.5; g.strokeRect(X(E.x0), Z(s.z0), (E.x1 - E.x0) * k, (s.z1 - s.z0) * k); g.font = '12px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(s.icon, X(s.cx), Z(s.cz)); } });
    G.estab = this;
  }
  inShop(s, x, z, m = 0) { return x > ESTAB.x0 + m && x < ESTAB.x1 - m && z > s.z0 + m && z < s.z1 - m; }
  shopAt(x, z, m = 0) { return this.shops.find(s => this.inShop(s, x, z, m)) || null; }
  isOpenNow() { const h = this.G.env ? this.G.env.hour : 12; const [a, b] = ESTAB.open; return h >= a && h < b; }
  // ---------------------------------------------------------------- fachada (sempre; leve)
  shell(s) {
    const G = this.G, E = ESTAB, g = new THREE.Group(); s.g = g; G.scene.add(g); const y0 = surfaceY(E.x1 + 2, s.door) - 0.02; s.y0 = y0;
    const t = 0.35, H = E.H, dw = 3.6, dh = 3.1, dz0 = s.door - dw / 2, dz1 = s.door + dw / 2, X0 = E.x0, X1 = E.x1, Z0 = s.z0, Z1 = s.z1; s.dz0 = dz0; s.dz1 = dz1;
    const wallM = new THREE.MeshStandardMaterial({ color: s.wall, roughness: 0.8 }), facM = new THREE.MeshStandardMaterial({ color: s.facade, roughness: 0.7 }), trimM = new THREE.MeshStandardMaterial({ color: s.trim, roughness: 0.55 });
    const add = (geo, m) => { const me = new THREE.Mesh(geo, m); me.position.y = y0; me.receiveShadow = true; g.add(me); return me; };
    add(boxes([[X0, 0, Z0, X1, H, Z0 + t], [X0, 0, Z1 - t, X1, H, Z1], [X0, 0, Z0, X0 + t, H, Z1]]), wallM);
    add(boxes([[X1 - t, 0, Z0, X1, 0.9, dz0], [X1 - t, 0, dz1, X1, 0.9, Z1], [X1 - t, 3.6, Z0, X1, H, Z1], [X1 - t, dh, dz0, X1, 3.6, dz1], [X1 - t, 0, Z0, X1, H, Z0 + 1], [X1 - t, 0, Z1 - 1, X1, H, Z1], [X1 - t, 0, dz0 - 0.5, X1, H, dz0], [X1 - t, 0, dz1, X1, H, dz1 + 0.5]]), facM);
    add(boxes([[X1, H - 0.1, Z0 - 0.15, X1 + 0.35, H + 0.6, Z1 + 0.15], [X1, 3.5, Z0, X1 + 0.18, 3.7, Z1], [X1, 0, Z0, X1 + 0.12, 0.25, Z1]]), trimM);
    // vitrines grandes dos dois lados da porta (você vê o interior de fora)
    add(boxes([[X1 - 0.12, 0.9, Z0 + 1, X1 - 0.06, 3.6, dz0 - 0.5], [X1 - 0.12, 0.9, dz1 + 0.5, X1 - 0.06, 3.6, Z1 - 1]]), kit().mat.glass);
    // piso (lajota em xadrez/tábuas por loja) e teto (some quando você está dentro)
    const fl = canvasTex(256, 256, (c, w, h) => { c.fillStyle = s.floor[0]; c.fillRect(0, 0, w, h); c.fillStyle = s.floor[1]; const n = s.k === 'lanche' || s.k === 'sorvete' ? 8 : 0;
      if (n) { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((i + j) % 2) c.fillRect(i * w / n, j * h / n, w / n, h / n); } else for (let i = 0; i < 8; i++) c.fillRect(0, i * h / 8, w, 2); });
    fl.wrapS = fl.wrapT = THREE.RepeatWrapping; fl.repeat.set((X1 - X0) / 4, (Z1 - Z0) / 4);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0 - 2 * t, Z1 - Z0 - 2 * t).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: fl, roughness: 0.5 })); floor.position.set(s.cx, y0 + 0.03, s.cz); floor.receiveShadow = true; g.add(floor);
    s.roof = add(boxes([[X0 - 0.1, H, Z0 - 0.1, X1 + 0.1, H + 0.35, Z1 + 0.1]]), new THREE.MeshStandardMaterial({ color: 0xbfb6a8, roughness: 0.9 }));
    // toldo listrado e letreiro (brilha à noite)
    const aw = canvasTex(128, 32, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#' + s.trim.toString(16).padStart(6, '0'); c.fillRect(i * w / 8, 0, w / 8, h); } });
    const awn = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, Z1 - Z0 - 3), new THREE.MeshStandardMaterial({ map: aw, roughness: 0.7 })); awn.position.set(X1 + 0.95, y0 + 3.9, s.cz); awn.rotation.z = -0.22; g.add(awn);
    const sign = canvasTex(512, 128, (c, w, h) => { c.fillStyle = 'rgba(0,0,0,0)'; c.clearRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowBlur = 16; c.shadowColor = s.neon; c.fillStyle = '#fff'; c.font = '800 56px sans-serif'; c.fillText(s.short, w / 2, h * 0.42); c.shadowBlur = 0; c.font = '600 20px sans-serif'; c.fillStyle = s.neon; c.fillText(s.sub, w / 2, h * 0.82); });
    const sm = new THREE.MeshBasicMaterial({ map: sign, transparent: true, toneMapped: false, depthWrite: false }); s.signM = sm;
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.25), sm); const av = (E.avoid || []).find(([ax, az]) => Math.abs(az - s.cz) < 6.5 && ax > X1 - 1 && ax < X1 + 6); const sz = av ? (av[1] <= s.cz ? Math.min(s.z1 - 5, av[1] + 6.8) : Math.max(s.z0 + 5, av[1] - 6.8)) : s.cz; sg.position.set(X1 + 0.4, y0 + 4.95, sz); sg.rotation.y = Math.PI / 2; g.add(sg);
    if (E.neon) { // tema neon: tubos luminosos contornando a fachada, a porta e as vitrines (uma malha por loja)
      const nm = new THREE.MeshBasicMaterial({ color: new THREE.Color(s.neon), toneMapped: false }); s.neonM = nm; const e = 0.06, x = X1 + 0.2;
      add(boxes([[x, H + 0.62, Z0 - 0.1, x + e, H + 0.68, Z1 + 0.1], [x, 0.3, Z0 + 0.05, x + e, 0.36, Z1 - 0.05], [x, 0.3, Z0 - 0.1, x + e, H + 0.68, Z0 - 0.04], [x, 0.3, Z1 + 0.04, x + e, H + 0.68, Z1 + 0.1],
        [x - 0.1, dh + 0.04, dz0 - 0.08, x - 0.04, dh + 0.1, dz1 + 0.08], [x - 0.1, 0, dz0 - 0.1, x - 0.04, dh + 0.1, dz0 - 0.04], [x - 0.1, 0, dz1 + 0.04, x - 0.04, dh + 0.1, dz1 + 0.1],
        [x - 0.12, 3.62, Z0 + 1, x - 0.06, 3.68, dz0 - 0.5], [x - 0.12, 3.62, dz1 + 0.5, x - 0.06, 3.68, Z1 - 1]]), nm);
    }
    s.inner = new THREE.Group(); g.add(s.inner);
  }
  // posições fixas (balcão, mesas, prateleiras) — também viram colisão
  layout(s) {
    const E = ESTAB, X0 = E.x0 + 0.35, X1 = E.x1 - 0.35, Z0 = s.z0 + 0.35, Z1 = s.z1 - 0.35; const L = s.L = { tables: [], stools: [], shelves: [], counter: null, staff: [], line: [] };
    // balcão ao longo do fundo (oeste), com passagem num canto; atendentes atrás dele
    L.counter = [X0 + 2.4, Z0 + 3, X0 + 3.2, Z1 - 5]; L.staff = [[X0 + 1.4, s.cz - 2.5], [X0 + 1.4, s.cz + 3]];
    L.shelves = [[X0, Z0 + 2, X0 + 0.5, Z1 - 2]];
    if (s.k === 'surf') { L.racks = [[Z0 + 0.6, X0 + 5, X1 - 4], [Z1 - 0.6, X0 + 5, X1 - 4]]; L.tables = [[X0 + 11, s.cz - 4], [X0 + 11, s.cz + 4]]; L.line = [[X0 + 4.5, s.cz - 1]]; }
    else {
      for (const tx of [X0 + 9, X0 + 13.5, X0 + 18]) for (const tz of [Z0 + 3.5, Z0 + 8, Z1 - 8, Z1 - 3.5]) L.tables.push([tx, tz]);
      if (s.k === 'lanche' || s.k === 'cafe') for (let z = Z0 + 4; z < Z1 - 6; z += 1.6) L.stools.push([X0 + 3.9, z]);
      L.line = [[X0 + 4.6, s.cz + 0.5], [X0 + 5.6, s.cz + 1.2]];
    }
  }
  collide(s) {
    const E = ESTAB, t = 0.35, H = E.H + 0.4, X0 = E.x0, X1 = E.x1;
    addBox(X0, s.z0, X1, s.z0 + t, H); addBox(X0, s.z1 - t, X1, s.z1, H); addBox(X0, s.z0, X0 + t, s.z1, H);
    addBox(X1 - t, s.z0, X1, s.dz0, H); addBox(X1 - t, s.dz1, X1, s.z1, H);
    const c = s.L.counter; addBox(c[0], c[1], c[2], c[3], 1.2); const sh = s.L.shelves[0]; addBox(sh[0], sh[1], sh[2], sh[3], 2.4);
    for (const [x, z] of s.L.tables) addBox(x - 0.45, z - 0.45, x + 0.45, z + 0.45, 0.8);
  }
  // ---------------------------------------------------------------- interior sob demanda
  build(s) {
    if (s.built) return; s.built = true; const K = kit(), E = ESTAB, y0 = s.y0, L = s.L, inner = s.inner, own = s.own = [];
    const mk = (geo, mat, n, cast = false) => { const im = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); im.count = n; im.castShadow = cast; im.receiveShadow = true; inner.add(im); own.push(im); return im; };
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    const put = (im, i, x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, c) => { Q.setFromAxisAngle(up, ry); P.set(x, y0 + y, z); S.set(sx, sy, sz); M.compose(P, Q, S); im.setMatrixAt(i, M); if (c != null) im.setColorAt(i, col.set(c)); };
    // balcão + tampo + prateleiras de fundo (uma geometria só por material)
    const c = L.counter, sh = L.shelves[0];
    const wood = K.mat.wood.clone(); wood.color.set(s.k === 'lanche' ? 0xf2f2f2 : s.k === 'sorvete' ? 0xffffff : 0xa77a52); own.push(wood);
    const cm = new THREE.Mesh(boxes([[c[0], 0, c[1], c[2], 1.05, c[3]], [sh[0], 0, sh[1], sh[2], 0.05, sh[3]], [sh[0], 0.9, sh[1], sh[2] + 0.1, 0.95, sh[3]], [sh[0], 1.5, sh[1], sh[2] + 0.1, 1.55, sh[3]], [sh[0], 2.1, sh[1], sh[2] + 0.1, 2.15, sh[3]]]), wood); cm.position.y = y0; inner.add(cm); own.push(cm.geometry);
    const topM = new THREE.MeshStandardMaterial({ color: s.trim, roughness: 0.35, metalness: 0.1 }); own.push(topM); const tp = new THREE.Mesh(boxes([[c[0] - 0.12, 1.05, c[1] - 0.1, c[2] + 0.18, 1.12, c[3] + 0.1]]), topM); tp.position.y = y0; inner.add(tp); own.push(tp.geometry);
    // luminárias embutidas no teto (emissivas) + 1 luz de verdade (só acesa com você dentro)
    const lampM = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: s.light, emissiveIntensity: 1.6 }); own.push(lampM);
    const lamps = []; for (let x = E.x0 + 4; x < E.x1 - 2; x += 6) for (const z of [s.z0 + 6, s.z1 - 6]) lamps.push([x - 0.5, E.H - 0.06, z - 0.5, x + 0.5, E.H - 0.01, z + 0.5]);
    const lm = new THREE.Mesh(boxes(lamps), lampM); lm.position.y = y0; inner.add(lm); own.push(lm.geometry);
    s.light3 = new THREE.PointLight(s.light, 18, 26, 1.6); s.light3.position.set(s.cx, y0 + E.H - 0.8, s.cz); s.light3.visible = false; inner.add(s.light3);
    // mesas e cadeiras (instanciadas)
    const chairs = []; for (const [x, z] of L.tables) { chairs.push([x - 0.75, z, Math.PI / 2], [x + 0.75, z, -Math.PI / 2]); }
    const tm = mk(K.table, K.mat.paint, L.tables.length, true); L.tables.forEach(([x, z], i) => put(tm, i, x, 0, z, 0, 1, 1, 1, s.k === 'lanche' ? 0xe8e8e8 : s.k === 'cafe' ? 0x6b4a32 : 0xffffff));
    const ch = mk(K.chair, K.mat.paint, chairs.length, true); chairs.forEach(([x, z, r], i) => put(ch, i, x, 0, z, r, 1, 1, 1, s.k === 'sorvete' ? (i % 2 ? 0xff8fc0 : 0x8fd8ff) : s.k === 'lanche' ? 0xd24a4a : s.k === 'surf' ? 0x1d5f8a : 0x3a2a1e));
    s.chairs = chairs;
    if (L.stools.length) { const st = mk(K.stool, K.mat.metal, L.stools.length); L.stools.forEach(([x, z], i) => put(st, i, x, 0, z)); }
    // produtos nas prateleiras / sobre o balcão (instanciados, cores variadas)
    const items = []; const pal = s.k === 'sorvete' ? [0xffe0a0, 0xff9fb8, 0x9b5a3a, 0xbff0c0, 0xffffff, 0xb07cff] : s.k === 'surf' ? [0x1d5f8a, 0xffd166, 0xff7f6e, 0x0e6b5c, 0xffffff] : [0xf3e2c8, 0x7a4a2a, 0xffffff, 0xd2b48c, 0xc0392b, 0x2e86c1];
    for (const yy of [0.95, 1.55, 2.15]) for (let z = sh[1] + 0.3; z < sh[3] - 0.2; z += 0.38) items.push([sh[0] + 0.25, yy + 0.12, z, 0.22, 0.24, 0.18, pal[items.length % pal.length]]);
    const it = mk(K.item, K.mat.cloth, items.length); items.forEach(([x, y, z, a, b, d, cc], i) => put(it, i, x, y, z, 0, a, b, d, cc));
    const cups = []; for (const [x, z] of L.tables) cups.push([x + 0.12, 0.76, z + 0.05]); for (let z = c[1] + 0.5; z < c[3]; z += 1.3) cups.push([c[0] + 0.4, 1.12, z]);
    const cu = mk(K.cup, K.mat.paint, cups.length); cups.forEach(([x, y, z], i) => put(cu, i, x, y, z, 0, 1, 1, 1, s.k === 'cafe' ? 0xffffff : s.k === 'sorvete' ? 0xff8fc0 : 0x3fe0c5));
    // peça especial de cada loja
    if (s.k === 'cafe') { const mm = new THREE.Mesh(boxes([[c[0] + 0.1, 1.12, s.cz - 0.6, c[0] + 0.6, 1.6, s.cz + 0.6], [c[0] + 0.15, 1.6, s.cz - 0.4, c[0] + 0.5, 1.7, s.cz + 0.4]]), K.mat.metal); mm.position.y = y0; inner.add(mm); own.push(mm.geometry); }
    if (s.kind === 'sorvete') { const tubs = []; for (let z = c[1] + 0.6; z < c[3] - 0.3; z += 0.42) for (const dx of [0.25, 0.55]) tubs.push([c[0] + dx, 0.98, z]); const tb = mk(K.tub, K.mat.cloth, tubs.length); tubs.forEach(([x, y, z], i) => put(tb, i, x, y, z, 0, 1, 1, 1, pal[i % pal.length])); const gl = new THREE.Mesh(boxes([[c[0] - 0.05, 1.12, c[1], c[2] + 0.1, 1.5, c[3]]]), K.mat.glass); gl.position.y = y0; inner.add(gl); own.push(gl.geometry); }
    if (s.kind === 'livros') { const bk = []; for (const [z, xa, xb] of L.racks) { for (let x = xa; x < xb; x += 0.09) for (const yy of [0.35, 0.95, 1.55]) if (Math.sin(x * 91 + yy * 7) > -0.8) bk.push([x, yy, z, 0.06 + (Math.sin(x * 37) + 1) * 0.015, 0.26 + (Math.sin(x * 53 + yy) + 1) * 0.06]); }
      const sh2 = new THREE.Mesh(boxes(L.racks.flatMap(([z, xa, xb]) => [[xa - 0.1, 0, z - 0.2, xb + 0.1, 2.1, z - 0.17], [xa - 0.1, 0.3, z - 0.2, xb + 0.1, 0.33, z + 0.2], [xa - 0.1, 0.9, z - 0.2, xb + 0.1, 0.93, z + 0.2], [xa - 0.1, 1.5, z - 0.2, xb + 0.1, 1.53, z + 0.2], [xa - 0.1, 2.08, z - 0.2, xb + 0.1, 2.12, z + 0.2]])), wood); sh2.position.y = y0; inner.add(sh2); own.push(sh2.geometry);
      const bpal = [0x8e2c2c, 0x2c4f8e, 0x2f6b3a, 0xd9a441, 0x5a3d7a, 0xe8e0d0, 0x1f1f1f, 0xc0603a]; const bm = mk(K.item, K.mat.cloth, bk.length); bk.forEach(([x, y, z, w2, h2], i) => put(bm, i, x, y + h2 / 2, z, 0, w2, h2, 0.22, bpal[i % bpal.length])); }
    if (s.kind === 'flores') { const fl2 = []; for (const [z, xa, xb] of L.racks) for (let x = xa; x < xb; x += 0.55) for (const dz of [-0.15, 0.2]) fl2.push([x, z + dz]); for (const [x, z] of L.tables) for (let k = 0; k < 6; k++) fl2.push([x + Math.cos(k) * 0.3, z + Math.sin(k) * 0.3, 0.78]);
      const bucket = mk(K.tub, K.mat.metal, fl2.length); const bgeo = new THREE.IcosahedronGeometry(0.17, 0), lgeo = new THREE.ConeGeometry(0.16, 0.5, 5); own.push(bgeo, lgeo); const bloom = mk(bgeo, K.mat.cloth, fl2.length); const leaf = mk(lgeo, K.mat.cloth, fl2.length);
      const fpal = [0xffd23f, 0xff4f6d, 0xff8fc0, 0xffffff, 0xff7f2a, 0xb07cff]; fl2.forEach(([x, z, yy = 0], i) => { put(bucket, i, x, yy, z, 0, 1.2, 2.2, 1.2, 0x9aa3ab); put(leaf, i, x, yy + 0.5, z, i, 1, 1, 1, 0x3f8f4a); put(bloom, i, x, yy + 0.78, z, i, 1, 0.8, 1, fpal[i % fpal.length]); }); }
    if (s.kind === 'pizza') { const ov = new THREE.Mesh(boxes([[E.x0 + 0.4, 0, s.cz - 1.4, E.x0 + 1.6, 1.0, s.cz + 1.4], [E.x0 + 0.5, 1.0, s.cz - 1.2, E.x0 + 1.5, 2.0, s.cz + 1.2], [E.x0 + 0.8, 2.0, s.cz - 0.3, E.x0 + 1.2, 3.6, s.cz + 0.3]]), new THREE.MeshStandardMaterial({ color: 0xb5651d, roughness: 0.9 })); ov.position.y = y0; inner.add(ov); own.push(ov.geometry, ov.material);
      const fire = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.5), new THREE.MeshBasicMaterial({ color: 0xff8a2a, toneMapped: false })); fire.position.set(E.x0 + 1.52, y0 + 1.35, s.cz); fire.rotation.y = Math.PI / 2; inner.add(fire); own.push(fire.geometry, fire.material); }
    if (s.kind === 'padaria') { const br = []; for (let z = c[1] + 0.4; z < c[3] - 0.3; z += 0.32) for (const dx of [0.22, 0.5]) br.push([c[0] + dx, 1.16, z]); const bg = new THREE.CapsuleGeometry(0.07, 0.18, 2, 6).rotateX(Math.PI / 2); own.push(bg); const bb = mk(bg, K.mat.cloth, br.length); br.forEach(([x, y, z], i) => put(bb, i, x, y, z, i * 0.7, 1, 1, 1, i % 3 ? 0xd9a05b : 0xc68642)); }
    if (s.kind === 'surf') { const bs = []; for (const [z, xa, xb] of L.racks) for (let x = xa; x < xb; x += 0.7) bs.push([x, 1.15, z]); const bd = mk(K.board, K.mat.paint, bs.length, true); bs.forEach(([x, y, z], i) => { Q.setFromEuler(new THREE.Euler(0, 0, 0.12)); P.set(x, y0 + y, z); S.set(1, 1, 1); M.compose(P, Q, S); bd.setMatrixAt(i, M); bd.setColorAt(i, col.set(pal[i % pal.length])); }); }
    if (s.kind === 'barbearia') { const mir = new THREE.Mesh(boxes([[E.x0 + 0.4, 1.0, s.z0 + 2, E.x0 + 0.46, 2.6, s.z1 - 2]]), new THREE.MeshStandardMaterial({ color: 0xdfe8ee, roughness: 0.04, metalness: 0.95 })); mir.position.y = y0; inner.add(mir); own.push(mir.geometry, mir.material);
      const bc = new THREE.Mesh(boxes([[E.x0 + 3.6, 0, s.cz - 6.3, E.x0 + 4.4, 0.55, s.cz - 5.5], [E.x0 + 3.6, 0, s.cz - 0.4, E.x0 + 4.4, 0.55, s.cz + 0.4], [E.x0 + 3.6, 0, s.cz + 5.5, E.x0 + 4.4, 0.55, s.cz + 6.3], [E.x0 + 4.3, 0.55, s.cz - 6.3, E.x0 + 4.4, 1.4, s.cz - 5.5], [E.x0 + 4.3, 0.55, s.cz - 0.4, E.x0 + 4.4, 1.4, s.cz + 0.4], [E.x0 + 4.3, 0.55, s.cz + 5.5, E.x0 + 4.4, 1.4, s.cz + 6.3]]), new THREE.MeshStandardMaterial({ color: 0x8b1a1a, roughness: 0.4 })); bc.position.y = y0; inner.add(bc); own.push(bc.geometry, bc.material);
      const poleT = canvasTex(32, 128, (cx, w, h) => { for (let i = 0; i < 16; i++) { cx.fillStyle = ['#c0392b', '#ffffff', '#1f4e8a', '#ffffff'][i % 4]; cx.fillRect(0, i * 8, w, 8); } }); own.push(poleT); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.6, 12), new THREE.MeshStandardMaterial({ map: poleT, roughness: 0.3 })); pole.position.set(E.x1 + 0.35, y0 + 2.4, s.door - 2.6); inner.add(pole); own.push(pole.geometry, pole.material); }
    // cardápio na parede do fundo
    const menuT = canvasTex(512, 256, (cx, w, h) => { cx.fillStyle = '#1d1d1f'; cx.fillRect(0, 0, w, h); cx.fillStyle = s.neon; cx.font = '800 34px sans-serif'; cx.textAlign = 'center'; cx.fillText(s.icon + ' ' + s.name, w / 2, 44); cx.textAlign = 'left'; cx.font = '600 28px sans-serif'; cx.fillStyle = '#fff'; s.menu.forEach(([n, p], i) => { cx.fillText(n, 30, 100 + i * 50); cx.textAlign = 'right'; cx.fillText(ESTAB.money + p, w - 30, 100 + i * 50); cx.textAlign = 'left'; }); });
    own.push(menuT); const menuM = new THREE.MeshBasicMaterial({ map: menuT }); own.push(menuM); const mb = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), menuM); mb.position.set(E.x0 + 0.42, y0 + 3.2, s.cz); mb.rotation.y = Math.PI / 2; inner.add(mb); own.push(mb.geometry);
    // plantas nos cantos da frente e ao lado da porta (vaso + folhagem)
    const pl = [[E.x1 - 0.8, s.z0 + 1.1], [E.x1 - 0.8, s.z1 - 1.1], [E.x1 - 0.9, s.door - 2.4], [E.x1 - 0.9, s.door + 2.4], [E.x0 + 1.2, s.z0 + 1.1], [E.x0 + 1.2, s.z1 - 1.1]];
    const pot = new THREE.Mesh(boxes(pl.map(([x, z]) => [x - 0.28, 0, z - 0.28, x + 0.28, 0.55, z + 0.28])), K.mat.wood); pot.position.y = y0; inner.add(pot); own.push(pot.geometry);
    const leafM = new THREE.MeshStandardMaterial({ color: 0x3f8f4a, roughness: 0.85, flatShading: true }); own.push(leafM);
    const lg = new THREE.IcosahedronGeometry(0.55, 0); const lf = mk(lg, leafM, pl.length * 2); own.push(lg);
    pl.forEach(([x, z], i) => { put(lf, i * 2, x, 0.95, z, i, 1, 1.3, 1); put(lf, i * 2 + 1, x + 0.1, 1.55, z - 0.05, i + 1, 0.7, 0.9, 0.7); });
    this.buildNpcs(s, mk);
  }
  // figurantes (instanciados como a multidão): 2 atendentes atrás do balcão, clientes sentados e na fila
  buildNpcs(s, mk) {
    const L = s.L, R = (k) => { const x = Math.sin((s.z0 * 13.1 + k * 7.7) * 12.9898) * 43758.5453; return x - Math.floor(x); };
    const npcs = []; L.staff.forEach(([x, z], i) => npcs.push({ x, z, h: Math.PI / 2, mode: 'chat', staff: true, ph: R(i) * 6, man: i % 2 === 1 }));
    const seats = s.chairs.filter((_, i) => R(i + 10) < 0.55).slice(0, 7); seats.forEach(([x, z, r], i) => npcs.push({ x, z, h: r + Math.PI, mode: 'sit', ph: R(i + 20) * 6, man: R(i + 30) < 0.5 }));
    L.line.forEach(([x, z], i) => npcs.push({ x, z, h: -Math.PI / 2, mode: i ? 'phone' : 'chat', ph: R(i + 40) * 6, man: i % 2 === 0 }));
    const G = partGeos(); const mat = bodyMat(0.78); s.own.push(mat);
    const n = npcs.length; const P = { torso: mk(G.torso, mat, n, true), head: mk(G.head, mat, n, true), hair: mk(G.hair, mat, n), legs: mk(G.leg, mat, n * 2, true), arms: mk(G.arm, mat, n * 2, true) };
    for (const k of Object.keys(P)) s.own.push(P[k].geometry);
    const col = new THREE.Color();
    npcs.forEach((p, i) => { const skin = SKIN[Math.floor(R(i + 50) * SKIN.length)], shirt = p.staff ? s.trim : CLOTH[Math.floor(R(i + 60) * CLOTH.length)], pants = p.staff ? 0x2a2a2e : CLOTH[Math.floor(R(i + 70) * CLOTH.length)];
      P.torso.setColorAt(i, col.set(shirt)); P.head.setColorAt(i, col.set(skin)); P.hair.setColorAt(i, col.set(HAIR[Math.floor(R(i + 80) * HAIR.length)]));
      for (const k of [0, 1]) { P.legs.setColorAt(i * 2 + k, col.set(pants)); P.arms.setColorAt(i * 2 + k, col.set(skin)); } p.scale = (p.man ? 1.0 : 0.94) + R(i + 90) * 0.08; });
    s.npcs = npcs; s.parts = P; this.poseNpcs(s, 0);
  }
  poseNpcs(s, t) {
    const P = s.parts, y0 = s.y0, M = this._m || (this._m = new THREE.Matrix4()), B = this._b || (this._b = new THREE.Matrix4()), Qq = this._q || (this._q = new THREE.Quaternion()), V = this._v || (this._v = new THREE.Vector3()), Sc = this._s || (this._s = new THREE.Vector3()), up = new THREE.Vector3(0, 1, 0), W = this._w || (this._w = new THREE.Matrix4().makeScale(1.16, 1, 1.1));
    s.npcs.forEach((p, i) => {
      let mode = p.mode; if (p.staff && p.waveT > t) mode = 'wave';
      const ps = poseFor(mode, t + p.ph, 1); const sway = mode === 'sit' ? 0 : Math.sin((t + p.ph) * 0.9) * 0.025; // respirar/balançar parado
      Qq.setFromAxisAngle(up, p.h + (p.staff ? Math.sin((t + p.ph) * 0.35) * 0.35 : 0)); V.set(p.x, y0 + 0.03 + ps.yOff + (mode === 'sit' ? 0.02 : 0), p.z); Sc.setScalar(p.scale); B.compose(V, Qq, Sc);
      if (sway) B.multiply(M.makeRotationZ(sway));
      P.torso.setMatrixAt(i, p.man ? M.multiplyMatrices(B, W) : B); P.head.setMatrixAt(i, B); P.hair.setMatrixAt(i, B);
      for (const [k, sx, a] of [[0, -0.1, ps.legL], [1, 0.1, ps.legR]]) { M.makeRotationX(a).setPosition(sx, 0.93, 0); P.legs.setMatrixAt(i * 2 + k, M.premultiply(B)); }
      const aw = p.man ? 0.305 : 0.27; for (const [k, sx, a] of [[0, -aw, ps.armL], [1, aw, ps.armR]]) { M.makeRotationX(a).setPosition(sx, 1.49, 0); P.arms.setMatrixAt(i * 2 + k, M.premultiply(B)); }
    });
    for (const k of Object.keys(P)) { P[k].instanceMatrix.needsUpdate = true; if (P[k].instanceColor) P[k].instanceColor.needsUpdate = true; }
  }
  drop(s) {
    if (!s.built) return; s.built = false; for (const o of s.own) { if (o.isInstancedMesh) { o.dispose(); } else if (o.dispose) o.dispose(); } s.own = []; s.inner.clear(); s.npcs = null; s.parts = null; s.light3 = null;
  }
  // ---------------------------------------------------------------- entrar / sair / pedir
  doorOut(s) { return { x: ESTAB.x1 + 2.2, z: s.door }; }
  doorIn(s) { return { x: ESTAB.x1 - 5, z: s.door }; }
  enter(s) { const G = this.G, a = this.doorIn(s); if (!G.player || G.player.vehicle) return false; G.teleport ? G.teleport(a.x, a.z, -Math.PI / 2) : Object.assign(G.player, { x: a.x, z: a.z, h: -Math.PI / 2 }); this.build(s); return true; }
  exit(s) { const G = this.G, a = this.doorOut(s); G.teleport ? G.teleport(a.x, a.z, Math.PI / 2) : Object.assign(G.player, { x: a.x, z: a.z, h: Math.PI / 2 }); return true; }
  order(s) {
    const G = this.G; if (!s || this.cool > 0) return false; this.cool = 1.2; const it = s.menu[s.orders % s.menu.length]; const [name, price] = it;
    const W = G.moedas; // t490: cardápios em moedas 🪙 (mesma economia da barbearia e dos prêmios)
    if (!W) { G.ui.toast(`${s.icon} Um instante, o caixa está abrindo…`, 1600); return true; }
    if (W.count < price) { G.ui.toast(`${s.icon} ${name} custa ${ESTAB.money}${price} — pegue moedas e prêmios 🎁 dentro das lojas 🙂`, 2600); return true; }
    if (price > 0 && !W.add(-price)) return true; s.orders++; G.persist && G.persist();
    const t = G.t || 0; if (s.npcs) for (const p of s.npcs) if (p.staff) p.waveT = t + 2.2;
    G.ui.toast(`${s.icon} ${name} (${ESTAB.money}${price}) · “${ESTAB.thanks[s.orders % ESTAB.thanks.length]}”`, 2600); G.audio && G.audio.chime && G.audio.chime('coin'); this.card._k = null; return true;
  }
  act() { // tecla E / botão de ação
    const G = this.G, p = G.player; if (!p || p.vehicle) return false;
    if (this.here) return this.order(this.here);
    if (this.near) return this.enter(this.near);
    return false;
  }
  ui() {
    const card = document.createElement('div'); card.id = 'estabCard'; card.hidden = true; ($('hud') || document.body).appendChild(card); this.card = card;
    card.addEventListener('pointerdown', e => e.stopPropagation());
    card.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const k = b.dataset.k; if (k === 'in' && this.near) this.enter(this.near); else if (k === 'out' && this.here) this.exit(this.here); else if (k === 'order' && this.here) this.order(this.here); });
  }
  // ---------------------------------------------------------------- quadro a quadro
  update(dt, t, camera, night = 0) {
    const G = this.G, p = G.player; if (!p) return; const pv = p.vehicle, px = pv ? pv.x : p.x, pz = pv ? pv.z : p.z; this.cool = Math.max(0, this.cool - dt);
    let here = null, near = null, b1 = false;
    for (const s of this.shops) {
      const dc = Math.hypot(camera.position.x - s.cx, camera.position.z - s.cz), dp = Math.hypot(px - s.cx, pz - s.cz);
      s.g.visible = dc < 650; if (!s.g.visible) { if (s.built) this.drop(s); continue; }
      if (!s.built && Math.min(dp, dc) < BUILD_D) { if (!b1) { this.build(s); b1 = true; } } else if (s.built && Math.min(dp, dc) > DROP_D) this.drop(s);
      const inside = !pv && this.inShop(s, px, pz, 0.1); const camIn = this.inShop(s, camera.position.x, camera.position.z, 0);
      s.roof.visible = !(inside || camIn); s.inner.visible = s.built && dc < 120; if (s.light3) s.light3.visible = inside || camIn;
      s.signM.opacity = 0.85 + night * 0.15;
      if (s.built && s.inner.visible && dc < ANIM_D) this.poseNpcs(s, t);
      if (inside && !s.inside) { s.visits++; if (!s.welcT || t - s.welcT > 60) { s.welcT = t; G.ui.toast(`${s.icon} <b>${s.name}</b> · “${s.hi[s.visits % s.hi.length]}”`, 2600); } }
      s.inside = inside; if (inside) here = s;
      if (!pv && !inside && Math.abs(px - (ESTAB.x1 + 1.2)) < 2.6 && pz > s.dz0 - 1.5 && pz < s.dz1 + 1.5) near = s;
    }
    this.here = here; this.near = near;
    const show = (here || near) && !G.paused && !(G.boutique && G.boutique.isOpen); const key = show ? (here ? 'in:' + here.id + ':' + here.orders : 'out:' + near.id) : null;
    if (this.card.hidden === !!show) this.card.hidden = !show;
    if (show && this.card._k !== key) { this.card._k = key; const E = ESTAB, ky = G.touch ? '' : ' (E)';
      if (here) { const [n, pr] = here.menu[here.orders % here.menu.length]; this.card.innerHTML = `<b>${here.icon} ${here.name}</b><div class="stAsk"><button data-k="order" class="hot">🧾 ${n} ${E.money}${pr}${ky}</button><button data-k="out">🚪 Sair</button></div>`; }
      else this.card.innerHTML = `<b>${near.icon} ${near.name}</b> · ${this.isOpenNow() ? 'aberto' : 'fechando, mas pode entrar'}<div class="stAsk"><button data-k="in" class="hot">🚪 Entrar${ky}</button></div>`; }
  }
}
