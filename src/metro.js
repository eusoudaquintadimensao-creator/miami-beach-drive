// t483: Metrô Solara — monotrilho futurista branco (nariz aerodinâmico, corpo liso e curvo, janelas panorâmicas,
// faixas de LED) num viaduto ALTO sobre a baía (≈19 m de vão livre: barcos e jet skis passam por baixo), ligando a
// ilha da praia ao centro do outro lado. Vai e volta sozinho o tempo todo (horário calculado pelo relógio do jogo).
// Embarque pelo elevador da estação (E / botão), ande dentro do trem (2 carros articulados, corredor e lugares virados
// para as janelas), sente para ver a cidade passando e desça na outra estação. Interior e passageiros só existem
// perto do trem. Duas lanchas passam por baixo do viaduto.
import * as THREE from 'three';
import { addBox, HOOKS, surfaceY, WATER_Y } from './world.js';
import { canvasTex } from './util.js';
import { partGeos, poseFor, bodyMat } from './people.js';

// ---- tema (o Neon Distrito troca só este bloco)
export const METRO = {
  z: 215, xA: 42, xB: -280, yB: 21, // estações (centro do trem parado) e topo da viga
  nameA: 'Estação Ilha', nameB: 'Estação Centro', line: 'Metrô Solara · Linha Branca', icon: '🚝',
  body: 0xf7f8fa, glass: 0x10202c, led: 0x7fe9ff, ledDoor: 0x7dffb0, ledWarn: 0xffb35c, beam: 0xf1f2f4, seat: 0x2ab3b8, accent: 0x2ab3b8,
  kioskA: [36, 224], kioskB: [-274, 224], legsA: [-14, 4], legsB: [-4, 14], dwell: 14, vmax: 16, acc: 1.0,
  boats: [{ col: 0xffffff, acc: 0x1d5f8a, ph: 0 }, { col: 0xffe8c2, acc: 0xd8442b, ph: 0.5 }], boatC: [-130, 215], boatR: [62, 110],
};
const M = METRO, LEN = 44, HL = LEN / 2, NOSE = 4.6, W = 3.2, FLOOR = M.yB + 0.5, DOORS = [-14.5, 0, 14.5], TK = 1.27; // t490: vagão 27% mais alto (teto `3,3 m) // t489: trem mais comprido (44 m + narizes)
const D = Math.abs(M.xA - M.xB);
// perfil de viagem (acelera, cruza, freia): distância percorrida em função do tempo
const TA = M.vmax / M.acc, DA = 0.5 * M.acc * TA * TA, TC = Math.max(0, (D - 2 * DA) / M.vmax), TRIP = 2 * TA + TC, CYCLE = 2 * (M.dwell + TRIP);
function along(t) { if (t <= 0) return 0; if (t < TA) return 0.5 * M.acc * t * t; if (t < TA + TC) return DA + M.vmax * (t - TA); const u = Math.min(TA, t - TA - TC); return DA + M.vmax * TC + M.vmax * u - 0.5 * M.acc * u * u; }
// estado do trem no tempo t: posição x, velocidade, parado em qual estação
export function trainAt(t) {
  const c = ((t % CYCLE) + CYCLE) % CYCLE; const dir = Math.sign(M.xB - M.xA);
  if (c < M.dwell) return { x: M.xA, v: 0, at: 'A', left: M.dwell - c };
  if (c < M.dwell + TRIP) { const u = c - M.dwell; const s = along(u); const s2 = along(u + 0.05); return { x: M.xA + dir * s, v: (s2 - s) / 0.05 * dir, at: null, eta: TRIP - u, to: 'B' }; }
  if (c < 2 * M.dwell + TRIP) return { x: M.xB, v: 0, at: 'B', left: 2 * M.dwell + TRIP - c };
  const u = c - 2 * M.dwell - TRIP; const s = along(u); const s2 = along(u + 0.05); return { x: M.xB - dir * s, v: -(s2 - s) / 0.05 * dir, at: null, eta: TRIP - u, to: 'A' };
}
export const METRO_TIMES = { TRIP, CYCLE };
const SKIN = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac, 0x6b3e26], HAIR = [0x1a1110, 0x3b2314, 0x6a4e2a, 0xd8b26e, 0x111111], CLOTH = [0xf8f6f0, 0x23395b, 0x0e6b5c, 0xe9dcc0, 0x3a3f46, 0x8ecae6, 0xff7f6e, 0xf7a8c4, 0xffd166];

function merged(list) { const pos = [], nor = []; for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); g0.dispose(); if (g !== g0) g.dispose(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; }
const bx = (sx, sy, sz, x, y, z) => new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z);

export class Metro {
  constructor(G) {
    this.G = G; this.LEN = LEN; this.built = false; this.ride = null; this.wait = null; this.trips = 0; this.boards = 0; this.passUnder = 0;
    // colunas: em terra barram todo mundo; na água só os barcos (o vão entre elas fica livre)
    this.cols = []; for (let x = 20; x > -256; x -= 34.5) this.cols.push(x);
    for (const x of this.cols) { const land = surfaceY(x, M.z) > -0.45; addBox(x - 0.9, M.z - 0.9, x + 0.9, M.z + 0.9, M.yB, !land); }
    for (const [sx, legs] of [[M.xA, M.legsA], [M.xB, M.legsB]]) for (const o of legs) for (const s of [-1, 1]) { const x = sx + o, z = M.z + s * 3.4, land = surfaceY(x, z) > -0.45; addBox(x - 0.5, z - 0.5, x + 0.5, z + 0.5, FLOOR, !land); }
    HOOKS.map.push((g, X, Z) => { g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(M.xB - 24), Z(M.z)); g.lineTo(X(M.xA + 24), Z(M.z)); g.stroke(); g.font = '15px sans-serif'; g.textAlign = 'center'; g.fillText(M.icon, X(M.kioskA[0]), Z(M.kioskA[1]) + 14); g.fillText(M.icon, X(M.kioskB[0]), Z(M.kioskB[1]) + 14); });
    const card = this.card = document.createElement('div'); card.id = 'metroCard'; card.hidden = true; (document.getElementById('hud') || document.body).appendChild(card);
    card.addEventListener('pointerdown', e => e.stopPropagation()); card.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); this.act(); });
    this.camModes = ['dentro', 'fora', 'janela']; this.camMode = 0; // t492
    const cb = this.camBtn = document.createElement('button'); cb.id = 'trainCamBtn'; cb.type = 'button'; cb.hidden = true; cb.textContent = '🎥 1/3'; cb.title = 'Trocar câmera do trem (N)'; cb.setAttribute('aria-label', 'Trocar câmera do trem');
    Object.assign(cb.style, { position: 'fixed', right: 'calc(env(safe-area-inset-right,0px) + 12px)', top: '50%', transform: 'translateY(-50%)', zIndex: 8, padding: '10px 12px', borderRadius: '14px', border: '2px solid ' + '#' + M.led.toString(16).padStart(6, '0'), background: 'rgba(10,14,24,.62)', color: '#fff', font: '700 15px system-ui,sans-serif', pointerEvents: 'auto' });
    document.body.appendChild(cb); cb.addEventListener('pointerdown', e => e.stopPropagation()); cb.addEventListener('click', e => { e.stopPropagation(); if (this.ride) this.cycleCam(); });
    addEventListener('keydown', e => { if (e.code === 'KeyN' && this.ride && !this.G.paused) { this.cycleCam(); e.preventDefault(); } });
  }
  // ---------------------------------------------------------------- montagem (viaduto, estações, trem, lanchas)
  build() {
    if (this.built) return; this.built = true; const G = this.G, lo = (G.Q || {}).level === 'low', g = this.g = new THREE.Group(); G.scene.add(g);
    const white = lo ? new THREE.MeshStandardMaterial({ color: M.body, roughness: 0.25, metalness: 0.1 }) : new THREE.MeshPhysicalMaterial({ color: M.body, roughness: 0.22, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08 });
    const beamM = new THREE.MeshStandardMaterial({ color: M.beam, roughness: 0.4 }), ledM = new THREE.MeshBasicMaterial({ color: M.led, toneMapped: false }), glassM = new THREE.MeshStandardMaterial({ color: M.glass, roughness: 0.04, metalness: 0.6, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide });
    this.mats = { white, beamM, ledM, glassM };
    // viga do monotrilho + colunas em Y + faixa de LED
    const x0 = M.xB - 26, x1 = M.xA + 26, L = x1 - x0, cx = (x0 + x1) / 2; const yb = M.yB;
    const beam = [bx(L, 1.7, 0.95, cx, yb - 0.85, M.z)], led = [bx(L, 0.06, 0.02, cx, yb - 0.25, M.z + 0.49), bx(L, 0.06, 0.02, cx, yb - 0.25, M.z - 0.49)];
    for (const x of this.cols) { const gy = Math.max(WATER_Y - 3, surfaceY(x, M.z)); const h = yb - 1.7 - gy; beam.push(new THREE.CylinderGeometry(0.55, 0.9, h, 14).translate(x, gy + h / 2, M.z), new THREE.CylinderGeometry(0.75, 0.55, 1.2, 14).translate(x, yb - 2.3, M.z), bx(0.8, 0.5, 2.2, x, yb - 1.9, M.z)); }
    const bm = new THREE.Mesh(merged(beam), beamM); bm.castShadow = !lo; bm.receiveShadow = true; g.add(bm); g.add(new THREE.Mesh(merged(led), ledM));
    // estações: plataformas dos dois lados, cobertura curva branca, vidro, faixas de LED, torre do elevador e quiosque no chão
    for (const [sx, k, nm, legs] of [[M.xA, M.kioskA, M.nameA, M.legsA], [M.xB, M.kioskB, M.nameB, M.legsB]]) {
      const SL = LEN + 16, list = [], gl = [], lg = []; for (const s of [-1, 1]) { list.push(bx(SL, 0.4, 3.2, sx, FLOOR - 0.2, M.z + s * 3.35)); gl.push(bx(SL, 2.4, 0.04, sx, FLOOR + 1.2, M.z + s * 4.95)); lg.push(bx(SL, 0.05, 0.05, sx, FLOOR + 0.02, M.z + s * 1.78)); }
      const roof = new THREE.CylinderGeometry(5.6, 5.6, SL + 2, 28, 1, true, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.55, 1).translate(sx, FLOOR + 4.2, M.z); list.push(roof);
      lg.push(bx(SL + 2, 0.08, 0.08, sx, FLOOR + 4.2, M.z + 5.55), bx(SL + 2, 0.08, 0.08, sx, FLOOR + 4.2, M.z - 5.55));
      for (const px of legs.map(o => sx + o)) { const gy = Math.max(WATER_Y - 3, surfaceY(px, M.z + 3.4)); for (const s of [-1, 1]) list.push(new THREE.CylinderGeometry(0.35, 0.5, FLOOR - gy, 10).translate(px, (FLOOR + gy) / 2, M.z + s * 3.4)); }
      // elevador: torre de vidro até o chão, ao lado do quiosque
      const ky = surfaceY(k[0], k[1]); list.push(bx(2.4, 0.25, k[1] + 1.6 - (M.z + 4.95), k[0], FLOOR - 0.12, (k[1] + 1.6 + M.z + 4.95) / 2), bx(2.8, 0.3, 2.8, k[0], ky + 0.15, k[1] + 3), bx(2.8, 0.3, 2.8, k[0], FLOOR + 3.3, k[1] + 3)); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) list.push(bx(0.12, FLOOR + 3.3 - ky, 0.12, k[0] + a * 1.35, (FLOOR + 3.3 + ky) / 2, k[1] + 3 + b * 1.35));
      gl.push(bx(2.6, FLOOR + 3 - ky, 2.6, k[0], (FLOOR + 3 + ky) / 2, k[1] + 3)); lg.push(bx(0.06, FLOOR + 3.3 - ky, 0.06, k[0] - 1.42, (FLOOR + 3.3 + ky) / 2, k[1] + 1.58));
      const st = new THREE.Mesh(merged(list), white); st.castShadow = !lo; st.receiveShadow = true; g.add(st); g.add(new THREE.Mesh(merged(gl), glassM), new THREE.Mesh(merged(lg), ledM));
      addBox(k[0] - 1.4, k[1] + 1.6, k[0] + 1.4, k[1] + 4.4, FLOOR); // torre do elevador é sólida
      { // t489: marcador bem visível do embarque (anel no chão + facho de luz); ficar dentro dele já chama o metrô
        const mm = new THREE.MeshBasicMaterial({ color: M.led, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
        const ring = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.7, 40).rotateX(-Math.PI / 2), mm); ring.position.set(k[0], ky + 0.06, k[1] - 1.2); g.add(ring);
        const beamG = new THREE.CylinderGeometry(0.35, 0.35, 14, 12, 1, true); const bm2 = new THREE.MeshBasicMaterial({ color: M.led, transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false }); const be = new THREE.Mesh(beamG, bm2); be.position.set(k[0], ky + 7, k[1] - 1.2); g.add(be); (this.marks || (this.marks = [])).push(ring); }
      const sign = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#0d1b24'; c.fillRect(0, 0, w, h); c.fillStyle = '#7fe9ff'; c.fillRect(0, h - 8, w, 8); c.fillStyle = '#fff'; c.font = '800 44px sans-serif'; c.textAlign = 'center'; c.fillText(M.icon + ' ' + nm, w / 2, 56); c.font = '500 26px sans-serif'; c.fillStyle = '#bfefff'; c.fillText(M.line, w / 2, 100); });
      const sm = new THREE.MeshBasicMaterial({ map: sign, toneMapped: false }); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.15), sm); p.position.set(k[0], ky + 3.1, k[1] + 3 + s * 1.5); if (s < 0) p.rotation.y = Math.PI; g.add(p); }
      const big = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.25), sm); big.position.set(sx, FLOOR + 3.6, M.z + 5.0); g.add(big); const big2 = big.clone(); big2.rotation.y = Math.PI; big2.position.z = M.z - 5.0; g.add(big2);
    }
    this.buildTrain(lo); this.buildBoats(lo);
  }
  buildTrain(lo) {
    const { white, ledM, glassM } = this.mats; const tg = this.train = new THREE.Group(); this.g.add(tg);
    const shell = [], dark = [], strip = [];
    // corpo: saia sobre a viga, faixa inferior, teto curvo, colunas finas entre janelas panorâmicas, piso
    shell.push(bx(LEN, 0.9, 1.9, 0, -0.55, 0)); // carenagem que abraça a viga
    for (const s of [-1, 1]) { shell.push(bx(LEN, 1.0, 0.12, 0, 0.5, s * (W / 2 - 0.06))); for (let x = -HL + 1; x <= HL - 1; x += 2.5) if (!DOORS.some(d => Math.abs(x - d) < 1.2)) shell.push(bx(0.12, 1.6, 0.1, x, 1.8, s * (W / 2 - 0.05))); for (const d of DOORS) for (const e of [-1, 1]) shell.push(bx(0.16, 2.2, 0.12, d + e * 0.95, 1.1, s * (W / 2 - 0.05))); }
    shell.push(new THREE.CylinderGeometry(W / 2, W / 2, LEN, 24, 1, true, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.42, 1).translate(0, 2.6, 0));
    shell.push(bx(LEN, 0.16, W - 0.1, 0, -0.08, 0), bx(LEN, 0.6, 0.1, 0, -0.35, W / 2 - 0.1), bx(LEN, 0.6, 0.1, 0, -0.35, -W / 2 + 0.1));
    shell.push(bx(0.3, 2.6, W, 0, 1.3, 0).scale(1, 1, 1)); // anel da articulação (no meio)
    // narizes aerodinâmicos nas duas pontas (meia-elipsoide) + viseira escura
    for (const s of [1, -1]) { const n = new THREE.SphereGeometry(1, 28, 16, Math.PI / 2, Math.PI, 0, Math.PI).scale(NOSE, 1.62, W / 2); if (s < 0) n.rotateY(Math.PI); n.translate(s * HL, 1.25, 0); shell.push(n);
      const v = new THREE.SphereGeometry(1.01, 24, 10, Math.PI / 2, Math.PI, 0.45, 0.62).scale(NOSE, 1.62, W / 2 * 0.98); if (s < 0) v.rotateY(Math.PI); v.translate(s * HL, 1.25, 0); dark.push(v);
      strip.push(bx(0.05, 0.05, W * 0.7, s * (HL + NOSE * 0.86), 0.62, 0)); }
    // faixas de LED: linha de cintura, beira do teto e contorno das portas
    for (const s of [-1, 1]) { strip.push(bx(LEN, 0.05, 0.02, 0, 0.98, s * (W / 2 + 0.005)), bx(LEN, 0.04, 0.02, 0, 2.62, s * (W / 2 - 0.02))); }
    const body = new THREE.Mesh(merged(shell).scale(1, TK, 1), white); body.castShadow = true; tg.add(body);
    const visor = new THREE.Mesh(merged(dark).scale(1, TK, 1), new THREE.MeshStandardMaterial({ color: 0x0b1620, roughness: 0.05, metalness: 0.8 })); tg.add(visor);
    tg.add(new THREE.Mesh(merged(strip).scale(1, TK, 1), ledM));
    // janelas panorâmicas (vidro dos dois lados, de ponta a ponta)
    const gw = []; for (const s of [-1, 1]) gw.push(bx(LEN, 1.6, 0.03, 0, 1.8, s * (W / 2 - 0.02))); const glass = new THREE.Mesh(merged(gw).scale(1, TK, 1), glassM); tg.add(glass);
    // portas: faixa de LED verde (aberta) / âmbar (fechando)
    const dl = []; for (const d of DOORS) for (const s of [-1, 1]) dl.push(bx(1.8, 0.05, 0.03, d, 2.25, s * (W / 2 + 0.02))); this.doorM = new THREE.MeshBasicMaterial({ color: M.ledDoor, toneMapped: false }); tg.add(new THREE.Mesh(merged(dl).scale(1, TK, 1), this.doorM));
    this.inner = new THREE.Group(); tg.add(this.inner); this.innerBuilt = false;
    // farol / lanterna
    this.headM = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }); this.tailM = new THREE.MeshBasicMaterial({ color: 0xff3344, toneMapped: false });
    for (const s of [1, -1]) { const hm = new THREE.Mesh(bx(0.06, 0.08, 1.4, 0, 0, 0), s > 0 ? this.headM : this.tailM); hm.position.set(s * (HL + NOSE * 0.93), 0.9, 0); hm.userData.s = s; tg.add(hm); (this.lamps || (this.lamps = [])).push(hm); }
  }
  // interior: piso claro, teto com LED, assentos virados para as janelas, barras, passageiros (instanciados)
  buildInner() {
    if (this.innerBuilt) return; this.innerBuilt = true; const inner = this.inner, own = this.own = [];
    const floorT = canvasTex(64, 256, (c, w, h) => { c.fillStyle = '#d9dde1'; c.fillRect(0, 0, w, h); c.fillStyle = '#7fe9ff'; c.fillRect(0, 0, 3, h); c.fillRect(w - 3, 0, 3, h); c.fillStyle = 'rgba(0,0,0,.05)'; for (let i = 0; i < 300; i++) c.fillRect(Math.random() * w, Math.random() * h, 1, 1); }); floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(1, 8);
    const fm = new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.6 }); const fl = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.25, LEN).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(0, 0.01, 0), fm); inner.add(fl); own.push(fm, floorT, fl.geometry);
    const ceil = new THREE.Mesh(bx(LEN, 0.04, W - 0.3, 0, 2.58 * TK, 0), new THREE.MeshStandardMaterial({ color: 0xf2f4f6, roughness: 0.7, side: THREE.DoubleSide })); inner.add(ceil); own.push(ceil.geometry, ceil.material);
    const ledL = new THREE.Mesh(merged([bx(LEN - 1, 0.03, 0.12, 0, 2.55 * TK, 0.55), bx(LEN - 1, 0.03, 0.12, 0, 2.55 * TK, -0.55)]), new THREE.MeshBasicMaterial({ color: 0xeafcff, toneMapped: false })); inner.add(ledL); own.push(ledL.geometry, ledL.material);
    // assentos: fileiras dos dois lados, virados para o vidro (para ver a cidade)
    const seats = this.seats = []; for (let x = -HL + 1.6; x <= HL - 1.6; x += 0.85) { if (DOORS.some(d => Math.abs(x - d) < 1.5)) continue; for (const s of [-1, 1]) seats.push({ x, z: s * 1.02, h: s > 0 ? 0 : Math.PI, s }); }
    const shellG = merged([bx(0.5, 0.08, 0.48, 0, 0.44, 0), bx(0.5, 0.62, 0.07, 0, 0.75, -0.26), new THREE.CylinderGeometry(0.05, 0.08, 0.42, 8).translate(0, 0.21, -0.05)]); const cushG = merged([bx(0.44, 0.06, 0.42, 0, 0.51, 0.01), bx(0.44, 0.5, 0.05, 0, 0.78, -0.21)]); own.push(shellG, cushG);
    const cushM = new THREE.MeshStandardMaterial({ color: M.seat, roughness: 0.75 }); own.push(cushM);
    const mk = (geo, mat, n) => { const im = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); im.count = n; im.receiveShadow = true; inner.add(im); own.push(im); return im; };
    const A = mk(shellG, this.mats.white, seats.length), B = mk(cushG, cushM, seats.length); const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
    seats.forEach((st, i) => { q.setFromAxisAngle(up, st.h); mtx.compose(P.set(st.x, 0, st.z - st.s * 0.1), q, S); A.setMatrixAt(i, mtx); B.setMatrixAt(i, mtx); });
    // balcão de apoio sob a janela (na frente dos assentos) e barras verticais no corredor
    const bar = merged([bx(LEN - 2, 0.04, 0.22, 0, 0.98, 1.42), bx(LEN - 2, 0.04, 0.22, 0, 0.98, -1.42)]); const barM = new THREE.MeshStandardMaterial({ color: 0xc9ced4, roughness: 0.3, metalness: 0.8 }); const bm = new THREE.Mesh(bar, barM); inner.add(bm); own.push(bar, barM);
    const poles = []; for (let x = -HL + 3; x < HL - 2; x += 3.2) poles.push(new THREE.CylinderGeometry(0.025, 0.025, 2.56 * TK, 8).translate(x, 1.28 * TK, 0)); const pm = new THREE.Mesh(merged(poles), barM); inner.add(pm); own.push(pm.geometry);
    // painel de destino nas pontas
    this.destT = canvasTex(512, 96, () => {}); this.drawDest('—'); const dm = new THREE.MeshBasicMaterial({ map: this.destT, toneMapped: false }); own.push(this.destT, dm); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.34), dm); p.position.set(s * (HL - 0.6), 2.3 * TK, 0); p.rotation.y = -s * Math.PI / 2; inner.add(p); own.push(p.geometry); }
    // passageiros: sentados olhando a vista e alguns em pé perto das portas
    const R = (k) => { const x = Math.sin(k * 12.9898) * 43758.5453; return x - Math.floor(x); };
    const npcs = this.npcs = []; seats.forEach((st, i) => { if (R(i + 3) < 0.36) { npcs.push({ x: st.x, z: st.z, h: st.h, mode: 'sit', ph: R(i) * 6, man: R(i + 7) < 0.5 }); st.taken = true; } });
    for (const d of DOORS) if (R(d + 50) < 0.8) npcs.push({ x: d + 0.4, z: 0.9, h: -Math.PI / 2, mode: R(d) < 0.5 ? 'phone' : 'chat', ph: R(d + 9) * 6, man: R(d + 4) < 0.5 });
    const GG = partGeos(), mat = bodyMat(0.78); own.push(mat); const n = npcs.length; const Pp = this.parts = { torso: mk(GG.torso, mat, n), head: mk(GG.head, mat, n), hair: mk(GG.hair, mat, n), legs: mk(GG.leg, mat, n * 2), arms: mk(GG.arm, mat, n * 2) };
    const col = new THREE.Color(); npcs.forEach((p, i) => { Pp.torso.setColorAt(i, col.set(CLOTH[Math.floor(R(i + 60) * CLOTH.length)])); Pp.head.setColorAt(i, col.set(SKIN[Math.floor(R(i + 50) * SKIN.length)])); Pp.hair.setColorAt(i, col.set(HAIR[Math.floor(R(i + 80) * HAIR.length)])); const pants = CLOTH[Math.floor(R(i + 70) * CLOTH.length)]; for (const k of [0, 1]) { Pp.legs.setColorAt(i * 2 + k, col.set(pants)); Pp.arms.setColorAt(i * 2 + k, col.set(SKIN[Math.floor(R(i + 50) * SKIN.length)])); } p.scale = (p.man ? 1 : 0.94) + R(i + 90) * 0.08; });
    this.poseNpcs(0);
  }
  dropInner() { if (!this.innerBuilt || this.ride) return; this.innerBuilt = false; for (const o of this.own) if (o.dispose) o.dispose(); this.own = []; this.inner.clear(); this.npcs = null; this.parts = null; this.seats = null; }
  drawDest(txt) { const t = this.destT; if (!t || t._txt === txt) return; t._txt = txt; const c = t.image.getContext('2d'); c.fillStyle = '#05121a'; c.fillRect(0, 0, 512, 96); c.fillStyle = '#7fe9ff'; c.font = '700 40px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 256, 50); t.needsUpdate = true; }
  poseNpcs(t) {
    const P = this.parts; if (!P) return; const Mx = this._m || (this._m = new THREE.Matrix4()), B = this._b || (this._b = new THREE.Matrix4()), Qq = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), Wd = new THREE.Matrix4().makeScale(1.16, 1, 1.1);
    this.npcs.forEach((p, i) => { const ps = poseFor(p.mode, t + p.ph, 1); Qq.setFromAxisAngle(up, p.h); V.set(p.x, 0.03 + ps.yOff + (p.mode === 'sit' ? 0.02 : 0), p.z); Sc.setScalar(p.scale); B.compose(V, Qq, Sc);
      P.torso.setMatrixAt(i, p.man ? Mx.multiplyMatrices(B, Wd) : B); P.head.setMatrixAt(i, B); P.hair.setMatrixAt(i, B);
      for (const [k, sx, a] of [[0, -0.1, ps.legL], [1, 0.1, ps.legR]]) { Mx.makeRotationX(a).setPosition(sx, 0.93, 0); P.legs.setMatrixAt(i * 2 + k, Mx.premultiply(B)); }
      const aw = p.man ? 0.305 : 0.27; for (const [k, sx, a] of [[0, -aw, ps.armL], [1, aw, ps.armR]]) { Mx.makeRotationX(a).setPosition(sx, 1.49, 0); P.arms.setMatrixAt(i * 2 + k, Mx.premultiply(B)); } });
    for (const k of Object.keys(P)) { P[k].instanceMatrix.needsUpdate = true; if (P[k].instanceColor) P[k].instanceColor.needsUpdate = true; }
  }
  buildBoats(lo) {
    this.boats = M.boats.map((b) => { const g = new THREE.Group(); const hull = new THREE.Mesh(merged([bx(6.4, 0.9, 2.2, 0, 0.2, 0), new THREE.ConeGeometry(1.1, 2.0, 4).rotateZ(-Math.PI / 2).rotateX(Math.PI / 4).scale(1, 0.45, 1).translate(4.2, 0.35, 0)]), new THREE.MeshStandardMaterial({ color: b.col, roughness: 0.35 }));
      const cab = new THREE.Mesh(merged([bx(2.4, 0.9, 1.7, -0.4, 1.1, 0)]), new THREE.MeshStandardMaterial({ color: b.acc, roughness: 0.4 })); const wake = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.2).rotateX(-Math.PI / 2).translate(-7.5, 0.02, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }));
      g.add(hull, cab, wake); this.g.add(g); return { ...b, g }; });
  }
  boatPos(b, t) { const a = (t / 70 + b.ph) * Math.PI * 2; const [cx, cz] = M.boatC, [rx, rz] = M.boatR; return { x: cx + Math.cos(a) * rx, z: cz + Math.sin(a) * rz, h: Math.atan2(-Math.sin(a) * rx, Math.cos(a) * rz) }; }
  // ---------------------------------------------------------------- embarque / viagem
  nearKiosk() { const p = this.G.player; if (!p || p.vehicle) return null; for (const [k, id] of [[M.kioskA, 'A'], [M.kioskB, 'B']]) if (Math.hypot(p.x - k[0], p.z - k[1]) < 7) return id; /* t215u: área de embarque maior (era 4 m) */ return null; }
  board(at) { const G = this.G, p = G.player; if (!this.built) this.build(); this.buildInner(); const d = DOORS[at === 'A' ? 2 : 0]; this.ride = { lx: d, lz: 0, sit: null, from: at }; this.wait = null; this.boards++; G.camYaw = at === 'A' ? -Math.PI / 2 : Math.PI / 2; if (G.ui) G.ui.toast(`${M.icon} Bem-vindo(a) ao ${M.line}! Ande pelo trem, sente perto da janela e desça na outra estação.`, 3200); if (G.audio && G.audio.chime) G.audio.chime('coin'); this.syncPlayer(0); }
  leave() { const G = this.G, tr = trainAt(G.t); const k = tr.at === 'B' ? M.kioskB : M.kioskA; this.ride = null; if (G.hero) G.hero.g.rotation.x = 0; G.teleport ? G.teleport(k[0], k[1] - 2.2, Math.PI) : Object.assign(G.player, { x: k[0], z: k[1] - 2.2 }); this.trips++; if (G.ui) G.ui.toast(`${M.icon} ${tr.at === 'B' ? M.nameB : M.nameA} · desceu pelo elevador. Boa visita!`, 2400); }
  syncPlayer(dt) { const G = this.G, p = G.player, r = this.ride, tr = trainAt(G.t); p.x = tr.x + r.lx; p.z = M.z + r.lz; p.y = FLOOR + (r.sit != null ? 0 : 0); p.vx = p.vz = p.vy = 0; this._exp = [p.x, p.z]; }
  doorAt(lx) { return DOORS.find(d => Math.abs(lx - d) < 1.0); }
  drive(dt, mx, my) {
    const r = this.ride; if (!r) return false; const G = this.G, p = G.player, hero = G.hero;
    if (this._exp && Math.hypot(p.x - this._exp[0], p.z - this._exp[1]) > 3) { this.ride = null; return false; } // alguém teleportou o jogador (destravar, teste): sai da viagem
    if (p.vehicle) { this.ride = null; return false; }
    let moving = false;
    if (r.sit != null && (Math.abs(mx) > 0.3 || Math.abs(my) > 0.3)) { const s = this.seats && this.seats[r.sit]; if (s) { s.taken = false; r.lz = s.s * 0.45; } r.sit = null; }
    if (r.sit == null) { const fx = Math.sin(G.camYaw), fz = Math.cos(G.camYaw); let dx = fx * my - fz * mx, dz = fz * my + fx * mx; const l = Math.hypot(dx, dz);
      if (l > 0.08) { dx /= l; dz /= l; const sp = 3.4 * Math.min(1, l); let nx = r.lx + dx * sp * dt, nz = r.lz + dz * sp * dt; nx = Math.max(-HL + 1.2, Math.min(HL - 1.2, nx)); const lim = this.doorAt(nx) != null ? 1.3 : 0.55; nz = Math.max(-lim, Math.min(lim, nz)); r.lx = nx; r.lz = nz; p.h = Math.atan2(dx, dz); moving = true; } }
    this.syncPlayer(dt);
    if (r.sit != null) { const s = this.seats[r.sit]; p.x = trainAt(G.t).x + s.x; p.z = M.z + s.z; p.h = s.h; this._exp = [p.x, p.z]; }
    hero.g.position.set(p.x, p.y + (r.sit != null ? 0.02 : 0), p.z); hero.g.rotation.y = p.h; hero.pose(r.sit != null ? 'drive' : moving ? 'walk' : 'idle', moving ? 0.55 : 0, dt);
    G.engine = null; G.skid = 0; return true;
  }
  // t492: 3 câmeras no trem — ① dentro do vagão (segue a personagem andando), ② fora em 3ª pessoa (o trem inteiro passando
  // pela paisagem, arraste para girar em volta), ③ janela (vista da janela para a cidade, arraste para olhar em volta).
  // Troca pelo botão 🎥 (ou tecla N no PC), com transição suave; a câmera de dentro nunca sai pelas paredes do vagão.
  cycleCam() { this.camMode = ((this.camMode || 0) + 1) % this.camModes.length; const G = this.G; this._camBlend = 0; if (this.camMode === 1) G.camYaw = Math.PI * 0.82; if (this.camMode === 2) G.camYaw = (this.ride && this.ride.lz < 0 ? Math.PI : 0); if (G.ui) G.ui.toast(['🧍 Câmera 1 · dentro do vagão', '🚝 Câmera 2 · o trem por fora (arraste para girar)', '🪟 Câmera 3 · janela (arraste para olhar em volta)'][this.camMode], 1600); this.camBtn && (this.camBtn.textContent = '🎥 ' + (this.camMode + 1) + '/3'); return this.camMode; }
  camTarget(r, tr, yaw, p) {
    const m = this.camMode || 0;
    if (m === 1) { const D = 58, hgt = 17; return { pos: [tr.x - Math.sin(yaw) * D, FLOOR + hgt, M.z - Math.cos(yaw) * D], look: [tr.x, FLOOR + 2, M.z] }; }
    if (m === 2) { const lx = r.sit != null ? this.seats[r.sit].x : r.lx; const side = Math.cos(yaw) >= 0 ? 1 : -1; const ez = side * (W / 2 - 0.45); return { pos: [tr.x + lx, FLOOR + 1.75 * TK, M.z + ez], look: [tr.x + lx + Math.sin(yaw) * 20, FLOOR + 1.2, M.z + ez + Math.cos(yaw) * 20] }; }
    let lx = r.sit != null ? this.seats[r.sit].x : r.lx, lz = r.sit != null ? this.seats[r.sit].z * 0.2 : r.lz;
    let cx = lx - Math.sin(yaw) * 3.7, cz = lz - Math.cos(yaw) * 3.7; cx = Math.max(-HL + 0.8, Math.min(HL - 0.8, cx)); cz = Math.max(-(W / 2 - 0.3), Math.min(W / 2 - 0.3, cz)); // sem sair pelas paredes
    return { pos: [tr.x + cx, FLOOR + 2.95, M.z + cz], look: [p.x, FLOOR + 1.0, p.z] };
  }
  cam(camera, dt) {
    const r = this.ride; if (!r) return false; const G = this.G, p = G.player, tr = trainAt(G.t);
    const T = this.camTarget(r, tr, G.camYaw, p); const c = this._cp || (this._cp = { pos: T.pos.slice(), look: T.look.slice(), x: null });
    // transição suave: posição/mira deslizam a partir de onde a câmera estava (o trem anda junto: soma o deslocamento do trem)
    if (c.x != null) { const dx = tr.x - c.x; c.pos[0] += dx; c.look[0] += dx; } c.x = tr.x;
    this._camBlend = Math.min(1, (this._camBlend == null ? 1 : this._camBlend) + dt * 2.2); const k = this._camBlend >= 1 ? 1 : Math.min(1, dt * 7);
    for (let i = 0; i < 3; i++) { c.pos[i] += (T.pos[i] - c.pos[i]) * k; c.look[i] += (T.look[i] - c.look[i]) * k; }
    if ((this.camMode || 0) !== 1) { c.pos[2] = Math.max(M.z - (W / 2 - 0.25), Math.min(M.z + (W / 2 - 0.25), c.pos[2])); c.pos[1] = Math.max(FLOOR + 0.6, Math.min(FLOOR + 2.55 * TK, c.pos[1])); } // dentro do vagão: nunca atravessa vidro/teto
    camera.position.set(c.pos[0], c.pos[1], c.pos[2]); camera.lookAt(c.look[0], c.look[1], c.look[2]); return true;
  }
  act() {
    const G = this.G, p = G.player; if (!p) return false; const r = this.ride;
    if (r) { const tr = trainAt(G.t);
      if (r.sit != null) { const s = this.seats[r.sit]; s.taken = false; r.lz = s.s * 0.45; r.lx = s.x; r.sit = null; return true; }
      if (this.doorAt(r.lx) != null && Math.abs(r.lz) > 0.5) { if (tr.at) { this.leave(); return true; } G.ui && G.ui.toast(`${M.icon} Espere o metrô parar na estação (${Math.ceil(tr.eta || 0)} s)`, 1600); return true; }
      if (this.seats) { let best = -1, bd = 1.1; this.seats.forEach((s, i) => { if (s.taken) return; const d = Math.hypot(s.x - r.lx, s.z - r.lz); if (d < bd) { bd = d; best = i; } }); if (best >= 0) { r.sit = best; this.seats[best].taken = true; G.ui && G.ui.toast('🪟 Sentado(a) de frente para a janela — aproveite a vista!', 1600); return true; } }
      if (tr.at) { this.leave(); return true; } G.ui && G.ui.toast(`${M.icon} Próxima estação em ${Math.ceil(tr.eta || 0)} s · vá até uma porta para descer`, 1600); return true; }
    const k = this.nearKiosk(); if (!k) return false; const tr = trainAt(G.t);
    if (tr.at === k) { this.board(k); return true; }
    this.wait = k; let eta = 0; while (eta < CYCLE && trainAt(G.t + eta).at !== k) eta++; G.ui && G.ui.toast(`${M.icon} O metrô chega em ~${eta} s · espere aqui perto do elevador que você embarca sozinho(a)`, 2600); return true;
  }
  // ---------------------------------------------------------------- quadro a quadro
  update(dt, t, camera) {
    const G = this.G, p = G.player; if (!p) return; const cx = camera.position.x, cz = camera.position.z;
    const dMid = Math.hypot(cx - (M.xA + M.xB) / 2, cz - M.z); if (!this.built) { if (dMid < 700 && G.started) this.build(); else return; }
    this.g.visible = dMid < 1500; const tr = trainAt(G.t);
    this.train.position.set(tr.x, FLOOR, M.z);
    const near = this.ride || Math.hypot(cx - tr.x, cz - M.z) < 140; if (near) this.buildInner(); else if (this.innerBuilt && Math.hypot(cx - tr.x, cz - M.z) > 220) this.dropInner();
    if (this.innerBuilt) { this.inner.visible = !!this.ride || Math.hypot(cx - tr.x, cz - M.z) < 160; if (this.inner.visible && Math.hypot(cx - tr.x, cz - M.z) < 60) this.poseNpcs(t); this.drawDest(tr.at ? (tr.at === 'A' ? M.nameA : M.nameB) + ' · portas abertas' : '→ ' + (tr.to === 'A' ? M.nameA : M.nameB)); }
    const closing = tr.at && tr.left < 3; this.doorM.color.setHex(tr.at ? (closing ? M.ledWarn : M.ledDoor) : 0x4a6670);
    const dir = Math.sign(tr.v || (tr.to === 'A' ? 1 : -1)); for (const l of this.lamps) l.material = (l.userData.s === dir) ? this.headM : this.tailM;
    if (this.boats) for (const b of this.boats) { const q = this.boatPos(b, t); b.g.position.set(q.x, WATER_Y + 0.1 + Math.sin(t * 1.3 + b.ph * 9) * 0.06, q.z); b.g.rotation.y = q.h - Math.PI / 2; b.g.rotation.z = Math.sin(t * 1.1 + b.ph) * 0.03; }
    // embarque automático de quem está esperando no elevador
    if (this.marks) for (const m of this.marks) m.material.opacity = 0.4 + Math.sin(t * 3) * 0.2;
    if (this.wait && !this.ride) { const k = this.nearKiosk(); if (k !== this.wait) this.wait = null; else if (tr.at === k) this.board(k); }
    // passou por baixo do viaduto de barco / jet ski?
    const pv = p.vehicle; if (pv && pv.spec.boat) { const s = Math.sign(pv.z - M.z); if (this._ps && s !== this._ps && pv.x < M.xA - 20 && pv.x > M.xB + 20) { this.passUnder++; G.ui && G.ui.toast('🌉 Passou por baixo do viaduto do metrô!', 1400); } this._ps = s; } else this._ps = 0;
    // cartão (perto do elevador ou dentro do trem)
    const k = this.nearKiosk(); let html = null;
    if (this.ride) { const r = this.ride; html = r.sit != null ? `${M.icon} <b>${tr.at ? (tr.at === 'A' ? M.nameA : M.nameB) : 'Próxima: ' + (tr.to === 'A' ? M.nameA : M.nameB) + ' · ' + Math.ceil(tr.eta) + ' s'}</b><div class="stAsk"><button>🧍 Levantar${G.touch ? '' : ' (E)'}</button></div>` : `${M.icon} <b>${tr.at ? (tr.at === 'A' ? M.nameA : M.nameB) + ' · portas abertas' : 'Próxima: ' + (tr.to === 'A' ? M.nameA : M.nameB) + ' · ' + Math.ceil(tr.eta) + ' s'}</b><div class="stAsk"><button>${tr.at ? '🚪 Descer' : '🪑 Sentar / porta'}${G.touch ? '' : ' (E)'}</button></div>`; }
    else if (k) html = `${M.icon} <b>${k === 'A' ? M.nameA : M.nameB}</b> · ${tr.at === k ? 'metrô na plataforma' : this.wait ? 'esperando o metrô…' : 'elevador para a plataforma'}<div class="stAsk"><button>⬆️ ${tr.at === k ? 'Embarcar' : 'Chamar / esperar'}${G.touch ? '' : ' (E)'}</button></div>`;
    if (this.camBtn && this.camBtn.hidden === !!this.ride) { this.camBtn.hidden = !this.ride; if (!this.ride) { this.camMode = 0; this._cp = null; this.camBtn.textContent = '🎥 1/3'; } }
    if (!!html === this.card.hidden) this.card.hidden = !html; if (html && this.card._h !== html) { this.card._h = html; this.card.innerHTML = html; }
  }
}
