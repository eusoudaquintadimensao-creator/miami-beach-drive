// t575 (ACDM-75): limpar o HUD — botão "Painel do Carro" no canto superior direito que abre os controles
// secundários do carro (Farol, Buzina, Neutro, Controles); Solara IA e avisos do jogo ancorados nos cantos de cima,
// fora da frente do carro e sem cobrir botões. Carregado depois do Jogar pelo t483 (0 KB no carregamento inicial).
// Os botões movidos são os MESMOS elementos (mudam só de lugar no DOM), então mantêm todos os eventos originais.

const $ = (id) => document.getElementById(id);
const PAD = 6, GAP = 6;

const CSS = `
#painel575Btn{position:fixed;z-index:47;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;width:46px;height:42px;padding:0;border-radius:13px;border:1.5px solid rgba(255,255,255,.85);background:linear-gradient(160deg,rgba(255,255,255,.30),rgba(255,255,255,.08)),rgba(10,16,28,.62);color:#fff;font:800 9px/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:.02em;cursor:pointer;pointer-events:auto;touch-action:manipulation;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 2px 8px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.45);text-shadow:0 1px 3px rgba(0,0,0,.9);-webkit-tap-highlight-color:transparent}
#painel575Btn i{font-style:normal;font-size:17px;line-height:1}
#painel575Btn[hidden],#painel575[hidden]{display:none!important}
#painel575Btn[aria-expanded=true]{background:linear-gradient(160deg,rgba(255,226,140,.75),rgba(255,170,60,.4)),rgba(10,16,28,.7);border-color:#ffd98a}
#painel575{position:fixed;z-index:48;display:grid;grid-template-columns:repeat(2,58px);gap:7px;padding:8px;border-radius:16px;background:rgba(10,14,24,.86);border:1.5px solid rgba(255,255,255,.8);box-shadow:0 10px 28px rgba(0,0,0,.55);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);pointer-events:auto;box-sizing:border-box}
#painel575 .p575T{grid-column:1/-1;font:800 10px/1.2 system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#ffe2a0;text-align:center;padding:1px 0 2px}
body #painel575 button{position:static!important;left:auto!important;right:auto!important;top:auto!important;bottom:auto!important;transform:none!important;translate:none!important;margin:0!important;width:58px!important;height:52px!important;min-width:0!important;min-height:0!important;border-radius:13px!important;padding:0!important;display:flex!important;flex-direction:column;align-items:center;justify-content:center;font-size:19px!important;line-height:1;opacity:1!important;visibility:visible!important;pointer-events:auto!important;grid-area:auto!important;box-sizing:border-box}
#painel575 button small{font-size:8.5px!important;font-weight:800;margin-top:2px;display:block}
body.driving.touch #painel575 #bHorn,body #painel575 #bHorn,body #painel575 #drvGear,body #painel575 #bHorn[hidden],body #painel575 #drvGear[hidden],body #painel575 #drvBeam,body #painel575 #drvBeam[hidden]{display:flex!important}
body #painel575 #vidro531HornBtn{border-radius:13px!important;font-size:17px!important;white-space:normal;overflow:hidden}
#painel575 #vidro531HornBtn[hidden]{display:none!important}
#painel575 #bNeutral[hidden]{display:none!important}
body.driving.touch #painel575 #drvGear,body.driving.touch #painel575 #bNeutral{width:58px!important;height:52px!important}
body.clean #painel575Btn,body.clean #painel575,body.pintOpen #painel575Btn,body.rotaOn #painel575Btn,body.rotaOn #painel575{display:none!important}
/* t575: cartão largo estreitado num canto — o conteúdo quebra linha em vez de vazar */
.t575narrow, .t575narrow *{flex-wrap:wrap!important;white-space:normal!important;min-width:0!important}
.t575narrow{overflow:hidden!important}
/* t575: cartão grande que não cabe em canto nenhum vira um botão pequeno "🏁 Corridas" no canto; um toque abre o cartão inteiro */
.t575col, .t575col > *{display:none!important}
button.t575chip{position:fixed;z-index:47;display:flex;align-items:center;gap:5px;height:34px;padding:0 11px;border-radius:17px;border:1.5px solid rgba(255,200,90,.9);background:rgba(10,18,34,.88);color:#fff;font:800 12px/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;cursor:pointer;pointer-events:auto;touch-action:manipulation;box-shadow:0 3px 12px rgba(0,0,0,.45);white-space:nowrap;-webkit-tap-highlight-color:transparent}
button.t575chip[hidden]{display:none!important}
button.t575chip.open{background:rgba(255,183,3,.92);color:#0b1324}
body.clean button.t575chip{display:none!important}
/* avisos empurrados para um canto de cima (posição calculada pelo t575) */
.t575pin{left:var(--t575l)!important;top:var(--t575t)!important;right:auto!important;bottom:auto!important;transform:none!important;translate:none!important;margin:0!important}
`;

// avisos / informações do jogo que não podem ficar na frente do carro
const COLLAPSE = new Set(['corr508Card', 'solaraHi', 'solara553Card']);
const CHIP_LABEL = { corr508Card: '🏁 Corridas', solaraHi: '💬 Solara', solara553Card: '📺 Solara TV' };
const INFO = ['#solaraHi', '.solNote', '#fs544', '#corr508Card', '#solara553Card', '#drvModeHint', '#toast', '#note', '#mis', '#raceHud',
  '#stTip', '#boatTip', '#jetTip', '#big', '#radio', '#vidro531Toast', '#drift', '#adCard', '#solCard', '#vida489Card', '#d558Invite', '#turnCue', '#serpHud', '#ponteHud'];

function vis(el) {
  if (!el || el.hidden) return false;
  const cs = getComputedStyle(el);
  if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.06) return false;
  const r = el.getBoundingClientRect();
  return r.width > 3 && r.height > 3 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
}
function rectOf(el) { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; }
function hits(a, b, g) { g = g == null ? GAP : g; return a.l < b.r + g && a.r > b.l - g && a.t < b.b + g && a.b > b.t - g; }

export class Painel575 {
  constructor(G) {
    this.G = G;
    this.open = false;
    this.moved = [];
    this.pins = new Map();
    if (!$('painel575Css')) { const st = document.createElement('style'); st.id = 'painel575Css'; st.textContent = CSS; document.head.appendChild(st); }
    const btn = this.btn = document.createElement('button');
    btn.id = 'painel575Btn'; btn.type = 'button'; btn.hidden = true;
    btn.title = 'Painel do Carro: farol, buzina, neutro'; btn.setAttribute('aria-label', 'Painel do Carro');
    btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'painel575');
    const ic = document.createElement('i'); ic.textContent = '🚙'; ic.setAttribute('aria-hidden', 'true');
    const tx = document.createElement('span'); tx.textContent = 'Painel';
    btn.append(ic, tx);
    const pan = this.pan = document.createElement('div');
    pan.id = 'painel575'; pan.hidden = true; pan.setAttribute('role', 'group'); pan.setAttribute('aria-label', 'Painel do Carro');
    const tt = document.createElement('div'); tt.className = 'p575T'; tt.textContent = 'Painel do Carro';
    pan.appendChild(tt);
    document.body.append(btn, pan);
    btn.addEventListener('pointerdown', (e) => e.stopPropagation());
    btn.addEventListener('click', (e) => { e.stopPropagation(); this.toggle(); });
    pan.addEventListener('pointerdown', (e) => e.stopPropagation());
    // fecha ao tocar fora do painel
    addEventListener('pointerdown', (e) => { if (this.open && !pan.contains(e.target) && e.target !== btn && !btn.contains(e.target)) this.toggle(false); }, { capture: true, passive: true });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.open) this.toggle(false); });
    this._last = 0;
    this._timer = setInterval(() => this.tick(), 220);
    G.painel575 = this;
  }

  driving() {
    const G = this.G, p = G && G.player;
    const v = p && p.vehicle;
    return !!(G && G.started && v && !v.spec.air && !v.spec.boat);
  }

  // secundários do painel do carro (os mesmos elementos, com os eventos originais)
  items() {
    const out = [];
    const beam = $('drvBeam'); if (beam) out.push(beam);
    const horn = $('bHorn'); if (horn) out.push(horn);
    const vh = $('vidro531HornBtn'); if (vh) out.push(vh);
    const n = $('bNeutral'); if (n) out.push(n);
    const gear = $('drvGear'); if (gear) out.push(gear);
    return out;
  }

  mount() {
    for (const el of this.items()) {
      if (el.parentElement === this.pan) continue;
      this.moved.push({ el, parent: el.parentElement, next: el.nextSibling });
      this.pan.appendChild(el);
    }
  }
  unmount() {
    for (const m of this.moved) {
      if (m.el.parentElement !== this.pan) continue;
      if (m.next && m.next.parentElement === m.parent) m.parent.insertBefore(m.el, m.next); else m.parent.appendChild(m.el);
    }
    this.moved = [];
  }

  toggle(on) {
    this.open = on == null ? !this.open : !!on;
    this.pan.hidden = !this.open;
    this.btn.setAttribute('aria-expanded', this.open ? 'true' : 'false');
    if (this.open) this.placePanel();
  }

  // obstáculos: botões e painéis visíveis
  obstacles(ignore) {
    const W = innerWidth, H = innerHeight, out = [];
    const sel = 'button, a, input, select, [role=button], #mapw, #topR, #topBar, #edgeCol, #spd, #area, #vida489Hud, #stick, #ds534StickL, #ds534StickR, #drvCruise, .drvRight, #btns, #solaraHi, .solNote, #fs544, #sair543, #solara553Card, #corr508Card, #prancha517, #toast, #note, #mis, #raceHud, #drvModeHint, #driftW, #nitroW, [id$="Hud"], [id$="Card"], [id$="Tip"]';
    for (const e of document.querySelectorAll(sel)) {
      if (ignore && (e === ignore || ignore.contains(e) || e.contains(ignore))) continue;
      if (e.id === 'painel575Btn' || e.closest('#painel575') || e.closest('#start, #loader, #ldSol')) continue;
      if (e.id === 'driveHud' || e.id === 'drivePad' || e.id === 'hud' || e.id === 'touch' || e.id === 'stickZone') continue;
      if (e.classList.contains('out')) continue; // saindo (fade)
      if (!vis(e)) continue;
      const r = e.getBoundingClientRect();
      if (r.width > W * 0.9 && r.height > H * 0.9) continue;
      out.push({ l: r.left, t: r.top, r: r.right, b: r.bottom });
    }
    return out;
  }

  placeBtn() {
    const btn = this.btn, W = innerWidth, H = innerHeight;
    const w = btn.offsetWidth || 46, h = btn.offsetHeight || 42;
    const obs = this.obstacles(btn);
    const right = W - PAD - w;
    let best = null;
    // canto superior direito: quina; senão para a esquerda na mesma linha do alto; senão descendo pela borda direita
    const cands = [];
    for (let x = right; x >= W * 0.5; x -= 4) cands.push([x, PAD]);
    for (let y = PAD + 4; y <= Math.min(H * 0.5, H - h - PAD); y += 4) cands.push([right, y]);
    for (const [x, y] of cands) {
      const box = { l: x, t: y, r: x + w, b: y + h };
      if (!obs.some(o => hits(box, o))) { best = { x, y }; break; }
    }
    if (!best) {
      // nenhum lugar livre: escolhe o de menor sobreposição, preferindo o alto à direita
      let bs = Infinity;
      for (const [x, y] of cands) {
        const box = { l: x, t: y, r: x + w, b: y + h };
        let a = 0; for (const o of obs) { const ox = Math.min(box.r, o.r) - Math.max(box.l, o.l), oy = Math.min(box.b, o.b) - Math.max(box.t, o.t); if (ox > 0 && oy > 0) a += ox * oy; }
        const sc = a * 4 + y * 6 + (right - x) * 0.5; // fica no alto
        if (sc < bs) { bs = sc; best = { x, y }; }
      }
    }
    if (!best) best = { x: right, y: PAD };
    btn.style.left = Math.round(best.x) + 'px'; btn.style.top = Math.round(best.y) + 'px'; btn.style.right = 'auto';
    if (this.open) this.placePanel();
  }

  placePanel() {
    const pan = this.pan, b = this.btn.getBoundingClientRect();
    const pw = pan.offsetWidth || 140, ph = pan.offsetHeight || 180;
    let left = Math.min(innerWidth - PAD - pw, Math.max(PAD, b.right - pw));
    let top = b.bottom + 6;
    if (top + ph > innerHeight - PAD) top = Math.max(PAD, b.top - 6 - ph);
    pan.style.left = Math.round(left) + 'px'; pan.style.top = Math.round(top) + 'px';
  }

  // ---------- avisos para os cantos de cima ----------
  corridor() {
    const W = innerWidth, H = innerHeight;
    return { l: W * 0.30, r: W * 0.70, t: H * 0.24, b: H * 0.86 };
  }
  pinInfos() {
    const W = innerWidth, H = innerHeight, cor = this.corridor();
    const seen = new Set();
    for (const s of INFO) for (const el of document.querySelectorAll(s)) {
      if (el.closest('#painel575')) continue;
      // contêiner transparente de largura total (ex.: #toast): usa os filhos visíveis
      const kids = (el.id === 'toast' || el.id === 'big') ? [...el.children].filter(vis) : [el];
      for (const k of kids) {
      if (seen.has(k)) continue;
      seen.add(k);
      this.pinOne(k, cor, W); }
    }
  }
  pinOne(el, cor, W) {
    // ACDM-99: cartão de missão já posicionado pelo hud96 (celular): não fixa por cima (as duas larguras brigavam)
    if (el._h96) { if (this.pins.has(el)) { el.classList.remove('t575pin', 't575narrow'); delete el.dataset.t575mw; el.style.removeProperty('--t575l'); el.style.removeProperty('--t575t'); this.pins.delete(el); } return; }
    {
      const pinned = this.pins.has(el);
      if (!vis(el)) { if (pinned && (el.hidden || getComputedStyle(el).display === 'none')) this.unpin(el); return; }
      const r = rectOf(el);
      const inCor = hits(r, cor, 0);
      const cx = (r.l + r.r) / 2;
      const centeredTop = cx > W * 0.3 && cx < W * 0.7;
      const overBtn = !pinned && [...document.querySelectorAll('button')].some(b => b !== el && !el.contains(b) && !b.closest('#start, #loader, #ldSol') && vis(b) && hits(r, rectOf(b), 0));
      if (!pinned && !inCor && !centeredTop && !overBtn) return;
      const chip = this.chips && this.chips.get(el);
      if (chip && el.classList.contains('t575col')) return; // virou botão pequeno
      if (chip && chip.classList.contains('open')) { // aberto pelo jogador: fica aberto, só sai da frente se der
        this.pin(el, this.pins.has(el));
        return;
      }
      let done = this.pin(el, pinned);
      if (done !== false && COLLAPSE.has(el.id) && el.classList.contains('t575narrow')) {
        const q = rectOf(el);
        if (q.b - q.t > Math.max(150, innerHeight * 0.3)) { this.unpin(el); done = false; } // tira alta e fina: melhor virar botão
      }
      if (done === false && COLLAPSE.has(el.id)) this.collapse(el);
    }
  }
  unpin(el) { el.classList.remove('t575pin', 't575narrow'); if (el.dataset.t575mw) { el.style.removeProperty('max-width'); el.style.removeProperty('width'); delete el.dataset.t575mw; } el.style.removeProperty('--t575l'); el.style.removeProperty('--t575t'); this.pins.delete(el); }
  pin(el, already) {
    const W = innerWidth, H = innerHeight, cor = this.corridor();
    if (already) { // confere se a posição fixada ainda está livre
      const r = rectOf(el);
      const obs = this.obstacles(el);
      const cx = (r.l + r.r) / 2;
      const centered = cx > W * 0.3 && cx < W * 0.7 && !(r.b <= cor.t || r.t >= cor.b);
      if (!hits(r, cor, 0) && !centered && !obs.some(o => hits(r, o, 3)) && r.l >= 0 && r.t >= 0 && r.r <= W + 1 && r.b <= H + 1) return;
    }
    const obs = this.obstacles(el);
    const apply = (x, y, mw) => {
      if (mw) { el.style.setProperty('max-width', mw + 'px', 'important'); el.style.setProperty('width', mw + 'px', 'important'); el.classList.add('t575narrow'); } else if (el.dataset.t575mw) { el.style.removeProperty('max-width'); el.style.removeProperty('width'); el.classList.remove('t575narrow'); }
      if (mw) el.dataset.t575mw = '1'; else delete el.dataset.t575mw;
      const par = el.offsetParent;
      let l = x, t = y;
      if (par && getComputedStyle(el).position !== 'fixed') { const pr = par.getBoundingClientRect(); l -= pr.left + par.clientLeft; t -= pr.top + par.clientTop; }
      el.style.setProperty('--t575l', Math.round(l) + 'px');
      el.style.setProperty('--t575t', Math.round(t) + 'px');
      el.classList.add('t575pin');
      this.pins.set(el, 1);
    };
    const fits = (x, y, w, h) => {
      if (x < PAD - 1 || y < PAD - 1 || x + w > W - PAD + 1 || y + h > H - PAD + 1) return false;
      const box = { l: x, t: y, r: x + w, b: y + h };
      if (hits(box, cor, 0)) return false;
      return !obs.some(o => hits(box, o, 4));
    };
    const search = (w, h) => {
      const cands = [];
      // cantos e bordas de cima primeiro (esquerda, direita), descendo pelas laterais
      for (let y = PAD; y <= Math.min(H * 0.66, H - h - PAD); y += 6) { cands.push([PAD, y, y]); cands.push([W - PAD - w, y, y + 2]); }
      // faixa do alto, qualquer x
      for (let y = PAD; y + h <= cor.t - 2 && y <= H - h - PAD; y += 6) for (let x = PAD; x <= W - PAD - w; x += 6) cands.push([x, y, y + 30 + Math.abs(x + w / 2 - W / 2) * 0.05]);
      // faixa de baixo, qualquer x (último recurso)
      for (let y = Math.max(cor.b + 2, PAD); y <= H - h - PAD; y += 6) for (let x = PAD; x <= W - PAD - w; x += 6) cands.push([x, y, 400 + y]);
      let best = null, bs = Infinity;
      for (const [x, y, sc] of cands) if (sc < bs && fits(x, y, w, h)) { bs = sc; best = [x, y]; }
      return best;
    };
    let w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return false;
    let best = search(w, h), mw = 0;
    const side = Math.floor(cor.l - PAD - 6);
    if (!best && w > Math.min(W * 0.3, side)) {
      // largo demais para caber num canto: estreita (o conteúdo quebra linha) e tenta de novo
      const fs = [0.62, 0.5, 0.42, 0.34, 0.28].map(f => Math.round(W * f)).filter(v => v < w);
      if (side >= 96 && side < w) fs.push(side);
      for (const v of fs) {
        mw = v;
        el.style.setProperty('max-width', mw + 'px', 'important'); el.style.setProperty('width', mw + 'px', 'important'); el.classList.add('t575narrow');
        w = el.offsetWidth; h = el.offsetHeight;
        best = search(w, h);
        if (best) break;
      }
      if (!best) { el.style.removeProperty('max-width'); el.style.removeProperty('width'); el.classList.remove('t575narrow'); }
    }
    if (!best) return false;
    apply(best[0], best[1], mw && best ? mw : 0);
    return true;
  }

  // ---------- cartões grandes viram botão pequeno no canto ----------
  collapse(el) {
    this.chips = this.chips || new Map();
    let chip = this.chips.get(el);
    if (!chip) {
      chip = document.createElement('button');
      chip.type = 'button'; chip.className = 't575chip';
      chip.id = 't575chip-' + (el.id || this.chips.size);
      chip.textContent = CHIP_LABEL[el.id] || '💬 Aviso';
      chip.title = 'Mostrar / esconder o convite de corrida';
      chip.addEventListener('pointerdown', (e) => e.stopPropagation());
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        const wasCol = el.classList.contains('t575col');
        el.classList.toggle('t575col', !wasCol);
        chip.classList.toggle('open', wasCol);
      });
      document.body.appendChild(chip);
      this.chips.set(el, chip);
      el.classList.add('t575col');
    }
    if (this.pins.has(el)) this.unpin(el);
    chip.hidden = false;
    this.placeChip(chip, el);
  }
  placeChip(chip, el) {
    const W = innerWidth, H = innerHeight, cor = this.corridor();
    const w = chip.offsetWidth || 96, h = chip.offsetHeight || 34;
    const obs = this.obstacles(chip).filter(o => true);
    const cands = [];
    for (let y = PAD; y <= H - h - PAD; y += 6) { cands.push([PAD, y, y + (y > H * 0.7 ? 300 : 0)]); cands.push([W - PAD - w, y, y + 3 + (y > H * 0.7 ? 300 : 0)]); }
    let best = null, bs = Infinity;
    for (const [x, y, sc] of cands) {
      const box = { l: x, t: y, r: x + w, b: y + h };
      if (hits(box, cor, 0)) continue;
      if (obs.some(o => hits(box, o, 4))) continue;
      if (sc < bs) { bs = sc; best = [x, y]; }
    }
    if (best && (chip._p !== best[0] + ',' + best[1])) { chip._p = best[0] + ',' + best[1]; chip.style.left = Math.round(best[0]) + 'px'; chip.style.top = Math.round(best[1]) + 'px'; }
  }
  updateChips() {
    if (!this.chips) return;
    for (const [el, chip] of this.chips) {
      const gone = el.hidden || !el.isConnected || (!el.classList.contains('t575col') && getComputedStyle(el).display === 'none');
      if (gone) { chip.hidden = true; el.classList.remove('t575col'); chip.classList.remove('open'); continue; }
      chip.hidden = false; this.placeChip(chip, el);
    }
  }

  // ---------- Solara IA num canto ----------
  placeSolara() {
    const el = $('solaraAskBtn');
    if (!vis(el)) return;
    const W = innerWidth, H = innerHeight, cor = this.corridor();
    const r = rectOf(el), w = r.r - r.l, h = r.b - r.t;
    const obs = this.obstacles(el);
    const inCor = hits(r, cor, 0), over = obs.some(o => hits(r, o, 2));
    const nearEdge = r.l <= W * 0.2 || r.r >= W * 0.8;
    const cx = (r.l + r.r) / 2;
    const midX = cx > W * 0.25 && cx < W * 0.75;
    if (!inCor && !over && nearEdge && !midX) return;
    const cands = [];
    for (const x of [PAD, W - PAD - w]) for (let y = PAD; y <= H - h - PAD; y += 6) cands.push([x, y]);
    for (let x = PAD; x <= W - PAD - w; x += 8) { cands.push([x, PAD]); cands.push([x, H - PAD - h]); }
    let best = null, bs = Infinity;
    for (const [x, y] of cands) {
      const box = { l: x, t: y, r: x + w, b: y + h };
      if (hits(box, cor, 0)) continue;
      if (obs.some(o => hits(box, o, 4))) continue;
      const dc = Math.min(Math.hypot(x - PAD, y - PAD), Math.hypot(x - (W - PAD - w), y - PAD), Math.hypot(x - PAD, y - (H - PAD - h)), Math.hypot(x - (W - PAD - w), y - (H - PAD - h)));
      if (dc < bs) { bs = dc; best = [x, y]; }
    }
    if (best) { el.style.left = Math.round(best[0]) + 'px'; el.style.top = Math.round(best[1]) + 'px'; el.style.right = 'auto'; }
  }

  // ---------- Prancha a pé: nunca por cima de outros botões ----------
  fixBoard() {
    const root = $('prancha517');
    if (!vis(root)) return;
    const r = rectOf(root);
    const obs = this.obstacles(root).filter(o => !(o.l <= r.l && o.t <= r.t && o.r >= r.r && o.b >= r.b));
    if (!obs.some(o => hits(r, o, 2))) return;
    const W = innerWidth, H = innerHeight, w = r.r - r.l, h = r.b - r.t;
    for (let y = H - PAD - h; y >= PAD; y -= 6) for (const x of [Math.round((W - w) / 2), Math.round(W * 0.3 - w / 2), Math.round(W * 0.7 - w / 2)]) {
      if (x < PAD || x + w > W - PAD) continue;
      const box = { l: x, t: y, r: x + w, b: y + h };
      if (!obs.some(o => hits(box, o, 4))) { root.style.left = x + 'px'; root.style.top = y + 'px'; root.style.right = 'auto'; root.style.bottom = 'auto'; return; }
    }
  }

  tick() {
    const G = this.G;
    if (!G || !G.started) return;
    const drv = this.driving();
    if (drv) {
      this.mount();
      if (this.btn.hidden) this.btn.hidden = false;
      document.body.classList.add('t575on');
    } else {
      if (this.open) this.toggle(false);
      if (!this.btn.hidden) this.btn.hidden = true;
      this.unmount();
      document.body.classList.remove('t575on');
    }
    this.pinInfos();
    this.updateChips();
    this.placeSolara();
    if (drv) this.placeBtn();
    this.fixCoins();
    if (!drv) this.fixBoard();
  }

  // ---------- moedas/energia: nunca por cima de botões ----------
  fixCoins() {
    const box = $('vida489Hud');
    if (!box) return;
    const kids = [...box.children].filter(vis);
    if (!kids.length) { if (box.dataset.t575dx) { box.style.removeProperty('translate'); delete box.dataset.t575dx; } return; }
    const btns = [...document.querySelectorAll('button')].filter(b => b !== box && !box.contains(b) && !b.closest('#start, #loader, #ldSol, #painel575') && vis(b)).map(rectOf);
    const kr = () => { const rs = kids.map(rectOf); return { l: Math.min(...rs.map(q => q.l)), t: Math.min(...rs.map(q => q.t)), r: Math.max(...rs.map(q => q.r)), b: Math.max(...rs.map(q => q.b)) }; };
    const cur = +(box.dataset.t575dx || 0);
    const over = (dx) => { const q = kr(); const m = { l: q.l + dx, r: q.r + dx, t: q.t, b: q.b }; return m.l < PAD || btns.some(o => hits(m, o, 2)); };
    // t575: moedas/energia também não ficam na frente do carro (corredor central), quando dirigindo
    const cor = this.corridor(), q0 = kr();
    const inCor = this.driving() && q0.l < cor.r && q0.r > cor.l && q0.t < cor.b && q0.b > cor.t;
    if (!over(0) && !inCor) { if (cur && !over(-cur)) { /* fica onde está se a posição original está livre e fora do corredor */ const back = { l: q0.l - cur, r: q0.r - cur, t: q0.t, b: q0.b }; if (!(this.driving() && back.l < cor.r && back.r > cor.l && back.t < cor.b && back.b > cor.t)) { delete box.dataset.t575dx; box.style.removeProperty('translate'); } } return; }
    const bad = (dx) => { if (over(dx)) return true; if (!this.driving()) return false; const m = { l: q0.l + dx, r: q0.r + dx }; return m.l < cor.r && m.r > cor.l && q0.t < cor.b && q0.b > cor.t; };
    const width = kr().r - kr().l;
    for (let d = 6; d <= innerWidth * 0.6; d += 6) {
      for (const dx of [-d, d]) {
        const q = kr();
        if (dx > 0 && q.r + dx > innerWidth - PAD) continue;
        if (!bad(dx)) { const nd = cur + dx; box.dataset.t575dx = String(nd); box.style.setProperty('translate', nd + 'px 0', 'important'); return; }
      }
    }
  }

  inspect() {
    return { open: this.open, btn: vis(this.btn), items: [...this.pan.querySelectorAll('button')].map(b => b.id + (vis(b) ? '' : '(oculto)')) };
  }
}
