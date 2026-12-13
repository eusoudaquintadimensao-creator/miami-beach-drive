/* Solara Rota 5D · t153u: a Solara (Lara) a pé — modelo 3D do Solara Bay/Neon Distrito (solara-lite.glb, 10 mil triângulos, esqueleto estilo Mixamo).
   Carregado só quando ela sai do carro (three.js r170 numa camada 3D do MapLibre). Caminhada procedural (pernas, braços, quadril, balanço). */
const Q = new URL(import.meta.url).search;
export async function criar(map, opts) {
  const T = await import(new URL("lib/three-gltf.js", document.baseURI).href + Q);
  const RAD = Math.PI / 180;
  const cena = new T.Scene(), cam = new T.Camera();
  cena.add(new T.HemisphereLight(0xfff4e0, 0x505060, 1.5));
  const sol = new T.DirectionalLight(0xffffff, 1.3); sol.position.set(2, 6, 3); cena.add(sol);
  const g = new T.Group(); cena.add(g);
  /* sombra redonda no chão */
  const cv = document.createElement("canvas"); cv.width = cv.height = 64; const cx = cv.getContext("2d"), gr = cx.createRadialGradient(32, 32, 2, 32, 32, 31);
  gr.addColorStop(0, "rgba(0,0,0,.55)"); gr.addColorStop(1, "rgba(0,0,0,0)"); cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64);
  const somb = new T.Mesh(new T.PlaneGeometry(0.9, 0.9), new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthWrite: false }));
  somb.rotation.x = -Math.PI / 2; somb.position.y = 0.03; g.add(somb);
  const gltf = await new T.GLTFLoader().loadAsync(new URL("img/solara-lite.glb", document.baseURI).href + Q);
  const root = gltf.scene; root.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; const m = o.material; if (m) { m.envMapIntensity = 0.9; if (m.transparent || (m.map && m.alphaTest === 0 && /hair|cabelo/i.test(m.name + o.name))) { m.transparent = false; m.alphaTest = 0.45; m.depthWrite = true; } m.side = T.DoubleSide; if ("metalness" in m) { m.metalness = 0; m.metalnessMap = null; m.roughness = Math.max(0.7, m.roughness || 0); m.roughnessMap = null; } m.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace("#include <dithering_fragment>", "#include <dithering_fragment>\n  gl_FragColor.a = 1.0;"); }; m.needsUpdate = true; } /* alfa 1 no canvas do mapa: sem manchas brancas (o canvas é composto com a página) */ } });
  g.add(root);
  const B = {}; root.traverse((o) => { if (o.isBone) B[o.name.replace(/^mixamorig[:_]?/, "").replace(/[^A-Za-z0-9]/g, "")] = o; });
  const rest = {}; for (const k in B) rest[k] = B[k].quaternion.clone();
  const _q = new T.Quaternion(), _q2 = new T.Quaternion(), X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1);
  function rot(name, axis, ang) { /* gira um osso por um eixo do espaço do modelo */
    const b = B[name]; if (!b || !ang) return; const par = b.parent; par.updateWorldMatrix(true, false);
    root.getWorldQuaternion(_q2); par.getWorldQuaternion(_q);
    const Rq = new T.Quaternion().setFromAxisAngle(axis, ang), Wq = _q2.clone().multiply(Rq).multiply(_q2.clone().invert());
    b.quaternion.premultiply(_q.clone().invert().multiply(Wq).multiply(_q));
  }
  let fase = 0, ult = 0, quer = null;
  const L = {
    ossos: Object.keys(B).length, tris: 0, visivel: true, frames: 0,
    pose(p, alt, h, vel, t) { quer = { p, alt, h, vel, t }; },
    layer: {
      id: "lara3d", type: "custom", renderingMode: "3d",
      onAdd(m, gl) { this.r = new T.WebGLRenderer({ canvas: m.getCanvas(), context: gl, antialias: true }); this.r.autoClear = false; this.r.outputColorSpace = T.SRGBColorSpace; },
      render(gl, args) {
        if (!quer || !L.visivel) return; const s = quer, dt = ult ? Math.min(0.1, (s.t - ult) / 1000) : 0.016; ult = s.t;
        /* caminhada: passo proporcional à velocidade (1,4 m/s ≈ 1,9 passos/s) */
        const v = Math.abs(s.vel), anda = Math.min(1, v / 1.2), corre = Math.min(1, Math.max(0, (v - 2) / 2.5));
        fase += dt * (v > 0.05 ? 3.2 + v * 2.1 : 0);
        for (const k in rest) B[k].quaternion.copy(rest[k]); root.updateMatrixWorld(true);
        const sw = Math.sin(fase), sw2 = Math.sin(fase * 2), amp = 0.55 * anda + 0.25 * corre;
        rot("LeftArm", Z, -1.1 + 0.05 * corre); rot("RightArm", Z, 1.1 - 0.05 * corre);
        rot("LeftArm", X, sw * amp * 0.7); rot("RightArm", X, -sw * amp * 0.7);
        rot("LeftForeArm", X, -0.15 - 0.5 * corre); rot("RightForeArm", X, -0.15 - 0.5 * corre);
        rot("LeftUpLeg", X, -sw * amp); rot("RightUpLeg", X, sw * amp);
        rot("LeftLeg", X, Math.max(0, -Math.cos(fase)) * amp * 1.3); rot("RightLeg", X, Math.max(0, Math.cos(fase)) * amp * 1.3);
        rot("Hips", Y, sw * 0.1 * anda); rot("Spine", X, -0.06 * corre - 0.02 * anda); rot("Spine1", Y, -sw * 0.08 * anda);
        root.position.y = Math.abs(sw2) * 0.035 * anda;
        if (v < 0.05) { const br = Math.sin(s.t / 1000 * 1.6); rot("Spine2", X, -0.015 * br); rot("Head", X, 0.04); }
        g.rotation.y = Math.PI - s.h * RAD;
        const mc = maplibregl.MercatorCoordinate.fromLngLat([s.p[1], s.p[0]], s.alt), k = mc.meterInMercatorCoordinateUnits();
        const mt = new T.Matrix4().makeTranslation(mc.x, mc.y, mc.z).scale(new T.Vector3(k, -k, k)).multiply(new T.Matrix4().makeRotationX(Math.PI / 2));
        const mm = (args && args.defaultProjectionData && args.defaultProjectionData.mainMatrix) || args;
        cam.projectionMatrix = new T.Matrix4().fromArray(mm).multiply(mt);
        this.r.resetState(); this.r.render(cena, cam); L.frames++;
      }
    }
  };
  root.traverse((o) => { if (o.isMesh && o.geometry.index) L.tris += o.geometry.index.count / 3; });
  return L;
}
