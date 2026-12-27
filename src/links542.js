// t542 (pedido t545u / ACDM-56): app "Versões do jogo" dentro do celular do jogo.
// Mostra os 4 links/versões (Solara Bay, Neon Distrito 2088, site MIAMI DRIVE e Solara Bay no itch.io),
// marca "Você está aqui" na versão atual e deixa as outras 3 como opções "Abrir" em nova aba.
// Lazy-load por src/t483.js (0 KB inicial). Sem innerHTML, sem eval, sem rAF próprio, sem luzes.

export const LINKS542 = [
  { id: 'solara', name: 'Solara Bay', emoji: '🌴', desc: 'Cidade de praia ensolarada, dia e pôr do sol', url: 'https://eusoudaquintadimensao-creator.github.io/miami-beach-drive/', col: '#ff8a3c' },
  { id: 'neon', name: 'Neon Distrito 2088', emoji: '🌃', desc: 'Metrópole cyberpunk à noite, luzes neon', url: 'https://eusoudaquintadimensao-creator.github.io/neon-distrito/', col: '#b45cff' },
  { id: 'site', name: 'Site MIAMI DRIVE', emoji: '🌐', desc: 'Site com as duas versões do jogo juntas', url: 'https://miami-drive-solara-2088.conhecimento-solar.workers.dev/', col: '#29c7a8' },
  { id: 'itch', name: 'Solara Bay (itch.io)', emoji: '🕹️', desc: 'Solara Bay publicado no itch.io', url: 'https://eu5d.itch.io/solara-bay', col: '#fa5c5c' },
];

// Descobre qual das 4 versões está rodando (inclusive dentro de iframe: site MIAMI DRIVE ou itch.io).
export function detectCurrent542(G, loc = location, doc = document) {
  const host = String(loc.hostname || '').toLowerCase();
  const path = String(loc.pathname || '').toLowerCase();
  let ref = '';
  try { ref = String(doc.referrer || '').toLowerCase(); } catch (e) { }
  let anc = '';
  try { if (loc.ancestorOrigins) anc = Array.from(loc.ancestorOrigins).join(' ').toLowerCase(); } catch (e) { }
  if (/(^|\.|\/\/)itch\.(io|zone)/.test(host) || /itch\.(io|zone)/.test(ref) || /itch\.(io|zone)/.test(anc) || /(^|\.)hwcdn\.net$/.test(host)) return 'itch';
  if (host === 'miami-drive-solara-2088.conhecimento-solar.workers.dev' || /miami-drive/.test(anc) || /miami-drive-solara-2088/.test(ref)) return 'site';
  if (!/\.github\.io$/.test(host) && /^\/(solara-bay|neon-distrito)(\/|$)/.test(path)) return 'site';
  if (/\/neon-distrito(\/|$)/.test(path)) return 'neon';
  if (/\/miami-beach-drive(\/|$)/.test(path)) return 'solara';
  const neon = /neon/i.test(doc.title || '') || String((G && G.SAVE_KEY) || '').startsWith('nd');
  return neon ? 'neon' : 'solara';
}

const CSS = `
#phBody .l542{display:flex;flex-direction:column;gap:10px;padding:2px 2px 8px;min-width:0}
#phBody .l542 h3{margin:4px 0 2px;font-size:20px}
#phBody .l542 .l542sub{margin:0 0 4px;font-size:13px;opacity:.85;line-height:1.35}
#phBody .l542Card{display:flex;align-items:center;gap:10px;min-width:0;text-decoration:none;color:inherit;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.14);border-left:4px solid var(--c,#fff);border-radius:14px;padding:10px 10px;box-sizing:border-box}
#phBody a.l542Card{cursor:pointer}
#phBody a.l542Card:hover,#phBody a.l542Card:focus-visible{background:rgba(255,255,255,.18);outline:2px solid var(--c,#fff);outline-offset:1px}
#phBody .l542Card.cur{background:rgba(70,192,140,.22);border-color:rgba(70,192,140,.7);border-left-color:#46c08c}
#phBody .l542Ic{flex:0 0 auto;width:44px;height:44px;border-radius:13px;display:flex;align-items:center;justify-content:center;font-size:24px;background:var(--c,#555);box-shadow:0 3px 10px #0006}
#phBody .l542Tx{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px}
#phBody .l542Tx b{font-size:14px;line-height:1.2;overflow-wrap:anywhere}
#phBody .l542Tx small{font-size:11.5px;opacity:.82;line-height:1.25;overflow-wrap:anywhere}
#phBody .l542Go{flex:0 0 auto;font-style:normal;font-weight:800;font-size:12px;padding:6px 10px;border-radius:999px;background:#fff;color:#1a1a2e;white-space:nowrap}
#phBody .l542Card.cur .l542Go{background:#46c08c;color:#06261a}
#phone.h492p .l542,#phone.h492l .l542{gap:6px;padding-bottom:4px}
#phone.h492p .l542 h3,#phone.h492l .l542 h3{margin:2px 0 0;font-size:18px}
#phone.h492p .l542 .l542sub,#phone.h492l .l542 .l542sub{margin:0 0 2px;font-size:12px}
#phone.h492p .l542Card,#phone.h492l .l542Card{padding:5px 9px;gap:8px}
#phone.h492p .l542Ic{width:32px;height:32px;font-size:18px}
#phone.h492p .l542Ic,#phone.h492l .l542Ic{width:36px;height:36px;font-size:20px;border-radius:11px}
#phone.h492p .l542Go,#phone.h492l .l542Go{padding:5px 9px;font-size:11.5px}
@media (max-height:500px){
#phone.h492l .l542{gap:4px}
#phone.h492l .l542Card{padding:3px 8px;gap:8px}
#phone.h492l .l542Ic{width:26px;height:26px;font-size:15px;border-radius:8px}
#phone.h492l .l542Go{padding:3px 9px}
#phone.h492l .l542 h3{font-size:16px}
#phone.h492l .l542 .l542sub{font-size:11px}
#phone.h492l .l542Tx b{font-size:12.5px}
#phone.h492l .l542Tx small{font-size:10px;line-height:1.15}
#phone.h492l .l542Card{border-radius:10px}
#phone.h492l .l542 .l542sub{display:none}
#phone.h492l .l542{gap:3px}
}
`;

const GUIA90_URL = 'https://solara-gps-miami-beach.conhecimento-solar.workers.dev/#miami'; // ACDM-90
function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

export class Links542 {
  constructor(G) {
    this.G = G;
    this.current = detectCurrent542(G);
    this.pageOpen = false;
    if (!document.getElementById('l542css')) { const st = el('style'); st.id = 'l542css'; st.textContent = CSS; document.head.appendChild(st); }
    this._hookPhone();
    // se o celular já estiver aberto na tela inicial, redesenha para mostrar o app
    const ui = G.ui, ph = document.getElementById('phone');
    if (ui && ph && !ph.hidden && document.querySelector('#phBody .apps')) ui.phoneHome();
  }

  _hookPhone() {
    const ui = this.G.ui;
    if (!ui || !ui.phoneHome || ui._l542Hooked) return;
    ui._l542Hooked = true;
    const self = this;
    const origHome = ui.phoneHome.bind(ui);
    ui.phoneHome = () => {
      self.pageOpen = false;
      origHome();
      const apps = document.querySelector('#phBody .apps');
      if (!apps || apps.querySelector('[data-p="links542"]')) return;
      const btn = el('button', 'app');
      btn.type = 'button';
      btn.dataset.p = 'links542';
      btn.setAttribute('aria-label', 'Versões do jogo: abrir outras versões');
      const ic = el('i', null, '🔗');
      ic.style.background = 'linear-gradient(135deg,#2ab3b8,#7d4dff)';
      btn.appendChild(ic);
      btn.appendChild(document.createTextNode('Versões do jogo'));
      btn.onclick = () => self.showPage();
      apps.appendChild(btn);
      // ACDM-90: atalho 🗺️ Guia Miami · Solara GPS (abre o Guia de Viagem Miami em nova aba)
      if (!apps.querySelector('[data-p="guia90"]')) {
        const ga = el('a', 'app');
        ga.dataset.p = 'guia90';
        ga.href = GUIA90_URL; ga.target = '_blank'; ga.rel = 'noopener noreferrer';
        ga.style.cssText = 'text-decoration:none;color:inherit;cursor:pointer';
        ga.setAttribute('aria-label', 'Guia Miami · Solara GPS: abrir o Guia de Viagem Miami em nova aba');
        const gi = el('i', null, '🗺️');
        gi.style.background = 'linear-gradient(135deg,#2ab3b8,#1f8f5f)';
        ga.appendChild(gi);
        ga.appendChild(document.createTextNode('Guia Miami · Solara GPS'));
        apps.appendChild(ga);
      }
    };
    if (ui.phonePage) {
      const origPage = ui.phonePage.bind(ui);
      ui.phonePage = (p) => { if (p === 'links542') { self.showPage(); return; } origPage(p); };
    }
  }

  showPage() {
    const body = document.getElementById('phBody');
    if (!body) return;
    this.current = detectCurrent542(this.G);
    this.pageOpen = true;
    const back = document.getElementById('phBack'); if (back) back.hidden = false;
    body.replaceChildren();
    const wrap = el('div', 'l542');
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', 'Versões do jogo');
    wrap.appendChild(el('h3', null, '🔗 Versões do jogo'));
    wrap.appendChild(el('p', 'l542sub', 'Escolha outra versão para abrir em uma nova aba.'));
    for (const v of LINKS542) {
      const cur = v.id === this.current;
      const card = el(cur ? 'div' : 'a', 'l542Card' + (cur ? ' cur' : ''));
      card.dataset.v = v.id;
      card.style.setProperty('--c', v.col);
      if (cur) card.setAttribute('aria-current', 'page');
      else { card.href = (() => { try { const u = new URL(v.url); u.searchParams.set('via', 'celular'); return u.href; } catch (e) { return v.url; } })(); /* t544: a outra versão mostra o botão ⛶ Tela inteira */ card.target = '_blank'; card.rel = 'noopener noreferrer'; card.setAttribute('aria-label', 'Abrir ' + v.name + ' em nova aba'); }
      card.appendChild(el('span', 'l542Ic', v.emoji)).setAttribute('aria-hidden', 'true');
      const tx = el('span', 'l542Tx');
      tx.appendChild(el('b', null, v.name));
      tx.appendChild(el('small', null, v.desc));
      card.appendChild(tx);
      card.appendChild(el('em', 'l542Go', cur ? '✔ Você está aqui' : 'Abrir ›'));
      wrap.appendChild(card);
    }
    body.appendChild(wrap);
    body.scrollTop = 0;
  }

  inspect() {
    const cards = Array.from(document.querySelectorAll('#phBody .l542Card'));
    return { current: this.current, pageOpen: this.pageOpen, cards: cards.map(c => ({ id: c.dataset.v, tag: c.tagName, href: c.getAttribute('href'), target: c.getAttribute('target'), rel: c.getAttribute('rel'), cur: c.classList.contains('cur'), text: c.textContent })) };
  }
}
