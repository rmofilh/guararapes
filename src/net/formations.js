// As formações de batalha: as memórias que a rede guarda.

export const SIDE = 10;
export const N = SIDE * SIDE;   // um neurônio por soldado

// Cada formação é a tática de um líder, com a sua arma, e vence um tipo de inimigo.
// O índice da formação é também o índice do inimigo que ela vence.
export const LEADERS = [
  { weapon: 'Espingarda', leader: 'Vidal de Negreiros', enemy: 'granadeiros',
    why: 'fogo de longe, antes que eles se aproximem' },
  { weapon: 'Facão', leader: 'Henrique Dias', enemy: 'mosqueteiros',
    why: 'chega enquanto eles recarregam' },
  { weapon: 'Arco e flecha', leader: 'Camarão', enemy: 'artilharia',
    why: 'tropa dispersa, sem alvo para o canhão' }
];
export const NAMES = LEADERS.map(l => l.weapon);
export const ENEMIES = LEADERS.map(l => l.enemy);

// Maior |m| permitida entre duas memórias diferentes (são ortogonais).
export const MAX_CROSS_OVERLAP = 0;

// Três memórias (±1): anel, faixa horizontal e faixa vertical.
// Foram escolhidas para serem ortogonais entre si (produto interno = 0).
export const PATTERNS = [new Int8Array(N), new Int8Array(N), new Int8Array(N)];
for (let r = 0; r < SIDE; r++) for (let c = 0; c < SIDE; c++) {
  const i = r * SIDE + c, d = Math.max(Math.abs(r - 4.5), Math.abs(c - 4.5));
  PATTERNS[0][i] = (d > 2 && d < 4) ? 1 : -1;      // anel
  PATTERNS[1][i] = (r >= 3 && r <= 7) ? 1 : -1;    // faixa horizontal
  PATTERNS[2][i] = (c >= 3 && c <= 7) ? 1 : -1;    // faixa vertical
}
