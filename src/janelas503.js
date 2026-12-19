// t503: janelas 3D nos prédios da orla (frente para a praia): cada janela mostra um apartamento com profundidade
// (interior mapping no shader: paredes, piso, teto, TV brilhando, armários, sofá, abajur e quadro) e, em algumas, a
// silhueta de um morador andando. De dia o vidro reflete o céu e o interior fica na penumbra; à noite muitas luzes acendem.
// Tudo procedural (sem textura nem arquivo). Uma malha por trecho de ~200 m e só perto da câmera: longe fica a fachada antiga.
// Carregado só depois do Play (hub t483.js). Sem innerHTML.
import * as THREE from 'three';
import { DECO } from './world.js';

const VS = 'attribute vec3 aCol; attribute vec2 aLoc; attribute vec2 aDim; attribute float aSeed; varying vec3 vCol; varying vec2 vLoc; varying vec2 vDim; varying float vSeed; varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){ vCol = aCol; vDim = aDim; vLoc = aLoc; vSeed = aSeed; vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}';
const FS = [
  'uniform float uT; uniform float uNight; uniform vec3 uSky; uniform vec3 uN; uniform vec3 uR; varying vec3 vCol; varying vec2 vLoc; varying vec2 vDim; varying float vSeed; varying vec3 vW;',
  '#include <fog_pars_fragment>',
  'float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
  'float box(vec2 p, vec2 a, vec2 b){ return step(a.x, p.x) * step(p.x, b.x) * step(a.y, p.y) * step(p.y, b.y); }',
  'void main(){',
  '  const float CW = 3.0; const float FH = 3.5; const float Y0 = 3.6; const float D = 4.2;',
  '  vec2 L = vec2(vLoc.x, vLoc.y - Y0); vec2 cell = floor(L / vec2(CW, FH)); vec2 f = L - cell * vec2(CW, FH);',
  '  float wx0 = 0.55, wx1 = CW - 0.55, wy0 = 0.55, wy1 = 2.85; float inWin = box(f, vec2(wx0, wy0), vec2(wx1, wy1)) * step(-0.01, cell.x) * step((cell.x + 1.0) * CW, vDim.x + 0.01) * step(-0.01, cell.y) * step((cell.y + 1.0) * FH - 0.6, vDim.y);',
  '  float frame = inWin * (1.0 - box(f, vec2(wx0 + 0.07, wy0 + 0.07), vec2(wx1 - 0.07, wy1 - 0.07))) + inWin * box(f, vec2(CW * 0.5 - 0.03, wy0), vec2(CW * 0.5 + 0.03, wy1));',
  '  float day = 1.0 - uNight; vec3 wall = vCol * (0.42 + 0.5 * day) * (0.93 + 0.07 * h1(floor(vLoc * 4.0)));',
  '  vec3 col;',
  '  if (inWin < 0.5 || frame > 0.5) { col = frame > 0.5 ? vec3(0.95, 0.95, 0.92) * (0.35 + 0.6 * day) : wall; }',
  '  else {',
  '    float r = h1(cell + vSeed * 17.0); float r2 = h1(cell * 1.7 + vSeed * 3.1); float r3 = h1(cell * 2.3 + 9.0 + vSeed);',
  '    float lit = step(0.35, r) * smoothstep(0.25, 0.75, uNight) + step(0.75, r) * 0.25 * day; lit = clamp(lit, 0.0, 1.0);',
  '    vec3 V = normalize(vW - cameraPosition); vec3 d = vec3(dot(V, uR), V.y, -dot(V, uN)); d.z = max(d.z, 0.02);',
  '    vec2 p = vec2((f.x - wx0) / (wx1 - wx0) * CW, (f.y - wy0) / (wy1 - wy0) * 2.8); vec3 o = vec3(p, 0.0); float RW = CW, RH = 2.8;',
  '    float tx = d.x > 0.0 ? (RW - o.x) / d.x : -o.x / min(d.x, -1e-4); float ty = d.y > 0.0 ? (RH - o.y) / d.y : -o.y / min(d.y, -1e-4); float tz = D / d.z;',
  '    float t = min(tz, min(tx, ty)); vec3 hp = o + d * t;',
  '    vec3 wc = mix(vec3(0.92, 0.88, 0.80), vec3(0.75, 0.86, 0.95), r2); vec3 c;',
  '    float tvOn = step(0.4, r3);',
  '    if (t == tz) { vec2 q = hp.xy; c = wc;',  // parede do fundo com móveis
  '      c = mix(c, vec3(0.45, 0.30, 0.20), box(q, vec2(0.15, 0.0), vec2(1.15, 1.9)));', // armário
  '      c = mix(c, vec3(0.30, 0.20, 0.14), box(q, vec2(0.62, 0.1), vec2(0.68, 1.8)));',
  '      vec3 tv = mix(vec3(0.2, 0.6, 1.0), vec3(1.0, 0.4, 0.7), 0.5 + 0.5 * sin(uT * 2.3 + r * 30.0)) * (0.7 + 0.3 * sin(uT * 13.0 + r * 9.0));',
  '      c = mix(c, vec3(0.05), box(q, vec2(1.55, 0.95), vec2(2.65, 1.65)));', // TV
  '      c = mix(c, tv * 1.6, tvOn * box(q, vec2(1.62, 1.0), vec2(2.58, 1.6)));',
  '      c = mix(c, vec3(0.35, 0.25, 0.2), box(q, vec2(1.4, 0.0), vec2(2.8, 0.55)));', // rack
  '      c = mix(c, vec3(0.9, 0.75, 0.4) * (1.0 + lit), box(q, vec2(2.85, 0.0), vec2(2.92, 1.3)) + step(length((q - vec2(2.88, 1.45)) * vec2(1.0, 1.4)), 0.17));', // abajur
  '      c = mix(c, vec3(0.2, 0.5, 0.6), box(q, vec2(0.25, 2.1), vec2(0.95, 2.55)));', // quadro
  '    } else if (t == ty) { c = d.y < 0.0 ? mix(vec3(0.55, 0.38, 0.24), vec3(0.62, 0.45, 0.3), step(0.5, fract(hp.x * 2.5))) : vec3(0.93) * (1.0 + lit * 0.4 * (1.0 - smoothstep(0.0, 0.8, length(hp.xz - vec2(1.5, 2.0)))));', // piso / teto com luz
  '    } else { c = wc * 0.88; c = mix(c, vec3(0.6, 0.35, 0.4), box(vec2(hp.z, hp.y), vec2(1.2, 0.0), vec2(3.4, 0.75)));', // parede lateral com sofá
  '      c = mix(c, vec3(0.9, 0.8, 0.5), box(vec2(hp.z, hp.y), vec2(1.6, 1.4), vec2(2.4, 2.0))); }', // janela/quadro lateral
  '    float shade = 0.6 + 0.4 * (1.0 - clamp(t / (D * 1.6), 0.0, 1.0));',
  '    vec3 room = c * shade * mix(0.22 + 0.35 * day, 1.25, lit);',
  '    room += tvOn * (1.0 - lit) * uNight * vec3(0.15, 0.25, 0.5) * 0.6;', // brilho da TV no escuro
  '    float ns = step(0.62, r2);', // morador (silhueta)
  '    float zs = 2.0 + r3 * 1.2; float ts = zs / d.z; vec3 sp = o + d * ts;',
  '    if (ns > 0.5 && ts < t) { float xs = RW * (0.5 + 0.36 * sin(uT * (0.25 + r * 0.3) + r * 40.0)); vec2 sq = sp.xy - vec2(xs, 0.0);',
  '      float body = box(sq, vec2(-0.24, 0.0), vec2(0.24, 1.35)) * step(abs(sq.x), 0.24 - max(0.0, sq.y - 1.2) * 0.6); float head = step(length(sq - vec2(0.0, 1.58)), 0.17);',
  '      float s = max(body, head); room = mix(room, room * 0.12 + vec3(0.02), s * (0.55 + 0.45 * lit)); }',
  '    float fr = pow(1.0 - clamp(-dot(V, uN), 0.0, 1.0), 3.0); vec3 refl = mix(uSky, vec3(0.9, 0.95, 1.0), 0.3);',
  '    col = mix(room, refl, clamp(0.12 + fr * 0.6 + day * 0.18 - lit * 0.2, 0.0, 0.85));',
  '  }',
  '  gl_FragColor = vec4(col, 1.0);',
  '#include <fog_fragment>',
  '}'].join('\n');

export class Janelas503 {
  constructor(G) { this.G = G; this.built = false; this.wait = 0; this.chunks = []; this.n = 0; this.lodD = 230; }
  build() {
    this.built = true; const G = this.G, sc = G.scene; if (!sc) return;
    // prédios da orla: frente (+z local) virada para o leste (praia) e encostada na Ocean Drive
    const list = (DECO || []).filter(b => Math.abs(b.ry - Math.PI / 2) < 0.01 && b.cx + b.d / 2 > 280 && b.cx < 320 && b.h > 7);
    this.n = list.length; if (!list.length) return;
    const fog = THREE.UniformsLib.fog;
    const mat = this.mat = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([fog, { uT: { value: 0 }, uNight: { value: 0 }, uSky: { value: new THREE.Color(0x9cc8f0) }, uN: { value: new THREE.Vector3(1, 0, 0) }, uR: { value: new THREE.Vector3(0, 0, -1) } }]), vertexShader: VS, fragmentShader: FS, fog: true, toneMapped: false });
    const groups = new Map();
    for (const b of list) { const k = Math.floor(b.cz / 200); let a = groups.get(k); if (!a) groups.set(k, a = []); a.push(b); }
    for (const [k, arr] of groups) {
      const pos = [], loc = [], colA = [], seed = [], idx = [], dim = []; let zs = 0;
      for (const b of arr) {
        const x = b.cx + b.d / 2 + 0.04, z0 = b.cz + b.w / 2 - 0.2, z1 = b.cz - b.w / 2 + 0.2, y0 = 3.62, y1 = b.h - 0.15; // frente: +x; "direita" de quem olha da praia = -z
        const c = new THREE.Color(b.col); const s = (b.cz * 0.137 + b.h) % 1; const v = pos.length / 3;
        const corners = [[z0, y0, 0], [z1, y0, z0 - z1], [z1, y1, z0 - z1], [z0, y1, 0]];
        const W = b.w - 0.4, rem = W % 3; for (const [z, y, u] of corners) { pos.push(x, y, z); loc.push(u - rem / 2, y); dim.push(W - rem, y1 - 3.6); colA.push(c.r, c.g, c.b); seed.push(s); }
        idx.push(v, v + 1, v + 2, v, v + 2, v + 3); zs += b.cz;
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aLoc', new THREE.Float32BufferAttribute(loc, 2)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(colA, 3)); g.setAttribute('aDim', new THREE.Float32BufferAttribute(dim, 2)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1)); g.setIndex(idx); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat); m.name = 'janelas503'; m.frustumCulled = true; m.visible = false; sc.add(m); this.chunks.push({ m, x: 300, z: zs / arr.length, n: arr.length });
    }
  }
  update(dt, t, camera) {
    const G = this.G; if (!G.started) return; if (!this.built) { const now = performance.now(); if (!this.t0) this.t0 = now; if (now - this.t0 > 1500 && (!G._tryBuild || G._tryBuild())) this.build(); return; } // espera em tempo real (com o aparelho lento o dt é pequeno) if (!this.mat) return;
    const u = this.mat.uniforms; u.uT.value = t; u.uNight.value = (G.env && G.env.night) || 0;
    if (G.scene && G.scene.fog) { u.fogColor.value.copy(G.scene.fog.color); if (G.scene.fog.density != null) u.fogDensity.value = G.scene.fog.density; if (G.scene.fog.near != null) { u.fogNear.value = G.scene.fog.near; u.fogFar.value = G.scene.fog.far; } u.uSky.value.copy(G.scene.fog.color).lerp(this._skyC || (this._skyC = new THREE.Color(0x9cc8f0)), 0.5); }
    const cx = camera.position.x, cz = camera.position.z; let vis = 0;
    for (const c of this.chunks) { const on = Math.hypot(c.x - cx, c.z - cz) < this.lodD + 100; c.m.visible = on; if (on) vis++; }
    this.vis = vis;
  }
  info() { return { built: this.built, prédios: this.n, chunks: this.chunks.length, visíveis: this.vis || 0 }; }
}
