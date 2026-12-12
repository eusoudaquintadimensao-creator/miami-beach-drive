// t480: Solara em 3D, a anfitriã do jogo, em pé perto do ponto de partida. Modelo próprio (MakeHuman/MPFB CC0 + texturas feitas por nós),
// 10 mil triângulos, esqueleto humanoide (nomes estilo Mixamo), GLB com meshopt + WebP (~250 KB). Carrega DEPOIS do primeiro quadro, só quando
// você está por perto; de longe (ou antes de carregar, ou se falhar) aparece um "impostor" (foto do próprio modelo, 11 KB) virado para a câmera.
// Movimento parado procedural (respiração, peso, olhar, piscar de mão) — sem arquivos de animação. Cartão de saudação ao chegar perto.
import * as THREE from 'three';
import { surfaceY, walkable, roadAt } from './world.js';
const $ = (id) => document.getElementById(id);

// ---- tema (o Neon Distrito troca só este bloco)
export const SOL3D = {
  x: 312.8, z: -155.5, face: 'player0', // de frente para quem chega pelo início
  name: 'Solara', icon: '☀️', glow: null,
  hi: ['Oi! Que bom te ver em Solara Bay ☀️', 'Bem-vindo(a)! A praia está linda hoje.', 'Que dia bonito para passear pela orla!'],
  tips: ['Dica: siga o ícone no mapa para entregas, fotos e corridas.', 'Dica: as lojas da orla têm café, lanche, surf e sorvete.', 'Dica: os jipes da praia andam bem na areia. Dirija com cuidado!', 'Dica: no menu ☰ você troca de personagem e de roupa.', 'Dica: à noite a cidade acende as luzes. Vale um passeio!'],
  bye: 'Até mais! Aproveite o passeio 😊',
};
const FULL_D = { low: 22, medium: 40, high: 55 }, SPRITE_D = 260, LOAD_D = 120, CARD_D = 4.2;
let libsP = null;
function libs() { // mesmos módulos do avatar.js (já em cache depois do 1º carregamento)
  if (!libsP) libsP = Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/libs/meshopt_decoder.module.js').catch(() => null)]).then(([a, d]) => ({ GLTFLoader: a.GLTFLoader, meshopt: d && d.MeshoptDecoder }));
  return libsP;
}
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3();

export class Solara3D {
  constructor(G, scene, Q) {
    this.G = G; this.scene = scene; this.level = (Q && Q.level) || 'medium'; this.T = SOL3D;
    const p = this.spot(); this.x = p.x; this.z = p.z; this.y = surfaceY(p.x, p.z);
    this.h0 = Math.atan2((G.player ? G.player.x : p.x) - p.x, (G.player ? G.player.z : p.z + 5) - p.z); this.h = this.h0;
    this.g = new THREE.Group(); this.g.name = 'Solara3D'; this.g.position.set(this.x, this.y, this.z); scene.add(this.g);
    // impostor: imagem do próprio modelo (fundo transparente), 0,9 m x 1,8 m
    const tex = new THREE.TextureLoader().load(new URL('../assets/solara3d/solara-impostor.webp', import.meta.url).href); tex.colorSpace = THREE.SRGBColorSpace;
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, alphaTest: 0.4, depthWrite: true, fog: true }));
    this.sprite.scale.set(0.9, 1.8, 1); this.sprite.position.y = 0.9; this.sprite.center.set(0.5, 0.5); this.g.add(this.sprite);
    this.model = null; this.state = 'idle'; this.loadErr = null; this.t0 = 0; this.wave = 0; this.near = false; this.greets = 0; this.tip = 0; this.cool = 0;
    this.ui();
  }
  spot() { // ponto do tema; se cair em rua/água, procura ao redor um lugar de pedestre
    const T = this.T; const ok = (x, z) => { try { return walkable(x, z) && !(roadAt && roadAt(x, z)); } catch (e) { return true; } };
    if (ok(T.x, T.z)) return { x: T.x, z: T.z };
    for (let r = 1; r <= 12; r++) for (let a = 0; a < 16; a++) { const x = T.x + Math.cos(a / 16 * 6.283) * r, z = T.z + Math.sin(a / 16 * 6.283) * r; if (ok(x, z)) return { x, z }; }
    return { x: T.x, z: T.z };
  }
  async load() {
    if (this.state !== 'idle') return; this.state = 'loading';
    try {
      const L = await libs(); const ld = new L.GLTFLoader(); if (L.meshopt) ld.setMeshoptDecoder(L.meshopt);
      const gltf = await ld.loadAsync(new URL('../assets/solara3d/solara.mo.glb', import.meta.url).href);
      const root = gltf.scene; root.name = 'SolaraModel'; const low = this.level === 'low';
      root.traverse(o => {
        if (!o.isMesh) return; o.frustumCulled = false; o.castShadow = !low; o.receiveShadow = false;
        for (const m of [].concat(o.material)) {
          if (/cabelo/i.test(m.name)) { m.side = THREE.DoubleSide; m.alphaTest = 0.5; m.transparent = false; }
          if (low) { m.normalMap = null; } // celular fraco: sem mapa de normais
          m.envMapIntensity = 0.9; m.needsUpdate = true;
        }
      });
      const B = {}; root.traverse(o => { if (o.isBone) { const k = o.name.replace(/^mixamorig[:_]?/, '').replace(/[^A-Za-z0-9]/g, ''); B[k] = o; } });
      this.B = B; this.rest = {}; for (const k in B) this.rest[k] = B[k].quaternion.clone();
      this.model = root; this.g.add(root); this.state = 'ready'; this.t0 = this.G.t || 0;
      this.tris = 0; root.traverse(o => { if (o.isMesh && o.geometry.index) this.tris += o.geometry.index.count / 3; });
    } catch (e) { this.state = 'failed'; this.loadErr = String(e && e.message || e); console.info('Solara 3D: usando a imagem (falha ao carregar o modelo):', this.loadErr); }
  }
  // gira um osso por um eixo do ESPAÇO DO MODELO (independe da orientação local dos ossos do arquivo)
  rotModel(name, axis, ang) {
    const b = this.B[name]; if (!b || !ang) return; const par = b.parent; par.updateWorldMatrix(true, false);
    this.model.getWorldQuaternion(_q2); par.getWorldQuaternion(_q); // q_par^-1 * (q_model * R * q_model^-1) * q_par
    const R = new THREE.Quaternion().setFromAxisAngle(axis, ang); const W = _q2.clone().multiply(R).multiply(_q2.clone().invert());
    const L = _q.clone().invert().multiply(W).multiply(_q); b.quaternion.premultiply(L);
  }
  // aponta um osso (de b até o filho c) para uma direção do espaço do modelo, misturando por w (0..1)
  aim(b, c, dir, w) {
    const B = this.B; if (!B[b] || !B[c] || w <= 0) return; B[b].updateWorldMatrix(true, false); B[c].updateWorldMatrix(false, false);
    const p0 = new THREE.Vector3().setFromMatrixPosition(B[b].matrixWorld), p1 = new THREE.Vector3().setFromMatrixPosition(B[c].matrixWorld);
    const cur = p1.sub(p0).normalize(); this.model.getWorldQuaternion(_q2); const want = new THREE.Vector3(...dir).normalize().applyQuaternion(_q2);
    const Rw = new THREE.Quaternion().setFromUnitVectors(cur, want); Rw.slerp(new THREE.Quaternion(), 1 - Math.min(1, w));
    B[b].parent.getWorldQuaternion(_q); B[b].quaternion.premultiply(_q.clone().invert().multiply(Rw).multiply(_q));
  }
  pose(t, dt, look) {
    const B = this.B; if (!B) return; for (const k in this.rest) B[k].quaternion.copy(this.rest[k]);
    this.model.updateMatrixWorld(true);
    const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
    const br = Math.sin(t * 1.6) * 0.5 + 0.5, sway = Math.sin(t * 0.37);
    // braços relaxados (o arquivo está em pose A), cotovelo levemente dobrado, respiração
    this.rotModel('LeftArm', Z, -0.6 + br * 0.015); this.rotModel('RightArm', Z, 0.6 - br * 0.015);
    this.rotModel('LeftForeArm', X, -0.12); this.rotModel('RightForeArm', X, -0.12);
    this.rotModel('Spine1', X, -0.012 * br); this.rotModel('Spine2', X, -0.018 * br);
    // t491: postura feminina suave (peso numa perna, ombros relaxados, cabeça levemente inclinada)
    this.rotModel('Hips', Z, 0.035 + 0.018 * sway); this.rotModel('Spine', Z, -0.022 - 0.014 * sway); this.rotModel('Spine2', Z, -0.012);
    this.rotModel('LeftUpLeg', Z, -0.035 - 0.012 * sway); this.rotModel('RightUpLeg', Z, -0.02 - 0.012 * sway); this.rotModel('RightLeg', X, 0.08); this.rotModel('RightUpLeg', X, -0.04);
    // aceno (saudação): ergue o antebraço direito e balança a mão
    if (this.wave > 0) {
      const w = Math.min(1, Math.min(this.wave, 2.6 - this.wave + 0.0001) / 0.35);
      this.aim('RightArm', 'RightForeArm', [-0.8, 0.28, 0.3], w);
      this.aim('RightForeArm', 'RightHand', [-0.2 + Math.sin(t * 8) * 0.28, 1, 0.22], w);
    }
    // olhar: cabeça/pescoço viram para o jogador (limitado), suave
    const ly = THREE.MathUtils.clamp(look, -0.9, 0.9);
    this.rotModel('Neck', Y, ly * 0.4); this.rotModel('Head', Y, ly * 0.5); this.rotModel('Head', X, 0.04 + 0.02 * Math.sin(t * 0.5)); this.rotModel('Head', Z, 0.05);
  }
  ui() {
    const c = document.createElement('div'); c.id = 'solCard'; c.hidden = true; c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', 'Solara');
    ($('hud') || document.body).appendChild(c); this.card = c;
    c.addEventListener('pointerdown', e => e.stopPropagation());
    c.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); if (b.dataset.k === 'tip') this.nextTip(); else if (b.dataset.k === 'wave') this.doWave(); });
  }
  text(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; } // textos só do código, mesmo assim escapados
  doWave() { this.wave = 2.6; this.G.ui && this.G.ui.toast && this.G.ui.toast(`${this.T.icon} <b>${this.text(this.T.name)}</b> acena de volta 👋`, 1600); return true; }
  nextTip() { const T = this.T; this.tip = (this.tip + 1) % T.tips.length; this.cardMsg = T.tips[this.tip]; this.card._k = null; return true; }
  act() { const p = this.G.player; if (!p || p.vehicle || !this.near) return false; return this.nextTip(); }
  update(dt, t, camera) {
    const G = this.G, p = G.player; if (!p) return; const pv = p.vehicle, px = pv ? pv.x : p.x, pz = pv ? pv.z : p.z;
    const dc = Math.hypot(camera.position.x - this.x, camera.position.z - this.z), dp = Math.hypot(px - this.x, pz - this.z);
    if (this.state === 'idle' && G.ready && Math.min(dc, dp) < LOAD_D && (t - (this.readyT || (this.readyT = t))) > (this.level === 'low' ? 10 : 6)) { // espera a partida assentar
      this.state = 'queued'; const go = () => { this.state = 'idle'; this.load(); }; setTimeout(go, 300); }
    const full = this.state === 'ready' && dc < (FULL_D[this.level] || 40);
    this.g.visible = dc < SPRITE_D; if (!this.g.visible) { this.card.hidden = true; return; }
    if (this.model) this.model.visible = full; this.sprite.visible = !full;
    // vira devagar para o jogador quando ele chega perto; depois volta à posição
    const want = dp < 14 ? Math.atan2(px - this.x, pz - this.z) : this.h0;
    let d = want - this.h; d = Math.atan2(Math.sin(d), Math.cos(d)); const turn = THREE.MathUtils.clamp(d, -1.2 * dt, 1.2 * dt);
    const look = THREE.MathUtils.clamp(d, -0.9, 0.9); if (Math.abs(d) > 0.6) { this.h += turn; this.h = Math.atan2(Math.sin(this.h), Math.cos(this.h)); } this.g.rotation.y = this.h;
    if (this.wave > 0) this.wave = Math.max(0, this.wave - dt);
    if (full) this.pose(t, dt, look);
    // saudação: card + aceno ao chegar a pé
    const near = !pv && dp < CARD_D && !G.paused; this.cool = Math.max(0, this.cool - dt);
    if (near && !this.near) { this.greets++; this.cardMsg = this.T.hi[this.greets % this.T.hi.length]; this.card._k = null; if (this.cool <= 0) { this.wave = 2.6; this.cool = 20; } }
    if (!near && this.near && this.greets) { G.ui && G.ui.toast && G.ui.toast(`${this.T.icon} <b>${this.text(this.T.name)}</b>: “${this.text(this.T.bye)}”`, 1800); }
    this.near = near;
    const show = near && !(G.boutique && G.boutique.isOpen) && !(G.estabs && (G.estabs.here || G.estabs.near));
    if (this.card.hidden === !!show) this.card.hidden = !show;
    if (show && this.card._k !== this.cardMsg) { this.card._k = this.cardMsg; const ky = G.touch ? '' : ' (E)';
      this.card.innerHTML = `<b>${this.T.icon} ${this.text(this.T.name)}</b><div class="solMsg">“${this.text(this.cardMsg || '')}”</div><div class="stAsk"><button data-k="tip" class="hot">💡 Dica${ky}</button><button data-k="wave">👋 Acenar</button></div>`; }
  }
  info() { return { state: this.state, x: this.x, z: this.z, y: this.y, h: this.h, full: !!(this.model && this.model.visible), sprite: this.sprite.visible, tris: this.tris || 0, bones: this.B ? Object.keys(this.B).length : 0, near: this.near, card: !this.card.hidden, err: this.loadErr, level: this.level }; }
}
