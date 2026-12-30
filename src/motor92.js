// ACDM-92: Motor Anti-Travamento & Realismo Adaptativo.
// Carregado DEPOIS do JOGAR pelo hub src/t483.js (lazy): 0 KB no download inicial.
// 1) Pré-aquecimento progressivo de shaders: quando entram objetos novos na cena (módulos lazy, veículos, NPCs),
//    renderer.compileAsync() prepara os programas novos e espera a GPU terminar usando KHR_parallel_shader_compile
//    quando existe. Quando o programa está pronto, adianta a leitura de uniforms/atributos fora do desenho,
//    para o 1º desenho do objeto não ficar esperando o link do shader (travadinha).
// 2) Nitidez: texturas de cor já carregadas ganham mipmaps trilineares e a anisotropia do nível atual
//    (menos serrilhado visto de lado, custo baixo em GPU móvel).
// 3) Telemetria de picos (spikes) para diagnóstico; a resolução continua com o governador existente
//    (histerese + percentil 90), sem um segundo governador brigando com ele.
// Sem innerHTML, sem eval, sem rede, sem código externo.
import * as THREE from 'three';

export class Motor92 {
  constructor(G) {
    this.G = G; const r = G.renderer;
    this.parallel = false;
    try { const gl = r.getContext(); this.parallel = !!gl.getExtension('KHR_parallel_shader_compile'); } catch (e) { }
    this.stats = { parallel: this.parallel, compileAsync: typeof r.compileAsync === 'function', warmups: 0, warmupSyncMaxMs: 0, settled: 0, programs0: r.info.programs ? r.info.programs.length : 0, programs: 0, texFixed: 0, spikes: 0, frames: 0, maxFrameMs: 0, checkShaderErrors: !(r.debug && r.debug.checkShaderErrors === false) };
    this.children = G.scene.children.length;
    this.pending = true; this.busy = false; this.cool = 0; this.lastT = performance.now();
    this.texDone = false; this.texT = 0;
    G.motor92 = this;
  }
  warm() {
    const G = this.G, r = G.renderer; if (this.busy || !G.scene || !G.camera) return;
    this.busy = true; this.pending = false; const t0 = performance.now();
    let p;
    try {
      if (typeof r.compileAsync === 'function') p = this.compileSafe(r, G.scene, G.camera); // ACDM-99: versão tolerante (material liberado no meio não quebra)
      else { r.compile(G.scene, G.camera); p = Promise.resolve(null); }
    } catch (e) { this.busy = false; this.stats.err = String((e && e.message) || e); return; }
    const sync = performance.now() - t0;
    const s = this.stats; s.warmupSyncMaxMs = Math.max(s.warmupSyncMaxMs, +sync.toFixed(1));
    Promise.resolve(p).catch(() => null).then(set => {
      this.settle(set);
      this.busy = false; this.cool = 6; s.warmups++;
      s.programs = r.info.programs ? r.info.programs.length : 0;
    });
  }
  // ACDM-99: igual ao renderer.compileAsync do three.js, mas se um material for liberado (dispose) enquanto
  // a GPU compila, ele sai da lista em vez de gerar "Cannot read properties of undefined (reading 'isReady')".
  compileSafe(r, scene, camera) {
    const mats = r.compile(scene, camera);
    if (!mats || typeof mats.forEach !== 'function') return Promise.resolve(null);
    const props = r.properties; let par = false; try { par = r.extensions.get('KHR_parallel_shader_compile') !== null; } catch (e) { }
    let tries = 0;
    return new Promise(res => {
      const chk = () => {
        try { mats.forEach(m => { const mp = props.get(m); const pr = mp && mp.currentProgram; if (!pr || typeof pr.isReady !== 'function' || pr.isReady()) mats.delete(m); }); } catch (e) { mats.clear(); }
        if (mats.size === 0 || ++tries > 3000) res(scene); else setTimeout(chk, 10);
      };
      if (par) chk(); else setTimeout(chk, 10);
    });
  }
  // Programas já prontos: busca uniforms/atributos agora, para o 1º desenho não esperar o link do shader.
  settle(set) {
    const props = this.G.renderer.properties; if (!props) return;
    let n = 0;
    const mats = [];
    this.G.scene.traverse(o => { const m = o.material; if (!m) return; if (Array.isArray(m)) { for (const x of m) mats.push(x); } else mats.push(m); });
    try {
      mats.forEach(m => {
        const mp = props.get(m); const prog = mp && mp.currentProgram;
        if (!prog || typeof prog.isReady !== 'function' || !prog.isReady()) return;
        if (prog.getUniforms) prog.getUniforms();
        if (prog.getAttributes) prog.getAttributes();
        n++;
      });
    } catch (e) { this.stats.settleErr = String((e && e.message) || e); }
    this.stats.settled += n;
  }
  fixTextures() {
    const G = this.G; let maxA = 1;
    try { maxA = G.renderer.capabilities.getMaxAnisotropy(); } catch (e) { }
    const want = Math.min(maxA, (G.Q && G.Q.aniso) || 2); const seen = new Set(); let fixed = 0;
    G.scene.traverse(o => {
      if (o.isSprite) return;
      const m = o.material; if (!m) return;
      for (const mm of Array.isArray(m) ? m : [m]) {
        const t = mm && mm.map; if (!t || !t.isTexture || seen.has(t) || t.isVideoTexture || t.isRenderTargetTexture || t.isCanvasTexture) continue; seen.add(t);
        const img = t.image; if (!img || !(img.width >= 64 && img.height >= 64)) continue;
        if (t.generateMipmaps === false) continue;
        let ch = false;
        if (t.minFilter === THREE.LinearFilter) { t.minFilter = THREE.LinearMipmapLinearFilter; ch = true; }
        if (t.anisotropy < want) { t.anisotropy = want; ch = true; }
        if (ch) { t.needsUpdate = true; fixed++; }
      }
    });
    this.stats.texFixed += fixed; this.texDone = true;
  }
  update() {
    const G = this.G; if (!G.started) return;
    const now = performance.now(); const ft = now - this.lastT; this.lastT = now;
    const s = this.stats; s.frames++;
    if (ft > 0 && ft < 5000) { if (ft > 50) s.spikes++; if (ft > s.maxFrameMs) s.maxFrameMs = +ft.toFixed(1); }
    const cc = G.scene.children.length;
    const pc = G.renderer.info.programs ? G.renderer.info.programs.length : 0;
    if (cc !== this.children) { this.children = cc; this.pending = true; }
    if (pc !== this.progsSeen) { if (this.progsSeen !== undefined && !this.busy) this.pending = true; this.progsSeen = pc; }
    if (this.cool > 0) this.cool--;
    if (this.pending && !this.busy && this.cool === 0) this.warm();
    if (!this.texDone) { if (++this.texT > 60) this.fixTextures(); }
    else if (s.frames % 1800 === 0) { this.texDone = false; this.texT = 150; }
  }
}
