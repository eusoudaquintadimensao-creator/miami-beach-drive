// ACDM-106: interior andável dos iates da Marina (importado só quando o jogador embarca).
// Palco isolado 400 m acima do iate com fundo de céu e mar (nada do mundo aparece pelas janelas), câmera própria
// presa ao cômodo, colisão por retângulos. Deque de popa com hidromassagem e espreguiçadeiras, salão com sofás, TV e
// bar, copa com geladeira que abre (bebidas sem álcool e comida), armários e gavetas que abrem, 2 cabines com cama,
// guarda-roupa e criado-mudo, ponte de comando com leme (pilotar) e interruptores de luz por ambiente.
// Decoração muda por iate (paleta). Materiais criados uma vez (fora do compileAsync do motor92) e nunca liberados.
// Só DOM API; sem innerHTML/eval/rede.
import * as THREE from 'three';
import { canvasTex } from './util.js';
import { respawnFade } from './driveui.js';
import { prep, box, tube, mergeList } from './marina106.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const angD = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const Y0 = 400;
const PAL = {
  branco: { wall: 0xf3efe7, sofa: 0xe9e2d6, cush: 0x1b2c48, wood: 0x7a5234, counter: 0xefeae2, acc: 0x1b2c48, floor: 0xc9a27a, carpet: 0xd9d2c5 },
  ouro: { wall: 0xfbf4e2, sofa: 0xf5ead0, cush: 0xd4a63a, wood: 0x5a3a22, counter: 0xf7f1e6, acc: 0xd4a63a, floor: 0xd8b98c, carpet: 0xefe2c4 },
  mogno: { wall: 0xf2e6cf, sofa: 0x1d3557, cush: 0xc9a063, wood: 0x6e2c14, counter: 0xefe4cc, acc: 0xc9a063, floor: 0x9a5a34, carpet: 0x2b3f63 },
  explorer: { wall: 0xe9ecef, sofa: 0x4a5561, cush: 0xe8602c, wood: 0x8a6a4a, counter: 0xdfe3e6, acc: 0xe8602c, floor: 0xa98a64, carpet: 0x6b7580 },
  mega: { wall: 0xf6f6f6, sofa: 0xd8d2c8, cush: 0x8c96a3, wood: 0x3a2a20, counter: 0xf1f1ef, acc: 0x8c96a3, floor: 0x5e4536, carpet: 0xcfc8bd },
  sport: { wall: 0xf0f2f5, sofa: 0xfafafa, cush: 0x1c5fd6, wood: 0x2d2d33, counter: 0xe9ecf0, acc: 0x1c5fd6, floor: 0x8e8f95, carpet: 0xd7dbe2 },
  brisa: { wall: 0xf5f7f6, sofa: 0xe6f2f0, cush: 0x138a8a, wood: 0xa27b55, counter: 0xf2f4f2, acc: 0x138a8a, floor: 0xcaa67d, carpet: 0xcfe6e2 },
  coral: { wall: 0xfff7f1, sofa: 0xfff0e6, cush: 0xff7a5c, wood: 0xb08d6a, counter: 0xfaf3ec, acc: 0xff7a5c, floor: 0xd4b48e, carpet: 0xf6dccf },
  vela: { wall: 0xf4efe5, sofa: 0x2f5d4e, cush: 0xf4efe5, wood: 0x9c6b3c, counter: 0xefe8da, acc: 0x0f3d2e, floor: 0xb07d4c, carpet: 0x5d7f70 },
  futuro: { wall: 0x2a2e36, sofa: 0x3a3f48, cush: 0x29f0ff, wood: 0x1a1c20, counter: 0x30343c, acc: 0x29f0ff, floor: 0x3b3f47, carpet: 0x2b2f38 },
};
const ZONES = ['aft', 'salon', 'cab', 'bridge'];

export class Iate106I {
  constructor(G, M) {
    this.G = G; this.M = M; this.on = false; this.v = null; this.forV = null; this.cur = null; this.parts = {}; this.inter = [];
    this.root = new THREE.Group(); this.root.name = 'iate106i'; this.root.visible = false; this.root.userData.noLote98 = true; G.scene.add(this.root);
    this.px = 0; this.pz = -11.5; this.h = 0; this.lights = { aft: true, salon: true, cab: true, bridge: true }; this.tv = false; this.jac = false; this.music = null; this.stats = { uses: {}, steps: 0 };
    this.mats = null; this.rooms = []; this.walk = []; this.obst = []; this.room = null; this._far = null;
  }
  _makeMats() {
    if (this.mats) return; const n = this.M.neon;
    const zm = {}; for (const z of ZONES) zm[z] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.04, emissive: 0x000000 });
    const lamp = {}; for (const z of ZONES) lamp[z] = new THREE.MeshBasicMaterial({ color: 0xfff1d0, toneMapped: false });
    const wood = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ece6dc' : '#f7f2ea'; c.fillRect(0, i * 32, w, 31); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, i * 32 + 31, w, 1); c.fillRect((i * 83) % w, i * 32, 1, 32); for (let k = 0; k < 9; k++) { c.fillStyle = 'rgba(90,60,30,.07)'; c.fillRect((i * 47 + k * 29) % w, i * 32 + 4 + (k * 5) % 24, 60, 1); } } });
    const carpet = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { c.fillStyle = 'rgba(0,0,0,' + (0.03 + (i % 5) * 0.012) + ')'; c.fillRect((i * 37) % w, (i * 91) % h, 1, 1); } });
    const teak = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#b07a48'; c.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { c.fillStyle = i % 3 ? '#a8713f' : '#b98452'; c.fillRect(i * 16 + 2, 0, 12, h); c.fillStyle = '#2a1e14'; c.fillRect(i * 16, 0, 2, h); } });
    const fm = {}; for (const z of ZONES) { const m = z === 'cab' ? carpet : z === 'aft' ? teak : wood; fm[z] = new THREE.MeshStandardMaterial({ map: m, roughness: z === 'aft' ? 0.85 : 0.45, emissiveMap: m, emissive: 0x000000 }); }
    const sky = canvasTex(1024, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); if (n) { g.addColorStop(0, '#0b0620'); g.addColorStop(0.46, '#3a1d6e'); g.addColorStop(0.5, '#ff4fb8'); g.addColorStop(0.505, '#1b2a55'); g.addColorStop(1, '#050a18'); } else { g.addColorStop(0, '#4fa6e8'); g.addColorStop(0.44, '#bfe6ff'); g.addColorStop(0.5, '#e9f6ff'); g.addColorStop(0.505, '#3b93c2'); g.addColorStop(1, '#0d4d73'); } c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) { const y = h * 0.51 + ((i * 53) % (h * 0.47)); c.fillStyle = n ? 'rgba(41,240,255,' + (0.08 + (i % 4) * 0.05) + ')' : 'rgba(255,255,255,' + (0.06 + (i % 4) * 0.05) + ')'; c.fillRect((i * 131) % w, y, 6 + (i % 7) * 5, 1); }
      for (let i = 0; i < 9; i++) { c.fillStyle = n ? 'rgba(180,92,255,.22)' : 'rgba(255,255,255,.55)'; const x = (i * 211) % w, y = h * (0.15 + (i % 4) * 0.07); c.beginPath(); c.ellipse(x, y, 70 + (i % 3) * 30, 12 + (i % 2) * 6, 0, 0, 7); c.fill(); }
      c.fillStyle = n ? 'rgba(255,63,168,.5)' : 'rgba(120,130,120,.35)'; for (let i = 0; i < 5; i++) { const x = 120 + i * 190; c.fillRect(x, h * 0.5 - 6 - (i % 3) * 3, 60 + (i % 2) * 40, 6 + (i % 3) * 3); } }, { clamp: false });
    const tvTex = canvasTex(256, 144, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, n ? '#1b0b3a' : '#0b4f7a'); g.addColorStop(1, n ? '#ff3fa8' : '#ffb347'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.85)'; c.font = '800 26px sans-serif'; c.textAlign = 'center'; c.fillText(n ? 'NEON 2088 TV' : 'SOLARA TV', w / 2, 62); c.font = '600 15px sans-serif'; c.fillText(n ? 'Corridas ao vivo no Distrito' : 'Documentário: o fundo do mar', w / 2, 90); for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(i * 22, 118 + (i % 3) * 4, 14, 3); } });
    const chart = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#06202e'; c.fillRect(0, 0, w, h); c.strokeStyle = '#29f0ff'; c.lineWidth = 2; c.beginPath(); for (let x = 0; x < w; x += 8) c.lineTo(x, 70 + Math.sin(x * 0.05) * 20); c.stroke(); c.fillStyle = '#3ddc84'; c.fillRect(20, 20, 60, 8); c.fillStyle = '#ffd23f'; c.font = '700 14px monospace'; c.fillText('12 nós  ⚓ 180°', 110, 28); c.strokeStyle = 'rgba(255,255,255,.2)'; for (let i = 0; i < w; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); } });
    tvTex.wrapS = THREE.RepeatWrapping;
    this.mats = { zone: zm, lamp, floor: fm, tex: { wood, carpet, teak },
      glass: new THREE.MeshStandardMaterial({ color: n ? 0x6ad9ff : 0xbfe3ff, transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.3, depthWrite: false }),
      metal: new THREE.MeshStandardMaterial({ color: 0xd6dbe0, metalness: 0.9, roughness: 0.22 }),
      sky: new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false, toneMapped: false }),
      sea: new THREE.MeshBasicMaterial({ color: n ? 0x071a33 : 0x1f6f9a, fog: false }),
      tvOn: new THREE.MeshBasicMaterial({ map: tvTex, toneMapped: false }), tvOff: new THREE.MeshBasicMaterial({ color: 0x050607 }),
      chart: new THREE.MeshBasicMaterial({ map: chart, toneMapped: false }),
      water: new THREE.MeshStandardMaterial({ color: 0x38c6e0, roughness: 0.1, metalness: 0.1, emissive: 0x0a4a5a, transparent: true, opacity: 0.85 }),
      bubble: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }),
      led: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
      top: new THREE.MeshBasicMaterial({ color: n ? 0x0b0620 : 0x4fa6e8, fog: false }),
    };
  }
  // ------------------------------------------------------------ construção do interior para um iate
  build(v) {
    this._makeMats(); const d = v.m106, P = PAL[d.pal] || PAL.branco, n = this.M.neon, mats = this.mats;
    if (this.forV === v) return; this.forV = v;
    for (const c of [...this.root.children]) { this.root.remove(c); c.traverse(o => { if (o.isMesh && o.geometry && !o.userData.keepGeo) o.geometry.dispose(); }); }
    const h = this.hw = clamp(d.w * 0.5 + 0.9, 3.6, 4.4); this.hx = h;
    const Z = { aft: [], salon: [], cab: [], bridge: [] }, L = { aft: [], salon: [], cab: [], bridge: [] }, GL = [], MT = [], LED = [];
    const add = (z, g, hex) => Z[z].push(prep(g, hex)); const lamp = (z, g) => L[z].push(prep(g)); const gl = (g) => GL.push(prep(g)); const mt = (g) => MT.push(prep(g));
    const wall = P.wall, low = n ? 0x1c2028 : 0xffffff, wd = P.wood;
    const led = n || d.pal === 'futuro' ? d.glow : null;
    // ---- pisos (UV em metros)
    const floor = (z, x0, x1, z0, z1, y = 0) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / 2.2, uv.getY(i) * (z1 - z0) / 2.2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); const m = new THREE.Mesh(g, mats.floor[z]); m.receiveShadow = false; this.root.add(m); };
    floor('aft', -h, h, -13.2, -8); floor('salon', -h, h, -8, 4.5); floor('cab', -h, h, 4.5, 9.5); floor('bridge', -h, h, 9.5, 12.5);
    // ---- paredes laterais com faixa de janelas
    const side = (z, z0, z1) => { for (const s of [-1, 1]) { add(z, box(0.16, 0.95, z1 - z0, s * h, 0.475, (z0 + z1) / 2), low); add(z, box(0.16, 0.55, z1 - z0, s * h, 2.325, (z0 + z1) / 2), wall); gl(box(0.03, 1.1, z1 - z0, s * (h - 0.02), 1.5, (z0 + z1) / 2)); for (let q = z0; q <= z1 + 0.01; q += 2.5) mt(box(0.08, 1.1, 0.07, s * (h - 0.04), 1.5, q)); add(z, box(0.14, 0.05, z1 - z0, s * (h - 0.1), 0.97, (z0 + z1) / 2), wd); if (led) LED.push(prep(box(0.03, 0.03, z1 - z0, s * (h - 0.16), 0.04, (z0 + z1) / 2))); } };
    side('salon', -8, 4.5); side('cab', 4.5, 9.5); side('bridge', 9.5, 12.5);
    // tetos com painéis de luz
    const ceil = (z, z0, z1, x0 = -h, x1 = h) => { add(z, box(x1 - x0, 0.1, z1 - z0, (x0 + x1) / 2, 2.65, (z0 + z1) / 2), n ? 0x15181e : 0xfbfaf7); };
    ceil('salon', -8, 4.5); ceil('cab', 4.5, 9.5); ceil('bridge', 9.5, 12.5); ceil('aft', -10.4, -8);
    for (const zz of [-6.5, -3.5, -0.5, 2.5]) for (const xx of [-h * 0.5, h * 0.5]) lamp('salon', new THREE.CylinderGeometry(0.16, 0.16, 0.03, 12).translate(xx, 2.59, zz));
    lamp('salon', box(h * 1.2, 0.03, 0.08, 0, 2.59, -4.5)); lamp('salon', box(h * 1.2, 0.03, 0.08, 0, 2.59, 1.2));
    for (const s of [-1, 1]) { lamp('cab', new THREE.CylinderGeometry(0.2, 0.2, 0.03, 12).translate(s * (h * 0.55 + 0.4), 2.59, 7.2)); lamp('bridge', box(0.08, 0.03, 2.2, s * 1.6, 2.59, 11)); }
    lamp('cab', new THREE.CylinderGeometry(0.12, 0.12, 0.03, 10).translate(0, 2.59, 7)); lamp('aft', box(h * 1.6, 0.03, 0.1, 0, 2.58, -9.2));
    // divisórias: popa|salão (portas de vidro), copa|cabines, cabines|ponte
    for (const s of [-1, 1]) { gl(box(h - 1.0, 2.5, 0.04, s * (h + 1.0) / 2, 1.27, -8)); mt(box(0.07, 2.55, 0.1, s * 1.0, 1.28, -8)); mt(box(0.07, 2.55, 0.1, s * (h - 0.08), 1.28, -8)); }
    mt(box(h * 2, 0.08, 0.12, 0, 2.56, -8));
    for (const zz of [4.5, 9.5]) for (const s of [-1, 1]) add(zz === 4.5 ? 'salon' : 'bridge', box(h - 0.7, 2.6, 0.14, s * (h + 0.7) / 2, 1.3, zz), wall);
    for (const zz of [4.5, 9.5]) { add('cab', box(1.4, 0.5, 0.16, 0, 2.35, zz), wall); }
    for (const s of [-1, 1]) { add('cab', box(0.12, 2.6, 0.5, s * 0.75, 1.3, 4.75), wall); add('cab', box(0.12, 2.6, 3.3, s * 0.75, 1.3, 7.85), wall); add('cab', box(0.12, 0.5, 1.2, s * 0.75, 2.35, 5.6), wall); add('cab', box(0.06, 2.1, 0.06, s * 0.75, 1.05, 5.0), wd); add('cab', box(0.06, 2.1, 0.06, s * 0.75, 1.05, 6.2), wd); }
    // frente: painel baixo + para-brisa inclinado
    add('bridge', box(h * 2, 1.05, 0.2, 0, 0.525, 12.5), low); gl(box(h * 2, 1.7, 0.04, 0, 1.85, 12.35, 0, -0.35)); mt(box(h * 2, 0.08, 0.1, 0, 2.62, 12.1)); for (const xx of [-h * 0.5, 0, h * 0.5]) mt(box(0.07, 1.75, 0.07, xx, 1.85, 12.35, 0, -0.35));
    // ---- deque de popa (ao ar livre): guarda-corpo de vidro, bancos, hidromassagem, espreguiçadeiras, mesa
    add('aft', box(h * 2, 0.15, 0.6, 0, -0.1, -13.5), 0xb07a48); // plataforma de banho (degrau)
    for (const s of [-1, 1]) { add('aft', box(0.16, 0.45, 5.2, s * h, 0.225, -10.6), low); gl(box(0.03, 0.55, 5.2, s * (h - 0.02), 0.75, -10.6)); mt(tube([s * (h - 0.02), 1.05, -13.2], [s * (h - 0.02), 1.05, -8], 0.03)); }
    gl(box(h * 2 - 2.2, 0.9, 0.03, 0, 0.5, -13.15)); mt(tube([-h, 1.0, -13.15], [-1.1, 1.0, -13.15], 0.03)); mt(tube([1.1, 1.0, -13.15], [h, 1.0, -13.15], 0.03)); add('aft', box(h * 2, 0.1, 2.6, 0, 2.7, -9.2), low);
    const jx = h - 1.55, jz = -11.2; add('aft', new THREE.CylinderGeometry(1.3, 1.3, 0.55, 24).translate(jx, 0.275, jz), n ? 0x1c2028 : 0xffffff); add('aft', new THREE.CylinderGeometry(1.36, 1.36, 0.08, 24).translate(jx, 0.57, jz), P.acc);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.05, 24), mats.water); water.position.set(jx, 0.5, jz); this.root.add(water); this.jWater = water;
    const bub = this.bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 6, 4), mats.bubble, 36); bub.visible = false; bub.position.set(jx, 0.5, jz); bub.frustumCulled = false; this.root.add(bub); this.bubP = Array.from({ length: 36 }, (_, i) => ({ a: i * 2.4, r: 0.2 + (i % 5) * 0.18, y: (i % 9) * 0.03 }));
    for (let i = 0; i < 2; i++) { const x = -h + 0.9 + i * 1.0; add('aft', box(0.8, 0.25, 1.9, x, 0.3, -11.6), P.sofa); add('aft', box(0.8, 0.12, 0.6, x, 0.55, -12.5, 0, -0.55), P.sofa); add('aft', box(0.7, 0.06, 0.4, x, 0.47, -10.8), P.cush); }
    add('aft', new THREE.CylinderGeometry(0.45, 0.45, 0.05, 16).translate(-0.2, 0.72, -9.4), wd); add('aft', new THREE.CylinderGeometry(0.06, 0.06, 0.7, 8).translate(-0.2, 0.35, -9.4), 0x888888);
    for (const s of [-1, 1]) { const bw = h - 1.4, bxc = s * (1.1 + bw / 2); add('aft', box(bw, 0.42, 0.55, bxc, 0.21, -8.4), P.sofa); add('aft', box(bw, 0.45, 0.15, bxc, 0.62, -8.2), P.sofa); add('aft', box(0.5, 0.12, 0.35, bxc, 0.5, -8.35), P.cush); }
    // ---- salão: sofá em L, almofadas, mesa de centro, tapete, TV, aparador, plantas, quadros, bar
    const sx0 = -h + 0.2;
    add('salon', box(0.9, 0.42, 4.6, sx0 + 0.45, 0.21, -4.9), P.sofa); add('salon', box(0.22, 0.5, 4.6, sx0 + 0.11, 0.62, -4.9), P.sofa); add('salon', box(2.2, 0.42, 0.9, sx0 + 1.1, 0.21, -6.95), P.sofa); add('salon', box(2.2, 0.5, 0.22, sx0 + 1.1, 0.62, -7.3), P.sofa);
    for (let i = 0; i < 4; i++) add('salon', box(0.16, 0.38, 0.45, sx0 + 0.28, 0.62, -6.2 + i * 1.1, 0.2), i % 2 ? P.cush : 0xf4efe6);
    add('salon', box(2.6, 0.02, 3.2, sx0 + 2.0, 0.01, -4.9), P.carpet); add('salon', box(1.1, 0.06, 1.8, sx0 + 2.0, 0.45, -4.7), wd); add('salon', box(0.9, 0.38, 1.6, sx0 + 2.0, 0.22, -4.7), n ? 0x202430 : 0xeeeeee);
    add('salon', new THREE.CylinderGeometry(0.1, 0.12, 0.22, 10).translate(sx0 + 2.0, 0.59, -4.4), P.acc); add('salon', new THREE.SphereGeometry(0.18, 8, 6).translate(sx0 + 2.0, 0.78, -4.4), 0x3f8f4a);
    // TV na parede direita + aparador
    const tx = h - 0.12; add('salon', box(0.5, 0.55, 2.4, h - 0.3, 0.275, -4.7), wd); add('salon', box(0.08, 0.9, 1.6, tx - 0.02, 1.45, -4.7), 0x0b0c0e);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.82).rotateY(-Math.PI / 2), mats.tvOff); scr.position.set(tx - 0.07, 1.45, -4.7); this.root.add(scr); this.tvScr = scr;
    for (const zz of [-6.9, -2.6]) { add('salon', new THREE.CylinderGeometry(0.22, 0.18, 0.5, 10).translate(h - 0.45, 0.25, zz), 0xe8e0d0); add('salon', new THREE.SphereGeometry(0.42, 8, 6).scale(1, 1.4, 1).translate(h - 0.45, 0.95, zz), 0x2f7d3a); }
    for (const [zz, c1, c2] of [[-5.6, P.acc, 0xf2d8a0], [-3.6, 0xff9a6b, 0x6bc5d2]]) { add('salon', box(0.04, 0.7, 1.0, -h + 0.1, 1.55, zz), 0xf7f5f0); add('salon', box(0.05, 0.55, 0.42, -h + 0.12, 1.55, zz - 0.22), c1); add('salon', box(0.05, 0.55, 0.42, -h + 0.12, 1.55, zz + 0.22), c2); }
    // bar com banquetas e garrafas (sucos e águas)
    add('salon', box(0.7, 1.05, 2.2, h - 0.55, 0.525, -1.0), wd); add('salon', box(0.8, 0.06, 2.3, h - 0.55, 1.08, -1.0), P.counter); add('salon', box(0.3, 0.8, 2.2, h - 0.17, 1.6, -1.0), n ? 0x10131a : 0x3a2a20);
    for (let i = 0; i < 7; i++) { const col = [0xffa500, 0x7ec850, 0xff6b6b, 0xfff5c2, 0x9ad0ff, 0xb46bff, 0xffd23f][i]; add('salon', new THREE.CylinderGeometry(0.05, 0.05, 0.28, 8).translate(h - 0.17, 1.38 + (i % 2) * 0.38, -1.9 + i * 0.3), col); }
    for (const zz of [-1.8, -1.0, -0.2]) { mt(new THREE.CylinderGeometry(0.03, 0.03, 0.75, 6).translate(h - 1.25, 0.38, zz)); add('salon', new THREE.CylinderGeometry(0.2, 0.2, 0.08, 12).translate(h - 1.25, 0.78, zz), P.cush); }
    // ---- copa e jantar
    add('salon', box(1.0, 0.06, 2.2, -h + 1.7, 0.76, 2.0), wd); add('salon', new THREE.CylinderGeometry(0.1, 0.14, 0.74, 8).translate(-h + 1.7, 0.37, 2.0), 0x777777);
    for (const zz of [1.3, 2.0, 2.7]) for (const s of [-1, 1]) { const cx = -h + 1.7 + s * 0.75; add('salon', box(0.45, 0.08, 0.45, cx, 0.46, zz), P.sofa); add('salon', box(0.08, 0.5, 0.45, cx + s * 0.2, 0.74, zz), P.sofa); mt(new THREE.CylinderGeometry(0.02, 0.02, 0.44, 5).translate(cx, 0.22, zz)); }
    add('salon', box(0.5, 0.05, 0.9, -h + 1.7, 0.8, 2.0), 0xf4efe6); add('salon', new THREE.SphereGeometry(0.12, 8, 6).translate(-h + 1.7, 0.9, 1.8), 0xff8c42); add('salon', new THREE.SphereGeometry(0.1, 8, 6).translate(-h + 1.62, 0.88, 2.15), 0xe8d24a); add('salon', new THREE.SphereGeometry(0.09, 8, 6).translate(-h + 1.8, 0.87, 2.25), 0x7ec850);
    lamp('salon', new THREE.SphereGeometry(0.22, 12, 8).translate(-h + 1.7, 2.1, 2.0)); mt(new THREE.CylinderGeometry(0.01, 0.01, 0.5, 4).translate(-h + 1.7, 2.4, 2.0));
    // bancada da copa (direita): cooktop, pia, armários altos (portas), gavetas (abrem), geladeira
    const cx = h - 0.33; add('salon', box(0.62, 0.9, 2.9, cx, 0.45, 2.0), P.counter); add('salon', box(0.66, 0.05, 2.95, cx, 0.92, 2.0), n ? 0x1a1d24 : 0x30343a);
    add('salon', box(0.5, 0.02, 0.6, cx, 0.955, 1.1), 0x111111); for (const [a, b] of [[0.08, 0.95], [0.08, 1.25], [-0.1, 0.95], [-0.1, 1.25]]) add('salon', new THREE.CylinderGeometry(0.1, 0.1, 0.01, 12).translate(cx + a, 0.97, b), 0x444444);
    mt(box(0.42, 0.03, 0.5, cx, 0.945, 2.2)); mt(tube([cx + 0.22, 0.95, 2.2], [cx + 0.22, 1.25, 2.2], 0.02)); mt(tube([cx + 0.22, 1.25, 2.2], [cx + 0.05, 1.25, 2.2], 0.02));
    add('salon', box(0.05, 0.55, 2.9, h - 0.05, 1.22, 2.0), n ? 0x1d2230 : 0xdcd6cc);
    add('salon', box(0.38, 0.7, 2.9, h - 0.19, 1.95, 2.0), P.counter); // armários altos (corpo)
    if (led) LED.push(prep(box(0.02, 0.02, 2.9, h - 0.4, 1.58, 2.0)));
    // geladeira (corpo aberto na frente, prateleiras, comida e bebidas)
    const fx = h - 0.42, fz = 3.98, fw = 0.78, fd = 0.7, fh = 1.95;
    const fb = []; const F = (g, hex) => fb.push(prep(g, hex)); const steel = n ? 0x3a3f4a : 0xc9ced4;
    F(box(0.04, fh, fw, fx + fd / 2 - 0.02, fh / 2, fz), steel); F(box(fd, fh, 0.04, fx, fh / 2, fz - fw / 2 + 0.02), steel); F(box(fd, fh, 0.04, fx, fh / 2, fz + fw / 2 - 0.02), steel); F(box(fd, 0.04, fw, fx, fh - 0.02, fz), steel); F(box(fd, 0.06, fw, fx, 0.03, fz), steel);
    F(box(fd - 0.06, fh - 0.1, fw - 0.06, fx + 0.04, fh / 2, fz), 0xf4f7fa);
    for (const yy of [0.5, 0.95, 1.4]) F(box(fd - 0.1, 0.02, fw - 0.1, fx, yy, fz), 0xd8eef5);
    const goods = [[0.55, 0xff9f1c], [0.55, 0x7b2d8e], [0.55, 0xf5f5f5], [0.55, 0x8fd14f], [1.0, 0xa6e3ff], [1.0, 0xffd166], [1.0, 0xff6b6b], [1.45, 0xffe8a3], [1.45, 0xf4a261]];
    goods.forEach(([yy, col], i) => { const zz = fz - 0.26 + (i % 4) * 0.17; if (yy < 0.9) F(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 8).translate(fx - 0.15, yy + 0.16, zz), col); else if (yy < 1.2) F(new THREE.SphereGeometry(0.07, 8, 6).translate(fx - 0.12, yy + 0.08, zz), col); else F(box(0.22, 0.12, 0.16, fx - 0.1, yy + 0.07, zz), col); });
    F(box(0.02, 0.05, 0.3, fx - fd / 2 + 0.05, fh - 0.12, fz), 0xffffff);
    const fbm = new THREE.Mesh(mergeList(fb), mats.zone.salon); this.root.add(fbm);
    const fdoor = new THREE.Group(); fdoor.position.set(fx - fd / 2, 0, fz + fw / 2); const dg = [prep(box(0.05, fh, fw, 0, fh / 2, -fw / 2), steel), prep(box(0.04, 0.5, 0.05, -0.05, 1.2, -fw + 0.1), 0x888888)]; for (let i = 0; i < 3; i++) dg.push(prep(box(0.08, 0.03, fw - 0.12, 0.06, 0.55 + i * 0.45, -fw / 2), 0xe0eef2), prep(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 8).translate(0.07, 0.68 + i * 0.45, -fw / 2 + (i - 1) * 0.15), [0x4fc3f7, 0xff8a65, 0xaed581][i]));
    const fdm = new THREE.Mesh(mergeList(dg), mats.zone.salon); fdoor.add(fdm); this.root.add(fdoor);
    // armários altos: 2 portas (dobradiça) com louça dentro
    const cab = []; for (const [i, zz] of [[0, 1.25], [1, 2.75]]) { const it = []; for (let k = 0; k < 4; k++) it.push(prep(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 12).translate(h - 0.22, 1.7 + k * 0.025, zz - 0.15), 0xffffff)); for (let k = 0; k < 3; k++) it.push(prep(new THREE.CylinderGeometry(0.04, 0.035, 0.1, 8).translate(h - 0.22, 2.08, zz - 0.2 + k * 0.15), [P.acc, 0xffffff, 0xffd166][k])); add('salon', box(0.3, 0.02, 0.62, h - 0.22, 1.98, zz), P.counter); for (const g of it) Z.salon.push(g);
      const gp = new THREE.Group(); gp.position.set(h - 0.39, 1.95, zz - 0.35); const dm = new THREE.Mesh(mergeList([prep(box(0.03, 0.66, 0.7, 0, 0, 0.35), P.wood === 0x1a1c20 ? 0x2d323c : 0xf7f3ec), prep(box(0.03, 0.2, 0.03, -0.03, -0.2, 0.62), 0x999999)]), mats.zone.salon); gp.add(dm); this.root.add(gp); cab.push(gp); }
    // gavetas da bancada (deslizam para fora, com talheres / panos)
    const drw = []; for (const [i, zz] of [[0, 1.9], [1, 3.1]]) { const it = [prep(box(0.5, 0.02, 0.5, 0, -0.1, 0), 0xdddddd), prep(box(0.02, 0.22, 0.56, -0.26, 0, 0), P.counter), prep(box(0.5, 0.18, 0.02, 0, -0.02, -0.25), 0xdddddd), prep(box(0.5, 0.18, 0.02, 0, -0.02, 0.25), 0xdddddd), prep(box(0.03, 0.03, 0.2, -0.29, 0.04, 0), 0x999999)];
      for (let k = 0; k < 5; k++) it.push(prep(box(0.32, 0.015, 0.03, 0.02, -0.08, -0.15 + k * 0.07), i ? [0xff8a65, 0x4fc3f7, 0xffd166, 0xffffff, 0xaed581][k] : 0xc0c6cc)); const gd = new THREE.Group(); gd.position.set(cx, 0.72, zz); gd.add(new THREE.Mesh(mergeList(it), mats.zone.salon)); this.root.add(gd); drw.push(gd); }
    // ---- cabines: cama, travesseiros, manta, criado-mudo (gaveta), abajur, guarda-roupa (porta), quadro, tapete
    const wr = [], nd = [];
    for (const s of [-1, 1]) {
      const bx = s * (h - 1.0), bz = 7.8;
      add('cab', box(1.7, 0.35, 2.1, bx, 0.175, bz), wd); add('cab', box(1.62, 0.22, 2.0, bx, 0.46, bz), 0xfbfbf8); add('cab', box(1.66, 0.06, 1.0, bx, 0.6, bz - 0.45), s < 0 ? P.cush : P.acc); add('cab', box(1.7, 0.9, 0.1, bx, 0.8, bz + 1.02), wd);
      for (const q of [-0.4, 0.4]) add('cab', box(0.62, 0.14, 0.34, bx + q, 0.64, bz + 0.78), 0xffffff);
      add('cab', box(0.45, 0.5, 0.4, s * (h - 0.32), 0.25, 6.45), wd); lamp('cab', new THREE.CylinderGeometry(0.1, 0.14, 0.22, 10).translate(s * (h - 0.32), 0.72, 6.45)); mt(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 5).translate(s * (h - 0.32), 0.56, 6.45));
      const gn = new THREE.Group(); gn.position.set(s * (h - 0.32), 0.38, 6.45); gn.add(new THREE.Mesh(mergeList([prep(box(0.42, 0.14, 0.02, 0, 0, -0.2), wd), prep(box(0.4, 0.02, 0.36, 0, -0.06, 0), 0xdddddd), prep(box(0.16, 0.05, 0.22, 0.02, -0.03, 0.02), 0x2b6cb0), prep(box(0.08, 0.03, 0.03, 0, 0.02, -0.22), 0x999999)]), mats.zone.cab)); gn.rotation.y = s * Math.PI / 2; this.root.add(gn); nd.push(gn);
      add('cab', box(1.3, 2.2, 0.55, s * (h - 0.8), 1.1, 4.95), wd === 0x1a1c20 ? 0x262a33 : 0xe9e2d6);
      add('cab', box(1.2, 0.03, 0.03, s * (h - 0.8), 1.95, 5.05), 0x888888); for (let k = 0; k < 5; k++) add('cab', box(0.05, 0.75, 0.4, s * (h - 0.8) - 0.45 + k * 0.22, 1.55, 5.05), [0xff8a65, 0x4fc3f7, 0xffffff, P.acc, 0xffd166][k]);
      const gw = new THREE.Group(); gw.position.set(s * (h - 0.8) - 0.63, 0, 5.24); gw.add(new THREE.Mesh(mergeList([prep(box(1.26, 2.16, 0.04, 0.63, 1.1, 0), wd === 0x1a1c20 ? 0x30343e : 0xf4efe6), prep(box(0.03, 0.3, 0.04, 1.15, 1.1, 0.04), 0x999999)]), mats.zone.cab)); this.root.add(gw); wr.push(gw);
      add('cab', box(0.04, 0.6, 0.9, s * (h - 0.1), 1.5, 7.8), 0xf7f5f0); add('cab', box(0.05, 0.5, 0.8, s * (h - 0.12), 1.5, 7.8), s < 0 ? 0x6bc5d2 : 0xff9a6b);
      add('cab', box(1.6, 0.02, 1.0, bx, 0.01, 6.2), P.carpet);
    }
    // ---- ponte de comando: console, telas, leme, alavancas, cadeira do capitão, sofá lateral
    add('bridge', box(2.4, 1.0, 0.8, 0, 0.5, 11.85), n ? 0x15181e : 0x23272d); add('bridge', box(2.4, 0.1, 0.9, 0, 1.05, 11.8, 0, -0.25), 0x111418);
    for (const xx of [-0.75, 0.75]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.34), mats.chart); m.position.set(xx, 1.12, 11.62); m.rotation.x = -0.9; this.root.add(m); }
    mt(new THREE.TorusGeometry(0.28, 0.035, 8, 24).rotateX(-0.6).translate(0, 1.25, 11.45)); mt(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 6).rotateX(-0.6 - Math.PI / 2).translate(0, 1.16, 11.55));
    for (const xx of [0.45, 0.55]) mt(tube([xx, 1.08, 11.65], [xx, 1.3, 11.55], 0.02));
    add('bridge', box(0.6, 0.12, 0.6, 0, 0.55, 10.75), P.sofa); add('bridge', box(0.6, 0.7, 0.12, 0, 0.95, 10.45), P.sofa); mt(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 6).translate(0, 0.25, 10.75));
    add('bridge', box(0.6, 0.42, 2.2, -h + 0.45, 0.21, 10.6), P.sofa); add('bridge', box(0.15, 0.5, 2.2, -h + 0.22, 0.6, 10.6), P.sofa);
    if (led) { LED.push(prep(box(h * 2 - 0.4, 0.02, 0.02, 0, 1.08, 11.42))); LED.push(prep(box(0.02, 0.02, 12, -h + 0.16, 2.55, -1.8))); LED.push(prep(box(0.02, 0.02, 12, h - 0.16, 2.55, -1.8))); }
    // ---- montagem
    for (const z of ZONES) { if (Z[z].length) this.root.add(new THREE.Mesh(mergeList(Z[z]), mats.zone[z])); if (L[z].length) this.root.add(new THREE.Mesh(mergeList(L[z]), mats.lamp[z])); }
    if (GL.length) { const m = new THREE.Mesh(mergeList(GL), mats.glass); m.renderOrder = 2; this.root.add(m); }
    if (MT.length) this.root.add(new THREE.Mesh(mergeList(MT), mats.metal));
    if (LED.length) { mats.led.color.setHex(d.glow); this.root.add(new THREE.Mesh(mergeList(LED), mats.led)); }
    // fundo: céu e mar em volta (esconde o mundo) + disco de mar
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(45, 45, 90, 40, 1, true), mats.sky); cyl.position.set(0, -1.6, 0); this.root.add(cyl);
    const sea = new THREE.Mesh(new THREE.CircleGeometry(45, 40).rotateX(-Math.PI / 2), mats.sea); sea.position.y = -1.6; this.root.add(sea);
    const top = new THREE.Mesh(new THREE.CircleGeometry(45, 24).rotateX(Math.PI / 2), mats.top); top.position.y = 43.4; this.root.add(top); this._topM = mats.top;
    this.root.traverse(o => { o.userData.noLote98 = true; if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    // paredes de vidro e quadros coloridos por iate
    for (const z of ZONES) mats.floor[z].color.setHex(z === 'cab' ? P.carpet : z === 'aft' ? 0xffffff : P.floor);
    // ---- partes que abrem
    this.parts = { fridge: { o: fdoor, k: 'ry', max: 1.9, v: 0, to: 0 }, cab0: { o: cab[0], k: 'ry', max: -1.7, v: 0, to: 0 }, cab1: { o: cab[1], k: 'ry', max: -1.7, v: 0, to: 0 }, drw0: { o: drw[0], k: 'x', max: -0.42, v: 0, to: 0, b: cx }, drw1: { o: drw[1], k: 'x', max: -0.42, v: 0, to: 0, b: cx },
      wrL: { o: wr[0], k: 'ry', max: -1.6, v: 0, to: 0 }, wrR: { o: wr[1], k: 'ry', max: -1.6, v: 0, to: 0 }, ndL: { o: nd[0], k: 'x', max: 0.3, v: 0, to: 0, b: -(h - 0.32) }, ndR: { o: nd[1], k: 'x', max: -0.3, v: 0, to: 0, b: h - 0.32 } };
    // ---- andáveis, obstáculos, cômodos da câmera
    const r = 0.28;
    this.walk = [[-h + 0.35, h - 0.35, -13.0, -8.1], [-0.95, 0.95, -8.4, -7.6], [-h + 0.3, h - 0.3, -7.85, 4.2], [-0.5, 0.5, 4.0, 9.7], [-h + 0.35, -1.0, 4.9 + 0.35, 9.2], [1.0, h - 0.35, 4.9 + 0.35, 9.2], [-1.2, -0.3, 5.1, 6.1], [0.3, 1.2, 5.1, 6.1], [-h + 0.4, h - 0.4, 9.7, 11.3]];
    this.obst = [[jx - 1.35, jx + 1.35, jz - 1.35, jz + 1.35], [-h, -h + 2.25, -12.6, -10.6], [-h, -1.1, -8.75, -8.05], [1.1, h, -8.75, -8.05], [sx0, sx0 + 0.95, -7.2, -2.6], [sx0, sx0 + 2.3, -7.45, -6.45], [sx0 + 1.45, sx0 + 2.55, -5.6, -3.8], [h - 0.6, h, -6.0, -3.4], [h - 0.95, h, -2.15, 0.15], [h - 0.7, h, -7.2, -6.6], [h - 0.7, h, -2.9, -2.3], [-h + 0.8, -h + 2.6, 0.7, 3.3], [h - 0.7, h, 0.5, 4.4],
      [-h, -h + 1.9, 6.7, 8.9], [h - 1.9, h, 6.7, 8.9], [-h, -h + 0.58, 6.2, 6.7], [h - 0.58, h, 6.2, 6.7], [-h, -h + 1.5, 4.5, 5.25], [h - 1.5, h, 4.5, 5.25], [-1.25, 1.25, 11.4, 12.5], [-0.35, 0.35, 10.35, 11.05], [-h, -h + 0.75, 9.5, 11.7]].map(b => [b[0] - r, b[1] + r, b[2] - r, b[3] + r]);
    this.rooms = [{ n: 'aft', b: [-h + 0.2, h - 0.2, -13.1, -8.1], y: 5 }, { n: 'salon', b: [-h + 0.2, h - 0.2, -7.9, 4.35], y: 2.45 }, { n: 'corr', b: [-0.62, 0.62, 4.62, 9.38], y: 2.45 }, { n: 'cabL', b: [-h + 0.2, -0.85, 4.7, 9.35], y: 2.45 }, { n: 'cabR', b: [0.85, h - 0.2, 4.7, 9.35], y: 2.45 }, { n: 'bridge', b: [-h + 0.2, h - 0.2, 9.62, 12.2], y: 2.45 }];
    // ---- objetos interativos (posição onde o jogador fica)
    const I = (id, x, z, icon, label, fn, zone) => ({ id, x, z, icon, label, fn, zone });
    const tog = (k, a, b, msg) => () => { const p = this.parts[k]; p.to = p.to ? 0 : 1; if (p.to && msg) this.G.ui.toast(msg, 3000); this._sfx(p.to ? 'open' : 'close'); };
    this.inter = [
      I('fridge', h - 1.45, 3.95, '🧊', 'Geladeira', () => { const p = this.parts.fridge; p.to = p.to ? 0 : 1; this._sfx(p.to ? 'open' : 'close'); if (p.to) this.G.ui.toast('🧊 Geladeira: água de coco, sucos de laranja e de uva, água com gás, frutas, sanduíches e bolo. Você pegou uma água de coco! 🥥', 3600); }),
      I('cab0', h - 1.35, 1.25, '🚪', 'Armário', tog('cab0', 0, 0, '🍽️ Pratos, taças e canecas bem guardados')), I('cab1', h - 1.35, 2.75, '🚪', 'Armário', tog('cab1', 0, 0, '☕ Xícaras, copos e potes de lanche')),
      I('drw0', h - 1.3, 1.9, '🗄️', 'Gaveta', tog('drw0', 0, 0, '🍴 Talheres organizados')), I('drw1', h - 1.3, 3.1, '🗄️', 'Gaveta', tog('drw1', 0, 0, '🧻 Guardanapos e panos de prato coloridos')),
      I('tv', h - 2.1, -4.7, '📺', 'TV', () => { this.tv = !this.tv; this.tvScr.material = this.tv ? this.mats.tvOn : this.mats.tvOff; this._sfx('click'); }),
      I('bar', h - 1.65, -1.0, '🥤', 'Suco', () => { this.G.ui.toast(['🥤 Você preparou um suco tropical de abacaxi com hortelã!', '🍹 Limonada suíça geladinha, sem álcool!', '🥭 Vitamina de manga com coco!'][this.stats.steps % 3], 2600); this._sfx('pour'); }),
      I('music', -h + 1.5, -2.6, '🎵', 'Música', () => this._music()),
      I('lSalon', -1.35, -7.35, '💡', 'Luz salão', () => this._light('salon')), I('lAft', 1.35, -8.7, '💡', 'Luz deque', () => this._light('aft')), I('lCab', 0, 6.9, '💡', 'Luz cabines', () => this._light('cab')), I('lBridge', -1.2, 9.95, '💡', 'Luz ponte', () => this._light('bridge')),
      I('jac', jx - 1.75, jz + 0.2, '🫧', 'Hidromassagem', () => { this.jac = !this.jac; this.bubbles.visible = this.jac; this._sfx('click'); if (this.jac) this.G.ui.toast('🫧 Hidromassagem ligada: água morninha e bolhas!', 2200); }),
      I('bedL', -h + 2.35, 7.8, '🛏️', 'Descansar', () => this._rest()), I('bedR', h - 2.35, 7.8, '🛏️', 'Descansar', () => this._rest()),
      I('wrL', -h + 1.3, 5.75, '👔', 'Guarda-roupa', tog('wrL', 0, 0, '👕 Roupas de praia, coletes salva-vidas e toalhas felpudas')), I('wrR', h - 1.3, 5.75, '👔', 'Guarda-roupa', tog('wrR', 0, 0, '🩱 Roupas de banho, chapéus e toalhas')),
      I('ndL', -h + 1.35, 6.45, '🗄️', 'Criado-mudo', tog('ndL', 0, 0, '📖 Um livro de aventuras no mar e uma lanterna')), I('ndR', h - 1.35, 6.45, '🗄️', 'Criado-mudo', tog('ndR', 0, 0, '🧭 Uma bússola antiga e um mapa das ilhas')),
      I('helm', 0, 10.45, '🧭', 'Pilotar', () => this.M.leaveInterior(true)),
      I('out', 0, -12.5, '🚪', 'Sair', () => this.M.leaveInterior(false)),
    ];
    this._applyLights();
  }
  // ------------------------------------------------------------ entrar/sair
  enter(v, fromHelm) {
    const G = this.G; this.build(v); this.v = v; this.on = true; this.root.visible = true; this.root.position.set(v.x, Y0, v.z); this.root.rotation.set(0, 0, 0);
    for (const k in this.parts) { const p = this.parts[k]; p.v = p.to = 0; this._applyPart(p); }
    if (fromHelm) { this.px = 0; this.pz = 10.0; this.h = Math.PI; } else { this.px = 0; this.pz = -12.2; this.h = 0; }
    G.scene.add(G.hero.g); G.hero.g.visible = true; G.hero.g.scale.setScalar(1); G.camYaw = this.h; this._camInit = true; this.room = null;
    const night = G.env && G.env.night > 0.5; for (const z of ZONES) this.lights[z] = true; if (!night) { this.lights.aft = false; } this._applyLights();
    this._placeHero(0, 0); G.player.y = 1.0; G.player.vx = G.player.vz = 0;
    G.ui.toast('🛥️ Bem-vindo a bordo do <b>' + v.spec.name + '</b>! Explore o deque, o salão, a copa, as cabines e a ponte. ' + (G.touch ? 'Toque em ✋ para abrir e usar as coisas.' : 'E = usar / abrir.'), 4200);
  }
  exit() {
    const G = this.G; this.on = false; this.root.visible = false; this.cur = null; if (this.music) this._music(); this.tv = false; this.jac = false; if (this.bubbles) this.bubbles.visible = false; if (this.tvScr) this.tvScr.material = this.mats.tvOff;
    if (this._far != null && G.camera) { G.camera.far = this._far; G.camera.updateProjectionMatrix(); this._far = null; }
  }
  // ------------------------------------------------------------ andar
  inside(x, z) { let w = false; for (const b of this.walk) if (x > b[0] && x < b[1] && z > b[2] && z < b[3]) { w = true; break; } if (!w) return false; for (const b of this.obst) if (x > b[0] && x < b[1] && z > b[2] && z < b[3]) return false; return true; }
  drive(dt, mx, my, input) {
    const G = this.G; dt = Math.min(0.05, dt || 0); const yaw = G.camYaw || 0; const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -fz, rz = fx;
    let vx = fx * my + rx * mx, vz = fz * my + rz * mx; const m = Math.min(1, Math.hypot(vx, vz)); let sp = 0;
    if (m > 0.08) { const l = Math.hypot(vx, vz) || 1; vx /= l; vz /= l; const run = (input && input.sprint) || (G.keys && G.keys.has && G.keys.has('ShiftLeft')); sp = (run ? 3.6 : 2.4) * m; const nx = this.px + vx * sp * dt, nz = this.pz + vz * sp * dt;
      if (this.inside(nx, nz)) { this.px = nx; this.pz = nz; } else if (this.inside(nx, this.pz)) this.px = nx; else if (this.inside(this.px, nz)) this.pz = nz; else sp = 0;
      this.h += angD(this.h, Math.atan2(vx, vz)) * Math.min(1, dt * 10); this.stats.steps++;
      if (my > 0.3 && Math.abs(mx) < 0.5) G.camYaw += angD(G.camYaw, this.h) * Math.min(1, dt * 0.8); }
    this._placeHero(sp, dt); G.player.y = 1.0; G.player.vx = G.player.vz = 0;
    return true;
  }
  _placeHero(sp, dt) { const G = this.G, g = G.hero.g, o = this.root.position; g.position.set(o.x + this.px, o.y, o.z + this.pz); g.rotation.set(0, this.h, 0); try { G.hero.pose(sp > 0.3 ? 'walk' : 'idle', 0.6 * Math.min(1, sp / 4.2), dt || 0.016); } catch (e) { } }
  cam(camera, dt) {
    const G = this.G, o = this.root.position; if (this._far == null) { this._far = camera.far; camera.far = 95; camera.updateProjectionMatrix(); }
    const yaw = G.camYaw || 0, fx = Math.sin(yaw), fz = Math.cos(yaw);
    let rm = null; for (const r of this.rooms) { const b = r.b; if (this.px >= b[0] - 0.05 && this.px <= b[1] + 0.05 && this.pz >= b[2] - 0.05 && this.pz <= b[3] + 0.05) { rm = r; if (r.n !== 'salon' && r.n !== 'aft') break; } } if (rm) this.room = rm; rm = this.room || this.rooms[0];
    const D = 2.7, b = rm.b; let cx = this.px - fx * D, cz = this.pz - fz * D; cx = clamp(cx, b[0], b[1]); cz = clamp(cz, b[2], b[3]);
    const close = Math.hypot(cx - this.px, cz - this.pz); const cy = clamp(1.65 + (close < 1.4 ? (1.4 - close) * 0.7 : 0.25), 1.2, rm.y);
    const k = this._camInit ? 1 : Math.min(1, dt * 8); this._camInit = false; const c = camera.position; c.set(lerp(c.x, o.x + cx, k), lerp(c.y, o.y + cy, k), lerp(c.z, o.z + cz, k));
    if (Math.abs(c.y - o.y) > 50) c.set(o.x + cx, o.y + cy, o.z + cz);
    camera.lookAt(o.x + this.px + fx * 0.6, o.y + 1.35, o.z + this.pz + fz * 0.6); return true;
  }
  // ------------------------------------------------------------ por quadro
  update(dt, t) {
    if (!this.on) return; const G = this.G; this.root.position.x = this.v.x; this.root.position.z = this.v.z; // o palco acompanha o iate (a câmera fica sobre a cena certa)
    for (const k in this.parts) { const p = this.parts[k]; if (Math.abs(p.v - p.to) > 0.001) { p.v += (p.to - p.v) * Math.min(1, dt * 7); if (Math.abs(p.v - p.to) < 0.01) p.v = p.to; this._applyPart(p); } }
    let best = null, bd = 1.35; const fx = Math.sin(this.h), fz = Math.cos(this.h);
    for (const it of this.inter) { const dx = it.x - this.px, dz = it.z - this.pz, d = Math.hypot(dx, dz); if (d < bd) { const dot = d > 0.2 ? (dx * fx + dz * fz) / d : 1; if (dot > -0.35 || d < 0.6) { bd = d; best = it; } } }
    if (best) { const pt = this.parts[best.id]; const lab = best.id === 'out' ? (this.M.atBerth(this.v) ? 'Descer' : 'Leme') : best.id === 'tv' ? (this.tv ? 'Desligar' : 'Ligar TV') : best.id === 'jac' ? (this.jac ? 'Desligar' : 'Hidro') : best.id === 'music' ? (this.music ? 'Parar' : 'Música') : pt ? (pt.to ? 'Fechar' : 'Abrir') : best.label; this.cur = { id: best.id, icon: best.icon, label: lab, fn: best.fn }; } else this.cur = null;
    if (this.tv && this.mats.tvOn.map) this.mats.tvOn.map.offset.x = (t * 0.05) % 1;
    if (this.jac) { const Mx = new THREE.Matrix4(); this.bubP.forEach((b, i) => { b.y += dt * (0.25 + (i % 4) * 0.08); if (b.y > 0.12) b.y = 0; Mx.makeTranslation(Math.cos(b.a + t * 0.6) * b.r, b.y, Math.sin(b.a + t * 0.6) * b.r); this.bubbles.setMatrixAt(i, Mx); }); this.bubbles.instanceMatrix.needsUpdate = true; this.jWater.position.y = 0.5 + Math.sin(t * 8) * 0.01; }
    const day = G.env ? 1 - clamp(G.env.night || 0, 0, 1) : 1; if (Math.abs(1 + 3.2 * (1 - day) - (this._nk || 0)) > 0.1) this._applyLights(); this.mats.sky.color.setScalar(0.25 + day * 0.75); this.mats.sea.color.setHex(this.M.neon ? 0x071a33 : 0x1f6f9a).multiplyScalar(0.3 + day * 0.7); if (this._topM) this._topM.color.setHex(this.M.neon ? 0x0b0620 : 0x4fa6e8).multiplyScalar(0.2 + day * 0.8);
  }
  _applyPart(p) { const e = p.v * p.v * (3 - 2 * p.v), a = p.max * e; if (p.k === 'ry') p.o.rotation.y = a; else if (p.k === 'x') p.o.position.x = p.b + a; }
  _light(z) { this.lights[z] = !this.lights[z]; this._applyLights(); this._sfx('click'); this.G.ui.toast((this.lights[z] ? '💡 Luzes acesas' : '🌙 Luzes apagadas') + ' · ' + { salon: 'salão e copa', aft: 'deque de popa', cab: 'cabines', bridge: 'ponte de comando' }[z], 1400); }
  _applyLights() { const m = this.mats; if (!m) return; const G = this.G, nk = 1 + 3.2 * clamp(G.env ? G.env.night || 0 : 0, 0, 1); this._nk = nk; for (const z of ZONES) { const on = this.lights[z]; m.zone[z].emissive.setHex(on ? 0x2e271d : 0x000000).multiplyScalar(nk); m.floor[z].emissive.setHex(on ? 0x3a3226 : 0x000000).multiplyScalar(nk); m.lamp[z].color.setHex(on ? 0xfff1d0 : 0x4a4a4a); } }
  _rest() { respawnFade(() => { this.G.ui.toast('😴 Um cochilo rápido na cabine… energia renovada! ✨', 2600); }); this.stats.uses.rest = (this.stats.uses.rest || 0) + 1; }
  use() { const c = this.cur; if (!c) return false; this.stats.uses[c.id] = (this.stats.uses[c.id] || 0) + 1; try { c.fn(); } catch (e) { console.warn('[i106]', e); } return true; }
  _sfx(kind) { const A = this.G.audio; try { if (!A || !A.ctx || A.muted) return; const c = A.ctx, t = c.currentTime, out = A.master || c.destination, o = c.createOscillator(), g = c.createGain(); o.type = kind === 'pour' ? 'triangle' : 'sine'; const f = { open: [320, 520], close: [420, 220], click: [900, 700], pour: [600, 1200] }[kind] || [500, 500]; o.frequency.setValueAtTime(f[0], t); o.frequency.exponentialRampToValueAtTime(f[1], t + 0.18); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.3); } catch (e) { } }
  _music() { // som ambiente do salão: acordes suaves gerados em código (sem arquivos)
    const A = this.G.audio; if (this.music) { clearInterval(this.music.iv); try { this.music.g.gain.setTargetAtTime(0.0001, A.ctx.currentTime, 0.2); } catch (e) { } this.music = null; return; }
    if (!A || !A.ctx) return; const c = A.ctx, g = c.createGain(); g.gain.value = A.muted ? 0 : 0.05; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; g.connect(lp); lp.connect(A.master || c.destination);
    const CH = [[261.6, 329.6, 392, 493.9], [220, 261.6, 329.6, 392], [174.6, 220, 261.6, 329.6], [196, 246.9, 293.7, 349.2]]; let k = 0;
    const play = () => { const t = c.currentTime; for (const f of CH[k % 4]) { const o = c.createOscillator(), e = c.createGain(); o.type = 'sine'; o.frequency.value = f; e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(0.5, t + 0.3); e.gain.exponentialRampToValueAtTime(0.0001, t + 2.3); o.connect(e); e.connect(g); o.start(t); o.stop(t + 2.4); } k++; };
    play(); this.music = { iv: setInterval(() => { if (!this.on) return; play(); }, 2400), g }; this.G.ui.toast('🎵 Som ambiente ligado', 1400);
  }
  // testes
  tp(x, z, h = 0) { this.px = x; this.pz = z; this.h = h; this.G.camYaw = h; this._camInit = true; this.room = null; }
  useId(id) { const it = this.inter.find(i => i.id === id); if (!it) return false; this.tp(it.x - Math.sin(this.h) * 0, it.z, Math.atan2(0, 1)); this.px = it.x; this.pz = it.z; this.cur = { id: it.id, icon: it.icon, label: it.label, fn: it.fn }; return this.use(); }
  info() { return { on: this.on, v: this.v ? this.v.spec.name : null, px: +this.px.toFixed(2), pz: +this.pz.toFixed(2), cur: this.cur ? this.cur.id : null, room: this.room ? this.room.n : null, parts: Object.fromEntries(Object.entries(this.parts).map(([k, p]) => [k, +p.v.toFixed(2)])), lights: this.lights, tv: this.tv, jac: this.jac, music: !!this.music, meshes: this.root.children.length, uses: this.stats.uses }; }
}
