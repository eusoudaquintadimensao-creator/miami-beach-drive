// t519 (t512u): Avatares jogáveis mais realistas + 4 Exo-Armaduras metálicas high-tech articuladas (Solara).
// Lazy-load via src/t483.js (zero bytes extras no carregamento inicial t432).
// 100% original (ecossistema Solara), zero innerHTML, persistência validada por whitelist.
import * as THREE from 'three';
import { attach, segPlate } from './heroes.js';

export const EXO_SUITS = [
  {
    id: 'normal',
    name: 'Visual Normal',
    sub: 'Avatar realista com roupas casuais',
    icon: '🧑',
    swatch: ['#ff8a3c', '#2f4f86'],
    armor: false,
  },
  {
    id: 'aguia-rubi',
    name: 'Exo-Armadura Águia Rubi',
    sub: 'Rubi metálico · dourado polido · núcleo ciano',
    icon: '🦅',
    swatch: ['#b81d24', '#e5b84b'],
    armor: true,
    primary: 0xb81d24,
    secondary: 0xe5b84b,
    dark: 0x1a1d24,
    glow: 0x38f6ff,
    visor: 0x62f8ff,
    metalness: 0.88,
    roughness: 0.22,
  },
  {
    id: 'titanio-solar',
    name: 'Exo-Armadura Titânio Solar',
    sub: 'Titânio escovado · ouro solar · núcleo âmbar',
    icon: '☀️',
    swatch: ['#c4cdd6', '#e6b84c'],
    armor: true,
    primary: 0xc4cdd6,
    secondary: 0xe6b84c,
    dark: 0x20252d,
    glow: 0xffb22e,
    visor: 0xffcf5c,
    metalness: 0.90,
    roughness: 0.26,
  },
  {
    id: 'onix-prisma',
    name: 'Exo-Armadura Ônix Prisma',
    sub: 'Grafite fosco · frisos neon ciano e violeta',
    icon: '💎',
    swatch: ['#1f242c', '#8b5cf6'],
    armor: true,
    primary: 0x202630,
    secondary: 0x454f63,
    dark: 0x101319,
    glow: 0x29f2ff,
    visor: 0xb066ff,
    accentGlow: 0xa855f7,
    metalness: 0.76,
    roughness: 0.34,
  },
  {
    id: 'cobalto-2088',
    name: 'Exo-Armadura Cobalto 2088',
    sub: 'Azul cobalto metálico · prata cromada · visor turquesa',
    icon: '⚡',
    swatch: ['#1958c9', '#dce4ee'],
    armor: true,
    primary: 0x1958c9,
    secondary: 0xdce4ee,
    dark: 0x131b2b,
    glow: 0x2ef5d0,
    visor: 0x48ffe0,
    metalness: 0.88,
    roughness: 0.22,
  },
];

const SUIT_MAP = new Map(EXO_SUITS.map(s => [s.id, s]));
const VALID_IDS = new Set(EXO_SUITS.map(s => s.id));
const STORE_KEY = 'mbd-exo519-v1';

// Textura sutil de trama de tecido (64x64 em cache único) para mais realismo nas roupas do avatar normal
let _fabricTex = null;
function getFabricBump() {
  if (_fabricTex) return _fabricTex;
  try {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = '#808080';
    x.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 64; y += 2) {
      for (let i = 0; i < 64; i += 2) {
        const v = ((i + y) % 4 === 0) ? 148 : 112;
        x.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
        x.fillRect(i, y, 1, 1);
      }
    }
    _fabricTex = new THREE.CanvasTexture(c);
    _fabricTex.wrapS = _fabricTex.wrapT = THREE.RepeatWrapping;
    _fabricTex.repeat.set(8, 8);
  } catch (e) { _fabricTex = null; }
  return _fabricTex;
}

function mkMesh(geo, mat, px = 0, py = 0, pz = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(px, py, pz);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = false;
  m.frustumCulled = false;
  return m;
}

function mkGroup(...items) {
  const g = new THREE.Group();
  for (const it of items) if (it) g.add(it);
  return g;
}

function sanitizeId(raw) {
  if (typeof raw !== 'string' || raw.length > 32) return 'normal';
  return VALID_IDS.has(raw) ? raw : 'normal';
}

function readSavedSuit() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return 'normal';
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      localStorage.setItem(STORE_KEY, JSON.stringify({ suit: 'normal' }));
      return 'normal';
    }
    const clean = sanitizeId(parsed.suit);
    if (clean !== parsed.suit) {
      localStorage.setItem(STORE_KEY, JSON.stringify({ suit: clean }));
    }
    return clean;
  } catch (e) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify({ suit: 'normal' })); } catch (_) {}
    return 'normal';
  }
}

function saveSuit(id) {
  const clean = sanitizeId(id);
  try { localStorage.setItem(STORE_KEY, JSON.stringify({ suit: clean })); } catch (e) {}
  return clean;
}

export class Armaduras519 {
  constructor(G) {
    this.G = G;
    this.suitId = readSavedSuit();
    this._model = null;
    this._avatarId = null;
    this._realismNodes = [];
    this._exoNodes = [];
    this._exoParts = null;
    this._origMats = new Map();
    this._breathPhase = 0;
    this._jetIntensity = 0;
    this._lastJumpBoostAt = -99;
    this._jumpBoostActive = false;

    G.armaduras519 = this;
    this._injectStyles();
    this._hookJump();
    this._hookPhone();
  }

  list() {
    return EXO_SUITS.map(s => ({ id: s.id, name: s.name, sub: s.sub, icon: s.icon, armor: s.armor }));
  }

  get() {
    return this.suitId;
  }

  isArmorEquipped() {
    const s = SUIT_MAP.get(this.suitId);
    return !!(s && s.armor);
  }

  equip(id, silent = false) {
    const clean = sanitizeId(id);
    this.suitId = saveSuit(clean);
    if (this._model) {
      this._applySuitToModel(this._model);
    }
    this._refreshPhoneSection();
    if (!silent && this.G.ui && this.G.ui.toast) {
      const def = SUIT_MAP.get(this.suitId);
      if (def.armor) {
        this.G.ui.toast('🛡️ ' + def.name + ' equipada! Pule para ativar os jet-boots.', 2400);
      } else {
        this.G.ui.toast('🧑 Visual Normal realista restaurado.', 1800);
      }
    }
    if (!silent && this.G.audio && this.G.audio.chime) {
      try { this.G.audio.chime(this.isArmorEquipped() ? 'coin' : 'click'); } catch (e) {}
    }
    return this.suitId;
  }

  status() {
    const hero = this.G.hero;
    const model = hero && hero.rig ? hero.rig.model : null;
    const armorDef = SUIT_MAP.get(this.suitId);
    let metalMeshes = 0;
    let glowMeshes = 0;
    const attachedBones = new Set();
    if (this._exoNodes.length) {
      for (const n of this._exoNodes) {
        if (n.bone) attachedBones.add(n.bone);
        n.obj.traverse(o => {
          if (!o.isMesh) return;
          const m = o.material;
          if (m && m.metalness >= 0.65) metalMeshes++;
          if (m && m.emissiveIntensity > 0.8) glowMeshes++;
        });
      }
    }
    let realismMeshes = 0;
    let realismVisible = false;
    for (const n of this._realismNodes) {
      if (n.obj.visible) realismVisible = true;
      n.obj.traverse(o => { if (o.isMesh) realismMeshes++; });
    }
    return {
      suitId: this.suitId,
      suitName: armorDef ? armorDef.name : 'Visual Normal',
      armorEquipped: this.isArmorEquipped(),
      avatarId: hero ? hero.id : null,
      modelReady: !!model,
      realismApplied: this._realismNodes.length > 0,
      realismMeshes,
      realismVisible,
      metalMeshes,
      glowMeshes,
      hasCore: !!(this._exoParts && this._exoParts.core),
      hasVisor: !!(this._exoParts && this._exoParts.visor),
      hasJetBoots: !!(this._exoParts && this._exoParts.bootJets && this._exoParts.bootJets.length === 2),
      hasBackJets: !!(this._exoParts && this._exoParts.backJets && this._exoParts.backJets.length === 2),
      attachedBones: [...attachedBones],
      jetIntensity: this._jetIntensity,
      jumpBoostMultiplier: this.isArmorEquipped() ? 1.42 : 1.0,
    };
  }

  _injectStyles() {
    if (document.getElementById('exo519css')) return;
    const st = document.createElement('style');
    st.id = 'exo519css';
    st.textContent = [
      '.exo519Sec{margin-top:12px;padding-top:10px;border-top:1px solid rgba(255,255,255,.14)}',
      '.exo519Sec h4{margin:0 0 8px;font-size:13px;letter-spacing:.3px;color:#e8f6ff}',
      '.exo519Grid{display:grid;grid-template-columns:1fr;gap:6px}',
      '.exo519Btn{display:flex;align-items:center;gap:9px;width:100%;padding:8px 10px;border-radius:11px;border:1px solid rgba(255,255,255,.14);background:rgba(16,22,34,.78);color:#f2f6ff;cursor:pointer;text-align:left;transition:transform .12s,border-color .15s,background .15s}',
      '.exo519Btn:hover{background:rgba(28,38,58,.92)}',
      '.exo519Btn.sel{border-color:#38f6ff;background:rgba(22,52,76,.92);box-shadow:0 0 0 1px rgba(56,246,255,.35) inset}',
      '.exo519Sw{width:28px;height:28px;border-radius:8px;flex:0 0 28px;display:flex;align-items:center;justify-content:center;font-size:15px;border:1px solid rgba(255,255,255,.28)}',
      '.exo519Txt{flex:1;min-width:0}',
      '.exo519Txt b{display:block;font-size:12.5px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.exo519Txt small{display:block;font-size:10.5px;opacity:.76;line-height:1.25;margin-top:2px}',
      '.exo519Tag{font-size:10px;font-weight:700;padding:2px 6px;border-radius:999px;background:rgba(56,246,255,.2);color:#8df8ff;white-space:nowrap}',
    ].join('');
    document.head.appendChild(st);
  }

  _hookJump() {
    const G = this.G;
    if (G.gifts && typeof G.gifts.jumpV === 'function' && !G.gifts._origJumpV519) {
      G.gifts._origJumpV519 = G.gifts.jumpV.bind(G.gifts);
      G.gifts.jumpV = () => {
        const base = G.gifts._origJumpV519();
        if (this.isArmorEquipped()) {
          this._jumpBoostActive = true;
          this._lastJumpBoostAt = performance.now();
          return base * 1.42;
        }
        return base;
      };
    }
  }

  _hookPhone() {
    const ui = this.G.ui;
    if (!ui || ui._exo519Hooked) return;
    ui._exo519Hooked = true;
    const origPage = ui.phonePage.bind(ui);
    ui.phonePage = (p) => {
      if (p === 'exo519') {
        origPage('avatar');
        const sec = document.getElementById('exo519Sec');
        if (sec && sec.scrollIntoView) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      origPage(p);
      if (p === 'avatar') {
        this._mountPhoneSection();
      }
    };
    const origHome = ui.phoneHome.bind(ui);
    ui.phoneHome = () => {
      origHome();
      const apps = document.querySelector('#phBody .apps');
      if (!apps || apps.querySelector('[data-p="exo519"]')) return;
      const btn = document.createElement('button');
      btn.className = 'app';
      btn.dataset.p = 'exo519';
      const ic = document.createElement('i');
      ic.style.background = 'linear-gradient(135deg,#b81d24,#e5b84b)';
      ic.textContent = '🛡️';
      btn.appendChild(ic);
      btn.appendChild(document.createTextNode('Exo-Armaduras'));
      btn.onclick = () => ui.phonePage('exo519');
      const avBtn = apps.querySelector('[data-p="avatar"]');
      if (avBtn && avBtn.nextSibling) apps.insertBefore(btn, avBtn.nextSibling);
      else apps.appendChild(btn);
    };
  }

  _mountPhoneSection() {
    const body = document.getElementById('phBody');
    if (!body) return;
    const prev = document.getElementById('exo519Sec');
    if (prev) prev.remove();

    const sec = document.createElement('div');
    sec.id = 'exo519Sec';
    sec.className = 'exo519Sec';

    const title = document.createElement('h4');
    title.textContent = '🛡️ Exo-Armaduras Solara (Articuladas + Jet-Boots)';
    sec.appendChild(title);

    const grid = document.createElement('div');
    grid.className = 'exo519Grid';

    for (const s of EXO_SUITS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'exo519Btn' + (this.suitId === s.id ? ' sel' : '');
      btn.dataset.exo = s.id;

      const sw = document.createElement('span');
      sw.className = 'exo519Sw';
      sw.style.background = 'linear-gradient(135deg,' + s.swatch[0] + ',' + s.swatch[1] + ')';
      sw.textContent = s.icon;

      const txt = document.createElement('span');
      txt.className = 'exo519Txt';
      const b = document.createElement('b');
      b.textContent = s.name;
      const sm = document.createElement('small');
      sm.textContent = s.sub;
      txt.appendChild(b);
      txt.appendChild(sm);

      btn.appendChild(sw);
      btn.appendChild(txt);

      if (this.suitId === s.id) {
        const tag = document.createElement('span');
        tag.className = 'exo519Tag';
        tag.textContent = 'Em uso';
        btn.appendChild(tag);
      }

      btn.onclick = () => this.equip(s.id);
      grid.appendChild(btn);
    }

    sec.appendChild(grid);
    body.appendChild(sec);
  }

  _refreshPhoneSection() {
    if (document.getElementById('exo519Sec')) {
      this._mountPhoneSection();
    }
  }

  _clearNodes(list) {
    for (const item of list) {
      if (item.obj && item.obj.parent) item.obj.parent.remove(item.obj);
      if (item.obj) {
        item.obj.traverse(o => {
          if (o.isMesh && o.geometry && !o.userData.sharedGeo) o.geometry.dispose();
        });
      }
    }
    list.length = 0;
  }

  _attachTracked(list, model, boneName, obj, pos, k, rot) {
    const out = attach(model, boneName, obj, pos, k, rot);
    if (out) list.push({ bone: boneName, obj: out });
    return out;
  }

  _snapshotMaterials(model) {
    this._origMats.clear();
    model.traverse(o => {
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (!m || this._origMats.has(m)) continue;
        this._origMats.set(m, {
          color: m.color ? m.color.getHex() : null,
          roughness: m.roughness,
          metalness: m.metalness,
          envMapIntensity: m.envMapIntensity,
          bumpMap: m.bumpMap || null,
          bumpScale: m.bumpScale || 0,
          emissive: m.emissive ? m.emissive.getHex() : 0,
          emissiveIntensity: m.emissiveIntensity || 0,
        });
      }
    });
  }

  _restoreMaterials() {
    for (const [m, orig] of this._origMats.entries()) {
      if (orig.color != null && m.color) m.color.setHex(orig.color);
      if (orig.roughness != null) m.roughness = orig.roughness;
      if (orig.metalness != null) m.metalness = orig.metalness;
      if (orig.envMapIntensity != null) m.envMapIntensity = orig.envMapIntensity;
      m.bumpMap = orig.bumpMap;
      m.bumpScale = orig.bumpScale;
      if (m.emissive) m.emissive.setHex(orig.emissive);
      m.emissiveIntensity = orig.emissiveIntensity;
      m.needsUpdate = true;
    }
  }

  _applyRealismMaterials() {
    const bump = getFabricBump();
    for (const [m, orig] of this._origMats.entries()) {
      const name = (m.name || '').toLowerCase();
      if (name === 'skin') {
        m.roughness = 0.62;
        m.metalness = 0.02;
        m.envMapIntensity = 0.9;
      } else if (name === 'hair' || name === 'hairbase') {
        m.roughness = 0.42;
        m.metalness = 0.08;
        m.envMapIntensity = 1.1;
      } else if (name === 'shirt' || name === 'pants') {
        m.roughness = 0.76;
        m.metalness = 0.02;
        if (bump) { m.bumpMap = bump; m.bumpScale = 0.008; }
      } else if (name === 'shoes') {
        m.roughness = 0.45;
        m.metalness = 0.06;
      } else {
        m.roughness = orig.roughness;
        m.metalness = orig.metalness;
      }
      m.needsUpdate = true;
    }
  }

  _buildRealismDetails(model) {
    this._clearNodes(this._realismNodes);
    const hero = this.G.hero;
    const def = (hero && hero.def) || { id: 'ela', height: 1.7 };
    const k = (def.height || 1.7) / 1.7;
    const isHuman = !def.hero; // avatares humanos (ela, ele, marisol) recebem detalhes faciais e de roupa/tênis

    // Cores naturais baseadas nos materiais do avatar
    let skinHex = (def.colors && def.colors.Skin) || 0xc58c5c;
    let hairHex = (def.colors && def.colors.Hair) || 0x1e130c;
    let shirtHex = (def.colors && def.colors.Shirt) || 0x2f4f86;
    for (const [m, orig] of this._origMats.entries()) {
      if (m.name === 'Skin' && orig.color != null) skinHex = orig.color;
      if (m.name === 'Hair' && orig.color != null) hairHex = orig.color;
      if (m.name === 'Shirt' && orig.color != null) shirtHex = orig.color;
    }

    const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.60, metalness: 0.02 });
    const hairMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.40, metalness: 0.08 });
    const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf6f7fb, roughness: 0.22, metalness: 0.0 });
    const irisHex = def.id === 'ele' ? 0x3b2a1e : def.id === 'marisol' ? 0x2b190f : 0x4b2f1c;
    const irisMat = new THREE.MeshStandardMaterial({ color: irisHex, roughness: 0.18, metalness: 0.05 });
    const pupilMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.1, metalness: 0.1 });
    const gleamMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const lipHex = def.id === 'ele' ? 0x9c6252 : 0xb86262;
    const lipMat = new THREE.MeshStandardMaterial({ color: lipHex, roughness: 0.45, metalness: 0.02 });
    const soleMat = new THREE.MeshStandardMaterial({ color: 0xf2f4f8, roughness: 0.55, metalness: 0.02 });
    const trimMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.72, metalness: 0.04 });

    if (isHuman) {
      // 1. Olhos com esclera, íris, pupila e brilho especular + sobrancelhas + nariz sutil + lábios
      const faceG = new THREE.Group();
      for (const s of [-1, 1]) {
        const ex = s * 0.039;
        // Esclera
        faceG.add(mkMesh(new THREE.SphereGeometry(0.0155, 12, 10), scleraMat, ex, 0.106, 0.118));
        // Íris
        faceG.add(mkMesh(new THREE.SphereGeometry(0.0095, 10, 8), irisMat, ex, 0.106, 0.128));
        // Pupila
        faceG.add(mkMesh(new THREE.SphereGeometry(0.0052, 8, 6), pupilMat, ex, 0.106, 0.133));
        // Catchlight (brilho vivo no olho)
        faceG.add(mkMesh(new THREE.SphereGeometry(0.0024, 6, 6), gleamMat, ex + 0.003, 0.110, 0.1365));
        // Sobrancelha esculpida
        faceG.add(mkMesh(new THREE.BoxGeometry(0.034, 0.0065, 0.009), hairMat, ex, 0.131, 0.122, 0, s * -0.14, s * -0.09));
      }
      // Ponte nasal delicada e lábios proporcionais
      faceG.add(mkMesh(new THREE.ConeGeometry(0.009, 0.026, 6), skinMat, 0, 0.088, 0.127, 0.35, 0, 0));
      faceG.add(mkMesh(new THREE.CapsuleGeometry(0.0055, 0.022, 4, 8), lipMat, 0, 0.052, 0.122, 0, 0, Math.PI / 2));
      this._attachTracked(this._realismNodes, model, 'Head', faceG, [0, 0, 0], k);

      // 2. Volume e camadas de cabelo natural
      const hairG = new THREE.Group();
      if (def.id === 'ele') {
        hairG.add(mkMesh(new THREE.SphereGeometry(0.118, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat, 0, 0.155, -0.008));
        hairG.add(mkMesh(new THREE.BoxGeometry(0.11, 0.036, 0.075), hairMat, 0, 0.215, 0.045, -0.18, 0, 0));
      } else {
        // Camadas volumosas suaves para Ela / Marisol
        hairG.add(mkMesh(new THREE.SphereGeometry(0.124, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat, 0, 0.152, -0.012));
        for (const s of [-1, 1]) {
          hairG.add(mkMesh(new THREE.CapsuleGeometry(0.026, 0.11, 4, 8), hairMat, s * 0.098, 0.075, -0.025, 0.12, 0, s * -0.12));
        }
        hairG.add(mkMesh(new THREE.CapsuleGeometry(0.048, 0.13, 5, 10), hairMat, 0, 0.045, -0.095, 0.22, 0, 0));
      }
      this._attachTracked(this._realismNodes, model, 'Head', hairG, [0, 0, 0], k);

      // 3. Acabamento de gola estruturada e barra de jaqueta/camisa
      const collarG = mkGroup(
        mkMesh(new THREE.TorusGeometry(0.088, 0.012, 6, 18), trimMat, 0, 0.33, 0.008, Math.PI / 2),
        mkMesh(new THREE.CylinderGeometry(0.132, 0.138, 0.026, 16, 1, true), trimMat, 0, 0.01, 0.0)
      );
      this._attachTracked(this._realismNodes, model, 'Torso', collarG, [0, 0, 0], k);
    }

    // 4. Sola esportiva contrastante nos dois pés (para qualquer avatar no visual normal)
    for (const side of ['L', 'R']) {
      const soleG = mkGroup(
        mkMesh(new THREE.BoxGeometry(0.086, 0.024, 0.205), soleMat, 0, -0.016, 0.032),
        mkMesh(new THREE.BoxGeometry(0.080, 0.016, 0.048), soleMat, 0, -0.004, 0.115)
      );
      this._attachTracked(this._realismNodes, model, 'Foot' + side, soleG, [0, 0, 0], k);
    }
  }

  _buildExoArmor(model, suit) {
    this._clearNodes(this._exoNodes);
    this._exoParts = { core: null, visor: null, backJets: [], bootJets: [], palmGlows: [] };

    const hero = this.G.hero;
    const def = (hero && hero.def) || { height: 1.72 };
    const k = (def.height || 1.72) / 1.72;
    const masc = !!model.userData.masc;
    const w0 = masc ? 1.14 : 1.0;
    const z0 = masc ? 0.018 : 0.0;

    // Materiais PBR metálicos high-tech
    const matPrimary = new THREE.MeshStandardMaterial({
      color: suit.primary,
      metalness: suit.metalness,
      roughness: suit.roughness,
      envMapIntensity: 1.75,
    });
    const matSec = new THREE.MeshStandardMaterial({
      color: suit.secondary,
      metalness: Math.min(0.95, suit.metalness + 0.04),
      roughness: Math.max(0.16, suit.roughness - 0.04),
      envMapIntensity: 1.85,
    });
    const matDark = new THREE.MeshStandardMaterial({
      color: suit.dark,
      metalness: 0.72,
      roughness: 0.38,
      envMapIntensity: 1.2,
    });
    const matCore = new THREE.MeshStandardMaterial({
      color: suit.glow,
      emissive: suit.glow,
      emissiveIntensity: 2.6,
      roughness: 0.15,
      metalness: 0.1,
      toneMapped: false,
    });
    const matVisor = new THREE.MeshStandardMaterial({
      color: suit.visor,
      emissive: suit.visor,
      emissiveIntensity: 2.4,
      roughness: 0.12,
      metalness: 0.1,
      toneMapped: false,
    });
    const matAccent = new THREE.MeshStandardMaterial({
      color: suit.accentGlow || suit.glow,
      emissive: suit.accentGlow || suit.glow,
      emissiveIntensity: 2.0,
      roughness: 0.18,
      metalness: 0.1,
      toneMapped: false,
    });
    const matFlame = new THREE.MeshBasicMaterial({
      color: suit.glow,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });

    // Sub-traje técnico nos materiais do corpo base para não vazar pele/roupa
    for (const [m] of this._origMats.entries()) {
      const n = (m.name || '').toLowerCase();
      if (m.color) m.color.setHex(n === 'hair' || n === 'hairbase' ? suit.dark : suit.dark);
      m.metalness = 0.70;
      m.roughness = 0.38;
      m.bumpMap = null;
      m.needsUpdate = true;
    }

    // 1. CAPACETE AERODINÂMICO ARTICULADO (Head)
    const helm = new THREE.Group();
    // Casco principal
    helm.add(mkMesh(new THREE.SphereGeometry(0.156, 18, 14), matPrimary, 0, 0.112, 0.002));
    // Crista aerodinâmica superior
    helm.add(mkMesh(new THREE.BoxGeometry(0.056, 0.048, 0.22), matPrimary, 0, 0.238, -0.005, -0.08, 0, 0));
    helm.add(mkMesh(new THREE.BoxGeometry(0.018, 0.014, 0.16), matAccent, 0, 0.264, -0.01, -0.08, 0, 0));
    // Máscara frontal facetada na cor secundária
    helm.add(mkMesh(new THREE.BoxGeometry(0.175, 0.165, 0.068), matSec, 0, 0.098, 0.106, -0.06, 0, 0));
    // Queixeira blindada angular
    helm.add(mkMesh(new THREE.BoxGeometry(0.125, 0.058, 0.085), matPrimary, 0, 0.018, 0.098, 0.18, 0, 0));
    // Placas laterais / protetores auriculares
    for (const s of [-1, 1]) {
      helm.add(mkMesh(new THREE.CylinderGeometry(0.044, 0.044, 0.028, 12), matSec, s * 0.148, 0.105, 0.005, 0, 0, Math.PI / 2));
      helm.add(mkMesh(new THREE.BoxGeometry(0.028, 0.09, 0.13), matDark, s * 0.136, 0.075, 0.032, 0, s * 0.15, 0));
    }
    // Visor luminoso duplo inclinado (high-tech)
    const visorG = mkGroup(
      mkMesh(new THREE.BoxGeometry(0.062, 0.021, 0.028), matVisor, -0.045, 0.118, 0.140, 0, -0.18, -0.14),
      mkMesh(new THREE.BoxGeometry(0.062, 0.021, 0.028), matVisor, 0.045, 0.118, 0.140, 0, 0.18, 0.14)
    );
    helm.add(visorG);
    this._exoParts.visor = visorG;
    this._attachTracked(this._exoNodes, model, 'Head', helm, [0, 0, 0], k);

    // 2. PEITORAL ANGULADO + NÚCLEO ENERGÉTICO + PROPULSORES DORSAIS (Torso)
    const chest = new THREE.Group();
    for (const s of [-1, 1]) {
      // Placas peitorais anguladas
      chest.add(mkMesh(new THREE.BoxGeometry(0.175 * w0, 0.155, 0.056), matPrimary, s * 0.092 * w0, 0.195, 0.125 + z0, -0.12, s * 0.28, 0));
      chest.add(mkMesh(new THREE.BoxGeometry(0.165 * w0, 0.020, 0.060), matSec, s * 0.090 * w0, 0.114, 0.130 + z0, -0.12, s * 0.28, 0));
      // Friso luminoso lateral no peitoral
      chest.add(mkMesh(new THREE.BoxGeometry(0.068, 0.011, 0.014), matAccent, s * 0.135 * w0, 0.245, 0.142 + z0, 0, s * 0.35, s * -0.25));
    }
    // Clavícula e gola blindada
    chest.add(mkMesh(new THREE.BoxGeometry(0.28 * w0, 0.056, 0.065), matSec, 0, 0.295, 0.095 + z0, -0.42, 0, 0));
    chest.add(mkMesh(new THREE.CylinderGeometry(0.088, 0.112, 0.075, 10, 1, false), matDark, 0, 0.355, 0));

    // Núcleo energético central (anel chanfrado + núcleo hexagonal luminoso)
    const coreRing = mkMesh(new THREE.CylinderGeometry(0.048, 0.054, 0.024, 8), matSec, 0, 0.192, 0.156 + z0, Math.PI / 2, 0, 0);
    const coreGlow = mkMesh(new THREE.CylinderGeometry(0.033, 0.033, 0.028, 6), matCore, 0, 0.192, 0.161 + z0, Math.PI / 2, 0, 0);
    chest.add(coreRing, coreGlow);
    this._exoParts.core = coreGlow;

    // Dorsal + 2 propulsores nas costas com jatos luminosos
    chest.add(mkMesh(new THREE.BoxGeometry(0.24 * w0, 0.26, 0.065), matPrimary, 0, 0.175, -0.128));
    for (const s of [-1, 1]) {
      // Flap dorsal aerodinâmico
      chest.add(mkMesh(new THREE.BoxGeometry(0.072, 0.22, 0.026), matSec, s * 0.125 * w0, 0.21, -0.162, 0.22, s * -0.25, s * 0.18));
      // Bocal do propulsor
      chest.add(mkMesh(new THREE.CylinderGeometry(0.032, 0.042, 0.072, 10), matDark, s * 0.082 * w0, 0.12, -0.162, 0.32, 0, 0));
      // Chama/jato dorsal
      const jet = mkMesh(new THREE.ConeGeometry(0.036, 0.28, 8), matFlame, s * 0.082 * w0, -0.02, -0.205, Math.PI + 0.32, 0, 0);
      jet.visible = false;
      chest.add(jet);
      this._exoParts.backJets.push(jet);
    }
    this._attachTracked(this._exoNodes, model, 'Torso', chest, [0, 0, 0], k);

    // 3. ABDÔMEN SEGMENTADO (Abdomen) & CINTURÃO TÁTICO (Hips)
    const abG = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      abG.add(mkMesh(new THREE.BoxGeometry(0.225 * w0, 0.048, 0.058), i === 1 ? matSec : matPrimary, 0, 0.035 + i * 0.055, 0.115 + z0));
    }
    this._attachTracked(this._exoNodes, model, 'Abdomen', abG, [0, 0, 0], k);

    const hipG = new THREE.Group();
    hipG.add(mkMesh(new THREE.BoxGeometry(0.32 * w0, 0.068, 0.23), matSec, 0, 0.095, 0));
    hipG.add(mkMesh(new THREE.BoxGeometry(0.09, 0.075, 0.05), matPrimary, 0, 0.085, 0.125));
    for (const s of [-1, 1]) {
      hipG.add(mkMesh(new THREE.BoxGeometry(0.042, 0.115, 0.155), matPrimary, s * 0.165 * w0, 0.045, 0, 0, 0, s * -0.14));
    }
    this._attachTracked(this._exoNodes, model, 'Hips', hipG, [0, 0, 0], k);

    // 4. OMBREIRAS ESCULPIDAS + BRAÇOS/ANTEBRAÇOS ARTICULADOS + MANOPLAS (Shoulder/UpperArm/LowerArm/Palm)
    for (const side of ['L', 'R']) {
      const s = side === 'L' ? 1 : -1;
      // Ombreira multi-camada
      const shG = mkGroup(
        mkMesh(new THREE.SphereGeometry(0.092, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), matPrimary, s * 0.045, 0.04, 0, 0, 0, s * -0.35),
        mkMesh(new THREE.BoxGeometry(0.115, 0.026, 0.125), matSec, s * 0.052, 0.055, 0, 0, 0, s * -0.32),
        mkMesh(new THREE.BoxGeometry(0.016, 0.014, 0.088), matAccent, s * 0.088, 0.052, 0, 0, 0, s * -0.32)
      );
      this._attachTracked(this._exoNodes, model, 'UpperArm' + side, shG, [0, 0, 0], k);

      // Bíceps articulado (segPlate acompanha o osso UpperArm -> LowerArm)
      const upPlate = segPlate(model, k, 'UpperArm' + side, 'LowerArm' + side, 0.16, 0.86, 0.064, 0.058, matSec, 8);
      if (upPlate) this._exoNodes.push({ bone: 'UpperArm' + side, obj: upPlate });

      // Antebraço/manopla articulada (LowerArm -> Palm)
      const loPlate = segPlate(model, k, 'LowerArm' + side, 'Palm' + side, 0.08, 0.90, 0.062, 0.050, matPrimary, 8);
      if (loPlate) this._exoNodes.push({ bone: 'LowerArm' + side, obj: loPlate });

      // Cotoveleira + emissor de pulso
      const cuffG = mkGroup(
        mkMesh(new THREE.BoxGeometry(0.072, 0.062, 0.072), matDark, 0, 0.0, -0.022),
        mkMesh(new THREE.CylinderGeometry(0.024, 0.024, 0.018, 8), matCore, 0, -0.18, 0.048, Math.PI / 2, 0, 0)
      );
      this._attachTracked(this._exoNodes, model, 'LowerArm' + side, cuffG, [0, 0, 0], k);

      // Dorso blindado da mão + emissor palmar
      const palmGlow = mkMesh(new THREE.CylinderGeometry(0.019, 0.019, 0.014, 8), matCore, 0, -0.035, 0.028, Math.PI / 2, 0, 0);
      const handG = mkGroup(
        mkMesh(new THREE.BoxGeometry(0.064, 0.072, 0.042), matPrimary, 0, -0.035, 0),
        palmGlow
      );
      this._exoParts.palmGlows.push(palmGlow);
      this._attachTracked(this._exoNodes, model, 'Palm' + side, handG, [0, 0, 0], k);
    }

    // 5. PERNAS, JOELHEIRAS, GREVAS METÁLICAS E BOTAS COM JET-BOOTS (UpperLeg/LowerLeg/Foot)
    for (const side of ['L', 'R']) {
      // Coxa blindada
      const thigh = segPlate(model, k, 'UpperLeg' + side, 'LowerLeg' + side, 0.10, 0.88, 0.088, 0.076, matSec, 8);
      if (thigh) this._exoNodes.push({ bone: 'UpperLeg' + side, obj: thigh });

      // Greva metálica na canela
      const shin = segPlate(model, k, 'LowerLeg' + side, 'Foot' + side, 0.08, 0.90, 0.076, 0.064, matPrimary, 8);
      if (shin) this._exoNodes.push({ bone: 'LowerLeg' + side, obj: shin });

      // Joelheira chanfrada + friso lateral na greva
      const kneeG = mkGroup(
        mkMesh(new THREE.BoxGeometry(0.084, 0.092, 0.056), matPrimary, 0, 0.01, 0.064, -0.15, 0, 0),
        mkMesh(new THREE.BoxGeometry(0.014, 0.18, 0.018), matAccent, side === 'L' ? 0.068 : -0.068, -0.18, 0.01)
      );
      this._attachTracked(this._exoNodes, model, 'LowerLeg' + side, kneeG, [0, 0, 0], k);

      // Bota blindada + propulsor jet-boot na sola
      const bootJet = mkMesh(new THREE.ConeGeometry(0.055, 0.42, 8), matFlame, 0, -0.22, 0.02, Math.PI, 0, 0);
      bootJet.visible = false;
      this._exoParts.bootJets.push(bootJet);

      const bootG = mkGroup(
        mkMesh(new THREE.BoxGeometry(0.098, 0.075, 0.225), matPrimary, 0, 0.015, 0.036),
        mkMesh(new THREE.BoxGeometry(0.092, 0.024, 0.082), matSec, 0, 0.048, 0.095, 0.22, 0, 0),
        mkMesh(new THREE.CylinderGeometry(0.036, 0.042, 0.022, 10), matDark, 0, -0.024, 0.02),
        bootJet
      );
      this._attachTracked(this._exoNodes, model, 'Foot' + side, bootG, [0, 0, 0], k);
    }
  }

  _applySuitToModel(model) {
    this._clearNodes(this._exoNodes);
    this._exoParts = null;
    this._restoreMaterials();

    const suit = SUIT_MAP.get(this.suitId);
    const isArmor = !!(suit && suit.armor);

    // Detalhes realistas aparecem no Visual Normal e ficam ocultos sob o capacete/armadura fechada
    for (const item of this._realismNodes) {
      if (item.obj) item.obj.visible = !isArmor;
    }

    if (isArmor) {
      this._buildExoArmor(model, suit);
    } else {
      this._applyRealismMaterials();
    }
  }

  _setupModel(model, avatarId) {
    this._model = model;
    this._avatarId = avatarId;
    this._snapshotMaterials(model);
    this._buildRealismDetails(model);
    this._applySuitToModel(model);
  }

  update(dt, t) {
    const G = this.G;
    const hero = G.hero;
    if (!hero || !hero.rig || !hero.rig.model) return;

    const model = hero.rig.model;
    if (model !== this._model || hero.id !== this._avatarId) {
      this._setupModel(model, hero.id);
    }

    const p = G.player;
    const onFoot = !p.vehicle && !p.swim;
    const speed = Math.hypot(p.vx || 0, p.vz || 0);

    // 1. Respiração natural e postura viva no avatar (a pé, sem interferir em veículo)
    this._breathPhase += dt * (speed > 0.6 ? 3.2 : 1.65);
    const torso = model.getObjectByName('Torso');
    if (torso && onFoot) {
      const b = Math.sin(this._breathPhase) * (speed > 0.6 ? 0.012 : 0.016);
      torso.scale.set(1 + b * 0.45, 1 + b * 0.25, 1 + b * 0.85);
    } else if (torso) {
      torso.scale.set(1, 1, 1);
    }

    // 2. Efeitos vivos da Exo-Armadura (núcleo pulsante + propulsores ao correr e pular / jet-boots)
    if (this.isArmorEquipped() && this._exoParts) {
      const pulse = 2.2 + Math.sin(t * 4.5) * 0.45;
      if (this._exoParts.core && this._exoParts.core.material) {
        this._exoParts.core.material.emissiveIntensity = pulse;
      }

      const jumping = onFoot && !p.grounded && p.jumpT < 0.95 && p.vy > -2.5;
      const sprinting = onFoot && p.grounded && speed > 5.0;

      // Impulso suave extra nos primeiros instantes do pulo (efeito jet-boots)
      if (jumping && p.jumpT > 0.04 && p.jumpT < 0.32 && p.vy > 0) {
        p.vy += 2.2 * dt;
      }
      if (p.grounded) this._jumpBoostActive = false;

      const targetJet = jumping ? 1.0 : sprinting ? 0.45 : 0.0;
      this._jetIntensity += (targetJet - this._jetIntensity) * Math.min(1, dt * 12);

      const showBack = this._jetIntensity > 0.08 && onFoot;
      const showBoots = jumping && onFoot;
      const flicker = 0.85 + Math.sin(t * 42) * 0.18;

      for (const j of this._exoParts.backJets) {
        j.visible = showBack;
        if (showBack) {
          const sc = (0.45 + this._jetIntensity * 0.9) * flicker;
          j.scale.set(0.85 + this._jetIntensity * 0.35, sc, 0.85 + this._jetIntensity * 0.35);
        }
      }
      for (const bj of this._exoParts.bootJets) {
        bj.visible = showBoots;
        if (showBoots) {
          bj.scale.set(1.0, (0.9 + this._jetIntensity * 0.5) * flicker, 1.0);
        }
      }
    } else {
      this._jetIntensity = 0;
    }
  }
}
