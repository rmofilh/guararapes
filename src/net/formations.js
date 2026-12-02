// As formações de batalha: as memórias que a rede guarda.

export const SIDE = 10;
export const N = SIDE * SIDE;   // um neurônio por soldado

// Cada formação é a tática de um líder, com a sua arma, e vence um tipo de inimigo.
// O índice da formação é também o índice do inimigo que ela vence.
export const LEADERS = [
  { weapon: 'Espingarda', leader: 'Vidal de Negreiros', formation: 'linha de tiro', enemy: 'granadeiros',
    why: 'fogo de longe, antes que eles se aproximem' },
  { weapon: 'Facão', leader: 'Henrique Dias', formation: 'cunha de assalto', enemy: 'mosqueteiros',
    why: 'chega enquanto eles recarregam' },
  { weapon: 'Arco e flecha', leader: 'Camarão', formation: 'ordem dispersa', enemy: 'artilharia',
    why: 'tropa dispersa, sem alvo para o canhão' }
];
export const NAMES = LEADERS.map(l => l.weapon);
export const FORMATIONS = LEADERS.map(l => l.formation);
export const ENEMIES = LEADERS.map(l => l.enemy);

// Maior |m| permitida entre duas memórias diferentes (hoje: 0,08).
export const MAX_CROSS_OVERLAP = 0.25;

// Três memórias (±1), formações táticas:
// - linha de tiro: 5 fileiras horizontais (linhas 3 a 7);
// - cunha de assalto: triângulo com a ponta para cima (larguras 2, 2, 4, 4, …, 10, 10);
// - ordem dispersa: tabuleiro, um soldado sim, um não.
const CUNHA = [2, 2, 4, 4, 6, 6, 8, 8, 10, 10];
export const PATTERNS = [new Int8Array(N), new Int8Array(N), new Int8Array(N)];
for (let r = 0; r < SIDE; r++) for (let c = 0; c < SIDE; c++) {
  const i = r * SIDE + c;
  PATTERNS[0][i] = (r >= 3 && r <= 7) ? 1 : -1;                                        // linha de tiro
  PATTERNS[1][i] = (c >= (SIDE - CUNHA[r]) / 2 && c < (SIDE + CUNHA[r]) / 2) ? 1 : -1;  // cunha de assalto
  PATTERNS[2][i] = (r + c) % 2 === 0 ? 1 : -1;                                          // ordem dispersa
}
