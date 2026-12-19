// t511: 6 lojas 3D integradas diretamente nas fachadas térreas de prédios existentes da cidade e da orla,
// com acesso a pé para entrar, passear no interior 3D completo (balcão, produtos temáticos, atendente e clientes),
// comprar itens simbólicos com moedas do jogo (vida) e sair de volta para a calçada.
// Carregado via lazy-load (src/t483.js), malhas fundidas por material, construção via G._tryBuild(), zero innerHTML.
import * as THREE from 'three';
import { DECO, HOOKS, isRoad, surfaceY } from './world.js';
import { canvasTex } from './util.js';
import { partGeos, poseFor, bodyMat } from './people.js';

export const LOJAS511_CONFIG = {
  key: 'mbd-lojas511-v1',
  money: '🪙',
  neonTheme: false,
  shops: [
    {
      id: 'cafe511', kind: 'cafe', name: 'Café Solara', sub: 'CAFÉ ESPECIAL · BOLOS · ESPRESSO', icon: '☕',
      anchor: [290, -240, 1], facade: 0xd8a87c, trim: 0x7a4b2c, aw: ['#8c5230', '#fff4e4'], neon: '#ffcb77',
      wall: 0xf7efe4, floor: ['#c9a47c', '#b89268'], light: 0xffe6c2,
      hi: ['Bom dia! Bem-vindo ao Café Solara.', 'Acabou de sair café fresquinho e bolo quentinho!'],
      items: [['Café Solara', 4, 'food', 18], ['Bolo de Laranja', 5, 'food', 24], ['Caneca Solara', 8, 'col', 0]],
    },
    {
      id: 'surf511', kind: 'surf', name: 'Surf & Praia Solara', sub: 'PRANCHAS · BOIAS · ÓCULOS', icon: '🏄',
      anchor: [290, -390, 1], facade: 0x4fb4e8, trim: 0x16689a, aw: ['#2497d8', '#ffffff'], neon: '#6fe0ff',
      wall: 0xeef8fc, floor: ['#d6ba8e', '#c7aa7e'], light: 0xf0fbff,
      hi: ['E aí! Bem-vindo à Surf & Praia Solara!', 'O mar está ótimo hoje — confira as pranchas novas!'],
      items: [['Óculos de Sol', 6, 'col', 0], ['Parafina Tropical', 4, 'col', 0], ['Chapéu da Orla', 7, 'col', 0]],
    },
    {
      id: 'tech511', kind: 'tech', name: 'Galeria Tech Solara', sub: 'NOTEBOOKS · CELULARES · TELAS', icon: '💻',
      anchor: [190, -220, -1], facade: 0x3b6fa8, trim: 0x1b3c66, aw: ['#2678d6', '#e6f3ff'], neon: '#67d8ff',
      wall: 0xeaf2fa, floor: ['#cfdbe8', '#bccbd9'], light: 0xe6f6ff,
      hi: ['Olá! Bem-vindo à Galeria Tech Solara!', 'Fique à vontade para conhecer nossos notebooks e telas 3D.'],
      items: [['Capa Solar', 5, 'col', 0], ['Fone Sem Fio', 8, 'col', 0], ['Relógio Inteligente', 10, 'col', 0]],
    },
    {
      id: 'padaria511', kind: 'padaria', name: 'Padaria Dourada', sub: 'PÃES ARTESANAIS · DOCES · CAFÉ', icon: '🥖',
      anchor: [290, 520, 1], facade: 0xeec67e, trim: 0x9c5a28, aw: ['#d48836', '#fff8ea'], neon: '#ffd470',
      wall: 0xfdf5e6, floor: ['#dfc6a0', '#cfb288'], light: 0xffebc9,
      hi: ['Olá! Bem-vindo à Padaria Dourada!', 'Fornada fresquinha de pães e doces saindo agora!'],
      items: [['Pão Artesanal', 4, 'food', 20], ['Torta Doce', 5, 'food', 25], ['Suco Natural', 4, 'food', 18]],
    },
    {
      id: 'boutique511', kind: 'boutique', name: 'Boutique da Orla', sub: 'MODA PRAIA · ARARAS · ESTILO', icon: '👗',
      anchor: [190, 80, -1], facade: 0xf2b6cd, trim: 0xc2497a, aw: ['#e36b9b', '#fff5f8'], neon: '#ff9ec8',
      wall: 0xfdf4f7, floor: ['#ead7c3', '#dcc5ae'], light: 0xfff0f5,
      hi: ['Bem-vindo à Boutique da Orla!', 'Fique à vontade para ver a coleção de verão.'],
      items: [['Camisa de Linho', 8, 'col', 0], ['Lenço da Orla', 5, 'col', 0], ['Bolsa de Praia', 7, 'col', 0]],
    },
    {
      id: 'som511', kind: 'som', name: 'Som & Vinil Cinza', sub: 'GUITARRAS · VINIS · MIXAGEM', icon: '🎸',
      anchor: [190, 240, -1], facade: 0x5c5373, trim: 0x352d4a, aw: ['#5f4bb6', '#e6e2f2'], neon: '#b99cff',
      wall: 0x2f2b3c, floor: ['#3d384d', '#312c3e'], light: 0xe6d9ff,
      hi: ['Bem-vindo à Som & Vinil Cinza!', 'Guitarras, discos de vinil e som de qualidade por aqui!'],
      items: [['Disco de Vinil Cinza', 7, 'col', 0], ['Palheta Musical', 3, 'col', 0], ['Fone de Estúdio', 9, 'col', 0]],
    },
  ],
};

const ROOM_W = 14, ROOM_D = 12, ROOM_H = 4.4, ROOM_Y = -48;
const SKIN = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac, 0x6b3e26];
const HAIR = [0x1a1110, 0x3b2314, 0x6a4e2a, 0xd8b26e, 0x111111, 0x8a3b12];
const CLOTH = [0xf5f5f5, 0x234066, 0x157a6e, 0xd96b52, 0x5e4ba8, 0xe6a638, 0x2b7fb8];

const el = (tag, txt) => { const e = document.createElement(tag); if (txt != null) e.textContent = txt; return e; };

// Construtor leve que funde caixas por material em 1 malha (poucas chamadas de desenho)
function makeBatch(own) {
  const bags = new Map();
  const add = (mat, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) => {
    let arr = bags.get(mat);
    if (!arr) { arr = []; bags.set(mat, arr); }
    arr.push([x, y, z, sx, sy, sz, ry, rx, rz]);
  };
  const flush = (parent) => {
    let count = 0;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
    for (const [mat, list] of bags) {
      const n = list.length;
      const pos = new Float32Array(n * 24 * 3);
      const nor = new Float32Array(n * 24 * 3);
      const uv = new Float32Array(n * 24 * 2);
      const idx = new Uint32Array(n * 36);
      const base = new THREE.BoxGeometry(1, 1, 1);
      const bp = base.attributes.position.array;
      const bn = base.attributes.normal.array;
      const bu = base.attributes.uv.array;
      const bi = base.index.array;
      const v3 = new THREE.Vector3(), n3 = new THREE.Vector3(), nm = new THREE.Matrix3();
      for (let i = 0; i < n; i++) {
        const [x, y, z, sx, sy, sz, ry, rx, rz] = list[i];
        e.set(rx, ry, rz); q.setFromEuler(e); p.set(x, y, z); s.set(sx, sy, sz);
        m4.compose(p, q, s); nm.getNormalMatrix(m4);
        const vo = i * 24, po = vo * 3, uo = vo * 2, io = i * 36;
        for (let k = 0; k < 24; k++) {
          v3.set(bp[k * 3], bp[k * 3 + 1], bp[k * 3 + 2]).applyMatrix4(m4);
          pos[po + k * 3] = v3.x; pos[po + k * 3 + 1] = v3.y; pos[po + k * 3 + 2] = v3.z;
          n3.set(bn[k * 3], bn[k * 3 + 1], bn[k * 3 + 2]).applyMatrix3(nm).normalize();
          nor[po + k * 3] = n3.x; nor[po + k * 3 + 1] = n3.y; nor[po + k * 3 + 2] = n3.z;
          uv[uo + k * 2] = bu[k * 2]; uv[uo + k * 2 + 1] = bu[k * 2 + 1];
        }
        for (let k = 0; k < 36; k++) idx[io + k] = bi[k] + vo;
      }
      base.dispose();
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      own.push(geo);
      const mesh = new THREE.Mesh(geo, mat);
      parent.add(mesh);
      count += n;
    }
    bags.clear();
    return count;
  };
  return { add, flush };
}

function signTex(name, sub, accent, dark) {
  return canvasTex(512, 128, (g) => {
    g.fillStyle = dark ? '#0d1020' : '#1b1d2b';
    g.fillRect(0, 0, 512, 128);
    g.strokeStyle = accent;
    g.lineWidth = 6;
    g.strokeRect(5, 5, 502, 118);
    g.fillStyle = '#ffffff';
    g.font = '800 38px system-ui,sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(name, 256, 48);
    g.fillStyle = accent;
    g.font = '700 18px system-ui,sans-serif';
    g.fillText(sub, 256, 94);
  });
}

function awningTex(c0, c1) {
  return canvasTex(256, 64, (g) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? c1 : c0;
      g.fillRect(i * 32, 0, 32, 64);
    }
  });
}

function floorTex(c0, c1) {
  const t = canvasTex(128, 128, (g) => {
    g.fillStyle = c0; g.fillRect(0, 0, 128, 128);
    g.fillStyle = c1; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(7, 6);
  return t;
}

function exitTex() {
  return canvasTex(256, 80, (g) => {
    g.fillStyle = '#0c291e'; g.fillRect(0, 0, 256, 80);
    g.strokeStyle = '#3ef2a8'; g.lineWidth = 5; g.strokeRect(4, 4, 248, 72);
    g.fillStyle = '#7dffca'; g.font = '800 34px system-ui,sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('SAÍDA', 128, 42);
  });
}

function beep(freq1 = 620, freq2 = 880) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!beep._ctx) beep._ctx = new AC();
    const ctx = beep._ctx;
    if (ctx.state === 'suspended') ctx.resume();
    const now = ctx.currentTime;
    for (const [i, f] of [[0, freq1], [0.075, freq2]]) {
      const o = ctx.createOscillator(), gn = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(f, now + i);
      gn.gain.setValueAtTime(0.05, now + i);
      gn.gain.exponentialRampToValueAtTime(0.0001, now + i + 0.16);
      o.connect(gn); gn.connect(ctx.destination);
      o.start(now + i); o.stop(now + i + 0.17);
    }
  } catch (e) { }
}

export class Lojas511 {
  constructor(G) {
    this.G = G;
    this.built = false;
    this.shops = [];
    this.g = new THREE.Group();
    this.g.name = 'lojas511';
    G.scene.add(this.g);
    this.own = [];

    this.active = null; // loja aberta no momento
    this.nearShop = null;
    this.nearCounter = false;
    this.cooldown = 0;
    this.inTime = 0;
    this.lx = 0; this.lz = 3.5; this.lh = Math.PI;
    this.saved = null;

    this.intGroup = new THREE.Group();
    this.intGroup.name = 'lojas511_interior';
    this.intGroup.visible = false;
    G.scene.add(this.intGroup);
    this.intOwn = [];
    this.intStats = { counterCount: 0, propCount: 0, npcCount: 0 };
    this.npcParts = null;
    this.npcs = [];

    // Reutilizados sem alocação por frame
    this._m = new THREE.Matrix4();
    this._b = new THREE.Matrix4();
    this._wd = new THREE.Matrix4().makeScale(1.14, 1, 1.08);
    this._q = new THREE.Quaternion();
    this._v = new THREE.Vector3();
    this._s = new THREE.Vector3();
    this._up = new THREE.Vector3(0, 1, 0);
    this._camPos = new THREE.Vector3();
    this._camLook = new THREE.Vector3();

    this.data = this._loadData();
    this._buildUI();
    this._onKey = (e) => {
      if (e.code === 'Escape' && this.active) { e.preventDefault(); this.exit(); }
    };
    window.addEventListener('keydown', this._onKey);
  }

  _loadData() {
    try {
      const o = JSON.parse(localStorage.getItem(LOJAS511_CONFIG.key) || '{}') || {};
      return { own: Array.isArray(o.own) ? o.own.filter(x => typeof x === 'string' && x.length < 60).slice(0, 80) : [] };
    } catch (e) { return { own: [] }; }
  }
  _saveData() {
    try { localStorage.setItem(LOJAS511_CONFIG.key, JSON.stringify({ own: this.data.own })); } catch (e) { }
  }
  _vida() { const n = this.G.nov; return n && n.get && n.get('vida'); }
  _toast(txt, ms = 2500) { this.G.ui && this.G.ui.toast && this.G.ui.toast(txt, ms); }

  _buildUI() {
    const hud = document.getElementById('hud') || document.body;

    // Botão de entrada (na calçada, próximo à porta) — abaixo do centro, nunca cobre o rosto
    const pr = this.promptEl = el('button', '');
    pr.id = 'loja511Prompt';
    pr.type = 'button';
    pr.hidden = true;
    Object.assign(pr.style, {
      position: 'absolute', zIndex: 44, left: '50%', transform: 'translateX(-50%)',
      bottom: 'calc(env(safe-area-inset-bottom,0px) + 64px)',
      background: 'rgba(18,22,38,.92)', color: '#fff', border: '1.5px solid rgba(110,230,255,.7)',
      borderRadius: '14px', padding: '10px 18px', font: '700 14px system-ui,sans-serif',
      cursor: 'pointer', pointerEvents: 'auto', boxShadow: '0 6px 20px rgba(0,0,0,.45)',
      whiteSpace: 'nowrap', maxWidth: '92vw', overflow: 'hidden', textOverflow: 'ellipsis',
    });
    pr.addEventListener('pointerdown', e => e.stopPropagation());
    pr.addEventListener('click', (e) => { e.stopPropagation(); if (this.nearShop) this.enter(this.nearShop); });
    hud.appendChild(pr);

    // Botão de saída (topo direito, livre do rosto do personagem)
    const ex = this.exitEl = el('button', '✕ Sair da loja');
    ex.id = 'loja511Exit';
    ex.type = 'button';
    ex.hidden = true;
    Object.assign(ex.style, {
      position: 'absolute', zIndex: 46,
      top: 'calc(env(safe-area-inset-top,0px) + 12px)', left: '64px',
      background: 'rgba(180,36,56,.92)', color: '#fff', border: '1.5px solid rgba(255,210,210,.55)',
      borderRadius: '12px', padding: '9px 14px', font: '700 13px system-ui,sans-serif',
      cursor: 'pointer', pointerEvents: 'auto', boxShadow: '0 4px 14px rgba(0,0,0,.4)',
    });
    ex.addEventListener('pointerdown', e => e.stopPropagation());
    ex.addEventListener('click', (e) => { e.stopPropagation(); this.exit(); });
    hud.appendChild(ex);

    // Cartão de compra no balcão (rodapé, sem sobrepor o rosto)
    const card = this.cardEl = el('div');
    card.id = 'loja511Card';
    card.hidden = true;
    Object.assign(card.style, {
      position: 'absolute', zIndex: 45, left: '50%', transform: 'translateX(-50%)',
      bottom: 'calc(env(safe-area-inset-bottom,0px) + 18px)',
      background: 'rgba(16,18,32,.92)', color: '#fff', border: '1px solid rgba(255,255,255,.22)',
      borderRadius: '14px', padding: '10px 12px', font: '600 13px system-ui,sans-serif',
      textAlign: 'center', pointerEvents: 'auto', maxWidth: 'min(94vw,460px)',
      boxShadow: '0 8px 24px rgba(0,0,0,.45)',
    });
    card.addEventListener('pointerdown', e => e.stopPropagation());
    card.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      e.stopPropagation();
      const idx = Number(btn.dataset.idx);
      if (Number.isInteger(idx)) this.buy(idx);
    });
    hud.appendChild(card);
  }

  _pickBuildings() {
    const candidates = [];
    for (let i = 0; i < (DECO || []).length; i++) {
      const b = DECO[i];
      if (!b || b.w < 13 || b.h < 9) continue;
      const fx = Math.sin(b.ry), fz = Math.cos(b.ry);
      // Evita quarteirões da orla já ocupados por estab / boutique / lojas496
      if (fx > 0.5 && b.cx > 240 && b.cz > -155 && b.cz < 425) continue;
      const wx = b.cx + fx * (b.d / 2);
      const wz = b.cz + fz * (b.d / 2);
      // Verifica que a fachada e o tapete de entrada ficam na calçada firme e NÃO na pista de carros
      if (isRoad(wx + fx * 0.7, wz + fz * 0.7)) continue;
      if (isRoad(wx + fx * 2.1, wz + fz * 2.1)) continue;
      const y = surfaceY(wx + fx * 1.4, wz + fz * 1.4);
      if (y < 0 || y > 2) continue;
      candidates.push({ idx: i, b, fx, fz, wx, wz, y });
    }

    const used = new Set();
    const out = [];
    for (const def of LOJAS511_CONFIG.shops) {
      const [ax, az, wantFx] = def.anchor;
      let best = null, bestScore = 1e12;
      for (const c of candidates) {
        if (used.has(c.idx)) continue;
        // Garante espaçamento mínimo de 45 m entre nossas 6 lojas
        if (out.some(s => Math.hypot(s.wx - c.wx, s.wz - c.wz) < 45)) continue;
        const sidePen = (c.fx * wantFx > 0.5) ? 0 : 600;
        const sc = Math.hypot(c.wx - ax, c.wz - az) + sidePen;
        if (sc < bestScore) { bestScore = sc; best = c; }
      }
      if (!best) continue;
      used.add(best.idx);
      const doorX = best.wx + best.fx * 1.35;
      const doorZ = best.wz + best.fz * 1.35;
      const exitX = best.wx + best.fx * 2.15;
      const exitZ = best.wz + best.fz * 2.15;
      out.push(Object.assign({}, def, {
        bldg: { cx: best.b.cx, cz: best.b.cz, w: best.b.w, d: best.b.d, h: best.b.h, ry: best.b.ry },
        wx: best.wx, wz: best.wz, y: best.y, ry: best.b.ry, fx: best.fx, fz: best.fz,
        span: Math.min(best.b.w - 1.0, 11.4),
        doorX, doorZ, exitX, exitZ,
      }));
    }
    return out;
  }

  build() {
    if (this.built) return;
    this.built = true;
    this.shops = this._pickBuildings();
    for (const s of this.shops) this._buildFacade(s);
    HOOKS.map.push((g, X, Z) => {
      g.save();
      g.font = '13px sans-serif';
      g.textAlign = 'center';
      for (const s of this.shops) {
        g.fillStyle = LOJAS511_CONFIG.neonTheme ? 'rgba(20,26,48,.92)' : 'rgba(255,255,255,.9)';
        g.beginPath(); g.arc(X(s.doorX), Z(s.doorZ), 8, 0, 7); g.fill();
        g.fillText(s.icon, X(s.doorX), Z(s.doorZ) + 5);
      }
      g.restore();
    });
    try { this.G.ui && this.G.ui.refreshMap && this.G.ui.refreshMap(); } catch (e) { }
  }

  _buildFacade(s) {
    const grp = new THREE.Group();
    grp.name = 'loja511_' + s.id;
    grp.position.set(s.wx, s.y, s.wz);
    grp.rotation.y = s.ry;
    this.g.add(grp);

    const own = this.own;
    const std = (o) => { const m = new THREE.MeshStandardMaterial(o); own.push(m); return m; };
    const bas = (o) => { const m = new THREE.MeshBasicMaterial(Object.assign({ toneMapped: false }, o)); own.push(m); return m; };

    const W = s.span, hw = W / 2, H = 3.5;
    const mFac = std({ color: s.facade, roughness: 0.55 });
    const mTrim = std({ color: s.trim, roughness: 0.4, metalness: 0.25 });
    const mBack = std({ color: s.wall, roughness: 0.7, emissive: s.light, emissiveIntensity: 0.28 });
    const mNeon = bas({ color: s.neon });
    const mGlass = std({ color: 0xbce8ff, roughness: 0.1, metalness: 0.15, transparent: true, opacity: 0.34 });
    const mDoorGlow = bas({ color: s.light });
    const mMat = std({ color: s.trim, roughness: 0.85 });

    const b = makeBatch(own);
    // Fundo encostado rente na parede do prédio (cobre quad plano antigo sem z-fighting)
    b.add(mFac, 0, H / 2, 0.08, W, H, 0.12);
    // Colunas arquitetônicas laterais + molduras da porta
    b.add(mTrim, -hw + 0.22, H / 2, 0.30, 0.44, H, 0.54);
    b.add(mTrim, hw - 0.22, H / 2, 0.30, 0.44, H, 0.54);
    b.add(mTrim, -1.35, 1.48, 0.30, 0.22, 2.96, 0.52);
    b.add(mTrim, 1.35, 1.48, 0.30, 0.22, 2.96, 0.52);
    // Base/rodapé sob as vitrines
    const vitW = Math.max(2.0, hw - 1.65);
    const vitCx = 1.46 + vitW / 2;
    for (const sx of [-1, 1]) {
      b.add(mTrim, sx * vitCx, 0.32, 0.30, vitW, 0.64, 0.52);
      // Fundo iluminado da vitrine
      b.add(mBack, sx * vitCx, 1.65, 0.18, vitW - 0.12, 2.02, 0.08);
      // Prateleira inferior da vitrine
      b.add(mTrim, sx * vitCx, 0.68, 0.34, vitW - 0.12, 0.08, 0.42);
      // Vidro frontal da vitrine
      b.add(mGlass, sx * vitCx, 1.68, 0.56, vitW - 0.08, 2.02, 0.04);
    }
    // Porta central com arco luminoso e puxadores
    b.add(mDoorGlow, 0, 1.40, 0.19, 2.38, 2.74, 0.06);
    b.add(mGlass, 0, 1.40, 0.48, 2.38, 2.74, 0.05);
    b.add(mTrim, 0, 2.86, 0.34, 2.92, 0.22, 0.56);
    b.add(mNeon, 0, 2.74, 0.56, 2.48, 0.07, 0.07);
    b.add(mNeon, -1.24, 1.40, 0.56, 0.07, 2.72, 0.07);
    b.add(mNeon, 1.24, 1.40, 0.56, 0.07, 2.72, 0.07);
    b.add(mTrim, -0.14, 1.15, 0.55, 0.06, 0.48, 0.08);
    b.add(mTrim, 0.14, 1.15, 0.55, 0.06, 0.48, 0.08);
    // Tapete de entrada na calçada
    b.add(mMat, 0, 0.02, 1.15, 2.2, 0.04, 1.1);
    b.add(mNeon, 0, 0.045, 1.66, 2.1, 0.02, 0.05);

    // Produtos 3D reais dentro das vitrines (visíveis de fora)
    this._addShowcaseProps(b, s, vitCx, std, bas);

    // Marquise / toldo arquitetônico + filete luminoso
    const awT = awningTex(s.aw[0], s.aw[1]); own.push(awT);
    const mAw = std({ map: awT, roughness: 0.65 });
    b.add(mAw, 0, 3.16, 0.80, W * 0.96, 0.20, 1.42, 0, 0.12, 0);
    b.add(mNeon, 0, 3.04, 1.50, W * 0.95, 0.07, 0.07);

    // Letreiro luminoso 3D em destaque acima da entrada
    const sTex = signTex(s.name, s.sub, s.neon, LOJAS511_CONFIG.neonTheme); own.push(sTex);
    const mSignFace = bas({ map: sTex });
    const signW = Math.min(W * 0.84, 7.6);
    b.add(mTrim, 0, 3.92, 0.62, signW + 0.24, 1.04, 0.34);
    b.add(mNeon, 0, 4.46, 0.78, signW + 0.26, 0.06, 0.06);
    const signGeo = new THREE.PlaneGeometry(signW, 0.92); own.push(signGeo);
    const signMesh = new THREE.Mesh(signGeo, mSignFace);
    signMesh.position.set(0, 3.92, 0.81);
    grp.add(signMesh);

    b.flush(grp);
  }

  _addShowcaseProps(b, s, cx, std, bas) {
    const m1 = std({ color: s.trim, roughness: 0.4 });
    const m2 = std({ color: 0xffd166, roughness: 0.35 });
    const m3 = std({ color: 0xff6b9d, roughness: 0.35 });
    const m4 = bas({ color: s.neon });
    if (s.kind === 'cafe' || s.kind === 'padaria') {
      // Vitrine de bolos/pães e máquina de café
      for (const sx of [-1, 1]) {
        b.add(m1, sx * cx, 0.90, 0.35, 1.1, 0.35, 0.26);
        b.add(m2, sx * cx - 0.32, 1.22, 0.35, 0.28, 0.24, 0.24);
        b.add(m3, sx * cx + 0.04, 1.24, 0.35, 0.28, 0.28, 0.24);
        b.add(m2, sx * cx + 0.38, 1.20, 0.35, 0.24, 0.20, 0.22);
      }
    } else if (s.kind === 'surf') {
      // Pranchas coloridas inclinadas
      for (const sx of [-1, 1]) {
        b.add(m4, sx * cx - 0.36, 1.50, 0.34, 0.32, 1.50, 0.08, 0.15, 0, 0.10);
        b.add(m2, sx * cx + 0.04, 1.52, 0.34, 0.32, 1.56, 0.08, -0.1, 0, -0.06);
        b.add(m3, sx * cx + 0.42, 1.46, 0.34, 0.30, 1.42, 0.08, 0.1, 0, -0.12);
      }
    } else if (s.kind === 'tech') {
      // Telas luminosas e notebooks 3D
      for (const sx of [-1, 1]) {
        b.add(m1, sx * cx, 0.94, 0.34, 1.2, 0.44, 0.26);
        b.add(m4, sx * cx - 0.32, 1.42, 0.34, 0.44, 0.32, 0.06);
        b.add(m4, sx * cx + 0.30, 1.38, 0.34, 0.36, 0.28, 0.06);
      }
    } else if (s.kind === 'boutique') {
      // Manequins estilizados
      for (const sx of [-1, 1]) {
        for (const dx of [-0.36, 0.36]) {
          b.add(m1, sx * cx + dx, 0.92, 0.35, 0.14, 0.42, 0.14);
          b.add(dx < 0 ? m3 : m2, sx * cx + dx, 1.45, 0.35, 0.36, 0.68, 0.24);
          b.add(m1, sx * cx + dx, 1.94, 0.35, 0.20, 0.22, 0.20);
        }
      }
    } else {
      // Som & Vinil: guitarras e discos na vitrine
      for (const sx of [-1, 1]) {
        b.add(m3, sx * cx - 0.32, 1.35, 0.34, 0.32, 0.56, 0.10, 0, 0, 0.18);
        b.add(m1, sx * cx - 0.44, 1.88, 0.34, 0.08, 0.66, 0.06, 0, 0, 0.18);
        b.add(m2, sx * cx + 0.30, 1.35, 0.34, 0.32, 0.56, 0.10, 0, 0, -0.15);
        b.add(m1, sx * cx + 0.40, 1.88, 0.34, 0.08, 0.66, 0.06, 0, 0, -0.15);
      }
    }
  }

  // ---------------------------------------------------------------- interior 3D
  _clearInterior() {
    this.intGroup.clear();
    for (const o of this.intOwn) if (o && o.dispose) o.dispose();
    this.intOwn = [];
    this.npcParts = null;
    this.npcs = [];
    this.intStats = { counterCount: 0, propCount: 0, npcCount: 0 };
  }

  _buildInterior(s) {
    this._clearInterior();
    const g = this.intGroup;
    g.position.set(s.wx, ROOM_Y, s.wz);
    g.visible = true;

    const own = this.intOwn;
    const std = (o) => { const m = new THREE.MeshStandardMaterial(o); own.push(m); return m; };
    const bas = (o) => { const m = new THREE.MeshBasicMaterial(Object.assign({ toneMapped: false }, o)); own.push(m); return m; };

    const hw = ROOM_W / 2, hd = ROOM_D / 2, H = ROOM_H;
    const fTex = floorTex(s.floor[0], s.floor[1]); own.push(fTex);
    const mFloor = std({ map: fTex, roughness: 0.55 });
    const mWall = std({ color: s.wall, roughness: 0.72 });
    const mCeil = std({ color: LOJAS511_CONFIG.neonTheme ? 0x151828 : 0xf6f3ee, roughness: 0.8 });
    const mTrim = std({ color: s.trim, roughness: 0.4, metalness: 0.2 });
    const mLight = bas({ color: s.light });
    const mNeon = bas({ color: s.neon });
    const mGlass = std({ color: 0xbce8ff, roughness: 0.12, transparent: true, opacity: 0.32 });
    const mWood = std({ color: LOJAS511_CONFIG.neonTheme ? 0x26324d : 0x8f5f3c, roughness: 0.5 });

    const b = makeBatch(own);
    // Piso, teto e 4 paredes
    b.add(mFloor, 0, -0.05, 0, ROOM_W, 0.10, ROOM_D);
    b.add(mCeil, 0, H + 0.05, 0, ROOM_W, 0.10, ROOM_D);
    b.add(mWall, 0, H / 2, -hd, ROOM_W, H, 0.24); // parede fundo
    b.add(mWall, -hw, H / 2, 0, 0.24, H, ROOM_D); // parede esquerda
    b.add(mWall, hw, H / 2, 0, 0.24, H, ROOM_D);  // parede direita
    // Parede frontal com porta de vidro de saída
    b.add(mWall, -4.3, H / 2, hd, 5.4, H, 0.24);
    b.add(mWall, 4.3, H / 2, hd, 5.4, H, 0.24);
    b.add(mWall, 0, 3.65, hd, 3.2, 1.5, 0.24);
    b.add(mGlass, 0, 1.45, hd, 2.8, 2.9, 0.06);
    b.add(mTrim, -1.5, 1.45, hd - 0.10, 0.22, 2.9, 0.26);
    b.add(mTrim, 1.5, 1.45, hd - 0.10, 0.22, 2.9, 0.26);
    b.add(mTrim, 0, 2.95, hd - 0.10, 3.2, 0.20, 0.26);
    // Tapete interno na porta de saída
    b.add(mTrim, 0, 0.02, hd - 0.65, 2.4, 0.04, 1.0);
    b.add(mNeon, 0, 0.045, hd - 1.12, 2.3, 0.02, 0.05);

    // Rodapés e faixas luminosas nas paredes + luminárias de teto
    b.add(mTrim, 0, 0.12, -hd + 0.16, ROOM_W - 0.4, 0.24, 0.08);
    b.add(mNeon, 0, H - 0.35, -hd + 0.16, ROOM_W - 1.2, 0.08, 0.08);
    b.add(mNeon, -hw + 0.16, H - 0.35, 0, 0.08, 0.08, ROOM_D - 1.2);
    b.add(mNeon, hw - 0.16, H - 0.35, 0, 0.08, 0.08, ROOM_D - 1.2);
    for (const lx of [-3.6, 0, 3.6]) {
      for (const lz of [-2.8, 2.2]) {
        b.add(mTrim, lx, H - 0.08, lz, 1.5, 0.10, 0.55);
        b.add(mLight, lx, H - 0.14, lz, 1.32, 0.04, 0.40);
      }
    }

    // Balcão principal no fundo da loja
    b.add(mWood, 0, 0.52, -3.5, 6.2, 1.04, 1.15);
    b.add(mTrim, 0, 1.06, -3.5, 6.4, 0.08, 1.28);
    b.add(mGlass, -1.6, 1.40, -3.22, 2.2, 0.62, 0.55);
    b.add(mNeon, 0, 0.14, -2.90, 6.0, 0.06, 0.06);
    // Caixa / terminal no balcão
    b.add(mTrim, 1.8, 1.26, -3.5, 0.62, 0.32, 0.42);
    b.add(mLight, 1.8, 1.34, -3.28, 0.46, 0.20, 0.04);
    this.intStats.counterCount = 1;

    // Placa interna de SAÍDA acima da porta
    const eTex = exitTex(); own.push(eTex);
    const eGeo = new THREE.PlaneGeometry(1.5, 0.46); own.push(eGeo);
    const eMesh = new THREE.Mesh(eGeo, bas({ map: eTex }));
    eMesh.position.set(0, 3.35, hd - 0.15);
    eMesh.rotation.y = Math.PI;
    g.add(eMesh);

    // Letreiro temático interno na parede do fundo
    const sTex = signTex(s.name, s.sub, s.neon, LOJAS511_CONFIG.neonTheme); own.push(sTex);
    const sGeo = new THREE.PlaneGeometry(5.6, 1.15); own.push(sGeo);
    const sMesh = new THREE.Mesh(sGeo, bas({ map: sTex }));
    sMesh.position.set(0, 3.15, -hd + 0.16);
    g.add(sMesh);

    // Móveis e produtos 3D exclusivos de cada loja
    let props = 0;
    const mA = std({ color: 0xffd166, roughness: 0.35 });
    const mB = std({ color: 0xff6b9d, roughness: 0.35 });
    const mC = std({ color: 0x4fd1ff, roughness: 0.35 });
    const mD = std({ color: 0x62e6a0, roughness: 0.35 });

    // Prateleiras laterais comuns
    for (const sx of [-1, 1]) {
      const px = sx * (hw - 0.55);
      b.add(mWood, px, 1.25, -0.5, 0.65, 2.5, 5.4);
      for (const py of [0.7, 1.35, 2.0]) {
        b.add(mTrim, px - sx * 0.2, py, -0.5, 0.45, 0.08, 5.2);
        props++;
      }
    }

    if (s.kind === 'cafe' || s.kind === 'padaria') {
      // Máquina de café / forno + bolos/pães na vitrine + 2 mesas com cadeiras
      b.add(mTrim, 0.3, 1.42, -3.55, 0.85, 0.64, 0.52);
      for (const dx of [-2.2, -1.6, -1.0]) { b.add(dx === -1.6 ? mB : mA, dx, 1.24, -3.25, 0.36, 0.28, 0.32); props++; }
      for (const [tx, tz] of [[-3.6, 1.6], [3.6, 1.6]]) {
        b.add(mWood, tx, 0.40, tz, 0.16, 0.80, 0.16);
        b.add(mTrim, tx, 0.82, tz, 1.35, 0.08, 1.35);
        b.add(mA, tx - 0.25, 0.94, tz, 0.18, 0.18, 0.18);
        for (const cx of [-0.95, 0.95]) {
          b.add(mWood, tx + cx, 0.46, tz, 0.46, 0.08, 0.46);
          b.add(mWood, tx + cx, 0.23, tz, 0.10, 0.46, 0.10);
          b.add(mWood, tx + cx * 1.2, 0.78, tz, 0.08, 0.62, 0.44);
        }
        props += 4;
      }
      // Produtos nas prateleiras
      for (const sx of [-1, 1]) for (let k = -2; k <= 2; k++) { b.add(k % 2 ? mA : mB, sx * (hw - 0.68), 1.54, k * 0.95, 0.28, 0.24, 0.36); props++; }
    } else if (s.kind === 'surf') {
      // Suportes de pranchas coloridas + mesa de óculos e boias
      const cols = [mC, mA, mB, mD, mC, mA];
      for (let i = 0; i < 6; i++) {
        const sx = i < 3 ? -1 : 1, j = i % 3;
        b.add(cols[i], sx * (hw - 1.15), 1.35, -2.0 + j * 1.6, 0.14, 2.2, 0.54, sx * 0.2, 0, sx * 0.14);
        props++;
      }
      b.add(mWood, 0, 0.52, 0.8, 2.4, 1.04, 1.2);
      for (const dx of [-0.7, 0, 0.7]) { b.add(mC, dx, 1.14, 0.8, 0.36, 0.14, 0.22); props++; }
    } else if (s.kind === 'tech') {
      // Ilhas expositoras com notebooks, celulares e telas LED nas paredes
      for (const tx of [-2.8, 0, 2.8]) {
        b.add(mTrim, tx, 0.48, 0.8, 1.6, 0.96, 1.0);
        b.add(mNeon, tx, 0.98, 0.8, 1.5, 0.04, 0.9);
        b.add(mWood, tx - 0.35, 1.06, 0.8, 0.48, 0.05, 0.34);
        b.add(mLight, tx - 0.35, 1.24, 0.65, 0.48, 0.32, 0.04, 0, -0.25, 0);
        b.add(mLight, tx + 0.38, 1.08, 0.8, 0.18, 0.04, 0.30);
        props += 3;
      }
      for (const sx of [-1, 1]) { b.add(mLight, sx * (hw - 0.2), 2.55, 0, 0.06, 1.2, 3.6); props++; }
    } else if (s.kind === 'boutique') {
      // Tapete central, araras de roupas, manequins estilizados e espelho luminoso
      b.add(mB, 0, 0.02, 0.6, 5.2, 0.04, 4.4);
      for (const sx of [-1, 1]) {
        b.add(mTrim, sx * 3.5, 1.45, 0.6, 0.08, 0.08, 3.4);
        b.add(mTrim, sx * 3.5, 0.72, -1.1, 0.08, 1.44, 0.08);
        b.add(mTrim, sx * 3.5, 0.72, 2.3, 0.08, 1.44, 0.08);
        for (let k = -1; k <= 1; k++) {
          b.add(k === 0 ? mA : (k < 0 ? mB : mC), sx * 3.5, 1.05, 0.6 + k * 0.85, 0.46, 0.72, 0.18);
          props++;
        }
      }
      // Espelho luminoso na parede esquerda + manequim central
      b.add(mGlass, -hw + 0.22, 1.65, 3.6, 0.06, 2.3, 1.6);
      b.add(mNeon, -hw + 0.24, 1.65, 2.75, 0.06, 2.35, 0.06);
      b.add(mNeon, -hw + 0.24, 1.65, 4.45, 0.06, 2.35, 0.06);
      b.add(mTrim, 0, 0.35, 0.4, 0.9, 0.7, 0.9);
      b.add(mB, 0, 1.25, 0.4, 0.46, 0.9, 0.30);
      b.add(mA, 0, 1.88, 0.4, 0.24, 0.26, 0.24);
      props += 4;
    } else {
      // Som & Vinil: guitarras na parede, caixas de vinil e mesa de mixagem
      const gCols = [mB, mC, mA, mD, mB];
      for (let i = 0; i < 5; i++) {
        const gz = -2.4 + i * 1.15;
        b.add(gCols[i], -hw + 0.26, 1.85, gz, 0.10, 0.64, 0.38);
        b.add(mWood, -hw + 0.26, 2.48, gz, 0.06, 0.72, 0.10);
        props++;
      }
      // Caixas de vinil no centro + mesa de mixagem
      for (const tx of [-2.4, 2.4]) {
        b.add(mWood, tx, 0.48, 0.8, 1.8, 0.96, 1.1);
        b.add(mC, tx - 0.35, 1.06, 0.8, 0.44, 0.34, 0.08);
        b.add(mA, tx + 0.25, 1.06, 0.8, 0.44, 0.34, 0.08);
        props += 3;
      }
      b.add(mTrim, 0, 1.14, -3.5, 1.6, 0.16, 0.62);
      b.add(mNeon, -0.45, 1.24, -3.5, 0.42, 0.04, 0.42);
      b.add(mNeon, 0.45, 1.24, -3.5, 0.42, 0.04, 0.42);
      props += 2;
    }
    this.intStats.propCount = props;
    b.flush(g);

    // Iluminação aconchegante interna (2 PointLights)
    const pt1 = new THREE.PointLight(s.light, 2.6, 20, 1.4);
    pt1.position.set(0, H - 0.6, -1.5);
    const pt2 = new THREE.PointLight(0xffffff, 1.8, 18, 1.5);
    pt2.position.set(0, H - 0.6, 2.8);
    g.add(pt1, pt2);

    // 3 NPCs instanciados (1 atendente atrás do balcão + 2 clientes passeando/olhando)
    const npcs = this.npcs = [
      { x: 0, z: -4.65, h: 0, mode: 'wave', man: false, scale: 0.98, ph: 0.2, ci: 0 },
      { x: -3.9, z: -0.6, h: 1.3, mode: 'idle', man: true, scale: 1.02, ph: 1.7, ci: 1 },
      { x: 3.8, z: -0.9, h: -1.4, mode: 'idle', man: false, scale: 0.95, ph: 3.1, ci: 2 },
    ];
    this.intStats.npcCount = npcs.length;
    const geos = partGeos();
    const mat = bodyMat();
    const mk = (geo, n) => { const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; g.add(im); own.push(im); return im; };
    const P = this.npcParts = {
      torso: mk(geos.torso, npcs.length),
      head: mk(geos.head, npcs.length),
      hair: mk(geos.hair, npcs.length),
      legs: mk(geos.leg, npcs.length * 2),
      arms: mk(geos.arm, npcs.length * 2),
    };
    const col = new THREE.Color();
    npcs.forEach((p, i) => {
      P.torso.setColorAt(i, col.set(i === 0 ? s.trim : CLOTH[(i * 3 + s.name.length) % CLOTH.length]));
      P.head.setColorAt(i, col.set(SKIN[(i * 2 + s.name.length) % SKIN.length]));
      P.hair.setColorAt(i, col.set(HAIR[(i + s.name.length) % HAIR.length]));
      const pants = CLOTH[(i * 2 + 1) % CLOTH.length];
      for (const k of [0, 1]) {
        P.legs.setColorAt(i * 2 + k, col.set(pants));
        P.arms.setColorAt(i * 2 + k, col.set(SKIN[(i * 2 + s.name.length) % SKIN.length]));
      }
    });
    this._poseNpcs(0);
  }

  _poseNpcs(t) {
    const P = this.npcParts;
    if (!P) return;
    const Mx = this._m, B = this._b, Qq = this._q, V = this._v, Sc = this._s, up = this._up, Wd = this._wd;
    for (let i = 0; i < this.npcs.length; i++) {
      const p = this.npcs[i];
      const ps = poseFor(p.mode, t + p.ph, 1);
      Qq.setFromAxisAngle(up, p.h);
      V.set(p.x, 0.02 + ps.yOff, p.z);
      Sc.setScalar(p.scale);
      B.compose(V, Qq, Sc);
      P.torso.setMatrixAt(i, p.man ? Mx.multiplyMatrices(B, Wd) : B);
      P.head.setMatrixAt(i, B);
      P.hair.setMatrixAt(i, B);
      for (let k = 0; k < 2; k++) {
        const sx = k === 0 ? -0.1 : 0.1;
        Mx.makeRotationX(k === 0 ? ps.legL : ps.legR).setPosition(sx, 0.93, 0);
        P.legs.setMatrixAt(i * 2 + k, Mx.premultiply(B));
      }
      const aw = p.man ? 0.305 : 0.27;
      for (let k = 0; k < 2; k++) {
        const sx = k === 0 ? -aw : aw;
        Mx.makeRotationX(k === 0 ? ps.armL : ps.armR).setPosition(sx, 1.49, 0);
        P.arms.setMatrixAt(i * 2 + k, Mx.premultiply(B));
      }
    }
    P.torso.instanceMatrix.needsUpdate = true;
    P.head.instanceMatrix.needsUpdate = true;
    P.hair.instanceMatrix.needsUpdate = true;
    P.legs.instanceMatrix.needsUpdate = true;
    P.arms.instanceMatrix.needsUpdate = true;
  }

  _renderCard() {
    const s = this.active, card = this.cardEl;
    if (!s || !this.nearCounter) { card.hidden = true; return; }
    card.hidden = false;
    card.textContent = '';
    const title = el('div', s.icon + ' Balcão · ' + s.name);
    title.style.marginBottom = '6px';
    title.style.fontWeight = '800';
    card.appendChild(title);
    const row = el('div');
    Object.assign(row.style, { display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center' });
    s.items.forEach((it, idx) => {
      const btn = el('button', it[0] + ' · ' + LOJAS511_CONFIG.money + ' ' + it[1]);
      btn.type = 'button';
      btn.dataset.idx = String(idx);
      Object.assign(btn.style, {
        background: 'rgba(255,255,255,.12)', color: '#fff', border: '1px solid rgba(255,255,255,.28)',
        borderRadius: '10px', padding: '7px 10px', font: '700 12px system-ui,sans-serif', cursor: 'pointer',
      });
      row.appendChild(btn);
    });
    card.appendChild(row);
  }

  // ---------------------------------------------------------------- entrar / sair / comprar
  enter(shopOrId) {
    const s = typeof shopOrId === 'string' ? this.shops.find(x => x.id === shopOrId) : shopOrId;
    if (!s) return false;
    const G = this.G, p = G.player;
    if (!p || p.vehicle) return false;
    this.saved = { x: s.exitX, y: surfaceY(s.exitX, s.exitZ), z: s.exitZ, h: Math.atan2(s.fx, s.fz) };
    this.active = s;
    this.inTime = 0;
    this.nearCounter = false;
    this.lx = 0; this.lz = 3.5; this.lh = Math.PI;
    this._buildInterior(s);
    p.x = s.wx + this.lx; p.y = ROOM_Y; p.z = s.wz + this.lz; p.h = this.lh; p.vx = 0; p.vz = 0; p.vy = 0;
    if (G.hero && G.hero.group) {
      G.hero.group.position.set(p.x, p.y, p.z);
      G.hero.group.rotation.y = p.h;
    }
    this.promptEl.hidden = true;
    this.exitEl.hidden = false;
    this._renderCard();
    beep(580, 860);
    const greet = s.hi[Math.floor(Math.random() * s.hi.length)];
    this._toast(s.icon + ' ' + s.name + ': "' + greet + '"', 3200);
    return true;
  }

  exit() {
    if (!this.active) return false;
    const G = this.G, p = G.player, s = this.active;
    const dest = this.saved || { x: s.exitX, y: surfaceY(s.exitX, s.exitZ), z: s.exitZ, h: Math.atan2(s.fx, s.fz) };
    this.active = null;
    this.nearCounter = false;
    this.cooldown = 2.2;
    this.exitEl.hidden = true;
    this.cardEl.hidden = true;
    this.intGroup.visible = false;
    this._clearInterior();
    if (p) {
      p.x = dest.x; p.y = dest.y; p.z = dest.z; p.h = dest.h;
      p.vx = 0; p.vz = 0; p.vy = 0; p.grounded = true;
    }
    if (G.hero && G.hero.group) {
      G.hero.group.position.set(dest.x, dest.y, dest.z);
      G.hero.group.rotation.y = dest.h;
    }
    beep(740, 520);
    this._toast('🚪 Você saiu de ' + s.name + '.', 1800);
    return true;
  }

  buy(idx) {
    const s = this.active;
    if (!s || !s.items[idx]) return false;
    const [name, price, kind, energy] = s.items[idx];
    const V = this._vida();
    if (V && typeof V.add === 'function') {
      const bal = typeof V.coins === 'function' ? V.coins() : (V.data && V.data.coins != null ? V.data.coins : 999);
      if (bal < price) {
        this._toast('🪙 Moedas insuficientes para ' + name + ' (' + price + ' moedas).', 2200);
        return false;
      }
      V.add(-price, 'loja511:' + s.id);
      if (kind === 'food' && energy && typeof V.eat === 'function') V.eat(energy);
    }
    if (kind === 'col' && !this.data.own.includes(name)) {
      this.data.own.push(name);
      this._saveData();
    }
    beep(660, 990);
    this._toast(s.icon + ' ' + name + ' adquirido(a)! Obrigado pela visita!', 2500);
    return true;
  }

  // ---------------------------------------------------------------- hooks de t483
  update(dt, t) {
    const G = this.G;
    if (!G.started) return;
    if (!this.built) {
      if (!G._tryBuild || G._tryBuild()) this.build();
      return;
    }
    if (this.cooldown > 0) this.cooldown = Math.max(0, this.cooldown - dt);

    if (this.active) {
      const cBtn = document.getElementById('corr508Start'); if (cBtn) cBtn.hidden = true;
      this.inTime += dt;
      this._poseNpcs(t);
      const nearC = Math.abs(this.lx) < 3.6 && this.lz < -1.1 && this.lz > -3.4;
      if (nearC !== this.nearCounter) {
        this.nearCounter = nearC;
        this._renderCard();
      }
      return;
    }

    // Fora da loja: detecta aproximação a pé
    const p = G.player;
    if (!p || p.vehicle || G.onMetro) {
      this.nearShop = null;
      this.promptEl.hidden = true;
      return;
    }
    let best = null, bd = 5.4;
    for (const s of this.shops) {
      const d = Math.hypot(p.x - s.doorX, p.z - s.doorZ);
      if (d < bd) { bd = d; best = s; }
    }
    this.nearShop = best;
    if (best) {
      const lbl = '🚪 Entrar em ' + best.name + ' [E]';
      if (this.promptEl.textContent !== lbl) this.promptEl.textContent = lbl;
      this.promptEl.hidden = false;
      // Entrada automática ao caminhar até a soleira da porta
      if (bd < 1.35 && this.cooldown <= 0) this.enter(best);
    } else {
      this.promptEl.hidden = true;
    }
  }

  drive(dt, mx, my) {
    const s = this.active;
    if (!s) return false;
    const G = this.G, p = G.player, hero = G.hero;
    if (!p) return true;
    const speed = 4.6;
    // Movimento relativo à câmera interna (frente = -z, direita = +x)
    let vx = mx * speed, vz = -my * speed;
    const mag = Math.hypot(vx, vz);
    if (mag > speed) { vx = vx / mag * speed; vz = vz / mag * speed; }
    let nx = Math.max(-ROOM_W / 2 + 0.65, Math.min(ROOM_W / 2 - 0.65, this.lx + vx * dt));
    let nz = Math.max(-ROOM_D / 2 + 0.65, Math.min(ROOM_D / 2 - 0.55, this.lz + vz * dt));
    // Colisão limpa com o balcão principal (x ∈ [-3.35, 3.35], z ∈ [-4.35, -2.65])
    if (nx > -3.45 && nx < 3.45 && nz > -4.45 && nz < -2.62) {
      if (this.lz >= -2.62) nz = -2.62;
      else if (this.lz <= -4.45) nz = -4.45;
      else if (this.lx <= -3.45) nx = -3.45;
      else nx = 3.45;
    }
    this.lx = nx; this.lz = nz;
    if (mag > 0.15) this.lh = Math.atan2(vx, vz);

    p.x = s.wx + this.lx; p.y = ROOM_Y; p.z = s.wz + this.lz; p.h = this.lh;
    p.vx = vx; p.vz = vz; p.vy = 0; p.grounded = true;
    if (hero) {
      if (hero.group) {
        hero.group.position.set(p.x, p.y, p.z);
        hero.group.rotation.y = p.h;
      }
      if (hero.pose) hero.pose(mag > 0.15 ? 'walk' : 'idle', mag, dt);
    }

    // Saída automática ao andar até a porta de saída
    if (this.inTime > 1.2 && this.lz > ROOM_D / 2 - 0.85 && Math.abs(this.lx) < 1.55) {
      this.exit();
    }
    return true;
  }

  cam(camera, dt) {
    const s = this.active;
    if (!s) return false;
    // Câmera suave em 3ª pessoa sempre dentro dos limites da sala (nunca atravessa paredes)
    const tx = Math.max(-ROOM_W / 2 + 1.0, Math.min(ROOM_W / 2 - 1.0, this.lx * 0.72));
    const tz = Math.max(-ROOM_D / 2 + 1.2, Math.min(ROOM_D / 2 - 0.65, this.lz + 4.3));
    const ty = ROOM_Y + 2.35;
    this._camPos.set(s.wx + tx, ty, s.wz + tz);
    this._camLook.set(s.wx + this.lx * 0.85, ROOM_Y + 1.22, s.wz + Math.max(-ROOM_D / 2 + 0.5, this.lz - 0.8));
    const k = Math.min(1, (dt || 0.016) * 8);
    if (Math.abs(camera.position.y - ty) > 10) camera.position.copy(this._camPos);
    else camera.position.lerp(this._camPos, k);
    camera.lookAt(this._camLook);
    return true;
  }

  act() {
    if (this.active) {
      if (this.nearCounter) return this.buy(0);
      return false;
    }
    if (this.nearShop) return this.enter(this.nearShop);
    return false;
  }

  // ---------------------------------------------------------------- inspeção / testes
  info() {
    return {
      built: this.built,
      count: this.shops.length,
      active: this.active ? this.active.id : null,
      shops: this.shops.map(s => ({
        id: s.id, name: s.name, kind: s.kind,
        wx: +s.wx.toFixed(2), wz: +s.wz.toFixed(2), y: +s.y.toFixed(2), ry: +s.ry.toFixed(3),
        doorX: +s.doorX.toFixed(2), doorZ: +s.doorZ.toFixed(2),
        exitX: +s.exitX.toFixed(2), exitZ: +s.exitZ.toFixed(2),
        bldg: s.bldg,
        onRoad: isRoad(s.doorX, s.doorZ) || isRoad(s.wx + s.fx * 0.6, s.wz + s.fz * 0.6),
      })),
    };
  }

  interiorInfo() {
    return {
      active: !!this.active,
      shopId: this.active ? this.active.id : null,
      shopName: this.active ? this.active.name : null,
      playerLocal: { x: +this.lx.toFixed(2), z: +this.lz.toFixed(2) },
      counterCount: this.intStats.counterCount,
      propCount: this.intStats.propCount,
      npcCount: this.intStats.npcCount,
      nearCounter: this.nearCounter,
      exitBtnVisible: !this.exitEl.hidden,
      cardVisible: !this.cardEl.hidden,
    };
  }
}
