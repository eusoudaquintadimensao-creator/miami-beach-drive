// t489: vida na orla + metrô (fase A/B leve). Carregado SÓ depois do Play pelo hub t483.js (import dinâmico).
// • Moedas 🪙 (carteira própria, salva em localStorage 'mbd-moedas-v1', validada e com soma de verificação anti-edição)
// • Moedas e prêmios 🎁 DENTRO das lojas da orla (voltam depois de 10 min) · contador no HUD
// • t532: depois de comer, barra cheia por 8 min e queda 4x mais lenta por mais 20 min (saciedade salva)
// • Barra de energia ⚡: correr gasta, comida das lojas (café, lanchonete, sorveteria, padaria, pizzaria, Lanchonete Energia) recarrega
// • Barbearia: cor do cabelo e barba do avatar (salvo)
// • Metrô: moedas dentro dos vagões, missão "coleta a bordo" e quiz da cidade com prêmio em moedas
// Sem innerHTML com dados dinâmicos: a interface é montada com createElement/textContent.
import * as THREE from 'three';
import { ESTAB } from './estab.js';
import { LOJAS } from './boutique.js';
import { surfaceY } from './world.js';

export const VIDA = {
  key: 'mbd-moedas-v1', coin: '🪙',
  hair: [['Castanho', 0x3b2314], ['Preto', 0x111111], ['Loiro', 0xd8b26e], ['Ruivo', 0x8a3b12], ['Caramelo', 0xa8702e], ['Prata', 0xcccccc]],
  priceHair: 8, priceBeard: 6, food: ['cafe', 'lanche', 'sorvete', 'padaria', 'pizza', 'energia'],
  quiz: [
    ['Qual avenida passa em frente à praia?', ['Ocean Drive Solara', 'Rua Washington', 'Av. Collins Solara'], 0],
    ['O que passa por baixo do viaduto do metrô?', ['Barcos e jet skis', 'Aviões', 'Trens de carga'], 0],
    ['Onde fica a Estação Centro?', ['Do outro lado da baía', 'Dentro do mar', 'No alto da ponte do mar'], 0],
    ['Qual loja da orla corta cabelo?', ['Barbearia Navalha do Sol', 'Café Maré', 'Surf Shop Prancha do Sol'], 0],
    ['O que recarrega a energia do avatar?', ['Comer nas lanchonetes', 'Pular no mar', 'Buzinar'], 0],
  ],
};
const RESPAWN = 600, MAXC = 99999;
// t532: saúde/energia do avatar dura bem mais depois de comer
const SAT_FULL = 480;       // 8 min de jogo com a barra cheia depois de comer (antes: caía já nos primeiros segundos correndo)
const FED_TIME = 1680;      // depois disso, ainda bem alimentado por +20 min com queda suave
const RUN_DRAIN = 2.2;      // gasto normal correndo (%/s) — igual ao de antes
const RUN_DRAIN_FED = 0.55; // gasto bem alimentado: 4x mais lento
const clampT = (v, m) => { v = Math.floor(Number(v)); return Number.isFinite(v) ? Math.min(m, Math.max(0, v)) : 0; };
const clampInt = (v, a, b) => { v = Math.floor(Number(v)); return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a; };
function sig(o) { const s = 'sb489|' + o.c + '|' + o.e + '|' + o.hc + '|' + (o.bd ? 1 : 0); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

export class Vida489 {
  constructor(G) {
    this.G = G; this.st = this.load(); this.rate = []; this.coins = []; this.trainCoins = null; this.quizI = 0; this.mis = null; this.cool = 0; this.applied = null;
    G.moedas = this; G.tired = false;
    this.hud(); this.placeShopCoins(); this.hookFood(); this.applyLook(true);
  }
  // ---------------------------------------------------------------- salvar / validar
  load() {
    let o = null; try { o = JSON.parse(localStorage.getItem(VIDA.key) || 'null'); } catch (e) { o = null; }
    const d = { c: 0, e: 100, hc: -1, bd: false, got: {}, sat: 0, fed: 0 }; if (!o || typeof o !== 'object') return d;
    const st = { c: clampInt(o.c, 0, MAXC), e: clampInt(o.e, 0, 100), hc: (Number.isInteger(o.hc) && o.hc >= 0 && o.hc < VIDA.hair.length) ? o.hc : -1, bd: o.bd === true, got: {} };
    if (o.s !== sig(st)) { st.c = Math.min(st.c, 50); this.tamper = true; } // valor editado à mão: volta a um saldo seguro
    st.sat = st.fed = 0; if (o.s === sig(st)) { st.sat = clampT(o.sat, SAT_FULL); st.fed = clampT(o.fed, FED_TIME); } // t532: saciedade salva (só vale com assinatura íntegra)
    if (o.got && typeof o.got === 'object') { const now = Date.now(); let n = 0; for (const k of Object.keys(o.got)) { if (n++ > 400) break; if (!/^[a-z0-9:_-]{1,40}$/i.test(k)) continue; const t = Number(o.got[k]); if (Number.isFinite(t) && now - t < RESPAWN * 1000 && t <= now + 5000) st.got[k] = t; } }
    return st;
  }
  save() { const s = this.st; const o = { c: s.c, e: Math.round(s.e), hc: s.hc, bd: s.bd }; o.s = sig(o); o.got = s.got; o.sat = Math.round(s.sat || 0); o.fed = Math.round(s.fed || 0); try { localStorage.setItem(VIDA.key, JSON.stringify(o)); } catch (e) { } }
  add(n, why) { // única porta de entrada das moedas: valor limitado e taxa máxima (anti-trapaça)
    n = clampInt(n, -999, 60); const now = Date.now(); if (n > 0) { this.rate = this.rate.filter(t => now - t.t < 60000); const sum = this.rate.reduce((a, b) => a + b.n, 0); if (sum + n > 400) return false; this.rate.push({ t: now, n }); }
    if (this.st.c + n < 0) return false; this.st.c = clampInt(this.st.c + n, 0, MAXC); this.save(); this.draw(); return true;
  }
  get count() { return this.st.c; }
  // ---------------------------------------------------------------- HUD (moedas + energia)
  hud() {
    const h = document.getElementById('hud') || document.body; const box = this.box = el('div'); box.id = 'vida489Hud';
    this.cEl = el('span', 'vc'); const eb = el('span', 've'); this.eBar = el('i'); eb.appendChild(this.eBar); box.append(this.cEl, eb); h.appendChild(box);
    const card = this.card = el('div'); card.id = 'vida489Card'; card.hidden = true; h.appendChild(card);
    card.addEventListener('pointerdown', e => e.stopPropagation()); card.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); this.click(b.dataset.k || '', clampInt(b.dataset.i, -1, 99)); });
    this.draw(); this.layout(); addEventListener('resize', () => this.layout());
  }
  layout() { // t490: fica sempre ABAIXO do relógio/dinheiro e do botão de pausa (sem sobrepor), em qualquer tela
    const box = this.box; if (!box) return; const W = innerWidth; let y = 0;
    for (const id of ['topR', 'bPause', 'bBack']) { const e = document.getElementById(id); if (!e || e.hidden || !e.offsetParent) continue; const r = e.getBoundingClientRect(); if (r.width && r.right > W - 130) y = Math.max(y, r.bottom); }
    let top = Math.round((y || 100) + 8) + 'px', right = '';
    const pb = document.getElementById('bPause'); if (W < 700 && pb && pb.offsetParent) { const r = pb.getBoundingClientRect(); top = Math.round(r.top) + 'px'; right = Math.round(W - r.left + 8) + 'px'; } // celular: ao lado do botão de pausa (que desce com os recados)
    if (box.style.top !== top) box.style.top = top; if (box.style.right !== right) box.style.right = right;
  }
  draw() { this.cEl.textContent = VIDA.coin + ' ' + this.st.c.toLocaleString('pt-BR'); this.eBar.style.width = Math.round(this.st.e) + '%'; this.eBar.style.background = this.st.e < 20 ? '#ff6b5c' : '#4dffa0'; }
  toast(t, ms = 2200) { this.G.ui && this.G.ui.toast && this.G.ui.toast(t, ms); } // textos fixos do jogo (sem dado do usuário)
  // ---------------------------------------------------------------- moedas e prêmios dentro das lojas
  placeShopCoins() {
    const add = (id, x, z, y0, v, prize) => this.coins.push({ id, x, z, y: y0 + (prize ? 0.75 : 1.05), v, prize });
    for (const s of ESTAB.shops) { const x0 = ESTAB.x0, cz = (s.z0 + s.z1) / 2, y0 = surfaceY(ESTAB.x1 + 2, cz) - 0.02;
      add('e:' + s.id + ':1', x0 + 11.2, cz - 2, y0, 1); add('e:' + s.id + ':2', x0 + 15.7, cz + 2, y0, 1); add('e:' + s.id + ':3', x0 + 20.2, cz, y0, 1); add('e:' + s.id + ':p', x0 + 7, cz + 3, y0, 10, true); }
    for (const s of LOJAS.shops) { const x0 = LOJAS.x0, cz = (s.z0 + s.z1) / 2, y0 = surfaceY(LOJAS.x1 + 2, cz) - 0.02;
      for (let k = 0; k < 4; k++) add('l:' + s.id + ':' + k, x0 + 8 + k * 3.5, cz + (k % 2 ? 6 : -6), y0, 1); add('l:' + s.id + ':p', x0 + 14, cz, y0, 15, true); }
    const g = this.g = new THREE.Group(); this.G.scene.add(g);
    const cm = new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 0.85, roughness: 0.25, emissive: 0x6a4a00, emissiveIntensity: 0.6 });
    const pm = new THREE.MeshStandardMaterial({ color: 0xff5fa2, roughness: 0.4, emissive: 0x551133, emissiveIntensity: 0.5 });
    this.coinGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.05, 18).rotateX(Math.PI / 2); this.coinMat = cm;
    const pg = new THREE.BoxGeometry(0.5, 0.5, 0.5);
    for (const c of this.coins) { const m = new THREE.Mesh(c.prize ? pg : this.coinGeo, c.prize ? pm : cm); m.position.set(c.x, c.y, c.z); c.m = m; g.add(m); if (c.prize) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.1, 0.54), cm); r.position.y = 0.05; m.add(r); } }
  }
  pick(c) {
    if (!this.add(c.v, c.id)) return; this.st.got[c.id] = Date.now(); this.save(); c.m.visible = false;
    this.toast(c.prize ? '🎁 Prêmio encontrado! +' + c.v + ' ' + VIDA.coin : VIDA.coin + ' +' + c.v + ' moeda', c.prize ? 2400 : 900); this.G.audio && this.G.audio.chime && this.G.audio.chime('coin');
  }
  // ---------------------------------------------------------------- comida = energia
  hookFood() {
    const E = this.G.estab || this.G.estabs; if (!E || E._v489) return; E._v489 = true; const o = E.order.bind(E);
    E.order = (s) => { const before = s ? s.orders : 0; const r = o(s); if (s && s.orders > before && VIDA.food.includes(s.kind)) this.eat(s.kind === 'energia' ? 60 : 30); return r; };
    const a = E.act.bind(E); E.act = () => { if (E.here && E.here.kind === 'barbearia') { this.openBarber(); return true; } return a(); };
  }
  eat(n) { // t532: comer deixa o avatar bem alimentado (100%) e ativa a saciedade prolongada
    this.st.e = 100; this.st.sat = SAT_FULL; this.st.fed = FED_TIME; if (this.st.e > 20) this.G.tired = false; this.save(); this.draw(); this.toast('⚡ Energia recarregada: ' + Math.round(this.st.e) + '%', 1800); }
  // ---------------------------------------------------------------- barbearia
  openBarber() {
    const c = this.card; c.replaceChildren(); c.append(el('b', null, '💈 Barbearia Navalha do Sol'), el('div', 'vsub', 'Cor do cabelo ' + VIDA.coin + VIDA.priceHair + ' · barba ' + VIDA.coin + VIDA.priceBeard));
    const row = el('div', 'stAsk'); VIDA.hair.forEach(([n, col], i) => { const b = el('button', i === this.st.hc ? 'hot' : '', n); b.dataset.k = 'hair'; b.dataset.i = String(i); b.style.borderColor = '#' + col.toString(16).padStart(6, '0'); row.append(b); }); c.append(row);
    const r2 = el('div', 'stAsk'); const bb = el('button', '', this.st.bd ? '🧔 Tirar a barba' : '🧔 Fazer barba'); bb.dataset.k = 'beard'; const bx = el('button', '', '✖ Fechar'); bx.dataset.k = 'close'; r2.append(bb, bx); c.append(r2); c.hidden = false; this.barberOpen = true;
  }
  click(k, i) {
    if (this.cool > 0) return; this.cool = 0.35;
    if (k === 'close') { this.card.hidden = true; this.barberOpen = false; this.quizOpen = false; return; }
    if (k === 'hair' && i >= 0 && i < VIDA.hair.length) { if (i === this.st.hc) return; if (!this.add(-VIDA.priceHair)) { this.toast('💈 Faltam moedas ' + VIDA.coin + ' — procure moedas e prêmios dentro das lojas!'); return; } this.st.hc = i; this.save(); this.applyLook(true); this.toast('💈 Novo visual: cabelo ' + VIDA.hair[i][0].toLowerCase() + '!'); this.openBarber(); return; }
    if (k === 'beard') { if (!this.add(-VIDA.priceBeard)) { this.toast('💈 Faltam moedas ' + VIDA.coin); return; } this.st.bd = !this.st.bd; this.save(); this.applyLook(true); this.openBarber(); return; }
    if (k === 'quiz' && this.quizQ) { const [, , ok] = this.quizQ; this.quizOpen = false; this.card.hidden = true; if (i === ok) { this.add(10); this.toast('✅ Acertou! +10 ' + VIDA.coin, 2200); } else this.toast('Quase! A resposta era: ' + this.quizQ[1][ok], 2600); this.quizQ = null; this.quizDone = true; return; }
  }
  applyLook(force) {
    const hero = this.G.hero; if (!hero || !hero.g) return; if (!force && this.applied === hero.g.children.length + ':' + this.st.hc + this.st.bd) return; this.applied = hero.g.children.length + ':' + this.st.hc + this.st.bd;
    if (this.st.hc >= 0) { const col = VIDA.hair[this.st.hc][1]; hero.g.traverse(o => { if (!o.isMesh || o === this.beard) return; const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) if (m && m.color && (/hair|cabel/i.test(m.name || '') || /hair|cabel/i.test(o.name || ''))) m.color.setHex(col); }); if (hero.fb && hero.fb.hair && hero.fb.hair.material && hero.fb.hair.material.color) hero.fb.hair.material.color.setHex(col); }
    if (this.st.bd && !this.beard) { const g = new THREE.SphereGeometry(0.11, 12, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55).scale(1, 0.9, 0.75); this.beard = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x24150c, roughness: 0.95 })); }
    if (this.beard) { this.beard.visible = this.st.bd; if (this.st.bd) { this.beard.material.color.setHex(this.st.hc >= 0 ? VIDA.hair[this.st.hc][1] : 0x24150c); const k = Math.max(0.8, Math.min(1.5, hero.heightK || 1)); this.beard.position.set(0, 1.56 * k, 0.07); if (this.beard.parent !== hero.g) hero.g.add(this.beard); } }
  }
  // ---------------------------------------------------------------- metrô: moedas a bordo, missão e quiz
  metro() { const n = this.G.nov; return n && n.get && n.get('metro'); }
  trainSetup(mt) {
    if (this.trainCoins || !mt.train) return; const L = mt.LEN || 35, list = []; for (let x = -L / 2 + 2.5; x < L / 2 - 2; x += 3.2) list.push({ lx: x, lz: (list.length % 3 - 1) * 0.45, got: false });
    const im = new THREE.InstancedMesh(this.coinGeo, this.coinMat, list.length); im.frustumCulled = false; mt.train.add(im); this.trainCoins = { im, list, M: new THREE.Matrix4(), Z: new THREE.Matrix4().makeScale(0, 0, 0) };
  }
  updateMetro(dt, t) {
    const mt = this.metro(); if (!mt || !mt.built) return; this.trainSetup(mt); const tc = this.trainCoins; if (!tc) return; const r = mt.ride;
    const y = 0.95; tc.list.forEach((c, i) => { if (c.got) tc.im.setMatrixAt(i, tc.Z); else { tc.M.makeRotationY(t * 3 + i).setPosition(c.lx, y + Math.sin(t * 2 + i) * 0.06, c.lz); tc.im.setMatrixAt(i, tc.M); } }); tc.im.instanceMatrix.needsUpdate = true;
    if (!r) { if (this.mis) { this.mis = null; this.quizDone = false; } return; }
    if (!this.mis) { tc.list.forEach(c => c.got = false); this.mis = { need: 8, got: 0, done: false }; this.quizDone = false; this.toast('🚝 Missão a bordo: pegue 8 moedas ' + VIDA.coin + ' andando pelo trem (+20 de bônus). Depois tem quiz da cidade!', 3600); }
    if (r.sit == null) for (const c of tc.list) if (!c.got && Math.abs(c.lx - r.lx) < 0.9 && Math.abs(c.lz - r.lz) < 0.8) { c.got = true; if (this.add(1, 'trem')) { this.mis.got++; this.G.audio && this.G.audio.chime && this.G.audio.chime('coin'); if (!this.mis.done && this.mis.got >= this.mis.need) { this.mis.done = true; this.add(20, 'missao'); this.toast('🏅 Missão a bordo completa! +20 ' + VIDA.coin, 3000); } else if (!this.mis.done) this.toast(VIDA.coin + ' ' + this.mis.got + '/' + this.mis.need, 700); } }
    if (this.mis.done && !this.quizDone && !this.quizOpen) this.openQuiz();
  }
  openQuiz() {
    const q = this.quizQ = VIDA.quiz[this.quizI++ % VIDA.quiz.length]; this.quizOpen = true; const c = this.card; c.replaceChildren(); c.append(el('b', null, '❓ Quiz da cidade (+10 ' + VIDA.coin + ')'), el('div', 'vsub', q[0]));
    const row = el('div', 'stAsk'); const ord = [0, 1, 2].sort(() => Math.random() - 0.5); ord.forEach(i => { const b = el('button', '', q[1][i]); b.dataset.k = 'quiz'; b.dataset.i = String(i); row.append(b); }); /* ordem embaralhada: a certa não fica sempre em 1º */ c.append(row); c.hidden = false;
  }
  // ---------------------------------------------------------------- quadro a quadro
  update(dt, t, camera) {
    const G = this.G, p = G.player; if (!p) return; this.cool = Math.max(0, this.cool - dt);
    // energia: correr a pé gasta, andar/parado recupera devagar; sem energia = sem correr até recuperar 20%
    // t532: depois de comer, a saciedade fica cheia por SAT_FULL s (nada cai); depois o gasto fica 4x mais lento enquanto FED_TIME durar;
    // sem ter comido, volta ao ritmo normal. Os relógios andam em tempo real de jogo (correndo, nadando, dirigindo ou parado).
    const st = this.st; st.sat = Math.max(0, (st.sat || 0) - dt); st.fed = Math.max(0, (st.fed || 0) - dt);
    if (!p.vehicle) { const sp = Math.hypot(p.vx || 0, p.vz || 0);
      if (sp > 5.2) { if (st.sat > 0) st.e = 100; else st.e = Math.max(0, st.e - dt * (st.fed > 0 ? RUN_DRAIN_FED : RUN_DRAIN)); }
      else st.e = Math.min(100, st.e + dt * 0.35); }
    if (this.st.e <= 1 && !G.tired) { G.tired = true; this.toast('😮‍💨 Sem energia para correr — coma algo nas lanchonetes da orla ⚡', 3000); } else if (G.tired && this.st.e > 20) G.tired = false;
    this._lt = (this._lt || 0) + dt; if (this._lt > 0.2) { this._lt = 0; this.layout(); } this._et = (this._et || 0) + dt; if (this._et > 1) { this._et = 0; this.draw(); this.applyLook(false); this.layout(); }
    this._sv = (this._sv || 0) + dt; if (this._sv > 10) { this._sv = 0; this.save(); }
    // moedas das lojas: giram, aparecem só perto, voltam depois de 10 min
    const now = Date.now(), cx = camera.position.x, cz = camera.position.z; const near = Math.abs(cx - 277) < 140 && cz > -200 && cz < 360; this.g.visible = near;
    if (near) for (const c of this.coins) { const got = this.st.got[c.id]; if (got && now - got > RESPAWN * 1000) delete this.st.got[c.id]; c.m.visible = !this.st.got[c.id]; if (!c.m.visible) continue; c.m.rotation.y = t * 2.5; c.m.position.y = c.y + Math.sin(t * 2 + c.x) * 0.06;
      if (!p.vehicle && Math.abs(p.x - c.x) < 0.95 && Math.abs(p.z - c.z) < 0.95 && Math.abs((p.y || c.y) - c.y) < 2.5) this.pick(c); }
    this.updateMetro(dt, t);
    const E = G.estab || G.estabs; if (this.barberOpen && !(E && E.here && E.here.kind === 'barbearia')) { this.barberOpen = false; this.card.hidden = true; }
    if (this.quizOpen) { const mt = this.metro(); if (!mt || !mt.ride) { this.quizOpen = false; this.card.hidden = true; } }
  }
}
