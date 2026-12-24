// dirigivel560.js — t560: dirigível moderno e realista cruzando o céu, com o nome do jogo nos dois lados.
// Carregado só depois de Jogar via src/t483.js (0 KB inicial). Sem botões novos, sem rAF próprio, sem luzes dinâmicas,
// sem innerHTML/eval; 1 textura canvas pequena (painel lateral com o nome), geometrias mescladas, poucas draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex } from './util.js';

const Y_CRUISE = 106;      // acima do cabo/torres do panorâmico de Solara (topo ~66 m) sob a parte mais baixa (hélices, -29,5 m) com ~8 m de folga
const SPEED = 11;          // m/s — cruzeiro lento
const HULL_L = 64, HULL_R = 9.2;
const SHIP_SCALE = 2.4;    // ~154 m de comprimento: grande e legível visto da praia

// rota fechada suave (laço alongado sobre praia/orla/centro), visível das áreas principais
// laço sobre o mar, a leste da orla/praia: de lado para quem está na praia e nas ruas da orla, céu livre
// t560: afastado para leste (x 1170..1420), além das argolas das corridas aéreas (a mais a leste fica em x 1060) e do corredor da perna antiga x~800
const ROUTE_PTS = [
  [1170, -560], [1170, -260], [1170, 60], [1170, 360], [1190, 600], [1400, 640], [1420, 360], [1420, 40], [1420, -280], [1400, -580],
];

function hullProfile() {
  // perfil de dirigível: nariz arredondado, corpo cheio, cauda afilada
  const pts = [];
  const N = 40;
  for (let i = 0; i <= N; i++) {
    const t = i / N; // 0 cauda .. 1 nariz
    const x = (t - 0.5) * HULL_L;
    let r;
    if (t < 0.5) { const u = t / 0.5; r = HULL_R * Math.pow(Math.sin(Math.PI * 0.5 * Math.pow(u, 0.8)), 0.75); }
    else { const u = (1 - t) / 0.5; r = HULL_R * Math.pow(Math.sin(Math.PI * 0.5 * Math.pow(u, 1.25)), 0.55); }
    pts.push(new THREE.Vector2(Math.max(0.001, r), x));
  }
  return pts;
}

function colorize(geo, hex) {
  const c = new THREE.Color(hex); const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

export class Dirigivel560 {
  constructor(G) {
    this.G = G;
    this.isNeon = /Neon/i.test(document.title);
    this.name = this.isNeon ? 'NEON DISTRITO 2088' : 'SOLARA BAY';
    this.root = new THREE.Group(); this.root.name = 'dirigivel560';
    this.ship = new THREE.Group(); this.ship.name = 'dirigivel560Ship'; this.ship.scale.setScalar(SHIP_SCALE);
    this.root.add(this.ship);
    G.scene.add(this.root);
    this.t = 0; this.s = 0;
    this._buildRoute();
    this._build();
    this.stats = { laps: 0, pushes: 0, minClear: Infinity };
    this._place(0);
  }

  _buildRoute() {
    const v = ROUTE_PTS.map(([x, z]) => new THREE.Vector3(x, Y_CRUISE, z));
    this.curve = new THREE.CatmullRomCurve3(v, true, 'centripetal', 0.5);
    this.curve.arcLengthDivisions = 2000;
    this.routeLen = this.curve.getLength();
  }

  _build() {
    const neon = this.isNeon;
    // ---- casco + gôndola + lemes (1 malha, cores por vértice)
    const hull = new THREE.LatheGeometry(hullProfile(), 40);
    hull.rotateZ(-Math.PI / 2); // eixo do lathe (Y) vira X (comprimento)
    // sombreamento realista: leve escurecimento na parte de baixo (gradiente vertical nas cores)
    {
      const p = hull.attributes.position; const n = p.count; const arr = new Float32Array(n * 3);
      const top = new THREE.Color(neon ? 0xdfe6f2 : 0xf4f5f7), bot = new THREE.Color(neon ? 0x7d8aa3 : 0xb9c0c9);
      const c = new THREE.Color();
      for (let i = 0; i < n; i++) { const k = THREE.MathUtils.clamp((p.getY(i) / HULL_R + 1) / 2, 0, 1); c.copy(bot).lerp(top, Math.pow(k, 0.8)); arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
      hull.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    }
    const parts = [hull.index ? hull.toNonIndexed() : hull];
    // faixa decorativa longitudinal (anel fino ao longo do casco) — discreta
    const gond = new THREE.CapsuleGeometry(1.7, 9.5, 6, 14); gond.rotateZ(Math.PI / 2); gond.scale(1, 0.8, 1); gond.translate(4, -HULL_R - 0.9, 0);
    parts.push(colorize(gond.toNonIndexed(), neon ? 0x1b2436 : 0x2b3442));
    // lemes de cauda em cruz (4)
    for (let k = 0; k < 4; k++) {
      const fin = new THREE.BoxGeometry(9, 0.45, 6.2);
      fin.translate(-HULL_L * 0.40, 0, 3.6);
      fin.rotateX(k * Math.PI / 2 + Math.PI / 4);
      parts.push(colorize(fin.toNonIndexed(), neon ? 0x243049 : 0xd8dde3));
    }
    // suportes dos motores
    for (const sd of [-1, 1]) { const st = new THREE.BoxGeometry(1.2, 0.5, 4.2); st.translate(-6, -HULL_R + 0.6, sd * (HULL_R * 0.55 + 2)); parts.push(colorize(st.toNonIndexed(), 0x3a4352)); }
    const body = mergeGeometries(parts.map(g => { g.deleteAttribute('uv'); return g; }), false);
    this.bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.18 });
    this.body = new THREE.Mesh(body, this.bodyMat); this.body.name = 'dirigivel560Body';
    this.ship.add(this.body);

    // ---- janelas da gôndola (1 malha escura brilhante; acende à noite)
    const wins = [];
    for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) { const w = new THREE.BoxGeometry(1.15, 0.8, 0.12); w.translate(0.6 + i * 1.55 - 0.6, -HULL_R - 0.7, sd * 1.72); wins.push(w.toNonIndexed()); }
    const wf = new THREE.BoxGeometry(0.12, 0.8, 2.2); wf.translate(4 + 6.3, -HULL_R - 0.7, 0); wins.push(wf.toNonIndexed());
    this.winMat = new THREE.MeshStandardMaterial({ color: 0x16202e, roughness: 0.15, metalness: 0.6, emissive: 0xffd79a, emissiveIntensity: 0 });
    this.windows = new THREE.Mesh(mergeGeometries(wins.map(g => { g.deleteAttribute('uv'); return g; }), false), this.winMat);
    this.ship.add(this.windows);

    // ---- hélices (2 grupos com pivô próprio, giram em torno do eixo X)
    this.props = [];
    const propMat = new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.5, metalness: 0.4, transparent: true, opacity: 0.85 });
    for (const sd of [-1, 1]) {
      const hz = sd * (HULL_R * 0.55 + 4.3);
      const g = new THREE.Group(); g.position.set(-6.7, -HULL_R + 0.6, hz);
      const list = [];
      const hub = new THREE.CylinderGeometry(0.35, 0.45, 1.2, 10); hub.rotateZ(Math.PI / 2); list.push(hub.toNonIndexed());
      for (let b = 0; b < 3; b++) { const bl = new THREE.BoxGeometry(0.12, 3.6, 0.42); bl.translate(0, 1.9, 0); bl.rotateX(b * Math.PI * 2 / 3); bl.translate(-0.65, 0, 0); list.push(bl.toNonIndexed()); }
      const m = new THREE.Mesh(mergeGeometries(list.map(q => { q.deleteAttribute('uv'); return q; }), false), propMat);
      g.add(m); this.ship.add(g); this.props.push(g);
    }

    // ---- luzes de navegação (bombordo vermelho, boreste verde, cauda branca) — emissivas, piscam
    const navs = [];
    const navCols = [];
    const addNav = (x, y, z, col) => { const s = new THREE.SphereGeometry(0.55, 8, 6); s.translate(x, y, z); navs.push(s.toNonIndexed()); navCols.push(col); };
    addNav(-6, -HULL_R + 0.6, -(HULL_R * 0.55 + 4.3), 0xff2a2a);
    addNav(-6, -HULL_R + 0.6, (HULL_R * 0.55 + 4.3), 0x2aff5a);
    addNav(-HULL_L * 0.5 + 0.3, 0, 0, 0xffffff);
    addNav(2, HULL_R + 0.2, 0, 0xff3030);
    const navGeo = mergeGeometries(navs.map((g, i) => { g.deleteAttribute('uv'); return colorize(g, navCols[i]); }), false);
    this.navMat = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xffffff });
    this.nav = new THREE.Mesh(navGeo, this.navMat); this.ship.add(this.nav);
    this.navColors = navCols;

    // ---- painel lateral iluminado com o nome (1 textura canvas; 2 planos com a face para fora)
    const tex = canvasTex(512, 128, (c, w, h) => {
      const grd = c.createLinearGradient(0, 0, w, h);
      if (neon) { grd.addColorStop(0, '#0a1030'); grd.addColorStop(1, '#1a0a3a'); } else { grd.addColorStop(0, '#0d3b66'); grd.addColorStop(1, '#0a2540'); }
      c.fillStyle = grd; c.fillRect(0, 0, w, h);
      c.strokeStyle = neon ? '#29f0ff' : '#ffd166'; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      let size = 78; c.font = '900 ' + size + 'px system-ui, Arial, sans-serif';
      while (c.measureText(this.name).width > w - 56 && size > 20) { size -= 2; c.font = '900 ' + size + 'px system-ui, Arial, sans-serif'; }
      c.shadowColor = neon ? '#ff4fd8' : '#ffd166'; c.shadowBlur = 18;
      c.fillStyle = neon ? '#e8feff' : '#fff7e0';
      c.fillText(this.name, w / 2, h / 2 + 2);
    }, { clamp: true });
    this.panelTex = tex;
    this.panelMat = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.15, roughness: 0.5, side: THREE.FrontSide, fog: false });
    const pw = 40, ph = 10;
    const panelGeo = new THREE.PlaneGeometry(pw, ph);
    this.panels = [];
    // lado +Z: plano padrão olha para +Z (leitura correta visto de +Z)
    const pR = new THREE.Mesh(panelGeo, this.panelMat); pR.position.set(0, 0.4, HULL_R + 0.45); // fora do casco (antes 0,985 R: o casco atravessava o meio do painel)
    // lado -Z: gira 180° em Y para olhar para -Z; o texto continua correto visto desse lado
    const pL = new THREE.Mesh(panelGeo, this.panelMat); pL.position.set(0, 0.4, -(HULL_R + 0.45)); pL.rotation.y = Math.PI;
    // o casco é curvo: inclina levemente os painéis acompanhando a lateral
    pR.rotation.x = 0; pL.rotation.x = 0;
    pR.name = 'dirigivel560PanelR'; pL.name = 'dirigivel560PanelL';
    this.ship.add(pR, pL); this.panels.push(pR, pL);
  }

  _place(dt) {
    const u = (this.s / this.routeLen) % 1;
    const p = this.curve.getPointAt(u);
    const tan = this.curve.getTangentAt(u);
    this.ship.position.copy(p);
    const yaw = Math.atan2(-tan.z, tan.x); // nariz (+X local) aponta na direção do movimento
    this.ship.rotation.set(0, yaw, 0);
    this.ship.rotation.z = Math.sin(this.t * 0.6) * 0.012; // leve balanço
    this.heading = yaw;
  }

  update(dt) {
    const G = this.G;
    if (!G || !G.started) return;
    dt = Math.max(0, Math.min(0.1, dt || 0));
    this.t += dt;
    const s0 = this.s;
    this.s = (this.s + SPEED * dt) % this.routeLen;
    if (this.s < s0) this.stats.laps++;
    this._place(dt);
    for (const g of this.props) g.rotation.x += dt * 22;
    const night = G.env ? (G.env.night || 0) : 0;
    this.panelMat.emissiveIntensity = 0.12 + night * 1.25;
    this.winMat.emissiveIntensity = night * 1.4;
    const blink = (Math.sin(this.t * 4.2) > 0.55) ? 1 : 0.25;
    this.navMat.color.setScalar(0.6 + night * 0.8 * blink + (1 - night) * 0.2);
    this._collide(dt);
  }

  // sólido: se o jogador (a pé voando, helicóptero, avião, carro voador...) entrar no volume do dirigível, é empurrado para fora com suavidade
  _collide(dt) {
    const G = this.G; const p = G.player; if (!p) return;
    const v = p.vehicle;
    const px = v ? v.x : p.x, py = (v ? v.y : p.y) || 0, pz = v ? v.z : p.z;
    const c = this.ship.position;
    if (Math.abs(py - c.y) > 30 * SHIP_SCALE || Math.hypot(px - c.x, pz - c.z) > 60 * SHIP_SCALE) return;
    // para coordenadas locais do dirigível
    const yaw = this.ship.rotation.y; const dx = px - c.x, dz = pz - c.z;
    const lx = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / SHIP_SCALE;
    const lz = (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / SHIP_SCALE;
    const ly = (py - c.y) / SHIP_SCALE;
    const rr = 4.5; // raio do jogador/veículo
    // casco (elipsoide) + gôndola aproximada
    const ax = HULL_L / 2 + rr, ay = HULL_R + rr, az = HULL_R + rr;
    const q = (lx / ax) ** 2 + ((ly + 1.5) / ay) ** 2 + (lz / az) ** 2;
    if (q >= 1) return;
    // empurra para fora na direção radial horizontal/vertical mais curta
    const k = 1 / Math.sqrt(Math.max(q, 1e-4));
    let nx = lx * k, ny = (ly + 1.5) * k, nz = lz * k;
    // deslocamento necessário
    const outX = nx - lx, outY = ny - (ly + 1.5), outZ = nz - lz;
    const wx = (outX * Math.cos(yaw) + outZ * Math.sin(yaw)) * SHIP_SCALE;
    const wz = (-outX * Math.sin(yaw) + outZ * Math.cos(yaw)) * SHIP_SCALE;
    const wy = outY * SHIP_SCALE;
    const step = Math.min(1, dt * 6 + 0.15);
    const mx = wx * step, my = wy * step, mz = wz * step;
    if (v) { v.x += mx; v.z += mz; if (typeof v.y === 'number') v.y += my; if (v.vx) v.vx *= 0.5; if (v.vz) v.vz *= 0.5; }
    p.x += mx; p.z += mz; if (typeof p.y === 'number') p.y += my;
    this.stats.pushes++;
  }

  status() {
    const p = this.ship.position;
    return { name: this.name, x: +p.x.toFixed(1), y: +p.y.toFixed(1), z: +p.z.toFixed(1), s: +this.s.toFixed(1), len: +this.routeLen.toFixed(1), laps: this.stats.laps, pushes: this.stats.pushes, night: this.G.env ? this.G.env.night : 0, emissive: +this.panelMat.emissiveIntensity.toFixed(2) };
  }
}
