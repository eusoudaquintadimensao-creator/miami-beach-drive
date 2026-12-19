// t496: lojas compactas (14–22 m) entráveis em volta do Shopping e na orla — surf, sorveteria, café-padaria, aluguel de
// bicicleta (sai pedalando), loja de discos (quiz musical + som) e lembrancinhas. Fachada com toldo listrado, letreiro e vitrines;
// interior com balcão, prateleiras, atendente e clientes; algo para fazer lá dentro (comida dá energia, itens de coleção, quiz).
// Moedas só pela carteira assinada (vida.add); textos fixos via textContent. Montado só depois do Play (hub t483).
import * as THREE from 'three';
import { addBox, HOOKS, surfaceY } from './world.js';
import { canvasTex } from './util.js';
import { partGeos, poseFor, bodyMat } from './people.js';
export const LOJAS = { key: 'mbd-lojas496-v1', money: '🪙', shops: [ // (o Neon Distrito troca só este bloco)
  { id: 'surf2', kind: 'surf', name: 'Prancha Dourada', sub: 'PRANCHAS · BONÉS · CAMISETAS', icon: '🏄', x: 277, z: 384.5, f: 'e', W: 17, D: 22, wall: 0xeef6fb, facade: 0x2f9fd8, aw: ['#2f9fd8', '#ffffff'], neon: '#5fd0ff', floor: ['#d9b98c', '#cfae80'],
    items: [['Boné Sol Nascente', 6, 'col'], ['Camiseta Onda', 9, 'col'], ['Parafina Coco', 3, 'col']], hi: ['E aí! Hoje o mar está lindo.', 'Boné novo para o sol da orla?'] },
  { id: 'gelato', kind: 'sorvete', name: 'Gelato Maresia', sub: 'SORVETE · AÇAÍ · PICOLÉ', icon: '🍨', x: 216, z: -652, f: 'n', W: 16, D: 12, wall: 0xfff6fa, facade: 0xff9fc6, aw: ['#ff7fae', '#ffffff'], neon: '#ff8fc0', floor: ['#fff0f5', '#ffd1e3'],
    items: [['Casquinha de morango', 4, 'food', 20], ['Açaí com banana', 7, 'food', 35], ['Picolé de limão', 3, 'food', 15]], hi: ['Oi! Qual sabor hoje?', 'O açaí está fresquinho!'] },
  { id: 'farol', kind: 'cafe', name: 'Café Farol', sub: 'PÃO DE QUEIJO · BOLO · CAFÉ', icon: '🥐', x: 236, z: -652, f: 'n', W: 16, D: 12, wall: 0xfbf3e4, facade: 0xc98a5a, aw: ['#8a5a3c', '#f6e3c6'], neon: '#ffc66b', floor: ['#c9a27a', '#b88f66'],
    items: [['Pão de queijo', 3, 'food', 15], ['Bolo de fubá', 4, 'food', 20], ['Suco de laranja', 4, 'food', 18]], hi: ['Bom dia! Saiu fornada agora.', 'O bolo de fubá é da casa!'] },
  { id: 'discos', kind: 'musica', name: 'Discos Onda Sonora', sub: 'VINIL · VIOLÕES · QUIZ MUSICAL', icon: '🎵', x: 256, z: -652, f: 'n', W: 16, D: 12, wall: 0x2a2140, facade: 0x6c4bd8, aw: ['#6c4bd8', '#ffd166'], neon: '#b388ff', floor: ['#2b2b2b', '#3b3b3b'],
    items: [['Ouvir um som', 0, 'som'], ['Quiz musical', 0, 'quiz'], ['Disco de vinil', 8, 'col']], hi: ['Bem-vindo! Escolha um disco.', 'Topa um quiz musical?'] },
  { id: 'pedal', kind: 'bike', name: 'Pedal Solar', sub: 'ALUGUEL DE BICICLETA E PATINETE', icon: '🚲', x: 268, z: -636, f: 's', W: 16, D: 12, wall: 0xf4fbf4, facade: 0x2ab3b8, aw: ['#2ab3b8', '#ffffff'], neon: '#3fe0c5', floor: ['#e8e2d4', '#cfd8d0'],
    items: [['Alugar bicicleta', 3, 'bike'], ['Alugar patinete', 2, 'scoot'], ['Capacete colorido', 5, 'col']], hi: ['Bora pedalar pela orla?', 'Capacete sempre, combinado?'] },
  { id: 'lembra', kind: 'souvenir', name: 'Lembranças da Baía', sub: 'CARTÕES · CHAVEIROS · ÍMÃS', icon: '🐚', x: 146, z: -640, f: 'e', W: 16, D: 12, wall: 0xfdf7f2, facade: 0xffb547, aw: ['#ffb547', '#ffffff'], neon: '#ffd166', floor: ['#e6e0d6', '#d8d0c2'],
    items: [['Cartão-postal da praia', 2, 'col'], ['Chaveiro de concha', 3, 'col'], ['Ímã do farol', 3, 'col']], hi: ['Leve uma lembrança da Baía!', 'Os cartões-postais são desenhados aqui.'] },
  { id: 'mare', kind: 'cafe', name: 'Café Maré Alta', sub: 'CAFÉ · TAPIOCA · BOLO', icon: '☕', x: 338, z: -88, f: 'w', W: 14, D: 10, wall: 0xfbf3e4, facade: 0x3aa7a3, aw: ['#3aa7a3', '#fff6e0'], neon: '#5ff0e0', floor: ['#c9a27a', '#b88f66'],
    items: [['Tapioca de coco', 4, 'food', 22], ['Café com leite', 3, 'food', 14], ['Bolo de cenoura', 4, 'food', 20]], hi: ['Bem-vindo ao Maré Alta!', 'A tapioca sai na hora!'] },
  { id: 'suco', kind: 'suco', name: 'Suco do Sol', sub: 'SUCOS · VITAMINAS · ÁGUA DE COCO', icon: '🥤', x: 338, z: 128, f: 'w', W: 14, D: 10, wall: 0xfffbea, facade: 0xffa21f, aw: ['#ffa21f', '#ffffff'], neon: '#ffd24a', floor: ['#fff1c9', '#ffe2a0'],
    items: [['Suco de manga', 4, 'food', 20], ['Água de coco', 3, 'food', 16], ['Vitamina de morango', 5, 'food', 26]], hi: ['Oi! Suco geladinho?', 'A água de coco é da praia mesmo!'] },
  { id: 'surf3', kind: 'surf', name: 'Ondas da Orla Surf', sub: 'PRANCHAS · QUILHAS · ÓCULOS', icon: '🏄', x: 338, z: 204, f: 'w', W: 14, D: 10, wall: 0xeef6fb, facade: 0x1f6fd0, aw: ['#1f6fd0', '#ffffff'], neon: '#4fb8ff', floor: ['#d9b98c', '#cfae80'],
    items: [['Óculos de sol', 7, 'col'], ['Quilha azul', 5, 'col'], ['Toalha listrada', 6, 'col']], hi: ['Fala! As ondas estão boas hoje.', 'Quer dicas de onde surfar?'] },
  { id: 'brisa', kind: 'sorvete', name: 'Sorvetes Brisa', sub: 'SORVETE · PICOLÉ · MILK-SHAKE', icon: '🍦', x: 338, z: -264, f: 'w', W: 14, D: 10, wall: 0xfff6fa, facade: 0x9b6bff, aw: ['#9b6bff', '#ffffff'], neon: '#c79bff', floor: ['#fff0f5', '#e8dcff'],
    items: [['Sorvete de coco', 4, 'food', 20], ['Picolé de uva', 3, 'food', 15], ['Milk-shake de baunilha', 6, 'food', 30]], hi: ['Oi! Calor pede sorvete!', 'O de coco é o mais pedido.'] },
] };

const QUIZ = [['Qual instrumento tem 6 cordas e é tocado no colo?', ['Violão', 'Tambor', 'Flauta'], 0], ['Quantas notas tem a escala dó-ré-mi…?', ['5', '7', '12'], 1], ['Qual destes é de percussão?', ['Saxofone', 'Pandeiro', 'Violino'], 1], ['O piano tem teclas…', ['Pretas e brancas', 'Só azuis', 'Redondas'], 0], ['Qual instrumento se toca soprando?', ['Flauta', 'Cavaquinho', 'Bateria'], 0]];
const el = (tag, txt, cls) => { const e = document.createElement(tag); if (txt != null) e.textContent = txt; if (cls) e.className = cls; return e; };
const clampI = (v, a, b) => Math.max(a, Math.min(b, Math.floor(+v || 0)));
const ROT = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 };

export class Lojas496 {
  constructor(G) {
    this.G = G; this.shops = LOJAS.shops.map(s => Object.assign({}, s, { th: ROT[s.f] })); this.here = null; this.data = this.load(); this.g = new THREE.Group(); this.g.name = 'lojas496'; G.scene.add(this.g);
    for (const s of this.shops) { const T = 0.35, hw = s.W / 2, hd = s.D / 2, dg = 1.4; // paredes com vão da porta (frente = +z local)
      for (const [a, b, c, d] of [[-hw, -hd, hw, -hd + T], [-hw, -hd, -hw + T, hd], [hw - T, -hd, hw, hd], [-hw, hd - T, -dg, hd], [dg, hd - T, hw, hd], [-2.6, -hd + 1.2, 2.6, -hd + 2.2]]) { const p = [this.w(s, a, b), this.w(s, c, d)]; addBox(Math.min(p[0][0], p[1][0]), Math.min(p[0][1], p[1][1]), Math.max(p[0][0], p[1][0]), Math.max(p[0][1], p[1][1]), a === -2.6 ? 1.1 : 4.6); } }
    HOOKS.map.push((g, X, Z) => { g.save(); g.font = '13px sans-serif'; g.textAlign = 'center'; for (const s of this.shops) { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(X(s.x), Z(s.z), 8, 0, 7); g.fill(); g.fillText(s.icon, X(s.x), Z(s.z) + 5); } g.restore(); });
    try { G.ui && G.ui.refreshMap && G.ui.refreshMap(); } catch (e) { }
    const card = this.card = el('div'); card.id = 'loja496Card'; card.hidden = true; Object.assign(card.style, { position: 'absolute', left: '50%', bottom: 'calc(env(safe-area-inset-bottom,0px) + 112px)', transform: 'translateX(-50%)', background: 'rgba(22,16,36,.88)', color: '#fff', padding: '10px 12px', borderRadius: '14px', font: '600 14px system-ui,sans-serif', textAlign: 'center', pointerEvents: 'auto', maxWidth: 'min(92vw,420px)', border: '1px solid rgba(255,255,255,.2)' });
    (document.getElementById('hud') || document.body).appendChild(card); card.addEventListener('pointerdown', e => e.stopPropagation());
    card.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); this.click(b.dataset.k || '', clampI(b.dataset.i, -1, 9)); });
  }
  w(s, lx, lz) { const c = Math.cos(s.th), sn = Math.sin(s.th); return [s.x + lx * c + lz * sn, s.z - lx * sn + lz * c]; }
  l(s, x, z) { const dx = x - s.x, dz = z - s.z, c = Math.cos(s.th), sn = Math.sin(s.th); return [dx * c - dz * sn, dx * sn + dz * c]; }
  inside(s, x, z) { const [a, b] = this.l(s, x, z); return Math.abs(a) < s.W / 2 - 0.3 && Math.abs(b) < s.D / 2 - 0.3; }
  load() { let o = {}; try { o = JSON.parse(localStorage.getItem(LOJAS.key) || '{}') || {}; } catch (e) { } const own = Array.isArray(o.own) ? o.own.filter(x => typeof x === 'string' && x.length < 60).slice(0, 60) : []; const d = new Date(), day = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); return { own, quizDay: o.quizDay === day ? day : 0, day }; }
  save() { try { localStorage.setItem(LOJAS.key, JSON.stringify({ own: this.data.own, quizDay: this.data.quizDay })); } catch (e) { } }
  V() { const n = this.G.nov; return n && n.get && n.get('vida'); }
  toast(t, ms = 2400) { this.G.ui && this.G.ui.toast && this.G.ui.toast(t, ms); }
  // ---------------------------------------------------------------- construção
  build(s) {
    if (s.g) return; const g = s.g = new THREE.Group(); g.position.set(s.x, surfaceY(s.x, s.z) - 0.02, s.z); g.rotation.y = s.th; this.g.add(g); const own = s.own = []; const hw = s.W / 2, hd = s.D / 2, H = 4.6;
    const std = (o) => { const m = new THREE.MeshStandardMaterial(o); own.push(m); return m; }, bas = (o) => { const m = new THREE.MeshBasicMaterial(Object.assign({ toneMapped: false }, o)); own.push(m); return m; };
    const bag = new Map(); // t498: caixas de parede/fachada/vidro da fachada viram 1 malha por material (menos chamadas de desenho)
    const box = (sx, sy, sz, x, y, z, m, par = g, keep = false) => { if (!keep && par === g && (m === wallM || m === facM || m === glassM)) { const gg = new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z); if (!bag.has(m)) bag.set(m, []); bag.get(m).push(gg); return null; } const geo = new THREE.BoxGeometry(sx, sy, sz); own.push(geo); const ms = new THREE.Mesh(geo, m); ms.position.set(x, y, z); par.add(ms); return ms; };
    const wallM = std({ color: s.wall, roughness: 0.7 }), facM = std({ color: s.facade, roughness: 0.5 }), glassM = std({ color: 0x8fc8f0, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.6, depthWrite: false, emissive: 0x16324a, emissiveIntensity: 0.6 });
    box(s.W, H, 0.35, 0, H / 2, -hd + 0.17, wallM); box(0.35, H, s.D, -hw + 0.17, H / 2, 0, wallM); box(0.35, H, s.D, hw - 0.17, H / 2, 0, wallM);
    // frente: pilares coloridos, vitrines e porta aberta
    box(hw - 1.4, 1.0, 0.4, -(hw + 1.4) / 2, 0.5, hd - 0.17, facM); box(hw - 1.4, 1.0, 0.4, (hw + 1.4) / 2, 0.5, hd - 0.17, facM); box(hw - 1.4, H - 3.1, 0.4, -(hw + 1.4) / 2, 3.1 + (H - 3.1) / 2, hd - 0.17, facM); box(hw - 1.4, H - 3.1, 0.4, (hw + 1.4) / 2, 3.1 + (H - 3.1) / 2, hd - 0.17, facM);
    box(2.8, H - 2.7, 0.4, 0, 2.7 + (H - 2.7) / 2, hd - 0.17, facM); box(hw - 1.4, 2.1, 0.08, -(hw + 1.4) / 2, 2.05, hd - 0.17, glassM); box(hw - 1.4, 2.1, 0.08, (hw + 1.4) / 2, 2.05, hd - 0.17, glassM);
    for (const sx of [-1, 1]) for (const xx of [1.4, (hw + 1.4) / 2, hw - 0.4]) box(0.12, 2.1, 0.46, sx * xx, 2.05, hd - 0.17, facM); // caixilhos das vitrines
    s.roof = box(s.W + 0.6, 0.3, s.D + 0.6, 0, H + 0.15, 0, facM, g, true);
    const awT = canvasTex(256, 64, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = s.aw[i % 2]; c.fillRect(i * 32, 0, 32, h); } c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(0, h - 8, w, 8); }); own.push(awT); awT.wrapS = THREE.RepeatWrapping; awT.repeat.set(s.W / 4, 1);
    const awG = new THREE.PlaneGeometry(s.W - 0.4, 1.6); own.push(awG); const aw = new THREE.Mesh(awG, std({ map: awT, roughness: 0.8, side: THREE.DoubleSide })); aw.position.set(0, 3.0, hd + 0.65); aw.rotation.x = -Math.PI / 2 + 0.55; g.add(aw);
    const sgT = canvasTex(1024, 192, (c, w, h) => { c.fillStyle = '#1a1226'; c.fillRect(0, 0, w, h); c.fillStyle = s.neon; c.fillRect(0, h - 10, w, 10); c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = '900 78px sans-serif'; c.fillText(s.icon + ' ' + s.name.toUpperCase(), w / 2, 92); c.fillStyle = s.neon; c.font = '700 38px sans-serif'; c.fillText(s.sub, w / 2, 152); }); own.push(sgT);
    const sgG = new THREE.PlaneGeometry(Math.min(s.W - 1, 11), 2.0); own.push(sgG); const sg = new THREE.Mesh(sgG, bas({ map: sgT })); sg.position.set(0, H - 0.6, hd + 0.04); g.add(sg);
    for (const [m, list] of bag) { const pos = [], nor = []; for (const q of list) { const t = q.toNonIndexed(); pos.push(...t.attributes.position.array); nor.push(...t.attributes.normal.array); q.dispose(); t.dispose(); } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); own.push(geo); g.add(new THREE.Mesh(geo, m)); }
    s.outside = true;
  }
  buildInner(s) {
    if (s.inner) return; const g = new THREE.Group(); s.g.add(g); const own = []; s.inner = { g, own }; const hw = s.W / 2, hd = s.D / 2, H = 4.6;
    const std = (o) => { const m = new THREE.MeshStandardMaterial(o); own.push(m); return m; }, bas = (o) => { const m = new THREE.MeshBasicMaterial(Object.assign({ toneMapped: false }, o)); own.push(m); return m; };
    const box = (sx, sy, sz, x, y, z, m) => { const geo = new THREE.BoxGeometry(sx, sy, sz); own.push(geo); const ms = new THREE.Mesh(geo, m); ms.position.set(x, y, z); g.add(ms); return ms; };
    const ft = canvasTex(128, 128, (c, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = s.floor[(i + j) % 2]; c.fillRect(i * 32, j * 32, 32, 32); } }); own.push(ft); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(s.W / 4, s.D / 4);
    const fg = new THREE.PlaneGeometry(s.W - 0.4, s.D - 0.4).rotateX(-Math.PI / 2); own.push(fg); const fl = new THREE.Mesh(fg, std({ map: ft, roughness: 0.6 })); fl.position.y = 0.04; g.add(fl);
    const cg = new THREE.PlaneGeometry(s.W - 0.4, s.D - 0.4).rotateX(Math.PI / 2); own.push(cg); const ce = new THREE.Mesh(cg, std({ color: 0xf6f1ea, roughness: 0.9 })); ce.position.y = H - 0.05; g.add(ce);
    const lm = bas({ color: 0xfff0d6 }); for (const x of [-hw / 2, 0, hw / 2]) box(1.8, 0.06, 0.6, x, H - 0.1, 0, lm);
    const L = new THREE.PointLight(0xffe2b8, 14, 22, 1.6); L.position.set(0, H - 0.8, 0); g.add(L);
    const trimM = std({ color: s.facade, roughness: 0.5 }), wood = std({ color: 0x8a5a3c, roughness: 0.7 });
    box(5.2, 1.05, 0.9, 0, 0.53, -hd + 1.7, trimM); box(5.4, 0.08, 1.0, 0, 1.09, -hd + 1.7, wood); // balcão
    const cols = [0xff6b6b, 0x5fd0ff, 0xffd166, 0x7dff9a, 0xb388ff, 0xff9f43]; const shelfM = std({ color: 0xe9e2d6, roughness: 0.8 });
    for (const sx of [-1, 1]) { box(0.5, 2.4, s.D - 3, sx * (hw - 0.6), 1.2, 0, shelfM); for (let k = 0; k < 3; k++) for (let j = 0; j < Math.floor((s.D - 4) / 0.9); j++) box(0.32, 0.32, 0.5, sx * (hw - 0.65), 0.55 + k * 0.75, -s.D / 2 + 2.2 + j * 0.9, std({ color: cols[(j + k) % 6], roughness: 0.6 })); }
    if (s.kind === 'surf') for (let k = 0; k < 4; k++) { const b = box(0.55, 2.2, 0.08, -3 + k * 2, 1.2, -hd + 0.45, std({ color: cols[k], roughness: 0.4 })); b.rotation.z = 0.08; }
    if (s.kind === 'bike') for (let k = 0; k < 3; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.04, 6, 16), std({ color: 0x222222 })); own.push(r.geometry); for (const dz of [-0.55, 0.55]) { const w = r.clone(); w.rotation.y = Math.PI / 2; w.position.set(-3 + k * 1.6, 0.36, 1 + dz); g.add(w); } box(0.06, 0.06, 1.0, -3 + k * 1.6, 0.66, 1, std({ color: cols[k] })); }
    if (s.kind === 'musica') { for (let k = 0; k < 6; k++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.02, 20), std({ color: 0x111111, roughness: 0.3 })); own.push(d.geometry); d.rotation.x = Math.PI / 2; d.position.set(-3.5 + k * 1.4, 2.6, -hd + 0.25); g.add(d); } }
    if (s.kind === 'sorvete' || s.kind === 'cafe' || s.kind === 'suco') { for (const x of [-3.5, 3.5]) { box(0.9, 0.06, 0.9, x, 0.75, 1.6, wood); box(0.08, 0.75, 0.08, x, 0.37, 1.6, wood); } }
    const mt = canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#1d1d1f'; c.fillRect(0, 0, w, h); c.fillStyle = s.neon; c.font = '800 34px sans-serif'; c.textAlign = 'center'; c.fillText(s.icon + ' ' + s.name, w / 2, 48); c.fillStyle = '#fff'; c.font = '600 28px sans-serif'; s.items.forEach((it, i) => c.fillText(it[0] + (it[1] ? '  ' + LOJAS.money + it[1] : ''), w / 2, 108 + i * 48)); }); own.push(mt);
    const mg = new THREE.PlaneGeometry(3.2, 1.6); own.push(mg); const mm = new THREE.Mesh(mg, bas({ map: mt })); mm.position.set(0, 2.6, -hd + 0.2); g.add(mm);
    // atendente + clientes
    const GG = partGeos(), mat = bodyMat(0.78); own.push(mat); const npcs = s.npcs = [{ x: 0, z: -hd + 0.9, h: 0, mode: 'idle', ph: 0 }, { x: -2.4, z: 0.6, h: 2.6, mode: 'phone', ph: 1.3 }, { x: 2.6, z: 1.8, h: -2.2, mode: 'idle', ph: 2.1 }];
    const n = npcs.length, mk = (geo, cnt) => { const im = new THREE.InstancedMesh(geo, mat, cnt); g.add(im); own.push(im, geo); return im; }; const P = s.parts = { torso: mk(GG.torso, n), head: mk(GG.head, n), hair: mk(GG.hair, n), legs: mk(GG.leg, n * 2), arms: mk(GG.arm, n * 2) };
    const col = new THREE.Color(), SK = [0xf1c27d, 0x8d5524, 0xc68642]; npcs.forEach((p, j) => { P.torso.setColorAt(j, col.set(j ? [0x23395b, 0xffd166][j - 1] : s.facade)); P.head.setColorAt(j, col.set(SK[j])); P.hair.setColorAt(j, col.set(j % 2 ? 0x6a4e2a : 0x1a1110)); for (const q of [0, 1]) { P.legs.setColorAt(j * 2 + q, col.set(0x3a3f46)); P.arms.setColorAt(j * 2 + q, col.set(SK[j])); } });
    this.pose(s, 0);
  }
  pose(s, t) { const P = s.parts; if (!P) return; const B = new THREE.Matrix4(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
    s.npcs.forEach((p, i) => { const ps = poseFor(p.mode, t + p.ph, 1); Q.setFromAxisAngle(up, p.h); V.set(p.x, 0.04 + ps.yOff, p.z); B.compose(V, Q, S); P.torso.setMatrixAt(i, B); P.head.setMatrixAt(i, B); P.hair.setMatrixAt(i, B);
      for (const [k, sx, a] of [[0, -0.1, ps.legL], [1, 0.1, ps.legR]]) { M.makeRotationX(a).setPosition(sx, 0.93, 0); P.legs.setMatrixAt(i * 2 + k, M.premultiply(B)); } for (const [k, sx, a] of [[0, -0.27, ps.armL], [1, 0.27, ps.armR]]) { M.makeRotationX(a).setPosition(sx, 1.49, 0); P.arms.setMatrixAt(i * 2 + k, M.premultiply(B)); } });
    for (const k in P) { P[k].instanceMatrix.needsUpdate = true; if (P[k].instanceColor) P[k].instanceColor.needsUpdate = true; } }
  dropInner(s) { if (!s.inner) return; s.g.remove(s.inner.g); for (const o of s.inner.own) o.dispose && o.dispose(); s.inner = null; s.parts = null; }
  // ---------------------------------------------------------------- entrar, comprar, quiz
  doorOut(s) { return this.w(s, 0, s.D / 2 + 1.8); }
  enter(s) { const G = this.G; if (!G.player || G.player.vehicle) return false; const [x, z] = this.w(s, 0, s.D / 2 - 2.2); G.teleport(x, z, s.th + Math.PI); this.build(s); this.buildInner(s); return true; }
  exit(s) { const [x, z] = this.doorOut(s); this.G.teleport(x, z, s.th); return true; }
  atDoor() { const p = this.G.player; if (!p || p.vehicle) return null; for (const s of this.shops) { const [a, b] = this.l(s, p.x, p.z); if (Math.abs(a) < 2.4 && b > s.D / 2 - 0.2 && b < s.D / 2 + 3.5) return s; } return null; }
  act() { const G = this.G, p = G.player; if (!p) return false; if (this.here) { if (this.quiz) return true; this.buy(0); return true; } const s = this.atDoor(); if (s) { this.enter(s); return true; } return false; }
  buy(i) {
    const s = this.here; if (!s) return false; const it = s.items[i]; if (!it) return false; const [name, price, type, en] = it; const V = this.V();
    if (type === 'som') { this.playTune(); this.toast('🎵 Tocando um som da casa na vitrola!'); return true; }
    if (type === 'quiz') { this.startQuiz(); return true; }
    if (type === 'col' && this.data.own.includes(s.id + ':' + i)) { this.toast(s.icon + ' Você já tem: ' + name + ' (coleção ' + this.data.own.length + ')'); return true; }
    if (price > 0) { if (!V || !V.add(-price, 'loja496')) { this.toast(s.icon + ' ' + name + ' custa ' + LOJAS.money + price + ' — pegue moedas pela cidade 🙂'); return false; } }
    if (type === 'food') { V.eat ? V.eat(en || 15) : null; this.toast(s.icon + ' ' + name + ' · energia +' + (en || 15) + ' ⚡'); }
    else if (type === 'col') { this.data.own.push(s.id + ':' + i); this.save(); this.toast('🎁 ' + name + ' entrou na sua coleção (' + this.data.own.length + ' itens)'); }
    else if (type === 'bike' || type === 'scoot') { const R = this.G.nov.get('ride'); this.exit(s); const [x, z] = this.w(s, 2.6, s.D / 2 + 2.4); if (R && R.spawn) { const r = R.spawn(x, z, s.th, type); this.G.teleport(x - Math.sin(s.th) * 0.5, z - Math.cos(s.th) * 0.5, s.th); R.mount(r); } this.toast('🚲 Aluguel pago! Boa pedalada — devolva quando quiser apertando Descer.'); }
    this.card._k = null; this.lastBuy = { id: s.id, i, ok: true }; return true;
  }
  startQuiz() { const s = this.here; this.quiz = { q: [...QUIZ].sort(() => Math.random() - 0.5).slice(0, 3), i: 0, ok: 0 }; this.card._k = null; }
  answer(k) { const Z = this.quiz; if (!Z) return; const q = Z.q[Z.i]; if (k === q[2]) Z.ok++; Z.i++; if (Z.i >= Z.q.length) { let msg = '🎵 Quiz: ' + Z.ok + '/3 acertos'; if (Z.ok >= 2 && this.data.quizDay !== this.data.day) { const V = this.V(); if (V && V.add(2, 'quiz496')) { this.data.quizDay = this.data.day; this.save(); msg += ' · +2 🪙'; } } else if (Z.ok >= 2) msg += ' · prêmio de hoje já ganho'; this.toast(msg, 2600); this.quizRes = Z.ok; this.quiz = null; } this.card._k = null; }
  playTune() { try { const C = this._ac || (this._ac = new (window.AudioContext || window.webkitAudioContext)()); const t0 = C.currentTime + 0.02; [523, 659, 784, 659, 880, 784].forEach((f, i) => { const o = C.createOscillator(), g = C.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0 + i * 0.18); g.gain.exponentialRampToValueAtTime(0.12, t0 + i * 0.18 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.18 + 0.17); o.connect(g).connect(C.destination); o.start(t0 + i * 0.18); o.stop(t0 + i * 0.18 + 0.2); }); } catch (e) { } }
  click(k, i) { if (k === 'in') { const s = this.atDoor(); if (s) this.enter(s); } else if (k === 'buy') this.buy(i); else if (k === 'ans') this.answer(i); else if (k === 'out' && this.here) this.exit(this.here); }
  ui() { const G = this.G, c = this.card, ky = G.touch ? '' : ' (E)'; const s = this.here, d = s ? null : this.atDoor(); const Z = this.quiz;
    const key = s ? 'in:' + s.id + ':' + (Z ? Z.i : '-') + ':' + this.data.own.length : d ? 'door:' + d.id : ''; if (c._k === key) return; c._k = key; c.replaceChildren(); c.hidden = !key; if (!key) return;
    const btn = (txt, k, i, bg) => { const b = el('button', txt); b.dataset.k = k; b.dataset.i = String(i); Object.assign(b.style, { margin: '3px', padding: '6px 10px', borderRadius: '10px', border: '0', background: bg || '#2ab3b8', color: '#fff', font: '700 14px system-ui,sans-serif' }); c.append(b); };
    if (d) { c.append(el('div', d.icon + ' ' + d.name + ' · ' + d.sub)); btn('🚪 Entrar' + ky, 'in', 0, d.facade ? '#' + d.facade.toString(16).padStart(6, '0') : null); return; }
    if (Z) { const q = Z.q[Z.i]; c.append(el('div', '🎵 ' + (Z.i + 1) + '/3 · ' + q[0])); q[1].forEach((a, i) => btn(a, 'ans', i, '#6c4bd8')); return; }
    c.append(el('div', s.icon + ' ' + s.name + ' — “' + s.hi[Math.floor(G.t / 6) % s.hi.length] + '”')); s.items.forEach((it, i) => btn(it[0] + (it[1] ? ' ' + LOJAS.money + it[1] : '') + (it[2] === 'col' && this.data.own.includes(s.id + ':' + i) ? ' ✓' : ''), 'buy', i)); btn('🚪 Sair', 'out', 0, '#555'); }
  update(dt, t, camera) {
    const G = this.G, p = G.player; if (!p || !G.started) return; const cx = camera.position.x, cz = camera.position.z; let here = null;
    let b1 = false; for (const s of this.shops) { const d = Math.hypot(cx - s.x, cz - s.z); if (!s.g && d < 320 && !b1) { this.build(s); b1 = true; } if (!s.g) continue; s.g.visible = d < 420; if (d < 60) this.buildInner(s); else if (d > 100) this.dropInner(s);
      const inn = !p.vehicle && this.inside(s, p.x, p.z); if (inn) here = s; s.roof.visible = !inn; if (s.inner && d < 40) this.pose(s, t); }
    if (here !== this.here) { this.here = here; this.quiz = null; this.card._k = null; if (here) this.toast(here.icon + ' ' + here.name + ': “' + here.hi[0] + '”', 2000); }
    { const rm = G.env && G.env.rainMesh; if (rm && (here || this._rain)) { rm.layers.set(here ? 31 : 0); this._rain = !!here; } }
    this.ui();
  }
}
