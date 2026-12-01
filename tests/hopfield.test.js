import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PATTERNS, N, MAX_CROSS_OVERLAP } from '../src/net/formations.js';
import { LAMBDA } from '../src/config.js';
import { makeRng } from '../src/engine/random.js';
import { newNet, neg, flipK, hamming } from './helpers.js';

const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };

test('memórias: N valores ±1 e sobreposição entre formações diferentes dentro do limite', () => {
  for (const p of PATTERNS) {
    assert.equal(p.length, N);
    for (const x of p) assert.ok(x === 1 || x === -1);
  }
  for (let a = 0; a < PATTERNS.length; a++) for (let b = a + 1; b < PATTERNS.length; b++)
    assert.ok(Math.abs(dot(PATTERNS[a], PATTERNS[b]) / N) <= MAX_CROSS_OVERLAP + 1e-12, `m(${a},${b})`);
});

test('pesos limpos: W simétrica, diagonal zero e igual à regra de Hebb (1/N)·Σ p·pᵀ', () => {
  const net = newNet();
  for (let i = 0; i < N; i++) {
    assert.equal(net.W[i * N + i], 0);
    for (let j = 0; j < N; j++) {
      assert.equal(net.W[i * N + j], net.W[j * N + i]);
      if (i === j) continue;
      let h = 0; for (const p of PATTERNS) h += p[i] * p[j];
      assert.ok(Math.abs(net.W[i * N + j] - h / N) < 1e-6);
    }
  }
});

test('pontos fixos: com pesos limpos e b = 0, cada formação não muda numa varredura', () => {
  const net = newNet();
  for (const p of PATTERNS) {
    net.reset(p);
    net.sweep();
    assert.equal(hamming(net.v, p), 0);
    assert.ok(net.isStable(1));
  }
});

test('energia nunca aumenta nas atualizações assíncronas com b fixo', () => {
  const rng = makeRng(42);
  for (let trial = 0; trial < 60; trial++) {
    const net = newNet(trial + 1);
    if (trial % 3 === 1) net.addWeightNoise(0.03);              // também com pesos desgastados
    net.v = Int8Array.from({ length: N }, () => (rng.next() < 0.5 ? 1 : -1));
    if (trial % 2) net.setBias(PATTERNS[rng.int(3)], LAMBDA * rng.next()); else net.clearBias();
    let e = net.energy();
    for (let s = 0; s < 500; s++) {
      net.step();
      const e2 = net.energy();
      assert.ok(e2 <= e + 1e-6, `trial ${trial}, passo ${s}: ${e} → ${e2}`);
      e = e2;
    }
  }
});

test('empate: com potencial u exatamente 0, o neurônio mantém o valor', () => {
  const net = newNet();
  net.W.fill(0); net.clearBias();
  const rng = makeRng(3);
  net.v = Int8Array.from({ length: N }, () => (rng.next() < 0.5 ? 1 : -1));
  const before = Int8Array.from(net.v);
  for (let i = 0; i < N; i++) {
    assert.equal(net.potential(i), 0);
    assert.equal(net.updateNeuron(i), false);
  }
  assert.equal(hamming(net.v, before), 0);
  // Empate também quando b cancela exatamente a soma dos pesos.
  const net2 = newNet();
  net2.reset(PATTERNS[1]);
  net2.W.fill(0); net2.b.fill(0); net2.biasActive = true;
  assert.equal(net2.updateNeuron(7), false);
  assert.equal(net2.v[7], PATTERNS[1][7]);
});

test('recuperação: até 20 neurônios invertidos voltam à formação em ≥ 99% de 200 tentativas', () => {
  const rng = makeRng(2024);
  let ok = 0;
  for (let trial = 0; trial < 200; trial++) {
    const net = newNet(trial + 100);
    const k = trial % PATTERNS.length, p = PATTERNS[k];
    net.reset(p);
    net.v = flipK(p, trial % 2 ? 20 : 1 + rng.int(20), rng);   // metade com exatamente 20
    for (let s = 0; s < 10 && !net.isStable(1); s++) net.sweep();
    if (hamming(net.v, p) === 0) ok++;
  }
  assert.ok(ok >= 198, `${ok}/200`);
});

test('ordem: de qualquer formação, o termo b leva à formação-alvo em no máximo 2 varreduras', () => {
  for (let from = 0; from < 3; from++) for (let to = 0; to < 3; to++) {
    if (from === to) continue;
    for (let seed = 1; seed <= 25; seed++) {
      const net = newNet(seed);
      net.reset(PATTERNS[from]);
      net.setBias(PATTERNS[to], LAMBDA);
      net.sweep(); net.sweep();
      assert.equal(hamming(net.v, PATTERNS[to]), 0, `${from}→${to}, semente ${seed}`);
    }
  }
});

test('sobreposição: m(p, p) = 1 e m(p, −p) = −1', () => {
  const net = newNet();
  for (let k = 0; k < PATTERNS.length; k++) {
    net.v = Int8Array.from(PATTERNS[k]);
    assert.equal(net.overlap(k), 1);
    net.v = neg(PATTERNS[k]);
    assert.equal(net.overlap(k), -1);
  }
});
