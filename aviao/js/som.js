/* Solara Rota 5D · sons sintetizados (Web Audio, sem arquivos): motor do avião (hélice ou turbina) que sobe de tom com o acelerador,
   vento que cresce com a velocidade, motor do carro pela velocidade. Liga no primeiro toque (regra dos navegadores). */
(function () {
  "use strict";
  var R = window.Rota, W = window;
  var S = R.som = { on: R.salvo.som !== false, ctx: null, ativo: false };
  function ruido(ctx) { var n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), u = 0; for (var i = 0; i < n; i++) { u = (u + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = u * 3.5; } var s = ctx.createBufferSource(); s.buffer = b; s.loop = true; return s; }
  S.iniciar = function () {
    if (S.ctx || !S.on) return; var AC = W.AudioContext || W.webkitAudioContext; if (!AC) return;
    try {
      var c = S.ctx = new AC(); S.mestre = c.createGain(); S.mestre.gain.value = 0.22; S.mestre.connect(c.destination);
      S.osc = c.createOscillator(); S.osc.type = "sawtooth"; S.osc2 = c.createOscillator(); S.osc2.type = "square";
      S.filtro = c.createBiquadFilter(); S.filtro.type = "lowpass"; S.filtro.frequency.value = 600;
      S.gMotor = c.createGain(); S.gMotor.gain.value = 0; S.g2 = c.createGain(); S.g2.gain.value = 0.25;
      S.osc.connect(S.filtro); S.osc2.connect(S.g2); S.g2.connect(S.filtro); S.filtro.connect(S.gMotor); S.gMotor.connect(S.mestre);
      S.ar = ruido(c); S.fAr = c.createBiquadFilter(); S.fAr.type = "bandpass"; S.fAr.frequency.value = 500; S.fAr.Q.value = 0.6; S.gAr = c.createGain(); S.gAr.gain.value = 0;
      S.ar.connect(S.fAr); S.fAr.connect(S.gAr); S.gAr.connect(S.mestre);
      S.tur = c.createOscillator(); S.tur.type = "sine"; S.gTur = c.createGain(); S.gTur.gain.value = 0; S.tur.connect(S.gTur); S.gTur.connect(S.mestre);
      /* rotor do helicóptero: ruído grave pulsando na frequência de passagem das pás (~4–6 Hz) */
      S.rot = ruido(c); S.fRot = c.createBiquadFilter(); S.fRot.type = "lowpass"; S.fRot.frequency.value = 180; S.gRot = c.createGain(); S.gRot.gain.value = 0;
      S.lfo = c.createOscillator(); S.lfo.type = "sine"; S.lfo.frequency.value = 5; S.gLfo = c.createGain(); S.gLfo.gain.value = 0;
      S.lfo.connect(S.gLfo); S.gLfo.connect(S.gRot.gain); S.rot.connect(S.fRot); S.fRot.connect(S.gRot); S.gRot.connect(S.mestre);
      S.osc.start(); S.osc2.start(); S.ar.start(); S.tur.start(); S.rot.start(); S.lfo.start(); S.ativo = true;
    } catch (e) { S.ctx = null; }
  };
  function alvo(p, v) { try { p.setTargetAtTime(v, S.ctx.currentTime, 0.12); } catch (e) {} }
  /* chamado pelo laço (~10x por segundo) */
  S.tick = function (modo, A, K, acel) {
    if (!S.ativo) return;
    S.perfil = modo === "aviao" ? (A.P().heli ? "heli" : A.tipo) : "carro";
    if (!S.on || document.hidden) { alvo(S.mestre.gain, 0); return; } alvo(S.mestre.gain, 0.22);
    if (modo === "aviao" && A.P().heli) {
      var col = acel, rr = 4.6 + 0.8 * col;
      alvo(S.lfo.frequency, rr); alvo(S.gRot.gain, 0.32 + 0.25 * col); alvo(S.gLfo.gain, 0.28 + 0.2 * col); alvo(S.fRot.frequency, 140 + 160 * col);
      alvo(S.osc.frequency, 55); alvo(S.osc2.frequency, 110); alvo(S.filtro.frequency, 300); alvo(S.gMotor.gain, 0.05);
      alvo(S.tur.frequency, 2200 + 900 * col); alvo(S.gTur.gain, 0.02 + 0.015 * col);
      var vh = R.clamp(A.V / 70, 0, 1); alvo(S.gAr.gain, 0.03 + 0.2 * vh); alvo(S.fAr.frequency, 400 + 600 * vh);
      return;
    }
    if (modo === "aviao") {
      /* cada aeronave com seu motor (t204u): hélice a pistão, jato executivo (assobio agudo), comercial (ronco grave do fan), caça (rugido com pós-combustor) */
      var rpm = 0.25 + 0.75 * acel, tp = A.tipo, va = R.clamp(A.V / 120, 0, 1);
      if (tp === "caca") {
        alvo(S.osc.frequency, 45 + 70 * rpm); alvo(S.osc2.frequency, 90 + 150 * rpm); alvo(S.filtro.frequency, 500 + 1600 * rpm); alvo(S.gMotor.gain, 0.12 + 0.2 * acel);
        alvo(S.tur.frequency, 2800 + 4200 * rpm); alvo(S.gTur.gain, 0.008 + 0.02 * acel);
        alvo(S.lfo.frequency, 0.5); alvo(S.gLfo.gain, 0); alvo(S.fRot.frequency, 500 + 2200 * acel); alvo(S.gRot.gain, acel > 0.85 ? 0.75 : 0.15 + 0.4 * acel); /* pós-combustor: rugido de ruído */
      } else if (tp === "rapido") {
        alvo(S.osc.frequency, 60 + 60 * rpm); alvo(S.osc2.frequency, 120 + 120 * rpm); alvo(S.filtro.frequency, 400 + 700 * rpm); alvo(S.gMotor.gain, 0.06 + 0.1 * acel);
        alvo(S.tur.frequency, 3200 + 3000 * rpm); alvo(S.gTur.gain, 0.02 + 0.045 * acel); alvo(S.gRot.gain, 0.05 + 0.1 * acel); alvo(S.gLfo.gain, 0); alvo(S.fRot.frequency, 900 + 900 * acel);
      } else if (tp === "jato") {
        alvo(S.osc.frequency, 28 + 34 * rpm); alvo(S.osc2.frequency, 56 + 70 * rpm); alvo(S.filtro.frequency, 180 + 520 * rpm); alvo(S.gMotor.gain, 0.2 + 0.25 * acel);
        alvo(S.tur.frequency, 700 + 1500 * rpm); alvo(S.gTur.gain, 0.01 + 0.022 * acel); alvo(S.gRot.gain, 0.12 + 0.3 * acel); alvo(S.gLfo.gain, 0); alvo(S.fRot.frequency, 160 + 380 * acel); /* ronco grave do fan */
      } else { /* leve: hélice a pistão, pulsando */
        alvo(S.osc.frequency, 24 + 62 * rpm); alvo(S.osc2.frequency, 48 + 124 * rpm); alvo(S.filtro.frequency, 380 + 1100 * rpm); alvo(S.gMotor.gain, 0.22 + 0.25 * acel); alvo(S.gTur.gain, 0);
        alvo(S.lfo.frequency, 14 + 30 * rpm); alvo(S.gLfo.gain, 0.12); alvo(S.gRot.gain, 0.08); alvo(S.fRot.frequency, 260 + 300 * rpm);
      }
      alvo(S.gAr.gain, 0.04 + 0.35 * va); alvo(S.fAr.frequency, 300 + 900 * va);
    } else {
      if (S.gRot) { alvo(S.gRot.gain, 0); alvo(S.gLfo.gain, 0); }
      var v = Math.abs(K.v), marcha = v < 6 ? v / 6 : v < 14 ? (v - 6) / 8 : v < 24 ? (v - 14) / 10 : (v - 24) / 16, r2 = 0.3 + 0.6 * R.clamp(marcha, 0, 1);
      alvo(S.osc.frequency, 30 + 70 * r2); alvo(S.osc2.frequency, 60 + 140 * r2); alvo(S.filtro.frequency, 300 + 600 * r2); alvo(S.gMotor.gain, 0.12 + 0.1 * r2);
      alvo(S.gTur.gain, 0); alvo(S.gAr.gain, 0.02 + 0.12 * R.clamp(v / 40, 0, 1)); alvo(S.fAr.frequency, 400);
    }
  };
  S.alternar = function () { S.on = !S.on; R.salvo.som = S.on; R.guardar(); if (S.on) S.iniciar(); if (S.ctx && S.ctx.state === "suspended") S.ctx.resume(); return S.on; };
  document.addEventListener("visibilitychange", function () { if (S.ctx) { if (document.hidden) S.ctx.suspend(); else if (S.on) S.ctx.resume(); } });
})();
