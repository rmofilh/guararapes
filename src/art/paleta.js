// Paleta, tons de pele e fichas dos personagens (skill arte-guararapes, seções 2 e 5).
// Camada só de desenho: nada aqui toca a rede, as regras ou os tempos.

export const C = {
  tinta: '#1E1A16', papel: '#EFE3C8', sombra: '#E6D8B8',
  urucum: '#B8321F', ocre: '#D9A441', anil: '#2C5A73', mata: '#2F5D3A',
  couro: '#8B5A2B', terra: '#A4532F', lama: '#5E4A36',
  laranja: '#E07A1F', couroClaro: '#C9A46A', aco: '#A3A39C', bronze: '#B0813A'
};

export const PALETA = [
  { nome: 'tinta', hex: C.tinta, uso: 'todo contorno, texto, entalhe' },
  { nome: 'papel', hex: C.papel, uso: 'fundo base, folhetos' },
  { nome: 'papel sombra', hex: C.sombra, uso: 'painéis, algodão cru, meias' },
  { nome: 'urucum', hex: C.urucum, uso: 'terço de Camarão; perigo e erro' },
  { nome: 'ocre', hex: C.ocre, uso: 'terço de Henrique Dias; Perfeito, ouro' },
  { nome: 'anil', hex: C.anil, uso: 'terço de Vidal; peso negativo em W' },
  { nome: 'mata', hex: C.mata, uso: 'vegetação, sucesso' },
  { nome: 'couro', hex: C.couro, uso: 'gibões, cabos, coronhas' },
  { nome: 'terra vermelha', hex: C.terra, uso: 'chão do Boqueirão' },
  { nome: 'lama', hex: C.lama, uso: 'mangue' },
  { nome: 'laranja da WIC', hex: C.laranja, uso: 'exclusivo do inimigo', inimigo: true },
  { nome: 'couro claro', hex: C.couroClaro, uso: 'colete de couro holandês' },
  { nome: 'aço', hex: C.aco, uso: 'morriões, lâminas, canos' },
  { nome: 'bronze', hex: C.bronze, uso: 'exclusivo do canhão', inimigo: true }
];

// Tons de pele por grupo (cada soldado sorteia um e o mantém pela partida inteira).
export const PELES = {
  vidal: ['#D9AE8E', '#C89B7B', '#B07F5E', '#A87556'],
  henrique: ['#6B4530', '#5C3A28', '#4A2E22', '#3E271D'],
  camarao: ['#A06B47', '#9B6644', '#8A5A3C', '#7A4E33'],
  wic: ['#F0C8A8', '#E2B89A', '#D4A383']
};

// Os terços, na ordem das formações (índice = formação = tecla A, S, D).
export const TERCOS = [
  { id: 'vidal', sprite: 'terco-vidal', tecla: 'A', formacao: 'linha de tiro', nome: 'Terço de Vidal de Negreiros',
    arma: 'espingarda', cor: C.anil, peles: PELES.vidal, retrato: 'retrato-vidal', lider: 'André Vidal de Negreiros',
    silhueta: 'aba larga · gibão de couro · bandoleira com cargas · faixa anil · espingarda ao ombro' },
  { id: 'henrique', sprite: 'terco-henrique-dias', tecla: 'S', formacao: 'cunha de assalto', nome: 'Terço de Henrique Dias',
    arma: 'facão', cor: C.ocre, peles: PELES.henrique, retrato: 'retrato-henrique-dias', lider: 'Henrique Dias',
    silhueta: 'chapéu de copa · camisa de algodão cru · faixa ocre · facão erguido' },
  { id: 'camarao', sprite: 'terco-camarao', tecla: 'D', formacao: 'ordem dispersa', nome: 'Terço de Camarão',
    arma: 'arco e flecha', cor: C.urucum, peles: PELES.camarao, retrato: 'retrato-camarao', lider: 'Antônio Filipe Camarão',
    silhueta: 'cabelo em cuia · diadema de penas · pintura de jenipapo · tanga · arco erguido' }
];

// Os inimigos, na ordem dos tipos de ameaça do jogo (índice = formação que os vence).
export const INIMIGOS = [
  { id: 'granadeiro', sprite: 'inimigo-granadeiro', nome: 'Granadeiros', vencido: 'espingarda (A)',
    silhueta: 'morrião · bolsa de granadas a tiracolo · granada com pavio aceso erguida' },
  { id: 'mosqueteiro', sprite: 'inimigo-mosqueteiro', nome: 'Mosqueteiros', vencido: 'facão (S)',
    silhueta: 'morrião com crista · mosquete no ombro · forquilha na outra mão' },
  { id: 'artilharia', sprite: 'inimigo-artilharia', nome: 'Artilharia', vencido: 'arco (D)',
    silhueta: 'canhão de bronze num reparo de madeira · dois artilheiros atrás' }
];

export const RETRATOS = [
  { sprite: 'retrato-vidal', nome: 'André Vidal de Negreiros', papel: 'cartão de ordem A' },
  { sprite: 'retrato-henrique-dias', nome: 'Henrique Dias', papel: 'cartão de ordem S' },
  { sprite: 'retrato-camarao', nome: 'Antônio Filipe Camarão', papel: 'cartão de ordem D' },
  { sprite: 'retrato-schkoppe', nome: 'Sigismund von Schkoppe', papel: 'evento e painel do LVQ' }
];

export const CHAOS = [
  { id: 'boqueirao', sprite: 'chao-boqueirao', nome: 'Boqueirão' },
  { id: 'campo', sprite: 'chao-campo', nome: 'Campo aberto' },
  { id: 'mata', sprite: 'chao-mata', nome: 'Mata fechada' },
  { id: 'mangue', sprite: 'chao-mangue', nome: 'Mangue' },
  { id: 'recife', sprite: 'chao-recife', nome: 'Chegada a Recife' }
];

// Tamanho real de jogo (decisão do autor): o soldado tem ~1,15× o passo da grade da tropa,
// entre 16 e 22 px; o inimigo, 1,75× o soldado (a artilharia é mais larga, na mesma escala).
export const passoDaTropa = H => 0.6 * 22 * (H / 720);   // = layout.js, troop.pitch
export const larguraSoldado = H => Math.max(16, Math.min(22, 1.15 * passoDaTropa(H)));
export const larguraInimigo = (H, sprite) => 1.75 * larguraSoldado(H) * (sprite === 'inimigo-artilharia' ? 80 / 48 : 1);
