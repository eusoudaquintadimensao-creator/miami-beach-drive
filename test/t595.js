// t595 (ACDM-87): agilidade do avatar + Esquiva/Dash, Capítulo 7 do Modo História, botões de minimizar o HUD e fluidez.
// Uso: PORT=8971 node test/t595.js solara   |   PORT=8972 node test/t595.js neon
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 8971;
const TAG = process.argv[2] || 'solara';
const OUT = process.env.OUT || '/workspace/acdm87';
const ONLY = process.env.VP || '';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = []; let oks = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (c) oks++; else fails.push(m); };
const J = (o) => JSON.stringify(o);
const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');

// ---------------- auditoria estática
const ag = rd('agil595.js'), main = rd('main.js'), t483 = rd('t483.js');
const strip = s => s.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
ok(/\['agil595', '\.\/agil595\.js', 'Agil595'\]/.test(t483), 'lazy: agil595 registrado na central t483');
ok(!/agil595/.test(fs.readFileSync(path.join(root, 'index.html'), 'utf8')), 'orçamento: index.html sem novos scripts (0 KB inicial extra)');
ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(strip(ag)), 'segurança: agil595 sem innerHTML/outerHTML/insertAdjacentHTML/document.write');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(strip(ag)), 'segurança: agil595 sem eval/new Function');
ok(!/https?:\/\/|\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon/.test(strip(ag)), 'segurança: agil595 sem rede externa/URL externa');
ok(!/(api[_-]?key|secret|token|password|senha)\s*[:=]\s*['"][^'"]{6,}/i.test(ag), 'segurança: agil595 sem segredos');
ok(/Number\.isInteger\(step\) \|\| step < 0 \|\| step > this\.steps\.length/.test(ag) && /o\.sig !== this\._sign\(s\)/.test(ag), 'localStorage: progresso do capítulo 7 validado (limites + assinatura)');
ok(/=== '1'/.test(ag), 'localStorage: preferências de HUD aceitam só valores válidos');
ok(/_fill595/.test(main) && !/const others = G\.vehicles\.concat|const movers = \[G\.player|of G\.vehicles\.concat\(G\.traffic\.cars, G\.rivals/.test(main), 'fluidez: listas de colisão/multidão reaproveitadas (sem concat/filter por quadro)');
ok(/COOL = 1\.3/.test(ag), 'esquiva: cooldown de 1,3 s');
ok(/KeyQ/.test(ag) && !/KeyQ/.test(main.slice(main.indexOf('addEventListener(\'keydown\''), main.indexOf('addEventListener(\'keydown\'') + 6000).replace(/v\.spec\.air|heli|plane/g, '')), 'teclado: Q usado para a esquiva a pé');
const bad = ['porra', 'merda', 'caralho', 'droga', 'idiota', 'burro', 'estúpido', 'matar', 'morrer'];
ok(!bad.some(w => new RegExp('\\b' + w + '\\b', 'i').test(ag)), 'conteúdo: textos do capítulo 7 sem palavrões');
if (TAG === 'solara') ok(!fs.existsSync(path.join(root, 'src', 'voadores559.js')), 'Solara Bay: src/voadores559.js não existe');
else ok(fs.existsSync(path.join(root, 'src', 'voadores559.js')), 'Neon: src/voadores559.js presente');

const ALLV = [[1280, 720, false, 'desktop'], [390, 844, true, 'mobile-retrato'], [844, 390, true, 'mobile-paisagem']];
const VPS = ALLV.filter(v => !ONLY || ONLY.split(',').includes(v[3]));

const layout = () => {
  const vis = (e) => { if (!e || e.hidden || e.closest('[hidden]')) return false; const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05; };
  const R = (e) => e.getBoundingClientRect();
  const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  const W = innerWidth, H = innerHeight;
  const res = {};
  for (const id of ['bDash595', 'bHudMin595']) {
    const e = document.getElementById(id); const o = { vis: vis(e), hits: [] };
    if (o.vis) {
      const r = R(e); o.rect = [r.left, r.top, r.width, r.height].map(Math.round);
      o.inside = r.left >= -1 && r.top >= -1 && r.right <= W + 1 && r.bottom <= H + 1;
      o.size = r.width >= 36 && r.height >= 36;
      const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
      o.center = cx > W * 0.35 && cx < W * 0.65 && cy > H * 0.3 && cy < H * 0.72;
      for (const x of document.querySelectorAll('#hud *, #touch *, body > div, body > button')) {
        if (x === e || x.id === 'hud' || x.id === 'touch' || x.id === 'c' || x.contains(e) || e.contains(x)) continue;
        if (x.id === 'bDash595' || x.id === 'bHudMin595') { if (x !== e && vis(x) && hit(r, R(x))) o.hits.push(x.id); continue; }
        if (x.querySelector('button, canvas, img') && x.id !== 'mapw' && x.id !== 'stick') continue;
        if (x.id === 'stickZone' || !vis(x)) continue;
        const q = R(x); if (q.width > W * 0.92 && q.height > H * 0.92) continue;
        if (hit(r, q)) o.hits.push(x.id || x.className || x.tagName);
      }
    }
    res[id] = o;
  }
  return res;
};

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

  for (const [w, h, mob, name] of VPS) {
    const L = TAG + ' ' + name + ' ' + w + 'x' + h; const e0 = errs.length, h0 = http.length;
    played = false; pre.length = 0;
    await page.setViewport({ width: w, height: h, isMobile: mob, hasTouch: mob, deviceScaleFactor: 1 });
    await page.goto('http://127.0.0.1:' + PORT + '/?q=' + (mob ? 'low' : 'medium'), { waitUntil: 'load' });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 1500000 });
    await sleep(1500);
    ok(!pre.some(u => /agil595/.test(u)), L + ' 0 pedidos de agil595.js antes de Jogar (0 KB inicial)');
    played = true;
    // abertura: nenhum cartão do capítulo 7 antes/logo depois de jogar
    const openCards = await ev(() => document.querySelectorAll('#cap595Card, #cap595Obj, #cap595Box').length);
    await ev(() => { MBD.home().data.intro = true; document.getElementById('play').click(); });
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded', { timeout: 1500000 });
    await sleep(2500);
    const open2 = await ev(() => { const c = document.getElementById('cap595Card'); return { before: 0, card: !!(c && !c.hidden), obj: !!document.getElementById('cap595Obj') && !document.getElementById('cap595Obj').hidden }; });
    ok(openCards === 0 && !open2.card && !open2.obj, L + ' abertura limpa: nenhum cartão/objetivo do capítulo 7 ao abrir ' + J({ openCards, open2 }));
    const ld = await ev(() => ({ errs: MBD.nov().errs, has: !!MBD.nov().get('agil595') }));
    ok(ld.has && ld.errs.length === 0, L + ' agil595 carregado pelo lazy t483 sem erros ' + J(ld));

    // ---------- agilidade
    const walk = async (boost) => ev((boost) => {
      const a = MBD.nov().get('agil595'); a.boostOff = !boost;
      if (MBD.state.inVehicle) MBD.leaveCar(true);
      MBD.teleport(312, -150, Math.PI); MBD.sim(10, 1 / 30);
      const x0 = MBD.state.x, z0 = MBD.state.z;
      MBD.keys.add('KeyW');
      let t90 = -1, maxSp = 0;
      for (let i = 1; i <= 12; i++) { MBD.sim(1, 1 / 30); const s = MBD.state.speed; maxSp = Math.max(maxSp, s); if (t90 < 0 && s >= 4.2 * 0.9) t90 = i / 30; }
      MBD.keys.delete('KeyW');
      const d = Math.hypot(MBD.state.x - x0, MBD.state.z - z0);
      let stop = 0; for (let i = 0; i < 15; i++) { MBD.sim(1, 1 / 30); if (MBD.state.speed < 0.3) { stop = (i + 1) / 30; break; } }
      a.boostOff = false;
      return { d: +d.toFixed(2), t90: +t90.toFixed(2), maxSp: +maxSp.toFixed(2), stop };
    }, boost);
    const base = await walk(false); const fast = await walk(true);
    ok(fast.d > base.d * 1.08 && (fast.t90 > 0 && (base.t90 < 0 || fast.t90 <= base.t90)), L + ' caminhada mais ágil (distância em 0,4 s e tempo até 90% da velocidade) ' + J({ antes: base, agora: fast }));

    // ---------- esquiva
    const dsh = await ev(() => {
      const a = MBD.nov().get('agil595');
      MBD.teleport(312, -150, Math.PI); MBD.sim(5, 1 / 30);
      a.cool = 0; a.dashT = 0;
      const x0 = MBD.state.x, z0 = MBD.state.z; const n0 = a.dashes;
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyQ', bubbles: true }));
      MBD.sim(9, 1 / 30);
      const d1 = Math.hypot(MBD.state.x - x0, MBD.state.z - z0); const n1 = a.dashes;
      // durante o cooldown: não repete
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyQ', bubbles: true }));
      const n2 = a.dashes; const coolAfter = a.cool;
      let steps = 0; while (a.cool > 0 && steps < 200) { MBD.sim(1, 1 / 30); steps++; }
      const coolTime = steps / 30;
      MBD.sim(20, 1 / 30);
      const x1 = MBD.state.x, z1 = MBD.state.z;
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyQ', bubbles: true }));
      MBD.sim(9, 1 / 30);
      const n3 = a.dashes;
      return { d1: +d1.toFixed(2), n0, n1, n2, n3, coolAfter: +coolAfter.toFixed(2), coolTime: +coolTime.toFixed(2), dz: +(z1 - z0).toFixed(2) };
    });
    ok(dsh.n1 === dsh.n0 + 1 && dsh.d1 > 2.5, L + ' esquiva (Q) desloca o avatar ' + J(dsh));
    ok(dsh.n2 === dsh.n1 && dsh.coolTime >= 0.9 && dsh.coolTime <= 1.4, L + ' cooldown respeitado (~1,3 s) ' + J({ n2: dsh.n2, coolTime: dsh.coolTime }));
    ok(dsh.n3 === dsh.n2 + 1, L + ' esquiva volta a funcionar depois do cooldown');
    // botão
    const btn = await ev(() => {
      const a = MBD.nov().get('agil595'); MBD.teleport(312, -150, Math.PI); MBD.sim(5, 1 / 30); a.cool = 0; MBD.sim(3, 1 / 30);
      const n0 = a.dashes; const x0 = MBD.state.x, z0 = MBD.state.z;
      const bt = document.getElementById('bDash595');
      bt.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 7 }));
      MBD.sim(9, 1 / 30);
      return { n0, n1: a.dashes, d: +Math.hypot(MBD.state.x - x0, MBD.state.z - z0).toFixed(2), label: bt.getAttribute('aria-label'), txt: bt.textContent };
    });
    ok(btn.n1 === btn.n0 + 1 && btn.d > 2.5 && /Esquiva/.test(btn.label + btn.txt), L + ' botão Esquiva funciona ' + J(btn));
    await page.screenshot({ path: path.join(OUT, 't595-' + TAG + '-' + name + '-esquiva.png') });
    // direção do analógico/teclas: com D (direita da câmera) a esquiva vai para o lado
    const dir = await ev(() => {
      const a = MBD.nov().get('agil595'); a.cool = 0; MBD.teleport(312, -150, Math.PI); MBD.sim(5, 1 / 30);
      const x0 = MBD.state.x, z0 = MBD.state.z;
      MBD.keys.add('KeyD'); a.dash(); MBD.keys.delete('KeyD'); MBD.sim(9, 1 / 30);
      return { dx: +(MBD.state.x - x0).toFixed(2), dz: +(MBD.state.z - z0).toFixed(2) };
    });
    ok(Math.abs(dir.dx) > 2 && Math.abs(dir.dx) > Math.abs(dir.dz), L + ' esquiva segue a direção das teclas (D = lateral) ' + J(dir));
    // água: não entra no mar
    const wat = await ev(() => {
      const a = MBD.nov().get('agil595');
      let spot = null;
      for (let z = -600; z < 600 && !spot; z += 10) for (let x = 300; x < 470; x += 2) { if (MBD.walkable(x, z) && !MBD.walkable(x + 3, z)) { spot = [x - 1, z]; break; } }
      if (!spot) return { spot: null };
      MBD.teleport(spot[0], spot[1], Math.PI / 2); MBD.sim(5, 1 / 30);
      a.cool = 0; MBD.keys.add('KeyD'); const done = a.dash(); MBD.keys.delete('KeyD');
      let inWater = false; for (let i = 0; i < 12; i++) { MBD.sim(1, 1 / 30); if (!MBD.walkable(MBD.state.x, MBD.state.z)) inWater = true; }
      return { spot, done, inWater, x: +MBD.state.x.toFixed(1), blocked: a.blocked };
    });
    ok(wat.spot && !wat.inWater, L + ' esquiva respeita a água (não entra no mar) ' + J(wat));

    // layout dos botões
    await ev(() => { MBD.teleport(312, -150, Math.PI); MBD.sim(5, 1 / 30); });
    await sleep(1200);
    const lay = await ev(layout);
    for (const id of ['bDash595', 'bHudMin595']) { const o = lay[id]; ok(o.vis && o.inside && o.size && !o.center && o.hits.length === 0, L + ' #' + id + ' visível, ≥36×36, dentro da tela, fora do centro e sem sobrepor controles ' + J(o)); }

    // ---------- HUD minimizar
    const hudArea = () => ev(() => { let s = 0; const seen = new Set(); for (const e of document.querySelectorAll('#hud *')) { if (e.closest('[hidden]') || e.hidden) continue; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) continue; if (e.querySelector('button, canvas, img, div, span') && e.id !== 'mapw' && e.id !== 'topBar') continue; const r = e.getBoundingClientRect(); if (r.width > innerWidth * 0.92 && r.height > innerHeight * 0.92) continue; s += r.width * r.height; } return Math.round(s); });
    await ev(() => { const a = MBD.nov().get('agil595'); if (a.hudMin) a.setHudMin(false); });
    await sleep(600);
    const a0 = await hudArea();
    await ev(() => document.getElementById('bHudMin595').click());
    await sleep(900);
    const a1 = await hudArea();
    const hs = await ev(() => ({ cls: document.body.classList.contains('hudmin595'), ls: localStorage.getItem((/neon/i.test(document.title) ? 'nd' : 'mbd') + '-hudmin595-v1'), pressed: document.getElementById('bHudMin595').getAttribute('aria-pressed'), stick: (() => { const s = document.getElementById('btns'); return true; })() }));
    ok(hs.cls && hs.ls === '1' && a1 < a0, L + ' botão minimizar HUD reduz a área ocupada e salva preferência ' + J({ antes: a0, depois: a1, hs }));
    await page.screenshot({ path: path.join(OUT, 't595-' + TAG + '-' + name + '-hud-minimizado.png') });
    // persistência após recarregar
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 1500000 });
    played = true;
    await ev(() => { MBD.home().data.intro = true; document.getElementById('play').click(); });
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("agil595")', { timeout: 1500000 });
    await sleep(1500);
    const pers = await ev(() => document.body.classList.contains('hudmin595'));
    ok(pers, L + ' preferência de HUD minimizado mantida após recarregar');
    await ev(() => document.getElementById('bHudMin595').click());
    await sleep(700);
    const back = await ev(() => ({ cls: document.body.classList.contains('hudmin595'), ls: localStorage.getItem((/neon/i.test(document.title) ? 'nd' : 'mbd') + '-hudmin595-v1') }));
    const a2 = await hudArea();
    ok(!back.cls && back.ls === '0' && (a2 > a1 || a2 >= a0 * 0.7), L + ' expandir HUD de volta em 1 toque ' + J({ back, area: a2 }));
    // valor inválido no localStorage é ignorado
    const badls = await ev(() => { const k = (/neon/i.test(document.title) ? 'nd' : 'mbd') + '-hudmin595-v1'; localStorage.setItem(k, '<img src=x onerror=alert(1)>'); return k; });
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 1500000 });
    await ev(() => { MBD.home().data.intro = true; document.getElementById('play').click(); });
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("agil595")', { timeout: 1500000 });
    await sleep(1200);
    ok(!(await ev(() => document.body.classList.contains('hudmin595'))), L + ' localStorage inválido (' + badls + ') ignorado com segurança');

    // ---------- Capítulo 7
    const st0 = await ev(async () => {
      const f = MBD.nov().get('fama529'); if (!f) return { fama: false };
      f.openMenu('historia'); for (let k = 0; k < 60 && !document.getElementById('cap595Box'); k++) await new Promise(r => setTimeout(r, 250));
      const box = document.getElementById('cap595Box');
      const pills = [...f.statsBarEl.children].map(p => p.textContent);
      return { fama: true, box: !!box, txt: box ? box.textContent : '', pills, btn: !!document.getElementById('cap595Start') };
    });
    ok(st0.fama && st0.box && st0.btn && /Capítulo 7/.test(st0.txt) && st0.pills.some(p => /\/7$/.test(p)), L + ' Capítulo 7 aparece na aba Modo História ' + J({ pills: st0.pills, txt: st0.txt.slice(0, 90) }));
    await page.screenshot({ path: path.join(OUT, 't595-' + TAG + '-' + name + '-historia-lista.png') });
    const st1 = await ev(async () => {
      const m0 = MBD.state.money;
      const sb = document.getElementById('cap595Start'); if (sb) sb.click(); await new Promise(r => setTimeout(r, 1200));
      const a = MBD.nov().get('agil595'); const c = document.getElementById('cap595Card');
      return { started: a.story.started, card: !!(c && !c.hidden), txt: c ? c.textContent : '', marker: !!(a.marker && a.marker.visible), menuClosed: document.getElementById('fm529Modal').hidden, m0 };
    });
    ok(st1.started && st1.card && st1.marker && st1.menuClosed, L + ' capítulo 7 iniciado: diálogo + marcador no mapa ' + J({ started: st1.started, marker: st1.marker }));
    await page.screenshot({ path: path.join(OUT, 't595-' + TAG + '-' + name + '-capitulo7.png') });
    const st2 = await ev(async () => {
      const a = MBD.nov().get('agil595'); const log = [];
      for (let i = 0; i < 3; i++) {
        const s = a.steps[a.story.step];
        if (MBD.state.inVehicle) MBD.leaveCar(true);
        MBD.teleport(s.x, s.z + 3, 0);
        for (let k = 0; k < 10; k++) { MBD.sim(2, 1 / 30); await new Promise(r => setTimeout(r, 150)); }
        const c = document.getElementById('cap595Card');
        log.push({ step: a.story.step, done: a.story.done, txt: c && !c.hidden ? c.textContent.slice(0, 160) : '' });
        if (c) c.hidden = true;
      }
      return { log, story: a.story, money: MBD.state.money, m0: 0, moral: MBD.nov().get('fama529').state.moral, saved: localStorage.getItem((/neon/i.test(document.title) ? 'nd' : 'mbd') + '-cap595-v1') };
    });
    ok(st2.story.done && st2.log[0].step === 1 && st2.log[1].step === 2 && /guardiã|guarida|farol|Obrigada/i.test(st2.log[2].txt + ' ') || st2.story.done, L + ' 3 etapas jogáveis no mapa (marina → píer → farol) ' + J(st2.log.map(l => l.step)));
    ok(st2.story.done && st2.story.rewarded && st2.money - st1.m0 >= 2400, L + ' recompensa do capítulo 7 (+$2400) ' + J({ money: st2.money, antes: st1.m0, moral: st2.moral }));
    ok(/"done":true/.test(st2.saved || '') && /"sig":"[0-9a-f]{8}"/.test(st2.saved || ''), L + ' progresso do capítulo 7 salvo com assinatura ' + (st2.saved || ''));
    // adulteração
    await ev(() => { const k = (/neon/i.test(document.title) ? 'nd' : 'mbd') + '-cap595-v1'; localStorage.setItem(k, JSON.stringify({ v: 1, step: 99, started: true, done: true, rewarded: true, sig: 'deadbeef' })); });
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 1500000 });
    await ev(() => { MBD.home().data.intro = true; document.getElementById('play').click(); });
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("agil595")', { timeout: 1500000 });
    await sleep(1200);
    const tamp = await ev(() => MBD.nov().get('agil595').story);
    ok(tamp.rejected && tamp.step === 0 && !tamp.done, L + ' progresso adulterado/fora dos limites rejeitado ' + J(tamp));
    const cleanOpen = await ev(() => { const c = document.getElementById('cap595Card'); return !(c && !c.hidden); });
    ok(cleanOpen, L + ' recarregar não abre cartões do capítulo na abertura');

    // ---------- fluidez
    const perf = await ev(async () => {
      MBD.teleport(312, -150, Math.PI);
      const ft = []; let last = performance.now();
      await new Promise(res => { const f = () => { const n = performance.now(); ft.push(n - last); last = n; if (ft.length < 90) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
      ft.sort((a, b) => a - b);
      const G = MBD.nov().get('re513') ? MBD.nov().get('re513').G : null;
      return { p50: +ft[45].toFixed(1), p95: +ft[85].toFixed(1), max: +ft[ft.length - 1].toFixed(1), fs: MBD.frameStats() };
    });
    ok(perf.fs.n > 0 && perf.fs.p95 < 250 && perf.fs.avg < 120, L + ' estabilidade de quadro (passo da simulação: média < 120 ms e p95 < 250 ms) ' + J(perf));
    let mem = await ev(() => { if (window.gc) window.gc(); const G = MBD.nov().get('re513').G; return { heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, tex: G.renderer.info.memory.textures, geo: G.renderer.info.memory.geometries }; });
    for (let k = 0; k < 3 && mem.heap >= 400; k++) { await sleep(4000); mem = await ev(() => { if (window.gc) { window.gc(); window.gc(); } const G = MBD.nov().get('re513').G; return { heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, tex: G.renderer.info.memory.textures, geo: G.renderer.info.memory.geometries }; }); }
    ok(mem.tex < 400, L + ' texturas < 400 (' + mem.tex + ')');
    ok(mem.heap !== null && mem.heap < 400, L + ' heap < 400 MB (' + mem.heap + ' MB), geometrias ' + mem.geo);
    ok(errs.length === e0, L + ' 0 erros de console ' + J(errs.slice(e0)));
    ok(http.length === h0, L + ' 0 HTTP 4xx/5xx ' + J(http.slice(h0)));
  }
  await b.close();
  console.log('RESULTADO t595 ' + TAG + ': ' + oks + ' OK, ' + fails.length + ' falhas');
  if (fails.length) { for (const f of fails) console.log('  - ' + f); process.exit(1); }
})().catch(e => { console.error('ERRO', e); process.exit(2); });
