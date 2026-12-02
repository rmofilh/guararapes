// Eventos aleatórios da batalha. Puro e com semente: a agenda é sorteada no início da partida.
// Os efeitos são funções do tempo (nada a desfazer): fora da janela do evento, tudo volta ao normal.

import { EVENTS_CFG } from '../config.js';
import { SEGMENTS } from './route.js';

export const EVENTS = {
  mercenarios: { id: 'mercenarios', name: 'Mercenários fogem', side: 'a favor', gapMul: 1.6,
    line: 'Os mercenários da WIC se dispersam: chegam menos inimigos.' },
  sol: { id: 'sol', name: 'Sol escaldante', side: 'a favor', travelMul: 1.3,
    line: 'As armaduras pesadas cansam no sol: os holandeses ficam lentos.' },
  fumaca: { id: 'fumaca', name: 'Fumaça de pólvora', side: 'contra', smoke: true, avoidHidden: true,
    line: 'A fumaça cobre o campo: o tipo do inimigo só aparece perto.' },
  schkoppe: { id: 'schkoppe', name: 'Ordem de Schkoppe', side: 'contra', explore0: true,
    line: 'Sigismund von Schkoppe assume pessoalmente o comando.' },
  // Plano B (fora do sorteio enquanto a fumaça for jogável): erros não desgastam W.
  luzDivina: { id: 'luzDivina', name: 'Guerra da Luz Divina', side: 'a favor', noWear: true,
    line: 'A fé sustenta a tropa: os erros não apagam a memória.' }
};
export const DRAWN = ['mercenarios', 'sol', 'fumaca', 'schkoppe'];   // eventos que podem ser sorteados

const IDENTITY = { gapMul: 1, travelMul: 1, smoke: false, explore0: false, noWear: false };

// Trechos de mata (a fumaça nunca pode encostar neles).
const HIDDEN = SEGMENTS.filter(s => s.hidden).map(s => [s.from, s.to]);
const overlapsHidden = (a, b) => HIDDEN.some(([f, t]) => a < t && b > f);

// Agenda: 1 evento garantido e um segundo com a chance configurada, de tipos diferentes,
// sem sobreposição e com o espaço mínimo entre eles. Sorteio por rejeição com o rng da partida.
export function scheduleEvents(rng, { kinds = DRAWN, cfg = EVENTS_CFG } = {}) {
  const want = 1 + (rng.next() < cfg.secondChance ? 1 : 0);
  for (let attempt = 0; attempt < 200; attempt++) {
    const out = [];
    const pool = [...kinds];
    let ok = true;
    for (let n = 0; n < want && ok; n++) {
      const kind = pool.splice(rng.int(pool.length), 1)[0], ev = EVENTS[kind];
      const dur = cfg.dur[0] + rng.next() * (cfg.dur[1] - cfg.dur[0]);
      const start = cfg.from + rng.next() * (cfg.until - dur - cfg.from);
      const end = start + dur;
      if (ev.avoidHidden && overlapsHidden(start, end)) { ok = false; break; }
      if (out.some(e => start < e.end + cfg.gap && e.start < end + cfg.gap)) { ok = false; break; }
      out.push({ kind, start, end });
    }
    if (ok) return out.sort((a, b) => a.start - b.start);
  }
  // Alternativa determinística (praticamente nunca usada): um evento a favor no campo aberto.
  return [{ kind: 'sol', start: 25, end: 38 }];
}

// Evento ativo no instante t (no máximo um), ou null.
export function eventAt(events, t) {
  for (const e of events) if (t >= e.start && t < e.end) return e;
  return null;
}

// Efeitos do evento ativo em t. Fora de qualquer evento: identidade.
export function modsAt(events, t) {
  const e = events && eventAt(events, t);
  return e ? { ...IDENTITY, ...pick(EVENTS[e.kind]) } : IDENTITY;
}
function pick(ev) {
  const m = {};
  for (const k of Object.keys(IDENTITY)) if (k in ev) m[k] = ev[k];
  return m;
}
