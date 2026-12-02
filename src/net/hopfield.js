// Rede de Hopfield discreta (neurônios ±1, atualização assíncrona).
// Módulo puro: não conhece o jogo, o tempo nem a tela.

import { makeRng } from '../engine/random.js';


export class HopfieldNet {
  // wearLimit: ruído RMS nos pesos em que a memória é dada como apagada (integridade 0).
  constructor(patterns, rng = makeRng(1), wearLimit = 0.1) {
    this.rng = rng;
    this.wearLimit = wearLimit;
    const N = patterns[0].length;
    this.N = N;
    this.patterns = patterns;

    // Regra de Hebb: W = (1/N) Σ p pᵀ, com diagonal zero.
    this.WH = new Float32Array(N * N);   // pesos limpos (Hebb)
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      if (i === j) continue;
      let s = 0; for (const p of patterns) s += p[i] * p[j];
      this.WH[i * N + j] = s / N;
    }
    this.WN = new Float32Array(N * N);   // ruído acumulado nos pesos (desgaste)
    this.W = Float32Array.from(this.WH); // pesos efetivos = WH + WN
    this.weightsVersion = 0;             // sobe a cada mudança em W

    this.v = Int8Array.from(patterns[0]); // estado: +1 soldado, −1 vazio
    this.b = new Float32Array(N);         // termo externo (a ordem)
    this.biasActive = false;
    this.perm = []; this.k = N;           // ordem aleatória da varredura assíncrona
    this.since = 0;                       // passos seguidos sem nenhuma mudança
    // Ouvinte opcional de cada atualização: onUpdate(i, antes, depois). Só observa: é chamado
    // depois da decisão e não muda nenhum valor nem a ordem dos sorteios (usado pelo desenho).
    this.onUpdate = null;
  }

  reset(state) {
    this.clearWear();
    this.v = Int8Array.from(state);
    this.biasActive = false;
    this.k = this.N; this.since = 0;
  }

  // ---------- Termo externo b ----------
  setBias(pattern, lambda) {
    for (let i = 0; i < this.N; i++) this.b[i] = lambda * pattern[i];
    this.biasActive = true;
    this.since = 0;
  }
  clearBias() { this.biasActive = false; }

  // ---------- Dinâmica ----------
  // Um passo assíncrono: um neurônio recalcula u = Σ W v + b e assume o sinal.
  step() {
    if (this.k >= this.N) { this.perm = this.rng.shuffle(this.N); this.k = 0; }
    this.updateNeuron(this.perm[this.k++]);
  }

  // Potencial do neurônio i: u = Σ_j W_ij v_j (+ b_i se a ordem estiver ativa).
  potential(i) {
    const N = this.N, W = this.W, v = this.v;
    let u = this.biasActive ? this.b[i] : 0;
    for (let j = 0; j < N; j++) u += W[i * N + j] * v[j];
    return u;
  }

  // Atualiza o neurônio i; empate (u = 0) mantém o valor atual. Devolve se mudou.
  updateNeuron(i) {
    const u = this.potential(i), v = this.v;
    const n = u > 0 ? 1 : u < 0 ? -1 : v[i];
    const before = v[i];
    if (n !== before) { v[i] = n; this.since = 0; }
    else this.since++;
    if (this.onUpdate) this.onUpdate(i, before, n);
    return n !== before;
  }

  // Uma varredura completa (N passos assíncronos).
  sweep() { for (let s = 0; s < this.N; s++) this.step(); }

  // Inverte neurônios (ruído no estado).
  flip(indices) {
    for (const i of indices) this.v[i] = -this.v[i];
    this.since = 0;
  }

  // Estável: nenhum neurônio mudou ao longo de `sweeps` varreduras completas.
  isStable(sweeps = 1) { return this.since >= this.N * sweeps; }

  // ---------- Medidas ----------
  // Sobreposição m = (1/N) Σ pᵢ vᵢ com a memória k: 1 = idêntico, −1 = inverso.
  overlap(k) {
    const p = this.patterns[k], v = this.v;
    let s = 0; for (let i = 0; i < this.N; i++) s += p[i] * v[i];
    return s / this.N;
  }

  // E = −½ vᵀWv − bᵀv
  energy() {
    const N = this.N, W = this.W, v = this.v, on = this.biasActive;
    let e = 0;
    for (let i = 0; i < N; i++) {
      let s = 0; for (let j = 0; j < N; j++) s += W[i * N + j] * v[j];
      e += -0.5 * v[i] * s - (on ? this.b[i] * v[i] : 0);
    }
    return e;
  }

  // ---------- Desgaste dos pesos ----------
  addWeightNoise(sd) {
    const N = this.N;
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
      const z = this.rng.gauss() * sd; this.WN[i * N + j] += z; this.WN[j * N + i] += z;
    }
    this.syncWeights();
  }
  healWeights(f) { for (let i = 0; i < this.WN.length; i++) this.WN[i] *= f; this.syncWeights(); }
  clearWear() { this.WN.fill(0); this.syncWeights(); }
  syncWeights() {
    for (let i = 0; i < this.W.length; i++) this.W[i] = this.WH[i] + this.WN[i];
    this.weightsVersion++;
  }

  // 1 = pesos limpos; cai para 0 quando o ruído RMS chega a wearLimit.
  wearRms() {
    let s = 0; for (const w of this.WN) s += w * w;
    return Math.sqrt(s / (this.N * this.N - this.N));
  }
  integrity() { return Math.max(0, 1 - this.wearRms() / this.wearLimit); }
}
