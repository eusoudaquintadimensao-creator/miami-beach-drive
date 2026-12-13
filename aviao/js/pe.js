/* Solara Rota 5D · t153u: SAIR DO CARRO e andar a pé com a Solara (Lara).
   🚶 Sair (só de carro): o carro para, ela sai pela porta do motorista e anda pelas ruas com o analógico esquerdo (empurrar até o fim = correr);
   o analógico 👀 gira a câmera; 🚗 Entrar volta ao carro quando ela está perto (até 8 m). O modelo 3D carrega só na primeira saída. */
(function () {
  "use strict";
  var R = window.Rota, J = R.jogo, K = R.carro, D = document;
  var TX = { pt: { sair: "Sair", entrar: "Entrar", longe: "Volte até o carro para entrar", saiu: "🚶 Solara a pé: analógico para andar (até o fim corre), 👀 gira a câmera", voltou: "🚗 De volta ao carro", carregando: "Carregando a Solara 3D…", aPe: "a pé", estacionando: "🅿️ Encostando o carro…" },
    en: { sair: "Exit", entrar: "Enter", longe: "Walk back to the car to get in", saiu: "🚶 Solara on foot: stick to walk (push fully to run), 👀 turns the camera", voltou: "🚗 Back in the car", carregando: "Loading Solara 3D…", aPe: "on foot", estacionando: "🅿️ Pulling over…" },
    es: { sair: "Salir", entrar: "Entrar", longe: "Vuelve al coche para entrar", saiu: "🚶 Solara a pie: palanca para caminar (al fondo corre), 👀 gira la cámara", voltou: "🚗 De vuelta al coche", carregando: "Cargando Solara 3D…", aPe: "a pie", estacionando: "🅿️ Aparcando…" } };
  function t(k) { return (TX[R.lang] || TX.pt)[k]; }
  var P = R.pe = { on: false, p: null, h: 0, v: 0, camH: 0, L: null, estado: "nada", colisao: true, coleira: 25, camD: 4.6, anim: null, carro: null, erro: null, dist: 0, PERTO: 8 };
  /* chão sob ela: o último valor bom (o relevo às vezes chega atrasado e devolve null: antes ela afundava para 0 m), suavizado */
  function chao(p) { try { var e = R.map.queryTerrainElevation([p[1], p[0]]); if (e != null && isFinite(e)) { P.elOk = e; return e; } } catch (x) {} return P.elOk != null ? P.elOk : 0; }
  /* t155u: colisão pelo índice do mundo (mundo.js: prédios/água por pedaço z14, feito uma vez no worker). Ela desliza pela parede,
     não entra na água e fica numa coleira de ~25 m de alguma rua/calçada (se já estava longe, pode voltar mas não se afastar mais). */
  var W = R.mundo;
  function livre(q) { return !W.solido(q); }
  function foraDaRua(q) { var v = W.via(q, 60, "pe"); return v ? Math.max(0, v.d - v.hw) : 99; }
  function aceitar(p, q) {
    if (!livre(q)) return false;
    if (P.coleira) { var f1 = foraDaRua(q); if (f1 > P.coleira) { var f0 = foraDaRua(p); if (f1 > f0 + 0.01) { P.longeRua = true; return false; } } }
    return true;
  }
  function mover(p, rumo, m) {
    var q = R.destino(p, rumo, m);
    if (!P.colisao || !W || !W.pronto(p)) { P.bateu = false; return q; }
    if (W.solido(p)) { P.bateu = false; return W.empurrar(q, 0.35); } /* nasceu dentro (dado velho): sai pelo lado mais perto */
    var q1 = W.empurrar(q, 0.35); P.longeRua = false;
    if (aceitar(p, q1)) { P.bateu = q1 !== q; return q1; }
    for (var d = 30; d <= 90; d += 30) for (var sg = -1; sg <= 1; sg += 2) { var q2 = W.empurrar(R.destino(p, rumo + sg * d, m * Math.cos(d * R.RAD)), 0.35); if (aceitar(p, q2)) { P.bateu = true; return q2; } }
    P.bateu = true; return p;
  }
  /* câmera: não atravessa prédio (encurta até antes da parede, mín. 1,3 m) */
  function camLivre(p, b, atras) {
    if (!P.colisao || !W || !W.pronto(p)) return atras;
    for (var d = 1.3; d <= atras + 0.01; d += 0.6) if (W.solido(R.destino(p, b + 180, d), { agua: false })) return Math.max(1.3, d - 0.3 - 0.3);
    return atras;
  }
  function carregar() {
    if (P.estado !== "nada") return; P.estado = "carregando";
    var v = (D.querySelector('script[src*="js/pe.js"]') || {}).src || ""; v = v.indexOf("?") >= 0 ? v.slice(v.indexOf("?")) : "";
    import(new URL("js/lara3d.js", D.baseURI).href + v).then(function (m) { return m.criar(R.map); }).then(function (L) {
      P.L = L; P.estado = "pronto"; try { R.map.addLayer(L.layer); } catch (e) { P.erro = String(e && e.message); }
      L.visivel = P.on; atualizar();
    }).catch(function (e) { P.estado = "falhou"; P.erro = String(e && e.message || e); console.warn("Solara 3D:", P.erro); atualizar(); });
  }
  function atualizar() {
    D.body.classList.toggle("ape", P.on);
    var img = R.$("pe-img"); if (img) img.hidden = !(P.on && P.estado !== "pronto");
    if (P.L) P.L.visivel = P.on;
    var s = R.$("hc-sair"); if (s) { s.querySelector("b").textContent = t("sair"); s.setAttribute("aria-label", t("sair")); }
  }
  P.sair = function () {
    if (P.on || J.modo !== "carro" || !J.mapaPronto || P.anim) return false;
    if (Math.abs(K.v) > 1 && !P.querSair) { P.querSair = true; P.vFreio = Math.abs(K.v); P.sinal = K.v < 0 ? -1 : 1; R.toast(t("estacionando"), 1800); return true; } /* t155u: freia e encosta à direita antes de sair */
    P.querSair = false; K.v = 0; K.vl = 0; P.carro = { p: K.p.slice(), h: K.h };
    var lado = K.h + 90, porta = R.destino(K.p, lado, 1.7);
    if (W && W.pronto(K.p)) { /* porta do lado da calçada (direita); se for parede/água, a outra; senão empurra para fora */
      var ok = function (q) { return !W.solido(q) && !W.solido(R.destino(K.p, R.rumo(K.p, q), 1.0)); };
      if (!ok(porta)) { var pe2 = R.destino(K.p, K.h - 90, 1.7); if (ok(pe2)) { porta = pe2; lado = K.h - 90; } else porta = W.empurrar(porta, 0.4); }
    }
    P.p = K.p.slice(); P.h = R.norm(lado); P.v = 0; P.camH = J.camH != null ? J.camH : K.h;
    P.anim = { t0: performance.now(), de: K.p.slice(), para: porta, dur: 700, fim: function () { P.h = R.norm(lado + (R.rel(lado, K.h) > 0 ? 30 : -30)); } };
    P.on = true; carregar(); atualizar(); R.toast(t("saiu"), 4200); if (R.evento) try { R.evento("pe_sair"); } catch (e) {}
    return true;
  };
  /* t155u: chamado pelo laço depois do carro andar: freia a 9 m/s², encosta 2,5 m à direita se der, e sai */
  P.frear = function (dt) {
    if (!P.querSair) return; if (J.modo !== "carro" || P.on) { P.querSair = false; return; }
    P.vFreio = Math.max(0, P.vFreio - 9 * dt); K.v = P.vFreio * P.sinal; if (K.vl) K.vl *= Math.max(0, 1 - dt * 6);
    if (P.vFreio > 0.4) return;
    K.v = 0;
    if (W && W.pronto(K.p)) { var v = W.via(K.p, 20, "carro"), alvo = R.destino(K.p, K.h + 90, 2.5);
      if (v && v.d < v.hw + 1 && !W.solido(alvo) && !W.solido(R.destino(alvo, K.h, 2.2)) && !W.solido(R.destino(alvo, K.h + 180, 2.2))) { K.p = alvo; P.encostou = true; } else P.encostou = false; }
    P.querSair = false; P.vFreio = 0; P.sair();
  };
  P.entrar = function (forcar) {
    if (!P.on) return false;
    if (!forcar && P.dist > P.PERTO) { R.toast(t("longe") + " (" + Math.round(P.dist) + " m)", 2200); return false; }
    var fim = function () { if (P.carro) { K.p = P.carro.p.slice(); K.h = P.carro.h; K.v = 0; if (!K.manual) try { K.comecar(P.carro.p, P.carro.h, null, true); } catch (e) {} } P.on = false; P.anim = null; P.v = 0; R.ctl.olhar.ativo = false; atualizar(); J.camH = P.carro ? P.carro.h : J.camH; if (!forcar) R.toast(t("voltou"), 1500); };
    if (forcar) { fim(); return true; }
    var porta = R.destino(P.carro.p, P.carro.h - 90, 1.2);
    P.anim = { t0: performance.now(), de: P.p.slice(), para: porta, dur: 500, fim: fim };
    return true;
  };
  /* um quadro a pé (chamado pelo laço do jogo no lugar do carro) */
  P.tick = function (dt, e, tt) {
    var m = R.map; if (!m || !P.carro) return;
    if (P.anim) {
      var a = P.anim, k = Math.min(1, (performance.now() - a.t0) / a.dur); P.p = [a.de[0] + (a.para[0] - a.de[0]) * k, a.de[1] + (a.para[1] - a.de[1]) * k]; P.v = R.dist(a.de, a.para) / (a.dur / 1000);
      if (R.dist(a.de, a.para) > 0.3) P.h = R.lerpAng(P.h, R.rumo(a.de, a.para), Math.min(1, dt * 8));
      if (k >= 1) { P.anim = null; P.v = 0; a.fim(); if (!P.on) return; }
    } else {
      var ex = R.clamp(e.x, -1, 1), ey = R.clamp(e.y, -1, 1), alvo = ey > 0 ? ey * (ey > 0.85 ? 4.4 : 1.7) : ey * 1.0;
      P.v += (alvo - P.v) * Math.min(1, dt * 5); if (Math.abs(P.v) < 0.02 && !ey) P.v = 0;
      P.h = R.norm(P.h + ex * (Math.abs(P.v) > 2.5 ? 85 : 120) * dt);
      if (P.v) { var pa = P.p; P.p = mover(P.p, P.v < 0 ? P.h + 180 : P.h, Math.abs(P.v) * dt); if (P.bateu && R.dist(pa, P.p) < Math.abs(P.v) * dt * 0.3) P.v *= 0.6; }
    }
    if (!isFinite(P.p[0]) || !isFinite(P.p[1])) P.p = P.carro.p.slice();
    P.dist = R.dist(P.p, P.carro.p);
    /* câmera em 3ª pessoa atrás dela (o 👀 gira em volta) */
    var o = R.ctl.olhar, L = J.olhar, ty = o.ativo ? o.x * 150 : 0, tp = o.ativo ? o.y * 25 : 0, kk = Math.min(1, dt * (o.ativo ? 7 : 3.5));
    L.yaw += (ty - L.yaw) * kk; L.pit += (tp - L.pit) * kk;
    P.camH = R.lerpAng(P.camH, P.h, Math.min(1, dt * (Math.abs(P.v) > 0.1 ? 2.4 : 0.8)));
    var b = R.norm(P.camH + L.yaw), el0 = chao(P.p), el = P.alt == null ? el0 : P.alt + (el0 - P.alt) * Math.min(1, dt * 8); P.alt = el; var atras = camLivre(P.p, b, 4.6 + Math.min(1.5, Math.abs(P.v) * 0.3)); P.camD += (atras - P.camD) * Math.min(1, dt * (atras < P.camD ? 12 : 2)); atras = P.camD; /* t155u: mola (chega rápido, volta devagar) */
    var de = R.destino(P.p, b + 180, atras), ate = R.destino(P.p, b, 4), aDe = Math.max(el, chao(de)) + 2.2, aAte = el + 0.9 + Math.tan(L.pit * R.RAD) * (atras + 4);
    if (Math.abs(m.getVerticalFieldOfView() - 55) > 0.1) m.setVerticalFieldOfView(55);
    if (m.getMaxPitch() < 85) m.setMaxPitch(85);
    try { var c = m.calculateCameraOptionsFromTo(new maplibregl.LngLat(de[1], de[0]), aDe, new maplibregl.LngLat(ate[1], ate[0]), aAte); if (c.pitch > 80) c.pitch = 80; c.roll = 0; c.padding = { top: 0, bottom: 0, left: 0, right: 0 }; m.jumpTo(c); } catch (x) {}
    if (P.L) P.L.pose(P.p, el, P.h, P.anim ? 1.2 : P.v, tt); else posImg(P.p, b);
    carroParado(b, de);
    var bt = R.$("pe-entrar"), perto = P.dist <= P.PERTO;
    if (bt && bt._p !== perto) { bt._p = perto; bt.classList.toggle("longe", !perto); }
    if (bt) { var lb = perto ? t("entrar") : Math.round(P.dist) + " m"; if (bt._l !== lb) { bt._l = lb; bt.querySelector("b").textContent = lb; } }
    var rua = R.$("hc-rua"), rt = "🚶 Solara · " + t("aPe") + " · " + R.dirNome(P.h); if (rua && rua.textContent !== rt) rua.textContent = rt;
  };
  /* enquanto o 3D carrega: a imagem da Solara no lugar dela */
  function posImg(p, b) {
    var img = R.$("pe-img"); if (!img || img.hidden) return; var m = R.map, pc = m.project([p[1], p[0]]), up = R.destino(p, b + 90, 0.35), pl = m.project([up[1], up[0]]);
    var w = R.clamp(Math.hypot(pl.x - pc.x, pl.y - pc.y) * 2, 24, 260); img.style.width = w.toFixed(0) + "px"; img.style.transform = "translate(" + (pc.x - w / 2).toFixed(1) + "px," + (pc.y - w * 2.1).toFixed(1) + "px)";
  }
  /* o carro estacionado continua no mapa (imagem do carro, do tamanho certo, quando está na frente da câmera) */
  function carroParado(b, de) {
    var img = R.$("carro-img"), m = R.map; if (!img) return; var C = P.carro, rel = Math.abs(R.rel(R.rumo(de, C.p), b)), d = R.dist(de, C.p);
    if (rel > 70 || d > 160 || d < 1.5) { if (!img.hidden) img.hidden = true; return; }
    var pc = m.project([C.p[1], C.p[0]]), lado = R.destino(C.p, b + 90, 0.9), pl = m.project([lado[1], lado[0]]);
    var w = R.clamp(Math.hypot(pl.x - pc.x, pl.y - pc.y) * 2.25, 12, 520), giro = R.clamp(R.rel(C.h, b), -60, 60);
    img.hidden = false; img.style.width = w.toFixed(0) + "px";
    img.style.transform = "translate(" + (pc.x - w / 2).toFixed(1) + "px," + (pc.y - w * 0.96 * 0.78).toFixed(1) + "px) rotate(" + (giro * 0.08).toFixed(1) + "deg) scaleX(" + (1 - Math.abs(giro) / 220).toFixed(3) + ")";
  }
  R.$("hc-sair").addEventListener("click", function () { P.sair(); });
  var brc = R.$("hc-recolocar"); if (brc) { brc.querySelector("b").textContent = R.t("recolocar").split(" ").pop(); brc.setAttribute("aria-label", R.t("recolocar")); brc.addEventListener("click", function () { K.recolocar(); }); }
  R.$("pe-entrar").addEventListener("click", function () { P.entrar(false); });
  atualizar();
})();
