// Interface: HUD, minimapa, mapa grande, celular, foto, avisos
import { drawMap, BOUNDS, MAPSCALE, LANDMARKS, SPAWNS, districtName, roadAt } from './world.js';
import { STATIONS } from './audio.js';
import { RACES } from './missions.js';

const $ = (id) => document.getElementById(id);
const ROTA_URL = new URL('../aviao/index.html', import.meta.url).href; // t501: cópia própria do Solara Rota 5D (jogo de avião do app Lourdes) dentro do Solara Bay — não depende do site da Lourdes
const AGUIA_ENGLISH_URL = 'https://eusoudaquintadimensao-creator.github.io/aguia-primordial-english/#topo';
const FEED = [
  ['@sol.da.manha', 'O pôr do sol do Píer da Praia hoje 🌅🔥', '2 min'], ['@neon.lover', 'Ocean Drive de noite é outro planeta 💜💙', '8 min'],
  ['@praia_e_paz', 'Alguém viu o golfinho perto da marina?? 🐬', '15 min'], ['@lucas.surf', 'Mar com ondinhas boas pra iniciante hoje 🏄', '21 min'],
  ['@ana.viaja', 'Roda-gigante da Baía: vale cada minuto 🎡', '34 min'], ['@mari.fotos', 'Dica: a Torre Aurora fica linda refletida na baía 📸', '1 h'],
  ['@rafa_rolê', 'Fui nos Glades e vi garças lindas 🪶', '2 h'], ['@vibe_tropical', 'Chuva de verão em Solara: 15 min e passa ☔', '3 h'],
];
export class UI {
  constructor(G) {
    this.G = G; this.map = drawMap(); this.toasts = []; this.areaT = 0; this.lastArea = '';
    try { uxInstallMod(); uxInstallCards(); } catch (e) { }
    this.mini = $('mini'); this.mctx = this.mini.getContext('2d');
    this.bm = $('bm'); this.bctx = this.bm.getContext('2d');
    this.waypoint = null;
    $('bmX').onclick = () => this.closeMap();
    // mapa completo: arrastar = mover, pinça/roda/botões = zoom, toque rápido = marcar destino
    this.bv = { s: 1, ox: 0, oy: 0 };
    const bpts = new Map(); let bmov = 0, bpin = 0;
    const cpx = (e) => { const r = this.bm.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * this.bm.width, (e.clientY - r.top) / r.height * this.bm.height, this.bm.width / r.width]; };
    this.bm.addEventListener('pointerdown', (e) => { try { this.bm.setPointerCapture(e.pointerId); } catch (_) { } bpts.set(e.pointerId, [e.clientX, e.clientY]); bmov = 0; if (bpts.size === 2) { const [a, b] = [...bpts.values()]; bpin = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
    this.bm.addEventListener('pointermove', (e) => {
      if (!bpts.has(e.pointerId)) return; const o = bpts.get(e.pointerId); const dx = e.clientX - o[0], dy = e.clientY - o[1]; bpts.set(e.pointerId, [e.clientX, e.clientY]); const k = cpx(e)[2];
      if (bpts.size === 1) { bmov += Math.abs(dx) + Math.abs(dy); if (bmov > 8 && this.bv.s > 1) { this.bv.ox -= dx * k / this.bv.s; this.bv.oy -= dy * k / this.bv.s; this.clampBig(); this.drawBig(); } }
      else if (bpts.size === 2) { const [a, b] = [...bpts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (bpin > 0) { const r = this.bm.getBoundingClientRect(); this.zoomBig(d / bpin, ((a[0] + b[0]) / 2 - r.left) * k, ((a[1] + b[1]) / 2 - r.top) * k); } bpin = d; bmov = 99; }
    });
    this.bm.addEventListener('pointerup', (e) => {
      if (!bpts.has(e.pointerId)) return; bpts.delete(e.pointerId); if (bpts.size < 2) bpin = 0; if (bmov > 8) return;
      const [px, py] = cpx(e); const mx = px / this.bv.s + this.bv.ox, my = py / this.bv.s + this.bv.oy; const x = mx / MAPSCALE + BOUNDS.x0, z = my / MAPSCALE + BOUNDS.z0;
      this.waypoint = [x, z]; if (!G.missions.active) G.setRoute([x, z]); this.drawBig(); this.toast('📍 Destino marcado no GPS · ' + districtName(x, z));
    });
    this.bm.addEventListener('pointercancel', (e) => { bpts.delete(e.pointerId); bpin = 0; });
    this.bm.addEventListener('wheel', (e) => { e.preventDefault(); const [px, py] = cpx(e); this.zoomBig(e.deltaY < 0 ? 1.25 : 0.8, px, py); }, { passive: false });
    document.querySelectorAll('#bmBtns button').forEach(b => b.onclick = () => { const z = +b.dataset.z; if (z === 0) { this.centerBig(); this.drawBig(); } else this.zoomBig(z > 0 ? 1.5 : 1 / 1.5, this.bm.width / 2, this.bm.height / 2); });
    $('rotaClose').onclick = () => this.closeRota(); $('rotaTab').href = ROTA_URL + '?auto=aviao';
    $('phClose').onclick = () => this.closePhone(); $('phBack').onclick = () => this.phoneHome();
    $('phOk').onclick = () => { $('photo').hidden = true; G.paused = false; };
  }
  refreshMap() { this.map = drawMap(); } // redesenha depois que todos os sistemas registraram seus HOOKS.map
  resize() { const s = this.mini.getBoundingClientRect(); const d = Math.min(2, devicePixelRatio || 1); this.mini.width = Math.round(s.width * d); this.mini.height = Math.round(s.height * d); }
  toast(html, ms = 2000) {
    // t593: ~2 s, um aviso por vez (substitui o anterior), moderação de abertura/duplicadas/cooldown
    const explicit = uxExplicit();
    if (!uxAllow(html, explicit, true)) return;
    const box = $('toast'); if (!box) return;
    if (explicit) { for (const n of document.querySelectorAll('.solNote, #solaraHi')) if (!n.classList.contains('out')) { n.classList.add('out'); setTimeout(() => n.remove(), 300); } }
    clearTimeout(this._t593); clearTimeout(this._t593b);
    while (box.firstChild) box.removeChild(box.firstChild);
    const d = document.createElement('div'); d.innerHTML = html; box.appendChild(d);
    let dur = +ms; if (!isFinite(dur) || dur <= 0) dur = 2000; dur = Math.max(1700, Math.min(dur, 2000));
    UX593.DUR = dur; UX593.coolUntil = uxNow() + dur + UX593.COOL;
    this._t593 = setTimeout(() => { d.classList.add('uxOut'); this._t593b = setTimeout(() => { d.remove(); UX593.coolUntil = uxNow() + UX593.COOL; UX593.endedAt = uxNow(); }, 240); }, dur - 240);
  }
  big(text) { const b = $('big'); b.textContent = text; b.classList.add('on'); clearTimeout(this._bt); this._bt = setTimeout(() => b.classList.remove('on'), 1300); }
  setMission(title, text, left, elapsed) {
    const m = $('mis'); if (!title) { if (!m.hidden) m.hidden = true; return; }
    m.hidden = false; if (this._mt !== title) { $('misT').textContent = title; this._mt = title; }
    if (this._md !== text) { $('misD').innerHTML = text; this._md = text; }
    const t = $('misTime');
    if (left != null) { const s = Math.max(0, Math.ceil(left)); t.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; t.classList.toggle('low', s <= 10); }
    else if (elapsed != null) { t.textContent = elapsed.toFixed(1) + 's'; t.classList.remove('low'); }
    else t.textContent = '';
  }
  prompt(html) { const p = $('prompt'); if (!html) { p.hidden = true; this._ph = ''; return; } if (this._ph !== html) { p.innerHTML = html; this._ph = html; } p.hidden = false; }
  radio(st) { const r = $('radio'); r.innerHTML = `${st.name}<small>${st.tag || ''}</small>`; r.classList.add('on'); clearTimeout(this._rt); this._rt = setTimeout(() => r.classList.remove('on'), 2600); }
  phoneNote(user, text) { if (/^@solara/.test(user) && this.G.solaraNote) { this.G.solaraNote(text); return; } /* t437: recados da Solara = notificação com a foto dela */ const n = $('note'); $('noteU').textContent = user + ' · Vibez'; $('noteT').textContent = text; n.hidden = false; clearTimeout(this._nt); this._nt = setTimeout(() => n.hidden = true, 5200); this.G.audio.chime('coin'); this.G.feed.unshift([user, text, 'agora']); }
  bubbleText(who, text) { const s = $('say'); s.className = 'top'; s.textContent = `${who}: ${text}`; s.hidden = false; this._sayP = null; clearTimeout(this._st); this._st = setTimeout(() => s.hidden = true, 4200); }
  talkBubble(p, text) { if (this.G.voice) this.G.voice.say(text, p); const s = $('say'); s.className = 'talk'; s.textContent = text; s.hidden = false; this._sayP = p; clearTimeout(this._st); }
  hideBubble(p) { if (this._sayP === p || !p) { $('say').hidden = true; this._sayP = null; } }
  pedBubble(p, text) { if (this.G.talk && this.G.talk.cur) return; if (this.G.voice) { const pl = this.G.player; this.G.voice.say(text, p.kind === 'talker' ? p : { ref: p, per: p.per }, { dist: Math.hypot(p.x - pl.x, p.z - pl.z), vol: 0.9 }); } const s = $('say'); s.className = ''; s.textContent = text; s.hidden = false; this._sayP = p; clearTimeout(this._st); this._st = setTimeout(() => { s.hidden = true; this._sayP = null; }, 2600); }
  stats(money, fol) { $('money').textContent = '$' + money.toLocaleString('pt-BR'); $('fol').textContent = '♥ ' + fol.toLocaleString('pt-BR') + ' seguidores'; }
  frame(dt, cam) {
    const G = this.G; const pl = G.player; const E = G.env;
    const hh = Math.floor(E.hour), mm = Math.floor((E.hour % 1) * 60);
    const wx = E.weather === 'chuva' ? '🌧️' : E.weather === 'nublado' ? '⛅' : E.night > 0.5 ? '🌙' : '☀️';
    const ck = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} <span>${wx}</span>`; if (ck !== this._ck) { $('clock').innerHTML = ck; this._ck = ck; }
    const v = pl.vehicle; const sp = $('spd');
    const st = v ? `${Math.round(v.speed * 3.6)}<small>km/h</small>` : ''; if (st !== this._sp) { sp.innerHTML = st; this._sp = st; }
    // nome da área / rua (estilo jogo de mundo aberto)
    this.areaT -= dt; this._ar = (this._ar || 0) - dt;
    if (this._ar <= 0) { this._ar = 0.5; const dn = districtName(pl.x, pl.z); const rd = roadAt(pl.x, pl.z); const street = rd.d < rd.seg.w + 6 ? rd.seg.line.name : ''; const key = dn + '|' + street;
      if (key !== this.lastArea) { this.lastArea = key; $('area').innerHTML = `${dn}<small>${street}</small>`; $('area').classList.add('on'); this.areaT = 3.5; } }
    if (this.areaT <= 0) $('area').classList.remove('on');
    // balão do pedestre
    if (this._sayP && G.player.vehicle) { const s = $('say'); if (!s.classList.contains('top')) { s.classList.add('top'); s.style.left = ''; s.style.top = ''; s.style.display = ''; } } // dirigindo: falas na faixa do topo (t413)
    else if (this._sayP) { const p = this._sayP; const s0 = $('say'); if (s0.classList.contains('top') && s0.className !== 'talk') s0.classList.remove('top'); const vpos = G.tmpV.set(p.x, (p.kind === 'talker' ? p.rig.model.position.y + 2.1 : 2.25), p.z).project(cam); const s = $('say'); if (vpos.z > 1) s.style.display = 'none'; else { s.style.display = ''; s.style.left = ((vpos.x + 1) / 2 * innerWidth) + 'px'; s.style.top = ((1 - vpos.y) / 2 * innerHeight) + 'px'; this.bubbleAvoid(s); } }
    this.drawMini(cam);
  }
  blips(ctx, X, Z, scale, mini) {
    const G = this.G; const ms = G.missions;
    const dot = (x, z, col, r = 5, emoji) => { const px = X(x), pz = Z(z); if (emoji) { ctx.font = `${r * 2.4}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000a'; ctx.beginPath(); ctx.arc(px, pz, r * 1.5, 0, 7); ctx.fill(); ctx.fillText(emoji, px, pz + 1); return; } ctx.fillStyle = col; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(px, pz, r, 0, 7); ctx.fill(); ctx.stroke(); };
    if (!ms.active) for (const s of ms.starts) dot(s.x, s.z, s.col, mini ? 6 : 7, s.icon);
    for (const s of ms.shells) if (s.got) dot(s.x, s.z, '#5ff6ff', mini ? 2 : 3);
    if (ms.active && ms.active.type === 'foto') dot(ms.active.lm.x, ms.active.lm.z, '#ff4fb8', 7, '📷');
    else if (!mini) for (const l of LANDMARKS) dot(l.x, l.z, G.save.photos.includes(l.id) ? '#888' : '#ff4fb8', 4);
    if (ms.active && ms.active.tx != null) { dot(ms.active.tx, ms.active.tz, '#ffd23f', 7); if (ms.active.race) { const n = ms.active.race.pts[ms.active.k + 1]; if (n) dot(n[0], n[1], '#ffd23f88', 4); } }
    else if (this.waypoint) dot(this.waypoint[0], this.waypoint[1], '#c86bff', 6);
  }
  route(ctx, X, Z, w) {
    const rr = this.G.raceRoute;
    if (rr && rr.length >= 2) {
      ctx.save(); ctx.lineJoin = ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(15,12,0,.88)'; ctx.lineWidth = w + 2.8;
      ctx.beginPath(); ctx.moveTo(X(rr[0][0]), Z(rr[0][1])); for (let i = 1; i < rr.length; i++) ctx.lineTo(X(rr[i][0]), Z(rr[i][1])); ctx.stroke();
      ctx.strokeStyle = '#ffea00'; ctx.lineWidth = w + 0.8; ctx.stroke();
      if (rr._seg && rr._seg.length >= 2) {
        ctx.strokeStyle = '#fff566'; ctx.lineWidth = w + 1.4;
        ctx.beginPath(); ctx.moveTo(X(rr._seg[0][0]), Z(rr._seg[0][1])); ctx.lineTo(X(rr._seg[1][0]), Z(rr._seg[1][1])); ctx.stroke();
      }
      if (rr._next) {
        ctx.fillStyle = '#ffea00'; ctx.strokeStyle = '#141000'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(X(rr._next[0]), Z(rr._next[1]), Math.max(3.5, w * 1.15), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }
    const r = this.G.route; if (!r || r.length < 2) return; ctx.strokeStyle = '#c86bff'; ctx.lineWidth = w; ctx.lineJoin = ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(X(r[0][0]), Z(r[0][1])); for (const p of r) ctx.lineTo(X(p[0]), Z(p[1])); ctx.stroke();
  }
  // t467: a fala a pé (balão preso à cabeça) nunca fica embaixo de botão/menu: procura o ponto livre mais próximo; sem lugar, vai para a faixa do topo
  bubbleAvoid(s) {
    const ids = ['mapw', 'topR', 'edgeCol', 'bClean', 'topBar', 'btns', 'stickZone', 'bPause', 'bBack', 'bEye2', 'bEye3', 'eyeMenu', 'ponteQuit', 'drvCruise', 'drvGear', 'bNeutral']; const obs = [];
    for (const id of ids) { const e = document.getElementById(id); if (!e || e.hidden) continue; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') continue; const parts = id === 'mapw' || id === 'eyeMenu' || id === 'edgeCol' || id === 'topBar' || id === 'btns' ? [e, ...e.querySelectorAll('button')] : [e]; for (const k of parts) { const q = k.getBoundingClientRect(); if (q.width > 4 && q.height > 4 && !(k === e && id === 'btns') && !(k === e && (id === 'edgeCol' || id === 'topBar'))) obs.push(q); } }
    s.style.translate = ''; const r = s.getBoundingClientRect(); const W = innerWidth, H = innerHeight; const ov = (a, b) => a.left < b.right + 2 && a.right > b.left - 2 && a.top < b.bottom + 2 && a.bottom > b.top - 2;
    const mv = (dx, dy) => ({ left: r.left + dx, right: r.right + dx, top: r.top + dy, bottom: r.bottom + dy });
    const ok = (q) => q.left >= 4 && q.right <= W - 4 && q.top >= 4 && q.bottom <= H - 4 && !obs.some(o => ov(q, o));
    if (ok(r)) return;
    const c = [[0, 0]]; for (const o of obs) c.push([0, o.top - 6 - r.bottom], [0, o.bottom + 6 - r.top], [o.left - 6 - r.right, 0], [o.right + 6 - r.left, 0]);
    for (const dx of [-120, -60, 60, 120]) for (const dy of [-60, -30, 30, 60]) c.push([dx, dy]);
    const best = c.filter(d => ok(mv(d[0], d[1]))).sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]))[0];
    if (best) s.style.translate = `${Math.round(best[0])}px ${Math.round(best[1])}px`; else { s.classList.add('top'); s.style.left = ''; s.style.top = ''; s.style.translate = ''; }
  }
  drawMini(cam) {
    const G = this.G; const c = this.mctx, W = this.mini.width, H = this.mini.height; const pl = G.player;
    const sp = pl.vehicle ? pl.vehicle.speed : 0; const zoom = (W / 220) * (1.25 - Math.min(0.55, sp / 80)) * (G.miniZoom || 1); // t440: 🔍 zoom do minimapa (olho 3) // px por px do mapa
    c.save(); c.fillStyle = '#1b4f78'; c.fillRect(0, 0, W, H);
    c.translate(W / 2, H * 0.62); c.rotate(G.camYaw + Math.PI); c.scale(zoom, zoom);
    const mx = (pl.x - BOUNDS.x0) * MAPSCALE, mz = (pl.z - BOUNDS.z0) * MAPSCALE;
    c.translate(-mx, -mz); c.drawImage(this.map.canvas, 0, 0);
    const X = (x) => (x - BOUNDS.x0) * MAPSCALE, Z = (z) => (z - BOUNDS.z0) * MAPSCALE;
    this.route(c, X, Z, 3.5);
    c.restore();
    // blips na tela (não giram)
    const cs = Math.cos(G.camYaw + Math.PI), sn = Math.sin(G.camYaw + Math.PI);
    const toS = (x, z) => { const dx = (x - pl.x) * MAPSCALE * zoom, dz = (z - pl.z) * MAPSCALE * zoom; let sx = dx * cs - dz * sn, sz = dx * sn + dz * cs; const lim = W / 2 - 10, limz = H * 0.62 - 10; const k = Math.max(Math.abs(sx) / lim, sz < 0 ? -sz / limz : sz / (H * 0.38 - 10), 1); return [W / 2 + sx / k, H * 0.62 + sz / k]; };
    const S = W / 220;
    const ms = G.missions; const dot = (x, z, col, r, emoji) => { const [px, pz] = toS(x, z); c.beginPath(); c.arc(px, pz, r * S * (emoji ? 1.5 : 1), 0, 7); c.fillStyle = emoji ? '#000b' : col; c.fill(); c.lineWidth = 1.5 * S; c.strokeStyle = emoji ? col : '#000'; c.stroke(); if (emoji) { c.font = `${r * 2.2 * S}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(emoji, px, pz + S); } };
    if (!ms.active) for (const s of ms.starts) dot(s.x, s.z, s.col, 6, s.icon);
    if (ms.active && ms.active.type === 'foto') dot(ms.active.lm.x, ms.active.lm.z, '#ff4fb8', 6, '📷');
    if (ms.active && ms.active.tx != null) dot(ms.active.tx, ms.active.tz, '#ffd23f', 6);
    else if (this.waypoint) dot(this.waypoint[0], this.waypoint[1], '#c86bff', 6);
    // jogador
    c.save(); c.translate(W / 2, H * 0.62); c.rotate(-(pl.vehicle ? pl.vehicle.h : pl.h) + G.camYaw);
    c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 2 * S; c.beginPath(); c.moveTo(0, -9 * S); c.lineTo(6 * S, 7 * S); c.lineTo(0, 3 * S); c.lineTo(-6 * S, 7 * S); c.closePath(); c.fill(); c.stroke(); c.restore();
    // norte
    const [nx, nz] = toS(pl.x, pl.z - 5000); c.fillStyle = '#fff'; c.font = `bold ${12 * S}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('N', nx, nz);
  }
  openMap() { if (this.G.phoneOpen) this.closePhone(); $('bigmap').hidden = false; this.G.paused = true; if (this.bv.s > 1) this.centerBig(); this.drawBig(); }
  clampBig() { const v = this.bv, W = this.map.canvas.width, H = this.map.canvas.height; v.ox = Math.max(0, Math.min(W - W / v.s, v.ox)); v.oy = Math.max(0, Math.min(H - H / v.s, v.oy)); }
  zoomBig(f, px, py) { const v = this.bv; const mx = px / v.s + v.ox, my = py / v.s + v.oy; v.s = Math.max(1, Math.min(6, v.s * f)); v.ox = mx - px / v.s; v.oy = my - py / v.s; this.clampBig(); this.drawBig(); }
  centerBig() { const v = this.bv, pl = this.G.player; if (v.s <= 1) v.s = 2.5; v.ox = this.map.X(pl.x) - this.map.canvas.width / (2 * v.s); v.oy = this.map.Z(pl.z) - this.map.canvas.height / (2 * v.s); this.clampBig(); }
  closeMap() { $('bigmap').hidden = true; this.G.paused = false; }
  drawBig() {
    const G = this.G; const mc = this.map.canvas; if (this.bm.width !== mc.width || this.bm.height !== mc.height) { this.bm.width = mc.width; this.bm.height = mc.height; } const c = this.bctx; const v = this.bv;
    c.imageSmoothingEnabled = v.s < 3; c.clearRect(0, 0, mc.width, mc.height); c.drawImage(mc, v.ox, v.oy, mc.width / v.s, mc.height / v.s, 0, 0, mc.width, mc.height); const X = (x) => (this.map.X(x) - v.ox) * v.s, Z = (z) => (this.map.Z(z) - v.oy) * v.s;
    $('bigmap').dataset.zoom = v.s.toFixed(2);
    c.font = 'bold 15px sans-serif'; c.fillStyle = '#fff'; c.textAlign = 'center'; c.shadowColor = '#000'; c.shadowBlur = 4;
    for (const [t, x, z] of [['SOLARA BEACH', 180, -40], ['CENTRO', -480, -520], ['GLADES', -880, -560], ['BAÍA', -120, 40], ['OCEANO', 650, 0], ['PRAIA', 360, -660]]) c.fillText(t, X(x), Z(z));
    c.shadowBlur = 0;
    this.route(c, X, Z, 5); this.blips(c, X, Z, 1, false);
    const pl = G.player; c.save(); c.translate(X(pl.x), Z(pl.z)); c.rotate(-(pl.vehicle ? pl.vehicle.h : pl.h) + Math.PI); c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -11); c.lineTo(8, 9); c.lineTo(0, 4); c.lineTo(-8, 9); c.closePath(); c.fill(); c.stroke(); c.restore();
  }
  // ----- celular
  openPhone(page) { const G = this.G; G.phoneOpen = true; G.paused = true; $('phone').hidden = false; if (document.pointerLockElement) document.exitPointerLock(); page ? this.phonePage(page) : this.phoneHome(); }
  // t214u: Solara Rota 5D (jogo de GPS 3D do app Lourdes) dentro do celular do jogo, numa janela de tela cheia; ✕ volta ao jogo.
  openRota(recarregar, modo) {
    const G = this.G, box = $('rotaBox'), fr = $('rotaFrame');
    const q = modo === 'aviao' ? '?embed=1&auto=aviao&miami=1' : '?embed=1'; if (fr._q !== q) { recarregar = true; fr._q = q; } // t501: ✈️ abre direto no avião
    $('rotaTit').textContent = modo === 'aviao' ? '✈️ Jogo de Avião' : '🛰️ Solara Rota 5D'; $('rotaTab').href = ROTA_URL + (modo === 'aviao' ? '?auto=aviao&miami=1' : '');
    document.body.classList.add('rotaOn'); // t501: recados/avisos do Solara Bay não aparecem por cima do avião
    G.audio && G.audio.setHold && G.audio.setHold(true); // som do Solara Bay em espera enquanto o avião voa
    G.rotaOpen = true; G.paused = true; $('phone').hidden = true; box.hidden = false; $('rotaMsg').hidden = false;
    if (document.pointerLockElement) document.exitPointerLock();
    if (recarregar || !fr.getAttribute('src')) { fr.onload = () => { $('rotaMsg').hidden = true; try { if (G.rotaOpen) fr.contentWindow.focus(); } catch (e) { } }; fr.src = ROTA_URL + q; }
    else $('rotaMsg').hidden = true;
    clearTimeout(this._rotaT); this._rotaT = setTimeout(() => { if (G.rotaOpen) $('rotaMsg').hidden = true; }, 20000);
    try { $('rotaClose').focus(); } catch (e) { }
  }
  closeRota() {
    const G = this.G; G.rotaOpen = false; clearTimeout(this._rotaT);
    const fr = $('rotaFrame'); fr.onload = null; fr.removeAttribute('src'); fr.src = 'about:blank'; fr.removeAttribute('src'); // solta a memória, o som e o GPS do jogo de dentro
    document.body.classList.remove('rotaOn'); fr._q = null; $('rotaBox').hidden = true; G.paused = false; G.audio && G.audio.setHold && G.audio.setHold(document.hidden); G.persist && G.persist();
    try { document.activeElement && document.activeElement.blur(); window.focus(); } catch (e) { }
  }
  closePhone() { this.G.phoneOpen = false; this.G.paused = false; $('phone').hidden = true; this.G.persist(); }
  phoneHome() {
    const G = this.G; const h = Math.floor(G.env.hour), m = Math.floor((G.env.hour % 1) * 60); $('phClock').textContent = `${h}:${String(m).padStart(2, '0')}`;
    $('phBack').hidden = true;
    const apps = [['avatar', G.hero && G.hero.id === 'ele' ? '🧑🏽' : G.hero && G.hero.id === 'marisol' ? '👩🏾‍🦱' : '👩🏾', 'Avatar', '#ff8a3c'], ['gravar', '🔴', G.recording ? 'Parar gravação' : 'Gravar vídeo', '#ff2d45'], ['aguia', '🦅', 'Águia Primordial English', '#f5b400'], ['aviao', '✈️', 'Jogo de Avião', '#14b8ff'], ['rota', '🛰️', 'Solara Rota 5D', '#0a84ff'], ['oficina', '🔧', 'Oficina Neon', '#b45cff'], ['mega', '🏎️', 'Mega Garagem', '#ff6a00'], ['lojas', '👗', 'Lojas da Orla', '#ff7fa8'], ['pintura', '🎨', 'Pintura', '#29c7a8'], ['corrida', '🏁', 'Corrida', '#ff2bd6'], ['missoes', '🎯', 'Missões', '#ff4fb8'], ['mapa', '🗺️', 'Mapa', '#2ab3b8'], ['gps', '🧭', 'GPS Miami', '#1f8f5f'], ['radio', '📻', 'Rádio', '#7d6cf0'], ['clima', '🌤️', 'Clima e hora', '#ff8a3c'], ['vibez', '💬', 'Vibez', '#e0245e'], ['ajustes', '⚙️', 'Ajustes', '#555'], ['dirigir', '🎛️', 'Controles', '#7d4dff'], ['ajuda', '❓', 'Ajuda', '#3a8fd8'], ['stats', '🏆', 'Progresso', '#46c08c']];
    const saved = G.savedAt ? `✅ Salvo às ${G.savedAt}` : '💾 Salvar progresso';
    $('phBody').innerHTML = `<div class="saveRow"><button class="saveBtn${G.savedAt ? ' ok' : ''}" id="phSaveG">${saved}</button><button class="saveBtn inst" id="phInst">📲 Instalar</button></div><div class="apps">${apps.map(a => `<button class="app" data-p="${a[0]}"><i style="background:${a[3]}">${a[1]}</i>${a[2]}</button>`).join('')}</div>`;
    $('phBody').querySelectorAll('.app').forEach(b => b.onclick = () => {
      const p = b.dataset.p;
      if (p === 'mapa') { this.closePhone(); this.openMap(); }
      else if (p === 'corrida') { this.closePhone(); G.race.openMenu(); }
      else if (p === 'gravar') { this.closePhone(); G.audio.init(); G.rec.toggle(); }
      else if (p === 'oficina') { const s = G.missions.starts.find(x => x.type === 'garagem'); this.waypoint = [s.x, s.z]; if (!G.missions.active) G.setRoute([s.x, s.z]); this.closePhone(); this.toast('🔧 GPS para a <b>Oficina Neon</b> — chegue de carro e aperte ' + (G.touch ? '▶' : 'Enter')); }
      else if (p === 'dirigir') { this.closePhone(); G.drive && G.drive.openSettings(); }
      else if (p === 'rota') { this.openRota(); }
      else if (p === 'aviao') { this.openRota(false, 'aviao'); }
      else if (p === 'aguia') { window.open(AGUIA_ENGLISH_URL, '_blank', 'noopener,noreferrer'); }
      else this.phonePage(p);
    });
    $('phSaveG').onclick = () => { const ok = G.saveNow(); const b = $('phSaveG'); b.classList.add('ok'); b.textContent = ok ? `✅ Progresso salvo às ${G.savedAt}` : '⚠️ Não deu para salvar (modo privado?)'; G.audio.chime(ok ? 'coin' : 'fail'); this.toast(ok ? '💾 Progresso salvo neste aparelho!' : 'O navegador bloqueou o salvamento', 2200); };
    $('phInst').onclick = () => { G.promptInstall(); };
  }
  phonePage(p) {
    const G = this.G; const B = $('phBody'); $('phBack').hidden = false; let h = '';
    if (p === 'mega' && G.mega) { h = G.mega.phoneHtml(); } else if (p === 'lojas' && G.boutique) { h = G.boutique.phoneHtml(); } else if (p === 'pintura' && G.paint) { h = G.paint.phoneHtml(); } else if (p === 'gps' && G.gps) { h = G.gps.phoneHtml(); } else
    if (p === 'avatar') {
      const cur = G.hero ? G.hero.id : 'ela';
      h = `<h3>🧍 Seu avatar</h3><div class="avPick inPhone">${G.avatarCards(cur)}</div><p class="small">Fica salvo neste aparelho. Heróis originais de Solara têm um poder (tecla <b>X</b> ou botão ⚡): escalar, voar, super pulo, arrancada com escudo, levitar ou pisão de onda. Ninguém se machuca.</p>`;
    } else if (p === 'missoes') {
      h = `<h3>🎯 Missões</h3><div class="list">`;
      if (G.missions.active) h += `<button data-a="cancel">Cancelar missão atual<span>✕</span></button>`;
      h += `<button data-a="foto">📸 Pedido de foto (pela Vibez)<span>agora</span></button>`;
      for (const s of G.missions.starts) if (!s.passive) h += `<button data-a="go" data-x="${s.x}" data-z="${s.z}">${s.icon} ${s.name}<span>GPS ›</span></button>`;
      h += `<button data-a="go" data-x="${SPAWNS.taxiStands[0].x}" data-z="${SPAWNS.taxiStands[0].z}">🚕 Ponto de táxi (entre no táxi e aperte Iniciar)<span>GPS ›</span></button></div>`;
    } else if (p === 'radio') {
      h = `<h3>📻 Rádio</h3><div class="list">${STATIONS.map((s, i) => `<button data-a="st" data-i="${i}" class="${i === G.audio.station ? 'sel' : ''}">${s.name}<span>${s.kind === 'suno' ? 'músicas do Suno' : s.tag}</span></button>`).join('')}</div>`;
      const st = STATIONS[G.audio.station];
      if (st && st.kind === 'suno') {
        const tracks = G.audio.sunoTracks || [];
        const i = ((G.audio.sunoIndex || 0) + tracks.length) % (tracks.length || 1);
        const tr = tracks[i];
        h += `<div class="sunoBar"><p class="sunoNow">${tr ? tr.title : 'Águia Solar Som'}${tracks.length ? ' · ' + (i + 1) + '/' + tracks.length : ''}</p>
          <div class="sunoNav"><button data-a="trkP" type="button">⏮ Anterior</button><button data-a="trkN" type="button">Próxima ⏭</button></div>
          <div class="list">${tracks.map((t, k) => `<button data-a="trk" data-i="${k}" class="${k === i ? 'sel' : ''}">${t.title}<span>${t.artist || 'Suno'}</span></button>`).join('')}</div>
          <p class="small">Músicas do Suno do app Águia Solar Som. Toque ▶ no player se o som não começar sozinho. Quando o catálogo do app ganhar faixas novas, elas entram aqui.</p></div>`;
      } else {
        h += `<p class="small">Músicas originais geradas ao vivo pelo seu navegador. Tocam dentro dos veículos. A estação Águia Solar Som toca as músicas do Suno do app.</p>`;
      }
    } else if (p === 'clima') {
      h = `<h3>🌤️ Clima e hora</h3><div class="list">${[['Amanhecer', 6.4], ['Manhã', 9], ['Meio-dia', 12], ['Pôr do sol', 18.3], ['Noite neon', 21.5], ['Madrugada', 2]].map(([n, v]) => `<button data-a="hr" data-v="${v}">${n}<span>${String(Math.floor(v)).padStart(2, '0')}:${v % 1 ? String(Math.round(v % 1 * 60)).padStart(2, '0') : '00'}</span></button>`).join('')}
        ${[['limpo', '☀️ Céu limpo'], ['nublado', '⛅ Nublado'], ['chuva', '🌧️ Chuva']].map(([k, n]) => `<button data-a="wx" data-v="${k}" class="${G.env.weather === k ? 'sel' : ''}">${n}<span></span></button>`).join('')}
        <button data-a="spd">Velocidade do tempo<span>${G.env.speed === 0 ? 'parado' : G.env.speed > 0.03 ? 'rápido' : 'normal'}</span></button></div>`;
    } else if (p === 'vibez') {
      h = `<h3>💬 Vibez</h3>` + G.feed.slice(0, 14).map(f => `<div class="post"><b>${f[0]}</b> ${f[1]}<small>${f[2]}</small></div>`).join('');
    } else if (p === 'ajustes') {
      const q = G.save.quality || 'auto';
      h = `<h3>⚙️ Ajustes</h3><div class="list">${[['auto', 'Gráficos: automático'], ['low', 'Gráficos: leve (celular)'], ['medium', 'Gráficos: médio'], ['high', 'Gráficos: alto']].map(([k, n]) => `<button data-a="q" data-v="${k}" class="${q === k ? 'sel' : ''}">${n}<span>${k === G.Q.level && q === 'auto' ? 'em uso: ' + G.Q.level : ''}</span></button>`).join('')}
        <button data-a="mute">Som<span>${G.audio.muted ? 'desligado' : 'ligado'}</span></button>
        <button data-a="sens">Sensibilidade da câmera<span>${G.save.sens.toFixed(1)}x</span></button>
        <button data-a="shake">Tremor da câmera<span>${({ 0: 'desligado', 0.5: 'suave', 1: 'normal' }[G.save.shake] || (G.save.shake * 100 | 0) + '%')}</span></button>
        <button data-a="fps">Mostrar FPS<span>${G.showFps ? 'sim' : 'não'}</span></button>
        <button data-a="reset">Recomeçar do zero<span>⟲</span></button></div>`;
    } else if (p === 'ajuda') {
      h = `<h3>❓ Controles</h3><div class="post"><b>Computador</b><br>WASD/setas: andar e dirigir<br>Mouse: câmera (clique para travar, Esc solta)<br>Shift: correr · Espaço: pular / freio de mão<br>E: entrar/sair do veículo · conversar com quem está perto · Enter: iniciar missão<br>Helicóptero: W/S frente e ré · A/D girar · Espaço sobe · Shift desce<br>X: poder do herói (voar/levitar: Espaço sobe, Ctrl/Q desce)<br>F: foto · H: buzina · R: trocar rádio<br>M: mapa · P: celular · C: câmera</div>
        <div class="post"><b>Celular</b><br>A pé: joystick à esquerda para andar, arraste à direita para olhar<br>No carro: modo escolhido em Controles (Tocar, Inclinar ou Volante) · deslize para cima = nitro, para baixo = drift · VEL, Freio e Ré nos polegares<br>🚘 um toque chama o veículo, dois toques entra · o mesmo botão aceita rachas até 50 m<br>Helicóptero: joystick anda e gira · ⤒ sobe · ⤓ desce</div>
        <div class="post"><b>Sem violência</b><br>Aqui ninguém se machuca: pedestres desviam, batidas só dão um susto. Ganhe dinheiro e seguidores com entregas, táxi, corridas, fotos e conchas neon.</div>`;
    } else if (p === 'stats') {
      const S = G.save; h = `<h3>🏆 Progresso</h3><div class="list"><div class="row">Dinheiro<b>$${S.money.toLocaleString('pt-BR')}</b></div><div class="row">Seguidores<b>${S.followers.toLocaleString('pt-BR')}</b></div><div class="row">Missões concluídas<b>${S.done}</b></div><div class="row">Conchas neon<b>${S.shells.length}/${G.missions.shells.length}</b></div><div class="row">Pontos fotografados<b>${S.photos.length}/${LANDMARKS.length}</b></div>${RACES.map(r => `<div class="row">${r.name}<b>${S.best[r.id] ? S.best[r.id] + 's' : '—'}</b></div>`).join('')}</div>`;
    }
    B.innerHTML = h;
    B.querySelectorAll('button[data-a]').forEach(b => b.onclick = () => this.phoneAction(b.dataset, p));
    if (p === 'gps' && G.gps) G.gps.mount(B);
  }
  phoneAction(d, page) {
    const G = this.G;
    if (d.a === 'av') { G.setAvatar(d.v); this.phonePage(page); const A = G.hero.def; this.toast(A.hero ? `Agora você é <b>${A.label}</b> ${A.emoji} · ${A.powerTxt} (${G.touch ? 'botão ' + A.emoji : 'tecla X'})` : d.v === 'ele' ? 'Agora você é o <b>Davi</b> 🧑🏽' : 'Agora você é a <b>Luna</b> 👩🏾', 2600); setTimeout(() => this.toast(`🦾 Traje nano-metal · seu veículo: <b>${(G.sigName && G.sigName(d.v)) || ''}</b> (${G.touch ? 'botão 🚘' : 'tecla B'})`, 2600), 900); }
    else if (d.a === 'gpsmap') { this.closePhone(); this.openMap(); }
    else if (d.a === 'cancel') { G.missions.cancel(); this.phonePage(page); }
    else if (d.a === 'foto') { if (G.missions.active) G.missions.cancel(); G.missions.startPhoto(); this.closePhone(); }
    else if (d.a === 'go') { const x = +d.x, z = +d.z; this.waypoint = [x, z]; if (!G.missions.active) G.setRoute([x, z]); this.closePhone(); this.toast('📍 GPS marcado — siga a linha roxa no mapa'); }
    else if (d.a === 'st') { G.audio.init(); G.radioSet(+d.i); this.phonePage(page); }
    else if (d.a === 'trk') { G.audio.init(); const st = G.audio.playSunoAt(+d.i); this.radio(st); this.phonePage(page); }
    else if (d.a === 'trkN') { G.audio.init(); const st = G.audio.nextSuno(); this.radio(st); this.phonePage(page); }
    else if (d.a === 'trkP') { G.audio.init(); const st = G.audio.prevSuno(); this.radio(st); this.phonePage(page); }
    else if (d.a === 'hr') { G.env.setTime(+d.v); G.persist(); this.toast('Hora ajustada'); this.phonePage(page); }
    else if (d.a === 'wx') { G.env.setWeather(d.v); G.save.weather = d.v; G.persist(); this.phonePage(page); }
    else if (d.a === 'spd') { G.env.speed = G.env.speed === 0.025 ? 0.08 : G.env.speed === 0.08 ? 0 : 0.025; this.phonePage(page); }
    else if (d.a === 'q') { G.save.quality = d.v; G.persist(); this.toast('Aplicando gráficos…'); setTimeout(() => location.reload(), 300); }
    else if (d.a === 'mute') { G.audio.setMuted(!G.audio.muted); try { localStorage.setItem('vol-v1', String(G.audio.muted ? 0 : G.audio.vol)); } catch (_) { } G.save.muted = G.audio.muted; G.persist(); this.phonePage(page); }
    else if (d.a === 'sens') { G.save.sens = G.save.sens >= 2 ? 0.6 : Math.round((G.save.sens + 0.2) * 10) / 10; G.persist(); this.phonePage(page); }
    else if (d.a === 'shake') { G.save.shake = G.save.shake >= 1 || G.save.shake == null ? 0.5 : G.save.shake >= 0.5 ? 0 : 1; G.persist(); this.phonePage(page); }
    else if (d.a === 'fps') { G.showFps = !G.showFps; this.phonePage(page); }
    else if (d.a === 'reset') { if (confirm('Apagar todo o progresso e recomeçar?')) { localStorage.removeItem(G.SAVE_KEY); location.reload(); } }
  }
  showPhoto(url, res) {
    $('phImg').src = url; $('phSave').href = url; $('phCap').textContent = res.caption; $('photo').hidden = false; this.G.paused = true;
    let n = 0; const tgt = res.likes; const el = $('phLikes'); clearInterval(this._li);
    this._li = setInterval(() => { n = Math.min(tgt, n + Math.ceil(tgt / 25)); el.textContent = '♥ ' + n.toLocaleString('pt-BR'); if (n >= tgt) clearInterval(this._li); }, 60);
  }
}

// t593 (ACDM-85): moderador central de avisos + botão × nos cartões de proximidade.
//  • abertura limpa: nos primeiros 6 s depois do Jogar, avisos automáticos (boas-vindas, dicas) não aparecem;
//  • no máximo 1 aviso por vez (#toast, recados .solNote) e respiro (cooldown) entre avisos automáticos;
//  • duplicadas e secundárias são descartadas enquanto há aviso ativo ou cooldown; resposta a clique/tecla do jogador aparece na hora;
//  • cartões importantes/interativos ganham botão × (fecha na hora e só volta quando o jogador se afastar e voltar).
const UX593 = { SILENCE: 6000, COOL: 1200, TOAST: 2000, playAt: 0, lastUser: 0, lastKey: '', lastKeyAt: 0, coolUntil: 0, stats: { shown: 0, droppedSilence: 0, droppedBusy: 0, droppedDup: 0, explicit: 0 } };
window.UX593 = UX593;
const uxNow = () => performance.now();
function uxStarted() { try { return !!(window.MBD && MBD.flags && MBD.flags.started); } catch (e) { return false; } }
function uxMarkPlay() { if (!UX593.playAt) UX593.playAt = uxNow(); }
function uxVisible(el) { if (!el || !el.isConnected || el.hidden) return false; const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05; }
function uxNoteOn() { for (const n of document.querySelectorAll('.solNote, #solaraHi')) if (uxVisible(n) && !n.classList.contains('out')) return true; return false; }
function uxBusy() {
  const box = document.getElementById('toast'); if (box && [...box.children].some(uxVisible)) return true;
  for (const n of document.querySelectorAll('.solNote, #solaraHi')) if (uxVisible(n) && !n.classList.contains('out')) return true;
  return false;
}
function uxExplicit() { return UX593.lastUser > 0 && uxNow() - UX593.lastUser < 900; }
function uxKey(html) { const d = document.createElement('div'); d.textContent = String(html == null ? '' : html).replace(/<[^>]*>/g, ' '); return d.textContent.replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 120); }
// decide se um aviso pode aparecer; devolve true = mostrar
function uxAllow(html, explicit, isToast) {
  const now = uxNow();
  if (!UX593.playAt && uxStarted()) UX593.playAt = now;
  const key = uxKey(html);
  if (explicit) { UX593.stats.explicit++; UX593.lastKey = key; UX593.lastKeyAt = now; return true; }
  if (UX593.playAt && now - UX593.playAt < UX593.SILENCE) { UX593.stats.droppedSilence++; return false; }
  if (key && key === UX593.lastKey && now - UX593.lastKeyAt < 60000) { UX593.stats.droppedDup++; return false; }
  const box = document.getElementById('toast'); const toastOn = !!(box && box.children.length); // inclusive durante o fade de saída
  if (isToast && toastOn && !uxNoteOn()) { UX593.stats.replaced = (UX593.stats.replaced || 0) + 1; UX593.lastKey = key; UX593.lastKeyAt = now; return true; } // novo toast substitui o anterior
  if (uxBusy() || now < UX593.coolUntil) { UX593.stats.droppedBusy++; return false; }
  UX593.lastKey = key; UX593.lastKeyAt = now; return true;
}
UX593.allow = uxAllow; UX593.busy = uxBusy; UX593.explicit = uxExplicit;
function uxInstallMod() {
  if (UX593.installed) return; UX593.installed = true;
  const play = document.getElementById('play'); if (play) play.addEventListener('click', () => { UX593.playAt = uxNow(); }, true);
  const race = document.getElementById('raceBtn'); if (race) race.addEventListener('click', () => { UX593.playAt = uxNow(); }, true);
  const mark = (e) => { if (!uxStarted()) return; const t = e.target; if (t && t.closest && t.closest('#play, #raceBtn, #start')) return; UX593.lastUser = uxNow(); };
  addEventListener('pointerdown', mark, true); addEventListener('keydown', (e) => { if (e.repeat) return; mark(e); }, true);
  // recados da Solara (.solNote) passam pelo mesmo moderador
  let tries = 0; const hook = () => {
    const G = window.MBD && MBD.home ? null : null;
    const sn = window.__solNote593;
    if (++tries < 600 && !uxStarted()) { setTimeout(hook, 250); }
  };
  setTimeout(hook, 500);
}
// ---------- botão × ----------
const UX_CARDS = ['solCard', 'lojaCard', 'estabCard', 'jetPierCard', 'metroCard', 'orlaCard', 'pintCard', 'vida489Card', 'adCard', 'av591Card', 'megaCard', 'bordoCard', 'panoCard', 'g589hint', 'tq587hint'];
function uxClosedCheck(el) {
  if (!el.classList.contains('uxClosed')) return;
  const cs = getComputedStyle(el);
  if (el.hidden || cs.display === 'none' && !el.classList.contains('uxClosed')) return;
  if (el.hidden || el.style.display === 'none') { el.classList.remove('uxClosed'); el._uxAway = 1; }
}
function uxEnsureX(el) {
  if (!el || el.querySelector(':scope > button.uxX')) { if (el) el.classList.add('uxHasX'); return; }
  const b = document.createElement('button'); b.type = 'button'; b.className = 'uxX'; b.textContent = '×'; b.setAttribute('aria-label', 'Fechar'); b.title = 'Fechar';
  const stop = (e) => { e.stopPropagation(); };
  b.addEventListener('pointerdown', stop); b.addEventListener('touchstart', stop, { passive: true }); b.addEventListener('mousedown', stop);
  b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); el.classList.add('uxClosed'); UX593.stats.closed = (UX593.stats.closed || 0) + 1; });
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  el.appendChild(b); el.classList.add('uxHasX');
}
function uxScan() {
  for (const id of UX_CARDS) { const el = document.getElementById(id); if (!el) continue; uxEnsureX(el);
    if (el.classList.contains('uxClosed') && (el.hidden || el.style.display === 'none')) el.classList.remove('uxClosed');
  }
  // no máximo 1 recado da Solara visível junto com toast: se um toast está ativo, nada extra
}
function uxInstallCards() {
  if (UX593.cards) return; UX593.cards = true;
  const mo = new MutationObserver(() => { try { uxScan(); } catch (e) { } });
  mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'style'] });
  setInterval(() => { try { uxScan(); } catch (e) { } }, 400);
  uxScan();
}
