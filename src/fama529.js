// t529: Modo História com Fama, Curtidas, Seguidores, Moral/Respeito e Feed de Fotos Virais nas Redes Sociais do Jogo.
// Lazy-load via t483.js — zero KB no download inicial. 100% DOM API (zero innerHTML / eval / Function).
// Conteúdo 100% respeitoso e livre para todas as idades, sem marcas reais (SolaraGram / NeonFeed).

function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function makeEl(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = String(text);
  return el;
}

function fmtNum(n) {
  const v = Math.max(0, Math.round(Number(n) || 0));
  if (v >= 1000000) return (v / 1000000).toFixed(1).replace('.', ',') + 'M';
  if (v >= 10000) return (v / 1000).toFixed(1).replace('.', ',') + 'k';
  return v.toLocaleString('pt-BR');
}

const MORAL_TIERS = [
  { id: 'novato', name: 'Novato', minMoral: 0, icon: '🌱', sponsor: 60, verified: '' },
  { id: 'promessa', name: 'Promessa Local', minMoral: 120, icon: '⚡', sponsor: 110, verified: '' },
  { id: 'viral', name: 'Viral na Orla', minMoral: 320, icon: '🔥', sponsor: 180, verified: '' },
  { id: 'celebridade', name: 'Celebridade', minMoral: 650, icon: '🌟', sponsor: 290, verified: 'blue' },
  { id: 'icone', name: 'Ícone das Pistas', minMoral: 1100, icon: '🏆', sponsor: 430, verified: 'blue' },
  { id: 'lenda', name: 'Lenda da Cidade', minMoral: 1800, icon: '👑', sponsor: 650, verified: 'gold' },
];

const CAT_META = {
  rua: { label: 'Rua', badge: '🏁 RUA', color: '#ff6b35', tag: '#ReiDasRuas' },
  drift: { label: 'Drift', badge: '💨 DRIFT', color: '#ff4fb8', tag: '#ReiDoDrift' },
  jetski: { label: 'Jet Ski', badge: '🌊 JET SKI', color: '#00d4ff', tag: '#MestreDasOndas' },
  aviao: { label: 'Avião', badge: '✈️ AVIÃO', color: '#38bdf8', tag: '#AsesDoCeu' },
  circuito: { label: 'Circuito', badge: '🏆 CIRCUITO', color: '#ffd166', tag: '#PistaLivre' },
  foto: { label: 'Ao Vivo', badge: '📸 AO VIVO', color: '#34d399', tag: '#MomentoEpico' },
  geral: { label: 'Corrida', badge: '⚡ CORRIDA', color: '#a78bfa', tag: '#VelocidadeTotal' },
};

const MEDAL_LABEL = { gold: '🥇 Ouro', silver: '🥈 Prata', bronze: '🥉 Bronze', none: '🏁 Concluída' };

const FAN_COMMENTS = {
  solara: {
    drift: [
      { who: 'Solara', verified: true, text: 'Que controle incrível nas curvas! A orla inteira parou para aplaudir.' },
      { who: 'Lucas_Orla', text: 'Fumaça perfeita e traçado limpo! Já virei fã do seu estilo.' },
      { who: 'Marina_Praia', text: 'Esse drift entrou direto nos destaques da cidade!' },
    ],
    aviao: [
      { who: 'Solara', verified: true, text: 'Decolagem de cinema sobre a baía! Você domina o céu de Solara Bay.' },
      { who: 'Pedro_Aero', text: 'Passou pelas argolas com precisão cirúrgica, parabéns!' },
      { who: 'Bia_Farol', text: 'Todo mundo na praia olhando para cima torcendo por você!' },
    ],
    jetski: [
      { who: 'Solara', verified: true, text: 'Show nas ondas! Energia solar pura na água.' },
      { who: 'Rafa_Mar', text: 'Cortou a baía voando baixo, que pilotagem!' },
      { who: 'Camila_Pier', text: 'A galera do píer não para de comentar essa corrida!' },
    ],
    rua: [
      { who: 'Solara', verified: true, text: 'Velocidade com respeito e habilidade! A cidade está com você.' },
      { who: 'Diego_GT', text: 'Largada limpa e ultrapassagem de respeito. Mandou muito!' },
      { who: 'Lia_Sunset', text: 'Viralizou geral no SolaraGram em poucos minutos!' },
    ],
    circuito: [
      { who: 'Solara', verified: true, text: 'Ritmo de campeão do início ao fim! Orgulho de Solara Bay.' },
      { who: 'Thiago_Track', text: 'Tempo absurdo no circuito, exemplo de concentração!' },
      { who: 'Nina_Bay', text: 'Pódio merecido demais! Rumo ao topo da história!' },
    ],
    foto: [
      { who: 'Solara', verified: true, text: 'Registro sensacional! O visual da cidade fica ainda melhor com você.' },
      { who: 'Gabi_Clicks', text: 'Enquadramento digno de capa! Já deixei minha curtida.' },
      { who: 'Matheus_Sun', text: 'Esse clima de Solara Bay não tem igual!' },
    ],
  },
  neon: {
    drift: [
      { who: 'Solara', verified: true, text: 'Rastro luminoso impecável! Os holofotes do Neon Distrito são seus.' },
      { who: 'Kael_Synth', text: 'Ângulo perfeito nas curvas neon, pilotagem de elite!' },
      { who: 'Maya_Pulse', text: 'Os telões do distrito já estão passando esse replay!' },
    ],
    aviao: [
      { who: 'Solara', verified: true, text: 'Cortando o céu iluminado com maestria! Verdadeiro ás aéreo.' },
      { who: 'Zed_Sky', text: 'Manobra impecável entre as torres de luz, espetacular!' },
      { who: 'Luma_Core', text: 'Todo o setor aéreo comentando esse voo!' },
    ],
    jetski: [
      { who: 'Solara', verified: true, text: 'Brilhando sobre as águas luminosas! Velocidade e equilíbrio.' },
      { who: 'Vini_Wave', text: 'Deixou um rastro de energia pura na baía neon!' },
      { who: 'Clara_Dock', text: 'Essa vitória no mar subiu direto para o topo do NeonFeed!' },
    ],
    rua: [
      { who: 'Solara', verified: true, text: 'Domínio absoluto das avenidas! Seu nome já ecoa pelo distrito.' },
      { who: 'Ryo_Turbo', text: 'Reflexo rápido e traçado limpo. Respeito total!' },
      { who: 'Tati_Neon', text: 'Explodiu de curtidas no NeonFeed!' },
    ],
    circuito: [
      { who: 'Solara', verified: true, text: 'Precisão de lenda nas pistas do Neon Distrito!' },
      { who: 'Enzo_Apex', text: 'Volta perfeita do começo ao fim, inspiração para todos!' },
      { who: 'Sora_Grid', text: 'Mais um troféu para sua trajetória incrível!' },
    ],
    foto: [
      { who: 'Solara', verified: true, text: 'Clique futurista demais! A energia do distrito está com você.' },
      { who: 'Niko_Lens', text: 'Luzes, estilo e atitude! Foto digna de destaque.' },
      { who: 'Eva_Cyber', text: 'Já compartilhei com toda a galera do setor!' },
    ],
  },
};

function buildChapters(isNeon) {
  const city = isNeon ? 'Neon Distrito' : 'Solara Bay';
  const app = isNeon ? 'NeonFeed' : 'SolaraGram';
  return [
    {
      num: 1,
      title: 'Capítulo 1 — Estreia nas Ruas',
      desc: 'Chegue em ' + city + ', conclua sua primeira corrida ou publique sua primeira foto viral no ' + app + '.',
      goalText: '1 corrida concluída ou 1 foto postada',
      rewardCash: 300,
      rewardMoral: 60,
      hint: 'Participe de qualquer corrida ou toque em 📸 Postar Foto Agora no Feed!',
      check: (s) => s.races >= 1 || s.photoCount >= 1,
      progress: (s) => Math.min(1, Math.max(s.races, s.photoCount) / 1),
    },
    {
      num: 2,
      title: 'Capítulo 2 — Sensação da Orla',
      desc: 'Conquiste o carinho do público acumulando seguidores e concluindo 3 corridas na cidade.',
      goalText: '3 corridas concluídas e 300 seguidores',
      rewardCash: 550,
      rewardMoral: 110,
      hint: 'Vença corridas de rua, drift, jet ski ou avião para disparar nos seguidores!',
      check: (s) => s.races >= 3 && s.followers >= 300,
      progress: (s) => Math.min(1, (Math.min(1, s.races / 3) + Math.min(1, s.followers / 300)) / 2),
    },
    {
      num: 3,
      title: 'Capítulo 3 — Rei do Asfalto & Drift',
      desc: 'Mostre controle total nas ruas e alcance o patamar Viral na Orla (320+ Moral).',
      goalText: '320+ Moral e 1 corrida de Drift ou Rua',
      rewardCash: 850,
      rewardMoral: 160,
      hint: 'Encare os 40 Rachas de Rua ou as 10 Corridas de Drift pelo celular!',
      check: (s) => s.moral >= 320 && ((s.categories.drift || 0) >= 1 || (s.categories.rua || 0) >= 1 || s.races >= 4),
      progress: (s) => {
        const hasStreet = (s.categories.drift || 0) >= 1 || (s.categories.rua || 0) >= 1 || s.races >= 4 ? 1 : 0;
        return Math.min(1, (Math.min(1, s.moral / 320) * 0.7) + (hasStreet * 0.3));
      },
    },
    {
      num: 4,
      title: 'Capítulo 4 — Estrela do Mar e do Céu',
      desc: 'Leve sua fama além do asfalto brilhando nas corridas de Jet Ski ou nas Corridas Aéreas.',
      goalText: '1 corrida na água/ar (ou 6 corridas totais)',
      rewardCash: 1200,
      rewardMoral: 220,
      hint: 'Experimente as corridas de Jet Ski ou as 10 Corridas Aéreas no celular!',
      check: (s) => (s.categories.jetski || 0) >= 1 || (s.categories.aviao || 0) >= 1 || s.races >= 6,
      progress: (s) => ((s.categories.jetski || 0) >= 1 || (s.categories.aviao || 0) >= 1) ? 1 : Math.min(1, s.races / 6),
    },
    {
      num: 5,
      title: 'Capítulo 5 — Fenômeno Global',
      desc: 'Seus posts dominam os telões da cidade! Ultrapasse 5.000 curtidas e 1.500 seguidores.',
      goalText: '5.000 curtidas e 1.500 seguidores',
      rewardCash: 1800,
      rewardMoral: 320,
      hint: 'Continue somando vitórias e postando momentos épicos para atrair patrocinadores VIP!',
      check: (s) => s.likes >= 5000 && s.followers >= 1500,
      progress: (s) => Math.min(1, (Math.min(1, s.likes / 5000) + Math.min(1, s.followers / 1500)) / 2),
    },
    {
      num: 6,
      title: 'Capítulo 6 — Lenda de ' + city,
      desc: 'Chegue ao topo absoluto da história de ' + city + ' com selo verificado dourado e patrocínio máximo!',
      goalText: '1.800+ Moral (Patamar Lenda da Cidade)',
      rewardCash: 3500,
      rewardMoral: 500,
      hint: 'Complete capítulos anteriores e acumule pódios para eternizar seu nome na cidade!',
      check: (s) => s.moral >= 1800,
      progress: (s) => Math.min(1, s.moral / 1800),
    },
  ];
}

function buildStarterPosts(isNeon) {
  const city = isNeon ? 'Neon Distrito' : 'Solara Bay';
  const tagCity = isNeon ? '#NeonDistrito' : '#SolaraBay';
  const tagApp = isNeon ? '#NeonFeed' : '#SolaraGram';
  return [
    {
      id: 'init-1',
      category: 'foto',
      title: 'Bem-vindo a ' + city + '!',
      subtitle: 'Capítulo 1 · Nova jornada começa hoje',
      place: 0,
      medal: 'none',
      likes: 148,
      views: 920,
      trending: false,
      hashtags: [tagCity, tagApp, '#NovaLenda'],
      comments: [
        { who: 'Solara', verified: true, text: 'Que alegria ter você em ' + city + '! Cada corrida vai render fama, moral e posts virais aqui.' },
        { who: isNeon ? 'Kael_Synth' : 'Lucas_Orla', text: 'Já seguindo para acompanhar sua subida até o topo!' },
      ],
      seed: 101,
      ts: Date.now() - 3600000 * 3,
    },
    {
      id: 'init-2',
      category: 'drift',
      title: 'Aquecimento nas Curvas da Orla',
      subtitle: 'Destaque da comunidade · Pista livre',
      place: 0,
      medal: 'silver',
      likes: 312,
      views: 2150,
      trending: false,
      hashtags: [tagCity, '#ReiDoDrift', '#VelocidadeLimpa'],
      comments: [
        { who: isNeon ? 'Maya_Pulse' : 'Marina_Praia', text: 'As curvas da orla hoje estão perfeitas para testar o drift!' },
        { who: 'Solara', verified: true, text: 'Dica: concluir corridas aumenta seu patrocínio em $ e seu respeito na cidade.' },
      ],
      seed: 202,
      ts: Date.now() - 3600000 * 2,
    },
    {
      id: 'init-3',
      category: 'aviao',
      title: 'Horizonte Aberto: Terra, Mar e Céu',
      subtitle: 'Especial Modo História · 6 Capítulos',
      place: 0,
      medal: 'gold',
      likes: 486,
      views: 3420,
      trending: true,
      hashtags: [tagCity, '#EmAlta', '#ModoHistoria'],
      comments: [
        { who: isNeon ? 'Zed_Sky' : 'Pedro_Aero', text: 'Quem conquistar os 6 capítulos ganha o selo dourado de Lenda!' },
        { who: 'Solara', verified: true, text: 'Bora fazer história! Tire uma foto agora ou entre na sua primeira corrida.' },
      ],
      seed: 303,
      ts: Date.now() - 3600000,
    },
  ];
}

// ---- Desenha card de foto viral estilizado em <canvas> (sempre nítido e vibrante)
function drawViralPhotoCanvas(canvas, post, isNeon) {
  const W = 480, H = 250;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const cat = CAT_META[post.category] || CAT_META.geral;
  const seed = Number(post.seed) || 42;
  const rng = (n) => {
    const x = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };

  // Fundo céu gradiente
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  if (isNeon) {
    sky.addColorStop(0, '#0a0826');
    sky.addColorStop(0.5, '#2b1055');
    sky.addColorStop(0.82, '#ff2e93');
    sky.addColorStop(1, '#120c2c');
  } else if (post.category === 'jetski' || post.category === 'aviao') {
    sky.addColorStop(0, '#0284c7');
    sky.addColorStop(0.55, '#38bdf8');
    sky.addColorStop(0.85, '#fde68a');
    sky.addColorStop(1, '#0369a1');
  } else {
    sky.addColorStop(0, '#1e1b4b');
    sky.addColorStop(0.45, '#db2777');
    sky.addColorStop(0.76, '#fb923c');
    sky.addColorStop(1, '#1e293b');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Sol / Lua luminosa
  const sunX = 120 + rng(1) * 240;
  const sunY = 76 + rng(2) * 30;
  const sunGrad = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 64);
  sunGrad.addColorStop(0, isNeon ? 'rgba(41,240,255,0.95)' : 'rgba(255,248,196,0.98)');
  sunGrad.addColorStop(0.45, isNeon ? 'rgba(255,79,184,0.5)' : 'rgba(255,159,67,0.55)');
  sunGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 64, 0, Math.PI * 2);
  ctx.fill();

  // Skyline da cidade
  ctx.fillStyle = isNeon ? 'rgba(13,18,45,0.88)' : 'rgba(15,23,42,0.72)';
  for (let i = 0; i < 16; i++) {
    const bw = 20 + rng(i + 10) * 26;
    const bh = 38 + rng(i + 30) * 78;
    const bx = i * 32 - 8;
    const by = 165 - bh;
    ctx.fillRect(bx, by, bw, bh);
    // Janelas acesas
    ctx.fillStyle = isNeon ? (i % 2 === 0 ? 'rgba(41,240,255,0.55)' : 'rgba(255,79,184,0.55)') : 'rgba(255,224,130,0.48)';
    for (let wy = by + 6; wy < 158; wy += 10) {
      for (let wx = bx + 4; wx < bx + bw - 6; wx += 7) {
        if (rng(wx + wy) > 0.42) ctx.fillRect(wx, wy, 3, 5);
      }
    }
    ctx.fillStyle = isNeon ? 'rgba(13,18,45,0.88)' : 'rgba(15,23,42,0.72)';
  }

  // Horizonte: água ou pista pavimentada
  if (post.category === 'jetski' || post.category === 'aviao') {
    const sea = ctx.createLinearGradient(0, 162, 0, H);
    sea.addColorStop(0, isNeon ? '#0f2d52' : '#0284c7');
    sea.addColorStop(1, isNeon ? '#070b24' : '#0c4a6e');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 162, W, H - 162);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const y = 172 + i * 7;
      ctx.beginPath();
      ctx.moveTo(20 + rng(i + 70) * 140, y);
      ctx.lineTo(260 + rng(i + 80) * 190, y);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 164, W, H - 164);
    // Perspectiva da pista com faixas luminosas
    ctx.strokeStyle = cat.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(190, 164); ctx.lineTo(36, H);
    ctx.moveTo(290, 164); ctx.lineTo(444, H);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(240, 164); ctx.lineTo(240, H);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Elemento central temático (veículo / cena)
  ctx.save();
  if (post.category === 'aviao') {
    // Argola luminosa no céu + hidroavião estilizado
    ctx.strokeStyle = isNeon ? '#29f0ff' : '#ffd166';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(325, 92, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.translate(195, 105);
    ctx.rotate(-0.14);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(0, 0, 42, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cat.color;
    ctx.fillRect(-12, -26, 18, 52);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(16, -2, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (post.category === 'jetski') {
    // Spray de água + jet ski
    ctx.fillStyle = 'rgba(224,242,254,0.72)';
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.arc(165 - i * 11, 198 + (i % 2) * 5, 7 + i * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.translate(230, 188);
    ctx.fillStyle = cat.color;
    ctx.beginPath();
    ctx.moveTo(-42, 8); ctx.lineTo(36, 8); ctx.lineTo(48, -4); ctx.lineTo(8, -14); ctx.lineTo(-34, -8); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-6, -22, 18, 10);
  } else {
    // Carro esportivo em ação + rastro luminoso / fumaça de drift
    if (post.category === 'drift') {
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = 'rgba(241,245,249,' + (0.45 - i * 0.04) + ')';
        ctx.beginPath();
        ctx.arc(160 - i * 14, 206 - (i % 3) * 6, 12 + i * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.translate(245, 192);
    // Sombra
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 18, 66, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    // Carroceria
    ctx.fillStyle = cat.color;
    ctx.beginPath();
    ctx.moveTo(-62, 10); ctx.lineTo(-54, -8); ctx.lineTo(-20, -24); ctx.lineTo(24, -24); ctx.lineTo(56, -6); ctx.lineTo(64, 10); ctx.closePath();
    ctx.fill();
    // Vidro
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-26, -8); ctx.lineTo(-14, -20); ctx.lineTo(18, -20); ctx.lineTo(34, -8); ctx.closePath();
    ctx.fill();
    // Rodas + farol
    ctx.fillStyle = '#111827';
    ctx.beginPath(); ctx.arc(-36, 12, 12, 0, Math.PI * 2); ctx.arc(36, 12, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath(); ctx.arc(-36, 12, 5, 0, Math.PI * 2); ctx.arc(36, 12, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(54, -4, 9, 6);
  }
  ctx.restore();

  // Gradiente inferior para legibilidade da legenda na foto
  const fade = ctx.createLinearGradient(0, 165, 0, H);
  fade.addColorStop(0, 'rgba(5,10,24,0)');
  fade.addColorStop(1, 'rgba(5,10,24,0.88)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 165, W, H - 165);

  // Selo de categoria (topo esquerdo)
  ctx.fillStyle = 'rgba(8,14,30,0.82)';
  ctx.beginPath();
  ctx.roundRect(12, 12, 118, 28, 14);
  ctx.fill();
  ctx.strokeStyle = cat.color;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 13px system-ui,sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(cat.badge, 24, 26);

  // Selo EM ALTA #1 (topo direito)
  if (post.trending) {
    ctx.fillStyle = isNeon ? '#ff4fb8' : '#ff6b35';
    ctx.beginPath();
    ctx.roundRect(W - 128, 12, 116, 28, 14);
    ctx.fill();
    ctx.fillStyle = '#08101f';
    ctx.font = '900 12px system-ui,sans-serif';
    ctx.fillText('🔥 EM ALTA #1', W - 116, 26);
  }

  // Legenda e marca d'água da rede social do jogo
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 17px system-ui,sans-serif';
  const titleTxt = String(post.title || '').slice(0, 38);
  ctx.fillText(titleTxt, 14, H - 34);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 12.5px system-ui,sans-serif';
  const subTxt = String(post.subtitle || '').slice(0, 48);
  ctx.fillText(subTxt, 14, H - 15);

  ctx.fillStyle = isNeon ? '#29f0ff' : '#ffd166';
  ctx.font = '800 12px system-ui,sans-serif';
  const brand = isNeon ? 'NeonFeed' : 'SolaraGram';
  ctx.fillText(brand, W - ctx.measureText(brand).width - 14, H - 15);
}

export class Fama529 {
  constructor(G) {
    this.G = G;
    G.fama529 = this;
    this.isNeon = /neon/i.test(document.title || '') || String(G.SAVE_KEY || '').startsWith('nd');
    this.keyPrefix = this.isNeon ? 'nd' : 'mbd';
    this.storeKey = this.keyPrefix + '-fama529-v1';
    this.appName = this.isNeon ? 'NeonFeed' : 'SolaraGram';
    this.cityName = this.isNeon ? 'Neon Distrito' : 'Solara Bay';
    this.chapters = buildChapters(this.isNeon);

    this.state = this._loadState();
    this.menuOpen = false;
    this.activeTab = 'feed';
    this._toastTimer = null;
    this.stats = {
      racesRecorded: 0,
      photosPosted: 0,
      toastsShown: 0,
      chaptersUnlocked: 0,
      chimesPlayed: 0,
    };

    this._buildUI();
    this._hookPhone();
    this._hookKeys();
  }

  _defaultState(tamperRejected = false) {
    return {
      likes: 946,
      followers: 120,
      moral: 40,
      races: 0,
      wins: 0,
      photoCount: 0,
      categories: { rua: 0, drift: 0, jetski: 0, aviao: 0, circuito: 0, geral: 0 },
      chapterClaimed: [],
      likedPosts: {},
      posts: buildStarterPosts(this.isNeon),
      tamperRejected,
    };
  }

  _sign(s) {
    const claimed = Array.isArray(s.chapterClaimed) ? s.chapterClaimed.slice().sort((a, b) => a - b).join(',') : '';
    const cats = s.categories || {};
    const catCore = ['rua', 'drift', 'jetski', 'aviao', 'circuito', 'geral'].map(k => k + ':' + (cats[k] || 0)).join(',');
    const core = [
      Math.round(s.likes || 0),
      Math.round(s.followers || 0),
      Math.round(s.moral || 0),
      Math.round(s.races || 0),
      Math.round(s.wins || 0),
      Math.round(s.photoCount || 0),
      claimed,
      catCore,
      Array.isArray(s.posts) ? s.posts.length : 0,
    ].join('|');
    return fnv1a('fama529::' + this.keyPrefix + '::' + core);
  }

  _loadState() {
    try {
      const raw = localStorage.getItem(this.storeKey);
      if (!raw) return this._defaultState(false);
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || typeof parsed.sig !== 'string' || !Array.isArray(parsed.posts)) {
        return this._defaultState(true);
      }
      if (parsed.sig !== this._sign(parsed)) {
        return this._defaultState(true);
      }
      return {
        likes: Math.max(0, Math.round(Number(parsed.likes) || 0)),
        followers: Math.max(0, Math.round(Number(parsed.followers) || 0)),
        moral: Math.max(0, Math.round(Number(parsed.moral) || 0)),
        races: Math.max(0, Math.round(Number(parsed.races) || 0)),
        wins: Math.max(0, Math.round(Number(parsed.wins) || 0)),
        photoCount: Math.max(0, Math.round(Number(parsed.photoCount) || 0)),
        categories: Object.assign({ rua: 0, drift: 0, jetski: 0, aviao: 0, circuito: 0, geral: 0 }, parsed.categories || {}),
        chapterClaimed: Array.isArray(parsed.chapterClaimed) ? parsed.chapterClaimed.slice() : [],
        likedPosts: parsed.likedPosts && typeof parsed.likedPosts === 'object' ? parsed.likedPosts : {},
        posts: parsed.posts.length ? parsed.posts.slice(0, 36) : buildStarterPosts(this.isNeon),
        tamperRejected: false,
      };
    } catch (e) {
      return this._defaultState(true);
    }
  }

  _saveState() {
    try {
      const payload = {
        v: 1,
        likes: this.state.likes,
        followers: this.state.followers,
        moral: this.state.moral,
        races: this.state.races,
        wins: this.state.wins,
        photoCount: this.state.photoCount,
        categories: this.state.categories,
        chapterClaimed: this.state.chapterClaimed,
        likedPosts: this.state.likedPosts,
        posts: this.state.posts.slice(0, 36),
      };
      payload.sig = this._sign(payload);
      localStorage.setItem(this.storeKey, JSON.stringify(payload));
    } catch (e) {}
  }

  getMoralTier(moral = this.state.moral) {
    let cur = MORAL_TIERS[0];
    let next = MORAL_TIERS[1] || null;
    for (let i = 0; i < MORAL_TIERS.length; i++) {
      if (moral >= MORAL_TIERS[i].minMoral) {
        cur = MORAL_TIERS[i];
        next = MORAL_TIERS[i + 1] || null;
      }
    }
    const pct = next
      ? Math.max(0, Math.min(100, Math.round(((moral - cur.minMoral) / Math.max(1, next.minMoral - cur.minMoral)) * 100)))
      : 100;
    return { cur, next, pct };
  }

  getCurrentChapter() {
    for (const ch of this.chapters) {
      if (!this.state.chapterClaimed.includes(ch.num)) return ch;
    }
    return this.chapters[this.chapters.length - 1];
  }

  getSummary() {
    const tier = this.getMoralTier();
    return {
      appName: this.appName,
      likes: this.state.likes,
      followers: this.state.followers,
      moral: this.state.moral,
      races: this.state.races,
      wins: this.state.wins,
      photoCount: this.state.photoCount,
      postsCount: this.state.posts.length,
      chaptersDone: this.state.chapterClaimed.length,
      chaptersTotal: this.chapters.length,
      tierName: tier.cur.name,
      tierIcon: tier.cur.icon,
      verified: tier.cur.verified,
      sponsor: tier.cur.sponsor,
      tamperRejected: !!this.state.tamperRejected,
    };
  }

  _playChime(up = false) {
    try {
      const ctx = (this.G.audio && this.G.audio.ctx) || (this.G.A && this.G.A.ctx);
      if (!ctx || ctx.state === 'suspended') return;
      const now = ctx.currentTime;
      const notes = up ? [523.25, 659.25, 783.99, 1046.5] : [587.33, 880];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.001, now + idx * 0.08);
        gain.gain.linearRampToValueAtTime(0.08, now + idx * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.26);
      });
      this.stats.chimesPlayed++;
    } catch (e) {}
  }

  _pickComments(category) {
    const bank = this.isNeon ? FAN_COMMENTS.neon : FAN_COMMENTS.solara;
    const pool = bank[category] || bank.rua;
    return pool.slice(0, 3).map(c => ({ who: c.who, verified: !!c.verified, text: c.text }));
  }

  _checkChapters() {
    const unlocked = [];
    let safety = 0;
    while (safety < 8) {
      safety++;
      let found = false;
      for (const ch of this.chapters) {
        if (this.state.chapterClaimed.includes(ch.num)) continue;
        if (ch.check(this.state)) {
          this.state.chapterClaimed.push(ch.num);
          this.state.moral += ch.rewardMoral;
          if (this.G.addMoney) this.G.addMoney(ch.rewardCash);
          unlocked.push(ch);
          this.stats.chaptersUnlocked++;
          found = true;
        }
      }
      if (!found) break;
    }
    return unlocked;
  }

  // ---- API pública para todas as corridas do jogo (e futuras)
  recordRace(info = {}) {
    const rawCat = String(info.category || 'geral').toLowerCase();
    const category = CAT_META[rawCat] ? rawCat : 'geral';
    const name = String(info.name || 'Corrida na Cidade').slice(0, 48);
    const medal = ['gold', 'silver', 'bronze', 'none'].includes(info.medal) ? info.medal : 'none';
    const place = Math.max(1, Math.min(8, Math.round(Number(info.place) || (medal === 'gold' ? 1 : medal === 'silver' ? 2 : medal === 'bronze' ? 3 : 4))));
    const score = Math.max(0, Math.round(Number(info.score) || 0));
    const vehicleLabel = String(info.vehicleLabel || '').slice(0, 32);

    const prevTier = this.getMoralTier().cur;
    const podiumMult = place === 1 || medal === 'gold' ? 1.55 : place === 2 || medal === 'silver' ? 1.25 : place === 3 || medal === 'bronze' ? 1.05 : 0.8;

    const sponsorBonus = Math.round(prevTier.sponsor * podiumMult);
    const likesGain = Math.round((780 + Math.min(600, score * 0.08) + this.state.races * 45) * podiumMult);
    const followersGain = Math.round((165 + this.state.races * 14) * podiumMult);
    const moralGain = Math.round(58 * podiumMult);

    this.state.races += 1;
    if (place === 1 || medal === 'gold') this.state.wins += 1;
    this.state.categories[category] = (this.state.categories[category] || 0) + 1;
    this.state.likes += likesGain;
    this.state.followers += followersGain;
    this.state.moral += moralGain;

    const cat = CAT_META[category];
    const cityTag = this.isNeon ? '#NeonDistrito' : '#SolaraBay';
    const appTag = this.isNeon ? '#NeonFeed' : '#SolaraGram';
    const medalStr = MEDAL_LABEL[medal] || (place + 'º lugar');
    const subParts = [place + 'º lugar', medalStr];
    if (score > 0) subParts.push(fmtNum(score) + ' pts');
    if (vehicleLabel) subParts.push(vehicleLabel);

    const post = {
      id: 'race-' + Date.now() + '-' + this.state.races,
      category,
      title: name,
      subtitle: subParts.join(' · '),
      place,
      medal,
      likes: likesGain,
      views: Math.round(likesGain * (4.6 + (place === 1 ? 1.8 : 0.5))),
      trending: place <= 2 || medal === 'gold' || medal === 'silver',
      hashtags: [cityTag, cat.tag, '#EmAlta', appTag],
      comments: this._pickComments(category),
      seed: (this.state.races * 73 + likesGain) % 9973,
      ts: Date.now(),
    };
    this.state.posts.unshift(post);
    if (this.state.posts.length > 36) this.state.posts.length = 36;

    // Sincroniza dinheiro ($) e seguidores com o HUD principal do jogo!
    if (this.G.addMoney) this.G.addMoney(sponsorBonus);
    if (this.G.addFollowers) this.G.addFollowers(followersGain);

    const chaptersUnlocked = this._checkChapters();
    const newTier = this.getMoralTier().cur;
    this._saveState();
    if (this.G.saveNow) this.G.saveNow();

    this.stats.racesRecorded++;
    this._playChime(chaptersUnlocked.length > 0 || newTier.id !== prevTier.id);

    let msg = '🔥 VOCÊ ESTÁ EM ALTA! +' + fmtNum(likesGain) + ' curtidas • +' + fmtNum(followersGain) + ' seguidores • +' + moralGain + ' Moral • +$' + sponsorBonus;
    if (chaptersUnlocked.length) {
      const ch = chaptersUnlocked[chaptersUnlocked.length - 1];
      msg = '🌟 ' + ch.title + ' concluído! +$' + ch.rewardCash + ' · +' + ch.rewardMoral + ' Moral · ' + msg;
    } else if (newTier.id !== prevTier.id) {
      msg = newTier.icon + ' Novo patamar: ' + newTier.name + '! ' + msg;
    }
    this.showViralToast(msg, chaptersUnlocked.length > 0);

    if (this.menuOpen) this._renderActiveTab();
    return { sponsorBonus, likesGain, followersGain, moralGain, post, chaptersUnlocked, tier: newTier };
  }

  // ---- Botão 📸 Postar Foto Agora (clique instantâneo do momento atual no jogo)
  postLivePhoto() {
    const p = this.G.player || {};
    const v = p.vehicle;
    const vehName = v && v.spec && v.spec.name ? v.spec.name : (v ? 'Veículo na Orla' : 'Explorando a Pé');
    const likesGain = 260 + this.state.photoCount * 35 + Math.round(this.state.moral * 0.15);
    const followersGain = 55 + this.state.photoCount * 8;
    const moralGain = 28;
    const sponsorBonus = 40;

    this.state.photoCount += 1;
    this.state.likes += likesGain;
    this.state.followers += followersGain;
    this.state.moral += moralGain;

    const cityTag = this.isNeon ? '#NeonDistrito' : '#SolaraBay';
    const post = {
      id: 'photo-' + Date.now() + '-' + this.state.photoCount,
      category: 'foto',
      title: 'Clique ao Vivo em ' + this.cityName,
      subtitle: vehName + ' · Momento #' + this.state.photoCount,
      place: 0,
      medal: 'none',
      likes: likesGain,
      views: Math.round(likesGain * 5.2),
      trending: true,
      hashtags: [cityTag, '#AoVivo', '#EmAlta'],
      comments: this._pickComments('foto'),
      seed: (this.state.photoCount * 131 + Math.abs(Math.round((p.x || 17) + (p.z || 31)))) % 9973,
      ts: Date.now(),
    };
    this.state.posts.unshift(post);
    if (this.state.posts.length > 36) this.state.posts.length = 36;

    if (this.G.addMoney) this.G.addMoney(sponsorBonus);
    if (this.G.addFollowers) this.G.addFollowers(followersGain);

    const chaptersUnlocked = this._checkChapters();
    this._saveState();
    if (this.G.saveNow) this.G.saveNow();

    this.stats.photosPosted++;
    this._playChime(chaptersUnlocked.length > 0);
    this.showViralToast('📸 Foto viral publicada no ' + this.appName + '! +' + fmtNum(likesGain) + ' curtidas • +' + fmtNum(followersGain) + ' seguidores • +' + moralGain + ' Moral', chaptersUnlocked.length > 0);

    if (this.menuOpen) this._renderActiveTab();
    return { post, likesGain, followersGain, moralGain, chaptersUnlocked };
  }

  _toggleLike(postId, btnEl, countEl) {
    const post = this.state.posts.find(p => p.id === postId);
    if (!post) return;
    if (this.state.likedPosts[postId]) {
      delete this.state.likedPosts[postId];
      post.likes = Math.max(0, post.likes - 1);
      this.state.likes = Math.max(0, this.state.likes - 1);
      btnEl.classList.remove('liked');
    } else {
      this.state.likedPosts[postId] = true;
      post.likes += 1;
      this.state.likes += 1;
      btnEl.classList.add('liked');
    }
    countEl.textContent = fmtNum(post.likes);
    this._saveState();
    this._refreshHeaderStats();
  }

  // ---- Toast/Notificação Viral flutuante (não bloqueia nenhum botão!)
  showViralToast(text, highlight = false) {
    if (!this.toastEl) return;
    this.toastEl.textContent = text;
    this.toastEl.classList.toggle('hi', !!highlight);
    this.toastEl.hidden = false;
    this.stats.toastsShown++;
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      if (this.toastEl) this.toastEl.hidden = true;
    }, 4800);
  }

  // ---- UI 100% DOM API (zero innerHTML), responsiva nos 3 viewports (1280x720, 390x844, 844x390)
  _buildUI() {
    if (!document.getElementById('fm529Style')) {
      const st = document.createElement('style');
      st.id = 'fm529Style';
      const acc = this.isNeon ? '#ff4fb8' : '#ff6b35';
      const sec = this.isNeon ? '#29f0ff' : '#ffd166';
      st.textContent = [
        '#fm529Toast{position:fixed;top:54px;left:50%;transform:translateX(-50%);z-index:85;max-width:min(560px,92vw);background:rgba(10,16,34,.94);color:#f8fafc;border:1.5px solid ' + sec + ';border-radius:14px;padding:9px 14px;font:700 12.5px/1.35 system-ui,sans-serif;box-shadow:0 12px 32px rgba(0,0,0,.55);pointer-events:none;text-align:center}',
        '#fm529Toast.hi{border-color:' + acc + ';background:linear-gradient(135deg,rgba(20,16,46,.96),rgba(48,16,48,.96))}',
        '#fm529Toast[hidden]{display:none}',
        '#fm529Modal{position:fixed;inset:0;z-index:89;background:rgba(4,9,20,.8);display:flex;align-items:center;justify-content:center;padding:8px;backdrop-filter:blur(6px)}',
        '#fm529Modal[hidden]{display:none}',
        '.fm529Card{width:min(680px,96vw);max-height:90vh;background:rgba(11,18,34,.97);color:#f8fafc;border:1.5px solid ' + sec + ';border-radius:16px;padding:12px;display:flex;flex-direction:column;gap:8px;font-family:system-ui,-apple-system,sans-serif;box-shadow:0 20px 52px rgba(0,0,0,.65);overflow:hidden}',
        '.fm529Head{display:flex;align-items:center;justify-content:space-between;gap:8px}',
        '.fm529Title{font-size:16px;font-weight:900;color:' + sec + ';display:flex;align-items:center;gap:6px;flex-wrap:wrap}',
        '.fm529Close{background:rgba(255,255,255,.12);color:#fff;border:0;border-radius:9px;width:32px;height:32px;font-size:16px;font-weight:900;cursor:pointer;flex-shrink:0}',
        '.fm529StatsBar{display:flex;gap:6px;flex-wrap:wrap;font-size:11.5px;color:#e2e8f0}',
        '.fm529Pill{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);border-radius:99px;padding:4px 9px;font-weight:700}',
        '.fm529Tabs{display:flex;gap:6px;flex-wrap:wrap}',
        '.fm529Tab{flex:1;min-width:96px;background:rgba(255,255,255,.08);color:#e2e8f0;border:1px solid rgba(255,255,255,.15);border-radius:10px;padding:7px 10px;font-size:12px;font-weight:800;cursor:pointer;text-align:center}',
        '.fm529Tab.on{background:linear-gradient(135deg,' + acc + ',' + sec + ');color:#08101f;border-color:transparent}',
        '.fm529Body{overflow-y:auto;display:flex;flex-direction:column;gap:10px;padding-right:2px;flex:1;min-height:0}',
        '.fm529TopAct{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:8px 10px}',
        '.fm529PhotoBtn{background:linear-gradient(135deg,' + acc + ',' + sec + ');color:#08101f;border:0;border-radius:10px;padding:7px 12px;font-size:12px;font-weight:900;cursor:pointer}',
        '.fm529Post{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:7px}',
        '.fm529PostHead{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px}',
        '.fm529Author{font-weight:800;color:#fff;display:flex;align-items:center;gap:5px}',
        '.fm529Canvas{width:100%;height:auto;border-radius:10px;display:block;border:1px solid rgba(255,255,255,.12)}',
        '.fm529Actions{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:12px}',
        '.fm529LikeBtn{background:rgba(255,255,255,.09);color:#f8fafc;border:1px solid rgba(255,255,255,.18);border-radius:99px;padding:4px 10px;font-size:12px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;gap:5px}',
        '.fm529LikeBtn.liked{background:rgba(244,63,94,.26);border-color:#fb7185;color:#fecdd3}',
        '.fm529Tags{display:flex;gap:5px;flex-wrap:wrap;font-size:11px;color:' + sec + ';font-weight:700}',
        '.fm529Comments{display:flex;flex-direction:column;gap:4px;border-top:1px solid rgba(255,255,255,.09);padding-top:6px;font-size:11.5px;color:#cbd5e1}',
        '.fm529CmtWho{font-weight:800;color:#fff;margin-right:5px}',
        '.fm529Chap{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:5px}',
        '.fm529Chap.done{border-color:#34d399;background:rgba(16,185,129,.09)}',
        '.fm529Chap.cur{border-color:' + sec + ';background:rgba(255,255,255,.08)}',
        '.fm529Bar{height:8px;background:rgba(255,255,255,.12);border-radius:99px;overflow:hidden}',
        '.fm529Fill{height:100%;background:linear-gradient(90deg,' + acc + ',' + sec + ');transition:width .25s ease}',
        '.fm529Grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}',
        '.fm529Box{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:9px;display:flex;flex-direction:column;gap:2px}',
        '.fm529BoxVal{font-size:16px;font-weight:900;color:' + sec + '}',
        '.fm529BoxLbl{font-size:11px;color:#94a3b8}',
        '@media (max-height:460px){.fm529Card{max-height:94vh;padding:8px;gap:6px}.fm529Title{font-size:14px}.fm529Tab{padding:5px 8px;font-size:11px}}',
      ].join('');
      document.head.appendChild(st);
    }

    // Toast flutuante não-bloqueante
    this.toastEl = makeEl('div', '');
    this.toastEl.id = 'fm529Toast';
    this.toastEl.hidden = true;
    document.body.appendChild(this.toastEl);

    // Modal do app SolaraGram / NeonFeed
    this.modalEl = makeEl('div', '');
    this.modalEl.id = 'fm529Modal';
    this.modalEl.hidden = true;

    const card = makeEl('div', 'fm529Card');
    const head = makeEl('div', 'fm529Head');
    this.titleEl = makeEl('div', 'fm529Title', '📱 ' + this.appName + ' · Fama & História');
    const closeBtn = makeEl('button', 'fm529Close', '✕');
    closeBtn.setAttribute('aria-label', 'Fechar');
    closeBtn.onclick = () => this.closeMenu();
    head.append(this.titleEl, closeBtn);

    this.statsBarEl = makeEl('div', 'fm529StatsBar');

    const tabs = makeEl('div', 'fm529Tabs');
    this.tabBtns = {};
    const tabDefs = [
      ['feed', '🔥 Feed Viral'],
      ['historia', '📖 Modo História'],
      ['perfil', '⭐ Perfil & Moral'],
    ];
    for (const [id, label] of tabDefs) {
      const b = makeEl('button', 'fm529Tab' + (id === 'feed' ? ' on' : ''), label);
      b.dataset.tab = id;
      b.onclick = () => this.setTab(id);
      this.tabBtns[id] = b;
      tabs.appendChild(b);
    }

    this.bodyEl = makeEl('div', 'fm529Body');
    card.append(head, this.statsBarEl, tabs, this.bodyEl);
    this.modalEl.appendChild(card);
    this.modalEl.onclick = (e) => {
      if (e.target === this.modalEl) this.closeMenu();
    };
    document.body.appendChild(this.modalEl);
  }

  _refreshHeaderStats() {
    if (!this.statsBarEl) return;
    while (this.statsBarEl.firstChild) this.statsBarEl.removeChild(this.statsBarEl.firstChild);
    const tier = this.getMoralTier();
    const pills = [
      '👥 ' + fmtNum(this.state.followers) + ' seguidores',
      '❤️ ' + fmtNum(this.state.likes) + ' curtidas',
      '⭐ ' + fmtNum(this.state.moral) + ' Moral (' + tier.cur.icon + ' ' + tier.cur.name + ')',
      '📖 Cap. ' + this.state.chapterClaimed.length + '/' + this.chapters.length,
    ];
    for (const txt of pills) {
      this.statsBarEl.appendChild(makeEl('span', 'fm529Pill', txt));
    }
  }

  setTab(tab) {
    if (!['feed', 'historia', 'perfil'].includes(tab)) return;
    this.activeTab = tab;
    for (const k of Object.keys(this.tabBtns)) {
      this.tabBtns[k].classList.toggle('on', k === tab);
    }
    this._renderActiveTab();
  }

  _renderActiveTab() {
    this._refreshHeaderStats();
    while (this.bodyEl.firstChild) this.bodyEl.removeChild(this.bodyEl.firstChild);
    if (this.activeTab === 'feed') this._renderFeed();
    else if (this.activeTab === 'historia') this._renderHistoria();
    else this._renderPerfil();
  }

  _renderFeed() {
    const top = makeEl('div', 'fm529TopAct');
    const note = makeEl('span', '', 'Conclua qualquer corrida para viralizar automaticamente ou clique ao vivo:');
    note.style.fontSize = '12px';
    note.style.color = '#cbd5e1';
    const photoBtn = makeEl('button', 'fm529PhotoBtn', '📸 Postar Foto Agora');
    photoBtn.id = 'fm529PostPhotoBtn';
    photoBtn.onclick = () => this.postLivePhoto();
    top.append(note, photoBtn);
    this.bodyEl.appendChild(top);

    const tier = this.getMoralTier().cur;
    const badgeTxt = tier.verified === 'gold' ? ' ✦' : tier.verified === 'blue' ? ' ✓' : '';

    for (const post of this.state.posts) {
      const card = makeEl('article', 'fm529Post');
      const ph = makeEl('div', 'fm529PostHead');
      const author = makeEl('span', 'fm529Author', '@Piloto_' + (this.isNeon ? 'Neon' : 'Solara') + badgeTxt);
      const views = makeEl('span', '', '👁️ ' + fmtNum(post.views) + ' visualizações');
      views.style.color = '#94a3b8';
      ph.append(author, views);

      const canvas = makeEl('canvas', 'fm529Canvas');
      drawViralPhotoCanvas(canvas, post, this.isNeon);

      const acts = makeEl('div', 'fm529Actions');
      const likeBtn = makeEl('button', 'fm529LikeBtn' + (this.state.likedPosts[post.id] ? ' liked' : ''));
      const heart = makeEl('span', '', '❤️');
      const countEl = makeEl('span', '', fmtNum(post.likes));
      likeBtn.append(heart, countEl);
      likeBtn.onclick = () => this._toggleLike(post.id, likeBtn, countEl);

      const cat = CAT_META[post.category] || CAT_META.geral;
      const catLbl = makeEl('span', '', cat.badge + (post.trending ? ' · 🔥 Em Alta' : ''));
      catLbl.style.color = '#cbd5e1';
      catLbl.style.fontWeight = '700';
      acts.append(likeBtn, catLbl);

      const tags = makeEl('div', 'fm529Tags');
      for (const tg of (post.hashtags || [])) {
        tags.appendChild(makeEl('span', '', tg));
      }

      const cmts = makeEl('div', 'fm529Comments');
      for (const c of (post.comments || [])) {
        const line = makeEl('div', '');
        const who = makeEl('span', 'fm529CmtWho', c.who + (c.verified ? ' ✓' : ''));
        const txt = document.createTextNode(c.text);
        line.append(who, txt);
        cmts.appendChild(line);
      }

      card.append(ph, canvas, acts, tags, cmts);
      this.bodyEl.appendChild(card);
    }
  }

  _renderHistoria() {
    const cur = this.getCurrentChapter();
    const tier = this.getMoralTier();

    // Destaque do patamar de Moral atual
    const moralCard = makeEl('div', 'fm529Chap cur');
    const mh = makeEl('div', 'fm529PostHead');
    mh.append(
      makeEl('strong', '', tier.cur.icon + ' Patamar de Moral: ' + tier.cur.name),
      makeEl('span', '', tier.next ? (fmtNum(this.state.moral) + ' / ' + fmtNum(tier.next.minMoral) + ' ⭐') : 'MÁXIMO ⭐')
    );
    const mbar = makeEl('div', 'fm529Bar');
    const mfill = makeEl('div', 'fm529Fill');
    mfill.style.width = tier.pct + '%';
    mbar.appendChild(mfill);
    const msub = makeEl('div', '', tier.next ? ('Próximo patamar: ' + tier.next.icon + ' ' + tier.next.name + ' (patrocínio $' + tier.next.sponsor + '/corrida)') : 'Você alcançou o topo absoluto de respeito na cidade!');
    msub.style.fontSize = '11.5px';
    msub.style.color = '#cbd5e1';
    moralCard.append(mh, mbar, msub);
    this.bodyEl.appendChild(moralCard);

    for (const ch of this.chapters) {
      const done = this.state.chapterClaimed.includes(ch.num);
      const isCur = !done && cur && cur.num === ch.num;
      const box = makeEl('div', 'fm529Chap' + (done ? ' done' : isCur ? ' cur' : ''));

      const head = makeEl('div', 'fm529PostHead');
      const status = done ? '✅ Concluído' : isCur ? '🎯 Objetivo Atual' : '🔒 Próximo';
      head.append(makeEl('strong', '', ch.title), makeEl('span', '', status));

      const desc = makeEl('div', '', ch.desc);
      desc.style.fontSize = '12px';
      desc.style.color = '#e2e8f0';

      const pct = done ? 100 : Math.round(ch.progress(this.state) * 100);
      const bar = makeEl('div', 'fm529Bar');
      const fill = makeEl('div', 'fm529Fill');
      fill.style.width = pct + '%';
      bar.appendChild(fill);

      const foot = makeEl('div', 'fm529PostHead');
      foot.style.fontSize = '11.5px';
      foot.style.color = '#94a3b8';
      foot.append(
        makeEl('span', '', 'Meta: ' + ch.goalText + ' (' + pct + '%)'),
        makeEl('span', '', 'Prêmio: +$' + ch.rewardCash + ' · +' + ch.rewardMoral + ' Moral')
      );

      box.append(head, desc, bar, foot);

      if (isCur) {
        const tipRow = makeEl('div', 'fm529PostHead');
        tipRow.style.marginTop = '3px';
        const tip = makeEl('span', '', '💡 ' + ch.hint);
        tip.style.fontSize = '11.5px';
        tip.style.color = '#fde68a';
        const actBtn = makeEl('button', 'fm529PhotoBtn', '📸 Ir para o Feed');
        actBtn.onclick = () => this.setTab('feed');
        tipRow.append(tip, actBtn);
        box.appendChild(tipRow);
      }

      this.bodyEl.appendChild(box);
    }
  }

  _renderPerfil() {
    const tier = this.getMoralTier();
    const badge = tier.cur.verified === 'gold' ? ' ✦ Verificado Dourado' : tier.cur.verified === 'blue' ? ' ✓ Verificado' : ' Em ascensão';

    const hero = makeEl('div', 'fm529Chap cur');
    const title = makeEl('strong', '', tier.cur.icon + ' Piloto de ' + this.cityName + ' · ' + tier.cur.name);
    title.style.fontSize = '15px';
    const sub = makeEl('div', '', 'Selo: ' + badge + ' · Patrocínio ativo: +$' + tier.cur.sponsor + ' por corrida');
    sub.style.fontSize = '12px';
    sub.style.color = '#cbd5e1';

    const bar = makeEl('div', 'fm529Bar');
    const fill = makeEl('div', 'fm529Fill');
    fill.style.width = tier.pct + '%';
    bar.appendChild(fill);

    const nextTxt = makeEl('div', '', tier.next ? ('Faltam ' + fmtNum(Math.max(0, tier.next.minMoral - this.state.moral)) + ' pts de Moral para ' + tier.next.icon + ' ' + tier.next.name) : '👑 Lenda máxima de ' + this.cityName + '!');
    nextTxt.style.fontSize = '11.5px';
    nextTxt.style.color = '#fde68a';
    hero.append(title, sub, bar, nextTxt);
    this.bodyEl.appendChild(hero);

    const grid = makeEl('div', 'fm529Grid');
    const items = [
      ['👥 Seguidores', fmtNum(this.state.followers)],
      ['❤️ Curtidas Totais', fmtNum(this.state.likes)],
      ['⭐ Moral / Respeito', fmtNum(this.state.moral)],
      ['🏁 Corridas Feitas', fmtNum(this.state.races)],
      ['🏆 Vitórias (1º/Ouro)', fmtNum(this.state.wins)],
      ['💰 Patrocínio Base', '+$' + tier.cur.sponsor],
    ];
    for (const [lbl, val] of items) {
      const box = makeEl('div', 'fm529Box');
      box.append(makeEl('div', 'fm529BoxVal', val), makeEl('div', 'fm529BoxLbl', lbl));
      grid.appendChild(box);
    }
    this.bodyEl.appendChild(grid);

    // Patamares de Moral
    const listBox = makeEl('div', 'fm529Chap');
    listBox.appendChild(makeEl('strong', '', '🏅 Patamares de Moral na Cidade'));
    for (const t of MORAL_TIERS) {
      const reached = this.state.moral >= t.minMoral;
      const row = makeEl('div', 'fm529PostHead');
      row.style.fontSize = '12px';
      row.style.color = reached ? '#f8fafc' : '#64748b';
      row.append(
        makeEl('span', '', (reached ? '✅ ' : '⬜ ') + t.icon + ' ' + t.name),
        makeEl('span', '', t.minMoral + '+ Moral · +$' + t.sponsor)
      );
      listBox.appendChild(row);
    }
    this.bodyEl.appendChild(listBox);

    const shareRow = makeEl('div', 'fm529TopAct');
    shareRow.appendChild(makeEl('span', '', 'Mostre seu momento atual para seus seguidores:'));
    const btn = makeEl('button', 'fm529PhotoBtn', '✨ Compartilhar Destaque');
    btn.onclick = () => {
      this.setTab('feed');
      this.postLivePhoto();
    };
    shareRow.appendChild(btn);
    this.bodyEl.appendChild(shareRow);
  }

  openMenu(tab) {
    if (tab && ['feed', 'historia', 'perfil'].includes(tab)) this.activeTab = tab;
    this.menuOpen = true;
    this.setTab(this.activeTab);
    if (this.modalEl) this.modalEl.hidden = false;
  }

  closeMenu() {
    this.menuOpen = false;
    if (this.modalEl) this.modalEl.hidden = true;
  }

  // ---- App no celular do jogo (📱 SolaraGram / Fama ou 📱 NeonFeed / Fama)
  _hookPhone() {
    const ui = this.G.ui;
    if (!ui || ui._fama529Hooked) return;
    ui._fama529Hooked = true;

    const origHome = ui.phoneHome.bind(ui);
    ui.phoneHome = () => {
      origHome();
      const apps = document.querySelector('#phBody .apps');
      if (!apps || apps.querySelector('[data-p="fama529"]')) return;
      const btn = document.createElement('button');
      btn.className = 'app';
      btn.dataset.p = 'fama529';
      const ic = document.createElement('i');
      ic.style.background = this.isNeon
        ? 'linear-gradient(135deg,#ff4fb8,#29f0ff)'
        : 'linear-gradient(135deg,#ff6b35,#ffd166)';
      ic.textContent = '📱';
      btn.appendChild(ic);
      btn.appendChild(document.createTextNode(this.appName + ' / Fama'));
      btn.onclick = () => {
        if (ui.closePhone) ui.closePhone();
        this.openMenu('feed');
      };
      apps.insertBefore(btn, apps.firstChild);
    };

    const origPage = ui.phonePage.bind(ui);
    ui.phonePage = (p) => {
      if (p === 'fama529') {
        if (ui.closePhone) ui.closePhone();
        this.openMenu('feed');
        return;
      }
      origPage(p);
    };
  }

  _hookKeys() {
    window.addEventListener('keydown', (e) => {
      if (this.menuOpen && e.code === 'Escape') this.closeMenu();
    });
  }

  update() {}
}
