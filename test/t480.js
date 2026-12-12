// t480: Solara 3D (anfitriã) — carrega depois do 1º quadro, LOD (modelo perto / impostor longe), cartão de saudação, aceno, olhar, sem erros.
// Uso: PORT=8767 node test/t480.js W H tag [shotsDir]
const puppeteer = require('puppeteer-core');
const PORT = process.env.PORT || 8765, KEY = process.env.KEYP || 'mbd', BASE = (process.env.BASE || `http://localhost:${PORT}/`).replace(/\/?$/, '/');
const [,, W = 1280, H = 720, out = 'd', shots = ''] = process.argv; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const fail = []; const ck = (n, ok, info) => { console.log((ok ? 'ok   ' : 'FAIL ') + n + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 500) : '')); if (!ok) fail.push(n); };
  const mobile = Math.min(+W, +H) < 600;
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage(); await page.setViewport({ width: +W, height: +H, isMobile: mobile, hasTouch: mobile });
  const errs = []; page.on('console', m => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) errs.push(m.text()); }); page.on('pageerror', e => errs.push('PAGE: ' + e.message));
  const reqs = []; page.on('requestfinished', r => { if (/solara3d/.test(r.url())) reqs.push(r.url().split('/').pop()); });
  await page.goto(BASE + '?q=' + (process.env.Q || 'medium'), { waitUntil: 'load', timeout: 180000 });
  await page.evaluate((K) => localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })), KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 240000 });
  const pre = await page.evaluate(() => ({ has: !!__G.sol3d, info: __G.sol3d && __G.sol3d.info() }));
  ck('existe a Solara 3D e o modelo NÃO foi baixado antes do jogo ficar pronto', pre.has && !reqs.includes('solara.mo.glb') && (pre.info.state === 'idle' || pre.info.state === 'loading'), { pre, reqs });
  await page.evaluate(() => { MBD.home().data.intro = true; }); await page.click('#play'); await sleep(1500);
  // t491: com a máquina carregada o relógio do jogo anda devagar; avança a simulação para passar a espera antes do download
  await page.evaluate(() => { for (let k = 0; k < 12 && __G.sol3d.state === 'idle'; k++) MBD.sim(30, 1 / 30); });
  const ev = (f, ...a) => page.evaluate(f, ...a);
  await page.waitForFunction('__G.sol3d && (__G.sol3d.state === "ready" || __G.sol3d.state === "failed")', { timeout: 180000, polling: 500 }).catch(() => {});
  const near = await ev(() => { const G = __G, s = G.sol3d; const i = s.info(); MBD.teleport(i.x, i.z - 9, 0); MBD.sim(20, 1 / 30); return { i: s.info() }; });
  ck('modelo carregou (GLB meshopt) com ~30 mil triângulos (t491, versão feminina HD) e esqueleto humanoide', near.i.state === 'ready' && near.i.tris > 25000 && near.i.tris < 45000 && near.i.bones >= 50, near.i);
  ck('perto (9 m): mostra o modelo 3D, esconde o impostor', near.i.full && !near.i.sprite, near.i);
  const pose = await ev(() => { const s = __G.sol3d, B = s.B; const v = new (__G.camera.position.constructor)();
    const p = n => { B[n].getWorldPosition(v); return [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)]; };
    const lh = p('LeftHand'), rh = p('RightHand'), hd = p('Head'), hip = p('Hips'), lf = p('LeftFoot');
    return { lh, rh, hd, hip, lf, y: s.y, headH: hd[1] - s.y };
  });
  ck('em pé no chão, altura da cabeça ~1,5 m (1,67 m no total)', pose.headH > 1.35 && pose.headH < 1.65 && Math.abs(pose.lf[1] - pose.y) < 0.25, pose);
  ck('braços relaxados (mãos abaixo do quadril+20 cm)', pose.lh[1] < pose.hip[1] + 0.2 && pose.rh[1] < pose.hip[1] + 0.2, { lh: pose.lh, rh: pose.rh, hip: pose.hip });
  const mv = await ev(() => { const s = __G.sol3d, B = s.B; const a = B.Spine2.quaternion.clone(); MBD.sim(15, 1 / 30); const b = B.Spine2.quaternion.clone(); return 1 - Math.abs(a.dot(b)); });
  ck('movimento parado (respiração/peso) anima os ossos', mv > 1e-7, { mv });
  const card = await ev(() => { const s = __G.sol3d, i = s.info(); MBD.teleport(i.x, i.z - 3, 0); MBD.sim(12, 1 / 30); const c = document.getElementById('solCard');
    const r = c.getBoundingClientRect(); const txt = c.hidden ? null : c.innerText; const w0 = s.wave;
    const bt = c.querySelector('[data-k="tip"]'); if (bt) bt.click(); MBD.sim(2, 1 / 30); const txt2 = c.innerText; const bw = c.querySelector('[data-k="wave"]'); if (bw) bw.click(); const w1 = s.wave; MBD.sim(3, 1 / 30);
    const bad = []; for (const sel of ['#minimap', '#mm', '#topbar']) { const el = document.querySelector(sel); if (!el || el.offsetParent === null) continue; const q = el.getBoundingClientRect(); if (r.left < q.right - 2 && r.right > q.left + 2 && r.top < q.bottom - 2 && r.bottom > q.top + 2) bad.push(sel); }
    return { txt, txt2, w0, w1, rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), innerWidth, innerHeight], bad, near: s.near };
  });
  ck('a 3 m aparece o cartão da Solara com saudação', !!card.txt && /Solara/.test(card.txt), card);
  ck('botão Dica troca a mensagem', card.txt2 && card.txt2 !== card.txt && /Dica/.test(card.txt2), { a: card.txt, b: card.txt2 });
  ck('saudação acena e botão Acenar acena de novo', card.w0 > 0 && card.w1 > 2, { w0: card.w0, w1: card.w1 });
  ck('cartão dentro da tela e sem cobrir minimapa/topo', card.rect[0] >= 0 && card.rect[0] + card.rect[2] <= card.rect[4] && card.bad.length === 0, card);
  const words = await ev(() => { const T = __G.sol3d.T; return [...T.hi, ...T.tips, T.bye].join(' | '); });
  ck('falas respeitosas (sem palavrões / duplo sentido / violência)', !/(merda|porra|caralho|idiota|burro|mat[ae]r|tiro|arma\b|sexy|gostos)/i.test(words), words.slice(0, 200));
  const turn = await ev(() => { const s = __G.sol3d, i = s.info(); MBD.teleport(i.x + 3, i.z + 0.5, 0); MBD.sim(60, 1 / 30); const want = Math.atan2(3, 0.5); const d = Math.atan2(Math.sin(want - s.h), Math.cos(want - s.h)); return { h: s.h, want, d }; });
  ck('vira o corpo para quem chega ao lado', Math.abs(turn.d) < 0.7, turn);
  const far = await ev(() => { const s = __G.sol3d, i = s.info(); MBD.teleport(i.x, i.z - 90, 0); MBD.sim(20, 1 / 30); const a = s.info(); MBD.teleport(i.x, i.z - 600, 0); MBD.sim(20, 1 / 30); return { a, vis600: s.g.visible }; });
  ck('longe (90 m): impostor leve no lugar do modelo', !far.a.full && far.a.sprite, far.a);
  ck('muito longe (600 m): nada desenhado', far.vis600 === false, far);
  ck('sem erros no console', errs.length === 0, errs.slice(0, 5));
  if (shots) {
    const fs = require('fs'); fs.mkdirSync(shots, { recursive: true });
    const cams = [[0, -4.2, 'frente'], [2.6, -3.0, 'tres-quartos']];
    for (const [ox, oz, nm] of cams) {
      await ev((ox, oz) => { const s = __G.sol3d, i = s.info(); MBD.teleport(i.x + ox, i.z + oz, Math.atan2(-ox, -oz)); MBD.sim(40, 1 / 30); }, ox, oz);
      await sleep(1500); await page.screenshot({ path: `${shots}/solara-jogo-${nm}-${out}.jpg`, type: 'jpeg', quality: 88 });
    }
  }
  console.log('RESULT ' + (fail.length ? 'FAIL ' + fail.join(' | ') : 'ALL PASS') + ' reqs=' + reqs.join(','));
  await browser.close(); process.exit(fail.length ? 1 : 0);
})().catch(e => { console.log('RESULT FAIL exception ' + e.message); process.exit(1); });
