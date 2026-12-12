// t476: som da batida no poste, estabelecimentos da orla com interior e NPCs, fora de estrada da praia, personagens. Uso: PORT=8767 node test/t476.js W H tag
const puppeteer = require('puppeteer-core');
const PORT = process.env.PORT || 8765, KEY = process.env.KEYP || 'mbd', BASE = (process.env.BASE || `http://localhost:${PORT}/`).replace(/\/?$/, '/');
const [,, W = 1280, H = 720, out = 'd'] = process.argv; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const fail = []; const ck = (n, ok, info) => { console.log((ok ? 'ok   ' : 'FAIL ') + n + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 500) : '')); if (!ok) fail.push(n); };
  const mobile = Math.min(+W, +H) < 600;
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage(); await page.setViewport({ width: +W, height: +H, isMobile: mobile, hasTouch: mobile });
  const errs = []; page.on('console', m => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) errs.push(m.text()); }); page.on('pageerror', e => errs.push('PAGE: ' + e.message));
  await page.goto(BASE + '?q=medium', { waitUntil: 'load', timeout: 180000 });
  await page.evaluate((K) => localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })), KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 240000 });
  await page.evaluate(() => { MBD.home().data.intro = true; }); await page.click('#play'); await sleep(2000);
  const ev = (f, ...a) => page.evaluate(f, ...a);

  // 1) som da batida no poste: renderiza offline (sem alto-falante) e confere energia, pico, cauda metálica e escala com a velocidade
  const snd = await ev(async () => {
    const G = window.__G, A = G.audio; if (!A || !A.poleHit) return { has: false };
    const render = async (spd, kind) => { const sr = 22050, c = new OfflineAudioContext(1, sr * 2.2, sr); const o = Object.create(Object.getPrototypeOf(A)); o.ctx = c; o.bus = c.destination; o.ok = true; o.muted = false; o.vol = 0.8;
      const nb = c.createBuffer(1, sr * 2, sr); const nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; o.noiseBuf = nb; o.poleHit(spd, kind);
      const b = await c.startRendering(); const d = b.getChannelData(0); let peak = 0, nan = 0, e0 = 0, e1 = 0, e2 = 0; for (let i = 0; i < d.length; i++) { const v = d[i]; if (!isFinite(v)) { nan++; continue; } const a = Math.abs(v); if (a > peak) peak = a; const t = i / sr; if (t < 0.12) e0 += v * v; else if (t < 0.6) e1 += v * v; else e2 += v * v; }
      // centro espectral grosseiro (cruzamentos por zero) na janela de 0,15-0,5 s: o anel do tubo de aço fica nos agudos-médios
      let zc = 0; const a0 = Math.floor(0.15 * sr), a1 = Math.floor(0.5 * sr); for (let i = a0 + 1; i < a1; i++) if ((d[i] >= 0) !== (d[i - 1] >= 0)) zc++;
      return { peak: +peak.toFixed(3), nan, e0: +e0.toFixed(2), e1: +e1.toFixed(3), e2: +e2.toFixed(3), zcHz: Math.round(zc / 2 / 0.35) }; };
    return { has: true, fast: await render(22, 'poste'), slow: await render(4, 'poste'), sign: await render(14, 'sinal') };
  });
  ck('som do poste: existe poleHit (WebAudio procedural, sem arquivos)', snd.has, snd);
  ck('som do poste: sem NaN e sem estourar (pico < 1)', snd.has && snd.fast.nan === 0 && snd.fast.peak > 0.05 && snd.fast.peak < 1 && snd.sign.peak < 1, snd.fast);
  ck('som do poste: pancada inicial forte + anel metálico que continua (energia após 0,12 s) + queda do poste depois de 0,6 s', snd.has && snd.fast.e0 > 0 && snd.fast.e1 > snd.fast.e0 * 0.05 && snd.fast.e2 > 0, snd.fast);
  ck('som do poste: anel do tubo nos médios-agudos (cruzamentos > 150 Hz)', snd.has && snd.fast.zcHz > 150, { zc: snd.fast.zcHz });
  ck('som do poste: batida devagar é mais fraca que a rápida', snd.has && snd.slow.e0 + snd.slow.e1 < (snd.fast.e0 + snd.fast.e1) * 0.8, { slow: snd.slow.e0 + snd.slow.e1, fast: snd.fast.e0 + snd.fast.e1 });
  const brk = await ev(() => { const G = window.__G, A = G.audio, orig = A.poleHit; let called = null; A.poleHit = (sp, k) => { called = [+sp.toFixed(1), k]; };
    try { const B = G.breaks; let o = null; for (const r of [40, 120, 300]) { for (const q of B.near(G.player.x, G.player.z, r)) if (q.kind === 'poste' && !q.down) { o = q; break; } if (o) break; } if (!o) return { pole: false };
      const v = G.vehicles.find(c => !c.spec.air && !c.spec.boat); const vx = v.x, vz = v.z; v.x = o.x; v.z = o.z - 2; v.vx = 0; v.vz = 12; B.breakPole(o, v, 12); v.x = vx; v.z = vz; v.vx = v.vz = 0; return { pole: true, called }; } catch (e) { return { err: String(e), called }; } finally { A.poleHit = orig; } });
  ck('poste quebrado chama poleHit (breakables)', brk.src || brk.called, brk);

  // 2) estabelecimentos da orla
  const es = await ev(() => { const G = window.__G, E = G.estabs; if (!E) return { has: false }; return { has: true, n: E.shops.length, names: E.shops.map(s => s.name), kinds: E.shops.map(s => s.kind) }; });
  ck('orla: 4 estabelecimentos (café, lanchonete, surf shop, sorveteria) com nomes originais', es.has && es.n >= 4 && ['cafe', 'lanche', 'surf', 'sorvete'].every(k => es.kinds.includes(k)), es);
  const far = await ev(() => { const G = window.__G; MBD.teleport(0, -500, 0); MBD.sim(10, 1 / 30); return G.estabs.shops.map(s => !!s.built); });
  ck('orla: longe, interiores não montados (memória)', far.every(b => !b), far);
  const en = await ev(async () => {
    const G = window.__G, E = G.estabs, s = E.shops[1]; MBD.teleport(300, s.door, -Math.PI / 2); MBD.sim(15, 1 / 30); const built = !!s.built; const p = G.player;
    MBD.teleport(E.doorOut(s).x, s.door, -Math.PI / 2); MBD.sim(5, 1 / 30); const near = E.near && E.near.id; const card = document.getElementById('estabCard'); const cardIn = card && !card.hidden ? card.innerText : null;
    E.enter(s); MBD.sim(20, 1 / 30); const here = E.here && E.here.id; const inside = p.x < 289 && p.x > 265;
    const npcs = s.npcs ? s.npcs.length : 0, staff = s.npcs ? s.npcs.filter(n => n.staff).length : 0, sit = s.npcs ? s.npcs.filter(n => n.mode === 'sit').length : 0;
    const rect = card && !card.hidden ? card.getBoundingClientRect() : null; const cardTxt = card && !card.hidden ? card.innerText : null;
    // não pode cobrir os botões do topo nem o minimapa
    const bad = []; if (rect) for (const sel of ['#topbar', '.topbar', '#minimap', '#mm']) { const el = document.querySelector(sel); if (!el || el.offsetParent === null) continue; const r = el.getBoundingClientRect(); if (r.width && rect.left < r.right - 2 && rect.right > r.left + 2 && rect.top < r.bottom - 2 && rect.bottom > r.top + 2) bad.push(sel); }
    const W = G.moedas; /* t490: cardápio em moedas */ const m0 = W ? W.count : MBD.state.money; if (W) W.st.c = Math.max(W.st.c, 60); else G.addMoney(50); const m1 = W ? W.count : MBD.state.money; E.order(s); MBD.sim(3, 1 / 30); const m2 = W ? W.count : MBD.state.money; const price = s.menu[0][1];
    E.exit(s); MBD.sim(10, 1 / 30); const outside = p.x > 289; const here2 = E.here;
    MBD.teleport(0, -500, 0); MBD.sim(20, 1 / 30); const dropped = !s.built;
    return { built, near, cardIn, here, inside, npcs, staff, sit, cardTxt, rect: rect && [Math.round(rect.left), Math.round(rect.top), Math.round(rect.width), Math.round(rect.height), innerWidth, innerHeight], bad, paid: m1 - m2, price, outside, here2: !!here2, dropped, m0 };
  });
  ck('orla: chegando perto, interior é montado', en.built, en);
  ck('orla: na porta aparece o card com “Entrar”', !!en.near && /Entrar/.test(en.cardIn || ''), { near: en.near, card: en.cardIn });
  ck('orla: entrar põe o jogador dentro e mostra Pedir/Sair', en.here === 'lanche' && en.inside && /Sair/.test(en.cardTxt || '') && /[\$🪙]/u.test(en.cardTxt || ''), { here: en.here, card: en.cardTxt });
  ck('orla: NPCs — 2 atendentes atrás do balcão, clientes sentados', en.staff === 2 && en.sit >= 3 && en.npcs >= 6, { npcs: en.npcs, staff: en.staff, sit: en.sit });
  ck('orla: pedir cobra o preço do cardápio', en.paid === en.price, { paid: en.paid, price: en.price });
  ck('orla: card no alto, sem cobrir topo/minimapa e dentro da tela', en.rect && en.rect[1] < en.rect[5] * 0.35 && en.rect[0] >= 0 && en.rect[0] + en.rect[2] <= en.rect[4] && en.bad.length === 0, { rect: en.rect, bad: en.bad });
  ck('orla: sair volta para a calçada; longe, interior é descartado', en.outside && !en.here2 && en.dropped, en);
  const lines = await ev(() => { const S = window.__G.estabs.shops; return S.flatMap(s => (s.hi || []).concat(s.thanks || [])).concat(window.__G.estabs.constructor.name ? [] : []); });
  const badW = /(burro|idiota|imbecil|otári|gostos|delícia|safad|matar|arma|tiro|sangue|morr)/i;
  ck('orla: falas respeitosas (sem duplo sentido/violência)', lines.every(l => !badW.test(l)), lines.slice(0, 6));

  // 3) fora de estrada da praia
  const off = await ev(() => { const G = window.__G, O = G.offroad; if (!O) return { has: false }; const all = O.parked.concat(O.cruisers);
    return { has: true, parked: O.parked.length, cruisers: O.cruisers.length, types: all.map(v => v.type), wheelD: all.map(v => +(v.spec.wr * 2).toFixed(2)), names: all.map(v => v.spec.name), onSand: all.every(v => v.x > 324 && v.x < 390) }; });
  ck('praia: jipes e picapes elevadas — 4 estacionados + 2 passeando, na areia', off.has && off.parked >= 3 && off.cruisers >= 2 && off.types.includes('jipe') && off.types.includes('trilha') && off.onSand, off);
  ck('praia: rodas de ~1 m de diâmetro', off.has && off.wheelD.every(d => d >= 0.95 && d <= 1.15), off.wheelD);
  ck('praia: nomes originais (sem marcas)', off.has && off.names.every(n => !/(jeep|wrangler|ford|raptor|toyota|hilux|chevrolet|silverado|ram |land rover|defender|bronco)/i.test(n)), off.names);
  const kit = await ev(() => { const v = window.__G.offroad.parked[0]; let n = 0, head = 0, h = 0; const box = new (v.root.position.constructor)(); v.root.updateMatrixWorld(true); v.body.traverse(o => { if (o.isMesh) { n++; o.geometry.computeBoundingBox(); const top = o.geometry.boundingBox.max.y; if (top > h) h = top; } }); return { meshes: n, height: +h.toFixed(2), bump: v.spec.wr }; });
  ck('praia: kit elevado (altura total > 2,3 m, várias peças: chassi, molas, barra de LED, snorkel)', kit.height > 2.3 && kit.meshes >= 14, kit);
  const cr = await ev(() => { const G = window.__G, O = G.offroad, v = O.cruisers[0]; MBD.teleport(355, v.z - 40, 0); MBD.sim(5, 1 / 30); const s0 = v.s, x0 = v.x, z0 = v.z; MBD.sim(90, 1 / 30); const moved = Math.hypot(v.x - x0, v.z - z0);
    // jogador parado na frente: o passeio para antes
    const fx = Math.sin(v.h), fz = Math.cos(v.h); MBD.teleport(v.x + fx * 7, v.z + fz * 7, 0); MBD.sim(60, 1 / 30); const gap = Math.hypot(v.x - G.player.x, v.z - G.player.z); const spd = v.spd;
    MBD.teleport(355, v.z - 40, 0); MBD.sim(60, 1 / 30); return { moved: +moved.toFixed(1), gap: +gap.toFixed(1), spd: +spd.toFixed(2), resumed: v.spd > 1, y: +v.y.toFixed(2) }; });
  ck('praia: passeio anda devagar na areia (~4 m/s)', cr.moved > 6 && cr.moved < 20, cr);
  ck('praia: passeio para quando alguém está na frente (sem atropelar)', cr.gap > 3 && cr.spd < 0.3 && cr.resumed, cr);
  const drv = await ev(() => { const G = window.__G, O = G.offroad, v = O.parked[1]; const p = G.player; MBD.teleport(v.x + 2.2, v.z - 0.5, 0); MBD.sim(3, 1 / 30); MBD.enterCar(v); MBD.sim(5, 1 / 30); const inV = p.vehicle === v;
    const d = MBD.drive(); const orig = d.input.bind(d); d.input = () => { const o = orig(); o.x = 0; o.y = 1; return o; }; MBD.input.stick = [0, 1]; const x0 = v.x, z0 = v.z; MBD.sim(150, 1 / 30); d.input = orig; MBD.input.stick = null; const dist = Math.hypot(v.x - x0, v.z - z0); const onSand = v.x > 324;
    const r = { inV, dist: +dist.toFixed(1), x: +v.x.toFixed(1), onSand, top: +(v.speed * 3.6).toFixed(0) }; MBD.leaveCar && MBD.leaveCar(true); MBD.sim(5, 1 / 30); return r; });
  ck('praia: dá para entrar e dirigir o jipe/picape na areia', drv.inV && drv.dist > 25 && drv.onSand, drv);

  // 4) personagens mais realistas (figurantes): rosto, pescoço, mãos, proporções e variedade de postura/andar, sem aumentar draw calls
  const ch = await ev(async () => { const P = await import(new URL('src/people.js', location.href).href); const G = P.partGeos(); const W = window.__G; const cnt = g => g.attributes.position.count;
    const dark = (() => { const c = G.head.attributes.color; let n = 0; for (let i = 0; i < c.count; i++) if (c.getX(i) < 0.3) n++; return n; })();
    const bb = k => { G[k].computeBoundingBox(); const b = G[k].boundingBox; return [+b.min.y.toFixed(3), +b.max.y.toFixed(3), +(b.max.x - b.min.x).toFixed(3)]; };
    const legW = (y) => { const p = G.leg.attributes.position; let m = 0; for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i) - y) < 0.05) m = Math.max(m, Math.abs(p.getX(i))); return +m.toFixed(3); };
    const idle = [0.1, 0.5, 0.9].map(st => +P.poseFor('idle', 3, 0, 0, st).armL.toFixed(2)); const walk = [0.1, 0.9].map(st => +Math.abs(P.poseFor('walk', 1.2, 0.55, 0, st).armL).toFixed(2));
    const C = W.crowd, B = W.beach; const mats = [C && C.torso.material.vertexColors, B && B.torso.material.vertexColors];
    const parts = C ? [C.torso, C.head, C.hair, C.legs, C.arms].every(m => m.geometry.attributes.color && m.material === C.torso.material) : false;
    const nan = ['leg', 'arm', 'torso', 'head', 'hair'].some(k => { const a = G[k].attributes.position.array; for (let i = 0; i < a.length; i++) if (!isFinite(a[i])) return true; return false; });
    return { headV: cnt(G.head), dark, head: bb('head'), arm: bb('arm'), thigh: legW(-0.1), ankle: legW(-0.8), idle, walk, mats, parts, nan, colors: ['leg', 'arm', 'torso', 'head', 'hair'].every(k => !!G[k].attributes.color) }; });
  ck('personagens: rosto (olhos/sobrancelhas escuros), pescoço e orelhas na malha da cabeça', ch.dark > 20 && ch.headV > 400 && ch.head[0] < 1.47 && ch.colors && !ch.nan, ch);
  ck('personagens: proporções — coxa mais grossa que o tornozelo, mão no fim do braço', ch.thigh > ch.ankle * 1.3 && ch.arm[0] < -0.63, { thigh: ch.thigh, ankle: ch.ankle, arm: ch.arm });
  ck('personagens: posturas paradas variadas e ritmo de braço individual ao andar', new Set(ch.idle).size === 3 && ch.walk[1] > ch.walk[0] * 1.2, { idle: ch.idle, walk: ch.walk });
  ck('personagens: multidão e praia usam cor de vértice (rosto/sombreado) no mesmo material — sem draw calls extras', ch.mats.every(Boolean) && ch.parts, { mats: ch.mats, parts: ch.parts });
  ck('sem erros no console', errs.length === 0, errs.slice(0, 4));
  await page.screenshot({ path: `/tmp/t476-${out}.png` });
  await browser.close();
  console.log(fail.length ? `RESULT FAIL (${fail.length}) ${fail.join(' | ')}` : 'RESULT ALL PASS');
  process.exit(fail.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
