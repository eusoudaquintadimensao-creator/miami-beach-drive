// t504: orla com mais vida — anéis de neon nas palmeiras da praia (tronco e copa), filetes de neon nas quinas dos prédios
// da orla, e cadeiras de praia com guarda-sóis na areia. Tudo instanciado (5 malhas no total), brilha mais à noite, some longe.
// As palmeiras que o carro quebra (cidade499) apagam o neon junto e acendem de novo quando voltam. Carregado depois do Play.
import * as THREE from 'three';
import { DECO, BEACH, BOXES, inKeep, onPier, isRoad, surfaceY, WATER_Y } from './world.js';

export const ORLA = { neon: [0x29f0ff, 0xff3fa8, 0xffc23d, 0x7cff6b], umb: [0xff5a5f, 0x2bb3ff, 0xffd23f, 0x2fd18a, 0xff8fc0, 0xffffff], chair: [0xffffff, 0x2bb3ff, 0xff7a59, 0xffd23f] }; // (o Neon Distrito troca só este bloco)
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export class Orla504 {
  constructor(G) { this.G = G; this.built = false; this.meshes = []; this.rings = 0; this.strips = 0; this.chairs = 0; this.umbs = 0; this.t = 0; }
  build(C) {
    this.built = true; const G = this.G, g = this.g = new THREE.Group(); g.name = 'orla504'; G.scene.add(g); const r = rng(504);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    // ---- neon nas palmeiras da praia: 2 anéis por palmeira (tronco a ~2,4 m e embaixo da copa)
    const palms = this.palms = (C && C.inst || []).filter(it => it.sp === 'palm' && it.x > 322 && it.x < 392);
    const nm = this.neonM = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    if (palms.length) { const ring = new THREE.TorusGeometry(0.34, 0.05, 5, 12).rotateX(Math.PI / 2); const im = this.ringIM = new THREE.InstancedMesh(ring, nm, palms.length * 2); im.name = 'neonPalmeira504';
      palms.forEach((it, i) => { const p = new THREE.Vector3(), qq = new THREE.Quaternion(), sc = new THREE.Vector3(); it.m.decompose(p, qq, sc); const c = ORLA.neon[i % ORLA.neon.length];
        for (let k = 0; k < 2; k++) { const y = k ? 6.55 * sc.y : 2.4 * sc.y, rr = k ? 0.75 : 1.0; v.set(p.x, p.y + y, p.z); s.set(sc.x * rr, sc.y, sc.z * rr); m4.compose(v, q.identity(), s); im.setMatrixAt(i * 2 + k, m4); im.setColorAt(i * 2 + k, col.set(k ? ORLA.neon[(i + 1) % ORLA.neon.length] : c)); }
        it._ring = i; });
      this.ringM = palms.map((it, i) => [0, 1].map(k => { const o = new THREE.Matrix4(); im.getMatrixAt(i * 2 + k, o); return o; }));
      im.computeBoundingSphere(); g.add(im); this.meshes.push(im); this.rings = palms.length * 2; }
    // ---- filetes de neon nas quinas e no alto da frente de alguns prédios da orla (1 a cada 2)
    const fr = (DECO || []).filter(b => Math.abs(b.ry - Math.PI / 2) < 0.01 && b.cx + b.d / 2 > 280 && b.cx < 320 && b.h > 7).sort((a, b) => a.cz - b.cz).filter((b, i) => i % 2 === 0);
    if (fr.length) { const bx = new THREE.BoxGeometry(1, 1, 1); const im = new THREE.InstancedMesh(bx, nm, fr.length * 4); im.name = 'neonPredio504'; let n = 0;
      fr.forEach((b, i) => { const x = b.cx + b.d / 2 + 0.12, zA = b.cz + b.w / 2 - 0.1, zB = b.cz - b.w / 2 + 0.1, c = ORLA.neon[(i * 2 + 1) % ORLA.neon.length], c2 = ORLA.neon[(i * 2 + 2) % ORLA.neon.length];
        const put = (cx, cy, cz, sx, sy, sz, cc) => { v.set(cx, cy, cz); s.set(sx, sy, sz); m4.compose(v, q.identity(), s); im.setMatrixAt(n, m4); im.setColorAt(n, col.set(cc)); n++; };
        put(x, (3.4 + b.h) / 2, zA, 0.16, b.h - 3.4, 0.16, c); put(x, (3.4 + b.h) / 2, zB, 0.16, b.h - 3.4, 0.16, c); put(x, b.h - 0.35, b.cz, 0.14, 0.14, b.w - 0.2, c2); put(x, 3.45, b.cz, 0.12, 0.12, b.w - 0.2, c2); });
      im.count = n; im.computeBoundingSphere(); g.add(im); this.meshes.push(im); this.strips = n; this.neonB = fr.length; }
    // ---- cadeiras de praia e guarda-sóis (grupos de 1 guarda-sol + 2 espreguiçadeiras) na areia, longe do que já existe
    const pts = []; for (const u of BEACH.umbrellas || []) pts.push([u.x ?? u[0], u.z ?? u[1]]); const ok = (x, z) => { if (surfaceY(x, z) < WATER_Y + 0.25 || inKeep(x, z, 2) || onPier(x, z) || isRoad(x, z)) return false;
      for (const c of BEACH.courts || []) if (Math.abs(x - c.x) < c.hw + 3 && Math.abs(z - c.z) < c.hl + 3) return false; for (const b of BOXES) if (!b.boatOnly && x > b.x0 - 3 && x < b.x1 + 3 && z > b.z0 - 3 && z < b.z1 + 3) return false;
      for (const p of pts) if (Math.abs(p[0] - x) < 4.5 && Math.abs(p[1] - z) < 4.5) return false; for (const it of palms) if (Math.abs(it.x - x) < 2.6 && Math.abs(it.z - z) < 2.6) return false; return true; };
    const sets = []; for (let z = -600; z < 600; z += 9) for (let x = 350; x < 384; x += 9) { const jx = x + (r() - 0.5) * 4, jz = z + (r() - 0.5) * 4; if (r() < 0.42 && ok(jx, jz)) { sets.push([jx, jz]); pts.push([jx, jz]); } }
    const cap = (G.Q || {}).level === 'low' ? 110 : 170; sets.length = Math.min(sets.length, cap);
    if (sets.length) {
      const pole = new THREE.CylinderGeometry(0.035, 0.035, 2.3, 5).translate(0, 1.15, 0), canopy = new THREE.ConeGeometry(1.35, 0.55, 8, 1, true).translate(0, 2.35, 0);
      const chairG = (() => { const parts = [new THREE.BoxGeometry(0.62, 0.06, 1.25).translate(0, 0.32, 0.15), new THREE.BoxGeometry(0.62, 0.06, 0.62).rotateX(-0.9).translate(0, 0.52, -0.62)]; for (const [a, b] of [[-0.27, 0.6], [0.27, 0.6], [-0.27, -0.3], [0.27, -0.3]]) parts.push(new THREE.BoxGeometry(0.05, 0.3, 0.05).translate(a, 0.15, b));
        const pos = [], nor = [], idx = []; let o = 0; for (const p of parts) { const gg = p.toNonIndexed(); pos.push(...gg.attributes.position.array); nor.push(...gg.attributes.normal.array); } const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return out; })();
      const pm = new THREE.MeshLambertMaterial({ color: 0xf4f4f4 }), cm = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), chm = new THREE.MeshLambertMaterial({ color: 0xffffff });
      const P = new THREE.InstancedMesh(pole, pm, sets.length), U = new THREE.InstancedMesh(canopy, cm, sets.length), CH = new THREE.InstancedMesh(chairG, chm, sets.length * 2); P.name = 'guardaSol504'; U.name = 'guardaSol504'; CH.name = 'cadeira504';
      sets.forEach(([x, z], i) => { const y = surfaceY(x, z) - 0.05, a = r() * 6.28, tilt = (r() - 0.5) * 0.12; q.setFromEuler(new THREE.Euler(tilt, a, 0)); v.set(x, y, z); s.set(1, 1, 1); m4.compose(v, q, s); P.setMatrixAt(i, m4); U.setMatrixAt(i, m4); U.setColorAt(i, col.set(ORLA.umb[Math.floor(r() * ORLA.umb.length)]));
        const face = -Math.PI / 2 + (r() - 0.5) * 0.6, cc = ORLA.chair[Math.floor(r() * ORLA.chair.length)]; for (let k = 0; k < 2; k++) { const off = k ? 0.55 : -0.55; const cx = x + Math.cos(face) * 0.6 + Math.sin(face + Math.PI / 2) * off, cz = z - Math.sin(face) * 0.6 + Math.cos(face + Math.PI / 2) * off; q.setFromAxisAngle(up, face + Math.PI / 2); v.set(cx, surfaceY(cx, cz) - 0.03, cz); m4.compose(v, q, s); CH.setMatrixAt(i * 2 + k, m4); CH.setColorAt(i * 2 + k, col.set(cc)); } });
      for (const m of [P, U, CH]) { m.computeBoundingSphere(); g.add(m); this.meshes.push(m); } this.umbs = sets.length; this.chairs = sets.length * 2; this.sets = sets;
    }
  }
  update(dt, t, camera) {
    const G = this.G; if (!G.started) return; this.t += dt;
    if (!this.built) { const C = G.nov && G.nov.get && G.nov.get('cidade'); const now = performance.now(); if (!this.t0) this.t0 = now; if (((C && C.built) || now - this.t0 > 15000) && (!G._tryBuild || G._tryBuild())) this.build(C); return; }
    const night = (G.env && G.env.night) || 0; this.neonM.color.setScalar(0.55 + 1.6 * night);
    const vis = camera.position.x > 120 && Math.abs(camera.position.z) < 900; for (const m of this.meshes) m.visible = vis;
    this._ck = (this._ck || 0) + dt; if (this._ck > 0.5 && this.ringIM) { this._ck = 0; let ch = false; const Z = this._Z || (this._Z = new THREE.Matrix4().makeScale(0, 0, 0)); // palmeira quebrada apaga o neon
      this.palms.forEach((it, i) => { const off = !!it.down; if (it._off !== off) { it._off = off; ch = true; for (let k = 0; k < 2; k++) this.ringIM.setMatrixAt(i * 2 + k, off ? Z : this.ringM[i][k]); } }); if (ch) this.ringIM.instanceMatrix.needsUpdate = true; }
  }
  info() { return { built: this.built, aneis: this.rings, filetes: this.strips, predios: this.neonB || 0, guardaSois: this.umbs, cadeiras: this.chairs, malhas: this.meshes.length }; }
}
