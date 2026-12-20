
// t512: controle discreto de corrida — UM botão compacto no lado direito superior que abre o menu
// "🔄 Reiniciar corrida" / "✕ Desistir da corrida". Vale para TODAS as corridas: Festival (corridas508),
// autódromo (G.race), racha de rua (G.street), Ponte do Mar (G.ponte), regata (G.boatRace),
// corrida no mar (G.mar), corrida de jet ski (G.jetRace) e corridas de missão (G.missions).
// Carregado via lazy-load (src/t483.js). Posição calculada para nunca cobrir outro elemento da HUD.
import { ROUTES } from './street.js';

const TRANSIENT = new Set(['toast', 'big', 'note', 'prompt', 'say', 'talk', 'radioSub', 'bfPop', 'turnCue']);
const $ = (id) => document.getElementById(id);
const nov = (G) => (G.nov || (window.MBD && window.MBD.nov ? window.MBD.nov() : null));
function festival(G) { try { const n = nov(G); return n && n.get ? n.get('corridas') : null; } catch (e) { return null; } }

function modes(G) {
  const C = festival(G);
  return [
    { key: 'festival', on: () => !!(C && C.active), restart: () => { C.startRace(C.active.race.id); }, quit: () => C.stopRace('cancel') },
    { key: 'race', on: () => !!(G.race && G.race.active && G.race.state !== 'menu'), restart: () => { const R = G.race; $('raceQuit').hidden = true; $('raceEnd').hidden = true; G.paused = false; R.start(R.mode || 'race'); }, quit: () => { $('raceQuit').hidden = true; G.race.leave(); }, exit: () => { $('raceQuit').hidden = true; G.race.leaveCircuit(); } },
    { key: 'serp', on: () => !!(G.serp && G.serp.on), restart: () => G.serp.restart(), quit: () => G.serp.quitSession(), exit: () => G.serp.leaveCircuit() },
    { key: 'street', on: () => !!(G.street && G.street.race), restart: () => {
        const S = G.street, R = S.race, ri = R.ri, r = R.r, RT = ROUTES[ri];
        S.end(false, '🔄 Reiniciando o racha');
        const h = RT.start[2], fx = Math.sin(h), fz = Math.cos(h);
        const v = S.spawnCar(r, RT.start[0] - fz * 3.4, RT.start[1] + fx * 3.4, h);
        S.start(ri, { r, v, ri });
      }, quit: () => G.street.end(false, '🏳️ Você saiu do racha') },
    { key: 'ponte', on: () => !!(G.ponte && G.ponte.on), restart: () => { const P = G.ponte; P.end(false); P.noAuto = false; if (G.player.vehicle) P.accept(); else P.start(true); }, quit: () => G.ponte.quit() },
    { key: 'boat', on: () => !!(G.boatRace && G.boatRace.race), restart: () => reaccept(G.boatRace, 'near'), quit: () => G.boatRace.end(false, '🏳️ Você saiu da regata') },
    { key: 'mar', on: () => !!(G.mar && G.mar.race), restart: () => reaccept(G.mar, 'nearest'), quit: () => G.mar.end(false, '🏳️ Você saiu da corrida no mar') },
    { key: 'jet', on: () => !!(G.jetRace && G.jetRace.race), restart: () => reaccept(G.jetRace, 'near'), quit: () => G.jetRace.end(false, '🏳️ Você saiu da corrida de jet ski') },
    { key: 'missao', on: () => !!(G.missions && G.missions.active && G.missions.active.type === 'corrida'), restart: () => {
        const M = G.missions, race = M.active.race; const s = M.starts.find(st => st.type === 'corrida' && st.race === race);
        M.cancel('🔄 Reiniciando a corrida'); if (s) M.start(s);
      }, quit: () => G.missions.cancel('🏳️ Você saiu da corrida') },
    { key: 'raceZone', onlyExit: true, on: () => !!(G.race && !G.race.active && G.race.inside && G.race.inside()), exit: () => G.race.leaveCircuit() },
    { key: 'serpZone', onlyExit: true, on: () => !!(G.serp && !G.serp.on && G.serp.inside && G.serp.inside()), exit: () => G.serp.leaveCircuit() },
  ];
}
function reaccept(o, how) {
  o.end(false);
  const f = o[how];
  try { o[how] = how === 'nearest' ? function () { const r = f.call(o); return { r: r.r, d: 0 }; } : function () { return 0; }; o.declined = false; o.accept(); }
  finally { o[how] = f; }
}

const CSS = '' +
  '#rm512{position:absolute;z-index:46;pointer-events:auto;display:block}' +
  '#rm512[hidden]{display:none!important}' +
  '#rm512Btn{height:36px;min-width:50px;padding:0 10px;border-radius:999px;border:1px solid rgba(255,255,255,.42);background:rgba(10,16,28,.58);color:#fff;font:800 14px system-ui,sans-serif;display:flex;align-items:center;justify-content:center;gap:3px;cursor:pointer;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);box-shadow:0 2px 8px rgba(0,0,0,.35);opacity:.86}' +
  '#rm512Btn:hover,#rm512Btn[aria-expanded="true"]{opacity:1;background:rgba(10,16,28,.82)}' +
  '#rm512Btn small{font-size:11px;opacity:.85}' +
  '#rm512Menu{position:absolute;top:calc(100% + 5px);right:0;display:flex;flex-direction:column;gap:5px;padding:6px;border-radius:14px;background:rgba(10,16,28,.88);border:1px solid rgba(255,255,255,.28);box-shadow:0 6px 18px rgba(0,0,0,.45)}' +
  '#rm512Menu[hidden]{display:none!important}' +
  '#rm512Menu button{height:36px;min-width:168px;padding:0 12px;border-radius:10px;border:0;color:#fff;font:800 13px system-ui,sans-serif;text-align:left;cursor:pointer;white-space:nowrap}' +
  '#rm512Unstuck{background:rgba(22,152,118,.94)}#rm512Restart{background:rgba(38,120,214,.92)}#rm512Quit{background:rgba(200,48,62,.92)}#rm512Exit{background:rgba(214,104,24,.94)}' +
  '#rm512Medal{padding:5px 10px;border-radius:9px;background:rgba(255,255,255,.1);color:#ffd166;font:700 11.5px system-ui,sans-serif;white-space:nowrap;text-align:center}' +
  '#rm512Medal[hidden]{display:none!important}' +
  'body.rm512On #ponteQuit{display:none!important}';

export class RaceMenu512 {
  constructor(G) {
    this.G = G;
    this.modes = modes(G);
    this.open = false;
    this.cur = null;
    this._sig = '';
    const st = document.createElement('style'); st.id = 'rm512Css'; st.textContent = CSS; document.head.appendChild(st);
    const root = this.root = document.createElement('div'); root.id = 'rm512'; root.hidden = true;
    const b = this.btn = document.createElement('button'); b.id = 'rm512Btn'; b.type = 'button';
    b.title = 'Opções da corrida'; b.setAttribute('aria-label', 'Opções da corrida: reiniciar ou desistir'); b.setAttribute('aria-expanded', 'false');
    b.append(document.createTextNode('🏁 '), Object.assign(document.createElement('small'), { textContent: '▾' }));
    const menu = this.menu = document.createElement('div'); menu.id = 'rm512Menu'; menu.hidden = true; menu.setAttribute('role', 'menu');
    const bu = this.bUnstuck = document.createElement('button'); bu.id = 'rm512Unstuck'; bu.type = 'button'; bu.textContent = '🚗 Reposicionar carro';
    const br = this.bRestart = document.createElement('button'); br.id = 'rm512Restart'; br.type = 'button'; br.textContent = '🔄 Reiniciar corrida';
    const bq = this.bQuit = document.createElement('button'); bq.id = 'rm512Quit'; bq.type = 'button'; bq.textContent = '✕ Desistir da corrida';
    const be = this.bExit = document.createElement('button'); be.id = 'rm512Exit'; be.type = 'button'; be.textContent = '🚪 Sair do circuito'; be.hidden = true;
    const bm = this.bMedal = document.createElement('div'); bm.id = 'rm512Medal'; bm.hidden = true;
    menu.append(bm, bu, br, bq, be); root.append(b, menu);
    ($('hud') || document.body).appendChild(root);
    root.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    root.addEventListener('touchstart', (ev) => ev.stopPropagation(), { passive: true });
    b.addEventListener('click', (ev) => { ev.stopPropagation(); this.setOpen(!this.open); });
    bu.addEventListener('click', (ev) => { ev.stopPropagation(); this.unstuck(); });
    br.addEventListener('click', (ev) => { ev.stopPropagation(); this.restart(); });
    bq.addEventListener('click', (ev) => { ev.stopPropagation(); this.quit(); });
    be.addEventListener('click', (ev) => { ev.stopPropagation(); this.exit(); });
    this._outside = (ev) => { if (this.open && !root.contains(ev.target)) this.setOpen(false); };
    addEventListener('pointerdown', this._outside, true);
  }

  active() { for (const m of this.modes) { try { if (m.on()) return m; } catch (e) { } } return null; }

  setOpen(v) {
    this.open = !!v && !this.root.hidden;
    this.menu.hidden = !this.open;
    this.btn.setAttribute('aria-expanded', this.open ? 'true' : 'false');
    this.btn.lastChild.textContent = this.open ? '▴' : '▾';
    this._msig = '';
    if (!this.root.hidden) this.placeMenu();
  }

  unstuck() {
    this.setOpen(false);
    try {
      if (this.G.repositionCar) return this.G.repositionCar();
      if (this.G.unstuck) return this.G.unstuck();
    } catch (e) { console.warn('rm512 unstuck', e); }
    return false;
  }

  restart() {
    const m = this.active(); this.setOpen(false); if (!m) return false;
    try { m.restart(); } catch (e) { console.warn('rm512 restart', e); }
    try { if (this.G.ui && m.key !== 'festival') this.G.ui.toast('🔄 Corrida reiniciada', 1600); } catch (e) { }
    this.cur = null; this.update();
    return true;
  }

  quit() {
    const m = this.active(); this.setOpen(false); if (!m || !m.quit) return false;
    try { m.quit(); } catch (e) { console.warn('rm512 quit', e); }
    this.update();
    return true;
  }

  exit() {
    const m = this.active(); this.setOpen(false); if (!m || !m.exit) return false;
    try { m.exit(); } catch (e) { console.warn('rm512 exit', e); }
    this.update();
    return true;
  }

  syncButtons(m) {
    if (!m) return;
    const hasCar = !!(this.G.player && this.G.player.vehicle);
    this.bUnstuck.hidden = !!(m.onlyExit && !hasCar);
    this.bRestart.hidden = !m.restart;
    this.bQuit.hidden = !m.quit;
    this.bExit.hidden = !m.exit;
    if (this.bMedal) {
      if (m.key === 'festival') {
        const C = festival(this.G);
        const rid = C && C.active && C.active.race ? C.active.race.id : null;
        const pr = rid && C.progress ? C.progress[rid] : null;
        const sum = C && typeof C.getProgressSummary === 'function' ? C.getProgressSummary() : null;
        const mTxt = pr && pr.bestPos === 1 ? '🥇 Ouro' : (pr && pr.bestPos === 2 ? '🥈 Prata' : (pr && pr.bestPos === 3 ? '🥉 Bronze' : '🏁 Sem medalha'));
        const totTxt = sum ? (' · 🥇' + sum.gold + ' 🥈' + sum.silver + ' 🥉' + sum.bronze) : '';
        this.bMedal.textContent = mTxt + totTxt;
        this.bMedal.hidden = false;
      } else {
        this.bMedal.hidden = true;
      }
    }
  }

  menuH() {
    const n = [this.bUnstuck, this.bRestart, this.bQuit, this.bExit].filter(x => !x.hidden).length || 3;
    const extra = (this.bMedal && !this.bMedal.hidden) ? 32 : 0;
    return n * 36 + Math.max(0, n - 1) * 5 + 14 + extra;
  }

  update() {
    const G = this.G;
    const m = G.started ? this.active() : null;
    const key = m ? m.key : '';
    if (m) this.syncButtons(m);
    if (key !== this.cur) {
      this.cur = key;
      this.root.hidden = !m;
      document.body.classList.toggle('rm512On', !!m);
      this.setOpen(false);
      this._sig = '';
    }
    if (m) this.place();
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
        if (TRANSIENT.has(c.id)) continue; // avisos temporários não movem o botão
        const full = r.width > W * 0.6 && r.height > H * 0.6;
        if (!full) out.push(r);
        if (d < 3) scan(c, d + 1);
      }
    };
    scan(hud, 0);
    for (const c of document.body.children) {
      if (c === hud || c.tagName === 'CANVAS' || c.tagName === 'SCRIPT' || c.tagName === 'STYLE') continue;
      const cs = getComputedStyle(c); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.08) continue;
      add(c);
    }
    return out;
  }


  place() {
    const W = innerWidth, H = innerHeight;
    const bw = this.btn.offsetWidth || 52, bh = this.btn.offsetHeight || 36;
    const obs = this.obstacles();
    const hit = (a, o, pad) => a.left < o.right + pad && a.right > o.left - pad && a.top < o.bottom + pad && a.bottom > o.top - pad;
    const tops = new Set([8, 12]);
    for (const o of obs) { tops.add(Math.round(o.bottom + 6)); tops.add(Math.round(o.top)); }
    const rights = new Set([8]);
    for (const o of obs) rights.add(Math.round(W - o.left + 6));
    const T = [...tops].filter(t => t >= 4 && t <= H * 0.35 - bh).sort((a, b) => a - b);
    const Rr = [...rights].filter(r => r >= 4 && r < W * 0.42).sort((a, b) => a - b);
    let best = null, fallback = null;
    for (const rt of Rr) {
      for (const tp of T) {
        const left = W - rt - bw;
        if (left < W * 0.56) continue;
        const box = { left, right: left + bw, top: tp, bottom: tp + bh };
        if (obs.some(o => hit(box, o, 4))) continue;
        const mh = this.menuH();
        const below = { left: box.right - 186, right: box.right, top: box.bottom + 5, bottom: box.bottom + 5 + mh };
        const side = { left: box.left - 6 - 186, right: box.left - 6, top: box.top, bottom: box.top + mh };
        const fits = (!obs.some(o => hit(below, o, 4)) && below.bottom <= H - 2) || (!obs.some(o => hit(side, o, 4)) && side.left > 2);
        if (!fallback) fallback = { rt, tp };
        if (fits) { best = { rt, tp }; break; }
      }
      if (best) break;
    }
    best = best || fallback || { rt: 8, tp: 8 };
    // histerese: mantém a posição atual enquanto ela continuar livre (evita o botão ficar pulando)
    if (this._cur && this._cur.W === W && this._cur.H === H) {
      const left = W - this._cur.rt - bw, tp = this._cur.tp;
      const box = { left, right: left + bw, top: tp, bottom: tp + bh };
      if (left >= W * 0.56 && tp <= H * 0.35 - bh && !obs.some(o => hit(box, o, 4))) best = { rt: this._cur.rt, tp };
    }
    this._cur = { rt: best.rt, tp: best.tp, W, H };
    const sig = best.rt + ',' + best.tp + ',' + W + 'x' + H;
    if (sig !== this._sig) {
      this._sig = sig;
      this.root.style.right = 'calc(env(safe-area-inset-right,0px) + ' + best.rt + 'px)';
      this.root.style.top = 'calc(env(safe-area-inset-top,0px) + ' + best.tp + 'px)';
      this._msig = '';
    }
    if (this.open) this.placeMenu();
  }

  // menu logo abaixo do botão; se ali cobriria algo da HUD, procura o lugar livre mais próximo ao redor do botão
  placeMenu() {
    if (!this.open) return;
    const W = innerWidth, H = innerHeight;
    const b = this.btn.getBoundingClientRect();
    const mw = this.menu.offsetWidth || 186, mh = this.menu.offsetHeight || 134;
    const obs = this.obstacles();
    const hit = (a, o, pad) => a.left < o.right + pad && a.right > o.left - pad && a.top < o.bottom + pad && a.bottom > o.top - pad;
    const R = (left, top) => ({ left, right: left + mw, top, bottom: top + mh });
    const cands = [
      ['below', b.right - mw, b.bottom + 5],
      ['side', b.left - 6 - mw, b.top],
      ['belowL', b.left, b.bottom + 5],
      ['sideB', b.left - 6 - mw, b.bottom - mh],
      ['above', b.right - mw, b.top - 5 - mh],
    ];
    // varredura fina: à esquerda do botão e abaixo, em passos de 6 px
    for (let dy = 0; dy <= 120; dy += 6) cands.push(['sideD' + dy, b.left - 6 - mw, b.top + dy]);
    for (let dx = 0; dx <= 260; dx += 6) cands.push(['belowS' + dx, b.right - mw - dx, b.bottom + 5]);
    // último recurso: grade pela metade direita superior, priorizando proximidade do botão
    const grid = [];
    for (let top = 4; top + mh <= Math.min(H - 2, H * 0.62); top += 6)
      for (let left = Math.max(2, W * 0.3); left + mw <= W - 2; left += 6) {
        const d = Math.hypot((left + mw / 2) - (b.left + b.width / 2), top - (b.bottom + 5));
        grid.push([d, left, top]);
      }
    grid.sort((a, b2) => a[0] - b2[0]);
    for (const [, left, top] of grid) cands.push(['near', left, top]);
    let pick = null;
    for (const [name, left, top] of cands) {
      const q = R(left, top);
      if (q.left < 2 || q.right > W - 2 || q.top < 2 || q.bottom > H - 2) continue;
      if (obs.some(o => hit(q, o, 3))) continue;
      pick = { name, left, top }; break;
    }
    if (!pick) pick = { name: 'below', left: b.right - mw, top: b.bottom + 5 };
    const sig = pick.name + ',' + Math.round(pick.left - b.left) + ',' + Math.round(pick.top - b.top);
    if (sig !== this._msig) {
      this._msig = sig;
      const st = this.menu.style;
      st.top = Math.round(pick.top - b.top) + 'px';
      st.right = 'auto';
      st.left = Math.round(pick.left - b.left) + 'px';
    }
    this.menu.dataset.pos = pick.name;
  }

  info() {
    const r = this.btn.getBoundingClientRect();
    return { visible: !this.root.hidden, open: this.open, mode: this.cur, rect: { left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) } };
  }
}

