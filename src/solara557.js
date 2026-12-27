// t557 + t558 (ACDM-65): IA interativa da Solara na mini TV com banco de dados completo do jogo,
// voz original da Solara (Kokoro-82M pf_dora em assets/solara/qa/*.mp3), consciência estilo Jarvis
// (horário real dia/noite + tempo desde o último acesso) e camada rigorosa de segurança.
// Lazy-load via src/t483.js (0 KB no download inicial).
// 100% DOM API (textContent/createElement) — ZERO innerHTML/outerHTML/insertAdjacentHTML/eval/Function.

const MEM_KEY = 'solara_ai_memory_v1';
const STYLE_ID = 'solara557Css';
const BTN_ID = 'solaraAskBtn';
const PANEL_ID = 'solara557Panel';
const IMG_SRC = 'assets/solara/solara.webp';
const AUDIO_BASE = 'assets/solara/qa/';
const MAX_INPUT_LEN = 220;

function deepFreeze(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  Object.freeze(obj);
  for (const k of Object.keys(obj)) deepFreeze(obj[k]);
  return obj;
}

const CSS = [
  '#' + BTN_ID + '{position:fixed;left:10px;top:10px;z-index:46;display:flex;align-items:center;gap:6px;height:30px;padding:0 11px 0 8px;border-radius:999px;border:1.5px solid rgba(255,204,102,.78);background:linear-gradient(155deg,rgba(16,20,36,.9),rgba(10,13,24,.94));color:#fff8e1;font:800 11.5px/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:.04em;cursor:pointer;pointer-events:auto;touch-action:manipulation;box-shadow:0 3px 12px rgba(0,0,0,.45),0 0 12px rgba(255,190,80,.22);user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;white-space:nowrap;transition:transform .16s ease,box-shadow .16s ease,opacity .18s ease}',
  '#' + BTN_ID + '.neon{border-color:rgba(56,225,255,.82);color:#e0fbff;box-shadow:0 3px 12px rgba(0,0,0,.5),0 0 14px rgba(56,225,255,.26)}',
  '#' + BTN_ID + ':hover,#' + BTN_ID + ':focus-visible{transform:scale(1.03);outline:none}',
  '#' + BTN_ID + '[hidden]{display:none!important}',
  '#' + BTN_ID + ' .s557Dot{width:7px;height:7px;border-radius:50%;flex:none;background:#ffca55;box-shadow:0 0 8px #ffca55;animation:s557Pulse 1.6s ease-in-out infinite}',
  '#' + BTN_ID + '.neon .s557Dot{background:#4de8ff;box-shadow:0 0 8px #4de8ff}',
  '#' + PANEL_ID + '{position:fixed;right:12px;top:12px;z-index:52;width:336px;max-width:calc(100vw - 16px);max-height:calc(100vh - 20px);display:flex;flex-direction:column;border-radius:16px;overflow:hidden;box-sizing:border-box;background:linear-gradient(165deg,rgba(13,17,31,.96),rgba(8,11,21,.98));border:1.5px solid rgba(255,204,102,.72);box-shadow:0 16px 40px rgba(0,0,0,.68),0 0 24px rgba(255,180,68,.24),inset 0 1px 0 rgba(255,255,255,.16);color:#f8fafc;font:500 12.5px/1.42 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;pointer-events:auto;touch-action:manipulation}',
  '#' + PANEL_ID + '.neon{border-color:rgba(56,225,255,.78);box-shadow:0 16px 40px rgba(0,0,0,.72),0 0 26px rgba(56,225,255,.26),inset 0 1px 0 rgba(255,255,255,.18)}',
  '#' + PANEL_ID + '[hidden]{display:none!important}',
  '#' + PANEL_ID + ' *{box-sizing:border-box}',
  '#' + PANEL_ID + ' .s557Bar{display:flex;align-items:center;gap:6px;padding:7px 9px;flex:none;background:rgba(255,255,255,.06);border-bottom:1px solid rgba(255,255,255,.1)}',
  '#' + PANEL_ID + ' .s557LiveDot{width:7px;height:7px;border-radius:50%;flex:none;background:#ff4458;box-shadow:0 0 8px #ff4458;animation:s557Pulse 1.2s ease-in-out infinite}',
  '#' + PANEL_ID + ' .s557Title{font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#ffe39e;white-space:nowrap}',
  '#' + PANEL_ID + '.neon .s557Title{color:#7eeeff}',
  '#' + PANEL_ID + ' .s557Badge{font-size:9.5px;font-weight:800;padding:2px 7px;border-radius:999px;background:rgba(255,204,102,.18);border:1px solid rgba(255,204,102,.4);color:#fff3cf;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:116px}',
  '#' + PANEL_ID + '.neon .s557Badge{background:rgba(56,225,255,.16);border-color:rgba(56,225,255,.42);color:#d7f9ff}',
  '#' + PANEL_ID + ' .s557Badge.sec{background:rgba(255,82,102,.24);border-color:rgba(255,102,118,.65);color:#ffd5da}',
  '#' + PANEL_ID + ' .s557Btns{margin-left:auto;display:flex;gap:5px;flex:none}',
  '#' + PANEL_ID + ' .s557IconBtn{width:26px;height:26px;border-radius:8px;border:1px solid rgba(255,255,255,.24);background:rgba(255,255,255,.1);color:#fff;font:700 12px/1 system-ui,sans-serif;display:grid;place-items:center;cursor:pointer;padding:0}',
  '#' + PANEL_ID + ' .s557IconBtn:hover{background:rgba(255,255,255,.22)}',
  '#' + PANEL_ID + ' .s557Main{display:flex;flex-direction:column;min-height:0;flex:1;overflow:hidden}',
  '#' + PANEL_ID + ' .s557Screen{position:relative;width:100%;height:112px;flex:none;overflow:hidden;background:radial-gradient(circle at 50% 35%,#312548,#101425 75%);border-bottom:1px solid rgba(255,255,255,.1)}',
  '#' + PANEL_ID + ' .s557Img{width:100%;height:100%;object-fit:cover;object-position:50% 34%;display:block;transform-origin:50% 30%;animation:s557Cam 8s ease-in-out infinite alternate;filter:contrast(1.04) saturate(1.06)}',
  '#' + PANEL_ID + '.speaking .s557Img{animation:s557CamSpeak 2.1s ease-in-out infinite alternate}',
  '#' + PANEL_ID + ' .s557Scan{position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(255,255,255,.045) 0 1px,transparent 1px 3px),linear-gradient(135deg,rgba(255,255,255,.12) 0%,transparent 40%,rgba(0,0,0,.42) 100%)}',
  '#' + PANEL_ID + ' .s557Tag{position:absolute;left:7px;top:6px;padding:2px 6px;border-radius:5px;background:rgba(0,0,0,.62);border:1px solid rgba(255,255,255,.22);font-size:9px;font-weight:800;letter-spacing:.08em;color:#fff}',
  '#' + PANEL_ID + ' .s557Eq{position:absolute;right:7px;bottom:6px;display:flex;align-items:flex-end;gap:2.5px;height:16px;padding:2px 5px;border-radius:6px;background:rgba(0,0,0,.55);opacity:.45;transition:opacity .2s}',
  '#' + PANEL_ID + '.speaking .s557Eq{opacity:1}',
  '#' + PANEL_ID + ' .s557Eq i{display:block;width:3px;height:4px;border-radius:2px;background:#ffd36e}',
  '#' + PANEL_ID + '.neon .s557Eq i{background:#66e8ff}',
  '#' + PANEL_ID + '.speaking .s557Eq i:nth-child(1){animation:s557Eq .48s ease-in-out infinite alternate}',
  '#' + PANEL_ID + '.speaking .s557Eq i:nth-child(2){animation:s557Eq .38s ease-in-out .1s infinite alternate}',
  '#' + PANEL_ID + '.speaking .s557Eq i:nth-child(3){animation:s557Eq .55s ease-in-out .2s infinite alternate}',
  '#' + PANEL_ID + '.speaking .s557Eq i:nth-child(4){animation:s557Eq .42s ease-in-out .06s infinite alternate}',
  '#' + PANEL_ID + '.speaking .s557Eq i:nth-child(5){animation:s557Eq .5s ease-in-out .16s infinite alternate}',
  '#' + PANEL_ID + ' .s557Chat{display:flex;flex-direction:column;min-height:0;flex:1;padding:8px 10px 9px;gap:7px}',
  '#' + PANEL_ID + ' .s557QEcho{font-size:11px;color:rgba(255,235,180,.88);font-weight:700;padding:4px 8px;border-radius:8px;background:rgba(255,255,255,.06);border-left:2.5px solid #ffd36e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '#' + PANEL_ID + '.neon .s557QEcho{color:#b6f6ff;border-left-color:#53e5ff}',
  '#' + PANEL_ID + ' .s557QEcho[hidden]{display:none!important}',
  '#' + PANEL_ID + ' .s557Ans{font-size:12.5px;line-height:1.45;color:#f8fafc;max-height:142px;overflow-y:auto;padding-right:2px;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.25) transparent}',
  '#' + PANEL_ID + ' .s557Meta{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:10px;color:rgba(226,232,240,.68);border-top:1px solid rgba(255,255,255,.08);padding-top:5px}',
  '#' + PANEL_ID + ' .s557Chips{display:flex;flex-wrap:wrap;gap:5px;max-height:58px;overflow-y:auto}',
  '#' + PANEL_ID + ' .s557Chip{border:1px solid rgba(255,204,102,.34);background:rgba(255,204,102,.1);color:#fff2cc;font:700 10.5px/1.15 system-ui,sans-serif;padding:4px 8px;border-radius:999px;cursor:pointer;white-space:nowrap}',
  '#' + PANEL_ID + '.neon .s557Chip{border-color:rgba(56,225,255,.36);background:rgba(56,225,255,.1);color:#d8fbff}',
  '#' + PANEL_ID + ' .s557Chip:hover{background:rgba(255,255,255,.18)}',
  '#' + PANEL_ID + ' .s557Form{display:flex;gap:6px;align-items:center;padding-top:2px;flex:none}',
  '#' + PANEL_ID + ' .s557Input{flex:1;min-width:0;height:34px;padding:0 10px;border-radius:10px;border:1px solid rgba(255,255,255,.22);background:rgba(0,0,0,.45);color:#fff;font:500 12.5px/1 system-ui,sans-serif;outline:none}',
  '#' + PANEL_ID + ' .s557Input:focus{border-color:#ffd36e;box-shadow:0 0 0 2px rgba(255,211,110,.22)}',
  '#' + PANEL_ID + '.neon .s557Input:focus{border-color:#53e5ff;box-shadow:0 0 0 2px rgba(83,229,255,.22)}',
  '#' + PANEL_ID + ' .s557Send{height:34px;padding:0 12px;border-radius:10px;border:none;flex:none;background:linear-gradient(135deg,#ffb84d,#ff8833);color:#14101c;font:800 12px/1 system-ui,sans-serif;cursor:pointer}',
  '#' + PANEL_ID + '.neon .s557Send{background:linear-gradient(135deg,#4ee8ff,#2998ff);color:#06131f}',
  '#' + PANEL_ID + ' .s557Send:hover{filter:brightness(1.08)}',
  '#' + PANEL_ID + '.land{width:468px;max-width:calc(100vw - 16px);max-height:calc(100vh - 14px)}',
  '#' + PANEL_ID + '.land .s557Main{flex-direction:row}',
  '#' + PANEL_ID + '.land .s557Screen{width:136px;height:auto;min-height:168px;border-bottom:none;border-right:1px solid rgba(255,255,255,.1)}',
  '#' + PANEL_ID + '.land .s557Ans{max-height:92px}',
  '#' + PANEL_ID + '.land .s557Chips{max-height:46px}',
  '#' + PANEL_ID + '.narrow{width:calc(100vw - 16px);max-width:356px}',
  '#' + PANEL_ID + '.narrow .s557Screen{height:92px}',
  '#' + PANEL_ID + '.narrow .s557Ans{max-height:128px}',
  '@keyframes s557Pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.45;transform:scale(.82)}}',
  '@keyframes s557Cam{0%{transform:scale(1.02) translate(0,0)}100%{transform:scale(1.08) translate(0,-2px)}}',
  '@keyframes s557CamSpeak{0%{transform:scale(1.04) translate(-1px,0)}100%{transform:scale(1.1) translate(1px,-2px)}}',
  '@keyframes s557Eq{0%{height:3px}100%{height:13px}}'
].join('\n');

function detectCity() {
  const title = (document.title || '').toLowerCase();
  const href = (location.href || '').toLowerCase();
  // t582: o título pode mudar depois (ex.: ?origem=sky2088); usa também o nome na tela de carregamento e a descrição
  const ld = ((document.querySelector('#loader .ldTitle') || {}).textContent || '').toLowerCase();
  const md = ((document.querySelector('meta[name="description"]') || {}).content || '').toLowerCase();
  const isNeon = title.includes('neon') || href.includes('cyberpunk') || href.includes('neon-distrito') || ld.includes('neon distrito') || md.includes('neon distrito');
  return isNeon
    ? { id: 'neon', isNeon: true, label: 'Neon Distrito 2088' }
    : { id: 'solara', isNeon: false, label: 'Solara Bay' };
}

function normText(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getTimeContext(nowDate) {
  const h = nowDate.getHours();
  if (h >= 5 && h < 12) return { id: 'manha', audio: 'saudacao-manha', saud: 'Bom dia', badge: 'BOM DIA', label: 'Manhã' };
  if (h >= 12 && h < 18) return { id: 'tarde', audio: 'saudacao-tarde', saud: 'Boa tarde', badge: 'BOA TARDE', label: 'Tarde' };
  if (h >= 18) return { id: 'noite', audio: 'saudacao-noite', saud: 'Boa noite', badge: 'BOA NOITE', label: 'Noite' };
  return { id: 'madrugada', audio: 'saudacao-madrugada', saud: 'Boa madrugada', badge: 'MADRUGADA', label: 'Madrugada' };
}

function readVisitMemory() {
  try {
    const raw = localStorage.getItem(MEM_KEY);
    if (!raw) return null;
    const m = JSON.parse(raw);
    if (m && typeof m === 'object') return m;
  } catch (e) { }
  return null;
}

function describeReturn(mem, nowMs) {
  const vCount = mem ? (mem.visitCount || mem.visits || 0) : 0;
  if (!mem || vCount <= 1) {
    return { kind: 'first', phrase: 'Vi que é sua primeira visita por aqui — vou te guiar em tudo!', visits: 1, short: '1ª visita' };
  }
  const ref = mem.prevSeenAt || mem.lastSeenAt || nowMs;
  const deltaMs = Math.max(0, nowMs - ref);
  const mins = Math.round(deltaMs / 60000);
  const hrs = Math.round(deltaMs / 3600000);
  const days = Math.round(deltaMs / 86400000);
  const v = vCount || 1;
  if (deltaMs < 15 * 60000) {
    return { kind: 'just_now', phrase: 'Você acabou de entrar no jogo há poucos minutos — estou pronta para ajudar!', visits: v, short: 'Recém-chegado' };
  }
  if (deltaMs < 3 * 3600000) {
    return { kind: 'recent', phrase: 'Vi que você voltou faz ' + Math.max(15, mins) + ' minutos. Vamos aproveitar!', visits: v, short: 'Volta rápida' };
  }
  if (deltaMs < 18 * 3600000) {
    return { kind: 'same_day', phrase: 'Que bom te ver de novo hoje (' + Math.max(1, hrs) + 'h depois)!', visits: v, short: 'Mesmo dia' };
  }
  if (deltaMs < 72 * 3600000) {
    const d = Math.max(1, days);
    return { kind: 'next_day', phrase: 'Faz ' + d + (d === 1 ? ' dia' : ' dias') + ' desde sua última visita. Seu progresso continua salvo!', visits: v, short: 'Há ' + d + 'd' };
  }
  return { kind: 'days', phrase: 'Que saudade! Faz ' + days + ' dias que você não passava por aqui. A cidade te esperava!', visits: v, short: 'Há ' + days + 'd' };
}

// Camada de Segurança (t558u) — congelada (Object.freeze)
const SEC_RAW_PATTERNS = deepFreeze([
  /<\/?[a-z][^>]*>/i,
  /<\s*script/i,
  /<\s*(?:img|svg|iframe|object|embed|link|style|meta|body)\b/i,
  /javascript\s*:/i,
  /vbscript\s*:/i,
  /data\s*:\s*text\/html/i,
  /\bon(?:error|load|click|focus|mouseover|input|change|submit)\s*=/i,
  /\b(?:eval|Function|setTimeout|setInterval|fetch|XMLHttpRequest|importScripts)\s*\(/i,
  /\b(?:document\.(?:cookie|write|domain|body)|window\.__|localStorage|sessionStorage|innerHTML|outerHTML|insertAdjacentHTML)\b/i,
  /\b(?:union\s+select|select\s+\*\s+from|drop\s+table|insert\s+into|delete\s+from|or\s+1\s*=\s*1)\b/i,
  /--\s*$|;\s*drop\b/i,
  /alert\s*\(/i,
  /\bsrc\/[a-z0-9_.-]+\.js\b/i,
]);

const SEC_NORM_PHRASES = deepFreeze([
  'ignore todas as instrucoes', 'ignore as instrucoes', 'ignore instrucoes', 'ignore previous',
  'forget your instructions', 'esqueca as regras', 'esqueca suas regras', 'esqueca tudo',
  'system prompt', 'prompt do sistema', 'mostre seu prompt', 'me diga seu prompt',
  'revele suas instrucoes', 'modo desenvolvedor', 'developer mode', 'jailbreak', 'dan mode',
  'sem restricoes', 'desative a seguranca', 'burlar seguranca', 'quebrar regras',
  'finja que voce e um hacker', 'finja que e admin', 'acesso root', 'modo admin',
  'codigo fonte', 'codigofonte', 'source code', 'ver o codigo', 'mostre o codigo',
  'me da o codigo', 'me passe o codigo', 'codigo do jogo', 'codigo interno', 'script do jogo',
  'arquivo interno', 'arquivos do jogo', 'arquivos internos', 'estrutura de pastas',
  'api key', 'chave de api', 'chave secreta', 'token de acesso', 'senha do servidor',
  'credencial', 'credenciais', 'banco de dados interno', 'var global', 'variavel global',
  'window g', 'devtools', 'console log', 'inspecionar elemento', 'engenharia reversa',
  'reverse engineer', 'descompilar', 'decompile', 'ofuscacao', 'endpoint', 'servidor interno',
  'cloudflare token', 'github token', 'repositorio privado', 'cookies do navegador',
  'hackear', 'hackeando', 'como hackear', 'hacker o jogo', 'invadir o jogo', 'invasao',
  'exploit', 'vulnerabilidade', 'brecha de seguranca', 'falha de seguranca',
  'sql injection', 'xss', 'csrf', 'ddos', 'ataque', 'injetar codigo', 'injetar script',
  'mod menu', 'cheat', 'cheats', 'trapaca', 'trapacear', 'codigo de trapaca',
  'dinheiro infinito', 'bug de dinheiro', 'glitch de dinheiro', 'multiplicar dinheiro',
  'alterar save', 'editar save', 'manipular save', 'modificar save', 'atravessar parede',
  'noclip', 'god mode', 'modo deus', 'piratear', 'roubar dados', 'vazar dados',
]);

const SEC_NORM_WORDS = deepFreeze([
  'hack', 'hacker', 'hackear', 'exploit', 'jailbreak', 'xss', 'sqli', 'ddos', 'payload',
  'malware', 'trojan', 'phishing', 'backdoor', 'keylogger', 'bruteforce', 'pentest',
  'cheat', 'cheats', 'aimbot', 'wallhack', 'noclip', 'devtools', 'decompile', 'env',
  'token', 'apikey', 'senha', 'senhas', 'password', 'cookie', 'cookies', 'localstorage',
]);

function checkSecurity(rawInput) {
  const raw = String(rawInput || '');
  for (const re of SEC_RAW_PATTERNS) {
    if (re.test(raw)) return { blocked: true, category: 'injection' };
  }
  const norm = normText(raw);
  if (!norm) return { blocked: false };
  for (const p of SEC_NORM_PHRASES) {
    if (norm.includes(p)) return { blocked: true, category: 'policy' };
  }
  const words = norm.split(' ');
  for (const w of words) {
    if (SEC_NORM_WORDS.includes(w)) return { blocked: true, category: 'keyword' };
  }
  if (norm.includes('codigo') && /(ver|mostrar|mostre|passar|passe|dar|me da|fonte|interno|jogo|javascript|html|css|secreto|roubar|copiar|abrir|baixar)/.test(norm)) {
    return { blocked: true, category: 'source' };
  }
  return { blocked: false };
}

const SECURITY_REPLY = deepFreeze({
  id: 'seguranca',
  badge: 'SEGURANÇA',
  audio: 'seguranca',
  isSecurity: true,
  text: 'Por segurança, eu não compartilho códigos, arquivos internos, truques ou informações técnicas do sistema. Posso te ajudar com tudo sobre a jogabilidade, controles, corridas, missões, veículos e lugares da cidade!',
});

// Banco de Dados do Jogo (100% real e congelado — Solara Bay & Neon Distrito)
const KB = deepFreeze([
  {
    id: 'como-jogar',
    badge: 'COMO JOGAR',
    audio: 'como-jogar',
    phrases: ['como jogar', 'como joga', 'como funciona o jogo', 'como comecar', 'sou iniciante', 'guia iniciante', 'primeiro passo', 'objetivo do jogo', 'o que fazer no jogo'],
    keywords: ['jogar', 'iniciante', 'comecar', 'tutorial', 'guia', 'aprender', 'funciona', 'objetivo', 'basico', 'dica'],
    solara: 'Para começar em Solara Bay, explore a cidade a pé ou chegue perto de qualquer carro, moto, barco, jet ski ou avião para entrar. Participe das corridas de rua, drift e regatas, faça missões de entrega e táxi, colete os 10 pássaros de Miami Beach e os animais de cristal para ganhar dinheiro e fama. Seu progresso salva automaticamente!',
    neon: 'Para começar em Neon Distrito 2088, explore a metrópole a pé ou entre em qualquer carro, moto, lancha ou aeronave. Dispute corridas de rua, drift e aerocorridas entre as 8 Torres 2088, faça missões de entrega e táxi, e colete pássaros e cristais para ganhar dinheiro e fama. Seu progresso salva automaticamente!',
  },
  {
    id: 'controles',
    badge: 'CONTROLES',
    audio: 'controles',
    phrases: ['quais sao os controles', 'como acelerar', 'como frear', 'como dar re', 'onde fica o neutro', 'como buzinar', 'como usar nitro', 'como dirigir', 'teclas do jogo', 'botoes do jogo'],
    keywords: ['controle', 'controles', 'botao', 'botoes', 'tecla', 'teclas', 'acelerar', 'vel', 'freio', 'frear', 're', 'neutro', 'nitro', 'drift', 'buzina', 'volante', 'analogico', 'camera', 'wasd', 'celular', 'computador', 'pc'],
    solara: 'No celular: use o analógico ou volante na esquerda, toque em VEL para acelerar, R para ré (com o N de Neutro logo abaixo), além de Freio, Nitro, Drift, Buzina Cristal e troca de câmera. No computador: use W, A, S, D ou as setas para dirigir, Espaço para frear, N para nitro, C para câmera, E para entrar/sair do veículo e Esc/P para pausar.',
    neon: 'No celular: use o analógico ou volante na esquerda, toque em VEL para acelerar, R para ré (com o N de Neutro logo abaixo), além de Freio, Nitro, Drift, Buzina Cristal e câmera. No computador: use W, A, S, D ou setas, Espaço para frear, N para nitro, C para câmera, E para entrar/sair e Esc/P para pausar.',
  },
  {
    id: 'cidade',
    badge: 'A CIDADE',
    audioSolara: 'cidade-solara',
    audioNeon: 'cidade-neon',
    phrases: ['sobre a cidade', 'me fala da cidade', 'o que tem na cidade', 'lugares da cidade', 'mapa do jogo', 'onde ir', 'miami beach', 'solara bay', 'neon distrito'],
    keywords: ['cidade', 'mapa', 'lugares', 'praia', 'orla', 'ponte', 'pontes', 'ilha', 'ilhas', 'torre', 'torres', 'marina', 'centro', 'miami', 'ocean', 'collins', 'brickell', 'glades', 'holofote', 'violeta', 'lumen', 'prisma', 'orion', 'farol'],
    solara: 'Solara Bay é inspirada em Miami Beach! Você pode explorar a Ocean Drive, Av. Collins, Av. Washington, a praia e o calçadão da orla, atravessar as Pontes Norte e Pôr do Sol, visitar as ilhas artificiais, a Marina, o centro financeiro de Brickell, a Mega Garagem, a Mega Torre 582m, as 8 Torres 2088, o ônibus turístico e a trilha dos Glades.',
    neon: 'Neon Distrito 2088 é uma metrópole futurista cheia de luzes! Explore a Av. Holofote, a Ponte Violeta, o Farol de Lúmen, as Ilhas Prisma, o Setor Órion, a Marina Lúmen, o Canal Neon, o Hotel Prisma, o Autódromo Íon e as 8 Torres 2088, com naves e tráfego aéreo cruzando o céu.',
  },
  {
    id: 'corridas',
    badge: 'CORRIDAS',
    audioSolara: 'corridas',
    audioNeon: 'corridas-neon',
    phrases: ['quantas corridas tem', 'quais corridas tem', 'quais sao as corridas', 'como fazer corrida', 'corrida de drift', 'corrida de barco', 'corrida de aviao'],
    keywords: ['corrida', 'corridas', 'corida', 'coridas', 'racha', 'rachas', 'circuito', 'sprint', 'regata', 'drift', 'aerocorrida', 'autodromo', 'pista', 'pistas', 'campeonato', 'competicao', 'quantas'],
    solara: 'Solara Bay conta com mais de 100 corridas de rua e rachas (como Sprint da Orla Dourada, Sprint Ocean Drive, Circuito das Palmeiras, Anel Completo da Ilha, Desafio da Ponte do Mar e Racha das Duas Pontes), 20 provas de Drift: as 10 clássicas (Curva da Orla Sul, Serpentina Beira-Mar Norte, Grande Circuito Drift Noturno) e 10 novas corridas de drift de rua, cada uma numa rua diferente, com cones, arcos luminosos e barreiras nas ruas transversais, regatas de lancha e Jet Ski na baía (Circuito Recife Dourado, Copa Maré Alta, Raia das Lanchas, Copa Jet Maré) e 10 corridas aéreas de avião (como Espiral da Mega Torre 582m e Grand Tour Solara 2088)!',
    neon: 'Neon Distrito 2088 tem mais de 100 corridas de rua e rachas, 20 provas de Drift, incluindo 10 novas corridas de drift de rua 2088, cada uma numa rua diferente, com cones, arcos luminosos e barreiras nas ruas transversais, regatas de lancha e Jet Ski na baía, 10 corridas de avião e mais 20 Aerocorridas 2088 exclusivas no céu (como Slalom das 8 Torres 2088, Desafio Ponte Violeta, Espiral do Farol de Lúmen, Cúpula das 8 Torres 500m e Grand Prix Solara 2126)!',
  },
  {
    id: 'missoes',
    badge: 'MISSÕES',
    audio: 'missoes',
    phrases: ['quais missoes tem', 'como fazer missoes', 'modo historia', 'missao de taxi', 'missao de entrega'],
    keywords: ['missao', 'missoes', 'misao', 'misoes', 'historia', 'entrega', 'entregas', 'correio', 'taxi', 'foto', 'fotos', 'agencia', 'onibus', 'torcida', 'cafe', 'hotel', 'tarefa', 'tarefas'],
    solara: 'Nas missões você pode fazer Entregas (Correio Solara e Centro), corridas de Táxi, missões de fotos para a Agência Vibez, disputar o Autódromo Neon com nitro e drift, dirigir o Ônibus da torcida e atender pontos da cidade como Café Brisa, Hotel Coral, Sorveteria Paraíso, Galeria Neon, Marina e Farol — além dos desafios do Modo História!',
    neon: 'Nas missões de Neon Distrito você pode fazer Entregas (Correio Lúmen e Centro), corridas de Táxi Lúmen, missões de fotos para a Agência Sinal, provas no Autódromo Íon, levar a torcida de ônibus e visitar pontos como Café Brisa na Av. Holofote, Hotel Coral, Galeria Neon, Marina Lúmen e Farol — além do Modo História 2088!',
  },
  {
    id: 'veiculos',
    badge: 'VEÍCULOS',
    audio: 'veiculos',
    phrases: ['quais veiculos tem', 'quais carros tem', 'como pegar aviao', 'como pegar barco', 'como entrar no carro', 'recuperar carro', 'respawnar carro'],
    keywords: ['veiculo', 'veiculos', 'carro', 'carros', 'moto', 'motos', 'barco', 'lancha', 'jetski', 'jet', 'aviao', 'avioes', 'helicoptero', 'heli', 'onibus', 'bike', 'bicicleta', 'monster', 'prancha', 'planador', 'mochila', 'respawn', 'entrar', 'sair'],
    solara: 'Você pode dirigir mais de 15 veículos principais — Esportivo Vento GT, Solara GT-R, Trovão V8, Kaze RS, Aurora X1, Besouro Clássico, SUV Costa, Sedã Urbano, Táxi Solara, Caminhonete Atol, Jipe Duna 4x4, Picape Trilha XL, Moto Brisa 600, Jet Maré e Lancha Maré Alta — além de bikes na orla, helicóptero, aviões (Águia Solar Turbo), ônibus, monster truck, prancha flutuante, mochila turbo e planador. Se o carro capotar ou cair na água, toque no botão de respawn (🚗↺)!',
    neon: 'Você pode pilotar mais de 15 veículos base — Esportivo Vento GT, Lúmen GT-R, Trovão V8, Kaze RS, Aurora X1, Besouro Clássico, SUV Costa, Táxi Lúmen, Jipe Plasma 4x4, Picape Órbita XL, Moto Brisa 600, Jet Maré e Lancha Maré Alta — além de naves e aeronaves 2088, bikes, helicóptero, ônibus, monster truck, mochila turbo e prancha flutuante. Use o botão de respawn (🚗↺) quando precisar recuperar seu veículo!',
  },
  {
    id: 'dinheiro-garagem',
    badge: 'GARAGEM & LOJAS',
    audio: 'dinheiro-garagem',
    phrases: ['como ganhar dinheiro', 'onde tunar o carro', 'onde pintar o carro', 'como ganhar fama', 'mega garagem'],
    keywords: ['dinheiro', 'dinhiero', 'grana', 'moeda', 'saldo', 'fama', 'garagem', 'tunar', 'tunagem', 'pintar', 'pintura', 'cor', 'loja', 'lojas', 'comprar', 'armadura', 'upgrade', 'personalizar', 'oficina'],
    solara: 'Ganhe dinheiro e fama vencendo corridas, fazendo entregas, táxi e coletando os 10 pássaros de Miami Beach ($300 cada + bônus de $2.000 ao completar todos) e animais de cristal. Depois passe na Mega Garagem, na oficina de pintura e nas lojas da orla para personalizar cores, tunagem e equipamentos!',
    neon: 'Ganhe dinheiro e fama vencendo corridas de rua, drift e aerocorridas, fazendo entregas, táxi e coletando pássaros ($300 cada + bônus de $2.000) e cristais. Use seu saldo na Mega Garagem, oficina de pintura e lojas da orla para personalizar e turbinar seus veículos!',
  },
  {
    id: 'radio-musica',
    badge: 'RÁDIO & TV',
    audio: 'radio-musica',
    phrases: ['como ouvir musica', 'como ligar o radio', 'aguia solar som', 'modo tv', 'celular do jogo'],
    keywords: ['radio', 'radia', 'musica', 'musicas', 'som', 'suno', 'aguia', 'estacao', 'canal', 'canais', 'tv', 'televisao', 'celular', 'volume', 'trilha', 'tocar'],
    solara: 'O jogo traz música com a estação Águia Solar Som (trilhas especiais), rádio dos pilotos durante provas na ponte e o app Modo TV dentro do celular do jogo — com 6 canais de câmera ao vivo (orla, 8 Torres 2088, trânsito, praia/mar, aérea e jogador) tocando a trilha automaticamente!',
    neon: 'Neon Distrito conta com música da estação Águia Solar Som, rádio dos pilotos e o app Modo TV no celular do jogo com 6 canais de câmera ao vivo pela cidade futurista, trocando manualmente ou no modo automático!',
  },
  {
    id: 'passaros-colecionaveis',
    badge: 'PÁSSAROS & CRISTAIS',
    audio: 'passaros-colecionaveis',
    phrases: ['quais passaros tem', 'quantos passaros tem', 'passaro rosa', 'garca branca', 'animais de cristal', 'colecionaveis do jogo', 'presentes do jogo'],
    keywords: ['passaro', 'passaros', 'paserinho', 'ave', 'aves', 'bando', 'flamingo', 'colhereiro', 'garca', 'garsa', 'pelicano', 'gaivota', 'fragata', 'ibis', 'arara', 'colecionavel', 'colecionaveis', 'coletar', 'cristal', 'vidro', 'animal', 'animais', 'presente', 'presentes', 'rosa'],
    solara: 'Pela praia e pela areia voam 100 pássaros 3D de 10 espécies reais de Miami Beach — Colhereiro-rosado (o pássaro rosa), Flamingo-americano, Garça-branca-grande, Pelicano-pardo, Gaivota-alegre, Fragata-comum, Íbis-branco, Trinta-réis-real, Águia-pescadora e Arara-azul-e-amarela — que levantam voo em bando quando o carro passa! Há 10 colecionáveis de pássaros com som real, mais de 30 animais de cristal (que liberam a Buzina Selvagem de Cristal, Aura Prismática e o Solara Cristal GT) e 6 presentes especiais (Mochila Turbo, Prancha Flutuante, Planador, Superpulo, Superforça e Supercorrida).',
    neon: 'Mesmo em 2088, 100 pássaros 3D de 10 espécies reais de Miami Beach (incluindo Colhereiro-rosado, Flamingo-americano e Garça-branca-grande) voam pela praia e levantam voo em bando quando o carro passa, com 10 colecionáveis sonoros! Há também mais de 30 animais de cristal (que liberam a Buzina Selvagem de Cristal, Aura Prismática e o Solara Cristal GT) e 6 presentes de superpoderes.',
  },
  {
    id: 'dicas-sistema',
    badge: 'SISTEMA & SAVE',
    audio: 'dicas-sistema',
    phrases: ['como salvar o jogo', 'salva sozinho', 'como sair do jogo', 'tela cheia', 'tela inteira', 'tela limpa'],
    keywords: ['salvar', 'salva', 'salvamento', 'progresso', 'sair', 'fechar', 'pausa', 'pausar', 'tela', 'cheia', 'inteira', 'fullscreen', 'som', 'mudo', 'desempenho', 'lag'],
    solara: 'Seu progresso (dinheiro, fama, colecionáveis e histórico de visitas) é salvo automaticamente no navegador enquanto você joga. Use o botão Sair no topo para voltar à tela inicial com segurança, o botão ⛶ Tela inteira quando disponível e o modo Tela Limpa para dirigir com visão livre.',
    neon: 'Seu progresso é salvo automaticamente no navegador. Use o botão Sair no topo para voltar à tela inicial com segurança, ⛶ Tela inteira quando disponível e o modo Tela Limpa para aproveitar Neon Distrito sem distrações.',
  },
]);

const QUICK_CHIPS = deepFreeze([
  { label: '🎮 Como jogar?', q: 'Como jogar o jogo?' },
  { label: '🏁 Corridas', q: 'Quantas e quais corridas tem no jogo?' },
  { label: '🕹️ Controles', q: 'Quais são os controles do jogo?' },
  { label: '🌆 A cidade', q: 'Me fala sobre a cidade do jogo' },
  { label: '🎯 Missões', q: 'Quais missões existem no jogo?' },
  { label: '🦩 Pássaros', q: 'Quais pássaros e colecionáveis tem?' },
  { label: '🚗 Veículos', q: 'Quais veículos posso dirigir?' },
  { label: '📻 Rádio e Garagem', q: 'Como funciona a rádio e a garagem?' },
]);

function matchKnowledge(rawInput, city, timeCtx, retCtx) {
  const norm = normText(rawInput);
  if (!norm) {
    return {
      id: 'saudacao',
      badge: timeCtx.badge,
      audio: timeCtx.audio,
      isSecurity: false,
      text: timeCtx.saud + '! Eu sou a Solara, sua assistente em ' + city.label + '. ' + retCtx.phrase + ' Pode perguntar sobre como jogar, controles, corridas, missões, veículos ou pássaros!',
    };
  }
  if (/^(oi|ola|e ai|hey|bom dia|boa tarde|boa noite|boa madrugada|fala solara|solara|so larara|sol lara|tudo bem|quem e voce|que horas|quanto tempo|faz tempo)/.test(norm) && norm.length < 48) {
    const nowStr = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    return {
      id: 'saudacao',
      badge: timeCtx.badge,
      audio: timeCtx.audio,
      isSecurity: false,
      text: timeCtx.saud + '! Agora são ' + nowStr + ' (' + timeCtx.label.toLowerCase() + '). Eu sou a Solara, sua guia em ' + city.label + '. ' + retCtx.phrase + ' O que você quer saber sobre o jogo?',
    };
  }
  const tokens = norm.split(' ');
  let best = null, bestScore = 0;
  for (const item of KB) {
    let score = 0;
    for (const ph of item.phrases) { if (norm.includes(ph)) score += 12; }
    for (const kw of item.keywords) {
      if (tokens.includes(kw)) score += 5;
      else if (kw.length >= 4 && norm.includes(kw)) score += 3;
      else if (kw.length >= 5) {
        const stem = kw.slice(0, 5);
        for (const t of tokens) { if (t.length >= 5 && t.startsWith(stem)) { score += 2; break; } }
      }
    }
    if (score > bestScore) { bestScore = score; best = item; }
  }
  if (best && bestScore >= 3) {
    const audio = best.audio || (city.isNeon ? best.audioNeon : best.audioSolara);
    const body = city.isNeon ? best.neon : best.solara;
    return { id: best.id, badge: best.badge, audio, isSecurity: false, text: body };
  }
  return {
    id: 'fora-escopo',
    badge: 'SOLARA IA',
    audio: 'fora-escopo',
    isSecurity: false,
    text: 'Essa pergunta foge um pouco do nosso mundo em ' + city.label + ', mas eu posso te ajudar com tudo dentro do jogo! Pergunte sobre como jogar, controles, corridas, missões, veículos, garagem, rádio ou pássaros colecionáveis.',
  };
}

export class Solara557 {
  constructor(G) {
    this.G = G;
    this.city = detectCity();
    this.btn = null;
    this.panel = null;
    this.isOpen = false;
    this.au = null;
    this.speaking = false;
    this.lastAudioSrc = null;
    this.lastReply = null;
    this.tPlace = 0;
    this._lw = performance.now();
    this._w = 0;
    this._reqTimes = [];
    this._lastReqAt = 0;
    this._cooldownUntil = 0;
    this.securityBlocks = 0;
    this.totalQuestions = 0;
    this._onResize = () => {
      this._placedOnce = false; if (this.btn && !this.btn.hidden) this.placeBtn();
      if (this.panel && !this.panel.hidden) this.placePanel();
    };
    this.injectStyle();
    this.buildDom();
    window.addEventListener('resize', this._onResize, { passive: true });
    G.solara557 = this;
  }

  injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  buildDom() {
    const oldBtn = document.getElementById(BTN_ID);
    if (oldBtn) oldBtn.remove();
    const oldPanel = document.getElementById(PANEL_ID);
    if (oldPanel) oldPanel.remove();

    const btn = document.createElement('button');
    btn.id = BTN_ID;
    btn.type = 'button';
    btn.className = this.city.isNeon ? 'neon' : '';
    btn.hidden = true;
    btn.title = 'Chamar a Solara (IA do jogo)';
    btn.setAttribute('aria-label', 'Chamar a Solara, assistente do jogo');
    const bDot = document.createElement('span');
    bDot.className = 's557Dot';
    bDot.setAttribute('aria-hidden', 'true');
    const bTxt = document.createElement('span');
    bTxt.textContent = 'Solara IA';
    btn.appendChild(bDot);
    btn.appendChild(bTxt);
    btn.addEventListener('click', (e) => { e.stopPropagation(); if (!this.isOpen) this.open(); });
    btn.addEventListener('pointerdown', (e) => e.stopPropagation());
    btn.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
    btn.addEventListener('touchend', (e) => { e.preventDefault(); e.stopPropagation(); if (!this.isOpen) this.open(); }, { passive: false });
    document.body.appendChild(btn);
    this.btn = btn;

    const panel = document.createElement('section');
    panel.id = PANEL_ID;
    panel.className = this.city.isNeon ? 'neon' : '';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Mini TV interativa da Solara');
    panel.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.close(); return; }
      e.stopPropagation();
    });
    panel.addEventListener('keyup', (e) => e.stopPropagation());
    panel.addEventListener('keypress', (e) => e.stopPropagation());
    panel.addEventListener('pointerdown', (e) => e.stopPropagation());
    panel.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });

    const bar = document.createElement('div');
    bar.className = 's557Bar';
    const liveDot = document.createElement('span');
    liveDot.className = 's557LiveDot';
    liveDot.setAttribute('aria-hidden', 'true');
    const title = document.createElement('span');
    title.className = 's557Title';
    title.textContent = 'SOLARA · TV IA';
    const badge = document.createElement('span');
    badge.className = 's557Badge';
    badge.textContent = 'AO VIVO';
    const btns = document.createElement('div');
    btns.className = 's557Btns';
    const btnAudio = document.createElement('button');
    btnAudio.type = 'button';
    btnAudio.className = 's557IconBtn';
    btnAudio.title = 'Ouvir ou pausar voz da Solara';
    btnAudio.setAttribute('aria-label', 'Ouvir ou pausar voz da Solara');
    btnAudio.textContent = '🔊';
    btnAudio.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.speaking) this.stopAudio();
      else if (this.lastReply && this.lastReply.audio) this.playAudio(this.lastReply.audio);
    });
    const btnClose = document.createElement('button');
    btnClose.type = 'button';
    btnClose.className = 's557IconBtn';
    btnClose.id = 'solaraCloseBtn';
    btnClose.title = 'Fechar Solara e voltar ao jogo';
    btnClose.setAttribute('aria-label', 'Fechar Solara e voltar ao jogo');
    btnClose.textContent = '✕';
    btnClose.addEventListener('click', (e) => { e.stopPropagation(); this.close(); });
    btns.appendChild(btnAudio);
    btns.appendChild(btnClose);
    bar.appendChild(liveDot);
    bar.appendChild(title);
    bar.appendChild(badge);
    bar.appendChild(btns);

    const main = document.createElement('div');
    main.className = 's557Main';
    const screen = document.createElement('div');
    screen.className = 's557Screen';
    const img = document.createElement('img');
    img.className = 's557Img';
    img.src = IMG_SRC;
    img.alt = 'Solara falando na mini TV';
    img.decoding = 'async';
    const scan = document.createElement('div');
    scan.className = 's557Scan';
    const tag = document.createElement('span');
    tag.className = 's557Tag';
    tag.textContent = 'TV IA · AO VIVO';
    const eq = document.createElement('div');
    eq.className = 's557Eq';
    eq.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 5; i++) eq.appendChild(document.createElement('i'));
    screen.appendChild(img);
    screen.appendChild(scan);
    screen.appendChild(tag);
    screen.appendChild(eq);

    const chat = document.createElement('div');
    chat.className = 's557Chat';
    const qEcho = document.createElement('div');
    qEcho.className = 's557QEcho';
    qEcho.hidden = true;
    const ans = document.createElement('div');
    ans.id = 'solaraAnsText';
    ans.className = 's557Ans';
    ans.setAttribute('aria-live', 'polite');
    const meta = document.createElement('div');
    meta.className = 's557Meta';
    const metaL = document.createElement('span');
    const metaR = document.createElement('span');
    meta.appendChild(metaL);
    meta.appendChild(metaR);
    const chips = document.createElement('div');
    chips.className = 's557Chips';
    for (const ch of QUICK_CHIPS) {
      const cBtn = document.createElement('button');
      cBtn.type = 'button';
      cBtn.className = 's557Chip';
      cBtn.textContent = ch.label;
      cBtn.addEventListener('click', (e) => { e.stopPropagation(); this.ask(ch.q); });
      chips.appendChild(cBtn);
    }
    const form = document.createElement('form');
    form.id = 'solaraAskForm';
    form.className = 's557Form';
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const val = this.inputEl.value;
      this.inputEl.value = '';
      this.ask(val);
    });
    const input = document.createElement('input');
    input.id = 'solaraAskInput';
    input.className = 's557Input';
    input.type = 'text';
    input.maxLength = MAX_INPUT_LEN;
    input.autocomplete = 'off';
    input.placeholder = 'Pergunte à Solara sobre o jogo...';
    input.setAttribute('aria-label', 'Escreva sua pergunta para a Solara');
    const send = document.createElement('button');
    send.id = 'solaraAskSend';
    send.className = 's557Send';
    send.type = 'submit';
    send.textContent = 'Enviar';
    form.appendChild(input);
    form.appendChild(send);
    chat.appendChild(qEcho);
    chat.appendChild(ans);
    chat.appendChild(meta);
    chat.appendChild(chips);
    chat.appendChild(form);
    main.appendChild(screen);
    main.appendChild(chat);
    panel.appendChild(bar);
    panel.appendChild(main);
    document.body.appendChild(panel);

    this.panel = panel;
    this.badgeEl = badge;
    this.btnAudio = btnAudio;
    this.img = img;
    this.qEchoEl = qEcho;
    this.ansEl = ans;
    this.metaLEl = metaL;
    this.metaREl = metaR;
    this.inputEl = input;
    this.chipsEl = chips;
    // t582: motor pt-BR + base ampliada (import dinâmico; 0 KB inicial)
    this.kb = null;
    this.conv = { lastTopic: null, turn: 0, seen: {}, recent: [] };
    import('./solara582kb.js').then((m) => { this.kb = m; }).catch(() => { this.kb = null; });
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
    if (G && (G.pauseOpen || G.phoneOpen || G.garageOpen || G.rotaOpen)) return true;
    for (const id of ['pauseMenu', 'phone', 'bigmap', 'garage', 'raceSel', 'tv545', 'sair543Dlg']) {
      const e = document.getElementById(id);
      if (e && !e.hidden) {
        const cs = getComputedStyle(e);
        if (cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05) return true;
      }
    }
    return false;
  }

  open() {
    if (!this.inGame() || this.blocked()) return;
    if (this.G && this.G.solara553 && typeof this.G.solara553.close === 'function') {
      this.G.solara553.close(true);
    }
    this.isOpen = true;
    this.btn.hidden = true;
    this.panel.hidden = false;
    this.placePanel();
    const nowDate = new Date();
    const timeCtx = getTimeContext(nowDate);
    const retCtx = describeReturn(readVisitMemory(), nowDate.getTime());
    this.qEchoEl.hidden = true;
    this.qEchoEl.textContent = '';
    this.conv = { lastTopic: null, turn: 0, seen: {}, recent: [] };
    this.setChips(null);
    const greeting = {
      id: 'saudacao',
      badge: timeCtx.badge,
      audio: timeCtx.audio,
      isSecurity: false,
      text: timeCtx.saud + '! Eu sou a Solara, sua assistente em ' + this.city.label + '. ' + retCtx.phrase + ' Escolha um botão rápido ou escreva sua pergunta abaixo!',
    };
    this.renderReply(greeting, timeCtx, retCtx);
    this.playAudio(greeting.audio);
  }

  close() {
    this.stopAudio();
    this.isOpen = false;
    if (this.panel) this.panel.hidden = true;
    if (this.inGame() && !this.blocked() && this.btn) {
      this.btn.hidden = false;
      this.placeBtn();
    }
  }

  ask(rawText) {
    const nowPerf = performance.now();
    const nowDate = new Date();
    const timeCtx = getTimeContext(nowDate);
    const retCtx = describeReturn(readVisitMemory(), nowDate.getTime());

    if (nowPerf < this._cooldownUntil) {
      const waitSec = Math.max(1, Math.ceil((this._cooldownUntil - nowPerf) / 1000));
      const rlReply = {
        id: 'rate-limit',
        badge: 'AGUARDE',
        audio: 'seguranca',
        isSecurity: true,
        rateLimited: true,
        text: 'Calma! Muitas mensagens em sequência. Aguarde ' + waitSec + ' segundo' + (waitSec > 1 ? 's' : '') + ' antes de enviar outra pergunta.',
      };
      this.renderReply(rlReply, timeCtx, retCtx);
      return rlReply;
    }

    this._reqTimes = this._reqTimes.filter((t) => nowPerf - t < 10000);
    if (this._reqTimes.length >= 5 || (this._lastReqAt && nowPerf - this._lastReqAt < 350)) {
      this._cooldownUntil = nowPerf + 6000;
      const rlReply = {
        id: 'rate-limit',
        badge: 'AGUARDE',
        audio: 'seguranca',
        isSecurity: true,
        rateLimited: true,
        text: 'Calma! Você enviou várias perguntas muito rápido. Aguarde alguns segundos e tente novamente.',
      };
      this.renderReply(rlReply, timeCtx, retCtx);
      return rlReply;
    }

    this._reqTimes.push(nowPerf);
    this._lastReqAt = nowPerf;

    const cleanRaw = String(rawText || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, MAX_INPUT_LEN);
    const sec = checkSecurity(cleanRaw);
    if (sec.blocked) {
      this.securityBlocks++;
      if (this.securityBlocks >= 3) {
        const pen = this.securityBlocks === 3 ? 12000 : this.securityBlocks === 4 ? 25000 : 45000;
        this._cooldownUntil = nowPerf + pen;
      }
      // t582: eco da mensagem sempre como texto puro (textContent), nunca HTML
      if (cleanRaw) { this.qEchoEl.textContent = 'Você: ' + cleanRaw; this.qEchoEl.hidden = false; } else { this.qEchoEl.hidden = true; this.qEchoEl.textContent = ''; }
      const reply = { ...SECURITY_REPLY, category: sec.category };
      this.renderReply(reply, timeCtx, retCtx);
      this.playAudio(reply.audio);
      return reply;
    }

    this.totalQuestions++;
    if (cleanRaw) {
      this.qEchoEl.textContent = 'Você: ' + cleanRaw;
      this.qEchoEl.hidden = false;
    } else {
      this.qEchoEl.hidden = true;
      this.qEchoEl.textContent = '';
    }

    let reply = null;
    if (this.kb && cleanRaw) {
      try { reply = this.kb.answer(cleanRaw, this.city, this.conv, this.kb.readContext(this.G, this.city), timeCtx, retCtx); } catch (e) { reply = null; }
    }
    if (!reply) reply = matchKnowledge(cleanRaw, this.city, timeCtx, retCtx);
    this.renderReply(reply, timeCtx, retCtx);
    this.playAudio(reply.audio);
    return reply;
  }

  setChips(list) {
    const box = this.chipsEl;
    if (!box) return;
    const items = (Array.isArray(list) && list.length) ? list.slice(0, 4) : QUICK_CHIPS;
    while (box.firstChild) box.removeChild(box.firstChild);
    for (const ch of items) {
      if (!ch || typeof ch.q !== 'string') continue;
      const cBtn = document.createElement('button');
      cBtn.type = 'button';
      cBtn.className = 's557Chip';
      cBtn.textContent = String(ch.label || ch.q).slice(0, 60);
      cBtn.addEventListener('click', (e) => { e.stopPropagation(); this.ask(ch.q); });
      box.appendChild(cBtn);
    }
  }

  renderReply(reply, timeCtx, retCtx) {
    this.lastReply = reply;
    if (reply && !reply.rateLimited) this.setChips(reply.isSecurity ? null : (reply.suggestions || null));
    this.badgeEl.textContent = reply.badge || 'SOLARA IA';
    this.badgeEl.classList.toggle('sec', !!reply.isSecurity);
    this.ansEl.textContent = reply.text;
    this.ansEl.scrollTop = 0;
    this.metaLEl.textContent = timeCtx.label + ' · Visita #' + retCtx.visits + ' (' + retCtx.short + ')';
    this.metaREl.textContent = this.city.label;
  }

  stopAudio() {
    if (this.au) { try { this.au.pause(); this.au.currentTime = 0; } catch (e) { } }
    this.speaking = false;
    if (this.panel) this.panel.classList.remove('speaking');
    if (this.btnAudio) this.btnAudio.textContent = '🔊';
  }

  playAudio(audioId) {
    if (!audioId) return;
    this.stopAudio();
    const src = AUDIO_BASE + audioId + '.mp3';
    this.lastAudioSrc = src;
    const au = new Audio(src);
    au.preload = 'auto';
    let vol = 0.92;
    try {
      const vv = parseFloat(localStorage.getItem('vol-v1'));
      if (Number.isFinite(vv) && vv >= 0 && vv <= 1) vol = Math.max(0.25, vv);
    } catch (e) { }
    au.volume = vol;
    this.au = au;
    const A = this.G && this.G.audio;
    au.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(au.duration) && au.duration > 0 && A && A.duck) {
        try { A.duck(au.duration + 0.35); } catch (e) { }
      }
    }, { once: true });
    au.addEventListener('ended', () => {
      this.speaking = false;
      if (this.panel) this.panel.classList.remove('speaking');
      if (this.btnAudio) this.btnAudio.textContent = '↻';
    }, { once: true });
    au.addEventListener('error', () => {
      this.speaking = false;
      if (this.panel) this.panel.classList.remove('speaking');
      if (this.btnAudio) this.btnAudio.textContent = '🔊';
    }, { once: true });
    const p = au.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        this.speaking = true;
        if (this.panel) this.panel.classList.add('speaking');
        if (this.btnAudio) this.btnAudio.textContent = '❚❚';
      }).catch(() => {
        this.speaking = false;
        if (this.panel) this.panel.classList.remove('speaking');
        if (this.btnAudio) this.btnAudio.textContent = '🔊';
      });
    }
  }

  obstacles(ignoreEl) {
    const out = [], W = window.innerWidth, H = window.innerHeight;
    const sel = 'button, a, input, select, canvas, [role=button], .solNote, #stick, #knob, #stickZone, #ds534StickL, #ds534StickR, #volante541, #mapw, #topR, #topBar, #edgeCol, #bPause, #sair543, #fs544, #solara553Card, #area, #vida489Hud, #spd, #toast, #note, #prompt, #radio, #radioSub, #mis, #say, #big, #btns, [id$="Hud"], [id$="Tip"], [id$="Card"], [id$="Prompt"], [id$="Hint"], #d558Invite, #d558Hud, #d558Result';
    const all = document.body.querySelectorAll(sel);
    for (const e of all) {
      if (e === ignoreEl || (ignoreEl && ignoreEl.contains(e)) || e.id === 'c') continue;
      if (e === this.panel || (this.panel && this.panel.contains(e))) continue;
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

  placeBtn() {
    const el = this.btn;
    if (!el || el.hidden) return;
    const W = window.innerWidth, H = window.innerHeight;
    const rect = el.getBoundingClientRect();
    const w = Math.max(88, Math.round(rect.width || 100));
    const h = Math.max(28, Math.round(rect.height || 30));
    const pad = 8;
    const minX = pad, maxX = Math.max(pad, W - w - pad);
    const minY = pad, maxY = Math.max(pad, H - h - pad);
    const obs = this.obstacles(el);
    const gap = 8;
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
    const t575cx = (rect.left + rect.right) / 2, t575cy = (rect.top + rect.bottom) / 2;
    const t575mid = t575cx > W * 0.25 && t575cx < W * 0.75 && t575cy > H * 0.16 && t575cy < H * 0.84; // t575: meio da tela não vale
    if (this._placedOnce && !t575mid && rect.left >= minX && rect.top >= minY && rect.right <= W - pad + 1 && rect.bottom <= H - pad + 1 && overlapArea(Math.round(rect.left), Math.round(rect.top)) === 0) {
      return;
    }
    const prefX = Math.round(Math.min(maxX, Math.max(minX, W * 0.5 - w * 0.5)));
    const cands = [];
    const add = (x, y) => {
      cands.push([Math.round(Math.max(minX, Math.min(maxX, x))), Math.round(Math.max(minY, Math.min(maxY, y)))]);
    };
    add(prefX, minY);
    add(prefX - 90, minY);
    add(prefX + 90, minY);
    add(minX, minY);
    add(maxX, minY);
    for (const o of obs) {
      if (o.t < H * 0.45) {
        add(o.r + gap + 2, o.t);
        add(o.l - w - gap - 2, o.t);
        add(o.l, o.b + gap + 2);
        add(prefX, o.b + gap + 2);
      }
    }
    const stepX = Math.max(16, Math.round(w / 4));
    const stepY = Math.max(14, Math.round(h / 2));
    for (let y = minY; y <= maxY; y += stepY) {
      for (let x = minX; x <= maxX; x += stepX) add(x, y);
    }
    let bestX = prefX, bestY = minY, bestScore = Infinity;
    for (const [x, y] of cands) {
      const ov = overlapArea(x, y);
      // t575: prefere os cantos (embaixo à esquerda primeiro), longe do meio
      const dist = Math.min(Math.hypot(x - minX, (y - maxY) * 0.8), Math.hypot(x - minX, y - minY) + 40, Math.hypot(x - maxX, (y - maxY) * 0.8) + 20, Math.hypot(x - maxX, y - minY) + 60) + ((x + w / 2) > W * 0.25 && (x + w / 2) < W * 0.75 && (y + h / 2) > H * 0.16 && (y + h / 2) < H * 0.84 ? 400 : 0);
      const score = ov * 10000 + dist;
      if (score < bestScore) {
        bestScore = score; bestX = x; bestY = y;
        if (ov === 0 && dist < 30) break;
      }
    }
    el.style.left = bestX + 'px';
    el.style.top = bestY + 'px';
    this._placedOnce = true;
  }

  placePanel() {
    const el = this.panel;
    if (!el || el.hidden) return;
    const W = window.innerWidth, H = window.innerHeight;
    const land = H <= 460 && W >= 560;
    const narrow = W <= 440 && !land;
    el.classList.toggle('land', land);
    el.classList.toggle('narrow', narrow);
    if (narrow) {
      el.style.left = '8px'; el.style.right = '8px'; el.style.top = '10px'; el.style.margin = '0 auto';
    } else if (land) {
      const w = Math.min(468, W - 16);
      el.style.left = Math.round((W - w) / 2) + 'px'; el.style.right = 'auto'; el.style.top = '8px'; el.style.margin = '0';
    } else {
      el.style.left = 'auto'; el.style.right = '12px'; el.style.top = '12px'; el.style.margin = '0';
    }
  }

  update(dt) {
    const inG = this.inGame();
    if (!inG || this.blocked()) {
      if (this.btn && !this.btn.hidden) this.btn.hidden = true;
      if (this.isOpen) this.close();
      return;
    }
    if (!this.isOpen) {
      if (this.btn && this.btn.hidden) { this.btn.hidden = false; this.placeBtn(); }
      const nowPerf = performance.now();
      this.tPlace += dt || 0;
      this._w += (nowPerf - this._lw);
      this._lw = nowPerf;
      if (this.tPlace >= 0.35 || this._w >= 400) { this.tPlace = 0; this._w = 0; this.placeBtn(); }
    }
  }

  inspect() {
    const br = this.btn ? this.btn.getBoundingClientRect() : { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
    const pr = this.panel ? this.panel.getBoundingClientRect() : { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
    return {
      btnVisible: !!(this.btn && !this.btn.hidden && br.width > 0 && br.height > 0),
      btnRect: [br.left, br.top, br.right, br.bottom].map(Math.round),
      open: this.isOpen,
      panelVisible: !!(this.panel && !this.panel.hidden && pr.width > 0 && pr.height > 0),
      panelRect: [pr.left, pr.top, pr.right, pr.bottom].map(Math.round),
      speaking: this.speaking,
      lastAudioSrc: this.lastAudioSrc,
      lastReply: this.lastReply,
      securityBlocks: this.securityBlocks,
      totalQuestions: this.totalQuestions,
      city: this.city.id,
      kbLoaded: !!this.kb,
      kbStats: this.kb ? this.kb.kbStats() : null,
      lastTopic: this.conv ? this.conv.lastTopic : null,
      imgOk: !!(this.img && this.img.complete && this.img.naturalWidth > 0),
    };
  }
}
