/* Solara Rota 5D · principal: mapa 3D (MapLibre), modos carro/avião, câmera, laço do jogo, menu, offline, passaporte. */
(function () {
  "use strict";
  var R = window.Rota, D = document, W = window, K = R.carro, A = R.aviao, N = R.narra, ctl = R.ctl;
  var J = R.jogo = { modo: "carro", rodando: false, ultT: 0, tSalvar: 0, tLinha: 0, camH: 0, camHa: 0, pausaCam: false };
  var LUGARES = [
    { n: "Rio de Janeiro · Copacabana", p: [-22.9711, -43.1823], h: 40, ap: [-22.9105, -43.1631] },
    { n: "São Paulo · Av. Paulista", p: [-23.5614, -46.6559], h: 310, ap: [-23.6261, -46.6564] },
    { n: "Londrina", p: [-23.3105, -51.1628], h: 90, ap: [-23.3336, -51.1301] },
    { n: "Brasília · Esplanada", p: [-15.7975, -47.8640], h: 290, ap: [-15.8697, -47.9208] },
    { n: "Salvador · Barra", p: [-13.0092, -38.5330], h: 60, ap: [-12.9086, -38.3225] },
    { n: "Miami Beach", p: [25.7907, -80.1300], h: 0, ap: [25.7959, -80.2870] },
    { n: "Nova York · Times Square", p: [40.7580, -73.9855], h: 30, ap: [40.7769, -73.8740] },
    { n: "Lisboa · Baixa", p: [38.7107, -9.1366], h: 0, ap: [38.7742, -9.1342] }
  ];
  R.LUGARES = LUGARES;
  /* aeroportos da abertura: ref do aeródromo (a pista e os portões vêm do próprio mapa) */
  var AEROS = [
    { c: "MIA", n: "Miami", p: [25.7959, -80.2870] }, { c: "GIG", n: "Rio · Galeão", p: [-22.8090, -43.2506] }, { c: "SDU", n: "Rio · Santos Dumont", p: [-22.9105, -43.1631] },
    { c: "GRU", n: "São Paulo · Guarulhos", p: [-23.4356, -46.4731] }, { c: "CGH", n: "São Paulo · Congonhas", p: [-23.6261, -46.6564] }, { c: "JFK", n: "Nova York · JFK", p: [40.6413, -73.7781] },
    { c: "LAX", n: "Los Angeles", p: [33.9416, -118.4085] }, { c: "HND", n: "Tóquio · Haneda", p: [35.5494, 139.7798] }, { c: "DXB", n: "Dubai", p: [25.2532, 55.3657] }, { c: "LHR", n: "Londres · Heathrow", p: [51.4700, -0.4543] }
  ];
  R.AEROS = AEROS;
  /* celular fraco: menos pixels e menos cache (evita travar e o mapa piscar) */
  J.fraco = (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 4) <= 3;
  J.pixelRatio = function () { var d = W.devicePixelRatio || 1; return J.fraco ? Math.min(d, 1.25) : Math.min(d, 1.75); };
  if (W.maplibregl && maplibregl.setMaxParallelImageRequests) maplibregl.setMaxParallelImageRequests(J.fraco ? 8 : 12);
  function q() { var Q = R.salvo.qual || (R.salvo.qual = { sat: true, relevo: true, predios: true }); if (!Q.nit || !Q.nitV2) { Q.nit = "alta"; Q.nitV2 = 1; } /* t204u: "ultra" automático (4x mais pedaços) fazia o mapa piscar nos celulares; agora só se o jogador escolher */ if (!Q.luz) Q.luz = "auto"; return Q; }

  /* ---------- textos ---------- */
  function textos() {
    D.documentElement.lang = R.bcp; D.body.className = "rota-" + R.lang;
    D.querySelectorAll("[data-t]").forEach(function (e) { e.textContent = R.t(e.getAttribute("data-t")); });
    var sel = R.$("ab-lugar"); sel.textContent = "";
    var o0 = R.el("option", null, R.t("minhaLoc")); o0.value = "gps"; sel.appendChild(o0);
    if (R.salvo.pos) { var oc = R.el("option", null, "↺ " + (R.salvo.posNome || "…")); oc.value = "salvo"; sel.appendChild(oc); }
    LUGARES.forEach(function (l, i) { var o = R.el("option", null, l.n); o.value = String(i); sel.appendChild(o); });
    var o1 = R.el("option", null, "— " + R.t("cidades") + " —"); o1.value = ""; sel.insertBefore(o1, sel.firstChild);
    R.$("ab-q").setAttribute("placeholder", R.t("buscaPh"));
    R.$("olhar").setAttribute("aria-label", R.t("olharAria")); R.$("ha-dirigir").setAttribute("aria-label", R.t("dirigirAria")); if (R.$("olho-x")) R.$("olho-x").setAttribute("aria-label", R.t("olhoFechar")); if (R.$("hc-olho")) R.$("hc-olho").setAttribute("aria-label", R.t("olhoCarro")); R.$("ha-dirigir").title = R.t("dirigirAria"); R.$("joy2").setAttribute("aria-label", R.t("manAria")); R.$("ha-nitro").setAttribute("aria-label", R.t("nitroAria")); R.$("ha-nitro-t").textContent = R.t("nitro"); ["ha-decolar", "ha-teto", "ha-orbita", "ha-radical"].forEach(function (id, i) { R.$(id).setAttribute("aria-label", R.t("acoesAria")[i]); R.$(id).title = R.t("acoesAria")[i]; });
    var box = R.$("ab-aeros"); box.textContent = "";
    AEROS.forEach(function (a) { var b = R.el("button", "ab-a"); b.type = "button"; b.setAttribute("role", "radio"); b.dataset.ap = a.c; b.id = "ab-ap-" + a.c; b.appendChild(R.el("b", null, a.c)); b.appendChild(D.createTextNode(a.n)); box.appendChild(b); });
    abSync();
  }
  /* ---------- abertura: veículo + lugar (lembra a última escolha, também offline) ---------- */
  J.ini = R.salvo.ini || { v: "carro", lugar: { tipo: "cidade", i: 0 }, pos: "pista" };
  function abLugar() {
    var L = J.ini.lugar || {};
    if (L.tipo === "aero") { var a = AEROS.filter(function (x) { return x.c === L.c; })[0] || AEROS[2]; return { n: a.c + " · " + a.n, p: a.p.slice(), ap: a.p.slice(), aero: a.c, h: 0 }; }
    if (L.tipo === "busca") return { n: L.n, p: L.p.slice(), ap: L.p.slice(), h: 0 };
    if (L.tipo === "salvo" && R.salvo.pos) return { n: "↺ " + (R.salvo.posNome || ""), p: R.salvo.pos.slice(), ap: R.salvo.pos.slice(), h: R.salvo.h || 0, salvo: true };
    if (L.tipo === "gps") return null;
    var c = LUGARES[L.i || 0] || LUGARES[0]; return { n: c.n, p: c.p.slice(), ap: c.ap.slice(), h: c.h };
  }
  function abSync() {
    var I = J.ini, L = I.lugar || {};
    D.querySelectorAll(".ab-v").forEach(function (b) { b.setAttribute("aria-checked", String(b.dataset.v === I.v)); });
    D.querySelectorAll(".ab-a").forEach(function (b) { b.setAttribute("aria-checked", String(L.tipo === "aero" && b.dataset.ap === L.c)); });
    D.querySelectorAll(".ab-p").forEach(function (b) { b.setAttribute("aria-checked", String(b.dataset.p === (I.pos || "pista"))); });
    R.$("ab-pos").hidden = !(L.tipo === "aero" && I.v !== "carro");
    var sel = R.$("ab-lugar"); sel.value = L.tipo === "cidade" ? String(L.i || 0) : L.tipo === "gps" ? "gps" : L.tipo === "salvo" ? "salvo" : "";
    var l = abLugar(), nomeV = R.t({ carro: "vCarro", caca: "vCaca", rapido: "vRapido", jato: "vJato", heli: "vHeli" }[I.v] || "vCarro");
    R.$("ab-esc").textContent = nomeV + " · " + (l ? l.n : R.t("minhaLoc")) + (L.tipo === "aero" && I.v !== "carro" ? " · " + R.t(I.pos === "portao" ? "noPortaoT" : "naPistaT") : "");
  }
  function abGuardar() { R.salvo.ini = J.ini; R.guardar(); abSync(); }
  function abLigar() {
    R.$("ab-veics").addEventListener("click", function (ev) { var b = ev.target.closest(".ab-v"); if (!b) return; J.ini.v = b.dataset.v; abGuardar(); });
    R.$("ab-aeros").addEventListener("click", function (ev) { var b = ev.target.closest(".ab-a"); if (!b) return; J.ini.lugar = { tipo: "aero", c: b.dataset.ap }; abGuardar(); });
    R.$("ab-pos").addEventListener("click", function (ev) { var b = ev.target.closest(".ab-p"); if (!b) return; J.ini.pos = b.dataset.p; abGuardar(); });
    R.$("ab-lugar").addEventListener("change", function () { var v = R.$("ab-lugar").value; if (!v) return; J.ini.lugar = v === "gps" ? { tipo: "gps" } : v === "salvo" ? { tipo: "salvo" } : { tipo: "cidade", i: +v }; abGuardar(); });
    R.$("ab-busca").addEventListener("submit", function (ev) {
      ev.preventDefault(); var q = R.$("ab-q").value.trim(), res = R.$("ab-res"); if (q.length < 2) return;
      res.hidden = false; res.textContent = ""; res.appendChild(R.el("p", "ab-r", "…"));
      fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=" + R.bcp + "&q=" + encodeURIComponent(q), { credentials: "omit" })
        .then(function (r) { return r.ok ? r.json() : []; }).then(function (lista) {
          res.textContent = "";
          if (!lista.length) { res.appendChild(R.el("p", "ab-r", R.t("buscaNada"))); return; }
          lista.forEach(function (x) {
            var nome = String(x.display_name || "").split(",").slice(0, 3).join(",");
            var b = R.el("button", "ab-r", "📍 " + nome); b.type = "button"; b.setAttribute("role", "option");
            b.addEventListener("click", function () { J.ini.lugar = { tipo: "busca", n: nome, p: [+x.lat, +x.lon] }; res.querySelectorAll(".ab-r").forEach(function (o) { o.setAttribute("aria-selected", String(o === b)); }); abGuardar(); });
            res.appendChild(b);
          });
        }).catch(function () { res.textContent = ""; res.appendChild(R.el("p", "ab-r", R.t("semRede"))); });
    });
    R.$("ab-ir").addEventListener("click", function () { comecar(); });
  }

  /* ---------- mapa ---------- */
  /* t149u (avião trava): com o relevo 3D ligado, cada marcador do MapLibre perguntava à GPU "estou atrás de um morro?" (readPixels do buffer de
     profundidade) a cada 100 ms. Isso obriga a GPU a terminar o quadro inteiro antes de seguir e, no celular, vira travadas de segundos.
     Nossos marcadores (carro, sombra do avião, alvo) nunca precisam esconder atrás do relevo: a sondagem é desligada. */
  function semOclusao(mk) { mk._updateOpacity = function () {}; return mk; }
  J.semOclusao = semOclusao;
  /* relevo 3D: o que o jogador escolheu (menu) e o que o jogo aguenta; se o aparelho não consegue desenhar o relevo (poucos quadros por segundo
     mesmo sem prédios), o jogo suspende só o relevo (voo sobre mapa plano) em vez de deixar o avião em câmera lenta/parado */
  function relevoLigado() { return !!q().relevo && !J.relevoSusp; }
  /* prédios 3D: só valem a pena perto do chão; lá em cima (> 1.200 m do solo, histerese até 900 m) não se distinguem e custam o triplo de quadros */
  function prediosPermitidos() { return !(J.semPredios || J.prediosAlto); }
  function criarMapa(p, ini) {
    ini = ini || {}; /* t213u: já nasce com a câmera perto da final (rua: zoom alto e inclinado) → não baixa à toa os pedaços da vista de 15,5 */
    var m = R.map = new maplibregl.Map({
      container: "mapa", style: "estilo.json" + (R.versao ? "?v=" + R.versao : ""), center: [p[1], p[0]], zoom: ini.zoom || 15.5, pitch: ini.pitch || 60, bearing: ini.bearing || 0, maxPitch: 160, maxZoom: 24, interactive: false,
      attributionControl: false, pixelRatio: J.pixelRatio(), fadeDuration: 0, centerClampedToGround: false, maxTileCacheSize: J.fraco ? 260 : 520, cancelPendingTileRequestsWhileZooming: false, refreshExpiredTiles: false
    });
    if (J.fraco && m.setSourceTileLodParams) { try { m.setSourceTileLodParams(3, 2); } catch (e) {} } /* t213u: celular fraco pede menos pedaços longe (horizonte inclinado) */
    var cv = m.getCanvas(); cv.addEventListener("webglcontextlost", function (ev) { ev.preventDefault(); J.ctxPerdido = Date.now(); R.toast(R.t("ctxPerdido"), 3000); });
    cv.addEventListener("webglcontextrestored", function () { try { m.resize(); aplicarQualidade(); m.triggerRepaint(); } catch (x) {} R.toast(R.t("ctxVoltou"), 2000); });
    m.on("load", function () { aplicarQualidade(); J.mapaPronto = true; R.$("ab-status").textContent = ""; });
    m.on("error", function (e) { if (e && e.error && !/aborted|AbortError/i.test(String(e.error.message || e.error))) console.warn("mapa:", e.error && e.error.message); });
    /* carro (vista de cima, deitado no mapa) */
    var ce = R.el("div", "m-carro"); var ci = R.el("img"); ci.src = "img/carro-topo.webp"; ci.alt = ""; ce.appendChild(ci);
    J.mCarro = semOclusao(new maplibregl.Marker({ element: ce, rotationAlignment: "map", pitchAlignment: "map" })).setLngLat([p[1], p[0]]).addTo(m);
    /* sombra do avião no chão */
    var se = R.el("div", "m-sombra");
    J.mSombra = semOclusao(new maplibregl.Marker({ element: se, rotationAlignment: "map", pitchAlignment: "map" })).setLngLat([p[1], p[0]]);
    return m;
  }
  function aplicarQualidade() {
    var m = R.map, Q = q(); if (!m || !m.isStyleLoaded()) return;
    m.getStyle().layers.forEach(function (l) {
      var t = l.metadata && l.metadata.rota; if (!t) return;
      var vis = t === "sat" ? Q.sat : t === "mapa" ? !Q.sat : t === "predios" ? (Q.predios && prediosPermitidos()) : true;
      m.setLayoutProperty(l.id, "visibility", vis ? "visible" : "none");
      if (t === "linha") m.setPaintProperty(l.id, "line-opacity", Q.sat ? 0.45 : 1);
    });
    if (m.getLayer("building-3d")) { m.setPaintProperty("building-3d", "fill-extrusion-color", corPredio(1, Q.sat)); J.corDia = ""; m.setPaintProperty("building-3d", "fill-extrusion-opacity", 0.92); }
    try { m.setPaintProperty("background", "background-color", Q.sat ? "#1d2a22" : "#f8f4f0"); } catch (e) {} /* t205u: o fundo branco aparecia nos buracos de pedaços ainda não carregados */
    nitidez(); luz(true);
    try { if (m.getLayer("sat")) { m.setPaintProperty("sat", "raster-fade-duration", 0); } } catch (e) {}
    /* t213u: o relevo (DEM) entra ~2,5 s depois da 1ª imagem: os primeiros pedidos vão para o satélite à frente */
    if (J.relevoPronto) { try { m.setTerrain(relevoLigado() ? { source: "dem", exaggeration: 1 } : null); } catch (e) {} }
    else if (!J.relevoAgendado) { J.relevoAgendado = true; setTimeout(function () { J.relevoPronto = true; try { if (!J.orbita || !J.orbita.globo) m.setTerrain(relevoLigado() ? { source: "dem", exaggeration: 1 } : null); } catch (e) {} }, 2500); }
    if (!m.getLayer("rua-asfalto") && m.getLayer("building")) { /* t206u: asfalto nítido em largura real (metros) nas câmeras de rua: o satélite fica borrado rente ao chão */
      var fl = ["match", ["get", "class"], ["minor", "service", "secondary", "tertiary", "primary", "trunk", "motorway"], true, false];
      m.addLayer({ id: "rua-asfalto", type: "line", source: "openmaptiles", "source-layer": "transportation", minzoom: 15, filter: ["all", ["match", ["geometry-type"], ["LineString", "MultiLineString"], true, false], fl], layout: { "line-cap": "round", "line-join": "round", visibility: "none" }, paint: { "line-color": "#3d4045", "line-opacity": 0.86, "line-width": 6 } }, "building");
      m.addLayer({ id: "rua-faixa", type: "line", source: "openmaptiles", "source-layer": "transportation", minzoom: 16, filter: ["all", ["match", ["geometry-type"], ["LineString", "MultiLineString"], true, false], ["match", ["get", "class"], ["secondary", "tertiary", "primary", "trunk", "motorway", "minor"], true, false]], layout: { "line-join": "round", visibility: "none" }, paint: { "line-color": "#f3d36b", "line-opacity": 0.8, "line-width": 0.2, "line-dasharray": [14, 10] } }, "building");
      J.estRua = null;
    }
    if (!m.getSource("afrente")) {
      m.addSource("afrente", { type: "geojson", data: { type: "Feature", geometry: { type: "LineString", coordinates: [] } } });
      m.addLayer({ id: "afrente-brilho", type: "line", source: "afrente", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#f1c75b", "line-width": 12, "line-opacity": 0.35, "line-blur": 6 } });
      m.addLayer({ id: "afrente", type: "line", source: "afrente", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#ffd977", "line-width": 4 } });
    }
  }
  /* t213u: fachadas: a cor do OSM (building:colour) quando existe; senão tons por altura (casas claras/creme, torres de vidro azul-acinzentado).
     Antes o ciclo dia/noite sobrescrevia isto com uma cor só. */
  function corPredio(dia, sat) {
    /* t148u: 4 paletas de fachada (areia, concreto claro, terracota, pastel de praia) escolhidas pela altura do prédio: a cidade não fica de uma cor só;
       torres altas puxam para o vidro azul-acinzentado */
    var hh = ["coalesce", ["get", "render_height"], 0], pal = function (a, b, c, d, e) { return ["interpolate", ["linear"], hh, 0, a, 12, b, 30, c, 70, d, 160, e]; };
    var porAltura = sat ? ["match", ["%", ["floor", ["*", hh, 2.3]], 4],
      0, pal("#efe5d3", "#e6d8c0", "#d9d2c6", "#c4d0db", "#a9bccd"),
      1, pal("#f4f1ea", "#dedad2", "#cfd2d4", "#b9c7d3", "#9fb4c8"),
      2, pal("#ead6bd", "#dcc3a6", "#cdbfae", "#bccbd6", "#b0c2d4"),
      pal("#f2dccb", "#d9e6e2", "#e3d9c9", "#c2d5df", "#a8bfd2")] : "#d8cbb7";
    /* t223u: antes era ["to-color", [coalesce colour ""], interpolate…]: dentro do to-color as cores do interpolate ficam como texto e o MapLibre
       recusava a expressão inteira ("Type string is not interpolatable") → todos os prédios ficavam no cinza padrão do estilo. Com "case" a saída é cor. */
    return ["case", ["has", "colour"], ["to-color", ["get", "colour"], sat ? "#e8dcc8" : "#d8cbb7"], porAltura];
  }
  /* nitidez do satélite: "ultra" pede ladrilhos Esri de 1 nível acima (tileSize 128 = o dobro de detalhe na tela HiDPI) */
  function nitidez() {
    var m = R.map, Q = q(), src = m.getSource("sat"); if (!src) return;
    var quer = Q.nit === "ultra" ? 128 : 256, mz = J.fraco ? 19 : 20; /* t213u: zoom 20 da Esri onde existe (cidades dos EUA/Europa); onde não, o pedaço do 19 ampliado */
    J.satMzCheio = mz;
    if (src.tileSize === quer && (src.maxzoom === mz || J.satCap)) return;
    var ls = m.getStyle().layers, i = ls.findIndex(function (l) { return l.id === "sat"; }); if (i < 0) return;
    var lay = ls[i], antes = ls[i + 1] && ls[i + 1].id, def = m.getStyle().sources.sat;
    m.removeLayer("sat"); m.removeSource("sat");
    def.tileSize = quer; def.maxzoom = mz; m.addSource("sat", def); m.addLayer(lay, antes);
  }
  /* dia e noite pela hora real: elevação do sol no lugar onde você está (fórmula NOAA simplificada) */
  function solElev(p, d) {
    var rad = Math.PI / 180, n = d.getTime() / 864e5 + 2440587.5 - 2451545, L = (280.46 + 0.9856474 * n) % 360, g = (357.528 + 0.9856003 * n) % 360 * rad;
    var lam = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad, eps = 23.439 * rad, dec = Math.asin(Math.sin(eps) * Math.sin(lam));
    var ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)) / rad, gmst = (280.46061837 + 360.98564736629 * n) % 360, H = (gmst + p[1] - ra) * rad, la = p[0] * rad;
    return Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(H)) / rad;
  }
  function mist(a, b, t) { var x = function (h, i) { return parseInt(h.substr(1 + i * 2, 2), 16); }; return "#" + [0, 1, 2].map(function (i) { return Math.round(x(a, i) + (x(b, i) - x(a, i)) * t).toString(16).padStart(2, "0"); }).join(""); }
  function luz(forcar) {
    var m = R.map, Q = q(); if (!m || !m.isStyleLoaded()) return;
    var p = J.modo === "carro" ? K.p : A.p, el = Q.luz === "dia" ? 50 : Q.luz === "noite" ? -25 : solElev(p || [0, 0], new Date());
    var nv = R.clima && R.clima.d ? R.clamp(R.clima.d.nuvens / 100, 0, 1) : 0;
    var dia = R.clamp((el + 8) / 16, 0, 1), crep = R.clamp(1 - Math.abs(el) / 8, 0, 1), k = Math.round(dia * 20) + "/" + Math.round(crep * 10) + "/" + Math.round(nv * 10);
    if (!forcar && k === J.luzK) return; J.luzK = k; J.solEl = el;
    try {
      m.setSky({ "sky-color": mist(mist("#0a1033", "#6fa8dc", dia), "#8e99a6", nv * 0.55 * dia), "horizon-color": mist(mist(mist("#1a1f4a", "#f6d7a7", dia), "#ff9a52", crep * 0.6), "#c3c8cf", nv * 0.5 * dia), "fog-color": mist(mist("#101632", "#9db4cb", dia), "#a3a9b1", nv * 0.5 * dia),
        "sky-horizon-blend": 0.5 + 0.15 * nv, "horizon-fog-blend": 0.25 + 0.2 * nv, "fog-ground-blend": 0.3 - 0.1 * nv, /* t205u: neblina forte (0,85) cobria o chão de branco/cinza em pitch alto */ "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 0, 1, 10, 1, 12, 0] });
      if (m.getLayer("sat-base")) { m.setPaintProperty("sat-base", "raster-brightness-max", 0.5 + 0.5 * dia); m.setPaintProperty("sat-base", "raster-saturation", -0.25 + 0.32 * dia); }
      if (m.getLayer("sat")) { m.setPaintProperty("sat", "raster-brightness-max", 0.5 + 0.5 * dia); m.setPaintProperty("sat", "raster-saturation", -0.25 + 0.32 * dia - 0.12 * nv); m.setPaintProperty("sat", "raster-contrast", 0.08); }
      if (m.getLayer("building-3d") && J.corDia !== (dia < 0.5) + "|" + Q.sat) { J.corDia = (dia < 0.5) + "|" + Q.sat; m.setPaintProperty("building-3d", "fill-extrusion-color", dia < 0.5 ? "#3a3550" : corPredio(dia, Q.sat)); }
    } catch (e) {}
    D.body.classList.toggle("noite", dia < 0.4);
    luzPredios(p, el, dia);
  }
  J.luz = luz; J.solElev = solElev;
  /* t148u: prédios com sombra do sol real: a luz das paredes 3D vem do azimute e da altura do sol no lugar onde você está */
  function solAz(p, d) {
    var rad = Math.PI / 180, n = d.getTime() / 864e5 + 2440587.5 - 2451545, L = (280.46 + 0.9856474 * n) % 360, g = (357.528 + 0.9856003 * n) % 360 * rad;
    var lam = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad, eps = 23.439 * rad, dec = Math.asin(Math.sin(eps) * Math.sin(lam));
    var ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)) / rad, gmst = (280.46061837 + 360.98564736629 * n) % 360, H = (gmst + p[1] - ra) * rad, la = p[0] * rad;
    return R.norm(Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(la) - Math.tan(dec) * Math.cos(la)) / rad + 180);
  }
  J.solAz = solAz;
  function luzPredios(p, el, dia) {
    var m = R.map; if (!m || !m.setLight) return;
    var az = R.salvo.qual && R.salvo.qual.luz !== "auto" ? 210 : solAz(p || [0, 0], new Date()), polar = R.clamp(90 - Math.max(el, 8), 15, 82);
    try { m.setLight({ anchor: "map", position: [1.2, az, polar], color: dia > 0.5 ? "#fff3dc" : "#b9b4ff", intensity: 0.28 + 0.22 * dia }); J.luzPred = [Math.round(az), Math.round(polar)]; } catch (e) {}
  }
  function chao(p) {
    if (!relevoLigado() || !R.map) return 0;
    var e = null; try { e = R.map.queryTerrainElevation([p[1], p[0]]); } catch (x) {}
    if (e == null || !isFinite(e)) return null;
    return e;
  }

  /* ---------- modos ---------- */
  function mostrarHUD() {
    var c = J.modo === "carro";
    R.$("hud-carro").hidden = !c; R.$("hud-aviao").hidden = c; R.$("hud").hidden = c; R.$("aviao-img").hidden = c || A.cam === 1 || A.cam === 3; R.$("bussola").hidden = false;
    if (c) { R.$("nitro-fogo").hidden = true; R.$("nitro-tela").hidden = true; R.ctl.nitroBt = false; } R.$("joy").hidden = false; R.$("topo").hidden = false; R.$("cred").hidden = false;
    R.$("t-carro").setAttribute("aria-pressed", String(c)); R.$("t-aviao").setAttribute("aria-pressed", String(!c));
    D.body.classList.toggle("modo-carro", c); D.body.classList.toggle("modo-aviao", !c);
    D.body.classList.toggle("cabine", !c && A.cam === 1); D.body.classList.toggle("heli", !c && !!A.P().heli);
    var im = R.$("aviao-img"), src = "img/" + (A.P().heli ? "heli" : A.tipo === "caca" ? "caca" : "aviao") + "-traseira.webp";
    if (im.getAttribute("src") !== src) im.setAttribute("src", src); im.classList.toggle("heli", !!A.P().heli); im.classList.toggle("caca", A.tipo === "caca");
    R.$("t-aviao").textContent = A.P().heli ? "🚁" : "✈️";
    R.$("ha-radical").setAttribute("aria-pressed", String(!!A.radical));
    var mc = camModoCarro(); D.body.classList.toggle("carro1p", c && mc === 1); D.body.classList.toggle("carro-real", c && mc === 3); if (!(c && mc === 3) && J.sv && J.sv.on) J.svParar(); D.body.classList.toggle("carro3p", c && mc === 0);
    R.$("hc-cam-n").textContent = R.t("camCarroCurto")[mc]; R.$("hc-cam").setAttribute("aria-label", R.t("camera") + ": " + R.t("camCarro")[mc]);
    if (!c && R.map) estiloRua(false); if (!c) { R.$("carro-img").hidden = true; if (R.map) { if (R.map.getVerticalFieldOfView() !== 36.87) R.map.setVerticalFieldOfView(36.87); if (R.map.getMaxPitch() !== 85) R.map.setMaxPitch(85); } }
    if (R.map && R.map.getLayer("building-3d")) R.map.setPaintProperty("building-3d", "fill-extrusion-opacity", c && mc !== 2 ? 1 : 0.92);
    J.linhasRua();
    if (J.mCarro) { if (c) J.mCarro.addTo(R.map); else J.mCarro.remove(); }
    if (J.mSombra) { if (!c) J.mSombra.addTo(R.map); else J.mSombra.remove(); }
    R.$("ha-vista").textContent = A.cam === 1 ? "🛩️" : "🧑‍✈️";
    if (!c) A.hudTam();
    layoutHUD();
  }
  J.paraCarro = function (p, h) {
    J.modo = "carro"; R.salvo.modo = "carro"; mostrarHUD();
    K.v = 0; return K.comecar(p || A.p, h == null ? A.h : h);
  };
  J.paraAviao = function (como) {
    if (R.pe) R.pe.querSair = false; if (R.pe && R.pe.on) R.pe.entrar(true); /* t153u */
    J.modo = "aviao"; R.salvo.modo = "aviao"; mostrarHUD();
    var p = J.modoAnteriorP || K.p;
    if (como && como.pista) return J.naPista(como.pista);
    var c0 = chao(p); A.noAr(p, K.h, A.tipo === "leve" ? 450 : 700, c0 == null ? 0 : c0);
    return Promise.resolve();
  };
  /* portão: um "gate" (ou o pátio) real do aeroporto no mapa; o avião fica parado, de frente para a pista mais próxima */
  J.noPortao = function (ap) {
    var m = R.map; A.noAr(ap, A.h, 700, 0); J.esperandoPista = true;
    m.jumpTo({ center: [ap[1], ap[0]], zoom: 14, pitch: 0, bearing: 0, roll: 0 });
    return new Promise(function (ok) {
      var t0 = Date.now(), feito = false;
      function tenta() {
        if (feito) return; var fs = []; try { fs = m.querySourceFeatures("openmaptiles", { sourceLayer: "aeroway" }); } catch (e) {}
        var gate = null, pista = null;
        fs.forEach(function (f) {
          var pr = f.properties || {}, gm = f.geometry, cl = pr["class"];
          if (cl === "gate" && gm.type === "Point") { var q = [gm.coordinates[1], gm.coordinates[0]], d = R.dist(ap, q); if (d < 5000 && (!gate || d < gate.d)) gate = { p: q, d: d, ref: pr.ref || "" }; }
          if (cl === "apron" && !gate && (gm.type === "Polygon" || gm.type === "MultiPolygon")) { var cs = gm.type === "Polygon" ? gm.coordinates[0] : gm.coordinates[0][0], sx = 0, sy = 0; cs.forEach(function (c) { sx += c[1]; sy += c[0]; }); var qa = [sx / cs.length, sy / cs.length], da = R.dist(ap, qa); if (da < 4000 && (!J._pat || da < J._pat.d)) J._pat = { p: qa, d: da }; }
          if (cl === "runway" && (gm.type === "LineString" || gm.type === "MultiLineString")) { var ln = gm.type === "LineString" ? gm.coordinates : gm.coordinates[0], mid = ln[Math.floor(ln.length / 2)], qm = [mid[1], mid[0]]; if (!pista || R.dist(ap, qm) < R.dist(ap, pista)) pista = qm; }
        });
        var alvo = gate || J._pat;
        if (alvo || Date.now() - t0 > 9000) {
          feito = true; J.esperandoPista = false; J._pat = null;
          if (!alvo) { ok(J.naPista(ap)); return; }
          var h = pista ? R.rumo(alvo.p, pista) : 0, c0 = chao(alvo.p);
          A.naPista(alvo.p, h, c0 == null ? 0 : c0); A.flap = 0; J.camH = h;
          R.toast(R.fmt(A.P().heli ? "heliDica" : "portaoOk", { g: alvo.ref || "" }), 7000); ok(true); return;
        }
        setTimeout(tenta, 500);
      }
      m.once("idle", tenta); setTimeout(tenta, 1500);
    });
  };
  /* pista real: lida da camada "aeroway" do próprio mapa, perto do aeroporto */
  J.naPista = function (ap) {
    var m = R.map; A.noAr(ap, A.h, 700, 0); J.esperandoPista = true;
    m.jumpTo({ center: [ap[1], ap[0]], zoom: 13.5, pitch: 0, bearing: 0, roll: 0 });
    return new Promise(function (ok) {
      var feito = false, t0 = Date.now();
      function tenta() {
        if (feito) return;
        var fs = []; try { fs = m.querySourceFeatures("openmaptiles", { sourceLayer: "aeroway" }); } catch (e) {}
        var melhor = null;
        fs.forEach(function (f) {
          if ((f.properties || {})["class"] !== "runway") return;
          var g = f.geometry, linhas = g.type === "LineString" ? [g.coordinates] : g.type === "MultiLineString" ? g.coordinates : [];
          linhas.forEach(function (cs) {
            if (cs.length < 2) return; var a = [cs[0][1], cs[0][0]], b = [cs[cs.length - 1][1], cs[cs.length - 1][0]], L = R.dist(a, b);
            if (R.dist(ap, a) < 6000 && (!melhor || L > melhor.L)) melhor = { a: a, b: b, L: L, ref: (f.properties || {}).ref || "" };
          });
        });
        if (melhor && melhor.L > 600) {
          feito = true; J.esperandoPista = false;
          var h = R.rumo(melhor.a, melhor.b), ini = R.destino(melhor.a, h, 80), c0 = chao(ini);
          A.naPista(ini, h, c0 == null ? 0 : c0); J.camH = h;
          R.toast(A.P().heli ? R.t("heliDica") : R.fmt("pistaOk", { n: melhor.ref || Math.round(h / 10), v: Math.round(A.P().vr * 1.944) }), A.P().heli ? 7000 : 5000); ok(true); return;
        }
        if (Date.now() - t0 > 9000) { feito = true; J.esperandoPista = false; var c1 = chao(ap); A.noAr(ap, 90, 700, c1 == null ? 0 : c1); R.toast(R.t("pistaSem"), 4000); ok(false); return; }
        setTimeout(tenta, 500);
      }
      m.once("idle", tenta); setTimeout(tenta, 1500);
    });
  };

  /* ---------- câmera ---------- */
  /* câmeras do carro (t203u): 0 = 3ª pessoa baixa (estilo videogame), 1 = 1ª pessoa (de dentro, olhos a 1,2 m), 2 = alta (a de antes).
     O analógico direito gira o olhar ±120° e inclina para cima/baixo; ao soltar, volta para a frente. */
  J.olhar = { yaw: 0, pit: 0 };
  function camModoCarro() { var v = R.salvo.camCarro; return v === 1 || v === 2 || v === 3 ? v : 0; }
  J.camModoCarro = camModoCarro;
  function camCarro(dt) {
    var m = R.map, H = m.getContainer().clientHeight, md0 = camModoCarro(), md = md0 === 3 ? 1 : md0, o = R.ctl.olhar, L = J.olhar; /* Realidade (3) = mesma câmera da 1ª pessoa no mapa; o Street View cobre por cima */
    J.camH = R.lerpAng(J.camH, K.h, Math.min(1, dt * (md === 1 ? 6 : 3)));
    var ty = o.ativo ? o.x * 120 : 0, tp = o.ativo ? o.y * 28 : 0, kk = Math.min(1, dt * (o.ativo ? 7 : 3.5));
    L.yaw += (ty - L.yaw) * kk; L.pit += (tp - L.pit) * kk;
    var vk = Math.abs(K.v) * 3.6, fx = R.clamp((vk - 60) / 240, 0, 1), fov = (md === 1 ? 64 : md === 0 ? 52 : 36.87) + (md === 2 ? 4 : 16) * fx;
    if (Math.abs(m.getVerticalFieldOfView() - fov) > 0.1) m.setVerticalFieldOfView(fov);
    var mp = md === 2 ? 85 : J.fraco ? 86.5 : 89; if (m.getMaxPitch() !== mp) m.setMaxPitch(mp); /* celular fraco: horizonte um pouco mais baixo = menos pedaços lá longe */
    var b = R.norm(J.camH + L.yaw), img = R.$("carro-img");
    if (md === 2) {
      var z = 17.9 - R.clamp(Math.abs(K.v) / 30, 0, 1.4);
      m.jumpTo({ center: [K.p[1], K.p[0]], bearing: b, pitch: R.clamp(64 + L.pit * 0.6, 20, 80), zoom: z, roll: 0, padding: { top: H * 0.34, bottom: 0, left: 0, right: 0 } });
      img.hidden = true;
    } else {
      var el = chao(K.p) || 0, from, altFrom, to, altTo;
      if (md === 1) {
        from = R.destino(K.p, K.h, 0.4); altFrom = el + 1.2;
        to = R.destino(K.p, b, 90); altTo = altFrom + Math.tan((L.pit - 1.2) * R.RAD) * 90;
      } else {
        var atras = 9 + R.clamp(vk / 40, 0, 4);
        from = R.destino(K.p, b + 180, atras); altFrom = Math.max(el, chao(from) || el) + 3.6 - 0.6 * fx; /* mais veloz = câmera mais baixa e mais atrás */
        to = R.destino(K.p, b, 8); altTo = el + 1.0 + Math.tan(L.pit * R.RAD) * (atras + 8);
      }
      try {
        var c = m.calculateCameraOptionsFromTo(new maplibregl.LngLat(from[1], from[0]), altFrom, new maplibregl.LngLat(to[1], to[0]), altTo);
        if (md === 0 && c.pitch > 74) c.pitch = 74; /* pitch ≤ 74 na 3ª pessoa (t206u: menos horizonte esticado) */
        c.roll = 0; c.padding = { top: 0, bottom: 0, left: 0, right: 0 }; m.jumpTo(c);
      } catch (e) {}
      img.hidden = md !== 0;
      if (md === 0) { /* carro visto de trás, do tamanho certo na tela (1,8 m de largura) */
        var pc = m.project([K.p[1], K.p[0]]), lado = R.destino(K.p, b + 90, 0.9), pl = m.project([lado[1], lado[0]]);
        var w = R.clamp(Math.hypot(pl.x - pc.x, pl.y - pc.y) * 2.25, 40, 420), giro = R.clamp(R.rel(K.h, b), -60, 60);
        img.style.width = w.toFixed(0) + "px";
        img.style.transform = "translate(" + (pc.x - w / 2).toFixed(1) + "px," + (pc.y - w * 0.96 * 0.78).toFixed(1) + "px) rotate(" + (giro * 0.08).toFixed(1) + "deg) scaleX(" + (1 - Math.abs(giro) / 220).toFixed(3) + ")";
      }
    }
    J.mCarro.setLngLat([K.p[1], K.p[0]]).setRotation(K.h - 0);
    J.mCarro.getElement().classList.toggle("esconde", md !== 2);
    if (md0 === 3) svTick(b, L.pit); else if (SV.on) svParar();
    estiloRua(md0 !== 2);
    olharFalar(b);
    var fxE = R.$("vel-fx"); if (fxE) { var op = md === 2 ? 0 : fx * (md === 1 ? 0.8 : 0.6); fxE.style.opacity = op.toFixed(2); fxE.style.animationDuration = (0.9 - 0.6 * fx).toFixed(2) + "s"; fxE.classList.toggle("on", op > 0.04); }
    var kk2 = R.$("hc-kmh"); if (kk2) kk2.classList.toggle("rapido", vk > 150);
  }
  /* narradora: o que você está olhando (lojas e lugares dos rótulos do mapa; senão Nominatim), sem pressa */
  function olharFalar(b) {
    var L = J.olhar, agora = Date.now();
    if (Math.abs(L.yaw) < 35 || !R.ctl.olhar.ativo) { L.falado = null; return; }
    if (agora - (J.tOlhar || 0) < 4500) return;
    J.tOlhar = agora;
    var melhor = null;
    try {
      R.map.querySourceFeatures("openmaptiles", { sourceLayer: "poi" }).forEach(function (f) {
        var pr = f.properties || {}, g = f.geometry, nome = pr["name:" + R.lang] || pr.name; if (!nome || !g || g.type !== "Point") return;
        var q = [g.coordinates[1], g.coordinates[0]], d = R.dist(K.p, q); if (d > 160 || d < 3) return;
        var dr = Math.abs(R.rel(R.rumo(K.p, q), b)); if (dr > 32) return;
        var nota = d + dr * 3; if (!melhor || nota < melhor.nota) melhor = { nome: nome, nota: nota };
      });
    } catch (e) {}
    var lado = R.t(R.rel(b, K.h) < 0 ? "olharEsq" : "olharDir");
    if (melhor) { if (L.falado !== melhor.nome) { L.falado = melhor.nome; N.mostrar(R.fmt("olhando", { l: melhor.nome, lado: lado }), true); } return; }
    if (!R.online() || agora - (J.tOlharNom || 0) < 9000) return;
    J.tOlharNom = agora;
    var p = R.destino(K.p, b, 35);
    fetch("https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&accept-language=" + R.bcp + "&lat=" + p[0].toFixed(5) + "&lon=" + p[1].toFixed(5), { credentials: "omit" })
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (!d || J.modo !== "carro") return;
        var a = d.address || {}, nome = d.name || a.shop || a.amenity || a.building || a.road; if (!nome || L.falado === nome) return;
        L.falado = nome; N.mostrar(R.fmt("olhando", { l: nome, lado: lado }), true);
      }).catch(function () {});
  }
  /* Realidade (t206u): fotos reais da rua (Street View, embed do Google sem chave, como o Mapa-Mundo). Dois iframes com troca suave:
     o próximo quadro carrega escondido e só aparece depois de desenhar. Atualiza a cada ~20 m ou ao virar; não dá para controlar o iframe de fora (só pela URL). */
  var SV = J.sv = { on: false, ult: null, ultH: 0, t: 0, ocup: false, n: 0, falhas: 0 };
  function svUrl(p, h, pit) { return "https://www.google.com/maps/embed?pb=!6m7!1m6!2m2!1d" + p[0].toFixed(6) + "!2d" + p[1].toFixed(6) + "!3f" + Math.round(R.norm(h)) + "!4f" + Math.round(R.clamp(pit, -30, 40)) + "!5f0.78"; }
  function svTick(b, pit) {
    if (!R.svOk) { R.salvo.camCarro = 0; R.guardar(); mostrarHUD(); return; } /* t501: sem Street View (iframe externo) dentro do Solara Bay */
    if (!R.online()) { R.salvo.camCarro = 0; R.guardar(); mostrarHUD(); R.toast(R.t("svSem"), 2500); return; }
    SV.on = true;
    var agora = Date.now(), vk = Math.abs(K.v) * 3.6, d = SV.ult ? R.dist(K.p, SV.ult) : 1e9, dh = SV.ult ? Math.abs(R.rel(b, SV.ultH)) : 999;
    if (SV.ocup || agora - SV.t < 900) return;
    if (d < 16 + vk * 0.05 && dh < 18 && Math.abs(pit - (SV.ultP || 0)) < 12) return;
    var f1 = R.$("sv1"), f2 = R.$("sv2"), fr = f1.classList.contains("frente") ? f1 : f2, tr = fr === f1 ? f2 : f1, url = svUrl(K.p, b, pit);
    SV.t = agora; SV.ult = K.p.slice(); SV.ultH = b; SV.ultP = pit; SV.n++;
    if (!fr.getAttribute("src")) { fr.onload = null; fr.src = url; fr.classList.add("frente"); return; }
    SV.ocup = true; var fim = false;
    function acaba(ok) { if (fim) return; fim = true; tr.onload = null; SV.ocup = false; SV.falhas = ok ? 0 : SV.falhas + 1; if (SV.falhas >= 3) { SV.falhas = 0; R.salvo.camCarro = 0; R.guardar(); mostrarHUD(); R.toast(R.t("svSem"), 2500); } }
    tr.onload = function () { setTimeout(function () { if (fim) return; tr.classList.add("frente"); fr.classList.remove("frente"); acaba(true); }, 600); };
    setTimeout(function () { acaba(false); }, 9000); tr.src = url;
  }
  function svParar() { SV.on = false; SV.ult = null; ["sv1", "sv2"].forEach(function (i) { var e = R.$(i); e.onload = null; e.classList.remove("frente"); e.removeAttribute("src"); }); SV.ocup = false; }
  J.svParar = svParar;
  /* estilo de rua (câmeras 0/1/3 do carro): asfalto em metros, sem escudos de rodovia empilhados */
  var ESCUDOS = ["road_shield_us", "highway-shield-non-us", "highway-shield-us-interstate", "road_one_way_arrow", "road_one_way_arrow_opposite"];
  function estiloRua(on) {
    var m = R.map; if (!m || !m.getLayer("rua-asfalto")) return;
    on = !!on && q().sat; var lat = Math.round(K.p[0] * 20) / 20, k = on + "|" + lat;
    if (J.estRua === k) return; J.estRua = k;
    ESCUDOS.forEach(function (id) { if (m.getLayer(id)) m.setLayoutProperty(id, "visibility", on ? "none" : "visible"); });
    m.setLayoutProperty("rua-asfalto", "visibility", on ? "visible" : "none"); m.setLayoutProperty("rua-faixa", "visibility", on ? "visible" : "none");
    if (!on) return;
    var cs = Math.cos(lat * R.RAD), mpp = function (z) { return 78271.517 * cs / Math.pow(2, z); };
    var larg = function (cls, met) { return ["interpolate", ["exponential", 2], ["zoom"], 10, ["match", ["get", "class"], cls[0], met[0] / mpp(10), cls[1], met[1] / mpp(10), cls[2], met[2] / mpp(10), met[3] / mpp(10)], 24, ["match", ["get", "class"], cls[0], met[0] / mpp(24), cls[1], met[1] / mpp(24), cls[2], met[2] / mpp(24), met[3] / mpp(24)]]; };
    m.setPaintProperty("rua-asfalto", "line-width", larg(["motorway", ["primary", "trunk"], ["secondary", "tertiary"]], [13, 11, 8.5, 6.2]));
    m.setPaintProperty("rua-faixa", "line-width", larg(["motorway", ["primary", "trunk"], ["secondary", "tertiary"]], [0.2, 0.2, 0.2, 0]));
  }
  function trocarCamCarro() {
    var md = (camModoCarro() + 1) % 4; if (md === 3 && !R.online()) { R.toast(R.t("svSem"), 2500); md = 0; } R.salvo.camCarro = md; R.guardar(); mostrarHUD();
    R.toast("🎥 " + R.t("camCarro")[md], 1500); if (md === 3) setTimeout(function () { R.toast(R.t("svNota"), 5200); }, 1600);
  }
  J.trocarCamCarro = trocarCamCarro;
  /* linhas (rota do GPS e "à frente") finas nas câmeras de rua: em perspectiva, perto da câmera elas viram uma faixa enorme */
  J.linhasRua = function () {
    var m = R.map; if (!m) return;
    var md = J.modo === "carro" ? camModoCarro() : 2, f = md === 1 || md === 3 ? 0.18 : md === 0 ? 0.4 : 1;
    var L = { "afrente": 4, "afrente-brilho": 12, "gps-rota-l": ["interpolate", ["linear"], ["zoom"], 10, 3, 16, 7, 20, 16], "gps-rota-borda": ["interpolate", ["linear"], ["zoom"], 10, 5, 16, 12, 20, 26] };
    Object.keys(L).forEach(function (id) {
      if (!m.getLayer(id)) return; var v = L[id];
      var w = typeof v === "number" ? v * f : f === 1 ? v : ["interpolate", ["linear"], ["zoom"], 10, v[4] * f, 16, v[6] * f, 20, v[8] * f];
      try { m.setPaintProperty(id, "line-width", w); } catch (e) {}
    });
  };
  /* “Descer e dirigir”: do avião/helicóptero direto para a rua mais próxima embaixo, com uma transição curta */
  J.descerDirigir = function () {
    if (J.modo === "carro") return Promise.resolve(false);
    var p = A.p.slice(), h = A.h;
    D.body.classList.remove("fade-dirigir"); void D.body.offsetWidth; D.body.classList.add("fade-dirigir");
    setTimeout(function () { D.body.classList.remove("fade-dirigir"); }, 1300);
    R.toast(R.t("descendo"), 2200);
    A.V = 0; J.modo = "carro"; R.salvo.modo = "carro"; if (R.salvo.camCarro == null) R.salvo.camCarro = 0; mostrarHUD();
    K.v = 0; K.p = p; K.h = h; J.camH = h;
    return K.comecar(p, h, 30000).then(function (ok) { if (ok) { K.nivel = Math.max(K.nivel, 2); R.toast(R.t("naRua"), 2000); } return ok; });
  };
  /* ---------- Órbita / ver o mundo: sobe até o planeta inteiro aparecer (globo do MapLibre 5) e depois desce de volta ---------- */
  J.orbita = null;
  J.alternarOrbita = function () {
    if (J.modo === "carro" || !R.map) return;
    var m = R.map;
    if (!J.orbita) {
      J.orbita = { fase: "sobe", t: 0, z0: m.getZoom(), p0: m.getPitch() };
      D.body.classList.add("orbita"); R.$("ha-orbita").setAttribute("aria-pressed", "true"); R.$("ha-orbita").textContent = "⬇";
      R.toast(R.t("orbitaSobe"), 2600); N.mostrar(R.t("orbitaFala"), true);
    } else if (J.orbita.fase !== "desce") {
      var c = m.getCenter(); J.orbita.fase = "desce"; J.orbita.t = 0; J.orbita.zTopo = m.getZoom(); J.orbita.c0 = [c.lat, c.lng];
      R.$("ha-orbita").setAttribute("aria-pressed", "false"); R.toast(R.t("orbitaDesce"), 2200);
    }
  };
  function suave(k) { return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }
  function camOrbita(dt) {
    var O = J.orbita, m = R.map; O.t += dt;
    var k = Math.min(1, O.t / 7), e = suave(k), zg = 1.25;
    if (O.fase === "sobe") {
      var z = O.z0 + (zg - O.z0) * e;
      if (z < 6 && !O.globo) { O.globo = true; try { m.setTerrain(null); } catch (x) {} try { m.setProjection({ type: "globe" }); } catch (x) {} }
      if (k < 1) m.jumpTo({ center: [A.p[1], A.p[0]], zoom: z, pitch: O.p0 * (1 - e), bearing: J.camH * (1 - e), roll: 0, padding: { top: 0, bottom: 0, left: 0, right: 0 } });
      else { O.lon = (O.lon == null ? A.p[1] : O.lon) + dt * 8; if (O.lon > 180) O.lon -= 360; m.jumpTo({ center: [O.lon, A.p[0] * 0.5], zoom: zg, pitch: 0, bearing: 0, roll: 0 }); }
    } else {
      var z2 = O.zTopo + (O.z0 - O.zTopo) * e, lat = O.c0[0] + (A.p[0] - O.c0[0]) * e, dl = R.rel(A.p[1], O.c0[1]), lon = O.c0[1] + dl * e;
      if (z2 > 6 && O.globo) { O.globo = false; try { m.setProjection({ type: "mercator" }); } catch (x) {} try { m.setTerrain(relevoLigado() ? { source: "dem", exaggeration: 1 } : null); } catch (x) {} }
      m.jumpTo({ center: [lon, lat], zoom: z2, pitch: O.p0 * e, bearing: J.camH * e, roll: 0 });
      if (k >= 1) { J.orbita = null; D.body.classList.remove("orbita"); R.$("ha-orbita").textContent = "🌍"; J.ultT = 0; }
    }
  }
  function camAviao(dt) {
    var m = R.map, P = A.P();
    J.camH = R.lerpAng(J.camH, A.h, Math.min(1, dt * (A.solo ? 6 : 2.2)));
    var to, from, altFrom, altTo, roll = 0;
    if (A.cam === 1) { /* cabine */
      from = A.p; altFrom = A.alt + P.alt * 0.25 + 2;
      to = R.destino(A.p, A.h, 2000); altTo = altFrom + Math.tan(A.th - R.clamp((A.alt - A.terreno) / 260, 0, 17) * R.RAD) * 2000; /* lá no alto, olha um pouco para baixo: a cidade aparece na janela */ roll = A.ph / R.RAD; J.camH = A.h;
    } else if (A.cam === 2) { /* lateral */
      from = R.destino(A.p, A.h + 90, P.cauda * 1.3); altFrom = A.alt + P.alt * 0.6; to = A.p; altTo = A.alt + P.alt * 0.2;
    } else if (A.cam === 3) { /* alto: olha o chão à frente — imagem nítida mesmo a 10 km de altura */
      var agl3 = Math.max(60, A.alt - A.terreno);
      from = R.destino(A.p, J.camH + 180, P.cauda * 1.2); altFrom = A.alt + P.alt; to = R.destino(A.p, J.camH, Math.max(250, agl3 * 0.85)); altTo = A.terreno;
    } else { /* perseguição: quanto mais alto, mais a câmera olha para baixo (o chão fica no lugar do céu vazio) */
      /* câmera atrás NA LINHA DE VOO (acompanha a subida/descida) e olhando ~15° para baixo: o avião fica nivelado, o nariz não "sobe" na tela */
      var dd = P.cauda * (A.solo ? 1.25 : 1.6); if (A.viradas !== J.viradas) { if (J.viradas != null) { J.camH = R.norm(J.camH + 180); J.camGa = (J.camGa > 0 ? Math.PI : -Math.PI) - J.camGa; } J.viradas = A.viradas; } J.camGa = (J.camGa || 0) + ((A.solo ? 0 : A.ga) - (J.camGa || 0)) * Math.min(1, dt * (A.manOn ? 0.9 : 1.6)); /* t151u: na manobra a câmera atrasa: dá para VER o nariz subir/descer; no topo do looping vira junto */
      from = R.destino(A.p, J.camH + 180, dd); altFrom = A.alt - dd * Math.sin(J.camGa) * 0.9 + dd * 0.27 + P.alt * 0.4; to = A.p; altTo = A.alt + P.alt * 0.55; roll = A.ph / R.RAD * (A.manOn ? 0.5 : 0.18);
    }
    try {
      var c = m.calculateCameraOptionsFromTo(new maplibregl.LngLat(from[1], from[0]), altFrom, new maplibregl.LngLat(to[1], to[0]), altTo);
      if (A.cam !== 1 && c.pitch > (A.manOn ? 150 : 78)) c.pitch = A.manOn ? 150 : 78; /* t151u: subindo na vertical a câmera olha para o céu */ /* pitch ≤ 78: menos chão distante, menos pedaços em branco */
      c.roll = roll; c.padding = { top: 0, bottom: A.cam === 1 && J.layout && J.layout.painel ? (m.getContainer().clientHeight - J.layout.painel) * 0.9 : 0, left: 0, right: 0 }; m.jumpTo(c);
    } catch (e) {}
    /* avião na tela: inclina com a rolagem relativa à câmera */
    var im = R.$("aviao-img");
    if (A.cam !== 1) {
      var rel = (A.ph / R.RAD) - roll + R.rel(A.h, J.camH) * 0.4, pit = R.clamp(-A.pRate / R.RAD * 1.5, -14, 14);
      /* o sprite mostra só a arfagem real: trajetória menos a da câmera, mais o ângulo de ataque acima do de cruzeiro (~3°) */
      var lim = A.manOn ? 60 : 25, relP = A.solo ? 0 : R.clamp((A.ga - (J.camGa || 0)) / R.RAD + Math.max(0, A.aoa / R.RAD - 3) * 0.5, -lim, lim);
      if (A.manOn) pit = R.clamp(-A.q / R.RAD * 0.08, -6, 6);
      /* t151u: nariz para cima/baixo visível: o sprite sobe/desce, gira em perspectiva (rotateX) e encurta como um caça puxando G */
      im.style.transform = "translate(-50%,-50%) translateY(" + (pit - relP * (A.manOn ? 1.6 : 0.8)).toFixed(1) + "px) rotate(" + rel.toFixed(1) + "deg) perspective(700px) rotateX(" + (-relP * 0.9).toFixed(1) + "deg) scaleY(" + (1 - Math.abs(relP) * 0.004).toFixed(3) + ")" + (A.cam === 2 ? " scaleX(.55)" : "");
    }
    var sp = R.destino(A.p, A.h, 0); J.mSombra.setLngLat([sp[1], sp[0]]).setRotation(A.h);
    J.mSombra.getElement().classList.toggle("longe", A.alt - A.terreno > 300);
  }

  /* ---------- laço ---------- */
  /* t213u: qualidade adaptativa: mede os quadros por segundo a cada 5 s; abaixo de 24 fps baixa a resolução do mapa (pixelRatio) em 0,25 até 1;
     com folga (> 50 fps por 3 janelas) devolve aos poucos. ?pr=fixo desliga (fotos de comparação). */
  var PR_FIXO = /[?&]pr=fixo/.test(location.search);
  /* t150u: NITRO: chama vermelha/laranja saindo do escapamento do modelo (posição por aeronave, em % da imagem), cresce e tremula com a
     intensidade (nk-1) e acompanha a inclinação do sprite; na cabine (sem sprite) fica só o clarão vermelho nas bordas da tela. O botão mostra a carga. */
  var nvT = 0, nvW = 0, nvH = 0, nvCls = "";
  function nitroVisual(t) {
    var N = A.nitroS, i = R.clamp(N.nk - 1, 0, 1), f = R.$("nitro-fogo"), tela = R.$("nitro-tela"), im = R.$("aviao-img"), bt = R.$("ha-nitro");
    var cls = "nitro-fogo t-" + (A.P().heli ? "heli" : A.tipo === "caca" ? "caca" : A.tipo === "leve" ? "leve" : "jato");
    var mostrar = J.modo === "aviao" && i > 0.03 && !J.orbita;
    tela.hidden = !mostrar; f.hidden = !(mostrar && !im.hidden);
    if (mostrar) {
      tela.style.opacity = (0.35 + 0.65 * i).toFixed(2);
      if (!f.hidden) {
        if (cls !== nvCls) { nvCls = cls; f.className = cls; }
        var w = im.offsetWidth, h = im.offsetHeight; if (w !== nvW || h !== nvH) { nvW = w; nvH = h; f.style.width = w + "px"; f.style.height = h + "px"; }
        f.style.transform = im.style.transform; f.style.setProperty("--i", i.toFixed(2));
      }
    }
    if (t - nvT < 100) return; nvT = t;
    var c = Math.round(N.carga * 100); if (bt.dataset.c !== String(c)) { bt.dataset.c = String(c); bt.style.setProperty("--c", String(c)); }
    bt.classList.toggle("on", N.ativo); bt.classList.toggle("vazio", N.trava); if (bt.getAttribute("aria-pressed") !== String(N.ativo)) bt.setAttribute("aria-pressed", String(N.ativo));
    if (N.trava && !J.nitroAvisou) { J.nitroAvisou = true; R.toast(R.t("nitroVazio"), 1800); } else if (!N.trava) J.nitroAvisou = false;
  }
  /* t149u: escada de alívio quando o aparelho não aguenta (o avião andava em câmera lenta e parecia travado, principalmente em área nova do mapa):
     1) já reduzia a resolução (pixelRatio até 1); 2) sem melhora (< 20 fps em 3 janelas de 5 s): desliga os prédios 3D; 3) ainda < 12 fps depois de
     mais 3 janelas: suspende o relevo 3D (o voo segue sobre o mapa plano, a altitude passa a ser contada do nível do mar). A escolha do menu não é apagada. */
  function aliviarAparelho(fps, pr) {
    if (J.orbita || J.esperandoPista || (J.janQ || 0) < 4) return; /* os primeiros ~20 s são carregamento do mapa */
    if (fps >= 20) {
      J.lentas = 0;
      /* os prédios só voltam uma vez (se o aparelho folgou muito sem eles): evita liga-desliga */
      if (J.semPredios && !J.prediosVoltou && fps > 45 && ++J.folgas >= 6) { J.prediosVoltou = true; J.semPredios = false; aplicarPredios(); }
      else if (fps <= 45) J.folgas = 0;
      return;
    }
    if (pr > 1.01 && fps >= 10) return; /* primeiro a resolução */
    J.lentas = (J.lentas || 0) + 1; J.folgas = 0;
    if (J.lentas >= 3 && !J.semPredios && q().predios) { J.semPredios = true; aplicarPredios(); R.toast(R.t("modoLeve1"), 4500); }
    else if (J.lentas >= 6 && fps < 12 && !J.relevoSusp && q().relevo) { J.relevoSusp = true; try { R.map.setTerrain(null); } catch (e) {} R.toast(R.t("modoLeve2"), 6000); }
  }
  function aplicarPredios() {
    var m = R.map; if (!m) return;
    try {
      if (!J.idsPredios) J.idsPredios = m.getStyle().layers.filter(function (l) { return l.metadata && l.metadata.rota === "predios"; }).map(function (l) { return l.id; });
      var vis = q().predios && prediosPermitidos() ? "visible" : "none";
      J.idsPredios.forEach(function (id) { if (m.getLayer(id) && m.getLayoutProperty(id, "visibility") !== vis) m.setLayoutProperty(id, "visibility", vis); });
    } catch (e) {}
  }
  /* voando alto os prédios não se distinguem: some a camada (histerese 1.200 m / 900 m do solo) */
  function prediosPorAltitude(t) {
    if (t - (J.tPredAlt || 0) < 1000) return; J.tPredAlt = t;
    var alto = J.modo === "aviao" && !A.solo && (A.alt - A.terreno > (J.prediosAlto ? 900 : 1200));
    if (alto !== !!J.prediosAlto) { J.prediosAlto = alto; aplicarPredios(); }
  }
  /* t151u: TRAVADAS em voo rápido (nitro/manobras): o mapa pedia satélite no zoom 20 (São Paulo e muitas cidades não têm: cada pedaço era
     montado do pai na thread principal: getImageData + convertToBlob) e o MapLibre procurava "descendentes carregados" de cada pedaço faltando
     entre TODOS os pedaços (custo quadrático: 28 s de CPU em 90 s de voo, quadros de 1-5 s). Voando rápido os detalhes do zoom 20 nem aparecem:
     o teto do satélite desce para 18 (rápido/nitro/manobra) ou 19 (médio) e só volta ao máximo depois de 4 s mais devagar. */
  function satPorVelocidade(t) {
    if (t - (J.tSatV || 0) < 700) return; J.tSatV = t;
    var m = R.map, src = m && m.getSource("sat"); if (!src) return;
    var cheio = J.satMzCheio || src.maxzoom || 20; if (!J.satMzCheio) J.satMzCheio = cheio;
    var v = A.vel(), voo = J.modo === "aviao" && !A.solo && !J.orbita;
    var alvo = !voo ? cheio : (v > 140 || A.nitroS.nk > 1.15 || A.manOn) ? Math.min(cheio, 18) : v > 70 ? Math.min(cheio, 19) : cheio;
    if (alvo > src.maxzoom) { if (!J.tSatSobe) J.tSatSobe = t; if (t - J.tSatSobe < 4000) return; } J.tSatSobe = 0;
    if (alvo === src.maxzoom) return;
    src.maxzoom = alvo; J.satCap = alvo < cheio; J.satMzAtual = alvo; try { m.triggerRepaint(); } catch (e) {}
  }
  function qualidadeAdaptativa(t) {
    var m = R.map; if (!m || PR_FIXO || D.hidden) { J.tq = 0; return; }
    J.nq = (J.nq || 0) + 1;
    if (!J.tq) { J.tq = t; J.nq = 0; return; }
    if (t - J.tq < 5000) return;
    var fps = J.nq * 1000 / (t - J.tq); J.fpsMedio = Math.round(fps * 10) / 10; J.tq = t; J.nq = 0;
    J.janQ = (J.janQ || 0) + 1; if (J.janQ < 2) return; /* a 1ª janela é carregamento */
    var pr = m.getPixelRatio ? m.getPixelRatio() : J.pixelRatio(), teto = J.pixelRatio();
    aliviarAparelho(fps, pr);
    if (fps < 24 && pr > 1.01) { J.prAdapt = Math.max(1, Math.round((pr - 0.25) * 4) / 4); J.boas = 0; }
    else if (fps > 50 && pr < teto - 0.01) { J.boas = (J.boas || 0) + 1; if (J.boas < 3) return; J.boas = 0; J.prAdapt = Math.min(teto, pr + 0.25); }
    else { J.boas = 0; return; }
    try { m.setPixelRatio(J.prAdapt); } catch (e) {}
  }
  /* t213u: cidade nítida antes de chegar: a cada 1,2 s baixa para o cache (R.preBaixar, o mesmo que o mapa lê) os pedaços de satélite
     no zoom da câmera, nos pontos 4 s e 9 s à frente na direção do carro/avião, com no máximo 6 pedidos em curso */
  var preEmCurso = 0;
  /* t148u: pré-carga mais larga: pontos 3/7/12 s à frente (avião 4/9/16 s), satélite no zoom da tela + o "pai" 2 níveis acima (aparece logo uma
     versão nítida-média em vez de buraco), e o pedaço de ruas/prédios (vetor z14) desses pontos, para os prédios 3D já estarem lá quando você chega. */
  function tileXY(c, z) { var rr = c[0] * R.RAD, n = Math.pow(2, z); return [((Math.floor((c[1] + 180) / 360 * n)) % n + n) % n, Math.floor((1 - Math.log(Math.tan(rr) + 1 / Math.cos(rr)) / Math.PI) / 2 * n), n]; }
  function preUm(url) { if (preEmCurso >= (J.fraco ? 6 : 10)) return; preEmCurso++; R.preBaixar(url).catch(function () {}).then(function () { preEmCurso--; }); }
  J.preContador = 0;
  function preFrente(t) {
    var m = R.map; if (!m || t - (J.tPre || 0) < 1000 || !R.online()) return; J.tPre = t;
    var av = J.modo === "aviao", v = av ? (A.vel() || 0) : Math.abs(K.v || 0), p = av ? A.p : K.p, h = av ? A.h : K.h; if (!p || v < 3) return;
    var src = m.getSource("sat"), mz = (src && src.maxzoom) || 19, z = Math.min(mz, Math.round(m.getZoom()) + ((src && src.tileSize) === 128 ? 2 : 1));
    var vt = m.getSource("openmaptiles"), vurl = vt && vt.tiles && vt.tiles[0] ? vt.tiles[0].replace(/^rc:\/\//, "https://") : null;
    var agl = av ? A.alt - A.terreno : 0, baixo = !av || agl < 3500;
    (av ? [4, 9, 16] : [3, 7, 12]).forEach(function (sg, k) {
      var c = R.destino(p, h, Math.min(v * sg, av ? 9000 : 500));
      if (q().sat && z >= 10) {
        var zz = z, xy = tileXY(c, zz);
        if (zz >= 20 && R.semZ20 && R.semZ20(zz, xy[1], xy[0])) { zz = 19; xy = tileXY(c, zz); }
        var lado = Math.abs(Math.sin(h * R.RAD)) > 0.7 ? [[0, 0], [0, -1], [0, 1]] : [[0, 0], [-1, 0], [1, 0]];
        (k < 2 ? lado : [[0, 0]]).forEach(function (d) { preUm("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/" + zz + "/" + (xy[1] + d[1]) + "/" + (((xy[0] + d[0]) % xy[2] + xy[2]) % xy[2])); });
        var zp = zz - 2, xp = tileXY(c, zp); preUm("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/" + zp + "/" + xp[1] + "/" + xp[0]);
      }
      if (vurl && baixo) { var x14 = tileXY(c, 14); preUm(vurl.replace("{z}", "14").replace("{x}", x14[0]).replace("{y}", x14[1])); }
      J.preContador++;
    });
  }
  /* t148u: o laço nunca para por causa de um erro num quadro (HUD, mapa, narradora): o erro é contado e o quadro seguinte continua;
     e se uma conta der NaN/Infinity (posição, velocidade), volta para a última posição boa em vez de o veículo "sumir"/travar */
  J.errosLaco = 0;
  function bomN(x) { return typeof x === "number" && isFinite(x); }
  function guardaNaN() {
    if (bomN(K.p[0]) && bomN(K.p[1]) && bomN(K.h)) J.bomK = [K.p[0], K.p[1], K.h]; else if (J.bomK) { K.p = [J.bomK[0], J.bomK[1]]; K.h = J.bomK[2]; J.nanCorrigido = (J.nanCorrigido || 0) + 1; }
    if (!bomN(K.v)) { K.v = 0; J.nanCorrigido = (J.nanCorrigido || 0) + 1; }
    if (bomN(A.p[0]) && bomN(A.p[1]) && bomN(A.alt) && bomN(A.V) && bomN(A.h) && bomN(A.ga) && bomN(A.th) && bomN(A.ph)) J.bomA = { p: A.p.slice(), alt: A.alt, V: A.V, h: A.h };
    else if (J.bomA) { A.p = J.bomA.p.slice(); A.alt = J.bomA.alt; A.V = J.bomA.V; A.h = J.bomA.h; A.ga = 0; A.th = 2 * R.RAD; A.ph = 0; A.q = 0; A.pRate = 0; A.vs = 0; J.nanCorrigido = (J.nanCorrigido || 0) + 1; }
  }
  function laco(t) {
    if (!J.rodando) return;
    requestAnimationFrame(laco);
    try { quadro(t); } catch (e) { if (J.errosLaco++ < 3) console.warn("quadro:", e && e.message); }
    guardaNaN();
  }
  function quadro(t) {
    qualidadeAdaptativa(t); satPorVelocidade(t); preFrente(t); prediosPorAltitude(t);
    var dtB = J.ultT ? (t - J.ultT) / 1000 : 0.016; /* BP-22: tempo real do quadro, sem o teto de 0,5 s (avião/helicóptero) */
    var dtR = J.ultT ? Math.min(0.5, (t - J.ultT) / 1000) : 0.016, dt = Math.min(0.25, dtR) * (J.escala || 1); J.ultT = t; /* celular fraco (poucos fps): o carro usa o tempo real em passos, para a velocidade mostrada ser a do mapa */ /* J.escala: só os testes aceleram o tempo */
    if (!R.map || !J.mapaPronto) return;
    var e = ctl.eixos();
    if (J.modo === "carro" && R.mundo) { if (!R.mundo.map) R.mundo.iniciar(R.map); if (t - (J.mundoT || 0) > 1000) { J.mundoT = t; R.mundo.tick(R.pe && R.pe.on ? R.pe.p : K.p); } } /* t155u: índice de prédios/ruas por pedaço */
    if (J.modo === "carro") { var brc = R.$("hc-recolocar"), hrc = !K.manual || !!(R.pe && R.pe.on); if (brc && brc.hidden !== hrc) brc.hidden = hrc; }
    if (J.modo === "carro" && R.pe && R.pe.on) { /* t153u: a Solara a pé (o carro fica estacionado) */
      R.pe.tick(Math.min(0.5, dtR) * (J.escala || 1), e, t); N.ciclo(R.pe.p, R.pe.h, false, Math.abs(R.pe.v));
      if (R.olho && R.olho.on) R.olho.tick();
    } else if (J.modo === "carro") {
      var dtC = Math.min(0.5, dtR) * (J.escala || 1), nP = Math.ceil(dtC / 0.1); for (var si = 0; si < nP; si++) K.tick(dtC / nP, e); if (R.pe && R.pe.querSair) R.pe.frear(dtC); camCarro(dt);
      if (K.manual) { var rm = "🕹️ " + R.dirNome(K.h); if (R.$("hc-rua").textContent !== rm) R.$("hc-rua").textContent = rm; }
      var nv = K.VELS[K.nivel] + " km/h · " + R.fmt("velN", { n: K.nivel + 1 }), hn = R.$("hc-nivel"); if (hn.textContent !== nv) hn.textContent = nv; /* t153u: sem reescrever o texto a cada quadro */
      var kmh = String(Math.round(Math.abs(K.v) * 3.6)), hk = R.$("hc-kmh"); if (hk.textContent !== kmh) hk.textContent = kmh;
      var rua = K.manual ? "🕹️ " + R.dirNome(K.h) : K.livre ? "🧭 " + R.dirNome(K.h) : (K.rua ? "🛣️ " + K.rua : ""); if (R.$("hc-rua").textContent !== rua) R.$("hc-rua").textContent = rua;
      var it = R.$("hc-int"), txt = K.intent ? (K.intent === "esq" ? "↰" : K.intent === "dir" ? "↱" : "↑") + (K.prox ? " " + N.km(Math.max(0, K.prox.d - K.s)) : "") : "";
      it.hidden = !txt; if (txt && it.textContent !== txt) it.textContent = txt;
      ["hc-esq", "hc-dir", "hc-frente"].forEach(function (id) { R.$(id).classList.toggle("on", K.intent === { "hc-esq": "esq", "hc-dir": "dir", "hc-frente": "frente" }[id]); });
      if (t - J.tLinha > 400) { J.tLinha = t; var pts = K.aFrente(); var s = R.map.getSource("afrente"); if (s) s.setData({ type: "Feature", geometry: { type: "LineString", coordinates: pts.map(function (x) { return [x[1], x[0]]; }) } }); }
      N.ciclo(K.p, K.h, false, Math.abs(K.v));
      if (R.olho && R.olho.on) R.olho.tick(); /* t222u: Olho da Águia também no carro */
    } else {
      if (J.esperandoPista) return;
      var c0 = chao(A.p);
      if (ctl.teclas["+"] || ctl.teclas["="] || ctl.teclas.shift) { ctl.setAcel(ctl.acel + dt * 0.5); A.ap.spd = false; }
      if (ctl.teclas["-"] || ctl.teclas.control) { ctl.setAcel(ctl.acel - dt * 0.5); A.ap.spd = false; }
      if (J.orbita) { camOrbita(dt / (J.escala || 1)); return; }
      A.tick(Math.min(3, dtB) * (J.escala || 1), e, c0); /* BP-22: dtR já vinha cortado em 0,5 s: abaixo de 2 fps avião/heli em câmera lenta */ /* t151u: até 1 s por quadro: num engasgo do mapa o avião segue onde estaria (antes parava no meio do caminho) */ camAviao(dt); nitroVisual(t); A.hud(J.layout); /* t148u: celular engasgando (quadro de 0,4 s) não deixa mais o avião em câmera lenta: a física anda o tempo real em passos de 20 ms */
      if (A.ap.spd) ctl.setAcel(ctl.acel);
      if (R.olho) R.olho.tick();
      if (t - (J.tAP || 0) > 250) { J.tAP = t; painelAP(); }
      var av = A.avisoAtual(); if (av !== J.ultAviso) { J.ultAviso = av; R.aviso(av); }
      N.ciclo(A.p, A.h, !A.solo, A.vel());
    }
    if (R.gps && t - (J.tGps || 0) > 250) { J.tGps = t; R.gps.tick(); }
    if (t - (J.tBus || 0) > 120) { J.tBus = t; desenharBussola(); verMissao(); if (R.som) R.som.tick(J.modo, A, K, ctl.acel); }
    if (t - (J.tClima || 0) > 30000) { J.tClima = t; if (R.clima) R.clima.atualizar(J.modo === "carro" ? K.p : A.p); }
    if (t - (J.tLuz || 0) > 60000) { J.tLuz = t; luz(false); }
    if (t - (J.tLuzP || 0) > 60000) { J.tLuzP = t; try { var pl = J.modo === "carro" ? K.p : A.p, Ql = q(), el = Ql.luz === "dia" ? 50 : Ql.luz === "noite" ? -25 : solElev(pl, new Date()); luzPredios(pl, el, R.clamp((el + 8) / 16, 0, 1)); } catch (x) {} } /* t148u: a luz dos prédios não depende do estilo "carregado" */
    if (t - J.tSalvar > 5000) { J.tSalvar = t; salvarPosicao(); }
  }
  /* ---------- piloto automático: painel ---------- */
  function painelAP() {
    var ap = A.ap, ft = Math.round((ap.alt ? ap.altAlvo : A.alt) * 3.28084 / 100) * 100;
    var ta = (ap.alt ? "AP " : "") + (ft >= 10000 ? "FL" + Math.round(ft / 100) : ft + " ft"), tv = (ap.spd ? "SPD " : "") + Math.round((ap.spd ? ap.spdAlvo : A.vel()) * 1.94384) + " kt";
    if (R.$("ha-alt-v").textContent !== ta) R.$("ha-alt-v").textContent = ta;
    if (R.$("ha-spd-v").textContent !== tv) R.$("ha-spd-v").textContent = tv;
    var on = ap.alt && ap.hdg; R.$("ha-ap").setAttribute("aria-pressed", String(on));
  }
  /* ---------- bússola de cidades ---------- */
  function desenharBussola() {
    var cv = R.$("bus-cv"); if (!cv || R.$("bussola").hidden) return;
    var dpr = Math.min(2, W.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    var c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    var carro = J.modo === "carro", p = carro ? K.p : A.p, hd = carro ? K.h : A.h, faixa = 200, px = w / faixa, cx0 = w / 2;
    var nomes = R.lang === "pt" ? ["N", "NE", "L", "SE", "S", "SO", "O", "NO"] : R.lang === "es" ? ["N", "NE", "E", "SE", "S", "SO", "O", "NO"] : ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    c.strokeStyle = "rgba(246,231,184,.7)"; c.fillStyle = "#f6e7b8"; c.textAlign = "center"; c.lineWidth = 1;
    for (var d = Math.ceil((hd - faixa / 2) / 15) * 15; d <= hd + faixa / 2; d += 15) {
      var x = cx0 + R.rel(R.norm(d), hd) * px, dn = R.norm(d), card = dn % 45 === 0;
      c.beginPath(); c.moveTo(x, h); c.lineTo(x, h - (card ? 9 : 5)); c.stroke();
      if (card) { c.font = (dn % 90 ? "600 9px" : "800 11px") + " system-ui,sans-serif"; c.fillStyle = dn === 0 ? "#ff8f8f" : "#f6e7b8"; c.fillText(nomes[dn / 45], x, h - 11); }
    }
    /* cidades: posição pelo rumo real até elas (recalculado a cada quadro) */
    var lug = (R.narra.bus || []).map(function (l) { return { nome: l.nome, d: R.dist(p, l.p), r: R.rel(R.rumo(p, l.p), hd), peso: l.peso }; })
      .filter(function (l) { return Math.abs(l.r) < faixa / 2; }).sort(function (a, b) { return b.peso - a.peso || a.d - b.d; });
    var ocup = []; c.font = "700 10px system-ui,sans-serif";
    lug.forEach(function (l) {
      var x = cx0 + l.r * px, txt = l.nome + " " + R.narra.km(l.d), tw = c.measureText(txt).width + 6, x0 = R.clamp(x - tw / 2, 1, w - tw - 1);
      if (ocup.some(function (o) { return x0 < o[1] && x0 + tw > o[0]; })) return; ocup.push([x0, x0 + tw]);
      c.fillStyle = l.peso >= 3 ? "rgba(241,199,91,.22)" : "rgba(255,255,255,.1)"; c.fillRect(x0, 2, tw, 14);
      c.fillStyle = l.peso >= 3 ? "#ffd977" : "#efe8ff"; c.textAlign = "left"; c.fillText(txt, x0 + 3, 13);
      c.fillRect(x - 0.5, 16, 1, 5);
    });
    /* alvo da missão */
    if (R.missao) {
      var rm = R.rel(R.rumo(p, R.missao.alvo.p), hd), xm = cx0 + R.clamp(rm, -faixa / 2 + 3, faixa / 2 - 3) * px;
      c.fillStyle = "#c58bff"; c.beginPath(); c.moveTo(xm, h - 2); c.lineTo(xm - 6, h - 14); c.lineTo(xm + 6, h - 14); c.closePath(); c.fill();
    }
    if (R.gps && R.gps.on && R.gps.dest) { /* destino do GPS */
      var rg = R.rel(R.rumo(p, R.gps.dest.p), hd), xg = cx0 + R.clamp(rg, -faixa / 2 + 3, faixa / 2 - 3) * px;
      c.fillStyle = "#5fb8ff"; c.beginPath(); c.arc(xg, h - 9, 5, 0, Math.PI * 2); c.fill(); c.fillStyle = "#fff"; c.fillRect(xg - 1, h - 11, 2, 4);
    }
    c.fillStyle = "#f1c75b"; c.beginPath(); c.moveTo(cx0, h - 1); c.lineTo(cx0 - 5, h - 8); c.lineTo(cx0 + 5, h - 8); c.closePath(); c.fill();
    c.font = "800 10px system-ui,sans-serif"; c.textAlign = "center"; c.fillStyle = "#fff"; c.fillText(String(Math.round(hd) % 360).padStart(3, "0") + "°", cx0, h - 11);
  }
  /* ---------- missões (waypoints): chegue a uma cidade/bairro real ---------- */
  /* carreira (como no MSFS 2024): no avião, passeio aéreo (sobrevoar), carga (pousar perto) ou resgate aeromédico (pousar perto, contra o relógio) */
  var TIPOS_M = ["passeio", "carga", "resgate"];
  function novaMissao(tipoForcado) {
    if (R.missao && !tipoForcado) { R.missao = null; R.$("bus-missao").classList.remove("on"); if (J.mAlvo) J.mAlvo.remove(); R.toast(R.t("missaoFim")); return; }
    var carro = J.modo === "carro", p = carro ? K.p : A.p, h = carro ? K.h : A.h, min = carro ? 700 : 8000, max = carro ? 4500 : 70000;
    var c = R.narra.lugaresDoMapa(p).filter(function (l) { return l.d > min && l.d < max && (carro || l.peso >= 2); });
    if (!c.length) c = R.narra.lugaresDoMapa(p).filter(function (l) { return l.d > min * 0.5; });
    if (!c.length) { R.toast(R.t("missaoSem"), 4000); return; }
    c.sort(function (a, b) { return Math.abs(R.rel(a.rumo, h)) - Math.abs(R.rel(b.rumo, h)) + (Math.random() - 0.5) * 90; });
    var l = c[0];
    var tipo = carro ? "chegar" : (tipoForcado || TIPOS_M[(R.salvo.pass.missoes || 0) % 3]);
    R.missao = { alvo: { nome: l.nome, p: l.p }, modo: J.modo, d0: l.d, t0: Date.now(), tipo: tipo, pouso: tipo === "carga" || tipo === "resgate", limite: tipo === "resgate" ? Math.round(l.d / (A.P().vr * 1.5) * 2.2 + 240) : 0 };
    R.$("bus-missao").classList.add("on");
    if (!J.mAlvo) { var el = R.el("div", "m-alvo", "🎯"); J.mAlvo = semOclusao(new maplibregl.Marker({ element: el, anchor: "bottom" })); }
    J.mAlvo.setLngLat([l.p[1], l.p[0]]).addTo(R.map);
    var f = R.fmt(carro ? "missaoNova" : "missao_" + tipo, { l: l.nome, d: R.narra.km(l.d), r: R.dirNome(l.rumo), m: Math.ceil(R.missao.limite / 60) }); R.toast(f, 6000); R.narra.mostrar(f, true);
  }
  J.novaMissao = novaMissao;
  function verMissao() {
    var M = R.missao; if (!M) return;
    if (M.limite && (Date.now() - M.t0) / 1000 > M.limite) { R.missao = null; R.$("bus-missao").classList.remove("on"); if (J.mAlvo) J.mAlvo.remove(); R.toast(R.t("missaoTempo"), 5000); R.narra.mostrar(R.t("missaoTempo"), true); return; }
    if (M.pouso) return; /* carga e resgate terminam no pouso (R.evento "pousou") */
    var carro = J.modo === "carro", p = carro ? K.p : A.p, d = R.dist(p, M.alvo.p);
    if (d > (carro ? 160 : 2500)) return;
    var seg = (Date.now() - M.t0) / 1000, pts = Math.round(M.d0 / (carro ? 20 : 200) + Math.max(0, 300 - seg / (carro ? 2 : 4)) / 3) + 10;
    var ps = R.salvo.pass; ps.pontos = (ps.pontos || 0) + pts; ps.missoes = (ps.missoes || 0) + 1; R.guardar();
    R.missao = null; R.$("bus-missao").classList.remove("on"); if (J.mAlvo) J.mAlvo.remove();
    var f = R.fmt("missaoOk", { l: M.alvo.nome, p: pts }); R.toast(f, 6000); R.narra.mostrar(f, true); R.passaporte(M.alvo.nome);
  }
  function salvarPosicao() {
    var c = J.modo === "carro", p = c ? K.p : A.p;
    R.salvo.pos = [+p[0].toFixed(5), +p[1].toFixed(5)]; R.salvo.h = Math.round(c ? K.h : A.h); R.salvo.modo = J.modo;
    R.salvo.posNome = N.aqui ? [N.aqui.bairro, N.aqui.cidade].filter(Boolean).join(", ") : R.salvo.posNome;
    R.salvo.tipo = A.tipo; R.salvo.assist = A.assist; R.salvo.inverter = A.inverter;
    R.salvo.pass.kmCarro = Math.round((R.salvo.pass.kmCarroBase || 0) + K.km); R.salvo.pass.kmVoo = Math.round((R.salvo.pass.kmVooBase || 0) + A.km);
    R.guardar();
  }
  W.addEventListener("pagehide", function () { if (J.rodando) salvarPosicao(); });

  /* ---------- eventos do voo e passaporte ---------- */
  R.evento = function (n, d) {
    if (n === "decolou") R.toast(R.t("decolou"), 3500);
    if (n === "pousou" && R.missao && R.missao.pouso && R.dist(A.p, R.missao.alvo.p) < 7000) {
      var M = R.missao, seg = (Date.now() - M.t0) / 1000, pts = Math.round(M.d0 / 300 + d.nota * 12 + (M.limite ? Math.max(0, M.limite - seg) / 6 : 0)) + 20;
      var pm = R.salvo.pass; pm.pontos = (pm.pontos || 0) + pts; pm.missoes = (pm.missoes || 0) + 1; R.guardar();
      R.missao = null; R.$("bus-missao").classList.remove("on"); if (J.mAlvo) J.mAlvo.remove();
      var fm = R.fmt("missaoOkPouso", { t: R.t("missao_" + M.tipo + "_n"), l: M.alvo.nome, n: String(d.nota).replace(".", R.lang === "en" ? "." : ","), p: pts }); setTimeout(function () { R.toast(fm, 7000); R.narra.mostrar(fm, true); }, 5200); R.passaporte(M.alvo.nome);
    }
    if (n === "pousou") {
      var ps = R.salvo.pass; ps.pousos++; ps.melhorPouso = Math.max(ps.melhorPouso || 0, d.nota); ps.pontos = (ps.pontos || 0) + Math.round(d.nota * 10); R.guardar();
      R.toast(R.fmt("pousou", { n: String(d.nota).replace(".", R.lang === "en" ? "." : ","), f: d.fpm }), 5000);
    }
    if (n === "terreno") R.aviso(R.t("terreno"), 2200);
    if (n === "bateu") {
      R.aviso(R.fmt("bateu", { f: d.fpm }), 3000);
      setTimeout(function () { var c0 = chao(A.p); A.noAr(A.p, A.h, 600, c0 == null ? A.terreno : c0); }, 1200);
    }
  };
  R.passaporte = function (cidade) {
    var ps = R.salvo.pass; if (!cidade || ps.cidades.indexOf(cidade) >= 0) return;
    ps.cidades.push(cidade); if (ps.cidades.length > 500) ps.cidades.shift(); R.guardar();
    if (ps.cidades.length > 1) R.toast(ps.cidades.length % 5 === 0 ? R.fmt("selo5", { n: ps.cidades.length }) : R.fmt("novaCidade", { c: cidade, n: ps.cidades.length }), 4000);
  };

  /* ---------- offline ---------- */
  /* t223u: "Salvar esta área" agora é a 💾 região pequena em volta do jogador (regioes.js); o painel 💾 tem P/M/G, espaço usado e a lista */
  J.salvarArea = function (tam) { return R.regiao.salvar(tam || "P"); };

  /* ---------- menu ---------- */
  function linhaOp(titulo, ops, atual, aoEscolher) {
    var d = R.el("div", "mn-l"); d.appendChild(R.el("b", null, titulo)); var g = R.el("div", "mn-g");
    ops.forEach(function (o) { var b = R.el("button", "mn-b", o[1]); b.type = "button"; b.setAttribute("aria-pressed", String(o[0] === atual)); b.addEventListener("click", function () { aoEscolher(o[0]); montarMenu(); }); g.appendChild(b); });
    d.appendChild(g); return d;
  }
  function montarMenu() {
    var mn = R.$("menu"); mn.textContent = "";
    var top = R.el("div", "mn-topo"); top.appendChild(R.el("h2", null, R.t("menuT"))); var x = R.el("button", "mn-x", "✕"); x.type = "button"; x.setAttribute("aria-label", R.t("fechar")); x.addEventListener("click", function () { abrirMenu(false); }); top.appendChild(x); mn.appendChild(top);
    var Q = q();
    mn.appendChild(linhaOp(R.t("mapa"), [[true, R.t("satelite")], [false, R.t("ruas")]], Q.sat, function (v) { Q.sat = v; R.guardar(); aplicarQualidade(); }));
    mn.appendChild(linhaOp(R.t("nitidez"), [["alta", R.t("nitAlta")], ["ultra", R.t("nitUltra")]], Q.nit, function (v) { Q.nit = v; R.guardar(); aplicarQualidade(); }));
    mn.appendChild(linhaOp("🧹 " + R.t("limpaT"), [[true, R.t("ligado")], [false, R.t("desligado")]], !!J.limpa, function (v) { if (J.limpa !== v) J.alternarLimpa(); }));
    mn.appendChild(linhaOp("⏱️ " + R.t("autoOcultar"), [[true, R.t("autoOn")], [false, R.t("autoOff")]], J.autoOcultar(), function (v) { R.salvo.autoOcultar = v; R.guardar(); acordar(); }));
    mn.appendChild(linhaOp(R.t("sons"), [[true, "🔊 " + R.t("ligado")], [false, "🔇 " + R.t("desligado")]], !!(R.som && R.som.on), function (v) { if (R.som && R.som.on !== v) R.som.alternar(); }));
    if (R.clima && R.clima.d) { var tp = R.el("div", "mn-l"); tp.appendChild(R.el("b", null, "🌦️ " + R.t("tempo"))); tp.appendChild(R.el("small", "mn-n", R.clima.descricao() + " · " + R.t("nuvens") + " " + Math.round(R.clima.d.nuvens) + "% (Open-Meteo)")); mn.appendChild(tp); }
    mn.appendChild(linhaOp(R.t("luz"), [["auto", "🕒 " + R.t("luzAuto")], ["dia", "☀️ " + R.t("luzDia")], ["noite", "🌙 " + R.t("luzNoite")]], Q.luz, function (v) { Q.luz = v; R.guardar(); luz(true); }));
    mn.appendChild(linhaOp("3D", [["relevo", (Q.relevo ? "✓ " : "") + R.t("relevo")], ["predios", (Q.predios ? "✓ " : "") + R.t("predios")]], null, function (v) { Q[v] = !Q[v]; if (v === "relevo") J.relevoSusp = false; if (v === "predios") { J.semPredios = false; J.prediosAlto = false; } R.guardar(); aplicarQualidade(); }));
    if (J.modo === "aviao") {
      mn.appendChild(linhaOp(R.t("aeronave"), [["caca", "🛩️ " + R.t("vCaca")], ["rapido", "💨 " + R.t("vRapido")], ["jato", "✈️ Liner"], ["leve", "Leve"], ["heli", "🚁 " + R.t("vHeli")]], A.tipo, function (v) { A.tipo = v; R.salvo.tipo = v; if (J.ini) { J.ini.v = v; R.salvo.ini = J.ini; } R.guardar(); mostrarHUD(); var c0 = chao(A.p); if (A.solo) A.naPista(A.p, A.h, c0 == null ? A.terreno : c0); else A.noAr(A.p, A.h, Math.max(300, A.alt - A.terreno), c0 == null ? A.terreno : c0); }));
      mn.appendChild(linhaOp(R.t("assist"), [[true, R.t("assistida")], [false, R.t("realista")]], A.assist, function (v) { A.assist = v; R.salvo.assist = v; R.guardar(); }));
      mn.appendChild(linhaOp(R.t("camera"), R.t("camNomes").map(function (n, i) { return [i, n]; }), A.cam, function (v) { A.cam = v; mostrarHUD(); }));
      mn.appendChild(linhaOp(R.t("inverter"), [[true, R.t("joyJogo")], [false, R.t("joyAviao")]], A.inverter, function (v) { A.inverter = v; R.salvo.inverter = v; R.guardar(); }));
      mn.appendChild(linhaOp(R.t("manobras"), [[false, R.t("manNormal")], [true, R.t("manRadical")]], A.radical, function (v) { A.radical = v; R.salvo.radical = v; R.guardar(); mostrarHUD(); }));
    }
    var ir = R.el("div", "mn-l"); ir.appendChild(R.el("b", null, R.t("irPara"))); var gi = R.el("div", "mn-g mn-lugares");
    var bl = R.el("button", "mn-b", R.t("minhaLoc")); bl.type = "button"; bl.addEventListener("click", function () { abrirMenu(false); irGPS(); }); gi.appendChild(bl);
    LUGARES.forEach(function (l) {
      var b = R.el("button", "mn-b", (J.modo === "aviao" ? "🛫 " : "🚗 ") + l.n); b.type = "button";
      b.addEventListener("click", function () { abrirMenu(false); irPara(l); }); gi.appendChild(b);
    });
    ir.appendChild(gi); mn.appendChild(ir);
    var of = R.el("div", "mn-l"); of.appendChild(R.el("b", null, R.t("offline"))); var go = R.el("div", "mn-g");
    var bs = R.el("button", "mn-b", "💾 " + R.t("regTitulo")); bs.type = "button"; bs.id = "mn-salvar"; bs.addEventListener("click", function () { abrirMenu(false); R.regiao.abrir(true); }); go.appendChild(bs);
    var bx = R.el("button", "mn-b", R.t("limpar")); bx.type = "button"; bx.addEventListener("click", function () { R.limparCache().then(montarMenu); }); go.appendChild(bx);
    of.appendChild(go); var cn = R.el("small", "mn-n", "…"); of.appendChild(cn); /* t501: sem modo offline (depende do SW da Lourdes) */
    var ps = R.salvo.pass, pa = R.el("div", "mn-l mn-pass"); pa.appendChild(R.el("b", null, "🏅 " + R.t("pass")));
    pa.appendChild(R.el("p", null, R.fmt("passTxt", { c: ps.cidades.length, kc: Math.round((ps.kmCarroBase || 0) + K.km), kv: Math.round((ps.kmVooBase || 0) + A.km), p: ps.pousos, m: ps.melhorPouso || "–" })));
    var sh = R.el("button", "mn-b mn-share", "↗ " + R.t("compartilhar")); sh.type = "button";
    sh.addEventListener("click", function () { var u = "https://lourdes.conhecimento-solar.workers.dev/rota/", t = R.t("shareTxt"); if (navigator.share) navigator.share({ title: "Solara Rota 5D", text: t, url: u }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(t + " " + u).then(function () { R.toast("✓"); }); });
    mn.appendChild(pa); /* t501 (Solara Bay): sem compartilhar */
    var cl = R.el("div", "mn-l"); cl.appendChild(R.el("b", null, R.t("classico")));
    var gc = R.el("div", "mn-g"); [["", "🗺️ Mapa do mundo"], ["rua", "🚗 Rua + Street View"], ["voar", "✈️ Voar"]].forEach(function (o) { var a = R.el("a", "mn-b", o[1]); a.href = "https://rede-de-app.conhecimento-solar.workers.dev/__mapa/" + (o[0] ? "?modo=" + o[0] : ""); a.target = "_blank"; a.rel = "noopener noreferrer"; gc.appendChild(a); });
    cl.appendChild(gc); /* t501: sem links externos no Solara Bay */
    mn.appendChild(R.el("p", "mn-teclas", R.t("teclas")));
    mn.appendChild(R.el("p", "mn-cred", "Mapa: © OpenStreetMap, OpenFreeMap/OpenMapTiles · Imagens: Esri, Maxar · Relevo: Mapzen/AWS · Rotas: OSRM · Lugares: Nominatim"));
  }
  function abrirMenu(v) { var mn = R.$("menu"); var ab = v == null ? mn.hidden : v; if (ab) montarMenu(); mn.hidden = !ab; R.$("t-menu").setAttribute("aria-expanded", String(ab)); }
  function irPara(l) {
    N.ultLugar = ""; N.ultTempo = 0;
    if (J.modo === "aviao") return J.naPista(l.ap);
    return K.comecar(l.p, l.h);
  }
  function irGPS() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(function (ps) { irPara({ p: [ps.coords.latitude, ps.coords.longitude], h: 0, ap: [ps.coords.latitude, ps.coords.longitude] }); }, function () { R.toast("GPS ✕"); }, { enableHighAccuracy: false, timeout: 10000 });
  }

  /* ---------- layout do HUD (sem sobreposição) ---------- */
  function layoutHUD() {
    var Wd = W.innerWidth, H = W.innerHeight, top = R.$("topo").getBoundingClientRect(), na = R.$("narra").getBoundingClientRect();
    var bu = R.$("bussola").getBoundingClientRect();
    var baseTopo = Math.max(top.bottom + 62, na.height ? na.bottom + 8 : 0, bu.height ? bu.bottom + 26 : 0); /* reserva narradora + bússola */
    var joy = R.$("joy").getBoundingClientRect(), bts = R.$("hud-aviao").getBoundingClientRect(), al = R.$("ha-alt").getBoundingClientRect(), sp = R.$("ha-spd").getBoundingClientRect(), vi = R.$("ha-vis").getBoundingClientRect();
    var baixo = Math.min(joy.top || H - 150, al.height ? al.top - 22 : H, sp.height ? sp.top - 22 : H, vi.height ? vi.top - 22 : H, H - 150);
    var adiR = R.clamp(Math.min(Wd * 0.11, 44), 30, 44);
    J.layout = { esq: 6, dir: Wd - 6, topoBus: null, topoAP: baseTopo - 6, meio: (baseTopo + 24 + baixo) / 2, altFita: R.clamp(baixo - baseTopo - 70, 110, 260), adiY: H - adiR - 70, adiR: adiR };
    /* t150u: o horizonte fica onde ficava antes de os botões ▲▼ subirem (eles agora abrem espaço para o analógico de manobras) */
    var alRef = D.body.classList.contains("cabine") || !al.height ? al.top : H - 206 - al.height, baixoAdi = Math.min(joy.top || H - 150, al.height ? alRef - 22 : H, sp.height ? sp.top - 22 : H, vi.height ? vi.top - 22 : H, H - 150);
    J.layout.adiY = Math.min(J.layout.adiY, baixoAdi + 40);
    J.layout.painel = Math.round(Math.min(sp.height ? sp.top : H, vi.height ? vi.top : H) - A.painelAltura(H) - 8); /* topo do painel G1000: telas acima dos controles da esquerda */
    J.layout.paisagem = Wd > H && H <= 520;
    if (J.layout.paisagem) { /* t213u: deitado — fitas fora das colunas de botões; G1000 embaixo, entre o analógico e os botões da direita */
      var ac = R.$("ha-acoes").getBoundingClientRect(), hv = R.$("ha-vis").getBoundingClientRect(), bt = D.querySelector(".ha-bts") ? D.querySelector(".ha-bts").getBoundingClientRect() : null, ha = R.$("ha-acel").getBoundingClientRect(), j2 = R.$("joy2").getBoundingClientRect(), nt = R.$("ha-nitro").getBoundingClientRect();
      J.layout.esq = Math.max(ac.right || 0, hv.right || 0, 110) + 8; J.layout.dir = Wd - Math.max(140, Wd - Math.min(al.left || Wd, ha.left || Wd) + 70);
      J.layout.painel = Math.round(H - A.painelAltura(H) - 4);
      var jx = joy.right || 150, bx = (bt && bt.width ? bt.left : (ha.left || Wd - 70) - 64);
      if (j2.width) bx = Math.min(bx, j2.left); if (nt.width) bx = Math.min(bx, nt.left); /* t150u: analógico de manobras e nitro ficam entre o painel e os botões */
      J.layout.painelX = Math.round(jx + 8); J.layout.painelW = Math.max(240, Math.round(bx - 8 - J.layout.painelX));
      var bb = bu.height ? bu.bottom : top.bottom + 50; J.layout.altFita = R.clamp(H - 80 - bb - 40, 90, 220);
      if (j2.width) J.layout.altFita = R.clamp(Math.min(J.layout.altFita, j2.top - 40 - bb - 30), 70, 220); /* a fita de altitude acaba acima do analógico de manobras */
      J.layout.meio = bb + 30 + J.layout.altFita / 2; J.layout.topoAP = bb + 14; J.layout.adiY = H - 64 - adiR - 6;
    } else { J.layout.painelX = null; J.layout.painelW = null; }
    void bts;
  }
  function aoGirar() { layoutHUD(); try { if (R.map) R.map.resize(); } catch (e) {} if (R.olho && R.olho.mapa) R.olho.mapa.resize(); }
  W.addEventListener("resize", aoGirar);
  W.addEventListener("orientationchange", function () { setTimeout(aoGirar, 250); setTimeout(aoGirar, 800); }); /* t213u: girar o telefone */
  if (W.screen && screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener("change", function () { setTimeout(aoGirar, 250); });

  /* ---------- teclado ---------- */
  R.aoTecla = function (k) {
    if (!J.rodando) return false;
    if (k === "v") { R.$("narra-voz").click(); return true; }
    if (k === "m") { novaMissao(); return true; }
    if (J.modo === "carro" && R.pe) {
      if (k === "f") { if (R.pe.on) R.pe.entrar(false); else R.pe.sair(); return true; } /* t153u: F = sair do carro / entrar */
      if (R.pe.on) return false; /* a pé: setas/WASD vão para o analógico */
    }
    if (J.modo === "carro") {
      if (k === "arrowleft" || k === "a") { K.virar("esq"); return true; }
      if (k === "arrowright" || k === "d") { K.virar("dir"); return true; }
      if (k === "r") { K.retorno(); return true; }
      if (k === "l") { R.$("hc-modo").click(); return true; }
      if (k === "+" || k === "=") { K.mudarNivel(1); return true; }
      if (k === "-") { K.mudarNivel(-1); return true; }
      return false;
    }
    if (k === "f") { R.$("ha-flap").click(); return true; }
    if (k === "g") { R.$("ha-trem").click(); return true; }
    if (k === "b") { R.$("ha-freio").click(); return true; }
    if (k === "c") { if (J.modo === "carro") trocarCamCarro(); else R.$("ha-cam").click(); return true; }
    if (k === "g" && J.modo !== "carro") { J.descerDirigir(); return true; }
    if (k === "pageup") { R.$("ha-subir").click(); return true; }
    if (k === "pagedown") { R.$("ha-descer").click(); return true; }
    if (k === "p") { R.$("ha-ap").click(); return true; }
    if (k === "i") { R.$("ha-vista").click(); return true; }
    if (k === "o") { R.$("ha-olho").click(); return true; }
    return false;
  };

  /* ---------- botões ---------- */
  function ligar() {
    R.$("hc-esq").addEventListener("click", function () { K.virar("esq"); });
    R.$("hc-dir").addEventListener("click", function () { K.virar("dir"); });
    R.$("hc-frente").addEventListener("click", function () { K.virar("frente"); });
    R.$("hc-volta").addEventListener("click", function () { K.retorno(); });
    R.$("hc-cam").addEventListener("click", function () { trocarCamCarro(); });
    /* t153u: gaveta ⋯ (comandos secundários do avião) e FLAP/TREM/FREIO que aparecem sozinhos perto do chão */
    J.abrirGaveta = function (v) { J.haAberto = v == null ? !J.haAberto : !!v; R.salvo.haAberto = J.haAberto; R.guardar(); D.body.classList.toggle("ha-aberto", J.haAberto); R.$("ha-mais").setAttribute("aria-expanded", String(J.haAberto)); try { layoutHUD(); if (J.modo !== "carro") A.hudTam(); } catch (e) {} return J.haAberto; };
    J.haAberto = !!R.salvo.haAberto; D.body.classList.toggle("ha-aberto", J.haAberto); R.$("ha-mais").setAttribute("aria-expanded", String(J.haAberto));
    R.$("ha-mais").addEventListener("click", function () { J.abrirGaveta(); });
    setInterval(function () { var pc = J.modo === "aviao" && (A.solo || A.alt - A.terreno < 150); if (pc !== D.body.classList.contains("perto-chao")) D.body.classList.toggle("perto-chao", pc); }, 500);
    R.$("ha-decolar-g").addEventListener("click", function () { R.$("ha-decolar").click(); R.$("ha-decolar-g").hidden = true; });
    setInterval(function () { /* t213u: no chão, de avião, botão grande "Decolar" (1 toque); trem que recolheu sozinho atualiza o botão */
      var g = R.$("ha-decolar-g"), mostra = J.modo === "aviao" && A.solo && !A.autoDecolar && A.V < 8 && !J.orbita && D.body.classList.contains("jogando");
      if (g.hidden === mostra) { g.hidden = !mostra; R.$("ha-decolar-g-t").textContent = R.t("decolarG"); g.setAttribute("aria-label", R.t("decolarGAria")); }
      if (J.modo === "aviao" && R.$("ha-trem").classList.contains("on") !== !!A.trem) atualizarBotoesAviao();
    }, 400);
    R.$("ha-decolar").addEventListener("click", function () {
      if (J.orbita) return; var ok = A.decolarRapido();
      R.toast(R.t(A.P().heli ? "decolarHeli" : ok ? "decolarRap" : "potMax"), 2600); painelAP();
    });
    R.$("ha-teto").addEventListener("click", function () {
      if (J.orbita) return; if (A.solo && !A.P().heli) { A.decolarRapido(); }
      var a = A.subirTeto(); if (A.solo && A.P().heli) R.ctl.setAcel(0.85);
      R.toast(R.fmt("subindoTeto", { a: Math.round(a * 3.28084 / 100) * 100 }), 2600); painelAP();
    });
    R.$("ha-orbita").addEventListener("click", function () { J.alternarOrbita(); });
    R.$("ha-radical").addEventListener("click", function () { A.radical = !A.radical; R.salvo.radical = A.radical; R.guardar(); mostrarHUD(); R.toast(R.t(A.radical ? "radicalOn" : "radicalOff"), 2400); });
    if (R.gps) R.gps.ligar();
    R.$("ha-dirigir").addEventListener("click", function () { J.descerDirigir(); });
    R.$("hc-mais").addEventListener("click", function () { K.mudarNivel(1); });
    R.$("hc-menos").addEventListener("click", function () { K.mudarNivel(-1); });
    R.$("t-carro").addEventListener("click", function () { if (J.modo !== "carro") J.paraCarro(A.p, A.h); });
    R.$("t-aviao").addEventListener("click", function () { if (J.modo !== "aviao") J.paraAviao(); });
    R.$("t-menu").addEventListener("click", function () { abrirMenu(); });
    R.$("t-offline").addEventListener("click", function () { R.regiao.abrir(); });
    var voz = function () { var v = N.alternarVoz(); ["narra-voz", "bus-voz"].forEach(function (id) { R.$(id).textContent = v ? "🔊" : "🔇"; R.$(id).setAttribute("aria-pressed", String(v)); }); R.toast(v ? "🔊" : "🔇", 900); };
    R.$("narra-voz").addEventListener("click", voz); R.$("bus-voz").addEventListener("click", voz);
    R.$("bus-missao").addEventListener("click", function () { novaMissao(); });
    R.$("hc-modo").addEventListener("click", function () { var on = K.alternarManual(); botaoModo(); R.toast(R.t(on ? "manualOn" : "manualOff"), 3000); });
    /* ALT ▲▼ e SPD −/+: um toque = um passo; segurando, repete (como o seletor de altitude do Infinite Flight) */
    var repetir = function (id, fn) {
      var b = R.$(id), tm = null, ult = 0, para = function () { clearTimeout(tm); tm = null; b.classList.remove("on"); };
      b.addEventListener("pointerdown", function (ev) { ev.preventDefault(); b.classList.add("on"); ult = Date.now(); fn(); var vai = function () { fn(); tm = setTimeout(vai, 260); }; tm = setTimeout(vai, 450); try { b.setPointerCapture(ev.pointerId); } catch (x) {} });
      ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (n) { b.addEventListener(n, para); });
      b.addEventListener("click", function () { if (Date.now() - ult > 600) fn(); }); /* teclado / leitor de tela */
    };
    repetir("ha-subir", function () { if (A.solo) return R.toast(R.t("dicaDecolar"), 4000); var a = A.mudarAlt(1); R.toast(R.fmt("altAlvo", { a: Math.round(a * 3.28084 / 100) * 100 }), 1100); painelAP(); });
    repetir("ha-descer", function () { if (A.solo) return; var a = A.mudarAlt(-1); R.toast(R.fmt("altAlvo", { a: Math.round(a * 3.28084 / 100) * 100 }), 1100); painelAP(); });
    repetir("ha-vmais", function () { var v = A.mudarVel(1); R.toast(R.fmt("velAlvo", { v: Math.round(v * 1.94384) }), 1100); painelAP(); });
    repetir("ha-vmenos", function () { var v = A.mudarVel(-1); R.toast(R.fmt("velAlvo", { v: Math.round(v * 1.94384) }), 1100); painelAP(); });
    R.$("ha-ap").addEventListener("click", function () { if (A.solo) return R.toast(R.t("dicaDecolar"), 4000); var on = A.alternarAP(); R.toast(R.t(on ? "apOn" : "apOff"), 3500); painelAP(); });
    R.$("ha-acel").addEventListener("pointerdown", function () { A.ap.spd = false; });
    R.$("ha-vista").addEventListener("click", function () { A.cam = A.cam === 1 ? 0 : 1; mostrarHUD(); R.toast(R.t(A.cam === 1 ? "dentro" : "fora"), 1800); });
    R.$("narra").addEventListener("click", function (ev) { if (ev.target.id !== "narra-voz") { var f = N.frase(true); if (f) N.mostrar(f, true); } });
    R.$("ha-flap").addEventListener("click", function () { A.flap = (A.flap + 1) % 3; R.$("ha-flap").textContent = "FLAP " + A.flap; });
    R.$("ha-trem").addEventListener("click", function () { if (!A.solo) A.trem = !A.trem; R.$("ha-trem").textContent = (R.lang === "en" ? "GEAR " : R.lang === "es" ? "TREN " : "TREM ") + (A.trem ? "▼" : "▲"); R.$("ha-trem").classList.toggle("on", A.trem); });
    R.$("ha-freio").addEventListener("click", function () { A.freio = !A.freio; R.$("ha-freio").classList.toggle("on", A.freio); });
    R.$("ha-cam").addEventListener("click", function () { A.cam = (A.cam + 1) % 4; mostrarHUD(); R.toast("🎥 " + R.t("camNomes")[A.cam], 1200); });
    W.addEventListener("offline", function () { R.toast(R.t("semRede"), 4000); });
    R.$("cred").addEventListener("click", function () { abrirMenu(true); });
  }
  function botaoModo() { var b = R.$("hc-modo"); b.textContent = K.manual ? "🕹️" : "🛣️"; b.setAttribute("aria-pressed", String(K.manual)); }
  function atualizarBotoesAviao() {
    R.$("ha-flap").textContent = "FLAP " + A.flap;
    R.$("ha-trem").textContent = (R.lang === "en" ? "GEAR " : R.lang === "es" ? "TREN " : "TREM ") + (A.trem ? "▼" : "▲"); R.$("ha-trem").classList.toggle("on", A.trem);
    R.$("ha-freio").classList.toggle("on", A.freio);
  }

  /* ---------- início ---------- */
  /* ---------- t148u: tela limpa e botões que se escondem sozinhos ---------- */
  J.limpa = !!R.salvo.limpa;
  function aplicarLimpa(avisar) {
    D.body.classList.toggle("limpa", J.limpa); var b = R.$("t-limpa");
    if (b) { b.setAttribute("aria-pressed", String(J.limpa)); b.textContent = J.limpa ? "▢" : "▣"; b.setAttribute("aria-label", R.t("limpaT")); b.title = R.t("limpaT"); }
    if (avisar) R.toast(R.t(J.limpa ? "limpaOn" : "limpaOff"), 2200);
    try { layoutHUD(); if (J.modo !== "carro") A.hudTam(); } catch (e) {}
  }
  J.alternarLimpa = function () { J.limpa = !J.limpa; R.salvo.limpa = J.limpa; R.guardar(); acordar(); aplicarLimpa(true); return J.limpa; };
  J.autoOcultar = function () { return R.salvo.autoOcultar !== false; };
  J.tToque = Date.now();
  function acordar() { J.tToque = Date.now(); if (D.body.classList.contains("ocioso")) D.body.classList.remove("ocioso"); }
  ["pointerdown", "keydown", "wheel"].forEach(function (n) { D.addEventListener(n, acordar, { capture: true, passive: true }); });
  J.verOcioso = function () {
    var abertos = ["menu", "regioes", "chat", "gps"].some(function (id) { var e = R.$(id); return e && !e.hidden; });
    var andando = J.modo === "carro" ? Math.abs(K.v) > 2 : !A.solo && !J.esperandoPista;
    var pode = J.rodando && J.autoOcultar() && andando && !abertos && !(R.olho && R.olho.on) && !D.hidden;
    var quer = pode && Date.now() - J.tToque > 6000;
    if (quer !== D.body.classList.contains("ocioso")) D.body.classList.toggle("ocioso", quer);
  };
  setInterval(function () { try { J.verOcioso(); } catch (e) {} }, 500);
  if (R.$("t-limpa")) R.$("t-limpa").addEventListener("click", function () { J.alternarLimpa(); });
  aplicarLimpa(false);

  function comecar(modoForcado) {
    var I = J.ini; if (modoForcado === "aviao" && I.v === "carro") I.v = "jato"; if (modoForcado === "carro") I.v = "carro";
    var carro = I.v === "carro", l = abLugar();
    if (!carro) { A.tipo = I.v; R.salvo.tipo = I.v; }
    R.salvo.ini = I; R.guardar();
    R.$("ab-status").textContent = R.t("carregando"); if (R.som) R.som.iniciar();
    if (W.speechSynthesis) { try { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance("")); } catch (e) {} } /* libera a voz com o toque */
    var go = function (L) {
      R.salvo.pass.kmCarroBase = R.salvo.pass.kmCarro || 0; R.salvo.pass.kmVooBase = R.salvo.pass.kmVoo || 0;
      K.p = L.p.slice(); K.h = L.h || 0; A.p = L.p.slice(); A.h = L.h || 0;
      if (!R.map) criarMapa(L.p, carro ? { zoom: 19.5, pitch: 70, bearing: L.h || 0 } : { zoom: 15.5, pitch: 70, bearing: L.h || 0 });
      R.$("abertura").hidden = true; D.body.classList.add("jogando");
      J.rodando = true; requestAnimationFrame(laco);
      var pronto = function () {
        if (!carro) {
          J.modo = "aviao"; mostrarHUD();
          var pr;
          if (L.aero) pr = I.pos === "portao" ? J.noPortao(L.ap) : J.naPista(L.ap);
          else if (A.P().heli) { var c0 = chao(L.p); A.naPista(L.p, L.h || 0, c0 == null ? 0 : c0); pr = Promise.resolve(); R.toast(R.t("heliDica"), 7000); }
          else pr = Promise.resolve(A.noAr(L.p, L.h || 0, 600, chao(L.p) || 0));
          pr.then(atualizarBotoesAviao);
        } else { J.modo = "carro"; mostrarHUD(); K.comecar(L.p, L.h); }
        layoutHUD();
      };
      if (J.mapaPronto) pronto(); else R.map.once("load", pronto);
    };
    if (l) go(l);
    else if (navigator.geolocation) navigator.geolocation.getCurrentPosition(function (ps) { var p = [ps.coords.latitude, ps.coords.longitude]; go({ p: p, h: 0, ap: p }); }, function () { go({ n: LUGARES[0].n, p: LUGARES[0].p, ap: LUGARES[0].ap, h: LUGARES[0].h }); }, { timeout: 8000 });
    else go({ p: LUGARES[0].p, ap: LUGARES[0].ap, h: LUGARES[0].h });
  }
  function iniciar() {
    textos(); ctl.iniciar(); A.hudIniciar(); R.chat.iniciar(); ligar();
    K.nivel = R.salvo.nivelCarro == null ? 2 : R.salvo.nivelCarro; A.tipo = R.salvo.tipo || "jato"; A.assist = R.salvo.assist !== false; if (!R.salvo.joyV2) { R.salvo.joyV2 = 1; R.salvo.inverter = true; } A.inverter = !!R.salvo.inverter; A.radical = !!R.salvo.radical; /* t204u: no celular, joystick para cima = subir (como nos jogos) */
    R.$("narra-voz").textContent = R.$("bus-voz").textContent = N.voz ? "🔊" : "🔇"; botaoModo();
    abLigar(); abSync();
    /* t501: sem service worker dentro do Solara Bay */
    var m = /[?&]auto=(carro|aviao)/.exec(location.search); if (m && /[?&]miami=1/.test(location.search)) J.ini.lugar = { tipo: "busca", n: "Miami Beach", p: [25.7907, -80.1300] }; /* t501: aberto pelo celular do Solara Bay: decola sobre Miami Beach */ if (m) comecar(m[1]);
  }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
