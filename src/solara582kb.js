// t582 (ACDM-70): motor de entendimento pt-BR + base de conhecimento ampliada da IA da Solara.
// Carregado por import() dinâmico dentro de src/solara557.js (que já é lazy via src/t483.js): 0 KB no carregamento inicial.
// 100% offline, sem rede, sem eval/Function, sem innerHTML. Textos 100% para todas as idades, sem marcas protegidas.
// t582 (ACDM-70): motor de entendimento pt-BR + base de conhecimento ampliada da IA da Solara.

function deepFreeze(o) { if (!o || typeof o !== 'object') return o; Object.freeze(o); for (const k of Object.keys(o)) deepFreeze(o[k]); return o; }

// ---------------------------------------------------------------- normalização
const PHRASE_FIX = [
  [/\bbig (track|trak|truc|truke|truk|trucko|trock)\b/g, 'big truck'],
  [/\bbigt(r|)uck\b|\bbigtruk\b|\bbigtrok\b/g, 'big truck'],
  [/\bmonster (track|truk)\b/g, 'monster truck'],
  [/\bjet (ski|sky|esqui)\b/g, 'jetski'],
  [/\b(hidro aviao|hidro avioes)\b/g, 'hidroaviao'],
  [/\bcarro voador\b/g, 'carros voadores'],
  [/\bvoadores 2088\b/g, 'voadores2088'],
  [/\b(tela cheia|tela completa)\b/g, 'tela inteira'],
  [/\b(voltar atras|dar marcha re|marcha re|marcha atras)\b/g, 're'],
  [/\b(sair do carro|descer do carro|sair do veiculo)\b/g, 'sair veiculo'],
  [/\b(entrar no carro|subir no carro|entrar no veiculo)\b/g, 'entrar veiculo'],
  [/\b(como se joga|como jogo|como jogar)\b/g, 'como jogar'],
  [/\b(onde eu estou|onde to|onde estou|onde eu to)\b/g, 'onde estou'],
  [/\b(dar drift|fazer drift|derrapar)\b/g, 'drift'],
  [/\b(tirar foto|tirar fotos|bater foto)\b/g, 'foto'],
  [/\b(off road|off-road|ofroad|of road)\b/g, 'offroad'],
  [/\b(moto cross|motocros|moto-cross|motocrosse)\b/g, 'motocross'],
  [/\b(rali|ralli|rallye|raly)\b/g, 'rally'],
  [/\b(no hander|nohander|no-hander|sem maos)\b/g, 'nohander'],
  [/\b(heel clicker|heelclicker)\b/g, 'heelclicker'],
  [/\b(back flip|mortal para tras)\b/g, 'backflip'],
  [/\b(aqua planagem|aquaplanar|aquaplanando)\b/g, 'aquaplanagem'],
];
const WORD_FIX = {
  litro: 'nitro', mito: 'nitro', nito: 'nitro', nitros: 'nitro', nintro: 'nitro', nitrus: 'nitro', nitr: 'nitro',
  helicopetero: 'helicoptero', elicopetero: 'helicoptero', elicopetro: 'helicoptero', helicopetro: 'helicoptero', elicopitero: 'helicoptero', helicopitero: 'helicoptero', helicopteru: 'helicoptero', elicopetro: 'helicoptero',
  volanti: 'volante', dirigi: 'dirigir', derigir: 'dirigir', dirijir: 'dirigir',
  corida: 'corrida', coridas: 'corridas', corrda: 'corrida', korida: 'corrida',
  veiculu: 'veiculo', veiculos: 'veiculos', veicolos: 'veiculos',
  loija: 'loja', loijas: 'lojas', loja: 'loja',
  armadurra: 'armadura', armaduras: 'armaduras',
  pramcha: 'prancha', pramxa: 'prancha',
  aviam: 'aviao', avioes: 'avioes', avion: 'aviao',
  dinhero: 'dinheiro', dinhiero: 'dinheiro', dinhero: 'dinheiro',
  missao: 'missao', misao: 'missao', misoes: 'missoes', missoes: 'missoes',
  passaros: 'passaros', paserinho: 'passaro',
  respawn: 'respawnar', respaw: 'respawnar', respawna: 'respawnar',
  gps: 'gps', gepeese: 'gps',
  radio: 'radio', radia: 'radio',
  celula: 'celular', selular: 'celular',
  buzinar: 'buzina', busina: 'buzina',
  freiar: 'frear', frea: 'frear', freio: 'freio',
  garagem: 'garagem', garaje: 'garagem',
  tunar: 'tunagem', tunning: 'tunagem', tuning: 'tunagem',
  kamera: 'camera', camara: 'camera',
};
// conceito canônico de cada palavra (sinônimos, radicais, gírias)
const CONCEPT = {
  // t588: Relógio 3D
  relogio: 'relogio', relogios: 'relogio', relojo: 'relogio', pulso: 'pulso', telemetria: 'telemetria', altitude: 'altitude', coordenada: 'coordenada', coordenadas: 'coordenada', fisica: 'fisica', vitoria: 'vitoria', vitorias: 'vitoria', venci: 'vitoria', guia: 'guia', mecanica: 'mecanica', mecanicas: 'mecanica',
  // t587: Distrito Tóquio
  toquio: 'toquio', tokyo: 'toquio', toquyo: 'toquio', japones: 'japones', japonesa: 'japones', japoneses: 'japones', japonesas: 'japones', japao: 'japones', torii: 'torii', toris: 'torii',
  samurai: 'samurai', samurais: 'samurai', samurae: 'samurai', kabuto: 'samurai', ninja: 'ninja', ninjas: 'ninja', shinobi: 'ninja', shinob: 'ninja',
  lamen: 'lamen', ramen: 'lamen', lamem: 'lamen', lamens: 'lamen', izakaya: 'lamen', matcha: 'matcha', wagashi: 'matcha', dango: 'matcha', dojo: 'dojo', akihabara: 'akihabara',
  sakura: 'sakura', sakuras: 'sakura', cerejeira: 'sakura', cerejeiras: 'sakura', petala: 'sakura', petalas: 'sakura', chochin: 'lanterna', lanterna: 'lanterna', lanternas: 'lanterna', noren: 'noren', nobori: 'noren', shibuya: 'shibuya',
  reliquia: 'reliquia', reliquias: 'reliquia', pergaminho: 'pergaminho', pergaminhos: 'pergaminho', daruma: 'reliquia', santuario: 'santuario', pagode: 'santuario', koi: 'santuario', carpas: 'santuario', tsukubai: 'santuario',
  offroad: 'offroad', motocross: 'motocross', rally: 'rally', ralis: 'rally', rallys: 'rally',
  manobra: 'manobra', manobras: 'manobra', backflip: 'manobra', superman: 'manobra', whip: 'manobra', heelclicker: 'manobra', nohander: 'manobra', truque: 'manobra', truques: 'manobra',
  lama: 'lama', barro: 'lama', lamacal: 'lama', atoleiro: 'lama', poca: 'poca', pocas: 'poca', aquaplanagem: 'aquaplanagem', morro: 'morro', morros: 'morro', ladeira: 'morro',
  jacare: 'animal', jacares: 'animal', crocodilo: 'animal', crocodilos: 'animal', capivara: 'animal', capivaras: 'animal', garca: 'animal', garcas: 'animal', tartaruga: 'animal', tartarugas: 'animal', iguana: 'animal', iguanas: 'animal', animal: 'animal', animais: 'animal', bicho: 'animal', bichos: 'animal',
  torcida: 'torcida', plateia: 'torcida', espectadores: 'torcida', arquibancada: 'torcida', arquibancadas: 'torcida',
  caixote: 'quebravel', caixotes: 'quebravel', barril: 'quebravel', barris: 'quebravel', cones: 'quebravel', ficha: 'quebravel', fichas: 'quebravel', trofeu: 'quebravel', trofeus: 'quebravel', quebraveis: 'quebravel', quebrar: 'quebravel',
  nitro: 'nitro', turbo: 'nitro',
  bigtruck: 'bigtruck', big: 'big', truck: 'truck', monster: 'monster',
  prancha: 'prancha', esqui: 'prancha', skate: 'prancha', hoverboard: 'prancha',
  helicoptero: 'heli', heli: 'heli', elicopetero: 'heli',
  aviao: 'aviao', avioes: 'aviao', hidroaviao: 'aviao', hidroavioes: 'aviao', aeroplano: 'aviao',
  dirigir: 'dirigir', direcao: 'dirigir', volante: 'volante', guiar: 'dirigir', pilotar: 'dirigir',
  corrida: 'corrida', corridas: 'corrida', correr: 'corrida', correndo: 'corrida', racha: 'corrida', rachas: 'corrida', prova: 'corrida', provas: 'corrida', competir: 'corrida', campeonato: 'corrida',
  loja: 'loja', lojas: 'loja', lojinha: 'loja', shopping: 'loja', boutique: 'loja',
  roupa: 'roupa', roupas: 'roupa', visual: 'roupa', vestir: 'roupa', traje: 'roupa', figurino: 'roupa',
  armadura: 'armadura', armaduras: 'armadura', exo: 'armadura', exoesqueleto: 'armadura',
  carro: 'carro', carros: 'carro', automovel: 'carro', veiculo: 'veiculo', veiculos: 'veiculo',
  moto: 'moto', motos: 'moto', motocicleta: 'moto',
  jetski: 'jetski', jet: 'jetski', motoaquatica: 'jetski',
  lancha: 'lancha', lanchas: 'lancha', barco: 'lancha', barcos: 'lancha', iate: 'lancha', iates: 'lancha', regata: 'lancha',
  onibus: 'onibus', busao: 'onibus', bus: 'onibus',
  controle: 'controle', controles: 'controle', tecla: 'controle', teclas: 'controle', botao: 'botao', botoes: 'botao', comando: 'controle', comandos: 'controle',
  celular: 'celular', mobile: 'celular', telefone: 'celular', toque: 'celular', touch: 'celular',
  pc: 'pc', computador: 'pc', teclado: 'pc', notebook: 'pc', desktop: 'pc',
  freio: 'freio', frear: 'freio', freia: 'freio', parar: 'freio',
  re: 're',
  buzina: 'buzina', buzinar: 'buzina',
  camera: 'camera', visao: 'camera',
  mapa: 'mapa', gps: 'gps', rota: 'gps', navegacao: 'gps',
  dinheiro: 'dinheiro', grana: 'dinheiro', moeda: 'dinheiro', moedas: 'dinheiro', saldo: 'dinheiro', rico: 'dinheiro',
  fama: 'fama', seguidores: 'fama', seguidor: 'fama', curtidas: 'fama', likes: 'fama',
  garagem: 'garagem', oficina: 'tunagem', tunagem: 'tunagem', tunar: 'tunagem', pintura: 'pintura', pintar: 'pintura', cor: 'pintura', aerofolio: 'tunagem', escapamento: 'tunagem', adesivo: 'tunagem', adesivos: 'tunagem',
  drift: 'drift',
  ponte: 'ponte', pontes: 'ponte',
  praia: 'praia', areia: 'praia',
  orla: 'orla', calcadao: 'orla', calcadinha: 'orla',
  pier: 'pier',
  centro: 'centro', downtown: 'centro',
  arena: 'arena', estadio: 'arena',
  circuito: 'circuito',
  casa: 'casa', loft: 'casa',
  radio: 'radio', musica: 'radio', musicas: 'radio', som: 'radio', estacao: 'radio', aguia: 'aguia',
  missao: 'missao', missoes: 'missao', tarefa: 'missao', tarefas: 'missao', entrega: 'missao', taxi: 'missao', historia: 'historia',
  passaro: 'passaro', passaros: 'passaro', ave: 'passaro', aves: 'passaro', cristal: 'cristal', cristais: 'cristal', colecionavel: 'colecionavel', colecionaveis: 'colecionavel', presente: 'colecionavel', presentes: 'colecionavel',
  foto: 'foto', fotos: 'foto', fotografar: 'foto', camera_foto: 'foto',
  salvar: 'salvar', salva: 'salvar', salvamento: 'salvar', progresso: 'salvar',
  sair: 'sair', pausa: 'pausa', pausar: 'pausa',
  respawnar: 'respawn', respawn: 'respawn', recuperar: 'respawn', desvirar: 'destravar', destravar: 'destravar', preso: 'destravar', travado: 'destravar', travou: 'destravar', capotou: 'destravar', capotar: 'destravar', enroscado: 'destravar',
  desempenho: 'desempenho', lag: 'desempenho', lento: 'desempenho', travando: 'desempenho', graficos: 'desempenho', grafico: 'desempenho', qualidade: 'desempenho', fps: 'desempenho',
  bike: 'bike', bikes: 'bike', bicicleta: 'bike', bicicletas: 'bike', patinete: 'bike',
  jetpack: 'mochila', mochila: 'mochila',
  cidade: 'cidade', lugares: 'lugar', lugar: 'lugar', bairro: 'bairro', bairros: 'bairro',
  voadores: 'voadores', voador: 'voadores', voadores2088: 'voadores', voar: 'voar', voando: 'voar', decolar: 'decolar', decolagem: 'decolar',
  dirigibilidade: 'dirigibilidade', inclinar: 'inclinar', inclinacao: 'inclinar', giroscopio: 'inclinar', tocar: 'tocar',
  entrar: 'entrar', sair_veiculo: 'sair',
  violencia: 'violencia', violento: 'violencia', arma: 'violencia', armas: 'violencia', tiro: 'violencia',
  dica: 'dica', dicas: 'dica', ajuda: 'ajuda', ajudar: 'ajuda', socorro: 'ajuda',
};
const STOP = new Set('a o e de da do das dos em no na nos nas um uma uns umas que qual quais como onde aonde pra para por com sem eu voce me te se meu minha seu sua isso isto esse essa este esta aquele aquela os as ao aos la aqui ja mais muito muita tem ter tenho quero queria pode posso saber fala falar diz dizer me diz sobre favor oi ola solara jogo'.split(' '));

export function normText(s) {
  let t = String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  for (const [re, rep] of PHRASE_FIX) t = t.replace(re, rep);
  const toks = t.split(' ').filter(Boolean).map(w => WORD_FIX[w] || w);
  return toks.join(' ');
}
function lev(a, b, max) {
  if (a === b) return 0;
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > max) return max + 1;
  let prev = new Array(lb + 1), cur = new Array(lb + 1);
  for (let j = 0; j <= lb; j++) prev[j] = j;
  for (let i = 1; i <= la; i++) {
    cur[0] = i; let rowMin = i;
    for (let j = 1; j <= lb; j++) {
      const c = (a.charCodeAt(i - 1) === b.charCodeAt(j - 1)) ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + c);
      if (cur[j] < rowMin) rowMin = cur[j];
    }
    if (rowMin > max) return max + 1;
    const tmp = prev; prev = cur; cur = tmp;
  }
  return prev[lb];
}
const VOCAB = Object.keys(CONCEPT);
function conceptOf(tok) {
  if (CONCEPT[tok]) return CONCEPT[tok];
  if (tok.length >= 5) {
    const max = tok.length >= 8 ? 2 : 1;
    let best = null, bd = max + 1;
    for (const v of VOCAB) { if (Math.abs(v.length - tok.length) > max) continue; const d = lev(tok, v, max); if (d < bd) { bd = d; best = v; if (d === 0) break; } }
    if (best) return CONCEPT[best];
  }
  return tok;
}
export function analyze(raw) {
  const norm = normText(raw);
  const tokens = norm ? norm.split(' ') : [];
  const concepts = new Set();
  for (const t of tokens) { if (STOP.has(t) && !CONCEPT[t]) continue; concepts.add(conceptOf(t)); }
  // big truck = duas palavras
  if ((concepts.has('big') && concepts.has('truck')) || /\bbigtruck\b/.test(norm)) concepts.add('bigtruck');
  return { norm, tokens, concepts, padded: ' ' + norm + ' ' };
}

// ---------------------------------------------------------------- base de conhecimento
// Campos: id, badge, audio (mp3 existente em assets/solara/qa), cat, ph (frases), kw ([conceito, peso]), req (lista de conceitos: pelo menos um obrigatório),
// s / n (resposta Solara Bay / Neon), onde, como, dicas (extras), rel (ids relacionados), sug (perguntas sugeridas), loc (aspecto de lugar)
const T = (o) => o;
export const TOPICS = deepFreeze([
  // ===== Como jogar e primeiros passos
  T({ id: 'como-jogar', badge: 'COMO JOGAR', audio: 'como-jogar', cat: 'inicio',
    ph: ['como jogar', 'como joga', 'como funciona o jogo', 'como comecar', 'sou iniciante', 'guia iniciante', 'primeiro passo', 'primeiros passos', 'o que fazer no jogo', 'por onde comeco', 'nunca joguei'],
    kw: [['jogar', 5], ['iniciante', 6], ['comecar', 5], ['tutorial', 6], ['guia', 4], ['aprender', 4], ['basico', 4]],
    s: 'Que bom ter você aqui! Em Solara Bay você explora a cidade livremente, a pé ou entrando em qualquer carro, moto, barco, jet ski ou avião. Dispute corridas, faça missões de entrega e táxi e colete pássaros e cristais para ganhar dinheiro e fama. Seu progresso salva sozinho.',
    n: 'Que bom ter você aqui! Em Neon Distrito 2088 você explora a metrópole livremente, a pé ou entrando em qualquer carro, moto, lancha, aeronave. Dispute corridas de rua, drift e aéreas, faça missões e colete pássaros e cristais para ganhar dinheiro e fama. Seu progresso salva sozinho.',
    rel: ['objetivo', 'controles', 'dinheiro'], sug: ['Qual é o objetivo do jogo?', 'Quais são os controles?', 'Como ganhar dinheiro rápido?'] }),
  T({ id: 'objetivo', badge: 'OBJETIVO', audio: 'como-jogar', cat: 'inicio',
    ph: ['objetivo do jogo', 'qual o objetivo', 'qual a meta', 'o que eu tenho que fazer', 'para que serve o jogo', 'qual o proposito'],
    kw: [['objetivo', 7], ['meta', 5], ['proposito', 6], ['vencer', 3], ['ganhar', 2]],
    s: 'O objetivo é curtir Solara Bay do seu jeito: explorar cada canto, vencer corridas e desafios, completar missões e juntar colecionáveis. Com isso você ganha dinheiro, fama e seguidores, e usa o saldo para personalizar carros, roupas e armaduras. Não existe um fim obrigatório: a cidade é um mundo aberto.',
    rel: ['exploracao', 'progresso', 'fama'], sug: ['Como funciona a exploração livre?', 'Como ganhar fama e seguidores?'] }),
  T({ id: 'exploracao', badge: 'EXPLORAÇÃO LIVRE', audio: 'cidade-solara', audioNeon: 'cidade-neon', cat: 'inicio',
    ph: ['exploracao livre', 'mundo aberto', 'posso explorar', 'andar livremente', 'passear pela cidade', 'explorar o mapa'],
    kw: [['explorar', 6], ['exploracao', 6], ['passear', 5], ['passeio', 5], ['livre', 4], ['livremente', 5], ['aberto', 3]],
    s: 'Sim! Solara Bay é um mundo aberto: você anda pela praia e pela orla, dirige pelas avenidas, atravessa pontes, pega barcos na baía e sobe aos céus de helicóptero ou avião. O minimapa e o mapa (tecla M) ajudam a achar lugares e missões.',
    n: 'Sim! Neon Distrito 2088 é um mundo aberto: você passeia pela orla futurista, dirige pelas avenidas iluminadas, navega pela baía e voa de helicóptero, avião. O minimapa e o mapa (tecla M) ajudam a achar lugares e missões.',
    rel: ['cidade', 'mapa-gps'], sug: ['Quais lugares tem no mapa?', 'Como usar o mapa e o GPS?'] }),
  T({ id: 'sem-violencia', badge: 'JOGO PARA TODOS', audio: 'como-jogar', cat: 'inicio',
    ph: ['tem violencia', 'o jogo e violento', 'tem armas', 'posso bater', 'e para criancas', 'para todas as idades', 'jogo seguro'],
    kw: [['violencia', 7], ['seguro', 3], ['criancas', 5], ['idades', 5], ['familia', 4]],
    s: 'Pode ficar tranquilo: o jogo é feito para todas as idades e não tem violência. Ninguém se machuca, não há armas e o foco é diversão, corridas, exploração, música e colecionáveis. As pessoas da cidade são sempre tratadas com respeito.',
    rel: ['como-jogar'], sug: ['Como jogar o jogo?'] }),
  T({ id: 'progresso', badge: 'PROGRESSO', audio: 'dicas-sistema', cat: 'inicio',
    ph: ['como funciona o progresso', 'meu progresso fica salvo', 'perdi meu progresso', 'como evoluir no jogo', 'como subir de nivel'],
    kw: [['salvar', 4], ['evoluir', 5], ['nivel', 3], ['avancar', 4]],
    s: 'Seu progresso (dinheiro, fama, seguidores, colecionáveis, carros e visuais) fica salvo automaticamente no navegador deste aparelho. Para evoluir, vença corridas, complete missões e colete pássaros e cristais: cada conquista soma dinheiro e fama.',
    rel: ['salvar', 'dinheiro', 'fama'], sug: ['O jogo salva sozinho?', 'Como ganhar dinheiro?'] }),
  T({ id: 'dinheiro', badge: 'DINHEIRO', audio: 'dinheiro-garagem', cat: 'inicio',
    ph: ['como ganhar dinheiro', 'como ganho dinheiro', 'onde consigo dinheiro', 'como juntar dinheiro', 'para que serve o dinheiro'],
    kw: [['dinheiro', 6], ['ganhar', 2], ['gastar', 3], ['comprar', 2]],
    req: ['dinheiro'],
    s: 'Você ganha dinheiro vencendo corridas de rua, drift, lancha e jet ski, fazendo missões de entrega e táxi e coletando pássaros ($300 cada, com bônus de $2.000 ao completar todos) e animais de cristal. Use o saldo na garagem de tunagem, na pintura e nas lojas.',
    rel: ['dinheiro-rapido', 'tunagem', 'lojas-roupas'], sug: ['Como ganhar dinheiro rápido?', 'Onde tunar o carro?'] }),
  T({ id: 'fama', badge: 'FAMA & SEGUIDORES', audio: 'missoes', cat: 'inicio',
    ph: ['como ganhar fama', 'como ganhar seguidores', 'o que e fama', 'modo historia', 'feed de fotos'],
    kw: [['fama', 7], ['historia', 3], ['viral', 4], ['popular', 4]],
    s: 'A fama e os seguidores crescem no Modo História: vença corridas de rua, drift, jet ski ou aéreas, cumpra os capítulos e publique fotos no feed do jogo. Quanto mais conquistas, mais curtidas e seguidores você recebe, e novas recompensas são liberadas.',
    rel: ['missoes', 'fotos', 'dinheiro'], sug: ['Quais missões existem?', 'Como tirar fotos?'] }),
  T({ id: 'missoes', badge: 'MISSÕES', audio: 'missoes', cat: 'inicio',
    ph: ['quais missoes tem', 'como fazer missoes', 'missao de taxi', 'missao de entrega', 'onde ficam as missoes'],
    kw: [['missao', 6], ['historia', 3]],
    s: 'Nas missões você faz Entregas (Correio Solara e Centro), corridas de Táxi, fotos para a Agência Vibez, provas no Autódromo Neon, dirige o ônibus da torcida e visita pontos como Café Brisa, Hotel Coral, Marina e Farol, além dos capítulos do Modo História. Abra o celular do jogo para ver a lista.',
    n: 'Nas missões de Neon Distrito você faz Entregas (Correio Lúmen e Centro), corridas de Táxi Lúmen, fotos para a Agência Sinal, provas no Autódromo Íon, leva a torcida de ônibus e visita pontos como Café Brisa, Hotel Coral, Marina Lúmen e Farol, além do Modo História 2088. Abra o celular do jogo para ver a lista.',
    onde: { s: 'As missões aparecem marcadas no minimapa e no mapa (tecla M), e a lista completa fica no celular do jogo, na parte de Missões.', n: 'As missões aparecem marcadas no minimapa e no mapa (tecla M), e a lista completa fica no celular do jogo, na parte de Missões.' },
    rel: ['fama', 'celular-jogo'], sug: ['Como ganhar fama e seguidores?', 'Como abrir o celular do jogo?'] }),

  // ===== Controles e dirigibilidade
  T({ id: 'controles', badge: 'CONTROLES', audio: 'controles', cat: 'controles',
    ph: ['quais sao os controles', 'quais os controles', 'como controlar', 'teclas do jogo', 'botoes do jogo', 'como jogar no controle'],
    kw: [['controle', 6], ['botao', 3]],
    s: 'No computador: W, A, S, D ou as setas para dirigir e andar, Espaço para frear, Shift ou N para nitro, C para câmera, H para buzina, E para entrar ou sair do veículo, T para destravar, M para o mapa e P para o celular. No celular: analógico ou volante à esquerda e botões de VEL, freio, ré, nitro, drift, buzina e câmera à direita.',
    rel: ['controles-pc', 'controles-celular', 'dirigibilidade'], sug: ['Quais são as teclas no PC?', 'Como dirigir no celular?'] }),
  T({ id: 'controles-pc', badge: 'CONTROLES NO PC', audio: 'controles', cat: 'controles',
    ph: ['controles no pc', 'teclas no computador', 'como jogar no teclado', 'como jogar no computador', 'teclado do jogo'],
    kw: [['pc', 6], ['controle', 2]], req: ['pc'],
    s: 'No PC: W ou seta para cima acelera, S ou seta para baixo freia e dá ré, A e D (ou setas) viram. Espaço é o freio de mão, Shift ou N é o nitro, C troca a câmera, H buzina, E entra ou sai do veículo, R reposiciona o carro, T destrava, M abre o mapa, P abre o celular, F tira foto e U liga a prancha.',
    rel: ['controles', 'nitro', 'camera'], sug: ['Como usar o nitro?', 'Como trocar a câmera?'] }),
  T({ id: 'controles-celular', badge: 'CONTROLES NO CELULAR', audio: 'controles', cat: 'controles',
    ph: ['controles no celular', 'como jogar no celular', 'como dirigir no celular', 'botoes do celular', 'jogar no toque'],
    kw: [['celular', 5], ['controle', 2], ['dirigir', 2]], req: ['celular'],
    s: 'No celular, o lado esquerdo tem o analógico (ou o volante virtual) para virar, e o lado direito tem VEL para acelerar, Freio, R para ré com o N de Neutro logo abaixo, além de Nitro, Drift, Buzina e câmera. Para escolher como virar, abra CONTROLES: Tocar, Inclinar, Volante virtual ou Estilo Big Truck.',
    rel: ['dirigibilidade', 'controles'], sug: ['Quais são os modos de dirigibilidade?', 'O que é o Estilo Big Truck?'] }),
  T({ id: 'dirigibilidade', badge: 'DIRIGIBILIDADE', audio: 'controles', cat: 'controles',
    ph: ['volante virtual', 'modos de dirigibilidade', 'como mudar a dirigibilidade', 'opcoes de direcao', 'como mudar o controle de direcao', 'tela controles', 'como viro o carro'],
    kw: [['dirigibilidade', 8], ['inclinar', 5], ['tocar', 3], ['volante', 4], ['dirigir', 2]],
    s: 'No celular há 4 modos de dirigibilidade na tela CONTROLES: Tocar (arraste o analógico), Inclinar (vire o telefone para os lados), Volante virtual (arraste o volante com o dedo) e Estilo Big Truck (qualquer carro dirige com o peso e a arrancada do Big Truck, com toque igual ao Tocar). A escolha fica salva.',
    rel: ['bigtruck-dirigibilidade', 'controles-celular'], sug: ['O que é o Estilo Big Truck?', 'Como funciona o modo Inclinar?'] }),
  T({ id: 'bigtruck-dirigibilidade', badge: 'ESTILO BIG TRUCK', audio: 'controles', cat: 'controles',
    ph: ['estilo big truck', 'dirigibilidade big truck', 'modo big truck', 'quarta opcao de dirigibilidade', '4 opcao de dirigibilidade', 'big truck nos controles'],
    kw: [['bigtruck', 6], ['dirigibilidade', 4], ['controle', 2]], req: ['bigtruck'],
    s: 'O Estilo Big Truck é a 4ª opção da tela CONTROLES. Com ele, qualquer carro dirige como o Big Truck: esterço com peso, curvas firmes, sem deslizar de lado e arrancada forte. O toque funciona igual ao modo Tocar. Para ativar, abra CONTROLES, toque no cartão Estilo Big Truck e depois em Pronto.',
    como: { s: 'Abra a tela CONTROLES (nas configurações do jogo), toque no 4º cartão, Estilo Big Truck, e confirme em Pronto. A escolha fica salva e vale para qualquer carro.', n: 'Abra a tela CONTROLES (nas configurações do jogo), toque no 4º cartão, Estilo Big Truck, e confirme em Pronto. A escolha fica salva e vale para qualquer carro.' },
    rel: ['dirigibilidade', 'big-truck'], sug: ['Quais são os modos de dirigibilidade?', 'Onde fica a arena do Big Truck?'] }),
  T({ id: 'freio', badge: 'FREIO', audio: 'controles', cat: 'controles',
    ph: ['como frear', 'como freio', 'onde fica o freio', 'freio de mao', 'como parar o carro'],
    kw: [['freio', 7]], req: ['freio'],
    s: 'Para frear, use S ou a seta para baixo no PC; o Espaço é o freio de mão, ótimo para drift. No celular, toque no botão Freio, e o Drift faz as curvas deslizarem. Segurando o freio parado, o carro começa a dar ré.',
    rel: ['re', 'drift', 'controles'], sug: ['Como dar ré?', 'Como fazer drift?'] }),
  T({ id: 're', badge: 'RÉ E NEUTRO', audio: 'controles', cat: 'controles',
    ph: ['como dar re', 'como engatar a re', 'onde fica o neutro', 'como usar o neutro', 'botao de re'],
    kw: [['re', 7], ['neutro', 6]], req: ['re', 'neutro'],
    s: 'Para dar ré, pare o carro e continue segurando S ou a seta para baixo no PC; no celular, toque no botão R. O Neutro (tecla Z no PC, botão N no celular) deixa o carro solto, sem acelerar.',
    rel: ['freio', 'controles'], sug: ['Como frear?', 'Quais são os controles?'] }),
  T({ id: 'nitro', badge: 'NITRO', audio: 'controles', cat: 'controles',
    ph: ['como usar nitro', 'como usar o nitro', 'como ativar o nitro', 'onde fica o nitro', 'botao de nitro', 'como dar turbo'],
    kw: [['nitro', 8]], req: ['nitro'],
    s: 'Para usar o nitro, segure Shift ou N no PC, ou toque no botão Nitro no celular. Ele dá um impulso forte de velocidade, perfeito nas retas das corridas. Na garagem de tunagem dá para melhorar o nitro do carro.',
    rel: ['tunagem', 'corridas'], sug: ['Onde melhorar o nitro?', 'Como aceitar uma corrida?'] }),
  T({ id: 'buzina', badge: 'BUZINA', audio: 'controles', cat: 'controles',
    ph: ['como buzinar', 'onde fica a buzina', 'botao de buzina', 'buzina de cristal'],
    kw: [['buzina', 8]], req: ['buzina'],
    s: 'Para buzinar, aperte H no PC ou o botão de Buzina no celular. Ao coletar os animais de cristal você libera a Buzina Selvagem de Cristal, com um som especial.',
    rel: ['passaros-colecionaveis', 'controles'], sug: ['Como coletar os cristais?'] }),
  T({ id: 'camera', badge: 'CÂMERA', audio: 'controles', cat: 'controles',
    ph: ['como trocar a camera', 'como mudar a camera', 'como mudar a visao', 'camera de dentro do carro', 'visao em primeira pessoa'],
    kw: [['camera', 7]], req: ['camera'],
    s: 'Para trocar a câmera, aperte C no PC ou o botão de câmera no celular. Você alterna entre a visão de trás do carro, mais afastada e de dentro, e pode arrastar a tela para olhar em volta.',
    rel: ['fotos', 'controles'], sug: ['Como tirar fotos?'] }),
  T({ id: 'entrar-sair', badge: 'ENTRAR E SAIR', audio: 'veiculos', cat: 'controles',
    ph: ['como entrar no carro', 'como sair do carro', 'como entrar no veiculo', 'como sair do veiculo', 'como pegar um carro', 'como descer do carro'],
    kw: [['entrar', 6], ['veiculo', 2], ['carro', 2]], req: ['entrar', 'sair veiculo'],
    s: 'Chegue perto de um carro, moto, barco ou jet ski e aperte E no PC, ou o botão de ação no celular, para entrar. Para sair, aperte E de novo (ou o mesmo botão). Chamar seu carro: tecla B.',
    rel: ['veiculos', 'respawn'], sug: ['Quais veículos posso dirigir?', 'Como recuperar um carro preso?'] }),
  T({ id: 'respawn', badge: 'RESPAWN E DESTRAVAR', audio: 'veiculos', cat: 'controles',
    ph: ['como respawnar o carro', 'recuperar carro', 'carro preso', 'carro capotou', 'carro travou', 'destravar o carro', 'desvirar o carro', 'carro caiu na agua', 'meu carro nao sai do lugar'],
    kw: [['respawn', 7], ['destravar', 7], ['preso', 3]],
    s: 'Se o carro capotar, ficar preso ou cair na água, aperte T (ou R) no PC, ou toque no botão 🔄 de desvirar/respawn no celular. O carro volta para a rua mais próxima, em pé e pronto para seguir. Em corrida, ele volta ao último portão.',
    rel: ['entrar-sair', 'desempenho'], sug: ['Como entrar e sair do carro?'] }),
  T({ id: 'prancha', badge: 'PRANCHA E CORRER', audio: 'veiculos', cat: 'controles',
    ph: ['como usar a prancha', 'como usar o esqui', 'botao de correr', 'como correr a pe', 'prancha flutuante', 'como voar de prancha'],
    kw: [['prancha', 8], ['correr', 2]], req: ['prancha'],
    s: 'A prancha flutuante liga e desliga com a tecla U no PC ou o botão 🛹 Prancha no celular. Ela sobe até 45 m sobre terra e mar, ganha turbo com Shift e pousa com segurança em solo firme. A pé, use o analógico ou W, A, S, D para andar e correr pela cidade.',
    rel: ['mochila', 'veiculos'], sug: ['Como usar a mochila a jato?'] }),
  T({ id: 'mochila', badge: 'MOCHILA A JATO', audio: 'veiculos', cat: 'veiculos',
    ph: ['mochila a jato', 'como usar a mochila', 'jetpack', 'como voar com a mochila'],
    kw: [['mochila', 8]], req: ['mochila'],
    s: 'A mochila a jato liga e desliga com J ou o botão 🎒. Segure Espaço ou ⤒ para subir, Ctrl, Q ou ⤓ para descer, e use o analógico ou W, A, S, D para voar para os lados. Não tem combustível para gerenciar, e ela pousa sozinha ao tocar o chão.',
    rel: ['prancha', 'helicoptero'], sug: ['Como usar a prancha?'] }),
  T({ id: 'mapa-gps', badge: 'MAPA & GPS', audio: 'cidade-solara', audioNeon: 'cidade-neon', cat: 'controles',
    ph: ['como abrir o mapa', 'como usar o gps', 'como usar o mapa', 'onde fica o mapa', 'como marcar rota', 'minimapa'],
    kw: [['mapa', 6], ['gps', 7], ['minimapa', 6]], req: ['mapa', 'gps'],
    s: 'Aperte M no PC ou toque no minimapa para abrir o mapa grande da cidade, com lugares, lojas, missões e corridas. O GPS da cidade também fica no celular do jogo e mostra em que região você está. Toque em um lugar para traçar a rota.',
    rel: ['cidade', 'celular-jogo'], sug: ['Onde estou agora?', 'Quais lugares tem no mapa?'] }),
  T({ id: 'onde-estou', badge: 'ONDE VOCÊ ESTÁ', audio: 'cidade-solara', audioNeon: 'cidade-neon', cat: 'lugares', loc: true,
    ph: ['onde estou', 'que lugar e esse', 'em que bairro estou', 'onde eu estou agora', 'qual bairro e esse', 'que regiao e essa'],
    kw: [['estou', 3], ['bairro', 3]],
    s: 'Você pode ver sua região no minimapa e no GPS do celular do jogo.',
    rel: ['mapa-gps', 'cidade'], sug: ['Quais lugares tem no mapa?'] }),

  // ===== Veículos
  T({ id: 'veiculos', badge: 'VEÍCULOS', audio: 'veiculos', cat: 'veiculos',
    ph: ['quais veiculos tem', 'quais veiculos posso dirigir', 'lista de veiculos', 'que veiculos existem'],
    kw: [['veiculo', 6]],
    s: 'Você pode dirigir carros esportivos, clássicos e SUVs, motos, bikes, o Big Truck, o ônibus turístico de 3 andares, jet skis, lanchas e iates, além de helicóptero, aviões e hidroaviões, a prancha flutuante e a mochila a jato. Chegue perto e aperte E para entrar.',
    n: 'Você pode dirigir carros esportivos, clássicos e SUVs, motos, bikes, o Big Truck, o ônibus turístico de 3 andares, jet skis, lanchas e iates, helicóptero, aviões e hidroaviões e. Chegue perto e aperte E para entrar.',
    rel: ['carros', 'motos', 'barcos'], sug: ['Quais carros tem no jogo?', 'Como pilotar o helicóptero?'] }),
  T({ id: 'carros', badge: 'CARROS', audio: 'veiculos', cat: 'veiculos',
    ph: ['quais carros tem', 'carros esportivos', 'carros classicos', 'quais suvs tem', 'qual o carro mais rapido', 'lista de carros'],
    kw: [['carro', 6], ['esportivo', 4], ['esportivos', 4], ['classico', 4], ['classicos', 4], ['suv', 5], ['suvs', 5]], req: ['carro', 'esportivo', 'esportivos', 'classico', 'classicos', 'suv', 'suvs'],
    s: 'Há carros esportivos como Vento GT, Solara GT-R, Trovão V8, Kaze RS e Aurora X1, o clássico Besouro, SUVs como SUV Costa e Jipe Duna 4x4, além de Sedã Urbano, Táxi Solara, Caminhonete Atol e Picape Trilha XL. Os esportivos são os mais rápidos; SUVs e picapes vão bem fora da estrada.',
    n: 'Há carros esportivos como Vento GT, Lúmen GT-R, Trovão V8, Kaze RS e Aurora X1, o clássico Besouro, SUVs e jipes como o Jipe Plasma 4x4, além de Táxi Lúmen e Picape Órbita XL. Os esportivos são os mais rápidos; SUVs e picapes vão bem fora da estrada.',
    melhor: { s: 'Para velocidade, os esportivos como Vento GT, Solara GT-R e Aurora X1 são os melhores; com nitro melhorado na tunagem eles ficam ainda mais rápidos.', n: 'Para velocidade, os esportivos como Vento GT, Lúmen GT-R e Aurora X1 são os melhores; com nitro melhorado na tunagem eles ficam ainda mais rápidos.' },
    rel: ['tunagem', 'motos', 'veiculos'], sug: ['Onde tunar o carro?', 'Quais motos tem?'] }),
  T({ id: 'motos', badge: 'MOTOS E BIKES', audio: 'veiculos', cat: 'veiculos',
    ph: ['quais motos tem', 'como andar de moto', 'como pegar uma moto', 'bicicletas da orla', 'como andar de bike'],
    kw: [['moto', 7], ['bike', 6]], req: ['moto', 'bike'],
    s: 'Tem a Moto Brisa 600, leve e rápida nas curvas, e bikes e patinetes pela orla para passear. Chegue perto e aperte E ou o botão de ação para subir; os controles são os mesmos dos carros.',
    rel: ['carros', 'veiculos'], sug: ['Quais carros tem no jogo?'] }),
  T({ id: 'big-truck', badge: 'BIG TRUCK', audio: 'veiculos', cat: 'veiculos',
    ph: ['big truck', 'monster truck', 'como pegar o big truck', 'onde fica o big truck', 'caminhoes monstro'],
    kw: [['bigtruck', 6], ['monster', 6]], req: ['bigtruck', 'monster'],
    s: 'O Big Truck (monster truck) é um caminhão gigante com rodas enormes e suspensão alta, que passa por cima de caixas, barris e até fileiras de carros nas rampas. Há 6 deles pelo mapa e a Arena do Big Truck, com torcida, obstáculos e 15 corridas próprias.',
    onde: { s: 'Os Big Trucks ficam espalhados pelo mapa, e a Arena do Big Truck é o grande estádio com acesso para entrar dirigindo. Procure o estádio no mapa (tecla M).', n: 'Os Big Trucks ficam espalhados pelo mapa, e a Arena do Big Truck é o grande estádio com acesso para entrar dirigindo. Procure o estádio no mapa (tecla M).' },
    rel: ['arena', 'bigtruck-dirigibilidade'], sug: ['Onde fica a arena do Big Truck?', 'O que é o Estilo Big Truck?'] }),
  T({ id: 'onibus', badge: 'ÔNIBUS TURÍSTICO', audio: 'veiculos', cat: 'veiculos',
    ph: ['onibus turistico', 'onibus de 3 andares', 'onibus de tres andares', 'como dirigir o onibus', 'onde pego o onibus'],
    kw: [['onibus', 7]], req: ['onibus'],
    s: 'O ônibus turístico de 3 andares faz uma linha pelos pontos mais bonitos: orla, lojas da praia, ilhas e píer, Ponte Norte, centro e Ponte do Pôr do Sol. O 1º andar tem a cabine e o embarque, o 2º é panorâmico fechado e o 3º é o topo aberto 360°.',
    rel: ['missoes', 'orla'], sug: ['Quais lugares tem no mapa?'] }),
  T({ id: 'jetski', badge: 'JET SKI', audio: 'veiculos', cat: 'veiculos',
    ph: ['como andar de jet ski', 'onde tem jet ski', 'jet ski'],
    kw: [['jetski', 8]], req: ['jetski'],
    s: 'Os jet skis ficam perto dos píeres e da marina. Chegue perto de um na água e aperte E para subir. Com ele você passeia pela baía e disputa as corridas de jet ski, como a Copa Jet Maré.',
    rel: ['corridas-agua', 'lancha'], sug: ['Como funcionam as corridas na água?'] }),
  T({ id: 'lancha', badge: 'LANCHAS E IATES', audio: 'veiculos', cat: 'veiculos',
    ph: ['como pegar uma lancha', 'onde tem lancha', 'como dirigir o barco', 'onde tem iate', 'lanchas e iates'],
    kw: [['lancha', 7]], req: ['lancha'],
    s: 'Lanchas e iates ficam na marina, nos píeres e perto da praia. Chegue perto e aperte E para embarcar. Na água, acelere com W ou VEL e faça as curvas com cuidado; há regatas de lancha pela baía.',
    rel: ['corridas-agua', 'jetski'], sug: ['Como funcionam as corridas na água?'] }),
  T({ id: 'barcos', badge: 'VEÍCULOS NA ÁGUA', audio: 'veiculos', cat: 'veiculos',
    ph: ['veiculos na agua', 'veiculos aquaticos', 'o que da para usar na agua'],
    kw: [],
    s: 'Na água você usa jet skis, lanchas e iates, e os hidroaviões pousam e decolam no mar. A prancha flutuante também passa sobre o mar.',
    rel: ['jetski', 'lancha', 'aviao'] }),
  T({ id: 'helicoptero', badge: 'HELICÓPTERO', audio: 'veiculos', cat: 'veiculos',
    ph: ['como pilotar o helicoptero', 'onde fica o helicoptero', 'como chamar o helicoptero', 'como voar de helicoptero', 'helicoptero'],
    kw: [['heli', 8]], req: ['heli'],
    s: 'Há um helicóptero pilotável no heliponto da praia, e você também pode chamar um com a tecla G. Para subir use Espaço, para descer use Ctrl, e W, A, S, D ou o analógico movem para frente e para os lados. É só passeio e vista lá de cima.',
    onde: { s: 'O helicóptero pilotável fica no heliponto da praia. Você também pode chamar um com a tecla G.', n: 'O helicóptero pilotável fica no heliponto da praia. Você também pode chamar um com a tecla G.' },
    rel: ['aviao', 'camera'], sug: ['Como pilotar o avião?'] }),
  T({ id: 'aviao', badge: 'AVIÕES E HIDROAVIÃO', audio: 'veiculos', cat: 'veiculos',
    ph: ['como pilotar o aviao', 'como pegar o aviao', 'hidroaviao', 'como chamar o aviao', 'corrida de aviao'],
    kw: [['aviao', 8]], req: ['aviao'],
    s: 'Os aviões e hidroaviões ficam no hidroporto e decolam da água. Chame um com a tecla Y. Há 10 corridas de avião com argolas luminosas no céu e manobras como barril (Q), looping (R) e giro radical (T), com turbo no Shift ou N.',
    onde: { s: 'Os aviões e hidroaviões ficam no hidroporto. Você também pode chamar um com a tecla Y.', n: 'Os aviões e hidroaviões ficam no hidroporto. Você também pode chamar um com a tecla Y.' },
    rel: ['helicoptero', 'corridas'], sug: ['Como pilotar o helicóptero?'] }),
  T({ id: 'carros-voadores', badge: 'VEICULOS AEREOS', audioNeon: 'veiculos-neon', audio: 'veiculos', cat: 'veiculos', neonOnly: true,
    ph: ['carros voadores', 'carro voador', 'voadores 2088', 'como voar com o carro', 'como decolar o carro', 'corrida aerea de carro', 'corridas de carros voadores'],
    kw: [['voadores', 9], ['voar', 3], ['decolar', 4]], req: ['voadores'],
    n: 'Para ver a cidade do alto, use o helicóptero, o avião ou hidroavião, a mochila a jato ou a prancha flutuante.',
    s: '',
    rel: ['helicoptero', 'celular-jogo'], sug: ['Como abrir o celular do jogo?', 'Como pilotar o helicóptero?'] }),

  // ===== Corridas e desafios
  T({ id: 'corridas', badge: 'CORRIDAS', audio: 'corridas', audioNeon: 'corridas-neon', cat: 'corridas',
    ph: ['quantas corridas tem', 'quais corridas tem', 'quais sao as corridas', 'como fazer corrida', 'tipos de corrida'],
    kw: [['corrida', 6]],
    s: 'Solara Bay tem mais de 100 corridas de rua e rachas (como Sprint da Orla Dourada, Circuito das Palmeiras e Racha das Duas Pontes), 20 provas de drift, regatas de lancha e jet ski, o Circuito Solara Bay, corridas na ponte e 10 corridas de avião.',
    n: 'Neon Distrito 2088 tem mais de 100 corridas de rua e rachas, 20 provas de drift, regatas de lancha e jet ski, corridas na ponte, 10 corridas de avião e 20 aerocorridas 2088 no céu.',
    rel: ['aceitar-corrida', 'drift', 'corridas-agua'], sug: ['Como aceitar uma corrida?', 'Como fazer drift?'] }),
  T({ id: 'corrida-rua', badge: 'CORRIDAS DE RUA', audio: 'corridas', audioNeon: 'corridas-neon', cat: 'corridas',
    ph: ['corrida de rua', 'corridas de rua', 'racha de rua', 'sprint da orla'],
    kw: [['corrida', 3], ['rua', 4], ['sprint', 5]], req: ['rua', 'sprint'],
    s: 'Nas corridas de rua você disputa contra rivais pelas avenidas, passando pelos portões luminosos até a chegada. Vá até a largada, pare dentro do raio de 10 m e clique em Aceitar corrida para começar.',
    rel: ['aceitar-corrida', 'premios'], sug: ['Como aceitar uma corrida?', 'Quais são os prêmios?'] }),
  T({ id: 'drift', badge: 'DRIFT', audio: 'corridas', audioNeon: 'corridas-neon', cat: 'corridas',
    ph: ['corrida de drift', 'como fazer drift', 'como derrapar', 'provas de drift', 'drift de rua'],
    kw: [['drift', 8]], req: ['drift'],
    s: 'Para fazer drift, entre rápido na curva e use o freio de mão (Espaço no PC ou o botão Drift no celular) enquanto vira. Há 20 provas de drift: 10 clássicas, como Curva da Orla Sul e Grande Circuito Drift Noturno, e 10 de drift de rua com cones, arcos luminosos e barreiras. Pontue mantendo o carro deslizando.',
    rel: ['corridas', 'freio'], sug: ['Quais corridas tem no jogo?'] }),
  T({ id: 'circuito', badge: 'CIRCUITO SOLARA BAY', audio: 'corridas', audioNeon: 'corridas-neon', cat: 'corridas', loc: true,
    ph: ['circuito solara bay', 'circuito plasma', 'onde fica o circuito', 'como correr no circuito', 'serpentina'],
    kw: [['circuito', 7], ['serpentina', 6]], req: ['circuito', 'serpentina'],
    s: 'O Circuito Solara Bay fica na região sul do mapa, numa área de curvas em serpentina. Vá até a largada e aceite o convite da corrida para disputar as voltas. A tecla K também leva você às provas da serpentina.',
    n: 'O Circuito Plasma fica na região sul do mapa de Neon Distrito, numa área de curvas em serpentina. Vá até a largada e aceite o convite da corrida para disputar as voltas.',
    rel: ['corridas', 'aceitar-corrida'], sug: ['Como aceitar uma corrida?'] }),
  T({ id: 'corridas-agua', badge: 'CORRIDAS NA ÁGUA', audio: 'corridas', audioNeon: 'corridas-neon', cat: 'corridas',
    ph: ['corridas na agua', 'corrida de lancha', 'corrida de jet ski', 'regatas', 'corrida no mar'],
    kw: [['corrida', 3], ['lancha', 4], ['jetski', 4], ['agua', 3], ['mar', 3]], req: ['lancha', 'jetski', 'regata'], boostRace: true,
    s: 'Na baía há regatas de lancha e de jet ski, como Circuito Recife Dourado, Copa Maré Alta, Raia das Lanchas e Copa Jet Maré. Chegue perto da largada na água, pare e clique em Aceitar corrida; passe pelas boias até a chegada.',
    rel: ['jetski', 'lancha', 'aceitar-corrida'], sug: ['Como andar de jet ski?'] }),
  T({ id: 'corrida-ponte', badge: 'CORRIDAS NA PONTE', audio: 'corridas', audioNeon: 'corridas-neon', cat: 'corridas',
    ph: ['corrida na ponte', 'corridas na ponte', 'desafio da ponte', 'racha das duas pontes', 'ponte do mar'],
    kw: [['ponte', 5], ['corrida', 3]], req: ['ponte'],
    s: 'As corridas na ponte, como o Desafio da Ponte do Mar e a Racha das Duas Pontes, cruzam as pontes sobre a baía em alta velocidade. Durante a prova, a rádio dos pilotos conversa com você. A tecla O também leva às provas da ponte.',
    rel: ['pontes', 'corridas'], sug: ['Onde ficam as pontes?'] }),
  T({ id: 'aceitar-corrida', badge: 'ACEITAR CORRIDA', audio: 'corridas', audioNeon: 'corridas-neon', cat: 'corridas',
    ph: ['como aceitar corrida', 'como aceitar uma corrida', 'como comecar uma corrida', 'como entrar na corrida', 'como iniciar corrida', 'convite de corrida', 'nao consigo comecar a corrida'],
    kw: [['aceitar', 7], ['convite', 6], ['comecar', 2], ['iniciar', 3], ['corrida', 3]], req: ['aceitar', 'convite', 'comecar', 'iniciar'],
    s: 'Para aceitar uma corrida, vá até a largada e chegue bem perto, dentro do raio de 10 m. O convite aparece à esquerda; parado, você pode escolher nível e distância e clicar em Aceitar corrida. A tecla E ou o botão de ação não iniciam a corrida.',
    rel: ['corridas', 'premios'], sug: ['Quais são os prêmios das corridas?'] }),
  T({ id: 'premios', badge: 'PRÊMIOS', audio: 'dinheiro-garagem', cat: 'corridas',
    ph: ['quais os premios', 'premio das corridas', 'o que eu ganho nas corridas', 'recompensa das corridas', 'quanto ganho por corrida'],
    kw: [['premio', 7], ['premios', 7], ['recompensa', 6], ['recompensas', 6]], req: ['premio', 'premios', 'recompensa', 'recompensas'],
    s: 'Vencer corridas rende dinheiro e fama, e quanto melhor a posição e o nível escolhido, maior a recompensa. As vitórias também aumentam seus seguidores no Modo História e ajudam a liberar novos capítulos.',
    rel: ['dinheiro', 'fama', 'corridas'], sug: ['Como ganhar dinheiro rápido?'] }),

  // ===== Lugares do mapa
  T({ id: 'cidade', badge: 'A CIDADE', audio: 'cidade-solara', audioNeon: 'cidade-neon', cat: 'lugares', loc: true,
    ph: ['sobre a cidade', 'me fala da cidade', 'o que tem na cidade', 'lugares da cidade', 'lugares do mapa', 'quais lugares tem', 'onde ir'],
    kw: [['cidade', 5], ['lugar', 5], ['bairro', 3]],
    s: 'Solara Bay é inspirada em Miami Beach! Explore a praia, a orla e o calçadão, os píeres, o centro, as Pontes Norte e Pôr do Sol, as ilhas, a Marina, a Mega Garagem, a Arena do Big Truck, o Circuito Solara Bay, as lojas da orla e sua casa com garagem.',
    n: 'Neon Distrito 2088 é uma metrópole futurista cheia de luzes! Explore a orla de vidro, a Av. Holofote, a Ponte Violeta, o Farol de Lúmen, as Ilhas Prisma, a Marina Lúmen, o Núcleo Central, o Autódromo Íon, a Arena do Big Truck e as 8 Torres 2088.',
    rel: ['praia', 'orla', 'centro'], sug: ['Onde fica a praia?', 'Onde ficam as lojas da orla?'] }),
  T({ id: 'praia', badge: 'PRAIA', audio: 'cidade-solara', audioNeon: 'cidade-neon', cat: 'lugares', loc: true,
    ph: ['onde fica a praia', 'a praia', 'ir para a praia', 'praia de solara', 'na areia'],
    kw: [['praia', 7]], req: ['praia'],
    s: 'A praia fica no lado leste da ilha, com areia clara, guarda-sóis, quadras de vôlei e os pássaros voando em bando. O carro alcança a areia e o mar raso, e o heliponto fica ali perto.',
    n: 'A praia fica no lado leste, junto à Orla de Vidro, com areia clara, quadras e os pássaros voando em bando. O heliponto fica ali perto.',
    onde: { s: 'A praia fica no lado leste do mapa, depois da orla e do calçadão. Siga para o leste a partir da Ocean Drive.', n: 'A praia fica no lado leste do mapa, depois da Orla de Vidro.' },
    rel: ['orla', 'pier', 'passaros-colecionaveis'], sug: ['Onde fica a orla?'] }),
  T({ id: 'orla', badge: 'ORLA E CALÇADÃO', audio: 'cidade-solara', audioNeon: 'cidade-neon', cat: 'lugares', loc: true,
    ph: ['onde fica a orla', 'o calcadao', 'onde fica o calcadao', 'ocean drive', 'passear na orla'],
    kw: [['orla', 7], ['calcadao', 7]], req: ['orla', 'calcadao'],
    s: 'A orla e o calçadão acompanham a praia, ao longo da Ocean Drive, com palmeiras, prédios art déco, bikes e as lojas da orla. É um ótimo lugar para passear a pé ou de carro devagar.',
    n: 'A Orla de Vidro acompanha a praia, com luzes neon, passarelas e as lojas da orla. É um ótimo lugar para passear a pé ou de carro devagar.',
    rel: ['praia', 'lojas-orla'], sug: ['Onde ficam as lojas da orla?'] }),
  T({ id: 'pier', badge: 'PÍER', audio: 'cidade-solara', audioNeon: 'cidade-neon', cat: 'lugares', loc: true,
    ph: ['onde fica o pier', 'o pier', 'ir ao pier', 'pieres'],
    kw: [['pier', 8]], req: ['pier'],
    s: 'Os píeres avançam sobre o mar a partir da praia e das ilhas, como a Ilha dos Esportes e o Píer. Perto deles ficam jet skis e lanchas, e o ônibus turístico passa por ali.',
    rel: ['jetski', 'praia'], sug: ['Onde tem jet ski?'] }),
  T({ id: 'centro', badge: 'CENTRO', audio: 'cidade-solara', audioNeon: 'cidade-neon', cat: 'lugares', loc: true,
    ph: ['onde fica o centro', 'o centro da cidade', 'downtown', 'arranha ceus'],
    kw: [['centro', 6]], req: ['centro'],
    s: 'O Centro (Downtown) fica a oeste da baía, com arranha-céus, avenidas largas e muito movimento. Ali perto ficam a Mega Torre e a sua casa à beira-mar, no sul do Centro.',
    n: 'O Núcleo Central fica a oeste da baía, com torres iluminadas, avenidas largas e muito movimento. Ali perto fica a sua casa.',
    rel: ['casa', 'cidade'], sug: ['Onde fica minha casa?'] }),
  T({ id: 'pontes', badge: 'PONTES', audio: 'cidade-solara', audioNeon: 'cidade-neon', cat: 'lugares', loc: true,
    ph: ['onde ficam as pontes', 'quais pontes tem', 'ponte norte', 'ponte do por do sol', 'atravessar a ponte'],
    kw: [['ponte', 6]], req: ['ponte'],
    s: 'As pontes ligam a ilha da praia ao continente e às ilhas: a Ponte Norte, a Ponte do Pôr do Sol e as pontes altas da praia que levam às quadras. Dá para passar por baixo das pontes altas e por cima do tabuleiro.',
    n: 'As pontes ligam as regiões de Neon Distrito, como a Ponte Violeta e as pontes altas que levam às ilhas. Dá para passar por baixo das pontes altas e por cima do tabuleiro.',
    rel: ['corrida-ponte', 'cidade'], sug: ['Como são as corridas na ponte?'] }),
  T({ id: 'arena', badge: 'ARENA DO BIG TRUCK', audio: 'cidade-solara', audioNeon: 'cidade-neon', cat: 'lugares', loc: true,
    ph: ['arena do big truck', 'onde fica a arena', 'estadio do monster truck', 'arena monster truck'],
    kw: [['arena', 7], ['estadio', 6]], req: ['arena', 'estadio'],
    s: 'A Arena do Big Truck é um grande estádio com acesso para entrar dirigindo, torcida animada, rampas sobre fileiras de carros, obstáculos e caixas, barris e cones que quebram. Lá acontecem 15 corridas próprias do Big Truck.',
    onde: { s: 'Procure o grande estádio da Arena do Big Truck no mapa (tecla M) e entre dirigindo pelo acesso principal.', n: 'Procure o grande estádio da Arena do Big Truck no mapa (tecla M) e entre dirigindo pelo acesso principal.' },
    rel: ['big-truck'], sug: ['Como pegar o Big Truck?'] }),
  T({ id: 'lojas-orla', badge: 'LOJAS DA ORLA', audio: 'dinheiro-garagem', cat: 'lugares', loc: true,
    ph: ['lojas da orla', 'onde ficam as lojas', 'lojas da praia', 'quais lojas tem'],
    kw: [['loja', 5], ['orla', 3]], req: ['loja'],
    s: 'Há 5 lojas na orla, de frente para a praia e o calçadão, com fachadas envidraçadas e interiores completos. Entre a pé, converse com os atendentes e compre refeições que recuperam sua energia. Elas aparecem no minimapa.',
    rel: ['orla', 'lojas-roupas'], sug: ['Onde comprar roupas?'] }),
  T({ id: 'casa', badge: 'CASA E GARAGEM', audio: 'dinheiro-garagem', cat: 'lugares', loc: true,
    ph: ['onde fica minha casa', 'minha casa', 'onde fica a garagem', 'mega garagem', 'ir para casa'],
    kw: [['casa', 6], ['garagem', 4], ['loft', 6]], req: ['casa', 'garagem', 'loft'],
    s: 'Sua casa é um loft moderno à beira-mar, no sul do Centro, com garagem para os seus carros, um ponto para trocar de visual, salvar o progresso e passar o tempo. A Mega Garagem é onde ficam muitos veículos da cidade.',
    n: 'Sua casa é o Loft Prisma, com garagem para os seus carros, um ponto para trocar de visual, salvar o progresso e passar o tempo.',
    rel: ['tunagem', 'centro'], sug: ['Onde tunar o carro?'] }),
  T({ id: 'bairros', badge: 'BAIRROS', audio: 'cidade-solara', audioNeon: 'cidade-neon', cat: 'lugares', loc: true,
    ph: ['quais bairros tem', 'bairros da cidade', 'nomes dos bairros', 'regioes do mapa'],
    kw: [['bairro', 7]], req: ['bairro'],
    s: 'As regiões de Solara Bay são Praia de Solara, Solara Beach, Ponta Sul, Baía de Solara, Centro (Downtown), Autódromo Neon, Circuito Solara Bay e Glades. Pergunte "onde estou?" para eu dizer em qual você está agora.',
    n: 'As regiões de Neon Distrito são Orla de Vidro, Canal Lúmen, Ponta Violeta, Baía de Plasma, Núcleo Central, Autódromo Íon e Circuito Plasma. Pergunte "onde estou?" para eu dizer em qual você está agora.',
    rel: ['onde-estou', 'cidade'], sug: ['Onde estou agora?'] }),

  // ===== Lojas, personalização e armaduras
  T({ id: 'tunagem', badge: 'TUNAGEM E OFICINA', audio: 'dinheiro-garagem', cat: 'lojas', loc: true,
    ph: ['onde tunar o carro', 'como tunar', 'garagem de tunagem', 'melhorar o nitro', 'colocar aerofolio', 'trocar escapamento', 'adesivos do carro'],
    kw: [['tunagem', 8], ['aerofolio', 6], ['escapamento', 6], ['adesivo', 5]], req: ['tunagem', 'aerofolio', 'escapamento', 'adesivo'],
    s: 'Na Garagem de Tunagem você personaliza o carro com pintura, adesivos, aerofólio, escapamento e nitro, incluindo o Nitro Máximo com chama forte. Entre dirigindo e escolha as peças; as mudanças custam dinheiro e ficam salvas.',
    rel: ['pintura', 'nitro', 'casa'], sug: ['Onde pintar o carro?'] }),
  T({ id: 'pintura', badge: 'PINTURA', audio: 'dinheiro-garagem', cat: 'lojas', loc: true,
    ph: ['onde pintar o carro', 'como pintar o carro', 'trocar a cor do carro', 'mudar a cor do carro', 'oficina de pintura'],
    kw: [['pintura', 8]], req: ['pintura'],
    s: 'Para pintar o carro, leve-o à oficina de pintura ou à garagem de tunagem, escolha a cor que quiser e confirme. A nova cor fica salva no seu carro.',
    rel: ['tunagem'], sug: ['Onde tunar o carro?'] }),
  T({ id: 'lojas-roupas', badge: 'ROUPAS', audio: 'dinheiro-garagem', cat: 'lojas', loc: true,
    ph: ['onde comprar roupas', 'loja de roupas', 'trocar de roupa', 'mudar o visual', 'boutique'],
    kw: [['roupa', 7], ['loja', 2]], req: ['roupa'],
    s: 'Para trocar de roupa e visual, visite a boutique de roupas ou o ponto de visual da sua casa. Você também pode trocar de avatar pelo celular do jogo. Os visuais comprados ficam salvos.',
    rel: ['armaduras', 'lojas-orla', 'casa'], sug: ['Como conseguir armaduras?'] }),
  T({ id: 'armaduras', badge: 'ARMADURAS', audio: 'dinheiro-garagem', cat: 'lojas', loc: true,
    ph: ['armaduras futuristicas', 'como conseguir armadura', 'exo armaduras', 'onde tem armaduras', 'armadura da solara'],
    kw: [['armadura', 8]], req: ['armadura'],
    s: 'Existem 4 exo-armaduras metálicas futuristas e articuladas. Escolha a sua na seleção de avatar, pelo celular do jogo ou no ponto de visual, e troque quando quiser. É só visual e diversão: ninguém se machuca.',
    rel: ['lojas-roupas', 'celular-jogo'], sug: ['Onde comprar roupas?'] }),
  T({ id: 'celular-jogo', badge: 'CELULAR DO JOGO', audio: 'radio-musica', cat: 'lojas',
    ph: ['celular do jogo', 'como abrir o celular', 'apps do celular', 'aplicativos do celular', 'telefone do jogo'],
    kw: [['celular', 5]], req: ['celular'],
    s: 'Abra o celular do jogo com a tecla P ou o botão de celular. Nele ficam missões, avatar, GPS, Modo TV, rádio e outros apps. Para fechar, aperte P ou Esc.',
    n: 'Abra o celular do jogo com a tecla P ou o botão de celular. Nele ficam missões, avatar, GPS, Modo TV e rádio. Para fechar, aperte P ou Esc.',
    rel: ['radio', 'missoes'], sug: ['Como ouvir a rádio?'] }),
  T({ id: 'radio', badge: 'RÁDIO & MÚSICA', audio: 'radio-musica', cat: 'lojas',
    ph: ['como ouvir musica', 'como ligar o radio', 'aguia solar som', 'estacoes de radio', 'trocar de musica'],
    kw: [['radio', 7], ['aguia', 6]], req: ['radio', 'aguia'],
    s: 'O jogo tem música com a estação Águia Solar Som, com trilhas especiais, e a rádio dos pilotos durante as provas na ponte. No celular do jogo, o app Modo TV tem 6 canais de câmera ao vivo tocando a trilha automaticamente.',
    rel: ['celular-jogo'], sug: ['Como abrir o celular do jogo?'] }),

  // ===== Dicas, segredos e ajuda rápida
  T({ id: 'dinheiro-rapido', badge: 'DINHEIRO RÁPIDO', audio: 'dinheiro-garagem', cat: 'dicas',
    ph: ['como ganhar dinheiro rapido', 'dinheiro rapido', 'jeito facil de ganhar dinheiro', 'como ficar rico'],
    kw: [['dinheiro', 4], ['rapido', 4]], req: ['dinheiro'],
    s: 'Para ganhar dinheiro mais rápido, faça uma sequência de corridas e escolha níveis mais difíceis, que pagam melhor. Entre uma corrida e outra, colete pássaros ($300 cada, $2.000 de bônus ao achar os 10) e animais de cristal, e faça entregas e táxi.',
    rel: ['dinheiro', 'passaros-colecionaveis', 'premios'], sug: ['Onde estão os pássaros colecionáveis?'] }),
  T({ id: 'desempenho', badge: 'DESEMPENHO', audio: 'dicas-sistema', cat: 'dicas',
    ph: ['jogo travando', 'melhorar o desempenho', 'melhorar os graficos', 'jogo lento', 'esta com lag', 'qualidade grafica'],
    kw: [['desempenho', 8], ['lag', 6], ['lento', 4], ['graficos', 5], ['fps', 6]], req: ['desempenho', 'lag', 'lento', 'graficos', 'fps'],
    s: 'Se o jogo estiver lento, feche outras abas e aplicativos, e escolha uma qualidade gráfica menor nas configurações. No celular, jogar com o aparelho carregando e com menos apps abertos ajuda a manter tudo fluido.',
    rel: ['salvar'], sug: ['Como salvar o jogo?'] }),
  T({ id: 'fotos', badge: 'FOTOS', audio: 'missoes', cat: 'dicas',
    ph: ['como tirar foto', 'como tirar fotos', 'modo foto', 'tirar uma foto', 'fotografar'],
    kw: [['foto', 8]], req: ['foto'],
    s: 'Para tirar foto, aperte F no PC ou use o modo foto. As fotos podem ir para o feed do Modo História e render curtidas e seguidores. As missões de fotos pedem para fotografar pontos da cidade.',
    rel: ['fama', 'camera'], sug: ['Como ganhar fama e seguidores?'] }),
  T({ id: 'passaros-colecionaveis', badge: 'PÁSSAROS & CRISTAIS', audio: 'passaros-colecionaveis', cat: 'dicas',
    ph: ['quais passaros tem', 'quantos passaros tem', 'passaro rosa', 'animais de cristal', 'colecionaveis do jogo', 'presentes do jogo', 'onde estao os passaros'],
    kw: [['passaro', 7], ['cristal', 6], ['colecionavel', 6]], req: ['passaro', 'cristal', 'colecionavel'],
    s: 'Pela praia voam 100 pássaros 3D de 10 espécies, como o Colhereiro-rosado, o Flamingo e a Garça-branca. Há 10 pássaros colecionáveis ($300 cada, $2.000 de bônus ao completar), mais de 30 animais de cristal e presentes com superpoderes, como a Mochila Turbo, a Prancha Flutuante e o Planador.',
    rel: ['dinheiro-rapido', 'prancha'], sug: ['Como ganhar dinheiro rápido?'] }),
  T({ id: 'salvar', badge: 'SALVAR E SAIR', audio: 'dicas-sistema', cat: 'dicas',
    ph: ['como salvar o jogo', 'salva sozinho', 'como sair do jogo', 'tela inteira', 'tela limpa', 'como pausar'],
    kw: [['salvar', 6], ['sair', 3], ['pausa', 5], ['tela', 3]],
    s: 'Seu progresso é salvo automaticamente no navegador enquanto você joga. Use o botão Sair no topo para voltar à tela inicial com segurança, o botão ⛶ Tela inteira quando aparecer e o modo Tela Limpa para dirigir com visão livre. Esc ou P pausa o jogo.',
    rel: ['progresso', 'desempenho'], sug: ['Meu progresso fica salvo?'] }),
  T({ id: 'explorar-solara', badge: 'EXPLORAR COM A SOLARA', audio: 'como-jogar', cat: 'dicas',
    ph: ['quem e voce', 'quem e a solara', 'o que voce faz', 'voce pode me ajudar', 'explorar com a solara', 'o que posso perguntar'],
    kw: [['solara', 3], ['ajuda', 3]],
    s: 'Eu sou a Solara, sua guia no jogo! Pergunte sobre controles, dirigibilidade, veículos, corridas, lugares, lojas, missões e dicas. Também entendo continuações como "e onde fica?" ou "me dá mais dicas".',
    n: 'Eu sou a Solara, sua guia em Neon Distrito 2088! Pergunte sobre controles, dirigibilidade, veículos, corridas, lugares, lojas, missões e dicas. Também entendo continuações como "e onde fica?" ou "me dá mais dicas".',
    rel: ['como-jogar', 'cidade'], sug: ['Como jogar o jogo?', 'Quais lugares tem no mapa?'] }),
  // ---- t586: Ilha Off-Road (ponte, motocross, manobras, rally, lama/poças/morros, animais, torcida, objetos)
  T({ id: 'ilha-offroad', badge: 'ILHA OFF-ROAD', audio: 'cidade-solara', audioNeon: 'cidade-neon', cat: 'lugares', loc: true,
    ph: ['ilha offroad', 'onde fica a ilha offroad', 'como chego na ilha offroad', 'como ir para a ilha offroad', 'ponte da ilha', 'ponte da ilha offroad', 'ponte nova', 'ponte estaiada', 'ponte de 150 metros'],
    kw: [['offroad', 8], ['ponte', 2]], req: ['offroad'],
    s: 'A Ilha Off-Road fica fora da cidade, ao norte. A Ponte da Ilha começa na rua sem saída ao lado da Arena do Big Truck, com placa e pórtico iluminado: é estaiada, larga (16 m), com guarda-corpo de vidro, luzes de LED e vão central de 150 m entre as duas torres. Dá para ir de carro, moto, bike ou a pé. A ilha tem 3 km de lado, estradas de terra largas, morros, lagoas, rampas, ondulações, lama e poças.',
    n: 'A Ilha Off-Road fica fora de Neon Distrito, ao norte. A Ponte da Ilha começa na rua sem saída ao lado da Arena do Big Truck, com placa e pórtico de neon: é estaiada, larga (16 m), com guarda-corpo de vidro, LEDs e vão central de 150 m entre as duas torres. Dá para ir de carro, moto, bike ou a pé. A ilha tem 3 km de lado, estradas de terra largas, morros, lagoas, rampas, ondulações, lama e poças.',
    onde: { s: 'Vá até a Arena do Big Truck e siga pela rua sem saída ao lado: a rampa da Ponte da Ilha sobe para o norte. Atalho: botão 🏁 (ou tecla O na ilha) e escolha Ir com a moto MX, Ir com o rally ou Ir a pé.', n: 'Vá até a Arena do Big Truck e siga pela rua sem saída ao lado: a rampa da Ponte da Ilha sobe para o norte. Atalho: botão 🏁 (ou tecla O na ilha) e escolha Ir com a moto MX, Ir com o rally ou Ir a pé.' },
    rel: ['motocross', 'rally', 'arena'], sug: ['Como são as corridas de motocross?', 'Como fazer manobras no ar?'] }),
  T({ id: 'motocross', badge: 'MOTOCROSS', audio: 'corridas', cat: 'corridas', boostRace: true,
    ph: ['corridas de motocross', 'corrida de motocross', 'motocross', 'moto de motocross', 'moto de trilha', 'corrida de moto na ilha'],
    kw: [['motocross', 8]], req: ['motocross'],
    s: 'São 30 corridas de motocross na Ilha Off-Road, cada uma com traçado próprio, rampas altas e ondulações. Você pilota a Moto Motocross Trovão 450 (alta, de suspensão longa e pneus cravados) contra 5 rivais, com torcida nas arquibancadas. Escolha no portal da praça da ilha ou no botão 🏁, aba Motocross. O prêmio depende da posição, e as manobras dão pontos e nitro.',
    rel: ['manobras-motocross', 'ilha-offroad'], sug: ['Como fazer manobras no ar?', 'Onde fica a Ilha Off-Road?'] }),
  T({ id: 'manobras-motocross', badge: 'MANOBRAS NO AR', audio: 'controles', cat: 'controles',
    ph: ['manobras', 'como fazer manobras', 'manobras no ar', 'como fazer backflip', 'backflip', 'superman', 'whip', 'heelclicker', 'nohander', 'manobras de motocross'],
    kw: [['manobra', 8], ['motocross', 2]], req: ['manobra'],
    s: 'No ar, com a moto de motocross: 1 Backflip, 2 Superman, 3 Whip, 4 Heel Clicker e 5 No-Hander (teclas 1 a 5 ou os botões redondos na tela do celular). Termine a manobra antes de tocar o chão: o pouso perfeito dá pontos e nitro, e juntar manobras no mesmo salto multiplica os pontos. Se a manobra não terminar a tempo, a moto cai e perde velocidade.',
    rel: ['motocross'], sug: ['Como são as corridas de motocross?'] }),
  T({ id: 'rally', badge: 'RALLY', audio: 'corridas', cat: 'corridas', boostRace: true,
    ph: ['corridas de rally', 'corrida de rally', 'rally', 'carro de rally', 'corrida de rally na ilha'],
    kw: [['rally', 8]], req: ['rally'],
    s: 'São 50 corridas de rally ponto a ponto na Ilha Off-Road, cada uma com trechos diferentes de terra, lama e poças. O carro de rally R5 4x4 tem gaiola, aerofólio, faróis auxiliares e suspensão alta, e derrapa de lado na terra. Você enfrenta 5 equipes rivais; escolha no portal da praça da ilha ou no botão 🏁, aba Rally.',
    rel: ['lama-pocas', 'ilha-offroad'], sug: ['Como passar na lama e nas poças?', 'Onde fica a Ilha Off-Road?'] }),
  T({ id: 'lama-pocas', badge: 'LAMA, POÇAS E MORROS', audio: 'dicas-sistema', cat: 'dicas',
    ph: ['lama', 'pocas', 'pocas de agua', 'aquaplanagem', 'como passar na lama', 'como passar nas pocas', 'morros da ilha'],
    kw: [['lama', 7], ['poca', 7], ['aquaplanagem', 8], ['morro', 3]], req: ['lama', 'poca', 'aquaplanagem', 'morro'],
    s: 'Na lama o veículo perde aderência e velocidade e espirra barro: acelere com calma e mantenha a linha. Nas poças a água espirra e, acima de uns 85 km/h, dá aquaplanagem: o volante fica leve e o veículo escorrega, então alivie antes. Os morros íngremes da ilha seguram na subida e embalam na descida, e rampas e ondulações jogam a moto para o ar.',
    rel: ['rally', 'motocross'], sug: ['Como são as corridas de rally?'] }),
  T({ id: 'animais-ilha', badge: 'ANIMAIS E TORCIDA', audio: 'cidade-solara', audioNeon: 'cidade-neon', cat: 'lugares',
    ph: ['animais da ilha', 'jacares', 'crocodilos', 'capivaras', 'bichos da ilha', 'torcida da ilha', 'torcida das corridas'],
    kw: [['animal', 7], ['torcida', 6]], req: ['animal', 'torcida'],
    s: 'A Ilha Off-Road tem vida: jacarés e tartarugas nas lagoas, garças, capivaras e iguanas nas margens e bandos de pássaros no céu. Eles se afastam quando você chega perto, então vá devagar perto das lagoas. Nas corridas, a torcida nas arquibancadas vibra na largada, nas rampas, na lama e na chegada.',
    rel: ['ilha-offroad'], sug: ['Onde fica a Ilha Off-Road?'] }),
  T({ id: 'objetos-ilha', badge: 'OBJETOS DA ILHA', audio: 'dicas-sistema', cat: 'dicas',
    ph: ['objetos da ilha', 'caixotes', 'barris', 'fichas', 'trofeus', 'quebrar caixotes', 'coletar fichas'],
    kw: [['quebravel', 8]], req: ['quebravel'],
    s: 'Pelas estradas da Ilha Off-Road há caixotes (50 pontos), placas de treino (40), cones (20) e barris (60) para quebrar passando por cima, e fichas (100) e troféus (500) para coletar. Cada um tem som e efeito e soma pontos; eles voltam depois de um tempo.',
    rel: ['ilha-offroad'], sug: ['Como fazer manobras no ar?'] }),
  // ---- t587: Distrito Tóquio (quarteirão japonês, lojas entráveis, cultura, segredos e armaduras Samurai/Shinobi)
  T({ id: 'distrito-toquio', badge: 'DISTRITO TÓQUIO', audio: 'cidade-solara', audioNeon: 'cidade-neon', cat: 'lugares', loc: true,
    ph: ['distrito toquio', 'quarteirao toquio', 'bairro toquio', 'onde fica o distrito toquio', 'onde fica toquio', 'bairro japones', 'quarteirao japones', 'rua sakura', 'portal torii', 'como chego no distrito toquio'],
    kw: [['toquio', 9], ['japones', 6], ['torii', 7]], req: ['toquio', 'japones', 'torii'],
    s: 'O Distrito Tóquio (東京地区) é um quarteirão japonês inteiro no Centro, entre a Av. 5 Centro e a Av. 4 Centro, de frente para a Rua 1 Centro. A entrada tem um grande portal Torii vermelho com placa bilíngue e uma lanterna gigante; dali sai a Rua Sakura, cruzada pelo Beco das Lanternas, até o portal norte. Ao lado do portal há um mapa de rua (tecla E para usar), e no mapa do jogo o quarteirão aparece com o símbolo ⛩️.',
    n: 'O Distrito Tóquio 2088 (東京地区) é um quarteirão japonês inteiro no Núcleo Central, entre a Av. 5 Centro e a Av. 4 Centro, de frente para a Rua 1 Centro. A entrada tem um grande portal Torii de neon com placa bilíngue e uma lanterna gigante; dali sai a Rua Sakura, cruzada pelo Beco das Lanternas, até o portal norte. Ao lado do portal há um mapa de rua (tecla E para usar), e no mapa o quarteirão aparece com o símbolo ⛩️.',
    onde: { s: 'Vá para o Centro: o portal fica na Rua 1 Centro, no meio do quarteirão entre a Av. 5 e a Av. 4 do Centro. Atalho: celular do jogo > app Tóquio > Ir ao portal.', n: 'Vá para o Núcleo Central: o portal fica na Rua 1 Centro, entre a Av. 5 e a Av. 4 do Centro. Atalho: celular > app Tóquio > Ir ao portal.' },
    rel: ['toquio-lojas', 'toquio-decoracao', 'toquio-segredos'], sug: ['Quais lojas tem no Distrito Tóquio?', 'Como conseguir a armadura samurai?'] }),
  T({ id: 'toquio-decoracao', badge: 'RUA SAKURA', audio: 'cidade-solara', audioNeon: 'cidade-neon', cat: 'lugares',
    ph: ['lanternas japonesas', 'lanternas penduradas', 'chochin', 'noren', 'nobori', 'cerejeiras', 'sakura', 'petalas caindo', 'faixa de shibuya', 'maquinas de venda japonesas', 'decoracao japonesa'],
    kw: [['sakura', 8], ['lanterna', 5], ['noren', 8], ['shibuya', 8], ['decoracao', 3]], req: ['sakura', 'lanterna', 'noren', 'shibuya'],
    s: 'A Rua Sakura e o Beco das Lanternas têm centenas de lanternas chōchin vermelhas e brancas penduradas em fios de ponta a ponta, fios de luz, bandeiras verticais nobori, cortinas noren nas portas e letreiros verticais luminosos com kanjis originais. Cerejeiras floridas soltam pétalas o tempo todo, há máquinas de venda automática e, na frente do portal, a travessia de pedestres e o cruzamento diagonal estilo Shibuya na Av. 4 Centro. À noite tudo brilha ainda mais.',
    rel: ['distrito-toquio', 'cultura-japonesa'], sug: ['Onde fica o Distrito Tóquio?'] }),
  T({ id: 'toquio-lojas', badge: 'LOJAS DE TÓQUIO', audio: 'dinheiro-garagem', cat: 'lojas', loc: true,
    ph: ['lojas do distrito toquio', 'lojas do toquio', 'lojas no toquio', 'lojas tem no toquio', 'lojas japonesas', 'casa de lamen', 'lamen', 'ramen', 'izakaya', 'casa de cha', 'matcha', 'dojo', 'fliperama de akihabara', 'onde como lamen', 'cardapio do lamen'],
    kw: [['lamen', 8], ['matcha', 8], ['dojo', 7], ['akihabara', 8], ['loja', 6], ['toquio', 3]], req: ['lamen', 'matcha', 'dojo', 'akihabara'],
    s: 'No Distrito Tóquio dá para entrar a pé em 4 lojas mobiliadas: o Lámen Lua Cheia (balcão, banquetas e cozinha aberta; o cardápio recarrega a energia e o lámen ainda dá corrida +10% por 90 s), a Casa de Chá Folha de Jade (mesas baixas, almofadas e matcha com bônus de foco), o Dojô Vento Sereno (tatame, biombos e os manequins com as armaduras Samurai e Shinobi) e o Fliperama Pixel Sakura (gabinetes iluminados que dão pontos e seguidores). Chegue perto do balcão, da vitrine ou da máquina e use a tecla E ou o botão ▶.',
    onde: { s: 'Lámen e Casa de Chá ficam no começo da Rua Sakura, logo depois do portal; o Dojô e o Fliperama ficam depois do Beco das Lanternas, um de cada lado.' },
    rel: ['armadura-samurai', 'armadura-ninja', 'distrito-toquio'], sug: ['Como conseguir a armadura ninja?'] }),
  T({ id: 'cultura-japonesa', badge: 'CULTURA JAPONESA', audio: 'cidade-solara', audioNeon: 'cidade-neon', cat: 'lugares',
    ph: ['cultura japonesa', 'santuario', 'jardim zen', 'pagode', 'carpas koi', 'tsukubai', 'sino do santuario', 'o que tem de japones', 'o que e um torii', 'o que e torii', 'o que e um noren', 'o que e noren', 'torii e um noren'],
    kw: [['santuario', 8], ['japones', 4], ['cultura', 3], ['torii', 9], ['noren', 6]], req: ['santuario', 'japones'],
    s: 'O jardim zen do Distrito Tóquio tem um pequeno santuário com sino (chegue perto e use E para tocar), um pagode de três andares, lago de carpas koi, a fonte de pedra tsukubai com bambu, lanternas de pedra e cerejeiras. Moradores circulam de yukata e roupa urbana, e as lojas mostram a cultura: lámen e izakaya, chá matcha com doces wagashi, o dojô com tatame e os fliperamas no estilo do bairro dos eletrônicos.',
    rel: ['distrito-toquio', 'toquio-segredos'], sug: ['Tem segredos no Distrito Tóquio?'] }),
  T({ id: 'toquio-segredos', badge: 'SEGREDOS DE TÓQUIO', audio: 'dicas-sistema', cat: 'dicas',
    ph: ['segredos do distrito toquio', 'reliquias', 'reliquias de toquio', 'pergaminhos', 'lanternas douradas', 'premios do distrito toquio', 'colecao toquio', 'segredos de toquio'],
    kw: [['reliquia', 9], ['pergaminho', 8], ['segredo', 3], ['toquio', 2]], req: ['reliquia', 'pergaminho'],
    s: 'Há 12 relíquias escondidas no Distrito Tóquio, e basta passar a pé por cima para pegar: 3 Pergaminhos Shinobi (fim oeste do beco, atrás do pagode e no canto do fliperama), 3 Lanternas Douradas (portal norte, cozinha do lámen e arco leste do beco), 2 sinos (santuário e fonte tsukubai), o Leque Sakura (casa de chá), o Amuleto Daruma (estante do dojô), a Ficha de Ouro (fliperama) e a Carpa Koi de Jade (beira do lago). Cada uma dá dinheiro, e a coleção completa dá mais $500.',
    rel: ['armadura-samurai', 'armadura-ninja'], sug: ['Como conseguir a armadura samurai?', 'Como conseguir a armadura ninja?'] }),
  T({ id: 'armadura-samurai', badge: 'ARMADURA SAMURAI', audio: 'dinheiro-garagem', cat: 'lojas',
    ph: ['armadura samurai', 'armadura de samurai', 'como conseguir a armadura samurai', 'como vestir a armadura samurai', 'samurai', 'kabuto'],
    kw: [['samurai', 10], ['armadura', 2]], req: ['samurai'],
    s: 'A Armadura Samurai Aurora (kabuto com crista dourada, placas lacadas vermelhas e pretas, ombreiras, braçadeiras, caneleiras e faixa nas costas) é desbloqueada ao juntar as 3 Lanternas Douradas do Distrito Tóquio. Para vestir ou tirar: use o manequim no Dojô Vento Sereno (tecla E) ou o celular > Avatar > Distrito Tóquio. Ela dá corrida +15%, pulo +20%, fôlego (você gasta metade da energia correndo) e um anel dourado a cada pulo.',
    rel: ['armadura-ninja', 'toquio-segredos'], sug: ['Como conseguir a armadura ninja?'] }),
  T({ id: 'armadura-ninja', badge: 'ARMADURA SHINOBI', audio: 'dinheiro-garagem', cat: 'lojas',
    ph: ['armadura ninja', 'armadura de ninja', 'armadura shinobi', 'como conseguir a armadura ninja', 'como vestir a armadura ninja', 'ninja', 'roupa de ninja'],
    kw: [['ninja', 10], ['armadura', 2]], req: ['ninja'],
    s: 'A Armadura Shinobi Noturna (traje escuro com capuz e máscara, faixa, ombreiras, braçadeiras e caneleiras amarradas) é desbloqueada ao juntar os 3 Pergaminhos Shinobi do Distrito Tóquio. Para vestir ou tirar: use o manequim no Dojô Vento Sereno (tecla E) ou o celular > Avatar > Distrito Tóquio. Ela dá corrida +32%, pulo ágil +35% e solta uma nuvem de fumaça a cada pulo.',
    rel: ['armadura-samurai', 'toquio-segredos'], sug: ['Como conseguir a armadura samurai?'] }),
  // ---- t588: Relógio 3D (pulso do avatar, app no celular, progresso real, telemetria científica e guia de botões)
  T({ id: 'relogio-3d', badge: 'RELÓGIO 3D', audio: 'dicas-sistema', cat: 'controles',
    ph: ['relogio 3d', 'relogio do pulso', 'relogio no pulso', 'como abrir o relogio', 'como abro o relogio', 'como usar o relogio', 'abrir o relogio', 'app relogio', 'relogio do celular', 'o que e o relogio', 'para que serve o relogio'],
    kw: [['relogio', 10], ['pulso', 4]], req: ['relogio', 'pulso'],
    s: 'O Relógio 3D fica no pulso esquerdo do seu avatar, com caixa metálica, aro luminoso azul e mostrador com ponteiros que marcam a hora do jogo. Para abrir o painel: aperte a tecla I (dá para trocar para 9 ou 0 na aba Guia & Botões), toque no mostrador redondo ⌚ na tela ou abra o celular (P) e toque no app ⌚ Relógio 3D. O painel tem 3 abas: Progresso, Telemetria e Guia & Botões. Para fechar, toque no ✕ ou aperte Esc.',
    rel: ['telemetria-relogio', 'progresso-relogio', 'guia-botoes'], sug: ['Como vejo a telemetria?', 'Onde vejo meu progresso?'] }),
  T({ id: 'telemetria-relogio', badge: 'TELEMETRIA', audio: 'dicas-sistema', cat: 'controles',
    ph: ['telemetria', 'telemetria cientifica', 'como vejo a telemetria', 'forca g', 'ver a forca g', 'ver minha velocidade', 'ver a altitude', 'angulo de drift', 'minhas coordenadas', 'rpm do carro', 'fisica do jogo'],
    kw: [['telemetria', 10], ['altitude', 5], ['coordenada', 5], ['fisica', 4]], req: ['telemetria', 'altitude', 'coordenada', 'fisica'],
    s: 'A aba Telemetria do Relógio 3D mostra tudo ao vivo: velocidade em km/h e m/s, altitude e altura acima do solo, força G medida pela aceleração real entre os quadros (com o pico), ângulo de drift e guinada, rotação do motor com marcha estimada, acelerador, nitro, energia do avatar, coordenadas X e Z, a zona onde você está (Centro, Orla, Distrito Tóquio, Ilha Off-Road, Arena do Big Truck e outras), clima, hora do jogo e a física ativa: a pé, carro, moto, Big Truck, avião, helicóptero, paraquedas, asa-delta, bike ou patinete, jet ski e barco.',
    rel: ['relogio-3d', 'guia-botoes'], sug: ['Como abro o Relógio 3D?'] }),
  T({ id: 'progresso-relogio', badge: 'PAINEL DE PROGRESSO', audio: 'dicas-sistema', cat: 'inicio',
    ph: ['painel de progresso', 'ver meu progresso', 'ver o meu progresso', 'onde vejo meu progresso', 'onde vejo o meu progresso', 'quantas corridas eu venci', 'quantas corridas venci', 'minhas vitorias', 'progresso no relogio', 'aba progresso', 'quantas reliquias eu tenho'],
    kw: [['vitoria', 5], ['relogio', 3]], req: ['vitoria', 'relogio'],
    s: 'Na aba Progresso do Relógio 3D você vê seus números reais salvos: dinheiro, seguidores e curtidas, nível de fama, vitórias somadas, corridas vencidas de rua, drift, circuito, aéreas, jet ski, Big Truck, motocross e rally da Ilha Off-Road, relíquias do Distrito Tóquio e as armaduras Samurai e Ninja desbloqueadas, missões, fotos e conchas, carros, roupas e itens e as regiões que você já visitou.',
    rel: ['relogio-3d', 'telemetria-relogio'], sug: ['Como vejo a telemetria?'] }),
  T({ id: 'guia-botoes', badge: 'GUIA & BOTÕES', audio: 'controles', cat: 'controles',
    ph: ['guia de botoes', 'guia dos botoes', 'guia de mecanicas', 'guia interativo', 'aba guia', 'quais botoes usar agora', 'que botao eu aperto agora', 'controles de agora', 'guia e botoes', 'tem um guia de botoes'],
    kw: [['guia', 6], ['mecanica', 6]], req: ['guia', 'mecanica'],
    s: 'A aba Guia & Botões do Relógio 3D percebe o que você está fazendo (a pé, no carro, na moto, no helicóptero, no avião, no mar, no Distrito Tóquio ou na Ilha Off-Road) e destaca os controles exatos do teclado e do toque no celular. Você também pode tocar nas categorias: A pé, Direção & Nitro, Drift & Corridas, Aviação & Helicóptero, Mar & Jet Ski, Ilha Off-Road & Manobras, Distrito Tóquio & Armaduras e Celular & Solara IA.',
    rel: ['relogio-3d', 'controles'], sug: ['Quais são os controles?'] }),
  // ---- t589: Mansão da Ilha Estrela e Garagem de 50 Veículos
  T({ id: 'mansao-ilha-estrela', badge: 'MANSÃO ILHA ESTRELA', audio: 'dicas-sistema', cat: 'inicio',
    ph: ['mansao da ilha estrela', 'mansao ilha estrela', 'onde fica a mansao', 'como chego na mansao', 'star island', 'ilha estrela', 'ponte privativa', 'minha mansao'],
    kw: [['mansao', 10], ['estrela', 4]], req: ['mansao', 'estrela'],
    s: 'A Mansão da Ilha Estrela fica numa ilha privativa ao sul da cidade, ligada à costa por uma ponte privativa onde dá para passar a pé ou de carro. A mansão é moderna, branca e com vidro, tem piscina infinita voltada para o mar, jardim com palmeiras, varanda e térreo aberto para visitar. Ao lado ficam a garagem coberta, a doca privativa com lanchas e jet skis e o heliponto com pista para helicópteros e avião leve. Para ir direto, abra o celular (P) e toque no app 🏠 Mansão. No mapa ela aparece marcada com 🏠.',
    rel: ['garagem-50-veiculos'], sug: ['Como uso a garagem de 50 veículos?'] }),
  T({ id: 'garagem-50-veiculos', badge: 'GARAGEM 50 VEÍCULOS', audio: 'veiculos', cat: 'veiculos',
    ph: ['garagem de 50 veiculos', 'garagem 50', 'painel da garagem', 'como troco a cor do carro da garagem', 'como pego um carro da garagem', 'chamar veiculo da garagem', 'lista de veiculos da garagem'],
    kw: [['garagem', 8], ['veiculos', 3]], req: ['garagem'],
    s: 'A Garagem da Mansão Ilha Estrela guarda 50 veículos com nomes originais: 40 carros terrestres (esportivos, tunados, clássicos, super e SUV/off-road), 2 helicópteros, 1 avião leve, 3 lanchas e 4 jet skis. Abra o painel da garagem pelo celular (P) no app 🔑 Garagem 50: filtre por categoria, busque pelo nome, veja velocidade, aceleração, drift e estilo, troque a cor e toque em Dirigir / Chamar agora. Também dá para chegar a pé até um veículo e apertar E (ou ▶) para entrar.',
    rel: ['mansao-ilha-estrela'], sug: ['Onde fica a Mansão da Ilha Estrela?'] }),
  // ---- t590: Skins 3D em alta resolução e Oficina de Tunagem
  T({ id: 'skins-3d-alta-resolucao', badge: 'SKINS 3D', audio: 'veiculos', cat: 'veiculos',
    ph: ['skins 3d', 'skin do carro', 'como troco a skin do carro', 'adesivos do carro', 'pintura do carro', 'acabamento da pintura', 'fibra de carbono'],
    kw: [['skin', 10], ['skins', 10], ['adesivo', 4]], req: [],
    s: 'As Skins 3D são pinturas em alta resolução aplicadas na carroceria do carro: Sólida Clássica, Faixas Corrida Duplas, Fibra de Carbono 3D, Degradê Solara, Camuflado Urbano, Chamas Estilizadas, Raio Elétrico, Tribal Ondas, Xadrez Circuito, Metálico Camaleão, Estilo Tóquio Drift e Circuito Neon 2088. Você também escolhe o acabamento (Brilho Esportivo, Metálico, Fosco, Cromado, Perolado ou Neon Glow), a cor base e a cor de detalhe. Abra a Oficina de Tunagem ou o painel da Garagem 50 e toque em 🎨 Skins 3D & Tunagem, ou use o app 🎨 Oficina 3D no celular. O carro aparece em 3D ao vivo enquanto você escolhe, e tudo fica salvo para cada veículo.',
    rel: ['oficina-tunagem-3d', 'garagem-50-veiculos'], sug: ['Como tuno meu carro?'] }),
  T({ id: 'oficina-tunagem-3d', badge: 'OFICINA DE TUNAGEM', audio: 'veiculos', cat: 'veiculos',
    ph: ['oficina de tunagem', 'como tuno meu carro', 'tunagem', 'aerofolio', 'body kit', 'rebaixar o carro', 'neon embaixo do carro', 'melhorar o motor'],
    kw: [['tunagem', 10], ['tunar', 8], ['oficina', 4]], req: [],
    s: 'Na Oficina de Tunagem você monta peças 3D no carro: aerofólio (Lip Esportivo, GT Alto ou Asa Dupla de Corrida), body kit (Street, Wide Sport ou Corrida Pro), capô (Entrada de Ar, Duplo Turbo Vent ou Carbono), rodas (5 Raios Sport, Multirraio Drift, Dourado Luxo ou Neon Rim), suspensão (Rebaixada Street, Corrida Baixa ou Off-Road Alta), neon sob o chassi em 6 cores e escapamento duplo ou quádruplo com estouros e chamas ao acelerar. No desempenho, Motor, Turbo / Nitro, Freios e Pneus / Aderência vão do nível 0 ao 3 e melhoram de verdade a velocidade, a arrancada, a frenagem e as curvas. Há presets rápidos: Street Racer, Drift Tóquio, Luxo Ouro e Cyber 2088. Depois é só tocar em Dirigir agora.',
    rel: ['skins-3d-alta-resolucao', 'garagem-50-veiculos'], sug: ['Quais skins 3D existem?'] }),
  // ---- t591: Salão de Cabeleireiro, Estilo 3D de avatares e Exo-Armaduras com poderes
  T({ id: 'salao-cabeleireiro-estilo-3d', badge: 'SALÃO E ESTILO 3D', audio: null, cat: 'lugares',
    ph: ['salao de cabeleireiro', 'onde fica o salao', 'como mudo o penteado', 'trocar o cabelo', 'cor do cabelo', 'estudio de estilo 3d', 'trocar a roupa do personagem', 'roupas 3d'],
    kw: [['salao', 10], ['penteado', 10], ['cabelo', 6], ['estilo', 4]], req: [],
    s: 'O Salão Solara Hair Studio é um prédio 3D na orla, com fachada estilosa, vitrine iluminada, espelho e cadeira de salão. Chegue perto da porta e aperte E (ou toque em Entrar), ou abra o celular (P) e toque no app 💇 Salão para ir direto. Lá você escolhe entre 9 penteados 3D, como Curto Moderno, Degradê Urbano, Topete Clássico, Longo Liso, Ondulado Praia, Rabo de Cavalo, Tranças Estilosas e Moicano Futurista, e 12 cores de cabelo, incluindo mechas neon. Para as roupas, abra o app 💇 Estilo 3D no celular ou o botão do Estúdio de Estilo 3D dentro da loja de roupas: são 8 estilos de roupa 3D em alta resolução (Praia Solara, Streetwear Urbano, Esportivo Corrida, Gala Noturno, Jaqueta Couro Neo, Tóquio Techwear, Minimalista Branco e Cyber Neon 2088), com cor principal, cor secundária, acabamento (tecido fosco, couro acetinado, metálico ou brilho neon) e acessórios 3D como óculos, jaqueta ou colete, mochila tech e boné ou viseira. Tudo fica salvo neste aparelho.',
    rel: ['exo-armaduras-poderes'], sug: ['Como uso as exo-armaduras com poderes?'] }),
  T({ id: 'exo-armaduras-poderes', badge: 'EXO-ARMADURAS', audio: null, cat: 'personagens',
    ph: ['exo armaduras', 'exo-armaduras com poderes', 'armaduras estilosas', 'poderes da armadura', 'supervelocidade', 'como voar com a armadura', 'salto impulsionado', 'pulso de energia'],
    kw: [['armadura', 8], ['armaduras', 8], ['poderes', 5], ['supervelocidade', 8]], req: [],
    s: 'No Estúdio de Estilo 3D, na aba Exo-Armaduras, você veste uma de 4 exo-armaduras estilosas e originais: Vanguarda Solar (dourado e grafite), Titã Ônix (carbono e azul elétrico), Prisma Ártico (prata cromado e ciano) e Pulso 2088 (titânio e magenta neon). Elas têm ombreiras, peitoral com núcleo luminoso, propulsores nas costas, botas e capacete com visor que pode ser retirado. Com a armadura equipada aparecem 4 botões de poderes: Supervelocidade (tecla 6), Salto Impulsionado para subir obstáculos altos (tecla 7), Pulso de Energia, uma onda luminosa ao redor do personagem (tecla 8), e Voo / Pairar suave com os propulsores, usando Espaço para subir e Ctrl para descer. É um poder do personagem com a armadura, tranquilo e sem violência.',
    rel: ['salao-cabeleireiro-estilo-3d'], sug: ['Onde fica o Salão de Cabeleireiro?'] }),
  T({ id: 'agradecimento', badge: 'POR NADA!', audio: null, cat: 'social',
    ph: ['obrigado', 'obrigada', 'valeu', 'muito obrigado', 'agradeco'],
    kw: [['obrigado', 7], ['obrigada', 7], ['valeu', 6]],
    s: 'Por nada! Fico feliz em ajudar. Se quiser, pergunte mais alguma coisa sobre o jogo.',
    rel: ['explorar-solara'], sug: ['Me dá uma dica?', 'Quais corridas tem no jogo?'] }),
  T({ id: 'despedida', badge: 'ATÉ LOGO', audio: null, cat: 'social',
    ph: ['tchau', 'ate logo', 'ate mais', 'falou', 'adeus'],
    kw: [['tchau', 7], ['adeus', 7]],
    s: 'Até logo! Bom passeio, e quando precisar é só me chamar no botão Solara IA.',
    rel: [], sug: [] }),
]);

export const TOPIC_BY_ID = {};
for (const t of TOPICS) TOPIC_BY_ID[t.id] = t;

// ---------------------------------------------------------------- contexto em tempo real
function districtOf(x, z) {
  // mesma divisão de regiões do mapa do jogo (world.js)
  if (x > -1040 && x < -280 && z > 718 && z < 900) return 'circuito';
  if (x > 322) return 'praiaLeste';
  if (x > 25) return z > 560 ? 'pontaSul' : 'praiaIlha';
  if (x > -262) return 'baia';
  if (x > -680) return 'centro';
  if (x > -1088 && x < -698 && z > -716 && z < -443) return 'autodromo';
  return 'oeste';
}
const DISTRICT_NAMES = {
  solara: { circuito: 'Circuito Solara Bay', praiaLeste: 'Praia de Solara', pontaSul: 'Ponta Sul', praiaIlha: 'Solara Beach', baia: 'Baía de Solara', centro: 'Centro (Downtown)', autodromo: 'Autódromo Neon', oeste: 'Glades' },
  neon: { circuito: 'Circuito Plasma', praiaLeste: 'Orla de Vidro', pontaSul: 'Ponta Violeta', praiaIlha: 'Canal Lúmen', baia: 'Baía de Plasma', centro: 'Núcleo Central', autodromo: 'Autódromo Íon', oeste: 'Setor Oeste' },
};
const MODE_NAMES = { tocar: 'Tocar', inclinar: 'Inclinar', volante: 'Volante virtual', bigtruck: 'Estilo Big Truck' };
export function readContext(G, city) {
  const ctx = { inVehicle: false, veh: '', driveMode: null, district: null, city: city.id };
  try {
    const p = G && G.player;
    if (p) {
      const v = p.vehicle;
      ctx.inVehicle = !!v;
      if (v) ctx.veh = String(v.type || (v.spec && (v.spec.air ? 'aeronave' : v.spec.boat ? 'barco' : 'carro')) || 'carro').slice(0, 30);
      if (Number.isFinite(p.x) && Number.isFinite(p.z)) ctx.district = DISTRICT_NAMES[city.id][districtOf(p.x, p.z)];
    }
    let m = null;
    try { const d = window.MBD && MBD.drive && MBD.drive(); if (d && d.mode) m = d.mode; } catch (e) { }
    if (!m) { try { const o = JSON.parse(localStorage.getItem('mbd-dirigir-v1') || '{}'); m = o.mode; } catch (e) { } }
    if (MODE_NAMES[m]) ctx.driveMode = MODE_NAMES[m];
  } catch (e) { }
  return ctx;
}

// ---------------------------------------------------------------- conversa
const FOLLOW = [
  ['onde', /^(e |mas |entao )?(onde|aonde)( fica| ficam| e| eh| que fica| eu acho| acho| encontro| pego)?( isso| ele| ela| esse| essa)?$/],
  ['como', /^(e |mas |entao )?como( faz| faco| eu faco| funciona| uso| usa| se faz| consigo| faco isso| que faz)?$/],
  ['melhor', /^(e |mas )?(qual|quais)( e| eh)?( o| a)? melhor( de todos| deles| delas| opcao)?$/],
  ['mais', /^(e )?(me da|me de|da|quero|manda|fala|diz|conta)? ?(mais )?(dicas|dica|detalhes|informacoes|informacao)$|^(continua|continue|fala mais|me fala mais|quero saber mais|e depois|mais)$/],
  ['outro', /^(e )?(tem|existe|ha) (outro|outra|mais|mais algum|mais alguma)( opcao| lugar| um| uma)?$|^(outro|outra|e outro|e outra)$/],
];
export function followKind(norm) {
  for (const [k, re] of FOLLOW) if (re.test(norm)) return k;
  return null;
}
const GREET_RE = /^(oi|ola|oie|opa|e ai|eai|bom dia|boa tarde|boa noite|boa madrugada|hey|hello|hi|salve)( solara)?$/;

function pick(arr, n) { return arr[Math.abs(n | 0) % arr.length]; }
const OPENERS = ['Claro! ', 'Com prazer! ', 'Boa pergunta! ', 'Vamos lá: ', 'Olha só: ', ''];
const CLOSERS = ['', '', ' Se quiser, toque numa sugestão abaixo.', ' Posso ajudar com mais alguma coisa?'];

function cityText(t, city, field) {
  if (!t) return '';
  if (field && field !== 'main') {
    const f = t[field];
    if (f) return (city.isNeon ? (f.n || f.s) : f.s) || '';
  }
  return (city.isNeon ? (t.n || t.s) : t.s) || '';
}
function topicAudio(t, city) {
  if (!t) return null;
  if (t.audio === null) return null;
  return t.audio || (city.isNeon ? t.audioNeon : t.audioSolara) || t.audioNeon || t.audioSolara || null;
}

function scoreTopic(t, a, city) {
  if (t.neonOnly && !city.isNeon && false) return 0;
  let score = 0, strong = 0, hits = 0;
  for (const ph of t.ph || []) {
    const p = normText(ph);
    if (p && a.padded.includes(' ' + p + ' ')) { score += 12 + Math.min(6, p.split(' ').length * 2); strong++; }
  }
  if (t.req && !t.req.some(c => a.concepts.has(c)) && !strong) return 0;
  for (const [k, w] of t.kw || []) {
    if (a.concepts.has(k)) { score += w; hits++; if (w >= 5) strong++; }
  }
  // palavra genérica isolada não basta
  if (!strong && hits < 2) return 0;
  if (t.boostRace && a.concepts.has('corrida')) score += 8;
  return score;
}

function relatedOf(t, city) {
  const out = [];
  for (const id of (t && t.rel) || []) { const r = TOPIC_BY_ID[id]; if (r && !(r.neonOnly && !city.isNeon)) out.push(r); }
  return out;
}
function suggestionsFor(t, city) {
  const out = [];
  for (const s of (t && t.sug) || []) out.push(s);
  for (const r of relatedOf(t, city)) { if (out.length >= 3) break; const q = (r.sug && r.sug[0]) || null; if (q && !out.includes(q)) out.push(q); }
  return out.slice(0, 3);
}
function suggestChips(list) {
  return list.map(q => ({ label: '💬 ' + q, q }));
}

// estado da conversa: { lastTopic, lastKind, turn, seen: {id: n}, recent: [] }
export function answer(raw, city, state, ctx, timeCtx, retCtx) {
  const a = analyze(raw);
  state.turn = (state.turn || 0) + 1;
  const turn = state.turn;
  const neonFlyDeny = !city.isNeon && (a.concepts.has('voadores') || /\bvoador/.test(a.norm) || (a.concepts.has('carro') && a.concepts.has('voar')));

  if (!a.norm || GREET_RE.test(a.norm)) {
    const g = [timeCtx.saud + '! Eu sou a Solara, sua guia em ' + city.label + '.', timeCtx.saud + ', que alegria falar com você! Aqui é a Solara.', 'Oi! Solara na escuta, pronta para ajudar em ' + city.label + '.'];
    return { id: 'saudacao', badge: timeCtx.badge, audio: timeCtx.audio, isSecurity: false, text: pick(g, turn) + ' ' + retCtx.phrase + ' ' + pick(['O que você quer saber sobre o jogo?', 'Pode perguntar sobre controles, veículos, corridas ou lugares!'], turn), suggestions: null, topic: state.lastTopic || null };
  }

  // continuações
  const fk = followKind(a.norm);
  if (fk && state.lastTopic && TOPIC_BY_ID[state.lastTopic]) {
    const t = TOPIC_BY_ID[state.lastTopic];
    let text = '';
    if (fk === 'onde') {
      text = cityText(t, city, 'onde');
      if (!text) { const r = relatedOf(t, city).find(x => x.loc); if (r) text = cityText(r, city, 'onde') || cityText(r, city); }
      if (!text && ctx && ctx.district) text = 'Agora você está na região ' + ctx.district + '. Abra o mapa com a tecla M para ver o caminho.';
      if (!text) text = 'Sobre ' + t.badge.toLowerCase() + ': ' + cityText(t, city) + ' O mapa (tecla M) mostra os lugares marcados.';
    } else if (fk === 'como') {
      text = cityText(t, city, 'como') || cityText(t, city);
    } else if (fk === 'melhor') {
      text = cityText(t, city, 'melhor');
      if (!text) text = 'Depende do seu estilo! ' + cityText(t, city);
    } else if (fk === 'mais') {
      const n = (state.seen[t.id] = (state.seen[t.id] || 1) + 1);
      const extras = relatedOf(t, city).filter(r => !state.recent.includes(r.id));
      const r = extras[(n - 2) % Math.max(1, extras.length)];
      text = r ? 'Mais uma dica: ' + cityText(r, city) : 'Sobre isso: ' + cityText(t, city);
      if (r) { state.recent.push(r.id); return done(r, text, city, state, ctx, turn, true); }
    } else if (fk === 'outro') {
      const r = relatedOf(t, city).find(x => !state.recent.includes(x.id)) || relatedOf(t, city)[0];
      if (r) { state.recent.push(r.id); return done(r, 'Tem sim! ' + cityText(r, city), city, state, ctx, turn, true); }
      text = cityText(t, city);
    }
    return done(t, text, city, state, ctx, turn, true);
  }

  if (neonFlyDeny) {
    const t = TOPIC_BY_ID['helicoptero'];
    state.lastTopic = 'helicoptero';
    return { id: 'ceu-solara', badge: 'VOAR EM SOLARA BAY', audio: 'veiculos', isSecurity: false, topic: 'helicoptero',
      text: 'Em Solara Bay você pode voar de helicóptero, de avião ou hidroavião, com a mochila a jato e com a prancha flutuante. ' + cityText(t, city),
      suggestions: suggestChips(['Como pilotar o helicóptero?', 'Como pilotar o avião?', 'Como usar a mochila a jato?']) };
  }

  let best = null, bs = 0;
  for (const t of TOPICS) {
    if (t.neonOnly && !city.isNeon) continue;
    const s = scoreTopic(t, a, city);
    if (s > bs) { bs = s; best = t; }
  }
  if (!best || bs < 5) {
    const lt = state.lastTopic && TOPIC_BY_ID[state.lastTopic];
    return { id: 'fora-escopo', badge: 'SOLARA IA', audio: 'fora-escopo', isSecurity: false, topic: state.lastTopic || null,
      text: 'Essa eu não sei responder com certeza, mas posso ajudar com tudo dentro de ' + city.label + ': como jogar, controles, dirigibilidade, veículos, corridas, lugares, lojas e dicas.' + (lt ? ' Quer continuar sobre ' + lt.badge.toLowerCase() + '?' : ''),
      suggestions: suggestChips(lt ? suggestionsFor(lt, city) : ['Como jogar o jogo?', 'Quais são os controles?', 'Quais corridas tem no jogo?']) };
  }
  let text = cityText(best, city);
  if (best.id === 'onde-estou') {
    const parts = [];
    if (ctx && ctx.district) parts.push('Pelo mapa, você está agora na região ' + ctx.district + ' de ' + city.label + '.');
    else parts.push('Não consegui ler sua posição agora, mas o minimapa e o GPS do celular do jogo mostram sua região.');
    if (ctx) parts.push(ctx.inVehicle ? 'Você está em um veículo.' : 'Você está a pé.');
    text = parts.join(' ');
  }
  return done(best, text, city, state, ctx, turn, false);
}

function done(t, text, city, state, ctx, turn, isFollow) {
  state.lastTopic = t.id;
  state.seen[t.id] = state.seen[t.id] || 1;
  state.recent.push(t.id); if (state.recent.length > 6) state.recent.shift();
  let out = String(text || cityText(t, city));
  // contexto em tempo real
  if (ctx && !isFollow) {
    if ((t.id === 'entrar-sair' || t.id === 'controles') && ctx.inVehicle) out += ' Vi que você já está em um veículo agora.';
    else if (t.id === 'entrar-sair' && !ctx.inVehicle) out += ' Agora você está a pé, então é só chegar perto de um veículo.';
    if ((t.id === 'dirigibilidade' || t.id === 'bigtruck-dirigibilidade' || t.id === 'controles-celular') && ctx.driveMode) out += ' Sua dirigibilidade atual é ' + ctx.driveMode + '.';
    if (t.loc && ctx.district && t.id !== 'onde-estou') out += ' Agora você está na região ' + ctx.district + '.';
  }
  if (!isFollow && t.cat !== 'social' && turn % 3 === 1 && out.length < 330) out = pick(OPENERS, turn) + out;
  if (t.cat !== 'social' && turn % 4 === 0 && out.length < 340) out += pick(CLOSERS, turn + 1);
  return { id: t.id, badge: t.badge, audio: topicAudio(t, city), isSecurity: false, topic: t.id, text: out, suggestions: suggestChips(suggestionsFor(t, city)), follow: isFollow };
}

export function kbStats() {
  const cats = {};
  for (const t of TOPICS) cats[t.cat] = (cats[t.cat] || 0) + 1;
  let phrases = 0; for (const t of TOPICS) phrases += (t.ph || []).length;
  return { topics: TOPICS.length, cats, phrases };
}
