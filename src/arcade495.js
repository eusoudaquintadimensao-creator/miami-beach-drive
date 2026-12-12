// t495: Shopping Solara com FLIPERAMA — prédio grande com entrada de vidro, luz interna, figurantes e 8 máquinas 3D de mini-jogos
// originais (estilo jogos casuais): Pulo Celeste, Chuva de Frutas, Memória, Sequência de Cores, Travessia do Patinho, Cesta de
// Basquete, Hóquei de Mesa e Máquina de Garra. Chega perto da máquina e toca (E / botão) para jogar em tela cheia (retrato e
// paisagem; toque, mouse e teclado), com Sair e recorde. Recordes ficam no aparelho; moedas só pela carteira assinada (vida.add)
// com teto por partida e teto diário por jogo. Montado só depois do Play (hub t483) e o interior só perto do prédio.
import * as THREE from 'three';
import { addBox, HOOKS, surfaceY } from './world.js';
import { canvasTex } from './util.js';
import { partGeos, poseFor, bodyMat } from './people.js';

export const ARCADE = { // (o Neon Distrito troca só este bloco)
  name: 'Shopping Solara', sub: 'FLIPERAMA · LOJAS · PRAÇA DE ALIMENTAÇÃO', icon: '🕹️', x: 236, z: -628, hw: 22, hd: 16, H: 9, door: 'east',
  wall: 0xf4efe6, trim: 0xffb547, glass: 0x9fd8ff, neon: '#ffb547', neon2: '#5fd0ff', floorA: '#2a2340', floorB: '#3a2f5c', arcadeName: 'FLIPERAMA SOLARA', innerWall: 0x2a1f3d, key: 'mbd-fliperama-v1',
};
const A = ARCADE, X0 = A.x - A.hw, X1 = A.x + A.hw, Z0 = A.z - A.hd, Z1 = A.z + A.hd, DOOR_W = 5;
export const GAMES = [
  { id: 'pulo', name: 'Pulo Celeste', icon: '☁️', col: '#5fd0ff', how: 'Toque à esquerda/direita (ou ← →) para guiar o pulo de nuvem em nuvem.' },
  { id: 'frutas', name: 'Chuva de Frutas', icon: '🍓', col: '#ff6b8a', how: 'Arraste (ou ← →) a cesta para pegar as frutas. Deixou cair 3, acabou.' },
  { id: 'memoria', name: 'Memória da Praia', icon: '🐚', col: '#ffd166', how: 'Vire duas cartas por vez e encontre todos os pares.' },
  { id: 'cores', name: 'Sequência de Cores', icon: '🎨', col: '#7dff9a', how: 'Veja a sequência e repita tocando nas cores (ou teclas 1-4).' },
  { id: 'travessia', name: 'Travessia do Patinho', icon: '🦆', col: '#ffe066', how: 'Toque em cima/esquerda/direita (ou setas) para atravessar sem esbarrar nos carrinhos.' },
  { id: 'cesta', name: 'Cesta de Basquete', icon: '🏀', col: '#ff9f43', how: 'Arraste da bola para cima e solte para arremessar. 40 segundos!' },
  { id: 'hoquei', name: 'Hóquei de Mesa', icon: '🥅', col: '#a29bfe', how: 'Arraste o seu disco na metade de baixo. Quem fizer 5 gols vence.' },
  { id: 'garra', name: 'Máquina de Garra', icon: '🧸', col: '#fd79a8', how: 'A garra anda sozinha: toque (ou espaço) para descer e pegar um bichinho. 5 tentativas.' },
];
const PER_PLAY = 5, PER_DAY = 15;
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);

export class Arcade495 {
  constructor(G) {
    this.G = G; this.built = false; this.inner = null; this.game = null; this.plays = 0; this.data = this.load(); this.cabs = [];
    GAMES.forEach((g, i) => { const side = i < 4 ? -1 : 1, k = i % 4; this.cabs.push({ g, x: X0 + 12 + k * 2.6, z: side < 0 ? Z0 + 1.9 : Z1 - 1.9, face: side < 0 ? 0 : Math.PI }); });
    // paredes sólidas com vão da porta (leste); colisão das máquinas
    const T = 0.5, H = A.H, dz0 = A.z - DOOR_W / 2, dz1 = A.z + DOOR_W / 2;
    addBox(X0 - T, Z0 - T, X1 + T, Z0, H); addBox(X0 - T, Z1, X1 + T, Z1 + T, H); addBox(X0 - T, Z0, X0, Z1, H); addBox(X1, Z0, X1 + T, dz0, H); addBox(X1, dz1, X1 + T, Z1, H);
    try { const PB = G.palms; if (PB && PB.near) for (const p of PB.near(A.x, A.z, A.hw + A.hd + 4)) if (p.x > X0 - 2 && p.x < X1 + 6 && p.z > Z0 - 2 && p.z < Z1 + 2) { p.down = true; p.keep495 = true; if (p.circ) p.circ.off = true; PB.setInst(p, new THREE.Matrix4().makeScale(0, 0, 0)); } } catch (e) { } // palmeiras do terreno saem
    addBox(X1 - 9.9, A.z - 1.9, X1 - 6.1, A.z + 1.9, 1.1); // quiosque de sucos
    for (const c of this.cabs) addBox(c.x - 0.72, c.z - 0.58, c.x + 0.72, c.z + 0.58, 2.6);
    HOOKS.map.push((g, Xf, Zf) => { g.save(); g.fillStyle = 'rgba(255,181,71,.9)'; g.fillRect(Xf(X0), Zf(Z0), Xf(X1) - Xf(X0), Zf(Z1) - Zf(Z0)); g.font = '18px sans-serif'; g.textAlign = 'center'; g.fillText(A.icon, Xf(A.x), Zf(A.z) + 6); g.restore(); });
    try { G.ui && G.ui.refreshMap && G.ui.refreshMap(); } catch (e) { }
    const card = this.card = el('div'); card.id = 'arcadeCard'; card.hidden = true; Object.assign(card.style, { position: 'absolute', left: '50%', bottom: 'calc(env(safe-area-inset-bottom,0px) + 120px)', transform: 'translateX(-50%)', background: 'rgba(20,14,40,.82)', color: '#fff', padding: '10px 14px', borderRadius: '14px', font: '600 15px system-ui,sans-serif', textAlign: 'center', pointerEvents: 'auto', border: '1px solid rgba(255,255,255,.2)', maxWidth: '86vw' });
    (document.getElementById('hud') || document.body).appendChild(card); card.addEventListener('pointerdown', e => e.stopPropagation()); card.addEventListener('click', e => { if (e.target.closest('button')) { e.stopPropagation(); this.act(); } });
  }
  // ---------------------------------------------------------------- dados salvos (validados)
  today() { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
  load() { let o = {}; try { o = JSON.parse(localStorage.getItem(A.key) || '{}') || {}; } catch (e) { o = {}; } const best = {}, got = {}; for (const g of GAMES) { const b = +((o.best || {})[g.id]); best[g.id] = Number.isFinite(b) ? clamp(Math.floor(b), 0, 999999) : 0; const c = +((o.got || {})[g.id]); got[g.id] = Number.isFinite(c) ? clamp(Math.floor(c), 0, PER_DAY) : 0; } const day = o.day === this.today() ? o.day : this.today(); return { day, best, got: o.day === day ? got : Object.fromEntries(GAMES.map(g => [g.id, 0])) }; }
  save() { try { localStorage.setItem(A.key, JSON.stringify(this.data)); } catch (e) { } }
  reward(id, score) { if (this.data.day !== this.today()) { this.data.day = this.today(); for (const g of GAMES) this.data.got[g.id] = 0; } const want = clamp(Math.floor(score / ({ pulo: 400, frutas: 6, memoria: 25, cores: 2, travessia: 2, cesta: 2, hoquei: 15, garra: 1 }[id] || 5)), 0, PER_PLAY); const left = PER_DAY - this.data.got[id]; const n = clamp(want, 0, left); if (n <= 0) return 0; const V = this.G.nov && this.G.nov.get && this.G.nov.get('vida'); if (!V || !V.add || !V.add(n, 'fliperama')) return 0; this.data.got[id] += n; this.save(); return n; }
  // ---------------------------------------------------------------- prédio (fachada sempre que perto; interior bem perto)
  build() {
    if (this.built) return; this.built = true; const G = this.G, g = this.g = new THREE.Group(); g.name = 'shoppingFliperama'; G.scene.add(g); const y0 = surfaceY(A.x, A.z), H = A.H; this.y0 = y0;
    const wallM = new THREE.MeshStandardMaterial({ color: A.wall, roughness: 0.6 }), trimM = new THREE.MeshStandardMaterial({ color: A.trim, roughness: 0.4, emissive: A.trim, emissiveIntensity: 0.25 }), glassM = new THREE.MeshStandardMaterial({ color: A.glass, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide });
    const box = (sx, sy, sz, x, y, z, m) => { const ms = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); ms.position.set(x, y0 + y, z); g.add(ms); return ms; };
    const dz0 = A.z - DOOR_W / 2, dz1 = A.z + DOOR_W / 2;
    box(X1 - X0 + 1, H, 0.5, A.x, H / 2, Z0 - 0.25, wallM); box(X1 - X0 + 1, H, 0.5, A.x, H / 2, Z1 + 0.25, wallM); box(0.5, H, Z1 - Z0, X0 - 0.25, H / 2, A.z, wallM);
    box(0.5, H, dz0 - Z0, X1 + 0.25, H / 2, (Z0 + dz0) / 2, glassM); box(0.5, H, Z1 - dz1, X1 + 0.25, H / 2, (dz1 + Z1) / 2, glassM); box(0.5, H - 3.4, DOOR_W, X1 + 0.25, 3.4 + (H - 3.4) / 2, A.z, glassM);
    for (const z of [Z0, dz0, dz1, Z1]) box(0.7, H, 0.7, X1 + 0.3, H / 2, z, trimM); box(1.2, 0.6, Z1 - Z0 + 2, X1 + 0.6, H + 0.3, A.z, trimM); box(3, 0.25, DOOR_W + 3, X1 + 1.8, 3.6, A.z, trimM);
    this.roof = box(X1 - X0 + 1.5, 0.4, Z1 - Z0 + 1.5, A.x, H + 0.2, A.z, wallM);
    const sign = canvasTex(1024, 256, (c, w, h) => { c.fillStyle = '#140e28'; c.fillRect(0, 0, w, h); c.fillStyle = A.neon; c.fillRect(0, h - 14, w, 14); c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = '900 92px sans-serif'; c.fillText(A.icon + ' ' + A.name.toUpperCase(), w / 2, 112); c.fillStyle = A.neon2; c.font = '700 46px sans-serif'; c.fillText(A.sub, w / 2, 192); });
    const sm = new THREE.MeshBasicMaterial({ map: sign, toneMapped: false }); const sp = new THREE.Mesh(new THREE.PlaneGeometry(18, 4.5), sm); sp.position.set(X1 + 0.62, y0 + H - 2.6, A.z); sp.rotation.y = Math.PI / 2; g.add(sp);
    // farol do marcador (visível de longe) e tapete de entrada
    const bm = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 40, 12, 1, true), new THREE.MeshBasicMaterial({ color: A.trim, transparent: true, opacity: 0.25, depthWrite: false, toneMapped: false })); bm.position.set(X1 + 4, y0 + 20, A.z + DOOR_W); g.add(bm); this.beacon = bm;
  }
  buildInner() {
    if (this.inner) return; const g = new THREE.Group(), own = [], y0 = this.y0; this.g.add(g); const I = this.inner = { g, own, anim: [] }; const H = A.H, LX = X1 - X0, LZ = Z1 - Z0;
    const tex = (w, h, f) => { const t = canvasTex(w, h, f); own.push(t); return t; }, bas = (o) => { const m = new THREE.MeshBasicMaterial(Object.assign({ toneMapped: false }, o)); own.push(m); return m; }, std = (o) => { const m = new THREE.MeshStandardMaterial(o); own.push(m); return m; };
    const add = (geo, m, x, y, z, ry = 0) => { const ms = new THREE.Mesh(geo, m); ms.position.set(x, y0 + y, z); ms.rotation.y = ry; g.add(ms); own.push(geo); return ms; };
    // carpete de fliperama (formas coloridas sobre fundo escuro)
    const ft = tex(512, 512, (c, w, h) => { c.fillStyle = A.floorA; c.fillRect(0, 0, w, h); const cols = [A.neon, A.neon2, '#7dff9a', '#ff6b8a', '#ffd166', '#b388ff']; let s = 7;
      const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; c.lineWidth = 5; for (let k = 0; k < 90; k++) { c.strokeStyle = c.fillStyle = cols[k % cols.length]; const x = r() * w, y = r() * h, z = 8 + r() * 14; const t = k % 4; c.beginPath();
        if (t === 0) { c.arc(x, y, z, 0, 7); c.stroke(); } else if (t === 1) { c.moveTo(x, y - z); c.lineTo(x + z, y + z); c.lineTo(x - z, y + z); c.closePath(); c.stroke(); } else if (t === 2) { c.moveTo(x - z, y); for (let i = 0; i < 4; i++) c.quadraticCurveTo(x - z + i * z * 0.5 + z * 0.25, y + (i % 2 ? z : -z) * 0.6, x - z + (i + 1) * z * 0.5, y); c.stroke(); } else { c.fillRect(x, y, 5, 5); } } });
    ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(LX / 8, LZ / 8); add(new THREE.PlaneGeometry(LX, LZ).rotateX(-Math.PI / 2), std({ map: ft, roughness: 0.9 }), A.x, 0.03, A.z);
    // forro escuro com painéis de luz e spots (visto só de baixo)
    add(new THREE.PlaneGeometry(LX, LZ).rotateX(Math.PI / 2), std({ color: 0x15111f, roughness: 0.9 }), A.x, H - 0.15, A.z);
    const lm = bas({ color: 0xffe2b8 }); const pg = new THREE.PlaneGeometry(2.4, 1.2).rotateX(Math.PI / 2); own.push(pg); const np = 18, pan = new THREE.InstancedMesh(pg, lm, np); g.add(pan); own.push(pan); const mx = new THREE.Matrix4(); let n = 0;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) pan.setMatrixAt(n++, mx.makeTranslation(X0 + 5 + i * (LX - 10) / 5, y0 + H - 0.2, Z0 + 5 + j * (LZ - 10) / 2));
    // paredes internas escuras com faixas de neon
    const wm = std({ color: A.innerWall || 0x241a35, roughness: 0.8 }); add(new THREE.PlaneGeometry(LX, H), wm, A.x, H / 2, Z0 + 0.05); add(new THREE.PlaneGeometry(LX, H), wm, A.x, H / 2, Z1 - 0.05, Math.PI); add(new THREE.PlaneGeometry(LZ, H), wm, X0 + 0.05, H / 2, A.z, Math.PI / 2);
    const nm = [bas({ color: new THREE.Color(A.neon) }), bas({ color: new THREE.Color(A.neon2) })]; I.neonM = nm;
    for (const [yy, m] of [[3.4, 0], [3.7, 1], [6.6, 0]]) { add(new THREE.BoxGeometry(LX - 1, 0.08, 0.04), nm[m], A.x, yy, Z0 + 0.12); add(new THREE.BoxGeometry(LX - 1, 0.08, 0.04), nm[1 - m], A.x, yy, Z1 - 0.12); add(new THREE.BoxGeometry(0.04, 0.08, LZ - 1), nm[m], X0 + 0.12, yy, A.z); }
    // letreiro do fliperama na parede do fundo
    const st = tex(1024, 256, (c, w, h) => { c.fillStyle = 'rgba(0,0,0,0)'; c.clearRect(0, 0, w, h); c.textAlign = 'center'; c.shadowColor = A.neon; c.shadowBlur = 30; c.fillStyle = '#fff'; c.font = '900 120px sans-serif'; c.fillText(A.arcadeName || 'FLIPERAMA', w / 2, 150); c.shadowColor = A.neon2; c.fillStyle = A.neon2; c.font = '700 44px sans-serif'; c.fillText('8 JOGOS · RECORDES · PRÊMIOS', w / 2, 220); });
    add(new THREE.PlaneGeometry(14, 3.5), bas({ map: st, transparent: true }), X0 + 0.15, 5.2, A.z, Math.PI / 2);
    // vitrines de lojas e quiosque de comida em volta do fliperama (lado oeste e entrada)
    const shops = [['🍦', 'Sorvetes da Brisa', '#ff9fc6'], ['🥟', 'Pastel do Píer', '#ffd166'], ['🧸', 'Brinquedos Maré', '#7dd3ff']];
    shops.forEach(([ic, nm2, col], i) => { const z = Z0 + 6 + i * (LZ - 12) / 2, x = X0 + 0.4; const sg = tex(512, 128, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = '#1a1226'; c.textAlign = 'center'; c.font = '800 54px sans-serif'; c.fillText(ic + ' ' + nm2, w / 2, 84); });
      add(new THREE.BoxGeometry(0.3, 0.9, 4.6), bas({ map: sg }), x + 0.15, 3.0, z, 0).rotation.y = 0; const pl = add(new THREE.PlaneGeometry(4.4, 0.85), bas({ map: sg }), x + 0.31, 3.0, z, Math.PI / 2);
      add(new THREE.PlaneGeometry(4.2, 2.3), std({ color: 0xbfe6ff, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.55, emissive: new THREE.Color(col), emissiveIntensity: 0.25 }), x + 0.3, 1.25, z, Math.PI / 2);
      add(new THREE.BoxGeometry(0.9, 1.0, 3.6), std({ color: new THREE.Color(col), roughness: 0.5 }), x + 1.2, 0.5, z); });
    const kx = X1 - 8, kz = A.z; add(new THREE.CylinderGeometry(1.8, 1.8, 1.05, 20), std({ color: 0xfff1d6, roughness: 0.4 }), kx, 0.52, kz); add(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 6), std({ color: 0x888888 }), kx, 2.2, kz);
    add(new THREE.ConeGeometry(2.4, 0.9, 20, 1, true), std({ color: new THREE.Color(A.neon), roughness: 0.5, side: THREE.DoubleSide }), kx, 3.4, kz);
    const ks = tex(512, 128, (c, w, h) => { c.fillStyle = '#1a1226'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '800 56px sans-serif'; c.fillText('🥤 Sucos & Pipoca', w / 2, 84); }); add(new THREE.PlaneGeometry(3.2, 0.8), bas({ map: ks }), kx + 1.82, 1.6, kz, Math.PI / 2);
    // luz quente + acentos coloridos
    const L1 = new THREE.PointLight(0xffc98f, 34, 46, 1.5); L1.position.set(A.x, y0 + H - 1.6, A.z); g.add(L1); const L2 = new THREE.PointLight(new THREE.Color(A.neon), 12, 26, 1.6); L2.position.set(A.x - 10, y0 + 4, Z0 + 4); g.add(L2); const L3 = new THREE.PointLight(new THREE.Color(A.neon2), 12, 26, 1.6); L3.position.set(A.x + 4, y0 + 4, Z1 - 4); g.add(L3);
    // máquinas grandes, lado a lado, com telas animadas e letreiros
    const bodyM = std({ color: 0x1d1830, roughness: 0.35, metalness: 0.35 }); const cabG = new THREE.BoxGeometry(1.4, 2.5, 1.1).translate(0, 1.25, 0); own.push(cabG);
    const scan = tex(64, 256, (c, w, h) => { for (let y = 0; y < h; y += 4) { c.fillStyle = 'rgba(255,255,255,' + (0.05 + 0.1 * Math.abs(Math.sin(y / 18))) + ')'; c.fillRect(0, y, w, 2); } }); scan.wrapT = THREE.RepeatWrapping; I.scan = scan;
    const scanM = bas({ map: scan, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); const scrG = new THREE.PlaneGeometry(1.1, 1.0), mqG = new THREE.BoxGeometry(1.4, 0.42, 0.3); own.push(scrG, mqG);
    for (const c of this.cabs) { const cg = new THREE.Group(); cg.position.set(c.x, y0, c.z); cg.rotation.y = c.face; g.add(cg); cg.add(new THREE.Mesh(cabG, bodyM));
      const tx = tex(256, 256, (cx, w, h) => { const grd = cx.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#0b0820'); grd.addColorStop(1, c.g.col); cx.fillStyle = grd; cx.fillRect(0, 0, w, h); cx.textAlign = 'center'; cx.font = '120px sans-serif'; cx.fillText(c.g.icon, w / 2, 150); cx.fillStyle = '#fff'; cx.font = '800 24px sans-serif'; cx.fillText('APERTE PARA JOGAR', w / 2, 220); });
      const sm = bas({ map: tx }); const scr = new THREE.Mesh(scrG, sm); scr.position.set(0, 1.75, 0.56); scr.rotation.x = -0.1; cg.add(scr); const sc2 = new THREE.Mesh(scrG, scanM); sc2.position.set(0, 1.75, 0.565); sc2.rotation.x = -0.1; cg.add(sc2);
      const mt = tex(512, 128, (cx, w, h) => { cx.fillStyle = c.g.col; cx.fillRect(0, 0, w, h); cx.fillStyle = '#140e28'; cx.textAlign = 'center'; cx.font = '900 54px sans-serif'; cx.fillText(c.g.name.toUpperCase(), w / 2, 84); });
      const mm = bas({ map: mt }); const mq = new THREE.Mesh(mqG, [bodyM, bodyM, bodyM, bodyM, mm, bodyM]); mq.position.set(0, 2.7, 0.4); cg.add(mq); I.anim.push(mm);
      const pan2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.5), std({ color: 0x2b2440, roughness: 0.5 })); pan2.position.set(0, 1.05, 0.7); cg.add(pan2); own.push(pan2.geometry); }
    // figurantes jogando e passeando
    const GG = partGeos(), mat = bodyMat(0.78); own.push(mat); const npcs = I.npcs = []; this.cabs.forEach((c, i) => { if (i % 3 === 1) return; npcs.push({ x: c.x, z: c.z + (c.face ? -1.2 : 1.2), h: c.face ? 0 : Math.PI, mode: 'phone', ph: i }); });
    npcs.push({ x: kx + 2.6, z: kz - 0.5, h: -Math.PI / 2, mode: 'idle', ph: 3 }); for (let k = 0; k < 4; k++) npcs.push({ x: A.x - 8 + k * 5, z: A.z + (k % 2 ? 2 : -2), h: k * 1.3, mode: 'walk', ph: k * 2, walk: true });
    const nn = npcs.length, mk = (geo, cnt) => { const im = new THREE.InstancedMesh(geo, mat, cnt); g.add(im); own.push(im, geo); return im; }; const P = I.parts = { torso: mk(GG.torso, nn), head: mk(GG.head, nn), hair: mk(GG.hair, nn), legs: mk(GG.leg, nn * 2), arms: mk(GG.arm, nn * 2) };
    const col = new THREE.Color(), SK = [0xf1c27d, 0xc68642, 0x8d5524, 0xffdbac], CL = [0xff7f6e, 0x23395b, 0x8ecae6, 0xffd166, 0x0e6b5c, 0xf7a8c4]; npcs.forEach((p, j) => { P.torso.setColorAt(j, col.set(CL[j % CL.length])); P.head.setColorAt(j, col.set(SK[j % SK.length])); P.hair.setColorAt(j, col.set(j % 2 ? 0x1a1110 : 0x6a4e2a)); for (const q of [0, 1]) { P.legs.setColorAt(j * 2 + q, col.set(0x3a3f46)); P.arms.setColorAt(j * 2 + q, col.set(SK[j % SK.length])); } });
    this.poseNpcs(0);
  }
  poseNpcs(t) { const I = this.inner, P = I && I.parts; if (!P) return; const B = new THREE.Matrix4(), Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
    I.npcs.forEach((p, i) => { if (p.walk) { p.x += Math.sin(p.h) * 0.016; p.z += Math.cos(p.h) * 0.016; if (p.x < X0 + 4 || p.x > X1 - 6 || p.z < Z0 + 4 || p.z > Z1 - 4) { p.h += Math.PI; p.x = clamp(p.x, X0 + 4, X1 - 6); p.z = clamp(p.z, Z0 + 4, Z1 - 4); } } const ps = poseFor(p.walk ? 'walk' : p.mode, t + p.ph, 1);
      Q.setFromAxisAngle(up, p.h); V.set(p.x, this.y0 + 0.03 + ps.yOff, p.z); B.compose(V, Q, S); P.torso.setMatrixAt(i, B); P.head.setMatrixAt(i, B); P.hair.setMatrixAt(i, B);
      for (const [k, sx, a] of [[0, -0.1, ps.legL], [1, 0.1, ps.legR]]) { Mx.makeRotationX(a).setPosition(sx, 0.93, 0); P.legs.setMatrixAt(i * 2 + k, Mx.premultiply(B)); } for (const [k, sx, a] of [[0, -0.27, ps.armL], [1, 0.27, ps.armR]]) { Mx.makeRotationX(a).setPosition(sx, 1.49, 0); P.arms.setMatrixAt(i * 2 + k, Mx.premultiply(B)); } });
    for (const k in P) { P[k].instanceMatrix.needsUpdate = true; if (P[k].instanceColor) P[k].instanceColor.needsUpdate = true; } }
  dropInner() { const I = this.inner; if (!I) return; this.g.remove(I.g); I.g.traverse(o => { if (o.isLight) o.dispose && o.dispose(); }); for (const o of I.own) o.dispose && o.dispose(); this.inner = null; }
  inside(x, z) { return x > X0 && x < X1 && z > Z0 && z < Z1; }
  enter() { const G = this.G; if (G.player.vehicle) return false; G.teleport(X1 - 3, A.z, -Math.PI / 2); return true; }
  nearCab() { const p = this.G.player; if (!p || p.vehicle) return null; let best = null, bd = 2.2; for (const c of this.cabs) { const d = Math.hypot(p.x - c.x, p.z - c.z); if (d < bd) { bd = d; best = c; } } return best; }
  act() { if (this.game) return true; const c = this.nearCab(); if (c) { this.open(c.g.id); return true; } const p = this.G.player; if (p && !p.vehicle && Math.hypot(p.x - (X1 + 3), p.z - A.z) < 4) { this.enter(); return true; } return false; }
  update(dt, t, camera) {
    const G = this.G, p = G.player; if (!p) return; const d = Math.hypot(camera.position.x - A.x, camera.position.z - A.z);
    if (!this.built) { if (d < 600 && G.started) this.build(); else return; }
    this.g.visible = d < 900; const inn = this.inside(p.x, p.z); this.roof.visible = !inn; if (d < 90) this.buildInner(); else if (d > 140) this.dropInner(); if (this.inner && d < 60) this.poseNpcs(t);
    if (this.inner && this.inner.scan) { this.inner.scan.offset.y = (t * 0.35) % 1; const k = 0.75 + 0.25 * Math.sin(t * 3); for (const [i, m] of this.inner.anim.entries()) m.color.setScalar(0.7 + 0.3 * Math.sin(t * 2.4 + i)); }
    { const rm = G.env && G.env.rainMesh; if (rm) { if (inn) rm.layers.set(31); else rm.layers.set(0); } } // chuva não entra no shopping
    if (this.beacon) this.beacon.material.opacity = 0.18 + Math.sin(t * 2) * 0.08;
    const c = this.nearCab(); let txt = null, btn = null; const sfx = G.touch ? '' : ' (E)';
    if (c && !this.game) { txt = c.g.icon + ' ' + c.g.name + ' · recorde ' + this.data.best[c.g.id]; btn = '🕹️ Jogar' + sfx; }
    else if (!inn && !p.vehicle && Math.hypot(p.x - (X1 + 3), p.z - A.z) < 4) { txt = A.icon + ' ' + A.name + ' · fliperama com 8 jogos'; btn = '🚪 Entrar' + sfx; }
    const key = txt ? txt + '|' + btn : ''; if (this.card._k !== key) { this.card._k = key; this.card.replaceChildren(); if (txt) { this.card.append(el('div', null, txt)); const b = el('button', null, btn); Object.assign(b.style, { marginTop: '6px', padding: '6px 14px', borderRadius: '10px', border: '0', background: A.neon, color: '#140e28', font: '800 15px system-ui,sans-serif' }); this.card.append(b); } this.card.hidden = !txt; }
  }
  // ---------------------------------------------------------------- tela do jogo (tela cheia)
  open(id) {
    const G = this.G, def = GAMES.find(g => g.id === id); if (!def || this.game) return false; this.plays++;
    const ov = this.ov = el('div'); ov.id = 'arcadeOv'; Object.assign(ov.style, { position: 'fixed', inset: '0', zIndex: 50, background: '#0b0820', display: 'flex', flexDirection: 'column', touchAction: 'none', userSelect: 'none', color: '#fff', font: '600 15px system-ui,sans-serif' });
    const top = el('div'); Object.assign(top.style, { display: 'flex', alignItems: 'center', gap: '10px', padding: 'calc(env(safe-area-inset-top,0px) + 8px) 12px 8px', background: 'rgba(255,255,255,.06)' });
    const title = el('b', null, def.icon + ' ' + def.name); const sc = this.scEl = el('span', null, 'Pontos 0'); const be = el('span', null, '🏆 ' + this.data.best[id]); be.style.opacity = '.8'; const sp = el('span'); sp.style.flex = '1'; const ex = el('button', null, '✕ Sair'); ex.id = 'arcadeExit';
    Object.assign(ex.style, { padding: '8px 14px', borderRadius: '10px', border: '0', background: '#ff6b8a', color: '#fff', font: '800 15px system-ui,sans-serif' }); top.append(title, sc, be, sp, ex);
    const cv = this.cv = el('canvas'); Object.assign(cv.style, { flex: '1', width: '100%', minHeight: '0', display: 'block' }); const how = this.howEl = el('div', null, def.how); Object.assign(how.style, { padding: '8px 12px calc(env(safe-area-inset-bottom,0px) + 10px)', textAlign: 'center', opacity: '.85', fontSize: '14px' });
    ov.append(top, cv, how); document.body.appendChild(ov); for (const ev of ['pointerdown', 'touchstart', 'wheel']) ov.addEventListener(ev, e => e.stopPropagation(), { passive: true });
    ex.addEventListener('click', e => { e.stopPropagation(); this.close(); });
    this.wasPaused = G.paused; G.paused = true; G.arcadeOpen = true; if (document.pointerLockElement) document.exitPointerLock();
    const inp = this.inp = { keys: new Set(), px: 0, py: 0, down: false, tap: null, rel: null, dn: null };
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * this.W, (e.clientY - r.top) / r.height * this.H]; };
    cv.addEventListener('pointerdown', e => { e.preventDefault(); const [x, y] = pos(e); inp.px = x; inp.py = y; inp.down = true; inp.tap = [x, y]; inp.dn = [x, y]; try { cv.setPointerCapture(e.pointerId); } catch (er) { } });
    cv.addEventListener('pointermove', e => { const [x, y] = pos(e); inp.px = x; inp.py = y; });
    cv.addEventListener('pointerup', e => { const [x, y] = pos(e); inp.down = false; inp.rel = [x, y, inp.dn ? inp.dn[0] : x, inp.dn ? inp.dn[1] : y]; });
    this._kd = (e) => { if (!this.game) return; if (e.code === 'Escape') { e.stopPropagation(); e.preventDefault(); this.close(); return; } inp.keys.add(e.code); if (['Space', 'Enter'].includes(e.code)) inp.tap = inp.tap || [this.W / 2, this.H * 0.6]; e.stopPropagation(); e.preventDefault(); }; this._ku = (e) => { inp.keys.delete(e.code); };
    addEventListener('keydown', this._kd, true); addEventListener('keyup', this._ku, true);
    this.resize(); this._rs = () => this.resize(); addEventListener('resize', this._rs);
    this.game = makeGame(id, this); this.game.id = id; this.game.score = 0; this.game.over = false; this.game.init(); this._last = performance.now(); this.done = false;
    const loop = () => { if (!this.game || this.ov !== ov) return; const now = performance.now(), dt = Math.min(0.05, (now - this._last) / 1000); this._last = now; this.step(dt); this.draw(); this._raf = requestAnimationFrame(loop); }; this._raf = requestAnimationFrame(loop);
    return true;
  }
  resize() { const cv = this.cv; if (!cv) return; const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); this.W = Math.max(200, r.width); this.H = Math.max(200, r.height); cv.width = Math.round(this.W * dpr); cv.height = Math.round(this.H * dpr); this.g2 = cv.getContext('2d'); this.g2.setTransform(dpr, 0, 0, dpr, 0, 0); if (this.game && this.game.resize) this.game.resize(); }
  step(dt) { const gm = this.game; if (!gm) return; if (!gm.over) { gm.step(dt, this.inp); } else if (!this.done) this.finish(); else if (this.inp.tap && performance.now() - this.doneT > 600) { gm.over = false; gm.score = 0; this.done = false; gm.init(); this.howEl.textContent = GAMES.find(g => g.id === gm.id).how; }
    this.inp.tap = null; this.inp.rel = null; this.scEl.textContent = 'Pontos ' + Math.floor(gm.score); }
  sim(sec, dt = 1 / 30) { for (let t = 0; t < sec; t += dt) this.step(dt); } // testes
  finish() { const gm = this.game, id = gm.id, s = Math.floor(gm.score); this.done = true; this.doneT = performance.now(); const rec = s > this.data.best[id]; if (rec) { this.data.best[id] = clamp(s, 0, 999999); this.save(); } const n = this.reward(id, s); this.lastResult = { id, score: s, rec, coins: n };
    this.howEl.textContent = (rec ? '🏆 Novo recorde! ' : 'Fim de jogo! ') + s + ' pontos' + (n ? ' · +' + n + ' 🪙' : this.data.got[id] >= PER_DAY ? ' · moedas de hoje já ganhas neste jogo' : '') + ' — toque para jogar de novo'; }
  draw() { const g = this.g2, gm = this.game; if (!g || !gm) return; g.clearRect(0, 0, this.W, this.H); gm.draw(g, this.W, this.H); if (gm.over) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, this.H / 2 - 40, this.W, 80); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '800 26px system-ui,sans-serif'; g.fillText('Fim! ' + Math.floor(gm.score) + ' pontos', this.W / 2, this.H / 2 + 9); } }
  close() { if (!this.game) return; const G = this.G; if (!this.done && this.game.score > 0) this.finish(); cancelAnimationFrame(this._raf); removeEventListener('keydown', this._kd, true); removeEventListener('keyup', this._ku, true); removeEventListener('resize', this._rs); if (this.ov) this.ov.remove(); this.ov = null; this.game = null; G.paused = !!this.wasPaused; G.arcadeOpen = false; }
}

// ---------------------------------------------------------------- os 8 mini-jogos (canvas 2D, tamanho W x H da tela)
function makeGame(id, A2) {
  const W = () => A2.W, H = () => A2.H; const txt = (g, s, x, y, sz, c = '#fff', al = 'center') => { g.fillStyle = c; g.textAlign = al; g.font = sz + 'px system-ui,sans-serif'; g.fillText(s, x, y); };
  const lr = (inp) => (inp.keys.has('ArrowLeft') || inp.keys.has('KeyA') ? -1 : 0) + (inp.keys.has('ArrowRight') || inp.keys.has('KeyD') ? 1 : 0) || (inp.down ? (inp.px < W() / 2 ? -1 : 1) : 0);
  if (id === 'pulo') return { init() { this.x = W() / 2; this.y = H() - 80; this.vy = -560; this.cam = 0; this.vx = 0; this.pl = []; for (let i = 0; i < 9; i++) this.pl.push({ x: rnd(30, W() - 90), y: H() - 40 - i * H() / 8 }); this.pl[0].x = W() / 2 - 30; this.top = this.y; },
    step(dt, inp) { this.vx = lr(inp) * 260; this.x = (this.x + this.vx * dt + W()) % W(); this.vy += 1100 * dt; const py = this.y; this.y += this.vy * dt;
      if (this.vy > 0) for (const p of this.pl) if (py <= p.y && this.y >= p.y && this.x > p.x - 12 && this.x < p.x + 72) { this.vy = -620; this.y = p.y; }
      if (this.y - this.cam < H() * 0.4) this.cam = this.y - H() * 0.4; for (const p of this.pl) if (p.y - this.cam > H() + 20) { p.y -= H() * 9 / 8; p.x = rnd(10, W() - 80); }
      this.top = Math.min(this.top, this.y); this.score = Math.max(this.score, Math.round(H() - 80 - this.top)); if (this.y - this.cam > H() + 40) this.over = true; },
    draw(g) { const gr = g.createLinearGradient(0, 0, 0, H()); gr.addColorStop(0, '#5fd0ff'); gr.addColorStop(1, '#e8f8ff'); g.fillStyle = gr; g.fillRect(0, 0, W(), H()); g.fillStyle = '#fff'; for (const p of this.pl) { g.beginPath(); g.ellipse(p.x + 30, p.y - this.cam, 40, 12, 0, 0, 7); g.fill(); } txt(g, '🐥', this.x, this.y - this.cam + 4, 34); } };
  if (id === 'frutas') return { F: ['🍓', '🍌', '🍉', '🍇', '🍍', '🥭'], init() { this.bx = W() / 2; this.f = []; this.t = 0; this.miss = 0; this.sp = 160; },
    step(dt, inp) { const k = lr(inp); if (inp.down && !inp.keys.size) this.bx += (inp.px - this.bx) * Math.min(1, dt * 12); else this.bx += k * 380 * dt; this.bx = clamp(this.bx, 40, W() - 40); this.t -= dt; this.sp += dt * 6;
      if (this.t <= 0) { this.t = rnd(0.5, 1.0) * 160 / this.sp * 1.4; this.f.push({ x: rnd(30, W() - 30), y: -20, e: this.F[Math.floor(Math.random() * this.F.length)] }); }
      for (const f of this.f) { f.y += this.sp * dt; if (!f.done && f.y > H() - 70 && f.y < H() - 30 && Math.abs(f.x - this.bx) < 52) { f.done = 1; this.score++; } if (!f.done && f.y > H()) { f.done = 2; this.miss++; } } this.f = this.f.filter(f => !f.done); if (this.miss >= 3) this.over = true; },
    draw(g) { g.fillStyle = '#2d1b4e'; g.fillRect(0, 0, W(), H()); for (const f of this.f) txt(g, f.e, f.x, f.y, 34); txt(g, '🧺', this.bx, H() - 36, 54); txt(g, '❤️'.repeat(3 - this.miss), 14, 34, 22, '#fff', 'left'); } };
  if (id === 'memoria') return { E: ['🐚', '🦀', '🐠', '🌴', '⛱️', '🐬', '⭐', '🦩'], init() { const d = [...this.E, ...this.E].sort(() => Math.random() - 0.5); this.c = d.map(e => ({ e, up: false, ok: false })); this.sel = []; this.moves = 0; this.wait = 0; this.score = 0; },
    layout() { const cols = W() > H() ? 8 : 4, rows = 16 / cols, s = Math.min((W() - 20) / cols, (H() - 20) / rows) - 8; return { cols, s, ox: (W() - cols * (s + 8)) / 2, oy: (H() - rows * (s + 8)) / 2 }; },
    pick(i) { const c = this.c[i]; if (!c || c.up || c.ok || this.wait > 0) return; c.up = true; this.sel.push(i); if (this.sel.length === 2) { this.moves++; const [a, b] = this.sel.map(j => this.c[j]); if (a.e === b.e) { a.ok = b.ok = true; this.sel = []; if (this.c.every(q => q.ok)) { this.score = Math.max(10, 120 - this.moves * 4); this.over = true; } } else this.wait = 0.8; } },
    step(dt, inp) { if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) { for (const j of this.sel) this.c[j].up = false; this.sel = []; } } if (inp.tap) { const L = this.layout(); const i = Math.floor((inp.tap[0] - L.ox) / (L.s + 8)), j = Math.floor((inp.tap[1] - L.oy) / (L.s + 8)); if (i >= 0 && i < L.cols && j >= 0) this.pick(j * L.cols + i); } this.score = this.over ? this.score : Math.max(0, 120 - this.moves * 4) * this.c.filter(q => q.ok).length / 16; },
    draw(g) { g.fillStyle = '#163a5c'; g.fillRect(0, 0, W(), H()); const L = this.layout(); this.c.forEach((c, i) => { const x = L.ox + (i % L.cols) * (L.s + 8), y = L.oy + Math.floor(i / L.cols) * (L.s + 8); g.fillStyle = c.ok ? '#7dff9a' : c.up ? '#fff' : '#ffd166'; g.fillRect(x, y, L.s, L.s); if (c.up || c.ok) txt(g, c.e, x + L.s / 2, y + L.s * 0.68, L.s * 0.55); else txt(g, '?', x + L.s / 2, y + L.s * 0.66, L.s * 0.45, '#163a5c'); }); } };
  if (id === 'cores') return { C: ['#ff6b6b', '#5fd0ff', '#7dff9a', '#ffd166'], init() { this.seq = [Math.floor(Math.random() * 4)]; this.i = 0; this.show = 0.6; this.si = 0; this.lit = -1; this.litT = 0; this.mode = 'show'; },
    pads() { const s = Math.min(W(), H()) * 0.42, cx = W() / 2, cy = H() / 2; return [[cx - s - 6, cy - s - 6, s], [cx + 6, cy - s - 6, s], [cx - s - 6, cy + 6, s], [cx + 6, cy + 6, s]]; },
    press(k) { this.lit = k; this.litT = 0.25; if (k === this.seq[this.i]) { this.i++; if (this.i >= this.seq.length) { this.score = this.seq.length; this.seq.push(Math.floor(Math.random() * 4)); this.mode = 'show'; this.si = 0; this.show = 0.8; this.i = 0; } } else this.over = true; },
    step(dt, inp) { this.litT -= dt; if (this.litT <= 0 && this.mode !== 'show') this.lit = -1;
      if (this.mode === 'show') { this.show -= dt; if (this.show <= 0) { if (this.si < this.seq.length) { this.lit = this.seq[this.si++]; this.litT = 0.4; this.show = 0.55; } else { this.mode = 'play'; this.lit = -1; } } else if (this.show < 0.15) this.lit = -1; return; }
      for (let k = 0; k < 4; k++) if (inp.keys.has('Digit' + (k + 1))) { inp.keys.delete('Digit' + (k + 1)); this.press(k); }
      if (inp.tap) this.pads().forEach(([x, y, s], k) => { if (inp.tap[0] > x && inp.tap[0] < x + s && inp.tap[1] > y && inp.tap[1] < y + s) this.press(k); }); },
    draw(g) { g.fillStyle = '#1b1530'; g.fillRect(0, 0, W(), H()); this.pads().forEach(([x, y, s], k) => { g.globalAlpha = this.lit === k ? 1 : 0.35; g.fillStyle = this.C[k]; g.fillRect(x, y, s, s); g.globalAlpha = 1; txt(g, String(k + 1), x + s / 2, y + s / 2 + 10, 28, '#1b1530'); }); txt(g, this.mode === 'show' ? 'Observe…' : 'Sua vez!', W() / 2, 30, 20); } };
  if (id === 'travessia') return { init() { this.rows = 9; this.cx = 4; this.cy = this.rows - 1; this.lv = 1; this.cars = []; for (let r = 1; r < this.rows - 1; r++) { const dir = r % 2 ? 1 : -1, n = 2 + (r % 3); for (let k = 0; k < n; k++) this.cars.push({ r, x: k * (9 / n) + rnd(0, 1), dir, sp: rnd(1.2, 2.2) }); } },
    move(dx, dy) { this.cx = clamp(this.cx + dx, 0, 8); this.cy = clamp(this.cy + dy, 0, this.rows - 1); if (this.cy === 0) { this.score++; this.lv += 0.15; this.cy = this.rows - 1; } },
    step(dt, inp) { const K = inp.keys; for (const [c, dx, dy] of [['ArrowUp', 0, -1], ['KeyW', 0, -1], ['ArrowDown', 0, 1], ['KeyS', 0, 1], ['ArrowLeft', -1, 0], ['KeyA', -1, 0], ['ArrowRight', 1, 0], ['KeyD', 1, 0]]) if (K.has(c)) { K.delete(c); this.move(dx, dy); }
      if (inp.tap) { const [x, y] = inp.tap; if (y > H() * 0.75) this.move(0, 1); else if (x < W() * 0.3) this.move(-1, 0); else if (x > W() * 0.7) this.move(1, 0); else this.move(0, -1); }
      for (const c of this.cars) { c.x += c.dir * c.sp * this.lv * dt; if (c.x > 10) c.x = -1; if (c.x < -1) c.x = 10; if (c.r === this.cy && Math.abs(c.x - this.cx - 0.5) < 0.75) this.over = true; } },
    draw(g) { const cw = W() / 9, ch = H() / this.rows; for (let r = 0; r < this.rows; r++) { g.fillStyle = r === 0 || r === this.rows - 1 ? '#7bd389' : r % 2 ? '#4a4e5a' : '#555a66'; g.fillRect(0, r * ch, W(), ch); } for (const c of this.cars) txt(g, c.dir > 0 ? '🚙' : '🚕', c.x * cw, c.r * ch + ch * 0.72, Math.min(cw, ch) * 0.8); txt(g, '🦆', this.cx * cw + cw / 2, this.cy * ch + ch * 0.75, Math.min(cw, ch) * 0.8); } };
  if (id === 'cesta') return { init() { this.t = 40; this.reset(); this.hx = W() / 2; this.hd = 1; },
    reset() { this.b = { x: W() / 2, y: H() - 70, vx: 0, vy: 0, fly: false, scored: false }; },
    step(dt, inp) { this.t -= dt; if (this.t <= 0) { this.over = true; return; } this.hx += this.hd * 90 * dt * (1 + this.score * 0.08); if (this.hx < 60 || this.hx > W() - 60) this.hd *= -1; const b = this.b;
      if (!b.fly && inp.rel) { const [x, y, x0, y0] = inp.rel; const dy = y0 - y; if (dy > 20) { b.vx = (x - x0) * 2.4; b.vy = -Math.min(1500, 420 + dy * 3.4); b.fly = true; } }
      if (!b.fly && inp.keys.has('Space')) { inp.keys.delete('Space'); const rise = b.y - H() * 0.28, gg = 1300; b.vy = -Math.sqrt(2 * gg * (rise + 40)); const tt = (-b.vy + Math.sqrt(b.vy * b.vy - 2 * gg * rise)) / gg; const fx = clamp(this.hx + this.hd * 90 * (1 + this.score * 0.08) * tt, 60, W() - 60); b.vx = (fx - b.x) / tt; b.fly = true; }
      if (b.fly) { b.vy += 1300 * dt; b.x += b.vx * dt; b.y += b.vy * dt; const hy = H() * 0.28; if (!b.scored && b.vy > 0 && Math.abs(b.y - hy) < 14 && Math.abs(b.x - this.hx) < 34) { b.scored = true; this.score++; } if (b.y > H() + 30 || b.x < -40 || b.x > W() + 40) this.reset(); } },
    draw(g) { g.fillStyle = '#3b2a1a'; g.fillRect(0, 0, W(), H()); const hy = H() * 0.28; g.fillStyle = '#fff'; g.fillRect(this.hx - 50, hy - 70, 100, 60); g.strokeStyle = '#ff6b35'; g.lineWidth = 5; g.beginPath(); g.moveTo(this.hx - 34, hy); g.lineTo(this.hx + 34, hy); g.stroke(); txt(g, '🏀', this.b.x, this.b.y + 12, 38); txt(g, '⏱ ' + Math.ceil(this.t) + ' s', W() - 14, 30, 20, '#fff', 'right'); } };
  if (id === 'hoquei') return { init() { this.me = { x: W() / 2, y: H() * 0.85 }; this.ai = { x: W() / 2, y: H() * 0.15 }; this.p = { x: W() / 2, y: H() / 2, vx: rnd(-80, 80), vy: 160 }; this.g1 = 0; this.g2 = 0; },
    step(dt, inp) { const R = Math.min(W(), H()) * 0.06, r = R * 0.6, me = this.me, ai = this.ai, p = this.p; const kx = lr(inp), ky = (inp.keys.has('ArrowDown') ? 1 : 0) - (inp.keys.has('ArrowUp') ? 1 : 0); const ox = me.x, oy = me.y;
      if (inp.down) { me.x += (inp.px - me.x) * Math.min(1, dt * 18); me.y += (inp.py - me.y) * Math.min(1, dt * 18); } else { me.x += kx * 420 * dt; me.y += ky * 420 * dt; } me.x = clamp(me.x, R, W() - R); me.y = clamp(me.y, H() / 2 + R, H() - R); const mvx = (me.x - ox) / dt, mvy = (me.y - oy) / dt;
      const tx = p.y < H() / 2 ? p.x : W() / 2, ty = p.y < H() / 2 ? Math.min(p.y - R, H() * 0.35) : H() * 0.15; ai.x += clamp(tx - ai.x, -260 * dt, 260 * dt); ai.y += clamp(ty - ai.y, -200 * dt, 200 * dt); ai.y = clamp(ai.y, R, H() / 2 - R);
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.995; p.vy *= 0.995; if (p.x < r || p.x > W() - r) { p.vx *= -1; p.x = clamp(p.x, r, W() - r); }
      const goalW = W() * 0.36; if (p.y < r) { if (Math.abs(p.x - W() / 2) < goalW / 2) { this.g1++; this.score = this.g1 * 10; this.p = { x: W() / 2, y: H() / 2, vx: 0, vy: -120 }; } else { p.vy = Math.abs(p.vy); p.y = r; } }
      if (p.y > H() - r) { if (Math.abs(p.x - W() / 2) < goalW / 2) { this.g2++; this.p = { x: W() / 2, y: H() / 2, vx: 0, vy: 120 }; } else { p.vy = -Math.abs(p.vy); p.y = H() - r; } }
      for (const [q, vx, vy] of [[me, mvx, mvy], [ai, 0, 0]]) { const dx = this.p.x - q.x, dy = this.p.y - q.y, d = Math.hypot(dx, dy); if (d < R + r && d > 0.01) { const nx = dx / d, ny = dy / d; this.p.x = q.x + nx * (R + r); this.p.y = q.y + ny * (R + r); const sp = Math.max(260, Math.hypot(this.p.vx, this.p.vy)); this.p.vx = nx * sp + vx * 0.3; this.p.vy = ny * sp + vy * 0.3; } }
      const s = Math.hypot(this.p.vx, this.p.vy); if (s > 900) { this.p.vx *= 900 / s; this.p.vy *= 900 / s; } if (this.g1 >= 5 || this.g2 >= 5) { if (this.g1 >= 5) this.score += 30; this.over = true; } },
    draw(g) { const R = Math.min(W(), H()) * 0.06; g.fillStyle = '#e8f6ff'; g.fillRect(0, 0, W(), H()); g.strokeStyle = '#ff6b8a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, H() / 2); g.lineTo(W(), H() / 2); g.stroke(); g.fillStyle = '#2d3436'; g.fillRect(W() / 2 - W() * 0.18, 0, W() * 0.36, 6); g.fillRect(W() / 2 - W() * 0.18, H() - 6, W() * 0.36, 6);
      for (const [q, c] of [[this.me, '#5fd0ff'], [this.ai, '#ff6b6b']]) { g.fillStyle = c; g.beginPath(); g.arc(q.x, q.y, R, 0, 7); g.fill(); } g.fillStyle = '#111'; g.beginPath(); g.arc(this.p.x, this.p.y, R * 0.6, 0, 7); g.fill(); txt(g, this.g2 + '', 16, H() / 2 - 14, 26, '#ff6b6b', 'left'); txt(g, this.g1 + '', 16, H() / 2 + 34, 26, '#1e90ff', 'left'); } };
  if (id === 'garra') return { T: ['🧸', '🐰', '🐻', '🐼', '🦊', '🐸', '🐙'], init() { this.tries = 5; this.cx = 0.5; this.dir = 1; this.state = 'move'; this.cy = 0; this.held = null; this.toys = []; for (let i = 0; i < 9; i++) this.toys.push({ x: 0.1 + i * 0.1, e: this.T[i % this.T.length] }); },
    step(dt, inp) { if (this.state === 'move') { const k = lr({ ...inp, down: false }); this.cx = clamp(this.cx + (k || this.dir * 0.6) * 0.35 * dt, 0.05, 0.95); if (!k && (this.cx <= 0.05 || this.cx >= 0.95)) this.dir *= -1; if (inp.tap) this.state = 'down'; }
      else if (this.state === 'down') { this.cy += dt * 1.2; if (this.cy >= 1) { this.state = 'up'; let best = null, bd = 0.05; for (const t of this.toys) { const d = Math.abs(t.x - this.cx); if (d < bd) { bd = d; best = t; } } if (best && Math.random() < 0.75) { this.held = best; this.toys = this.toys.filter(t => t !== best); } } }
      else if (this.state === 'up') { this.cy -= dt * 1.2; if (this.cy <= 0) { this.cy = 0; if (this.held) { this.score++; this.held = null; } this.tries--; this.state = 'move'; if (this.tries <= 0 || !this.toys.length) this.over = true; } } },
    draw(g) { g.fillStyle = '#ffe3f1'; g.fillRect(0, 0, W(), H()); const fy = H() - 50, x = this.cx * W(), y = 40 + this.cy * (fy - 90); g.strokeStyle = '#555'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 20); g.lineTo(x, y); g.stroke(); txt(g, '🪝', x, y + 22, 30); if (this.held) txt(g, this.held.e, x, y + 52, 34);
      for (const t of this.toys) txt(g, t.e, t.x * W(), fy, 38); txt(g, 'Tentativas: ' + this.tries, 14, 30, 18, '#7a2a55', 'left'); } };
  return { init() { }, step() { this.over = true; }, draw() { } };
}
