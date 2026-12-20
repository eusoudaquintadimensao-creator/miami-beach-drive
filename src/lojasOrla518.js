// t518: 5 lojas 3D walk-in na Orla (frente para a praia/calçadão), com fachadas envidraçadas,
// interiores mobiliados completos, NPCs animados (atendente + clientes sentados comendo e interagindo),
// compra/refeição integrada à energia (vida489.eat) e marcadores no minimapa/mapa.
// Lazy-load via src/t483.js (zero impacto no download inicial t432). Zero innerHTML.
import * as THREE from 'three';
import { addBox, BEACH, HOOKS, surfaceY } from './world.js';
import { canvasTex } from './util.js';
import { partGeos, bodyMat } from './people.js';

export const LOJAS_ORLA518 = {
  key: 'mbd-lojas-orla518-v1',
  money: '🪙',
  neonTheme: false,
  shops: [
    {
      id: 'brisa518', kind: 'cafe', name: 'Brisa Solar Café', sub: 'CAFÉ ESPECIAL · CROISSANTS · VISTA MAR', icon: '☕',
      x: 335.5, z: -152, W: 16, D: 11, H: 4.8,
      facade: 0xf4e3cc, trim: 0x8b5a34, aw: ['#9b5f34', '#fff7eb'], neon: '#ffcb6b',
      wall: 0xfbf3e6, floor: ['#caa379', '#b99065'], light: 0xffe5bd,
      hi: ['Bom dia! Bem-vindo ao Brisa Solar Café!', 'Café moído na hora e pão de queijo quentinho!'],
      chatter: ['Esse café com vista para a praia é perfeito!', 'O pão de queijo daqui acabou de sair do forno.', 'Que brisa gostosa na Orla hoje!'],
      items: [['Café Cortesia da Casa', 0, 'food', 35], ['Cappuccino Solar', 4, 'food', 45], ['Combo Pão de Queijo', 5, 'food', 50]],
    },
    {
      id: 'gelato518', kind: 'gelato', name: 'Orla Gelato & Açaí', sub: 'GELATO ARTESANAL · AÇAÍ · PICOLÉS', icon: '🍨',
      x: 335.5, z: -24, W: 16, D: 11, H: 4.8,
      facade: 0xffd2e2, trim: 0xd94e84, aw: ['#e55c92', '#ffffff'], neon: '#ff8ec2',
      wall: 0xfff5f9, floor: ['#ffeef5', '#ffd3e4'], light: 0xfff0f6,
      hi: ['Olá! Bem-vindo à Orla Gelato & Açaí!', 'Temos açaí bem gelado e gelato de frutas frescas!'],
      chatter: ['Esse açaí na tigela está maravilhoso!', 'O gelato de coco com manga é o melhor!', 'Depois da praia, nada supera um sorvete aqui.'],
      items: [['Degustação de Gelato', 0, 'food', 35], ['Açaí na Tigela', 5, 'food', 50], ['Taça Tropical', 6, 'food', 55]],
    },
    {
      id: 'bistro518', kind: 'bistro', name: 'Bistrô Maré Dourada', sub: 'BOWLS TROPICAIS · GRELHADOS · SUCOS', icon: '🍽️',
      x: 335.5, z: 36, W: 16, D: 11, H: 4.8,
      facade: 0xcbeee7, trim: 0x1e7f74, aw: ['#219184', '#fffaf0'], neon: '#3fe0c5',
      wall: 0xf4fbf9, floor: ['#e5decb', '#d4ccb8'], light: 0xfff4df,
      hi: ['Seja bem-vindo ao Bistrô Maré Dourada!', 'Pratos leves e sucos naturais preparados na hora!'],
      chatter: ['O bowl tropical está delicioso!', 'Adoro almoçar aqui olhando o mar.', 'O atendimento daqui é sempre muito simpático!'],
      items: [['Água Saborizada', 0, 'food', 35], ['Bowl Maré Dourada', 6, 'food', 55], ['Sanduíche Grelhado', 5, 'food', 50]],
    },
    {
      id: 'suco518', kind: 'suco', name: 'Surf & Suco Solara', sub: 'SUCOS NATURAIS · ÁGUA DE COCO · WRAPS', icon: '🥤',
      x: 335.5, z: -320, W: 16, D: 11, H: 4.8,
      facade: 0xc8e9fb, trim: 0x1a73b8, aw: ['#2288d6', '#fffdf5'], neon: '#5fd0ff',
      wall: 0xeef8fd, floor: ['#d7be92', '#c7ad80'], light: 0xeefaff,
      hi: ['E aí! Bem-vindo à Surf & Suco Solara!', 'Água de coco gelada e vitamina natural saindo agora!'],
      chatter: ['Essa água de coco recarrega toda a energia!', 'As ondas perto do píer estão ótimas hoje!', 'A vitamina de abacaxi com hortelã está incrível!'],
      items: [['Água de Coco Cortesia', 0, 'food', 35], ['Vitamina Solar', 4, 'food', 45], ['Wrap da Praia', 5, 'food', 50]],
    },
    {
      id: 'lounge518', kind: 'lounge', name: 'Lounge Areia Branca', sub: 'TAPIOCAS · VITAMINAS · SOBREMESAS', icon: '🌴',
      x: 335.5, z: 310, W: 16, D: 11, H: 4.8,
      facade: 0xe4daf8, trim: 0x6c52b8, aw: ['#7b61cc', '#ffffff'], neon: '#b99cff',
      wall: 0xf7f4fc, floor: ['#ebe3d5', '#dbd1c0'], light: 0xf7f0ff,
      hi: ['Bem-vindo ao Lounge Areia Branca!', 'Sinta-se em casa para descansar e saborear nossas tapiocas!'],
      chatter: ['A tapioca daqui é super leve e saborosa!', 'Esse lounge tem o clima mais relaxante da praia.', 'Que lugar lindo para conversar com os amigos!'],
      items: [['Chá Gelado Cortesia', 0, 'food', 35], ['Tapioca Completa', 5, 'food', 50], ['Smoothie Areia Branca', 4, 'food', 45]],
    },
  ],
};

const DOOR_HW = 1.45; // vão aberto de 2,90 m para o avatar entrar/sair livremente
const SKIN = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac, 0x6b3e26];
const HAIR = [0x1a1110, 0x3b2314, 0x6a4e2a, 0xd8b26e, 0x111111, 0x8a3b12];
const SHIRT = [0xf7f5f0, 0x2a6f97, 0x1f8f7a, 0xe07a5f, 0x6c5ce7, 0xf2a65a, 0xe86ca0];
const PANTS = [0x26344a, 0xd6c4a3, 0x3a3f46, 0x1f2d3d, 0xc8bca8];
const FOOD_COLS = [0xff7f50, 0xffe066, 0x6bd46b, 0xff85b3, 0x8b4513, 0x4fc3f7];

const el = (tag, txt) => { const e = document.createElement(tag); if (txt != null) e.textContent = txt; return e; };

// Construtor que funde caixas por material em 1 BufferGeometry (poucas draw calls)
function makeBatch(own) {
  const bags = new Map();
  const add = (mat, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) => {
    let arr = bags.get(mat);
    if (!arr) { arr = []; bags.set(mat, arr); }
    arr.push([x, y, z, sx, sy, sz, ry, rx, rz]);
  };
  const flush = (parent) => {
    let boxes = 0;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
    const base = new THREE.BoxGeometry(1, 1, 1);
    const bp = base.attributes.position.array, bn = base.attributes.normal.array, bu = base.attributes.uv.array, bi = base.index.array;
    const v3 = new THREE.Vector3(), n3 = new THREE.Vector3(), nm = new THREE.Matrix3();
    for (const [mat, list] of bags) {
      const n = list.length;
      const pos = new Float32Array(n * 24 * 3), nor = new Float32Array(n * 24 * 3), uv = new Float32Array(n * 24 * 2), idx = new Uint32Array(n * 36);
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
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      own.push(geo);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      parent.add(mesh);
      boxes += n;
    }
    base.dispose();
    bags.clear();
    return boxes;
  };
  return { add, flush };
}

function signTex(name, sub, accent, dark) {
  return canvasTex(512, 128, (g) => {
    g.fillStyle = dark ? '#0d1122' : '#1b1d2c';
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
    g.font = '700 17px system-ui,sans-serif';
    g.fillText(sub, 256, 94);
  });
}

function menuTex(shop, dark) {
  return canvasTex(256, 160, (g) => {
    g.fillStyle = dark ? '#101626' : '#232028';
    g.fillRect(0, 0, 256, 160);
    g.strokeStyle = shop.neon;
    g.lineWidth = 4;
    g.strokeRect(4, 4, 248, 152);
    g.fillStyle = shop.neon;
    g.font = '800 18px system-ui,sans-serif';
    g.textAlign = 'center';
    g.fillText('CARDÁPIO DA ORLA', 128, 28);
    g.textAlign = 'left';
    g.font = '600 14px system-ui,sans-serif';
    shop.items.forEach((it, idx) => {
      const y = 62 + idx * 32;
      g.fillStyle = '#ffffff';
      g.fillText(it[0], 16, y);
      g.fillStyle = shop.neon;
      g.textAlign = 'right';
      g.fillText(it[1] === 0 ? 'GRÁTIS' : LOJAS_ORLA518.money + it[1], 240, y);
      g.textAlign = 'left';
    });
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

function floorTex(c0, c1, checker) {
  const t = canvasTex(256, 256, (g) => {
    g.fillStyle = c0; g.fillRect(0, 0, 256, 256);
    g.fillStyle = c1;
    if (checker) {
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(i * 64, j * 64, 64, 64);
    } else {
      for (let i = 0; i < 8; i++) g.fillRect(0, i * 32, 256, 3);
      g.fillStyle = 'rgba(0,0,0,0.06)';
      for (let i = 0; i < 8; i += 2) g.fillRect(0, i * 32 + 3, 256, 29);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 3);
  return t;
}

export class LojasOrla518 {
  constructor(G) {
    this.G = G;
    this.th = -Math.PI / 2; // frente local +z voltada para oeste (-x: calçadão/Ocean Drive), fundos envidraçados para o mar (+x)
    this.g = new THREE.Group();
    this.g.name = 'lojasOrla518';
    G.scene.add(this.g);
    this.here = null;
    this.eatCount = 0;
    this.lastEat = null;
    this._t = 0;
    this._chatterIdx = 0;
    this._chatterT = 0;
    this._cardKey = '';
    this._m4 = new THREE.Matrix4();
    this._bm = new THREE.Matrix4();
    this._q = new THREE.Quaternion();
    this._e = new THREE.Euler();
    this._p = new THREE.Vector3();
    this._sc = new THREE.Vector3(1, 1, 1);

    this.shops = LOJAS_ORLA518.shops.map((d, idx) => {
      const y = Math.max(surfaceY(d.x - d.D / 2, d.z), surfaceY(d.x, d.z), 0.12);
      return Object.assign({}, d, {
        idx, th: this.th, y,
        doorX: d.x - d.D / 2, doorZ: d.z,
        outsideX: d.x - d.D / 2 - 2.6, outsideZ: d.z,
        built: false, g: null, roof: null, lightObj: null, crew: null, npcs: [],
        own: [], furnitureCount: 0,
      });
    });

    // Reservar faixa livre de guarda-sóis/toalhas na praia + colisões das paredes (com vão aberto na porta!)
    for (const s of this.shops) {
      if (BEACH && BEACH.keep) BEACH.keep.push({ x: s.x, z: s.z, hw: s.D / 2 + 2.5, hl: s.W / 2 + 2 });
      const T = 0.36, hw = s.W / 2, hd = s.D / 2;
      const wallBoxes = [
        [-hw, -hd, hw, -hd + T, s.H],              // parede dos fundos (vista mar)
        [-hw, -hd, -hw + T, hd, s.H],              // lateral esquerda
        [hw - T, -hd, hw, hd, s.H],                // lateral direita
        [-hw, hd - T, -DOOR_HW, hd, s.H],          // fachada esquerda da porta
        [DOOR_HW, hd - T, hw, hd, s.H],            // fachada direita da porta
        [-3.1, -hd + 1.85, 3.1, -hd + 2.75, 1.15], // balcão de atendimento
      ];
      for (const [a, b, c, d, h] of wallBoxes) {
        const p0 = this.w(s, a, b), p1 = this.w(s, c, d);
        addBox(Math.min(p0[0], p1[0]), Math.min(p0[1], p1[1]), Math.max(p0[0], p1[0]), Math.max(p0[1], p1[1]), s.y + h);
      }
      // 4 mesas (colisão compacta de 0.65m de raio, deixando corredor central de 6.8m totalmente livre)
      for (const [tx, tz] of [[-5.0, -1.2], [-5.0, 2.3], [5.0, -1.2], [5.0, 2.3]]) {
        const p0 = this.w(s, tx - 0.65, tz - 0.65), p1 = this.w(s, tx + 0.65, tz + 0.65);
        addBox(Math.min(p0[0], p1[0]), Math.min(p0[1], p1[1]), Math.max(p0[0], p1[0]), Math.max(p0[1], p1[1]), s.y + 0.9);
      }
    }

    // Piso nivelado do deck e do interior para o avatar caminhar suave sem desnível da areia
    HOOKS.grounds.push((x, z) => {
      if (x < 323 || x > 343) return null;
      for (const s of this.shops) {
        if (Math.abs(z - s.z) <= s.W / 2 + 0.4 && x >= s.x - s.D / 2 - 6.0 && x <= s.x + s.D / 2 + 0.4) {
          return s.y + 0.04;
        }
      }
      return null;
    });

    // Marcadores discretos no minimapa e no mapa grande
    HOOKS.map.push((g, X, Z) => {
      g.save();
      g.font = '13px sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (const s of this.shops) {
        const px = X(s.x), pz = Z(s.z);
        g.fillStyle = LOJAS_ORLA518.neonTheme ? 'rgba(14,18,36,.88)' : 'rgba(255,255,255,.9)';
        g.beginPath(); g.arc(px, pz, 8.5, 0, Math.PI * 2); g.fill();
        g.strokeStyle = s.neon; g.lineWidth = 1.6; g.stroke();
        g.fillText(s.icon, px, pz + 0.5);
      }
      g.restore();
    });
    try { G.ui && G.ui.refreshMap && G.ui.refreshMap(); } catch (e) { }

    this._buildUI();
    window.__LOJAS_ORLA518 = this;
  }

  w(s, lx, lz) {
    const c = Math.cos(s.th), sn = Math.sin(s.th);
    return [s.x + lx * c + lz * sn, s.z - lx * sn + lz * c];
  }
  l(s, x, z) {
    const dx = x - s.x, dz = z - s.z, c = Math.cos(s.th), sn = Math.sin(s.th);
    return [dx * c - dz * sn, dx * sn + dz * c];
  }
  inside(s, x, z) {
    const [a, b] = this.l(s, x, z);
    return Math.abs(a) < s.W / 2 - 0.25 && Math.abs(b) < s.D / 2 - 0.25;
  }
  _vida() { const n = this.G.nov; return n && n.get && n.get('vida'); }
  _toast(txt, ms = 2500) { this.G.ui && this.G.ui.toast && this.G.ui.toast(txt, ms); }

  _buildUI() {
    const card = this.card = el('div');
    card.id = 'lojaOrla518Card';
    card.hidden = true;
    Object.assign(card.style, {
      position: 'fixed', left: '50%', bottom: 'calc(env(safe-area-inset-bottom, 0px) + 58px)',
      transform: 'translateX(-50%)', zIndex: '18',
      background: LOJAS_ORLA518.neonTheme ? 'rgba(12,15,32,.92)' : 'rgba(20,24,38,.90)',
      color: '#fff', padding: '8px 12px', borderRadius: '14px',
      font: '600 13px system-ui,sans-serif', textAlign: 'center',
      pointerEvents: 'auto', maxWidth: 'min(90vw, 400px)',
      border: '1px solid rgba(255,255,255,.22)', boxShadow: '0 6px 20px rgba(0,0,0,.35)',
    });
    (document.getElementById('hud') || document.body).appendChild(card);
    card.addEventListener('pointerdown', (e) => e.stopPropagation());
    card.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      e.stopPropagation();
      const idx = Number(b.dataset.i);
      if (!Number.isNaN(idx)) this.buy(idx);
    });
  }

  _renderCard(s) {
    const chatter = s.chatter[this._chatterIdx % s.chatter.length];
    const key = s.id + '|' + this._chatterIdx;
    if (this._cardKey === key && !this.card.hidden) return;
    this._cardKey = key;
    this.card.textContent = '';
    const title = el('div', s.icon + ' ' + s.name);
    Object.assign(title.style, { fontSize: '14px', fontWeight: '800', color: s.neon, marginBottom: '2px' });
    const talk = el('div', '💬 "' + chatter + '"');
    Object.assign(talk.style, { fontSize: '11.5px', opacity: '0.9', marginBottom: '6px' });
    const row = el('div');
    Object.assign(row.style, { display: 'flex', gap: '5px', flexWrap: 'wrap', justifyContent: 'center' });
    s.items.forEach((it, idx) => {
      const label = it[0] + ' (' + (it[1] === 0 ? 'Grátis' : LOJAS_ORLA518.money + it[1]) + ')';
      const btn = el('button', label);
      btn.type = 'button';
      btn.dataset.i = String(idx);
      Object.assign(btn.style, {
        background: idx === 0 ? s.neon : 'rgba(255,255,255,.14)',
        color: idx === 0 ? '#111827' : '#fff',
        border: '1px solid rgba(255,255,255,.22)', borderRadius: '9px',
        padding: '5px 8px', font: '700 11.5px system-ui,sans-serif', cursor: 'pointer',
      });
      row.appendChild(btn);
    });
    this.card.appendChild(title);
    this.card.appendChild(talk);
    this.card.appendChild(row);
    this.card.hidden = false;
  }

  buy(i = 0) {
    const s = this.here;
    if (!s) return false;
    const it = s.items[i] || s.items[0];
    if (!it) return false;
    const [name, price, , en] = it;
    const V = this._vida();
    if (price > 0) {
      if (!V || !V.add || !V.add(-price, 'lojaOrla518')) {
        this._toast(s.icon + ' ' + name + ' custa ' + LOJAS_ORLA518.money + price + ' — experimente a opção grátis ou pegue moedas!');
        return false;
      }
    }
    if (V && V.eat) V.eat(en || 35);
    this.eatCount++;
    this.lastEat = { shop: s.id, item: name, energy: V && V.st ? V.st.e : 100 };
    this._toast(s.icon + ' ' + name + ' servido! Energia 100% ⚡');
    return true;
  }

  act() {
    if (this.here) return this.buy(0);
    return false;
  }

  // ---------------------------------------------------------------- construção 3D completa (sob demanda)
  build(s) {
    if (s.built) return;
    s.built = true;
    const dark = !!LOJAS_ORLA518.neonTheme;
    const g = s.g = new THREE.Group();
    g.position.set(s.x, s.y, s.z);
    g.rotation.y = s.th;
    this.g.add(g);
    const own = s.own;
    const hw = s.W / 2, hd = s.D / 2, H = s.H, T = 0.34;
    const std = (o) => { const m = new THREE.MeshStandardMaterial(o); own.push(m); return m; };
    const bas = (o) => { const m = new THREE.MeshBasicMaterial(Object.assign({ toneMapped: false }, o)); own.push(m); return m; };

    const wallM = std({ color: s.wall, roughness: 0.78 });
    const facM = std({ color: s.facade, roughness: 0.65 });
    const trimM = std({ color: s.trim, roughness: 0.45, metalness: 0.25 });
    const woodM = std({ color: dark ? 0x2c283d : 0x9c6e44, roughness: 0.68 });
    const deckM = std({ color: dark ? 0x22293e : 0xc49c6e, roughness: 0.82 });
    const counterM = std({ color: dark ? 0x1b2538 : 0xf4ece0, roughness: 0.42 });
    const seatM = std({ color: s.trim, roughness: 0.55 });
    const glassM = std({ color: dark ? 0x8beeff : 0xdff6ff, transparent: true, opacity: 0.28, roughness: 0.12, metalness: 0.2, depthWrite: false });
    const neonM = bas({ color: new THREE.Color(s.neon) });
    const plantPotM = std({ color: dark ? 0x2a2f46 : 0xc76d44, roughness: 0.72 });
    const leafM = std({ color: dark ? 0x1fd198 : 0x2e8b57, roughness: 0.7 });
    const plateM = std({ color: 0xffffff, roughness: 0.35 });
    const lampM = bas({ color: new THREE.Color(s.light) });

    const B = makeBatch(own);

    // 1. Base de deck nivelado ligando o calçadão (lz = +11.5) até a loja (evita flutuar no declive da areia)
    B.add(deckM, 0, -0.35, 3.0, s.W + 0.8, 0.74, s.D + 6.4);
    B.add(trimM, 0, 0.03, hd + 0.85, 3.2, 0.03, 1.3); // tapete de entrada na porta aberta

    // 2. Paredes com vitrines panorâmicas (frente para o calçadão + fundos com vista para o mar!)
    // Laterais esquerda e direita (com molduras)
    B.add(wallM, -hw + T / 2, H / 2, 0, T, H, s.D);
    B.add(wallM, hw - T / 2, H / 2, 0, T, H, s.D);
    // Parede dos fundos (mureta baixa + topo + colunas + vidro panorâmico vista mar)
    B.add(wallM, 0, 0.5, -hd + T / 2, s.W, 1.0, T);
    B.add(wallM, 0, H - 0.5, -hd + T / 2, s.W, 1.0, T);
    B.add(wallM, -hw + 1.0, H / 2, -hd + T / 2, 2.0, H, T);
    B.add(wallM, hw - 1.0, H / 2, -hd + T / 2, 2.0, H, T);
    B.add(glassM, 0, 2.4, -hd + T / 2, s.W - 4.0, 2.8, 0.06);

    // Fachada frontal (porta central ampla aberta de 2.9m, vitrines transparentes dos dois lados)
    const sideW = hw - DOOR_HW;
    for (const dir of [-1, 1]) {
      const cx = dir * (DOOR_HW + sideW / 2);
      B.add(facM, cx, 0.45, hd - T / 2, sideW, 0.9, T);             // mureta vitrine
      B.add(facM, cx, H - 0.6, hd - T / 2, sideW, 1.2, T);           // testeira superior
      B.add(facM, dir * (hw - 0.45), H / 2, hd - T / 2, 0.9, H, T);  // pilar externo
      B.add(trimM, dir * (DOOR_HW + 0.12), 1.8, hd - T / 2, 0.24, 3.6, T + 0.1); // batente da porta aberta
      B.add(glassM, cx, 2.25, hd - T / 2, sideW - 1.2, 2.7, 0.06);   // vitrine frontal
    }
    B.add(facM, 0, 3.95, hd - T / 2, DOOR_HW * 2 + 0.4, 1.7, T);     // verga sobre a porta (vão livre de 3.1m altura!)
    // Moldura neon na fachada e porta
    B.add(neonM, 0, H + 0.05, hd + 0.06, s.W + 0.2, 0.1, 0.1);
    B.add(neonM, 0, 3.14, hd + 0.05, DOOR_HW * 2 + 0.2, 0.08, 0.08);
    // Dois vasos decorativos baixos flanqueando a entrada (fora do vão da porta)
    for (const dir of [-1, 1]) {
      B.add(plantPotM, dir * 2.1, 0.35, hd + 0.65, 0.52, 0.7, 0.52);
      B.add(leafM, dir * 2.1, 0.98, hd + 0.65, 0.72, 0.68, 0.72);
    }

    // 3. Interior mobiliado: balcão, vitrine de comidas/bebidas, 4 mesas com 8 cadeiras, pratos, plantas, quadros e pendentes
    let furn = 0;
    // Balcão de atendimento + tampo + vitrine de vidro com comidas coloridas
    B.add(counterM, 0, 0.54, -hd + 2.3, 6.0, 1.08, 0.85); furn++;
    B.add(woodM, 0, 1.1, -hd + 2.3, 6.2, 0.08, 0.98);
    B.add(glassM, 1.35, 1.48, -hd + 2.32, 2.6, 0.68, 0.72); furn++; // vitrine de doces/gelatos/frutas
    for (let k = 0; k < 6; k++) {
      const fm = std({ color: FOOD_COLS[(k + s.idx) % FOOD_COLS.length], roughness: 0.45 });
      B.add(fm, 0.35 + k * 0.4, 1.26, -hd + 2.32, 0.26, 0.18, 0.36); furn++;
    }
    // Máquina de café / liquidificador / equipamento no balcão esquerdo
    B.add(trimM, -1.9, 1.4, -hd + 2.25, 0.75, 0.54, 0.55); furn++;
    B.add(plateM, -0.8, 1.24, -hd + 2.3, 0.38, 0.22, 0.38);

    // 4 Mesas de jantar (2 à esquerda, 2 à direita) + 8 cadeiras + pratos, copos e comidas!
    const tableSpots = [[-5.0, -1.2], [-5.0, 2.3], [5.0, -1.2], [5.0, 2.3]];
    for (let ti = 0; ti < tableSpots.length; ti++) {
      const [tx, tz] = tableSpots[ti];
      // Tampo + pé central da mesa
      B.add(woodM, tx, 0.76, tz, 1.35, 0.08, 1.1);
      B.add(trimM, tx, 0.38, tz, 0.14, 0.76, 0.14);
      B.add(trimM, tx, 0.04, tz, 0.65, 0.06, 0.65);
      furn++;
      // 2 cadeiras (uma de frente para a outra no eixo Z)
      for (const sd of [-1, 1]) {
        const cz = tz + sd * 0.92;
        B.add(seatM, tx, 0.46, cz, 0.52, 0.07, 0.5);
        B.add(seatM, tx, 0.76, cz + sd * 0.22, 0.52, 0.56, 0.07);
        for (const lx of [-0.2, 0.2]) for (const lz of [-0.18, 0.18]) {
          B.add(woodM, tx + lx, 0.23, cz + lz, 0.06, 0.46, 0.06);
        }
        furn++;
        // Prato + comida + copo sobre a mesa na frente de cada cliente
        B.add(plateM, tx - 0.12 * sd, 0.82, tz + sd * 0.32, 0.28, 0.03, 0.28);
        const mealM = std({ color: FOOD_COLS[(ti * 2 + (sd > 0 ? 1 : 0) + s.idx) % FOOD_COLS.length], roughness: 0.5 });
        B.add(mealM, tx - 0.12 * sd, 0.87, tz + sd * 0.32, 0.18, 0.08, 0.18);
        B.add(glassM, tx + 0.24 * sd, 0.89, tz + sd * 0.28, 0.1, 0.16, 0.1);
      }
    }

    // Plantas tropicais internas nos 4 cantos + quadros decorativos nas paredes laterais
    for (const [px, pz] of [[-hw + 1.0, -hd + 1.0], [hw - 1.0, -hd + 1.0], [-hw + 1.0, hd - 1.1], [hw - 1.0, hd - 1.1]]) {
      B.add(plantPotM, px, 0.36, pz, 0.56, 0.72, 0.56);
      B.add(leafM, px, 1.12, pz, 0.86, 0.92, 0.86);
      furn++;
    }
    for (const dir of [-1, 1]) {
      for (const pz of [-1.8, 1.6]) {
        const artM = std({ color: FOOD_COLS[(Math.abs(Math.round(pz)) + s.idx + (dir > 0 ? 2 : 0)) % FOOD_COLS.length], roughness: 0.55 });
        B.add(trimM, dir * (hw - T - 0.05), 2.35, pz, 0.06, 1.15, 1.55);
        B.add(artM, dir * (hw - T - 0.09), 2.35, pz, 0.04, 0.92, 1.32);
        furn++;
      }
    }

    // Luminárias pendentes (4 luminárias penduradas no teto)
    for (const [lx, lz] of [[-4.8, 0.5], [4.8, 0.5], [-1.8, -hd + 2.3], [1.8, -hd + 2.3]]) {
      B.add(trimM, lx, 3.95, lz, 0.05, 1.1, 0.05);
      B.add(trimM, lx, 3.38, lz, 0.44, 0.14, 0.44);
      B.add(lampM, lx, 3.28, lz, 0.3, 0.1, 0.3);
      furn++;
    }

    B.flush(g);
    s.furnitureCount = furn;

    // 4. Piso temático, teto removível, toldo listrado, letreiro luminoso e cardápio na parede
    const flTex = floorTex(s.floor[0], s.floor[1], s.kind === 'gelato' || s.kind === 'bistro'); own.push(flTex);
    const flMat = std({ map: flTex, roughness: 0.52 });
    const flGeo = new THREE.PlaneGeometry(s.W - T * 2, s.D - T * 2).rotateX(-Math.PI / 2); own.push(flGeo);
    const flMesh = new THREE.Mesh(flGeo, flMat); flMesh.position.set(0, 0.04, 0); flMesh.receiveShadow = true; g.add(flMesh);

    const roofGeo = new THREE.BoxGeometry(s.W + 0.5, 0.28, s.D + 0.5); own.push(roofGeo);
    const roofMat = std({ color: dark ? 0x161c30 : 0xd6cfc2, roughness: 0.85 });
    const roof = s.roof = new THREE.Mesh(roofGeo, roofMat); roof.position.set(0, H + 0.14, 0); g.add(roof);

    const awTex = awningTex(s.aw[0], s.aw[1]); own.push(awTex);
    const awMat = std({ map: awTex, roughness: 0.72 });
    const awGeo = new THREE.BoxGeometry(s.W - 0.6, 0.08, 1.9); own.push(awGeo);
    const awn = new THREE.Mesh(awGeo, awMat); awn.position.set(0, 3.55, hd + 0.9); awn.rotation.x = 0.22; g.add(awn);

    const sTex = signTex(s.name, s.sub, s.neon, dark); own.push(sTex);
    const sMat = bas({ map: sTex });
    const sGeo = new THREE.PlaneGeometry(8.8, 2.2); own.push(sGeo);
    const sign = new THREE.Mesh(sGeo, sMat); sign.position.set(0, H + 0.75, hd + 0.14); g.add(sign);

    const mTex = menuTex(s, dark); own.push(mTex);
    const mMat = bas({ map: mTex });
    const mGeo = new THREE.PlaneGeometry(2.6, 1.6); own.push(mGeo);
    const menuBoard = new THREE.Mesh(mGeo, mMat); menuBoard.position.set(0, 2.55, -hd + 0.45); g.add(menuBoard);

    // Luz interna suave (só liga quando o jogador está perto)
    const pl = s.lightObj = new THREE.PointLight(s.light, 1.15, 18);
    pl.position.set(0, 3.5, 0);
    pl.visible = false;
    g.add(pl);

    // 5. NPCs animados dentro da loja: 1 atendente atrás do balcão + 4 clientes sentados comendo e interagindo!
    const P = partGeos();
    const npcMat = bodyMat(0.75); own.push(npcMat);
    const npcList = s.npcs = [
      { role: 'staff', x: 0, z: -hd + 1.1, h: 0, ph: s.idx * 0.9, seated: false },
      { role: 'eat', x: -5.0, z: -1.2 - 0.92, h: 0, ph: 0.4 + s.idx, seated: true },
      { role: 'eat', x: -5.0, z: -1.2 + 0.92, h: Math.PI, ph: 2.1 + s.idx, seated: true },
      { role: 'eat', x: 5.0, z: 2.3 - 0.92, h: 0, ph: 1.3 + s.idx, seated: true },
      { role: 'eat', x: 5.0, z: 2.3 + 0.92, h: Math.PI, ph: 3.5 + s.idx, seated: true },
    ];
    const n = npcList.length;
    const mk = (geo, c) => {
      const im = new THREE.InstancedMesh(geo, npcMat, c);
      im.frustumCulled = false;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      g.add(im);
      return im;
    };
    const crew = s.crew = {
      torso: mk(P.torso, n), head: mk(P.head, n), hair: mk(P.hair, n),
      legs: mk(P.leg, n * 2), arms: mk(P.arm, n * 2),
      cupGeo: new THREE.CylinderGeometry(0.045, 0.038, 0.12, 6),
      cupMat: std({ color: s.trim, roughness: 0.4 }),
    };
    own.push(crew.cupGeo);
    crew.cups = new THREE.InstancedMesh(crew.cupGeo, crew.cupMat, n);
    crew.cups.frustumCulled = false;
    crew.cups.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    g.add(crew.cups);

    const col = new THREE.Color();
    npcList.forEach((f, i) => {
      const skin = SKIN[(i + s.idx * 2) % SKIN.length];
      const hair = HAIR[(i * 2 + s.idx) % HAIR.length];
      const shirt = f.role === 'staff' ? s.trim : SHIRT[(i + s.idx) % SHIRT.length];
      const pants = PANTS[(i + s.idx) % PANTS.length];
      crew.torso.setColorAt(i, col.setHex(shirt).clone());
      crew.head.setColorAt(i, col.setHex(skin).clone());
      crew.hair.setColorAt(i, col.setHex(hair).clone());
      crew.legs.setColorAt(i * 2, col.setHex(pants).clone());
      crew.legs.setColorAt(i * 2 + 1, col.setHex(pants).clone());
      crew.arms.setColorAt(i * 2, col.setHex(skin).clone());
      crew.arms.setColorAt(i * 2 + 1, col.setHex(skin).clone());
    });
    for (const im of [crew.torso, crew.head, crew.hair, crew.legs, crew.arms]) {
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
    }
    this._poseShop(s, 0);
  }

  _poseShop(s, t) {
    const crew = s.crew;
    if (!crew) return;
    const m4 = this._m4, bm = this._bm, q = this._q, e = this._e, p = this._p, sc = this._sc;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    s.npcs.forEach((f, i) => {
      let yOff = 0, legL = 0, legR = 0, armL = 0, armR = 0, headYaw = 0, headPitch = 0;
      if (f.role === 'staff') {
        // Atendente acena e interage atrás do balcão
        yOff = 0.02 * Math.sin(t * 2.0 + f.ph);
        armR = -1.9 + 0.42 * Math.sin(t * 3.4 + f.ph);
        armL = -0.35 + 0.12 * Math.sin(t * 1.8 + f.ph);
        headYaw = 0.25 * Math.sin(t * 1.3 + f.ph);
      } else {
        // Cliente sentado comendo/bebendo e conversando com quem está na frente!
        yOff = -0.38;
        legL = -1.42;
        legR = -1.42;
        // Ciclo natural de levar comida/bebida à boca -> mastigar -> pousar na mesa
        const cyc = (t * 1.15 + f.ph) % (Math.PI * 2);
        const lift = Math.pow(0.5 + 0.5 * Math.sin(cyc), 1.6);
        armR = -0.55 - lift * 1.18; // de -0.55 (mesa) até -1.73 (boca)
        armL = -0.45 - 0.28 * Math.sin(t * 2.1 + f.ph); // gesticulando enquanto conversa
        headYaw = 0.18 * Math.sin(t * 1.4 + f.ph);
        headPitch = 0.08 * Math.sin(t * 3.6 + f.ph);
        f.lastArmR = armR;
      }
      e.set(0, f.h, 0, 'YXZ'); q.setFromEuler(e);
      p.set(f.x, 0.04 + yOff, f.z);
      bm.compose(p, q, sc);
      crew.torso.setMatrixAt(i, bm);

      // Cabeça + cabelo com leve balanço de conversa
      e.set(headPitch, headYaw, 0, 'YXZ'); q.setFromEuler(e);
      m4.compose(new THREE.Vector3(0, 0, 0), q, sc).premultiply(bm);
      crew.head.setMatrixAt(i, m4);
      crew.hair.setMatrixAt(i, m4);

      for (const [k, sx, ang] of [[0, -0.1, legL], [1, 0.1, legR]]) {
        m4.makeRotationX(ang).setPosition(sx, 0.93, 0);
        crew.legs.setMatrixAt(i * 2 + k, m4.premultiply(bm));
      }
      for (const [k, sx, ang] of [[0, -0.27, armL], [1, 0.27, armR]]) {
        m4.makeRotationX(ang).setPosition(sx, 1.49, 0);
        crew.arms.setMatrixAt(i * 2 + k, m4.premultiply(bm));
      }
      if (f.role === 'eat') {
        // Copo/talher acompanhando a mão direita até a boca
        const hand = new THREE.Vector3(0.27, 1.49 - 0.56 * Math.cos(armR), -0.56 * Math.sin(armR)).applyMatrix4(bm);
        m4.makeTranslation(hand.x, hand.y, hand.z);
        crew.cups.setMatrixAt(i, m4);
      } else {
        crew.cups.setMatrixAt(i, zero);
      }
    });
    for (const im of [crew.torso, crew.head, crew.hair, crew.legs, crew.arms, crew.cups]) {
      im.instanceMatrix.needsUpdate = true;
    }
  }

  // Impede carros/veículos de entrarem pela porta aberta das lojas
  _keepCarsOut() {
    const G = this.G;
    const vehs = [];
    if (G.player && G.player.vehicle) vehs.push(G.player.vehicle);
    if (Array.isArray(G.vehicles)) {
      for (const v of G.vehicles) if (v && v !== (G.player && G.player.vehicle)) vehs.push(v);
    }
    for (const v of vehs) {
      if (v.x < 318 || v.x > 346) continue;
      for (const s of this.shops) {
        if (Math.abs(v.z - s.z) > s.W / 2 + 3) continue;
        const [lx, lz] = this.l(s, v.x, v.z);
        if (Math.abs(lx) < s.W / 2 + 1.1 && lz > -s.D / 2 - 1.2 && lz < s.D / 2 + 1.7) {
          const [wx, wz] = this.w(s, lx, s.D / 2 + 1.85);
          v.x = wx; v.z = wz;
          if (typeof v.speed === 'number') v.speed *= -0.15;
        }
      }
    }
  }

  update(dt, t, camera) {
    const G = this.G;
    if (!G.started) return;
    this._t += dt;
    this._chatterT += dt;
    if (this._chatterT > 4.2) { this._chatterT = 0; this._chatterIdx++; }

    this._keepCarsOut();

    const p = G.player;
    const cx = camera ? camera.position.x : (p ? p.x : 0);
    const cz = camera ? camera.position.z : (p ? p.z : 0);

    // Construção gradual (1 loja por frame quando próxima da câmera/jogador)
    for (const s of this.shops) {
      if (!s.built) {
        const dCam = Math.hypot(cx - s.x, cz - s.z);
        const dPl = p ? Math.hypot(p.x - s.x, p.z - s.z) : 9999;
        if (Math.min(dCam, dPl) < 185 && (!G._tryBuild || G._tryBuild())) {
          this.build(s);
        }
      }
      if (!s.built) continue;
      const dCam = Math.hypot(cx - s.x, cz - s.z);
      if (s.lightObj) s.lightObj.visible = dCam < 26;
      if (dCam < 75) this._poseShop(s, this._t);
    }

    // Detectar se o jogador entrou andando livremente em alguma loja
    let cur = null;
    if (p && !p.vehicle) {
      for (const s of this.shops) {
        if (this.inside(s, p.x, p.z)) { cur = s; break; }
      }
    }
    if (cur !== this.here) {
      if (this.here && this.here.roof) this.here.roof.visible = true;
      this.here = cur;
      if (cur) {
        if (!cur.built) this.build(cur);
        if (cur.roof) cur.roof.visible = false; // teto transparente para a câmera ver todo o interior
        this._toast(cur.icon + ' ' + cur.hi[0], 2600);
      } else {
        this.card.hidden = true;
        this._cardKey = '';
      }
    }
    if (this.here) {
      if (this.here.roof) this.here.roof.visible = false;
      this._renderCard(this.here);
    }
  }

  info() {
    return {
      total: this.shops.length,
      built: this.shops.filter(s => s.built).length,
      here: this.here ? this.here.id : null,
      eatCount: this.eatCount,
      lastEat: this.lastEat,
      shops: this.shops.map(s => ({
        id: s.id, name: s.name, x: s.x, z: s.z, y: +s.y.toFixed(2),
        doorX: +s.doorX.toFixed(2), doorZ: +s.doorZ.toFixed(2),
        outsideX: +s.outsideX.toFixed(2), outsideZ: +s.outsideZ.toFixed(2),
        built: s.built, furniture: s.furnitureCount,
        npcs: s.npcs.length,
        eatingArmR: s.npcs[1] ? +(s.npcs[1].lastArmR || 0).toFixed(3) : null,
      })),
    };
  }
}
