/* Solara Rota 5D · t223u · 💾 Salvar região: guarda no aparelho (Cache Storage, dentro do jogo) a área em volta do jogador
   — satélite nítido, ruas e prédios 3D (vetor z14 do OpenStreetMap), relevo, fontes e ícones do mapa e os arquivos do jogo —
   para jogar sem internet com carro, avião e helicóptero. Cada região tem um cache próprio ("solara-rota-reg-<id>"),
   fora da limpeza automática do cache comum (LRU de 9000 pedaços) e fora da limpeza do service worker (só apaga "lourdes-*"). */
(function () {
  "use strict";
  var R = window.Rota, W = window, D = document, J = R.jogo;
  var PREF = "solara-rota-reg-";
  var ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/";
  var DEM = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/";
  /* tamanhos (medidos no t223u: ~11 KB por pedaço de satélite, ~140 KB por pedaço de ruas/prédios z14)
     r = raio (km) da área nítida; sat = [zoom, raio km] por faixa; voo = raio (km) da visão de cima (satélite até z14 e ruas até z12) */
  var TAM = {
    P: { r: 1.5, sat: [[19, 1.5], [18, 1.5]], voo: 8 },
    M: { r: 3, sat: [[19, 1], [18, 3], [17, 3]], voo: 15 },
    G: { r: 6, sat: [[19, 0.8], [18, 3], [17, 6], [16, 6]], voo: 25 }
  };
  var G = R.regiao = { lista: function () { return R.salvo.regioes || (R.salvo.regioes = []); }, rodando: null, TAM: TAM };

  function bbox(c, km) { var dl = km / 111.32, dg = km / (111.32 * Math.max(0.2, Math.cos(c[0] * Math.PI / 180))); return [c[1] - dg, c[0] - dl, c[1] + dg, c[0] + dl]; }
  function posAtual() {
    if (J.modo === "carro" && R.carro && R.carro.p) return R.carro.p.slice();
    if (R.aviao && R.aviao.p) return R.aviao.p.slice();
    var m = R.map && R.map.getCenter(); return m ? [m.lat, m.lng] : [0, 0];
  }
  /* URLs da região (sem repetir) */
  function vtModelo() {
    var s = R.map && R.map.getSource("openmaptiles"), t = (s && s.tiles && s.tiles[0]) || "";
    return t.replace("rc://", "https://");
  }
  G.urls = function (c, tam) {
    var T = TAM[tam] || TAM.M, out = [], visto = {}, vt = vtModelo();
    function add(u) { if (u && !visto[u]) { visto[u] = 1; out.push(u); } }
    function cada(km, z, fn) { R.tilesDaArea(bbox(c, km), z).forEach(function (t) { fn(t[0], t[1], t[2]); }); }
    var zs = {};
    T.sat.forEach(function (f) { zs[f[0]] = Math.max(zs[f[0]] || 0, f[1]); });
    for (var z = 18; z >= 15; z--) zs[z] = Math.max(zs[z] || 0, zs[z + 1] || 0, z <= 16 ? T.r : 0); /* cada zoom cobre pelo menos a área do zoom acima (sem buraco no meio) */
    Object.keys(zs).forEach(function (k) { if (zs[k] > 0) cada(zs[k], +k, function (z, x, y) { add(ESRI + z + "/" + y + "/" + x); }); });
    for (z = 5; z <= 14; z++) cada(z <= 9 ? T.voo * 2 : T.voo, z, function (z, x, y) { add(ESRI + z + "/" + y + "/" + x); });
    if (vt) {
      for (z = 5; z <= 14; z++) cada(z <= 12 ? Math.min(T.voo, 12) : T.r, z, function (z, x, y) { add(vt.replace("{z}", z).replace("{x}", x).replace("{y}", y)); });
    }
    for (z = 6; z <= 14; z++) cada(z <= 11 ? T.voo : T.r, z, function (z, x, y) { add(DEM + z + "/" + x + "/" + y + ".png"); });
    return out;
  };
  /* arquivos do jogo e do estilo (fontes, ícones, TileJSON) — os que o mapa já usou estão no cache comum */
  function extras() {
    var u = ["https://tiles.openfreemap.org/planet"];
    ["", "@2x"].forEach(function (s) { ["json", "png"].forEach(function (e) { u.push("https://tiles.openfreemap.org/sprites/ofm_f384/ofm" + s + "." + e); }); });
    return u;
  }
  function casca() {
    var u = ["", "estilo.json", "lib/maplibre-gl-csp-worker.js" + (R.versao ? "?v=" + R.versao : "")];
    D.querySelectorAll("script[src],link[rel=stylesheet][href]").forEach(function (e) { var s = e.getAttribute("src") || e.getAttribute("href"); if (s && s.indexOf("") === 0) u.push(s); });
    ["aviao-traseira", "caca-traseira", "carro-topo", "carro-traseira", "heli-traseira", "icone-192"].forEach(function (n) { u.push("img/" + n + ".webp"); });
    return u;
  }
  /* passa pelos arquivos do jogo uma vez (o service worker guarda cada um ao ver o pedido) */
  G.guardarCasca = function () {
    if (!navigator.serviceWorker || !navigator.serviceWorker.controller) return Promise.resolve(0);
    return Promise.all(casca().map(function (u) { return fetch(u, { credentials: "same-origin" }).then(function (r) { return r.ok ? 1 : 0; }, function () { return 0; }); })).then(function (a) { return a.reduce(function (s, x) { return s + x; }, 0); });
  };

  /* bytes médios medidos (t223u, Copacabana): satélite ~11 KB, ruas/prédios ~120 KB, relevo ~80 KB */
  G.estimar = function (us) { return us.reduce(function (s, u) { return s + (/arcgisonline/.test(u) ? 11500 : /\.pbf$/.test(u) ? 120000 : /terrarium/.test(u) ? 80000 : 20000); }, 0); };
  G.armazenamento = function () {
    var est = navigator.storage && navigator.storage.estimate ? navigator.storage.estimate() : Promise.resolve({});
    var per = navigator.storage && navigator.storage.persisted ? navigator.storage.persisted() : Promise.resolve(false);
    return Promise.all([est.catch(function () { return {}; }), per.catch(function () { return false; })]).then(function (a) { return { usado: a[0].usage || 0, cota: a[0].quota || 0, persistente: !!a[1] }; });
  };
  function pedirPersistente() { try { return navigator.storage && navigator.storage.persist ? navigator.storage.persist().catch(function () { return false; }) : Promise.resolve(false); } catch (e) { return Promise.resolve(false); } }

  function nomeAqui(c) {
    var N = R.narra; var n = N && N.aqui ? [N.aqui.bairro, N.aqui.cidade].filter(Boolean).join(", ") : "";
    return n || (c[0].toFixed(3) + ", " + c[1].toFixed(3));
  }
  function mb(b) { return (b / 1048576).toFixed(b < 10485760 ? 1 : 0) + " MB"; }
  G.mb = mb;

  /* salva: copia o que já está no cache do aparelho e baixa o resto (6 ao mesmo tempo) */
  G.salvar = function (tam, opt) {
    opt = opt || {};
    if (G.rodando) return Promise.resolve({ feitos: 0, erros: 0, total: 0, ocupado: true });
    if (!W.caches) { R.toast(R.t("regSemCache"), 5000); return Promise.resolve({ feitos: 0, erros: 0, total: 0 }); }
    var c = opt.centro || posAtual(), id = Date.now().toString(36), nome = PREF + id, t0 = Date.now();
    var urls = G.urls(c, tam).concat(extras()), total = urls.length, feitos = 0, erros = 0, bytes = 0, i = 0, parar = false, porTipo = { sat: 0, vt: 0, dem: 0, outros: 0 };
    var vt = vtModelo(), ver = (/\/planet\/([^/]+)\//.exec(vt) || [])[1] || "";
    var est = { tam: tam, total: total, feitos: 0, erros: 0, bytes: 0, parar: function () { parar = true; } };
    G.rodando = est; pedirPersistente(); R.$("t-offline").classList.add("on"); desenhar();
    function conta(n, u) { porTipo[/arcgisonline/.test(u) ? "sat" : /\.pbf$/.test(u) ? "vt" : /terrarium/.test(u) ? "dem" : "outros"] += n; }
    function passo() {
      est.feitos = feitos; est.erros = erros; est.bytes = bytes; desenhar();
      R.toast(R.fmt("regSalvando", { p: Math.round((feitos + erros) / total * 100), mb: mb(bytes) }), 4000);
    }
    var sw = navigator.serviceWorker && navigator.serviceWorker.controller;
    est.sw = !!sw;
    /* 1) pelo service worker (lotes de 150: baixa fora da tela do jogo; o jogo continua leve e o ⏹ responde rápido) */
    function porSW() {
      return new Promise(function (ok) {
        function lote() {
          if (parar || i >= total) return ok();
          var parte = urls.slice(i, i + 150); i += parte.length;
          var ch = new MessageChannel(), fim = false, t = setTimeout(function () { if (!fim) { fim = true; erros += parte.length; passo(); lote(); } }, 240000);
          ch.port1.onmessage = function (ev) {
            if (fim) return; fim = true; clearTimeout(t); var r = ev.data || {};
            if (!feitos && !r.feitos && r.erros) { i -= parte.length; sw = null; est.sw = false; return ok(); } /* service worker sem acesso aos mapas (CSP antiga/navegador): segue pela página */
            feitos += r.feitos || 0; erros += r.erros || 0; bytes += r.bytes || 0;
            Object.keys(r.tipos || {}).forEach(function (k) { porTipo[k] = (porTipo[k] || 0) + r.tipos[k]; });
            passo(); lote();
          };
          sw.postMessage({ tipo: "rota-regiao", cache: nome, urls: parte }, [ch.port2]);
        }
        lote();
      });
    }
    /* 2) sem service worker: baixa pela página (6 ao mesmo tempo) */
    function porPagina() {
      return caches.open(nome).then(function (cache) {
        function um(u) {
          return caches.match(u).then(function (h) {
            if (h) return h;
            return fetch(u, { credentials: "omit", referrerPolicy: "strict-origin-when-cross-origin" });
          }).then(function (r) {
            if (!r || !r.ok) throw new Error("http");
            return r.clone().blob().then(function (bl) { return cache.put(u, r).then(function () { return bl.size; }); });
          });
        }
        return new Promise(function (ok) {
          var ativos = 0;
          function prox() {
            if (parar || i >= total) { if (ativos === 0) ok(); return; }
            var u = urls[i++]; ativos++;
            um(u).then(function (n) { feitos++; bytes += n; conta(n, u); }, function () { erros++; }).then(function () {
              ativos--; if ((feitos + erros) % 25 === 0) passo(); prox();
            });
          }
          for (var k = 0; k < 6; k++) prox();
        });
      });
    }
    return (sw ? porSW() : Promise.resolve()).then(function () { return sw || parar ? null : porPagina(); }).then(function () { return G.guardarCasca(); }).then(function () {
      var seg = Math.round((Date.now() - t0) / 1000);
      var reg = { id: id, nome: nomeAqui(c), lat: +c[0].toFixed(5), lon: +c[1].toFixed(5), tam: tam, r: TAM[tam].r, n: feitos, erros: erros, total: total, bytes: bytes, tipos: porTipo, seg: seg, data: new Date().toISOString(), ver: ver, parcial: parar };
      if (feitos === 0) return caches.delete(nome).then(function () { return reg; });
      G.lista().push(reg); R.guardar(); return reg;
    }).then(function (reg) {
      G.rodando = null; R.$("t-offline").classList.remove("on");
      R.toast(reg.n === 0 ? R.t("regFalhou") : erros > total * 0.2 ? R.fmt("salvoErro", { n: feitos }) : R.fmt("regSalva", { nome: reg.nome, mb: mb(bytes), s: reg.seg }), 7000);
      desenhar();
      return { feitos: feitos, erros: erros, total: total, bytes: bytes, seg: reg.seg, regiao: reg };
    }, function (e) { G.rodando = null; R.$("t-offline").classList.remove("on"); desenhar(); R.toast(R.t("regFalhou"), 5000); return { feitos: feitos, erros: erros + 1, total: total, erro: String(e) }; });
  };
  G.apagar = function (id) {
    var l = G.lista(), i = l.findIndex(function (r) { return r.id === id; });
    if (i >= 0) l.splice(i, 1); R.guardar();
    return caches.delete(PREF + id).catch(function () {}).then(desenhar);
  };
  /* região salva que contém o ponto (para avisos e testes) */
  G.contem = function (p) {
    return G.lista().filter(function (r) { var dy = (p[0] - r.lat) * 111.32, dx = (p[1] - r.lon) * 111.32 * Math.cos(r.lat * Math.PI / 180); return Math.sqrt(dx * dx + dy * dy) <= r.r; })[0] || null;
  };
  /* versões do OpenFreeMap guardadas (o TileJSON muda a pasta toda semana: sem internet, o pedaço é procurado na versão da região) */
  G.versoes = function () { var v = {}; G.lista().forEach(function (r) { if (r.ver) v[r.ver] = 1; }); return Object.keys(v); };

  /* ---------- painel ---------- */
  function desenhar() {
    var pn = R.$("regioes"); if (!pn || pn.hidden) return;
    pn.textContent = "";
    var cab = R.el("div", "rg-cab"); cab.appendChild(R.el("b", null, "💾 " + R.t("regTitulo")));
    var fx = R.el("button", "rg-x", "✕"); fx.type = "button"; fx.id = "rg-x"; fx.setAttribute("aria-label", R.t("fechar")); fx.addEventListener("click", function () { G.abrir(false); }); cab.appendChild(fx);
    pn.appendChild(cab);
    pn.appendChild(R.el("p", "rg-txt", R.t("regTxt")));
    var est = G.rodando;
    if (est) {
      var pr = R.el("div", "rg-prog"), bar = R.el("i"); bar.style.width = Math.round((est.feitos + est.erros) / Math.max(1, est.total) * 100) + "%"; pr.appendChild(bar); pn.appendChild(pr);
      pn.appendChild(R.el("p", "rg-n", R.fmt("regProg", { f: est.feitos + est.erros, t: est.total, mb: mb(est.bytes) })));
      var st = R.el("button", "mn-b", "⏹ " + R.t("regParar")); st.type = "button"; st.id = "rg-parar"; st.addEventListener("click", function () { est.parar(); }); pn.appendChild(st);
    } else {
      var g = R.el("div", "mn-g rg-tams");
      [["P", "regP"], ["M", "regM"], ["G", "regG"]].forEach(function (o) {
        var b = R.el("button", "mn-b rg-b", R.t(o[1])); b.type = "button"; b.id = "rg-" + o[0];
        var us = G.urls(posAtual(), o[0]); b.appendChild(R.el("small", null, R.fmt("regEst", { n: us.length, mb: Math.round(G.estimar(us) / 1048576) })));
        b.addEventListener("click", function () { G.salvar(o[0]); });
        g.appendChild(b);
      });
      pn.appendChild(g);
    }
    var info = R.el("p", "rg-n", "…"); pn.appendChild(info);
    G.armazenamento().then(function (a) { info.textContent = R.fmt("regCota", { u: mb(a.usado), q: a.cota ? mb(a.cota) : "?", p: a.persistente ? R.t("sim") : R.t("nao") }); });
    var l = G.lista();
    pn.appendChild(R.el("b", "rg-sub", R.fmt("regSalvas", { n: l.length })));
    var ul = R.el("ul", "rg-lista");
    l.slice().reverse().forEach(function (r) {
      var li = R.el("li"), d = new Date(r.data);
      li.appendChild(R.el("span", null, (R.t("reg" + r.tam) || r.tam).split(" ")[0] + " " + r.nome + " · " + mb(r.bytes) + " · " + d.toLocaleDateString()));
      var del = R.el("button", "rg-del", "🗑"); del.type = "button"; del.setAttribute("aria-label", R.t("regApagar") + " " + r.nome); del.addEventListener("click", function () { G.apagar(r.id); });
      li.appendChild(del); ul.appendChild(li);
    });
    pn.appendChild(ul);
    var ct = R.el("p", "rg-n", R.t("regAqui") + ": " + (G.contem(posAtual()) ? "✅" : "—")); pn.appendChild(ct);
  }
  G.desenhar = desenhar;
  G.abrir = function (on) {
    var pn = R.$("regioes"); if (!pn) return;
    if (on === undefined) on = pn.hidden;
    pn.hidden = !on; if (on) { var mn = R.$("menu"); if (mn) mn.hidden = true; desenhar(); }
  };
  /* sem internet ao abrir, com região salva perto: avisa */
  W.addEventListener("offline", function () { var r = G.contem(posAtual()); R.toast(r ? R.fmt("regOffOk", { nome: r.nome }) : R.t("regOffNao"), 5000); });
})();
