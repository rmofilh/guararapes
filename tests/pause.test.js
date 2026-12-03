import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIRST_IMPACT } from '../src/config.js';
import { createGame } from '../src/game/battle.js';
import { playingGame, perfectBot, DT } from './helpers.js';

// Fotografia de tudo o que a pausa deve congelar.
const snap = g => JSON.stringify({
  s: { ...g.state, events: undefined, paused: undefined, pauseSel: undefined },
  v: [...g.net.v], b: [...g.net.b], bias: g.net.biasActive, since: g.net.since, k: g.net.k,
  wn: g.net.wearRms(),
  lvq: g.lvq.protos.map(p => [...p.w]), lvqN: g.lvq.updates
});

function advance(g, secs, bot = perfectBot) {
  for (let t = 0; t < secs; t += DT) { if (g.state.mode === 'play' && !g.state.paused) bot(g); g.update(DT); }
}

test('na pausa, muitos passos não mudam relógio, rede, ameaças nem progresso', () => {
  const g = playingGame(3);
  advance(g, 30);
  g.giveOrder((g.state.target + 1) % 3);      // rede no meio de uma troca, ordem ativa
  advance(g, 0.1, () => {});
  assert.ok(g.state.threats.length > 0);
  g.togglePause();
  assert.equal(g.state.paused, true);
  const before = snap(g);
  for (let i = 0; i < 2000; i++) g.update(DT);
  assert.equal(snap(g), before);
});

test('a largada também congela na pausa', () => {
  const g = createGame({ seed: 2 });
  g.start(2);
  g.update(0.5);
  g.togglePause();
  for (let i = 0; i < 500; i++) g.update(DT);
  assert.equal(g.state.mode, 'intro');
  assert.equal(g.state.introT, 0.5);
});

test('ordens do jogador são ignoradas durante a pausa', () => {
  const g = playingGame(4);
  advance(g, 10);
  const target = g.state.target, bias = g.net.biasActive;
  g.togglePause();
  const before = snap(g);
  for (let k = 0; k < 3; k++) assert.equal(g.giveOrder(k), false);
  assert.equal(g.state.target, target);
  assert.equal(g.net.biasActive, bias);
  assert.equal(snap(g), before);
});

test('ao retomar, a partida continua do ponto exato em que parou', () => {
  const a = playingGame(11), b = playingGame(11);
  advance(a, 40); advance(b, 40);
  a.togglePause();
  for (let i = 0; i < 1500; i++) a.update(DT);
  a.togglePause();
  assert.equal(a.state.paused, false);
  assert.equal(snap(a), snap(b));
  advance(a, 30); advance(b, 30);
  assert.equal(snap(a), snap(b));
});

test('reiniciar zera tempo, pontos, combo, desgaste, rota e ameaças', () => {
  const g = playingGame(5);
  advance(g, 50, () => {});            // sem ordens: erros, desgaste, derrota
  advance(g, 1);
  assert.ok(g.state.stats.e > 0 || g.state.mode === 'over');
  g.togglePause();
  g.restart(77);
  const s = g.state;
  assert.equal(s.mode, 'intro');
  assert.equal(s.paused, false);
  assert.equal(s.t, 0); assert.equal(s.introT, 0);
  assert.equal(s.score, 0); assert.equal(s.combo, 0); assert.equal(s.best, 0);
  assert.deepEqual(s.stats, { p: 0, b: 0, e: 0 });
  assert.equal(g.net.wearRms(), 0); assert.equal(s.integrity, 1);
  assert.equal(s.progress, 0); assert.equal(s.segId, '');
  assert.deepEqual(s.threats, []);
  assert.equal(s.pending.t1, FIRST_IMPACT);
  assert.equal(s.loss, ''); assert.equal(s.target, 0);
  assert.equal(g.net.biasActive, false);
  assert.equal(g.net.overlap(0), 1);
  assert.equal(g.lvq.updates, 0);                  // o comandante esquece o que aprendeu
  // E a partida reiniciada é igual a uma nova com a mesma semente.
  const fresh = createGame({ seed: 77 }); fresh.start(77);
  assert.equal(snap(g), snap(fresh));
});

test('menu inicial pela pausa: só com a partida pausada (largada ou combate), e a partida seguinte é a mesma', () => {
  const g = playingGame(6);
  advance(g, 8);
  g.toMenu();
  assert.equal(g.state.mode, 'play', 'saiu da partida sem pausa');
  g.giveOrder((g.state.target + 1) % 3);   // no meio de uma ordem, com o limiar ligado
  advance(g, 0.1, () => {});
  g.togglePause();
  g.toMenu();
  assert.equal(g.state.mode, 'menu'); assert.equal(g.state.paused, false);
  // a largada pausada também volta ao menu
  const h = createGame({ seed: 9 });
  h.start(9); h.update(0.4); h.togglePause(); h.toMenu();
  assert.equal(h.state.mode, 'menu');
  // a partida seguinte é igual a uma partida nova com a mesma semente
  const nova = createGame({ seed: 6 });
  g.start(31); nova.start(31);
  advance(g, 40); advance(nova, 40);
  assert.equal(snap(g), snap(nova));
});
