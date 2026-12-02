// Comandante holandês: rede LVQ (LVQ-1), exploração e respeito às regras do spawner.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LVQ } from '../src/net/lvq.js';
import { makeRng } from '../src/engine/random.js';
import { LVQ_CFG, MIN_SWITCH_GAP, MIN_SAME_GAP } from '../src/config.js';
import { makeLVQ, situation, exploration, chooseType, DIM, BOQUEIRAO_END } from '../src/game/commander.js';
import { createSpawner } from '../src/game/spawner.js';
import { scheduleEvents } from '../src/game/events.js';
import { createGame } from '../src/game/battle.js';
import { perfectBot } from './helpers.js';

const randX = rng => Float64Array.from({ length: DIM }, () => rng.next());

test('o vencedor é o protótipo mais próximo', () => {
  const rng = makeRng(1), lvq = makeLVQ(rng);
  for (let t = 0; t < 200; t++) {
    const x = randX(rng), i = lvq.winner(x), d = LVQ.dist2(x, lvq.protos[i].w);
    for (const p of lvq.protos) assert.ok(d <= LVQ.dist2(x, p.w) + 1e-12);
    assert.equal(lvq.classify(x), lvq.protos[i].cls);
  }
  assert.equal(lvq.protos.length, 3 * LVQ_CFG.perClass);
});

test('atrair aproxima o protótipo da amostra e repelir afasta', () => {
  const rng = makeRng(2), lvq = makeLVQ(rng);
  const x = Float64Array.from({ length: DIM }, () => 0.5 + 0.1 * rng.next());
  const i = lvq.winner(x), d0 = LVQ.dist2(x, lvq.protos[i].w);
  lvq.move(i, x, +1);
  const d1 = LVQ.dist2(x, lvq.protos[i].w);
  assert.ok(d1 < d0);
  lvq.move(i, x, -1);
  assert.ok(LVQ.dist2(x, lvq.protos[i].w) > d1);
  // pela regra LVQ-1: Erro com vencedor da mesma classe atrai; de outra classe, repele
  const lab = lvq.protos[i].cls, before = LVQ.dist2(x, lvq.protos[i].w);
  lvq.train(x, lab, 'Erro');
  assert.ok(LVQ.dist2(x, lvq.protos[i].w) < before);
  const j = lvq.winner(x), other = (lvq.protos[j].cls + 1) % 3, bj = LVQ.dist2(x, lvq.protos[j].w);
  lvq.train(x, other, 'Erro');
  assert.ok(LVQ.dist2(x, lvq.protos[j].w) > bj);
  // Perfeito: repele o vencedor da mesma classe; de outra classe, nada muda
  const k = lvq.winner(x), wk = Float64Array.from(lvq.protos[k].w);
  lvq.train(x, (lvq.protos[k].cls + 1) % 3, 'Perfeito');
  assert.deepEqual(lvq.protos[k].w, wk);
  const bk = LVQ.dist2(x, lvq.protos[k].w);
  lvq.train(x, lvq.protos[k].cls, 'Perfeito');
  assert.ok(LVQ.dist2(x, lvq.protos[k].w) > bk || bk === 0);
});

test('Bom move com metade da taxa do Erro', () => {
  const a = makeLVQ(makeRng(3)), b = makeLVQ(makeRng(3)), x = Float64Array.from({ length: DIM }, () => 0.9);
  const i = a.winner(x), lab = a.protos[i].cls;
  const sa = a.train(x, lab, 'Erro'), sb = b.train(x, lab, 'Bom');
  assert.ok(Math.abs(sb - sa / 2) < 1e-9);
});

test('a taxa de aprendizado cai com as atualizações e respeita o piso', () => {
  const lvq = makeLVQ(makeRng(4)), x = new Float64Array(DIM).fill(0.5);
  let prev = lvq.rate();
  assert.equal(prev, LVQ_CFG.lr0);
  for (let n = 0; n < 5000; n++) {
    lvq.move(0, x, n % 2 ? 1 : -1);
    const r = lvq.rate();
    assert.ok(r <= prev + 1e-15 && r >= LVQ_CFG.lrMin);
    prev = r;
  }
  assert.equal(prev, LVQ_CFG.lrMin);
});

test('mesma semente, mesmo resultado', () => {
  const run = seed => {
    const rng = makeRng(seed), lvq = makeLVQ(rng);
    for (let t = 0; t < 300; t++) lvq.train(randX(rng), rng.int(3), ['Erro', 'Bom', 'Perfeito'][rng.int(3)]);
    return lvq.protos.map(p => [...p.w]);
  };
  assert.deepEqual(run(9), run(9));
  assert.notDeepEqual(run(9), run(10));
  // e a partida inteira com o comandante também
  const play = seed => { const g = createGame({ seed }); g.start(); for (let i = 0; i < 60 * 60; i++) g.update(1 / 60); return [g.lvq.protos.map(p => [...p.w]), g.state.threats.map(t => t.type)]; };
  assert.deepEqual(play(3), play(3));
});

// Situação sintética: "logo depois de uma troca" = tempo desde a última ordem curto.
function synthX(rng, justSwitched) {
  const ms = [rng.next() * 2 - 1, rng.next() * 2 - 1, rng.next() * 2 - 1];
  return situation({ target: rng.int(3), ms, integrity: rng.next(),
    sinceOrder: justSwitched ? rng.next() * 0.4 : 0.9 + rng.next() * 2.1, lowVis: rng.next() < 0.3 });
}

test('jogador que sempre falha contra artilharia logo depois de uma troca: o LVQ aprende a mandar artilharia ali', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const rng = makeRng(seed), lvq = makeLVQ(rng);
    for (let n = 0; n < 400; n++) {
      const just = rng.next() < 0.5, x = synthX(rng, just), type = rng.int(3);
      lvq.train(x, type, type === 2 && just ? 'Erro' : 'Perfeito');
    }
    let art = 0;
    for (let n = 0; n < 500; n++) art += lvq.classify(synthX(rng, true)) === 2;
    assert.ok(art / 500 >= 0.7, `semente ${seed}: artilharia em ${(art / 5).toFixed(0)}% das situações`);
    // e, com exploração 0, a escolha do comandante também é artilharia (quando permitida)
    let chosen = 0;
    for (let n = 0; n < 200; n++) chosen += chooseType(lvq, synthX(rng, true), { allowed: [0, 1, 2], last: -1 }, rng, 0).type === 2;
    assert.ok(chosen / 200 >= 0.7);
  }
});

test('exploração: 1 no Boqueirão, cai depois e é 0 na Ordem de Schkoppe', () => {
  const agenda = [{ kind: 'schkoppe', start: 50, end: 63 }];
  for (let t = 0; t < BOQUEIRAO_END; t += 0.5) assert.equal(exploration(t, agenda), 1);
  for (let t = 50; t < 63; t += 0.25) assert.equal(exploration(t, agenda), 0);
  assert.ok(Math.abs(exploration(20, agenda) - LVQ_CFG.explore.start) < 1e-9);
  assert.ok(Math.abs(exploration(120, agenda) - LVQ_CFG.explore.end) < 1e-9);
  assert.ok(exploration(40, agenda) > exploration(100, agenda));
  assert.equal(exploration(80, agenda, false), 1);   // comandante desligado
  // na partida: lançamentos no Boqueirão nunca são do Schkoppe; na Ordem dele, sempre são
  const g = createGame({ seed: 4, events: agenda }); g.start();
  const seen = [];
  for (let i = 0; i < 70 * 60; i++) {
    if (g.state.mode === 'play') perfectBot(g);
    g.update(1 / 60);
    for (const th of g.state.threats) if (!seen.includes(th)) seen.push(th);
  }
  assert.equal(g.state.mode, 'play');
  const launchT = th => th.t0;
  for (const th of seen) if (launchT(th) < BOQUEIRAO_END - 0.05) assert.equal(th.by, 'acaso');
  const inOrder = seen.filter(th => launchT(th) >= 50.05 && launchT(th) < 62.95);
  assert.ok(inOrder.length > 0);
  for (const th of inOrder) assert.equal(th.by, 'Schkoppe');
});

test('em 1000 sementes, a escolha do LVQ nunca viola as regras de intervalo do spawner', () => {
  for (let seed = 1; seed <= 1000; seed++) {
    const rng = makeRng(seed), agenda = scheduleEvents(rng), lvq = makeLVQ(rng);
    // comandante "teimoso": treinado ao acaso, sem exploração, escolhendo pela situação sintética
    for (let n = 0; n < 30; n++) lvq.train(randX(rng), rng.int(3), 'Erro');
    const sp = createSpawner(rng, { events: agenda, choose: (spec, r) => {
      const { type } = chooseType(lvq, randX(r), spec, r, 0);
      assert.ok(spec.allowed.includes(type));
      return type;
    } });
    let prev = null;
    for (let th; (th = sp.next());) {
      if (prev) {
        const gap = th.t1 - prev.t1;
        if (th.type !== prev.type) assert.ok(gap >= MIN_SWITCH_GAP - 1e-9, `semente ${seed}: troca em ${gap}`);
        else assert.ok(gap >= MIN_SAME_GAP - 1e-9);
      }
      prev = th;
    }
  }
});

test('lição: atração diz que o tipo funciona; repulsão diz que não funciona', async () => {
  const { lesson } = await import('../src/game/commander.js');
  const lvq = makeLVQ(makeRng(11));
  assert.equal(lesson(lvq), null);
  const x = situation({ target: 0, ms: [0.2, 0, 0], integrity: 1, sinceOrder: 0.1, lowVis: false });
  const i = lvq.winner(x), cls = lvq.protos[i].cls;
  lvq.train(x, cls, 'Perfeito');                    // repele: a tropa venceu esse tipo aqui
  assert.match(lesson(lvq).text, / não funciona/);
  for (let n = 0; n < 8; n++) lvq.train(x, lvq.protos[lvq.winner(x)].cls, 'Erro');   // atrai: o tipo pegou a tropa
  const l = lesson(lvq);
  assert.doesNotMatch(l.text, /não funciona/);
  assert.match(l.text, /^Schkoppe aprendeu: (granadeiros|mosqueteiros) funcionam |^Schkoppe aprendeu: artilharia funciona /);
});
