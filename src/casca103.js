// ACDM-103: roupa como "casca" com a mesma pele (skinning) do corpo glTF — acompanha qualquer pose sem vãos.
// Copia os triângulos do corpo nas regiões cobertas (pelos pesos dos ossos), afasta um pouco pela normal suave
// e liga ao mesmo esqueleto. Usado pelas calças do guarda-roupa (Ele, Marisol, heróis em roupa civil).
import * as THREE from 'three';
const RG = { Body: 'T', Hips: 'H', Abdomen: 'T', Torso: 'T', Shoulder: 'T', Neck: 'N', Head: 'X', UpperArm: 'UA', LowerArm: 'LA', Palm: 'P', MiddleHand: 'P', Fingers: 'P', Thumb1: 'P', Thumb2: 'P', UpperLeg: 'UL', LowerLeg: 'LL', Foot: 'F' };
const regionOf = (name) => { const n = String(name || '').replace(/[._]/g, '').replace(/(L|R)$/, ''); return RG[n] || 'X'; };
export function skinShell(model, set, off, mat, opt) {
  opt = opt || {};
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
  const H = (maxY - minY) || 1;
  const cov = (w) => set.reduce((s, r) => s + (w[r] || 0), 0);
  const ref = info[0].o, bones = ref.skeleton.bones;
  const bIdx = (nm) => bones.findIndex(b => b.name.replace(/[._]/g, '') === nm);
  const avgY = (reg) => { let s = 0, n = 0; for (const I of info) for (let i = 0; i < I.p.count; i++) if ((I.W[i][reg] || 0) >= 0.9) { s += I.p.getY(i); n++; } return n ? s / n : null; };
  const yUL = avgY('UL'), yLL = avgY('LL');
  const yKnee = yUL != null && yLL != null ? (yUL + yLL) / 2 : null, yHip = yKnee != null ? yUL + (yUL - yKnee) : null;
  const cut = opt.cut != null && yHip != null ? yHip - (yHip - yKnee) * opt.cut : null;
  const iULL = Math.max(0, bIdx('UpperLegL')), iULR = Math.max(0, bIdx('UpperLegR')), iHips = Math.max(0, bIdx('Hips'));
  let sideX = 1; { let s = 0, n = 0; for (const I of info) for (let i = 0; i < I.p.count; i++) for (let k = 0; k < 4; k++) if (I.si.getComponent(i, k) === iULL && I.sw.getComponent(i, k) > 0.9) { s += I.p.getX(i); n++; } if (n) sideX = Math.sign(s / n) || 1; }
  const legW = (w) => (w.H || 0) + (w.UL || 0) + (w.LL || 0) + (w.F || 0);
  const pos = [], nor = [], sI = [], sW = [];
  for (const I of info) for (let t = 0; t < I.idx.length; t += 3) {
    const tri = [I.idx[t], I.idx[t + 1], I.idx[t + 2]];
    if ((cov(I.W[tri[0]]) + cov(I.W[tri[1]]) + cov(I.W[tri[2]])) / 3 < 0.5) continue;
    if (cut != null && tri.every(i => legW(I.W[i]) >= 0.5 && I.p.getY(i) < cut)) continue;
    for (const i of tri) {
      const x = I.p.getX(i), y0 = I.p.getY(i), z = I.p.getZ(i); let y = y0, lift = false;
      if (cut != null && y < cut && legW(I.W[i]) >= 0.5) { y = cut; lift = true; }
      const a = acc.get(key(x, y0, z)); const l = Math.hypot(a[0], a[1], a[2]) || 1; const flare = opt.flare && !lift ? Math.max(0, (yKnee - y0) / (yKnee - minY || 1)) * opt.flare : 0;
      pos.push(x + a[0] / l * (off + flare) * H, y + a[1] / l * off * H, z + a[2] / l * (off + flare) * H); nor.push(a[0] / l, a[1] / l, a[2] / l);
      if (!lift) for (let k = 0; k < 4; k++) { sI.push(I.si.getComponent(i, k)); sW.push(I.sw.getComponent(i, k)); }
      else if (opt.hemHips) { sI.push(iHips, 0, 0, 0); sW.push(1, 0, 0, 0); }
      else { sI.push(x * sideX >= 0 ? iULL : iULR, 0, 0, 0); sW.push(1, 0, 0, 0); }
    }
  }
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(sI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sW, 4));
  g.computeBoundingSphere();
  const m = new THREE.SkinnedMesh(g, mat); m.name = 'casca103'; m.frustumCulled = false; m.castShadow = true;
  m.position.copy(ref.position); m.quaternion.copy(ref.quaternion); m.scale.copy(ref.scale);
  m.userData.casca103 = true; m.userData.noLote98 = true;
  ref.parent.add(m); m.bind(ref.skeleton, ref.bindMatrix);
  return m;
}
