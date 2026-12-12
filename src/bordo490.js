// t490: Linha Panorâmica — plataforma andável (elevador → plataforma → entra no trem pela porta), figurantes que embarcam e
// descem nas estações, moedas dentro do trem e missões a bordo (moedas, objeto perdido, 3 fotos pela janela com a câmera do
// celular, ajudar um passageiro e quiz). Carregado só depois do Play (hub t483.js). Interface com createElement/textContent.
import * as THREE from 'three';
import { PANO, PANO_GEOM, pathAt } from './panoramico.js';
import { partGeos, poseFor, bodyMat } from './people.js';

const SKIN = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac, 0x6b3e26], HAIR = [0x1a1110, 0x3b2314, 0x6a4e2a, 0xd8b26e, 0x111111], CLOTH = [0xf8f6f0, 0x23395b, 0x0e6b5c, 0xe9dcc0, 0x8ecae6, 0xff7f6e, 0xf7a8c4, 0xffd166];
const R = (k) => { const x = Math.sin(k * 12.9898 + 7.3) * 43758.5453; return x - Math.floor(x); };
function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
const NP = 10; // figurantes por plataforma (só a estação perto da câmera)

export class Bordo490 {
  constructor(G) {
    this.G = G; this.plat = null; this.mis = null; this.stats = { boardNpc: 0, offNpc: 0, platWalk: 0 };
    const pano = this.pano(); if (!pano) { this.dead = true; return; }
    const g = this.g = new THREE.Group(); G.scene.add(g);
    // moedas do trem
    this.coinGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.05, 18).rotateX(Math.PI / 2); this.coinMat = new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 0.85, roughness: 0.25, emissive: 0x6a4a00, emissiveIntensity: 0.6 });
    const { TL } = PANO_GEOM; this.coins = []; for (let lz = -TL / 2 + 2.5, k = 0; lz < TL / 2 - 2; lz += 3.8, k++) this.coins.push({ lx: [-0.9, 0, 0.9][k % 3], lz, got: false });
    this.cim = new THREE.InstancedMesh(this.coinGeo, this.coinMat, this.coins.length); this.cim.frustumCulled = false; this.cim.visible = false; g.add(this.cim);
    // objeto perdido (ursinho de pelúcia)
    const bear = this.bear = new THREE.Group(); const bm = new THREE.MeshStandardMaterial({ color: 0x9b6a3c, roughness: 0.95 }); const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), bm); b1.position.y = 0.16; const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), bm); b2.position.y = 0.38; bear.add(b1, b2); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), bm); e.position.set(s * 0.08, 0.47, 0); bear.add(e); } bear.visible = false; g.add(bear);
    // figurantes da plataforma
    const GG = partGeos(), mat = bodyMat(0.78); const mk = (geo, n) => { const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; im.castShadow = true; g.add(im); return im; };
    this.parts = { torso: mk(GG.torso, NP), head: mk(GG.head, NP), hair: mk(GG.hair, NP), legs: mk(GG.leg, NP * 2), arms: mk(GG.arm, NP * 2) }; const col = new THREE.Color();
    this.npcs = []; for (let i = 0; i < NP; i++) { const p = { i, man: R(i) < 0.5, scale: 0.94 + R(i + 9) * 0.1, ph: R(i + 3) * 6, al: 0, ax: 0, mode: 'idle', vis: true }; this.npcs.push(p); const sk = SKIN[Math.floor(R(i + 50) * SKIN.length)]; this.parts.torso.setColorAt(i, col.set(CLOTH[Math.floor(R(i + 60) * CLOTH.length)])); this.parts.head.setColorAt(i, col.set(sk)); this.parts.hair.setColorAt(i, col.set(HAIR[Math.floor(R(i + 80) * HAIR.length)])); for (const k of [0, 1]) { this.parts.legs.setColorAt(i * 2 + k, col.set(CLOTH[Math.floor(R(i + 70) * CLOTH.length)])); this.parts.arms.setColorAt(i * 2 + k, col.set(sk)); } }
    this.stI = -1; this.stPhase = null;
    this.card = el('div'); this.card.id = 'bordoCard'; this.card.hidden = true; (document.getElementById('hud') || document.body).appendChild(this.card);
    this.card.addEventListener('pointerdown', e => e.stopPropagation()); this.card.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); this.click(b.dataset.k || '', Number(b.dataset.i)); });
    // o botão de ação perto do elevador leva para a PLATAFORMA (andável) em vez de entrar direto no trem
    const a0 = pano.act.bind(pano); pano.act = () => { if (!pano.ride && this.plat) return this.platAct(); const i = pano.nearStation(); const p = G.player; if (!pano.ride && i != null && p && !p.vehicle && !this.noPlat) { this.enterPlat(i); return true; } return a0(); };
    // foto com o celular durante a viagem conta para a missão das 3 paisagens
    const M = G.missions; if (M && M.takePhoto && !M._b490) { M._b490 = true; const tp = M.takePhoto.bind(M); M.takePhoto = (...a) => { const r = tp(...a); try { this.onPhoto(); } catch (e) { } return r; }; }
    this._m = new THREE.Matrix4(); this._b = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3(); this._up = new THREE.Vector3(0, 1, 0); this._w = new THREE.Matrix4().makeScale(1.16, 1, 1.1);
  }
  pano() { const n = this.G.nov; return n && n.get && n.get('panoramico'); }
  wallet() { return this.G.moedas; }
  pay(n, why) { const W = this.wallet(); return W ? W.add(n, why) : false; }
  toast(t, ms = 2200) { this.G.ui && this.G.ui.toast && this.G.ui.toast(t, ms); }
  // ---------------------------------------------------------------- geometria da estação (coordenadas da plataforma)
  stGeo(i) { const st = PANO_GEOM.ST[i]; const c = pathAt(st.s); const side = st.side || 1; return { st, c, side, n: [Math.cos(c.h), -Math.sin(c.h)], t: [Math.sin(c.h), Math.cos(c.h)], off: side * (PANO_GEOM.W / 2 + 1.8) }; }
  platWorld(S, al, ax) { const o = S.off + ax; return [S.c.x + S.n[0] * o + S.t[0] * al, S.c.z + S.n[1] * o + S.t[1] * al]; }
  // ---------------------------------------------------------------- plataforma andável
  enterPlat(i) {
    const G = this.G, pano = this.pano(); if (!pano.built) pano.build(); const S = this.stGeo(i); this.plat = { i, S, al: 0, ax: S.side * 1.2, h: 0 }; this.stats.platWalk++;
    G.camYaw = Math.atan2(-S.n[0] * S.side, -S.n[1] * S.side); pano.call(i); this.syncPlat(0); this.toast('🛗 Plataforma da ' + PANO.line + ': ande até a beira amarela quando o trem parar para embarcar. Para descer, volte ao elevador.', 3800);
  }
  syncPlat(dt) { const G = this.G, p = G.player, P = this.plat; const [x, z] = this.platWorld(P.S, P.al, P.ax); p.x = x; p.z = z; p.y = PANO_GEOM.FLOOR; p.vx = p.vz = p.vy = 0; this._exp = [x, z]; }
  platAct() { const P = this.plat, pano = this.pano(); const k = pano.trainAtStation(P.i, 0.5); if (P.ax * P.S.side < -0.6 && k >= 0) { this.boardHere(k); return true; } if (P.ax * P.S.side > 0.6 && Math.abs(P.al) < 2.5) { this.exitPlat(); return true; } if (k < 0) { pano.call(P.i); this.toast('🚞 Trem chegando — espere na beira amarela', 1600); } else this.toast('🚪 Chegue na beira amarela da plataforma para entrar', 1600); return true; }
  exitPlat() { const G = this.G, st = this.plat.S.st; this.plat = null; G.teleport ? G.teleport(st.kx + 2.6, st.kz, Math.PI / 2) : Object.assign(G.player, { x: st.kx + 2.6, z: st.kz }); G.snapCam && G.snapCam(); this.toast('🛗 Desceu pelo elevador', 1400); }
  boardHere(k) { const pano = this.pano(), P = this.plat, { TL, W } = PANO_GEOM; this.plat = null; pano.board(P.i, k); const r = pano.ride; if (r) { r.lz = Math.max(-TL / 2 + 1.5, Math.min(TL / 2 - 1.5, P.al)); r.lx = P.S.side * (W / 2 - 0.9); pano.syncPlayer(); } }
  drive(dt, mx, my) {
    const P = this.plat; if (!P) return false; const G = this.G, p = G.player, hero = G.hero, pano = this.pano();
    if (pano.ride) { this.plat = null; return false; } if (this._exp && Math.hypot(p.x - this._exp[0], p.z - this._exp[1]) > 4) { this.plat = null; return false; } if (p.vehicle) { this.plat = null; return false; }
    const fx = Math.sin(G.camYaw), fz = Math.cos(G.camYaw); let dx = fx * my - fz * mx, dz = fz * my + fx * mx; const l = Math.hypot(dx, dz); let moving = false;
    if (l > 0.08) { dx /= l; dz /= l; const sp = 3.4 * Math.min(1, l) * dt; const S = P.S; const dal = dx * S.t[0] + dz * S.t[1], dax = dx * S.n[0] + dz * S.n[1]; const PL = PANO_GEOM.TL / 2 + 2.5; P.al = Math.max(-PL, Math.min(PL, P.al + dal * sp)); P.ax = Math.max(-1.45, Math.min(1.45, P.ax + dax * sp)); p.h = Math.atan2(dx, dz); moving = true; }
    this.syncPlat(dt);
    // na beira amarela com o trem parado = entra sozinho pela porta mais próxima
    const k = pano.trainAtStation(P.i, 0.5); if (k >= 0 && P.ax * P.S.side < -1.3 && moving) { this.boardHere(k); return true; }
    if (hero) { hero.g.visible = true; hero.g.position.set(p.x, p.y, p.z); hero.g.rotation.y = p.h; hero.pose(moving ? 'walk' : 'idle', moving ? 0.5 : 0, dt); }
    G.engine = null; G.skid = 0; return true;
  }
  cam(camera) { const P = this.plat; if (!P) return false; const G = this.G, p = G.player; camera.position.set(p.x - Math.sin(G.camYaw) * 4.2, p.y + 2.6, p.z - Math.cos(G.camYaw) * 4.2); camera.lookAt(p.x, p.y + 1.1, p.z); return true; }
  // ---------------------------------------------------------------- figurantes embarcando / descendo
  updNpcs(dt, t, camera) {
    const pano = this.pano(); let best = -1, bd = 160; for (let i = 0; i < PANO_GEOM.ST.length; i++) { const st = PANO_GEOM.ST[i]; const d = Math.hypot(camera.position.x - st.px, camera.position.z - st.pz); if (d < bd) { bd = d; best = i; } }
    const vis = best >= 0; for (const k in this.parts) this.parts[k].visible = vis; if (!vis) { this.stI = -1; return; }
    const S = this.stGeo(best); const atK = pano.trainAtStation(best, 0); const at = atK >= 0;
    if (best !== this.stI) { this.stI = best; this.npcs.forEach((p, i) => { p.al = -PANO_GEOM.TL / 2 + 6 + R(i + best * 5) * (PANO_GEOM.TL - 12); p.ax = S.side * (0.2 + R(i + 20) * 0.9); p.mode = 'idle'; p.vis = i < 7; p.role = i < 7 ? 'wait' : 'rider'; p.h = 0; }); this.wasAt = at; }
    if (at && !this.wasAt) { this.npcs.forEach(p => { if (p.role === 'rider') { p.vis = true; p.ax = -S.side * 1.45; p.mode = 'off'; } else if (p.role === 'wait') p.mode = 'board'; }); }
    if (!at && this.wasAt) { this.npcs.forEach((p, i) => { if (p.mode === 'board' || p.mode === 'gone') { p.role = 'rider'; p.vis = false; p.mode = 'idle'; } else if (p.role === 'arrived') { p.role = 'wait'; p.mode = 'idle'; } }); }
    this.wasAt = at;
    for (const p of this.npcs) { if (!p.vis) continue;
      if (p.mode === 'board') { p.ax -= S.side * 1.3 * dt; p.h = Math.atan2(-S.n[0] * S.side, -S.n[1] * S.side); if (p.ax * S.side < -1.45) { p.vis = false; p.mode = 'gone'; this.stats.boardNpc++; } }
      else if (p.mode === 'off') { p.ax += S.side * 1.3 * dt; p.h = Math.atan2(S.n[0] * S.side, S.n[1] * S.side); if (p.ax * S.side > 0.9) { p.mode = 'walkout'; this.stats.offNpc++; } }
      else if (p.mode === 'walkout') { const d = -Math.sign(p.al) || 1; p.al += d * 1.3 * dt; p.h = Math.atan2(S.t[0] * d, S.t[1] * d); if (Math.abs(p.al) < 0.8) { p.vis = false; p.role = 'arrived'; p.mode = 'idle'; } }
    }
    if (bd < 110) this.pose(S, t);
  }
  pose(S, t) {
    const P = this.parts, M = this._m, B = this._b, Q = this._q, V = this._v, Sc = this._s, Z = new THREE.Matrix4().makeScale(0, 0, 0);
    this.npcs.forEach((p, i) => { if (!p.vis) { for (const k of ['torso', 'head', 'hair']) P[k].setMatrixAt(i, Z); for (const k of [0, 1]) { P.legs.setMatrixAt(i * 2 + k, Z); P.arms.setMatrixAt(i * 2 + k, Z); } return; }
      const mv = p.mode === 'board' || p.mode === 'off' || p.mode === 'walkout'; const ps = mv ? poseFor('walk', t * 7 + p.ph, 0.55) : poseFor(i % 3 ? 'phone' : 'chat', t + p.ph, 0); const [x, z] = this.platWorld(S, p.al, p.ax);
      Q.setFromAxisAngle(this._up, p.h || 0); V.set(x, PANO_GEOM.FLOOR + 0.03 + ps.yOff, z); Sc.setScalar(p.scale); B.compose(V, Q, Sc);
      P.torso.setMatrixAt(i, p.man ? M.multiplyMatrices(B, this._w) : B); P.head.setMatrixAt(i, B); P.hair.setMatrixAt(i, B);
      for (const [k, sx, a] of [[0, -0.1, ps.legL], [1, 0.1, ps.legR]]) { M.makeRotationX(a).setPosition(sx, 0.93, 0); P.legs.setMatrixAt(i * 2 + k, M.premultiply(B)); }
      const aw = p.man ? 0.305 : 0.27; for (const [k, sx, a] of [[0, -aw, ps.armL], [1, aw, ps.armR]]) { M.makeRotationX(a).setPosition(sx, 1.49, 0); P.arms.setMatrixAt(i * 2 + k, M.premultiply(B)); } });
    for (const k of Object.keys(P)) { P[k].instanceMatrix.needsUpdate = true; if (P[k].instanceColor) P[k].instanceColor.needsUpdate = true; }
  }
  // ---------------------------------------------------------------- missões a bordo
  startMissions() { const { TL, W } = PANO_GEOM; this.coins.forEach(c => c.got = false); this.mis = { step: 0, coins: 0, photos: [], bear: { lx: (R(this.G.t) < 0.5 ? -1 : 1) * (W / 2 - 1.0), lz: -TL / 2 + 4 + R(this.G.t + 1) * (TL - 8) }, done: [] }; this.render(); this.toast('🚞 Missões a bordo: moedas, objeto perdido, 3 fotos pela janela, ajudar um passageiro e quiz!', 3600); }
  get stepName() { return ['coins', 'bear', 'photo', 'help', 'quiz', 'end'][this.mis ? this.mis.step : 5]; }
  next(reward, msg) { if (reward) this.pay(reward, 'missao-bordo'); this.toast('🏅 ' + msg + (reward ? ' +' + reward + ' 🪙' : ''), 2600); this.mis.done.push(this.stepName); this.mis.step++; this.render(); }
  render() {
    const c = this.card, m = this.mis; if (!m) { c.hidden = true; return; } c.replaceChildren(); const n = this.stepName; c.append(el('b', null, '🎯 Missão a bordo ' + Math.min(5, m.step + 1) + '/5'));
    const txt = { coins: 'Pegue 10 moedas andando pelo trem (' + m.coins + '/10)', bear: 'Uma criança perdeu o ursinho 🧸 — procure nos vagões!', photo: 'Tire 3 fotos de paisagens pela janela com a câmera do celular (' + m.photos.length + '/3)', help: 'Um passageiro pergunta: qual é a próxima estação?', quiz: 'Quiz da cidade: qual avenida passa ao lado da praia?', end: 'Todas as missões feitas! Aproveite a vista 🌅' }[n];
    c.append(el('div', 'vsub', txt));
    const row = el('div', 'stAsk'); const btn = (k, t, i) => { const b = el('button', '', t); b.dataset.k = k; if (i != null) b.dataset.i = String(i); row.append(b); };
    if (n === 'photo') btn('foto', '📸 Foto pela janela');
    if (n === 'help' || n === 'quiz') { const opts = this.opts = this.options(n); opts.forEach((o, i) => btn('ans', o, i)); }
    if (row.children.length) c.append(row); c.hidden = false;
  }
  options(n) { const pano = this.pano(); const ST = PANO_GEOM.ST; if (n === 'help') { const st = pano.stateOf(pano.ride ? pano.ride.k : 0); const right = ST[st.next].name; const others = ST.map(s => s.name).filter(x => x !== right).slice(0, 2); this.right = right; return [right, ...others].sort(() => Math.random() - 0.5); } this.right = 'Ocean Drive'; return ['Rua do Centro', 'Ocean Drive', 'Estrada dos Glades'].sort(() => Math.random() - 0.5); }
  click(k, i) { const m = this.mis; if (!m) return; if (k === 'foto') { this.G.photo ? this.G.photo() : this.onPhoto(); return; } if (k === 'ans' && this.opts && i >= 0 && i < this.opts.length) { const ok = this.opts[i] === this.right; if (ok) this.next(this.stepName === 'help' ? 15 : 10, this.stepName === 'help' ? 'Você ajudou o passageiro!' : 'Acertou o quiz!'); else { this.toast('Quase! A resposta certa era: ' + this.right, 2400); this.next(0, 'Missão concluída'); } } }
  onPhoto() { const m = this.mis, pano = this.pano(); if (!m || !pano || !pano.ride || this.stepName !== 'photo') return; const p = this.G.player; let best = null, bd = 900; for (const q of PANO.pois) { if (m.photos.includes(q.n)) continue; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = q; } }
    if (!best) { this.toast('📸 Foto bonita! Mas nenhuma paisagem famosa por perto ainda — espere a próxima.', 2200); return; } m.photos.push(best.n); this.toast('📸 ' + best.e + ' ' + best.n + ' fotografada! (' + m.photos.length + '/3)', 2200); if (m.photos.length >= 3) this.next(25, '3 fotos de paisagens!'); else this.render(); }
  updRide(dt, t) {
    const pano = this.pano(), r = pano.ride; if (!r) { if (this.mis) { this.mis = null; this.render(); } this.cim.visible = false; this.bear.visible = false; return; }
    if (!this.mis) this.startMissions(); const st = pano.stateOf(r.k); const y = PANO_GEOM.FLOOR + 0.95; const M = this._m, Z = new THREE.Matrix4().makeScale(0, 0, 0); this.cim.visible = true;
    this.coins.forEach((c, i) => { if (c.got) { this.cim.setMatrixAt(i, Z); return; } const [x, z, , fy] = pano.toWorld(st, c.lx, c.lz); M.makeRotationY(t * 3 + i).setPosition(x, (fy != null ? fy + 0.95 : y) + Math.sin(t * 2 + i) * 0.06, z); this.cim.setMatrixAt(i, M);
      if (Math.abs(c.lx - r.lx) < 0.9 && Math.abs(c.lz - r.lz) < 0.9) { c.got = true; if (this.pay(1, 'trem-pano')) { if (this.stepName === 'coins') { this.mis.coins++; if (this.mis.coins >= 10) this.next(20, '10 moedas no trem!'); else this.render(); } this.G.audio && this.G.audio.chime && this.G.audio.chime('coin'); } } });
    this.cim.instanceMatrix.needsUpdate = true;
    const b = this.mis.bear; this.bear.visible = this.stepName === 'bear'; if (this.bear.visible) { const [x, z, , fy] = pano.toWorld(st, b.lx, b.lz); this.bear.position.set(x, (fy != null ? fy : PANO_GEOM.FLOOR) + 0.02, z); this.bear.rotation.y = t; if (Math.abs(b.lx - r.lx) < 1.1 && Math.abs(b.lz - r.lz) < 1.1) this.next(15, 'Achou o ursinho perdido!'); }
  }
  update(dt, t, camera) { if (this.dead) return; this.updRide(dt, t); this.updNpcs(Math.min(dt, 0.1), t, camera); }
}
