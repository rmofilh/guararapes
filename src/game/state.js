// Estado de uma partida. Só dados: as regras ficam em battle.js.

import { FIRST_IMPACT } from '../config.js';

export function freshState(seed = 1) {
  return {
    mode: 'menu',          // 'menu' | 'intro' | 'play' | 'over' | 'win'
    paused: false,         // pausa (congela tudo)
    pauseSel: 0,           // opção marcada no menu de pausa (0 Continuar, 1 Reiniciar)
    menuSel: 0,            // opção marcada no menu inicial e nas telas finais (só de tela)
    seed,
    introT: 0,             // tempo decorrido da largada "EMBOSCADA!"
    t: 0,                  // tempo de batalha (s)
    score: 0, combo: 0, best: 0,
    stats: { p: 0, b: 0, e: 0 },   // perfeitos, bons, erros
    threats: [],           // ameaças em campo
    pending: null,         // próxima ameaça já sorteada, aguardando a hora de surgir
    nextImpactHint: FIRST_IMPACT,
    target: 0,             // formação pedida pela última ordem
    orderUntil: -1,        // até quando a ordem empurra a rede
    cool: 0,               // próxima ordem permitida a partir de
    stepAcc: 0,            // acumulador de passos assíncronos
    history: [], eTimer: 0,        // amostras de energia para o gráfico
    mHistory: [],          // amostras de m das 3 formações (mesmo ritmo da energia)
    segId: '', segSince: 0,        // trecho atual da rota e quando começou
    progress: 0,           // 0 no Boqueirão, 1 em Recife
    integrity: 1,          // integridade da memória (desgaste de W)
    loss: '',              // 'falsa' | 'invertida' | 'memoria'
    reason: '',            // motivo da derrota (texto)
    agenda: [],            // eventos sorteados para a partida
    event: null,           // evento ativo
    lastOrderAt: -Infinity,// quando foi dada a última ordem
    lvqConf: [1 / 3, 1 / 3, 1 / 3],   // confiança do comandante em cada tipo
    explore: 1,            // chance de o tipo ser sorteado ao acaso
    lesson: '',            // última "lição aprendida" pelo comandante
    cTimer: 0,             // ritmo de atualização do painel do comandante
    events: []             // fila de acontecimentos para efeitos e som
  };
}
