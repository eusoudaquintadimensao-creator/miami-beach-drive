// hud96.js — ACDM-96: botões secundários do celular numa única linha que contorna a borda da tela (anel perimetral),
// deixando o centro e as zonas do polegar (direção, analógico, VEL, Freio, Ré) livres.
// Carregado sob demanda por agil595.js (lazy via t483) — 0 KB no carregamento inicial.
// Só DOM API (sem innerHTML / eval / rede). Não move nós: só aplica posição fixa com !important, então cada botão
// continua com seus próprios eventos e funções.

const ESSENTIAL = new Set(['drvBrake', 'drvRev', 'drvCruise', 'drvWheel', 'stick', 'knob', 'ds534StickL', 'ds534StickR', 'volante541', 'drivePad']);
const SKIP_ANCESTOR = '#start, #phone, #bigmap, #photo, #recPanel, #garage, #raceSel, #raceEnd, #raceQuit, #homeSel, #homeIntro, #installSheet, #driveSet, #pauseMenu, #talk, #stRes, #ponteEnd, #giftScreen, #eyeMenu, #painel575, #rotaBox, #loader, #ldSol, #verPanel, #ctlHelp, #cap595Card, dialog, [role=dialog]';
const GAP = 5, MIN = 44;

function px(v) { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; }
function safe() {
  const cs = getComputedStyle(document.documentElement);
  return { t: px(cs.getPropertyValue('--sat')), r: px(cs.getPropertyValue('--sar')), b: px(cs.getPropertyValue('--sab')), l: px(cs.getPropertyValue('--sal')) };
}
function shown(e) {
  if (!e || !e.isConnected) return false;
  if (e.closest('[hidden]')) return false;
  for (let p = e; p && p !== document.documentElement; p = p.parentElement) {
    const cs = getComputedStyle(p);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    if (p !== e && +cs.opacity < 0.05 && p.id !== 'topBar') return false;
  }
  return true;
}
function rectOf(e) { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; }
function overlaps(a, b, pad = 0) { return a.l < b.r + pad && a.r > b.l - pad && a.t < b.b + pad && a.b > b.t - pad; }

export class Hud96 {
  constructor(G) {
    this.G = G; G.hud96 = this;
    this.managed = new Map(); // el -> {w, h, props}
    this.last = '';
    this.stats = { runs: 0, placed: 0 };
    this.olhos = new Olhos99(G); // ACDM-99: olhos numerados por momento
    this._injectCss();
    this._raf = 0;
    const loop = () => { this._raf = requestAnimationFrame(loop); this.tick(); };
    this._raf = requestAnimationFrame(loop);
    // outros módulos (barra superior, olhos, Painel) reescrevem left/top/width a cada 250 ms: reaplica na hora
    this._obs = new MutationObserver(() => this._reapply());
    this._obs.observe(document.body, { attributes: true, attributeFilter: ['style', 'class'], subtree: true });
    this._iv = setInterval(() => this._reapply(), 120);
  }

  _injectCss() {
    if (document.getElementById('hud96Css')) return;
    const s = document.createElement('style'); s.id = 'hud96Css';
    // o topBar usa backdrop-filter (vira bloco de contenção de position:fixed) e o tbStrip recorta; no celular o anel precisa dos dois livres
    s.textContent = 'body.touch.hud96on #topBar{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;background:transparent!important;border-color:transparent!important;box-shadow:none!important;overflow:visible!important}' +
      'body.touch.hud96on #topBar #tbStrip{overflow:visible!important}' +
      'body.touch.hud96on .h96{margin:0!important;transform:none!important;right:auto!important;bottom:auto!important;pointer-events:auto}' +
      'body.touch.hud96on #btns .h96, body.touch.hud96on .drvRight .h96{position:fixed!important}' +
      'body.touch.hud96on #prancha517{background:transparent!important}' +
      // atalhos movidos para a borda ficam dentro do #topBar: o autofade (opacity .12) os apagava ao dirigir
      'body.touch.hud96on.autofade #topBar{opacity:1!important}' +
      // ACDM-99: no carro com o celular deitado a missão vira um chip de 44 px (toque abre o cartão por 6 s)
      '#mis.h96chip{height:44px!important;min-height:44px!important;padding:0 12px!important;border-radius:22px!important;display:flex!important;align-items:center;justify-content:center;overflow:hidden;white-space:nowrap;cursor:pointer;pointer-events:auto!important;font:700 13px/1 system-ui,sans-serif;color:#fff;box-sizing:border-box}' +
      '#mis.h96chip > *{display:none!important}#mis.h96chip::before{content:attr(data-chip)}';
    document.head.appendChild(s);
  }

  _isTouch() { return document.body.classList.contains('touch'); }

  _candidates() {
    const out = [];
    for (const e of document.querySelectorAll('button, [role=button]')) {
      if (e.id && ESSENTIAL.has(e.id)) continue;
      if (e.closest(SKIP_ANCESTOR)) continue;
      if (e.closest('#hud') === null && e.closest('#prancha517') === null && !/^a94/.test(e.id || '') && !/^(sair543|fs544|solaraAskBtn|rl588Btn|av597Btn|painel575Btn|re513Btn|ofr586Btn|an97Call|an97Swap|an97Up|an97Down|o99e\d)$/.test(e.id || '')) continue;
      if (e.classList.contains('mz595')) continue;
      if (!shown(e)) continue;
      // botões dentro de cartões/painéis abertos (não HUD) ficam onde estão
      const card = e.parentElement && e.parentElement.closest('[id$="Card"], [id$="Panel"], [id$="Menu"], [id$="Sheet"]');
      if (card) continue;
      out.push(e);
    }
    return out;
  }

  _essentialRects() {
    const res = [];
    for (const id of ['drvCruise', 'drvBrake', 'drvRev', 'drvBeam', 'stick']) {
      const e = document.getElementById(id); if (!e || !shown(e)) continue;
      const r = rectOf(e); if (r.w < 4) continue; res.push({ id, ...r });
    }
    for (const e of document.querySelectorAll('#ds534StickL, #ds534StickR, #volante541, #drvWheel')) { if (shown(e)) { const r = rectOf(e); if (r.w > 4) res.push({ id: e.id, ...r }); } }
    return res;
  }

  _obstacles() {
    const res = [];
    for (const id of ['mapw', 'topR']) { const e = document.getElementById(id); if (!e || !shown(e)) continue; const r = rectOf(e); if (r.w > 4 && r.h > 4) res.push(r); }
    return res;
  }

  tick() {
    const touch = this._isTouch();
    try { this.olhos.tick(touch); } catch (e) { this.olhos.err = String(e && e.message || e); }
    const hud = document.getElementById('hud');
    const playing = hud && !hud.hidden;
    if (!touch || !playing) { if (this.managed.size) this.restore(); document.body.classList.remove('hud96on'); return; }
    document.body.classList.add('hud96on');
    this.layout();
  }

  // ancestrais com translate/scale/filter viram bloco de contenção de position:fixed e deslocam o botão
  _freeContainingBlocks(e, wantL, wantT) {
    for (let p = e.parentElement; p && p !== document.documentElement && p !== document.body; p = p.parentElement) {
      const cs = getComputedStyle(p);
      const bad = [];
      if (cs.translate && cs.translate !== 'none') bad.push('translate');
      if (cs.scale && cs.scale !== 'none') bad.push('scale');
      if (cs.rotate && cs.rotate !== 'none') bad.push('rotate');
      if (cs.transform && cs.transform !== 'none') bad.push('transform');
      if (cs.filter && cs.filter !== 'none') bad.push('filter');
      if (cs.backdropFilter && cs.backdropFilter !== 'none') bad.push('backdrop-filter');
      if (cs.perspective && cs.perspective !== 'none') bad.push('perspective');
      if (cs.contain && /paint|layout|strict|content/.test(cs.contain)) bad.push('contain');
      for (const b of bad) {
        // só neutraliza deslocamentos neutros (0 / 1) ou filtros decorativos; nunca mexe em transform real
        if (b === 'translate' && !/^0px( 0px){0,2}$/.test(cs.translate)) continue;
        if (b === 'scale' && !/^1( 1){0,2}$/.test(cs.scale)) continue;
        if (b === 'transform') continue;
        p.style.setProperty(b, 'none', 'important');
        if (b === 'backdrop-filter') p.style.setProperty('-webkit-backdrop-filter', 'none', 'important');
        this._freed = this._freed || new Set(); this._freed.add(p);
      }
    }
  }

  _reapply() {
    if (this._busy || !this.managed.size || !document.body.classList.contains('hud96on')) return;
    this._busy = true;
    try {
      for (const [e, m] of this.managed) {
        if (!m.applied) continue;
        for (const p in m.applied) { const v = m.applied[p]; if (e.style.getPropertyValue(p) !== v || e.style.getPropertyPriority(p) !== 'important') e.style.setProperty(p, v, 'important'); }
      }
    } finally { this._busy = false; }
  }

  restore() {
    if (this._freed) { for (const p of this._freed) for (const b of ['translate', 'scale', 'rotate', 'filter', 'backdrop-filter', '-webkit-backdrop-filter', 'perspective', 'contain']) p.style.removeProperty(b); this._freed.clear(); }
    for (const [e, m] of this.managed) { for (const p of m.props) e.style.removeProperty(p); e.classList.remove('h96'); }
    this.managed.clear();
  }

  _size(e) {
    const m = this.managed.get(e);
    if (m) return { w: m.w, h: m.h, wide: m.wide };
    const r = e.getBoundingClientRect();
    // guarda o tamanho natural antes de mexer (scrollWidth: o Painel pode ter estreitado o botão)
    let w = Math.round(Math.max(r.width, Math.min(e.scrollWidth || 0, 120))), h = Math.round(r.height);
    const label = (e.textContent || '').trim();
    if (label.length >= 7) w = Math.max(w, Math.min(112, 30 + Math.round(label.length * 6.6)));
    const wide = w > h * 1.35;
    if (wide) { w = Math.max(MIN, Math.min(w, 112)); h = Math.max(MIN, Math.min(h, 48)); }
    else { const s = Math.max(MIN, Math.min(Math.max(w, h), 50)); w = s; h = s; }
    if (m) m.wide = wide;
    return { w, h, wide };
  }

  layout() {
    const W = innerWidth, H = innerHeight, S = safe();
    const land = W > H;
    const list = this._candidates();
    for (const [e, m] of this.managed) if (!list.includes(e)) { for (const p of m.props) e.style.removeProperty(p); e.classList.remove('h96'); this.managed.delete(e); }
    const ess = this._essentialRects();
    const obs = this._obstacles();
    const items = list.map(e => ({ e, ...this._size(e) }));
    const edge = 4;
    const x0 = S.l + edge, x1 = W - S.r - edge, y0 = S.t + edge;
    const driving = document.body.classList.contains('driving');
    // limite inferior das colunas laterais: acima dos controles essenciais e acima da faixa do polegar
    let leftStop = H - S.b - edge, rightStop = leftStop;
    for (const r of ess) { if (r.l < W * 0.5) leftStop = Math.min(leftStop, r.t - GAP); else rightStop = Math.min(rightStop, r.t - GAP); }
    const thumbTop = land ? H * 0.56 : (driving ? H * 0.66 : H * 0.70);
    leftStop = Math.min(leftStop, Math.max(thumbTop, y0 + 120));
    rightStop = Math.min(rightStop, Math.max(thumbTop, y0 + 120));
    // faixas laterais fora da zona central (20% de cada lado)
    const bandL = W * 0.20, bandR = W * 0.80;
    const topBand = H * 0.20;

    const place = [];
    const blocked = (rc) => obs.some(o => overlaps(rc, o, 3)) || ess.some(o => overlaps(rc, o, 3)) || place.some(o => overlaps(rc, o, GAP - 1));
    const topH = Math.max(MIN, ...items.map(i => i.h), MIN);
    // largos primeiro (preferem o topo), depois os demais na ordem do DOM
    const order = items.filter(i => i.wide && i.w > 70).concat(items.filter(i => !(i.wide && i.w > 70)));
    let qi = 0;
    const put = (it, rc, w) => { place.push(rc); it.rc = rc; if (w) it.pw = w; qi++; };

    // TOPO (esq -> dir), desviando de minimapa / relógio
    let cx = x0;
    let guard = 0;
    while (qi < order.length && guard++ < 400) {
      const it = order[qi];
      const rc = { l: cx, t: y0, r: cx + it.w, b: y0 + it.h };
      if (rc.r > x1) break;
      if (blocked(rc)) { cx += 4; continue; }
      put(it, rc); cx = rc.r + GAP;
    }
    // 2ª linha do topo antes das laterais, para os botões largos ficarem no topo
    // 2ª linha no topo (só se couber dentro dos 20% superiores) — retrato
    const y2 = y0 + topH + GAP;
    if (y2 + MIN <= topBand) {
      cx = x0; guard = 0;
      while (qi < order.length && guard++ < 400) {
        const it = order[qi];
        const rc = { l: cx, t: y2, r: cx + it.w, b: y2 + it.h };
        if (rc.r > x1) break;
        if (blocked(rc)) { cx += 4; continue; }
        put(it, rc); cx = rc.r + GAP;
      }
    }
    // 3ª linha no topo (retrato), ainda dentro dos 20% superiores, para caber os botões largos
    const y3 = y2 + topH + GAP;
    const rowFill = (yy) => {
      let x = x0, g = 0;
      while (qi < order.length && g++ < 500) {
        const it = order[qi];
        const rc = { l: x, t: yy, r: x + it.w, b: yy + it.h };
        if (rc.r > x1) break;
        if (blocked(rc)) { x += 4; continue; }
        put(it, rc); x = rc.r + GAP;
      }
    };
    if (!land && y3 + MIN <= topBand) rowFill(y3);
    // COLUNAS laterais: esquerda (externa -> interna), depois direita (externa -> interna)
    const col = (side, x, stop, inner) => {
      let cy = y0 + topH + GAP;
      if (!inner) for (const o of obs) if ((side < 0 ? o.l < x0 + 60 : o.r > x1 - 60) && o.b > cy && o.t < stop) cy = Math.max(cy, o.b + GAP);
      let g = 0;
      while (qi < order.length && g++ < 400) {
        const it = order[qi];
        let w = it.w;
        if (side < 0 && x + w > bandL && !it.wide) w = Math.max(MIN, bandL - x);
        if (side > 0 && x - w < bandR && !it.wide) w = Math.max(MIN, x - bandR);
        const rc = side < 0 ? { l: x, t: cy, r: x + w, b: cy + it.h } : { l: x - w, t: cy, r: x, b: cy + it.h };
        if (rc.b > stop) return;
        if (blocked(rc)) { cy += 4; continue; }
        put(it, rc, w !== it.w ? w : 0); cy = rc.b + GAP;
      }
    };
    const colW = 44 + GAP;
    const maxCols = Math.max(1, Math.floor((bandL - x0 + GAP) / colW));
    for (let c = 0; c < maxCols && qi < order.length; c++) col(-1, x0 + c * colW, leftStop, c > 0);
    for (let c = 0; c < maxCols && qi < order.length; c++) col(1, x1 - c * colW, rightStop, c > 0);
    // último recurso: varre lacunas do topo e das laterais (inclusive colunas internas) com passo fino
    if (qi < order.length) {
      const scan = (mk) => {
        let g = 0;
        while (qi < order.length && g++ < 600) {
          const it = order[qi];
          const rc = mk(it);
          if (!rc) return;
          if (blocked(rc)) { mk.step(); continue; }
          put(it, rc); mk.step(it);
        }
      };
      // topo de novo (lacunas entre obstáculos)
      let sx = x0;
      const topScan = (it) => { const rc = { l: sx, t: y0, r: sx + it.w, b: y0 + it.h }; return rc.r > x1 ? null : rc; };
      topScan.step = (it) => { sx += it ? it.w + GAP : 3; };
      scan(topScan);
      if ((y2 + MIN <= topBand) && qi < order.length) {
        sx = x0;
        const r2 = (it) => { const rc = { l: sx, t: y2, r: sx + it.w, b: y2 + it.h }; return rc.r > x1 ? null : rc; };
        r2.step = (it) => { sx += it ? it.w + GAP : 3; };
        scan(r2);
      }
      const hardStopL = Math.min(H * 0.74, Math.max(leftStop, leftStop + 40));
      const hardStopR = Math.min(H * 0.74, Math.max(rightStop, rightStop + 40));
      for (let c = 0; c < maxCols && qi < order.length; c++) col(-1, x0 + c * colW, hardStopL, true);
      for (let c = 0; c < maxCols && qi < order.length; c++) col(1, x1 - c * colW, hardStopR, true);
    }
    // paisagem: sobrou depois das laterais -> usa a 2ª linha do topo (logo abaixo da 1ª), desviando do minimapa
    if (land && qi < order.length) {
      // só nas pontas da 2ª linha (faixas laterais de 20%), nunca no meio do topo
      const rowFillSides = (yy) => {
        for (const it of order) {
          if (it.rc) continue;
          let done = false;
          for (let x = x0; x + it.w <= bandL + 40 && !done; x += 3) { const rc = { l: x, t: yy, r: x + it.w, b: yy + it.h }; if (!blocked(rc)) { place.push(rc); it.rc = rc; qi++; done = true; } }
          for (let x = x1 - it.w; x >= bandR - 40 && !done; x -= 3) { const rc = { l: x, t: yy, r: x + it.w, b: yy + it.h }; if (!blocked(rc)) { place.push(rc); it.rc = rc; qi++; done = true; } }
        }
      };
      rowFillSides(y2);
    }
    // ainda sobrou (paisagem com vários olhos abertos): 2ª linha inteira, depois 3ª linha só nas pontas — o centro da tela continua livre
    if (land && qi < order.length) {
      const fillAny = (yy, xa, xb, fromRight) => {
        for (const it of order) {
          if (it.rc) continue;
          if (fromRight) { for (let x = xb - it.w; x >= xa; x -= 3) { const rc = { l: x, t: yy, r: x + it.w, b: yy + it.h }; if (!blocked(rc)) { place.push(rc); it.rc = rc; qi++; break; } } }
          else { for (let x = xa; x + it.w <= xb; x += 3) { const rc = { l: x, t: yy, r: x + it.w, b: yy + it.h }; if (!blocked(rc)) { place.push(rc); it.rc = rc; qi++; break; } } }
        }
      };
      fillAny(y2, x0, x1, false);
      const y3l = y2 + topH + GAP;
      if (qi < order.length && y3l + MIN <= H * 0.45) { fillAny(y3l, x0, bandL + 60, false); fillAny(y3l, bandR - 60, x1, true); }
    }
    // ainda sobrou: procura qualquer vaga nas faixas laterais (20%) entre o topo e 74% da altura
    if (qi < order.length) {
      const spots = [];
      for (let y = y0; y < H * 0.74; y += 6) { spots.push([-1, x0, y]); spots.push([1, x1, y]); }
      for (let c = 1; c < Math.max(2, maxCols + 1); c++) for (let y = y0; y < H * 0.74; y += 6) { spots.push([-1, x0 + c * colW, y]); spots.push([1, x1 - c * colW, y]); }
      for (const it of order) {
        if (it.rc) continue;
        for (const [side, x, y] of spots) {
          const w = it.w;
          const rc = side < 0 ? { l: x, t: y, r: x + w, b: y + it.h } : { l: x - w, t: y, r: x, b: y + it.h };
          if (rc.b > H * 0.76 || rc.l < x0 - 1 || rc.r > x1 + 1) continue;
          if (side < 0 && rc.r > bandL + 40) continue;
          if (side > 0 && rc.l < bandR - 40) continue;
          if (blocked(rc)) continue;
          place.push(rc); it.rc = rc; qi++; break;
        }
      }
    }
    // botão largo na lateral: mantém dentro da tela
    for (const it of order) {
      if (!it.rc) continue;
      const w = it.pw || it.w;
      if (it.rc.l + w > x1) { const d = it.rc.l + w - x1; it.rc.l -= d; it.rc.r -= d; }
      if (it.rc.l < x0) { const d = x0 - it.rc.l; it.rc.l += d; it.rc.r += d; }
    }

    // aplica
    const props = ['position', 'left', 'top', 'right', 'bottom', 'width', 'height', 'min-width', 'min-height', 'max-width', 'z-index', 'margin', 'transform'];
    for (const it of order) {
      if (!it.rc) continue;
      const e = it.e;
      const w = it.pw || it.w, h = it.h;
      const set = (p, v) => { if (e.style.getPropertyValue(p) !== v || e.style.getPropertyPriority(p) !== 'important') e.style.setProperty(p, v, 'important'); };
      set('position', 'fixed');
      set('right', 'auto'); set('bottom', 'auto');
      set('width', Math.round(w) + 'px'); set('height', Math.round(h) + 'px');
      set('min-width', '0px'); set('min-height', '0px'); set('max-width', 'none');
      set('margin', '0px'); set('transform', 'none');
      const z = getComputedStyle(e).zIndex;
      if (z === 'auto' || +z < 9) set('z-index', '9');
      e.classList.add('h96');
      let m = this.managed.get(e);
      if (!m) { m = { w: it.w, h: it.h, wide: !!it.wide, props, dx: 0, dy: 0 }; this.managed.set(e, m); }
      m.wide = !!it.wide;
      // posição, compensando bloco de contenção (ancestral com transform/filter) pelo desvio medido no quadro anterior
      const wl = Math.round(it.rc.l), wt = Math.round(it.rc.t);
      this._freeContainingBlocks(e);
      m.dx = 0; m.dy = 0;
      set('left', wl + 'px');
      set('top', wt + 'px');
      const r = e.getBoundingClientRect();
      const dx = Math.round(r.left - wl), dy = Math.round(r.top - wt);
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) { m.dx = (m.dx || 0) + dx; m.dy = (m.dy || 0) + dy; }
      const ap = {};
      for (const p of props) if (e.style.getPropertyPriority(p) === 'important') ap[p] = e.style.getPropertyValue(p);
      ap.width = Math.round(w) + 'px'; ap.height = Math.round(h) + 'px'; ap['max-width'] = 'none';
      m.applied = ap;
      this._freeContainingBlocks(e);
    }
    this._placeRaceCard(W, H, y0, topH, place, obs);
    this._placeMisCard(W, H, y0, topH, place, obs, ess);
    this.stats.runs++; this.stats.placed = order.filter(i => i.rc).length; this.stats.unplaced = order.filter(i => !i.rc).map(i => i.e.id);
    this.stats.total = order.length;
  }

  // cartão de Corridas (#corr508Card): no celular vai para o topo, logo abaixo das linhas de botões, em vez do centro-baixo
  _placeRaceCard(W, H, y0, topH, place, obs) {
    const c = document.getElementById('corr508Card');
    if (!c) return;
    const vis = !c.hidden && shown(c);
    if (!vis) { if (this._card) { for (const p of ['top', 'bottom', 'left', 'transform', 'max-height', 'max-width']) c.style.removeProperty(p); this._card = false; } return; }
    let bottom = y0 + topH;
    for (const rc of place) if (rc.t < H * 0.2 && rc.l > W * 0.2 && rc.r < W * 0.8) bottom = Math.max(bottom, rc.b);
    for (const o of obs) if (o.l < W * 0.5) bottom = Math.max(bottom, Math.min(o.b, y0 + topH));
    const set = (p, v) => { if (c.style.getPropertyValue(p) !== v || c.style.getPropertyPriority(p) !== 'important') c.style.setProperty(p, v, 'important'); };
    set('top', Math.round(bottom + GAP + 2) + 'px');
    set('bottom', 'auto');
    set('left', '50%');
    set('transform', 'translateX(-50%)');
    // ACDM-99: no retrato o cartão encostava nos botões largos da coluna esquerda; centraliza no vão livre
    { const r0 = c.getBoundingClientRect(); let l = 6, r = W - 6; const cx = W / 2;
      for (const b of place) { if (b.b <= r0.top || b.t >= r0.bottom) continue; if (b.r <= cx) l = Math.max(l, b.r + GAP); else if (b.l >= cx) r = Math.min(r, b.l - GAP); }
      if (r - l >= 180) { set('left', Math.round((l + r) / 2) + 'px'); set('max-width', Math.round(r - l) + 'px'); } }
    this._card = true;
  }

  // ACDM-99: cartão da missão (#mis) no celular ficava embaixo da linha de botões do topo (paisagem) ou das colunas
  // laterais (retrato). Procura a primeira faixa livre abaixo do topo, entre os botões, e ajusta largura e posição.
  _placeMisCard(W, H, y0, topH, place, obs, ess = []) {
    const c = document.getElementById('mis');
    if (!c) return;
    const props = ['top', 'bottom', 'left', 'width', 'min-width', 'max-width', 'transform', 'transition', 'box-sizing'];
    // no celular o hud96 é o dono do cartão: desfaz o que o msgguard/hud492 fizeram (deslocar ou esconder) antes de medir,
    // senão os dois brigam (um esconde, o outro solta) e o cartão acaba fora da tela
    if (!c.hidden && (c._g || c._h492)) { c.style.translate = ''; if (c._g && c._g.hid) c.style.visibility = ''; if (c._h492 && c._h492.hid) c.style.opacity = ''; c._g = null; c._h492 = null; }
    const vis = !c.hidden && shown(c);
    if (!vis) { if (this._mis) { for (const p of props) c.style.removeProperty(p); this._mis = false; c._h96 = false; } c.classList.remove('h96chip'); return; }
    const set = (p, v) => { if (c.style.getPropertyValue(p) !== v || c.style.getPropertyPriority(p) !== 'important') c.style.setProperty(p, v, 'important'); };
    const blocks = place.concat(obs, ess);
    const rc = document.getElementById('corr508Card'); if (rc && !rc.hidden && shown(rc)) blocks.push(rectOf(rc)); // cartão de corrida
    { const Z = this.G && this.G.msgZone; const A = Z && Z.all; if (A && A.x1 > A.x0) blocks.push({ l: A.x0, t: A.y0, r: A.x1, b: A.y1 }); } // no veículo: área do carro na tela (a mesma que o msgguard evita)
    const open = this._misOpenUntil > performance.now();
    if (((W > H && this.G && this.G.msgZone) || this._chipUntil > performance.now()) && !open) { this._misChip(c, W, H, y0, blocks, set); return; } // deitado no veículo (ou o cartão não coube): chip
    if (c.classList.contains('h96chip')) c.classList.remove('h96chip');
    const r0 = c.getBoundingClientRect(); const cur = { l: r0.left, t: r0.top - 16, r: r0.right, b: r0.bottom };
    if (!this._mis && !(this.G && this.G.msgZone) && !blocks.some(b => overlaps(cur, b, 0))) return; // só mexe se estiver embaixo de algum botão/cartão (no veículo o hud96 sempre assume, senão o msgguard esconde)
    const MINW = 200, PADTOP = 16; // 16: botão de minimizar do cartão fica 14 px acima da borda
    const want = Math.min(W - 16, 420);
    const h0 = Math.max(60, Math.round(c.getBoundingClientRect().height) || 80);
    let best = null; const tops = []; for (let t = y0 + PADTOP; t <= H - h0 - 8; t += 6) tops.push(t);
    const t0 = this._mis && this.stats.mis ? this.stats.mis[1] : r0.top; tops.sort((a, b) => Math.abs(a - t0) - Math.abs(b - t0)); // o mais perto de onde já está
    for (const top of tops) { if (best) break;
      for (const hh of [h0, Math.round(h0 * 1.25)]) {
        // vão horizontal livre em volta do centro na faixa [top-PADTOP, top+hh]
        // maior vão horizontal livre na faixa (não precisa ser no centro: no carro deitado o centro é a área do carro)
        const segs = blocks.filter(b => !(b.b <= top - PADTOP || b.t >= top + hh)).map(b => [b.l - GAP, b.r + GAP]).sort((a, b) => a[0] - b[0]);
        let x = 8; const gaps = [];
        for (const [a, b2] of segs) { if (a > x) gaps.push([x, a]); x = Math.max(x, b2); }
        if (W - 8 > x) gaps.push([x, W - 8]);
        const ok = gaps.filter(g => g[1] - g[0] >= MINW).sort((g1, g2) => (g2[1] - g2[0]) - (g1[1] - g1[0]));
        if (ok.length) { const [l, r] = ok[0]; const w = Math.min(want, r - l); best = { top, left: Math.round(l + (r - l - w) / 2), w: Math.round(w) }; break; }
      }
    }
    if (!best && open) best = { top: y0 + PADTOP, left: 8, w: Math.min(420, W - 16) };
    if (!best) {
      if (this._mis) { for (const p of props) c.style.removeProperty(p); this._mis = false; c._h96 = false; }
      if (this.G && this.G.msgZone) { c.style.visibility = 'hidden'; c._g = { dx: 0, dy: 0, hid: true }; } // sem vaga no veículo: some até liberar (mesma regra do msgguard), sem piscar
      return;
    }
    c._h96 = true; if (c.style.translate) c.style.translate = ''; // hud96 é o dono do cartão: msgguard/hud492 não somam deslocamento por cima
    set('transition', 'none'); // #mis tem transition:all — sem isso o cartão fica "voando" entre posições e a medição seguinte erra
    set('top', best.top + 'px'); set('bottom', 'auto'); set('left', best.left + 'px'); set('transform', 'none');
    set('width', best.w + 'px'); set('min-width', '0px'); set('max-width', best.w + 'px');
    set('box-sizing', 'border-box');
    this._mis = true; this.stats.mis = [best.left, best.top, best.w];
    // rede de segurança: se o cartão real (texto quebrando, padding) ainda encosta em botão ou sai da tela, vira chip por 4 s
    if (!open) { const rr = c.getBoundingClientRect(); const q = { l: rr.left, t: rr.top - PADTOP, r: rr.right, b: rr.bottom };
      if (q.t < 0 || q.r > W - 2 || q.b > H - 2 || blocks.some(b => overlaps(q, b, 0))) { this._chipUntil = performance.now() + 4000; this._misChip(c, W, H, y0, blocks, set); } }
  }

  // chip da missão: ícone + nome curto, 44 px de altura, numa vaga livre da borda (direita, esquerda, depois topo)
  _misChip(c, W, H, y0, blocks, set) {
    const tEl = document.getElementById('misT'); const title = ((tEl && tEl.textContent) || 'Missão').trim() || 'Missão';
    const lbl = '🎯 ' + (title.length > 14 ? title.slice(0, 13) + '…' : title);
    if (c.dataset.chip !== lbl) c.dataset.chip = lbl;
    if (!c.classList.contains('h96chip')) c.classList.add('h96chip');
    if (!this._chipClick) { this._chipClick = true; c.addEventListener('click', (e) => { if (!c.classList.contains('h96chip')) return; e.stopPropagation(); this._misOpenUntil = performance.now() + 6000; c.classList.remove('h96chip'); }, true); }
    const w = Math.min(170, Math.max(44, 26 + lbl.length * 8)), h = 44, xa = 8, xb = W - 8;
    const spots = [];
    for (let t = y0; t + h <= H - 8; t += 6) { spots.push([xb - w, t]); spots.push([xa, t]); }
    for (let l = xa; l + w <= xb; l += 6) { spots.push([l, y0]); spots.push([l, H - 8 - h]); }
    let q = null;
    const prev = this.stats.mis && this.stats.mis[0] === 'chip' ? { l: this.stats.mis[1], t: this.stats.mis[2], r: this.stats.mis[1] + w, b: this.stats.mis[2] + h } : null;
    if (prev && prev.r <= xb && !blocks.some(b => overlaps(prev, b, 3))) q = prev; // fica onde está se ainda estiver livre (sem pular)
    for (const [l, t] of spots) { if (q) break; const z = { l, t, r: l + w, b: t + h }; if (!blocks.some(b => overlaps(z, b, 3))) q = z; }
    c._h96 = true; if (c.style.translate) c.style.translate = '';
    set('transition', 'none'); set('transform', 'none'); set('bottom', 'auto');
    if (!q) { c.style.visibility = 'hidden'; this._mis = true; this.stats.mis = ['chip', -1, -1]; return; }
    if (c.style.visibility === 'hidden') c.style.visibility = '';
    set('top', Math.round(q.t) + 'px'); set('left', Math.round(q.l) + 'px');
    set('width', w + 'px'); set('min-width', w + 'px'); set('max-width', w + 'px');
    this._mis = true; this.stats.mis = ['chip', Math.round(q.l), Math.round(q.t)];
  }
}

// ACDM-99: minimização inteligente — cada momento (a pé, carro, água, avião, helicóptero, nadando, animal, missão)
// mostra só o essencial; o resto vai para olhos numerados (👁4..👁7) que abrem/fecham só o seu grupo.
// Estado aberto/fechado de cada grupo salvo por momento em localStorage. Controles de direção nunca entram em olho.
// Só DOM API (createElement/textContent), sem rede/eval/innerHTML.
const O99_KEY = 'olhos99-v1';
const O99_GROUPS = [
  { n: 4, ic: '🏁', name: 'Missões e corridas', ids: ['ofr586Btn'], re: /^(corr508Btn|ilha586Btn)$/ },
  { n: 5, ic: '🦊', name: 'Solara, animal e avatar', ids: ['solaraAskBtn', 'av597Btn', 'an97Call', 'an97Swap'], re: /^t575chip-/ },
  { n: 6, ic: '📷', name: 'Foto e manobras', ids: ['bPhoto', 'p517Board', 'bDash595'], re: null },
  { n: 7, ic: '⚙️', name: 'Tela e ajustes', ids: ['fs544', 'rl588Btn', 'sair543', 'qMore', 'painel575Btn', 're513Btn'], re: null },
];
// essenciais por momento (mesmo estando num grupo, ficam sempre à mostra nesse momento)
const O99_ESS = {
  pe: ['p517Sprint'], nado: ['p517Sprint'], carro: ['painel575Btn', 're513Btn'], agua: ['re513Btn'],
  aviao: [], heli: [], animal: ['an97Swap', 'an97Up', 'an97Down', 'p517Sprint'],
};
const O99_MOMENTS = ['pe', 'carro', 'agua', 'aviao', 'heli', 'nado', 'animal'];
export class Olhos99 {
  constructor(G) {
    this.G = G; this.moment = ''; this.key = ''; this.err = null; this._f = 0;
    this.state = this._load(); this.stats = { switches: 0, hidden: 0, shownEyes: [], toggles: 0 };
    this._css();
    const hud = document.getElementById('hud') || document.body;
    const col = document.createElement('div'); col.id = 'o99col'; this.col = col; this.eyes = {};
    for (const gr of O99_GROUPS) {
      const b = document.createElement('button'); b.type = 'button'; b.id = 'o99e' + gr.n; b.className = 'o99eye';
      const num = document.createElement('b'); num.textContent = String(gr.n); const eye = document.createElement('span'); eye.textContent = '👁';
      const ic = document.createElement('small'); ic.textContent = gr.ic; b.append(num, eye, ic);
      b.title = 'Olho ' + gr.n + ' · ' + gr.name; b.setAttribute('aria-label', b.title); b.setAttribute('aria-expanded', 'false'); b.hidden = true;
      b.addEventListener('pointerdown', (e) => e.stopPropagation());
      b.addEventListener('click', (e) => { e.stopPropagation(); this.toggle(gr.n); });
      col.appendChild(b); this.eyes[gr.n] = b;
    }
    hud.appendChild(col);
    G.olhos99 = this;
  }
  _css() {
    if (document.getElementById('o99Css')) return;
    const s = document.createElement('style'); s.id = 'o99Css';
    s.textContent = '.o99hide{visibility:hidden!important;pointer-events:none!important}' +
      '#o99col{position:fixed;right:8px;top:34%;z-index:9;display:flex;flex-direction:column;gap:5px}' +
      'body.touch.hud96on #o99col{display:contents}' +
      'body.hudmin595 #o99col,body.clean #o99col{display:none!important}' +
      '.o99eye{min-width:44px;min-height:44px;width:48px;height:44px;padding:0 2px;border-radius:12px;border:1px solid rgba(255,255,255,.35);background:rgba(10,14,24,.55);color:#fff;font:700 13px/1 system-ui,sans-serif;display:flex;align-items:center;justify-content:center;gap:1px;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
      '.o99eye[hidden]{display:none!important}.o99eye b{font-size:11px;opacity:.9}.o99eye small{font-size:12px}' +
      '.o99eye.on{background:rgba(41,240,255,.32);border-color:rgba(41,240,255,.9)}';
    document.head.appendChild(s);
  }
  _load() { try { const o = JSON.parse(localStorage.getItem(O99_KEY) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
  _save() { try { localStorage.setItem(O99_KEY, JSON.stringify(this.state)); } catch (e) { } }
  isOpen(n, key = this.key) { const m = this.state[key]; if (m && typeof m[n] === 'boolean') return m[n]; return /\+missao$/.test(key) && n === 4; } // padrão: fechado (na missão/corrida o 👁4 começa aberto)
  toggle(n) {
    const key = this.key || 'pe'; const m = (this.state[key] && typeof this.state[key] === 'object') ? this.state[key] : (this.state[key] = {});
    m[n] = !this.isOpen(n, key); this.stats.toggles++; this._save(); this._apply(true);
  }
  detect() {
    const G = this.G, p = G.player || {}, v = p.vehicle; let base = 'pe';
    const A = typeof window !== 'undefined' && window.__animais97;
    if (A && A.on && A.mode === 'control') base = 'animal';
    else if (v) base = v.type === 'plane' ? 'aviao' : v.type === 'heli' ? 'heli' : (v.spec && v.spec.boat) || /jet/i.test(v.type || '') ? 'agua' : 'carro';
    else if (p.swim) base = 'nado';
    const mis = !!((G.missions && G.missions.active) || (G.race && G.race.active) || (G.street && G.street.race));
    return [base, base + (mis ? '+missao' : '')];
  }
  groupOf(id) { if (!id) return null; for (const gr of O99_GROUPS) if (gr.ids.includes(id) || (gr.re && gr.re.test(id))) return gr; return null; }
  tick(touch) {
    const G = this.G; if (!G.started) return;
    const [base, key] = this.detect();
    if (key !== this.key) { this.key = key; this.moment = base; this.stats.switches++; this._apply(true); return; }
    if (++this._f % 5 === 0) { this._apply(false); this._dodgeDesk(touch); } // novos botões que aparecem (módulos lazy) entram no grupo certo
  }
  // computador: dois botões de grupos abertos no mesmo lugar (ex.: relógio e corridas sob o minimapa) -> o de baixo desce
  _dodgeDesk(touch) {
    const mark = [...document.querySelectorAll('button[data-o99dy]')];
    if (touch) { for (const e of mark) { e.style.removeProperty('margin-top'); delete e.dataset.o99dy; } return; }
    const ids = [];
    for (const gr of O99_GROUPS) for (const id of gr.ids) ids.push(id);
    const els = ids.map(id => document.getElementById(id)).filter(e => e && !e.hidden && !e.classList.contains('o99hide') && e.getClientRects().length);
    const placed = [];
    for (const e of els) {
      let dy = +(e.dataset.o99dy || 0);
      const r = e.getBoundingClientRect(); const t0 = r.top - dy;
      let t = t0;
      for (let k = 0; k < 8; k++) { const hit = placed.find(q => r.left < q.r && r.right > q.l && t < q.b + 4 && t + r.height > q.t - 4); if (!hit) break; t = hit.b + 6; }
      const nd = Math.round(t - t0);
      if (nd !== dy) { if (nd) { e.style.setProperty('margin-top', nd + 'px', 'important'); e.dataset.o99dy = String(nd); } else { e.style.removeProperty('margin-top'); delete e.dataset.o99dy; } }
      placed.push({ l: r.left, r: r.right, t, b: t + r.height });
    }
  }
  _apply() {
    const ess = O99_ESS[this.moment] || []; const present = {}; let hidden = 0;
    for (const e of document.querySelectorAll('#hud button[id], button[id^="t575chip-"], #prancha517 button[id], button#sair543, button#fs544, button#solaraAskBtn, button#rl588Btn, button#av597Btn, button#painel575Btn, button#re513Btn, button#ofr586Btn, button#an97Call, button#an97Swap')) {
      const gr = this.groupOf(e.id); if (!gr) continue;
      const keep = ess.includes(e.id);
      const live = e.isConnected && !e.hidden && !e.closest('[hidden]') && e.getClientRects().length > 0;
      if (live && !keep) present[gr.n] = (present[gr.n] || 0) + 1;
      const hide = !keep && !this.isOpen(gr.n);
      if (e.classList.contains('o99hide') !== hide) e.classList.toggle('o99hide', hide);
      if (hide && live) hidden++;
    }
    const shownEyes = [];
    for (const gr of O99_GROUPS) {
      const b = this.eyes[gr.n]; const on = this.isOpen(gr.n); const want = !!present[gr.n];
      if (b.hidden === want) b.hidden = !want;
      if (b.classList.contains('on') !== on) { b.classList.toggle('on', on); b.setAttribute('aria-expanded', String(on)); }
      if (want) shownEyes.push(gr.n);
    }
    this.stats.hidden = hidden; this.stats.shownEyes = shownEyes; this.stats.moment = this.key;
  }
}
export const OLHOS99 = { groups: O99_GROUPS.map(g => ({ n: g.n, name: g.name, ids: g.ids.slice() })), ess: O99_ESS, moments: O99_MOMENTS };
