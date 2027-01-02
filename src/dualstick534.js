// t534: Dois Joysticks Analógicos ergonômicos (Dual-Stick) + arco de manobras acrobáticas
// Para Aviões Acrobáticos (avioes526, agua523, ilhas509) e Helicóptero da Cobertura (torre524).
// 100% DOM API (zero innerHTML/eval/Function), lazy-load via t483.js (0 KB no download inicial).

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function makeEl(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
}

export class DualStick534 {
  constructor(G) {
    this.G = G;
    this.isNeon = !!(G && (G.isNeon || (typeof document !== 'undefined' && /neon/i.test(document.title || ''))));
    this.mode = null; // null | 'heli' | 'plane526' | 'plane523' | 'plane509'
    this.active = false;
    this.state = {
      active: false,
      mode: null,
      lx: 0, ly: 0, // Analógico Esquerdo: x (-1 esq .. +1 dir), y (-1 baixo .. +1 cima)
      rx: 0, ry: 0, // Analógico Direito:  x (-1 esq .. +1 dir), y (-1 baixo .. +1 cima)
      hoverBrake: false,
    };
    this._ptrs = { L: null, R: null };
    this._built = false;
    if (G) G.dualStick534 = this.state;

    if (typeof document !== 'undefined') {
      this._injectStyles();
      this._buildUI();
    }
  }

  _injectStyles() {
    if (document.getElementById('ds534Css')) return;
    const acc = this.isNeon ? '#ff3fa8' : '#ffd23f';
    const acc2 = '#29f0ff';
    const st = document.createElement('style');
    st.id = 'ds534Css';
    st.textContent = [
      'body.ds534-active #touch,body.ds534-active #av526Ctrl,body.ds534-active .av526Ctrl{display:none!important}',
      'body.ds534-active #ag523PlaneHud .ag523Btn{display:none!important}',
      'body.ds534-active #t524HeliHud .t524Btn{display:none!important}',
      'body.ds534-active #area,body.ds534-active #p517Sprint,body.ds534-active #p517Board,body.ds534-active #p517Bar{display:none!important}',
      'body.ds534-active #mapw{top:138px!important;bottom:auto!important;left:14px!important;transform:scale(0.68);transform-origin:top left}',
      '@media(max-width:720px),(max-height:480px){body.ds534-active #mapw{display:none!important}}',
      'body.ds534-prancha #p517Up,body.ds534-prancha #p517Down{display:none!important}',
      '#ds534Root.prancha .ds534Btn{min-height:46px;min-width:46px;font-size:13px}',
      '.ds534RowR{display:flex;flex-direction:row;align-items:flex-end;gap:8px;pointer-events:none}',
      '.ds534VCol{display:flex;flex-direction:column;gap:8px;pointer-events:auto;margin-bottom:22px}',
      '.ds534VCol[hidden]{display:none!important}',
      '.ds534VCol .ds534Btn{min-width:52px!important;min-height:50px!important;padding:4px 6px!important;font-size:12px!important;line-height:1.05;touch-action:none}',
      '#ds534BtnFUp{background:rgba(20,120,220,.9)}#ds534BtnFDn{background:rgba(120,52,200,.9)}#ds534BtnTrick{min-width:62px!important;touch-action:none}',
      '@media(max-height:440px){.ds534VCol{gap:6px;margin-bottom:16px}.ds534VCol .ds534Btn{min-height:44px!important;min-width:48px!important}}',
      '#ds534BtnNitro{position:relative;min-width:90px!important;white-space:nowrap;min-height:56px!important;padding:6px 12px 12px!important;overflow:hidden;touch-action:none}',
      '#ds534BtnNitro.vazio{filter:grayscale(.7);opacity:.75}',
      '.ds534Ring{position:absolute;inset:2px;border-radius:999px;pointer-events:none;background:conic-gradient(var(--rc,#ffd36b) calc(var(--p,1)*360deg),rgba(255,255,255,.14) 0);-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 4px),#000 calc(100% - 3px));mask:radial-gradient(farthest-side,transparent calc(100% - 4px),#000 calc(100% - 3px))}',
      '.ds534Ring.on{--rc:#fff27a}.ds534Ring.rec{--rc:#29f0ff}#ds534BtnNitro.on{box-shadow:0 0 16px #ff7b1c,0 4px 14px rgba(0,0,0,.42)}',
      '.ds534Charge{position:absolute;left:8px;right:8px;bottom:5px;height:5px;border-radius:3px;background:rgba(255,255,255,.22);pointer-events:none}',
      '.ds534Charge i{display:block;height:100%;width:100%;border-radius:3px;background:linear-gradient(90deg,#29f0ff,#e8fbff);transform-origin:left center}',
      '#ds534Root.prancha #ds534StickR .ds534Tick.w,#ds534Root.prancha #ds534StickR .ds534Tick.e,#ds534Root.prancha #ds534StickR .ds534CrossH{display:none}',
      '#ds534Root{position:fixed;inset:0;z-index:31;pointer-events:none;user-select:none;-webkit-user-select:none;touch-action:none}',
      '#ds534Root[hidden]{display:none!important}',
      '.ds534Side{position:fixed;bottom:22px;display:flex;flex-direction:column;align-items:center;gap:10px;pointer-events:none}',
      '.ds534Side.left{left:26px;align-items:flex-start}',
      '.ds534Side.right{right:26px;align-items:flex-end}',
      '.ds534Arc{display:flex;flex-wrap:wrap;gap:7px;max-width:210px;pointer-events:auto}',
      '.ds534Side.left .ds534Arc{justify-content:flex-start}',
      '.ds534Side.right .ds534Arc{justify-content:flex-end}',
      '.ds534Btn{appearance:none;border:1.5px solid rgba(41,240,255,0.52);background:rgba(10,18,34,0.86);color:#f3f8ff;border-radius:999px;padding:7px 11px;font:800 12px/1.1 system-ui,sans-serif;cursor:pointer;white-space:nowrap;box-shadow:0 4px 14px rgba(0,0,0,0.42);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);touch-action:manipulation;transition:transform .08s ease,background .12s ease}',
      '.ds534Btn:active,.ds534Btn.on{transform:scale(0.94);background:linear-gradient(135deg,' + acc2 + ',' + acc + ');color:#08101e;border-color:#fff}',
      '.ds534Btn.pri{background:linear-gradient(135deg,#ff7b1c,#ff3f70);border-color:' + acc + ';color:#fff}',
      '.ds534Btn.exit{background:rgba(217,119,6,0.9);border-color:#fde68a;color:#0b1320}',
      '.ds534Btn[hidden]{display:none!important}',
      '.ds534StickWrap{display:flex;flex-direction:column;align-items:center;gap:5px;pointer-events:auto}',
      '.ds534Pad{position:relative;width:116px;height:116px;border-radius:50%;background:radial-gradient(circle at 50% 42%,rgba(22,36,60,0.72),rgba(8,14,26,0.88));border:2px solid rgba(41,240,255,0.62);box-shadow:0 8px 26px rgba(0,0,0,0.5),inset 0 0 18px rgba(41,240,255,0.18);touch-action:none;cursor:grab}',
      '.ds534Pad.active{border-color:' + acc + ';box-shadow:0 8px 28px rgba(0,0,0,0.55),inset 0 0 22px rgba(255,210,63,0.28);cursor:grabbing}',
      '.ds534Ring{position:absolute;inset:14px;border-radius:50%;border:1px dashed rgba(255,255,255,0.2);pointer-events:none}',
      '.ds534CrossH{position:absolute;left:16px;right:16px;top:50%;height:1px;background:rgba(255,255,255,0.12);pointer-events:none}',
      '.ds534CrossV{position:absolute;top:16px;bottom:16px;left:50%;width:1px;background:rgba(255,255,255,0.12);pointer-events:none}',
      '.ds534Tick{position:absolute;font:800 10px/1 system-ui,sans-serif;color:rgba(195,235,255,0.72);pointer-events:none}',
      '.ds534Tick.n{top:4px;left:50%;transform:translateX(-50%)}',
      '.ds534Tick.s{bottom:4px;left:50%;transform:translateX(-50%)}',
      '.ds534Tick.w{left:5px;top:50%;transform:translateY(-50%)}',
      '.ds534Tick.e{right:5px;top:50%;transform:translateY(-50%)}',
      '.ds534Knob{position:absolute;left:50%;top:50%;width:48px;height:48px;margin:-24px 0 0 -24px;border-radius:50%;background:radial-gradient(circle at 35% 32%,#e8f9ff,#59d8ff 42%,#10335a 100%);border:2px solid rgba(255,255,255,0.88);box-shadow:0 4px 14px rgba(0,0,0,0.55),inset 0 2px 5px rgba(255,255,255,0.45);pointer-events:none;will-change:transform}',
      '.ds534Pad.rightPad .ds534Knob{background:radial-gradient(circle at 35% 32%,#fff6d6,' + acc + ' 45%,#5c260e 100%)}',
      '.ds534Lbl{background:rgba(8,14,26,0.82);color:#d7eeff;border:1px solid rgba(255,255,255,0.18);border-radius:99px;padding:2px 9px;font:700 10.5px/1.25 system-ui,sans-serif;white-space:nowrap;letter-spacing:.02em}',
      '@media(max-width:520px){.ds534Side{bottom:16px;gap:8px}.ds534Side.left{left:10px}.ds534Side.right{right:10px}.ds534Arc{max-width:166px;gap:5px}.ds534Btn{padding:6px 8px;font-size:11px}.ds534Pad{width:104px;height:104px}.ds534Knob{width:42px;height:42px;margin:-21px 0 0 -21px}.ds534Lbl{font-size:10px;padding:2px 7px}}',
      '@media(max-height:440px){.ds534Side{bottom:10px;gap:6px}.ds534Side.left{left:14px}.ds534Side.right{right:14px}.ds534Arc{max-width:210px;gap:5px}.ds534Btn{padding:5px 8px;font-size:10.5px}.ds534Pad{width:92px;height:92px}.ds534Knob{width:38px;height:38px;margin:-19px 0 0 -19px}.ds534Lbl{font-size:9.5px;padding:1px 7px}}',
    ].join('');
    document.head.appendChild(st);
  }

  _makeStick(side) {
    const wrap = makeEl('div', 'ds534StickWrap');
    const pad = makeEl('div', 'ds534Pad ' + (side === 'L' ? 'leftPad' : 'rightPad'));
    pad.id = side === 'L' ? 'ds534StickL' : 'ds534StickR';
    pad.setAttribute('role', 'slider');
    pad.setAttribute('aria-label', side === 'L' ? 'Analógico Esquerdo' : 'Analógico Direito');

    const ring = makeEl('div', 'ds534Ring');
    const ch = makeEl('div', 'ds534CrossH');
    const cv = makeEl('div', 'ds534CrossV');
    const tN = makeEl('span', 'ds534Tick n', '▲');
    const tS = makeEl('span', 'ds534Tick s', '▼');
    const tW = makeEl('span', 'ds534Tick w', '◀');
    const tE = makeEl('span', 'ds534Tick e', '▶');
    const knob = makeEl('div', 'ds534Knob');
    knob.id = side === 'L' ? 'ds534KnobL' : 'ds534KnobR';

    pad.append(ring, ch, cv, tN, tS, tW, tE, knob);
    const lbl = makeEl('div', 'ds534Lbl', side === 'L' ? 'Potência · Ajuste' : 'Direção · Altura');
    wrap.append(pad, lbl);

    const updateFromEvent = (e) => {
      const r = pad.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const cx = r.left + r.width * 0.5;
      const cy = r.top + r.height * 0.5;
      const maxR = Math.max(18, r.width * 0.36);
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(dist, maxR);
      const nx = dist > 1e-4 ? (dx / dist) * (clamped / maxR) : 0;
      const ny = dist > 1e-4 ? -(dy / dist) * (clamped / maxR) : 0; // cima = +1, baixo = -1
      this.setStick(side, nx, ny);
    };

    pad.addEventListener('pointerdown', (e) => {
      if (this._ptrs[side] !== null) return;
      e.preventDefault();
      e.stopPropagation();
      this._ptrs[side] = e.pointerId;
      if (side === 'R') { this._tapT0 = performance.now(); this._tapX = e.clientX; this._tapY = e.clientY; this._tapMv = 0; }
      pad.classList.add('active');
      try { pad.setPointerCapture(e.pointerId); } catch (_) {}
      updateFromEvent(e);
    });
    pad.addEventListener('pointermove', (e) => {
      if (this._ptrs[side] !== e.pointerId) return;
      e.preventDefault();
      if (side === 'R') this._tapMv = Math.max(this._tapMv || 0, Math.hypot(e.clientX - this._tapX, e.clientY - this._tapY));
      updateFromEvent(e);
    });
    const endPtr = (e) => {
      if (this._ptrs[side] !== e.pointerId) return;
      this._ptrs[side] = null;
      pad.classList.remove('active');
      if (side === 'R' && this.mode === 'prancha') { const now = performance.now(); if (now - (this._tapT0 || 0) < 230 && (this._tapMv || 0) < 12) { if (now - (this._lastTap || 0) < 380) { this.state.rTap2 = now; this._lastTap = 0; } else this._lastTap = now; } }
      this.setStick(side, 0, 0);
    };
    pad.addEventListener('pointerup', endPtr);
    pad.addEventListener('pointercancel', endPtr);
    pad.addEventListener('lostpointercapture', endPtr);

    return { wrap, pad, knob, lbl, tN, tS, tW, tE };
  }

  _buildUI() {
    if (this._built) return;
    this._built = true;

    this.root = makeEl('div');
    this.root.id = 'ds534Root';
    this.root.hidden = true;

    // Lado Esquerdo: botões de assistência + Analógico Esquerdo
    this.leftSide = makeEl('div', 'ds534Side left');
    this.leftArc = makeEl('div', 'ds534Arc');
    this.leftArc.id = 'ds534ArcL';

    this.btnTurbo = makeEl('button', 'ds534Btn pri', '🔥 Turbo');
    this.btnTurbo.id = 'ds534BtnTurbo';
    this.btnTurbo.onclick = () => this._onTurbo();

    this.btnSmoke = makeEl('button', 'ds534Btn', '💨 Fumaça');
    this.btnSmoke.id = 'ds534BtnSmoke';
    this.btnSmoke.onclick = () => this._onSmoke();

    this.btnHover = makeEl('button', 'ds534Btn', '🎯 Pairar');
    this.btnHover.id = 'ds534BtnHover';
    this.btnHover.onpointerdown = (e) => { e.preventDefault(); this.state.hoverBrake = true; this.btnHover.classList.add('on'); };
    const endHover = () => { this.state.hoverBrake = false; this.btnHover.classList.remove('on'); };
    this.btnHover.onpointerup = this.btnHover.onpointerleave = this.btnHover.onpointercancel = endHover;

    this.btnThermal = makeEl('button', 'ds534Btn pri', '🌬️ Térmica');
    this.btnThermal.id = 'ds534BtnThermal';
    this.btnThermal.onclick = () => this._onThermal();

    this.btnExit = makeEl('button', 'ds534Btn exit', '↩ Sair');
    this.btnExit.id = 'ds534BtnExit';
    this.btnExit.onclick = () => this._onExit();

    this.leftArc.append(this.btnTurbo, this.btnSmoke, this.btnHover, this.btnThermal, this.btnExit);
    this.stickL = this._makeStick('L');
    this.leftSide.append(this.leftArc, this.stickL.wrap);

    // Lado Direito: arco de manobras acrobáticas + Analógico Direito
    this.rightSide = makeEl('div', 'ds534Side right');
    this.rightArc = makeEl('div', 'ds534Arc');
    this.rightArc.id = 'ds534ArcR';

    this.btnLoop = makeEl('button', 'ds534Btn', '🔄 Loop');
    this.btnLoop.id = 'ds534BtnLoop';
    this.btnLoop.onclick = () => this._onManeuver('loop');

    this.btnRoll = makeEl('button', 'ds534Btn', '🌀 Tonel');
    this.btnRoll.id = 'ds534BtnRoll';
    this.btnRoll.onclick = () => this._onManeuver('roll');

    this.btnSpin = makeEl('button', 'ds534Btn', '⚡ Giro 360°');
    this.btnSpin.id = 'ds534BtnSpin';
    this.btnSpin.onclick = () => this._onManeuver('radical');

    // t620u: 🔥 Nitro da prancha voadora (segurar) com barra de carga
    this.btnNitro = makeEl('button', 'ds534Btn pri', '🔥 Nitro');
    this.btnNitro.id = 'ds534BtnNitro';
    this.btnNitro.type = 'button';
    this.btnNitro.hidden = true;
    this.nitroBar = makeEl('i');
    const chg = makeEl('span', 'ds534Charge');
    chg.appendChild(this.nitroBar);
    this.btnNitro.appendChild(chg);
    this.nitroRing = makeEl('span', 'ds534Ring'); this.btnNitro.appendChild(this.nitroRing); // ACDM-111: anel de contagem
    const prn = () => this.G && this.G.nov && this.G.nov.get && this.G.nov.get('prancha517');
    this.btnNitro.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); try { this.btnNitro.setPointerCapture(e.pointerId); } catch (_) {} if (this.G && this.G.audio && this.G.audio.init) this.G.audio.init(); const p = prn(); if (p && p.toggleNitro) p.toggleNitro(); }); // ACDM-111: um toque liga/desliga (não precisa segurar)
    const nOff = () => { };
    this.btnNitro.addEventListener('pointerup', nOff);
    this.btnNitro.addEventListener('pointercancel', nOff);
    this.btnNitro.addEventListener('lostpointercapture', nOff);

    // ACDM-112: 🤸 Manobra (segurar + empurrar o analógico direito) e ⏫/⏬ subida/descida rápida ao lado do analógico direito
    this.btnTrick = makeEl('button', 'ds534Btn', '🤸 Manobra');
    this.btnTrick.id = 'ds534BtnTrick'; this.btnTrick.type = 'button'; this.btnTrick.hidden = true;
    const holdPr = (el, fn) => {
      const on = (e) => { e.preventDefault(); e.stopPropagation(); try { el.setPointerCapture(e.pointerId); } catch (_) {} el.classList.add('on'); fn(true); };
      const off = () => { el.classList.remove('on'); fn(false); };
      el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('lostpointercapture', off);
    };
    holdPr(this.btnTrick, (v) => { const p = prn(); if (p && p.tricks) p.tricks.btnHeld = v; });
    this.vcol = makeEl('div', 'ds534VCol'); this.vcol.hidden = true;
    this.btnFUp = makeEl('button', 'ds534Btn', '⏫'); this.btnFUp.id = 'ds534BtnFUp'; this.btnFUp.type = 'button'; this.btnFUp.setAttribute('aria-label', 'Subida rápida');
    this.btnFDn = makeEl('button', 'ds534Btn', '⏬'); this.btnFDn.id = 'ds534BtnFDn'; this.btnFDn.type = 'button'; this.btnFDn.setAttribute('aria-label', 'Descida rápida');
    holdPr(this.btnFUp, (v) => { const p = prn(); if (p) p.fastUp = v; });
    holdPr(this.btnFDn, (v) => { const p = prn(); if (p) p.fastDown = v; });
    this.vcol.append(this.btnFUp, this.btnFDn);
    this.rightArc.append(this.btnNitro, this.btnTrick, this.btnLoop, this.btnRoll, this.btnSpin);
    this.stickR = this._makeStick('R');
    const rowR = makeEl('div', 'ds534RowR'); rowR.append(this.vcol, this.stickR.wrap);
    this.rightSide.append(this.rightArc, rowR);

    this.root.append(this.leftSide, this.rightSide);
    document.body.appendChild(this.root);
  }

  setStick(side, x, y) {
    let knobX = null;
    if (side === 'R' && this.mode === 'prancha') { this.state.rxT = clamp(x, -1, 1); this.state.ryT = clamp(y, -1, 1); knobX = x; x = 0; } // t620u: direito da prancha = só sobe/desce (ACDM-112: x cru vai para as manobras)
    const DEAD = 0.06;
    const mag = Math.hypot(x, y);
    let vx = 0, vy = 0;
    if (mag > DEAD) {
      const m = Math.min(1, mag);
      const t = (m - DEAD) / (1 - DEAD);
      vx = clamp((x / mag) * t, -1, 1);
      vy = clamp((y / mag) * t, -1, 1);
    }
    if (side === 'L') {
      this.state.lx = vx;
      this.state.ly = vy;
      this._renderKnob(this.stickL, vx, vy);
    } else {
      this.state.rx = vx;
      this.state.ry = vy;
      this._renderKnob(this.stickR, knobX != null ? clamp(knobX, -1, 1) : vx, vy);
    }
  }

  resetSticks() {
    this._ptrs.L = null;
    this._ptrs.R = null;
    this.state.hoverBrake = false;
    if (this.stickL && this.stickL.pad) this.stickL.pad.classList.remove('active');
    if (this.stickR && this.stickR.pad) this.stickR.pad.classList.remove('active');
    this.setStick('L', 0, 0);
    this.setStick('R', 0, 0);
  }

  _renderKnob(st, x, y) {
    if (!st || !st.knob || !st.pad) return;
    const w = st.pad.offsetWidth || 104;
    const maxPx = w * 0.34;
    st.knob.style.transform = 'translate(' + (x * maxPx).toFixed(1) + 'px,' + (-y * maxPx).toFixed(1) + 'px)';
  }

  _detectMode() {
    const nov = this.G && this.G.nov;
    if (!nov || !nov.get) return null;
    const v535 = nov.get('voo535');
    if (v535 && v535.active && (v535.mode === 'parachute' || v535.mode === 'glider')) return v535.mode;
    const tr = nov.get('torre524');
    if (tr && tr.heli && tr.heli.active) return 'heli';
    const av = nov.get('avioes526');
    if (av && av.race && av.race.player) return 'plane526';
    const ag = nov.get('agua523');
    if (ag && ag.activePlane) return 'plane523';
    const il = nov.get('ilhas509');
    if (il && il.mode === 'seaplane' && il.seaplane) return 'plane509';
    // t620u: prancha voadora — analógicos só no celular/toque (no PC fica o teclado)
    const pr = nov.get('prancha517');
    if (pr && pr.on && typeof document !== 'undefined' && document.body.classList.contains('touch')) return 'prancha';
    return null;
  }

  _applyMode(nextMode) {
    if (this.mode === nextMode) return;
    this.mode = nextMode;
    this.active = !!nextMode;
    this.state.active = this.active;
    this.state.mode = nextMode;
    this.resetSticks();
    const isPrancha = nextMode === 'prancha';
    if (!isPrancha) { const pr = this.G && this.G.nov && this.G.nov.get && this.G.nov.get('prancha517'); if (pr) pr.nitroHeld = false; if (this.btnNitro) this.btnNitro.classList.remove('on'); }
    if (typeof document !== 'undefined') document.body.classList.toggle('ds534-prancha', isPrancha);
    if (this.root) this.root.classList.toggle('prancha', isPrancha);

    if (!this.root) return;
    if (!nextMode) {
      this.root.hidden = true;
      document.body.classList.remove('ds534-active');
      return;
    }

    this.root.hidden = false;
    document.body.classList.add('ds534-active');

    const isHeli = nextMode === 'heli';
    const isPlane526 = nextMode === 'plane526';
    const isPlane523 = nextMode === 'plane523';
    const isPara = nextMode === 'parachute';
    const isGlider = nextMode === 'glider';

    this.stickL.lbl.textContent = isPrancha ? 'Pilotar · Direção' : isHeli ? 'Frente · Lateral' : isPara ? 'Avançar · Frear' : isGlider ? 'Planeio · Freio' : 'Potência · Ajuste';
    this.stickR.lbl.textContent = isPrancha ? '▲▼ Altura · deslize = manobra' : isHeli ? 'Giro · Altitude' : isPara ? 'Direção · Curva' : 'Direção · Altura';

    this.btnTurbo.hidden = !isPlane526;
    this.btnSmoke.hidden = !(isPlane526 || isPlane523);
    this.btnHover.hidden = !isHeli;
    this.btnThermal.hidden = !isGlider;
    this.btnNitro.hidden = !isPrancha;
    this.btnTrick.hidden = !isPrancha; this.vcol.hidden = !isPrancha;
    if (!isPrancha) { const pr = this.G && this.G.nov && this.G.nov.get && this.G.nov.get('prancha517'); if (pr) { pr.fastUp = false; pr.fastDown = false; if (pr.tricks) pr.tricks.btnHeld = false; } }
    this.btnExit.textContent = isPrancha ? '🛹 Descer' : isPara ? '↩ Soltar / Pousar' : isGlider ? '↩ Pousar' : '↩ Sair';
    this.btnExit.hidden = false;

    this.btnLoop.hidden = !(isPlane526 || isPlane523);
    this.btnRoll.hidden = !(isPlane526 || isPlane523);
    this.btnSpin.hidden = !isPlane526;
  }

  _onTurbo() {
    const av = this.G && this.G.nov && this.G.nov.get('avioes526');
    if (av && av.race && av.race.player && av.activateTurbo) av.activateTurbo(2.2);
  }

  _onSmoke() {
    const nov = this.G && this.G.nov;
    if (!nov) return;
    if (this.mode === 'plane526') {
      const av = nov.get('avioes526');
      if (av && av.toggleSmoke) av.toggleSmoke();
    } else if (this.mode === 'plane523') {
      const ag = nov.get('agua523');
      if (ag && ag.togglePlaneSmoke) ag.togglePlaneSmoke();
    }
  }

  _onManeuver(type) {
    const nov = this.G && this.G.nov;
    if (!nov) return;
    if (this.mode === 'plane526') {
      const av = nov.get('avioes526');
      if (av && av.triggerManeuver) av.triggerManeuver(type);
    } else if (this.mode === 'plane523') {
      const ag = nov.get('agua523');
      if (ag && ag.triggerManeuver) ag.triggerManeuver(type === 'radical' ? 'loop' : type);
    }
  }

  _onThermal() {
    const v535 = this.G && this.G.nov && this.G.nov.get('voo535');
    if (v535 && v535.triggerThermal) v535.triggerThermal();
  }

  _onExit() {
    const nov = this.G && this.G.nov;
    if (!nov) return;
    if (this.mode === 'prancha') { const pr = nov.get('prancha517'); if (pr && pr.set) pr.set(false); return; }
    if (this.mode === 'parachute' || this.mode === 'glider') {
      const v535 = nov.get('voo535');
      if (v535 && v535.exitFlight) v535.exitFlight(true);
    } else if (this.mode === 'heli') {
      const tr = nov.get('torre524');
      if (tr && tr.exitHelicopter) tr.exitHelicopter();
    } else if (this.mode === 'plane526') {
      const av = nov.get('avioes526');
      if (av && av.cancelRace) av.cancelRace('✈️ Corrida aérea encerrada.');
    } else if (this.mode === 'plane523') {
      const ag = nov.get('agua523');
      if (ag && ag.exitSeaplane) ag.exitSeaplane();
    } else if (this.mode === 'plane509') {
      const il = nov.get('ilhas509');
      if (il && il.exitMode) il.exitMode();
    }
  }

  update() {
    const m = this._detectMode();
    this._applyMode(m);
    if (!m) return;

    const nov = this.G && this.G.nov;
    if (m === 'prancha') {
      const pr = nov.get('prancha517');
      if (pr) {
        const c = Math.max(0, Math.min(1, pr.nitro || 0));
        this.nitroBar.style.transform = 'scaleX(' + c.toFixed(3) + ')';
        this.btnNitro.classList.toggle('vazio', !!pr._nitroLock);
        { const on = !!pr.nitroOn, lock = !!pr._nitroLock; this.btnNitro.classList.toggle('on', on); // ACDM-111: contagem 30 s / recarga
          const secs = on ? Math.ceil(c * (pr.NITRO_DUR || 30)) : lock ? Math.ceil((1 - c) * (pr.NITRO_RECHARGE || 25)) : 0;
          const lab = on ? '🔥 ' + secs + ' s' : lock ? '⏳ ' + secs + ' s' : '🔥 Nitro';
          if (this._nLab !== lab) { this._nLab = lab; const tn = this.btnNitro.firstChild; if (tn && tn.nodeType === 3) tn.nodeValue = lab; }
          const st = on ? 1 : lock ? 2 : 0;
          if (this.nitroRing && (Math.abs((this._nRing == null ? -1 : this._nRing) - c) > 0.004 || this._nRingS !== st)) { this._nRing = c; this._nRingS = st; this.nitroRing.style.setProperty('--p', c.toFixed(3)); this.nitroRing.className = 'ds534Ring' + (on ? ' on' : lock ? ' rec' : ''); } }
        this.btnNitro.setAttribute('aria-label', 'Nitro ' + Math.round(c * 100) + '%');
      }
      return;
    }
    if (m === 'plane526') {
      const av = nov.get('avioes526');
      if (av && av.race && av.race.player) {
        this.btnTurbo.classList.toggle('on', !!av.race.player.turboActive);
        this.btnSmoke.classList.toggle('on', !!av.smokeOn);
      }
    } else if (m === 'plane523') {
      const ag = nov.get('agua523');
      if (ag && ag.activePlane) {
        this.btnSmoke.classList.toggle('on', !!ag.activePlane.smokeOn);
      }
    } else if (m === 'glider') {
      const v535 = nov.get('voo535');
      if (v535) this.btnThermal.classList.toggle('on', v535.thermalBoost > 0);
    }
  }
}
