// Eventos aleatórios: agenda, exclusividade, janelas e efeitos que se desfazem sozinhos.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EVENTS_CFG } from '../src/config.js';
import { scheduleEvents, eventAt, modsAt, EVENTS, DRAWN } from '../src/game/events.js';
import { SEGMENTS } from '../src/game/route.js';
import { generateMatch, travelTime, visibleWindow, isTypeKnown } from '../src/game/spawner.js';
import { makeRng } from '../src/engine/random.js';
import { createGame } from '../src/game/battle.js';
import { PATTERNS } from '../src/net/formations.js';

const IDENT = modsAt([], 50);
const mata = SEGMENTS.filter(s => s.hidden);

test('agenda: 1 ou 2 eventos, nunca juntos, com espaço, fora do Boqueirão e antes de 1:50', () => {
  let two = 0;
  for (let seed = 1; seed <= 2000; seed++) {
    const ag = scheduleEvents(makeRng(seed));
    assert.ok(ag.length >= 1 && ag.length <= 2, `semente ${seed}`);
    if (ag.length === 2) {
      two++;
      assert.notEqual(ag[0].kind, ag[1].kind);
      assert.ok(ag[1].start >= ag[0].end + EVENTS_CFG.gap - 1e-9, `semente ${seed}: espaço curto`);
    }
    for (const e of ag) {
      assert.ok(DRAWN.includes(e.kind));
      assert.ok(e.start >= 20 && e.end <= 110, `semente ${seed}: ${e.start}–${e.end}`);
      const d = e.end - e.start;
      assert.ok(d >= EVENTS_CFG.dur[0] - 1e-9 && d <= EVENTS_CFG.dur[1] + 1e-9);
      if (EVENTS[e.kind].smoke) for (const m of mata) assert.ok(e.end <= m.from || e.start >= m.to, `semente ${seed}: fumaça na mata`);
    }
    for (let t = 0; t < 120; t += 0.25) assert.ok(ag.filter(e => t >= e.start && t < e.end).length <= 1);
  }
  assert.ok(two > 800 && two < 1200, `segundo evento em ${two}/2000`);   // ~50%
});

test('os efeitos valem só dentro da janela e não se acumulam', () => {
  const ag = [{ kind: 'sol', start: 30, end: 43 }];
  for (let t = 0; t < 120; t += 0.1) {
    const m = modsAt(ag, t);
    if (t >= 30 && t < 43) assert.equal(m.travelMul, 1.3); else assert.deepEqual(m, IDENT);
  }
  // duas janelas sobrepostas (artificial): vale um evento só, nunca o produto dos dois
  const both = [{ kind: 'mercenarios', start: 30, end: 45 }, { kind: 'sol', start: 35, end: 50 }];
  const m = modsAt(both, 40);
  assert.equal(eventAt(both, 40).kind, 'mercenarios');
  assert.equal(m.gapMul, 1.6); assert.equal(m.travelMul, 1);
});

test('Sol escaldante: trajeto ×1,3 só nos impactos dentro da janela; o resto fica igual', () => {
  const ag = [{ kind: 'sol', start: 30, end: 43 }];
  for (let seed = 1; seed <= 100; seed++) {
    const a = generateMatch(makeRng(seed)), b = generateMatch(makeRng(seed), { events: ag });
    assert.equal(a.length, b.length);
    a.forEach((th, i) => {
      assert.equal(th.t1, b[i].t1); assert.equal(th.type, b[i].type);
      const ta = th.t1 - th.t0, tb = b[i].t1 - b[i].t0;
      if (th.t1 >= 30 && th.t1 < 43) assert.ok(Math.abs(tb - 1.3 * ta) < 1e-9); else assert.ok(Math.abs(tb - ta) < 1e-12);
    });
  }
});

test('Mercenários fogem: intervalos maiores dentro da janela e iguais antes dela', () => {
  const ag = [{ kind: 'mercenarios', start: 66, end: 80 }];
  let inA = 0, inB = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const a = generateMatch(makeRng(seed)), b = generateMatch(makeRng(seed), { events: ag });
    for (let i = 0; i < a.length && a[i].t1 < 66; i++) assert.equal(a[i].t1, b[i].t1);
    inA += a.filter(t => t.t1 >= 66 && t.t1 < 80).length;
    inB += b.filter(t => t.t1 >= 66 && t.t1 < 80).length;
  }
  assert.ok(inB < 0.75 * inA, `${inB} ameaças com o evento contra ${inA} sem`);
});

test('Fumaça: vulto visível desde o início, tipo só na janela final, nunca mais curta que a da mata', () => {
  const ag = [{ kind: 'fumaca', start: 70, end: 84 }];
  let n = 0;
  for (let seed = 1; seed <= 100; seed++) for (const th of generateMatch(makeRng(seed), { events: ag })) {
    const travel = th.t1 - th.t0;
    if (th.t1 >= 70 && th.t1 < 84) {
      n++;
      assert.equal(th.visibleFrom, th.t0);
      assert.ok(th.t1 - th.typeFrom >= visibleWindow(travel) - 1e-9);   // janela da mata
      assert.equal(isTypeKnown(th, th.typeFrom - 1e-6), false);
      assert.equal(isTypeKnown(th, th.typeFrom), true);
    } else assert.equal(th.typeFrom, th.visibleFrom);
  }
  assert.ok(n > 300);
});

test('Ordem de Schkoppe e Guerra da Luz Divina: efeitos só durante o evento', () => {
  assert.equal(modsAt([{ kind: 'schkoppe', start: 50, end: 62 }], 55).explore0, true);
  assert.equal(modsAt([{ kind: 'schkoppe', start: 50, end: 62 }], 62).explore0, false);
  // Luz Divina (plano B): erros não desgastam W enquanto dura
  const g = createGame({ seed: 3, events: [{ kind: 'luzDivina', start: 0, end: 30 }] });
  g.start(3);
  for (let i = 0; i < 100; i++) g.update(1 / 60);
  g.state.pending = null; g.state.threats = [];
  g.net.v = Int8Array.from(PATTERNS[0]);
  assert.equal(g.impact({ type: 1, col: 4 }), 'Erro');
  assert.equal(g.net.wearRms(), 0);
  g.state.t = 31;                                   // depois do evento, volta a desgastar
  g.net.v = Int8Array.from(PATTERNS[0]);
  g.impact({ type: 1, col: 4 });
  assert.ok(g.net.wearRms() > 0);
});

test('na partida: o evento ativo aparece e some sozinho, e a agenda é reproduzível', () => {
  const ag = [{ kind: 'mercenarios', start: 2, end: 3 }];
  const h = createGame({ seed: 5, events: ag }); h.start(5);
  const kinds = [];
  for (let i = 0; i < 5 * 60; i++) { h.update(1 / 60); kinds.push(h.state.event && h.state.event.kind); }
  assert.ok(kinds.includes('mercenarios'));
  assert.equal(h.state.event, null);
  const a = createGame({ seed: 77 }), b = createGame({ seed: 77 });
  a.start(77); b.start(77);
  assert.deepEqual(a.state.agenda, b.state.agenda);
});
