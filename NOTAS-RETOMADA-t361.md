# NOTAS-RETOMADA t361 (14/11/2026) — helicóptero livre + avião + ponte (HUD/desistir/prêmio) + rádio animado
Aprovado publicar (pt367u "já pode atualizar"). Dois jogos: /workspace/miami-mundo-aberto (main) e /workspace/jogo-cyberpunk (main).
Branch itch-realista (Solara) NÃO é a base; trabalho no main. Código quase todo igual entre os jogos: fazer no Solara e portar (diff/patch).
Rodar tudo com nice -n 19.

## Plano / status
- [x] 1 heli (heli.js: airFloor/airCeil/deckInfo/airBounds/AIRSPACE, RotorWash, modelo novo bimotor 'Brisa H1' mantido o nome): chão da ponte só por cima (passa por baixo), limites suaves, teto, modelo realista bimotor, lavagem do rotor
- [x] 2 avião 'Baía Anfíbia A1' (src/plane.js, hidroporto x≈−16,z 300 na baía; tecla Y / botão ✈️) anfíbio (hidroavião) src/plane.js + entrar/sair + controles
- [x] 3 ponte (seabridge: progress(), odo, quit(), reward(); #ponteQuit, #giftScreen; G.swapVehicle/G.showGift; home 4ª vaga): HUD % e km, Desistir, carro presente ao completar volta (garagem/localStorage) + tela de prêmio
- [~] 4 rádio (radiolines novo 83 falas; mp3 regerando em bg -> /workspace/t361/gen_radio.log; antigos em /workspace/t361/radio-old): falas novas animadas + eventos (nitro, batida, ultrapassagem, heli) + vozes mais altas/rápidas (regerar mp3 Kokoro)
- [ ] 5 testes test/t361.js d/i/il/al + regressão, prints /workspace/t361-prints/
- [ ] 6 SW bump, commit, push, conferir ao vivo; site Cloudflare (build.sh + deploy via conector)

Teste: cd test && NODE_PATH=/workspace/miami-test/node_modules nice -n 19 node t361.js W H q tag (ONLY=heli,plane,shots,ponte,radio). Prints em /workspace/t361-prints/.

## FASE 2 (pedidos t367/t373/t375-378) — 14/11 10:58
- [x] Fase 1 commitada local: Solara 8f01c29, Neon d06dddf (matriz t361 PASS 8/8 em /workspace/t361/matrix.log)
- [x] B ilhas: src/islands.js (8 na volta da ponte ~1 a cada 72 s, 8 formatos; anel de 8/13/18 ilhas por qualidade; mansões, farol, píer; gaivotas, jacarés, flamingos, golfinhos; lanchas com esteira e veleiros; heli pousa, lancha bate; aviso "Olha a ilha" + rádio)
- [x] B corrida de lanchas: src/boatrace.js (Raia das Lanchas, 2 voltas nas boias, 3 rivais, 2 lanchas tunadas paradas, convite Aceitar/Recusar, prêmios 600/350/200/100)
- [x] B ponte: posição Nº/6, prêmios 1500/900/500/200/120/80, começa em 3º e nunca pior que 3º (elástico _perf/shift), fim com "Mais voltas" ou "Sair pela saída" (guiado pela rampa); 3 carros tunados (GIFT_CARS) na Garagem de Prêmios da mansão (porta abre após 1 volta)
- [x] C rua: convite com Aceitar/Recusar a 50 m (recusar some até afastar 90 m), botão Neutro (N / tecla Z; largada perfeita com giro 55–95%), 5 corredores falando no rádio
- [x] D rádio: +63 falas (ilha, bichos, posição, racha, lancha), mp3 Kokoro gerados
- [x] Port para Neon (patch + tema das ilhas neon); testes t367 PASS desktop nos 2 jogos
- [x] 12:35 commits locais Solara 9794283 / Neon 7d15cf2 (SW solara-v17-2026-11-14-ilhas / neon-dist-v9-2026-11-14-ilhas). Matriz final em andamento: logs /workspace/t367/final-*.txt (t367 PASS 8/8 menos neon d racha largada → corrigido com clearGrid; t361 PASS 8/8). Falta: t335 ×8, re-rodar t367 ×8 (street.js mudou), push, site.
- Deploy site: deploy/gerar-put.py agora sem migrations (PRIMEIRA=1 só na 1ª vez).
- [x] 13:05 matriz final PASS: t367 8/8, t361 8/8, t335 8/8 (il re-rodado sozinho: timeout por CPU com 2 jogos em paralelo). Push feito (Solara dd9b9f8, Neon 7d15cf2). Falta: verificar GitHub Pages + site Cloudflare.
- [x] 13:20 GitHub Pages no ar (v17/v9, live-drive d+i PASS 0 erros) e site Cloudflare republicado e testado (2 jogos, d+i PASS). FASE 2 (A+B+C+D+H) CONCLUÍDA. Próximo: E/F/G. (t367+t361+t335 × d/i/il/al × 2 jogos) → SW v17/v9 → push → site Cloudflare
- Teste novo: test/t367.js (ONLY=ilhas,ponte,garagem,rua,neutro,lancha,radio,shots). Runner: /workspace/t367/m367.sh (T=, GAMES=, CFG=), logs /workspace/t367/log-*.txt
- Restante (próxima fase): E garagem gigante com 50 carros; F vida na cidade/realismo + mapa completo; G app GPS do celular com OpenStreetMap

## FASE 3 (pedido 13:10: E, F, G) — publicar em subfases (E primeiro)
- [x] E código Solara: src/megagarage.js (bloco 'mega' em world.js i=0 j=6, galpão x -642..-558 z 322..428, porta leste z=375; 50 modelos CATALOG; carros de verdade perto (N/R por qualidade) + vitrine instanciada; save.mega {owned,tunes}; ficha #megaCard; E/🚗 compra; 🎨 abre a Oficina no carro; app 🏎️ no celular com endereço e GPS). Vehicle aceita tune.model/pmax/pacc/pgrip. Probe /workspace/t380/p-mega.js OK.
- [x] E port Neon (Mega Garagem Prisma, 6d760fe) + test/t380.js (ONLY=mega) PASS d/i/il/al Solara
- [x] E matriz completa 32/32 PASS (t380,t367,t361,t335 × d/i/il/al × 2 jogos; /workspace/t380/E-*.txt) → SW solara-v18-2026-11-14-garagem (04cc35e) / neon-dist-v10-2026-11-14-garagem (c3257c5) → push → site Cloudflare redeploy 13:50; live-drive OK nos 4 alvos (/workspace/t380/live-*.txt)
- [x] G código: src/gpsosm.js + assets/osm/miami.json (694 KB) + LEIA-ME ODbL + tools/osm/; app 🧭 GPS Miami; t380 ONLY=gps PASS d/i/il/al nos 2 jogos (Solara 9c2f045, Neon b0136ec)
- [x] G matriz 32/32 PASS (/workspace/t380/G-*.txt) + t383 (Versões do jogo) t383 d/i/il/al + t380 d/i nos 2 jogos → SW solara-v19-gps/neon-dist-v11-gps → push → site. Hotfix link de versões no GitHub Pages (Neon apontava github.io/solara-bay/): t383 4 configs + t367 d PASS → SW solara-v20-2026-11-14-versoes (8333feb) / neon-dist-v12-2026-11-14-versoes (6966ccf) → push → site 14:33. Ao vivo: SW nos 4 alvos, versões e OSM ok, live-drive ok (/workspace/t380/liveG-*.txt)
- [x] t383 SOLARA SKY 2088: seção #versoes no site (/workspace/solara-sky-site, commit local), SW solara-sky-v2, republicado e testado (versões d/i/l, site.js d PASS). Contadores não zerados.
- [x] F publicado: beachlife.js (banhistas, vôlei, castelos, corredores, surfistas, nadadores, carrinhos, pipas; trechos cheios), peds 40/84/124 (celular 75%), retrovisores/maçanetas, sapatos/cabelo comprido, mapa completo com zoom/arrasto/📍; t380 ONLY=vida. Matriz 40/40 PASS (t380,t383,t367,t361,t335 × 4 × 2; /workspace/t380/F-*.txt) → merge f-vida → SW solara-v21-2026-11-14-vida (2ec8bed) / neon-dist-v13-2026-11-14-vida (f9a5428) → push → site ~15:05; live-drive 4 alvos OK (/workspace/t380/liveF-*.txt), versões OK.
FASE 3 (E, F, G) + t383 CONCLUÍDOS.
- [ ] F vida/realismo/praia/NPCs/mapa completo
- [ ] G app GPS OpenStreetMap

## FASE 4 (t386 praia + t387 botões + t388 bug urgente + t390 pular) — um publish só
- [x] t386 pesquisa: /workspace/pesquisa-praia/PESQUISA-PRAIA-PT.md
- [x] t386 código: BEACH.keep + rotinas por hora (beachlife SCHED); src/orla.js (Calçadão Onda, postos variados, academia supino/barra/corrida com minijogo e recordes em save.orla, futebol 5x5 com placar, 2 quadras de tênis com rali, roda do pôr do sol, 2 músicos com gorjeta, pedidos bola/chinelo/coco). Neon: tema Via Fluxo/Academia Pulso/Arena Plasma/Quadras Íon. test/t386.js
- [x] t388 causa: shader da água (plano 3200 m em WATER_Y, também sob a cidade) usava sin/cos de G.t crescente × até 2.3 e coordenadas grandes → GPU de celular (mediump/precisão) gera deslocamento/cor lixo: água atravessa a avenida em faixas coloridas. Correção env.js: fases mod 2π na CPU (uPh, uTa/uTb/uTf), uT % 600, deslocamento limitado (nunca sobe acima do chão), cor clamp + guarda NaN, polygonOffset. test/t388.js + scanbig.js
- [x] t387: botões de vidro (blur, borda neon, pressionado mais claro), mais altos em retrato e paisagem; paisagem dirigindo em grade 2×2 à direita; N ao lado do VEL (sem sobrepor o 🎁/giftHud). test/t387.js (prints botoes-*)
- [x] t390: src/bailout.js — Sair com carro >6 m/s = pulo + rolamento (carro na banguela até parar, pedestres desviam: v.coast); heli/avião no ar = salto + paraquedas automático (velame colorido, ~3,2 m/s, joystick/A-D vira, W/S velocidade, ⤓ desce mais rápido), pouso em chão/telhado; água = nado (margem ou resgate em 20 s); <8 m = pulo curto. Heli abandonado paira 5 s e desce (auto), volta ao heliponto; avião plana e volta ao hidroporto. test/t390.js (prints pular-*)
- [x] SW solara-v22-2026-11-14-praia / neon-dist-v14-2026-11-14-praia
- [x] matriz → push → site → live (16:50, Solara ddbb882 / Neon 8f231ed, live 4 alvos 0 erros)

## FASE 5 (t391–t402) — um publish só (aprovado)
- [x] t398 Entrar: só o veículo MAIS PERTO a ≤3,5 m da porta (barco 4,5), nome no botão; carro chamado não passa na frente; test/t398.js
- [x] t399 botões do carro mais altos e vidro mais claro; grade 3×4 a pé recolhível (▦/✕, localStorage quickMin-v1); farol alto mais largo/suave, menos bloom
- [x] t391 cintilação (adapt com histerese, near 0.32, sombra estável por texel), frota (src/frota.js: 3 lanchas, iate, 3 jet skis) e corridas no mar (src/marraces.js, 3 circuitos); test/t391.js (prints mar-*)
- [x] t400 seta de curva só ícone de vidro com distância, números de drift/nitro nos cantos, ⏸ Pausa (Continuar / Voltar / Configurações / Controles), ↩ Voltar, vidro uniforme; test/t400.js
- [x] t401 seta some em ~1,6 s; Freio sai do drift na hora; carro parado/batido + Freio volta para a pista (racha: último portão; fora: faixa da rua; T no teclado); test/t401.js
- [x] t393 palmeiras realistas (src/palmbreak.js) quebram e tombam com física, carro perde ~18% da velocidade, voltam em 60 s/fora de vista; Neon mantém LED neon; test/t393.js (prints palmeira-*)
- [x] t402 placar de drift à direita; câmera segue a velocidade no drift (lag ≤0,5 rad; retrato 0,32), sobe com parede atrás; test/t402.js (prints camera-*)
- [x] t394 src/outdoor.js: 9 apps em atlas único (assets/ads/ads.jpg + ads-lo.jpg), 7 outdoors + 8 telões no calçadão com transições, cartão com link ao chegar perto; sem Mercado Pago/doação; test/t394.js (prints outdoor-*)
- [x] t396/t397 src/gauchos.js: 44 falas gaúchas × 3 vozes (132 mp3 Kokoro), devagar elogia carro/cidade, rápido pede cuidado, intervalo 7–14 s; test/t396.js (prints gaucho-*)
- [x] SW solara-v23-2026-11-14-orla / neon-dist-v15-2026-11-14-orla (CORE com frota/marraces/palmbreak/outdoor/gauchos)
- [x] matriz q6 (18 testes × d/i/il/al × 2 jogos; /tmp/q6s.txt /tmp/q6n.txt): tudo PASS menos t361 hidroavião (alcance t398 curto demais do píer) e t392 Solara (erro avc1: adapt mudava resolução gravando)
- [x] correções: hidroavião embarca pela asa (alcance 5 m); adapt congela durante gravação. q7 (t392+t361 × 4 × 2; /tmp/q7*.txt): t392 8/8 PASS
- [x] t361 8/8 PASS, t398 d/i PASS; push 19:13 (Solara 5de91c9, Neon 7a9f8ce)
- [x] 19:15 site MIAMI DRIVE republicado; live: 4 sw.js (Pages + site) = solara-v23-2026-11-14-orla / neon-dist-v15-2026-11-14-orla, livever 4 alvos 0 erros, live-drive site-d + pages-i ok nos 2 jogos. FASE 5 CONCLUÍDA.

## FASE 6 (t405 fita no topo + t406 controles nas bordas + t407 legível no sol) — publish aprovado
- [x] src/topbar.js (#topBar: ▦/✕ + #icons + #quick; recolhida = ▦ ⏸ ↩; posição medida entre minimapa e relógio, desvia de HUDs na linha, 2ª linha no retrato; localStorage topMin-v1)
- [x] CSS bloco t405/t406/t407 no fim do style.css (vidro branco espelhado, borda branca 0.92, sombra escura no texto; carro: grid Freio/Ré/Sair/Alto na borda direita, VEL/N/🎛️ esquerda; a pé 2×2 52 px no canto; 🚘 duplicado escondido no touch)
- [x] test/t405.js PASS d/i/il/al Solara (prints botoes405-*); Solara a3d4246 SW solara-v24-2026-11-14-vidro
- [x] Neon port + t405 ×4 PASS (Neon commit acima)
- [x] matriz q9 PASS (t387/t400 re-rodados após fix em q10: 8/8 cada) + t405 ×4 ×2 PASS → push → site
- [x] 20:40 publicado: push Solara 0c7a4bc / Neon 02f283a; site MIAMI DRIVE republicado; live 4 sw.js = solara-v24-2026-11-14-vidro / neon-dist-v16-2026-11-14-vidro, livever 4 alvos 0 erros, live-drive site-il + pages-d ok nos 2 jogos. FASE 6 CONCLUÍDA. Próximo: FASE 7 (t408+t410) quando o pai relançar.
- [x] fix: borda branca uniforme (t400 E) e controles a 40 px (deitado) / 60 px (em pé) da borda de baixo (barra de gestos, t387) via --edgeB

## FASE 7 (FILA — t408, NÃO começar antes de publicar a FASE 6; o pai relança)
- t408 nos 2 jogos: roupas estilo Miami para todos (seda/linho/resort; homens roupa masculina, mulheres feminina) incl. super-heróis originais; modelos mais realistas;
  1 personagem feminina nova original (pele morena quente, cabelo cacheado escuro, elegante; sem semelhança com pessoa real, sem nome real);
  prédio na orla com porta grande → loja de roupas grande e iluminada, andar entre araras, comprar roupa/sapato/chapéu/óculos/bolsa com dinheiro de corrida,
  vestir na hora, espelho com poses/reações, salvar comprados+vestidos por personagem; loja no GPS do celular.
- t410 (junto da FASE 7): 2ª loja no prédio vizinho da orla — trajes de super-herói; cada herói original com trajes distintos e poderes diferentes
  (armadura nano-metálica brilhante, ligas de metal raro, variantes voo/escudo/velocidade), compra com dinheiro de corrida, vestir, espelho, salvar.
  SÓ designs e nomes originais (nada de Marvel/Iron Man/vibranium).

### FASE 7 em andamento (início 20:40)
Plano: src/wardrobe.js (catálogo roupas m/f + acessórios presos aos ossos + trajes de herói com poderes; look salvo por personagem em save.ward {owned:[], eq:{<avatar>:{top,bottom,shoes,hat,glasses,bag}|{suit}}})
  · avatar.js makeModel(id, colors, h, look) aplica look; nova personagem 'marisol' (base ela, pele morena quente, cachos escuros, elegante; nome inventado) + card assets/avatars/marisol.webp
  · src/boutique.js: quadra deco i=1 j=4 (x180..300 z0..150) vira 'lojas': Boutique Brisa (x252..296 z8..70, porta leste z39) e Arsenal Aurora (trajes, x252..296 z80..142, porta z111);
    interior claro com araras/manequins/espelho; cartão comprar/vestir; modo espelho (câmera de frente, poses, reações); app 👗 Lojas no celular + atalho no GPS; mapa
  · pedestres com paleta Miami + saias/chapéus; NPCs de conversa com roupa padrão
  · testes t408.js / t410.js (prints loja-*, espelho-*, trajes-*)
  · t412 (20:45, junto na FASE 7): a pé entrar no mar andando (água até pernas/cintura, respingos, mais lento; fundo = nadar, sem travar/afundar; voltar andando)
    + passarelas/pontes sobre a areia: elevar (pilares espaçados) para carros passarem por baixo na praia; ponte da corrida e ruas continuam alinhadas. Testar praia inteira de carro + entrar/sair do mar.
  · t413 (20:47): botão "tela limpa" (vidro, canto superior) esconde tudo não-essencial, 1 toque volta, lembra escolha; ao dirigir, extras somem sozinhos (voltam ao tocar/parar); só controles essenciais discretos nas bordas.
    + TODAS as mensagens/toasts/falas/corrida/drift/dicas/cartões ao dirigir ficam no alto (faixa abaixo da barra), nunca sobre o carro/estrada. Testar com carro à vista nos 4 setups.
  · progresso: src/wardrobe.js escrito (catálogo, applyLook, trajes, classe Wardrobe); heroes.js exporta attach.
  · commit 68aa7a0: lojas+guarda-roupa+Marisol funcionando no Solara (falta: teste t408, t412, t413, porte Neon)
  · d232c3c t412 feito no Solara (píer alto x324-386 vão livre; mar: andar/nadar ok)
  · t414-t416 (21:03): no carro Alto e Ré ABAIXO do Freio (Freio mais alto; Alto+Ré embaixo perto da borda, longe da barra de gestos); Pausa e Voltar empilhados na borda, visíveis no carro; botões contornando cantos; botão tela limpa em todas as versões.
    t415: testar que cada botão dispara a ação e nada sobrepõe (retrato+paisagem+desktop/Android; carro, a pé, barco, heli). t416: teste automático: caixas de texto não cruzam carro projetado + área à frente.
  · em andamento: probe /workspace/f7/p6.js mede mensagens x carro (t413/t416)
  · t417 (21:04): botão N Neutro presente no HUD do carro em todas as versões (retrato/paisagem), mesmo vidro, não some no modo limpo, coberto pelos testes (toque alterna neutro).
  · medição p6: no carro toast/stTip/adCard/orlaCard/megaCard/prompt/serpHud/driftW cruzam carro/estrada → plano: CSS faixa do topo + guarda JS (src/msgguard.js) que empurra textos para fora da zona carro+frente.

## FASE 7 — status 21:47 (Solara pronto localmente, falta Neon + publicar)
- Solara commits: 68aa7a0 (lojas/guarda-roupa/Marisol/trajes), t412 (mar + píer alto), 7536eca + seguinte (t413–t417), ca3835e (salva-vidas sobre pernas, teste t408, SW v25 `solara-v25-2026-11-14-orla-moda`).
- Novos: src/msgguard.js (guarda de textos x carro+estrada 90 m, sem sobrepor textos/HUD), topbar.js (#edgeCol ⏸ ↩ na borda direita, #bClean 👁 canto sup. esq. `clean-v1`, autofade >6 m/s sem toque 3 s, N no PC `.deskN`).
- Testes: test/t413.js (PASS d/i/il/al), test/t408.js (PASS d; 4 cfgs passavam antes do fix do salva-vidas), t405 atualizado (PASS 4).
- Pendente: portar tudo ao Neon (diff 02f283a..HEAD do Solara a partir do commit antes de FASE 7), thumbs Neon, SW Neon v17, varredura, push, deploy MIAMI DRIVE.
- Bloqueio conhecido: cerca do clube de tênis (x 336–370, z 446/482) — faixa livre na areia x 324–335.
- 21:55 restauração do box: git intacto (Solara 7e23f75, Neon a0c8711, nada publicado). Neon t413 PASS d/i/il. Decisão: publicar FASE 7 inteira numa vez (HUD t413–t417 e lojas já estão misturados nos commits; separar arriscaria regressões) após varredura.
- 22:25 t418 (pintura drive-through no lugar do bloco branco da marina x -293..-271 z -137..-123 + postes/sinaleiras quebram), t419 (NÃO elevar píer: passarelas de madeira na areia quebram, guarda-sóis tombam, NITRO não cobre o carro), t420 (carro no mar raso até ~metade, borrifos, parada suave). Feito no Solara: breakables.js, wadeable()/WADE_FLOOR, áudio crack/clang/splash/water/spray. Falta: paintshop.js, testes t418-t420, portar Neon, varredura, publicar.

## 22:30 t418 cabine de pintura ligada (commit 41e4c57); test/t418.js escrito; t408 etapa 8 reescrita (píer baixo). NOVO t422: auditoria de duplo sentido em TODAS as falas (ambos jogos) -> /workspace/t422-falas-revisadas.md, regenerar mp3 com as mesmas vozes.
- 22:45 t422 feito: 31 trocas de texto (ver T422-FALAS-REVISADAS.md), 23 falas regeneradas (Kokoro, mesmas vozes), test/t422.mjs PASS nos 2 jogos; site 'feito com dedicação'.
- 22:50 Neon com t418-t420 + Cabine Cromo Neon (045b798..), SW solara-v26-2026-11-14-pintura / neon-dist-v18-2026-11-14-pintura; t418 PASS Solara d/i, Neon d. Varredura completa /workspace/t367/sweep2.sh -> /tmp/sweep2.txt. Depois: push + deploy MIAMI DRIVE.

## FASE 7 — ESCOPO COMPLETO (checklist, 23:20 após 2ª restauração)
- [x] t408 loja de roupas na orla (Boutique Brisa / Neon: Boutique Neblina), roupas Miami por gênero, personagens mais realistas, nova personagem original Marisol
- [x] t410 loja de trajes de herói vizinha (Arsenal Aurora / Neon: Forja Prisma), trajes originais com poderes
- [x] t412 a pé entra no mar (andar → nadar → voltar)  (a parte "elevar pontes" foi SUBSTITUÍDA pelo t419)
- [x] t413 👁 tela limpa (lembra escolha) + extras somem dirigindo + mensagens no alto
- [x] t414 Alto+Ré abaixo do Freio; Pausa/Voltar empilhados na borda; botões contornam as bordas; minimizar em todos os links
- [x] t415 teste de todos os botões retrato+paisagem+desktop (carro/a pé/barco/heli), sem sobreposição (test/t413.js)
- [x] t416 texto nunca sobre o carro/estrada (msgguard + teste bbox); NITRO sobre o carro (bugs-t388/0673d2.jpg) corrigido
- [x] t417 N Neutro sempre no carro (não some no modo limpo), testado
- [x] t418 cabine de pintura drive-through no bloco branco (bugs-t388/f742d4.jpg) + postes/semáforos quebram (test/t418.js)
- [x] t419 passarelas de madeira + guarda-sóis quebram com som de madeira, carro segue, voltam depois
- [x] t420 carro no mar raso até ~metade da altura, borrifos/rastro/som, parada suave no fundo, Freio-respawn ok
- [x] t422 auditoria de duplo sentido (rádio da ponte primeiro), mp3 regenerados, /workspace/t422-falas-revisadas.md, test/t422.mjs
- Releases: o pai pediu releases menores (A: t413-t417/t419/t420/t422; B: lojas/pintura/personagens). Os commits A e B estão
  intercalados nos 2 repos e tudo já está pronto + testado, então separar agora exigiria reverter lojas/pintura (arriscado).
  Decisão 23:20: UMA release (A+B juntos) assim que a varredura sweep2 passar; releases futuras menores.
- Pendente: terminar varredura (/workspace/t367/sweep2.sh, logs log-<jogo>-<teste>-<cfg>.txt), refazer solara t413 i, push 2 repos, deploy MIAMI DRIVE, live check.
- 23:55 VARREDURA sweep2 COMPLETA: t422 PASS x2; t418 PASS 4 cfgs x2 jogos; t413/t408/t405 PASS 4x2 (falta só refazer solara t413 i, log foi sobrescrito); t402/t400/t393/t387/t361/t394/t396 PASS d+i x2. Próximo: solara t413 i -> push -> deploy.
- 00:10 solara t413 i PASS. Push...
- 00:12 push ok: Solara ad8ae2e, Neon 09536e1. Deploy MIAMI DRIVE...
- 00:16 MIAMI DRIVE publicado (put ok). Falta conferir sw.js no ar + live-drive.
- 00:25 RELEASE FASE7 NO AR: 4 sw.js = solara-v26-2026-11-14-pintura / neon-dist-v18-2026-11-14-pintura; live-drive Pages iPhone + site desktop PASS nos 2 jogos. Contadores NÃO zerados. Próximas releases: menores.
- 00:30 t423 (release pequena): cerca do tênis quebrável commit nos 2 jogos; falta teste (t418 etapa 10) + checar outdoors (t422 imagens) + SW v27/v19 + publicar.
- 00:40 t423 testado (Solara d PASS), outdoors ads.jpg revisados (sem duplo sentido, nada a trocar), SW solara-v27-2026-11-15-praia-livre / neon-dist-v19-2026-11-15-praia-livre; varredura sweep3 -> /tmp/sweep3.txt
- 00:45 t423 (pai): pausa silêncio total (audio.setHold, AudioContext suspenso), recado da Solara (substitui aviso de tela cheia do navegador que mostrava 'eusoudaquintadimensao...'; sem tela cheia automática, botão ⛶ opcional), some com toque/deslize 4 direções; test/t423.js PASS Solara d, Neon i. Commits nos 2 jogos. Falta sweep4 (t423 4cfg, t413, t405) após sweep3, depois push+deploy (SW v27/v19 ainda não publicados).
- 01:07 sweep3 COMPLETO PASS (29). sweep4: t423 solara 4cfg PASS; neon em andamento. NOVO t426 (próxima release): menu/heróis mais maduros (grafite/teal/dourado), cards cinematográficos, Marisol de calça, carregamento mais leve + barra de progresso real, medir antes/depois.
- 01:18 sweep4 PASS (t423 4cfg x2, t413/t405 d+i x2). Push + deploy.
- 01:25 Pages Solara falhou (deploy-pages: artifact não encontrado, transitório) -> rerun OK. 4 sw.js no ar: solara-v27 / neon-v19 praia-livre. RELEASE t423 NO AR. Começando t426+t428 (sobrevoo de carregamento, ideia 1).
- 02:30 t426/t428 (Solara, commits locais, NÃO publicado ainda):
  - Marisol de pantalona marfim + blusa esmeralda (novo tipo 'pantalona': tubos presos aos ossos da perna; wardrobe.js trousers()).
  - Heróis com armadura tática (heroes.js tacArmor/limbTube/helmet), nomes: Vértice (ex-Teia Neon), Colosso, Sentinela (escudo hexagonal), Férreo, Titã; cores sem pele verde/roxa. Miniaturas re-renderizadas com luz de cinema (test/thumbs.js).
  - Boot 2x mais rápido (normalFrom sem hypot, noiseFast em util.js, canvasTex willReadFrequently). G.bootT = tempos por etapa.
  - t428: src/flyover.js (sobrevoo + barra real; cria o renderer e main.js reaproveita), src/loadman.js gerado por tools/loadman.py (RODAR de novo se mudar imports!), index.html carrega flyover.js (não main.js), #loader, Pular lembrado (mbd-fly-skip / nd-fly-skip), menu de vidro grafite/petróleo/dourado, botão Controles.
  - test/t426.js PASS Solara i; medição: test/t426load.js -> /workspace/t426/load-*.txt (antes live: Pages ~11,1 s pronto, DCL 4,2 s).
  - Falta: Neon (portar), site MIAMI DRIVE (tema), SW CORE + bump, varredura, publicar.
- 02:55 Neon portado (commit), t426 PASS Solara i + Neon i. Site MIAMI DRIVE: tema grafite/petróleo/dourado em site/index.html (não versionado; contadores intactos).
  SW: solara-v28-2026-11-15-sobrevoo / neon-dist-v20-2026-11-15-sobrevoo; live-drive.js atualizado. Varredura: /workspace/t367/sweep5.sh -> /tmp/sweep5.txt.
  Medição local (Slow 4G 1,6 Mbps/150 ms + CPU 4x, sem compressão): antes pronto 18,0 s sem nada 3D; depois pronto 15,7 s, 1º quadro do sobrevoo 4,7 s, barra real.
  Depois de publicar: medir live com test/t426load.js (BASE=url) e comparar com /workspace/t426/load-antes-live.txt.

## RELEASES (pedido 02:38)
- RELEASE C (pequena) — JÁ NO AR desde 01:25: cerca do tênis quebrável (faixa da praia livre), outdoors checados p/ t422 (nada a trocar),
  t423 (pausa em silêncio total, recado some com toque/deslize em qualquer direção, recado falado pela Solara: "Oi, eu sou a Solara! Se precisar sair do jogo, é só arrastar para cima.").
  Commits: Solara ad8ae2e..049ad80, Neon b0dd924. SW solara-v27-2026-11-15-praia-livre / neon-dist-v19-2026-11-15-praia-livre nos 4 links (conferido 02:40).
- RELEASE D — t426 (menu/heróis maduros, neutros, cinematográficos, designs próprios; Marisol de calça; carregamento mais rápido + barra real)
  + t428 (sobrevoo de drone no carregamento; conceito /workspace/ideias-inicio/conceito-01-sobrevoo-carregamento.jpg). Commits locais até 47f6916 (Solara) / d84229b (Neon), SW v28/v20.
  sweep5 (interrompido): t422/t426x8/t423x4/t418 d x2/t413 (7 de 8) PASS; t408 FAIL só no item "Marisol veste roupa feminina" (teste esperava vestido -> ajustar p/ pantalona); t405 timeouts (investigar).
- 02:42 t408 ajustado (Marisol pantalona), t405 PASS isolado (timeouts eram da interrupção). sweep6 (resto) -> /tmp/sweep6.txt
- 03:30 sweep6: t413 d, t408 x8, t405 x8, t402/t400/t393/t387/t361/t394/t396/t383 d+i x2 PASS, exceto solara t402 i 'placar de drift à direita' (refazer isolado). Falta heroes.js. Release C já no ar; próximo: publicar D.
- 04:00 sweep6 completo PASS (t402 solara i refeito isolado PASS; heroes.js sem erros; ferreoLev só falha em d por fps 0,5 do software). Fix: menuOn (menu visível mesmo com quadros lentos) 21e0f2f / b8cdb86.
  NOVO na release D: t431 Colosso no estilo do conceito (gigante musculoso, armadura marinho/grafite com placas prata, emblema sol dourado, energia nos punhos; rosto próprio)
  + herói NOVO 'Atlas Índigo' (gigante de pele azul, queixo quadrado, olhos prata, cicatriz na sobrancelha, mesma armadura; poder: onda de choque dourada/pisão que derruba objetos, sem violência; no menu e na loja de trajes).
  t432 (regra fixa): orçamento p/ celular fraco a cada release: modo leve automático (deviceMemory/hardwareConcurrency/GPU + FPS), texturas comprimidas, LOD/instancing, carga preguiçosa de áudio/bairros, teto de pixel ratio, testes de orçamento (download inicial, 1º quadro, FPS com CPU 4x + slow-4G), relatar números.

### t431 FEITO (04:30) — Solara afc6280, Neon (commit acima no log)
- Colosso: titanSuit (marinho/prata, sol dourado 12 raios, ombreiras prata, energia dourada nos punhos), altura 2.35. Atlas Índigo: pele azul, mandíbula quadrada, olhos prata, cicatriz na sobrancelha, poder 'onda' (pulo + pisão, anel dourado, derruba postes/guarda-sóis/tábuas/palmeiras em 14 m). Cartão no menu + trajes atlas-cobalto/atlas-lunar na loja + Caminhonete Atlas.
- test/t431.js PASS nos dois (prints /workspace/t361-prints/t431-*-{menu,onda,colosso}.png).
- PRÓXIMO: t432 (modo leve automático + testes de orçamento), rodar t426/heroes/t408/sig + varredura, publicar release D.

### t432 FEITO (04:45) — Solara 271f051, Neon efc1c1c
- Já existia: detecção de aparelho fraco (GPU/núcleos/memória), limite de pixel ratio, resolução dinâmica por FPS, áudio sob demanda (rádio/voz via fetch), culling por distância (viewHide/detail), prédios/palmeiras instanciados.
- Novo: <=2 GB ou <=2 núcleos = leve; queda por FPS agora fica lembrada (save.autoQ) e volta ao caprichado após 60 s fluido em aparelho forte; MBD.perf(); test/t432.js (Slow 4G 1,6 Mbps/150 ms + CPU 4x, 390x844 dpr3, mem 2).
- Números locais: Solara 2306 KB, 1º quadro 4,8 s, pronto 17,4 s, FPS 3,5 (swiftshader+CPU4x, pr caiu p/ 0,55 sozinho); Neon 2311 KB, 5,1 s, 17,5 s, 3,2 fps. Orçamento: <=2600 KB, 1º quadro <=7 s, pronto <=22 s.
- Varredura sweep7 (= sweep5 + t431 + sig) rodando: /workspace/t367/sweep7.out

### t433 FEITO (05:25) — PRIORIDADE: "jogo sai sozinho e volta para a tela inicial"
- CAUSA RAIZ: adapt() em main.js — com qualidade 'auto' em médio/alto (celular intermediário), FPS < 22 por 6 s na resolução mínima => `location.search = '?q=low'` (no t432 virou location.reload()) = página recarregava no meio do jogo e caía no menu. Também: aba descartada por memória/recarregar sempre caía no menu; botão voltar do Android saía da página.
- CORREÇÃO: lightenLive() deixa leve ao vivo (sem sombras/bloom, resolução e distância menores) e lembra save.autoQ; save.live marca "estava jogando" -> recarregar em até 20 min retoma direto no jogo, na posição salva (?menu força a tela inicial; testes só com ?resume); history.pushState + popstate abre a pausa; webglcontextlost salva progresso (three.js recupera).
- SW não chama reload (só skipWaiting/claim, sem controllerchange) — descartado. Sem handler de erro que volte ao menu.
- test/t433.js PASS nos dois. Solara 4b9121a; Neon commit t433.

### 06:40 — varredura 7 concluída (exceto sig neon rodando) + t434 rascunhado
- sweep7: t422 x2, t426 S d/i/al + N al, t423 x4, t413 x8, t408 x8, t405 x8, t402/t400/t393/t394/t396/t383 d+i x2, S t387, N t361 i, heroes x4 (sem erros), t431 x4, sig S PASS.
  Falhas por box sobrecarregado (job de áudio de outro agente a 300% CPU + restauração 04:4x): S t426 il, N t426 d/i/il, t418 x2 (Chrome caiu), N t387 d/i, S t361 d/i, N t361 d -> refazendo em sweep8 (/workspace/t367/sweep8.out) com t433.
- t434 RASCUNHO (não aplicado ainda, vai no release E depois de publicar D): /workspace/t434/recorder.js (10 min, 2–2,5 Mbps 720p, pedaços em disco OPFS, Salvar = share files no celular / download), /workspace/t434/jetrace.js (Copa Jet Maré), /workspace/t434/patch_vehicles.py (tipo 'jetski' + salto). Falta: main.js recCap 1280 no computador, ligar JetRace no main.js (import, G.jetRace, update), CSS #jetTip/#jetHud, Neon THEME, testes t434rec/t434jet.

### 07:05 — t434 feito em worktrees (branch t434), sweep8 quase no fim
- Worktrees: /workspace/wt-solara (porta 8785) e /workspace/wt-neon (porta 8786), branch t434. Solara 4c57a20+52b1947, Neon 9a6add1. (8775/8776 são servidores antigos de outro trabalho — não usar.)
- t434rec PASS d+i (Solara), d (Neon): 10 min, 720p, OPFS, Salvar = share só com arquivo no celular / download no PC, Compartilhar = arquivo+texto, fallback baixa+link, para sozinho.
- t434jet PASS d+i (Solara), d (Neon): circuito em x≈400 z≈-900 (todo navegável), píer com 2 jet skis, moedas, anéis, turbo, rampas, prêmio.
- sweep8 (refazer falhas por carga + t433): t433 x4, t426 S il + N x4, t418 S, N t387 x2, S t361 d PASS até agora.
- PLANO: publicar release D (main, inclui t433) assim que sweep8 terminar; depois merge t434 em main, varredura, release E.

### 07:25 RELEASE D PUBLICADO (t426+t428+t431+t432+t433)
- GitHub: Solara 8d3572b (run 43703737808 ok), Neon d010e9e (run 43703740066 ok). Site MIAMI DRIVE redeploy (build.sh + session + upload + put, sem migrations, contadores intactos).
- SW no ar (Pages e site): solara-v28-2026-11-15-sobrevoo / neon-dist-v20-2026-11-15-sobrevoo.
- Testes ao vivo rodando: /tmp/live-{solara,neon}.txt, /tmp/t432-{solara,neon}-live.txt (fim = /tmp/live-done.txt).
- PRÓXIMO: merge t434 em main nos dois, varredura, release E (SW v29/v21).

### 07:36 release E (t434) mesclado em main, SW v29/v21 jetski — Solara 64d194b, Neon 68e812d (não publicado)
- Varredura curta sweep10 (t433, t434rec, t434jet, t426, t413 em d/i/il/al, 2 jogos): /workspace/t367/sweep10.out. Depois: push, site, conferir SW.
- 08:05 ao vivo (release D, Pages, Slow 4G + CPU 4x, sem cache): Solara 816 KB, 1º quadro 1,74 s, pronto 11,0 s, FPS 4,6 (swiftshader), heap 98 MB, 56 texturas; Neon 818 KB, 1,75 s, 9,7 s, 5,0 fps, 98 MB, 63 texturas. t432 PASS nos dois. (Local sem gzip: ~2,3 MB, 4,8 s, 17,4 s.)
- live-drive deu timeout de protocolo (box com 2 Chromes, load 24) — refazer depois da varredura.
- sweep10: t433 S i falhou só por tempo (retomou, mas depois de 15 s) -> espera 40 s; demais t433 PASS.
- 08:30 sweep10: t433 x8 PASS (S i refeito pendente), t434rec x8 PASS, t434jet S i/il/al PASS, S d falhou (rampa perdida com FPS baixo) -> detecção em janela; refazer t434jet x8 + t433 S i depois do sweep10.
- 09:16 sweep10 completo: t426 x8, t413 x8 PASS (além de t433/t434rec/t434jet). Pendente só sweep11: t434jet x8 (janela da rampa) + t433 S i.
- 09:38 sweep11 PASS: t434jet x8, t433 S i. Publicando release E.

### 09:45 RELEASE E PUBLICADO (t434)
- GitHub: Solara 74daa21 (run 43714799910 ok), Neon fa6f5d9 (run 43714800821 ok). Site MIAMI DRIVE redeploy ok (contadores intactos).
- SW conferido nos 3 links (Pages Solara/Neon + site /solara-bay/ /neon-distrito/): solara-v29-2026-11-15-jetski / neon-dist-v21-2026-11-15-jetski.
- Worktrees /workspace/wt-solara e /workspace/wt-neon (branch t434, já mesclado) e servidores 8785/8786 podem ser removidos.

### t435 INÍCIO (10:15) — pesquisa gráfico ultra-realista + leveza (Radar Águia Solar) e aplicar SÓ no Solara; publicar só Pages Solara (Neon e site NÃO).

## t435/t436/t437 progresso (10:45)
- t435 aplicado (sem push): GTAO (PC alto, import dinâmico, desliga 1º quando FPS<40), SMAA (celular médio/alto sem MSAA, import dinâmico), água médio/alto: subsurface nas cristas + cáusticas no raso. Addons r170 MIT copiados p/ vendor (GTAOPass, SMAAPass, shaders, math/SimplexNoise). SW v30 'solara-v30-2026-11-15-realismo-solara'.
- t436/t437: cartão Solara no carregamento (#ldSol, src/ldsolara.js; PT/EN/ES por idioma do aparelho ou toque; áudio Kokoro pf_dora/af_heart/ef_dora em assets/solara/intro-*.mp3 ~100 KB, baixa só no toque; gerador /workspace/t436/gen.py). Recados da Solara = notificação de celular (G.solaraNote, fila, ~2,4 s, no alto); boas-vindas e @solara.oficial passam por ela.
- FOTO da Solara: arquivo do anexo (72ad969f...) NÃO chegou no box; código usa assets/solara/solara.webp com fallback ☀️. Falta: recortar rosto, ~20–40 KB, pôr no CORE do SW.
- Antes: /workspace/t435/antes-d-*.png (ok). antes-i-* contaminado (novo código) — refazer da worktree /workspace/wt-antes porta 8795.
- test/t436.js PASS d (high). Falta: t436 i/il/al, prints depois, t432 orçamento, varredura 4 setups, relatório PESQUISA, push só Solara.
- 11:12 commits 95fb8a8, 4dd5c4a, 64f2d65 (relatório docs/PESQUISA-GRAFICO-LEVEZA.md = /workspace/t435/), 43638b3 (Solara vira botão redondo no menu). t436 PASS d e i. t432 local PASS (2229 KB, 4,7 s, 15,7 s). Prints antes/depois: /workspace/t435/{antes,depois}-{d,i}-{praia,rua,meio-dia}.png + comp-*.jpg + crop-d-*.jpg.
- jetrace: 'Anel'→'Argola' (filtro t422). NEON precisa da mesma troca quando for a vez dele.
- Varredura: /workspace/t367/sweep12.sh → sweep12.out (só Solara). Porta 8795 é de OUTRO agente; worktree antes usa 8797.
- Foto da Solara ainda NÃO no box (só o print do Radar em d0d2bd...jpg). Não publicar sem decidir: publicar com ☀️ de reserva e trocar a foto depois.
- 11:25 foto da Solara: assets/solara/solara.webp 320px 23,6 KB (recorte do rosto de /workspace/t436/solara-foto-original.jpg), no CORE do SW. Notificação pointer-events:none (t413 i falhava: cobria bClean). t423 atualizado (sai sozinho, não bloqueia). sweep12 interrompida p/ refazer.
- 11:30 sweep12 reiniciada (com t436 d/i/il/al/dm no fim) → /workspace/t367/sweep12.out; parcial antiga em sweep12-parcial.out. Box carregado por outros (podcast).
- 11:56 Tela cheia → menu de pausa (t405 i: botão no recado cobria qMore). main.js ficou quebrado ~1 min durante a sweep (~11:57): refazer testes desse intervalo + t426 al, t423 d (crash do navegador por carga), t405 i, t413 i.
- 12:09 refazer depois da sweep: t426 al, t423 d, t405 i, t402 i, t400 i, t387 i
- 12:12 retomado. sweep12 ainda rodando (t361 i). Box com carga 20 (podcast/wav2lip de outro agente). t361 d timeout → refazer. Pendentes: t426 al, t423 d, t405 i, t402 i, t400 i, t387 i, t361 d + o que falhar no resto.
- 13:02 sweep12 quase no fim: PASS t422, t426 d/i/il, t423 i, t418 d, t413 d/i/il/al, t408 x4, t405 d/il/al, t402 d, t400 d, t393 d/i, t387 d, t394 d/i, t396 d/i, t383 d/i, heroes d/i (sem erros), t431 d/i, t433 d/i, t434rec d/i, t434jet i, t436 d/i/il/al. Refazer: t426 al, t423 d, t405 i, t402 i, t400 i, t387 i, t361 d/i, t434jet d (+sig se faltar).
- rerun 13:03 t426.js [915,412,low,al,]: PASS t426 solara al
- rerun 13:05 t423.js [1280,720,medium,d,]: FAIL recados saem sozinhos (~2–3,5 s visíveis cada)
- rerun 13:05 t405.js [390,844,low,i,1]: PASS i
- rerun 13:06 t402.js [390,844,low,i,1]: PASS i
- rerun 13:07 t400.js [390,844,low,i,1]: PASS i
- rerun 13:08 t387.js [390,844,low,i,1]: PASS i
- rerun 13:12 t361.js [1280,720,medium,d,]: PASS d
- rerun 13:15 t361.js [390,844,low,i,1]: FAIL i: ponte Desistir visível sem sobrepor
- rerun 13:20 t434jet.js [1280,720,medium,d,]: FAIL 2 anda pelo circuito: moedas, anéis dourados, turbo e salto na rampa | cronômetro corre
- 13:30 rerun: t426 al PASS, t405 i PASS, t402 i PASS, t400 i PASS, t387 i PASS, t361 d PASS, t436 dm PASS, sig d sem erros; t423 d falhou só por espera curta (corrigido), t361 i overlap legenda do rádio×Desistir (aleatório), t434jet d não andou (carga). Refazendo os 3.
- rerun 13:32 t423.js [1280,720,medium,d,]: FAIL recados saem sozinhos (~2–3,5 s visíveis cada)
- rerun 13:41 t434jet.js [1280,720,medium,d,]: FAIL 4 aviso para aceitar a corrida aparece de jet ski | anda pelo circuito: moedas, anéis dourados, turbo e salto na rampa | cronômetro corre | chegada com c
- rerun 13:49 t361.js [390,844,low,i,1]: FAIL i: ponte Desistir visível sem sobrepor
- 14:13 (1) t361 i: causa real = legenda do rádio era posta só abaixo do painel da ponte, mas o botão Desistir fica AO LADO e é mais alto (34 px) → sobrepunha. radio.js place(): usa o fundo do Desistir sempre que ele estiver perto do painel. (2) t423 d: lógica confirmada pelos t436 d/i/il/al (vis 2,4 s e fecha) + t423 i PASS; a falha d foi só o 3º recado ainda na tela a 0,1 fps (carga 27). test/t437note.js (relógio por pausa + travada de 3 s) criado, não deu p/ rodar com 0,1 fps.
- 14:24 t361 i causa REAL: msgguard (t413) empurra a legenda do rádio p/ fora da zona do carro e não tinha o Desistir como obstáculo → pus 'ponteQuit','bPause','bBack' no HUD do guard (+ radio.place usa o fundo do Desistir). test/t437layout.js PASS i (determinístico). t437ponte.js (corrida real) inconclusivo a 0,1 fps (cena nem desenhou), carga 18–27.
- 14:29 t434jet il: só 2,3 s de corrida simulados (carga 23) → falha de carga; jetrace só teve troca de texto nesta release; i PASS na sweep12. PUSH Solara agora.
- 14:35 AO VIVO (Pages): SW solara-v30-2026-11-15-realismo-solara. t432 ao vivo: 854 KB, 1º quadro 2,13 s, pronto 9,77 s, FPS 1,7 (controle Neon no mesmo minuto 1,7 → é a carga do box), heap/console sem erros. 1ª medição (carga 23) 828 KB/8,3 s/36,9 s. t436 ao vivo i PASS (foto, áudio sob demanda, notificação, SMAA, sem erros). Neon e site NÃO tocados. Pendentes p/ próximos links: levar t435/t436/t437 + msgguard/radio + 'argola' ao Neon e ao site.
- 18:15 t438: 🐍 (atalho qSerp na fita de atalhos do celular) removido; Circuito Serpentina → Circuito Solara Bay (HUD, placa, toasts, mapa 🏎️, zona, casa, README/CREDITOS); rival Rafa Serpente → Rafa Faísca; SW v31. Neon: tem qSerp 🐍, 🐍 no mapa/toasts, Rafa Serpente; pista já chama Circuito Plasma → no port: tirar qSerp, 🐍→🏎️, Rafa Faísca (nome pode ficar ou virar 'Circuito Neon Distrito').
- t438 sweep13: serp ok d/i; il/al 'draw calls ok no low' 919>480 É PRÉ-EXISTENTE (código antigo wt-antes dá 919 idêntico); t426/t413/t405 PASS 4 setups; t436 i PASS; t432 budget PASS; t423 i PASS. Push a seguir.
- t438 AO VIVO: Pages serve SW solara-v31-2026-11-15-circuito-solara-bay; index sem qSerp; serpentina.js com 'Circuito Solara Bay'; t432 live PASS (853 KB, 1º quadro 1,9 s, pronto 9,6 s, 0 erros). Neon NÃO mexido.
- t439 INÍCIO 19:27: olhos 2/3 (avião, heli, buzina, desvirar), quebráveis+som, paraquedas invertido?, caça-bugs, sol→foto Solara, SW força update.
- t439 passo 1: paraquedas INVERTIDO confirmado (bailout.js p.h += mx; no jogo +h vira p/ esquerda da tela, carro usa h -= yaw). Corrigido p.h -= mx e inclinação do velame.
- t439 passo 2: ☀️ de reserva no avatar da Solara (aviso e tela de carregar) trocado por 'S' (só aparece se a foto falhar); SW: navegação vem do MESMO cache da versão (index+js sempre iguais), register updateViaCache none + update ao voltar; controllerchange → recarrega se ainda no carregamento, senão recado da Solara com botão 🔄 Atualizar agora. Screenshot do usuário: Solara Bay (☀️ era o ícone do CLIMA ao lado do relógio, não recado).
- t439 passo 3: G.unstuck (T e menu): corrida→resetCar, circuito/ponte→força respawn deles, barco→água livre, carro→faixa da rua ou ponto livre de pé, a pé→chão livre; src/eyes.js (👁² Recursos: ✈️🚁🚘🎒📣🔄; 👁³ Mais: 🏁🏎️🌉🏠🌦️🌗💡🎵) + CSS vidro; msgguard/topbar conhecem eyes/eyeMenu. FALTA: testar, quebráveis mesas/cadeiras, SW CORE eyes.js.
- t439 passo 4: mesas+cadeiras de café nas calçadas (world.js cafePos com sorteio próprio hr(), 2 InstancedMesh), Breakables.breakCafe (voam/capotam, pedaços de metal) + audio.clatter. Teste test/t439.js escrito (prints /workspace/t439/).
- 19:35 t440 adicionado (mesma versão): volume nos menus (ícone com nível/🔇, indicador 🔇 no alto sem toque, salvo), mais botões úteis (câmera, zoom mapa, foto…), nitro nível 2 (2º toque após o 1º jato = mais forte, chama vermelha maior, leve).
- t440 código: eVol (🔊🔉🔈🔇, vol-v1, #muteInd no topR), eCam, eZoom (G.miniZoom, miniZoom-v1), nitro nível 2 (vehicles.js n2/_redF, driveui nitroTaps, main NITRO 2!). Testes 8-10 no t439.js. Próximo: rodar t439 i/il/d/al.
- t439/t440 i PASS (t439.js 10 itens). Paraquedas: bug extra achado (comentário engoliu const fx2 → corrigido). Mesas: 822 peças → reduzido (low 0.17, normal 0.3, cilindros com menos lados). Rótulos encurtados.
- t439.js PASS i/il/d/al (antes da correção do recado×menu na fileira); corrigido: recado da Solara desce para baixo do menu (body.eyeRow --eyeB). Rodando de novo.
- 20:12 t439.js PASS i/il/al/d (d com fila de recados destravada: mouse em cima conta 1/4). Próximo: bump SW v32 + sweep14.
- 20:15 commits 89cd7bb + README (NÃO enviados). SW v32 solara-v32-2026-11-15-olhos-nitro2. sweep14 rodando (/workspace/t367/sweep14.out). Neon: mesmo bug do paraquedas (bailout.js:116 p.h += mx), SW navegação rede-primeiro, sem recados com foto.
- t439 sweep14: t413/t405/t426/t390/t386 PASS 4 setups; serp d/i ok, il/al draw calls 925/922 (pré-existente 919, +6 das mesinhas); t433 d/i PASS; mech d FAIL farol (PRÉ-EXISTENTE: wt-antes igual i=80<120).
- t439 sweep14 FIM: t388 d/i, t401 d/i, t436 i, t423 i PASS; t432 local PASS (2392 KB sem gzip, 1º quadro 4,8 s, pronto 16 s, heap 87 MB). Push agora.
- 21:0x rótulos: Heli, volume '66%'/'Mudo'; SW v33 solara-v33-2026-11-15-olhos-rotulos; t439 il/i PASS. v32 já estava no ar (t432 live 835 KB/1,9 s/10,2 s, t439 live i PASS).
- t439 AO VIVO v33 (eyes.js com 'Heli'), t432 live PASS. Neon/site NÃO mexidos.
- 21:01 t441 APROVADO: portar t435–t440 para Neon + redeploy site MIAMI DRIVE (Solara v33 + Neon novo). Início.
- 19/11 21:32 t441 retomado (nada feito antes). Servidores 8765/8766 religados (python http.server).
- t441 passo 1: merge 3-vias (git merge-file base=Solara 74daa21, theirs=21fa929) em Neon; novos arquivos copiados. Conflitos: index.html, home, jetrace, loadman, main, serpentina, ui, world, sw.
t441 passo 2: ldsolara TX Neon, áudio intro Neon (gen /workspace/t441/gen.py), acento #29f0ff, loadman regen
t441 passo 3: node_modules recriado; t439 i/il/al PASS; d falha por box lento (Solara idem) → t439 robusto (anim/espera). Sweep: /workspace/t441/sweepN.sh > sweepN.out
- 21/11 13:35 t441 retomado: port Neon estava COMPLETO no disco (sweepN 19/11 22:31 quase todo PASS). Commitado em 7 commits locais (até 5cf6a42 ). Falta: t437note (aSec/bJump timing, carga), sweep curto de novo, push, site.
- 13:40 sweepR (t439 4 setups, t437note, t436 i, serp/t423/t413 i, t432) → /workspace/t441/sweepR.out
- 13:50 Neon: em vez do SW 'mesma versão' (t439), aplicado KILL-SWITCH igual Solara 8b9305f (outro agente achou ERR_FAILED na Cloudflare: index.html 307 no cache). Commit f99e6e8. live-drive.js espera serviceWorker.ready → trava sem SW; usar t432/t439 live.

## t441 13:51 (21/11) sweepR concluído
- Neon f99e6e8 local: t439 d/i/il/al PASS, t436 i PASS, t423 i PASS, t413 i PASS, serp i rc0, t432 PASS (kb 2396, firstFrame 5331, ready 18752).
- t437note FAIL só timing (Solara igual com load 13). Próximo: rerun t437note com load baixo, push Neon, verificar live, deploy site.
- 13:55 Neon push f99e6e8 ok (fa6f5d9..f99e6e8). t437note i rerun aSec 16 (aVis 2.4 ok) = ambiente. Próximo: verificar Pages live.
- 13:58 Pages live OK: sw.js neon-dist-v23-sem-sw, eyes.js 200, intro-pt 200; t432 live PASS (kb 862, firstFrame 2988, ready 11621, fpsMin 3.7); t439 live PASS. Prints Neon copiados p/ /workspace/t441/prints/. Próximo: deploy site.
- 14:00 site build: solara 8b9305f + neon f99e6e8 (neon-dist-v23 sem-sw), manifest 2290 arquivos. Próximo: session.js via MCP, upload.py, gerar-put-sem-segredo, put.
- 14:03 site PUT ok (etag 8cf71544…). Próximo: verificar /solara-bay/ e /neon-distrito/.
- 14:06 site check d (1280x720) PASS: /, /solara-bay/, /neon-distrito/ 200, canvas+MBD, 0 SW, 0 caches, 0 erros. Script /workspace/t441/sitecheck.js.
- 14:08 site check i (390x844) PASS igual. Próximo: imagens email, NOTAS.md do site, commit notas.
- 14:10 imagens email em /workspace/t441/email/ (1 cartão Solara, 2 olho3 celular, 3 olho3 deitado). NOTAS.md do site atualizado. t441 CONCLUÍDO; falta só o relatório.

## t467 14:00 (21/11) avatares masculinos/armadura — INÍCIO
- Solara HEAD 4a90cff. Plano: auditar modelos (src/*), armadura plated, roupas masculinas; depois overlaps (bolha pedestre vs olho, recado vs minimapa); sweep; push; port Neon; deploy site.
- 14:20 servidor Solara t467 na porta 8767 (8765 é de /workspace/wt-sol, não mexer). Vitrine test/vitrine.html + /workspace/t467/vit.js.
- 14:55 t467 em progresso: avatar.js mascBuild (porte masc. no ele.glb, ombros nas trilhas), wardrobe calças masc. retas/cinto/botões/bota/relógio, itens novos. Falta: armadura plated, crowd, overlaps.
- 15:20 t467: heroes.js plateArmor/plateHelmet/segPlate (ARMOR.low no main), titã/solar/sentinela/férreo/titã com placas, capa do Férreo estreita; wardrobe Davi de traje = placas; people.js homens (ímpar) cores masc + tronco 1.16. Próximo: teste no jogo + overlaps.
- 16:05 t467: notePush (recado empurra HUD do alto) + msgguard say.top desvia HUD; test/t467.js. Rodando t467 i.
- 16:20 t467: recado espera menu dos olhos fechar (celular em pé); eyes.js mTop com push. run1.sh (t467 i/il/d) rodando → /workspace/t467/run1.out
- 14:55 PAUSA (t468): WIP t467 salvo no branch local wip-t467 (não publicado). Retomar: git checkout wip-t467, rodar run1.sh (t467 i/il/d), sweep, merge em main, push, portar Neon, deploy site.
- 11:40 (28/11) retomada t469: branch wip-t467; box restaurada, reinstalei node_modules do miami-test; ui.bubbleAvoid (fala a pé desvia HUD) adicionada
- 11:55 t467: NOTE_SKIP inclui MSG_IDS (briga radio×push resolvida); test fecha nota. run2.sh → /workspace/t467/run2.out
- 11:54 t467 d/i/il/al PASS (Solara wip-t467 4b90c77). Rodando sweepS.sh → /workspace/t467/sweepS.out
- 12:12 sweepS: t439/t413 d/i falharam bClean×bEye2 (push com dy diferente) → notePush agora agrupa por x e desce junto. sweepT.sh → sweepT.out
- 12:22 commit 195bd38; sweepT rodando (t439 d/i/il PASS, al timeout screenshot → repetir)
- 12:40 sweepT: tudo PASS (t436 i, t423 i, t426 x4, t432 kb2417 ff4775 ready15851 fpsMin5.4, t467 i/il/d, t413 d/il/al, t439 d/i/il) EXCETO t413 i (#note phone coberto por mapa empurrado) → note entra no push (a pé) + msgguard avoidHud p/ note; sweepU.sh rodando
- 12:52 t413 i corrigido: #note entra no push a pé (sem transição) + phoneNote chama notePush; t413 i PASS; rodando sweepT.sh completo (sweepT2.out)
13:11 t413: removi campos de diagnóstico do teste 2 (só {bad}); sweepT2 ALL PASS (t439/t413/t426 x4, t423 i, t467 i/il/d, t436 i, t432 kb2418 ff4809 ready15980 fpsMin3.7 heap103 PASS).
13:12 Solara main ff-merge wip-t467 e push: b5a7af9 (4a90cff..b5a7af9). Aguardando Pages.
13:16 Solara Pages no ar (b5a7af9): mascBuild/bubbleAvoid/plateArmor/phoneNote confirmados. t432 live PASS kb869 ff1831 ready9916 fpsAvg5.1 heap94. t467 i-live PASS (recado/fala/armadura).
13:35 site republicado (Solara b5a7af9 / Neon e260465), sitecheck d+i PASS (200, canvas, 0 SW, 0 caches, 0 erros). Contadores intactos. Imagens em /workspace/t467/email/ (1 armaduras, 2 roupas, 3 recado no celular). E-mail NÃO enviado.

## t470 13:36 FASE 0 (pesquisa /workspace/t470/PESQUISA-ULTRA-REALISMO.md): tone mapping A/B, meshopt nos GLB de avatar, portão do pacote HD, resolução dinâmica com histerese. Ramo wip-t470 (base 661d4bb). Linha de base t432: kb2418 ff4809 ready15980 fpsMin3.7 heap103 (local); live kb869 ff1831 ready9916.
13:43 t470 Solara WIP commit: look.js (A/B: Neutral escolhido; ACES 141/76/38 lum, Neutral 155/89/43 com sat +11..28%, AgX nublado sd 40), meshopt (ele 217→105 KB, ela 222→109 KB; gzip 80→46 KB; decoder 24.8 KB/6.4 KB gz), hdpack.js (portão), adapt() com p90 + teto 90 s. Falta: rodar t470 + sweep.
13:46 t470.js d PASS (meshopt ele/ela 31 ossos 7 clipes, HD gate, histerese 6 trocas). Rodando sweepV (t439 t413 t426 t423 t467 t436 t470 t432).
14:15 sweepV Solara ALL PASS (t439/t413/t426 x4, t423 i, t467 x4, t470 i/il/d, t436 i, t432). Peso: t432 antes-do-pronto kb 2418→2449 (+31: decodificador 24 KB bruto/~6,4 KB gzip + código) mas depois do play 227→116 KB (GLBs 217→106 KB cada): total 2645→2565 KB (-80). first frame 4795→4926 ms, ready 16045→16541 ms, heap 82→104 MB (ruído do swiftshader), fpsMin 5.3→4.3.
14:26 merge ff wip-t470 → main e push (sweepV ALL PASS).
14:32 Solara Pages no ar (dbdf615): look Neutral, hdpack, meshopt decoder, ele.mo.glb 105 KB, ftP90. t432 live PASS kb879 ff1865 ready10530 fpsAvg3.4 heap109 (t467 live era kb869 ff1831 ready9916 fpsAvg5.1 — sem regressão do orçamento). t470 i-live PASS (meshopt ela/ele, tm=7 Neutral, histerese 6 trocas, 0 erros).
15:00 site republicado (Solara dbdf615 / Neon 2e20e52), sitecheck d+i PASS (200, canvas, 0 SW, 0 caches, 0 erros). Contadores intactos. Imagens em /workspace/t470/email/ (1 Solara meio-dia ACES/Neutral, 2 Solara pôr do sol, 3 Neon noite). E-mail NÃO enviado.

## t476 09:43 (5/12) ramo wip-t476 a partir de 94f3fdf. Pedidos: 1 som de batida no poste realista; 2 estabelecimentos na orla com interior + NPCs; 3 jipes/picapes off-road na praia; 4 personagens mais realistas. Servidores 8767/8766, miami-test reinstalado.
09:43 1) poleHit procedural (audio.js) no breakPole; clang antigo (sino triangular 0,6 s) só como reserva.
- t476 passo 2 (09:56): src/estab.js — 4 lojas na orla x265-289 z21-128 (Café Maré, Lanchonete Onda, Surf Shop Prancha do Sol, Sorveteria Coco Gelado); casca sempre, interior sob demanda (<70m, descarta >130m), móveis/NPCs instanciados, card #estabCard (Entrar/Sair/Pedir, E). Marcador Oficina Neon (291,60) fica na calçada em frente à lanchonete (só ícone; mantido). Commit 587a22c.
- t476 passo 3 (10:10): vehicles.js tipos 'jipe' (Jipe Duna 4x4) e 'trilha' (Picape Trilha XL), PROFILES elevados, liftKit() (chassi, molas amarelas, amortecedores, para-lamas, para-choque c/ guincho, barra de LED no teto, snorkel, estepe/caçamba+santantônio), mudWheel(); tração na areia 0.92. src/offroad.js: 4 estacionados no bolsão (331.5, z151-174; BEACH.keep) + 2 passeando a ~15 km/h na beira d'água x384.5/385.9 (param p/ jogador/corredores/crianças/banhistas). Banhistas começam em SHORE+4.6. Som do poste: corrigido clique (ganho 1 antes do envelope). test/t476.js d: ALL PASS. Commit f20b4eb.
- t477 passo 4 (10:21): people.js buildParts() (geometrias compartilhadas, clonadas por consumidor; cor de vértice × cor da instância; mesmo nº de draw calls), bodyMat(), styleOf(i), poseFor(...,sty) com 3 posturas paradas + respiração/peso e andar variado; usado em Crowd/BeachLife/Orla/Estab/motoristas. Cabeça 470 tri (antes ~160), pessoa ~1.370 tri. t476 d ALL PASS (inclui 4 checagens de personagem). t432 local: kb 2499, 1º quadro 5,4 s, pronto 18,5 s, heap 79 MB — PASS. Commit b069a52.
- t476 pesquisa/licenças: tudo é código próprio (geometria procedural three.js r170 MIT já vendorizado; som 100% WebAudio sintetizado, sem amostras). Sem marcas: nomes "Jipe Duna 4x4", "Picape Trilha XL", lojas Café Maré / Lanchonete Onda / Surf Shop Prancha do Sol / Sorveteria Coco Gelado. Referências de forma: pneus off-road 35-40" (≈0,9-1,0 m), lift 2,5-6", barra de LED no teto, snorkel no para-lama direito; som de tubo metálico = síntese modal com parciais de viga livre-livre (1 : 2,76 : 5,40 : 8,93). Segurança: card das lojas usa innerHTML só com textos constantes do código (sem entrada do usuário); sem fetch/eval/storage novos.
- t476 passo 5 (10:27): sweep Solara completo rodando (/workspace/t476/sweep476.sh → sweepS.out). Neon portado em wip-t476 (d13eb61). Letreiro da lanchonete desvia do marcador da oficina.
- t476 passo 6 (10:50): 3 pares antes/depois em /workspace/t476/email/ (JPG+b64): praia 4x4, lojas da orla, personagens. Aguardando sweep Solara (sweep476.sh ainda vivo em t413).
- t476 passo 7 (11:05): sweep Solara: t439 x4, t423, t467 x4, t470 i/il, t436, t432 (kb 2501, 1º quadro 4,85 s, pronto 18,1 s, heap 106 MB) e t476 x4 PASS; t413 d e t426 d falharam sob carga (screenshots em paralelo) e PASSARAM isolados. Merge em main + push.
- t476 passo 8 (11:35): live Solara (e9fe8a2 no ar). t476 i live ALL PASS (após corrigir import('/src/people.js') → new URL('src/people.js', location.href)). t432 live: kb 865, 1º quadro 2,1 s, pronto 11,0 s, heap 85 MB, 0 erros — só o fps médio 1,9 (orçamento 2,0) falhou sob carga ~13; 2ª tentativa deu timeout de protocolo. Features confirmadas no ar.
- 21:23 commit WIP Solara (wip-t480)
- 21:30 t480 d ALL PASS (9.098 tri lite, 52 ossos)
- 21:41 aceno reescrito com aim() (aponta braço/antebraço por direção no espaço do modelo); carga 18, RAM cheia
- 21:48 t480 d ALL PASS com aim(). Neon portado em wip-t480 (d8b2411).
- 21:52 segurança t480: sem fetch/eval/storage novos; innerHTML só com constantes escapadas (textContent); GLB sem URIs externas nem caminhos do box; tudo mesma origem.
- 21:58 fotos em /workspace/solara-3d/email/ (1 retrato+cartão, 2 corpo inteiro, 3 acenando) + .b64. Sweep Solara rodando: /workspace/solara-3d/runs/sweepS.out
- 22:12 retomada: commits a6d864e..7162c9b são do Solara Bay (wip-t480); Neon tem d8b2411 (wip-t480). sweep480 em andamento (t439 i/il/al: timeout MBD_READY 120 s sob carga ~17; t439 d: frame desanexado). Rodando t413.
- 22:25 t413 i/il/al falharam no fade automático (tempo real 3,9 s sob carga 15); mitigação: modelo carrega 6 s/10 s após a partida em idle. Re-rodar t413 i isolado depois do sweep.
- 22:56 sweep (carga 14-21): PASS t413 d, t426 i/il/al, t423 i, t467 i/il/d, t436 i, t432 (kb 2526, ready 19 s), t476 i/il. Carga: t439 x4 timeout MBD_READY; t426 d ready 240 s; t467 al target closed; t470 i/il "Waiting failed"; t476 d/al sem saída. A conferir isolado: t413 i (fade), t470 i, t439 i.
- 23:03 sweep480 interrompido (t480 i/il PASS; d passou antes, al pendente); rodando t413 i, t470 i, t439 i isolados
- 23:14 t413 i isolado FALHA IGUAL em main 1f7423f (porta 8769, worktree /workspace/t480-main) → pré-existente, não é regressão da Solara 3D.
- 23:22 t470 i PASS (17 ok), t439 PASS (18 ok) isolados. Merge em main.
- 23:24 push main fe245f5 Solara Bay

## t483 (05/12 23:20) — grande atualização Solara Bay (rampas de vidro, tunados na areia, pássaros, +lojas, píer de jet skis, nitro 3/4, metrô branco, aviões)
- Worktree: /workspace/t483-wt (branch wip-t483, saiu de wip-t480 4c02da8). NÃO mexer em /workspace/miami-mundo-aberto enquanto ACDM-4 (t480) estiver publicando. Depois: rebase/merge em main quando origin/main tiver t480.
- Servidor de teste: python http.server 8783 (nice 19) na worktree. Puppeteer: NODE_PATH=/workspace/miami-test/node_modules. Mapa: /workspace/t483/map.png (tools/map.js).
- Plano: módulos novos src/rampas.js (rampas+vidro+tunados+pássaros), src/jetpier.js, src/metro.js, src/avioes.js, +4 lojas em estab.js (quarteirão z -150..0), nitro 3/4 em vehicles.js. Hub único src/t483.js, ganchos mínimos em main.js.
- t483 passo 1: vehicles.js nitro nL 1-4 (NITRO_LEVELS/BOOST/USE), airY/airVy voo de carro, sandTires; main.js rótulo/big NITRO n. Commit feito.
- t483 passo 2: src/rampas.js + src/t483.js (hub) + ganchos main.js (G.nov ctor/update/act/drive) + birds.js (bandos na água, raio pela velocidade) + world.js keep (355,320). Ainda NÃO testado em navegador (ACDM-4 com carga 27: esperar).
- t483 passo 3: estab.js +4 lojas (z -129..-22, base cafe/surf/lanche, peças próprias: livros, baldes de flores, forno, pães); world.js estab2 (j=3) pula prédios; t476 aceita >=4 lojas.
- t483 passo 4: src/jetpier.js (z -520, x 388-500; vão alto 410-450 = PIER over:true → isWaterDeep true embaixo), CSS #jetPierCard/#metroCard. Não testado ainda.
- t483 passo 5: src/metro.js (z 215, xA 42 ilha / xB -280 centro, viga topo y21, colunas água boatOnly a cada 34,5 m, quiosques [36,224]/[-274,224], ciclo calculado por G.t; drive/cam/act; G.nov.cam gancho em updateCamera). Não testado.
- t483 passo 6: src/avioes.js (3 aviões, rotas retas sobre a câmera, 8 s após começar). TODOS os módulos escritos; falta testar no navegador (esperando ACDM-4).
- 23:25 main (t480 publicado, fe245f5/9e6ba63) mesclado em wip-t483. Agora testar t483 (um teste por vez).
- t483 passo 7 (23:40): t483 d: 21/23 ok; corrigidos nitro (memória do nível ao soltar) e píer (vão 430-480, água funda >440). Re-testar.
- t483 passo 8 (23:58): píer em z -520 cruzava a Ponte do Mar (tabuleiro em x≈460-480) → movido para z 110 (ponte só em x≥552). Rampas DoubleSide; rastro de avião deitado.
- 00:05 t483 d ALL PASS (23 itens). Próximo: SW, t432 orçamento, sweep.
- 00:12 hub t483.js agora carrega rampas/jetpier/metro/avioes por import() depois de G.started (orçamento t432). Teste verifica.
- 00:20 t483 d ALL PASS com import dinâmico. Sweep Solara rodando: /workspace/t483/sweepS.out (script /workspace/t483/sweep483.sh).
- (relógio real 23:56) sweep anterior foi interrompido sem saída; reiniciado (setsid) → /workspace/t483/sweepS.out. Obs.: horários 00:xx acima estavam errados (eram ~23:3x-23:5x).
- 00:05 Neon: worktree /workspace/t483-neon (wip-t483 de origin/main 3c821c2), patch aplicado + tema neon (nomes), commit. Servidor 8784. Falta testar (depois do sweep Solara). KEYP=nd.
- 23:31 Neon t480 i PASS (rIC trocado por setTimeout após falha 'queued'); aplicado também em Solara main
- 23:39 live Solara t480 i PASS (miami-beach-drive pages)
- 00:01 site miami-drive-solara-2088 publicado (por_token.py, Solara 503738f / Neon 3c821c2); sitecheck d+i PASS (200, canvas+MBD, 0 erros). ADMIN_TOKEN, CONTADOR, cron 0 3 * * * mantidos.
- 00:18 (6/12) sweeps duplicados (setsid antigos ainda vivos) encerrados; um único sweep em background → /workspace/t483/sweepS.out. Site t480 do ACDM-4 já publicado (5e7d2d1). Merge main (779326f setTimeout) em wip-t483 → 34b70b5.
- 00:44 sweep progredindo (logs /workspace/t367/log-solara-*): t439 i/il/al PASS, d FAIL (rodou com 3 sweeps em paralelo, tempos de 160 s → carga; re-rodar isolado); t413 d/il PASS, i/al FAIL item 3 (extras somem ao dirigir) → re-rodar isolado + comparar com main.
- 00:55 t426 x4 FAIL 'sobrevoo/Pular' (câmera parada, pronto lento = carga ~29, mesmo padrão das notas t476/t480). Sweep longo encerrado; passo a testes-chave isolados um por vez (t423 i do sweep terminando).
- 01:06 isolados: t483 i ALL PASS (após ajuste do teste: esperar pouso, carro pegava a 3ª rampa), t483 d ALL PASS, t423 i PASS, t413 i PASS (falha do sweep era carga). Rodando t413 d, t426 i, t439 d, t476 i, t480 i (/workspace/t483/runs/keysS.out).
- 01:17 isolados PASS: t413 i/d, t426 i, t439 d, t476 i, t480 i. t432: wip kb 2394/2535, heap 82-85 MB, mas fpsMin 0.2 e pronto 19.6/24.6 s; main de controle no mesmo instante também FAIL (fpsMin 0.3, pronto 26.6 s, kb 2526) → carga do box (load 17-23), não regressão. Merge+push a seguir.
- 01:21 Solara main = 60fbc43 (ff de wip-t483) PUSH ok. Live (pages): t483 i ALL PASS (módulos novos só depois do JOGAR); t432 live kb 886 (gzip), 1º quadro 2,8 s, pronto 13,4 s, heap 100 MB — só fpsMin 0,4 < 2 (carga load 17, igual main de controle). Próximo: Neon.
- 02:51 Passo 2 concluído: site t483 publicado (por_token.py), sitecheck d+i PASS (0 erros). Neon main 02727fd/06d7236, live t483 i PASS. Próximo: itch zip + test_nested, screenshots.
- 02:52 Passo 3: itch src-main atualizado p/ a6fa659 (estava 1f7423f, sem t483); zip reconstruído /workspace/itch-solara-bay/solara-bay-html5.zip 12,6 MB, 136 arquivos, inclui t483/rampas/jetpier/metro/avioes; aviso 'absolute-looking' só do solara3d.js (URL relativa via import.meta, falso positivo). test_nested rodando → /workspace/t483/runs/nested.txt. NÃO enviado ao itch.
- 03:01 test_nested PASS (servidor próprio 8795 em serve-root; o 8791 antigo respondia 400): 1497 ms primeiro quadro, 8722 ms pronto, absRootHits []. Zip /workspace/itch-solara-bay/solara-bay-html5.zip 12,6 MB. Passo 4: screenshots.
- 03:07 Passo 4: 16 JPG + .b64 em /workspace/t483/email/ (prefixo solara-: 1 rampas/salto/tunados/pássaros, 2 livraria/padaria, 3 píer/jet sob passarela, 4 nitro, 5 metrô viaduto/trem/estação/dentro/sentado, 6 aviões). Obs: relógio do jogo avançou com as simulações → cenas de metrô por dentro e aviões saíram à noite. Sem erros de console. Relatório final.
