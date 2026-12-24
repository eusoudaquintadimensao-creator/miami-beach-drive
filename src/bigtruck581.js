// t581: 4ª opção de dirigibilidade "Estilo Big Truck" (cartão em CONTROLES, src/driveui.js, modo 'bigtruck' salvo em mbd-dirigir-v1).
// Aplica a qualquer carro do jogador o perfil de condução do Monster/Big Truck (src/monster530.js, drive):
//  - esterço: zona morta 0,08; tr.steer = lerp(tr.steer, entrada*0,52, min(1, dt*10)) (peso/inércia, volta ao centro igual);
//  - giro: h += esterço * 2,55 * clamp(|vel|/8, 0, 1) * dt (inverte na ré); acima de 14 m/s o esterço pesa aos poucos (como t541);
//  - aderência: a velocidade anda junto com a frente do carro (sem derrapar de lado), drift cancelado;
//  - arrancada: 24 m/s² (42 com nitro), velocidade máxima 30 m/s (46 com nitro), nunca acima do máximo do próprio carro;
//  - sem acelerar: desacelera 2,4/s; freio de mão: 6/s; freio/ré dos botões continuam os do carro;
//  - suspensão: rolagem da carroceria em curva = esterço * vel/22 * 0,24 (limitada a 0,26).
// Carregado sob demanda por src/t483.js (0 KB no carregamento inicial). Sem innerHTML/eval.
import { Vehicle } from './vehicles.js';

const RATE = 10, DEAD = 0.08, LOCK = 0.52, YAWK = 2.55, VREF = 8;
const HI0 = 14, HI1 = 40, HI_CUT = 0.38;
const ACC = 24, ACC_NITRO = 42, MAX = 30, MAX_NITRO = 46, COAST = 2.4, HBRAKE = 6;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Bigtruck581 {
  constructor(G) {
    this.G = G;
    this.on = false;
    this.frames = 0;
    this.last = null;
    G.bigtruck581 = this;
    this._hook();
  }

  mode() { const D = this.G.drive; return D && D.mode === 'bigtruck'; }

  _hook() {
    const P = Vehicle.prototype;
    if (P._bt581Hooked) return;
    P._bt581Hooked = true;
    const orig = P.drive;
    const self = this;
    P.drive = function (dt, inp, others, t) {
      const G = self.G;
      const use = inp && self.mode() && G.player && G.player.vehicle === this && !this.npc && this.spec && !this.spec.boat && !this.spec.air && this.type !== 'heli' && this.type !== 'plane';
      if (!use) { if (this._bt581S) this._bt581S = 0; return orig.call(this, dt, inp, others, t); }
      return self._drive(this, orig, dt, inp, others, t);
    };
  }

  _drive(v, orig, dt, inp, others, t) {
    dt = clamp(+dt || 0.016, 0.0005, 0.05);
    const h0 = v.h;
    const vf0 = v.vf || 0;
    // esterço do Big Truck (entrada com zona morta, filtro com peso)
    let xin = clamp(+inp.x || 0, -1, 1);
    if (Math.abs(xin) < DEAD) xin = 0; else xin = Math.sign(xin) * (Math.abs(xin) - DEAD) / (1 - DEAD);
    let s = v._bt581S || 0;
    s += (xin - s) * Math.min(1, dt * RATE);
    if (Math.abs(s) < 0.002 && xin === 0) s = 0;
    v._bt581S = s;
    const inp2 = Object.assign({}, inp, { x: s, kick: false });
    const r = orig.call(v, dt, inp2, others, t);
    const impact = +r || 0;

    // arrancada / desaceleração / freio de mão do Big Truck (freio e ré continuam os do carro)
    const neutral = !!inp.neutral;
    const thr = neutral ? Math.min(0, +inp.y || 0) : (+inp.y || 0);
    const braking = thr < -0.05 || !!inp.hardBrake || !!inp.reverse;
    let sp = v.vf || 0;
    const nitro = !!v.boosting;
    if (!braking && impact < 1 && !((v.jy || 0) > 0.3)) {
      let want = vf0;
      const lim = inp.limit != null ? clamp(+inp.limit, 0.15, 1) : 1;
      const carMax = (v.spec.max || MAX) * lim;
      if (thr > 0.05 && !neutral) want += thr * (nitro ? ACC_NITRO : ACC) * dt;
      else want *= Math.max(0, 1 - dt * COAST);
      if (inp.hb) want *= Math.max(0, 1 - dt * HBRAKE);
      const top = Math.min(nitro ? MAX_NITRO : MAX, Math.max(carMax, 1));
      // respeita o limite de velocidade escolhido (VEL) e o máximo do carro; não acelera além do que o carro já fez se ele estiver mais rápido (nitro)
      if (want > top) want = vf0 > top ? Math.max(top, vf0 - 6 * dt) : top;
      if (vf0 >= -0.5) sp = Math.max(0, want); else sp = vf0; // ré: mantém a física do carro
      if (thr <= 0.05 && vf0 < 0) sp = vf0;
    }

    // giro do Big Truck
    const hi = 1 - HI_CUT * clamp((Math.abs(sp) - HI0) / (HI1 - HI0), 0, 1);
    const st = s * LOCK * hi;
    const speedFactor = clamp(Math.abs(sp) / VREF, 0, 1);
    const turnDir = sp >= -0.2 ? 1 : -1;
    const dh = st * YAWK * speedFactor * turnDir * dt;
    if (impact < 1) v.h = h0 - dh; // no carro, this.h -= yaw*dt; esterço positivo (direita) = entrada x positiva
    else v.h = h0 - dh * 0.5;
    if (v.drifting) { v.drifting = false; v.swD = false; v.yawV = 0; }

    // aderência total: a velocidade segue a frente do carro (sem deslize lateral)
    const fx = Math.sin(v.h), fz = Math.cos(v.h);
    v.vx = fx * sp; v.vz = fz * sp; v.vf = sp;
    v.drift = 0;
    v.steer = s;
    // suspensão: rolagem da carroceria nas curvas (visual, limitada)
    const targetRoll = clamp(st * (sp / 22) * 0.24, -0.26, 0.26);
    v._bt581Roll = (v._bt581Roll || 0) + (targetRoll - (v._bt581Roll || 0)) * Math.min(1, dt * 6);
    v.roll = (v.roll || 0) + (v._bt581Roll - (v.roll || 0)) * 0.6;
    this.frames++;
    this.last = { s: +s.toFixed(3), sp: +sp.toFixed(2), dh: +dh.toFixed(4), hi: +hi.toFixed(3) };
    return r;
  }

  update() { this.on = !!this.mode(); }

  inspect() {
    const v = this.G.player && this.G.player.vehicle;
    return { on: !!this.mode(), mode: this.G.drive ? this.G.drive.mode : null, frames: this.frames, last: this.last, vehS: v ? +(v._bt581S || 0).toFixed(3) : null, hooked: !!Vehicle.prototype._bt581Hooked };
  }
}
