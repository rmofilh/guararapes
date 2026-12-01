// Aleatoriedade com semente (mulberry32): a mesma semente gera sempre a mesma partida.
// Toda a lógica do jogo usa um gerador destes; nada de Math.random nas regras.

export function makeRng(seed = 1) {
  let a = (seed >>> 0) || 0x9e3779b9;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    // Inteiro em [0, n).
    int: n => (next() * n) | 0,
    // Real em [a, b).
    range: (lo, hi) => lo + next() * (hi - lo),
    // Amostra normal padrão (Box–Muller).
    gauss: () => Math.sqrt(-2 * Math.log(next() + 1e-12)) * Math.cos(2 * Math.PI * next()),
    // Permutação aleatória de 0..n-1 (Fisher–Yates).
    shuffle(n) {
      const p = [...Array(n).keys()];
      for (let i = n - 1; i > 0; i--) {
        const j = (next() * (i + 1)) | 0;
        [p[i], p[j]] = [p[j], p[i]];
      }
      return p;
    }
  };
}

// Semente nova para cada partida jogada de verdade.
export const freshSeed = () => (Date.now() ^ (performance.now() * 1000)) >>> 0;

// Gerador só para efeitos visuais e sonoros (não afeta as regras).
export const fxRng = makeRng(freshSeed());
