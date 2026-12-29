// Dirigibilidade no celular: três modos (Tocar, Inclinar, Volante virtual),
// swipe pra cima = nitro, pra baixo = drift; limitador, freio e ré em vidro.
// Tela CONTROLES com três cartões originais. Preferência numa chave nova de localStorage.
// Disciplinas: input-systems (zona morta radial, reescala, ações em vez de teclas,
// acessibilidade: modos alternativos, ré por toque, sem acordes), game-feel (fade,
// vibração curta, botão com feedback), game-ui-ux (área segura, alvos ≥ 44 px, centro livre).
import { clamp } from './util.js';

export const DRIVE_KEY = 'mbd-dirigir-v1';
const MODES = ['tocar', 'inclinar', 'volante', 'bigtruck']; // t581: 4ª opção Estilo Big Truck
const isTocar = (m) => m === 'tocar' || m === 'bigtruck'; // t581: no Estilo Big Truck o toque dirige igual ao Tocar
const DEAD = 0.14;

function $(id) { return document.getElementById(id); }
function load() {
  try { const o = JSON.parse(localStorage.getItem(DRIVE_KEY) || '{}'); return { mode: MODES.includes(o.mode) ? o.mode : 'tocar', cruise: clamp(+o.cruise || 0.72, 0.18, 1), cal: o.cal || null }; } catch { return { mode: 'tocar', cruise: 0.72, cal: null }; }
}
function save(s) { try { localStorage.setItem(DRIVE_KEY, JSON.stringify({ mode: s.mode, cruise: s.cruise, cal: s.cal })); } catch { } }

const SVG = {
  tocar: `<svg viewBox="0 0 88 72" aria-hidden="true"><rect x="32" y="10" width="24" height="44" rx="4" fill="none" stroke="currentColor" stroke-width="2.2"/><rect x="35" y="14" width="18" height="32" rx="1.5" fill="currentColor" opacity=".18"/><circle cx="44" cy="49" r="1.6" fill="currentColor"/><path d="M22 34c-6 2-10 10-8 16 1.5 4 6 8 12 8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M18 42l-6 2 3 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M66 34c6 2 10 10 8 16-1.5 4-6 8-12 8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M70 42l6 2-3 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  inclinar: `<svg viewBox="0 0 88 72" aria-hidden="true"><g transform="rotate(-26 44 36)"><rect x="30" y="8" width="28" height="52" rx="5" fill="none" stroke="currentColor" stroke-width="2.2"/><rect x="34" y="13" width="20" height="36" rx="1.5" fill="currentColor" opacity=".18"/><circle cx="44" cy="55" r="1.7" fill="currentColor"/></g><path d="M14 48c6-10 10-14 16-16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="2 3"/><path d="M74 20c-6 10-10 14-16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="2 3"/><path d="M18 38l-6 8 10 1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M70 30l6-8-10-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  bigtruck: `<svg viewBox="0 0 88 72" aria-hidden="true"><path d="M8 40V27c0-3 2-5 5-5h20l8-9h22c3 0 5 2 6 4l4 9h5c3 0 5 2 5 5v9H8z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M43 25h22l3 7H43z" fill="currentColor" opacity=".2"/><circle cx="25" cy="48" r="11" fill="none" stroke="currentColor" stroke-width="3.4"/><circle cx="25" cy="48" r="3.5" fill="currentColor"/><circle cx="66" cy="48" r="11" fill="none" stroke="currentColor" stroke-width="3.4"/><circle cx="66" cy="48" r="3.5" fill="currentColor"/></svg>`,
  volante: `<svg viewBox="0 0 88 72" aria-hidden="true"><circle cx="44" cy="38" r="24" fill="none" stroke="currentColor" stroke-width="5"/><circle cx="44" cy="38" r="6" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M22 38h16M50 38h16M44 14v12" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><path d="M28 54c4 6 10 9 16 9s12-3 16-9" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><circle cx="68" cy="18" r="5" fill="currentColor" opacity=".85"/></svg>`
};

export const DriveUI = {
  mode: 'tocar',
  cruise: 0.72,
  cal: null,
  steer: 0,
  thr: 0,
  hb: false,
  nitro: false,
  hardBrake: false,
  reverse: false,
  brakeReverse: false,
  _brDown: false,
  _brDownAt: 0,
  _brHoldT: 0,
  _brStopT: 0,
  _brStartVf: 0,
  _brStage: 'idle',
  highBeam: false,
  driving: false,
  G: null,
  _nitroT: 0,
  _hbT: 0,
  _beta: null,
  _gamma: null,
  _orientOn: false,
  _holds: new Map(), // pointerId -> {x,y,t,kind}
  _wheelA: 0,
  _wheelDrag: null,
  _fadeEl: null,
  _fading: false,

  setup(G) {
    this.G = G;
    const s = load(); this.mode = s.mode; this.cruise = s.cruise; this.cal = s.cal;
    this._inject();
    this._bind();
    this._renderCards();
    this.setCruise(this.cruise, true);
    this._applyModeClass();
    return this;
  },
  persist() { save({ mode: this.mode, cruise: this.cruise, cal: this.cal }); },

  _inject() {
    if ($('driveSet')) return;
    const wrap = document.createElement('div');
    wrap.innerHTML = `
<div id="driveSet" hidden role="dialog" aria-labelledby="dsTitle">
  <div class="dsBox">
    <h2 id="dsTitle">CONTROLES</h2>
    <p class="dsSub">Como dirigir no celular · a escolha fica salva neste aparelho</p>
    <div class="dsCards" id="dsCards"></div>
    <button type="button" id="dsCal" hidden>Calibrar inclinação</button>
    <p class="dsHint" id="dsHint"></p>
    <button type="button" id="dsClose">Pronto</button>
  </div>
</div>
<div id="respawnFx" aria-hidden="true"></div>
<div id="drivePad"></div>
<div id="driveHud" hidden>
  <div id="drvCruise" class="glassDrv" aria-label="Velocidade desejada">
    <span class="drvLab">VEL</span>
    <div class="drvTrack"><i id="drvThumb"></i></div>
    <span id="drvPct">72</span>
  </div>
  <div class="drvRight">
    <button type="button" id="drvBeam" class="glassDrv drvBtn" hidden>🔆<small>Alto</small></button>
    <button type="button" id="drvRev" class="glassDrv drvBtn">R<small>Ré</small></button>
    <button type="button" id="drvBrake" class="glassDrv drvBtn drvBig">🛑<small>Freio</small></button>
  </div>
  <div id="drvWheel" class="glassDrv" hidden>
    <div id="drvWheelFace"><b></b><b></b><b></b><i></i></div>
  </div>
  <div id="drvModeHint"></div>
  <button type="button" id="drvTiltCal" class="glassDrv" hidden aria-label="Recalibrar direção por inclinação" title="Recalibrar direção">🎯<small>Zerar</small></button>
  <div id="drvTiltMsg" role="status" aria-live="polite"></div>
  <button type="button" id="drvGear" class="glassDrv" title="Controles de direção">🎛️</button>
</div>`;
    const hud = $('hud') || document.body;
    // tela de opções e fade ficam no body (acima de tudo); pad e HUD de direção entram no #hud
    // para não roubar toques dos botões (o pad cobre a tela toda)
    document.body.appendChild(wrap);
    const move = (id, into) => { const el = wrap.querySelector('#'+id) || $(id); if (el) into.appendChild(el); };
    move('driveSet', document.body);
    move('respawnFx', document.body);
    move('drivePad', hud);
    move('driveHud', hud);
    wrap.remove();
    this._fadeEl = $('respawnFx');
  },

  _bind() {
    const self = this;
    $('dsClose').onclick = () => this.closeSettings();
    $('dsCal').onclick = (e) => { e.stopPropagation(); this.calibrate(); };
    $('drvGear').onclick = (e) => { e.stopPropagation(); this.openSettings(); };
    // t527: botão discreto de recalibrar (só aparece dirigindo no modo Inclinar)
    const tc = $('drvTiltCal');
    if (tc) {
      const recal = (e) => { e.preventDefault(); e.stopPropagation(); this.recalibrateNow(); };
      tc.addEventListener('pointerdown', (e) => e.stopPropagation());
      tc.addEventListener('click', recal);
    }
    // cruise slider (pointer vertical)
    const cr = $('drvCruise');
    const setFromY = (ev) => {
      const r = cr.getBoundingClientRect();
      const t = clamp(1 - (ev.clientY - r.top) / r.height, 0.18, 1);
      this.setCruise(t);
    };
    cr.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); (()=>{try{cr.setPointerCapture(e.pointerId)}catch(_e){}})(); setFromY(e); });
    cr.addEventListener('pointermove', (e) => { if (e.buttons || (e.pointerType === 'touch' && cr.hasPointerCapture(e.pointerId))) setFromY(e); });
    // t513: botão vermelho de Freio em 3 estágios progressivos:
    // 1) Toque curto (< 0.22s em movimento) = Drift
    // 2) Segurar um pouco mais = Freia até parar
    // 3) Continuar segurando continuamente = Engata a ré automática
    const br = $('drvBrake');
    const setBrVisual = (stage) => {
      this._brStage = stage;
      if (!br) return;
      const sm = br.querySelector('small');
      if (stage === 'idle') {
        br.classList.remove('on');
        delete br.dataset.stage;
        if (sm) sm.textContent = 'Freio';
      } else {
        br.classList.add('on');
        br.dataset.stage = stage;
        if (sm) sm.textContent = stage === 'rev' ? 'Ré' : stage === 'tap' ? 'Drift' : 'Freio';
      }
    };
    this._setBrVisual = setBrVisual;
    const brOn = (e) => {
      e.preventDefault(); e.stopPropagation();
      try { if (e.pointerId != null) br.setPointerCapture(e.pointerId); } catch { }
      this.reverse = false; this._revHold = false;
      const rv = $('drvRev'); if (rv) rv.classList.remove('on');
      this._brDown = true;
      this._brDownAt = performance.now();
      this._brHoldT = 0;
      this._brStopT = 0;
      this._brStartVf = this._veh ? (this._veh.vf || 0) : 0;
      this.hardBrake = false;
      this.brakeReverse = false;
      // t571: em drift, UM toque no botão vermelho Freio cancela o drift e estabiliza o carro na hora
      // (não dispara o drift do toque curto ao soltar). Fora do drift, o botão segue igual (toque = drift, segurar = freio, continuar = ré).
      this._brCancelDrift = this.isDriftingNow();
      if (this._brCancelDrift) {
        this.cancelDrift();
        this._brCancelT = 0.35;
        setBrVisual('brake');
        this._buzz(10);
        return;
      }
      setBrVisual('tap');
      this._buzz(8);
    };
    const brOff = (e) => {
      if (this._brCancelDrift) { this._brCancelDrift = false; this._brDown = false; this.hardBrake = false; this.brakeReverse = false; if (!(this._brCancelT > 0)) setBrVisual('idle'); return; }
      if (!this._brDown) return;
      const wasTap = this._brStage === 'tap';
      const isUp = !e || e.type === 'pointerup';
      const vf = this._veh ? (this._veh.vf || 0) : 0;
      this._brDown = false;
      this._brHoldT = 0;
      this._brStopT = 0;
      this.hardBrake = false;
      this.brakeReverse = false;
      setBrVisual('idle');
      if (wasTap && isUp && (vf > 3.2 || this._brStartVf > 3.2)) {
        this.fireDrift();
        this.driftTaps = (this.driftTaps || 0) + 1;
      } else if (wasTap && isUp) {
        this.brakeTaps = (this.brakeTaps || 0) + 1;
      }
    };
    br.addEventListener('pointerdown', brOn);
    br.addEventListener('pointerup', brOff);
    br.addEventListener('pointercancel', brOff);
    br.addEventListener('lostpointercapture', brOff);
    window.addEventListener('blur', () => brOff({ type: 'blur' }));
    // ré dedicada: toque alterna (acessível, sem conflitar com o botão vermelho)
    $('drvRev').addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      this._brDown = false; this.hardBrake = false; this.brakeReverse = false; setBrVisual('idle');
      this.reverse = !this.reverse;
      $('drvRev').classList.toggle('on', this.reverse);
      this._buzz(10);
    });
    $('drvBeam').addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      this.highBeam = !this.highBeam;
      $('drvBeam').classList.toggle('on', this.highBeam);
      this._buzz(8);
    });
    // volante
    const wh = $('drvWheel');
    wh.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      const r = wh.getBoundingClientRect();
      this._wheelDrag = { id: e.pointerId, cx: r.left + r.width / 2, cy: r.top + r.height / 2, a0: this._wheelA, s0: Math.atan2(e.clientX - (r.left + r.width / 2), (r.top + r.height / 2) - e.clientY) };
      (()=>{try{wh.setPointerCapture(e.pointerId)}catch(_e){}})();
    });
    wh.addEventListener('pointermove', (e) => {
      const d = this._wheelDrag; if (!d || e.pointerId !== d.id) return;
      const a = Math.atan2(e.clientX - d.cx, d.cy - e.clientY);
      let da = a - d.s0; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
      this._wheelA = clamp(d.a0 + da, -1.25, 1.25);
      this._syncWheel();
    });
    const wheelUp = (e) => {
      if (this._wheelDrag && e.pointerId === this._wheelDrag.id) { this._wheelDrag = null; }
    };
    wh.addEventListener('pointerup', wheelUp); wh.addEventListener('pointercancel', wheelUp);

    // pad: tocar, swipe, olhar
    const pad = $('drivePad');
    pad.addEventListener('pointerdown', (e) => this._padDown(e));
    pad.addEventListener('pointermove', (e) => this._padMove(e));
    pad.addEventListener('pointerup', (e) => this._padUp(e));
    pad.addEventListener('pointercancel', (e) => this._padUp(e));

    addEventListener('keydown', (e) => {
      if (!this.G || !this.G.started || this.G.paused) return;
      if (e.code === 'KeyU') { this.highBeam = !this.highBeam; const b = $('drvBeam'); if (b) b.classList.toggle('on', this.highBeam); }
    });

    // menu
    const start = $('start');
    if (start && !$('dsOpenMenu')) {
      const b = document.createElement('button');
      b.id = 'dsOpenMenu'; b.type = 'button'; b.className = 'install';
      b.textContent = '🎛️ Controles de direção';
      b.onclick = () => this.openSettings();
      const inst = $('installBtn');
      if (inst && inst.parentNode) inst.parentNode.insertBefore(b, inst);
      else start.querySelector('.menu')?.appendChild(b);
    }
  },

  _renderCards() {
    const box = $('dsCards'); if (!box) return;
    const caps = {
      tocar: { t: 'Tocar', p: 'TOQUE e SEGURE na esquerda ou direita para DIRIGIR' },
      inclinar: { t: 'Inclinar', p: 'Incline o telefone para os lados para esterçar. Calibre na posição em que você joga.' },
      volante: { t: 'Volante virtual', p: 'Arraste o volante na tela com o dedo para virar. Solte para endireitar.' },
      bigtruck: { t: 'Estilo Big Truck', p: 'Qualquer carro dirige como o Big Truck: esterço com peso, curvas firmes e arrancada forte. Toque como no Tocar.' }
    };
    box.innerHTML = MODES.map(m => `<button type="button" class="dsCard${this.mode === m ? ' sel' : ''}" data-mode="${m}" aria-pressed="${this.mode === m}">
      <div class="dsIcon">${SVG[m]}</div><h3>${caps[m].t}</h3><p>${caps[m].p}</p></button>`).join('');
    box.querySelectorAll('.dsCard').forEach(b => b.onclick = () => this.setMode(b.dataset.mode, true));
    $('dsCal').hidden = this.mode !== 'inclinar';
    $('dsHint').textContent = this.mode === 'inclinar'
      ? (this._orientOn ? 'Inclinação ativa · toque em Calibrar com o telefone na posição de jogo.' : 'Ao escolher Inclinar, o jogo pede permissão para usar o giroscópio (necessário no iPhone).')
      : 'No carro: deslize para cima para o nitro, para baixo para o drift. O freio e a ré ficam onde o polegar direito apoia.';
  },

  async setMode(m, fromUser) {
    if (!MODES.includes(m)) return;
    if (m === 'inclinar' && fromUser) {
      const ok = await this.requestTilt();
      if (!ok) {
        if (this.G && this.G.ui) this.G.ui.toast('Permissão de movimento negada. Escolha Tocar ou Volante.', 2600);
        this._renderCards();
        return;
      }
      this.requestTiltCal(); // t527: cada ativação zera a direção na postura atual
    } else if (m === 'inclinar') this.requestTiltCal();
    this.mode = m;
    this.persist();
    this._applyModeClass();
    this._renderCards();
    if (this.G && this.G.ui && fromUser) this.G.ui.toast('Direção: <b>' + (m === 'tocar' ? 'Tocar' : m === 'inclinar' ? 'Inclinar' : m === 'bigtruck' ? 'Estilo Big Truck' : 'Volante virtual') + '</b>', 1600);
  },

  _applyModeClass() {
    document.body.classList.toggle('drv-tocar', isTocar(this.mode));
    document.body.classList.toggle('drv-inclinar', this.mode === 'inclinar');
    document.body.classList.toggle('drv-volante', this.mode === 'volante');
    const w = $('drvWheel'); if (w) w.hidden = !(this.driving && this.mode === 'volante');
    const tc = $('drvTiltCal'); if (tc) tc.hidden = !(this.driving && this.mode === 'inclinar');
    const h = $('drvModeHint');
    if (h) {
      const t = !this.driving ? '' : isTocar(this.mode) ? 'Segure a esquerda ou a direita para dirigir' : this.mode === 'inclinar' ? 'Incline o telefone para virar' : '';
      // dica curta na faixa de cima: aparece ao entrar no carro / trocar o modo e some sozinha
      if (t !== this._hintTxt) {
        this._hintTxt = t; h.textContent = t; clearTimeout(this._hintTo);
        h.classList.toggle('on', !!t);
        if (t) this._hintTo = setTimeout(() => h.classList.remove('on'), 4500);
      }
    }
  },

  async requestTilt() {
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        const r = await DeviceOrientationEvent.requestPermission();
        if (r !== 'granted') return false;
      }
      try { if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') await DeviceMotionEvent.requestPermission(); } catch { }
      this._listenOrient();
      return true;
    } catch { return false; }
  },
  _listenOrient() {
    if (this._orientOn) return;
    this._orientOn = true;
    addEventListener('deviceorientation', (ev) => {
      this._beta = ev.beta; this._gamma = ev.gamma; this._alpha = ev.alpha;
      if (ev.beta != null || ev.gamma != null) this._orientAt = performance.now();
    }, true);
    // t527: reserva pelo acelerômetro (gravidade) quando deviceorientation não vem ou vem nulo
    addEventListener('devicemotion', (ev) => {
      const a = ev.accelerationIncludingGravity;
      if (a && (a.x != null || a.y != null)) { this._grav = { x: +a.x || 0, y: +a.y || 0, z: +a.z || 0 }; this._gravAt = performance.now(); }
    }, true);
    const onRot = () => this._checkScreenRot(true);
    addEventListener('orientationchange', onRot);
    addEventListener('resize', () => this._checkScreenRot(false));
    try { if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', onRot); } catch { }
    this._scrAng = this._screenAngle();
  },

  // ---------- t527: direção por inclinação calibrada ----------
  _screenAngle() {
    let a = null;
    try { if (screen.orientation && typeof screen.orientation.angle === 'number') a = screen.orientation.angle; } catch { }
    if (a == null && typeof window.orientation === 'number') a = window.orientation;
    if (a == null || !isFinite(a)) a = innerWidth > innerHeight ? 90 : 0;
    a = ((Math.round(a / 90) * 90) % 360 + 360) % 360;
    return a;
  },
  _checkScreenRot(force) {
    const a = this._screenAngle();
    if (this._scrAng == null) { this._scrAng = a; return; }
    if (a !== this._scrAng) {
      this._scrAng = a;
      if (this.mode === 'inclinar') { this.requestTiltCal(); this._tiltFilt = 0; }
    }
  },
  // Ângulo de rolagem da TELA em graus (+ = lado direito da tela para baixo), a partir do vetor "para cima"
  // no sistema do aparelho. Usa beta+gamma juntos (imune a gimbal lock e à volta de ±180°) e respeita
  // a orientação da tela: 0°, 90° (paisagem esquerda), 180°, 270°/-90° (paisagem direita).
  _tiltAngle() {
    let ux = null, uy = null;
    const fresh = this._orientAt && (performance.now() - this._orientAt) < 1500;
    const fromOrient = () => {
      const b = this._beta * Math.PI / 180, g = this._gamma * Math.PI / 180;
      return [-Math.cos(b) * Math.sin(g), Math.sin(b)];
    };
    const hasO = this._beta != null && this._gamma != null && isFinite(this._beta) && isFinite(this._gamma);
    if (fresh && hasO) { [ux, uy] = fromOrient(); }
    else if (this._grav) { ux = this._grav.x; uy = this._grav.y; }
    else if (hasO) { [ux, uy] = fromOrient(); }
    else return null;
    const a = this._screenAngle();
    let sx, sy;
    if (a === 90) { sx = -uy; sy = ux; }        // paisagem esquerda: direita da tela = -Y do aparelho
    else if (a === 180) { sx = -ux; sy = -uy; }
    else if (a === 270) { sx = uy; sy = -ux; }  // paisagem direita: direita da tela = +Y do aparelho
    else { sx = ux; sy = uy; }
    if (Math.hypot(sx, sy) < 0.08) return this._tiltLast ?? null; // aparelho deitado na mesa: sem eixo definido
    const deg = -Math.atan2(sx, sy) * 180 / Math.PI; // + = direita da tela para baixo
    this._tiltLast = deg;
    return deg;
  },
  requestTiltCal() {
    this._tiltPending = true; this._tiltBuf = []; this._tiltZero = null; this._tiltFilt = 0;
  },
  _wrap180(d) { return ((d + 180) % 360 + 360) % 360 - 180; },
  _finishCal(buf) {
    let sx = 0, sy = 0;
    for (const v of buf) { sx += Math.cos(v * Math.PI / 180); sy += Math.sin(v * Math.PI / 180); }
    this._tiltZero = Math.atan2(sy, sx) * 180 / Math.PI;
    this._tiltPending = false; this._tiltBuf = [];
    this._tiltFilt = 0;
    this.cal = { zero: +this._tiltZero.toFixed(2), ang: this._screenAngle() };
  },
  // botão antigo "Calibrar inclinação" da tela CONTROLES e botão 🎯 Zerar
  calibrate(silent) {
    const a = this._tiltAngle();
    if (a == null) this.requestTiltCal(); else this._finishCal([a]);
    if (!silent) this._tiltFeedback();
    this._renderCards();
  },
  recalibrateNow() {
    const a = this._tiltAngle();
    if (a != null) this._finishCal([a]); else this.requestTiltCal();
    this._tiltS = 0; this.steer = 0;
    this._tiltFeedback();
    this._buzz(10);
  },
  _tiltFeedback() {
    const m = $('drvTiltMsg');
    if (m) {
      m.textContent = 'Direção calibrada';
      m.classList.add('on');
      clearTimeout(this._tiltMsgTo);
      this._tiltMsgTo = setTimeout(() => m.classList.remove('on'), 1400);
    } else if (this.G && this.G.ui) this.G.ui.toast('Direção calibrada', 1400);
  },
  _tiltSteer(dt) {
    this._checkScreenRot(false);
    const a = this._tiltAngle();
    if (a == null) return 0;
    if (this._tiltPending || this._tiltZero == null) {
      // zero automático: média circular das 3 primeiras leituras válidas após ativar/entrar no carro/girar a tela
      const buf = this._tiltBuf || (this._tiltBuf = []);
      buf.push(a);
      if (buf.length >= 3) this._finishCal(buf);
      this._tiltFilt = 0;
      return 0;
    }
    const raw = this._wrap180(a - this._tiltZero);
    const D = 3.5, R = 30;
    const mag = Math.abs(raw);
    let target = 0;
    if (mag > D) {
      const t = Math.min(1, (mag - D) / (R - D));
      target = Math.sign(raw) * (t * t * (3 - 2 * t) * 0.6 + t * 0.4); // curva progressiva, clamp [-1, 1]
    }
    const step = Math.min(0.1, Math.max(0.001, dt || 1 / 60));
    const k = 1 - Math.exp(-step / 0.06); // passa-baixa suave (~60 ms), sem atraso perceptível
    this._tiltFilt = (this._tiltFilt || 0) + (target - this._tiltFilt) * k;
    if (target === 0 && Math.abs(this._tiltFilt) < 0.004) this._tiltFilt = 0;
    return clamp(this._tiltFilt, -1, 1);
  },

  _parkAct(on) {
    const act = $('bAct'), right = document.querySelector('.drvRight'), btns = $('btns');
    if (!act) return;
    if (on && right && act.parentNode !== right) {
      this._actParent = act.parentNode;
      this._actNext = act.nextSibling;
      right.appendChild(act);
    } else if (!on && this._actParent && act.parentNode !== this._actParent) {
      if (this._actNext && this._actNext.parentNode === this._actParent) this._actParent.insertBefore(act, this._actNext);
      else this._actParent.appendChild(act);
      this._actParent = this._actNext = null;
    }
  },
  setCruise(v, silent) {
    this.cruise = clamp(v, 0.18, 1);
    const th = $('drvThumb'), pct = $('drvPct');
    if (th) th.style.bottom = ((this.cruise - 0.18) / 0.82 * 100) + '%';
    if (pct) pct.textContent = Math.round(this.cruise * 100);
    if (!silent) this.persist();
  },

  openSettings() {
    const el = $('driveSet'); if (!el) return;
    el.hidden = false;
    this._wasPaused = this.G && this.G.paused;
    if (this.G && this.G.started) this.G.paused = true;
    if (this.G && this.G.phoneOpen && this.G.ui) this.G.ui.closePhone();
    this._renderCards();
    if (this.mode === 'inclinar') this.requestTilt();
  },
  closeSettings() {
    const el = $('driveSet'); if (el) el.hidden = true;
    if (this.G && this.G.started) this.G.paused = !!this._wasPaused;
  },

  setDriving(on, veh) {
    const ground = !!(on && veh && !veh.spec.air);
    if (this.driving === ground && (!ground || this._veh === veh)) {
      if (!ground) { this.hardBrake = false; }
      return;
    }
    const entering = ground && (!this.driving || this._veh !== veh);
    this.driving = ground; this._veh = veh;
    if (entering && this.mode === 'inclinar') this.requestTiltCal(); // t527: zera ao entrar no veículo
    document.body.classList.toggle('driving', ground);
    const hud = $('driveHud'); if (hud) hud.hidden = !ground;
    this._parkAct(ground);
    if (!ground) {
      this.hardBrake = false; this.reverse = false; this.brakeReverse = false; this._brDown = false; this._brHoldT = 0; this._brStopT = 0; this._nitroT = 0; this._hbT = 0;
      this._holds.clear(); this._wheelDrag = null; this._wheelA = 0; this.steer = 0;
      const rv = $('drvRev'); if (rv) rv.classList.remove('on');
      if (this._setBrVisual) this._setBrVisual('idle'); else { const br = $('drvBrake'); if (br) br.classList.remove('on'); }
      // stick volta a funcionar: zona já visível via CSS
    } else {
      if (this.mode === 'inclinar') this.requestTilt();
      const night = this.G && this.G.env && this.G.env.night > 0.35;
      const bm = $('drvBeam'); if (bm) bm.hidden = !night;
    }
    this._applyModeClass();
  },

  _uiTarget(el) {
    return !!(el && el.closest && el.closest('#btns, #driveHud, #icons, #quick, #driveSet, #phone, #start, button, a, input, select, #serpHud, #stHud, #stRes, #raceSel, #raceEnd, #garage, #homeSel'));
  },
  _padDown(e) {
    if (!this.driving || (this.G && this.G.paused)) return;
    if (this._uiTarget(e.target)) return;
    e.preventDefault();
    try { $('drivePad').setPointerCapture(e.pointerId); } catch { }
    const rec = { x: e.clientX, y: e.clientY, t: performance.now(), kind: 'tap', look: false };
    const yf = e.clientY / innerHeight, xf = e.clientX / innerWidth;
    if (isTocar(this.mode) && yf > 0.18) {
      rec.kind = 'steer';
      this._holds.set(e.pointerId, rec);
      this._recomputeTocar();
    } else {
      rec.kind = 'look'; rec.look = true; rec.lx = e.clientX; rec.ly = e.clientY;
      this._holds.set(e.pointerId, rec);
    }
  },
  _padMove(e) {
    const r = this._holds.get(e.pointerId); if (!r) return;
    const dx = e.clientX - r.x, dy = e.clientY - r.y;
    if (r.kind === 'look' || (r.kind === 'steer' && this._holds.size > 1 && r.look)) {
      const G = this.G; if (G && !G.paused) {
        const sens = (G.save && G.save.sens) || 1;
        G.camYaw -= (e.clientX - (r.lx ?? r.x)) * 0.006 * sens;
        G.camPitch = clamp((G.camPitch || 0) + (e.clientY - (r.ly ?? r.y)) * 0.004 * sens, -0.35, 1.1);
        r.lx = e.clientX; r.ly = e.clientY;
      }
    }
    if (Math.hypot(dx, dy) > 12) r.moved = true;
  },
  _padUp(e) {
    const r = this._holds.get(e.pointerId);
    if (r) {
      const dt = performance.now() - r.t;
      const dx = e.clientX - r.x, dy = e.clientY - r.y;
      const L = Math.hypot(dx, dy);
      if (dt < 420 && L > 56 && Math.abs(dy) > Math.abs(dx) * 1.25) {
        if (dy < 0) this.fireNitro(); else this.fireDrift();
      }
      this._holds.delete(e.pointerId);
      if (r.kind === 'steer') this._recomputeTocar();
    }
  },
  _recomputeTocar() {
    if (!isTocar(this.mode)) return;
    let s = 0, n = 0;
    for (const r of this._holds.values()) {
      if (r.kind !== 'steer') continue;
      const nx = (r.x / innerWidth) * 2 - 1;
      const a = Math.abs(nx);
      if (a < 0.08) continue;
      const t = Math.min(1, (a - 0.08) / 0.7);
      s += Math.sign(nx) * (t * t * (3 - 2 * t)); // smoothstep
      n++;
    }
    this._tocarSteer = n ? clamp(s / n, -1, 1) : 0;
  },
  fireNitro() {
    this._nitroT = 1.15; this._buzz(14); this.nitroTaps = (this.nitroTaps || 0) + 1; // t440: cada deslize conta (2º = nitro nível 2)
    if (this.G && this.G.ui) this.G.ui.toast('🔥 Nitro', 700);
  },
  // t571: o carro está em drift? (estado de drift, drift assistido do botão/Espaço, ou escorregando muito de lado)
  isDriftingNow() {
    const v = this._veh;
    if (!this.driving || !v || v.spec.boat || v.spec.air) return false;
    if (v.drifting || v.swD) return true;
    const d528 = this.G && this.G.nov && this.G.nov.get('drift528');
    if (d528 && (d528._driftBtnDown || d528._spaceDown) && Math.hypot(v.vx, v.vz) >= 5.5) return true;
    const spd = Math.hypot(v.vx, v.vz);
    if (spd > 6 && ((v.driftAng || 0) > 0.17 || (v.drift || 0) > 2.6)) return true;
    if (spd > 6 && v.recover !== undefined && v.recover < 0.9 && (v.drift || 0) > 1.4) return true;
    return false;
  },
  // t571: cancela o drift e alinha a velocidade com a frente do carro (mantém o embalo para frente)
  cancelDrift() {
    const v = this._veh; if (!v) return false;
    this._kick = false; this._hbT = 0; this.hb = false;
    const d528 = this.G && this.G.nov && this.G.nov.get('drift528');
    if (d528) { d528._driftBtnDown = false; d528._spaceDown = false; if (d528.driftBtnEl) d528.driftBtnEl.classList.remove('on'); }
    if (typeof v.stopDrift === 'function') v.stopDrift();
    this.driftStops = (this.driftStops || 0) + 1;
    if (this.G && this.G.ui) this.G.ui.toast('🛑 Drift encerrado · carro estabilizado', 800);
    return true;
  },
  fireDrift() {
    this._kick = true; this._hbT = 0.2; this._buzz(12);
    if (this.G && this.G.ui) this.G.ui.toast('🌀 Drift', 700);
  },
  _buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch { } },
  _syncWheel() {
    const face = $('drvWheelFace');
    if (face) face.style.transform = `rotate(${this._wheelA * 55}deg)`;
    if (!this._wheelDrag) this._wheelA *= 0.86;
  },
  _wheelSteer() {
    const a = this._wheelA;
    const x = a / 1.05;
    const ax = Math.abs(x);
    if (ax < DEAD) return 0;
    return Math.sign(x) * Math.min(1, (ax - DEAD) / (1 - DEAD));
  },

  tick(dt) {
    if (this._nitroT > 0) this._nitroT = Math.max(0, this._nitroT - dt);
    if (this._hbT > 0) this._hbT = Math.max(0, this._hbT - dt);
    this.nitro = this._nitroT > 0;
    this.hb = this._hbT > 0;
    if (this._brCancelT > 0) { this._brCancelT -= Math.max(0, dt || 0); if (this._brCancelT <= 0 && !this._brDown && this._setBrVisual) this._setBrVisual('idle'); }
    if (this.driving && this.mode === 'volante' && !this._wheelDrag) this._syncWheel();
    if (this.driving && this.mode === 'inclinar') this._tiltS = this._tiltSteer(dt);
    if (this.driving && isTocar(this.mode)) this._recomputeTocar();
    // farol alto só à noite
    const bm = $('drvBeam');
    if (bm && this.driving && this.G && this.G.env) bm.hidden = this.G.env.night < 0.35;
    let st = 0;
    if (isTocar(this.mode)) st = this._tocarSteer || 0;
    else if (this.mode === 'inclinar') st = this._tiltS || 0;
    else st = this._wheelSteer();
    this.steer = st;
    // t513: máquina de 3 estágios do botão vermelho de Freio (toque curto=drift -> segurar=freio -> continuar=ré)
    // t571: o toque que cancelou o drift só estabiliza; segurar além de 0.6 s volta a frear/dar ré normalmente
    if (this._brDown && this._brCancelDrift && Math.max(this._brHoldT + Math.max(0, dt || 0), (performance.now() - this._brDownAt) / 1000) < 0.6) {
      this._brHoldT += Math.max(0, dt || 0);
      this.hardBrake = false;
      this.brakeReverse = false;
    } else if (this._brDown) {
      this._brHoldT += Math.max(0, dt || 0);
      const wallT = (performance.now() - this._brDownAt) / 1000;
      const holdT = Math.max(this._brHoldT, wallT);
      const vf = this._veh ? (this._veh.vf || 0) : 0;
      const TAP_MAX = 0.22;
      if (holdT < TAP_MAX) {
        this.hardBrake = false;
        this.brakeReverse = false;
        if (this._brStage !== 'tap' && this._setBrVisual) this._setBrVisual('tap');
      } else if (this._brStage === 'rev') {
        this.hardBrake = false;
        this.brakeReverse = true;
      } else if (vf > 0.6) {
        this.hardBrake = true;
        this.brakeReverse = false;
        this._brStopT = 0;
        if (this._brStage !== 'brake' && this._setBrVisual) this._setBrVisual('brake');
      } else {
        this._brStopT += Math.max(0, dt || 0);
        const alreadyStopped = this._brStage === 'tap' || this._brStopT >= 0.08 || vf <= 0.25;
        if (alreadyStopped) {
          this.hardBrake = false;
          this.brakeReverse = true;
          if (this._setBrVisual) this._setBrVisual('rev');
        } else {
          this.hardBrake = true;
          this.brakeReverse = false;
          if (this._brStage !== 'brake' && this._setBrVisual) this._setBrVisual('brake');
        }
      }
    }
    // acelerador / ré / freio
    if (this.hardBrake) this.thr = -1;
    else if (this.brakeReverse || this.reverse) this.thr = -0.9;
    else this.thr = this.cruise;
  },

  input() {
    return {
      x: this.steer,
      y: this.thr,
      hb: this.hb,
      nitro: this.nitro, nitroTaps: this.nitroTaps || 0,
      hardBrake: this.hardBrake,
      limit: this.reverse || this.brakeReverse || this.hardBrake ? 1 : this.cruise,
      reverse: !!(this.reverse || this.brakeReverse),
      brakeStage: this._brStage || 'idle',
      highBeam: this.highBeam,
      kick: (() => { const k = !!this._kick; this._kick = false; return k; })()
    };
  },

  // fade curto no reposicionamento automático da corrida
  fade(fn) {
    const el = this._fadeEl || $('respawnFx');
    if (!el) { fn && fn(); return; }
    if (this._fading) { fn && fn(); return; }
    this._fading = true;
    el.classList.add('on');
    setTimeout(() => {
      try { fn && fn(); } catch (e) { console.warn(e); }
      setTimeout(() => { el.classList.remove('on'); this._fading = false; }, 200);
    }, 150);
  },

  // testes
  inspect() {
    return {
      mode: this.mode, cruise: this.cruise, driving: this.driving, steer: this.steer, thr: this.thr,
      hb: this.hb, nitro: this.nitro, nitroTaps: this.nitroTaps || 0, hardBrake: this.hardBrake, reverse: !!(this.reverse || this.brakeReverse), brakeReverse: !!this.brakeReverse, brakeStage: this._brStage || 'idle', driftTaps: this.driftTaps || 0, driftStops: this.driftStops || 0, highBeam: this.highBeam,
      key: DRIVE_KEY, cal: this.cal, wheel: this._wheelA,
      tilt: { zero: this._tiltZero ?? null, pending: !!this._tiltPending, angle: this._tiltLast ?? null, screen: this._screenAngle(), btn: !!($('drvTiltCal') && !$('drvTiltCal').hidden) }
    };
  }
};

export function respawnFade(fn) { return DriveUI.fade(fn); }
