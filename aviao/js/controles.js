/* Solara Rota 5D · controles: joystick analógico (toque/mouse, multitoque), acelerador deslizante e teclado. */
(function () {
  "use strict";
  var R = window.Rota, D = document;
  var C = R.ctl = { x: 0, y: 0, ativo: false, acel: 0, teclas: {}, leme: 0, olhar: { x: 0, y: 0, ativo: false }, man: { x: 0, y: 0, ativo: false }, nitroBt: false };

  /* joystick: x,y em -1..1 (y positivo = para cima), zona morta + curva suave para precisão no centro */
  function joystick(idBase, idPino, alvo) {
    var base = R.$(idBase), pino = R.$(idPino), id = null, cx = 0, cy = 0, raio = 50;
    function curva(v) { var a = Math.abs(v); a = a < 0.08 ? 0 : (a - 0.08) / 0.92; return (v < 0 ? -1 : 1) * (0.35 * a + 0.65 * a * a); }
    function mover(ev) {
      var dx = ev.clientX - cx, dy = ev.clientY - cy, d = Math.sqrt(dx * dx + dy * dy);
      if (d > raio) { dx *= raio / d; dy *= raio / d; }
      pino.style.transform = "translate(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px)";
      alvo.x = curva(dx / raio); alvo.y = curva(-dy / raio); alvo.ativo = true;
    }
    function solta() { id = null; alvo.x = 0; alvo.y = 0; alvo.ativo = false; pino.style.transform = ""; base.classList.remove("on"); }
    base.addEventListener("pointerdown", function (ev) {
      if (id !== null) return; id = ev.pointerId; base.setPointerCapture(id);
      var r = base.querySelector(".joy-base").getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; raio = r.width * 0.36;
      base.classList.add("on"); mover(ev); ev.preventDefault();
    });
    base.addEventListener("pointermove", function (ev) { if (ev.pointerId === id) mover(ev); });
    base.addEventListener("pointerup", function (ev) { if (ev.pointerId === id) solta(); });
    base.addEventListener("pointercancel", function (ev) { if (ev.pointerId === id) solta(); });
    base.addEventListener("lostpointercapture", function (ev) { if (ev.pointerId === id) solta(); });
  }

  /* acelerador: arrastar na vertical (0 embaixo, 100% em cima); fica onde soltou, como num avião */
  function acelerador() {
    var a = R.$("ha-acel"), tri = a.querySelector(".ha-trilho"), id = null;
    function por(ev) { var r = tri.getBoundingClientRect(); C.setAcel(1 - (ev.clientY - r.top) / r.height); }
    a.addEventListener("pointerdown", function (ev) { id = ev.pointerId; a.setPointerCapture(id); por(ev); ev.preventDefault(); });
    a.addEventListener("pointermove", function (ev) { if (ev.pointerId === id) por(ev); });
    a.addEventListener("pointerup", function () { id = null; });
    a.addEventListener("pointercancel", function () { id = null; });
    a.addEventListener("keydown", function (ev) { if (ev.key === "ArrowUp") { C.setAcel(C.acel + 0.05); ev.preventDefault(); } if (ev.key === "ArrowDown") { C.setAcel(C.acel - 0.05); ev.preventDefault(); } });
  }
  C.setAcel = function (v) {
    C.acel = R.clamp(v, 0, 1);
    var p = Math.round(C.acel * 100);
    R.$("ha-cheio").style.height = p + "%"; R.$("ha-alavanca").style.bottom = "calc(" + p + "% - 14px)";
    R.$("ha-pct").textContent = p + "%"; R.$("ha-acel").setAttribute("aria-valuenow", p);
  };

  /* botões de segurar (leme) */
  function segurar(id, v) {
    var b = R.$(id);
    b.addEventListener("pointerdown", function (ev) { C.leme = v; b.setPointerCapture(ev.pointerId); ev.preventDefault(); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (n) { b.addEventListener(n, function () { if (C.leme === v) C.leme = 0; }); });
  }

  /* teclado: setas/WASD, Q/E leme, +/- ou Shift/Ctrl acelerador */
  D.addEventListener("keydown", function (ev) {
    if (ev.target && /INPUT|TEXTAREA|SELECT/.test(ev.target.tagName)) return;
    C.teclas[ev.key.toLowerCase()] = true;
    if (R.aoTecla && R.aoTecla(ev.key.toLowerCase(), ev)) ev.preventDefault();
    if (/^arrow/.test(ev.key.toLowerCase())) ev.preventDefault();
  });
  /* celular: segurar um botão não abre "copiar/colar" nem seleciona texto (só nos campos de texto) */
  function campo(t) { return t && t.closest && t.closest("input,textarea,[contenteditable],#chat-msgs"); }
  /* t213u multitoque: com um dedo no analógico, o toque de outro dedo num botão muitas vezes não vira "click" (o navegador só sintetiza
     click para toque de 1 dedo, e o 2º dedo pode ser lido como pinça e cancelado). Os botões do jogo respondem no pointerup do próprio toque;
     o click nativo que chegar logo depois é ignorado (não aciona duas vezes). */
  var toques = {};
  function botaoJogo(t) { var b = t && t.closest ? t.closest("button") : null; if (!b || b.disabled || b.closest(".abertura,.menu,.gps,.chat")) return null; return b; }
  D.addEventListener("pointerdown", function (ev) {
    if (ev.pointerType === "mouse") return; var b = botaoJogo(ev.target); if (!b) return;
    toques[ev.pointerId] = { b: b, x: ev.clientX, y: ev.clientY, t: ev.timeStamp };
  }, true);
  D.addEventListener("pointerup", function (ev) {
    var t = toques[ev.pointerId]; if (!t) return; delete toques[ev.pointerId];
    if (Math.hypot(ev.clientX - t.x, ev.clientY - t.y) > 28 || ev.timeStamp - t.t > 4000) return; /* tempo do próprio evento; folga grande: com a tela lenta (1–5 fps) o toque de 0,1 s chega a medir 1,4 s */
    var el = D.elementFromPoint(ev.clientX, ev.clientY); if (el && !t.b.contains(el) && !el.contains(t.b)) return;
    t.b._sint = ev.timeStamp; t.b._sintN = 1; t.b.click(); C.toquesMulti = (C.toquesMulti || 0) + (C.joyAtivo() ? 1 : 0);
  }, true);
  D.addEventListener("pointercancel", function (ev) {
    var t = toques[ev.pointerId]; if (!t) return; delete toques[ev.pointerId];
    if (C.joyAtivo() && R.toast) R.toast(R.t("soltaJoy"), 2600); /* se o aparelho ainda cancelar o toque: dica */
  }, true);
  D.addEventListener("click", function (ev) {
    var b = botaoJogo(ev.target); if (!b || !b._sint) return;
    /* t222u: compara o tempo dos próprios eventos (não o relógio): com a tela lenta (1 fps) o click nativo chega > 800 ms depois e acionava o botão 2 vezes (ligava e desligava o Olho) */
    if (ev.isTrusted && b._sintN && ev.timeStamp - b._sint < 4000 && ev.timeStamp >= b._sint - 50) { b._sintN = 0; ev.stopImmediatePropagation(); ev.preventDefault(); }
  }, true);
  C.joyAtivo = function () { return !!(C.ativo || (C.olhar && C.olhar.ativo) || (C.man && C.man.ativo)); };
  D.addEventListener("contextmenu", function (ev) { if (!campo(ev.target)) ev.preventDefault(); });
  D.addEventListener("selectstart", function (ev) { if (!campo(ev.target)) ev.preventDefault(); });
  D.addEventListener("keyup", function (ev) { C.teclas[ev.key.toLowerCase()] = false; });
  window.addEventListener("blur", function () { C.teclas = {}; });
  /* eixo combinado: joystick + teclado */
  C.eixos = function () {
    var t = C.teclas, kx = (t.arrowright || t.d ? 1 : 0) - (t.arrowleft || t.a ? 1 : 0), ky = (t.arrowup || t.w ? 1 : 0) - (t.arrowdown || t.s ? 1 : 0);
    var lm = (t.e ? 1 : 0) - (t.q ? 1 : 0);
    /* t150u: analógico de manobras radicais (direito) + teclado: R sobe rápido, T mergulha, Z/X curva fechada; N = nitro */
    var kmx = (t.x ? 1 : 0) - (t.z ? 1 : 0), kmy = (t.r ? 1 : 0) - (t.t ? 1 : 0);
    return { x: R.clamp(C.x + kx, -1, 1), y: R.clamp(C.y + ky, -1, 1), leme: R.clamp(C.leme + lm, -1, 1), teclado: !!(kx || ky), mx: R.clamp(C.man.x + kmx, -1, 1), my: R.clamp(C.man.y + kmy, -1, 1), nitro: !!(C.nitroBt || t.n) };
  };

  /* t150u: NITRO: segurar = turbo (a carga acaba em ~6 s e recarrega solta) */
  function nitro() {
    var b = R.$("ha-nitro"); if (!b) return;
    b.addEventListener("pointerdown", function (ev) { C.nitroBt = true; try { b.setPointerCapture(ev.pointerId); } catch (e) {} ev.preventDefault(); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (n) { b.addEventListener(n, function () { C.nitroBt = false; }); });
    b.addEventListener("click", function (ev) { ev.preventDefault(); ev.stopImmediatePropagation(); }, true);
  }
  C.iniciar = function () { joystick("joy2", "joy2-pino", C.man); nitro(); joystick("joy", "joy-pino", C); joystick("olhar", "olhar-pino", C.olhar); acelerador(); segurar("ha-leme-e", -1); segurar("ha-leme-d", 1); C.setAcel(0); };
})();
