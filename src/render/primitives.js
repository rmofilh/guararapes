// Peças básicas de desenho reutilizadas pelos painéis e telas.

import { X } from './ctx.js';
import { K } from './theme.js';
import { N, SIDE, PATTERNS } from '../net/formations.js';

// Bloco atual: os textos nunca passam da borda interna dele (maxWidth do fillText).
let block = null;
export const PAD = 4;
export function setBlock(rect) { block = rect; }

// Gancho para os testes registrarem cada texto desenhado.
export const textHook = { fn: null };

export function frame(x, y, w, h) {
  X.fillStyle = K.panel; X.fillRect(x, y, w, h);
  X.strokeStyle = K.line; X.lineWidth = 1; X.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  X.strokeStyle = K.faint; X.strokeRect(x + 4.5, y + 4.5, w - 9, h - 9);
}

export function text(s, x, y, font, color = K.ink, align = 'left') {
  X.font = font; X.fillStyle = color; X.textAlign = align;
  let maxW;
  if (block) {
    const l = block.x + PAD, r = block.x + block.w - PAD;
    maxW = Math.max(1, align === 'left' ? r - x : align === 'right' ? x - l : 2 * Math.min(x - l, r - x));
    X.fillText(s, x, y, maxW);
  } else X.fillText(s, x, y);
  if (textHook.fn) textHook.fn({ s: String(s), x, y, font, align, block, maxW });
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
    X.fillRect(x + c * s, y + r * s, Math.max(1, s - 1), Math.max(1, s - 1));
  }
}
