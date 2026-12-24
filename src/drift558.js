// t558: 10 NOVAS corridas de drift de rua, cada uma numa rua diferente (trecho entre cruzamentos que as
// 10 provas de drift do t528 não usam). Convite só a ~10 m da largada (some ao passar de ~15 m, padrão t539),
// cones, arcos/túneis luminosos para passar por baixo em drift (inclusive nas curvas), setas luminosas, guia de GPS
// em todo o trajeto (linha 3D + mapa), barreiras com colisão suave só nas ruas transversais (fecham ao aceitar,
// somem ao terminar/desistir), 3 rivais, classificação 1º/2º/3º, prêmio e fama (fama529), recordes salvos com
// FNV-1a e bônus único ao completar as 10.
// Lazy-load via src/t483.js (0 KB no download inicial). Geometria mesclada + InstancedMesh, sem luzes dinâmicas,
// sem rAF próprio, sem innerHTML/eval. Tudo é removido (dispose) ao terminar ou desistir.
import * as THREE from 'three';
import { HOOKS, surfaceY } from './world.js';
import { Vehicle } from './vehicles.js';

function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}
function makeEl(tag, cls, text) { const el = document.createElement(tag); if (cls) el.className = cls; if (text != null) el.textContent = String(text); return el; }

const SHOW = 10, HIDE = 15; // convite: aparece a ~10 m, some acima de ~15 m
const CP_R = 17;           // raio para validar um ponto de controle
const ROAD_HALF = 7;

// street: trecho-assinatura [axis, c, a, b] (axis 'x' = via vertical em x=c, 'z' = via horizontal em z=c)
const RAW = [
  { id: 'dsr01', street: ['x', 180, -450, -300], rua: 'Rua Washington', neonRua: 'Rua das Antenas',
    name: 'Drift Washington Norte', neonName: 'Drift Antenas Norte 2088', color: 0x00d4ff, pts: [[300, -450], [180, -450], [180, -300], [300, -300]] },
  { id: 'dsr02', street: ['x', 60, 450, 600], rua: 'Av. Collins Solara', neonRua: 'Av. Circuito',
    name: 'Drift Collins Ponta Sul', neonName: 'Drift Circuito Ponta Sul 2088', color: 0xff6b35, pts: [[180, 450], [60, 450], [60, 600], [180, 600]] },
  { id: 'dsr03', street: ['x', -540, -600, -450], rua: 'Av. 4 Centro', neonRua: 'Av. 4 Centro',
    name: 'Drift Av. 4 Centro Norte', neonName: 'Drift Av. 4 Centro Norte 2088', color: 0xb45cff, pts: [[-660, -600], [-540, -600], [-540, -450], [-660, -450]] },
  { id: 'dsr04', street: ['z', 600, 60, 180], rua: 'Rua 5 Sul', neonRua: 'Rua 5 Sul',
    name: 'Drift Rua 5 Sul da Orla', neonName: 'Drift Rua 5 Sul Neon 2088', color: 0xffd166, pts: [[60, 450], [60, 600], [180, 600], [180, 450]] },
  { id: 'dsr05', street: ['z', -450, 180, 300], rua: 'Rua 4 Norte', neonRua: 'Rua 4 Norte',
    name: 'Drift Rua 4 Norte Beira-Mar', neonName: 'Drift Rua 4 Norte Holofote 2088', color: 0x06d6a0, pts: [[180, -300], [180, -450], [300, -450], [300, -300]] },
  { id: 'dsr06', street: ['z', -300, 180, 300], rua: 'Rua 3 Norte', neonRua: 'Rua 3 Norte',
    name: 'Drift Rua 3 Norte das Palmeiras', neonName: 'Drift Rua 3 Norte Plasma 2088', color: 0xff4fb8, pts: [[180, -450], [180, -300], [300, -300], [300, -450]] },
  { id: 'dsr07', street: ['z', 0, 180, 300], rua: 'Rua 1 Central', neonRua: 'Rua 1 Central',
    name: 'Drift Rua Central da Orla', neonName: 'Drift Rua Central Lúmen 2088', color: 0x45ff9a, pts: [[180, -150], [180, 0], [300, 0], [300, 150]] },
  { id: 'dsr08', street: ['z', 0, -660, -540], rua: 'Rua 1 Centro', neonRua: 'Rua 1 Centro',
    name: 'Drift Rua 1 do Centro', neonName: 'Drift Rua 1 Centro Íon 2088', color: 0xff9a3c, pts: [[-660, -150], [-660, 0], [-540, 0], [-540, 150]] },
  { id: 'dsr09', street: ['z', 150, -660, -540], rua: 'Rua 2 S Centro', neonRua: 'Rua 2 S Centro',
    name: 'Drift Rua 2 Sul do Centro', neonName: 'Drift Rua 2 S Centro Nexus 2088', color: 0x29f0ff, pts: [[-660, 0], [-660, 150], [-540, 150], [-540, 300]] },
  { id: 'dsr10', street: ['z', 300, -540, -420], rua: 'Rua 3 S Centro', neonRua: 'Rua 3 S Centro',
    name: 'Drift Rua 3 Sul do Centro', neonName: 'Drift Rua 3 S Centro Violeta 2088', color: 0xf72585, pts: [[-540, 150], [-540, 300], [-420, 300], [-420, 450]] },
];

function buildPath(pts) {
  const segs = []; let L = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    segs.push({ ax: a[0], az: a[1], ux: (b[0] - a[0]) / len, uz: (b[1] - a[1]) / len, len, s0: L });
    L += len;
  }
  return { segs, L, pts };
}
function atS(path, s, lat = 0) {
  s = Math.max(0, Math.min(path.L, s));
  let sg = path.segs[path.segs.length - 1];
  for (const g of path.segs) { if (s <= g.s0 + g.len + 1e-6) { sg = g; break; } }
  const d = s - sg.s0;
  return { x: sg.ax + sg.ux * d - sg.uz * lat, z: sg.az + sg.uz * d + sg.ux * lat, ux: sg.ux, uz: sg.uz, h: Math.atan2(sg.ux, sg.uz) };
}
// distância do ponto ao trajeto (polilinha)
function distToPath(path, x, z) {
  let bd = 1e9;
  for (const g of path.segs) {
    const t = Math.max(0, Math.min(g.len, (x - g.ax) * g.ux + (z - g.az) * g.uz));
    const d = Math.hypot(x - (g.ax + g.ux * t), z - (g.az + g.uz * t));
    if (d < bd) bd = d;
  }
  return bd;
}

export const STREET_DRIFT_RACES = RAW.map((r, i) => ({ ...r, index: i, num: i + 1, path: buildPath(r.pts) }));

const RIVALS = [
  { name: 'Nina Curva', type: 'sport', paint: 0xff2e88, pace: 19.5 },
  { name: 'Theo Fumaça', type: 'rc_jdm', paint: 0x00d4ff, pace: 18.2 },
  { name: 'Bia Lateral', type: 'rc_gt', paint: 0xffbe0b, pace: 16.8 },
];
const RIVAL_TARGET = [4600, 3100, 1900]; // desempenho de drift dos rivais (pontos)
const PRIZE = { 1: 520, 2: 340, 3: 210, 4: 120 };
const BONUS = 2500;

// geometria mesclada simples (lista de BufferGeometry já transformadas)
function mergeGeos(list) {
  const geos = list.map(g => (g.index ? g.toNonIndexed() : g));
  let n = 0; for (const g of geos) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  let o = 0;
  for (const g of geos) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  for (const g of list) g.dispose();
  for (const g of geos) if (!list.includes(g)) g.dispose();
  return out;
}
function coneGeo() {
  const base = new THREE.CylinderGeometry(0.46, 0.52, 0.08, 8); base.translate(0, 0.04, 0);
  const body = new THREE.ConeGeometry(0.34, 1.05, 8); body.translate(0, 0.6, 0);
  return mergeGeos([base, body]);
}
function arrowGeo() { // seta deitada no asfalto apontando para +z
  const shaft = new THREE.BoxGeometry(0.7, 0.05, 2.2); shaft.translate(0, 0, -0.6);
  const head = new THREE.ConeGeometry(1.25, 1.8, 3); head.rotateX(Math.PI / 2); head.rotateY(Math.PI / 6); head.scale(1, 0.04, 1); head.translate(0, 0, 1.3);
  return mergeGeos([shaft, head]);
}
function archGeo() { // arco/túnel: 2 pilares fora da pista + travessa alta (vão livre >= 5,4 m)
  const p1 = new THREE.BoxGeometry(0.7, 6.2, 0.7); p1.translate(-8.6, 3.1, 0);
  const p2 = new THREE.BoxGeometry(0.7, 6.2, 0.7); p2.translate(8.6, 3.1, 0);
  const top = new THREE.BoxGeometry(17.9, 0.8, 1.0); top.translate(0, 6.0, 0);
  const band = new THREE.BoxGeometry(17.9, 0.22, 1.06); band.translate(0, 5.5, 0);
  return mergeGeos([p1, p2, top, band]);
}
function barrierGeo() { // barreira listrada: base + corpo
  const b = new THREE.BoxGeometry(1, 1.05, 0.6); b.translate(0, 0.62, 0);
  const f1 = new THREE.BoxGeometry(1.1, 0.12, 0.7); f1.translate(0, 0.06, 0);
  return mergeGeos([b, f1]);
}

export class Drift558 {
  constructor(G) {
    this.G = G;
    this.isNeon = /neon/i.test(document.title || '') || String(G.SAVE_KEY || '').startsWith('nd');
    this.keyPrefix = this.isNeon ? 'nd' : 'mbd';
    this.storeKey = this.keyPrefix + '-drift558-v1';
    this.races = STREET_DRIFT_RACES;
    this.progress = this._load();
    this.race = null;
    this.invite = null; this.armed = -1; this.declined = -1;
    this.stats = { barriersBuilt: 0, barriersRemoved: 0, prizesPaid: 0, fameRecords: 0, bonusPaid: 0, softHits: 0, finished: 0, quit: 0 };
    this.root = new THREE.Group(); this.root.name = 'drift558'; G.scene.add(this.root);
    this.raceGroup = new THREE.Group(); this.raceGroup.name = 'drift558Race'; this.root.add(this.raceGroup);
    this._rivalPool = [];
    this._buildStarts();
    this._buildUI();
    this._hookMap();
    G.drift558 = this;
  }

  raceName(d) { return this.isNeon ? d.neonName : d.name; }
  streetName(d) { return this.isNeon ? d.neonRua : d.rua; }

  // ---------------- persistência com FNV-1a
  _core(p) {
    return this.races.map(r => { const e = p.races[r.id] || {}; return r.id + ':' + (e.bestPlace || 0) + ':' + (e.bestScore || 0) + ':' + (e.runs || 0); }).join('|') + '|bonus:' + (p.bonus ? 1 : 0);
  }
  _sign(p) { return fnv1a('drift558::' + this.keyPrefix + '::' + this._core(p)); }
  _empty() { return { races: {}, bonus: false, tamperRejected: false }; }
  _load() {
    try {
      const raw = localStorage.getItem(this.storeKey);
      if (!raw) return this._empty();
      const o = JSON.parse(raw);
      if (!o || typeof o !== 'object' || !o.races || typeof o.races !== 'object' || typeof o.sig !== 'string') return Object.assign(this._empty(), { tamperRejected: true });
      const clean = { races: {}, bonus: o.bonus === true };
      for (const r of this.races) {
        const e = o.races[r.id];
        if (!e || typeof e !== 'object') continue;
        const bp = Number(e.bestPlace), bs = Number(e.bestScore), ru = Number(e.runs);
        if (!Number.isInteger(bp) || bp < 1 || bp > 4) continue;
        if (!Number.isFinite(bs) || bs < 0 || bs > 1e7) continue;
        clean.races[r.id] = { bestPlace: bp, bestScore: Math.round(bs), runs: Number.isInteger(ru) && ru >= 0 && ru < 1e6 ? ru : 1 };
      }
      if (clean.bonus && this.races.some(r => !clean.races[r.id])) clean.bonus = false;
      if (o.sig !== this._sign(clean)) return Object.assign(this._empty(), { tamperRejected: true });
      clean.tamperRejected = false;
      return clean;
    } catch (e) { return Object.assign(this._empty(), { tamperRejected: true }); }
  }
  _save() {
    try {
      const p = this.progress;
      localStorage.setItem(this.storeKey, JSON.stringify({ v: 1, races: p.races, bonus: !!p.bonus, sig: this._sign(p) }));
    } catch (e) { }
  }
  completedCount() { return this.races.filter(r => this.progress.races[r.id]).length; }

  // ---------------- largadas (marcador leve no chão)
  _buildStarts() {
    const geo = new THREE.RingGeometry(3.2, 4.4, 24);
    this.startRings = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: this.isNeon ? 0x29f0ff : 0xffd166, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }), this.races.length);
    this.startRings.frustumCulled = false;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), s = new THREE.Vector3(1, 1, 1), c = new THREE.Color();
    this.races.forEach((r, i) => {
      const [x, z] = r.pts[0];
      m.compose(new THREE.Vector3(x, surfaceY(x, z) + 0.06, z), q, s);
      this.startRings.setMatrixAt(i, m); this.startRings.setColorAt(i, c.setHex(r.color));
    });
    this.startRings.instanceMatrix.needsUpdate = true;
    this.root.add(this.startRings);
  }

  // ---------------- interface (convite, HUD da corrida, resultado)
  _buildUI() {
    if (!document.getElementById('drift558Css')) {
      const st = makeEl('style'); st.id = 'drift558Css';
      st.textContent = '#d558Invite,#d558Hud,#d558Result{position:fixed;left:50%;transform:translateX(-50%);z-index:24;font-family:system-ui,sans-serif;color:#f1f5f9;background:rgba(8,14,28,.88);border:1px solid rgba(255,255,255,.22);border-radius:12px;backdrop-filter:blur(6px);box-sizing:border-box}'
        + '#d558Invite{top:62px;width:min(330px,78vw);padding:8px 10px;text-align:center}'
        + '#d558Invite .t{font-weight:700;font-size:14px}#d558Invite .s{font-size:12px;opacity:.85;margin:2px 0 6px}'
        + '#d558Invite button,#d558Result button,#d558Hud button{font:600 13px system-ui,sans-serif;border-radius:9px;border:1px solid rgba(255,255,255,.3);padding:6px 12px;margin:0 3px;color:#0b1220;background:#ffd166;cursor:pointer}'
        + '#d558Invite button.no,#d558Hud button{background:rgba(255,255,255,.14);color:#f1f5f9}'
        + '#d558Hud{top:62px;padding:3px 9px;font-size:11.5px;display:flex;gap:7px;align-items:center;white-space:nowrap;border-radius:99px;max-width:94vw}'
        + '#d558Hud button{padding:1px 7px;font-size:11px;margin:0}'
        + '#d558Result{top:62px;width:min(340px,80vw);padding:10px;text-align:center}#d558Result .p{font-size:22px;font-weight:800}'
        + '.d558NoteHold{visibility:hidden!important;pointer-events:none!important}#d558Invite[hidden],#d558Hud[hidden],#d558Result[hidden]{display:none!important}'
        + '#d558Invite{top:160px}'
        + '@media(max-height:440px){#d558Invite,#d558Hud,#d558Result{top:34px}#d558Hud{left:180px;transform:none;max-width:360px;padding:2px 8px;font-size:10.5px}}'
        + '@media(max-width:460px){#d558Invite,#d558Result{top:46px}#d558Hud{left:8px;transform:none;top:180px;max-width:330px}#d558Invite{left:8px;transform:none;top:268px;width:230px}}'
        + '@media (max-width:900px),(pointer:coarse){#d558Invite{width:min(270px,74vw);padding:5px 7px}#d558Invite .t{font-size:12px}#d558Invite .s{font-size:10.5px;margin:1px 0 4px}#d558Invite button{font-size:12px;padding:4px 9px}#d558Result{width:min(270px,74vw);padding:7px}#d558Result .p{font-size:18px}}'
        + '@media(max-width:460px){#d558Invite{width:230px}}';
      document.head.appendChild(st);
    }
    const inv = makeEl('div'); inv.id = 'd558Invite'; inv.hidden = true;
    this.invTitle = makeEl('div', 't'); this.invSub = makeEl('div', 's');
    const row = makeEl('div');
    const yes = makeEl('button', '', '🏁 Aceitar'); yes.id = 'd558Accept';
    const no = makeEl('button', 'no', 'Agora não'); no.id = 'd558Decline';
    yes.addEventListener('click', () => { if (this.invite != null) this.startRace(this.invite); });
    no.addEventListener('click', () => { this.declined = this.invite; this._hideInvite(); });
    row.append(yes, no); inv.append(this.invTitle, this.invSub, row); document.body.appendChild(inv); this.invEl = inv;

    const hud = makeEl('div'); hud.id = 'd558Hud'; hud.hidden = true;
    this.hudTxt = makeEl('span'); const quit = makeEl('button', '', '✖ Desistir'); quit.id = 'd558Quit';
    quit.addEventListener('click', () => this.quitRace());
    hud.append(this.hudTxt, quit); document.body.appendChild(hud); this.hudEl = hud;

    const res = makeEl('div'); res.id = 'd558Result'; res.hidden = true;
    this.resPlace = makeEl('div', 'p'); this.resTxt = makeEl('div');
    const okb = makeEl('button', '', 'Continuar'); okb.id = 'd558Ok';
    okb.addEventListener('click', () => { res.hidden = true; this._clearCourse(); });
    res.append(this.resPlace, this.resTxt, okb); document.body.appendChild(res); this.resEl = res;
  }

  // recados da Solara (.solNote) que chegam durante a corrida são adiados (guardados) e mostrados depois
  _holdNotes(on) {
    if (on) {
      if (this._noteMO) return;
      this._heldNotes = this._heldNotes || [];
      const take = (el) => {
        if (!el || el.nodeType !== 1 || !el.classList || !el.classList.contains('solNote')) return;
        if (this._heldNotes.some(h => h.el === el)) return;
        const tx = el.querySelector('.shTx span');
        this._heldNotes.push({ el, html: tx ? tx.innerHTML : '', opt: el.id && el.id !== 'solaraHi' ? { id: el.id } : {} });
        el.classList.add('d558NoteHold');
        // tira o recado da página enquanto a corrida dura: assim ele não empurra minimapa/relógio/olhos para baixo
        if (el.parentNode) { h_parent = el.parentNode; el.parentNode.removeChild(el); this._heldNotes[this._heldNotes.length - 1].parent = h_parent; }
      };
      let h_parent = null;
      document.querySelectorAll('.solNote').forEach(take);
            this._noteMO = new MutationObserver(muts => { if (!this.race) return; let any = false; for (const m of muts) for (const n of m.addedNodes) { take(n); any = true; } });
      this._noteMO.observe(document.body, { childList: true });
      this.stats.notesHeldAtStart = this._heldNotes.length;
    } else {
      if (this._noteMO) { this._noteMO.disconnect(); this._noteMO = null; }
      const held = this._heldNotes || []; this._heldNotes = [];
      for (const h of held) {
        h.el.classList.remove('d558NoteHold');
        if (!h.el.isConnected && !h.el.classList.contains('out')) { (h.parent || document.body).appendChild(h.el); continue; }
        else if (h.html && this.G.solaraNote) { try { this.G.solaraNote(h.html, Object.assign({ ms: 6000 }, h.opt || {})); this.stats.notesReshown = (this.stats.notesReshown || 0) + 1; } catch (e) { } }
      }
      this._released = held.length;
    }
  }
  // sem recado na página, os controles do alto (minimapa, relógio, olhos) voltam ao lugar normal
  _unpushNotes() { try { if (this.G && this.G.notePush && !document.querySelector('.solNote')) this.G.notePush(null); } catch (e) { } }
  // t560: celular em pé ou deitado — posiciona o convite logo abaixo do controle/recado mais baixo da metade de cima da tela que cruze a faixa horizontal dele
  _placeInviteCompact(portrait) {
    const e = this.invEl; if (!e) return;
    if (!portrait) { if (e.style.top) e.style.top = ''; return; }
    if (e.hidden) return;
    const ir = e.getBoundingClientRect();
    const L = ir.width > 2 ? ir.left : 8, R = ir.width > 2 ? ir.right : 238;
    let bottom = 0;
    const vis = (el) => { const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05; };
    const list = document.querySelectorAll('#hud button, #hud canvas, #topBar, #topR, #mapw, #fs544, #sair543, .solNote, #corr508Card, #dr528PortalPrompt, #eyeMenu');
    for (const el of list) {
      if (el === e || e.contains(el) || el.closest('#d558Invite')) continue;
      if (!vis(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 3 || r.height < 3) continue;
      if (r.top > innerHeight * 0.6) continue; // controles de baixo (analógico, pedais, Sair) ficam fora
      if (Math.min(R, r.right) - Math.max(L, r.left) <= 2) continue;
      if (r.bottom > bottom) bottom = r.bottom;
    }
    const base = innerWidth <= 460 && innerHeight > innerWidth ? 268 : 34;
    const top = Math.max(base, Math.ceil(bottom + 8));
    const want = top + 'px';
    if (e.style.top !== want) e.style.top = want;
  }
  _hideInvite() { if (this.invEl && !this.invEl.hidden) { this.invEl.hidden = true; this._refreshFs(); } this.invite = null; }
  // o botão Tela inteira (tela544) desvia dos nossos painéis: pede para ele se reposicionar quando convite/painel aparece ou some
  _refreshFs() {
    try { const t = window.MBD && window.MBD.nov && window.MBD.nov(); const m = t && t.get && t.get('tela544'); if (m && m.refresh) m.refresh(); } catch (e) { }
  }


  _hookMap() {
    if (!HOOKS || !Array.isArray(HOOKS.map)) return;
    this._mapFn = (g, X, Z) => {
      g.save();
      for (const r of this.races) { const [x, z] = r.pts[0]; g.fillStyle = this.progress.races[r.id] ? '#45ff9a' : '#ffd166'; g.beginPath(); g.arc(X(x), Z(z), 3.2, 0, Math.PI * 2); g.fill(); }
      const R = this.race;
      if (R && R.state === 'racing') {
        g.strokeStyle = '#29f0ff'; g.lineWidth = 3; g.beginPath();
        R.def.pts.forEach((p, i) => { if (i) g.lineTo(X(p[0]), Z(p[1])); else g.moveTo(X(p[0]), Z(p[1])); });
        g.stroke();
      }
      g.restore();
    };
    HOOKS.map.push(this._mapFn);
  }

  // ---------------- início / montagem do percurso
  _ensureCar(x, z, h) {
    const G = this.G;
    let car = G.player.vehicle;
    if (!car || car.spec.boat || car.spec.air) {
      if (car) { car.driver = null; car.parked = true; G.player.vehicle = null; }
      if (!this._car) { this._car = new Vehicle('sport', G.scene, G.Q, this.isNeon ? 0xff4fb8 : 0xff6b35, { spoiler: 2, kit: true, text: 'DRIFT RUA' }); G.vehicles.push(this._car); }
      car = this._car; G.player.vehicle = car; car.driver = G.player; car.parked = false;
    }
    const y = surfaceY(x, z);
    car.place(x, z, h);
    G.player.x = x; G.player.z = z; G.player.y = y; G.player.h = h; G.camYaw = h;
    return car;
  }

  startRace(idx) {
    const def = this.races[idx];
    if (!def || this.race) return false;
    this._clearCourse();
    this._hideInvite();
    const path = def.path;
    const p0 = atS(path, 0);
    // jogador 6 m antes da largada, dentro da rua
    const car = this._ensureCar(p0.x, p0.z, p0.h);
    const R = this.race = {
      def, path, state: 'racing', elapsed: 0, cp: 1, score: 0, chain: 0, mult: 1, grace: 0, paid: false,
      car, barriers: [], boxes: [], rivals: [], place: 1, insts: [],
    };
    this._buildCourse(R);
    this._buildBarriers(R);
    this._spawnRivals(R);
    // guia de GPS até a chegada
    const end = def.pts[def.pts.length - 1];
    if (this.G.setRoute) { try { this.G.setRoute([end[0], end[1]]); this._routeSet = true; } catch (e) { } }
    this.resEl.hidden = true;
    this.hudEl.hidden = false; this._refreshFs(); this._unpushNotes();
    this._holdNotes(true);
    this._refreshHud();
    if (this.G.ui && this.G.ui.toast) this.G.ui.toast('🌀 ' + this.raceName(def) + ' · ' + this.streetName(def) + ' · derrape nas curvas!', 2800);
    return true;
  }

  _inst(geo, mat, list, colorFn) {
    const im = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
    im.frustumCulled = false;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), c = new THREE.Color();
    list.forEach((o, i) => {
      e.set(0, o.h || 0, 0); q.setFromEuler(e);
      s.set(o.sx || 1, o.sy || 1, o.sz || 1);
      m.compose(new THREE.Vector3(o.x, o.y, o.z), q, s);
      im.setMatrixAt(i, m);
      if (colorFn) im.setColorAt(i, c.setHex(colorFn(o, i)));
    });
    im.count = list.length;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    this.raceGroup.add(im);
    this.race.insts.push(im);
    return im;
  }

  _buildCourse(R) {
    const path = R.path, def = R.def;
    const corners = [];
    for (let i = 1; i < def.pts.length - 1; i++) corners.push(def.pts[i]);
    // cones nas bordas da rua ao longo do trajeto
    const cones = [];
    for (let s = 8; s < path.L - 4; s += 11) {
      for (const lat of [-6.3, 6.3]) { const p = atS(path, s, lat); cones.push({ x: p.x, y: surfaceY(p.x, p.z), z: p.z }); }
    }
    // cones extras marcando o ápice das curvas (lado de dentro)
    for (const c of corners) for (let k = 0; k < 3; k++) { const a = k * 0.9; cones.push({ x: c[0] + Math.cos(a) * 0, y: surfaceY(c[0], c[1]), z: c[1], hidden: true }); }
    const coneList = cones.filter(c => !c.hidden);
    R.cones = this._inst(coneGeo(), new THREE.MeshBasicMaterial({ color: this.isNeon ? 0xff4fb8 : 0xff7a1a }), coneList);
    R.coneCount = coneList.length; R.coneList = coneList; R.coneHit = new Set();

    // arcos/túneis: a cada ~45 m e um em cada curva
    const arches = [];
    for (let s = 30; s < path.L - 12; s += 45) { const p = atS(path, s); arches.push({ x: p.x, y: surfaceY(p.x, p.z), z: p.z, h: p.h }); }
    for (const c of corners) {
      const h = Math.atan2(c[0] - def.pts[0][0], 1) * 0; // orientação definida abaixo
      arches.push({ x: c[0], y: surfaceY(c[0], c[1]), z: c[1], h, corner: true });
    }
    // orientação dos arcos de curva: alinhados com o trecho de saída
    let ci = 1;
    for (const a of arches) if (a.corner) { const nx = def.pts[ci + 1], pv = def.pts[ci]; a.h = Math.atan2(nx[0] - pv[0], nx[1] - pv[1]); ci++; }
    R.arches = this._inst(archGeo(), new THREE.MeshBasicMaterial({ color: def.color }), arches);
    R.archList = arches; R.archHit = new Set(); R.archBonus = 0; R.coneBonus = 0; R.driftTime = 0;

    // setas luminosas no asfalto a cada ~22 m + setas de curva
    const arrows = [];
    for (let s = 14; s < path.L - 6; s += 22) { const p = atS(path, s); arrows.push({ x: p.x, y: surfaceY(p.x, p.z) + 0.04, z: p.z, h: p.h }); }
    R.arrows = this._inst(arrowGeo(), new THREE.MeshBasicMaterial({ color: this.isNeon ? 0x29f0ff : 0xfff3b0 }), arrows);
    R.arrowCount = arrows.length;

    // guia de GPS 3D: faixa luminosa fina ao longo de todo o trajeto
    const pts = [];
    for (let s = 0; s <= path.L; s += 4) { const p = atS(path, s, 3.4); pts.push(new THREE.Vector3(p.x, surfaceY(p.x, p.z) + 0.05, p.z)); }
    const lg = new THREE.BufferGeometry().setFromPoints(pts);
    const line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0x29f0ff, transparent: true, opacity: 0.9 }));
    line.name = 'drift558Gps';
    this.raceGroup.add(line); R.gpsLine = line;

    // largada e chegada (faixas quadriculadas simples)
    const mk = (p, col) => { const g = new THREE.Mesh(new THREE.PlaneGeometry(13, 2.2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.75 })); g.rotation.x = -Math.PI / 2; g.rotation.z = -p.h; g.position.set(p.x, surfaceY(p.x, p.z) + 0.05, p.z); this.raceGroup.add(g); R.insts.push(g); return g; };
    mk(atS(path, 0), 0xffffff);
    mk(atS(path, path.L), 0x111111);
    // pontos de controle: vértices + chegada
    R.cps = def.pts.slice(1).map(p => ({ x: p[0], z: p[1] }));
  }

  // barreiras só nas ruas transversais: fecham as saídas laterais dos cruzamentos do trajeto
  _buildBarriers(R) {
    const def = R.def, path = R.path;
    const list = [];
    const nodes = def.pts;
    for (let i = 0; i < nodes.length; i++) {
      const [nx, nz] = nodes[i];
      // direções usadas pelo trajeto neste nó
      const used = [];
      if (i > 0) used.push([Math.sign(nodes[i - 1][0] - nx), Math.sign(nodes[i - 1][1] - nz)]);
      if (i < nodes.length - 1) used.push([Math.sign(nodes[i + 1][0] - nx), Math.sign(nodes[i + 1][1] - nz)]);
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (const [dx, dz] of dirs) {
        if (used.some(u => u[0] === dx && u[1] === dz)) continue;
        const bx = nx + dx * 15, bz = nz + dz * 15;
        if (!this._onCityRoad(bx, bz)) continue;
        // não bloquear se o ponto cair sobre o próprio trajeto
        if (distToPath(path, bx, bz) < 10) continue;
        // a barreira atravessa a rua transversal: eixo perpendicular à direção (dx,dz)
        const horiz = dz !== 0; // rua transversal corre ao longo de z -> barreira ao longo de x
        list.push({ x: bx, z: bz, h: horiz ? 0 : Math.PI / 2, sx: 13.2, horiz });
      }
    }
    R.barrierList = list;
    if (list.length) {
      R.barrierMesh = this._inst(barrierGeo(), new THREE.MeshBasicMaterial({ color: this.isNeon ? 0xff3fa8 : 0xffb703 }), list.map(b => ({ x: b.x, y: surfaceY(b.x, b.z), z: b.z, h: b.h, sx: b.sx })));
    }
    this.stats.barriersBuilt += list.length;
  }
  _onCityRoad(x, z) {
    const vx = [60, 180, 300, -300, -420, -540, -660], hz = [-600, -450, -300, -150, 0, 150, 300, 450, 600];
    const onV = vx.some(c => Math.abs(x - c) <= ROAD_HALF) && z >= -607 && z <= 607;
    const onH = hz.some(c => Math.abs(z - c) <= ROAD_HALF) && ((x >= 53 && x <= 307) || (x >= -667 && x <= -293));
    return onV || onH;
  }

  _spawnRivals(R) {
    const p0 = atS(R.path, 0);
    RIVALS.forEach((rv, i) => {
      let v = this._rivalPool[i];
      if (!v) { v = new Vehicle(rv.type, this.G.scene, this.G.Q, rv.paint, { spoiler: 1, text: 'DRIFT' }); v.npc = true; v.ghost = true; this._rivalPool[i] = v; this.G.vehicles.push(v); }
      const lat = (i - 1) * 3.2;
      const s = -8 - (i % 2) * 5;
      const px = p0.x + p0.ux * s - p0.uz * lat, pz = p0.z + p0.uz * s + p0.ux * lat;
      v.place(px, pz, p0.h); v.visible = true; if (v.group) v.group.visible = true;
      R.rivals.push({ target: RIVAL_TARGET[i] + (R.def.index % 3) * 120, v, s, lat, pace: rv.pace * (1 + (R.def.index % 3) * 0.02), done: false, name: rv.name });
    });
  }
  _hideRivals(R) {
    for (const r of (R ? R.rivals : [])) { r.v.visible = false; if (r.v.group) r.v.group.visible = false; r.v.x = 1e5; r.v.z = 1e5; }
  }

  _clearCourse() {
    const R = this.race;
    this._holdNotes(false);
    const kids = this.raceGroup.children.slice();
    for (const k of kids) {
      this.raceGroup.remove(k);
      if (k.geometry) k.geometry.dispose();
      if (k.material) (Array.isArray(k.material) ? k.material : [k.material]).forEach(m => m.dispose());
      if (k.dispose) k.dispose();
    }
    if (R) {
      this.stats.barriersRemoved += R.barrierList.length;
      this._hideRivals(R);
    }
    if (this._routeSet && this.G.setRoute) { try { this.G.setRoute(null); } catch (e) { } this._routeSet = false; }
    this.race = null;
    if (this.hudEl && !this.hudEl.hidden) { this.hudEl.hidden = true; this._refreshFs(); }
  }

  quitRace() {
    if (!this.race) return;
    this.stats.quit++;
    this._clearCourse();
    if (this.resEl) this.resEl.hidden = true;
    if (this.G.ui && this.G.ui.toast) this.G.ui.toast('Corrida de drift de rua encerrada. As ruas foram liberadas.', 2000);
  }

  _refreshHud() {
    const R = this.race; if (!R) return;
    this.hudTxt.textContent = '🌀 ' + this.raceName(R.def) + ' · ' + R.place + 'º/4 · ' + Math.round(R.score) + ' pts · ' + R.elapsed.toFixed(1) + ' s';
  }

  _finish() {
    const R = this.race;
    if (R && R.state === 'racing') this._holdNotes(false);
    if (!R || R.state !== 'racing') return;
    R.state = 'finished';
    const perf = score => score; // pontuação de drift (ângulo, velocidade, duração, combo, arcos e cones)
    const tBonus = Math.max(0, Math.round((R.path.L / 14 - R.elapsed) * 25)); // tempo só desempata/soma pouco
    R.perf = Math.round(R.score) > 0 ? Math.round(R.score) + tBonus : 0; // sem derrapar = 0, nunca vence
    const rivalPerf = R.rivals.map(r => r.target);
    R.place = Math.min(4, 1 + rivalPerf.filter(v => v >= R.perf).length);
    void perf;
    const score = Math.round(R.score);
    const prize = PRIZE[R.place] || PRIZE[4];
    if (!R.paid) {
      R.paid = true;
      if (this.G.addMoney) this.G.addMoney(prize);
      this.stats.prizesPaid++;
      const fama = this.G.fama529 || (this.G.nov && this.G.nov.get && this.G.nov.get('fama529'));
      if (fama && fama.recordRace) { try { fama.recordRace({ category: 'drift', name: this.raceName(R.def), place: R.place, medal: R.place === 1 ? 'gold' : R.place === 2 ? 'silver' : R.place === 3 ? 'bronze' : 'none', prize, score, vehicleLabel: 'Drift de Rua' }); this.stats.fameRecords++; } catch (e) { } }
      const prev = this.progress.races[R.def.id];
      this.progress.races[R.def.id] = { bestPlace: prev ? Math.min(prev.bestPlace, R.place) : R.place, bestScore: prev ? Math.max(prev.bestScore, score) : score, runs: prev ? prev.runs + 1 : 1 };
      let bonus = 0;
      if (!this.progress.bonus && this.completedCount() === this.races.length) {
        this.progress.bonus = true; bonus = BONUS;
        if (this.G.addMoney) this.G.addMoney(BONUS);
        this.stats.bonusPaid++;
      }
      this._save();
      R.result = { place: R.place, score, prize, bonus };
    }
    this.stats.finished++;
    // remove barreiras e rivais já; cenário sai ao tocar Continuar (ou ao aceitar outra)
    this.stats.barriersRemoved += R.barrierList.length; R.barrierList = [];
    if (R.barrierMesh) R.barrierMesh.visible = false;
    this._hideRivals(R);
    if (this._routeSet && this.G.setRoute) { try { this.G.setRoute(null); } catch (e) { } this._routeSet = false; }
    this.hudEl.hidden = true;
    const rs = R.result;
    this.resPlace.textContent = rs.place + 'º lugar';
    this.resTxt.textContent = this.raceName(R.def) + ' · ' + rs.score + ' pts de drift · prêmio $' + rs.prize + (rs.bonus ? ' · Bônus das 10 ruas: +$' + rs.bonus : '') + ' · ' + this.completedCount() + '/10 ruas completas';
    this.resEl.hidden = false;
  }

  // ---------------- laço (chamado pelo t483, sem rAF próprio)
  update(dt) {
    const G = this.G;
    if (!G || !G.started || !G.player) return;
    dt = Math.max(0, Math.min(0.1, dt || 0));
    const px = G.player.x, pz = G.player.z;
    const R = this.race;
    if (!R) {
      if (!this.resEl.hidden) { this._hideInvite(); return; }
      let best = -1, bd = 1e9;
      this.races.forEach((r, i) => { const d = Math.hypot(px - r.pts[0][0], pz - r.pts[0][1]); if (d < bd) { bd = d; best = i; } });
      if (this.armed === best) { if (bd > HIDE) { this.armed = -1; if (this.declined === best) this.declined = -1; } }
      else if (bd <= SHOW) { this.armed = best; }
      const fest = document.getElementById('corr508Card');
      const vis = (e) => !!e && !e.hidden && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
      // outro convite/cartão de corrida visível (portal das provas de drift t528, cartão do festival): o nosso espera e aparece quando ele sumir
      const festOpen = vis(fest) || vis(document.getElementById('dr528PortalPrompt'));
      // recado da Solara visível: o convite espera o recado sumir (e some se um recado novo chegar com ele aberto)
      // qualquer recado no DOM (inclusive o que está saindo, classe "out") ou controles do alto ainda empurrados pelo recado: o convite espera
      if (!document.querySelector('.solNote')) this._unpushNotes();
      const pushed = ['topBar', 'topR'].some(id => { const e = document.getElementById(id); return !!e && !!e._np; });
      const noteOpen = !!document.querySelector('.solNote') || pushed;
      // t560: celular em pé ou deitado — o convite não some por causa de recado/controles empurrados: ele desce para baixo de tudo que estiver
      // no alto (recado, minimapa, #topBar, #topR, Tela inteira...), inclusive enquanto eles deslizam de volta (transition .3s)
      const portrait = (innerWidth <= 460 && innerHeight > innerWidth) || innerHeight <= 440; // celular em pé ou deitado
      const show = best >= 0 && bd <= HIDE && this.armed === best && this.declined !== best && !festOpen && (!noteOpen || portrait);
      if (show) {
        const d = this.races[best];
        if (this.invite !== best) {
          this.invTitle.textContent = '🌀 ' + this.raceName(d);
          const rec = this.progress.races[d.id];
          this.invSub.textContent = 'Drift de rua · ' + this.streetName(d) + (rec ? ' · melhor: ' + rec.bestPlace + 'º, ' + rec.bestScore + ' pts' : '') + ' · ' + this.completedCount() + '/10';
        }
        this.invite = best; if (this.invEl.hidden) { if (!portrait) this._unpushNotes(); this.invEl.hidden = false; this._refreshFs(); }
        this._placeInviteCompact(portrait);
      } else this._hideInvite();
      return;
    }
    if (R.state !== 'racing') return;
    R.elapsed += dt;
    const car = G.player.vehicle;
    const cx = car ? car.x : px, cz = car ? car.z : pz;
    // pontuação de drift (ângulo entre a velocidade e a frente do carro)
    if (car) {
      const sp = Math.hypot(car.vx || 0, car.vz || 0);
      let slip = 0;
      if (sp > 3) { const vh = Math.atan2(car.vx, car.vz); let d = vh - car.h; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; slip = Math.abs(d) * 180 / Math.PI; if (slip > 90) slip = 180 - slip; }
      R.slipDeg = slip;
      R.driftingNow = sp > 6 && slip > 10;
      if (R.driftingNow) { R.chain += sp * slip * dt * 0.35 * R.mult; R.grace = 1.2; if (R.chain > 900 * R.mult && R.mult < 5) R.mult++; }
      else { R.grace -= dt; if (R.grace <= 0 && R.chain > 0) { R.score += R.chain; R.chain = 0; R.mult = 1; } }
    }
    // bônus de arco e de cones: só contam enquanto o carro está derrapando de verdade
    const drifting = !!(car && R.driftingNow);
    if (drifting) {
      R.driftTime += dt;
      R.archList.forEach((a, i) => { if (!R.archHit.has(i) && Math.hypot(cx - a.x, cz - a.z) < 7) { R.archHit.add(i); const b = Math.round(150 * R.mult); R.archBonus += b; R.chain += b; } });
      R.coneList.forEach((c, i) => { if (!R.coneHit.has(i) && Math.hypot(cx - c.x, cz - c.z) < 3.4) { R.coneHit.add(i); const b = Math.round(40 * R.mult); R.coneBonus += b; R.chain += b; } });
    }
    // pontos de controle em ordem
    const cp = R.cps[R.cp - 1];
    if (cp && Math.hypot(cx - cp.x, cz - cp.z) < CP_R) { R.cp++; }
    // rivais
    let ahead = 0;
    for (const r of R.rivals) {
      if (!r.done) {
        r.s += r.pace * dt;
        if (r.s >= R.path.L) { r.done = true; r.finishT = R.elapsed; }
      }
      const p = atS(R.path, Math.max(0, r.s), r.lat * (r.s < 0 ? 1 : 0.6));
      r.v.x = p.x; r.v.z = p.z; r.v.h = p.h; r.v.y = surfaceY(p.x, p.z);
      if (r.v.sync) r.v.sync(dt);
      if (r.done) ahead++;
    }
    // posição aproximada durante a corrida
    let prog = 0, bd = 1e9;
    for (const g of R.path.segs) { const t = Math.max(0, Math.min(g.len, (cx - g.ax) * g.ux + (cz - g.az) * g.uz)); const d = Math.hypot(cx - (g.ax + g.ux * t), cz - (g.az + g.uz * t)); if (d < bd) { bd = d; prog = g.s0 + t; } }
    R.place = 1 + R.rivals.filter(r => !r.done && r.s > prog).length + ahead;
    // colisão suave com barreiras: empurra de volta para a rua, sem prender
    for (const b of R.barrierList) {
      const d = Math.hypot(cx - b.x, cz - b.z);
      if (d < 7.2 && car) {
        const nx = (cx - b.x) / (d || 1), nz = (cz - b.z) / (d || 1);
        const push = (7.2 - d) * 0.35;
        car.x += nx * push; car.z += nz * push;
        const vn = (car.vx || 0) * nx + (car.vz || 0) * nz;
        if (vn < 0) { car.vx -= vn * nx * 1.2; car.vz -= vn * nz * 1.2; if (car.vf) car.vf *= 0.6; }
        this.stats.softHits++;
      }
    }
    if (R.cp > R.cps.length) { R.score += R.chain; R.chain = 0; this._finish(); return; }
    this._hudT = (this._hudT || 0) + dt;
    if (this._hudT > 0.2) { this._hudT = 0; this._refreshHud(); }
  }

  // informações para testes
  debug() {
    const R = this.race;
    return {
      active: !!R, state: R ? R.state : null, race: R ? R.def.id : null, cp: R ? R.cp : 0, cps: R ? R.cps.length : 0,
      barriers: R ? R.barrierList.length : 0, barrierList: R ? R.barrierList.map(b => ({ x: b.x, z: b.z })) : [],
      cones: R ? R.coneCount : 0, arches: R ? R.archList.length : 0, arrows: R ? R.arrowCount : 0, gps: !!(R && R.gpsLine),
      place: R ? R.place : 0, score: R ? Math.round(R.score + R.chain) : 0, drifting: !!(R && R.driftingNow), archBonus: R ? R.archBonus : 0, coneBonus: R ? R.coneBonus : 0, result: R ? R.result || null : null,
      invite: this.invite, completed: this.completedCount(), bonus: !!this.progress.bonus, progress: JSON.parse(JSON.stringify(this.progress.races)),
      stats: Object.assign({}, this.stats), children: this.raceGroup.children.length,
    };
  }
}
