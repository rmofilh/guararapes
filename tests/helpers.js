// Utilidades compartilhadas pelos testes.

import { createGame } from '../src/game/battle.js';
import { INTRO_TIME } from '../src/config.js';
import { HopfieldNet } from '../src/net/hopfield.js';
import { PATTERNS, N } from '../src/net/formations.js';
import { makeRng } from '../src/engine/random.js';

export const DT = 1 / 60;

export const newNet = (seed = 1) => new HopfieldNet(PATTERNS, makeRng(seed));

export const hamming = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) d += a[i] !== b[i]; return d; };

export const neg = p => Int8Array.from(p, x => -x);

// Cópia de p com os índices dados invertidos.
export function withFlips(p, idx) { const v = Int8Array.from(p); for (const i of idx) v[i] = -v[i]; return v; }

// Cópia de p com k neurônios invertidos (os k primeiros de uma permutação).
export const flipK = (p, k, rng) => withFlips(p, rng.shuffle(N).slice(0, k));

// Partida já em combate (largada concluída).
export function playingGame(seed = 1, opts = {}) {
  const g = createGame({ seed, ...opts });
  g.start(seed);
  for (let t = 0; t <= INTRO_TIME + DT; t += DT) g.update(DT);
  g.state.events.length = 0;
  return g;
}

// Partida em combate sem ameaças (para montar situações à mão).
export function quietGame(seed = 1) {
  const g = playingGame(seed);
  g.state.pending = null; g.state.threats = [];
  return g;
}

// Jogador que sempre acerta: ordena a formação da próxima ameaça.
export function perfectBot(g) {
  const s = g.state;
  let th = null;
  for (const x of s.threats) if (!th || x.t1 < th.t1) th = x;
  // (a próxima ameaça só ganha tipo ao ser lançada: o bot só conhece as que estão em campo)
  if (th && s.target !== th.type) g.giveOrder(th.type);
}

export { PATTERNS, N };
