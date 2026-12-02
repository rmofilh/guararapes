// Rede LVQ (Learning Vector Quantization, regra LVQ-1): o comandante holandês.
// Módulo puro: protótipos rotulados num espaço de "situações" normalizadas em [0, 1].

import { makeRng } from '../engine/random.js';

export class LVQ {
  // classes: número de classes; perClass: protótipos por classe; dim: tamanho do vetor.
  // lr0: taxa inicial; lrMin: piso; decay: atualizações para a taxa cair à metade.
  constructor({ classes = 3, perClass = 3, dim, rng = makeRng(1), lr0 = 0.3, lrMin = 0.03, decay = 40, tau = 0.15 }) {
    Object.assign(this, { classes, perClass, dim, lr0, lrMin, decay, tau });
    this.protos = [];
    for (let c = 0; c < classes; c++) for (let k = 0; k < perClass; k++)
      this.protos.push({ cls: c, w: Float64Array.from({ length: dim }, () => 0.25 + 0.5 * rng.next()) });
    this.updates = 0;                                  // atualizações feitas (controla a taxa)
    this.moved = new Float64Array(this.protos.length); // quanto cada protótipo andou recentemente
    this.last = null;                                  // última atualização (para a "lição")
    this.lastMove = this.protos.map(() => null);       // por protótipo: sinal e amostra da última mudança
  }

  static dist2(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return s; }

  // Índice do protótipo mais próximo de x.
  winner(x) {
    let best = 0, bd = Infinity;
    this.protos.forEach((p, i) => { const d = LVQ.dist2(x, p.w); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  classify(x) { return this.protos[this.winner(x)].cls; }

  // Menor distância² de x a cada classe.
  classDistances(x) {
    const d = Array(this.classes).fill(Infinity);
    for (const p of this.protos) d[p.cls] = Math.min(d[p.cls], LVQ.dist2(x, p.w));
    return d;
  }
  // Classes da mais próxima para a mais distante.
  ranking(x) { const d = this.classDistances(x); return [...d.keys()].sort((a, b) => d[a] - d[b]); }
  // Confiança em cada classe para a situação x (softmax das distâncias).
  confidence(x) {
    const d = this.classDistances(x), e = d.map(v => Math.exp(-v / this.tau)), s = e.reduce((a, b) => a + b, 0);
    return e.map(v => v / s);
  }

  // Taxa de aprendizado: cai com o número de atualizações, sem passar do piso.
  rate() { return Math.max(this.lrMin, this.lr0 / (1 + this.updates / this.decay)); }

  // Move o protótipo i: sign = +1 atrai para x, −1 repele. Mantém dentro de [0, 1].
  move(i, x, sign, scale = 1) {
    const p = this.protos[i], a = this.rate() * scale;
    let step = 0;
    for (let j = 0; j < this.dim; j++) {
      const nw = Math.min(1, Math.max(0, p.w[j] + sign * a * (x[j] - p.w[j])));
      step += (nw - p.w[j]) ** 2; p.w[j] = nw;
    }
    step = Math.sqrt(step);
    for (let k = 0; k < this.moved.length; k++) this.moved[k] *= 0.85;
    this.moved[i] += step;
    this.updates++;
    this.last = { i, sign, cls: p.cls, step };
    this.lastMove[i] = { sign, x: Float64Array.from(x) };
    return step;
  }

  // LVQ-1 com o resultado do impacto. label: tipo da ameaça; grade: 'Erro' | 'Bom' | 'Perfeito'.
  // Erro: vencedor da classe certa é atraído, de outra classe é repelido. Bom: idem com meia taxa.
  // Perfeito: vencedor da mesma classe é repelido (aquela situação não serve para esse tipo).
  train(x, label, grade) {
    const i = this.winner(x), same = this.protos[i].cls === label;
    if (grade === 'Erro') return this.move(i, x, same ? 1 : -1);
    if (grade === 'Bom') return this.move(i, x, same ? 1 : -1, 0.5);
    if (grade === 'Perfeito' && same) return this.move(i, x, -1);
    return 0;
  }

  // Protótipo que mais mudou recentemente (base da "lição aprendida").
  mostMoved() {
    let best = -1, bv = 1e-9;
    this.moved.forEach((v, i) => { if (v > bv) { bv = v; best = i; } });
    return best;
  }
}
