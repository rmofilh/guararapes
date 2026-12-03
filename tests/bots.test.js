// Balanceamento com jogadores automáticos (sementes fixas, 50 partidas por bot).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runBot, withSmoke } from '../src/game/bots.js';

const GAMES = 50;
const pct = r => `${r.wins}/${r.games}`;

test('bot que sempre acerta com antecedência vence sempre', () => {
  const r = runBot('perfeito', GAMES);
  assert.equal(r.wins, GAMES, pct(r));
});

test('bot que reage 0,3 s depois de ver a ameaça (inclusive na mata) vence em pelo menos 90%', () => {
  const r = runBot('reativo', GAMES);
  assert.ok(r.rate >= 0.9, pct(r));
});

test('o mesmo bot, só em partidas com fumaça, também vence em pelo menos 90%', () => {
  const r = runBot('reativo', GAMES, 1000, { where: withSmoke });
  assert.equal(r.games, GAMES);
  assert.ok(r.rate >= 0.9, pct(r));
});

test('Schkoppe aprende: o bot fraco no Arco perde pelo menos 15 pontos com o LVQ ligado', () => {
  const off = runBot('fracoArco', GAMES, 1000, { lvq: false }), on = runBot('fracoArco', GAMES, 1000, { lvq: true });
  assert.ok(off.rate - on.rate >= 0.15, `desligado ${pct(off)}, ligado ${pct(on)}`);
});

test('bot que nunca aperta nada perde antes de ~0:30', () => {
  const r = runBot('parado', GAMES);
  assert.equal(r.wins, 0);
  const early = r.res.filter(x => x.t < 30).length;
  assert.ok(early >= 0.9 * GAMES, `${early}/${GAMES} antes de 0:30`);
  assert.ok(r.maxLossT < 40, `derrota mais tardia ${r.maxLossT.toFixed(1)} s`);
});

test('bot que erra 10% das ordens vence em cerca de 60–80%', () => {
  const r = runBot('erra10', GAMES);
  assert.ok(r.rate >= 0.6 && r.rate <= 0.8, pct(r));
});

test('bot que erra 25% das ordens vence em cerca de 20–40%', () => {
  const r = runBot('erra25', GAMES);
  assert.ok(r.rate >= 0.2 && r.rate <= 0.4, pct(r));
});

test('bot que acerta a tecla mas aperta tarde perde na maioria', () => {
  const r = runBot('atrasado', GAMES);
  assert.ok(r.rate < 0.5, pct(r));
});
