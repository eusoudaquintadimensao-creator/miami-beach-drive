// t514: FESTIVAL SOLARA — 50 corridas de mundo aberto estilo festival espalhadas pela orla, centro, pontes, marina e glades.
// Pool leve de portais 3D (8 ativos mais próximos), cartão "Aceitar corrida" a ~10 m (t578, antes ~30 m; a pé ou de carro)
// com escolha de dificuldade (Fácil/Média/Difícil) e distâncias (Curta/Média/Longa/Ultra Longa),
// sinalização de curvas auditada geometricamente (100% direção certa, de frente ao piloto e zero obstruções),
// cones luminosos + carros/caminhões bloqueando saídas erradas com colisão, 3 rivais IA, carros de evento dirigíveis e recordes salvos.
import * as THREE from 'three';
import { HOOKS, groundY, surfaceY, isRoad, addBox, removeBox, BOXES, rayBlock, collide } from './world.js';
import { Vehicle } from './vehicles.js';
import { canvasTex } from './util.js';

export const FESTIVAL = {
  brand: 'FESTIVAL SOLARA',
  storageKey: 'solara-corridas510-v1',
  signBg: '#0c2338',
  signBorder: '#ffb703',
  rivalColors: [0xff3b5c, 0x00c8ff, 0x8be836],
  rivalNames: ['Léo Turbo', 'Maya Brisa', 'Rafa Onda'],
  eventCarTexts: ['FESTIVAL SOLARA', 'ORLA GT', 'SOLARA RUSH'],
  races: [
    // 1-7: Sprint na Orla
    { id: 'orla', name: 'Sprint da Orla Dourada', cat: 'Sprint na Orla', laps: 1, color: 0xffb703, hex: '#ffb703', rewards: [35,22,14,8], pts: [[300,390],[300,150],[300,-150],[300,-450],[300,-600]] },
    { id: 'r06', name: 'Sprint Sol Nascente', cat: 'Sprint na Orla', laps: 1, color: 0xfb8500, hex: '#fb8500', rewards: [35,22,14,8], pts: [[300,-560],[300,-300],[300,0],[300,300],[300,560]] },
    { id: 'r07', name: 'Reta dos Coqueiros', cat: 'Sprint na Orla', laps: 1, color: 0x00e5a0, hex: '#00e5a0', rewards: [38,24,15,9], pts: [[180,560],[180,300],[180,0],[180,-300],[300,-300],[300,-600]] },
    { id: 'r08', name: 'Corrida Brisa do Mar', cat: 'Sprint na Orla', laps: 1, color: 0x00b4d8, hex: '#00b4d8', rewards: [40,25,16,10], pts: [[300,520],[300,300],[180,300],[180,0],[300,0],[300,-300],[180,-300]] },
    { id: 'r09', name: 'Disparo da Praia Sul', cat: 'Sprint na Orla', laps: 1, color: 0xff595e, hex: '#ff595e', rewards: [38,24,15,9], pts: [[60,540],[60,300],[180,300],[180,150],[300,150],[300,-150]] },
    { id: 'r10', name: 'Sprint Ocean Drive', cat: 'Sprint na Orla', laps: 1, color: 0x06d6a0, hex: '#06d6a0', rewards: [36,22,14,8], pts: [[300,240],[300,0],[180,0],[180,-150],[60,-150],[60,-450]] },
    { id: 'r11', name: 'Flecha do Farol', cat: 'Sprint na Orla', laps: 1, color: 0xff9f1c, hex: '#ff9f1c', rewards: [40,25,16,10], pts: [[180,-540],[180,-300],[60,-300],[60,0],[180,0],[180,300]] },

    // 8-15: Circuito de Rua (2 voltas)
    { id: 'palmeiras', name: 'Circuito das Palmeiras', cat: 'Circuito de Rua', laps: 2, color: 0x00e5a0, hex: '#00e5a0', rewards: [48,30,18,10], pts: [[300,-240],[300,-450],[180,-450],[180,150],[300,150],[300,-240]] },
    { id: 'r12', name: 'Circuito Areia Branca', cat: 'Circuito de Rua', laps: 2, color: 0xffb703, hex: '#ffb703', rewards: [46,28,17,10], pts: [[300,210],[300,450],[180,450],[180,150],[300,150],[300,210]] },
    { id: 'r13', name: 'Anel de Washington', cat: 'Circuito de Rua', laps: 2, color: 0x118ab2, hex: '#118ab2', rewards: [50,32,19,11], pts: [[180,-60],[180,-300],[60,-300],[60,150],[180,150],[180,-60]] },
    { id: 'r14', name: 'Circuito Sol Norte', cat: 'Circuito de Rua', laps: 2, color: 0x10b981, hex: '#10b981', rewards: [48,30,18,10], pts: [[300,-360],[300,-600],[60,-600],[60,-300],[300,-300],[300,-360]] },
    { id: 'r15', name: 'Circuito Coral Sul', cat: 'Circuito de Rua', laps: 2, color: 0xf59e0b, hex: '#f59e0b', rewards: [48,30,18,10], pts: [[60,360],[60,600],[300,600],[300,300],[60,300],[60,360]] },
    { id: 'r16', name: 'Volta das Lojas da Orla', cat: 'Circuito de Rua', laps: 2, color: 0xec4899, hex: '#ec4899', rewards: [45,28,16,10], pts: [[300,60],[300,300],[180,300],[180,-150],[300,-150],[300,60]] },
    { id: 'r17', name: 'Circuito Av. Collins', cat: 'Circuito de Rua', laps: 2, color: 0x3b82f6, hex: '#3b82f6', rewards: [48,30,18,10], pts: [[180,90],[180,300],[60,300],[60,-150],[180,-150],[180,90]] },
    { id: 'r18', name: 'Anel Completo da Ilha', cat: 'Circuito de Rua', laps: 1, color: 0x14b8a6, hex: '#14b8a6', rewards: [52,34,20,12], pts: [[300,-90],[300,-600],[60,-600],[60,600],[300,600],[300,-90]] },

    // 16-23: Circuito Urbano (Centro)
    { id: 'centro', name: 'Volta do Centro', cat: 'Circuito Urbano', laps: 2, color: 0xff595e, hex: '#ff595e', rewards: [48,30,18,10], pts: [[-300,30],[-300,300],[-540,300],[-540,-300],[-300,-300],[-300,30]] },
    { id: 'r19', name: 'Circuito Centro Norte', cat: 'Circuito Urbano', laps: 2, color: 0x00b4d8, hex: '#00b4d8', rewards: [48,30,18,10], pts: [[-300,-390],[-300,-600],[-540,-600],[-540,-300],[-300,-300],[-300,-390]] },
    { id: 'r20', name: 'Circuito Centro Sul', cat: 'Circuito Urbano', laps: 2, color: 0xff6b6b, hex: '#ff6b6b', rewards: [48,30,18,10], pts: [[-300,390],[-300,600],[-540,600],[-540,300],[-300,300],[-300,390]] },
    { id: 'r21', name: 'Labirinto dos Arranha-Céus', cat: 'Circuito Urbano', laps: 1, color: 0xf59e0b, hex: '#f59e0b', rewards: [50,32,19,11], pts: [[-420,-520],[-420,-300],[-300,-300],[-300,0],[-420,0],[-420,300],[-660,300],[-660,-300]] },
    { id: 'r22', name: 'Anel do Parque Central', cat: 'Circuito Urbano', laps: 2, color: 0x22c55e, hex: '#22c55e', rewards: [46,28,17,10], pts: [[-420,60],[-420,300],[-660,300],[-660,-150],[-420,-150],[-420,60]] },
    { id: 'r23', name: 'Circuito das Avenidas', cat: 'Circuito Urbano', laps: 2, color: 0xf97316, hex: '#f97316', rewards: [50,32,19,11], pts: [[-540,-210],[-540,-450],[-660,-450],[-660,150],[-540,150],[-540,-210]] },
    { id: 'r24', name: 'Circuito Mega Garagem', cat: 'Circuito Urbano', laps: 2, color: 0x38bdf8, hex: '#38bdf8', rewards: [48,30,18,10], pts: [[-660,210],[-660,600],[-420,600],[-420,300],[-660,300],[-660,210]] },
    { id: 'r25', name: 'Grande Anel Urbano', cat: 'Endurance Ultra', laps: 2, color: 0xef4444, hex: '#ef4444', rewards: [95,62,40,24], pts: [[-300,-180],[-300,-600],[-660,-600],[-660,600],[-300,600],[-300,-180]] },

    // 24-29: Circuito das Pontes
    { id: 'ponte', name: 'Desafio da Ponte do Mar', cat: 'Circuito das Pontes', laps: 1, color: 0x00b4d8, hex: '#00b4d8', rewards: [52,34,20,12], pts: [[60,-450],[-300,-450],[-300,450],[60,450],[60,150]] },
    { id: 'r26', name: 'Travessia Ponte Norte', cat: 'Circuito das Pontes', laps: 1, color: 0x0ea5e9, hex: '#0ea5e9', rewards: [46,29,18,10], pts: [[300,-450],[60,-450],[-300,-450],[-540,-450],[-540,-150]] },
    { id: 'r27', name: 'Travessia Pôr do Sol', cat: 'Circuito das Pontes', laps: 1, color: 0xfb923c, hex: '#fb923c', rewards: [46,29,18,10], pts: [[-540,450],[-300,450],[60,450],[300,450],[300,150]] },
    { id: 'r28', name: 'Circuito das Duas Pontes', cat: 'Circuito das Pontes', laps: 1, color: 0x06b6d4, hex: '#06b6d4', rewards: [56,36,22,13], pts: [[-120,-450],[-300,-450],[-300,450],[60,450],[60,-450],[-120,-450]] },
    { id: 'r29', name: 'Ponte & Praia Express', cat: 'Circuito das Pontes', laps: 1, color: 0xfacc15, hex: '#facc15', rewards: [50,32,19,11], pts: [[-120,450],[60,450],[300,450],[300,-450],[60,-450],[-300,-450]] },
    { id: 'r30', name: 'Expresso da Baía Azul', cat: 'Circuito das Pontes', laps: 1, color: 0x3b82f6, hex: '#3b82f6', rewards: [52,34,20,12], pts: [[-420,-450],[-300,-450],[60,-450],[180,-450],[180,450],[-300,450]] },

    // 30-35: Rali & Trilha (Glades)
    { id: 'r31', name: 'Rali Trilha dos Glades', cat: 'Rali & Trilha', laps: 1, color: 0x4ade80, hex: '#4ade80', rewards: [44,28,17,10], pts: [[-660,0],[-860,0],[-860,-360],[-860,0],[-1020,0]] },
    { id: 'r32', name: 'Sprint Estrada do Pântano', cat: 'Rali & Trilha', laps: 1, color: 0x34d399, hex: '#34d399', rewards: [42,26,16,9], pts: [[-1000,0],[-860,0],[-860,360]] },
    { id: 'r33', name: 'Rali Reserva Norte', cat: 'Rali & Trilha', laps: 1, color: 0xa3e635, hex: '#a3e635', rewards: [46,29,18,10], pts: [[-860,-380],[-860,0],[-660,0],[-660,300],[-540,300]] },
    { id: 'r34', name: 'Expedição Glades Sul', cat: 'Rali & Trilha', laps: 1, color: 0x2dd4bf, hex: '#2dd4bf', rewards: [45,28,17,10], pts: [[-860,380],[-860,0],[-660,0],[-660,-300],[-540,-300]] },
    { id: 'r35', name: 'Rali Costa Oeste', cat: 'Rali & Trilha', laps: 1, color: 0xfbbf24, hex: '#fbbf24', rewards: [48,30,18,11], pts: [[-660,-450],[-660,0],[-860,0],[-860,380]] },
    { id: 'r36', name: 'Desafio Trilha & Cidade', cat: 'Rali & Trilha', laps: 1, color: 0xfb923c, hex: '#fb923c', rewards: [50,32,19,11], pts: [[-980,0],[-660,0],[-420,0],[-420,-300],[-300,-300]] },

    // 36-40: Desafio de Velocidade
    { id: 'r37', name: 'Velocidade Máxima Collins', cat: 'Desafio de Velocidade', laps: 1, color: 0xef4444, hex: '#ef4444', rewards: [42,26,16,9], pts: [[60,-560],[60,-150],[60,150],[60,560]] },
    { id: 'r38', name: 'Velocidade Máxima Bulevar', cat: 'Desafio de Velocidade', laps: 1, color: 0xf43f5e, hex: '#f43f5e', rewards: [42,26,16,9], pts: [[-300,560],[-300,150],[-300,-150],[-300,-560]] },
    { id: 'r39', name: 'Chicane das Palmeiras', cat: 'Desafio de Velocidade', laps: 1, color: 0x06b6d4, hex: '#06b6d4', rewards: [46,29,18,10], pts: [[300,-480],[300,-450],[180,-450],[180,-300],[60,-300],[60,0],[180,0],[180,300],[300,300]] },
    { id: 'r40', name: 'Corredor Turbo Centro', cat: 'Desafio de Velocidade', laps: 1, color: 0xff9f1c, hex: '#ff9f1c', rewards: [48,30,18,10], pts: [[-660,-480],[-660,-450],[-540,-450],[-540,-150],[-420,-150],[-420,150],[-300,150],[-300,540]] },
    { id: 'r41', name: 'Flecha do Entardecer', cat: 'Desafio de Velocidade', laps: 1, color: 0xf59e0b, hex: '#f59e0b', rewards: [44,28,17,10], pts: [[-540,560],[-540,0],[-420,0],[-420,-450],[-300,-450]] },

    // 41-45: Circuito da Marina
    { id: 'r42', name: 'Circuito Marina Norte', cat: 'Circuito da Marina', laps: 2, color: 0x0ea5e9, hex: '#0ea5e9', rewards: [48,30,18,10], pts: [[60,-180],[60,-450],[180,-450],[180,-150],[60,-150],[60,-180]] },
    { id: 'r43', name: 'Circuito Marina Sul', cat: 'Circuito da Marina', laps: 2, color: 0x38bdf8, hex: '#38bdf8', rewards: [48,30,18,10], pts: [[60,180],[60,450],[180,450],[180,150],[60,150],[60,180]] },
    { id: 'r44', name: 'Baía dos Iates', cat: 'Circuito da Marina', laps: 1, color: 0x2dd4bf, hex: '#2dd4bf', rewards: [46,29,18,10], pts: [[-300,-330],[-300,0],[-300,300],[-420,300],[-420,0],[-420,-300]] },
    { id: 'r45', name: 'Volta da Costa Dourada', cat: 'Circuito da Marina', laps: 1, color: 0x60a5fa, hex: '#60a5fa', rewards: [48,30,18,10], pts: [[60,60],[60,-300],[300,-300],[300,300],[60,300],[60,60]] },
    { id: 'r46', name: 'Sprint do Cais Solara', cat: 'Circuito da Marina', laps: 1, color: 0x00b4d8, hex: '#00b4d8', rewards: [44,28,17,10], pts: [[-300,-90],[-300,150],[-300,450],[60,450],[60,300]] },

    // 46-50: Endurance Ultra (Volta Panorâmica Ultra Longa — 2 voltas, >= 6,0 km)
    { id: 'tour', name: 'Grande Tour Solara', cat: 'Endurance Ultra', laps: 2, color: 0xff9f1c, hex: '#ff9f1c', rewards: [105,68,44,26], pts: [[240,450],[60,450],[-300,450],[-300,-450],[60,-450],[300,-450],[300,450],[240,450]] },
    { id: 'r47', name: 'Maratona Solara Bay', cat: 'Endurance Ultra', laps: 2, color: 0xff595e, hex: '#ff595e', rewards: [115,75,48,28], pts: [[300,0],[300,-450],[-300,-450],[-540,-450],[-540,450],[-300,450],[300,450],[300,0]] },
    { id: 'r48', name: 'Tour Ilha & Metrópole', cat: 'Endurance Ultra', laps: 2, color: 0x10b981, hex: '#10b981', rewards: [105,68,44,26], pts: [[-420,-150],[-420,-450],[60,-450],[180,-450],[180,450],[-420,450],[-420,-150]] },
    { id: 'r49', name: 'Grande Circuito Tropical', cat: 'Endurance Ultra', laps: 2, color: 0xffb703, hex: '#ffb703', rewards: [118,78,50,30], pts: [[180,-240],[180,-450],[-300,-450],[-660,-450],[-660,450],[-300,450],[180,450],[180,-240]] },
    { id: 'r50', name: 'Copa Festival Solara', cat: 'Endurance Ultra', laps: 2, color: 0xf97316, hex: '#f97316', rewards: [125,82,54,32], pts: [[300,-30],[300,450],[60,450],[-300,450],[-300,0],[-540,0],[-540,-450],[60,-450],[300,-450],[300,-30]] },

    // 51-100: Expansão t520 (+50 novas corridas pela cidade)
    { id: 'r51', name: 'Sprint Mirante da Praia', cat: 'Sprint na Orla', laps: 1, color: 0xffb703, hex: '#ffb703', rewards: [36,22,14,8], pts: [[300,600],[300,300],[300,0],[300,-300]] },
    { id: 'r52', name: 'Reta das Ondas Claras', cat: 'Sprint na Orla', laps: 1, color: 0x00e5a0, hex: '#00e5a0', rewards: [38,24,15,9], pts: [[300,-600],[300,-300],[180,-300],[180,150],[300,150]] },
    { id: 'r53', name: 'Corrida Calçadão Sul', cat: 'Sprint na Orla', laps: 1, color: 0xfb8500, hex: '#fb8500', rewards: [38,24,15,9], pts: [[180,600],[180,300],[300,300],[300,-150],[180,-150]] },
    { id: 'r54', name: 'Disparo Sol Poente', cat: 'Sprint na Orla', laps: 1, color: 0x00b4d8, hex: '#00b4d8', rewards: [40,25,16,10], pts: [[60,-600],[60,-150],[180,-150],[180,300],[300,300]] },
    { id: 'r55', name: 'Sprint Barra Dourada', cat: 'Sprint na Orla', laps: 1, color: 0xff595e, hex: '#ff595e', rewards: [38,24,15,9], pts: [[300,-120],[300,150],[180,150],[180,450],[60,450]] },
    { id: 'r56', name: 'Avenida dos Coqueiros', cat: 'Sprint na Orla', laps: 1, color: 0x06d6a0, hex: '#06d6a0', rewards: [40,25,16,10], pts: [[180,-600],[180,-150],[300,-150],[300,300],[180,300]] },
    { id: 'r57', name: 'Sprint Brisa Tropical', cat: 'Sprint na Orla', laps: 1, color: 0xff9f1c, hex: '#ff9f1c', rewards: [38,24,15,9], pts: [[60,600],[60,150],[180,150],[180,-300],[60,-300]] },
    { id: 'r58', name: 'Corrida Farol do Norte', cat: 'Sprint na Orla', laps: 1, color: 0x38bdf8, hex: '#38bdf8', rewards: [40,25,16,10], pts: [[300,-420],[300,-150],[60,-150],[60,300],[180,300]] },
    { id: 'r59', name: 'Circuito Praça do Sol', cat: 'Circuito de Rua', laps: 2, color: 0x10b981, hex: '#10b981', rewards: [48,30,18,10], pts: [[180,-360],[180,-600],[60,-600],[60,-300],[180,-300],[180,-360]] },
    { id: 'r60', name: 'Anel do Calçadão', cat: 'Circuito de Rua', laps: 2, color: 0xf59e0b, hex: '#f59e0b', rewards: [48,30,18,10], pts: [[300,270],[300,300],[60,300],[60,-150],[300,-150],[300,270]] },
    { id: 'r61', name: 'Circuito Coqueiral Sul', cat: 'Circuito de Rua', laps: 2, color: 0xec4899, hex: '#ec4899', rewards: [48,30,18,10], pts: [[180,360],[180,600],[60,600],[60,300],[180,300],[180,360]] },
    { id: 'r62', name: 'Volta de Collins Central', cat: 'Circuito de Rua', laps: 2, color: 0x3b82f6, hex: '#3b82f6', rewards: [50,32,19,11], pts: [[60,-90],[60,-300],[300,-300],[300,150],[60,150],[60,-90]] },
    { id: 'r63', name: 'Circuito Costa Clara', cat: 'Circuito de Rua', laps: 2, color: 0x14b8a6, hex: '#14b8a6', rewards: [46,28,17,10], pts: [[300,360],[300,600],[180,600],[180,300],[300,300],[300,360]] },
    { id: 'r64', name: 'Anel da Brisa Norte', cat: 'Circuito de Rua', laps: 2, color: 0xa855f7, hex: '#a855f7', rewards: [48,30,18,10], pts: [[300,-510],[300,-600],[180,-600],[180,-300],[300,-300],[300,-510]] },
    { id: 'r65', name: 'Circuito Avenida Mar', cat: 'Circuito de Rua', laps: 2, color: 0xfb7185, hex: '#fb7185', rewards: [50,32,19,11], pts: [[180,-180],[180,0],[300,0],[300,-450],[180,-450],[180,-180]] },
    { id: 'r66', name: 'Volta Ilha Dourada', cat: 'Circuito de Rua', laps: 1, color: 0x22c55e, hex: '#22c55e', rewards: [54,35,21,12], pts: [[180,240],[180,600],[300,600],[300,-600],[60,-600],[60,300],[180,300],[180,240]] },
    { id: 'r67', name: 'Circuito Torre Central', cat: 'Circuito Urbano', laps: 2, color: 0xef4444, hex: '#ef4444', rewards: [48,30,18,10], pts: [[-420,-360],[-420,-600],[-660,-600],[-660,-300],[-420,-300],[-420,-360]] },
    { id: 'r68', name: 'Anel Metrópole Sul', cat: 'Circuito Urbano', laps: 2, color: 0x0ea5e9, hex: '#0ea5e9', rewards: [48,30,18,10], pts: [[-300,210],[-300,450],[-540,450],[-540,150],[-300,150],[-300,210]] },
    { id: 'r69', name: 'Circuito Bulevar Oeste', cat: 'Circuito Urbano', laps: 2, color: 0xf97316, hex: '#f97316', rewards: [50,32,19,11], pts: [[-540,360],[-540,600],[-300,600],[-300,300],[-540,300],[-540,360]] },
    { id: 'r70', name: 'Volta das Galerias', cat: 'Circuito Urbano', laps: 2, color: 0x8b5cf6, hex: '#8b5cf6', rewards: [48,30,18,10], pts: [[-660,-90],[-660,-300],[-420,-300],[-420,150],[-660,150],[-660,-90]] },
    { id: 'r71', name: 'Circuito Centro Leste', cat: 'Circuito Urbano', laps: 2, color: 0x06b6d4, hex: '#06b6d4', rewards: [48,30,18,10], pts: [[-300,-240],[-300,-450],[-420,-450],[-420,0],[-300,0],[-300,-240]] },
    { id: 'r72', name: 'Anel das Torres Altas', cat: 'Circuito Urbano', laps: 2, color: 0xeab308, hex: '#eab308', rewards: [50,32,19,11], pts: [[-540,-390],[-540,-600],[-300,-600],[-300,-150],[-540,-150],[-540,-390]] },
    { id: 'r73', name: 'Sprint Quadra Financeira', cat: 'Circuito Urbano', laps: 1, color: 0x10b981, hex: '#10b981', rewards: [44,28,17,10], pts: [[-660,540],[-660,150],[-540,150],[-540,-150],[-420,-150],[-420,-450]] },
    { id: 'r74', name: 'Circuito Avenida 5', cat: 'Circuito Urbano', laps: 2, color: 0xf43f5e, hex: '#f43f5e', rewards: [48,30,18,10], pts: [[-660,-360],[-660,-600],[-540,-600],[-540,-150],[-660,-150],[-660,-360]] },
    { id: 'r75', name: 'Sprint Ponte da Alvorada', cat: 'Circuito das Pontes', laps: 1, color: 0x38bdf8, hex: '#38bdf8', rewards: [48,30,18,10], pts: [[180,-450],[60,-450],[-300,-450],[-420,-450],[-420,0]] },
    { id: 'r76', name: 'Travessia Sol & Baía', cat: 'Circuito das Pontes', laps: 1, color: 0xfb923c, hex: '#fb923c', rewards: [50,32,19,11], pts: [[180,450],[60,450],[-300,450],[-420,450],[-420,-150]] },
    { id: 'r77', name: 'Ponte Sul Express', cat: 'Circuito das Pontes', laps: 1, color: 0x06b6d4, hex: '#06b6d4', rewards: [48,30,18,10], pts: [[-660,450],[-300,450],[60,450],[180,450],[180,0]] },
    { id: 'r78', name: 'Ponte Norte Turbo', cat: 'Circuito das Pontes', laps: 1, color: 0xfacc15, hex: '#facc15', rewards: [48,30,18,10], pts: [[-600,-450],[-300,-450],[60,-450],[300,-450],[300,-150]] },
    { id: 'r79', name: 'Circuito Baía Espelhada', cat: 'Circuito das Pontes', laps: 1, color: 0x60a5fa, hex: '#60a5fa', rewards: [56,36,22,13], pts: [[-200,-450],[60,-450],[60,450],[-300,450],[-300,-450],[-200,-450]] },
    { id: 'r80', name: 'Travessia Costa a Costa', cat: 'Circuito das Pontes', laps: 1, color: 0xa855f7, hex: '#a855f7', rewards: [54,35,21,12], pts: [[300,450],[60,450],[-300,450],[-660,450],[-660,0]] },
    { id: 'r81', name: 'Rali Pântano Norte', cat: 'Rali & Trilha', laps: 1, color: 0x4ade80, hex: '#4ade80', rewards: [44,28,17,10], pts: [[-860,-180],[-860,0],[-1040,0]] },
    { id: 'r82', name: 'Rali Pântano Sul', cat: 'Rali & Trilha', laps: 1, color: 0x34d399, hex: '#34d399', rewards: [44,28,17,10], pts: [[-860,180],[-860,0],[-660,0],[-660,450]] },
    { id: 'r83', name: 'Sprint Fronteira Verde', cat: 'Rali & Trilha', laps: 1, color: 0xa3e635, hex: '#a3e635', rewards: [46,29,18,10], pts: [[-1040,0],[-860,0],[-660,0],[-660,-450]] },
    { id: 'r84', name: 'Trilha do Horizonte', cat: 'Rali & Trilha', laps: 1, color: 0x2dd4bf, hex: '#2dd4bf', rewards: [46,29,18,10], pts: [[-860,-320],[-860,320]] },
    { id: 'r85', name: 'Rali Glades Express', cat: 'Rali & Trilha', laps: 1, color: 0xfbbf24, hex: '#fbbf24', rewards: [48,30,18,11], pts: [[-860,320],[-860,0],[-660,0],[-420,0],[-420,300]] },
    { id: 'r86', name: 'Expedição Oeste Total', cat: 'Rali & Trilha', laps: 1, color: 0xfb923c, hex: '#fb923c', rewards: [50,32,19,11], pts: [[-740,0],[-860,0],[-860,-360],[-860,0],[-660,0],[-660,300]] },
    { id: 'r87', name: 'Reta Supersônica Av. 4', cat: 'Desafio de Velocidade', laps: 1, color: 0xef4444, hex: '#ef4444', rewards: [42,26,16,9], pts: [[-420,-580],[-420,-150],[-420,150],[-420,580]] },
    { id: 'r88', name: 'Reta Supersônica Oeste', cat: 'Desafio de Velocidade', laps: 1, color: 0xf43f5e, hex: '#f43f5e', rewards: [42,26,16,9], pts: [[-660,580],[-660,150],[-660,-150],[-660,-580]] },
    { id: 'r89', name: 'Slalom da Orla Sul', cat: 'Desafio de Velocidade', laps: 1, color: 0x06b6d4, hex: '#06b6d4', rewards: [48,30,18,10], pts: [[60,480],[60,300],[180,300],[180,0],[300,0],[300,-300],[180,-300],[180,-600]] },
    { id: 'r90', name: 'Zigue-Zague Metropolitano', cat: 'Desafio de Velocidade', laps: 1, color: 0xff9f1c, hex: '#ff9f1c', rewards: [48,30,18,10], pts: [[-300,-540],[-300,-300],[-420,-300],[-420,0],[-540,0],[-540,300],[-660,300]] },
    { id: 'r91', name: 'Disparo Relâmpago Av. 3', cat: 'Desafio de Velocidade', laps: 1, color: 0xf59e0b, hex: '#f59e0b', rewards: [44,28,17,10], pts: [[-540,-580],[-540,-150],[-540,150],[-540,580]] },
    { id: 'r92', name: 'Circuito Cais do Sol', cat: 'Circuito da Marina', laps: 2, color: 0x0ea5e9, hex: '#0ea5e9', rewards: [48,30,18,10], pts: [[60,-360],[60,-600],[180,-600],[180,-300],[60,-300],[60,-360]] },
    { id: 'r93', name: 'Circuito Enseada Azul', cat: 'Circuito da Marina', laps: 2, color: 0x38bdf8, hex: '#38bdf8', rewards: [48,30,18,10], pts: [[60,240],[60,600],[180,600],[180,150],[60,150],[60,240]] },
    { id: 'r94', name: 'Volta do Píer Central', cat: 'Circuito da Marina', laps: 2, color: 0x2dd4bf, hex: '#2dd4bf', rewards: [48,30,18,10], pts: [[-300,-120],[-300,150],[-420,150],[-420,-300],[-300,-300],[-300,-120]] },
    { id: 'r95', name: 'Sprint Porto das Águias', cat: 'Circuito da Marina', laps: 1, color: 0x60a5fa, hex: '#60a5fa', rewards: [46,29,18,10], pts: [[60,-420],[60,0],[60,450],[180,450],[180,150]] },
    { id: 'r96', name: 'Grande Maratona das Pontes', cat: 'Endurance Ultra', laps: 2, color: 0xff9f1c, hex: '#ff9f1c', rewards: [110,72,46,26], pts: [[120,-450],[-300,-450],[-300,450],[300,450],[300,-450],[120,-450]] },
    { id: 'r97', name: 'Ultra Volta Solara Total', cat: 'Endurance Ultra', laps: 2, color: 0xff595e, hex: '#ff595e', rewards: [125,82,54,32], pts: [[300,120],[300,600],[60,600],[60,450],[-660,450],[-660,-450],[60,-450],[60,-600],[300,-600],[300,120]] },
    { id: 'r98', name: 'Endurance Ilha & Centro', cat: 'Endurance Ultra', laps: 2, color: 0x10b981, hex: '#10b981', rewards: [115,75,48,28], pts: [[-540,-30],[-540,-450],[300,-450],[300,450],[-540,450],[-540,-30]] },
    { id: 'r99', name: 'Copa Diamante da Baía', cat: 'Endurance Ultra', laps: 2, color: 0xffb703, hex: '#ffb703', rewards: [118,78,50,30], pts: [[-180,450],[180,450],[180,-450],[-420,-450],[-420,450],[-180,450]] },
    { id: 'r100', name: 'Grande Final Festival 100', cat: 'Endurance Ultra', laps: 2, color: 0xf97316, hex: '#f97316', rewards: [140,92,60,36], pts: [[300,-180],[300,-450],[-660,-450],[-660,450],[300,450],[300,-180]] },
  ],
};
const T = FESTIVAL;
const VALID_IDS = new Set(T.races.map(r => r.id));

// t514: Dificuldades e Categorias de Distância
export const DIFFICULTIES = {
  facil:   { id: 'facil',   label: 'Fácil',   speedMult: 0.78, rubberMin: 0.75, rubberMax: 1.02, coinMult: 1.00, color: '#4ade80' },
  media:   { id: 'media',   label: 'Média',   speedMult: 1.00, rubberMin: 0.86, rubberMax: 1.14, coinMult: 1.35, color: '#ffb703' },
  dificil: { id: 'dificil', label: 'Difícil', speedMult: 1.22, rubberMin: 0.95, rubberMax: 1.26, coinMult: 1.80, color: '#ff4d6d' },
};
export const DIFF_ORDER = ['facil', 'media', 'dificil'];

export const DIST_TIERS = {
  curta: { id: 'curta', label: 'Curta',       color: '#38bdf8' },
  media: { id: 'media', label: 'Média',       color: '#4ade80' },
  longa: { id: 'longa', label: 'Longa',       color: '#ffb703' },
  ultra: { id: 'ultra', label: 'Ultra Longa', color: '#ff4d6d' },
};
export const DIST_ORDER = ['curta', 'media', 'longa', 'ultra'];

function classifyDist(km) {
  if (km < 1.2) return 'curta';
  if (km < 2.5) return 'media';
  if (km < 5.0) return 'longa';
  return 'ultra';
}

function fmtKm(km) {
  return km.toFixed(2).replace('.', ',') + ' km';
}

// Expande voltas (laps > 1) em pontos contínuos para checkpoints e rivais
function expandPts(basePts, laps) {
  if (!laps || laps <= 1) return basePts;
  const out = basePts.slice();
  for (let l = 1; l < laps; l++) {
    for (let i = 1; i < basePts.length; i++) out.push(basePts[i]);
  }
  return out;
}

export const RACES = T.races.map(r => {
  const fullPts = expandPts(r.pts, r.laps || 1);
  const segs = [];
  let total = 0;
  for (let i = 0; i < fullPts.length - 1; i++) {
    const [x0, z0] = fullPts[i], [x1, z1] = fullPts[i + 1];
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz) || 1;
    segs.push({ x0, z0, x1, z1, dx, dz, len, h: Math.atan2(dx, dz), s0: total, s1: total + len });
    total += len;
  }
  const km = Math.round((total / 1000) * 100) / 100;
  const distTier = classifyDist(km);
  const tierMeta = DIST_TIERS[distTier];
  // t514u: posiciona checkpoints de curva ~14-22 m ANTES do vértice (na reta de aproximação)
  const cpPts = [];
  for (let i = 0; i < fullPts.length; i++) {
    const [vx, vz] = fullPts[i];
    if (i === 0) {
      cpPts.push({ x: vx, z: vz, isTurn: false, pullBack: 0, vertexX: vx, vertexZ: vz, h: segs[0].h });
    } else if (i === fullPts.length - 1) {
      const ls = segs[segs.length - 1];
      cpPts.push({ x: vx, z: vz, isTurn: false, pullBack: 0, vertexX: vx, vertexZ: vz, h: ls.h });
    } else {
      const inS = segs[i - 1], outS = segs[i];
      const ix = inS.dx / inS.len, iz = inS.dz / inS.len;
      const ox = outS.dx / outS.len, oz = outS.dz / outS.len;
      const dot = Math.max(-1, Math.min(1, ix * ox + iz * oz));
      const ang = Math.acos(dot);
      const isTurn = ang >= 0.436;
      const pullBack = isTurn ? (inS.len >= 42 ? 18 : Math.max(0, Math.min(18, Math.round(inS.len - 22)))) : 0;
      cpPts.push({
        x: vx - ix * pullBack,
        z: vz - iz * pullBack,
        isTurn,
        pullBack,
        vertexX: vx,
        vertexZ: vz,
        h: inS.h,
      });
    }
  }
  return Object.assign({}, r, {
    basePts: r.pts,
    pts: fullPts,
    cpPts,
    segs,
    totalLen: total,
    km,
    distTier,
    distLabel: tierMeta.label,
    distColor: tierMeta.color,
    lapLen: total / (r.laps || 1),
    startX: fullPts[0][0],
    startZ: fullPts[0][1],
    startH: segs[0].h,
  });
});

export function sampleRacePath(race, dist, out) {
  const d = Math.max(0, Math.min(race.totalLen, dist));
  const segs = race.segs;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (d <= s.s1 || i === segs.length - 1) {
      const u = Math.max(0, Math.min(1, (d - s.s0) / s.len));
      out.x = s.x0 + s.dx * u;
      out.z = s.z0 + s.dz * u;
      out.h = s.h;
      out.seg = i;
      out.u = u;
      const gy = groundY(out.x, out.z);
      out.y = gy > 0 ? gy : 0;
      return out;
    }
  }
  return out;
}

function el(tag, txt) {
  const e = document.createElement(tag);
  if (txt != null) e.textContent = txt;
  return e;
}

function mergeBoxes(list) {
  const n = list.length;
  const pos = new Float32Array(n * 24 * 3);
  const nor = new Float32Array(n * 24 * 3);
  const col = new Float32Array(n * 24 * 3);
  const idx = new Uint32Array(n * 36);
  const tmp = new THREE.BoxGeometry(1, 1, 1);
  const bp = tmp.attributes.position.array;
  const bn = tmp.attributes.normal.array;
  const bi = tmp.index.array;
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const [w, h, d, x, y, z, hex] = list[i];
    c.setHex(hex);
    const vOff = i * 24;
    for (let k = 0; k < 24; k++) {
      const p3 = (vOff + k) * 3;
      const k3 = k * 3;
      pos[p3]     = bp[k3]     * w + x;
      pos[p3 + 1] = bp[k3 + 1] * h + y;
      pos[p3 + 2] = bp[k3 + 2] * d + z;
      nor[p3]     = bn[k3];
      nor[p3 + 1] = bn[k3 + 1];
      nor[p3 + 2] = bn[k3 + 2];
      col[p3]     = c.r;
      col[p3 + 1] = c.g;
      col[p3 + 2] = c.b;
    }
    const iOff = i * 36;
    for (let k = 0; k < 36; k++) idx[iOff + k] = bi[k] + vOff;
  }
  tmp.dispose();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  return geo;
}

function makePortalTex(title, sub, borderHex) {
  return canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = T.signBg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = borderHex;
    g.lineWidth = 8;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#ffffff';
    g.font = '900 34px system-ui,sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(title, w / 2, 46);
    g.fillStyle = borderHex;
    g.font = 'bold 20px system-ui,sans-serif';
    g.fillText(sub, w / 2, 88);
  });
}

// dir: 'right' (>>>), 'left' (<<<), 'uturn' (retorno 180°)
function makeChevronTex(dir) {
  return canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#0b1324';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffbe0b';
    g.lineWidth = 9;
    g.strokeRect(5, 5, w - 10, h - 10);
    if (dir === 'uturn') {
      g.strokeStyle = '#ffbe0b';
      g.lineWidth = 16;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(164, 102);
      g.lineTo(164, 52);
      g.arc(128, 52, 36, 0, Math.PI, true);
      g.lineTo(92, 92);
      g.stroke();
      g.fillStyle = '#ffbe0b';
      g.beginPath();
      g.moveTo(68, 76); g.lineTo(116, 76); g.lineTo(92, 108);
      g.closePath();
      g.fill();
      return;
    }
    const dirRight = (dir === 'right' || dir === true);
    for (let k = 0; k < 3; k++) {
      const cx = 56 + k * 72;
      g.fillStyle = '#ffbe0b';
      g.beginPath();
      if (dirRight) {
        g.moveTo(cx - 24, 20);
        g.lineTo(cx + 22, h / 2);
        g.lineTo(cx - 24, h - 20);
        g.lineTo(cx - 2, h - 20);
        g.lineTo(cx + 42, h / 2);
        g.lineTo(cx - 2, 20);
      } else {
        g.moveTo(cx + 24, 20);
        g.lineTo(cx - 22, h / 2);
        g.lineTo(cx + 24, h - 20);
        g.lineTo(cx + 2, h - 20);
        g.lineTo(cx - 42, h / 2);
        g.lineTo(cx + 2, 20);
      }
      g.closePath();
      g.fill();
      // Filete branco sutil para máximo contraste dia/noite
      g.strokeStyle = 'rgba(255,255,255,0.65)';
      g.lineWidth = 2;
      g.stroke();
    }
  });
}

// t515: Textura holográfica amarela flutuante no alto (~20 m antes da curva)
function makeHoloArrowTex(dir) {
  return canvasTex(256, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    // Fundo translúcido estilo holograma + moldura dourada luminosa
    g.fillStyle = 'rgba(18, 22, 34, 0.46)';
    g.fillRect(6, 6, w - 12, h - 12);
    g.strokeStyle = 'rgba(255, 234, 0, 0.92)';
    g.lineWidth = 4;
    g.strokeRect(8, 8, w - 16, h - 16);
    // Scanlines horizontais estilo holograma
    g.fillStyle = 'rgba(255, 234, 0, 0.13)';
    for (let y = 12; y < h - 12; y += 6) g.fillRect(10, y, w - 20, 2);

    g.shadowColor = '#ffea00';
    g.shadowBlur = 12;
    g.fillStyle = '#ffea00';
    if (dir === 'uturn') {
      g.strokeStyle = '#ffea00';
      g.lineWidth = 13;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(156, 86);
      g.lineTo(156, 42);
      g.arc(128, 42, 28, 0, Math.PI, true);
      g.lineTo(100, 74);
      g.stroke();
      g.beginPath();
      g.moveTo(80, 62); g.lineTo(120, 62); g.lineTo(100, 90);
      g.closePath();
      g.fill();
    } else if (dir === 'right') {
      g.beginPath();
      g.moveTo(46, 38); g.lineTo(148, 38); g.lineTo(148, 16);
      g.lineTo(216, 52); g.lineTo(148, 88); g.lineTo(148, 66); g.lineTo(46, 66);
      g.closePath();
      g.fill();
    } else {
      g.beginPath();
      g.moveTo(210, 38); g.lineTo(108, 38); g.lineTo(108, 16);
      g.lineTo(40, 52); g.lineTo(108, 88); g.lineTo(108, 66); g.lineTo(210, 66);
      g.closePath();
      g.fill();
    }
    g.shadowBlur = 0;
    g.fillStyle = '#fff9c4';
    g.font = '900 18px system-ui,sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const lbl = dir === 'right' ? 'VIRE À DIREITA' : (dir === 'uturn' ? 'RETORNO 180°' : 'VIRE À ESQUERDA');
    g.fillText(lbl, w / 2, 106);
  });
}

function ptSegDist2D(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
  let t = ((px - ax) * dx + (pz - az) * dz) / l2;
  if (t < 0) t = 0; else if (t > 1) t = 1;
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

function minDistToSegs(x, z, segs) {
  let best = 1e9;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    const d = ptSegDist2D(x, z, s.x0, s.z0, s.x1, s.z1);
    if (d < best) best = d;
  }
  return best;
}

function loadRecords() {
  const out = {};
  try {
    const raw = localStorage.getItem(T.storageKey);
    if (!raw) return out;
    const obj = JSON.parse(raw);
    if (!obj || typeof obj !== 'object') return out;
    for (const k of Object.keys(obj)) {
      if (!VALID_IDS.has(k)) continue;
      const v = Number(obj[k]);
      if (isFinite(v) && v > 0 && v < 7200) out[k] = v;
    }
  } catch (e) { }
  return out;
}

function saveRecords(rec) {
  try { localStorage.setItem(T.storageKey, JSON.stringify(rec)); } catch (e) { }
}

function loadDifficulty() {
  try {
    const d = localStorage.getItem(T.storageKey + '-diff');
    if (d && DIFFICULTIES[d]) return d;
  } catch (e) { }
  return 'media';
}

function saveDifficulty(d) {
  try { localStorage.setItem(T.storageKey + '-diff', d); } catch (e) { }
}

// t520: Progressão persistente de medalhas (Ouro/Prata/Bronze) com proteção anti-adulteração
const PROG_KEY = T.storageKey + '-prog';
export const MEDAL_META = {
  1: { icon: '🥇', label: 'Ouro', color: '#ffd700', hex: 0xffd700, emissive: 0x6b4f00 },
  2: { icon: '🥈', label: 'Prata', color: '#d8e2ee', hex: 0xd8e2ee, emissive: 0x455164 },
  3: { icon: '🥉', label: 'Bronze', color: '#d97736', hex: 0xd97736, emissive: 0x5c2b0a },
  4: { icon: '🏁', label: 'Concluída', color: '#94a3b8', hex: 0x94a3b8, emissive: 0x1e293b },
};

function progSig(entries) {
  const keys = Object.keys(entries).sort();
  let h = 2166136261 >>> 0;
  const salt = T.storageKey + '|t520|medals|v1';
  for (let i = 0; i < salt.length; i++) { h ^= salt.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i], e = entries[k];
    const s = k + ':' + e.bestPos + ':' + e.bestTimeMs + ':' + e.wins + ':' + e.runs + ';';
    for (let j = 0; j < s.length; j++) { h ^= s.charCodeAt(j); h = Math.imul(h, 16777619) >>> 0; }
  }
  return h.toString(36);
}

function loadProgress() {
  const empty = { entries: {}, tamper: false };
  try {
    const raw = localStorage.getItem(PROG_KEY);
    if (!raw) return empty;
    const obj = JSON.parse(raw);
    if (!obj || typeof obj !== 'object' || !obj.entries || typeof obj.entries !== 'object') {
      return { entries: {}, tamper: true };
    }
    const clean = {};
    let dropped = false;
    const keys = Object.keys(obj.entries);
    if (keys.length > RACES.length) dropped = true;
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (!VALID_IDS.has(k)) { dropped = true; continue; }
      const v = obj.entries[k];
      if (!v || typeof v !== 'object') { dropped = true; continue; }
      const bestPos = v.bestPos;
      const bestTimeMs = v.bestTimeMs;
      const wins = v.wins;
      const runs = v.runs;
      if (
        !Number.isInteger(bestPos) || bestPos < 1 || bestPos > 4 ||
        !Number.isInteger(bestTimeMs) || bestTimeMs < 1000 || bestTimeMs > 7200000 ||
        !Number.isInteger(wins) || wins < 0 || wins > 99999 ||
        !Number.isInteger(runs) || runs < 1 || runs > 99999 ||
        wins > runs || (wins > 0 && bestPos !== 1)
      ) {
        dropped = true;
        continue;
      }
      clean[k] = { bestPos, bestTimeMs, wins, runs };
    }
    if (dropped || typeof obj.sig !== 'string' || obj.sig !== progSig(clean)) {
      return { entries: {}, tamper: true };
    }
    return { entries: clean, tamper: false };
  } catch (e) {
    return { entries: {}, tamper: true };
  }
}

function saveProgress(entries) {
  try {
    localStorage.setItem(PROG_KEY, JSON.stringify({ v: 1, entries, sig: progSig(entries) }));
  } catch (e) { }
}

function makeStarterFlagTex() {
  return canvasTex(128, 84, (ctx, w, h) => {
    const cols = 6, rows = 4, cw = w / cols, ch = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#0f172a';
        ctx.fillRect(c * cw, r * ch, cw, ch);
      }
    }
    ctx.strokeStyle = '#ffb703';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);
  });
}

function fmtTime(sec) {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const rem = s - m * 60;
  return m + ':' + (rem < 10 ? '0' : '') + rem.toFixed(1);
}

const MAX_PORTALS = 8;
const MAX_CONES = 160;
const MAX_ARROWS = 64;
const MAX_BLOCKERS = 28;
const ACCEPT_DIST = 10; // t578: raio menor — o convite só aparece bem perto do portal (~10 m, antes ~30 m; igual ao aviso t539), a pé ou de carro
const SIGN_W = 4.8;
const SIGN_H = 2.0;

// Candidatos relativos (fwd ao longo de I, lat ao longo de R = (-iz, ix), altura do centro da placa)
// Prioriza o centro da faixa logo à frente da curva e acima dos bloqueadores/cones, passando limpo pelo arco do portal.
const SIGN_CANDIDATES = [
  [ 9.6,  0.0, 3.2],
  [ 8.8,  0.0, 3.2],
  [10.4,  0.0, 3.4],
  [ 8.0,  0.0, 3.5],
  [ 9.6,  1.8, 3.4],
  [ 9.6, -1.8, 3.4],
  [ 9.0,  2.4, 3.8],
  [ 9.0, -2.4, 3.8],
  [ 7.5, -7.4, 3.6],
  [ 7.5,  7.4, 3.6],
  [ 6.0, -8.2, 4.0],
  [ 6.0,  8.2, 4.0],
  [ 7.0,  0.0, 4.2],
  [11.5,  0.0, 4.4],
  [ 6.0,  0.0, 4.8],
  [ 8.5,  0.0, 5.2],
];
const TURN_MIN_ANG = 0.436; // 25°

export class Corridas508 {
  constructor(G) {
    this.G = G;
    this.built = false;
    this.root = null;
    this.portalPool = [];
    this.arrowPool = [];
    this.blockerPool = [];
    this.blockerBoxes = [];
    this.rivals = [];
    this.eventCars = [];
    this.active = null;
    this.nearPortal = null;
    this._selectedRace = null;
    this.difficulty = loadDifficulty();
    this.records = loadRecords();
    const _pl = loadProgress();
    this.progress = _pl.entries;
    this.tamperDetected = _pl.tamper;
    this._dismissedPortalId = null;
    this._phoneHooked = false;
    this._phoneFilter = 'all';
    this.solaraStarter = null;
    this.solaraArmL = null;
    this.solaraArmR = null;
    this.lastResult = null;
    this.meshes = 0;
    this.activeCones = 0;
    this.activeArrows = 0;
    this.activeBlockers = 0;
    this._placedSigns = [];
    this.lastVoiceCue = null;
    this._holoState = { visible: false, dir: null, dist: null, x: 0, y: 0, z: 0 };
    this._cueTimer = null;
    this._portalTick = 0;
    this._hudTick = 0;
    this._pose = { x: 0, y: 0, z: 0, h: 0, seg: 0, u: 0 };
    this._pose2 = { x: 0, y: 0, z: 0, h: 0, seg: 0, u: 0 };
    this._mat4 = new THREE.Matrix4();
    this._pos3 = new THREE.Vector3();
    this._quat = new THREE.Quaternion();
    this._scl = new THREE.Vector3(1, 1, 1);
    this._lastPlaceTxt = '';
    this._lastCpTxt = '';
    this._lastTimeTxt = '';
    this._lastDistTxt = '';
  }

  build() {
    if (this.built) return;
    this.built = true;
    const G = this.G;
    const root = this.root = new THREE.Group();
    root.name = 'corridas508';
    G.scene.add(root);

    // 1. Pool leve de 8 portais 3D do Festival (os 8 mais próximos do jogador)
    const archGeo = mergeBoxes([
      [0.85, 8.2, 0.85, -7.2, 4.1, 0, 0x1b2434],
      [0.85, 8.2, 0.85,  7.2, 4.1, 0, 0x1b2434],
      [15.4, 1.35, 0.85, 0, 7.25, 0, 0x111a2a],
      [1.8, 0.5, 1.8, -7.2, 0.25, 0, 0x303c50],
      [1.8, 0.5, 1.8,  7.2, 0.25, 0, 0x303c50],
    ]);
    const archMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.35 });
    const flagGeo = new THREE.BoxGeometry(0.45, 2.2, 0.45);
    const pillarGeo = new THREE.CylinderGeometry(0.42, 0.72, 26, 8, 1, true);
    const signGeo = new THREE.PlaneGeometry(12.2, 2.0);
    const sharedSignTex = makePortalTex(T.brand, '100 CORRIDAS · ACEITE A 30 M', T.signBorder);
    const medalRingGeo = new THREE.TorusGeometry(1.15, 0.22, 8, 18);
    const medalDiscGeo = new THREE.CylinderGeometry(0.92, 0.92, 0.22, 16);
    medalDiscGeo.rotateX(Math.PI / 2);
    const signMat = new THREE.MeshBasicMaterial({ map: sharedSignTex, side: THREE.DoubleSide });

    for (let i = 0; i < MAX_PORTALS; i++) {
      const g = new THREE.Group();
      const arch = new THREE.Mesh(archGeo, archMat);
      g.add(arch);
      const colMat = new THREE.MeshBasicMaterial({ color: 0xffb703 });
      const bL = new THREE.Mesh(flagGeo, colMat); bL.position.set(-7.2, 5.2, 0.35);
      const bR = new THREE.Mesh(flagGeo, colMat); bR.position.set( 7.2, 5.2, 0.35);
      g.add(bL, bR);
      const signF = new THREE.Mesh(signGeo, signMat); signF.position.set(0, 7.25, 0.46);
      const signB = new THREE.Mesh(signGeo, signMat); signB.position.set(0, 7.25, -0.46); signB.rotation.y = Math.PI;
      g.add(signF, signB);
      const pMat = new THREE.MeshBasicMaterial({ color: 0xffb703, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false });
      const pillar = new THREE.Mesh(pillarGeo, pMat); pillar.position.set(0, 14, 0);
      g.add(pillar);
      // t520: Medalha 3D metálica flutuando no topo do portal (Ouro/Prata/Bronze)
      const medalMat = new THREE.MeshStandardMaterial({ color: 0xffd700, emissive: 0x6b4f00, roughness: 0.24, metalness: 0.85 });
      const medalGroup = new THREE.Group();
      const mRing = new THREE.Mesh(medalRingGeo, medalMat);
      const mDisc = new THREE.Mesh(medalDiscGeo, medalMat);
      medalGroup.add(mRing, mDisc);
      medalGroup.position.set(0, 9.45, 0);
      medalGroup.visible = false;
      g.add(medalGroup);
      g.visible = false;
      root.add(g);
      this.portalPool.push({ g, colMat, pMat, medalGroup, medalMat, raceId: null, medalPos: 0 });
      this.meshes += 8;
    }

    // 2. Checkpoints ativos (atual + próximo)
    const cpGroup = this.cpGroup = new THREE.Group();
    cpGroup.visible = false;
    const cpMat = this.cpMat = new THREE.MeshBasicMaterial({ color: 0xffb703, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
    const cpRing = this.cpRing = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.38, 8, 20, Math.PI), cpMat);
    cpRing.position.set(0, 0.3, 0);
    const cpBeamL = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 15, 8), cpMat); cpBeamL.position.set(-6.8, 7.5, 0);
    const cpBeamR = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 15, 8), cpMat); cpBeamR.position.set( 6.8, 7.5, 0);
    const cpFloor = new THREE.Mesh(new THREE.RingGeometry(4.8, 7.2, 20), cpMat); cpFloor.rotation.x = -Math.PI / 2; cpFloor.position.y = 0.14;
    cpGroup.add(cpRing, cpBeamL, cpBeamR, cpFloor);
    root.add(cpGroup);
    this.meshes += 4;

    const nextCpGroup = this.nextCpGroup = new THREE.Group();
    nextCpGroup.visible = false;
    const nextCpMat = this.nextCpMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false });
    const nextPillar = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 22, 8, 1, true), nextCpMat);
    nextPillar.position.y = 11;
    nextCpGroup.add(nextPillar);
    root.add(nextCpGroup);
    this.meshes += 1;

    // 3. Pool de Cones luminosos nas curvas (InstancedMesh = 1 único draw call!)
    const coneGeo = mergeBoxes([
      [0.64, 0.10, 0.64, 0, 0.05, 0, 0x1a1e24],
      [0.44, 0.28, 0.44, 0, 0.24, 0, 0xff5a00],
      [0.34, 0.16, 0.34, 0, 0.46, 0, 0xffffff],
      [0.22, 0.28, 0.22, 0, 0.68, 0, 0xff5a00],
    ]);
    const coneMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.coneInst = new THREE.InstancedMesh(coneGeo, coneMat, MAX_CONES);
    this.coneInst.count = 0;
    this.coneInst.visible = false;
    this.coneInst.frustumCulled = false;
    root.add(this.coneInst);
    this.meshes += 1;

    // 4. Pool de Flechas / Placas Chevron luminosas elevadas nas curvas (pórtico limpo sem obstrução)
    const arrGeo = new THREE.PlaneGeometry(SIGN_W, SIGN_H);
    const backGeo = new THREE.BoxGeometry(SIGN_W + 0.12, SIGN_H + 0.12, 0.08);
    const postGeo = new THREE.BoxGeometry(0.16, 1.0, 0.16);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
    const backMat = new THREE.MeshStandardMaterial({ color: 0x0b1324, roughness: 0.7 });
    this.arrMatR = new THREE.MeshBasicMaterial({ map: makeChevronTex('right'), side: THREE.DoubleSide });
    this.arrMatL = new THREE.MeshBasicMaterial({ map: makeChevronTex('left'), side: THREE.DoubleSide });
    this.arrMatU = new THREE.MeshBasicMaterial({ map: makeChevronTex('uturn'), side: THREE.DoubleSide });
    this.arrowPool = [];
    for (let i = 0; i < MAX_ARROWS; i++) {
      const g = new THREE.Group();
      const postL = new THREE.Mesh(postGeo, postMat); postL.position.set(-1.85, 1.5, -0.10);
      const postR = new THREE.Mesh(postGeo, postMat); postR.position.set( 1.85, 1.5, -0.10);
      const back = new THREE.Mesh(backGeo, backMat); back.position.set(0, 4.1, -0.02);
      const board = new THREE.Mesh(arrGeo, this.arrMatR); board.position.set(0, 4.1, 0.04);
      g.add(postL, postR, back, board);
      g.visible = false;
      root.add(g);
      this.arrowPool.push({ g, postL, postR, back, board, dir: 'right', boardY: 4.1 });
      this.meshes += 4;
    }

    // 4b. t515: Flecha amarela estilo holograma flutuando no alto (~20 m antes de virar)
    const holoGroup = this.holoGroup = new THREE.Group();
    holoGroup.visible = false;
    this.holoMatR = new THREE.MeshBasicMaterial({ map: makeHoloArrowTex('right'), transparent: true, opacity: 0.90, side: THREE.DoubleSide, depthWrite: false });
    this.holoMatL = new THREE.MeshBasicMaterial({ map: makeHoloArrowTex('left'), transparent: true, opacity: 0.90, side: THREE.DoubleSide, depthWrite: false });
    this.holoMatU = new THREE.MeshBasicMaterial({ map: makeHoloArrowTex('uturn'), transparent: true, opacity: 0.90, side: THREE.DoubleSide, depthWrite: false });
    this.holoBoard = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.5), this.holoMatR);
    this.holoGlowMat = new THREE.MeshBasicMaterial({ color: 0xffea00, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false });
    this.holoGlow = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 0.22), this.holoGlowMat);
    this.holoGlow.position.set(0, -1.42, 0);
    holoGroup.add(this.holoBoard, this.holoGlow);
    root.add(holoGroup);
    this.meshes += 2;

    // 5. Pool de Carros e Caminhões atravessados bloqueando saídas erradas nas curvas
    const truckGeo = mergeBoxes([
      [2.55, 2.35, 5.2, 0, 1.85, -1.1, 0xf1f5f9],
      [2.60, 0.35, 5.24, 0, 1.85, -1.1, 0xff5a00],
      [2.35, 1.75, 2.1, 0, 1.45, 2.55, 0xe63946],
      [2.10, 0.72, 0.15, 0, 1.82, 3.60, 0x1e293b],
      [2.65, 0.45, 7.6, 0, 0.55, 0.0, 0x1e293b],
    ]);
    const carBlockGeo = mergeBoxes([
      [2.05, 0.72, 4.4, 0, 0.62, 0, 0xffb703],
      [1.76, 0.56, 2.2, 0, 1.22, -0.15, 0x1e293b],
      [2.08, 0.20, 4.44, 0, 0.68, 0, 0x111827],
    ]);
    const blkMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3 });
    const beaconGeo = new THREE.BoxGeometry(1.15, 0.22, 0.28);
    this.beaconMatA = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
    this.beaconMatB = new THREE.MeshBasicMaterial({ color: 0xffcc00 });
    this.blockerPool = [];
    for (let i = 0; i < MAX_BLOCKERS; i++) {
      const isTruck = (i % 2 === 0);
      const g = new THREE.Group();
      const body = new THREE.Mesh(isTruck ? truckGeo : carBlockGeo, blkMat);
      const beacon = new THREE.Mesh(beaconGeo, i % 2 === 0 ? this.beaconMatA : this.beaconMatB);
      beacon.position.set(0, isTruck ? 2.48 : 1.58, isTruck ? 2.5 : -0.1);
      g.add(body, beacon);
      g.visible = false;
      root.add(g);
      this.blockerPool.push({ g, isTruck, len: isTruck ? 7.8 : 4.6, w: isTruck ? 2.7 : 2.15, topY: isTruck ? 3.05 : 1.65 });
      this.meshes += 2;
    }

    // 6. 3 carros rivais de IA (pool reutilizado em todas as 50 corridas)
    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x161a20, roughness: 0.85 });
    const wPos = [[-0.96, 0.36, 1.32], [0.96, 0.36, 1.32], [-0.96, 0.36, -1.32], [0.96, 0.36, -1.32]];
    for (let i = 0; i < 3; i++) {
      const col = T.rivalColors[i];
      const carGeo = mergeBoxes([
        [1.92, 0.62, 4.35, 0, 0.56, 0, col],
        [1.62, 0.50, 2.05, 0, 1.06, -0.18, 0x152236],
        [1.82, 0.14, 0.36, 0, 1.05, -2.02, 0x101824],
        [1.88, 0.16, 0.22, 0, 0.48,  2.14, 0xfff3c4],
        [1.88, 0.16, 0.20, 0, 0.54, -2.14, 0xff2840],
      ]);
      const g = new THREE.Group();
      const body = new THREE.Mesh(carGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.45 }));
      g.add(body);
      const wheels = [];
      for (let w = 0; w < 4; w++) {
        const wm = new THREE.Mesh(wheelGeo, wheelMat);
        wm.position.set(wPos[w][0], wPos[w][1], wPos[w][2]);
        g.add(wm);
        wheels.push(wm);
      }
      g.visible = false;
      root.add(g);
      this.rivals.push({
        name: T.rivalNames[i],
        group: g, wheels,
        s: 0, speed: 0, baseSpeed: 31 + i * 3.4,
        lane: (i - 1) * 3.1, phase: i * 1.9,
        finished: false, finishTime: 0, x: 0, y: 0, z: 0, h: 0,
      });
      this.meshes += 5;
    }

    // 7. Carros de evento do Festival dirigíveis (estacionados na área do portal principal na Orla)
    const evSpecs = [
      { type: 'rc_gt', x: 314, z: 380, h: -Math.PI * 0.5, tune: { paint: 0xffb703, accent: 0x111111, glow: 0x00f0ff, spoiler: 2, kit: true, rim: 0x111111, text: T.eventCarTexts[0], style: 0, num: 50, livery: 1 } },
      { type: 'rc_jdm', x: 314, z: 388, h: -Math.PI * 0.5, tune: { paint: 0x00c8ff, accent: 0xffffff, glow: 0xff3fa8, spoiler: 2, kit: true, rim: 0xffffff, text: T.eventCarTexts[1], style: 1, num: 10, livery: 2 } },
      { type: 'rc_hyper', x: 314, z: 396, h: -Math.PI * 0.5, tune: { paint: 0xff3b5c, accent: 0xffd23f, glow: 0xffd23f, spoiler: 2, kit: true, rim: 0x1a1a1a, text: T.eventCarTexts[2], style: 2, num: 1, livery: 0 } },
    ];
    if (G.vehicles && G.Q) {
      for (const ec of evSpecs) {
        try {
          const v = new Vehicle(ec.type, G.scene, G.Q, undefined, ec.tune);
          v.place(ec.x, ec.z, ec.h);
          v.parked = true;
          v.eventCar = true;
          v.nitro = 1;
          G.vehicles.push(v);
          this.eventCars.push(v);
        } catch (e) { }
      }
    }

    // 7b. t515u: Solara 3D dando o sinal de largada (3, 2, 1, JÁ!) com bandeira luminosa
    this._buildSolaraStarter(root);

    // 8. Marcadores das 100 corridas no mapa e minimapa com medalhas (Ouro/Prata/Bronze)
    this._mapFn = (g, X, Z) => {
      if (typeof X !== 'function' || typeof Z !== 'function') return;
      g.save();
      for (let i = 0; i < RACES.length; i++) {
        const r = RACES[i];
        const mx = X(r.startX), my = Z(r.startZ);
        const pr = this.progress[r.id];
        const bp = pr ? pr.bestPos : 0;
        if (bp >= 1 && bp <= 3) {
          const mm = MEDAL_META[bp];
          g.fillStyle = mm.color;
          g.beginPath();
          g.arc(mx, my, 5.2, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = '#0b1324';
          g.lineWidth = 1.4;
          g.stroke();
          g.fillStyle = '#0b1324';
          g.font = 'bold 7px system-ui,sans-serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(String(bp), mx, my + 0.5);
        } else {
          g.fillStyle = r.hex;
          g.beginPath();
          g.arc(mx, my, r.distTier === 'ultra' ? 4.4 : 3.3, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = '#ffffff';
          g.lineWidth = 1;
          g.stroke();
        }
      }
      g.restore();
    };
    HOOKS.map.push(this._mapFn);
    try { if (G.ui && typeof G.ui.refreshMap === 'function') G.ui.refreshMap(); } catch (e) { }

    this._buildUI();
    this._hookPhone();
    this._updatePortalPool(true);
  }

  _buildUI() {
    const hud = document.getElementById('hud') || document.body;

    // Cartão compacto pré-corrida (aparece a ~10 m de qualquer portal, a pé ou de carro; t578)
    // Contém: título + selo de distância, dificuldade (Fácil/Média/Difícil), filtro de distância (Curta/Média/Longa/Ultra Longa) e botão Aceitar corrida.
    const card = this.card = el('div');
    card.id = 'corr508Card';
    card.hidden = true;
    Object.assign(card.style, {
      position: 'absolute', zIndex: 43, left: '50%', transform: 'translateX(-50%)',
      bottom: 'calc(env(safe-area-inset-bottom,0px) + 122px)',
      display: 'none', flexDirection: 'column', alignItems: 'stretch', gap: '5px',
      padding: '8px 10px', borderRadius: '16px',
      background: 'rgba(10,18,34,.92)', border: '1.5px solid ' + T.signBorder,
      boxShadow: '0 6px 22px rgba(0,0,0,.55)', color: '#fff',
      font: '700 12px system-ui,sans-serif', pointerEvents: 'auto',
      width: 'min(92vw, 392px)', boxSizing: 'border-box',
    });
    card.addEventListener('pointerdown', e => e.stopPropagation());

    // Linha 1: nome da corrida + selo de distância e km
    const hdr = el('div');
    Object.assign(hdr.style, { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' });
    this.cardTitle = el('span', '');
    Object.assign(this.cardTitle.style, { font: '800 13px system-ui,sans-serif', color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' });
    this.cardBadge = el('span', '');
    this.cardBadge.id = 'corr508DistBadge';
    Object.assign(this.cardBadge.style, {
      flexShrink: '0', padding: '2px 7px', borderRadius: '999px',
      font: '800 11px system-ui,sans-serif', color: '#0b1324', background: '#ffb703', whiteSpace: 'nowrap',
    });
    this.cardMedal = el('span', '');
    this.cardMedal.id = 'corr508MedalBadge';
    Object.assign(this.cardMedal.style, {
      flexShrink: '0', padding: '2px 7px', borderRadius: '999px',
      font: '800 11px system-ui,sans-serif', color: '#e2e8f0',
      background: 'rgba(255,255,255,.12)', whiteSpace: 'nowrap', display: 'none',
    });
    const bCardClose = this.bCardClose = el('button', '✕');
    bCardClose.type = 'button';
    bCardClose.id = 'corr508Close';
    bCardClose.title = 'Fechar convite de corrida';
    bCardClose.setAttribute('aria-label', 'Fechar convite de corrida');
    Object.assign(bCardClose.style, {
      flexShrink: '0', width: '28px', height: '28px', borderRadius: '999px',
      border: '1px solid rgba(255,255,255,.28)', background: 'rgba(255,255,255,.14)',
      color: '#ffffff', font: '800 14px system-ui,sans-serif', cursor: 'pointer',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0',
      lineHeight: '1', marginLeft: '2px',
    });
    bCardClose.addEventListener('pointerdown', e => e.stopPropagation());
    bCardClose.addEventListener('click', (e) => { e.stopPropagation(); this.dismissCard(); });
    hdr.append(this.cardTitle, this.cardMedal, this.cardBadge, bCardClose);

    // Linha 2: Dificuldade (Fácil / Média / Difícil)
    const diffRow = el('div');
    Object.assign(diffRow.style, { display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'nowrap' });
    const diffLbl = el('span', 'Nível:');
    Object.assign(diffLbl.style, { font: '700 11px system-ui,sans-serif', color: '#94a3b8', marginRight: '2px', flexShrink: '0' });
    diffRow.appendChild(diffLbl);
    this.diffBtns = {};
    for (const id of DIFF_ORDER) {
      const d = DIFFICULTIES[id];
      const b = el('button', d.label);
      b.type = 'button';
      b.id = 'corr508Diff-' + id;
      Object.assign(b.style, {
        flex: '1', border: '1px solid rgba(255,255,255,.22)', borderRadius: '999px',
        padding: '4px 6px', font: '800 11px system-ui,sans-serif', cursor: 'pointer',
        background: 'rgba(255,255,255,.08)', color: '#e2e8f0', whiteSpace: 'nowrap',
      });
      b.addEventListener('click', () => this.setDifficulty(id));
      diffRow.appendChild(b);
      this.diffBtns[id] = b;
    }

    // Linha 3: Distância (Curta / Média / Longa / Ultra Longa)
    const tierRow = el('div');
    Object.assign(tierRow.style, { display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'nowrap' });
    const tierLbl = el('span', 'Dist.:');
    Object.assign(tierLbl.style, { font: '700 11px system-ui,sans-serif', color: '#94a3b8', marginRight: '2px', flexShrink: '0' });
    tierRow.appendChild(tierLbl);
    this.tierBtns = {};
    for (const id of DIST_ORDER) {
      const t = DIST_TIERS[id];
      const b = el('button', t.label);
      b.type = 'button';
      b.id = 'corr508Tier-' + id;
      Object.assign(b.style, {
        flex: '1', border: '1px solid rgba(255,255,255,.22)', borderRadius: '999px',
        padding: '4px 5px', font: '800 10.5px system-ui,sans-serif', cursor: 'pointer',
        background: 'rgba(255,255,255,.08)', color: '#e2e8f0', whiteSpace: 'nowrap',
      });
      b.addEventListener('click', () => this.selectDistTier(id));
      tierRow.appendChild(b);
      this.tierBtns[id] = b;
    }

    // Botão principal "🏁 Aceitar corrida" (mantém id #corr508Start para compatibilidade)
    const bStart = this.bStart = el('button', '🏁 Aceitar corrida');
    bStart.type = 'button';
    bStart.id = 'corr508Start';
    bStart.hidden = true;
    Object.assign(bStart.style, {
      border: '0', borderRadius: '999px', padding: '8px 14px',
      font: '800 13px system-ui,sans-serif', color: '#0b1324',
      background: T.signBorder, boxShadow: '0 3px 12px rgba(0,0,0,.35)',
      cursor: 'pointer', pointerEvents: 'auto', whiteSpace: 'nowrap',
      overflow: 'hidden', textOverflow: 'ellipsis', width: '100%',
    });
    bStart.addEventListener('pointerdown', e => e.stopPropagation());
    bStart.addEventListener('click', () => {
      const target = this._selectedRace || this.nearPortal;
      if (target) this.startRace(target.id);
    });

    card.append(hdr, diffRow, tierRow, bStart);
    hud.appendChild(card);

    // Barra HUD da corrida ativa (posicionada no topo sem cobrir o rosto, compacta h <= 30px)
    const bar = this.bar = el('div');
    bar.id = 'corr508Bar';
    bar.hidden = true;
    Object.assign(bar.style, {
      position: 'absolute', zIndex: 42, left: '50%', transform: 'translateX(-50%)',
      top: 'calc(env(safe-area-inset-top,0px) + 54px)',
      display: 'none', alignItems: 'center', gap: '7px', flexWrap: 'nowrap', justifyContent: 'center',
      padding: '3px 11px', borderRadius: '999px', background: 'rgba(8,14,26,.78)',
      border: '1px solid ' + T.signBorder, boxShadow: '0 3px 12px rgba(0,0,0,.4)',
      color: '#fff', font: '700 12px system-ui,sans-serif', pointerEvents: 'none',
      maxWidth: '94vw', whiteSpace: 'nowrap',
    });
    bar.addEventListener('pointerdown', e => e.stopPropagation());

    this.elPos = el('span', '1º / 4');
    Object.assign(this.elPos.style, { color: '#ffd166', fontWeight: '900' });
    this.elDiff = el('span', 'Média');
    this.elDiff.id = 'corr508BarDiff';
    Object.assign(this.elDiff.style, {
      padding: '0 5px', borderRadius: '999px', fontSize: '10.5px', fontWeight: '800',
      color: '#0b1324', background: '#ffb703', lineHeight: '16px',
    });
    this.elCp = el('span', 'Portal 1 / 6');
    this.elTime = el('span', '0:00.0');
    const dirWrap = el('span');
    Object.assign(dirWrap.style, { display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#8ef5ff' });
    this.elArrow = el('span', '▲');
    Object.assign(this.elArrow.style, { display: 'inline-block', fontSize: '14px', transition: 'transform 60ms linear' });
    this.elDist = el('span', '0 m');
    dirWrap.append(this.elArrow, this.elDist);

    this.bExit = el('button', '✕ Desistir da corrida');
    this.bExit.type = 'button';
    this.bExit.id = 'corr508Exit';
    Object.assign(this.bExit.style, {
      border: '0', borderRadius: '999px', padding: '6px 13px',
      font: '800 13px system-ui,sans-serif', color: '#fff',
      background: 'rgba(220,48,62,.96)', cursor: 'pointer', whiteSpace: 'nowrap',
    });
    this.bExit.addEventListener('click', () => this.stopRace('cancel'));
    bar.append(this.elPos, this.elDiff, this.elCp, this.elTime, dirWrap);
    this.bExit.hidden = true; this.bExit.style.display = 'none'; this.bExit.tabIndex = -1; this.bExit.setAttribute('aria-hidden', 'true');
    hud.appendChild(this.bExit);
    hud.appendChild(bar);

    // t515: Legenda discreta da Solara falando a próxima curva da corrida (sem cobrir HUD nem botões)
    const cue = this.solaraCue = el('div', '');
    cue.id = 'corr508SolaraCue';
    cue.hidden = true;
    Object.assign(cue.style, {
      position: 'absolute', zIndex: 41, left: '50%', transform: 'translateX(-50%)',
      bottom: 'calc(env(safe-area-inset-bottom,0px) + 18px)',
      display: 'none', alignItems: 'center', gap: '6px',
      padding: '3px 11px', borderRadius: '999px',
      background: 'rgba(12, 18, 32, .84)', border: '1px solid rgba(255, 234, 0, .82)',
      boxShadow: '0 3px 12px rgba(0,0,0,.42)', color: '#fff9c4',
      font: '700 12px system-ui,sans-serif', pointerEvents: 'none',
      maxWidth: '90vw', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
    });
    hud.appendChild(cue);

    // Banner de pódio/chegada (parte inferior, sem cobrir o rosto)
    const fin = this.finCard = el('div');
    fin.id = 'corr508Finish';
    fin.hidden = true;
    Object.assign(fin.style, {
      position: 'absolute', zIndex: 44, left: '50%', transform: 'translateX(-50%)',
      bottom: 'calc(env(safe-area-inset-bottom,0px) + 22px)',
      display: 'none', flexDirection: 'column', alignItems: 'center', gap: '6px',
      padding: '12px 18px', borderRadius: '18px', background: 'rgba(10,18,32,.93)',
      border: '2px solid #ffd166', boxShadow: '0 6px 24px rgba(0,0,0,.55)',
      color: '#fff', font: '700 14px system-ui,sans-serif', pointerEvents: 'auto',
      maxWidth: '92vw', textAlign: 'center',
    });
    fin.addEventListener('pointerdown', e => e.stopPropagation());
    this.finTitle = el('div', '');
    Object.assign(this.finTitle.style, { font: '900 19px system-ui,sans-serif', color: '#ffd166' });
    this.finSub = el('div', '');
    Object.assign(this.finSub.style, { font: '600 13px system-ui,sans-serif', color: '#d8e6f5' });
    const finBtns = el('div');
    Object.assign(finBtns.style, { display: 'flex', gap: '8px', marginTop: '4px' });
    const bAgain = el('button', '↻ Correr de novo');
    bAgain.type = 'button'; bAgain.id = 'corr508Again';
    Object.assign(bAgain.style, {
      border: '0', borderRadius: '999px', padding: '7px 14px',
      font: '700 13px system-ui,sans-serif', color: '#101822', background: '#ffd166', cursor: 'pointer',
    });
    bAgain.addEventListener('click', () => {
      const id = this._lastRaceId;
      this.hideFinish();
      if (id) this.startRace(id);
    });
    const bClose = el('button', '✕ Fechar');
    bClose.type = 'button'; bClose.id = 'corr508CloseFin';
    Object.assign(bClose.style, {
      border: '0', borderRadius: '999px', padding: '7px 14px',
      font: '700 13px system-ui,sans-serif', color: '#fff', background: 'rgba(255,255,255,.16)', cursor: 'pointer',
    });
    bClose.addEventListener('click', () => this.hideFinish());
    finBtns.append(bAgain, bClose);
    fin.append(this.finTitle, this.finSub, finBtns);
    hud.appendChild(fin);

    // t515u: Contagem regressiva 3, 2, 1, JÁ! com a Solara na largada
    const cd = this.cdOverlay = el('div');
    cd.id = 'corr508Countdown';
    cd.hidden = true;
    Object.assign(cd.style, {
      position: 'absolute', zIndex: 47, left: '50%', top: '20%', transform: 'translate(-50%,-50%)',
      display: 'none', flexDirection: 'column', alignItems: 'center', gap: '3px',
      padding: '7px 22px', borderRadius: '18px',
      background: 'rgba(10,18,34,.84)', border: '2px solid ' + T.signBorder,
      boxShadow: '0 8px 28px rgba(0,0,0,.55)', pointerEvents: 'none',
      textAlign: 'center',
    });
    this.cdWho = el('div', '☀️ SOLARA · LARGADA');
    Object.assign(this.cdWho.style, {
      font: '800 11px system-ui,sans-serif', letterSpacing: '1.1px', color: '#ffd166',
    });
    this.cdNum = el('div', '3');
    Object.assign(this.cdNum.style, {
      font: '900 44px system-ui,sans-serif', lineHeight: '1', color: '#ffb703',
      textShadow: '0 4px 18px rgba(0,0,0,.5)',
    });
    cd.append(this.cdWho, this.cdNum);
    hud.appendChild(cd);

    this._syncCardUI();

    this._kd = (e) => {
      if (this.G.paused) return;
      const k = (e.key || '').toLowerCase();
      if (this.active && k === 'escape') {
        this.stopRace('cancel');
        e.preventDefault();
        e.stopPropagation();
      } else if (!this.finCard.hidden && k === 'escape') {
        this.hideFinish();
        e.preventDefault();
      }
    };
    addEventListener('keydown', this._kd, true);
  }

  setDifficulty(id) {
    if (!DIFFICULTIES[id]) return false;
    this.difficulty = id;
    saveDifficulty(id);
    this._syncCardUI();
    return true;
  }

  selectDistTier(tier) {
    if (!DIST_TIERS[tier]) return null;
    const p = this.G.player;
    const px = p ? p.x : 300, pz = p ? p.z : 380;
    const list = RACES.filter(r => r.distTier === tier).slice();
    if (!list.length) return null;
    list.sort((a, b) => Math.hypot(a.startX - px, a.startZ - pz) - Math.hypot(b.startX - px, b.startZ - pz));
    const cur = this._selectedRace;
    let pick = list[0];
    if (cur && cur.distTier === tier && list.length > 1) {
      const idx = list.findIndex(r => r.id === cur.id);
      pick = list[(idx + 1) % list.length];
    }
    this._selectedRace = pick;
    this._syncCardUI();
    return pick;
  }

  _syncCardUI() {
    if (!this.card) return;
    const diff = DIFFICULTIES[this.difficulty] || DIFFICULTIES.media;
    for (const id of DIFF_ORDER) {
      const b = this.diffBtns[id];
      if (!b) continue;
      const on = (id === diff.id);
      b.style.background = on ? DIFFICULTIES[id].color : 'rgba(255,255,255,.08)';
      b.style.color = on ? '#0b1324' : '#e2e8f0';
      b.style.borderColor = on ? DIFFICULTIES[id].color : 'rgba(255,255,255,.22)';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    const race = this._selectedRace || this.nearPortal;
    if (race) {
      const multTxt = diff.coinMult > 1 ? (' · ' + diff.coinMult.toFixed(2).replace(/\.00$/, '').replace('.', ',') + 'x') : '';
      this.cardTitle.textContent = '🏁 ' + race.name;
      const pr = this.progress[race.id];
      if (this.cardMedal) {
        if (pr && pr.bestPos >= 1 && pr.bestPos <= 3) {
          const mm = MEDAL_META[pr.bestPos];
          this.cardMedal.textContent = mm.icon + ' ' + mm.label;
          this.cardMedal.style.background = mm.color;
          this.cardMedal.style.color = '#0b1324';
          this.cardMedal.style.display = 'inline-block';
        } else {
          this.cardMedal.textContent = '';
          this.cardMedal.style.display = 'none';
        }
      }
      this.cardBadge.textContent = race.distLabel + ' · ' + fmtKm(race.km);
      this.cardBadge.style.background = race.distColor;
      for (const id of DIST_ORDER) {
        const b = this.tierBtns[id];
        if (!b) continue;
        const on = (id === race.distTier);
        b.style.background = on ? DIST_TIERS[id].color : 'rgba(255,255,255,.08)';
        b.style.color = on ? '#0b1324' : '#e2e8f0';
        b.style.borderColor = on ? DIST_TIERS[id].color : 'rgba(255,255,255,.22)';
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
      const label = '🏁 Aceitar corrida · ' + race.name + ' (' + diff.label + multTxt + ')'; // t578: sem [E] — a corrida só começa clicando no botão
      if (this.bStart.textContent !== label) this.bStart.textContent = label;
    }
    if (this.elDiff) {
      this.elDiff.textContent = diff.label;
      this.elDiff.style.background = diff.color;
    }
    // Em tela landscape baixa (celular deitado), aproxima o cartão da base para nunca tocar o topo
    const shortH = typeof innerHeight === 'number' && innerHeight <= 440;
    this.card.style.bottom = shortH
      ? 'calc(env(safe-area-inset-bottom,0px) + 56px)'
      : 'calc(env(safe-area-inset-bottom,0px) + 122px)';
  }

  hideFinish() {
    if (!this.finCard) return;
    this.finCard.hidden = true;
    this.finCard.style.display = 'none';
  }

  _updatePortalPool(force = false) {
    const p = this.G.player;
    const px = p ? p.x : 300, pz = p ? p.z : 380;
    const ranked = RACES.map(r => {
      const dx = r.startX - px, dz = r.startZ - pz;
      return { r, d2: dx * dx + dz * dz };
    });
    ranked.sort((a, b) => a.d2 - b.d2);
    for (let i = 0; i < this.portalPool.length; i++) {
      const slot = this.portalPool[i];
      const item = ranked[i];
      if (!item || this.active) {
        slot.g.visible = false;
        continue;
      }
      const r = item.r;
      const pr = this.progress[r.id];
      const bp = pr && pr.bestPos >= 1 && pr.bestPos <= 3 ? pr.bestPos : 0;
      if (force || slot.raceId !== r.id) {
        slot.raceId = r.id;
        const gy = Math.max(0, groundY(r.startX, r.startZ));
        slot.g.position.set(r.startX, gy, r.startZ);
        slot.g.rotation.y = r.startH;
        slot.colMat.color.setHex(r.color);
        slot.pMat.color.setHex(r.color);
      }
      if (force || slot.medalPos !== bp) {
        slot.medalPos = bp;
        if (slot.medalGroup) {
          if (bp >= 1 && bp <= 3) {
            const mm = MEDAL_META[bp];
            slot.medalMat.color.setHex(mm.hex);
            slot.medalMat.emissive.setHex(mm.emissive);
            slot.medalGroup.visible = true;
          } else {
            slot.medalGroup.visible = false;
          }
        }
      }
      slot.g.visible = true;
    }
  }

  dismissCard() {
    this._dismissedPortalId = this.nearPortal ? this.nearPortal.id : '__dismissed__';
    if (this.card) {
      this.card.hidden = true;
      this.card.style.display = 'none';
    }
    if (this.bStart) this.bStart.hidden = true;
    return true;
  }

  reloadProgress() {
    const _pl = loadProgress();
    this.progress = _pl.entries;
    this.tamperDetected = _pl.tamper;
    this._updatePortalPool(true);
    try { if (this.G.ui && typeof this.G.ui.refreshMap === 'function') this.G.ui.refreshMap(); } catch (e) { }
    return this.getProgressSummary();
  }

  recordProgress(raceId, place, timeSec) {
    if (!VALID_IDS.has(raceId)) return null;
    const pos = Math.max(1, Math.min(4, Math.round(Number(place) || 4)));
    const timeMs = Math.max(1000, Math.min(7200000, Math.round((Number(timeSec) || 1) * 1000)));
    const prev = this.progress[raceId];
    const prevPos = prev ? prev.bestPos : 5;
    const newPos = prev ? Math.min(prev.bestPos, pos) : pos;
    const newTimeMs = prev ? Math.min(prev.bestTimeMs, timeMs) : timeMs;
    const wins = (prev ? prev.wins : 0) + (pos === 1 ? 1 : 0);
    const runs = (prev ? prev.runs : 0) + 1;
    this.progress[raceId] = { bestPos: newPos, bestTimeMs: newTimeMs, wins, runs };
    saveProgress(this.progress);
    const improvedMedal = newPos < prevPos && newPos <= 3;
    const firstGold = newPos === 1 && prevPos > 1;
    this._updatePortalPool(true);
    try { if (this.G.ui && typeof this.G.ui.refreshMap === 'function') this.G.ui.refreshMap(); } catch (e) { }
    if (document.getElementById('corr520PhonePage')) this._renderPhoneProgress(this._phoneFilter);
    return { prevPos: prev ? prev.bestPos : null, newPos, improvedMedal, firstGold, isTimeRecord: !prev || timeMs < prev.bestTimeMs };
  }

  getProgressSummary() {
    let completed = 0, gold = 0, silver = 0, bronze = 0, totalWins = 0, totalRuns = 0;
    for (let i = 0; i < RACES.length; i++) {
      const e = this.progress[RACES[i].id];
      if (!e) continue;
      completed++;
      if (e.bestPos === 1) gold++;
      else if (e.bestPos === 2) silver++;
      else if (e.bestPos === 3) bronze++;
      totalWins += e.wins || 0;
      totalRuns += e.runs || 0;
    }
    const total = RACES.length;
    const remaining = Math.max(0, total - completed);
    const pct = total > 0 ? Math.round((completed / total) * 1000) / 10 : 0;
    return { total, completed, remaining, pct, gold, silver, bronze, totalWins, totalRuns };
  }

  _buildSolaraStarter(root) {
    const g = this.solaraStarter = new THREE.Group();
    g.name = 'solaraStarter520';
    const skin = new THREE.MeshStandardMaterial({ color: 0xe6b48a, roughness: 0.55 });
    const hair = new THREE.MeshStandardMaterial({ color: 0x241610, roughness: 0.65 });
    const jacket = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffb703, emissive: 0x5c3c00, roughness: 0.3, metalness: 0.6 });
    const pants = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    const shoe = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });

    for (const sx of [-0.13, 0.13]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.78, 8), pants);
      leg.position.set(sx, 0.48, 0);
      const snk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.26), shoe);
      snk.position.set(sx, 0.055, 0.04);
      g.add(leg, snk);
    }
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.56, 10), jacket);
    torso.position.set(0, 1.15, 0);
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.10, 0.24), goldMat);
    sash.position.set(0, 1.18, 0);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.06, 10), goldMat);
    belt.position.set(0, 0.88, 0);
    g.add(torso, sash, belt);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.10, 8), skin);
    neck.position.set(0, 1.48, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), skin);
    head.position.set(0, 1.62, 0);
    const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.156, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), hair);
    hairTop.position.set(0, 1.64, -0.01);
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.12), hair);
    hairBack.position.set(0, 1.48, -0.11);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 6, 16), goldMat);
    band.rotation.x = Math.PI / 2 - 0.15;
    band.position.set(0, 1.69, 0.01);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
    for (const ex of [-0.048, 0.048]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), eyeMat);
      eye.position.set(ex, 1.63, 0.132);
      g.add(eye);
    }
    g.add(neck, head, hairTop, hairBack, band);

    const armL = this.solaraArmL = new THREE.Group();
    armL.position.set(-0.24, 1.38, 0);
    const aLMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.52, 8), jacket);
    aLMesh.position.set(0, -0.24, 0);
    const hL = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), skin);
    hL.position.set(0, -0.52, 0);
    armL.add(aLMesh, hL);
    g.add(armL);

    const armR = this.solaraArmR = new THREE.Group();
    armR.position.set(0.24, 1.38, 0);
    const aRMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.52, 8), jacket);
    aRMesh.position.set(0, -0.24, 0);
    const hR = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), skin);
    hR.position.set(0, -0.52, 0);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.25, 6), goldMat);
    pole.position.set(0, -1.0, 0.08);
    const flagTex = makeStarterFlagTex();
    const flagMat = new THREE.MeshBasicMaterial({ map: flagTex, side: THREE.DoubleSide });
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.54), flagMat);
    flag.position.set(0.42, -1.36, 0.08);
    armR.add(aRMesh, hR, pole, flag);
    g.add(armR);

    g.scale.setScalar(1.22);
    g.visible = false;
    root.add(g);
    this.meshes += 16;
  }

  _hookPhone() {
    const ui = this.G.ui;
    if (!ui || ui._corr520Hooked) return;
    ui._corr520Hooked = true;
    this._phoneHooked = true;

    const origHome = ui.phoneHome.bind(ui);
    ui.phoneHome = () => {
      origHome();
      const apps = document.querySelector('#phBody .apps');
      if (!apps || apps.querySelector('[data-p="corridas520"]')) return;
      const btn = document.createElement('button');
      btn.className = 'app';
      btn.dataset.p = 'corridas520';
      const ic = document.createElement('i');
      ic.style.background = 'linear-gradient(135deg,#ffb703,#f97316)';
      ic.textContent = '🏆';
      btn.appendChild(ic);
      btn.appendChild(document.createTextNode('Progresso Corridas'));
      btn.onclick = () => ui.phonePage('corridas520');
      apps.appendChild(btn);
    };

    const origPage = ui.phonePage.bind(ui);
    ui.phonePage = (p) => {
      if (p === 'corridas520') {
        const back = document.getElementById('phBack');
        if (back) back.hidden = false;
        this._renderPhoneProgress(this._phoneFilter);
        return;
      }
      origPage(p);
    };
  }

  _renderPhoneProgress(filter = 'all') {
    this._phoneFilter = filter || 'all';
    const body = document.getElementById('phBody');
    if (!body) return;
    body.replaceChildren();

    const s = this.getProgressSummary();
    const wrap = el('div');
    wrap.id = 'corr520PhonePage';
    Object.assign(wrap.style, {
      display: 'flex', flexDirection: 'column', gap: '8px', color: '#f8fafc',
      font: '600 12px system-ui,sans-serif',
    });

    const title = el('h3', '🏆 Progresso Corridas (' + T.brand + ')');
    Object.assign(title.style, { margin: '0', fontSize: '14px', color: '#ffd166' });
    wrap.appendChild(title);

    const barBox = el('div');
    Object.assign(barBox.style, {
      background: 'rgba(255,255,255,.08)', borderRadius: '12px', padding: '8px 10px',
      border: '1px solid rgba(255,255,255,.14)',
    });
    const barHdr = el('div');
    Object.assign(barHdr.style, { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' });
    const barLbl = el('span', 'Progresso geral');
    const pctEl = el('strong', s.pct.toFixed(1).replace('.0', '') + '%');
    pctEl.id = 'corr520Pct';
    Object.assign(pctEl.style, { fontSize: '15px', color: '#00e5a0' });
    barHdr.append(barLbl, pctEl);

    const track = el('div');
    Object.assign(track.style, { width: '100%', height: '10px', borderRadius: '999px', background: 'rgba(255,255,255,.14)', overflow: 'hidden' });
    const fill = el('div');
    fill.id = 'corr520BarFill';
    Object.assign(fill.style, {
      width: Math.max(0, Math.min(100, s.pct)) + '%', height: '100%',
      background: 'linear-gradient(90deg,#ffb703,#00e5a0)', borderRadius: '999px',
    });
    track.appendChild(fill);
    barBox.append(barHdr, track);
    wrap.appendChild(barBox);

    const statGrid = el('div');
    Object.assign(statGrid.style, { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '5px' });
    const mkStat = (id, lbl, val, col) => {
      const c = el('div');
      Object.assign(c.style, {
        background: 'rgba(255,255,255,.07)', borderRadius: '10px', padding: '6px 4px',
        textAlign: 'center', border: '1px solid rgba(255,255,255,.12)',
      });
      const v = el('div', String(val));
      v.id = id;
      Object.assign(v.style, { font: '800 15px system-ui,sans-serif', color: col });
      const l = el('div', lbl);
      Object.assign(l.style, { font: '600 10px system-ui,sans-serif', color: '#cbd5e1', marginTop: '2px' });
      c.append(v, l);
      return c;
    };
    statGrid.append(
      mkStat('corr520Done', 'Concluídas', s.completed, '#00e5a0'),
      mkStat('corr520Left', 'Faltam', s.remaining, '#ffb703'),
      mkStat('corr520Total', 'Total', s.total, '#38bdf8'),
      mkStat('corr520PctCard', 'Concluído', Math.round(s.pct) + '%', '#f8fafc')
    );
    wrap.appendChild(statGrid);

    const medGrid = el('div');
    Object.assign(medGrid.style, { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '6px' });
    const mkMed = (id, icon, lbl, val, col) => {
      const c = el('div');
      Object.assign(c.style, {
        background: 'rgba(255,255,255,.07)', borderRadius: '10px', padding: '7px 5px',
        textAlign: 'center', border: '1px solid ' + col + '66',
      });
      const v = el('div', icon + ' ' + val);
      v.id = id;
      Object.assign(v.style, { font: '800 15px system-ui,sans-serif', color: col });
      const l = el('div', lbl);
      Object.assign(l.style, { font: '600 10px system-ui,sans-serif', color: '#e2e8f0', marginTop: '2px' });
      c.append(v, l);
      return c;
    };
    medGrid.append(
      mkMed('corr520Gold', '🥇', '1º Ouro', s.gold, '#ffd700'),
      mkMed('corr520Silver', '🥈', '2º Prata', s.silver, '#d8e2ee'),
      mkMed('corr520Bronze', '🥉', '3º Bronze', s.bronze, '#d97736')
    );
    wrap.appendChild(medGrid);

    const fRow = el('div');
    Object.assign(fRow.style, { display: 'flex', gap: '4px', flexWrap: 'wrap' });
    const filters = [
      ['all', 'Todas (' + s.total + ')'],
      ['done', 'Concluídas (' + s.completed + ')'],
      ['left', 'Faltam (' + s.remaining + ')'],
      ['gold', '🥇 Ouro (' + s.gold + ')'],
    ];
    for (const [fk, fl] of filters) {
      const b = el('button', fl);
      b.type = 'button';
      const on = this._phoneFilter === fk;
      Object.assign(b.style, {
        flex: '1', borderRadius: '999px', padding: '4px 6px', cursor: 'pointer',
        border: '1px solid ' + (on ? '#ffb703' : 'rgba(255,255,255,.2)'),
        background: on ? '#ffb703' : 'rgba(255,255,255,.08)',
        color: on ? '#0b1324' : '#e2e8f0', font: '700 10.5px system-ui,sans-serif', whiteSpace: 'nowrap',
      });
      b.addEventListener('click', () => this._renderPhoneProgress(fk));
      fRow.appendChild(b);
    }
    wrap.appendChild(fRow);

    const tblWrap = el('div');
    Object.assign(tblWrap.style, {
      maxHeight: '210px', overflowY: 'auto', borderRadius: '10px',
      border: '1px solid rgba(255,255,255,.14)', background: 'rgba(10,18,34,.55)',
    });
    const tbl = el('table');
    tbl.id = 'corr520Table';
    Object.assign(tbl.style, { width: '100%', borderCollapse: 'collapse', fontSize: '11px' });
    const thead = el('thead');
    const htr = el('tr');
    for (const htxt of ['#', 'Corrida', 'Medalha', 'Tempo', 'GPS']) {
      const th = el('th', htxt);
      Object.assign(th.style, {
        textAlign: 'left', padding: '5px 6px', borderBottom: '1px solid rgba(255,255,255,.15)',
        color: '#94a3b8', fontSize: '10px', position: 'sticky', top: '0', background: '#0c1628',
      });
      htr.appendChild(th);
    }
    thead.appendChild(htr);
    tbl.appendChild(thead);

    const tbody = el('tbody');
    let shown = 0;
    for (let i = 0; i < RACES.length; i++) {
      const r = RACES[i];
      const pr = this.progress[r.id];
      if (this._phoneFilter === 'done' && !pr) continue;
      if (this._phoneFilter === 'left' && pr) continue;
      if (this._phoneFilter === 'gold' && (!pr || pr.bestPos !== 1)) continue;
      shown++;
      const tr = el('tr');
      Object.assign(tr.style, { borderBottom: '1px solid rgba(255,255,255,.07)' });
      const tdN = el('td', String(i + 1));
      Object.assign(tdN.style, { padding: '5px 6px', color: '#94a3b8' });
      const tdName = el('td', r.name);
      Object.assign(tdName.style, { padding: '5px 6px', color: '#f8fafc', fontWeight: '700' });
      const medTxt = pr ? (MEDAL_META[pr.bestPos] ? MEDAL_META[pr.bestPos].icon + ' ' + MEDAL_META[pr.bestPos].label : '🏁') : '—';
      const tdMed = el('td', medTxt);
      Object.assign(tdMed.style, { padding: '5px 6px', whiteSpace: 'nowrap', color: pr && MEDAL_META[pr.bestPos] ? MEDAL_META[pr.bestPos].color : '#64748b' });
      const tdTime = el('td', pr ? fmtTime(pr.bestTimeMs / 1000) : '—');
      Object.assign(tdTime.style, { padding: '5px 6px', whiteSpace: 'nowrap', color: '#cbd5e1' });
      const tdGps = el('td');
      Object.assign(tdGps.style, { padding: '4px 6px' });
      const bGps = el('button', 'GPS');
      bGps.type = 'button';
      Object.assign(bGps.style, {
        border: '0', borderRadius: '6px', padding: '2px 7px', cursor: 'pointer',
        background: '#0ea5e9', color: '#fff', font: '700 10px system-ui,sans-serif',
      });
      bGps.addEventListener('click', () => {
        if (this.G.ui) {
          this.G.ui.waypoint = [r.startX, r.startZ];
          this.G.ui.closePhone();
          this.G.ui.toast('📍 GPS: ' + r.name, 2600);
        }
      });
      tdGps.appendChild(bGps);
      tr.append(tdN, tdName, tdMed, tdTime, tdGps);
      tbody.appendChild(tr);
    }
    if (shown === 0) {
      const tr = el('tr');
      const td = el('td', 'Nenhuma corrida neste filtro ainda.');
      td.colSpan = 5;
      Object.assign(td.style, { padding: '12px', textAlign: 'center', color: '#94a3b8' });
      tr.appendChild(td);
      tbody.appendChild(tr);
    }
    tbl.appendChild(tbody);
    tblWrap.appendChild(tbl);
    wrap.appendChild(tblWrap);
    body.appendChild(wrap);
  }

  _clearCourseProps() {
    for (let i = 0; i < this.blockerBoxes.length; i++) removeBox(this.blockerBoxes[i]);
    this.blockerBoxes.length = 0;
    if (this.coneInst) { this.coneInst.count = 0; this.coneInst.visible = false; }
    for (let i = 0; i < this.arrowPool.length; i++) this.arrowPool[i].g.visible = false;
    for (let i = 0; i < this.blockerPool.length; i++) this.blockerPool[i].g.visible = false;
    this.activeCones = 0;
    this.activeArrows = 0;
    this.activeBlockers = 0;
    this._placedSigns = [];
  }

  // t515: Verifica linha de visão 100% desobstruída E fora de qualquer corredor transitável da corrida
  _checkSignClear(ax, az, boardY, ix, iz, blockers, placedSigns, allSegs) {
    const gy = Math.max(0, groundY(ax, az));
    const sy = gy + boardY;
    const rx = -iz, rz = ix; // direita do piloto olhando ao longo de I
    const halfW = SIGN_W * 0.5;
    const bBot = sy - SIGN_H * 0.5;
    const bTop = sy + SIGN_H * 0.5;

    // 0. Não invadir o corredor transitável de NENHUM segmento da corrida
    if (allSegs && minDistToSegs(ax, az, allSegs) < 6.5) return 'on_track';

    // 1. Sobreposição com outras placas já colocadas nesta corrida
    for (let i = 0; i < placedSigns.length; i++) {
      const sp = placedSigns[i];
      if (Math.hypot(ax - sp.x, az - sp.z) < SIGN_W + 0.6) return 'overlap_sign';
    }

    // 2. Dentro ou colado em alguma caixa sólida (prédio, monumento, guarda-corpo)
    for (let i = 0; i < BOXES.length; i++) {
      const b = BOXES[i];
      if (b.boatOnly) continue;
      if (bBot >= b.h) continue;
      if (b.y0 != null && bTop <= b.y0) continue;
      if (ax > b.x0 - 1.2 && ax < b.x1 + 1.2 && az > b.z0 - 1.2 && az < b.z1 + 1.2) return 'inside_box';
    }

    // 3. Raycast 3D contra BOXES (prédios/muros/bloqueadores) do carro aproximando-se (24m, 14m, 6m -> placa)
    const eyeY = gy + 1.85;
    for (const d of [24, 14, 6]) {
      const ex = ax - ix * d, ez = az - iz * d;
      for (const lat of [-1.8, 0, 1.8]) {
        const tx = ax + rx * lat, tz = az + rz * lat;
        if (rayBlock(ex, ez, eyeY, tx, tz, sy) < 0.99) return 'ray_box';
      }
    }

    // 4. Postes, sinaleiras e palmeiras na linha de visão (de 24m à frente até 1m atrás da placa)
    const W = this.G && this.G.world;
    const checkPointList = (list, latPad, reason) => {
      if (!list) return null;
      for (let i = 0; i < list.length; i++) {
        const o = list[i];
        if (!o || o.fallen || o.off) continue;
        const ox = Array.isArray(o) ? o[0] : o.x;
        const oz = Array.isArray(o) ? o[1] : o.z;
        const dx = ox - ax, dz = oz - az;
        const fwd = dx * (-ix) + dz * (-iz);
        if (fwd < -1.0 || fwd > 24.0) continue;
        const lat = Math.abs(dx * rx + dz * rz);
        if (lat < halfW + latPad) return reason;
      }
      return null;
    };
    const rLamp = checkPointList(W && W.lampPoles && W.lampPoles.list, 0.35, 'lamp_pole');
    if (rLamp) return rLamp;
    const rTl = checkPointList(W && W.tlPoles && W.tlPoles.list, 0.35, 'tl_pole');
    if (rTl) return rTl;
    const rPalm = checkPointList(W && W.palms && W.palms.list, 0.55, 'palm');
    if (rPalm) return rPalm;

    // 5. Veículos bloqueadores (caminhões/carros) na frente da placa na mesma faixa de altura
    for (let i = 0; i < blockers.length; i++) {
      const blk = blockers[i];
      const dx = blk.x - ax, dz = blk.z - az;
      const fwd = dx * (-ix) + dz * (-iz);
      if (fwd < -1.2 || fwd > 24.0) continue;
      const lat = Math.abs(dx * rx + dz * rz);
      if (lat < halfW + blk.len * 0.45 && (gy + blk.topY) >= bBot - 0.15) return 'blocker_vehicle';
    }

    return null; // 100% desobstruída e fora do corredor da pista!
  }

  // t515: Resolve geometria de curvas, bloqueadores, cones e placas validando TODOS os segmentos da corrida
  _planCourse(race) {
    const pts = race.basePts || race.pts;
    const allSegs = race.segs;
    const seenCorner = new Set();
    const seenBlock = new Set();
    const corners = [];
    const blockers = [];
    const cones = [];

    const pushCone = (cx, cz) => {
      if (cones.length >= MAX_CONES) return;
      if (minDistToSegs(cx, cz, allSegs) < 5.2) return; // nunca invade nenhum corredor transitável
      cones.push({ x: cx, z: cz });
    };

    for (let i = 1; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i - 1];
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      const d1x = x1 - x0, d1z = z1 - z0, l1 = Math.hypot(d1x, d1z) || 1;
      const d2x = x2 - x1, d2z = z2 - z1, l2 = Math.hypot(d2x, d2z) || 1;
      const ix = d1x / l1, iz = d1z / l1;
      const ox = d2x / l2, oz = d2z / l2;
      const dot = Math.max(-1, Math.min(1, ix * ox + iz * oz));
      const ang = Math.acos(dot);
      if (ang < TURN_MIN_ANG) continue; // apenas curvas reais (>= 25°)

      const cKey = Math.round(x1 / 6) + ',' + Math.round(z1 / 6) + ',' + Math.round(ix * 4) + ',' + Math.round(iz * 4);
      if (seenCorner.has(cKey)) continue;
      seenCorner.add(cKey);

      const cross = ix * oz - iz * ox;
      const isUTurn = (dot < -0.95 && Math.abs(cross) <= 0.08);
      const dir = isUTurn ? 'uturn' : (cross > 0 ? 'right' : 'left');
      corners.push({ i, x1, z1, ix, iz, ox, oz, cross, dot, ang, dir });

      // Cones na borda externa da curva (filtrados contra todos os segmentos)
      if (isUTurn) {
        const rx = -iz, rz = ix;
        for (const sOff of [-3.2, -1.6, 0, 1.6, 3.2]) pushCone(x1 + ix * 7.5 + rx * sOff, z1 + iz * 7.5 + rz * sOff);
      } else {
        for (let k = -2; k <= 2; k++) {
          const u = k * 0.25;
          const cx = x1 + ix * (8.5 - Math.abs(u) * 3.5) - ox * (7.2 - u * 4.5);
          const cz = z1 + iz * (8.5 - Math.abs(u) * 3.5) - oz * (7.2 - u * 4.5);
          pushCone(cx, cz);
        }
      }

      // Bloqueadores nas saídas erradas — APENAS se estiverem >= 8,5 m longe de TODOS os segmentos da corrida!
      const addBlk = (bx, bz, bh) => {
        if (blockers.length >= MAX_BLOCKERS) return;
        const bkKey = Math.round(bx / 5) + ',' + Math.round(bz / 5);
        if (seenBlock.has(bkKey) || !isRoad(bx, bz)) return;
        if (minDistToSegs(bx, bz, allSegs) < 8.5) return; // saída usada por outro trecho da corrida!
        seenBlock.add(bkKey);
        const isTruck = (blockers.length % 2 === 0);
        blockers.push({ x: bx, z: bz, h: bh, isTruck, len: isTruck ? 7.8 : 4.6, w: isTruck ? 2.7 : 2.15, topY: isTruck ? 3.05 : 1.65 });
        const nx = -Math.cos(bh), nz = Math.sin(bh);
        const fx = Math.sin(bh), fz = Math.cos(bh);
        for (const sOff of [-2.4, 0, 2.4]) pushCone(bx + fx * sOff + nx * 2.2, bz + fz * sOff + nz * 2.2);
      };
      addBlk(x1 + ix * 13.5, z1 + iz * 13.5, Math.atan2(iz, -ix));
      if (!isUTurn) addBlk(x1 - ox * 13.5, z1 - oz * 13.5, Math.atan2(oz, -ox));
    }

    // Resolve posição 100% desobstruída e fora do corredor transitável para a placa de cada curva
    const signs = [];
    for (let k = 0; k < corners.length; k++) {
      const c = corners[k];
      const rx = -c.iz, rz = c.ix;
      let chosen = null;
      for (let ci = 0; ci < SIGN_CANDIDATES.length; ci++) {
        const [fwd, lat, boardY] = SIGN_CANDIDATES[ci];
        const ax = c.x1 + c.ix * fwd + rx * lat;
        const az = c.z1 + c.iz * fwd + rz * lat;
        const reason = this._checkSignClear(ax, az, boardY, c.ix, c.iz, blockers, signs, allSegs);
        if (!reason) {
          chosen = { x: ax, z: az, boardY, rotY: Math.atan2(-c.ix, -c.iz), dir: c.dir, ix: c.ix, iz: c.iz, ox: c.ox, oz: c.oz, cross: c.cross, cornerX: c.x1, cornerZ: c.z1, obstructed: false, reason: null };
          break;
        }
      }
      if (!chosen) {
        // Fallback lateral elevado fora da pista
        const sideSign = c.dir === 'right' ? -1 : 1;
        const ax = c.x1 + c.ix * 6.0 + rx * (sideSign * 8.5);
        const az = c.z1 + c.iz * 6.0 + rz * (sideSign * 8.5);
        const reason = this._checkSignClear(ax, az, 5.2, c.ix, c.iz, blockers, signs, allSegs);
        chosen = { x: ax, z: az, boardY: 5.2, rotY: Math.atan2(-c.ix, -c.iz), dir: c.dir, ix: c.ix, iz: c.iz, ox: c.ox, oz: c.oz, cross: c.cross, cornerX: c.x1, cornerZ: c.z1, obstructed: !!reason, reason };
      }
      signs.push(chosen);
    }

    return { corners, blockers, cones, signs };
  }

  _setupCourseProps(race) {
    this._clearCourseProps();
    const plan = this._planCourse(race);
    let coneIdx = 0, arrIdx = 0, blkIdx = 0;

    // 1. Cones validados fora do corredor da pista
    for (let i = 0; i < plan.cones.length && coneIdx < MAX_CONES; i++) {
      const cn = plan.cones[i];
      const gy = Math.max(0, groundY(cn.x, cn.z));
      this._pos3.set(cn.x, gy, cn.z);
      this._quat.identity();
      this._mat4.compose(this._pos3, this._quat, this._scl);
      this.coneInst.setMatrixAt(coneIdx++, this._mat4);
    }

    // 2. Carros e caminhões bloqueadores nas saídas erradas com colisão física
    for (let i = 0; i < plan.blockers.length && blkIdx < MAX_BLOCKERS; i++) {
      const bk = plan.blockers[i];
      const b = this.blockerPool[blkIdx++];
      const gy = Math.max(0, groundY(bk.x, bk.z));
      b.g.position.set(bk.x, gy, bk.z);
      b.g.rotation.y = bk.h;
      b.g.visible = true;
      const alongX = Math.abs(Math.sin(bk.h)) > 0.7;
      const rx = (alongX ? b.len : b.w) * 0.5 + 0.35;
      const rz = (alongX ? b.w : b.len) * 0.5 + 0.35;
      this.blockerBoxes.push(addBox(bk.x - rx, bk.z - rz, bk.x + rx, bk.z + rz, 3.0));
    }

    // 3. Placas Chevron elevadas 100% desobstruídas e voltadas de frente ao piloto
    this._placedSigns = [];
    for (let i = 0; i < plan.signs.length && arrIdx < MAX_ARROWS; i++) {
      const sp = plan.signs[i];
      const a = this.arrowPool[arrIdx++];
      const gy = Math.max(0, groundY(sp.x, sp.z));
      const postH = Math.max(1.2, sp.boardY - SIGN_H * 0.5 + 0.08);
      a.postL.scale.y = postH; a.postL.position.y = postH * 0.5;
      a.postR.scale.y = postH; a.postR.position.y = postH * 0.5;
      a.back.position.y = sp.boardY;
      a.board.position.y = sp.boardY;
      a.board.material = sp.dir === 'right' ? this.arrMatR : (sp.dir === 'uturn' ? this.arrMatU : this.arrMatL);
      a.dir = sp.dir;
      a.boardY = sp.boardY;
      a.g.position.set(sp.x, gy, sp.z);
      a.g.rotation.y = sp.rotY;
      a.g.visible = true;
      this._placedSigns.push(sp);
    }

    this.coneInst.count = coneIdx;
    this.coneInst.instanceMatrix.needsUpdate = true;
    this.coneInst.visible = coneIdx > 0;
    this.activeCones = coneIdx;
    this.activeArrows = arrIdx;
    this.activeBlockers = blkIdx;
  }

  // t515: Auditoria geométrica completa de TODAS as 50 corridas (placas + bloqueadores + cones contra todos os segmentos)
  auditSignage() {
    let totalSigns = 0, correctDirection = 0, wrongSignDir = 0, facingDriver = 0;
    let unobstructed = 0, obstructed = 0, overlappingBoards = 0;
    let totalBlockers = 0, blockersOnTrack = 0, totalCones = 0, conesOnTrack = 0, signsOnTrack = 0;
    const details = [];
    for (let rIdx = 0; rIdx < RACES.length; rIdx++) {
      const race = RACES[rIdx];
      const plan = this._planCourse(race);
      const segs = race.segs;

      for (let i = 0; i < plan.blockers.length; i++) {
        const bk = plan.blockers[i];
        totalBlockers++;
        const d = minDistToSegs(bk.x, bk.z, segs);
        if (d < 8.5) {
          blockersOnTrack++;
          details.push({ race: race.id, kind: 'blockerOnTrack', x: Math.round(bk.x), z: Math.round(bk.z), d: Math.round(d * 10) / 10 });
        }
      }

      for (let i = 0; i < plan.cones.length; i++) {
        const cn = plan.cones[i];
        totalCones++;
        const d = minDistToSegs(cn.x, cn.z, segs);
        if (d < 5.2) {
          conesOnTrack++;
          details.push({ race: race.id, kind: 'coneOnTrack', x: Math.round(cn.x), z: Math.round(cn.z), d: Math.round(d * 10) / 10 });
        }
      }

      for (let i = 0; i < plan.signs.length; i++) {
        const sp = plan.signs[i];
        totalSigns++;
        const expectedDir = (Math.abs(sp.cross) <= 0.08 && (sp.ix * sp.ox + sp.iz * sp.oz) < -0.95)
          ? 'uturn'
          : (sp.cross > 0 ? 'right' : 'left');
        const dirOk = (sp.dir === expectedDir);
        if (dirOk) correctDirection++; else wrongSignDir++;
        const fnx = Math.sin(sp.rotY), fnz = Math.cos(sp.rotY);
        const faceDot = fnx * (-sp.ix) + fnz * (-sp.iz);
        const faceOk = faceDot >= 0.99;
        if (faceOk) facingDriver++;
        const dTrack = minDistToSegs(sp.x, sp.z, segs);
        const onTrack = dTrack < 6.5;
        if (onTrack) signsOnTrack++;
        let ov = false;
        for (let j = i + 1; j < plan.signs.length; j++) {
          if (Math.hypot(sp.x - plan.signs[j].x, sp.z - plan.signs[j].z) < SIGN_W + 0.5) ov = true;
        }
        if (ov) overlappingBoards++;
        if (!sp.obstructed) unobstructed++; else obstructed++;
        if (!dirOk || !faceOk || sp.obstructed || ov || onTrack) {
          details.push({ race: race.id, kind: 'sign', x: Math.round(sp.x), z: Math.round(sp.z), dirOk, faceOk, obstructed: sp.obstructed, reason: sp.reason, ov, onTrack });
        }
      }
    }
    return {
      racesChecked: RACES.length,
      totalSigns,
      correctDirection,
      wrongSignDir,
      facingDriver,
      unobstructed,
      obstructed,
      overlappingBoards,
      totalBlockers,
      blockersOnTrack,
      totalCones,
      conesOnTrack,
      signsOnTrack,
      details,
    };
  }

  // t515: Aviso de voz da Solara + legenda discreta na aproximação das curvas (1x por curva, sem spam)
  _speakSolaraTurn(dir, cpIdx, dist) {
    const text = dir === 'right'
      ? 'Próxima rua à direita'
      : (dir === 'uturn' ? 'Retorno à frente, prepare-se' : 'Próxima rua à esquerda');
    this.lastVoiceCue = { text, dir, cpIdx, dist: Math.round(dist), spokenAt: Date.now() };

    // Legenda discreta da Solara
    if (this.solaraCue) {
      this.solaraCue.textContent = '☀️ Solara: ' + text;
      this.solaraCue.hidden = false;
      this.solaraCue.style.display = 'flex';
      clearTimeout(this._cueTimer);
      this._cueTimer = setTimeout(() => {
        if (this.solaraCue) {
          this.solaraCue.hidden = true;
          this.solaraCue.style.display = 'none';
        }
      }, 3200);
    }

    // Fala real via voice.js (se existir gravada) com fallback suave pt-BR feminino via speechSynthesis
    const G = this.G;
    const muted = !!(G.audio && G.audio.muted);
    if (muted) return;
    const tryFallbackTTS = () => {
      try {
        if (typeof window === 'undefined' || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return;
        const ss = window.speechSynthesis;
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'pt-BR';
        u.rate = 1.06;
        u.pitch = 1.08;
        u.volume = 0.9;
        const vs = ss.getVoices ? ss.getVoices() : [];
        const pt = vs.find(v => /pt[-_]?br/i.test(v.lang) && /maria|luciana|francisca|female|google|vitoria|camila/i.test(v.name))
          || vs.find(v => /pt[-_]?br/i.test(v.lang))
          || vs.find(v => /^pt/i.test(v.lang));
        if (pt) u.voice = pt;
        ss.cancel();
        ss.speak(u);
      } catch (e) { }
    };
    if (G.voice && typeof G.voice.say === 'function') {
      Promise.resolve(G.voice.say(text, { name: 'Solara', model: 'ela' }, { vol: 0.95 }))
        .then(ok => { if (!ok) tryFallbackTTS(); })
        .catch(() => tryFallbackTTS());
    } else {
      tryFallbackTTS();
    }
  }

  // t515: Atualiza flecha amarela holográfica flutuante (~20 m antes da curva) e voz da Solara
  _updateTurnHoloAndVoice(t) {
    const A = this.active;
    const p = this.G.player;
    if (!A || !p || !this.holoGroup) {
      if (this.holoGroup) this.holoGroup.visible = false;
      this._holoState.visible = false;
      return;
    }
    const pts = A.race.pts;
    const i = A.cpIdx;
    if (i <= 0 || i >= pts.length - 1) {
      this.holoGroup.visible = false;
      this._holoState.visible = false;
      return;
    }
    const [x0, z0] = pts[i - 1];
    const [x1, z1] = pts[i];
    const [x2, z2] = pts[i + 1];
    const d1x = x1 - x0, d1z = z1 - z0, l1 = Math.hypot(d1x, d1z) || 1;
    const d2x = x2 - x1, d2z = z2 - z1, l2 = Math.hypot(d2x, d2z) || 1;
    const ix = d1x / l1, iz = d1z / l1;
    const ox = d2x / l2, oz = d2z / l2;
    const dot = Math.max(-1, Math.min(1, ix * ox + iz * oz));
    const ang = Math.acos(dot);
    if (ang < TURN_MIN_ANG) {
      this.holoGroup.visible = false;
      this._holoState.visible = false;
      return;
    }
    const cross = ix * oz - iz * ox;
    const isUTurn = (dot < -0.95 && Math.abs(cross) <= 0.08);
    const dir = isUTurn ? 'uturn' : (cross > 0 ? 'right' : 'left');
    const dist = Math.hypot(x1 - p.x, z1 - p.z);

    // Flecha amarela holográfica flutuando no alto (~20 m antes da esquina; visível de 58 m até 5 m)
    if (dist <= 58 && dist >= 5) {
      const back = Math.min(20, Math.max(4, dist - 7));
      const hx = x1 - ix * back;
      const hz = z1 - iz * back;
      const gy = Math.max(0, groundY(hx, hz));
      const hy = gy + 4.35 + 0.16 * Math.sin(t * 4.5);
      this.holoGroup.position.set(hx, hy, hz);
      this.holoGroup.rotation.y = Math.atan2(-ix, -iz);
      const mat = dir === 'right' ? this.holoMatR : (dir === 'uturn' ? this.holoMatU : this.holoMatL);
      this.holoBoard.material = mat;
      mat.opacity = 0.80 + 0.12 * Math.sin(t * 6.0);
      this.holoGlowMat.opacity = 0.28 + 0.16 * Math.sin(t * 6.0);
      this.holoGroup.visible = true;
      this._holoState = { visible: true, dir, dist: Math.round(dist), x: Math.round(hx), y: Math.round(hy * 10) / 10, z: Math.round(hz) };
    } else {
      this.holoGroup.visible = false;
      this._holoState.visible = false;
    }

    // Voz da Solara 1x por curva na aproximação (~48 m até 6 m antes de virar)
    if (dist <= 48 && dist >= 6 && !A.spokenCp.has(i)) {
      A.spokenCp.add(i);
      this._speakSolaraTurn(dir, i, dist);
    }
  }

  _syncRaceRoute() {
    const A = this.active;
    if (!A) { this.G.raceRoute = null; return; }
    const pts = A.race.pts;
    const arr = pts.slice();
    const ci = Math.min(pts.length - 1, Math.max(1, A.cpIdx));
    arr._seg = [pts[ci - 1], pts[ci]];
    arr._next = pts[ci];
    this.G.raceRoute = arr;
  }

  _ensureCar(x, z, h) {
    const G = this.G, p = G.player;
    if (!p) return null;
    const isLandCar = (v) => v && !v.isHeli && !v.isPlane && !(v.spec && (v.spec.boat || v.spec.air)) && v.type !== 'boat' && v.type !== 'jet';
    let car = isLandCar(p.vehicle) ? p.vehicle : null;
    if (!car) {
      if (p.vehicle && G.leaveCar) G.leaveCar(true);
      if (isLandCar(G.sigCar)) car = G.sigCar;
      if (!car && Array.isArray(G.vehicles)) {
        car = G.vehicles.find(v => v.mine && isLandCar(v)) || G.vehicles.find(v => isLandCar(v));
      }
      if (car && G.enterCar) G.enterCar(car);
    }
    if (car && car.place) {
      car.place(x, z, h);
      car.vx = 0; car.vz = 0; car.vf = 0; car.steer = 0;
      p.x = car.x; p.y = car.y; p.z = car.z; p.h = car.h;
      G.camYaw = h;
      if (G.snapCam) G.snapCam();
    }
    return car;
  }

  startRace(raceId, diffId) {
    if (!this.built) this.build();
    if (diffId && DIFFICULTIES[diffId]) this.setDifficulty(diffId);
    const race = RACES.find(r => r.id === raceId) || RACES[0];
    if (!race) return false;
    const G = this.G;
    if (G.onBus || G.onMetro) return false;

    this.hideFinish();
    if (this.active) this.stopRace('restart');

    const diff = DIFFICULTIES[this.difficulty] || DIFFICULTIES.media;
    const startH = race.startH;
    const fx = Math.sin(startH), fz = Math.cos(startH);
    const rx = -fz, rz = fx;
    const px = race.startX - fx * 6 + rx * 2.4;
    const pz = race.startZ - fz * 6 + rz * 2.4;
    const gridCar = this._ensureCar(px, pz, startH);
    const gx = gridCar ? gridCar.x : px;
    const gz = gridCar ? gridCar.z : pz;
    const gh = gridCar ? gridCar.h : startH;
    if (G.player) { G.player.x = gx; G.player.z = gz; }

    // posiciona os 3 rivais no grid de largada
    const gridOffsets = [
      { back: 1.5, side: -2.4 },
      { back: 6.5, side: -2.4 },
      { back: 1.5, side:  2.4 },
    ];
    for (let i = 0; i < this.rivals.length; i++) {
      const rv = this.rivals[i];
      const go = gridOffsets[i];
      rv.s = Math.max(0, 4 - go.back);
      rv.speed = 0;
      rv.finished = false;
      rv.finishTime = 0;
      rv.x = race.startX - fx * go.back + rx * go.side;
      rv.z = race.startZ - fz * go.back + rz * go.side;
      const gy = groundY(rv.x, rv.z);
      rv.y = gy > 0 ? gy : 0;
      rv.h = startH;
      rv.group.position.set(rv.x, rv.y, rv.z);
      rv.group.rotation.y = rv.h;
      rv.group.visible = true;
    }

    this.active = {
      race, diff, cpIdx: 1, t: 0, playerS: 0, pos: 4,
      finished: false, lastCoins: 0, lastCash: 0,
      bestBefore: this.records[race.id] || null,
      spokenCp: new Set(),
      gridX: gx, gridZ: gz, gridH: gh,
      countdown: 2.7, countdownStep: 3, _cdLastMs: performance.now(), goFlash: 0, solaraStay: 0,
      released: false, revving: false,
    };
    if (this.solaraStarter) {
      const sx = race.startX + fx * 5.2 + rx * 4.4;
      const sz = race.startZ + fz * 5.2 + rz * 4.4;
      const sgy = Math.max(0, groundY(sx, sz));
      this.solaraStarter.position.set(sx, sgy, sz);
      this.solaraStarter.rotation.y = startH + Math.PI;
      if (this.solaraArmR) this.solaraArmR.rotation.x = -2.55;
      if (this.solaraArmL) this.solaraArmL.rotation.x = -0.5;
      this.solaraStarter.visible = true;
    }
    if (this.cdOverlay) {
      this.cdWho.textContent = '☀️ SOLARA · PREPARE-SE';
      this.cdNum.textContent = '3';
      this.cdNum.style.color = '#ffb703';
      this.cdOverlay.style.borderColor = '#ffb703';
      this.cdOverlay.hidden = false;
      this.cdOverlay.style.display = 'flex';
    }
    try { G.audio && G.audio.chime && G.audio.chime('coin'); } catch (e) { }
    this._syncRaceRoute();
    this._lastRaceId = race.id;
    this._setupCourseProps(race);
    this._syncCheckpointVisuals();
    this._updatePortalPool();

    this.card.hidden = true;
    this.card.style.display = 'none';
    this.bStart.hidden = true;
    this.bar.hidden = false;
    this.bar.style.display = 'flex';
    this._syncCardUI();
    this._hudTick = 99;
    this._updateHud(0, 0);

    try { G.ui && G.ui.toast('🏁 ' + race.name + ' · ' + race.distLabel + ' (' + fmtKm(race.km) + ') · ' + diff.label + ' — Prepare-se: 3, 2, 1!', 2600); } catch (e) { }
    return true;
  }

  _syncCheckpointVisuals() {
    const A = this.active;
    if (!A) {
      this.cpGroup.visible = false;
      this.nextCpGroup.visible = false;
      return;
    }
    const cpPts = A.race.cpPts;
    const i = A.cpIdx;
    if (i >= cpPts.length) {
      this.cpGroup.visible = false;
      this.nextCpGroup.visible = false;
      return;
    }
    const cp = cpPts[i];
    const gy = Math.max(0, groundY(cp.x, cp.z));
    this.cpGroup.position.set(cp.x, gy, cp.z);
    this.cpGroup.rotation.y = cp.h;
    this.cpMat.color.setHex(i === cpPts.length - 1 ? 0x00ff9d : A.race.color);
    this.cpGroup.visible = true;

    if (i + 1 < cpPts.length) {
      const ncp = cpPts[i + 1];
      const ngy = Math.max(0, groundY(ncp.x, ncp.z));
      this.nextCpGroup.position.set(ncp.x, ngy, ncp.z);
      this.nextCpMat.color.setHex(A.race.color);
      this.nextCpGroup.visible = true;
    } else {
      this.nextCpGroup.visible = false;
    }
  }

  stopRace(reason = 'cancel') {
    if (!this.active) return false;
    const raceName = this.active.race.name;
    this.active = null;
    this.cpGroup.visible = false;
    this.nextCpGroup.visible = false;
    if (this.solaraStarter) this.solaraStarter.visible = false;
    if (this.cdOverlay) { this.cdOverlay.hidden = true; this.cdOverlay.style.display = 'none'; }
    const _pv = this.G.player && this.G.player.vehicle;
    if (_pv && _pv.body) _pv.body.position.y = 0;
    if (this.holoGroup) this.holoGroup.visible = false;
    this._holoState.visible = false;
    this.G.raceRoute = null;
    clearTimeout(this._cueTimer);
    if (this.solaraCue) { this.solaraCue.hidden = true; this.solaraCue.style.display = 'none'; }
    this._clearCourseProps();
    for (let i = 0; i < this.rivals.length; i++) this.rivals[i].group.visible = false;
    this.bar.hidden = true;
    this.bar.style.display = 'none';
    this._updatePortalPool();
    if (reason === 'cancel') {
      try { this.G.ui && this.G.ui.toast('✕ Você desistiu da corrida: ' + raceName, 2200); } catch (e) { }
    }
    return true;
  }

  _finishRace() {
    const A = this.active;
    if (!A || A.finished) return;
    A.finished = true;
    const place = A.pos;
    const race = A.race;
    const diff = A.diff || DIFFICULTIES.media;
    const finalT = Math.max(1, Math.round(A.t * 10) / 10);
    const prevBest = this.records[race.id];
    const isRecord = !prevBest || finalT < prevBest;
    if (isRecord) {
      this.records[race.id] = finalT;
      saveRecords(this.records);
    }

    // t520: salva medalha persistente (sem regressão) + prêmio em dinheiro ($) e moedas (🪙)
    const progRes = this.recordProgress(race.id, place, finalT) || { improvedMedal: false, firstGold: false, newPos: place };
    const posBaseCash = [1000, 650, 400, 180][Math.min(3, Math.max(0, place - 1))] || 180;
    const tierCashMult = { curta: 1.0, media: 1.25, longa: 1.55, ultra: 2.1 }[race.distTier] || 1.0;
    const diffCashMult = { facil: 0.85, media: 1.0, dificil: 1.35 }[diff.id] || 1.0;
    const baseCash = Math.round((posBaseCash * tierCashMult * diffCashMult) / 10) * 10;
    const bonusCash = progRes.firstGold ? 500 : (progRes.improvedMedal ? 250 : 0);
    const totalCash = baseCash + bonusCash;
    try {
      if (typeof this.G.addMoney === 'function') this.G.addMoney(totalCash);
      if (this.G.fama529) this.G.fama529.recordRace({ category: 'circuito', name: race.name, place, medal: place === 1 ? 'gold' : place === 2 ? 'silver' : place === 3 ? 'bronze' : 'none', prize: totalCash, vehicleLabel: 'Carro de Corrida' });
      if (typeof this.G.saveNow === 'function') this.G.saveNow();
    } catch (e) { }
    A.lastCash = totalCash;

    const baseCoins = race.rewards[Math.min(race.rewards.length - 1, Math.max(0, place - 1))] || 10;
    const coins = Math.min(60, Math.round(baseCoins * diff.coinMult));
    let granted = false;
    try {
      const vida = this.G.nov && this.G.nov.get('vida');
      if (vida && typeof vida.add === 'function') granted = !!vida.add(coins, 'corrida508');
    } catch (e) { }
    A.lastCoins = granted ? coins : 0;

    const medals = ['🥇 1º LUGAR (OURO)!', '🥈 2º LUGAR (PRATA)!', '🥉 3º LUGAR (BRONZE)!', '🏁 4º LUGAR!'];
    this.finTitle.textContent = (medals[place - 1] || ('🏁 ' + place + 'º LUGAR!')) + ' · ' + race.name;
    const recTxt = isRecord ? ' · ⭐ Novo recorde!' : (' · Recorde: ' + fmtTime(prevBest));
    const bonusTxt = progRes.firstGold ? ' · 🌟 Bônus 1º Ouro (+$500)!' : (progRes.improvedMedal ? ' · ⬆️ Nova medalha (+$250)!' : '');
    const cashTxt = ' · +$' + totalCash.toLocaleString('pt-BR');
    const coinTxt = granted ? (' · +' + coins + ' 🪙') : '';
    this.finSub.textContent = diff.label + ' · ' + race.distLabel + ' (' + fmtKm(race.km) + ') · Tempo: ' + fmtTime(finalT) + cashTxt + coinTxt + bonusTxt + recTxt;

    try {
      if (this.G.audio && this.G.audio.chime) this.G.audio.chime('coin');
      if (this.G.ui && this.G.ui.toast) {
        const mIcon = MEDAL_META[place] ? MEDAL_META[place].icon : '🏁';
        this.G.ui.toast(mIcon + ' ' + race.name + ' · +$' + totalCash.toLocaleString('pt-BR') + (granted ? (' · +' + coins + ' 🪙') : ''), 3600);
      }
    } catch (e) { }

    this.lastResult = {
      raceId: race.id, difficulty: diff.id, distTier: race.distTier, place,
      medal: MEDAL_META[place] ? MEDAL_META[place].label : 'Concluída',
      bestPos: progRes.newPos, improvedMedal: progRes.improvedMedal, firstGold: progRes.firstGold,
      time: finalT, record: isRecord, cash: totalCash, bonusCash, coins: A.lastCoins,
    };
    this.stopRace('finish');
    this.finCard.hidden = false;
    this.finCard.style.display = 'flex';
  }

  _updateRivals(dt, t) {
    const A = this.active;
    const race = A.race;
    const diff = A.diff || DIFFICULTIES.media;
    const p = this.G.player;
    const px = p ? p.x : 0, pz = p ? p.z : 0;

    for (let i = 0; i < this.rivals.length; i++) {
      const rv = this.rivals[i];
      if (rv.finished) continue;
      sampleRacePath(race, rv.s, this._pose);
      sampleRacePath(race, Math.min(race.totalLen, rv.s + 28), this._pose2);
      let dh = Math.abs(this._pose2.h - this._pose.h);
      if (dh > Math.PI) dh = Math.abs(dh - Math.PI * 2);
      const turnFactor = dh > 0.35 ? 0.60 : 1.0;

      const gap = A.playerS - rv.s;
      const rubber = Math.max(diff.rubberMin, Math.min(diff.rubberMax, 1 + gap * 0.0012));
      const wave = 1 + 0.06 * Math.sin(t * 0.8 + rv.phase);
      const targetSpd = rv.baseSpeed * diff.speedMult * turnFactor * rubber * wave;
      rv.speed += (targetSpd - rv.speed) * Math.min(1, dt * 2.4);
      rv.s += rv.speed * dt;

      if (rv.s >= race.totalLen) {
        rv.s = race.totalLen;
        rv.finished = true;
        rv.finishTime = A.t;
      }
      sampleRacePath(race, rv.s, this._pose);
      const rx = -Math.cos(this._pose.h), rz = Math.sin(this._pose.h);
      let tx = this._pose.x + rx * rv.lane;
      let tz = this._pose.z + rz * rv.lane;

      const dxp = tx - px, dzp = tz - pz;
      const d2 = dxp * dxp + dzp * dzp;
      if (d2 > 0.01 && d2 < 20.25) {
        const d = Math.sqrt(d2);
        const push = (4.5 - d) * 0.55;
        tx += (dxp / d) * push;
        tz += (dzp / d) * push;
      }

      rv.x = tx; rv.y = this._pose.y; rv.z = tz; rv.h = this._pose.h;
      rv.group.position.set(rv.x, rv.y, rv.z);
      rv.group.rotation.y = rv.h;
      const wr = rv.speed * dt * 2.4;
      for (let w = 0; w < rv.wheels.length; w++) rv.wheels[w].rotation.x += wr;
    }
  }

  _updateHud(dx, dz) {
    const A = this.active;
    if (!A) return;
    const totalCp = A.race.pts.length - 1;
    const curCp = Math.min(totalCp, A.cpIdx);
    const laps = A.race.laps || 1;
    const curLap = laps > 1 ? Math.min(laps, Math.floor(A.playerS / A.race.lapLen) + 1) : 1;
    const placeTxt = A.pos + 'º / 4';
    const cpTxt = (laps > 1 ? ('Volta ' + curLap + '/' + laps + ' · ') : '') + 'Portal ' + curCp + '/' + totalCp;
    const timeTxt = fmtTime(A.t);
    const dist = Math.round(Math.hypot(dx, dz));
    const distTxt = dist + ' m';

    if (placeTxt !== this._lastPlaceTxt) { this.elPos.textContent = placeTxt; this._lastPlaceTxt = placeTxt; }
    if (cpTxt !== this._lastCpTxt) { this.elCp.textContent = cpTxt; this._lastCpTxt = cpTxt; }
    if (timeTxt !== this._lastTimeTxt) { this.elTime.textContent = timeTxt; this._lastTimeTxt = timeTxt; }
    if (distTxt !== this._lastDistTxt) { this.elDist.textContent = distTxt; this._lastDistTxt = distTxt; }

    const p = this.G.player;
    const ph = p && p.vehicle ? p.vehicle.h : (p ? p.h : 0);
    const targetH = Math.atan2(dx, dz);
    let rel = ph - targetH;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    this.elArrow.style.transform = 'rotate(' + Math.round((rel * 180) / Math.PI) + 'deg)';
  }

  // t578: o botão de ação (E / 🚗) nunca inicia a corrida — assim, perto de um portal, ele entra no veículo
  // (inclusive no carro/helicóptero chamado). A corrida só começa pelo clique em "🏁 Aceitar corrida" no cartão.
  act() {
    return false;
  }

  _tickCountdown(dt) {
    const A = this.active;
    if (!A || A.countdown <= 0) return false;
    const G = this.G, p = G.player;
    const now = performance.now();
    const cdDt = Math.min(0.6, Math.max(0, (now - (A._cdLastMs || now)) / 1000));
    A._cdLastMs = now;
    if (cdDt > 0) A.countdown = Math.max(0, A.countdown - cdDt);
    const step = Math.ceil(A.countdown / 0.9);
    if (step !== A.countdownStep && step >= 1) {
      A.countdownStep = step;
      if (this.cdOverlay) {
        this.cdNum.textContent = String(step);
        const col = step === 3 ? '#ffb703' : (step === 2 ? '#fb8500' : '#ff595e');
        this.cdNum.style.color = col;
        this.cdOverlay.style.borderColor = col;
      }
      try { G.audio && G.audio.chime && G.audio.chime('coin'); } catch (e) { }
    }
    if (this.solaraStarter && this.solaraStarter.visible) {
      const beat = Math.sin(((A.countdown % 0.9) / 0.9) * Math.PI);
      if (this.solaraArmR) this.solaraArmR.rotation.x = -2.45 - beat * 0.35;
      if (this.solaraArmL) this.solaraArmL.rotation.x = -0.55 - beat * 0.2;
    }
    if (A.countdown <= 0) {
      A.released = true;
      A.goFlash = 1.15;
      const _dm = A.diff ? A.diff.speedMult : 1;
      for (let i = 0; i < this.rivals.length; i++) this.rivals[i].speed = 9 * _dm;
      A.solaraStay = 3.4;
      const _pv = p && p.vehicle;
      if (_pv && _pv.body) _pv.body.position.y = 0;
      if (this.solaraArmR) this.solaraArmR.rotation.x = -0.15;
      if (this.solaraArmL) this.solaraArmL.rotation.x = -1.6;
      if (this.cdOverlay) {
        this.cdWho.textContent = '☀️ SOLARA';
        this.cdNum.textContent = 'JÁ!';
        this.cdNum.style.color = '#00e5a0';
        this.cdOverlay.style.borderColor = '#00e5a0';
      }
      try { G.audio && G.audio.chime && G.audio.chime('coin'); } catch (e) { }
      try { G.ui && G.ui.toast('🟢 JÁ! Boa corrida!', 1600); } catch (e) { }
      return false;
    }
    return true;
  }

  // t515u: trava o carro no grid durante a contagem 3, 2, 1 (permite roncar o motor sem sair do lugar)
  drive(dt, mx, my, input) {
    const A = this.active;
    if (!A || A.countdown <= 0) return false;
    if (!this._tickCountdown(dt)) return false;
    const p = this.G.player;
    const v = p && p.vehicle;
    if (v) {
      v.x = A.gridX;
      v.z = A.gridZ;
      v.h = A.gridH;
      if (typeof v.vx === 'number') v.vx = 0;
      if (typeof v.vz === 'number') v.vz = 0;
      if (typeof v.yawV === 'number') v.yawV = 0;
      const keys = input && input.keys;
      const rev = (typeof my === 'number' && my > 0.08) || !!(keys && (keys.KeyW || keys.ArrowUp));
      A.revving = rev;
      if (v.body) v.body.position.y = rev ? Math.sin(performance.now() * 0.06) * 0.018 : 0;
      if (typeof v.sync === 'function') v.sync(0);
      p.x = v.x; p.z = v.z; p.y = v.y;
    }
    return true;
  }

  update(dt, t) {
    if (!this.built) {
      if (this.G._tryBuild && !this.G._tryBuild()) return;
      this.build();
    }
    const G = this.G, p = G.player;
    if (!p) return;

    if (!this._phoneHooked) this._hookPhone();
    const pulse = 0.22 + 0.08 * Math.sin(t * 2.6);
    for (let i = 0; i < this.portalPool.length; i++) {
      const slot = this.portalPool[i];
      if (!slot.g.visible) continue;
      slot.pMat.opacity = pulse;
      if (slot.medalGroup && slot.medalGroup.visible) {
        slot.medalGroup.rotation.y = t * 1.65;
        slot.medalGroup.position.y = 9.45 + Math.sin(t * 2.8 + i) * 0.24;
      }
    }

    if (!this.active) {
      this._portalTick += dt;
      if (this._portalTick >= 0.35) {
        this._portalTick = 0;
        this._updatePortalPool();
      }
      // Detecta portal de corrida bem perto (<= 10 m, t578), a pé ou dirigindo um carro
      let best = null, bestD2 = ACCEPT_DIST * ACCEPT_DIST;
      for (let i = 0; i < RACES.length; i++) {
        const r = RACES[i];
        const dx = p.x - r.startX, dz = p.z - r.startZ;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestD2) { bestD2 = d2; best = r; }
      }
      const nextNear = (!G.onBus && !G.onMetro && best) ? best : null;
      const changed = (nextNear ? nextNear.id : null) !== (this.nearPortal ? this.nearPortal.id : null);
      this.nearPortal = nextNear;
      if (this.nearPortal) {
        if (changed) {
          this._selectedRace = this.nearPortal;
          if (this._dismissedPortalId && this._dismissedPortalId !== this.nearPortal.id) this._dismissedPortalId = null;
        } else if (!this._selectedRace) {
          this._selectedRace = this.nearPortal;
        }
        const dismissed = this._dismissedPortalId === this.nearPortal.id;
        if (!dismissed && (this.card.hidden || changed)) {
          this.card.hidden = false;
          this.card.style.display = 'flex';
          this.bStart.hidden = false;
          this._syncCardUI();
        }
      } else {
        this._selectedRace = null;
        this._dismissedPortalId = null;
        if (!this.card.hidden) {
          this.card.hidden = true;
          this.card.style.display = 'none';
          this.bStart.hidden = true;
        }
      }
      return;
    }

    // ---- Corrida ativa
    const A = this.active;

    // t515u: Contagem regressiva 3, 2, 1 com Solara à frente dando o sinal de largada
    if (A.countdown > 0) {
      if (this._tickCountdown(dt)) return;
    }

    if (A.goFlash > 0) {
      A.goFlash -= dt;
      if (A.goFlash <= 0 && this.cdOverlay) {
        this.cdOverlay.hidden = true;
        this.cdOverlay.style.display = 'none';
      }
    }
    if (A.solaraStay > 0) {
      A.solaraStay -= dt;
      if (this.solaraStarter && this.solaraStarter.visible) {
        if (this.solaraArmR) this.solaraArmR.rotation.x = -0.15 + Math.sin(t * 7) * 0.12;
        if (this.solaraArmL) this.solaraArmL.rotation.x = -1.8 + Math.sin(t * 8) * 0.25;
      }
      if (A.solaraStay <= 0 && this.solaraStarter) this.solaraStarter.visible = false;
    }

    A.t += dt;

    // Pisca giroflex dos caminhões/carros bloqueadores
    const blink = Math.floor(t * 6) % 2 === 0;
    this.beaconMatA.color.setHex(blink ? 0xff2a2a : 0xffaa00);
    this.beaconMatB.color.setHex(blink ? 0xffcc00 : 0xff2a2a);

    if (this.cpGroup.visible) {
      const s = 1 + 0.08 * Math.sin(t * 5.0);
      this.cpRing.scale.set(s, s, 1);
    }

    const segIdx = Math.min(A.race.segs.length - 1, Math.max(0, A.cpIdx - 1));
    const seg = A.race.segs[segIdx];
    const proj = ((p.x - seg.x0) * seg.dx + (p.z - seg.z0) * seg.dz) / (seg.len * seg.len);
    const u = Math.max(0, Math.min(1, proj));
    A.playerS = seg.s0 + u * seg.len;

    this._updateRivals(dt, t);
    this._updateTurnHoloAndVoice(t);

    let ahead = 0;
    for (let i = 0; i < this.rivals.length; i++) {
      if (this.rivals[i].s > A.playerS) ahead++;
    }
    A.pos = 1 + ahead;

    const target = A.race.cpPts[A.cpIdx];
    const dx = target.x - p.x, dz = target.z - p.z;
    if (dx * dx + dz * dz <= 18 * 18) {
      A.cpIdx++;
      if (A.cpIdx >= A.race.cpPts.length) {
        this._finishRace();
        return;
      }
      this._syncCheckpointVisuals();
      this._syncRaceRoute();
      try { G.ui && G.ui.toast('⚡ Portal ' + (A.cpIdx - 1) + '/' + (A.race.cpPts.length - 1) + '!', 1000); } catch (e) { }
    }

    this._hudTick += dt;
    if (this._hudTick >= 0.065) {
      this._hudTick = 0;
      const curTarget = A.race.cpPts[A.cpIdx];
      this._updateHud(curTarget.x - p.x, curTarget.z - p.z);
    }
  }

  getState() {
    return {
      active: this.active ? {
        id: this.active.race.id, name: this.active.race.name,
        cpIdx: this.active.cpIdx, totalCp: this.active.race.pts.length - 1,
        pos: this.active.pos, distTier: this.active.race.distTier,
        difficulty: this.active.diff ? this.active.diff.id : this.difficulty,
        countdown: Math.round(this.active.countdown * 100) / 100,
        released: !!this.active.released,
        solaraVisible: !!(this.solaraStarter && this.solaraStarter.visible),
      } : null,
      progressSummary: this.getProgressSummary(),
      tamperDetected: !!this.tamperDetected,
      dismissedPortalId: this._dismissedPortalId,
      difficulty: this.difficulty,
      nearPortal: this.nearPortal ? this.nearPortal.id : null,
      selectedRace: this._selectedRace ? this._selectedRace.id : null,
      holo: Object.assign({}, this._holoState),
      lastVoiceCue: this.lastVoiceCue ? Object.assign({}, this.lastVoiceCue) : null,
    };
  }

  info() {
    const A = this.active;
    const distCounts = { curta: 0, media: 0, longa: 0, ultra: 0 };
    for (let i = 0; i < RACES.length; i++) distCounts[RACES[i].distTier]++;
    return {
      built: this.built,
      races: RACES.length,
      distCounts,
      difficulty: this.difficulty,
      selectedRace: this._selectedRace ? this._selectedRace.id : null,
      portals: this.portalPool.length,
      rivals: this.rivals.length,
      eventCars: this.eventCars.length,
      meshes: this.meshes,
      nearPortal: this.nearPortal ? this.nearPortal.id : null,
      activeCones: this.activeCones,
      activeArrows: this.activeArrows,
      activeBlockers: this.activeBlockers,
      blockerBoxes: this.blockerBoxes.length,
      active: A ? {
        id: A.race.id, name: A.race.name, cat: A.race.cat, laps: A.race.laps || 1,
        km: A.race.km, distTier: A.race.distTier, distLabel: A.race.distLabel,
        difficulty: A.diff ? A.diff.id : this.difficulty,
        cpIdx: A.cpIdx, totalCp: A.race.pts.length - 1,
        pos: A.pos, t: Math.round(A.t * 10) / 10,
        rivalsVisible: this.rivals.filter(r => r.group.visible).length,
      } : null,
      records: this.records,
      progressSummary: this.getProgressSummary(),
      tamperDetected: !!this.tamperDetected,
      lastResult: this.lastResult || null,
    };
  }
}
