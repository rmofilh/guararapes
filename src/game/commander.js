// Sigismund von Schkoppe, o comandante holandês: usa a rede LVQ para escolher o TIPO da
// próxima ameaça a partir da situação da tropa. Puro: não conhece tela nem relógio de parede.

import { LVQ_CFG, DUR } from '../config.js';
import { LVQ } from '../net/lvq.js';
import { ENEMIES } from '../net/formations.js';
import { defaultPickType } from './spawner.js';
import { eventAt, modsAt } from './events.js';

export const BOQUEIRAO_END = 20;   // o LVQ só passa a agir depois do Boqueirão

// Vetor de situação (8 valores em [0, 1]).
export const FEATURES = ['alvo: linha de tiro', 'alvo: cunha', 'alvo: ordem dispersa',
  'prontidão', 'ruído', 'integridade', 'tempo desde a última ordem', 'visibilidade reduzida'];
export const DIM = FEATURES.length;

// target: formação pedida; ms: sobreposições com as 3 formações; integrity: 0..1;
// sinceOrder: segundos desde a última ordem; lowVis: mata ou fumaça.
export function situation({ target, ms, integrity, sinceOrder, lowVis }) {
  const x = new Float64Array(DIM);
  x[target] = 1;
  x[3] = (ms[target] + 1) / 2;
  x[4] = Math.max(0, (1 - Math.max(...ms)) / 2);
  x[5] = Math.max(0, Math.min(1, integrity));
  x[6] = Math.min(3, Math.max(0, sinceOrder)) / 3;
  x[7] = lowVis ? 1 : 0;
  return x;
}

export const makeLVQ = rng => new LVQ({ classes: 3, dim: DIM, rng, ...LVQ_CFG });

// Probabilidade de exploração (tipo aleatório): 1 no Boqueirão, depois cai de start a end;
// 0 durante a "Ordem de Schkoppe". Com o LVQ desligado, sempre 1.
export function exploration(t, agenda, enabled = true) {
  if (!enabled || t < BOQUEIRAO_END) return 1;
  if (modsAt(agenda, t).explore0) return 0;
  const k = Math.min(1, (t - BOQUEIRAO_END) / (DUR - BOQUEIRAO_END));
  return LVQ_CFG.explore.start + (LVQ_CFG.explore.end - LVQ_CFG.explore.start) * k;
}

// Escolhe o tipo: explora (sorteio atual) ou usa a classe mais próxima PERMITIDA pelas regras.
export function chooseType(lvq, x, spec, rng, explore) {
  if (rng.next() < explore) return { type: defaultPickType(rng, spec.last, spec.allowed), by: 'acaso' };
  const type = lvq.ranking(x).find(c => spec.allowed.includes(c));
  return { type, by: 'Schkoppe' };
}

// ---------- "Lição aprendida": frase a partir do protótipo que mais mudou ----------
const FORM = ['linha de tiro', 'cunha de assalto', 'ordem dispersa'];
const PHRASES = [
  ...FORM.map(n => [`contra a ${n}`, `quando a tropa não está em ${n}`]),
  ['mesmo com a tropa formada', 'antes de a tropa ficar pronta'],
  ['quando a tropa está desorganizada', 'contra a tropa bem organizada'],
  ['mesmo com a memória intacta', 'quando a memória da tropa está desgastada'],
  ['quando a tropa fica muito tempo parada', 'logo depois de uma troca de formação'],
  ['na mata e na fumaça', 'em campo aberto']
];
// Atraído (o tipo pegou a tropa): "X funciona <onde o protótipo está>".
// Repelido (a tropa venceu o tipo): "X não funciona <na situação da amostra>".
const MEANINGFUL = [0, 1, 2, 3, 6, 7];   // características que a frase da amostra sabe descrever bem
export function lesson(lvq) {
  const i = lvq.mostMoved();
  if (i < 0) return null;
  const p = lvq.protos[i], mv = lvq.lastMove[i], enemy = ENEMIES[p.cls], plural = enemy.endsWith('s');
  if (mv && mv.sign < 0) {
    let best = MEANINGFUL[0], bd = -1;
    for (const j of MEANINGFUL) { const d = j < 3 ? (mv.x[j] > 0.5 ? 0.5 : 0) : Math.abs(mv.x[j] - 0.5); if (d > bd) { bd = d; best = j; } }
    const phrase = PHRASES[best][mv.x[best] >= 0.5 ? 0 : 1];
    return { text: `Schkoppe aprendeu: ${enemy} não ${plural ? 'funcionam' : 'funciona'} ${phrase}`, cls: p.cls, feature: best, sign: -1 };
  }
  const others = lvq.protos.filter(q => q.cls !== p.cls);
  let best = 0, bd = -1;
  for (let j = 0; j < DIM; j++) {
    const mean = others.reduce((s, q) => s + q.w[j], 0) / others.length, d = p.w[j] - mean;
    if (Math.abs(d) > bd) { bd = Math.abs(d); best = j; }
  }
  const mean = others.reduce((s, q) => s + q.w[best], 0) / others.length;
  const phrase = PHRASES[best][p.w[best] >= mean ? 0 : 1];
  return { text: `Schkoppe aprendeu: ${enemy} ${plural ? 'funcionam' : 'funciona'} ${phrase}`, cls: p.cls, feature: best, sign: 1 };
}

export { eventAt };
