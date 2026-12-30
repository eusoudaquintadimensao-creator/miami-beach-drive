// ACDM-97: Animais de Poder — cada avatar tem um animal de poder (tigre, lobo, raposa, urso, águia ou coruja) que ele chama,
// que o acompanha pela cidade e que pode ser jogado: troque para o animal (correr/pular; águia e coruja voam, sobem, descem,
// planam e pousam) e volte para o avatar. Dirigindo, águia e coruja voam à frente como guia; os terrestres correm ao lado
// em baixa velocidade e somem com suavidade quando o carro acelera.
// Carregado DEPOIS do JOGAR pelo hub src/t483.js (lazy, 0 KB no download inicial); os modelos (src/animais97m.js) só
// são baixados ao chamar o animal pela 1ª vez. Modelos 100% procedurais (sem arquivos de terceiros).
// Conteúdo para todas as idades: os animais não atacam ninguém (só uivam, rugem baixinho, piam, pulam e planam).
// Segurança: só DOM API (createElement/textContent), sem innerHTML com dados, sem eval, sem rede; escolhas salvas no
// localStorage com lista branca de ids; troca bloqueada em corridas/missões (sem atalhos de trapaça).
import * as THREE from 'three';
import { clamp, lerp, angDiff } from './util.js';
import { WATER_Y, BOUNDS, surfaceY, walkable, collide, rayBlock } from './world.js';
import { AVATARS } from './avatar.js';

const IS_NEON = /neon/i.test(document.title || '');
const STORE = 'animais97v1';
export const ESP97 = ['lobo', 'tigre', 'raposa', 'urso', 'aguia', 'coruja'];
const NSKIN = { lobo: 3, tigre: 3, raposa: 3, urso: 3, aguia: 3, coruja: 3 };
const AVE = { aguia: true, coruja: true };
const ICON = { lobo: '🐺', tigre: '🐯', raposa: '🦊', urso: '🐻', aguia: '🦅', coruja: '🦉' };
const NOME = { lobo: 'Lobo', tigre: 'Tigre', raposa: 'Raposa', urso: 'Urso', aguia: 'Águia', coruja: 'Coruja' };
const SKIN_NOMES = {
  lobo: ['Cinzento', 'Ártico', 'Negro'], tigre: ['Bengala', 'Branco', 'Dourado'], raposa: ['Vermelha', 'Ártica', 'Prateada'],
  urso: ['Pardo', 'Polar', 'Negro'], aguia: ['Cabeça branca', 'Dourada', 'Harpia'], coruja: ['Das neves', 'Parda', 'Orelhuda'],
};
const ACAO = { lobo: 'Uivar', tigre: 'Rugir', raposa: 'Latir', urso: 'Rugir', aguia: 'Piar', coruja: 'Piar' };
// arquétipo de cada avatar: [animal, pelagem]
export const MAPA97 = {
  ela: ['raposa', 0], ele: ['lobo', 0], marisol: ['aguia', 0], teia: ['tigre', 0], solar: ['aguia', 1], colosso: ['urso', 0],
  sentinela: ['lobo', 1], ferreo: ['coruja', 0], tita: ['urso', 1], atlas: ['tigre', 2], custom_f: ['coruja', 2], custom_m: ['lobo', 2], maya: ['coruja', 1],
  sky_colosso: ['urso', 2], sky_iris: ['coruja', 2], sky_kaua: ['raposa', 1], sky_nuno: ['aguia', 2], sky_jaci: ['aguia', 1],
  sky_lumi: ['coruja', 0], sky_dara: ['tigre', 1], sky_rafael: ['aguia', 0], sky_bia: ['lobo', 0],
};
// tamanho, velocidades e câmera por espécie (o modelo já vem na escala certa)
const SPEC = {
  lobo: { walk: 4.6, run: 12.5, jump: 7.2, r: 0.4, len: 1.15, camD: 3.9, camY: 0.9 },
  tigre: { walk: 4.4, run: 13.5, jump: 7.6, r: 0.55, len: 1.7, camD: 4.8, camY: 1.05 },
  raposa: { walk: 3.8, run: 10.5, jump: 6.6, r: 0.28, len: 0.7, camD: 3.0, camY: 0.6 },
  urso: { walk: 4.0, run: 10.5, jump: 5.6, r: 0.6, len: 1.5, camD: 4.8, camY: 1.2 },
  aguia: { walk: 1.4, fly: 22, slow: 6, r: 0.35, camD: 4.3, camY: 0.5 },
  coruja: { walk: 1.3, fly: 17, slow: 4.5, r: 0.3, camD: 3.7, camY: 0.5 },
};
const VALID_ID = /^[a-z0-9_]{1,24}$/;

export class Animais97 {
  constructor(G) {
    this.G = G; this.t = 0; this.on = false; this.mode = 'follow'; this.a = null; this.M = null; this.cur = null;
    this.appear = 0; this.hideK = 1; this.busy = false; this._cool = 0; this._placeT = 0; this._selT = 0;
    this.st = { speed: 0, phase: 0, t: 0, air: false, perched: false, flap: 0.5, pitch: 0, bank: 0, look: 0, howl: 0, jaw: 0, sit: 0, happy: false, slope: 0 };
    this.A = { x: 0, y: 0, z: 0, h: 0, vx: 0, vz: 0, vy: 0, air: false, perched: false, grounded: true, swim: false };
    this.holdUp = false; this.holdDown = false; this.keys = new Set(); this._idle = 0; this._act = 0; this._userCam = 0; this._lastYaw = null; this._runHold = 0;
    this.stats = { calls: 0, swaps: 0, backs: 0, builds: 0, blocked: 0 };
    this._tmp = new THREE.Vector3(); this._cp = new THREE.Vector3(); this._camInit = false;
    this._loadPrefs(); this._buildUI(); this._bindKeys();
    G.animais97 = this; try { window.__animais97 = this; } catch (e) { }
  }

  // ------------------------------------------------------------- preferências (lista branca)
  _loadPrefs() {
    const out = { a: {}, s: {} };
    try {
      const raw = localStorage.getItem(STORE);
      if (raw && raw.length < 4000) {
        const o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          if (o.a && typeof o.a === 'object') for (const k of Object.keys(o.a).slice(0, 64)) if (VALID_ID.test(k) && ESP97.includes(o.a[k])) out.a[k] = o.a[k];
          if (o.s && typeof o.s === 'object') for (const k of ESP97) { const v = o.s[k]; if (Number.isInteger(v) && v >= 0 && v < NSKIN[k]) out.s[k] = v; }
        }
      }
    } catch (e) { }
    this.prefs = out;
  }
  _savePrefs() { try { localStorage.setItem(STORE, JSON.stringify(this.prefs)); } catch (e) { } }
  avatarId() { const id = this.G.hero && this.G.hero.id; return typeof id === 'string' && VALID_ID.test(id) ? id : 'ela'; }
  avatarName(id) { const A = AVATARS[id]; return (A && (A.label || A.name)) || 'Avatar'; }
  choice(id = this.avatarId()) {
    const def = MAPA97[id] || ['lobo', 0];
    const sp = this.prefs.a[id] || def[0];
    const skin = this.prefs.s[sp] != null ? this.prefs.s[sp] : (def[0] === sp ? def[1] : 0);
    return { sp, skin };
  }
  setPref(id, sp, skin) {
    if (!VALID_ID.test(String(id)) || !ESP97.includes(sp)) return false;
    this.prefs.a[id] = sp;
    if (Number.isInteger(skin) && skin >= 0 && skin < NSKIN[sp]) this.prefs.s[sp] = skin;
    this._savePrefs(); this._selDirty = true;
    if (this.on && id === this.avatarId()) this._rebuild();
    return true;
  }

  // ------------------------------------------------------------- chamar / guardar
  canPlay() { const G = this.G; return !!(G.started && !G.paused); }
  async summon() {
    if (this.busy || !this.canPlay()) return false;
    if (this.on) return true;
    this.busy = true;
    try {
      if (!this.M) this.M = await import('./animais97m.js');
      this.on = true; this.mode = 'follow'; this.stats.calls++;
      this._build(true);
      const c = this.cur; this._toast(ICON[c.sp] + ' ' + this.M.PELAGENS[c.sp][c.skin].nome + ' chegou! Animal de poder de ' + this.avatarName(this.avatarId()) + ' · ' + (AVE[c.sp] ? 'voa com você' : 'acompanha você'));
      this._snd(c.sp); this._act = 1.6; this.st.happy = true;
      return true;
    } catch (e) { this.on = false; console.warn('animais97', e); return false; }
    finally { this.busy = false; this._refreshUI(); }
  }
  dismiss() {
    if (!this.on) return;
    if (this.mode === 'control') this.back();
    this.on = false; this._leaving = true; this._refreshUI();
    this._ring(this.A.x, this.A.y, this.A.z);
  }
  toggle() { if (this._cool > 0) return; this._cool = 0.45; if (this.on) this.dismiss(); else this.summon(); }
  _build(place) {
    const G = this.G; const { sp, skin } = this.choice();
    if (this.a) { this._stash(this.a); this.a = null; }
    this.a = this._take(sp, skin); this.cur = { sp, skin, id: this.avatarId() }; this.stats.builds++;
    this.a.root.scale.setScalar(0.001);
    this.a.root.userData.noLote98 = true; G.scene.add(this.a.root);
    if (IS_NEON && !this.holo) { const m = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.56, 40), new THREE.MeshBasicMaterial({ color: 0x29f0ff, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.renderOrder = 4; this.holo = m; G.scene.add(m); }
    const st = this.st; st.phase = 0; st.sit = 0; st.howl = 0; st.jaw = 0; st.perchK = null;
    if (place) {
      const p = G.player, A = this.A; const side = 1.6, back = 0.6;
      const rx = -Math.cos(p.h), rz = Math.sin(p.h), fx = Math.sin(p.h), fz = Math.cos(p.h);
      A.x = p.x + rx * side - fx * back; A.z = p.z + rz * side - fz * back; A.h = p.h; A.vx = A.vz = A.vy = 0;
      if (!this._ok(A.x, A.z)) { A.x = p.x - fx * 1.2; A.z = p.z - fz * 1.2; }
      const gy = this._floor(A.x, A.z);
      if (AVE[sp]) { const pv = p.vehicle; A.air = !!pv || p.y - gy > 2; A.perched = !A.air; A.y = A.air ? Math.max(p.y + 3, gy + 3) : gy; }
      else { A.air = false; A.perched = false; A.y = gy; }
      A.grounded = !A.air; this.appear = 0; this._ring(A.x, A.y, A.z);
    }
    this._camInit = false; this._refreshUI();
  }
  // reuso dos modelos já montados (até 4 guardados): trocar de animal não recria nem libera materiais a cada toque,
  // o que evitava a corrida com o renderer.compileAsync do motor92 ("reading 'isReady'")
  _take(sp, skin) {
    const k = sp + ':' + skin; if (!this._pool) this._pool = new Map();
    const old = this._pool.get(k); if (old) { this._pool.delete(k); old.root.visible = true; return old; }
    const a = this.M.buildAnimal(sp, skin, IS_NEON); a.key = k; a.base = a.root.scale.x; return a;
  }
  _stash(a) {
    if (!a) return; this.G.scene.remove(a.root); if (!this._pool) this._pool = new Map();
    this._pool.set(a.key, a);
    while (this._pool.size > 4) { const [k0, a0] = this._pool.entries().next().value; this._pool.delete(k0); this.M.disposeAnimal(a0); }
  }
  _rebuild() {
    if (!this.M || !this.on) return; this._build(false); this.appear = 0.2; const A = this.A;
    if (!AVE[this.cur.sp]) { const sy = surfaceY(A.x, A.z); A.y = sy < WATER_Y - 0.55 ? WATER_Y - 0.5 : sy; A.air = false; A.perched = false; A.grounded = true; A.vy = 0; if (!this._firm(A.x, A.z) && this.mode !== 'control') { const p = this.G.player; A.x = p.x - Math.sin(p.h) * 1.2; A.z = p.z - Math.cos(p.h) * 1.2; A.y = surfaceY(A.x, A.z); } }
    else if (!A.air) { A.perched = true; A.y = surfaceY(A.x, A.z); }
  }

  // ------------------------------------------------------------- trocar (jogar como o animal) / voltar ao avatar
  _blockReason() {
    const G = this.G, p = G.player;
    if (!this.canPlay()) return 'pause';
    if (p.vehicle) return 'Desça do veículo para virar o animal';
    if (G.race && G.race.active) return 'Durante a corrida o animal só acompanha';
    if (G.missions && G.missions.active) return 'Termine a missão para jogar como o animal';
    if (G.onMetro || (G.talk && G.talk.cur)) return 'Agora não dá para trocar';
    return null;
  }
  async swap() {
    if (this._cool > 0) return false; this._cool = 0.45;
    if (this.mode === 'control') { this.back(); return true; }
    const why = this._blockReason(); if (why) { this.stats.blocked++; if (why !== 'pause') this._toast('🐾 ' + why, 2200); return false; }
    if (!this.on) { const ok = await this.summon(); if (!ok) return false; }
    const G = this.G, p = G.player, A = this.A;
    try { if (G.jet && G.jet.on) G.jet.set(false, true); } catch (e) { }
    try { const pr = G.nov && G.nov.get && G.nov.get('prancha517'); if (pr && pr.on) pr.set(false, true); } catch (e) { }
    try { if (G.powers && (G.powers.fly || G.powers.lev)) G.powers.reset(); } catch (e) { }
    this.heroSpot = { x: p.x, y: p.y, z: p.z, h: p.h };
    p.vx = p.vz = 0; p.vy = 0;
    this.mode = 'control'; this.stats.swaps++; this.hideK = 1; this.appear = Math.max(this.appear, 0.6); this.st.sit = 0;
    if (AVE[this.cur.sp] && A.perched) { A.perched = false; A.air = true; A.vy = 4; A.y += 0.6; }
    G.camYaw = A.h; this._lastYaw = G.camYaw; this._camInit = false;
    this._toast(ICON[this.cur.sp] + ' Você é o ' + NOME[this.cur.sp].toLowerCase() + '! ' + (AVE[this.cur.sp] ? (G.touch ? 'Direcional voa · ⤒ Subir · ⤓ Descer · pouse perto do chão' : 'WASD voa · Espaço sobe · Shift desce · pouse perto do chão') : (G.touch ? 'Direcional corre · Pular salta' : 'WASD corre · Shift dispara · Espaço pula')) + ' · 🧍 Voltar', 4200);
    this._refreshUI();
    return true;
  }
  back() {
    if (this.mode !== 'control') return;
    const G = this.G, p = G.player, A = this.A, hs = this.heroSpot || { x: p.x, y: p.y, z: p.z, h: p.h };
    // o avatar reaparece ao lado do animal se ali tem chão firme; senão volta para onde estava
    const rx = Math.cos(A.h), rz = -Math.sin(A.h);
    let sx = A.x + rx * 1.3, sz = A.z + rz * 1.3; let ok = this._firm(sx, sz) && (!AVE[this.cur.sp] || A.y - surfaceY(sx, sz) < 25);
    if (!ok) { sx = A.x - rx * 1.3; sz = A.z - rz * 1.3; ok = this._firm(sx, sz) && (!AVE[this.cur.sp] || A.y - surfaceY(sx, sz) < 25); }
    if (ok) { p.x = sx; p.z = sz; p.y = surfaceY(sx, sz); p.h = A.h; } else { p.x = hs.x; p.y = hs.y; p.z = hs.z; p.h = hs.h; }
    p.vx = p.vz = p.vy = 0; p.grounded = true; p.inWater = false; p.swim = false; p.wade = 0;
    const hero = G.hero; if (hero && hero.g) { hero.g.visible = true; hero.g.position.set(p.x, p.y, p.z); hero.g.rotation.set(0, p.h, 0); }
    this.mode = 'follow'; this.stats.backs++; this._ring(p.x, p.y, p.z);
    G.camYaw = p.h; if (G.snapCam) G.snapCam();
    this._refreshUI();
  }

  // ------------------------------------------------------------- chão / água
  _firm(x, z) { return x > BOUNDS.x0 + 6 && x < BOUNDS.x1 - 6 && z > BOUNDS.z0 + 6 && z < BOUNDS.z1 - 6 && walkable(x, z) && surfaceY(x, z) > WATER_Y - 0.25; }
  _ok(x, z) { return x > BOUNDS.x0 + 6 && x < BOUNDS.x1 - 6 && z > BOUNDS.z0 + 6 && z < BOUNDS.z1 - 6; }
  _floor(x, z) { return surfaceY(x, z); }

  // ------------------------------------------------------------- jogo: hub t483
  update(dt, t, camera) {
    this.t += dt; this._cool = Math.max(0, this._cool - dt);
    this._ringStep(dt);
    const G = this.G;
    this._placeT -= dt; if (this._placeT <= 0) { this._placeT = 0.4; this._refreshUI(); }
    this._selT -= dt; if (this._selT <= 0) { this._selT = 1; this._injectSelector(); }
    if (!this.a) return;
    const A = this.A, st = this.st, p = G.player;
    // trocou de avatar com o animal fora: troca o animal também
    if (this.on && this.cur && this.cur.id !== this.avatarId()) { const c = this.choice(); if (c.sp !== this.cur.sp || c.skin !== this.cur.skin) this._rebuild(); else this.cur.id = this.avatarId(); }
    if (this.mode === 'control' && (p.vehicle || !this.on)) this.back();
    if (this.on && this.mode === 'follow') this._follow(dt);
    // aparecer / sumir
    const want = this.on ? this.hideK : 0;
    this.appear = clamp(this.appear + (want > this.appear ? dt * 2.4 : -dt * 3), 0, 1);
    if (!this.on && this.appear <= 0.001) { this._stash(this.a); this.a = null; if (this.holo) this.holo.visible = false; this._leaving = false; this._refreshUI(); return; }
    const e = this.appear; const k = e < 1 ? 1 - Math.pow(1 - e, 3) * (1 - 2.2 * e * (1 - e)) : 1;
    const r = this.a.root; r.visible = e > 0.01; r.scale.setScalar(this.a.base * Math.max(0.001, k));
    r.position.set(A.x, A.y + (A.swim ? 0 : 0), A.z); r.rotation.y = A.h;
    if (this.holo) { this.holo.visible = r.visible; const gy = Math.max(surfaceY(A.x, A.z), WATER_Y) + 0.04; this.holo.position.set(A.x, gy, A.z); const s = (AVE[this.cur.sp] ? 0.9 : SPEC[this.cur.sp].len) * (0.9 + Math.sin(this.t * 3) * 0.06) * k; this.holo.scale.setScalar(Math.max(0.01, s)); this.holo.material.opacity = 0.35 * k * (A.air ? clamp(1 - (A.y - gy) / 12, 0, 1) : 1); }
    // ação (uivar/rugir/piar)
    if (this._act > 0) { this._act -= dt; const sp = this.cur.sp; const x = clamp(this._act / 1.6, 0, 1); const env = Math.sin(x * Math.PI); st.jaw = sp === 'lobo' ? env * 0.7 : sp === 'raposa' ? (Math.sin(this.t * 18) > 0 ? 0.6 : 0) * env : env; st.howl = sp === 'lobo' ? env : 0; st.headUp = sp === 'tigre' || sp === 'urso' ? -env * 0.15 : 0; if (this._act <= 0) { st.jaw = 0; st.howl = 0; st.headUp = 0; st.happy = false; } }
    st.t = this.t; st.air = A.air; st.perched = A.perched;
    this.M.animate(this.a, st, dt);
    // avatar parado onde estava enquanto você joga como o animal
    if (this.mode === 'control' && this.heroSpot && G.hero && G.hero.g) {
      const hs = this.heroSpot, hg = G.hero.g; hg.position.set(hs.x, hs.y, hs.z); hg.rotation.set(0, hs.h, 0);
      hg.visible = Math.hypot(hs.x - A.x, hs.z - A.z) < 90;
    }
  }

  // segue o avatar (ou o carro)
  _follow(dt) {
    const G = this.G, p = G.player, v = p.vehicle, A = this.A, st = this.st, sp = this.cur.sp, S = SPEC[sp];
    const pr = G.nov && G.nov.get ? G.nov.get('prancha517') : null;
    const flying = !v && ((G.jet && G.jet.on) || (pr && pr.on) || (G.powers && G.powers.fly) || p.y - surfaceY(p.x, p.z) > 4);
    const pSpeed = v ? Math.abs(v.speed || 0) : Math.hypot(p.vx || 0, p.vz || 0);
    const ph = v ? v.h : p.h; const fx = Math.sin(ph), fz = Math.cos(ph), rx = -Math.cos(ph), rz = Math.sin(ph); // rx/rz = lado direito da tela
    if (AVE[sp]) return this._birdFollow(dt, v, flying, pSpeed, fx, fz, rx, rz);
    // terrestre: some com suavidade no carro rápido, no barco, no avião ou quando você voa
    const hide = (v && (pSpeed > 9 || (v.spec && (v.spec.boat || v.spec.air)))) || flying;
    if (hide) { this.hideK = Math.max(0, this.hideK - dt * 2); if (this.hideK <= 0.01) { A.x = (v ? v.x : p.x) - fx * 3; A.z = (v ? v.z : p.z) - fz * 3; A.y = surfaceY(A.x, A.z); } st.speed = 0; return; }
    if (this.hideK < 1) { if (this.hideK <= 0.02) { const tx = (v ? v.x + rx * 2.8 : p.x + rx * 1.5) - fx * 1.5, tz = (v ? v.z + rz * 2.8 : p.z + rz * 1.5) - fz * 1.5; if (this._firm(tx, tz)) { A.x = tx; A.z = tz; A.y = surfaceY(tx, tz); this._ring(A.x, A.y, A.z); } } this.hideK = Math.min(1, this.hideK + dt * 2); }
    const ox = v ? 2.9 : 1.45, ob = v ? 0.6 : 0.35;
    const tx = (v ? v.x : p.x) + rx * ox - fx * ob, tz = (v ? v.z : p.z) + rz * ox - fz * ob;
    const dx = tx - A.x, dz = tz - A.z, d = Math.hypot(dx, dz);
    if (d > 38) { if (this._firm(tx, tz)) { A.x = tx; A.z = tz; A.y = surfaceY(tx, tz); A.vy = 0; this._ring(A.x, A.y, A.z); } return; }
    let want = d < 0.45 ? 0 : Math.min(S.run, (d - 0.4) * 2.6 + pSpeed * 0.92);
    if (d < 1.2 && pSpeed < 0.3) want = Math.min(want, 1.5);
    const cs = st.speed; st.speed = cs + clamp(want - cs, -dt * 14, dt * 10);
    if (st.speed > 0.15 && d > 0.2) A.h += angDiff(A.h, Math.atan2(dx, dz)) * Math.min(1, dt * (st.speed > 6 ? 5 : 7));
    else { const lx = (v ? v.x : p.x) - A.x, lz = (v ? v.z : p.z) - A.z; A.h += angDiff(A.h, Math.atan2(lx, lz)) * Math.min(1, dt * 1.6); }
    this._moveQuad(dt, Math.sin(A.h) * st.speed, Math.cos(A.h) * st.speed, false);
    // senta quando você fica parado; olha para você
    if (st.speed < 0.1 && pSpeed < 0.1) this._idle += dt; else this._idle = 0;
    st.sit = lerp(st.sit, this._idle > 5 ? 1 : 0, Math.min(1, dt * 3));
    const lx = (v ? v.x : p.x) - A.x, lz = (v ? v.z : p.z) - A.z; st.look = clamp(angDiff(A.h, Math.atan2(lx, lz)), -0.8, 0.8) * (st.speed < 2 ? 1 : 0);
    if (st.speed < 1 && Math.random() < dt * 0.05 && this._act <= 0) { this._act = 1.6; }
  }
  // move um terrestre com chão, degraus, paredes, água (nada na superfície) e limites do mundo
  _moveQuad(dt, vx, vz, ctl) {
    const A = this.A, S = SPEC[this.cur.sp];
    let nx = clamp(A.x + vx * dt, BOUNDS.x0 + 8, BOUNDS.x1 - 8), nz = clamp(A.z + vz * dt, BOUNDS.z0 + 8, BOUNDS.z1 - 8);
    const sy = surfaceY(nx, nz); const deep = sy < WATER_Y - 0.55;
    const floorN = deep ? WATER_Y - 0.5 : sy;
    if (floorN - A.y > (A.grounded || A.swim ? 1.1 : 0.5) && !deep) { nx = A.x; nz = A.z; }
    this._tmp.set(nx, 0, nz); const wall = collide(this._tmp, S.r, false, A.y + 0.3, !A.grounded || A.swim);
    A.x = this._tmp.x; A.z = this._tmp.z; A.vx = vx; A.vz = vz;
    const gy0 = surfaceY(A.x, A.z); A.swim = gy0 < WATER_Y - 0.55; const floor = A.swim ? WATER_Y - (this.cur.sp === 'raposa' ? 0.3 : 0.5) : gy0;
    if (A.air || A.vy > 0) { A.vy -= 18 * dt; A.y += A.vy * dt; if (A.y <= floor) { A.y = floor; A.vy = 0; A.air = false; A.grounded = true; } else A.grounded = false; }
    else { A.y = floor > A.y ? lerp(A.y, floor, Math.min(1, dt * 14)) : (A.y - floor > 0.6 ? A.y : lerp(A.y, floor, Math.min(1, dt * 18))); if (A.y - floor > 0.6) { A.air = true; A.grounded = false; } else A.grounded = true; }
    if (Math.abs(A.y - floor) < 0.02) A.y = floor;
    // inclinação no declive
    const L = S.len * 0.5, fx = Math.sin(A.h), fz = Math.cos(A.h);
    this.st.slope = A.swim || A.air ? 0 : clamp(-Math.atan2(surfaceY(A.x + fx * L, A.z + fz * L) - surfaceY(A.x - fx * L, A.z - fz * L), L * 2), -0.35, 0.35);
    return wall;
  }
  _birdFollow(dt, v, flying, pSpeed, fx, fz, rx, rz) {
    const G = this.G, p = G.player, A = this.A, st = this.st, S = SPEC[this.cur.sp];
    this.hideK = 1;
    let tx, ty, tz, land = false;
    const gyP = Math.max(surfaceY(p.x, p.z), WATER_Y);
    if (v) { const air = v.spec && v.spec.air; const ahead = air ? 4 : 7 + Math.min(18, pSpeed * 0.45); tx = v.x + fx * ahead + rx * (air ? 6 : 0); tz = v.z + fz * ahead + rz * (air ? 6 : 0); ty = air ? v.y + 3 : Math.max(surfaceY(tx, tz), WATER_Y, v.y) + 6.5; }
    else if (flying) { tx = p.x + rx * 3 - fx * 1; tz = p.z + rz * 3 - fz * 1; ty = p.y + 2; }
    else if (pSpeed > 0.4 || !this._firm(p.x + rx * 1.6, p.z + rz * 1.6)) { const o = this.t * 0.6; tx = p.x + rx * 2.2 + fx * 1.5 + Math.cos(o) * 0.8; tz = p.z + rz * 2.2 + fz * 1.5 + Math.sin(o) * 0.8; ty = gyP + 3.3; }
    else { tx = p.x + rx * 1.6 - fx * 0.3; tz = p.z + rz * 1.6 - fz * 0.3; ty = surfaceY(tx, tz); land = true; }
    const dx = tx - A.x, dy = ty - A.y, dz = tz - A.z, d = Math.hypot(dx, dz), d3 = Math.hypot(dx, dy, dz);
    if (d3 > 140) { A.x = tx - fx * 8; A.z = tz - fz * 8; A.y = Math.max(ty, gyP + 6); A.air = true; A.perched = false; return; }
    if (A.perched) {
      st.speed = 0; st.flap = 0;
      if (!land || d > 4.5) { A.perched = false; A.air = true; A.vy = 4.5; }
      else { const lx = p.x - A.x, lz = p.z - A.z; st.look = clamp(angDiff(A.h, Math.atan2(lx, lz)), -1.4, 1.4); if (d > 0.6) { const s = 1.1; A.h += angDiff(A.h, Math.atan2(dx, dz)) * Math.min(1, dt * 6); A.x += Math.sin(A.h) * s * dt; A.z += Math.cos(A.h) * s * dt; st.speed = s; } A.y = surfaceY(A.x, A.z); }
      return;
    }
    // voo: velocidade desejada até o alvo (chegando devagar), sem atravessar o chão
    const maxS = Math.max(S.fly, pSpeed * (v ? 1.7 : 1.35) + (v ? 12 : 6));
    const want = Math.min(maxS, d3 * (land ? 1.3 : 1.6) + (land ? 0.5 : pSpeed * 0.6));
    const ux = d3 > 0.01 ? dx / d3 : 0, uy = d3 > 0.01 ? dy / d3 : 0, uz = d3 > 0.01 ? dz / d3 : 0;
    const k = Math.min(1, dt * (v ? 4.5 : 2.6));
    A.vx = lerp(A.vx, ux * want, k); A.vz = lerp(A.vz, uz * want, k); A.vy = lerp(A.vy, uy * want, k);
    this._moveBird(dt);
    // dirigindo rápido: se ficou para trás do carro, ganha impulso extra para voltar a voar à FRENTE como guia
    if (v && pSpeed > 12) { const proj = (A.x - v.x) * fx + (A.z - v.z) * fz; if (proj < 4) { const b = Math.min(1.2, (4 - proj) / 12) * pSpeed * dt; A.x += fx * b; A.z += fz * b; } }
    const hs = Math.hypot(A.vx, A.vz); const oh = A.h;
    if (hs > 0.6) A.h += angDiff(A.h, Math.atan2(A.vx, A.vz)) * Math.min(1, dt * 4);
    else { const lx = p.x - A.x, lz = p.z - A.z; A.h += angDiff(A.h, Math.atan2(lx, lz)) * Math.min(1, dt * 2); }
    const turn = angDiff(oh, A.h) / Math.max(dt, 1e-3);
    st.bank = lerp(st.bank, clamp(-turn * 0.25, -0.7, 0.7), Math.min(1, dt * 4)); st.pitch = lerp(st.pitch, clamp(-A.vy * 0.05, -0.5, 0.5), Math.min(1, dt * 4));
    st.flap = A.vy > 0.8 || hs < 5 ? 1 : (A.vy < -1 ? 0.06 : 0.3); st.speed = hs; st.look = 0;
    if (land && d < 0.7 && A.y - ty < 0.5) { A.perched = true; A.air = false; A.y = ty; A.vx = A.vz = A.vy = 0; }
  }
  _moveBird(dt) {
    const A = this.A, S = SPEC[this.cur.sp];
    let nx = clamp(A.x + A.vx * dt, BOUNDS.x0 + 10, BOUNDS.x1 - 10), nz = clamp(A.z + A.vz * dt, BOUNDS.z0 + 10, BOUNDS.z1 - 10);
    this._tmp.set(nx, 0, nz); const wall = collide(this._tmp, S.r, false, A.y, true);
    if (wall) { const vn = A.vx * wall.x + A.vz * wall.z; if (vn < 0) { A.vx -= vn * wall.x; A.vz -= vn * wall.z; } A.vy = Math.max(A.vy, 2.5); }
    A.x = this._tmp.x; A.z = this._tmp.z; A.y += A.vy * dt;
    const fl = Math.max(surfaceY(A.x, A.z), WATER_Y + 0.25) + 0.35; if (A.y < fl) { A.y = fl; if (A.vy < 0) A.vy = 0; }
    const top = Math.max(surfaceY(A.x, A.z), WATER_Y) + 160; if (A.y > top) { A.y = top; A.vy = Math.min(0, A.vy); }
    return wall;
  }

  // controle do jogador quando ele É o animal
  drive(dt, mx, my, input) {
    if (!this.on || this.mode !== 'control' || !this.a) return false;
    const G = this.G, p = G.player; if (p.vehicle) { this.back(); return false; }
    const A = this.A, st = this.st, sp = this.cur.sp, S = SPEC[sp];
    const K = (window.MBD && window.MBD.keys) || this.keys; const has = (c) => K.has(c) || this.keys.has(c);
    const fx = Math.sin(G.camYaw), fz = Math.cos(G.camYaw), rx = -fz, rz = fx;
    let dx = fx * my + rx * mx, dz = fz * my + rz * mx; const mag = Math.min(1, Math.hypot(mx, my)); const dl = Math.hypot(dx, dz);
    if (dl > 0.05) { dx /= dl; dz /= dl; }
    if (AVE[sp]) {
      const up = this.holdUp || has('Space') || !!(input && input.jump); const down = this.holdDown || has('ShiftLeft') || has('ShiftRight') || has('ControlLeft') || has('KeyC') || !!(input && input.down);
      if (input) input.jump = false;
      if (A.perched || !A.air) {
        // no chão: anda aos pulinhos; Subir decola
        A.perched = true; A.air = false; st.flap = 0;
        const s = dl > 0.05 ? S.walk * mag : 0; if (s > 0) A.h += angDiff(A.h, Math.atan2(dx, dz)) * Math.min(1, dt * 8);
        if (s > 0) { this._tmp.set(A.x + Math.sin(A.h) * s * dt, 0, A.z + Math.cos(A.h) * s * dt); collide(this._tmp, S.r, false, A.y + 0.2); if (this._firm(this._tmp.x, this._tmp.z)) { A.x = this._tmp.x; A.z = this._tmp.z; } }
        A.y = surfaceY(A.x, A.z); st.speed = s;
        if (up || (dl > 0.05 && mag > 0.9 && this._runHold > 0.5)) { A.perched = false; A.air = true; A.vy = 5; A.vx = Math.sin(A.h) * 4; A.vz = Math.cos(A.h) * 4; this._snd(sp, 0.5); }
        this._runHold = dl > 0.05 && mag > 0.9 ? this._runHold + dt : 0;
      } else {
        const hs0 = Math.hypot(A.vx, A.vz);
        if (dl > 0.05) A.h += clamp(angDiff(A.h, Math.atan2(dx, dz)), -1, 1) * Math.min(1, dt * 2.6);
        const tSpd = dl > 0.05 ? S.slow + (S.fly - S.slow) * mag : S.slow;
        const spd = lerp(hs0, tSpd, Math.min(1, dt * 1.6));
        A.vx = Math.sin(A.h) * spd; A.vz = Math.cos(A.h) * spd;
        const vyT = up ? 6.5 : down ? -8.5 : (dl > 0.05 ? 0 : -0.5);
        A.vy = lerp(A.vy, vyT, Math.min(1, dt * 3.5));
        const oh = A.h; this._moveBird(dt);
        const turn = angDiff(oh, A.h);
        st.bank = lerp(st.bank, clamp(-angDiff(A.h, Math.atan2(dx || Math.sin(A.h), dz || Math.cos(A.h))) * 0.9, -0.75, 0.75), Math.min(1, dt * 3));
        st.pitch = lerp(st.pitch, clamp(-A.vy * 0.06, -0.55, 0.5), Math.min(1, dt * 4));
        st.flap = up ? 1 : spd < S.slow + 2 ? 0.7 : (down ? 0.05 : (dl > 0.05 && mag > 0.6 ? 0.45 : 0.15)); st.speed = spd; st.look = 0;
        // pouso: descendo perto do chão firme
        const gy = surfaceY(A.x, A.z);
        if ((down || A.vy < -0.2) && A.y - gy < 0.75 && this._firm(A.x, A.z) && spd < S.fly * 0.75) { A.perched = true; A.air = false; A.y = gy; A.vx = A.vz = A.vy = 0; this._toast(ICON[sp] + ' Pousou! ' + (G.touch ? '⤒ Subir' : 'Espaço') + ' para voar de novo', 1600); }
        void turn;
      }
    } else {
      const sprint = !!G.sprintOn || has('ShiftLeft') || has('ShiftRight');
      this._runHold = dl > 0.05 && mag > 0.92 ? this._runHold + dt : 0;
      const run = sprint || this._runHold > 0.9;
      const tS = dl > 0.05 ? (run ? S.run : S.walk) * (G.touch ? Math.max(0.35, mag) : 1) : 0;
      const k = Math.min(1, dt * (A.grounded ? 7 : 1.5));
      const cvx = lerp(A.vx || 0, dx * tS, k), cvz = lerp(A.vz || 0, dz * tS, k);
      A.vx = cvx; A.vz = cvz;
      const spd = Math.hypot(cvx, cvz);
      if (spd > 0.3) A.h += angDiff(A.h, Math.atan2(cvx, cvz)) * Math.min(1, dt * 9);
      if ((has('Space') || (input && input.jump)) && A.grounded && !A.swim && this._jcool <= 0) { A.vy = S.jump; A.air = true; A.grounded = false; this._jcool = 0.35; }
      this._jcool = Math.max(0, (this._jcool || 0) - dt);
      if (input) input.jump = false;
      const wall = this._moveQuad(dt, cvx, cvz, true);
      if (wall) { const vn = A.vx * wall.x + A.vz * wall.z; if (vn < 0) { A.vx -= vn * wall.x; A.vz -= vn * wall.z; } }
      st.speed = A.swim ? Math.min(spd, 2.5) : spd; st.sit = lerp(st.sit, 0, Math.min(1, dt * 6)); st.look = 0;
      if (A.swim) { A.vx *= 0.96; A.vz *= 0.96; }
    }
    // o "jogador" está no animal (mapa, cidade e câmera seguem o animal)
    p.x = A.x; p.z = A.z; p.y = Math.max(A.y, WATER_Y + 0.5); p.h = A.h; p.vx = A.vx; p.vz = A.vz; p.vy = 0;
    p.grounded = !A.air; p.inWater = false; p.swim = false; p.wade = 0;
    if (G.hero && G.hero.pose) G.hero.pose('idle', 0, dt);
    this.G.engine = null; this.G.skid = 0;
    return true;
  }
  cam(camera, dt) {
    if (!this.on || this.mode !== 'control' || !this.a) return false;
    const G = this.G, A = this.A, sp = this.cur.sp, S = SPEC[sp], bird = AVE[sp];
    if (this._lastYaw != null && Math.abs(angDiff(this._lastYaw, G.camYaw)) > 1e-4) this._userCam = 1.6; // você arrastou a câmera
    this._userCam = Math.max(0, this._userCam - dt);
    const moving = Math.hypot(A.vx, A.vz) > 1;
    if (this._userCam <= 0 && moving) { G.camYaw += angDiff(G.camYaw, A.h) * Math.min(1, dt * (bird && A.air ? 2.2 : 1.4)); if (bird && A.air) G.camPitch = lerp(G.camPitch, clamp(0.2 + this.st.pitch * 0.5, -0.1, 0.6), Math.min(1, dt * 1.5)); }
    this._lastYaw = G.camYaw;
    const D = (bird ? (A.air ? S.camD : 3.0) : S.camD) * [1, 1.45, 0.7][G.camMode || 0];
    const yaw = G.camYaw, pit = G.camPitch;
    const fx = A.x, fz = A.z, fy = A.y + (bird ? (A.air ? S.camY : 0.6) : S.camY);
    let cx = fx - Math.sin(yaw) * Math.cos(pit) * D, cz = fz - Math.cos(yaw) * Math.cos(pit) * D, cy = fy + Math.sin(pit) * D + 0.3;
    const tb = rayBlock(fx, fz, fy, cx, cz, cy); if (tb < 1) { const k = Math.max(0.2, tb - 0.06); cx = fx + (cx - fx) * k; cz = fz + (cz - fz) * k; cy = fy + (cy - fy) * k; }
    const floor = Math.max(surfaceY(cx, cz), WATER_Y) + 0.4; if (cy < floor) cy = floor;
    if (!this._camInit) { this._cp.set(cx, cy, cz); this._camInit = true; } else { const k = Math.min(1, dt * (bird ? 8 : 12)); this._cp.x = lerp(this._cp.x, cx, k); this._cp.y = lerp(this._cp.y, cy, k); this._cp.z = lerp(this._cp.z, cz, k); }
    camera.position.copy(this._cp); camera.lookAt(fx, fy, fz);
    return true;
  }
  act() {
    if (!this.on || this.mode !== 'control') return false;
    this.call(); return true;
  }
  call() { if (!this.on || !this.a || this._act > 0) return; this._act = 1.6; this.st.happy = true; this._snd(this.cur.sp); }

  // ------------------------------------------------------------- efeitos
  // anel de chegada/saída: UM mesh com material fixo, reaproveitado (sem criar/liberar material a cada uso — criar e liberar
  // na hora corria com o renderer.compileAsync do motor92 e gerava "reading 'isReady'" no three.js)
  _ring(x, y, z) {
    try {
      if (!this._fxR) { const m = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 40), new THREE.MeshBasicMaterial({ color: IS_NEON ? 0x29f0ff : 0xffe6a8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 4; this._fxR = m; this.G.scene.add(m); }
      this._fxR.position.set(x, Math.max(y, WATER_Y) + 0.13, z); this._fxRT = 0;
    } catch (e) { }
  }
  _ringStep(dt) {
    const m = this._fxR; if (!m || this._fxRT == null) return;
    this._fxRT += dt; const k = this._fxRT / 0.6;
    if (k >= 1) { m.visible = false; m.material.opacity = 0; this._fxRT = null; return; }
    m.visible = true; m.scale.setScalar(0.3 + k * 4.4); m.material.opacity = 0.9 * (1 - k);
  }
  _toast(msg, ms = 2600) { try { this.G.ui && this.G.ui.toast && this.G.ui.toast(msg, ms); } catch (e) { } }
  _snd(sp, vol = 1) {
    try {
      const A = this.G.audio; const ctx = A && A.ctx; if (!ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime; const out = ctx.createGain(); out.gain.value = 0.9 * vol; out.connect(ctx.destination);
      const tone = (type, f0, f1, t0, dur, g, fq) => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, now + t0); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + t0 + dur); const gg = ctx.createGain(); gg.gain.setValueAtTime(0.0001, now + t0); gg.gain.exponentialRampToValueAtTime(g, now + t0 + Math.min(0.15, dur * 0.3)); gg.gain.exponentialRampToValueAtTime(0.0001, now + t0 + dur); let node = o; if (fq) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = fq; o.connect(f); node = f; } node.connect(gg); gg.connect(out); o.start(now + t0); o.stop(now + t0 + dur + 0.05); return o; };
      if (sp === 'lobo') { const o = tone('sine', 380, 560, 0, 1.6, 0.09); const l = ctx.createOscillator(); const lg = ctx.createGain(); l.frequency.value = 5.5; lg.gain.value = 9; l.connect(lg); lg.connect(o.frequency); l.start(now); l.stop(now + 1.7); }
      else if (sp === 'tigre') { tone('sawtooth', 110, 70, 0, 0.9, 0.06, 380); tone('triangle', 160, 90, 0, 0.8, 0.04); }
      else if (sp === 'urso') { tone('sawtooth', 85, 60, 0, 0.7, 0.06, 300); }
      else if (sp === 'raposa') { tone('sine', 900, 1300, 0, 0.12, 0.05); tone('sine', 950, 1350, 0.2, 0.12, 0.05); }
      else if (sp === 'aguia') { tone('sawtooth', 2300, 1700, 0, 0.45, 0.025, 3500); tone('sine', 2500, 1900, 0.5, 0.3, 0.02); }
      else if (sp === 'coruja') { tone('sine', 400, 380, 0, 0.22, 0.07); tone('sine', 410, 360, 0.35, 0.5, 0.07); }
    } catch (e) { }
  }

  // ------------------------------------------------------------- interface: botões nas bordas da tela
  _buildUI() {
    if (document.getElementById('animais97Css')) return;
    const st = document.createElement('style'); st.id = 'animais97Css';
    st.textContent = '.an97btn{position:fixed;z-index:25;width:54px;height:54px;border-radius:16px;border:2px solid rgba(255,255,255,.55);background:rgba(40,44,52,.66);color:#fff;font:700 10px/1.05 system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:0;touch-action:none;user-select:none;-webkit-user-select:none;box-shadow:0 2px 10px rgba(0,0,0,.35);backdrop-filter:blur(4px);cursor:pointer}.an97btn b{font-size:21px;line-height:1}.an97btn.on{background:rgba(255,190,70,.78);color:#2a1b06;border-color:#ffe3a6}.an97btn[hidden]{display:none!important}'
      + (IS_NEON ? '.an97btn{border-color:rgba(41,240,255,.7);box-shadow:0 0 12px rgba(41,240,255,.35)}' : '')
      + '.an97Sel{margin:8px 0 6px;padding:8px;border-radius:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18)}.an97Sel h4{margin:0 0 6px;font-size:14px}.an97Sel .row{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}.an97Sel button{min-height:44px;min-width:44px;padding:4px 9px;border-radius:10px;border:1px solid rgba(255,255,255,.3);background:rgba(0,0,0,.25);color:inherit;font:600 12px system-ui,sans-serif;cursor:pointer}.an97Sel button.sel{background:#ffbf47;color:#231503;border-color:#ffe2a0}.an97Sel small{opacity:.8;display:block;margin-top:4px}';
    document.head.appendChild(st);
    const mk = (id, icon, label, aria) => { const b = document.createElement('button'); b.type = 'button'; b.id = id; b.className = 'an97btn'; b.hidden = true; b.setAttribute('aria-label', aria); const i = document.createElement('b'); i.textContent = icon; const s = document.createElement('span'); s.textContent = label; b.appendChild(i); b.appendChild(s); document.body.appendChild(b); b._i = i; b._s = s; b.addEventListener('contextmenu', e => e.preventDefault()); return b; };
    this.bCall = mk('an97Call', '🐾', 'Animal', 'Chamar ou guardar o animal de poder');
    this.bSwap = mk('an97Swap', '🔄', 'Ser animal', 'Trocar: jogar como o animal de poder');
    this.bUp = mk('an97Up', '⤒', 'Subir', 'Voar mais alto');
    this.bDown = mk('an97Down', '⤓', 'Descer', 'Descer ou pousar');
    const tap = (b, fn) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); try { this.G.audio && this.G.audio.init && this.G.audio.init(); } catch (_) { } fn(); });
    tap(this.bCall, () => this.toggle()); tap(this.bSwap, () => this.swap());
    const hold = (b, set) => { const on = (e) => { e.preventDefault(); e.stopPropagation(); set(true); b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (_) { } }; const off = () => { set(false); b.classList.remove('on'); }; b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off); };
    hold(this.bUp, v => { this.holdUp = v; }); hold(this.bDown, v => { this.holdDown = v; });
  }
  _bindKeys() {
    addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      if (e.repeat || !this.canPlay()) return;
      const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA')) return;
      if (e.code === 'Comma') this.toggle();
      else if (e.code === 'Period') this.swap();
    });
    addEventListener('keyup', (e) => { this.keys.delete(e.code); });
    addEventListener('blur', () => { this.keys.clear(); this.holdUp = this.holdDown = false; });
  }
  _hudOn() {
    const G = this.G; if (!G.started || G.paused || G.phoneOpen) return false;
    const hud = document.getElementById('hud'); if (hud && hud.hidden) return false;
    if (document.body.classList.contains('av597Open')) return false;
    const bm = document.getElementById('bigmap'); if (bm && !bm.hidden) return false;
    return true;
  }
  _refreshUI() {
    if (!this.bCall) return;
    const G = this.G, p = G.player || {}; const on = this._hudOn();
    const ctl = this.mode === 'control';
    const c = this.cur || this.choice();
    this.bCall.hidden = !on || ctl; this.bCall._i.textContent = ICON[c.sp] || '🐾'; this.bCall._s.textContent = this.on ? 'Guardar' : 'Animal'; this.bCall.classList.toggle('on', this.on);
    this.bCall.title = (this.on ? 'Guardar ' : 'Chamar ') + NOME[c.sp] + ' (tecla ,)';
    this.bSwap.hidden = !on || (!!p.vehicle && !ctl); this.bSwap._i.textContent = ctl ? '🧍' : '🔄'; this.bSwap._s.textContent = ctl ? 'Voltar' : 'Ser ' + NOME[c.sp].toLowerCase(); this.bSwap.classList.toggle('on', ctl);
    this.bSwap.title = (ctl ? 'Voltar ao avatar' : 'Jogar como o animal') + ' (tecla .)';
    const flyCtl = on && ctl && AVE[c.sp];
    this.bUp.hidden = !flyCtl; this.bDown.hidden = !flyCtl;
    if (!flyCtl) { this.holdUp = this.holdDown = false; }
    if (on) this._place();
  }
  _vis(el) { if (!el || el.hidden) return false; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight; }
  _mine() { return [this.bCall, this.bSwap, this.bUp, this.bDown]; }
  _obstacles() {
    const mine = this._mine(); const obs = [];
    const els = document.querySelectorAll('button, #stick, #knob, a, input, select, [role=button], #minimap, #mini, canvas.mini, #talk, [role=dialog], #av591Card, #topR, #solCard, #wanted, #objective');
    for (const el of els) { if (mine.includes(el) || el.closest('.an97Sel')) continue; if (el.id === 'c' || el.id === 'stickZone') continue; if (!this._vis(el)) continue; obs.push(el.getBoundingClientRect()); }
    return obs;
  }
  // zonas proibidas: centro da tela e áreas dos polegares (direcional/volante embaixo dos dois lados)
  _forbidden(l, t, w, h) {
    const W = innerWidth, H = innerHeight, cx = l + w / 2, cy = t + h / 2;
    if (cx > W * 0.28 && cx < W * 0.72 && cy > H * 0.22 && cy < H * 0.88) return true;
    if (cy > H * (W > H ? 0.55 : 0.64)) return true;
    return false;
  }
  _place() {
    const W = innerWidth, H = innerHeight, S = 54, gap = 8, pad = 6, m = 8;
    const obs = this._obstacles();
    const hit = (l, t, w, h) => { if (l < 4 || t < 4 || l + w > W - 4 || t + h > H - 4) return true; for (const o of obs) if (l < o.right + pad && l + w > o.left - pad && t < o.bottom + pad && t + h > o.top - pad) return true; return false; };
    const placePair = (a, b, prefs) => {
      const list = [a, b].filter(x => x && !x.hidden); if (!list.length) return;
      const n = list.length;
      for (const [x0, y0, mode] of prefs) {
        const w = mode === 'v' ? S : n * S + (n - 1) * gap, h = mode === 'v' ? n * S + (n - 1) * gap : S;
        const x = Math.round(x0), y = Math.round(y0);
        if (hit(x, y, w, h) || this._forbidden(x, y, w, h)) continue;
        list.forEach((el, i) => { el.style.left = (mode === 'v' ? x : x + i * (S + gap)) + 'px'; el.style.top = (mode === 'v' ? y + i * (S + gap) : y) + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto'; });
        obs.push({ left: x, top: y, right: x + w, bottom: y + h });
        return true;
      }
      // sem espaço para o par: cada um no 1º canto livre
      for (const el of list) for (const [x0, y0] of prefs) { const x = Math.round(x0), y = Math.round(y0); if (hit(x, y, S, S) || this._forbidden(x, y, S, S)) continue; el.style.left = x + 'px'; el.style.top = y + 'px'; obs.push({ left: x, top: y, right: x + S, bottom: y + S }); break; }
      return false;
    };
    // 1ª opção: uma linha só na borda de CIMA (longe dos polegares), da direita para a esquerda até achar espaço livre;
    // depois colunas nas bordas laterais (só na metade de cima). Posição estável: só muda se algo ocupar o lugar.
    const colR = [], colL = [], rowT = [], rowT2 = [];
    for (let y = Math.round(H * 0.14); y < H * 0.62; y += 10) { colR.push([W - S - m, y, 'v']); colL.push([m, y, 'v']); }
    for (let x = W - 2 * S - gap - m; x > W * 0.18; x -= 6) rowT.push([x, m, 'h']);
    for (let x = W - 2 * S - gap - m; x > W * 0.5; x -= 12) rowT2.push([x, m + 60, 'h']);
    const keep = (a) => { if (!a || a.hidden || !a.style.left) return []; const x = parseFloat(a.style.left), y = parseFloat(a.style.top); return [[x, y, 'h']]; };
    placePair(this.bCall, this.bSwap, keep(this.bCall.hidden ? this.bSwap : this.bCall).concat(rowT, rowT2, colR, colL));
    placePair(this.bUp, this.bDown, keep(this.bUp).concat(rowT, rowT2, colR, colL));
  }
  overlaps() {
    const out = []; const mine = this._mine().filter(b => this._vis(b)); if (!mine.length) return out;
    const els = document.querySelectorAll('button, #stick, #knob, a, input, select, [role=button], [role=dialog], #topR, #minimap');
    for (const b of mine) { const r = b.getBoundingClientRect(); for (const el of els) { if (mine.includes(el) || this._mine().includes(el)) continue; if (!this._vis(el)) continue; const o = el.getBoundingClientRect(); if (r.left < o.right && r.right > o.left && r.top < o.bottom && r.bottom > o.top) out.push(b.id + ' x ' + (el.id || el.className || el.tagName)); } }
    for (let i = 0; i < mine.length; i++) for (let j = i + 1; j < mine.length; j++) { const a = mine[i].getBoundingClientRect(), b = mine[j].getBoundingClientRect(); if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) out.push(mine[i].id + ' x ' + mine[j].id); }
    return out;
  }

  // ------------------------------------------------------------- seletor no menu do avatar
  _injectSelector() {
    const picks = document.querySelectorAll('.avPick');
    const id = this.avatarId();
    for (const pk of picks) {
      const par = pk.parentElement; if (!par) continue;
      let box = par.querySelector(':scope > .an97Sel');
      if (!box) { box = document.createElement('div'); box.className = 'an97Sel'; const after = par.querySelector(':scope > .av597OpenBtn') || pk; par.insertBefore(box, after.nextSibling); box._k = ''; }
      const c = this.choice(id); const key = id + c.sp + c.skin + (this.on ? 1 : 0);
      if (box._k === key && !this._selDirty) continue;
      box._k = key; this._renderSel(box, id, c);
    }
    this._selDirty = false;
  }
  _renderSel(box, id, c) {
    while (box.firstChild) box.removeChild(box.firstChild);
    const el = (tag, txt, par) => { const e = document.createElement(tag); if (txt != null) e.textContent = txt; par.appendChild(e); return e; };
    el('h4', '🐾 Animal de poder de ' + this.avatarName(id) + ': ' + ICON[c.sp] + ' ' + NOME[c.sp], box);
    const r1 = el('div', null, box); r1.className = 'row';
    for (const sp of ESP97) { const b = el('button', ICON[sp] + ' ' + NOME[sp], r1); b.type = 'button'; b.dataset.sp = sp; b.className = sp === c.sp ? 'sel' : ''; b.setAttribute('aria-pressed', sp === c.sp ? 'true' : 'false'); b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); this.setPref(id, sp); this._selDirty = true; this._injectSelector(); }); }
    const r2 = el('div', null, box); r2.className = 'row';
    SKIN_NOMES[c.sp].forEach((nm, i) => { const b = el('button', nm, r2); b.type = 'button'; b.dataset.skin = String(i); b.className = i === c.skin ? 'sel' : ''; b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); this.setPref(id, c.sp, i); this._selDirty = true; this._injectSelector(); }); });
    const r3 = el('div', null, box); r3.className = 'row';
    const bc = el('button', this.on ? '🐾 Guardar animal' : '🐾 Chamar agora', r3); bc.type = 'button'; bc.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); this.toggle(); setTimeout(() => { this._selDirty = true; this._injectSelector(); }, 600); });
    el('small', 'Ele acompanha você; toque em 🔄 para jogar como ' + (c.sp === 'aguia' || c.sp === 'coruja' || c.sp === 'raposa' ? 'a ' : 'o ') + NOME[c.sp].toLowerCase() + (AVE[c.sp] ? ' e voar' : '') + '. Teclado: , chama · . troca.', box);
  }

  // ------------------------------------------------------------- testes
  info() {
    const G = this.G, A = this.A, p = G.player;
    const r = (b) => { if (!b || !this._vis(b)) return null; const q = b.getBoundingClientRect(); return [Math.round(q.left), Math.round(q.top), Math.round(q.width), Math.round(q.height)]; };
    return {
      on: this.on, mode: this.mode, sp: this.cur && this.cur.sp, skin: this.cur && this.cur.skin, avatar: this.avatarId(), choice: this.choice(),
      x: +A.x.toFixed(2), y: +A.y.toFixed(2), z: +A.z.toFixed(2), h: +A.h.toFixed(2), ground: +surfaceY(A.x, A.z).toFixed(2), air: A.air, perched: A.perched, swim: A.swim,
      speed: +this.st.speed.toFixed(2), appear: +this.appear.toFixed(2), hideK: +this.hideK.toFixed(2), visible: !!(this.a && this.a.root.visible),
      distPlayer: +Math.hypot(A.x - p.x, A.z - p.z).toFixed(2), heroVisible: !!(G.hero && G.hero.g && G.hero.g.visible),
      buttons: { call: r(this.bCall), swap: r(this.bSwap), up: r(this.bUp), down: r(this.bDown) }, overlaps: this.overlaps(), stats: this.stats,
    };
  }
}
