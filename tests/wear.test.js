import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WEAR, GRADE } from '../src/config.js';
import { N, PATTERNS } from '../src/net/formations.js';
import { newNet, quietGame } from './helpers.js';

function assertSymZeroDiag(WN) {
  for (let i = 0; i < N; i++) {
    assert.equal(WN[i * N + i], 0);
    for (let j = i + 1; j < N; j++) assert.equal(WN[i * N + j], WN[j * N + i]);
  }
}

// Impacto que com certeza é Erro: a tropa está numa formação diferente da pedida
// (|m| ≤ MAX_CROSS_OVERLAP, bem abaixo do limite de "Bom").
function forceError(g) {
  const k = g.state.target, enemy = (k + 1) % 3;
  g.net.v = Int8Array.from(PATTERNS[k]);
  assert.ok(g.net.overlap(enemy) < GRADE.bom);
  return g.impact({ type: enemy, col: 4 });
}

test('depois de erros, o ruído nos pesos continua simétrico e com diagonal zero', () => {
  const g = quietGame(5);
  for (let e = 0; e < 4; e++) assert.equal(forceError(g), 'Erro');
  assertSymZeroDiag(g.net.WN);
  assertSymZeroDiag(g.net.W);
  assert.ok(g.net.wearRms() > 0);
});

test('a cura por acerto Perfeito reduz o ruído na proporção configurada', () => {
  const g = quietGame(6);
  forceError(g); forceError(g);
  const before = g.net.wearRms(), WN0 = Float32Array.from(g.net.WN);
  g.net.v = Int8Array.from(PATTERNS[0]);
  assert.equal(g.impact({ type: 0, col: 4 }), 'Perfeito');
  assert.ok(Math.abs(g.net.wearRms() - before * WEAR.heal) < 1e-6);
  for (let i = 0; i < WN0.length; i += 97) assert.ok(Math.abs(g.net.WN[i] - WN0[i] * WEAR.heal) < 1e-7);
});

test('integridade: 1 sem desgaste, cai a cada erro sem acertos no meio e nunca fica abaixo de 0', () => {
  const net = newNet(3);
  assert.equal(net.integrity(), 1);
  const g = quietGame(7);
  assert.equal(g.net.integrity(), 1);
  let prev = 1;
  for (let e = 0; e < 40; e++) {
    forceError(g);
    const it = g.net.integrity();
    assert.ok(it >= 0);
    if (prev > 0) assert.ok(it < prev, `erro ${e}: ${prev} → ${it}`);
    prev = it;
  }
  assert.equal(prev, 0);
});

test('reiniciar a partida zera o desgaste', () => {
  const g = quietGame(8);
  for (let e = 0; e < 3; e++) forceError(g);
  assert.ok(g.net.integrity() < 1);
  g.restart(99);
  assert.equal(g.net.wearRms(), 0);
  assert.equal(g.net.integrity(), 1);
  assert.equal(g.state.integrity, 1);
  for (let i = 0; i < g.net.W.length; i++) assert.equal(g.net.W[i], g.net.WH[i]);
});
