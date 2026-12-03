// Paleta e tipografia dos painéis e do campo (skill arte-guararapes, seções 2, 3 e 10).
// Só cores da paleta (art/paleta.js); os tons suaves são a tinta com transparência.
// IM Fell English nos títulos e números grandes; EB Garamond nos textos menores.

import { C } from '../art/paleta.js';

export const FELL = '"IM Fell English", Georgia, serif';
export const GARAMOND = '"EB Garamond", Georgia, serif';
const tinta = a => `rgba(30,26,22,${a})`;

export const K = {
  bg: C.sombra, paper: C.papel, panel: C.papel, ink: C.tinta,
  soft: tinta(0.72), faint: tinta(0.14), line: tinta(0.45),
  red: C.urucum, redDark: C.urucum, redLight: C.urucum, blue: C.anil, blueSoft: 'rgba(44,90,115,0.18)',
  gold: C.ocre, green: C.mata, orange: C.laranja, orangeSoft: 'rgba(224,122,31,0.42)'
};

export const SERIF = GARAMOND;

// Fonte do canvas: f(tamanho, peso, itálico) em EB Garamond; fT(tamanho, itálico) em IM Fell.
export const f = (size, w = 400, italic = false) => `${italic ? 'italic ' : ''}${w} ${size}px ${GARAMOND}`;
export const fT = (size, italic = false) => `${italic ? 'italic ' : ''}400 ${size}px ${FELL}`;
// Números do placar e dos painéis: algarismos modernos (lining) e tabulares da EB Garamond, que são
// os padrão desta fonte (os da IM Fell são antigos, e o "1" parece um "I").
export const fN = (size, w = 500) => `${w} ${size}px ${GARAMOND}`;

// Número com vírgula decimal.
export const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',');
