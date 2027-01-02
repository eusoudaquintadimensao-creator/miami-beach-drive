// ACDM-112 (t633u): pontos de prancha voadora sempre disponíveis em lugares estratégicos da cidade.
// Cada ponto: base luminosa + prancha flutuando + feixe de luz + ícone 🏄 no minimapa. Chegando perto (a pé ou de carro)
// aparece "🏄 Pegar prancha" (botão ou tecla E) e você sobe na hora. O jeito antigo (🛹 Prancha / U) continua igual.
// Leve: 4 InstancedMesh para todos os pontos (4 draw calls), zero alocação por quadro. Carregado depois do JOGAR (src/t483.js).
import * as THREE from 'three';
import { BOXES, surfaceY, walkable, HOOKS, roadAt } from './world.js';
import { HELIPAD } from './heli.js';

const SB = [
  ['Ocean Drive · Início', 322, -140], ['Base da Mega Torre', -360, -624], ['Marina Coroa Dourada', -150, -640],
  ['Praia Central', 352, 12], ['Píer da Praia', 470, -299], ['Heliponto da Praia', HELIPAD.x - 14, HELIPAD.z],
  ['Ilha das Palmeiras', 492, 62], ['Ilha da Marina', 486, 530], ['Farol de Solara', 190, 618],
  ['Marina Solara', -264, 22], ['Roda-gigante da Baía', -382, -52], ['Mirante dos Glades', -935, -150],
];
const NEON_NAMES = { 'Base da Mega Torre': 'Base da Mega Torre 2088', 'Marina Coroa Dourada': 'Marina Aurora 2088', 'Ocean Drive · Início': 'Avenida Neon · Início' };
const NEON_EXTRA = [['Torres 2088 · Baía de Plasma', -300, -700]];

export class Pontos112 {
  constructor(G) {
    this.G = G;
    this.neon = !!(G.isNeon || /neon|2088/i.test(document.title || ''));
    this.pads = []; this.near = null; this.t = 0; this._pend = null; this.picks = 0;
    let list = SB.map(a => [this.neon && NEON_NAMES[a[0]] ? NEON_NAMES[a[0]] : a[0], a[1], a[2]]);
    if (this.neon) list = list.slice(0, 11).concat(NEON_EXTRA);
    for (const [name, x, z] of list) { const q = this._snap(x, z); if (q) this.pads.push({ name, x: q.x, z: q.z, y: q.y, ox: x, oz: z, moved: Math.round(Math.hypot(q.x - x, q.z - z)) }); }
    this._build();
    HOOKS.map.push((g, X, Z) => this._drawMap(g, X, Z));
    try { G.ui && G.ui.refreshMap && G.ui.refreshMap(); } catch (e) { }
    this._onKD = (e) => {
      if (e.code !== 'KeyE' || e.repeat || !this.near) return;
      const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable)) return;
      const pr = this._pr(); if (!pr || pr.on || !this._free()) return;
      e.stopImmediatePropagation(); e.preventDefault(); this.pickup();
    };
    addEventListener('keydown', this._onKD, true);
    G.pontos112 = this;
  }

  _pr() { const n = this.G.nov; return n && n.get ? n.get('prancha517') : null; }
  _free() { const G = this.G; return G.started && !G.paused && !G.garageOpen && !G.raceMenu && !G.phoneOpen && !G.rotaOpen && !G.homeIntro && !(G.talk && G.talk.cur); }

  // acha um lugar firme, aberto (sem prédio em 2,4 m) perto do ponto pedido
  _snap(x, z) {
    const ok = (px, pz) => {
      if (!walkable(px, pz)) return false;
      const y = surfaceY(px, pz); if (y < -0.1 || y > 12) return false;
      try { const rd = roadAt(px, pz); if (rd && rd.seg && rd.d < (rd.seg.w || 12) / 2 + 2.6) return false; } catch (e) { } // fora da pista (carros)
      const R = 2.4;
      for (const b of BOXES) { if (b.boatOnly || b.y0 != null) continue; if (b.x0 < px + R && b.x1 > px - R && b.z0 < pz + R && b.z1 > pz - R && (b.h == null || b.h > y + 0.4)) return false; }
      // chão plano embaixo da base
      for (let k = 0; k < 6; k++) { const a = k * 1.047; if (Math.abs(surfaceY(px + Math.sin(a) * 1.6, pz + Math.cos(a) * 1.6) - y) > 0.35) return false; }
      return true;
    };
    if (ok(x, z)) return { x, z, y: surfaceY(x, z) };
    for (let r = 3; r <= 45; r += 3) for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; const px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; if (ok(px, pz)) return { x: px, z: pz, y: surfaceY(px, pz) }; }
    return null;
  }

  _build() {
    const n = this.pads.length, N = this.neon;
    const c1 = N ? 0xff3fa8 : 0x22e3d4, c2 = N ? 0x29f0ff : 0xffb838;
    const add = THREE.AdditiveBlending;
    const discG = new THREE.CircleGeometry(1.7, 40).rotateX(-Math.PI / 2);
    const ringG = new THREE.TorusGeometry(1.7, 0.08, 6, 48).rotateX(Math.PI / 2);
    const beamG = new THREE.CylinderGeometry(0.9, 1.5, 7, 20, 1, true).translate(0, 3.5, 0);
    const boardG = new THREE.CapsuleGeometry(0.34, 1.35, 4, 14).rotateX(Math.PI / 2).scale(1.35, 0.17, 1.35);
    // textura da base: anéis e seta (canvas 128 px, uma só)
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 6, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.45, 'rgba(255,255,255,.35)'); gr.addColorStop(0.8, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; g.beginPath(); g.arc(64, 64, 40, 0, 6.283); g.stroke();
    g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,255,255,.95)'; g.fillText('🏄', 64, 66);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const discM = new THREE.MeshBasicMaterial({ color: c1, map: tex, transparent: true, opacity: 0.85, blending: add, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const ringM = new THREE.MeshBasicMaterial({ color: c2, toneMapped: false });
    const beamM = new THREE.MeshBasicMaterial({ color: c1, transparent: true, opacity: 0.16, blending: add, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const boardM = new THREE.MeshStandardMaterial({ color: N ? 0x1b2234 : 0xf4f6fa, roughness: 0.3, metalness: N ? 0.6 : 0.3, emissive: c2, emissiveIntensity: 0.55 });
    this.disc = new THREE.InstancedMesh(discG, discM, n); this.ring = new THREE.InstancedMesh(ringG, ringM, n);
    this.beam = new THREE.InstancedMesh(beamG, beamM, n); this.boardI = new THREE.InstancedMesh(boardG, boardM, n);
    this.group = new THREE.Group(); this.group.name = 'pontos112'; this.group.userData.noLote98 = true;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
    this.pads.forEach((p, i) => {
      v.set(p.x, p.y + 0.06, p.z); m.compose(v, q, s); this.disc.setMatrixAt(i, m);
      v.set(p.x, p.y + 0.1, p.z); m.compose(v, q, s); this.ring.setMatrixAt(i, m);
      v.set(p.x, p.y, p.z); m.compose(v, q, s); this.beam.setMatrixAt(i, m);
    });
    for (const o of [this.disc, this.ring, this.beam, this.boardI]) { o.frustumCulled = false; o.userData.noLote98 = true; o.castShadow = false; o.receiveShadow = false; this.group.add(o); }
    this.G.scene.add(this.group);
    this._m = m; this._q = q; this._s = s; this._v = v; this._e = new THREE.Euler();
  }

  _drawMap(g, X, Z) {
    g.save(); g.font = '15px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const p of this.pads) { g.fillStyle = this.neon ? 'rgba(255,63,168,.85)' : 'rgba(34,227,212,.85)'; g.beginPath(); g.arc(X(p.x), Z(p.z), 9, 0, 6.283); g.fill(); g.fillStyle = '#fff'; g.fillText('🏄', X(p.x), Z(p.z) + 1); }
    g.restore();
  }

  nearest(x, z) { let best = null, bd = 1e9; for (const p of this.pads) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } } return best ? { pad: best, d: bd } : null; }

  pickup() {
    const G = this.G, p = G.player, pr = this._pr(), pad = this.near;
    if (!pr || !pad || pr.on) return false;
    if (p.vehicle) {
      const v = p.vehicle; try { v.vx = 0; v.vz = 0; v.vf = 0; } catch (e) { }
      try { G.leaveCar && G.leaveCar(true); } catch (e) { }
      this._pend = { pad, t: 0 }; return true;
    }
    return this._mount(pad);
  }

  _mount(pad) {
    const G = this.G, p = G.player, pr = this._pr();
    if (!pr || p.vehicle) return false;
    p.x = pad.x; p.z = pad.z; p.y = pad.y; p.vx = p.vz = p.vy = 0;
    if (G.hero && G.hero.g) G.hero.g.position.set(p.x, p.y, p.z);
    const ok = pr.set(true, true);
    if (ok) { this.picks++; p.y = Math.max(p.y, pad.y + 1.6); if (G.ui) G.ui.toast('🏄 Prancha pega · ' + pad.name + (document.body.classList.contains('touch') ? ' · deslize rápido o analógico direito = manobra' : ' · segure T + setas = manobra'), 2600); }
    return ok;
  }

  act() { const pr = this._pr(); if (this.near && pr && !pr.on && !this.G.player.vehicle) return this.pickup(); return false; }

  update(dt) {
    const G = this.G, p = G.player; if (!p || !this.pads.length) return;
    this.t += dt;
    const pr = this._pr();
    // saindo do carro para pegar a prancha
    if (this._pend) { this._pend.t += dt; if (!p.vehicle && !G.enterAnim) { const pd = this._pend.pad; this._pend = null; this._mount(pd); } else if (this._pend.t > 4) this._pend = null; }
    // ponto mais perto
    let near = null;
    if (pr && !pr.on && this._free()) { const n = this.nearest(p.x, p.z); const lim = p.vehicle ? 8 : 4.5; if (n && n.d < lim && Math.abs((p.vehicle ? p.vehicle.y || p.y : p.y) - n.pad.y) < 6) near = n.pad; }
    if (near !== this.near) { this.near = near; if (near && G.ui) G.ui.toast('🏄 Ponto de prancha · ' + near.name + ' · toque em Pegar prancha ou E', 1800); }
    if (pr) pr.padNear = near;
    // animação das pranchas flutuando (só as perto da câmera são relevantes, mas são poucas)
    const m = this._m, q = this._q, s = this._s, v = this._v, e = this._e;
    for (let i = 0; i < this.pads.length; i++) {
      const pd = this.pads[i];
      v.set(pd.x, pd.y + 1.25 + Math.sin(this.t * 1.8 + i) * 0.18, pd.z);
      e.set(0.12 * Math.sin(this.t * 1.3 + i), this.t * 0.9 + i, 0.08 * Math.cos(this.t * 1.1 + i)); q.setFromEuler(e);
      m.compose(v, q, s); this.boardI.setMatrixAt(i, m);
    }
    this.boardI.instanceMatrix.needsUpdate = true;
    q.identity();
    const pulse = 0.75 + Math.sin(this.t * 3) * 0.15; this.disc.material.opacity = pulse;
    this.beam.material.opacity = 0.12 + Math.sin(this.t * 2.2) * 0.04;
  }

  info() { return { n: this.pads.length, near: this.near ? this.near.name : null, picks: this.picks, pads: this.pads.map(p => ({ name: p.name, x: Math.round(p.x), z: Math.round(p.z), y: +p.y.toFixed(2), moved: p.moved })) }; }
}
