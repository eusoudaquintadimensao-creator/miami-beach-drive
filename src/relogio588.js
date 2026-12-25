// t588 (ACDM-53): Relógio 3D — relógio estilizado preso ao pulso do avatar 3D (caixa metálica, aro luminoso e mostrador
// com ponteiros), app "⌚ Relógio 3D" no celular do jogo, mostrador compacto em área livre do HUD (tecla I, configurável)
// e painel 3D com 3 abas: Progresso (dados reais salvos do jogo), Telemetria científica ao vivo e Guia & Botões contextual.
// Carregado só depois de Jogar pelo t483 (0 KB no carregamento inicial). DOM seguro (createElement/textContent), sem rede.
import * as THREE from 'three';
import { districtName, roadAt, groundY } from './world.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const num = (v, d) => (Number.isFinite(+v) ? +v : (d || 0));
const fmt = (v) => Math.round(num(v)).toLocaleString('pt-BR');
const wrapA = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const DEG = 180 / Math.PI, GRAV = 9.81;
const KEYS = { KeyI: 'I', Digit9: '9', Digit0: '0' };
const TABS = [['progresso', '🏆 Progresso'], ['telemetria', '📡 Telemetria'], ['guia', '🎮 Guia & Botões']];
const ARENA = { x0: -858, x1: -666, z0: 186, z1: 374 };
const PAD = 8, GAP = 6;
const WX = { limpo: '☀️ Céu limpo', nublado: '⛅ Nublado', chuva: '🌧️ Chuva' };

// ---------------------------------------------------------------- guia: mecânicas e botões (teclado · toque)
const CATS = [
  { id: 'pe', icon: '🚶', nome: 'A pé & Exploração', itens: [
    ['Andar / olhar', 'W A S D ou setas · mouse', 'Analógico à esquerda · arrastar a tela'], ['Correr', 'Shift', 'Empurrar o analógico até a borda'], ['Pular', 'Espaço', 'Botão ⤒'],
    ['Entrar em veículo / interagir', 'E', 'Botão de ação (🚘 / ▶)'], ['Chamar seu carro', 'B', 'Atalho 🚘'], ['Mochila a jato', 'J', 'Atalho 🎒'], ['Prancha flutuante', 'U', 'Botão 🛹 Prancha'],
    ['Tirar foto', 'F', 'Botão 📷'], ['Mapa', 'M', 'Botão 🗺️'], ['Câmera', 'C', 'Botão 🎥'], ['Relógio 3D', 'I (ou 9 / 0)', 'Mostrador ⌚ na tela']] },
  { id: 'carro', icon: '🚗', nome: 'Direção & Nitro', itens: [
    ['Acelerar', 'W ou seta para cima', 'Botão VEL'], ['Frear / ré', 'S ou seta para baixo', 'Freio · R (ré) · N (neutro)'], ['Virar', 'A e D ou setas', 'Analógico ou volante virtual'],
    ['Nitro', 'Shift ou N', 'Botão 🔥 Nitro'], ['Freio de mão', 'Espaço', 'Botão Drift'], ['Buzina', 'H', 'Botão 📯'], ['Desvirar / reposicionar', 'T', 'Botão ↺'], ['Sair do veículo', 'E', 'Botão de ação'], ['Câmera', 'C', 'Botão 🎥']] },
  { id: 'drift', icon: '🏁', nome: 'Drift & Corridas', itens: [
    ['Drift', 'Entre rápido na curva + Espaço', 'Segure Drift enquanto vira'], ['Menu de corridas', 'Celular (P) > Corridas', 'Atalho 🏁'], ['Ponte do Mar (drift)', 'O', 'Atalho 🌉'],
    ['Desafiar rival da madrugada', 'L (piscar o farol)', 'Atalho 💡'], ['Voltar ao último portão', 'T', 'Botão ↺'], ['Nitro nas retas', 'Shift ou N', 'Botão 🔥']] },
  { id: 'aereo', icon: '✈️', nome: 'Aviação & Helicóptero', itens: [
    ['Chamar helicóptero', 'G', 'Atalho 🚁'], ['Helicóptero: subir / descer', 'Espaço / Ctrl', 'Botões ⤒ / ⤓'], ['Helicóptero: mover', 'W A S D', 'Analógico'],
    ['Chamar avião anfíbio', 'Y', 'Atalho ✈️'], ['Avião: barril · looping · giro', 'Q · R · T', 'Botões de manobra na tela'], ['Avião: turbo', 'Shift ou N', 'Botão 🔥'],
    ['Paraquedas / asa-delta: térmica', 'Espaço', 'Botão ⤒'], ['Paraquedas / asa-delta: descer / subir', 'Shift / Q', 'Analógico']] },
  { id: 'mar', icon: '🌊', nome: 'Mar & Jet Ski', itens: [
    ['Subir no jet ski / barco', 'E perto dele na água', 'Botão de ação'], ['Acelerar / virar', 'W A S D', 'VEL + analógico'], ['Turbo', 'Shift ou N', 'Botão 🔥'], ['Corridas na água', 'Celular > Corridas', 'Atalho 🏁']] },
  { id: 'offroad', icon: '🏝️', nome: 'Ilha Off-Road & Manobras', itens: [
    ['Ir à ilha', 'Ponte ao lado da Arena do Big Truck', 'Mapa 🗺️'], ['Backflip · Superman · Whip', '1 · 2 · 3 (no ar)', 'Botões redondos de manobra'], ['Heel Clicker · No-Hander', '4 · 5 (no ar)', 'Botões redondos de manobra'],
    ['Pouso perfeito', 'Termine a manobra antes do chão', 'Idem'], ['Rally na terra', 'Espaço no começo da curva', 'Botão Drift'], ['Escolher prova', 'Portal da praça da ilha', 'Atalho 🏁 > Motocross / Rally']] },
  { id: 'toquio', icon: '⛩️', nome: 'Distrito Tóquio & Armaduras', itens: [
    ['Entrar nas lojas', 'Andar pela porta', 'Analógico'], ['Usar balcão / manequim / sino', 'E', 'Botão ▶'], ['Relíquias', 'Passar por cima a pé', 'Idem'],
    ['Vestir Samurai ou Ninja', 'Manequim do dojô (E)', 'Celular > Avatar > Distrito Tóquio'], ['Ir ao portal', 'Celular > Tóquio', 'App ⛩️ Tóquio']] },
  { id: 'celular', icon: '📱', nome: 'Celular & Solara IA', itens: [
    ['Abrir / fechar o celular', 'P ou Esc', 'Botão 📱'], ['Falar com a Solara', 'Botão da Solara', 'Botão da Solara'], ['Rádio', 'R', 'Botão 📻'], ['Gravar vídeo', 'V', 'Botão 🔴'],
    ['Relógio 3D pelo celular', 'P > ⌚ Relógio 3D', 'App ⌚ Relógio 3D'], ['Pausa', 'Esc', 'Botão de pausa']] },
  
];
const MODE_CAT = { pe: 'pe', nado: 'pe', prancha: 'pe', mochila: 'pe', carro: 'carro', rally: 'offroad', motocross: 'offroad', moto: 'carro', bigtruck: 'carro', bike: 'carro', heli: 'aereo', aviao: 'aereo', paraquedas: 'aereo', asadelta: 'aereo', jetski: 'mar', barco: 'mar' };
const MODE_TXT = { pe: '🚶 A pé', nado: '🏊 Nadando', prancha: '🛹 Prancha flutuante', mochila: '🎒 Mochila a jato', carro: '🚗 Carro', rally: '🚙 Rally 4x4', motocross: '🏍️ Motocross', moto: '🏍️ Moto', bigtruck: '🛻 Big Truck', bike: '🚲 Bike / patinete', heli: '🚁 Helicóptero', aviao: '✈️ Avião', paraquedas: '🪂 Paraquedas', asadelta: '🪁 Asa-delta', jetski: '🌊 Jet ski', barco: '🚤 Barco' };

const CSS = [
  '#rl588Btn{position:fixed;left:-200px;top:-200px;z-index:46;width:44px;height:44px;padding:0;border-radius:50%;border:2px solid var(--rl588a);background:radial-gradient(circle at 35% 30%,#3a4050,#0d1018 70%);color:#fff;font:800 9px/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;cursor:pointer;pointer-events:auto;touch-action:manipulation;box-shadow:0 0 10px var(--rl588a),inset 0 2px 3px rgba(255,255,255,.35),inset 0 -3px 5px rgba(0,0,0,.6);-webkit-tap-highlight-color:transparent;text-shadow:0 1px 2px #000}',
  '#rl588Btn i{font-style:normal;font-size:15px;line-height:1}#rl588Btn[hidden],#rl588[hidden]{display:none!important}',
  'body.clean #rl588Btn,body.cine #rl588Btn{display:none!important}',
  '#rl588{position:fixed;inset:0;z-index:62;display:flex;align-items:center;justify-content:center;background:rgba(4,6,12,.42);pointer-events:auto}',
  '#rl588 .rlCard{width:min(560px,96vw);max-height:94vh;display:flex;flex-direction:column;border-radius:22px;background:linear-gradient(160deg,#2b303b,#12151c 60%);border:1.5px solid rgba(255,255,255,.55);box-shadow:0 18px 40px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.35);color:#eef2f8;font:500 13px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow:hidden}',
  '#rl588 .rlTop{display:flex;align-items:center;gap:12px;padding:12px 14px 8px;perspective:600px}',
  '#rl588 .rlDial{width:118px;height:118px;flex:0 0 118px;border-radius:50%;transform:rotateX(16deg) rotateY(-14deg);transform-style:preserve-3d;box-shadow:0 10px 18px rgba(0,0,0,.55),0 0 16px var(--rl588a)}',
  '#rl588 .rlInfo{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}#rl588 .rlTime{font:900 26px/1 system-ui,sans-serif;letter-spacing:.02em}',
  '#rl588 .rlChip{display:inline-block;align-self:flex-start;padding:3px 9px;border-radius:99px;background:var(--rl588a);color:#081018;font-weight:900;font-size:12px}#rl588 .rlSub{color:#b9c3d3;font-size:12px}',
  '#rl588 .rlX{align-self:flex-start;width:36px;height:36px;border-radius:12px;border:1px solid rgba(255,255,255,.5);background:rgba(255,255,255,.12);color:#fff;font-size:17px;font-weight:900;cursor:pointer}',
  '#rl588 .rlTabs{display:flex;gap:6px;padding:0 12px 8px}#rl588 .rlTabs button{flex:1;padding:8px 4px;border-radius:12px;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.07);color:#dfe6f2;font:800 12px/1.1 system-ui,sans-serif;cursor:pointer}',
  '#rl588 .rlTabs button[aria-selected=true]{background:var(--rl588a);color:#081018;border-color:transparent}',
  '#rl588 .rlBody{overflow:auto;padding:4px 14px 14px;-webkit-overflow-scrolling:touch}#rl588 h4{margin:10px 0 4px;font:900 11px/1.2 system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--rl588a)}',
  '#rl588 .rlGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}#rl588 .rlKV{padding:7px 9px;border-radius:12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1)}',
  '#rl588 .rlKV small{display:block;color:#9fabbd;font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:.04em}#rl588 .rlKV b{display:block;font-size:15px;font-weight:900;color:#fff}#rl588 .rlKV em{display:block;font-style:normal;font-size:11px;color:#b9c3d3}',
  '#rl588 .rlCats{display:flex;flex-wrap:wrap;gap:5px;margin:4px 0 6px}#rl588 .rlCats button{padding:6px 9px;border-radius:99px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:#e7edf6;font:700 11.5px/1 system-ui,sans-serif;cursor:pointer}',
  '#rl588 .rlCats button.on{background:rgba(255,255,255,.2);border-color:var(--rl588a)}#rl588 .rlCats button.ctx{box-shadow:0 0 0 2px var(--rl588a)}',
  '#rl588 table{width:100%;border-collapse:collapse;font-size:12px}#rl588 th{text-align:left;color:#9fabbd;font-size:10.5px;text-transform:uppercase;padding:4px}#rl588 td{padding:5px 4px;border-top:1px solid rgba(255,255,255,.08);vertical-align:top}#rl588 td:first-child{font-weight:800}',
  '#rl588 .rlCtx{padding:7px 10px;border-radius:12px;background:rgba(255,255,255,.08);border-left:4px solid var(--rl588a);margin:6px 0}#rl588 .rlKeys{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:8px}',
  '#rl588 .rlKeys button{padding:5px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.07);color:#fff;font-weight:800;cursor:pointer}#rl588 .rlKeys button.on{background:var(--rl588a);color:#081018}',
  '@media (max-width:480px){#rl588 .rlDial{width:92px;height:92px;flex-basis:92px}#rl588 .rlTime{font-size:21px}#rl588 .rlGrid{grid-template-columns:repeat(2,1fr)}}',
].join('\n');

function vis(el) {
  if (!el || el.hidden) return false; const cs = getComputedStyle(el);
  if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.06) return false;
  const r = el.getBoundingClientRect(); return r.width > 3 && r.height > 3 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
}
const hits = (a, b, g) => a.l < b.r + g && a.r > b.l - g && a.t < b.b + g && a.b > b.t - g;

export class Relogio588 {
  constructor(G) {
    this.G = G;
    this.isNeon = !!(G.isNeon || /neon/i.test(document.title));
    this.cats = CATS.filter(c => !c.neon || this.isNeon);
    this.accent = this.isNeon ? '#ff4fb4' : '#39d0ff';
    this.open = false; this.tab = 'progresso'; this.cat = null; this.wrist = null; this._wModel = null; this._wArm = null;
    this.tel = { mode: 'pe', kmh: 0, ms: 0, alt: 0, agl: 0, g: 0, gMax: 0, gV: 0, drift: 0, yaw: 0, x: 0, z: 0 };
    this._prev = null; this._acc = 0; this._ui = 0; this._place = 0; this._wT = 0; this._min = -1; this.stats = { opens: 0, phoneOpens: 0, keyOpens: 0, btnOpens: 0, places: 0, hiddenNoSpace: 0, renders: 0 };
    this._loadSave();
    this._css(); this._buildBtn(); this._buildPanel(); this._buildWatch(); this._hookPhone(); this._hookKeys();
    G.relogio588 = this;
  }

  // ---------------------------------------------------------------- salvo (lista branca)
  _loadSave() {
    const sv = this.G.save; let d = sv && sv.relogio588; if (!d || typeof d !== 'object' || Array.isArray(d)) d = {};
    const key = Object.prototype.hasOwnProperty.call(KEYS, d.key) ? d.key : 'KeyI';
    const zones = Array.isArray(d.zones) ? [...new Set(d.zones.filter(z => typeof z === 'string' && z.length < 40 && /^[\p{L}\p{N} ().\-]+$/u.test(z)))].slice(0, 40) : [];
    this.data = { key, zones };
    if (sv) sv.relogio588 = this.data;
  }
  _persist() { const G = this.G; if (G.save) G.save.relogio588 = this.data; try { G.persist && G.persist(); } catch (e) { } }

  // ---------------------------------------------------------------- DOM seguro
  _el(tag, cls, txt, parent) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = String(txt); if (parent) parent.appendChild(e); return e; }
  _css() { if ($('rl588css')) return; const st = document.createElement('style'); st.id = 'rl588css'; st.textContent = CSS; document.head.appendChild(st); document.documentElement.style.setProperty('--rl588a', this.accent); }
  _buildBtn() {
    const b = this.btn = this._el('button', null, null, document.body); b.id = 'rl588Btn'; b.type = 'button'; b.hidden = true;
    b.title = 'Relógio 3D (' + KEYS[this.data.key] + ')'; b.setAttribute('aria-label', 'Abrir o Relógio 3D');
    this._el('i', null, '⌚', b); this.btnTime = this._el('span', null, '--:--', b);
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); b.blur(); this.stats.btnOpens++; this.toggle(); });
  }
  _buildPanel() {
    const p = this.panel = this._el('div', null, null, document.body); p.id = 'rl588'; p.hidden = true; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); p.setAttribute('aria-label', 'Relógio 3D');
    p.addEventListener('pointerdown', (e) => { if (e.target === p) this.close(); });
    const c = this.card = this._el('div', 'rlCard', null, p);
    const top = this._el('div', 'rlTop', null, c);
    const cv = this.dial = this._el('canvas', 'rlDial', null, top); cv.width = 236; cv.height = 236; cv.id = 'rl588Dial';
    const info = this._el('div', 'rlInfo', null, top);
    this.uTime = this._el('div', 'rlTime', '--:--', info); this.uMode = this._el('span', 'rlChip', '', info); this.uZone = this._el('span', 'rlSub', '', info); this.uWx = this._el('span', 'rlSub', '', info);
    const x = this._el('button', 'rlX', '✕', top); x.type = 'button'; x.id = 'rl588Close'; x.setAttribute('aria-label', 'Fechar o Relógio 3D'); x.onclick = (e) => { e.stopPropagation(); this.close(); };
    const tabs = this._el('div', 'rlTabs', null, c); tabs.setAttribute('role', 'tablist'); this.tabBtns = {};
    for (const [id, txt] of TABS) { const b = this._el('button', null, txt, tabs); b.type = 'button'; b.dataset.tab = id; b.setAttribute('role', 'tab'); b.onclick = (e) => { e.stopPropagation(); b.blur(); this.setTab(id); }; this.tabBtns[id] = b; }
    this.body = this._el('div', 'rlBody', null, c); this.body.id = 'rl588Body';
  }

  // ---------------------------------------------------------------- relógio 3D no pulso
  _buildWatch() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; this._faceCv = cv;
    this.faceTex = new THREE.CanvasTexture(cv); this.faceTex.colorSpace = THREE.SRGBColorSpace;
    const ac = new THREE.Color(this.accent);
    this.mats = {
      metal: new THREE.MeshStandardMaterial({ color: 0xc9ced8, metalness: 0.92, roughness: 0.26 }),
      strap: new THREE.MeshStandardMaterial({ color: this.isNeon ? 0x1a1426 : 0x1d222b, roughness: 0.72, metalness: 0.1 }),
      rim: new THREE.MeshStandardMaterial({ color: ac, emissive: ac, emissiveIntensity: 1.6, metalness: 0.4, roughness: 0.3 }),
      face: new THREE.MeshBasicMaterial({ map: this.faceTex }),
    };
    this._drawFace(true);
  }
  _makeWatch(big) {
    const R = big ? 0.066 : 0.043, Z = R + 0.012, M = this.mats, g = new THREE.Group(); g.name = 'rl588_relogio_pulso';
    const strap = new THREE.Mesh(new THREE.TorusGeometry(R, 0.009, 6, 22), M.strap); strap.rotation.x = Math.PI / 2; strap.scale.set(1, 0.82, 1.6); strap.name = 'rl588_pulseira'; g.add(strap);
    const cs = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.029, 0.014, 24), M.metal); cs.rotation.x = Math.PI / 2; cs.position.z = Z; cs.name = 'rl588_caixa'; g.add(cs);
    const bz = new THREE.Mesh(new THREE.TorusGeometry(0.0255, 0.0036, 8, 28), M.rim); bz.position.z = Z + 0.0072; bz.name = 'rl588_aro'; g.add(bz);
    const fc = new THREE.Mesh(new THREE.CircleGeometry(0.023, 28), M.face); fc.position.z = Z + 0.0074; fc.name = 'rl588_mostrador'; g.add(fc);
    const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.008, 10), M.metal); cr.rotation.z = Math.PI / 2; cr.position.set(0.032, 0, Z); cr.name = 'rl588_coroa'; g.add(cr);
    for (const s of [-1, 1]) { const lug = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 0.008), M.metal); lug.position.set(0, s * 0.028, Z - 0.002); g.add(lug); }
    g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    return g;
  }
  _armored() { const G = this.G; try { if (G.toquio587 && G.toquio587.armor) return true; const ex = G.armaduras519 || (G.nov && G.nov.get && G.nov.get('armaduras519')); return !!(ex && ex.isArmorEquipped && ex.isArmorEquipped()); } catch (e) { return false; } }
  _disposeWatch() { const w = this.wrist; if (!w) return; if (w.parent) w.parent.remove(w); w.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); }); this.wrist = null; }
  _attachWatch() {
    const G = this.G, hero = G.hero; if (!hero) return false;
    const model = hero.rig && hero.rig.model, big = this._armored();
    this._disposeWatch(); this._wModel = model || null; this._wArm = big;
    const w = this._makeWatch(big); this.wrist = w;
    if (!model) { const root = (hero.fb && hero.fb.g) || hero.g; if (!root) return false; w.position.set(0.24, 0.92, 0.02); w.rotation.set(0, Math.PI / 2, 0); root.add(w); this.wristBone = 'boneco'; return true; }
    model.updateMatrixWorld(true);
    const fa = model.getObjectByName('LowerArmL'), hand = model.getObjectByName('PalmL'), hips = model.getObjectByName('Hips') || model;
    if (!fa || !hand) { model.add(w); w.position.set(0.25, 0.9, 0); this.wristBone = 'modelo'; return true; }
    const pA = new THREE.Vector3().setFromMatrixPosition(fa.matrixWorld), pH = new THREE.Vector3().setFromMatrixPosition(hand.matrixWorld), pC = new THREE.Vector3().setFromMatrixPosition(hips.matrixWorld);
    const yA = pH.clone().sub(pA); const len = yA.length() || 0.25; yA.normalize();
    const target = pA.clone().addScaledVector(yA, len * 0.8);
    let zA = target.clone().sub(pC); zA.addScaledVector(yA, -zA.dot(yA)); if (zA.lengthSq() < 1e-6) zA.set(1, 0, 0); zA.normalize();
    const xA = new THREE.Vector3().crossVectors(yA, zA).normalize(); zA.crossVectors(xA, yA).normalize();
    const qW = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA, yA, zA));
    const bq = fa.getWorldQuaternion(new THREE.Quaternion()), bs = fa.getWorldScale(new THREE.Vector3());
    const k = ((hero.def && hero.def.height) || 1.72) / 1.72;
    fa.add(w); w.position.copy(fa.worldToLocal(target.clone())); w.quaternion.copy(bq.invert().multiply(qW)); w.scale.setScalar(k / (bs.y || 1));
    this.wristBone = 'LowerArmL'; return true;
  }
  wristStatus() {
    const w = this.wrist, G = this.G, model = G.hero && G.hero.rig && G.hero.rig.model; if (!w) return { attached: false };
    const top = model || (G.hero && G.hero.g); if (top) { let t = top; while (t.parent) t = t.parent; t.updateMatrixWorld(true); }
    let o = w, onHero = false; while (o) { if (o === (model || (G.hero && G.hero.g))) { onHero = true; break; } o = o.parent; }
    let meshes = 0; w.traverse(x => { if (x.isMesh) meshes++; });
    const wp = new THREE.Vector3(); w.getWorldPosition(wp); const hand = model && model.getObjectByName('PalmL'); const hp = hand ? new THREE.Vector3().setFromMatrixPosition(hand.matrixWorld) : null;
    return { attached: true, bone: this.wristBone, parent: w.parent && w.parent.name, onHero, meshes, armored: this._wArm, distHand: hp ? +wp.distanceTo(hp).toFixed(3) : null, names: (() => { const n = []; w.traverse(x => x.name && n.push(x.name)); return n; })(), world: [+wp.x.toFixed(2), +wp.y.toFixed(2), +wp.z.toFixed(2)] };
  }
  _drawFace(force) {
    const E = this.G.env; const h = num(E && E.hour, 12); const mn = Math.floor(h * 60); if (!force && mn === this._min) return; this._min = mn;
    const c = this._faceCv.getContext('2d'), S = 128, r = S / 2; c.clearRect(0, 0, S, S);
    const gr = c.createRadialGradient(r * 0.8, r * 0.7, 4, r, r, r); gr.addColorStop(0, this.isNeon ? '#2a1838' : '#1b2a3a'); gr.addColorStop(1, '#05070b'); c.fillStyle = gr; c.beginPath(); c.arc(r, r, r, 0, Math.PI * 2); c.fill();
    c.strokeStyle = this.accent; c.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.beginPath(); c.moveTo(r + Math.sin(a) * r * 0.78, r - Math.cos(a) * r * 0.78); c.lineTo(r + Math.sin(a) * r * 0.92, r - Math.cos(a) * r * 0.92); c.stroke(); }
    const hh = (h % 12) / 12 * Math.PI * 2, mm = (h % 1) * Math.PI * 2;
    c.lineCap = 'round'; c.strokeStyle = '#ffffff'; c.lineWidth = 7; c.beginPath(); c.moveTo(r, r); c.lineTo(r + Math.sin(hh) * r * 0.45, r - Math.cos(hh) * r * 0.45); c.stroke();
    c.lineWidth = 4.5; c.strokeStyle = this.accent; c.beginPath(); c.moveTo(r, r); c.lineTo(r + Math.sin(mm) * r * 0.7, r - Math.cos(mm) * r * 0.7); c.stroke();
    c.fillStyle = '#fff'; c.font = 'bold 17px sans-serif'; c.textAlign = 'center'; c.fillText(this._hhmm(h), r, r + 34);
    this.faceTex.needsUpdate = true;
  }
  _hhmm(h) { h = ((num(h, 0) % 24) + 24) % 24; const H = Math.floor(h), M = Math.floor((h % 1) * 60); return String(H).padStart(2, '0') + ':' + String(M).padStart(2, '0'); }

  // ---------------------------------------------------------------- celular e teclado
  _hookPhone() {
    const ui = this.G.ui; if (!ui || ui._rl588 || typeof ui.phonePage !== 'function') return; ui._rl588 = true;
    const op = ui.phonePage.bind(ui); ui.phonePage = (p) => { if (p === 'relogio588') { this.stats.phoneOpens++; ui.closePhone && ui.closePhone(); this.openPanel(); return; } op(p); };
    if (typeof ui.phoneHome === 'function') {
      const oh = ui.phoneHome.bind(ui);
      ui.phoneHome = () => { oh(); const apps = document.querySelector('#phBody .apps'); if (!apps || apps.querySelector('[data-p="relogio588"]')) return; const b = document.createElement('button'); b.className = 'app'; b.type = 'button'; b.dataset.p = 'relogio588'; const i = document.createElement('i'); i.style.background = 'linear-gradient(135deg,#9aa3b5,' + this.accent + ')'; i.textContent = '⌚'; b.appendChild(i); b.appendChild(document.createTextNode('Relógio 3D')); b.onclick = (e) => { e.stopPropagation(); ui.phonePage('relogio588'); }; apps.appendChild(b); };
    }
  }
  _hookKeys() {
    this._kd = (e) => {
      const G = this.G; if (!G.started) return; const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.code === 'Escape' && this.open) { e.preventDefault(); e.stopPropagation(); this.close(); return; }
      if (e.code !== this.data.key || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (G.phoneOpen || (G.paused && !this.open)) return;
      e.preventDefault(); this.stats.keyOpens++; this.toggle();
    };
    addEventListener('keydown', this._kd, true);
  }
  setKey(code) { if (!Object.prototype.hasOwnProperty.call(KEYS, code)) return false; this.data.key = code; this._persist(); this.btn.title = 'Relógio 3D (' + KEYS[code] + ')'; if (this.open && this.tab === 'guia') this._renderGuide(true); return true; }
  get keyName() { return KEYS[this.data.key]; }

  // ---------------------------------------------------------------- painel
  toggle() { if (this.open) this.close(); else this.openPanel(); }
  openPanel(tab) {
    if (tab && TABS.some(t => t[0] === tab)) this.tab = tab; this.open = true; this.stats.opens++;
    this.panel.hidden = false; this.btn.hidden = true; this.btn.setAttribute('aria-expanded', 'true');
    if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) { }
    this.setTab(this.tab); return true;
  }
  close() { if (!this.open) return; this.open = false; this.panel.hidden = true; this.btn.setAttribute('aria-expanded', 'false'); this._place = 0; }
  setTab(id) {
    if (!TABS.some(t => t[0] === id)) return; this.tab = id;
    for (const k in this.tabBtns) this.tabBtns[k].setAttribute('aria-selected', String(k === id));
    this._guideSig = ''; this._render();
  }
  _render() {
    if (!this.open) return; this.stats.renders++;
    const T = this.tel; this.uTime.textContent = this._hhmm(this.G.env && this.G.env.hour);
    this.uMode.textContent = MODE_TXT[T.mode] || T.mode; this.uZone.textContent = '📍 ' + T.zona + (T.rua ? ' · ' + T.rua : ''); this.uWx.textContent = T.clima + ' · física: ' + (MODE_TXT[T.mode] || '').replace(/^\S+\s/, '');
    this._drawDial();
    if (this.tab === 'progresso') this._renderProgress(); else if (this.tab === 'telemetria') this._renderTele(); else this._renderGuide();
  }
  _drawDial() {
    const c = this.dial.getContext('2d'), S = this.dial.width, r = S / 2, T = this.tel, h = num(this.G.env && this.G.env.hour, 12); c.clearRect(0, 0, S, S);
    const bev = c.createLinearGradient(0, 0, S, S); bev.addColorStop(0, '#f4f6fa'); bev.addColorStop(0.45, '#7d8594'); bev.addColorStop(1, '#2a2e36'); c.fillStyle = bev; c.beginPath(); c.arc(r, r, r - 2, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#0b0e14'; c.beginPath(); c.arc(r, r, r * 0.84, 0, Math.PI * 2); c.fill();
    c.strokeStyle = this.accent; c.lineWidth = 5; c.shadowColor = this.accent; c.shadowBlur = 12; c.beginPath(); c.arc(r, r, r * 0.86, 0, Math.PI * 2); c.stroke(); c.shadowBlur = 0;
    const sp = clamp(T.kmh / 300, 0, 1); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 7; c.beginPath(); c.arc(r, r, r * 0.72, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * sp)); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, L = i % 5 ? 0.06 : 0.12; c.beginPath(); c.moveTo(r + Math.sin(a) * r * 0.8, r - Math.cos(a) * r * 0.8); c.lineTo(r + Math.sin(a) * r * (0.8 - L), r - Math.cos(a) * r * (0.8 - L)); c.stroke(); }
    const hh = (h % 12) / 12 * Math.PI * 2, mm = (h % 1) * Math.PI * 2; c.lineCap = 'round';
    c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); c.moveTo(r, r); c.lineTo(r + Math.sin(hh) * r * 0.4, r - Math.cos(hh) * r * 0.4); c.stroke();
    c.strokeStyle = this.accent; c.lineWidth = 5; c.beginPath(); c.moveTo(r, r); c.lineTo(r + Math.sin(mm) * r * 0.62, r - Math.cos(mm) * r * 0.62); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(r, r, 7, 0, Math.PI * 2); c.fill();
    const pill = (x, y, w, h) => { c.fillStyle = 'rgba(8,10,16,.88)'; c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; c.beginPath(); c.roundRect ? c.roundRect(x - w / 2, y - h / 2, w, h, h / 2) : c.rect(x - w / 2, y - h / 2, w, h); c.fill(); c.stroke(); };
    c.textAlign = 'center'; c.textBaseline = 'middle'; pill(r, r + 50, 104, 44); c.fillStyle = '#fff'; c.font = '900 26px system-ui,sans-serif'; c.fillText(String(Math.round(T.kmh)), r - 14, r + 50); c.font = '800 13px system-ui,sans-serif'; c.fillStyle = '#b9c3d3'; c.fillText('km/h', r + 32, r + 52);
    pill(r, r - 48, 86, 28); c.font = '900 15px system-ui,sans-serif'; c.fillStyle = this.accent; c.fillText((T.g || 0).toFixed(2) + ' G', r, r - 47); c.textBaseline = 'alphabetic';
  }
  _section(title, rows) { const f = document.createDocumentFragment(); this._el('h4', null, title, f); const g = this._el('div', 'rlGrid', null, f); for (const [k, v, s, id] of rows) { const d = this._el('div', 'rlKV', null, g); if (id) d.dataset.k = id; this._el('small', null, k, d); this._el('b', null, v, d); if (s) this._el('em', null, s, d); } return f; }

  // ---------------------------------------------------------------- aba 1: progresso real
  readProgress() {
    const G = this.G, N = (k) => { try { return G.nov && G.nov.get && G.nov.get(k); } catch (e) { return null; } }, sv = G.save || {}, P = {};
    const F = N('fama529'), fs = F && F.state;
    P.dinheiro = num(sv.money); P.seguidores = fs ? num(fs.followers) : num(sv.followers); P.curtidas = fs ? num(fs.likes) : 0; P.moral = fs ? num(fs.moral) : 0;
    try { const t = F && F.getMoralTier && F.getMoralTier(); P.nivel = t && t.cur ? (t.cur.icon + ' ' + t.cur.name) : '—'; P.proxNivel = t && t.next ? t.next.name + ' (' + fmt(t.next.minMoral) + ' de moral)' : ''; } catch (e) { P.nivel = '—'; }
    const R = {}; const cnt = (o, f) => { let n = 0; if (o && typeof o === 'object') for (const k in o) if (f(o[k])) n++; return n; };
    try { const c = N('corridas'); const s = c && c.getProgressSummary ? c.getProgressSummary() : null; const ra = N('rachas525'); R.rua = { v: (s ? num(s.totalWins) : 0) + (ra && ra.progress ? num(ra.progress.totalWins) : 0), t: s ? (s.completed + '/' + s.total + ' provas com medalha') : '' }; } catch (e) { R.rua = { v: 0, t: '' }; }
    try { const d1 = N('drift528'), d2 = N('drift558'); const a = d1 && d1.progress ? cnt(d1.progress.results, r => r && r.medal && r.medal !== 'none') : 0; const b = d2 && d2.completedCount ? d2.completedCount() : 0; R.drift = { v: a + b, t: 'provas com medalha · recorde ' + fmt(d1 && d1.progress ? d1.progress.totalPoints : 0) + ' pts' }; } catch (e) { R.drift = { v: 0, t: '' }; }
    try { const d = G.race && G.race.data; R.circuito = { v: d ? num(d.wins) : 0, t: (d ? num(d.races) : 0) + ' largadas no autódromo' }; } catch (e) { R.circuito = { v: 0, t: '' }; }
    try { const av = N('avioes526'); let v = av && av.progress ? num(av.progress.wins) : 0, t = (av && av.progress ? cnt(av.progress.medals, m => m && m !== 'none') : 0) + ' medalhas de avião'; const ar = G.aeroRace; if (this.isNeon && ar && ar.progress) { const w = cnt(ar.progress, p => p && p.bestRank === 1); v += w; t += ' · ' + w + ' corridas aéreas 2088'; } R.aereas = { v, t }; } catch (e) { R.aereas = { v: 0, t: '' }; }
    try { const ag = N('agua523'); R.agua = { v: ag && ag.progress ? num(ag.progress.wins) : 0, t: (ag && ag.progress ? cnt(ag.progress.medals, m => m && m !== 'none') : 0) + ' medalhas no mar' }; } catch (e) { R.agua = { v: 0, t: '' }; }
    try { const m = N('monster530'); R.bigtruck = { v: m ? cnt(m.results, r => r && r.bestPlace === 1) : 0, t: (m ? cnt(m.results, r => r && r.runs > 0) : 0) + ' provas disputadas na Arena' }; } catch (e) { R.bigtruck = { v: 0, t: '' }; }
    const of = sv.offroad586 || {}; R.motocross = { v: cnt(of.mx, p => p === 1), t: cnt(of.mx, p => num(p) > 0) + ' de 30 provas concluídas' }; R.rally = { v: cnt(of.ra, p => p === 1), t: cnt(of.ra, p => num(p) > 0) + ' de 50 provas concluídas' };
    P.corridas = R; P.vitorias = Object.values(R).reduce((a, r) => a + num(r.v), 0);
    try { const T = G.toquio587 || N('toquio587'); const d = T && T.data; P.toquio = { reliquias: d ? d.f.length : 0, total: 12, samurai: !!(T && T.unlocked && T.unlocked('samurai')), ninja: !!(T && T.unlocked && T.unlocked('ninja')), vestida: (T && T.armor) || null, visitas: d ? num(d.v) : 0 }; } catch (e) { P.toquio = { reliquias: 0, total: 12, samurai: false, ninja: false, vestida: null, visitas: 0 }; }
    P.historia = { missoes: num(sv.done), fotos: Array.isArray(sv.photos) ? sv.photos.length : 0, conchas: Array.isArray(sv.shells) ? sv.shells.length : 0, capitulosFama: fs && Array.isArray(fs.chapterClaimed) ? fs.chapterClaimed.length : 0 };
    try { const st = this.isNeon && G.story2088 && G.story2088.state; if (st && Array.isArray(st.done)) P.historia.capitulos2088 = st.done.length; } catch (e) { }
    try { const av = G.hero && G.hero.id; const w = sv.ward && av && sv.ward[av]; const l1 = N('lojas511'), l0 = N('lojas496'); P.itens = { carros: sv.mega && Array.isArray(sv.mega.owned) ? sv.mega.owned.length : 0, roupas: w && Array.isArray(w.own) ? w.own.length : 0, exo: w && w.suit ? 'Exo-armadura vestida' : (w && w.mode === 'civil' ? 'Visual civil' : ''), lojas: (l1 && Array.isArray(l1.own) ? l1.own.length : 0) + (l0 && Array.isArray(l0.own) ? l0.own.length : 0), presentes: G.gifts && G.gifts.save ? num(G.gifts.save.total) : 0, armadurasTq: (P.toquio.samurai ? 1 : 0) + (P.toquio.ninja ? 1 : 0) }; } catch (e) { P.itens = { carros: 0, roupas: 0, exo: '', lojas: 0, presentes: 0, armadurasTq: 0 }; }
    P.areas = this.data.zones.slice();
    return P;
  }
  _renderProgress() {
    const P = this.readProgress(), R = P.corridas, B = this.body, f = document.createDocumentFragment();
    f.appendChild(this._section('Perfil', [['Dinheiro', '$ ' + fmt(P.dinheiro), null, 'dinheiro'], ['Seguidores', fmt(P.seguidores), fmt(P.curtidas) + ' curtidas', 'seguidores'], ['Nível de fama', P.nivel, P.proxNivel ? 'Próximo: ' + P.proxNivel : 'Moral ' + fmt(P.moral), 'nivel'], ['Vitórias somadas', fmt(P.vitorias), 'todas as modalidades', 'vitorias']]));
    f.appendChild(this._section('Corridas vencidas', [['Rua', fmt(R.rua.v), R.rua.t], ['Drift', fmt(R.drift.v), R.drift.t], ['Circuito', fmt(R.circuito.v), R.circuito.t], ['Aéreas', fmt(R.aereas.v), R.aereas.t], ['Jet ski / mar', fmt(R.agua.v), R.agua.t], ['Big Truck', fmt(R.bigtruck.v), R.bigtruck.t], ['Motocross (ilha)', fmt(R.motocross.v), R.motocross.t], ['Rally (ilha)', fmt(R.rally.v), R.rally.t]]));
    const T = P.toquio; f.appendChild(this._section('Distrito Tóquio', [['Relíquias', T.reliquias + ' / ' + T.total, T.visitas + ' visitas', 'reliquias'], ['Armadura Samurai', T.samurai ? '✅ Desbloqueada' : '🔒 Travada', '3 Lanternas Douradas'], ['Armadura Ninja', T.ninja ? '✅ Desbloqueada' : '🔒 Travada', '3 Pergaminhos Shinobi'], ['Vestindo agora', T.vestida ? (T.vestida === 'samurai' ? 'Samurai' : 'Ninja') : 'Nenhuma']]));
    const H = P.historia, hr = [['Missões concluídas', fmt(H.missoes)], ['Fotos', fmt(H.fotos)], ['Conchas coletadas', fmt(H.conchas)], ['Capítulos da fama', fmt(H.capitulosFama)]]; if (H.capitulos2088 != null) hr.push(['Capítulos da história 2088', fmt(H.capitulos2088)]); f.appendChild(this._section('História & missões', hr));
    const I = P.itens; f.appendChild(this._section('Veículos, armaduras & itens', [['Carros comprados', fmt(I.carros)], ['Roupas do avatar', fmt(I.roupas), I.exo], ['Itens das lojas', fmt(I.lojas)], ['Presentes recebidos', fmt(I.presentes)], ['Armaduras de Tóquio', I.armadurasTq + ' / 2']]));
    f.appendChild(this._section('Áreas visitadas', [[P.areas.length + ' regiões', P.areas.slice(-3).reverse().join(' · ') || '—', P.areas.length > 3 ? P.areas.slice(0, -3).join(' · ') : null, 'areas']]));
    B.replaceChildren(f);
  }

  // ---------------------------------------------------------------- aba 2: telemetria científica
  _body() {
    const G = this.G, p = G.player, N = (k) => { try { return G.nov && G.nov.get && G.nov.get(k); } catch (e) { return null; } };
    
    const mt = N('monster530'); if (mt && mt.activeTruck) { const t = mt.activeTruck; return { mode: 'bigtruck', x: t.x, y: t.y, z: t.z, h: t.h, sp: t.speed, nitro: t.nitro, boost: t.nitroActive, nome: t.name || 'Big Truck' }; }
    const bk = N('bikes536'); if (bk && bk.active && Number.isFinite(bk.active.x)) { const b = bk.active; return { mode: 'bike', x: b.x, y: num(b.y, p.y), z: b.z, h: num(b.h, p.h), sp: b.speed, nome: b.name || (b.kind === 'scoot' ? 'Patinete' : 'Bike') }; }
    const vo = N('voo535'); if (vo && vo.active && vo.st) { const s = vo.st; return { mode: vo.mode === 'glider' ? 'asadelta' : 'paraquedas', x: s.x, y: s.y, z: s.z, h: s.h, nome: vo.mode === 'glider' ? 'Asa-delta' : 'Paraquedas' }; }
    const v = p.vehicle;
    if (v) {
      const t = String(v.type || ''), sp = v.spec || {}; let mode = 'carro';
      if (t === 'heli') mode = 'heli'; else if (t === 'plane') mode = 'aviao'; else if (t === 'jetski' || /jet ski/i.test(sp.name || '')) mode = 'jetski'; else if (t === 'boat' || sp.boat) mode = 'barco';
      else if (v.ofr586 === 'mx') mode = 'motocross'; else if (v.ofr586 === 'ra') mode = 'rally'; else if (t === 'moto') mode = 'moto'; else if (/bike|scoot/.test(t)) mode = 'bike';
      return { mode, x: v.x, y: num(v.y, p.y), z: v.z, h: v.h, sp: v.speed, rpm: v.rpm, nitro: v.ofr586 ? v.nitro586 : v.nitro, boost: v.boosting, max: sp.max, nome: sp.name || t, v };
    }
    const pr = N('prancha517'); if (pr && pr.on) return { mode: 'prancha', x: p.x, y: p.y, z: p.z, h: p.h, nome: 'Prancha flutuante' };
    if (G.jet && G.jet.on) return { mode: 'mochila', x: p.x, y: p.y, z: p.z, h: p.h, nome: 'Mochila a jato' };
    return { mode: p.swim ? 'nado' : 'pe', x: p.x, y: p.y, z: p.z, h: p.h, nome: G.hero && G.hero.def ? (G.hero.def.label || 'Avatar') : 'Avatar' };
  }
  zoneAt(x, z) {
    const G = this.G; try { const T = G.toquio587; if (T && (T.zone === 'tq' || (x > -651 && x < -549 && z > -141 && z < -9))) return 'Distrito Tóquio'; } catch (e) { } // miolo do quarteirão (mesmo antes do módulo do Tóquio terminar de montar)
    try { const I = G.nov && G.nov.get && G.nov.get('ilhaoffroad586'); if (I && I.inIsland && z > 3060 && I.inIsland(x, z)) return 'Ilha Off-Road'; } catch (e) { }
    if (Math.abs(x + 850) < 14 && z > 425 && z < 3175) return 'Ponte da Ilha Off-Road';
    if (x > ARENA.x0 && x < ARENA.x1 && z > ARENA.z0 && z < ARENA.z1) return 'Arena do Big Truck';
    try { return districtName(x, z); } catch (e) { return '—'; }
  }
  _sample(dt) {
    const G = this.G, b = this._body(), T = this.tel; if (!b || !Number.isFinite(b.x)) return;
    const now = { x: b.x, y: num(b.y), z: b.z, h: num(b.h) }, pv = this._prev;
    if (pv && dt > 0) {
      const d = Math.hypot(now.x - pv.x, now.y - pv.y, now.z - pv.z);
      if (d > 60 || b.mode !== pv.mode) { this._v = null; }
      else {
        const v = { x: (now.x - pv.x) / dt, y: (now.y - pv.y) / dt, z: (now.z - pv.z) / dt };
        const aRaw = this._v ? Math.hypot(v.x - this._v.x, v.y - this._v.y, v.z - this._v.z) / dt / GRAV : 0; if (aRaw > 8) { this._v = null; } // salto de posição (teleporte/troca de assento): descarta
        else if (this._v) { const a = aRaw; const av = (v.y - this._v.y) / dt / GRAV; const k = clamp(dt * 6, 0, 1); T.g += (clamp(a, 0, 15) - T.g) * k; T.gV += (clamp(av, -15, 15) - T.gV) * k; if (T.g > T.gMax && dt > 0.005) T.gMax = T.g; }
        this._v = this._v ? { x: this._v.x + (v.x - this._v.x) * 0.5, y: this._v.y + (v.y - this._v.y) * 0.5, z: this._v.z + (v.z - this._v.z) * 0.5 } : v;
        const hs = Math.hypot(this._v.x, this._v.z); const ms = Number.isFinite(b.sp) ? Math.abs(b.sp) : hs;
        T.ms = ms; T.kmh = ms * 3.6; T.vs = this._v.y;
        T.drift = hs > 2 ? Math.abs(wrapA(Math.atan2(this._v.x, this._v.z) - now.h)) * DEG : 0; if (T.drift > 90) T.drift = 180 - T.drift;
        const yr = wrapA(now.h - pv.h) / dt * DEG; T.yaw += (yr - T.yaw) * clamp(dt * 8, 0, 1);
      }
    }
    this._prev = { x: now.x, y: now.y, z: now.z, h: now.h, mode: b.mode };
    T.mode = b.mode; T.nome = b.nome; T.x = now.x; T.z = now.z; T.alt = now.y;
    try { T.agl = now.y - groundY(now.x, now.z); } catch (e) { T.agl = 0; }
    const v = b.v; T.rpm = Number.isFinite(b.rpm) ? clamp(b.rpm, 0, 1.2) : null; T.thr = G.engine && Number.isFinite(G.engine.thr) ? clamp(G.engine.thr, 0, 1) : null;
    T.marcha = v && b.max && !/heli|aviao|barco|jetski/.test(b.mode) ? (b.sp < -0.5 ? 'R' : String(clamp(1 + Math.floor(Math.abs(b.sp) / b.max * 6), 1, 6))) : null;
    T.nitro = Number.isFinite(b.nitro) ? clamp(b.nitro, 0, 1) : null; T.boost = !!b.boost;
    try { const V = G.moedas; T.energia = V && V.st && Number.isFinite(V.st.e) ? clamp(V.st.e, 0, 100) : null; } catch (e) { T.energia = null; }
    if (v && v.type === 'plane') { T.stall = !!v.stall; T.aoa = Number.isFinite(v.aoa) ? v.aoa * DEG : null; } else { T.stall = false; T.aoa = null; }
  }
  _zoneTick() {
    const T = this.tel; T.zona = this.zoneAt(T.x, T.z);
    try { const rd = roadAt(T.x, T.z); T.rua = rd && rd.seg && rd.d < rd.seg.w + 6 && rd.seg.line ? rd.seg.line.name : ''; } catch (e) { T.rua = ''; }
    const E = this.G.env || {}; T.clima = (WX[E.weather] || '☀️ Céu limpo') + (num(E.night) > 0.5 ? ' · noite' : ' · dia'); T.hora = this._hhmm(E.hour);
    if (T.zona && T.zona !== '—' && !this.data.zones.includes(T.zona) && this.data.zones.length < 40) { this.data.zones.push(T.zona); this._persist(); }
  }
  readTelemetry() { const T = this.tel; return { modo: T.mode, modoTxt: MODE_TXT[T.mode], veiculo: T.nome, kmh: +T.kmh.toFixed(1), ms: +T.ms.toFixed(2), alt: +T.alt.toFixed(1), agl: +num(T.agl).toFixed(1), g: +T.g.toFixed(2), gMax: +T.gMax.toFixed(2), gV: +T.gV.toFixed(2), drift: +T.drift.toFixed(1), yaw: +T.yaw.toFixed(1), rpm: T.rpm, marcha: T.marcha, thr: T.thr, nitro: T.nitro, energia: T.energia, x: +T.x.toFixed(1), z: +T.z.toFixed(1), zona: T.zona, rua: T.rua, clima: T.clima, hora: T.hora }; }
  _renderTele() {
    const T = this.tel, f = document.createDocumentFragment(), pc = (v) => (v == null ? '—' : Math.round(v * 100) + '%');
    f.appendChild(this._section('Movimento', [['Velocidade', T.kmh.toFixed(0) + ' km/h', T.ms.toFixed(1) + ' m/s', 'kmh'], ['Força G (aceleração)', T.g.toFixed(2) + ' G', 'pico ' + T.gMax.toFixed(2) + ' G · vertical ' + T.gV.toFixed(2) + ' G', 'g'], ['Altitude', T.alt.toFixed(1) + ' m', 'acima do solo: ' + num(T.agl).toFixed(1) + ' m', 'alt'], ['Ângulo de drift', T.drift.toFixed(0) + '°', 'guinada ' + (Math.abs(T.yaw) < 0.5 ? 0 : T.yaw).toFixed(0) + '°/s', 'drift']]));
    const mot = [['Rotação do motor', pc(T.rpm), T.marcha ? 'marcha estimada ' + T.marcha : null, 'rpm'], ['Potência (acelerador)', pc(T.thr), null, 'thr'], ['Nitro / turbo', pc(T.nitro), T.boost ? '🔥 ativo agora' : null, 'nitro'], ['Energia do avatar', T.energia == null ? '—' : Math.round(T.energia) + '%', null, 'energia']];
    if (T.aoa != null) mot.push(['Ângulo de ataque', T.aoa.toFixed(1) + '°', T.stall ? '⚠️ estol' : 'sustentação ok', 'aoa']);
    f.appendChild(this._section('Motor & energia', mot));
    f.appendChild(this._section('Posição & ambiente', [['Coordenadas', 'X ' + T.x.toFixed(0) + ' · Z ' + T.z.toFixed(0), null, 'xz'], ['Zona atual', T.zona, T.rua || null, 'zona'], ['Clima', T.clima, null, 'clima'], ['Hora do jogo', T.hora, null, 'hora'], ['Física ativa', MODE_TXT[T.mode] || T.mode, T.nome, 'modo']]));
    this.body.replaceChildren(f);
  }

  // ---------------------------------------------------------------- aba 3: guia contextual
  guideContext() {
    const T = this.tel; let cat = MODE_CAT[T.mode] || 'pe', why = MODE_TXT[T.mode] || '';
    if (T.zona === 'Distrito Tóquio' && (T.mode === 'pe' || T.mode === 'nado')) { cat = 'toquio'; why += ' no Distrito Tóquio'; }
    else if ((T.zona === 'Ilha Off-Road' || T.zona === 'Ponte da Ilha Off-Road') && cat !== 'aereo') { cat = 'offroad'; why += ' na Ilha Off-Road'; }
    if (!this.cats.some(c => c.id === cat)) cat = 'pe';
    return { cat, why: why.trim() };
  }
  _renderGuide(force) {
    const ctx = this.guideContext(); const sel = this.cat || ctx.cat; const sig = sel + '|' + ctx.cat + '|' + ctx.why + '|' + this.data.key;
    if (!force && sig === this._guideSig) return; this._guideSig = sig;
    const f = document.createDocumentFragment(), C = this.cats.find(c => c.id === sel) || this.cats[0];
    const cx = this._el('div', 'rlCtx', null, f); cx.dataset.ctx = ctx.cat; this._el('b', null, 'Agora: ' + ctx.why, cx); cx.appendChild(document.createElement('br')); this._el('span', null, 'Controles destacados: ' + (this.cats.find(c => c.id === ctx.cat) || C).nome, cx);
    const cl = this._el('div', 'rlCats', null, f);
    for (const c of this.cats) { const b = this._el('button', (c.id === sel ? 'on' : '') + (c.id === ctx.cat ? ' ctx' : ''), c.icon + ' ' + c.nome, cl); b.type = 'button'; b.dataset.cat = c.id; b.onclick = (e) => { e.stopPropagation(); b.blur(); this.cat = c.id === ctx.cat ? null : c.id; this._renderGuide(true); }; }
    this._el('h4', null, C.icon + ' ' + C.nome, f);
    const tb = this._el('table', null, null, f); tb.dataset.cat = C.id; const hr = this._el('tr', null, null, this._el('thead', null, null, tb)); for (const h of ['Ação', 'Teclado', 'Toque no celular']) this._el('th', null, h, hr);
    const bd = this._el('tbody', null, null, tb); for (const [a, k, t] of C.itens) { const r = this._el('tr', null, null, bd); this._el('td', null, a, r); this._el('td', null, k, r); this._el('td', null, t, r); }
    const ks = this._el('div', 'rlKeys', null, f); this._el('span', null, 'Atalho do Relógio 3D no teclado:', ks);
    for (const code in KEYS) { const b = this._el('button', code === this.data.key ? 'on' : '', KEYS[code], ks); b.type = 'button'; b.dataset.key = code; b.onclick = (e) => { e.stopPropagation(); b.blur(); this.setKey(code); }; }
    this.body.replaceChildren(f);
  }
  guideSnapshot() { const ctx = this.guideContext(); const sel = this.cat || ctx.cat; const C = this.cats.find(c => c.id === sel); return { ctx: ctx.cat, why: ctx.why, sel, nome: C && C.nome, itens: C ? C.itens.length : 0, cats: this.cats.map(c => c.id), text: this.cats.map(c => c.nome + ' ' + c.itens.flat().join(' ')).join(' | ') }; }

  // ---------------------------------------------------------------- atalho compacto em área 100% livre
  obstacles() {
    const W = innerWidth, H = innerHeight, out = [];
    const sel = 'button, a, input, select, [role=button], #mapw, #topR, #topBar, #spd, #area, #vida489Hud, #stick, #knob, #stickZone, #drvCruise, #solaraHi, .solNote, #fs544, #sair543, #solara553Card, #corr508Card, #prancha517, #toast, #note, #mis, #raceHud, #drvModeHint, #driftW, #nitroW, #volante541, [id$="Hud"], [id$="Card"], [id$="Tip"]';
    for (const e of document.querySelectorAll(sel)) {
      if (e === this.btn || this.btn.contains(e) || e.closest('#rl588') || e.closest('#start, #loader, #ldSol, #phone')) continue;
      if (e.id === 'driveHud' || e.id === 'drivePad' || e.id === 'hud' || e.id === 'touch') continue;
      if (!vis(e)) continue; const r = e.getBoundingClientRect(); if (r.width > W * 0.9 && r.height > H * 0.9) continue;
      out.push({ l: r.left, t: r.top, r: r.right, b: r.bottom });
    }
    return out;
  }
  placeBtn() {
    const b = this.btn, W = innerWidth, H = innerHeight, w = 44, h = 44; const obs = this.obstacles(); this.stats.places++;
    const cur = this._spot; if (cur && !obs.some(o => hits({ l: cur[0], t: cur[1], r: cur[0] + w, b: cur[1] + h }, o, GAP)) && cur[0] + w <= W - 2 && cur[1] + h <= H - 2) return true;
    const cands = [];
    for (let y = 120; y <= H * 0.62; y += 6) cands.push([PAD, y]);            // coluna esquerda, abaixo dos olhos
    for (let y = 92; y <= H * 0.55; y += 6) cands.push([W - PAD - w, y]);     // coluna direita, abaixo do relógio do HUD
    for (let x = 48; x <= W * 0.5; x += 6) cands.push([x, PAD]);              // linha de cima
    for (let x = 48; x <= W - w - PAD; x += 6) cands.push([x, 60]);
    for (const x of [56, W - PAD - w - 48, 104]) for (let y = 60; y <= H - h - 60; y += 8) cands.push([x, y]); // colunas internas de reserva
    let best = null; for (const [x, y] of cands) { const box = { l: x, t: y, r: x + w, b: y + h }; if (!obs.some(o => hits(box, o, GAP))) { best = [x, y]; break; } }
    if (!best) { b.style.visibility = 'hidden'; this._spot = null; this.stats.hiddenNoSpace++; return false; }
    this._spot = best; b.style.left = Math.round(best[0]) + 'px'; b.style.top = Math.round(best[1]) + 'px'; b.style.visibility = 'visible'; return true;
  }
  _btnWanted() { const G = this.G; if (!G.started || G.phoneOpen || this.open) return false; const hud = $('hud'); if (hud && (hud.hidden || getComputedStyle(hud).display === 'none')) return false; const bm = $('bigmap'); if (bm && !bm.hidden) return false; const pm = $('pauseMenu'); if (pm && vis(pm)) return false; return true; }
  btnRect() { const r = this.btn.getBoundingClientRect(); return { shown: vis(this.btn), l: r.left, t: r.top, r: r.right, b: r.bottom }; }

  // ---------------------------------------------------------------- laço
  update(dt) {
    const G = this.G; if (!G.started) return; dt = Math.max(0, Math.min(0.1, dt || 0));
    this._sample(dt);
    this._acc += dt; if (this._acc >= 0.5) { this._acc = 0; this._zoneTick(); }
    // relógio no pulso: (re)prende quando o avatar ou a armadura mudam
    this._wT -= dt; if (this._wT <= 0) { this._wT = 0.5; const model = G.hero && G.hero.rig && G.hero.rig.model; let ok = !!this.wrist; if (ok) { let o = this.wrist, root = model || (G.hero && G.hero.g); ok = false; while (o) { if (o === root) { ok = true; break; } o = o.parent; } } if (!ok || model !== this._wModel || this._armored() !== this._wArm) this._attachWatch(); this._drawFace(false); this.btnTime.textContent = this._hhmm(G.env && G.env.hour); }
    // atalho
    const want = this._btnWanted(); if (want) { if (this.btn.hidden) { this.btn.hidden = false; this._place = 0; } this._place -= dt; if (this._place <= 0) { this._place = 0.4; this.placeBtn(); } } else if (!this.btn.hidden) this.btn.hidden = true;
    if (this.open) { if (G.phoneOpen) this.close(); else { this._ui -= dt; if (this._ui <= 0) { this._ui = 0.25; this._render(); } } }
  }
  inspect() { return { built: true, open: this.open, tab: this.tab, key: this.data.key, btn: this.btnRect(), wrist: this.wristStatus(), zones: this.data.zones.length, stats: Object.assign({}, this.stats), cats: this.cats.map(c => c.id) }; }
}
