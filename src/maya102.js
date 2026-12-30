// ACDM-102 (pedidos t609u/t611u): poder "Onda Sonora" da Maya (produtora musical). Tecla X / botão 🎵 (mesmo botão de poder
// dos outros heróis). Anéis de som turquesa saem da mão dela e se espalham para a frente + um anel no chão; os moradores por
// perto param para dançar/acenar ("que som bom!") e a Maya ganha um impulso de ritmo (pulinho + arrancada leve).
// Não violento: ninguém é derrubado nem se machuca. Recarga 2,6 s.
// Carregado depois do JOGAR via src/t483.js (0 KB no download inicial). Malhas e materiais criados UMA vez no construtor e
// reaproveitados (nunca criados/descartados durante o compileAsync do motor92 — causa do antigo erro "isReady").
// Som gerado em código (WebAudio, 3 notas curtas), sem arquivos, sem rede, sem innerHTML, sem localStorage.
import * as THREE from 'three';
import { AVATARS } from './avatar.js';

const NR = 5, DUR = 1.1, COOL = 2.6, RANGE = 12;
const NEON = /neon/i.test(document.title || '');
const TXT = 'Onda Sonora: anéis de som turquesa saem da mão (ninguém se machuca)';
const REACT = ['Que som bom! 🎶', 'Toca mais uma, Maya! 🎧', 'Essa batida é nova? 🎵', 'Bora dançar! 💃', 'Que trilha linda! ✨'];

export class Maya102 {
  constructor(G) {
    this.G = G; G.maya102 = this;
    this.stats = { uses: 0, dancers: 0, blocked: 0 };
    this.t = -1; this.cool = 0; this._chk = 0; this._react = 0;
    const col = NEON ? 0x29f0ff : 0x19d3c5;
    this.g = new THREE.Group(); this.g.name = 'maya102fx'; this.g.visible = false;
    const tg = new THREE.TorusGeometry(1, 0.05, 6, 40);
    this.rings = [];
    for (let i = 0; i < NR; i++) {
      const m = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
      m.frustumCulled = false; m.visible = false; this.g.add(m); this.rings.push(m);
    }
    this.ground = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    this.ground.frustumCulled = false; this.ground.visible = false; this.g.add(this.ground);
    this.o = new THREE.Vector3(); this.f = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.z = new THREE.Vector3(0, 0, 1);
    G.scene.add(this.g);
    this._sync();
    const P = G.powers;
    if (P && !P._m102) {
      const orig = P.trigger.bind(P); P._m102 = true;
      P.trigger = (...a) => (this.isMaya() && P.kind === 'som') ? this.fire() : orig(...a);
    }
  }
  isMaya() { const h = this.G.hero; return !!(h && h.id === 'maya'); }
  // o avatares597 reescreve power/emoji dos avatares prontos; aqui a Maya sempre fica com a Onda Sonora
  _sync() {
    const A = AVATARS.maya; if (!A) return false;
    if (A.power === 'som' && A.emoji === '🎵' && A.powerTxt === TXT) return false;
    A.power = 'som'; A.emoji = '🎵'; A.powerTxt = TXT;
    if (this.isMaya()) { try { this.G.updatePowBtn && this.G.updatePowBtn(); } catch (e) { } }
    return true;
  }
  fire() {
    const G = this.G, P = G.powers, p = G.player;
    if (!p || p.vehicle || (G.talk && G.talk.cur) || this.cool > 0 || (P && P.cool > 0)) { this.stats.blocked++; return false; }
    const fx = Math.sin(p.h), fz = Math.cos(p.h), rx = Math.cos(p.h), rz = -Math.sin(p.h);
    // mão direita (aprox.): à frente e ao lado do peito
    this.o.set(p.x + fx * 0.45 - rx * 0.28, (p.y || 0) + 1.2, p.z + fz * 0.45 - rz * 0.28);
    this.f.set(fx, 0.05, fz).normalize(); this.q.setFromUnitVectors(this.z, this.f);
    this.t = 0; this.cool = COOL; if (P) P.cool = COOL; this.stats.uses++;
    this.g.visible = true;
    // impulso de ritmo (leve)
    if (p.grounded) { p.vy = 5.2; p.grounded = false; }
    p.vx = (p.vx || 0) * 0.4 + fx * 9; p.vz = (p.vz || 0) * 0.4 + fz * 9;
    this._dance(p.x + fx * 4, p.z + fz * 4);
    this._sound();
    if (P && P.hint) P.hint('som', '🎵 <b>Onda Sonora!</b> anéis de som que fazem a cidade dançar · ninguém se machuca');
    return true;
  }
  _dance(x, z) {
    const G = this.G; const peds = G.crowd && G.crowd.peds; if (!peds) return;
    let who = null, bd = RANGE;
    for (const c of peds) {
      if (!c || c.mode === 'lie' || c.mode === 'dodge') continue;
      const d = Math.hypot(c.x - x, c.z - z); if (d > RANGE) continue;
      c.mode = 'wave'; c.t = 2.2; c.h = Math.atan2(G.player.x - c.x, G.player.z - c.z); this.stats.dancers++;
      if (d < bd) { bd = d; who = c; }
    }
    if (who && this._react <= 0 && G.ui && G.ui.pedBubble) { try { G.ui.pedBubble(who, REACT[this.stats.uses % REACT.length]); } catch (e) { } this._react = 6; }
  }
  _sound() {
    const A = this.G.audio; if (!A) return;
    try { A.init && A.init(); } catch (e) { }
    const c = A.ctx, out = A.master; if (!A.ok || !c || !out || A.muted) return;
    try {
      const t0 = c.currentTime + 0.01, notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => {
        const o = c.createOscillator(), g = c.createGain(), s = t0 + i * 0.07;
        o.type = i === 3 ? 'triangle' : 'sine'; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(f * 1.02, s + 0.25);
        g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.07, s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.32);
        o.connect(g); g.connect(out); o.start(s); o.stop(s + 0.36); o.onended = () => { try { o.disconnect(); g.disconnect(); } catch (e) { } };
      });
    } catch (e) { }
  }
  update(dt) {
    dt = Math.min(dt || 0.016, 0.1);
    this.cool = Math.max(0, this.cool - dt); this._react -= dt;
    this._chk -= dt; if (this._chk <= 0) { this._chk = 0.5; this._sync(); }
    if (this.t < 0) return;
    this.t += dt; const k = this.t / DUR;
    if (k >= 1) { this.t = -1; this.g.visible = false; for (const m of this.rings) { m.visible = false; m.material.opacity = 0; } this.ground.visible = false; this.ground.material.opacity = 0; return; }
    for (let i = 0; i < NR; i++) {
      const m = this.rings[i], ki = (this.t - i * 0.1) / (DUR - 0.4);
      if (ki <= 0 || ki >= 1) { m.visible = false; continue; }
      const d = 0.2 + ki * 6.5, s = 0.18 + ki * 1.9;
      m.visible = true; m.quaternion.copy(this.q);
      m.position.set(this.o.x + this.f.x * d, this.o.y + this.f.y * d, this.o.z + this.f.z * d);
      m.scale.setScalar(s); m.material.opacity = 0.85 * (1 - ki) * Math.min(1, ki * 6);
    }
    const p = this.G.player, gs = 0.5 + k * 7.5;
    this.ground.visible = true; this.ground.position.set(p.x, (p.y || 0) + 0.08, p.z); this.ground.scale.setScalar(gs); this.ground.material.opacity = 0.7 * (1 - k);
  }
  state() { return { maya: this.isMaya(), power: AVATARS.maya && AVATARS.maya.power, emoji: AVATARS.maya && AVATARS.maya.emoji, cool: +this.cool.toFixed(2), active: this.t >= 0, stats: this.stats }; }
}
