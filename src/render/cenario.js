// Cenários dos trechos (skill arte-guararapes, seção 9): o chão visto de cima, rolando com a marcha.
//
// O chão vive no ESPAÇO DA ROTA: cada trecho ocupa o seu intervalo de distância percorrida
// (route.js: distanceAt), e o ponto da rota sob o centro da tropa é sempre a distância do instante
// atual. A âncora é o FUNDO DA TROPA (correção C3, decisão do autor): no instante em que o trecho
// muda, a borda entalhada, com os dentes, já passou a tropa inteira, e todo o chão sob a tropa é o
// do trecho das regras (antes, ancorado no centro, o chão velho ficava ~1,2 s sob as fileiras de
// trás). O próximo trecho entra pelo alto antes de a tropa chegar nele. Depois do fim da rota vem o mar diante de Recife.
//
// Cada cenário é uma faixa vertical pronta (cenario-*.svg, convertida UMA vez na largura do campo e
// na densidade da camada) que só é deslocada: por quadro, só cópias de imagem. Entre dois trechos,
// uma borda entalhada irregular (fixa no chão) com um traço de goiva em tinta.
// Só desenho: nada aqui é lido pelas regras.

import { SEGMENTS, distanceAt } from '../game/route.js';
import { DUR } from '../config.js';
import { travelTime, visibleWindow } from '../game/spawner.js';
import { preparar, variante } from '../art/sprites.js';
import { C } from '../art/paleta.js';
import { makeRng } from '../engine/random.js';

// Pixels de cenário por unidade de distância (na escala s = 1). 60 (era 34, decisão do autor na
// etapa 3): o próximo trecho aparece no alto ~10 unidades antes (era ~19), e o chão ainda anda bem
// mais devagar que as ameaças (no máximo 96 px/s contra 153 px/s ou mais).
export const SCROLL = 60;
export const MAR_DEPOIS = 4;
const BANDA = 18;                  // meia altura da borda entalhada entre dois chãos (×s)       // o mar começa esta distância depois do fim da rota
const D_FIM = distanceAt(DUR);

export const CENARIOS = { boqueirao: C.terra, campo: C.terra, mata: C.mata, mangue: C.lama, recife: C.couro, mar: C.anil };
const CEN_DO_TRECHO = { boqueirao: 'boqueirao', campo: 'campo', mata1: 'mata', mangue: 'mangue', mata2: 'mata', recife: 'recife' };
export const SPRITES_CENARIO = [...Object.keys(CENARIOS).map(c => 'cenario-' + c), 'copa', 'copa-borda'];

// Faixas no espaço da rota: [d0, d1) de cada cenário (antes do início, o Boqueirão; depois do fim, Recife e o mar).
export const FAIXAS = (() => {
  const out = SEGMENTS.map(s => ({ cen: CEN_DO_TRECHO[s.id], d0: distanceAt(s.from), d1: distanceAt(s.to) }));
  out[0].d0 = -Infinity;
  out[out.length - 1].d1 = D_FIM + MAR_DEPOIS;
  out.push({ cen: 'mar', d0: D_FIM + MAR_DEPOIS, d1: Infinity });
  // a borda entalhada de cada fronteira: pontos fixos (sorteio próprio, sempre o mesmo)
  out.forEach((f, i) => {
    const r = makeRng(7919 * (i + 1)), n = 30;
    f.recorte = Array.from({ length: n + 1 }, (_, k) => {
      const lingua = r.next() < 0.18 ? (r.next() < 0.5 ? -1 : 1) * (0.7 + 0.5 * r.next()) : 0;   // "línguas" de terreno
      return Math.max(-1, Math.min(1, (r.next() - 0.5) * 0.9 + lingua + 0.25 * Math.sin(k * 0.9 + i)));
    });
  });
  return out;
})();

// Prepara as faixas para a largura do campo e a densidade dada (uma vez por tamanho).
export function prepararCenarios(L, dpr = L.DPR) {
  return Promise.all(SPRITES_CENARIO.map(n => preparar(n, L.field.w, dpr)));
}

// Faixa pronta: na densidade pedida ou, enquanto ela não fica pronta, na densidade da tela.
function faixa(nome, L, dpr) {
  const img = variante(nome, L.field.w, dpr);
  if (img) return img;
  preparar(nome, L.field.w, dpr).catch(() => {});
  return dpr !== L.DPR ? variante(nome, L.field.w, L.DPR) : null;
}

// Geometria comum (exportada para os testes e para os eventos).
export function geometria(L, t) {
  const pxD = SCROLL * L.s, dNow = distanceAt(Math.max(0, t));
  // fundo da tropa = distância atual, com folga para os dentes da borda
  const ancora = L.troop.y + L.troop.h + 0.9 * BANDA * L.s;
  return { pxD, dNow, ancora, yDe: d => ancora - (d - dNow) * pxD };
}

// Copia a faixa de cenário na altura [ya, yb] (px CSS), com a fase presa ao chão, alinhada aos
// pixels da camada (cópia 1:1, sem reamostrar). px = pixels da camada por px CSS.
function ladrilhar(X, img, L, ya, yb, y0, px, cor) {
  const f = L.field;
  if (yb <= ya) return;
  if (!img) { X.fillStyle = cor; X.fillRect(f.x, ya, f.w, yb - ya); return; }
  const hp = img.cssH, k = img.height / hp;           // altura do ladrilho (CSS) e px da imagem por CSS
  const snap = v => Math.round(v * px) / px;
  let ty = y0 + Math.floor((ya - y0) / hp) * hp;
  for (; ty < yb; ty += hp) {
    const a = snap(Math.max(ya, ty)), b = snap(Math.min(yb, ty + hp));
    if (b <= a) continue;
    const sy = (a - ty) * k, sh = (b - a) * k;
    X.drawImage(img, 0, Math.max(0, sy), img.width, Math.min(img.height - Math.max(0, sy), sh), f.x, a, f.w, b - a);
  }
}

// O chão inteiro do campo no instante t. px: pixels da camada por px CSS (ajuste aos pixels).
export function desenharChao(X, L, t, px = L.DPR) {
  const f = L.field, top = f.y, bot = f.y + f.h, g = geometria(L, t);
  const dTop = g.dNow + (g.ancora - top) / g.pxD, dBot = g.dNow - (bot - g.ancora) / g.pxD;
  const y0 = g.yDe(0), banda = BANDA * L.s;
  const img = cen => faixa('cenario-' + cen, L, px);
  for (const fx of FAIXAS) {
    if (fx.d1 <= dBot || fx.d0 >= dTop) continue;
    const ya = Math.max(top, g.yDe(Math.min(fx.d1, dTop))), yb = Math.min(bot, g.yDe(Math.max(fx.d0, dBot)));
    ladrilhar(X, img(fx.cen), L, ya, yb, y0, px, CENARIOS[fx.cen]);
  }
  // fronteiras: o cenário de baixo (A) avança na banda e o de cima (B) entra recortado em dentes
  for (let i = 1; i < FAIXAS.length; i++) {
    const B = FAIXAS[i], A = FAIXAS[i - 1], y = g.yDe(B.d0);
    if (y < top - banda || y > bot + banda) continue;
    ladrilhar(X, img(A.cen), L, Math.max(top, y - banda), Math.min(bot, y), y0, px, CENARIOS[A.cen]);
    const pts = B.recorte, n = pts.length - 1, xs = k => f.x + (f.w * k) / n;
    X.save();
    X.beginPath(); X.moveTo(f.x - 2, y - banda - 2); X.lineTo(f.x + f.w + 2, y - banda - 2);
    for (let k = n; k >= 0; k--) X.lineTo(xs(k), y + pts[k] * banda * 0.9);
    X.closePath(); X.clip();
    ladrilhar(X, img(B.cen), L, Math.max(top, y - banda - 2), Math.min(bot, y + banda), y0, px, CENARIOS[B.cen]);
    X.restore();
    X.beginPath();
    for (let k = 0; k <= n; k++) k ? X.lineTo(xs(k), y + pts[k] * banda * 0.9) : X.moveTo(xs(k), y + pts[k] * banda * 0.9);
    X.strokeStyle = C.tinta; X.lineWidth = Math.max(1.5, 2.2 * L.s); X.lineJoin = 'round'; X.stroke();
    X.lineWidth = 1;
  }
}

// ---------------- Copas da mata ----------------
// Entrada suave de um terreno (0..1) pelo tempo. Entra como antes (0,6 s antes do trecho) e sai
// ANTES do fim (correção C3): em to já vale 0, e nada da mata fica no trecho seguinte. Não há
// ameaça escondida nesse último 0,6 s (a janela visível da mata é de pelo menos 1 s).
export function presence(t, terrainId) {
  let a = 0;
  for (const s of SEGMENTS) if (s.terrain === terrainId) {
    const k = Math.min(t - s.from + 0.6, s.to - t) / 0.6;
    a = Math.max(a, Math.max(0, Math.min(1, k)));
  }
  return a;
}

// Área coberta pelas copas: EXATAMENTE a da folhagem de antes (a regra de visibilidade não muda).
// Sólida de field.y até field.y + h; a franja recortada só na faixa h … h + 22·s.
export function areaCopas(L, t) {
  const tr = travelTime(Math.max(t, 0.01));
  const edgeY = L.laneTop + (L.impactY - L.laneTop) * (1 - visibleWindow(tr) / tr) + 6 * L.s;
  const a = presence(t, 'mata'), top = L.field.y;
  return { a, top, h: (edgeY - top) * a, franja: 22 * L.s };
}

export function desenharCopas(X, L, t, px = L.DPR) {
  const { a, top, h, franja } = areaCopas(L, t);
  if (a <= 0) return;
  const f = L.field, g = geometria(L, t);
  const copa = faixa('copa', L, px), borda = faixa('copa-borda', L, px);
  X.save();
  X.beginPath(); X.rect(f.x, top, f.w, h + franja); X.clip();
  // as copas correm a 60% da velocidade do chão (estão mais perto da câmera)
  ladrilhar(X, copa, L, top, top + h, top + ((g.dNow * g.pxD * 0.6) % (copa ? copa.cssH : 1)), px, C.mata);
  if (borda) {
    // a emenda da franja (y = 16 de 44 em copa-borda.svg) fica sobre o corte reto do ladrilho
    const bh = borda.cssH, by = top + h - bh * (16 / 44);
    X.drawImage(borda, f.x, Math.round(by * px) / px, f.w, bh);
  }
  X.restore();
}
