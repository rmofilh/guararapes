// Peças básicas de desenho reutilizadas pelos painéis e telas.

import { X } from '../engine/canvas.js';
import { K } from './theme.js';
import { N, SIDE, PATTERNS } from '../net/formations.js';

export function frame(x, y, w, h) {
  X.fillStyle = K.panel; X.fillRect(x, y, w, h);
  X.strokeStyle = K.line; X.lineWidth = 1; X.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  X.strokeStyle = K.faint; X.strokeRect(x + 5.5, y + 5.5, w - 11, h - 11);
}

export function text(s, x, y, font, color = K.ink, align = 'left') {
  X.font = font; X.fillStyle = color; X.textAlign = align; X.fillText(s, x, y);
}

// Barra de progresso; `danger` marca em vermelho a faixa a partir dessa fração.
export function bar(x, y, w, h, frac, color, danger) {
  X.fillStyle = K.paper; X.fillRect(x, y, w, h);
  if (danger) { X.fillStyle = 'rgba(178,54,31,0.14)'; X.fillRect(x + w * danger, y, w * (1 - danger), h); }
  X.fillStyle = color; X.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  X.strokeStyle = K.line; X.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

// Miniatura da formação k.
export function miniPattern(k, x, y, s) {
  for (let i = 0; i < N; i++) {
    const r = (i / SIDE) | 0, c = i % SIDE;
    X.fillStyle = PATTERNS[k][i] > 0 ? K.red : 'rgba(35,30,24,0.08)';
    X.fillRect(x + c * s, y + r * s, s - 1, s - 1);
  }
}
