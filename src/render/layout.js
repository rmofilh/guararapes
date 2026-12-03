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

// Modo apresentação: a coluna da direita mostra a rede ao vivo (m no lugar do relógio, que não faz
// sentido fora da partida); a coluna da esquerda e o alto do campo viram o palco dos folhetos.
export const PRES_RIGHT = [
  { id: 'mgraph', min: 112, weight: 0.3 },
  { id: 'ready', min: 122, weight: 0.05 },
  { id: 'schkoppe', min: 168, weight: 0.1 },
  { id: 'energy', min: 96, weight: 0.25 },
  { id: 'weights', min: 180, weight: 0.3 }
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

// Tamanho da tropa (decisão do autor, etapa 2: escala G). O soldado é desenhado maior que a
// célula (sold, em células) e a grade cresce na horizontal (gradeX) e na vertical (gradeY), para as
// fileiras não se espremerem. Os tempos das ameaças não mudam; o caminho em pixels fica um pouco
// mais curto, porque a tropa sobe junto com a grade.
export const TROPA = { sold: 1.6, gradeX: 1.25, gradeY: 1.175 };

// Passo da grade de antes (base) e célula da tropa para a altura H (pixels CSS).
export const troopPitch = H => 0.6 * 22 * (H / 720);
export const troopCell = H => troopPitch(H) * 19 / 22;
// Larguras de desenho: soldado, inimigo (~1,5× o soldado) e artilharia (mesma escala, sprite mais largo).
export const soldierWidth = H => TROPA.sold * troopCell(H);
export const enemyWidth = H => 1.5 * soldierWidth(H);
export const artilleryWidth = H => enemyWidth(H) * 80 / 48;

// Cartões do painel de ordens (um por terço) e o tamanho do retrato do líder em cada um. Pura: o
// mesmo tamanho é preparado na carga (arte.js) e desenhado pelos painéis (hud.js).
export const RETRATO_ALT = 140 / 120;   // altura / largura dos retratos (viewBox 120 × 140)
export function cartoesDeOrdem(b, k) {
  const top = b.y + 28 * k, avail = b.y + b.h - 8 * k - top, gap = 6 * k;
  const ch = Math.min(86 * k, (avail - 2 * gap) / 3), cw = b.w - 20 * k, cx = b.x + 10 * k;
  const retrato = Math.round(Math.min(54 * k, (ch - 10 * k) / RETRATO_ALT));
  return { retrato, cartoes: [0, 1, 2].map(i => ({ x: cx, y: top + i * (ch + gap), w: cw, h: ch })) };
}

// Posição de uma ameaça na pista (px CSS): centro da coluna e os pés, no instante t.
export const ameacaX = (L, th) => L.troop.x + th.col * L.troop.pitchX + L.troop.cell / 2;
export function ameacaY(L, th, t) {
  const p = Math.max(0, Math.min(1, (t - th.t0) / (th.t1 - th.t0)));
  return L.laneTop + (L.impactY - L.laneTop) * p;
}

let memo = null, memoPres = null;
// modo: '' (a partida) ou 'apresentacao'.
export function computeLayout(W, H, DPR = 1, modo = '') {
  if (modo === 'apresentacao') return layoutApresentacao(W, H, DPR);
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

  // Tropa: centrada e encostada no fundo do campo. pitch = passo vertical; pitchX = horizontal.
  const base = troopPitch(H), cell = troopCell(H), pitch = base * TROPA.gradeY, pitchX = base * TROPA.gradeX;
  const gh = SIDE * pitch - (pitch - cell), gw = SIDE * pitchX - (pitchX - cell);
  const troop = {
    x: field.x + (fieldW - gw) / 2, y: H - gh - 0.5 * base, w: gw, h: gh, pitch, pitchX, cell,
    soldierW: soldierWidth(H), enemyW: enemyWidth(H), artilleryW: artilleryWidth(H)
  };

  const strip = { x: field.x, y: 0, w: fieldW, h: Math.round(24 * s) };   // progresso até Recife
  const laneTop = strip.h + 28 * s;                                         // onde as ameaças surgem
  const impactY = troop.y - 8 * s;                                          // linha de impacto

  // retratos dos painéis: o do líder em cada cartão de ordem e o pequeno do Schkoppe
  const retratos = { cartao: cartoesDeOrdem(left.orders, k).retrato, schkoppe: Math.round(34 * k) };

  const c = right.clock, fb = 22 * k;
  const fsButton = { x: c.x + c.w - fb - 8 * k, y: c.y + 8 * k, w: fb, h: fb };

  memo = {
    W, H, DPR, g, s, k, tooSmall, field, strip, troop, laneTop, impactY, fsButton, retratos,
    left, right, blocks: [field, ...Object.values(left), ...Object.values(right)]
  };
  return memo;
}

// Layout do modo apresentação: o mesmo campo, a mesma tropa e os mesmos retratos da partida.
//   palco: onde os folhetos ficam pendurados. As folhas estreitas ocupam a coluna da esquerda
//          (o campo fica livre para a demonstração); as largas ocupam a coluna e o alto do campo,
//          sempre acima da tropa.
//   nav:   embaixo da coluna da esquerda, os carimbos ← · → · Espaço · Esc e o "folheto N de 15".
//   u:     escala da tipografia dos folhetos (1 em 1366×768).
function layoutApresentacao(W, H, DPR) {
  if (memoPres && memoPres.W === W && memoPres.H === H && memoPres.DPR === DPR) return memoPres;
  const base = computeLayout(W, H, DPR), { g, field, troop, s } = base;
  let k = base.k;
  const room = H - 2 * g - g * (PRES_RIGHT.length - 1), need = sum(PRES_RIGHT, b => b.min);
  if (need * k > room) k = room / need;
  const right = stack(PRES_RIGHT, field.x + field.w + g, base.right.clock.w, g, H - g, g, k);
  const sideW = base.left.title.w, u = Math.min(H / 768, W / 1366);
  const navH = Math.round(Math.max(64, 64 * u));
  const nav = { id: 'nav', x: g, y: H - g - navH, w: sideW, h: navH };
  // o botão de tela cheia vai para o canto do gráfico de m (o relógio não aparece aqui)
  const m = right.mgraph, fb = 22 * k;
  const fsButton = { x: m.x + m.w - fb - 8 * k, y: m.y + 8 * k, w: fb, h: fb };
  const topo = base.strip.h;
  const palco = {
    x: g, y: 0, w: field.x + field.w - g, h: H, topo,
    estreita: { x: g, w: sideW, fundo: nav.y - g },
    larga: { x: g, w: field.x + field.w - g - Math.round(4 * s), fundo: Math.round(troop.y - 14 * s) }
  };
  memoPres = {
    ...base, modo: 'apresentacao', k, u, right, left: { nav }, nav, palco, fsButton,
    blocks: [field, nav, ...Object.values(right)]
  };
  return memoPres;
}

