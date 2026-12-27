// t597 (ACDM-89, pedido t593u): 2 novos avatares 3D customizáveis — Feminino (custom_f) e Masculino (custom_m),
// com Estúdio de Avatares (rosto, cabelo, roupas, objetos, cores, estilos e poderes), mantendo os avatares prontos intactos.
// Uso: PORT=8971 node test/t597.js solara   |   PORT=8972 node test/t597.js neon
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 8971;
const TAG = process.argv[2] || 'solara';
const OUT = process.env.OUT || '/workspace/acdm89';
const ONLY = process.env.VP || '';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = []; let oks = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (c) oks++; else fails.push(m); };
const J = (o) => JSON.stringify(o);
const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');

// ---------------- auditoria estática
const av = rd('avatares597.js'), t483 = rd('t483.js');
const strip = s => s.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
ok(/\['avatares597', '\.\/avatares597\.js', 'Avatares597'\]/.test(t483), 'lazy: avatares597 registrado na central t483');
ok(!/avatares597/.test(fs.readFileSync(path.join(root, 'index.html'), 'utf8')), 'orçamento: index.html sem novos scripts (0 KB inicial extra)');
ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(strip(av)), 'segurança: avatares597 sem innerHTML/outerHTML/insertAdjacentHTML/document.write');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(strip(av)), 'segurança: avatares597 sem eval/new Function');
ok(!/https?:\/\/|\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon/.test(strip(av)), 'segurança: avatares597 sem rede externa/URL externa');
ok(!/(api[_-]?key|secret|token|password|senha)\s*[:=]\s*['"][^'"]{6,}/i.test(av), 'segurança: avatares597 sem segredos');
ok(/p\.sig !== sigOf\(clean\)/.test(av) && /LIST\[k\]\.includes/.test(av) && /BAD_KEYS/.test(av), 'localStorage: validação de whitelist + assinatura');
const brands = ['ferrari', 'lamborghini', 'porsche', 'bmw', 'mercedes', 'toyota', 'nissan', 'honda', 'ford', 'chevrolet', 'audi', 'bugatti', 'mclaren', 'tesla', 'gucci', 'nike', 'adidas', 'supreme', 'rayban', 'oakley'];
ok(!brands.some(w => new RegExp('\\b' + w + '\\b', 'i').test(av)), 'conteúdo: sem marcas ou nomes protegidos');
if (TAG === 'solara') ok(!fs.existsSync(path.join(root, 'src', 'voadores559.js')), 'Solara Bay: src/voadores559.js não existe');
else ok(fs.existsSync(path.join(root, 'src', 'voadores559.js')), 'Neon: src/voadores559.js presente');

const ALLV = [[1280, 720, false, 'desktop'], [390, 844, true, 'mobile-retrato'], [844, 390, true, 'mobile-paisagem']];
const VPS = ALLV.filter(v => !ONLY || ONLY.split(',').includes(v[3]));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 1800000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const page = await b.newPage(); page.setDefaultNavigationTimeout(900000); page.setDefaultTimeout(900000);
  const errs = []; const http = [];
  page.on('response', r => { if (r.status() >= 400) http.push(r.status() + ' ' + r.url().replace(/^http:\/\/[^/]+/, '')); });
  page.on('pageerror', e => { errs.push(e.message); console.log('PAGEERR', e.message); });
  page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) { errs.push(m.text()); console.log('CONSOLE', m.text()); } });
  let played = false; const pre = [];
  page.on('request', r => { if (!played) pre.push(r.url()); });
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); } catch (e) {} });
  const ev = (f, ...a) => page.evaluate(f, ...a);
  const shot = (name, estado) => page.screenshot({ path: path.join(OUT, 't597-' + TAG + '-' + name + '-' + estado + '.png') });

  const isolate = async () => {
    await ev(() => {
      const keep = {};
      for (const k of ['mbd-casa-v1', 'nd-casa-v1']) { const v = localStorage.getItem(k); if (v) keep[k] = v; }
      localStorage.clear();
      for (const k of Object.keys(keep)) localStorage.setItem(k, keep[k]);
      localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 }));
      localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 }));
    });
  };
  const play = async () => {
    played = true;
    await ev(() => { MBD.home().data.intro = true; document.getElementById('play').click(); });
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("avatares597")', { timeout: 1500000 });
    await sleep(2500);
  };

  for (const [w, h, mob, name] of VPS) {
    const L = TAG + ' ' + name + ' ' + w + 'x' + h; const e0 = errs.length, h0 = http.length;
    played = false; pre.length = 0;
    await page.setViewport({ width: w, height: h, isMobile: mob, hasTouch: mob, deviceScaleFactor: 1 });
    await page.goto('http://127.0.0.1:' + PORT + '/?q=' + (mob ? 'low' : 'medium'), { waitUntil: 'load' });
    await isolate();
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 1500000 });
    await sleep(1500);
    const perfRes = await ev(() => performance.getEntriesByType('resource').filter(e => /avatares597/.test(e.name)).length);
    ok(!pre.some(u => /avatares597/.test(u)) && perfRes === 0, L + ' 0 pedidos de avatares597.js antes de Jogar (0 KB inicial)');
    await play();
    const ld = await ev(() => ({ errs: MBD.nov().errs, has: !!MBD.nov().get('avatares597'), cards: document.querySelectorAll('.avCard[data-av="custom_f"], .avCard[data-av="custom_m"]').length }));
    ok(ld.has && ld.errs.length === 0, L + ' avatares597 carregado pelo lazy t483 sem erros ' + J(ld));

    // ---------- avatares prontos continuam selecionáveis e intactos
    const ready = await ev(async () => {
      const A = MBD.nov().get('avatares597'); const G = MBD.nov().get('re513').G;
      if (G.player.vehicle) G.leaveCar(true);
      MBD.teleport(312, -150, Math.PI); MBD.sim(8, 1 / 30);
      const waitRig = async () => { for (let i = 0; i < 40 && !(G.hero.rig && G.hero.rig.model); i++) { MBD.sim(8, 1 / 30); await new Promise(r => setTimeout(r, 150)); } MBD.sim(12, 1 / 30); await new Promise(r => setTimeout(r, 250)); };
      const snap = () => {
        const h = G.hero; const mats = [];
        const model = h.rig && h.rig.model;
        if (model) model.traverse(o => {
          if (!o.isMesh || !o.material) return;
          for (const m of [].concat(o.material)) {
            const nm = (m.name || '') + ' ' + (o.name || '');
            if (!/skin|hair|eye|face/i.test(nm)) return;
            const pos = o.geometry && o.geometry.attributes && o.geometry.attributes.position;
            mats.push((o.name || '') + '/' + (m.name || '') + ':' + (m.color ? m.color.getHexString() : '') + ':' + (pos ? pos.count : 0));
          }
        });
        return { id: h.id, file: h.def && h.def.file, rig: !!model, mats: mats.join('|') };
      };
      const ids = ['ela', 'ele', 'marisol'];
      const out = {};
      for (const id of ids) {
        A.select(id); await waitRig();
        const before = snap();
        const d = A.debug();
        out[id] = { hero: G.hero.id, before, ready: d.ready || null, active: d.active };
      }
      // personaliza os custom e volta para os prontos: rosto/glTF não pode mudar
      A.select('custom_f');
      A.setField('skin', 'negra', 'custom_f'); A.setField('hair', 'afro', 'custom_f'); A.setField('face', 'futurista', 'custom_f');
      A.select('custom_m');
      A.setField('skin', 'porcelana', 'custom_m'); A.setField('hair', 'moicano', 'custom_m'); A.setField('detail', 'barba', 'custom_m');
      for (const id of ids) {
        A.select(id); await waitRig();
        const after = snap();
        const d = A.debug();
        out[id].after = after; out[id].readyAfter = d.ready || null; out[id].heroAfter = G.hero.id;
        out[id].sameFace = after.mats === out[id].before.mats && after.file === out[id].before.file;
      }
      const btns = [...document.querySelectorAll('#av597 [data-ready]')].map(b => b.dataset.ready);
      return { out, btns, ids };
    });
    for (const id of ready.ids) {
      const r = ready.out[id];
      const vis = r.readyAfter && (r.readyAfter.rigVisible || r.readyAfter.fbVisible) && !r.readyAfter.customVisible;
      ok(r.hero === id && r.heroAfter === id && vis && r.sameFace, L + ' avatar pronto "' + id + '" selecionável e intacto (rosto/glTF) ' + J({ hero: r.heroAfter, vis, sameFace: r.sameFace, file: r.after && r.after.file, rig: r.after && r.after.rig }));
    }

    // ---------- troca Feminino / Masculino com malhas 3D reais
    const sw = await ev(async () => {
      const A = MBD.nov().get('avatares597'); const G = MBD.nov().get('re513').G;
      if (G.player.vehicle) G.leaveCar(true);
      A.openStudio('modelo'); MBD.sim(6, 1 / 30); await new Promise(r => setTimeout(r, 400));
      const clickModel = (id) => { const b = document.querySelector('#av597 [data-model="' + id + '"]'); if (b) b.click(); return !!b; };
      const settle = async () => { for (let i = 0; i < 12; i++) { MBD.sim(8, 1 / 30); await new Promise(r => setTimeout(r, 120)); const d = A.debug(); if (d.custom && d.custom.rigHidden) break; } return A.debug(); };
      const fClick = clickModel('custom_f'); const f = await settle();
      const mClick = clickModel('custom_m'); const m = await settle();
      clickModel('custom_f'); const f2 = await settle();
      return { fClick, mClick, f, m, f2, models: [...document.querySelectorAll('#av597 [data-model]')].map(b => b.dataset.model) };
    });
    ok(sw.fClick && sw.f.heroId === 'custom_f' && sw.f.custom && sw.f.custom.visible && sw.f.custom.meshes >= 8 && sw.f.custom.parent && sw.f.custom.rigHidden, L + ' Feminino custom_f: malha 3D própria visível ' + J(sw.f.custom && { meshes: sw.f.custom.meshes, visible: sw.f.custom.visible, parent: sw.f.custom.parent, rigHidden: sw.f.custom.rigHidden }));
    ok(sw.mClick && sw.m.heroId === 'custom_m' && sw.m.custom && sw.m.custom.visible && sw.m.custom.meshes >= 8 && sw.m.custom.parent && sw.m.custom.rigHidden, L + ' Masculino custom_m: malha 3D própria visível ' + J(sw.m.custom && { meshes: sw.m.custom.meshes, visible: sw.m.custom.visible, parent: sw.m.custom.parent }));
    ok(sw.f2.heroId === 'custom_f' && sw.f2.custom && sw.f2.custom.visible, L + ' troca de volta para Feminino funciona ' + J({ hero: sw.f2.heroId }));
    await shot(name, 'feminino');

    // ---------- customização real via botões do Estúdio
    const cust = await ev(async () => {
      const A = MBD.nov().get('avatares597'); const G = MBD.nov().get('re513').G;
      const tab = (id) => { const t = document.querySelector('#av597 .tabs [data-tab="' + id + '"]'); if (t) t.click(); return !!t; };
      const pick = (f, v) => { const b = document.querySelector('#av597 [data-f="' + f + '"][data-v="' + v + '"]'); if (b) b.click(); return !!b; };
      const info = () => {
        const d = A.debug(); const id = G.hero.id; const C = A.avatars[id];
        const hex = (m) => m && m.color ? '#' + m.color.getHexString() : null;
        const leg = C && C.legs && C.legs[0];
        return {
          hero: id, d: d.custom || null, prof: id === 'custom_m' ? d.m : d.f,
          skin: C ? hex(C.mats.skin) : null, eyes: C ? hex(C.mats.iris) : null, hairC: C ? hex(C.mats.hair) : null,
          topC: C ? hex(C.mats.top) : null, botC: C ? hex(C.mats.bottom) : null, shoeC: C ? hex(C.mats.shoes) : null,
          glassC: C ? hex(C.mats.glasses) : null, headC: C ? hex(C.mats.head) : null, backC: C ? hex(C.mats.back) : null, extraC: C ? hex(C.mats.extra) : null,
          shorts: leg ? !!leg.shorts.visible : null, jean: leg ? !!leg.shinJean.visible : null,
          fones: C ? !!C.fones.visible : null,
          watch: C && C.arms ? C.arms.some(a => a.watch && a.watch.visible) : null,
          brace: C && C.arms ? C.arms.some(a => a.brace && a.brace.visible) : null,
        };
      };
      document.querySelector('#av597 [data-model="custom_f"]').click(); MBD.sim(6, 1 / 30);
      A.reset('custom_f'); MBD.sim(4, 1 / 30);
      const base = info();
      tab('rosto');
      const cSkin = pick('skin', 'negra'), cEyes = pick('eyes', 'azul'), cFace = pick('face', 'futurista'), cDet = pick('detail', 'sardas');
      MBD.sim(4, 1 / 30); const face = info();
      tab('cabelo');
      const cHair = pick('hair', 'afro'), cHairC = pick('hairColor', 'rosa');
      MBD.sim(4, 1 / 30); const hair = info();
      tab('roupas');
      const cTop = pick('top', 'moletom'), cTopC = pick('topColor', 'verde');
      const cBot = pick('bottom', 'shorts'), cBotC = pick('bottomColor', 'amarelo');
      const cSho = pick('shoes', 'bota'), cShoC = pick('shoesColor', 'vermelho');
      MBD.sim(4, 1 / 30); const cloth = info();
      tab('objetos');
      const cG = pick('glasses', 'sol'), cGC = pick('glassesColor', 'dourado');
      const cH = pick('head', 'bone'), cHC = pick('headColor', 'azul');
      const cB = pick('back', 'mochila'), cBC = pick('backColor', 'ciano');
      const cE = pick('extra', 'fones'), cEC = pick('extraColor', 'rosa');
      MBD.sim(4, 1 / 30); const obj = info();
      return { clicks: { cSkin, cEyes, cFace, cDet, cHair, cHairC, cTop, cTopC, cBot, cBotC, cSho, cShoC, cG, cGC, cH, cHC, cB, cBC, cE, cEC }, base, face, hair, cloth, obj };
    });
    const ck = cust.clicks;
    ok(ck.cSkin && ck.cEyes && ck.cFace && ck.cDet && cust.face.prof.skin === 'negra' && cust.face.prof.eyes === 'azul' && cust.face.prof.face === 'futurista' && cust.face.prof.detail === 'sardas' && cust.face.skin !== cust.base.skin && cust.face.eyes !== cust.base.eyes, L + ' Rosto/Pele: tom, olhos, expressão e detalhe mudam o material 3D ' + J({ baseSkin: cust.base.skin, skin: cust.face.skin, baseEyes: cust.base.eyes, eyes: cust.face.eyes, prof: { skin: cust.face.prof.skin, eyes: cust.face.prof.eyes, face: cust.face.prof.face, detail: cust.face.prof.detail } }));
    ok(ck.cHair && ck.cHairC && cust.hair.d && cust.hair.d.hair === 'afro' && cust.hair.prof.hairColor === 'rosa' && cust.hair.hairC !== cust.base.hairC, L + ' Cabelo: estilo e cor mudam a peça 3D ' + J({ hair: cust.hair.d && cust.hair.d.hair, cor: cust.hair.hairC, antes: cust.base.hairC }));
    ok(ck.cTop && ck.cTopC && ck.cBot && ck.cBotC && ck.cSho && ck.cShoC && cust.cloth.d && cust.cloth.d.top === 'moletom' && cust.cloth.prof.bottom === 'shorts' && cust.cloth.shorts === true && cust.cloth.d.shoes === 'bota' && cust.cloth.topC !== cust.base.topC && cust.cloth.botC !== cust.base.botC && cust.cloth.shoeC !== cust.base.shoeC, L + ' Roupas: cima, baixo, calçado e cores mudam as peças 3D ' + J({ top: cust.cloth.d && cust.cloth.d.top, bottom: cust.cloth.prof.bottom, shorts: cust.cloth.shorts, shoes: cust.cloth.d && cust.cloth.d.shoes, topC: cust.cloth.topC, botC: cust.cloth.botC, shoeC: cust.cloth.shoeC }));
    ok(ck.cG && ck.cH && ck.cB && ck.cE && cust.obj.d && cust.obj.d.glasses === 'sol' && cust.obj.d.head === 'bone' && cust.obj.d.back === 'mochila' && cust.obj.fones === true && cust.obj.prof.glassesColor === 'dourado' && cust.obj.prof.headColor === 'azul' && cust.obj.prof.backColor === 'ciano' && cust.obj.prof.extraColor === 'rosa', L + ' Objetos: óculos, cabeça, costas, extra e cores aplicados no 3D ' + J({ glasses: cust.obj.d && cust.obj.d.glasses, head: cust.obj.d && cust.obj.d.head, back: cust.obj.d && cust.obj.d.back, fones: cust.obj.fones, cores: { g: cust.obj.glassC, h: cust.obj.headC, b: cust.obj.backC, e: cust.obj.extraC } }));
    await shot(name, 'custom');

    // masculino também customiza de forma independente
    const male = await ev(async () => {
      const A = MBD.nov().get('avatares597');
      document.querySelector('#av597 .tabs [data-tab="modelo"]').click();
      document.querySelector('#av597 [data-model="custom_m"]').click(); MBD.sim(8, 1 / 30);
      document.querySelector('#av597 .tabs [data-tab="cabelo"]').click();
      document.querySelector('#av597 [data-f="hair"][data-v="moicano"]').click();
      document.querySelector('#av597 [data-f="hairColor"][data-v="azul"]').click();
      document.querySelector('#av597 .tabs [data-tab="roupas"]').click();
      document.querySelector('#av597 [data-f="top"][data-v="blazer"]').click();
      MBD.sim(4, 1 / 30);
      const d = A.debug();
      return { hero: d.heroId, hair: d.custom && d.custom.hair, hairColor: d.m.hairColor, top: d.custom && d.custom.top, fHair: d.f.hair, fTop: d.f.top, meshes: d.custom && d.custom.meshes };
    });
    ok(male.hero === 'custom_m' && male.hair === 'moicano' && male.hairColor === 'azul' && male.top === 'blazer' && male.fHair === 'afro' && male.fTop === 'moletom' && male.meshes >= 8, L + ' Masculino customiza o próprio visual sem alterar o Feminino ' + J(male));
    await shot(name, 'masculino');

    // ---------- poderes
    const pw = await ev(async () => {
      const A = MBD.nov().get('avatares597'); const G = MBD.nov().get('re513').G;
      if (G.player.vehicle) G.leaveCar(true);
      const tab = (id) => document.querySelector('#av597 .tabs [data-tab="' + id + '"]').click();
      A.openStudio('poderes'); tab('poderes');
      const listed = [...document.querySelectorAll('#av597 [data-power]')].map(b => b.dataset.power);
      document.querySelector('#av597 [data-power="velocidade"]').click(); MBD.sim(3, 1 / 30);
      const kindF = G.powers.kind; const profF = A.debug().m ? A.profile(G.hero.id).power : null;
      G.powers.cool = 0; G.powers.reset();
      const x0 = G.player.x, z0 = G.player.z;
      const trig = A.usePower();
      let moved = 0;
      for (let i = 0; i < 20; i++) { MBD.sim(1, 1 / 30); moved = Math.max(moved, Math.hypot(G.player.x - x0, G.player.z - z0)); }
      // masculino: voo
      A.openStudio('modelo');
      document.querySelector('#av597 [data-model="custom_m"]').click(); MBD.sim(6, 1 / 30);
      tab('poderes');
      document.querySelector('#av597 [data-power="voo"]').click(); MBD.sim(3, 1 / 30);
      const kindM = G.powers.kind;
      G.powers.cool = 0; if (G.powers.fly) G.powers.fly = false;
      const y0 = G.player.y;
      const trigM = A.usePower();
      MBD.sim(12, 1 / 30);
      const fly = !!G.powers.fly; const y1 = G.player.y;
      if (G.powers.fly) { G.powers.cool = 0; G.powers.trigger(); }
      MBD.sim(40, 1 / 30);
      // botão testar
      A.openStudio('poderes'); tab('poderes');
      document.querySelector('#av597 [data-power="levitar"]').click();
      G.powers.cool = 0;
      const btn = document.getElementById('av597TestPow');
      const beforeLev = !!G.powers.lev;
      if (btn) btn.click();
      MBD.sim(8, 1 / 30);
      const lev = !!G.powers.lev; const closedByTest = !A.open;
      if (G.powers.lev) { G.powers.cool = 0; G.powers.trigger(); }
      MBD.sim(30, 1 / 30);
      return { listed, kindF, profF, trig, moved: +moved.toFixed(2), kindM, trigM, fly, dy: +(y1 - y0).toFixed(2), lev, closedByTest, beforeLev, hero: G.hero.id };
    });
    ok(pw.listed.includes('velocidade') && pw.listed.includes('voo') && pw.listed.includes('pulo') && pw.kindF === 'turbo' && pw.trig && pw.moved > 1, L + ' Poder Super Velocidade escolhido e acionado no avatar customizável ' + J({ kind: pw.kindF, trig: pw.trig, moved: pw.moved, listed: pw.listed }));
    ok(pw.kindM === 'voo' && pw.trigM && (pw.fly || pw.dy > 0.4), L + ' Poder Voo Solar escolhido e acionado no Masculino ' + J({ kind: pw.kindM, trig: pw.trigM, fly: pw.fly, dy: pw.dy }));
    ok(pw.lev && pw.closedByTest, L + ' botão Testar poder aciona Levitar e fecha o Estúdio ' + J({ lev: pw.lev, closed: pw.closedByTest }));

    // ---------- layout
    const lay = await ev(async () => {
      const A = MBD.nov().get('avatares597');
      A.openStudio('modelo'); MBD.sim(4, 1 / 30); await new Promise(r => setTimeout(r, 300));
      const R = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
      const root = document.getElementById('av597');
      const rr = R(root);
      const x = R(document.getElementById('av597X'));
      const tabs = [...document.querySelectorAll('#av597 .tabs .tab')].map(e => ({ id: e.dataset.tab, ...R(e) }));
      const off = [];
      const clippedByScroll = (e) => {
        let p = e.parentElement;
        while (p && p !== document.body) {
          const cs = getComputedStyle(p);
          if (/(auto|scroll)/.test(cs.overflowX + cs.overflowY)) {
            const pr = p.getBoundingClientRect();
            if (pr.left >= -2 && pr.right <= innerWidth + 2 && pr.top >= -2 && pr.bottom <= innerHeight + 2) return true;
          }
          p = p.parentElement;
        }
        return false;
      };
      const outside = (e) => {
        const r = e.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) return false;
        const cs = getComputedStyle(e);
        if (cs.visibility === 'hidden' || cs.display === 'none') return false;
        const horiz = r.left < -2 || r.right > innerWidth + 2;
        if (!horiz) return false;
        return !clippedByScroll(e);
      };
      for (const t of ['modelo', 'rosto', 'cabelo', 'roupas', 'objetos', 'poderes']) {
        document.querySelector('#av597 .tabs [data-tab="' + t + '"]').click();
        for (const e of root.querySelectorAll('button')) {
          const r = e.getBoundingClientRect();
          if (r.width < 2 || r.height < 2) continue;
          if (r.bottom < rr.t - 1 || r.top > rr.b + 1) continue;
          if (outside(e)) off.push(t + ':' + (e.dataset.tab || e.dataset.v || e.dataset.power || e.dataset.model || e.dataset.ready || e.id || e.className || '').toString().slice(0, 24));
        }
      }
      document.querySelector('#av597 .tabs [data-tab="modelo"]').click();
      return { root: rr, x, tabs: tabs.map(t => t.id), off, W: innerWidth, H: innerHeight, xtxt: document.getElementById('av597X').textContent, open: A.open };
    });
    ok(lay.open && lay.root.l >= -1 && lay.root.r <= lay.W + 1 && lay.root.t >= -1 && lay.root.b <= lay.H + 1, L + ' Estúdio cabe na tela ' + J({ root: lay.root, W: lay.W, H: lay.H }));
    ok(lay.x.w >= 28 && lay.x.h >= 28 && lay.xtxt === '×' && lay.x.l >= -1 && lay.x.r <= lay.W + 1 && lay.x.t >= -1 && lay.x.b <= lay.H + 1, L + ' botão × visível e dentro da tela ' + J({ w: Math.round(lay.x.w), h: Math.round(lay.x.h), t: lay.xtxt }));
    ok(lay.off.length === 0, L + ' layout sem botões fora da tela ' + J(lay.off));
    ok(lay.tabs.join(',') === 'modelo,rosto,cabelo,roupas,objetos,poderes', L + ' abas do Estúdio: Avatar, Rosto, Cabelo, Roupas, Objetos, Poderes ' + J(lay.tabs));

    // ---------- fechar ×, andar, entrar/sair do carro
    const cl = await ev(async () => {
      const A = MBD.nov().get('avatares597'); const G = MBD.nov().get('re513').G;
      A.select('custom_f'); A.openStudio('modelo'); MBD.sim(4, 1 / 30);
      const wasOpen = A.open && !document.getElementById('av597').hidden;
      document.getElementById('av597X').click(); MBD.sim(8, 1 / 30); await new Promise(r => setTimeout(r, 400));
      const closed = !A.open && document.getElementById('av597').hidden && !document.body.classList.contains('av597Open');
      if (G.player.vehicle) G.leaveCar(true);
      MBD.teleport(312, -150, Math.PI); MBD.sim(10, 1 / 30);
      const x0 = MBD.state.x, z0 = MBD.state.z;
      MBD.keys.add('KeyW'); MBD.sim(36, 1 / 30); MBD.keys.delete('KeyW'); MBD.sim(4, 1 / 30);
      const moved = Math.hypot(MBD.state.x - x0, MBD.state.z - z0);
      let carErr = null, entered = false, left = false, seated = null;
      try {
        const vs = (MBD.vehicles() || []).filter(v => v && !v.spec?.air && !v.spec?.boat);
        const v = vs.sort((a, c) => Math.hypot(a.x - G.player.x, a.z - G.player.z) - Math.hypot(c.x - G.player.x, c.z - G.player.z))[0];
        if (!v) throw new Error('sem carro');
        MBD.teleport(v.x + 2.2, v.z + 0.4, 0); MBD.sim(6, 1 / 30);
        MBD.enterCar(v); MBD.sim(20, 1 / 30);
        entered = !!G.player.vehicle;
        const C = A.avatars[G.hero.id];
        seated = C && C.legs && C.legs[0] ? +C.legs[0].hip.rotation.x.toFixed(2) : null;
        G.leaveCar(true); MBD.sim(12, 1 / 30);
        left = !G.player.vehicle;
      } catch (e) { carErr = e.message; }
      const d = A.debug();
      return { wasOpen, closed, moved: +moved.toFixed(2), paused: !!G.paused, entered, left, carErr, seated, hero: d.heroId, customVis: d.custom && d.custom.visible };
    });
    ok(cl.wasOpen && cl.closed, L + ' botão × fecha o Estúdio ' + J({ wasOpen: cl.wasOpen, closed: cl.closed }));
    ok(cl.moved > 1.2 && !cl.paused, L + ' controles livres depois de fechar (avatar anda ' + cl.moved + ' m)');
    ok(!cl.carErr && cl.entered && cl.left && cl.hero === 'custom_f' && cl.customVis, L + ' entrar e sair do carro com o avatar customizável sem erro ' + J({ entered: cl.entered, left: cl.left, err: cl.carErr, seated: cl.seated, hero: cl.hero }));
    await shot(name, 'fechado');

    // ---------- persistência
    const saved = await ev(() => {
      const A = MBD.nov().get('avatares597');
      A.select('custom_m');
      A.setField('hair', 'bob', 'custom_m'); A.setField('hairColor', 'roxo', 'custom_m');
      A.setField('top', 'colete', 'custom_m'); A.setField('power', 'escudo', 'custom_m');
      A.setField('glasses', 'visor', 'custom_f');
      return { ls: localStorage.getItem(A.storeKey), key: A.storeKey, m: Object.assign({}, A.data.m), f: Object.assign({}, A.data.f), active: A.data.active, hero: MBD.nov().get('re513').G.hero.id };
    });
    ok(saved.ls && saved.m.hair === 'bob' && saved.active === 'custom_m', L + ' escolhas gravadas no localStorage ' + J({ key: saved.key, hair: saved.m.hair, active: saved.active }));
    played = false; pre.length = 0;
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 1500000 });
    await sleep(1200);
    ok(!pre.some(u => /avatares597/.test(u)), L + ' após reload, avatares597.js continua fora da carga inicial');
    await play();
    const pers = await ev(() => {
      const A = MBD.nov().get('avatares597'); const G = MBD.nov().get('re513').G;
      MBD.sim(10, 1 / 30);
      const d = A.debug();
      return { hero: G.hero.id, active: d.active, m: d.m, f: d.f, rejected: d.rejected, custom: d.custom || null, kind: G.powers.kind };
    });
    ok(pers.hero === 'custom_m' && pers.m.hair === 'bob' && pers.m.hairColor === 'roxo' && pers.m.top === 'colete' && pers.m.power === 'escudo' && pers.f.glasses === 'visor' && pers.custom && pers.custom.hair === 'bob' && pers.custom.top === 'colete', L + ' persistência após reload: visual e avatar Masculino mantidos ' + J({ hero: pers.hero, hair: pers.m.hair, top: pers.m.top, power: pers.m.power, glassesF: pers.f.glasses, meshHair: pers.custom && pers.custom.hair }));

    const tam = await ev((saved) => {
      const A = MBD.nov().get('avatares597');
      const o = JSON.parse(saved.ls);
      o.sig = '0000000000000000';
      localStorage.setItem(saved.key, JSON.stringify(o));
      const okA = A.reloadFromStorage();
      const a = { aceito: okA, rejected: A.rejected, hair: A.data.m.hair };
      const o2 = JSON.parse(saved.ls);
      o2.d.m.hair = 'cabelo_invasor';
      localStorage.setItem(saved.key, JSON.stringify(o2));
      const okB = A.reloadFromStorage();
      const b = { aceito: okB, rejected: A.rejected, hair: A.data.m.hair };
      localStorage.setItem(saved.key, saved.ls);
      const okC = A.reloadFromStorage();
      return { a, b, restaurado: okC, hair: A.data.m.hair, active: A.data.active };
    }, saved);
    ok(!tam.a.aceito && tam.a.hair !== 'bob', L + ' save adulterado (assinatura inválida) rejeitado ' + J(tam.a));
    ok(!tam.b.aceito && tam.b.hair !== 'cabelo_invasor', L + ' save adulterado (opção fora da whitelist) rejeitado ' + J(tam.b));
    ok(tam.restaurado && tam.hair === 'bob', L + ' save íntegro volta a ser aceito ' + J({ hair: tam.hair, active: tam.active }));

    let mem = await ev(() => { if (window.gc) window.gc(); const G = MBD.nov().get('re513').G; return { heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, tex: G.renderer.info.memory.textures, geo: G.renderer.info.memory.geometries }; });
    for (let k = 0; k < 3 && mem.heap >= 400; k++) { await sleep(4000); mem = await ev(() => { if (window.gc) { window.gc(); window.gc(); } const G = MBD.nov().get('re513').G; return { heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, tex: G.renderer.info.memory.textures, geo: G.renderer.info.memory.geometries }; }); }
    ok(mem.tex < 400, L + ' texturas < 400 (' + mem.tex + ')');
    ok(mem.heap !== null && mem.heap < 400, L + ' heap < 400 MB (' + mem.heap + ' MB), geometrias ' + mem.geo);
    ok(errs.length === e0, L + ' 0 erros de console ' + J(errs.slice(e0)));
    ok(http.length === h0, L + ' 0 HTTP 4xx/5xx ' + J(http.slice(h0)));
  }
  await b.close();
  console.log('RESULTADO t597 ' + TAG + ': ' + oks + ' OK, ' + fails.length + ' falhas');
  if (fails.length) { for (const f of fails) console.log('  - ' + f); process.exit(1); }
})().catch(e => { console.error('ERRO', e); process.exit(2); });
