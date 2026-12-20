/* Solara Rota 5D · Olho da Águia: lupa circular que olha o chão de cima, com satélite em zoom maior (2º mapa, só imagem).
   Por padrão segue o ponto do chão à frente do avião; arraste para mirar onde quiser; toque duplo volta a seguir. A narradora diz o lugar em foco. */
(function () {
  "use strict";
  var R = window.Rota, W = window, J = R.jogo, A = R.aviao, N = R.narra;
  var O = R.olho = { on: false, auto: true, x: 0, y: 0, mapa: null, foco: null, nome: "", ultGeo: null, tGeo: 0 };
  function tam() { return 150; } /* t222u: o Olho é a tela toda, mas o zoom continua o da lente antiga (150 px) → mesma ampliação por pixel, mais chão à vista */
  function dim() { return { w: W.innerWidth, h: W.innerHeight }; }
  /* veículo atual: avião (A) ou carro (K) */
  function veic() {
    if (J.modo === "carro" && R.carro) { var K = R.carro; return { p: K.p, h: K.h, V: Math.abs(K.v || 0), agl: 0, carro: true }; }
    return { p: A.p, h: A.h, V: Math.max(0, A.vel ? A.vel() : (A.V || 0)), agl: Math.max(0, A.alt - A.terreno), carro: false, cam: A.cam };
  }
  function ret(id) { var e = R.$(id); if (!e || e.hidden || !e.offsetWidth) return null; return e.getBoundingClientRect(); }
  /* t212u: a lente desenha os pedaços de satélite num canvas 2D próprio (não usa um 2º mapa MapLibre): os pedidos não esperam na fila de imagens
     do mapa principal (era isso que deixava a lente vazia voando rápido). Mostra na hora o pedaço de zoom menor que já tiver (pai, avô…)
     e troca pelo nítido quando chega. Pedaços vêm do cache do aparelho (R.preBaixar: cache primeiro, sem cancelar). */
  var TC = {}, nTC = 0, fila = [], baixando = 0, MAXB = 6, cv = null, cx = null;
  function urlTile(z, x, y) { return "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/" + z + "/" + y + "/" + x; }
  function chave(z, x, y) { return z + "/" + x + "/" + y; }
  function pedir(z, x, y, pri) {
    var n = 1 << z; if (y < 0 || y >= n) return null; x = ((x % n) + n) % n;
    var k = chave(z, x, y), t = TC[k];
    if (t) { t.u = Date.now(); return t; }
    t = TC[k] = { z: z, x: x, y: y, img: null, st: 0, u: Date.now(), pri: pri }; nTC++;
    fila.push(t); return t;
  }
  /* só do cache do aparelho (sem rede): os pedaços que o mapa principal já baixou viram imagem na lente na hora */
  var CM = {};
  function doCache(z, x, y) {
    var n = 1 << z; if (y < 0 || y >= n) return null; x = ((x % n) + n) % n;
    var k = chave(z, x, y); if (TC[k]) return TC[k]; if (CM[k] || !W.caches) return null; CM[k] = 1;
    caches.open(R.CACHE).then(function (c) { return c.match(urlTile(z, x, y)); }).then(function (h) {
      if (!h || TC[k]) return; return h.blob().then(function (b) { return createImageBitmap(b); }).then(function (im) { if (TC[k]) return; TC[k] = { z: z, x: x, y: y, img: im, st: 2, u: Date.now(), pri: 9 }; nTC++; O.novo = true; });
    }).catch(function () {});
    return null;
  }
  function andarFila() {
    if (!fila.length || baixando >= MAXB) return;
    fila.sort(function (a, b) { return a.pri - b.pri || b.u - a.u; });
    while (fila.length && baixando < MAXB) {
      var t = fila.shift(); if (t.st || TC[chave(t.z, t.x, t.y)] !== t) continue;
      if (Date.now() - t.u > 4000 && t.pri > 0) { delete TC[chave(t.z, t.x, t.y)]; nTC--; continue; } /* saiu da lente: não baixa */
      t.st = 1; baixando++;
      (function (t) {
        R.preBaixar(urlTile(t.z, t.x, t.y)).then(function (res) { if (!res || !res.ok) throw new Error("http"); return res.clone().blob(); })
          .then(function (b) { return W.createImageBitmap ? createImageBitmap(b) : new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = URL.createObjectURL(b); }); })
          .then(function (im) { t.img = im; t.st = 2; O.novo = true; }, function () { t.st = 0; delete TC[chave(t.z, t.x, t.y)]; nTC--; })
          .then(function () { baixando--; andarFila(); });
      })(t);
    }
  }
  function aparar() {
    if (Object.keys(CM).length > 3000) CM = {};
    if (nTC < 700) return;
    var ks = Object.keys(TC).sort(function (a, b) { return TC[a].u - TC[b].u; });
    for (var i = 0; i < ks.length - 560; i++) { var t = TC[ks[i]]; if (t.st === 1) continue; if (t.img && t.img.close) t.img.close(); delete TC[ks[i]]; nTC--; }
  }
  function mundo(lat, lon, z) { var n = 256 * Math.pow(2, z), rr = lat * Math.PI / 180; return [(lon + 180) / 360 * n, (1 - Math.log(Math.tan(rr) + 1 / Math.cos(rr)) / Math.PI) / 2 * n]; }
  /* desenha: do zoom mais baixo (pai) para o mais alto (nítido), cada nível por cima do anterior */
  function desenhar(foco, z, bearing) {
    var d = dim(), dpr = Math.min(W.devicePixelRatio || 1, J.fraco ? 1.25 : 2), LW = Math.round(d.w * dpr), LH = Math.round(d.h * dpr);
    if (cv.width !== LW || cv.height !== LH) { cv.width = LW; cv.height = LH; }
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = "#0d1530"; cx.fillRect(0, 0, LW, LH);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.translate(d.w / 2, d.h / 2); cx.rotate(-bearing * Math.PI / 180);
    var zi = Math.min(18, Math.floor(z)), zf = Math.max(10, zi - 3), raio = Math.hypot(d.w, d.h) / 2 * 1.02, cheio = 0, tot = 0;
    for (var nz = Math.max(9, zf - 3); nz <= zi; nz++) {
      var esc = Math.pow(2, z - nz), w = mundo(foco[0], foco[1], nz), ts = 256 * esc;
      var x0 = Math.floor((w[0] - raio / esc) / 256), x1 = Math.floor((w[0] + raio / esc) / 256), y0 = Math.floor((w[1] - raio / esc) / 256), y1 = Math.floor((w[1] + raio / esc) / 256);
      for (var x = x0; x <= x1; x++) for (var y = y0; y <= y1; y++) {
        var pede = nz === zi || nz === zf, abaixo = nz < zf, t = pede ? pedir(nz, x, y, nz === zf ? 0 : 1) : doCache(nz, x, y); void abaixo;
        if (nz === zi) tot++;
        if (t && t.img) { t.u = Date.now(); cx.drawImage(t.img, (x * 256 - w[0]) * esc, (y * 256 - w[1]) * esc, ts + 0.5, ts + 0.5); if (nz === zi) cheio++; }
      }
    }
    O.cheio = tot ? cheio / tot : 0;
    andarFila(); aparar();
  }
  function criar() {
    cv = R.el("canvas"); cv.className = "olho-cv"; R.$("olho-mapa").appendChild(cv); cx = cv.getContext("2d");
    /* compatível com quem usava o 2º mapa (testes) */
    O.mapa = { loaded: function () { return true; }, areTilesLoaded: function () { return O.cheio >= 0.999; }, getCanvas: function () { return cv; }, resize: function () {}, on: function () {}, triggerRepaint: function () {} };
  }
  O.ligar = function (v) {
    O.on = v == null ? !O.on : v; var e = R.$("olho"); e.hidden = !O.on;
    R.$("ha-olho").setAttribute("aria-pressed", String(O.on)); if (R.$("hc-olho")) R.$("hc-olho").setAttribute("aria-pressed", String(O.on));
    R.$("olho-selo").hidden = !O.on; document.body.classList.toggle("olho-cheio", O.on);
    O.desl = null;
    if (O.on) { O.z = null; if (!O.mapa) criar(); else O.mapa.resize(); O.auto = true; O.nome = ""; O.ultGeo = null; R.$("olho-nome").textContent = "…"; }
    return O.on;
  };
  /* posição automática: o ponto do chão à frente do avião, projetado na tela */
  function posAuto() {
    var m = R.map, agl = Math.max(80, A.alt - A.terreno), d = R.clamp(agl * 1.2, 400, 25000), Wd = W.innerWidth, H = W.innerHeight;
    var g = R.destino(A.p, A.h, A.cam === 1 ? d * 1.6 : d), sp = null;
    try { sp = m.project([g[1], g[0]]); } catch (e) {}
    var r = tam() / 2, cx = Wd / 2, cy = H * 0.36;
    if (sp && isFinite(sp.x) && sp.y > H * 0.2 && sp.y < H * 0.62) { cx = sp.x; cy = sp.y; }
    var yMax = H - r - 230; if (document.body.classList.contains("cabine") && R.jogo.layout && R.jogo.layout.painel) yMax = Math.min(yMax, R.jogo.layout.painel - r - 6); /* na cabine, a lente não cobre o G1000 */
    /* t212u: a lente fica no vão entre os botões da esquerda e a fita de altitude, acima do avião (não cobre botões nem a bola do horizonte) */
    var xa = 6, xb = Wd - 6, ya = 150, ac = ret("ha-acoes"), bu = ret("bussola"), av = ret("aviao-img");
    if (ac) xa = ac.right + 6; if (bu) ya = bu.bottom + 22;
    xb = Math.min(xb, Wd - 64); /* fita ALT */
    if (av && !document.body.classList.contains("cabine")) yMax = Math.min(yMax, av.top + av.height * 0.25 - r);
    if (Wd > H && H <= 520) { /* t213u: deitado — lente no meio, entre as colunas de botões e acima da fileira de baixo */
      xa = Math.max(xa, (R.jogo.layout && R.jogo.layout.esq || 110) + 50); xb = Math.min(xb, (R.jogo.layout && R.jogo.layout.dir || Wd - 140) - 50); yMax = H - r - 66;
      if (document.body.classList.contains("cabine") && R.jogo.layout && R.jogo.layout.painel) yMax = Math.min(yMax, R.jogo.layout.painel - r - 6); ya = Math.min(ya, 100);
    }
    if (xb - xa < 2 * r) { xa = 6; xb = Wd - 6; }
    O.x = R.clamp(cx, xa + r, xb - r); O.y = R.clamp(cy, ya + r, Math.max(ya + r, yMax));
  }
  function metrosPorPx(z, lat) { return 156543.03392 * Math.cos(lat * Math.PI / 180) / Math.pow(2, z); }
  /* t222u: o selo (nome do lugar, escala, ✕) fica logo abaixo da faixa do GPS (se visível) ou da bússola */
  var seloT = -1;
  function posicionarSelo() {
    var sel = R.$("olho-selo"), topo = 0;
    ["topo", "narra", "bussola", "gps-ban", "hc-rua"].forEach(function (id) { var r = ret(id); if (r) topo = Math.max(topo, r.bottom); });
    var t = Math.round(topo + 6); if (t !== seloT) { seloT = t; sel.style.top = t + "px"; }
  }
  O.tick = function () {
    if (!O.on) { aquecer(); return; }
    if (!O.mapa || !R.map) return;
    var v = veic(), r = tam() / 2, d = dim();
    /* t222u: tela cheia — segue o chão à frente do veículo (avião/carro); arrastar desloca a mira (O.desl) */
    var foco;
    if (v.carro) foco = R.destino(v.p, v.h, R.clamp(v.V * 2, 25, 250));
    else foco = R.destino(v.p, v.h, R.clamp(v.agl * 1.2, 400, 25000) * (v.cam === 1 ? 1.6 : 1));
    if (!O.auto && O.desl) foco = R.destino(R.destino(foco, 0, -O.desl[1]), 90, O.desl[0]);
    O.foco = foco;
    /* zoom: a lente mostra ~7% da altura de voo de lado a lado, vista de cima → 3–5× mais detalhe que a vista inclinada */
    var agl = Math.max(60, v.agl), lado = R.clamp(agl * 0.07, 60, 3500), z = Math.log2(156543.03392 * Math.cos(foco[0] * Math.PI / 180) / (lado / (r * 2)));
    var V = v.V, ladoMin = V * 4, zv = Math.log2(156543.03392 * Math.cos(foco[0] * Math.PI / 180) / (Math.max(lado, ladoMin, 60) / (r * 2)));
    z = Math.min(z, zv, V > 40 ? 18.2 : 19.6);
    var zq = Math.round(R.clamp(z, 10, 19.6) * 2) / 2; if (O.z == null || Math.abs(zq - O.z) >= 0.5 && Math.abs(z - O.z) > 0.35) O.z = zq;
    var bearing = R.map.getBearing();
    desenhar(foco, O.z, bearing);
    preCarregar(foco);
    var larg = metrosPorPx(O.z, foco[0]) * Math.min(d.w, d.h); /* quanto do chão cabe no lado menor da tela */
    R.$("olho-esc").textContent = (larg >= 1000 ? (larg / 1000).toFixed(larg < 9500 ? 1 : 0) + " km" : Math.round(larg / 10) * 10 + " m");
    posicionarSelo();
    /* nome do lugar em foco: Nominatim (com cache) quando o foco anda > 400 m; senão o rótulo de cidade mais perto */
    var agora = Date.now();
    if ((!O.ultGeo || R.dist(O.ultGeo, foco) > 400) && agora - O.tGeo > 2500) {
      O.tGeo = agora; var pf = foco.slice();
      var perto = N.lugaresDoMapa(pf).sort(function (a, b) { return a.d - b.d; })[0];
      if (perto && !O.nome) mostrarNome(perto.nome, false);
      N.ondeEstou(pf, 16).then(function (o) {
        if (!o) return; O.ultGeo = pf;
        var n = o.agua ? R.t("sobreAgua") : [o.bairro, o.cidade].filter(Boolean).join(", ");
        if (n) mostrarNome(n, O.falarProx);
      });
    }
  };
  /* t212u: baixa antes os pedaços que a lente vai mostrar nos próximos ~10 s (rumo do avião), no zoom da lente e no 14 da camada de baixo.
     Vão para o cache do aparelho (R.pegar, cache primeiro, limite de 9000) e terminam mesmo se o mapa cancelar o pedido. */
  var pedidos = {}, emCurso = 0, tPre = 0, nPre = 0;
  function tileXY(lat, lon, z) { var n = Math.pow(2, z), rr = lat * Math.PI / 180; return [Math.floor((lon + 180) / 360 * n), Math.floor((1 - Math.log(Math.tan(rr) + 1 / Math.cos(rr)) / Math.PI) / 2 * n)]; }
  function preCarregar(foco) {
    var agora = Date.now(); if (agora - tPre < 700 || !R.online()) return; tPre = agora;
    var zl = Math.min(18, Math.floor(O.z)), zb = Math.max(10, zl - 3), V = Math.max(30, veic().V || 0), vh = veic().h, lista = [];
    [2, 4, 6, 8, 10, 13].forEach(function (t, i) {
      var c = R.destino(foco, vh, V * t);
      [zb, zl].forEach(function (zz) {
        var xy = tileXY(c[0], c[1], zz), raio = zz === zl && i < 2 ? 1 : 0;
        for (var dx = -raio; dx <= raio; dx++) for (var dy = -raio; dy <= raio; dy++) lista.push(urlTile(zz, xy[0] + dx, xy[1] + dy));
      });
    });
    lista.forEach(function (u) {
      if (pedidos[u] || emCurso >= 3 || baixando >= MAXB) return; pedidos[u] = 1; emCurso++; nPre++;
      R.preBaixar(u).catch(function () { delete pedidos[u]; }).then(function () { emCurso--; });
    });
    if (nPre > 4000) { pedidos = {}; nPre = 0; }
  }
  O.preCarregar = preCarregar;
  /* com a lente fechada e voando: a cada 3 s guarda o pedaço de zoom baixo (o "pai") do chão à frente → ao abrir, a lente já tem imagem */
  var tAq = 0;
  function aquecer() {
    var agora = Date.now(); if (agora - tAq < 3000 || !A.p || A.solo || !R.online() || R.jogo.modo !== "aviao") return; tAq = agora;
    var agl = Math.max(60, A.alt - A.terreno), V = Math.max(0, A.vel ? A.vel() : (A.V || 0)), lado = Math.max(R.clamp(agl * 0.07, 60, 3500), V * 4), r = tam() / 2;
    var f = R.destino(A.p, A.h, R.clamp(agl * 1.2, 400, 25000)), z = Math.log2(156543.03392 * Math.cos(f[0] * Math.PI / 180) / (lado / (r * 2)));
    var zb = Math.max(10, Math.min(18, Math.floor(z)) - 3);
    [0, 8].forEach(function (t) { var c = R.destino(f, A.h, V * t), xy = tileXY(c[0], c[1], zb); R.preBaixar(urlTile(zb, xy[0], xy[1])).catch(function () {}); });
  }
  function mostrarNome(n, falar) {
    if (n === O.nome) return; O.nome = n; R.$("olho-nome").textContent = "📍 " + n;
    if (falar) { O.falarProx = false; N.mostrar(R.fmt("olhoFoco", { l: n }), true); }
  }
  /* arrastar a lente (mira); toque duplo = volta a seguir o avião */
  function arrastar() {
    var e = R.$("olho"), id = null, x0 = 0, y0 = 0, d0 = null, ultToque = 0;
    e.addEventListener("pointerdown", function (ev) {
      ev.preventDefault(); var agora = ev.timeStamp;
      if (agora - ultToque < 320) { O.auto = true; O.desl = null; O.falarProx = true; O.nome = ""; R.toast(R.t(J.modo === "carro" ? "olhoAutoCarro" : "olhoAuto"), 1500); ultToque = 0; return; }
      ultToque = agora; id = ev.pointerId; x0 = ev.clientX; y0 = ev.clientY; d0 = O.desl ? O.desl.slice() : [0, 0]; e.classList.add("arrastando");
      try { e.setPointerCapture(id); } catch (x) {}
    });
    e.addEventListener("pointermove", function (ev) {
      if (ev.pointerId !== id || O.z == null) return;
      var dx = ev.clientX - x0, dy = ev.clientY - y0; if (Math.abs(dx) + Math.abs(dy) < 3 && O.auto) return;
      var mpp = metrosPorPx(O.z, (O.foco || A.p)[0]), b = R.map.getBearing() * Math.PI / 180;
      /* o chão acompanha o dedo: o foco anda ao contrário do arrasto, girado pelo rumo da tela */
      var sx = -dx * mpp, sy = dy * mpp; /* leste/norte se a tela estivesse com o norte para cima */
      O.auto = false; O.desl = [d0[0] + sx * Math.cos(b) + sy * Math.sin(b), d0[1] - sx * Math.sin(b) + sy * Math.cos(b)];
    });
    var solta = function (ev) { if (ev.pointerId !== id) return; id = null; e.classList.remove("arrastando"); if (!O.auto) { O.falarProx = true; O.nome = ""; O.ultGeo = null; O.tGeo = 0; } };
    e.addEventListener("pointerup", solta); e.addEventListener("pointercancel", solta);
  }
  function alternar() { var on = O.ligar(); R.toast(R.t(on ? "olhoOn" : "olhoOff"), 2600); if (on) O.falarProx = true; }
  /* BP-21: o botão 👁 Olho da Águia sai da gaveta ⋯ / grupo de vista e vira botão próprio, sempre visível
     no modo avião, e procura sozinho um lugar livre (sem cobrir analógicos, botões de voo, HUD) em qualquer orientação. */
  var SEL_OBS = "button, .joy, [role=slider], .bussola, .narra, .gps-ban, .topo, .ha-spd, .ha-alt, .cred, input, select, .veh-hud, .olho-selo, .tr-painel, .tr-pill, .hud > *, .escala, [class*=regua], [class*=fita]";
  function visBP(e) {
    for (var n = e; n && n.nodeType === 1; n = n.parentElement) { var cs = getComputedStyle(n); if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity < 0.05) return false; if (n.hidden) return false; }
    var r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2;
  }
  function obstaculosBP(b) {
    var W = W0().innerWidth, H = W0().innerHeight, out = [];
    var els = document.querySelectorAll(SEL_OBS);
    for (var i = 0; i < els.length; i++) {
      var e = els[i]; if (e === b || b.contains(e) || e.contains(b) || e.id === "hud") continue;
      if (!visBP(e)) continue;
      var r = e.getBoundingClientRect(); if (r.width > W * 0.9 && r.height > H * 0.9) continue;
      out.push(r);
    }
    return out;
  }
  function W0() { return window; }
  function livreBP(x, y, w, h, obs, m) {
    for (var i = 0; i < obs.length; i++) { var c = obs[i]; if (x < c.right + m && c.left - m < x + w && y < c.bottom + m && c.top - m < y + h) return false; }
    return true;
  }
  function posicionarBotao(b) {
    if (!b || !b.classList.contains("olho-solto") || !visBP(b)) return;
    var win = window, W = win.innerWidth, H = win.innerHeight;
    var w = b.offsetWidth || 52, h = b.offsetHeight || 46;
    var obs = obstaculosBP(b), folga = 10;
    var hud = 0; ["topo", "narra", "bussola", "gps-ban"].forEach(function (id) { var e = R.$(id); if (e && visBP(e)) hud = Math.max(hud, e.getBoundingClientRect().bottom); });
    var yMin = Math.round(hud + 14), yMax = H - h - 8;
    var cand = [];
    function tenta(x, y) {
      x = Math.round(x); y = Math.round(y);
      if (x < 6 || y < yMin || x + w > W - 6 || y > yMax) return false;
      for (var m = 6; m >= 2; m -= 2) if (livreBP(x, y, w, h, obs, m)) { cand.push([x, y]); return true; }
      return false;
    }
    var achou = false;
    if (H >= W) {
      /* retrato: coluna da direita, logo abaixo do HUD / créditos, acima da altitude */
      var xr = W - folga - w;
      for (var y = yMin; y <= yMax && !achou; y += 4) achou = tenta(xr, y);
      for (var y2 = yMin; y2 <= yMax && !achou; y2 += 4) for (var x2 = xr - 4; x2 >= 6 && !achou; x2 -= 4) achou = tenta(x2, y2);
    } else {
      /* paisagem: lado direito, à esquerda dos botões de voo (FLAP/TREM/FREIO) e do acelerador, abaixo do HUD */
      var anc = null;
      ["ha-flap", "ha-trem", "ha-freio", "ha-cam", "ha-acel", "ha-alt"].forEach(function (id) { var e = R.$(id); if (e && visBP(e)) { var r = e.getBoundingClientRect(); if (r.left > W * 0.5 && (!anc || r.left < anc)) anc = r.left; } });
      var xd = (anc || (W - folga)) - 8 - w;
      for (var y3 = yMin; y3 <= yMax && !achou; y3 += 4) achou = tenta(xd, y3);
      for (var y4 = yMin; y4 <= yMax && !achou; y4 += 4) for (var x4 = xd - 4; x4 >= W * 0.4 && !achou; x4 -= 4) achou = tenta(x4, y4);
      for (var y5 = yMin; y5 <= yMax && !achou; y5 += 4) achou = tenta(W - folga - w, y5);
    }
    if (!achou) { for (var y6 = yMin; y6 <= yMax && !achou; y6 += 4) for (var x6 = W - folga - w; x6 >= 6 && !achou; x6 -= 4) achou = tenta(x6, y6); }
    if (!achou) return;
    var px = cand[cand.length - 1][0], py = cand[cand.length - 1][1];
    if (b.__bp21x !== px || b.__bp21y !== py) { b.__bp21x = px; b.__bp21y = py; b.style.left = px + "px"; b.style.top = py + "px"; b.style.right = "auto"; b.style.bottom = "auto"; }
  }
  var bp21T = 0;
  function posicionarOlhos() { posicionarBotao(R.$("ha-olho")); posicionarBotao(R.$("hc-olho")); }
  function agendarBP21() { if (bp21T) return; bp21T = setTimeout(function () { bp21T = 0; posicionarOlhos(); }, 120); }
  function soltarBotao() {
    var b = R.$("ha-olho");
    if (b && !b.classList.contains("olho-solto")) { b.classList.add("olho-solto"); document.body.appendChild(b); }
    posicionarOlhos();
    if (!soltarBotao.obs) {
      soltarBotao.obs = true;
      W.addEventListener("resize", agendarBP21); W.addEventListener("orientationchange", function () { setTimeout(posicionarOlhos, 250); });
      try { new MutationObserver(agendarBP21).observe(document.body, { attributes: true, attributeFilter: ["class"] }); } catch (e) {}
      document.addEventListener("click", function () { setTimeout(posicionarOlhos, 60); setTimeout(posicionarOlhos, 700); }, true);
      setInterval(posicionarOlhos, 800);
    }
  }
  O.iniciar = function () {
    soltarBotao();
    arrastar();
    R.$("ha-olho").addEventListener("click", alternar);
    if (R.$("hc-olho")) R.$("hc-olho").addEventListener("click", alternar);
    if (R.$("olho-x")) R.$("olho-x").addEventListener("click", function () { if (O.on) alternar(); });
    W.addEventListener("resize", function () { if (O.mapa) O.mapa.resize(); });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", O.iniciar); else O.iniciar();
})();
