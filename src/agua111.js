// ACDM-111 (t632u): física da água com ondas visíveis — iates, lanchas, jet ski e hidroavião.
// Casco arfa/balança conforme as ondas (pelo tamanho), batidas em ondas maiores, spray na proa, "rabo de galo" do jet ski,
// saltos nas cristas, esteira em V com espuma que some com o tempo e spray dos flutuadores do hidroavião.
// Tudo com partículas em pool (1 Points) + espuma instanciada (1 InstancedMesh), materiais compartilhados e nenhuma alocação por quadro.
import * as THREE from 'three';
import { waveH } from './env.js';
import { WATER_Y } from './world.js';

const SPRAY_N = 420, WAKE_N = 190, TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

function foamTex() { // espuma: aglomerados de bolhas brancas suaves, mais densos no centro
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 140; i++) { const a = rnd() * TAU, d = Math.pow(rnd(), 0.7) * 27, r = 1.5 + rnd() * 4.5, px = 32 + Math.cos(a) * d, py = 32 + Math.sin(a) * d;
    const g = x.createRadialGradient(px, py, 0, px, py, r); const al = (0.5 - d / 60) * (0.5 + rnd() * 0.5); g.addColorStop(0, 'rgba(255,255,255,' + al.toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Agua111 {
  constructor(G) {
    this.G = G; G.agua111 = this; this.on = false; this.t = 0;
    this._seed = 12345;
    // spray (pool de partículas)
    const pg = new THREE.BufferGeometry();
    this.sp = new Float32Array(SPRAY_N * 3); this.sv = new Float32Array(SPRAY_N * 3); this.sl = new Float32Array(SPRAY_N); this.sL = new Float32Array(SPRAY_N); this.ss = new Float32Array(SPRAY_N);
    this.sA = new Float32Array(SPRAY_N); this.sS = new Float32Array(SPRAY_N);
    for (let i = 0; i < SPRAY_N; i++) this.sp[i * 3 + 1] = -999;
    this.aPos = new THREE.BufferAttribute(this.sp, 3).setUsage(THREE.DynamicDrawUsage);
    this.aLife = new THREE.BufferAttribute(this.sA, 1).setUsage(THREE.DynamicDrawUsage);
    this.aSize = new THREE.BufferAttribute(this.sS, 1).setUsage(THREE.DynamicDrawUsage);
    pg.setAttribute('position', this.aPos); pg.setAttribute('aLife', this.aLife); pg.setAttribute('aSize', this.aSize);
    pg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.pm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uPx: { value: 600 }, uCol: { value: new THREE.Color(1, 1, 1) } },
      vertexShader: 'attribute float aLife; attribute float aSize; uniform float uPx; varying float vA; void main(){ vA = aLife; vec4 mv = modelViewMatrix*vec4(position,1.); gl_PointSize = aLife > 0.001 ? clamp(aSize*uPx/max(-mv.z,0.5), 1., 96.) : 0.; gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'uniform vec3 uCol; varying float vA; void main(){ vec2 q = gl_PointCoord-0.5; float d = length(q); if (d > 0.5) discard; float a = vA*smoothstep(0.5,0.12,d); gl_FragColor = vec4(uCol*(0.86+0.14*(1.-d*2.)), a*0.62); }',
    });
    this.points = new THREE.Points(pg, this.pm); this.points.frustumCulled = false; this.points.renderOrder = 3; this.points.visible = false; this.points.name = 'agua111Spray';
    this.points.userData.noLote98 = true;
    // esteira / espuma (instanciada, aditiva: escurecer a cor = sumir)
    const wg = new THREE.PlaneGeometry(1, 1); wg.rotateX(-Math.PI / 2);
    this.wm = new THREE.MeshBasicMaterial({ map: foamTex(), color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, fog: true });
    this.wake = new THREE.InstancedMesh(wg, this.wm, WAKE_N); this.wake.frustumCulled = false; this.wake.renderOrder = 2; this.wake.visible = false; this.wake.name = 'agua111Wake';
    this.wake.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.wake.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(WAKE_N * 3), 3); this.wake.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.wake.userData.noLote98 = true;
    const M = this.wake.instanceMatrix.array; for (let i = 0; i < WAKE_N; i++) { M[i * 16 + 15] = 1; M[i * 16 + 5] = 1; }
    this.wx = new Float32Array(WAKE_N); this.wz = new Float32Array(WAKE_N); this.wvx = new Float32Array(WAKE_N); this.wvz = new Float32Array(WAKE_N); this.wr = new Float32Array(WAKE_N);
    this.wa = new Float32Array(WAKE_N); this.wl = new Float32Array(WAKE_N); this.ws0 = new Float32Array(WAKE_N); this.ws1 = new Float32Array(WAKE_N); this.wk = new Float32Array(WAKE_N); this.we = new Float32Array(WAKE_N);
    this.spI = 0; this.wI = 0; this.spAlive = 0; this.wAlive = 0;
    if (G.scene) { G.scene.add(this.points); G.scene.add(this.wake); }
    // estado do casco (só o veículo do jogador)
    this.cur = null; this.pitch = 0; this.roll = 0; this.pv = 0; this.rv = 0; this.hv = 0; this.heave = 0; this.hBp = null; this.slamCd = 0; this.jumpCd = 0; this.jyP = 0; this.dist = 0; this.sprayAcc = 0; this.rtAcc = 0;
    this.pk = 0; this.pDist = 0; this.pAcc = 0;
    this.stat = { kind: null, pitch: 0, roll: 0, pitchAmp: 0, rollAmp: 0, slams: 0, jumps: 0, planeBob: 0, planeOnWater: false, planeSpray: 0, rooster: 0, bow: 0, wakeSpawn: 0 };
    this._amp = new Float32Array(2); this._ampT = 0;
    this.on = true;
  }
  _r() { this._seed = (this._seed * 16807) % 2147483647; return this._seed / 2147483647; }
  spray(x, y, z, vx, vy, vz, life, size) {
    const i = this.spI; this.spI = (i + 1) % SPRAY_N; const k = i * 3;
    this.sp[k] = x; this.sp[k + 1] = y; this.sp[k + 2] = z; this.sv[k] = vx; this.sv[k + 1] = vy; this.sv[k + 2] = vz; this.sl[i] = life; this.sL[i] = life; this.ss[i] = size;
  }
  foam(x, z, vx, vz, rot, life, s0, s1, elong, bright) {
    const i = this.wI; this.wI = (i + 1) % WAKE_N;
    this.wx[i] = x; this.wz[i] = z; this.wvx[i] = vx; this.wvz[i] = vz; this.wr[i] = rot; this.wa[i] = 0; this.wl[i] = life; this.ws0[i] = s0; this.ws1[i] = s1; this.we[i] = elong; this.wk[i] = bright;
    this.stat.wakeSpawn++;
  }
  _burst(x, z, y, n, spd, size) { for (let j = 0; j < n; j++) { const a = this._r() * TAU, s = spd * (0.4 + this._r() * 0.8); this.spray(x + Math.cos(a) * 0.6, y, z + Math.sin(a) * 0.6, Math.cos(a) * s, 2.5 + this._r() * spd * 0.7, Math.sin(a) * s, 0.8 + this._r() * 0.6, size * (0.4 + this._r() * 0.6)); } }

  // ------------------------------------------------------------------ casco do barco (iate / lancha / jet ski)
  _boat(v, dt, t) {
    const sp = v.spec, L = sp.len || 6, Wd = sp.w || 2, small = L < 4.2;
    const fx = Math.sin(v.h), fz = Math.cos(v.h), rx = -fz, rz = fx;
    const x = v.x, z = v.z, hl = L * 0.45, wl = Wd * 0.5;
    const y0 = waveH(x, z, t), hB = waveH(x + fx * hl, z + fz * hl, t), hS = waveH(x - fx * hl, z - fz * hl, t), hP = waveH(x + rx * wl, z + rz * wl, t), hR = waveH(x - rx * wl, z - rz * wl, t);
    const spd = Math.hypot(v.vx || 0, v.vz || 0), vf = v.vf != null ? v.vf : spd;
    const ex = clamp(14 / L, 0.45, 2.6); // casco pequeno sente mais as ondas; iate grande "filtra"
    const wn = TAU / (0.8 + L * 0.055), ze = 0.32; // frequência natural menor no casco grande
    const pitchT = -(hB - hS) / (hl * 2) * ex * 2.2, rollT = (hP - hR) / Wd * ex * 1.1 + (v.steer || 0) * Math.min(Math.abs(vf), 15) * (small ? 0.02 : 0.008);
    // batida: a proa sobe rápido numa crista quando está rápido → pancada (nariz sobe e desce com força)
    const eR = this.hBp == null ? 0 : (hB - this.hBp) / Math.max(dt, 1e-3); this.hBp = hB;
    this.slamCd = Math.max(0, this.slamCd - dt); this.jumpCd = Math.max(0, this.jumpCd - dt);
    const thr = small ? 0.5 : 0.32;
    if (spd > (small ? 9 : 7) && eR > thr && this.slamCd <= 0) {
      const k = clamp(eR * (spd / 14), 0, 3);
      this.pv -= k * (small ? 0.9 : 0.55) / Math.sqrt(L / 6); this.hv += k * (small ? 0.55 : 0.35); this.slamCd = small ? 0.45 : 0.7; this.stat.slams++;
      this._burst(x + fx * hl * 0.9, z + fz * hl * 0.9, WATER_Y + y0 + 0.2, small ? 14 : 22 + Math.round(L * 0.6), 2 + spd * 0.18, small ? 0.5 : 0.35 + L * 0.02);
    }
    // jet ski: salto na crista da onda
    const jy = v.jy || 0;
    if (small && spd > 12 && jy <= 0 && this.jumpCd <= 0 && hB - hS > 0.06 && eR > 0.45) { v.jvy = clamp(2.4 + spd * 0.09 + (hB - hS) * 10, 2.6, 6); this.jumpCd = 1.3; this.stat.jumps++; }
    if (this.jyP > 0.15 && jy <= 0) this._burst(x, z, WATER_Y + y0 + 0.15, 26, 3 + spd * 0.12, 0.55); // pouso: splash
    this.jyP = jy;
    this.pv += ((pitchT - this.pitch) * wn * wn - 2 * ze * wn * this.pv) * dt; this.pitch += this.pv * dt;
    this.rv += ((rollT - this.roll) * wn * wn - 2 * ze * wn * this.rv) * dt; this.roll += this.rv * dt;
    const heT = ((hB + hS + hP + hR) * 0.25 - y0) * 0.8; // casco longo = média das ondas
    this.hv += ((heT - this.heave) * wn * wn - 2 * ze * wn * this.hv) * dt; this.heave += this.hv * dt;
    this.pitch = clamp(this.pitch, small ? -0.2 : -0.3, small ? 0.2 : 0.3); this.roll = clamp(this.roll, -0.28, 0.28); this.heave = clamp(this.heave, -0.6, 0.6);
    const squat = Math.min(Math.abs(vf), 22) * (small ? 0.004 : 0.005); // planeio: proa sobe com a velocidade
    const jp = jy > 0 ? -clamp((v.jvy || 0) * 0.03, -0.25, 0.25) : 0;
    v.pitch = this.pitch - squat + jp; v.roll = this.roll;
    if (v.body) v.body.rotation.set(v.pitch, 0, v.roll);
    if (v.root) v.root.position.y = v.y + this.heave;
    const S = this.stat; S.kind = small ? 'jetski' : v.m106 ? 'iate' : 'barco'; S.pitch = +v.pitch.toFixed(4); S.roll = +v.roll.toFixed(4);
    this._amp[0] = Math.max(this._amp[0], Math.abs(this.pitch)); this._amp[1] = Math.max(this._amp[1], Math.abs(this.roll));
    // ---- efeitos
    const wy = WATER_Y + y0;
    if (spd > 1.5 && jy < 0.3) {
      this.dist += spd * dt; const gap = small ? 0.9 : clamp(Wd * 0.35, 0.9, 2.2);
      while (this.dist > gap) { this.dist -= gap;
        const sx = x - fx * L * 0.48, sz = z - fz * L * 0.48, k = clamp(spd / 18, 0.25, 1), life = small ? 4.5 : 7 + L * 0.03;
        const lat = spd * 0.2 + 0.6; // V da esteira (~19°)
        this.foam(sx + rx * wl * 0.8, sz + rz * wl * 0.8, rx * lat - fx * 0.3, rz * lat - fz * 0.3, v.h + 0.35, life, Wd * 0.45, Wd * 1.1 + spd * 0.1, 1.6, 0.55 * k);
        this.foam(sx - rx * wl * 0.8, sz - rz * wl * 0.8, -rx * lat - fx * 0.3, -rz * lat - fz * 0.3, v.h - 0.35, life, Wd * 0.45, Wd * 1.1 + spd * 0.1, 1.6, 0.55 * k);
        this.foam(sx, sz, -fx * 0.4, -fz * 0.4, v.h + this._r() * 0.6, life * 0.55, Wd * 0.7, Wd * 1.5 + spd * 0.06, 1.2, 0.8 * k); // água revolta da hélice
      }
    }
    // spray da proa (lados)
    if (spd > 5 && jy < 0.3) {
      this.sprayAcc += dt * (spd - 5) * (small ? 5 : 2.5 + Wd * 0.9);
      const bx = x + fx * L * (small ? 0.2 : 0.36), bz = z + fz * L * (small ? 0.2 : 0.36), sz0 = small ? 0.2 : 0.2 + L * 0.008;
      while (this.sprayAcc > 1) { this.sprayAcc -= 1; const sd = this._r() < 0.5 ? -1 : 1, out = 1.5 + spd * 0.11 + this._r() * 1.5, up = 1.6 + spd * (small ? 0.12 : 0.1) * (0.5 + this._r());
        this.spray(bx + rx * wl * sd, wy + 0.25, bz + rz * wl * sd, (v.vx || 0) * 0.55 + rx * out * sd, up, (v.vz || 0) * 0.55 + rz * out * sd, 0.6 + this._r() * 0.6, sz0 * (0.6 + this._r() * 0.9)); this.stat.bow++; }
    }
    // jet ski: "rabo de galo" atrás
    if (small && spd > 4 && jy < 0.6) {
      this.rtAcc += dt * clamp(spd / 20, 0.2, 1) * 150;
      const tx = x - fx * 1.5, tz = z - fz * 1.5;
      while (this.rtAcc > 1) { this.rtAcc -= 1; const j = (this._r() - 0.5) * 0.7;
        this.spray(tx + rx * j * 0.3, wy + 0.3, tz + rz * j * 0.3, (v.vx || 0) * 0.35 - fx * (2 + this._r() * 2) + rx * j, 3.5 + spd * 0.22 * (0.6 + this._r() * 0.6), (v.vz || 0) * 0.35 - fz * (2 + this._r() * 2) + rz * j, 0.7 + this._r() * 0.5, 0.2 + this._r() * 0.3); this.stat.rooster++; }
    }
  }
  _resetBoat() { this.cur = null; this.pitch = this.roll = this.pv = this.rv = this.hv = this.heave = 0; this.hBp = null; this.jyP = 0; }

  // ------------------------------------------------------------------ hidroavião decolando / pousando na água
  _plane(A, dt, t) {
    const fx = Math.sin(A.h), fz = Math.cos(A.h), rx = -fz, rz = fx;
    const onW = !!A.onWater, spd = A.speed != null ? A.speed : Math.hypot(A.vx || 0, A.vz || 0);
    this.pk += ((onW ? 1 : 0) - this.pk) * Math.min(1, dt * (onW ? 6 : 2.5));
    const S = this.stat; S.planeOnWater = onW;
    if (this.pk < 0.01) { S.planeBob = 0; return; }
    const lift = clamp((spd - 6) / 26, 0, 1); // ganha sustentação → ondas mexem menos
    const k = this.pk * (1 - lift * 0.8);
    const x = A.x, z = A.z, y0 = waveH(x, z, t), hF = waveH(x + fx * 2.6, z + fz * 2.6, t), hR = waveH(x - fx * 2.6, z - fz * 2.6, t), hL = waveH(x + rx * 1.8, z + rz * 1.8, t), hD = waveH(x - rx * 1.8, z - rz * 1.8, t);
    const bob = y0 * 0.9 * k, pA = (hF - hR) / 5.2 * 1.4 * k, rA = (hL - hD) / 3.6 * 1.2 * k;
    if (A.root) A.root.position.y = A.y + bob;
    if (A.body) A.body.rotation.set(-((A.pitch || 0) + pA), 0, (A.roll || 0) + rA, 'YXZ');
    S.planeBob = +bob.toFixed(3);
    if (!onW || spd < 2.5) return;
    const wy = WATER_Y + y0, fade = 1 - lift * 0.6;
    // spray dos flutuadores
    this.pAcc += dt * (spd - 2.5) * 5.5 * fade;
    while (this.pAcc > 1) { this.pAcc -= 1; const sd = this._r() < 0.5 ? -1 : 1, out = 1.2 + spd * 0.08 + this._r(), up = 1.2 + spd * 0.09 * (0.5 + this._r());
      const px = x + fx * 0.9 + rx * 1.6 * sd, pz = z + fz * 0.9 + rz * 1.6 * sd;
      this.spray(px + rx * 0.35 * sd, wy + 0.2, pz + rz * 0.35 * sd, (A.vx || 0) * 0.45 + rx * out * sd, up, (A.vz || 0) * 0.45 + rz * out * sd, 0.55 + this._r() * 0.5, 0.2 + this._r() * 0.25); S.planeSpray++; }
    // esteira dos dois flutuadores
    this.pDist += spd * dt;
    while (this.pDist > 1.1) { this.pDist -= 1.1; const lat = spd * 0.16 + 0.5;
      for (const sd of [-1, 1]) this.foam(x - fx * 1.8 + rx * 1.6 * sd, z - fz * 1.8 + rz * 1.6 * sd, rx * lat * sd * 0.6 - fx * 0.2, rz * lat * sd * 0.6 - fz * 0.2, A.h + sd * 0.3, 5.5, 0.9, 2.6 + spd * 0.05, 1.5, 0.5 * fade); }
  }

  // ------------------------------------------------------------------ por quadro
  update(dt, t, camera) {
    const G = this.G; if (!G.player || !dt) return;
    this.t += dt; t = t != null ? t : this.t;
    const pv = G.player.vehicle;
    if (pv && pv.spec && pv.spec.boat && !(pv.driver === false)) { if (this.cur !== pv) { this._resetBoat(); this.cur = pv; this.pitch = pv.pitch || 0; } this._boat(pv, dt, t); }
    else if (this.cur) this._resetBoat();
    const A = G.plane; if (A && (pv === A || (A.onWater && A.speed > 3))) this._plane(A, dt, t); else if (this.pk > 0) { this.pk = 0; this.stat.planeBob = 0; }
    this._ampT += dt; if (this._ampT > 4) { this.stat.pitchAmp = +this._amp[0].toFixed(4); this.stat.rollAmp = +this._amp[1].toFixed(4); this._amp[0] = this._amp[1] = 0; this._ampT = 0; }
    // integra o spray
    let alive = 0; const P = this.sp, V = this.sv;
    for (let i = 0; i < SPRAY_N; i++) { let l = this.sl[i]; if (l <= 0) { if (this.sA[i] !== 0) { this.sA[i] = 0; this.sS[i] = 0; } continue; }
      l -= dt; this.sl[i] = l; const k = i * 3;
      if (l <= 0) { this.sA[i] = 0; this.sS[i] = 0; P[k + 1] = -999; continue; }
      alive++; V[k + 1] -= 9.8 * dt; const drag = Math.exp(-dt * 1.2); V[k] *= drag; V[k + 2] *= drag;
      P[k] += V[k] * dt; P[k + 1] += V[k + 1] * dt; P[k + 2] += V[k + 2] * dt;
      if (P[k + 1] < WATER_Y - 0.3) { this.sl[i] = Math.min(l, 0.08); }
      const u = l / this.sL[i]; this.sA[i] = u < 0.35 ? u / 0.35 : 1; this.sS[i] = this.ss[i] * (1.6 - u * 0.6);
    }
    this.spAlive = alive;
    if (alive || this.points.visible) { this.aPos.needsUpdate = this.aLife.needsUpdate = this.aSize.needsUpdate = true; }
    this.points.visible = alive > 0;
    if (camera && alive) { const h = (G.renderer && G.renderer.domElement && G.renderer.domElement.height) || 800; this.pm.uniforms.uPx.value = h / (2 * Math.tan((camera.fov || 60) * Math.PI / 360)); }
    const night = (G.env && G.env.night) || 0; const lum = 1 - night * 0.62; this.pm.uniforms.uCol.value.setRGB(lum * 0.95, lum * 0.98, lum);
    // esteira
    let wa = 0; const M = this.wake.instanceMatrix.array, C = this.wake.instanceColor.array, tw = t;
    for (let i = 0; i < WAKE_N; i++) { const o = i * 16;
      if (this.wl[i] <= 0) { if (M[o] !== 0 || M[o + 10] !== 0) { M[o] = M[o + 2] = M[o + 8] = M[o + 10] = 0; } continue; }
      let a = this.wa[i] + dt; this.wa[i] = a; const L = this.wl[i];
      if (a >= L) { this.wl[i] = 0; M[o] = M[o + 2] = M[o + 8] = M[o + 10] = 0; C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = 0; continue; }
      wa++; const u = a / L, d = Math.exp(-dt * 0.6); this.wvx[i] *= d; this.wvz[i] *= d; this.wx[i] += this.wvx[i] * dt; this.wz[i] += this.wvz[i] * dt;
      const s = this.ws0[i] + (this.ws1[i] - this.ws0[i]) * Math.sqrt(u), sz = s * this.we[i], c = Math.cos(this.wr[i]), sn = Math.sin(this.wr[i]);
      const x = this.wx[i], z = this.wz[i], y = WATER_Y + waveH(x, z, tw) + 0.1;
      M[o] = c * s; M[o + 1] = 0; M[o + 2] = -sn * s; M[o + 4] = 0; M[o + 5] = 1; M[o + 6] = 0; M[o + 8] = sn * sz; M[o + 9] = 0; M[o + 10] = c * sz; M[o + 12] = x; M[o + 13] = y; M[o + 14] = z;
      const b = this.wk[i] * Math.pow(1 - u, 1.4) * (u < 0.06 ? u / 0.06 : 1) * lum; C[i * 3] = b; C[i * 3 + 1] = b; C[i * 3 + 2] = b;
    }
    this.wAlive = wa;
    if (wa || this.wake.visible) { this.wake.instanceMatrix.needsUpdate = true; this.wake.instanceColor.needsUpdate = true; }
    this.wake.visible = wa > 0;
  }
  info() { return Object.assign({ spray: this.spAlive, wake: this.wAlive, draws: (this.points.visible ? 1 : 0) + (this.wake.visible ? 1 : 0) }, this.stat); }
}
