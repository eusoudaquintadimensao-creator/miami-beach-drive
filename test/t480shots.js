// t480: fotos da Solara 3D no jogo (para o usuário). Uso: PORT=8767 node test/t480shots.js outDir [W H] [hora]
const puppeteer = require('puppeteer-core');
const PORT = process.env.PORT || 8765, KEY = process.env.KEYP || 'mbd', BASE = `http://localhost:${PORT}/`;
const [,, outDir = '/tmp', W = 1280, H = 720, hour = 16.5] = process.argv; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const fs = require('fs'); fs.mkdirSync(outDir, { recursive: true });
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage(); await page.setViewport({ width: +W, height: +H });
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto(BASE + '?q=high', { waitUntil: 'load', timeout: 180000 });
  await page.evaluate((K) => localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })), KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 240000 });
  await page.evaluate(() => { MBD.home().data.intro = true; }); await page.click('#play'); await sleep(1500);
  await page.evaluate(() => { for (let k = 0; k < 12 && __G.sol3d.state === 'idle'; k++) MBD.sim(30, 1 / 30); });
  await page.waitForFunction('__G.sol3d && __G.sol3d.state === "ready"', { timeout: 420000, polling: 500 });
  const ev = (f, ...a) => page.evaluate(f, ...a);
  await ev((h) => { MBD.setHour(+h); }, hour);
  const shot = async (nm, f, ...a) => { await ev(f, ...a); await sleep(2500); await page.screenshot({ path: `${outDir}/${nm}.jpg`, type: 'jpeg', quality: 90 }); console.log('shot', nm); };
  // 1) retrato: câmera a 2,3 m de frente, cartão de saudação aberto (você ao lado, escondido)
  await shot('1-solara-retrato-cartao', () => { const G = __G, s = G.sol3d, i = s.info(); const fx = Math.sin(s.h0), fz = Math.cos(s.h0);
    MBD.teleport(i.x + fx * 2.6, i.z + fz * 2.6, s.h0 + Math.PI); MBD.sim(30, 1 / 30); G.hero.g.visible = false; s.h = s.h0;
    const hx = i.x + fx * 1.35, hz = i.z + fz * 1.35; G.camOverride = [hx + fz * 0.25, i.y + 1.52, hz - fx * 0.25, i.x, i.y + 1.33, i.z]; MBD.sim(2, 1 / 30); });
  // 2) corpo inteiro 3/4 com a orla atrás, sem cartão
  await shot('2-solara-corpo-inteiro', () => { const G = __G, s = G.sol3d, i = s.info(); MBD.teleport(i.x - 20, i.z + 8, 0); MBD.sim(30, 1 / 30); G.hero.g.visible = false; s.h = s.h0;
    const a = s.h0 + 0.6, d = 3.6; G.camOverride = [i.x + Math.sin(a) * d, i.y + 1.25, i.z + Math.cos(a) * d, i.x, i.y + 0.9, i.z]; MBD.sim(2, 1 / 30); });
  // 3) encontro: seu personagem chegando, Solara acena
  await shot('3-solara-acena', () => { const G = __G, s = G.sol3d, i = s.info(); const fx = Math.sin(s.h0), fz = Math.cos(s.h0);
    G.camOverride = null; G.hero.g.visible = true; MBD.teleport(i.x + fx * 2.0 + fz * 0.9, i.z + fz * 2.0 - fx * 0.9, s.h0 + Math.PI); MBD.sim(20, 1 / 30); s.doWave(); MBD.sim(12, 1 / 30);
    const a = s.h0 + 1.1, d = 4.6; G.camOverride = [i.x + Math.sin(a) * d, i.y + 1.6, i.z + Math.cos(a) * d, i.x + fx * 1.0, i.y + 1.0, i.z + fz * 1.0]; });
  console.log('errs', JSON.stringify(errs.slice(0, 3)));
  await browser.close();
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
