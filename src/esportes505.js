// t505: Ilha dos Esportes — ponte alta de madeira saindo da praia mais movimentada (com jet skis e um barco passando
// por baixo), ilha com quadras (vôlei de praia, basquete, beach tennis) e moradores jogando, e um campo de futebol JOGÁVEL:
// "⚽ Jogar futebol", chute/passe (botão no celular, tecla K no computador), bola com física, gols, IA simples (goleiros,
// companheiro e 2 adversários), placar, tempo e botão Sair a qualquer momento. Nomes fictícios. Carregado depois do Play.
import * as THREE from 'three';
import { PIERS, BEACH, HOOKS, WATER_Y } from './world.js';
import { canvasTex } from './util.js';
import { partGeos, poseFor, bodyMat } from './people.js';

// ---- tema (o Neon Distrito troca só este bloco)
export const ESPORTES = { name: 'Ilha dos Esportes', sign: 'ILHA DOS ESPORTES', home: 'Solara Ondas', away: 'Brisa FC', mate: 'Teco', wood: 0x8a5a33, wood2: 0x6b4426, sand: 0xe9d6a0, grass: 0x3f9b4a, neon: 0xffc23d, kitA: 0xff5fa2, kitB: 0x2bb3ff, jets: [0xff3fa8, 0x29f0ff], boat: 0xffffff, signBg: '#123a5a', signFg: '#ffd23f' };
const E = ESPORTES;
export const ILHA = { x0: 486, x1: 552, z0: -408, z1: -316, y: 0.7, bz: -364, bw: 4.4, bx0: 372, bx1: 394, bx2: 472, top: 8, sx0: 361, P0: 3.3 };
export const CAMPO = { cx: 522, cz: -386, hw: 10, hl: 16, gw: 3, gh: 2.2 };
const I = ILHA, F = CAMPO, hb = I.bw / 2;
// trechos andáveis: rampa da areia, vão alto (barcos e jet skis passam por baixo), rampa até a ilha, chão da ilha
// t531: a rampa da areia começa alta (P0, sobre pilares) com escada de acesso a oeste (sx0..bx0); carros/SUVs/motos passam por baixo dela na areia (carUnder)
PIERS.push({ x0: I.sx0, x1: I.bx0 + 0.01, z0: I.bz - hb, z1: I.bz + hb, ramp: [I.sx0, -0.36, I.bx0, I.P0], stair: true },
  { x0: I.bx0, x1: I.bx1, z0: I.bz - hb, z1: I.bz + hb, ramp: [I.bx0, I.P0, I.bx1, I.top], overY: 3.0, carUnder: true }, { x0: I.bx1, x1: I.bx2, z0: I.bz - hb, z1: I.bz + hb, y: I.top, over: true },
  { x0: I.bx2, x1: I.x0, z0: I.bz - hb, z1: I.bz + hb, ramp: [I.bx2, I.top, I.x0, I.y], overY: 3.0 }, { x0: I.x0, x1: I.x1, z0: I.z0, z1: I.z1, y: I.y });
if (BEACH && BEACH.keep) BEACH.keep.push({ x: 381, z: I.bz, hw: 11, hl: 4.5 }); // sem palmeiras/guarda-sóis na rampa
const COURTS = [{ k: 'volei', x: 503, z: -345, hw: 4.5, hl: 8, col: 0xf0dca8 }, { k: 'basquete', x: 530, z: -342, hw: 7, hl: 10, col: 0x2f6fb0 }, { k: 'tenis', x: 498, z: -386, hw: 5, hl: 8, col: 0xd9774a }];
const SK = [0xf1c27d, 0x8d5524, 0xc68642, 0xe0ac69, 0x5c3a1e];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const el = (tag, txt) => { const e = document.createElement(tag); if (txt != null) e.textContent = txt; return e; };

function mergeBoxes(list) { // [x,y,z,sx,sy,sz,cor,rz?,ry?] -> 1 geometria com cor por vértice
  const pos = [], nor = [], colA = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), nm = new THREE.Matrix3();
  const base = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(); const P = base.attributes.position, N = base.attributes.normal, v = new THREE.Vector3();
  for (const [x, y, z, sx, sy, sz, col, rz = 0, ry = 0] of list) { m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(0, ry, rz)), new THREE.Vector3(sx, sy, sz)); nm.getNormalMatrix(m); c.set(col);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); colA.push(c.r, c.g, c.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colA, 3)); g.computeBoundingSphere(); return g;
}

export class Esportes505 {
  constructor(G) { this.G = G; this.built = false; this.match = null; this.t = 0; this.meshes = 0; this.kickQ = false; this.goals = 0; }
  build() {
    this.built = true; const G = this.G, g = this.g = new THREE.Group(); g.name = 'esportes505'; G.scene.add(g); const B = [];
    // ilha
    B.push([(I.x0 + I.x1) / 2, (I.y - 6) / 2, (I.z0 + I.z1) / 2, I.x1 - I.x0, I.y + 6, I.z1 - I.z0, E.sand]);
    B.push([(I.x0 + I.x1) / 2, I.y - 0.6, (I.z0 + I.z1) / 2, I.x1 - I.x0 + 3, 0.5, I.z1 - I.z0 + 3, 0xcdb98a]); // borda molhada
    // ponte de madeira: rampas, vão, guarda-corpo, pilares
    const deck = (xa, ya, xb, yb) => { const dx = xb - xa, dy = yb - ya, L = Math.hypot(dx, dy), a = Math.atan2(dy, dx); B.push([(xa + xb) / 2 + Math.sin(a) * 0.2, (ya + yb) / 2 - Math.cos(a) * 0.2, I.bz, L, 0.4, I.bw, E.wood, a]);
      for (const s of [-1, 1]) { B.push([(xa + xb) / 2, (ya + yb) / 2 + 1.0, I.bz + s * (hb - 0.08), L, 0.12, 0.12, E.wood2, a]); for (let u = 0; u <= L; u += 3) { const x = xa + dx * u / L, y = ya + dy * u / L; B.push([x, y + 0.5, I.bz + s * (hb - 0.08), 0.14, 1.0, 0.14, E.wood2]); } } };
    deck(I.sx0, -0.36, I.bx0, I.P0); deck(I.bx0, I.P0, I.bx1, I.top); // t531: escada de acesso + rampa alta sobre a areia
    for (const s of [-1, 1]) { B.push([I.bx0 + 0.3, (I.P0 - 0.4 - 4) / 2, I.bz + s * (hb - 0.3), 0.5, I.P0 - 0.4 + 4, 0.5, E.wood2]); B.push([I.sx0 + 4, (1.0 - 4) / 2, I.bz + s * (hb - 0.3), 0.36, 5.0, 0.36, E.wood2]); } // pilares da entrada alta e da escada
    deck(I.bx1, I.top, I.bx2, I.top); deck(I.bx2, I.top, I.x0, I.y); // t538: vão alto + rampa até a ilha voltavam a ser desenhados (estavam presos no comentário)
    for (const x of [I.bx1, I.bx1 + 20, I.bx1 + 40, I.bx2]) { for (const s of [-1, 1]) B.push([x, (I.top - 0.4 - 5) / 2, I.bz + s * (hb - 0.3), 0.55, I.top - 0.4 + 5, 0.55, E.wood2]); B.push([x, I.top - 0.7, I.bz, 0.4, 0.4, I.bw, E.wood2]); } // t506: vão livre amplo (x 434..472) sem pilares no canal navegável
    for (let x = I.bx1; x <= I.bx2; x += 6) for (const s of [-1, 1]) B.push([x, I.top + 1.35, I.bz + s * (hb - 0.08), 0.1, 0.1, 0.1, E.neon]);
    // campo de futebol
    const Y = I.y + 0.02; B.push([F.cx, Y, F.cz, F.hw * 2 + 2, 0.04, F.hl * 2 + 2, E.grass]);
    const line = (x, z, sx, sz) => B.push([x, Y + 0.025, z, sx, 0.02, sz, 0xffffff]);
    line(F.cx - F.hw, F.cz, 0.12, F.hl * 2); line(F.cx + F.hw, F.cz, 0.12, F.hl * 2); line(F.cx, F.cz - F.hl, F.hw * 2, 0.12); line(F.cx, F.cz + F.hl, F.hw * 2, 0.12); line(F.cx, F.cz, F.hw * 2, 0.12);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; line(F.cx + Math.cos(a) * 3, F.cz + Math.sin(a) * 3, 0.5, 0.5); }
    for (const s of [-1, 1]) { const z = F.cz + s * F.hl; line(F.cx - 5, z - s * 2.5, 0.12, 5); line(F.cx + 5, z - s * 2.5, 0.12, 5); line(F.cx, z - s * 5, 10, 0.12);
      for (const px of [-F.gw, F.gw]) B.push([F.cx + px, I.y + F.gh / 2, z, 0.14, F.gh, 0.14, 0xffffff]); B.push([F.cx, I.y + F.gh, z, F.gw * 2 + 0.14, 0.14, 0.14, 0xffffff]);
      B.push([F.cx, I.y + F.gh / 2, z + s * 1.2, F.gw * 2, F.gh, 0.04, 0xdfe6ea]); for (const px of [-F.gw, F.gw]) B.push([F.cx + px, I.y + F.gh / 2, z + s * 0.6, 0.04, F.gh, 1.2, 0xdfe6ea]); }
    for (const s of [-1, 1]) B.push([F.cx + s * (F.hw + 1.2), I.y + 0.45, F.cz, 0.1, 0.9, F.hl * 2 + 2, 0xffffff]); // mureta baixa
    // quadras
    for (const c of COURTS) { B.push([c.x, Y, c.z, c.hw * 2, 0.04, c.hl * 2, c.col]); line(c.x, c.z, c.hw * 2, 0.1);
      if (c.k === 'basquete') for (const s of [-1, 1]) { B.push([c.x, I.y + 1.6, c.z + s * c.hl, 0.15, 3.2, 0.15, 0x333a44]); B.push([c.x, I.y + 3.2, c.z + s * (c.hl - 0.3), 1.6, 1.0, 0.06, 0xffffff]); B.push([c.x, I.y + 2.95, c.z + s * (c.hl - 0.75), 0.5, 0.05, 0.5, 0xff6a2a]); }
      else { for (const s of [-1, 1]) B.push([c.x + s * (c.hw + 0.3), I.y + 1.2, c.z, 0.1, 2.4, 0.1, 0x333a44]); B.push([c.x, I.y + (c.k === 'volei' ? 2.15 : 0.75), c.z, c.hw * 2 + 0.6, c.k === 'volei' ? 0.7 : 0.6, 0.04, 0xf4f4f4]); } }
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true }); const st = new THREE.Mesh(mergeBoxes(B), mat); st.name = 'ilha505'; st.receiveShadow = true; g.add(st);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.8), new THREE.MeshBasicMaterial({ map: canvasTex(512, 102, (c, w, h) => { c.fillStyle = E.signBg; c.fillRect(0, 0, w, h); c.fillStyle = E.signFg; c.font = 'bold 54px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(E.sign, w / 2, h / 2 + 2); }), toneMapped: false, side: THREE.DoubleSide }));
    sign.position.set(I.bx0 + 1, 4.2, I.bz); sign.rotation.y = -Math.PI / 2; g.add(sign); B.push([I.bx0 + 1, 1.6, I.bz - 4.4, 0.2, 3.4, 0.2, E.wood2]);
    const signP = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4, 0.25), mat); signP.position.set(I.bx0 + 1.1, 1.8, I.bz - 4.6); g.add(signP); const signP2 = signP.clone(); signP2.position.z = I.bz + 4.6; g.add(signP2);
    // pessoas (quadras + futebol): 1 malha instanciada por parte do corpo
    const P = this.ppl = []; const add = (o) => { o.ph = Math.random() * 6; o.sty = Math.random(); o.amt = 0; o.mode = 'walk'; o.y = I.y; P.push(o); return o; };
    const v = COURTS[0]; for (const [dx, dz] of [[-2, -4], [2, -4.5], [-2, 4.5], [2, 4]]) add({ x: v.x + dx, z: v.z + dz, h: dz < 0 ? 0 : Math.PI, home: [v.x + dx, v.z + dz], c: 'v', shirt: dz < 0 ? 0xffd23f : 0x2fd18a });
    const b = COURTS[1]; for (let i = 0; i < 3; i++) add({ x: b.x, z: b.z, h: 0, c: 'b', i, shirt: [0xff7a59, 0x7d4dff, 0xffffff][i] });
    const t = COURTS[2]; for (const s of [-1, 1]) add({ x: t.x, z: t.z + s * 6, h: s < 0 ? 0 : Math.PI, home: [t.x, t.z + s * 6], c: 't', shirt: s < 0 ? 0xff8fc0 : 0x29f0ff });
    this.sq = { mate: add({ x: F.cx - 4, z: F.cz + 4, h: Math.PI, c: 's', team: 0, shirt: E.kitA, cool: 0 }), o1: add({ x: F.cx - 3, z: F.cz - 5, h: 0, c: 's', team: 1, shirt: E.kitB, cool: 0 }), o2: add({ x: F.cx + 4, z: F.cz - 7, h: 0, c: 's', team: 1, shirt: E.kitB, cool: 0 }),
      g0: add({ x: F.cx, z: F.cz + F.hl - 1, h: Math.PI, c: 's', team: 0, gk: true, shirt: 0x7cff6b, cool: 0 }), g1: add({ x: F.cx, z: F.cz - F.hl + 1, h: 0, c: 's', team: 1, gk: true, shirt: 0xffc23d, cool: 0 }) };
    const GG = partGeos(), bm = bodyMat(0.78), n = P.length, mk = (geo, cnt) => { const im = new THREE.InstancedMesh(geo, bm, cnt); im.frustumCulled = false; g.add(im); return im; };
    const PP = this.parts = { torso: mk(GG.torso, n), head: mk(GG.head, n), hair: mk(GG.hair, n), legs: mk(GG.leg, n * 2), arms: mk(GG.arm, n * 2) }; const col = new THREE.Color();
    P.forEach((p, j) => { PP.torso.setColorAt(j, col.set(p.shirt)); PP.head.setColorAt(j, col.set(SK[j % 5])); PP.hair.setColorAt(j, col.set(j % 3 ? 0x2a1a10 : 0x6a4e2a)); for (const q of [0, 1]) { PP.legs.setColorAt(j * 2 + q, col.set(j % 2 ? 0x1d3557 : 0x3a3f46)); PP.arms.setColorAt(j * 2 + q, col.set(SK[j % 5])); } });
    // bolas das quadras (3) + bola do futebol
    this.balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshLambertMaterial({ color: 0xffffff }), 3); g.add(this.balls); this.balls.frustumCulled = false;
    [0xfff3c4, 0xff7a2a, 0xd8ff3a].forEach((c, i) => this.balls.setColorAt(i, col.set(c)));
    const bt = canvasTex(128, 64, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#222'; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc((i % 4) * 32 + 16 + (i > 3 ? 16 : 0), i > 3 ? 46 : 18, 8, 0, 7); c.fill(); } });
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), new THREE.MeshLambertMaterial({ map: bt })); this.ball.castShadow = true; g.add(this.ball);
    this.bs = { x: F.cx, z: F.cz, y: I.y + 0.22, vx: 0, vz: 0, vy: 0, spin: 0 };
    this.cb = { v: { a: 0, b: 1, t: 0, d: 1.4 }, b: { t: 0, who: 0, shoot: 0 }, t: { a: 0, t: 0, d: 1.1 } };
    // jet skis e barco em circuito passando debaixo da ponte
    this.jets = []; const hullM = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
    const mkJet = (c, boat) => { const L = []; if (boat) { L.push([0, 0.35, 0, 1.9, 0.7, 5, E.boat], [0, 0.85, -0.4, 1.4, 0.5, 1.6, 0x9bd7ff], [0, 0.95, 1.1, 1.7, 0.12, 1.5, c]); } else { L.push([0, 0.25, 0, 0.8, 0.45, 2.3, c], [0, 0.55, -0.2, 0.45, 0.25, 1.0, 0x222831], [0, 0.95, -0.1, 0.4, 0.6, 0.3, 0xffd23f], [0, 1.35, -0.1, 0.26, 0.26, 0.26, 0xc68642]); }
      const m = new THREE.Mesh(mergeBoxes(L), hullM); g.add(m); return m; };
    E.jets.forEach((c, i) => this.jets.push({ m: mkJet(c), s: i * 90, sp: 9 + i * 1.5 })); this.jets.push({ m: mkJet(0x2b6cb0, true), s: 200, sp: 6.5 });
    HOOKS.map.push((gg, X, Z) => { gg.save(); gg.fillStyle = '#e9d6a0'; gg.fillRect(X(I.x0), Z(I.z0), X(I.x1) - X(I.x0), Z(I.z1) - Z(I.z0)); gg.fillStyle = '#8a5a33'; gg.fillRect(X(I.bx0), Z(I.bz - 2), X(I.x0) - X(I.bx0), Math.max(2, Z(I.bz + 2) - Z(I.bz - 2))); gg.font = '14px sans-serif'; gg.textAlign = 'center'; gg.fillStyle = '#000'; gg.fillText('⚽', X(F.cx), Z(F.cz) + 5); gg.restore(); });
    try { G.ui && G.ui.refreshMap && G.ui.refreshMap(); } catch (e) { }
    this.meshes = g.children.length; this.ui();
  }
  ui() {
    const hud = document.getElementById('hud') || document.body, btn = (txt, st) => { const b = el('button', txt); Object.assign(b.style, { position: 'absolute', zIndex: 40, border: '0', borderRadius: '999px', font: 'bold 15px system-ui,sans-serif', color: '#fff', background: 'rgba(20,30,45,.88)', padding: '10px 16px', boxShadow: '0 2px 10px rgba(0,0,0,.35)', pointerEvents: 'auto' }, st); b.hidden = true; b.addEventListener('pointerdown', e => e.stopPropagation()); hud.appendChild(b); return b; };
    this.bPlay = btn('⚽ Jogar futebol', { left: '50%', transform: 'translateX(-50%)', bottom: 'calc(env(safe-area-inset-bottom,0px) + 118px)', background: 'rgba(40,140,70,.92)' }); this.bPlay.id = 'fut505Play';
    this.bKick = btn('🦶 Chutar', { right: '14px', bottom: 'calc(env(safe-area-inset-bottom,0px) + 208px)', width: '78px', height: '78px', padding: '0', background: 'rgba(255,95,162,.9)' }); this.bKick.id = 'fut505Kick';
    this.bExit = btn('⚽ Sair', { right: 'calc(env(safe-area-inset-right,0px) + 8px)', top: 'calc(env(safe-area-inset-top,0px) + 6px)', font: 'bold 12px system-ui,sans-serif', padding: '5px 10px', background: 'rgba(20,30,45,.78)' }); this.bExit.title = 'Sair do futebol'; this.bExit.setAttribute('aria-label', 'Sair do futebol'); /* t522: compacto no canto superior direito, campo livre */ this.bExit.id = 'fut505Sair';
    const sb = this.sb = el('div'); sb.id = 'fut505Placar'; sb.hidden = true; Object.assign(sb.style, { position: 'absolute', zIndex: 40, left: '50%', transform: 'translateX(-50%)', top: 'calc(env(safe-area-inset-top,0px) + 178px)', background: 'rgba(10,18,30,.85)', color: '#fff', font: 'bold 15px system-ui,sans-serif', padding: '6px 14px', borderRadius: '12px', whiteSpace: 'nowrap', pointerEvents: 'none' }); hud.appendChild(sb);
    this.placeExit = () => { /* t522: canto superior direito, encostado à direita, logo abaixo do relógio/dinheiro/seguidores, sem cobrir a HUD */
      const b = this.bExit; if (b.hidden) return; const tr = document.getElementById('topR'); const host = b.offsetParent || document.body; const hr = host.getBoundingClientRect();
      let top = 6; if (tr) { const r = tr.getBoundingClientRect(); if (r.height > 0) top = Math.max(6, r.bottom - hr.top + 6); }
      b.style.top = top + 'px'; let right = 8; const pb = document.getElementById('bPause'); // t522: fica à esquerda do ⏸ quando ele está na mesma faixa
      if (pb && !pb.hidden) { const q = pb.getBoundingClientRect(); if (q.width > 0 && q.height > 0 && q.right > hr.right - 80 && q.bottom > hr.top + top && q.top < hr.top + top + (b.offsetHeight || 28)) right = Math.max(8, hr.right - q.left + 6); }
      b.style.right = 'calc(env(safe-area-inset-right,0px) + ' + Math.round(right) + 'px)';
      const kc = document.getElementById('fut505Kick'); // t522: e à esquerda do botão Chutar se ele subir até esta faixa (celular deitado)
      if (kc && !kc.hidden) { const k = kc.getBoundingClientRect(), q = b.getBoundingClientRect(); if (k.width > 0 && k.top < q.bottom + 4 && k.bottom > q.top - 4 && k.left < q.right + 4) { right = Math.max(right, hr.right - k.left + 6); b.style.right = 'calc(env(safe-area-inset-right,0px) + ' + Math.round(right) + 'px)'; } } 
      const sb = this.sb; if (sb && !sb.hidden) { /* t522: no celular em pé o Sair desce até a faixa do placar; o placar desce para ficar abaixo dele, sem encostar */
        sb.style.top = 'calc(env(safe-area-inset-top,0px) + 178px)'; const q = b.getBoundingClientRect(), s0 = sb.getBoundingClientRect();
        const t0 = getComputedStyle(sb).translate; const dy = t0 && t0 !== 'none' ? (parseFloat(t0.split(' ')[1] || 0) || 0) : 0;
        if (s0.width > 0 && s0.left < q.right + 6 && s0.right > q.left - 6 && s0.top < q.bottom + 8 && s0.bottom > q.top - 4) sb.style.top = Math.ceil(q.bottom + 8 - hr.top - dy) + 'px'; } };
    this._rz = () => this.placeExit(); addEventListener('resize', this._rz);
    this.bPlay.addEventListener('click', () => this.start()); this.bKick.addEventListener('click', () => { this.kickQ = true; }); this.bExit.addEventListener('click', () => this.stop('saiu'));
    this._kd = (e) => { if (!this.match) return; const k = (e.key || '').toLowerCase(); if (k === 'k') { this.kickQ = true; e.preventDefault(); e.stopImmediatePropagation(); /* K fora da partida segue sendo o atalho do circuito */ } else if (k === 'escape') this.stop('saiu'); }; addEventListener('keydown', this._kd, true);
    if (!matchMedia('(pointer: coarse)').matches) this.bKick.textContent = '🦶 Chutar (K)';
  }
  start() { if (this.match) return; const G = this.G, p = G.player; if (p.vehicle) return; this.match = { t: 90, a: 0, b: 0, pause: 0, msg: '', end: 0 }; this.reset(0); this.bPlay.hidden = true; this.bKick.hidden = false; this.bExit.hidden = false; this.sb.hidden = false; this.placeExit(); setTimeout(this.placeExit, 400); setTimeout(this.placeExit, 1200); clearInterval(this._peI); this._peI = setInterval(() => { if (!this.match) { clearInterval(this._peI); this._peI = null; return; } this.placeExit(); }, 300); /* t522: acompanha avisos do topo que sobem/descem */
    if (Math.abs(p.x - F.cx) > F.hw || Math.abs(p.z - F.cz) > F.hl) { p.x = F.cx; p.z = F.cz + 6; p.y = I.y; p.h = Math.PI; G.camYaw = Math.PI; } try { G.ui.toast('⚽ ' + E.home + ' × ' + E.away + ' — chute para o gol de cima!'); } catch (e) { } }
  stop(why) { const m = this.match; if (!m) return; this.match = null; this.bKick.hidden = true; this.bExit.hidden = true; this.sb.hidden = true; this.reset(1);
    try { this.G.ui.toast(why === 'fim' ? '🏁 Fim de jogo: ' + E.home + ' ' + m.a + ' × ' + m.b + ' ' + E.away + (m.a > m.b ? ' — vitória! 🎉' : m.a === m.b ? ' — empate!' : ' — fica para a próxima!') : '⚽ Você saiu da partida'); } catch (e) { } this.last = { a: m.a, b: m.b, why }; }
  reset(idle) { const s = this.sq, b = this.bs; b.x = F.cx; b.z = F.cz; b.y = I.y + 0.22; b.vx = b.vz = b.vy = 0;
    const pos = { mate: [-4, 4], o1: [-3, -5], o2: [4, -7], g0: [0, F.hl - 1], g1: [0, -F.hl + 1] }; for (const k in pos) { s[k].x = F.cx + pos[k][0]; s[k].z = F.cz + pos[k][1]; } }
  kickBall(fx, fz, sp, lift) { const b = this.bs, l = Math.hypot(fx, fz) || 1; b.vx = fx / l * sp; b.vz = fz / l * sp; b.vy = lift; this.kicks = (this.kicks || 0) + 1; }
  ballPhys(dt) { const b = this.bs, m = this.match, R = 0.22, gy = I.y + R; b.vy -= 18 * dt; b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt;
    if (b.y <= gy) { b.y = gy; b.vy = Math.abs(b.vy) > 1.5 ? -b.vy * 0.45 : 0; const k = Math.exp(-1.3 * dt); b.vx *= k; b.vz *= k; }
    if (b.x < F.cx - F.hw) { b.x = F.cx - F.hw; b.vx = Math.abs(b.vx) * 0.7; } if (b.x > F.cx + F.hw) { b.x = F.cx + F.hw; b.vx = -Math.abs(b.vx) * 0.7; }
    for (const s of [-1, 1]) { const zl = F.cz + s * F.hl; if ((b.z - zl) * s > 0) { if (Math.abs(b.x - F.cx) < F.gw - R && b.y < I.y + F.gh) { if (m && !m.pause) this.goal(s < 0 ? 0 : 1); if ((b.z - zl) * s > 1) { b.z = zl + s; b.vx *= 0.2; b.vz = 0; } } else { b.z = zl; b.vz = -b.vz * 0.7; } } }
    b.spin += Math.hypot(b.vx, b.vz) * dt / R; }
  goal(team) { const m = this.match; if (team === 0) m.a++; else m.b++; this.goals++; m.pause = 2; m.msg = team === 0 ? 'GOL! ⚽ ' + E.home : 'Gol do ' + E.away; try { this.G.ui.toast(m.msg); } catch (e) { } }
  ai(dt) { const s = this.sq, b = this.bs, P = this.G.player; const run = (o, tx, tz, sp) => { const dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz); if (d > 0.15) { const st = Math.min(d, sp * dt); o.x += dx / d * st; o.z += dz / d * st; o.h = Math.atan2(dx, dz); o.amt = 1; o.ph += dt * 9; } else o.amt = 0; o.x = clamp(o.x, F.cx - F.hw, F.cx + F.hw); o.z = clamp(o.z, F.cz - F.hl, F.cz + F.hl); };
    const tryKick = (o, gz) => { o.cool -= dt; const d = Math.hypot(b.x - o.x, b.z - o.z); if (d < 1.0 && o.cool <= 0 && b.y < I.y + 1) { o.cool = 0.7; this.kickBall(F.cx + (Math.random() - 0.5) * 4 - b.x, gz - b.z, 10 + Math.random() * 4, 1.5 + Math.random() * 2); } };
    // goleiros
    for (const [o, gz, aim] of [[s.g0, F.cz + F.hl - 1, -1], [s.g1, F.cz - F.hl + 1, 1]]) { const near = Math.abs(b.z - gz) < 7; run(o, F.cx + clamp(b.x - F.cx, -F.gw + 0.4, F.gw - 0.4), gz + (near ? -aim * 0 : 0), 4.2); o.cool -= dt;
      if (Math.hypot(b.x - o.x, b.z - o.z) < 1.3 && o.cool <= 0 && b.y < I.y + 2.4) { o.cool = 0.8; this.kickBall((Math.random() - 0.5) * 6, aim * 10, 12, 4); } }
    // adversários: o mais perto vai na bola, o outro cobre
    const d1 = Math.hypot(b.x - s.o1.x, b.z - s.o1.z), d2 = Math.hypot(b.x - s.o2.x, b.z - s.o2.z), [ch, cv] = d1 < d2 ? [s.o1, s.o2] : [s.o2, s.o1];
    run(ch, b.x - b.vx * 0.05, b.z - 0.5, 4.6); tryKick(ch, F.cz + F.hl + 1); run(cv, F.cx + (b.x - F.cx) * 0.5, Math.min(b.z - 5, F.cz + 2), 3.6);
    // companheiro: vai na bola se estiver mais perto que o jogador, senão abre espaço à frente
    const dm = Math.hypot(b.x - s.mate.x, b.z - s.mate.z), dp = Math.hypot(b.x - P.x, b.z - P.z);
    if (dm < dp) { run(s.mate, b.x, b.z + 0.5, 4.6); tryKick(s.mate, F.cz - F.hl - 1); } else run(s.mate, clamp(b.x + (b.x < F.cx ? 5 : -5), F.cx - F.hw + 1, F.cx + F.hw - 1), b.z - 6, 4.2);
    // ninguém atravessa a bola: empurra para fora
    for (const o of [s.mate, s.o1, s.o2]) for (const q of [s.mate, s.o1, s.o2]) if (o !== q) { const dx = o.x - q.x, dz = o.z - q.z, d = Math.hypot(dx, dz); if (d < 0.8 && d > 0.01) { o.x += dx / d * (0.8 - d) / 2; o.z += dz / d * (0.8 - d) / 2; } } }
  player(dt) { const P = this.G.player, b = this.bs, fx = Math.sin(P.h), fz = Math.cos(P.h), d = Math.hypot(b.x - P.x, b.z - P.z); const lp = this.lp || [P.x, P.z], jump = Math.hypot(P.x - lp[0], P.z - lp[1]), mv = jump > 1.5 ? 0 : jump / Math.max(dt, 1e-3); /* teleporte não conduz a bola */ this.lp = [P.x, P.z];
    if (this.kickQ) { this.kickQ = false; this.kickTry = (this.kickTry || 0) + 1; if (d < 1.9 && b.y < I.y + 1.2) { this.kickBall(fx, fz, 17, 3); this.pkicks = (this.pkicks || 0) + 1; } }
    else if (d < 0.95 && mv > 0.5 && b.y < I.y + 0.6) { const tx = P.x + fx * 0.75, tz = P.z + fz * 0.75; b.vx = (tx - b.x) * 7 + fx * mv * 0.6; b.vz = (tz - b.z) * 7 + fz * mv * 0.6; } }
  update(dt, t, camera) {
    const G = this.G; if (!G.started) return; if (!this.built) { const now = performance.now(); if (!this.t0) this.t0 = now; if (now - this.t0 > 2100 && (!G._tryBuild || G._tryBuild())) this.build(); return; }
    const cp = camera.position, vis = Math.hypot(cp.x - 515, cp.z - I.bz) < 520; this.g.visible = vis; const P = G.player, m = this.match;
    const near = !P.vehicle && Math.abs(P.x - F.cx) < F.hw + 4 && Math.abs(P.z - F.cz) < F.hl + 4 && P.y < I.y + 2; this.bPlay.hidden = !(near && !m && !G.paused);
    if (G.paused) return; dt = Math.min(dt, 0.05); this.t += dt;
    if (m) { if (P.vehicle || Math.hypot(P.x - F.cx, P.z - F.cz) > 60) { this.stop('saiu'); }
      else { if (m.pause > 0) { m.pause -= dt; if (m.pause <= 0) { m.pause = 0; this.reset(0); } } else { m.t -= dt; if (m.t <= 0) { m.t = 0; this.stop('fim'); } }
        if (this.match) { this.player(dt); this.ai(dt); const sec = Math.ceil(m.t); this.sb.textContent = E.home + ' ' + m.a + ' × ' + m.b + ' ' + E.away + ' · ' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); } } }
    else if (vis) this.idleSoccer(dt);
    if (!vis) return; this.ballPhys(dt); this.courts(dt); this.drawPeople(); const b = this.bs; this.ball.position.set(b.x, b.y, b.z); this.ball.rotation.x = b.spin; this.jetsUpdate(dt);
  }
  idleSoccer(dt) { const s = this.sq, b = this.bs; for (const o of [s.mate, s.o1, s.o2]) { o.cool -= dt; const d = Math.hypot(b.x - o.x, b.z - o.z); if (d > 0.8) { const st = Math.min(d, 3.2 * dt); o.x += (b.x - o.x) / d * st; o.z += (b.z - o.z) / d * st; o.h = Math.atan2(b.x - o.x, b.z - o.z); o.amt = 0.8; o.ph += dt * 8; } else { o.amt = 0; if (o.cool <= 0) { o.cool = 1 + Math.random(); this.kickBall((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 6, 1); } } }
    for (const o of [s.g0, s.g1]) { o.x += (F.cx + clamp(b.x - F.cx, -2.6, 2.6) - o.x) * Math.min(1, dt * 2); o.amt = 0; } }
  courts(dt) { const P = this.ppl, cb = this.cb, M = new THREE.Matrix4(), V = new THREE.Vector3();
    const arc = (a, b, u, hgt) => V.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + Math.sin(Math.PI * u) * hgt, a[2] + (b[2] - a[2]) * u);
    // vôlei: bola passa entre os 4
    const vp = P.filter(p => p.c === 'v'), V0 = cb.v; V0.t += dt; if (V0.t > V0.d) { V0.t = 0; V0.a = V0.b; const side = vp[V0.a].z < COURTS[0].z; const opts = vp.map((p, i) => i).filter(i => i !== V0.a && (Math.random() < 0.3 || (vp[i].z < COURTS[0].z) !== side)); V0.b = opts[Math.floor(Math.random() * opts.length)]; }
    vp.forEach((p, i) => { p.mode = (i === V0.b && V0.t > V0.d - 0.3) || (i === V0.a && V0.t < 0.2) ? 'jump' : 'walk'; p.amt = 0; p.h = p.z < COURTS[0].z ? 0 : Math.PI; });
    { const A = vp[V0.a], Bq = vp[V0.b]; arc([A.x, I.y + 2.1, A.z], [Bq.x, I.y + 2.1, Bq.z], V0.t / V0.d, 3.5); M.makeTranslation(V.x, V.y, V.z); this.balls.setMatrixAt(0, M); }
    // basquete: correm em volta da cesta, um quica a bola e arremessa
    const bp = P.filter(p => p.c === 'b'), c = COURTS[1], BB = cb.b; BB.t += dt; const hoop = [c.x, I.y + 2.95, c.z + c.hl - 0.75];
    bp.forEach((p, i) => { const a = this.t * 0.45 + i * 2.1, tx = c.x + Math.sin(a) * 4.2, tz = c.z + 4 + Math.cos(a) * 3.5; p.h = Math.atan2(tx - p.x, tz - p.z); p.x = tx; p.z = tz; p.amt = 1; p.ph += dt * 9; p.mode = 'walk'; });
    { const o = bp[BB.who]; if (BB.shoot > 0) { BB.shoot += dt; const u = Math.min(1, BB.shoot / 1.1); arc(BB.from, hoop, u, 2.5); if (BB.shoot > 1.6) { BB.shoot = 0; BB.who = (BB.who + 1) % 3; BB.t = 0; } else if (u >= 1) V.set(hoop[0], hoop[1] - (BB.shoot - 1.1) * 5, hoop[2]); }
      else { V.set(o.x + Math.sin(o.h) * 0.4, I.y + 0.15 + Math.abs(Math.sin(this.t * 7)) * 0.9, o.z + Math.cos(o.h) * 0.4); if (BB.t > 3.2) { BB.shoot = 0.001; BB.from = [V.x, I.y + 2, V.z]; o.mode = 'jump'; } } M.makeTranslation(V.x, V.y, V.z); this.balls.setMatrixAt(1, M); }
    // beach tennis: vai e volta
    const tp = P.filter(p => p.c === 't'), T = cb.t; T.t += dt; if (T.t > T.d) { T.t = 0; T.a = 1 - T.a; T.x = COURTS[2].x + (Math.random() - 0.5) * 6; }
    { const A = tp[T.a], Bq = tp[1 - T.a]; Bq.x += ((T.x || Bq.x) - Bq.x) * Math.min(1, dt * 3); Bq.amt = 0.6; Bq.ph += dt * 8; A.amt = 0; A.mode = T.t < 0.25 ? 'jump' : 'walk'; Bq.mode = 'walk'; arc([A.x, I.y + 1.2, A.z], [T.x || Bq.x, I.y + 1.2, Bq.z], T.t / T.d, 2.2); M.makeTranslation(V.x, V.y, V.z); this.balls.setMatrixAt(2, M); }
    this.balls.instanceMatrix.needsUpdate = true; }
  drawPeople() { const PP = this.parts, t = this._dp || (this._dp = { B: new THREE.Matrix4(), M: new THREE.Matrix4(), Q: new THREE.Quaternion(), V: new THREE.Vector3(), S: new THREE.Vector3(1, 1, 1), up: new THREE.Vector3(0, 1, 0) }), { B, M, Q, V, S, up } = t;
    this.ppl.forEach((p, i) => { const ps = poseFor(p.mode, p.ph + this.t * (p.amt ? 0 : 1), p.amt, 0, p.sty); Q.setFromAxisAngle(up, p.h); V.set(p.x, I.y + 0.04 + ps.yOff, p.z); B.compose(V, Q, S); PP.torso.setMatrixAt(i, B); PP.head.setMatrixAt(i, B); PP.hair.setMatrixAt(i, B);
      for (const [k, sx, a] of [[0, -0.1, ps.legL], [1, 0.1, ps.legR]]) { M.makeRotationX(a).setPosition(sx, 0.93, 0); PP.legs.setMatrixAt(i * 2 + k, M.premultiply(B)); } for (const [k, sx, a] of [[0, -0.27, ps.armL], [1, 0.27, ps.armR]]) { M.makeRotationX(a).setPosition(sx, 1.49, 0); PP.arms.setMatrixAt(i * 2 + k, M.premultiply(B)); } });
    for (const k in PP) PP[k].instanceMatrix.needsUpdate = true; }
  loopAt(s) { const r = 11, L1 = 130, cx = 454, za = -300, zb = -430, per = 2 * L1 + 2 * Math.PI * r; s = ((s % per) + per) % per;
    if (s < L1) return [cx - r, za - s, Math.PI]; s -= L1; if (s < Math.PI * r) { const a = s / r; return [cx - r * Math.cos(a), zb - r * Math.sin(a), Math.PI + a]; } s -= Math.PI * r;
    if (s < L1) return [cx + r, zb + s, 0]; s -= L1; const a = s / r; return [cx + r * Math.cos(a), za + r * Math.sin(a), a]; }
  jetsUpdate(dt) { for (const j of this.jets) { j.s += j.sp * dt; const [x, z, h] = this.loopAt(j.s); j.m.position.set(x, WATER_Y + 0.15 + Math.sin(this.t * 3 + j.s) * 0.06, z); j.m.rotation.set(Math.sin(this.t * 2.3 + j.s) * 0.04, h, 0); } }
  info() { const m = this.match; return { built: this.built, pessoas: this.ppl ? this.ppl.length : 0, jets: this.jets ? this.jets.length : 0, malhas: this.meshes, partida: !!m, placar: m ? [m.a, m.b] : null, tempo: m ? m.t : null, gols: this.goals, chutes: this.kicks || 0, chutesJogador: this.pkicks || 0, ultimo: this.last || null, bola: this.bs ? [this.bs.x, this.bs.y, this.bs.z] : null }; }
}
