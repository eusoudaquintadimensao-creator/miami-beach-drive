// agil595.js — ACDM-87: agilidade do avatar a pé, Esquiva/Dash direcional, Capítulo 7 do Modo História,
// botões de minimizar/recolher o HUD e ajustes de fluidez. Lazy via t483.js (0 KB no carregamento inicial).
// 100% DOM API (zero innerHTML / eval / Function / rede externa). Textos respeitosos e originais.
import * as THREE from 'three';
import { collide, surfaceY, walkable, onPier } from './world.js';

const COOL = 1.3;          // cooldown da esquiva (s)
const DASH_T = 0.24;       // duração do impulso (s)
const DASH_V = 17;         // velocidade do impulso (m/s)
const _v = new THREE.Vector3();

function fnv1a(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, '0'); }
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text); return e; }
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }

const CSS = `
#bDash595{position:fixed;z-index:9;width:46px;height:46px;min-width:36px;min-height:36px;border-radius:50%;padding:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;color:#fff;font:800 9px/1 system-ui,sans-serif;background:linear-gradient(160deg,rgba(120,220,255,.55),rgba(40,90,160,.45)),rgba(10,16,30,.82);border:2px solid rgba(255,255,255,.95);box-shadow:0 2px 10px rgba(0,0,0,.45);text-shadow:0 1px 2px #000;pointer-events:auto;touch-action:manipulation;cursor:pointer;overflow:hidden}
#bDash595 i{font-style:normal;font-size:17px;line-height:1}
#bDash595[hidden]{display:none!important}
#bDash595 .cd595{position:absolute;left:0;right:0;bottom:0;height:0;background:rgba(0,0,0,.55);pointer-events:none}
#bDash595.cool{opacity:.7}
#bHudMin595{position:fixed;z-index:9;width:36px;height:36px;border-radius:11px;padding:0;color:#fff;font-size:16px;line-height:1;background:linear-gradient(160deg,rgba(255,255,255,.30),rgba(255,255,255,.08)),rgba(14,18,30,.55);border:1.5px solid rgba(255,255,255,.85);pointer-events:auto;cursor:pointer}
#bHudMin595[hidden]{display:none!important}
#bHudMin595[aria-pressed=true]{border-color:#ffd98a;background:linear-gradient(160deg,rgba(255,226,140,.7),rgba(255,170,60,.35)),rgba(10,16,28,.7)}
.mz595{position:absolute;z-index:9;width:36px;height:36px;min-width:36px;min-height:36px;border-radius:10px;padding:0;margin:0;color:#fff;font:800 16px/1 system-ui,sans-serif;background:rgba(10,14,24,.6);border:1px solid rgba(255,255,255,.6);pointer-events:auto;cursor:pointer}
.mz595[hidden]{display:none!important}
body.hudmin595 #topBar,body.hudmin595 #quick,body.hudmin595 #icons,body.hudmin595 #radio,body.hudmin595 #giftHud,body.hudmin595 #area,body.hudmin595 #fol,body.hudmin595 #note,body.hudmin595 #spd,body.hudmin595 #stTip,body.hudmin595 #mis,body.hudmin595 .mz595{display:none!important}
body.mismin595 #mis > :not(.mz595){display:none!important}
body.mismin595 #mis{min-width:0!important;width:auto!important;padding:2px!important;background:transparent!important;border:0!important;backdrop-filter:none!important}
#cap595Card{position:fixed;z-index:40;right:calc(var(--sar,0px) + 10px);left:auto;top:24%;transform:none;width:min(360px,62vw);max-height:80vh;overflow:auto;padding:14px 16px;border-radius:18px;background:rgba(12,16,28,.94);border:1.5px solid rgba(255,255,255,.7);color:#fff;font:500 13px/1.45 system-ui,sans-serif;box-shadow:0 14px 40px rgba(0,0,0,.6)}
#cap595Card[hidden]{display:none!important}
#cap595Card h3{margin:0 28px 6px 0;font-size:16px}
#cap595Card p{margin:6px 0}
#cap595Card .x595{position:absolute;right:8px;top:8px;width:36px;height:36px;border-radius:10px;border:1px solid rgba(255,255,255,.6);background:rgba(255,255,255,.12);color:#fff;font-size:18px}
#cap595Card .who595{color:#ffd98a;font-weight:800}
#cap595Card .btns595{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
#cap595Card .btns595 button{min-height:38px;padding:6px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.7);background:rgba(255,255,255,.14);color:#fff;font-weight:800;cursor:pointer}
#cap595Card .btns595 button.go595{background:linear-gradient(135deg,#ffb347,#ff6b35);color:#1a0f05;border-color:#ffd98a}
#cap595Obj{position:fixed;z-index:8;left:calc(var(--sal,0px) + 8px);top:46%;max-width:min(250px,44vw);white-space:normal;padding:6px 9px;border-radius:12px;background:rgba(10,14,24,.62);border:1px solid rgba(255,255,255,.45);color:#fff;font:700 11.5px/1.3 system-ui,sans-serif;pointer-events:none}
#cap595Obj[hidden]{display:none!important}
#cap595Box{margin-top:8px}
@media (max-width:520px) and (orientation:portrait){#cap595Card{left:4vw;right:4vw;width:auto;top:auto;bottom:calc(var(--sab,0px) + 150px)}}
@media (orientation:landscape) and (max-height:480px){#cap595Card{top:18%;width:min(340px,46vw)}}
`;

// ---------------- Capítulo 7: etapas reais no mapa (pontos turísticos presentes nos dois jogos)
function steps(neon) {
  return [
    { x: -264, z: 10, r: 24, name: neon ? 'Marina Lúmen' : 'Marina Solara',
      who: 'Dona Cida, da marina', line: 'Que bom ver você por aqui! Os barcos estão prontos para o passeio da tarde. Pode seguir até o píer? A equipe de lá separou um recado para você.' },
    { x: 500, z: -299, r: 22, name: 'Píer da Praia',
      who: 'Seu Antônio, do píer', line: 'Bem-vindo(a) ao píer! Hoje o mar está calmo e todo mundo está animado com a sua visita. Falta só passar no farol para fechar o passeio.' },
    { x: 190, z: 630, r: 26, name: neon ? 'Farol do Distrito' : 'Farol de Solara',
      who: 'Lia, guardiã do farol', line: 'Você chegou! Do alto do farol dá para ver a cidade inteira cuidando uns dos outros. Obrigada por fazer esse passeio com tanta gentileza.' },
  ];
}
const INTRO = 'Depois de tantas conquistas, a comunidade preparou um passeio especial: visitar três pontos queridos da cidade, conversar com quem cuida de cada lugar e espalhar gentileza pelo caminho. Vá a pé, de carro ou de barco — o importante é chegar com calma e respeito.';
const OUTRO = 'Passeio da Gentileza concluído! A comunidade agradece a sua visita. Recompensa: +$2.400 e +260 de Moral.';
const REWARD_CASH = 2400, REWARD_MORAL = 260;

export class Agil595 {
  constructor(G) {
    this.G = G; G.agil595 = this;
    this.neon = /neon/i.test(document.title || '') || String(G.SAVE_KEY || '').startsWith('nd');
    this.prefix = this.neon ? 'nd' : 'mbd';
    this.cool = 0; this.dashT = 0; this.dx = 0; this.dz = 0; this.dashes = 0; this.blocked = 0;
    this.lastDash = -99; this.time = 0;
    this.trail = []; this.trailI = 0;
    this.stats = { domWrites: 0, frames: 0 };
    this._btnState = ''; this._cdH = '';
    this._buildStyle();
    this._buildButtons();
    this._buildTrail();
    this._hookKeys();
    this.steps = steps(this.neon);
    this.story = this._loadStory();
    this.marker = null; this._objTxt = '';
    this.hudMin = lsGet(this.prefix + '-hudmin595-v1') === '1';
    this.misMin = lsGet(this.prefix + '-mismin595-v1') === '1';
    this._applyHud();
    import('./hud96.js').then((m) => { try { this.hud96 = new m.Hud96(G); } catch (e) { console.warn('hud96', e); } }).catch((e) => console.warn('hud96', e && e.message)); // ACDM-96: botões do celular no anel da borda
  }

  _scene() { const G = this.G; return G.scene || (G.hero && G.hero.g && G.hero.g.parent) || null; }

  _buildStyle() { const s = el('style'); s.id = 'agil595Style'; s.textContent = CSS; document.head.appendChild(s); }

  // ---------------- botões
  _buildButtons() {
    const hud = document.getElementById('hud') || document.body;
    const b = el('button', '', null); b.id = 'bDash595'; b.type = 'button';
    b.setAttribute('aria-label', 'Esquiva (tecla Q)'); b.title = 'Esquiva / Dash (Q)';
    const ic = el('i', '', '💨'); const tx = el('span', '', 'Esquiva'); const cd = el('span', 'cd595');
    b.append(ic, tx, cd); this.cdEl = cd;
    b.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); this.dash(); }, { passive: false });
    hud.appendChild(b); this.btn = b;

    const m = el('button', '', '⤡'); m.id = 'bHudMin595'; m.type = 'button';
    m.addEventListener('pointerdown', (e) => e.stopPropagation());
    m.onclick = (e) => { e.stopPropagation(); this.setHudMin(!this.hudMin); };
    hud.appendChild(m); this.minBtn = m;

    const mm = el('button', 'mz595', '–'); mm.id = 'misMin595'; mm.type = 'button';
    mm.addEventListener('pointerdown', (e) => e.stopPropagation());
    mm.onclick = (e) => { e.stopPropagation(); this.misMin = !this.misMin; lsSet(this.prefix + '-mismin595-v1', this.misMin ? '1' : '0'); this._applyHud(); };
    this.misBtn = mm;
    this._placeT = 0;
  }

  setHudMin(on) {
    this.hudMin = !!on; lsSet(this.prefix + '-hudmin595-v1', this.hudMin ? '1' : '0'); this._applyHud();
  }

  _applyHud() {
    document.body.classList.toggle('hudmin595', this.hudMin);
    document.body.classList.toggle('mismin595', this.misMin);
    const m = this.minBtn;
    m.textContent = this.hudMin ? '⤢' : '⤡';
    m.setAttribute('aria-pressed', String(this.hudMin));
    const t = this.hudMin ? 'Mostrar HUD completo' : 'Minimizar HUD (deixar só os controles)';
    m.title = t; m.setAttribute('aria-label', t);
    this.misBtn.textContent = this.misMin ? '+' : '–';
    const t2 = this.misMin ? 'Expandir missão' : 'Minimizar missão';
    this.misBtn.title = t2; this.misBtn.setAttribute('aria-label', t2);
  }

  _vis(e) { if (!e || e.hidden) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; }
  _hit(a, b, pad = 4) { return a.left < b.right + pad && a.right > b.left - pad && a.top < b.bottom + pad && a.bottom > b.top - pad; }

  // posiciona os botões novos em lugares livres (sem cobrir joystick, botões e cartões)
  _place() {
    const G = this.G; const hud = document.getElementById('hud');
    const playing = !!G.started && !(hud && hud.hidden);
    const p = G.player; const onFoot = playing && p && !p.vehicle;
    if (this.btn.hidden !== !onFoot) this.btn.hidden = !onFoot;
    if (this.minBtn.hidden !== !playing) this.minBtn.hidden = !playing;
    const mis = document.getElementById('mis');
    if (mis && this.misBtn.parentElement !== mis) { mis.appendChild(this.misBtn); mis.style.position = mis.style.position || ''; }
    const misVis = playing && this._vis(mis) && !this.hudMin;
    if (this.misBtn.hidden !== !misVis) this.misBtn.hidden = !misVis;
    if (misVis) { this.misBtn.style.right = '-2px'; this.misBtn.style.top = '-14px'; }
    if (!playing) return;
    const W = innerWidth, H = innerHeight;
    const obstacles = [];
    for (const o of document.querySelectorAll('#hud *, #touch *, body > div, body > button')) {
      if (o === this.btn || o === this.minBtn || o === this.misBtn || o.id === 'hud' || o.id === 'touch' || o.id === 'c' || o.closest('#start, #loader, #cap595Card, #fm529Modal')) continue;
      if (o.querySelector('button, canvas, img') && o.id !== 'mapw') continue; // só folhas (ou o minimapa)
      if (!this._vis(o)) continue;
      const r = o.getBoundingClientRect(); if (r.width > innerWidth * 0.92 && r.height > innerHeight * 0.92) continue;
      if (o.id === 'stickZone') continue;
      obstacles.push(r);
    }
    const free = (l, t, w, h) => { const r = { left: l, top: t, right: l + w, bottom: t + h }; if (l < 2 || t < 2 || r.right > W - 2 || r.bottom > H - 2) return false; for (const o of obstacles) if (this._hit(r, o)) return false; return true; };
    // botão minimizar: procura o primeiro lugar livre perto do canto superior esquerdo (abaixo do 👁), sem cobrir relógio, minimapa ou botões
    const bc = document.getElementById('bClean');
    let bx = 8, by = 8;
    if (bc && this._vis(bc)) { const r = bc.getBoundingClientRect(); bx = r.left; by = r.bottom + 6; }
    let placed = null;
    const tries = [[bx, by], [bx + 40, by - 42], [bx, by + 40], [bx + 40, by], [bx + 80, by - 42], [bx, by + 80], [bx + 40, by + 40]];
    for (const c of tries) if (free(c[0], c[1], 36, 36)) { placed = c; break; }
    if (!placed) { for (let y = by; y < H * 0.6 && !placed; y += 20) for (let x = 6; x < W * 0.5; x += 20) if (free(x, y, 36, 36)) { placed = [x, y]; break; } }
    if (!placed) placed = [bx, by];
    const mk = Math.round(placed[0]) + ',' + Math.round(placed[1]);
    if (mk !== this._mk) { this._mk = mk; this.minBtn.style.left = Math.round(placed[0]) + 'px'; this.minBtn.style.top = Math.round(placed[1]) + 'px'; }
    if (onFoot) {
      obstacles.push(this.minBtn.getBoundingClientRect());
      const bw = 46, bh = 46; const cands = [];
      const btns = document.getElementById('btns');
      if (btns && this._vis(btns)) { const r = btns.getBoundingClientRect(); cands.push([r.left - bw - 10, r.bottom - bh], [r.left - bw - 10, r.top - bh - 10], [r.right - bw, r.top - bh - 10], [r.left, r.top - bh - 10]); }
      cands.push([W - bw - 150, H - bh - 24], [W - bw - 16, H * 0.5], [W * 0.5 + 60, H - bh - 16]);
      let pos = null;
      for (const c of cands) if (free(c[0], c[1], bw, bh)) { pos = c; break; }
      if (!pos) { for (let y = H - bh - 8; y > 60 && !pos; y -= 24) for (let x = W - bw - 8; x > W * 0.45; x -= 24) if (free(x, y, bw, bh)) { pos = [x, y]; break; } }
      if (pos) { const k = Math.round(pos[0]) + ',' + Math.round(pos[1]); if (k !== this._bk) { this._bk = k; this.btn.style.left = Math.round(pos[0]) + 'px'; this.btn.style.top = Math.round(pos[1]) + 'px'; } }
    }
  }

  // ---------------- teclado
  _hookKeys() {
    addEventListener('keydown', (e) => {
      if (e.code !== 'KeyQ' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const G = this.G; const p = G.player;
      if (!G.started || G.paused || !p || p.vehicle) return;
      const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable)) return;
      if (G.powers && (G.powers.fly || G.powers.lev)) return;
      if (G.jet && G.jet.on) return;
      this.dash();
    });
  }

  _inputDir() {
    const M = window.MBD || {}; const keys = M.keys; const input = M.input || {};
    let mx = 0, my = 0;
    if (keys) { if (keys.has('KeyW') || keys.has('ArrowUp')) my += 1; if (keys.has('KeyS') || keys.has('ArrowDown')) my -= 1; if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1; if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1; }
    if (input.stick && (input.stick[0] || input.stick[1])) { mx = input.stick[0]; my = input.stick[1]; }
    const yaw = this.G.camYaw || 0; const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -fz, rz = fx;
    let dx = fx * my + rx * mx, dz = fz * my + rz * mx; const l = Math.hypot(dx, dz);
    if (l < 0.08) { const p = this.G.player; return [Math.sin(p.h), Math.cos(p.h), Math.hypot(mx, my)]; }
    return [dx / l, dz / l, Math.min(1, l)];
  }

  _water(x, z) { return !onPier(x, z) && surfaceY(x, z) < -0.45; }

  dash() {
    const G = this.G, p = G.player;
    if (!G.started || G.paused || !p || p.vehicle) return false;
    if (this.cool > 0 || this.dashT > 0) return false;
    if (p.swim || p.inWater || this._water(p.x, p.z)) return false;
    if (G.talk && G.talk.cur) return false;
    const [dx, dz] = this._inputDir();
    this.dx = dx; this.dz = dz; this.dashT = DASH_T; this.cool = COOL; this.dashes++; this.lastDash = this.time;
    p.h = Math.atan2(dx, dz);
    return true;
  }

  _moveSafe(p, nx, nz) {
    // respeita água, terreno não caminhável, paredes e degraus altos
    if (!walkable(nx, nz) && !onPier(nx, nz)) return false;
    if (this._water(nx, nz)) return false;
    const sy = surfaceY(nx, nz); if (sy - p.y > 1.0 || p.y - sy > 3.0) return false;
    _v.set(nx, 0, nz); const wall = collide(_v, 0.35, false, p.y + 0.2, !p.grounded || !!p.inWater);
    if (wall && Math.hypot(_v.x - nx, _v.z - nz) > 0.01) { p.x = _v.x; p.z = _v.z; return false; }
    p.x = nx; p.z = nz; return true;
  }

  _buildTrail() {
    const scene = this._scene(); if (!scene) return;
    const geo = new THREE.SphereGeometry(0.22, 6, 5);
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: this.neon ? 0x7df9ff : 0xfff1c2, transparent: true, opacity: 0, depthWrite: false }));
      m.visible = false; m.frustumCulled = true; scene.add(m); this.trail.push({ m, t: 0 });
    }
  }

  _puff(p) {
    if (!this.trail.length) return;
    const s = this.trail[this.trailI]; this.trailI = (this.trailI + 1) % this.trail.length;
    s.m.position.set(p.x, p.y + 0.9, p.z); s.m.visible = true; s.t = 0.32;
  }

  _agility(dt, p) {
    // resposta mais rápida: aproxima a velocidade atual da velocidade desejada com ganho extra,
    // e gira o corpo mais rápido na direção do movimento (sem mudar a velocidade máxima)
    const G = this.G;
    if (p.vehicle || p.swim || !p.grounded) return;
    if (G.talk && G.talk.cur) return;
    if (G.powers && (G.powers.fly || G.powers.lev)) return;
    if (G.jet && G.jet.on) return;
    if (this.dashT > 0 || this.boostOff) return;
    const [dx, dz, mag] = this._inputDir();
    const M = window.MBD || {}; const keys = M.keys;
    const run = !!G.sprintOn || (keys && (keys.has('ShiftLeft') || keys.has('ShiftRight')));
    const sp = Math.hypot(p.vx || 0, p.vz || 0);
    if (mag < 0.08) {
      // soltar o controle: parar mais rápido (menos deslize)
      if (sp > 0.05) { const k = Math.max(0, 1 - dt * 6); p.vx *= k; p.vz *= k; }
      return;
    }
    const base = run ? 9.4 : 4.2;
    const want = base * mag;
    const along = (p.vx || 0) * dx + (p.vz || 0) * dz;
    if (along < want) {
      const add = Math.min(want - along, (run ? 34 : 22) * dt);
      const ox = p.x, oz = p.z;
      p.vx = (p.vx || 0) + dx * add; p.vz = (p.vz || 0) + dz * add;
      const nx = p.x + dx * add * dt, nz = p.z + dz * add * dt;
      if (!this._moveSafe(p, nx, nz)) { p.x = ox; p.z = oz; }
    }
    const sp2 = Math.hypot(p.vx, p.vz);
    if (sp2 > 0.25) { let d = Math.atan2(p.vx, p.vz) - p.h; d = Math.atan2(Math.sin(d), Math.cos(d)); p.h += d * Math.min(1, dt * 9); if (G.hero && G.hero.g) G.hero.g.rotation.y = p.h; }
  }

  _dashStep(dt, p) {
    if (this.dashT <= 0) return;
    const step = Math.min(this.dashT, dt); this.dashT -= dt;
    const dist = DASH_V * step; const n = Math.max(1, Math.ceil(dist / 0.3));
    let ok = true;
    for (let i = 0; i < n; i++) { if (!this._moveSafe(p, p.x + this.dx * dist / n, p.z + this.dz * dist / n)) { ok = false; break; } }
    p.vx = this.dx * DASH_V * 0.55; p.vz = this.dz * DASH_V * 0.55;
    const sy = surfaceY(p.x, p.z); if (p.grounded && Math.abs(sy - p.y) < 1.0) p.y = sy;
    this._puffT = (this._puffT || 0) - dt; if (this._puffT <= 0) { this._puffT = 0.05; this._puff(p); }
    const hero = this.G.hero; if (hero && hero.g) { hero.g.rotation.x = 0.2; hero.g.rotation.y = p.h; }
    if (hero && hero.g) hero.g.position.set(p.x, p.y, p.z);
    if (!ok) { this.dashT = 0; this.blocked++; p.vx *= 0.2; p.vz *= 0.2; }
    if (this.dashT <= 0) { p.vx = this.dx * Math.min(9.4, Math.hypot(p.vx, p.vz) + 4); p.vz = this.dz * Math.min(9.4, Math.hypot(p.vx, p.vz) + 4); }
  }

  // ---------------- Modo História: Capítulo 7
  _storyKey() { return this.prefix + '-cap595-v1'; }
  _sign(s) { return fnv1a('cap595::' + this.prefix + '::' + s.step + '::' + (s.started ? 1 : 0) + '::' + (s.done ? 1 : 0) + '::' + (s.rewarded ? 1 : 0)); }
  _loadStory() {
    const def = { step: 0, started: false, done: false, rewarded: false, rejected: false };
    try {
      const raw = lsGet(this._storyKey()); if (!raw) return def;
      const o = JSON.parse(raw);
      if (!o || typeof o !== 'object' || typeof o.sig !== 'string') return Object.assign(def, { rejected: true });
      const step = Number(o.step);
      if (!Number.isInteger(step) || step < 0 || step > this.steps.length) return Object.assign(def, { rejected: true });
      const s = { step, started: o.started === true, done: o.done === true, rewarded: o.rewarded === true, rejected: false };
      if (o.sig !== this._sign(s)) return Object.assign(def, { rejected: true });
      if (s.done && s.step !== this.steps.length) return Object.assign(def, { rejected: true });
      if (s.rewarded && !s.done) s.rewarded = false;
      return s;
    } catch (e) { return Object.assign(def, { rejected: true }); }
  }
  _saveStory() { const s = this.story; const o = { v: 1, step: s.step, started: s.started, done: s.done, rewarded: s.rewarded }; o.sig = this._sign(o); lsSet(this._storyKey(), JSON.stringify(o)); }

  startChapter() {
    if (this.story.done) { this._showCard('done'); return; }
    this.story.started = true; this._saveStory();
    this._showCard(this.story.step === 0 ? 'intro' : 'step');
    this._syncMarker();
  }

  _showCard(kind) {
    let c = document.getElementById('cap595Card');
    if (!c) {
      c = el('div'); c.id = 'cap595Card'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', 'Capítulo 7 do Modo História');
      const x = el('button', 'x595', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Fechar'); x.onclick = () => { c.hidden = true; };
      c.appendChild(x); document.body.appendChild(c); this.card = c;
    }
    for (const n of [...c.children]) if (!n.classList.contains('x595')) c.removeChild(n);
    const st = this.story; const S = this.steps;
    c.appendChild(el('h3', '', 'Capítulo 7 — Passeio da Gentileza'));
    if (kind === 'done' || st.done) {
      c.appendChild(el('p', '', OUTRO));
    } else if (kind === 'intro') {
      c.appendChild(el('p', '', INTRO));
      c.appendChild(el('p', '', 'Primeira parada: ' + S[0].name + '. O marcador dourado aparece no mapa e no cenário.'));
    } else {
      const i = Math.max(0, Math.min(S.length - 1, st.step));
      const prev = kind === 'arrived' ? S[i - 1] : null;
      if (prev) { const q = el('p'); q.append(el('span', 'who595', prev.who + ': '), document.createTextNode('“' + prev.line + '”')); c.appendChild(q); }
      if (i < S.length) c.appendChild(el('p', '', 'Próxima parada (' + (i + 1) + '/' + S.length + '): ' + S[i].name + '.'));
    }
    const row = el('div', 'btns595');
    if (!st.done) { const go = el('button', 'go595', st.started ? 'Continuar o passeio' : 'Começar'); go.type = 'button'; go.onclick = () => { c.hidden = true; }; row.appendChild(go); }
    const cl = el('button', '', 'Fechar'); cl.type = 'button'; cl.onclick = () => { c.hidden = true; }; row.appendChild(cl);
    c.appendChild(row);
    c.hidden = false;
  }

  _syncMarker() {
    const st = this.story; const scene = this._scene(); if (!scene && st.started && !st.done) return;
    const active = st.started && !st.done && st.step < this.steps.length;
    if (!active) { if (this.marker) this.marker.visible = false; return; }
    if (!this.marker && scene) {
      const g = new THREE.Group(); g.name = 'cap595Marker';
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.16, 8, 28), new THREE.MeshBasicMaterial({ color: 0xffc857, transparent: true, opacity: 0.9 }));
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.15;
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 14, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }));
      beam.position.y = 7;
      g.add(ring, beam); scene.add(g); this.marker = g;
    }
    if (this.marker) { const s = this.steps[st.step]; this.marker.position.set(s.x, surfaceY(s.x, s.z), s.z); this.marker.visible = true; }
  }

  _storyTick(dt) {
    const st = this.story; const G = this.G; const p = G.player;
    if (st.started && !st.done && p) {
      const s = this.steps[st.step];
      if (s && Math.hypot(p.x - s.x, p.z - s.z) < s.r) {
        st.step++;
        if (st.step >= this.steps.length) {
          st.done = true;
          if (!st.rewarded) {
            st.rewarded = true;
            try { if (G.addMoney) G.addMoney(REWARD_CASH); } catch (e) { }
            try { const f = G.fama529; if (f && f.state) { f.state.moral = Math.max(0, Math.min(100000, Math.round(f.state.moral + REWARD_MORAL))); if (f._saveState) f._saveState(); if (f.menuOpen && f._renderActiveTab) f._renderActiveTab(); } } catch (e) { }
            try { if (G.saveNow) G.saveNow(); } catch (e) { }
          }
          this._saveStory(); this._syncMarker(); this._showCard('done');
        } else { this._saveStory(); this._syncMarker(); this._showCard('arrived'); }
      }
    }
    if (this.marker && this.marker.visible) this.marker.rotation.y += dt * 0.8;
    // objetivo discreto na lateral
    let o = this.objEl;
    const show = st.started && !st.done && G.started;
    if (show && !o) { o = this.objEl = el('div', '', ''); o.id = 'cap595Obj'; document.body.appendChild(o); }
    if (o) {
      if (o.hidden !== !show) o.hidden = !show;
      if (show) { const s = this.steps[st.step]; const d = p ? Math.round(Math.hypot(p.x - s.x, p.z - s.z)) : 0; const txt = '📖 Cap. 7 · ' + (st.step + 1) + '/' + this.steps.length + ' · ' + s.name + ' · ' + d + ' m'; if (txt !== this._objTxt) { this._objTxt = txt; o.textContent = txt; this.stats.domWrites++; } }
    }
    const nowMs = performance.now(); if (nowMs - (this._injAt || 0) > 350) { this._injAt = nowMs; this._injectStory(); }
  }

  _injectStory() {
    const modal = this._modal || (this._modal = document.getElementById('fm529Modal')); if (!modal || modal.hidden) return;
    const tab = modal.querySelector('.fm529Tab.on'); if (!tab || tab.dataset.tab !== 'historia') return;
    const body = modal.querySelector('.fm529Body'); if (!body || body.querySelector('#cap595Box')) return;
    const st = this.story;
    const box = el('div', 'fm529Chap' + (st.done ? ' done' : ' cur')); box.id = 'cap595Box';
    const head = el('div', 'fm529PostHead');
    head.append(el('strong', '', 'Capítulo 7 — Passeio da Gentileza'), el('span', '', st.done ? '✅ Concluído' : st.started ? '🎯 Em andamento' : '🆕 Novo capítulo'));
    const desc = el('div', '', 'Visite a marina, o píer e o farol, converse com quem cuida de cada lugar e conclua o passeio da comunidade.');
    desc.style.fontSize = '12px'; desc.style.color = '#e2e8f0';
    const pct = st.done ? 100 : Math.round(st.step / this.steps.length * 100);
    const bar = el('div', 'fm529Bar'); const fill = el('div', 'fm529Fill'); fill.style.width = pct + '%'; bar.appendChild(fill);
    const foot = el('div', 'fm529PostHead'); foot.style.fontSize = '11.5px'; foot.style.color = '#94a3b8';
    foot.append(el('span', '', 'Etapas no mapa: ' + Math.min(st.step, this.steps.length) + '/' + this.steps.length + ' (' + pct + '%)'), el('span', '', 'Prêmio: +$' + REWARD_CASH + ' · +' + REWARD_MORAL + ' Moral'));
    const row = el('div', 'fm529PostHead'); row.style.marginTop = '3px';
    const b = el('button', 'fm529PhotoBtn', st.done ? '📖 Rever final' : st.started ? '▶ Continuar capítulo' : '▶ Começar capítulo'); b.id = 'cap595Start'; b.type = 'button';
    b.onclick = () => { const f = this.G.fama529; if (f && f.closeMenu) f.closeMenu(); this.startChapter(); };
    row.appendChild(b);
    box.append(head, desc, bar, foot, row);
    body.appendChild(box);
    // contador do cabeçalho passa a incluir o capítulo 7
    const f = this.G.fama529;
    if (f && f.statsBarEl && f.chapters) {
      const total = f.chapters.length + 1; const done = f.state.chapterClaimed.length + (st.done ? 1 : 0);
      for (const pill of f.statsBarEl.children) if (/^📖 Cap\./.test(pill.textContent)) pill.textContent = '📖 Cap. ' + done + '/' + total;
    }
  }

  update(dt) {
    dt = Math.max(0, Math.min(0.05, dt || 0)); this.time += dt; this.stats.frames++;
    const G = this.G, p = G.player;
    this.cool = Math.max(0, this.cool - dt);
    if (p && G.started && !G.paused && !p.vehicle) {
      if (this.dashT > 0) this._dashStep(dt, p); else this._agility(dt, p);
    } else if (this.dashT > 0) this.dashT = 0;
    for (const s of this.trail) { if (s.t > 0) { s.t -= dt; s.m.material.opacity = Math.max(0, s.t / 0.32) * 0.45; s.m.scale.setScalar(1 + (0.32 - s.t) * 2); if (s.t <= 0) s.m.visible = false; } }
    // botão: estado de cooldown só quando muda
    const state = this.cool > 0 ? 'cool' : 'ready';
    if (state !== this._btnState) { this._btnState = state; this.btn.classList.toggle('cool', state === 'cool'); }
    const h = this.cool > 0 ? Math.round(this.cool / COOL * 100) + '%' : '0%';
    if (h !== this._cdH) { this._cdH = h; this.cdEl.style.height = h; this.stats.domWrites++; }
    this._placeT -= dt; if (this._placeT <= 0) { this._placeT = 0.9; try { this._place(); } catch (e) { } }
    try { this._storyTick(dt); } catch (e) { if (!this._sErr) { this._sErr = String(e && e.message || e); console.warn('agil595 story', e); } }
  }

  info() {
    const p = this.G.player;
    return { cool: +this.cool.toFixed(2), dashT: +this.dashT.toFixed(2), dashes: this.dashes, blocked: this.blocked, story: Object.assign({}, this.story), hudMin: this.hudMin, misMin: this.misMin, x: p.x, z: p.z, speed: Math.hypot(p.vx || 0, p.vz || 0) };
  }
}
