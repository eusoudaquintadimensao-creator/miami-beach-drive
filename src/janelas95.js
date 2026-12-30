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
  'varying vec2 vUv; varying float vSeed; varying vec3 vW; varying vec3 vN; varying vec3 vT; varying vec2 vSz;',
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
  '  vSz = vec2(length(mat3(modelMatrix) * im[0]), length(mat3(modelMatrix) * im[1]));',
  '  vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;',
  '  #include <fog_vertex>',
  '}'].join('\n');

const FS = `#ifdef GL_OES_standard_derivatives
#extension GL_OES_standard_derivatives : enable
#endif
uniform float uNight; uniform float uNeon; uniform vec3 uSky; uniform vec3 uHor; uniform vec3 uSun; uniform float uTime;
varying vec2 vUv; varying float vSeed; varying vec3 vW; varying vec3 vN; varying vec3 vT; varying vec2 vSz;
#include <fog_pars_fragment>
// hash estável sem sin() (o sin() de argumento grande gerava listras/granulado)
float h1(vec2 p){ vec3 q = fract(vec3(p.x, p.y, p.x) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float sat(float x){ return clamp(x, 0.0, 1.0); }
// retângulo 2D anti-serrilhado
float gFw;   // tamanho do pixel em metros, medido fora dos ifs (derivadas dentro de if divergente geravam pontinhos)
float rect(vec2 p, vec2 a, vec2 b){ vec2 fw = vec2(max(gFw, 1e-4)); vec2 s = smoothstep(a - fw, a + fw, p) * (1.0 - smoothstep(b - fw, b + fw, p)); return s.x * s.y; }
// listras periódicas anti-serrilhadas (tábuas, ripas, livros): some no valor médio quando ficam menores que o pixel
float stripes(float x, float per, float wid){ float f = fract(x / per); float w = max(gFw / per, 1e-4); float s = smoothstep(0.0, w, f) * (1.0 - smoothstep(wid - w, wid + w, f)); return mix(s, wid, sat(w * 2.5 - 0.25)); }
// ---- traçado: o raio entra no apartamento (caixa da sala) e acha o móvel mais próximo
float gT; vec3 gN; vec3 gC; float gE;
void bx(vec3 ro, vec3 rd, vec3 ird, vec3 b0, vec3 b1, vec3 col, float em){
  vec3 ta = (b0 - ro) * ird, tb = (b1 - ro) * ird; vec3 n3 = min(ta, tb), f3 = max(ta, tb);
  float tn = max(max(n3.x, n3.y), n3.z), tf = min(min(f3.x, f3.y), f3.z);
  if (tn <= tf && tn > 0.0 && tn < gT) { gT = tn; gC = col; gE = em;
    gN = (n3.x >= n3.y && n3.x >= n3.z) ? vec3(-sign(rd.x), 0.0, 0.0) : ((n3.y >= n3.z) ? vec3(0.0, -sign(rd.y), 0.0) : vec3(0.0, 0.0, -sign(rd.z))); }
}
void sp(vec3 ro, vec3 rd, vec3 c, vec3 r, vec3 col, float em){   // elipsoide (planta, cúpula, luminária)
  vec3 o = (ro - c) / r, d = rd / r; float a = dot(d, d), b = dot(o, d), cc = dot(o, o) - 1.0; float h = b * b - a * cc;
  if (h > 0.0) { float t = (-b - sqrt(h)) / a; if (t > 0.0 && t < gT) { gT = t; gC = col; gE = em; gN = normalize((o + d * t) / r); } }
}
void main(){
  // a semente chega interpolada (com erro mínimo por pixel); o hash amplifica esse erro e gerava pontinhos: arredonda p/ 1/1024
  float sd = floor(vSeed * 1024.0 + 0.5) / 1024.0;
  float r1 = h1(vec2(sd * 91.7, 1.3)), r2 = h1(vec2(sd * 37.1, 5.7)), r3 = h1(vec2(sd * 13.9, 9.1)), r4 = h1(vec2(sd * 57.3, 3.3));
  float r5 = h1(vec2(sd * 23.3, 7.7)), r6 = h1(vec2(sd * 71.9, 2.9)), r7 = h1(vec2(sd * 43.7, 6.1)), r8 = h1(vec2(sd * 11.3, 4.4));
  vec3 V = normalize(vW - cameraPosition);
  vec3 N = normalize(vN), T = normalize(vT);
  float facing = sat(dot(-V, N));
  float day = 1.0 - uNight;
  // ---- dimensões reais do apartamento (metros), diferentes em cada janela
  vec2 S = vSz;
  float W = S.x + 0.9 + 2.4 * r5;                 // largura da sala (maior que a janela)
  float xl = (W - S.x) * (0.2 + 0.6 * r6);        // parede esquerda fica xl metros à esquerda da janela
  float sill = 0.04 + 0.16 * r7;                  // porta-janela de varanda: piso logo abaixo
  float Hc = sill + S.y + 0.22 + 0.35 * r8;       // pé-direito
  float D = 3.4 + 2.6 * r4;                       // profundidade
  vec3 ro = vec3(vUv.x * S.x + xl, vUv.y * S.y + sill, 0.0);
  vec3 rd = vec3(dot(V, T), V.y, -dot(V, N)); rd.z = max(rd.z, 0.03); rd = normalize(rd);
  vec3 sg = vec3(rd.x >= 0.0 ? 1.0 : -1.0, rd.y >= 0.0 ? 1.0 : -1.0, 1.0);
  vec3 ird = sg / max(abs(rd), vec3(1e-4));
  float tx = rd.x >= 0.0 ? (W - ro.x) * ird.x : -ro.x * ird.x;
  float ty = rd.y >= 0.0 ? (Hc - ro.y) * ird.y : -ro.y * ird.y;
  float tz = (D - ro.z) * ird.z;
  float tR = min(tz, min(tx, ty));
  vec3 P = ro + rd * tR;
  vec3 fP = fwidth(P); gFw = min(max(max(fP.x, fP.y), fP.z), 0.06);
  float face = (tz <= tx && tz <= ty) ? 0.0 : ((ty <= tx) ? (rd.y < 0.0 ? 1.0 : 2.0) : 3.0);   // 0 fundo, 1 piso, 2 teto, 3 lateral
  vec3 nR = face < 0.5 ? vec3(0.0, 0.0, -1.0) : (face < 1.5 ? vec3(0.0, 1.0, 0.0) : (face < 2.5 ? vec3(0.0, -1.0, 0.0) : vec3(-sg.x, 0.0, 0.0)));
  // ---- paleta: Miami (cores claras Art Deco) / Neon (interiores escuros com LED)
  float kind = floor(r1 * 4.0);                   // 0 sala, 1 quarto, 2 jantar/escritório, 3 estúdio com cozinha
  vec3 wallA = mix(vec3(0.92, 0.88, 0.80), vec3(0.80, 0.86, 0.88), step(0.62, r3));
  wallA = mix(wallA, vec3(0.93, 0.80, 0.72), step(r3, 0.22));
  wallA = mix(wallA, vec3(0.86, 0.88, 0.80), step(0.45, r3) * step(r3, 0.52));
  vec3 wallN = mix(vec3(0.16, 0.17, 0.22), vec3(0.20, 0.16, 0.24), step(0.5, r3));
  vec3 wall = mix(wallA, wallN, uNeon);
  vec3 wood = mix(mix(vec3(0.52, 0.34, 0.20), vec3(0.70, 0.55, 0.38), step(0.55, r2)), vec3(0.18, 0.18, 0.22), uNeon);
  float warmPick = step(0.5, r2);
  vec3 accent = mix(mix(vec3(0.22, 0.48, 0.58), vec3(0.78, 0.40, 0.34), warmPick), mix(vec3(0.10, 0.80, 0.95), vec3(0.95, 0.25, 0.72), warmPick), uNeon);
  accent = mix(accent, mix(vec3(0.42, 0.52, 0.34), vec3(0.55, 0.35, 0.85), uNeon), step(0.8, r6));
  vec3 fabric = mix(mix(vec3(0.78, 0.74, 0.68), vec3(0.36, 0.38, 0.42), step(0.6, r8)), vec3(0.22, 0.22, 0.28), uNeon);
  // luz acesa: à noite ~70% das janelas, de dia algumas poucas
  float litPick = h1(vec2(sd * 7.7, 2.2));
  float lit = sat(smoothstep(0.2, 0.8, uNight) * step(0.30, litPick) + 0.15 * day * step(0.85, litPick));
  float kelvin = h1(vec2(sd * 5.1, 8.3));         // temperatura de cor: âmbar, quente, neutra, fria
  vec3 lampCol = mix(mix(vec3(1.0, 0.72, 0.42), vec3(1.0, 0.84, 0.62), sat(kelvin * 2.0)), vec3(0.86, 0.92, 1.0), sat(kelvin * 2.0 - 1.2));
  lampCol = mix(lampCol, mix(vec3(0.40, 0.92, 1.0), vec3(1.0, 0.45, 0.85), warmPick), uNeon);
  float tvOn = (kind < 0.5 && r8 > 0.35) ? smoothstep(0.3, 0.9, uNight) * step(0.55, litPick + 0.3 * r2) : 0.0;
  vec3 tvCol = mix(vec3(0.45, 0.62, 1.0), vec3(0.75, 0.85, 1.0), 0.5 + 0.5 * sin(uTime * 2.3 + sd * 40.0)) * (0.75 + 0.25 * sin(uTime * 9.0 + sd * 13.0) * sin(uTime * 3.7));
  // ---- superfícies da sala
  vec3 alb; float em = 0.0;
  if (face < 0.5) {                               // parede do fundo
    vec2 q = P.xy; alb = wall;
    float isDoor = step(0.55, r7);                // vão de porta para o corredor (dá mais profundidade)
    float dx0 = (kind < 1.5) ? 0.25 : W - 1.15;
    float dr = rect(q, vec2(dx0, 0.0), vec2(dx0 + 0.9, 2.1)) * isDoor;
    float pic = rect(q, vec2(W * 0.5 - 0.55, 1.45), vec2(W * 0.5 + 0.55, 2.05));
    float picIn = rect(q, vec2(W * 0.5 - 0.50, 1.50), vec2(W * 0.5 + 0.50, 2.00));
    vec3 art = mix(accent, mix(vec3(0.95, 0.78, 0.45), vec3(0.2, 0.95, 0.85), uNeon), smoothstep(0.3, 0.7, fract((q.x - q.y * 0.6) * 1.3 + r3)));
    alb = mix(alb, mix(wood * 0.5, art, picIn), pic * (1.0 - dr));
    alb = mix(alb, wood * 0.75, rect(q, vec2(-1.0, 0.0), vec2(W + 1.0, 0.09)));                    // rodapé
    alb = mix(alb, wood * 0.9, rect(q, vec2(dx0 - 0.07, 0.0), vec2(dx0 + 0.97, 2.17)) * isDoor);   // batente
    alb = mix(alb, mix(vec3(0.30, 0.27, 0.24), vec3(0.06, 0.06, 0.09), uNeon) * (0.6 + 0.4 * sat(q.y / 2.1)), dr); // corredor escuro
    if (uNeon > 0.5) { float strip = rect(q, vec2(0.1, Hc - 0.12), vec2(W - 0.1, Hc - 0.09)); alb = mix(alb, lampCol, strip); em += strip * 1.6; }
  } else if (face < 1.5) {                        // piso: tábuas, porcelanato ou carpete + tapete
    vec2 q = P.xz;
    float tile = step(0.66, r2);
    float pi = floor(q.x / 0.19); float pz = floor((q.y + h1(vec2(pi, sd * 3.0)) * 1.4) / 1.4);
    vec3 plank = wood * (0.85 + 0.25 * h1(vec2(pi * 1.7, pz * 2.3 + sd))) * (1.0 - 0.35 * stripes(q.x, 0.19, 0.05)) * (1.0 - 0.25 * stripes(q.y + h1(vec2(pi, sd * 3.0)) * 1.4, 1.4, 0.02));
    vec3 tl = mix(vec3(0.86, 0.84, 0.80), vec3(0.20, 0.21, 0.25), uNeon) * (1.0 - 0.18 * max(stripes(q.x, 0.6, 0.03), stripes(q.y, 0.6, 0.03)));
    alb = mix(plank, tl, tile);
    vec2 rc = kind < 0.5 ? vec2(W * 0.5, D - 1.6) : (kind < 1.5 ? vec2(W * 0.5, D - 1.3) : vec2(W * 0.5, D * 0.55));
    vec2 rs = kind < 1.5 ? vec2(min(1.4, W * 0.36), 0.9) : vec2(1.1, 0.95);
    float rug = rect(q, rc - rs, rc + rs) * step(0.25, r6);
    float border = 1.0 - rect(q, rc - rs + 0.12, rc + rs - 0.12);
    alb = mix(alb, mix(mix(vec3(0.85, 0.80, 0.70), accent * 0.8, 0.45), accent * 0.55, border), rug);
  } else if (face < 2.5) {                        // teto: gesso, sanca e luminária
    vec2 q = P.xz; alb = mix(vec3(0.95, 0.94, 0.91), vec3(0.26, 0.27, 0.31), uNeon);
    float edge = min(min(q.x, W - q.x), D - q.y);
    alb *= 0.9 + 0.1 * smoothstep(0.0, 0.25, edge);
    vec2 lc = vec2(W * 0.5, D * 0.55);
    float disc = 1.0 - smoothstep(0.17, 0.19, length(q - lc));
    float spots = 0.0;
    if (r3 > 0.5) { for (int k = 0; k < 3; k++) { vec2 c = vec2(W * (0.25 + 0.25 * float(k)), D * 0.35); spots += 1.0 - smoothstep(0.05, 0.065, length(q - c)); } disc = 0.0; }
    alb = mix(alb, lampCol, max(disc, spots)); em += (disc + spots) * (0.25 + 2.2 * lit);
    if (uNeon > 0.5) { float ring = 1.0 - smoothstep(0.02, 0.04, abs(length((q - lc) / vec2(0.6, 0.6)) - 1.0)); alb = mix(alb, lampCol, ring); em += ring * 1.4; }
  } else {                                        // paredes laterais
    vec2 q = vec2(P.z, P.y); alb = wall * 0.97;
    alb = mix(alb, wood * 0.75, rect(q, vec2(-1.0, 0.0), vec2(D + 1.0, 0.09)));
    float sideDoor = step(0.5, r5) * step(0.0, -sg.x * (2.0 * step(0.5, r6) - 1.0));
    alb = mix(alb, wood * 0.95, rect(q, vec2(D - 1.4, 0.0), vec2(D - 0.45, 2.08)) * sideDoor);
    alb = mix(alb, wood * 0.6, rect(q, vec2(D - 0.6, 1.0), vec2(D - 0.55, 1.08)) * sideDoor);
    float pic2 = rect(q, vec2(D * 0.35, 1.35), vec2(D * 0.35 + 0.8, 1.9)) * (1.0 - sideDoor);
    alb = mix(alb, mix(wood * 0.5, mix(accent, vec3(0.9, 0.86, 0.7), 0.5), rect(q, vec2(D * 0.35 + 0.05, 1.40), vec2(D * 0.35 + 0.75, 1.85))), pic2);
  }
  // oclusão nos cantos da sala (cantos mais escuros, como na vida real)
  float ax0 = face > 2.5 ? 9.0 : P.x, ax1 = face > 2.5 ? 9.0 : W - P.x, ay0 = (face > 0.5 && face < 2.5) ? 9.0 : P.y, ay1 = (face > 0.5 && face < 2.5) ? 9.0 : Hc - P.y, az = face < 0.5 ? 9.0 : D - P.z;
  float ao = (0.62 + 0.38 * smoothstep(0.0, 0.6, min(ax0, ax1))) * (0.62 + 0.38 * smoothstep(0.0, 0.6, min(ay0, ay1))) * (0.62 + 0.38 * smoothstep(0.0, 0.6, az));
  // ---- mobília 3D (caixas e elipsoides traçados): paralaxe real entre móveis e paredes
  gT = tR; gN = nR; gC = alb; gE = em;
  vec4 fp1 = vec4(-9.0), fp2 = vec4(-9.0);        // pegadas no piso para sombra de contato
  vec3 lampP = vec3(W * 0.5, Hc - 0.35, D * 0.55);
  float cx = W * 0.5 + (r6 - 0.5) * max(0.0, W - 3.2);
  if (kind < 0.5) {                               // sala: sofá, mesa de centro, rack com TV, luminária de chão, planta
    float sw = min(2.3, W - 1.2);
    vec3 s0 = vec3(cx - sw * 0.5, 0.0, D - 1.0), s1 = vec3(cx + sw * 0.5, 0.44, D - 0.12);
    bx(ro, rd, ird, s0, s1, fabric, 0.0);
    bx(ro, rd, ird, vec3(s0.x, 0.0, D - 0.32), vec3(s1.x, 0.86, D - 0.08), fabric * 0.92, 0.0);
    bx(ro, rd, ird, vec3(s0.x - 0.18, 0.0, D - 1.0), vec3(s0.x, 0.62, D - 0.1), fabric * 0.88, 0.0);
    bx(ro, rd, ird, vec3(s1.x, 0.0, D - 1.0), vec3(s1.x + 0.18, 0.62, D - 0.1), fabric * 0.88, 0.0);
    bx(ro, rd, ird, vec3(cx - 0.32, 0.44, D - 0.40), vec3(cx + 0.02, 0.74, D - 0.30), accent, 0.0);   // almofada
    bx(ro, rd, ird, vec3(cx - 0.55, 0.0, D - 2.2), vec3(cx + 0.55, 0.40, D - 1.55), wood * 1.1, 0.0); // mesa de centro
    bx(ro, rd, ird, vec3(0.0, 0.0, D * 0.25), vec3(0.42, 0.5, D * 0.25 + 1.6), wood, 0.0);           // rack (parede esquerda)
    bx(ro, rd, ird, vec3(0.02, 0.85, D * 0.25 + 0.1), vec3(0.08, 1.55, D * 0.25 + 1.5), mix(vec3(0.03), tvCol * 1.4, tvOn), tvOn * 1.5); // TV
    bx(ro, rd, ird, vec3(W - 0.55, 0.0, D - 0.55), vec3(W - 0.51, 1.55, D - 0.51), vec3(0.12), 0.0); // haste da luminária
    sp(ro, rd, vec3(W - 0.53, 1.62, D - 0.53), vec3(0.22, 0.17, 0.22), lampCol * (0.7 + 0.3 * lit), 0.3 + 1.6 * lit);
    if (r7 > 0.3) { bx(ro, rd, ird, vec3(W - 0.62, 0.0, 0.35), vec3(W - 0.22, 0.42, 0.75), mix(vec3(0.72, 0.45, 0.32), vec3(0.2), uNeon), 0.0);
      sp(ro, rd, vec3(W - 0.42, 0.95, 0.55), vec3(0.36, 0.52, 0.36), vec3(0.20, 0.42, 0.18), 0.0); }
    fp1 = vec4(s0.x - 0.18, s0.z, s1.x + 0.18, s1.z); fp2 = vec4(cx - 0.55, D - 2.2, cx + 0.55, D - 1.55);
    lampP = vec3(W - 0.53, 1.62, D - 0.53);
  } else if (kind < 1.5) {                        // quarto: cama de casal, cabeceira, criados-mudos, abajures, guarda-roupa
    vec3 b0 = vec3(cx - 0.8, 0.0, D - 2.1), b1 = vec3(cx + 0.8, 0.52, D - 0.06);
    vec3 blanket = mix(mix(vec3(0.90, 0.88, 0.84), accent * 0.9, step(0.4, r8)), accent * 0.6, uNeon);
    bx(ro, rd, ird, b0, b1, blanket, 0.0);
    bx(ro, rd, ird, vec3(b0.x, 0.0, b0.z), vec3(b1.x, 0.30, b1.z), wood * 0.8, 0.0);                  // estrado
    bx(ro, rd, ird, vec3(b0.x - 0.1, 0.0, D - 0.1), vec3(b1.x + 0.1, 1.15, D), mix(wood, fabric, step(0.5, r3)), 0.0); // cabeceira
    bx(ro, rd, ird, vec3(b0.x + 0.1, 0.52, D - 0.62), vec3(cx - 0.05, 0.68, D - 0.18), vec3(0.97, 0.96, 0.94), 0.0);   // travesseiros
    bx(ro, rd, ird, vec3(cx + 0.05, 0.52, D - 0.62), vec3(b1.x - 0.1, 0.68, D - 0.18), vec3(0.97, 0.96, 0.94), 0.0);
    bx(ro, rd, ird, vec3(b0.x, 0.52, D - 2.1), vec3(b1.x, 0.56, D - 1.3), blanket * 0.8, 0.0);        // manta dobrada
    bx(ro, rd, ird, vec3(b0.x - 0.6, 0.0, D - 0.5), vec3(b0.x - 0.12, 0.5, D - 0.06), wood, 0.0);
    bx(ro, rd, ird, vec3(b1.x + 0.12, 0.0, D - 0.5), vec3(b1.x + 0.6, 0.5, D - 0.06), wood, 0.0);
    sp(ro, rd, vec3(b0.x - 0.36, 0.68, D - 0.28), vec3(0.14, 0.12, 0.14), lampCol, 0.3 + 1.8 * lit);
    sp(ro, rd, vec3(b1.x + 0.36, 0.68, D - 0.28), vec3(0.14, 0.12, 0.14), lampCol, 0.3 + 1.8 * lit);
    bx(ro, rd, ird, vec3(0.0, 0.0, D * 0.15), vec3(0.6, 2.25, D * 0.15 + 1.8), wood * 1.05, 0.0);    // guarda-roupa
    fp1 = vec4(b0.x - 0.1, b0.z, b1.x + 0.1, b1.z);
    lampP = vec3(b1.x + 0.36, 0.95, D - 0.28);
  } else if (kind < 2.5) {                        // jantar / escritório: mesa, cadeiras, pendente, estante com livros
    vec3 t0 = vec3(cx - 0.85, 0.72, D * 0.5 - 0.45), t1 = vec3(cx + 0.85, 0.77, D * 0.5 + 0.45);
    bx(ro, rd, ird, t0, t1, wood * 1.15, 0.0);
    bx(ro, rd, ird, vec3(t0.x + 0.05, 0.0, t0.z + 0.05), vec3(t0.x + 0.11, 0.72, t0.z + 0.11), wood * 0.8, 0.0);
    bx(ro, rd, ird, vec3(t1.x - 0.11, 0.0, t0.z + 0.05), vec3(t1.x - 0.05, 0.72, t0.z + 0.11), wood * 0.8, 0.0);
    bx(ro, rd, ird, vec3(t0.x + 0.05, 0.0, t1.z - 0.11), vec3(t0.x + 0.11, 0.72, t1.z - 0.05), wood * 0.8, 0.0);
    bx(ro, rd, ird, vec3(t1.x - 0.11, 0.0, t1.z - 0.11), vec3(t1.x - 0.05, 0.72, t1.z - 0.05), wood * 0.8, 0.0);
    for (int k = 0; k < 3; k++) { float x0 = t0.x + 0.12 + float(k) * 0.55;
      bx(ro, rd, ird, vec3(x0, 0.0, t1.z + 0.1), vec3(x0 + 0.42, 0.46, t1.z + 0.52), fabric, 0.0);
      bx(ro, rd, ird, vec3(x0, 0.46, t1.z + 0.46), vec3(x0 + 0.42, 0.95, t1.z + 0.52), fabric * 0.9, 0.0); }
    sp(ro, rd, vec3(cx, 1.75, D * 0.5), vec3(0.28, 0.16, 0.28), mix(vec3(0.15), lampCol, 0.35 + 0.65 * lit), 0.2 + 2.0 * lit);
    bx(ro, rd, ird, vec3(cx - 0.005, 1.9, D * 0.5 - 0.005), vec3(cx + 0.005, Hc, D * 0.5 + 0.005), vec3(0.1), 0.0);
    // estante com livros encostada no fundo
    vec3 e0 = vec3(W - 1.6, 0.0, D - 0.35), e1 = vec3(W - 0.2, 2.0, D - 0.02);
    float tB = gT; bx(ro, rd, ird, e0, e1, wood, 0.0);
    if (gT < tB) { vec3 hp = ro + rd * gT; if (gN.z < -0.5) {
      float shelf = stripes(hp.y, 0.4, 0.07); float bi = floor(hp.x / 0.07);
      vec3 book = mix(accent, mix(vec3(0.85, 0.80, 0.70), vec3(0.55, 0.20, 0.18), h1(vec2(bi, sd))), step(0.4, h1(vec2(bi * 3.1, sd))));
      float hasB = step(0.25, h1(vec2(bi, floor(hp.y / 0.4) + sd))) * step(fract(hp.y / 0.4), 0.85);
      gC = mix(mix(wood * 0.35, book, hasB), wood, shelf); } }
    fp1 = vec4(t0.x, t0.z, t1.x, t1.z + 0.52);
    lampP = vec3(cx, 1.65, D * 0.5);
  } else {                                        // estúdio: bancada de cozinha, armários altos, banquetas, poltrona, planta
    vec3 cnt = mix(vec3(0.92, 0.92, 0.90), vec3(0.12, 0.12, 0.16), uNeon);
    bx(ro, rd, ird, vec3(0.4, 0.0, D - 0.62), vec3(W - 0.4, 0.88, D), wood * 0.9, 0.0);
    bx(ro, rd, ird, vec3(0.35, 0.88, D - 0.66), vec3(W - 0.35, 0.92, D), cnt, 0.0);                  // tampo
    bx(ro, rd, ird, vec3(0.4, 1.5, D - 0.36), vec3(W - 0.4, 2.2, D), mix(wall * 0.9, wood, 0.5), 0.0); // armários altos
    bx(ro, rd, ird, vec3(0.4, 1.44, D - 0.36), vec3(W - 0.4, 1.5, D - 0.3), lampCol, 0.4 + 1.6 * lit); // LED sob o armário
    for (int k = 0; k < 2; k++) { float x0 = W * 0.5 - 0.6 + float(k) * 0.8;
      bx(ro, rd, ird, vec3(x0, 0.62, D - 1.25), vec3(x0 + 0.36, 0.68, D - 0.89), accent, 0.0);
      bx(ro, rd, ird, vec3(x0 + 0.15, 0.0, D - 1.1), vec3(x0 + 0.21, 0.62, D - 1.04), vec3(0.15), 0.0); }
    bx(ro, rd, ird, vec3(0.3, 0.0, 1.2), vec3(1.15, 0.42, 2.0), fabric, 0.0);                         // poltrona
    bx(ro, rd, ird, vec3(0.3, 0.0, 1.2), vec3(0.5, 0.9, 2.0), fabric * 0.9, 0.0);
    bx(ro, rd, ird, vec3(W - 0.6, 0.0, 0.4), vec3(W - 0.25, 0.4, 0.75), mix(vec3(0.85, 0.85, 0.82), vec3(0.2), uNeon), 0.0);
    sp(ro, rd, vec3(W - 0.42, 0.98, 0.58), vec3(0.34, 0.56, 0.34), vec3(0.18, 0.40, 0.17), 0.0);
    fp1 = vec4(0.3, 1.2, 1.15, 2.0); fp2 = vec4(0.4, D - 0.62, W - 0.4, D);
  }
  bool hitF = gT < tR - 1e-4;
  vec3 hp = ro + rd * gT; vec3 n = gN; alb = gC; em = gE;
  if (hitF) ao = 0.70 + 0.30 * smoothstep(0.0, 0.35, hp.y) * (0.6 + 0.4 * step(0.5, n.y)) + 0.0;
  else if (face > 0.5 && face < 1.5) {           // sombra de contato dos móveis no piso
    vec2 q = hp.xz;
    vec2 d1 = max(max(fp1.xy - q, q - fp1.zw), 0.0); vec2 d2 = max(max(fp2.xy - q, q - fp2.zw), 0.0);
    ao *= (1.0 - 0.5 * (1.0 - smoothstep(0.0, 0.35, length(d1)))) * (1.0 - 0.4 * (1.0 - smoothstep(0.0, 0.3, length(d2))));
  }
  // ---- iluminação (luz principal com queda real, luz do dia pela janela, mancha de sol no piso, TV)
  vec3 L = lampP - hp; float dl = length(L);
  float lam = sat(dot(n, L / max(dl, 1e-3))) * 0.8 + 0.2;
  float lampI = lit * (lam * 2.6 / (1.0 + 0.55 * dl * dl) + 0.16);
  vec3 cL = vec3(W * 0.5, Hc - 0.05, D * 0.55) - hp;                  // luz do teto (difusa)
  lampI += lit * 0.9 / (1.0 + 0.25 * dot(cL, cL));
  float dz = exp(-hp.z * 0.30);
  float dayI = day * (0.46 + 0.62 * dz * (0.6 + 0.4 * sat(-n.z)) + 0.10 * sat(n.y));
  vec3 sdr = vec3(dot(uSun, T), uSun.y, -dot(uSun, N));
  float sunI = 0.0;
  if (sdr.z < -0.05 && sdr.y > 0.02) {
    float ts = -hp.z / sdr.z; vec3 Q = hp + sdr * ts;
    float inW = smoothstep(xl - 0.02, xl + 0.06, Q.x) * (1.0 - smoothstep(xl + S.x - 0.06, xl + S.x + 0.02, Q.x)) * smoothstep(sill, sill + 0.08, Q.y) * (1.0 - smoothstep(sill + S.y - 0.08, sill + S.y, Q.y));
    sunI = day * inW * sat(dot(n, normalize(sdr))) * 1.25;
  }
  vec3 tvP = vec3(0.1, 1.2, D * 0.25 + 0.8); vec3 tvL = tvP - hp;
  vec3 light = lampCol * lampI + vec3(1.0, 0.98, 0.95) * dayI + vec3(1.0, 0.93, 0.80) * sunI
             + tvCol * tvOn * 0.9 * sat(dot(n, normalize(tvL)) * 0.7 + 0.3) / (1.0 + 0.6 * dot(tvL, tvL))
             + vec3(0.20, 0.24, 0.36) * 0.10 * uNight * (1.0 - lit);
  vec3 room = alb * light * ao * mix(1.0, 1.45, uNeon) + alb * em * 0.55;   // Neon: paredes escuras, compensa a luz p/ ler os cômodos
  // ---- cortinas, voal ou persiana logo atrás do vidro (cada apartamento de um jeito)
  float cT = 0.14 * ird.z; vec3 cp = ro + rd * cT; float cu = (cp.x - xl) / S.x; float cv = (cp.y - sill) / S.y;
  float style = floor(r4 * 7.0 + r2 * 3.0); style = mod(style, 5.0);   // 0 cortinas, 1 voal, 2 persiana, 3 cortina num lado, 4 nada
  float open = 0.10 + 0.22 * r6;
  vec3 curtCol = mix(mix(vec3(0.93, 0.90, 0.84), accent * 0.75 + 0.15, step(0.55, r3)), mix(vec3(0.24, 0.26, 0.32), accent * 0.45, step(0.5, r3)), uNeon);
  float fold = 0.82 + 0.18 * mix(cos(cu * S.x * 26.0), 0.0, sat(fwidth(cu * S.x * 26.0) * 0.6));
  float cov = 0.0; float alpha = 0.0;
  if (style < 0.5) cov = (1.0 - smoothstep(open - 0.02, open + 0.02, cu)) + smoothstep(1.0 - open - 0.02, 1.0 - open + 0.02, cu);
  else if (style < 1.5) cov = 1.0;
  else if (style < 2.5) { float lvl = 0.35 + 0.5 * r8; cov = smoothstep(lvl - 0.01, lvl + 0.01, cv) * (0.55 + 0.45 * stripes(cp.y, 0.045, 0.78)); }
  else if (style < 3.5) cov = (r7 > 0.5) ? 1.0 - smoothstep(open + 0.1, open + 0.14, cu) : smoothstep(0.86 - open, 0.9 - open, cu);
  alpha = style < 0.5 || style > 2.5 ? 0.92 : (style < 1.5 ? 0.42 : 0.95);
  vec3 cLight = vec3(0.55 + 0.45 * day) * mix(1.0, 0.7, uNeon) + lampCol * lit * 0.9;   // tecido iluminado de trás à noite (translúcido)
  vec3 curt = curtCol * fold * cLight;
  if (style > 0.5 && style < 1.5) curt = mix(vec3(0.95, 0.94, 0.92), curtCol, 0.3) * (0.62 + 0.38 * day + lampCol * lit * 0.6);
  room = mix(room, curt, sat(cov) * alpha);
  // ---- vidro: reflexo Fresnel do céu, horizonte/mar e sol
  vec3 R = reflect(V, N);
  float up = clamp(R.y, -1.0, 1.0);
  vec3 skyR = mix(uHor, uSky, smoothstep(-0.02, 0.45, up));
  vec3 seaR = mix(uHor, mix(vec3(0.10, 0.42, 0.55), vec3(0.05, 0.10, 0.22), uNeon), smoothstep(0.0, -0.35, up));
  vec3 refl = mix(seaR, skyR, step(0.0, up));
  float sun = pow(max(dot(R, uSun), 0.0), 120.0);
  refl += mix(vec3(1.0, 0.92, 0.75), vec3(0.6, 0.8, 1.0), uNeon) * sun * 1.6 * day;
  refl *= 0.95 + 0.05 * sin((vUv.x * 1.7 + vUv.y) * 5.0 + sd * 5.0);
  float fres = 0.04 + 0.96 * pow(1.0 - facing, 5.0);
  float reflAmt = clamp(0.05 + fres * 0.5 + 0.03 * day - 0.10 * lit - 0.04 * uNight, 0.03, 0.62);
  vec3 tint = mix(vec3(0.92, 0.97, 0.98), vec3(0.80, 0.90, 1.0), uNeon);
  vec3 col = mix(room * tint, refl, reflAmt);
  col += uNeon * uNight * vec3(0.10, 0.35, 0.45) * (0.3 + 0.7 * fres) * (0.5 + 0.5 * sin(vUv.y * 12.0 + sd));
  // sombra do caixilho no vidro
  float edge = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
  col *= 0.72 + 0.28 * smoothstep(0.0, 0.03, edge);
  // de longe (janela com poucos pixels) usa a cor média: sem cintilar
  float px = length(fwidth(vUv));
  float lod = smoothstep(0.016, 0.055, px);
  vec3 avgRoom = mix(mix(vec3(0.50, 0.46, 0.40), vec3(0.12, 0.14, 0.19), uNeon), lampCol * 0.75, lit * 0.6);
  vec3 farCol = mix(avgRoom * tint, refl, clamp(reflAmt + 0.06, 0.06, 0.55));
  col = mix(col, farCol, lod * 0.85);
  gl_FragColor = vec4(col, 1.0);
  #include <fog_fragment>
}`;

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
      uniforms: THREE.UniformsUtils.merge([fog, { uNight: { value: 0 }, uNeon: { value: this.neon }, uSky: { value: new THREE.Color(0x5aa6e6) }, uHor: { value: new THREE.Color(0xd6ecf7) }, uSun: { value: new THREE.Vector3(0.55, 0.35, 0.76).normalize() }, uTime: { value: 0 } }]),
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
      seeds[i] = Math.round((((Math.sin(w.z * 12.9898 + w.y * 78.233) * 43758.5453) % 1 + 1) % 1) * 1023) / 1024;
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
    u.uTime.value = (performance.now() * 0.001) % 600;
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
