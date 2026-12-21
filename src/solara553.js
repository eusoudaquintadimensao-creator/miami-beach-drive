// t553 (ACDM-62): Mini TV inteligente da Solara no canto superior direito ao entrar no jogo.
// Reconhece primeira entrada, tempo desde a última sessão, período do dia e progresso salvo,
// com a voz oficial da Solara (Kokoro pf_dora em assets/solara/ai/*.mp3) e tela de vídeo ao vivo.
// Lazy-load via src/t483.js (0 KB inicial). Sem innerHTML, sem eval, sem rAF próprio, sem luzes.

const MEM_KEY = 'solara_ai_memory_v1';
const STYLE_ID = 'solara553Css';
const TV_ID = 'solara553Card';
const IMG_SRC = 'assets/solara/solara.webp';
const AUDIO_BASE = 'assets/solara/ai/';

const CSS = `
#${TV_ID}{
  position:fixed;right:10px;top:10px;z-index:44;width:244px;max-width:calc(100vw - 16px);
  border-radius:14px;overflow:hidden;box-sizing:border-box;
  background:linear-gradient(160deg,rgba(14,18,32,.93),rgba(9,12,22,.96));
  border:1.5px solid rgba(255,204,102,.62);
  box-shadow:0 10px 28px rgba(0,0,0,.55),0 0 18px rgba(255,180,68,.22),inset 0 1px 0 rgba(255,255,255,.16);
  color:#f8fafc;font:600 12px/1.35 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;
  pointer-events:auto;user-select:none;-webkit-user-select:none;
  transition:opacity .28s ease,transform .28s ease;
  opacity:1;transform:translateY(0) scale(1);
}
#${TV_ID}.neon{
  border-color:rgba(56,225,255,.68);
  box-shadow:0 10px 28px rgba(0,0,0,.6),0 0 20px rgba(56,225,255,.25),inset 0 1px 0 rgba(255,255,255,.18);
}
#${TV_ID}[hidden]{display:none!important}
#${TV_ID}.out{opacity:0;transform:translateY(-8px) scale(.97);pointer-events:none}
#${TV_ID} *{box-sizing:border-box}
#${TV_ID} .stvBar{
  display:flex;align-items:center;gap:6px;padding:6px 8px;
  background:rgba(255,255,255,.06);border-bottom:1px solid rgba(255,255,255,.1);
}
#${TV_ID} .stvDot{
  width:7px;height:7px;border-radius:50%;flex:none;
  background:#ff4458;box-shadow:0 0 8px #ff4458;
  animation:stvPulse 1.2s ease-in-out infinite;
}
#${TV_ID} .stvTitle{
  font-size:10.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;
  color:#ffe39e;white-space:nowrap;
}
#${TV_ID}.neon .stvTitle{color:#7eeeff}
#${TV_ID} .stvBadge{
  font-size:9.5px;font-weight:700;padding:2px 6px;border-radius:999px;
  background:rgba(255,204,102,.16);border:1px solid rgba(255,204,102,.35);
  color:#fff3cf;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:96px;
}
#${TV_ID}.neon .stvBadge{
  background:rgba(56,225,255,.14);border-color:rgba(56,225,255,.38);color:#d7f9ff;
}
#${TV_ID} .stvBtns{margin-left:auto;display:flex;gap:4px;flex:none}
#${TV_ID} .stvBtn{
  width:24px;height:24px;border-radius:8px;border:1px solid rgba(255,255,255,.22);
  background:rgba(255,255,255,.1);color:#fff;font:700 12px/1 system-ui,sans-serif;
  display:grid;place-items:center;cursor:pointer;padding:0;
}
#${TV_ID} .stvBtn:hover{background:rgba(255,255,255,.2)}
#${TV_ID} .stvBtn.attn{
  border-color:#ffd36e;background:rgba(255,204,102,.28);
  animation:stvPulse 1.1s ease-in-out infinite;
}
#${TV_ID} .stvBody{display:flex;flex-direction:column}
#${TV_ID} .stvScreen{
  position:relative;width:100%;height:116px;overflow:hidden;
  background:radial-gradient(circle at 50% 35%,#312548,#101425 75%);
  border-bottom:1px solid rgba(255,255,255,.1);
}
#${TV_ID} .stvImg{
  width:100%;height:100%;object-fit:cover;object-position:50% 38%;display:block;
  transform-origin:50% 32%;
  animation:stvCam 8s ease-in-out infinite alternate;
  filter:contrast(1.04) saturate(1.06);
}
#${TV_ID}.speaking .stvImg{
  animation:stvCamSpeak 2.4s ease-in-out infinite alternate;
}
#${TV_ID} .stvScan{
  position:absolute;inset:0;pointer-events:none;
  background:repeating-linear-gradient(0deg,rgba(255,255,255,.045) 0 1px,transparent 1px 3px),
             linear-gradient(135deg,rgba(255,255,255,.13) 0%,transparent 38%,rgba(0,0,0,.38) 100%);
}
#${TV_ID} .stvLiveTag{
  position:absolute;left:7px;top:6px;padding:1px 5px;border-radius:4px;
  background:rgba(0,0,0,.58);border:1px solid rgba(255,255,255,.2);
  font-size:9px;font-weight:800;letter-spacing:.08em;color:#fff;
}
#${TV_ID} .stvEq{
  position:absolute;right:7px;bottom:6px;display:flex;align-items:flex-end;gap:2.5px;
  height:16px;padding:2px 5px;border-radius:6px;background:rgba(0,0,0,.52);
  opacity:.42;transition:opacity .2s;
}
#${TV_ID}.speaking .stvEq{opacity:1}
#${TV_ID} .stvEq i{
  display:block;width:3px;height:4px;border-radius:2px;background:#ffd36e;
  transition:height .15s;
}
#${TV_ID}.neon .stvEq i{background:#66e8ff}
#${TV_ID}.speaking .stvEq i:nth-child(1){animation:stvEq .52s ease-in-out infinite alternate}
#${TV_ID}.speaking .stvEq i:nth-child(2){animation:stvEq .38s .12s ease-in-out infinite alternate}
#${TV_ID}.speaking .stvEq i:nth-child(3){animation:stvEq .46s .05s ease-in-out infinite alternate}
#${TV_ID}.speaking .stvEq i:nth-child(4){animation:stvEq .34s .18s ease-in-out infinite alternate}
#${TV_ID}.speaking .stvEq i:nth-child(5){animation:stvEq .50s .09s ease-in-out infinite alternate}
#${TV_ID} .stvTxtWrap{padding:7px 9px 8px;display:flex;flex-direction:column;gap:4px}
#${TV_ID} .stvTxt{
  font-size:11.5px;line-height:1.34;color:#f1f5f9;font-weight:500;
  display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;
}
#${TV_ID} .stvMeta{
  font-size:10px;color:rgba(226,232,240,.72);font-weight:600;
  display:flex;justify-content:space-between;gap:6px;white-space:nowrap;overflow:hidden;
}
#${TV_ID}.compact{width:248px}
#${TV_ID}.compact .stvBody{flex-direction:row;align-items:stretch}
#${TV_ID}.compact .stvScreen{width:76px;height:76px;flex:none;border-bottom:0;border-right:1px solid rgba(255,255,255,.1)}
#${TV_ID}.compact .stvTxtWrap{padding:6px 8px;flex:1;min-width:0}
#${TV_ID}.compact .stvTxt{-webkit-line-clamp:3;font-size:10.8px;line-height:1.28}
#${TV_ID}.compact .stvMeta{font-size:9.5px}
#${TV_ID}.narrow{width:210px}
#${TV_ID}.narrow .stvScreen{height:94px}
#${TV_ID}.narrow .stvTxt{font-size:11px}
@keyframes stvPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.55;transform:scale(.92)}}
@keyframes stvCam{0%{transform:scale(1.02) translate(0,0)}100%{transform:scale(1.08) translate(-2px,-2px)}}
@keyframes stvCamSpeak{0%{transform:scale(1.04) translate(0,0)}50%{transform:scale(1.09) translate(1px,-2px)}100%{transform:scale(1.05) translate(-1px,-1px)}}
@keyframes stvEq{0%{height:3px}100%{height:13px}}
body.tv545on #${TV_ID}{display:none!important}
`;

function isShown(id) {
  const e = document.getElementById(id);
  if (!e || e.hidden) return false;
  const cs = getComputedStyle(e);
  return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05;
}

function safeLoadMem() {
  try {
    const raw = localStorage.getItem(MEM_KEY);
    if (!raw) return null;
    const o = JSON.parse(raw);
    if (!o || typeof o !== 'object') return null;
    const firstSeenAt = Number(o.firstSeenAt);
    const lastSeenAt = Number(o.lastSeenAt);
    const visitCount = Math.floor(Number(o.visitCount));
    const now = Date.now();
    if (!Number.isFinite(firstSeenAt) || firstSeenAt <= 0 || firstSeenAt > now + 86400000) return null;
    if (!Number.isFinite(lastSeenAt) || lastSeenAt <= 0 || lastSeenAt > now + 86400000) return null;
    if (!Number.isFinite(visitCount) || visitCount < 1 || visitCount > 1000000) return null;
    return {
      firstSeenAt,
      lastSeenAt,
      visitCount,
      lastPhraseId: typeof o.lastPhraseId === 'string' ? o.lastPhraseId.slice(0, 40) : '',
      city: typeof o.city === 'string' ? o.city.slice(0, 32) : '',
    };
  } catch (e) {
    return null;
  }
}

function safeSaveMem(mem) {
  try {
    localStorage.setItem(MEM_KEY, JSON.stringify({
      firstSeenAt: mem.firstSeenAt,
      lastSeenAt: mem.lastSeenAt,
      visitCount: mem.visitCount,
      lastPhraseId: mem.lastPhraseId,
      city: mem.city,
    }));
  } catch (e) { }
}

function detectCity() {
  const t = (document.title || '').toLowerCase();
  const p = (location.pathname || '').toLowerCase();
  const isNeon = t.includes('neon') || p.includes('cyberpunk') || p.includes('neon');
  return {
    isNeon,
    id: isNeon ? 'neon-distrito' : 'solara-bay',
    label: isNeon ? 'Neon Distrito 2088' : 'Solara Bay',
  };
}

function readProgress(G) {
  const bits = [];
  try {
    const sv = (G && G.save) || null;
    const money = sv && Number.isFinite(Number(sv.money)) ? Math.floor(Number(sv.money)) : (G && Number.isFinite(Number(G.money)) ? Math.floor(Number(G.money)) : null);
    const fame = sv && Number.isFinite(Number(sv.fame)) ? Math.floor(Number(sv.fame)) : (G && Number.isFinite(Number(G.fame)) ? Math.floor(Number(G.fame)) : null);
    if (money !== null && money > 0) bits.push('R$ ' + money.toLocaleString('pt-BR'));
    if (fame !== null && fame > 0) bits.push(fame + ' fãs');
  } catch (e) { }
  return bits;
}

function pickGreeting(prev, now, city, G) {
  const visitCount = prev ? prev.visitCount + 1 : 1;
  const deltaMs = prev ? Math.max(0, now - prev.lastSeenAt) : -1;
  const deltaMin = Math.floor(deltaMs / 60000);
  const deltaHr = Math.floor(deltaMs / 3600000);
  const deltaDays = Math.floor(deltaMs / 86400000);
  const hour = new Date(now).getHours();
  const prog = readProgress(G);

  if (!prev || visitCount === 1) {
    const audioId = city.isNeon ? 'first-neon' : 'first-solara';
    const text = city.isNeon
      ? 'Oi! Eu sou a Solara, sua guia IA em Neon Distrito 2088. Que alegria receber você pela 1ª vez! Explore as torres ou abra o celular.'
      : 'Oi! Eu sou a Solara, sua guia IA em Solara Bay. Que alegria receber você pela 1ª vez! Explore a orla, entre nas corridas ou abra o celular.';
    return {
      scenario: 'first',
      audioId,
      badge: '1ª VEZ',
      text,
      metaLeft: 'Visita #1 · ' + city.label,
      metaRight: 'IA conectada',
      visitCount,
    };
  }

  if (deltaMs < 15 * 60000) {
    const m = Math.max(1, deltaMin);
    return {
      scenario: 'quick',
      audioId: 'quick',
      badge: 'HÁ ' + m + ' MIN',
      text: 'Voltou rapidinho! Faz só ' + m + (m === 1 ? ' minuto' : ' minutos') + ' que você saiu. Continuo conectada — que tal uma corrida ou explorar a cidade?',
      metaLeft: 'Visita #' + visitCount + (prog.length ? ' · ' + prog[0] : ''),
      metaRight: 'Retorno rápido',
      visitCount,
    };
  }

  if (deltaMs < 6 * 3600000) {
    const tempo = deltaHr >= 1
      ? (deltaHr === 1 ? '1 hora' : deltaHr + ' horas')
      : (deltaMin + ' min');
    return {
      scenario: 'soon',
      audioId: 'soon',
      badge: 'HÁ ' + tempo.toUpperCase(),
      text: 'Que bom te ver de volta depois de ' + tempo + '! Que tal explorar as 8 Torres, abrir o Modo TV no celular ou puxar uma corrida?',
      metaLeft: 'Visita #' + visitCount + (prog.length ? ' · ' + prog[0] : ''),
      metaRight: city.label,
      visitCount,
    };
  }

  if (deltaMs < 24 * 3600000) {
    let audioId = 'day-tarde', saud = 'Boa tarde', badge = 'BOA TARDE';
    if (hour >= 5 && hour < 12) { audioId = 'day-manha'; saud = 'Bom dia'; badge = 'BOM DIA'; }
    else if (hour >= 12 && hour < 18) { audioId = 'day-tarde'; saud = 'Boa tarde'; badge = 'BOA TARDE'; }
    else if (hour >= 18) { audioId = 'day-noite'; saud = 'Boa noite'; badge = 'BOA NOITE'; }
    else { audioId = 'day-madrugada'; saud = 'Boa madrugada'; badge = 'MADRUGADA'; }
    return {
      scenario: 'same_day',
      audioId,
      badge,
      text: saud + '! Que ótimo te ver de volta no mesmo dia (' + deltaHr + 'h depois). A cidade está pronta para mais um passeio!',
      metaLeft: 'Visita #' + visitCount + (prog.length ? ' · ' + prog[0] : ''),
      metaRight: 'Mesmo dia',
      visitCount,
    };
  }

  if (deltaMs < 72 * 3600000) {
    const dLabel = deltaDays <= 1 ? 'no dia seguinte' : 'depois de ' + deltaDays + ' dias';
    const extra = prog.length ? ' Seu progresso (' + prog.join(', ') + ') está salvo!' : ' Guardei seu histórico por aqui!';
    return {
      scenario: 'next_day',
      audioId: 'next-day',
      badge: deltaDays <= 1 ? 'DIA SEGUINTE' : deltaDays + ' DIAS',
      text: 'Que bom te ver de volta ' + dLabel + '!' + extra + ' Vamos descobrir algo novo hoje?',
      metaLeft: 'Visita #' + visitCount + (prog.length ? ' · ' + prog[0] : ''),
      metaRight: city.label,
      visitCount,
    };
  }

  return {
    scenario: 'days',
    audioId: 'days',
    badge: 'HÁ ' + deltaDays + ' DIAS',
    text: 'Que saudade! Faz ' + deltaDays + ' dias que você não passava por aqui. A cidade estava te esperando — vem dar uma volta!',
    metaLeft: 'Visita #' + visitCount + (prog.length ? ' · ' + prog[0] : ''),
    metaRight: 'Bem-vindo de volta',
    visitCount,
  };
}

export class Solara553 {
  constructor(G) {
    this.G = G;
    this.city = detectCity();
    this.el = null;
    this.img = null;
    this.au = null;
    this.speaking = false;
    this.audioLoaded = false;
    this.audioBlocked = false;
    this.shownForEntry = false;
    this.closed = false;
    this.info = null;
    this.mem = null;
    this.hideAt = 0;
    this.lastTouch = 0;
    this.tPlace = 0;
    this._lw = performance.now();
    this._w = 0;
    this._onResize = () => { if (this.el && !this.el.hidden) this.place(); };
    this._onUnload = () => { this.touchMem(); };
    this.injectStyle();
    this.buildDom();
    window.addEventListener('resize', this._onResize, { passive: true });
    window.addEventListener('pagehide', this._onUnload, { passive: true });
    G.solara553 = this;
  }

  injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  buildDom() {
    const old = document.getElementById(TV_ID);
    if (old) old.remove();

    const root = document.createElement('aside');
    root.id = TV_ID;
    root.className = this.city.isNeon ? 'neon' : '';
    root.setAttribute('role', 'status');
    root.setAttribute('aria-label', 'Mini TV da Solara');
    root.hidden = true;

    const bar = document.createElement('div');
    bar.className = 'stvBar';

    const dot = document.createElement('span');
    dot.className = 'stvDot';
    dot.setAttribute('aria-hidden', 'true');

    const title = document.createElement('span');
    title.className = 'stvTitle';
    title.textContent = 'SOLARA';

    const badge = document.createElement('span');
    badge.className = 'stvBadge';
    badge.textContent = 'AO VIVO';

    const btns = document.createElement('div');
    btns.className = 'stvBtns';

    const btnAudio = document.createElement('button');
    btnAudio.type = 'button';
    btnAudio.className = 'stvBtn';
    btnAudio.title = 'Ouvir ou repetir fala da Solara';
    btnAudio.setAttribute('aria-label', 'Ouvir ou repetir fala da Solara');
    btnAudio.textContent = '🔊';
    btnAudio.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.speaking) this.stopAudio();
      else this.playAudio(true);
    });

    const btnClose = document.createElement('button');
    btnClose.type = 'button';
    btnClose.className = 'stvBtn';
    btnClose.title = 'Fechar mini TV da Solara';
    btnClose.setAttribute('aria-label', 'Fechar mini TV da Solara');
    btnClose.textContent = '✕';
    btnClose.addEventListener('click', (e) => {
      e.stopPropagation();
      this.close(true);
    });

    btns.appendChild(btnAudio);
    btns.appendChild(btnClose);
    bar.appendChild(dot);
    bar.appendChild(title);
    bar.appendChild(badge);
    bar.appendChild(btns);

    const body = document.createElement('div');
    body.className = 'stvBody';

    const screen = document.createElement('div');
    screen.className = 'stvScreen';

    const img = document.createElement('img');
    img.className = 'stvImg';
    img.src = IMG_SRC;
    img.alt = 'Solara falando ao vivo';
    img.decoding = 'async';
    img.addEventListener('load', () => { if (this.el && !this.el.hidden) this.place(); }, { once: true });

    const scan = document.createElement('div');
    scan.className = 'stvScan';

    const liveTag = document.createElement('span');
    liveTag.className = 'stvLiveTag';
    liveTag.textContent = 'TV IA';

    const eq = document.createElement('div');
    eq.className = 'stvEq';
    eq.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 5; i++) eq.appendChild(document.createElement('i'));

    screen.appendChild(img);
    screen.appendChild(scan);
    screen.appendChild(liveTag);
    screen.appendChild(eq);

    const txtWrap = document.createElement('div');
    txtWrap.className = 'stvTxtWrap';

    const txt = document.createElement('div');
    txt.className = 'stvTxt';

    const meta = document.createElement('div');
    meta.className = 'stvMeta';
    const metaL = document.createElement('span');
    const metaR = document.createElement('span');
    meta.appendChild(metaL);
    meta.appendChild(metaR);

    txtWrap.appendChild(txt);
    txtWrap.appendChild(meta);

    body.appendChild(screen);
    body.appendChild(txtWrap);

    root.appendChild(bar);
    root.appendChild(body);
    document.body.appendChild(root);

    this.el = root;
    this.img = img;
    this.badgeEl = badge;
    this.txtEl = txt;
    this.metaLEl = metaL;
    this.metaREl = metaR;
    this.btnAudio = btnAudio;
    this.btnClose = btnClose;
  }

  inGame() {
    const G = this.G;
    const st = document.getElementById('start');
    const hud = document.getElementById('hud');
    return !!(G && G.started && st && st.hidden && hud && !hud.hidden);
  }

  blocked() {
    const G = this.G;
    if (document.body.classList.contains('tv545on')) return true;
    if (G.pauseOpen || G.phoneOpen || G.garageOpen || G.rotaOpen) return true;
    for (const id of ['pauseMenu', 'phone', 'bigmap', 'garage', 'raceSel', 'tv545']) {
      if (isShown(id)) return true;
    }
    return false;
  }

  triggerEntry() {
    const now = Date.now();
    const prev = safeLoadMem();
    const info = pickGreeting(prev, now, this.city, this.G);
    const mem = {
      firstSeenAt: prev ? prev.firstSeenAt : now,
      lastSeenAt: now,
      visitCount: info.visitCount,
      lastPhraseId: info.audioId,
      city: this.city.id,
    };
    safeSaveMem(mem);
    this.mem = mem;
    this.info = info;
    this.lastTouch = now;
    this.shownForEntry = true;
    this.closed = false;

    this.badgeEl.textContent = info.badge;
    this.txtEl.textContent = info.text;
    this.metaLEl.textContent = info.metaLeft;
    this.metaREl.textContent = info.metaRight;

    this.el.classList.remove('out');
    this.el.hidden = false;
    this.place();
    this.hideAt = performance.now() + 14500;
    this.playAudio(false);
  }

  touchMem() {
    if (!this.mem) return;
    const now = Date.now();
    this.mem.lastSeenAt = now;
    safeSaveMem(this.mem);
    this.lastTouch = now;
  }

  stopAudio() {
    if (this.au) {
      try { this.au.pause(); this.au.currentTime = 0; } catch (e) { }
    }
    this.speaking = false;
    if (this.el) this.el.classList.remove('speaking');
    if (this.btnAudio) this.btnAudio.textContent = '🔊';
  }

  playAudio(userInitiated) {
    if (!this.info) return;
    this.stopAudio();
    const A = this.G && this.G.audio;
    if (A && A.muted && !userInitiated) {
      this.audioBlocked = true;
      this.btnAudio.classList.add('attn');
      return;
    }
    const src = AUDIO_BASE + this.info.audioId + '.mp3';
    this.audioSrc = src;
    const au = new Audio(src);
    au.preload = 'auto';
    let vol = 0.92;
    try {
      const vv = parseFloat(localStorage.getItem('vol-v1'));
      if (Number.isFinite(vv) && vv >= 0 && vv <= 1) vol = Math.max(0.25, vv);
    } catch (e) { }
    au.volume = vol;
    this.au = au;

    au.addEventListener('canplaythrough', () => { this.audioLoaded = true; }, { once: true });
    au.addEventListener('loadedmetadata', () => {
      this.audioLoaded = true;
      if (Number.isFinite(au.duration) && au.duration > 0) {
        this.hideAt = performance.now() + (au.duration * 1000) + 4500;
        if (A && A.duck) { try { A.duck(au.duration + 0.4); } catch (e) { } }
      }
    }, { once: true });
    au.addEventListener('ended', () => {
      this.speaking = false;
      if (this.el) this.el.classList.remove('speaking');
      if (this.btnAudio) this.btnAudio.textContent = '↻';
      this.hideAt = Math.min(this.hideAt, performance.now() + 4200);
    }, { once: true });
    au.addEventListener('error', () => {
      this.speaking = false;
      if (this.el) this.el.classList.remove('speaking');
    }, { once: true });

    const p = au.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        this.speaking = true;
        this.audioBlocked = false;
        this.audioLoaded = true;
        if (this.el) this.el.classList.add('speaking');
        if (this.btnAudio) { this.btnAudio.classList.remove('attn'); this.btnAudio.textContent = '❚❚'; }
      }).catch(() => {
        this.speaking = false;
        this.audioBlocked = true;
        if (this.el) this.el.classList.remove('speaking');
        if (this.btnAudio) { this.btnAudio.classList.add('attn'); this.btnAudio.textContent = '🔊'; }
        this.hideAt = performance.now() + 11500;
      });
    }
  }

  close(manual) {
    this.stopAudio();
    this.closed = true;
    if (!this.el || this.el.hidden) return;
    this.el.classList.add('out');
    const target = this.el;
    setTimeout(() => {
      if (this.closed && target) target.hidden = true;
    }, manual ? 180 : 280);
  }

  obstacles() {
    const out = [], W = window.innerWidth, H = window.innerHeight;
    const sel = 'button, a, input, select, canvas, [role=button], .solNote, #stick, #knob, #stickZone, #mapw, #topR, #topBar, #edgeCol, #bPause, #sair543, #fs544, #area, #vida489Hud, #spd, #toast, #note, #prompt, #radio, #radioSub, #mis, #say, #big, #btns, [id$="Hud"], [id$="Tip"], [id$="Card"], [id$="Prompt"], [id$="Hint"]';
    const all = document.body.querySelectorAll(sel);
    for (const e of all) {
      if (e === this.el || this.el.contains(e) || e.id === 'c') continue;
      if (e.closest('#start, #loader, #ldSol, #sair543Dlg, #tv545')) continue;
      const cs = getComputedStyle(e);
      if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      let o = +cs.opacity;
      for (let p = e.parentElement; p && o > 0.05 && p !== document.body; p = p.parentElement) {
        const pc = getComputedStyle(p);
        if (pc.display === 'none' || pc.visibility === 'hidden') { o = 0; break; }
        o *= +pc.opacity;
      }
      if (!(o > 0.05)) continue;
      const r = e.getBoundingClientRect();
      if (r.width < 6 || r.height < 6) continue;
      if (r.right <= 0 || r.bottom <= 0 || r.left >= W || r.top >= H) continue;
      if (r.width > W * 0.85 && r.height > H * 0.85) continue;
      out.push({ l: r.left, t: r.top, r: r.right, b: r.bottom });
    }
    return out;
  }

  place() {
    const el = this.el;
    if (!el || el.hidden) return;
    const W = window.innerWidth, H = window.innerHeight;
    const landShort = H <= 440 && W >= 560;
    const narrow = W <= 440 && !landShort;
    el.classList.toggle('compact', landShort);
    el.classList.toggle('narrow', narrow);

    const rect = el.getBoundingClientRect();
    const w = Math.max(160, Math.round(rect.width || (landShort ? 248 : narrow ? 210 : 244)));
    const h = Math.max(70, Math.round(rect.height || (landShort ? 108 : narrow ? 176 : 196)));
    const pad = 8;
    const minX = pad, maxX = Math.max(pad, W - w - pad);
    const minY = pad, maxY = Math.max(pad, H - h - pad);

    const obs = this.obstacles();
    const gap = 10;
    const overlapArea = (x, y) => {
      let area = 0;
      const l = x - gap, t = y - gap, r = x + w + gap, b = y + h + gap;
      for (const o of obs) {
        const ox = Math.min(r, o.r) - Math.max(l, o.l);
        if (ox <= 0) continue;
        const oy = Math.min(b, o.b) - Math.max(t, o.t);
        if (oy > 0) area += ox * oy;
      }
      return area;
    };

    const cands = [];
    const add = (x, y) => {
      const cx = Math.round(Math.max(minX, Math.min(maxX, x)));
      const cy = Math.round(Math.max(minY, Math.min(maxY, y)));
      cands.push([cx, cy]);
    };

    // 1) Prioridade máxima: canto superior direito (topo ou logo abaixo dos botões do topo direito)
    add(maxX, minY);
    for (const o of obs) {
      if (o.r > W * 0.45 && o.t < H * 0.55) {
        add(maxX, o.b + gap + 2);
        add(o.l - w - gap - 2, minY);
        add(o.l - w - gap - 2, o.t);
      }
    }
    // 2) Busca sistemática na metade superior direita -> descendo -> esquerda
    const stepX = Math.max(18, Math.round(w / 5));
    const stepY = Math.max(16, Math.round(h / 5));
    for (let y = minY; y <= Math.min(maxY, Math.round(H * 0.62)); y += stepY) {
      for (let x = maxX; x >= Math.max(minX, Math.round(W * 0.2)); x -= stepX) {
        add(x, y);
      }
    }

    let bestX = maxX, bestY = minY, bestScore = Infinity;
    for (const [x, y] of cands) {
      const ov = overlapArea(x, y);
      // Prefere canto superior direito: pequena penalidade para distância de (maxX, minY)
      const dist = (maxX - x) * 1.1 + (y - minY) * 1.6;
      const score = ov * 10000 + dist;
      if (score < bestScore) {
        bestScore = score;
        bestX = x;
        bestY = y;
        if (ov === 0 && dist < 80) break;
      }
    }

    el.style.left = bestX + 'px';
    el.style.top = bestY + 'px';
    el.style.right = 'auto';
  }

  update(dt) {
    const inG = this.inGame();
    if (!inG) {
      if (this.el && !this.el.hidden) {
        this.stopAudio();
        this.el.hidden = true;
      }
      if (!this.G.started) {
        this.shownForEntry = false;
        this.closed = false;
      }
      return;
    }

    if (!this.shownForEntry && !this.blocked()) {
      this.triggerEntry();
      return;
    }

    // Atualiza lastSeenAt a cada 25 s enquanto joga
    const nowMs = Date.now();
    if (this.mem && nowMs - this.lastTouch > 25000) this.touchMem();

    if (this.closed) return;

    const nowPerf = performance.now();
    if (this.blocked()) {
      if (!this.el.hidden) {
        this.stopAudio();
        this.el.hidden = true;
      }
      return;
    } else if (this.el.hidden && nowPerf < this.hideAt) {
      this.el.hidden = false;
      this.place();
    }

    if (nowPerf >= this.hideAt && !this.speaking) {
      this.close(false);
      return;
    }

    this.tPlace += dt || 0;
    this._w += (nowPerf - this._lw);
    this._lw = nowPerf;
    if (this.tPlace >= 0.25 || this._w >= 300) {
      this.tPlace = 0;
      this._w = 0;
      this.place();
    }
  }

  inspect() {
    const r = this.el ? this.el.getBoundingClientRect() : { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
    return {
      visible: !!(this.el && !this.el.hidden && !this.closed && r.width > 0 && r.height > 0),
      closed: this.closed,
      scenario: this.info ? this.info.scenario : null,
      badge: this.info ? this.info.badge : null,
      text: this.info ? this.info.text : null,
      audioId: this.info ? this.info.audioId : null,
      audioSrc: this.audioSrc || null,
      audioLoaded: this.audioLoaded,
      audioBlocked: this.audioBlocked,
      speaking: this.speaking,
      imgOk: !!(this.img && this.img.complete && this.img.naturalWidth > 0),
      imgW: this.img ? this.img.naturalWidth : 0,
      rect: [r.left, r.top, r.right, r.bottom].map(Math.round),
      mem: this.mem,
      city: this.city.id,
    };
  }
}
