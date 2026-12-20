// t538: passagem livre POR BAIXO das pontes altas da praia que levam às quadras (Ilha dos Esportes, Ilha das Palmeiras & Tênis,
// Ilha da Marina & Praças). Carros já passam onde o vão é alto (underBridgeY/carUnder); aqui o avatar a pé, as bicicletas/patinetes
// e o Big Truck também passam por baixo sem travar e sem serem puxados para o tabuleiro. Quem está EM CIMA da ponte continua em cima.
// Carregado depois do Play via t483 (0 KB inicial).
import { PIERS, onPier, WATER_Y } from './world.js';

const SAND = (x) => (x > 330 ? -(x - 330) * 0.011 : 0);
const FLOOR = WATER_Y - 0.72;
const CAR_CLEAR = 2.75, FOOT_CLEAR = 2.15;
const topY = (p, x) => (p.ramp ? p.ramp[1] + (p.ramp[3] - p.ramp[1]) * Math.max(0, Math.min(1, (x - p.ramp[0]) / (p.ramp[2] - p.ramp[0]))) : p.y !== undefined ? p.y : 0.3);

export class Ponte538 {
  constructor(G) {
    this.G = G; this.spans = []; this.keys = new Set(); this.touchMove = false; this.under = false; this.jumping = false;
    this.prev = null; this.stats = { footPushes: 0, footKept: 0, bikeKept: 0, truckKept: 0 };
    // trechos de ponte alta das quadras: estreitos (largura < 6 m), com rampa/vão alto, na praia (x > 355)
    for (const p of PIERS) {
      if (!(p.x0 > 355 && p.x1 < 490 && p.z1 - p.z0 < 6)) continue;
      if (!(p.ramp || p.over || p.stair)) continue;
      p.carUnder = true; // carros/SUVs/motos passam por baixo onde a altura livre >= 2,75 m
      this.spans.push(p);
    }
    const kd = (e) => this.keys.add(e.code), ku = (e) => this.keys.delete(e.code);
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    window.addEventListener('blur', () => this.keys.clear());
    const st = document.getElementById('stick');
    if (st) {
      st.addEventListener('pointerdown', () => { this.touchMove = true; });
      window.addEventListener('pointerup', () => { this.touchMove = false; });
      window.addEventListener('pointercancel', () => { this.touchMove = false; });
    }
    G.ponte538 = this;
  }

  // altura do chão embaixo, se (x,z) está sob um trecho com altura livre >= need; senão null
  underAt(x, z, need) {
    const p = onPier(x, z); if (!p || !this.spans.includes(p)) return null;
    const s = SAND(x); if (s < FLOOR) return null;
    return topY(p, x) - 0.45 - s >= need ? s : null;
  }

  _moving(p) {
    const k = this.keys;
    if (k.has('KeyW') || k.has('KeyS') || k.has('KeyA') || k.has('KeyD') || k.has('ArrowUp') || k.has('ArrowDown') || k.has('ArrowLeft') || k.has('ArrowRight')) return true;
    if (this.touchMove) return true;
    return Math.hypot(p.vx || 0, p.vz || 0) > 0.3;
  }

  _foot(dt) {
    const G = this.G, p = G.player;
    if (!p || p.vehicle || G.powers && (G.powers.fly || G.powers.lev) || G.jet && G.jet.on) { this.under = false; this.prev = null; return; }
    const s = SAND(p.x), low = p.y < s + 1.1;
    const here = this.underAt(p.x, p.z, FOOT_CLEAR);
    if (here != null && (this.under || low)) {
      // está embaixo: não deixa a física subir o avatar para o tabuleiro
      this.under = true;
      if (!p.grounded && p.vy > 0.1) this.jumping = true;
      if (this.jumping) { if (p.grounded) this.jumping = false; }
      else if (p.y > here + 0.05) { p.y = here; p.vy = 0; this.stats.footKept++; }
    } else if (here == null) this.under = false;

    // travado na borda: o degrau até o tabuleiro (> 1 m) bloqueia; se há vão livre adiante e o jogador quer andar, atravessa por baixo
    const pv = this.prev;
    if (pv && this._moving(p) && (this.under || p.y < s + 1.1)) {
      const mvx = p.x - pv.x, mvz = p.z - pv.z, moved = Math.hypot(mvx, mvz);
      let dx = 0, dz = 0;
      if (moved > 0.002) { dx = mvx / moved; dz = mvz / moved; }
      else { dx = Math.sin(p.h); dz = Math.cos(p.h); }
      // t538: dentro do vão o degrau do tabuleiro bloqueia tryMove todo quadro (vx/vz zerados); empurra na velocidade de caminhada real
      const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || !!G.sprintOn;
      const sp = Math.max(Math.hypot(p.vx || 0, p.vz || 0), sprint ? 7.4 : 4.2);
      const stepLen = Math.min(0.42, sp * dt);
      if (moved < stepLen * 0.35) {
        // entrando: há vão livre logo adiante; saindo (já embaixo): segue em frente até sair do vão
        let go = this.under && here != null;
        for (const L of [0.3, 0.6, 1.2, 1.8]) {
          const ax = p.x + dx * L, az = p.z + dz * L;
          if (this.underAt(ax, az, FOOT_CLEAR) != null) go = true;
        }
        if (go) {
            const nx = p.x + dx * stepLen, nz = p.z + dz * stepLen;
            const u = this.underAt(nx, nz, FOOT_CLEAR);
            const pos = { x: nx, z: nz };
            p.x = nx; p.z = nz; this.under = u != null || this.under;
            if (u != null) p.y = u;
            this.stats.footPushes++;
        }
      }
    }
    if (this.under && G.hero && G.hero.g) G.hero.g.position.y = p.y + (p._sl || 0) * 0.7;
    this.prev = { x: p.x, z: p.z };
  }

  _bikes() {
    const B = this.G.bikes536; if (!B) return;
    const list = [];
    if (B.active) list.push(B.active);
    if (Array.isArray(B.vehicles)) for (const v of B.vehicles) if (v && v !== B.active) list.push(v);
    for (const v of list) {
      if (!v || !Number.isFinite(v.x) || !Number.isFinite(v.y)) continue;
      // altura no fim do quadro anterior (depois desta correção): diz se a bike vinha por baixo
      const prevY = Number.isFinite(v._p538PrevY) ? v._p538PrevY : v.y;
      const u = this.underAt(v.x, v.z, FOOT_CLEAR);
      if (u == null) { v._p538Under = false; v._p538PrevY = v.y; continue; }
      const jumping = v.grounded === false && v.vy > 0.5;
      const fromBelow = v._p538Under || prevY < u + 1.1 || v.y < u + 1.1;
      if (fromBelow && !jumping) {
        v._p538Under = true;
        if (v.y > u + 0.05) { v.y = u; v.vy = 0; v.grounded = true; this.stats.bikeKept++; }
        if (v.parts && v.parts.group && Math.abs(v.parts.group.position.y - v.y) > 0.01) v.parts.group.position.y = v.y;
      } else if (!fromBelow) v._p538Under = false;
      v._p538PrevY = v.y;
    }
  }

  _truck() {
    const M = this.G.monster530 || (this.G.nov && this.G.nov.get && this.G.nov.get('monster530'));
    const tr = M && M.activeTruck; if (!tr || !Number.isFinite(tr.y)) { this._trUnder = false; this._trPrevY = null; return; }
    const prevY = Number.isFinite(this._trPrevY) ? this._trPrevY : tr.y;
    const u = this.underAt(tr.x, tr.z, CAR_CLEAR);
    if (u == null) { this._trUnder = false; this._trPrevY = tr.y; return; }
    const fromBelow = this._trUnder || prevY < u + 1.3 || tr.y < u + 1.3;
    const jumping = tr.airborne && tr.vy > 0.5 && prevY > u + 0.3;
    if (fromBelow && !jumping) {
      this._trUnder = true;
      if (tr.y > u + 0.05) { tr.y = u; tr.vy = 0; tr.airborne = false; this.stats.truckKept++; if (tr.root) tr.root.position.y = u; }
    } else if (!fromBelow) this._trUnder = false;
    this._trPrevY = tr.y;
  }

  update(dt) {
    dt = Math.min(dt || 0.016, 0.05);
    try { this._foot(dt); } catch (e) { /* segue */ }
    try { this._bikes(); } catch (e) { /* segue */ }
    try { this._truck(); } catch (e) { /* segue */ }
  }
}
