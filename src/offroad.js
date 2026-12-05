// t476: fora de estrada da praia — jipes e picapes elevadas (modelos originais, sem marcas; geometria própria em vehicles.js)
// alguns estacionados no bolsão da orla (dá para entrar e dirigir), dois passeando devagar na areia firme perto do mar.
// Os que passeiam param sempre que alguém (você, corredores, crianças) está à frente — passeio tranquilo, sem pressa.
import * as THREE from 'three';
import { Vehicle } from './vehicles.js';
import { groundY, HOOKS } from './world.js';
import { partGeos } from './people.js';

export const OFFROAD = {
  parked: [ // bolsão 4x4 na areia, junto à calçada da orla (área reservada em BEACH.keep, sem guarda-sóis)
    { type: 'jipe', x: 331.5, z: 151, h: Math.PI / 2, col: 0xf2b134 },
    { type: 'trilha', x: 331.8, z: 158.5, h: Math.PI / 2, col: 0x3d5a80 },
    { type: 'jipe', x: 331.5, z: 166, h: Math.PI / 2, col: 0x2e7d5b },
    { type: 'trilha', x: 331.8, z: 173.5, h: Math.PI / 2, col: 0xf2f2f7 },
  ],
  lane: { xa: 384.5, xb: 385.9, z0: -540, z1: 540, bend: 9 }, // volta alongada na beira d'água (areia molhada / 2-5 cm de água): longe das crianças, corredores e banhistas
  cruise: [{ type: 'trilha', col: 0xb23a48, s: 0.1 }, { type: 'jipe', col: 0xd8442b, s: 0.58 }],
  speed: 4.2, // ~15 km/h
  glow: null, // tema neon: cor do neon sob a carroceria por veículo (null = sem)
};
const L = OFFROAD.lane, R = (L.xb - L.xa) / 2, XC = (L.xa + L.xb) / 2, STR = L.z1 - L.z0, CURVE = Math.PI * Math.hypot(R, L.bend) * 0.75, LOOP = 2 * STR + 2 * CURVE;
// posição e direção ao longo da volta (s em metros)
export function lanePos(s) {
  s = ((s % LOOP) + LOOP) % LOOP;
  if (s < STR) return { x: L.xb, z: L.z0 + s, h: 0 };
  s -= STR; if (s < CURVE) { const a = s / CURVE * Math.PI; return { x: XC + Math.cos(a) * R, z: L.z1 + Math.sin(a) * L.bend, h: Math.atan2(-Math.sin(a) * R, Math.cos(a) * L.bend) }; }
  s -= CURVE; if (s < STR) return { x: L.xa, z: L.z1 - s, h: Math.PI };
  s -= STR; const a = s / CURVE * Math.PI; return { x: XC - Math.cos(a) * R, z: L.z0 - Math.sin(a) * L.bend, h: Math.atan2(Math.sin(a) * R, -Math.cos(a) * L.bend) };
}

let DRV = null;
function driver(col) { // motorista simples (tronco, cabeça, cabelo) visível pelo para-brisa
  if (!DRV) { const P = partGeos(); DRV = { P, skin: new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.6, vertexColors: true }), hair: new THREE.MeshStandardMaterial({ color: 0x1a1110, roughness: 0.8, vertexColors: true }) }; }
  const g = new THREE.Group(); const sh = new THREE.MeshStandardMaterial({ color: col, roughness: 0.75, vertexColors: true });
  g.add(new THREE.Mesh(DRV.P.torso, sh), new THREE.Mesh(DRV.P.head, DRV.skin), new THREE.Mesh(DRV.P.hair, DRV.hair));
  return g;
}
// tema neon (Neon Distrito): faixas luminosas sob as portas, no para-choque e na grade — visual futurista
function neonKit(v, col) {
  const P = v.spec, w = P.w, L = P.len, y = P.wr * 2 - 0.12; const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col), toneMapped: false });
  const add = (sx, sy, sz, x, yy, z) => { const me = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); me.position.set(x, yy, z); v.body.add(me); };
  add(0.05, 0.05, L * 0.62, -w / 2 - 0.02, y, -0.1); add(0.05, 0.05, L * 0.62, w / 2 + 0.02, y, -0.1); add(w * 0.8, 0.05, 0.05, 0, y + 0.2, L / 2 - 0.02); add(w * 0.7, 0.04, 0.04, 0, y + 0.55, -L / 2 + 0.03);
  v.neonMat = m; return m;
}

export class Offroad {
  constructor(G) {
    this.G = G; this.parked = []; this.cruisers = [];
    for (const p of OFFROAD.parked) { const v = new Vehicle(p.type, G.scene, G.Q, p.col); v.place(p.x, p.z, p.h); v.parked = true; v.offroadSpot = true; if (OFFROAD.glow) neonKit(v, OFFROAD.glow[this.parked.length % OFFROAD.glow.length]); G.vehicles.push(v); this.parked.push(v); }
    for (const c of OFFROAD.cruise) {
      const v = new Vehicle(c.type, G.scene, G.Q, c.col); Object.assign(v, { npc: true, noEnter: true, cruiser: true, s: c.s * LOOP, spd: 0 });
      const d = driver(c.type === 'jipe' ? 0x2ec4b6 : 0xffd166); const st = v.spec.seat; d.position.set(st[0], st[1] - 0.15, st[2]); v.body.add(d);
      if (OFFROAD.glow) neonKit(v, OFFROAD.glow[(this.cruisers.length + 2) % OFFROAD.glow.length]); const p = lanePos(v.s); v.place(p.x, p.z, p.h); G.vehicles.push(v); this.cruisers.push(v);
    }
    HOOKS.map.push((g, X, Z) => { g.font = '15px sans-serif'; g.textAlign = 'center'; g.fillText('🛻', X(331.5), Z(162) + 5); });
  }
  // alguém à frente? (jogador, corredores/crianças da praia, o outro passeio)
  blocked(v, fx, fz) {
    const G = this.G, P = G.player; const look = (x, z, ahead, side) => { const dx = x - v.x, dz = z - v.z, a = dx * fx + dz * fz, l = Math.abs(dx * fz - dz * fx); return a > 0 && a < ahead && l < side; };
    if (P && look(P.x, P.z, 11, 3.4)) return true;
    const pv = P && P.vehicle; if (pv && look(pv.x, pv.z, 14, 4)) return true;
    const B = G.beach; if (B && B.figs) for (const f of B.figs) { if (f.hidden || (f.kind !== 'jog' && f.kind !== 'kid' && f.kind !== 'swim')) continue; if (look(f.x, f.z, 9, 2.4)) return true; }
    for (const o of this.cruisers) if (o !== v && look(o.x, o.z, 12, 2.6)) return true;
    return false;
  }
  update(dt, t, camera) {
    if (!dt) return; const cx = camera.position.x, cz = camera.position.z;
    for (const v of this.cruisers) {
      if (v.driver) continue;
      const far = Math.hypot(v.x - cx, v.z - cz) > 320; const [fx, fz] = [Math.sin(v.h), Math.cos(v.h)];
      const want = !far && this.blocked(v, fx, fz) ? 0 : OFFROAD.speed; v.spd += Math.max(-6 * dt, Math.min(2 * dt, want - v.spd));
      v.s += v.spd * dt; const p = lanePos(v.s);
      let dh = p.h - v.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      v.x = p.x; v.z = p.z; v.h += dh * Math.min(1, dt * 6); v.vf = v.spd; v.vx = fx * v.spd; v.vz = fz * v.spd;
      if (far) continue; // longe da câmera: só anda (sem malha a atualizar)
      v.y = groundY(v.x, v.z); // rodas no chão (na beira d'água a lâmina tem poucos cm) v.spin += v.spd * dt / v.spec.wr; v.steer = Math.max(-1, Math.min(1, dh * 4));
      v.pitch = Math.sin(t * 2.3 + v.s * 0.4) * 0.012; v.roll = Math.sin(t * 1.7 + v.s * 0.3) * 0.015; v.bob = Math.sin(t * 5 + v.s) * 0.012; v.sync(dt);
    }
  }
}
