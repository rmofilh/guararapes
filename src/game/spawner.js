// Geração das ameaças: quando chegam, por onde e quando ficam visíveis.
// Puro e com semente: os testes geram partidas inteiras sem rede e sem tela.
// O TIPO de cada ameaça é escolhido por quem lança (o comandante LVQ, na partida), entre os tipos
// que as regras de jogabilidade permitem: peek() mostra a próxima ameaça e os tipos permitidos,
// commit(spec, tipo) fixa o tipo e calcula o intervalo até a seguinte.

import { DUR, FIRST_IMPACT, TRAVEL, GAP, DUO, MIN_SWITCH_GAP, MIN_SAME_GAP, MAX_SAME_RUN, HIDE } from '../config.js';
import { segmentAt } from './route.js';
import { modsAt } from './events.js';

export const CENTER_COL = 4.5;   // centro exato da linha de frente (entre as colunas 4 e 5)
export const FRONT_COLS = 8;     // pontos de chegada em campo aberto: colunas 1..8

export const ramp = t => Math.max(0, Math.min(1, t / DUR));

// Tempo que uma ameaça leva do topo do campo até a tropa (s), no instante de impacto t.
export const travelTime = (t, seg = segmentAt(t)) => (TRAVEL.start - TRAVEL.drop * ramp(t)) * seg.travelMul;

// Intervalo base até o próximo impacto (s), antes do sorteio.
export const baseGap = (t, seg = segmentAt(t)) => (GAP.start - GAP.drop * Math.pow(ramp(t), GAP.exp)) * seg.gapMul;

// Chance de a próxima investida vir em dupla (colada, mesmo inimigo).
export const duoChance = (t, seg = segmentAt(t)) => ramp(t) > DUO.from ? Math.min(0.9, DUO.chance * seg.duoMul) : 0;

// Janela de visibilidade (s antes do impacto) num trecho de mata.
export const visibleWindow = travel => Math.min(travel, Math.max(HIDE.visibleFrac * travel, HIDE.minVisible));

export const isVisible = (th, t) => t >= th.visibleFrom;
// Tipo revelado (na fumaça, o vulto aparece antes do tipo).
export const isTypeKnown = (th, t) => t >= (th.typeFrom ?? th.visibleFrom);

// Tipos permitidos pelas regras: numa dupla colada (intervalo < MIN_SWITCH_GAP) só o mesmo tipo;
// fora de dupla, no máximo 2 iguais seguidos.
export function allowedTypes(last, sameRun, forceSame) {
  if (forceSame) return [last];
  if (last >= 0 && sameRun >= 2) return [0, 1, 2].filter(t => t !== last);
  return [0, 1, 2];
}

// Sorteio sem LVQ: aleatório entre os permitidos, preferindo trocar de inimigo.
export function defaultPickType(rng, last, allowed = [0, 1, 2]) {
  if (allowed.length === 1) return allowed[0];
  const others = allowed.filter(t => t !== last);
  if (last < 0 || !allowed.includes(last) || rng.next() < 0.68) return others[rng.int(others.length)];
  return last;
}

// events: agenda de eventos (multiplicam trajeto e intervalo; a fumaça adia a revelação do tipo).
// choose(spec, rng): escolhe o tipo em next(); por padrão, o sorteio sem LVQ.
export function createSpawner(rng, { events = [], choose = (spec, r) => defaultPickType(r, spec.last, spec.allowed) } = {}) {
  let nextImpact = FIRST_IMPACT, lastType = -1, sameRun = 0, forceSame = false, cached = null;

  // Próxima ameaça (ainda sem tipo), ou null quando não cabe mais nenhuma antes do fim.
  function peek() {
    if (cached) return cached;
    if (nextImpact > DUR) return null;
    const t1 = nextImpact, seg = segmentAt(t1), mods = modsAt(events, t1);
    const col = seg.centerOnly ? CENTER_COL : 1 + rng.int(FRONT_COLS);
    const travel = travelTime(t1, seg) * mods.travelMul, t0 = t1 - travel;
    const visibleFrom = seg.hidden ? t1 - visibleWindow(travel) : t0;
    // Fumaça: o vulto aparece logo, mas o tipo só na mesma janela final da mata (nunca mais curta).
    const typeFrom = mods.smoke ? Math.max(visibleFrom, t1 - visibleWindow(travel)) : visibleFrom;
    cached = { col, t0, t1, visibleFrom, typeFrom, seg: seg.id, smoke: mods.smoke,
      allowed: allowedTypes(lastType, sameRun, forceSame), last: lastType };
    return cached;
  }

  // Fixa o tipo da ameaça e calcula o intervalo até a próxima.
  function commit(spec, type) {
    if (spec !== cached) throw new Error('commit de uma ameaça que não é a próxima');
    if (!spec.allowed.includes(type)) throw new Error(`tipo ${type} fora dos permitidos ${spec.allowed}`);
    cached = null;
    sameRun = type === lastType ? sameRun + 1 : 1;
    lastType = type;
    const t1 = spec.t1, seg = segmentAt(t1), mods = modsAt(events, t1);
    let gap, duo = false;
    if (seg.fixedGap) gap = rng.range(seg.fixedGap[0], seg.fixedGap[1]);
    else {
      gap = baseGap(t1, seg) * mods.gapMul * (1 - GAP.jitter + rng.next() * 2 * GAP.jitter);
      if (rng.next() < duoChance(t1, seg) && sameRun < MAX_SAME_RUN) { duo = true; gap *= DUO.mul; }
    }
    // Regra de jogabilidade: trocar de formação exige pelo menos MIN_SWITCH_GAP.
    // Abaixo disso, só uma dupla do mesmo inimigo (que não exige troca).
    if (duo) gap = Math.max(gap, MIN_SAME_GAP);
    forceSame = duo && gap < MIN_SWITCH_GAP;
    if (!forceSame) gap = Math.max(gap, MIN_SWITCH_GAP);
    nextImpact = t1 + gap;
    const { allowed, last, ...th } = spec;
    return { ...th, type };
  }

  // Atalho: próxima ameaça já com o tipo escolhido por choose.
  function next() {
    const spec = peek();
    return spec && commit(spec, choose(spec, rng));
  }

  return { peek, commit, next };
}

// Gera a lista completa de ameaças de uma partida (para testes e bots).
export function generateMatch(rng, opts) {
  const sp = createSpawner(rng, opts), out = [];
  for (let s; (s = sp.next());) out.push(s);
  return out;
}
