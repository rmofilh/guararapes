// Os 15 folhetos da apresentação embutida. O conteúdo vem de docs/apresentacao/roteiro.md (a fonte
// de verdade): só o "Na tela" de cada folheto, com as palavras do roteiro. As linhas podem ser
// quebradas na folha, mas o texto não é reescrito (tests/apresentacao.test.js confere com o roteiro).
// A Fala, o "Por que" e o "No jogo" são do apresentador e não aparecem.
//
// Cada folheto:
//   n, titulo (o do roteiro; é o título da folha, salvo `tituloNaFolha`), largura 'estreita' | 'larga',
//   xilo ('capa' | 'lideres'), corpo [parágrafos], formulas [nomes], tabela { cab, linhas },
//   algoritmo { linhas, grupos, paginas: [[de, ate], …] }, depois [parágrafos depois da tabela],
//   opcoes [rótulos], demo { tipo, … }, fim (o 15: é a tela final da partida aberta pelo 14).

// Folheto 8: o algoritmo da tropa, linha por linha como no roteiro (a indentação é a do roteiro).
export const ALGORITMO_TROPA = [
  'Início {Algoritmo da tropa – Hopfield em tempo discreto, modo assíncrono}',
  ' <1> Especificar W pela regra de Hebb com as 3 formações; zerar a diagonal;',
  '                                       {uma vez, antes da partida}',
  ' <2> Apresentar o estado inicial x(0);  {a tropa depois de um golpe ou de uma ordem}',
  ' <3> v_atual ← x(0);',
  ' <4> Repetir as instruções:',
  '     <4.1> v_anterior ← v_atual;',
  '     <4.2> Para cada neurônio i, em ordem sorteada:',
  '             u_i ← Σ_j w_ij · v_j + b_i;    {b ≠ 0 só nos 0,5 s após uma ordem}',
  '             v_i ← sinal(u_i);              {se u_i = 0, v_i não muda}',
  '     Até que: 100 atualizações seguidas sem mudança;  {o tamanho de uma varredura}',
  ' <5> v_final ← v_atual;                  {ponto de equilíbrio}',
  ' <6> Se v_final está perto de uma das 3 formações (m ≥ 0,8): tropa formada;',
  '     senão (mistura ou formação invertida): falsa memória, e a tropa se perde;',
  'Fim {Algoritmo da tropa}'
];
// Passos destacados (índices das linhas acima), em sincronia com a rede real:
//   inicio  <2> e <3>: logo depois do golpe (o estado inicial x(0) é a tropa danificada);
//   passo   <4.2>: a cada atualização de neurônio, enquanto a rede ainda muda;
//   formada <5> e <6> (1ª linha): a rede parou perto de uma formação guardada;
//   falsa   <5> e <6> (senão): a rede parou fora delas.
export const GRUPOS_TROPA = { inicio: [3, 4], passo: [7, 8, 9], formada: [11, 12], falsa: [11, 13] };

// Folheto 12: o algoritmo de Schkoppe. Não cabe numa folha com o piso de 15 px: vai em duas
// páginas, a fase de operação e a fase de treinamento.
export const ALGORITMO_SCHKOPPE = [
  'Início {Algoritmo de Schkoppe – LVQ-1 durante a partida}',
  ' Fase de operação, a cada ameaça lançada:',
  ' <1> Apresentar a situação x e normalizar;',
  ' <2> Assumir os protótipos w(j) atuais;',
  ' <3> Executar as instruções:',
  '     <3.1> Calcular a distância euclidiana entre x e cada w(j);',
  '     <3.2> Declarar vencedor o protótipo j de menor distância;',
  '     <3.3> Com a probabilidade de exploração, escolher o tipo pela regra comum do jogo;',
  '           senão, usar a classe do vencedor entre as permitidas pelos intervalos;',
  ' <4> Lançar a ameaça desse tipo e guardar x;',
  ' Fase de treinamento, no impacto daquela ameaça:',
  ' <5> rótulo ← tipo da ameaça; resultado ← Erro, Bom ou Perfeito;',
  ' <6> Achar o vencedor j para o x guardado;',
  ' <7> Se Erro (ou Bom, com metade da taxa):',
  '         se classe(j) = rótulo: w(j) ← w(j) + η·(x − w(j));   {atrai}',
  '         senão:                 w(j) ← w(j) − η·(x − w(j));   {repele}',
  '     Se Perfeito e classe(j) = rótulo:',
  '                                w(j) ← w(j) − η·(x − w(j));   {repele}',
  ' <8> Diminuir η, sem passar do piso;',
  'Fim {Algoritmo de Schkoppe}'
];
// operacao: a fase de operação, acesa a cada ameaça lançada; treino: a de treinamento, a cada impacto.
export const GRUPOS_SCHKOPPE = { operacao: [1, 2, 3, 4, 5, 6, 7, 8, 9], treino: [10, 11, 12, 13, 14, 15, 16, 17, 18] };

export const FOLHETOS = [
  {
    n: 1, titulo: 'Capa', tituloNaFolha: 'Guararapes', largura: 'larga', xilo: 'capa',
    corpo: ['uma rede de Hopfield em formação de batalha.']
    // demonstração: a tropa em formação, balançando atrás do folheto (sem Espaço)
  },
  {
    n: 2, titulo: 'O desafio e a escolha das redes', largura: 'estreita',
    corpo: ['A tropa é uma rede de Hopfield.', 'O comandante inimigo é uma rede LVQ.']
  },
  {
    n: 3, titulo: 'A história I: o açúcar e a insurreição', largura: 'larga', xilo: 'lideres',
    corpo: ['1630: a WIC invade Pernambuco pelo açúcar.', '1644: Nassau é demitido; vêm impostos, confiscos e perseguições.',
      '1645: começa a Insurreição Pernambucana.']
  },
  {
    n: 4, titulo: 'A história II: a emboscada vira jogo', largura: 'larga',
    tabela: {
      cab: ['Na batalha, abril de 1648', 'No jogo'],
      linhas: [
        ['Mais de 4 mil soldados da WIC contra cerca de 2.200 rebeldes', 'o maior exército da época, sempre perto de vencer'],
        ['Schkoppe dispensa os batedores e entra no Boqueirão', 'a largada EMBOSCADA!'],
        ['Passagem estreita: só a linha de frente luta', 'no Boqueirão, inimigos em fila única'],
        ['Morros, manguezais e mata fechada', 'os trechos: o mangue acelera, a mata esconde o inimigo'],
        ['A fumaça dos mosquetes tira a visão', 'evento Fumaça de pólvora'],
        ['Uniformes pesados no calor tropical', 'evento Sol escaldante'],
        ['Schkoppe é ferido e os mercenários fogem', 'evento Mercenários fogem'],
        ['Os holandeses recuam até Recife', 'a rota termina em Recife']
      ]
    }
  },
  {
    n: 5, titulo: 'Memória associativa', largura: 'estreita',
    corpo: ['Recuperar o todo a partir de um pedaço.'],
    // golpe do tamanho de um Erro na linha de tiro; a rede se recompõe sozinha
    demo: { tipo: 'golpe', semente: 3, inimigo: 0, coluna: 4 }
  },
  {
    n: 6, titulo: 'Arquitetura e representação', largura: 'estreita',
    corpo: ['100 neurônios bipolares: +1 é soldado, −1 é vazio.', 'Rede recorrente, todos ligados a todos.',
      'W simétrica, diagonal zero.', 'Ativação: função sinal.'],
    // clicar num soldado (ou Espaço, que percorre alguns) mostra as 99 ligações dele
    demo: { tipo: 'ligacoes', roteiro: [44, 0, 27, 72, 99] }
  },
  {
    n: 7, titulo: 'Regra de Hebb e as formações', largura: 'larga',
    formulas: ['formula-hebb'],
    // W montada formação por formação (o próprio código de Hebb, com 1, 2 e 3 formações)
    demo: { tipo: 'hebb', intervalo: 1.8 }
  },
  {
    n: 8, titulo: 'Dinâmica, energia e o algoritmo da tropa', largura: 'larga',
    formulas: ['formula-atualizacao', 'formula-energia'],
    algoritmo: { linhas: ALGORITMO_TROPA, grupos: GRUPOS_TROPA },
    demo: { tipo: 'algoritmo', semente: 2, inimigo: 1, coluna: 4, espera: 0.6 }
  },
  {
    n: 9, titulo: 'A ordem é o limiar b', largura: 'estreita',
    corpo: ['A tecla do jogador liga o limiar b na direção da formação pedida, por até meio segundo.', 'Um golpe interrompe a ordem.'],
    // A, S e D em sequência (e as teclas A, S e D a qualquer momento neste folheto)
    demo: { tipo: 'ordens', inicio: 2, ordens: [[0.4, 0], [2.4, 1], [4.4, 2]] }
  },
  {
    n: 10, titulo: 'Limites e as duas derrotas', largura: 'estreita',
    corpo: ['Capacidade de cerca de 0,14·N padrões.', 'Falsas memórias: misturas e formações invertidas.',
      'Duas formas de perder: pela dinâmica ou pelo aprendizado.'],
    // golpe grande (50 soldados) que leva sempre a uma mistura; depois, erros seguidos gastando W
    demo: { tipo: 'falsa', semente: 3, linha: 4.5, coluna: 4.5, sigma: 3.0, tamanho: 50, pausa: 0.9, intervaloErro: 0.55 }
  },
  {
    n: 11, titulo: 'LVQ: escolhas e funcionamento', largura: 'estreita',
    corpo: ['Sigismund von Schkoppe é uma rede LVQ.', 'Entrada x: a situação da tropa, normalizada.',
      'Protótipos w(j) de três classes: mosqueteiros, granadeiros, artilharia.', 'Vencedor: o protótipo mais próximo.'],
    // uma partida do bot com fraqueza no Arco, adiantada sem desenhar até `ate` s, e depois ao vivo
    demo: { tipo: 'partida', semente: 1004, ate: 60 }
  },
  {
    n: 12, titulo: 'O algoritmo de Schkoppe', largura: 'larga',
    formulas: ['formula-lvq'],
    algoritmo: { linhas: ALGORITMO_SCHKOPPE, grupos: GRUPOS_SCHKOPPE, paginas: [[0, 10], [10, 20]] },
    paginas: 2,
    // a mesma partida do 11 (continua ao vivo) e a comparação com o LVQ desligado (50 + 50 partidas)
    demo: { tipo: 'partida', semente: 1004, ate: 60, comparar: { partidas: 50, semente: 1000 } }
  },
  {
    n: 13, titulo: 'Do conceito ao jogo, e como foi validado', largura: 'larga',
    tabela: {
      cab: ['No jogo', 'Na rede'], frac: 0.46,
      linhas: [
        ['A tropa', 'o vetor de estado v'],
        ['As três formações', 'as memórias guardadas por Hebb'],
        ['A ordem do jogador', 'o limiar b'],
        ['Um golpe inimigo', 'ruído: neurônios invertidos'],
        ['A tropa se recompondo', 'a dinâmica descendo a energia'],
        ['Um erro', 'desgaste dos pesos de W'],
        ['Um acerto perfeito', 'limpeza de parte do ruído em W'],
        ['Derrota', 'falsa memória ou memória apagada'],
        ['O comandante inimigo', 'a rede LVQ']
      ]
    },
    depois: ['Validado com mais de 120 testes automatizados e jogadores automáticos.']
  },
  {
    n: 14, titulo: 'Partida ao vivo', largura: 'estreita',
    opcoes: ['Jogar'],
    // Espaço, Enter ou o clique em "Jogar" abrem a partida normal; a tela final dela é o folheto 15
    demo: { tipo: 'jogar' }
  },
  { n: 15, titulo: 'Encerramento', largura: 'estreita', fim: true }
];

export const FORMULAS = ['formula-atualizacao', 'formula-energia', 'formula-hebb', 'formula-lvq'];
