// t541 (pedido t537u): modo "Volante virtual" com a dirigibilidade do Big Truck (src/monster530.js).
// Big Truck: esterço = lerp(esterço, entrada, min(1, dt*10)) -> resposta suave com peso/inércia;
// ao soltar, a entrada vira 0 e o esterço volta ao centro com a mesma taxa (retorno consistente);
// em baixa velocidade o giro cresce com a velocidade e em alta o esterço fica limitado.
// Aqui o comando do volante virtual (e das setas/A-D no computador) passa por esse mesmo filtro antes de chegar ao carro.
// Lazy-load por src/t483.js (0 KB inicial). Sem rAF próprio, sem luzes, sem innerHTML/eval.

const RATE = 10;          // Big Truck: tr.steer = lerp(tr.steer, alvo, min(1, dt*10))
const DEAD = 0.08;        // Big Truck: zona morta de 0,08 na entrada
const VREF = 8;           // Big Truck: speedFactor = clamp(|speed| / 8, 0, 1)
const LOCK = 0.52;        // Big Truck: esterço máximo 0,52 rad
const YAWK = 2.55;        // Big Truck: giro = esterço * 2,55 * speedFactor
const HI0 = 14, HI1 = 40; // a partir de 14 m/s reduz aos poucos o esterço (estabilidade em alta, como um caminhão pesado)
const WMAX = 1.25;        // curso do volante virtual (driveui)

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Volante541 {
  constructor(G) {
    this.G = G;
    this.s = 0;            // esterço filtrado estilo Big Truck (-1..1)
    this.keyWheel = 0;     // posição do volante quando girado pelas setas/A-D (computador)
    this.keys = { l: false, r: false };
    this.active = false;
    this.desktopOn = false;
    this.frames = 0;
    this.lastOut = 0;
    this._wrapped = new WeakSet();
    this._origSync = null;
    const kd = (e) => { if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keys.l = true; if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keys.r = true; };
    const ku = (e) => { if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keys.l = false; if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keys.r = false; };
    addEventListener('keydown', kd); addEventListener('keyup', ku);
    addEventListener('blur', () => { this.keys.l = this.keys.r = false; });
    const st = document.createElement('style');
    st.id = 'v541css';
    st.textContent = 'body.v541desk.driving #driveHud{display:block!important}' +
      'body.v541desk #driveHud > *:not(#drvWheel){display:none!important}' +
      'body.v541desk #drvWheel{display:flex;left:50%;bottom:calc(var(--sab, 0px) + 10px);width:140px;height:140px;cursor:grab}' +
      'body.v541desk #drvWheelFace{width:116px;height:116px}' +
      'body.v541desk #drvWheelFace::after{content:"";position:absolute;left:50%;top:-9px;width:10px;height:18px;margin-left:-5px;border-radius:4px;background:#ffd23f;box-shadow:0 0 8px rgba(255,210,63,.8)}' +
      'body.touch.driving:not(.land) #drvWheel.v541on{width:126px;height:126px}' + 'body.touch.driving:not(.land) #drvWheel.v541on #drvWheelFace{width:106px;height:106px}' + '#drvWheel.v541on{box-shadow:0 0 0 3px rgba(255,210,63,.55),0 0 18px rgba(255,210,63,.35)}';
    document.head.appendChild(st);
  }

  drive() { return false; }

  _driveUI() { try { return this.G.drive || null; } catch (e) { return null; } }

  _wrap(v) {
    if (!v || typeof v.drive !== 'function' || v.drive.__v541) return;
    const self = this, orig = v.drive;
    const w = function (dt, inp) {
      if (inp && self.active && self.G.player && self.G.player.vehicle === this && !this.spec.boat && !this.spec.air) {
        inp = Object.assign({}, inp, { x: self.filter(dt, inp.x, this) });
      }
      return orig.apply(this, arguments.length > 2 ? [dt, inp, arguments[2], arguments[3]] : [dt, inp]);
    };
    w.__v541 = true; w.__orig = orig;
    v.drive = w;
  }

  // filtro de esterço do Big Truck aplicado ao comando do volante virtual
  filter(dt, x, v) {
    dt = clamp(+dt || 0.016, 0.001, 0.05);
    let xin = clamp(+x || 0, -1, 1);
    if (Math.abs(xin) < DEAD) xin = 0; else xin = Math.sign(xin) * (Math.abs(xin) - DEAD) / (1 - DEAD);
    this.s += (xin - this.s) * Math.min(1, dt * RATE);
    if (Math.abs(this.s) < 0.002 && xin === 0) this.s = 0;
    const spd = Math.abs(v && v.vf || 0);
    // alta velocidade: esterço mais pesado; o Big Truck mantém giro constante acima de 8 m/s
    const hi = 1 - 0.38 * clamp((spd - HI0) / (HI1 - HI0), 0, 1);
    this.lastOut = clamp(this.s * hi, -1, 1);
    this.frames++;
    return this.lastOut;
  }

  // giro esperado do Big Truck (rad/s) para comparação/diagnóstico
  static truckYaw(steerIn, speed) {
    const st = clamp(steerIn, -1, 1) * LOCK;
    return st * YAWK * clamp(Math.abs(speed) / VREF, 0, 1);
  }

  _setDesktop(on) {
    if (on === this.desktopOn) return;
    this.desktopOn = on;
    const hud = document.getElementById('driveHud'), wh = document.getElementById('drvWheel');
    document.body.classList.toggle('v541desk', on);
    if (on) { if (hud) { hud.hidden = false; hud.dataset.v541 = '1'; } if (wh) wh.hidden = false; }
    else { if (hud && hud.dataset.v541) { hud.hidden = true; delete hud.dataset.v541; } if (wh) wh.hidden = true; this.keyWheel = 0; }
  }

  update(dt) {
    dt = clamp(+dt || 0.016, 0.001, 0.05);
    const G = this.G, D = this._driveUI();
    const v = G.player && G.player.vehicle;
    const touch = document.body.classList.contains('touch');
    const car = !!(v && v.spec && !v.spec.boat && !v.spec.air);
    if (v) this._wrap(v);
    const want = !!(D && D.mode === 'volante' && car);
    if (want !== this.active) { this.active = want; if (!want) { this.s = 0; this.keyWheel = 0; } }
    const wh = document.getElementById('drvWheel');
    if (wh) wh.classList.toggle('v541on', this.active);

    // retorno visual do volante com a taxa do Big Truck (no lugar do *0,86 por quadro, que dependia do FPS)
    if (D && !D.__v541sync && typeof D._syncWheel === 'function') {
      const orig = D._syncWheel; D.__v541sync = true; this._origSync = orig;
      const self = this;
      D._syncWheel = function () {
        if (self.active) { const f = document.getElementById('drvWheelFace'); if (f) f.style.transform = 'rotate(' + (this._wheelA * 55) + 'deg)'; return; }
        return orig.apply(this, arguments);
      };
    }

    const desk = !touch && this.active;
    this._setDesktop(desk);
    if (desk && D) {
      // computador: setas / A-D giram o volante virtual com peso; ao soltar ele volta ao centro
      const k = (this.keys.r ? 1 : 0) - (this.keys.l ? 1 : 0);
      if (!D._wheelDrag) {
        if (k) this.keyWheel += (k * WMAX - this.keyWheel) * Math.min(1, dt * RATE);
        else this.keyWheel += (0 - this.keyWheel) * Math.min(1, dt * RATE);
        D._wheelA = this.keyWheel;
      } else this.keyWheel = D._wheelA;
      const f = document.getElementById('drvWheelFace'); if (f) f.style.transform = 'rotate(' + (D._wheelA * 55) + 'deg)';
    } else if (D && this.active && touch && !D._wheelDrag) {
      D._wheelA += (0 - D._wheelA) * Math.min(1, dt * RATE);
      if (Math.abs(D._wheelA) < 0.002) D._wheelA = 0;
      const f = document.getElementById('drvWheelFace'); if (f) f.style.transform = 'rotate(' + (D._wheelA * 55) + 'deg)';
    }
    if (desk && D && wh && !wh.hidden) wh.hidden = false;
  }

  inspect() {
    const D = this._driveUI(), wh = document.getElementById('drvWheel');
    return { active: this.active, mode: D ? D.mode : null, s: +this.s.toFixed(3), out: +this.lastOut.toFixed(3), wheelA: D ? +D._wheelA.toFixed(3) : null, frames: this.frames, desktop: this.desktopOn, wheelVisible: !!wh && !wh.hidden && getComputedStyle(wh).display !== 'none' };
  }
}
