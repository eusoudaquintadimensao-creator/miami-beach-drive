// t505: Ilha dos Esportes — ponte alta (andável, barcos/jet skis passam por baixo), ilha com quadras e moradores jogando,
// futebol jogável: botão "Jogar futebol", chute (botão no celular / tecla K), gol conta no placar, IA chuta, tempo corre, Sair.
const puppeteer = require('puppeteer-core'); const fs = require('fs');
const PORT = process.env.PORT || 8811, KEY = process.env.KEYP || 'mbd', SHOTS = process.env.SHOTS || ''; const W = +process.argv[2] || 390, H = +process.argv[3] || 844, TAG = process.argv[4] || 'x';
const sleep = ms => new Promise(r => setTimeout(r, ms)); const fails = []; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
(async () => { const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await b.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message)); const touch = W < 900; await page.setViewport({ width: W, height: H, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 }); await page.evaluate((K) => localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })), KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 }); await page.evaluate(() => { MBD.home().data.intro = true; }); await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("esportes") && MBD.nov().get("esportes").built', { timeout: 240000 }); await sleep(500);
  const ev = (f, ...a) => page.evaluate(f, ...a);
  const shot = async (n) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: SHOTS + '/' + n + '-' + TAG + '.png' }); };
  const inf = await ev(() => MBD.nov().get('esportes').info()); ok(inf.pessoas >= 12 && inf.jets === 3 && inf.malhas <= 20, 'ilha, pessoas e jets ' + JSON.stringify(inf));
  const geo = await ev(async () => { const w = await import(new URL('src/world.js', location.href)); return { top: w.groundY(430, -364), deep: w.isWaterDeep(430, -364), isl: w.groundY(520, -360), walk: w.walkable(520, -360) && w.walkable(430, -364) && w.walkable(380, -364), ramp: w.groundY(383, -364), keep: w.inKeep(380, -364) }; });
  ok(geo.top > 7.5 && geo.deep && Math.abs(geo.isl - 0.7) < 0.05 && geo.walk && geo.ramp > 2 && geo.ramp < 6 && geo.keep, 'ponte alta andável, água livre embaixo, ilha andável ' + JSON.stringify(geo));
  // andar pela ponte até a ilha
  const walked = await ev(() => { MBD.setHour(10); MBD.teleport(376, -364, Math.PI / 2); MBD.sim(30, 1 / 30); const G = window.__G, p = G.player, ys = []; for (let x = 376; x < 500; x += 4) { p.x = x; p.z = -364; MBD.sim(6, 1 / 30); ys.push(+p.y.toFixed(1)); } MBD.sim(60, 1 / 30); return { ys: ys.filter((_, i) => i % 4 === 0), end: [Math.round(p.x), Math.round(p.z), +p.y.toFixed(2)] }; });
  ok(Math.max(...walked.ys) > 7.5 && Math.abs(walked.end[2] - 0.7) < 0.3, 'atravessa a ponte a pé até a ilha ' + JSON.stringify(walked));
  // jet ski passando debaixo da ponte
  const jet = await ev(() => { const S = MBD.nov().get('esportes'); MBD.teleport(381, -392, Math.atan2(65, 26)); let hit = null; for (let i = 0; i < 400 && !hit; i++) { MBD.sim(8, 1 / 30); for (const j of S.jets.slice(0, 2)) { const p = j.m.position; if (Math.abs(p.z + 364) < 2.5 && p.x > 394 && p.x < 466) hit = [+p.x.toFixed(1), +p.y.toFixed(2), +p.z.toFixed(1)]; } } window.__G.paused = true; return hit; });
  ok(!!jet && jet[1] < 1, 'jet ski passa debaixo da ponte ' + JSON.stringify(jet)); await sleep(8000); await shot('ponte-jetski'); await ev(() => { window.__G.paused = false; });
  // quadras com gente jogando: bolas se mexem
  const mv = await ev(() => { const S = MBD.nov().get('esportes'), a = Array.from(S.balls.instanceMatrix.array); MBD.sim(30, 1 / 30); const bb = S.balls.instanceMatrix.array; let d = 0; for (const k of [12, 13, 14, 28, 29, 30, 44, 45, 46]) d += Math.abs(bb[k] - a[k]); return d; });
  ok(mv > 0.5, 'moradores jogando nas quadras (bolas se movem ' + mv.toFixed(2) + ')');
  await ev(() => { MBD.teleport(472, -366, Math.PI / 2 + 0.12); window.__G.camPitch = 0.28; MBD.sim(90, 1 / 30); }); await sleep(8000); await shot('ilha-esportes');
  // futebol
  await ev(() => { MBD.teleport(522, -372, Math.PI); MBD.sim(30, 1 / 30); }); await sleep(600);
  const vis = await ev(() => !document.getElementById('fut505Play').hidden); ok(vis, 'botão "Jogar futebol" aparece perto do campo');
  await page.click('#fut505Play'); await sleep(300);
  const st = await ev(() => ({ m: MBD.nov().get('esportes').info().partida, kick: !document.getElementById('fut505Kick').hidden, exit: !document.getElementById('fut505Sair').hidden, sb: document.getElementById('fut505Placar').textContent }));
  ok(st.m && st.kick && st.exit, 'partida começa com chute, Sair e placar ' + JSON.stringify(st));
  const before = await ev(() => { const S = MBD.nov().get('esportes'), p = window.__G.player; MBD.teleport(522, -392, Math.PI); S.sq.g1.x = 530; S.sq.g1.cool = 99; for (const o of [S.sq.o1, S.sq.o2]) { o.x = 513; o.z = -375; } S.bs.x = 522; S.bs.z = -392.9; S.bs.vx = S.bs.vz = 0; S.bs.y = 0.92; MBD.sim(2, 1 / 30); return S.info().placar[0]; });
  if (touch) await page.click('#fut505Kick'); else await page.keyboard.press('k');
  const after = await ev(() => { const S = MBD.nov().get('esportes'); S.sq.g1.x = 530; MBD.sim(36, 1 / 30); return S.info(); });
  ok(after.chutesJogador >= 1 && after.placar[0] === before + 1, 'chute do jogador vira gol no placar ' + JSON.stringify(after.placar) + ' chutes ' + after.chutesJogador);
  const ai = await ev(() => { const S = MBD.nov().get('esportes'), k0 = S.info().chutes, t0 = S.info().tempo; MBD.sim(420, 1 / 30); const i = S.info(); return { k: i.chutes - k0, dt: t0 - i.tempo, b: i.bola, sb: document.getElementById('fut505Placar').textContent }; });
  ok(ai.k >= 2 && ai.dt > 8, 'IA joga (chutes) e o tempo corre ' + JSON.stringify(ai));
  await ev(() => { const S = MBD.nov().get('esportes'); MBD.teleport(S.bs.x - 1.5, S.bs.z + 5, Math.PI + 0.25); window.__G.camPitch = 0.3; MBD.sim(15, 1 / 30); window.__G.paused = true; }); await sleep(8000); await shot('futebol-partida'); await ev(() => { window.__G.paused = false; });
  await page.click('#fut505Sair'); await sleep(300); const ex = await ev(() => ({ m: MBD.nov().get('esportes').info().partida, kick: document.getElementById('fut505Kick').hidden, sb: document.getElementById('fut505Placar').hidden }));
  ok(!ex.m && ex.kick && ex.sb, 'Sair encerra a partida a qualquer momento');
  const nerr = await ev(() => MBD.nov().errs); ok(!nerr.length && !errs.length, 'sem erros ' + JSON.stringify(nerr.concat(errs).slice(0, 3)));
  console.log(fails.length ? 'FAIL t505 ' + TAG + ' (' + fails.length + ')' : 'PASS t505 ' + TAG); await b.close(); process.exit(fails.length ? 1 : 0); })().catch(e => { console.log('ERR', e.message); process.exit(1); });
