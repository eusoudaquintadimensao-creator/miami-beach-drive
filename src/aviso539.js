// t539 (pedido t536u): o aviso/popup de proximidade de corrida (informações + Aceitar/Recusar) só aparece quando o jogador
// chega bem perto da largada (~10 m). Se passar reto e se afastar (~5 m além do raio, ou seja, mais de ~15 m), o aviso
// some sozinho. Vale para rachas de rua, lanchas, jet ski, corridas do mar, drift na ponte, portais de corridas,
// rachas e drift. Carregado depois do Play via t483 (0 KB inicial): não mexe nos módulos do carregamento inicial.
const SHOW = 10, HIDE = 15;
const vis = (el) => !!el && !el.hidden && el.style.display !== 'none' && getComputedStyle(el).display !== 'none';
const dist = (p, x, z) => Math.hypot(p.x - x, p.z - z);

export class Aviso539 {
  constructor(G) {
    this.G = G; this.armed = {}; this.stats = { hidden: 0 }; this.mo = null; this.watched = new Set();
    this.list = [
      { id: 'stTip', d: () => { const s = G.street; if (!s || s.race) return null; const n = s.nearRival(1e6); return n ? n.d : null; } },
      { id: 'boatTip', d: () => { const b = G.boatRace; return b && !b.race ? b.near() : null; } },
      { id: 'jetTip', d: () => { const j = G.jetRace; return j && !j.race && j.start ? j.near() : null; } },
      { id: 'marTip', d: () => { const m = G.mar; return m && !m.race && m.list ? m.nearest().d : null; } },
      { id: 'ponteHud', d: () => { const b = G.ponte; return b && !b.on ? b.nearGate() : null; } },
      { id: 'corr508Card', d: () => { const c = G.nov && G.nov.get('corridas'); if (!c || !c.nearPortal || c.active) return null; const p = G.player; return dist(p, c.nearPortal.startX, c.nearPortal.startZ); } },
      { id: 'rc525PortalPrompt', d: () => this.portalD('rachas525') },
      { id: 'dr528PortalPrompt', d: () => this.portalD('drift528') },
    ];
    this._st = 0; this._mq = false;
  }
  portalD(k) {
    const m = this.G.nov && this.G.nov.get(k); if (!m || !m.portals || m.race) return null;
    const p = this.G.player; let bd = 1e9; for (const q of m.portals) { const d = dist(p, q.x, q.z); if (d < bd) bd = d; } return bd;
  }
  // decide se o aviso pode ficar na tela: entra com <= 10 m, sai quando passa de 15 m (histerese de ~5 m)
  allow(key, d) {
    if (d == null) { this.armed[key] = false; return true; }
    if (d <= SHOW) this.armed[key] = true; else if (d > HIDE) this.armed[key] = false;
    return !!this.armed[key];
  }
  check(it) {
    const el = document.getElementById(it.id); if (!el) return;
    if (!this.watched.has(el)) { this.watched.add(el); if (!this.mo) this.mo = new MutationObserver(() => { if (this._mq) return; this._mq = true; queueMicrotask(() => { this._mq = false; this.sweep(); this._lt = 0; this.layout(); }); }); this.mo.observe(el, { attributes: true, attributeFilter: ['hidden', 'style'] }); }
    const d = it.d();
    if (!vis(el)) { if (d == null || d > HIDE) this.armed[it.id] = false; return; }
    if (!this.allow(it.id, d)) { el.hidden = true; if (el.style.display && el.style.display !== 'none') el.style.display = 'none'; this.stats.hidden++; }
  }
  sweep() { if (this._in) return; this._in = true; for (const it of this.list) { try { this.check(it); } catch (e) { } } this._in = false; }
  layout() { const n = performance.now(); if (this._lt && n - this._lt < 120) return; this._lt = n; try { this.fixLayout(); } catch (e) { } }
  tick() { this.sweep(); this.layout(); }
  update() { const n = performance.now(); if (n - this._st >= 80) { this._st = n; this.sweep(); } this.layout(); }
  state() { const o = {}; for (const it of this.list) { const el = document.getElementById(it.id); let d = null; try { d = it.d(); } catch (e) { d = 'err'; } o[it.id] = { vis: vis(el), d: typeof d === 'number' ? +d.toFixed(1) : d }; } return o; }
}

// t539b: deixa o aviso de corrida sempre legível — se o protetor de mensagens o escondeu (visibility) ou se dois avisos
// de corrida ficaram um em cima do outro (ex.: racha de rua + cartão das corridas no mesmo ponto da orla), reposiciona
// o aviso para um espaço livre da tela, sem cobrir botões/HUD.
if (!document.getElementById('t539css')) { const st = document.createElement('style'); st.id = 't539css'; st.textContent = '.t539show{visibility:visible !important}'; document.head.appendChild(st); }
const TIPS = ['stTip', 'boatTip', 'jetTip', 'marTip', 'ponteHud', 'corr508Card', 'rc525PortalPrompt', 'dr528PortalPrompt'];
const HUDSEL = ['#mapw', '#topR', '#topBar', '#btns', '#icons', '#quick', '.drvRight', '#stickZone', '#say', '#toast', '#note'];
const shown = (el) => !!el && !el.hidden && el.style.display !== 'none' && getComputedStyle(el).display !== 'none';
const rectOf = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; };
const hits = (a, b, m = 2) => a.left < b.right + m && a.right > b.left - m && a.top < b.bottom + m && a.bottom > b.top - m;
const shift = (r, dx, dy) => ({ left: r.left + dx, top: r.top + dy, right: r.right + dx, bottom: r.bottom + dy });

Aviso539.prototype.fixLayout = function () {
  const W = innerWidth, H = innerHeight;
  const all = TIPS.map(id => document.getElementById(id)).filter(Boolean);
  let any = false;
  for (const el of all) {
    const s = shown(el);
    if (s) any = true;
    else if (el._t539) { el.classList.remove('t539show'); el.style.removeProperty('translate'); if (el._t539.tr) el.style.translate = el._t539.tr; el._t539 = null; }
  }
  if (!any) return;
  let tips = all.filter(shown);
  // cartões maiores primeiro: os menores se acomodam em volta deles
  tips = tips.map((el, i) => [el, i]).sort((a, b) => { const ra = rectOf(a[0]), rb = rectOf(b[0]); return rb.width * rb.height - ra.width * ra.height || a[1] - b[1]; }).map(x => x[0]);
  const obstacles = [];
  for (const s of HUDSEL) { const e = document.querySelector(s); if (!e || e.hidden) continue; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') continue; const r = rectOf(e); if (r.width > 2 && r.height > 2 && r.width < W * 0.98) obstacles.push(r); }
  const placed = [];
  for (const el of tips) {
    const guardHid = !el.classList.contains('t539show') && getComputedStyle(el).visibility === 'hidden';
    if (!el._t539) el._t539 = { tr: el.style.translate || '' };
    el.classList.add('t539show'); // regra !important: o protetor de mensagens reescreve style.visibility e apagaria um !important inline
    const r = rectOf(el);
    const bad = (q) => q.top < 4 || q.left < 4 || q.right > W - 4 || q.bottom > H - 4 || placed.some(p => hits(q, p, 6)) || obstacles.some(o => hits(q, o, 2));
    if (!guardHid && !bad(r)) { placed.push(r); continue; }
    const cur = getComputedStyle(el).translate; const cp = (cur && cur !== 'none' ? cur : '').split(' ').map(parseFloat);
    const cx = cp[0] || 0, cy = cp[1] || 0;
    const base = shift(r, -cx, -cy);
    const cands = [[0, 0]];
    for (let dy = -Math.ceil(base.top); dy <= H - base.bottom; dy += 8) cands.push([0, dy]);
    for (let dy = -Math.ceil(base.top); dy <= H - base.bottom; dy += 16) for (const dx of [-(base.left - 6), W - 6 - base.right, -base.width * 0.5, base.width * 0.5]) cands.push([dx, dy]);
    cands.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
    let best = null;
    for (const [dx, dy] of cands) { const q = shift(base, dx, dy); if (!bad(q)) { best = [dx, dy, q]; break; } }
    if (!best) { // sem espaço sem cobrir HUD: aceita cobrir HUD, mas nunca outro aviso de corrida
      for (const [dx, dy] of cands) { const q = shift(base, dx, dy); if (q.top >= 4 && q.left >= 4 && q.right <= W - 4 && q.bottom <= H - 4 && !placed.some(p => hits(q, p, 6))) { best = [dx, dy, q]; break; } }
    }
    if (best) {
      const nx = Math.round(best[0]), ny = Math.round(best[1]);
      const want = nx || ny ? nx + 'px ' + ny + 'px' : '';
      if (want) el.style.setProperty('translate', want, 'important'); else el.style.removeProperty('translate');
      placed.push(best[2]);
    } else placed.push(r);
  }
};

// t569 (ACDM-69): aviso de corrida compacto à esquerda.
//  - Todo aviso/convite de corrida (Festival #corr508Card, racha de rua #stTip, lancha, jet ski, mar, ponte, rachas, drift)
//    fica compacto e encostado na esquerda, num espaço livre que não cobre nenhum botão/HUD.
//  - Passando de veículo em movimento (> 2,5 m/s ≈ 9 km/h) perto da largada: o aviso compacto aparece por ~1 s e some sozinho.
//  - Parando o veículo perto da largada (ou chegando a pé): o aviso compacto fica aberto à esquerda para escolher
//    nível/distância e clicar em "🏁 Aceitar corrida". Mantém t578 (raio 10 m; E / botão de ação não iniciam corrida).
(() => {
  const MOVE = 2.5, FLASH = 900; // ~1 s (margem para o intervalo de atualização de 60 ms)
  const SEL = TIPS.map(id => '#' + id + '.t569c').join(',');
  const S = (suffix) => SEL.split(',').map(s => s + suffix).join(',');
  const css = SEL + '{position:fixed!important;left:var(--t569l,6px)!important;right:auto!important;bottom:auto!important;top:var(--t569t,30%)!important;transform:none!important;translate:none!important;margin:0!important;box-sizing:border-box!important;width:236px!important;max-width:236px!important;min-width:0!important;padding:5px 7px!important;gap:3px!important;border-radius:12px!important;font-size:10.5px!important;line-height:1.2!important;text-align:left!important}'
    + S(' *') + '{max-width:100%!important}'
    + TIPS.map(id => '#' + id + '.t569off').join(',') + '{display:none!important}'
    + S(' button') + '{font-size:10px!important;padding:3px 4px!important;min-height:24px!important;min-width:0!important}'
    + S(' small') + '{font-size:9.5px!important;margin-top:1px!important}'
    + S(' .stAsk') + '{margin-top:3px!important;gap:5px!important}'
    + '#corr508Card.t569c>div{gap:3px!important}'
    + '#corr508Card.t569c>div:first-child{flex-wrap:wrap!important}#corr508Card.t569c>div:first-child>span:first-child{flex:1 1 auto!important;min-width:60px!important;white-space:normal!important;overflow:visible!important;text-overflow:clip!important}'
    + '#corr508Card.t569c #corr508Close{width:22px!important;height:22px!important;font-size:12px!important;min-height:0!important}'
    + '#corr508Card.t569c #corr508Start{padding:5px 8px!important;font-size:11px!important;white-space:normal!important}'
    // t575 pode transformar o cartão grande em botão pequeno; o convite compacto do t569 continua aparecendo inteiro
    + '#corr508Card.t569c.t575col:not(.t569off){display:flex!important}'
    + '#corr508Card.t569c.t575col>div{display:flex!important}#corr508Card.t569c.t575col>button{display:block!important}'
    + '#corr508Card.t569c.t575col span{display:inline!important}'
    + 'body:has(#corr508Card.t569c) #t575chip-corr508Card{display:none!important}'
    + '@media (max-width:520px){' + SEL + '{width:184px!important;max-width:184px!important}}'
    + '@media (max-height:460px) and (orientation:landscape){' + SEL + '{width:214px!important;max-width:214px!important;padding:3px 6px!important;gap:2px!important}'
    + '#corr508Card.t569c button{min-height:20px!important;padding:2px 4px!important}#corr508Card.t569c #corr508Start{padding:3px 6px!important;min-height:24px!important}#corr508Card.t569c>div{gap:2px!important}}';
  if (!document.getElementById('t569css')) { const st = document.createElement('style'); st.id = 't569css'; st.textContent = css; document.head.appendChild(st); }

  const box = (r) => ({ l: r.left, t: r.top, r: r.right, b: r.bottom });
  const ov = (a, b, m) => a.l < b.r + m && a.r > b.l - m && a.t < b.b + m && a.b > b.t - m;
  const BTN = 'button, a, input, select, [role=button], .t575chip, #mapw, #spd, #stick, #drvCruise, .drvRight, #btns, #icons, #quick, #nitroW, #driftW';
  const OBS = 'button, a, input, select, [role=button], .t575chip, #mapw, #topR, #topBar, #edgeCol, #spd, #stick, #drvCruise, .drvRight, #btns, #icons, #quick, #solaraHi, .solNote, #say, #toast, #note, #radio, #nitroW, #driftW, #money, #clock, [id$="Hud"], [id$="Card"], [id$="Tip"]';

  Aviso539.prototype.t569speed = function () {
    const p = this.G && this.G.player; if (!p) return { veh: false, spd: 0 };
    const v = p.vehicle;
    if (v) return { veh: true, spd: typeof v.speed === 'number' ? Math.abs(v.speed) : Math.hypot(v.vx || 0, v.vz || 0) };
    return { veh: false, spd: 0 };
  };
  Aviso539.prototype.t569obstacles = function (tips) {
    const W = innerWidth, H = innerHeight, out = [];
    for (const e of document.querySelectorAll(OBS)) {
      if (tips.some(t => t === e || t.contains(e) || e.contains(t))) continue;
      if (e.closest('#start, #loader, #ldSol, #home')) continue;
      if (e.hidden) continue;
      const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) continue;
      const r = e.getBoundingClientRect(); if (r.width < 3 || r.height < 3 || r.width > W * 0.9) continue;
      if (r.right < 0 || r.left > W || r.bottom < 0 || r.top > H) continue;
      const q = box(r); q.btn = e.matches(BTN); out.push(q);
    }
    // canto de cima à direita (hora, dinheiro, seguidores) e mensagens: evita também os blocos do topo
    for (const s of ['#topR', '#topBar']) { const e = document.querySelector(s); if (!e) continue; for (const k of e.children) { const r = k.getBoundingClientRect(); if (r.width > 3 && r.height > 3 && getComputedStyle(k).display !== 'none') out.push(box(r)); } }
    return out;
  };
  Aviso539.prototype.t569place = function (el, obs, placed) {
    const W = innerWidth, H = innerHeight;
    const r = el.getBoundingClientRect(); const w = r.width, h = r.height;
    if (w < 2 || h < 2) return;
    const all = obs.concat(placed);
    const fits = (x, y) => { const q = { l: x, t: y, r: x + w, b: y + h }; return q.t >= 4 && q.l >= 4 && q.b <= H - 4 && q.r <= W - 4 && !all.some(o => ov(q, o, 3)); };
    // colunas candidatas, da mais à esquerda para a direita (sempre na metade esquerda da tela)
    const xs = [6];
    for (const o of all) { const x = Math.round(o.r + 6); if (x > 6 && x + w <= W * 0.62 && !xs.includes(x)) xs.push(x); }
    xs.sort((a, b) => a - b);
    let best = null, bestScore = Infinity;
    const pref = Math.min(Math.max(r.top, 6), H - h - 4);
    for (const x of xs) {
      for (let y = 6; y <= H - h - 4; y += 3) {
        if (!fits(x, y)) continue;
        const score = x * 3 + Math.abs(y - pref) * 0.2 + y * 0.05;
        if (score < bestScore) { bestScore = score; best = [x, y]; }
      }
      if (best && best[0] === x) break; // já achou na coluna mais à esquerda possível
    }
    if (!best) { // nada livre sem cobrir avisos: procura lugar que pelo menos não cubra nenhum botão/controle
      const btns = all.filter(o => o.btn || placed.includes(o));
      const fitsB = (x, y) => { const q = { l: x, t: y, r: x + w, b: y + h }; return q.t >= 4 && q.l >= 4 && q.b <= H - 4 && q.r <= W - 4 && !btns.some(o => ov(q, o, 3)); };
      outer2: for (const x of xs) for (let y = 6; y <= H - h - 4; y += 3) { if (fitsB(x, y)) { best = [x, y]; break outer2; } }
    }
    if (!best) { // nada livre: escolhe a posição com menor área coberta (botões pesam mais)
      let bc = Infinity;
      for (const x of xs.concat([Math.max(6, W - w - 6)])) for (let y = 6; y <= H - h - 4; y += 4) {
        const q = { l: x, t: y, r: x + w, b: y + h }; let c = 0;
        for (const o of all) { const iw = Math.min(q.r, o.r) - Math.max(q.l, o.l), ih = Math.min(q.b, o.b) - Math.max(q.t, o.t); if (iw > 0 && ih > 0) c += iw * ih * (o.btn ? 20 : 1); }
        c += x * 0.5; if (c < bc) { bc = c; best = [x, y]; }
      }
    }
    if (!best) best = [6, 6];
    const l = Math.round(best[0]) + 'px', t = Math.round(best[1]) + 'px';
    if (el.style.getPropertyValue('--t569l') !== l) el.style.setProperty('--t569l', l);
    if (el.style.getPropertyValue('--t569t') !== t) el.style.setProperty('--t569t', t);
    placed.push({ l: best[0], t: best[1], r: best[0] + w, b: best[1] + h });
    // confere o retângulo real (transições/estilos de outros módulos) e sobe o aviso se ainda encostar em botão
    const rr = el.getBoundingClientRect();
    if (rr.width > 2) {
      const btnAll = all.filter(o => o.btn);
      const q0 = box(rr);
      if (btnAll.some(o => ov(q0, o, 1)) || placed.slice(0, -1).some(o => ov(q0, o, 3))) {
        for (let y = Math.round(rr.top) - 3; y >= 6; y -= 3) {
          const q = { l: rr.left, t: y, r: rr.left + rr.width, b: y + rr.height };
          if (!btnAll.some(o => ov(q, o, 3)) && !placed.slice(0, -1).some(o => ov(q, o, 3)) && !all.some(o => ov(q, o, 2))) {
            const t2 = y + 'px'; if (el.style.getPropertyValue('--t569t') !== t2) el.style.setProperty('--t569t', t2);
            placed[placed.length - 1] = q; break;
          }
        }
      }
    }
  };
  Aviso539.prototype.t569clear = function (el) {
    el.classList.remove('t569c', 't569off');
    el.style.removeProperty('--t569t'); el.style.removeProperty('--t569l');
  };
  Aviso539.prototype.t569 = function () {
    const now = performance.now();
    const sp = this.t569speed();
    const moving = sp.veh && sp.spd > MOVE;
    this._p569 = this._p569 || {};
    const live = [];
    for (const it of this.list) {
      const el = document.getElementById(it.id); if (!el) continue;
      let d = null; try { d = it.d(); } catch (e) { d = null; }
      // só o convite de proximidade (antes da corrida); HUD de corrida em andamento (ex.: ponte) não é mexido
      const invite = typeof d === 'number' && d <= HIDE + 0.01;
      const ownerShown = !el.hidden && el.style.display !== 'none';
      if (!invite || !ownerShown) {
        if (el._t569) { this.t569clear(el); el._t569 = false; }
        this._p569[it.id] = null;
        continue;
      }
      el._t569 = true;
      if (!el.classList.contains('t569c')) el.classList.add('t569c');
      const st = this._p569[it.id] || (this._p569[it.id] = { t0: 0, off: false });
      if (moving) {
        if (!st.t0) st.t0 = now;
        if (now - st.t0 >= FLASH) st.off = true;
      } else { st.t0 = 0; st.off = false; }
      el.classList.toggle('t569off', !!st.off);
      if (!st.off) live.push(el);
    }
    if (!live.length) return;
    const obs = this.t569obstacles(live);
    const placed = [];
    for (const el of live) this.t569place(el, obs, placed);
  };
  const U = Aviso539.prototype.update;
  Aviso539.prototype.update = function (dt, t, cam) {
    U.call(this, dt, t, cam);
    const n = performance.now();
    if (this._t569n && n - this._t569n < 60) return;
    this._t569n = n;
    try { this.t569(); } catch (e) { }
  };
})();
