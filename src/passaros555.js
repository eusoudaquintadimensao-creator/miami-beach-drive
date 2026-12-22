// t555: 100 Pássaros 3D de Miami Beach (10 espécies reais), bandos na areia que levantam voo
// quando o carro/jogador se aproxima, sons bioacústicos realistas (Web Audio) e 10 colecionáveis.
import * as THREE from 'three';
import { rng, clamp, lerp } from './util.js';
import { surfaceY, groundY, WATER_Y, onPier, BEACH } from './world.js';

export const STORAGE_KEY = 'passaros555_v1';
export const TOTAL_BIRDS = 100;
export const REWARD_PER_BIRD = 300;
export const COMPLETE_BONUS = 2000;

export const MIAMI_BIRDS = [
  {
    id: 'colhereiro',
    name: 'Colhereiro-rosado',
    sci: 'Platalea ajaja',
    emoji: '🩷',
    fact: 'O famoso pássaro rosa de Miami, com bico em colher para filtrar a água rasa.',
    zone: 'Areia da Praia Central',
    collectPos: [356, -20],
    scale: 1.05,
    flightStyle: 'flap',
    flapSpeed: 6.8,
    neckLen: 0.34,
    neckCurve: 0.14,
    legLen: 0.42,
    wingSpan: 0.88,
    tailLen: 0.24,
    beakType: 'spoon',
    colors: {
      body: 0xff6fa5,
      breast: 0xff9ec7,
      wing: 0xf43f7e,
      wingTip: 0xe11d64,
      head: 0xd9e8c5,
      neck: 0xffb3d1,
      beak: 0x9ca38c,
      legs: 0xe11d64,
      accent: 0xff2d78,
    },
  },
  {
    id: 'flamingo',
    name: 'Flamingo-americano',
    sci: 'Phoenicopterus ruber',
    emoji: '🦩',
    fact: 'Símbolo clássico de Miami Beach, de plumagem rosa-salmão e pescoço em S.',
    zone: 'Orla Sul · Lagoa',
    collectPos: [358, 360],
    scale: 1.18,
    flightStyle: 'flap',
    flapSpeed: 6.2,
    neckLen: 0.56,
    neckCurve: 0.28,
    legLen: 0.64,
    wingSpan: 0.96,
    tailLen: 0.22,
    beakType: 'curved',
    colors: {
      body: 0xff5277,
      breast: 0xff7597,
      wing: 0xf43f5e,
      wingTip: 0x1c1917,
      head: 0xff6b8b,
      neck: 0xff6384,
      beak: 0xffb4a2,
      beakTip: 0x18181b,
      legs: 0xfb7185,
      accent: 0xff3b6b,
    },
  },
  {
    id: 'garca',
    name: 'Garça-branca-grande',
    sci: 'Ardea alba',
    emoji: '🦢',
    fact: 'Elegante garça branca das praias e lagoas da Flórida, de bico amarelo vivo.',
    zone: 'Praia Norte',
    collectPos: [360, -380],
    scale: 1.14,
    flightStyle: 'glide',
    flapSpeed: 5.4,
    neckLen: 0.52,
    neckCurve: 0.26,
    legLen: 0.60,
    wingSpan: 1.02,
    tailLen: 0.24,
    beakType: 'long',
    colors: {
      body: 0xf8fafc,
      breast: 0xffffff,
      wing: 0xf1f5f9,
      wingTip: 0xe2e8f0,
      head: 0xffffff,
      neck: 0xf8fafc,
      beak: 0xfacc15,
      legs: 0x262930,
      accent: 0xfde047,
    },
  },
  {
    id: 'pelicano',
    name: 'Pelicano-pardo',
    sci: 'Pelecanus occidentalis',
    emoji: '🪶',
    fact: 'Voa em formação rente às ondas de Miami Beach e mergulha atrás de peixes.',
    zone: 'Píer da Praia',
    collectPos: [336, -299],
    scale: 1.24,
    flightStyle: 'glide',
    flapSpeed: 4.8,
    neckLen: 0.28,
    neckCurve: 0.14,
    legLen: 0.24,
    wingSpan: 1.18,
    tailLen: 0.26,
    beakType: 'pouch',
    colors: {
      body: 0x7c6f64,
      breast: 0x6b5f55,
      wing: 0x8d8074,
      wingTip: 0x3f3731,
      head: 0xfef3c7,
      neck: 0x5c3a21,
      beak: 0xb4a48a,
      pouch: 0x4b5563,
      legs: 0x3f3f46,
      accent: 0xf59e0b,
    },
  },
  {
    id: 'gaivota',
    name: 'Gaivota-alegre',
    sci: 'Leucophaeus atricilla',
    emoji: '🕊️',
    fact: 'Famosa pelo canto que parece uma risada alegre pelas praias da Flórida.',
    zone: 'Calçadão Central',
    collectPos: [320, 80],
    scale: 0.90,
    flightStyle: 'flap',
    flapSpeed: 7.4,
    neckLen: 0.14,
    neckCurve: 0.04,
    legLen: 0.22,
    wingSpan: 0.84,
    tailLen: 0.24,
    beakType: 'gull',
    colors: {
      body: 0xf8fafc,
      breast: 0xffffff,
      wing: 0x8e9aa8,
      wingTip: 0x1e293b,
      head: 0x23272f,
      neck: 0xf8fafc,
      beak: 0xd9483b,
      legs: 0x52342c,
      accent: 0xef4444,
    },
  },
  {
    id: 'fragata',
    name: 'Fragata-comum',
    sci: 'Fregata magnificens',
    emoji: '🦅',
    fact: 'Plana alto sobre o mar de Miami com asas angulares e papo vermelho vibrante.',
    zone: 'Ponta da Praia Sul',
    collectPos: [366, 510],
    scale: 1.18,
    flightStyle: 'soar',
    flapSpeed: 4.6,
    neckLen: 0.14,
    neckCurve: 0.03,
    legLen: 0.18,
    wingSpan: 1.32,
    tailLen: 0.48,
    forkTail: true,
    pouchChest: true,
    beakType: 'hook',
    colors: {
      body: 0x1b1d24,
      breast: 0x18181b,
      wing: 0x232630,
      wingTip: 0x0f1117,
      head: 0x1b1d24,
      neck: 0x1b1d24,
      beak: 0x94a3b8,
      pouch: 0xe11d48,
      legs: 0x334155,
      accent: 0xf43f5e,
    },
  },
  {
    id: 'ibis',
    name: 'Íbis-branco-americano',
    sci: 'Eudocimus albus',
    emoji: '🤍',
    fact: 'Muito comum nos parques e areias de Miami, com bico longo curvado coral.',
    zone: 'Calçadão Norte',
    collectPos: [320, -180],
    scale: 0.96,
    flightStyle: 'flap',
    flapSpeed: 7.2,
    neckLen: 0.28,
    neckCurve: 0.12,
    legLen: 0.38,
    wingSpan: 0.84,
    tailLen: 0.22,
    beakType: 'ibis',
    colors: {
      body: 0xf6f7f9,
      breast: 0xffffff,
      wing: 0xf1f5f9,
      wingTip: 0x111827,
      head: 0xf8fafc,
      neck: 0xf8fafc,
      beak: 0xf97316,
      legs: 0xfb7185,
      accent: 0xf97316,
    },
  },
  {
    id: 'trinta_reis',
    name: 'Trinta-réis-real',
    sci: 'Thalasseus maximus',
    emoji: '🐦',
    fact: 'Ave costeira ágil de topete preto e bico laranja que descansa em bandos na areia.',
    zone: 'Beira-mar Norte',
    collectPos: [372, -480],
    scale: 0.92,
    flightStyle: 'flap',
    flapSpeed: 7.8,
    neckLen: 0.14,
    neckCurve: 0.04,
    legLen: 0.20,
    wingSpan: 0.92,
    tailLen: 0.36,
    forkTail: true,
    crest: true,
    beakType: 'tern',
    colors: {
      body: 0xf8fafc,
      breast: 0xffffff,
      wing: 0xcbd5e1,
      wingTip: 0x64748b,
      head: 0xf8fafc,
      crest: 0x1e293b,
      neck: 0xf8fafc,
      beak: 0xf59e0b,
      legs: 0x1e293b,
      accent: 0xf59e0b,
    },
  },
  {
    id: 'aguia_pescadora',
    name: 'Águia-pescadora',
    sci: 'Pandion haliaetus',
    emoji: '🦅',
    fact: 'Sobrevoa a orla de Miami Beach procurando peixes com visão aguçada.',
    zone: 'Calçadão Sul',
    collectPos: [320, 240],
    scale: 1.15,
    flightStyle: 'soar',
    flapSpeed: 5.2,
    neckLen: 0.16,
    neckCurve: 0.05,
    legLen: 0.28,
    wingSpan: 1.24,
    tailLen: 0.34,
    eyeStripe: true,
    beakType: 'osprey',
    colors: {
      body: 0x4a3728,
      breast: 0xf8fafc,
      wing: 0x3b2c20,
      wingTip: 0x1c140e,
      head: 0xf8fafc,
      neck: 0xf8fafc,
      beak: 0x1e293b,
      legs: 0xcbd5e1,
      accent: 0x38bdf8,
    },
  },
  {
    id: 'arara',
    name: 'Arara-azul-e-amarela',
    sci: 'Ara ararauna',
    emoji: '🦜',
    fact: 'Espetáculo colorido nas palmeiras de Miami e Coral Gables, de cauda longa.',
    zone: 'Palmeiras · Ocean Drive',
    collectPos: [314, -90],
    scale: 1.04,
    flightStyle: 'flap',
    flapSpeed: 6.9,
    neckLen: 0.14,
    neckCurve: 0.04,
    legLen: 0.20,
    wingSpan: 0.96,
    tailLen: 0.68,
    beakType: 'macaw',
    colors: {
      body: 0x0ea5e9,
      breast: 0xfacc15,
      wing: 0x0284c7,
      wingTip: 0x1d4ed8,
      head: 0x22c55e,
      neck: 0x0ea5e9,
      beak: 0x18181b,
      legs: 0x475569,
      accent: 0xfacc15,
    },
  },
];

// Geometrias e materiais compartilhados (0 texturas extras, baixo draw overhead)
let _GEO = null;
const _MATS = new Map();

function getMat(hex, roughness = 0.68, metalness = 0.05, side = THREE.FrontSide) {
  const key = hex + '_' + roughness + '_' + metalness + '_' + side;
  let m = _MATS.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: hex, roughness, metalness, side });
    _MATS.set(key, m);
  }
  return m;
}

function getGeo() {
  if (_GEO) return _GEO;
  // Corpo fusiforme suave
  const body = new THREE.SphereGeometry(0.18, 10, 8);
  body.scale(0.86, 0.78, 1.85);

  const breast = new THREE.SphereGeometry(0.145, 8, 6);
  breast.scale(0.84, 0.74, 1.35);

  const head = new THREE.SphereGeometry(0.095, 8, 6);
  const eye = new THREE.SphereGeometry(0.017, 5, 4);
  const neck = new THREE.CylinderGeometry(0.036, 0.048, 1, 6);
  const leg = new THREE.CylinderGeometry(0.012, 0.010, 1, 5);
  const foot = new THREE.BoxGeometry(0.055, 0.012, 0.075);

  const beakCone = new THREE.ConeGeometry(0.032, 0.20, 6);
  beakCone.rotateX(Math.PI / 2);

  const beakSpoon = new THREE.CylinderGeometry(0.048, 0.022, 0.025, 8);
  beakSpoon.scale(1.0, 0.45, 1.35);

  const beakPouch = new THREE.SphereGeometry(0.068, 7, 5);
  beakPouch.scale(0.75, 0.95, 1.9);

  const pouchChest = new THREE.SphereGeometry(0.09, 7, 5);
  pouchChest.scale(0.9, 1.0, 1.15);

  const tail = new THREE.ConeGeometry(0.085, 1, 5);
  tail.rotateX(-Math.PI / 2);
  tail.scale(1.0, 0.24, 1.0);

  // Asa interna + ponta primária articuladas (pivô em x=0)
  const wingInner = new THREE.BoxGeometry(0.55, 0.028, 0.24);
  wingInner.translate(0.275, 0, -0.02);

  const wingTip = new THREE.ConeGeometry(0.125, 0.45, 4);
  wingTip.rotateZ(-Math.PI / 2);
  wingTip.scale(1.0, 0.22, 0.92);
  wingTip.translate(0.76, 0, -0.05);

  const ring = new THREE.TorusGeometry(1.18, 0.085, 8, 28);
  ring.rotateX(Math.PI / 2);

  const halo = new THREE.RingGeometry(0.55, 1.15, 24);
  halo.rotateX(-Math.PI / 2);

  _GEO = {
    body, breast, head, eye, neck, leg, foot,
    beakCone, beakSpoon, beakPouch, pouchChest,
    tail, wingInner, wingTip, ring, halo,
  };
  return _GEO;
}

// Constrói uma ave 3D bem trabalhada, articulada (asas, cabeça, pernas) e leve
function buildBird3D(spec) {
  const g = getGeo();
  const c = spec.colors;
  const root = new THREE.Group();

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const mBody = getMat(c.body, 0.65);
  const mBreast = getMat(c.breast, 0.68);
  const mWing = getMat(c.wing, 0.62);
  const mTip = getMat(c.wingTip, 0.62);
  const mHead = getMat(c.head, 0.65);
  const mNeck = getMat(c.neck, 0.66);
  const mBeak = getMat(c.beak, 0.42, 0.08);
  const mLegs = getMat(c.legs, 0.65);
  const mEye = getMat(0x111111, 0.2, 0.2);

  // Corpo principal
  const bodyMesh = new THREE.Mesh(g.body, mBody);
  bodyPivot.add(bodyMesh);

  // Peito / barriga contrastante
  const breastMesh = new THREE.Mesh(g.breast, mBreast);
  breastMesh.position.set(0, -0.055, 0.08);
  bodyPivot.add(breastMesh);

  // Papo vermelho (Fragata)
  if (spec.pouchChest && c.pouch) {
    const pm = new THREE.Mesh(g.pouchChest, getMat(c.pouch, 0.45));
    pm.position.set(0, -0.02, 0.27);
    bodyPivot.add(pm);
  }

  // Pescoço (pode ser em S para garça/flamingo)
  const neckBaseZ = 0.25;
  const neckBaseY = 0.05;
  const headPivot = new THREE.Group();

  if (spec.neckLen > 0.24) {
    const seg1Len = spec.neckLen * 0.54;
    const seg2Len = spec.neckLen * 0.54;
    const n1 = new THREE.Mesh(g.neck, mNeck);
    n1.scale.set(1, seg1Len, 1);
    n1.position.set(0, neckBaseY + seg1Len * 0.42, neckBaseZ + 0.04);
    n1.rotation.x = -0.35;
    bodyPivot.add(n1);

    const n2 = new THREE.Mesh(g.neck, mNeck);
    n2.scale.set(0.88, seg2Len, 0.88);
    n2.position.set(0, neckBaseY + seg1Len * 0.85 + seg2Len * 0.35, neckBaseZ - spec.neckCurve * 0.25);
    n2.rotation.x = 0.42;
    bodyPivot.add(n2);

    headPivot.position.set(0, neckBaseY + spec.neckLen * 0.92, neckBaseZ + 0.08);
  } else {
    const n1 = new THREE.Mesh(g.neck, mNeck);
    n1.scale.set(1.15, spec.neckLen, 1.15);
    n1.position.set(0, neckBaseY + spec.neckLen * 0.45, neckBaseZ + 0.03);
    n1.rotation.x = 0.25;
    bodyPivot.add(n1);

    headPivot.position.set(0, neckBaseY + spec.neckLen * 0.85, neckBaseZ + 0.07);
  }
  bodyPivot.add(headPivot);

  // Cabeça + olhos
  const headMesh = new THREE.Mesh(g.head, mHead);
  headPivot.add(headMesh);

  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(g.eye, mEye);
    eye.position.set(sx * 0.068, 0.022, 0.052);
    headPivot.add(eye);
  }

  // Topete (Trinta-réis)
  if (spec.crest && c.crest) {
    const cr = new THREE.Mesh(g.beakCone, getMat(c.crest, 0.6));
    cr.scale.set(1.1, 0.55, 0.95);
    cr.position.set(0, 0.075, -0.055);
    cr.rotation.x = -0.35;
    headPivot.add(cr);
  }

  // Faixa ocular (Águia-pescadora)
  if (spec.eyeStripe) {
    const mStripe = getMat(0x1c140e, 0.6);
    for (const sx of [-1, 1]) {
      const st = new THREE.Mesh(g.foot, mStripe);
      st.scale.set(0.4, 2.2, 1.6);
      st.position.set(sx * 0.076, 0.015, 0.01);
      headPivot.add(st);
    }
  }

  // Bico específico por espécie
  const bt = spec.beakType;
  if (bt === 'spoon') {
    const stem = new THREE.Mesh(g.beakCone, mBeak);
    stem.scale.set(0.85, 0.55, 1.55);
    stem.position.set(0, -0.01, 0.20);
    stem.rotation.x = 0.08;
    headPivot.add(stem);
    const tip = new THREE.Mesh(g.beakSpoon, mBeak);
    tip.position.set(0, -0.024, 0.34);
    headPivot.add(tip);
  } else if (bt === 'curved') {
    const b1 = new THREE.Mesh(g.beakCone, mBeak);
    b1.scale.set(1.05, 0.95, 0.78);
    b1.position.set(0, 0.005, 0.13);
    b1.rotation.x = 0.18;
    headPivot.add(b1);
    const b2 = new THREE.Mesh(g.beakCone, getMat(c.beakTip || 0x18181b, 0.35));
    b2.scale.set(0.85, 0.85, 0.72);
    b2.position.set(0, -0.055, 0.19);
    b2.rotation.x = 1.05;
    headPivot.add(b2);
  } else if (bt === 'pouch') {
    const upper = new THREE.Mesh(g.beakCone, mBeak);
    upper.scale.set(1.15, 0.75, 1.95);
    upper.position.set(0, 0.01, 0.24);
    headPivot.add(upper);
    const pouch = new THREE.Mesh(g.beakPouch, getMat(c.pouch || 0x4b5563, 0.55));
    pouch.position.set(0, -0.055, 0.20);
    headPivot.add(pouch);
  } else if (bt === 'ibis') {
    const b1 = new THREE.Mesh(g.beakCone, mBeak);
    b1.scale.set(0.65, 0.65, 1.15);
    b1.position.set(0, 0.0, 0.16);
    b1.rotation.x = 0.15;
    headPivot.add(b1);
    const b2 = new THREE.Mesh(g.beakCone, mBeak);
    b2.scale.set(0.45, 0.45, 1.05);
    b2.position.set(0, -0.065, 0.28);
    b2.rotation.x = 0.58;
    headPivot.add(b2);
  } else if (bt === 'macaw' || bt === 'osprey' || bt === 'hook') {
    const b1 = new THREE.Mesh(g.beakCone, mBeak);
    b1.scale.set(1.25, 1.35, 0.72);
    b1.position.set(0, 0.005, 0.12);
    b1.rotation.x = 0.28;
    headPivot.add(b1);
    const b2 = new THREE.Mesh(g.beakCone, mBeak);
    b2.scale.set(0.85, 0.9, 0.55);
    b2.position.set(0, -0.05, 0.15);
    b2.rotation.x = 1.25;
    headPivot.add(b2);
  } else if (bt === 'long') {
    const b = new THREE.Mesh(g.beakCone, mBeak);
    b.scale.set(0.82, 0.75, 1.55);
    b.position.set(0, 0.005, 0.21);
    headPivot.add(b);
  } else {
    const b = new THREE.Mesh(g.beakCone, mBeak);
    b.scale.set(0.85, 0.75, bt === 'tern' ? 1.18 : 0.92);
    b.position.set(0, 0.0, 0.15);
    headPivot.add(b);
  }

  // Cauda (simples ou bifurcada)
  if (spec.forkTail) {
    for (const sx of [-1, 1]) {
      const tf = new THREE.Mesh(g.tail, mTip);
      tf.scale.set(0.55, 1.0, spec.tailLen);
      tf.position.set(sx * 0.045, 0.01, -0.30 - spec.tailLen * 0.35);
      tf.rotation.y = sx * 0.22;
      bodyPivot.add(tf);
    }
  } else {
    const tl = new THREE.Mesh(g.tail, spec.id === 'arara' ? mWing : mBody);
    tl.scale.set(1.0, 1.0, spec.tailLen);
    tl.position.set(0, 0.01, -0.28 - spec.tailLen * 0.42);
    tl.rotation.x = -0.08;
    bodyPivot.add(tl);
  }

  // Asas articuladas (esquerda e direita)
  const wingL = new THREE.Group();
  wingL.position.set(0.11, 0.04, 0.04);
  const wli = new THREE.Mesh(g.wingInner, mWing);
  const wlt = new THREE.Mesh(g.wingTip, mTip);
  wingL.add(wli, wlt);
  wingL.scale.set(spec.wingSpan, 1, 1);
  bodyPivot.add(wingL);

  const wingR = new THREE.Group();
  wingR.position.set(-0.11, 0.04, 0.04);
  const wri = new THREE.Mesh(g.wingInner, mWing);
  const wrt = new THREE.Mesh(g.wingTip, mTip);
  wingR.add(wri, wrt);
  wingR.scale.set(-spec.wingSpan, 1, 1);
  bodyPivot.add(wingR);

  // Pernas articuladas (apoiam na areia; recolhem em voo)
  const legsPivot = new THREE.Group();
  legsPivot.position.set(0, -0.10, -0.02);
  for (const sx of [-1, 1]) {
    const lg = new THREE.Mesh(g.leg, mLegs);
    lg.scale.set(1, spec.legLen, 1);
    lg.position.set(sx * 0.055, -spec.legLen * 0.5, 0);
    legsPivot.add(lg);

    const ft = new THREE.Mesh(g.foot, mLegs);
    ft.position.set(sx * 0.055, -spec.legLen, 0.022);
    legsPivot.add(ft);
  }
  bodyPivot.add(legsPivot);

  // Altura exata do centro do corpo acima da areia quando pousado
  const visScale = spec.scale * 1.28;
  const standY = (0.10 + spec.legLen) * visScale;
  bodyPivot.position.y = standY / visScale;
  root.scale.setScalar(visScale);

  return { root, bodyPivot, headPivot, wingL, wingR, legsPivot, standY };
}

// Coordenadas dos 10 bandos na areia (faixa seca de Miami Beach: x 346..380, evitando píer/quadras)
const SAND_FLOCK_ANCHORS = [
  { x: 356, z: -490, speciesIdx: 7 }, // Trinta-réis-real
  { x: 360, z: -380, speciesIdx: 2 }, // Garça-branca-grande
  { x: 354, z: -230, speciesIdx: 4 }, // Gaivota-alegre
  { x: 362, z: -135, speciesIdx: 0 }, // Colhereiro-rosado
  { x: 358, z: -18,  speciesIdx: 0 }, // Colhereiro-rosado & companhia
  { x: 364, z: 68,   speciesIdx: 6 }, // Íbis-branco-americano
  { x: 356, z: 165,  speciesIdx: 3 }, // Pelicano-pardo
  { x: 366, z: 270,  speciesIdx: 1 }, // Flamingo-americano
  { x: 360, z: 390,  speciesIdx: 1 }, // Flamingo-americano
  { x: 368, z: 515,  speciesIdx: 2 }, // Garça-branca-grande
];

// Verifica se (x, z) é areia seca e livre para pouso
function safeSandPos(x, z) {
  let sx = clamp(x, 342, 381);
  let sz = clamp(z, -580, 580);
  // Evita o píer da praia (z ~ -302..-296)
  if (sz > -312 && sz < -286) sz = sz < -299 ? -316 : -282;
  // Evita as quadras de vôlei
  for (const c of BEACH.courts) {
    if (Math.abs(sx - c.x) < c.hw + 5 && Math.abs(sz - c.z) < c.hl + 5) {
      sx = c.x - c.hw - 8;
    }
  }
  const gy = groundY(sx, sz);
  if (gy < WATER_Y + 0.08) sx = 368;
  return { x: sx, z: sz, y: surfaceY(sx, sz) };
}

export class Passaros555 {
  constructor(G) {
    this.G = G;
    this.r = rng(55501);
    this.root = new THREE.Group();
    this.root.name = 'Passaros555Root';
    G.scene.add(this.root);

    this.birds = [];
    this.flocks = [];
    this.collectibles = [];
    this._audioCtx = null;
    this._lastSoundAt = 0;
    this._toastEl = null;
    this._toastTimer = 0;

    this.stats = {
      takeoffsTriggered: 0,
      soundsPlayed: 0,
      lastSoundSpecies: '',
      soundHistory: [],
    };

    this.state = this._loadState();

    this._buildFlocksAndBirds();
    this._buildCollectibles();
  }

  _loadState() {
    const def = { collected: [], bonusClaimed: false };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      const valid = new Set(MIAMI_BIRDS.map(b => b.id));
      const list = Array.isArray(parsed.collected)
        ? [...new Set(parsed.collected.filter(id => valid.has(id)))]
        : [];
      return { collected: list, bonusClaimed: !!parsed.bonusClaimed };
    } catch (_) {
      return def;
    }
  }

  _saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (_) {}
  }

  // ---- Criação dos 100 pássaros (10 de cada espécie): 55 na areia em 10 bandos + 45 voando em bandos
  _buildFlocksAndBirds() {
    const r = this.r;

    // Cria 10 bandos na areia (5 ou 6 pássaros cada = 55 no total)
    const sandCounts = [6, 6, 6, 6, 6, 5, 5, 5, 5, 5]; // soma = 55
    const speciesLeft = MIAMI_BIRDS.map(() => 10); // 10 de cada espécie -> 100 total

    // Aloca 55 pássaros para os bandos de areia priorizando espécies de praia/lagoa
    const sandPreferred = [0, 1, 2, 3, 4, 6, 7, 0, 1, 2, 4, 6, 7, 3, 5, 8, 9];
    let prefCursor = 0;

    for (let fi = 0; fi < SAND_FLOCK_ANCHORS.length; fi++) {
      const anc = SAND_FLOCK_ANCHORS[fi];
      const safe = safeSandPos(anc.x, anc.z);
      const flock = {
        id: 'sand_' + fi,
        kind: 'sand',
        x: safe.x,
        z: safe.z,
        homeX: safe.x,
        homeZ: safe.z,
        state: 'sand', // 'sand' | 'takeoff' | 'flying' | 'landing'
        timer: 20 + r() * 30,
        birds: [],
        mainSpeciesIdx: anc.speciesIdx,
      };
      this.flocks.push(flock);

      const n = sandCounts[fi];
      for (let j = 0; j < n; j++) {
        let spIdx = anc.speciesIdx;
        if (speciesLeft[spIdx] <= 0 || (j >= 3 && r() < 0.45)) {
          // Mistura natural de espécies costeiras quando necessário
          for (let tries = 0; tries < sandPreferred.length; tries++) {
            const cand = sandPreferred[(prefCursor++) % sandPreferred.length];
            if (speciesLeft[cand] > 0) { spIdx = cand; break; }
          }
          if (speciesLeft[spIdx] <= 0) {
            spIdx = speciesLeft.findIndex(c => c > 0);
          }
        }
        speciesLeft[spIdx]--;
        const spec = MIAMI_BIRDS[spIdx];
        const rig = buildBird3D(spec);
        this.root.add(rig.root);

        const ang = (j / n) * Math.PI * 2 + r() * 0.7;
        const dist = 1.6 + r() * 5.2;
        const sp = safeSandPos(safe.x + Math.cos(ang) * dist, safe.z + Math.sin(ang) * dist * 1.25);

        const bird = {
          idx: this.birds.length,
          spec,
          speciesId: spec.id,
          rig,
          flock,
          state: 'sand',
          x: sp.x,
          y: sp.y,
          z: sp.z,
          homeX: sp.x,
          homeZ: sp.z,
          targetX: sp.x,
          targetZ: sp.z,
          heading: r() * Math.PI * 2,
          vy: 0,
          vx: 0,
          vz: 0,
          speed: 7 + r() * 3.5,
          orbitAng: r() * Math.PI * 2,
          orbitRad: 18 + r() * 18,
          orbitH: 9 + r() * 10,
          phase: r() * Math.PI * 2,
          peckTimer: 1 + r() * 4,
          walkTimer: 2 + r() * 5,
          takeoffT: 0,
        };
        rig.root.position.set(bird.x, bird.y, bird.z);
        rig.root.rotation.y = bird.heading;
        this.birds.push(bird);
        flock.birds.push(bird);
      }
    }

    // Os 45 pássaros restantes voam em 9 bandos aéreos sobre a praia, calçadão e mar
    const airFlockZones = [
      { x: 350, z: -460, alt: 14, rad: 44, form: 'v' },
      { x: 375, z: -310, alt: 18, rad: 50, form: 'v' },
      { x: 345, z: -160, alt: 15, rad: 42, form: 'group' },
      { x: 385, z: -30,  alt: 21, rad: 56, form: 'v' },
      { x: 335, z: 95,   alt: 13, rad: 38, form: 'group' },
      { x: 370, z: 210,  alt: 19, rad: 48, form: 'v' },
      { x: 395, z: 340,  alt: 24, rad: 58, form: 'group' },
      { x: 348, z: 455,  alt: 16, rad: 45, form: 'v' },
      { x: 325, z: -55,  alt: 12, rad: 36, form: 'group' },
    ];

    const remainingSpecies = [];
    for (let s = 0; s < speciesLeft.length; s++) {
      for (let k = 0; k < speciesLeft[s]; k++) remainingSpecies.push(s);
    }

    for (let ai = 0; ai < airFlockZones.length; ai++) {
      const az = airFlockZones[ai];
      const flock = {
        id: 'air_' + ai,
        kind: 'air',
        x: az.x,
        z: az.z,
        homeX: az.x,
        homeZ: az.z,
        alt: az.alt,
        rad: az.rad,
        form: az.form,
        ang: (ai / airFlockZones.length) * Math.PI * 2,
        angSpd: (ai % 2 === 0 ? 1 : -1) * (0.16 + r() * 0.09),
        state: 'flying',
        timer: 999,
        birds: [],
        mainSpeciesIdx: remainingSpecies[0] || 0,
      };
      this.flocks.push(flock);

      for (let j = 0; j < 5 && remainingSpecies.length > 0; j++) {
        const spIdx = remainingSpecies.shift();
        const spec = MIAMI_BIRDS[spIdx];
        if (j === 0) flock.mainSpeciesIdx = spIdx;
        const rig = buildBird3D(spec);
        this.root.add(rig.root);

        // Posição relativa na formação em V ou grupo orgânico
        const side = j === 0 ? 0 : (j % 2 === 1 ? 1 : -1);
        const rank = Math.ceil(j / 2);
        const offSide = az.form === 'v' ? side * rank * 2.6 : (r() - 0.5) * 9;
        const offBack = az.form === 'v' ? -rank * 2.4 : (r() - 0.5) * 9;
        const offAlt = (r() - 0.5) * 2.6;

        const bx = az.x + Math.cos(flock.ang) * az.rad + offSide;
        const bz = az.z + Math.sin(flock.ang) * az.rad * 1.3 + offBack;
        const by = az.alt + offAlt;

        const bird = {
          idx: this.birds.length,
          spec,
          speciesId: spec.id,
          rig,
          flock,
          state: 'flying',
          x: bx,
          y: by,
          z: bz,
          homeX: bx,
          homeZ: bz,
          targetX: bx,
          targetZ: bz,
          heading: flock.ang + Math.PI / 2,
          vy: 0,
          vx: 0,
          vz: 0,
          speed: 10 + r() * 4,
          offSide,
          offBack,
          offAlt,
          orbitAng: r() * Math.PI * 2,
          orbitRad: az.rad,
          orbitH: by,
          phase: r() * Math.PI * 2,
          peckTimer: 0,
          walkTimer: 0,
          takeoffT: 0,
        };
        rig.root.position.set(bx, by, bz);
        rig.root.rotation.y = bird.heading;
        this.birds.push(bird);
        flock.birds.push(bird);
      }
    }
  }

  // ---- 10 Colecionáveis de Pássaros espalhados pela praia, calçadão e orla
  _buildCollectibles() {
    const g = getGeo();
    const collectedSet = new Set(this.state.collected);

    for (let i = 0; i < MIAMI_BIRDS.length; i++) {
      const spec = MIAMI_BIRDS[i];
      const cx = spec.collectPos[0];
      const cz = spec.collectPos[1];
      const cy = surfaceY(cx, cz);

      const holder = new THREE.Group();
      holder.position.set(cx, cy, cz);

      // Ave 3D colecionável em destaque
      const rig = buildBird3D(spec);
      rig.root.scale.setScalar(spec.scale * 1.65);
      rig.root.position.y = 0.55;
      holder.add(rig.root);

      // Anel luminoso + halo no chão (zero luz dinâmica extra)
      const accentHex = spec.colors.accent || 0xfacc15;
      const ringMat = new THREE.MeshBasicMaterial({
        color: accentHex,
        transparent: true,
        opacity: 0.88,
        toneMapped: false,
      });
      const ring = new THREE.Mesh(g.ring, ringMat);
      ring.position.y = 0.09;
      holder.add(ring);

      const haloMat = new THREE.MeshBasicMaterial({
        color: accentHex,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        toneMapped: false,
      });
      const halo = new THREE.Mesh(g.halo, haloMat);
      halo.position.y = 0.05;
      holder.add(halo);

      const collected = collectedSet.has(spec.id);
      holder.visible = !collected;
      this.root.add(holder);

      this.collectibles.push({
        idx: i,
        spec,
        id: spec.id,
        x: cx,
        y: cy,
        z: cz,
        holder,
        rig,
        ring,
        halo,
        collected,
        phase: i * 0.67,
      });
    }
  }

  // ---- Posição e velocidade atuais do jogador ou veículo
  _getPlayerInfo() {
    const p = this.G.player;
    if (!p) return { x: 0, y: 0, z: 0, speed: 0, inCar: false, honking: false };
    const v = p.vehicle;
    if (v) {
      const spd = Math.hypot(v.vx || 0, v.vz || 0) || Math.abs(v.vf || 0);
      return {
        x: v.x,
        y: v.y || 0,
        z: v.z,
        speed: spd,
        inCar: true,
        honking: !!(v.honking || this.G.hornOn),
      };
    }
    return {
      x: p.x,
      y: p.y || 0,
      z: p.z,
      speed: Math.hypot(p.vx || 0, p.vz || 0),
      inCar: false,
      honking: false,
    };
  }

  // ---- Sintetizador Bioacústico Web Audio (10 perfis distintos e realistas, 0 KB extra)
  _getAudioCtx() {
    const existing = this.G.audio && (this.G.audio.ctx || this.G.audio._ctx);
    if (existing) {
      if (existing.state === 'suspended') existing.resume().catch(() => {});
      return existing;
    }
    if (this._audioCtx) {
      if (this._audioCtx.state === 'suspended') this._audioCtx.resume().catch(() => {});
      return this._audioCtx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      this._audioCtx = new AC();
      if (this._audioCtx.state === 'suspended') this._audioCtx.resume().catch(() => {});
      return this._audioCtx;
    } catch (_) {
      return null;
    }
  }

  _burstNoise(ctx, t0, dur, filterFreq, q, gainVal, type = 'bandpass') {
    const len = Math.max(16, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filt = ctx.createBiquadFilter();
    filt.type = type;
    filt.frequency.setValueAtTime(filterFreq, t0);
    filt.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainVal, t0 + dur * 0.18);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(ctx.destination);
    src.start(t0);
  }

  _chirp(ctx, t0, dur, fStart, fEnd, type, gainVal, bpFreq, bpQ, fmFreq, fmDepth) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(fStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), t0 + dur);

    if (fmFreq && fmDepth) {
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = fmFreq;
      lg.gain.value = fmDepth;
      lfo.connect(lg);
      lg.connect(osc.frequency);
      lfo.start(t0);
      lfo.stop(t0 + dur + 0.02);
    }

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainVal, t0 + Math.min(0.03, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);

    if (bpFreq) {
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(bpFreq, t0);
      filt.Q.value = bpQ || 2.5;
      osc.connect(filt);
      filt.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  playBirdSound(speciesId, force = false) {
    const nowMs = performance.now();
    if (!force && nowMs - this._lastSoundAt < 900) return false;
    const spec = MIAMI_BIRDS.find(b => b.id === speciesId) || MIAMI_BIRDS[0];
    this._lastSoundAt = nowMs;
    this.stats.soundsPlayed++;
    this.stats.lastSoundSpecies = spec.id;
    this.stats.soundHistory.push(spec.id);
    if (this.stats.soundHistory.length > 30) this.stats.soundHistory.shift();

    const ctx = this._getAudioCtx();
    if (!ctx) return true;
    const now = ctx.currentTime + 0.01;

    try {
      switch (spec.id) {
        case 'gaivota': {
          // Risada aguda descendente ("ha-ha-ha-haaa!")
          const notes = [2350, 2120, 1900, 1680, 1460];
          notes.forEach((f, i) => {
            const t = now + i * 0.115;
            const d = i === notes.length - 1 ? 0.24 : 0.095;
            this._chirp(ctx, t, d, f, f * 0.78, 'sawtooth', 0.11, 1950, 3.2, 24, 38);
          });
          break;
        }
        case 'garca': {
          // Grasnido rouco grave ("fraaaank!")
          this._chirp(ctx, now, 0.42, 185, 132, 'sawtooth', 0.16, 760, 2.2, 48, 42);
          this._burstNoise(ctx, now + 0.02, 0.36, 840, 2.4, 0.12);
          break;
        }
        case 'colhereiro': {
          // Estalos suaves de bico + vocalização nasal baixa
          for (let i = 0; i < 3; i++) {
            this._burstNoise(ctx, now + i * 0.085, 0.045, 1550 - i * 160, 4.0, 0.13);
          }
          this._chirp(ctx, now + 0.28, 0.14, 290, 215, 'triangle', 0.12, 650, 2.8, 18, 16);
          this._chirp(ctx, now + 0.46, 0.16, 265, 195, 'triangle', 0.11, 620, 2.8, 18, 14);
          break;
        }
        case 'flamingo': {
          // Buzina nasal melódica em bando ("honk-honk!")
          this._chirp(ctx, now, 0.20, 470, 395, 'sawtooth', 0.13, 980, 3.5, 16, 18);
          this._chirp(ctx, now + 0.24, 0.24, 440, 360, 'sawtooth', 0.12, 920, 3.5, 14, 15);
          this._chirp(ctx, now + 0.08, 0.18, 520, 450, 'triangle', 0.07, 1050, 3.0, 0, 0);
          break;
        }
        case 'pelicano': {
          // Grunhido grave gutural + estalo de bico
          this._chirp(ctx, now, 0.32, 128, 92, 'sawtooth', 0.15, 420, 2.0, 32, 22);
          this._burstNoise(ctx, now + 0.04, 0.22, 480, 2.2, 0.09);
          this._burstNoise(ctx, now + 0.34, 0.055, 1180, 3.8, 0.14);
          break;
        }
        case 'fragata': {
          // Tamborilar seco do papo + guincho agudo
          for (let i = 0; i < 6; i++) {
            this._chirp(ctx, now + i * 0.052, 0.035, 340, 210, 'triangle', 0.11, 600, 3.0, 0, 0);
          }
          this._chirp(ctx, now + 0.34, 0.24, 2650, 1880, 'sine', 0.10, 2300, 2.6, 36, 55);
          break;
        }
        case 'ibis': {
          // "Honk" curto agudo repetido ("hunk-hunk-hunk")
          for (let i = 0; i < 3; i++) {
            this._chirp(ctx, now + i * 0.15, 0.11, 640 - i * 25, 510 - i * 20, 'sawtooth', 0.11, 1220, 3.4, 20, 22);
          }
          break;
        }
        case 'trinta_reis': {
          // Assobio agudo rasgado ("kreee-eer!")
          this._chirp(ctx, now, 0.26, 3150, 2350, 'sawtooth', 0.10, 2750, 3.2, 82, 95);
          this._chirp(ctx, now + 0.28, 0.19, 2550, 2100, 'triangle', 0.09, 2400, 2.8, 70, 65);
          break;
        }
        case 'aguia_pescadora': {
          // Sequência de assobios agudos claros ("kyew-kyew-kyew!")
          for (let i = 0; i < 4; i++) {
            const t = now + i * 0.135;
            this._chirp(ctx, t, 0.11, 2950 - i * 90, 2280 - i * 70, 'sine', 0.12, 0, 0, 12, 22);
            this._chirp(ctx, t, 0.10, 5800 - i * 160, 4500 - i * 120, 'sine', 0.035, 0, 0, 0, 0);
          }
          break;
        }
        case 'arara': {
          // Grito tropical forte e vibrante ("raaaak-raaaak!")
          for (let i = 0; i < 2; i++) {
            const t = now + i * 0.30;
            this._chirp(ctx, t, 0.24, 1060 - i * 70, 820 - i * 50, 'sawtooth', 0.14, 1580, 2.4, 65, 85);
            this._burstNoise(ctx, t + 0.02, 0.20, 1750, 2.6, 0.11);
          }
          break;
        }
      }
    } catch (_) {}
    return true;
  }

  // ---- Notificação limpa (zero innerHTML)
  _showToast(text, ms = 3600) {
    if (this.G.ui && typeof this.G.ui.toast === 'function') {
      try {
        this.G.ui.toast(text, ms);
        return;
      } catch (_) {}
    }
    if (!this._toastEl) {
      const el = document.createElement('div');
      el.style.cssText = 'position:fixed;top:72px;left:50%;transform:translateX(-50%);z-index:9000;' +
        'background:rgba(15,23,42,0.92);color:#f8fafc;border:1px solid rgba(250,204,21,0.55);' +
        'border-radius:14px;padding:9px 16px;font:600 13px/1.35 system-ui,sans-serif;' +
        'box-shadow:0 8px 24px rgba(0,0,0,0.45);pointer-events:none;max-width:90vw;text-align:center;';
      document.body.appendChild(el);
      this._toastEl = el;
    }
    this._toastEl.textContent = text;
    this._toastEl.style.display = 'block';
    this._toastTimer = ms / 1000;
  }

  // ---- Coleta de um colecionável de pássaro
  _collectItem(item) {
    if (!item || item.collected) return false;
    item.collected = true;
    item.holder.visible = false;
    if (!this.state.collected.includes(item.id)) {
      this.state.collected.push(item.id);
    }

    // Som realista da espécie imediatamente!
    this.playBirdSound(item.id, true);

    if (this.G.addMoney) this.G.addMoney(REWARD_PER_BIRD);
    if (this.G.fx) {
      for (let k = 0; k < 12; k++) {
        this.G.fx.emit(
          item.x + (Math.random() - 0.5) * 1.4,
          item.y + 0.8 + Math.random() * 0.8,
          item.z + (Math.random() - 0.5) * 1.4,
          (Math.random() - 0.5) * 4,
          (Math.random() - 0.5) * 4,
          0.6,
          this.G.env && this.G.env.night,
          2 + Math.random() * 2
        );
      }
    }

    const done = this.state.collected.length;
    const total = MIAMI_BIRDS.length;
    let extra = '';
    if (done === total && !this.state.bonusClaimed) {
      this.state.bonusClaimed = true;
      if (this.G.addMoney) this.G.addMoney(COMPLETE_BONUS);
      extra = ' · 🏆 TODOS OS 10 PÁSSAROS DE MIAMI! +$' + COMPLETE_BONUS;
    }

    this._saveState();
    if (this.G.saveNow) this.G.saveNow();

    this._showToast(
      item.spec.emoji + ' ' + item.spec.name + ' (' + done + '/' + total + ' Pássaros de Miami) · ' +
      item.spec.fact + ' +$' + REWARD_PER_BIRD + extra,
      4400
    );
    return true;
  }

  // ---- Dispara decolagem de um bando na areia
  _triggerFlockTakeoff(flock, px, pz, emitSound) {
    if (!flock || flock.state !== 'sand') return false;
    flock.state = 'takeoff';
    flock.timer = 1.6;
    this.stats.takeoffsTriggered++;

    const r = this.r;
    for (const b of flock.birds) {
      b.state = 'takeoff';
      b.takeoffT = 0;
      const dx = (b.x - px) || (r() - 0.5);
      const dz = (b.z - pz) || (r() - 0.5);
      const len = Math.hypot(dx, dz) || 1;
      // Sobe em curva levando o bando para cima e ligeiramente em direção ao mar/praia
      b.vx = (dx / len) * (8.5 + r() * 3.5) + 1.8;
      b.vz = (dz / len) * (8.5 + r() * 3.5);
      b.vy = 5.4 + r() * 2.6;
      b.heading = Math.atan2(b.vx, b.vz);
      b.orbitAng = Math.atan2(b.z - flock.homeZ, b.x - flock.homeX);
      b.orbitRad = 18 + r() * 18;
      b.orbitH = 10 + r() * 9;
    }

    if (emitSound) {
      const lead = flock.birds[0];
      this.playBirdSound(lead ? lead.speciesId : MIAMI_BIRDS[flock.mainSpeciesIdx].id, false);
    }
    return true;
  }

  // ---- Loop principal chamado por src/t483.js (sem rAF próprio)
  update(dt, t, camera) {
    if (this._toastEl && this._toastTimer > 0) {
      this._toastTimer -= dt;
      if (this._toastTimer <= 0) this._toastEl.style.display = 'none';
    }

    const pl = this._getPlayerInfo();
    const camX = camera ? camera.position.x : pl.x;
    const camZ = camera ? camera.position.z : pl.z;
    const r = this.r;

    // 1) Atualiza bandos e os 100 pássaros
    const scareRadius = pl.inCar
      ? (18 + Math.min(10, pl.speed * 0.45) + (pl.honking ? 8 : 0))
      : 16;

    for (const f of this.flocks) {
      if (f.kind === 'air') {
        // Bando aéreo voando em formação sobre a praia, calçadão e mar
        f.ang += dt * f.angSpd;
        const cx = f.homeX + Math.cos(f.ang) * f.rad;
        const cz = f.homeZ + Math.sin(f.ang) * f.rad * 1.35;
        const fx = -Math.sin(f.ang) * Math.sign(f.angSpd);
        const fz = Math.cos(f.ang) * Math.sign(f.angSpd) * 1.35;
        const flen = Math.hypot(fx, fz) || 1;
        const dirX = fx / flen, dirZ = fz / flen;
        const rightX = -dirZ, rightZ = dirX;
        const heading = Math.atan2(dirX, dirZ);

        for (const b of f.birds) {
          const tx = cx + rightX * b.offSide + dirX * b.offBack;
          const tz = cz + rightZ * b.offSide + dirZ * b.offBack;
          const ty = f.alt + b.offAlt + Math.sin(t * 0.8 + b.phase) * 0.8;

          b.x = lerp(b.x, tx, Math.min(1, dt * 3.5));
          b.y = lerp(b.y, ty, Math.min(1, dt * 3.5));
          b.z = lerp(b.z, tz, Math.min(1, dt * 3.5));
          b.heading = heading;

          const rig = b.rig;
          rig.root.position.set(b.x, b.y, b.z);
          rig.root.rotation.set(0, b.heading, 0);

          // Batida de asas natural + planeio
          const camD = Math.hypot(camX - b.x, camZ - b.z);
          if (camD < 360) {
            const glideCycle = Math.sin(t * 0.65 + b.phase);
            const gliding = b.spec.flightStyle !== 'flap' && glideCycle > 0.25;
            const flap = gliding
              ? 0.08 + Math.sin(t * 1.4 + b.phase) * 0.05
              : Math.sin(t * b.spec.flapSpeed + b.phase) * 0.68;
            rig.wingL.rotation.set(0, 0, flap);
            rig.wingR.rotation.set(0, 0, -flap);
            rig.legsPivot.rotation.x = -1.25;
            rig.bodyPivot.rotation.x = 0.06;
          }
        }
        continue;
      }

      // Bando na areia: verifica distância do carro/jogador para levantar voo em bando!
      f.timer -= dt;
      let minDist = Math.hypot(pl.x - f.x, pl.z - f.z);
      for (const b of f.birds) {
        const d = Math.hypot(pl.x - b.x, pl.z - b.z);
        if (d < minDist) minDist = d;
      }

      if (f.state === 'sand' && minDist < scareRadius) {
        this._triggerFlockTakeoff(f, pl.x, pl.z, true);
      } else if (f.state === 'takeoff' && f.timer <= 0) {
        f.state = 'flying';
        f.timer = 8 + r() * 4;
        for (const b of f.birds) b.state = 'flying';
      } else if (f.state === 'flying' && f.timer <= 0) {
        if (minDist > scareRadius + 6) {
          f.state = 'landing';
          f.timer = 4.2;
          // Escolhe novo ponto livre na areia perto da âncora
          const nAnchor = safeSandPos(f.homeX + (r() - 0.5) * 14, f.homeZ + (r() - 0.5) * 26);
          f.x = nAnchor.x;
          f.z = nAnchor.z;
          for (let j = 0; j < f.birds.length; j++) {
            const b = f.birds[j];
            const ang = (j / f.birds.length) * Math.PI * 2 + r() * 0.5;
            const sp = safeSandPos(f.x + Math.cos(ang) * (1.8 + r() * 4.5), f.z + Math.sin(ang) * (2.0 + r() * 5.2));
            b.homeX = sp.x;
            b.homeZ = sp.z;
            b.state = 'landing';
          }
        } else {
          f.timer = 3.5;
        }
      } else if (f.state === 'landing' && f.timer <= 0) {
        f.state = 'sand';
        f.timer = 20 + r() * 25;
        for (const b of f.birds) {
          b.state = 'sand';
          b.y = surfaceY(b.x, b.z);
        }
      }

      // Atualiza cada pássaro do bando na areia
      for (const b of f.birds) {
        const rig = b.rig;
        if (b.state === 'sand') {
          // Caminha devagar e bica a areia
          b.walkTimer -= dt;
          if (b.walkTimer <= 0) {
            b.walkTimer = 2.5 + r() * 4.5;
            const sp = safeSandPos(b.homeX + (r() - 0.5) * 3.8, b.homeZ + (r() - 0.5) * 4.5);
            b.targetX = sp.x;
            b.targetZ = sp.z;
          }
          const dx = b.targetX - b.x;
          const dz = b.targetZ - b.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.15) {
            const step = Math.min(d, dt * 0.75);
            b.x += (dx / d) * step;
            b.z += (dz / d) * step;
            const targetH = Math.atan2(dx, dz);
            b.heading = lerp(b.heading, targetH, Math.min(1, dt * 4));
          }
          b.y = surfaceY(b.x, b.z);

          rig.root.position.set(b.x, b.y, b.z);
          rig.root.rotation.set(0, b.heading, 0);

          // Asas dobradas na areia + leve bicar/olhar ao redor
          const camD = Math.hypot(camX - b.x, camZ - b.z);
          if (camD < 260) {
            const peck = Math.max(0, Math.sin(t * 2.2 + b.phase) - 0.65) * 1.4;
            rig.wingL.rotation.set(0.18, -0.35, -0.58);
            rig.wingR.rotation.set(0.18, 0.35, 0.58);
            rig.legsPivot.rotation.x = 0;
            rig.bodyPivot.rotation.x = peck * 0.55;
            rig.headPivot.rotation.y = Math.sin(t * 1.5 + b.phase * 2) * 0.35;
          }
        } else if (b.state === 'takeoff') {
          b.takeoffT += dt;
          b.x += b.vx * dt;
          b.z += b.vz * dt;
          b.y += b.vy * dt;
          b.vy = Math.max(2.0, b.vy - dt * 1.2);
          b.heading = Math.atan2(b.vx, b.vz);

          rig.root.position.set(b.x, b.y, b.z);
          rig.root.rotation.set(0, b.heading, 0);

          // Batida rápida e vigorosa de decolagem
          const flap = Math.sin(t * (b.spec.flapSpeed * 1.65) + b.phase) * 0.85;
          rig.wingL.rotation.set(0, 0, flap);
          rig.wingR.rotation.set(0, 0, -flap);
          rig.legsPivot.rotation.x = -0.95;
          rig.bodyPivot.rotation.x = -0.22;
          rig.headPivot.rotation.y = 0;
        } else if (b.state === 'flying') {
          b.orbitAng += dt * 0.52;
          const tx = f.homeX + 12 + Math.cos(b.orbitAng) * b.orbitRad;
          const tz = f.homeZ + Math.sin(b.orbitAng) * b.orbitRad * 1.25;
          const ty = b.orbitH + Math.sin(t * 1.1 + b.phase) * 1.1;

          const vx = (tx - b.x) * 2.4;
          const vz = (tz - b.z) * 2.4;
          b.x += vx * dt;
          b.z += vz * dt;
          b.y = lerp(b.y, ty, Math.min(1, dt * 2.6));
          if (Math.hypot(vx, vz) > 0.2) b.heading = Math.atan2(vx, vz);

          rig.root.position.set(b.x, b.y, b.z);
          rig.root.rotation.set(0, b.heading, 0);

          const flap = Math.sin(t * b.spec.flapSpeed + b.phase) * 0.65;
          rig.wingL.rotation.set(0, 0, flap);
          rig.wingR.rotation.set(0, 0, -flap);
          rig.legsPivot.rotation.x = -1.25;
          rig.bodyPivot.rotation.x = 0.05;
        } else if (b.state === 'landing') {
          const gy = surfaceY(b.homeX, b.homeZ);
          const dx = b.homeX - b.x;
          const dz = b.homeZ - b.z;
          b.x = lerp(b.x, b.homeX, Math.min(1, dt * 1.6));
          b.z = lerp(b.z, b.homeZ, Math.min(1, dt * 1.6));
          b.y = lerp(b.y, gy, Math.min(1, dt * 1.8));
          if (Math.hypot(dx, dz) > 0.2) b.heading = Math.atan2(dx, dz);

          rig.root.position.set(b.x, b.y, b.z);
          rig.root.rotation.set(0, b.heading, 0);

          const flap = Math.sin(t * (b.spec.flapSpeed * 1.15) + b.phase) * 0.52;
          rig.wingL.rotation.set(0, 0, flap);
          rig.wingR.rotation.set(0, 0, -flap);
          rig.legsPivot.rotation.x = -0.35;
          rig.bodyPivot.rotation.x = -0.14;
        }
      }
    }

    // 2) Atualiza os 10 colecionáveis e checa coleta
    for (const item of this.collectibles) {
      if (item.collected) continue;
      const dist = Math.hypot(pl.x - item.x, pl.z - item.z);
      if (dist <= 7.5) {
        this._collectItem(item);
        continue;
      }

      // Animação suave da ave colecionável + anel luminoso
      const camD = Math.hypot(camX - item.x, camZ - item.z);
      if (camD < 260) {
        const bob = Math.sin(t * 2.4 + item.phase) * 0.22;
        item.rig.root.position.y = 0.55 + bob;
        item.rig.root.rotation.y = t * 1.15 + item.phase;
        const flap = Math.sin(t * 4.5 + item.phase) * 0.38;
        item.rig.wingL.rotation.set(0, 0, flap);
        item.rig.wingR.rotation.set(0, 0, -flap);
        const pulse = 1 + Math.sin(t * 3.2 + item.phase) * 0.08;
        item.ring.scale.set(pulse, 1, pulse);
      }
    }
  }

  // ---- API limpa de inspeção (MBD.nov().get('passaros555').inspect())
  inspect() {
    let sandCount = 0, flyingCount = 0, takeoffCount = 0, landingCount = 0;
    const perSpecies = new Map();
    for (const s of MIAMI_BIRDS) perSpecies.set(s.id, 0);

    let sampleSandBird = null;
    for (const b of this.birds) {
      perSpecies.set(b.speciesId, (perSpecies.get(b.speciesId) || 0) + 1);
      if (b.state === 'sand') {
        sandCount++;
        if (!sampleSandBird) {
          sampleSandBird = {
            idx: b.idx,
            species: b.speciesId,
            name: b.spec.name,
            x: +b.x.toFixed(2),
            y: +b.y.toFixed(3),
            z: +b.z.toFixed(2),
            groundY: +surfaceY(b.x, b.z).toFixed(3),
            state: b.state,
            flockId: b.flock.id,
          };
        }
      } else if (b.state === 'takeoff') takeoffCount++;
      else if (b.state === 'landing') landingCount++;
      else flyingCount++;
    }

    return {
      totalBirds: this.birds.length,
      speciesCount: MIAMI_BIRDS.length,
      species: MIAMI_BIRDS.map(s => ({
        id: s.id,
        name: s.name,
        sci: s.sci,
        count: perSpecies.get(s.id) || 0,
      })),
      sandCount,
      flyingCount,
      takeoffCount,
      landingCount,
      flocksCount: this.flocks.length,
      collectiblesTotal: this.collectibles.length,
      collectedCount: this.state.collected.length,
      collectedIds: [...this.state.collected],
      collectibles: this.collectibles.map(c => ({
        id: c.id,
        name: c.spec.name,
        x: c.x,
        y: +c.y.toFixed(3),
        z: c.z,
        collected: c.collected,
      })),
      takeoffsTriggered: this.stats.takeoffsTriggered,
      soundsPlayed: this.stats.soundsPlayed,
      lastSoundSpecies: this.stats.lastSoundSpecies,
      sampleSandBird,
    };
  }
}
