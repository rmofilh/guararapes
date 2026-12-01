import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playingGame, perfectBot, DT } from './helpers.js';

test('desempenho: um passo de simulação (com a rede) leva em média menos de 2 ms', () => {
  const g = playingGame(1);
  for (let i = 0; i < 300; i++) { perfectBot(g); g.update(DT); }   // aquecimento
  const n = 3000;
  const t0 = performance.now();
  for (let i = 0; i < n && g.state.mode === 'play'; i++) { perfectBot(g); g.update(DT); g.state.events.length = 0; }
  const ms = (performance.now() - t0) / n;
  assert.ok(ms < 2, `${ms.toFixed(3)} ms por passo`);
  console.log(`# média por passo: ${ms.toFixed(3)} ms`);
});
