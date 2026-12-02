import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRADE, DMG } from '../src/config.js';
import { N, SIDE, PATTERNS, MAX_CROSS_OVERLAP } from '../src/net/formations.js';
import { gradeFor, flipsFor, pickNear, HIT_SIGMA } from '../src/game/battle.js';
import { makeRng } from '../src/engine/random.js';
import { quietGame, hamming, withFlips } from './helpers.js';

const EPS = 1e-9;

test('limites das notas: logo abaixo, exatamente em e logo acima de cada limite de m', () => {
  assert.equal(gradeFor(GRADE.perfeito - EPS), 'Bom');
  assert.equal(gradeFor(GRADE.perfeito), 'Perfeito');
  assert.equal(gradeFor(GRADE.perfeito + EPS), 'Perfeito');
  assert.equal(gradeFor(GRADE.bom - EPS), 'Erro');
  assert.equal(gradeFor(GRADE.bom), 'Bom');
  assert.equal(gradeFor(GRADE.bom + EPS), 'Bom');
  assert.equal(gradeFor(1), 'Perfeito');
  assert.equal(gradeFor(-1), 'Erro');
  // Com a rede de verdade: m = 1 − 2k/N para k soldados fora do lugar.
  const g = quietGame(1);
  const cases = [[5, 'Perfeito'], [6, 'Bom'], [22, 'Bom'], [23, 'Erro']];
  for (const [k, want] of cases) {
    g.net.v = withFlips(PATTERNS[1], [...Array(k).keys()]);
    assert.equal(gradeFor(g.net.overlap(1)), want, `k=${k}, m=${g.net.overlap(1)}`);
  }
});

test('quantidade de dano: inverte exatamente os neurônios configurados (Perfeito nenhum)', () => {
  const g = quietGame(2);
  const setups = [
    ['Perfeito', () => Int8Array.from(PATTERNS[2])],
    ['Bom', () => withFlips(PATTERNS[2], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9])],   // m = 0,8
    ['Erro', () => Int8Array.from(PATTERNS[0])]                              // m = m(p₀, p₂), pequeno
  ];
  for (let rep = 0; rep < 20; rep++) for (const [want, make] of setups) {
    g.net.v = make();
    const before = Int8Array.from(g.net.v);
    assert.equal(g.impact({ type: 2, col: 1 + (rep % 8) }), want);
    assert.equal(hamming(before, g.net.v), flipsFor(want));
  }
  assert.equal(flipsFor('Perfeito'), 0);
  assert.equal(flipsFor('Bom'), DMG.bom);
  assert.equal(flipsFor('Erro'), DMG.erro);
});

test('dano localizado: os neurônios atingidos ficam bem mais perto do impacto que num sorteio uniforme', () => {
  const rng = makeRng(77);
  const dist = (i, r0, c0) => Math.hypot(((i / SIDE) | 0) - r0, (i % SIDE) - c0);
  for (const n of [DMG.bom, DMG.erro]) for (let type = 0; type < 3; type++) {
    let near = 0, unif = 0;
    for (let t = 0; t < 300; t++) {
      const r0 = type === 2 ? 1 + rng.next() * 6 : 0, c0 = 1 + rng.int(8);
      const hit = pickNear(r0, c0, HIT_SIGMA[type], n, rng);
      assert.equal(new Set(hit).size, n);
      near += hit.reduce((s, i) => s + dist(i, r0, c0), 0) / n;
      const u = rng.shuffle(N).slice(0, n);
      unif += u.reduce((s, i) => s + dist(i, r0, c0), 0) / n;
    }
    assert.ok(near < 0.8 * unif, `n=${n} tipo=${type}: ${(near / 300).toFixed(2)} vs uniforme ${(unif / 300).toFixed(2)}`);
  }
});

test('formações diferentes ficam bem abaixo do limite de "Bom" (Erro garantido nos testes)', () => {
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (a !== b) {
    const m = PATTERNS[a].reduce((s, x, i) => s + x * PATTERNS[b][i], 0) / N;
    assert.ok(Math.abs(m) <= MAX_CROSS_OVERLAP && m < GRADE.bom);
  }
});

test('interrupção da ordem: um golpe com dano desliga a ordem em curso', () => {
  const g = quietGame(3);
  assert.ok(g.giveOrder(1));
  assert.ok(g.net.biasActive);
  g.net.v = Int8Array.from(PATTERNS[0]);
  assert.equal(g.impact({ type: 2, col: 4 }), 'Erro');
  assert.equal(g.net.biasActive, false);
  assert.equal(g.state.orderUntil, -1);
  // Bom também tem dano e também interrompe.
  g.state.cool = 0;
  assert.ok(g.giveOrder(1));
  g.net.v = withFlips(PATTERNS[2], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(g.impact({ type: 2, col: 4 }), 'Bom');
  assert.equal(g.net.biasActive, false);
});

test('placar: acerto aumenta o combo e Erro zera o combo', () => {
  const g = quietGame(4);
  g.net.v = Int8Array.from(PATTERNS[0]);
  g.impact({ type: 0, col: 4 });
  g.net.v = Int8Array.from(PATTERNS[0]);
  g.impact({ type: 0, col: 4 });
  assert.equal(g.state.combo, 2);
  g.net.v = withFlips(PATTERNS[0], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(g.impact({ type: 0, col: 4 }), 'Bom');
  assert.equal(g.state.combo, 3);
  assert.equal(g.state.best, 3);
  const score = g.state.score;
  assert.ok(score > 0);
  g.net.v = Int8Array.from(PATTERNS[1]);
  assert.equal(g.impact({ type: 0, col: 4 }), 'Erro');
  assert.equal(g.state.combo, 0);
  assert.equal(g.state.best, 3);
  assert.equal(g.state.score, score);
});
