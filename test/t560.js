// t560: dirigível moderno e realista com o nome do jogo nos dois lados + convite do drift no celular.
// Confere: lazy-load depois de Jogar (não está no index.html), nome certo do jogo, movimento suave no céu,
// painéis com o nome legível e NÃO espelhado nos dois lados, gôndola/lemes/hélices, folga de prédios/pontes/estruturas
// e das argolas das corridas aéreas na volta inteira, convite do drift (CSS [hidden] e reposicionamento no celular), 0 erros JS.
// Uso: PORT=8971 node test/t560.js solara   |   PORT=8972 node test/t560.js neon     SHOTS=/pasta grava a captura desktop
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 8971;
const TAG = process.argv[2] || 'solara';
const SHOTS = process.env.SHOTS || '';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');

// ---------- estático
const s = rd('dirigivel560.js'), s483 = rd('t483.js'), sd = rd('drift558.js');
const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const [nm, code] of [['dirigivel560.js', s], ['drift558.js', sd]]) {
  ok(!/\.\s*(?:innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|document\.write\s*\(/.test(code), 'segurança: sem innerHTML/outerHTML/insertAdjacentHTML em ' + nm);
  ok(!/\beval\s*\(|new\s+Function\s*\(/.test(code), 'segurança: sem eval/new Function em ' + nm);
  ok(!/https?:\/\/(?!www\.w3\.org)/.test(code.replace(/^\s*\/\/.*$/gm, '')), 'segurança: sem URLs externas em ' + nm);
}
ok(!/PointLight|SpotLight/.test(s), 'desempenho: dirigível sem luzes dinâmicas');
ok(!/requestAnimationFrame/.test(s), 'desempenho: dirigível sem rAF próprio');
ok((s.match(/canvasTex\(/g) || []).length === 1, 'memória: dirigível usa 1 textura canvas (painel com o nome)');
ok(s483.includes("['dirigivel560', './dirigivel560.js', 'Dirigivel560']"), 'lazy-load: dirigivel560 registrado em src/t483.js');
ok(!/dirigivel560/.test(idx), 'lazy-load: dirigivel560 fora do index.html (0 KB inicial)');
ok(/rotation\.y = Math\.PI/.test(s), 'painéis: lado -Z girado 180° (texto não espelhado)');
ok(/_placeInviteCompact/.test(sd) && /#d558Invite\[hidden\]/.test(sd), 'drift: convite reposicionado no celular e CSS [hidden] presente');

(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 900000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage();
    await p.setViewport({ width: 1280, height: 720 });
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource|suno\.com|aguia-solar-som|ERR_/.test(m.text())) errs.push(m.text()); });
    const reqs = []; p.on('request', r => reqs.push(r.url()));
    await p.evaluateOnNewDocument(() => { try { localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); } catch (e) {} });
    await p.goto('http://127.0.0.1:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 });
    const title = await p.title();
    const neon = /neon/i.test(title);
    ok(neon === (TAG === 'neon'), 'título: ' + title);
    await p.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
    await sleep(1500);
    ok(!reqs.some(u => /dirigivel560\.js/.test(u)), 'lazy-load: dirigivel560.js não baixa antes de Jogar');
    await p.click('#play');
    await p.waitForFunction(() => { const n = window.MBD && window.MBD.nov && window.MBD.nov(); return !!(n && n.get('dirigivel560')); }, { timeout: 300000, polling: 300 });
    ok(reqs.some(u => /dirigivel560\.js/.test(u)), 'lazy-load: dirigivel560.js baixa depois de Jogar');
    await p.evaluate(() => { window.MBD.setHour(14); window.MBD.weather('limpo'); });
    await sleep(1000);

    const st0 = await p.evaluate(() => window.MBD.nov().get('dirigivel560').status());
    const want = neon ? 'NEON DISTRITO 2088' : 'SOLARA BAY';
    ok(st0.name === want, 'nome no dirigível: ' + st0.name + ' (esperado ' + want + ')');

    // estrutura
    const shape = await p.evaluate(() => {
      const D = window.MBD.nov().get('dirigivel560');
      const names = D.panels.map(m => m.name);
      return { panels: names, props: D.props.length, body: !!D.body, windows: !!D.windows, nav: !!D.nav, scale: D.ship.scale.x, inScene: !!D.root.parent };
    });
    ok(shape.panels.length === 2 && shape.props === 2 && shape.body && shape.windows && shape.nav && shape.inScene, 'modelo: casco+gôndola+lemes, janelas da gôndola, 2 hélices, luzes de navegação, 2 painéis ' + JSON.stringify(shape));

    // movimento suave: amostras a cada passo
    const mv = await p.evaluate(() => {
      const D = window.MBD.nov().get('dirigivel560');
      const pts = [];
      for (let i = 0; i < 120; i++) { window.MBD.sim(1, 1 / 20); const q = D.ship.position; pts.push([q.x, q.y, q.z]); }
      let maxStep = 0, minStep = 1e9, dy = 0;
      for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]); maxStep = Math.max(maxStep, d); minStep = Math.min(minStep, d); dy = Math.max(dy, Math.abs(pts[i][1] - pts[0][1])); }
      return { maxStep: +maxStep.toFixed(2), minStep: +minStep.toFixed(2), dy: +dy.toFixed(2), y: pts[0][1], moved: +Math.hypot(pts[119][0] - pts[0][0], pts[119][2] - pts[0][2]).toFixed(1) };
    });
    ok(mv.moved > 5 && mv.maxStep < 3 && mv.dy < 0.5, 'movimento: cruza o céu suavemente ' + JSON.stringify(mv));

    // painéis: orientação e leitura (não espelhado) dos dois lados
    const pan = await p.evaluate(async () => {
      const THREE = await import('three');
      const D = window.MBD.nov().get('dirigivel560');
      D.ship.updateMatrixWorld(true);
      const shipQ = new THREE.Quaternion(); D.ship.getWorldQuaternion(shipQ);
      const out = [];
      for (const m of D.panels) {
        const q = new THREE.Quaternion(); m.getWorldQuaternion(q);
        const n = new THREE.Vector3(0, 0, 1).applyQuaternion(q);           // normal da face
        const right = new THREE.Vector3(1, 0, 0).applyQuaternion(q);       // direção +U da textura
        const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
        const c = new THREE.Vector3(); m.getWorldPosition(c);
        // observador do lado de fora, olhando para o painel: direita do observador = viewDir x up = -n x up
        const viewerRight = new THREE.Vector3().crossVectors(n.clone().negate(), new THREE.Vector3(0, 1, 0)).normalize();
        const side = new THREE.Vector3(0, 0, 1).applyQuaternion(shipQ);    // +Z local do dirigível
        const outward = Math.sign(c.clone().sub(D.ship.position).dot(side)) === Math.sign(n.dot(side));
        out.push({ name: m.name, dotRight: +right.dot(viewerRight).toFixed(3), upY: +up.y.toFixed(3), outward, frontSide: m.material.side === THREE.FrontSide });
      }
      return out;
    });
    for (const q of pan) ok(q.dotRight > 0.95 && q.upY > 0.95 && q.outward && q.frontSide, 'painel ' + q.name + ': face para fora e texto não espelhado ' + JSON.stringify(q));
    ok(pan.length === 2, 'painéis nos dois lados');

    // folga: volta inteira contra argolas das corridas aéreas e estruturas altas
    const clr = await p.evaluate(async () => {
      const THREE = await import('three');
      const D = window.MBD.nov().get('dirigivel560');
      const S = D.ship.scale.x;
      for (const g of D.props) g.rotation.x = Math.PI; D.ship.updateMatrixWorld(true);
      const inv = D.ship.matrixWorld.clone().invert(); const loc = new THREE.Box3();
      D.ship.traverse(o => { if (!o.isMesh) return; o.geometry.computeBoundingBox(); loc.union(o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld))); });
      const halfL = Math.max(-loc.min.x, loc.max.x) * S, halfW = Math.max(-loc.min.z, loc.max.z) * S, under = loc.min.y * S, top = loc.max.y * S;
      const L = D.routeLen, N = Math.ceil(L / 5), RP = [];
      for (let i = 0; i < N; i++) { const u = i / N; const pt = D.curve.getPointAt(u), tg = D.curve.getTangentAt(u); const fl = Math.hypot(tg.x, tg.z) || 1; RP.push({ x: pt.x, y: pt.y, z: pt.z, ax: tg.x / fl, az: tg.z / fl }); }
      const hd = (r, x, z) => { const ex = x - r.x, ez = z - r.z, rx = -r.az, rz = r.ax; const cl = ex * r.ax + ez * r.az, cs = ex * rx + ez * rz; const f = Math.sqrt((cl / halfL) ** 2 + (cs / halfW) ** 2); const d = Math.hypot(cl, cs); return f < 1e-6 ? -Math.min(halfL, halfW) : d - d / f; };
      const sep = (r, o) => { const h = hd(r, o.x, o.z) - o.r; const yb = r.y + under, yt = r.y + top; const vt = o.y + o.r < yb ? yb - (o.y + o.r) : (o.y - o.r > yt ? o.y - o.r - yt : -1); return h > 0 ? (vt > 0 ? Math.hypot(h, vt) : h) : vt; };
      const rings = [];
      const A = await import('/src/avioes526.js'); for (const rc of A.AIR_RACES) for (const q of rc.rings) if (Array.isArray(q)) rings.push({ x: q[0], y: q[1], z: q[2], r: 13.3, n: 'anel:' + rc.id });
      try { const B = await import('/src/aerorace2088.js'); for (const rc of (B.AERO_RACES_2088 || [])) for (const q of (rc.waypoints || [])) rings.push({ x: q[0], y: q[1], z: q[2], r: (rc.ringRadius || 12) + 1, n: 'anelAero:' + rc.id }); } catch (e) {}
      try { const C = await import('/src/voadores559.js'); for (const rc of (C.FLYING_RACES_559 || [])) for (const q of rc.pts) rings.push({ x: q[0], y: q[1], z: q[2], r: (rc.r || 12) + 1, n: 'anelVoador:' + rc.id }); } catch (e) {}
      let ringMin = 1e9, ringWho = null;
      for (const o of rings) for (const r of RP) { const c = sep(r, o); if (c < ringMin) { ringMin = c; ringWho = [o.n, o.x, o.y, o.z]; } }
      // estruturas: amostras das caixas de colisão altas + vértices de malhas altas perto da rota
      const W = await import('/src/world.js');
      let stMin = 1e9, stWho = null;
      for (const bx of W.BOXES) { if (bx.boatOnly || bx.h < 6) continue; for (let y = Math.max(6, bx.y0 || 0); y <= bx.h; y += 4) for (let x = bx.x0; x <= bx.x1 + 0.01; x += 4) for (let z = bx.z0; z <= bx.z1 + 0.01; z += 4) { if (x > bx.x0 + 0.01 && x < bx.x1 - 0.01 && z > bx.z0 + 0.01 && z < bx.z1 - 0.01 && y < bx.h - 0.01) continue; for (const r of RP) { const c = sep(r, { x, y, z, r: 2.5 }); if (c < stMin) { stMin = c; stWho = ['box', +x.toFixed(0), +y.toFixed(1), +z.toFixed(0)]; } } } }
      const scene = D.root.parent; scene.updateMatrixWorld(true);
      const P = new THREE.Vector3(), m = new THREE.Matrix4();
      scene.traverse(o => {
        if (!(o.isMesh || o.isInstancedMesh)) return;
        let inD = false, q = o; while (q) { if (q === D.root) inD = true; q = q.parent; } if (inD) return;
        const nm = (o.name || (o.parent && o.parent.name) || o.type);
        if (/sky|cloud|star|funBalloons|funBaskets|funPlanes|ilhaGaivotas|Water|water|ocean/i.test(nm)) return;
        const g = o.geometry; const pos = g.attributes.position; if (!pos) return;
        const mats = []; if (o.isInstancedMesh) { for (let j = 0; j < o.count; j++) { o.getMatrixAt(j, m); mats.push(m.clone().premultiply(o.matrixWorld)); } } else mats.push(o.matrixWorld);
        for (const mm of mats) {
          if (!g.boundingBox) g.computeBoundingBox(); const wb = g.boundingBox.clone().applyMatrix4(mm);
          if (wb.max.y < 20) continue;
          let near = false; for (const r of RP) { if (wb.max.x > r.x - 120 && wb.min.x < r.x + 120 && wb.max.z > r.z - 120 && wb.min.z < r.z + 120) { near = true; break; } } if (!near) continue;
          const step = Math.max(1, Math.floor(pos.count / 4000));
          for (let i = 0; i < pos.count; i += step) { P.fromBufferAttribute(pos, i).applyMatrix4(mm); if (P.y < 20) continue; for (const r of RP) { const c = sep(r, { x: P.x, y: P.y, z: P.z, r: 1.5 }); if (c < stMin) { stMin = c; stWho = [nm, +P.x.toFixed(0), +P.y.toFixed(1), +P.z.toFixed(0)]; } } }
        }
      });
      return { rings: rings.length, ringMin: +ringMin.toFixed(1), ringWho, stMin: +stMin.toFixed(1), stWho, env: { halfL: +halfL.toFixed(1), halfW: +halfW.toFixed(1), under: +under.toFixed(1), top: +top.toFixed(1) }, y: RP[0].y };
    });
    console.log('folga', JSON.stringify(clr));
    ok(clr.rings > 0 && clr.ringMin > 10, 'folga das argolas das corridas aéreas: ' + clr.ringMin + ' m ' + JSON.stringify(clr.ringWho));
    ok(clr.stMin > 3, 'folga de prédios/pontes/estruturas: ' + clr.stMin + ' m ' + JSON.stringify(clr.stWho));

    // noite: painel acende
    const night = await p.evaluate(() => { window.MBD.setHour(23); for (let i = 0; i < 60; i++) window.MBD.sim(1, 1 / 10); return window.MBD.nov().get('dirigivel560').status(); });
    ok(night.emissive > 0.5, 'noite: painel iluminado (emissive ' + night.emissive + ', night ' + night.night + ')');
    await p.evaluate(() => { window.MBD.setHour(14); });

    // captura desktop: jogador na praia/orla olhando para o dirigível na perna próxima
    if (SHOTS) {
      fs.mkdirSync(SHOTS, { recursive: true });
      for (let w = 0; w < 900; w++) { const good = await p.evaluate(() => { const q = window.MBD.nov().get('dirigivel560').ship.position; return Math.abs(q.z + 20) < 30 && q.x < 1300; }); if (good) break; await p.evaluate(() => window.MBD.sim(10, 0.1)); }
      await p.evaluate(() => { const q = window.MBD.nov().get('dirigivel560').ship.position; const x = 420, z = 0; window.MBD.teleport(x, z, Math.atan2(q.x - x, q.z - z)); });
      await sleep(3000);
      for (let k = 0; k < 6; k++) { const n = await p.evaluate(() => { let c = 0; for (const bt of document.querySelectorAll('button')) { if (bt.offsetParent && /^\s*[×x✕]\s*$/.test(bt.textContent)) { bt.click(); c++; } } return c + document.querySelectorAll('.solNote').length; }); if (!n) break; await sleep(800); }
      await sleep(1500);
      const file = path.join(SHOTS, 'blimp-' + (neon ? 'neon' : 'solara') + '.png');
      await p.screenshot({ path: file });
      console.log('captura', file);
    }
    const ne = await p.evaluate(() => (window.MBD.nov().errs || []).slice());
    ok(!errs.length && !ne.length, 'sem erros JS: ' + JSON.stringify(errs.concat(ne)));
  } finally { await b.close(); }
  console.log(fails.length ? 'FAIL t560 ' + TAG + ' (' + fails.length + ')' : 'PASS t560 ' + TAG);
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.log('FAIL t560', e && e.stack || e); process.exit(1); });
