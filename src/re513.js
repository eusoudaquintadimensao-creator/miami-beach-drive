// t513: botão discreto de reposicionar/destravar carro na pista (sem perder progresso na corrida)
// Funciona em todas as corridas (Festival corridas508, Autódromo G.race, racha de rua G.street,
// Ponte do Mar G.ponte, regata G.boatRace, mar G.mar, jet ski G.jetRace e corridas de missão)
// e também no modo livre (rua/água livre mais próxima). Carregado em lazy-load por src/t483.js.
import { collide, roadAt, drivable, boatable, groundY, surfaceY, walkable } from './world.js';
import { DriveUI } from './driveui.js';

const TRANSIENT = new Set(['toast', 'big', 'note', 'prompt', 'say', 'talk', 'radioSub', 'bfPop', 'turnCue']);
const $ = (id) => document.getElementById(id);
const nov = (G) => (G.nov || (window.MBD && window.MBD.nov ? window.MBD.nov() : null));
function festival(G) { try { const n = nov(G); return n && n.get ? n.get('corridas') : null; } catch (e) { return null; } }

// Projeta (x, z) no segmento (ax, az) -> (bx, bz), retornando ponto clamped em [tMin, tMax] e ângulo apontando para B
function projectSeg(x, z, ax, az, bx, bz, tMin = 0.05, tMax = 0.85) {
  const dx = bx - ax, dz = bz - az;
  const len2 = dx * dx + dz * dz || 1;
  let t = ((x - ax) * dx + (z - az) * dz) / len2;
  t = Math.max(tMin, Math.min(tMax, t));
  return { x: ax + dx * t, z: az + dz * t, h: Math.atan2(dx, dz), t };
}

// Verifica se um carro colocado em (x, z, h) está livre de colisões com caixas/obstáculos e em terreno dirigível
function isPoseClear(x, z, h, v) {
  const boat = !!(v && v.spec && v.spec.boat);
  const r = (v && v.r) ? v.r + 0.35 : 1.35;
  const o = (v && v.spec && v.spec.len ? v.spec.len : 4.2) * 0.27;
  const fx = Math.sin(h), fz = Math.cos(h);
  const gy = boat ? 0 : Math.max(0, groundY(x, z));
  if (boat) {
    if (!boatable(x, z)) return false;
  } else {
    if (!drivable(x, z) && !walkable(x, z)) return false;
  }
  const pts = [[x, z], [x + fx * o, z + fz * o], [x - fx * o, z - fz * o]];
  for (const [px, pz] of pts) {
    if (collide({ x: px, z: pz }, r, boat, gy + 0.35)) return false;
  }
  return true;
}

// Encontra ponto livre perto de (x, z) alinhado com heading h (testa centro, recuo ao longo do eixo e pequenos desvios laterais)
function findClearNear(x, z, h, v) {
  if (isPoseClear(x, z, h, v)) return { x, z, h };
  const fx = Math.sin(h), fz = Math.cos(h);
  const rx = -fz, rz = fx;
  const tries = [
    [0, -4], [0, -8], [0, 4], [-3, 0], [3, 0], [-3, -4], [3, -4],
    [0, -12], [-5, -6], [5, -6], [-6, 0], [6, 0], [0, -16], [0, 8],
  ];
  for (const [lat, lon] of tries) {
    const nx = x + rx * lat + fx * lon;
    const nz = z + rz * lat + fz * lon;
    if (isPoseClear(nx, nz, h, v)) return { x: nx, z: nz, h };
  }
  // busca radial mais ampla se necessário
  for (const rad of [4, 8, 12, 18, 26]) {
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const nx = x + Math.sin(a) * rad, nz = z + Math.cos(a) * rad;
      if (isPoseClear(nx, nz, h, v)) return { x: nx, z: nz, h };
    }
  }
  return { x, z, h };
}

function clearVehicleMotion(G, v, x, z, h) {
  v.place(x, z, h);
  v.vx = 0; v.vz = 0; v.vf = 0;
  v.steer = 0; v.yawV = 0;
  v.roll = 0; v.pitch = 0; v.rv = 0; v.pv = 0;
  v.drifting = false; v.swD = false; v.drift = 0; v.recover = 1; v.recSlow = false;
  v.hitT = 0; v.brakeOn = false; v.airVy = null;
  if (G.player) {
    G.player.x = v.x; G.player.z = v.z; G.player.y = v.y; G.player.h = v.h;
    G.player.vx = 0; G.player.vz = 0;
  }
  G.camYaw = h;
  if (G.snapCam) G.snapCam();
  // limpa estado preso de freio/ré no DriveUI
  try {
    DriveUI.hardBrake = false;
    DriveUI.reverse = false;
    DriveUI.brakeReverse = false;
    DriveUI._brDown = false;
    if (DriveUI._setBrVisual) DriveUI._setBrVisual('idle');
    const rv = $('drvRev'); if (rv) rv.classList.remove('on');
  } catch (e) { }
}

function bestRoadPose(v) {
  const rd = roadAt(v.x, v.z);
  const sg = rd && rd.seg;
  if (!sg) return findClearNear(v.x, v.z, v.h, v);
  const zA = sg.zA;
  const lo = Math.min(zA ? sg.a.z : sg.a.x, zA ? sg.b.z : sg.b.x);
  const hi = Math.max(zA ? sg.a.z : sg.a.x, zA ? sg.b.z : sg.b.x);
  const t = Math.max(lo + 6, Math.min(hi - 6, zA ? v.z : v.x));
  const fx0 = Math.sin(v.h), fz0 = Math.cos(v.h);
  const sgn = (zA ? fz0 : fx0) >= 0 ? 1 : -1;
  const fx = zA ? 0 : sgn, fz = zA ? sgn : 0;
  const h = Math.atan2(fx, fz);
  const lane = Math.min(sg.w * 0.42, 3.2);
  const cx = zA ? sg.a.x : t, cz = zA ? t : sg.a.z;
  return findClearNear(cx - fz * lane, cz + fx * lane, h, v);
}

const CSS = '' +
  '#re513{position:absolute;z-index:46;pointer-events:auto;display:block}' +
  '#re513[hidden]{display:none!important}' +
  '#re513Btn{height:36px;min-width:46px;padding:0 9px;border-radius:999px;border:1px solid rgba(255,255,255,.42);background:rgba(10,16,28,.58);color:#fff;font:800 14px system-ui,sans-serif;display:flex;align-items:center;justify-content:center;gap:2px;cursor:pointer;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);box-shadow:0 2px 8px rgba(0,0,0,.35);opacity:.86}' +
  '#re513Btn:hover,#re513Btn:active{opacity:1;background:rgba(20,136,108,.88);border-color:rgba(130,255,220,.8)}';

export class Re513 {
  constructor(G) {
    this.G = G;
    this._sig = '';
    this._cur = null;
    this.count = 0;
    this.lastResult = null;

    const st = document.createElement('style'); st.id = 're513Css'; st.textContent = CSS; document.head.appendChild(st);
    const root = this.root = document.createElement('div'); root.id = 're513'; root.hidden = true;
    const b = this.btn = document.createElement('button'); b.id = 're513Btn'; b.type = 'button';
    b.title = 'Reposicionar / destravar carro na pista (tecla R)';
    b.setAttribute('aria-label', 'Reposicionar carro na pista');
    b.textContent = '🚗↺';
    root.appendChild(b);
    ($('hud') || document.body).appendChild(root);

    root.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    root.addEventListener('touchstart', (ev) => ev.stopPropagation(), { passive: true });
    b.addEventListener('click', (ev) => { ev.stopPropagation(); this.reposition(); });

    G.repositionCar = () => this.reposition();
  }

  _shouldShow() {
    const G = this.G;
    if (!G || !G.started || G.paused) return false;
    const v = G.player && G.player.vehicle;
    if (!v || v.spec && v.spec.air || v.type === 'heli' || v.type === 'plane') return false;
    if (G.bail && G.bail.mode) return false;
    if (G.onBus || G.onMetro) return false;
    if (G.race && G.race.active && G.race.state === 'menu') return false;
    return true;
  }

  reposition() {
    const G = this.G;
    if (!G || !G.started || G.paused) return false;
    const v = G.player && G.player.vehicle;
    if (!v) return false;
    if (v.spec && v.spec.air || v.type === 'heli' || v.type === 'plane') {
      if (G.ui) G.ui.toast('✈️ Pouse primeiro para reposicionar', 1400);
      return false;
    }

    let mode = 'free';
    let pose = null;

    // 1. Festival (corridas508)
    const C = festival(G);
    if (C && C.active && C.active.race && !C.active.finished) {
      mode = 'festival';
      const pts = C.active.race.pts;
      const i = Math.max(1, Math.min(pts.length - 1, C.active.cpIdx || 1));
      const prev = pts[i - 1], next = pts[i];
      const proj = projectSeg(v.x, v.z, prev[0], prev[1], next[0], next[1], 0.05, 0.82);
      pose = findClearNear(proj.x, proj.z, proj.h, v);
      clearVehicleMotion(G, v, pose.x, pose.z, pose.h);
      if (G.ui) G.ui.toast('🚗 Carro reposicionado na pista', 1400);
      this.count++;
      this.lastResult = { mode, x: pose.x, z: pose.z, h: pose.h, cpIdx: C.active.cpIdx };
      return true;
    }

    // 2. Autódromo (G.race)
    if (G.race && G.race.active && G.race.state !== 'menu') {
      mode = 'race';
      G.race.resetCar(false);
      // garante zero inclinação/velocidade/DriveUI preso
      const rc = G.race.car || v;
      rc.vx = 0; rc.vz = 0; rc.vf = 0; rc.roll = 0; rc.pitch = 0; rc.rv = 0; rc.pv = 0; rc.drifting = false; rc.yawV = 0;
      try { DriveUI.hardBrake = false; DriveUI.reverse = false; DriveUI.brakeReverse = false; DriveUI._brDown = false; if (DriveUI._setBrVisual) DriveUI._setBrVisual('idle'); } catch (e) { }
      if (G.ui) G.ui.toast('🚗 Carro reposicionado na pista', 1400);
      this.count++;
      this.lastResult = { mode, x: rc.x, z: rc.z, h: rc.h, lap: G.race.lap };
      return true;
    }

    // 3. Racha de rua (G.street)
    if (G.street && G.street.race) {
      mode = 'street';
      const S = G.street.race;
      const pts = [[S.sx, S.sz], ...S.cps];
      const k = Math.max(0, Math.min(pts.length - 2, S.k || 0));
      const proj = projectSeg(v.x, v.z, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], 0.05, 0.80);
      pose = findClearNear(proj.x, proj.z, proj.h, v);
      clearVehicleMotion(G, v, pose.x, pose.z, pose.h);
      if (G.ui) G.ui.toast('🚗 Carro reposicionado na pista', 1400);
      this.count++;
      this.lastResult = { mode, x: pose.x, z: pose.z, h: pose.h, k: S.k };
      return true;
    }

    // 4. Ponte do Mar (G.ponte)
    if (G.ponte && G.ponte.on && G.ponte.P) {
      mode = 'ponte';
      const P = G.ponte.P;
      const loc = P.locate ? P.locate(v.x, v.z, G.ponte.hint) : null;
      const s = loc ? loc.s : (G.ponte.lastS || 0);
      const pt = P.at ? P.at(s, 0) : null;
      if (pt) {
        clearVehicleMotion(G, v, pt.x, pt.z, pt.h);
        G.ponte.stuckT = 0; G.ponte.edgeT = 0;
        if (G.ui) G.ui.toast('🚗 Carro reposicionado na pista', 1400);
        this.count++;
        this.lastResult = { mode, x: pt.x, z: pt.z, h: pt.h };
        return true;
      }
    }

    // 5. Corrida de missão (G.missions)
    if (G.missions && G.missions.active && G.missions.active.type === 'corrida' && G.missions.active.race) {
      mode = 'missao';
      const M = G.missions.active;
      const pts = [M.race.start, ...(M.race.pts || [])];
      const idx = Math.max(0, Math.min(pts.length - 2, M.k || 0));
      const proj = projectSeg(v.x, v.z, pts[idx][0], pts[idx][1], pts[idx + 1][0], pts[idx + 1][1], 0.05, 0.80);
      pose = findClearNear(proj.x, proj.z, proj.h, v);
      clearVehicleMotion(G, v, pose.x, pose.z, pose.h);
      if (G.ui) G.ui.toast('🚗 Carro reposicionado na pista', 1400);
      this.count++;
      this.lastResult = { mode, x: pose.x, z: pose.z, h: pose.h };
      return true;
    }

    // 6. Embarcações (regata, mar, jet ski ou modo livre na água)
    if (v.spec && v.spec.boat) {
      mode = (G.boatRace && G.boatRace.race) ? 'boat' : (G.mar && G.mar.race) ? 'mar' : (G.jetRace && G.jetRace.race) ? 'jet' : 'water';
      pose = findClearNear(v.x, v.z, v.h, v);
      clearVehicleMotion(G, v, pose.x, pose.z, pose.h);
      if (G.ui) G.ui.toast('🚤 Embarcação reposicionada na água', 1400);
      this.count++;
      this.lastResult = { mode, x: pose.x, z: pose.z, h: pose.h };
      return true;
    }

    // 7. Modo livre terrestre
    pose = bestRoadPose(v);
    clearVehicleMotion(G, v, pose.x, pose.z, pose.h);
    if (G.ui) G.ui.toast('🚗 Carro reposicionado na pista', 1400);
    this.count++;
    this.lastResult = { mode, x: pose.x, z: pose.z, h: pose.h };
    return true;
  }

  obstacles() {
    const W = innerWidth, H = innerHeight, out = [];
    const hud = $('hud') || document.body;
    const add = (c) => { const r = c.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && !(r.width > W * 0.6 && r.height > H * 0.6)) out.push(r); };
    const scan = (el, d) => {
      for (const c of el.children) {
        if (c === this.root) continue;
        const cs = getComputedStyle(c);
        if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.08) continue;
        const r = c.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) continue;
        if (c.id === 'driveHud') { scan(c, d + 1); continue; }
        if (TRANSIENT.has(c.id) || (c.classList && c.classList.contains('solNote'))) continue;
        const full = r.width > W * 0.6 && r.height > H * 0.6;
        if (!full) out.push(r);
        if (d < 3) scan(c, d + 1);
      }
    };
    scan(hud, 0);
    for (const c of document.body.children) {
      if (c === hud || c.tagName === 'CANVAS' || c.tagName === 'SCRIPT' || c.tagName === 'STYLE' || (c.classList && c.classList.contains('solNote'))) continue;
      const cs = getComputedStyle(c); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.08) continue;
      add(c);
    }
    return out;
  }

  place() {
    const W = innerWidth, H = innerHeight;
    const bw = this.btn.offsetWidth || 46, bh = this.btn.offsetHeight || 36;
    const obs = this.obstacles();
    const hit = (a, o, pad) => a.left < o.right + pad && a.right > o.left - pad && a.top < o.bottom + pad && a.bottom > o.top - pad;

    const tops = new Set([8, 12]);
    const rights = new Set([8]);
    // se #rm512Btn está visível, tenta logo ao lado esquerdo dele na mesma linha primeiro
    const rmBtn = $('rm512Btn');
    const rmRoot = $('rm512');
    if (rmRoot && !rmRoot.hidden && rmBtn) {
      const rr = rmBtn.getBoundingClientRect();
      if (rr.width > 0 && rr.height > 0) {
        tops.add(Math.round(rr.top));
        rights.add(Math.round(W - rr.left + 6));
      }
    }
    for (const o of obs) {
      tops.add(Math.round(o.bottom + 6));
      tops.add(Math.round(o.top));
      rights.add(Math.round(W - o.left + 6));
    }
    const T = [...tops].filter(t => t >= 4 && t <= H * 0.42 - bh).sort((a, b) => a - b);
    const Rr = [...rights].filter(r => r >= 4 && r < W * 0.50).sort((a, b) => a - b);

    let best = null;
    // prioridade 1: alinhado ao lado esquerdo do #rm512Btn se estiver visível
    if (rmRoot && !rmRoot.hidden && rmBtn) {
      const rr = rmBtn.getBoundingClientRect();
      if (rr.width > 0) {
        const rt = Math.round(W - rr.left + 6), tp = Math.round(rr.top);
        const left = W - rt - bw;
        const box = { left, right: left + bw, top: tp, bottom: tp + bh };
        if (left >= W * 0.45 && tp >= 4 && tp + bh <= H * 0.42 && !obs.some(o => hit(box, o, 4))) {
          best = { rt, tp };
        }
      }
    }
    if (!best) {
      for (const rt of Rr) {
        for (const tp of T) {
          const left = W - rt - bw;
          if (left < W * 0.45) continue;
          const box = { left, right: left + bw, top: tp, bottom: tp + bh };
          if (obs.some(o => hit(box, o, 4))) continue;
          best = { rt, tp };
          break;
        }
        if (best) break;
      }
    }
    best = best || { rt: 8, tp: 8 };
    // histerese para evitar saltos
    if (this._cur && this._cur.W === W && this._cur.H === H) {
      const left = W - this._cur.rt - bw, tp = this._cur.tp;
      const box = { left, right: left + bw, top: tp, bottom: tp + bh };
      if (left >= W * 0.45 && tp >= 4 && tp <= H * 0.42 - bh && !obs.some(o => hit(box, o, 4))) {
        best = { rt: this._cur.rt, tp };
      }
    }
    this._cur = { rt: best.rt, tp: best.tp, W, H };
    const sig = best.rt + ',' + best.tp + ',' + W + 'x' + H;
    if (sig !== this._sig) {
      this._sig = sig;
      this.root.style.right = 'calc(env(safe-area-inset-right,0px) + ' + best.rt + 'px)';
      this.root.style.top = 'calc(env(safe-area-inset-top,0px) + ' + best.tp + 'px)';
    }
  }

  update() {
    const show = this._shouldShow();
    if (this.root.hidden === show) {
      this.root.hidden = !show;
      this._sig = '';
      this._cur = null;
    }
    if (show) this.place();
  }

  info() {
    const r = this.btn.getBoundingClientRect();
    return {
      visible: !this.root.hidden,
      count: this.count,
      lastResult: this.lastResult,
      rect: { left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) },
    };
  }
}
