// t555: 100 Pássaros 3D de Miami Beach (10 espécies reais), bandos na areia que levantam voo,
// sons bioacústicos realistas e 10 colecionáveis.
// Uso: PORT=8955 node test/t555.js [tag]  (SHOTS=/workspace/t495/email salva 188-passaros-miami-beach.png)
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8955;
const SHOTS = process.env.SHOTS || '';
const TAG = process.argv[2] || 'solara';
const VPS = [[1280, 720], [390, 844], [844, 390]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const s = rd('passaros555.js'), s483 = rd('t483.js'), sMain = rd('main.js');
ok(!/\.innerHTML\s*=|insertAdjacentHTML|document\.write|outerHTML\s*=/.test(s), 'segurança: zero innerHTML em src/passaros555.js');
ok(!/\beval\s*\(|new\s+Function\s*\(/.test(s), 'segurança: zero eval/Function em src/passaros555.js');
ok(!/requestAnimationFrame/.test(s), 'fluidez: sem loop rAF próprio em src/passaros555.js');
ok(!/PointLight|SpotLight/.test(s), 'fluidez: sem luzes dinâmicas em src/passaros555.js');
ok(s483.includes("['passaros555', './passaros555.js', 'Passaros555']") && !/import[^\n]*passaros555/.test(sMain), 'lazy-load: src/passaros555.js registrado em src/t483.js e fora de src/main.js');

async function openAndWait(browser, w, h) {
  const page = await browser.newPage();
  const touch = w < 900;
  await page.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  const errs = [];
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => {
    if (m.type() === 'error' && !/favicon|suno\.com|aguia-solar-som|ERR_/.test(m.text())) {
      errs.push('console: ' + m.text());
    }
  });

  await page.evaluateOnNewDocument(() => {
    try { localStorage.clear(); } catch (e) {}
    try {
      localStorage.setItem('mbd-casa-v1', JSON.stringify({ intro: true, visits: 1 }));
      localStorage.setItem('nd-casa-v1', JSON.stringify({ intro: true, visits: 1 }));
    } catch (e) {}
  });

  await page.goto(`http://127.0.0.1:${PORT}/?q=low`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction('window.MBD_READY === true', { timeout: 120000 });
  await page.evaluate(() => {
    try { if (window.MBD && MBD.home && MBD.home() && MBD.home().data) MBD.home().data.intro = true; } catch (e) {}
  });
  await sleep(300);
  await page.click('#play');

  await page.waitForFunction(() => {
    if (!window.MBD || !MBD.nov || !MBD.nov()) return false;
    const mod = MBD.nov().get('passaros555');
    return !!(mod && mod.birds && mod.birds.length === 100);
  }, { timeout: 90000 });
  await sleep(700);
  return { page, errs };
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome-stable',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
  });
  try {
    for (const [w, h] of VPS) {
      const { page, errs } = await openAndWait(browser, w, h);

      const base = await page.evaluate(() => {
        const mod = MBD.nov().get('passaros555');
        const inf = mod.inspect();
        const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
        return { inf, overflow };
      });

      const inf = base.inf;
      ok(inf.totalBirds === 100, `[${w}x${h}] exatamente 100 pássaros criados (got ${inf.totalBirds})`);
      ok(inf.speciesCount === 10, `[${w}x${h}] exatamente 10 espécies distintas (got ${inf.speciesCount})`);
      const ids = inf.species.map(s => s.id);
      ok(ids.includes('colhereiro') && ids.includes('flamingo') && ids.includes('garca'), `[${w}x${h}] inclui Colhereiro-rosado, Flamingo-americano e Garça-branca-grande`);
      ok(inf.species.every(s => s.count === 10), `[${w}x${h}] 10 pássaros por espécie`);
      ok(inf.sandCount >= 50 && inf.flyingCount >= 40, `[${w}x${h}] distribuição na areia (${inf.sandCount}) + voando (${inf.flyingCount})`);
      ok(inf.collectiblesTotal === 10, `[${w}x${h}] 10 colecionáveis criados`);
      if (inf.sampleSandBird) {
        const dy = Math.abs(inf.sampleSandBird.y - inf.sampleSandBird.groundY);
        ok(dy < 0.05, `[${w}x${h}] pássaro na areia apoiado no chão (dy=${dy.toFixed(4)}m)`);
      } else {
        ok(false, `[${w}x${h}] sampleSandBird ausente`);
      }
      ok(!base.overflow, `[${w}x${h}] zero overflow horizontal`);

      if (w === 1280) {
        // 1) Print real da praia com pássaros 3D coloridos (Colhereiro-rosado, Flamingo, Garça-branca, Arara e colecionável)
        if (SHOTS) {
          await page.evaluate(() => {
            try { const s = MBD.nov().get('solara553'); if (s && s.close) s.close(); } catch (e) {}
            const mod = MBD.nov().get('passaros555');
            const p = mod.G.player;
            const v = p.vehicle;
            // Posiciona na praia central olhando para a areia e o mar (-z / +x)
            if (v) { v.x = 348; v.z = -12; v.h = Math.PI * 0.85; v.vx = 0; v.vz = 0; v.vf = 0; }
            else { p.x = 348; p.z = -12; p.h = Math.PI * 0.85; }
            // Coloca o colecionável do Colhereiro-rosado e um bando colorido bem à frente na areia (-z) e no céu
            const groundSpecies = ['colhereiro', 'flamingo', 'garca', 'ibis', 'pelicano', 'colhereiro', 'flamingo', 'garca'];
            const used = new Set();
            let k = 0;
            for (const sp of groundSpecies) {
              const b = mod.birds.find(x => x.speciesId === sp && !used.has(x.idx));
              if (!b) continue;
              used.add(b.idx);
              b.state = 'sand';
              b.flock.state = 'sand';
              b.flock.timer = 60;
              const ox = 346 + (k % 4) * 2.6;
              const oz = -19 - Math.floor(k / 4) * 3.2;
              b.x = ox; b.z = oz; b.targetX = ox; b.targetZ = oz; b.homeX = ox; b.homeZ = oz;
              b.heading = -0.5 + (k % 3) * 0.5;
              b.rig.root.position.set(b.x, b.y, b.z);
              b.rig.root.rotation.y = b.heading;
              k++;
            }
            // E 5 pássaros voando no céu logo acima da areia
            const airSpecies = ['arara', 'gaivota', 'fragata', 'aguia_pescadora', 'trinta_reis'];
            let a = 0;
            for (const sp of airSpecies) {
              const b = mod.birds.find(x => x.speciesId === sp && !used.has(x.idx));
              if (!b) continue;
              used.add(b.idx);
              b.x = 347 + a * 2.3;
              b.y = 3.6 + (a % 2) * 1.1;
              b.z = -24 - a * 1.4;
              b.rig.root.position.set(b.x, b.y, b.z);
              b.rig.wingL.rotation.set(0, 0, 0.45);
              b.rig.wingR.rotation.set(0, 0, -0.45);
              a++;
            }
          });
          await sleep(600);
          // Reaplica posições aéreas antes do clique caso o bando aéreo tenha avançado 1 frame
          await page.evaluate(() => {
            const mod = MBD.nov().get('passaros555');
            const airSpecies = ['arara', 'gaivota', 'fragata', 'aguia_pescadora', 'trinta_reis'];
            airSpecies.forEach((sp, a) => {
              const b = mod.birds.find(x => x.speciesId === sp && x.state === 'flying');
              if (b) {
                b.x = 346 + a * 2.4;
                b.y = 3.4 + (a % 2) * 1.2;
                b.z = -23 - (a % 3) * 1.8;
                b.rig.root.position.set(b.x, b.y, b.z);
              }
            });
          });
          await sleep(250);
          fs.mkdirSync(SHOTS, { recursive: true });
          const shotPath = path.join(SHOTS, '188-passaros-miami-beach.png');
          await page.screenshot({ path: shotPath });
          console.log('SHOT ' + shotPath);
        }

        // 2) Simula aproximação do carro a um bando na areia e verifica decolagem + ganho de altitude + som
        const flockBefore = await page.evaluate(() => {
          const mod = MBD.nov().get('passaros555');
          const fl = mod.flocks.find(f => f.kind === 'sand' && f.state === 'sand');
          const p = mod.G.player;
          const v = p.vehicle;
          const b0 = fl.birds[0];
          const initY = b0.y;
          const initSounds = mod.stats.soundsPlayed;
          const initTakeoffs = mod.stats.takeoffsTriggered;
          // Move o carro para 6m do bando na areia
          if (v) { v.x = fl.x - 6; v.z = fl.z; v.vx = 6; v.vz = 0; v.vf = 6; }
          else { p.x = fl.x - 6; p.z = fl.z; }
          return { flockId: fl.id, birdIdx: b0.idx, initY, initSounds, initTakeoffs };
        });

        await page.waitForFunction((info) => {
          const mod = MBD.nov().get('passaros555');
          const b0 = mod.birds[info.birdIdx];
          return b0 && (b0.y - info.initY) > 1.6;
        }, { timeout: 15000 }, flockBefore);

        const flockAfter = await page.evaluate((info) => {
          const mod = MBD.nov().get('passaros555');
          const fl = mod.flocks.find(f => f.id === info.flockId);
          const b0 = mod.birds[info.birdIdx];
          return {
            flockState: fl.state,
            birdState: b0.state,
            y: b0.y,
            dy: b0.y - info.initY,
            takeoffs: mod.stats.takeoffsTriggered - info.initTakeoffs,
            sounds: mod.stats.soundsPlayed - info.initSounds,
            lastSound: mod.stats.lastSoundSpecies,
          };
        }, flockBefore);

        ok(flockAfter.takeoffs >= 1 && (flockAfter.flockState === 'takeoff' || flockAfter.flockState === 'flying'),
          `[1280x720] bando levantou voo ao carro se aproximar (state=${flockAfter.flockState}, takeoffs=${flockAfter.takeoffs})`);
        ok(flockAfter.dy > 1.5, `[1280x720] pássaro ganhou altitude ao decolar (dy=+${flockAfter.dy.toFixed(2)}m)`);
        ok(flockAfter.sounds >= 1, `[1280x720] som da espécie disparou na decolagem (last=${flockAfter.lastSound})`);

        // 3) Simula coleta de 3 colecionáveis de espécies diferentes + testa os 10 perfis sonoros
        const colRes = await page.evaluate(async () => {
          const mod = MBD.nov().get('passaros555');
          const p = mod.G.player;
          const v = p.vehicle;
          const targets = ['colhereiro', 'flamingo', 'garca'];
          for (const id of targets) {
            const c = mod.collectibles.find(x => x.id === id);
            if (v) { v.x = c.x; v.z = c.z; v.vx = 0; v.vz = 0; v.vf = 0; }
            else { p.x = c.x; p.z = c.z; }
            for (let t = 0; t < 25 && !c.collected; t++) {
              await new Promise(r => requestAnimationFrame(r));
            }
          }
          const inf = mod.inspect();
          const saved = JSON.parse(localStorage.getItem('passaros555_v1') || '{}');

          // Testa todos os 10 perfis sonoros distintos sem erro
          const soundOk = [];
          for (const sp of inf.species) {
            const r = mod.playBirdSound(sp.id, true);
            soundOk.push(r ? sp.id : null);
          }
          return {
            collectedCount: inf.collectedCount,
            collectedIds: inf.collectedIds,
            savedCount: Array.isArray(saved.collected) ? saved.collected.length : 0,
            soundOkCount: soundOk.filter(Boolean).length,
            totalSounds: mod.stats.soundsPlayed,
          };
        });

        ok(colRes.collectedCount === 3 && colRes.collectedIds.includes('colhereiro') && colRes.collectedIds.includes('flamingo') && colRes.collectedIds.includes('garca'),
          `[1280x720] coleta de 3 espécies funcionou (${colRes.collectedIds.join(', ')})`);
        ok(colRes.savedCount === 3, `[1280x720] progresso salvo no localStorage (passaros555_v1: ${colRes.savedCount}/10)`);
        ok(colRes.soundOkCount === 10, `[1280x720] todos os 10 perfis sonoros tocaram sem erro (${colRes.soundOkCount}/10, total=${colRes.totalSounds})`);
      }

      ok(errs.length === 0, `[${w}x${h}] zero erros no console/página (${errs.join(' | ')})`);
      await page.close();
    }
  } finally {
    await browser.close();
  }

  if (fails.length) {
    console.error('FAILS (' + TAG + '):', fails.length);
    process.exit(1);
  }
  console.log('ALL PASS (' + TAG + ')');
})();
