// t585: NPCs 3D variados com qualidade de avatar jogável. Carregado só depois do Play pelo hub t483.js (0 KB inicial).
// Eleva o visual dos figurantes que já existem (multidão da cidade, calçada da orla, praia, encontros de carros, lojas e
// atividades da orla) para corpos 3D articulados: cabeça esculpida com rosto (olhos com íris, sobrancelhas, nariz, boca,
// orelhas), pescoço, 8 penteados, tronco modelado, ombros, braço + antebraço com cotovelo, mão, quadril, coxa + canela com
// joelho, calçados e acessórios (óculos, boné, chapéu, mochila, bolsa, barba). 16 arquétipos (8 masculinos, 8 femininos),
// biotipos magro/médio/forte/baixo/alto. A lógica (posição, rumo, rotinas, fuga de carros, falas) continua sendo a dos
// sistemas originais: este módulo só LÊ as matrizes/cores das peças antigas e desenha o corpo novo no mesmo lugar.
// Sem colisores, sem innerHTML, sem rede.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------------------------------------------------------------- utilidades de geometria
const _tint = (g, fn) => { const P = g.attributes.position, n = P.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const v = fn(P.getX(i), P.getY(i), P.getZ(i)); c[i * 3] = v[0]; c[i * 3 + 1] = v[1]; c[i * 3 + 2] = v[2]; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
const F = (k) => () => k;
const _deform = (g, fn) => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const v = fn(P.getX(i), P.getY(i), P.getZ(i)); P.setXYZ(i, v[0], v[1], v[2]); } g.computeVertexNormals(); return g; };
const _merge = (L) => { const M = mergeGeometries(L.map(x => { const g = x.index ? x.toNonIndexed() : x; g.deleteAttribute('uv'); if (!g.attributes.color) _tint(g, F([1, 1, 1])); return g; })); for (const x of L) x.dispose(); return M; };
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (a, b) => { const x = Math.sin((a + 1) * 12.9898 + (b + 1) * 78.233) * 43758.5453; return x - Math.floor(x); };

// ---------------------------------------------------------------- arquétipos
// sex: m/f · body: magro | medio | forte · h: baixo | medio | alto · top: camiseta, regata, camisa, estampada, jaqueta, moletom,
// vestido, cropped · bottom: calca, bermuda, shorts, saia, vestido, legging · hair: curto, degrade, black, longo, rabo, coque,
// cacheado, chanel · acc: oculos, bone, chapeu, mochila, bolsa, barba
export const ARCHETYPES = [
  { id: 'praia-resort-m', nome: 'Homem praia/resort (camisa estampada)', sex: 'm', body: 'medio', h: 'medio', top: 'estampada', bottom: 'bermuda', hair: 'curto', acc: ['oculos'], shoe: 'chinelo' },
  { id: 'praia-resort-f', nome: 'Mulher praia/resort (vestido leve)', sex: 'f', body: 'magro', h: 'medio', top: 'vestido', bottom: 'vestido', hair: 'longo', acc: ['chapeu', 'oculos'], shoe: 'sandalia' },
  { id: 'streetwear-m', nome: 'Homem streetwear (moletom e boné)', sex: 'm', body: 'medio', h: 'alto', top: 'moletom', bottom: 'calca', hair: 'degrade', acc: ['bone'], shoe: 'tenis' },
  { id: 'streetwear-f', nome: 'Mulher streetwear (cropped e mochila)', sex: 'f', body: 'magro', h: 'baixo', top: 'cropped', bottom: 'calca', hair: 'rabo', acc: ['mochila'], shoe: 'tenis' },
  { id: 'corredor-m', nome: 'Homem esportivo/corrida (regata)', sex: 'm', body: 'forte', h: 'alto', top: 'regata', bottom: 'shorts', hair: 'curto', acc: [], shoe: 'tenis' },
  { id: 'corredora-f', nome: 'Mulher esportiva/corrida (legging)', sex: 'f', body: 'magro', h: 'medio', top: 'regata', bottom: 'legging', hair: 'rabo', acc: ['bone'], shoe: 'tenis' },
  { id: 'elegante-m', nome: 'Homem casual elegante (camisa)', sex: 'm', body: 'medio', h: 'alto', top: 'camisa', bottom: 'calca', hair: 'curto', acc: ['barba'], shoe: 'sapato' },
  { id: 'elegante-f', nome: 'Mulher casual elegante (vestido midi)', sex: 'f', body: 'medio', h: 'alto', top: 'vestido', bottom: 'vestido', hair: 'chanel', acc: ['bolsa', 'oculos'], shoe: 'sandalia' },
  { id: 'jaqueta-m', nome: 'Homem de jaqueta urbana', sex: 'm', body: 'forte', h: 'medio', top: 'jaqueta', bottom: 'calca', hair: 'black', acc: [], shoe: 'tenis' },
  { id: 'jaqueta-f', nome: 'Mulher de jaqueta urbana', sex: 'f', body: 'medio', h: 'medio', top: 'jaqueta', bottom: 'calca', hair: 'cacheado', acc: ['bolsa'], shoe: 'tenis' },
  { id: 'turista-m', nome: 'Turista (chapéu de palha e mochila)', sex: 'm', body: 'cheio', h: 'baixo', top: 'estampada', bottom: 'bermuda', hair: 'curto', acc: ['chapeu', 'mochila'], shoe: 'sandalia' },
  { id: 'turista-f', nome: 'Turista (saia e chapéu)', sex: 'f', body: 'cheio', h: 'baixo', top: 'camiseta', bottom: 'saia', hair: 'coque', acc: ['chapeu', 'bolsa'], shoe: 'sandalia' },
  { id: 'surfista-m', nome: 'Surfista (regata e bermuda)', sex: 'm', body: 'forte', h: 'medio', top: 'regata', bottom: 'bermuda', hair: 'longo', acc: [], shoe: 'chinelo' },
  { id: 'patinadora-f', nome: 'Mulher casual (camiseta e shorts)', sex: 'f', body: 'forte', h: 'medio', top: 'camiseta', bottom: 'shorts', hair: 'black', acc: ['oculos'], shoe: 'tenis' },
  { id: 'aposentado-m', nome: 'Senhor de camisa polo', sex: 'm', body: 'cheio', h: 'medio', top: 'camisa', bottom: 'calca', hair: 'curto', acc: ['chapeu', 'barba'], shoe: 'sapato', grisalho: true },
  { id: 'senhora-f', nome: 'Senhora de blusa e saia', sex: 'f', body: 'cheio', h: 'baixo', top: 'camisa', bottom: 'saia', hair: 'coque', acc: ['bolsa'], shoe: 'sapato', grisalho: true },
];
const SKINS = [0xf6d3b3, 0xe8b98c, 0xd29a6a, 0xb97a4e, 0x9a5f38, 0x7a4a2a, 0x5a341e, 0xf1c9a5];
const HAIRS = [0x1a1110, 0x3b2314, 0x6a4e2a, 0xd8b26e, 0x111111, 0x8a3b12, 0xa8552a, 0x4a3322];
const GREY = [0xbfbfbf, 0xe2e2e2, 0x9a9a9a, 0xd6d0c8];
const TOPS = {
  solara: [0xf8f6f0, 0xff7f6e, 0x9ee6c8, 0x8ecae6, 0xf7a8c4, 0x0e6b5c, 0xffd166, 0x2ab3b8, 0xffffff, 0x23395b, 0xf3dfc1, 0xff9f43, 0x6c5ce7, 0xe84393],
  neon: [0xf2efe8, 0xff2bd6, 0x29f0ff, 0x7d6cf0, 0x1a1a28, 0x0e6b5c, 0xf7a8c4, 0xffd166, 0xffffff, 0x23395b, 0xd6247f, 0x00b894, 0x111118, 0xff7675],
};
const BOTTOMS = [0x1c2541, 0xd9c7a3, 0xf5f2ea, 0x3a3f46, 0x24324a, 0x7a6f4f, 0x2f4f6f, 0x111111, 0xbfc3c9, 0x5a3a24];
const SHOES = { tenis: [0xffffff, 0x1d1d1d, 0xff5a5f, 0x2e86de, 0xf5f5f5], sapato: [0x3d2616, 0x111111, 0x6b4423], sandalia: [0x8d6e63, 0xd9b45a, 0xeeeeee], chinelo: [0x2e86de, 0xff6b6b, 0x222222, 0xffd166] };
const ACC_COL = [0x222222, 0xf4efe6, 0xd9b45a, 0x23395b, 0x8a3b12, 0x0e6b5c, 0xc0392b];

// ---------------------------------------------------------------- peças do corpo (espaço local da articulação)
let GEO = null;
function geos() {
  if (GEO) return GEO;
  const G = {};
  // quadril (do quadril até a cintura)
  const hips = new THREE.SphereGeometry(0.17, 14, 10); hips.scale(1.08, 0.72, 0.78); hips.translate(0, 0.97, 0);
  _deform(hips, (x, y, z) => [x, y, z]); _tint(hips, F([0.9, 0.9, 0.9])); G.hips = hips;
  // tronco: cintura → peito → ombros; leve volume do peito e das costas
  const torso = new THREE.CylinderGeometry(0.2, 0.165, 0.5, 18, 8, false); torso.translate(0, 1.27, 0);
  _deform(torso, (x, y, z) => {
    const t = (y - 1.02) / 0.5; // 0 cintura, 1 ombros
    const kx = 0.9 + 0.08 * Math.exp(-((t - 0.05) ** 2) / 0.02) + 0.2 * sm(0.35, 0.85, t) - 0.12 * sm(0.9, 1, t);
    const kz = 0.86 + 0.12 * sm(0.3, 0.75, t) + (z > 0 ? 0.07 * Math.exp(-((t - 0.62) ** 2) / 0.02) : 0.04 * Math.exp(-((t - 0.7) ** 2) / 0.03));
    return [x * kx, y, z * kz];
  });
  _tint(torso, (x, y, z) => { const t = (y - 1.02) / 0.5; const k = 0.9 + 0.1 * t - (z > 0 ? 0.04 * Math.exp(-((t - 0.45) ** 2) / 0.004) : 0); return [k, k, k]; });
  // ombros arredondados
  const sh = []; for (const sx of [-1, 1]) { const s = new THREE.SphereGeometry(0.08, 10, 8); s.scale(1, 0.9, 0.95); s.translate(sx * 0.205, 1.465, 0); sh.push(_tint(s, F([0.97, 0.97, 0.97]))); }
  // gola/pescoço da roupa
  const collar = new THREE.CylinderGeometry(0.07, 0.085, 0.05, 12); collar.translate(0, 1.525, 0); sh.push(_tint(collar, F([0.82, 0.82, 0.82])));
  G.torso = _merge([torso, ...sh]);
  // jaqueta: tronco um pouco maior, aberto na frente (faixa mais escura) e gola levantada
  const jk = new THREE.CylinderGeometry(0.222, 0.19, 0.54, 18, 6, false); jk.translate(0, 1.26, 0);
  _deform(jk, (x, y, z) => { const t = (y - 1.0) / 0.54; return [x * (0.92 + 0.18 * sm(0.4, 0.9, t)), y, z * (0.9 + 0.12 * sm(0.3, 0.8, t))]; });
  _tint(jk, (x, y, z) => { const open = z > 0 && Math.abs(x) < 0.035 ? 0.55 : 1; const k = open * (0.9 + 0.1 * (y - 1) / 0.5); return [k, k, k]; });
  const jc = new THREE.TorusGeometry(0.085, 0.022, 6, 14); jc.rotateX(Math.PI / 2); jc.translate(0, 1.535, -0.005);
  G.jacket = _merge([jk, _tint(jc, F([0.8, 0.8, 0.8]))]);
  // moletom: capuz caído nas costas
  const hood = new THREE.SphereGeometry(0.12, 12, 8, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.5); hood.scale(1.1, 0.8, 0.7); hood.translate(0, 1.47, -0.1);
  G.hoodie = _merge([G.jacket.clone(), _tint(hood, F([0.86, 0.86, 0.86]))]);
  // estampa: faixa de "folhas" claras no peito (camisa estampada de resort)
  // coxa: articulação no quadril (y=0.93)
  const thigh = new THREE.CapsuleGeometry(0.088, 0.32, 4, 12); thigh.translate(0, -0.21, 0);
  _deform(thigh, (x, y, z) => { const t = Math.min(1, Math.max(0, -y / 0.44)); const k = 1.1 - 0.22 * t; return [x * k, y, z * k]; });
  _tint(thigh, (x, y) => { const k = 0.92 + 0.08 * Math.min(1, -y / 0.4); return [k, k, k]; }); G.thigh = thigh;
  // canela: articulação no joelho (local), com panturrilha
  const shin = new THREE.CapsuleGeometry(0.066, 0.33, 4, 12); shin.translate(0, -0.22, 0);
  _deform(shin, (x, y, z) => { const t = Math.min(1, Math.max(0, -y / 0.45)); const k = 1.08 - 0.42 * t + (z < 0 ? 0.12 * Math.exp(-((t - 0.2) ** 2) / 0.02) : 0); return [x * k, y, z * k]; });
  _tint(shin, (x, y) => { const k = 1 - 0.06 * Math.min(1, -y / 0.45); return [k, k, k]; }); G.shin = shin;
  // saia / vestido (sai do quadril)
  const skirt = new THREE.CylinderGeometry(0.19, 0.33, 0.56, 18, 3, true); skirt.translate(0, 0.7, 0); _tint(skirt, (x, y) => { const k = 0.86 + 0.14 * (y - 0.42) / 0.56; return [k, k, k]; }); G.skirt = skirt;
  const dress = new THREE.CylinderGeometry(0.2, 0.36, 0.78, 18, 3, true); dress.translate(0, 0.6, 0); _tint(dress, (x, y) => { const k = 0.84 + 0.16 * (y - 0.21) / 0.78; return [k, k, k]; }); G.dress = dress;
  // calçados (presos na canela, tornozelo em y≈-0.45)
  const mkShoe = (len, hgt, w, sole) => { const s = new THREE.SphereGeometry(1, 12, 8); s.scale(w, hgt, len); s.translate(0, -0.455 + hgt * 0.55, 0.045 + len * 0.25);
    _deform(s, (x, y, z) => [x, Math.max(y, -0.47), z]); const L = [_tint(s, F([1, 1, 1]))];
    if (sole) { const so = new THREE.BoxGeometry(w * 2.05, 0.022, len * 2.05); so.translate(0, -0.462, 0.045 + len * 0.25); L.push(_tint(so, F([0.92, 0.92, 0.92]))); }
    return _merge(L); };
  G.shoe_tenis = mkShoe(0.13, 0.045, 0.058, true);
  G.shoe_sapato = mkShoe(0.135, 0.04, 0.055, false);
  G.shoe_sandalia = mkShoe(0.125, 0.018, 0.052, true);
  G.shoe_chinelo = mkShoe(0.125, 0.014, 0.052, false);
  // braço (ombro y=1.47) e antebraço (cotovelo)
  const ua = new THREE.CapsuleGeometry(0.052, 0.22, 4, 10); ua.translate(0, -0.15, 0);
  _deform(ua, (x, y, z) => { const t = Math.min(1, Math.max(0, -y / 0.3)); const k = 1.12 - 0.22 * t; return [x * k, y, z * k]; });
  _tint(ua, F([1, 1, 1])); G.upper = ua;
  const fa = new THREE.CapsuleGeometry(0.043, 0.2, 4, 10); fa.translate(0, -0.13, 0);
  _deform(fa, (x, y, z) => { const t = Math.min(1, Math.max(0, -y / 0.27)); const k = 1.1 - 0.3 * t; return [x * k, y, z * k]; });
  const hand = new THREE.SphereGeometry(0.04, 8, 6); hand.scale(0.62, 1.25, 1.0); hand.translate(0, -0.3, 0.006);
  const thumb = new THREE.SphereGeometry(0.014, 6, 4); thumb.scale(0.8, 1.4, 0.8); thumb.translate(0.026, -0.275, 0.018);
  G.fore = _merge([_tint(fa, F([1, 1, 1])), _tint(hand, F([0.97, 0.94, 0.93])), _tint(thumb, F([0.97, 0.94, 0.93]))]);
  // manga curta / manga longa (roupas)
  const sl = new THREE.CylinderGeometry(0.064, 0.06, 0.14, 12, 1, true); sl.translate(0, -0.07, 0); G.sleeveS = _tint(sl, F([0.95, 0.95, 0.95]));
  const ll = new THREE.CylinderGeometry(0.062, 0.052, 0.29, 12, 1, true); ll.translate(0, -0.15, 0); G.sleeveL = _tint(ll, F([0.95, 0.95, 0.95]));
  const fl = new THREE.CylinderGeometry(0.053, 0.048, 0.25, 12, 1, true); fl.translate(0, -0.12, 0); G.sleeveF = _tint(fl, F([0.93, 0.93, 0.93]));

  // ------------------------------------------------------------ cabeça esculpida
  const heads = [];
  const faceShapes = [[1, 1, 1, 0.16], [0.95, 1.05, 1.0, 0.22], [1.06, 0.97, 1.02, 0.12]]; // largura, altura, profundidade, afinamento do queixo
  for (let v = 0; v < 3; v++) {
    const [fw, fh, fd, jaw] = faceShapes[v];
    const skull = new THREE.SphereGeometry(0.124, 20, 16); skull.scale(0.95 * fw, 1.13 * fh, 1.04 * fd); skull.translate(0, 1.675, 0);
    _deform(skull, (x, y, z) => {
      const d = (y - 1.675) / fh; let kx = 1, kz = 1;
      if (d < 0) { kx = 1 - jaw * Math.min(1, -d / 0.14); if (z > 0) kz = 1 - 0.07 * Math.min(1, -d / 0.14); }
      // maçãs do rosto levemente marcadas
      if (z > 0 && d < 0.02 && d > -0.06) kz += 0.02;
      return [x * kx, y, z * kz];
    });
    _tint(skull, (x, y, z) => { let k = 1 - 0.07 * Math.max(0, (1.6 - y) / 0.08); if (z > 0.08 && Math.abs(x) > 0.04 && Math.abs(x) < 0.09 && y < 1.66 && y > 1.62) return [k * 1.0, k * 0.93, k * 0.92]; return [k, k, k]; });
    const neck = new THREE.CylinderGeometry(0.05, 0.06, 0.17, 12, 1, false); neck.translate(0, 1.525, -0.008);
    const parts = [skull, _tint(neck, F([0.88, 0.86, 0.85]))];
    for (const sx of [-1, 1]) {
      const white = new THREE.SphereGeometry(0.019, 10, 8); white.scale(1.2, 0.8, 0.55); white.translate(sx * 0.043, 1.684, 0.113); parts.push(_tint(white, F([2.2, 2.2, 2.15])));
      const iris = new THREE.SphereGeometry(0.0105, 8, 6); iris.scale(1, 1, 0.5); iris.translate(sx * 0.043, 1.684, 0.1225); parts.push(_tint(iris, F([0.32, 0.24, 0.16])));
      const pup = new THREE.SphereGeometry(0.0055, 6, 4); pup.scale(1, 1, 0.5); pup.translate(sx * 0.043, 1.684, 0.1265); parts.push(_tint(pup, F([0.04, 0.04, 0.04])));
      const lid = new THREE.SphereGeometry(0.0225, 10, 4, 0, Math.PI * 2, 0, Math.PI * 0.42); lid.scale(1.2, 0.55, 0.55); lid.translate(sx * 0.043, 1.695, 0.111); parts.push(_tint(lid, F([0.84, 0.76, 0.73])));
      const brow = new THREE.CapsuleGeometry(0.0055, 0.036, 2, 6); brow.rotateZ(Math.PI / 2 + sx * 0.1); brow.translate(sx * 0.045, 1.716, 0.116); parts.push(_tint(brow, F([0.2, 0.15, 0.12])));
      const ear = new THREE.SphereGeometry(0.03, 8, 6); ear.scale(0.36, 1, 0.68); ear.translate(sx * 0.116 * fw, 1.67, -0.006); parts.push(_tint(ear, F([0.94, 0.86, 0.84])));
    }
    const nose = new THREE.SphereGeometry(0.017, 8, 6); nose.scale(0.85, 1.35, 1.0); nose.translate(0, 1.662, 0.132 * fd); parts.push(_tint(nose, F([0.97, 0.92, 0.9])));
    const bridge = new THREE.CapsuleGeometry(0.009, 0.03, 2, 6); bridge.translate(0, 1.684, 0.124 * fd); parts.push(_tint(bridge, F([0.98, 0.95, 0.93])));
    const lipU = new THREE.CapsuleGeometry(0.0055, 0.034, 2, 8); lipU.rotateZ(Math.PI / 2); lipU.scale(1, 0.9, 0.7); lipU.translate(0, 1.631, 0.121 * fd); parts.push(_tint(lipU, F([0.78, 0.46, 0.46])));
    const lipD = new THREE.CapsuleGeometry(0.0065, 0.03, 2, 8); lipD.rotateZ(Math.PI / 2); lipD.scale(1, 0.9, 0.7); lipD.translate(0, 1.621, 0.12 * fd); parts.push(_tint(lipD, F([0.84, 0.5, 0.5])));
    heads.push(_merge(parts));
  }
  G.heads = heads;
  // barba curta
  const beard = new THREE.SphereGeometry(0.118, 14, 10, 0, Math.PI * 2, Math.PI * 0.58, Math.PI * 0.36); beard.scale(0.97, 1.12, 1.05); beard.translate(0, 1.672, 0.004);
  G.beard = _tint(beard, F([1, 1, 1]));

  // ------------------------------------------------------------ cabelos
  const cap = (sx, sy, sz, y, z, phi = Math.PI * 0.55) => { const c = new THREE.SphereGeometry(0.134, 16, 10, 0, Math.PI * 2, 0, phi); c.scale(sx, sy, sz); c.translate(0, y, z); return c; };
  const hairShade = (g) => _tint(g, (x, y) => { const k = 0.82 + 0.18 * Math.min(1, Math.max(0, (y - 1.7) / 0.14)); return [k, k, k]; });
  G.hair = {};
  G.hair.curto = hairShade(cap(1.0, 1.02, 1.06, 1.724, -0.03, Math.PI * 0.5));
  G.hair.degrade = hairShade(_merge([cap(0.99, 1.06, 1.04, 1.73, -0.028, Math.PI * 0.42), (() => { const s = new THREE.SphereGeometry(0.128, 14, 8, 0, Math.PI * 2, Math.PI * 0.4, Math.PI * 0.18); s.scale(1, 1.1, 1.05); s.translate(0, 1.71, -0.02); return s; })()]));
  { const b = new THREE.SphereGeometry(0.165, 16, 12); b.scale(1, 0.98, 1.02); b.translate(0, 1.735, -0.02); G.hair.black = hairShade(b); }
  { const back = new THREE.CapsuleGeometry(0.1, 0.26, 4, 12); back.scale(1.15, 1, 0.55); back.translate(0, 1.55, -0.1); G.hair.longo = hairShade(_merge([cap(1.02, 1.04, 1.08, 1.724, -0.03, Math.PI * 0.56), back])); }
  { const tail = new THREE.CapsuleGeometry(0.045, 0.24, 4, 10); tail.rotateX(0.25); tail.translate(0, 1.56, -0.17); const tie = new THREE.SphereGeometry(0.05, 8, 6); tie.translate(0, 1.71, -0.14); G.hair.rabo = hairShade(_merge([cap(1.0, 1.03, 1.06, 1.724, -0.03, Math.PI * 0.55), tail, tie])); }
  { const bun = new THREE.SphereGeometry(0.06, 10, 8); bun.translate(0, 1.8, -0.1); G.hair.coque = hairShade(_merge([cap(1.0, 1.02, 1.06, 1.724, -0.03, Math.PI * 0.55), bun])); }
  { const L = [cap(1.02, 1.04, 1.06, 1.724, -0.03, Math.PI * 0.55)]; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; const c = new THREE.SphereGeometry(0.05, 8, 6); const rr = 0.12; c.translate(Math.sin(a) * rr, 1.75 + (i % 2) * 0.035 - (Math.cos(a) > 0.3 ? 0.05 : 0), Math.cos(a) * rr * 0.95 - 0.03); if (Math.cos(a) > 0.55) c.translate(0, 0.04, 0); L.push(c); }
    for (const sx of [-1, 1]) { const c = new THREE.SphereGeometry(0.06, 8, 6); c.scale(0.8, 1.3, 0.9); c.translate(sx * 0.13, 1.63, -0.03); L.push(c); }
    G.hair.cacheado = hairShade(_merge(L)); }
  { const bob = new THREE.SphereGeometry(0.14, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.72); bob.scale(1.03, 1.08, 1.08); bob.translate(0, 1.71, -0.028); G.hair.chanel = hairShade(bob); }

  // ------------------------------------------------------------ acessórios
  const gl = []; for (const sx of [-1, 1]) { const r = new THREE.TorusGeometry(0.026, 0.0045, 5, 14); r.translate(sx * 0.043, 1.685, 0.132); gl.push(r); const lens = new THREE.CircleGeometry(0.025, 14); lens.translate(sx * 0.043, 1.685, 0.131); gl.push(_tint(lens, F([0.25, 0.25, 0.3])));
    const arm = new THREE.BoxGeometry(0.006, 0.006, 0.12); arm.translate(sx * 0.118, 1.69, 0.07); gl.push(arm); }
  const brg = new THREE.BoxGeometry(0.035, 0.005, 0.005); brg.translate(0, 1.69, 0.132); gl.push(brg); G.oculos = _merge(gl.map(g => g.attributes.color ? g : _tint(g, F([1, 1, 1]))));
  { const c = new THREE.SphereGeometry(0.136, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5); c.scale(1.02, 0.95, 1.05); c.translate(0, 1.745, -0.012); const brim = new THREE.CylinderGeometry(0.15, 0.15, 0.012, 16, 1, false, -Math.PI * 0.42, Math.PI * 0.84); brim.scale(1, 1, 1.25); brim.translate(0, 1.75, 0.1); G.bone = _merge([c, brim]); }
  { const brim = new THREE.CylinderGeometry(0.27, 0.28, 0.012, 20); brim.translate(0, 1.775, 0); const top = new THREE.CylinderGeometry(0.115, 0.135, 0.11, 16); top.translate(0, 1.83, 0); const band = new THREE.CylinderGeometry(0.137, 0.14, 0.025, 16); band.translate(0, 1.79, 0); G.chapeu = _merge([_tint(brim, F([1, 1, 1])), _tint(top, F([1, 1, 1])), _tint(band, F([0.35, 0.3, 0.3]))]); }
  { const b = new THREE.BoxGeometry(0.28, 0.36, 0.15); b.translate(0, 1.25, -0.2); _deform(b, (x, y) => [x, y, 0]); const bp = new THREE.SphereGeometry(0.15, 10, 8); bp.scale(0.95, 1.2, 0.55); bp.translate(0, 1.25, -0.2); const pk = new THREE.BoxGeometry(0.2, 0.13, 0.05); pk.translate(0, 1.17, -0.29); G.mochila = _merge([_tint(bp, F([1, 1, 1])), _tint(pk, F([0.85, 0.85, 0.85]))]); }
  { const b = new THREE.SphereGeometry(0.11, 10, 8); b.scale(1.1, 0.85, 0.45); b.translate(0.25, 0.98, 0.02); const strap = new THREE.TorusGeometry(0.27, 0.012, 5, 20, Math.PI); strap.rotateY(Math.PI / 2); strap.rotateZ(-0.35); strap.translate(0.02, 1.25, 0); G.bolsa = _merge([_tint(b, F([1, 1, 1])), _tint(strap, F([0.8, 0.8, 0.8]))]); }
  GEO = G; return G;
}

// ---------------------------------------------------------------- módulo
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const KNEE_Y = 0.49, ELBOW_Y = 1.18, HIP_Y = 0.93, SHO_Y = 1.47;

export class Npcs585 {
  constructor(G) {
    this.G = G; this.neon = /Neon/i.test(document.title) || !!G.neon; this.t = 0; this.frames = 0;
    this.root = new THREE.Group(); this.root.name = 'npcs585'; G.scene.add(this.root);
    this.mat = new THREE.MeshStandardMaterial({ roughness: 0.68, vertexColors: true });
    this.matCloth = new THREE.MeshStandardMaterial({ roughness: 0.82, vertexColors: true, side: THREE.DoubleSide });
    this.pools = new Map(); this.hidden = new Set(); this.stats = {};
    this._m = new THREE.Matrix4(); this._l = new THREE.Matrix4(); this._w = new THREE.Matrix4(); this._r = new THREE.Matrix4();
    this._p = new THREE.Vector3(); this._q = new THREE.Quaternion(); this._s = new THREE.Vector3(); this._c = new THREE.Color();
    this._e = new THREE.Euler();
    this.profile = new Map();
  }
  pool(key, geo, mat) {
    let p = this.pools.get(key); if (p) return p;
    const cap = 64; const im = new THREE.InstancedMesh(geo, mat || this.mat, cap); im.name = 'npc585_' + key; im.castShadow = (this.G.Q || {}).level !== 'low'; im.frustumCulled = false;
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.count = 0; this.root.add(im);
    p = { im, n: 0, cap }; this.pools.set(key, p); return p;
  }
  put(key, geo, M, color, mat) {
    const p = this.pool(key, geo, mat);
    if (p.n >= p.cap) { // cresce dobrando a capacidade
      const old = p.im, cap = p.cap * 2; const im = new THREE.InstancedMesh(old.geometry, old.material, cap); im.name = old.name; im.castShadow = old.castShadow; im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.instanceMatrix.array.set(old.instanceMatrix.array.subarray(0, p.n * 16)); if (old.instanceColor) { im.setColorAt(0, this._c.set(0xffffff)); im.instanceColor.array.set(old.instanceColor.array.subarray(0, p.n * 3)); }
      this.root.remove(old); old.dispose(); this.root.add(im); p.im = im; p.cap = cap;
    }
    p.im.setMatrixAt(p.n, M); p.im.setColorAt(p.n, color); p.n++;
  }
  hideOld(list) { for (const m of list) if (m && m.isInstancedMesh) { m.visible = false; this.hidden.add(m); } }

  // grupos de figurantes existentes
  groups() {
    const G = this.G, N = G.nov, out = [];
    const C = G.crowd; if (C && C.torso) out.push({ k: 'crowd', P: C, list: C.peds, old: [C.torso, C.head, C.hair, C.legs, C.arms, C.shoes, C.hairL, C.skirts, C.hats] });
    const K = N && N.get && N.get('calcada'); if (K && K.parts) out.push({ k: 'calcada', P: K.parts, list: K.npcs, old: Object.values(K.parts) });
    const B = G.beach; if (B && B.torso) out.push({ k: 'praia', P: B, list: B.figs, old: [B.torso, B.head, B.hair, B.legs, B.arms] });
    const E = N && N.get && N.get('encontros'); if (E && E.meets) E.meets.forEach((m, j) => { if (m.built && m.parts && m.npcs) out.push({ k: 'encontro' + j, P: m.parts, list: m.npcs, old: Object.values(m.parts) }); });
    const S = G.estabs; if (S && S.shops) S.shops.forEach((s, j) => { if (s.built && s.parts && s.npcs) out.push({ k: 'loja' + j, P: s.parts, list: s.npcs, old: Object.values(s.parts) }); });
    const O = G.orla; if (O && O.crew && O.crew.torso) out.push({ k: 'orla', P: O.crew, list: O.figs, old: [O.crew.torso, O.crew.head, O.crew.hair, O.crew.legs, O.crew.arms] });
    return out;
  }

  profFor(gk, i, p, man) {
    const key = gk + ':' + i; let pr = this.profile.get(key); if (pr) return pr;
    const gi = ['crowd', 'calcada', 'praia', 'orla'].indexOf(gk); const seed = (gi < 0 ? gk.length * 3 + 7 : gi) * 101;
    // sexo: respeita o do figurante quando conhecido; senão alterna
    const fem = man == null ? hash(i, seed) < 0.5 : !man;
    const cands = ARCHETYPES.map((a, k) => k).filter(k => (ARCHETYPES[k].sex === 'f') === fem);
    const ai = cands[Math.floor(hash(i, seed + 1) * cands.length) % cands.length];
    const A = ARCHETYPES[ai];
    const r1 = hash(i, seed + 2), r2 = hash(i, seed + 3), r3 = hash(i, seed + 4), r4 = hash(i, seed + 5);
    const base = A.h === 'baixo' ? 0.9 : A.h === 'alto' ? 1.08 : 0.99;
    pr = { ai, A, height: base * (0.97 + r1 * 0.06), skin: SKINS[Math.floor(r2 * SKINS.length)], hair: A.grisalho ? GREY[Math.floor(r3 * GREY.length)] : HAIRS[Math.floor(r3 * HAIRS.length)],
      top: (this.neon ? TOPS.neon : TOPS.solara)[Math.floor(r4 * 14)], bot: BOTTOMS[Math.floor(hash(i, seed + 6) * BOTTOMS.length)],
      shoe: SHOES[A.shoe][Math.floor(hash(i, seed + 7) * SHOES[A.shoe].length)], acc: ACC_COL[Math.floor(hash(i, seed + 8) * ACC_COL.length)], face: Math.floor(hash(i, seed + 9) * 3),
      pause: 9 + hash(i, seed + 10) * 9, look: hash(i, seed + 11) };
    this.profile.set(key, pr); return pr;
  }

  update(dt, t) {
    this.t = t || (this.t + (dt || 0)); this.frames++;
    const GG = geos();
    for (const p of this.pools.values()) p.n = 0;
    const groups = this.groups(); const st = { ativos: 0, grupos: {}, perfis: new Set(), sexos: new Set(), biotipos: new Set(), alturas: new Set(), rotinas: {}, articulados: 0 };
    const M = this._m, L = this._l, Wm = this._w;
    for (const g of groups) {
      const P = g.P; if (!P.torso || !P.torso.instanceMatrix) continue;
      this.hideOld(g.old);
      P.torso.updateWorldMatrix(true, false);
      const n = Math.min(P.torso.count, g.list ? g.list.length : P.torso.count);
      let cnt = 0;
      for (let i = 0; i < n; i++) {
        P.torso.getMatrixAt(i, M); const e = M.elements; if (Math.abs(e[0]) + Math.abs(e[1]) + Math.abs(e[2]) < 1e-5) continue; // escondido pelo sistema original
        Wm.multiplyMatrices(P.torso.matrixWorld, M);
        Wm.decompose(this._p, this._q, this._s);
        const p = g.list[i] || {};
        const man = p.man != null ? !!p.man : g.k === 'crowd' ? i % 2 === 1 : null;
        const pr = this.profFor(g.k, i, p, man); const A = pr.A;
        this.draw(GG, Wm, P, i, p, pr, g.k);
        cnt++; st.ativos++; st.perfis.add(A.id); st.sexos.add(A.sex);
        const bio = A.body; st.biotipos.add(bio); st.alturas.add(A.h); if (pr.height < 0.95) st.alturas.add('baixo'); if (pr.height > 1.05) st.alturas.add('alto');
        const md = p.mode || p.kind || 'idle'; st.rotinas[md] = (st.rotinas[md] || 0) + 1;
      }
      st.grupos[g.k] = cnt;
    }
    for (const p of this.pools.values()) { p.im.count = p.n; p.im.instanceMatrix.needsUpdate = true; if (p.im.instanceColor) p.im.instanceColor.needsUpdate = true; }
    st.perfis = [...st.perfis]; st.sexos = [...st.sexos]; st.biotipos = [...st.biotipos]; st.alturas = [...st.alturas];
    st.malhas = this.pools.size; this.stats = st;
  }

  draw(GG, B0, P, i, p, pr, gk) {
    const A = pr.A, M = this._m, L = this._l;
    // escala do figurante original (crianças da praia são menores) × altura do perfil
    const sc0 = this._s.y || 1; const kid = sc0 < 0.75;
    const hs = pr.height;
    const wide = A.body === 'magro' ? 0.88 : A.body === 'forte' ? 1.14 : A.body === 'cheio' ? 1.2 : 1.0;
    const deep = A.body === 'magro' ? 0.92 : A.body === 'forte' ? 1.1 : A.body === 'cheio' ? 1.24 : 1.0;
    const fem = A.sex === 'f';
    // matriz base: corpo no lugar/rumo do original, com altura do perfil (pés no chão)
    const B = this._base || (this._base = new THREE.Matrix4());
    B.copy(B0);
    // remove escala original uniforme e reaplica
    const q = this._q, pos = this._p;
    B.compose(pos, q, this._sv || (this._sv = new THREE.Vector3()));
    this._sv.set(sc0 * hs * (fem ? 0.97 : 1), sc0 * hs, sc0 * hs * (fem ? 0.97 : 1));
    B.compose(pos, q, this._sv);

    // cores
    const cSkin = this._cSkin || (this._cSkin = new THREE.Color()), cTop = this._cTop || (this._cTop = new THREE.Color()), cBot = this._cBot || (this._cBot = new THREE.Color()), cHair = this._cHair || (this._cHair = new THREE.Color());
    cSkin.set(pr.skin); cTop.set(pr.top); cBot.set(pr.bot); cHair.set(pr.hair);
    if (kid) { cTop.set(pr.top); }
    const cShoe = this._cShoe || (this._cShoe = new THREE.Color()); cShoe.set(pr.shoe);
    const cAcc = this._cAcc || (this._cAcc = new THREE.Color()); cAcc.set(pr.acc);
    const cTmp = this._cT || (this._cT = new THREE.Color());

    // ângulos das articulações lidos das peças antigas (pernas/braços), no espaço do corpo
    const ang = this._ang || (this._ang = [0, 0, 0, 0]);
    const inv = this._inv || (this._inv = new THREE.Matrix4()); inv.copy(B0).invert();
    const rel = this._rel || (this._rel = new THREE.Matrix4());
    const rd = (mesh, k) => { if (!mesh) return 0; mesh.getMatrixAt(k, L); rel.multiplyMatrices(inv, L); const el = rel.elements; if (Math.abs(el[5]) + Math.abs(el[6]) < 1e-6) return 0; return Math.atan2(el[6], el[5]); };
    ang[0] = rd(P.legs, i * 2); ang[1] = rd(P.legs, i * 2 + 1); ang[2] = rd(P.arms, i * 2); ang[3] = rd(P.arms, i * 2 + 1);

    const mode = p.mode || '';
    const lie = Math.abs(ang[0]) < 0.01 && p.mode === 'lie' || p.kind === 'lie';
    const sit = mode === 'sit' || (ang[0] < -1.1 && ang[1] < -1.1);
    const moving = !sit && (Math.abs(ang[0] - ang[1]) > 0.12);

    // rotina própria: pausas olhando em volta (lojas, mar, paisagem) — só visual, cabeça gira
    const tt = this.t + pr.look * 20; const cyc = tt % pr.pause; let headYaw = 0, idleArms = 0;
    const stopped = !moving && !sit && !lie;
    if (stopped && cyc < 3.2) { const u = Math.sin(cyc / 3.2 * Math.PI); headYaw = u * (pr.look < 0.5 ? 0.7 : -0.7); }
    else if (!moving) headYaw = Math.sin(tt * 0.35) * 0.12;
    else headYaw = Math.sin(tt * 0.8) * 0.04;

    const put = (key, geo, local, col, mat) => { M.multiplyMatrices(B, local); this.put(key, geo, M, col, mat); };
    const loc = this._loc || (this._loc = new THREE.Matrix4());
    const bw = this._bw || (this._bw = new THREE.Matrix4());

    // ---- quadril e tronco (leve balanço lateral ao andar)
    const sway = moving ? Math.sin(tt * 3.5) * 0.025 : 0;
    bw.makeRotationZ(sway);
    const hipW = (fem ? 1.06 : 1.0) * wide;
    loc.copy(bw).multiply(this._sc || (this._sc = new THREE.Matrix4())); this._sc.makeScale(hipW, 1, deep); loc.multiply(this._sc);
    const dress = A.bottom === 'vestido', skirt = A.bottom === 'saia' || dress;
    put('hips', GG.hips, loc, skirt ? cTop : (A.bottom === 'shorts' || A.bottom === 'bermuda' ? cBot : cBot));
    loc.copy(bw); this._sc.makeScale((fem ? 0.95 : 1) * wide, 1, deep); loc.multiply(this._sc);
    put('torso', GG.torso, loc, cTop);
    if (A.top === 'jaqueta' || A.top === 'moletom') { loc.copy(bw); this._sc.makeScale(wide * 1.02, 1, deep * 1.02); loc.multiply(this._sc); put(A.top, A.top === 'jaqueta' ? GG.jacket : GG.hoodie, loc, cTmp.copy(cTop).multiplyScalar(0.8)); }
    if (dress) { loc.copy(bw); this._sc.makeScale(wide, 1, deep); loc.multiply(this._sc); put('dress', GG.dress, loc, cTop, this.matCloth); }
    else if (skirt) { loc.copy(bw); this._sc.makeScale(wide, 1, deep); loc.multiply(this._sc); put('skirt', GG.skirt, loc, cBot, this.matCloth); }

    // ---- cabeça e cabelo
    const hb = this._hb || (this._hb = new THREE.Matrix4());
    hb.copy(bw).multiply(loc.makeRotationY(headYaw)).multiply(loc.makeRotationZ(moving ? Math.sin(tt * 3.5 + 1) * 0.015 : 0));
    const faceK = fem ? 0.96 : 1.0;
    loc.copy(hb); this._sc.makeScale(faceK, kid ? 1.06 : 1, faceK); loc.multiply(this._sc);
    put('head' + pr.face, GG.heads[pr.face], loc, cSkin);
    const hat = A.acc.includes('bone') ? 'bone' : A.acc.includes('chapeu') ? 'chapeu' : null;
    if (!kid || true) { loc.copy(hb); put('hair_' + A.hair, GG.hair[A.hair], loc, cHair); }
    if (A.acc.includes('barba') && !fem) { loc.copy(hb); put('beard', GG.beard, loc, cTmp.copy(cHair).multiplyScalar(0.9)); }
    if (A.acc.includes('oculos')) { loc.copy(hb); put('oculos', GG.oculos, loc, cTmp.set(0x151515)); }
    if (hat) { loc.copy(hb); if (hat === 'chapeu') { this._sc.makeScale(1, 1, 1); } put(hat, GG[hat], loc, hat === 'chapeu' ? cTmp.set(0xe6cf94) : cAcc); }
    if (A.acc.includes('mochila')) { loc.copy(bw); put('mochila', GG.mochila, loc, cAcc); }
    if (A.acc.includes('bolsa')) { loc.copy(bw); put('bolsa', GG.bolsa, loc, cAcc); }

    // ---- pernas articuladas (coxa + canela com joelho)
    const legW = (A.body === 'forte' ? 1.1 : A.body === 'cheio' ? 1.16 : A.body === 'magro' ? 0.9 : 1) ;
    const bare = A.bottom === 'shorts' || A.bottom === 'bermuda' || skirt;
    for (let k = 0; k < 2; k++) {
      const a = ang[k]; const sx = (k ? 0.1 : -0.1) * (fem ? 0.95 : 1) * (wide > 1.1 ? 1.06 : 1);
      let knee = 0;
      if (sit) knee = Math.max(0, -a - 0.05) > 0.6 ? -a : 1.45;
      else if (lie) knee = 0.05;
      else { // caminhada: joelho dobra quando a perna vai para trás e na passagem
        const back = Math.max(0, a); knee = back * 1.25 + (moving ? 0.12 + 0.18 * Math.max(0, Math.sin(a * 3)) * 0 : 0.03);
      }
      const hipM = this._hipM || (this._hipM = new THREE.Matrix4());
      hipM.makeRotationX(a).setPosition(sx, HIP_Y, 0); hipM.premultiply(bw);
      const thighShort = A.bottom === 'shorts';
      loc.copy(hipM); this._sc.makeScale(legW, 1, legW); loc.multiply(this._sc);
      put('thigh', GG.thigh, loc, thighShort || skirt ? cSkin : cBot);
      if (A.bottom === 'bermuda' || thighShort) { /* bermuda: coxa com a cor da bermuda até o joelho (shorts) */ if (A.bottom === 'bermuda') { /* nada */ } }
      const kneeM = this._kneeM || (this._kneeM = new THREE.Matrix4());
      kneeM.makeRotationX(knee).setPosition(0, -(HIP_Y - KNEE_Y), 0); kneeM.premultiply(hipM);
      loc.copy(kneeM); this._sc.makeScale(legW, 1, legW); loc.multiply(this._sc);
      put('shin', GG.shin, loc, bare ? cSkin : cBot);
      loc.copy(kneeM); put('shoe_' + A.shoe, GG['shoe_' + A.shoe], loc, cShoe);
    }

    // ---- braços articulados (braço + antebraço com cotovelo)
    const sleeve = A.top === 'regata' || A.top === 'cropped' ? 'none' : (A.top === 'jaqueta' || A.top === 'moletom' || A.top === 'camisa') ? 'long' : 'short';
    const armW = A.body === 'forte' ? 1.18 : A.body === 'cheio' ? 1.14 : A.body === 'magro' ? 0.88 : 1;
    for (let k = 0; k < 2; k++) {
      const a = ang[2 + k]; const sx = (k ? 1 : -1) * (fem ? 0.2 : 0.212) * (wide > 1.1 ? 1.06 : wide < 0.9 ? 0.97 : 1); // t585: braços encostados nos ombros (sem vão)
      let elbow = 0.18 + (moving ? 0.12 : 0) + Math.max(0, -a) * 0.35;
      if (mode === 'chat' && k === 1) elbow += 0.6 + Math.max(0, Math.sin(tt * 1.7)) * 0.3;
      if (stopped && cyc > 5 && cyc < 7.5 && k === 0 && A.acc.includes('bolsa') === false) elbow += 0.0;
      const shoM = this._shoM || (this._shoM = new THREE.Matrix4());
      shoM.makeRotationX(a).setPosition(sx, SHO_Y, 0); shoM.multiply(this._rz || (this._rz = new THREE.Matrix4())); this._rz.makeRotationZ((k ? -1 : 1) * (moving ? 0.03 : 0.045)); shoM.multiply(this._rz); shoM.premultiply(bw);
      loc.copy(shoM); this._sc.makeScale(armW, 1, armW); loc.multiply(this._sc);
      put('upper', GG.upper, loc, sleeve === 'none' ? cSkin : cSkin);
      if (sleeve !== 'none') { loc.copy(shoM); this._sc.makeScale(armW * 1.12, 1, armW * 1.12); loc.multiply(this._sc); put(sleeve === 'long' ? 'sleeveL' : 'sleeveS', sleeve === 'long' ? GG.sleeveL : GG.sleeveS, loc, sleeve === 'long' ? cTmp.copy(cTop).multiplyScalar(A.top === 'camisa' ? 1 : 0.82) : cTop, this.matCloth); }
      const elbM = this._elbM || (this._elbM = new THREE.Matrix4());
      elbM.makeRotationX(-elbow).setPosition(0, -(SHO_Y - ELBOW_Y), 0); elbM.premultiply(shoM);
      loc.copy(elbM); this._sc.makeScale(armW, 1, armW); loc.multiply(this._sc);
      put('fore', GG.fore, loc, cSkin);
      if (sleeve === 'long') { loc.copy(elbM); this._sc.makeScale(armW * 1.12, 1, armW * 1.12); loc.multiply(this._sc); put('sleeveF', GG.sleeveF, loc, cTmp.copy(cTop).multiplyScalar(A.top === 'camisa' ? 1 : 0.82), this.matCloth); }
    }
  }

  inspect() {
    const s = this.stats || {};
    return Object.assign({}, s, { arquetipos: ARCHETYPES.length, lista: ARCHETYPES.map(a => a.id), frames: this.frames, pecas: [...this.pools.keys()], antigasOcultas: this.hidden.size, perfisAtribuidos: this.profile.size });
  }
}
