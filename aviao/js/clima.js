/* Solara Rota 5D · tempo real (Open-Meteo, sem chave): vento e rajadas mexem no avião, nuvens deixam o céu e o horizonte mais cinzentos.
   Pede no máximo a cada 10 min ou ao andar 30 km; guarda o último no aparelho para jogar offline. */
(function () {
  "use strict";
  var R = window.Rota, LS = window.localStorage, CH = "solara-rota.clima";
  var C = R.clima = { d: null, p: null, t: 0, pedindo: false };
  try { C.d = JSON.parse(LS.getItem(CH) || "null"); } catch (e) { C.d = null; }
  var NOMES = { pt: ["céu limpo", "poucas nuvens", "parcialmente nublado", "nublado", "neblina", "garoa", "chuva", "neve", "pancadas de chuva", "trovoadas"],
    en: ["clear sky", "few clouds", "partly cloudy", "overcast", "fog", "drizzle", "rain", "snow", "showers", "thunderstorms"],
    es: ["cielo despejado", "pocas nubes", "parcialmente nublado", "nublado", "niebla", "llovizna", "lluvia", "nieve", "chubascos", "tormentas"] };
  function tipo(c) { return c === 0 ? 0 : c === 1 ? 1 : c === 2 ? 2 : c === 3 ? 3 : c <= 48 ? 4 : c <= 57 ? 5 : c <= 67 ? 6 : c <= 77 ? 7 : c <= 86 ? 8 : 9; }
  C.descricao = function () {
    var d = C.d; if (!d) return "";
    var kt = Math.round(d.v * 1.944);
    return (NOMES[R.lang] || NOMES.pt)[tipo(d.cod)] + " · " + (kt < 2 ? (R.lang === "en" ? "calm wind" : R.lang === "es" ? "viento en calma" : "vento calmo") : R.fmt("ventoTxt", { v: kt, r: R.dirNome(d.dir) }));
  };
  C.aplicar = function () {
    var d = C.d; if (!d) return;
    R.aviao.vento = { v: d.v, dir: d.dir, raj: d.raj };
    R.jogo && R.jogo.luz && R.jogo.luz(true);
  };
  C.atualizar = function (p) {
    if (!p || C.pedindo || !R.online()) return;
    if (C.p && R.dist(C.p, p) < 30000 && Date.now() - C.t < 600000) return;
    C.pedindo = true;
    var u = "https://api.open-meteo.com/v1/forecast?latitude=" + p[0].toFixed(2) + "&longitude=" + p[1].toFixed(2) + "&current=wind_speed_10m,wind_direction_10m,wind_gusts_10m,cloud_cover,weather_code,is_day&wind_speed_unit=ms";
    fetch(u, { credentials: "omit" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      C.pedindo = false; if (!j || !j.current) return;
      var c = j.current, novo = !C.d || tipo(C.d.cod) !== tipo(c.weather_code);
      C.d = { v: +c.wind_speed_10m || 0, dir: +c.wind_direction_10m || 0, raj: +c.wind_gusts_10m || 0, nuvens: +c.cloud_cover || 0, cod: +c.weather_code || 0, t: Date.now() };
      C.p = p.slice(); C.t = Date.now(); try { LS.setItem(CH, JSON.stringify(C.d)); } catch (e) {}
      C.aplicar();
      if (novo && R.narra) R.narra.mostrar(R.fmt("tempoAgora", { t: C.descricao() }), R.jogo && R.jogo.modo === "aviao");
    }).catch(function () { C.pedindo = false; });
  };
  if (C.d) setTimeout(C.aplicar, 0);
})();
