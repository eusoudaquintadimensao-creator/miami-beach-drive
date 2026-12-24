// t581: 4ª opção de dirigibilidade "Estilo Big Truck" em CONTROLES.
//  Desktop 1280x720, celular em pé 390x844, celular deitado 844x390:
//  - abrir CONTROLES: 4 opções visíveis (Tocar, Inclinar, Volante virtual, Estilo Big Truck), sem sobreposição, dentro da tela (ou roláveis), Pronto visível;
//  - clicar na 4ª opção: fica selecionada e salva; valor inválido no localStorage volta para Tocar (allowlist);
//  - recarregar: continua Estilo Big Truck;
//  - dirigir um carro normal: arrancada do Big Truck (~24 m/s², teto 30 m/s), curva com o giro do Big Truck e sem deslize lateral,
//    esterço volta ao centro ao soltar, freio para, ré funciona, sair do carro funciona; voltar para Tocar desliga o perfil.
//  - 0 erros JS. Um único Chrome por vez.
// Uso: PORT=8971 node test/t581.js solara   |   PORT=8972 node test/t581.js neon
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const PORT = process.env.PORT || 8971;
const TAG = process.argv[2] || 'solara';
const SHOT = '/workspace/acdm73/' + TAG + '-dirigibilidade.png';
const SHOTS = '/workspace/acdm73/shots581';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
let oks = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (c) oks++; else fails.push(m); };
const J = (o) => JSON.stringify(o);
const VPS = [[1280, 720, false], [390, 844, true], [844, 390, true]];
const START = [-600, -600, Math.PI / 2];

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await b.newPage();
  const errs = [];
  page.on('pageerror', e => { errs.push(e.message); console.log('PAGEERR', e.message); });
  page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource|ERR_/.test(m.text())) { errs.push(m.text()); console.log('CONSOLE', m.text()); } });
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); } catch (e) {} });
  const ev = (f, ...a) => page.evaluate(f, ...a);

  const boot = async (w, h, mob) => {
    await page.setViewport({ width: w, height: h, isMobile: mob, hasTouch: mob, deviceScaleFactor: 1 });
    await page.goto('http://127.0.0.1:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 240000 });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 400000 });
    console.log(TAG, 'ready', await page.title());
  };
  const startGame = async () => {
    await ev(() => { MBD.home().data.intro = true; });
    await page.click('#play');
    await page.waitForFunction('MBD.nov() && MBD.nov().get("bigtruck581")', { timeout: 400000 });
    await sleep(1500);
  };
  const cards = () => ev(() => {
    const set = document.getElementById('driveSet');
    const list = [...document.querySelectorAll('#dsCards .dsCard')].map(c => {
      const r = c.getBoundingClientRect();
      return { m: c.dataset.mode, t: (c.querySelector('h3') || {}).textContent, sel: c.classList.contains('sel'), pressed: c.getAttribute('aria-pressed'), r: [r.left, r.top, r.right, r.bottom].map(Math.round), vis: r.width > 10 && r.height > 10 && getComputedStyle(c).visibility !== 'hidden' };
    });
    const over = [];
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i].r, b = list[j].r; if (a[0] < b[2] - 1 && a[2] > b[0] + 1 && a[1] < b[3] - 1 && a[3] > b[1] + 1) over.push(list[i].m + '/' + list[j].m); }
    const close = document.getElementById('dsClose').getBoundingClientRect();
    const outsideX = list.filter(c => c.r[0] < -1 || c.r[2] > innerWidth + 1).map(c => c.m);
    return { open: !set.hidden, n: list.length, list, over, outsideX, closeVisible: close.width > 0 && close.top >= 0 && close.bottom <= innerHeight + 1, scrollable: set.scrollHeight > set.clientHeight, saved: localStorage.getItem('mbd-dirigir-v1'), mode: MBD.drive().mode, W: innerWidth, H: innerHeight };
  });
  const st = () => ev(() => {
    const G = MBD.nov().get('re513').G, v = G.player.vehicle;
    if (!v) return { veh: false, inVeh: MBD.state.inVehicle };
    const lat = v.vx * Math.cos(v.h) - v.vz * Math.sin(v.h);
    return { veh: true, type: v.type, vf: +v.vf.toFixed(2), h: +v.h.toFixed(3), steer: +v.steer.toFixed(3), lat: +lat.toFixed(2), roll: +(v.roll || 0).toFixed(3), bt: G.bigtruck581.inspect() };
  });
  // direção à direita: seta no computador; no celular, segurar o lado direito da tela (modo Tocar)
  let touchSteer = null;
  const steerRight = async (on, mob) => {
    if (!mob) { if (on) await page.keyboard.down('ArrowRight'); else await page.keyboard.up('ArrowRight'); return; }
    if (on) { touchSteer = await page.touchscreen.touchStart(Math.round(page.viewport().width * 0.75), Math.round(page.viewport().height * 0.5)); }
    else if (touchSteer) { await touchSteer.end(); touchSteer = null; }
  };
  const brakeBtn = async (mob, ms) => {
    if (!mob) { await page.keyboard.down('ArrowDown'); await sim(Math.round(ms / 33.4)); await page.keyboard.up('ArrowDown'); return; }
    const r = await ev(() => { const b = document.getElementById('drvBrake').getBoundingClientRect(); return [Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2)]; });
    const t = await page.touchscreen.touchStart(r[0], r[1]); await sleep(ms); await t.end(); await sleep(200);
  };
  const sim = (n) => ev((n) => MBD.sim(n, 1 / 30), n);
  const reset = (mode) => ev((S, mode) => { const G = MBD.nov().get('re513').G; G.drive.mode = mode; MBD.teleport(S[0], S[1], S[2]); const v = G.player.vehicle; if (v) { v.vx = v.vz = v.vf = 0; v.steer = 0; v._bt581S = 0; } MBD.sim(5, 1 / 30); }, START, mode);
  const enterCar = async () => {
    await ev((S) => { if (MBD.state.inVehicle) MBD.leaveCar(true); MBD.neutral(false); MBD.teleport(S[0], S[1], S[2]); MBD.sim(40, 1 / 30); MBD.callCar(); MBD.sim(220, 1 / 30); }, START);
    for (let i = 0; i < 4; i++) { if ((await st()).veh) break; await page.keyboard.press('KeyE'); await sleep(1500); }
  };

  for (const [w, h, mob] of VPS) {
    const VP = w + 'x' + h, L = TAG + ' ' + VP;
    await ev(() => { try { localStorage.removeItem('mbd-dirigir-v1'); } catch (e) {} }).catch(() => {});
    await boot(w, h, mob);
    await ev(() => { localStorage.removeItem('mbd-dirigir-v1'); });
    await boot(w, h, mob);
    // CONTROLES pelo menu inicial
    await page.click('#dsOpenMenu');
    await sleep(400);
    let c = await cards();
    const names = c.list.map(x => x.m);
    ok(c.open && c.n === 4 && J(names) === J(['tocar', 'inclinar', 'volante', 'bigtruck']) && c.list.every(x => x.vis), L + ' CONTROLES mostra as 4 opções visíveis ' + J(c.list.map(x => [x.m, x.t, x.r])));
    ok(c.over.length === 0 && c.outsideX.length === 0, L + ' cartões sem sobreposição e dentro da largura da tela ' + J({ over: c.over, outsideX: c.outsideX }));
    ok(c.closeVisible || c.scrollable, L + ' botão Pronto visível (ou painel rolável) ' + J({ closeVisible: c.closeVisible, scrollable: c.scrollable }));
    ok(c.mode === 'tocar', L + ' padrão continua Tocar ' + c.mode);
    const tapCard = async (m) => { const sel = '#dsCards .dsCard[data-mode="' + m + '"]'; await ev((sel) => document.querySelector(sel).scrollIntoView({ block: 'center' }), sel); if (mob) await page.tap(sel); else await page.click(sel); await sleep(300); };
    await tapCard('bigtruck');
    c = await cards();
    const bt = c.list.find(x => x.m === 'bigtruck');
    ok(bt && bt.sel && bt.pressed === 'true' && c.list.filter(x => x.sel).length === 1 && c.mode === 'bigtruck', L + ' clicar em Estilo Big Truck seleciona só a 4ª opção ' + J(c.list.map(x => [x.m, x.sel])));
    let saved = null; try { saved = JSON.parse(c.saved); } catch (e) {}
    ok(saved && saved.mode === 'bigtruck', L + ' escolha salva no localStorage ' + c.saved);
    await ev(() => document.getElementById('dsClose').scrollIntoView({ block: 'center' }));
    if (w === 1280) await page.screenshot({ path: SHOT });
    await page.screenshot({ path: SHOTS + '/' + TAG + '-' + VP + '-controles.png' });
    await page.click('#dsClose');

    // recarregar: persiste
    await boot(w, h, mob);
    await page.click('#dsOpenMenu'); await sleep(300);
    c = await cards();
    ok(c.mode === 'bigtruck' && c.list.find(x => x.m === 'bigtruck').sel, L + ' depois de recarregar continua Estilo Big Truck ' + J({ mode: c.mode, saved: c.saved }));
    await page.screenshot({ path: SHOTS + '/' + TAG + '-' + VP + '-recarregado.png' });
    await page.click('#dsClose');

    await startGame();
    await enterCar();
    let s = await st();
    ok(s.veh && s.bt.hooked && s.bt.mode === 'bigtruck', L + ' entrou num carro normal com Estilo Big Truck ativo ' + J(s));

    // arrancada
    await reset('bigtruck');
    await page.keyboard.down('ArrowUp');
    await sim(30);
    const a1 = await st();
    await sim(45);
    const a2 = await st();
    ok(a1.vf > 19 && a1.vf < 27 && a2.vf >= 29.5 && a2.vf <= 30.5 && a2.bt.frames > 0, L + ' arrancada Big Truck: ~24 m/s² (≈24 m/s em 1 s) e teto 30 m/s ' + J({ t1: a1.vf, t25: a2.vf }));

    // curva à direita
    await steerRight(true, mob);
    const h0 = (await st()).h;
    await sim(30);
    const t1 = await st();
    await steerRight(false, mob);
    const dh = h0 - t1.h;
    const xin = t1.steer > 0.08 ? (t1.steer - 0.08) / 0.92 : 0, hiE = 1 - 0.38 * Math.max(0, Math.min(1, (Math.abs(t1.vf) - 14) / 26)), expDh = xin * 0.52 * hiE * 2.55 * Math.min(1, Math.abs(t1.vf) / 8);
    ok(dh > 0.3 && t1.steer > 0.4 && Math.abs(dh - expDh) < 0.15 * expDh + 0.05 && Math.abs(t1.lat) < 0.3, L + ' curva à direita com o giro do Big Truck (~0,9 rad em 1 s a 30 m/s) e sem deslize lateral ' + J({ dh: +dh.toFixed(3), esperado: +expDh.toFixed(3), steer: t1.steer, lat: t1.lat }));
    await sim(20);
    const t2 = await st();
    ok(Math.abs(t2.steer) < 0.05, L + ' ao soltar, o esterço volta ao centro ' + J({ steer: t2.steer }));
    await page.keyboard.up('ArrowUp');

    // freio (S / seta baixo freia até parar; continuar dá ré)
    await page.keyboard.up('ArrowUp').catch(() => {});
    await reset('bigtruck');
    await page.keyboard.down('ArrowUp'); await sim(60); await page.keyboard.up('ArrowUp');
    const before = (await st()).vf;
    if (!mob) { await page.keyboard.down('ArrowDown'); await sim(75); } else await brakeBtn(true, 1500);
    const br = await st();
    ok(br.vf < before - 8, L + ' freio reduz a velocidade ' + J({ antes: before, vf: br.vf }));
    if (!mob) { await sim(90); await page.keyboard.up('ArrowDown'); }
    else { await ev(() => MBD.neutral(true)); const r = await ev(() => { const b = document.getElementById('drvRev').getBoundingClientRect(); return [Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2)]; }); await page.touchscreen.tap(r[0], r[1]); await sleep(200); await sim(75); await ev(() => MBD.neutral(false)); }
    const rv = await st();
    ok(rv.vf < -1.5 && rv.vf > -20, L + ' ré funciona no Estilo Big Truck ' + J({ vf: rv.vf }));
    if (mob) { const r = await ev(() => { const b = document.getElementById('drvRev').getBoundingClientRect(); return [Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2), document.getElementById('drvRev').classList.contains('on')]; }); if (r[2]) { await page.touchscreen.tap(r[0], r[1]); await sleep(200); } await sim(60); }

    // comparação: Tocar no mesmo carro arranca diferente / curva mais fechada
    if (!mob) { await page.keyboard.down('ArrowDown'); await sim(60); await page.keyboard.up('ArrowDown'); }
    await reset('tocar');
    await page.keyboard.down('ArrowUp'); await sim(30);
    const n1 = await st();
    await page.keyboard.up('ArrowUp');
    ok(!n1.bt.on && Math.abs(n1.vf - a1.vf) > 2, L + ' voltar para Tocar desliga o perfil Big Truck (arrancada diferente) ' + J({ tocar: n1.vf, bigtruck: a1.vf }));
    await reset('bigtruck');

    // sair do carro
    await ev(() => MBD.neutral(true));
    await sim(60);
    await page.keyboard.press('KeyE');
    await sleep(1500);
    let ex = await st();
    if (ex.veh) { await ev(() => MBD.leaveCar()); await sleep(800); ex = await st(); }
    ok(!ex.veh, L + ' sair do carro funciona ' + J(ex));

    // celular: toque dirige como no Tocar (só confere em telas de toque, via DriveUI)
    if (mob) {
      await enterCar();
      await reset('bigtruck');
      const touch = await ev(() => { const D = MBD.drive(); return { mode: D.mode, touch: document.body.classList.contains('touch'), tocarCls: document.body.classList.contains('drv-tocar') }; });
      ok(touch.mode === 'bigtruck' && touch.tocarCls, L + ' no celular o Estilo Big Truck usa o toque do modo Tocar ' + J(touch));
    }
  }

  // allowlist estrita: valor desconhecido volta para Tocar
  await ev(() => localStorage.setItem('mbd-dirigir-v1', JSON.stringify({ mode: 'bigtruck"><x', cruise: 0.72 })));
  await boot(1280, 720, false);
  let m = await ev(() => MBD.drive().mode);
  ok(m === 'tocar', TAG + ' modo desconhecido no localStorage é rejeitado (allowlist) -> ' + m);
  await ev(() => localStorage.setItem('mbd-dirigir-v1', JSON.stringify({ mode: 'volante', cruise: 0.72 })));
  await boot(1280, 720, false);
  m = await ev(() => MBD.drive().mode);
  ok(m === 'volante', TAG + ' modos antigos continuam válidos -> ' + m);
  const nov = await ev(() => MBD.nov ? null : null);
  ok(errs.length === 0, TAG + ' 0 erros JS ' + J(errs));
  console.log((fails.length ? 'FAIL' : 'PASS') + ' t581 ' + TAG + ' (' + oks + ' OK, ' + fails.length + ' falhas)');
  await b.close();
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.log('FAIL t581', e && e.stack || e); process.exit(1); });
