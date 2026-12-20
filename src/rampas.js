// t483: Parque de rampas da praia + encontro de carros tunados na areia.
// - 3 rampas de ida e volta (sobe dos dois lados) com uma placa de vidro no topo que mostra FOTOS DA CIDADE
//   (renderizadas uma vez do próprio jogo, 256×128); o carro voa pela placa e ela estoura em cacos (InstancedMesh
//   reaproveitado, física simples, somem em ~3 s); som de vidro procedural; a placa volta sozinha depois (~20 s, longe).
// - 6 carros tunados com adesivos originais (sem marcas) estacionados na areia: dá para entrar e dirigir (pneus de areia).
// Tudo montado só quando você chega perto (geometria pequena, 2-3 chamadas de desenho por rampa).
import * as THREE from 'three';
import { HOOKS, baseGroundY } from './world.js';
import { Vehicle } from './vehicles.js';
import { canvasTex, clamp } from './util.js';

// ---- tema (o Neon Distrito troca só este bloco)
export const RAMPAS = {
  ramps: [{ x: 361, z: 305 }, { x: 361, z: 350 }, { x: 361, z: 395 }], L: 7, H: 1.55, W: 5.6, TOP: 1.2,
  deck: ['#c8a46e', '#b48f5a'], stripe: '#ffd23f', frame: 0xdfe4ea, glassTint: 0xcfefff,
  shots: [ // de onde as fotos da cidade são tiradas (câmera x,y,z → alvo x,y,z)
    [[352, 26, 300], [180, -20, -240]], [[392, 12, 120], [250, 30, 40]], [[300, 40, 610], [320, 10, 300]],
  ],
  fallback: ['SOLARA BAY', 'ORLA', 'PÔR DO SOL'],
  cars: [ // tunados da praia: adesivos originais (texto + número + faixas)
    { type: 'rc_jdm', z: 236, tune: { paint: 0xff6b35, glow: 0x29f0ff, spoiler: 2, kit: true, rim: 0x111111, text: 'MARÉ ALTA', style: 1, accent: 0xffffff, num: 11, livery: 1 } },
    { type: 'rc_gt', z: 242, tune: { paint: 0x1fb5a8, glow: 0xffd23f, spoiler: 1, kit: true, rim: 0xffd23f, text: 'ONDA 7', style: 2, accent: 0x111111, num: 7, livery: 2 } },
    { type: 'rc_muscle', z: 248, tune: { paint: 0xf4f1e8, glow: 0xff4fb8, spoiler: 2, kit: true, rim: 0xc0c6cc, text: 'AREIA BRANCA', style: 0, accent: 0xff4fb8, num: 23, livery: 0 } },
    { type: 'classic', z: 254, tune: { paint: 0xffc61a, glow: 0x45ff9a, spoiler: 0, kit: false, rim: 0xffffff, text: 'SOL NASCENTE', style: 1, accent: 0x2e86c1, num: 3, livery: 3 } },
    { type: 'rc_hyper', z: 260, tune: { paint: 0x7d4dff, glow: 0x29f0ff, spoiler: 2, kit: true, rim: 0xffd23f, text: 'BRISA', style: 2, accent: 0xffffff, num: 88, livery: 1 } },
    { type: 'sport', z: 266, tune: { paint: 0xe63946, glow: 0xffffff, spoiler: 1, kit: true, rim: 0x222222, text: 'CORAL', style: 0, accent: 0xffd23f, num: 5, livery: 2 } },
  ],
  carX: 346, carH: Math.PI / 2, label: '🏁 Rampas de vidro', mapIcon: '🛹',
};
const R = RAMPAS, HALF = R.L + R.TOP / 2;
const inRamp = (r, x, z) => Math.abs(x - r.x) < R.W / 2 && Math.abs(z - r.z) < HALF;
// perfil da rampa: sobe, platô curto no topo, desce (simétrica: dá para pular nos dois sentidos)
export function rampH(r, x, z) { const d = Math.abs(z - r.z); if (d <= R.TOP / 2) return R.H; return Math.max(0, R.H * (1 - (d - R.TOP / 2) / R.L)); }
HOOKS.grounds.push((x, z) => { if (x < 355 || x > 367 || z < 290 || z > 410) return null; for (const r of R.ramps) if (inRamp(r, x, z)) return baseGroundY(x, z) + rampH(r, x, z); return null; });

// som de vidro estourando: estalo grave + chuva de agudos que caem quicando (WebAudio, sem arquivos)
export function glassSound(A, v = 12) {
  if (!A || !A.ok || A.muted) return; const t = A.ctx.currentTime, g = Math.min(0.5, 0.14 + v * 0.018);
  A.noise(t, 0.09, g, 'highpass', 2500, A.bus); A.noise(t, 0.14, g * 0.6, 'lowpass', 500, A.bus);
  for (let k = 0; k < 14; k++) { const tt = t + 0.04 + k * 0.035 + Math.random() * 0.05; A.tone(tt, 2800 + Math.random() * 3600, 0.05 + Math.random() * 0.08, 'sine', g * 0.22 * (1 - k / 16), A.bus, 0.001, 0.06); A.noise(tt, 0.02, g * 0.25 * (1 - k / 16), 'bandpass', 4000 + Math.random() * 3000, A.bus); }
}

export class Rampas {
  constructor(G) {
    this.G = G; this.built = false; this.cars = []; this.ramps = R.ramps.map((r, i) => ({ ...r, i, up: true, downT: 0, prevS: {}, breaks: 0 })); this.breaks = 0; this.jumps = 0; this.shotsDone = 0;
    // carros tunados: estacionados desde o começo (só 6; o Vehicle já tem LOD e é barato parado)
    for (const c of R.cars) { const v = new Vehicle(c.type, G.scene, G.Q, undefined, c.tune); v.place(R.carX, c.z, R.carH); v.parked = true; v.sandTires = true; v.beachTuned = true; v.eventCar = true; v.nitro = 1; G.vehicles.push(v); this.cars.push(v); }
    HOOKS.map.push((g, X, Z) => { g.font = '15px sans-serif'; g.textAlign = 'center'; g.fillText(R.mapIcon, X(361), Z(350) + 5); g.fillText('🏎️', X(R.carX), Z(251) + 5); });
  }
  build() {
    if (this.built) return; this.built = true; const G = this.G, Q = G.Q || {}, lo = Q.level === 'low'; const grp = this.g = new THREE.Group(); G.scene.add(grp);
    const deckT = canvasTex(128, 256, (c, w, h) => { c.fillStyle = R.deck[0]; c.fillRect(0, 0, w, h); c.fillStyle = R.deck[1]; for (let i = 0; i < 16; i++) c.fillRect(0, i * h / 16, w, 2); c.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 400; i++) c.fillRect(Math.random() * w, Math.random() * h, 1, 1);
      c.fillStyle = R.stripe; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(i * w / 6, 0); c.lineTo(i * w / 6 + w / 12, 0); c.lineTo(i * w / 6 + w / 12 - 6, 10); c.lineTo(i * w / 6 - 6, 10); c.fill(); } });
    deckT.wrapS = deckT.wrapT = THREE.RepeatWrapping;
    const deckM = new THREE.MeshStandardMaterial({ map: deckT, roughness: 0.78, side: THREE.DoubleSide }), sideM = new THREE.MeshStandardMaterial({ color: 0x8c949c, roughness: 0.45, metalness: 0.6, side: THREE.DoubleSide });
    const frameM = new THREE.MeshStandardMaterial({ color: R.frame, roughness: 0.3, metalness: 0.8 });
    // geometria da rampa (local: centro no chão, comprida em z)
    const W = R.W / 2, Lh = HALF, T = R.TOP / 2, H = R.H;
    const top = new THREE.BufferGeometry(); const P = [-W, 0, -Lh, W, 0, -Lh, W, H, -T, -W, H, -T, -W, H, T, W, H, T, W, 0, Lh, -W, 0, Lh];
    top.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); top.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 0.45, 0, 0.45, 0, 0.55, 1, 0.55, 1, 1, 0, 1], 2));
    top.setIndex([0, 2, 1, 0, 3, 2, 3, 5, 2, 3, 4, 5, 4, 6, 5, 4, 7, 6]); top.computeVertexNormals();
    const side = new THREE.BufferGeometry(); const S = []; for (const sx of [-W, W]) S.push(sx, 0, -Lh, sx, H, -T, sx, H, T, sx, 0, Lh); side.setAttribute('position', new THREE.Float32BufferAttribute(S, 3));
    side.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6]); side.computeVertexNormals();
    const frame = new THREE.BoxGeometry(0.14, 3.0, 0.14); const beam = new THREE.BoxGeometry(R.W + 0.3, 0.16, 0.16);
    this.glassG = new THREE.PlaneGeometry(R.W, 2.6);
    for (const r of this.ramps) {
      const y0 = baseGroundY(r.x, r.z); const gg = new THREE.Group(); gg.position.set(r.x, y0, r.z); grp.add(gg); r.g = gg;
      const a = new THREE.Mesh(top, deckM); a.receiveShadow = true; a.castShadow = !lo; const b = new THREE.Mesh(side, sideM); gg.add(a, b);
      for (const sx of [-W - 0.1, W + 0.1]) { const f = new THREE.Mesh(frame, frameM); f.position.set(sx, H + 1.5, 0); gg.add(f); } const bm = new THREE.Mesh(beam, frameM); bm.position.set(0, H + 2.95, 0); gg.add(bm);
      // placa de vidro com foto da cidade (começa com um pôster desenhado; troca pela foto quando ela fica pronta)
      const tex = canvasTex(256, 128, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ff9e6d'); gr.addColorStop(0.6, '#ffd8a8'); gr.addColorStop(1, '#2b7fb8'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        c.fillStyle = 'rgba(30,40,60,.75)'; for (let i = 0; i < 18; i++) { const bw = 8 + (i * 37 % 11), bh = 20 + (i * 53 % 60); c.fillRect(i * 14, h * 0.78 - bh, bw, bh); } c.fillStyle = '#fff'; c.font = '700 18px sans-serif'; c.textAlign = 'center'; c.fillText(R.fallback[r.i % R.fallback.length], w / 2, 24); });
      const gm = new THREE.MeshStandardMaterial({ map: tex, color: 0xffffff, roughness: 0.04, metalness: 0.15, transparent: true, opacity: 0.86, side: THREE.DoubleSide, depthWrite: false });
      const gl = new THREE.Mesh(this.glassG, gm); gl.position.set(0, H + 1.4, 0); gg.add(gl); r.glass = gl; r.gm = gm;
    }
    // cacos (um só InstancedMesh para as 3 rampas)
    const shard = new THREE.BufferGeometry(); shard.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.16, 0, -0.12, -0.1, 0, 0.14, -0.08, 0], 3)); shard.computeVertexNormals();
    const sm = new THREE.MeshStandardMaterial({ color: R.glassTint, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
    this.NS = lo ? 70 : 140; this.sh = new THREE.InstancedMesh(shard, sm, this.NS); this.sh.frustumCulled = false; this.sh.count = 0; this.sh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); grp.add(this.sh); this.parts = []; this.pk = 0;
  }
  // fotos da cidade: 1 por quadro, depois de montar (render target pequeno, feito uma vez só)
  shoot() {
    const G = this.G; if (this.shotsDone >= this.ramps.length || !G.renderer) return; const i = this.shotsDone++;
    try {
      const lo = (G.Q || {}).level === 'low'; const rt = new THREE.WebGLRenderTarget(lo ? 192 : 256, lo ? 96 : 128); const [c, l] = R.shots[i % R.shots.length];
      const cam = new THREE.PerspectiveCamera(50, 2, 1, 2500); cam.position.set(...c); cam.lookAt(...l); const r = this.ramps[i]; const was = r.glass.visible; r.glass.visible = false;
      const ren = G.renderer, prev = ren.getRenderTarget(); ren.setRenderTarget(rt); ren.render(G.scene, cam); ren.setRenderTarget(prev); r.glass.visible = was;
      if (r.gm.map && r.gm.map.dispose) r.gm.map.dispose(); r.gm.map = rt.texture; r.gm.needsUpdate = true; r.rt = rt; r.photo = true;
    } catch (e) { /* fica o pôster desenhado */ }
  }
  shatter(r, v, spd) {
    r.up = false; r.downT = 20; r.glass.visible = false; r.breaks++; this.breaks++; const G = this.G;
    const H = R.H, n = Math.min(this.NS, (G.Q || {}).level === 'low' ? 40 : 70); const vx = v ? v.vx : 0, vz = v ? v.vz : 0;
    for (let k = 0; k < n; k++) { const p = this.parts[this.pk] || (this.parts[this.pk] = {}); this.pk = (this.pk + 1) % this.NS;
      Object.assign(p, { x: r.x + (Math.random() - 0.5) * R.W, y: baseGroundY(r.x, r.z) + H + 0.2 + Math.random() * 2.5, z: r.z, vx: vx * (0.3 + Math.random() * 0.4) + (Math.random() - 0.5) * 5, vy: 1 + Math.random() * 4, vz: vz * (0.3 + Math.random() * 0.5) + (Math.random() - 0.5) * 4, rx: Math.random() * 6, ry: Math.random() * 6, wr: (Math.random() - 0.5) * 20, life: 2.4 + Math.random() * 1.2, s: 0.6 + Math.random() * 1.1 }); }
    this.sh.count = this.NS; glassSound(G.audio, spd); if (G.shake) G.shake(0.12); if (G.ui && G.ui.toast && v === G.player.vehicle) G.ui.toast('💥 Vidro estourado! A placa volta daqui a pouco.', 1600);
  }
  update(dt, t, camera) {
    const G = this.G, p = G.player; if (!p || !dt) return; const cx = camera.position.x, cz = camera.position.z; const d = Math.hypot(cx - 361, cz - 350);
    if (!this.built) { if (d < 260) this.build(); else return; }
    this.g.visible = d < 520; if (!this.g.visible) return;
    if (this.shotsDone < this.ramps.length && G.started) this.shoot();
    const pv = p.vehicle, mt = G.monster530 && G.monster530.activeTruck;
    for (const r of this.ramps) {
      // carros (o seu e qualquer outro em movimento) + Big Truck cruzando o topo: pulo + vidro
      const movers = pv ? [pv] : []; for (const c of this.cars) if (c !== pv && Math.abs(c.vf || 0) > 3) movers.push(c);
      for (const v of movers) {
        if (v.spec.boat || v.spec.air) continue; const s = Math.sign(v.z - r.z) || 1, key = v === pv ? 'p' : this.cars.indexOf(v), was = r.prevS[key]; r.prevS[key] = s;
        if (Math.abs(v.x - r.x) > R.W / 2 + 0.6 || Math.abs(v.z - r.z) > 3) continue;
        if (was && was !== s) { const spd = Math.abs(v.vf || Math.hypot(v.vx, v.vz));
          if (spd > 6 && v.airVy == null) { v.airY = Math.max(v.y, baseGroundY(v.x, v.z) + R.H); v.airVy = clamp(spd * 0.34, 6.2, 11.5); this.jumps++; }
          if (r.up && spd > 3 && v.y < baseGroundY(r.x, r.z) + R.H + 3.2) this.shatter(r, v, spd); }
      }
      if (mt) {
        const s = Math.sign(mt.z - r.z) || 1, was = r.prevS['mt']; r.prevS['mt'] = s;
        if (Math.abs(mt.x - r.x) <= R.W / 2 + 1.4 && Math.abs(mt.z - r.z) <= 3.6 && was && was !== s) {
          const spd = Math.hypot(mt.vx || 0, mt.vz || 0);
          if (spd > 6 && (!mt.airborne || (mt.vy || 0) < 4)) {
            mt.y = Math.max(mt.y, baseGroundY(mt.x, mt.z) + R.H);
            mt.vy = clamp(spd * 0.38, 7.8, 13.8);
            mt.airborne = true; mt.airStartY = mt.y; mt.bodyPitch = -0.22; this.jumps++;
          }
          if (r.up && spd > 3) this.shatter(r, mt, spd);
        }
      }
      if (!r.up) { r.downT -= dt; const pd = Math.hypot((pv || p).x - r.x, (pv || p).z - r.z); if (r.downT <= 0 && pd > 25) { r.up = true; r.glass.visible = true; r.gm.opacity = 0; } }
      else if (r.gm.opacity < 0.86) r.gm.opacity = Math.min(0.86, r.gm.opacity + dt * 0.6);
    }
    // cacos
    if (this.sh.count) { let alive = 0; const M = this._m || (this._m = new THREE.Matrix4()), E = new THREE.Euler(), Qn = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
      for (let i = 0; i < this.NS; i++) { const q = this.parts[i]; if (!q || q.life <= 0) { M.makeScale(0, 0, 0); this.sh.setMatrixAt(i, M); continue; } alive++;
        q.life -= dt; q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const gy = baseGroundY(q.x, q.z) + 0.02; if (q.y < gy) { q.y = gy; q.vy *= -0.25; q.vx *= 0.6; q.vz *= 0.6; q.wr *= 0.5; }
        q.rx += q.wr * dt; q.ry += q.wr * 0.7 * dt; E.set(q.rx, q.ry, 0); Qn.setFromEuler(E); const sc = q.s * Math.min(1, q.life / 0.6); M.compose(V.set(q.x, q.y, q.z), Qn, S.set(sc, sc, sc)); this.sh.setMatrixAt(i, M); }
      this.sh.instanceMatrix.needsUpdate = true; if (!alive) this.sh.count = 0; }
  }
}
