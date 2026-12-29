// ACDM-98 Nível 1: som posicional 3D (Web Audio PannerNode) para motor, mar e ambiente (cidade/vento).
// Carrega depois do JOGAR via src/t483.js (0 KB no download inicial).
// O ouvinte fica na câmera (posição + direção), então o som muda de lado quando a câmera gira.
// panningModel 'equalpower' (leve, bom para celular). rolloffFactor 0: só a direção muda, o volume continua o mesmo de antes.
const SHORE_X = 390; // src/world.js: a orla/mar fica em x >= 390

function setParam(p, v, t) { if (!p) return; if (p.setTargetAtTime) p.setTargetAtTime(v, t, 0.03); else p.value = v; }

function setPos(p, x, y, z, t) {
  if (p.positionX) { setParam(p.positionX, x, t); setParam(p.positionY, y, t); setParam(p.positionZ, z, t); }
  else if (p.setPosition) p.setPosition(x, y, z);
}

export class Som98 {
  constructor(G) {
    this.G = G;
    this.hooked = false;
    this.panners = null;
    this.enabled = !/[?&]nosom3d=1/.test(location.search);
    this.state = { hooked: false, listener: null, engine: null, sea: null, city: null, model: null };
    G.som98 = this;
    if (typeof window !== 'undefined' && window.MBD) { try { window.MBD.som98 = () => this.state; } catch (e) {} }
  }

  mkPanner(c, bus) {
    const p = c.createPanner();
    p.panningModel = 'equalpower';
    p.distanceModel = 'inverse';
    p.refDistance = 1;
    p.rolloffFactor = 0;
    p.coneInnerAngle = 360;
    p.connect(bus);
    return p;
  }

  hook() {
    const a = this.G.audio;
    if (!a || !a.ok || !a.ctx || !a.bus) return false;
    if (a._som98) { this.hooked = true; return true; }
    const c = a.ctx;
    try {
      const eng = this.mkPanner(c, a.bus), sea = this.mkPanner(c, a.bus), city = this.mkPanner(c, a.bus);
      if (a.engG) { a.engG.disconnect(); a.engG.connect(eng); }
      if (a.sea && a.sea.g) { a.sea.g.disconnect(); a.sea.g.connect(sea); }
      if (a.city && a.city.g) { a.city.g.disconnect(); a.city.g.connect(city); }
      a._som98 = { eng, sea, city };
      this.panners = a._som98;
      this.hooked = true;
      this.state.hooked = true;
      this.state.model = eng.panningModel;
    } catch (e) { this.enabled = false; console.warn('som98', e); }
    return this.hooked;
  }

  update() {
    if (!this.enabled) return;
    const G = this.G;
    if (!G.started) return;
    if (!this.hooked && !this.hook()) return;
    const a = G.audio, cam = G.camera, p = G.player;
    if (!a || !a.ctx || !cam || !p) return;
    const L = a.ctx.listener, t = a.ctx.currentTime;
    cam.updateMatrixWorld();
    const e = cam.matrixWorld.elements;
    // colunas da matriz: X direita, Y cima, -Z frente
    const px = e[12], py = e[13], pz = e[14];
    let fx = -e[8], fy = -e[9], fz = -e[10];
    const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
    let ux = e[4], uy = e[5], uz = e[6];
    const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
    if (L.positionX) {
      setParam(L.positionX, px, t); setParam(L.positionY, py, t); setParam(L.positionZ, pz, t);
      setParam(L.forwardX, fx, t); setParam(L.forwardY, fy, t); setParam(L.forwardZ, fz, t);
      setParam(L.upX, ux, t); setParam(L.upY, uy, t); setParam(L.upZ, uz, t);
    } else if (L.setPosition) { L.setPosition(px, py, pz); L.setOrientation(fx, fy, fz, ux, uy, uz); }
    const P = this.panners;
    // motor: no veículo (ou no avatar), um pouco acima do chão
    const v = p.vehicle;
    const ex = v && v.x !== undefined ? v.x : p.x, ez = v && v.z !== undefined ? v.z : p.z, ey = (v && v.y !== undefined ? v.y : (p.y || 0)) + 0.6;
    setPos(P.eng, ex, ey, ez, t);
    // mar: na linha da orla (x = 390) na altura do jogador; se o jogador estiver no mar, logo adiante dele
    const sx = Math.max(SHORE_X, p.x + 6);
    setPos(P.sea, sx, 0, p.z, t);
    // ambiente da cidade: para o lado de terra (oeste), atrás da orla
    const cx = Math.min(p.x - 30, 300);
    setPos(P.city, cx, 2, p.z, t);
    const st = this.state;
    st.listener = [+px.toFixed(1), +py.toFixed(1), +pz.toFixed(1), +fx.toFixed(2), +fy.toFixed(2), +fz.toFixed(2)];
    st.engine = [+ex.toFixed(1), +ey.toFixed(1), +ez.toFixed(1)];
    st.sea = [+sx.toFixed(1), 0, +p.z.toFixed(1)];
    st.city = [+cx.toFixed(1), 2, +p.z.toFixed(1)];
  }
}
