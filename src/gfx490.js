// t490 (parte 4): pacote de realismo gráfico carregado DEPOIS do Play (não pesa no download inicial).
// Por nível: baixo = nada; médio = microrrelevo (normal map procedural) nas superfícies ásperas com textura e vidros mais reflexivos;
// alto (PC) = tudo isso + metais refletindo mais o céu + sombra do sol em 4096 quando a GPU aguenta (não em renderizador por software).
// Celular: relevo mais suave, sem sombra maior. Se o jogo cair para o modo leve (G.lightened), desfaz o relevo.
// Textura gerada aqui mesmo (ruído próprio), sem arquivos de terceiros.
import * as THREE from 'three';

function detailNormal(N = 128) {
  // ruído de valor tileável (3 oitavas) → altura → normal
  const h = new Float32Array(N * N); let seed = 4909; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const [cell, amp] of [[8, 0.55], [16, 0.3], [32, 0.15]]) { const g = []; for (let i = 0; i < cell * cell; i++) g.push(R());
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const fx = x / N * cell, fy = y / N * cell, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0; const s = (a, b) => g[((b % cell) * cell) + (a % cell)]; const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      h[y * N + x] += amp * ((s(x0, y0) * (1 - sx) + s(x0 + 1, y0) * sx) * (1 - sy) + (s(x0, y0 + 1) * (1 - sx) + s(x0 + 1, y0 + 1) * sx) * sy); } }
  const d = new Uint8Array(N * N * 4); const k = 3.2;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const L = h[y * N + (x + N - 1) % N], Rr = h[y * N + (x + 1) % N], U = h[((y + N - 1) % N) * N + x], D = h[((y + 1) % N) * N + x]; let nx = (L - Rr) * k, ny = (U - D) * k, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l; const i = (y * N + x) * 4; d[i] = (nx * 0.5 + 0.5) * 255; d[i + 1] = (ny * 0.5 + 0.5) * 255; d[i + 2] = (nz * 0.5 + 0.5) * 255; d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export class Gfx490 {
  constructor(G) {
    this.G = G; const Q = G.Q || {}; this.level = Q.level || 'medium'; this.mobile = /cel|tab|mob|ios|android/i.test(Q.device || '');
    this.on = this.level !== 'low' && !G.lightened; this.done = false; this.touched = []; this.texByRep = new Map();
    this.stats = { level: this.level, mobile: this.mobile, on: this.on, detail: 0, glass: 0, metal: 0, shadow: 0, done: false, undone: false };
    if (this.on) this.base = detailNormal();
  }
  nrmFor(map) { const rx = +(map.repeat.x * 3).toFixed(2), ry = +(map.repeat.y * 3).toFixed(2), key = rx + 'x' + ry; let t = this.texByRep.get(key); if (!t) { t = this.base.clone(); t.repeat.set(rx, ry); t.needsUpdate = true; this.texByRep.set(key, t); } return t; }
  collect() {
    const set = new Set(), noUv = new Set(); this.G.scene.traverse(o => { if (!o.isMesh || !o.material || o.isSkinnedMesh) return; const uv = !!(o.geometry && o.geometry.attributes && o.geometry.attributes.uv); for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m && m.isMeshStandardMaterial && !m.userData.g490) { set.add(m); if (!uv) noUv.add(m); } }); this.noUv = noUv; return [...set];
  }
  fix(m) {
    m.userData.g490 = 1; const hi = this.level === 'high' && !this.mobile; let ch = false;
    if (m.map && !m.normalMap && !m.transparent && m.roughness >= 0.55 && m.map.repeat) { m.normalMap = this.nrmFor(m.map); m.normalScale = new THREE.Vector2(1, 1).multiplyScalar(this.mobile ? 0.22 : 0.38); this.touched.push(m); this.stats.detail++; ch = true; }
    else if (!m.map && !m.normalMap && !m.transparent && m.roughness >= 0.7 && m.metalness < 0.3 && !(this.noUv && this.noUv.has(m)) && !m.vertexColors) { m.normalMap = this.untex || (this.untex = (() => { const t = this.base.clone(); t.repeat.set(6, 6); t.needsUpdate = true; return t; })()); m.normalScale = new THREE.Vector2(1, 1).multiplyScalar(this.mobile ? 0.18 : 0.3); this.touched.push(m); this.stats.detail++; ch = true; }
    else if (m.transparent && m.opacity < 0.85 && !m.map && m.metalness < 0.6) { m.userData.g490r = [m.roughness, m.envMapIntensity]; m.roughness = Math.min(m.roughness, 0.05); m.envMapIntensity = Math.max(m.envMapIntensity, 1.5); this.touched.push(m); this.stats.glass++; }
    else if (hi && m.metalness >= 0.55) { m.userData.g490r = [m.roughness, m.envMapIntensity]; m.envMapIntensity = Math.max(m.envMapIntensity, 1.35); this.touched.push(m); this.stats.metal++; }
    if (ch) m.needsUpdate = true;
  }
  shadows() {
    const G = this.G, r = G.renderer; if (this.level !== 'high' || this.mobile || !r || !r.shadowMap.enabled) return;
    let soft = false; try { const gl = r.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); const s = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ''; soft = /swiftshader|llvmpipe|software/i.test(s || ''); } catch (e) { soft = true; }
    if (soft || r.capabilities.maxTextureSize < 8192) return;
    G.scene.traverse(o => { if (o.isDirectionalLight && o.castShadow && o.shadow.mapSize.x < 4096) { o.shadow.mapSize.set(4096, 4096); if (o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; } if (G.Q) G.Q.shadowSize = 4096; this.stats.shadow = 4096; } });
  }
  undo() { for (const m of this.touched) { if (m.normalMap && this.base && (m.normalMap.source === this.base.source)) { m.normalMap = null; m.needsUpdate = true; } if (m.userData.g490r) { [m.roughness, m.envMapIntensity] = m.userData.g490r; } } this.touched = []; this.on = false; this.stats.on = false; this.stats.undone = true; }
  update() {
    if (!this.on) return; if (this.G.lightened) { this.undo(); return; }
    if (!this.queue) { if (!this.G.started) return; this.queue = this.collect(); this.shadows(); }
    const t0 = performance.now(); for (let k = 0; k < 3 && this.queue.length && (k === 0 || performance.now() - t0 < 3); k++) this.fix(this.queue.pop()); // t506: evita travamento por recompilação de shaders
    if (!this.queue.length && !this.done) { this.done = true; this.stats.done = true; this._rescanT = 0; this._scN = this.G.scene.children.length; }
    if (this.done) { this._rescanT = (this._rescanT || 0) + 1; if (this._rescanT > 1800) { this._rescanT = 0; const cn = this.G.scene.children.length; if (cn !== this._scN) { this._scN = cn; this.queue = this.collect(); this.done = this.queue.length === 0; this.stats.done = this.done; } } }
  }
}
