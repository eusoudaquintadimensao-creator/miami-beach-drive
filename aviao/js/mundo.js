/* Solara Rota 5D · t155u: MUNDO — índice de prédios, água e vias por pedaço z14 (feito no worker mundo-worker.js, uma vez por pedaço).
   Dá ao jogo: solido(p) (dentro de prédio/água?), empurrar(p, raio) (depenetra um círculo e desliza pela parede) e via(p, raio, modo)
   (via mais próxima: distância, ponto, rumo, meia-largura, mão única). Coordenadas internas: unidades do pedaço (4096 por pedaço, ~0,5 m).
   Técnicas (índice em grade, depenetração "move and slide", ímã na rua, recolocar na rua) inspiradas no estudo /workspace/estudos/estudo-gta-rota.md:
   haesleinhuepf/drive (MIT) e donmutti/city (só ideias; nenhum código copiado). */
(function () {
  "use strict";
  var R = window.Rota, Z = 14, NT = 1 << Z, EXT = 4096, G = 64, RAD = Math.PI / 180;
  var HW = [7, 6.5, 6, 4.5, 4.5, 3.5, 2.5, 2, 1.5, 4, 3.5];
  var M = R.mundo = { tiles: {}, pend: {}, tpl: null, worker: null, ligado: true, stats: { pedacos: 0, ms: [] } };
  function tileDe(p) { var fx = (p[1] + 180) / 360 * NT, s = Math.sin(p[0] * RAD), fy = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * NT; var tx = Math.floor(fx), ty = Math.floor(fy); return { tx: tx, ty: ty, u: (fx - tx) * EXT, v: (fy - ty) * EXT }; }
  function deTile(tx, ty, u, v) { var fx = (tx + u / EXT) / NT, fy = (ty + v / EXT) / NT, lon = fx * 360 - 180, n = Math.PI * (1 - 2 * fy); return [Math.atan((Math.exp(n) - Math.exp(-n)) / 2) / RAD, lon]; }
  function mpu(lat) { return 40075016.686 * Math.cos(lat * RAD) / (NT * EXT); }
  M.tileDe = tileDe;
  M.iniciar = function (map) {
    M.map = map; if (M.worker) return;
    try { var src = map.getSource("openmaptiles"), t = src && (src.tiles || (src._options && src._options.tiles)); if (t && t[0]) M.tpl = String(t[0]).replace(/^rc:\/\//, "https://"); } catch (e) {}
    if (!M.tpl) { fetch("https://tiles.openfreemap.org/planet", { credentials: "omit" }).then(function (r) { return r.json(); }).then(function (j) { if (j && j.tiles) M.tpl = j.tiles[0]; }).catch(function () {}); }
    var v = (document.querySelector('script[src*="js/mundo.js"]') || {}).src || ""; v = v.indexOf("?") >= 0 ? v.slice(v.indexOf("?")) : "";
    try { M.worker = new Worker("js/mundo-worker.js" + v); } catch (e) { M.erro = String(e && e.message); return; }
    M.worker.onmessage = function (ev) { var d = ev.data; delete M.pend[d.key]; if (d.erro) { M.erroUlt = d.erro; M.falhas = (M.falhas || 0) + 1; M.tiles[d.key] = { vazio: true, t: Date.now() }; return; }
      d.t = Date.now(); M.tiles[d.key] = d; M.stats.pedacos++; M.stats.ms.push(d.ms); if (M.stats.ms.length > 12) M.stats.ms.shift(); };
  };
  /* pede os pedaços em volta de p (3x3) e esquece os longe; chamado ~1x/s */
  M.tick = function (p) {
    if (!M.worker || !M.tpl || !p) return; var q = tileDe(p), n = Object.keys(M.pend).length;
    for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) {
      var k = (q.tx + dx) + "/" + (q.ty + dy), t = M.tiles[k]; if (M.pend[k] || (t && !(t.vazio && Date.now() - t.t > 20000))) continue;
      var perto = !dx && !dy || (q.u < 700 && dx < 0) || (q.u > EXT - 700 && dx > 0) || (q.v < 700 && dy < 0) || (q.v > EXT - 700 && dy > 0); if (!perto && n >= 1) continue; if (n >= 2) continue;
      M.pend[k] = Date.now(); n++; M.worker.postMessage({ key: k, url: M.tpl.replace("{z}", Z).replace("{x}", q.tx + dx).replace("{y}", q.ty + dy) });
    }
    for (var kk in M.pend) if (Date.now() - M.pend[kk] > 30000) delete M.pend[kk];
    for (var k2 in M.tiles) { var a = k2.split("/"); if (Math.abs(+a[0] - q.tx) > 2 || Math.abs(+a[1] - q.ty) > 2) delete M.tiles[k2]; }
  };
  function loc(p) { var q = tileDe(p); q.t = M.tiles[q.tx + "/" + q.ty]; if (q.t && q.t.vazio) q.t = null; q.m = mpu(p[0]); return q; }
  M.pronto = function (p) { return M.ligado && !!loc(p).t; };
  function pip(x, y, r) { var ins = false; for (var a = 0, c = r.length - 2; a < r.length; c = a, a += 2) { var ya = r[a + 1], yc = r[c + 1]; if (((ya > y) !== (yc > y)) && (x < (r[c] - r[a]) * (y - ya) / (yc - ya) + r[a])) ins = !ins; } return ins; }
  function cand(t, u, v, rr) { var out = [], vis = {}; for (var gx = Math.floor((u - rr) / G); gx <= Math.floor((u + rr) / G); gx++) for (var gy = Math.floor((v - rr) / G); gy <= Math.floor((v + rr) / G); gy++) { var c = t.gp[gx + "," + gy]; if (c) for (var i = 0; i < c.length; i++) if (!vis[c[i]]) { vis[c[i]] = 1; out.push(c[i]); } } return out; }
  function borda(x1, y1, x2, y2) { return (x1 === x2 && (x1 <= 0 || x1 >= EXT)) || (y1 === y2 && (y1 <= 0 || y1 >= EXT)); } /* aresta de corte do pedaço: parede falsa */
  function aceita(t, i, o) { return t.K[i] === 1 ? o.agua !== false : o.predios !== false; }
  M.solido = function (p, o) { if (!M.ligado) return false; o = o || {}; var q = loc(p), t = q.t; if (!t) return false; var c = cand(t, q.u, q.v, 0);
    for (var j = 0; j < c.length; j++) { var i = c[j], B = t.B; if (!aceita(t, i, o) || q.u < B[i * 4] || q.u > B[i * 4 + 2] || q.v < B[i * 4 + 1] || q.v > B[i * 4 + 3]) continue; if (pip(q.u, q.v, t.P[i])) return true; } return false; };
  /* círculo de raio rM em p: se dentro de prédio/água ou encostando, empurra para fora (até 3 vezes, para os cantos). Devolve [lat,lon] (o mesmo p se livre) */
  M.empurrar = function (p, rM, o) {
    if (!M.ligado) return p; o = o || {}; var q = loc(p), t = q.t; if (!t) return p; var r = rM / q.m, u = q.u, v = q.v, mexeu = false;
    for (var it = 0; it < 3; it++) {
      var c = cand(t, u, v, r + 2), melhor = null;
      for (var j = 0; j < c.length; j++) { var i = c[j], B = t.B; if (!aceita(t, i, o) || u < B[i * 4] - r || u > B[i * 4 + 2] + r || v < B[i * 4 + 1] - r || v > B[i * 4 + 3] + r) continue;
        var P = t.P[i], den = pip(u, v, P), bd = 1e18, bx = 0, by = 0;
        if (!den && !(u >= B[i * 4] - r && u <= B[i * 4 + 2] + r)) continue;
        for (var a = 0; a + 3 < P.length; a += 2) { var x1 = P[a], y1 = P[a + 1], x2 = P[a + 2], y2 = P[a + 3]; if (borda(x1, y1, x2, y2)) continue;
          var dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy, k = l2 ? Math.max(0, Math.min(1, ((u - x1) * dx + (v - y1) * dy) / l2)) : 0, cx = x1 + k * dx, cy = y1 + k * dy, d2 = (u - cx) * (u - cx) + (v - cy) * (v - cy);
          if (d2 < bd) { bd = d2; bx = cx; by = cy; } }
        if (bd === 1e18) continue; var d = Math.sqrt(bd);
        if (den || d < r) { var pen = den ? d + r : r - d; if (!melhor || pen > melhor.pen) melhor = { pen: pen, den: den, cx: bx, cy: by, d: d }; } }
      if (!melhor) break; mexeu = true;
      var nx = u - melhor.cx, ny = v - melhor.cy, nl = Math.sqrt(nx * nx + ny * ny) || 1; if (melhor.den) { nx = -nx; ny = -ny; }
      u = melhor.cx + nx / nl * (r + 0.04 / q.m); v = melhor.cy + ny / nl * (r + 0.04 / q.m);
    }
    return mexeu ? deTile(q.tx, q.ty, u, v) : p;
  };
  /* via mais próxima (modo "pe" ou "carro"): { d (m até o eixo), c [lat,lon], rumo (do segmento), hw (meia-largura m), mao (mão única: 1/-1/0), cls } */
  M.via = function (p, rM, modo) {
    if (!M.ligado) return null; var q = loc(p), t = q.t; if (!t) return null; var r = rM / q.m, bit = modo === "carro" ? 2 : 1, u = q.u, v = q.v, best = null, bd = r * r, vis = {};
    for (var gx = Math.floor((u - r) / G); gx <= Math.floor((u + r) / G); gx++) for (var gy = Math.floor((v - r) / G); gy <= Math.floor((v + r) / G); gy++) { var c = t.gs[gx + "," + gy]; if (!c) continue;
      for (var j = 0; j < c.length; j++) { var i = c[j]; if (vis[i]) continue; vis[i] = 1; if (!(t.SF[i] & bit)) continue; var S = t.S, x1 = S[i * 4], y1 = S[i * 4 + 1], x2 = S[i * 4 + 2], y2 = S[i * 4 + 3];
        var dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy, k = l2 ? Math.max(0, Math.min(1, ((u - x1) * dx + (v - y1) * dy) / l2)) : 0, cx = x1 + k * dx, cy = y1 + k * dy, d2 = (u - cx) * (u - cx) + (v - cy) * (v - cy);
        if (d2 < bd) { bd = d2; best = { i: i, cx: cx, cy: cy, dx: dx, dy: dy }; } } }
    if (!best) return null; var cl = t.SC[best.i];
    return { d: Math.sqrt(bd) * q.m, c: deTile(q.tx, q.ty, best.cx, best.cy), rumo: (Math.atan2(best.dx, -best.dy) / RAD + 360) % 360, hw: HW[cl] || 3, mao: t.SO[best.i], cls: cl };
  };
  M.info = function () { return { pedacos: Object.keys(M.tiles).length, pend: Object.keys(M.pend).length, tpl: !!M.tpl, erro: M.erro || M.erroUlt || null, ms: M.stats.ms.slice(-3) }; };
})();
