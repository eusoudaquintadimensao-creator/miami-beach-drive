// t517: Corrida a pé (Sprint: Shift / botão "🏃 Correr") + Prancha voadora com fogo na ponta traseira
// (botão "🛹 Prancha" / tecla U, sobe até 45 m sobre terra e mar — ACDM-112: teto acima do prédio mais alto, turbo com Shift, pouso seguro em solo firme).
// t620u (ACDM-107): voa livre sobre o mar perto da Mega Torre (ignora o "muro" invisível de 40 m dos guarda-corpos da ponte/píer),
// colisão em subpassos (sem atravessar paredes no nitro), analógicos duplos no celular (dualstick534 modo 'prancha') e NITRO com carga.
// ACDM-112 (t633u): voo mais fluido (aceleração/curva com suavização exponencial, câmera com atraso), ⏫/⏬ subida/descida rápida
// (R/Q no PC), manobras radicais (manobra112.js) e pontos de prancha pela cidade (pontos112.js).
// Carregado via lazy-load (src/t483.js) após JOGAR para manter o carregamento inicial leve (t432).
import * as THREE from 'three';
import { clamp, lerp, angDiff } from './util.js';
import { BOUNDS, BOXES, WATER_Y, surfaceY, collide, walkable, rayBlock, onBridge, bayBridgeUnder , groundY, baseGroundY, underBridgeY} from './world.js';
import { TOWER_SPEC } from './torre524.js';
import { Manobra112 } from './manobra112.js'; // ACDM-112: manobras radicais

const $ = (id) => document.getElementById(id);
const IS_NEON = false;
const TRANSIENT = new Set(['toast', 'big', 'note', 'prompt', 'say', 'talk', 'radioSub', 'bfPop', 'turnCue']);

const CSS = '' +
  '#prancha517{position:absolute;z-index:44;pointer-events:auto;display:flex;gap:6px;align-items:center;flex-wrap:nowrap}' +
  '#prancha517[hidden]{display:none!important}' +
  '#prancha517 button{height:34px;padding:0 11px;border-radius:999px;border:1px solid rgba(255,255,255,.38);background:rgba(10,16,28,.64);color:#fff;font:800 12.5px system-ui,sans-serif;display:inline-flex;align-items:center;justify-content:center;gap:4px;cursor:pointer;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);box-shadow:0 2px 8px rgba(0,0,0,.35);white-space:nowrap;user-select:none;-webkit-user-select:none;touch-action:none}' +
  '#prancha517 button[hidden]{display:none!important}' +
  '#prancha517 button:hover{background:rgba(14,22,38,.86)}' +
  '#p517Sprint.on{background:rgba(22,168,108,.92);border-color:rgba(180,255,220,.75);box-shadow:0 0 12px rgba(28,210,130,.45)}' +
  '#p517Board.on{background:rgba(226,112,24,.94);border-color:rgba(255,224,150,.85);box-shadow:0 0 14px rgba(255,126,34,.5)}' +
  '#p517Up{background:rgba(36,122,218,.88)}#p517Down{background:rgba(116,74,196,.88)}' +
  '#p517FUp{background:rgba(20,150,235,.94)}#p517FDn{background:rgba(140,60,210,.94)}#prancha517 #p517Pick{background:linear-gradient(135deg,#19c3d6,#ff9a2a);border-color:#fff;height:44px;min-width:44px;font-size:14px}' +
  'body.ds534-prancha #p517FUp,body.ds534-prancha #p517FDn{display:none!important}';

export class Prancha517 {
  constructor(G) {
    this.G = G;
    this.on = false;
    this.sprint = false;
    this.holdUp = false;
    this.holdDown = false;
    this.flameScale = 0.72;
    this.speed = 0;
    this._t = 0;
    this._bank = 0;
    this._pitch = 0;
    this._sig = '';
    this._lastFirm = { x: 0, z: 0 };
    this._tmp = new THREE.Vector3();
    this._camPos = new THREE.Vector3();
    this._camLook = new THREE.Vector3();
    this._camInit = false;
    this._keys = new Set();
    this.nitro = 1;          // carga do nitro 0..1 (recarrega sozinha)
    this.nitroHeld = false;  // botão 🔥 Nitro segurado (analógicos do celular)
    this.nitroOn = false;
    this._nitroLock = false; // ACDM-111: acabou → espera a recarga completa (~25 s)
    this._nitroEdge = false; this.NITRO_DUR = 30; this.NITRO_RECHARGE = 25;
    this._nitroCool = 0;
    this._nitroK = 0;        // 0..1 suavizado (chama azul, FOV)
    this._snd = null;
    this.fastUp = false; this.fastDown = false; // ACDM-112: ⏫/⏬ (botões ou R/Q)
    this._yawV = 0; this.padNear = null; this._camLookS = new THREE.Vector3(); this._camLookInit = false;
    this.tricks = new Manobra112(G, this);

    this._buildMesh();
    this._buildUI();
    this._bindKeys();
  }

  _buildMesh() {
    const g = this.board = new THREE.Group();
    g.visible = false;
    g.userData.noLote98 = true; // t620u: a prancha anda com o jogador — fora do lote98 (senão fica para trás do herói em movimento)

    const deckMat = new THREE.MeshStandardMaterial({
      color: IS_NEON ? 0x1b2234 : 0xf4f6fa,
      roughness: 0.25,
      metalness: IS_NEON ? 0.65 : 0.35,
    });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x151820, roughness: 0.82, metalness: 0.15 });
    const trimMat = new THREE.MeshBasicMaterial({ color: IS_NEON ? 0x26f0ff : 0xffb838, toneMapped: false });
    const accentMat = new THREE.MeshBasicMaterial({ color: IS_NEON ? 0xffc83d : 0x22e3d4, toneMapped: false });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x2c3240, roughness: 0.35, metalness: 0.85 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 1.55), deckMat);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.48, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2), deckMat);
    nose.scale.set(0.92, 0.16, 1.0);
    nose.position.set(0, 0.01, 0.96);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.075, 0.32), deckMat);
    tail.position.set(0, 0, -0.84);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 1.24), gripMat);
    grip.position.set(0, 0.045, 0.02);

    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.045, 1.52), trimMat);
    railL.position.set(-0.295, 0.0, 0.0);
    const railR = railL.clone();
    railR.position.x = 0.295;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.025, 1.3), accentMat);
    stripe.position.set(0, 0.046, 0.05);

    const finL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.32), metalMat);
    finL.position.set(-0.22, -0.04, -0.78);
    finL.rotation.z = 0.28;
    const finR = finL.clone();
    finR.position.x = 0.22;
    finR.rotation.z = -0.28;

    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.145, 0.24, 14).rotateX(Math.PI / 2), metalMat);
    nozzle.position.set(0, -0.01, -1.02);
    const nozzleGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.04, 14).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffd26a, toneMapped: false }));
    nozzleGlow.position.set(0, -0.01, -1.12);

    g.add(body, nose, tail, grip, railL, railR, stripe, finL, finR, nozzle, nozzleGlow);

    // Jato de fogo multicamada saindo da ponta traseira (-Z)
    const flameGroup = this.flameGroup = new THREE.Group();
    flameGroup.position.set(0, -0.01, -1.12);
    const fMat = (col, op) => new THREE.MeshBasicMaterial({
      color: col, transparent: true, opacity: op,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false
    });
    const mkCone = (r, len, col, op) => {
      const geo = new THREE.ConeGeometry(r, len, 12, 1, true);
      geo.translate(0, -len / 2, 0);
      geo.rotateX(Math.PI / 2);
      return new THREE.Mesh(geo, fMat(col, op));
    };
    this.flameOuter = mkCone(0.18, 1.35, 0xff3b00, 0.58);
    this.flameMid = mkCone(0.125, 1.02, 0xff8418, 0.86);
    this.flameCore = mkCone(0.072, 0.68, 0xfff7c8, 0.96);
    this.flameBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), fMat(0xffe07a, 0.9));
    this.flameBulb.position.set(0, 0, -0.05);
    flameGroup.add(this.flameOuter, this.flameMid, this.flameCore, this.flameBulb);
    g.add(flameGroup);

    // NITRO: jato azul-branco longo + diamantes de choque (mesmo visual das chamas azuis do nitro dos carros)
    const ng = this.nitroGroup = new THREE.Group();
    ng.visible = false;
    this.nitroOuter = mkCone(0.2, 2.6, 0xff5a14, 0.55); // ACDM-111: fogo
    this.nitroCore = mkCone(0.1, 2.0, 0xffe7a6, 0.95);
    const dGeo = new THREE.SphereGeometry(0.1, 8, 6);
    const dMat = fMat(0x9fe2ff, 0.9);
    this.nitroDiam = new THREE.InstancedMesh(dGeo, dMat, 4);
    this.nitroDiam.frustumCulled = false;
    ng.add(this.nitroOuter, this.nitroCore, this.nitroDiam);
    flameGroup.add(ng);

    const N = 16;
    this._sparkN = N;
    const sGeo = new THREE.SphereGeometry(0.042, 6, 5);
    const sMat = new THREE.MeshBasicMaterial({
      color: 0xffb347, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
    });
    this.sparks = new THREE.InstancedMesh(sGeo, sMat, N);
    this.sparks.frustumCulled = false;
    this._sparkM = new THREE.Matrix4();
    this._sparkQ = new THREE.Quaternion();
    this._sparkP = new THREE.Vector3();
    this._sparkS = new THREE.Vector3();
    flameGroup.add(this.sparks);

    this.G.scene.add(g);
  }

  _buildUI() {
    if (!$('prancha517Css')) {
      const st = document.createElement('style');
      st.id = 'prancha517Css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    const root = this.root = document.createElement('div');
    root.id = 'prancha517';
    root.hidden = true;

    const bs = this.bSprint = document.createElement('button');
    bs.id = 'p517Sprint'; bs.type = 'button'; bs.textContent = '🏃 Correr';
    bs.setAttribute('aria-pressed', 'false');

    const bb = this.bBoard = document.createElement('button');
    bb.id = 'p517Board'; bb.type = 'button'; bb.textContent = '🛹 Prancha';
    bb.setAttribute('aria-pressed', 'false');

    const bu = this.bUp = document.createElement('button');
    bu.id = 'p517Up'; bu.type = 'button'; bu.textContent = '▲ Subir'; bu.hidden = true;

    const bd = this.bDown = document.createElement('button');
    bd.id = 'p517Down'; bd.type = 'button'; bd.textContent = '▼ Descer'; bd.hidden = true;

    const bfu = this.bFUp = document.createElement('button');
    bfu.id = 'p517FUp'; bfu.type = 'button'; bfu.textContent = '⏫ Rápido'; bfu.hidden = true; bfu.title = 'Subida rápida (R)';
    const bfd = this.bFDn = document.createElement('button');
    bfd.id = 'p517FDn'; bfd.type = 'button'; bfd.textContent = '⏬ Rápido'; bfd.hidden = true; bfd.title = 'Descida rápida (Q)';
    const bpk = this.bPick = document.createElement('button');
    bpk.id = 'p517Pick'; bpk.type = 'button'; bpk.textContent = '🏄 Pegar prancha'; bpk.hidden = true; bpk.title = 'Pegar prancha (E)';
    bpk.addEventListener('click', (ev) => { ev.stopPropagation(); const pt = this.G.nov && this.G.nov.get && this.G.nov.get('pontos112'); if (pt && pt.pickup) pt.pickup(); });
    root.append(bpk, bs, bb, bu, bd, bfu, bfd);
    ($('hud') || document.body).appendChild(root);

    root.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    root.addEventListener('touchstart', (ev) => ev.stopPropagation(), { passive: true });

    bs.addEventListener('click', (ev) => { ev.stopPropagation(); this.setSprint(!this.sprint); });
    bb.addEventListener('click', (ev) => { ev.stopPropagation(); this.toggle(); });

    const bindHold = (el, prop) => {
      const on = (ev) => { ev.stopPropagation(); ev.preventDefault(); this[prop] = true; };
      const off = (ev) => { if (ev) ev.stopPropagation(); this[prop] = false; };
      el.addEventListener('pointerdown', on);
      el.addEventListener('pointerup', off);
      el.addEventListener('pointercancel', off);
      el.addEventListener('pointerleave', off);
    };
    bindHold(bu, 'holdUp');
    bindHold(bd, 'holdDown');
    bindHold(bfu, 'fastUp');
    bindHold(bfd, 'fastDown');
  }

  _bindKeys() {
    this._onKD = (e) => {
      this._keys.add(e.code);
      if (!this.G.started || this.G.paused || this.G.garageOpen || this.G.raceMenu || this.G.phoneOpen || this.G.rotaOpen) return;
      const tg = e.target;
      if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable)) return;
      if (e.code === 'KeyU' && !e.repeat) this.toggle();
      if (this.on && !e.repeat && (e.code === 'KeyN' || e.code === 'ShiftLeft' || e.code === 'ShiftRight')) this.toggleNitro(); // ACDM-111: um toque liga/desliga
      if (this.on && (e.code === 'PageUp' || e.code === 'PageDown')) e.preventDefault();
    };
    this._onKU = (e) => { this._keys.delete(e.code); };
    this._onBlur = () => { this._keys.clear(); this.holdUp = false; this.holdDown = false; this.nitroHeld = false; this.fastUp = false; this.fastDown = false; };
    addEventListener('keydown', this._onKD);
    addEventListener('keyup', this._onKU);
    addEventListener('blur', this._onBlur);
  }

  // ACDM-111: liga/desliga o nitro automático (30 s sozinho com a carga cheia)
  toggleNitro(force) {
    if (!this.on) return false;
    const want = force == null ? !this.nitroOn : !!force;
    if (want === this.nitroOn) return this.nitroOn;
    if (want) {
      if (this._nitroLock || this.nitro < 0.03) { if (this.G.ui) this.G.ui.toast('⏳ Nitro recarregando · ' + Math.ceil((1 - this.nitro) * this.NITRO_RECHARGE) + ' s', 1200); return false; }
      try { if (this.G.audio && this.G.audio.init) this.G.audio.init(); } catch (e) { }
      this.nitroOn = true; this._sndSet(true);
      if (this.G.ui) this.G.ui.toast('🔥 Nitro ligado · ' + Math.round(this.nitro * this.NITRO_DUR) + ' s sozinho · toque de novo para desligar', 1800);
    } else { this.nitroOn = false; this._sndSet(false); }
    return this.nitroOn;
  }

  setSprint(v) {
    this.sprint = !!v;
    this.G.sprintOn = this.sprint;
    this.bSprint.classList.toggle('on', this.sprint);
    this.bSprint.setAttribute('aria-pressed', this.sprint ? 'true' : 'false');
    return this.sprint;
  }

  _raceBlocking() {
    const G = this.G;
    if (G.race && G.race.active) return true;
    if (G.street && G.street.race) return true;
    if (G.ponte && G.ponte.on) return true;
    if (G.boatRace && G.boatRace.race) return true;
    if (G.mar && G.mar.race) return true;
    if (G.jetRace && G.jetRace.race) return true;
    try {
      const c = G.nov && G.nov.get && G.nov.get('corridas');
      if (c && c.active) return true;
    } catch (e) { }
    return false;
  }

  canUse() {
    const G = this.G;
    if (!G.started || G.paused || G.garageOpen || G.raceMenu || G.phoneOpen || G.rotaOpen || G.homeIntro) return false;
    if (G.player && G.player.vehicle) return false;
    if (G.talk && G.talk.cur) return false;
    if (this._raceBlocking()) return false;
    return true;
  }

  toggle() { return this.set(!this.on); }

  set(v, silent = false) {
    const G = this.G, p = G.player;
    const next = !!v;
    if (next === this.on) return this.on;
    if (next) {
      if (!this.canUse()) return false;
      if (G.jet && G.jet.on) G.jet.set(false, true);
      if (this.sprint) this.setSprint(false);
      this.on = true;
      this.holdUp = false; this.holdDown = false; this.nitroHeld = false; this.nitroOn = false;
      this._bank = 0; this._pitch = 0; this._camInit = false; this._camLookInit = false; this._yawV = 0; this.fastUp = false; this.fastDown = false;
      this.tricks.reset();
      if (surfaceY(p.x, p.z) >= -0.3 && walkable(p.x, p.z)) this._lastFirm = { x: p.x, z: p.z };
      const floor = Math.max(surfaceY(p.x, p.z), WATER_Y);
      p.y = Math.max(p.y, floor + 1.05);
      p.vy = 0; p.grounded = false; p.swim = false; p.inWater = false; p.wade = 0;
      this.board.visible = true;
      this._syncBoard(0, 0, false);
      if (!silent && G.ui) G.ui.toast(document.body.classList.contains('touch') ? '🛹 Prancha voadora · esquerdo pilota · direito sobe/desce · deslize rápido do direito = manobra · ⏫⏬ rápido · 🔥 Nitro 30 s' : '🛹 Prancha voadora · Espaço sobe · C desce · R/Q subida/descida rápida · segure T + setas = manobras · Shift/N = 🔥 Nitro 30 s · U descer', 3600);
    } else {
      this.on = false;
      this.holdUp = false; this.holdDown = false; this.nitroHeld = false; this.nitroOn = false; this._nitroK = 0; this.fastUp = false; this.fastDown = false;
      this.tricks.reset();
      this._sndSet(false);
      this.board.visible = false;
      this.speed = 0;
      let lx = p.x, lz = p.z;
      const isFirm = (x, z) => surfaceY(x, z) >= -0.25 && walkable(x, z);
      if (!isFirm(lx, lz)) {
        let found = false;
        for (let r = 4; r <= 60 && !found; r += 4) {
          for (let k = 0; k < 12; k++) {
            const a = (k / 12) * Math.PI * 2;
            const tx = lx + Math.sin(a) * r, tz = lz + Math.cos(a) * r;
            if (isFirm(tx, tz)) { lx = tx; lz = tz; found = true; break; }
          }
        }
        if (!found && isFirm(this._lastFirm.x, this._lastFirm.z)) { lx = this._lastFirm.x; lz = this._lastFirm.z; }
      }
      p.x = lx; p.z = lz;
      p.y = Math.max(0, surfaceY(lx, lz));
      p.vx = 0; p.vy = 0; p.vz = 0; p.grounded = true; p.swim = false; p.inWater = false;
      if (G.hero && G.hero.g) {
        G.hero.g.position.set(p.x, p.y, p.z);
        G.hero.g.rotation.set(0, p.h, 0);
      }
      if (!silent && G.ui) G.ui.toast('🦶 Você desceu da prancha voadora', 1800);
    }
    this._syncUI();
    this._sig = '';
    if (!this.root.hidden) this.place();
    return this.on;
  }

  _syncUI() {
    const pick = !this.on && !!this.padNear;
    const show = this.on || this.canUse() || pick;
    this.root.hidden = !show;
    if (!show) return;
    const inCar = !!(this.G.player && this.G.player.vehicle);
    if (this.bPick.hidden === pick) this.bPick.hidden = !pick;
    this.bSprint.hidden = this.on || inCar;
    this.bBoard.hidden = inCar;
    this.bUp.hidden = !this.on;
    this.bDown.hidden = !this.on;
    this.bFUp.hidden = !this.on;
    this.bFDn.hidden = !this.on;
    this.bBoard.textContent = this.on ? '🛹 Descer' : '🛹 Prancha';
    this.bBoard.classList.toggle('on', this.on);
    this.bBoard.setAttribute('aria-pressed', this.on ? 'true' : 'false');
    const shiftHeld = this._keys.has('ShiftLeft') || this._keys.has('ShiftRight') || (window.MBD && window.MBD.keys && (window.MBD.keys.has('ShiftLeft') || window.MBD.keys.has('ShiftRight')));
    this.bSprint.classList.toggle('on', this.sprint || !!shiftHeld);
  }

  _syncBoard(dt, accelK, turbo) {
    const G = this.G, p = G.player, hero = G.hero;
    this._t += Math.max(0.001, dt);
    const bob = Math.sin(this._t * 4.4) * 0.065;
    const by = p.y - 0.06 + bob;

    this.board.position.set(p.x, by, p.z);
    this.board.rotation.order = 'YXZ';
    this.board.rotation.y = p.h;
    this.board.rotation.x = this._pitch;
    this.board.rotation.z = this._bank;

    if (hero && hero.g) {
      hero.g.position.set(p.x, by + 0.05, p.z);
      hero.g.rotation.order = 'YXZ';
      hero.g.rotation.y = p.h + 0.35;
      hero.g.rotation.x = this._pitch * 0.7;
      hero.g.rotation.z = this._bank * 0.65;
      if (hero.pose) hero.pose(this.tricks && this.tricks.active() ? 'jump' : 'idle', 0, Math.max(dt, 1 / 60));
    }
    // ACDM-112: manobra = gira prancha + piloto juntos em volta da cintura (só o visual; a colisão não muda)
    const qt = this.tricks && this.tricks.quat();
    if (qt) {
      const T = this.tricks, qb = T._qb, v = T._v, PIV = 0.95;
      const hopY = T.hop();
      qb.setFromEuler(this.board.rotation).multiply(qt);
      const cx = p.x, cy = by + PIV + hopY, cz = p.z;
      v.set(0, -PIV, 0).applyQuaternion(qb);
      this.board.quaternion.copy(qb);
      this.board.position.set(cx + v.x, cy + v.y, cz + v.z);
      if (hero && hero.g) {
        T._qh.setFromAxisAngle(T._yAx, 0.35);
        v.set(0, -PIV + 0.05, 0).applyQuaternion(qb);
        hero.g.position.set(cx + v.x, cy + v.y, cz + v.z);
        hero.g.quaternion.copy(qb).multiply(T._qh);
      }
    }

    const pulse = 0.92 + Math.sin(this._t * 36) * 0.08 + Math.sin(this._t * 61) * 0.05;
    const nk = this._nitroK;
    const targetScale = (turbo ? 2.35 : 0.72 + accelK * 1.05 + nk * 1.2) * pulse;
    this.flameScale = lerp(this.flameScale, targetScale, Math.min(1, Math.max(dt, 1 / 60) * 14));
    const fs = this.flameScale;
    const wK = 0.85 + fs * 0.24;

    this.flameOuter.scale.set(wK, wK, fs);
    this.flameMid.scale.set(wK * 0.95, wK * 0.95, fs * 0.96);
    this.flameCore.scale.set(wK * 0.9, wK * 0.9, fs * 0.9);
    if (this.flameBulb) this.flameBulb.scale.setScalar(0.8 + fs * 0.28);
    this.flameOuter.material.opacity = clamp(0.45 + fs * 0.2, 0.4, 0.88);
    this.flameMid.material.opacity = clamp(0.72 + fs * 0.14, 0.7, 0.98);

    const N = this._sparkN, M = this._sparkM, Q = this._sparkQ, P = this._sparkP, S = this._sparkS;
    for (let i = 0; i < N; i++) {
      const u = ((this._t * (2.6 + fs * 1.8) + i / N) % 1);
      const z = -0.15 - u * (1.2 + fs * 1.5);
      const spread = (0.06 + u * 0.26) * (0.7 + fs * 0.35);
      const ang = i * 2.39996 + this._t * 5;
      P.set(Math.cos(ang) * spread, Math.sin(ang) * spread * 0.7, z);
      const sc = Math.max(0.01, (1 - u) * (0.65 + fs * 0.55));
      S.set(sc, sc, sc * (1.4 + fs * 0.6));
      M.compose(P, Q, S);
      this.sparks.setMatrixAt(i, M);
    }
    this.sparks.instanceMatrix.needsUpdate = true;
    this.sparks.material.color.setHex(nk > 0.3 ? 0x9fdcff : 0xffb347);

    // jato do nitro
    const ng = this.nitroGroup;
    ng.visible = nk > 0.03;
    if (ng.visible) {
      const L = nk * (1.0 + Math.sin(this._t * 47) * 0.08 + Math.sin(this._t * 29) * 0.06);
      const w = 0.7 + nk * 0.5;
      this.nitroOuter.scale.set(w, w, L);
      this.nitroCore.scale.set(w * 0.9, w * 0.9, L * 0.95);
      this.nitroOuter.material.opacity = 0.35 + nk * 0.3;
      for (let i = 0; i < 4; i++) {
        P.set(0, 0, -(0.35 + i * 0.48) * L);
        const sc = (1 - i * 0.18) * (0.75 + 0.25 * Math.sin(this._t * 40 + i)) * nk;
        S.set(sc, sc, sc * 1.5);
        M.compose(P, Q, S);
        this.nitroDiam.setMatrixAt(i, M);
      }
      this.nitroDiam.instanceMatrix.needsUpdate = true;
    }
  }

  // som do nitro feito em código (ruído filtrado + ronco grave), no mixer do jogo (respeita mudo/pausa)
  _sndSet(on) {
    const A = this.G.audio;
    if (!A || !A.ok || !A.ctx || !A.master) return;
    const c = A.ctx, now = c.currentTime;
    if (on && !this._snd) {
      try {
        const len = Math.floor(c.sampleRate * 1.0);
        const buf = c.createBuffer(1, len, c.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
        const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.9;
        bp.frequency.setValueAtTime(500, now); bp.frequency.exponentialRampToValueAtTime(2400, now + 0.35);
        const osc = c.createOscillator(); osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(70, now); osc.frequency.exponentialRampToValueAtTime(120, now + 0.4);
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
        const g = c.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.22, now + 0.08); g.gain.exponentialRampToValueAtTime(0.13, now + 0.5);
        const go = c.createGain(); go.gain.value = 0.35;
        src.connect(bp); bp.connect(g); osc.connect(lp); lp.connect(go); go.connect(g); g.connect(A.master);
        src.start(now); osc.start(now);
        this._snd = { src, osc, g };
      } catch (e) { this._snd = null; }
    } else if (!on && this._snd) {
      const s = this._snd; this._snd = null;
      try {
        s.g.gain.cancelScheduledValues(now); s.g.gain.setValueAtTime(Math.max(0.0001, s.g.gain.value), now);
        s.g.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
        s.src.stop(now + 0.4); s.osc.stop(now + 0.4);
      } catch (e) { }
    }
  }

  // t620u: o térreo redondo da Mega Torre (e das Torres 2088 no Neon) usa caixas QUADRADAS de colisão; as quinas
  // sobravam até ~12 m para fora do vidro curvo = parede invisível. Para a prancha: parede circular de verdade.
  _ringsSync() {
    const nov = this.G.nov;
    const t88 = nov && nov.get ? nov.get('torres2088') : null;
    const key = BOXES.length + ':' + (t88 && t88.towers ? t88.towers.length : 0);
    if (this._ringsKey === key) return this._rings;
    this._ringsKey = key;
    const rings = [];
    const add = (cx, cz, R, h, gap) => {
      const boxes = BOXES.filter(b => !b.boatOnly && b.y0 == null && Math.abs(b.h - h) < 0.01 &&
        b.x0 >= cx - R - 2.2 && b.x1 <= cx + R + 2.2 && b.z0 >= cz - R - 2.2 && b.z1 <= cz + R + 2.2 &&
        Math.min(b.x1 - b.x0, b.z1 - b.z0) <= 3 && Math.max(b.x1 - b.x0, b.z1 - b.z0) > 8);
      if (boxes.length) rings.push({ cx, cz, R, h, gap, boxes });
    };
    try { if (nov && nov.get && nov.get('torre524')) add(TOWER_SPEC.x, TOWER_SPEC.z, TOWER_SPEC.mallR, TOWER_SPEC.mallH, 9.5); } catch (e) { }
    try { if (t88 && t88.towers) for (const o of t88.towers) if (o && o.spec) add(o.spec.x, o.spec.z, o.spec.baseR, o.spec.lobbyH, 5.4); } catch (e) { }
    this._rings = rings;
    return rings;
  }

  _collideBoard(pos, y, r, px, pz) {
    const rings = this._rings || [];
    for (const g of rings) for (const b of g.boxes) { b._p517 = b.y0; b.y0 = 1e9; } // base 'no céu' = ignorada pelo collide (funciona nos dois jogos)
    let hit = null;
    try { hit = collide(pos, r, false, y, true); }
    finally { for (const g of rings) for (const b of g.boxes) { if (b._p517 === undefined) delete b.y0; else b.y0 = b._p517; delete b._p517; } }
    if (y < 16 && pos.x > 280) for (const o of this._pillars()) { if (y > o.top) continue; const dx = pos.x - o.x, dz = pos.z - o.z, rr = r + 1.15, d2 = dx * dx + dz * dz; if (d2 < rr * rr && d2 > 1e-6) { const d = Math.sqrt(d2); pos.x = o.x + dx / d * rr; pos.z = o.z + dz / d * rr; hit = { x: dx / d, z: dz / d }; } }
    for (const g of rings) {
      if (y > g.h) continue;
      const dx = pos.x - g.cx, dz = pos.z - g.cz, d = Math.hypot(dx, dz);
      if (d < g.R - 3 || d > g.R + 3 || d < 1e-3) continue;
      if (dz > 0 && Math.abs(dx) < g.gap) continue; // portal sul aberto
      const T = 0.6; // meia espessura da parede de vidro
      if (d > g.R - T - r && d < g.R + T + r) {
        const wasOut = Math.hypot(px - g.cx, pz - g.cz) >= g.R;
        const nd = wasOut ? g.R + T + r : g.R - T - r;
        pos.x = g.cx + dx / d * nd; pos.z = g.cz + dz / d * nd;
        hit = wasOut ? { x: dx / d, z: dz / d } : { x: -dx / d, z: -dz / d };
      }
    }
    return hit;
  }

  // chão para a prancha: por baixo do vão alto da Ponte da Baía o chão é o mar (não o tabuleiro)
  // ACDM-112: por baixo de QUALQUER ponte com vão livre (Ponte da Baía, pontes das ilhas, Ponte do Mar...): chão = mar/areia, teto = tabuleiro
  _under(x, z, y) {
    this._uf = null;
    const rg = this._ringAt(x, z); if (rg && y < rg.h - 0.3) return rg.h - 0.2; // dentro do shopping de vidro (entrou pelo portal): teto = laje
    if (onBridge(x, z)) { const u = bayBridgeUnder(x); return y < u ? u : null; }
    const s = underBridgeY(x, z);
    if (s != null) { const d = groundY(x, z); if (y < d - 0.2) { this._uf = s; return d - 0.45; } return null; }
    const g = groundY(x, z);
    if (g > WATER_Y + 5.6) { const b = baseGroundY(x, z); if (b < -0.45 && y < g - 0.2) { this._uf = b; return g - 2.6; } } // laje 1,4 m + viga dos pilares
    return null;
  }
  _floor(x, z, y) { if (this._under(x, z, y) != null) return Math.max(this._uf != null ? this._uf : WATER_Y, WATER_Y); const rg = this._ringAt(x, z, 0.8); return Math.max(surfaceY(x, z), WATER_Y, this._isl(x, z), rg ? rg.h : -99); }
  // ACDM-112: muretas/muros baixos (até 6 m acima da prancha) à frente: a prancha pula por cima em vez de parar seco
  _lowBox(x, z, y) { let m = -99; for (const b of BOXES) { if (b.boatOnly || b.rail || b.off || b.y0 != null || b.h > y + 6 || b.h < y - 1.2) continue; if (x > b.x0 - 0.6 && x < b.x1 + 0.6 && z > b.z0 - 0.6 && z < b.z1 + 0.6 && b.h > m) m = b.h; } return m; }
  // ACDM-112: shopping redondo de vidro na base das torres: por cima é laje (não atravessa o teto)
  _ringAt(x, z, m = 0) { const R = this._rings; if (!R) return null; for (const g of R) { const dx = x - g.cx, dz = z - g.cz; if (dx * dx + dz * dz < (g.R + m) * (g.R + m)) return g; } return null; }
  // ACDM-112: ilhas do mar (só visuais: mansões e palmeiras sem colisão) viram 'chão alto' para a prancha não atravessar casas e coqueiros
  _isl(x, z) {
    const L = this.G.ilhas && this.G.ilhas.list; if (!L) return -99; let m = -99;
    for (const I of L) { const R = I.R, dx = x - I.x, dz = z - I.z; if (dx > R || dx < -R || dz > R || dz < -R) continue; const k = Math.hypot(dx, dz) / R; if (k < 0.97) { const h = (I.kind === 'hill' ? I.top : 1.2) + 11 * clamp((0.97 - k) / 0.17, 0, 1); if (h > m) m = h; } }
    return m;
  }
  // pilares da Ponte do Mar (só visuais) viram obstáculo para quem voa por baixo dela
  _pillars() {
    if (this._pil) return this._pil; const out = []; const PN = this.G.ponte;
    for (const P of PN ? [PN.loop, PN.ramp] : []) { if (!P || !P.px || !P.M) continue; for (let i = 8; i < P.M; i += 16) { const j = P.id ? P.id(i) : i, j0 = P.id ? P.id(i - 1) : Math.max(0, i - 1), j1 = P.id ? P.id(i + 1) : Math.min(P.M - 1, i + 1); let dx = P.px[j1] - P.px[j0], dz = P.pz[j1] - P.pz[j0]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; for (const sd of [-1, 1]) out.push({ x: P.px[j] - dz * 5.5 * sd, z: P.pz[j] + dx * 5.5 * sd, top: P.py[j] - 1.4 }); } }
    this._pil = out; return out;
  }
  // teto de voo: acima do prédio mais alto do mapa (dá para passar por cima da Mega Torre e das torres)
  _ceil() { if (this._ceilV == null) { let m = 0; for (const b of BOXES) if (!b.boatOnly && b.h > m && b.h < 900) m = b.h; this._ceilV = Math.min(720, Math.max(700, m + 30)); } return this._ceilV; } // Mega Torre ~582 m e torres 2088 com antena ~664 m

  // estado dos analógicos duplos (dualstick534 modo 'prancha', só no celular)
  _ds() {
    const d = this.G.dualStick534;
    return d && d.active && d.mode === 'prancha' ? d : null;
  }

  drive(dt, mx, my, input) {
    if (!this.on) return false;
    const G = this.G, p = G.player;
    if (!this.canUse()) { this.set(false, true); return false; }

    const mbdKeys = window.MBD && window.MBD.keys ? window.MBD.keys : null;
    const hasK = (c) => this._keys.has(c) || !!(mbdKeys && mbdKeys.has(c));
    const ds = this._ds();

    // analógico esquerdo (celular): pilota com força analógica, relativo à câmera
    if (ds && Math.hypot(ds.lx, ds.ly) > 0.02) { mx = ds.lx; my = ds.ly; }
    // analógico direito (celular): sobe/desce com força analógica
    const vAx = ds ? clamp(ds.ry, -1, 1) : 0;
    const up = this.holdUp || hasK('Space') || hasK('PageUp') || !!(input && input.jump);
    const down = this.holdDown || hasK('KeyC') || hasK('PageDown') || hasK('ControlLeft') || hasK('ControlRight') || !!(input && input.down);
    const vUp = up || vAx > 0.2, vDn = down || vAx < -0.2;

    // ACDM-111 (t632u): NITRO automático — um toque (🔥 / N / Shift) liga por ~30 s sozinho (polegares livres);
    // toque de novo desliga; acabou → recarga ~25 s mostrada no botão.
    const edgeIn = this.nitroHeld || !!(input && input.nitro);
    if (edgeIn && !this._nitroEdge) this.toggleNitro();
    this._nitroEdge = edgeIn;
    let nitroOn = this.nitroOn;
    if (nitroOn) {
      this.nitro = Math.max(0, this.nitro - dt / this.NITRO_DUR);
      if (this.nitro <= 0.001) { this.nitro = 0; this._nitroLock = true; nitroOn = false; if (this.G.ui) this.G.ui.toast('🔥 Nitro acabou · recarregando (~' + this.NITRO_RECHARGE + ' s)', 1800); }
    } else {
      this.nitro = Math.min(1, this.nitro + dt / this.NITRO_RECHARGE);
      if (this._nitroLock && this.nitro >= 0.999) { this.nitro = 1; this._nitroLock = false; if (this.G.ui) this.G.ui.toast('🔥 Nitro pronto! Um toque liga por 30 s', 1600); }
    }
    if (nitroOn !== this.nitroOn) { this.nitroOn = nitroOn; this._sndSet(nitroOn); }
    this._nitroK = lerp(this._nitroK, nitroOn ? 1 : 0, Math.min(1, dt * (nitroOn ? 9 : 4)));
    const turbo = nitroOn;

    // ACDM-112: manobras (gesto do analógico direito / T + setas) — T segurado no PC = as setas viram manobra (a prancha plana)
    this.tricks.input(dt, ds);
    if (this.tricks.holdT) { mx = 0; my = 0; }
    const fx = Math.sin(G.camYaw), fz = Math.cos(G.camYaw), rx = -fz, rz = fx;
    let dx = fx * my + rx * mx, dz = fz * my + rz * mx;
    let dl = Math.hypot(dx, dz);
    // nitro sem direção: dispara para a frente da prancha
    if (nitroOn && dl < 0.05) { dx = Math.sin(p.h); dz = Math.cos(p.h); dl = 1; }
    const maxS = nitroOn ? 46 : 18;
    let tvx = 0, tvz = 0;
    if (dl > 0.05) {
      dx /= dl; dz /= dl;
      const k = nitroOn ? 1 : Math.min(1, dl);
      tvx = dx * maxS * k;
      tvz = dz * maxS * k;
    }
    // ACDM-112: aceleração suave e independente do FPS (exponencial): arranca macio, plana ao soltar
    const rate = dl > 0.05 ? (nitroOn ? 3.4 : 2.5) : 1.5;
    const ka = 1 - Math.exp(-dt * rate);
    const ovx = p.vx || 0, ovz = p.vz || 0;
    p.vx = ovx + (tvx - ovx) * ka;
    p.vz = ovz + (tvz - ovz) * ka;

    const spd = Math.hypot(p.vx, p.vz);
    this.speed = spd;
    // curva responsiva mas suavizada: velocidade angular com limite e suavização (sem tremer em baixa velocidade)
    let wantYawV = 0;
    if (spd > 1.2) {
      const targetH = Math.atan2(p.vx, p.vz);
      const da = angDiff(p.h, targetH);
      const maxW = nitroOn ? 2.6 : 3.6;
      wantYawV = clamp(da * 6, -maxW, maxW) * clamp((spd - 1.2) / 3, 0, 1);
    }
    this._yawV += (wantYawV - this._yawV) * (1 - Math.exp(-dt * 11));
    p.h += this._yawV * dt;
    const steerTurn = clamp(this._yawV / 3.2, -1, 1);

    // altura primeiro (a colisão usa a altura nova), limitada entre o chão/mar e +45 m
    const trickMin = this.tricks.step(dt); // altura mínima extra durante a manobra (pouso seguro)
    const fUp = this.fastUp || hasK('KeyR'), fDn = this.fastDown || hasK('KeyQ');
    {
      const floor0 = this._floor(p.x, p.z, p.y);
      const u0 = this._under(p.x, p.z, p.y);
      // ⏫/⏬ subida/descida rápida (ACDM-112) > analógico direito > ▲/▼ normais
      const vyT = fUp ? (turbo ? 38 : 34) : fDn ? -30 : Math.abs(vAx) > 0.05 ? vAx * (vAx > 0 ? 16 : 12) : up ? (turbo ? 19 : 15) : down ? -12 : 0; // ACDM-111: sobe ~50% mais rápido
      p.vy = (p.vy || 0) + (vyT - (p.vy || 0)) * (1 - Math.exp(-dt * (fUp || fDn ? 6 : vyT < 0 ? 9 : 6.5)));
      const top = u0 != null ? Math.max(floor0 + 1.05, u0 - 1.9) : Math.max(floor0 + 45, this._ceil()); this._top = top;
      p.y = clamp(p.y + p.vy * dt, floor0 + 1.05, top);
      // perto do chão/mar o ⏬ freia sozinho (não bate)
      if (p.vy < -8 && p.y - floor0 < 4) p.vy += (-4 - p.vy) * Math.min(1, dt * 8);
      if (trickMin > 0) { const need = Math.min(top, floor0 + 1.05 + trickMin); if (p.y < need) { p.y += (need - p.y) * Math.min(1, dt * 12); if (p.vy < 0) p.vy = 0; } }
    }
    this._fUp = fUp; this._fDn = fDn;

    // ACDM-112: segue o relevo à frente (ilhas, morros, rampas, tabuleiros): sobe antes de bater, sem parar de repente
    if (spd > 3 && !fDn) {
      const ux = p.vx / spd, uz = p.vz / spd, sc = Math.max(1, spd / 18); let need = -1e9;
      for (const dd of [1.5, 4, 8, 13]) { const ax = p.x + ux * dd * sc, az = p.z + uz * dd * sc; if (this._under(ax, az, p.y) != null) continue; const f = Math.max(surfaceY(ax, az), WATER_Y, this._isl(ax, az), this._lowBox(ax, az, p.y)) + 1.05; if (f > need) need = f; }
      const lift = need - p.y;
      if (lift > 0 && lift < 20) { p.y = Math.min(p.y + Math.min(lift, Math.max(14, spd * 1.2) * dt), this._top != null ? this._top : p.y + lift); if (p.vy < 0) p.vy = 0; }
    }

    this._ringsSync();
    // movimento em subpassos de no máx. 0,4 m: em 46 m/s não atravessa paredes finas
    const mvx = p.vx * dt, mvz = p.vz * dt;
    const nSub = Math.max(1, Math.min(12, Math.ceil(Math.hypot(mvx, mvz) / 0.4)));
    let wall = null;
    for (let si = 0; si < nSub; si++) {
      const nx = clamp(p.x + mvx / nSub, BOUNDS.x0 + 8, BOUNDS.x1 - 8);
      const nz = clamp(p.z + mvz / nSub, BOUNDS.z0 + 8, BOUNDS.z1 - 8);
      // não entra no chão mais alto (encosta/telhado baixo): sobe junto se der, senão para
      const un = this._under(nx, nz, p.y);
      const fl = this._floor(nx, nz, p.y) + 1.05;
      if (un != null && un - 1.9 < fl) { wall = { x: 0, z: 0 }; break; } // vão baixo demais (rampa da ponte): não passa por baixo
      if (un != null && p.y > un - 1.9) p.y = un - 1.9; // cabeça não entra no tabuleiro
      if (fl > p.y) { if (fl - p.y < 2.5) p.y = fl; else { wall = { x: 0, z: 0 }; break; } }
      this._tmp.set(nx, 0, nz);
      // skipRail: guarda-corpos (ponte/píer, caixas de 40 m invisíveis) não seguram quem está voando
      const w = this._collideBoard(this._tmp, p.y + 0.3, 0.55, p.x, p.z);
      p.x = this._tmp.x; p.z = this._tmp.z;
      if (w) wall = w;
    }
    if (wall && (wall.x || wall.z)) {
      const vn = p.vx * wall.x + p.vz * wall.z;
      if (vn < 0) { p.vx -= vn * wall.x; p.vz -= vn * wall.z; }
    }

    if (surfaceY(p.x, p.z) >= -0.25 && walkable(p.x, p.z)) {
      this._lastFirm.x = p.x; this._lastFirm.z = p.z;
    }

    const floor = this._floor(p.x, p.z, p.y);
    const minY = floor + 1.05;
    if (p.y < minY) p.y = minY; // nunca afunda (mar/chão)
    if (p.y <= minY + 0.01 && p.vy < 0) p.vy = 0;
    p.grounded = false; p.swim = false; p.inWater = false; p.wade = 0;
    if (input) input.jump = false;

    const accelK = clamp(dl > 0.05 ? Math.min(1, dl) : 0, 0, 1) * 0.75 + (vUp ? 0.45 : 0) + clamp(spd / 22, 0, 0.5);
    const targetPitch = (dl > 0.05 ? 0.14 + this._nitroK * 0.1 : 0) + (this._fUp ? -0.3 : this._fDn ? 0.28 : vUp ? -0.18 : vDn ? 0.16 : 0);
    const targetBank = clamp(-steerTurn * 0.5 - mx * 0.12, -0.55, 0.55);
    const kr = 1 - Math.exp(-dt * 6);
    this._pitch += (targetPitch - this._pitch) * kr;
    this._bank += (targetBank - this._bank) * kr;

    this._syncBoard(dt, clamp(accelK, 0, 1.2), false);
    return true;
  }

  cam(camera, dt) {
    if (!this.on || this.G.camOverride) return false;
    const G = this.G, p = G.player;
    const D = 5.4 + Math.min(2.2, this.speed * 0.08);
    const yaw = G.camYaw, pit = G.camPitch;
    const fx = p.x, fz = p.z, fy = p.y + 1.2;
    let cx = fx - Math.sin(yaw) * Math.cos(pit) * D;
    let cz = fz - Math.cos(yaw) * Math.cos(pit) * D;
    let cy = fy + Math.sin(pit) * D + 0.45;
    const tb = rayBlock(fx, fz, fy, cx, cz, cy);
    if (tb < 1) {
      const k = Math.max(0.25, tb - 0.06);
      cx = fx + (cx - fx) * k; cz = fz + (cz - fz) * k; cy = fy + (cy - fy) * k;
    }
    const floor = this._floor(cx, cz, cy) + 0.4;
    if (cy < floor) cy = floor;
    if (!this._camInit) { this._camPos.set(cx, cy, cz); this._camInit = true; }
    else {
      // ACDM-112: atraso de câmera suave e independente do FPS (horizontal mais firme, vertical com mais atraso)
      const kh = 1 - Math.exp(-dt * (this.nitroOn ? 11 : 8.5)), kv = 1 - Math.exp(-dt * 5.5);
      this._camPos.x += (cx - this._camPos.x) * kh;
      this._camPos.y += (cy - this._camPos.y) * kv;
      this._camPos.z += (cz - this._camPos.z) * kh;
      // nunca fica longe demais do alvo (evita a câmera "ficar para trás" no nitro)
      const ex = this._camPos.x - cx, ey = this._camPos.y - cy, ez = this._camPos.z - cz, el = Math.hypot(ex, ey, ez);
      if (el > 6) { const s = 6 / el; this._camPos.set(cx + ex * s, cy + ey * s, cz + ez * s); }
    }
    if (this._camPos.y < floor) this._camPos.y = floor;
    camera.position.copy(this._camPos);
    if (this._nitroK > 0.2) { const tt = this._t * 55, a = this._nitroK * 0.05; camera.position.x += Math.sin(tt * 1.7) * a; camera.position.y += Math.sin(tt * 2.3 + 1.1) * a * 0.7; }
    this._camLook.set(fx + Math.sin(p.h) * 1.1, fy + 0.1, fz + Math.cos(p.h) * 1.1);
    if (!this._camLookInit) { this._camLookS.copy(this._camLook); this._camLookInit = true; }
    else { const kl = 1 - Math.exp(-dt * 16); this._camLookS.lerp(this._camLook, kl); }
    camera.lookAt(this._camLookS);
    // FOV: abre com a velocidade e dá um "chute" no nitro (o main.js volta ao normal quando sai da prancha)
    const baseF = innerHeight > innerWidth ? 72 : 60;
    const fT = baseF + Math.min(8, this.speed * 0.18) + this._nitroK * 14;
    if (Math.abs(camera.fov - fT) > 0.05) { camera.fov = lerp(camera.fov, fT, Math.min(1, dt * (this.nitroOn ? 7 : 3))); camera.updateProjectionMatrix(); }
    return true;
  }

  obstacles() {
    const W = innerWidth, H = innerHeight, out = [];
    const hud = $('hud') || document.body;
    const scan = (el, d) => {
      for (const c of el.children) {
        if (c === this.root) continue;
        const cs = getComputedStyle(c);
        if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.08) continue;
        const r = c.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) continue;
        if (c.id === 'driveHud') { scan(c, d + 1); continue; }
        if (TRANSIENT.has(c.id)) continue;
        const full = r.width > W * 0.6 && r.height > H * 0.6;
        if (!full) out.push(r);
        if (d < 3) scan(c, d + 1);
      }
    };
    scan(hud, 0);
    for (const c of document.body.children) {
      if (c === hud || c.tagName === 'CANVAS' || c.tagName === 'SCRIPT' || c.tagName === 'STYLE') continue;
      const cs = getComputedStyle(c);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.08) continue;
      const r = c.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && !(r.width > W * 0.6 && r.height > H * 0.6)) out.push(r);
    }
    return out;
  }

  place() {
    if (this.root.hidden) return;
    const W = innerWidth, H = innerHeight;
    const rw = this.root.offsetWidth || 190, rh = this.root.offsetHeight || 36;
    const obs = this.obstacles();
    const hit = (a, o, pad) => a.left < o.right + pad && a.right > o.left - pad && a.top < o.bottom + pad && a.bottom > o.top - pad;

    const cx = Math.round((W - rw) / 2);
    const priority = [
      [cx, H - rh - 14],
      [cx, H - rh - 56],
      [Math.max(8, W - rw - 14), Math.round(H * 0.24)],
      [Math.max(8, W - rw - 14), Math.round(H * 0.56)],
      [Math.max(8, W - rw - 14), H - rh - 14],
      [Math.max(8, W - rw - 14), H - rh - 96],
      [cx, 148],
    ];
    let best = null;
    for (const [left, tp] of priority) {
      if (left < 6 || tp < 6 || left + rw > W - 6 || tp + rh > H - 6) continue;
      const box = { left, right: left + rw, top: tp, bottom: tp + rh };
      if (!obs.some(o => hit(box, o, 6))) { best = { left, tp }; break; }
    }
    if (!best) {
      outer: for (let tp = Math.max(8, H - rh - 12); tp >= 8; tp -= 10) {
        for (let left = Math.max(8, cx); left >= 8; left -= 12) {
          const box = { left, right: left + rw, top: tp, bottom: tp + rh };
          if (!obs.some(o => hit(box, o, 4))) { best = { left, tp }; break outer; }
        }
        for (let left = cx + 12; left + rw <= W - 8; left += 12) {
          const box = { left, right: left + rw, top: tp, bottom: tp + rh };
          if (!obs.some(o => hit(box, o, 4))) { best = { left, tp }; break outer; }
        }
      }
    }
    best = best || { left: Math.max(8, cx), tp: Math.max(8, H - rh - 14) };
    const sig = Math.round(best.left) + ',' + Math.round(best.tp) + ',' + W + 'x' + H;
    if (sig !== this._sig) {
      this._sig = sig;
      this.root.style.left = Math.round(best.left) + 'px';
      this.root.style.top = Math.round(best.tp) + 'px';
      this.root.style.right = 'auto';
      this.root.style.bottom = 'auto';
    }
  }

  update(dt, t, camera) {
    if (this.on && !this.canUse()) this.set(false, true);
    if (!this.canUse() && this.sprint) this.setSprint(false);
    this._syncUI();
    if (!this.root.hidden) this.place();
  }

  info() {
    const p = this.G.player;
    return {
      on: this.on,
      sprint: this.sprint,
      boardVisible: !!(this.board && this.board.visible),
      flameVisible: !!(this.flameGroup && this.flameGroup.visible && this.board && this.board.visible),
      flameScale: Math.round(this.flameScale * 100) / 100,
      speed: Math.round(this.speed * 10) / 10,
      nitro: Math.round(this.nitro * 100) / 100,
      nitroOn: this.nitroOn,
      nitroLeft: this.nitroOn ? Math.round(this.nitro * this.NITRO_DUR * 10) / 10 : 0,
      nitroLock: !!this._nitroLock,
      vy: p ? Math.round((p.vy || 0) * 100) / 100 : 0,
      nitroVisible: !!(this.nitroGroup && this.nitroGroup.visible && this.board && this.board.visible),
      y: p ? Math.round(p.y * 100) / 100 : 0,
      fastUp: !!this._fUp, fastDown: !!this._fDn, yawV: Math.round(this._yawV * 100) / 100,
      padNear: this.padNear ? this.padNear.name : null,
      tricks: this.tricks ? this.tricks.info() : null,
    };
  }
}
