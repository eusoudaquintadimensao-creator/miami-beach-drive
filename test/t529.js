// t529: teste completo do Modo História com Fama, Curtidas, Seguidores, Moral/Respeito e Feed Viral (3 viewports + prints + anti-tamper).
const fs = require('fs');
const path = require('path');
const http = require('http');
const puppeteer = require('puppeteer-core');

const ROOT = path.join(__dirname, '..');
const PORT = 8130;
const KEYP = 'mbd';
const STORE_KEY = KEYP + '-fama529-v1';
const SHOTS = process.env.SHOTS || '';
const argW = +process.argv[2] || 0, argH = +process.argv[3] || 0, TAG = process.argv[4] || 'mbd';
const VPS = argW && argH ? [[argW, argH]] : [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

const srcPath = path.join(ROOT, 'src', 'fama529.js');
const srcText = fs.readFileSync(srcPath, 'utf8');
ok(!/\.innerHTML\s*=/.test(srcText), 'segurança: zero innerHTML em src/fama529.js');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(srcText), 'segurança: zero eval/Function em src/fama529.js');
ok(!/\b(instagram|tiktok|youtube|facebook)\b/i.test(srcText), 'originalidade: zero marcas reais em src/fama529.js');

const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2' };
function startServer() {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      const u = (req.url || '/').split('?')[0];
      const fp = path.join(ROOT, u === '/' ? 'index.html' : u);
      if (fs.existsSync(fp) && fs.statSync(fp).isFile()) {
        res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
        fs.createReadStream(fp).pipe(res);
      } else { res.writeHead(404); res.end('404'); }
    });
    srv.listen(PORT, '127.0.0.1', () => resolve(srv));
  });
}

async function runViewport(w, h) {
  const b = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'],
  });
  const page = await b.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error' && !/404|favicon|Failed to load resource|suno\.com|aguia-solar-som|ERR_/.test(m.text())) errs.push(m.text());
  });
  const touch = w < 900;
  await page.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 });
  await page.evaluate((K, SK) => {
    localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 }));
    localStorage.removeItem(SK);
  }, KEYP, STORE_KEY);
  await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
  await page.evaluate(() => { if (MBD.home && MBD.home() && MBD.home().data) MBD.home().data.intro = true; });
  await page.click('#play');
  await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("fama529")', { timeout: 120000 });
  await sleep(600);

  // 1. App no celular + 3 abas + layout limpo sem overflow nos 3 viewports
  const appCheck = await page.evaluate(() => {
    const fm = MBD.nov().get('fama529');
    const G = fm.G;
    if (G.ui && G.ui.openPhone) G.ui.openPhone();
    const phoneBtn = document.querySelector('#phBody .apps [data-p="fama529"]');
    const phoneLabel = phoneBtn ? phoneBtn.textContent.trim() : '';
    if (G.ui && G.ui.closePhone) G.ui.closePhone();

    fm.openMenu('feed');
    const modal = document.getElementById('fm529Modal');
    const card = modal ? modal.querySelector('.fm529Card') : null;
    const rect = card ? card.getBoundingClientRect() : null;
    const tabs = document.querySelectorAll('#fm529Modal .fm529Tab').length;
    const initPosts = document.querySelectorAll('#fm529Modal .fm529Post').length;
    const initCanvases = document.querySelectorAll('#fm529Modal .fm529Canvas').length;
    const noOverflow = rect && rect.left >= -2 && rect.right <= window.innerWidth + 2 && rect.top >= -2 && rect.bottom <= window.innerHeight + 2;

    fm.setTab('historia');
    const chapCount = document.querySelectorAll('#fm529Modal .fm529Chap').length; // 1 moral card + 6 chapters = 7
    fm.setTab('perfil');
    const boxes = document.querySelectorAll('#fm529Modal .fm529Box').length;
    fm.closeMenu();

    return {
      hasGlobalApi: !!(G.fama529 && typeof G.fama529.recordRace === 'function'),
      phoneTile: !!phoneBtn,
      phoneLabel,
      tabs,
      initPosts,
      initCanvases,
      noOverflow,
      chapCount,
      boxes,
    };
  });
  ok(appCheck.hasGlobalApi, TAG + ' ' + w + 'x' + h + ': API pública G.fama529.recordRace disponível');
  ok(appCheck.phoneTile && /SolaraGram|NeonFeed/.test(appCheck.phoneLabel), TAG + ' ' + w + 'x' + h + ': app no celular (' + appCheck.phoneLabel + ')');
  ok(appCheck.tabs === 3 && appCheck.initPosts >= 3 && appCheck.initCanvases >= 3, TAG + ' ' + w + 'x' + h + ': 3 abas + 3 posts iniciais com <canvas>');
  ok(appCheck.noOverflow && appCheck.chapCount === 7 && appCheck.boxes === 6, TAG + ' ' + w + 'x' + h + ': sem overflow + 6 capítulos + 6 métricas de perfil');

  // 2. Integração real com corrida (drift528._finishRace -> G.fama529.recordRace)
  const raceFlow = await page.evaluate(() => {
    const fm = MBD.nov().get('fama529');
    const dr = MBD.nov().get('drift528');
    const G = fm.G;
    const before = {
      money: G.save.money,
      hudFollowers: G.save.followers,
      likes: fm.state.likes,
      followers: fm.state.followers,
      moral: fm.state.moral,
      posts: fm.state.posts.length,
      chapters: fm.state.chapterClaimed.length,
    };

    dr.startRace(0);
    dr.race.bankedScore = 7200;
    dr.race.place = 1;
    dr._finishRace();

    const toast = document.getElementById('fm529Toast');
    const toastStyle = toast ? getComputedStyle(toast) : null;
    const after = {
      money: G.save.money,
      hudFollowers: G.save.followers,
      likes: fm.state.likes,
      followers: fm.state.followers,
      moral: fm.state.moral,
      posts: fm.state.posts.length,
      chapters: fm.state.chapterClaimed.length,
      topPostTitle: fm.state.posts[0]?.title || '',
      topPostCat: fm.state.posts[0]?.category || '',
      topPostTrending: !!fm.state.posts[0]?.trending,
      topPostComments: (fm.state.posts[0]?.comments || []).length,
      toastVisible: !!(toast && !toast.hidden && toast.textContent.length > 10),
      toastNonBlocking: toastStyle ? toastStyle.pointerEvents === 'none' : false,
    };
    return { before, after };
  });
  ok(raceFlow.after.money > raceFlow.before.money, TAG + ' ' + w + 'x' + h + ': corrida soma dinheiro + patrocínio ($' + raceFlow.before.money + ' -> $' + raceFlow.after.money + ')');
  ok(raceFlow.after.hudFollowers > raceFlow.before.hudFollowers && raceFlow.after.followers > raceFlow.before.followers, TAG + ' ' + w + 'x' + h + ': seguidores sincronizados no HUD e no app');
  ok(raceFlow.after.likes > raceFlow.before.likes && raceFlow.after.moral > raceFlow.before.moral, TAG + ' ' + w + 'x' + h + ': curtidas e Moral somados');
  ok(raceFlow.after.posts === raceFlow.before.posts + 1 && raceFlow.after.topPostCat === 'drift' && raceFlow.after.topPostTrending && raceFlow.after.topPostComments >= 2, TAG + ' ' + w + 'x' + h + ': novo post viral automático com comentários respeitosos');
  ok(raceFlow.after.toastVisible && raceFlow.after.toastNonBlocking, TAG + ' ' + w + 'x' + h + ': notificação viral flutuante não-bloqueante');
  ok(raceFlow.after.chapters >= 1, TAG + ' ' + w + 'x' + h + ': Capítulo 1 desbloqueado automaticamente');

  // 3. Botão 📸 Postar Foto Agora + canvas renderizado + progressão de capítulos e Moral
  const photoAndStory = await page.evaluate(() => {
    const fm = MBD.nov().get('fama529');
    fm.openMenu('feed');
    const postsBefore = fm.state.posts.length;
    const btn = document.getElementById('fm529PostPhotoBtn');
    if (btn) btn.click();
    const postsAfterPhoto = fm.state.posts.length;

    // Verifica que o <canvas> do topo tem pixels reais desenhados
    const topCanvas = document.querySelector('#fm529Modal .fm529Canvas');
    let hasPixels = false;
    if (topCanvas && topCanvas.width === 480 && topCanvas.height === 250) {
      const ctx = topCanvas.getContext('2d');
      const px = ctx.getImageData(240, 125, 1, 1).data;
      hasPixels = px[3] > 0 && (px[0] + px[1] + px[2]) > 0;
    }

    // Registra mais 3 corridas em categorias variadas para avançar capítulos e Moral
    fm.recordRace({ category: 'aviao', name: 'Circuito das Nuvens', place: 1, medal: 'gold', prize: 500, vehicleLabel: 'Hidroavião' });
    fm.recordRace({ category: 'jetski', name: 'Baía Turbo', place: 1, medal: 'gold', prize: 450, score: 1200, vehicleLabel: 'Jet Ski' });
    fm.recordRace({ category: 'rua', name: 'Racha da Orla', place: 1, medal: 'gold', prize: 480, vehicleLabel: 'Supercarro' });

    const sum = fm.getSummary();
    return { postsBefore, postsAfterPhoto, hasPixels, sum };
  });
  ok(photoAndStory.postsAfterPhoto === photoAndStory.postsBefore + 1 && photoAndStory.hasPixels, TAG + ' ' + w + 'x' + h + ': botão 📸 Postar Foto Agora cria post com <canvas> real');
  ok(photoAndStory.sum.chaptersDone >= 3 && photoAndStory.sum.tierName !== 'Novato', TAG + ' ' + w + 'x' + h + ': progressão de capítulos (' + photoAndStory.sum.chaptersDone + '/6) e Moral (' + photoAndStory.sum.tierName + ')');

  // 4. Prints limpos no viewport 1280x720 quando SHOTS está definido
  if (SHOTS && w === 1280 && h === 720) {
    await page.evaluate(() => {
      const fm = MBD.nov().get('fama529');
      fm.openMenu('feed');
      const toast = document.getElementById('fm529Toast');
      if (toast) toast.hidden = true;
    });
    await sleep(300);
    await page.screenshot({ path: path.join(SHOTS, '161-fama-feed-viral-celular.png') });

    await page.evaluate(() => {
      const fm = MBD.nov().get('fama529');
      fm.openMenu('historia');
      fm.showViralToast('🔥 VOCÊ ESTÁ EM ALTA! +1.520 curtidas • +340 seguidores • +90 Moral', true);
    });
    await sleep(300);
    await page.screenshot({ path: path.join(SHOTS, '162-modo-historia-moral-notificacao.png') });
  }

  // 5. Persistência após reload + anti-adulteração FNV-1a (apenas no 1280x720 para agilizar)
  if (w === 1280 && h === 720) {
    const savedBeforeReload = await page.evaluate(() => {
      const fm = MBD.nov().get('fama529');
      return { races: fm.state.races, moral: fm.state.moral, likes: fm.state.likes, chapters: fm.state.chapterClaimed.length };
    });

    await page.reload({ waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
    await page.evaluate(() => { if (MBD.home && MBD.home() && MBD.home().data) MBD.home().data.intro = true; });
    await page.click('#play');
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("fama529")', { timeout: 120000 });
    await sleep(400);

    const afterReload = await page.evaluate(() => {
      const fm = MBD.nov().get('fama529');
      return { races: fm.state.races, moral: fm.state.moral, likes: fm.state.likes, chapters: fm.state.chapterClaimed.length, tamper: fm.state.tamperRejected };
    });
    ok(afterReload.races === savedBeforeReload.races && afterReload.moral === savedBeforeReload.moral && !afterReload.tamper, TAG + ' ' + w + 'x' + h + ': persistência íntegra após reload (' + afterReload.races + ' corridas, ' + afterReload.moral + ' Moral)');

    // Adultera localStorage sem atualizar assinatura FNV-1a e recarrega
    await page.evaluate((SK) => {
      const raw = JSON.parse(localStorage.getItem(SK) || '{}');
      raw.moral = 999999;
      localStorage.setItem(SK, JSON.stringify(raw));
    }, STORE_KEY);
    await page.reload({ waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
    await page.evaluate(() => { if (MBD.home && MBD.home() && MBD.home().data) MBD.home().data.intro = true; });
    await page.click('#play');
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("fama529")', { timeout: 120000 });
    await sleep(400);

    const tamperRes = await page.evaluate(() => {
      const fm = MBD.nov().get('fama529');
      return { moral: fm.state.moral, tamper: fm.state.tamperRejected };
    });
    ok(tamperRes.tamper === true && tamperRes.moral < 1000, TAG + ' ' + w + 'x' + h + ': FNV-1a rejeitou save adulterado');
  }

  ok(errs.length === 0, TAG + ' ' + w + 'x' + h + ': zero erros console/pageerror' + (errs.length ? ' -> ' + errs.join(' | ') : ''));
  await b.close();
}

(async () => {
  const srv = await startServer();
  try {
    for (const [w, h] of VPS) await runViewport(w, h);
  } finally {
    srv.close();
  }
  console.log('\n=== RESULTADO t529 (' + TAG + ') ===');
  if (fails.length) {
    console.error('FALHAS (' + fails.length + '):\n - ' + fails.join('\n - '));
    process.exit(1);
  }
  console.log('100% APROVADO!');
})();
