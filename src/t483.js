// t483/t540: central lazy-load das novidades com time-slicing por orçamento de quadro (<= 8 ms).
const MODS = [['motor92', './motor92.js', 'Motor92'], ['som98', './som98.js', 'Som98'], ['lote98', './lote98.js', 'Lote98'], ['rampas', './rampas.js', 'Rampas'], ['jetpier', './jetpier.js', 'JetPier'], ['metro', './metro.js', 'Metro'], ['avioes', './avioes.js', 'Avioes'], ['encontros', './encontros.js', 'Encontros'], ['panoramico', './panoramico.js', 'Panoramico'], ['vida', './vida489.js', 'Vida489'], ['calcada', './calcada489.js', 'Calcada489'], ['bordo', './bordo490.js', 'Bordo490'], ['jettune', './jettune490.js', 'JetTune490'], ['gfx', './gfx490.js', 'Gfx490'], ['hud', './hud492.js', 'Hud492'], ['arcade', './arcade495.js', 'Arcade495'], ['ride', './ride495.js', 'Ride495'], ['lojas', './lojas496.js', 'Lojas496'], ['cidade', './cidade499.js', 'Cidade499'], ['janelas', './janelas503.js', 'Janelas503'], ['orla', './orla504.js', 'Orla504'], ['esportes', './esportes505.js', 'Esportes505'], ['onibus', './onibus507.js', 'Onibus507'], ['corridas', './corridas508.js', 'Corridas508'], ['ilhas509', './ilhas509.js', 'Ilhas509'], ['lojas511', './lojas511.js', 'Lojas511'], ['racemenu512', './racemenu512.js', 'RaceMenu512'], ['re513', './re513.js', 'Re513'], ['prancha517', './prancha517.js', 'Prancha517'], ['lojasOrla518', './lojasOrla518.js', 'LojasOrla518'], ['armaduras519', './armaduras519.js', 'Armaduras519'], ['tunagem521', './tunagem521.js', 'Tunagem521'], ['agua523', './agua523.js', 'Agua523'], ['torre524', './torre524.js', 'Torre524'], ['rachas525', './rachas525.js', 'Rachas525'], ['avioes526', './avioes526.js', 'Avioes526'], ['drift528', './drift528.js', 'Drift528'], ['fama529', './fama529.js', 'Fama529'], ['monster530', './monster530.js', 'Monster530'], ['vidro531', './vidro531.js', 'Vidro531'], ['torre533', './torre533.js', 'Torre533'], ['dualstick534', './dualstick534.js', 'DualStick534'], ['voo535', './voo535.js', 'Voo535'], ['bikes536', './bikes536.js', 'Bikes536'], ['ponte538', './ponte538.js', 'Ponte538'], ['arena537', './arena537.js', 'Arena537'], ['aviso539', './aviso539.js', 'Aviso539'], ['volante541', './volante541.js', 'Volante541'], ['links542', './links542.js', 'Links542'], ['torres2088', './torres2088.js', 'Torres2088'], ['sair543', './sair543.js', 'Sair543'], ['tela544', './tela544.js', 'Tela544'], ['tv545', './tv545.js', 'Tv545'], ['solara553', './solara553.js', 'Solara553'], ['passaros555', './passaros555.js', 'Passaros555'], ['solara557', './solara557.js', 'Solara557'], ['drift558', './drift558.js', 'Drift558'], ['dirigivel560', './dirigivel560.js', 'Dirigivel560'], ['painel575', './painel575.js', 'Painel575'], ['bigtruck581', './bigtruck581.js', 'Bigtruck581'], ['holo583', './holo583.js', 'Holo583'], ['predios584', './predios584.js', 'Predios584'], ['npcs585', './npcs585.js', 'Npcs585'], ['ilhaoffroad586', './ilhaoffroad586.js', 'IlhaOffroad586'], ['toquio587', './toquio587.js', 'Toquio587'], ['relogio588', './relogio588.js', 'Relogio588'], ['garagem589', './garagem589.js', 'Garagem589'], ['skins590', './skins590.js', 'Skins590'], ['avatar591', './avatar591.js', 'Avatar591'], ['agil595', './agil595.js', 'Agil595'], ['tunagem596', './tunagem596.js', 'Tunagem596'], ['avatares597', './avatares597.js', 'Avatares597'], ['passaros93', './passaros93.js', 'Passaros93'], ['agua94', './agua94.js', 'Agua94'], ['janelas95', './janelas95.js', 'Janelas95'], ['animais97', './animais97.js', 'Animais97'], ['convite101', './convite101.js', 'Convite101'], ['maya102', './maya102.js', 'Maya102'], ['peixes104', './peixes104.js', 'Peixes104'], ['marina106', './marina106.js', 'Marina106'], ['agua111', './agua111.js', 'Agua111'], ['praia113', './praia113.js', 'Praia113'], ['pontos112', './pontos112.js', 'Pontos112']];

export class Novidades {
  constructor(G) { if (G && G.renderer && G.renderer.debug) G.renderer.debug.checkShaderErrors = false; /* ACDM-92: shaders do boot já validados; programas novos (depois do JOGAR) compilam sem esperar o log do driver = menos travadinhas */ this.G = G; this.parts = {}; this.errs = []; this.loaded = false; this.loading = null; this._initQ = []; this._impDone = false; this._fid = 0; G._tryBuild = () => { if (G._bf === this._fid) return false; G._bf = this._fid; return true; }; }
  load() {
    if (this.loading) return this.loading;
    this.loading = (async () => {
      for (let i = 0; i < MODS.length; i += 6) {
        const batch = await Promise.all(MODS.slice(i, i + 6).map(([k, f, c]) => import(new URL(f, import.meta.url).href).then(m => [k, m[c]]).catch(e => { this.errs.push(k + ': ' + e.message); return [k, null]; })));
        for (const it of batch) this._initQ.push(it);
      }
      this._impDone = true;
    })();
    return this.loading;
  }
  get(k) { return this.parts[k]; }
  update(dt, t, camera) {
    if (!this.loading) { if (this.G.started) this.load(); return; }
    if (!this._dbg92 && this.G.renderer && this.G.renderer.debug) { this.G.renderer.debug.checkShaderErrors = false; this._dbg92 = true; } // ACDM-92: programas novos compilam sem esperar o log do driver (menos travadinhas)
    dt = Math.max(0, Math.min(0.05, dt || 0));
    this._fid++;
    const G = this.G;
    if (this._initQ.length) {
      const t0 = performance.now(); let n = 0;
      G._bf = this._fid;
      while (this._initQ.length && n < 3 && (n === 0 || performance.now() - t0 < 8)) {
        const [k, C] = this._initQ.shift();
        if (C) { try { this.parts[k] = new C(G); } catch (e) { this.errs.push(k + ': ' + e.message); console.warn('t483', k, e); } }
        n++;
      }
    } else if (this._impDone && !this.loaded) { this.loaded = true; }
    for (const k in this.parts) { const p = this.parts[k]; if (!p.update || p.dead) continue; try { p.update(dt, t, camera); } catch (e) { p.dead = true; this.errs.push(k + ': ' + e.message); console.warn('t483', k, e); } }
  }
  act() { for (const k in this.parts) { const p = this.parts[k]; if (p.act && !p.dead) { try { if (p.act()) return true; } catch (e) { p.dead = true; this.errs.push(k + ': ' + e.message); } } } return false; }
  cam(camera, dt) { for (const k in this.parts) { const p = this.parts[k]; if (p.cam && !p.dead) { try { if (p.cam(camera, dt)) return true; } catch (e) { p.dead = true; this.errs.push(k + ': ' + e.message); } } } return false; }
  drive(dt, mx, my, input) { for (const k in this.parts) { const p = this.parts[k]; if (p.drive && !p.dead) { try { if (p.drive(dt, mx, my, input)) return true; } catch (e) { p.dead = true; this.errs.push(k + ': ' + e.message); } } } return false; }
}
