// ACDM-103: roupa como "casca" com a mesma pele (skinning) do corpo glTF — acompanha qualquer pose sem vãos.
// Copia os triângulos do corpo nas regiões cobertas (pelos pesos dos ossos), afasta um pouco pela normal suave
// e liga ao mesmo esqueleto. Usado pelas calças do guarda-roupa (Ele, Marisol, heróis em roupa civil).
import * as THREE from 'three';
const RG = { Body: 'T', Hips: 'H', Abdomen: 'T', Torso: 'T', Shoulder: 'T', Neck: 'N', Head: 'X', UpperArm: 'UA', LowerArm: 'LA', Palm: 'P', MiddleHand: 'P', Fingers: 'P', Thumb1: 'P', Thumb2: 'P', UpperLeg: 'UL', LowerLeg: 'LL', Foot: 'F' };
const regionOf = (name) => { const n = String(name || '').replace(/[._]/g, '').replace(/(L|R)$/, ''); return RG[n] || 'X'; };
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
export function skinShell(model, set, off, mat, opt) {
  opt = opt || {}; if (set.includes('LL') && opt.cut == null) set = set.concat('F');
  const srcs = []; model.traverse(o => { if (o.isSkinnedMesh && o.visible && !o.userData.casca103) { const n = [].concat(o.material)[0].name; if ((opt.mats || (set.includes('T') ? ['Skin', 'Shirt', 'Pants'] : ['Skin', 'Pants'])).includes(n)) srcs.push(o); } });
  if (!srcs.length) return null;
  const key = (x, y, z) => Math.round(x * 2000) + ',' + Math.round(y * 2000) + ',' + Math.round(z * 2000);
  const acc = new Map(); let minY = Infinity, maxY = -Infinity;
  const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const info = srcs.map(o => {
    const g = o.geometry, p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    const idx = g.index ? Array.from(g.index.array) : Array.from({ length: p.count }, (_, i) => i);
    const reg = o.skeleton.bones.map(b => regionOf(b.name));
    const W = []; for (let i = 0; i < p.count; i++) { const w = {}; for (let k = 0; k < 4; k++) { const r = reg[si.getComponent(i, k)]; const v = sw.getComponent(i, k); if (v > 0) w[r] = (w[r] || 0) + v; } W.push(w); minY = Math.min(minY, p.getY(i)); maxY = Math.max(maxY, p.getY(i)); }
    for (let t = 0; t < idx.length; t += 3) {
      va.fromBufferAttribute(p, idx[t]); vb.fromBufferAttribute(p, idx[t + 1]); vc.fromBufferAttribute(p, idx[t + 2]);
      const n = e1.subVectors(vb, va).cross(e2.subVectors(vc, va));
      for (const v of [va, vb, vc]) { const k = key(v.x, v.y, v.z); const a = acc.get(k) || acc.set(k, [0, 0, 0]).get(k); a[0] += n.x; a[1] += n.y; a[2] += n.z; }
    }
    return { o, p, si, sw, idx, W };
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
  const cov = (w) => set.reduce((s, r) => s + (w[r] || 0), 0);
  const ref = info[0].o, bones = ref.skeleton.bones;
  const bIdx = (nm) => bones.findIndex(b => b.name.replace(/[._]/g, '') === nm);
  const avgY = (reg) => { let s = 0, n = 0; for (const I of info) for (let i = 0; i < I.p.count; i++) if ((I.W[i][reg] || 0) >= 0.9) { s += V(I.p, i); n++; } return n ? s / n : null; };
  const yUL = avgY('UL'), yLL = avgY('LL');
  const yKnee = yUL != null && yLL != null ? (yUL + yLL) / 2 : null, yHip = yKnee != null ? yUL + (yUL - yKnee) : null;
  const cut = opt.cut != null && yHip != null ? yHip - (yHip - yKnee) * opt.cut : null;
  const iULL = Math.max(0, bIdx('UpperLegL')), iULR = Math.max(0, bIdx('UpperLegR')), iHips = Math.max(0, bIdx('Hips'));
  let sideX = 1; { let s = 0, n = 0; for (const I of info) for (let i = 0; i < I.p.count; i++) for (let k = 0; k < 4; k++) if (I.si.getComponent(i, k) === iULL && I.sw.getComponent(i, k) > 0.9) { s += I.p.getX(i); n++; } if (n) sideX = Math.sign(s / n) || 1; }
  const cuffY = yLL != null && yKnee != null ? yLL - (yKnee - yLL) * 0.8 : null;
  const legW = (w) => (w.H || 0) + (w.UL || 0) + (w.LL || 0) + (w.F || 0);
  const lo = cut != null ? cut : (set.includes('F') ? cuffY : null);
  const tris = [];
  for (const I of info) for (let t = 0; t < I.idx.length; t += 3) {
    const ids = [I.idx[t], I.idx[t + 1], I.idx[t + 2]];
    if ((cov(I.W[ids[0]]) + cov(I.W[ids[1]]) + cov(I.W[ids[2]])) / 3 < 0.5) continue;
    const tri = ids.map(i => { const x = I.p.getX(i), y = I.p.getY(i), z = I.p.getZ(i); const a = acc.get(key(x, y, z)); const l = Math.hypot(a[0], a[1], a[2]) || 1;
      const flare = opt.flare && yKnee != null ? Math.max(0, (yKnee - V(I.p, i)) / (yKnee - minY || 1)) * opt.flare : 0;
      const w = new Map(); for (let k = 0; k < 4; k++) { const v = I.sw.getComponent(i, k); if (v > 0) { const b = I.si.getComponent(i, k); w.set(b, (w.get(b) || 0) + v); } }
      return { y0: V(I.p, i), p: [x + a[0] / l * (off + flare) * H, y + a[1] / l * off * H, z + a[2] / l * (off + flare) * H], n: [a[0] / l, a[1] / l, a[2] / l], w }; });
    for (const c of clipTris(tri, lo)) tris.push(c);
  }
  if (!tris.length) return null;
  const g = shellGeo(tris);
  g.computeBoundingSphere();
  const m = new THREE.SkinnedMesh(g, mat); m.name = 'casca103'; m.frustumCulled = false; m.castShadow = true;
  m.position.copy(ref.position); m.quaternion.copy(ref.quaternion); m.scale.copy(ref.scale);
  m.userData.casca103 = true; m.userData.noLote98 = true;
  ref.parent.add(m); m.bind(ref.skeleton, ref.bindMatrix);
  return m;
}
