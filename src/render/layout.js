// Geometria da tela, calculada para o tamanho real da janela (pixels CSS).
// Função pura: os testes conferem o layout em várias resoluções sem navegador.

import { SIDE } from '../net/formations.js';

export const MIN_W = 1000, MIN_H = 600;   // abaixo disso, aviso pedindo janela maior

// Blocos das colunas laterais: altura mínima (em unidades de k) e peso na divisão da sobra.
export const LEFT_BLOCKS = [
  { id: 'title', min: 64, weight: 0 },
  { id: 'orders', min: 270, weight: 0.12 },
  { id: 'mgraph', min: 112, weight: 0.72 },
  { id: 'help', min: 182, weight: 0.16 }
];
export const RIGHT_BLOCKS = [
  { id: 'clock', min: 78, weight: 0 },
  { id: 'ready', min: 122, weight: 0.05 },
  { id: 'schkoppe', min: 168, weight: 0.12 },
  { id: 'energy', min: 96, weight: 0.33 },
  { id: 'weights', min: 180, weight: 0.5 }
];

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);

// Empilha os blocos de uma coluna entre top e bottom, dividindo a sobra pelos pesos.
function stack(spec, x, w, top, bottom, gap, k) {
  const avail = bottom - top - gap * (spec.length - 1);
  const extra = Math.max(0, avail - sum(spec, b => b.min * k));
  const wsum = sum(spec, b => b.weight) || 1;
  const out = {};
  let y = top;
  spec.forEach((b, i) => {
    const last = i === spec.length - 1;
    const h = last ? bottom - y : Math.floor(b.min * k + extra * b.weight / wsum);
    out[b.id] = { id: b.id, x, y, w, h };
    y += h + gap;
  });
  return out;
}

let memo = null;
export function computeLayout(W, H, DPR = 1) {
  if (memo && memo.W === W && memo.H === H && memo.DPR === DPR) return memo;
  const tooSmall = W < MIN_W || H < MIN_H;
  const g = Math.round(clamp(W * 0.006, 6, 12));
  const s = H / 720;                                   // escala de sprites e efeitos

  // Campo central: altura toda, ~40% da largura.
  const fieldW = Math.round(W * 0.4);
  const sideW = Math.floor((W - fieldW - 4 * g) / 2);
  const field = { id: 'field', x: 2 * g + sideW, y: 0, w: fieldW, h: H };

  // Escala das laterais: limitada pela altura e pela largura das colunas.
  let k = clamp(Math.min(H / 720, sideW / 340), 0.7, 1.7);
  const usable = H - 2 * g;
  for (const spec of [LEFT_BLOCKS, RIGHT_BLOCKS]) {
    const need = sum(spec, b => b.min) + 0;
    const room = usable - g * (spec.length - 1);
    if (need * k > room) k = room / need;
  }
  const left = stack(LEFT_BLOCKS, g, sideW, g, H - g, g, k);
  const right = stack(RIGHT_BLOCKS, field.x + fieldW + g, sideW, g, H - g, g, k);

  // Tropa: ~60% do tamanho anterior, centrada e encostada no fundo do campo.
  const pitch = 0.6 * 22 * s, cell = pitch * 19 / 22;
  const gw = SIDE * pitch - (pitch - cell);
  const troop = { x: field.x + (fieldW - gw) / 2, y: H - gw - 0.5 * pitch, w: gw, h: gw, pitch, cell };

  const strip = { x: field.x, y: 0, w: fieldW, h: Math.round(24 * s) };   // progresso até Recife
  const laneTop = strip.h + 28 * s;                                         // onde as ameaças surgem
  const impactY = troop.y - 8 * s;                                          // linha de impacto
  // Aviso de trecho: no alto do terço central (longe da faixa de entrada e do ponto em que o
  // inimigo sai da mata).
  const banner = { x: field.x + 30 * s, w: fieldW - 60 * s, h: 54 * s, cy: H / 3 + 27 * s + 6 * s };
  banner.y = banner.cy - banner.h / 2;
  // Anúncio de evento: logo abaixo do aviso de trecho, ainda no terço central.
  const eventBanner = { x: banner.x, w: banner.w, h: 50 * s, y: banner.y + banner.h + 10 * s };

  const c = right.clock, fb = 22 * k;
  const fsButton = { x: c.x + c.w - fb - 8 * k, y: c.y + 8 * k, w: fb, h: fb };

  // Telas sobrepostas (menu, largada, pausa, resultado): desenho virtual 1280×720 centrado.
  const s2 = Math.min(W / 1280, H / 720);
  const overlay = { s: s2, ox: (W - 1280 * s2) / 2, oy: (H - 720 * s2) / 2 };

  memo = {
    W, H, DPR, g, s, k, tooSmall, field, strip, troop, laneTop, impactY, banner, eventBanner, fsButton, overlay,
    left, right, blocks: [field, ...Object.values(left), ...Object.values(right)]
  };
  return memo;
}

// Coordenadas da janela → coordenadas virtuais das telas sobrepostas.
export const toOverlay = (L, x, y) => [(x - L.overlay.ox) / L.overlay.s, (y - L.overlay.oy) / L.overlay.s];
