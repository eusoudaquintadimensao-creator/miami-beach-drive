// t586: Ilha Off-Road — ponte (vão central de 150 m) saindo da rua sem saída ao lado da Arena do Big Truck até a ilha de 3 km,
// 30 corridas de motocross e 50 de rally (6 corredores), moto alta com manobras aéreas, lama, poças, morros, objetos quebráveis/coletáveis,
// árvores, lagoas, pássaros, jacarés, torcida, IA da Solara, orçamento e segurança estática.
// Uso: PORT=8971 node test/t586.js solara   |   PORT=8972 node test/t586.js neon
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 8971;
const TAG = process.argv[2] || 'solara';
const OUT = process.env.OUT || '/workspace/acdm77';
const ONLY = process.env.VP || '';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = []; let oks = 0; const summary = {};
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (c) oks++; else fails.push(m); };
const J = (o) => JSON.stringify(o);
const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');

// ---------------- auditoria estática
const s = rd('ilhaoffroad586.js'), s483 = rd('t483.js'), kb = rd('solara582kb.js');
const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const code = s.replace(/^\s*\/\/.*$/gm, '');
ok(!/\.\s*(?:innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|document\.write\s*\(/.test(code), 'segurança: sem innerHTML/outerHTML/insertAdjacentHTML/document.write');
ok(!/\beval\s*\(|new\s+Function\s*\(|setTimeout\s*\(\s*['"]/.test(code), 'segurança: sem eval/new Function/setTimeout com texto');
ok(!/https?:\/\//.test(code), 'segurança: sem URLs externas');
ok(!/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|import\s*\(/.test(code), 'segurança: sem chamadas de rede nem import dinâmico');
ok(!/localStorage|sessionStorage|document\.cookie|indexedDB/.test(code), 'segurança: não mexe direto no armazenamento (usa G.save do jogo)');
ok(!/PointLight|SpotLight|requestAnimationFrame|new Worker/.test(code), 'desempenho: sem luzes dinâmicas, sem rAF/worker próprio');
ok((code.match(/InstancedMesh/g) || []).length >= 15, 'desempenho: InstancedMesh em vegetação, animais, objetos, torcida, postes, cabos (' + (code.match(/InstancedMesh/g) || []).length + ')');
const bad = /\b(porra|merda|caralho|bosta|cacete|puta|viado|foda|idiota|burro|otario)\b/i;
const brands = /\b(honda|yamaha|ktm|kawasaki|suzuki|husqvarna|red ?bull|monster energy|subaru|mitsubishi|toyota|ford|volkswagen|citro[eë]n|peugeot|hyundai|skoda|wrc|dakar|fox racing|nike|adidas|gta|forza|need for speed|dirt rally|mxgp|supercross)\b/i;
ok(!bad.test(s) && !bad.test(kb), 'conteúdo: sem palavrões (módulo + base da IA)');
ok(!brands.test(s) && !brands.test(kb.slice(kb.indexOf('t586'))), 'conteúdo: sem marcas/franquias (módulo + tópicos novos da IA)');
ok(s483.includes("['ilhaoffroad586', './ilhaoffroad586.js', 'IlhaOffroad586']"), 'lazy-load: ilhaoffroad586 registrado em src/t483.js');
ok(!/ilhaoffroad586/.test(idx) && !/ilhaoffroad586/.test(rd('main.js')), 'lazy-load: fora do index.html e do main.js (0 KB inicial)');
ok(['ilha-offroad', 'motocross', 'manobras-motocross', 'rally', 'lama-pocas', 'animais-ilha', 'objetos-ilha'].every(id => kb.includes("id: '" + id + "'")), 'IA: 7 tópicos novos na base da Solara');
if (TAG === 'solara') {
  ok(!fs.existsSync(path.join(root, 'src', 'voadores559.js')), 'Solara Bay: src/voadores559.js não existe');
  ok(!/voador/i.test(s) && !kb.slice(kb.indexOf('t586'), kb.indexOf("id: 'agradecimento'")).split('\n').some(l => /voador/i.test(l)), 'Solara Bay: nada de carro voador no módulo e nos tópicos novos');
}

const ALLV = [[1280, 720, false, 'desktop'], [412, 915, true, 'android'], [390, 844, true, 'iphone']];
const VPS = ALLV.filter(v => !ONLY || ONLY.split(',').includes(v[3]));
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 900000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
  const page = await b.newPage();
  const errs = []; let reqs = [], playing = false;
  page.on('request', r => { if (/ilhaoffroad586\.js/.test(r.url())) reqs.push(playing ? 'depois' : 'antes'); });
  page.on('pageerror', e => { errs.push(e.message); console.log('PAGEERR', e.message); });
  page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource|ERR_/.test(m.text())) { errs.push(m.text()); console.log('CONSOLE', m.text()); } });
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); } catch (e) {} });
  const ev = (f, ...a) => page.evaluate(f, ...a);

  for (const [w, h, mob, name] of VPS) {
    const L = TAG + ' ' + name + ' ' + w + 'x' + h; reqs = []; playing = false; const e0 = errs.length;
    await page.setViewport({ width: w, height: h, isMobile: mob, hasTouch: mob, deviceScaleFactor: 1 });
    await page.goto('http://127.0.0.1:' + PORT + '/?q=' + (mob ? 'low' : 'medium'), { waitUntil: 'load', timeout: 240000 });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 400000 });
    await sleep(2000);
    const perfRes = await ev(() => performance.getEntriesByType('resource').filter(e => /ilhaoffroad586/.test(e.name)).length);
    ok(reqs.filter(x => x === 'antes').length === 0 && perfRes === 0, L + ' 0 pedidos de ilhaoffroad586.js antes de Jogar (0 KB inicial)');
    playing = true;
    await ev(() => { MBD.home().data.intro = true; });
    await page.click('#play');
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("ilhaoffroad586")', { timeout: 400000 });
    await sleep(1500);
    ok(reqs.includes('depois'), L + ' ilhaoffroad586.js carregado só depois de Jogar');

    // ---------- estrutura, ponte, ilha, rotas
    const A = await ev(() => { const I = MBD.nov().get('ilhaoffroad586'); const t0 = performance.now(); I.buildAll(); const ms = performance.now() - t0; const ins = I.inspect(), val = I.validate();
      const veg = {}; for (const k in I.veg || {}) veg[k] = I.veg[k].count; let trees = 0; for (const L of I.treeGrid.values()) trees += L.length;
      return { ms: Math.round(ms), ins, val, veg, trees, deckAt: [430, 900, 1875, 1950, 2025, 3100].map(z => +I.surf(-850, z, true).y.toFixed(1)) }; });
    const B = A.ins.bridge;
    console.log(L + ' ponte ' + J(B));
    ok(B.distStart < 30 && B.distArena < 160, L + ' ponte começa na rua sem saída (' + B.distStart.toFixed(1) + ' m) ao lado da Arena do Big Truck (' + B.distArena.toFixed(0) + ' m)');
    ok(B.span === 150 && B.cables >= 60 && B.piers >= 20, L + ' ponte estaiada: vão central ' + B.span + ' m, ' + B.cables + ' cabos, ' + B.piers + ' pilares, largura ' + B.width + ' m');
    ok(B.end[1] >= A.ins.island.z0 && B.width >= 14, L + ' ponte chega à ilha (fim z=' + B.end[1] + ', ilha começa em z=' + A.ins.island.z0 + ')');
    ok(A.ins.island.w >= 2900 && A.ins.island.h >= 2900, L + ' ilha ~3 km: ' + A.ins.island.w + ' x ' + A.ins.island.h + ' m, ' + A.ins.island.edges + ' estradas, ' + A.ins.island.hills + ' morros (até ' + A.ins.island.maxH + ' m)');
    ok(A.val.mx.n === 30 && A.val.mx.unique === 30 && A.val.mx.names === 30 && !A.val.mx.bad.length, L + ' 30 motocross únicas e válidas ' + J(A.val.mx));
    ok(A.val.ra.n === 50 && A.val.ra.unique === 50 && A.val.ra.names === 50 && !A.val.ra.bad.length, L + ' 50 rally únicas e válidas ' + J(A.val.ra));
    ok(A.ins.bikeH >= 1.35 && A.ins.bikeH > A.ins.stockBikeH * 1.2, L + ' moto de motocross alta: ' + A.ins.bikeH + ' m (moto comum ' + A.ins.stockBikeH + ' m) · ' + A.ins.bikeSpec);
    ok(/Rally/.test(A.ins.rallySpec), L + ' carro de rally dedicado: ' + A.ins.rallySpec);
    ok(A.ins.tricks.length === 5 && A.ins.trickKeys.length === 5, L + ' 5 manobras: ' + A.ins.tricks.join(', '));
    ok(A.ins.jumps >= 30 && A.ins.whoops >= 30 && A.ins.muds >= 20 && A.ins.puddles >= 60, L + ' rampas ' + A.ins.jumps + ', ondulações ' + A.ins.whoops + ', lamaçais ' + A.ins.muds + ', poças ' + A.ins.puddles);
    const bk = A.ins.breakables; ok(['crate', 'sign', 'cone', 'barrel', 'token', 'trophy'].every(k => bk[k] > 0), L + ' quebráveis/coletáveis ' + J(bk));
    const an = A.ins.animals; ok(an.croc > 0 && an.heron > 0 && an.capi > 0 && A.ins.birds > 0, L + ' animais ' + J(an) + ' + ' + A.ins.birds + ' pássaros');
    ok(A.trees >= 300 && A.ins.island.lagoons >= 5, L + ' vegetação ' + J(A.veg) + ' (' + A.trees + ' árvores com colisão) e ' + A.ins.island.lagoons + ' lagoas');
    ok(A.ins.stands >= 6 && A.ins.spectators >= 150, L + ' torcida: ' + A.ins.stands + ' arquibancadas, ' + A.ins.spectators + ' espectadores');

    // ---------- corridas completas (física real + rivais): todas as 80 no desktop, amostra no celular
    const sims = await ev((all) => { const I = MBD.nov().get('ilhaoffroad586'); const out = []; const ids = all ? [...Array(30).keys()].map(i => ['mx', i]).concat([...Array(50).keys()].map(i => ['ra', i])) : [['mx', 0], ['mx', 13], ['mx', 29], ['ra', 0], ['ra', 24], ['ra', 49]];
      for (const [k, i] of ids) { const r = I.simRace(k, i); out.push(r); } return out; }, !mob);
    const badS = sims.filter(r => !(r.finished && r.cpi === r.cps && r.reward > 0 && r.money >= r.reward && r.aiMoved));
    const mxs = sims.filter(r => /^mx/.test(r.id)), ras = sims.filter(r => /^ra/.test(r.id));
    ok(badS.length === 0, L + ' ' + sims.length + ' corridas completas: largada, checkpoints, chegada e prêmio ' + (badS.length ? J(badS.slice(0, 4)) : ''));
    ok(mxs.some(r => r.kinds.mud) && mxs.some(r => r.kinds.water) && ras.every(r => (r.kinds.mud || 0) + (r.kinds.water || 0) > 0), L + ' traçados passam por lama e poças');
    ok(sims.every(r => r.climb >= 8), L + ' morros: desnível por corrida ' + Math.min(...sims.map(r => r.climb)) + '..' + Math.max(...sims.map(r => r.climb)) + ' m');
    const tt = sims.map(r => r.t); summary[name] = { corridas: sims.length, tempo: Math.min(...tt).toFixed(0) + '..' + Math.max(...tt).toFixed(0) + ' s' };

    // ---------- corrida ao vivo de motocross com 6 corredores
    const M = await ev(() => { const I = MBD.nov().get('ilhaoffroad586'), G = MBD.nov().get('re513').G; I.startRace('mx', 4); const R = I.race;
      const sc = R.ai.every(a => a.v && a.v.root && a.v.root.parent === G.scene && a.v.riderMesh); MBD.sim(40, 1 / 30); const ph0 = R.phase;
      I.auto = { mode: 'race', R, v: 34, nitro: true }; MBD.sim(110, 1 / 30); const s0 = R.ai.map(a => a.s); MBD.sim(240, 1 / 30);
      const hud = document.getElementById('ofr586Hud'); const res = { racers: 1 + R.ai.length, inScene: sc, ph0, phase: R.phase, cpi: R.cpi, cps: R.cps.length, prog: Math.round(R.prog || 0), aiAdv: R.ai.map((a, i) => Math.round(a.s - s0[i])), stands: I.raceStands, gates: I.gateBar.count, blocks: I.block.count,
        hud: hud && getComputedStyle(hud).display !== 'none' ? hud.textContent : '', zone: I.zone, veh: G.player.vehicle && G.player.vehicle.ofr586, jumps: I.stats.jumps };
      I.auto = null; return res; });
    console.log(L + ' MX ao vivo ' + J(M));
    ok(M.racers === 6 && M.inScene, L + ' motocross ao vivo com ' + M.racers + ' corredores (5 rivais com piloto 3D)');
    ok(M.ph0 === 'count' && M.phase === 'run' && M.cpi >= 1 && M.prog > 200 && M.aiAdv.every(d => d > 200), L + ' contagem → corrida: CP ' + M.cpi + '/' + M.cps + ', rivais avançaram ' + J(M.aiAdv));
    ok(M.stands >= 2 && M.gates > 0 && M.hud.length > 10, L + ' torcida em ' + M.stands + ' arquibancadas, ' + M.gates + ' portões, HUD: ' + M.hud.slice(0, 80));

    // ---------- UI: botão rápido e botões de manobra sem cobrir os existentes
    const U = await ev(() => { const own = ['ofr586Btn', 'ofr586Tricks', 'ofr586Hud', 'ofr586Menu']; const ownEl = own.map(i => document.getElementById(i));
      const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 3 && r.height > 3 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0; };
      const others = [...document.querySelectorAll('button, [role=button], .btn')].filter(e => !ownEl.some(o => o && o.contains(e)) && vis(e)).map(e => [e.id || e.className, e.getBoundingClientRect()]);
      const hit = (el) => { const out = []; for (const c of [...el.querySelectorAll('button')].concat(el.tagName === 'BUTTON' ? [el] : [])) { if (!vis(c)) continue; const r = c.getBoundingClientRect(); for (const [n, o] of others) if (r.left < o.right && r.right > o.left && r.top < o.bottom && r.bottom > o.top) out.push(n); } return out; };
      const q = document.getElementById('ofr586Btn'), tr = document.getElementById('ofr586Tricks');
      return { qVis: vis(q), trVis: vis(tr), qHit: hit(q), trHit: hit(tr), qR: q.getBoundingClientRect().toJSON(), trR: tr.getBoundingClientRect().toJSON() }; });
    ok(U.qVis && U.qHit.length === 0, L + ' botão 🏁 visível sem cobrir botões ' + J([U.qR.x, U.qR.y]) + ' ' + J(U.qHit));
    ok(U.trVis && U.trHit.length === 0, L + ' 5 botões de manobra visíveis sem cobrir botões ' + J([U.trR.x, U.trR.y, U.trR.width]) + ' ' + J(U.trHit));
    if (mob) await page.tap('#ofr586Btn'); else await page.click('#ofr586Btn');
    await sleep(300);
    const Mn = await ev(() => { const P = document.getElementById('ofr586Menu'); const n1 = P.querySelectorAll('.ls button').length; const tabs = P.querySelectorAll('.tabs button'); tabs[1].click(); const n2 = P.querySelectorAll('.ls button').length; const r = P.getBoundingClientRect(); const inV = r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; P.querySelector('.x').click(); return { n1, n2, inV, closed: getComputedStyle(P).display === 'none' }; });
    ok(Mn.n1 === 30 && Mn.n2 === 50 && Mn.inV && Mn.closed, L + ' seletor: ' + Mn.n1 + ' motocross + ' + Mn.n2 + ' rally, cabe na tela, fecha');
    await ev(() => MBD.nov().get('ilhaoffroad586').stopRace(false));

    // ---------- saltos e manobras aéreas (pouso validado)
    const T = await ev(() => { const I = MBD.nov().get('ilhaoffroad586'), G = MBD.nov().get('re513').G; const out = {};
      for (const id of ['backflip', 'superman', 'whip', 'heel', 'nohander']) { I.setupJump('mx'); const v = G.player.vehicle; let n = 0; while (!v._air && n++ < 400) MBD.sim(1, 1 / 30); const air0 = v._air; const okBefore = I.stats.tricksOk[id] || 0, f0 = I.stats.tricksFail, p0 = I.pts;
        I._trickReq = id; MBD.sim(4, 1 / 30); const mid = { rx: +v.body.rotation.x.toFixed(2), rz: +v.body.rotation.z.toFixed(2), hy: +G.hero.g.position.y.toFixed(2), hrx: +G.hero.g.rotation.x.toFixed(2), tr: I.trick && I.trick.id };
        n = 0; while (v._air && n++ < 400) MBD.sim(1, 1 / 30); out[id] = { air0, mid, ok: (I.stats.tricksOk[id] || 0) - okBefore, fail: I.stats.tricksFail - f0, pts: I.pts - p0, airMax: +(v.airMax || 0).toFixed(1), airT: +(v.airT || 0).toFixed(2) }; I.auto = null; }
      // pouso sem terminar = queda
      I.setupJump('mx'); const v = G.player.vehicle; let n = 0; while (!v._air && n++ < 400) MBD.sim(1, 1 / 30); let k = 0; while (v._air && k++ < 400) { MBD.sim(1, 1 / 30); if (v.y - I.surfY(v.x, v.z) < 1.2 && v.vy586 < 0 && !I.trick) { I._trickReq = 'backflip'; MBD.sim(1, 1 / 30); } } out.crash = { fail: I.stats.tricksFail, stun: I._stunT > 0 }; I.auto = null; I._stunT = 0;
      return out; });
    console.log(L + ' manobras ' + J(T));
    for (const id of ['backflip', 'superman', 'whip', 'heel', 'nohander']) { const r = T[id]; ok(r.air0 && r.mid.tr === id && r.ok === 1 && r.pts > 0, L + ' manobra ' + id + ': no ar ' + r.airT + ' s / ' + r.airMax + ' m, animação ' + J(r.mid) + ', pouso validado +' + r.pts + ' pts'); }
    ok(T.backflip.mid.rx < -0.3, L + ' backflip gira a moto inteira (rot.x ' + T.backflip.mid.rx + ')');
    ok(T.crash.fail >= 1, L + ' manobra incompleta no pouso derruba a moto (quedas ' + T.crash.fail + ')');

    // ---------- poças (respingo + aquaplanagem), lama (respingo + arrasto), quebráveis
    const W = await ev(() => { const I = MBD.nov().get('ilhaoffroad586'), G = MBD.nov().get('re513').G; const v = I._playerVeh('ra'); if (G.player.vehicle !== v) { if (G.player.vehicle) G.leaveCar(true); v.parked = false; G.enterCar(v); }
      const go = (e, s, spd) => { const [x, z, tx, tz] = I.edgeAt(I.edges[e], s); I.deck = false; I.zone = 'ilha'; I._place(v, x, z, Math.atan2(tx, tz)); v.vx = tx * spd; v.vz = tz * spd; v.vf = spd; I.auto = { mode: 'edge', e, s0: s, dir: 1, v: spd }; };
      const P = I.puddles.slice().sort((a, b) => b.r - a.r)[0]; const sp0 = I.stats.splashes, aq0 = I.stats.aqua; go(P.e, Math.max(2, P.s - 20), 32); let minG = 9; const pp0 = I.pp.filter(p => p.life > 0).length;
      for (let i = 0; i < 40; i++) { MBD.sim(1, 1 / 30); if (v._aqua) minG = 0; } const parts = I.pp.filter(p => p.life > 0).length;
      const Md = I.muds.slice().sort((a, b) => (b.b - b.a) - (a.b - a.a))[0]; const ms0 = I.stats.mudSprays; go(Md.e, Md.a + 4, 26); I.auto.v = 44; MBD.sim(24, 1 / 30); const vMud = v.speed, kMud = v._kind;
      const Dd = I.edges.find(e => !e.f.mud && !e.f.puddles.length && !e.f.jump && !e.f.whoop) || I.edges[0]; go(Dd.id, 30, 26); I.auto.v = 44; MBD.sim(24, 1 / 30); const vDirt = v.speed;
      I.auto = null;
      const pick = (t) => I.brk.find(o => o.alive && o.type === t); const res = {}; for (const t of ['crate', 'sign', 'cone', 'barrel', 'token', 'trophy']) { const o = pick(t); const p0 = I.pts, b0 = I.stats.breaks + I.stats.collects; I._checkBreak(o.x, o.z, o.y, 18, true); res[t] = { pts: I.pts - p0, hit: I.stats.breaks + I.stats.collects - b0, gone: !o.alive }; }
      return { splashes: I.stats.splashes - sp0, aqua: +(I.stats.aqua - aq0).toFixed(2), aquaHit: minG === 0, parts: parts - pp0, mudSprays: I.stats.mudSprays - ms0, kMud, vMud: +vMud.toFixed(1), vDirt: +vDirt.toFixed(1), brk: res }; });
    console.log(L + ' água/lama/objetos ' + J(W));
    ok(W.splashes > 0 && W.aqua > 0 && W.parts > 0, L + ' poça: ' + W.splashes + ' respingos, aquaplanagem ' + W.aqua + ' s, partículas ' + W.parts);
    ok(W.kMud === 'mud' && W.mudSprays > 0 && W.vMud < W.vDirt - 2, L + ' lama: ' + W.mudSprays + ' respingos de barro, arrasto ' + W.vMud + ' m/s na lama x ' + W.vDirt + ' m/s na terra');
    ok(Object.values(W.brk).every(r => r.hit === 1 && r.pts > 0 && r.gone), L + ' quebráveis e coletáveis com pontos ' + J(Object.fromEntries(Object.entries(W.brk).map(([k, r]) => [k, r.pts]))));

    // ---------- animais e pássaros se movendo
    const An = await ev(() => { const I = MBD.nov().get('ilhaoffroad586'); I.goPlaza('mx'); const p = MBD.nov().get('re513').G.player; const near = I.animals.filter(a => Math.hypot(a.x - p.x, a.z - p.z) < 700); const a0 = near.map(a => [a.x, a.z]); MBD.sim(300, 1 / 30); const moved = near.filter((a, i) => Math.hypot(a.x - a0[i][0], a.z - a0[i][1]) > 0.05).length; return { moved, total: near.length, all: I.animals.length, vis: I.islandG.visible }; });
    ok(An.total > 0 && An.moved >= An.total * 0.5 && An.vis, L + ' animais vivos: ' + An.moved + '/' + An.total + ' perto do jogador se mexeram (' + An.all + ' na ilha; os distantes ficam parados para poupar CPU)');

    // ---------- acesso pela ponte: carro (desktop), moto (Android), a pé (iPhone)
    const mode = name === 'desktop' ? 'carro' : name === 'android' ? 'moto' : 'pe';
    await ev((mode) => { const I = MBD.nov().get('ilhaoffroad586'), G = MBD.nov().get('re513').G; I.goCity(); if (G.player.vehicle) G.leaveCar(true);
      if (mode !== 'pe') { const v = G.vehicles.find(v => !v.npc && !v.ofr586 && !v.spec.air && !v.spec.boat && (mode === 'moto' ? v.type === 'moto' : v.type !== 'moto' && v.type !== 'bus' && !v.spec.big)); v.parked = false; G.enterCar(v); }
      MBD.teleport(-850, 398, 0); MBD.sim(5, 1 / 30); }, mode);
    await page.keyboard.down('KeyW'); await ev((mode) => MBD.sim(mode === 'pe' ? 220 : 75, 1 / 30), mode); if (mode !== 'pe') await page.keyboard.up('KeyW');
    const Br = await ev((mode) => { const I = MBD.nov().get('ilhaoffroad586'), G = MBD.nov().get('re513').G, p = G.player; const r = { z0: Math.round(p.z), zone0: I.zone, deck0: I.deck, veh: p.vehicle ? p.vehicle.type : 'a pé' };
      let maxY = 0, maxDx = 0, n = 0, devY = 0;
      if (mode === 'pe') { for (let i = 0; i < 60; i++) { G.keys = G.keys; MBD.sim(5, 1 / 30); devY = Math.max(devY, Math.abs(p.y - I.surf(p.x, p.z, true).y)); } r.walkZ = Math.round(p.z); r.walkY = +p.y.toFixed(1); r.devY = +devY.toFixed(2); I.goPlaza(null); MBD.sim(10, 1 / 30); r.zone1 = I.zone; r.z1 = Math.round(p.z); return r; }
      I.auto = { mode: 'bridge', v: 40 }; while (p.z < 3260 && n++ < 140) { MBD.sim(30, 1 / 30); maxY = Math.max(maxY, p.y); if (I.deck) maxDx = Math.max(maxDx, Math.abs(p.x + 850)); }
      I.auto = null; r.z1 = Math.round(p.z); r.zone1 = I.zone; r.maxY = Math.round(maxY); r.maxDx = +maxDx.toFixed(1); r.isl = I.stats.islandEnter; r.t = n; return r; }, mode);
    if (mode === 'pe') await page.keyboard.up('KeyW');
    console.log(L + ' travessia ' + J(Br));
    if (mode === 'pe') ok(Br.deck0 && Br.walkZ > Br.z0 && Br.devY < 0.5 && Br.zone1 === 'ilha', L + ' a pé: entra na rampa da ponte (z ' + Br.z0 + ' → ' + Br.walkZ + ', altura ' + Br.walkY + ' m, colado ao tabuleiro) e atalho até a praça da ilha');
    else ok(Br.zone0 === 'ponte' && Br.z1 >= 3172 && Br.zone1 === 'ilha' && Br.maxDx < 8.2 && Br.maxY >= 140, L + ' de ' + mode + ' (' + Br.veh + '): rua sem saída → ponte (até ' + Br.maxY + ' m de altura, sempre entre os guarda-corpos) → ilha (z ' + Br.z1 + ')');

    // ---------- IA da Solara
    const K = await ev(async () => { const m = MBD.nov().get('solara557'); let n = 0; while (!(m.kb) && n++ < 80) { MBD.sim(2, 1 / 30); await new Promise(r => setTimeout(r, 100)); if (n === 20 && !m.kb && document.getElementById('solaraAskBtn')) document.getElementById('solaraAskBtn').click(); }
      if (!m.kb) return { err: 'kb' };
      const Q = [['onde fica a ilha off road', 'ilha-offroad'], ['como chego na ponte da ilha', 'ilha-offroad'], ['quais corridas de motocross tem', 'motocross'], ['como fazer backflip', 'manobras-motocross'], ['corridas de rali', 'rally'], ['o que a lama faz', 'lama-pocas'], ['tem poças de agua', 'lama-pocas'], ['tem jacare na ilha', 'animais-ilha'], ['quebrar caixotes da ilha', 'objetos-ilha'], ['onde fica a arena do big truck', 'arena']];
      return Q.map(([q, id]) => { const r = m.kb.answer(q, m.city, { seen: {}, recent: [] }, m.kb.readContext(m.G, m.city), null, null); return [q, id, r && r.id, r && r.text.slice(0, 50)]; }); });
    const kOk = Array.isArray(K) && K.every(r => r[1] === r[2]);
    ok(kOk, L + ' IA da Solara responde sobre ilha, ponte, motocross, manobras, rally, lama/poças, animais, objetos ' + (kOk ? '(' + K.length + '/10)' : J(K)));

    // ---------- orçamento
    const Bd = await ev(() => { const G = MBD.nov().get('re513').G; return { heap: performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null, tex: G.renderer.info.memory.textures, geo: G.renderer.info.memory.geometries, novErrs: MBD.nov().errs.slice(), dead: !!MBD.nov().get('ilhaoffroad586').dead }; });
    ok(Bd.heap < 400, L + ' heap ' + Bd.heap.toFixed(1) + ' MB < 400');
    ok(Bd.tex < 400, L + ' texturas ' + Bd.tex + ' < 400');
    ok(Bd.novErrs.length === 0 && !Bd.dead, L + ' novidades sem erros ' + J(Bd.novErrs));
    summary[name] = Object.assign(summary[name] || {}, { heap: +Bd.heap.toFixed(1), tex: Bd.tex });

    // ---------- capturas (desktop)
    if (!mob && !process.env.NOSHOT) {
      await ev((TAGV) => { const st = document.createElement('style'); st.id = 't586css'; st.textContent = 'body *:not(canvas){visibility:hidden!important}'; document.head.appendChild(st); { const rc = MBD.nov().get('re513').G.renderer.domElement; window._t586hid = []; for (const el of document.body.querySelectorAll('*')) if (el !== rc && !el.contains(rc) && el.tagName !== 'STYLE' && el.tagName !== 'SCRIPT') { window._t586hid.push([el, el.style.getPropertyValue('display'), el.style.getPropertyPriority('display')]); el.style.setProperty('display', 'none', 'important'); } } MBD.setHour(TAGV === 'neon' ? 19.5 : 16.8); if (MBD.weather) try { MBD.weather('sol'); } catch (e) {}
        const SC = MBD.nov().get('re513').G.scene; if (!SC._t586hook) { SC._t586hook = true; const prev = SC.onBeforeRender; SC.onBeforeRender = function (...a) { if (prev) prev.apply(this, a); const v = window._view; if (v) { const c = MBD.cam(); c.position.set(v[0][0], v[0][1], v[0][2]); c.lookAt(v[1][0], v[1][1], v[1][2]); c.updateMatrixWorld(); } }; } }, TAG);
      const shot = async (f) => { await sleep(1800); await page.screenshot({ path: path.join(OUT, f) }); console.log('SHOT ' + path.join(OUT, f)); };
      if (TAG === 'solara') {
        await ev(() => { const I = MBD.nov().get('ilhaoffroad586'); I.goCity(); MBD.teleport(-850, 1640, 0); const G = MBD.nov().get('re513').G; G.player.y = I.surf(-850, 1640, true).y; MBD.sim(3, 1 / 30); window._view = [[-1010, 168, 1740], [-850, 150, 1985]]; MBD.sim(3, 1 / 30); });
        await shot('solara-ponte-ilha.png');
      }
      await ev((k) => { window._view = null; const I = MBD.nov().get('ilhaoffroad586'); I.startRace(k, k === 'mx' ? 4 : 7); I.race.countT = 0.01; I.auto = { mode: 'race', R: I.race, v: 30, nitro: false }; MBD.sim(1, 1 / 30); }, 'mx');
      await sleep(5500);
      await shot(TAG === 'solara' ? 'solara-motocross.png' : 'neon-ilha.png');
      if (TAG === 'solara') {
        await ev(() => { const I = MBD.nov().get('ilhaoffroad586'); I.stopRace(false); I.startRace('ra', 7); I.race.countT = 0.01; I.auto = { mode: 'race', R: I.race, v: 30, nitro: false }; MBD.sim(1, 1 / 30); });
        await sleep(6500); await shot('solara-rally.png');
      }
      await ev(() => { const I = MBD.nov().get('ilhaoffroad586'); I.auto = null; I.stopRace(false); window._view = null; const st = document.getElementById('t586css'); if (st) st.remove(); for (const [el, d, pr] of window._t586hid || []) { if (d) el.style.setProperty('display', d, pr); else el.style.removeProperty('display'); } window._t586hid = null; });
    }
    ok(errs.length === e0, L + ' errs: ' + J(errs.slice(e0)));
  }
  await b.close();
  console.log('\nRESUMO ' + TAG + ' ' + J(summary));
  console.log('RESULTADO ' + TAG + ': ' + oks + ' OK, ' + fails.length + ' falhas'); if (fails.length) { console.log(fails.join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
