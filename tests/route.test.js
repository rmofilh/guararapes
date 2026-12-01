import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DUR, MIN_SWITCH_GAP, MIN_SAME_GAP, HIDE } from '../src/config.js';
import { SEGMENTS, segmentAt, progressAt } from '../src/game/route.js';
import {
  generateMatch, travelTime, baseGap, duoChance, isVisible, visibleWindow, CENTER_COL, FRONT_COLS
} from '../src/game/spawner.js';
import { makeRng } from '../src/engine/random.js';
import { playingGame, perfectBot, DT } from './helpers.js';

const seg = id => SEGMENTS.find(s => s.id === id);
const match = seed => generateMatch(makeRng(seed));

test('trechos: o trecho ativo bate com a tabela, inclusive nos limites', () => {
  const table = [['boqueirao', 0, 20], ['campo', 20, 45], ['mata1', 45, 65], ['mangue', 65, 90], ['mata2', 90, 110], ['recife', 110, 120]];
  assert.deepEqual(SEGMENTS.map(s => [s.id, s.from, s.to]), table);
  assert.equal(seg('mata1').terrain, 'mata'); assert.equal(seg('mata2').terrain, 'mata');
  assert.equal(seg('recife').terrain, 'campo');
  for (const [id, from, to] of table) {
    assert.equal(segmentAt(from).id, id, `início de ${id}`);
    assert.equal(segmentAt(from + 1e-6).id, id);
    assert.equal(segmentAt(to - 1e-6).id, id, `fim de ${id}`);
    assert.equal(segmentAt((from + to) / 2).id, id);
  }
  assert.equal(segmentAt(DUR).id, 'recife');
});

test('Boqueirão: todas as ameaças vêm pelo centro, com intervalos de pelo menos 2,2 s', () => {
  for (let s = 1; s <= 200; s++) {
    const m = match(s).filter(th => th.t1 < 20);
    assert.ok(m.length >= 5);
    for (const th of m) assert.equal(th.col, CENTER_COL);
    for (let i = 1; i < m.length; i++) {
      const gap = m[i].t1 - m[i - 1].t1;
      assert.ok(gap >= 2.2 - 1e-9 && gap <= 2.5 + 1e-9, `semente ${s}: ${gap}`);
    }
  }
});

test('campo aberto: ao longo de várias partidas, as ameaças cobrem todos os pontos da frente', () => {
  const cols = new Set();
  for (let s = 1; s <= 20; s++) for (const th of match(s)) if (th.seg === 'campo') cols.add(th.col);
  assert.deepEqual([...cols].sort((a, b) => a - b), Array.from({ length: FRONT_COLS }, (_, i) => i + 1));
});

test('mata fechada: invisível antes da fração final do trajeto, visível depois', () => {
  let n = 0;
  for (let s = 1; s <= 50; s++) for (const th of match(s)) {
    const travel = th.t1 - th.t0, vis = th.t1 - th.visibleFrom;
    if (segmentAt(th.t1).hidden) {
      n++;
      const frac = vis / travel;
      assert.ok(frac >= HIDE.visibleFrac - 1e-9, `fração visível ${frac}`);
      assert.ok(vis >= HIDE.minVisible - 1e-9, `janela visível ${vis}`);
      assert.ok(Math.abs(vis - visibleWindow(travel)) < 1e-9);
      assert.equal(isVisible(th, th.visibleFrom - 1e-6), false);
      assert.equal(isVisible(th, th.t0 + 0.25 * travel), false);   // ainda sob a folhagem
      assert.equal(isVisible(th, th.visibleFrom), true);
      assert.equal(isVisible(th, th.t1 - 1e-6), true);
    } else {
      assert.equal(th.visibleFrom, th.t0);   // fora da mata, visível desde que surge
    }
  }
  assert.ok(n > 100);
});

test('mangue: trajeto ×0,75 e intervalos ×0,7 do campo aberto no mesmo momento da rampa, com mais duplas', () => {
  for (let t = 65; t < 90; t += 0.5) {
    assert.ok(Math.abs(travelTime(t, seg('mangue')) - 0.75 * travelTime(t, seg('campo'))) < 1e-12);
    assert.ok(Math.abs(baseGap(t, seg('mangue')) - 0.7 * baseGap(t, seg('campo'))) < 1e-12);
    assert.ok(duoChance(t, seg('mangue')) > duoChance(t, seg('campo')));
  }
  assert.equal(travelTime(70), travelTime(70, seg('mangue')));
  // Nas partidas geradas: impactos do mangue mais colados que os do campo aberto.
  let gm = [], gc = [];
  for (let s = 1; s <= 200; s++) {
    const m = match(s);
    for (let i = 1; i < m.length; i++) {
      const gap = m[i].t1 - m[i - 1].t1;
      if (m[i - 1].seg === 'mangue' && m[i].seg === 'mangue') gm.push(gap);
      if (m[i - 1].seg === 'campo' && m[i].seg === 'campo') gc.push(gap);
    }
  }
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  assert.ok(avg(gm) < 0.75 * avg(gc), `${avg(gm)} vs ${avg(gc)}`);
});

test('partida sempre possível: em 1000 sementes, nenhuma troca de formação fica abaixo do mínimo', () => {
  let worstSwitch = Infinity, worstSame = Infinity;
  for (let s = 1; s <= 1000; s++) {
    const m = match(s);
    for (let i = 1; i < m.length; i++) {
      const gap = m[i].t1 - m[i - 1].t1;
      assert.ok(gap > 0);
      if (m[i].type !== m[i - 1].type) worstSwitch = Math.min(worstSwitch, gap);
      else worstSame = Math.min(worstSame, gap);
    }
    assert.ok(m[m.length - 1].t1 <= DUR);
  }
  assert.ok(worstSwitch >= MIN_SWITCH_GAP - 1e-9, `menor troca ${worstSwitch}`);
  assert.ok(worstSame >= MIN_SAME_GAP - 1e-9, `menor dupla ${worstSame}`);
});

test('mais inimigos com o tempo: ameaças por janela de 10 s crescem, em média, dentro de cada terreno', () => {
  const windows = {
    boqueirao: [[0, 10], [10, 20]],
    campo: [[20, 30], [30, 40], [110, 120]],
    mata: [[45, 55], [55, 65], [90, 100], [100, 110]],
    mangue: [[65, 75], [75, 85]]
  };
  const S = 400, sums = {};
  for (let s = 1; s <= S; s++) {
    const m = match(s);
    for (const [ter, ws] of Object.entries(windows)) ws.forEach(([a, b], i) => {
      const k = `${ter}${i}`;
      sums[k] = (sums[k] || 0) + m.filter(th => th.t1 >= a && th.t1 < b).length / S;
    });
  }
  for (const [ter, ws] of Object.entries(windows)) for (let i = 1; i < ws.length; i++)
    assert.ok(sums[`${ter}${i}`] > sums[`${ter}${i - 1}`], `${ter}: ${sums[`${ter}${i - 1}`]} → ${sums[`${ter}${i}`]}`);
});

test('progresso até Recife: vai de 0 a 1 sem nunca voltar', () => {
  assert.equal(progressAt(0), 0);
  assert.equal(progressAt(DUR), 1);
  let prev = -1;
  for (let t = 0; t <= DUR + 1; t += 0.01) { const p = progressAt(t); assert.ok(p >= prev && p >= 0 && p <= 1); prev = p; }
  // E no estado da partida, quadro a quadro.
  const g = playingGame(9);
  let last = 0;
  while (g.state.mode === 'play') {
    perfectBot(g); g.update(DT);
    assert.ok(g.state.progress >= last); last = g.state.progress;
  }
  assert.equal(g.state.mode, 'win');
  assert.equal(g.state.progress, 1);
});
