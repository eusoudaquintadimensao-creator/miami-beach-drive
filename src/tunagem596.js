// t596 (ACDM-88, pedido t592u): Oficina de Tunagem em duas colunas — DESEMPENHO (Motor, Exaustor, Suspensão, Turbina, Nitro)
// e VISUAL (Pintura, Rodas, Pára-choques, Spoiler, Adesivos, Neon).
// Integra com a oficina existente (tunagem521): reaproveita compras, preços, física e peças 3D já existentes, sem duplicar sistemas.
// Exaustor ganha níveis próprios (som/estouros e ponteira) e a Suspensão ganha altura real do chassi.
// Carregado SOMENTE depois de Jogar via src/t483.js (0 KB inicial). 100% DOM API (createElement/textContent). Nomes 100% originais.
import * as THREE from 'three';
import { Vehicle } from './vehicles.js';
import { SPOILERS, WHEELS, BODYKITS, EXHAUSTS, NEONS, PAINTS, PAINT_COLORS, DECALS } from './tunagem521.js';

const PERF_IDS = ['motor', 'exaustor', 'suspensao', 'turbina', 'nitro'];
const VIS_IDS = ['pintura', 'rodas', 'parachoques', 'spoiler', 'adesivos', 'neon'];
const MAXL = 4;
const PERF_DEF = {
  motor: { nome: 'Motor', desc: 'Velocidade máxima e aceleração', icon: '⚙️', src: 'motor', prices: [0, 350, 750, 1300, 2100] },
  exaustor: { nome: 'Exaustor', desc: 'Som, estouros do escapamento e ponteira', icon: '💨', prices: [0, 300, 640, 1100, 1700] },
  suspensao: { nome: 'Suspensão', desc: 'Altura, estabilidade e aderência', icon: '🔩', src: 'suspensao', prices: [0, 280, 620, 1100, 1750] },
  turbina: { nome: 'Turbina', desc: 'Arrancada e torque', icon: '🌀', src: 'turbo', prices: [0, 320, 700, 1250, 2000] },
  nitro: { nome: 'Nitro', desc: 'Potência, capacidade e recarga do nitro', icon: '🔥', src: 'nitro', prices: [0, 400, 850, 1500, 2400] },
};
const EXH_BY_LEVEL = ['stock', 'dual_chrome', 'quad_racing', 'titanium_blue', 'titanium_blue'];
const EXH_LEVEL_OF = { stock: 0, dual_chrome: 1, quad_racing: 2, titanium_blue: 3 };
const EXH_NAMES = ['Original', 'Esportivo (duplo)', 'Corrida (quádruplo)', 'Titânio (quádruplo azul)', 'Competição (estouros fortes)'];
const SUSP_HEIGHT = [0, -0.035, -0.07, -0.105, 0.12]; // níveis 1-3 rebaixam, nível 4 eleva (estilo alto)
const VIS_DEF = {
  pintura: { nome: 'Pintura', desc: 'Paleta de cores e acabamento' },
  rodas: { nome: 'Rodas', desc: 'Estilos e cores de aros' },
  parachoques: { nome: 'Pára-choques', desc: 'Estilos dianteiro e traseiro' },
  spoiler: { nome: 'Spoiler', desc: 'Aerofólios 3D' },
  adesivos: { nome: 'Adesivos', desc: 'Faixas e grafismos originais' },
  neon: { nome: 'Neon', desc: 'Cores e brilho sob o chassi' },
};
const BUMP_NAMES = { stock: 'Original', sport_lip: 'Esportivo dianteiro', aero_pro: 'Aero dianteiro + traseiro', hyper_full: 'Competição completo' };
const pick = (list, names) => list.map(x => ({ id: x.id, nome: (names && names[x.id]) || x.name, price: x.price || 0, css: x.css || null }));
const VIS_OPTS = {
  rodas: pick(WHEELS), parachoques: pick(BODYKITS, BUMP_NAMES), spoiler: pick(SPOILERS), adesivos: pick(DECALS), neon: pick(NEONS),
  cor: PAINT_COLORS.map(c => ({ id: c.id, nome: c.name, price: 0, css: c.css })),
  acabamento: pick(PAINTS),
};
const VIS_FIELD = { rodas: 'wheel', parachoques: 'bodykit', spoiler: 'spoiler', adesivos: 'decal', neon: 'neon' };
const IDS = {}; for (const k in VIS_OPTS) IDS[k] = new Set(VIS_OPTS[k].map(o => o.id));
const KEY_RE = /^[a-z0-9_]{1,32}$/;
const BAD = new Set(['__proto__', 'constructor', 'prototype']);
const lvlOk = (v) => Number.isInteger(v) && v >= 0 && v <= MAXL;

function fnv(str) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, '0'); }
const SIG_SALT = 'solara-tun596-v1-q4';
function defaultRec() {
  return { perf: { motor: 0, exaustor: 0, suspensao: 0, turbina: 0, nitro: 0 }, own: { motor: 0, exaustor: 0, suspensao: 0, turbina: 0, nitro: 0 }, owned: [] };
}
function recSig(cars) {
  const ks = Object.keys(cars).sort();
  return fnv(SIG_SALT + '|' + ks.map(k => { const r = cars[k]; return k + '=' + PERF_IDS.map(p => r.perf[p] + '/' + r.own[p]).join(',') + ',' + r.owned.slice().sort().join(','); }).join(';'));
}
// valida um registro: campos conhecidos, níveis inteiros 0..4, nível escolhido <= nível comprado, opções da lista branca
function sanitizeRec(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const ks = Object.keys(raw);
  if (ks.length !== 3 || !ks.includes('perf') || !ks.includes('own') || !ks.includes('owned')) return null;
  const r = defaultRec();
  for (const grp of ['perf', 'own']) {
    const o = raw[grp];
    if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
    const ok = Object.keys(o);
    if (ok.length !== PERF_IDS.length) return null;
    for (const p of ok) { if (!PERF_IDS.includes(p) || !lvlOk(o[p])) return null; r[grp][p] = o[p]; }
  }
  for (const p of PERF_IDS) if (r.perf[p] > r.own[p]) return null;
  if (!Array.isArray(raw.owned) || raw.owned.length > 80) return null;
  for (const t of raw.owned) {
    if (typeof t !== 'string' || t.length > 40) return null;
    const i = t.indexOf(':'); if (i <= 0) return null;
    const c = t.slice(0, i), id = t.slice(i + 1);
    if (!IDS[c] || !IDS[c].has(id)) return null;
    if (!r.owned.includes(t)) r.owned.push(t);
  }
  return r;
}
const el = (tag, cls, txt, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (parent) parent.appendChild(e); return e; };
const isCar = (v) => !!(v && v.body && v.spec && !v.spec.boat && v.type !== 'moto' && !v.spec.heli && !v.spec.plane);
const money = (n) => '$' + Math.round(n).toLocaleString('pt-BR');

export class Tunagem596 {
  constructor(G) {
    this.G = G;
    this.isNeon = !!(G.isNeon || (G.SAVE_KEY && String(G.SAVE_KEY).startsWith('nd-')) || /neon/i.test(document.title || ''));
    this.storeKey = this.isNeon ? 'nd-tun596-v1' : 'mbd-tun596-v1';
    this.accent = this.isNeon ? '#29f0ff' : '#ffb800';
    this.cars = Object.create(null);
    this.rejected = 0;
    this.shown = false; this.sel = null;
    this.stats = { opens: 0, buys: 0, selects: 0, pops: 0, closes: 0 };
    this._tick = 0; this._lastSync = new Map();
    this._load();
    this._css(); this._buildUI();
    this._hook();
    G.tunagem596 = this;
  }

  // ------------------------------------------------------------ persistência (limites + assinatura)
  _load() {
    this.cars = Object.create(null);
    let raw = null;
    try { raw = localStorage.getItem(this.storeKey); } catch (e) { return false; }
    if (!raw) return true;
    try {
      if (raw.length > 200000) throw new Error('grande');
      const p = JSON.parse(raw);
      if (!p || typeof p !== 'object' || Array.isArray(p) || p.v !== 1 || !p.cars || typeof p.cars !== 'object' || Array.isArray(p.cars) || typeof p.sig !== 'string') throw new Error('formato');
      const keys = Object.keys(p.cars);
      if (keys.length > 300) throw new Error('muitos');
      const clean = Object.create(null);
      for (const k of keys) {
        if (BAD.has(k) || !KEY_RE.test(k)) throw new Error('chave');
        const r = sanitizeRec(p.cars[k]);
        if (!r) throw new Error('registro');
        clean[k] = r;
      }
      if (p.sig !== recSig(clean)) throw new Error('assinatura');
      this.cars = clean;
      return true;
    } catch (e) { this.rejected++; this.cars = Object.create(null); this._save(); return false; }
  }
  _save() { try { localStorage.setItem(this.storeKey, JSON.stringify({ v: 1, cars: this.cars, sig: recSig(this.cars) })); } catch (e) { } }
  reloadFromStorage() { const ok = this._load(); this._lastSync.clear(); this._applyAll(); if (this.shown) this._render(); return ok; }

  T() { return this.G._tun521 || null; }
  keyOf(v) { const T = this.T(); if (T) return T.getCarKey(v); if (!v || !v.type) return 'sport'; return String(v.type).toLowerCase().replace(/[^a-z0-9_]/g, '') || 'sport'; }
  car() {
    const T = this.T();
    if (T && T._targetCar && isCar(T._targetCar) && T.open) return T._targetCar;
    const pv = this.G.player && this.G.player.vehicle;
    if (isCar(pv)) return pv;
    if (T && T._targetCar && isCar(T._targetCar)) return T._targetCar;
    return isCar(this.G.sigCar) ? this.G.sigCar : null;
  }
  // registro do veículo; na primeira vez herda o que já foi comprado na oficina antiga (sem cobrar de novo)
  rec(key, v) {
    if (typeof key !== 'string' || !KEY_RE.test(key) || BAD.has(key)) return defaultRec();
    if (Object.prototype.hasOwnProperty.call(this.cars, key)) return this.cars[key];
    const r = defaultRec();
    const T = this.T();
    if (T && T.cars && Object.prototype.hasOwnProperty.call(T.cars, key)) {
      const d = T.cars[key];
      try {
        for (const p of PERF_IDS) { const s = PERF_DEF[p].src; if (s && d.perf && lvlOk(d.perf[s])) { r.perf[p] = d.perf[s]; r.own[p] = d.perf[s]; } }
        const ex = d.vis && EXH_LEVEL_OF[d.vis.exhaust]; if (ex) { r.perf.exaustor = ex; r.own.exaustor = ex; }
      } catch (e) { }
    }
    this.cars[key] = r; this._save();
    return r;
  }

  // ------------------------------------------------------------ compras / seleção
  _money() { return (this.G.save && typeof this.G.save.money === 'number' && Number.isFinite(this.G.save.money)) ? this.G.save.money : 0; }
  _pay(price) {
    if (!(price > 0)) return true;
    if (this._money() < price) { if (this.G.ui && this.G.ui.toast) this.G.ui.toast('Saldo insuficiente (' + money(price) + '). Vença corridas para ganhar mais!', 2400); return false; }
    if (this.G.addMoney) this.G.addMoney(-price); else this.G.save.money -= price;
    if (this.G.save.money < 0) this.G.save.money = 0;
    if (this.G.persist) this.G.persist();
    return true;
  }
  // sobe um nível (compra o próximo) — ou, se 'lvl' for informado e já comprado, seleciona esse nível
  upgrade(item, lvl) {
    if (!PERF_IDS.includes(item)) return { ok: false, reason: 'item' };
    const v = this.car(); const key = this.keyOf(v); const r = this.rec(key, v);
    let target;
    if (lvl === undefined || lvl === null) target = r.own[item] + 1;
    else { if (!lvlOk(lvl)) return { ok: false, reason: 'nivel' }; target = lvl; }
    if (target > MAXL) return { ok: false, reason: 'max' };
    if (target <= r.own[item]) { r.perf[item] = target; this.stats.selects++; }
    else {
      if (target !== r.own[item] + 1) return { ok: false, reason: 'ordem' };
      const price = PERF_DEF[item].prices[target];
      if (!this._pay(price)) return { ok: false, reason: 'funds', price };
      r.own[item] = target; r.perf[item] = target; this.stats.buys++;
    }
    this._save(); this._applyAll(true);
    if (item === 'exaustor' && v && this.T() && r.perf.exaustor > 0) { try { this.T().triggerBackfireSequence(v, 2); } catch (e) { } }
    if (this.shown) this._render();
    return { ok: true, level: r.perf[item], owned: r.own[item], money: this._money() };
  }
  choose(cat, id) {
    if (typeof cat !== 'string' || !IDS[cat] || typeof id !== 'string' || !IDS[cat].has(id)) return { ok: false, reason: 'opcao' };
    const v = this.car(); const key = this.keyOf(v); const r = this.rec(key, v);
    const T = this.T(); if (!T) return { ok: false, reason: 'oficina' };
    const tok = cat + ':' + id;
    const list = VIS_OPTS[cat]; const opt = list.find(o => o.id === id);
    const free = cat === 'cor' || (opt && opt.price === 0);
    if (!free && !r.owned.includes(tok)) {
      // já comprado na oficina antiga? então não cobra de novo
      const d = T.getCarData(key);
      const legacyTok = cat === 'acabamento' ? 'paint:' + id : (VIS_FIELD[cat] ? VIS_FIELD[cat] + ':' + id : null);
      const legacy = legacyTok && Array.isArray(d.owned) && d.owned.includes(legacyTok);
      if (!legacy && !this._pay(opt.price)) return { ok: false, reason: 'funds', price: opt.price };
      r.owned.push(tok); this.stats.buys++;
    } else this.stats.selects++;
    const d = T.getCarData(key);
    if (cat === 'cor') d.vis.color = id;
    else if (cat === 'acabamento') { d.vis.paint = id; if (!d.owned.includes('paint:' + id)) d.owned.push('paint:' + id); d.owned.sort(); }
    else { const f = VIS_FIELD[cat]; d.vis[f] = id; const lt = f + ':' + id; if (!d.owned.includes(lt)) d.owned.push(lt); d.owned.sort(); }
    T._saveStore();
    this._save(); this._applyAll(true);
    if (this.shown) this._render();
    return { ok: true, equipped: id, money: this._money() };
  }
  current(cat) {
    const T = this.T(); const v = this.car(); if (!T) return null;
    const d = T.getCarData(this.keyOf(v));
    if (cat === 'cor') return d.vis.color; if (cat === 'acabamento') return d.vis.paint;
    return d.vis[VIS_FIELD[cat]];
  }

  // ------------------------------------------------------------ aplicação no veículo
  _applyAll(force) {
    const G = this.G; const list = (G.vehicles || []).slice();
    const pv = G.player && G.player.vehicle; if (pv && !list.includes(pv)) list.push(pv);
    const tc = this.T() && this.T()._targetCar; if (tc && !list.includes(tc)) list.push(tc);
    for (const v of list) if (isCar(v) && !v.npc) this._applyTo(v, force);
  }
  _applyTo(v, force) {
    const key = this.keyOf(v);
    if (!Object.prototype.hasOwnProperty.call(this.cars, key)) return;
    const r = this.cars[key];
    const T = this.T();
    const sig = key + '|' + PERF_IDS.map(p => r.perf[p]).join(',');
    if (!force && v._t596Sig === sig && v._t596Group && v._t596Group.parent) return;
    if (T) {
      const d = T.getCarData(key);
      let changed = false;
      const map = { motor: 'motor', turbina: 'turbo', suspensao: 'suspensao', nitro: 'nitro' };
      for (const p in map) { if (r.own[p] > 0 && d.perf[map[p]] !== r.perf[p]) { d.perf[map[p]] = r.perf[p]; changed = true; } }
      const ex = EXH_BY_LEVEL[r.perf.exaustor];
      if (r.own.exaustor > 0 && d.vis.exhaust !== ex) { d.vis.exhaust = ex; changed = true; }
      if (r.own.exaustor > 0 && Array.isArray(d.owned)) { const et = 'exhaust:' + ex; if (!d.owned.includes(et)) { d.owned.push(et); changed = true; } }
      // reaplica opções visuais compradas aqui se a oficina antiga não as tiver mais (e mantém a lista de possuídos ordenada, como a assinatura dela exige)
      if (Array.isArray(d.owned)) {
        for (const tok of r.owned) {
          const i = tok.indexOf(':'); const c = tok.slice(0, i), id = tok.slice(i + 1);
          const f = c === 'acabamento' ? 'paint' : VIS_FIELD[c]; if (!f) continue;
          const lt = f + ':' + id;
          if (!d.owned.includes(lt)) { d.owned.push(lt); changed = true; }
        }
        const so = d.owned.slice().sort();
        if (so.join('|') !== d.owned.join('|')) { d.owned = so; changed = true; }
      }
      if (changed || v._tun521AppliedKey !== key || force) { try { T.applyAllToVehicle(v); } catch (e) { } }
      if (changed) T._saveStore();
    }
    // ponteira extra do Exaustor nível 4 (competição): duas ponteiras largas cromadas
    if (v._t596Group && v._t596Group.parent) v._t596Group.parent.remove(v._t596Group);
    v._t596Group = null;
    if (r.perf.exaustor >= 4) {
      const g = new THREE.Group(); g.name = 't596_exaustor';
      const m = new THREE.MeshStandardMaterial({ color: 0xc9d3e0, metalness: 0.95, roughness: 0.15 });
      const inner = new THREE.MeshStandardMaterial({ color: 0x1a1d24, metalness: 0.4, roughness: 0.5 });
      let tail = -2.1, y = 0.35;
      try { const bb = new THREE.Box3().setFromObject(v.body); const inv = v.body.matrixWorld.clone().invert(); bb.applyMatrix4(inv); if (Number.isFinite(bb.min.z)) { tail = bb.min.z; y = Math.max(0.25, bb.min.y + 0.28); } } catch (e) { }
      for (const sx of [-0.42, 0.42]) {
        const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.34, 14), m); tip.rotation.x = Math.PI / 2; tip.position.set(sx, y, tail - 0.1); tip.name = 't596_ponteira'; g.add(tip);
        const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.02, 14), inner); hole.rotation.x = Math.PI / 2; hole.position.set(sx, y, tail - 0.275); g.add(hole);
      }
      v.body.add(g); v._t596Group = g;
    }
    v._t596Sig = sig; v._t596Key = key;
  }

  _hook() {
    if (Vehicle.prototype._t596Hooked) return;
    Vehicle.prototype._t596Hooked = true;
    const self = this;
    const os = Vehicle.prototype.sync;
    Vehicle.prototype.sync = function (dt) {
      os.call(this, dt);
      if (this.npc || !this._t596Key) return;
      const r = self.cars[this._t596Key]; if (!r) return;
      const s = r.perf.suspensao | 0;
      if (s > 0) this.body.position.y += SUSP_HEIGHT[s];
    };
    const od = Vehicle.prototype.drive;
    Vehicle.prototype.drive = function (dt, inp, others, t) {
      const wasThr = !!this._t596Thr;
      const res = od.call(this, dt, inp, others, t);
      if (!this.npc && this._t596Key && isCar(this)) {
        const r = self.cars[this._t596Key];
        const thr = !!(inp && inp.y > 0.3);
        if (r && r.perf.exaustor > 0) {
          const lvl = r.perf.exaustor;
          // ao tirar o pé do acelerador, e às vezes em alta rotação: estouros (mais frequentes nos níveis altos)
          const lift = wasThr && !thr && Math.abs(this.vf || 0) > 3;
          const high = thr && (this.vf || 0) > 14 && Math.random() < dt * 0.12 * lvl;
          if (lift || high) {
            const T = self.T();
            if (T) { try { T.triggerBackfireSequence(this, lift ? Math.min(4, 1 + Math.floor(lvl / 2) + (lvl >= 4 ? 1 : 0)) : 1); } catch (e) { } }
            self.stats.pops++;
          }
        }
        this._t596Thr = thr;
      }
      return res;
    };
  }

  // ------------------------------------------------------------ interface em duas colunas
  _css() {
    if (document.getElementById('t596css')) return;
    const s = document.createElement('style'); s.id = 't596css'; const a = this.accent;
    s.textContent = [
      '#t596{position:fixed;top:0;right:0;bottom:0;width:min(660px,58vw);z-index:89;display:flex;flex-direction:column;background:linear-gradient(180deg,rgba(16,20,30,.96),rgba(10,13,20,.97));color:#eef2fa;border-left:1px solid rgba(255,255,255,.14);font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;box-shadow:-10px 0 34px rgba(0,0,0,.5)}',
      '#t596[hidden]{display:none!important}',
      '#t596 header{display:flex;align-items:center;gap:8px;padding:8px 10px;background:rgba(30,36,48,.9);border-bottom:1px solid rgba(255,255,255,.1)}',
      '#t596 header b{flex:1;font-size:15px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '#t596 .money{font-size:13px;font-weight:800;padding:3px 9px;border-radius:999px;background:rgba(22,199,104,.22);color:#5ef2a0;border:1px solid rgba(94,242,160,.35)}',
      '#t596X{width:40px;height:40px;min-width:32px;min-height:32px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(255,60,90,.28);color:#fff;font-size:20px;font-weight:700;cursor:pointer;line-height:1}',
      '#t596 .cols{flex:1;display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:8px;overflow:auto;min-height:0}',
      '#t596 .col{display:flex;flex-direction:column;gap:5px;min-width:0;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:6px}',
      '#t596 h3{margin:2px 4px 4px;font-size:13px;letter-spacing:1.2px;color:' + a + '}',
      '#t596 button{font:inherit;color:inherit;cursor:pointer}',
      '#t596 .it{display:flex;align-items:center;gap:6px;text-align:left;padding:7px 8px;min-height:38px;border-radius:9px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.06);font-size:13.5px;font-weight:700}',
      '#t596 .it.on{border-color:' + a + ';background:rgba(255,184,0,.16)}',
      '#t596 .it small{margin-left:auto;font-weight:600;font-size:11px;opacity:.8;white-space:nowrap}',
      '#t596 .det{margin-top:4px;padding:6px;border-radius:9px;background:rgba(0,0,0,.25);border:1px dashed rgba(255,255,255,.14);display:flex;flex-direction:column;gap:5px}',
      '#t596 .det p{margin:0;font-size:11.5px;opacity:.85}',
      '#t596 .lv{display:flex;gap:4px;flex-wrap:wrap}',
      '#t596 .lv button{flex:1;min-width:34px;min-height:32px;border-radius:8px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);font-weight:800;font-size:12px}',
      '#t596 .lv button.cur{border-color:' + a + ';background:rgba(255,184,0,.25)}',
      '#t596 .lv button.lock{opacity:.55}',
      '#t596 .buy{min-height:34px;border-radius:9px;border:1px solid rgba(120,255,180,.4);background:linear-gradient(135deg,#18b865,#0f8f4c);color:#fff;font-weight:800;font-size:12.5px}',
      '#t596 .buy:disabled{opacity:.5}',
      '#t596 .ops{display:grid;grid-template-columns:repeat(2,1fr);gap:4px}',
      '#t596 .ops button{min-height:32px;border-radius:8px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.07);font-size:11.5px;padding:4px 5px;text-align:left}',
      '#t596 .ops button.cur{border-color:' + a + ';background:rgba(255,184,0,.22)}',
      '#t596 .sw{display:grid;grid-template-columns:repeat(5,1fr);gap:5px}',
      '#t596 .sw button{height:30px;min-height:28px;border-radius:7px;border:2px solid rgba(255,255,255,.22);padding:0}',
      '#t596 .sw button.cur{border-color:#fff;box-shadow:0 0 0 2px ' + a + '}',
      '#t596 .sub{font-size:11px;font-weight:800;letter-spacing:.5px;opacity:.8;margin-top:2px}',
      '#t596 footer{display:flex;gap:6px;padding:6px 8px;border-top:1px solid rgba(255,255,255,.1);background:rgba(24,28,38,.9)}',
      '#t596 footer button{flex:1;min-height:36px;border-radius:9px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);font-weight:700;font-size:13px}',
      '#t596 footer .go{background:#3f6b4a;border-color:#6fae7e}',
      'body.t596Open #tun521Panel{display:none!important}','body.t596Open #tun521Top{display:none!important}',
      '@media (max-width:700px) and (orientation:portrait){#t596{top:auto;left:0;right:0;width:auto;height:58%;border-left:0;border-top:1px solid rgba(255,255,255,.18)}#t596 .it{font-size:12.5px;padding:6px}#t596 .ops{grid-template-columns:1fr}}',
      '@media (max-height:460px) and (orientation:landscape){#t596{width:min(560px,64vw)}#t596 header{padding:4px 8px}#t596 .it{min-height:32px;padding:4px 7px;font-size:12.5px}#t596 .cols{padding:5px;gap:6px}}',
    ].join('');
    document.head.appendChild(s);
  }
  _buildUI() {
    if (document.getElementById('t596')) { this.root = document.getElementById('t596'); return; }
    const r = el('div'); r.id = 't596'; r.hidden = true; r.setAttribute('role', 'dialog'); r.setAttribute('aria-label', 'Oficina de Tunagem');
    const hd = el('header', null, null, r);
    el('b', null, '🔧 Oficina de Tunagem', hd);
    this.moneyEl = el('span', 'money', '$0', hd);
    const x = el('button', null, '×', hd); x.id = 't596X'; x.type = 'button'; x.setAttribute('aria-label', 'Fechar oficina'); x.onclick = () => this.close();
    const cols = el('div', 'cols', null, r);
    this.colP = el('section', 'col', null, cols); this.colP.dataset.col = 'desempenho'; this.colP.setAttribute('aria-label', 'Desempenho');
    this.colV = el('section', 'col', null, cols); this.colV.dataset.col = 'visual'; this.colV.setAttribute('aria-label', 'Visual');
    const ft = el('footer', null, null, r);
    const sk = el('button', null, '🎨 Skins 3D', ft); sk.type = 'button'; sk.id = 't596Skins';
    sk.onclick = () => { const S = this.G.skins590 || (this.G.nov && this.G.nov.get('skins590')); this._hide(); if (S && S.openStudio) { try { S.openStudio('oficina'); } catch (e) { } } };
    const go = el('button', 'go', '🚗 Dirigir agora', ft); go.type = 'button'; go.onclick = () => this.close();
    document.body.appendChild(r);
    this.root = r;
    window.addEventListener('keydown', (e) => { if (e.code === 'Escape' && this.shown) { e.preventDefault(); e.stopPropagation(); this.close(); } }, true);
  }
  _show() {
    if (this.shown) return;
    this.shown = true; this.stats.opens++;
    this.root.hidden = false; document.body.classList.add('t596Open');
    this._render();
  }
  _hide() {
    if (!this.shown) return;
    this.shown = false; this.root.hidden = true; document.body.classList.remove('t596Open');
  }
  close() {
    this.stats.closes++;
    this._hide();
    const T = this.T(); if (T && T.open) { try { T.closeGarage(); } catch (e) { } }
  }
  select(item) { if (!PERF_IDS.includes(item) && !VIS_IDS.includes(item)) return false; this.sel = item; this._render(); return true; }

  _render() {
    const v = this.car(); const key = this.keyOf(v); const r = this.rec(key, v);
    this.moneyEl.textContent = money(this._money());
    const cp = this.colP, cv = this.colV;
    cp.textContent = ''; cv.textContent = '';
    el('h3', null, 'DESEMPENHO', cp);
    for (const p of PERF_IDS) {
      const d = PERF_DEF[p];
      const b = el('button', 'it' + (this.sel === p ? ' on' : ''), null, cp); b.type = 'button'; b.dataset.item = p;
      el('span', null, d.icon, b); el('span', null, d.nome, b); el('small', null, 'Nível ' + r.perf[p] + '/' + MAXL, b);
      b.onclick = () => this.select(p);
      if (this.sel === p) this._detailPerf(cp, p, r);
    }
    el('h3', null, 'VISUAL', cv);
    for (const c of VIS_IDS) {
      const d = VIS_DEF[c];
      const b = el('button', 'it' + (this.sel === c ? ' on' : ''), null, cv); b.type = 'button'; b.dataset.item = c;
      el('span', null, d.nome, b);
      const cur = c === 'pintura' ? this.current('cor') : this.current(c);
      const opts = c === 'pintura' ? VIS_OPTS.cor : VIS_OPTS[c];
      const o = opts.find(x => x.id === cur);
      el('small', null, o ? o.nome : '', b);
      b.onclick = () => this.select(c);
      if (this.sel === c) this._detailVis(cv, c);
    }
  }
  _detailPerf(parent, p, r) {
    const d = PERF_DEF[p]; const box = el('div', 'det', null, parent); box.dataset.det = p;
    el('p', null, d.desc, box);
    const lv = el('div', 'lv', null, box);
    for (let i = 0; i <= MAXL; i++) {
      const owned = i <= r.own[p];
      const b = el('button', (i === r.perf[p] ? 'cur' : '') + (owned ? '' : ' lock'), String(i), lv); b.type = 'button'; b.dataset.lvl = String(i);
      b.title = owned ? 'Selecionar nível ' + i : 'Nível ' + i + ' bloqueado';
      b.disabled = !owned;
      b.onclick = () => this.upgrade(p, i);
    }
    if (p === 'exaustor') el('p', null, 'Ponteira: ' + EXH_NAMES[r.perf.exaustor], box);
    if (p === 'suspensao') el('p', null, 'Altura: ' + (r.perf.suspensao === 0 ? 'original' : r.perf.suspensao === 4 ? 'elevada' : 'rebaixada ' + r.perf.suspensao), box);
    if (r.own[p] < MAXL) {
      const nx = r.own[p] + 1; const price = d.prices[nx];
      const b = el('button', 'buy', 'Comprar nível ' + nx + ' · ' + money(price), box); b.type = 'button'; b.dataset.buy = p;
      b.disabled = this._money() < price;
      b.onclick = () => this.upgrade(p);
    } else el('p', null, 'Todos os níveis comprados ✓', box);
  }
  _detailVis(parent, c) {
    const box = el('div', 'det', null, parent); box.dataset.det = c;
    el('p', null, VIS_DEF[c].desc, box);
    const v = this.car(); const r = this.rec(this.keyOf(v), v);
    const T = this.T(); const d = T ? T.getCarData(this.keyOf(v)) : null;
    const addOps = (cat, cls) => {
      const g = el('div', cls, null, box); const cur = this.current(cat);
      for (const o of VIS_OPTS[cat]) {
        const b = el('button', o.id === cur ? 'cur' : '', null, g); b.type = 'button'; b.dataset.cat = cat; b.dataset.opt = o.id;
        if (cat === 'cor') { b.style.background = o.css; b.title = o.nome; b.setAttribute('aria-label', o.nome); }
        else {
          if (o.css && cat === 'neon') { const i = el('i', null, null, b); i.style.cssText = 'display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:5px;background:' + o.css; }
          const legacyTok = cat === 'acabamento' ? 'paint:' + o.id : (VIS_FIELD[cat] ? VIS_FIELD[cat] + ':' + o.id : null);
          const owned = o.price === 0 || r.owned.includes(cat + ':' + o.id) || (d && legacyTok && d.owned.includes(legacyTok));
          b.appendChild(document.createTextNode(o.nome + (o.id === cur ? ' ✓' : owned ? '' : ' · ' + money(o.price))));
        }
        b.onclick = () => this.choose(cat, o.id);
      }
    };
    if (c === 'pintura') { el('div', 'sub', 'COR', box); addOps('cor', 'sw'); el('div', 'sub', 'ACABAMENTO', box); addOps('acabamento', 'ops'); }
    else addOps(c, 'ops');
  }

  update(dt) {
    this._tick++;
    const T = this.T();
    const tOpen = !!(T && T.open);
    const skinsOpen = !!(this.G.skins590 && this.G.skins590.open);
    if (tOpen && !this.shown && !skinsOpen) this._show();
    else if (!tOpen && this.shown) this._hide();
    if (this.shown && (this._tick % 15) === 0) { const m = money(this._money()); if (this.moneyEl.textContent !== m) this.moneyEl.textContent = m; }
    if ((this._tick % 10) === 0) this._applyAll(false);
  }

  debug() {
    const v = this.car(); const key = this.keyOf(v);
    const r = Object.prototype.hasOwnProperty.call(this.cars, key) ? this.cars[key] : null;
    const parts = [];
    if (v) { if (v._tun521Group) v._tun521Group.traverse(o => { if (o.name) parts.push(o.name); }); if (v._tun521Under) v._tun521Under.traverse(o => { if (o.name) parts.push(o.name); }); if (v._tun521WheelOverlays && v._tun521WheelOverlays.length) parts.push('tun_wheel_overlays:' + v._tun521WheelOverlays.length); if (v._t596Group) parts.push('t596_exaustor'); }
    let paint = null;
    if (v && v.body) v.body.traverse(o => { if (!paint && o.isMesh && o.material && o.material.color && !Array.isArray(o.material) && o.material.isMeshStandardMaterial && !o.material.map && o.material.roughness < 0.9 && !(o.name || '').startsWith('tun_')) paint = { hex: '#' + o.material.color.getHexString(), metalness: +o.material.metalness.toFixed(2), roughness: +o.material.roughness.toFixed(2) }; });
    const T = this.T();
    return {
      shown: this.shown, sel: this.sel, key, rec: r ? JSON.parse(JSON.stringify(r)) : null, rejected: this.rejected, storeKey: this.storeKey,
      tun: T ? JSON.parse(JSON.stringify(T.getCarData(key))) : null, parts, paint, bodyY: v ? +v.body.position.y.toFixed(3) : null, stats: Object.assign({}, this.stats), money: this._money(),
    };
  }
}
