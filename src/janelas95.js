// janelas95.js — ACDM-95: janelas 3D realistas com Interior Mapping (shader GLSL de paralaxe) SOMENTE nos prédios
// da rua à beira da praia (orla / Ocean Drive) que têm as varandas com guarda-corpo de vidro (predios584, fachadas "beach").
// Cada janela vira um painel de vidro arquitetônico: o raio de visão entra no quarto (piso, teto com luminária, parede do fundo
// e laterais em perspectiva 3D real que muda com o ângulo da câmera), com cortinas/persianas, silhuetas de mobília (sofá, mesa,
// quadro, abajur, estante, cama), luz interna variada por janela respondendo ao dia/noite, reflexo Fresnel do céu/mar/sol no vidro
// e esquadrias 3D metálicas escuras com travessa central. As varandas e guarda-corpos de vidro ficam 100% intactos (nada é movido,
// escondido ou alterado em predios584; os painéis ficam 3 cm à frente do vidro antigo e atrás do guarda-corpo).
// 2 draw calls (painéis + esquadrias), zero texturas, 100% procedural. Carregado só depois de Jogar via src/t483.js.
// Sem eval, sem innerHTML, sem rede.
import * as THREE from 'three';

const VS = [
  'attribute float aSeed;',
  'varying vec2 vUv; varying float vSeed; varying vec3 vW; varying vec3 vN; varying vec3 vT;',
  '#include <fog_pars_vertex>',
  'void main(){',
  '  vUv = uv; vSeed = aSeed;',
  '  vec4 lp = vec4(position, 1.0);',
  '  #ifdef USE_INSTANCING',
  '    lp = instanceMatrix * lp;',
  '  #endif',
  '  vec4 wp = modelMatrix * lp; vW = wp.xyz;',
  '  mat3 im = mat3(1.0);',
  '  #ifdef USE_INSTANCING',
  '    im = mat3(instanceMatrix);',
  '  #endif',
  '  vN = normalize(mat3(modelMatrix) * im * vec3(0.0, 0.0, 1.0));',
  '  vT = normalize(mat3(modelMatrix) * im * vec3(1.0, 0.0, 0.0));',
  '  vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;',
  '  #include <fog_vertex>',
  '}'].join('\n');

const FS = [
  '#ifdef GL_OES_standard_derivatives',
  '#extension GL_OES_standard_derivatives : enable',
  '#endif',
  'uniform float uNight; uniform float uNeon; uniform vec3 uSky; uniform vec3 uHor; uniform vec3 uSun;',
  'varying vec2 vUv; varying float vSeed; varying vec3 vW; varying vec3 vN; varying vec3 vT;',
  '#include <fog_pars_fragment>',
  '// hash estável sem sin(): o sin() de argumentos grandes em mediump variava por coluna de pixels e gerava listras verticais coloridas',
  'float h1(vec2 p){ vec3 q = fract(vec3(p.x, p.y, p.x) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }',
  'float rect(vec2 p, vec2 a, vec2 b){ vec2 fw = max(fwidth(p), vec2(1e-4)); vec2 s = smoothstep(a - fw, a + fw, p) * (1.0 - smoothstep(b - fw, b + fw, p)); return s.x * s.y; }',
  'float ell(vec2 p, vec2 c, vec2 r){ float l = length((p - c) / r); float w = max(fwidth(l), 0.01); return 1.0 - smoothstep(1.0 - w, 1.0 + w, l); }',
  // interseção raio x caixa alinhada (sala): devolve a distância de saída e a normal da face atingida
  'void main(){',
  '  vec2 uv = vUv;',
  '  float sd = vSeed;',
  '  float r1 = h1(vec2(sd * 91.7, 1.3)), r2 = h1(vec2(sd * 37.1, 5.7)), r3 = h1(vec2(sd * 13.9, 9.1)), r4 = h1(vec2(sd * 57.3, 3.3));',
  '  vec3 V = normalize(vW - cameraPosition);',           // câmera -> fragmento
  '  vec3 N = normalize(vN), T = normalize(vT);',
  '  float facing = clamp(dot(-V, N), 0.0, 1.0);',
  // ---- espaço do quarto: x ao longo da fachada (0..1), y altura (0..1), z profundidade (0 = vidro, + para dentro)
  '  const float D = 0.95;',                                // profundidade do quarto em unidades de largura da janela
  '  vec3 o = vec3(uv.x, uv.y, 0.0);',
  '  vec3 d = vec3(dot(V, T), V.y, -dot(V, N));',
  '  d.z = max(d.z, 0.015);',
  '  d.x = abs(d.x) < 0.002 ? (d.x < 0.0 ? -0.002 : 0.002) : d.x;',
  '  d.y = abs(d.y) < 0.002 ? (d.y < 0.0 ? -0.002 : 0.002) : d.y;',
  '  float tx = d.x > 0.0 ? (1.0 - o.x) / max(d.x, 1e-4) : -o.x / min(d.x, -1e-4);',
  '  float ty = d.y > 0.0 ? (1.0 - o.y) / max(d.y, 1e-4) : -o.y / min(d.y, -1e-4);',
  '  float tz = D / d.z;',
  '  float tHit = min(tz, min(tx, ty));',
  '  vec3 hp = o + d * tHit;',
  '  int face = (tHit == tz) ? 0 : ((tHit == ty) ? 1 : 2);',
  // ---- paleta do interior
  '  float warm = step(0.5, r2);',
  '  vec3 wallA = mix(vec3(0.93, 0.86, 0.74), vec3(0.80, 0.87, 0.90), step(0.66, r3));',   // Miami: creme / azul-claro
  '  wallA = mix(wallA, vec3(0.95, 0.80, 0.74), step(r3, 0.2));',                           // pêssego Art Deco
  '  vec3 wallN = mix(vec3(0.13, 0.15, 0.20), vec3(0.17, 0.14, 0.21), step(0.5, r3));',     // Neon: interiores escuros
  '  vec3 wall = mix(wallA, wallN, uNeon);',
  '  vec3 wood = mix(vec3(0.55, 0.36, 0.21), vec3(0.20, 0.20, 0.24), uNeon);',
  '  vec3 accent = mix(mix(vec3(0.20, 0.55, 0.62), vec3(0.86, 0.42, 0.40), warm), mix(vec3(0.10, 0.85, 0.95), vec3(0.95, 0.25, 0.75), warm), uNeon);',
  '  float day = 1.0 - uNight;',
  '  float litPick = h1(vec2(sd * 7.7, 2.2));',
  '  float lit = smoothstep(0.2, 0.8, uNight) * step(0.32, litPick) + 0.18 * day * step(0.82, litPick);', // luz acesa
  '  lit = clamp(lit, 0.0, 1.0);',
  '  vec3 lampCol = mix(vec3(1.0, 0.82, 0.55), mix(vec3(0.45, 0.95, 1.0), vec3(1.0, 0.62, 0.30), warm), uNeon);',
  '  vec3 c; float emis = 0.0;',
  '  float kind = floor(r1 * 4.0);',  // 0 sala, 1 quarto, 2 jantar/escritório, 3 lounge
  '  if (face == 0) {',
  '    vec2 q = hp.xy; c = wall;',
  '    c *= 1.0;',
  '    c = mix(c, wood * 0.8, rect(q, vec2(0.0, 0.0), vec2(1.0, 0.07)));',            // rodapé
  '    if (uNeon > 0.5) { float strip = rect(q, vec2(0.04, 0.90), vec2(0.96, 0.925)); c = mix(c, lampCol * 1.6, strip); emis += strip * 0.9; }', // friso luminoso
  '    if (kind < 0.5) {',                                                            // sala: TV, rack, quadro, abajur
  '      float tvB = rect(q, vec2(0.50, 0.40), vec2(0.86, 0.66)); float tvS = rect(q, vec2(0.52, 0.42), vec2(0.84, 0.64));',
  '      c = mix(c, vec3(0.04, 0.04, 0.05), tvB);',
  '      vec3 tvC = mix(vec3(0.25, 0.55, 0.95), vec3(0.95, 0.45, 0.70), 0.5 + 0.5 * sin(q.x * 9.0 + r4 * 6.0));',
  '      float tvOn = step(0.35, r4); c = mix(c, tvC * 1.25, tvS * tvOn); emis += tvS * tvOn * 0.8;',
  '      c = mix(c, wood, rect(q, vec2(0.46, 0.10), vec2(0.90, 0.30)));',
  '      c = mix(c, wood * 1.15, rect(q, vec2(0.08, 0.0), vec2(0.30, 0.62)));',          // estante
  '      for (int k = 0; k < 3; k++) { float yk = 0.14 + float(k) * 0.16; c = mix(c, accent * (0.7 + 0.2 * float(k)), rect(q, vec2(0.10, yk), vec2(0.28, yk + 0.10))); }',
  '      float pic = rect(q, vec2(0.50, 0.74), vec2(0.84, 0.88)); c = mix(c, mix(wood * 0.6, accent, rect(q, vec2(0.52, 0.755), vec2(0.82, 0.865))), pic);',
  '    } else if (kind < 1.5) {',                                                     // quarto: cabeceira, quadro
  '      c = mix(c, wood, rect(q, vec2(0.18, 0.22), vec2(0.74, 0.50)));',
  '      float pic = rect(q, vec2(0.30, 0.60), vec2(0.66, 0.80)); c = mix(c, mix(wood * 0.6, accent, rect(q, vec2(0.32, 0.615), vec2(0.64, 0.785))), pic);',
  '      c = mix(c, wood * 1.1, rect(q, vec2(0.82, 0.0), vec2(0.97, 0.70)));',
  '    } else if (kind < 2.5) {',                                                     // jantar: quadros e aparador
  '      c = mix(c, wood, rect(q, vec2(0.10, 0.0), vec2(0.46, 0.30)));',
  '      float p1 = rect(q, vec2(0.14, 0.48), vec2(0.36, 0.74)); c = mix(c, mix(wood * 0.6, accent, rect(q, vec2(0.155, 0.495), vec2(0.345, 0.725))), p1);',
  '      float p2 = rect(q, vec2(0.56, 0.46), vec2(0.84, 0.78)); c = mix(c, mix(wood * 0.6, vec3(0.95, 0.75, 0.35), rect(q, vec2(0.575, 0.475), vec2(0.825, 0.765))), p2);',
  '    } else {',                                                                     // lounge: painel de madeira e prateleira
  '      c = mix(c, wood * 0.95, rect(q, vec2(0.30, 0.08), vec2(0.96, 0.86)));',
  '      for (int k = 0; k < 6; k++) { float xk = 0.34 + float(k) * 0.105; c = mix(c, wood * 0.7, rect(q, vec2(xk, 0.08), vec2(xk + 0.012, 0.86))); }',
  '      c = mix(c, accent, rect(q, vec2(0.06, 0.40), vec2(0.24, 0.66)));',
  '      if (uNeon > 0.5) { float s2 = rect(q, vec2(0.32, 0.44), vec2(0.94, 0.455)); c = mix(c, lampCol * 1.5, s2); emis += s2; }',
  '    }',
  '  } else if (face == 1) {',
  '    if (d.y < 0.0) {',                                                             // piso: tábuas em perspectiva
  '      vec3 fl = mix(mix(vec3(0.62, 0.43, 0.26), vec3(0.50, 0.36, 0.24), step(0.5, r4)), mix(vec3(0.22, 0.22, 0.25), vec3(0.30, 0.28, 0.30), step(0.5, r4)), uNeon);',
  '      float plank = 0.0;',
  '      c = fl * (1.0 - plank);',
  '      float rug = rect(hp.xz, vec2(0.18, 0.25), vec2(0.82, 0.85)); c = mix(c, mix(accent * 0.75, vec3(0.80, 0.74, 0.64), 0.35 * (1.0 - uNeon)), rug * 0.8);',
  '    } else {',                                                                     // teto com luminária
  '      c = mix(vec3(0.96, 0.95, 0.92), vec3(0.30, 0.31, 0.35), uNeon);',
  '      float disc = ell(hp.xz, vec2(0.5, D * 0.5), vec2(0.13, 0.13));',
  '      float pend = step(0.5, r3) * ell(hp.xz, vec2(0.5, D * 0.45), vec2(0.07, 0.07));',
  '      float lamp = max(disc * step(r3, 0.5), pend);',
  '      c = mix(c, lampCol * (0.7 + 1.3 * lit), lamp); emis += lamp * (0.3 + 1.2 * lit);',
  '      if (uNeon > 0.5) { float ring = abs(length((hp.xz - vec2(0.5, D * 0.5)) / vec2(0.22, 0.22)) - 1.0) < 0.08 ? 1.0 : 0.0; c = mix(c, lampCol * 1.4, ring); emis += ring * 0.8; }',
  '    }',
  '  } else {',
  '    c = wall * 0.86;',
  '    float side = rect(vec2(hp.z, hp.y), vec2(0.25, 0.30), vec2(0.70, 0.62));',       // quadro/janela lateral
  '    c = mix(c, mix(vec3(0.55, 0.75, 0.90), accent, 0.4), side * 0.8);',
  '  }',
  // ---- mobília 3D dentro do quarto (caixas cruzadas pelo raio), dá paralaxe real entre móveis e paredes
  '  float bestT = tHit; vec3 furn = vec3(0.0); float fEmis = 0.0; bool hitF = false;',
  '  for (int i = 0; i < 4; i++) {',
  '    vec3 b0, b1, fc; float fe = 0.0; bool on = true;',
  '    if (i == 0) {',
  '      if (kind < 0.5 || kind > 2.5) { b0 = vec3(0.10, 0.0, 0.50); b1 = vec3(0.62, 0.30, 0.86); fc = mix(accent * 0.9, accent * 0.7, uNeon); }',
  '      else if (kind < 1.5) { b0 = vec3(0.16, 0.0, 0.30); b1 = vec3(0.76, 0.24, 0.92); fc = mix(vec3(0.92, 0.90, 0.86), vec3(0.55, 0.55, 0.62), uNeon); }',
  '      else { b0 = vec3(0.30, 0.0, 0.38); b1 = vec3(0.70, 0.27, 0.70); fc = wood; }',
  '    } else if (i == 1) {',
  '      if (kind < 0.5 || kind > 2.5) { b0 = vec3(0.10, 0.28, 0.76); b1 = vec3(0.62, 0.52, 0.88); fc = mix(accent * 0.75, accent * 0.6, uNeon); }', // encosto do sofá
  '      else if (kind < 1.5) { b0 = vec3(0.16, 0.22, 0.30); b1 = vec3(0.76, 0.34, 0.46); fc = vec3(0.96, 0.95, 0.92); }',                          // travesseiros
  '      else { b0 = vec3(0.36, 0.27, 0.44); b1 = vec3(0.64, 0.31, 0.64); fc = wood * 1.2; }',                                                     // tampo
  '    } else if (i == 2) {',
  '      if (kind < 0.5) { b0 = vec3(0.24, 0.0, 0.30); b1 = vec3(0.50, 0.15, 0.46); fc = wood * 1.1; }',                                          // mesa de centro
  '      else if (kind < 1.5) { b0 = vec3(0.80, 0.0, 0.32); b1 = vec3(0.94, 0.22, 0.46); fc = wood; }',                                           // criado-mudo
  '      else if (kind < 2.5) { b0 = vec3(0.20, 0.0, 0.42); b1 = vec3(0.28, 0.17, 0.64); fc = wood * 0.8; }',                                     // cadeira
  '      else { b0 = vec3(0.66, 0.0, 0.30); b1 = vec3(0.90, 0.16, 0.50); fc = mix(vec3(0.85, 0.82, 0.76), vec3(0.25, 0.25, 0.3), uNeon); }',
  '    } else {',
  '      b0 = vec3(0.86, 0.0, 0.62); b1 = vec3(0.90, 0.52, 0.66); fc = vec3(0.15, 0.15, 0.16);',                                                  // pedestal do abajur
  '      if (kind > 1.5 && kind < 2.5) on = false;',
  '    }',
  '    if (!on) continue;',
  '    vec3 inv = 1.0 / d;',
  '    vec3 ta = (b0 - o) * inv, tb = (b1 - o) * inv;',
  '    vec3 tmin = min(ta, tb), tmax = max(ta, tb);',
  '    float tn = max(max(tmin.x, tmin.y), tmin.z), tf = min(min(tmax.x, tmax.y), tmax.z);',
  '    if (tn <= tf && tn > 0.0 && tn < bestT) {',
  '      bestT = tn; hitF = true; vec3 fhp = o + d * tn;',
  '      float top = step(b1.y - 0.01, fhp.y);',
  '      furn = fc * (0.72 + 0.28 * top);',
  '      if (i == 1 && kind < 1.5) furn = fc;',
  '      fEmis = 0.0;',
  '    }',
  '  }',
  // cúpula do abajur (logo acima do pedestal)
  '  if (!(kind > 1.5 && kind < 2.5)) {',
  '    vec3 b0 = vec3(0.82, 0.52, 0.58), b1 = vec3(0.94, 0.66, 0.70);',
  '    vec3 inv = 1.0 / d; vec3 ta = (b0 - o) * inv, tb = (b1 - o) * inv;',
  '    float tn = max(max(min(ta.x, tb.x), min(ta.y, tb.y)), min(ta.z, tb.z)), tf = min(min(max(ta.x, tb.x), max(ta.y, tb.y)), max(ta.z, tb.z));',
  '    if (tn <= tf && tn > 0.0 && tn < bestT) { bestT = tn; hitF = true; furn = lampCol * (0.55 + 1.1 * lit); fEmis = 0.25 + 1.0 * lit; }',
  '  }',
  '  if (hitF) { c = furn; emis = fEmis; tHit = bestT; }',
  // ---- cortinas / persianas
  '  float curt = step(0.45, r4);',
  '  float cw = 0.07 + 0.08 * h1(vec2(sd * 3.3, 8.8));',
  '  float folds = 0.94 + 0.06 * sin(uv.x * 18.0) * (1.0 - smoothstep(0.010, 0.035, length(fwidth(vUv))));',
  '  float sideC = (1.0 - smoothstep(cw - 0.02, cw + 0.01, min(uv.x, 1.0 - uv.x))) * curt;',
  '  float bfw = max(fwidth(uv.y), 1e-4); float blind = step(0.86, r2) * smoothstep(0.78 - bfw, 0.78 + bfw, uv.y);',                    // persiana descida pela metade em algumas
  '  vec3 curtCol = mix(mix(vec3(0.92, 0.88, 0.80), accent * 0.8 + 0.2, step(0.5, r3)), mix(vec3(0.25, 0.27, 0.33), accent * 0.5, step(0.5, r3)), uNeon) * folds;',
  '  float blindL = blind * 0.82;',
  // ---- iluminação do interior
  '  float depthFade = 0.62 + 0.38 * (1.0 - clamp(tHit / 2.2, 0.0, 1.0));',
  '  float lampGlow = 1.0 - smoothstep(0.0, 1.1, length(hp - vec3(0.5, 0.95, D * 0.5)));',
  '  vec3 amb = mix(vec3(0.55 + 0.45 * day), vec3(0.30 + 0.25 * day), uNeon);',
  '  vec3 room = c * depthFade * mix(amb * 1.05, vec3(1.15) * lampCol * 1.35, lit);',
  '  room += lampCol * lit * lampGlow * 0.35 + lampCol * emis * 0.35;',
  '  room = mix(room, curtCol * mix(0.45 + 0.5 * day, 0.9 + 0.6 * lit, 0.5), max(sideC * 0.82, blindL * 0.55));',
  // ---- vidro: reflexo Fresnel do céu, horizonte/mar e sol
  '  vec3 R = reflect(V, N);',
  '  float up = clamp(R.y, -1.0, 1.0);',
  '  vec3 skyR = mix(uHor, uSky, smoothstep(-0.02, 0.45, up));',
  '  vec3 seaR = mix(uHor, mix(vec3(0.10, 0.42, 0.55), vec3(0.05, 0.10, 0.22), uNeon), smoothstep(0.0, -0.35, up));',
  '  vec3 refl = mix(seaR, skyR, step(0.0, up));',
  '  float sun = pow(max(dot(R, uSun), 0.0), 90.0);',
  '  refl += mix(vec3(1.0, 0.92, 0.75), vec3(0.6, 0.8, 1.0), uNeon) * sun * 1.4 * day;',
  '  float streak = 0.5 + 0.5 * sin((uv.x + uv.y) * 7.0 + sd * 5.0);',                // leve variação do reflexo no vidro
  '  refl *= 0.94 + 0.06 * streak;',
  '  float fres = 0.04 + 0.96 * pow(1.0 - facing, 5.0);',
  '  float reflAmt = clamp(0.05 + fres * 0.55 + 0.03 * day - 0.06 * lit, 0.03, 0.62);',
  '  vec3 tint = mix(vec3(0.86, 0.95, 0.97), vec3(0.80, 0.90, 1.0), uNeon);',
  '  vec3 col = mix(room * tint, refl, reflAmt);',
  // brilho neon refletido no vidro à noite (Neon Distrito)
  '  col += uNeon * uNight * vec3(0.10, 0.35, 0.45) * (0.3 + 0.7 * fres) * (0.5 + 0.5 * sin(uv.y * 12.0 + sd));',
  // ---- vedação interna escura junto à esquadria (sombra do caixilho)
  '  float edge = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));',
  '  col *= 0.70 + 0.30 * smoothstep(0.0, 0.035, edge);',
  '  float px = length(fwidth(vUv));',
  '  float lod = smoothstep(0.014, 0.050, px);',
  '  vec3 avgRoom = mix(mix(vec3(0.78, 0.70, 0.60), vec3(0.16, 0.20, 0.26), uNeon), lampCol * 0.55, lit * 0.45);',
  '  vec3 farCol = mix(avgRoom * tint, refl, clamp(reflAmt + 0.08, 0.06, 0.55));',
  '  col = mix(col, farCol, lod * 0.85);',
  '  gl_FragColor = vec4(col, 1.0);',
  '  #include <fog_fragment>',
  '}'].join('\n');

export class Janelas95 {
  constructor(G) {
    this.G = G;
    this.neon = /Neon/i.test(document.title) || /neon/i.test(location.pathname) ? 1 : 0;
    this.built = false; this.meshes = []; this.n = 0; this.tries = 0;
  }

  _collect() {
    const G = this.G; let glass = null; const rails = [];
    G.scene.traverse(o => { if (o.name === 'aptGlass584' && o.isInstancedMesh) glass = o; if (o.name === 'guardaCorpo584' && o.isInstancedMesh) rails.push(o); });
    if (!glass || !rails.length) return null;
    const M = new THREE.Matrix4(), R = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    const railPts = [];
    for (const rc of rails) for (let i = 0; i < rc.count; i++) { rc.getMatrixAt(i, R); railPts.push([R.elements[12], R.elements[13], R.elements[14]]); }
    const list = [];
    for (let i = 0; i < glass.count; i++) {
      glass.getMatrixAt(i, M); M.decompose(p, q, s);
      // só a fileira de prédios da beira da praia (fachada leste em x≈288, vidro em x≈289,42)
      if (!(p.x > 289.2 && p.x < 289.7)) continue;
      // e só janelas que têm a varanda com guarda-corpo de vidro logo à frente
      let hasRail = false;
      for (const r of railPts) { if (Math.abs(r[2] - p.z) < 0.3 && Math.abs(r[1] - p.y) < 0.3 && r[0] > p.x && r[0] < p.x + 1.6) { hasRail = true; break; } }
      if (!hasRail) continue;
      list.push({ x: p.x, y: p.y, z: p.z, q: q.clone(), sx: s.x, sy: s.y });
    }
    return list;
  }


  // As salas antigas (apt584_*) têm móveis/cortinas que avançam até ~0,5 m à frente do vidro antigo e o cobririam;
  // e o vidro antigo (aptGlass584, transparente) lavaria o interior novo. Zeramos SOMENTE as instâncias da fachada
  // da beira-mar que correspondem a uma janela substituída (mesma altura e mesmo z, ~1,37 m atrás do vidro).
  // Varandas, guarda-corpos de vidro, corrimãos e brises não são tocados.
  _hideOld(list) {
    const G = this.G; const apts = []; let glass = null;
    G.scene.traverse(o => { if (/^apt584_\d$/.test(o.name) && o.isInstancedMesh) apts.push(o); if (o.name === 'aptGlass584' && o.isInstancedMesh) glass = o; });
    const M = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
    const match = (x, y, z, back) => {
      for (const w of list) { if (Math.abs(w.y - y) < 0.08 && Math.abs(w.z - z) < 0.08 && Math.abs((w.x - x) - back) < 0.12) return true; }
      return false;
    };
    let hiddenApt = 0, hiddenGlass = 0;
    for (const a of apts) {
      let ch = false;
      for (let i = 0; i < a.count; i++) {
        a.getMatrixAt(i, M); M.decompose(p, q, sc);
        if (sc.x === 0 && sc.y === 0) continue;
        if (!(p.x > 287.8 && p.x < 288.3)) continue;
        if (!match(p.x, p.y, p.z, 1.37)) continue;
        M.compose(p, q, sc.set(0, 0, 0)); a.setMatrixAt(i, M); ch = true; hiddenApt++;
      }
      if (ch) { a.instanceMatrix.needsUpdate = true; a.computeBoundingSphere(); }
    }
    if (glass) {
      let ch = false;
      for (let i = 0; i < glass.count; i++) {
        glass.getMatrixAt(i, M); M.decompose(p, q, sc);
        if (sc.x === 0 && sc.y === 0) continue;
        if (!(p.x > 289.2 && p.x < 289.7)) continue;
        if (!match(p.x, p.y, p.z, 0)) continue;
        M.compose(p, q, sc.set(0, 0, 0)); glass.setMatrixAt(i, M); ch = true; hiddenGlass++;
      }
      if (ch) { glass.instanceMatrix.needsUpdate = true; glass.computeBoundingSphere(); }
    }
    this.hiddenApt = hiddenApt; this.hiddenGlass = hiddenGlass;
  }

  build() {
    const list = this._collect();
    if (!list) return false;
    this.built = true;
    this.n = list.length; if (!list.length) return true;
    const fog = THREE.UniformsLib.fog;
    const mat = this.mat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([fog, { uNight: { value: 0 }, uNeon: { value: this.neon }, uSky: { value: new THREE.Color(0x5aa6e6) }, uHor: { value: new THREE.Color(0xd6ecf7) }, uSun: { value: new THREE.Vector3(0.55, 0.35, 0.76).normalize() } }]),
      vertexShader: VS, fragmentShader: FS, fog: true, side: THREE.FrontSide, extensions: { derivatives: true }, precision: 'highp',
    });
    const pg = new THREE.PlaneGeometry(1, 1); pg.translate(0, 0.5, 0);
    const seeds = new Float32Array(list.length);
    const im = new THREE.InstancedMesh(pg, mat, list.length); im.name = 'janelas95';
    const m = new THREE.Matrix4(), pos = new THREE.Vector3(), scl = new THREE.Vector3(), out = new THREE.Vector3();
    // esquadrias 3D: 4 perfis + travessa central + peitoril, numa única geometria por janela
    const parts = [];
    const bar = (cx, cy, cz, sx, sy, sz) => { const g = new THREE.BoxGeometry(sx, sy, sz); g.translate(cx, cy, cz); parts.push(g); };
    const fw = 0.035; // largura do perfil em fração (geometria unitária; escala por instância)
    bar(-0.5 - fw / 2, 0.5, 0.02, fw, 1 + 2 * fw, 0.05);
    bar(0.5 + fw / 2, 0.5, 0.02, fw, 1 + 2 * fw, 0.05);
    bar(0, 1 + fw / 2, 0.02, 1 + 2 * fw, fw, 0.05);
    bar(0, -fw / 2, 0.02, 1 + 2 * fw, fw, 0.05);
    bar(0, 0.5, 0.012, 0.018, 1, 0.035);                 // travessa central
    bar(0, 0.66, 0.012, 1, 0.014, 0.03);                 // travessa horizontal
    const fg = mergeGeos(parts);
    const frameM = new THREE.MeshBasicMaterial({ color: this.neon ? 0x1b2230 : 0x2c3138 });
    const fm = new THREE.InstancedMesh(fg, frameM, list.length); fm.name = 'esquadrias95';
    this._hideOld(list);
    list.forEach((w, i) => {
      out.set(0, 0, 1).applyQuaternion(w.q);
      pos.set(w.x, w.y, w.z).addScaledVector(out, 0.035);  // 3 cm à frente do vidro antigo (sem z-fighting), bem atrás do guarda-corpo (~1 m)
      scl.set(w.sx, w.sy, 1);
      m.compose(pos, w.q, scl); im.setMatrixAt(i, m); fm.setMatrixAt(i, m);
      seeds[i] = ((Math.sin(w.z * 12.9898 + w.y * 78.233) * 43758.5453) % 1 + 1) % 1;
    });
    pg.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
    im.instanceMatrix.needsUpdate = true; fm.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere(); fm.computeBoundingSphere();
    im.frustumCulled = true; fm.frustumCulled = true;
    this.G.scene.add(im); this.G.scene.add(fm); this.meshes.push(im, fm);
    return true;
  }

  update(dt, t, camera) {
    const G = this.G; if (!G.started) return;
    if (!this.built) {
      const P = G.nov && G.nov.parts && G.nov.parts.predios584; if (!P) return;
      const now = performance.now(); if (!this.t0) this.t0 = now; if (now - this.t0 < 800) return;
      this.build(); return;
    }
    if (!this.mat) return;
    const u = this.mat.uniforms; const night = (G.env && G.env.night) || 0; u.uNight.value = night;
    const fog = G.scene && G.scene.fog;
    if (fog) {
      u.fogColor.value.copy(fog.color); if (fog.density != null) u.fogDensity.value = fog.density; if (fog.near != null) { u.fogNear.value = fog.near; u.fogFar.value = fog.far; }
      u.uHor.value.copy(fog.color).lerp(this._w || (this._w = new THREE.Color(0xffffff)), 0.25);
      u.uSky.value.copy(fog.color).lerp(this._b || (this._b = new THREE.Color(0x2f7fd0)), 0.55).multiplyScalar(1 - 0.75 * night);
    }
    const sun = G.env && (G.env.sunDir || (G.env.sun && G.env.sun.position));
    if (sun && sun.isVector3 && sun.lengthSq() > 0) u.uSun.value.copy(sun).normalize();
  }

  info() { return { built: this.built, janelas: this.n, ocultasApt: this.hiddenApt, ocultasVidro: this.hiddenGlass, neon: this.neon, malhas: this.meshes.length, draws: this.meshes.filter(m => m.visible).length }; }
}

// mescla geometrias indexadas simples (posição + normal) sem depender de addons
function mergeGeos(list) {
  const pos = [], nor = [], idx = []; let base = 0;
  for (const g of list) {
    const p = g.attributes.position, n = g.attributes.normal, ix = g.index;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); }
    for (let i = 0; i < ix.count; i++) idx.push(ix.getX(i) + base);
    base += p.count; g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setIndex(idx); return out;
}
