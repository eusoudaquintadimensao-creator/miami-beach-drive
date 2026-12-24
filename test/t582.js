// t582 (ACDM-70): IA da Solara com motor pt-BR e base de conhecimento ampliada.
//  Desktop 1280x720 e celular 390x844: abre o chat da Solara, faz 30+ perguntas variadas (erros de digitação/ditado,
//  controles, Estilo Big Truck, veículos, corridas, lojas, lugares, continuações de contexto, XSS, carros voadores
//  Solara Bay x Neon Distrito), confere sugestões, texto puro no XSS, diferença entre cidades, 0 erros JS.
//  Um único Chrome por vez. Uso: PORT=8971 node test/t582.js solara | PORT=8972 node test/t582.js neon
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 8971;
const TAG = process.argv[2] || 'solara';
const NEON = TAG === 'neon';
const OUT = '/workspace/acdm70';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = []; let oks = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (c) oks++; else fails.push(m); };
const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');

// ---- auditoria estática
const s557 = rd('solara557.js'), kb = rd('solara582kb.js'), s483 = rd('t483.js'), main = rd('main.js');
for (const [n, s] of [['solara557.js', s557], ['solara582kb.js', kb]]) {
  ok(!/\.\s*(?:innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|document\.write\s*\(/.test(s), 'auditoria: zero innerHTML/outerHTML/insertAdjacentHTML/document.write em src/' + n);
  ok(!/\beval\s*\(|new\s+Function\s*\(/.test(s), 'auditoria: zero eval/new Function em src/' + n);
  ok(!/https?:\/\//.test(s.replace(/^\s*\/\/.*$/gm, '')), 'auditoria: sem URLs externas em src/' + n);
  ok(!/\b(fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(/.test(s) && !/navigator\.sendBeacon/.test(s), 'auditoria: sem chamadas de rede em src/' + n);
}
ok(/import\('\.\/solara582kb\.js'\)/.test(s557) && !/import[^\n]*solara582kb/.test(main) && !/solara582kb/.test(s483) && !/from '\.\/solara582kb/.test(s557), 'leveza: solara582kb.js só por import() dinâmico dentro de solara557 (lazy via t483), fora do carregamento inicial');
ok(/maxLength = MAX_INPUT_LEN/.test(s557) && /slice\(0, MAX_INPUT_LEN\)/.test(s557), 'segurança: entrada limitada (maxLength + slice)');
ok(/qEchoEl\.textContent = 'Você: ' \+ cleanRaw/.test(s557) && /ansEl\.textContent = reply\.text/.test(s557), 'segurança: eco do usuário e resposta via textContent');
const banned = /\b(gta|nfs|marvel|iron man|homem de ferro|forza|grand theft|need for speed|rockstar)\b/i;
const bad = /\b(porra|merda|caralho|bosta|cacete|puta|viado)\b/i;
ok(!banned.test(kb + s557), 'conteúdo: sem marcas/franquias protegidas');
ok(!bad.test(kb + s557), 'conteúdo: sem palavrões');
if (!NEON) {
  ok(!fs.existsSync(path.join(root, 'src', 'voadores559.js')), 'Solara Bay: src/voadores559.js não existe');
  const flyLines = kb.split('\n').filter(l => /^\s*(s|n|onde|como|melhor|dicas|solara|neon):/.test(l) && /voador/i.test(l));
  ok(flyLines.length === 0, 'Solara Bay: nenhuma resposta da base cita carros voadores ' + JSON.stringify(flyLines.slice(0, 3)));
}

// [pergunta, ids aceitos, regex que a resposta deve conter, regex proibida]
const XSS = '<img src=x onerror=alert(1)>';
const Q = [
  ['como jogar', ['como-jogar'], /explor/i],
  ['qual o objetivo do jogo?', ['objetivo'], /mundo aberto|objetivo/i],
  ['como usar o litro?', ['nitro'], /nitro/i],
  ['como ativar o mito', ['nitro'], /nitro/i],
  ['o que é o estilo big track?', ['bigtruck-dirigibilidade'], /Big Truck/i],
  ['como faço?', ['bigtruck-dirigibilidade'], /CONTROLES/i],
  ['quais sao os controles', ['controles'], /W, A, S, D/],
  ['como jogar no celular?', ['controles-celular'], /celular/i],
  ['como usar o esqui?', ['prancha'], /prancha/i],
  ['botão de correr', ['prancha'], /prancha/i],
  ['onde fica o helicopetero', ['helicoptero'], /heliponto/i],
  ['quais carros tem', ['carros'], /esportivos/i],
  ['qual o melhor?', ['carros'], /melhor/i],
  ['como aceitar corrida', ['aceitar-corrida'], /10 m/],
  ['como fazer drift', ['drift'], /drift/i],
  ['corrida de jet ski', ['corridas-agua'], /jet ski/i],
  ['onde comprar roupa?', ['lojas-roupas'], /roupa/i],
  ['onde tem armadura?', ['armaduras'], /armadura/i],
  ['onde tunar o carro', ['tunagem'], /tunagem/i],
  ['onde fica a praia', ['praia'], /praia/i],
  ['lojas da orla', ['lojas-orla'], /lojas/i],
  ['onde fica a arena do big truck', ['arena'], /Arena/i],
  ['aguia solar som', ['radio'], /Águia Solar Som/],
  ['onde estou?', ['onde-estou'], /região/i],
  ['como ganhar dinheiro rapido', ['dinheiro-rapido'], /dinheiro/i],
  ['me dá mais dicas', ['dinheiro-rapido', 'dinheiro', 'passaros', 'premios'], /./],
  ['tem outro?', ['dinheiro-rapido', 'dinheiro', 'passaros', 'premios', 'fama', 'tunagem', 'lojas-roupas'], /./],
  ['carro preso, como destravar?', ['respawn'], /T/],
  ['o jogo está travando', ['desempenho'], /lento|qualidade/i],
  ['ônibus de 3 andares', ['onibus'], /3 andares/],
  [XSS, ['seguranca'], /segurança/i],
  NEON ? ['tem carros voadores?', ['carros-voadores'], /Voadores 2088/] : ['tem carros voadores?', ['ceu-solara'], /helicóptero/i, /voador/i],
  NEON ? ['como decolar?', ['carros-voadores', 'helicoptero', 'aviao'], /./] : ['como decolar o carro voador?', ['ceu-solara'], /helicóptero|avião/i, /voador/i],
  ['asdf qwer zxcv', ['fora-escopo'], /ajudar/i],
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  try {
    for (const [w, h, touch] of [[1280, 720, false], [390, 844, true]]) {
      const page = await browser.newPage();
      const errs = [];
      page.on('pageerror', e => { errs.push('pageerror: ' + e.message); });
      page.on('console', m => { if (m.type() === 'error' && !/favicon|suno\.com|aguia-solar-som|ERR_|Failed to load resource|404/.test(m.text())) errs.push('console: ' + m.text()); });
      page.on('dialog', async d => { errs.push('dialog: ' + d.message()); await d.dismiss(); });
      const kbReqs = [];
      page.on('request', r => { if (/solara582kb/.test(r.url())) kbReqs.push(r.url()); });
      await page.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
      await page.evaluateOnNewDocument(() => { try { localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 })); } catch (e) {} });
      await page.goto('http://127.0.0.1:' + PORT + '/?q=low', { waitUntil: 'load', timeout: 240000 });
      await page.waitForFunction('window.MBD_READY === true', { timeout: 400000 });
      const initialKb = kbReqs.length;
      await page.evaluate(() => { MBD.home().data.intro = true; });
      if (touch) await page.tap('#play'); else await page.click('#play');
      let ready = false;
      for (let i = 0; i < 200 && !ready; i++) {
        ready = await page.evaluate(() => { try { if (window.MBD && MBD.sim) MBD.sim(3, 1 / 30); } catch (e) {} const m = MBD.nov() && MBD.nov().get('solara557'); return !!(m && m.inspect().btnVisible && m.inspect().kbLoaded); });
        if (!ready) await sleep(500);
      }
      const vp = TAG + ' ' + w + 'x' + h;
      ok(ready, vp + ': Solara IA pronta e base ampliada carregada sob demanda (kb no início=' + initialKb + ', pedidos kb=' + kbReqs.length + ')');
      if (!ready) { await page.close(); continue; }
      const info0 = await page.evaluate(() => MBD.nov().get('solara557').inspect());
      ok(info0.kbStats && info0.kbStats.topics >= 50, vp + ': base com ' + (info0.kbStats && info0.kbStats.topics) + ' tópicos ' + JSON.stringify(info0.kbStats && info0.kbStats.cats));
      ok(info0.city === (NEON ? 'neon' : 'solara'), vp + ': cidade detectada = ' + info0.city);
      if (touch) await page.tap('#solaraAskBtn'); else await page.click('#solaraAskBtn');
      await sleep(600);
      const greet = await page.evaluate(() => document.getElementById('solaraAnsText').textContent);
      ok(/Solara/.test(greet), vp + ': saudação ao abrir: "' + greet.slice(0, 60) + '..."');

      let n = 0, shotDone = false;
      for (const [q, ids, must, mustNot] of Q) {
        await page.evaluate(() => { const m = MBD.nov().get('solara557'); m._cooldownUntil = 0; m._reqTimes = []; m._lastReqAt = 0; });
        // digitação real pelo campo + Enviar
        await page.evaluate(() => { document.getElementById('solaraAskInput').value = ''; });
        await page.focus('#solaraAskInput');
        await page.type('#solaraAskInput', q, { delay: 0 });
        const typed = await page.evaluate(() => document.getElementById('solaraAskInput').value);
        await page.evaluate(() => { document.getElementById('solaraAskForm').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
        await sleep(120);
        const r = await page.evaluate(() => {
          const m = MBD.nov().get('solara557'), inf = m.inspect();
          const ans = document.getElementById('solaraAnsText'), panel = document.getElementById('solara557Panel');
          const echo = panel.querySelector('.s557QEcho');
          const pr = panel.getBoundingClientRect();
          return { id: inf.lastReply && inf.lastReply.id, text: ans.textContent, ansChildren: ans.children.length, panelImgs: panel.querySelectorAll('img').length,
            echo: echo.textContent, echoHidden: echo.hidden, echoChildren: echo.children.length, xss: window.__XSS || window.__xss,
            chips: [...panel.querySelectorAll('.s557Chip')].map(c => c.textContent), topic: inf.lastTopic,
            inView: pr.left >= -1 && pr.top >= -1 && pr.right <= innerWidth + 2 && pr.bottom <= innerHeight + 2, inputMax: document.getElementById('solaraAskInput').maxLength };
        });
        n++;
        let good = ids.includes(r.id) && must.test(r.text) && (!mustNot || !mustNot.test(r.text));
        let extra = '';
        if (q === XSS) {
          good = good && r.echo.includes(XSS) && !r.echoHidden && r.echoChildren === 0 && r.ansChildren === 0 && r.panelImgs === 1 && !r.xss;
          extra = ' | eco="' + r.echo + '" filhosEco=' + r.echoChildren + ' imgsPainel=' + r.panelImgs + ' alert=' + r.xss;
        }
        if (typed.length > 220) good = false;
        ok(good, vp + ' #' + n + ' "' + q + '" -> ' + r.id + ' "' + r.text.slice(0, 90).replace(/\n/g, ' ') + '"' + extra + (typed !== q ? ' (digitado: ' + typed + ')' : ''));
        if (!shotDone && q === 'onde fica a arena do big truck') {
          await sleep(300);
          const f = path.join(OUT, (NEON ? 'neon-ia' : 'solara-ia') + (w === 1280 ? '' : '-celular') + '.png');
          await page.screenshot({ path: f }); console.log('SHOT ' + f + ' chips=' + JSON.stringify(r.chips));
          shotDone = true;
        }
        if (q === 'onde fica a arena do big truck') ok(r.chips.length >= 1 && r.chips.length <= 4, vp + ': sugestões de próximas perguntas após a resposta: ' + JSON.stringify(r.chips));
      }
      ok(n >= 25, vp + ': ' + n + ' perguntas testadas');
      // limite de tamanho
      const longLen = await page.evaluate(() => { const m = MBD.nov().get('solara557'); m._cooldownUntil = 0; m._reqTimes = []; m._lastReqAt = 0; const i = document.getElementById('solaraAskInput'); i.value = 'onde fica a praia ' + 'praia '.repeat(80); document.getElementById('solaraAskForm').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); const e = m.panel.querySelector('.s557QEcho').textContent; return { max: i.maxLength, echo: e.length - 7 }; });
      ok(longLen.max === 220 && longLen.echo <= 220, vp + ': entrada limitada a 220 (maxLength=' + longLen.max + ', eco=' + longLen.echo + ' caracteres)');
      // contexto: entra num carro e confere
      const ctx = await page.evaluate(() => { const m = MBD.nov().get('solara557'); return m.kb ? m.kb.readContext(m.G, m.city) : null; });
      ok(ctx && typeof ctx.inVehicle === 'boolean' && ctx.district, vp + ': contexto em tempo real ' + JSON.stringify(ctx));
      if (touch) await page.tap('#solaraCloseBtn'); else await page.click('#solaraCloseBtn');
      await sleep(300);
      const novErrs = await page.evaluate(() => MBD.nov().errs.slice());
      ok(errs.length === 0 && novErrs.length === 0, vp + ': errs=' + JSON.stringify(errs) + ' novErrs=' + JSON.stringify(novErrs));
      await page.close();
    }
  } finally { await browser.close(); }
  console.log('\n' + (fails.length ? 'FAILURES (' + fails.length + '):\n - ' + fails.join('\n - ') : 'ALL PASS') + ' (' + TAG + ': ' + oks + ' OK, ' + fails.length + ' falhas)');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error('ERRO', e); process.exit(2); });
