// t495: bicicletas e patinetes na orla — chega perto, toca (E / botão) e sai pedalando; joystick/WASD: frente acelera, lados
// viram; a câmera acompanha por trás; botão "Descer" (ou E) larga o veículo onde estiver. Sem moedas, sem dano. Montado no Play.
import * as THREE from 'three';
import { BOXES, collide, walkable, surfaceY, isRoad } from './world.js';

export const RIDE = { // (o Neon Distrito troca só este bloco)
  x: 302.5, z0: -600, z1: 600, step: 46, bike: [0x2ab3b8, 0xff7f6e, 0xffd166, 0x7bd389], scoot: [0xffffff, 0xff9f43, 0x5fd0ff], extra: [[262, -628], [262, -616]],
};
const el = (tag, txt) => { const e = document.createElement(tag); if (txt != null) e.textContent = txt; return e; };
const SPEC = { bike: { name: 'Bicicleta', icon: '🚲', vmax: 8, acc: 4, seatY: 0.42, r: 0.45 }, scoot: { name: 'Patinete', icon: '🛴', vmax: 6.2, acc: 3.6, seatY: 0.16, r: 0.4 } };

function wheel(m, R) { const w = new THREE.Mesh(new THREE.TorusGeometry(R, 0.045, 6, 18), m); return w; }
function bikeMesh(col) { const g = new THREE.Group(), fm = new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, metalness: 0.4 }), tm = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.8 });
  const w1 = wheel(tm, 0.34), w2 = wheel(tm, 0.34); w1.rotation.y = w2.rotation.y = Math.PI / 2; w1.position.set(0, 0.34, 0.55); w2.position.set(0, 0.34, -0.55); g.add(w1, w2);
  const bar = (len, x, y, z, rx) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, len, 6), fm); c.position.set(x, y, z); c.rotation.x = rx; g.add(c); };
  bar(0.95, 0, 0.62, 0, Math.PI / 2 - 0.25); bar(0.55, 0, 0.56, -0.3, 0.35); bar(0.6, 0, 0.62, 0.45, -0.3); bar(0.5, 0, 0.5, 0.15, 0.8);
  const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 6), tm); hb.rotation.z = Math.PI / 2; hb.position.set(0, 0.95, 0.5); g.add(hb);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.28), tm); seat.position.set(0, 0.86, -0.32); g.add(seat); g.userData.w = [w1, w2]; return g; }
function scootMesh(col) { const g = new THREE.Group(), fm = new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.5 }), tm = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.8 });
  const w1 = wheel(tm, 0.11), w2 = wheel(tm, 0.11); w1.rotation.y = w2.rotation.y = Math.PI / 2; w1.position.set(0, 0.11, 0.42); w2.position.set(0, 0.11, -0.42); g.add(w1, w2);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.75), fm); deck.position.set(0, 0.15, -0.02); g.add(deck);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 6), fm); stem.position.set(0, 0.62, 0.4); stem.rotation.x = -0.12; g.add(stem);
  const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.45, 6), tm); hb.rotation.z = Math.PI / 2; hb.position.set(0, 1.08, 0.46); g.add(hb); g.userData.w = [w1, w2]; return g; }

export class Ride495 {
  constructor(G) {
    this.G = G; this.list = []; this.riding = null; this.g = new THREE.Group(); this.g.name = 'bikes495'; G.scene.add(this.g);
    const spots = []; let k = 0; for (let z = RIDE.z0; z <= RIDE.z1; z += RIDE.step) spots.push([RIDE.x, z]); for (const e of RIDE.extra) spots.push(e);
    const bad = (x, z) => !walkable(x, z) || isRoad(x, z) || surfaceY(x, z) < 0 || BOXES.some(b => x > b.x0 - 1.2 && x < b.x1 + 1.2 && z > b.z0 - 1.2 && z < b.z1 + 1.2);
    for (let [x, z] of spots) { if (bad(x, z)) { const alt = [0, 1, 2, 3, 4, 5, 6, 7, 8, -1, -2, -3, 9, 10, 11, 12].map(d => [x + d * 1.5, z]).find(([a, b]) => !bad(a, b)); if (!alt) continue; x = alt[0]; }
      const type = k % 3 === 2 ? 'scoot' : 'bike', cols = RIDE[type], m = type === 'bike' ? bikeMesh(cols[k % cols.length]) : scootMesh(cols[k % cols.length]); k++;
      const r = { type, spec: SPEC[type], x, z, h: Math.PI, v: 0, m, home: [x, z] }; m.position.set(x, surfaceY(x, z), z); m.rotation.y = r.h; this.g.add(m); this.list.push(r); }
    const hud = document.getElementById('hud') || document.body;
    const card = this.card = el('div'); card.id = 'ride495Card'; card.hidden = true; Object.assign(card.style, { position: 'absolute', left: '50%', bottom: 'calc(env(safe-area-inset-bottom,0px) + 120px)', transform: 'translateX(-50%)', background: 'rgba(10,30,40,.82)', color: '#fff', padding: '8px 12px', borderRadius: '14px', font: '600 15px system-ui,sans-serif', pointerEvents: 'auto' });
    const btn = this.btn = el('button'); btn.id = 'ride495Btn'; btn.hidden = true; Object.assign(btn.style, { position: 'absolute', right: '12px', bottom: 'calc(env(safe-area-inset-bottom,0px) + 200px)', padding: '10px 14px', borderRadius: '14px', border: '0', background: '#ff7f6e', color: '#fff', font: '800 15px system-ui,sans-serif', pointerEvents: 'auto', zIndex: 6 });
    hud.append(card, btn); for (const e of [card, btn]) e.addEventListener('pointerdown', ev => ev.stopPropagation());
    card.addEventListener('click', e => { if (e.target.closest('button')) { e.stopPropagation(); this.act(); } }); btn.addEventListener('click', e => { e.stopPropagation(); this.dismount(); });
  }
  spawn(x, z, h, type) { const cols = RIDE[type] || RIDE.bike, m = type === 'scoot' ? scootMesh(cols[0]) : bikeMesh(cols[0]); const r = { type: type === 'scoot' ? 'scoot' : 'bike', spec: SPEC[type === 'scoot' ? 'scoot' : 'bike'], x, z, h, v: 0, m, home: [x, z], rent: true }; m.position.set(x, surfaceY(x, z), z); m.rotation.y = h; this.g.add(m); this.list.push(r); if (this.list.filter(q => q.rent).length > 4) { const o = this.list.find(q => q.rent && q !== r && q !== this.riding); if (o) { this.g.remove(o.m); this.list.splice(this.list.indexOf(o), 1); } } return r; }
  near() { const p = this.G.player; if (!p || p.vehicle || this.riding) return null; let best = null, bd = 2.2; for (const r of this.list) { const d = Math.hypot(r.x - p.x, r.z - p.z); if (d < bd) { bd = d; best = r; } } return best; }
  mount(r) { const G = this.G, p = G.player; if (!r || p.vehicle || this.riding) return false; this.riding = r; r.v = 0; p.x = r.x; p.z = r.z; p.h = r.h; G.camYaw = r.h; this.btn.textContent = '⬇️ Descer' + (G.touch ? '' : ' (E)'); this.btn.hidden = false; this.card.hidden = true; this._exp = [p.x, p.z];
    G.ui && G.ui.toast && G.ui.toast(r.spec.icon + ' ' + r.spec.name + ': frente acelera, lados viram · Descer quando quiser', 2200); return true; }
  dismount() { const r = this.riding; if (!r) return false; const G = this.G, p = G.player; this.riding = null; this.btn.hidden = true; r.v = 0; const sx = Math.cos(r.h) * 0.9, sz = -Math.sin(r.h) * 0.9; p.x = r.x + sx; p.z = r.z + sz; p.y = surfaceY(p.x, p.z); if (G.hero) { G.hero.g.position.set(p.x, p.y, p.z); } return true; }
  act() { if (this.riding) return this.dismount(); const r = this.near(); if (r) return this.mount(r); return false; }
  drive(dt, mx, my) {
    const r = this.riding; if (!r) return false; const G = this.G, p = G.player, hero = G.hero;
    if (p.vehicle || (this._exp && Math.hypot(p.x - this._exp[0], p.z - this._exp[1]) > 3)) { this.riding = null; this.btn.hidden = true; return false; } // teleporte/carro: larga
    const S = r.spec, thr = Math.max(-0.4, Math.min(1, my)); r.v += (thr > 0.05 ? thr * S.acc : thr < -0.05 ? thr * S.acc * 2 : -1.2 * Math.sign(r.v)) * dt; if (Math.abs(r.v) < 0.05 && Math.abs(thr) < 0.05) r.v = 0; r.v = Math.max(-1.5, Math.min(S.vmax, r.v));
    r.h -= mx * dt * (1.2 + Math.min(1, Math.abs(r.v) / 3) * 0.8) * (r.v < 0 ? -1 : 1);
    const pos = { x: r.x + Math.sin(r.h) * r.v * dt, z: r.z + Math.cos(r.h) * r.v * dt }; if (walkable(pos.x, pos.z)) { const hit = collide(pos, S.r); if (hit) r.v *= 0.5; r.x = pos.x; r.z = pos.z; } else r.v = 0;
    const y = surfaceY(r.x, r.z); r.m.position.set(r.x, y, r.z); r.m.rotation.y = r.h; r.m.rotation.z = -mx * Math.min(1, Math.abs(r.v) / 4) * 0.18; for (const w of r.m.userData.w) w.rotation.x += r.v * dt / 0.3;
    p.x = r.x; p.z = r.z; p.y = y; p.h = r.h; p.vx = Math.sin(r.h) * r.v; p.vz = Math.cos(r.h) * r.v; this._exp = [p.x, p.z];
    if (Math.abs(r.v) > 1) { let d = r.h - G.camYaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; G.camYaw += d * Math.min(1, dt * 2.5); } // câmera vai para trás de quem pedala
    if (hero) { hero.g.position.set(p.x, y + S.seatY, p.z); hero.g.rotation.y = p.h; hero.pose(r.type === 'bike' ? 'drive' : 'idle', 0, dt); }
    G.engine = null; G.skid = 0; return true;
  }
  update(dt, t, camera) {
    const near = this.near(), c = this.card; const key = near ? near.type + (this.G.touch ? 't' : 'k') : '';
    if (c._k !== key) { c._k = key; c.replaceChildren(); if (near) { c.append(el('span', near.spec.icon + ' ' + near.spec.name + '  ')); const b = el('button', (near.type === 'bike' ? 'Pedalar' : 'Andar') + (this.G.touch ? '' : ' (E)')); Object.assign(b.style, { padding: '6px 12px', borderRadius: '10px', border: '0', background: '#2ab3b8', color: '#fff', font: '800 15px system-ui,sans-serif' }); c.append(b); } c.hidden = !near; }
    const cx = camera.position.x, cz = camera.position.z; for (const r of this.list) r.m.visible = Math.abs(r.x - cx) + Math.abs(r.z - cz) < 260;
  }
}
