// t499: cidade futurista — hologramas animados (imagens próprias desenhadas em canvas: skyline, sol, formas), uma turbina
// eólica branca gigante (~100 m) na Ilha Coral que se vê de longe, e muito mais verde (palmeiras, árvores, floreiras) com
// InstancedMesh por pedaço de 250 m e recorte por distância. Carregado só depois do Play (hub t483.js). Sem innerHTML.
import * as THREE from 'three';
import { surfaceY, WATER_Y, isRoad, onPier, onBridge, inTrackZone, inSerpZone, inKeep, BOXES, addBox, BOUNDS } from './world.js';
import { canvasTex } from './util.js';

// ---- tema (o Neon Distrito troca só este bloco)
export const CIDADE = {
  name: 'SOLARA BAY', c1: '#29f0ff', c2: '#ff3fa8', sun: '#ffb547', sky: ['#1b0f3a', '#ff6f91'],
  turbine: { x: 872, z: 26 }, leaf: 0x3f9a45, leaf2: 0x5bb85a, trunk: 0x8a6a44, palmLeaf: 0x3d8f3a, planter: 0xe9e2d4, density: 1,
  holos: [[-430, 160, 0], [266, -600, 1], [345, -150, 2], [345, 300, 3], [-300, 30, 1], [180, -470, 0]],
};
const C = CIDADE;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function paint(g, col) { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
function merge(list) { const pos = [], nor = [], col = []; for (const g of list) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); col.push(...g.attributes.color.array); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); o.computeBoundingSphere(); return o; }

// imagens dos hologramas (só desenho próprio)
function holoTex(kind) {
  return canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(41,240,255,0.10)'); gr.addColorStop(1, 'rgba(255,63,168,0.25)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = C.c1; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8); const r = rng(kind * 97 + 5);
    if (kind === 0 || kind === 3) { // skyline da cidade com o sol
      g.fillStyle = C.sun; g.beginPath(); g.arc(w / 2, h * 0.55, 46, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,0.0)';
      for (let x = 10; x < w - 10; x += 14 + r() * 10) { const bh = 30 + r() * (kind === 0 ? 120 : 80), bw = 10 + r() * 14; g.fillStyle = r() < 0.5 ? C.c1 : C.c2; g.globalAlpha = 0.85; g.fillRect(x, h * 0.8 - bh, bw, bh); g.globalAlpha = 1; g.fillStyle = 'rgba(255,255,255,0.7)'; for (let y = h * 0.8 - bh + 6; y < h * 0.8 - 6; y += 9) g.fillRect(x + 3, y, 3, 3); }
      g.strokeStyle = C.c1; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, h * 0.8 + i * 9); g.lineTo(w, h * 0.8 + i * 9); g.stroke(); }
    } else if (kind === 1) { // sol primordial (raios) — emblema próprio
      g.translate(w / 2, h / 2); for (let i = 0; i < 24; i++) { g.rotate(Math.PI / 12); g.fillStyle = i % 2 ? C.sun : C.c2; g.beginPath(); g.moveTo(-6, 40); g.lineTo(6, 40); g.lineTo(0, 108); g.fill(); } g.fillStyle = C.sun; g.beginPath(); g.arc(0, 0, 40, 0, 7); g.fill(); g.strokeStyle = C.c1; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 50, 0, 7); g.stroke(); g.setTransform(1, 0, 0, 1, 0, 0);
    } else { // formas abstratas: grade e ondas
      g.strokeStyle = C.c1; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, h / 2 + Math.sin(x / 22 + i) * (12 + i * 6)); g.stroke(); }
      g.strokeStyle = C.c2; for (let i = 1; i < 6; i++) { g.beginPath(); g.arc(w / 2, h / 2, i * 20, 0, 7); g.stroke(); }
    }
    g.fillStyle = '#ffffff'; g.font = '800 22px sans-serif'; g.textAlign = 'center'; g.fillText(C.name, w / 2, 32);
  });
}
const HOLO_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
const HOLO_FS = 'uniform sampler2D map; uniform float uT; uniform float uA; varying vec2 vUv; void main(){ vec4 c = texture2D(map, vUv); float sl = 0.72 + 0.28 * step(0.5, fract(vUv.y * 90.0 - uT * 3.0)); float sw = smoothstep(0.06, 0.0, abs(fract(uT * 0.25) - vUv.y)) * 0.6; float fl = 0.88 + 0.12 * sin(uT * 17.0); gl_FragColor = vec4(c.rgb * sl * fl + vec3(0.2, 0.9, 1.0) * sw, (c.a * 0.85 + sw) * uA); }';

export class Cidade499 {
  constructor(G) { this.G = G; this.t = 0; this.built = false; this.wait = 0; this.holos = []; this.chunks = []; this.trees = 0; this.inst = []; this.grid = new Map(); this.falling = []; this.broken = 0; this.sfxN = 0; }
  ok(x, z, m = 3, sand = false) { // lugar livre: terra firme, fora de vias/trilhos/píer/ponte, longe de prédios e estações
    if (!(x > BOUNDS.x0 + 10 && x < BOUNDS.x1 - 10 && z > BOUNDS.z0 + 10 && z < BOUNDS.z1 - 10)) return false;
    if (x > -858 && x < -666 && z > 186 && z < 374) return false;
    if (surfaceY(x, z) < WATER_Y + (sand ? 0.08 : 0.5)) return false; if (inTrackZone(x, z, 6) || inSerpZone(x, z, 8) || inKeep(x, z, 3)) return false;
    for (const [dx, dz] of [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]]) if (isRoad(x + dx, z + dz) || onPier(x + dx, z + dz) || onBridge(x + dx, z + dz)) return false;
    const k = Math.floor(x / 4) + ',' + Math.floor(z / 4); if (this.occ.has(k)) return false;
    for (const s of this.stations) if (Math.hypot(x - s[0], z - s[1]) < s[2]) return false; return true;
  }
  prep() { // ocupação: prédios (+4 m: entradas ficam livres), estações e colunas dos trens
    const occ = this.occ = new Set(); for (const b of BOXES) { if (b.boatOnly || b.h < 1.5) continue; for (let i = Math.floor((b.x0 - 4) / 4); i <= Math.floor((b.x1 + 4) / 4); i++) for (let j = Math.floor((b.z0 - 4) / 4); j <= Math.floor((b.z1 + 4) / 4); j++) occ.add(i + ',' + j); }
    const N = this.G.novidades || this.G.nov483 || (window.MBD && MBD.nov && MBD.nov()), st = this.stations = []; const Mo = N && N.get('metro'), Pn = N && N.get('panoramico');
    if (Mo && Mo.stations) for (const s of Mo.stations) { st.push([s.kiosk[0], s.kiosk[1], 16]); if (s.ring) st.push([s.ring[0], s.ring[1], 6]); if (s.c) st.push([s.c.x, s.c.z, 32]); }
    for (const c of (Mo && Mo.cols) || []) st.push([c.x, c.z, 3]); for (const c of (Pn && Pn.cols) || []) st.push([c.x, c.z, 4]);
    if (Pn && Pn.stations) for (const s of Pn.stations) st.push([s.kx, s.kz, 16]);
  }
  buildStep() {
    const G = this.G, s = this._bStep || 0;
    if (s === 0) { const lo = (G.Q || {}).level === 'low', g = this.g = new THREE.Group(); g.name = 'cidade499'; G.scene.add(g); this.lo = lo; this.prep(); this.buildTurbine(); this._bStep = 1; }
    else if (s === 1) { this.buildHolos(); this._bStep = 2; }
    else { this.buildGreen(this.lo); this.built = true; }
  }
  build() { while (!this.built) this.buildStep(); }
  // ---- turbina eólica: torre+nacele+cubo = 1 malha, pás = 1 malha que gira
  buildTurbine() {
    const T = C.turbine, y0 = Math.max(WATER_Y, surfaceY(T.x, T.z)), H = 118, m = new THREE.MeshStandardMaterial({ color: 0xf7f8fa, roughness: 0.45, metalness: 0.1 }); this.turbM = m;
    const parts = [new THREE.CylinderGeometry(7, 8, 4, 16).translate(0, 2, 0), new THREE.CylinderGeometry(1.6, 3.2, H, 14).translate(0, 4 + H / 2, 0), new THREE.BoxGeometry(4, 4, 11).translate(0, 4 + H + 1.5, -2), new THREE.SphereGeometry(2.1, 12, 8).scale(1, 1, 1.4).translate(0, 4 + H + 1.5, 4.3)];
    const tw = new THREE.Mesh(merge(parts.map(p => paint(p, 0xf7f8fa))), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 })); tw.position.set(T.x, y0, T.z); tw.rotation.y = -Math.PI / 2; tw.name = 'turbina'; this.g.add(tw); this.tower = tw;
    const bl = []; for (let i = 0; i < 3; i++) { const b = new THREE.BoxGeometry(4.2, 50, 0.8).translate(0, 29, 0); b.rotateZ(i * Math.PI * 2 / 3); bl.push(paint(b, 0xffffff)); const t = new THREE.BoxGeometry(4.3, 8, 0.85).translate(0, 50, 0); t.rotateZ(i * Math.PI * 2 / 3); bl.push(paint(t, 0xe23b3b)); }
    const rot = this.rotor = new THREE.Mesh(merge(bl), tw.material); rot.rotation.order = 'YXZ'; rot.rotation.y = -Math.PI / 2; rot.position.set(T.x - 5.8, y0 + 4 + H + 1.5, T.z); this.g.add(rot);
    const lamp = this.lamp = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a2a, toneMapped: false })); lamp.position.set(T.x + 2, y0 + 4 + H + 4, T.z); this.g.add(lamp);
    try { addBox(T.x - 4, T.z - 4, T.x + 4, T.z + 4, y0 + H + 6); } catch (e) { }
    this.turbTop = y0 + 4 + H;
  }
  // ---- hologramas: painel animado (scanlines + varredura) + base com feixe
  buildHolos() {
    const texs = [0, 1, 2, 3].map(holoTex); this.texs = texs; const baseM = new THREE.MeshBasicMaterial({ color: 0x29f0ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const baseG = new THREE.BufferGeometry().copy(new THREE.CylinderGeometry(0.3, 1.6, 2.2, 16, 1, true).translate(0, 1.1, 0)); this.baseG = baseG; this.baseM = baseM;
    const ped = new THREE.CylinderGeometry(1.7, 1.9, 0.5, 16).translate(0, 0.25, 0), pedM = new THREE.MeshStandardMaterial({ color: 0x1d2433, roughness: 0.3, metalness: 0.7, emissive: 0x0a2a3a });
    for (const [x0, z0, k] of C.holos) { let x = x0, z = z0, found = this.ok(x, z, 2); for (let a = 0; a < 40 && !found; a++) { x = x0 + Math.cos(a) * (3 + a * 0.6); z = z0 + Math.sin(a) * (3 + a * 0.6); found = this.ok(x, z, 2); } if (!found) continue;
      const y = surfaceY(x, z), grp = new THREE.Group(); grp.position.set(x, y, z); this.g.add(grp);
      const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: texs[k % 4] }, uT: { value: 0 }, uA: { value: 0.92 } }, vertexShader: HOLO_VS, fragmentShader: HOLO_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide });
      const pan = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), mat); pan.position.y = 5.6; grp.add(pan, new THREE.Mesh(baseG, baseM), new THREE.Mesh(ped, pedM)); this.holos.push({ x, z, grp, pan, mat, k, ph: x * 0.01 }); }
  }
  // ---- verde: palmeiras, árvores e floreiras instanciadas por pedaço de 250 m
  buildGreen(lo) {
    const geos = this.geos = {
      palm: merge([paint(new THREE.CylinderGeometry(0.16, 0.28, 7, 5).translate(0, 3.5, 0), C.trunk), ...[0, 1, 2, 3, 4, 5, 6].map(i => paint(new THREE.ConeGeometry(0.5, 3.6, 3).rotateX(Math.PI / 2).scale(1, 0.25, 1).translate(0, 0, 1.7).rotateX(0.45).rotateY(i * Math.PI * 2 / 7).translate(0, 7, 0), i % 2 ? C.palmLeaf : C.leaf2))]),
      tree: merge([paint(new THREE.CylinderGeometry(0.22, 0.32, 3, 5).translate(0, 1.5, 0), C.trunk), paint(new THREE.IcosahedronGeometry(2.3, 0).scale(1, 0.9, 1).translate(0, 4.4, 0), C.leaf), paint(new THREE.IcosahedronGeometry(1.5, 0).translate(0.9, 5.6, 0.3), C.leaf2)]),
      planter: merge([paint(new THREE.BoxGeometry(1.8, 0.55, 1.8).translate(0, 0.27, 0), C.planter), paint(new THREE.IcosahedronGeometry(0.95, 0).scale(1, 0.7, 1).translate(0, 1.0, 0), C.leaf2)]),
    };
    const mat = this.greenM = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const r = rng(499), CH = 250, cells = new Map(), cap = Math.round((lo ? 2200 : 3600) * C.density), step = 7; let n = 0;
    const pick = (x, z) => { if (x > 322 && x < 392) return r() < 0.55 ? 'palm' : null; // praia: só palmeiras
      if (x < -680) return r() < 0.22 ? 'tree' : null; // glades
      if (x > 30 && x < 322) { const near = isRoad(x + 5, z) || isRoad(x - 5, z) || isRoad(x, z + 5) || isRoad(x, z - 5); return near ? (r() < 0.4 ? (r() < 0.6 ? 'palm' : 'planter') : null) : (r() < 0.25 ? (r() < 0.5 ? 'tree' : 'palm') : null); }
      if (x > -680 && x < -260) { const near = isRoad(x + 5, z) || isRoad(x - 5, z) || isRoad(x, z + 5) || isRoad(x, z - 5); return near ? (r() < 0.35 ? (r() < 0.5 ? 'tree' : r() < 0.5 ? 'palm' : 'planter') : null) : (r() < 0.2 ? 'tree' : null); }
      return r() < 0.06 ? 'palm' : null; };
    const items = []; for (let x = BOUNDS.x0 + 20; x < 400; x += step) for (let z = BOUNDS.z0 + 20; z < BOUNDS.z1 - 20; z += step) { const jx = x + (r() - 0.5) * step * 0.8, jz = z + (r() - 0.5) * step * 0.8; const sp = pick(jx, jz); if (!sp || !this.ok(jx, jz, sp === 'planter' ? 1.6 : 2.6)) continue; items.push([jx, jz, sp]); }
    const beach = []; for (let z = BOUNDS.z0 + 30; z < BOUNDS.z1 - 30; z += 11) for (let x = 330; x < 388; x += 12) { const jx = x + (r() - 0.5) * 9, jz = z + (r() - 0.5) * 9; if (r() < 0.55 && this.ok(jx, jz, 2.4, true)) beach.push([jx, jz, 'palm']); }
    for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
    for (const [x, z, sp] of beach.concat(items.filter(q => !(q[0] > 322 && q[0] < 392)).slice(0, cap))) { const key = Math.floor(x / CH) + ',' + Math.floor(z / CH); let c = cells.get(key); if (!c) cells.set(key, c = { x: (Math.floor(x / CH) + 0.5) * CH, z: (Math.floor(z / CH) + 0.5) * CH, palm: [], tree: [], planter: [] }); c[sp].push([x, z]); n++; }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (const c of cells.values()) { c.meshes = []; for (const sp of ['palm', 'tree', 'planter']) { const L = c[sp]; if (!L.length) continue; const im = new THREE.InstancedMesh(geos[sp], mat, L.length); im.castShadow = false; im.receiveShadow = false; im.name = 'verde499';
        L.forEach(([x, z], i) => { const k = 0.8 + r() * 0.5; q.setFromAxisAngle(up, r() * 6.28); v.set(x, surfaceY(x, z) - 0.05, z); s.set(k, k * (sp === 'palm' ? 0.9 + r() * 0.4 : 1), k); m4.compose(v, q, s); im.setMatrixAt(i, m4);
          if (sp !== 'planter') { const it = { x, z, sp, im, i, m: m4.clone(), k, down: false, back: 0 }; this.inst.push(it); const gk = Math.floor(x / 8) + ',' + Math.floor(z / 8); let gl = this.grid.get(gk); if (!gl) this.grid.set(gk, gl = []); gl.push(it); } }); im.computeBoundingSphere(); this.g.add(im); c.meshes.push(im); }
      this.chunks.push(c); }
    this.trees = n;
  }
  update(dt, t, camera) {
    const G = this.G; if (!G.started) return; if (!this.built) { const now = performance.now(); if (!this.t0) this.t0 = now; if (now - this.t0 > 2400 && (!G._tryBuild || G._tryBuild())) this.buildStep(); return; } // espera os outros módulos (estações/colunas) existirem
    const cx = camera.position.x, cz = camera.position.z; this.t += dt;
    if (this.rotor) { this.rotor.rotation.z -= dt * 0.35; this.lamp.visible = Math.sin(t * 3) > 0; }
    this.breakUpdate(dt, camera);
    const vd = this.lo ? 300 : 460; for (const c of this.chunks) { const vis = Math.hypot(c.x - cx, c.z - cz) < vd; for (const m of c.meshes) m.visible = vis; }
    for (const h of this.holos) { const d = Math.hypot(h.x - cx, h.z - cz), vis = d < 300; h.grp.visible = vis; if (!vis) continue; h.mat.uniforms.uT.value = t + h.ph; h.pan.position.y = 5.6 + Math.sin(t * 1.2 + h.ph) * 0.25; h.pan.rotation.y = Math.atan2(cx - h.x, cz - h.z); }
  }
  // ---- t502: árvores e palmeiras quebram quando o carro passa: o tronco estala, cai rolando, some devagar e volta depois fora da tela
  breakUpdate(dt, camera) { this._cam = camera;
    const G = this.G, v = G.player && G.player.vehicle;
    if (v && !G.paused && !(v.spec && (v.spec.air || v.spec.boat)) && this.inst.length) {
      const px = this._vx, pz = this._vz; this._vx = v.x; this._vz = v.z;
      if (px != null && Math.hypot(v.vx || 0, v.vz || 0) > 2.5 && (v.y == null || v.y - surfaceY(v.x, v.z) < 2.5)) {
        const dx = v.x - px, dz = v.z - pz, L2 = dx * dx + dz * dz; if (L2 < 900) { // ignora teleporte
          const x0 = Math.min(px, v.x) - 3, x1 = Math.max(px, v.x) + 3, z0 = Math.min(pz, v.z) - 3, z1 = Math.max(pz, v.z) + 3;
          for (let gx = Math.floor(x0 / 8); gx <= Math.floor(x1 / 8); gx++) for (let gz = Math.floor(z0 / 8); gz <= Math.floor(z1 / 8); gz++) { const gl = this.grid.get(gx + ',' + gz); if (!gl) continue;
            for (const it of gl) { if (it.down) continue; let u = L2 > 1e-6 ? ((it.x - px) * dx + (it.z - pz) * dz) / L2 : 1; u = Math.max(0, Math.min(1, u)); const ex = px + dx * u - it.x, ez = pz + dz * u - it.z;
              if (ex * ex + ez * ez < 2.1 * 2.1) { const sp = Math.hypot(v.vx || 0, v.vz || 0); this.breakTree(it, sp > 0.1 ? v.vx : dx, sp > 0.1 ? v.vz : dz, sp); if (v.vx != null) { v.vx *= 0.84; v.vz *= 0.84; } } /* speed é só leitura (hypot de vx/vz) */ } }
        }
      }
    } else { this._vx = this._vz = null; }
    const cx = camera.position.x, cz = camera.position.z;
    for (let n = this.falling.length - 1; n >= 0; n--) { const f = this.falling[n]; f.t += dt;
      if (f.ang < 1.48) { f.w += dt * (2.2 + 4.5 * Math.sin(f.ang + 0.15)); f.ang = Math.min(1.48, f.ang + f.w * dt); if (f.ang >= 1.48) { f.w = 0; f.land = f.t; } }
      f.slide = Math.max(0, f.slide - dt * 3); f.mesh.position.x += f.dx * f.slide * dt; f.mesh.position.z += f.dz * f.slide * dt;
      f.mesh.quaternion.setFromAxisAngle(f.axis, f.ang + (f.land ? Math.sin(Math.min(1, (f.t - f.land) * 4) * Math.PI) * 0.06 : 0)).multiply(f.q0);
      const fade = f.land ? Math.max(0, 1 - Math.max(0, f.t - f.land - 2.2) / 1.0) : 1; f.mat.opacity = fade; f.stump.material.opacity = fade;
      if (fade <= 0) { this.g.remove(f.mesh, f.stump); f.mat.dispose(); f.stump.material.dispose(); this.falling.splice(n, 1); } }
    this._rb = (this._rb || 0) + dt; if (this._rb > 1) { this._rb = 0; const now = this.t; // volta a árvore depois de ~40 s, só longe da câmera
      for (const it of this.inst) if (it.down && now > it.back && Math.hypot(it.x - cx, it.z - cz) > 70) { it.down = false; it.im.setMatrixAt(it.i, it.m); it.im.instanceMatrix.needsUpdate = true; } }
  }
  breakTree(it, dx, dz, spd) {
    it.down = true; it.back = this.t + 40; this.broken++;
    const Z = new THREE.Matrix4().makeScale(0, 0, 0); it.im.setMatrixAt(it.i, Z); it.im.instanceMatrix.needsUpdate = true;
    if (this.falling.length >= 8) { const o = this.falling.shift(); this.g.remove(o.mesh, o.stump); o.mat.dispose(); o.stump.material.dispose(); }
    const mat = this.greenM.clone(); mat.transparent = true; mat.depthWrite = true;
    const mesh = new THREE.Mesh(this.geos[it.sp], mat); const p = new THREE.Vector3(), q0 = new THREE.Quaternion(), sc = new THREE.Vector3(); it.m.decompose(p, q0, sc);
    const cut = it.sp === 'palm' ? 0.5 : 0.4; mesh.position.set(p.x, p.y + cut * sc.y, p.z); mesh.scale.copy(sc); mesh.position.y -= 0; // tronco estala logo acima do chão
    const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; const axis = new THREE.Vector3(dz, 0, -dx); // cai para a frente do carro
    if (!this.stumpG) { this.stumpG = paint(new THREE.CylinderGeometry(0.2, 0.3, 0.55, 6).translate(0, 0.27, 0), C.trunk); }
    const stump = new THREE.Mesh(this.stumpG, mat.clone()); stump.position.copy(p); stump.scale.copy(sc);
    this.g.add(mesh, stump); this.falling.push({ mesh, stump, mat, axis, q0: q0.clone(), ang: 0.08, w: 0.6 + Math.min(2.5, spd * 0.06), t: 0, land: 0, dx, dz, slide: Math.min(4, spd * 0.12) });
    this.crack(it.x, it.z);
  }
  crack(x, z) { // estalo de madeira + folhas balançando, tudo sintetizado (WebAudio, sem arquivo de som)
    const A = this.G.audio; this.sfxN++; if (!A || !A.ok || !A.ctx || A.hold) return; const c = A.ctx, t = c.currentTime, out = A.bus || A.master; if (!out) return;
    const cam = this._cam || null; const d = cam ? Math.hypot(cam.position.x - x, cam.position.z - z) : 0; const vol = Math.max(0.15, Math.min(1, 14 / (d + 6)));
    const nz = (t0, dur, g, type, f, Q) => { const s = c.createBufferSource(); s.buffer = A.noiseBuf; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = Q || 1; const gn = c.createGain(); gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(g * vol, t0 + 0.004); gn.gain.exponentialRampToValueAtTime(0.0008, t0 + dur); s.connect(fl); fl.connect(gn); gn.connect(out); s.start(t0, Math.random()); s.stop(t0 + dur + 0.05); };
    for (let i = 0; i < 6; i++) nz(t + i * (0.025 + Math.random() * 0.03), 0.05 + Math.random() * 0.05, 0.5 - i * 0.05, 'bandpass', 900 + Math.random() * 1600, 3); // estalos secos
    const o = c.createOscillator(), og = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.25); og.gain.setValueAtTime(0.25 * vol, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(og); og.connect(out); o.start(t); o.stop(t + 0.32); // tronco
    nz(t + 0.05, 0.9, 0.22, 'highpass', 3200, 0.7); nz(t + 0.25, 0.7, 0.16, 'bandpass', 5200, 0.8); // folhas
    nz(t + 0.75, 0.35, 0.3, 'lowpass', 260, 1); // baque na grama
  }
  info() { return { built: this.built, broken: this.broken, falling: this.falling.length, breakable: this.inst.length, holos: this.holos.length, trees: this.trees, chunks: this.chunks.length, turbine: !!this.rotor, turbTop: this.turbTop && Math.round(this.turbTop) }; }
}
