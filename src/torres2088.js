// torres2088.js — Expansão Arquitetônica 2088: Plataforma Oceânica sobre o Mar + 8 Arranha-Céus Futurísticos Únicos
// Cada torre tem design ondulado exclusivo vidraçado com neon, antena comprida, saguão de luxo com ouro e esculturas,
// elevador panorâmico 360°, cobertura ampla mobiliada em 3D detalhado e heliponto com helicóptero de luxo de 6 hélices
// com controles fáceis e manobras radicais (Turbo, Barrel Roll 360°, Loop 360°, Giro 180°).
// 100% DOM API (zero innerHTML, zero eval/Function), lazy-load via t483.js.
import * as THREE from 'three';
import { BOXES, HOOKS, LANDMARKS, WATER_Y, addBox, groundY, surfaceY } from './world.js';
import { canvasTex, clamp, lerp } from './util.js';

export const PLATFORM_2088 = {
  x0: -545,
  x1: -135,
  z0: -948,
  z1: -712,
  y: 0.08,
  deckBottomY: -2.8,
  seabedY: -8.5,
};

export const TOWERS_2088 = [
  {
    id: 'aether',
    index: 0,
    name: 'Torre Aether 2088',
    style: 'helix',
    x: -476, z: -776,
    baseR: 22.5,
    lobbyH: 15.5,
    penthouseY: 468, penthouseH: 15.5, penthouseR: 23.0,
    helipadY: 492, helipadR: 19.5,
    spireH: 80,
    glassColor: 0x0b2545,
    neonA: 0x00f0ff, neonB: 0x38bdf8,
    accentHex: '#00f0ff',
    heliBody: 0x101828, heliTrim: 0xffd166,
  },
  {
    id: 'solaris',
    index: 1,
    name: 'Torre Solaris Wave',
    style: 'tripleWave',
    x: -398, z: -782,
    baseR: 23.0,
    lobbyH: 16.0,
    penthouseY: 544, penthouseH: 16.0, penthouseR: 23.5,
    helipadY: 568, helipadR: 20.0,
    spireH: 90,
    glassColor: 0x1c2541,
    neonA: 0xffd166, neonB: 0x00f0ff,
    accentHex: '#ffd166',
    heliBody: 0x1a1625, heliTrim: 0xffd166,
  },
  {
    id: 'lotus',
    index: 2,
    name: 'Torre Lótus Prisma',
    style: 'lotus',
    x: -320, z: -776,
    baseR: 22.5,
    lobbyH: 15.5,
    penthouseY: 492, penthouseH: 15.5, penthouseR: 23.0,
    helipadY: 516, helipadR: 19.5,
    spireH: 78,
    glassColor: 0x1f1438,
    neonA: 0xff3fa8, neonB: 0xffd166,
    accentHex: '#ff3fa8',
    heliBody: 0x22122d, heliTrim: 0xffd166,
  },
  {
    id: 'omega',
    index: 3,
    name: 'Torre Ampulheta Ômega',
    style: 'hourglass',
    x: -242, z: -782,
    baseR: 22.5,
    lobbyH: 15.5,
    penthouseY: 518, penthouseH: 15.5, penthouseR: 23.0,
    helipadY: 542, helipadR: 19.5,
    spireH: 84,
    glassColor: 0x0a2e36,
    neonA: 0x22ffca, neonB: 0x00e5ff,
    accentHex: '#22ffca',
    heliBody: 0x0d2229, heliTrim: 0xffd166,
  },
  {
    id: 'lunar',
    index: 4,
    name: 'Torre Crescente Lunar',
    style: 'crescent',
    x: -446, z: -862,
    baseR: 22.0,
    lobbyH: 15.5,
    penthouseY: 446, penthouseH: 15.5, penthouseR: 22.5,
    helipadY: 470, helipadR: 19.0,
    spireH: 78,
    glassColor: 0x16143a,
    neonA: 0xb84dff, neonB: 0x00f0ff,
    accentHex: '#b84dff',
    heliBody: 0x181330, heliTrim: 0xffd166,
  },
  {
    id: 'quantica',
    index: 5,
    name: 'Torre Gota Quântica',
    style: 'teardrop',
    x: -366, z: -868,
    baseR: 23.0,
    lobbyH: 16.0,
    penthouseY: 560, penthouseH: 16.0, penthouseR: 23.5,
    helipadY: 584, helipadR: 20.0,
    spireH: 92,
    glassColor: 0x141b2d,
    neonA: 0xff9f1c, neonB: 0xff2e97,
    accentHex: '#ff9f1c',
    heliBody: 0x191820, heliTrim: 0xffd166,
  },
  {
    id: 'marina',
    index: 6,
    name: 'Torre Onda Marina',
    style: 'waveBalcony',
    x: -286, z: -862,
    baseR: 22.5,
    lobbyH: 15.5,
    penthouseY: 482, penthouseH: 15.5, penthouseR: 23.0,
    helipadY: 506, helipadR: 19.5,
    spireH: 76,
    glassColor: 0x0b2b4a,
    neonA: 0x00f5d4, neonB: 0x3b82f6,
    accentHex: '#00f5d4',
    heliBody: 0x0d1f33, heliTrim: 0xffd166,
  },
  {
    id: 'diamante',
    index: 7,
    name: 'Torre Obelisco Diamante',
    style: 'diamond',
    x: -206, z: -866,
    baseR: 22.5,
    lobbyH: 15.5,
    penthouseY: 530, penthouseH: 15.5, penthouseR: 23.0,
    helipadY: 554, helipadR: 19.5,
    spireH: 88,
    glassColor: 0x142433,
    neonA: 0x7cff6b, neonB: 0x00f0ff,
    accentHex: '#7cff6b',
    heliBody: 0x16222c, heliTrim: 0xffd166,
  },
];

function makeEl(tag, cls, txt) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (txt != null) el.textContent = txt;
  return el;
}

// Perfil radial exclusivo para cada um dos 8 estilos arquitetônicos futurísticos (sem repetição)
function towerRadius(style, t, ang, baseR) {
  switch (style) {
    case 'helix': {
      const tw = ang + t * Math.PI * 1.25;
      const ell = 1.0 + 0.16 * Math.cos(2 * tw);
      const wave = 1.0 + 0.08 * Math.sin(t * Math.PI * 3.0) - 0.12 * t;
      return baseR * ell * wave;
    }
    case 'tripleWave': {
      const w = 1.0 + 0.16 * Math.sin(t * Math.PI * 3.0) + 0.06 * Math.cos(t * Math.PI * 6.0);
      const flute = 1.0 + 0.05 * Math.cos(8 * ang + t * 2.4);
      return baseR * w * flute * (1.0 - 0.06 * t);
    }
    case 'lotus': {
      const petal = 1.0 + 0.13 * Math.cos(6 * ang + t * Math.PI * 0.85);
      const bloom = 0.92 + 0.18 * Math.sin(t * Math.PI * 1.35) + 0.07 * Math.cos(t * Math.PI * 3.0);
      return baseR * petal * bloom;
    }
    case 'hourglass': {
      const pinch = 1.05 - 0.26 * Math.sin(t * Math.PI) + 0.07 * Math.sin(t * Math.PI * 3.0);
      const oval = 1.0 + 0.09 * Math.cos(4 * ang + t * 1.8);
      return baseR * pinch * oval;
    }
    case 'crescent': {
      const tri = 1.0 + 0.15 * Math.cos(3 * ang + t * Math.PI * 1.5);
      const swell = 0.96 + 0.12 * Math.sin(t * Math.PI * 2.4) - 0.08 * t;
      return baseR * tri * swell;
    }
    case 'teardrop': {
      const bulb = 1.12 * Math.pow(1.0 - 0.28 * t, 0.72) + 0.10 * Math.sin(t * Math.PI * 4.0);
      const soft = 1.0 + 0.07 * Math.cos(5 * ang - t * 2.2);
      return baseR * bulb * soft;
    }
    case 'waveBalcony': {
      const quad = 1.0 + 0.12 * Math.cos(4 * ang + t * Math.PI * 1.1);
      const tier = 1.0 + 0.11 * Math.sin(t * Math.PI * 5.0) - 0.07 * t;
      return baseR * quad * tier;
    }
    case 'diamond':
    default: {
      const dia = 1.0 + 0.10 * Math.cos(8 * ang + t * Math.PI * 1.0);
      const ob = 1.04 - 0.14 * t + 0.09 * Math.sin(t * Math.PI * 2.5);
      return baseR * dia * ob;
    }
  }
}

function towerCenterOffset(style, t) {
  if (style === 'crescent') return { dx: Math.sin(t * Math.PI * 1.5) * 3.2, dz: Math.cos(t * Math.PI * 1.2) * 1.8 };
  if (style === 'tripleWave') return { dx: Math.sin(t * Math.PI * 2.0) * 1.8, dz: 0 };
  if (style === 'waveBalcony') return { dx: 0, dz: Math.sin(t * Math.PI * 2.0) * 2.1 };
  return { dx: 0, dz: 0 };
}

function createSharedMaterials() {
  // Fachada cortina de vidro realista (1024x2048): vidro fumê safira/obsidiana dominante com reflexos de céu
  // noturno e da cidade, montantes finos champagne-gold/cromo escuro, lajes de andar, e janelas de interiores de
  // luxo acesas de forma variada (âmbar quente, ciano frio), com cortinas, persianas e silhuetas de móveis.
  // A maioria dos painéis é vidro escuro refletivo (não mosaico de cores), como um arranha-céu de luxo real.
  const FW = 512, FH = 1024, COLS = 14, ROWS = 40;
  const cw = FW / COLS, ch = FH / ROWS;
  const hash = (a, b, k) => { const v = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
  const texCache = new Map();
  const buildFacade = (seed) => {
    if (texCache.has(seed)) return texCache.get(seed);
    const mk = (kind) => {
      const c = document.createElement('canvas'); c.width = FW; c.height = FH;
      const g = c.getContext('2d');
      const isColor = kind === 'color', isEmis = kind === 'emis', isRough = kind === 'rough';
      if (isColor) { g.fillStyle = '#8f7a4a'; g.fillRect(0, 0, FW, FH); }
      else if (isEmis) { g.fillStyle = '#000000'; g.fillRect(0, 0, FW, FH); }
      else if (isRough) { g.fillStyle = '#5c5c5c'; g.fillRect(0, 0, FW, FH); }
      else { g.fillStyle = '#f0f0f0'; g.fillRect(0, 0, FW, FH); }
      for (let ry = 0; ry < ROWS; ry++) {
        const floorMood = hash(ry, seed, 1);
        const floorDark = floorMood < 0.18;
        const floorBright = floorMood > 0.86;
        const floorWarm = hash(ry, seed, 9) < 0.66;
        for (let cx = 0; cx < COLS; cx++) {
          const x0 = cx * cw, y0 = ry * ch;
          const gx = x0 + 3, gy = y0 + 5, gw = cw - 6, gh = ch - 8;
          const lit = hash(cx, ry, seed + 2);
          let litChance = floorDark ? 0.06 : floorBright ? 0.8 : 0.34;
          const block = hash(Math.floor(cx / 2), Math.floor(ry / 3), seed + 11);
          if (block < 0.25) litChance *= 0.35; else if (block > 0.8) litChance = Math.min(0.92, litChance + 0.3);
          const on = lit < litChance;
          const warm = hash(cx, ry, seed + 3) < 0.5 ? floorWarm : !floorWarm;
          const curt = hash(cx, ry, seed + 5);
          const msel = hash(cx, ry, seed + 6);
          const blinds = hash(cx, ry, seed + 12);
          if (isColor) {
            const grd = g.createLinearGradient(0, gy, 0, gy + gh);
            const ts = hash(cx, ry, seed + 4);
            grd.addColorStop(0, ts < 0.5 ? '#2b4468' : '#31496e');
            grd.addColorStop(0.35, '#15243f');
            grd.addColorStop(0.8, '#0a1224');
            grd.addColorStop(1, '#111c32');
            g.fillStyle = grd; g.fillRect(gx, gy, gw, gh);
            g.save(); g.beginPath(); g.rect(gx, gy, gw, gh); g.clip();
            const dg = g.createLinearGradient(gx, gy + gh, gx + gw, gy);
            dg.addColorStop(0, 'rgba(255,255,255,0)');
            dg.addColorStop(0.45, 'rgba(170,205,255,0.09)');
            dg.addColorStop(0.55, 'rgba(255,210,170,0.10)');
            dg.addColorStop(1, 'rgba(255,255,255,0)');
            g.fillStyle = dg; g.fillRect(gx, gy, gw, gh);
            if (on) {
              const ig = g.createLinearGradient(0, gy, 0, gy + gh);
              if (warm) { ig.addColorStop(0, '#ffdca0'); ig.addColorStop(0.5, '#e9a955'); ig.addColorStop(1, '#a8672a'); }
              else { ig.addColorStop(0, '#c9f3fb'); ig.addColorStop(0.5, '#7cc8dc'); ig.addColorStop(1, '#2f7896'); }
              const intensity = 0.55 + hash(cx, ry, seed + 13) * 0.3;
              g.globalAlpha = intensity; g.fillStyle = ig; g.fillRect(gx + 1, gy + 1, gw - 2, gh - 2); g.globalAlpha = 1;
              g.fillStyle = 'rgba(255,250,235,0.45)'; g.fillRect(gx + 1, gy + 1, gw - 2, 3);
              if (curt < 0.6) {
                const cwd = 5 + curt * 10;
                g.fillStyle = warm ? 'rgba(90,52,22,0.55)' : 'rgba(22,52,78,0.5)';
                g.fillRect(gx + 1, gy + 1, cwd, gh - 2);
                if (curt < 0.32) g.fillRect(gx + gw - 1 - cwd, gy + 1, cwd, gh - 2);
              }
              if (blinds > 0.7) {
                g.fillStyle = 'rgba(40,28,18,0.35)';
                const bh = gh * (0.2 + blinds * 0.2);
                for (let yy = gy + 2; yy < gy + bh; yy += 4) g.fillRect(gx + 1, yy, gw - 2, 1.6);
              }
              g.fillStyle = 'rgba(18,12,8,0.45)';
              if (msel < 0.4) { g.fillRect(gx + 8, gy + gh - 12, gw * 0.45, 9); g.fillRect(gx + 10, gy + gh - 16, gw * 0.4, 4); }
              else if (msel < 0.7) { g.fillRect(gx + gw * 0.55, gy + gh - 20, 4, 17); g.fillRect(gx + gw * 0.5, gy + gh - 22, gw * 0.22, 3); }
              else if (msel < 0.9) { g.beginPath(); g.arc(gx + gw * 0.5, gy + gh - 18, 3, 0, Math.PI * 2); g.fill(); g.fillRect(gx + gw * 0.5 - 2.5, gy + gh - 15, 5, 12); }
              g.fillStyle = 'rgba(20,40,80,0.16)'; g.fillRect(gx, gy, gw, gh * 0.35);
            } else {
              for (let k = 0; k < 3; k++) {
                const rx = gx + 3 + hash(cx + k, ry, seed + 7) * (gw - 6);
                const ryy = gy + gh * 0.5 + hash(cx, ry + k, seed + 8) * (gh * 0.45);
                g.fillStyle = k % 2 ? 'rgba(255,190,120,0.16)' : 'rgba(120,220,255,0.14)';
                g.fillRect(rx, ryy, 2, 2);
              }
            }
            g.restore();
            g.fillStyle = 'rgba(255,255,255,0.13)'; g.fillRect(gx, gy, 1.2, gh);
          } else if (isEmis) {
            if (on) {
              const ig = g.createLinearGradient(0, gy, 0, gy + gh);
              if (warm) { ig.addColorStop(0, '#f2c982'); ig.addColorStop(1, '#b8742a'); }
              else { ig.addColorStop(0, '#a8e2ee'); ig.addColorStop(1, '#2f86a8'); }
              g.fillStyle = ig; g.fillRect(gx + 1, gy + 1, gw - 2, gh - 2);
              if (curt < 0.6) {
                const cwd = 5 + curt * 10;
                g.fillStyle = 'rgba(0,0,0,0.5)';
                g.fillRect(gx + 1, gy + 1, cwd, gh - 2);
                if (curt < 0.32) g.fillRect(gx + gw - 1 - cwd, gy + 1, cwd, gh - 2);
              }
              if (blinds > 0.7) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(gx + 1, gy + 1, gw - 2, gh * 0.3); }
              g.fillStyle = 'rgba(0,0,0,0.4)';
              if (msel < 0.4) g.fillRect(gx + 8, gy + gh - 12, gw * 0.45, 9);
              else if (msel >= 0.7 && msel < 0.9) { g.beginPath(); g.arc(gx + gw * 0.5, gy + gh - 18, 3, 0, Math.PI * 2); g.fill(); }
            }
          } else if (isRough) {
            g.fillStyle = on ? '#262626' : '#141414';
            g.fillRect(gx, gy, gw, gh);
          } else {
            g.fillStyle = on ? '#bdbdbd' : '#dedede';
            g.fillRect(gx, gy, gw, gh);
          }
        }
        const sy = ry * ch;
        if (isColor) {
          g.fillStyle = '#c2a86e'; g.fillRect(0, sy, FW, 4);
          g.fillStyle = 'rgba(255,240,205,0.5)'; g.fillRect(0, sy, FW, 1.2);
          g.fillStyle = 'rgba(12,10,8,0.6)'; g.fillRect(0, sy + 4, FW, 1.6);
        } else if (isRough) { g.fillStyle = '#5e5e5e'; g.fillRect(0, sy, FW, 5.5); }
        else if (kind === 'metal') { g.fillStyle = '#f4f4f4'; g.fillRect(0, sy, FW, 5.5); }
      }
      for (let cx = 0; cx <= COLS; cx++) {
        const x = cx * cw;
        if (isColor) {
          g.fillStyle = cx % 4 === 0 ? '#d9c28a' : '#9c8760'; g.fillRect(x - 1.6, 0, 3.2, FH);
          g.fillStyle = 'rgba(255,248,225,0.5)'; g.fillRect(x - 1.6, 0, 0.9, FH);
        } else if (isRough) { g.fillStyle = '#5c5c5c'; g.fillRect(x - 1.6, 0, 3.2, FH); }
        else if (kind === 'metal') { g.fillStyle = '#f4f4f4'; g.fillRect(x - 1.6, 0, 3.2, FH); }
      }
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 16;
      if (isColor || isEmis) t.colorSpace = THREE.SRGBColorSpace;
      t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      return t;
    };
    const out = { map: mk('color'), emis: mk('emis'), rough: mk('rough'), metal: mk('metal') };
    texCache.set(seed, out);
    return out;
  };

  // Textura de mármore escuro com veios e medalhões dourados (Saguão e Cobertura)
  const marbleGoldTex = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#141926';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(232,190,86,0.34)';
    c.lineWidth = 2;
    for (let i = 0; i < 10; i++) {
      c.beginPath();
      c.moveTo((i * 29) % w, 0);
      c.bezierCurveTo((i * 61) % w, h * 0.35, (i * 97) % w, h * 0.7, (i * 43 + 80) % w, h);
      c.stroke();
    }
    c.strokeStyle = 'rgba(255,216,112,0.52)';
    c.lineWidth = 3;
    c.strokeRect(4, 4, w - 8, h - 8);
  });
  marbleGoldTex.wrapS = marbleGoldTex.wrapT = THREE.RepeatWrapping;
  marbleGoldTex.repeat.set(6, 6);

  // Textura de heliponto luminoso com H dourado/ciano
  const padTex = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#141c2c';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#ffd166';
    c.lineWidth = 10;
    c.beginPath();
    c.arc(w / 2, h / 2, 108, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = '#00f0ff';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(w / 2, h / 2, 94, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#ffd166';
    c.fillRect(82, 66, 18, 124);
    c.fillRect(156, 66, 18, 124);
    c.fillRect(82, 118, 92, 20);
  });

  // Textura de tela holográfica 8K da cobertura
  const holoTvTex = canvasTex(256, 128, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#071426');
    g.addColorStop(0.5, '#132a4f');
    g.addColorStop(1, '#1e1038');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#00f0ff';
    c.lineWidth = 3;
    c.strokeRect(4, 4, w - 8, h - 8);
    // Skyline futurístico + ondas douradas
    c.fillStyle = '#ffd166';
    c.beginPath();
    c.arc(w * 0.5, h * 0.44, 24, 0, Math.PI * 2);
    c.fill();
    for (let i = 0; i < 16; i++) {
      const bh = 18 + ((i * 23) % 44);
      c.fillStyle = i % 2 ? '#00f0ff' : '#ff3fa8';
      c.fillRect(14 + i * 14, h - bh - 8, 9, bh);
    }
  });

  // Quadro de arte futurística dourada
  const artTex = canvasTex(128, 128, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#0f172a');
    g.addColorStop(1, '#261447');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#ffd166';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(64, 64, 38, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = '#00f0ff';
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(20, 96); c.quadraticCurveTo(64, 20, 108, 96);
    c.stroke();
  });

  return {
    buildFacade,
    marbleGoldTex,
    padTex,
    holoTvTex,
    artTex,
    goldPolished: new THREE.MeshStandardMaterial({ color: 0xf4c542, metalness: 0.94, roughness: 0.14, emissive: 0x3b2800, emissiveIntensity: 0.22 }),
    goldBrushed: new THREE.MeshStandardMaterial({ color: 0xd9a838, metalness: 0.88, roughness: 0.26 }),
    marbleFloor: new THREE.MeshStandardMaterial({ map: marbleGoldTex, metalness: 0.35, roughness: 0.18 }),
    marbleWhite: new THREE.MeshStandardMaterial({ color: 0xeaf0f8, metalness: 0.2, roughness: 0.16 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x162033, metalness: 0.78, roughness: 0.24 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xdbe6f5, metalness: 0.95, roughness: 0.12 }),
    glassClear: new THREE.MeshStandardMaterial({ color: 0x8be9ff, metalness: 0.2, roughness: 0.08, transparent: true, opacity: 0.28, side: THREE.DoubleSide }),
    glassTint: new THREE.MeshStandardMaterial({ color: 0x112a46, metalness: 0.85, roughness: 0.10, transparent: true, opacity: 0.56 }),
    sofaVelvet: new THREE.MeshStandardMaterial({ color: 0x222c42, metalness: 0.08, roughness: 0.78 }),
    sofaCream: new THREE.MeshStandardMaterial({ color: 0xe8e2d5, metalness: 0.05, roughness: 0.74 }),
    pillowGold: new THREE.MeshStandardMaterial({ color: 0xd4a438, metalness: 0.25, roughness: 0.55 }),
    rugMat: new THREE.MeshStandardMaterial({ color: 0x1b263b, metalness: 0.06, roughness: 0.86 }),
    woodLux: new THREE.MeshStandardMaterial({ color: 0x4a3122, metalness: 0.18, roughness: 0.38 }),
    leafMat: new THREE.MeshStandardMaterial({ color: 0x1d8f6e, metalness: 0.1, roughness: 0.48 }),
    padMat: new THREE.MeshStandardMaterial({ map: padTex, metalness: 0.35, roughness: 0.32 }),
    holoTvMat: new THREE.MeshBasicMaterial({ map: holoTvTex, toneMapped: false }),
    artMat: new THREE.MeshBasicMaterial({ map: artTex, toneMapped: false }),
    crystalGlow: new THREE.MeshBasicMaterial({ color: 0xfff3d1, toneMapped: false }),
    deckTopMat: new THREE.MeshStandardMaterial({ color: 0x182133, metalness: 0.42, roughness: 0.38 }),
    deckWallMat: new THREE.MeshStandardMaterial({ color: 0x0f1726, metalness: 0.68, roughness: 0.30 }),
    avenueMat: new THREE.MeshStandardMaterial({ color: 0x202b40, metalness: 0.32, roughness: 0.34 }),
  };
}

// ---- Construção da Plataforma Oceânica Futurística sobre o Mar ----
function buildOceanPlatform(mats) {
  const g = new THREE.Group();
  const P = PLATFORM_2088;
  const W = P.x1 - P.x0;
  const D = P.z1 - P.z0;
  const cx = (P.x0 + P.x1) * 0.5;
  const cz = (P.z0 + P.z1) * 0.5;
  const thick = P.y - P.deckBottomY;

  // Laje principal do aterro/plataforma sobre o mar
  const slab = new THREE.Mesh(new THREE.BoxGeometry(W, thick, D), mats.deckTopMat);
  slab.position.set(cx, P.y - thick * 0.5, cz);
  g.add(slab);

  // Sub-estrutura chanfrada de sustentação marítima
  const sub = new THREE.Mesh(new THREE.BoxGeometry(W + 6, 1.8, D + 6), mats.deckWallMat);
  sub.position.set(cx, P.deckBottomY - 0.9, cz);
  g.add(sub);

  // Pilares/caixões estruturais profundos até o fundo do mar (InstancedMesh para performance)
  const pierGeo = new THREE.CylinderGeometry(4.2, 5.6, Math.abs(P.seabedY - P.deckBottomY) + 1.0, 8);
  const collarGeo = new THREE.TorusGeometry(4.8, 0.35, 6, 16);
  const pierPositions = [];
  for (let x = P.x0 + 18; x <= P.x1 - 18; x += 44) {
    for (let z = P.z0 + 18; z <= P.z1 - 14; z += 44) {
      pierPositions.push([x, z]);
    }
  }
  const piers = new THREE.InstancedMesh(pierGeo, mats.deckWallMat, pierPositions.length);
  const collars = new THREE.InstancedMesh(collarGeo, new THREE.MeshBasicMaterial({ color: 0x00f0ff, toneMapped: false }), pierPositions.length);
  const dummy = new THREE.Object3D();
  const pierMidY = (P.deckBottomY + P.seabedY) * 0.5;
  pierPositions.forEach(([px, pz], i) => {
    dummy.position.set(px, pierMidY, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    piers.setMatrixAt(i, dummy.matrix);
    dummy.position.set(px, WATER_Y + 0.35, pz);
    dummy.rotation.set(Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    collars.setMatrixAt(i, dummy.matrix);
  });
  g.add(piers, collars);

  // Bordas luminosas neon e ouro ao redor de toda a plataforma marítima
  const neonCyan = new THREE.MeshBasicMaterial({ color: 0x00f0ff, toneMapped: false });
  const neonGold = new THREE.MeshBasicMaterial({ color: 0xffd166, toneMapped: false });
  const edges = [
    [cx, P.y + 0.12, P.z0 + 0.4, W, 0.24, 0.7, neonCyan],
    [P.x0 + 0.4, P.y + 0.12, cz, 0.7, 0.24, D, neonCyan],
    [P.x1 - 0.4, P.y + 0.12, cz, 0.7, 0.24, D, neonCyan],
    [(-260 + P.x1) * 0.5, P.y + 0.12, P.z1 - 0.4, P.x1 - (-260), 0.24, 0.7, neonGold],
  ];
  for (const [ex, ey, ez, ew, eh, ed, mat] of edges) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(ew, eh, ed), mat);
    m.position.set(ex, ey, ez);
    g.add(m);
  }

  // Guarda-corpo de vidro futurístico na orla da plataforma (norte, oeste, leste)
  const railNorth = new THREE.Mesh(new THREE.BoxGeometry(W - 4, 1.35, 0.18), mats.glassClear);
  railNorth.position.set(cx, P.y + 0.75, P.z0 + 1.2);
  const railWest = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.35, D - 4), mats.glassClear);
  railWest.position.set(P.x0 + 1.2, P.y + 0.75, cz);
  const railEast = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.35, D - 4), mats.glassClear);
  railEast.position.set(P.x1 - 1.2, P.y + 0.75, cz);
  g.add(railNorth, railWest, railEast);

  // Avenidas luminosas conectando o continente (e a Torre Nexus 2088) às 8 torres
  const aveCentral = new THREE.Mesh(new THREE.BoxGeometry(24, 0.06, D - 6), mats.avenueMat);
  aveCentral.position.set(-360, P.y + 0.03, cz);
  const aveRow1 = new THREE.Mesh(new THREE.BoxGeometry(W - 24, 0.06, 18), mats.avenueMat);
  aveRow1.position.set(cx, P.y + 0.03, -742);
  const aveMid = new THREE.Mesh(new THREE.BoxGeometry(W - 24, 0.06, 16), mats.avenueMat);
  aveMid.position.set(cx, P.y + 0.03, -822);
  const aveSea = new THREE.Mesh(new THREE.BoxGeometry(W - 24, 0.06, 16), mats.avenueMat);
  aveSea.position.set(cx, P.y + 0.03, -918);
  g.add(aveCentral, aveRow1, aveMid, aveSea);

  // Faixas douradas/ciano nas avenidas
  for (const zz of [-742, -822, -918]) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(W - 36, 0.08, 0.45), neonGold);
    line.position.set(cx, P.y + 0.06, zz);
    g.add(line);
  }
  const connLine = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, D - 10), neonCyan);
  connLine.position.set(-360, P.y + 0.06, cz);
  g.add(connLine);

  // Postes futurísticos dourados/neon ao longo das alamedas (InstancedMesh)
  const poleCoords = [];
  for (let x = P.x0 + 30; x <= P.x1 - 30; x += 50) {
    poleCoords.push([x, -732], [x, -822], [x, -928]);
  }
  const poleGeo = new THREE.CylinderGeometry(0.18, 0.28, 7.5, 6);
  const orbGeo = new THREE.SphereGeometry(0.55, 8, 8);
  const poles = new THREE.InstancedMesh(poleGeo, mats.goldBrushed, poleCoords.length);
  const orbs = new THREE.InstancedMesh(orbGeo, neonCyan, poleCoords.length);
  poleCoords.forEach(([px, pz], i) => {
    dummy.position.set(px, P.y + 3.75, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    poles.setMatrixAt(i, dummy.matrix);
    dummy.position.set(px, P.y + 7.7, pz);
    dummy.updateMatrix();
    orbs.setMatrixAt(i, dummy.matrix);
  });
  g.add(poles, orbs);

  return g;
}

// ---- Construção da Fachada Ondulada Única + Antena Comprida + Elevador Panorâmico ----
const ROWS_PER_TILE = 32;
function buildTowerExterior(spec, mats) {
  const g = new THREE.Group();
  g.position.set(spec.x, PLATFORM_2088.y, spec.z);

  const yStart = spec.lobbyH;
  const yEnd = spec.penthouseY;
  const segY = 48;
  const segA = 44;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iy = 0; iy <= segY; iy++) {
    const t = iy / segY;
    const y = lerp(yStart, yEnd, t);
    const off = towerCenterOffset(spec.style, t);
    for (let ia = 0; ia <= segA; ia++) {
      const u = ia / segA;
      const ang = u * Math.PI * 2;
      const r = towerRadius(spec.style, t, ang, spec.baseR);
      positions.push(off.dx + Math.cos(ang) * r, y, off.dz + Math.sin(ang) * r);
      uvs.push(u * 2, (y - yStart) / 3.9 / ROWS_PER_TILE);
    }
  }
  const stride = segA + 1;
  for (let iy = 0; iy < segY; iy++) {
    for (let ia = 0; ia < segA; ia++) {
      const a = iy * stride + ia;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const ft = mats.buildFacade(spec.index + 1);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: ft.map,
    emissive: 0xffffff,
    emissiveMap: ft.emis,
    emissiveIntensity: 0.82,
    roughness: 1.0,
    metalness: 1.0,
    roughnessMap: ft.rough,
    metalnessMap: ft.metal,
    clearcoat: 0.9,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.9,
    fog: false,
  });
  const body = new THREE.Mesh(geo, glassMat);
  g.add(body);

  // Fitas de neon arquitetônicas (fog:false = nítidas mesmo de longe) + halo suave aditivo
  const neonMatA = new THREE.MeshBasicMaterial({ color: spec.neonA, toneMapped: false, fog: false });
  const neonMatB = new THREE.MeshBasicMaterial({ color: spec.neonB, toneMapped: false, fog: false });
  const haloA = new THREE.MeshBasicMaterial({ color: spec.neonA, toneMapped: false, fog: false, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false });
  const haloB = new THREE.MeshBasicMaterial({ color: spec.neonB, toneMapped: false, fog: false, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false });
  const surf = (t, ang, extra) => {
    const off = towerCenterOffset(spec.style, t);
    const r = towerRadius(spec.style, t, ang, spec.baseR) + extra;
    return new THREE.Vector3(off.dx + Math.cos(ang) * r, lerp(yStart, yEnd, t), off.dz + Math.sin(ang) * r);
  };
  const addTube = (pts, radius, mat, halo, closed = false, seg = 48) => {
    const curve = new THREE.CatmullRomCurve3(pts, closed);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, seg, radius, 6, closed), mat));
    if (halo) g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, seg, radius * 2.6, 6, closed), halo));
  };
  const ringCount = 14;
  for (let i = 0; i <= ringCount; i++) {
    const t = i / ringCount;
    const tt = clamp((lerp(yStart + 3, yEnd - 3, t) - yStart) / (yEnd - yStart), 0, 1);
    const pts = [];
    for (let ia = 0; ia <= 48; ia++) pts.push(surf(tt, (ia / 48) * Math.PI * 2, 0.5));
    const major = i % 3 === 0;
    addTube(pts, major ? 0.42 : 0.22, i % 2 === 0 ? neonMatA : neonMatB, i % 2 === 0 ? haloA : haloB, true, 56);
  }
  const helix = spec.style === 'helix' || spec.style === 'diamond' || spec.style === 'crescent';
  const spines = spec.style === 'lotus' ? 6 : spec.style === 'tripleWave' ? 8 : 4;
  const twist = helix ? Math.PI * (spec.style === 'diamond' ? 1.6 : 1.1) : spec.style === 'teardrop' ? Math.PI * 0.5 : 0;
  for (let k = 0; k < spines; k++) {
    const a0 = (k / spines) * Math.PI * 2 + Math.PI / spines;
    const pts = [];
    for (let j = 0; j <= 40; j++) {
      const t = j / 40;
      pts.push(surf(t, a0 + twist * t + (spec.style === 'tripleWave' ? Math.sin(t * Math.PI * 3) * 0.12 : 0), 0.55));
    }
    addTube(pts, 0.34, k % 2 === 0 ? neonMatB : neonMatA, k % 2 === 0 ? haloB : haloA, false, 60);
  }
  // aletas estruturais champagne-gold salientes
  const finMat = new THREE.MeshStandardMaterial({ color: 0xd9bd7c, metalness: 0.92, roughness: 0.26, fog: false });
  const upAxis = new THREE.Vector3(0, 1, 0);
  const finCount = spec.style === 'lotus' ? 6 : spec.style === 'hourglass' ? 4 : 5;
  for (let k = 0; k < finCount; k++) {
    const a0 = (k / finCount) * Math.PI * 2 + 0.3;
    for (let j = 0; j < 30; j++) {
      const t0 = j / 30, t1 = (j + 1) / 30;
      const aa0 = a0 + twist * 0.35 * t0, aa1 = a0 + twist * 0.35 * t1;
      const p0 = surf(t0, aa0, 0.8), p1 = surf(t1, aa1, 0.8);
      const len = p0.distanceTo(p1);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.5, len + 0.15, 1.9), finMat);
      fin.position.copy(p0).add(p1).multiplyScalar(0.5);
      const dir = p1.clone().sub(p0).normalize();
      fin.quaternion.setFromUnitVectors(upAxis, dir);
      const mid = (aa0 + aa1) * 0.5;
      fin.rotateY(Math.PI / 2 - mid);
      g.add(fin);
    }
  }
  // terraços suspensos em balanço com guarda-corpo de vidro luminoso
  const terrYs = [0.36 + (spec.index % 3) * 0.05, 0.68 + (spec.index % 2) * 0.06];
  const railGlow = new THREE.MeshStandardMaterial({ color: 0x9fe8ff, metalness: 0.2, roughness: 0.08, transparent: true, opacity: 0.38, emissive: spec.neonB, emissiveIntensity: 0.55, side: THREE.DoubleSide, fog: false });
  const slabMat = new THREE.MeshStandardMaterial({ color: 0xcdbf9c, metalness: 0.7, roughness: 0.3, fog: false });
  for (const tv of terrYs) {
    const y = lerp(yStart, yEnd, tv);
    const off = towerCenterOffset(spec.style, tv);
    let rr = 0;
    for (let ia = 0; ia < 16; ia++) rr += towerRadius(spec.style, tv, (ia / 16) * Math.PI * 2, spec.baseR);
    rr /= 16;
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(rr + 4.6, rr + 3.8, 1.1, 48), slabMat);
    slab.position.set(off.dx, y, off.dz);
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(rr + 4.4, rr + 4.4, 1.5, 48, 1, true), railGlow);
    rail.position.set(off.dx, y + 1.3, off.dz);
    const edge = new THREE.Mesh(new THREE.TorusGeometry(rr + 4.5, 0.2, 6, 56), neonMatA);
    edge.rotation.x = Math.PI / 2; edge.position.set(off.dx, y + 0.58, off.dz);
    g.add(slab, rail, edge);
  }
  // uplighting quente na base sobre a plataforma
  const upTex = canvasTex(128, 128, (c, w, h) => {
    const rg = c.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    rg.addColorStop(0, 'rgba(255,214,130,0.85)'); rg.addColorStop(0.45, 'rgba(255,190,100,0.35)'); rg.addColorStop(1, 'rgba(255,180,90,0)');
    c.fillStyle = rg; c.fillRect(0, 0, w, h);
  }, { clamp: true });
  const up = new THREE.Mesh(new THREE.CircleGeometry(spec.baseR + 14, 40), new THREE.MeshBasicMaterial({ map: upTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
  up.rotation.x = -Math.PI / 2; up.position.y = 0.12;
  g.add(up);

  // Coroa escultural da cobertura + laje do heliponto
  const crownRing = new THREE.Mesh(new THREE.TorusGeometry(spec.penthouseR + 0.6, 0.7, 8, 36), mats.goldPolished);
  crownRing.rotation.x = Math.PI / 2;
  crownRing.position.y = spec.penthouseY + spec.penthouseH;
  g.add(crownRing);

  // Antena comprida futurística (posicionada na borda norte da coroa para deixar o heliponto 100% livre para pouso/decolagem)
  const spireGroup = new THREE.Group();
  const spireBaseZ = -(spec.helipadR + 2.2);
  spireGroup.position.set(0, spec.helipadY - 4, spireBaseZ);

  const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.8, 18, 10), mats.goldBrushed);
  spireBase.position.y = 9;
  const spireMid = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 1.1, spec.spireH * 0.55, 8), mats.chrome);
  spireMid.position.y = 18 + spec.spireH * 0.275;
  const spireTip = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.42, spec.spireH * 0.45, 8), neonMatA);
  spireTip.position.y = 18 + spec.spireH * 0.55 + spec.spireH * 0.225;

  // Anéis luminosos ao longo da antena
  for (let k = 0; k < 3; k++) {
    const sr = new THREE.Mesh(new THREE.TorusGeometry(2.4 - k * 0.55, 0.22, 6, 18), k === 1 ? neonMatB : mats.goldPolished);
    sr.rotation.x = Math.PI / 2;
    sr.position.y = 22 + k * (spec.spireH * 0.22);
    spireGroup.add(sr);
  }
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 10), new THREE.MeshBasicMaterial({ color: 0xff2244, toneMapped: false, fog: false }));
  beacon.position.y = 18 + spec.spireH + 0.6;
  spireGroup.add(spireBase, spireMid, spireTip, beacon);
  g.add(spireGroup);

  // Poço do Elevador Panorâmico de Vidro (fachada leste de cada torre)
  const shaftOffset = spec.baseR + 1.8;
  const shaftH = spec.helipadY + 4;
  const shaftGlass = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.85, shaftH, 12, 1, true), mats.glassClear);
  shaftGlass.position.set(shaftOffset, shaftH * 0.5, 0);
  g.add(shaftGlass);

  // Trilhos dourados + neon do elevador panorâmico
  for (const ang of [-0.6, 0.6, Math.PI]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, shaftH, 6), ang === Math.PI ? mats.goldPolished : neonMatA);
    rail.position.set(shaftOffset + Math.cos(ang) * 2.9, shaftH * 0.5, Math.sin(ang) * 2.9);
    g.add(rail);
  }

  // Cabine panorâmica de vidro e ouro
  const cabin = new THREE.Group();
  cabin.position.set(shaftOffset, 0.3, 0);
  const cabFloor = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.55, 0.35, 16), mats.goldPolished);
  const cabRoof = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.45, 0.35, 16), mats.goldPolished);
  cabRoof.position.y = 3.6;
  const cabWall = new THREE.Mesh(new THREE.CylinderGeometry(2.42, 2.42, 3.3, 16, 1, true), mats.glassClear);
  cabWall.position.y = 1.8;
  const cabRing = new THREE.Mesh(new THREE.TorusGeometry(2.52, 0.12, 6, 20), neonMatA);
  cabRing.rotation.x = Math.PI / 2;
  cabRing.position.y = 3.45;
  cabin.add(cabFloor, cabRoof, cabWall, cabRing);
  g.add(cabin);

  return { group: g, cabin, beacon, shaftOffset };
}

// ---- Saguão de Luxo no Térreo (Arquitetura Rica, Ouro & Objetos Dourados) ----
function buildLuxuryGoldLobby(spec, mats) {
  const g = new THREE.Group();
  g.position.set(spec.x, PLATFORM_2088.y, spec.z);
  const R = spec.baseR - 0.6;
  const H = spec.lobbyH;
  const neonMat = new THREE.MeshBasicMaterial({ color: spec.neonA, toneMapped: false });

  // Piso de mármore escuro com veios dourados + medalhão solar de ouro no centro
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(R, R + 0.8, 0.28, 32), mats.marbleFloor);
  floor.position.y = 0.04;
  g.add(floor);

  const goldMedallion = new THREE.Mesh(new THREE.TorusGeometry(7.2, 0.22, 6, 36), mats.goldPolished);
  goldMedallion.rotation.x = Math.PI / 2;
  goldMedallion.position.y = 0.20;
  const goldInnerRing = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.16, 6, 28), mats.goldPolished);
  goldInnerRing.rotation.x = Math.PI / 2;
  goldInnerRing.position.y = 0.21;
  g.add(goldMedallion, goldInnerRing);

  // Teto escultural com anéis dourados e lustre monumental de ouro e cristal
  const ceiling = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.45, 32), mats.darkMetal);
  ceiling.position.y = H - 0.22;
  g.add(ceiling);

  const chandelier = new THREE.Group();
  chandelier.position.set(0, H - 1.2, 0);
  for (let i = 0; i < 3; i++) {
    const cr = new THREE.Mesh(new THREE.TorusGeometry(6.8 - i * 2.0, 0.22, 8, 32), mats.goldPolished);
    cr.rotation.x = Math.PI / 2;
    cr.position.y = -i * 1.45;
    chandelier.add(cr);
    // Pingentes de cristal luminoso
    const cnt = 12 - i * 3;
    for (let k = 0; k < cnt; k++) {
      const a = (k / cnt) * Math.PI * 2;
      const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mats.crystalGlow);
      drop.position.set(Math.cos(a) * (6.8 - i * 2.0), -i * 1.45 - 0.55, Math.sin(a) * (6.8 - i * 2.0));
      chandelier.add(drop);
    }
  }
  g.add(chandelier);

  // Paredes de vidro panorâmicas ao redor do saguão (com grande portal aberto no SUL para entrada livre do avatar!)
  const wallArc = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R, H, 28, 1, true, Math.PI * 0.16, Math.PI * 1.68),
    mats.glassClear
  );
  wallArc.position.y = H * 0.5;
  g.add(wallArc);

  // Colunas monumentais com capitéis e bases em ouro polido ao redor do salão
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    // Deixa a entrada sul (sin(a) > 0.78) totalmente livre
    if (Math.sin(a) > 0.78 && Math.abs(Math.cos(a)) < 0.62) continue;
    const cx = Math.cos(a) * (R - 1.4);
    const cz = Math.sin(a) * (R - 1.4);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.62, H - 0.8, 10), mats.marbleWhite);
    col.position.set(cx, H * 0.5, cz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.8, 10), mats.goldPolished);
    base.position.set(cx, 0.55, cz);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.72, 0.8, 10), mats.goldPolished);
    cap.position.set(cx, H - 0.8, cz);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.60, 0.08, 6, 14), mats.goldPolished);
    band.rotation.x = Math.PI / 2;
    band.position.set(cx, H * 0.5, cz);
    g.add(col, base, cap, band);
  }

  // Grande Arco Dourado de Entrada (Sul) com letreiro luminoso da torre
  const archLeft = new THREE.Mesh(new THREE.BoxGeometry(1.4, 9.5, 1.8), mats.goldPolished);
  archLeft.position.set(-5.6, 4.75, R - 0.2);
  const archRight = new THREE.Mesh(new THREE.BoxGeometry(1.4, 9.5, 1.8), mats.goldPolished);
  archRight.position.set(5.6, 4.75, R - 0.2);
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(13.2, 1.6, 2.2), mats.goldPolished);
  archTop.position.set(0, 9.8, R - 0.2);
  const archNeon = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.28, 2.35), neonMat);
  archNeon.position.set(0, 10.75, R - 0.2);
  g.add(archLeft, archRight, archTop, archNeon);

  // Escultura Central Monumental em Ouro Polido (Águia Solar / Esfera Orbital Dourada sobre Pedestal de Mármore)
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.5, 1.35, 16), mats.marbleWhite);
  ped.position.set(0, 0.82, -1.5);
  const pedRim = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.14, 6, 24), mats.goldPolished);
  pedRim.rotation.x = Math.PI / 2;
  pedRim.position.set(0, 1.48, -1.5);
  const sculpture = new THREE.Group();
  sculpture.position.set(0, 3.6, -1.5);
  const coreOrb = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 1), mats.goldPolished);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.14, 8, 28), mats.goldPolished);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.10, 8, 28), mats.goldPolished);
  ring2.rotation.x = Math.PI / 3;
  // Asas estilizadas de águia dourada
  const wingL = new THREE.Mesh(new THREE.ConeGeometry(0.65, 3.4, 5), mats.goldPolished);
  wingL.position.set(-1.6, 0.4, 0); wingL.rotation.z = 1.05;
  const wingR = new THREE.Mesh(new THREE.ConeGeometry(0.65, 3.4, 5), mats.goldPolished);
  wingR.position.set(1.6, 0.4, 0); wingR.rotation.z = -1.05;
  sculpture.add(coreOrb, ring1, ring2, wingL, wingR);
  g.add(ped, pedRim, sculpture);

  // Balcão de Recepção de Mármore e Ouro (Norte do Saguão) com objetos dourados
  const desk = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.25, 2.0), mats.marbleWhite);
  desk.position.set(0, 0.78, -11.5);
  const deskGoldFront = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.22, 2.12), mats.goldPolished);
  deskGoldFront.position.set(0, 1.38, -11.5);
  const deskNeon = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.12, 2.15), neonMat);
  deskNeon.position.set(0, 0.35, -11.5);
  // Objetos dourados sobre a recepção (globo de ouro + vasos dourados)
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), mats.goldPolished);
  globe.position.set(-2.6, 1.92, -11.4);
  const trophy = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 0.78, 10), mats.goldPolished);
  trophy.position.set(2.8, 1.85, -11.4);
  g.add(desk, deskGoldFront, deskNeon, globe, trophy);

  // 4 Vasos Ânforas Dourados em pedestais + Plantas Esculturais nos cantos do Saguão
  for (const [vx, vz] of [[-10.5, 6.5], [10.5, 6.5], [-11.5, -7.5], [11.5, -7.5]]) {
    const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 1.1, 10), mats.marbleWhite);
    pl.position.set(vx, 0.7, vz);
    const urn = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 10), mats.goldPolished);
    urn.scale.set(0.85, 1.45, 0.85);
    urn.position.set(vx, 2.0, vz);
    const urnNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.22, 0.45, 10), mats.goldPolished);
    urnNeck.position.set(vx, 2.95, vz);
    g.add(pl, urn, urnNeck);
  }

  // Dois lounges de espera laterais com sofás curvos e mesas douradas
  for (const side of [-1, 1]) {
    const sx = side * 12.2;
    const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.65, 6.0), mats.sofaVelvet);
    sofaBase.position.set(sx, 0.55, 0);
    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.1, 6.0), mats.sofaVelvet);
    sofaBack.position.set(sx + side * 0.85, 1.1, 0);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.12, 6.1), mats.goldPolished);
    trim.position.set(sx, 0.22, 0);
    const table = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.65, 0.55, 14), mats.goldPolished);
    table.position.set(sx - side * 2.4, 0.45, 0);
    g.add(sofaBase, sofaBack, trim, table);
  }

  // Passarela iluminada até o Elevador Panorâmico (Leste)
  const elevPath = new THREE.Mesh(new THREE.BoxGeometry(R - 4, 0.08, 3.6), mats.goldPolished);
  elevPath.position.set(R * 0.5, 0.18, 0);
  const elevPortal = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.18, 8, 24, Math.PI), mats.goldPolished);
  elevPortal.rotation.y = Math.PI / 2;
  elevPortal.position.set(R - 1.2, 2.1, 0);
  g.add(elevPath, elevPortal);

  return { group: g, chandelier, sculpture };
}

// ---- Cobertura de Luxo no Último Andar (Mobília 3D Rica e Realista + Colisões) ----
function buildLuxuryPenthouse(spec, mats) {
  const g = new THREE.Group();
  g.position.set(spec.x, spec.penthouseY, spec.z);
  const R = spec.penthouseR;
  const H = spec.penthouseH;
  const neonMat = new THREE.MeshBasicMaterial({ color: spec.neonA, toneMapped: false });
  const colliders = []; // { x, z, r } em coordenadas locais do apartamento

  // Piso de mármore com ouro + teto com sanca iluminada neon/ouro
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(R, R + 0.6, 0.55, 36), mats.marbleFloor);
  floor.position.y = -0.275;
  const ceiling = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.55, 36), mats.darkMetal);
  ceiling.position.y = H + 0.275;
  const coveGold = new THREE.Mesh(new THREE.TorusGeometry(R - 1.4, 0.22, 8, 36), mats.goldPolished);
  coveGold.rotation.x = Math.PI / 2;
  coveGold.position.y = H - 0.3;
  const coveNeon = new THREE.Mesh(new THREE.TorusGeometry(R - 2.2, 0.16, 6, 36), neonMat);
  coveNeon.rotation.x = Math.PI / 2;
  coveNeon.position.y = H - 0.35;
  g.add(floor, ceiling, coveGold, coveNeon);

  // Paredes panorâmicas de vidro 360° do piso ao teto + pilares finos dourados
  const glassWall = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.2, R - 0.2, H, 36, 1, true), mats.glassClear);
  glassWall.position.y = H * 0.5;
  g.add(glassWall);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const mullion = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, H, 8), mats.goldBrushed);
    mullion.position.set(Math.cos(a) * (R - 0.35), H * 0.5, Math.sin(a) * (R - 0.35));
    g.add(mullion);
  }

  // Lustre central de ouro e cristal da Cobertura
  const chandelier = new THREE.Group();
  chandelier.position.set(0, H - 1.4, 0);
  for (let i = 0; i < 2; i++) {
    const r = 4.6 - i * 1.8;
    const cr = new THREE.Mesh(new THREE.TorusGeometry(r, 0.16, 8, 28), mats.goldPolished);
    cr.rotation.x = Math.PI / 2;
    cr.position.y = -i * 1.1;
    chandelier.add(cr);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), mats.crystalGlow);
      bulb.position.set(Math.cos(a) * r, -i * 1.1 - 0.32, Math.sin(a) * r);
      chandelier.add(bulb);
    }
  }
  g.add(chandelier);

  // 1) SALA DE ESTAR DE LUXO (Oeste/Centro): Tapete felpudo com borda dourada + Sofá curvo modular com almofadas e pés de ouro + Mesa de centro de mármore e ouro com objetos decorativos
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 6.8, 0.06, 32), mats.rugMat);
  rug.position.set(-4.5, 0.03, 1.0);
  const rugBorder = new THREE.Mesh(new THREE.TorusGeometry(6.75, 0.09, 6, 32), mats.goldPolished);
  rugBorder.rotation.x = Math.PI / 2;
  rugBorder.position.set(-4.5, 0.06, 1.0);
  g.add(rug, rugBorder);

  // Sofá seccional curvo realista (5 módulos estofados + encostos + almofadas douradas + pés em ouro)
  const sofaGroup = new THREE.Group();
  sofaGroup.position.set(-4.5, 0, 1.0);
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * 0.62 + (i / 4) * Math.PI * 0.76;
    const sr = 4.6;
    const seg = new THREE.Group();
    seg.position.set(Math.cos(a) * sr, 0, Math.sin(a) * sr);
    seg.rotation.y = -a + Math.PI / 2;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.44, 1.65), mats.sofaCream);
    seat.position.set(0, 0.46, 0);
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.24, 1.52), mats.sofaCream);
    cushion.position.set(0, 0.76, 0.04);
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.92, 0.36), mats.sofaCream);
    back.position.set(0, 0.95, -0.68);
    const goldBase = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.10, 1.68), mats.goldPolished);
    goldBase.position.set(0, 0.22, 0);
    for (const lx of [-0.85, 0.85]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.03, 0.22, 6), mats.goldPolished);
      leg.position.set(lx, 0.11, 0.65);
      seg.add(leg);
    }
    if (i % 2 === 0) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.20), mats.pillowGold);
      pil.position.set(0, 1.05, -0.35);
      pil.rotation.x = -0.22;
      seg.add(pil);
    }
    seg.add(seat, cushion, back, goldBase);
    sofaGroup.add(seg);
  }
  g.add(sofaGroup);
  colliders.push({ x: -8.6, z: 1.0, r: 2.3 });

  // Mesa de centro escultural de mármore e ouro com objetos dourados em cima
  const cTable = new THREE.Group();
  cTable.position.set(-4.5, 0, 1.0);
  const ctTop = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.95, 0.14, 24), mats.marbleWhite);
  ctTop.position.y = 0.54;
  const ctRim = new THREE.Mesh(new THREE.TorusGeometry(1.96, 0.07, 6, 24), mats.goldPolished);
  ctRim.rotation.x = Math.PI / 2;
  ctRim.position.y = 0.54;
  const ctPed = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.15, 0.50, 14), mats.goldPolished);
  ctPed.position.y = 0.25;
  // Objetos dourados na mesa de centro (tigela dourada, esfera escultural e velas)
  const goldBowl = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), mats.goldPolished);
  goldBowl.position.set(-0.55, 0.72, 0.25);
  const goldOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 1), mats.goldPolished);
  goldOrb.position.set(0.55, 0.88, -0.25);
  const book = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.46), mats.darkMetal);
  book.position.set(0.1, 0.65, 0.65);
  cTable.add(ctTop, ctRim, ctPed, goldBowl, goldOrb, book);
  g.add(cTable);
  colliders.push({ x: -4.5, z: 1.0, r: 2.0 });

  // 2) PAREDE DE MÍDIA HOLOGRÁFICA 8K (Leste-Centro, em frente ao sofá)
  const tvConsole = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 5.4), mats.woodLux);
  tvConsole.position.set(0.8, 0.36, 1.0);
  const tvGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.10, 5.5), mats.goldPolished);
  tvGoldTrim.position.set(0.8, 0.74, 1.0);
  const tvScreen = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.75, 4.9), mats.holoTvMat);
  tvScreen.position.set(0.85, 2.35, 1.0);
  const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.94, 5.10), mats.goldPolished);
  tvFrame.position.set(0.85, 2.35, 1.0);
  g.add(tvConsole, tvGoldTrim, tvScreen, tvFrame);
  colliders.push({ x: 0.8, z: 1.0, r: 1.4 });

  // 3) COZINHA GOURMET & ILHA DE BAR EM MÁRMORE E OURO (Norte-Oeste) + 4 Banquetas Giratórias
  const barX = -7.5, barZ = -10.5;
  const island = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.12, 2.1), mats.marbleWhite);
  island.position.set(barX, 0.56, barZ);
  const islandTop = new THREE.Mesh(new THREE.BoxGeometry(7.1, 0.12, 2.35), mats.goldPolished);
  islandTop.position.set(barX, 1.16, barZ);
  const islandNeon = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.10, 2.2), neonMat);
  islandNeon.position.set(barX, 0.16, barZ);
  // Torneira dourada + máquina gourmet + garrafas douradas
  const faucet = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 6, 12, Math.PI), mats.goldPolished);
  faucet.position.set(barX - 1.8, 1.45, barZ);
  const espresso = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 0.55), mats.chrome);
  espresso.position.set(barX + 1.9, 1.54, barZ - 0.35);
  g.add(island, islandTop, islandNeon, faucet, espresso);
  for (let i = 0; i < 4; i++) {
    const sx = barX - 2.25 + i * 1.5;
    const sz = barZ + 1.75;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.78, 8), mats.goldPolished);
    stem.position.set(sx, 0.39, sz);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.06, 12), mats.goldPolished);
    foot.position.set(sx, 0.03, sz);
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.32, 0.14, 14), mats.sofaVelvet);
    seat.position.set(sx, 0.82, sz);
    g.add(stem, foot, seat);
  }
  colliders.push({ x: barX, z: barZ, r: 2.5 });

  // 4) SALA DE JANTAR (Norte-Leste): Mesa oval de vidro e ouro + 6 cadeiras esculpidas
  const dinX = 7.2, dinZ = -9.5;
  const dTop = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 0.12, 24), mats.glassClear);
  dTop.scale.set(1.25, 1, 0.82);
  dTop.position.set(dinX, 0.92, dinZ);
  const dRim = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.08, 6, 28), mats.goldPolished);
  dRim.scale.set(1.25, 0.82, 1);
  dRim.rotation.x = Math.PI / 2;
  dRim.position.set(dinX, 0.92, dinZ);
  const dBase = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.05, 0.90, 12), mats.goldPolished);
  dBase.position.set(dinX, 0.45, dinZ);
  const dVase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.65, 10), mats.goldPolished);
  dVase.position.set(dinX, 1.30, dinZ);
  g.add(dTop, dRim, dBase, dVase);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const ch = new THREE.Group();
    ch.position.set(dinX + Math.cos(a) * 3.8, 0, dinZ + Math.sin(a) * 2.85);
    ch.rotation.y = -a + Math.PI / 2;
    const cs = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.12, 0.62), mats.sofaCream);
    cs.position.y = 0.54;
    const cb = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.66, 0.12), mats.sofaCream);
    cb.position.set(0, 0.92, -0.26);
    const cleg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.18, 0.50, 8), mats.goldPolished);
    cleg.position.y = 0.25;
    ch.add(cs, cb, cleg);
    g.add(ch);
  }
  colliders.push({ x: dinX, z: dinZ, r: 2.8 });

  // 5) SUÍTE MASTER DE LUXO (Sul): Cama King com cabeceira estofada emoldurada a ouro, travesseiros, manta e criados-mudos
  const bedX = 0, bedZ = 12.2;
  const bedHalo = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.12, 5.1), neonMat);
  bedHalo.position.set(bedX, 0.08, bedZ);
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.44, 4.8), mats.goldPolished);
  bedFrame.position.set(bedX, 0.34, bedZ);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(4.15, 0.42, 4.45), mats.sofaCream);
  mattress.position.set(bedX, 0.72, bedZ);
  const throwBlanket = new THREE.Mesh(new THREE.BoxGeometry(4.22, 0.12, 1.85), mats.pillowGold);
  throwBlanket.position.set(bedX, 0.94, bedZ - 1.05);
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.35, 0.34), mats.sofaVelvet);
  headboard.position.set(bedX, 1.38, bedZ + 2.35);
  const headGold = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.52, 0.22), mats.goldPolished);
  headGold.position.set(bedX, 1.40, bedZ + 2.46);
  g.add(bedHalo, bedFrame, mattress, throwBlanket, headboard, headGold);
  for (const px of [-1.25, -0.42, 0.42, 1.25]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.28, 0.48), Math.abs(px) < 0.8 ? mats.pillowGold : mats.sofaCream);
    pil.position.set(bedX + px, 1.04, bedZ + 1.65);
    pil.rotation.x = 0.24;
    g.add(pil);
  }
  for (const sx of [-3.3, 3.3]) {
    const ns = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.68, 0.88), mats.marbleWhite);
    ns.position.set(bedX + sx, 0.34, bedZ + 1.85);
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 0.55, 8), mats.goldPolished);
    lampStem.position.set(bedX + sx, 0.95, bedZ + 1.85);
    const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.32, 12), mats.crystalGlow);
    lampShade.position.set(bedX + sx, 1.28, bedZ + 1.85);
    g.add(ns, lampStem, lampShade);
  }
  colliders.push({ x: bedX, z: bedZ, r: 2.9 });

  // 6) Quadros de Arte Iluminados + Vasos Dourados com Palmeiras Esculturais
  for (const [px, pz] of [[-15.5, -5.0], [-14.0, 10.5], [14.5, 9.5], [14.0, -13.0]]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.52, 1.25, 12), mats.goldPolished);
    pot.position.set(px, 0.625, pz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 2.8, 8), mats.woodLux);
    trunk.position.set(px, 2.1, pz);
    g.add(pot, trunk);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.2, 5), mats.leafMat);
      frond.position.set(px + Math.cos(a) * 0.85, 3.45, pz + Math.sin(a) * 0.85);
      frond.rotation.z = -Math.cos(a) * 0.85;
      frond.rotation.x = Math.sin(a) * 0.85;
      g.add(frond);
    }
    colliders.push({ x: px, z: pz, r: 1.0 });
  }

  // Painéis de arte emoldurados em ouro
  const artPanel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 0.14), mats.artMat);
  artPanel.position.set(-13.5, 3.6, -11.5);
  artPanel.rotation.y = Math.PI / 4;
  const artFrame = new THREE.Mesh(new THREE.BoxGeometry(2.82, 2.82, 0.10), mats.goldPolished);
  artFrame.position.set(-13.55, 3.6, -11.55);
  artFrame.rotation.y = Math.PI / 4;
  g.add(artPanel, artFrame);

  // Portal dourado do Elevador Panorâmico na cobertura (Leste)
  const elevFrame = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.16, 8, 24, Math.PI), mats.goldPolished);
  elevFrame.rotation.y = Math.PI / 2;
  elevFrame.position.set(R - 1.2, 1.9, 0);
  g.add(elevFrame);

  return { group: g, chandelier, colliders };
}

// ---- Heliponto + Helicóptero Futurístico de Luxo Ultra-Realista com 6 HÉLICES ----
function buildHelipadAndSixBladeHeli(spec, mats) {
  const padGroup = new THREE.Group();
  padGroup.position.set(spec.x, spec.helipadY, spec.z);
  const R = spec.helipadR;
  const neonMat = new THREE.MeshBasicMaterial({ color: spec.neonA, toneMapped: false });

  // Laje circular do heliponto com marcação H luminosa
  const padDisc = new THREE.Mesh(new THREE.CylinderGeometry(R, R + 1.2, 1.2, 36), mats.padMat);
  padDisc.position.y = -0.6;
  const padRimGold = new THREE.Mesh(new THREE.TorusGeometry(R + 0.15, 0.32, 8, 36), mats.goldPolished);
  padRimGold.rotation.x = Math.PI / 2;
  padRimGold.position.y = 0.05;
  const padRimNeon = new THREE.Mesh(new THREE.TorusGeometry(R - 1.2, 0.14, 6, 36), neonMat);
  padRimNeon.rotation.x = Math.PI / 2;
  padRimNeon.position.y = 0.08;
  padGroup.add(padDisc, padRimGold, padRimNeon);

  // Luzes perimetrais do heliponto
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), i % 2 === 0 ? neonMat : mats.crystalGlow);
    led.position.set(Math.cos(a) * (R - 0.3), 0.25, Math.sin(a) * (R - 0.3));
    padGroup.add(led);
  }

  // Guarda-corpo baixo de vidro (com abertura leste para o elevador panorâmico)
  const guard = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.1, R - 0.1, 1.15, 32, 1, true, 0.28, Math.PI * 2 - 0.56), mats.glassClear);
  guard.position.y = 0.58;
  padGroup.add(guard);

  // ---- HELICÓPTERO FUTURÍSTICO DE LUXO 6 HÉLICES ("Aether-6 VIP") ----
  const heliMesh = new THREE.Group();
  heliMesh.position.set(spec.x, spec.helipadY, spec.z);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x24344d, metalness: 0.82, roughness: 0.18, emissive: spec.heliBody, emissiveIntensity: 0.22 });
  const trimGold = mats.goldPolished;
  const glassCanopy = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.88, roughness: 0.08, emissive: 0x0c4a6e, emissiveIntensity: 0.45, transparent: true, opacity: 0.74 });

  // Fuselagem aerodinâmica multi-segmento
  const fuselage = new THREE.Mesh(new THREE.SphereGeometry(1.65, 20, 14), bodyMat);
  fuselage.scale.set(1.05, 0.92, 2.55);
  fuselage.position.set(0, 1.65, 0.35);
  const noseCone = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.4, 16), bodyMat);
  noseCone.rotation.x = Math.PI / 2;
  noseCone.scale.set(1.15, 1.0, 0.72);
  noseCone.position.set(0, 1.38, 4.15);
  const bellyFairing = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.42, 4.6), trimGold);
  bellyFairing.position.set(0, 0.82, 0.4);
  // Faixas laterais de luxo em ouro e neon
  const sideStripeL = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.18, 4.4), trimGold);
  sideStripeL.position.set(-1.72, 1.52, 0.3);
  const sideStripeR = sideStripeL.clone();
  sideStripeR.position.x = 1.72;
  const neonStripeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 3.8), neonMat);
  neonStripeL.position.set(-1.74, 1.32, 0.35);
  const neonStripeR = neonStripeL.clone();
  neonStripeR.position.x = 1.74;
  heliMesh.add(fuselage, noseCone, bellyFairing, sideStripeL, sideStripeR, neonStripeL, neonStripeR);

  // Cockpit panorâmico escurecido + console holográfico interno + assentos VIP
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.52, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), glassCanopy);
  canopy.scale.set(1.02, 0.85, 1.95);
  canopy.position.set(0, 1.82, 1.55);
  const seatL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.75, 0.55), mats.sofaCream);
  seatL.position.set(-0.52, 1.55, 1.55);
  const seatR = seatL.clone(); seatR.position.x = 0.52;
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.32, 0.45), neonMat);
  dash.position.set(0, 1.52, 2.55);
  heliMesh.add(canopy, seatL, seatR, dash);

  // Duas turbinas superiores de alta potência + pós-queimadores (acendem no TURBO!)
  const flames = [];
  for (const sx of [-0.68, 0.68]) {
    const nac = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 2.8, 12), bodyMat);
    nac.rotation.x = Math.PI / 2;
    nac.position.set(sx, 2.75, -0.35);
    const intake = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.08, 6, 16), trimGold);
    intake.position.set(sx, 2.75, 1.05);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.55, 12), mats.chrome);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(sx, 2.75, -1.95);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.34, 2.6, 10), new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.85, toneMapped: false }));
    flame.rotation.x = -Math.PI / 2;
    flame.position.set(sx, 2.75, -3.4);
    flame.visible = false;
    flames.push(flame);
    heliMesh.add(nac, intake, nozzle, flame);
  }

  // Esquis aerodinâmicos de pouso com amortecedores e estribos em ouro
  for (const sx of [-1.42, 1.42]) {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 5.4, 8), mats.chrome);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx, 0.12, 0.55);
    const tipUp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.75, 8), trimGold);
    tipUp.rotation.x = Math.PI / 3;
    tipUp.position.set(sx, 0.30, 3.45);
    for (const sz of [-0.95, 1.95]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.05, 8), trimGold);
      strut.position.set(sx * 0.82, 0.58, sz);
      strut.rotation.z = sx > 0 ? 0.35 : -0.35;
      heliMesh.add(strut);
    }
    heliMesh.add(skid, tipUp);
  }

  // Cauda aerodinâmica + estabilizadores + Fenestron (rotor de cauda carenado)
  const tailBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.78, 6.4, 12), bodyMat);
  tailBoom.rotation.x = Math.PI / 2;
  tailBoom.position.set(0, 1.92, -4.65);
  const tailGoldBand = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.07, 6, 16), trimGold);
  tailGoldBand.position.set(0, 1.92, -4.2);
  const hStab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 0.82), bodyMat);
  hStab.position.set(0, 1.95, -6.1);
  const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.3, 1.35), bodyMat);
  vFin.position.set(0, 2.65, -7.7);
  vFin.rotation.x = -0.22;
  const fenestronRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.14, 8, 20), trimGold);
  fenestronRing.rotation.y = Math.PI / 2;
  fenestronRing.position.set(0, 2.15, -7.75);
  const tailRotor = new THREE.Group();
  tailRotor.position.set(0, 2.15, -7.75);
  for (let i = 0; i < 6; i++) {
    const tb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.56), mats.chrome);
    tb.rotation.x = (i / 6) * Math.PI * 2;
    tailRotor.add(tb);
  }
  heliMesh.add(tailBoom, tailGoldBand, hStab, vFin, fenestronRing, tailRotor);

  // ---- ROTOR PRINCIPAL COM EXATAMENTE 6 HÉLICES DISTINTAS E DETALHADAS ----
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 0.95, 12), mats.chrome);
  mast.position.set(0, 3.25, 0.15);
  heliMesh.add(mast);

  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 3.72, 0.15);
  const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, 0.36, 16), trimGold);
  const hubDome = new THREE.Mesh(new THREE.SphereGeometry(0.52, 12, 8), bodyMat);
  hubDome.position.y = 0.18;
  mainRotor.add(hubCap, hubDome);

  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.22 });
  const blades = [];
  for (let i = 0; i < 6; i++) {
    const bg = new THREE.Group();
    bg.rotation.y = (i / 6) * Math.PI * 2;
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.85), trimGold);
    grip.position.z = 0.72;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.055, 5.4), bladeMat);
    blade.position.z = 3.55;
    const tipGold = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.065, 0.55), trimGold);
    tipGold.position.z = 5.95;
    const tipNeon = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.07, 0.22), neonMat);
    tipNeon.position.z = 6.26;
    bg.add(grip, blade, tipGold, tipNeon);
    mainRotor.add(bg);
    blades.push(bg);
  }
  heliMesh.add(mainRotor);

  // Luzes aeronáuticas LED (bombordo vermelha, boreste verde, farol nariz, estrobo cauda)
  const navRed = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2233, toneMapped: false }));
  navRed.position.set(-1.62, 1.96, -6.1);
  const navGreen = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), new THREE.MeshBasicMaterial({ color: 0x00ff66, toneMapped: false }));
  navGreen.position.set(1.62, 1.96, -6.1);
  const noseLamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  noseLamp.position.set(0, 1.05, 5.25);
  const strobe = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  strobe.position.set(0, 3.82, -7.85);
  heliMesh.add(navRed, navGreen, noseLamp, strobe);

  return { padGroup, heliMesh, mainRotor, tailRotor, blades, flames, strobe };
}

export class Torres2088 {
  constructor(G) {
    this.G = G;
    this.mats = createSharedMaterials();
    this.root = new THREE.Group();
    this.towers = [];
    this.activeTower = null; // torre onde o jogador está em deck elevado ou elevador
    this.deck = 'ground';    // 'ground' | 'penthouse' | 'helipad'
    this._deckVy = 0;
    this._t = 0;
    this._keys = { shift: false };
    this._audio = { ctx: null, rotorOsc: null, rotorGain: null };

    // Estado do Elevador Panorâmico
    this.elev = {
      riding: false,
      tower: null,
      y: 0.3,
      fromY: 0.3,
      targetY: 0.3,
      targetFloor: 'ground',
      progress: 1,
      duration: 3.5,
    };

    // Estado do Helicóptero de 6 Hélices + Manobras Radicais
    this.heli = {
      active: false,
      tower: null,
      x: 0, y: 0, z: 0,
      vx: 0, vy: 0, vz: 0,
      h: 0,
      pitch: 0,
      roll: 0,
      turbo: false,
      stunt: null, // { type: 'roll'|'loop'|'whip', t: 0, dur: 1.25, startH: 0, startY: 0 }
      keys: { up: false, down: false },
    };

    this.nearElevTower = null;
    this.nearHeliTower = null;
    this.elevMenuOpen = false;
    this.elevMenuTower = null;

    this._buildAll();
    this._registerHooks();
    this._buildUI();
    this._bindKeys();
  }

  _buildAll() {
    // 1) Plataforma oceânica futurística sobre o mar
    this.platformGroup = buildOceanPlatform(this.mats);
    this.root.add(this.platformGroup);

    // 2) As 8 Torres Futurísticas Únicas com Saguão de Ouro, Elevador, Cobertura Mobiliada e Helicóptero 6 Hélices
    for (const spec of TOWERS_2088) {
      const ext = buildTowerExterior(spec, this.mats);
      const lobby = buildLuxuryGoldLobby(spec, this.mats);
      const pent = buildLuxuryPenthouse(spec, this.mats);
      const heli = buildHelipadAndSixBladeHeli(spec, this.mats);

      // Cobertura fica oculta quando jogador está longe (ganho de FPS), saguão visível sempre por perto
      pent.group.visible = false;

      this.root.add(ext.group, lobby.group, pent.group, heli.padGroup, heli.heliMesh);

      const tObj = {
        spec,
        ext,
        lobby,
        pent,
        heli,
        shaftX: spec.x + ext.shaftOffset,
        shaftZ: spec.z,
        heliPos: { x: spec.x, y: spec.helipadY, z: spec.z, h: 0 },
      };
      this.towers.push(tObj);

      // Colisões externas do térreo (deixando o grande portal Sul de 10m totalmente livre para o avatar entrar!)
      const R = spec.baseR;
      const mH = spec.lobbyH;
      addBox(spec.x - R - 0.8, spec.z - R - 0.8, spec.x - R + 1.4, spec.z + R + 0.8, mH); // Oeste
      addBox(spec.x + R - 1.4, spec.z - R - 0.8, spec.x + R + 0.8, spec.z + R + 0.8, mH); // Leste
      addBox(spec.x - R, spec.z - R - 0.8, spec.x + R, spec.z - R + 1.4, mH);             // Norte
      addBox(spec.x - R, spec.z + R - 1.4, spec.x - 5.4, spec.z + R + 0.8, mH);           // Sul-Oeste
      addBox(spec.x + 5.4, spec.z + R - 1.4, spec.x + R, spec.z + R + 0.8, mH);           // Sul-Leste
      // Corpo aéreo da torre (para helicópteros/aviões respeitarem a estrutura)
      addBox(spec.x - 16, spec.z - 16, spec.x + 16, spec.z + 16, spec.penthouseY - 4, false, mH + 1);
      // Pedestal central da escultura de ouro no saguão
      addBox(spec.x - 2.3, spec.z - 3.8, spec.x + 2.3, spec.z + 0.8, 2.2);
    }

    this.G.scene.add(this.root);
  }

  _registerHooks() {
    const P = PLATFORM_2088;
    // Chão sólido da plataforma oceânica sobre o mar
    HOOKS.grounds.push((x, z) => {
      if (x >= P.x0 && x <= P.x1 && z >= P.z0 && z <= P.z1) return P.y;
      return null;
    });
    // Aderência numérica (nunca string!) para carros/avatar na plataforma
    HOOKS.surfs.push((x, z) => {
      if (x >= P.x0 && x <= P.x1 && z >= P.z0 && z <= P.z1) return 1.0;
      return null;
    });
    // Desenho no mapa/minimapa
    HOOKS.map.push((g, X, Z) => {
      g.save();
      const x0 = X(P.x0), z0 = Z(P.z0), x1 = X(P.x1), z1 = Z(P.z1);
      g.fillStyle = 'rgba(20, 32, 54, 0.88)';
      g.strokeStyle = '#00f0ff';
      g.lineWidth = 1.6;
      g.fillRect(x0, z0, x1 - x0, z1 - z0);
      g.strokeRect(x0, z0, x1 - x0, z1 - z0);
      for (const t of this.towers) {
        const px = X(t.spec.x), pz = Z(t.spec.z);
        g.fillStyle = t.spec.accentHex;
        g.strokeStyle = '#ffd166';
        g.lineWidth = 1.4;
        g.beginPath();
        g.arc(px, pz, 4.5, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
      g.restore();
    });

    LANDMARKS.push({
      id: 'distrito2088',
      name: 'Distrito Oceânico · 8 Torres 2088',
      x: -360, z: -742, r: 35,
      look: [-360, 180, -830],
    });
    try { this.G.ui && this.G.ui.refreshMap && this.G.ui.refreshMap(); } catch { }
  }

  _ensureAudio() {
    if (this._audio.ctx) return this._audio.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { this._audio.ctx = new AC(); } catch { return null; }
    return this._audio.ctx;
  }

  _playTone(f1, f2, dur = 0.25, gainPeak = 0.05) {
    const ctx = this._ensureAudio();
    if (!ctx) return;
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch { } }
    try {
      const now = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f1, now);
      o.frequency.exponentialRampToValueAtTime(f2, now + dur * 0.7);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gainPeak, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(now); o.stop(now + dur + 0.02);
    } catch { }
  }

  _updateHeliAudio(active, spool) {
    if (!active) {
      if (this._audio.rotorGain && this._audio.ctx) {
        try { this._audio.rotorGain.gain.setTargetAtTime(0.0001, this._audio.ctx.currentTime, 0.08); } catch { }
      }
      return;
    }
    const ctx = this._ensureAudio();
    if (!ctx) return;
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch { } }
    if (!this._audio.rotorOsc) {
      try {
        const osc = ctx.createOscillator();
        const filt = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.value = 38;
        filt.type = 'lowpass';
        filt.frequency.value = 210;
        gain.gain.value = 0.0001;
        osc.connect(filt); filt.connect(gain); gain.connect(ctx.destination);
        osc.start();
        this._audio.rotorOsc = osc;
        this._audio.rotorGain = gain;
      } catch { return; }
    }
    try {
      const now = ctx.currentTime;
      this._audio.rotorOsc.frequency.setTargetAtTime(30 + spool * 38, now, 0.06);
      this._audio.rotorGain.gain.setTargetAtTime(0.032 * spool, now, 0.08);
    } catch { }
  }

  // ---- UI 100% DOM API (Elevador Panorâmico + HUD de Voo e Manobras Radicais) ----
  _buildUI() {
    if (!document.getElementById('torres2088-css')) {
      const st = document.createElement('style');
      st.id = 'torres2088-css';
      st.textContent = [
        '.t88-prompt{position:fixed;bottom:92px;left:50%;transform:translateX(-50%);background:rgba(10,16,30,.92);color:#ffd166;border:1.5px solid #ffd166;border-radius:14px;padding:9px 18px;font:700 14px/1.2 system-ui,sans-serif;z-index:860;cursor:pointer;box-shadow:0 6px 24px rgba(0,0,0,.55);}',
        '.t88-status{position:fixed;bottom:54px;left:50%;transform:translateX(-50%);background:rgba(10,16,30,.86);color:#e2f8ff;border:1.5px solid #00f0ff;border-radius:12px;padding:6px 14px;font:600 13px/1.25 system-ui,sans-serif;z-index:850;text-align:center;pointer-events:none;}',
        '.t88-modal{position:fixed;inset:0;background:rgba(4,8,18,.72);display:flex;align-items:center;justify-content:center;z-index:940;}',
        '.t88-modal[hidden]{display:none;}',
        '.t88-card{background:linear-gradient(155deg,#0d172a,#17243d);border:2px solid #ffd166;border-radius:18px;padding:18px 20px;min-width:290px;max-width:92vw;color:#f8fafc;font-family:system-ui,sans-serif;box-shadow:0 14px 44px rgba(0,0,0,.7);}',
        '.t88-title{font:800 16px/1.2 system-ui,sans-serif;color:#ffd166;margin:0 0 6px;}',
        '.t88-sub{font:500 12px/1.3 system-ui,sans-serif;color:#94d8f8;margin:0 0 12px;}',
        '.t88-btn{display:block;width:100%;margin:7px 0;padding:11px 14px;border-radius:11px;border:1.5px solid #00f0ff;background:rgba(0,240,255,.12);color:#fff;font:700 14px/1.2 system-ui,sans-serif;cursor:pointer;text-align:left;}',
        '.t88-btn:hover{background:rgba(255,209,102,.22);border-color:#ffd166;}',
        '.t88-heli{position:fixed;left:12px;bottom:252px;transform:none;display:grid;grid-template-columns:repeat(2,auto);gap:6px;align-items:center;justify-items:stretch;background:transparent;border:0;padding:0;z-index:880;max-width:46vw;font-family:system-ui,sans-serif;pointer-events:auto;}',
        '.t88-heli[hidden]{display:none;}',
        '.t88-hstat{grid-column:1 / -1;color:#ffe08a;font:800 12px/1.2 system-ui,sans-serif;padding:4px 9px;border-radius:999px;background:rgba(10,18,36,.28);border:1px solid rgba(255,255,255,.35);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);text-shadow:0 1px 3px #000,0 0 4px #000;text-align:center;pointer-events:none;}',
        '.t88-hbtn{min-height:36px;padding:8px 10px;border-radius:11px;border:1px solid rgba(255,255,255,.35);background:rgba(10,18,36,.28);color:#fff;font:800 12px/1 system-ui,sans-serif;cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:manipulation;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);text-shadow:0 1px 3px #000,0 0 4px #000;white-space:nowrap;}',
        '.t88-hbtn.gold{border-color:rgba(255,209,102,.6);color:#ffe89e;}',
        '.t88-hbtn.exit{border-color:rgba(255,120,140,.65);color:#ffd6de;}',
        '.t88-hbtn:active{background:rgba(0,240,255,.32);}',
        'body.touch .t88-heli{left:10px;bottom:14px;gap:5px;max-width:48vw;}',
        'body.touch .t88-hbtn{min-height:34px;padding:7px 8px;font-size:11.5px;}',
        'body.touch.t88-flying #stick,body.touch.t88-flying #stickZone,body.touch.t88-flying #btns,body.t88-flying #prancha517,body.t88-flying #t88TpBtn{display:none!important;}',
        '.t88-rstick{position:fixed;right:18px;bottom:18px;width:124px;height:124px;border-radius:50%;z-index:881;pointer-events:auto;touch-action:none;background:radial-gradient(circle at 50% 42%,rgba(22,36,60,.26),rgba(8,14,26,.30));border:2px solid rgba(255,255,255,.38);box-shadow:0 0 14px rgba(0,240,255,.28);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);user-select:none;-webkit-user-select:none;}',
        '.t88-rstick[hidden]{display:none!important;}',
        '.t88-rknob{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:radial-gradient(circle at 35% 32%,rgba(255,246,214,.85),rgba(255,209,102,.6) 45%,rgba(92,60,14,.55) 100%);border:2px solid rgba(255,255,255,.7);pointer-events:none;}',
        '.t88-rlbl{position:absolute;left:50%;bottom:-18px;transform:translateX(-50%);white-space:nowrap;color:#eaf8ff;font:700 10.5px/1 system-ui,sans-serif;text-shadow:0 1px 3px #000;pointer-events:none;}',
        '@media(max-height:440px){.t88-rstick{width:100px;height:100px;right:14px;bottom:12px}.t88-rknob{width:44px;height:44px;margin:-22px 0 0 -22px}}',
        '.t88-tp{position:fixed;z-index:46;pointer-events:auto;touch-action:manipulation;display:flex;align-items:center;gap:6px;min-height:42px;padding:8px 14px;border-radius:999px;border:2px solid #ffd166;background:linear-gradient(160deg,rgba(12,20,40,.94),rgba(20,34,64,.92));color:#ffe9a8;font:800 14px/1.1 system-ui,sans-serif;letter-spacing:.2px;white-space:nowrap;cursor:pointer;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;box-shadow:0 0 0 1.5px rgba(0,240,255,.55),0 0 16px rgba(0,240,255,.55),0 6px 20px rgba(0,0,0,.55);text-shadow:0 1px 3px rgba(0,0,0,.8);animation:t88tpPulse 2.4s ease-in-out infinite;}',
        '.t88-tp:hover,.t88-tp:active{background:linear-gradient(160deg,rgba(40,32,12,.96),rgba(20,40,70,.94));color:#fff6d6;transform:scale(1.03);}',
        '.t88-tp[hidden]{display:none!important;}',
        '@keyframes t88tpPulse{0%,100%{box-shadow:0 0 0 1.5px rgba(0,240,255,.55),0 0 14px rgba(0,240,255,.45),0 6px 20px rgba(0,0,0,.55);}50%{box-shadow:0 0 0 2px rgba(0,240,255,.85),0 0 24px rgba(0,240,255,.8),0 6px 20px rgba(0,0,0,.55);}}',
        'body.touch .t88-tp{min-height:40px;padding:8px 12px;font-size:13px;}',
        'body.tpHide .t88-tp,body.lojaOpen .t88-tp,body.pintOpen .t88-tp{display:none!important;}',
      ].join('');
      document.head.appendChild(st);
    }

    this.promptEl = makeEl('button', 't88-prompt', '');
    this.promptEl.hidden = true;
    this.promptEl.onclick = () => this.act();
    document.body.appendChild(this.promptEl);

    this.statusEl = makeEl('div', 't88-status', '');
    this.statusEl.hidden = true;
    document.body.appendChild(this.statusEl);

    // Modal do Elevador Panorâmico
    this.elevModal = makeEl('div', 't88-modal');
    this.elevModal.hidden = true;
    this.elevCard = makeEl('div', 't88-card');
    this.elevTitle = makeEl('h3', 't88-title', '🛗 Elevador Panorâmico');
    this.elevSub = makeEl('p', 't88-sub', 'Escolha o andar (vista 360°)');
    this.elevBtns = makeEl('div');
    const closeBtn = makeEl('button', 't88-btn', '✖ Fechar');
    closeBtn.style.borderColor = '#64748b';
    closeBtn.onclick = () => this.closeElevMenu();
    this.elevCard.append(this.elevTitle, this.elevSub, this.elevBtns, closeBtn);
    this.elevModal.appendChild(this.elevCard);
    this.elevModal.onclick = (e) => { if (e.target === this.elevModal) this.closeElevMenu(); };
    document.body.appendChild(this.elevModal);

    // HUD do Helicóptero 6 Hélices com Controles Fáceis & Manobras Radicais
    this.heliHud = makeEl('div', 't88-heli');
    this.heliHud.hidden = true;
    this.heliStat = makeEl('span', 't88-hstat', '🚁 6 Hélices · 0 km/h · 0m');

    const mkHold = (label, key) => {
      const b = makeEl('button', 't88-hbtn', label);
      const on = (e) => { e.preventDefault(); this.heli.keys[key] = true; };
      const off = () => { this.heli.keys[key] = false; };
      b.onpointerdown = on; b.onpointerup = off; b.onpointerleave = off; b.onpointercancel = off;
      return b;
    };
    const bUp = mkHold('⬆️ Subir [Space]', 'up');
    const bDn = mkHold('⬇️ Descer [Shift]', 'down');
    const bTurbo = makeEl('button', 't88-hbtn gold', '⚡ Turbo [T]');
    bTurbo.onclick = () => this.toggleTurbo();
    const bRoll = makeEl('button', 't88-hbtn gold', '🌀 Roll 360° [R]');
    bRoll.onclick = () => this.triggerStunt('roll');
    const bLoop = makeEl('button', 't88-hbtn gold', '🔁 Loop 360° [L]');
    bLoop.onclick = () => this.triggerStunt('loop');
    const bWhip = makeEl('button', 't88-hbtn gold', '↩️ Giro 180° [F]');
    bWhip.onclick = () => this.triggerStunt('whip');
    const bExit = makeEl('button', 't88-hbtn exit', '🚪 Sair [E]');
    bExit.onclick = () => this.exitHelicopter();

    this.heliHud.append(this.heliStat, bUp, bDn, bTurbo, bRoll, bLoop, bWhip, bExit);
    document.body.appendChild(this.heliHud);

    // Analógico de voo translúcido no lado DIREITO (toque/celular) enquanto pilota o helicóptero 6 hélices
    this.flyStick = { x: 0, y: 0, id: null };
    this.rStick = makeEl('div', 't88-rstick');
    this.rStick.id = 't88RStick';
    this.rStick.hidden = true;
    this.rKnob = makeEl('div', 't88-rknob');
    this.rStick.append(this.rKnob, makeEl('div', 't88-rlbl', 'Direção · Girar'));
    const rsMove = (e) => {
      const r = this.rStick.getBoundingClientRect();
      const R = Math.max(20, r.width * 0.36);
      let dx = (e.clientX - (r.left + r.width / 2)) / R;
      let dy = (e.clientY - (r.top + r.height / 2)) / R;
      const d = Math.hypot(dx, dy);
      if (d > 1) { dx /= d; dy /= d; }
      this.flyStick.x = Math.abs(dx) < 0.08 ? 0 : dx;
      this.flyStick.y = Math.abs(dy) < 0.08 ? 0 : -dy;
      this.rKnob.style.transform = 'translate(' + (dx * R).toFixed(1) + 'px,' + (dy * R).toFixed(1) + 'px)';
    };
    const rsEnd = (e) => {
      if (this.flyStick.id !== null && e && e.pointerId !== this.flyStick.id) return;
      this.flyStick.id = null; this.flyStick.x = 0; this.flyStick.y = 0;
      this.rKnob.style.transform = 'translate(0px,0px)';
    };
    this.rStick.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); e.preventDefault();
      this.flyStick.id = e.pointerId;
      try { this.rStick.setPointerCapture(e.pointerId); } catch { }
      rsMove(e);
    });
    this.rStick.addEventListener('pointermove', (e) => { if (this.flyStick.id === e.pointerId) { e.stopPropagation(); rsMove(e); } });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) this.rStick.addEventListener(ev, rsEnd);
    for (const ev of ['touchstart', 'mousedown', 'click']) this.rStick.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    document.body.appendChild(this.rStick);

    // Botão de teletransporte 1 clique para as 8 Torres 2088 (HUD, lado esquerdo)
    this.tpBtn = makeEl('button', 't88-tp', '🏙️ 8 Torres 2088');
    this.tpBtn.id = 't88TpBtn';
    this.tpBtn.type = 'button';
    this.tpBtn.title = 'Teletransportar para a entrada das 8 Torres 2088';
    this.tpBtn.setAttribute('aria-label', 'Teletransportar para as 8 Torres 2088');
    const tpStop = (e) => { e.stopPropagation(); };
    for (const ev of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'dblclick']) {
      this.tpBtn.addEventListener(ev, tpStop, { passive: true });
    }
    this.tpBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      e.preventDefault();
      const now = performance.now();
      if (this._tpLast && now - this._tpLast < 600) return;
      this._tpLast = now;
      this.teleportToOceanPlaza();
      try { this.tpBtn.blur(); } catch { }
    });
    // Pedido do Marquinhos: o botão NÃO fica mais solto na tela do jogo; vai para dentro do celular do jogo.
    this.tpBtn.hidden = true;
    this.tpBtn.style.setProperty('display', 'none', 'important');
    this._hookPhoneTorres();
    this._placeTpBtn();
    window.addEventListener('resize', () => this._placeTpBtn());
    window.addEventListener('orientationchange', () => setTimeout(() => this._placeTpBtn(), 250));
    this._tpTimer = setInterval(() => { try { this._placeTpBtn(); } catch { } }, 500);
  }

  // Adiciona o app 🏙️ 8 Torres 2088 na tela inicial do celular do jogo (mesmo padrão do links542)
  _hookPhoneTorres() {
    const ui = this.G && this.G.ui;
    if (!ui || !ui.phoneHome || ui._t88PhoneHooked) return;
    ui._t88PhoneHooked = true;
    const self = this;
    const origHome = ui.phoneHome.bind(ui);
    ui.phoneHome = () => {
      origHome();
      try {
        const apps = document.querySelector('#phBody .apps');
        if (!apps || apps.querySelector('[data-p="torres2088"]')) return;
        const btn = makeEl('button', 'app');
        btn.type = 'button';
        btn.id = 't88PhoneBtn';
        btn.dataset.p = 'torres2088';
        btn.setAttribute('aria-label', 'Teletransportar para as 8 Torres 2088');
        const ic = makeEl('i', null, '🏙️');
        ic.style.background = 'linear-gradient(135deg,#ffd166,#00c2d8)';
        btn.appendChild(ic);
        btn.appendChild(document.createTextNode('8 Torres 2088'));
        btn.setAttribute('aria-label', '8 Torres 2088: abrir a lista das torres');
        btn.onclick = () => { self._showPhonePanel(); };
        apps.insertBefore(btn, apps.firstChild); // no topo da grade, visível sem rolar
      } catch { }
    };
    const ph = document.getElementById('phone');
    if (ph && !ph.hidden && document.querySelector('#phBody .apps')) ui.phoneHome();
  }

  // Posiciona o botão sem cobrir minimapa, barra superior, botões do olho nem Correr/Prancha
  _placeTpBtn() {
    const b = this.tpBtn;
    if (!b) return;
    b.hidden = true; b.style.setProperty('display', 'none', 'important'); return; // botão solto desativado: fica só dentro do celular
    const G = this.G;
    const startEl = document.getElementById('start');
    const startVisible = !!(startEl && !startEl.hidden && getComputedStyle(startEl).display !== 'none');
    const show = !startVisible && !(G && G.started === false);
    if (b.hidden === show) b.hidden = !show;
    if (!show) return;
    const W = window.innerWidth, H = window.innerHeight;
    const rectOf = (id) => {
      const el = document.getElementById(id);
      if (!el || el.hidden) return null;
      const r = el.getBoundingClientRect();
      return r.width > 4 && r.height > 4 ? r : null;
    };
    const mr = rectOf('mapw');
    const er = rectOf('bEye3') || rectOf('bEye2') || rectOf('bClean');
    const bw = b.offsetWidth || 150, bh = b.offsetHeight || 42;
    let left = 12, top = 124;
    if (mr && mr.top > H * 0.45) {
      // Desktop: minimapa embaixo à esquerda → botão logo acima do minimapa
      left = mr.left;
      top = mr.top - bh - 10;
    } else if (mr) {
      // Toque: minimapa no alto à esquerda
      if (W > H && H < 560) {
        // Celular deitado: à direita do minimapa/olhos, no alto (abaixo fica o analógico)
        left = Math.max(mr.right, er ? er.right : 0) + 10;
        top = mr.top + 2;
      } else {
        // Celular em pé: logo abaixo do minimapa, acima do analógico
        left = Math.max(8, mr.left);
        top = mr.bottom + 10;
      }
    } else if (er) {
      left = 8;
      top = er.bottom + 10;
    }
    left = clamp(left, 6, Math.max(6, W - bw - 6));
    top = clamp(top, 6, Math.max(6, H - bh - 6));
    const ls = Math.round(left) + 'px', ts = Math.round(top) + 'px';
    if (b.style.left !== ls) b.style.left = ls;
    if (b.style.top !== ts) b.style.top = ts;
  }

  // t544: painel "8 Torres 2088" dentro da tela do celular (praça + as 8 torres com Saguão / Cobertura / Heliponto)
  _t544Css() {
    if (document.getElementById('t544css')) return;
    const st = makeEl('style'); st.id = 't544css';
    st.textContent = [
      '#phBody .t544{display:flex;flex-direction:column;gap:8px;padding:2px 2px 8px;min-width:0}',
      '#phBody .t544 h3{margin:2px 0 0;font-size:19px}',
      '#phBody .t544 .t544sub{margin:0;font-size:12.5px;opacity:.85;line-height:1.3}',
      '#phBody .t544 button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;box-sizing:border-box}',
      '#phBody .t544Plaza{min-height:42px;border-radius:14px;border:2px solid #ffd166;background:linear-gradient(135deg,rgba(255,209,102,.28),rgba(0,194,216,.24));font-weight:800;font-size:14px;padding:8px 10px;text-align:center}',
      '#phBody .t544List{display:flex;flex-direction:column;gap:7px;min-width:0}',
      '#phBody .t544Card{display:flex;flex-direction:column;gap:6px;min-width:0;background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.14);border-left:4px solid var(--c,#ffd166);border-radius:13px;padding:7px 8px}',
      '#phBody .t544Name{display:flex;align-items:center;gap:8px;min-width:0;min-height:34px;background:none;border:0;padding:2px 0;text-align:left;font-weight:800;font-size:14px}',
      '#phBody .t544Name span{overflow-wrap:anywhere}',
      '#phBody .t544Name em{margin-left:auto;font-style:normal;font-size:12px;opacity:.8;white-space:nowrap}',
      '#phBody .t544Acts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}',
      '#phBody .t544Act{min-height:36px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.28);font-size:12px;font-weight:700;padding:5px 3px;line-height:1.15}',
      '#phBody .t544 button:hover,#phBody .t544 button:focus-visible{outline:2px solid #ffd166;outline-offset:1px}',
      '#phBody .t544Card,#phBody .t544Acts,#phBody .t544Act{min-width:0}',
      '#phBody .t544Act{overflow-wrap:anywhere}',
      '@media(max-height:440px){#phBody .t544List{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}#phBody .t544 h3{font-size:17px}#phBody .t544Acts{grid-template-columns:minmax(0,1fr);gap:4px}#phBody .t544Act{min-height:30px;font-size:11.5px}#phBody .t544Name{flex-wrap:wrap}}',
    ].join('');
    document.head.appendChild(st);
  }

  _showPhonePanel() {
    const body = document.getElementById('phBody');
    if (!body) return;
    this._t544Css();
    const back = document.getElementById('phBack'); if (back) back.hidden = false;
    body.replaceChildren();
    const wrap = makeEl('div', 't544');
    wrap.id = 't544Panel';
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', '8 Torres 2088');
    wrap.appendChild(makeEl('h3', null, '🏙️ 8 Torres 2088'));
    wrap.appendChild(makeEl('p', 't544sub', 'Escolha para onde ir. O celular fecha e você volta a jogar.'));
    const plaza = makeEl('button', 't544Plaza', '🏖️ Praça das 8 Torres (entrada)');
    plaza.type = 'button';
    plaza.dataset.t88dest = 'plaza';
    plaza.addEventListener('click', (e) => { e.stopPropagation(); this._goFromPhone(() => this.teleportToOceanPlaza()); });
    wrap.appendChild(plaza);
    const list = makeEl('div', 't544List');
    TOWERS_2088.forEach((spec, i) => {
      const card = makeEl('div', 't544Card');
      card.dataset.tower = String(i);
      card.style.setProperty('--c', spec.accentHex || '#ffd166');
      const name = makeEl('button', 't544Name');
      name.type = 'button';
      name.dataset.t88opt = String(i);
      name.setAttribute('aria-label', spec.name + ': ir ao saguão');
      name.appendChild(makeEl('span', null, '🏙️ ' + spec.name));
      name.appendChild(makeEl('em', null, 'Saguão ›'));
      name.addEventListener('click', (e) => { e.stopPropagation(); this._goFromPhone(() => this.teleportTo(i, 'lobby')); });
      card.appendChild(name);
      const acts = makeEl('div', 't544Acts');
      for (const [dest, label] of [['lobby', '🏛️ Saguão'], ['penthouse', '🛋️ Cobertura'], ['helipad', '🚁 Heliponto']]) {
        const b = makeEl('button', 't544Act', label);
        b.type = 'button';
        b.dataset.t88dest = dest;
        b.dataset.tower = String(i);
        b.setAttribute('aria-label', spec.name + ': ' + label);
        b.addEventListener('click', (e) => { e.stopPropagation(); this._goFromPhone(() => this.teleportTo(i, dest)); });
        acts.appendChild(b);
      }
      card.appendChild(acts);
      list.appendChild(card);
    });
    wrap.appendChild(list);
    body.appendChild(wrap);
    body.scrollTop = 0;
  }

  // Fecha o celular, devolve o controle (sem pausa) e leva ao destino
  _goFromPhone(fn) {
    const G = this.G, ui = G && G.ui;
    try { if (ui && ui.closePhone) ui.closePhone(); } catch { }
    try { if (G) { G.phoneOpen = false; G.paused = false; G.camOverride = null; } } catch { }
    try { fn(); } catch { }
    try { if (G) G.paused = false; } catch { }
  }

  // Teleporte 1 clique: praça de entrada à beira-mar, de frente para as 8 torres
  teleportToOceanPlaza() {
    const p = this.G.player;
    if (!p) return false;
    const G = this.G;
    if (this.heli.active) this.exitHelicopter(true);
    try { if (p.vehicle && G.leaveCar) G.leaveCar(true); } catch { }
    try { if (G.jet && G.jet.on && G.jet.set) G.jet.set(false, true); } catch { }
    try { if (G.bail && G.bail.mode && G.bail.cancel) G.bail.cancel(); } catch { }
    this.elev.riding = false;
    this.closeElevMenu();
    this.activeTower = null;
    this.deck = 'ground';
    this._deckVy = 0;
    const x = -341, z = -728, h = Math.PI; // centro da praça sul, olhando para o norte (-Z) onde estão as torres
    if (G.teleport) {
      try { G.teleport(x, z, h); } catch { }
    }
    p.x = x; p.z = z; p.h = h;
    p.y = PLATFORM_2088.y;
    p.vx = 0; p.vy = 0; p.vz = 0; p.grounded = true;
    if (G.hero && G.hero.g) {
      G.hero.g.visible = true;
      G.hero.g.position.set(p.x, p.y, p.z);
      G.hero.g.rotation.set(0, h, 0);
    }
    G.camYaw = h;
    G.camPitch = -0.35; // quase nivelado, para as torres altas preencherem a visão
    try { if (G.snapCam) G.snapCam(); } catch { }
    G.camYaw = h;
    this._playTone(523.25, 1046.5, 0.35);
    if (G.ui && G.ui.toast) {
      G.ui.toast('🏙️ Você chegou às 8 Torres 2088! Entre no saguão de ouro, suba no elevador panorâmico até a cobertura e pilote o helicóptero de 6 hélices no heliponto.', 4600);
    }
    return true;
  }

  _bindKeys() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        this._keys.shift = true;
        if (this.heli.active) this.heli.keys.down = true;
      }
      if (!this.heli.active) return;
      if (e.code === 'Space' || e.code === 'KeyQ') this.heli.keys.up = true;
      if (e.code === 'KeyC' || e.code === 'ControlLeft') this.heli.keys.down = true;
      if (e.code === 'KeyT') this.toggleTurbo();
      if (e.code === 'KeyR') this.triggerStunt('roll');
      if (e.code === 'KeyL') this.triggerStunt('loop');
      if (e.code === 'KeyF') this.triggerStunt('whip');
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        this._keys.shift = false;
        this.heli.keys.down = false;
      }
      if (e.code === 'Space' || e.code === 'KeyQ') this.heli.keys.up = false;
      if (e.code === 'KeyC' || e.code === 'ControlLeft') this.heli.keys.down = false;
    });
  }

  // ---- Teleporte, Elevador Panorâmico & Helicóptero 6 Hélices ----
  teleportTo(towerIndex = 0, dest = 'plaza') {
    const t = this.towers[clamp(towerIndex | 0, 0, this.towers.length - 1)];
    const p = this.G.player;
    if (!t || !p) return false;
    if (p.vehicle && this.G.leaveCar) this.G.leaveCar(true);
    if (this.heli.active) this.exitHelicopter(true);
    this.elev.riding = false;
    this.closeElevMenu();

    if (dest === 'plaza') {
      this.activeTower = null;
      this.deck = 'ground';
      p.x = t.spec.x;
      p.z = t.spec.z + t.spec.baseR + 12;
      p.y = PLATFORM_2088.y;
      p.h = Math.PI;
    } else if (dest === 'lobby') {
      this.activeTower = t;
      this.deck = 'ground';
      p.x = t.spec.x;
      p.z = t.spec.z + t.spec.baseR - 7.5;
      p.y = PLATFORM_2088.y + 0.18;
      p.h = Math.PI;
    } else if (dest === 'penthouse') {
      this.activeTower = t;
      this.deck = 'penthouse';
      t.pent.group.visible = true;
      p.x = t.spec.x + 12.5;
      p.z = t.spec.z + 2.0;
      p.y = t.spec.penthouseY;
      p.h = -Math.PI / 2;
    } else if (dest === 'helipad') {
      this.activeTower = t;
      this.deck = 'helipad';
      p.x = t.spec.x + t.spec.helipadR - 5.2;
      p.z = t.spec.z;
      p.y = t.spec.helipadY;
      p.h = -Math.PI / 2;
    }
    p.vx = 0; p.vy = 0; p.vz = 0; p.grounded = true;
    this._deckVy = 0;
    if (this.G.hero && this.G.hero.g) {
      this.G.hero.g.position.set(p.x, p.y, p.z);
      this.G.hero.g.rotation.y = p.h;
    }
    return true;
  }

  openElevMenu(tower) {
    const t = tower || this.nearElevTower;
    if (!t) return;
    this.elevMenuTower = t;
    this.elevMenuOpen = true;
    this.elevTitle.textContent = '🛗 ' + t.spec.name;
    this.elevSub.textContent = 'Elevador Panorâmico 360° · Escolha o andar:';
    while (this.elevBtns.firstChild) this.elevBtns.removeChild(this.elevBtns.firstChild);

    const floors = [
      ['ground', '🏛️ Térreo · Saguão de Ouro (0m)'],
      ['penthouse', '🛋️ Cobertura · Apartamento de Luxo (' + t.spec.penthouseY + 'm)'],
      ['helipad', '🚁 Heliponto · Helicóptero 6 Hélices (' + t.spec.helipadY + 'm)'],
    ];
    for (const [id, label] of floors) {
      const b = makeEl('button', 't88-btn', label);
      b.onclick = () => { this.closeElevMenu(); this.rideElevator(t.spec.index, id); };
      this.elevBtns.appendChild(b);
    }
    this.elevModal.hidden = false;
  }

  closeElevMenu() {
    this.elevMenuOpen = false;
    this.elevModal.hidden = true;
  }

  rideElevator(towerIndex, targetFloor) {
    const t = this.towers[clamp(towerIndex | 0, 0, this.towers.length - 1)];
    const p = this.G.player;
    if (!t || !p) return false;
    if (p.vehicle && this.G.leaveCar) this.G.leaveCar(true);
    const curY = this.deck === 'helipad' ? t.spec.helipadY : this.deck === 'penthouse' ? t.spec.penthouseY : PLATFORM_2088.y + 0.25;
    const dstY = targetFloor === 'helipad' ? t.spec.helipadY : targetFloor === 'penthouse' ? t.spec.penthouseY : PLATFORM_2088.y + 0.25;
    if (targetFloor === 'penthouse') t.pent.group.visible = true;

    this.activeTower = t;
    this.elev.riding = true;
    this.elev.tower = t;
    this.elev.fromY = curY;
    this.elev.y = curY;
    this.elev.targetY = dstY;
    this.elev.targetFloor = targetFloor;
    this.elev.progress = 0;
    this.elev.duration = clamp(Math.abs(dstY - curY) / 145, 1.2, 4.2);
    p.x = t.shaftX;
    p.z = t.shaftZ;
    p.y = curY;
    this._playTone(523.25, 783.99, 0.30);
    return true;
  }

  enterHelicopter(towerIndex) {
    const t = towerIndex != null ? this.towers[clamp(towerIndex | 0, 0, this.towers.length - 1)] : this.nearHeliTower;
    const p = this.G.player;
    if (!t || !p) return false;
    if (p.vehicle && this.G.leaveCar) this.G.leaveCar(true);
    this.closeElevMenu();
    this.elev.riding = false;
    this.activeTower = t;
    this.heli.active = true;
    this.heli.tower = t;
    this.heli.x = t.heliPos.x;
    this.heli.y = t.heliPos.y;
    this.heli.z = t.heliPos.z;
    this.heli.vx = 0; this.heli.vy = 0; this.heli.vz = 0;
    this.heli.h = t.heliPos.h || 0;
    this.heli.pitch = 0;
    this.heli.roll = 0;
    this.heli.turbo = false;
    this.heli.stunt = null;
    if (this.G.hero && this.G.hero.g) this.G.hero.g.visible = false;
    this._playTone(320, 640, 0.35);
    if (this.G.ui && this.G.ui.toast) {
      this.G.ui.toast('🚁 Helicóptero 6 Hélices ativo! [T] Turbo · [R] Roll 360° · [L] Loop · [F] Giro 180°', 3200);
    }
    return true;
  }

  exitHelicopter(silent = false) {
    if (!this.heli.active) return;
    const t = this.heli.tower;
    const H = this.heli;
    const p = this.G.player;
    if (t) {
      t.heliPos.x = H.x;
      t.heliPos.y = H.y;
      t.heliPos.z = H.z;
      t.heliPos.h = H.h;
    }
    this.heli.active = false;
    this.heli.turbo = false;
    this.heli.stunt = null;
    this.heli.keys.up = false;
    this.heli.keys.down = false;
    this._updateHeliAudio(false, 0);
    if (t) {
      for (const fl of t.heli.flames) fl.visible = false;
      t.heli.heliMesh.rotation.set(0, H.h, 0);
    }
    if (p) {
      // Verifica se pousou no heliponto de alguma das 8 torres
      let landedTower = null;
      for (const tw of this.towers) {
        const d = Math.hypot(H.x - tw.spec.x, H.z - tw.spec.z);
        if (d < tw.spec.helipadR - 0.5 && Math.abs(H.y - tw.spec.helipadY) < 6) {
          landedTower = tw;
          break;
        }
      }
      if (landedTower) {
        this.activeTower = landedTower;
        this.deck = 'helipad';
        p.x = landedTower.spec.x + Math.min(landedTower.spec.helipadR - 4.5, 9.5);
        p.z = landedTower.spec.z;
        p.y = landedTower.spec.helipadY;
      } else {
        this.activeTower = null;
        this.deck = 'ground';
        p.x = H.x + 3.5;
        p.z = H.z;
        p.y = Math.max(surfaceY(p.x, p.z), WATER_Y + 0.5);
      }
      p.vx = 0; p.vy = 0; p.vz = 0; p.grounded = true;
      if (this.G.hero && this.G.hero.g) {
        this.G.hero.g.visible = true;
        this.G.hero.g.position.set(p.x, p.y, p.z);
      }
    }
    if (!silent) this._playTone(540, 320, 0.22);
  }

  toggleTurbo() {
    if (!this.heli.active) return false;
    this.heli.turbo = !this.heli.turbo;
    this._playTone(this.heli.turbo ? 420 : 620, this.heli.turbo ? 880 : 340, 0.25);
    return this.heli.turbo;
  }

  triggerStunt(type) {
    if (!this.heli.active) return false;
    if (this.heli.stunt) return false;
    const H = this.heli;
    // Garante margem de segurança de altitude para manobras radicais
    if (H.y < 24) H.y = 24;
    const dur = type === 'loop' ? 1.45 : type === 'roll' ? 1.15 : 0.85;
    H.stunt = { type, t: 0, dur, startH: H.h, startY: H.y };
    this._playTone(380, 960, 0.35, 0.06);
    if (this.G.ui && this.G.ui.toast) {
      const lbl = type === 'roll' ? '🌀 BARREL ROLL 360°!' : type === 'loop' ? '🔁 LOOPING 360°!' : '↩️ GIRO RADICAL 180°!';
      this.G.ui.toast(lbl, 1500);
    }
    return true;
  }

  // ---- Loop de Física, Movimento e Controles ----
  drive(dt, mx, my, input) {
    const p = this.G.player;
    if (!p) return false;

    // 1) Viagem no Elevador Panorâmico com giro 360°
    if (this.elev.riding) {
      if (Math.abs(mx) > 0.04) this.G.camYaw = (this.G.camYaw != null ? this.G.camYaw : Math.PI / 2) - mx * dt * 2.2;
      if (Math.abs(my) > 0.04) this.G.camPitch = clamp((this.G.camPitch != null ? this.G.camPitch : 0.08) - my * dt * 1.1, -0.45, 0.65);
      const yaw = this.G.camYaw != null ? this.G.camYaw : Math.PI / 2;
      p.h = yaw;
      if (this.G.hero && this.G.hero.g) {
        this.G.hero.g.rotation.y = yaw;
        if (this.G.hero.pose) this.G.hero.pose('idle', 0, dt);
      }
      return true;
    }

    // 2) Pilotagem do Helicóptero de Luxo 6 Hélices (fácil, estável + manobras radicais)
    if (this.heli.active && this.heli.tower) {
      const H = this.heli;
      const t = this.heli.tower;
      const ds = this.G && this.G.dualStick534 && this.G.dualStick534.active ? this.G.dualStick534 : null;
      const fs = this.flyStick || { x: 0, y: 0 };
      const fwd = clamp((my || 0) + (ds ? ds.ly : 0) + fs.y, -1, 1);
      const strafe = clamp(ds ? ds.lx : 0, -1, 1);
      const yawIn = clamp((mx || 0) + (ds ? ds.rx : 0) + fs.x, -1, 1);

      let stuntPitch = 0, stuntRoll = 0;
      if (H.stunt) {
        H.stunt.t += dt;
        const u = clamp(H.stunt.t / H.stunt.dur, 0, 1);
        const s = u * u * (3 - 2 * u);
        if (H.stunt.type === 'roll') {
          stuntRoll = u * Math.PI * 2;
          H.y += Math.sin(u * Math.PI) * 6.5 * dt;
        } else if (H.stunt.type === 'loop') {
          stuntPitch = -u * Math.PI * 2;
          const sinH = Math.sin(H.h), cosH = Math.cos(H.h);
          H.vx = sinH * 38;
          H.vz = cosH * 38;
          H.y = Math.max(22, H.stunt.startY + Math.sin(u * Math.PI) * 26);
        } else if (H.stunt.type === 'whip') {
          H.h = H.stunt.startH + s * Math.PI;
          stuntRoll = Math.sin(u * Math.PI) * 0.95;
        }
        if (u >= 1) H.stunt = null;
      } else {
        H.h -= yawIn * dt * 2.15;
      }

      const maxSpd = H.turbo ? 88 : 54;
      const sinH = Math.sin(H.h), cosH = Math.cos(H.h);
      const targetVx = (sinH * (H.turbo ? Math.max(fwd, 0.72) : fwd) - cosH * strafe * 0.7) * maxSpd;
      const targetVz = (cosH * (H.turbo ? Math.max(fwd, 0.72) : fwd) + sinH * strafe * 0.7) * maxSpd;
      // Auto-estabilização suave quando sem input (super fácil de pilotar!)
      const damp = (Math.abs(fwd) < 0.05 && Math.abs(strafe) < 0.05 && !H.turbo) ? 5.2 : 3.4;
      if (!H.stunt || H.stunt.type !== 'loop') {
        H.vx = lerp(H.vx, targetVx, clamp(dt * damp, 0, 1));
        H.vz = lerp(H.vz, targetVz, clamp(dt * damp, 0, 1));
      }

      const upPressed = H.keys.up || (input && input.jump);
      const dnPressed = H.keys.down;
      const climbIn = clamp((upPressed ? 1 : 0) - (dnPressed ? 1 : 0) + (ds ? ds.ry : 0), -1, 1);
      const targetVy = climbIn >= 0 ? climbIn * 28 : climbIn * 24;
      if (!H.stunt || H.stunt.type !== 'loop') {
        H.vy = lerp(H.vy, targetVy, clamp(dt * 4.5, 0, 1));
        H.y += H.vy * dt;
      }

      H.x = clamp(H.x + H.vx * dt, -1060, 1460);
      H.z = clamp(H.z + H.vz * dt, -1060, 1120);

      // Piso seguro: helipontos das 8 torres + chão/mar
      let floorY = Math.max(surfaceY(H.x, H.z), WATER_Y + 0.9);
      for (const tw of this.towers) {
        const dPad = Math.hypot(H.x - tw.spec.x, H.z - tw.spec.z);
        if (dPad < tw.spec.helipadR - 0.8 && H.y >= tw.spec.helipadY - 4.0) {
          floorY = Math.max(floorY, tw.spec.helipadY);
        }
      }
      if (H.y < floorY) {
        H.y = floorY;
        H.vy = 0;
        H.vx *= 0.84;
        H.vz *= 0.84;
      }
      if (H.y > 780) { H.y = 780; H.vy = 0; }

      const basePitch = lerp(H.pitch, (H.turbo ? 0.28 : fwd * 0.22), clamp(dt * 5.0, 0, 1));
      const baseRoll = lerp(H.roll, clamp(yawIn * 0.30 + strafe * 0.26, -0.45, 0.45), clamp(dt * 5.2, 0, 1));
      H.pitch = basePitch;
      H.roll = baseRoll;

      t.heli.heliMesh.position.set(H.x, H.y, H.z);
      t.heli.heliMesh.rotation.order = 'YXZ';
      t.heli.heliMesh.rotation.set(basePitch + stuntPitch, H.h, baseRoll + stuntRoll);
      for (const fl of t.heli.flames) {
        fl.visible = H.turbo || !!H.stunt;
        if (fl.visible) fl.scale.set(1, 0.85 + Math.sin(this._t * 40) * 0.25, 1);
      }

      p.x = H.x; p.y = H.y + 1.2; p.z = H.z; p.h = H.h;
      this._updateHeliAudio(true, clamp(0.5 + (H.turbo ? 0.45 : 0) + Math.hypot(H.vx, H.vy, H.vz) / 80, 0.5, 1.0));
      return true;
    }

    // 3) Caminhando na Cobertura Mobiliada ou no Heliponto de qualquer uma das 8 torres
    if ((this.deck === 'penthouse' || this.deck === 'helipad') && this.activeTower) {
      const t = this.activeTower;
      const camYaw = this.G.camYaw != null ? this.G.camYaw : p.h;
      const run = !!(this.G.sprintOn || this._keys.shift || (input && input.run));
      const spd = run ? 8.4 : 5.2;
      const fx = Math.sin(camYaw), fz = Math.cos(camYaw), rx = -fz, rz = fx;
      let mdx = fx * my + rx * mx, mdz = fz * my + rz * mx;
      const mdl = Math.hypot(mdx, mdz);
      let tvx = 0, tvz = 0;
      if (mdl > 0.05) {
        mdx /= mdl; mdz /= mdl;
        const mag = Math.min(1, mdl);
        tvx = mdx * spd * mag;
        tvz = mdz * spd * mag;
      }
      const acc = mdl > 0.05 ? 20 : 26;
      p.vx = lerp(p.vx || 0, tvx, clamp(dt * acc, 0, 1));
      p.vz = lerp(p.vz || 0, tvz, clamp(dt * acc, 0, 1));

      let nx = p.x + p.vx * dt;
      let nz = p.z + p.vz * dt;

      // Colisão circular da parede panorâmica / guarda-corpo
      const maxR = (this.deck === 'penthouse' ? t.spec.penthouseR : t.spec.helipadR) - 1.35;
      let lx = nx - t.spec.x;
      let lz = nz - t.spec.z;
      const dist = Math.hypot(lx, lz);
      if (dist > maxR) {
        const k = maxR / dist;
        lx *= k; lz *= k;
      }

      // Colisões com a mobília 3D da Cobertura (para circular suavemente sem travar nem atravessar)
      if (this.deck === 'penthouse') {
        for (const c of t.pent.colliders) {
          const dx = lx - c.x, dz = lz - c.z;
          const d = Math.hypot(dx, dz);
          const minD = c.r + 0.42;
          if (d < minD && d > 0.001) {
            lx = c.x + (dx / d) * minD;
            lz = c.z + (dz / d) * minD;
          }
        }
      }

      p.x = t.spec.x + lx;
      p.z = t.spec.z + lz;

      const floorY = this.deck === 'penthouse' ? t.spec.penthouseY : t.spec.helipadY;
      if (input && input.jump && p.grounded) {
        this._deckVy = 7.4;
        p.grounded = false;
      }
      this._deckVy -= 20 * dt;
      p.y += this._deckVy * dt;
      if (p.y <= floorY) {
        p.y = floorY;
        this._deckVy = 0;
        p.grounded = true;
      }

      const moveSpd = Math.hypot(p.vx, p.vz);
      if (moveSpd > 0.2) p.h = Math.atan2(p.vx, p.vz);
      if (this.G.hero && this.G.hero.g) {
        this.G.hero.g.position.set(p.x, p.y, p.z);
        this.G.hero.g.rotation.y = p.h;
        if (this.G.hero.pose) {
          const poseName = !p.grounded ? 'jump' : (moveSpd > 0.25 ? 'walk' : 'idle');
          this.G.hero.pose(poseName, Math.min(0.9, moveSpd / 5.5), dt);
        }
      }
      return true;
    }

    return false;
  }

  cam(camera, dt) {
    if (this.elev.riding && this.elev.tower) {
      const t = this.elev.tower;
      const yaw = this.G.camYaw != null ? this.G.camYaw : Math.PI / 2;
      const pit = clamp(this.G.camPitch != null ? this.G.camPitch : 0.08, -0.45, 0.65);
      const cx = t.shaftX, cy = this.elev.y + 1.85, cz = t.shaftZ;
      const targetPos = new THREE.Vector3(
        cx - Math.sin(yaw) * Math.cos(pit) * 2.0,
        cy + 0.35 + Math.sin(pit) * 1.1,
        cz - Math.cos(yaw) * Math.cos(pit) * 2.0
      );
      const lookAt = new THREE.Vector3(
        cx + Math.sin(yaw) * Math.cos(pit) * 60,
        cy - Math.sin(pit) * 32,
        cz + Math.cos(yaw) * Math.cos(pit) * 60
      );
      camera.position.lerp(targetPos, clamp(dt * 10, 0.25, 1));
      camera.lookAt(lookAt);
      return true;
    }
    if (this.heli.active) {
      const H = this.heli;
      const dist = H.turbo ? 19.5 : 16.5;
      const desired = new THREE.Vector3(
        H.x - Math.sin(H.h) * dist,
        H.y + 5.8,
        H.z - Math.cos(H.h) * dist
      );
      camera.position.lerp(desired, clamp(dt * 5.8, 0.14, 1));
      camera.lookAt(H.x + Math.sin(H.h) * 7, H.y + 1.8, H.z + Math.cos(H.h) * 7);
      return true;
    }
    return false;
  }

  act() {
    if (this.heli.active) { this.exitHelicopter(); return true; }
    if (this.elev.riding) return true;
    if (this.nearHeliTower) { this.enterHelicopter(this.nearHeliTower.spec.index); return true; }
    if (this.nearElevTower) { this.openElevMenu(this.nearElevTower); return true; }
    return false;
  }

  update(dt, t, camera) {
    this._t = t || (this._t + dt);
    const p = this.G.player;
    const cp = (camera && camera.position) || p;
    if (cp) {
      for (let i = 0; i < this.towers.length; i++) {
        const tw = this.towers[i];
        if (tw.lobby && tw.lobby.group) tw.lobby.group.visible = Math.hypot(cp.x - tw.spec.x, cp.z - tw.spec.z) < 240;
      }
    }

    // Animação dos rotores das 6 hélices, lustres de ouro, esculturas e faróis das antenas
    for (let i = 0; i < this.towers.length; i++) {
      const tw = this.towers[i];
      const isFlyingThis = this.heli.active && this.heli.tower === tw;
      const rotorSpd = isFlyingThis ? (this.heli.turbo ? 28 : 19) : 2.8;
      tw.heli.mainRotor.rotation.y += dt * rotorSpd;
      tw.heli.tailRotor.rotation.x += dt * rotorSpd * 2.2;
      tw.lobby.sculpture.rotation.y += dt * 0.45;
      tw.lobby.chandelier.rotation.y += dt * 0.15;
      if (tw.pent.group.visible) tw.pent.chandelier.rotation.y += dt * 0.16;
      const pulse = Math.sin(this._t * 4.5 + i) > 0.4 ? 1.35 : 0.65;
      tw.ext.beacon.scale.setScalar(pulse);
      tw.heli.strobe.scale.setScalar(Math.sin(this._t * 9.0 + i) > 0.65 ? 1.4 : 0.45);
    }

    // Progresso da viagem de elevador panorâmico
    if (this.elev.riding && this.elev.tower) {
      const tw = this.elev.tower;
      this.elev.progress = Math.min(1, this.elev.progress + dt / this.elev.duration);
      const u = this.elev.progress;
      const ease = u * u * (3 - 2 * u);
      this.elev.y = lerp(this.elev.fromY, this.elev.targetY, ease);
      tw.ext.cabin.position.y = this.elev.y - PLATFORM_2088.y;
      if (p) {
        p.x = tw.shaftX;
        p.z = tw.shaftZ;
        p.y = this.elev.y;
        if (this.G.hero && this.G.hero.g) this.G.hero.g.position.set(p.x, p.y, p.z);
      }
      if (this.elev.progress >= 1) {
        this.elev.riding = false;
        this.deck = this.elev.targetFloor;
        this._deckVy = 0;
        if (p) {
          if (this.deck === 'ground') {
            p.x = tw.spec.x + tw.spec.baseR - 4.5;
            p.z = tw.spec.z;
            p.y = PLATFORM_2088.y + 0.18;
          } else if (this.deck === 'penthouse') {
            tw.pent.group.visible = true;
            p.x = tw.spec.x + tw.spec.penthouseR - 4.5;
            p.z = tw.spec.z;
            p.y = tw.spec.penthouseY;
          } else if (this.deck === 'helipad') {
            p.x = tw.spec.x + tw.spec.helipadR - 4.5;
            p.z = tw.spec.z;
            p.y = tw.spec.helipadY;
          }
          p.h = -Math.PI / 2;
          if (this.G.hero && this.G.hero.g) this.G.hero.g.position.set(p.x, p.y, p.z);
        }
        this._playTone(783.99, 1046.5, 0.28);
      }
    }

    // Detecção de proximidade (Elevador Panorâmico & Helicóptero 6 Hélices) + visibilidade da Cobertura ativa
    this.nearElevTower = null;
    this.nearHeliTower = null;
    if (p && !this.heli.active && !this.elev.riding) {
      for (const tw of this.towers) {
        const dElev = Math.hypot(p.x - tw.shaftX, p.z - tw.shaftZ);
        const onValidY =
          Math.abs(p.y - PLATFORM_2088.y) < 3.5 ||
          Math.abs(p.y - tw.spec.penthouseY) < 4.5 ||
          Math.abs(p.y - tw.spec.helipadY) < 4.5;
        if (dElev < 7.2 && onValidY) {
          this.nearElevTower = tw;
          break;
        }
      }
      for (const tw of this.towers) {
        const dHeli = Math.hypot(p.x - tw.heliPos.x, p.z - tw.heliPos.z);
        if (dHeli < 7.5 && Math.abs(p.y - tw.heliPos.y) < 4.5) {
          this.nearHeliTower = tw;
          break;
        }
      }
      // Mantém visível a cobertura da torre ativa
      for (const tw of this.towers) {
        tw.pent.group.visible = (this.activeTower === tw && this.deck === 'penthouse');
      }
    }

    this._updateHUD();
  }

  _setFlyingUI(on) {
    const touch = document.body.classList.contains('touch');
    document.body.classList.toggle('t88-flying', !!on);
    if (this.rStick) {
      const show = !!on && touch;
      if (this.rStick.hidden === show) this.rStick.hidden = !show;
      if (!show && this.flyStick && (this.flyStick.x || this.flyStick.y || this.flyStick.id !== null)) {
        this.flyStick.id = null; this.flyStick.x = 0; this.flyStick.y = 0;
        this.rKnob.style.transform = 'translate(0px,0px)';
      }
    }
  }

  _updateHUD() {
    if (this.heli.active) {
      this.heliHud.hidden = false;
      this._setFlyingUI(true);
      this.statusEl.hidden = true;
      this.promptEl.hidden = true;
      const kmh = Math.round(Math.hypot(this.heli.vx, this.heli.vz) * 3.6);
      const alt = Math.max(0, Math.round(this.heli.y));
      const tag = this.heli.stunt ? ' · MANOBRA!' : this.heli.turbo ? ' · ⚡TURBO' : '';
      this.heliStat.textContent = '🚁 6 Hélices · ' + kmh + ' km/h · ' + alt + 'm' + tag;
      return;
    }
    this.heliHud.hidden = true;
    this._setFlyingUI(false);

    if (this.elev.riding && this.elev.tower) {
      this.statusEl.hidden = false;
      this.promptEl.hidden = true;
      this.statusEl.textContent = '🛗 ' + this.elev.tower.spec.name + ' · ' + Math.round(this.elev.y) + 'm · Vista 360°';
      return;
    }

    if (this.activeTower && this.deck === 'penthouse') {
      this.statusEl.hidden = false;
      this.statusEl.textContent = '🛋️ Cobertura de Luxo · ' + this.activeTower.spec.name + ' (' + this.activeTower.spec.penthouseY + 'm)';
    } else if (this.activeTower && this.deck === 'helipad') {
      this.statusEl.hidden = false;
      this.statusEl.textContent = '🚁 Heliponto · ' + this.activeTower.spec.name + ' (' + this.activeTower.spec.helipadY + 'm)';
    } else {
      this.statusEl.hidden = true;
    }

    if (this.elevMenuOpen) {
      this.promptEl.hidden = true;
      return;
    }
    if (this.nearHeliTower) {
      this.promptEl.textContent = '🚁 Pilotar Helicóptero 6 Hélices · ' + this.nearHeliTower.spec.name + ' [E]';
      this.promptEl.hidden = false;
    } else if (this.nearElevTower) {
      this.promptEl.textContent = '🛗 Elevador Panorâmico · ' + this.nearElevTower.spec.name + ' [E]';
      this.promptEl.hidden = false;
    } else {
      this.promptEl.hidden = true;
    }
  }

  getStats() {
    return {
      towerCount: this.towers.length,
      uniqueStyles: new Set(this.towers.map(t => t.spec.style)).size,
      platformBounds: PLATFORM_2088,
      heliRotorBlades: this.towers.map(t => t.heli.blades.length),
      penthouseColliders: this.towers.map(t => t.pent.colliders.length),
    };
  }
}
