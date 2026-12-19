// t215u: Encontros de carros — clássicos de colecionador na areia da praia e caminhonetes tunadas em pontos estratégicos.
// Cada encontro: 20 carros parados (fora das ruas), arco de festival com bandeirolas, e figurantes que andam entre os carros,
// param para admirar, apontam e conversam (balões em pt-BR quando o jogador está perto). Tudo é montado só quando o jogador
// chega perto (< 360 m) e desmontado longe (> 520 m); os figurantes só são animados perto (< 120 m). Ao descobrir um encontro
// aparece o aviso "Novo local descoberto" (estilo festival) com a opção de ver a apresentação com a câmera de cinema.
import * as THREE from 'three';
import { HOOKS, addBox, removeBox, surfaceY } from './world.js';
import { Vehicle, randomTune, bodyPaintMat } from './vehicles.js';
import { canvasTex, rng } from './util.js';
import { partGeos, poseFor, bodyMat } from './people.js';

export const MEETS = [
  { id: 'classicos', name: 'Encontro de Clássicos', sub: 'Colecionadores · Praia de Solara', icon: '🚘', kind: 'classic', cx: 347, cz: -628, axis: 'z', rowA: 334.5, rowB: 359.5, from: -650, step: 4.6, col: '#ffcf6b' },
  { id: 'trucks_sul', name: 'Encontro de Caminhonetes', sub: 'Tunadas · Ponta Sul (farol)', icon: '🛻', kind: 'truck', cx: 100, cz: 649, axis: 'x', rowA: 635.5, rowB: 662.5, from: 76, step: 5.4, col: '#7dff6a' },
  { id: 'trucks_glades', name: 'Encontro de Caminhonetes', sub: 'Tunadas · Glades (lama e trilha)', icon: '🛻', kind: 'truck', cx: -790, cz: -40, axis: 'x', rowA: -53, rowB: -27, from: -814, step: 5.4, col: '#ff9a3c' },
];
const SAVE_KEY = 'mbd-encontros-v1';
const CLASSIC_COLS = [0x7fd6e8, 0xf4c2c2, 0xfff3b0, 0x9be89b, 0xe85d5d, 0xf5f0e6, 0x3a5fcd, 0xff9f6b, 0x2b2b2b, 0xb3e5d1, 0x8e2c3c, 0xffd1dc];
const SKIN = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac, 0x6b3e26], HAIR = [0x1a1110, 0x3b2314, 0x6a4e2a, 0xd8b26e, 0x111111, 0xbdbdbd], CLOTH = [0xf8f6f0, 0x23395b, 0x0e6b5c, 0xe9dcc0, 0x3a3f46, 0x8ecae6, 0xff7f6e, 0xf7a8c4, 0xffd166, 0x6d4c41, 0xc62828];
// diálogos: [quem olha, dono/amigo responde]
export const LINES = {
  classic: [
    ['Que lindo seu carro! 😍', 'Obrigado! É de 1962, original de fábrica.'], ['É original de fábrica?', 'Até o rádio é original! Só troquei os pneus.'],
    ['Motor V8?', 'V8, restaurei sozinho na garagem. Três anos!'], ['Que cromado brilhante!', 'Passei cera a manhã inteira ✨'],
    ['Essa cor é de época?', 'Azul piscina, cor original de 1958.'], ['Meu avô tinha um igual!', 'Então você sabe: esse não quebra nunca!'],
    ['Olha esses rabos de peixe!', 'Design dos anos 50, não fazem mais assim.'], ['Quanto tempo de restauração?', 'Dois anos e muita paciência 😅'],
    ['Que interior impecável!', 'Couro costurado à mão!'], ['Ronca esse motor pra gente!', 'Só no fim do encontro, pra não assustar ninguém 😄'],
    ['Foto com ele pode?', 'Claro! Fica do lado do farol redondo.'], ['Isso é peça de museu!', 'Museu sobre rodas, e roda bem! 🚗'],
  ],
  truck: [
    ['Que caminhonete tunada! 🔥', 'Suspensão elevada e roda aro 20!'], ['Esse neon embaixo é top!', 'À noite parece que ela flutua 💜'],
    ['Quantos cavalos?', 'Uns 450, preparada na Oficina Neon.'], ['Que pneu é esse?', 'Lameiro! Sobe qualquer trilha dos Glades.'],
    ['Seu carro é muito bonito!', 'Valeu! Montei peça por peça.'], ['Essa barra de LED ilumina muito?', 'Parece dia na trilha!'],
    ['Já atolou com ela?', 'Nunca! Quer dizer… só uma vez 😅'], ['Que adesivo maneiro!', 'Desenhei eu mesmo!'],
    ['Cabe a galera toda na caçamba?', 'Cabe a prancha, o cooler e a turma!'], ['Bora fazer uma trilha depois?', 'Bora! Saímos no pôr do sol.'],
    ['Esse som é potente?', 'Treme a praia inteira 🔊'], ['Que pintura incrível!', 'Pintura com glitter, pega a luz do sol!'],
  ],
  player: ['Que lindo seu carro! 😍', 'Ei, seu carro é muito bonito!', 'Traz ele pro encontro!', 'Belo carro! Tá bem cuidado!', 'Que máquina! 🔥'],
  playerFoot: ['Oi! Veio ver os carros?', 'Bem-vindo(a) ao encontro! 👋', 'Escolhe o seu preferido!', 'Já viu aquele ali? Uma joia!'],
};

const bx = (sx, sy, sz, x, y, z) => new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z);
function merged(list) { const pos = [], nor = []; for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); g0.dispose(); if (g !== g0) g.dispose(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; }
const R = (k) => { const x = Math.sin(k * 12.9898) * 43758.5453; return x - Math.floor(x); };

export class Encontros {
  constructor(G) {
    this.G = G; this.meets = MEETS.map(m => ({ ...m, built: false, slots: this.slots(m) })); this.lines = 0; this.cine = null;
    try { this.seen = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') || {}; } catch (e) { this.seen = {}; }
    HOOKS.map.push((g, X, Z) => { g.font = '18px sans-serif'; g.textAlign = 'center'; for (const m of MEETS) { g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.arc(X(m.cx), Z(m.cz), 12, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillText(m.icon, X(m.cx), Z(m.cz) + 6); g.font = 'bold 11px sans-serif'; g.fillStyle = m.col; g.fillText(m.kind === 'classic' ? 'Clássicos' : 'Caminhonetes', X(m.cx), Z(m.cz) + 26); g.font = '18px sans-serif'; } });
    try { G.ui && G.ui.refreshMap && G.ui.refreshMap(); } catch (e) { }
    const hud = document.getElementById('hud') || document.body;
    this.bub = [0, 1, 2].map(() => { const d = document.createElement('div'); d.className = 'meetBub'; d.hidden = true; hud.appendChild(d); return d; });
    const ban = this.banner = document.createElement('div'); ban.id = 'discBanner'; ban.hidden = true; hud.appendChild(ban);
    ban.addEventListener('pointerdown', e => e.stopPropagation()); ban.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); if (b.dataset.a === 'cine') this.startCine(this._banM); this.hideBanner(); });
    const lb = this.letter = document.createElement('div'); lb.id = 'cineBars'; lb.hidden = true; lb.innerHTML = '<i></i><i></i><b></b><button>Pular ⏭</button>'; document.body.appendChild(lb);
    lb.querySelector('button').addEventListener('click', e => { e.stopPropagation(); this.cine = null; lb.hidden = true; });
  }
  // vagas: 2 fileiras de 10, frente virada para o corredor do meio
  slots(m) {
    const out = []; for (let row = 0; row < 2; row++) for (let i = 0; i < 10; i++) { const a = m.from + i * m.step, r = row ? m.rowB : m.rowA; const x = m.axis === 'z' ? r : a, z = m.axis === 'z' ? a : r; const h = Math.atan2(m.axis === 'z' ? m.cx - x : 0, m.axis === 'z' ? 0 : m.cz - z); out.push({ x, z, h, row, i }); }
    return out;
  }
  // ---------------------------------------------------------------- montagem
  build(m) {
    if (m.built) return; m.built = true; const G = this.G, lo = (G.Q || {}).level === 'low'; const g = m.g = new THREE.Group(); G.scene.add(g); m.cars = []; m.boxes = []; m.own = []; m.taken = new Set();
    m.slots.forEach((s, k) => {
      let type, color, tune = null; const r = R(k + m.cx);
      if (m.kind === 'classic') { type = r < 0.55 ? 'classic' : r < 0.85 ? 'sedan' : 'pickup'; color = CLASSIC_COLS[(k * 5 + 3) % CLASSIC_COLS.length]; }
      else { type = r < 0.5 ? 'pickup' : r < 0.8 ? 'trilha' : 'jipe'; tune = randomTune(rng(k * 31 + Math.abs(m.cz | 0) + 7)); }
      const v = new Vehicle(type, G.scene, G.Q, color, tune); v.place(s.x, s.z, s.h); v.parked = true; v.meet = m.id;
      if (m.kind === 'classic') this.retro(v, k, lo);
      m.cars.push(v);
      const L = v.spec.len / 2 + 0.1, W2 = v.spec.w / 2 + 0.1; const alongX = Math.abs(Math.sin(s.h)) > 0.7; m.boxes.push(alongX ? addBox(s.x - L, s.z - W2, s.x + L, s.z + W2, 1.6) : addBox(s.x - W2, s.z - L, s.x + W2, s.z + L, 1.6));
    });
    this.bake(m, lo); this.buildFestival(m, lo); this.buildNpcs(m);
  }
  // os 20 carros viram poucas malhas (uma por material): de ~400 chamadas de desenho para ~15 (celular agradece)
  bake(m, lo) {
    if (m.baked) { for (const bm of m.baked) { if (m.g) m.g.remove(bm); if (bm.geometry) bm.geometry.dispose(); } m.baked = []; }
    const groups = new Map(); m.drawBefore = 0;
    m.cars.forEach((v, idx) => { if (m.taken && m.taken.has(idx)) return; v.root.updateMatrixWorld(true); v.root.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; for (let q = o; q; q = q.parent) if (!q.visible) return; const mat = o.material; if (!mat || Array.isArray(mat)) return; m.drawBefore++; let a = groups.get(mat); if (!a) groups.set(mat, a = []); a.push(o); }); });
    m.baked = [];
    for (const [mat, list] of groups) {
      const wantC = !!mat.vertexColors, wantUV = !!(mat.map || mat.alphaMap); let n = 0; const geos = list.map(o => { let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld); if (!g.attributes.normal) g.computeVertexNormals(); n += g.attributes.position.count; return g; });
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = wantC ? new Float32Array(n * 3).fill(1) : null, uv = wantUV ? new Float32Array(n * 2) : null; let k = 0;
      for (const g of geos) { const c = g.attributes.position.count; pos.set(g.attributes.position.array, k * 3); nor.set(g.attributes.normal.array, k * 3); if (col && g.attributes.color && g.attributes.color.itemSize === 3) col.set(g.attributes.color.array, k * 3); if (uv && g.attributes.uv) uv.set(g.attributes.uv.array, k * 2); k += c; g.dispose(); }
      const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); bg.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); if (col) bg.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (uv) bg.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      const mesh = new THREE.Mesh(bg, mat); mesh.castShadow = !lo && this.G.Q.level === 'high'; mesh.receiveShadow = !lo; mesh.renderOrder = list[0].renderOrder || 0; m.g.add(mesh); m.baked.push(mesh); m.own.push(bg);
    }
    m.cars.forEach((v, idx) => { if (!m.taken || !m.taken.has(idx)) this.G.scene.remove(v.root); });
  }
  // detalhes de época nos clássicos: teto saia-e-blusa (duas cores), friso cromado, rabo de peixe nos sedãs, para-choque cromado
  retro(v, k, lo) {
    const S = this._retro || (this._retro = { chrome: new THREE.MeshStandardMaterial({ color: 0xf0f0f0, roughness: 0.12, metalness: 1 }), cream: new THREE.MeshStandardMaterial({ color: 0xfaf6ea, roughness: 0.35, metalness: 0.2 }), geo: {} });
    const sp = v.spec, w = sp.w, L = sp.len; const kids = v.body.children; if (kids[2] && k % 3 !== 0) kids[2].material = S.cream;
    const key = v.type; let gg = S.geo[key];
    if (!gg) { const list = [bx(0.04, 0.05, L * 0.8, w / 2 + 0.005, 0.62, 0), bx(0.04, 0.05, L * 0.8, -w / 2 - 0.005, 0.62, 0), bx(w * 1.02, 0.12, 0.12, 0, 0.42, L / 2 + 0.05), bx(w * 1.02, 0.12, 0.12, 0, 0.42, -L / 2 - 0.02), new THREE.SphereGeometry(0.06, 8, 6).translate(0, 0.98, L / 2 - 0.5)]; gg = S.geo[key] = { chrome: merged(list) };
      if (key === 'sedan') gg.fins = merged([-1, 1].map(sd => new THREE.BoxGeometry(0.05, 0.34, 1.15).translate(0, 0.17, -0.55).rotateX(-0.22).translate(sd * (w / 2 - 0.1), 0.92, -L / 2 + 1.3))); }
    v.body.add(new THREE.Mesh(gg.chrome, S.chrome)); if (gg.fins) v.body.add(new THREE.Mesh(gg.fins, bodyPaintMat(v) || S.cream));
  }
  buildFestival(m, lo) {
    const g = m.g; const ax = m.axis === 'z'; const a0 = m.from - 6, a1 = m.from + 9 * m.step + 6; const mid = (m.rowA + m.rowB) / 2;
    const P = (a, r) => ax ? [r, a] : [a, r];
    // arco de entrada com o nome do encontro (placa iluminada) + bandeirolas coloridas ao longo do corredor
    const tex = canvasTex(1024, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#1a0f2e'); gr.addColorStop(1, '#2e1238'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.strokeStyle = m.col; c.lineWidth = 10; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = '#fff'; c.textAlign = 'center'; const t1 = m.name.toUpperCase(); let f1 = 84; c.font = `800 ${f1}px sans-serif`; while (c.measureText(t1).width > w - 60 && f1 > 30) { f1 -= 2; c.font = `800 ${f1}px sans-serif`; } c.fillText(t1, w / 2, 118); c.fillStyle = m.col; let f2 = 46; c.font = `600 ${f2}px sans-serif`; while (c.measureText(m.sub).width > w - 60 && f2 > 20) { f2 -= 2; c.font = `600 ${f2}px sans-serif`; } c.fillText(m.sub, w / 2, 196); });
    const sm = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide }); m.own.push(tex, sm);
    const span = Math.abs(m.rowB - m.rowA) - 6; const [ex, ez] = P(a0 - 2, mid); const gy = surfaceY(ex, ez);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(span * 0.8, span * 0.2), sm); sign.position.set(ex, gy + 6.2, ez); sign.rotation.y = ax ? 0 : Math.PI / 2; g.add(sign); m.own.push(sign.geometry);
    const postM = new THREE.MeshStandardMaterial({ color: 0x222228, roughness: 0.5, metalness: 0.6 }); m.own.push(postM); const posts = [];
    for (const s of [-1, 1]) { const [px, pz] = ax ? [mid + s * span * 0.42, a0 - 2] : [a0 - 2, mid + s * span * 0.42]; posts.push(new THREE.CylinderGeometry(0.18, 0.22, 7.6, 10).translate(px, surfaceY(px, pz) + 3.8, pz)); }
    // postes das bandeirolas nos quatro cantos + no fim
    const corners = [[a0, m.rowA - (m.rowB > m.rowA ? 4 : -4)], [a1, m.rowA - (m.rowB > m.rowA ? 4 : -4)], [a0, m.rowB + (m.rowB > m.rowA ? 4 : -4)], [a1, m.rowB + (m.rowB > m.rowA ? 4 : -4)]].map(([a, r]) => P(a, r));
    for (const [px, pz] of corners) posts.push(new THREE.CylinderGeometry(0.08, 0.1, 6, 8).translate(px, surfaceY(px, pz) + 3, pz));
    const pm = new THREE.Mesh(merged(posts), postM); g.add(pm); m.own.push(pm.geometry);
    // bandeirolas: triângulos instanciados em duas linhas (de canto a canto, passando por cima dos carros)
    const flagG = new THREE.BufferGeometry(); flagG.setAttribute('position', new THREE.Float32BufferAttribute([-0.28, 0, 0, 0.28, 0, 0, 0, -0.55, 0], 3)); flagG.computeVertexNormals(); m.own.push(flagG);
    const flagM = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }); m.own.push(flagM);
    const lines = [[corners[0], corners[1]], [corners[2], corners[3]], [corners[0], corners[3]], [corners[2], corners[1]]]; const N = 28; const fl = new THREE.InstancedMesh(flagG, flagM, lines.length * N); const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1); const cc = new THREE.Color(); const FC = [0xff3f6c, 0xffd23f, 0x29f0ff, 0x7dff6a, 0xb45cff, 0xff9a3c];
    let n = 0; for (const [[x0, z0], [x1, z1]] of lines) { const hh = Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2; for (let i = 0; i < N; i++) { const t = (i + 0.5) / N; const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; const y = surfaceY(x, z) + 5.9 - Math.sin(t * Math.PI) * 1.6; q.setFromAxisAngle(up, hh); mt.compose(V.set(x, y, z), q, S1); fl.setMatrixAt(n, mt); fl.setColorAt(n, cc.set(FC[n % FC.length])); n++; } }
    fl.instanceMatrix.needsUpdate = true; g.add(fl); m.own.push(fl);
    // tapete/piso do evento (clássicos: deck de madeira claro sobre a areia; caminhonetes: terra batida)
    const L = Math.abs(a1 - a0), Wd = Math.abs(m.rowB - m.rowA) + 10; const [fx, fz] = P((a0 + a1) / 2, mid); const fy = surfaceY(fx, fz);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(ax ? Wd : L, ax ? L : Wd).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: m.kind === 'classic' ? 0xd9c7a2 : 0x7a6a52, roughness: 0.95, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    floor.position.set(fx, fy + 0.03, fz); floor.renderOrder = 1; g.add(floor); m.own.push(floor.geometry, floor.material);
    // tenda de comidinhas/som no fim do corredor
    const [tx, tz] = P(a1 + 4.5, mid); const ty = surfaceY(tx, tz); const tent = new THREE.Mesh(new THREE.ConeGeometry(3.4, 2.2, 4).rotateY(Math.PI / 4).translate(tx, ty + 3.9, tz), new THREE.MeshStandardMaterial({ color: m.kind === 'classic' ? 0xff6b6b : 0x2ecc71, roughness: 0.7 })); g.add(tent); m.own.push(tent.geometry, tent.material);
    const tl = []; for (const [dx, dz] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) tl.push(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 6).translate(tx + dx, ty + 1.4, tz + dz)); tl.push(bx(3.6, 1.0, 1.0, tx, ty + 0.5, tz)); const tm = new THREE.Mesh(merged(tl), postM); g.add(tm); m.own.push(tm.geometry);
    m.boxes.push(addBox(tx - 1.9, tz - 0.6, tx + 1.9, tz + 0.6, 1.1));
  }
  // figurantes: donos ao lado dos carros, visitantes passeando, grupinhos conversando
  buildNpcs(m) {
    const npcs = m.npcs = []; const ax = m.axis === 'z'; const mid = (m.rowA + m.rowB) / 2; const P = (a, r) => ax ? [r, a] : [a, r];
    const sideOf = (s) => (s.row ? m.rowB : m.rowA) + Math.sign(mid - (s.row ? m.rowB : m.rowA)) * 3.6; // ponto no corredor em frente ao carro
    for (let i = 0; i < 20; i++) {
      const s = m.slots[(i * 7) % 20], role = i < 6 ? 'owner' : 'visitor'; const [x, z] = P(s[ax ? 'z' : 'x'] + (i < 6 ? 1.6 : 0), sideOf(s) + (i < 6 ? 0 : (R(i) - 0.5) * 3));
      npcs.push({ x, z, h: 0, role, slot: (i * 7) % 20, mode: 'idle', st: 'look', t: 2 + R(i + 3) * 6, ph: R(i) * 6, sty: R(i + 11), man: R(i + 7) < 0.5, tx: x, tz: z, sp: 1.0 + R(i + 5) * 0.4 });
    }
    // dois grupinhos de conversa (pares)
    for (const [a, b] of [[6, 7], [12, 13]]) { const A = npcs[a], B = npcs[b]; B.x = A.x + (ax ? 0 : 1.3); B.z = A.z + (ax ? 1.3 : 0); A.pair = b; B.pair = a; A.st = B.st = 'chat'; A.t = B.t = 10 + R(a) * 8; }
    const lo = (this.G.Q || {}).level === 'low', GG = partGeos(), mat = bodyMat(0.78); m.own.push(mat); const n = npcs.length;
    const mk = (geo, cnt) => { const im = new THREE.InstancedMesh(geo, mat, cnt); im.castShadow = !lo; im.frustumCulled = false; m.g.add(im); m.own.push(im, geo); return im; };
    const Pp = m.parts = { torso: mk(GG.torso, n), head: mk(GG.head, n), hair: mk(GG.hair, n), legs: mk(GG.leg, n * 2), arms: mk(GG.arm, n * 2) };
    const col = new THREE.Color(); npcs.forEach((p, i) => { const sk = SKIN[Math.floor(R(i + 50) * SKIN.length)]; Pp.torso.setColorAt(i, col.set(CLOTH[Math.floor(R(i + 60) * CLOTH.length)])); Pp.head.setColorAt(i, col.set(sk)); Pp.hair.setColorAt(i, col.set(HAIR[Math.floor(R(i + 80) * HAIR.length)])); const pants = CLOTH[Math.floor(R(i + 70) * CLOTH.length)]; for (const k of [0, 1]) { Pp.legs.setColorAt(i * 2 + k, col.set(pants)); Pp.arms.setColorAt(i * 2 + k, col.set(sk)); } p.scale = (p.man ? 1 : 0.94) + R(i + 90) * 0.08; });
    for (const p of npcs) this.faceCar(m, p);
    this.pose(m, 0);
  }
  carOf(m, p) { return m.slots[p.slot]; }
  faceCar(m, p) { const s = this.carOf(m, p); p.h = Math.atan2(s.x - p.x, s.z - p.z); }
  pickNext(m, p, i) { // visitante: escolhe outro carro e anda até a frente dele
    const ax = m.axis === 'z', mid = (m.rowA + m.rowB) / 2; p.slot = (p.slot + 1 + Math.floor(R(i + this.G.t) * 7)) % 20; const s = m.slots[p.slot]; const r = (s.row ? m.rowB : m.rowA) + Math.sign(mid - (s.row ? m.rowB : m.rowA)) * (3.2 + R(i + 1) * 1.2); const a = (ax ? s.z : s.x) + (R(i + 2) - 0.5) * 1.6;
    p.tx = ax ? r : a; p.tz = ax ? a : r; p.st = 'walk';
  }
  pose(m, t) {
    const P = m.parts; if (!P) return; const Mx = this._m || (this._m = new THREE.Matrix4()), B = this._b || (this._b = new THREE.Matrix4()), Qq = this._q || (this._q = new THREE.Quaternion()), V = this._v || (this._v = new THREE.Vector3()), Sc = this._s || (this._s = new THREE.Vector3()), up = this._up || (this._up = new THREE.Vector3(0, 1, 0)), Wd = this._wd || (this._wd = new THREE.Matrix4().makeScale(1.16, 1, 1.1));
    m.npcs.forEach((p, i) => { const mode = p.st === 'walk' ? 'walk' : p.st === 'chat' ? 'chat' : p.st === 'point' ? 'wave' : 'idle'; const ps = poseFor(mode, t * (mode === 'walk' ? 5.2 : 1) + p.ph, mode === 'walk' ? 0.55 : 0, 0, p.sty);
      if (p.st === 'point') { ps.armR = -1.45; ps.armL = 0.05; } if (p.st === 'look') { ps.lean = 0.12; ps.armL = ps.armR = 0.28; }
      Qq.setFromAxisAngle(up, p.h); V.set(p.x, surfaceY(p.x, p.z) + 0.03 + ps.yOff, p.z); Sc.setScalar(p.scale); B.compose(V, Qq, Sc); if (ps.lean) B.multiply(Mx.makeRotationX(ps.lean));
      P.torso.setMatrixAt(i, p.man ? Mx.multiplyMatrices(B, Wd) : B); P.head.setMatrixAt(i, B); P.hair.setMatrixAt(i, B);
      for (const [k, sx, a] of [[0, -0.1, ps.legL], [1, 0.1, ps.legR]]) { Mx.makeRotationX(a).setPosition(sx, 0.93, 0); P.legs.setMatrixAt(i * 2 + k, Mx.premultiply(B)); }
      const aw = p.man ? 0.305 : 0.27; for (const [k, sx, a] of [[0, -aw, ps.armL], [1, aw, ps.armR]]) { Mx.makeRotationX(a).setPosition(sx, 1.49, 0); P.arms.setMatrixAt(i * 2 + k, Mx.premultiply(B)); } });
    for (const k of Object.keys(P)) { P[k].instanceMatrix.needsUpdate = true; if (P[k].instanceColor) P[k].instanceColor.needsUpdate = true; }
  }
  drop(m) {
    if (!m.built) return; m.built = false; const G = this.G; m.cars.forEach((v, idx) => { if (!m.taken || !m.taken.has(idx)) v.dispose(G.scene); }); for (const b of m.boxes) if (b) removeBox(b); for (const o of m.own) if (o.dispose) o.dispose(); G.scene.remove(m.g); m.g = null; m.cars = m.npcs = m.parts = null; m.boxes = []; m.own = [];
    for (const b of this.bub) b.hidden = true;
  }
  // ---------------------------------------------------------------- comportamento
  step(m, dt, t) {
    const pl = this.G.player; m.npcs.forEach((p, i) => {
      p.t -= dt;
      if (p.st === 'walk') { const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz); if (d < 0.25) { p.st = R(i + Math.floor(t)) < 0.35 ? 'point' : 'look'; p.t = 4 + R(i + t) * 7; this.faceCar(m, p); } else { const s = Math.min(d, p.sp * dt); p.x += dx / d * s; p.z += dz / d * s; p.h = Math.atan2(dx, dz); } return; }
      // jogador bem perto: vira para ele
      const dp = Math.hypot(pl.x - p.x, pl.z - p.z); if (dp < 3.2 && p.st !== 'chat') { const want = Math.atan2(pl.x - p.x, pl.z - p.z); p.h += Math.atan2(Math.sin(want - p.h), Math.cos(want - p.h)) * Math.min(1, dt * 4); }
      if (p.st === 'chat' && p.pair != null) { const o = m.npcs[p.pair]; p.h = Math.atan2(o.x - p.x, o.z - p.z); }
      if (p.t > 0) return;
      if (p.st === 'point') { p.st = 'look'; p.t = 3 + R(i + t) * 4; return; }
      if (p.role === 'owner') { p.st = R(i + t) < 0.5 ? 'look' : 'point'; p.t = 5 + R(i + t + 1) * 6; return; }
      if (p.st === 'chat' && p.pair != null) { const o = m.npcs[p.pair]; p.pair = null; o.pair = null; o.t = 0; }
      this.pickNext(m, p, i);
    });
  }
  // balões: pares de fala (quem admira + o dono responde) perto do jogador
  talk(m, dt, camera) {
    const G = this.G, pl = G.player; this._tt = (this._tt || 0) - dt;
    if (this._tt <= 0 && !G.paused) {
      this._tt = 3.6 + Math.random() * 2;
      const near = m.npcs.map((p, i) => [p, i, Math.hypot(p.x - pl.x, p.z - pl.z)]).filter(q => q[2] < 26 && q[0].st !== 'walk').sort((a, b) => a[2] - b[2]);
      if (near.length) {
        const [p, i, d] = near[Math.floor(Math.random() * Math.min(4, near.length))]; const pool = LINES[m.kind];
        if (d < 4.5 && Math.random() < 0.6) { const v = pl.vehicle; this.say(0, p, (v ? LINES.player : LINES.playerFoot)[Math.floor(Math.random() * 5) % (v ? LINES.player : LINES.playerFoot).length], 3.4); }
        else { const pair = pool[Math.floor(Math.random() * pool.length)]; const o = p.pair != null ? m.npcs[p.pair] : this.ownerNear(m, p); this.say(0, p, pair[0], 3.2); if (o) { this._reply = { o, txt: pair[1], at: 1.6 }; } }
      }
    }
    if (this._reply) { this._reply.at -= dt; if (this._reply.at <= 0) { this.say(1, this._reply.o, this._reply.txt, 3.4); this._reply = null; } }
    // posiciona os balões na tela
    const V = this._pv || (this._pv = new THREE.Vector3());
    for (const b of this.bub) { if (b.hidden) continue; b._t -= dt; const p = b._p; if (b._t <= 0 || !p) { b.hidden = true; continue; } V.set(p.x, surfaceY(p.x, p.z) + 2.25 * (p.scale || 1), p.z).project(camera); if (V.z > 1 || Math.abs(V.x) > 1.1 || Math.abs(V.y) > 1.1) { b.style.opacity = 0; continue; } b.style.opacity = 1; b.style.transform = `translate(${((V.x + 1) / 2 * innerWidth).toFixed(0)}px, ${((1 - V.y) / 2 * innerHeight).toFixed(0)}px) translate(-50%, -100%)`; }
  }
  ownerNear(m, p) { let best = null, bd = 9; m.npcs.forEach(o => { if (o === p) return; const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < bd && o.st !== 'walk') { bd = d; best = o; } }); return best; }
  say(k, p, txt, s) { const b = this.bub[k]; if (!b) return; b.textContent = txt; b._p = p; b._t = s; b.hidden = false; b.style.opacity = 0; this.lines++; if (k === 0) { const o = this.bub[2]; if (o && !o.hidden && o._p === p) o.hidden = true; } }
  // ---------------------------------------------------------------- descoberta + câmera de cinema
  discover(m) {
    if (this.seen[m.id]) return; this.seen[m.id] = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.seen)); } catch (e) { }
    const n = Object.keys(this.seen).filter(k => MEETS.some(q => q.id === k)).length; this._banM = m;
    const b = this.banner; b.innerHTML = `<small>📍 NOVO LOCAL DESCOBERTO · ${n}/${MEETS.length}</small><b>${m.icon} ${m.name}</b><span>${m.sub} · 20 carros</span><div><button data-a="cine">🎬 Ver o encontro</button><button data-a="ok">OK</button></div>`;
    b.style.setProperty('--mc', m.col); clearTimeout(this._ht); b.hidden = false; b.classList.remove('out'); clearTimeout(this._bt); this.bannerAt = performance.now(); this._bt = setTimeout(() => this.hideBanner(), 7000);
    if (this.G.audio && this.G.audio.chime) this.G.audio.chime('coin');
  }
  hideBanner() { const b = this.banner; b.classList.add('out'); clearTimeout(this._bt); clearTimeout(this._ht); this._ht = setTimeout(() => { b.hidden = true; }, 380); }
  startCine(m) { if (!m) return; this.build(m); this.cine = { m, t: 0, T: 7 }; this.letter.hidden = false; this.letter.querySelector('b').textContent = m.icon + ' ' + m.name; }
  cam(camera, dt) {
    const c = this.cine; if (!c) return false; c.t += dt; if (c.t > c.T) { this.cine = null; this.letter.hidden = true; this.G.snapCam && this.G.snapCam(); return false; }
    const m = c.m, k = c.t / c.T, a = -0.9 + k * 2.2, r = 34 - k * 10, gy = surfaceY(m.cx, m.cz); camera.position.set(m.cx + Math.sin(a) * r, gy + 13 - k * 7, m.cz + Math.cos(a) * r); camera.lookAt(m.cx, gy + 1.2, m.cz); return true;
  }
  // ---------------------------------------------------------------- quadro a quadro
  update(dt, t, camera) {
    const G = this.G, pl = G.player; if (!pl || !G.started) return; const cx = camera.position.x, cz = camera.position.z;
    let any = null, b1 = false;
    for (const m of this.meets) {
      const d = Math.hypot(cx - m.cx, cz - m.cz), dp = Math.hypot(pl.x - m.cx, pl.z - m.cz);
      if (!m.built) { if (d < 360 && !b1) { this.build(m); b1 = true; } else continue; } else if (d > 520 && !(this.cine && this.cine.m === m)) { this.drop(m); continue; }
      m.g.visible = d < 480; if (m.baked) { const on = d < 300; if (m._bon !== on) { m._bon = on; for (const b of m.baked) b.visible = on; } }
      if (dp < 70) this.discover(m);
      if (d < 130) { this.step(m, dt, t); this.pose(m, t); }
      if (dp < 40) any = m;
    }
    if (any) this.talk(any, dt, camera); else if (this.bub.some(b => !b.hidden)) for (const b of this.bub) b.hidden = true;
    // t510: carros de evento dirigíveis — detecta carro do encontro próximo a pé
    this.nearCar = null;
    if (!pl.vehicle && !G.onBus && !G.onMetro) {
      let best = null, bd2 = 5.5 * 5.5;
      for (const m of this.meets) {
        if (!m.built || !m.cars) continue;
        if (Math.hypot(pl.x - m.cx, pl.z - m.cz) > 55) continue;
        for (let k = 0; k < m.cars.length; k++) {
          if (m.taken && m.taken.has(k)) continue;
          const v = m.cars[k];
          const dx = pl.x - v.x, dz = pl.z - v.z, d2 = dx * dx + dz * dz;
          if (d2 < bd2) { bd2 = d2; best = { m, k, v }; }
        }
      }
      this.nearCar = best;
    }
    if (!this.bDrive) {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.id = 'encDriveBtn'; btn.hidden = true;
      Object.assign(btn.style, {
        position: 'absolute', zIndex: 41, left: '50%', transform: 'translateX(-50%)',
        bottom: 'calc(env(safe-area-inset-bottom,0px) + 124px)',
        border: '2px solid #ffd166', borderRadius: '999px', padding: '9px 18px',
        font: '800 14px system-ui,sans-serif', color: '#fff',
        background: 'rgba(12,24,42,.92)', boxShadow: '0 4px 16px rgba(0,0,0,.45)',
        cursor: 'pointer', pointerEvents: 'auto', whiteSpace: 'nowrap',
      });
      btn.addEventListener('pointerdown', e => e.stopPropagation());
      btn.addEventListener('click', () => this.act());
      (document.getElementById('hud') || document.body).appendChild(btn);
      this.bDrive = btn;
    }
    if (this.nearCar) {
      const lbl = '🚗 Entrar no carro de evento · ' + this.nearCar.v.spec.name + ' [E]';
      if (this.bDrive.textContent !== lbl) this.bDrive.textContent = lbl;
      this.bDrive.hidden = false;
    } else {
      this.bDrive.hidden = true;
    }
  }
  enterEventCar(m, k) {
    if (!m || !m.cars || !m.cars[k] || (m.taken && m.taken.has(k))) return false;
    const G = this.G, v = m.cars[k];
    m.taken.add(k);
    if (m.boxes && m.boxes[k]) { removeBox(m.boxes[k]); m.boxes[k] = null; }
    this.bake(m, (G.Q || {}).level === 'low');
    G.scene.add(v.root);
    v.eventCar = true; v.parked = true; v.sync(0);
    if (G.vehicles && G.vehicles.indexOf(v) < 0) G.vehicles.push(v);
    this.nearCar = null;
    if (this.bDrive) this.bDrive.hidden = true;
    if (G.enterVehicle) G.enterVehicle(v); else if (G.enterCar) G.enterCar(v);
    return true;
  }
  act() {
    if (this.nearCar) return this.enterEventCar(this.nearCar.m, this.nearCar.k);
    return false;
  }
  info() { return this.meets.map(m => ({ id: m.id, built: m.built, cars: m.cars ? m.cars.length : 0, npcs: m.npcs ? m.npcs.length : 0, draws: m.baked ? m.baked.length : 0, drawsBefore: m.drawBefore || 0 })); }
}
