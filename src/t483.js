// t483: central das novidades (rampas de vidro + tunados da praia, píer de jet skis, metrô branco, aviões modernos).
// Um gancho só em main.js: cada parte é criada aqui, com proteção — se uma falhar, o resto do jogo segue normal.
import { Rampas } from './rampas.js';
import { JetPier } from './jetpier.js';
import { Metro } from './metro.js';
import { Avioes } from './avioes.js';

export class Novidades {
  constructor(G, parts = {}) {
    this.G = G; this.parts = {}; this.errs = [];
    const mk = (k, C) => { if (!C) return; try { this.parts[k] = new C(G); } catch (e) { this.errs.push(k + ': ' + e.message); console.warn('t483', k, e); } };
    mk('rampas', Rampas); mk('jetpier', JetPier); mk('metro', Metro); mk('avioes', Avioes); for (const [k, C] of Object.entries(parts)) mk(k, C);
  }
  get(k) { return this.parts[k]; }
  update(dt, t, camera) { for (const k in this.parts) { const p = this.parts[k]; if (!p.update || p.dead) continue; try { p.update(dt, t, camera); } catch (e) { p.dead = true; this.errs.push(k + ': ' + e.message); console.warn('t483', k, e); } } }
  act() { for (const k in this.parts) { const p = this.parts[k]; if (p.act && !p.dead && p.act()) return true; } return false; }
  cam(camera, dt) { for (const k in this.parts) { const p = this.parts[k]; if (p.cam && !p.dead && p.cam(camera, dt)) return true; } return false; }
  drive(dt, mx, my, input) { for (const k in this.parts) { const p = this.parts[k]; if (p.drive && !p.dead && p.drive(dt, mx, my, input)) return true; } return false; }
}
