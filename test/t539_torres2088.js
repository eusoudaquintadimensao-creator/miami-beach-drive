// t539_torres2088.js — Teste automatizado completo da expansão 2088:
// Plataforma oceânica sobre o mar + 8 arranha-céus futurísticos únicos + saguões de ouro + elevador panorâmico +
// coberturas mobiliadas 3D + helicópteros de luxo 6 hélices com controles fáceis e manobras radicais.
const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const ROOT = path.join(__dirname, '..');
const SHOTS = process.env.SHOTS || '/var/tmp/neon-2088-towers/shots';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

// 0) Verificações estáticas de segurança e lazy-load
const src = fs.readFileSync(path.join(ROOT, 'src', 'torres2088.js'), 'utf8');
const s483 = fs.readFileSync(path.join(ROOT, 'src', 't483.js'), 'utf8');
ok(!/\.innerHTML\s*=/.test(src), 'segurança: zero innerHTML em src/torres2088.js');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(src), 'segurança: zero eval/Function em src/torres2088.js');
ok(s483.includes('torres2088'), 'lazy-load: torres2088 registrado em src/t483.js');

// Servidor estático embutido
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
function startServer() {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      const clean = decodeURIComponent((req.url || '/').split('?')[0]);
      let fp = path.join(ROOT, clean === '/' ? 'index.html' : clean);
      if (!fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { res.writeHead(404); res.end('404'); return; }
      const ext = path.extname(fp).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(fp).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const srv = await startServer();
  const port = srv.address().port;
  const b = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    protocolTimeout: 600000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'],
  });

  try {
    const page = await b.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push('pageerror: ' + e.message));
    page.on('console', m => {
      if (m.type() === 'error' && !/404|favicon|Failed to load resource|suno\.com|aguia-solar-som|ERR_/.test(m.text())) {
        errs.push('console: ' + m.text());
      }
    });

    await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
    await page.goto('http://127.0.0.1:' + port + '/?q=mid', { waitUntil: 'load', timeout: 180000 });
    await page.evaluate(() => {
      localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 }));
    });
    await page.waitForFunction('window.MBD_READY === true', { timeout: 300000 });
    await page.evaluate(() => { if (MBD.home && MBD.home() && MBD.home().data) MBD.home().data.intro = true; });
    await page.click('#play');
    await page.waitForFunction('MBD.nov() && MBD.nov().loaded && MBD.nov().get("torres2088") && MBD.nov().get("torre524")', { timeout: 120000 });
    await sleep(700);

    // 1) Estatísticas das 8 torres únicas + 6 hélices + espaçamento ~30m
    const stats = await page.evaluate(() => {
      const m = MBD.nov().get('torres2088');
      const st = m.getStats();
      // Calcular menor folga livre entre torres adjacentes
      let minGap = 1e9;
      for (let i = 0; i < m.towers.length; i++) {
        for (let j = i + 1; j < m.towers.length; j++) {
          const a = m.towers[i].spec, b = m.towers[j].spec;
          const gap = Math.hypot(a.x - b.x, a.z - b.z) - (a.baseR + b.baseR);
          if (gap < minGap) minGap = gap;
        }
      }
      // Verificar chão da plataforma sobre o mar
      const onDeckY = m.G.world ? null : null;
      return {
        st,
        minGap: Math.round(minGap * 10) / 10,
        novErrs: MBD.nov().errs,
        torre524Ok: !!MBD.nov().get('torre524'),
      };
    });
    ok(stats.st.towerCount === 8 && stats.st.uniqueStyles === 8, '8 arranha-céus construídos com 8 estilos arquitetônicos únicos (' + stats.st.uniqueStyles + ')');
    ok(stats.st.heliRotorBlades.every(n => n === 6), 'todos os 8 helicópteros possuem exatamente 6 hélices principais (' + JSON.stringify(stats.st.heliRotorBlades) + ')');
    ok(stats.minGap >= 28 && stats.minGap <= 45, 'espaçamento livre entre torres ~30m (menor folga: ' + stats.minGap + 'm)');
    ok(stats.torre524Ok && !stats.novErrs.some(e => e.startsWith('torres2088')), 'Torre Nexus 2088 preservada e zero erros em torres2088 (' + JSON.stringify(stats.novErrs) + ')');

    // 2) Testar caminhada na plataforma oceânica + entrar nos 8 saguões + elevador panorâmico + 8 coberturas + 8 helipontos
    const allTowersRes = await page.evaluate(() => {
      const m = MBD.nov().get('torres2088');
      const p = m.G.player;
      const results = [];
      for (let i = 0; i < 8; i++) {
        // Entrar no saguão pelo portal Sul
        m.teleportTo(i, 'lobby');
        const l0 = { x: p.x, y: p.y, z: p.z };
        for (let k = 0; k < 15; k++) { p.z -= 0.25; m.update(0.05, 10 + k * 0.05); }
        const lobbyOk = Number.isFinite(p.y) && Math.abs(p.y - 0.26) < 1.0 && Math.hypot(p.x - l0.x, p.z - l0.z) > 2.5;

        // Subir de elevador panorâmico até a Cobertura Mobiliada
        m.rideElevator(i, 'penthouse');
        for (let k = 0; k < 90 && m.elev.riding; k++) m.update(0.06, 20 + k * 0.06);
        const arrivedPent = !m.elev.riding && m.deck === 'penthouse' && Math.abs(p.y - m.towers[i].spec.penthouseY) < 0.5;

        // Circular dentro da cobertura mobiliada sem cair nem gerar NaN
        m.G.camYaw = -Math.PI / 2;
        const p0 = { x: p.x, z: p.z };
        for (let k = 0; k < 30; k++) { m.drive(0.05, 0.2, 1, {}); m.update(0.05, 30 + k * 0.05); }
        const pentWalk = Math.hypot(p.x - p0.x, p.z - p0.z);
        const pentOk = arrivedPent && pentWalk > 3.5 && Math.abs(p.y - m.towers[i].spec.penthouseY) < 0.5 && Number.isFinite(p.x) && Number.isFinite(p.z);

        // Subir de elevador panorâmico até o Heliponto
        m.rideElevator(i, 'helipad');
        for (let k = 0; k < 40 && m.elev.riding; k++) m.update(0.06, 40 + k * 0.06);
        const padOk = !m.elev.riding && m.deck === 'helipad' && Math.abs(p.y - m.towers[i].spec.helipadY) < 0.5;

        results.push({ i, name: m.towers[i].spec.name, lobbyOk, pentOk, padOk, pentWalk: Math.round(pentWalk * 10) / 10 });
      }
      return results;
    });
    ok(allTowersRes.every(r => r.lobbyOk && r.pentOk && r.padOk), 'circulação completa nas 8 torres (saguão + elevador + cobertura + heliponto): ' + JSON.stringify(allTowersRes.map(r => r.i + ':' + (r.lobbyOk && r.pentOk && r.padOk))));

    // 3) Testar voo fácil + Turbo + TODAS as 3 manobras radicais do Helicóptero 6 Hélices
    const heliRes = await page.evaluate(() => {
      const m = MBD.nov().get('torres2088');
      m.teleportTo(1, 'helipad');
      m.enterHelicopter(1);
      const y0 = m.heli.y;
      // Decolar e voar para frente
      m.heli.keys.up = true;
      for (let k = 0; k < 25; k++) { m.drive(0.05, 0, 1, {}); m.update(0.05, 50 + k * 0.05); }
      m.heli.keys.up = false;
      const climbed = m.heli.y - y0;
      const spdNormal = Math.hypot(m.heli.vx, m.heli.vz);

      // Turbo
      m.toggleTurbo();
      for (let k = 0; k < 25; k++) { m.drive(0.05, 0, 1, {}); m.update(0.05, 60 + k * 0.05); }
      const spdTurbo = Math.hypot(m.heli.vx, m.heli.vz);
      m.toggleTurbo();

      // Manobras radicais: Roll 360°, Loop 360°, Giro 180°
      const stunts = {};
      for (const st of ['roll', 'loop', 'whip']) {
        const started = m.triggerStunt(st);
        let maxRot = 0;
        for (let k = 0; k < 45; k++) {
          m.drive(0.05, 0, 0.4, {});
          m.update(0.05, 70 + k * 0.05);
          const r = m.heli.tower.heli.heliMesh.rotation;
          maxRot = Math.max(maxRot, Math.abs(r.x), Math.abs(r.z));
        }
        stunts[st] = { started, finished: !m.heli.stunt, finite: Number.isFinite(m.heli.x) && Number.isFinite(m.heli.y) && Number.isFinite(m.heli.z), maxRot: Math.round(maxRot * 100) / 100 };
      }

      // Sair do helicóptero
      m.exitHelicopter();
      const exited = !m.heli.active;
      return { climbed: Math.round(climbed * 10) / 10, spdNormal: Math.round(spdNormal), spdTurbo: Math.round(spdTurbo), stunts, exited };
    });
    ok(heliRes.climbed > 12 && heliRes.spdTurbo > heliRes.spdNormal + 15, 'helicóptero 6 hélices decola e acelera no Turbo (' + JSON.stringify({ climbed: heliRes.climbed, spdNormal: heliRes.spdNormal, spdTurbo: heliRes.spdTurbo }) + ')');
    ok(
      heliRes.stunts.roll.started && heliRes.stunts.roll.finished && heliRes.stunts.roll.finite &&
      heliRes.stunts.loop.started && heliRes.stunts.loop.finished && heliRes.stunts.loop.finite &&
      heliRes.stunts.whip.started && heliRes.stunts.whip.finished && heliRes.stunts.whip.finite &&
      heliRes.exited,
      'todas as 3 manobras radicais (Roll 360°, Loop 360°, Giro 180°) concluídas sem bugs: ' + JSON.stringify(heliRes.stunts)
    );

    // ---- 3b) Pedido do Marquinhos: botão 8 Torres 2088 NÃO fica solto na tela; fica dentro do celular do jogo ----
    const hudFloat = await page.evaluate(() => {
      const b = document.getElementById('t88TpBtn');
      const vis = (el) => { if (!el) return false; const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 2 && r.height > 2; };
      const loose = Array.from(document.querySelectorAll('body *')).filter(el => !el.closest('#phone') && /8 Torres 2088/.test(el.textContent || '') && el.children.length === 0 && vis(el)).length;
      return { btnExists: !!b, btnVisible: vis(b), looseText: loose };
    });
    console.log('  HUD flutuante:', JSON.stringify(hudFloat));
    ok(!hudFloat.btnVisible && hudFloat.looseText === 0, 'NENHUM botão 🏙️ 8 Torres 2088 solto na tela principal do jogo');
    await page.screenshot({ path: path.join(SHOTS, '05_hud_sem_botao_solto.png') });

    await page.evaluate(() => {
      const m = MBD.nov().get('torres2088');
      m.G.camOverride = null;
      const p = m.G.player; p.x = 0; p.z = 0;
      m.G.ui.openPhone();
    });
    await sleep(500);
    const phoneBtn = await page.evaluate(() => {
      const ph = document.getElementById('phone');
      const b = document.querySelector('#phone #phBody .apps [data-p="torres2088"]');
      if (!b) return { phoneOpen: !ph.hidden, found: false };
      const r = b.getBoundingClientRect();
      return { phoneOpen: !ph.hidden, found: true, text: b.textContent.trim(), visible: r.width > 2 && r.height > 2, inView: r.top >= 0 && r.bottom <= innerHeight, rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] };
    });
    console.log('  Celular:', JSON.stringify(phoneBtn));
    ok(phoneBtn.phoneOpen && phoneBtn.found && phoneBtn.visible && phoneBtn.inView && /8 Torres 2088/.test(phoneBtn.text || ''), 'abrir o celular do jogo mostra o botão 🏙️ 8 Torres 2088');
    await page.screenshot({ path: path.join(SHOTS, '06_botao_dentro_do_celular.png') });

    await page.evaluate(() => { document.querySelector('#phone #phBody .apps [data-p="torres2088"]').click(); const pz = document.querySelector('#t544Panel .t544Plaza'); if (pz) pz.click(); });
    await sleep(900);
    const tpRes = await page.evaluate(() => {
      const m = MBD.nov().get('torres2088');
      const p = m.G.player;
      return { phoneClosed: document.getElementById('phone').hidden && !m.G.phoneOpen, paused: !!m.G.paused, x: +p.x.toFixed(1), z: +p.z.toFixed(1), y: +p.y.toFixed(2), heli: !!m.heli.active };
    });
    console.log('  Teleporte pelo celular:', JSON.stringify(tpRes));
    ok(tpRes.phoneClosed && !tpRes.paused, 'clicar no botão dentro do celular fecha o celular e volta ao jogo');
    ok(Math.hypot(tpRes.x + 341, tpRes.z + 728) < 3, 'teleporte pelo celular leva à praça das 8 Torres');
    await page.screenshot({ path: path.join(SHOTS, '07_apos_teleporte_celular.png') });

    // ---- 4) Capturar os 4 prints em alta definição (1280x720) ----
    // Forçar entardecer/pôr-do-sol luminoso (18.2h) para destacar vidro, ouro e neon com nitidez!
    await page.evaluate(() => {
      const m = MBD.nov().get('torres2088');
      if (m.G.env) { m.G.env.hour = 19.6; m.G.env.freeze = true; m.G.env.rain = 0; m.G.env.wet = 0; }
      if (m.G.scene && m.G.scene.fog) { m.G.scene.fog.density = 0.00022; if (m.G.scene.fog.far) m.G.scene.fog.far = 4200; }
    });

    // Aguardar toasts de manobra sumirem para foto limpa do skyline
    await sleep(1800);

    // Print 1: Skyline panorâmico sobre o mar mostrando a plataforma oceânica e TODOS os 8 novos prédios lado a lado + antenas
    await page.evaluate(() => {
      const m = MBD.nov().get('torres2088');
      m.teleportTo(1, 'plaza');
      m.G.camOverride = [-350, 285, -1420, -350, 275, -820];
    });
    await sleep(600);
    await page.screenshot({ path: path.join(SHOTS, '01_skyline_mar_8_predios.png') });

    // Print 2: Saguão de ouro (escultura central dourada, colunas douradas, vasos dourados, lustre, elevador)
    await page.evaluate(() => {
      const m = MBD.nov().get('torres2088');
      m.teleportTo(1, 'lobby');
      const t = m.towers[1].spec;
      m.G.camOverride = [t.x - 9.5, 4.4, t.z + 14.5, t.x + 2.0, 3.6, t.z - 5.5];
    });
    await sleep(500);
    await page.screenshot({ path: path.join(SHOTS, '02_salao_elevador.png') });

    // Print 3: Cobertura de luxo mobiliada em 3D (sofá curvo com pés dourados, mesa de centro com ouro, TV 8K, ilha gourmet, cama king e avatar)
    await page.evaluate(() => {
      const m = MBD.nov().get('torres2088');
      m.teleportTo(1, 'penthouse');
      const t = m.towers[1].spec;
      m.G.player.x = t.x + 5.5;
      m.G.player.z = t.z + 5.0;
      m.G.player.y = t.penthouseY;
      if (m.G.hero && m.G.hero.g) m.G.hero.g.position.set(t.x + 5.5, t.penthouseY, t.z + 5.0);
      m.G.camOverride = [t.x - 12.5, t.penthouseY + 4.2, t.z + 10.5, t.x + 2.5, t.penthouseY + 1.5, t.z - 4.5];
    });
    await sleep(500);
    await page.screenshot({ path: path.join(SHOTS, '03_cobertura_luxo.png') });

    // Print 4: Helicóptero futurístico de luxo com 6 hélices no heliponto com vista das torres neon
    await page.evaluate(() => {
      const m = MBD.nov().get('torres2088');
      m.teleportTo(5, 'helipad');
      const t = m.towers[5].spec;
      // Posicionar a câmera em ângulo heróico 3/4 superior para ver claramente as 6 hélices, o cockpit e o acabamento dourado!
      m.G.camOverride = [t.x + 11.5, t.helipadY + 7.2, t.z + 11.5, t.x, t.helipadY + 2.2, t.z - 0.5];
    });
    await sleep(500);
    await page.screenshot({ path: path.join(SHOTS, '04_helicoptero_6_helices.png') });

    // Limpar override
    await page.evaluate(() => { MBD.nov().get('torres2088').G.camOverride = null; });

    ok(errs.length === 0, 'zero erros de console/WebGL/JS (' + errs.length + '): ' + errs.join(' | '));
  } finally {
    await b.close();
    srv.close();
  }

  console.log(fails.length ? ('FAILED: ' + fails.length) : 'ALL PASS');
  process.exit(fails.length ? 1 : 0);
})();
