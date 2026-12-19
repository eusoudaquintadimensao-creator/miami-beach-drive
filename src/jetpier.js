// t483: Píer dos Jets — passarela branca em arco que sai da beira d'água e leva a um deque flutuante com 6 jet skis
// tunados (um de cada cor, adesivos e número próprios). O vão central é ALTO (≈4,6 m sobre a água): jet skis e
// lanchas pequenas passam por baixo. Geometria pequena (passarela + deque + guarda-corpos numa malha por material).
import * as THREE from 'three';
import { PIERS, WATER_Y, addBox, HOOKS } from './world.js';
import { Vehicle } from './vehicles.js';
import { canvasTex } from './util.js';

// ---- tema (o Neon Distrito troca só este bloco)
export const JETPIER = {
  z: 110, w: 3.2, x0: 388, xa: 430, xb: 480, x1: 496, top: 4.6, y0: 0.35, dock: { x0: 496, x1: 528, z0: 92, z1: 128, y: 0.45 }, // longe da Ponte do Mar (tabuleiro a partir de x≈552 aqui) // vão alto 430-480 (água funda a partir de ~x 440)
  deck: 0xf3f1ec, rail: 0xe9edf2, cable: 0xc9ced4, wood: 0xb58a5a, glow: null,
  jets: [ // cores e adesivos (originais)
    { col: 0xff3b5c, acc: 0xffffff, txt: 'J1 · CORAL' }, { col: 0xff8a1f, acc: 0x111111, txt: 'J2 · SOL' }, { col: 0xffd23f, acc: 0x1d5f8a, txt: 'J3 · AREIA' },
    { col: 0x2ee67a, acc: 0x0b3d2e, txt: 'J4 · PALMA' }, { col: 0x1e9bff, acc: 0xffffff, txt: 'J5 · MAR' }, { col: 0x9b5cff, acc: 0xffd23f, txt: 'J6 · LUAR' },
  ],
  name: 'Píer dos Jets', icon: '🌊',
};
const J = JETPIER;
// trechos andáveis: rampa de subida, vão alto (barcos passam por baixo), rampa de descida, deque
const hz = J.w / 2;
PIERS.push({ x0: J.x0, x1: J.xa, z0: J.z - hz, z1: J.z + hz, ramp: [J.x0, J.y0, J.xa, J.top], overY: 3.0 }, { x0: J.xa, x1: J.xb, z0: J.z - hz, z1: J.z + hz, y: J.top, over: true },
  { x0: J.xb, x1: J.x1, z0: J.z - hz, z1: J.z + hz, ramp: [J.xb, J.top, J.x1, J.dock.y], overY: 3.0 }, { ...J.dock });

function jetDecal(txt, col, acc) { return canvasTex(256, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#' + acc.toString(16).padStart(6, '0'); c.beginPath(); c.moveTo(0, h * 0.62); c.lineTo(w, h * 0.3); c.lineTo(w, h * 0.5); c.lineTo(0, h * 0.82); c.fill(); c.font = '800 26px sans-serif'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 4; c.strokeText(txt, 12, h * 0.32); c.fillText(txt, 12, h * 0.32); }); }

export class JetPier {
  constructor(G) {
    this.G = G; this.jets = []; this.built = false; this.passUnder = 0;
    const D = J.dock; const spots = []; // ao longo da borda leste e sul do deque, de frente para o mar
    for (let k = 0; k < 4; k++) spots.push([D.x1 + 1.6, D.z0 + 5 + k * 8.5, Math.PI / 2]); spots.push([D.x0 + 10, D.z0 - 1.8, Math.PI], [D.x0 + 20, D.z0 - 1.8, Math.PI]);
    J.jets.forEach((j, i) => { const [x, z, h] = spots[i]; const v = new Vehicle('jetski', G.scene, G.Q, j.col); v.place(x, z, h); v.parked = true; v.pierJet = i;
      const tx = jetDecal(j.txt, j.col, j.acc); const m = new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }); const pg = new THREE.PlaneGeometry(1.6, 0.4);
      for (const s of [-1, 1]) { const d = new THREE.Mesh(pg, m); d.position.set(s * 0.64, 0.42, -0.1); d.rotation.y = s * Math.PI / 2; v.body.add(d); } // adesivos dos dois lados do casco
      G.vehicles.push(v); this.jets.push(v); });
    for (const x of [J.xa + 2, J.xb - 2]) for (const s of [-1, 1]) addBox(x - 0.3, J.z + s * (hz + 0.4) - 0.3, x + 0.3, J.z + s * (hz + 0.4) + 0.3, 100, true); // t506: só nas pontas do arco, vão central 100% livre para jet skis
    HOOKS.map.push((g, X, Z) => { const k = X(1) - X(0); g.fillStyle = '#f3f1ec'; g.fillRect(X(J.x0), Z(J.z - hz), (J.x1 - J.x0) * k, Math.max(2, J.w * k)); g.fillRect(X(D.x0), Z(D.z0), (D.x1 - D.x0) * k, (D.z1 - D.z0) * k); g.font = '15px sans-serif'; g.textAlign = 'center'; g.fillText('🚤', X(D.x1 + 6), Z(J.z) + 5); });
    this.card = document.createElement('div'); this.card.id = 'jetPierCard'; this.card.hidden = true; (document.getElementById('hud') || document.body).appendChild(this.card);
  }
  deckY(x) { if (x < J.xa) return J.y0 + (J.top - J.y0) * (x - J.x0) / (J.xa - J.x0); if (x <= J.xb) return J.top; return J.top + (J.dock.y - J.top) * (x - J.xb) / (J.x1 - J.xb); }
  build() {
    if (this.built) return; this.built = true; const G = this.G, g = this.g = new THREE.Group(); G.scene.add(g);
    const deckM = new THREE.MeshStandardMaterial({ color: J.deck, roughness: 0.55 }), railM = new THREE.MeshStandardMaterial({ color: J.rail, roughness: 0.25, metalness: 0.7 }), woodM = new THREE.MeshStandardMaterial({ color: J.wood, roughness: 0.8 });
    const geos = { deck: [], rail: [], wood: [] }; const box = (arr, sx, sy, sz, x, y, z, rz = 0) => { const b = new THREE.BoxGeometry(sx, sy, sz); if (rz) b.rotateZ(rz); b.translate(x, y, z); arr.push(b); };
    // tabuleiro em 3 trechos (inclinados nas rampas) + vigas laterais
    const seg = (xa, ya, xb, yb) => { const L = Math.hypot(xb - xa, yb - ya), a = Math.atan2(yb - ya, xb - xa); box(geos.deck, L, 0.3, J.w, (xa + xb) / 2, (ya + yb) / 2 - 0.15, J.z, a); for (const s of [-1, 1]) box(geos.deck, L, 0.55, 0.18, (xa + xb) / 2, (ya + yb) / 2 - 0.35, J.z + s * (hz - 0.05), a); };
    seg(J.x0, J.y0, J.xa, J.top); seg(J.xa, J.top, J.xb, J.top); seg(J.xb, J.top, J.x1, J.dock.y);
    // guarda-corpo: montantes a cada 2 m + corrimão contínuo
    for (let x = J.x0; x <= J.x1; x += 2) { const y = this.deckY(x); for (const s of [-1, 1]) box(geos.rail, 0.06, 1.1, 0.06, x, y + 0.55, J.z + s * (hz - 0.08)); }
    const hand = (xa, xb) => { const ya = this.deckY(xa), yb = this.deckY(xb), L = Math.hypot(xb - xa, yb - ya), a = Math.atan2(yb - ya, xb - xa); for (const s of [-1, 1]) { box(geos.rail, L, 0.07, 0.09, (xa + xb) / 2, (ya + yb) / 2 + 1.1, J.z + s * (hz - 0.08), a); box(geos.rail, L, 0.03, 0.03, (xa + xb) / 2, (ya + yb) / 2 + 0.55, J.z + s * (hz - 0.08), a); } };
    hand(J.x0, J.xa); hand(J.xa, J.xb); hand(J.xb, J.x1);
    // arco branco sobre o vão (visual de passarela estaiada) + pendurais
    const AR = (J.xb - J.xa) / 2, AX = (J.xa + J.xb) / 2; for (let k = 0; k < 16; k++) { const a0 = Math.PI * k / 16, a1 = Math.PI * (k + 1) / 16; const xa = AX - Math.cos(a0) * AR, xb = AX - Math.cos(a1) * AR, ya = J.top + Math.sin(a0) * 7, yb = J.top + Math.sin(a1) * 7;
      for (const s of [-1, 1]) { box(geos.rail, Math.hypot(xb - xa, yb - ya), 0.28, 0.28, (xa + xb) / 2, (ya + yb) / 2, J.z + s * (hz + 0.2), Math.atan2(yb - ya, xb - xa)); if (k % 2 && k < 15) box(geos.rail, 0.04, Math.sin(a1) * 7, 0.04, xb, J.top + Math.sin(a1) * 3.5, J.z + s * (hz + 0.2)); } }
    // colunas (finas) nos pontos de apoio e na rampa
    for (const x of [J.xa + 2, J.xb - 2]) for (const s of [-1, 1]) box(geos.rail, 0.5, J.top - WATER_Y + 1.5, 0.5, x, (J.top + WATER_Y - 1.5) / 2 - 0.3, J.z + s * (hz + 0.4));
    for (let x = J.x0 + 6; x < J.xa; x += 8) box(geos.rail, 0.35, this.deckY(x) + 2, 0.35, x, this.deckY(x) / 2 - 1.2, J.z);
    // deque flutuante de madeira com cunhos e boias
    const D = J.dock; box(geos.wood, D.x1 - D.x0, 0.35, D.z1 - D.z0, (D.x0 + D.x1) / 2, D.y - 0.17, (D.z0 + D.z1) / 2);
    for (let z = D.z0 + 1; z < D.z1; z += 3) box(geos.deck, 0.3, 0.3, 0.3, D.x1 - 0.3, D.y + 0.15, z); for (const [x, z] of [[D.x0, D.z0], [D.x1, D.z0], [D.x0, D.z1], [D.x1, D.z1]]) box(geos.deck, 0.5, 2.2, 0.5, x, D.y - 0.6, z);
    const merge = (arr) => { const pos = [], nor = []; for (const b of arr) { const n = b.toNonIndexed(); pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); b.dispose(); n.dispose(); } const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return m; };
    for (const [k, m] of [['deck', deckM], ['rail', railM], ['wood', woodM]]) { const me = new THREE.Mesh(merge(geos[k]), m); me.castShadow = k !== 'wood'; me.receiveShadow = true; g.add(me); }
    // placa "escolha seu jet ski"
    const st = canvasTex(512, 160, (c, w, h) => { c.fillStyle = '#0e4d6b'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '800 54px sans-serif'; c.textAlign = 'center'; c.fillText('🌊 ' + J.name.toUpperCase(), w / 2, 66); c.font = '600 32px sans-serif'; c.fillStyle = '#ffd23f'; c.fillText('Escolha seu jet ski · 6 cores', w / 2, 122); });
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.3), new THREE.MeshBasicMaterial({ map: st })); sg.position.set(J.x0 + 1.5, J.y0 + 2.6, J.z - hz - 0.3); g.add(sg); const sg2 = sg.clone(); sg2.rotation.y = Math.PI; sg2.position.z = J.z + hz + 0.3; g.add(sg2);
  }
  update(dt, t, camera) {
    const G = this.G, p = G.player; if (!p) return; const cx = camera.position.x, cz = camera.position.z; const d = Math.hypot(cx - 470, cz - J.z);
    if (!this.built) { if (d < 330) this.build(); else return; } this.g.visible = d < 700;
    const pv = p.vehicle;
    // passou por baixo do vão alto de jet ski/lancha? (conta para o teste e dá um aviso)
    if (pv && pv.spec.boat && pv.x > J.xa && pv.x < J.xb) { const s = Math.sign(pv.z - J.z); if (this._ps && s !== this._ps && Math.abs(pv.z - J.z) < 4) { this.passUnder++; if (G.ui) G.ui.toast('🌉 Passou por baixo do Píer dos Jets!', 1400); } this._ps = s; } else this._ps = 0;
    const onDock = !pv && p.x > J.dock.x0 - 1 && p.x < J.dock.x1 + 1 && p.z > J.dock.z0 - 1 && p.z < J.dock.z1 + 1;
    if (onDock !== !this.card.hidden) { this.card.hidden = !onDock; if (onDock) this.card.innerHTML = `${J.icon} <b>${J.name}</b> · escolha um jet ski: chegue perto de um e ${G.touch ? 'toque em Entrar' : 'aperte E'}<br><small>${J.jets.map(j => `<span style="color:#${j.col.toString(16).padStart(6, '0')}">●</span>`).join(' ')} · dá para passar por baixo da passarela</small>`; }
  }
}
