/* Solara Rota 5D · narradora: diz a cidade/bairro onde você está (Nominatim, com cache e no máximo 1 pedido a cada 1,5 s),
   o que vem à frente e as cidades em volta (lidas dos rótulos do próprio mapa, sem pedidos extras). Voz do aparelho em PT/EN/ES. */
(function () {
  "use strict";
  var R = window.Rota, W = window, LS = W.localStorage;
  var N = R.narra = { voz: R.salvo.voz !== false, aqui: null, frente: [], perto: [], ultFala: "", ultTempo: 0, ultLugar: "", ultFrente: "", ultPerto: "", texto: "" };
  var CACHE_GEO = "solara-rota.geo", geo = {};
  try { geo = JSON.parse(LS.getItem(CACHE_GEO) || "{}") || {}; } catch (e) { geo = {}; }
  var ultPedido = 0, pedindo = false;
  function chaveGeo(p, z) { var f = z >= 14 ? 100 : 40; return z + ":" + Math.round(p[0] * f) / f + "," + Math.round(p[1] * f) / f; }
  function guardarGeo() { var ks = Object.keys(geo); if (ks.length > 600) ks.slice(0, ks.length - 500).forEach(function (k) { delete geo[k]; }); try { LS.setItem(CACHE_GEO, JSON.stringify(geo)); } catch (e) {} }
  /* onde estou: Nominatim reverso (política de uso: pouco volume, cache, 1 pedido por vez) */
  N.ondeEstou = function (p, z) {
    var k = chaveGeo(p, z);
    if (geo[k]) return Promise.resolve(geo[k]);
    if (pedindo || Date.now() - ultPedido < 1500 || !R.online()) return Promise.resolve(null);
    pedindo = true; ultPedido = Date.now();
    var url = "https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=" + z + "&addressdetails=1&accept-language=" + R.bcp + "&lat=" + p[0].toFixed(5) + "&lon=" + p[1].toFixed(5);
    return fetch(url, { credentials: "omit" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      pedindo = false; if (!d || !d.address) return null;
      var a = d.address;
      var o = { bairro: a.suburb || a.neighbourhood || a.quarter || a.city_district || a.village || a.hamlet || "", cidade: a.city || a.town || a.municipality || a.village || a.county || "", estado: a.state || a.region || "", pais: a.country || "", agua: !a.city && !a.town && !a.state && !a.country };
      if (o.bairro === o.cidade) o.bairro = "";
      geo[k] = o; guardarGeo(); return o;
    }).catch(function () { pedindo = false; return null; });
  };
  /* cidades e bairros dos rótulos do mapa: nome, distância e direção */
  N.lugaresDoMapa = function (p) {
    var m = R.map; if (!m || !m.getSource("openmaptiles")) return [];
    var fs = [];
    try { fs = m.querySourceFeatures("openmaptiles", { sourceLayer: "place" }); } catch (e) { return []; }
    var vistos = {}, out = [];
    fs.forEach(function (f) {
      var pr = f.properties || {}, cl = pr["class"];
      if (!/^(city|town|village|suburb|neighbourhood|quarter)$/.test(cl || "")) return;
      var nome = pr["name:" + R.lang] || pr.name_int || pr.name; if (!nome || vistos[nome]) return;
      var c = f.geometry && f.geometry.coordinates; if (!c || f.geometry.type !== "Point") return;
      vistos[nome] = 1;
      var q = [c[1], c[0]], d = R.dist(p, q);
      out.push({ nome: nome, classe: cl, d: d, rumo: R.rumo(p, q), p: q, peso: { city: 4, town: 3, village: 2, suburb: 2, quarter: 1, neighbourhood: 1 }[cl] || 1 });
    });
    return out;
  };
  function km(d) { return d < 950 ? Math.round(d / 50) * 50 + " m" : (d < 9500 ? (Math.round(d / 100) / 10).toFixed(1).replace(".", R.lang === "en" ? "." : ",") : Math.round(d / 1000)) + " km"; }
  N.km = km;
  /* atualiza o que a narradora sabe; voando, olha mais longe */
  N.atualizar = function (p, h, voando, vel) {
    var lug = N.lugaresDoMapa(p), alcance = voando ? R.clamp(vel * 90, 4000, 60000) : R.clamp(vel * 60, 900, 6000);
    var minClasse = voando ? 2 : 1;
    N.frente = lug.filter(function (l) { return l.d > 250 && l.d < alcance * 1.6 && Math.abs(R.rel(l.rumo, h)) < 30 && l.peso >= minClasse; })
      .sort(function (a, b) { return a.d - b.d; }).slice(0, 2);
    N.perto = lug.filter(function (l) { return l.peso >= (voando ? 3 : 2) && l.d > 600; }).sort(function (a, b) { return (a.d / a.peso) - (b.d / b.peso); }).slice(0, 3);
    /* lados (como o RFS/GeoFS não fazem: a narradora diz o que fica à esquerda e à direita) e a lista da bússola de cidades */
    var lado = function (a, b) { return lug.filter(function (l) { var r = R.rel(l.rumo, h); return r > a && r < b && l.d > 400 && l.d < alcance * 2 && l.peso >= (voando ? 3 : 2); }).sort(function (x, y) { return (x.d / x.peso) - (y.d / y.peso); })[0] || null; };
    N.esq = lado(-140, -35); N.dir = lado(35, 140);
    var vb = {}; N.bus = lug.filter(function (l) { return l.d > 300 && l.d < alcance * 3 && l.peso >= minClasse; })
      .sort(function (a, b) { return (a.d / a.peso) - (b.d / b.peso); }).filter(function (l) { if (vb[l.nome]) return false; vb[l.nome] = 1; return true; }).slice(0, 14);
    return N.ondeEstou(p, voando ? 10 : 14).then(function (o) { if (o) N.aqui = o; return N.aqui; });
  };
  N.frase = function (forcar) {
    var a = N.aqui, partes = [], lugar = a ? (a.agua ? R.t("sobreAgua") : [a.bairro, a.cidade].filter(Boolean).join(", ")) : "";
    if (lugar && (lugar !== N.ultLugar || forcar)) { partes.push(R.fmt("voceEsta", { l: lugar + (a.estado && a.estado !== a.cidade ? " · " + a.estado : "") })); N.ultLugar = lugar; }
    var fr = N.frente.map(function (l) { return l.nome + " (" + km(l.d) + ")"; }).join(", ");
    var frKey = N.frente.map(function (l) { return l.nome; }).join("|");
    if (fr && (frKey !== N.ultFrente || forcar)) { partes.push(R.fmt("aFrente", { l: fr })); N.ultFrente = frKey; }
    var lk = (N.esq ? N.esq.nome : "") + "|" + (N.dir ? N.dir.nome : "");
    if ((N.esq || N.dir) && (lk !== N.ultLados || forcar)) {
      var ls = []; if (N.esq) ls.push(R.fmt("ladoEsq", { l: N.esq.nome, d: km(N.esq.d) })); if (N.dir) ls.push(R.fmt("ladoDir", { l: N.dir.nome, d: km(N.dir.d) }));
      partes.push(ls.join("; ") + "."); N.ultLados = lk;
    }
    var pk = N.perto.map(function (l) { return l.nome; }).join("|");
    if (N.perto.length && (pk !== N.ultPerto || forcar)) {
      partes.push(R.fmt("emVolta", { l: N.perto.map(function (l) { return l.nome + " " + R.fmt("aDir", { d: km(l.d), r: R.dirNome(l.rumo) }); }).join("; ") }));
      N.ultPerto = pk;
    }
    return partes.join(" ");
  };
  N.mostrar = function (txt, falar) {
    if (!txt) return; N.texto = txt; R.$("narra-t").textContent = txt; R.$("narra").hidden = false;
    if (falar && N.voz) N.falar(txt);
  };
  var vozEsc = null;
  function escolherVoz() {
    if (!W.speechSynthesis) return null;
    var vs = speechSynthesis.getVoices().filter(function (v) { return (v.lang || "").toLowerCase().indexOf(R.lang) === 0; });
    vozEsc = vs.filter(function (v) { return /female|feminina|luciana|francisca|maria|google|samantha|monica|paulina/i.test(v.name); })[0] || vs[0] || null;
    return vozEsc;
  }
  if (W.speechSynthesis) speechSynthesis.onvoiceschanged = escolherVoz;
  N.falar = function (txt) {
    if (!W.speechSynthesis || !N.voz) return;
    try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(txt); u.lang = R.bcp; u.rate = 1.02; u.pitch = 1.05; var v = vozEsc || escolherVoz(); if (v) u.voice = v; speechSynthesis.speak(u); } catch (e) {}
  };
  N.alternarVoz = function () { N.voz = !N.voz; R.salvo.voz = N.voz; R.guardar(); if (!N.voz && W.speechSynthesis) speechSynthesis.cancel(); return N.voz; };
  /* chamado pelo laço do jogo: no máximo uma fala a cada 22 s, só com novidade (sem repetir) */
  N.ciclo = function (p, h, voando, vel) {
    var agora = Date.now();
    if (agora - (N._ult || 0) < 6000) return; N._ult = agora;
    N.atualizar(p, h, voando, vel).then(function () {
      if (Date.now() - N.ultTempo < 22000 && N.ultTempo) return;
      var f = N.frase(false); if (!f) return;
      N.ultTempo = Date.now(); N.mostrar(f, true);
      if (N.aqui && N.aqui.cidade) R.passaporte && R.passaporte(N.aqui.cidade);
    });
  };
})();
