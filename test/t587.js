// t587: Distrito Tóquio — quarteirão 3D inspirado em Shibuya, Shinjuku, Asakusa e Akihabara (100% original), portal Torii,
// placas bilíngues PT+JP, lanternas, sakura, 4 lojas entráveis mobiliadas, NPCs, relíquias, armaduras Samurai e Ninja reais no avatar,
// IA da Solara, orçamento, botões do HUD, segurança estática e local limpo (corridas, BOXES, ônibus, Arena, Ilha Off-Road).
// Uso: PORT=8971 node test/t587.js solara   |   PORT=8972 node test/t587.js neon
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 8971;
const TAG = process.argv[2] || 'solara';
const OUT = process.env.OUT || '/workspace/acdm79';
const ONLY = process.env.VP || '';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = []; let oks = 0; const summary = {};
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (c) oks++; else fails.push(m); };
const J = (o) => JSON.stringify(o);
const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const IN = { x0: -649, x1: -551, z0: -139, z1: -11 }; // miolo do quarteirão (ruas ficam de fora)

// ---------------- auditoria estática
const s = rd('toquio587.js'), s483 = rd('t483.js'), kb = rd('solara582kb.js'), wd = rd('world.js');
const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const code = s.replace(/^\s*\/\/.*$/gm, '');
ok(!/\.\s*(?:innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|document\.write\s*\(/.test(code), 'segurança: sem innerHTML/outerHTML/insertAdjacentHTML/document.write');
ok(!/\beval\s*\(|new\s+Function\s*\(|setTimeout\s*\(\s*['"]/.test(code), 'segurança: sem eval/new Function/setTimeout com texto');
ok(!/https?:\/\//.test(code), 'segurança: sem URLs externas');
ok(!/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|import\s*\(/.test(code), 'segurança: sem chamadas de rede nem import dinâmico');
ok(!/localStorage|sessionStorage|document\.cookie|indexedDB/.test(code), 'segurança: não mexe direto no armazenamento (usa G.save do jogo)');
ok(/_loadSave\(\)[\s\S]{0,900}(filter|includes)/.test(code) && /String\(t\)\.replace\(\/\[<>&\]\/g/.test(code), 'segurança: save validado por lista branca e textos dos avisos sanitizados');
ok(!/PointLight|SpotLight|requestAnimationFrame|new Worker/.test(code), 'desempenho: sem luzes dinâmicas, sem rAF/worker próprio');
const nIM = (code.match(/InstancedMesh\(/g) || []).length; ok(nIM >= 8, 'desempenho: InstancedMesh em lanternas, lâmpadas, pétalas, faixa de Shibuya, carpas, fumaça… (' + nIM + ')');
const bad = /\b(porra|merda|caralho|bosta|cacete|puta|viado|foda|idiota|burro|otario|gostosa|safad)/i;
const brands = /\b(sony|nintendo|sega|capcom|bandai|namco|taito|konami|pok[eé]mon|mario|sanrio|hello kitty|uniqlo|7-eleven|seven.eleven|lawson|family ?mart|coca|pepsi|ichiran|ippudo|starbucks|don quijote|yodobashi|bic camera|naruto|dragon ball|one piece|ghibli|totoro|asahi|kirin|suntory|toyota|honda|nissan|yamaha|nike|adidas|gta|shibuya 109|tsutaya|hachiko|godzilla|pac-?man|street fighter)\b/i;
const kbNew = kb.slice(kb.indexOf("id: 'distrito-toquio'"), kb.indexOf("id: 'agradecimento'"));
ok(!bad.test(s) && !bad.test(kbNew), 'conteúdo: sem palavrões nem duplo sentido (módulo + tópicos novos da IA)');
ok(!brands.test(s) && !brands.test(kbNew), 'conteúdo: sem marcas/franquias/personagens registrados (módulo + tópicos novos da IA)');
ok(s483.includes("['toquio587', './toquio587.js', 'Toquio587']"), 'lazy-load: toquio587 registrado em src/t483.js');
ok(!/toquio587/.test(idx) && !/toquio587/.test(rd('main.js')), 'lazy-load: fora do index.html e do main.js (0 KB inicial)');
ok(['distrito-toquio', 'toquio-decoracao', 'toquio-lojas', 'cultura-japonesa', 'toquio-segredos', 'armadura-samurai', 'armadura-ninja'].every(id => kb.includes("id: '" + id + "'")), 'IA: 7 tópicos novos na base da Solara');
ok(/b\.tokyo = true/.test(wd) && /_ghost/.test(wd), 'mundo: quarteirão (0,3) reservado no world.js sem mudar o sorteio do resto da cidade');
// rotas/corridas/ônibus/pontos fixos de outros módulos não passam dentro do miolo do quarteirão
const hits = [];
for (const f of fs.readdirSync(path.join(root, 'src'))) { if (!/\.js$/.test(f) || f === 'toquio587.js' || f === 'world.js' || f === 'solara582kb.js') continue; const t = rd(f);
  for (const m of t.matchAll(/\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*[\],]|x:\s*(-?\d+(?:\.\d+)?),\s*z:\s*(-?\d+(?:\.\d+)?)/g)) { const x = +(m[1] ?? m[3]), z = +(m[2] ?? m[4]); if (x > IN.x0 && x < IN.x1 && z > IN.z0 && z < IN.z1) hits.push(f + ':' + x + ',' + z); } }
const hitsBad = hits.filter(h => !/^heli\.js:-640,-100$/.test(h)); // rota de helicóptero a 120 m de altitude (prédios ≤ 31 m)
ok(!hitsBad.length, 'local: nenhum ponto fixo de corrida/drift/ônibus/missão de outro módulo dentro do quarteirão (' + hits.length + ' só no céu: ' + hits.join(' ') + ')');
if (TAG === 'solara') {
  ok(!fs.existsSync(path.join(root, 'src', 'voadores559.js')), 'Solara Bay: src/voadores559.js não existe');
  ok(!/voador/i.test(s) && !/voador/i.test(kbNew), 'Solara Bay: nada de carro voador no módulo e nos tópicos novos');
}

const ALLV = [[1280, 720, false, 'desktop'], [412, 915, true, 'android'], [390, 844, true, 'iphone']];
const VPS = ALLV.filter(v => !ONLY || ONLY.split(',').includes(v[3]));
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 900000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const page = await b.newPage();
  const errs = []; let reqs = [], playing = false;
  page.on('request', r => { if (/toquio587\.js/.test(r.url())) reqs.push(playing ? 'depois' : 'antes'); });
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
    const perfRes = await ev(() => performance.getEntriesByType('resource').filter(e => /toquio587/.test(e.name)).length);
    ok(reqs.filter(x => x === 'antes').length === 0 && perfRes === 0, L + ' 0 pedidos de toquio587.js antes de Jogar (0 KB inicial)');
    playing = true;
    await ev(() => { MBD.home().data.intro = true; });
    // botões existentes do HUD (antes do módulo) para checar sobreposição depois
    await page.click('#play');
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("toquio587")', { timeout: 400000 });
    await sleep(1500);
    ok(reqs.includes('depois'), L + ' toquio587.js carregado só depois de Jogar');

    // ---------- estrutura
    const A = await ev(async () => { const T = MBD.nov().get('toquio587'); const G = T.G; if (G.player.vehicle) G.leaveCar(true); const t0 = performance.now(); T.buildAll(); const ms = performance.now() - t0; T.update(0.05, 1, MBD.cam()); const ins = T.inspect();
      const W = await import('/src/world.js'); const IN = { x0: -649, x1: -551, z0: -139, z1: -11 }; const inn = (x, z) => x > IN.x0 && x < IN.x1 && z > IN.z0 && z < IN.z1;
      const mine = new Set(T.boxes); const foreign = W.BOXES.filter(bx => !mine.has(bx) && (bx.x1 > IN.x0 && bx.x0 < IN.x1 && bx.z1 > IN.z0 && bx.z0 < IN.z1) && !(bx.x0 <= IN.x0 && bx.x1 >= IN.x1)).length;
      const sp = []; for (const k of ['parked', 'boats', 'taxiStands']) for (const q of W.SPAWNS[k] || []) { const x = q.x ?? q[0], z = q.z ?? q[1]; if (inn(x, z)) sp.push(k); }
      const ar = { x0: -858, x1: -666, z0: 186, z1: 374 }; const arenaFar = Math.max(ar.x0 - IN.x1, IN.x0 - ar.x1, ar.z0 - IN.z1, IN.z0 - ar.z1);
      const ilha = MBD.nov().get('ilhaoffroad586'); const ponte = ilha && ilha.inspect ? null : null;
      T._cleanGreens(); let greens = 0; const m = new (G.scene.children[0].matrix.constructor)(); G.scene.traverse(o => { if (o.isInstancedMesh && o.name === 'verde499') for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); const x = m.elements[12], z = m.elements[14]; if (inn(x, z) && m.elements[0] !== 0) greens++; } });
      const block = W.BLOCKS ? W.BLOCKS.find(b => b.tokyo) : null;
      const mapHook = !!(W.HOOKS && W.HOOKS.map && W.HOOKS.map.some(f => String(f).includes('_drawMap')));
      return { ms: Math.round(ms), ins, foreign, sp, arenaFar, greens, greensRemoved: T.greensRemoved || 0, block: block && [block.x0, block.z0, block.x1, block.z1], mapHook }; });
    const I = A.ins; console.log(L + ' inspect ' + J({ ms: A.ms, lanterns: I.lanterns, wires: I.wires, bulbs: I.bulbs, noren: I.noren, nobori: I.nobori, signs: I.signs, trees: I.trees, petals: I.petals, vending: I.vending, torii: I.torii, npcs: I.npcs, buildings: I.buildings, meshes: I.meshes, instanced: I.instanced, tris: I.tris, colliders: I.colliders }));
    ok(I.built && /Tóquio/.test(I.nome) && /東京/.test(I.jp), L + ' quarteirão "' + I.nome + ' · ' + I.jp + '" montado em ' + A.ms + ' ms');
    ok(A.foreign === 0 && A.sp.length === 0 && A.arenaFar > 150 && A.greens === 0, L + ' local limpo: 0 caixas de outros módulos, 0 spawns, Arena do Big Truck a ' + A.arenaFar + ' m, vegetação solta removida (' + A.greensRemoved + ')');
    ok(I.torii >= 3 && I.names.includes('tq587_torii') && I.names.some(n => /placa|board|mapa/.test(n)), L + ' portal: ' + I.torii + ' torii (grande na entrada) + placa bilíngue + mapa do quarteirão');
    ok(I.lanterns >= 150 && I.wires >= 40 && I.bulbs >= 300, L + ' chōchin pendurados de ponta a ponta: ' + I.lanterns + ' lanternas, ' + I.wires + ' cabos, ' + I.bulbs + ' luzinhas');
    ok(I.noren >= 6 && I.nobori >= 8 && I.signs >= 20, L + ' noren ' + I.noren + ', nobori ' + I.nobori + ', letreiros verticais ' + I.signs);
    ok(I.trees >= 15 && I.petals >= 200, L + ' sakura: ' + I.trees + ' cerejeiras e ' + I.petals + ' pétalas caindo');
    ok(I.vending >= 5 && I.koi >= 5 && I.names.some(n => /tsukubai|jardim|santuario/.test(n)) && I.names.some(n => /faixa|shibuya|cruz/.test(n)), L + ' ' + I.vending + ' máquinas de venda 3D, jardim zen com santuário/tsukubai/' + I.koi + ' carpas e cruzamento estilo Shibuya');
    ok(Object.keys(I.shops).length >= 4 && Object.values(I.shops).every(x => x.furn >= 5), L + ' 4 lojas mobiliadas ' + J(Object.fromEntries(Object.entries(I.shops).map(([k, v]) => [k, v.furn]))));
    ok(I.npcs >= 20 && I.npcYukata >= 6, L + ' NPCs: ' + I.npcs + ' (' + I.npcYukata + ' de yukata, ' + I.npcWalk + ' andando)');
    ok(A.mapHook, L + ' marcador no mapa/GPS do jogo (sem botão novo no HUD)');
    ok(I.meshes < 120 && I.instanced >= 6, L + ' leve: ' + I.meshes + ' meshes (' + I.instanced + ' instanciadas), ' + I.tris + ' triângulos');

    // ---------- andar a pé pelo portal e pela rua principal (nada bloqueia)
    const run = (o) => ev((o) => { const T = MBD.nov().get('toquio587'); const G = T.G; if (G.player.vehicle) G.leaveCar(true); MBD.teleport(o.x, o.z, o.h); G.player.y = G.player.y; MBD.sim(4, 1 / 30); const x0 = G.player.x, z0 = G.player.z; for (const k of o.keys) MBD.keys.add(k); let n = 0; for (; n < o.n; n++) { G.camYaw = o.h; MBD.sim(1, 1 / 30); if (o.stopZ != null && G.player.z < o.stopZ) break; } for (const k of o.keys) MBD.keys.delete(k); const r = { x: +G.player.x.toFixed(2), z: +G.player.z.toFixed(2), d: +Math.hypot(G.player.x - x0, G.player.z - z0).toFixed(2), shop: T.shopIn && T.shopIn.id, zone: T.zone }; MBD.sim(3, 1 / 30); return r; }, o);
    const walk = await run({ x: -600, z: 6, h: Math.PI, keys: ['KeyW', 'ShiftLeft'], n: 900, stopZ: -128 });
    ok(walk.z < -120 && Math.abs(walk.x + 600) < 4, L + ' a pé: atravessa o portal e a Rua Sakura inteira sem bloqueio (z ' + walk.z + ', x ' + walk.x + ')');
    // ---------- entrar a pé em cada loja pela porta
    const shops = await ev(() => MBD.nov().get('toquio587').inspect().shops);
    for (const id of Object.keys(shops)) {
      const S0 = await ev((id) => { const m = MBD.nov().get('toquio587'); const d = m.goTo(id); return d; }, id);
      const r = await run({ x: S0[0], z: S0[1], h: S0[2], keys: ['KeyW'], n: 75 });
      const inner = await ev((id) => { const T = MBD.nov().get('toquio587'); const I = T.interior[id]; T.update(0.05, 2, MBD.cam()); return { vis: I.group.visible, kids: I.group.children.length, furn: I.furn, seats: I.seats.length }; }, id);
      ok(r.shop === id && inner.vis && inner.furn >= 5, L + ' entrou a pé na loja "' + shops[id].nome + '" (' + shops[id].jp + ') — interior visível, ' + inner.furn + ' móveis, ' + inner.seats + ' assentos');
    }
    // ---------- NPCs vivos
    const npc = await ev(() => { const T = MBD.nov().get('toquio587'); const p0 = T.npcs.map(n => [n.x, n.z]); for (let i = 0; i < 30; i++) T.update(1 / 30, 3 + i / 30, MBD.cam()); const moved = T.npcs.filter((n, i) => Math.hypot(n.x - p0[i][0], n.z - p0[i][1]) > 0.05).length; const inShops = T.npcs.filter(n => n.shop).length; return { moved, inShops, n: T.npcs.length }; });
    ok(npc.moved >= 6 && npc.inShops >= 4, L + ' NPCs andando (' + npc.moved + ') e atendendo/frequentando as lojas (' + npc.inShops + ')');

    // ---------- cardápio do lámen (interativo) e fliperama
    const menu = await ev(() => { const T = MBD.nov().get('toquio587'); const G = T.G; G.addMoney(100); const sp = T.interior.lamen.spots.find(s => s.id === 'lamen-menu'); MBD.teleport(sp.x, sp.z, 0); MBD.sim(3, 1 / 30); T.update(0.05, 4, MBD.cam()); const hint = document.getElementById('tq587hint').textContent; MBD.action(); const open = T.panelOpen; const items = document.querySelectorAll('#tq587panel .ls button').length; const m0 = G.save.money; document.querySelector('#tq587panel .ls button').click(); return { hint, open, items, paid: m0 - G.save.money, buff: T.buff.t, k: T.buff.k, food: T.data.food, closed: !T.panelOpen }; });
    ok(menu.open && menu.items === 4 && menu.paid === 8 && menu.buff > 0 && menu.closed, L + ' cardápio do lámen pela tecla de ação: ' + menu.items + ' pratos, pagou $' + menu.paid + ', bônus de corrida x' + menu.k + ' por ' + menu.buff + ' s');
    const arc = await ev(() => { const T = MBD.nov().get('toquio587'); const G = T.G; const sp = T.interior.arcade.spots.find(s => /arcade-/.test(s.id)); MBD.teleport(sp.x, sp.z, 0); MBD.sim(3, 1 / 30); const f0 = G.save.followers || 0; T._arcT = 0; MBD.action(); return { best: T.arcadeBest || 0, fol: (G.save.followers || 0) - f0 }; });
    ok(arc.best > 0, L + ' fliperama jogável: ' + arc.best + ' pontos (+' + arc.fol + ' seguidores)');

    // ---------- armaduras: travadas, relíquias, vestir e usar
    const lock = await ev(() => { const T = MBD.nov().get('toquio587'); T.data.f = []; T.data.done = false; T.unequip(true); for (const o of T.relicObjs) o.g.visible = true; return { n: T.equip('ninja', true), s: T.equip('samurai', true) }; });
    ok(!lock.n && !lock.s, L + ' armaduras começam travadas (precisam das relíquias)');
    const rel = await ev(async () => { const T = MBD.nov().get('toquio587'); const G = T.G; const M = await import('/src/toquio587.js'); const m0 = G.save.money; const got = []; for (const r of M.RELICS) { MBD.teleport(r.x + 0.6, r.z, 0); MBD.sim(2, 1 / 30); for (let i = 0; i < 4 && !T.found(r.id); i++) T.update(1 / 30, 5 + i, MBD.cam()); if (T.found(r.id)) got.push(r.id); } return { got: got.length, total: M.RELICS.length, money: G.save.money - m0, done: T.data.done, uS: T.unlocked('samurai'), uN: T.unlocked('ninja') }; });
    ok(rel.got === rel.total && rel.money > 0 && rel.done && rel.uS && rel.uN, L + ' relíquias descobertas a pé: ' + rel.got + '/' + rel.total + ' (+$' + rel.money + ', coleção completa) → Samurai e Ninja desbloqueadas');
    const speed = async () => (await run({ x: -600, z: -14, h: Math.PI, keys: ['KeyW', 'ShiftLeft'], n: 36 })).d;
    const jump = () => ev(() => { const T = MBD.nov().get('toquio587'); const G = T.G; MBD.teleport(-600, -20, Math.PI); MBD.sim(6, 1 / 30); MBD.keys.add('Space'); MBD.sim(1, 1 / 30); MBD.keys.delete('Space'); const vy = G.player.vy; let top = G.player.y; const y0 = G.player.y; for (let i = 0; i < 40; i++) { MBD.sim(1, 1 / 30); top = Math.max(top, G.player.y); } return { vy: +vy.toFixed(2), h: +(top - y0).toFixed(2) }; });
    await ev(() => MBD.nov().get('toquio587').unequip(true));
    const base = { sp: await speed(), j: await jump() };
    // Ninja pelo celular (Avatar) · Samurai pelo manequim do dojô (tecla de ação)
    const nin = await ev(() => { const T = MBD.nov().get('toquio587'); const G = T.G; G.ui.openPhone(); G.ui.phonePage('avatar'); const btn = document.querySelector('#tq587Sec [data-tq="ninja"]'); const had = !!btn; btn && btn.click(); const st = T.armorStatus(); G.ui.closePhone(); return { had, st }; });
    const nSp = await speed(), nJ = await jump(); const nSt = await ev(() => MBD.nov().get('toquio587').armorStatus());
    ok(nin.had && nin.st.armor === 'ninja' && nin.st.meshes >= 12 && nin.st.onHero && ['Head', 'Torso'].every(x => nin.st.bones.includes(x)), L + ' Ninja vestida pelo celular: ' + nin.st.meshes + ' peças 3D presas aos ossos do avatar ' + J(nin.st.bones));
    ok(nSp > base.sp * 1.2 && nJ.vy > base.j.vy * 1.25 && nSt.smokePuffs > 0, L + ' Ninja em uso: corrida ' + base.sp + ' → ' + nSp + ' m (x' + (nSp / base.sp).toFixed(2) + '), pulo ' + base.j.vy + ' → ' + nJ.vy + ' m/s (' + base.j.h + ' → ' + nJ.h + ' m), fumaça ' + nSt.smokePuffs);
    const sam = await ev(() => { const T = MBD.nov().get('toquio587'); const G = T.G; const sp = T.interior.dojo.spots.find(s => s.id === 'manequim-samurai'); MBD.teleport(sp.x, sp.z, 0); MBD.sim(3, 1 / 30); T.update(0.05, 9, MBD.cam()); const hint = document.getElementById('tq587hint').textContent; MBD.action(); return { hint, st: T.armorStatus() }; });
    ok(sam.st.armor === 'samurai' && sam.st.meshes >= 12 && sam.st.onHero && /Samurai/.test(sam.hint), L + ' Samurai vestida no manequim do dojô (tecla de ação, dica "' + sam.hint + '"): ' + sam.st.meshes + ' peças 3D no avatar');
    const sSp = await speed(), sJ = await jump();
    const en = await ev(() => { const T = MBD.nov().get('toquio587'); const G = T.G; const V = G.moedas; if (!V || !V.st) return { na: true }; V.st.e = 60; V.st.sat = 0; V.st.fed = 0; const s0 = T.fx.saved || 0; MBD.teleport(-600, -14, Math.PI); MBD.keys.add('KeyW'); MBD.keys.add('ShiftLeft'); for (let i = 0; i < 150; i++) { G.camYaw = Math.PI; if (G.player.z < -125) MBD.teleport(-600, -14, Math.PI); MBD.sim(1, 1 / 30); } MBD.keys.delete('KeyW'); MBD.keys.delete('ShiftLeft'); return { saved: +((T.fx.saved || 0) - s0).toFixed(2), st: T.armorStatus() }; });
    ok(sSp > base.sp * 1.08 && sJ.vy > base.j.vy * 1.12 && en.st.rings > 0 && (en.na || en.saved > 0), L + ' Samurai em uso: corrida x' + (sSp / base.sp).toFixed(2) + ', pulo ' + sJ.vy + ' m/s, anel dourado ' + en.st.rings + 'x, energia poupada ' + (en.na ? 'n/a' : en.saved));
    const off = await ev(() => { const T = MBD.nov().get('toquio587'); T.unequip(true); const a = T.armorStatus(); T.equip('ninja', true); return { a, b: T.armorStatus().meshes }; });
    ok(off.a.meshes === 0 && !off.a.armor && off.b >= 12, L + ' tirar/vestir simples: 0 peças sem armadura, ' + off.b + ' ao vestir de novo');
    // ---------- IA da Solara
    const ai = await ev(() => { const m = MBD.nov().get('solara557'); const Q = [['o que tem no distrito tóquio?', 'distrito-toquio'], ['onde fica o bairro japonês?', 'distrito-toquio'], ['quais lojas tem no tóquio?', 'toquio-lojas'], ['como funciona o lámen e o matcha?', 'toquio-lojas'], ['como consigo a armadura samurai?', 'armadura-samurai'], ['como pegar a armadura ninja?', 'armadura-ninja'], ['onde estão as relíquias do tóquio?', 'toquio-segredos'], ['me fala das lanternas e da sakura', 'toquio-decoracao'], ['o que é um torii e um noren?', 'cultura-japonesa']];
      return Q.map(([q, id]) => { const r = m.kb.answer(q, m.city, { seen: {}, recent: [] }, m.kb.readContext(m.G, m.city), null, null); return [q, id, r && r.id, r && r.text.slice(0, 60)]; }); });
    const aiOk = ai.filter(a => a[1] === a[2]).length; ai.filter(a => a[1] !== a[2]).forEach(a => console.log('   IA errou: ' + J(a)));
    ok(aiOk >= ai.length - 1, L + ' IA da Solara responde sobre quarteirão, lojas e armaduras: ' + aiOk + '/' + ai.length);
    // ---------- HUD: nada novo cobre os botões existentes
    const hud = await ev(() => { const T = MBD.nov().get('toquio587'); const sp = T.interior.dojo.spots[0]; MBD.teleport(sp.x, sp.z, 0); MBD.sim(3, 1 / 30); T.update(0.05, 12, MBD.cam()); const hint = document.getElementById('tq587hint'); const hr = hint.getBoundingClientRect(); const pe = getComputedStyle(hint).pointerEvents;
      const mine = [...document.querySelectorAll('[id^="tq587"]')].filter(e => e.id !== 'tq587hint' && e.id !== 'tq587css' && e.offsetParent !== null && getComputedStyle(e).display !== 'none');
      const btns = [...document.querySelectorAll('button, [role=button], .btn, a')].filter(e => !e.closest('[id^="tq587"]') && e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).opacity !== '0').map(e => [e.id || e.className || e.tagName, e.getBoundingClientRect()]).filter(([, r]) => r.width > 2 && r.height > 2);
      const over = btns.filter(([, r]) => !(r.right <= hr.left || r.left >= hr.right || r.bottom <= hr.top || r.top >= hr.bottom)).map(x => String(x[0]).slice(0, 30));
      return { shown: hint.style.display !== 'none' && hr.width > 0, pe, over, mine: mine.map(e => e.id), btns: btns.length }; });
    ok(hud.shown && hud.pe === 'none' && !hud.over.length && !hud.mine.length, L + ' HUD: nenhum botão novo; a dica não captura toques e não cobre nenhum dos ' + hud.btns + ' botões visíveis ' + J(hud.over));
    // ---------- orçamento
    await ev(() => { MBD.teleport(-600, -20, Math.PI); MBD.sim(20, 1 / 30); });
    await sleep(2500);
    const Bd = await ev(() => { if (window.gc) window.gc(); const G = MBD.nov().get('re513').G; return { heap: performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null, tex: G.renderer.info.memory.textures, geo: G.renderer.info.memory.geometries, novErrs: MBD.nov().errs.slice(), fps: MBD.perf().fps }; });
    ok(Bd.heap < 400, L + ' heap ' + Bd.heap.toFixed(1) + ' MB < 400');
    ok(Bd.tex < 400, L + ' texturas ' + Bd.tex + ' < 400');
    ok(!Bd.novErrs.length, L + ' sem erros nos módulos novos ' + J(Bd.novErrs));
    summary[name] = { heap: +Bd.heap.toFixed(1), tex: Bd.tex, geo: Bd.geo, build: A.ms };

    // ---------- capturas limpas (só no desktop)
    if (name === 'desktop') {
      const shot = async (f) => { await sleep(2200); await page.screenshot({ path: path.join(OUT, f) }); console.log('SHOT ' + path.join(OUT, f)); };
      await ev((TAGV) => { const st = document.createElement('style'); st.id = 't587css'; st.textContent = 'body *:not(canvas){visibility:hidden!important}'; document.head.appendChild(st); { const rc = MBD.nov().get('re513').G.renderer.domElement; window._t587hid = []; for (const el of document.body.querySelectorAll('*')) if (el !== rc && !el.contains(rc) && el.tagName !== 'STYLE' && el.tagName !== 'SCRIPT') { window._t587hid.push([el, el.style.getPropertyValue('display'), el.style.getPropertyPriority('display')]); el.style.setProperty('display', 'none', 'important'); } } MBD.setHour(TAGV === 'neon' ? 20 : 18.6); if (MBD.weather) try { MBD.weather('sol'); } catch (e) {}
        const SC = MBD.nov().get('re513').G.scene; if (!SC._t587hook) { SC._t587hook = true; const prev = SC.onBeforeRender; SC.onBeforeRender = function (...a) { if (prev) prev.apply(this, a); const v = window._view; if (v) { const c = MBD.cam(); c.position.set(v[0][0], v[0][1], v[0][2]); c.lookAt(v[1][0], v[1][1], v[1][2]); c.updateMatrixWorld(); } }; } }, TAG);
      const view = (p, v) => ev((p, v) => { MBD.teleport(p[0], p[1], p[2]); MBD.sim(3, 1 / 30); window._view = v; MBD.sim(2, 1 / 30); }, p, v);
      if (TAG === 'solara') {
        await view([-600, -30, Math.PI], [[-599.2, 2.0, -3.5], [-600.5, 4.4, -70]]); await shot('solara-toquio-rua.png');
        await view([-610, -43, 0], [[-607.4, 2.6, -38.2], [-618, 1.1, -47]]); await shot('solara-toquio-loja.png');
        await ev(() => { const T = MBD.nov().get('toquio587'); T.equip('samurai', true); });
        await view([-611.5, -112.5, Math.PI / 2], [[-607.2, 2.4, -105.6], [-616, 1.0, -114]]); await shot('solara-toquio-armaduras.png');
      } else {
        await view([-600, -30, Math.PI], [[-599.2, 2.0, -3.5], [-600.5, 4.4, -70]]); await shot('neon-toquio.png');
      }
      await ev(() => { window._view = null; const st = document.getElementById('t587css'); if (st) st.remove(); for (const [el, d, pr] of window._t587hid || []) { if (d) el.style.setProperty('display', d, pr); else el.style.removeProperty('display'); } window._t587hid = null; });
    }
    ok(errs.length === e0, L + ' errs: ' + J(errs.slice(e0)));
  }
  await b.close();
  console.log('\nRESUMO ' + TAG + ' ' + J(summary));
  console.log('RESULTADO ' + TAG + ': ' + oks + ' OK, ' + fails.length + ' falhas'); if (fails.length) { console.log(fails.join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
