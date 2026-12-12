// t490: vida na calçada da orla — mesinhas e cadeiras na frente das lojas (Ocean Drive), gente sentada tomando algo e gente
// passeando. Quando um carro chega perto, os figurantes CORREM para longe (ninguém se machuca) e as mesas/cadeiras quebram pelo
// sistema que já existe (src/breakables.js: voam, capotam e voltam ~45 s depois). Carregado só depois do Play (hub t483.js).
import * as THREE from 'three';
import { ESTAB } from './estab.js';
import { LOJAS } from './boutique.js';
import { surfaceY } from './world.js';
import { partGeos, poseFor, bodyMat } from './people.js';

export const CALC = { x: 291.3, step: 7, walkX: [291.9, 292.6], cols: [0xffffff, 0x2ab3b8, 0xff7f6e, 0xffd166, 0x3a2a1e], seatP: 0.45, walkers: 10 };
const SKIN = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac, 0x6b3e26], HAIR = [0x1a1110, 0x3b2314, 0x6a4e2a, 0xd8b26e, 0x111111], CLOTH = [0xf8f6f0, 0x23395b, 0x0e6b5c, 0xe9dcc0, 0x8ecae6, 0xff7f6e, 0xf7a8c4, 0xffd166];
function boxes(list) { const pos = [], nor = []; for (const [x0, y0, z0, x1, y1, z1] of list) { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).toNonIndexed(); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); g.dispose(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.computeBoundingSphere(); return g; }
function merge(gs) { const pos = [], nor = []; for (const g0 of gs) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.computeBoundingSphere(); return g; }
const R = (k) => { const x = Math.sin(k * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };

export class Calcada489 {
  constructor(G) {
    this.G = G; this.flees = 0; this.tables = []; this.chairs = [];
    const shops = ESTAB.shops.map(s => ({ z0: s.z0, z1: s.z1, door: (s.z0 + s.z1) / 2 })).concat(LOJAS.shops.map(s => ({ z0: s.z0, z1: s.z1, door: s.door || (s.z0 + s.z1) / 2 })));
    const avoid = (ESTAB.avoid || []).map(a => a[1]);
    for (const s of shops) for (let z = s.z0 + 2.6; z < s.z1 - 2.4; z += CALC.step) { if (Math.abs(z - s.door) < 4.4 || avoid.some(a => Math.abs(z - a) < 4)) continue; this.tables.push({ x: CALC.x, z, y: surfaceY(CALC.x, z) }); }
    for (const t of this.tables) for (const sg of [-1, 1]) this.chairs.push({ x: t.x, z: t.z + sg * 0.85, y: t.y, r: Math.atan2(0, -sg) });
    this.zMin = Math.min(...this.tables.map(t => t.z)) - 6; this.zMax = Math.max(...this.tables.map(t => t.z)) + 6;
    const g = this.g = new THREE.Group(); G.scene.add(g);
    const cyl = (rt, rb, h, y, s = 12) => new THREE.CylinderGeometry(rt, rb, h, s).translate(0, y, 0);
    const tg = merge([cyl(0.42, 0.42, 0.04, 0.74, 16), cyl(0.035, 0.035, 0.72, 0.37, 6), cyl(0.26, 0.26, 0.03, 0.015, 12)]);
    const cg = boxes([[-0.2, 0.44, -0.2, 0.2, 0.48, 0.2], [-0.2, 0.48, 0.17, 0.2, 0.9, 0.2], [-0.19, 0, -0.19, -0.16, 0.44, -0.16], [0.16, 0, -0.19, 0.19, 0.44, -0.16], [-0.19, 0, 0.16, -0.16, 0.44, 0.19], [0.16, 0, 0.16, 0.19, 0.44, 0.19]]);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.15 });
    const tm = new THREE.InstancedMesh(tg, mat, this.tables.length), cm = new THREE.InstancedMesh(cg, mat, this.chairs.length); tm.castShadow = cm.castShadow = true; g.add(tm, cm);
    const M = new THREE.Matrix4(), col = new THREE.Color();
    this.tables.forEach((t, i) => { M.makeRotationY(0).setPosition(t.x, t.y, t.z); tm.setMatrixAt(i, M); tm.setColorAt(i, col.set(0xf4f1ea)); });
    this.chairs.forEach((c, i) => { M.makeRotationY(c.r).setPosition(c.x, c.y, c.z); cm.setMatrixAt(i, M); cm.setColorAt(i, col.set(CALC.cols[Math.floor(i / 2) % CALC.cols.length])); });
    // entra no sistema de quebra que já existe (mesmo formato das mesinhas de café da cidade)
    this.S = { tables: { mesh: tm, list: this.tables.map((t, i) => Object.assign(t, { i, ry: 0, kind: 'mesa' })) }, chairs: { mesh: cm, list: this.chairs.map((c, i) => Object.assign(c, { i, ry: c.r, kind: 'cadeira' })) } };
    const B = G.breaks; if (B && B.reg) for (const S of [this.S.tables, this.S.chairs]) for (const p of S.list) { p.src = S; p.m = new THREE.Matrix4(); S.mesh.getMatrixAt(p.i, p.m); p.r = p.kind === 'mesa' ? 0.45 : 0.3; p.mass = p.kind === 'mesa' ? 0.975 : 0.99; p.col = new THREE.Color(1, 1, 1); if (S.mesh.instanceColor) S.mesh.getColorAt(p.i, p.col); B.reg(p); B.cafe && B.cafe.push(p); }
    this.registered = !!(B && B.reg);
    // figurantes: sentados (alguns) + passeando pela calçada
    const npcs = this.npcs = [];
    this.chairs.forEach((c, i) => { if (R(i + 3) < CALC.seatP) npcs.push({ seat: c, hx: c.x, hz: c.z, x: c.x, z: c.z, h: c.r + Math.PI, mode: 'sit', ph: R(i) * 6, man: R(i + 7) < 0.5, flee: 0 }); });
    for (let k = 0; k < CALC.walkers; k++) { const z = this.zMin + R(k + 90) * (this.zMax - this.zMin); npcs.push({ walk: true, x: CALC.walkX[k % 2], z, hx: CALC.walkX[k % 2], hz: z, dir: R(k + 40) < 0.5 ? 1 : -1, h: 0, mode: 'walk', ph: R(k + 11) * 6, man: R(k + 17) < 0.5, flee: 0 }); }
    const GG = partGeos(), bm = bodyMat(0.78), n = npcs.length; const mk = (geo, cnt) => { const im = new THREE.InstancedMesh(geo, bm, cnt); im.castShadow = true; im.frustumCulled = false; g.add(im); return im; };
    const P = this.parts = { torso: mk(GG.torso, n), head: mk(GG.head, n), hair: mk(GG.hair, n), legs: mk(GG.leg, n * 2), arms: mk(GG.arm, n * 2) };
    npcs.forEach((p, i) => { const sk = SKIN[Math.floor(R(i + 50) * SKIN.length)]; P.torso.setColorAt(i, col.set(CLOTH[Math.floor(R(i + 60) * CLOTH.length)])); P.head.setColorAt(i, col.set(sk)); P.hair.setColorAt(i, col.set(HAIR[Math.floor(R(i + 80) * HAIR.length)])); const pants = CLOTH[Math.floor(R(i + 70) * CLOTH.length)]; for (const k of [0, 1]) { P.legs.setColorAt(i * 2 + k, col.set(pants)); P.arms.setColorAt(i * 2 + k, col.set(sk)); } p.scale = (p.man ? 1 : 0.94) + R(i + 90) * 0.08; p.sty = R(i + 33); });
    this._m = new THREE.Matrix4(); this._b = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3(); this._w = new THREE.Matrix4().makeScale(1.16, 1, 1.1); this._up = new THREE.Vector3(0, 1, 0);
  }
  cars() { // carros que assustam: o do jogador + o trânsito (se houver), com velocidade
    const G = this.G, out = []; const pv = G.player && G.player.vehicle; if (pv) out.push(pv);
    const T = G.traffic; const list = T && (T.cars || T.list); if (Array.isArray(list)) for (const c of list) if (c && Math.abs((c.x || 0) - CALC.x) < 25) out.push(c);
    return out;
  }
  update(dt, t, camera) {
    const cx = camera.position.x, cz = camera.position.z; const near = Math.abs(cx - CALC.x) < 170 && cz > this.zMin - 170 && cz < this.zMax + 170; this.g.visible = near; if (!near) return;
    dt = Math.min(dt, 0.1); const cars = this.cars().filter(c => c.x < CALC.x + 3.4 && c.x > CALC.x - 6); // só carro EM CIMA da calçada (ou subindo nela) assusta; o trânsito normal da avenida não
    const anim = Math.abs(cx - CALC.x) < 90 && cz > this.zMin - 90 && cz < this.zMax + 90;
    for (const p of this.npcs) {
      let thr = null, td = 1e9; for (const c of cars) { const sp = Math.hypot(c.vx || 0, c.vz || 0) || Math.abs(c.speed || 0); const d = Math.hypot(c.x - p.x, c.z - p.z); if (sp > 2.5 && d < 11 && d < td) { td = d; thr = c; } }
      if (thr) { // corre para longe do carro (desvia; nunca é atingido)
        if (!p.flee) this.flees++; p.flee = 2.5; let ax = p.x - thr.x, az = p.z - thr.z; const l = Math.hypot(ax, az) || 1; ax /= l; az /= l;
        const sp = td < 3 ? 9 : 6.2; p.x += ax * sp * dt; p.z += az * sp * dt; p.x = Math.min(306, Math.max(289.6, p.x)); p.h = Math.atan2(ax, az); p.mode = 'run';
        if (Math.hypot(thr.x - p.x, thr.z - p.z) < 2.2) { p.x = thr.x + ax * 2.4; p.z = thr.z + az * 2.4; p.mode = 'dodge'; }
      } else if (p.flee > 0) { p.flee -= dt; p.mode = 'idle'; }
      else { // volta para o lugar (sentar de novo, se a cadeira estiver inteira) ou continua o passeio
        if (p.walk) { const tx = p.hx; p.z += p.dir * 1.25 * dt; p.x += (tx - p.x) * Math.min(1, dt * 2); if (p.z > this.zMax) p.dir = -1; if (p.z < this.zMin) p.dir = 1; p.h = p.dir > 0 ? 0 : Math.PI; p.mode = 'walk'; }
        else { const dx = p.hx - p.x, dz = p.hz - p.z, d = Math.hypot(dx, dz); const down = p.seat.down;
          if (d > 0.15) { const v = Math.min(d, 1.4 * dt); p.x += dx / d * v; p.z += dz / d * v; p.h = Math.atan2(dx, dz); p.mode = 'walk'; }
          else { p.x = p.hx; p.z = p.hz; p.h = p.seat.r + Math.PI; p.mode = down ? 'chat' : 'sit'; } }
      }
    }
    if (anim) this.pose(t);
  }
  pose(t) {
    const P = this.parts, M = this._m, B = this._b, Q = this._q, V = this._v, S = this._s, up = this._up;
    this.npcs.forEach((p, i) => { const run = p.mode === 'run', walk = p.mode === 'walk'; const ps = (run || walk) ? poseFor('walk', t * (run ? 13 : 7) + p.ph, run ? 1 : 0.55, 0, p.sty) : poseFor(p.mode === 'idle' ? 'x' : p.mode, t + p.ph, 0, 0, p.sty);
      const y = (p.seat ? p.seat.y : surfaceY(p.x, p.z)) + 0.03 + ps.yOff + (p.mode === 'sit' ? 0.02 : 0);
      Q.setFromAxisAngle(up, p.h); V.set(p.x, y, p.z); S.setScalar(p.scale); B.compose(V, Q, S); if (ps.lean) B.multiply(M.makeRotationX(ps.lean));
      P.torso.setMatrixAt(i, p.man ? M.multiplyMatrices(B, this._w) : B); P.head.setMatrixAt(i, B); P.hair.setMatrixAt(i, B);
      for (const [k, sx, a] of [[0, -0.1, ps.legL], [1, 0.1, ps.legR]]) { M.makeRotationX(a).setPosition(sx, 0.93, 0); P.legs.setMatrixAt(i * 2 + k, M.premultiply(B)); }
      const aw = p.man ? 0.305 : 0.27; for (const [k, sx, a] of [[0, -aw, ps.armL], [1, aw, ps.armR]]) { M.makeRotationX(a).setPosition(sx, 1.49, 0); P.arms.setMatrixAt(i * 2 + k, M.premultiply(B)); } });
    for (const k of Object.keys(P)) { P[k].instanceMatrix.needsUpdate = true; if (P[k].instanceColor) P[k].instanceColor.needsUpdate = true; }
  }
}
