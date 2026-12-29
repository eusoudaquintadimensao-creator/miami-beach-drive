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
      'body.touch.hud96on.autofade #topBar{opacity:1!important}';
    document.head.appendChild(s);
  }

  _isTouch() { return document.body.classList.contains('touch'); }

  _candidates() {
    const out = [];
    for (const e of document.querySelectorAll('button, [role=button]')) {
      if (e.id && ESSENTIAL.has(e.id)) continue;
      if (e.closest(SKIP_ANCESTOR)) continue;
      if (e.closest('#hud') === null && e.closest('#prancha517') === null && !/^a94/.test(e.id || '') && !/^(sair543|fs544|solaraAskBtn|rl588Btn|av597Btn|painel575Btn|re513Btn|ofr586Btn|an97Call|an97Swap|an97Up|an97Down)$/.test(e.id || '')) continue;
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
    this._placeMisCard(W, H, y0, topH, place, obs);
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
  _placeMisCard(W, H, y0, topH, place, obs) {
    const c = document.getElementById('mis');
    if (!c) return;
    const props = ['top', 'bottom', 'left', 'width', 'min-width', 'max-width', 'transform'];
    const vis = !c.hidden && shown(c);
    if (!vis) { if (this._mis) { for (const p of props) c.style.removeProperty(p); this._mis = false; } return; }
    const set = (p, v) => { if (c.style.getPropertyValue(p) !== v || c.style.getPropertyPriority(p) !== 'important') c.style.setProperty(p, v, 'important'); };
    const blocks = place.concat(obs);
    if (!this._mis) { const r0 = c.getBoundingClientRect(); const cr = { l: r0.left, t: r0.top - 16, r: r0.right, b: r0.bottom }; if (!place.some(b => overlaps(cr, b, 0))) return; } // só mexe se estiver embaixo de algum botão
    const MINW = 200, PADTOP = 16; // 16: botão de minimizar do cartão fica 14 px acima da borda
    const want = Math.min(W - 16, 420);
    const h0 = Math.max(60, Math.round(c.getBoundingClientRect().height) || 80);
    let best = null;
    for (let top = y0 + PADTOP; top < H * 0.62 && !best; top += 6) {
      for (const hh of [h0, Math.round(h0 * 1.4)]) {
        // vão horizontal livre em volta do centro na faixa [top-PADTOP, top+hh]
        let l = 8, r = W - 8; const cx = W / 2;
        for (const b of blocks) { if (b.b <= top - PADTOP || b.t >= top + hh) continue; if (b.r <= cx) l = Math.max(l, b.r + GAP); else if (b.l >= cx) r = Math.min(r, b.l - GAP); else { l = r = 0; break; } }
        const w = Math.min(want, r - l);
        if (w >= MINW) { best = { top, left: Math.round(l + (r - l - w) / 2), w: Math.round(w) }; break; }
      }
    }
    if (!best) { if (this._mis) { for (const p of props) c.style.removeProperty(p); this._mis = false; } return; }
    set('top', best.top + 'px'); set('bottom', 'auto'); set('left', best.left + 'px'); set('transform', 'none');
    set('width', best.w + 'px'); set('min-width', '0px'); set('max-width', best.w + 'px');
    this._mis = true; this.stats.mis = [best.left, best.top, best.w];
  }
}
