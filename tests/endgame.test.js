import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DUR, COLLAPSE_M } from '../src/config.js';
import { PATTERNS, N } from '../src/net/formations.js';
import { LOSS } from '../src/game/battle.js';
import { quietGame, playingGame, perfectBot, neg, DT } from './helpers.js';

// Estado misto sign(p0 + p1 + p2): atrator espúrio clássico (m ≈ 0,5 com cada formação).
const MIX = Int8Array.from({ length: N }, (_, i) => Math.sign(PATTERNS[0][i] + PATTERNS[1][i] + PATTERNS[2][i]));

const run = (g, secs) => { for (let t = 0; t < secs && g.state.mode === 'play'; t += DT) g.update(DT); };

test('falsa memória: derrota com a rede estável, sem ordem e maior m positiva abaixo do limite', () => {
  const g = quietGame(1);
  g.net.v = Int8Array.from(MIX); g.net.since = 0;
  assert.ok(Math.max(...[0, 1, 2].map(k => g.net.overlap(k))) < COLLAPSE_M);
  run(g, 3);
  assert.equal(g.state.mode, 'over');
  assert.equal(g.state.loss, 'falsa');
  assert.equal(g.state.reason, LOSS.falsa.text);
  assert.equal(g.net.biasActive, false);
});

test('sem derrota antes da hora: nem com ordem ativa nem com a rede ainda mudando', () => {
  const g = quietGame(2);
  // Ordem ativa, rede "estável" e longe das memórias: não pode perder.
  g.net.v = Int8Array.from(MIX);
  g.net.setBias(PATTERNS[1], 1.3);
  g.net.since = 10 * N;
  g.checkCollapse();
  assert.equal(g.state.mode, 'play');
  // Sem ordem, mas a rede acabou de mudar: também não.
  g.net.clearBias();
  g.net.since = 0;
  g.checkCollapse();
  assert.equal(g.state.mode, 'play');
  // Logo antes de completar o tempo de estabilidade: ainda não.
  g.net.since = Math.ceil(1.2 * N) - 1;
  g.checkCollapse();
  assert.equal(g.state.mode, 'play');
  g.net.since = Math.ceil(1.2 * N);
  g.checkCollapse();
  assert.equal(g.state.mode, 'over');
});

test('formação invertida e estável conta como derrota', () => {
  for (let k = 0; k < 3; k++) {
    const g = quietGame(10 + k);
    g.net.v = neg(PATTERNS[k]); g.net.since = 0;
    run(g, 3);
    assert.equal(g.state.mode, 'over');
    assert.equal(g.state.loss, 'invertida');
  }
});

test('memória zerada: integridade em zero leva à derrota, com mensagem diferente da falsa memória', () => {
  const g = quietGame(4);
  let n = 0;
  while (g.state.mode === 'play' && n++ < 200) {
    g.net.v = Int8Array.from(PATTERNS[0]);
    g.impact({ type: 1, col: 4 });           // Erro garantido
  }
  assert.equal(g.state.mode, 'over');
  assert.equal(g.state.loss, 'memoria');
  assert.equal(g.net.integrity(), 0);
  assert.equal(g.state.reason, LOSS.memoria.text);
  assert.notEqual(LOSS.memoria.text, LOSS.falsa.text);
  assert.notEqual(LOSS.memoria.title, LOSS.falsa.title);
});

test('vitória: só aos 120 s e só quando não resta ameaça em campo', () => {
  // Partida inteira com o jogador perfeito.
  const g = playingGame(5);
  let sawLate = false;
  while (g.state.mode === 'play') {
    perfectBot(g);
    g.update(DT);
    if (g.state.mode === 'win') break;
    if (g.state.t >= DUR && (g.state.threats.length || g.state.pending)) sawLate = true;
  }
  assert.equal(g.state.mode, 'win');
  assert.ok(g.state.t >= DUR);
  assert.equal(g.state.threats.length, 0);

  // Aos 120 s com uma ameaça ainda descendo: espera o impacto.
  const h = quietGame(6);
  h.state.t = DUR - 0.5;
  h.net.v = Int8Array.from(PATTERNS[0]);
  h.state.threats.push({ type: 0, col: 4, t0: DUR - 1, t1: DUR + 0.4, visibleFrom: DUR - 1 });
  run(h, 0.6);
  assert.equal(h.state.mode, 'play', 'ainda há ameaça em campo');
  assert.ok(h.state.t >= DUR);
  run(h, 0.5);
  assert.equal(h.state.mode, 'win');
  assert.ok(h.state.t >= DUR + 0.4);
  void sawLate;
});
