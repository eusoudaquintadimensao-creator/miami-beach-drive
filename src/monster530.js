// t530: Monster Trucks Tunados Jogáveis (6 no mapa) + Grande Estádio/Arena Monster Truck com acesso drive-in,
// torcida NPC animada, rampas sobre fileiras de carros esmagáveis, obstáculos reais, suspensão alta flexionando em tempo real,
// Nitro dedicado com som WebAudio V8 e 15 corridas únicas na arena integradas ao sistema de Fama (G.fama529).
// Lazy-load via t483.js — zero KB no download inicial. 100% DOM API (zero innerHTML / eval / Function). Sem marcas reais.
import * as THREE from 'three';
import { HOOKS, BOXES, LANDMARKS, addBox, baseGroundY, groundY, surfaceY, collide, drivable } from './world.js';
import { clamp, lerp, angDiff } from './util.js';

// ---- Utilitários puros (FNV-1a anti-adulteração + DOM seguro)
function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function makeEl(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = String(text);
  return el;
}

const MEDAL_RANK = { none: 0, bronze: 1, silver: 2, gold: 3 };
const MEDAL_ICON = { none: '—', bronze: '🥉', silver: '🥈', gold: '🥇' };

// ---- Especificação do Grande Estádio / Arena Monster Truck
// Localizado na ampla planície aberta do setor oeste (x ∈ [-840, -704], z ∈ [200, 360]), 100% livre de prédios,
// pontes, água e da Mega Torre (-360, -668), com dois portões largos drive-in conectados direto às vias:
// - Portão Leste (x = -704, z = 300) → conecta via bulevar à Av. 5 Centro / Rua 3 S Centro (-660, 300)
// - Portão Oeste (x = -840, z = 280) → conecta direto à Estrada do Pântano / Estrada das Torres (-860, 280)
export const ARENA_SPEC = {
  cx: -772,
  cz: 280,
  x0: -840,
  x1: -704,
  z0: 200,
  z1: 360,
  floorY: 0.24,
  eastGate: { x: -704, z: 300, halfW: 12 },
  westGate: { x: -840, z: 280, halfW: 12 },
  portal: { x: -694, z: 300 },
  entrySpawn: { x: -718, z: 300, h: -Math.PI / 2 },
};

// ---- 6 Monster Trucks Jogáveis espalhados pelo mapa e pela Arena (sem marcas reais)
export const MONSTER_TRUCK_SPECS = [
  {
    id: 'mt_tita',
    name: 'Titã Solara',
    neonName: 'Titã Cyber',
    x: -690, z: 286, h: -Math.PI / 2,
    zone: 'Entrada da Arena Monster',
    bodyColor: 0xe63946, accentColor: 0xffd166, springColor: 0xffbe0b, rimColor: 0xf8fafc,
    neonBody: 0xff2a85, neonAccent: 0x00f5ff, neonSpring: 0x00f5ff,
  },
  {
    id: 'mt_colosso',
    name: 'Colosso 2088',
    neonName: 'Mega Volt',
    x: -772, z: 338, h: Math.PI,
    zone: 'Interior da Arena (Pista Sul)',
    bodyColor: 0x0096c7, accentColor: 0x90e0ef, springColor: 0x00f5d4, rimColor: 0xe2e8f0,
    neonBody: 0x00b4d8, neonAccent: 0xf72585, neonSpring: 0x39ff14,
  },
  {
    id: 'mt_furia',
    name: 'Fúria da Areia',
    neonName: 'Pulso Plasma',
    x: 308, z: 40, h: 0,
    zone: 'Orla Ocean Drive',
    bodyColor: 0xf77f00, accentColor: 0x1d3557, springColor: 0xff5400, rimColor: 0xffd166,
    neonBody: 0xff6d00, neonAccent: 0x7209b7, neonSpring: 0xffbe0b,
  },
  {
    id: 'mt_trovao',
    name: 'Trovão Dourado',
    neonName: 'Raio Violeta',
    x: -308, z: -40, h: Math.PI,
    zone: 'Bulevar do Centro',
    bodyColor: 0xe9c46a, accentColor: 0x264653, springColor: 0x2a9d8f, rimColor: 0xffffff,
    neonBody: 0x8338ec, neonAccent: 0x00f5ff, neonSpring: 0xff006e,
  },
  {
    id: 'mt_imperio',
    name: 'Império 4x4',
    neonName: 'Núcleo 4x4',
    x: 68, z: 180, h: 0,
    zone: 'Av. Collins / Marina',
    bodyColor: 0x2a9d8f, accentColor: 0xe9c46a, springColor: 0x52b788, rimColor: 0xf1faee,
    neonBody: 0x06d6a0, neonAccent: 0xffbe0b, neonSpring: 0x00f5ff,
  },
  {
    id: 'mt_gigante',
    name: 'Gigante do Oeste',
    neonName: 'Titã Industrial',
    x: -852, z: 150, h: 0,
    zone: 'Estrada Oeste (Acesso Arena)',
    bodyColor: 0x3a86ff, accentColor: 0xffbe0b, springColor: 0x80ffdb, rimColor: 0xe2e8f0,
    neonBody: 0x4361ee, neonAccent: 0x39ff14, neonSpring: 0xf72585,
  },
];

// ---- 15 Corridas Únicas na Arena Monster Truck (zero repetição de ID, nome ou traçado)
function buildArenaRaces() {
  const raw = [
    {
      id: 'mt01', name: 'Abertura do Estádio', neonName: 'Ignição da Arena Neon',
      mode: 'Circuito Oval', color: 0xff6b35, hex: '#ff6b35', prize: 480, laps: 2,
      desc: 'Oval rápido ao redor das arquibancadas com saltos nas retas laterais.',
      pts: [[-730,332],[-730,228],[-814,228],[-814,332],[-772,340]],
    },
    {
      id: 'mt02', name: 'Salto das Fileiras', neonName: 'Voo Sobre os Carros',
      mode: 'Saltos & Carros', color: 0x00d4ff, hex: '#00d4ff', prize: 520, laps: 2,
      desc: 'Rampa central lançando o Monster Truck por cima das fileiras de carros esmagáveis.',
      pts: [[-772,336],[-772,292],[-772,256],[-772,222],[-732,232],[-732,326]],
    },
    {
      id: 'mt03', name: 'Oito Gigante da Arena', neonName: 'Circuito Infinito 4x4',
      mode: 'Figura-8', color: 0xffbe0b, hex: '#ffbe0b', prize: 560, laps: 2,
      desc: 'Cruzamento em 8 no centro do estádio passando pelas rampas e lombadas de terra.',
      pts: [[-736,330],[-772,280],[-808,230],[-736,230],[-772,280],[-808,330]],
    },
    {
      id: 'mt04', name: 'Esmaga-Carros Leste', neonName: 'Demolição Setor Leste',
      mode: 'Esmagamento', color: 0xf72585, hex: '#f72585', prize: 590, laps: 2,
      desc: 'Ataque direto à fileira leste de carros-obstáculo com curvas fechadas na terra.',
      pts: [[-740,332],[-740,280],[-740,234],[-772,224],[-804,244],[-772,314]],
    },
    {
      id: 'mt05', name: 'Esmaga-Carros Oeste', neonName: 'Demolição Setor Oeste',
      mode: 'Esmagamento', color: 0x06d6a0, hex: '#06d6a0', prize: 610, laps: 2,
      desc: 'Pista técnica na ala oeste combinando rampa dupla, fileira oeste e pneus gigantes.',
      pts: [[-804,332],[-804,280],[-804,234],[-772,224],[-740,250],[-772,316]],
    },
    {
      id: 'mt06', name: 'Slalom dos Pneus Gigantes', neonName: 'Zigue-Zague Titânico',
      mode: 'Slalom', color: 0x8338ec, hex: '#8338ec', prize: 640, laps: 2,
      desc: 'Zigue-zague rápido entre as pilhas de pneus e lombadas exigindo controle da suspensão.',
      pts: [[-730,320],[-760,298],[-734,268],[-772,248],[-810,268],[-784,298],[-812,324],[-772,338]],
    },
    {
      id: 'mt07', name: 'Duplo Voo da Torcida', neonName: 'Duplo Salto Holográfico',
      mode: 'Big Air', color: 0x3a86ff, hex: '#3a86ff', prize: 670, laps: 2,
      desc: 'Dois saltos consecutivos em linha reta sob os holofotes com a torcida vibrando.',
      pts: [[-772,338],[-772,312],[-772,260],[-772,224],[-816,240],[-816,320]],
    },
    {
      id: 'mt08', name: 'Desafio das Plataformas', neonName: 'Escalada de Contêineres',
      mode: 'Obstáculos', color: 0xfb5607, hex: '#fb5607', prize: 700, laps: 2,
      desc: 'Subida nas rampas dos contêineres metálicos e retorno em alta velocidade pela borda.',
      pts: [[-732,294],[-732,256],[-758,224],[-808,226],[-812,280],[-790,334],[-748,334]],
    },
    {
      id: 'mt09', name: 'Sprint dos Dois Portões', neonName: 'Corrida Portão a Portão',
      mode: 'Drive-In', color: 0x2ec4b6, hex: '#2ec4b6', prize: 740, laps: 2,
      desc: 'Cruza o Portão Leste, atravessa o estádio inteiro e sai pelo Portão Oeste contornando a arena.',
      pts: [[-696,300],[-740,280],[-772,260],[-804,280],[-846,280],[-846,358],[-700,358]],
    },
    {
      id: 'mt10', name: 'Trinca de Carros', neonName: 'Sequência Tripla 4x4',
      mode: 'Esmagamento', color: 0xff006e, hex: '#ff006e', prize: 780, laps: 2,
      desc: 'Passagem obrigatória sobre as três fileiras principais de carros em uma única volta!',
      pts: [[-740,324],[-740,280],[-772,260],[-804,280],[-804,324],[-772,314]],
    },
    {
      id: 'mt11', name: 'Caça às Lombadas', neonName: 'Ondas de Suspensão',
      mode: 'Suspensão', color: 0x9b5de5, hex: '#9b5de5', prize: 820, laps: 3,
      desc: 'Três voltas ritmadas testando o curso máximo das molas sobre todas as lombadas da arena.',
      pts: [[-744,334],[-730,296],[-744,244],[-772,226],[-800,244],[-814,296],[-800,334]],
    },
    {
      id: 'mt12', name: 'Espiral da Poeira', neonName: 'Espiral de Plasma',
      mode: 'Técnico', color: 0xf15bb5, hex: '#f15bb5', prize: 860, laps: 2,
      desc: 'Traçado em espiral entrando da borda externa até a fileira central com curva de 180°.',
      pts: [[-726,336],[-726,222],[-818,222],[-818,336],[-788,322],[-756,246],[-772,286]],
    },
    {
      id: 'mt13', name: 'Nitro Noturno no Estádio', neonName: 'Super Nitro Estádio',
      mode: 'Velocidade', color: 0x00bbf9, hex: '#00bbf9', prize: 920, laps: 3,
      desc: 'Retas longas feitas para ativar o Nitro V8 no talo e voar alto sobre as fileiras.',
      pts: [[-816,334],[-772,314],[-728,334],[-728,224],[-772,260],[-816,224]],
    },
    {
      id: 'mt14', name: 'Circuito Perímetro & Arena', neonName: 'Expresso Estádio-Rua',
      mode: 'Misto Rua+Arena', color: 0x00f5d4, hex: '#00f5d4', prize: 980, laps: 2,
      desc: 'Sai pelo Portão Leste até a Av. Centro, contorna o estádio e retorna pelo Portão Oeste!',
      pts: [[-716,300],[-674,300],[-674,190],[-856,190],[-856,280],[-804,280],[-772,260],[-740,280]],
    },
    {
      id: 'mt15', name: 'Grande Final dos Titãs', neonName: 'Campeonato Supremo Monster',
      mode: 'Grande Final', color: 0xffd166, hex: '#ffd166', prize: 1200, laps: 3,
      desc: 'A coroação na Arena Monster Truck: 3 voltas completas por rampas, carros, pneus e portões!',
      pts: [[-772,338],[-740,280],[-730,226],[-772,260],[-814,226],[-804,280],[-772,314]],
    },
  ];
  return raw.map((r, idx) => ({
    ...r,
    index: idx,
    startX: r.pts[0][0],
    startZ: r.pts[0][1],
    startH: Math.atan2(r.pts[1][0] - r.pts[0][0], r.pts[1][1] - r.pts[0][1]),
  }));
}

export const MONSTER_RACES = buildArenaRaces();

// ---- Construção de texturas procedurais leves (2 texturas no total)
function makeArenaFloorTex(isNeon) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 256;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = isNeon ? '#261e2e' : '#7a5838';
  ctx.fillRect(0, 0, 256, 256);
  // Granulação de terra batida / pista da arena
  for (let i = 0; i < 1400; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(x) * 256;
    const py = Math.abs(y) * 256;
    ctx.fillStyle = i % 2 === 0
      ? (isNeon ? 'rgba(60,42,80,0.45)' : 'rgba(98,70,42,0.45)')
      : (isNeon ? 'rgba(20,14,28,0.4)' : 'rgba(140,104,68,0.35)');
    ctx.fillRect(px, py, 3, 3);
  }
  // Rastos de pneus largos
  ctx.strokeStyle = isNeon ? 'rgba(0,245,255,0.12)' : 'rgba(58,38,20,0.25)';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 220, 220);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 7);
  return tex;
}

function makeBannerTex(title, sub, isNeon) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 128;
  const ctx = cv.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 512, 128);
  if (isNeon) {
    g.addColorStop(0, '#140b2e'); g.addColorStop(0.5, '#3b0764'); g.addColorStop(1, '#0c2d48');
  } else {
    g.addColorStop(0, '#1e293b'); g.addColorStop(0.5, '#7c2d12'); g.addColorStop(1, '#1e293b');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = isNeon ? '#00f5ff' : '#ffd166';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 120);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 36px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 48);
  ctx.fillStyle = isNeon ? '#ff4fb8' : '#ffd166';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText(sub, 256, 92);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Monster530 {
  constructor(G) {
    this.G = G;
    this.isNeon = !!(G.isNeon || (document.title && document.title.toLowerCase().includes('neon')));
    this.storeKey = (this.isNeon ? 'nd' : 'mbd') + '-monster530-v1';
    G.monster530 = this;

    // Estado persistente
    this.results = {};
    this.stats = {
      carsCrushed: 0,
      bestJump: 0,
      nitroPlays: 0,
      crushSounds: 0,
      racesCompleted: 0,
      tamperDetected: 0,
      maxSuspFlex: 0,
      maxElevationY: 0,
      crowdCount: 0,
    };
    this._loadState();

    // Controles e estado de condução
    this.trucks = [];
    this.activeTruck = null;
    this.nearTruck = null;
    this.nearPortal = false;
    this.keys = { nitro: false, brake: false, w: false, s: false, a: false, d: false };
    this.nitroTouch = false;
    this.menuOpen = false;
    this.filter = 'all';
    this._shotCam = null;

    // Elementos da Arena
    this.ramps = [];
    this.crushCars = [];
    this.mounds = [];
    this.platforms = [];
    this.arenaGroup = null;
    this.crowdInst = null;
    this.crowdHeadsInst = null;
    this.crowdData = [];
    this.crowdHype = 0;
    this.portalRing = null;

    // Corrida ativa
    this.race = null;
    this.raceGroup = null;

    // Partículas (poeira + faíscas)
    this._fxPool = [];
    this._fxIdx = 0;

    // WebAudio
    this._engineNodes = null;
    this._nitroSoundCooldown = 0;

    // Geometrias compartilhadas (economiza memória/heap no t432)
    this._sharedGeo = {
      tire: new THREE.CylinderGeometry(1.18, 1.18, 0.86, 16),
      rim: new THREE.CylinderGeometry(0.56, 0.56, 0.9, 10),
      lug: new THREE.BoxGeometry(0.22, 0.88, 0.16),
      spring: new THREE.CylinderGeometry(0.14, 0.14, 1.15, 8),
      fx: new THREE.SphereGeometry(0.32, 6, 6),
    };
    this._sharedGeo.tire.rotateZ(Math.PI / 2);
    this._sharedGeo.rim.rotateZ(Math.PI / 2);

    this._clearArenaInstances();
    this._buildArena();
    this._buildTrucks();
    this._buildFxPool();
    this._hookWorld();
    this._buildUI();
    this._hookPhone();
    this._hookMap();
    this._hookKeys();
  }

  raceName(def) {
    return this.isNeon && def.neonName ? def.neonName : def.name;
  }

  truckName(spec) {
    return this.isNeon && spec.neonName ? spec.neonName : spec.name;
  }

  // ---- Persistência com checksum FNV-1a anti-adulteração (medalhas nunca regridem)
  _sign(results, carsCrushed, bestJump) {
    const keys = Object.keys(results).sort();
    const core = keys.map(k => {
      const r = results[k] || {};
      return k + ':' + (r.medal || 'none') + ':' + (r.bestPlace || 0) + ':' + (r.runs || 0);
    }).join('|') + '#' + Math.round(carsCrushed || 0) + '#' + Math.round((bestJump || 0) * 10);
    return fnv1a((this.isNeon ? 'ND530:' : 'MBD530:') + core);
  }

  _loadState() {
    try {
      const raw = localStorage.getItem(this.storeKey);
      if (!raw) return;
      const obj = JSON.parse(raw);
      if (!obj || typeof obj !== 'object' || typeof obj.results !== 'object') {
        this.stats.tamperDetected++;
        return;
      }
      const expected = this._sign(obj.results, obj.carsCrushed || 0, obj.bestJump || 0);
      if (obj.sig !== expected) {
        this.stats.tamperDetected++;
        this.results = {};
        return;
      }
      this.results = obj.results;
      this.stats.carsCrushed = Math.max(0, Math.round(Number(obj.carsCrushed) || 0));
      this.stats.bestJump = Math.max(0, Number(obj.bestJump) || 0);
    } catch (_) {
      this.results = {};
    }
  }

  _saveState() {
    try {
      const payload = {
        v: 1,
        results: this.results,
        carsCrushed: this.stats.carsCrushed,
        bestJump: Number(this.stats.bestJump.toFixed(2)),
        sig: this._sign(this.results, this.stats.carsCrushed, this.stats.bestJump),
      };
      localStorage.setItem(this.storeKey, JSON.stringify(payload));
    } catch (_) {}
  }

  _recordResult(raceId, medal, place) {
    const prev = this.results[raceId] || { medal: 'none', bestPlace: 99, runs: 0 };
    const nextMedal = MEDAL_RANK[medal] > MEDAL_RANK[prev.medal || 'none'] ? medal : (prev.medal || 'none');
    const nextPlace = Math.min(prev.bestPlace || 99, place);
    this.results[raceId] = {
      medal: nextMedal,
      bestPlace: nextPlace,
      runs: (prev.runs || 0) + 1,
    };
    this._saveState();
  }

  getProgress() {
    let done = 0, gold = 0, silver = 0, bronze = 0;
    for (const def of MONSTER_RACES) {
      const r = this.results[def.id];
      if (r && r.runs > 0) {
        done++;
        if (r.medal === 'gold') gold++;
        else if (r.medal === 'silver') silver++;
        else if (r.medal === 'bronze') bronze++;
      }
    }
    return { done, total: MONSTER_RACES.length, gold, silver, bronze };
  }

  // ---- Limpa instâncias de árvores/palmeiras/vitórias-régias dos Glades dentro do terreno da Arena (0 KB em world.js!)
  _clearArenaInstances() {
    const scene = this.G.scene;
    if (!scene) return;
    const mat = new THREE.Matrix4();
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    const pos = new THREE.Vector3();
    scene.traverse((obj) => {
      if (!obj.isInstancedMesh || !obj.count) return;
      let changed = false;
      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, mat);
        pos.setFromMatrixPosition(mat);
        const inArena = pos.x >= ARENA_SPEC.x0 - 18 && pos.x <= ARENA_SPEC.x1 + 38 &&
          pos.z >= ARENA_SPEC.z0 - 14 && pos.z <= ARENA_SPEC.z1 + 14 && pos.y < 14;
        if (inArena) {
          obj.setMatrixAt(i, zero);
          changed = true;
        }
      }
      if (changed) obj.instanceMatrix.needsUpdate = true;
    });
  }

  // ---- Construção do Grande Estádio / Arena Monster Truck
  _buildArena() {
    const scene = this.G.scene;
    const g = new THREE.Group();
    g.name = 'ArenaMonster530';
    this.arenaGroup = g;

    const { cx, cz, x0, x1, z0, z1, floorY, eastGate, westGate } = ARENA_SPEC;
    const W = x1 - x0; // 136 m
    const L = z1 - z0; // 160 m

    // 1. Piso principal de terra batida da Arena
    const floorTex = makeArenaFloorTex(this.isNeon);
    const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.92, metalness: 0.05 });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(W, floorY, L), floorMat);
    floor.position.set(cx, floorY / 2, cz);
    floor.receiveShadow = true;
    g.add(floor);

    // 2. Bulevares pavimentados de acesso Drive-In (Portão Leste até Av. 5 Centro; Portão Oeste até Estrada do Pântano)
    const roadMat = new THREE.MeshStandardMaterial({ color: this.isNeon ? 0x1b2236 : 0x2e3440, roughness: 0.85 });
    const lineMat = new THREE.MeshBasicMaterial({ color: this.isNeon ? 0x00f5ff : 0xffd166 });

    // Bulevar Leste (x = -704 até -656, z = 300, largura 22m)
    const eastRoad = new THREE.Mesh(new THREE.BoxGeometry(52, 0.16, 22), roadMat);
    eastRoad.position.set(-680, 0.08, eastGate.z);
    eastRoad.receiveShadow = true;
    g.add(eastRoad);
    for (let dx = -700; dx <= -664; dx += 9) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.04, 0.45), lineMat);
      dash.position.set(dx, 0.17, eastGate.z);
      g.add(dash);
    }

    // Bulevar Oeste (x = -864 até -838, z = 280, largura 22m)
    const westRoad = new THREE.Mesh(new THREE.BoxGeometry(28, 0.16, 22), roadMat);
    westRoad.position.set(-851, 0.08, westGate.z);
    westRoad.receiveShadow = true;
    g.add(westRoad);

    // 3. Arquibancadas ao redor (Norte, Sul, Leste dividida pelo Portão Leste, Oeste dividida pelo Portão Oeste)
    const wallMat = new THREE.MeshStandardMaterial({ color: this.isNeon ? 0x1e1b4b : 0x334155, roughness: 0.7, metalness: 0.25 });
    const tierMat = new THREE.MeshStandardMaterial({ color: this.isNeon ? 0x312e81 : 0x475569, roughness: 0.8 });
    const accentMat = new THREE.MeshStandardMaterial({
      color: this.isNeon ? 0xff2a85 : 0xff6b35,
      emissive: this.isNeon ? 0xff2a85 : 0x7c2d12,
      emissiveIntensity: this.isNeon ? 0.55 : 0.22,
      roughness: 0.4,
    });

    const crowdSlots = [];

    const addBleacher = (bx, bz, bw, bd, facing) => {
      // facing: 'S' (arquibancada norte), 'N' (sul), 'W' (leste), 'E' (oeste)
      const tiers = 4;
      for (let t = 0; t < tiers; t++) {
        const h = 1.6 + t * 1.45;
        const inset = t * 2.1;
        let tx = bx, tz = bz, tw = bw, td = bd;
        if (facing === 'S') { tz = bz - (bd / 2 - 1.4) + (tiers - 1 - t) * 2.1; td = 2.4; }
        else if (facing === 'N') { tz = bz + (bd / 2 - 1.4) - (tiers - 1 - t) * 2.1; td = 2.4; }
        else if (facing === 'W') { tx = bx + (bw / 2 - 1.4) - (tiers - 1 - t) * 2.1; tw = 2.4; }
        else if (facing === 'E') { tx = bx - (bw / 2 - 1.4) + (tiers - 1 - t) * 2.1; tw = 2.4; }

        const m = new THREE.Mesh(new THREE.BoxGeometry(tw, h, td), t % 2 === 0 ? tierMat : wallMat);
        m.position.set(tx, floorY + h / 2, tz);
        g.add(m);

        // Registrar posições para torcida NPC animada
        const span = (facing === 'S' || facing === 'N') ? tw : td;
        const count = Math.max(3, Math.floor(span / 8.5));
        for (let i = 0; i < count; i++) {
          const frac = (i + 0.5) / count - 0.5;
          const sx = (facing === 'S' || facing === 'N') ? tx + frac * (tw - 3) : tx;
          const sz = (facing === 'W' || facing === 'E') ? tz + frac * (td - 3) : tz;
          crowdSlots.push({
            x: sx,
            y: floorY + h,
            z: sz,
            phase: (sx * 0.13 + sz * 0.19 + t * 1.7) % (Math.PI * 2),
          });
        }
      }
      // Faixa luminosa frontal da arquibancada
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(facing === 'S' || facing === 'N' ? bw : 0.45, 0.5, facing === 'W' || facing === 'E' ? bd : 0.45),
        accentMat
      );
      const sx = facing === 'W' ? bx - bw / 2 : facing === 'E' ? bx + bw / 2 : bx;
      const sz = facing === 'S' ? bz + bd / 2 : facing === 'N' ? bz - bd / 2 : bz;
      strip.position.set(sx, floorY + 1.4, sz);
      g.add(strip);

      // Colisor seguro da arquibancada (nunca cobre os portões!)
      addBox(bx - bw / 2, bz - bd / 2, bx + bw / 2, bz + bd / 2, 12);
    };

    // Arquibancada Norte (z = 200..210)
    addBleacher(cx, z0 + 5, W - 12, 10, 'S');
    // Arquibancada Sul (z = 350..360)
    addBleacher(cx, z1 - 5, W - 12, 10, 'N');
    // Arquibancada Leste Norte (acima do Portão Leste z = 300 ± 12 → z ∈ [212, 286])
    addBleacher(x1 - 5, 249, 10, 74, 'W');
    // Arquibancada Leste Sul (abaixo do Portão Leste → z ∈ [314, 348])
    addBleacher(x1 - 5, 331, 10, 34, 'W');
    // Arquibancada Oeste Norte (acima do Portão Oeste z = 280 ± 12 → z ∈ [212, 266])
    addBleacher(x0 + 5, 239, 10, 54, 'E');
    // Arquibancada Oeste Sul (abaixo do Portão Oeste → z ∈ [294, 348])
    addBleacher(x0 + 5, 321, 10, 54, 'E');

    // 4. Torcida NPC Animada (InstancedMesh: corpos coloridos + cabeças)
    this.crowdData = crowdSlots;
    this.stats.crowdCount = crowdSlots.length;
    if (crowdSlots.length > 0) {
      const bodyGeo = new THREE.BoxGeometry(0.65, 1.05, 0.45);
      const headGeo = new THREE.SphereGeometry(0.26, 6, 6);
      const bodyMat = new THREE.MeshStandardMaterial({ roughness: 0.75 });
      const headMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.8 });
      const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, crowdSlots.length);
      const heads = new THREE.InstancedMesh(headGeo, headMat, crowdSlots.length);
      const shirtColors = this.isNeon
        ? [0x00f5ff, 0xff2a85, 0xffbe0b, 0x39ff14, 0x9b5de5, 0xf8fafc]
        : [0xff6b35, 0x00b4d8, 0xffd166, 0x06d6a0, 0xe63946, 0xf8fafc];
      const c = new THREE.Color();
      for (let i = 0; i < crowdSlots.length; i++) {
        c.setHex(shirtColors[i % shirtColors.length]);
        bodies.setColorAt(i, c);
      }
      if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
      g.add(bodies, heads);
      this.crowdInst = bodies;
      this.crowdHeadsInst = heads;
      this._updateCrowd(0);
    }

    // 5. Pórticos Luminosos Drive-In nos Portões Leste e Oeste + Placar Gigante Norte
    const archMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.35 });
    const bannerTex = makeBannerTex(
      this.isNeon ? 'ARENA MONSTER NEON' : 'ARENA MONSTER SOLARA',
      'DRIVE-IN ABERTO · 15 CORRIDAS · RAMPAS & CARROS',
      this.isNeon
    );
    const bannerMat = new THREE.MeshBasicMaterial({ map: bannerTex });

    const addGateArch = (gx, gz, halfW) => {
      for (const sd of [-1, 1]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(1.4, 9.5, 1.4), archMat);
        col.position.set(gx, floorY + 4.75, gz + sd * (halfW + 0.8));
        g.add(col);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.8, halfW * 2 + 3.2), archMat);
      beam.position.set(gx, floorY + 9.4, gz);
      g.add(beam);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(halfW * 1.85, 2.4), bannerMat);
      sign.position.set(gx + (gx > cx ? 0.95 : -0.95), floorY + 9.4, gz);
      sign.rotation.y = gx > cx ? Math.PI / 2 : -Math.PI / 2;
      g.add(sign);
    };
    addGateArch(eastGate.x, eastGate.z, eastGate.halfW);
    addGateArch(westGate.x, westGate.z, westGate.halfW);

    // Placar Gigante na Arquibancada Norte
    const board = new THREE.Mesh(new THREE.BoxGeometry(28, 7.5, 1.2), archMat);
    board.position.set(cx, floorY + 12.2, z0 + 3);
    g.add(board);
    const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(26.5, 6.4), bannerMat);
    boardFace.position.set(cx, floorY + 12.2, z0 + 3.7);
    g.add(boardFace);

    // 6. 4 Torres de Holofotes nos 4 cantos do estádio
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.35 });
    const lampMat = new THREE.MeshBasicMaterial({ color: this.isNeon ? 0x7ef2ff : 0xfff8dc });
    for (const [lx, lz] of [[x0 + 8, z0 + 8], [x1 - 8, z0 + 8], [x0 + 8, z1 - 8], [x1 - 8, z1 - 8]]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 26, 8), poleMat);
      pole.position.set(lx, floorY + 13, lz);
      g.add(pole);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.2, 1.4), lampMat);
      bank.position.set(lx, floorY + 26.2, lz);
      bank.lookAt(cx, floorY + 2, cz);
      g.add(bank);
    }

    // 7. Rampas de Salto + 4 Fileiras de Carros Esmagáveis (20 carros no total!)
    const rampMat = new THREE.MeshStandardMaterial({
      color: this.isNeon ? 0x3b0764 : 0x9a3412,
      roughness: 0.72,
      metalness: 0.18,
    });
    const rampTopMat = new THREE.MeshStandardMaterial({
      color: this.isNeon ? 0x00f5ff : 0xffbe0b,
      emissive: this.isNeon ? 0x00f5ff : 0x9a3412,
      emissiveIntensity: 0.35,
      roughness: 0.45,
    });

    const addRamp = (rx, rz, rw, rl, rh, dirZ) => {
      // dirZ = -1: sobe indo para Norte (-z); dirZ = +1: sobe indo para Sul (+z)
      const shape = new THREE.Shape();
      shape.moveTo(-rl / 2, 0);
      shape.lineTo(rl / 2, 0);
      if (dirZ < 0) shape.lineTo(-rl / 2, rh);
      else shape.lineTo(rl / 2, rh);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: rw, bevelEnabled: false });
      geo.rotateY(-Math.PI / 2);
      geo.translate(rw / 2, 0, 0);
      const mesh = new THREE.Mesh(geo, rampMat);
      mesh.position.set(rx, floorY, rz);
      g.add(mesh);

      // Faixa luminosa na borda de decolagem
      const lip = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.18, 0.5), rampTopMat);
      lip.position.set(rx, floorY + rh, rz + (dirZ < 0 ? -rl / 2 : rl / 2));
      g.add(lip);

      this.ramps.push({ x: rx, z: rz, hw: rw / 2, hl: rl / 2, h: rh, dirZ });
    };

    // Rampas alinhadas com as fileiras de carros
    // Fileira Central-Norte (carros em x=-772, z=254..268)
    addRamp(-772, 276, 10, 9.5, 2.35, -1); // Sobe sentido Norte -> pula sobre os carros!
    addRamp(-772, 245, 10, 9.5, 2.35, 1);  // Sobe sentido Sul -> pula sobre os carros!
    // Fileira Leste (carros em x=-740, z=273..287)
    addRamp(-740, 295, 9, 8.5, 2.15, -1);
    addRamp(-740, 265, 9, 8.5, 2.15, 1);
    // Fileira Oeste (carros em x=-804, z=273..287)
    addRamp(-804, 295, 9, 8.5, 2.15, -1);
    addRamp(-804, 265, 9, 8.5, 2.15, 1);
    // Fileira Sul (carros em x=-772, z=308..320)
    addRamp(-772, 328, 10, 9.0, 2.25, -1);

    // Construção dos 20 carros esmagáveis (4 fileiras de 5 carros)
    const junkColors = [0xd62828, 0xf77f00, 0x457b9d, 0x2a9d8f, 0xe9c46a, 0x8338ec, 0x6c757d];
    const carBodyGeo = new THREE.BoxGeometry(4.2, 0.72, 1.95);
    const carCabGeo = new THREE.BoxGeometry(2.1, 0.56, 1.72);
    const carWheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 8);
    carWheelGeo.rotateX(Math.PI / 2);
    const carWheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25, metalness: 0.6 });

    const addCarRow = (rowX, zStart, count, spacing) => {
      for (let i = 0; i < count; i++) {
        const czCar = zStart + i * spacing;
        const cg = new THREE.Group();
        const col = junkColors[(this.crushCars.length) % junkColors.length];
        const bMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.55, metalness: 0.2 });
        const body = new THREE.Mesh(carBodyGeo, bMat);
        body.position.y = 0.62;
        const cab = new THREE.Mesh(carCabGeo, glassMat);
        cab.position.set(-0.15, 1.18, 0);
        cg.add(body, cab);
        for (const wx of [-1.25, 1.25]) {
          for (const wz of [-0.95, 0.95]) {
            const wh = new THREE.Mesh(carWheelGeo, carWheelMat);
            wh.position.set(wx, 0.36, wz);
            cg.add(wh);
          }
        }
        cg.position.set(rowX, floorY, czCar);
        g.add(cg);
        this.crushCars.push({
          mesh: cg,
          x: rowX,
          z: czCar,
          hw: 2.35,
          hl: 1.15,
          h: 1.38,
          crushed: false,
          regenTimer: 0,
          squash: 1,
        });
      }
    };

    addCarRow(-772, 253, 5, 3.2); // Fileira Central-Norte
    addCarRow(-740, 273, 5, 3.1); // Fileira Leste
    addCarRow(-804, 273, 5, 3.1); // Fileira Oeste
    addCarRow(-772, 307, 5, 3.1); // Fileira Sul

    // 8. Obstáculos extras: Lombadas de Terra, Pilhas de Pneus Gigantes e 2 Plataformas/Contêineres Escaláveis
    const dirtMat = new THREE.MeshStandardMaterial({ color: this.isNeon ? 0x3b2f4a : 0x8b623c, roughness: 0.95 });
    const moundCoords = [[-756, 236, 5.5, 1.15], [-788, 236, 5.5, 1.15], [-756, 304, 5.2, 1.1], [-788, 304, 5.2, 1.1]];
    for (const [mx, mz, mr, mh] of moundCoords) {
      const mGeo = new THREE.SphereGeometry(mr, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
      mGeo.scale(1, mh / mr, 1);
      const mound = new THREE.Mesh(mGeo, dirtMat);
      mound.position.set(mx, floorY, mz);
      g.add(mound);
      this.mounds.push({ x: mx, z: mz, r: mr, h: mh });
    }

    // Pilhas de pneus gigantes (obstáculos decorativos + contornáveis no slalom)
    const tireStackGeo = new THREE.TorusGeometry(1.15, 0.45, 8, 14);
    tireStackGeo.rotateX(Math.PI / 2);
    const tireStackMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
    const tirePositions = [[-756, 286], [-788, 286], [-756, 266], [-788, 266], [-724, 250], [-820, 250]];
    for (const [tx, tz] of tirePositions) {
      for (let k = 0; k < 2; k++) {
        const tm = new THREE.Mesh(tireStackGeo, tireStackMat);
        tm.position.set(tx, floorY + 0.45 + k * 0.85, tz);
        g.add(tm);
      }
      this.mounds.push({ x: tx, z: tz, r: 1.8, h: 1.35 });
    }

    // 2 Contêineres / Plataformas metálicas escaláveis com rampa integrada
    const platMat = new THREE.MeshStandardMaterial({ color: this.isNeon ? 0x0f766e : 0x1d4ed8, roughness: 0.5, metalness: 0.35 });
    for (const px of [-726, -818]) {
      const plat = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.45, 12), platMat);
      plat.position.set(px, floorY + 0.725, 294);
      g.add(plat);
      this.platforms.push({ x: px, z: 294, hw: 2.8, hl: 6.0, h: 1.45 });
      addRamp(px, 303, 5.5, 6.0, 1.45, -1);
      addRamp(px, 285, 5.5, 6.0, 1.45, 1);
    }

    // 9. Portal 3D na entrada Leste da Arena (acesso rápido às 15 Corridas)
    const pg = new THREE.Group();
    const ringMat = new THREE.MeshBasicMaterial({ color: this.isNeon ? 0x00f5ff : 0xffbe0b });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.2, 8, 28), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.4;
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(3.1, 3.1, 0.12, 20),
      new THREE.MeshBasicMaterial({ color: this.isNeon ? 0xff2a85 : 0xff6b35, transparent: true, opacity: 0.35 })
    );
    pad.position.y = 0.16;
    pg.add(ring, pad);
    pg.position.set(ARENA_SPEC.portal.x, 0.08, ARENA_SPEC.portal.z);
    g.add(pg);
    this.portalRing = ring;

    scene.add(g);

    // Registrar Landmark da Arena
    if (Array.isArray(LANDMARKS)) {
      LANDMARKS.push({
        id: 'arena_monster',
        name: this.isNeon ? 'Arena Monster Neon' : 'Arena Monster Solara',
        x: ARENA_SPEC.portal.x,
        z: ARENA_SPEC.portal.z,
        r: 26,
        look: [cx, 6, cz],
      });
    }
  }

  // ---- Animação da Torcida NPC nas arquibancadas
  _updateCrowd(t) {
    if (!this.crowdInst || !this.crowdHeadsInst) return;
    const mat = new THREE.Matrix4();
    const hype = this.crowdHype;
    for (let i = 0; i < this.crowdData.length; i++) {
      const s = this.crowdData[i];
      const speed = 3.2 + hype * 5.0;
      const amp = 0.14 + hype * 0.32;
      const jump = Math.max(0, Math.sin(t * speed + s.phase)) * amp;
      mat.makeTranslation(s.x, s.y + 0.52 + jump, s.z);
      this.crowdInst.setMatrixAt(i, mat);
      mat.makeTranslation(s.x, s.y + 1.24 + jump, s.z);
      this.crowdHeadsInst.setMatrixAt(i, mat);
    }
    this.crowdInst.instanceMatrix.needsUpdate = true;
    this.crowdHeadsInst.instanceMatrix.needsUpdate = true;
  }

  // ---- Construção de um Monster Truck 3D (usado nos 6 jogáveis + 3 rivais IA)
  _createTruckMesh(spec) {
    const root = new THREE.Group();
    const bodyCol = this.isNeon && spec.neonBody != null ? spec.neonBody : spec.bodyColor;
    const accCol = this.isNeon && spec.neonAccent != null ? spec.neonAccent : spec.accentColor;
    const sprCol = this.isNeon && spec.neonSpring != null ? spec.neonSpring : spec.springColor;

    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.32, metalness: 0.45 });
    const accMat = new THREE.MeshStandardMaterial({ color: accCol, roughness: 0.35, metalness: 0.55 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85, metalness: 0.15 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.85 });
    const springMat = new THREE.MeshStandardMaterial({
      color: sprCol,
      emissive: sprCol,
      emissiveIntensity: this.isNeon ? 0.55 : 0.18,
      roughness: 0.35,
    });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.7 });
    const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
    const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });

    // Grupo do Chassi Suspenso (move/inclina independentemente das rodas!)
    const chassis = new THREE.Group();
    chassis.position.y = 2.05;
    root.add(chassis);

    // Sub-chassi / longarinas visíveis
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.36, 4.6), darkMat);
    frame.position.set(0, -0.35, 0);
    chassis.add(frame);

    // Carroceria muscular de caminhonete tunada
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.88, 5.25), bodyMat);
    lowerBody.position.set(0, 0.22, 0);
    chassis.add(lowerBody);

    // Faixa esportiva central no capô e teto
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.9, 5.3), accMat);
    stripe.position.set(0, 0.24, 0);
    chassis.add(stripe);

    // Capô elevado com entrada de ar (blower/scoop)
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 1.15), chromeMat);
    scoop.position.set(0, 0.78, 1.45);
    chassis.add(scoop);

    // Cabine da caminhonete
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.96, 2.05), bodyMat);
    cabin.position.set(0, 1.1, 0.15);
    chassis.add(cabin);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.72, 2.12), glassMat);
    windshield.position.set(0, 1.12, 0.15);
    chassis.add(windshield);

    // Santantônio na caçamba + 4 Faróis de teto
    const rollBar = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.18, 0.18), chromeMat);
    rollBar.position.set(0, 1.66, -0.92);
    chassis.add(rollBar);
    for (const rx of [-0.96, 0.96]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 0.16), chromeMat);
      leg.position.set(rx, 1.14, -0.92);
      chassis.add(leg);
    }
    for (const lx of [-0.72, -0.24, 0.24, 0.72]) {
      const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.22, 8), headLightMat);
      spot.rotation.x = Math.PI / 2;
      spot.position.set(lx, 1.72, 0.85);
      chassis.add(spot);
    }

    // Para-choque dianteiro reforçado (bull-bar) + faróis principais
    const bullBar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.42, 0.35), chromeMat);
    bullBar.position.set(0, 0.12, 2.75);
    chassis.add(bullBar);
    for (const hx of [-0.88, 0.88]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.26, 0.1), headLightMat);
      hl.position.set(hx, 0.38, 2.66);
      chassis.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.24, 0.1), tailLightMat);
      tl.position.set(hx, 0.36, -2.66);
      chassis.add(tl);
    }

    // Escapamentos esportivos duplos + cones de chama do Nitro
    const flames = [];
    const flameMat = new THREE.MeshBasicMaterial({
      color: this.isNeon ? 0x00f5ff : 0xff6b00,
      transparent: true,
      opacity: 0.9,
    });
    for (const ex of [-0.75, 0.75]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.1, 8), chromeMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(ex, -0.05, -2.75);
      chassis.add(pipe);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.9, 8), flameMat);
      flame.rotation.x = -Math.PI / 2;
      flame.position.set(ex, -0.05, -3.95);
      flame.visible = false;
      chassis.add(flame);
      flames.push(flame);
    }

    // 4 Rodas Gigantes com Cravos + Molas/Amortecedores Visíveis Coloridos
    const wheels = [];
    const springs = [];
    const rimMat = new THREE.MeshStandardMaterial({ color: spec.rimColor || 0xf8fafc, metalness: 0.75, roughness: 0.25 });
    const cornerOffsets = [
      { x: -1.68, z: 1.85, front: true },  // FL
      { x: 1.68, z: 1.85, front: true },   // FR
      { x: -1.68, z: -1.85, front: false }, // RL
      { x: 1.68, z: -1.85, front: false },  // RR
    ];

    for (const c of cornerOffsets) {
      const steerPivot = new THREE.Group();
      steerPivot.position.set(c.x, 1.18, c.z);
      const wheelSpin = new THREE.Group();
      const tire = new THREE.Mesh(this._sharedGeo.tire, darkMat);
      const rim = new THREE.Mesh(this._sharedGeo.rim, rimMat);
      wheelSpin.add(tire, rim);
      // Cravos (tread lugs) ao redor do pneu gigante
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        const lug = new THREE.Mesh(this._sharedGeo.lug, darkMat);
        lug.position.set(0, Math.sin(ang) * 1.18, Math.cos(ang) * 1.18);
        lug.rotation.x = -ang;
        wheelSpin.add(lug);
      }
      steerPivot.add(wheelSpin);
      root.add(steerPivot);
      wheels.push({ pivot: steerPivot, spin: wheelSpin, baseX: c.x, baseZ: c.z, front: c.front, offsetY: 0 });

      // Mola / amortecedor colorido visível ligando eixo ao chassi
      const sp = new THREE.Mesh(this._sharedGeo.spring, springMat);
      sp.position.set(c.x * 0.72, 1.55, c.z);
      root.add(sp);
      springs.push(sp);
    }

    return { root, chassis, wheels, springs, flames };
  }

  _buildTrucks() {
    const scene = this.G.scene;
    for (let i = 0; i < MONSTER_TRUCK_SPECS.length; i++) {
      const spec = MONSTER_TRUCK_SPECS[i];
      const visual = this._createTruckMesh(spec);
      const gy = this.arenaElevationAt(spec.x, spec.z);
      visual.root.position.set(spec.x, gy, spec.z);
      visual.root.rotation.y = spec.h;
      scene.add(visual.root);

      this.trucks.push({
        index: i,
        id: spec.id,
        name: this.truckName(spec),
        spec,
        x: spec.x,
        y: gy,
        z: spec.z,
        h: spec.h,
        vx: 0,
        vy: 0,
        vz: 0,
        speed: 0,
        steer: 0,
        wheelRot: 0,
        nitro: 1.0,
        nitroActive: false,
        airborne: false,
        airStartY: gy,
        // Suspensão dinâmica (mensurável!)
        suspOffset: 0,
        suspVel: 0,
        bodyPitch: 0,
        bodyRoll: 0,
        wheelOffsets: [0, 0, 0, 0],
        stuckTimer: 0,
        ...visual,
      });
    }
  }

  _buildFxPool() {
    const scene = this.G.scene;
    for (let i = 0; i < 36; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xd6b08c, transparent: true, opacity: 0.7, depthWrite: false });
      const mesh = new THREE.Mesh(this._sharedGeo.fx, mat);
      mesh.visible = false;
      scene.add(mesh);
      this._fxPool.push({ mesh, mat, life: 0, maxLife: 0.5, vx: 0, vy: 0, vz: 0, s0: 0.6 });
    }
  }

  _spawnFx(x, y, z, colorHex, count = 4, spread = 3.2) {
    for (let k = 0; k < count; k++) {
      const p = this._fxPool[this._fxIdx];
      this._fxIdx = (this._fxIdx + 1) % this._fxPool.length;
      p.life = p.maxLife = 0.42 + Math.random() * 0.32;
      p.s0 = 0.45 + Math.random() * 0.55;
      p.vx = (Math.random() - 0.5) * spread;
      p.vy = 1.6 + Math.random() * 3.0;
      p.vz = (Math.random() - 0.5) * spread;
      p.mesh.position.set(x + (Math.random() - 0.5) * 1.2, y + 0.4, z + (Math.random() - 0.5) * 1.2);
      p.mesh.scale.setScalar(p.s0);
      p.mat.color.setHex(colorHex);
      p.mat.opacity = 0.8;
      p.mesh.visible = true;
    }
  }

  _updateFx(dt) {
    for (let i = 0; i < this._fxPool.length; i++) {
      const p = this._fxPool[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      const u = 1 - p.life / p.maxLife;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vy -= 4.2 * dt;
      p.mesh.scale.setScalar(p.s0 * (1 + u * 1.8));
      p.mat.opacity = (1 - u) * 0.75;
    }
  }

  // ---- Cálculo exato de elevação na Arena (piso + rampas + lombadas + plataformas + carros-obstáculo)
  arenaElevationAt(x, z, includeCrushCars = true) {
    const { x0, x1, z0, z1, floorY } = ARENA_SPEC;
    const inArena = x >= x0 - 4 && x <= x1 + 4 && z >= z0 - 4 && z <= z1 + 4;
    if (!inArena) return groundY(x, z);
    const base = baseGroundY(x, z);

    let y = Math.max(base, floorY);

    // Rampas
    for (const r of this.ramps) {
      if (Math.abs(x - r.x) <= r.hw + 0.8 && Math.abs(z - r.z) <= r.hl + 0.4) {
        const t = r.dirZ < 0
          ? clamp((r.z + r.hl - z) / (r.hl * 2), 0, 1)
          : clamp((z - (r.z - r.hl)) / (r.hl * 2), 0, 1);
        y = Math.max(y, floorY + t * r.h);
      }
    }

    // Lombadas de terra e pilhas de pneus
    for (const m of this.mounds) {
      const d = Math.hypot(x - m.x, z - m.z);
      if (d < m.r) {
        const u = 1 - (d / m.r) * (d / m.r);
        y = Math.max(y, floorY + u * m.h);
      }
    }

    // Contêineres / plataformas escaláveis
    for (const pl of this.platforms) {
      if (Math.abs(x - pl.x) <= pl.hw + 0.5 && Math.abs(z - pl.z) <= pl.hl + 0.5) {
        y = Math.max(y, floorY + pl.h);
      }
    }

    // Carros-obstáculo (Monster Truck sobe e passa por cima!)
    if (includeCrushCars) {
      for (const c of this.crushCars) {
        if (Math.abs(x - c.x) <= c.hw + 0.9 && Math.abs(z - c.z) <= c.hl + 0.9) {
          const ch = c.crushed ? 0.55 : c.h;
          y = Math.max(y, floorY + ch);
        }
      }
    }
    return y;
  }

  _rampSlopeAt(x, z) {
    for (const r of this.ramps) {
      if (Math.abs(x - r.x) <= r.hw + 0.5 && Math.abs(z - r.z) <= r.hl + 0.3) {
        return r;
      }
    }
    return null;
  }

  // ---- Hooks no mundo para permitir dirigir carros normais e andar a pé na Arena livremente
  _hookWorld() {
    if (HOOKS && Array.isArray(HOOKS.grounds)) {
      HOOKS.grounds.push((x, z) => {
        const { x0, x1, z0, z1, floorY } = ARENA_SPEC;
        if (x >= x0 - 4 && x <= x1 + 4 && z >= z0 - 4 && z <= z1 + 4) {
          return this.arenaElevationAt(x, z, false);
        }
        return null;
      });
    }
    if (HOOKS && Array.isArray(HOOKS.surfs)) {
      HOOKS.surfs.push((x, z) => {
        const { x0, x1, z0, z1 } = ARENA_SPEC;
        // t532: HOOKS.surf devolve o MULTIPLICADOR numérico de aderência (vehicles.js usa surf em contas);
        // antes devolvia a string 'road' → surf virava NaN → velocidade NaN → erro de áudio a cada quadro e o jogo travava perto da arena.
        if (x >= x0 - 24 && x <= x1 + 52 && z >= z0 - 8 && z <= z1 + 8) {
          return 1.0;
        }
        return null;
      });
    }
  }

  // ---- WebAudio: Motor V8 grave + Nitro + Impacto de esmagamento de carros
  _playImpactSound(type = 'crush') {
    if (type === 'crush') this.stats.crushSounds++;
    else if (type === 'nitro') this.stats.nitroPlays++;

    const au = this.G.audio;
    if (!au || !au.ok || !au.ctx) return;
    try {
      const ctx = au.ctx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      if (type === 'crush') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(145, now);
        osc.frequency.exponentialRampToValueAtTime(38, now + 0.22);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      } else if (type === 'nitro') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(68, now);
        osc.frequency.exponentialRampToValueAtTime(132, now + 0.35);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      } else {
        // landing thud
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(95, now);
        osc.frequency.exponentialRampToValueAtTime(32, now + 0.18);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      }
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    } catch (_) {}
  }

  // ---- Entrar / Sair de um Monster Truck
  enterTruck(truckOrIdx) {
    const tr = typeof truckOrIdx === 'number' ? this.trucks[truckOrIdx] : truckOrIdx;
    if (!tr) return false;
    const p = this.G.player;
    if (!p) return false;

    if (p.vehicle && this.G.leaveCar) this.G.leaveCar(true);
    this.activeTruck = tr;
    this.nearTruck = null;
    if (this.G.hero && this.G.hero.g) this.G.hero.g.visible = false;
    p.x = tr.x; p.y = tr.y + 1.8; p.z = tr.z; p.h = tr.h;
    p.vx = 0; p.vy = 0; p.vz = 0;
    this.G.camYaw = tr.h;

    if (this.nitroBtnEl) this.nitroBtnEl.hidden = false;
    if (this.exitVehBtnEl) this.exitVehBtnEl.hidden = false;
    if (this.promptEl) this.promptEl.hidden = true;

    if (this.G.ui && this.G.ui.toast) {
      this.G.ui.toast('🚛 ' + tr.name + ' · WASD dirige · Shift/🔥 Nitro V8 · Passe por cima de carros e rampas!', 3000);
    }
    return true;
  }

  exitTruck(silent = false) {
    const tr = this.activeTruck;
    if (!tr) return false;
    this.activeTruck = null;
    tr.nitroActive = false;
    tr.vx *= 0.2; tr.vz *= 0.2; tr.speed = 0;
    for (const f of tr.flames) f.visible = false;

    const p = this.G.player;
    if (p) {
      const sideX = tr.x + Math.cos(tr.h) * 3.8;
      const sideZ = tr.z - Math.sin(tr.h) * 3.8;
      p.x = sideX;
      p.z = sideZ;
      p.y = this.arenaElevationAt(sideX, sideZ, false);
      p.vx = 0; p.vy = 0; p.vz = 0;
      if (this.G.hero && this.G.hero.g) {
        this.G.hero.g.visible = true;
        this.G.hero.g.position.set(p.x, p.y, p.z);
      }
    }

    if (this.nitroBtnEl) this.nitroBtnEl.hidden = true;
    if (this.exitVehBtnEl) this.exitVehBtnEl.hidden = true;
    if (!silent && this.G.ui && this.G.ui.toast) {
      this.G.ui.toast('🚪 Saiu do ' + tr.name, 1600);
    }
    return true;
  }

  // ---- Teleporte rápido para a Arena Monster Truck ou Monster Truck mais próximo
  goToArena(autoEnter = true) {
    this.closeMenu();
    const tr = this.trucks[0];
    if (!tr) return;
    if (this.activeTruck && this.activeTruck !== tr) this.exitTruck(true);
    tr.x = ARENA_SPEC.entrySpawn.x;
    tr.z = ARENA_SPEC.entrySpawn.z;
    tr.h = ARENA_SPEC.entrySpawn.h;
    tr.y = this.arenaElevationAt(tr.x, tr.z, false);
    tr.vx = 0; tr.vy = 0; tr.vz = 0; tr.speed = 0;
    tr.root.position.set(tr.x, tr.y, tr.z);
    tr.root.rotation.y = tr.h;
    if (autoEnter) this.enterTruck(tr);
    if (this.G.snapCam) this.G.snapCam();
    if (this.G.ui && this.G.ui.toast) {
      this.G.ui.toast('🏟️ Bem-vindo à ' + (this.isNeon ? 'Arena Monster Neon' : 'Arena Monster Solara') + '!', 2600);
    }
  }

  setGpsToArena(raceIdx = -1) {
    const target = raceIdx >= 0 && MONSTER_RACES[raceIdx]
      ? { x: MONSTER_RACES[raceIdx].startX, z: MONSTER_RACES[raceIdx].startZ, label: this.raceName(MONSTER_RACES[raceIdx]) }
      : { x: ARENA_SPEC.portal.x, z: ARENA_SPEC.portal.z, label: 'Arena Monster Truck' };
    if (this.G.setGps) this.G.setGps(target.x, target.z, target.label);
    else if (this.G.gps) { this.G.gps.x = target.x; this.G.gps.z = target.z; this.G.gps.label = target.label; }
    if (this.G.ui && this.G.ui.toast) this.G.ui.toast('📍 GPS: ' + target.label, 2200);
  }

  // ---- Sistema das 15 Corridas Únicas na Arena com 3 Rivais IA Monster Truck
  startRace(indexOrId) {
    const def = typeof indexOrId === 'number'
      ? MONSTER_RACES[indexOrId]
      : MONSTER_RACES.find(r => r.id === indexOrId);
    if (!def) return false;

    this.closeMenu();
    if (this.race) this.exitRace(true);

    // Regenera todos os carros esmagáveis para a nova corrida
    for (const c of this.crushCars) {
      c.crushed = false;
      c.regenTimer = 0;
      c.squash = 1;
      c.mesh.scale.set(1, 1, 1);
      c.mesh.rotation.z = 0;
    }

    // Garante que o jogador está em um Monster Truck na linha de largada
    const playerTruck = this.activeTruck || this.trucks[0];
    if (this.activeTruck !== playerTruck) this.enterTruck(playerTruck);

    const ux = Math.sin(def.startH), uz = Math.cos(def.startH);
    const rx = -uz, rz = ux;
    playerTruck.x = def.startX - ux * 2.5 - rx * 2.4;
    playerTruck.z = def.startZ - uz * 2.5 - rz * 2.4;
    playerTruck.y = this.arenaElevationAt(playerTruck.x, playerTruck.z, false);
    playerTruck.h = def.startH;
    playerTruck.vx = 0; playerTruck.vy = 0; playerTruck.vz = 0; playerTruck.speed = 0;
    playerTruck.nitro = 1.0;
    playerTruck.root.position.set(playerTruck.x, playerTruck.y, playerTruck.z);
    playerTruck.root.rotation.y = playerTruck.h;
    this.G.camYaw = def.startH;

    // Grupo visual dos checkpoints + seta 3D + 3 Rivais IA Monster Truck
    const rg = new THREE.Group();
    rg.name = 'MonsterRace530';
    this.G.scene.add(rg);
    this.raceGroup = rg;

    const cps = def.pts.map(([px, pz], idx) => {
      const cy = this.arenaElevationAt(px, pz, false);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(4.4, 0.24, 8, 24),
        new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: idx === 1 ? 0.95 : 0.3 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(px, cy + 0.55, pz);
      rg.add(ring);
      return { x: px, z: pz, y: cy, ring };
    });

    // Seta 3D guia acima do Monster Truck
    const arrow3D = new THREE.Mesh(
      new THREE.ConeGeometry(0.95, 2.4, 8),
      new THREE.MeshBasicMaterial({ color: def.color })
    );
    arrow3D.rotation.x = Math.PI / 2;
    rg.add(arrow3D);

    // 3 Rivais IA Monster Truck
    const rivalColors = [
      { bodyColor: 0xff006e, accentColor: 0xffbe0b, springColor: 0x00f5ff, rimColor: 0xffffff },
      { bodyColor: 0x06d6a0, accentColor: 0x111827, springColor: 0xffbe0b, rimColor: 0xe2e8f0 },
      { bodyColor: 0x8338ec, accentColor: 0x00f5ff, springColor: 0xff2a85, rimColor: 0xf8fafc },
    ];
    const gridOffsets = [
      { fwd: -2.5, lat: 2.6 },
      { fwd: -9.5, lat: -2.4 },
      { fwd: -9.5, lat: 2.6 },
    ];
    const rivals = [];
    for (let i = 0; i < 3; i++) {
      const vis = this._createTruckMesh(rivalColors[i]);
      const go = gridOffsets[i];
      const gx = def.startX + ux * go.fwd + rx * go.lat;
      const gz = def.startZ + uz * go.fwd + rz * go.lat;
      const gy = this.arenaElevationAt(gx, gz, false);
      vis.root.position.set(gx, gy, gz);
      vis.root.rotation.y = def.startH;
      rg.add(vis.root);
      rivals.push({
        name: ['Titã Rival Alpha', 'Colosso Rival Beta', 'Fúria Rival Gamma'][i],
        x: gx, y: gy, z: gz, h: def.startH,
        speed: 19 + i * 2.1,
        cpIdx: 1 % cps.length,
        lap: 1,
        progress: 0,
        finished: false,
        wheelRot: 0,
        ...vis,
      });
    }

    this.race = {
      def,
      cps,
      arrow3D,
      rivals,
      lap: 1,
      cpIdx: 1 % cps.length,
      totalCps: cps.length * def.laps,
      passedCps: 0,
      carsCrushedInRace: 0,
      jumpsInRace: 0,
      startTime: performance.now(),
      finished: false,
    };

    this.crowdHype = 1.0;
    if (this.hudEl) this.hudEl.hidden = false;
    this._updateHud();
    if (this.G.ui && this.G.ui.toast) {
      this.G.ui.toast('🏁 ' + this.raceName(def) + ' · ' + def.laps + ' voltas contra 3 rivais Monster Truck!', 2800);
    }
    return true;
  }

  exitRace(silent = false) {
    if (!this.race) return false;
    if (this.raceGroup && this.G.scene) {
      this.G.scene.remove(this.raceGroup);
      this.raceGroup = null;
    }
    this.race = null;
    if (this.hudEl) this.hudEl.hidden = true;
    if (!silent && this.G.ui && this.G.ui.toast) {
      this.G.ui.toast('🏁 Saiu da corrida · Continue livre pela Arena ou pela cidade!', 2200);
    }
    return true;
  }

  _finishRace() {
    const R = this.race;
    if (!R || R.finished) return;
    R.finished = true;

    const place = this._computePlace();
    const medal = place === 1 ? 'gold' : place === 2 ? 'silver' : place === 3 ? 'bronze' : 'none';
    const mult = place === 1 ? 1.0 : place === 2 ? 0.75 : place === 3 ? 0.55 : 0.3;
    const bonus = R.carsCrushedInRace * 25 + R.jumpsInRace * 30;
    const cash = Math.round(R.def.prize * mult) + bonus;
    const score = Math.round(1200 + (4 - place) * 550 + bonus * 4);

    this._recordResult(R.def.id, medal, place);
    this.stats.racesCompleted++;

    if (this.G.addMoney) this.G.addMoney(cash);
    if (this.G.saveNow) this.G.saveNow();

    // Integração automática com G.fama529 (curtidas, seguidores, Moral e post viral!)
    if (this.G.fama529 && typeof this.G.fama529.recordRace === 'function') {
      try {
        this.G.fama529.recordRace({
          category: 'circuito',
          name: this.raceName(R.def),
          medal,
          place,
          score,
          vehicleLabel: this.activeTruck ? this.activeTruck.name : 'Monster Truck',
        });
      } catch (_) {}
    }

    this.crowdHype = 1.0;
    if (this.G.ui && this.G.ui.toast) {
      this.G.ui.toast(
        (MEDAL_ICON[medal] || '🏁') + ' ' + this.raceName(R.def) + ' · ' + place + 'º lugar · +$' + cash + '!',
        4200
      );
    }

    this.exitRace(true);
  }

  _computePlace() {
    const R = this.race;
    if (!R || !this.activeTruck) return 1;
    const target = R.cps[R.cpIdx];
    const pDist = target ? Math.hypot(this.activeTruck.x - target.x, this.activeTruck.z - target.z) : 0;
    const pScore = R.passedCps * 1000 - pDist;
    let place = 1;
    for (const rv of R.rivals) {
      if (rv.finished || rv.progress > pScore) place++;
    }
    return clamp(place, 1, 4);
  }

  // ---- Loop de condução do Monster Truck (suspensão real, Nitro, rampas, carros esmagáveis)
  drive(dt, mx, my, input) {
    const tr = this.activeTruck;
    if (!tr) return false;
    dt = Math.min(dt || 0.016, 0.05);

    const thr = (this.keys.w ? 1 : 0) - (this.keys.s ? 1 : 0) + (Math.abs(my || 0) > 0.08 ? my : 0);
    const str = (this.keys.a ? 1 : 0) - (this.keys.d ? 1 : 0) + (Math.abs(mx || 0) > 0.08 ? -mx : 0);
    const wantNitro = !!(this.keys.nitro || this.nitroTouch || (input && input.nitro));
    const wantBrake = !!(this.keys.brake || (input && input.hb));

    const throttle = clamp(thr, -1, 1);
    const steerIn = clamp(str, -1, 1);

    // Nitro dedicado
    if (wantNitro && tr.nitro > 0.04) {
      if (!tr.nitroActive && this._nitroSoundCooldown <= 0) {
        this._playImpactSound('nitro');
        this._nitroSoundCooldown = 0.65;
      }
      tr.nitroActive = true;
      tr.nitro = Math.max(0, tr.nitro - dt * 0.24);
    } else {
      tr.nitroActive = false;
      tr.nitro = Math.min(1.0, tr.nitro + dt * 0.14);
    }
    if (this._nitroSoundCooldown > 0) this._nitroSoundCooldown -= dt;

    // Aceleração e velocidade (Nitro aumenta força e velocidade máxima!)
    const maxSpd = tr.nitroActive ? 46 : 30;
    const accel = tr.nitroActive ? 42 : 24;
    if (Math.abs(throttle) > 0.05) {
      tr.speed += throttle * accel * dt;
    } else if (tr.nitroActive) {
      tr.speed += accel * 0.85 * dt;
    } else {
      tr.speed *= Math.max(0, 1 - dt * 2.4);
    }
    if (wantBrake) tr.speed *= Math.max(0, 1 - dt * 6.0);
    tr.speed = clamp(tr.speed, -15, maxSpd);

    // Direção responsiva
    tr.steer = lerp(tr.steer, steerIn * 0.52, Math.min(1, dt * 10));
    const speedFactor = clamp(Math.abs(tr.speed) / 8, 0, 1);
    const turnDir = tr.speed >= -0.2 ? 1 : -1;
    tr.h += tr.steer * 2.55 * speedFactor * turnDir * dt;

    const fx = Math.sin(tr.h), fz = Math.cos(tr.h);
    tr.vx = fx * tr.speed;
    tr.vz = fz * tr.speed;

    const nextPos = { x: tr.x + tr.vx * dt, z: tr.z + tr.vz * dt };
    // Colisão com prédios/arquibancadas + auto-ajuste suave para nunca trancar
    const hit = collide(nextPos, 2.1, false, tr.y + 0.8);
    if (hit) {
      tr.speed *= 0.55;
      tr.suspVel -= 2.2;
      // Auto-desvio suave se bater de frente
      tr.h += (hit.x * fz - hit.z * fx >= 0 ? 1 : -1) * 0.45 * dt * 8;
    }

    tr.x = clamp(nextPos.x, -1080, 385);
    tr.z = clamp(nextPos.z, -700, 880);

    // Física vertical: rampas, carros esmagáveis, saltos e gravidade
    const ground = this.arenaElevationAt(tr.x, tr.z, true);
    const prevY = tr.y;

    if (tr.y > ground + 0.08 || tr.vy > 0.2) {
      tr.airborne = true;
      tr.vy -= 21.5 * dt;
      tr.y += tr.vy * dt;
      if (tr.y > tr.airStartY) {
        const jumpH = tr.y - ARENA_SPEC.floorY;
        if (jumpH > this.stats.bestJump) this.stats.bestJump = jumpH;
      }
      if (tr.y <= ground) {
        const impactVy = Math.abs(tr.vy);
        tr.y = ground;
        tr.vy = 0;
        tr.airborne = false;
        // Compressão forte da suspensão no pouso!
        tr.suspVel -= clamp(impactVy * 0.52, 1.5, 6.5);
        tr.bodyPitch += clamp(impactVy * 0.025, 0.04, 0.22);
        this._spawnFx(tr.x, tr.y, tr.z, 0xc29b6f, 6, 4.5);
        if (impactVy > 5) {
          this._playImpactSound('land');
          this.crowdHype = Math.min(1, this.crowdHype + 0.45);
          if (this.race) this.race.jumpsInRace++;
        }
      }
    } else {
      // No solo ou subindo rampa / carro-obstáculo
      const dy = ground - prevY;
      tr.y = ground > prevY
        ? Math.max(ground, lerp(prevY, ground, Math.min(1, dt * 24)))
        : lerp(prevY, ground, Math.min(1, dt * 18));
      // Se estiver na crista ou acabando de deixar uma rampa em velocidade -> lança no ar!
      const ramp = this._rampSlopeAt(tr.x, tr.z);
      const activeRamp = ramp || ((tr._lastRamp && ground < prevY - 0.35) ? tr._lastRamp : null);
      if (activeRamp && Math.abs(tr.speed) >= 7) {
        const movingUpRamp = (activeRamp.dirZ < 0 && tr.vz < -3) || (activeRamp.dirZ > 0 && tr.vz > 3);
        const nearLip = !ramp || (activeRamp.dirZ < 0
          ? (tr.z <= activeRamp.z - activeRamp.hl + 3.2)
          : (tr.z >= activeRamp.z + activeRamp.hl - 3.2));
        if (movingUpRamp && nearLip) {
          tr.y = Math.max(tr.y, ARENA_SPEC.floorY + activeRamp.h);
          tr.vy = clamp(Math.abs(tr.speed) * 0.44, 8.2, 16.8);
          tr.airborne = true;
          tr.airStartY = tr.y;
          tr.bodyPitch = -0.24;
          tr._lastRamp = null;
          this.crowdHype = Math.min(1, this.crowdHype + 0.55);
          this._spawnFx(tr.x, tr.y, tr.z, this.isNeon ? 0x00f5ff : 0xffbe0b, 6, 4.0);
        }
      }
      if (!tr.airborne) tr._lastRamp = ramp;
      if (Math.abs(dy) > 0.08) {
        tr.suspVel += clamp(dy * 5.0, -3.5, 3.5);
      }
    }

    if (tr.y > this.stats.maxElevationY) this.stats.maxElevationY = tr.y;

    // Detectar esmagamento real dos carros-obstáculo da Arena!
    for (const c of this.crushCars) {
      if (Math.abs(tr.x - c.x) <= c.hw + 1.2 && Math.abs(tr.z - c.z) <= c.hl + 1.2 && tr.y <= ARENA_SPEC.floorY + 2.5) {
        if (!c.crushed) {
          c.crushed = true;
          c.regenTimer = 12.0;
          c.squash = 0.42;
          c.mesh.scale.set(1.06, 0.42, 1.04);
          c.mesh.rotation.z = (Math.random() - 0.5) * 0.16;
          this.stats.carsCrushed++;
          if (this.race) this.race.carsCrushedInRace++;
          this.crowdHype = 1.0;
          tr.suspVel -= 3.2;
          this._playImpactSound('crush');
          this._spawnFx(c.x, ARENA_SPEC.floorY + 0.9, c.z, 0xff9f1c, 7, 5.2);
          this._saveState();
        }
      }
    }

    // Dinâmica real da suspensão alta (mola-amortecedor + pitch + body roll + 4 rodas independentes)
    const targetPitch = clamp(
      -throttle * 0.11 - (tr.nitroActive ? 0.09 : 0) + (wantBrake ? 0.12 : 0) - clamp(tr.vy * 0.018, -0.22, 0.22),
      -0.28, 0.26
    );
    const targetRoll = clamp(tr.steer * (tr.speed / 22) * 0.24, -0.26, 0.26);

    const kSpring = 42, cDamp = 6.2;
    const suspAcc = -kSpring * tr.suspOffset - cDamp * tr.suspVel;
    tr.suspVel += suspAcc * dt;
    tr.suspOffset = clamp(tr.suspOffset + tr.suspVel * dt, -0.46, 0.46);
    tr.bodyPitch = lerp(tr.bodyPitch, targetPitch, Math.min(1, dt * 8));
    tr.bodyRoll = lerp(tr.bodyRoll, targetRoll, Math.min(1, dt * 8));

    const flexMag = Math.abs(tr.suspOffset) + Math.abs(tr.bodyPitch) + Math.abs(tr.bodyRoll);
    if (flexMag > this.stats.maxSuspFlex) this.stats.maxSuspFlex = flexMag;

    // Aplicar transformações 3D visíveis no Monster Truck (chassi, rodas, cravos, molas, chamas Nitro)
    tr.wheelRot += (tr.speed / 1.18) * dt;
    tr.root.position.set(tr.x, tr.y, tr.z);
    tr.root.rotation.y = tr.h;
    tr.chassis.position.y = 2.05 + tr.suspOffset;
    tr.chassis.rotation.x = tr.bodyPitch;
    tr.chassis.rotation.z = tr.bodyRoll;

    for (let i = 0; i < 4; i++) {
      const w = tr.wheels[i];
      const wx = tr.x + Math.cos(tr.h) * w.baseX + Math.sin(tr.h) * w.baseZ;
      const wz = tr.z - Math.sin(tr.h) * w.baseX + Math.cos(tr.h) * w.baseZ;
      const wg = this.arenaElevationAt(wx, wz, true);
      const wOff = clamp(wg - tr.y, -0.38, 0.52);
      tr.wheelOffsets[i] = wOff;
      w.pivot.position.y = 1.18 + wOff;
      w.pivot.rotation.y = w.front ? tr.steer : 0;
      w.spin.rotation.x = tr.wheelRot;

      // Comprime/estica visualmente a mola colorida entre o eixo da roda e o chassi!
      const sp = tr.springs[i];
      const topY = 1.95 + tr.suspOffset + (w.front ? -tr.bodyPitch * 1.4 : tr.bodyPitch * 1.4) + (w.baseX < 0 ? tr.bodyRoll * 1.1 : -tr.bodyRoll * 1.1);
      const botY = 1.18 + wOff;
      const len = clamp(topY - botY, 0.42, 1.55);
      sp.position.y = (topY + botY) * 0.5;
      sp.scale.y = len / 1.15;
    }

    // Chamas do Nitro + poeira ao acelerar na terra
    for (const fl of tr.flames) {
      fl.visible = tr.nitroActive;
      if (tr.nitroActive) {
        fl.scale.set(1 + Math.random() * 0.25, 0.85 + Math.random() * 0.65, 1 + Math.random() * 0.25);
      }
    }
    if ((tr.nitroActive || Math.abs(tr.speed) > 12) && !tr.airborne && Math.random() < 0.35) {
      this._spawnFx(tr.x - fx * 2.5, tr.y, tr.z - fz * 2.5, tr.nitroActive ? (this.isNeon ? 0x00f5ff : 0xffbe0b) : 0xc29b6f, 1, 2.0);
    }

    // Sincronizar posição do jogador com o Monster Truck
    const p = this.G.player;
    if (p) {
      p.x = tr.x; p.y = tr.y + 1.8; p.z = tr.z; p.h = tr.h;
    }

    // Atualizar botão de Nitro com carga
    if (this.nitroBtnEl) {
      this.nitroBtnEl.classList.toggle('active', tr.nitroActive);
    }

    return true;
  }

  // ---- Câmera cinematográfica seguindo o Monster Truck (ou câmera de print)
  cam(camera, dt) {
    if (this._shotCam && camera) {
      const s = this._shotCam;
      camera.position.set(s.pos[0], s.pos[1], s.pos[2]);
      camera.lookAt(s.look[0], s.look[1], s.look[2]);
      return true;
    }
    const tr = this.activeTruck;
    if (!tr || !camera) return false;
    dt = Math.min(dt || 0.016, 0.05);

    const dist = tr.nitroActive ? 13.8 : 12.2;
    const height = 5.4 + clamp(tr.y - ARENA_SPEC.floorY, 0, 5) * 0.25;
    const tx = tr.x - Math.sin(tr.h) * dist;
    const tz = tr.z - Math.cos(tr.h) * dist;
    const ty = tr.y + height;

    camera.position.x = lerp(camera.position.x, tx, Math.min(1, dt * 6.5));
    camera.position.y = lerp(camera.position.y, ty, Math.min(1, dt * 6.5));
    camera.position.z = lerp(camera.position.z, tz, Math.min(1, dt * 6.5));
    camera.lookAt(tr.x + Math.sin(tr.h) * 4, tr.y + 2.1, tr.z + Math.cos(tr.h) * 4);
    return true;
  }

  // ---- Ação tecla E / toque no prompt
  act() {
    if (this.activeTruck) {
      this.exitTruck(false);
      return true;
    }
    if (this.nearTruck) {
      this.enterTruck(this.nearTruck);
      return true;
    }
    if (this.nearPortal) {
      this.openMenu();
      return true;
    }
    return false;
  }

  // ---- Update geral (torcida, regeneração de carros, proximidade, corrida + rivais IA)
  // t538: rampas e plataformas SÓLIDAS pelas laterais e pela traseira vertical.
  // Antes, o "mapa de altura" levantava o carro/Big Truck até o topo quando ele entrava de lado ou por trás
  // (parecia atravessar a parede como fantasma). Agora só a frente baixa (a subida) deixa entrar.
  _solidBlock(o, prev, y, rad, halfLen) {
    let hit = false;
    const F = ARENA_SPEC.floorY;
    for (const r of this.ramps) {
      const top = F + r.h;
      if (y > top + 0.35) continue;
      const x0 = r.x - r.hw, x1 = r.x + r.hw, z0 = r.z - r.hl, z1 = r.z + r.hl;
      const inX = o.x > x0 - rad && o.x < x1 + rad;
      const inZ = o.z > z0 - halfLen && o.z < z1 + halfLen;
      if (!inX || !inZ) continue;
      const lowPlus = r.dirZ < 0;   // dirZ=-1: sobe indo para -z, frente baixa no lado +z
      const prevLat = prev.x > x0 - rad && prev.x < x1 + rad;
      const prevFront = prevLat && (lowPlus ? prev.z >= z1 + halfLen - 0.05 : prev.z <= z0 - halfLen + 0.05);
      const prevIn = prevLat && prev.z > z0 - halfLen && prev.z < z1 + halfLen;
      if (prevFront) continue;
      if (prevIn) {
        // já estava na rampa (subiu pela frente): não deixa escapar pelas laterais atravessando a parede lateral
        const t = lowPlus ? clamp((r.z + r.hl - o.z) / (r.hl * 2), 0, 1) : clamp((o.z - (r.z - r.hl)) / (r.hl * 2), 0, 1);
        const surf = F + t * r.h;
        if (y < surf - 0.3) {
          if (prev.x >= x0 && o.x < x0) { o.x = x0; hit = true; }
          else if (prev.x <= x1 && o.x > x1) { o.x = x1; hit = true; }
        }
        continue;
      }
      const fromLeft = prev.x <= x0 - rad + 0.05;
      const fromRight = prev.x >= x1 + rad - 0.05;
      const fromBack = lowPlus ? prev.z <= z0 - halfLen + 0.05 : prev.z >= z1 + halfLen - 0.05;
      if (fromLeft) { if (o.x > x0 - rad) { o.x = x0 - rad; hit = true; } }
      else if (fromRight) { if (o.x < x1 + rad) { o.x = x1 + rad; hit = true; } }
      else if (fromBack) {
        if (lowPlus) { if (o.z > z0 - halfLen) { o.z = z0 - halfLen; hit = true; } }
        else { if (o.z < z1 + halfLen) { o.z = z1 + halfLen; hit = true; } }
      } else if (prevLat) { /* canto dianteiro */ }
      else {
        // canto lateral/traseiro: empurra para o lado de onde veio
        if (Math.abs(prev.x - r.x) - r.hw > Math.abs(prev.z - r.z) - r.hl) {
          if (prev.x < r.x) { if (o.x > x0 - rad) { o.x = x0 - rad; hit = true; } } else { if (o.x < x1 + rad) { o.x = x1 + rad; hit = true; } }
        } else if (lowPlus ? prev.z < r.z : prev.z > r.z) {
          if (lowPlus) { if (o.z > z0 - halfLen) { o.z = z0 - halfLen; hit = true; } } else { if (o.z < z1 + halfLen) { o.z = z1 + halfLen; hit = true; } }
        }
      }
    }
    for (const pl of this.platforms) {
      if (y > F + pl.h + 0.35) continue;
      if (!(o.z > pl.z - pl.hl - halfLen && o.z < pl.z + pl.hl + halfLen)) continue;
      const x0 = pl.x - pl.hw, x1 = pl.x + pl.hw;
      if (prev.x <= x0 - rad + 0.05 && o.x > x0 - rad) { o.x = x0 - rad; hit = true; }
      else if (prev.x >= x1 + rad - 0.05 && o.x < x1 + rad) { o.x = x1 + rad; hit = true; }
    }
    return hit;
  }

  _solidTick() {
    const G = this.G;
    const list = [];
    const car = !this.activeTruck && G.player && G.player.vehicle;
    if (car && !car.spec.boat && !car.spec.air) list.push({ o: car, rad: Math.max(0.9, (car.spec.w || 1.9) * 0.5), hl: Math.max(1.6, (car.spec.len || 4.2) * 0.5), car: true });
    if (this.activeTruck) list.push({ o: this.activeTruck, rad: 1.9, hl: 3.0, car: false });
    for (const a of list) {
      const o = a.o;
      const prev = o._mbd538Prev;
      if (prev && Math.hypot(o.x - prev.x, o.z - prev.z) < 6) {
        if (this._solidBlock(o, prev, o.y, a.rad, a.hl)) {
          this.stats.solidHits = (this.stats.solidHits || 0) + 1;
          if (a.car) { o.vf = (o.vf || 0) * 0.2; o.vx = (o.vx || 0) * 0.2; o.vz = (o.vz || 0) * 0.2; }
          else { o.speed *= 0.2; o.vx = (o.vx || 0) * 0.2; o.vz = (o.vz || 0) * 0.2; }
        }
      }
      o._mbd538Prev = { x: o.x, z: o.z };
    }
  }

  update(dt, t) {
    dt = Math.min(dt || 0.016, 0.05);
    this._solidTick();

    // Portal girando
    if (this.portalRing) {
      this.portalRing.rotation.z = t * 1.4;
    }

    // Torcida animada + decaimento suave do hype
    this.crowdHype = Math.max(0.15, this.crowdHype - dt * 0.18);
    this._updateCrowd(t);

    // Regeneração dos carros esmagados
    for (const c of this.crushCars) {
      if (c.crushed) {
        c.regenTimer -= dt;
        if (c.regenTimer <= 0) {
          c.crushed = false;
          c.squash = 1;
          c.mesh.scale.set(1, 1, 1);
          c.mesh.rotation.z = 0;
        }
      }
    }

    // Re-limpeza garantida após cidade499 construir suas instâncias lazy-load (0 árvores no estádio!)
    if (!this._recleaned) {
      const N = this.G.nov483 || this.G.novidades;
      const cid = N && N.get && N.get('cidade');
      if (cid && cid.built) {
        this._recleaned = true;
        this._clearArenaInstances();
      }
    }

    // Lançamento real em rampas da Arena também para carros normais (G.player.vehicle)
    const car = !this.activeTruck && this.G.player && this.G.player.vehicle;
    if (car && !car.spec.boat && !car.spec.air) {
      const { x0, x1, z0, z1, floorY } = ARENA_SPEC;
      if (car.x >= x0 - 4 && car.x <= x1 + 4 && car.z >= z0 - 4 && car.z <= z1 + 4) {
        const ramp = this._rampSlopeAt(car.x, car.z);
        const spd = Math.hypot(car.vx || 0, car.vz || 0);
        const activeRamp = ramp || ((car._lastArenaRamp && car.airVy == null) ? car._lastArenaRamp : null);
        if (activeRamp && car.airVy == null && spd >= 7) {
          const movingUp = (activeRamp.dirZ < 0 && (car.vz || 0) < -3) || (activeRamp.dirZ > 0 && (car.vz || 0) > 3);
          const nearLip = !ramp || (activeRamp.dirZ < 0
            ? (car.z <= activeRamp.z - activeRamp.hl + 3.2)
            : (car.z >= activeRamp.z + activeRamp.hl - 3.2));
          if (movingUp && nearLip) {
            car.airY = Math.max(car.y, floorY + activeRamp.h);
            car.airVy = clamp(spd * 0.42, 7.8, 14.5);
            car.y = car.airY;
            car.pitch = -0.20;
            car._lastArenaRamp = null;
            this.crowdHype = Math.min(1, this.crowdHype + 0.45);
            this._spawnFx(car.x, car.y, car.z, this.isNeon ? 0x00f5ff : 0xffbe0b, 5, 3.6);
          }
        }
        car._lastArenaRamp = car.airVy == null ? ramp : null;
      } else {
        car._lastArenaRamp = null;
      }
    }

    // Partículas
    this._updateFx(dt);

    // Proximidade com os 6 Monster Trucks ou Portal da Arena (quando fora de um Monster Truck)
    const p = this.G.player;
    if (p && !this.activeTruck) {
      let best = null, bestD = 7.8;
      for (const tr of this.trucks) {
        const d = Math.hypot(p.x - tr.x, p.z - tr.z);
        if (d < bestD) { bestD = d; best = tr; }
      }
      this.nearTruck = best;
      const dPortal = Math.hypot(p.x - ARENA_SPEC.portal.x, p.z - ARENA_SPEC.portal.z);
      this.nearPortal = !best && dPortal < 8.5;

      if (this.promptEl && this.promptTextEl) {
        if (best) {
          this.promptEl.hidden = false;
          this.promptTextEl.textContent = '🚛 Entrar no ' + best.name + ' (E)';
        } else if (this.nearPortal) {
          this.promptEl.hidden = false;
          this.promptTextEl.textContent = '🏟️ Arena Monster Truck · 15 Corridas (E)';
        } else {
          this.promptEl.hidden = true;
        }
      }
    } else if (this.promptEl) {
      this.promptEl.hidden = true;
    }

    // Loop da corrida ativa (checkpoints + 3 rivais IA + seta 3D + HUD)
    const R = this.race;
    if (R && !R.finished && this.activeTruck) {
      const tr = this.activeTruck;
      const cp = R.cps[R.cpIdx];
      if (cp) {
        const d = Math.hypot(tr.x - cp.x, tr.z - cp.z);
        // Seta 3D apontando para o próximo checkpoint
        R.arrow3D.position.set(tr.x, tr.y + 4.9, tr.z);
        R.arrow3D.lookAt(cp.x, cp.y + 1.5, cp.z);

        if (d < 9.5) {
          cp.ring.material.opacity = 0.25;
          R.passedCps++;
          R.cpIdx = (R.cpIdx + 1) % R.cps.length;
          R.lap = Math.min(R.def.laps, Math.floor(R.passedCps / R.cps.length) + 1);
          if (R.cps[R.cpIdx]) R.cps[R.cpIdx].ring.material.opacity = 0.95;

          if (R.passedCps >= R.totalCps) {
            this._finishRace();
            return;
          }
        }
      }

      // Atualizar os 3 rivais IA Monster Truck
      for (let i = 0; i < R.rivals.length; i++) {
        const rv = R.rivals[i];
        if (rv.finished) continue;
        const rcp = R.cps[rv.cpIdx];
        const dx = rcp.x - rv.x, dz = rcp.z - rv.z;
        const dist = Math.hypot(dx, dz);
        const targetH = Math.atan2(dx, dz);
        rv.h += angDiff(rv.h, targetH) * Math.min(1, dt * 5.2);
        const spd = rv.speed * (0.94 + Math.sin(t * 1.3 + i * 2.1) * 0.08);
        rv.x += Math.sin(rv.h) * spd * dt;
        rv.z += Math.cos(rv.h) * spd * dt;
        const gy = this.arenaElevationAt(rv.x, rv.z, true);
        rv.y = lerp(rv.y, gy, Math.min(1, dt * 12));
        rv.wheelRot += (spd / 1.18) * dt;
        rv.root.position.set(rv.x, rv.y, rv.z);
        rv.root.rotation.y = rv.h;
        rv.chassis.position.y = 2.05 + Math.sin(t * 9 + i * 1.7) * 0.1;
        for (const w of rv.wheels) w.spin.rotation.x = rv.wheelRot;

        const rPassed = (rv.lap - 1) * R.cps.length + ((rv.cpIdx + R.cps.length - 1) % R.cps.length);
        rv.progress = rPassed * 1000 - dist;

        if (dist < 7.5) {
          rv.cpIdx = (rv.cpIdx + 1) % R.cps.length;
          if (rv.cpIdx === 1 % R.cps.length) {
            rv.lap++;
            if (rv.lap > R.def.laps) rv.finished = true;
          }
        }
      }

      this._updateHud();
    }
  }

  // ---- Interface 100% DOM API (zero innerHTML / eval / Function)
  _buildUI() {
    if (!document.getElementById('mt530Style')) {
      const st = document.createElement('style');
      st.id = 'mt530Style';
      st.textContent =
        '#mt530Modal{position:fixed;inset:0;z-index:88;background:rgba(6,10,20,.78);display:flex;align-items:center;justify-content:center;padding:10px;font-family:system-ui,-apple-system,sans-serif;color:#f8fafc}' +
        '#mt530Modal[hidden]{display:none}' +
        '.mt530Card{width:min(560px,96vw);max-height:88vh;background:linear-gradient(160deg,#111827,#1e1b4b);border:1.5px solid rgba(255,190,11,.45);border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:9px;box-shadow:0 18px 46px rgba(0,0,0,.6)}' +
        '.mt530Head{display:flex;align-items:center;justify-content:space-between;gap:8px}' +
        '.mt530Title{font-size:16px;font-weight:900;letter-spacing:.2px}' +
        '.mt530Close{background:rgba(255,255,255,.14);color:#fff;border:0;border-radius:10px;width:32px;height:32px;font-size:16px;font-weight:800;cursor:pointer}' +
        '.mt530Sub{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:12px;color:#cbd5e1}' +
        '.mt530Bar{flex:1;min-width:90px;height:8px;background:rgba(255,255,255,.12);border-radius:99px;overflow:hidden}' +
        '.mt530Fill{height:100%;background:linear-gradient(90deg,#ff6b35,#ffd166);width:0%}' +
        '.mt530Quick{display:flex;gap:6px;flex-wrap:wrap}' +
        '.mt530QBtn{flex:1;min-width:110px;border:0;border-radius:10px;padding:8px 10px;font-size:12px;font-weight:800;cursor:pointer;color:#0f172a;background:linear-gradient(135deg,#ffd166,#ff6b35)}' +
        '.mt530QBtn.sec{background:rgba(255,255,255,.14);color:#f8fafc}' +
        '.mt530Filters{display:flex;gap:6px}' +
        '.mt530FBtn{flex:1;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.07);color:#e2e8f0;border-radius:9px;padding:6px 8px;font-size:12px;font-weight:700;cursor:pointer}' +
        '.mt530FBtn.on{background:#ff6b35;color:#fff;border-color:#ffd166}' +
        '.mt530List{overflow-y:auto;display:flex;flex-direction:column;gap:7px;padding-right:3px;max-height:50vh}' +
        '.mt530Row{display:flex;align-items:center;justify-content:space-between;gap:8px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:11px;padding:8px 10px}' +
        '.mt530Info{display:flex;flex-direction:column;gap:2px;min-width:0}' +
        '.mt530RName{font-size:13px;font-weight:800;color:#fff}' +
        '.mt530RMeta{font-size:11px;color:#94a3b8}' +
        '.mt530Acts{display:flex;gap:5px;flex-shrink:0}' +
        '.mt530Btn{border:0;border-radius:8px;padding:6px 9px;font-size:11px;font-weight:800;cursor:pointer}' +
        '.mt530Btn.go{background:#06d6a0;color:#062118}' +
        '.mt530Btn.gps{background:rgba(255,255,255,.14);color:#f8fafc}' +
        '#mt530Hud{position:fixed;top:58px;left:50%;transform:translateX(-50%);z-index:70;background:rgba(10,14,26,.86);border:1.5px solid rgba(255,190,11,.55);border-radius:13px;padding:6px 10px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;max-width:min(94vw,540px);font-family:system-ui,sans-serif;color:#fff;font-size:12px;font-weight:800;box-shadow:0 8px 24px rgba(0,0,0,.45)}' +
        '#mt530Hud[hidden]{display:none}' +
        '.mt530Exit{background:#ef4444;color:#fff;border:0;border-radius:8px;padding:4px 9px;font-size:11px;font-weight:800;cursor:pointer}' +
        '#mt530NitroBtn{position:fixed;right:14px;bottom:86px;z-index:72;background:linear-gradient(135deg,#ff5400,#ffbe0b);color:#111827;border:2px solid #fff;border-radius:999px;padding:11px 16px;font-family:system-ui,sans-serif;font-size:13px;font-weight:900;cursor:pointer;box-shadow:0 6px 20px rgba(255,107,53,.55);user-select:none}' +
        '#mt530NitroBtn.active{transform:scale(1.06);background:linear-gradient(135deg,#00f5ff,#ff2a85);color:#fff}' +
        '#mt530NitroBtn[hidden]{display:none}' +
        '#mt530ExitVehBtn{position:fixed;right:14px;bottom:140px;z-index:72;background:rgba(15,23,42,.88);color:#f8fafc;border:1.5px solid rgba(255,255,255,.35);border-radius:999px;padding:8px 14px;font-family:system-ui,sans-serif;font-size:12px;font-weight:800;cursor:pointer}' +
        '#mt530ExitVehBtn[hidden]{display:none}' +
        '#mt530Prompt{position:fixed;bottom:76px;left:50%;transform:translateX(-50%);z-index:71;background:rgba(15,23,42,.92);border:1.5px solid #ffd166;color:#fff;border-radius:999px;padding:8px 16px;font-family:system-ui,sans-serif;font-size:13px;font-weight:800;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.45)}' +
        '#mt530Prompt[hidden]{display:none}' +
        '@media (max-height:430px){#mt530NitroBtn{bottom:58px;padding:8px 13px;font-size:12px}#mt530ExitVehBtn{bottom:104px;padding:6px 11px;font-size:11px}#mt530Hud{top:6px;padding:4px 8px;font-size:11px}}';
      document.head.appendChild(st);
    }

    // Modal das 15 corridas
    const modal = makeEl('div');
    modal.id = 'mt530Modal';
    modal.hidden = true;
    const card = makeEl('div', 'mt530Card');

    const head = makeEl('div', 'mt530Head');
    const title = makeEl('div', 'mt530Title', '🚛 Arena Monster Truck · 15 Corridas');
    const closeBtn = makeEl('button', 'mt530Close', '✕');
    closeBtn.onclick = () => this.closeMenu();
    head.append(title, closeBtn);

    const sub = makeEl('div', 'mt530Sub');
    this.progTextEl = makeEl('span', '', '0/15');
    const bar = makeEl('div', 'mt530Bar');
    this.progFillEl = makeEl('div', 'mt530Fill');
    bar.appendChild(this.progFillEl);
    this.medalsTextEl = makeEl('span', '', '🥇0 🥈0 🥉0');
    sub.append(this.progTextEl, bar, this.medalsTextEl);

    const quick = makeEl('div', 'mt530Quick');
    const bArena = makeEl('button', 'mt530QBtn', '🏟️ Ir à Arena Monster');
    bArena.onclick = () => this.goToArena(true);
    const bGps = makeEl('button', 'mt530QBtn sec', '📍 GPS Arena');
    bGps.onclick = () => { this.setGpsToArena(-1); this.closeMenu(); };
    quick.append(bArena, bGps);

    const filters = makeEl('div', 'mt530Filters');
    this._filterBtns = {};
    for (const [fk, fl] of [['all', 'Todas (15)'], ['todo', 'Pendentes'], ['done', 'Concluídas']]) {
      const b = makeEl('button', 'mt530FBtn' + (fk === 'all' ? ' on' : ''), fl);
      b.onclick = () => {
        this.filter = fk;
        for (const k in this._filterBtns) this._filterBtns[k].classList.toggle('on', k === fk);
        this._renderList();
      };
      this._filterBtns[fk] = b;
      filters.appendChild(b);
    }

    this.listEl = makeEl('div', 'mt530List');
    card.append(head, sub, quick, filters, this.listEl);
    modal.appendChild(card);
    modal.onclick = (e) => { if (e.target === modal) this.closeMenu(); };
    document.body.appendChild(modal);
    this.modalEl = modal;

    // HUD da Corrida ativa
    const hud = makeEl('div');
    hud.id = 'mt530Hud';
    hud.hidden = true;
    this.hudTitleEl = makeEl('span', '', '');
    this.hudPlaceEl = makeEl('span', '', '1º/4');
    this.hudLapEl = makeEl('span', '', 'Volta 1/2');
    this.hudCrushEl = makeEl('span', '', '💥 0');
    const exitRaceBtn = makeEl('button', 'mt530Exit', '✕ Sair');
    exitRaceBtn.onclick = () => this.exitRace(false);
    hud.append(this.hudTitleEl, this.hudPlaceEl, this.hudLapEl, this.hudCrushEl, exitRaceBtn);
    document.body.appendChild(hud);
    this.hudEl = hud;

    // Botão dedicado 🔥 Nitro (touch + click)
    const nBtn = makeEl('button', '', '🔥 Nitro');
    nBtn.id = 'mt530NitroBtn';
    nBtn.hidden = true;
    const setN = (on) => { this.nitroTouch = on; };
    nBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); setN(true); });
    nBtn.addEventListener('pointerup', () => setN(false));
    nBtn.addEventListener('pointerleave', () => setN(false));
    nBtn.addEventListener('pointercancel', () => setN(false));
    document.body.appendChild(nBtn);
    this.nitroBtnEl = nBtn;

    // Botão 🚪 Sair do Monster Truck
    const exBtn = makeEl('button', '', '🚪 Sair Truck');
    exBtn.id = 'mt530ExitVehBtn';
    exBtn.hidden = true;
    exBtn.onclick = () => this.exitTruck(false);
    document.body.appendChild(exBtn);
    this.exitVehBtnEl = exBtn;

    // Prompt contextual (entrar no Monster Truck / abrir Arena)
    const pr = makeEl('button', '', '');
    pr.id = 'mt530Prompt';
    pr.hidden = true;
    pr.onclick = () => this.act();
    document.body.appendChild(pr);
    this.promptEl = pr;
    this.promptTextEl = pr;
  }

  _updateHud() {
    const R = this.race;
    if (!R) return;
    if (this.hudTitleEl) this.hudTitleEl.textContent = '🚛 ' + this.raceName(R.def);
    if (this.hudPlaceEl) this.hudPlaceEl.textContent = this._computePlace() + 'º/4';
    if (this.hudLapEl) this.hudLapEl.textContent = 'Volta ' + R.lap + '/' + R.def.laps;
    if (this.hudCrushEl) this.hudCrushEl.textContent = '💥 ' + R.carsCrushedInRace;
  }

  _renderList() {
    if (!this.listEl) return;
    const prog = this.getProgress();
    if (this.progTextEl) this.progTextEl.textContent = prog.done + '/' + prog.total + ' concluídas · 💥 ' + this.stats.carsCrushed;
    if (this.progFillEl) this.progFillEl.style.width = Math.round((prog.done / prog.total) * 100) + '%';
    if (this.medalsTextEl) this.medalsTextEl.textContent = '🥇' + prog.gold + ' 🥈' + prog.silver + ' 🥉' + prog.bronze;

    while (this.listEl.firstChild) this.listEl.removeChild(this.listEl.firstChild);

    for (const def of MONSTER_RACES) {
      const r = this.results[def.id];
      const isDone = !!(r && r.runs > 0);
      if (this.filter === 'todo' && isDone) continue;
      if (this.filter === 'done' && !isDone) continue;

      const row = makeEl('div', 'mt530Row');
      const info = makeEl('div', 'mt530Info');
      const medalStr = r && r.medal ? MEDAL_ICON[r.medal] + ' ' : '';
      const nameEl = makeEl('div', 'mt530RName', (def.index + 1) + '. ' + medalStr + this.raceName(def));
      const metaEl = makeEl('div', 'mt530RMeta', def.mode + ' · ' + def.laps + 'v · $' + def.prize + ' · ' + def.desc);
      info.append(nameEl, metaEl);

      const acts = makeEl('div', 'mt530Acts');
      const bGps = makeEl('button', 'mt530Btn gps', '📍 GPS');
      bGps.onclick = () => { this.setGpsToArena(def.index); this.closeMenu(); };
      const bGo = makeEl('button', 'mt530Btn go', '🏁 Correr');
      bGo.onclick = () => this.startRace(def.index);
      acts.append(bGps, bGo);

      row.append(info, acts);
      this.listEl.appendChild(row);
    }
  }

  openMenu() {
    this.menuOpen = true;
    this._renderList();
    if (this.modalEl) this.modalEl.hidden = false;
  }

  closeMenu() {
    this.menuOpen = false;
    if (this.modalEl) this.modalEl.hidden = true;
  }

  // ---- App no celular do jogo (🚛 Arena Monster 15)
  _hookPhone() {
    const ui = this.G.ui;
    if (!ui || ui._monster530Hooked) return;
    ui._monster530Hooked = true;

    const origHome = ui.phoneHome.bind(ui);
    ui.phoneHome = () => {
      origHome();
      const apps = document.querySelector('#phBody .apps');
      if (!apps || apps.querySelector('[data-p="monster530"]')) return;
      const btn = document.createElement('button');
      btn.className = 'app';
      btn.dataset.p = 'monster530';
      const ic = document.createElement('i');
      ic.style.background = this.isNeon
        ? 'linear-gradient(135deg,#ff2a85,#00f5ff)'
        : 'linear-gradient(135deg,#ff6b35,#ffd166)';
      ic.textContent = '🚛';
      btn.appendChild(ic);
      btn.appendChild(document.createTextNode('Arena Monster 15'));
      btn.onclick = () => {
        if (ui.closePhone) ui.closePhone();
        this.openMenu();
      };
      apps.insertBefore(btn, apps.firstChild);
    };

    const origPage = ui.phonePage.bind(ui);
    ui.phonePage = (p) => {
      if (p === 'monster530') {
        if (ui.closePhone) ui.closePhone();
        this.openMenu();
        return;
      }
      origPage(p);
    };
  }

  // ---- Marcador da Arena + 6 Monster Trucks + traçado da corrida ativa no minimapa
  _hookMap() {
    HOOKS.map.push((g, X, Z) => {
      const { x0, x1, z0, z1, cx, cz } = ARENA_SPEC;
      // Retângulo da Arena Monster Truck
      g.strokeStyle = this.isNeon ? '#ff2a85' : '#ff6b35';
      g.lineWidth = 2;
      g.strokeRect(X(x0), Z(z0), X(x1) - X(x0), Z(z1) - Z(z0));

      g.font = '12px sans-serif';
      g.textAlign = 'center';
      g.fillStyle = '#ffd166';
      g.fillText('🚛', X(cx), Z(cz) + 4);

      // Pontos dos 6 Monster Trucks no mapa
      g.fillStyle = this.isNeon ? '#00f5ff' : '#ffbe0b';
      for (const tr of this.trucks) {
        g.beginPath();
        g.arc(X(tr.x), Z(tr.z), 3, 0, Math.PI * 2);
        g.fill();
      }

      // Traçado da corrida ativa
      if (this.race && this.race.cps.length) {
        g.strokeStyle = this.race.def.hex || '#ffd166';
        g.lineWidth = 2.5;
        g.beginPath();
        const cps = this.race.cps;
        g.moveTo(X(cps[0].x), Z(cps[0].z));
        for (let i = 1; i < cps.length; i++) g.lineTo(X(cps[i].x), Z(cps[i].z));
        g.closePath();
        g.stroke();
      }
    });
  }

  _hookKeys() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyN') this.keys.nitro = true;
      if (e.code === 'Space') this.keys.brake = true;
      if (e.code === 'KeyW' || e.code === 'ArrowUp') this.keys.w = true;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') this.keys.s = true;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.keys.a = true;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') this.keys.d = true;
      if (this.menuOpen && e.code === 'Escape') this.closeMenu();
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyN') this.keys.nitro = false;
      if (e.code === 'Space') this.keys.brake = false;
      if (e.code === 'KeyW' || e.code === 'ArrowUp') this.keys.w = false;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') this.keys.s = false;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.keys.a = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') this.keys.d = false;
    });
  }
}
