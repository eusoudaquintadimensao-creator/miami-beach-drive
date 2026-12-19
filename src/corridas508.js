// t508: Festival Solara — 5 corridas de velocidade em mundo aberto espalhadas pela beira da praia e pelo mapa.
// Portais luminosos de largada, checkpoints de festival com guia direcional, 3 rivais de IA, placar em tempo real,
// recordes salvos com validação segura e recompensa em moedas (vida489). Lazy-load via hub t483 + G._tryBuild().
import * as THREE from 'three';
import { HOOKS, groundY, surfaceY, isRoad } from './world.js';
import { canvasTex } from './util.js';

// ---- tema (o Neon Distrito troca só este bloco)
export const FESTIVAL = {
  brand: 'FESTIVAL SOLARA',
  storageKey: 'solara-corridas508-v1',
  signBg: '#0c2338',
  signBorder: '#ffb703',
  rivalColors: [0xff3b5c, 0x00c8ff, 0x8be836],
  rivalNames: ['Léo Turbo', 'Maya Brisa', 'Rafa Onda'],
  races: [
    {
      id: 'orla', name: 'Sprint da Orla Dourada', tag: 'Beira da praia · Ocean Drive',
      color: 0xffb703, hex: '#ffb703', rewards: [35, 22, 14, 8],
      pts: [[300, 390], [300, 270], [300, 150], [300, 30], [300, -90], [300, -210], [300, -330], [300, -450], [300, -540]],
    },
    {
      id: 'palmeiras', name: 'Circuito das Palmeiras', tag: 'Praia e avenida costeira',
      color: 0x00e5a0, hex: '#00e5a0', rewards: [45, 28, 16, 10],
      pts: [[300, -240], [300, -360], [300, -450], [180, -450], [180, -240], [180, 0], [180, 150], [300, 150], [300, -60], [300, -240]],
    },
    {
      id: 'ponte', name: 'Desafio da Ponte do Mar', tag: 'Pontes da Baía em alta velocidade',
      color: 0x00b4d8, hex: '#00b4d8', rewards: [50, 32, 18, 12],
      pts: [[60, -450], [-120, -450], [-300, -450], [-300, -150], [-300, 150], [-300, 450], [-120, 450], [60, 450], [60, 150]],
    },
    {
      id: 'centro', name: 'Volta do Centro', tag: 'Circuito urbano entre arranha-céus',
      color: 0xff595e, hex: '#ff595e', rewards: [45, 28, 16, 10],
      pts: [[-300, 30], [-300, 180], [-300, 300], [-420, 300], [-540, 300], [-540, 0], [-540, -300], [-420, -300], [-300, -300], [-300, 30]],
    },
    {
      id: 'tour', name: 'Grande Tour Solara', tag: 'Praia, pontes e centro da cidade',
      color: 0xff9f1c, hex: '#ff9f1c', rewards: [60, 40, 24, 15],
      pts: [[240, 450], [60, 450], [-120, 450], [-300, 450], [-300, 0], [-300, -450], [-120, -450], [60, -450], [300, -450], [300, 0], [300, 450], [240, 450]],
    },
  ],
};
const T = FESTIVAL;
const VALID_IDS = new Set(T.races.map(r => r.id));

// pré-calcula segmentos, comprimentos e rumo inicial de cada corrida
export const RACES = T.races.map(r => {
  const segs = [];
  let totalLen = 0;
  for (let i = 0; i < r.pts.length - 1; i++) {
    const [x0, z0] = r.pts[i], [x1, z1] = r.pts[i + 1];
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz) || 1;
    segs.push({ x0, z0, x1, z1, dx, dz, len, h: Math.atan2(dx, dz), s0: totalLen });
    totalLen += len;
  }
  return { ...r, segs, totalLen, startX: r.pts[0][0], startZ: r.pts[0][1], startH: segs[0].h };
});

export function sampleRacePath(race, dist, out) {
  const d = Math.max(0, Math.min(race.totalLen, dist));
  const segs = race.segs;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (d <= s.s0 + s.len || i === segs.length - 1) {
      const u = Math.max(0, Math.min(1, (d - s.s0) / s.len));
      out.x = s.x0 + s.dx * u;
      out.z = s.z0 + s.dz * u;
      out.h = s.h;
      out.seg = i;
      out.u = u;
      const gy = groundY(out.x, out.z);
      out.y = gy > 0 ? gy : 0;
      return out;
    }
  }
  return out;
}

function el(tag, txt) {
  const e = document.createElement(tag);
  if (txt != null) e.textContent = txt;
  return e;
}

function mergeBoxes(list) {
  const n = list.length;
  const pos = new Float32Array(n * 24 * 3);
  const nor = new Float32Array(n * 24 * 3);
  const col = new Float32Array(n * 24 * 3);
  const idx = new Uint32Array(n * 36);
  const tmp = new THREE.BoxGeometry(1, 1, 1);
  const bp = tmp.attributes.position.array, bn = tmp.attributes.normal.array, bi = tmp.index.array;
  const cc = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const [cx, cy, cz, sx, sy, sz, hex] = list[i];
    cc.setHex(hex);
    const vo = i * 24, io = i * 36;
    for (let v = 0; v < 24; v++) {
      const p3 = (vo + v) * 3, b3 = v * 3;
      pos[p3] = bp[b3] * sx + cx; pos[p3 + 1] = bp[b3 + 1] * sy + cy; pos[p3 + 2] = bp[b3 + 2] * sz + cz;
      nor[p3] = bn[b3]; nor[p3 + 1] = bn[b3 + 1]; nor[p3 + 2] = bn[b3 + 2];
      col[p3] = cc.r; col[p3 + 1] = cc.g; col[p3 + 2] = cc.b;
    }
    for (let j = 0; j < 36; j++) idx[io + j] = bi[j] + vo;
  }
  tmp.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

function fmtTime(sec) {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const rem = s - m * 60;
  const whole = Math.floor(rem);
  const tenths = Math.floor((rem - whole) * 10);
  return (m < 10 ? '0' : '') + m + ':' + (whole < 10 ? '0' : '') + whole + '.' + tenths;
}

function loadRecords() {
  const out = {};
  try {
    const raw = localStorage.getItem(T.storageKey);
    if (!raw) return out;
    const obj = JSON.parse(raw);
    if (!obj || typeof obj !== 'object' || !obj.best || typeof obj.best !== 'object') return out;
    for (const k of Object.keys(obj.best)) {
      if (!VALID_IDS.has(k)) continue;
      const v = Number(obj.best[k]);
      if (Number.isFinite(v) && v >= 1 && v <= 3600) out[k] = Math.round(v * 10) / 10;
    }
  } catch (e) { }
  return out;
}

function saveRecords(rec) {
  try {
    const clean = {};
    for (const k of Object.keys(rec)) {
      if (!VALID_IDS.has(k)) continue;
      const v = Number(rec[k]);
      if (Number.isFinite(v) && v >= 1 && v <= 3600) clean[k] = Math.round(v * 10) / 10;
    }
    localStorage.setItem(T.storageKey, JSON.stringify({ best: clean }));
  } catch (e) { }
}

function makeRivalCar(bodyHex) {
  const g = new THREE.Group();
  const B = [];
  const EM = [];
  // carroceria esportiva baixa e aerodinâmica
  B.push([0, 0.56, 0, 2.02, 0.54, 4.45, bodyHex]); // chassi principal
  B.push([0, 0.96, -0.25, 1.66, 0.42, 2.05, 0x162230]); // cabine/vidros
  B.push([0, 1.19, -0.28, 1.56, 0.08, 1.55, bodyHex]); // teto
  B.push([0, 0.85, 0.92, 0.34, 0.05, 2.15, 0xfafafa]); // faixa de corrida
  B.push([0, 0.98, -2.02, 1.94, 0.08, 0.30, 0x181c22]); // aerofólio
  B.push([-0.72, 0.84, -2.02, 0.08, 0.24, 0.16, 0x181c22]);
  B.push([0.72, 0.84, -2.02, 0.08, 0.24, 0.16, 0x181c22]);
  B.push([0, 0.34, 2.15, 1.98, 0.14, 0.24, 0x16191f]); // splitter frontal
  // faróis e lanternas
  EM.push([-0.68, 0.62, 2.24, 0.42, 0.14, 0.06, 0xfff5cc]);
  EM.push([0.68, 0.62, 2.24, 0.42, 0.14, 0.06, 0xfff5cc]);
  EM.push([-0.68, 0.66, -2.24, 0.46, 0.14, 0.06, 0xff2233]);
  EM.push([0.68, 0.66, -2.24, 0.46, 0.14, 0.06, 0xff2233]);

  const bodyM = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
  const emM = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, toneMapped: false });
  g.add(new THREE.Mesh(mergeBoxes(B), bodyM));
  g.add(new THREE.Mesh(mergeBoxes(EM), emM));

  const wGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 12).rotateZ(Math.PI / 2);
  const tireM = new THREE.MeshLambertMaterial({ color: 0x181b20 });
  const wheels = [];
  for (const z of [1.38, -1.35]) {
    for (const sx of [-0.98, 0.98]) {
      const w = new THREE.Mesh(wGeo, tireM);
      w.position.set(sx, 0.36, z);
      g.add(w);
      wheels.push(w);
    }
  }
  return { group: g, wheels };
}

export class Corridas508 {
  constructor(G) {
    this.G = G;
    this.built = false;
    this.races = RACES;
    this.records = loadRecords();
    this.active = null; // { race, cpIdx, t, pos, finished, lastCoins, bestBefore }
    this.nearPortal = null;
    this.portalGroups = [];
    this.rivals = [];
    this.meshes = 0;
    // objetos reutilizáveis (zero alocações no update)
    this._pose = { x: 0, y: 0, z: 0, h: 0, seg: 0, u: 0 };
    this._pose2 = { x: 0, y: 0, z: 0, h: 0, seg: 0, u: 0 };
    this._hudTick = 0;
    this._lastPlaceTxt = '';
    this._lastCpTxt = '';
    this._lastTimeTxt = '';
    this._lastDistTxt = '';
  }

  build() {
    if (this.built) return;
    this.built = true;
    const G = this.G;
    const root = this.root = new THREE.Group();
    root.name = 'corridas508';
    G.scene.add(root);

    const bodyM = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
    const emM = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, toneMapped: false });

    // ---- 1. 5 Portais luminosos de largada estilo festival
    const pillarGeo = new THREE.CylinderGeometry(0.42, 0.65, 22, 10, 1, true);
    const signGeo = new THREE.PlaneGeometry(11.6, 2.05);
    const checkTex = canvasTex(256, 64, (c, w, h) => {
      const sq = 16;
      for (let y = 0; y < h; y += sq) {
        for (let x = 0; x < w; x += sq) {
          c.fillStyle = ((x / sq + y / sq) % 2 === 0) ? '#ffffff' : '#11161e';
          c.fillRect(x, y, sq, sq);
        }
      }
    });
    const stripGeo = new THREE.PlaneGeometry(13.2, 2.4).rotateX(-Math.PI / 2);
    const stripMat = new THREE.MeshBasicMaterial({ map: checkTex, transparent: true, opacity: 0.92, polygonOffset: true, polygonOffsetFactor: -2 });

    this.portalPillars = [];
    for (let i = 0; i < RACES.length; i++) {
      const r = RACES[i];
      const pg = new THREE.Group();
      const gy = Math.max(0, groundY(r.startX, r.startZ));
      pg.position.set(r.startX, gy, r.startZ);
      pg.rotation.y = r.startH;

      const B = [];
      const EM = [];
      // torres laterais fora da pista (±7.8 m do centro -> pista livre de 14 m)
      for (const sx of [-7.8, 7.8]) {
        B.push([sx, 3.6, 0, 0.72, 7.2, 0.72, 0x1b2432]);
        B.push([sx, 0.45, 0, 1.35, 0.90, 1.35, 0x263345]);
        B.push([sx, 8.2, 0, 0.14, 2.2, 0.14, 0xd8e2ec]); // mastro da bandeira
        EM.push([sx, 3.8, 0.39, 0.24, 6.4, 0.08, r.color]);
        EM.push([sx, 3.8, -0.39, 0.24, 6.4, 0.08, r.color]);
        // bandeira colorida no topo
        EM.push([sx + (sx > 0 ? 0.65 : -0.65), 8.8, 0, 1.25, 0.62, 0.08, r.color]);
      }
      // viga superior do arco
      B.push([0, 7.0, 0, 16.4, 0.68, 0.76, 0x17202d]);
      EM.push([0, 7.42, 0, 16.2, 0.16, 0.80, r.color]);
      EM.push([0, 6.58, 0, 16.2, 0.12, 0.80, 0xffffff]);

      pg.add(new THREE.Mesh(mergeBoxes(B), bodyM));
      pg.add(new THREE.Mesh(mergeBoxes(EM), emM));

      // faixa quadriculada de largada no asfalto
      const strip = new THREE.Mesh(stripGeo, stripMat);
      strip.position.set(0, 0.07, 0);
      pg.add(strip);

      // painel flutuante com nome da corrida (frente e verso)
      const sTex = canvasTex(512, 96, (c, w, h) => {
        c.fillStyle = T.signBg; c.fillRect(0, 0, w, h);
        c.strokeStyle = r.hex; c.lineWidth = 6; c.strokeRect(4, 4, w - 8, h - 8);
        c.fillStyle = r.hex; c.font = '800 20px system-ui,sans-serif'; c.textAlign = 'center';
        c.fillText(T.brand + ' · CORRIDA ' + (i + 1), w / 2, 30);
        c.fillStyle = '#ffffff'; c.font = '900 30px system-ui,sans-serif';
        c.fillText(r.name.toUpperCase(), w / 2, 68);
      });
      const sMat = new THREE.MeshBasicMaterial({ map: sTex, side: THREE.DoubleSide });
      const signF = new THREE.Mesh(signGeo, sMat);
      signF.position.set(0, 7.05, 0.42);
      pg.add(signF);
      const signB = new THREE.Mesh(signGeo, sMat);
      signB.position.set(0, 7.05, -0.42);
      signB.rotation.y = Math.PI;
      pg.add(signB);

      // pilares de luz altos visíveis de longe
      const pilMat = new THREE.MeshBasicMaterial({
        color: r.color, transparent: true, opacity: 0.28,
        side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
      });
      for (const sx of [-7.8, 7.8]) {
        const pil = new THREE.Mesh(pillarGeo, pilMat);
        pil.position.set(sx, 11.2, 0);
        pg.add(pil);
      }
      this.portalPillars.push(pilMat);

      root.add(pg);
      this.portalGroups.push(pg);
    }

    // ---- 2. Portal de checkpoint reutilizável + prévia do próximo checkpoint
    this.cpGroup = new THREE.Group();
    this.cpGroup.visible = false;
    this.cpMat = new THREE.MeshBasicMaterial({
      color: 0xffb703, transparent: true, opacity: 0.85,
      side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const cpPillarG = new THREE.CylinderGeometry(0.55, 0.85, 18, 10, 1, true);
    const cpL = new THREE.Mesh(cpPillarG, this.cpMat); cpL.position.set(-7.5, 9, 0);
    const cpR = new THREE.Mesh(cpPillarG, this.cpMat); cpR.position.set(7.5, 9, 0);
    const cpBar = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.55, 0.55), this.cpMat); cpBar.position.set(0, 6.8, 0);
    const cpRing = new THREE.Mesh(new THREE.RingGeometry(4.5, 6.8, 24).rotateX(-Math.PI / 2), this.cpMat); cpRing.position.set(0, 0.14, 0);
    this.cpGroup.add(cpL, cpR, cpBar, cpRing);
    this.cpRing = cpRing;
    root.add(this.cpGroup);

    this.nextCpGroup = new THREE.Group();
    this.nextCpGroup.visible = false;
    this.nextCpMat = new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.25,
      side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const nPil = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 14, 8, 1, true), this.nextCpMat);
    nPil.position.set(0, 7, 0);
    this.nextCpGroup.add(nPil);
    root.add(this.nextCpGroup);

    // ---- 3. 3 carros rivais de IA (pool reutilizável)
    const laneOffsets = [-3.1, 0, 3.1];
    const baseSpeeds = [34.5, 31.8, 29.2]; // ~124, 114, 105 km/h em retas
    for (let i = 0; i < 3; i++) {
      const car = makeRivalCar(T.rivalColors[i % T.rivalColors.length]);
      car.group.visible = false;
      root.add(car.group);
      this.rivals.push({
        idx: i,
        name: T.rivalNames[i % T.rivalNames.length],
        group: car.group,
        wheels: car.wheels,
        lane: laneOffsets[i],
        baseSpeed: baseSpeeds[i],
        phase: i * 2.1,
        s: 0,
        speed: 0,
        x: 0, y: 0, z: 0, h: 0,
        finished: false,
        finishTime: 0,
      });
    }

    // ---- 4. Marcadores no mapa/minimapa da cidade
    HOOKS.map.push((gg, X, Z) => {
      gg.save();
      for (const r of RACES) {
        gg.beginPath();
        gg.strokeStyle = r.hex + '55';
        gg.lineWidth = 1.6;
        gg.setLineDash([4, 4]);
        for (let i = 0; i < r.pts.length; i++) {
          const px = X(r.pts[i][0]), pz = Z(r.pts[i][1]);
          if (i === 0) gg.moveTo(px, pz); else gg.lineTo(px, pz);
        }
        gg.stroke();
        gg.setLineDash([]);
        // portal de largada
        gg.beginPath();
        gg.fillStyle = r.hex;
        gg.arc(X(r.startX), Z(r.startZ), 4.6, 0, Math.PI * 2);
        gg.fill();
        gg.strokeStyle = '#0c1522';
        gg.lineWidth = 1.5;
        gg.stroke();
      }
      gg.restore();
    });
    try { G.ui && G.ui.refreshMap && G.ui.refreshMap(); } catch (e) { }

    this.meshes = root.children.length;
    this.ui();
  }

  ui() {
    const hud = document.getElementById('hud') || document.body;

    // Botão próximo ao portal de largada (mesma faixa segura inferior do bus507 -> t492 safe!)
    const bStart = this.bStart = el('button', '🏁 Iniciar corrida');
    bStart.type = 'button';
    bStart.id = 'corr508Start';
    bStart.hidden = true;
    Object.assign(bStart.style, {
      position: 'absolute', zIndex: 43, left: '50%', transform: 'translateX(-50%)',
      bottom: 'calc(env(safe-area-inset-bottom,0px) + 118px)',
      border: '0', borderRadius: '999px', padding: '10px 18px',
      font: '800 14px system-ui,sans-serif', color: '#0d1520',
      background: 'linear-gradient(135deg,#ffd166,#ff9f1c)',
      boxShadow: '0 3px 14px rgba(0,0,0,.42)', pointerEvents: 'auto', cursor: 'pointer',
      whiteSpace: 'nowrap', maxWidth: '92vw', overflow: 'hidden', textOverflow: 'ellipsis',
    });
    bStart.addEventListener('pointerdown', e => e.stopPropagation());
    bStart.addEventListener('click', () => {
      if (this.nearPortal && !this.active) this.startRace(this.nearPortal.id);
    });
    hud.appendChild(bStart);

    // Barra inferior de corrida em andamento (longe do rosto do avatar -> t492 safe!)
    const bar = this.bar = el('div');
    bar.id = 'corr508Bar';
    bar.hidden = true;
    Object.assign(bar.style, {
      position: 'absolute', zIndex: 43, left: '50%', transform: 'translateX(-50%)',
      bottom: 'calc(env(safe-area-inset-bottom,0px) + 16px)',
      display: 'none', gap: '8px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center',
      padding: '7px 12px', borderRadius: '18px', background: 'rgba(10,18,30,.88)',
      border: '1px solid rgba(255,209,102,.35)',
      boxShadow: '0 3px 14px rgba(0,0,0,.46)', pointerEvents: 'auto', maxWidth: '94vw',
      font: '700 13px system-ui,sans-serif', color: '#ffffff',
    });
    bar.addEventListener('pointerdown', e => e.stopPropagation());

    const mkPill = (id, bg, col) => {
      const s = el('span', '');
      s.id = id;
      Object.assign(s.style, {
        padding: '4px 10px', borderRadius: '999px',
        background: bg || 'rgba(255,255,255,.12)', color: col || '#ffffff',
        whiteSpace: 'nowrap',
      });
      bar.appendChild(s);
      return s;
    };

    this.elPos = mkPill('corr508Pos', 'rgba(255,183,3,.95)', '#101822');
    this.elCp = mkPill('corr508Cp');
    this.elTime = mkPill('corr508Time');

    // Guia direcional (seta que gira apontando para o próximo checkpoint + distância)
    const dirWrap = el('span');
    dirWrap.id = 'corr508Dir';
    Object.assign(dirWrap.style, {
      display: 'inline-flex', alignItems: 'center', gap: '5px',
      padding: '4px 10px', borderRadius: '999px', background: 'rgba(0,210,255,.18)', color: '#7ef3ff',
      whiteSpace: 'nowrap',
    });
    this.elArrow = el('span', '▲');
    Object.assign(this.elArrow.style, { display: 'inline-block', fontSize: '14px', lineHeight: '1', transformOrigin: '50% 50%' });
    this.elDist = el('span', '0 m');
    dirWrap.append(this.elArrow, this.elDist);
    bar.appendChild(dirWrap);

    this.bExit = el('button', '✕ Sair da corrida');
    this.bExit.type = 'button';
    this.bExit.id = 'corr508Exit';
    Object.assign(this.bExit.style, {
      border: '0', borderRadius: '999px', padding: '6px 13px',
      font: '700 13px system-ui,sans-serif', color: '#fff',
      background: 'rgba(220,58,68,.94)', cursor: 'pointer', whiteSpace: 'nowrap',
    });
    this.bExit.addEventListener('click', () => this.stopRace('cancel'));
    bar.appendChild(this.bExit);
    hud.appendChild(bar);

    // Banner de pódio/chegada (posicionado na parte inferior, sem cobrir o rosto)
    const fin = this.finCard = el('div');
    fin.id = 'corr508Finish';
    fin.hidden = true;
    Object.assign(fin.style, {
      position: 'absolute', zIndex: 44, left: '50%', transform: 'translateX(-50%)',
      bottom: 'calc(env(safe-area-inset-bottom,0px) + 22px)',
      display: 'none', flexDirection: 'column', alignItems: 'center', gap: '6px',
      padding: '12px 18px', borderRadius: '18px', background: 'rgba(10,18,32,.93)',
      border: '2px solid #ffd166', boxShadow: '0 6px 24px rgba(0,0,0,.55)',
      color: '#fff', font: '700 14px system-ui,sans-serif', pointerEvents: 'auto',
      maxWidth: '92vw', textAlign: 'center',
    });
    fin.addEventListener('pointerdown', e => e.stopPropagation());
    this.finTitle = el('div', '');
    Object.assign(this.finTitle.style, { font: '900 19px system-ui,sans-serif', color: '#ffd166' });
    this.finSub = el('div', '');
    Object.assign(this.finSub.style, { font: '600 13px system-ui,sans-serif', color: '#d8e6f5' });
    const finBtns = el('div');
    Object.assign(finBtns.style, { display: 'flex', gap: '8px', marginTop: '4px' });
    const bAgain = el('button', '↻ Correr de novo');
    bAgain.type = 'button';
    bAgain.id = 'corr508Again';
    Object.assign(bAgain.style, {
      border: '0', borderRadius: '999px', padding: '7px 14px',
      font: '700 13px system-ui,sans-serif', color: '#101822', background: '#ffd166', cursor: 'pointer',
    });
    bAgain.addEventListener('click', () => {
      const id = this._lastRaceId;
      this.hideFinish();
      if (id) this.startRace(id);
    });
    const bClose = el('button', '✕ Fechar');
    bClose.type = 'button';
    bClose.id = 'corr508CloseFin';
    Object.assign(bClose.style, {
      border: '0', borderRadius: '999px', padding: '7px 14px',
      font: '700 13px system-ui,sans-serif', color: '#fff', background: 'rgba(255,255,255,.16)', cursor: 'pointer',
    });
    bClose.addEventListener('click', () => this.hideFinish());
    finBtns.append(bAgain, bClose);
    fin.append(this.finTitle, this.finSub, finBtns);
    hud.appendChild(fin);

    this._kd = (e) => {
      if (this.G.paused) return;
      const k = (e.key || '').toLowerCase();
      if (this.active && k === 'escape') {
        this.stopRace('cancel');
        e.preventDefault();
        e.stopPropagation();
      } else if (!this.finCard.hidden && k === 'escape') {
        this.hideFinish();
        e.preventDefault();
      }
    };
    addEventListener('keydown', this._kd, true);
  }

  hideFinish() {
    if (!this.finCard) return;
    this.finCard.hidden = true;
    this.finCard.style.display = 'none';
  }

  _ensureCar(x, z, h) {
    const G = this.G, p = G.player;
    if (!p) return null;
    const isLandCar = (v) => v && !v.isHeli && !v.isPlane && !(v.spec && (v.spec.boat || v.spec.air)) && v.type !== 'boat' && v.type !== 'jet';
    let car = isLandCar(p.vehicle) ? p.vehicle : null;
    if (!car) {
      if (p.vehicle && G.leaveCar) G.leaveCar(true);
      if (isLandCar(G.sigCar)) car = G.sigCar;
      if (!car && Array.isArray(G.vehicles)) {
        car = G.vehicles.find(v => v.mine && isLandCar(v)) || G.vehicles.find(v => isLandCar(v));
      }
      if (car && G.enterCar) G.enterCar(car);
    }
    if (car && car.place) {
      car.place(x, z, h);
      car.vx = car.vz = car.vf = 0;
      car.yawV = 0; car.drifting = false;
      p.x = car.x; p.z = car.z; p.y = car.y; p.h = car.h;
      G.camYaw = h;
      if (G.snapCam) G.snapCam();
    } else if (G.teleport) {
      G.teleport(x, z, h);
    }
    return car;
  }

  startRace(idOrIdx = 0) {
    if (!this.built) this.build();
    const race = typeof idOrIdx === 'number'
      ? RACES[Math.max(0, Math.min(RACES.length - 1, idOrIdx))]
      : (RACES.find(r => r.id === idOrIdx) || RACES[0]);
    if (!race) return false;

    const G = this.G;
    if (G.onBus) {
      const bus = G.nov && G.nov.get('onibus');
      if (bus && bus.leave) bus.leave();
    }
    this.hideFinish();

    // posiciona jogador na linha de largada (faixa central/direita)
    const sx = race.startX, sz = race.startZ, sh = race.startH;
    const fx = Math.sin(sh), fz = Math.cos(sh);
    const rx = -fz, rz = fx;
    this._ensureCar(sx + rx * 1.6 - fx * 3.0, sz + rz * 1.6 - fz * 3.0, sh);

    // posiciona os 3 rivais no grid de largada
    const gridBack = [1.5, 6.5, 11.0];
    for (let i = 0; i < this.rivals.length; i++) {
      const rv = this.rivals[i];
      rv.s = Math.max(0, 1.0 + (2 - i) * 2.5);
      rv.speed = 6;
      rv.finished = false;
      rv.finishTime = 0;
      sampleRacePath(race, rv.s, this._pose);
      const rvx = this._pose.x + (-Math.cos(this._pose.h)) * rv.lane - Math.sin(this._pose.h) * gridBack[i] * 0.25;
      const rvz = this._pose.z + (Math.sin(this._pose.h)) * rv.lane - Math.cos(this._pose.h) * gridBack[i] * 0.25;
      rv.x = rvx; rv.y = this._pose.y; rv.z = rvz; rv.h = this._pose.h;
      rv.group.position.set(rv.x, rv.y, rv.z);
      rv.group.rotation.y = rv.h;
      rv.group.visible = true;
    }

    this.active = {
      race,
      cpIdx: 1, // próximo checkpoint alvo (pts[1..N-1])
      t: 0,
      pos: 1,
      playerS: 0,
      finished: false,
      lastCoins: 0,
      bestBefore: this.records[race.id] || null,
    };
    this._lastRaceId = race.id;
    this._syncCheckpointVisuals();

    this.bStart.hidden = true;
    this.bar.hidden = false;
    this.bar.style.display = 'flex';
    this._hudTick = 99;
    this._updateHud(0, 0);

    try { G.ui && G.ui.toast('🏁 ' + race.name + ' — Largada! Siga os portais luminosos!', 3000); } catch (e) { }
    return true;
  }

  _syncCheckpointVisuals() {
    const A = this.active;
    if (!A) {
      this.cpGroup.visible = false;
      this.nextCpGroup.visible = false;
      return;
    }
    const pts = A.race.pts;
    const i = A.cpIdx;
    if (i >= pts.length) {
      this.cpGroup.visible = false;
      this.nextCpGroup.visible = false;
      return;
    }
    const [cx, cz] = pts[i];
    const [px, pz] = pts[i - 1];
    const h = Math.atan2(cx - px, cz - pz);
    const gy = Math.max(0, groundY(cx, cz));
    this.cpGroup.position.set(cx, gy, cz);
    this.cpGroup.rotation.y = h;
    this.cpMat.color.setHex(i === pts.length - 1 ? 0x00ff9d : A.race.color);
    this.cpGroup.visible = true;

    if (i + 1 < pts.length) {
      const [nx, nz] = pts[i + 1];
      const ngy = Math.max(0, groundY(nx, nz));
      this.nextCpGroup.position.set(nx, ngy, nz);
      this.nextCpMat.color.setHex(A.race.color);
      this.nextCpGroup.visible = true;
    } else {
      this.nextCpGroup.visible = false;
    }
  }

  stopRace(reason = 'cancel') {
    if (!this.active) return false;
    const raceName = this.active.race.name;
    this.active = null;
    this.cpGroup.visible = false;
    this.nextCpGroup.visible = false;
    for (let i = 0; i < this.rivals.length; i++) this.rivals[i].group.visible = false;
    this.bar.hidden = true;
    this.bar.style.display = 'none';
    if (reason === 'cancel') {
      try { this.G.ui && this.G.ui.toast('✕ Corrida encerrada: ' + raceName, 2000); } catch (e) { }
    }
    return true;
  }

  _finishRace() {
    const A = this.active;
    if (!A || A.finished) return;
    A.finished = true;
    const place = A.pos;
    const race = A.race;
    const finalT = Math.max(1, Math.round(A.t * 10) / 10);
    const prevBest = this.records[race.id];
    const isRecord = !prevBest || finalT < prevBest;
    if (isRecord) {
      this.records[race.id] = finalT;
      saveRecords(this.records);
    }

    // recompensa de moedas via vida489 (se existir)
    const coins = race.rewards[Math.min(race.rewards.length - 1, Math.max(0, place - 1))] || 10;
    let granted = false;
    try {
      const vida = this.G.nov && this.G.nov.get('vida');
      if (vida && typeof vida.add === 'function') granted = !!vida.add(coins, 'corrida508');
    } catch (e) { }
    A.lastCoins = granted ? coins : 0;

    const medals = ['🏆 1º LUGAR!', '🥈 2º LUGAR!', '🥉 3º LUGAR!', '🏁 4º LUGAR!'];
    this.finTitle.textContent = (medals[place - 1] || ('🏁 ' + place + 'º LUGAR!')) + ' · ' + race.name;
    const recTxt = isRecord ? ' · ⭐ Novo recorde!' : (' · Recorde: ' + fmtTime(prevBest));
    const coinTxt = granted ? (' · +' + coins + ' moedas') : '';
    this.finSub.textContent = 'Tempo: ' + fmtTime(finalT) + recTxt + coinTxt;

    this.lastResult = { raceId: race.id, place, time: finalT, record: isRecord, coins: A.lastCoins };
    this.stopRace('finish');
    this.finCard.hidden = false;
    this.finCard.style.display = 'flex';
  }

  _updateRivals(dt, t) {
    const A = this.active;
    const race = A.race;
    const p = this.G.player;
    const px = p ? p.x : 0, pz = p ? p.z : 0;

    for (let i = 0; i < this.rivals.length; i++) {
      const rv = this.rivals[i];
      if (rv.finished) continue;
      // checa se há curva próxima para desacelerar naturalmente
      sampleRacePath(race, rv.s, this._pose);
      sampleRacePath(race, Math.min(race.totalLen, rv.s + 28), this._pose2);
      let dh = Math.abs(this._pose2.h - this._pose.h);
      if (dh > Math.PI) dh = Math.abs(dh - Math.PI * 2);
      const turnFactor = dh > 0.35 ? 0.62 : 1.0;

      // variação suave de ritmo + leve rubber-banding
      const gap = A.playerS - rv.s;
      const rubber = Math.max(0.86, Math.min(1.14, 1 + gap * 0.0012));
      const wave = 1 + 0.06 * Math.sin(t * 0.8 + rv.phase);
      const targetSpd = rv.baseSpeed * turnFactor * rubber * wave;
      rv.speed += (targetSpd - rv.speed) * Math.min(1, dt * 2.4);
      rv.s += rv.speed * dt;

      if (rv.s >= race.totalLen) {
        rv.s = race.totalLen;
        rv.finished = true;
        rv.finishTime = A.t;
      }
      sampleRacePath(race, rv.s, this._pose);
      const rx = -Math.cos(this._pose.h), rz = Math.sin(this._pose.h);
      let tx = this._pose.x + rx * rv.lane;
      let tz = this._pose.z + rz * rv.lane;

      // desvio suave se estiver muito perto do carro do jogador (evita travar o jogador)
      const dxp = tx - px, dzp = tz - pz;
      const d2 = dxp * dxp + dzp * dzp;
      if (d2 > 0.01 && d2 < 20.25) {
        const d = Math.sqrt(d2);
        const push = (4.5 - d) * 0.55;
        tx += (dxp / d) * push;
        tz += (dzp / d) * push;
      }

      rv.x = tx; rv.y = this._pose.y; rv.z = tz; rv.h = this._pose.h;
      rv.group.position.set(rv.x, rv.y, rv.z);
      rv.group.rotation.y = rv.h;
      const wr = rv.speed * dt * 2.4;
      for (let w = 0; w < rv.wheels.length; w++) rv.wheels[w].rotation.x += wr;
    }
  }

  _updateHud(dx, dz) {
    const A = this.active;
    if (!A) return;
    const totalCp = A.race.pts.length - 1;
    const curCp = Math.min(totalCp, A.cpIdx);
    const placeTxt = A.pos + 'º / 4';
    const cpTxt = 'Portal ' + curCp + ' / ' + totalCp;
    const timeTxt = fmtTime(A.t);
    const dist = Math.round(Math.hypot(dx, dz));
    const distTxt = dist + ' m';

    if (placeTxt !== this._lastPlaceTxt) { this.elPos.textContent = placeTxt; this._lastPlaceTxt = placeTxt; }
    if (cpTxt !== this._lastCpTxt) { this.elCp.textContent = cpTxt; this._lastCpTxt = cpTxt; }
    if (timeTxt !== this._lastTimeTxt) { this.elTime.textContent = timeTxt; this._lastTimeTxt = timeTxt; }
    if (distTxt !== this._lastDistTxt) { this.elDist.textContent = distTxt; this._lastDistTxt = distTxt; }

    // rotação da seta direcional relativa ao rumo do jogador/câmera
    const p = this.G.player;
    const ph = p && p.vehicle ? p.vehicle.h : (p ? p.h : 0);
    const targetH = Math.atan2(dx, dz);
    let rel = ph - targetH;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    this.elArrow.style.transform = 'rotate(' + Math.round((rel * 180) / Math.PI) + 'deg)';
  }

  act() {
    if (!this.built || this.active) return false;
    if (this.nearPortal) return this.startRace(this.nearPortal.id);
    return false;
  }

  update(dt, t) {
    if (!this.built) {
      if (this.G._tryBuild && !this.G._tryBuild()) return;
      this.build();
    }
    const G = this.G, p = G.player;
    if (!p) return;

    // pulso suave nos pilares luminosos dos portais
    const pulse = 0.22 + 0.08 * Math.sin(t * 2.6);
    for (let i = 0; i < this.portalPillars.length; i++) this.portalPillars[i].opacity = pulse;

    if (!this.active) {
      // detecta portal de corrida próximo para exibir o botão "🏁 Iniciar corrida"
      let best = null, bestD2 = 36 * 36;
      for (let i = 0; i < RACES.length; i++) {
        const r = RACES[i];
        const dx = p.x - r.startX, dz = p.z - r.startZ;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestD2) { bestD2 = d2; best = r; }
      }
      this.nearPortal = (!G.onBus && best) ? best : null;
      if (this.nearPortal) {
        const label = '🏁 Iniciar corrida · ' + this.nearPortal.name;
        if (this.bStart.textContent !== label) this.bStart.textContent = label;
        this.bStart.hidden = false;
      } else {
        this.bStart.hidden = true;
      }
      return;
    }

    // ---- Corrida ativa
    const A = this.active;
    A.t += dt;

    // anima checkpoint atual
    if (this.cpGroup.visible) {
      const s = 1 + 0.08 * Math.sin(t * 5.0);
      this.cpRing.scale.set(s, s, 1);
    }

    // progresso do jogador no segmento atual
    const segIdx = Math.min(A.race.segs.length - 1, Math.max(0, A.cpIdx - 1));
    const seg = A.race.segs[segIdx];
    const proj = ((p.x - seg.x0) * seg.dx + (p.z - seg.z0) * seg.dz) / (seg.len * seg.len);
    const u = Math.max(0, Math.min(1, proj));
    A.playerS = seg.s0 + u * seg.len;

    // atualiza os 3 rivais de IA
    this._updateRivals(dt, t);

    // calcula posição em tempo real (1º a 4º)
    let ahead = 0;
    for (let i = 0; i < this.rivals.length; i++) {
      if (this.rivals[i].s > A.playerS) ahead++;
    }
    A.pos = 1 + ahead;

    // checa passagem pelo checkpoint atual
    const target = A.race.pts[A.cpIdx];
    const dx = target[0] - p.x, dz = target[1] - p.z;
    if (dx * dx + dz * dz <= 16 * 16) {
      A.cpIdx++;
      if (A.cpIdx >= A.race.pts.length) {
        this._finishRace();
        return;
      }
      this._syncCheckpointVisuals();
      try { G.ui && G.ui.toast('⚡ Checkpoint ' + (A.cpIdx - 1) + '/' + (A.race.pts.length - 1) + '!', 1100); } catch (e) { }
    }

    // atualiza HUD a ~15 Hz
    this._hudTick += dt;
    if (this._hudTick >= 0.065) {
      this._hudTick = 0;
      const curTarget = A.race.pts[A.cpIdx];
      this._updateHud(curTarget[0] - p.x, curTarget[1] - p.z);
    }
  }

  info() {
    const A = this.active;
    return {
      built: this.built,
      races: RACES.length,
      portals: this.portalGroups.length,
      rivals: this.rivals.length,
      meshes: this.meshes,
      active: A ? {
        id: A.race.id, name: A.race.name, cpIdx: A.cpIdx, totalCp: A.race.pts.length - 1,
        pos: A.pos, t: Math.round(A.t * 10) / 10,
        rivalsVisible: this.rivals.filter(r => r.group.visible).length,
      } : null,
      records: this.records,
      lastResult: this.lastResult || null,
    };
  }
}
