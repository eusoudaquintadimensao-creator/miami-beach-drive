/* Solara Rota 5D · GPS de verdade (t204u): origem (padrão: onde você está) e destino (busca), rota OSRM com setas de manobra,
   instruções faladas curva a curva em PT/EN/ES e recálculo ao sair da rota. No avião/heli: curso direto (linha, bússola, MFD e AP NAV). */
(function () {
  "use strict";
  var R = window.Rota, D = document, W = window;
  var OSRM = "https://router.project-osrm.org", FOOT = "https://routing.openstreetmap.de/routed-foot";
  var G = R.gps = { on: false, dest: null, orig: null, passos: [], coords: [], i: 0, falou: {}, fora: 0, tRecalc: 0, marcadores: [] };
  function J() { return R.jogo; } function K() { return R.carro; } function A() { return R.aviao; }
  function aPe() { return J().modo === "carro" && R.pe && R.pe.on && R.pe.p; }
  function aqui() { return aPe() || (J().modo === "carro" ? K().p : A().p); } /* t154u: a pé, o GPS segue a Solara (rota pelas ruas) */
  function noAr() { return J().modo !== "carro"; }

  /* ---------- frases das manobras (OSRM steps) ---------- */
  var FR = {
    pt: { left: "vire à esquerda", right: "vire à direita", "slight left": "mantenha-se à esquerda", "slight right": "mantenha-se à direita", "sharp left": "vire fechado à esquerda", "sharp right": "vire fechado à direita", straight: "siga em frente", uturn: "faça o retorno",
      rot: "na rotatória, pegue a {n}ª saída", chegar: "Você chegou ao destino: {d}.", em: "Em {m}, {a}", agora: "Agora, {a}", na: " na {r}", rec: "Recalculando a rota…", partida: "Rota para {d}: {km}, cerca de {min} min. {a}", direto: "Curso direto para {d}: rumo {r}°, {km}." },
    en: { left: "turn left", right: "turn right", "slight left": "keep left", "slight right": "keep right", "sharp left": "turn sharp left", "sharp right": "turn sharp right", straight: "continue straight", uturn: "make a U-turn",
      rot: "at the roundabout, take exit {n}", chegar: "You have arrived: {d}.", em: "In {m}, {a}", agora: "Now, {a}", na: " onto {r}", rec: "Recalculating…", partida: "Route to {d}: {km}, about {min} min. {a}", direto: "Direct course to {d}: heading {r}°, {km}." },
    es: { left: "gira a la izquierda", right: "gira a la derecha", "slight left": "mantente a la izquierda", "slight right": "mantente a la derecha", "sharp left": "gira cerrado a la izquierda", "sharp right": "gira cerrado a la derecha", straight: "sigue recto", uturn: "da la vuelta",
      rot: "en la rotonda, toma la {n}ª salida", chegar: "Has llegado: {d}.", em: "En {m}, {a}", agora: "Ahora, {a}", na: " por {r}", rec: "Recalculando…", partida: "Ruta a {d}: {km}, unos {min} min. {a}", direto: "Rumbo directo a {d}: {r}°, {km}." }
  };
  function f(k, o) { var s = (FR[R.lang] || FR.pt)[k] || FR.pt[k] || k; Object.keys(o || {}).forEach(function (x) { s = s.replace("{" + x + "}", o[x]); }); return s; }
  function acao(st) {
    var m = st.maneuver || {}, mod = m.modifier || "straight", t = m.type;
    var a = (t === "roundabout" || t === "rotary" || t === "roundabout turn") && m.exit ? f("rot", { n: m.exit }) : f(mod in (FR[R.lang] || FR.pt) ? mod : "straight");
    if (st.name && t !== "arrive") a += f("na", { r: st.name });
    return a;
  }
  function seta(st) {
    var m = st.maneuver || {}, mod = m.modifier || "straight", t = m.type;
    if (t === "arrive") return "🏁"; if (t === "roundabout" || t === "rotary") return "⟳";
    return { left: "↰", right: "↱", "slight left": "↖", "slight right": "↗", "sharp left": "↰", "sharp right": "↱", uturn: "⟲", straight: "↑" }[mod] || "↑";
  }
  function km(m) { return R.t ? (m < 1000 ? Math.round(m / 10) * 10 + " m" : (m / 1000).toFixed(m < 10000 ? 1 : 0).replace(".", R.lang === "en" ? "." : ",") + " km") : m; }

  /* ---------- mapa: linha da rota e setas ---------- */
  function linha(coords) {
    var m = R.map; if (!m) return;
    var data = { type: "Feature", geometry: { type: "LineString", coordinates: coords.map(function (c) { return [c[1], c[0]]; }) } };
    if (!m.getSource("gps-rota")) {
      m.addSource("gps-rota", { type: "geojson", data: data });
      var antes = m.getLayer("afrente-l") ? "afrente-l" : undefined;
      m.addLayer({ id: "gps-rota-borda", type: "line", source: "gps-rota", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#1b1440", "line-width": ["interpolate", ["linear"], ["zoom"], 10, 5, 16, 12, 20, 26], "line-opacity": 0.75 } }, antes);
      m.addLayer({ id: "gps-rota-l", type: "line", source: "gps-rota", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#5fb8ff", "line-width": ["interpolate", ["linear"], ["zoom"], 10, 3, 16, 7, 20, 16] } }, antes);
      if (J().linhasRua) J().linhasRua();
    } else m.getSource("gps-rota").setData(data);
  }
  function limparMarcadores() { G.marcadores.forEach(function (mk) { mk.remove(); }); G.marcadores = []; }
  function setas() {
    limparMarcadores(); if (noAr() || !R.map) return;
    for (var j = G.i; j < Math.min(G.passos.length, G.i + 4); j++) {
      var st = G.passos[j], m = st.maneuver; if (!m || m.type === "depart") continue;
      var e = R.el("div", "gps-seta"); e.textContent = m.type === "arrive" ? "🏁" : "➤";
      var mk = new maplibregl.Marker({ element: e, rotationAlignment: "map", pitchAlignment: "map" }); mk._updateOpacity = function () {}; /* t149u: sem sondagem de profundidade (readPixels) */ mk.setLngLat(m.location).setRotation((m.bearing_after || 0) - 90).addTo(R.map);
      G.marcadores.push(mk);
    }
  }
  function apagarMapa() { var m = R.map; limparMarcadores(); if (!m) return; ["gps-rota-l", "gps-rota-borda"].forEach(function (id) { if (m.getLayer(id)) m.removeLayer(id); }); if (m.getSource("gps-rota")) m.removeSource("gps-rota"); }

  /* ---------- rota ---------- */
  G.calcular = function (falarInicio) {
    if (!G.dest) return Promise.resolve(false);
    var o = aqui();
    if (noAr()) { /* curso direto */
      G.passos = []; G.coords = [o.slice(), G.dest.p.slice()]; G.i = 0; linha(G.coords); limparMarcadores();
      if (falarInicio) R.narra.mostrar(f("direto", { d: G.dest.nome, r: String(Math.round(R.rumo(o, G.dest.p))).padStart(3, "0"), km: km(R.dist(o, G.dest.p)) }), true);
      banner(); return Promise.resolve(true);
    }
    G.tRecalc = Date.now();
    /* t206u: a rota sai no rumo do carro (bearings) e não começa com retorno: se a OSRM pedir meia-volta logo no início,
       tenta de novo partindo de um ponto mais à frente na rua atual (o carro chega lá sozinho) */
    var k = K(), tent = [{ o: o, b: k.h }], T = k.T;
    if (aPe()) tent = [{ o: o, b: null }], T = null; /* a pé: parte de onde ela está, sem rumo do carro */
    if (aPe()) { /* nada */ } else if (T && T.len) { var s2 = Math.min(T.len, (k.s || 0) + 140), pa = k.ponto(T, Math.max(0, s2 - 8)), pb = k.ponto(T, s2); tent.push({ o: pb, b: R.dist(pa, pb) > 1 ? R.rumo(pa, pb) : k.h, frente: true }); }
    else tent.push({ o: R.destino(o, k.h, 140), b: k.h, frente: true });
    if (!aPe()) tent.push({ o: o, b: null });
    var dp = G.dest.p, guarda = null;
    var pe = !!aPe();
    function pedir(t, srv) { /* t155u: a pé usa o perfil de pedestre (routing.openstreetmap.de/routed-foot); se falhar, o de carro. 1 pedido/s por servidor */
      srv = srv || (pe ? FOOT : OSRM); var w = K().vez ? K().vez(srv) : 0;
      return new Promise(function (ok) { setTimeout(ok, w); }).then(function () { return pedir0(t, srv); }).then(function (d) { if ((!d || d.code !== "Ok") && srv === FOOT) return pedir(t, OSRM); if (d) G.perfil = srv === FOOT ? "pe" : "carro"; return d; });
    }
    function pedir0(t, srv) {
      var url = srv + "/route/v1/driving/" + t.o[1].toFixed(6) + "," + t.o[0].toFixed(6) + ";" + dp[1].toFixed(6) + "," + dp[0].toFixed(6) + "?overview=full&geometries=geojson&steps=true&continue_straight=true" + (t.b != null ? "&bearings=" + Math.round(R.norm(t.b)) + ",60;&radiuses=40;unlimited" : "");
      return fetch(url, { credentials: "omit" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    }
    function comecaRetorno(rt) {
      var ac = 0, st = []; rt.legs.forEach(function (l) { st = st.concat(l.steps); });
      for (var j = 0; j < st.length; j++) { var m = st[j].maneuver || {}; if (m.type === "depart") { ac += st[j].distance; continue; } return /uturn/.test(m.modifier || "") && ac < 600; }
      return false;
    }
    function tentar(i) {
      var t = tent[i]; if (!t) return Promise.resolve(guarda);
      return pedir(t).then(function (d) {
        if (!d || d.code !== "Ok" || !d.routes || !d.routes.length) return tentar(i + 1);
        var r = { rt: d.routes[0], t: t }; if (!guarda) guarda = r;
        return comecaRetorno(r.rt) ? tentar(i + 1) : r;
      });
    }
    return tentar(0).then(function (r) {
      if (!r) { R.toast(R.t("gpsSemRota"), 3000); return false; }
      var rt = r.rt; G.semRetorno = !comecaRetorno(rt);
      G.coords = rt.geometry.coordinates.map(function (c) { return [c[1], c[0]]; });
      if (r.t.frente) G.coords.unshift(o.slice());
      G.passos = []; rt.legs.forEach(function (l) { l.steps.forEach(function (s) { G.passos.push(s); }); });
      G.i = 0; while (G.i < G.passos.length - 1 && G.passos[G.i].maneuver.type === "depart") G.i++;
      G.falou = {}; G.fora = 0; G.distTotal = rt.distance; G.durTotal = rt.duration;
      linha(G.coords); setas(); banner(); G.tRecalc = Date.now(); if (!aPe() && K().rotaMudou) K().rotaMudou();
      if (falarInicio) R.narra.mostrar(f("partida", { d: G.dest.nome, km: km(rt.distance), min: Math.max(1, Math.round(rt.duration / 60)), a: G.passos[G.i] ? capital(acao(G.passos[G.i])) + "." : "" }), true);
      return true;
    }).catch(function () { R.toast(R.t("gpsSemRota"), 3000); return false; });
  };
  function capital(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  G.iniciar = function (dest, orig) {
    G.dest = dest; G.on = true; G.orig = orig || null;
    var vai = Promise.resolve();
    if (orig && aPe()) orig = null; /* a pé não teletransporta: parte de onde está */
    if (orig) { /* outra origem: leva o veículo até lá */
      if (J().modo === "carro") vai = K().comecar(orig.p, K().h, 5000); else { A().p = orig.p.slice(); }
    }
    R.$("bus-gps").classList.add("on"); D.body.classList.add("gps-on");
    return vai.then(function () { return G.calcular(true); });
  };
  G.parar = function () {
    G.on = false; G.dest = null; G.passos = []; G.coords = []; apagarMapa();
    R.$("gps-ban").hidden = true; R.$("bus-gps").classList.remove("on"); D.body.classList.remove("gps-on");
  };
  /* carro: na esquina da próxima manobra, que saída pegar (rumo depois da manobra) */
  G.saidaB = function (p) {
    if (!G.on || noAr()) return null;
    for (var j = Math.max(0, G.i - 1); j < Math.min(G.passos.length, G.i + 4); j++) {
      var m = G.passos[j].maneuver; if (!m || m.type === "depart" || m.type === "arrive") continue;
      var q = [m.location[1], m.location[0]]; if (R.dist(p, q) < 40) return m.bearing_after;
    }
    return null;
  };
  function distRota(p) { /* distância até a linha da rota (perto do trecho atual) */
    var c = G.coords, best = 1e9; if (c.length < 2) return 0;
    for (var j = 0; j < c.length - 1; j++) {
      var a = c[j], b = c[j + 1], cos = Math.cos(p[0] * Math.PI / 180), ax = (a[1] - p[1]) * cos, ay = a[0] - p[0], bx = (b[1] - p[1]) * cos, by = b[0] - p[0];
      var dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, t = l2 ? R.clamp(-(ax * dx + ay * dy) / l2, 0, 1) : 0, x = ax + t * dx, y = ay + t * dy;
      var d = Math.sqrt(x * x + y * y) * 111320; if (d < best) best = d;
    }
    return best;
  }
  function banner() {
    var b = R.$("gps-ban"); if (!G.on) { b.hidden = true; return; }
    b.hidden = false; var p = aqui();
    if (noAr()) {
      var dd = R.dist(p, G.dest.p), rb = Math.round(R.rumo(p, G.dest.p)), v = Math.max(A().V, 1);
      R.$("gps-seta").textContent = "✈"; R.$("gps-seta").style.transform = "rotate(" + (R.rel(rb, A().h) - 45) + "deg)";
      R.$("gps-dist").textContent = km(dd); R.$("gps-txt").textContent = G.dest.nome + " · " + String(rb).padStart(3, "0") + "°";
      R.$("gps-resto").textContent = "ETA " + Math.max(1, Math.round(dd / v / 60)) + " min"; return;
    }
    R.$("gps-seta").style.transform = "";
    var st = G.passos[G.i]; if (!st) return;
    var q = [st.maneuver.location[1], st.maneuver.location[0]], d = R.dist(p, q);
    R.$("gps-seta").textContent = seta(st); R.$("gps-dist").textContent = km(d); R.$("gps-txt").textContent = capital(st.maneuver.type === "arrive" ? G.dest.nome : acao(st));
    var resto = d; for (var j = G.i + 1; j < G.passos.length; j++) resto += G.passos[j].distance;
    R.$("gps-resto").textContent = km(resto);
  }
  /* chamado pelo laço ~4x por segundo */
  G.tick = function () {
    if (!G.on || !G.dest) return;
    var p = aqui();
    if (noAr()) {
      G.coords = [p.slice(), G.dest.p.slice()]; linha(G.coords);
      var ap = A().ap; if (ap.hdg && G.nav !== false) ap.hdgAlvo = R.rumo(p, G.dest.p); /* AP NAV: segue o curso */
      if (R.dist(p, G.dest.p) < 1200 && !G.falou.cheg) { G.falou.cheg = 1; R.narra.mostrar(f("chegar", { d: G.dest.nome }), true); }
      banner(); return;
    }
    if (!G.passos.length) { banner(); return; }
    var st = G.passos[G.i], q = [st.maneuver.location[1], st.maneuver.location[0]], d = R.dist(p, q);
    if (st.maneuver.type === "arrive" && d < 35) { R.narra.mostrar(f("chegar", { d: G.dest.nome }), true); G.parar(); return; }
    var k = G.i + ":";
    if (d < 260 && d > 90 && !G.falou[k + "l"]) { G.falou[k + "l"] = 1; R.narra.mostrar(f("em", { m: km(Math.round(d / 50) * 50), a: acao(st) }) + ".", true); }
    if (d < 45 && !G.falou[k + "p"]) { G.falou[k + "p"] = 1; R.narra.mostrar(st.maneuver.type === "arrive" ? f("chegar", { d: G.dest.nome }) : capital(f("agora", { a: acao(st) })) + ".", true); }
    if (d < 18 || (d < 40 && G.ultD != null && d > G.ultD + 3)) { if (G.i < G.passos.length - 1) { G.i++; setas(); } G.ultD = null; } else G.ultD = d;
    /* fora da rota: recalcula (no máximo a cada 8 s) */
    if (distRota(p) > 55) G.fora++; else G.fora = 0;
    if (G.fora >= 6 && Date.now() - G.tRecalc > 8000) { G.fora = 0; R.narra.mostrar(f("rec"), true); G.calcular(false); }
    banner();
  };
  /* ---------- painel ---------- */
  var esc = { orig: null, dest: null };
  function buscar(qid, resId, quando) {
    var q = R.$(qid).value.trim(); if (q.length < 2) return;
    var box = R.$(resId); box.hidden = false; box.textContent = "…";
    var p = aqui();
    fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=" + R.bcp + "&q=" + encodeURIComponent(q) + "&viewbox=" + (p[1] - 1.5) + "," + (p[0] + 1.5) + "," + (p[1] + 1.5) + "," + (p[0] - 1.5), { credentials: "omit" })
      .then(function (r) { return r.ok ? r.json() : []; }).then(function (lst) {
        box.textContent = "";
        if (!lst || !lst.length) { box.textContent = R.t("gpsNada"); return; }
        lst.forEach(function (it) {
          var b = R.el("button", "gps-r"); b.type = "button"; var nome = (it.name || it.display_name.split(",")[0]);
          b.appendChild(R.el("b", null, nome)); b.appendChild(R.el("small", null, it.display_name.split(",").slice(1, 3).join(",")));
          b.addEventListener("click", function () { quando({ nome: nome, p: [+it.lat, +it.lon] }); box.hidden = true; R.$(qid).value = nome; resumo(); });
          box.appendChild(b);
        });
      }).catch(function () { box.textContent = R.t("gpsNada"); });
  }
  function resumo() {
    R.$("gps-esc").textContent = (esc.orig ? esc.orig.nome : R.t("gpsAqui")) + " → " + (esc.dest ? esc.dest.nome : "…");
    R.$("gps-ir").disabled = !esc.dest; R.$("gps-o-aqui").classList.toggle("on", !esc.orig);
  }
  G.abrir = function () { R.$("gps").hidden = false; R.$("gps-parar").hidden = !G.on; resumo(); setTimeout(function () { R.$("gps-dq").focus(); }, 60); };
  G.fechar = function () { R.$("gps").hidden = true; };
  G.ligar = function () {
    R.$("bus-gps").addEventListener("click", function () { if (R.$("gps").hidden) G.abrir(); else G.fechar(); });
    R.$("gps-x").addEventListener("click", G.fechar);
    R.$("gps-o-aqui").addEventListener("click", function () { esc.orig = null; R.$("gps-oq").value = ""; resumo(); });
    R.$("gps-obusca").addEventListener("click", function () { buscar("gps-oq", "gps-ores", function (l) { esc.orig = l; }); });
    R.$("gps-dbusca").addEventListener("click", function () { buscar("gps-dq", "gps-dres", function (l) { esc.dest = l; }); });
    R.$("gps-oq").addEventListener("keydown", function (e) { if (e.key === "Enter") R.$("gps-obusca").click(); });
    R.$("gps-dq").addEventListener("keydown", function (e) { if (e.key === "Enter") R.$("gps-dbusca").click(); });
    R.$("gps-ir").addEventListener("click", function () { if (!esc.dest) return; G.fechar(); G.iniciar(esc.dest, esc.orig); esc.orig = null; });
    R.$("gps-parar").addEventListener("click", function () { G.parar(); G.fechar(); });
    resumo();
  };
  G.escolher = function (l, o) { esc.dest = l; esc.orig = o || null; resumo(); }; /* para os testes */
})();
