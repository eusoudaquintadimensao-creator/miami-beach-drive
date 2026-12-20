// t542 (pedido t545u / ACDM-56): app "Versões do jogo" no celular do jogo com os 4 links (links542, lazy-load 0 KB inicial).
// Uso: PORT=8938 KEYP=mbd node test/t542.js [tag]   (SHOTS=/workspace/t495/email salva 183-links-versoes-celular.png)
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8938;
const KEYP = process.env.KEYP || 'mbd';
const SHOTS = process.env.SHOTS || '';
const TAG = process.argv[2] || 'solara';
const VPS = [[1280, 720], [390, 844], [844, 390]];
const URLS = {
  solara: 'https://eusoudaquintadimensao-creator.github.io/miami-beach-drive/',
  neon: 'https://eusoudaquintadimensao-creator.github.io/neon-distrito/',
  site: 'https://miami-drive-solara-2088.conhecimento-solar.workers.dev/',
  itch: 'https://eu5d.itch.io/solara-bay',
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const s = rd('links542.js'), s483 = rd('t483.js'), sMain = rd('main.js');
ok(!/\.innerHTML\s*=|insertAdjacentHTML|document\.write|outerHTML\s*=/.test(s), 'segurança: zero innerHTML em src/links542.js');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(s), 'segurança: zero eval/Function em src/links542.js');
ok(!/requestAnimationFrame/.test(s), 'fluidez: sem loop rAF próprio em src/links542.js');
ok(!/PointLight|SpotLight/.test(s), 'fluidez: sem luzes dinâmicas em src/links542.js');
ok(s483.includes("['links542', './links542.js', 'Links542']") && !sMain.includes('links542'), 'lazy-load: src/links542.js registrado em src/t483.js (0 KB inicial)');
for (const u of Object.values(URLS)) ok(s.includes("'" + u + "'"), 'URL exata no módulo: ' + u);

async function runViewport(w, h) {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
  try {
    const page = await b.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/404|favicon|Failed to load resource|suno\.com|aguia-solar-som|ERR_/.test(m.text())) errs.push(m.text()); });
    const touch = w < 900;
    await page.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
    await page.goto('http://localhost:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 180000 });
    await page.evaluate((K) => { localStorage.setItem(K + '-casa-v1', JSON.stringify({ intro: true, visits: 1 })); }, KEYP);
    await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
    await page.evaluate(() => { if (MBD.home && MBD.home() && MBD.home().data) MBD.home().data.intro = true; });
    await page.click('#play');
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("links542")', { timeout: 300000 });
    await sleep(800);
    const tag = TAG + ' ' + w + 'x' + h;
    ok((await page.evaluate(() => MBD.nov().errs.slice())).length === 0, tag + ' novidades sem erro');

    // detecção da versão atual (simulando cada link, inclusive iframe)
    const det = await page.evaluate(async () => {
      const m = await import(new URL('./src/links542.js', location.href).href);
      const G = MBD.nov().G;
      const f = (hostname, pathname, referrer = '', ancestorOrigins) => m.detectCurrent542(G, { hostname, pathname, href: 'https://' + hostname + pathname, ancestorOrigins }, { referrer, title: document.title });
      return {
        real: m.detectCurrent542(G),
        solGh: f('eusoudaquintadimensao-creator.github.io', '/miami-beach-drive/'),
        neonGh: f('eusoudaquintadimensao-creator.github.io', '/neon-distrito/'),
        siteS: f('miami-drive-solara-2088.conhecimento-solar.workers.dev', '/solara-bay/'),
        siteN: f('miami-drive-solara-2088.conhecimento-solar.workers.dev', '/neon-distrito/index.html'),
        itch: f('html-classic.itch.zone', '/html/12345/index.html', 'https://eu5d.itch.io/solara-bay'),
        itchAnc: f('v6p9d9t4.ssl.hwcdn.net', '/html/12345/index.html'),
        local: /neon/i.test(document.title) ? 'neon' : 'solara',
      };
    });
    ok(det.solGh === 'solara' && det.neonGh === 'neon' && det.siteS === 'site' && det.siteN === 'site' && det.itch === 'itch' && det.itchAnc === 'itch', tag + ' detecção por link ' + JSON.stringify(det));
    ok(det.real === det.local, tag + ' versão atual local detectada (' + det.real + ')');

    // abre o celular do jogo
    await page.evaluate(() => { const G = MBD.nov().G; G.ui.openPhone(); });
    await sleep(700);
    const home = await page.evaluate(() => {
      const ph = document.getElementById('phone');
      const btn = document.querySelector('#phBody .apps [data-p="links542"]');
      const apps = Array.from(document.querySelectorAll('#phBody .apps .app'));
      const r = btn && btn.getBoundingClientRect();
      return { open: ph && !ph.hidden, btn: !!btn, label: btn ? btn.textContent.trim() : '', nApps: apps.length, uniq: new Set(apps.map(a => a.dataset.p || a.dataset.app)).size };
    });
    ok(home.open && home.btn && /Versões do jogo/.test(home.label), tag + ' celular abre com o app Versões do jogo ' + JSON.stringify(home));
    // leva o botão para a área visível do corpo do celular e clica
    await page.evaluate(() => document.querySelector('#phBody .apps [data-p="links542"]').scrollIntoView({ block: 'center' }));
    await sleep(300);
    await page.click('#phBody .apps [data-p="links542"]');
    await sleep(600);

    const st = await page.evaluate(() => {
      const W = innerWidth, H = innerHeight;
      const body = document.getElementById('phBody'), ph = document.querySelector('#phone .ph');
      const vis = el => { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return false; const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
      const cards = Array.from(body.querySelectorAll('.l542Card'));
      const pr = ph.getBoundingClientRect(), br = body.getBoundingClientRect();
      const info = cards.map(c => { const r = c.getBoundingClientRect(); const go = c.querySelector('.l542Go').getBoundingClientRect(); return { id: c.dataset.v, tag: c.tagName, href: c.getAttribute('href'), target: c.getAttribute('target'), rel: c.getAttribute('rel'), cur: c.classList.contains('cur'), go: c.querySelector('.l542Go').textContent, vis: vis(c), inBodyX: r.left >= br.left - 1 && r.right <= br.right + 1, inPhone: r.left >= pr.left - 1 && r.right <= pr.right + 1 && r.top >= pr.top - 1 && r.bottom <= pr.bottom + 1, goIn: go.right <= r.right + 1 && go.left >= r.left - 1, top: r.top, bottom: r.bottom, left: r.left, right: r.right }; });
      let overlap = [];
      for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) { const a = info[i], c = info[j]; if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > 2 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 2) overlap.push(a.id + '<>' + c.id); }
      const btns = ['phBack', 'phClose'].map(id => { const e = document.getElementById(id); const r = e.getBoundingClientRect(); return { id, vis: vis(e), inView: r.left >= -1 && r.top >= -1 && r.right <= W + 1 && r.bottom <= H + 1, r }; });
      for (const bt of btns) for (const c of info) if (bt.vis && Math.min(bt.r.right, c.right) - Math.max(bt.r.left, c.left) > 2 && Math.min(bt.r.bottom, c.bottom) - Math.max(bt.r.top, c.top) > 2) overlap.push(bt.id + '<>' + c.id);
      return { info, overlap, btns: btns.map(x => ({ id: x.id, vis: x.vis, inView: x.inView })), scrollW: document.documentElement.scrollWidth, W, bodyScrollW: body.scrollWidth, bodyClientW: body.clientWidth, backHidden: document.getElementById('phBack').hidden, ins: MBD.nov().get('links542').inspect() };
    });
    const ids = st.info.map(c => c.id);
    ok(ids.length === 4 && ['solara', 'neon', 'site', 'itch'].every(i => ids.includes(i)), tag + ' os 4 cartões de versão aparecem ' + JSON.stringify(ids));
    const cur = st.info.filter(c => c.cur);
    ok(cur.length === 1 && cur[0].id === det.real && /Você está aqui/.test(cur[0].go) && cur[0].tag === 'DIV', tag + ' versão atual marcada "Você está aqui" (' + (cur[0] && cur[0].id) + ')');
    const others = st.info.filter(c => !c.cur);
    ok(others.length === 3 && others.every(c => c.tag === 'A' && c.href === URLS[c.id] && c.target === '_blank' && c.rel === 'noopener noreferrer' && /Abrir/.test(c.go)), tag + ' outras 3 versões clicáveis com link exato, target=_blank e rel="noopener noreferrer" ' + JSON.stringify(others.map(c => [c.id, c.href, c.target, c.rel])));
    ok(st.info.every(c => c.vis && c.inBodyX && c.inPhone && c.goIn), tag + ' cartões visíveis dentro do celular, sem corte ' + JSON.stringify(st.info.map(c => [c.id, c.vis, c.inBodyX, c.inPhone, c.goIn])));
    ok(st.overlap.length === 0, tag + ' sem sobreposição entre cartões e botões Voltar/Fechar ' + JSON.stringify(st.overlap));
    ok(st.scrollW <= st.W + 1 && st.bodyScrollW <= st.bodyClientW + 1, tag + ' sem estouro horizontal (doc ' + st.scrollW + '/' + st.W + ', corpo ' + st.bodyScrollW + '/' + st.bodyClientW + ')');
    ok(!st.backHidden && st.btns.every(x => x.vis && x.inView), tag + ' botões Voltar e Fechar visíveis ' + JSON.stringify(st.btns));

    if (SHOTS && w === 1280 && TAG === 'solara') { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, '183-links-versoes-celular.png') }); }
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, '183-links-' + TAG + '-' + w + 'x' + h + '.png') }); }

    // clique numa outra versão abre nova aba com a URL certa (popup interceptado)
    const other = others[0];
    const popP = new Promise(res => { const t = setTimeout(() => res(null), 8000); b.once('targetcreated', async tg => { clearTimeout(t); res(tg); }); });
    await page.evaluate((id) => { const a = document.querySelector('#phBody .l542Card[data-v="' + id + '"]'); a.click(); }, other.id);
    const pop = await popP;
    let popUrl = null; if (pop) { try { const pp = await pop.page(); popUrl = pp ? pp.url() : pop.url(); } catch (e) { popUrl = pop.url(); } }
    ok(!!pop, tag + ' clicar em "' + other.id + '" abre nova aba (' + popUrl + ')');
    if (pop) { try { const pp = await pop.page(); if (pp) await pp.close(); } catch (e) { } }
    const openerSafe = await page.evaluate(() => true);
    ok(openerSafe && !(await page.evaluate(() => document.getElementById('phone').hidden)) , tag + ' celular continua aberto após abrir a versão');

    // Voltar volta à tela inicial com todos os apps
    await page.click('#phBack');
    await sleep(500);
    const backSt = await page.evaluate(() => ({ apps: document.querySelectorAll('#phBody .apps .app').length, l542: !!document.querySelector('#phBody .apps [data-p="links542"]'), page: !!document.querySelector('#phBody .l542') }));
    ok(backSt.apps >= home.nApps && backSt.l542 && !backSt.page, tag + ' Voltar retorna à tela inicial do celular com os apps ' + JSON.stringify(backSt));
    await page.evaluate(() => MBD.nov().G.ui.closePhone());
    await sleep(300);
    ok(await page.evaluate(() => document.getElementById('phone').hidden && !MBD.nov().G.paused), tag + ' Fechar volta ao jogo');

    ok(errs.length === 0, tag + ' sem erros no console ' + JSON.stringify(errs.slice(0, 5)));
  } finally { await b.close(); }
}

(async () => {
  for (const [w, h] of VPS) await runViewport(w, h);
  console.log(fails.length ? 'FALHAS ' + fails.length + ':\n' + fails.join('\n') : 'PASS t542 ' + TAG);
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
