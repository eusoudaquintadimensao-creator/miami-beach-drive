/* Solara Rota 5D · carro: anda pelas ruas reais (rotas do OSRM / OpenStreetMap).
   Botões ↰ ↑ ↱ escolhem o próximo cruzamento; ⟲ faz o retorno; − + mudam a velocidade (6 níveis); joystick: ↑ acelera, ↓ freia e dá ré,
   ← → escolhem a curva. Sem rede (ou sem rua por perto): modo livre, o joystick esterça. */
(function () {
  "use strict";
  var R = window.Rota;
  var OSRM = "https://router.project-osrm.org";
  /* t148u: espelho grátis da mesma OSRM (FOSSGIS / openstreetmap.de). O servidor de demonstração da OSRM limita os pedidos (429) e às vezes demora;
     antes o carro chegava no fim do trecho sem a próxima rua e ficava parado esperando. Agora tenta o outro servidor e lembra qual respondeu. */
  var SERVIDORES = [OSRM, "https://routing.openstreetmap.de/routed-car"], srvBom = 0;
  var VELS = [20, 40, 60, 80, 110, 150, 200, 250, 300];
  var K = R.carro = {
    p: [-22.9711, -43.1823], h: 45, v: 0, nivel: 2, T: null, s: 0, intent: null, desvio: null, pedindo: false, livre: false,
    rua: "", gen: 0, km: 0, VELS: VELS, prox: null, falhas: 0
  };
  var ultPed = 0;
  function espera(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function osrmEm(i, caminho) {
    return R.pegar(SERVIDORES[i] + caminho, { redePrimeiro: true, tempo: 6000 }).then(function (r) {
      if (!r || !r.ok) throw new Error("http " + (r && r.status));
      return r.json();
    }).then(function (d) { if (!d || (d.code !== "Ok" && d.code !== "NoRoute" && d.code !== "NoSegment")) throw new Error("osrm " + (d && d.code)); return d; });
  }
  /* t155u: no máximo 1 pedido por segundo em cada servidor (regra dos servidores públicos de rota); o GPS usa a mesma fila */
  var ultSrv = {};
  K.vez = function (srv) { var agora = Date.now(), w = Math.max(0, (ultSrv[srv] || 0) + 1000 - agora); ultSrv[srv] = agora + w; return w; };
  function osrm(url) {
    var caminho = url.slice(OSRM.length), a = srvBom, b = 1 - srvBom;
    return espera(K.vez(SERVIDORES[a])).then(function () {
      return osrmEm(a, caminho).catch(function () { return espera(K.vez(SERVIDORES[b])).then(function () { return osrmEm(b, caminho).then(function (d) { srvBom = b; return d; }); }); });
    });
  }
  K.servidores = SERVIDORES;
  K.rotaMudou = function () { var T = K.T; if (!T || K.manual) return; T.cruz.forEach(function (c) { c._gpsR = false; }); if (T.sug && T.prox && !K.pedindo && !K.desvio && T.len - K.s > 80) T.prox = null; };
  function trechoDe(pts) {
    var cum = [0]; for (var i = 1; i < pts.length; i++) cum.push(cum[i - 1] + R.dist(pts[i - 1], pts[i]));
    return { pts: pts, cum: cum, len: cum[cum.length - 1], cruz: [], nomes: [], fim: "seguir", sug: null };
  }
  /* pede à OSRM a rua à frente a partir de p, saindo no rumo b; corta na primeira curva obrigatória */
  K.trecho = function (p, b, o) {
    o = o || {};
    var alvo = o.alvo || R.destino(p, b, o.longe || 700);
    var url = OSRM + "/route/v1/driving/" + p[1].toFixed(6) + "," + p[0].toFixed(6) + ";" + alvo[1].toFixed(6) + "," + alvo[0].toFixed(6) +
      "?steps=true&geometries=geojson&overview=false&continue_straight=true&bearings=" + Math.round(R.norm(b)) + "," + (o.tol || 60) + ";&radiuses=" + (o.raio || 40) + ";unlimited";
    return osrm(url).then(function (d) {
      if (!d || d.code !== "Ok" || !d.routes || !d.routes.length) throw new Error("rota " + (d && d.code));
      var steps = d.routes[0].legs[0].steps, pts = [], nomes = [], corte = -1, sug = null, i, j;
      for (i = 0; i < steps.length; i++) {
        var s = steps[i], m = s.maneuver || {}, mod = m.modifier || "";
        var curva = i > 0 && m.type !== "arrive" && (/uturn/.test(mod) || (/left|right/.test(mod) && !/^slight/.test(mod)) || m.type === "roundabout" || m.type === "rotary");
        if (curva && (pts.length > 2 || /uturn/.test(mod)) && !o.completo) { /* t206u: meia-volta da OSRM nunca entra no trecho: corta ali e o carro escolhe a saída */
          corte = i; sug = { p: [m.location[1], m.location[0]], b: m.bearing_after, nome: s.name || s.ref || "", saidas: [], entrada: null };
          var x0 = (s.intersections || [])[0]; /* todas as saídas desse cruzamento: o carro escolhe (reto por padrão), não a rota até um ponto qualquer */
          if (x0 && x0.bearings) { sug.entrada = x0.in != null ? R.norm(x0.bearings[x0.in] + 180) : null; sug.saidas = x0.bearings.filter(function (bb, n) { return x0.entry[n] && n !== x0.in; }); }
          break;
        }
        nomes.push({ i: Math.max(0, pts.length - 1), nome: s.name || s.ref || "" });
        for (j = 0; j < s.geometry.coordinates.length; j++) { var c = s.geometry.coordinates[j], q = [c[1], c[0]]; if (!pts.length || R.dist(pts[pts.length - 1], q) > 0.5) pts.push(q); }
      }
      /* t206u: a linha da rota dando meia-volta no meio (canteiro, alvo do outro lado) também corta o trecho */
      for (var ri = 2, bAnt = null; ri < pts.length; ri++) {
        var dSeg = R.dist(pts[ri - 1], pts[ri]); if (dSeg < 1.5) continue;
        var bSeg = R.rumo(pts[ri - 1], pts[ri]);
        if (bAnt != null && Math.abs(R.rel(bSeg, bAnt)) > 150) { pts = pts.slice(0, ri); sug = null; corte = -1; var voltava = true; break; }
        bAnt = bSeg;
      }
      if (pts.length < 2 || (o.semVolta && R.dist(pts[0], pts[pts.length - 1]) < 12)) throw new Error("curto");
      var T = trechoDe(pts); T.sug = sug; T.voltava = !!voltava; T.fim = sug ? "curva" : "seguir";
      T.nomes = nomes.map(function (n) { return { d: T.cum[Math.min(n.i, pts.length - 1)], nome: n.nome }; });
      /* cruzamentos com as saídas possíveis */
      var usar = corte >= 0 ? steps.slice(0, corte) : steps, k = 0;
      usar.forEach(function (s, si) {
        (s.intersections || []).forEach(function (x, xj) {
          if (si === 0 && xj === 0) return;
          var q = [x.location[1], x.location[0]], bi = k, bd = 1e9, z;
          for (z = k; z < pts.length; z++) { var dd = R.dist(pts[z], q); if (dd < bd) { bd = dd; bi = z; } if (dd < 1) break; }
          if (bd > 15) return; k = bi;
          var entrada = x.in != null ? R.norm(x.bearings[x.in] + 180) : null;
          var saidas = x.bearings.filter(function (bb, n) { return x.entry[n] && n !== x.in; });
          if (saidas.length >= 2 || (saidas.length === 1 && entrada != null && Math.abs(R.rel(saidas[0], entrada)) > 35)) T.cruz.push({ d: T.cum[bi], p: pts[bi], saidas: saidas, entrada: entrada });
        });
      });
      if (sug) T.cruz.push({ d: T.len, p: pts[pts.length - 1], saidas: sug.saidas.length ? sug.saidas : [sug.b], entrada: R.rumo(pts[Math.max(0, pts.length - 2)], pts[pts.length - 1]), forcada: true });
      return T;
    });
  };
  function robusto(p, b, tentativas) {
    var i = 0;
    function prox() { var t = tentativas[i++]; if (!t) return Promise.reject(new Error("sem rota")); return K.trecho(p, t.b == null ? b : t.b, t).catch(prox); }
    return prox();
  }
  K.ponto = function (T, s) {
    s = R.clamp(s, 0, T.len); var lo = 0, hi = T.cum.length - 1;
    while (hi - lo > 1) { var m = (lo + hi) >> 1; if (T.cum[m] <= s) lo = m; else hi = m; }
    var a = T.pts[lo], b = T.pts[hi], seg = T.cum[hi] - T.cum[lo], k = seg > 0 ? (s - T.cum[lo]) / seg : 0;
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  };
  function rumoEm(T, s) { var a = K.ponto(T, Math.max(0, s - 2)), b = K.ponto(T, Math.min(T.len, s + 6)); return R.dist(a, b) > 0.3 ? R.rumo(a, b) : K.h; }
  function nomeEm(T, s) { var n = ""; for (var i = 0; i < T.nomes.length; i++) { if (T.nomes[i].d <= s + 1) n = T.nomes[i].nome || n; } return n; }

  /* começa: encaixa na rua mais perto */
  K.comecar = function (p, h, maxD, silencioso) {
    var g = ++K.gen; K.p = p.slice(); K.h = h == null ? K.h : h; K.T = null; K.desvio = null; K.intent = null; K.pedindo = true;
    var url = OSRM + "/nearest/v1/driving/" + p[1].toFixed(6) + "," + p[0].toFixed(6) + "?number=1";
    return osrm(url).then(function (d) {
      if (g !== K.gen) return false;
      if (!d || d.code !== "Ok" || !d.waypoints.length || d.waypoints[0].distance > (maxD || 800)) throw new Error("longe");
      var w = [d.waypoints[0].location[1], d.waypoints[0].location[0]];
      var tent = [K.h, K.h + 180, K.h + 90, K.h - 90].map(function (b) { return { b: R.norm(b), tol: 80, raio: 30 }; });
      return robusto(w, K.h, tent).then(function (T) {
        if (g !== K.gen) return false;
        K.T = T; K.s = 0; K.p = T.pts[0].slice(); K.h = rumoEm(T, 0); K.rumoGeral = K.h; K.livre = false; K.pedindo = false; K.falhas = 0; return true;
      });
    }).catch(function () { if (g === K.gen) { K.livre = true; K.pedindo = false; K.tVoltarRua = Date.now(); if (!silencioso) R.toast(R.t("semRua")); } return false; });
  };
  /* no fim do trecho (curva obrigatória da rota): intenção do jogador > missão (GPS) > seguir o mais reto possível; nunca meia-volta à toa */
  function escolherSaida(sug, hEnt) {
    var ent = sug.entrada == null ? hEnt : sug.entrada, ss = sug.saidas.filter(function (b) { return Math.abs(R.rel(b, ent)) < 150; });
    if (!ss.length) return sug.b;
    if (K.intent) { var bi = saidaPara({ saidas: ss }, K.intent, ent); if (bi != null) return bi; }
    var bg = R.gps && R.gps.saidaB(sug.p); if (bg != null) return ss.reduce(function (x, y) { return Math.abs(R.rel(y, bg)) < Math.abs(R.rel(x, bg)) ? y : x; }); /* GPS: a saída da próxima manobra */
    if (R.missao && R.missao.alvo) { var alvoB = R.rumo(sug.p, R.missao.alvo.p); return ss.reduce(function (a, b) { return Math.abs(R.rel(b, alvoB)) < Math.abs(R.rel(a, alvoB)) ? b : a; }); }
    var reta = ss.filter(function (b) { return Math.abs(R.rel(b, ent)) < 35; });
    if (reta.length) return reta.reduce(function (a, b) { return Math.abs(R.rel(b, ent)) < Math.abs(R.rel(a, ent)) ? b : a; });
    /* sem saída reta (T, curva da rua): vai para o lado do rumo geral da viagem — assim não fica dando voltas no quarteirão */
    var rg = K.rumoGeral == null ? ent : K.rumoGeral;
    return ss.reduce(function (a, b) { return Math.abs(R.rel(b, rg)) < Math.abs(R.rel(a, rg)) ? b : a; });
  }
  /* t206u: o trecho volta no sentido contrário nos primeiros ~90 m (vão de canteiro, rua de mão única que obriga a voltar) */
  function voltaLogo(N, h) { for (var dd = 4; dd <= Math.min(N.len, 90); dd += 4) if (Math.abs(R.rel(rumoEm(N, dd), h)) > 135) return true; return false; }
  function continuar() {
    var T = K.T; if (!T || K.pedindo || T.prox || Date.now() < (K.tEspera || 0)) return;
    var g = K.gen; K.pedindo = true;
    var ini = T.sug ? T.sug.p : T.pts[T.pts.length - 1], hEnt = rumoEm(T, T.len), b = T.sug ? escolherSaida(T.sug, hEnt) : hEnt;
    var tent = [{ tol: 45, raio: 20 }, { tol: 90, raio: 50 }];
    if (T.sug && T.sug.saidas.length === 0) tent.push({ b: R.norm(hEnt + 180), tol: 70, raio: 50 }); /* rua sem saída: só aí faz o retorno */
    else tent.push({ b: T.sug && Math.abs(R.rel(T.sug.b, hEnt)) < 150 ? T.sug.b : hEnt, tol: 100, raio: 60, longe: 320 }); /* nunca de volta, fora da rua sem saída */
    K.diario = (K.diario || []).slice(-15); K.diario.push({ t: Date.now(), p: ini, ent: T.sug ? T.sug.entrada : null, saidas: T.sug ? T.sug.saidas : null, b: Math.round(b), hEnt: Math.round(hEnt), semSaida: !!(T.sug && T.sug.saidas.length === 0) });
    var semSaidaReal = !!(T.sug && T.sug.saidas.length === 0);
    robusto(ini, b, tent).then(function (N) {
      if (voltaLogo(N, hEnt) && !semSaidaReal) /* veio de volta sem ser rua sem saída: tenta seguir em frente mais perto/mais longe */
        return robusto(ini, hEnt, [{ tol: 35, raio: 15, longe: 250, semVolta: true }, { tol: 50, raio: 25, longe: 1500, semVolta: true }]).then(function (N2) { return voltaLogo(N2, hEnt) ? N : N2; }, function () { return N; });
      return N;
    }).then(function (N) {
      if (g !== K.gen || K.T !== T) return; T.prox = N; K.pedindo = false; K.falhas = 0;
      if (Math.abs(R.rel(rumoEm(N, 4), hEnt)) > 150) K.semSaida = (K.semSaida || 0) + 1; /* só volta quando a rua acaba (sem saída) */
    }).catch(function () { K.pedindo = false; K.tEspera = Date.now() + 1200; if (++K.falhas > 3) { K.livre = true; K.tVoltarRua = Date.now(); R.toast(R.t("semRua")); } });
  }
  /* escolhe a saída do cruzamento que combina com a intenção */
  function saidaPara(c, intent, hAtual) {
    var melhor = null, nota = 1e9;
    c.saidas.forEach(function (b) {
      var r = R.rel(b, hAtual), n;
      if (intent === "esq") n = r < -25 && r > -160 ? Math.abs(r + 90) : 1e9;
      else if (intent === "dir") n = r > 25 && r < 160 ? Math.abs(r - 90) : 1e9;
      else n = Math.abs(r) < 35 ? Math.abs(r) : 1e9;
      if (n < nota) { nota = n; melhor = b; }
    });
    return melhor;
  }
  function proxCruz() { var T = K.T; if (!T) return null; for (var i = 0; i < T.cruz.length; i++) if (T.cruz[i].d > K.s + 0.5) return T.cruz[i]; return null; }
  function pedirDesvio(c) {
    if (c.forcada) return true; /* a curva obrigatória do fim do trecho é escolhida em continuar() */
    var b = saidaPara(c, K.intent, c.entrada == null ? K.h : c.entrada);
    if (b == null) return false;
    var cont = rumoEm(K.T, c.d + 8);
    if (!c.forcada && Math.abs(R.rel(b, cont)) < 20) { K.intent = null; return true; } /* a rua já segue por ali */
    var g = K.gen, T = K.T;
    K.desvio = { c: c, T: null, falhou: false, t0: Date.now() };
    var d0 = K.desvio;
    var hOrig = c.entrada == null ? K.h : c.entrada;
    robusto(c.p, b, [{ tol: 30, raio: 15 }, { tol: 55, raio: 30 }]).then(function (N) {
      /* t206u: virar num vão de canteiro central (ligação curta que só deixa entrar na outra pista, no sentido contrário) = meia-volta disfarçada: pula e vira na próxima esquina */
      if (N.len < 45 && N.voltava) { c.pulado = true; d0.falhou = true; return; }
      for (var dd = 6; dd <= Math.min(N.len, 90); dd += 4) if (Math.abs(R.rel(rumoEm(N, dd), hOrig)) > 130) { c.pulado = true; d0.falhou = true; return; } /* a "curva" já volta no sentido contrário em poucos metros */
      if (N.len < 45 && N.sug) { var vaiVoltar = N.sug.saidas.filter(function (sb) { return Math.abs(R.rel(sb, R.norm(rumoEm(N, N.len) + 180))) > 30; }); if (!vaiVoltar.length || vaiVoltar.every(function (sb) { return Math.abs(R.rel(sb, hOrig)) > 130; })) { c.pulado = true; d0.falhou = true; return; } }
      if (g === K.gen && K.T === T && K.desvio === d0) d0.T = N;
    }).catch(function () { c.pulado = true; d0.falhou = true; });
    return true;
  }
  K.virar = function (lado) {
    if (K.livre) { K.h = R.norm(K.h + (lado === "esq" ? -90 : lado === "dir" ? 90 : 0)); return; }
    K.intent = lado; K.desvio = null;
    if (K.T && K.T.sug && K.T.prox && !K.pedindo) K.T.prox = null; /* refaz a continuação com a escolha nova */
    R.toast(R.t(lado === "esq" ? "proxEsq" : lado === "dir" ? "proxDir" : "proxFrente"), 1600);
  };
  K.retorno = function () {
    var g = ++K.gen, h = R.norm(K.h + 180); K.v = 0; K.intent = null; K.desvio = null;
    if (K.livre) { K.h = h; return; }
    K.pedindo = true;
    /* 1º: meia-volta ali mesmo (rua de mão dupla); 2º: volta legal pelo quarteirão até um ponto 250 m atrás (mão única) */
    var atras = R.destino(K.p, h, 250);
    function meiaVolta(raio) { return K.trecho(K.p, h, { tol: 40, raio: raio }).then(function (N) {
      if (Math.abs(R.rel(R.rumo(N.pts[0], N.pts[Math.min(N.pts.length - 1, 3)]), h)) > 60 || R.dist(N.pts[0], K.p) > raio + 5) throw new Error("não é meia-volta");
      return N;
    }); }
    K.ultRetorno = null;
    meiaVolta(20).catch(function () { return meiaVolta(60); }) /* 60 m: a pista do outro lado da avenida */
    .then(function (N) { N.tipoRetorno = "meia-volta"; return N; })
    .catch(function () { return K.trecho(K.p, K.h, { alvo: atras, tol: 60, raio: 30, completo: true }).then(function (N) { N.tipoRetorno = "quarteirao"; return N; }); }).then(function (N) {
      if (g !== K.gen) return; K.T = N; K.s = 0; K.pedindo = false; K.ultRetorno = { tipo: N.tipoRetorno, atras: atras, fim: N.pts[N.pts.length - 1] }; R.toast(R.t("retorno"), 1500); K.rumoGeral = h;
    }).catch(function () { if (g === K.gen) { K.pedindo = false; K.livre = true; K.h = h; } });
  };
  K.mudarNivel = function (d) { K.nivel = R.clamp(K.nivel + d, 0, VELS.length - 1); R.salvo.nivelCarro = K.nivel; R.guardar(); };

  /* a cada quadro */
  /* direção livre (joystick analógico de verdade): ↑ acelera proporcional, ↓ freia e dá ré, ← → esterça (raio pela velocidade) */
  K.manual = !!R.salvo.carroManual;
  K.alternarManual = function () {
    K.manual = !K.manual; R.salvo.carroManual = K.manual; R.guardar();
    if (!K.manual) { K.livre = false; K.comecar(K.p, K.h); }
    return K.manual;
  };
  /* t155u: direção livre com aderência lateral (desliza um pouco nas curvas fortes), ímã suave na rua (mão direita), mais lento fora da rua
     e caixa do carro (4,4 x 1,9 m) que bate nos prédios em vez de atravessar. Usa o índice do mundo (mundo.js). */
  var CX = [[2.2, 0.95], [2.2, -0.95], [-2.2, 0.95], [-2.2, -0.95], [0, 0.95], [0, -0.95]];
  function caixaBate(W, p, h) { for (var i = 0; i < CX.length; i++) { var q = R.destino(R.destino(p, h, CX[i][0]), h + 90, CX[i][1]); if (W.solido(q, { agua: false })) return true; } return false; }
  function viaCarro(W) { var t = performance.now(); if (!K._via || t - K._viaT > 200) { K._viaT = t; K._via = W.via(K.p, 40, "carro"); } return K._via; }
  function sentidoVia(v, h) { if (v.mao === 1) return v.rumo; if (v.mao === -1) return R.norm(v.rumo + 180); return Math.abs(R.rel(v.rumo, h)) <= 90 ? v.rumo : R.norm(v.rumo + 180); }
  function tickManual(dt, e) {
    var W = R.mundo, temW = W && W.pronto(K.p), via = temW ? viaCarro(W) : null, fora = temW && (!via || via.d > via.hw + 1.5);
    var vmax = VELS[K.nivel] / 3.6 * (fora ? 0.45 : 1); K.vl = K.vl || 0; K.fora = !!fora;
    if (e.y > 0.05) K.v = Math.min(Math.max(K.v, vmax * e.y), K.v + (2.2 + 5 * Math.max(0, 1 - K.v / 70)) * dt * (0.4 + e.y));
    else if (e.y < -0.05) { if (K.v > 0.2) K.v = Math.max(0, K.v - 8 * dt * -e.y); else K.v = Math.max(-5 * -e.y, K.v - 2.5 * dt); }
    else K.v *= Math.max(0, 1 - 0.5 * dt); /* rola solto */
    if (K.v > vmax) K.v = Math.max(vmax, K.v - (fora ? 8 : 4) * dt);
    var esterco = e.x * 34 * Math.PI / 180, taxa = Math.abs(K.v) * Math.tan(esterco) / 2.7; /* modelo de bicicleta, entre-eixos 2,7 m */
    taxa = R.clamp(taxa, -1.1, 1.1);
    var dh = taxa / R.RAD * dt * (K.v < 0 ? -1 : 1);
    /* ímã: sem esterçar, alinha devagar com a rua e com a faixa da direita (mão dupla: ~1,5 m à direita do eixo) */
    if (via && !fora && Math.abs(e.x) < 0.15 && Math.abs(K.v) > 3) {
      var sv = sentidoVia(via, K.h), dif = R.rel(sv, K.h);
      if (Math.abs(dif) < 35) { var lado = R.rel(R.rumo(via.c, K.p), sv) > 0 ? 1 : -1, off = lado * via.d, faixa = via.mao ? 0 : Math.min(1.5, via.hw * 0.4), err = off - faixa;
        var alvoH = R.norm(sv - R.clamp(Math.atan2(err, 12) / R.RAD, -20, 20)); dh += R.rel(alvoH, K.h) * Math.min(1, dt * 1.5); }
    }
    K.h = R.norm(K.h + dh);
    /* a velocidade do mundo fica para trás quando o carro gira: vira deslize lateral, que a aderência come (9 asfalto, 4 freando forte em curva, 2,5 fora da rua) */
    var dr = dh * R.RAD, vf = K.v * Math.cos(dr) + K.vl * Math.sin(dr), vl = -K.v * Math.sin(dr) + K.vl * Math.cos(dr), vlimpa = Math.abs(vl) > 0.05;
    var grip = fora ? 2.5 : (e.y < -0.5 && Math.abs(e.x) > 0.5 && K.v > 8 ? 4 : 9);
    K.v = vf; K.vl = vl * Math.exp(-grip * dt); if (!vlimpa) K.vl = 0;
    var ant = K.p, nov = R.destino(R.destino(K.p, K.h, K.v * dt), K.h + 90, K.vl * dt);
    if (temW && caixaBate(W, nov, K.h)) {
      if (caixaBate(W, K.p, K.h)) { var sai = W.empurrar(K.p, 1.4, { agua: false }); nov = sai !== K.p ? sai : nov; } /* já estava encostado/dentro: solta */
      else { var imp = Math.abs(K.v); K.v = -K.v * 0.25; K.vl = -K.vl * 0.3; nov = ant; K.batida = { t: Date.now(), v: imp }; if (imp > 6) R.toast(R.t("batida"), 1200); }
    }
    K.p = nov;
    K.km += R.dist(ant, K.p) / 1000; K.rua = ""; K.prox = null;
  }
  /* t155u: "recolocar na rua": leva o carro para a faixa da direita da rua mais perto, no sentido dela */
  K.recolocar = function () {
    var W = R.mundo; if (!W || !W.pronto(K.p)) { R.toast(R.t("recolocarEspera") || "…", 1500); return false; }
    var v = W.via(K.p, 200, "carro"); if (!v) { R.toast(R.t("recolocarNada") || "—", 1800); return false; }
    var h = sentidoVia(v, K.h), p = R.destino(v.c, h + 90, v.mao ? 0 : Math.min(1.5, v.hw * 0.4));
    K.p = p; K.h = h; K.v = 0; K.vl = 0; K._via = null; J0().camH = h;
    if (!K.manual) { K.livre = false; K.comecar(p, h); }
    return true;
  };
  function J0() { return R.jogo; }
  K.tick = function (dt, e) {
    if (K.manual) return tickManual(dt, e);
    if (K.rumoGeral != null && K.v > 1) K.rumoGeral = R.lerpAng(K.rumoGeral, K.h, Math.min(1, dt / 120)); /* memória de ~2 min do rumo da viagem */
    var alvo = VELS[K.nivel] / 3.6 * (e.y > 0.4 && K.nivel < 6 ? 1.2 : 1);
    if (e.y < -0.3) { /* freio; parado e segurando = ré devagar */
      if (K.v > 0.2) K.v = Math.max(0, K.v - 7 * dt * (-e.y));
      else if (e.y < -0.6) K.v = Math.max(-4, K.v - 2 * dt);
    } else if (K.v < 0) K.v = Math.min(0, K.v + 4 * dt);
    else { var ac = alvo > K.v ? Math.min(2.2 + 5.2 * Math.max(0, 1 - K.v / 70), (alvo - K.v) * 0.9 + 0.6) : -Math.min(6, (K.v - alvo) * 1.2 + 0.4); /* aceleração progressiva: forte em baixa, suave em alta (0→300 km/h em ~30 s) */ K.v = R.clamp(K.v + ac * dt, 0, Math.max(alvo, K.v - 5 * dt)); }
    /* joystick de lado escolhe a curva (no modo ruas) */
    if (!K.livre && Math.abs(e.x) > 0.6 && Math.abs(e.x) > Math.abs(e.y) && !K._jx) { K._jx = true; K.virar(e.x < 0 ? "esq" : "dir"); }
    if (Math.abs(e.x) < 0.3) K._jx = false;
    var anda = K.v * dt;
    /* t148u: sem rede/rota caiu no modo livre: a cada 15 s tenta encaixar de novo na rua (antes ficava livre para sempre) */
    if (K.livre && !K.pedindo && R.online() && Date.now() - (K.tVoltarRua || 0) > 15000) { K.tVoltarRua = Date.now(); K.comecar(K.p, K.h, 400, true); }
    if (K.livre || !K.T) {
      if (K.livre) K.h = R.norm(K.h + e.x * 70 * dt * R.clamp(Math.abs(K.v) / 8, 0.2, 1) * (K.v < 0 ? -1 : 1));
      if (K.livre) K.p = R.destino(K.p, K.v < 0 ? K.h + 180 : K.h, Math.abs(anda));
      K.km += Math.abs(anda) / 1000; return;
    }
    var T = K.T, c = proxCruz();
    /* intenção pendente: prepara o desvio antes de chegar */
    /* missão ativa: o GPS escolhe sozinho a saída que aponta para o destino (o jogador pode mudar com as setas) */
    if (!K.intent && R.missao && R.missao.alvo && c && !c.forcada && !c._gps && !K.desvio && c.d - K.s < Math.max(70, K.v * 6)) {
      c._gps = true; var ab = R.rumo(c.p, R.missao.alvo.p), cont = rumoEm(T, c.d + 8), melhor = cont;
      c.saidas.forEach(function (b) { if (Math.abs(R.rel(b, ab)) < Math.abs(R.rel(melhor, ab)) && Math.abs(R.rel(b, c.entrada == null ? K.h : c.entrada)) < 150) melhor = b; });
      var r = R.rel(melhor, cont);
      if (Math.abs(r) > 25) K.intent = r < 0 ? "esq" : "dir";
    }
    /* t155u: GPS ligado: nas esquinas do meio do trecho também vira para a saída da próxima manobra (antes só a missão fazia isso: o carro passava reto e o GPS recalculava sem fim) */
    if (!K.intent && R.gps && R.gps.on && c && !c.forcada && !c._gpsR && !K.desvio && c.d - K.s < Math.max(70, K.v * 6)) {
      c._gpsR = true; var bgR = R.gps.saidaB(c.p);
      if (bgR != null) { var contR = rumoEm(T, c.d + 8), melR = contR; c.saidas.forEach(function (b) { if (Math.abs(R.rel(b, bgR)) < Math.abs(R.rel(melR, bgR)) && Math.abs(R.rel(b, c.entrada == null ? K.h : c.entrada)) < 150) melR = b; });
        var rR = R.rel(melR, contR); if (Math.abs(rR) > 25 && Math.abs(R.rel(melR, bgR)) < 50) K.intent = rR < 0 ? "esq" : "dir"; }
    }
    if (K.intent && c && !c.pulado && !K.desvio && c.d - K.s < Math.max(70, K.v * 6)) pedirDesvio(c);
    if (K.desvio && !K.desvio.T && !K.desvio.falhou && K.desvio.c.d - K.s < 6) {
      /* t148u: a resposta da curva demorou mais de 5 s: segue em frente (antes ficava a 10 km/h, parecendo travado, até a rede responder) */
      if (Date.now() - K.desvio.t0 > 5000) { K.desvio.c.pulado = true; K.desvio.falhou = true; K.intent = null; R.toast(R.t("curvaLenta"), 1800); }
      else K.v = Math.min(K.v, 3);
    }
    if (K.desvio && K.desvio.falhou) K.desvio = null;
    if (T.len - K.s < Math.max(320, K.v * 14)) continuar(); /* t148u: pede a próxima rua bem antes (~14 s): dá tempo de a rede responder sem o carro parar */ /* em alta velocidade pede o próximo trecho mais cedo */
    var s2 = K.s + anda;
    if (K.desvio && K.desvio.T && s2 >= K.desvio.c.d) { /* entra na rua escolhida */
      var sobra = s2 - K.desvio.c.d; K.T = K.desvio.T; K.s = Math.min(sobra, K.T.len); K.desvio = null; K.intent = null; K.rumoGeral = rumoEm(K.T, Math.min(K.T.len, K.s + 30));
    } else if (s2 >= T.len) {
      if (T.prox) { var tinha = K.intent; K.T = T.prox; K.s = Math.min(s2 - T.len, K.T.len); if (c && c.forcada) K.intent = null;
        /* t213u: o fim do trecho já virou para o lado pedido (o desvio ainda não tinha chegado): a curva foi feita → apaga o pedido e o desvio velho
           (antes o "esq" ficava e o carro virava de novo na outra pista da Av. Atlântica = meia-volta) */
        if (tinha === "esq" || tinha === "dir") { var giro = R.rel(rumoEm(K.T, Math.min(K.T.len, 12)), rumoEm(T, Math.max(0, T.len - 4))); if (tinha === "esq" ? giro < -35 : giro > 35) { K.intent = null; K.desvio = null; } }
        if (tinha && !K.intent) K.rumoGeral = rumoEm(K.T, Math.min(K.T.len, K.s + 30)); }
      else {
        /* t148u: chegou no fim sem a próxima rua (rede lenta): antes parava (0,5 m/s) e parecia travado. Agora segue reto devagar pelo rumo da rua
           até 120 m ("ponte") e, quando a próxima rua chega, continua nela do ponto certo. */
        K.s = T.len; K.alem = Math.min(120, (K.alem || 0) + Math.max(0, s2 - T.len));
        K.v = Math.min(K.v, K.alem < 120 ? 12 : 1.5);
        var hFim = rumoEm(T, T.len), pFim = K.ponto(T, T.len);
        K.p = R.destino(pFim, hFim, K.alem); K.h = R.lerpAng(K.h, hFim, Math.min(1, dt * 7)); K.km += Math.abs(anda) / 1000;
        return;
      }
    } else K.s = Math.max(0, s2);
    if (K.alem && K.T !== T) { K.s = Math.min(K.T.len, K.s + K.alem); }
    K.alem = 0;
    K.p = K.ponto(K.T, K.s);
    var hr = rumoEm(K.T, K.s); if (K.v < 0) hr = K.h;
    K.h = R.lerpAng(K.h, hr, Math.min(1, dt * 7));
    K.rua = nomeEm(K.T, K.s);
    K.prox = proxCruz();
    K.km += Math.abs(anda) / 1000;
  };
  /* linha à frente (para desenhar no mapa) */
  K.aFrente = function () {
    if (!K.T || K.livre) return [];
    var out = [], s = K.s, T = K.T;
    for (var d = 0; d <= 260; d += 8) { var q = s + d; if (q > T.len) { if (T.prox) { var z = q - T.len; if (z <= T.prox.len) out.push(K.ponto(T.prox, z)); } break; } out.push(K.ponto(T, q)); }
    if (K.desvio && K.desvio.T) { var D2 = K.desvio.T; out = []; for (d = 0; d <= K.desvio.c.d - s; d += 8) out.push(K.ponto(T, s + d)); for (d = 0; d < 160 && d <= D2.len; d += 8) out.push(K.ponto(D2, d)); }
    return out;
  };
})();
