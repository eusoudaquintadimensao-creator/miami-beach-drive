/* Solara Rota 5D · t155u: worker do mundo — baixa um pedaço vetorial z14 (OpenFreeMap/OpenMapTiles), decodifica o protobuf (MVT)
   e devolve só o que o jogo precisa para andar: prédios e água (polígonos, anel externo) e vias (segmentos), já indexados em grade de 64 unidades (~35 m).
   Fora da thread principal: nada de querySourceFeatures a cada quadro. Vias em túnel (brunnel=tunnel) ou abaixo do chão (layer<0) ficam de fora. */
"use strict";
var G = 64, EXT = 4096;
function Pbf(buf) { this.b = buf; this.p = 0; this.n = buf.length; }
Pbf.prototype.varint = function () { var b = this.b, r = 0, s = 0, x; do { x = b[this.p++]; if (s < 28) r |= (x & 0x7f) << s; else r += (x & 0x7f) * Math.pow(2, s); s += 7; } while (x >= 0x80); return r >>> 0 === r ? r : r; };
Pbf.prototype.skip = function (t) { if (t === 0) this.varint(); else if (t === 2) this.p += this.varint(); else if (t === 5) this.p += 4; else if (t === 1) this.p += 8; else throw new Error("tipo " + t); };
Pbf.prototype.str = function (l) { var e = this.p + l, s = new TextDecoder().decode(this.b.subarray(this.p, e)); this.p = e; return s; };
function zz(n) { return (n >>> 1) ^ -(n & 1); }
function valor(pb, end) { var v = null; while (pb.p < end) { var k = pb.varint(), f = k >> 3, t = k & 7;
  if (f === 1) v = pb.str(pb.varint()); else if (f === 2) { v = new DataView(pb.b.buffer, pb.b.byteOffset + pb.p, 4).getFloat32(0, true); pb.p += 4; }
  else if (f === 3) { v = new DataView(pb.b.buffer, pb.b.byteOffset + pb.p, 8).getFloat64(0, true); pb.p += 8; }
  else if (f === 4 || f === 5) v = pb.varint(); else if (f === 6) v = zz(pb.varint()); else if (f === 7) v = !!pb.varint(); else pb.skip(t); } return v; }
function geom(cmds, sc) { var rings = [], cur = null, x = 0, y = 0, i = 0;
  while (i < cmds.length) { var c = cmds[i++], id = c & 7, n = c >> 3;
    if (id === 1 || id === 2) { for (var j = 0; j < n; j++) { x += zz(cmds[i++]); y += zz(cmds[i++]); if (id === 1) { cur = []; rings.push(cur); } cur.push(x * sc, y * sc); } }
    else if (id === 7) { if (cur && cur.length >= 2) cur.push(cur[0], cur[1]); } }
  return rings; }
function area(r) { var a = 0; for (var i = 0; i < r.length - 2; i += 2) a += r[i] * r[i + 3] - r[i + 2] * r[i + 1]; return a / 2; }
var HW = { motorway: 7, trunk: 6.5, primary: 6, secondary: 4.5, tertiary: 4.5, minor: 3.5, service: 2.5, track: 2, path: 1.5, raceway: 4, busway: 3.5 };
var CLS = ["motorway", "trunk", "primary", "secondary", "tertiary", "minor", "service", "track", "path", "raceway", "busway"];
function camada(pb, end, out) {
  var nome = "", keys = [], vals = [], feats = [], ext = EXT;
  while (pb.p < end) { var k = pb.varint(), f = k >> 3, t = k & 7;
    if (f === 1) nome = pb.str(pb.varint());
    else if (f === 2) { var l = pb.varint(); feats.push([pb.p, pb.p + l]); pb.p += l; }
    else if (f === 3) keys.push(pb.str(pb.varint()));
    else if (f === 4) { var lv = pb.varint(); vals.push(valor(pb, pb.p + lv)); }
    else if (f === 5) ext = pb.varint(); else pb.skip(t); }
  if (nome !== "building" && nome !== "water" && nome !== "transportation") return;
  var sc = EXT / ext;
  for (var i = 0; i < feats.length; i++) {
    pb.p = feats[i][0]; var fe = feats[i][1], tags = null, tipo = 0, cmds = null;
    while (pb.p < fe) { var k2 = pb.varint(), f2 = k2 >> 3, t2 = k2 & 7;
      if (f2 === 2 || f2 === 4) { var l2 = pb.varint(), e2 = pb.p + l2, a = []; while (pb.p < e2) a.push(pb.varint()); if (f2 === 2) tags = a; else cmds = a; }
      else if (f2 === 3) tipo = pb.varint(); else pb.skip(t2); }
    if (!cmds) continue; var pr = {}; if (tags) for (var j = 0; j + 1 < tags.length; j += 2) pr[keys[tags[j]]] = vals[tags[j + 1]];
    var rings = geom(cmds, sc);
    if (nome === "transportation") {
      if (tipo !== 2) continue; var cl = CLS.indexOf(pr["class"]); if (cl < 0) continue;
      if (pr.brunnel === "tunnel" || (+pr.layer || 0) < 0) continue;
      var sub = pr.subclass || "", pe = cl !== 0 && cl !== 1 && pr.access !== "no", carro = cl !== 8 || sub === "pedestrian" && false;
      for (var r = 0; r < rings.length; r++) { var rg = rings[r]; for (var q = 0; q + 3 < rg.length; q += 2) out.segs.push(rg[q], rg[q + 1], rg[q + 2], rg[q + 3]), out.sc.push(cl), out.so.push(pr.oneway === 1 || pr.oneway === "1" ? 1 : pr.oneway === -1 ? -1 : 0), out.sf.push((pe ? 1 : 0) | (carro ? 2 : 0)); }
    } else {
      if (tipo !== 3) continue; if (nome === "building" && (+pr.render_min_height || 0) > 6) continue; /* vão livre (passagem): não é parede no chão */
      var ext0 = rings.filter(function (rr) { return rr.length >= 8 && area(rr) > 0; }); if (!ext0.length) ext0 = rings.filter(function (rr) { return rr.length >= 8; });
      for (var e = 0; e < ext0.length; e++) out.polys.push({ r: ext0[e], k: nome === "water" ? 1 : 0 });
    }
  }
}
function decodificar(buf) {
  var pb = new Pbf(new Uint8Array(buf)), out = { polys: [], segs: [], sc: [], so: [], sf: [] };
  while (pb.p < pb.n) { var k = pb.varint(), f = k >> 3, t = k & 7; if (f === 3) { var l = pb.varint(), e = pb.p + l; camada(pb, e, out); pb.p = e; } else pb.skip(t); }
  return out;
}
function indexar(o) {
  var gp = {}, gs = {}, P = [], B = new Float32Array(o.polys.length * 4), K = new Uint8Array(o.polys.length);
  o.polys.forEach(function (pl, i) { var r = pl.r, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (var j = 0; j < r.length; j += 2) { if (r[j] < x0) x0 = r[j]; if (r[j] > x1) x1 = r[j]; if (r[j + 1] < y0) y0 = r[j + 1]; if (r[j + 1] > y1) y1 = r[j + 1]; }
    P.push(new Float32Array(r)); B.set([x0, y0, x1, y1], i * 4); K[i] = pl.k;
    for (var gx = Math.floor(x0 / G); gx <= Math.floor(x1 / G); gx++) for (var gy = Math.floor(y0 / G); gy <= Math.floor(y1 / G); gy++) { var c = gx + "," + gy; (gp[c] || (gp[c] = [])).push(i); } });
  var S = new Float32Array(o.segs);
  for (var i = 0; i < S.length / 4; i++) { var a = S[i * 4], b = S[i * 4 + 1], c2 = S[i * 4 + 2], d = S[i * 4 + 3];
    for (var gx2 = Math.floor(Math.min(a, c2) / G); gx2 <= Math.floor(Math.max(a, c2) / G); gx2++) for (var gy2 = Math.floor(Math.min(b, d) / G); gy2 <= Math.floor(Math.max(b, d) / G); gy2++) { var c3 = gx2 + "," + gy2; (gs[c3] || (gs[c3] = [])).push(i); } }
  return { P: P, B: B, K: K, S: S, SC: new Uint8Array(o.sc), SO: new Int8Array(o.so), SF: new Uint8Array(o.sf), gp: gp, gs: gs };
}
self.onmessage = function (ev) {
  var m = ev.data, t0 = Date.now();
  fetch(m.url, { credentials: "omit" }).then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.arrayBuffer(); }).then(function (buf) {
    var t1 = Date.now(), o = decodificar(buf), t2 = Date.now(), ix = indexar(o);
    ix.key = m.key; ix.ms = { baixar: t1 - t0, decod: t2 - t1, indice: Date.now() - t2 }; ix.kb = Math.round(buf.byteLength / 1024);
    self.postMessage(ix);
  }).catch(function (e) { self.postMessage({ key: m.key, erro: String(e && e.message || e) }); });
};
