// t483: aviões de linha modernos no céu (modelos próprios, sem companhias reais): bimotor de corredor único e um
// widebody, asas enflechadas com winglets, motores sob as asas, janelas e cockpit, luzes de navegação (vermelha à
// esquerda, verde à direita, estrobo branco) e rastro de condensação nos que voam alto. Rotas retas passando por
// cima da cidade em alturas diferentes, com curva suave; cada avião é uma malha por material (poucas chamadas).
import * as THREE from 'three';
import { canvasTex } from './util.js';

// ---- tema (o Neon Distrito troca só este bloco)
export const AVIOES = {
  fleet: [
    { kind: 'narrow', name: 'SOLARA AIR', body: 0xf6f7f9, tail: 0xffb703, line: 0x1d5f8a, y: 320, spd: 78 },
    { kind: 'wide', name: 'BRISA LINHAS', body: 0xf4f6f8, tail: 0x2ab3b8, line: 0x0e6b5c, y: 560, spd: 96, trail: true },
    { kind: 'narrow', name: 'MARÉ JET', body: 0xffffff, tail: 0xe63946, line: 0x264653, y: 430, spd: 84 },
  ],
};
function merged(list) { const pos = [], nor = []; for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; }
// asa/estabilizador: trapézio enflechado (no plano xz), espessura t
function wing(root, tip, span, sweep, t, dihedral = 0) { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(-sweep, span); s.lineTo(-sweep - tip, span); s.lineTo(-root, 0); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); g.rotateX(Math.PI / 2); if (dihedral) g.rotateX(-dihedral); return g; }

export class Avioes {
  constructor(G) { this.G = G; this.built = false; this.planes = []; this.passes = 0; }
  makePlane(f, lo) {
    const wide = f.kind === 'wide', L = wide ? 62 : 38, R = wide ? 3.1 : 2.0, S = wide ? 30 : 17.5;
    // fuselagem por torno: nariz arredondado, corpo reto, cauda afilada subindo
    const pts = []; const N = lo ? 10 : 16; for (let i = 0; i <= N; i++) { const u = i / N; const y = -L / 2 + u * L; let r = R; if (u < 0.12) r = R * Math.sqrt(Math.sin((u / 0.12) * Math.PI / 2)); else if (u > 0.72) r = R * (1 - (u - 0.72) / 0.28 * 0.82); pts.push(new THREE.Vector2(Math.max(0.05, r), y)); }
    const fus = new THREE.LatheGeometry(pts, lo ? 10 : 16).rotateZ(-Math.PI / 2); // eixo do avião = +x (nariz em +x)
    const body = [fus];
    // asas, winglets, estabilizadores
    const wr = wide ? 11 : 6.5, wt = wide ? 2.8 : 1.6; for (const s of [1, -1]) { const w = wing(wr, wt, S, wide ? 12 : 7, 0.45, 0.07); if (s < 0) w.scale(1, 1, -1); w.translate(wide ? 4 : 2.2, -R * 0.55, 0); body.push(w);
      const wl = wing(wt, 0.7, wide ? 4.2 : 2.6, 1.6, 0.25); wl.rotateX(-Math.PI / 2 * s); wl.translate((wide ? 4 : 2.2) - (wide ? 12 : 7), -R * 0.55 + S * 0.07, s * S); body.push(wl);
      const h = wing(wide ? 6 : 4, wide ? 2 : 1.4, wide ? 10 : 6.5, wide ? 5 : 3.4, 0.25); if (s < 0) h.scale(1, 1, -1); h.translate(-L / 2 + (wide ? 8 : 5.5), R * 0.25, 0); body.push(h); }
    const tail = wing(wide ? 9 : 6, wide ? 3 : 2, wide ? 12 : 7.5, wide ? 7 : 4.5, 0.4); tail.rotateX(-Math.PI / 2); tail.translate(-L / 2 + (wide ? 9.5 : 6.5), R * 0.6, 0.2);
    // motores sob as asas (nacele + entrada escura)
    const eng = [], dark = []; const er = wide ? 1.6 : 1.05, el = wide ? 6.5 : 4.2; for (const s of [1, -1]) { const ez = s * (wide ? 9.5 : 5.6), ex = (wide ? 4 : 2.2) - (wide ? 4.5 : 2.6) + 2; eng.push(new THREE.CylinderGeometry(er, er * 0.82, el, lo ? 10 : 14).rotateZ(Math.PI / 2).translate(ex, -R * 0.55 - er * 1.05, ez), new THREE.BoxGeometry(2.2, er * 0.9, 0.35).translate(ex - 0.6, -R * 0.55 - er * 0.35, ez));
      dark.push(new THREE.CircleGeometry(er * 0.86, lo ? 10 : 14).rotateY(Math.PI / 2).translate(ex + el / 2 + 0.01, -R * 0.55 - er * 1.05, ez)); }
    // janelas (faixa escura) e para-brisa
    for (const s of [1, -1]) dark.push(new THREE.BoxGeometry(L * 0.64, 0.32, 0.05).translate(-L * 0.04, R * 0.28, s * (R * 0.985)));
    dark.push(new THREE.SphereGeometry(1, 10, 6, -0.6, 1.2, 1.0, 0.45).scale(R * 1.02, R * 1.02, R * 1.02).rotateZ(-Math.PI / 2).rotateX(Math.PI / 2).translate(L / 2 - L * 0.06, R * 0.1, 0));
    const g = new THREE.Group();
    const bm = new THREE.MeshStandardMaterial({ color: f.body, roughness: 0.32, metalness: 0.25 }), tm = new THREE.MeshStandardMaterial({ color: f.tail, roughness: 0.4 }), em = new THREE.MeshStandardMaterial({ color: 0xc9ced4, roughness: 0.3, metalness: 0.7 }), dm = new THREE.MeshStandardMaterial({ color: 0x1b2430, roughness: 0.15, metalness: 0.5 });
    g.add(new THREE.Mesh(merged(body), bm), new THREE.Mesh(tail, tm), new THREE.Mesh(merged(eng), em), new THREE.Mesh(merged(dark), dm));
    // faixa (cheatline) e nome na fuselagem + logo do sol no leme (marca própria do jogo)
    const nameT = canvasTex(512, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#' + f.line.toString(16).padStart(6, '0'); c.font = '800 46px sans-serif'; c.textBaseline = 'middle'; c.fillText(f.name, 8, h / 2); });
    const nm = new THREE.MeshBasicMaterial({ map: nameT, transparent: true, depthWrite: false }); for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(L * 0.32, L * 0.04), nm); p.position.set(L * 0.12, R * 0.62, s * (R + 0.03)); if (s < 0) p.rotation.y = Math.PI; g.add(p); }
    const lineM = new THREE.MeshBasicMaterial({ color: f.line }); for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(L * 0.8, 0.22), lineM); p.position.set(-L * 0.02, -R * 0.05, s * (R + 0.02)); if (s < 0) p.rotation.y = Math.PI; g.add(p); }
    // luzes de navegação e estrobo
    const lg = (c, x, y, z, r) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 6, 4), new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); m.position.set(x, y, z); g.add(m); return m; };
    const tipX = (wide ? 4 : 2.2) - (wide ? 12 : 7) - 0.5; lg(0xff2a2a, tipX, -R * 0.55 + S * 0.07, -S - 0.2, wide ? 1.0 : 0.7); lg(0x2aff6a, tipX, -R * 0.55 + S * 0.07, S + 0.2, wide ? 1.0 : 0.7);
    const strobe = lg(0xffffff, -L / 2 + 1, R * 0.6 + (wide ? 12 : 7.5), 0.2, wide ? 1.2 : 0.9); const beacon = lg(0xff3030, 0, -R - 0.2, 0, wide ? 0.9 : 0.6);
    let trail = null; if (f.trail && !lo) { const fade = canvasTex(256, 8, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.85, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,.2)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }); trail = new THREE.Mesh(new THREE.PlaneGeometry(420, 2.4).rotateX(-Math.PI / 2).translate(-210 - L / 2, 0, 0), new THREE.MeshBasicMaterial({ map: fade, color: 0xffffff, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide })); const t2 = trail.clone(); trail.position.set(0, -R * 0.55 - er, wide ? 9.5 : 5.6); t2.position.set(0, -R * 0.55 - er, -(wide ? 9.5 : 5.6)); g.add(trail, t2); }
    g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    return { g, f, strobe, beacon, L, trail };
  }
  route(P, first) {
    const G = this.G, c = G.camera || { position: { x: 0, z: 0 } }; const a = Math.random() * Math.PI * 2, off = (Math.random() - 0.5) * 1800;
    const cx = (c.position ? c.position.x : 0) + Math.cos(a + Math.PI / 2) * off, cz = (c.position ? c.position.z : 0) + Math.sin(a + Math.PI / 2) * off;
    P.dx = Math.cos(a); P.dz = Math.sin(a); P.cx = cx; P.cz = cz; P.s = first ? -1500 + Math.random() * 3000 : -5200; P.s1 = 5200; P.y = P.f.y + (Math.random() - 0.5) * 80; P.turn = (Math.random() - 0.5) * 0.02;
  }
  build() {
    if (this.built) return; this.built = true; const lo = (this.G.Q || {}).level === 'low'; const fleet = AVIOES.fleet.slice(0, lo ? 2 : 3);
    for (const f of fleet) { const P = this.makePlane(f, lo); this.G.scene.add(P.g); this.route(P, true); this.planes.push(P); }
  }
  update(dt, t, camera) {
    const G = this.G; if (!G.started) return; if (!this.built) { this._t = (this._t || 0) + dt; if (this._t > 8) this.build(); else return; } G.camera = G.camera || camera;
    for (const P of this.planes) {
      P.s += P.f.spd * dt; const a0 = Math.atan2(P.dz, P.dx) + P.turn * dt; P.dx = Math.cos(a0); P.dz = Math.sin(a0);
      const x = P.cx + P.dx * P.s, z = P.cz + P.dz * P.s; P.g.position.set(x, P.y, z); P.g.rotation.set(P.turn * 12, -Math.atan2(P.dz, P.dx), 0, 'YXZ');
      P.strobe.visible = (t * 1.1 + P.L) % 1.2 < 0.08; P.beacon.visible = (t + 0.5) % 1.4 < 0.15;
      const d = Math.hypot(camera.position.x - x, camera.position.z - z); P.g.visible = d < 6500;
      if (d < 700 && !P.heard) { P.heard = true; this.passes++; const A = G.audio; if (A && A.ok && !A.muted) { const tt = A.ctx.currentTime; A.noise(tt, 6, 0.06, 'lowpass', 260, A.bus); A.noise(tt + 0.5, 5, 0.03, 'bandpass', 900, A.bus); } }
      if (P.s > P.s1) { P.heard = false; this.route(P, false); }
    }
  }
}
