/* Solara Rota 5D · chat com a IA (copiloto). Gaveta pequena no canto de cima: não cobre o joystick nem os botões.
   Fala com o Worker da Lourdes (/api/rota/chat, Workers AI) levando o contexto do jogo; sem rede, responde pelo caderno local. */
(function () {
  "use strict";
  var R = window.Rota;
  var C = R.chat = { msgs: [], aberto: false, nova: 0, enviando: false };
  function add(role, txt) {
    C.msgs.push({ role: role, content: txt }); if (C.msgs.length > 30) C.msgs.shift();
    var b = R.el("p", "c-m c-" + (role === "user" ? "eu" : "ia"), txt); R.$("chat-msgs").appendChild(b); R.$("chat-msgs").scrollTop = 1e6;
    if (role !== "user" && !C.aberto) { C.nova++; var n = R.$("t-chat-n"); n.textContent = String(C.nova); n.hidden = false; }
  }
  C.contexto = function () {
    var j = R.jogo || {}, N = R.narra || {}, a = N.aqui || {};
    var o = { modo: j.modo === "aviao" ? "avião" : "carro", lugar: [a.bairro, a.cidade, a.estado, a.pais].filter(Boolean).join(", "),
      frente: (N.frente || []).map(function (l) { return l.nome + " " + N.km(l.d); }).join("; "), perto: (N.perto || []).map(function (l) { return l.nome + " " + N.km(l.d) + " " + R.dirNome(l.rumo); }).join("; ") };
    if (j.modo === "aviao") { var A = R.aviao; o.aeronave = A.P().nome; o.altitude_ft = Math.round(A.alt * 3.28084); o.velocidade_kt = Math.round(A.V * 1.944); o.rumo = Math.round(A.h); o.no_solo = A.solo; }
    else { var K = R.carro; o.velocidade_kmh = Math.round(Math.abs(K.v) * 3.6); o.rua = K.rua || ""; o.rumo = Math.round(K.h); }
    if (R.clima && R.clima.d) o.tempo = R.clima.descricao();
    if (R.missao) o.missao = (R.missao.tipo || "chegar") + ": " + R.missao.alvo.nome;
    if (R.olho && R.olho.on && R.olho.nome) o.olho_de_lourdes_foco = R.olho.nome;
    return o;
  };
  /* caderno local: responde o básico sem internet */
  function local(t) {
    var s = t.toLowerCase(), N = R.narra, x = C.contexto();
    if (/onde|where|dónde|donde|cidade|city|ciudad|bairro/.test(s)) return x.lugar ? R.fmt("locOnde", { l: x.lugar }) : R.t("locSemLugar");
    if (/frente|ahead|adelante|vem|próxim|proxim|next/.test(s)) return x.frente ? R.fmt("aFrente", { l: x.frente }) : R.t("locSemFrente");
    if (/perto|volta|near|around|cerca|alrededor/.test(s)) return x.perto ? R.fmt("emVolta", { l: x.perto }) : R.t("locSemFrente");
    if (/pous|land|aterriz/.test(s)) return R.t("dicaPouso");
    if (/decol|take ?off|despeg/.test(s)) return R.t("dicaDecolar");
    if (/estol|stall|pérdida|perdida/.test(s)) return R.t("dicaEstol");
    return R.t("locOffline");
  }
  C.enviar = function (txt) {
    txt = (txt || "").trim(); if (!txt || C.enviando) return;
    add("user", txt); C.enviando = true; R.$("chat-env").disabled = true;
    var esp = R.el("p", "c-m c-ia c-esp", "…"); R.$("chat-msgs").appendChild(esp);
    var fim = function (r) { esp.remove(); C.enviando = false; R.$("chat-env").disabled = false; add("assistant", r); if (R.narra && C.aberto === false) {} };
    if (!R.online()) { fim(local(txt)); return; }
    var ctl = new AbortController(), to = setTimeout(function () { ctl.abort(); }, 30000);
    Promise.reject(new Error("off")) || fetch("about:blank", { method: "POST", headers: { "content-type": "application/json" }, signal: ctl.signal,
      body: JSON.stringify({ idioma: R.lang, contexto: C.contexto(), mensagens: C.msgs.slice(-8) }) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (x) { clearTimeout(to); fim(x.ok && x.d && x.d.resposta ? x.d.resposta : local(txt)); })
      .catch(function () { clearTimeout(to); fim(local(txt)); });
  };
  C.abrir = function (v) {
    C.aberto = v == null ? !C.aberto : v; R.$("chat").hidden = !C.aberto; R.$("t-chat").setAttribute("aria-expanded", String(C.aberto));
    if (C.aberto) { C.nova = 0; R.$("t-chat-n").hidden = true; if (!C.msgs.length) add("assistant", R.t("chatOla")); }
    document.body.classList.toggle("chat-on", C.aberto);
  };
  C.iniciar = function () {
    R.$("t-chat").addEventListener("click", function () { C.abrir(); });
    R.$("chat-fechar").addEventListener("click", function () { C.abrir(false); });
    R.$("chat-form").addEventListener("submit", function (ev) { ev.preventDefault(); var i = R.$("chat-in"); C.enviar(i.value); i.value = ""; });
    R.$("chat-in").placeholder = R.t("chatPh");
    var sug = R.$("chat-sug"); R.t("chatSug").forEach(function (s) { var b = R.el("button", "c-s", s); b.type = "button"; b.addEventListener("click", function () { C.enviar(s); }); sug.appendChild(b); });
  };
})();
