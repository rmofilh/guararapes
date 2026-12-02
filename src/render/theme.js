// Paleta e tipografia.

export const K = {
  bg: '#E7DDC6', paper: '#EFE7D4', panel: '#E9DFC8', ink: '#231E18', soft: '#6E6150',
  faint: 'rgba(35,30,24,0.13)', line: 'rgba(35,30,24,0.35)',
  red: '#B2361F', redDark: '#7C2213', blue: '#2B3A67', blueSoft: 'rgba(43,58,103,0.18)',
  gold: '#B0802A', green: '#4F6B2E',
  redLight: '#D8805F'   // terceiro tom da tropa (gráfico de m)
};

export const SERIF = '"Palatino Linotype","Book Antiqua",Palatino,"URW Palladio L",Georgia,serif';

// Fonte do canvas: f(tamanho, peso, itálico).
export const f = (size, w = 400, italic = false) => `${italic ? 'italic ' : ''}${w} ${size}px ${SERIF}`;

// Número com vírgula decimal.
export const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',');
