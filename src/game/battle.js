// Regras da batalha: ordens, ameaças, impactos, rota, pausa, derrota e vitória.
// Módulo puro: não conhece tela, som nem relógio de parede. Toda aleatoriedade vem de `rng`.

import {
  DUR, INTRO_TIME, LAMBDA, BIAS_TIME, COOLDOWN, UPDATES_PER_S,
  GRADE, DMG, WEAR, STABLE_SWEEPS, COLLAPSE_M
} from '../config.js';
import { N, SIDE, PATTERNS } from '../net/formations.js';
import { HopfieldNet } from '../net/hopfield.js';
import { makeRng } from '../engine/random.js';
import { freshState } from './state.js';
import { segmentAt, progressAt } from './route.js';
import { createSpawner } from './spawner.js';
import { scheduleEvents, eventAt, modsAt, EVENTS } from './events.js';
import { situation, makeLVQ, exploration, chooseType, lesson } from './commander.js';

export const LOSS = {
  falsa: { title: 'A tropa se desfez', text: 'A rede estabilizou numa falsa memória.' },
  invertida: { title: 'A tropa se desfez', text: 'A tropa convergiu para o inverso de uma formação.' },
  memoria: { title: 'A tropa esqueceu as formações', text: 'Tantos erros desgastaram os pesos W que a memória se apagou.' }
};

// Perfil do golpe de cada inimigo: linha atingida e espalhamento (σ, em soldados).
export const HIT_SIGMA = [2.6, 3.6, 2.2];
export const hitRow = (type, rng) => type === 2 ? 1 + rng.next() * 6 : 0;   // artilharia cai mais fundo

// Nota do impacto pela sobreposição m com a formação que vence o inimigo.
export function gradeFor(m) {
  if (m >= GRADE.perfeito) return 'Perfeito';
  if (m >= GRADE.bom) return 'Bom';
  return 'Erro';
}
export const flipsFor = grade => grade === 'Perfeito' ? 0 : grade === 'Bom' ? DMG.bom : DMG.erro;

// Escolhe n neurônios distintos perto do ponto de impacto (amostragem ponderada sem reposição).
export function pickNear(r0, c0, sigma, n, rng) {
  const keys = [];
  for (let i = 0; i < N; i++) {
    const r = (i / SIDE) | 0, c = i % SIDE;
    const w = Math.exp(-((r - r0) ** 2 + (c - c0) ** 2) / (2 * sigma * sigma)) + 1e-4;
    keys.push([-Math.log(rng.next() + 1e-12) / w, i]);
  }
  keys.sort((a, b) => a[0] - b[0]);
  return keys.slice(0, n).map(k => k[1]);
}

// lvq: liga o comandante Schkoppe (sem ele, o tipo das ameaças é sorteado como antes).
// events: agenda de eventos fixa (para testes); por padrão, sorteada a cada partida.
export function createGame({ seed = 1, lvq: lvqOn = true, events: fixedEvents = null } = {}) {
  const rng = makeRng(seed);
  const net = new HopfieldNet(PATTERNS, rng, WEAR.zero);
  const g = { state: freshState(seed), net, rng, spawner: null, lvq: makeLVQ(rng), lvqOn };
  const S = () => g.state;
  const emit = ev => S().events.push(ev);

  // ---------- Partida ----------
  // Nova partida: zera tudo e entra na largada "EMBOSCADA!".
  function start(newSeed = S().seed) {
    g.rng = makeRng(newSeed);
    net.rng = g.rng;
    net.reset(PATTERNS[0]);
    net.b.fill(0);
    const agenda = fixedEvents ? fixedEvents.map(e => ({ ...e })) : scheduleEvents(g.rng);
    g.lvq = makeLVQ(g.rng);
    g.spawner = createSpawner(g.rng, { events: agenda });
    g.state = Object.assign(freshState(newSeed), { mode: 'intro', agenda });
    g.state.pending = g.spawner.peek();
    refreshCommander();
    emit({ type: 'start' });
  }

  // Volta ao menu inicial depois de uma partida (só fluxo de tela: a próxima largada zera tudo).
  // Volta ao menu inicial: das telas finais ou da partida pausada (nunca no meio do jogo andando).
  function toMenu() {
    const s = S();
    if (s.mode !== 'over' && s.mode !== 'win' && !(s.paused && canPause())) return;
    g.state = freshState(s.seed);
    emit({ type: 'menu' });
  }

  // ---------- Pausa ----------
  const canPause = () => S().mode === 'intro' || S().mode === 'play';
  function setPaused(p) {
    if (!canPause() || S().paused === p) return;
    S().paused = p; S().pauseSel = 0;
    emit({ type: p ? 'pause' : 'resume' });
  }
  const togglePause = () => setPaused(!S().paused);

  // ---------- Ordens ----------
  function giveOrder(k) {
    const s = S();
    if (s.mode !== 'play' || s.paused || s.t < s.cool) return false;
    s.target = k;
    s.lastOrderAt = s.t;
    net.setBias(PATTERNS[k], LAMBDA);
    s.orderUntil = s.t + BIAS_TIME;
    s.cool = s.t + COOLDOWN;
    emit({ type: 'order', k });
    return true;
  }
  function endOrder() {
    net.clearBias();
    S().orderUntil = -1;
  }

  // ---------- Impacto ----------
  function impact(th) {
    const s = S();
    const m = net.overlap(th.type);
    const grade = gradeFor(m), flips = flipsFor(grade);
    const noWear = modsAt(s.agenda, s.t).noWear;   // "Guerra da Luz Divina": erros não desgastam W
    if (grade === 'Perfeito') { s.combo++; s.stats.p++; net.healWeights(WEAR.heal); }
    else if (grade === 'Bom') { s.combo++; s.stats.b++; if (!noWear) net.addWeightNoise(WEAR.bom); }
    else { s.combo = 0; s.stats.e++; if (!noWear) net.addWeightNoise(WEAR.erro); }
    // O comandante aprende com o resultado (LVQ-1), usando a situação do lançamento.
    if (g.lvqOn && th.x) {
      g.lvq.train(th.x, th.type, grade);
      const l = lesson(g.lvq);
      if (l) s.lesson = l.text;
    }
    s.best = Math.max(s.best, s.combo);
    const mult = 1 + Math.floor(s.combo / 5);
    s.score += (grade === 'Perfeito' ? 100 : grade === 'Bom' ? 40 : 0) * mult;
    s.integrity = net.integrity();

    // Dano = ruído: inverte neurônios na região atingida.
    const row = hitRow(th.type, g.rng);
    let hit = [];
    if (flips) {
      hit = pickNear(row, th.col, HIT_SIGMA[th.type], flips, g.rng);
      net.flip(hit);
      endOrder();   // o golpe interrompe a ordem em curso
    }
    emit({ type: 'impact', grade, m, col: th.col, row, hit, enemy: th.type });

    // Segunda forma de perder: o aprendizado se apagou.
    if (s.integrity <= 0) lose('memoria');
    return grade;
  }

  // ---------- Fim de jogo ----------
  function lose(kind) {
    const s = S();
    if (s.mode !== 'play') return;
    s.mode = 'over'; s.loss = kind; s.reason = LOSS[kind].text;
    emit({ type: 'over', loss: kind });
  }

  // Rede parada e sem ordem ativa: se o estado não é uma das memórias guardadas,
  // é uma falsa memória (ou o inverso de uma formação).
  function checkCollapse() {
    if (net.biasActive || !net.isStable(STABLE_SWEEPS)) return;
    let best = -1, worst = 1;
    for (let k = 0; k < PATTERNS.length; k++) { const m = net.overlap(k); best = Math.max(best, m); worst = Math.min(worst, m); }
    if (best < COLLAPSE_M) lose(worst <= -COLLAPSE_M ? 'invertida' : 'falsa');
  }

  // ---------- Passo da simulação ----------
  function update(dt) {
    const s = S();
    if (s.paused) return;
    if (s.mode === 'intro') {
      s.introT += dt;
      if (s.introT >= INTRO_TIME) { s.mode = 'play'; enterSegment(); }
      return;
    }
    if (s.mode !== 'play') return;

    s.t += dt;
    if (net.biasActive && s.t >= s.orderUntil) endOrder();

    s.stepAcc += UPDATES_PER_S * dt;
    while (s.stepAcc >= 1) { net.step(); s.stepAcc--; }

    if (segmentAt(s.t).id !== s.segId) enterSegment();
    s.progress = Math.max(s.progress, progressAt(s.t));

    // Evento ativo (anúncio ao começar).
    const ev = eventAt(s.agenda, s.t);
    if ((ev && ev.start) !== (s.event && s.event.start)) {
      s.event = ev ? { ...ev } : null;
      if (ev) emit({ type: 'event', kind: ev.kind, name: EVENTS[ev.kind].name });
    }

    // Surge a próxima ameaça na hora dela; o comandante escolhe o tipo pela situação de agora.
    while (s.pending && s.t >= s.pending.t0) {
      const x = currentSituation();
      s.explore = exploration(s.t, s.agenda, g.lvqOn);
      const { type, by } = chooseType(g.lvq, x, s.pending, g.rng, s.explore);
      const th = g.spawner.commit(s.pending, type);
      s.threats.push({ ...th, x, by, t0: Math.max(th.t0, s.t - dt) });
      s.pending = g.spawner.peek();
    }
    for (const th of s.threats) {
      if (s.mode !== 'play') break;
      if (!th.done && s.t >= th.t1) { th.done = true; impact(th); }
    }
    s.threats = s.threats.filter(t => !t.done);
    if (s.mode !== 'play') return;
    checkCollapse();

    s.cTimer += dt;
    if (s.cTimer > 0.1) { s.cTimer = 0; refreshCommander(); }

    s.eTimer += dt;
    if (s.eTimer > 0.05) {
      s.eTimer = 0;
      s.history.push(net.energy());
      s.mHistory.push([net.overlap(0), net.overlap(1), net.overlap(2)]);
      if (s.history.length > 170) s.history.shift();
      if (s.mHistory.length > 170) s.mHistory.shift();
    }
    if (s.mode === 'play' && s.t >= DUR && s.threats.length === 0 && !s.pending) {
      s.mode = 'win'; s.progress = 1;
      emit({ type: 'win' });
    }
  }

  // Situação atual da tropa, vista pelo comandante.
  function currentSituation() {
    const s = S();
    return situation({
      target: s.target, ms: [net.overlap(0), net.overlap(1), net.overlap(2)],
      integrity: s.integrity, sinceOrder: s.t - s.lastOrderAt,
      lowVis: segmentAt(s.t).hidden || modsAt(s.agenda, s.t).smoke
    });
  }
  // Painel: confiança do comandante em cada tipo para a situação de agora.
  function refreshCommander() {
    const s = S();
    s.lvqConf = g.lvq.confidence(currentSituation());
    s.explore = exploration(s.t, s.agenda, g.lvqOn);
  }

  function enterSegment() {
    const s = S(), seg = segmentAt(s.t);
    s.segId = seg.id; s.segSince = s.t;
    emit({ type: 'segment', id: seg.id, name: seg.name });
  }

  return Object.assign(g, {
    start, restart: start, update, giveOrder, impact, endOrder, lose, checkCollapse, currentSituation,
    togglePause, setPaused, toMenu
  });
}
