import { STATIONS } from './audio.js';
// t545 (pedido t548u / ACDM-59): 📺 Modo TV — app dentro do celular do jogo.
// Abre uma transmissão ao vivo da cidade com 6 câmeras cinematográficas (canais) e a trilha
// da estação Águia Solar Som (músicas do Suno já configuradas na rádio do jogo).
// Lazy-load por src/t483.js (0 KB inicial). Sem innerHTML, sem eval, sem rAF próprio, sem luzes.

export const TV545_CHANNELS = [
  { id: 1, name: 'Vista Panorâmica da Cidade / Orla' },
  { id: 2, name: '8 Torres 2088 & Horizonte' },
  { id: 3, name: 'Acompanhando o Trânsito / Ruas' },
  { id: 4, name: 'Praia, Mar & Barcos' },
  { id: 5, name: 'Câmera Aérea / Sobrevoo' },
  { id: 6, name: 'Câmera no Jogador / Veículo' },
];
const AUTO_SECS = 18;
const TOWERS_C = { x: -341, z: -821 };

const CSS = `
body.tv545on>:not(#c):not(#tv545):not(script):not(style),body.tv545on>:not(#c):not(#tv545):not(script):not(style) *{visibility:hidden!important;pointer-events:none!important}
body.tv545on #sunoRadio{opacity:0!important;pointer-events:none!important}
#tv545{position:fixed;inset:0;z-index:60;pointer-events:none;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#fff;box-sizing:border-box}
#tv545[hidden]{display:none}
#tv545 *{box-sizing:border-box}
#tv545 .tvFrame{position:absolute;inset:0;border:3px solid rgba(255,255,255,.16);border-radius:14px;box-shadow:inset 0 0 90px rgba(0,0,0,.35);pointer-events:none}
#tv545 .tvTop{position:absolute;top:calc(env(safe-area-inset-top,0px) + 10px);left:12px;right:12px;display:flex;align-items:flex-start;justify-content:space-between;gap:8px;pointer-events:none}
#tv545 .tvChBox{display:flex;flex-direction:column;gap:4px;min-width:0;max-width:calc(100% - 150px)}
#tv545 .tvLive{align-self:flex-start;display:inline-flex;align-items:center;gap:6px;background:rgba(200,20,40,.9);font-weight:800;font-size:11px;letter-spacing:.08em;padding:3px 9px;border-radius:6px;text-shadow:0 1px 2px #0008}
#tv545 .tvLive i{width:7px;height:7px;border-radius:50%;background:#fff;animation:tv545blink 1.4s infinite}
@keyframes tv545blink{50%{opacity:.25}}
#tv545 .tvCh{align-self:flex-start;max-width:100%;background:rgba(10,12,20,.72);backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,.18);border-left:4px solid #29c7a8;border-radius:9px;padding:5px 10px;font-weight:700;font-size:14px;line-height:1.25;text-shadow:0 1px 2px #000;overflow-wrap:anywhere}
#tv545 .tvBrand{display:inline-block;align-self:flex-start;background:rgba(10,12,20,.6);border-radius:6px;padding:2px 7px;font-size:11px;opacity:.95;padding-left:2px;text-shadow:0 1px 3px #000}
body:has(#phone:not([hidden])) #sunoRadio{visibility:hidden!important}
#tv545 button{pointer-events:auto;font:inherit;font-weight:700;color:#fff;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;border:1px solid rgba(255,255,255,.25);background:rgba(18,20,30,.78);backdrop-filter:blur(6px);border-radius:999px;min-height:40px;min-width:40px;padding:6px 12px;font-size:15px;line-height:1;box-shadow:0 3px 12px #0007}
#tv545 button:hover,#tv545 button:focus-visible{background:rgba(60,66,90,.92);outline:2px solid #29c7a8;outline-offset:1px}
#tv545 .tvExit{flex:0 0 auto;background:rgba(190,30,50,.9);border-color:rgba(255,255,255,.4);white-space:nowrap;font-size:14px;padding:8px 14px}
#tv545 .tvExit:hover,#tv545 .tvExit:focus-visible{background:rgba(220,40,60,.98);outline-color:#fff}
#tv545 .tvBar{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 12px);width:min(760px,calc(100% - 24px));display:flex;flex-direction:column;gap:6px;background:rgba(10,12,20,.8);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.18);border-radius:16px;padding:8px 10px;pointer-events:auto;box-shadow:0 6px 24px #0009}
#tv545 .tvSong{display:flex;align-items:center;gap:8px;min-width:0;font-size:13.5px}
#tv545 .tvSongIc{flex:0 0 auto}
#tv545 .tvSongT{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700;color:#ffe2a0}
#tv545 .tvSongSt{flex:0 0 auto;font-size:11.5px;opacity:.8;white-space:nowrap}
#tv545 .tvCtl{display:flex;align-items:center;gap:6px;min-width:0;flex-wrap:nowrap}
#tv545 .tvCtl .sp{flex:1 1 auto}
#tv545 .tvCtl .tvChan{white-space:nowrap;font-size:13.5px}
#tv545 .tvAuto.on{background:rgba(41,199,168,.85);color:#06261a;border-color:#29c7a8}
@media (max-width:560px){
#tv545 .tvCh{font-size:12.5px;padding:4px 8px}
#tv545 .tvBrand{font-size:10px}
#tv545 .tvExit{font-size:12.5px;padding:7px 10px;min-height:38px}
#tv545 .tvChBox{max-width:calc(100% - 124px)}
#tv545 button{min-height:38px;min-width:38px;padding:5px 9px;font-size:14px}
#tv545 .tvCtl{gap:4px}
#tv545 .tvCtl .tvChan{font-size:12px;padding:5px 8px}
#tv545 .tvBar{padding:6px 7px;gap:5px}
#tv545 .tvSong{font-size:12.5px}
}
@media (max-height:460px){
#tv545 .tvTop{top:8px}
#tv545 .tvBar{bottom:8px;width:min(720px,calc(100% - 24px));flex-direction:row;align-items:center;gap:10px;padding:5px 8px}
#tv545 .tvSong{flex:1 1 30%;max-width:38%}
#tv545 .tvCtl{flex:1 1 auto;justify-content:flex-end}
#tv545 button{min-height:36px;min-width:36px;padding:4px 9px}
#tv545 .tvCh{font-size:12.5px}
}
`;

function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
const lerp = (a, b, k) => a + (b - a) * k;

export class Tv545 {
  constructor(G) {
    this.G = G;
    this.on = false;
    this.ch = 0;
    this.auto = false;
    this.autoT = 0;
    this.t = 0;
    this.pausedMusic = false;
    this._cur = null;
    this._follow = null;
    if (!document.getElementById('tv545css')) { const st = el('style'); st.id = 'tv545css'; st.textContent = CSS; document.head.appendChild(st); }
    this._build();
    this._hookPhone();
    this._hookKeys();
    const ui = G.ui, ph = document.getElementById('phone');
    if (ui && ph && !ph.hidden && document.querySelector('#phBody .apps')) ui.phoneHome();
  }

  _build() {
    const root = el('div'); root.id = 'tv545'; root.hidden = true;
    root.setAttribute('role', 'region'); root.setAttribute('aria-label', 'Modo TV');
    root.appendChild(el('div', 'tvFrame'));
    const top = el('div', 'tvTop');
    const chb = el('div', 'tvChBox');
    const live = el('span', 'tvLive'); live.appendChild(el('i')); live.appendChild(document.createTextNode('AO VIVO'));
    chb.appendChild(live);
    this.chEl = el('div', 'tvCh'); this.chEl.id = 'tv545Ch';
    chb.appendChild(this.chEl);
    chb.appendChild(el('div', 'tvBrand', '📺 Solara TV · trilha: Águia Solar Som'));
    top.appendChild(chb);
    const exit = el('button', 'tvExit', '✕ Sair da TV'); exit.type = 'button'; exit.id = 'tv545Exit';
    exit.setAttribute('aria-label', 'Sair do Modo TV');
    exit.onclick = () => this.close();
    top.appendChild(exit);
    root.appendChild(top);

    const bar = el('div', 'tvBar'); bar.id = 'tv545Bar';
    const song = el('div', 'tvSong');
    song.appendChild(el('span', 'tvSongIc', '🎵'));
    this.songEl = el('span', 'tvSongT', 'Águia Solar Som'); this.songEl.id = 'tv545Song';
    song.appendChild(this.songEl);
    this.songSt = el('span', 'tvSongSt', 'Águia Solar Som');
    song.appendChild(this.songSt);
    bar.appendChild(song);
    const ctl = el('div', 'tvCtl');
    const mk = (id, txt, label, fn, cls) => { const b = el('button', cls || null, txt); b.type = 'button'; b.id = id; b.setAttribute('aria-label', label); b.title = label; b.onclick = (e) => { e.preventDefault(); fn(); }; ctl.appendChild(b); return b; };
    mk('tv545Prev', '◀◀', 'Música anterior', () => this.prevSong());
    this.playBtn = mk('tv545Play', '❚❚', 'Pausar / tocar música', () => this.toggleMusic());
    mk('tv545Next', '▶▶', 'Próxima música', () => this.nextSong());
    this.muteBtn = mk('tv545Mute', 'Som', 'Som ligado / mudo', () => this.toggleMute());
    ctl.appendChild(el('span', 'sp'));
    mk('tv545ChPrev', '◀ Canal', 'Canal anterior', () => this.setChannel(this.ch - 1), 'tvChan');
    this.autoBtn = mk('tv545Auto', 'Auto', 'Troca automática de canal', () => this.toggleAuto(), 'tvChan tvAuto');
    mk('tv545ChNext', 'Canal ▶', 'Próximo canal', () => this.setChannel(this.ch + 1), 'tvChan');
    bar.appendChild(ctl);
    root.appendChild(bar);
    document.body.appendChild(root);
    this.root = root;
  }

  _hookPhone() {
    const ui = this.G.ui;
    if (!ui || !ui.phoneHome || ui._tv545Hooked) return;
    ui._tv545Hooked = true;
    const self = this;
    const origHome = ui.phoneHome.bind(ui);
    ui.phoneHome = () => {
      origHome();
      try {
        const apps = document.querySelector('#phBody .apps');
        if (!apps || apps.querySelector('[data-p="tv545"]')) return;
        const btn = el('button', 'app');
        btn.type = 'button'; btn.id = 'tv545PhoneBtn'; btn.dataset.p = 'tv545';
        btn.setAttribute('aria-label', 'Modo TV: transmissão ao vivo da cidade com nossas músicas');
        const ic = el('i', null, '📺');
        ic.style.background = 'linear-gradient(135deg,#29c7a8,#1f4fd8)';
        btn.appendChild(ic);
        btn.appendChild(document.createTextNode('Modo TV'));
        btn.onclick = () => self.open();
        const t88 = apps.querySelector('[data-p="torres2088"]');
        if (t88 && t88.nextSibling) apps.insertBefore(btn, t88.nextSibling); else if (t88) apps.appendChild(btn); else apps.insertBefore(btn, apps.firstChild);
      } catch (e) { }
    };
    if (ui.phonePage) {
      const origPage = ui.phonePage.bind(ui);
      ui.phonePage = (p) => { if (p === 'tv545') { self.open(); return; } origPage(p); };
    }
  }

  _hookKeys() {
    window.addEventListener('keydown', (e) => {
      if (!this.on) return;
      if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); this.close(); }
    }, true);
  }

  // ---------------- estação Águia Solar Som
  _findAguia() { return STATIONS.findIndex(s => s && s.kind === 'suno'); }
  _isAguia() { const A = this.G.audio; const st = A && STATIONS[A.station]; return !!(st && st.kind === 'suno'); }

  _startStation() {
    const G = this.G, A = G.audio; if (!A) return;
    try { A.init(); } catch (e) { }
    if (A.hold) { try { A.setHold(false); } catch (e) { } }
    const idx = this._findAguia();
    if (!this._isAguia() && idx >= 0) { if (G.radioSet) G.radioSet(idx); else A.setStation(idx); }
    else if (this._isAguia() && !A._sunoPlaying && !this.pausedMusic) { try { A.playSuno(); } catch (e) { } }
    this.pausedMusic = false;
  }

  _songInfo() {
    const A = this.G.audio; if (!A) return { title: 'Águia Solar Som', n: '' };
    const list = A.sunoTracks || [];
    const i = ((A.sunoIndex || 0) + list.length) % (list.length || 1);
    const tr = list[i];
    return { title: tr ? tr.title : 'Águia Solar Som', n: list.length ? (i + 1) + '/' + list.length : '', index: i, count: list.length, artist: tr && tr.artist };
  }

  prevSong() { const A = this.G.audio; if (!A) return; this._ensureAguia(); this.pausedMusic = false; try { A.prevSuno(); } catch (e) { } this._refreshSong(); }
  nextSong() { const A = this.G.audio; if (!A) return; this._ensureAguia(); this.pausedMusic = false; try { A.nextSuno(); } catch (e) { } this._refreshSong(); }
  _ensureAguia() { const G = this.G, A = G.audio; if (!A) return; if (!this._isAguia()) { const idx = this._findAguia(); if (idx >= 0) { if (G.radioSet) G.radioSet(idx); else A.setStation(idx); } } }
  toggleMusic() {
    const A = this.G.audio; if (!A) return;
    if (this.pausedMusic) { this.pausedMusic = false; this._ensureAguia(); if (!A.muted) { try { A.playSuno(); } catch (e) { } } }
    else { this.pausedMusic = true; try { A.stopSuno(true); } catch (e) { } }
    this._refreshSong();
  }
  toggleMute() {
    const G = this.G, A = G.audio; if (!A) return;
    if (G.setVolume) G.setVolume(A.muted ? (A.vol || 0.8) : 0); else A.setMuted(!A.muted);
    if (!A.muted && !this.pausedMusic && this._isAguia() && !A._sunoPlaying) { try { A.playSuno(); } catch (e) { } }
    this._refreshSong();
  }

  _refreshSong() {
    const A = this.G.audio || {};
    const s = this._songInfo();
    const txt = s.title + (s.n ? ' · ' + s.n : '');
    if (this.songEl.textContent !== txt) this.songEl.textContent = txt;
    const stt = this.pausedMusic ? 'Pausada' : A.muted ? 'Sem som' : 'Águia Solar Som';
    if (this.songSt.textContent !== stt) this.songSt.textContent = stt;
    const pb = this.pausedMusic ? '▶' : '❚❚'; if (this.playBtn.textContent !== pb) this.playBtn.textContent = pb;
    const mb = A.muted ? 'Mudo' : 'Som'; if (this.muteBtn.textContent !== mb) this.muteBtn.textContent = mb;
  }

  _refreshCh() {
    const c = TV545_CHANNELS[this.ch];
    this.chEl.textContent = 'Canal ' + c.id + ' · ' + c.name;
    this.autoBtn.classList.toggle('on', this.auto);
    this.autoBtn.setAttribute('aria-pressed', this.auto ? 'true' : 'false');
  }

  setChannel(i, fromAuto) {
    const n = TV545_CHANNELS.length;
    this.ch = ((i % n) + n) % n;
    if (!fromAuto) this.autoT = 0;
    this._follow = null;
    this._refreshCh();
    this._cur = null;
    this._applyCam(0, true);
  }
  toggleAuto() { this.auto = !this.auto; this.autoT = 0; this._refreshCh(); }

  // ---------------- abrir / fechar
  open() {
    const G = this.G;
    try { if (G.phoneOpen && G.ui && G.ui.closePhone) G.ui.closePhone(); } catch (e) { }
    if (this.on) return;
    this.on = true;
    this._prevOverride = G.camOverride || null;
    this.t = 0; this.autoT = 0; this._cur = null; this._follow = null;
    document.body.classList.add('tv545on');
    this.root.hidden = false;
    this._startStation();
    this._refreshCh();
    this._refreshSong();
    this._applyCam(0, true);
  }

  close() {
    if (!this.on) return;
    const G = this.G;
    this.on = false;
    G.camOverride = null;
    document.body.classList.remove('tv545on');
    this.root.hidden = true;
    if (this.pausedMusic) { this.pausedMusic = false; const A = G.audio; if (A && !A.muted && this._isAguia()) { try { A.playSuno(); } catch (e) { } } }
    try { if (G.ui && G.ui.closePhone && G.phoneOpen) G.ui.closePhone(); } catch (e) { }
    G.paused = false;
  }

  // ---------------- câmeras
  _target() {
    const G = this.G, p = G.player || { x: 0, y: 0, z: 0 }, t = this.t;
    const px = p.x, pz = p.z, py = p.y || 0;
    switch (this.ch) {
      case 0: { // panorâmica da orla, travelling lateral suave olhando para a cidade
        const z = -60 + Math.sin(t * 0.05) * 160;
        return [560 + Math.sin(t * 0.07) * 25, 95 + Math.sin(t * 0.09) * 8, z, 120, 10, z * 0.6];
      }
      case 1: { // órbita em volta das 8 Torres
        const a = t * 0.06 + 0.8, r = 330;
        return [TOWERS_C.x + Math.sin(a) * r, 150 + Math.sin(t * 0.1) * 25, TOWERS_C.z + Math.cos(a) * r, TOWERS_C.x, 170, TOWERS_C.z];
      }
      case 2: { // acompanha um carro do trânsito (ou o jogador)
        const f = this._trafficTarget();
        const h = f.h || 0;
        return [f.x - Math.sin(h) * 11 + Math.cos(h) * 4, (f.y || 0) + 5.5, f.z - Math.cos(h) * 11 - Math.sin(h) * 4, f.x + Math.sin(h) * 6, (f.y || 0) + 1.5, f.z + Math.cos(h) * 6];
      }
      case 3: { // praia, mar e barcos: câmera baixa sobre o mar olhando para a orla
        const z = 120 + Math.sin(t * 0.045) * 200;
        return [640 + Math.cos(t * 0.06) * 30, 16 + Math.sin(t * 0.12) * 3, z, 330, 6, z - 60];
      }
      case 4: { // sobrevoo alto girando em volta do jogador
        const a = t * 0.08;
        return [px + Math.sin(a) * 190, 230, pz + Math.cos(a) * 190, px, py, pz];
      }
      default: { // órbita perto do jogador / veículo
        const a = t * 0.22 + (G.camYaw || 0) + Math.PI;
        const v = p.vehicle, d = v ? 10 : 6.5;
        return [px + Math.sin(a) * d, py + (v ? 3.6 : 2.8), pz + Math.cos(a) * d, px, py + 1.4, pz];
      }
    }
  }

  _trafficTarget() {
    const G = this.G;
    const list = (G.traffic && G.traffic.cars) || G.vehicles || [];
    let f = this._follow;
    if (f && (f.active === false || f.root && f.root.visible === false)) f = null;
    if (!f) {
      const p = G.player || { x: 0, z: 0 };
      let bd = 1e9;
      for (const v of list) { if (!v || v === p.vehicle || v.active === false || (v.root && v.root.visible === false)) continue; const d = Math.hypot(v.x - p.x, v.z - p.z); if (d < bd) { bd = d; f = v; } }
      this._follow = f;
    }
    if (!f) { const p = G.player; f = { x: p.x, y: p.y, z: p.z, h: p.vehicle ? p.vehicle.h : p.h }; }
    return f;
  }

  _applyCam(dt, snap) {
    const G = this.G;
    const tg = this._target();
    const k = snap ? 0.12 : Math.min(1, dt * 1.8);
    if (!this._cur) this._cur = tg.slice();
    for (let i = 0; i < 6; i++) this._cur[i] = lerp(this._cur[i], tg[i], this._first ? 1 : k);
    this._first = false;
    G.camOverride = this._cur.slice();
  }

  update(dt) {
    // adiciona o app se o celular foi redesenhado por outro caminho
    if (!this.on) {
      const apps = document.querySelector('#phBody .apps');
      if (apps && !apps.querySelector('[data-p="tv545"]') && this.G.ui) { try { this.G.ui.phoneHome(); } catch (e) { } }
      return;
    }
    dt = Math.max(0, Math.min(0.1, dt || 0));
    this.t += dt;
    if (this.auto) { this.autoT += dt; if (this.autoT >= AUTO_SECS) { this.autoT = 0; this.setChannel(this.ch + 1, true); } }
    this._applyCam(dt, false);
    this._refreshSong();
  }

  cam(camera) {
    if (!this.on || !this._cur) return false;
    const c = this._cur;
    camera.position.set(c[0], c[1], c[2]);
    camera.lookAt(c[3], c[4], c[5]);
    return true;
  }

  inspect() {
    const G = this.G;
    return { on: this.on, ch: this.ch, channel: TV545_CHANNELS[this.ch], auto: this.auto, pausedMusic: this.pausedMusic, camOverride: G.camOverride ? G.camOverride.slice() : null, song: this._songInfo(), station: G.audio && G.audio.station, aguia: this._isAguia(), sunoPlaying: !!(G.audio && G.audio._sunoPlaying), muted: !!(G.audio && G.audio.muted) };
  }
}
