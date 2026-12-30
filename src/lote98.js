// ACDM-98 Nível 1: agrupa malhas com material equivalente (mesmas propriedades, exceto a cor) em THREE.BatchedMesh.
// Carrega depois do JOGAR via src/t483.js (0 KB no download inicial).
// As malhas originais continuam na cena e são atualizadas pelo jogo; só deixam de ser desenhadas (layer 31, que a câmera não usa).
// A cada quadro a matriz/visibilidade/cor de cada instância é sincronizada com a malha original, então objetos que se movem,
// aparecem/somem ou trocam de cor continuam iguais. Se a malha troca de material ou geometria, ou sai da cena, ela volta a ser desenhada normalmente.
import * as THREE from 'three';

const HIDE = 31;
const OK_MAT = new Set(['MeshStandardMaterial', 'MeshBasicMaterial', 'MeshLambertMaterial', 'MeshPhongMaterial', 'MeshPhysicalMaterial']);
const SKIP_KEY = new Set(['uuid', 'id', 'version', 'userData', 'name', '_listeners', 'color']);
const _m = new THREE.Matrix4(), _c = new THREE.Color(), _c2 = new THREE.Color();

function defaultOBC(m) { try { return m.onBeforeCompile === Object.getPrototypeOf(m).onBeforeCompile; } catch (e) { return false; } }

function matKey(m) {
  const props = [];
  for (const key of Object.keys(m).sort()) {
    if (SKIP_KEY.has(key)) continue;
    const v = m[key];
    if (v === null || v === undefined || v === false) continue;
    if (v.isTexture) { props.push(key + ':T' + v.uuid); continue; }
    if (v.isColor) { props.push(key + ':C' + v.getHexString()); continue; }
    if (typeof v === 'object') { if (key === 'defines') props.push('defines:' + JSON.stringify(v)); continue; }
    if (typeof v === 'function') continue;
    props.push(key + ':' + v);
  }
  return m.type + '|' + props.join(';');
}

function attrKey(g) {
  const ks = Object.keys(g.attributes).sort();
  let s = '';
  for (const k of ks) { const a = g.attributes[k]; s += k + a.itemSize + (a.normalized ? 'n' : '') + (a.array && a.array.constructor ? a.array.constructor.name : '') + ','; }
  return s + (g.index ? '|i' : '|n') + (g.morphAttributes && Object.keys(g.morphAttributes).length ? '|morph' : '');
}

// Cor do material vai para um atributo 'color' (cópia da geometria), assim o lote não precisa da textura de cores por instância.
function prepGeo(g) {
  const c = g.clone();
  if (!c.attributes.color) { const n = c.attributes.position.count; const arr = new Float32Array(n * 3).fill(1); c.setAttribute('color', new THREE.BufferAttribute(arr, 3)); }
  c.userData = {};
  return c;
}
function tintGeo(src, dst, col, useVC) {
  const a = dst.attributes.color; if (!a) return;
  const s = useVC ? src.attributes.color : null;
  for (let i = 0; i < a.count; i++) {
    if (s) a.setXYZ(i, s.getX(i) * col.r, s.getY(i) * col.g, s.getZ(i) * col.b);
    else a.setXYZ(i, col.r, col.g, col.b);
  }
  a.needsUpdate = true;
}
function ancestorsVisible(o, scene) {
  let x = o.parent;
  while (x) { if (!x.visible) return false; if (x === scene) return true; x = x.parent; }
  return false; // saiu da cena
}
// Estado dos ancestrais, calculado uma vez por sincronização: 0 fora da cena, 1 oculto, 2 visível.
function parentState(o, scene, cache, path) {
  let x = o.parent, result = 0;
  path.length = 0;
  while (x) {
    if (x === scene) { result = x.visible ? 2 : 1; break; }
    const cached = cache.get(x);
    if (cached !== undefined) { result = cached; break; }
    path.push(x);
    x = x.parent;
  }
  for (let i = path.length - 1; i >= 0; i--) {
    const p = path[i];
    if (result === 2 && !p.visible) result = 1;
    cache.set(p, result);
  }
  return result;
}
function sameColor(d, off, c) {
  return d[off] === Math.fround(c.r) && d[off + 1] === Math.fround(c.g) && d[off + 2] === Math.fround(c.b);
}
function setBatchColor(batch, id, c) {
  const t = batch._colorsTexture;
  if (t && sameColor(t.image.data, id * 4, c)) return;
  batch.setColorAt(id, c);
}
function inScene(o, scene) { let x = o.parent; while (x) { if (x === scene) return true; x = x.parent; } return false; }

export class Lote98 {
  constructor(G) {
    this.G = G;
    this.batches = [];
    this.groups = new Map();
    this._fr = new THREE.Frustum(); this._pm = new THREE.Matrix4(); this._sph = new THREE.Sphere();
    this.evalT = 0;
    this.items = [];
    this.scanT = 0;
    this.scans = 0;
    this.enabled = !/[?&]nolote=1/.test(location.search);
    this.matCache = new Map(); // materiais dos lotes reaproveitados por grupo (nunca liberados: evita programa sumir durante compileAsync)
    this.retired = []; // lotes dissolvidos: liberados só depois de alguns segundos
    this._parents = new Map(); this._path = [];
    this.stats = { batches: 0, meshes: 0, instanced: 0, instances: 0, restored: 0, scans: 0 };
    G.lote98 = this;
    if (typeof window !== 'undefined' && window.MBD) { try { window.MBD.lote98 = () => this.stats; } catch (e) {} }
  }

  eligible(o) {
    if (!o.isMesh || o.isBatchedMesh || o.isSkinnedMesh || o.userData.__lote98 || o.userData.__lote98cand) return false;
    if (o.layers.mask !== 1) return false; // só objetos na layer padrão
    const m = o.material;
    if (!m || Array.isArray(m) || !OK_MAT.has(m.type)) return false;
    if (!defaultOBC(m)) return false;
    if (m.clippingPlanes && m.clippingPlanes.length) return false;
    const g = o.geometry;
    if (!g || !g.attributes || !g.attributes.position) return false;
    if (g.morphAttributes && Object.keys(g.morphAttributes).length) return false;
    if (o.customDepthMaterial || o.customDistanceMaterial) return false;
    if (o.isInstancedMesh && (!o.instanceMatrix || o.instanceMatrix.array.length === 0)) return false;
    // ACDM-103: nada que anda junto de um corpo animado entra em lote (roupas/cabelo/acessórios presos a ossos, o jogador,
    // o animal, efeitos de poder). O lote copia a matriz antes da animação do quadro -> no celular as peças ficavam para trás
    // e o avatar parecia dividido em dois (corpo base na frente, roupas atrás) ou com a calça "rasgada".
    const hg = this.G.hero && this.G.hero.g;
    for (let p = o.parent; p; p = p.parent) { if (p.isBone || p.isSkinnedMesh || p === hg || (p.userData && p.userData.noLote98) || (this.G.powers && p === this.G.powers.fx)) return false; }
    if (o.userData.noLote98 || o.userData.av597) return false;
    return true;
  }

  scan() {
    const G = this.G, scene = G.scene;
    const groups = new Map();
    const mkeys = new Map(), akeys = new Map();
    scene.traverse(o => {
      if (!this.eligible(o)) return;
      let mk = mkeys.get(o.material);
      if (mk === undefined) { mk = matKey(o.material); mkeys.set(o.material, mk); }
      let ak = akeys.get(o.geometry);
      if (ak === undefined) { ak = attrKey(o.geometry); akeys.set(o.geometry, ak); }
      const key = mk + '|A|' + ak + '|ro' + o.renderOrder + '|cs' + (o.castShadow ? 1 : 0) + '|rs' + (o.receiveShadow ? 1 : 0);
      let g = groups.get(key); if (!g) groups.set(key, g = []);
      g.push(o);
    });
    for (const [key, list] of groups) {
      if (list.length < 2) continue;
      const g = this.groups.get(key);
      if (g) { for (const o of list) { g.list.push(o); o.userData.__lote98cand = g; } if (g.b) g.dirty = true; if (g.saved) g.savedInvalid = true; }
      else { const ng = { key, list, b: null, cool: 0 }; for (const o of list) o.userData.__lote98cand = ng; this.groups.set(key, ng); }
    }
    this.scans++;
    this.stats.scans = this.scans;
    this.stats.batches = this.batches.length;
  }

  build(list) {
    const scene = this.G.scene;
    let maxInst = 0, maxV = 0, maxI = 0;
    const geoSeen = new Set();
    const useIC = list.some(o => o.isInstancedMesh && o.instanceColor);
    for (const o of list) {
      const g = o.geometry;
      maxInst += o.isInstancedMesh ? Math.max(1, o.instanceMatrix.count) : 1;
      const gk = useIC ? g.uuid : g.uuid + '|' + o.material.color.getHexString();
      if (!geoSeen.has(gk)) { geoSeen.add(gk); maxV += g.attributes.position.count; maxI += g.index ? g.index.count : 0; }
    }
    if (maxInst < 2) return;
    const src = list[0];
    const mk = matKey(src.material);
    let mat = this.matCache.get(mk);
    if (!mat) { mat = src.material.clone(); mat.color.setRGB(1, 1, 1); mat.vertexColors = true; this.matCache.set(mk, mat); }
    const batch = new THREE.BatchedMesh(maxInst, Math.max(1, maxV), maxI, mat);
    batch.name = 'lote98';
    batch.castShadow = !!src.castShadow; batch.receiveShadow = !!src.receiveShadow;
    batch.renderOrder = src.renderOrder;
    batch.perObjectFrustumCulled = true;
    batch.sortObjects = !!mat.transparent;
    batch.frustumCulled = false; // cada instância já é testada; a caixa do lote inteiro não ajuda
    batch.matrixAutoUpdate = false;
    const geoIds = new Map();
    const b = { batch, items: [], useInstColor: list.some(o => o.isInstancedMesh && o.instanceColor) };
    for (const o of list) {
      // sem cor por instância: cada par (geometria, cor) vira uma geometria do lote com a cor gravada nos vértices
      const gk = b.useInstColor ? o.geometry.uuid : o.geometry.uuid + '|' + o.material.color.getHexString();
      let gid = geoIds.get(gk);
      if (gid === undefined) {
        const pg = prepGeo(o.geometry);
        if (!b.useInstColor) tintGeo(o.geometry, pg, o.material.color, !!o.material.vertexColors);
        gid = batch.addGeometry(pg);
        geoIds.set(gk, gid);
      }
      const n = o.isInstancedMesh ? o.instanceMatrix.count : 1;
      const ids = [];
      for (let i = 0; i < n; i++) ids.push(batch.addInstance(gid));
      const it = { o, b, ids, gid, inst: !!o.isInstancedMesh, mat: o.material, geo: o.geometry, layer: o.layers.mask, last: new Float32Array(16 * n).fill(NaN), lastVis: null, lastCol: o.material.color.getHex(), cr: o.material.color.r, cg: o.material.color.g, cb: o.material.color.b, dead: false };
      if (it.inst) { it.iv = new Uint8Array(n); it.parentM = new Float64Array(16).fill(NaN); }
      o.userData.__lote98 = it;
      o.layers.mask = 1 << HIDE;
      b.items.push(it); this.items.push(it);
      if (o.isInstancedMesh) this.stats.instanced++; else this.stats.meshes++;
      this.stats.instances += n;
    }
    scene.add(batch);
    this.batches.push(b);
    return b;
  }

  restore(it, why) {
    if (it.dead) return;
    this.stats.restoreWhy = this.stats.restoreWhy || {}; this.stats.restoreWhy[why || '?'] = (this.stats.restoreWhy[why || '?'] || 0) + 1;
    it.dead = true;
    const o = it.o;
    o.layers.mask = it.layer;
    if (o.userData.__lote98 === it) delete o.userData.__lote98;
    for (const id of it.ids) { try { it.b.batch.setVisibleAt(id, false); } catch (e) {} }
    this.stats.restored++;
  }

  sync() {
    const scene = this.G.scene;
    const cache = this._parents;
    cache.clear();
    for (const it of this.items) {
      if (it.dead) continue;
      const o = it.o;
      const ps = parentState(o, scene, cache, this._path);
      if (o.material !== it.mat || o.geometry !== it.geo || ps === 0 || o.layers.mask !== (1 << HIDE)) {
        if (o.layers.mask !== (1 << HIDE) && o.userData.__lote98 === it && ps !== 0 && o.material === it.mat && o.geometry === it.geo) { o.layers.mask = 1 << HIDE; }
        else { this.restore(it, o.material !== it.mat ? 'mat' : o.geometry !== it.geo ? 'geo' : ps === 0 ? 'scene' : 'layer'); continue; }
      }
      const batch = it.b.batch;
      const vis = o.visible && ps === 2;
      if (it.inst) {
        if (!vis) {
          if (it.lastVis !== false) {
            for (let i = 0; i < it.ids.length; i++) { batch.setVisibleAt(it.ids[i], false); it.iv[i] = 0; }
          }
          it.lastVis = false;
          continue;
        }
        const n = Math.min(it.ids.length, o.count !== undefined ? o.count : o.instanceMatrix.count);
        const arr = o.instanceMatrix.array, col = o.instanceColor ? o.instanceColor.array : null;
        const mw = o.matrixWorld.elements, pm = it.parentM, L = it.last, iv = it.iv;
        let pc = false;
        for (let k = 0; k < 16; k++) if (pm[k] !== mw[k]) { pc = true; break; }
        if (pc) for (let k = 0; k < 16; k++) pm[k] = mw[k];
        const useIC = it.b.useInstColor;
        for (let i = 0; i < it.ids.length; i++) {
          const id = it.ids[i];
          const v = i < n;
          const prev = iv[i];
          if (prev !== (v ? 2 : 0)) {
            batch.setVisibleAt(id, v);
            iv[i] = v ? 2 : 0;
          }
          if (!v) continue;
          const off = i * 16;
          let ch = pc || prev !== 2;
          if (!ch) {
            for (let k = 0; k < 16; k++) if (L[off + k] !== arr[off + k]) { ch = true; break; }
          }
          if (ch) {
            _m.fromArray(arr, off).premultiply(o.matrixWorld);
            const e = _m.elements;
            const d = batch._matricesTexture.image.data, bo = id * 16;
            let diff = false;
            for (let k = 0; k < 16; k++) {
              if (d[bo + k] !== Math.fround(e[k])) { diff = true; break; }
            }
            if (diff) batch.setMatrixAt(id, _m);
            for (let k = 0; k < 16; k++) L[off + k] = arr[off + k];
          }
          if (useIC) {
            _c.copy(o.material.color); if (col) { _c2.setRGB(col[i * 3], col[i * 3 + 1], col[i * 3 + 2]); _c.multiply(_c2); }
            setBatchColor(batch, id, _c);
          }
        }
        it.lastVis = vis;
      } else {
        const id = it.ids[0];
        if (it.lastVis !== vis) { batch.setVisibleAt(id, vis); it.lastVis = vis; }
        if (!vis) continue;
        const e = o.matrixWorld.elements, L = it.last; let ch = false;
        for (let k = 0; k < 16; k++) if (L[k] !== e[k]) { ch = true; break; }
        if (ch) { batch.setMatrixAt(id, o.matrixWorld); for (let k = 0; k < 16; k++) L[k] = e[k]; }
        const mc = o.material.color;
        if (it.b.useInstColor) { setBatchColor(batch, id, mc); }
        else if ((it.cr !== mc.r || it.cg !== mc.g || it.cb !== mc.b) && it.lastCol !== mc.getHex()) {
          it.lastCol = mc.getHex();
          it.cr = mc.r; it.cg = mc.g; it.cb = mc.b;
          let users = 0; for (const q of it.b.items) if (!q.dead && q.gid === it.gid) users++;
          const range = users === 1 ? batch.getGeometryRangeAt(it.gid) : null;
          const ca = batch.geometry.attributes.color;
          if (range && ca) { // cor mudou: regrava a cor nos vértices dessa geometria do lote
            const src = o.material.vertexColors ? o.geometry.attributes.color : null; const col = o.material.color;
            for (let k = 0; k < range.vertexCount; k++) { const vi = range.vertexStart + k; if (src && k < src.count) ca.setXYZ(vi, src.getX(k) * col.r, src.getY(k) * col.g, src.getZ(k) * col.b); else ca.setXYZ(vi, col.r, col.g, col.b); }
            ca.needsUpdate = true;
          } else this.restore(it, 'color');
        }
      }
    }
    cache.clear();
  }

  visibleCount(g) {
    const cam = this.G.camera, scene = this.G.scene;
    this._pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    this._fr.setFromProjectionMatrix(this._pm);
    let n = 0;
    for (const o of g.list) {
      if (o.userData.__lote98 && o.userData.__lote98.dead) continue;
      if (!o.visible || !ancestorsVisible(o, scene)) continue;
      if (o.frustumCulled !== false) {
        if (o.isInstancedMesh) {
          // a esfera da geometria não cobre as instâncias espalhadas: usa a esfera do próprio InstancedMesh
          if (!o.boundingSphere) { try { o.computeBoundingSphere(); } catch (e) { o.boundingSphere = null; } }
          if (o.boundingSphere) { this._sph.copy(o.boundingSphere).applyMatrix4(o.matrixWorld); if (!this._fr.intersectsSphere(this._sph)) continue; }
        } else {
          const geo = o.geometry;
          if (!geo.boundingSphere) geo.computeBoundingSphere();
          if (geo.boundingSphere) {
            this._sph.copy(geo.boundingSphere).applyMatrix4(o.matrixWorld);
            if (!this._fr.intersectsSphere(this._sph)) continue;
          }
        }
      }
      n++;
      if (n >= 2) return n;
    }
    return n;
  }

  dissolve(g, reusable = false) {
    const b = g.b; if (!b) return;
    const removed = new Set(b.items);
    for (const it of b.items) {
      if (!it.dead) {
        it.dead = true;
        it.suspended = reusable;
        it.o.layers.mask = it.layer;
        if (it.o.userData.__lote98 === it) delete it.o.userData.__lote98;
      } else it.suspended = false;
    }
    let w = 0;
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      if (!removed.has(it)) this.items[w++] = it;
    }
    this.items.length = w;
    b.batch.removeFromParent();
    b.batch.visible = false;
    this.retired.push({ batch: b.batch, t: performance.now(), g, b }); // libera depois (compileAsync do motor92 pode ainda estar consultando programas)
    const k = this.batches.indexOf(b); if (k >= 0) this.batches.splice(k, 1);
    g.b = null;
    if (reusable) { g.saved = b; g.savedInvalid = false; }
    else { g.saved = null; }
    this.stats.dissolved = (this.stats.dissolved || 0) + 1;
  }

  reuse(g, ok) {
    const b = g.saved;
    if (!b || g.savedInvalid) return null;
    const prev = b.items.filter(it => it.suspended);
    if (prev.length !== ok.length) return null;
    const set = new Set(ok);
    for (const it of prev) {
      const o = it.o;
      if (!set.has(o) || o.material !== it.mat || o.geometry !== it.geo || o.layers.mask !== it.layer) return null;
      if (it.lastCol !== o.material.color.getHex()) return null;
    }
    this.retired = this.retired.filter(r => r.b !== b);
    for (const it of prev) {
      it.dead = false; it.suspended = false;
      it.o.userData.__lote98 = it;
      it.o.layers.mask = 1 << HIDE;
      this.items.push(it);
    }
    for (const t of [b.batch._matricesTexture, b.batch._indirectTexture, b.batch._colorsTexture]) {
      if (t && b.gpuReleased) t.needsUpdate = true;
    }
    b.gpuReleased = false;
    b.batch.visible = true;
    this.G.scene.add(b.batch);
    this.batches.push(b);
    g.saved = null;
    this.stats.reused = (this.stats.reused || 0) + 1;
    return b;
  }

  freeRetired() {
    const now = performance.now();
    for (let i = this.retired.length - 1; i >= 0; i--) {
      const r = this.retired[i];
      if (now - r.t < 8000) continue;
      const bt = r.batch;
      bt.geometry.dispose();
      if (bt._matricesTexture) bt._matricesTexture.dispose();
      if (bt._indirectTexture) bt._indirectTexture.dispose();
      if (bt._colorsTexture) bt._colorsTexture.dispose();
      if (r.g && r.g.saved === r.b) r.g.saved = null;
      this.retired.splice(i, 1);
    }
  }

  trimRetiredTextures() {
    const mem = this.G.renderer && this.G.renderer.info && this.G.renderer.info.memory;
    if (!mem || mem.textures <= 360) return;
    // Libera da GPU apenas as texturas dos lotes inativos; mantém os dados para reutilizá-los.
    for (const r of this.retired) {
      if (mem.textures <= 340) break;
      if (r.gpuReleased) continue;
      const bt = r.batch;
      for (const t of [bt._matricesTexture, bt._indirectTexture, bt._colorsTexture]) if (t) t.dispose();
      r.gpuReleased = true;
      if (r.b) r.b.gpuReleased = true;
    }
  }

  evaluate() {
    for (const g of this.groups.values()) {
      const n = this.visibleCount(g);
      if (g.b && g.dirty) { g.dirty = false; this.dissolve(g); } // entraram objetos novos no grupo: refaz o lote com eles
      if (!g.b && n >= 2) {
          const ok = g.list.filter(o => !o.userData.__lote98 && o.material && !Array.isArray(o.material) && inScene(o, this.G.scene));
        if (ok.length < 2) continue;
        try { g.b = this.reuse(g, ok) || this.build(ok) || null; g.saved = g.saved && g.saved !== g.b ? g.saved : null; } catch (e) { this.stats.err = String(e && e.message || e); console.warn('lote98', e); g.b = null; }
      } else if (g.b && n < 2) {
        this.dissolve(g, true);
      }
    }
    this.stats.batches = this.batches.length;
  }

  update(dt) {
    if (!this.enabled) return;
    const G = this.G;
    if (!G.started || !G.scene || !G.camera) return;
    const now = performance.now();
    const novDone = !G.nov || G.nov.loaded;
    if (now >= this.scanT && (novDone || this.scans === 0)) {
      this.scan();
      this.scanT = now + (novDone ? 6000 : 1500);
    }
    this.freeRetired();
    if (now >= this.evalT) { this.evaluate(); this.evalT = now + 700; }
    this.trimRetiredTextures();
    this.sync();
  }
}
