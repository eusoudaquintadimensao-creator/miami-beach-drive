// Áudio 100% gerado no navegador (WebAudio): rádio com músicas originais, motor, buzina, ambiente
import { rng } from './util.js';

export const STATIONS = [
  { id: 'neon', name: 'Neon 88 FM', tag: 'synthwave', bpm: 100 },
  { id: 'tropical', name: 'Onda Tropical 101', tag: 'tropical house', bpm: 114 },
  { id: 'lofi', name: 'Brisa Lo-Fi 93', tag: 'chill', bpm: 78 },
  { id: 'aguia-som', name: 'Águia Solar Som', tag: 'músicas do Suno', bpm: 0, kind: 'suno' },
  { id: 'off', name: 'Rádio desligado', tag: '', bpm: 0 },
];

// Catálogo público do app Águia Solar Som (https://aguia-solar-som.mestresolar.workers.dev/suno/).
// O app toca via iframe do Suno: o arquivo CDN não é um MP3/M4A padrão.
export const SUNO_CATALOG = 'https://aguia-solar-som.mestresolar.workers.dev/api/catalogo';
export const SUNO_SEED = [
  { id: 's1', title: 'Miami Beach Solara', uuid: 'cdbf33fa-b403-4424-8cbf-e2e8b5e71f55', url: 'https://suno.com/s/JlJHieS5JW5EEnlC', embed: 'https://suno.com/embed/cdbf33fa-b403-4424-8cbf-e2e8b5e71f55', duration: 124, artist: 'despertarvibracionaldaconscien' },
];
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);

export class AudioSys {
  constructor() {
    this.ok = false; this.station = 0; this.radioOn = false; this.vol = 0.8; this.muted = false;
    this.sunoTracks = SUNO_SEED.slice(); this.sunoIndex = 0; this.loadSunoCatalog();
  }
  // t423: pausa = silêncio total (suspende o AudioContext inteiro: motor, rádio, vozes, ambiente, música, loops e bipes)
  setHold(on) {
    this.hold = !!on;
    if (this.ok && this.ctx) {
      if (on && this.ctx.state === 'running') this.ctx.suspend();
      else if (!on && this.ctx.state === 'suspended') this.ctx.resume();
    }
    const st = STATIONS[this.station];
    if (st && st.kind === 'suno') { if (on) this.stopSuno(true); else if (!this.muted) this.playSuno(); }
  }
  loadSunoCatalog() {
    const map = (items) => (items || []).map((i) => ({
      id: i.id, title: i.title, uuid: i.uuid, url: i.url,
      embed: i.embed || (i.uuid ? 'https://suno.com/embed/' + i.uuid : ''),
      duration: i.duration || 0, artist: i.artist || '', audio: i.audio || i.mp3 || '',
    })).filter((i) => i.uuid || i.audio);
    return fetch(SUNO_CATALOG, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw 0; return r.json(); }).then((j) => {
      const items = map(j.items);
      if (items.length) {
        this.sunoTracks = items;
        if (this.sunoIndex >= items.length) this.sunoIndex = 0;
        if (STATIONS[this.station] && STATIONS[this.station].kind === 'suno') this.onChange && this.onChange(this.stationInfo());
      }
    }).catch(() => {});
  }
  stationInfo() {
    const st = STATIONS[this.station];
    if (st && st.kind === 'suno') {
      const list = this.sunoTracks, i = ((this.sunoIndex || 0) + list.length) % (list.length || 1);
      const tr = list[i];
      const tag = tr ? (tr.title + (list.length ? ' · ' + (i + 1) + '/' + list.length : '')) : st.tag;
      return { ...st, tag, track: tr, sunoIndex: i };
    }
    return st;
  }
  stopSuno(keepIndex) {
    clearTimeout(this._sunoTimer); this._sunoTimer = 0;
    if (this._sunoAudio) { try { this._sunoAudio.pause(); this._sunoAudio.removeAttribute('src'); this._sunoAudio.load(); } catch (e) {} }
    const box = document.getElementById('sunoRadio');
    if (box) {
      const f = box.querySelector('iframe');
      if (f) f.src = 'about:blank';
      box.hidden = true;
    }
    if (!keepIndex) this._sunoPlaying = false;
  }
  playSunoAt(i) {
    const n = this.sunoTracks.length; if (!n) return this.stationInfo();
    this.sunoIndex = ((i % n) + n) % n;
    return this.playSuno();
  }
  nextSuno() { return this.playSunoAt((this.sunoIndex || 0) + 1); }
  prevSuno() { return this.playSunoAt((this.sunoIndex || 0) - 1); }
  playSuno() {
    const list = this.sunoTracks, n = list.length;
    if (!n || this.hold || this.muted) { this.stopSuno(true); return this.stationInfo(); }
    this.sunoIndex = ((this.sunoIndex || 0) + n) % n;
    const tr = list[this.sunoIndex];
    this.stopSuno(true);
    this._sunoPlaying = true;
    const startEmbed = () => this._playSunoEmbed(tr);
    if (tr.audio) {
      const a = this._sunoAudio || (this._sunoAudio = new Audio());
      a.crossOrigin = 'anonymous'; a.preload = 'auto'; a.loop = false;
      a.muted = !!this.muted; a.volume = this.muted ? 0 : this.vol;
      a.onended = () => { if (this._sunoPlaying) this.nextSuno(); };
      a.onerror = startEmbed;
      a.src = tr.audio;
      const p = a.play();
      if (p && p.catch) p.catch(startEmbed);
    } else startEmbed();
    const info = this.stationInfo();
    this.onChange && this.onChange(info);
    return info;
  }
  // t531: botão ✕ no canto superior direito do player do Suno — pausa a música e esconde o player da tela
  _sunoBoxUI(box) {
    if (box.querySelector('#sunoClose')) return;
    const bar = document.createElement('div'); bar.className = 'sunoTop';
    const t = document.createElement('span'); t.className = 'sunoTopT'; t.id = 'sunoTopT';
    const x = document.createElement('button'); x.type = 'button'; x.id = 'sunoClose'; x.textContent = '✕';
    x.title = 'Pausar e fechar a música'; x.setAttribute('aria-label', 'Pausar e fechar a música do Suno');
    const stop = (e) => { e.stopPropagation(); };
    for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown']) x.addEventListener(ev, stop);
    x.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); this.closeSuno(); });
    bar.appendChild(t); bar.appendChild(x); box.insertBefore(bar, box.firstChild);
  }
  closeSuno() {
    this.stopSuno();
    const st = STATIONS[this.station];
    if (st && st.kind === 'suno') { this.radioOn = false; if (this.ok && this.music) this.music.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05); }
    this.onSunoClose && this.onSunoClose();
  }
  _playSunoEmbed(tr) {
    if (!tr || !tr.uuid) return;
    let box = document.getElementById('sunoRadio');
    if (!box) {
      box = document.createElement('div');
      box.id = 'sunoRadio';
      box.innerHTML = '<iframe title="Águia Solar Som" allow="autoplay; encrypted-media; clipboard-write" referrerpolicy="strict-origin-when-cross-origin"></iframe>';
      document.body.appendChild(box);
    }
    this._sunoBoxUI(box);
    { const t = box.querySelector('#sunoTopT'); if (t) t.textContent = '🎵 ' + (tr.title || 'Águia Solar Som'); }
    box.hidden = false;
    const f = box.querySelector('iframe');
    f.src = tr.embed || ('https://suno.com/embed/' + tr.uuid);
    clearTimeout(this._sunoTimer);
    // O iframe do Suno não avisa o fim da faixa; avançamos pela duração conhecida, como no app Águia Solar Som.
    if (tr.duration && this.sunoTracks.length) this._sunoTimer = setTimeout(() => { if (this._sunoPlaying) this.nextSuno(); }, (tr.duration + 1.2) * 1000);
  }
  init() {
    if (this.ok) { if (this.ctx.state === 'suspended' && !this.hold) this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC(); this.ok = true;
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : this.vol; this.master.connect(c.destination);
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.connect(this.master);
    this.bus = comp;
    this.music = c.createGain(); this.music.gain.value = 0; this.music.connect(comp);
    this.musicLP = c.createBiquadFilter(); this.musicLP.type = 'lowpass'; this.musicLP.frequency.value = 18000; this.musicLP.connect(this.music);
    // reverb
    const len = c.sampleRate * 2.2, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.35; this.rev.connect(rg); rg.connect(this.musicLP);
    this.dry = c.createGain(); this.dry.connect(this.musicLP);
    // ruído
    const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; this.noiseBuf = nb;
    // motor
    this.eng = c.createOscillator(); this.eng.type = 'sawtooth'; this.eng2 = c.createOscillator(); this.eng2.type = 'square';
    this.engF = c.createBiquadFilter(); this.engF.type = 'lowpass'; this.engF.frequency.value = 600; this.engG = c.createGain(); this.engG.gain.value = 0;
    this.eng.connect(this.engF); this.eng2.connect(this.engF); this.engF.connect(this.engG); this.engG.connect(comp); this.eng.start(); this.eng2.start();
    // ambiente: mar, vento/cidade, chuva
    const mk = (type, f, q) => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(comp); s.start(); return { g, fl }; };
    this.sea = mk('lowpass', 500, 0.5); this.city = mk('bandpass', 900, 0.4); this.rainA = mk('highpass', 2500, 0.3); this.skid = mk('bandpass', 1800, 6); this.boostN = mk('bandpass', 700, 0.9); this.chat = mk('bandpass', 1050, 1.4);
    this.nextT = 0; this.step = 0; this.bar = 0; this.seed = 1;
    this.setStation(this.station, true);
  }
  // fluxo de áudio para a gravação (mesmo som que sai no alto-falante)
  recordStream() {
    if (!this.ok || !this.ctx.createMediaStreamDestination) return null;
    if (!this.recDest) this.recDest = this.ctx.createMediaStreamDestination();
    try { this.master.connect(this.recDest); } catch (e) { }
    return this.recDest.stream;
  }
  stopRecordStream() { if (this.recDest) { try { this.master.disconnect(this.recDest); } catch (e) { } } }
  duck(d) { if (this.ok) this.duckUntil = this.ctx.currentTime + d; } // abaixa o rádio enquanto alguém fala
  setMuted(m) {
    this.muted = m;
    if (this.ok) this.master.gain.setTargetAtTime(m ? 0 : this.vol, this.ctx.currentTime, 0.05);
    if (this._sunoAudio) this._sunoAudio.muted = !!m;
    const st = STATIONS[this.station];
    if (st && st.kind === 'suno') { if (m) this.stopSuno(true); else if (!this.hold) this.playSuno(); }
  }
  setStation(i, silent) {
    const prev = STATIONS[this.station];
    this.station = (i + STATIONS.length) % STATIONS.length; this.step = 0; this.bar = 0; this.seed = Math.floor(Math.random() * 1e6);
    if (this.ok) this.nextT = this.ctx.currentTime + 0.1;
    this.makeSong();
    const st = STATIONS[this.station];
    if (prev && prev.kind === 'suno' && (!st || st.kind !== 'suno')) this.stopSuno();
    if (st && st.kind === 'suno') this.playSuno();
    return this.stationInfo();
  }
  makeSong() {
    const r = rng(this.seed); const st = STATIONS[this.station];
    const roots = { neon: [57, 53, 48, 55], tropical: [60, 57, 53, 55], lofi: [62, 59, 55, 57] }[st.id] || [57, 53, 48, 55];
    const prog = []; const pool = st.id === 'neon' ? [[0, 1, 2, 3], [0, 3, 1, 2], [0, 2, 3, 1]] : st.id === 'tropical' ? [[0, 1, 2, 3], [1, 0, 3, 2]] : [[0, 1, 2, 3], [0, 3, 2, 1]];
    const order = pool[Math.floor(r() * pool.length)]; for (const k of order) prog.push(roots[k] + (r() < 0.2 ? 2 : 0) * 0);
    const scale = [0, 3, 5, 7, 10, 12, 15];
    const mel = []; for (let i = 0; i < 32; i++) mel.push(r() < (st.id === 'lofi' ? 0.35 : 0.5) ? scale[Math.floor(r() * scale.length)] : null);
    this.song = { prog, mel, minor: true };
  }
  tone(t, f, d, type, g, dest, a = 0.005, rel = 0.1, det = 0) {
    const c = this.ctx; const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det;
    const v = c.createGain(); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.setTargetAtTime(0, t + d, rel);
    o.connect(v); v.connect(dest || this.dry); o.start(t); o.stop(t + d + rel * 6); return v;
  }
  noise(t, d, g, type, f, dest) {
    const c = this.ctx; const s = c.createBufferSource(); s.buffer = this.noiseBuf; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f;
    const v = c.createGain(); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.001, t + d); s.connect(fl); fl.connect(v); v.connect(dest || this.dry); s.start(t, Math.random()); s.stop(t + d + 0.05);
  }
  kick(t, g = 0.9) { const c = this.ctx; const o = c.createOscillator(); const v = c.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.001, t + 0.35); o.connect(v); v.connect(this.dry); o.start(t); o.stop(t + 0.4); }
  schedule() {
    const c = this.ctx; const st = STATIONS[this.venueSt ?? this.station]; if (!st.bpm) return;
    const s16 = 60 / st.bpm / 4;
    while (this.nextT < c.currentTime + 0.2) {
      const t = this.nextT, i = this.step % 16, bar = Math.floor(this.step / 16), S = this.song;
      const root = S.prog[bar % 4]; const chord = [root, root + 3, root + 7, root + 10];
      if (st.id === 'neon') {
        if (i % 4 === 0) this.kick(t);
        if (i === 4 || i === 12) { this.noise(t, 0.25, 0.5, 'bandpass', 1800, this.rev); this.noise(t, 0.12, 0.35, 'highpass', 1200); }
        if (i % 2 === 0) this.noise(t, 0.04, 0.12, 'highpass', 8000);
        this.tone(t, NOTE(root - 24 + (i % 2 ? 12 : 0)), s16 * 0.8, 'sawtooth', 0.12, this.dry, 0.003, 0.03);
        if (i === 0) for (const n of chord) { this.tone(t, NOTE(n), s16 * 15, 'sawtooth', 0.025, this.rev, 0.4, 0.3, -8); this.tone(t, NOTE(n), s16 * 15, 'sawtooth', 0.025, this.dry, 0.4, 0.3, 8); }
        if (i % 2 === 0) this.tone(t, NOTE(chord[(i / 2) % 4] + 12), s16 * 0.9, 'square', 0.03, this.rev, 0.002, 0.05);
        const m = S.mel[(bar % 2) * 16 + i]; if (bar % 4 >= 2 && m !== null && i % 2 === 0) this.tone(t, NOTE(root + 12 + m), s16 * 1.8, 'triangle', 0.08, this.rev, 0.01, 0.12);
      } else if (st.id === 'tropical') {
        if (i % 4 === 0) this.kick(t, 0.8);
        if (i % 4 === 2) this.noise(t, 0.06, 0.25, 'highpass', 6000);
        if (i === 4 || i === 12) this.noise(t, 0.12, 0.3, 'bandpass', 2500, this.rev);
        if ([3, 6, 11, 14].includes(i)) this.tone(t, NOTE(root + 7 + 12), 0.08, 'sine', 0.12, this.dry, 0.001, 0.06);
        if ([0, 3, 6, 10, 12].includes(i)) this.tone(t, NOTE(root - 12), s16 * 1.5, 'sine', 0.25, this.dry, 0.004, 0.06);
        if (i % 4 === 2) for (const n of chord.slice(0, 3)) this.tone(t, NOTE(n + 12), 0.12, 'triangle', 0.05, this.rev, 0.002, 0.08);
        const m = S.mel[(bar % 2) * 16 + i]; if (m !== null && bar % 4 !== 3) this.tone(t, NOTE(root + 24 + m), 0.14, 'sine', 0.07, this.rev, 0.001, 0.1);
      } else {
        if (i === 0 || i === 7 || i === 10) this.kick(t, 0.6);
        if (i === 4 || i === 12) this.noise(t, 0.18, 0.22, 'bandpass', 1500, this.rev);
        if (i % 2 === 0) this.noise(t, 0.03, 0.06 + (i % 4 ? 0 : 0.03), 'highpass', 7000);
        if (i === 0 || i === 8) for (const n of chord) { this.tone(t + Math.random() * 0.02, NOTE(n), s16 * 7, 'sine', 0.05, this.rev, 0.02, 0.4); this.tone(t, NOTE(n + 12), s16 * 7, 'triangle', 0.012, this.dry, 0.02, 0.4); }
        if (i === 0) this.tone(t, NOTE(root - 24), s16 * 8, 'sine', 0.22, this.dry, 0.01, 0.2);
        const m = S.mel[(bar % 2) * 16 + i]; if (m !== null && i % 2 === 0) this.tone(t, NOTE(root + 12 + m), s16 * 2, 'sine', 0.05, this.rev, 0.01, 0.25);
        if (i === 0) this.noise(t, s16 * 16, 0.015, 'bandpass', 3000);
      }
      this.nextT += s16; this.step++;
      if (this.step % (16 * 16) === 0) { this.seed++; this.makeSong(); }
    }
  }
  update(dt, st) {
    if (!this.ok) return; const c = this.ctx, t = c.currentTime;
    // a pé perto de um bar/restaurante/balada aberto: a música da casa toca abafada (some com a distância)
    const ven = !st.inVehicle && st.venue ? st.venue : null; const vk = ven ? Math.max(0, Math.min(1, 1 - ven.d / 40)) : 0;
    const vst = ven ? (ven.kind === 'balada' || ven.kind === 'bar' ? 0 : ven.kind === 'cafe' || ven.kind === 'sorveteria' || ven.kind === 'academia' ? 2 : 1) : null;
    if (vst !== (this.venueSt ?? null) && !st.inVehicle) this.venueSt = vst; if (st.inVehicle) this.venueSt = null;
    const want = (st.inVehicle && STATIONS[this.station].bpm > 0) || vk > 0.02;
    this.music.gain.setTargetAtTime(st.inVehicle ? (want ? (t < (this.duckUntil || 0) ? 0.2 : 0.55) : 0) : vk * (ven && ven.kind === 'balada' ? 0.42 : 0.26), t, 0.3); this.musicLP.frequency.setTargetAtTime(st.inVehicle ? 16000 : 600 + vk * 1600, t, 0.2);
    this.chat.g.gain.setTargetAtTime(Math.max(0, Math.min(1, st.chatter || 0)) * (0.02 + 0.012 * Math.sin(t * 2.3) * Math.sin(t * 0.7)), t, 0.3);
    if (want) this.schedule(); else this.nextT = t + 0.1;
    // motor
    const e = st.engine; const base = { sport: 52, classic: 38, suv: 40, sedan: 44, taxi: 44, moto: 60, boat: 34 }[e?.type] || 44;
    // rotor do helicóptero (o seu ou um que passa perto)
    const rv = Math.max(e && e.type === 'heli' ? e.rpm : 0, st.heliFar || 0);
    if (rv > 0.01 && !this.rotor) {
      const src = c.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
      const am = c.createGain(); am.gain.value = 0.5; const lfo = c.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 6; const la = c.createGain(); la.gain.value = 0.5; lfo.connect(la); la.connect(am.gain);
      const g = c.createGain(); g.gain.value = 0; src.connect(lp); lp.connect(am); am.connect(g); g.connect(this.bus); src.start(); lfo.start(); this.rotor = { g, lfo, lp };
    }
    if (this.rotor) { const own = e && e.type === 'heli'; this.rotor.g.gain.setTargetAtTime(own ? 0.05 + e.rpm * 0.22 : rv * 0.12, t, 0.2); this.rotor.lfo.frequency.setTargetAtTime(own ? 2 + e.rpm * 9 : 10, t, 0.3); this.rotor.lp.frequency.setTargetAtTime(own ? 180 + e.rpm * 200 + e.thr * 120 : 300, t, 0.2); }
    if (e && e.type === 'heli') { const f = 140 + e.rpm * 260; this.eng.frequency.setTargetAtTime(f, t, 0.3); this.eng2.frequency.setTargetAtTime(f * 0.5, t, 0.3); this.engF.frequency.setTargetAtTime(900 + e.rpm * 900, t, 0.2); this.engG.gain.setTargetAtTime(e.rpm * 0.025, t, 0.2); }
    else if (e) { const gear = (e.rpm * 5) % 1; const f = base + e.rpm * 90 + gear * 40; this.eng.frequency.setTargetAtTime(f, t, 0.05); this.eng2.frequency.setTargetAtTime(f * 0.5, t, 0.05); this.engF.frequency.setTargetAtTime(300 + e.rpm * 1400 + e.thr * 400, t, 0.05); this.engG.gain.setTargetAtTime(0.035 + e.rpm * 0.05 + e.thr * 0.03, t, 0.08); }
    else this.engG.gain.setTargetAtTime(0, t, 0.15);
    this.skid.g.gain.setTargetAtTime(st.skid ? Math.min(0.12, st.skid * 0.012) : 0, t, 0.05);
    this.boostN.g.gain.setTargetAtTime(st.boost ? 0.16 : 0, t, st.boost ? 0.04 : 0.25); if (st.boost) this.boostN.fl.frequency.setTargetAtTime(500 + Math.random() * 500, t, 0.05);
    this.sea.g.gain.setTargetAtTime(st.sea * (0.12 + 0.06 * Math.sin(t * 0.4)), t, 0.5);
    this.city.g.gain.setTargetAtTime(st.city * 0.025, t, 0.5); this.rainA.g.gain.setTargetAtTime(st.rain * 0.09, t, 0.5);
  }
  nitro() { if (!this.ok) return; const t = this.ctx.currentTime; this.noise(t, 0.5, 0.3 + Math.random() * 0.1, 'bandpass', 1200 + Math.random() * 400, this.bus); this.tone(t, 80 + Math.random() * 25, 0.4, 'sawtooth', 0.05, this.bus, 0.01, 0.2); }
  horn() { if (!this.ok) return; const t = this.ctx.currentTime, d = (Math.random() - 0.5) * 28, g = 0.85 + Math.random() * 0.3; this.tone(t, 370 + d, 0.35, 'square', 0.06 * g, this.bus, 0.01, 0.05); this.tone(t, 466 + d, 0.35, 'square', 0.05 * g, this.bus, 0.01, 0.05); }
  far_horn(vol = 0.3) { if (!this.ok) return; const t = this.ctx.currentTime, d = (Math.random() - 0.5) * 24; this.tone(t, 330 + d, 0.25, 'square', 0.03 * vol, this.bus, 0.01, 0.05); this.tone(t + 0.28 + Math.random() * 0.06, 330 + d * 0.5, 0.25, 'square', 0.03 * vol, this.bus, 0.01, 0.05); }
  // gaivotas: dois "quiá" curtos descendo de tom
  gull() { if (!this.ok || this._gullT > this.ctx.currentTime) return; const c = this.ctx, t = c.currentTime; this._gullT = t + 1.2;
    for (let k = 0; k < 2 + (Math.random() < 0.5 ? 1 : 0); k++) { const t0 = t + k * 0.22, o = c.createOscillator(), g = c.createGain(), f = 1500 + Math.random() * 400; o.type = 'triangle'; o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(f * 0.55, t0 + 0.17); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.035, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.19); o.connect(g); g.connect(this.bus); o.start(t0); o.stop(t0 + 0.21); } }
  // t418/t419: sons sintetizados — madeira estalando, metal tombando, spray da cabine de pintura
  crack(v = 10) { if (!this.ok) return; const t = this.ctx.currentTime, g = Math.min(0.55, 0.15 + v * 0.025); for (let k = 0; k < 6; k++) { const tt = t + k * (0.018 + Math.random() * 0.03); this.noise(tt, 0.03 + Math.random() * 0.03, g * (1 - k * 0.12), 'bandpass', 1200 + Math.random() * 2400, this.bus); } this.noise(t, 0.18, g * 0.7, 'lowpass', 300, this.bus); this.tone(t, 140, 0.12, 'triangle', g * 0.25, this.bus, 0.002, 0.08); }
  clang(v = 10) { if (!this.ok) return; const t = this.ctx.currentTime, g = Math.min(0.4, 0.1 + v * 0.02); for (const [f, k] of [[420, 1], [1130, 0.6], [1870, 0.4], [2650, 0.25]]) this.tone(t, f * (0.95 + Math.random() * 0.1), 0.6, 'triangle', g * k, this.bus, 0.002, 0.5); this.noise(t, 0.12, g, 'highpass', 2000, this.bus); this.noise(t + 0.35, 0.2, g * 0.6, 'lowpass', 500, this.bus); }
  // t476: carro batendo em poste de metal (procedural, sem arquivo): 1) pancada grave da carroceria, 2) lataria amassando, 3) tubo de aço vibrando
  // (modos de flexão de um tubo oco: razões ~1 : 2,76 : 5,40 : 8,93, decaimento mais longo no grave), 4) caquinhos de vidro/plástico do farol e da luminária,
  // 5) o poste caindo no chão depois. Tudo proporcional à velocidade (m/s). kind: 'poste' | 'sinal' (sinaleira tem mais plástico/vidro).
  poleHit(spd = 10, kind = 'poste', fall = true) {
    if (!this.ok) return; const c = this.ctx, t = c.currentTime + 0.005, out = this.bus, R = Math.random;
    const k = Math.max(0.15, Math.min(1, spd / 18)); const env = (g, t0, a, d, node) => { node.gain.value = 0.0001; node.gain.setValueAtTime(0.0001, t0); node.gain.exponentialRampToValueAtTime(Math.max(0.0002, g), t0 + a); node.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d); };
    const nz = (t0, d, g, type, f, q = 1, sweepTo) => { const s = c.createBufferSource(); s.buffer = this.noiseBuf; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t0); if (sweepTo) fl.frequency.exponentialRampToValueAtTime(sweepTo, t0 + d); fl.Q.value = q; const v = c.createGain(); env(g, t0, 0.003, d, v); s.connect(fl); fl.connect(v); v.connect(out); s.start(t0, R() * 1.5); s.stop(t0 + d + 0.1); };
    const osc = (t0, f, d, g, type = 'sine', fTo) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t0); if (fTo) o.frequency.exponentialRampToValueAtTime(fTo, t0 + d); const v = c.createGain(); env(g, t0, 0.002, d, v); o.connect(v); v.connect(out); o.start(t0); o.stop(t0 + d + 0.1); };
    // 1) pancada: corpo grave que cai de tom + sopro grave
    osc(t, 95 + R() * 15, 0.28, 0.55 * k, 'sine', 38); nz(t, 0.22, 0.5 * k, 'lowpass', 420, 0.7, 120);
    // 2) lataria amassando: rajadas curtas de ruído médio (chapa dobrando)
    for (let i = 0; i < 4 + Math.round(k * 4); i++) { const tt = t + 0.004 + i * (0.012 + R() * 0.02); nz(tt, 0.05 + R() * 0.05, (0.32 - i * 0.025) * k, 'bandpass', 700 + R() * 1500, 1.4); }
    // 3) tubo de aço vibrando (não é sino: parciais inarmônicas, abafadas por um passa-baixa)
    const f0 = (kind === 'sinal' ? 260 : 190) * (0.92 + R() * 0.16); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.connect(out);
    [[1, 0.9, 0.16], [2.76, 0.55, 0.12], [5.4, 0.3, 0.08], [8.93, 0.18, 0.05]].forEach(([r, d, g]) => { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f0 * r; o.detune.value = (R() - 0.5) * 18; const v = c.createGain(); env(g * k, t + 0.004, 0.003, d * (0.6 + k * 0.6), v); o.connect(v); v.connect(lp); o.start(t); o.stop(t + d * 1.3 + 0.2); });
    // 4) caquinhos: vidro (agudo, brilhante) e plástico (clique seco) caindo e quicando
    const nGlass = Math.round((kind === 'sinal' ? 10 : 6) * (0.4 + k)); for (let i = 0; i < nGlass; i++) { const tt = t + 0.06 + R() * 0.55 + (i > nGlass / 2 ? 0.25 : 0); nz(tt, 0.02 + R() * 0.03, (0.12 + R() * 0.08) * k, 'bandpass', 3500 + R() * 4500, 6); }
    for (let i = 0; i < 4; i++) nz(t + 0.08 + R() * 0.5, 0.015, 0.1 * k, 'highpass', 1800 + R() * 900, 0.8);
    // 5) o poste tomba e bate no chão (pancada metálica grave e curta), só quando ele cai mesmo
    if (fall && spd > 4) { const tf = t + 0.7 + R() * 0.35 + (1 - k) * 0.3; osc(tf, 70, 0.22, 0.35 * k, 'sine', 40); nz(tf, 0.18, 0.3 * k, 'lowpass', 600, 0.8); [[1.0, 0.25], [2.76, 0.12]].forEach(([r, g]) => osc(tf + 0.003, f0 * 0.85 * r, 0.35, g * k * 0.5)); }
  }
  // t439: cadeira/mesa de café de alumínio: pancada + vários tinidos curtos espalhados (caindo e quicando no chão)
  clatter(v = 10, kind = 'cadeira') { if (!this.ok) return; const t = this.ctx.currentTime, g = Math.min(0.32, 0.08 + v * 0.016), big = kind === 'mesa';
    this.noise(t, 0.09, g * 1.2, 'lowpass', big ? 700 : 1100, this.bus);
    const hits = big ? 4 : 5; for (let k = 0; k < hits; k++) { const tk = t + 0.03 + k * (0.07 + Math.random() * 0.09), gk = g * (1 - k / (hits + 1)); const f0 = (big ? 620 : 900) * (0.85 + Math.random() * 0.35);
      for (const [m, a] of [[1, 1], [2.76, 0.45], [5.4, 0.2]]) this.tone(tk, f0 * m, 0.18, 'triangle', gk * a * 0.6, this.bus, 0.001, 0.16); this.noise(tk, 0.03, gk * 0.7, 'highpass', 2500, this.bus); }
    this.noise(t + 0.02, 0.35, g * 0.35, 'bandpass', 1800, this.bus); }
  splash(v = 4) { if (!this.ok) return; const t = this.ctx.currentTime, g = Math.min(0.4, 0.08 + v * 0.02); this.noise(t, 0.35, g, 'lowpass', 900, this.bus); this.noise(t + 0.03, 0.25, g * 0.6, 'bandpass', 2600, this.bus); }
  water(g = 0.1) { if (!this.ok) return; const t = this.ctx.currentTime; this.noise(t, 0.4, g, 'bandpass', 1400 + Math.random() * 900, this.bus); }
  spray(d = 1) { if (!this.ok) return; const t = this.ctx.currentTime; this.noise(t, d, 0.12, 'bandpass', 5200, this.bus); }
  thud(v) { if (!this.ok) return; const t = this.ctx.currentTime; this.noise(t, 0.25, Math.min(0.6, v * 0.04), 'lowpass', 400, this.bus); }
  chime(kind = 'coin') {
    if (!this.ok) return; const t = this.ctx.currentTime;
    const seq = kind === 'win' ? [72, 76, 79, 84, 88] : kind === 'start' ? [67, 72, 76] : kind === 'photo' ? [96] : kind === 'fail' ? [64, 60, 55] : [84, 91];
    // variação de pitch/volume (audio-design): o mesmo sino nunca sai idêntico duas vezes
    seq.forEach((n, i) => this.tone(t + i * 0.09, NOTE(n) * (0.985 + Math.random() * 0.03), 0.12, kind === 'photo' ? 'square' : 'triangle', 0.1 + Math.random() * 0.05, this.bus, 0.002, 0.1));
    if (kind === 'photo') this.noise(t, 0.08, 0.3, 'highpass', 3000, this.bus);
  }
  thunder() { if (!this.ok) return; const t = this.ctx.currentTime + 0.6 + Math.random(); this.noise(t, 2.5, 0.5, 'lowpass', 160, this.bus); }
}
