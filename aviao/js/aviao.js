/* Solara Rota 5D · avião: modelo de forças inspirado nos simuladores (empuxo, arrasto parasita e induzido, sustentação pelo ângulo de ataque,
   estol, gravidade, densidade do ar pela altitude, inércia de arfagem e rolagem, curva coordenada, leme, flaps, trem, freios, solo e pouso)
   + HUD (horizonte artificial, fitas de velocidade e altitude, bússola, razão de subida, avisos). */
(function () {
  "use strict";
  var R = window.Rota, g = 9.81, RAD = Math.PI / 180;
  var TIPOS = {
    leve: { nome: "Solara Leve", m: 1100, S: 16.2, T: 2900, cd0: 0.031, k: 0.054, cl0: 0.3, cla: 5.1, aS: 15, pr: 28, rr: 75, vr: 28, vmax: 85, teto: 5500, vs: 5, fl: [0, 0.35, 0.7], fd: [0, 0.012, 0.035], cauda: 34, alt: 9 },
    jato: { nome: "Solara Liner", m: 62000, S: 122.6, T: 230000, cd0: 0.022, k: 0.043, cl0: 0.22, cla: 5.4, aS: 14, pr: 14, rr: 40, vr: 74, vmax: 260, teto: 12500, vs: 30, fl: [0, 0.45, 0.95], fd: [0, 0.015, 0.05], cauda: 95, alt: 22 },
    rapido: { nome: "Solara Jet (rápido)", m: 16000, S: 50, T: 64000, cd0: 0.02, k: 0.05, cl0: 0.2, cla: 5.2, aS: 15, pr: 22, rr: 70, vr: 62, vmax: 300, teto: 15500, vs: 40, fl: [0, 0.35, 0.8], fd: [0, 0.012, 0.04], cauda: 42, alt: 10 },
    heli: { nome: "Solara Heli", heli: true, m: 2250, vr: 25, vmax: 80, teto: 6000, vs: 9, pr: 22, rr: 28, cauda: 24, alt: 5, T: 0, fl: [0, 0, 0], fd: [0, 0, 0] },
    caca: { nome: "Solara Caça", m: 13000, S: 28, T: 125000, cd0: 0.021, k: 0.11, cl0: 0.05, cla: 4.2, aS: 22, pr: 40, rr: 220, vr: 72, vmax: 600, teto: 18000, vs: 100, fl: [0, 0.25, 0.5], fd: [0, 0.01, 0.03], cauda: 45, alt: 14 }
  };
  var A = R.aviao = {
    TIPOS: TIPOS, tipo: "jato", p: [-22.9105, -43.1631], alt: 300, h: 20, th: 0, ph: 0, ga: 0, V: 80, q: 0, pRate: 0,
    flap: 0, trem: true, freio: false, solo: false, acelRef: 0.6, aoa: 0, vs: 0, estol: false, terreno: 0, assist: true, inverter: false,
    cam: 0, km: 0, aviso: "", ultPouso: null,
    ap: { alt: false, altAlvo: 0, spd: false, spdAlvo: 0, hdg: false, hdgAlvo: 0 }
  };
  A.P = function () { return TIPOS[A.tipo]; };
  function rho(h) { return 1.225 * Math.exp(-Math.max(0, h) / 8500); }
  /* coloca no ar (rumo h, altitude acima do terreno) */
  A.noAr = function (p, h, altAcima, chao) {
    var P = A.P(); A.p = p.slice(); A.h = h; A.terreno = chao || 0; A.alt = A.terreno + altAcima; A.V = P.vr * 1.7; A.ga = 0; A.th = 2 * RAD; A.ph = 0; A.q = 0; A.pRate = 0;
    A.solo = false; A.trem = false; A.flap = 0; A.freio = false; A.estol = false; R.ctl.setAcel(0.62); A.ap.alt = A.ap.spd = A.ap.hdg = false;
    if (P.heli) { A.V = 0; A.vn = A.ve = 0; A.vs = 0; A.th = 0; A.trem = true; R.ctl.setAcel(0.5); A.heliCruzeiro = false; A.partirHeli(); }
  };
  /* na cabeceira da pista, parado */
  A.naPista = function (p, h, chao) {
    var P = A.P(); A.p = p.slice(); A.h = h; A.terreno = chao || 0; A.alt = A.terreno; A.V = 0; A.ga = 0; A.th = 0; A.ph = 0; A.q = 0; A.pRate = 0;
    A.solo = true; A.trem = true; A.flap = 1; A.freio = false; A.estol = false; R.ctl.setAcel(0); A.ap.alt = A.ap.spd = A.ap.hdg = false; A.vn = A.ve = 0; A.vs = 0;
    if (P.heli) { A.flap = 0; A.heliCruzeiro = false; }
  };
  A.altPasso = function () { var agl = A.alt - A.terreno; return agl < 1500 ? 150 : agl < 5000 ? 500 : 1000; };
  A.mudarAlt = function (sinal) {
    var ap = A.ap, P = A.P(); if (!ap.alt) { ap.altAlvo = Math.round(A.alt / 50) * 50; ap.alt = true; }
    if (!ap.spd && !P.heli) { ap.spd = true; ap.spdAlvo = R.clamp(Math.max(A.V, P.vr * 1.8), 0, P.vmax * 0.6); } /* sem potência não sobe: liga o SPD junto */
    ap.altAlvo = R.clamp(ap.altAlvo + sinal * A.altPasso(), A.terreno + 80, A.P().teto); return ap.altAlvo;
  };
  A.mudarVel = function (sinal) {
    var ap = A.ap, P = A.P(); if (!ap.spd) { ap.spdAlvo = P.heli ? A.V : Math.max(A.V, P.vr * 1.3); ap.spd = true; }
    ap.spdAlvo = R.clamp(ap.spdAlvo + sinal * 10 / 1.944, P.heli ? 0 : P.vr * 1.15, P.vmax * 0.95); return ap.spdAlvo;
  };
  /* subir até o teto da aeronave e cruzar lá (ALT + SPD + HDG) */
  A.subirTeto = function () {
    var ap = A.ap, P = A.P(); ap.alt = ap.hdg = ap.spd = true; ap.altAlvo = P.teto - (P.heli ? 300 : 500); ap.hdgAlvo = A.h;
    ap.spdAlvo = P.heli ? Math.max(A.V, 35) : R.clamp(Math.max(A.V, P.vr * 2.2), 0, P.vmax * 0.8); if (!P.heli) { A.trem = false; A.flap = 0; }
    return ap.altAlvo;
  };
  /* decolagem rápida: potência máxima, flap de decolagem, roda e sobe sozinho até ~1.500 m (heli: sobe na vertical até 300 m) */
  A.decolarRapido = function () {
    var ap = A.ap, P = A.P();
    if (P.heli) { R.ctl.setAcel(0.85); ap.alt = true; ap.altAlvo = A.terreno + 300; ap.hdg = true; ap.hdgAlvo = A.h; return true; }
    if (!A.solo) { R.ctl.setAcel(1); return false; }
    A.freio = false; A.flap = 1; R.ctl.setAcel(1); A.autoDecolar = true;
    ap.alt = true; ap.altAlvo = A.terreno + 1500; ap.hdg = true; ap.hdgAlvo = A.h; ap.spd = true; ap.spdAlvo = R.clamp(P.vr * 1.9, 0, P.vmax * 0.6);
    return true;
  };
  A.alternarAP = function () {
    var ap = A.ap, liga = !(ap.alt && ap.hdg);
    ap.alt = ap.hdg = liga; ap.altAlvo = A.alt; ap.hdgAlvo = A.h; if (liga && !ap.spd) { ap.spd = true; ap.spdAlvo = A.P().heli ? A.V : R.clamp(Math.max(A.V, A.P().vr * 1.8), 0, A.P().vmax * 0.6); } if (!liga) ap.spd = false;
    return liga;
  };
  /* t150u: NITRO: segurando, a velocidade sobre o chão vai a 2x em ~0,5 s (teto de 900 m/s); carga de ~6 s, recarrega em ~9 s solto;
     esgotou: só volta a valer com 30% de carga. A física (sustentação, arfagem) continua a do avião normal: dobra o deslocamento, não a sustentação. */
  A.nitroS = { carga: 1, trava: false, ativo: false, nk: 1 };
  A.vel = function () { return A.V * A.nitroS.nk; }; /* velocidade sobre o chão (HUD, pré-carga do mapa, narradora) */
  function nitroTick(dt, pedido) {
    var N = A.nitroS, quer = !!pedido && !A.solo && !N.trava && N.carga > 0.001;
    if (quer) { N.carga = Math.max(0, N.carga - dt / 6); if (N.carga <= 0) { N.trava = true; quer = false; } }
    else { N.carga = Math.min(1, N.carga + dt / 9); if (N.trava && N.carga >= 0.3) N.trava = false; }
    N.ativo = quer;
    var alvo = quer ? R.clamp(900 / Math.max(A.V, 1), 1, 2) : 1;
    N.nk += (alvo - N.nk) * Math.min(1, dt / (quer ? 0.5 : 1));
    if (!(N.nk >= 1)) N.nk = 1;
  }
  /* manobra radical (analógico direito): ligada enquanto o dedo está nele; solto, o assistente nivela asas e trajetória em até ~6 s */
  A.manOn = false; A.manT = 0; A.manOk = true;
  function manEstado(dt, man) {
    if (man) { A.manOn = true; A.manT = 0; A.manOk = false; }
    else if (A.manOn) { A.manT += dt; if (A.solo || A.manT > 10 || (A.manT > 0.5 && A.manOk && Math.abs(A.ga) < 2 * RAD && Math.abs(A.ph) < 3 * RAD)) A.manOn = false; }
  }
  A.tick = function (dt, e, chao) {
    var P = A.P(), passos = Math.ceil(dt / 0.02), h = dt / passos;
    nitroTick(dt, e && e.nitro);
    for (var i = 0; i < passos; i++) { if (P.heli) passoHeli(h, e, chao, P); else passo(h, e, chao, P); }
  };
  /* ---------- helicóptero: coletivo (deslizante) = empuxo do rotor, cíclico (joystick) = inclina o disco e acelera para o lado inclinado,
     pedais (◁ ▷) = rotor de cauda (guinada). Efeito solo perto do chão, sustentação translacional a 8–25 m/s, voo pairado.
     Assistido: o coletivo pede razão de subida (meio = pairar) e, solto o cíclico, o heli freia sozinho e fica parado no ar. ---------- */
  A.vn = 0; A.ve = 0;
  /* Heli escolhido/colocado no ar: antes ficava pairado a 0 km/h e parecia "travado no ar" (só andava com o cíclico/joystick para frente).
     Agora sai em cruzeiro para frente e mantém esse cruzeiro sozinho até o jogador mexer no cíclico para frente/trás
     (joystick ↑↓, W/S, setas) ou escolher uma velocidade no SPD; aí volta ao controle normal (solto, freia e paira quando quiser parar).
     BP-22: cruzeiro ~120 km/h; depois de decolar do chão o heli também entra nesse cruzeiro
     (a não ser que o jogador esteja puxando o cíclico para trás ou descendo para pousar). */
  A.heliCruzeiro = false; A.heliCruzeiroV = 33;
  A.partirHeli = function () {
    if (!A.P().heli || A.solo) { A.heliCruzeiro = false; return false; }
    var v = A.heliCruzeiroV; A.vn = v * Math.cos(A.h * RAD); A.ve = v * Math.sin(A.h * RAD); A.V = v;
    A.heliCruzeiro = true; A.ap.spd = false; return true;
  };
  function passoHeli(dt, e, chao, P) {
    var sy = e.y, puxa = -sy, ap = A.ap, kr = A.radical ? 1.8 : 1;
    var mx = e.mx || 0, my = e.my || 0, mm = Math.min(1, Math.hypot(mx, my)), man = mm > 0.08 && !A.solo;
    manEstado(dt, man); if (man) kr = Math.max(kr, 1 + 1.2 * mm);
    if (chao != null && isFinite(chao)) A.terreno = chao;
    var agl = Math.max(0, A.alt - A.terreno), c = R.ctl.acel, ch = Math.cos(A.h * RAD), sh = Math.sin(A.h * RAD);
    var vF = A.vn * ch + A.ve * sh, vR = -A.vn * sh + A.ve * ch, Vh = Math.hypot(A.vn, A.ve);
    var ge = agl < 12 ? 1 + 0.12 * (1 - agl / 12) : 1, etl = 1 + 0.12 * R.clamp((Vh - 8) / 17, 0, 1) * (Vh < 40 ? 1 : R.clamp(1 - (Vh - 40) / 40, 0.3, 1));
    var dens = Math.pow(rho(A.alt) / 1.225, 0.9) * R.clamp((P.teto + 800 - A.alt) / 1600, 0, 1), az;
    if (A.assist || ap.alt) {
      var vsAlvo = Math.abs(c - 0.5) < 0.07 ? 0 : (c - 0.5) / 0.5 * P.vs;
      if (ap.alt) vsAlvo = R.clamp((ap.altAlvo - A.alt) * 0.15, -P.vs, P.vs);
      if (man && Math.abs(my) > 0.08) vsAlvo = R.clamp(my * P.vs * 2.4, -P.vs * 2.4, P.vs * 2.4); /* analógico direito: sobe/desce rápido */
      if (A.solo && c < 0.5) vsAlvo = -1;
      if (vsAlvo < 0 && agl < 25) vsAlvo = Math.max(vsAlvo, -(0.6 + agl * 0.12)); /* assistido: amortece o pouso perto do chão */
      if (vsAlvo < 0 && agl < 25 + 3 * -A.vs) vsAlvo = Math.max(vsAlvo, -(0.6 + agl * 0.3)); /* descida rápida: freia a tempo (a razão cai com a altura) */
      az = R.clamp((vsAlvo - A.vs) * 1.6, -6, 6) * (man ? 2.2 : 1) * (dens > 0.05 ? 1 : 0) - (dens <= 0.05 ? 3 : 0);
      if (man) az = R.clamp(az, -13, 13);
    } else {
      var T = c * 1.75 * P.m * g * dens * ge * etl; /* coletivo cru: ~57% paira ao nível do mar */
      az = T * Math.cos(A.th) * Math.cos(A.ph) / P.m - g - 0.35 * A.vs;
    }
    /* cíclico → atitude alvo (assistido: solto, freia e paira) */
    if (A.heliCruzeiro && (Math.abs(puxa) >= 0.05 || ap.spd || A.solo)) A.heliCruzeiro = false; /* jogador assumiu o cíclico / SPD: controle normal */
    var thA = puxa * 30 * kr * RAD, phA = e.x * 28 * kr * RAD;
    if (A.assist && Math.abs(puxa) < 0.05) thA = R.clamp((A.heliCruzeiro ? vF - A.heliCruzeiroV : ap.spd ? vF - ap.spdAlvo : vF) * 0.9, -14, 14) * RAD;
    if (A.assist && Math.abs(e.x) < 0.05) phA = R.clamp(-vR * 1.4, -14, 14) * RAD;
    if (man) phA = R.clamp(phA + mx * 24 * RAD, -42 * RAD, 42 * RAD);
    if (A.solo) { thA = 0; phA = 0; }
    A.th += (thA - A.th) * Math.min(1, dt * 4.2); /* BP-22: disco responde mais rápido ao cíclico */ A.ph += (phA - A.ph) * Math.min(1, dt * 3.2);
    /* guinada: pedais + curva coordenada em velocidade + piloto automático de rumo */
    var yaw = e.leme * 45 * kr + (man ? mx * 85 : 0); /* analógico direito: guinada rápida */

    if (Vh > 12 && !A.solo) yaw += Math.tan(A.ph) * g / Vh / RAD * 0.85;
    if (ap.hdg && Math.abs(e.leme) < 0.05 && Math.abs(e.x) < 0.05) yaw += R.clamp(R.rel(ap.hdgAlvo, A.h) * 0.8, -15, 15);
    A.h = R.norm(A.h + yaw * dt);
    /* acelerações horizontais pela inclinação do disco + arrasto */
    var gz = g + az, aF = -gz * Math.tan(A.th), aR = gz * Math.tan(A.ph);
    if (A.solo) { aF = 0; aR = 0; A.vn *= Math.max(0, 1 - 3 * dt); A.ve *= Math.max(0, 1 - 3 * dt); }
    var aN = aF * ch - aR * sh, aE = aF * sh + aR * ch, kd = 0.012 + 0.0002 * Vh; /* BP-22: menos arrasto: velocidade final maior */
    A.vn += (aN - A.vn * kd) * dt; A.ve += (aE - A.ve * kd) * dt;
    /* vertical */
    if (A.solo) { if (az > 0.4 && c > 0.5) { A.solo = false; A.vs = 0.5; R.evento && R.evento("decolou"); if (puxa >= -0.05 && !ap.spd) A.partirHeli(); /* BP-22: decolou do chão: entra no cruzeiro */ } else A.vs = 0; }
    else A.vs += az * dt;
    A.alt += A.vs * dt;
    /* posição (+ vento) */
    var dN = A.vn * dt * A.nitroS.nk, dE = A.ve * dt * A.nitroS.nk, d = Math.hypot(dN, dE);
    if (d > 0) A.p = R.destino(A.p, Math.atan2(dE, dN) / RAD, d);
    if (!A.solo && A.vento && A.vento.v > 0.3) A.p = R.destino(A.p, A.vento.dir + 180, A.vento.v * R.clamp(1 + agl / 2500, 1, 3) * dt * 0.6);
    A.V = Math.hypot(A.vn, A.ve); A.ga = Math.atan2(A.vs, Math.max(A.V, 1)); A.aoa = 0; A.estol = false; A.trem = true; A.q = 0; A.pRate = 0;
    A.km += d / 1000;
    /* pouso nos esquis */
    if (!A.solo && A.alt <= A.terreno + 0.15 && A.vs <= 0) {
      var fpm = A.vs * 196.85, vh = A.V; A.alt = A.terreno;
      if (A.vs > -3.2 && vh < 9 && Math.abs(A.ph) < 15 * RAD) {
        A.solo = true; A.vs = 0; var nota = R.clamp(10 - Math.max(0, -fpm - 100) / 60 - Math.max(0, vh - 2) * 0.6, 1, 10);
        A.ultPouso = { fpm: Math.round(fpm), nota: Math.round(nota * 10) / 10 }; R.evento && R.evento("pousou", A.ultPouso);
      } else { A.solo = true; A.vs = 0; A.vn = A.ve = 0; A.th = A.ph = 0; R.evento && R.evento("bateu", { fpm: Math.round(fpm) }); }
    }
    /* BP-22: cruzeiro automático sem ninguém no comando: se o relevo sobe e a altura fica baixa, sobe sozinho (não vale quando o jogador desce para pousar) */
    if (A.heliCruzeiro && !A.solo && c >= 0.45 && agl < 60 && A.vs < 4) { A.vs = 4; if (A.alt < A.terreno + 12) A.alt = A.terreno + 12; }
    if (A.solo) A.alt = A.terreno;
  }
  function passo(dt, e, chao, P) {
    var sy = A.inverter ? -e.y : e.y; /* normal (aviação): joystick para baixo = puxar = nariz para cima; "jogo" (padrão): para cima sobe */
    var puxa = -sy, rolar = e.x, leme = e.leme, kr = A.radical ? 2.4 : 1;
    /* t150u: analógico direito = manobras radicais: arfagem/rolagem/guinada bem mais rápidas, mas estáveis (protege o ângulo de ataque,
       compensa a sustentação em curva fechada, não deixa mergulhar no chão e, solto, nivela sozinho) */
    var mx = e.mx || 0, my = e.my || 0, mm = Math.min(1, Math.hypot(mx, my)), man = mm > 0.08 && !A.solo;
    manEstado(dt, man);
    if (man) {
      kr = Math.max(kr, 1 + 2.6 * mm); puxa = R.clamp(puxa + my, -1, 1); rolar = R.clamp(rolar + mx, -1, 1);
      if (Math.abs(A.ph) > 25 * RAD) puxa = R.clamp(puxa + 0.35 * Math.abs(Math.sin(A.ph)), -1, 1);
    }
    if ((man || A.manOn) && A.assist && !A.radical && !A.solo && A.vs < 0 && (A.alt - A.terreno) + A.vs * 7 < 120) { puxa = Math.max(puxa, 0.9); rolar *= 0.25; mx = 0; my = 0; if (Math.abs(A.ph) > 60 * RAD) rolar = A.ph > 0 ? -1 : 1; } /* mergulho perto do chão: puxa e nivela sozinho */
    if (A.autoDecolar) { /* decolagem rápida: roda na Vr, recolhe o trem e o flap sozinho */
      if (A.solo && A.V > P.vr * 0.95 && Math.abs(puxa) < 0.05) puxa = 0.75;
      var aglD = A.alt - A.terreno;
      if (!A.solo && aglD > 25) A.trem = false;
      if (!A.solo && aglD > 250) { A.flap = 0; A.autoDecolar = false; }
    }
    /* t213u: trem recolhe sozinho depois de decolar (subindo, > 30 m do chão), uma vez por decolagem; o jogador pode baixar de novo */
    if (A.solo) A.tremAuto = true;
    else if (A.tremAuto && A.trem && !P.heli && A.vs > 0.5 && A.alt - A.terreno > 30) { A.trem = false; A.tremAuto = false; R.toast && R.toast(R.t("tremAuto"), 1800); }
    else if (A.tremAuto && A.alt - A.terreno > 300) A.tremAuto = false;
    var V = Math.max(A.V, 0.1), r = rho(A.alt), qd = 0.5 * r * V * V;
    var fl = P.fl[A.flap], fdg = P.fd[A.flap] + (A.trem ? 0.012 : 0);
    A.aoa = A.th - A.ga;
    var aS = P.aS * RAD + (A.flap ? 2 * RAD : 0), CL;
    if (Math.abs(A.aoa) <= aS) CL = P.cl0 + fl + P.cla * A.aoa;
    else { var ex = Math.abs(A.aoa) - aS; CL = (P.cl0 + fl + P.cla * aS * (A.aoa < 0 ? -1 : 1)) * Math.max(0.35, 1 - ex * 4); }
    A.estol = !A.solo && A.aoa > aS * 0.92 && !(A.manOn && A.V > P.vr * 1.2); /* t151u: manobra rápida não acende STALL falso */
    var L = qd * P.S * CL, Dg = qd * P.S * (P.cd0 + fdg + P.k * CL * CL);
    var T = (A.radical ? 1.35 : 1) * R.ctl.acel * P.T * 1.5 /* BP-22: empuxo 1,5x */ * Math.pow(r / 1.225, 0.7) * R.clamp((P.teto + 1500 - A.alt) / 3000, 0, 1);
    var Wt = P.m * g;
    /* arfagem com inércia: o manche comanda a velocidade de arfagem */
    var alvoQ = puxa * P.pr * kr * RAD, ap = A.ap;
    /* piloto automático (como no RFS / Infinite Flight): ALT segura/busca a altitude, SPD o acelerador, HDG o rumo; mexer no manche assume e atualiza o alvo */
    if (!A.solo && ap.alt) {
      if (Math.abs(puxa) > 0.05) ap.altAlvo = A.alt;
      else {
        var vsMax = P.vs, vsAlvo = R.clamp((ap.altAlvo - A.alt) * 0.1, -vsMax, vsMax);
        var gDes = Math.asin(R.clamp(vsAlvo / Math.max(A.V, 1), -0.5, 0.5));
        alvoQ = R.clamp((gDes + A.aoa - A.th) * 1.3 + (gDes - A.ga) * 1.2, -P.pr * RAD * 0.5, P.pr * RAD * 0.5);
      }
    }
    if (ap.spd && !P.heli) {
      var piso = ap.alt && ap.altAlvo - A.alt > 200 && A.V < P.vmax * 0.9 ? 0.9 : 0; /* subindo: potência de subida (como o CLB do autothrottle) */
      R.ctl.acel = R.clamp(R.ctl.acel + R.clamp((ap.spdAlvo - A.V) * 0.04, -0.6, 0.6) * dt, piso, 1);
    }
    /* t232u: assistido: solta o manche e ele segura a atitude; em curva inclinada segura a TRAJETÓRIA (senão o nariz fica e o avião mergulha no chão: caía do céu e reiniciava na pista) */
    if (A.solo || Math.abs(puxa) > 0.05 || Math.abs(A.ph) < 4 * RAD || A.gaHold == null) A.gaHold = A.ga;
    if (A.assist && Math.abs(puxa) < 0.05 && !A.solo && !ap.alt) alvoQ = Math.abs(A.ph) >= 4 * RAD ? R.clamp((A.gaHold - A.ga) * 2.2, -P.pr * RAD * 0.6, P.pr * RAD * 0.6) : 0;
    if (A.manOn && !man && A.assist && !A.radical && !A.solo && !ap.alt) alvoQ = 0; /* soltou: o nariz é levado direto (abaixo) a nível + ângulo de ataque de cruzeiro */
    if (!A.assist && !A.solo) alvoQ += (P.cl0 * 0.5 / P.cla + 2 * RAD - A.aoa) * 1.2; /* realista: tende ao ângulo de compensação */
    if (A.assist && !A.radical && !A.solo && A.aoa > aS * 0.8) alvoQ = Math.min(alvoQ, (aS * 0.8 - A.aoa) * 3); /* proteção de ângulo de ataque (como nos aviões fly-by-wire) */
    if (A.estol) alvoQ -= (A.assist ? 4 : 9) * RAD; /* nariz cai no estol */
    A.pRate += (alvoQ - A.pRate) * Math.min(1, dt / 0.35);
    /* rolagem com inércia; assistido nivela as asas quando solta */
    var alvoP = rolar * P.rr * kr * RAD;
    if (A.assist && Math.abs(rolar) < 0.05) alvoP = A.radical && Math.abs(A.ph) > 100 * RAD ? 0 : -A.ph * 0.9;
    if (A.manOn && !man && A.assist && !A.radical) alvoP = -A.ph * 1.8; /* soltou o analógico: asas niveladas rápido */
    if (!A.solo && ap.hdg) {
      if (Math.abs(rolar) > 0.05) ap.hdgAlvo = A.h;
      else { var bankAlvo = R.clamp(R.rel(ap.hdgAlvo, A.h) * 0.9, -25, 25) * RAD; alvoP = (bankAlvo - A.ph) * 1.6; }
    }
    A.q += (alvoP - A.q) * Math.min(1, dt / 0.25);
    if (A.solo) {
      A.ph *= 0.8; A.q = 0;
      /* rodar (levantar o nariz) só perto da velocidade de rotação */
      var podeRodar = V > P.vr * 0.85;
      A.th = R.clamp(A.th + (podeRodar ? A.pRate : Math.min(0, A.pRate) - 2 * RAD) * dt, 0, 14 * RAD);
      var N = Math.max(0, Wt - L);
      var mu = A.freio ? 0.45 : 0.02;
      var a = (T - Dg - mu * N) / P.m;
      A.V = Math.max(0, A.V + a * dt);
      /* nariz no chão: esterça com o leme e com o joystick de lado */
      var est = (leme || rolar) * R.clamp(25 - V * 0.25, 4, 25) * RAD * (V > 0.5 ? 1 : 0);
      A.h = R.norm(A.h + est / RAD * dt);
      A.ga = 0;
      if (L > Wt * 1.02 && podeRodar) { A.solo = false; A.ga = 1 * RAD; A.alt = A.terreno + 0.6; R.evento && R.evento("decolou"); }
    } else {
      if (A.radical) { A.ph += A.q * dt; if (A.ph > Math.PI) A.ph -= 2 * Math.PI; if (A.ph < -Math.PI) A.ph += 2 * Math.PI; } /* radical: tonneau (giro completo) */
      else { var bMax = (A.manOn ? 82 : A.assist ? 50 : 80) * RAD, rolo = man && Math.abs(mx) > 0.85 && Math.abs(my) < 0.35;
        if (rolo || Math.abs(A.ph) > bMax + 0.02) { A.ph += A.q * dt; if (A.ph > Math.PI) A.ph -= 2 * Math.PI; if (A.ph < -Math.PI) A.ph += 2 * Math.PI; } /* t151u: analógico só de lado = tonneau (giro completo); de cabeça para baixo (looping) desvira pelo caminho mais curto */
        else A.ph = R.clamp(A.ph + A.q * dt, -bMax, bMax); } /* t232u: com assistência o joystick preso de lado inclinava até 80° e o avião caía do céu e reiniciava na pista; agora a inclinação para em 50° (curva firme, sustentação mantida) */
      A.th = R.clamp(A.th + A.pRate * dt, -(A.radical || man ? 85 : 60) * RAD, (A.radical || man ? 85 : 60) * RAD);
      A.V = Math.max(1, A.V + ((T * Math.cos(A.aoa) - Dg) / P.m - g * Math.sin(A.ga)) * dt);
      if (A.V > P.vmax) A.V += (P.vmax - A.V) * dt;
      var gaAntes = A.ga;
      A.ga = R.clamp(A.ga + ((L * Math.cos(A.ph) + T * Math.sin(A.aoa) - Wt * Math.cos(A.ga)) / (P.m * A.V)) * dt, -(man ? 89.5 : 85) * RAD, (man ? 89.5 : 85) * RAD);
      /* t150u: manobra radical: a trajetória (e o nariz junto) obedece direto ao analógico: sobe/desce bem mais rápido que o manche; perto da velocidade de estol o efeito some */
      if (man && Math.abs(my) > 0.05) {
        /* t151u: caça de 5ª geração: o analógico gira a trajetória (e o nariz) até ~70°/s; segurando para cima passa da vertical e fecha o LOOPING
           (no topo o avião fica de cabeça para baixo e o rumo vira 180°); para baixo, mergulho de nariz bem apontado (a proteção do chão continua) */
        var inv = Math.cos(A.ph) < 0 ? -1 : 1, gf = R.clamp((A.V - 1.05 * P.vr) / (0.35 * P.vr), 0, 1);
        var ng = A.ga + my * 1.2 * ((Math.abs(A.ga) > 50 * RAD || inv < 0 ? 0.3 : 0) + 0.7 * gf) * inv * dt;
        if (ng > Math.PI / 2 || ng < -Math.PI / 2) { ng = (ng > 0 ? Math.PI : -Math.PI) - ng; A.h = R.norm(A.h + 180); A.ph = A.ph > 0 ? A.ph - Math.PI : A.ph + Math.PI; A.viradas = (A.viradas || 0) + 1; }
        A.ga = ng; A.th = R.clamp(A.ga + inv * 4 * RAD, -89 * RAD, 89 * RAD); A.pRate = 0;
      } else if (A.manOn && !man && A.assist && !A.radical && !ap.alt) { /* soltou: trajetória volta ao nível e o nariz acompanha (ângulo de ataque de cruzeiro), sem passar do ponto */
        var CLn = Wt * Math.cos(A.ga) / Math.max(1, qd * P.S), aoaT = R.clamp((CLn - P.cl0 - fl) / P.cla, -aS, aS * 0.7), dR = R.clamp(-A.ga * 1.3, -0.5, 0.5) * dt;
        A.ga += dR; A.th = R.clamp(A.th + dR + (A.ga + aoaT - A.th) * Math.min(1, 4 * dt), -85 * RAD, 85 * RAD); A.manOk = Math.abs(A.th - A.ga - aoaT) < 4 * RAD;
      }
      if (rolo && A.V > P.vr * 1.1) { A.ga = gaAntes; A.th = A.ga + 3 * RAD; } /* t151u: tonneau de caça: gira no eixo sem cair do céu */
      var turn = (L * Math.sin(A.ph)) / (P.m * A.V * Math.max(0.2, Math.cos(A.ga)));
      A.h = R.norm(A.h + (turn + leme * 0.12) / RAD * dt + (man ? mx * 22 * dt * R.clamp(A.V / P.vr, 0.5, 1.5) : 0));
    }
    var hor = A.V * Math.cos(A.ga) * dt * A.nitroS.nk;
    A.p = R.destino(A.p, A.h, hor);
    /* vento real (Open-Meteo): no ar, a massa de ar arrasta o avião (deriva); mais forte com a altura; rajadas mexem de leve */
    if (!A.solo && A.vento && A.vento.v > 0.3) {
      var agw = Math.max(0, A.alt - A.terreno), fv = R.clamp(1 + agw / 2500, 1, 3), vv = A.vento.v * fv;
      A.p = R.destino(A.p, A.vento.dir + 180, vv * dt);
      if (A.vento.raj > A.vento.v + 2) A.q += (Math.random() - 0.5) * (A.vento.raj - A.vento.v) * 0.0025 * dt * 60 * (agw < 3000 ? 1 : 0.3);
    }
    A.vs = A.V * Math.sin(A.ga);
    A.alt += A.vs * dt;
    if (A.alt > P.teto + 400) { A.alt = P.teto + 400; if (A.ga > 0) A.ga *= 0.9; } /* manobra radical não passa do teto */
    A.km += hor / 1000;
    if (chao != null && isFinite(chao)) A.terreno = chao;
    /* t148u: com assistência e trem recolhido, encostar no chão não é pouso: o relevo de alta resolução chega atrasado e "sobe" de repente
       embaixo do avião (morro, prédio no DEM). Antes isso virava "pouso brusco": o avião parava (V = 0) e recomeçava. Agora o assistente puxa para cima. */
    if (!A.solo && A.assist && !A.trem && !A.radical && A.alt <= A.terreno + 15) {
      A.alt = Math.max(A.alt, A.terreno + 15); A.ga = Math.max(A.ga, 6 * RAD); A.th = Math.max(A.th, A.ga + 3 * RAD); A.vs = Math.max(A.vs, A.V * Math.sin(A.ga));
      if (A.ap.alt && A.ap.altAlvo < A.terreno + 150) A.ap.altAlvo = A.terreno + 300;
      if (Date.now() - (A.tTerreno || 0) > 6000) { A.tTerreno = Date.now(); R.evento && R.evento("terreno"); }
    }
    /* toque no solo */
    if (!A.solo && A.alt <= A.terreno + 0.3 && A.vs <= 0.05) {
      var vsFpm = A.vs * 196.85, bom = A.trem && Math.abs(A.ph) < 12 * RAD && vsFpm > -900 && A.th > -3 * RAD;
      A.alt = A.terreno;
      if (bom) {
        A.solo = true; A.ga = 0; A.ph = 0;
        var nota = R.clamp(10 - Math.max(0, -vsFpm - 100) / 80, 1, 10);
        A.ultPouso = { fpm: Math.round(vsFpm), nota: Math.round(nota * 10) / 10 };
        R.evento && R.evento("pousou", A.ultPouso);
      } else {
        A.solo = true; A.V = 0; A.ga = 0; A.ph = 0; A.th = 0;
        R.evento && R.evento("bateu", { fpm: Math.round(vsFpm) });
      }
    }
    if (A.solo) A.alt = A.terreno;
  }

  /* ---------- HUD ---------- */
  var cv, cx, W = 0, H = 0, dpr = 1;
  A.hudIniciar = function () { cv = R.$("hud"); cx = cv.getContext("2d"); A.hudTam(); window.addEventListener("resize", A.hudTam); };
  A.hudTam = function () { dpr = Math.min(2, window.devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; };
  function fita(x, y, h, val, passo, rotulo, dir, fmt, alvo) {
    var w = 54; cx.save(); cx.beginPath(); cx.rect(dir < 0 ? x - w : x, y - h / 2, w, h); cx.clip();
    cx.fillStyle = "rgba(8,10,30,.42)"; cx.fillRect(dir < 0 ? x - w : x, y - h / 2, w, h);
    var px = h / (passo * 6), base = Math.floor(val / passo) * passo;
    cx.strokeStyle = "#f6e7b8"; cx.fillStyle = "#f6e7b8"; cx.font = "600 11px system-ui,sans-serif"; cx.textAlign = dir < 0 ? "right" : "left";
    for (var k = -4; k <= 4; k++) {
      var v = base + k * passo, yy = y - (v - val) * px;
      cx.beginPath(); cx.moveTo(x, yy); cx.lineTo(x + dir * 8, yy); cx.stroke();
      if (v >= 0 || rotulo === "ALT") cx.fillText(fmt(v), x + dir * 12, yy + 4);
    }
    if (alvo != null) { /* marcador do alvo do piloto automático (fica na borda se estiver fora da fita) */
      var ya = R.clamp(y - (alvo - val) * px, y - h / 2 + 4, y + h / 2 - 4), xa = dir < 0 ? x - 2 : x + 2;
      cx.fillStyle = "#c58bff"; cx.beginPath(); cx.moveTo(xa, ya); cx.lineTo(xa + dir * 9, ya - 6); cx.lineTo(xa + dir * 9, ya + 6); cx.closePath(); cx.fill();
    }
    cx.restore();
    cx.fillStyle = "#0b0a1f"; cx.strokeStyle = "#f1c75b"; cx.lineWidth = 1.5;
    var bx = dir < 0 ? x - w - 4 : x + 4; cx.fillRect(bx, y - 12, w, 24); cx.strokeRect(bx, y - 12, w, 24);
    cx.fillStyle = "#fff"; cx.font = "700 13px system-ui,sans-serif"; cx.textAlign = "center"; cx.fillText(fmt(Math.round(val)), bx + w / 2, y + 5);
    cx.fillStyle = "#f1c75b"; cx.font = "700 10px system-ui,sans-serif"; cx.fillText(rotulo, bx + w / 2, y - h / 2 - 6);
  }
  function adi(x, y, r) {
    cx.save(); cx.translate(x, y); cx.beginPath(); cx.arc(0, 0, r, 0, Math.PI * 2); cx.clip();
    cx.rotate(-A.ph); var off = A.th / RAD * (r / 30);
    cx.fillStyle = "#3b7fd1"; cx.fillRect(-r * 2, -r * 3 + off, r * 4, r * 3);
    cx.fillStyle = "#8a5a2b"; cx.fillRect(-r * 2, off, r * 4, r * 3);
    cx.strokeStyle = "#fff"; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(-r * 2, off); cx.lineTo(r * 2, off); cx.stroke();
    cx.lineWidth = 1; for (var k = -20; k <= 20; k += 10) if (k) { var yy = off - k * (r / 30); cx.beginPath(); cx.moveTo(-r * 0.3, yy); cx.lineTo(r * 0.3, yy); cx.stroke(); }
    cx.restore();
    cx.save(); cx.translate(x, y);
    cx.strokeStyle = "#f1c75b"; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(-r * 0.6, 0); cx.lineTo(-r * 0.18, 0); cx.lineTo(-r * 0.08, r * 0.1); cx.moveTo(r * 0.6, 0); cx.lineTo(r * 0.18, 0); cx.lineTo(r * 0.08, r * 0.1); cx.stroke();
    cx.beginPath(); cx.arc(0, 0, 2.5, 0, Math.PI * 2); cx.fillStyle = "#f1c75b"; cx.fill();
    cx.lineWidth = 2; cx.strokeStyle = "rgba(241,199,91,.8)"; cx.beginPath(); cx.arc(0, 0, r, 0, Math.PI * 2); cx.stroke();
    cx.restore();
  }
  function bussola(x, y, w) {
    cx.save(); cx.beginPath(); cx.rect(x - w / 2, y - 12, w, 26); cx.clip(); cx.fillStyle = "rgba(8,10,30,.42)"; cx.fillRect(x - w / 2, y - 12, w, 26);
    cx.strokeStyle = "#f6e7b8"; cx.fillStyle = "#f6e7b8"; cx.font = "600 11px system-ui,sans-serif"; cx.textAlign = "center";
    var px = w / 90, nomes = { 0: "N", 90: "E", 180: "S", 270: "W" };
    if (R.lang === "pt") nomes = { 0: "N", 90: "L", 180: "S", 270: "O" }; if (R.lang === "es") nomes = { 0: "N", 90: "E", 180: "S", 270: "O" };
    for (var d = Math.floor((A.h - 50) / 10) * 10; d <= A.h + 50; d += 10) {
      var xx = x + R.rel(R.norm(d), A.h) * px, dd = R.norm(d);
      cx.beginPath(); cx.moveTo(xx, y + 14); cx.lineTo(xx, y + (dd % 30 ? 9 : 5)); cx.stroke();
      if (dd % 30 === 0) cx.fillText(nomes[dd] || String(dd / 10), xx, y + 3);
    }
    cx.restore(); cx.fillStyle = "#f1c75b"; cx.font = "700 12px system-ui,sans-serif"; cx.textAlign = "center"; cx.fillText(String(Math.round(A.h)).padStart(3, "0") + "°", x, y - 16);
  }
  /* ---------- cabine estilo G1000 (glass cockpit): PFD (atitude, fitas de velocidade e altitude, rumo, AP, vento) + MFD (mapa) ---------- */
  function caixa(x, y, w, h, raio) { cx.beginPath(); cx.moveTo(x + raio, y); cx.arcTo(x + w, y, x + w, y + h, raio); cx.arcTo(x + w, y + h, x, y + h, raio); cx.arcTo(x, y + h, x, y, raio); cx.arcTo(x, y, x + w, y, raio); cx.closePath(); }
  function pfd(x, y, w, h) {
    cx.save(); caixa(x, y, w, h, 6); cx.clip();
    var cxm = x + w / 2, cym = y + h * 0.5, ppg = h / 36;
    cx.save(); cx.translate(cxm, cym); cx.rotate(-A.ph); var off = A.th / RAD * ppg;
    var gs = cx.createLinearGradient(0, -h * 1.5 + off, 0, off); gs.addColorStop(0, "#0f3f9e"); gs.addColorStop(1, "#3d8ef0"); cx.fillStyle = gs; cx.fillRect(-w * 1.5, -h * 3 + off, w * 3, h * 3);
    var gg = cx.createLinearGradient(0, off, 0, off + h * 1.5); gg.addColorStop(0, "#8b5a24"); gg.addColorStop(1, "#4a2c0e"); cx.fillStyle = gg; cx.fillRect(-w * 1.5, off, w * 3, h * 3);
    cx.strokeStyle = "#fff"; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(-w * 1.5, off); cx.lineTo(w * 1.5, off); cx.stroke();
    cx.font = "700 9px system-ui,sans-serif"; cx.fillStyle = "#fff"; cx.textAlign = "left"; cx.lineWidth = 1;
    for (var k = -30; k <= 30; k += 2.5) { if (!k) continue; var yy = off - k * ppg; if (Math.abs(yy) > h * 0.42) continue; var lw = k % 10 === 0 ? 34 : k % 5 === 0 ? 20 : 9; cx.beginPath(); cx.moveTo(-lw, yy); cx.lineTo(lw, yy); cx.stroke(); if (k % 10 === 0) { cx.fillText(String(Math.abs(k)), lw + 3, yy + 3); } }
    cx.restore();
    /* arco de rolagem */
    var ra = h * 0.42; cx.strokeStyle = "#fff"; cx.lineWidth = 1.2; cx.beginPath(); cx.arc(cxm, cym, ra, Math.PI * 1.25, Math.PI * 1.75); cx.stroke();
    [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60].forEach(function (d) { var an = (d - 90) * RAD, l = d % 30 === 0 ? 9 : 5; cx.beginPath(); cx.moveTo(cxm + Math.cos(an) * ra, cym + Math.sin(an) * ra); cx.lineTo(cxm + Math.cos(an) * (ra + l), cym + Math.sin(an) * (ra + l)); cx.stroke(); });
    cx.save(); cx.translate(cxm, cym); cx.rotate(-A.ph); cx.fillStyle = "#fff"; cx.beginPath(); cx.moveTo(0, -ra + 1); cx.lineTo(-5, -ra + 9); cx.lineTo(5, -ra + 9); cx.closePath(); cx.fill(); cx.restore();
    /* símbolo do avião (amarelo, como no G1000) */
    cx.fillStyle = "#ffd400"; cx.strokeStyle = "#000"; cx.lineWidth = 1;
    cx.beginPath(); cx.moveTo(cxm, cym); cx.lineTo(cxm - 34, cym + 12); cx.lineTo(cxm - 22, cym + 12); cx.lineTo(cxm, cym + 4); cx.lineTo(cxm + 22, cym + 12); cx.lineTo(cxm + 34, cym + 12); cx.closePath(); cx.fill(); cx.stroke();
    /* fitas */
    var tw = Math.max(40, w * 0.15), kt = A.vel() * 1.944, ft = A.alt * 3.28084, pxk = h / 80, pxf = h / 800;
    cx.fillStyle = "rgba(20,20,28,.55)"; cx.fillRect(x + 2, y + 16, tw, h - 40); cx.fillRect(x + w - tw - 14, y + 16, tw + 2, h - 40);
    cx.save(); cx.beginPath(); cx.rect(x + 2, y + 16, w, h - 40); cx.clip();
    cx.fillStyle = "#fff"; cx.strokeStyle = "#fff"; cx.font = "600 10px system-ui,sans-serif"; cx.textAlign = "right";
    for (var v = Math.floor((kt - 50) / 10) * 10; v <= kt + 50; v += 10) { if (v < 0) continue; var yv = cym - (v - kt) * pxk; cx.beginPath(); cx.moveTo(x + tw - 6, yv); cx.lineTo(x + tw + 2, yv); cx.stroke(); if (v % 20 === 0) cx.fillText(String(v), x + tw - 8, yv + 3); }
    var P = A.P(), vs0 = P.vr * 1.944 * 0.8; cx.fillStyle = "#e33"; cx.fillRect(x + tw - 2, cym - (vs0 * 0.9 - kt) * pxk, 4, (vs0 * 0.9) * pxk); /* faixa de estol */
    cx.textAlign = "left"; cx.fillStyle = "#fff";
    for (var f = Math.floor((ft - 500) / 100) * 100; f <= ft + 500; f += 100) { var yf = cym - (f - ft) * pxf; cx.beginPath(); cx.moveTo(x + w - tw - 14, yf); cx.lineTo(x + w - tw - 6, yf); cx.stroke(); if (f % 200 === 0) cx.fillText(String(f), x + w - tw - 4, yf + 3); }
    if (A.ap.alt) { var ya = R.clamp(cym - (A.ap.altAlvo * 3.28084 - ft) * pxf, y + 18, y + h - 26); cx.fillStyle = "#29d3ff"; cx.fillRect(x + w - tw - 14, ya - 5, 5, 10); }
    if (A.ap.spd) { var ys = R.clamp(cym - (A.ap.spdAlvo * 1.944 - kt) * pxk, y + 18, y + h - 26); cx.fillStyle = "#29d3ff"; cx.fillRect(x + tw - 3, ys - 5, 5, 10); }
    cx.restore();
    /* caixas de leitura */
    cx.fillStyle = "#000"; cx.strokeStyle = "#fff"; cx.lineWidth = 1.2;
    cx.fillRect(x + 2, cym - 10, tw + 4, 20); cx.strokeRect(x + 2, cym - 10, tw + 4, 20);
    cx.fillRect(x + w - tw - 16, cym - 10, tw + 14, 20); cx.strokeRect(x + w - tw - 16, cym - 10, tw + 14, 20);
    cx.fillStyle = "#fff"; cx.font = "800 13px system-ui,sans-serif"; cx.textAlign = "center";
    cx.fillText(String(Math.round(kt)), x + 4 + tw / 2, cym + 5); cx.fillText(String(Math.round(ft / 10) * 10), x + w - tw / 2 - 9, cym + 5);
    /* variômetro (texto) e vento */
    var vsf = Math.round(A.vs * 196.85 / 50) * 50; cx.font = "700 9px system-ui,sans-serif"; cx.fillStyle = vsf ? "#fff" : "#9aa"; cx.textAlign = "right"; cx.fillText((vsf > 0 ? "+" : "") + vsf, x + w - 3, y + h - 28);
    if (A.vento && A.vento.v > 0.3) { cx.textAlign = "left"; cx.fillStyle = "#fff"; cx.fillText("WIND " + String(Math.round(A.vento.dir)).padStart(3, "0") + "°/" + Math.round(A.vento.v * 1.944 * R.clamp(1 + Math.max(0, A.alt - A.terreno) / 2500, 1, 3)) + "KT", x + 4, y + h - 28); }
    /* rumo (faixa de baixo) */
    var hy = y + h - 22; cx.fillStyle = "rgba(10,10,16,.85)"; cx.fillRect(x, hy, w, 22);
    cx.save(); cx.beginPath(); cx.rect(x, hy, w, 22); cx.clip(); cx.strokeStyle = "#fff"; cx.fillStyle = "#fff"; cx.font = "700 9px system-ui,sans-serif"; cx.textAlign = "center";
    var pxh = w / 80;
    for (var dgr = Math.floor((A.h - 45) / 5) * 5; dgr <= A.h + 45; dgr += 5) { var xh = cxm + R.rel(R.norm(dgr), A.h) * pxh, dn = R.norm(dgr); cx.beginPath(); cx.moveTo(xh, hy); cx.lineTo(xh, hy + (dn % 10 ? 4 : 7)); cx.stroke(); if (dn % 30 === 0) cx.fillText(({ 0: "N", 90: "E", 180: "S", 270: "W" })[dn] || String(dn / 10), xh, hy + 17); }
    if (A.ap.hdg) { var xb = cxm + R.clamp(R.rel(A.ap.hdgAlvo, A.h), -40, 40) * pxh; cx.fillStyle = "#29d3ff"; cx.fillRect(xb - 4, hy, 8, 4); }
    cx.restore(); cx.fillStyle = "#000"; cx.fillRect(cxm - 20, hy - 14, 40, 15); cx.strokeStyle = "#fff"; cx.strokeRect(cxm - 20, hy - 14, 40, 15); cx.fillStyle = "#fff"; cx.font = "800 11px system-ui,sans-serif"; cx.fillText(String(Math.round(A.h) % 360).padStart(3, "0") + "°", cxm, hy - 3);
    /* barra de modos do piloto automático (verde = ativo) */
    cx.fillStyle = "rgba(0,0,0,.8)"; cx.fillRect(x, y, w, 15); cx.font = "800 9px system-ui,sans-serif"; cx.textAlign = "center";
    var modos = [[A.ap.spd ? "SPD " + Math.round(A.ap.spdAlvo * 1.944) : "MAN", A.ap.spd], [A.ap.hdg ? "HDG " + String(Math.round(A.ap.hdgAlvo) % 360).padStart(3, "0") : "ROL", A.ap.hdg], [A.ap.alt || A.ap.hdg ? "AP" : "", true], [A.ap.alt ? "ALT " + Math.round(A.ap.altAlvo * 3.28084 / 100) * 100 : "PIT", A.ap.alt]];
    modos.forEach(function (m, i) { cx.fillStyle = m[1] ? "#3bff6a" : "#fff"; cx.fillText(m[0], x + w * (i + 0.5) / 4, y + 11); });
    if (A.estol) { cx.fillStyle = "#e33"; cx.fillRect(cxm - 26, y + 18, 52, 14); cx.fillStyle = "#fff"; cx.fillText("STALL", cxm, y + 29); }
    cx.restore();
  }
  function mfd(x, y, w, h) {
    cx.save(); caixa(x, y, w, h, 6); cx.clip();
    var g = cx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, "#0d2238"); g.addColorStop(1, "#081422"); cx.fillStyle = g; cx.fillRect(x, y, w, h);
    var ox = x + w / 2, oy = y + h * 0.78, agl = Math.max(0, A.alt - A.terreno), raio = R.clamp(agl * 5 + 4000, 5000, 120000), ppm = (h * 0.68) / raio;
    cx.strokeStyle = "rgba(120,200,255,.35)"; cx.lineWidth = 1; [0.5, 1].forEach(function (k) { cx.beginPath(); cx.arc(ox, oy, raio * k * ppm, Math.PI, 2 * Math.PI); cx.stroke(); });
    cx.fillStyle = "rgba(160,220,255,.8)"; cx.font = "700 8px system-ui,sans-serif"; cx.textAlign = "left"; cx.fillText((raio / 1852).toFixed(raio < 18520 ? 1 : 0) + " NM", ox + raio * 0.5 * ppm * 0.71 + 2, oy - raio * 0.5 * ppm * 0.71);
    /* rosa dos ventos no anel externo */
    cx.textAlign = "center"; for (var d = 0; d < 360; d += 30) { var rr = R.rel(d, A.h); if (Math.abs(rr) > 95) continue; var an = (rr - 90) * RAD, rx = ox + Math.cos(an) * raio * ppm, ry = oy + Math.sin(an) * raio * ppm; cx.fillStyle = d === 0 ? "#ff8f8f" : "#cfe8ff"; cx.fillText(({ 0: "N", 90: "E", 180: "S", 270: "W" })[d] || String(d / 10), rx, ry + 3); }
    /* cidades (rótulos do mapa), alvo da missão */
    var lug = (R.narra && R.narra.bus) || [];
    lug.forEach(function (l) { var dd = R.dist(A.p, l.p); if (dd > raio * 1.1) return; var an = (R.rel(R.rumo(A.p, l.p), A.h) - 90) * RAD, px = ox + Math.cos(an) * dd * ppm, py = oy + Math.sin(an) * dd * ppm; if (py > y + h - 4 || py < y + 14) return; cx.fillStyle = l.peso >= 3 ? "#ffd977" : "#e6f2ff"; cx.beginPath(); cx.arc(px, py, l.peso >= 3 ? 3 : 2, 0, Math.PI * 2); cx.fill(); cx.font = (l.peso >= 3 ? "700 " : "500 ") + "8px system-ui,sans-serif"; cx.textAlign = "left"; cx.fillText(l.nome, px + 4, py + 3); });
    var MG = R.missao ? R.missao.alvo : R.gps && R.gps.on && R.gps.dest ? R.gps.dest : null;
    if (MG) { var M = MG, dm = R.dist(A.p, M.p), am = (R.rel(R.rumo(A.p, M.p), A.h) - 90) * RAD, k = Math.min(dm, raio) * ppm; cx.strokeStyle = "#ff4fd8"; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(ox, oy); cx.lineTo(ox + Math.cos(am) * k, oy + Math.sin(am) * k); cx.stroke(); cx.fillStyle = "#ff4fd8"; cx.font = "800 8px system-ui,sans-serif"; cx.fillText(M.nome + " " + (dm / 1852).toFixed(dm < 18520 ? 1 : 0) + "NM", ox + Math.cos(am) * k + 4, oy + Math.sin(am) * k - 4); }
    /* avião */
    cx.fillStyle = "#fff"; cx.beginPath(); cx.moveTo(ox, oy - 8); cx.lineTo(ox - 6, oy + 6); cx.lineTo(ox, oy + 3); cx.lineTo(ox + 6, oy + 6); cx.closePath(); cx.fill();
    /* barra de dados */
    cx.fillStyle = "rgba(0,0,0,.75)"; cx.fillRect(x, y, w, 14); cx.font = "800 8px system-ui,sans-serif"; cx.textAlign = "left"; cx.fillStyle = "#fff";
    var gs = A.vel() * Math.cos(A.ga); if (A.vento && !A.solo) { gs -= A.vento.v * R.clamp(1 + agl / 2500, 1, 3) * Math.cos((A.vento.dir - A.h) * RAD); }
    cx.fillText("MAP  GS " + Math.round(Math.max(0, gs) * 1.944) + "KT  TRK " + String(Math.round(A.h) % 360).padStart(3, "0") + "°", x + 4, y + 10);
    /* motor (EIS simplificado) */
    var pw = R.ctl.acel; cx.fillStyle = "rgba(0,0,0,.6)"; cx.fillRect(x + 3, y + 18, 34, 40); cx.fillStyle = "#3bff6a"; cx.fillRect(x + 7, y + 52 - 30 * pw, 8, 30 * pw); cx.strokeStyle = "#fff"; cx.strokeRect(x + 7, y + 22, 8, 30);
    cx.fillStyle = "#fff"; cx.font = "700 7px system-ui,sans-serif"; cx.fillText(A.tipo === "leve" ? "RPM" : "N1", x + 18, y + 28); cx.fillText(Math.round(pw * 100) + "%", x + 18, y + 40);
    cx.restore();
  }
  function cabine(y0) {
    var Wd = W, Hd = H;
    /* moldura das janelas: colunas laterais e arco do teto */
    cx.fillStyle = "#121118";
    cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(Wd * 0.12, 0); cx.lineTo(Wd * 0.045, y0); cx.lineTo(0, y0); cx.closePath(); cx.fill();
    cx.beginPath(); cx.moveTo(Wd, 0); cx.lineTo(Wd * 0.88, 0); cx.lineTo(Wd * 0.955, y0); cx.lineTo(Wd, y0); cx.closePath(); cx.fill();
    cx.strokeStyle = "rgba(241,199,91,.3)"; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(Wd * 0.12, 0); cx.lineTo(Wd * 0.045, y0); cx.moveTo(Wd * 0.88, 0); cx.lineTo(Wd * 0.955, y0); cx.stroke();
    /* para-sol e painel */
    var g = cx.createLinearGradient(0, y0 - 16, 0, Hd); g.addColorStop(0, "#2a2833"); g.addColorStop(0.06, "#1a1921"); g.addColorStop(1, "#0a0a0f");
    cx.fillStyle = g; cx.beginPath(); cx.moveTo(0, y0 + 4); cx.quadraticCurveTo(Wd / 2, y0 - 22, Wd, y0 + 4); cx.lineTo(Wd, Hd); cx.lineTo(0, Hd); cx.closePath(); cx.fill();
    cx.strokeStyle = "#b8923a"; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(0, y0 + 4); cx.quadraticCurveTo(Wd / 2, y0 - 22, Wd, y0 + 4); cx.stroke();
    /* as duas telas: PFD (esquerda, maior) e MFD (direita) */
    var LY = R.jogo.layout || {}, x0 = LY.painelX || 0, Wp = LY.painelW || Wd; /* t213u: deitado, as telas ficam entre o analógico e os botões */
    var top = y0 + 4, alt = Math.round(R.clamp(Hd * 0.21, 118, 200)), m = 6, wP = Math.round((Wp - m * 3) * 0.6), wM = Wp - m * 3 - wP;
    cx.fillStyle = "#050507"; caixa(x0 + m - 3, top - 3, wP + 6, alt + 6, 8); cx.fill(); caixa(x0 + m * 2 + wP - 3, top - 3, wM + 6, alt + 6, 8); cx.fill();
    pfd(x0 + m, top, wP, alt); mfd(x0 + m * 2 + wP, top, wM, alt);
  }
  A.painelAltura = function (Hd) { return Math.round(R.clamp(Hd * 0.21, 118, 200)) + 14; };
  A.hud = function (layout) {
    if (!cx) return; cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    if (A.cam === 1 && layout.painel) { cabine(layout.painel); return; } /* cabine: o G1000 substitui o HUD */
    var mid = layout.meio, kt = A.vel() * 1.94384, ft = A.alt * 3.28084;
    var ap = A.ap, pAlt = ft > 10000 ? 500 : 100;
    fita(layout.esq, mid, layout.altFita, kt, 10, "KT", 1, function (v) { return String(v); }, ap.spd ? ap.spdAlvo * 1.94384 : null);
    fita(layout.dir, mid, layout.altFita, ft, pAlt, "ALT", -1, function (v) { return String(v); }, ap.alt ? ap.altAlvo * 3.28084 : null);
    if (layout.topoBus != null) bussola(W / 2, layout.topoBus, Math.min(240, W * 0.6));
    if (ap.alt || ap.spd || ap.hdg) { /* anunciador do piloto automático */
      var txt = [ap.alt ? "ALT " + Math.round(ap.altAlvo * 3.28084 / 100) * 100 : "", ap.spd ? "SPD " + Math.round(ap.spdAlvo * 1.94384) : "", ap.hdg ? "HDG " + String(Math.round(ap.hdgAlvo) % 360).padStart(3, "0") : ""].filter(Boolean).join("  ");
      cx.font = "800 11px system-ui,sans-serif"; cx.textAlign = "center"; var tw = cx.measureText("AP  " + txt).width + 16;
      cx.fillStyle = "rgba(20,10,40,.72)"; cx.fillRect(W / 2 - tw / 2, layout.topoAP - 12, tw, 18); cx.fillStyle = "#c58bff"; cx.fillText("AP  " + txt, W / 2, layout.topoAP + 1);
    }
    if (A.cam !== 1) adi(W / 2, layout.adiY, layout.adiR);
    /* razão de subida */
    var vsf = Math.round(A.vs * 196.85 / 10) * 10;
    cx.fillStyle = "#f6e7b8"; cx.font = "700 11px system-ui,sans-serif"; cx.textAlign = "right";
    cx.fillText((vsf > 0 ? "▲ " : vsf < 0 ? "▼ " : "") + Math.abs(vsf) + " ft/min", layout.dir - 4, mid + layout.altFita / 2 + 16);
    cx.textAlign = "left"; cx.fillText("AGL " + Math.max(0, Math.round((A.alt - A.terreno) * 3.28084)) + " ft", layout.esq + 4, mid + layout.altFita / 2 + 16);
    /* cabine: mira de trajetória */
    if (A.cam === 1) {
      cx.save(); cx.translate(W / 2, layout.meio); cx.rotate(-A.ph); cx.strokeStyle = "#7CFFB2"; cx.lineWidth = 2; cx.font = "600 11px system-ui,sans-serif"; cx.fillStyle = "#7CFFB2";
      var pxg = H / 60;
      for (var k = -30; k <= 30; k += 5) { var yy = (A.th / RAD - k) * pxg; if (Math.abs(yy) > H * 0.32) continue; var w = k === 0 ? W * 0.32 : W * 0.1; cx.beginPath(); cx.moveTo(-w, yy); cx.lineTo(-w * 0.35, yy); cx.moveTo(w * 0.35, yy); cx.lineTo(w, yy); cx.stroke(); if (k) { cx.fillText(String(k), w + 4, yy + 4); } }
      cx.restore();
      var fy = layout.meio + (A.th - A.ga) / RAD * pxg; cx.strokeStyle = "#7CFFB2"; cx.beginPath(); cx.arc(W / 2, fy, 7, 0, Math.PI * 2); cx.moveTo(W / 2 - 16, fy); cx.lineTo(W / 2 - 7, fy); cx.moveTo(W / 2 + 7, fy); cx.lineTo(W / 2 + 16, fy); cx.stroke();
    }
  };
  A.avisoAtual = function () {
    var agl = A.alt - A.terreno;
    if (A.estol) return "STALL";
    if (!A.solo && agl < 150 && A.vs < -12) return "PULL UP";
    if (!A.solo && agl < 60 && !A.trem && A.vs < -1) return R.t("tremAviso");
    return "";
  };
})();
