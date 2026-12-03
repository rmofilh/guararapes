// Colunas laterais, em blocos que dividem a altura da janela.
// Esquerda: título, ordens, gráfico de m e "Como a rede funciona".
// Direita: tempo e pontos, prontidão e ruído, energia, matriz W e memória.
// Posições em múltiplos de L.k (escala das laterais).
// Na camada base (engine/canvas.js), cada bloco só é redesenhado quando muda o que ele mostra: a
// "entrada" de cada bloco reúne esses valores, já arredondados como aparecem na tela, e o desenho
// do bloco só usa o que está nela (ou o que ela resume, como o histórico dos gráficos).

import { X, makeCanvas, setContext } from './ctx.js';
import { KEY_LABELS } from '../engine/input.js';
import { musica } from '../engine/musica.js';
import { DUR, GRADE } from '../config.js';
import { K, f, fmt } from './theme.js';
import { frame, text, bar, miniPattern, setBlock, textHook } from './primitives.js';
import { fx } from './effects.js';
import { N, NAMES, FORMATIONS, LEADERS, ENEMIES } from '../net/formations.js';
import { EVENTS } from '../game/events.js';

export const M_COLORS = [K.redDark, K.red, K.redLight];   // uma cor por formação

// ---------- Matriz W como mapa de calor (vermelho positivo, azul negativo) ----------
let wImg = null, wDrawnVersion = -1;
function wImage(net) {
  if (!wImg) wImg = makeCanvas(N, N);
  if (wDrawnVersion === net.weightsVersion) return wImg;
  wDrawnVersion = net.weightsVersion;
  const t = wImg.getContext('2d'), im = t.createImageData(N, N);
  const mx = 0.06;   // escala fixa: o desgaste aparece como granulado
  for (let i = 0; i < N * N; i++) {
    const v = Math.max(-1, Math.min(1, net.W[i] / mx)), o = i * 4;
    const base = [239, 231, 212], tgt = v > 0 ? [178, 54, 31] : [43, 58, 103], a = Math.abs(v);
    for (let c = 0; c < 3; c++) im.data[o + c] = base[c] + (tgt[c] - base[c]) * a;
    im.data[o + 3] = 255;
  }
  t.putImageData(im, 0, 0);
  return wImg;
}

const header = (b, k, s) => text(s, b.x + 14 * k, b.y + 19 * k, f(12 * k, 700), K.soft);

// Linha de um gráfico dentro do retângulo (px, py, pw, ph), com valores em [lo, hi].
function plotLine(vals, n, px, py, pw, ph, lo, hi, color, width) {
  if (vals.length < 2) return;
  X.strokeStyle = color; X.lineWidth = width; X.beginPath();
  vals.forEach((e, i) => {
    const x = px + i * (pw / (n - 1)), y = py + ph * (1 - (Math.max(lo, Math.min(hi, e)) - lo) / (hi - lo));
    i ? X.lineTo(x, y) : X.moveTo(x, y);
  });
  X.stroke(); X.lineWidth = 1;
}

function plotBox(px, py, pw, ph) {
  X.fillStyle = K.paper; X.fillRect(px, py, pw, ph);
  X.strokeStyle = K.line; X.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
}

// ---------- Esquerda ----------
function drawTitle(b, k) {
  text('Guararapes', b.x + 14 * k, b.y + 37 * k, f(30 * k, 400), K.ink);
  text('1648 · Pernambuco · rede de Hopfield', b.x + 15 * k, b.y + 55 * k, f(12.5 * k, 400, true), K.soft);
}

const CARD = 74;   // altura de referência do cartão de ordem
function drawOrders(b, k, game, ms) {
  header(b, k, 'Ordens');
  const top = b.y + 27 * k, avail = b.y + b.h - 8 * k - top, gap = 6 * k;
  const ch = Math.min(86 * k, (avail - 2 * gap) / 3), cw = b.w - 20 * k, cx = b.x + 10 * k;
  for (let i = 0; i < 3; i++) {
    const cy = top + i * (ch + gap), y = cy + (ch - CARD * k) / 2, active = game.target === i;
    X.fillStyle = active ? K.paper : 'rgba(239,231,212,0.5)'; X.fillRect(cx, cy, cw, ch);
    X.strokeStyle = active ? K.red : K.faint; X.lineWidth = active ? 2 : 1; X.strokeRect(cx, cy, cw, ch); X.lineWidth = 1;
    const fl = q(fx.orderFlash[i], 20);
    if (fl > 0) { X.fillStyle = `rgba(176,128,42,${fl * 0.25})`; X.fillRect(cx, cy, cw, ch); }
    X.strokeStyle = K.ink; X.strokeRect(cx + 10 * k + 0.5, y + 12 * k + 0.5, 26 * k, 26 * k);
    text(KEY_LABELS[i], cx + 23 * k, y + 31 * k, f(16 * k, 700), K.ink, 'center');
    miniPattern(i, cx + 44 * k, y + 10 * k, 5.4 * k);
    const L = LEADERS[i], tx = cx + 110 * k;
    text(L.weapon, tx, y + 24 * k, f(18 * k, 400), K.ink);
    text(`${L.leader} · ${L.formation}`, tx, y + 39 * k, f(12 * k, 400, true), K.soft);
    text(`vence ${L.enemy}`, tx, y + 53 * k, f(12 * k, 700), K.blue);
    bar(tx, y + 59 * k, cw - 110 * k - 62 * k, 6 * k, (ms[i] + 1) / 2, active ? K.red : K.soft);
    text('m ' + fmt(ms[i]), cx + cw - 10 * k, y + 66 * k, f(11.5 * k, 400), K.soft, 'right');
  }
}

// Gráfico novo: sobreposição m das 3 formações nos últimos segundos.
function drawMGraph(b, k, game) {
  header(b, k, 'Sobreposição m · últimos 8 s');
  const col = (b.w - 28 * k) / 3;
  for (let i = 0; i < 3; i++) {
    const lx = b.x + 14 * k + i * col, ly = b.y + 35 * k;
    X.fillStyle = M_COLORS[i]; X.fillRect(lx, ly - 4 * k, 14 * k, 3 * k);
    text(NAMES[i], lx + 18 * k, ly, f(11.5 * k, game.target === i ? 700 : 400), K.ink);
  }
  const px = b.x + 34 * k, py = b.y + 44 * k, pw = b.x + b.w - 14 * k - px, ph = b.y + b.h - 10 * k - py;
  plotBox(px, py, pw, ph);
  const yOf = m => py + ph * (1 - (m + 1) / 2);
  X.strokeStyle = K.faint; X.beginPath(); X.moveTo(px, yOf(0)); X.lineTo(px + pw, yOf(0)); X.stroke();
  X.setLineDash([4 * k, 4 * k]); X.strokeStyle = 'rgba(176,128,42,0.6)';
  for (const g of [GRADE.perfeito, GRADE.bom]) { X.beginPath(); X.moveTo(px, yOf(g)); X.lineTo(px + pw, yOf(g)); X.stroke(); }
  X.setLineDash([]);
  text('+1', px - 5 * k, py + 9 * k, f(10 * k), K.soft, 'right');
  text('0', px - 5 * k, yOf(0) + 3.5 * k, f(10 * k), K.soft, 'right');
  text('−1', px - 5 * k, py + ph - 2 * k, f(10 * k), K.soft, 'right');
  if (ph > 110 * k) {
    text('Perfeito', px + pw - 5 * k, yOf(GRADE.perfeito) + 12 * k, f(10 * k, 400, true), K.gold, 'right');
    text('Bom', px + pw - 5 * k, yOf(GRADE.bom) + 12 * k, f(10 * k, 400, true), K.gold, 'right');
  }
  const H = game.mHistory;
  for (let i = 0; i < 3; i++) {
    plotLine(H.map(m => m[i]), 170, px + 1, py + 2, pw - 2, ph - 4, -1, 1, M_COLORS[i], game.target === i ? 2.2 : 1.3);
  }
}

const HELP = ['Cada quadrado é um neurônio: +1 soldado, −1 vazio.',
  'Hebb guardou 3 formações na matriz W.',
  'A ordem aplica o termo b por 0,5 s.',
  'Depois a rede segue sozinha: v ← sinal(W·v + b).',
  'Golpes invertem neurônios; erros desgastam W.',
  'Parar fora de uma formação guardada é cair',
  'numa falsa memória; Memória em 0% apaga as',
  'formações. Nos dois casos, a tropa se perde.'];
function drawHelp(b, k) {
  header(b, k, 'Como a rede funciona');
  const lh = Math.min(24 * k, (b.h - 48 * k) / (HELP.length - 1));
  HELP.forEach((l, i) => text(l, b.x + 14 * k, b.y + 40 * k + i * lh, f(13.5 * k, 400), K.ink));
}

// ---------- Direita ----------
// Botão discreto de tela cheia: cantos para fora (entrar) ou para dentro (sair).
function drawFsButton(L, view) {
  const { fsButton: r, k } = L, on = !!view.fullscreen;
  X.fillStyle = K.paper; X.fillRect(r.x, r.y, r.w, r.h);
  X.strokeStyle = K.line; X.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
  const inset = 5 * k, a = (r.w - 2 * inset) * 0.34;
  const x0 = r.x + inset, y0 = r.y + inset, x1 = r.x + r.w - inset, y1 = r.y + r.h - inset;
  X.strokeStyle = K.soft; X.lineWidth = 1.6; X.lineCap = 'square';
  for (const [cx, cy, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
    X.beginPath();
    if (!on) { X.moveTo(cx + dx * a, cy); X.lineTo(cx, cy); X.lineTo(cx, cy + dy * a); }
    else { const px = cx + dx * a, py = cy + dy * a; X.moveTo(px, cy); X.lineTo(px, py); X.lineTo(cx, py); }
    X.stroke();
  }
  X.lineWidth = 1; X.lineCap = 'butt';
}

function drawClock(b, k, game) {
  const left = Math.max(0, DUR - game.t);
  text('Tempo', b.x + 14 * k, b.y + 19 * k, f(12 * k, 700), K.soft);
  text(`${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`, b.x + 14 * k, b.y + 62 * k, f(40 * k, 400), K.ink);
  const sx = b.x + b.w * 0.5;
  text('Pontos', sx, b.y + 19 * k, f(12 * k, 700), K.soft);
  text(game.score.toLocaleString('pt-BR'), sx, b.y + 48 * k, f(24 * k, 400), K.ink);
  text(`combo ×${game.combo}`, sx, b.y + 68 * k, f(13 * k, 400, true), game.combo >= 5 ? K.gold : K.soft);
  // música: discreto, sob o botão de tela cheia (só quando há arquivo de música)
  if (musica.disponivel) text(musica.ligada ? 'M · música' : 'M · sem música', b.x + b.w - 8 * k, b.y + 68 * k, f(13 * k, 400, true), K.soft, 'right');
}

function drawReadiness(b, k, game, net, ms) {
  const x = b.x + 14 * k, w = b.w - 28 * k, pctX = b.x + b.w - 14 * k;
  const labelBlock = { x: b.x, y: b.y, w: b.w - 62 * k, h: b.h };   // rótulo não invade o número à direita
  const mT = ms[game.target], ready = Math.max(0, mT);
  const off = Math.round((1 - mT) / 2 * N);
  setBlock(labelBlock);
  text(`Prontidão · ${FORMATIONS[game.target]}`, x, b.y + 19 * k, f(12 * k, 700), K.soft);
  setBlock(b);
  text(`${Math.round(ready * 100)}%`, pctX, b.y + 19 * k, f(15 * k, 400), K.ink, 'right');
  bar(x, b.y + 27 * k, w, 11 * k, ready, ready >= 0.9 ? K.green : K.gold);
  text(off === 0 ? 'formação completa' : `${off} soldados fora do lugar`, x, b.y + 53 * k, f(13 * k, 400, true), K.soft);

  const bestM = Math.max(...ms), noiseF = Math.max(0, (1 - bestM) / 2);
  setBlock(labelBlock);
  text('Ruído · distância da memória mais próxima', x, b.y + 79 * k, f(12 * k, 700), K.soft);
  setBlock(b);
  text(`${Math.round(noiseF * 100)}%`, pctX, b.y + 79 * k, f(15 * k, 400), noiseF > 0.3 ? K.red : K.ink, 'right');
  bar(x, b.y + 87 * k, w, 11 * k, noiseF / 0.5, noiseF > 0.3 ? K.red : K.ink, 0.6);
  text(net.biasActive ? 'ordem ativa (b ligado)' : net.isStable() ? 'rede estável' : 'rede convergindo…',
    x, b.y + 113 * k, f(13 * k, 400, true), net.biasActive ? K.gold : K.soft);
}

function drawEnergy(b, k, game) {
  header(b, k, 'Energia E = −½ vᵀWv − bᵀv');
  const px = b.x + 14 * k, py = b.y + 28 * k, pw = b.w - 28 * k, ph = b.y + b.h - 10 * k - py;
  plotBox(px, py, pw, ph);
  const hs = game.history;
  if (hs.length > 1) {
    let lo = Infinity, hi = -Infinity; for (const e of hs) { lo = Math.min(lo, e); hi = Math.max(hi, e); }
    const pad = Math.max(4, (hi - lo) * 0.12); lo -= pad; hi += pad;
    plotLine(hs, 170, px + 2, py + 2, pw - 4, ph - 4, lo, hi, K.blue, 1.6);
    text(fmt(hs[hs.length - 1], 1), px + pw - 6 * k, py + 16 * k, f(13 * k, 400), K.blue, 'right');
  }
}

// Mapa de calor o maior possível: legenda ao lado (bloco largo) ou embaixo (bloco alto).
function drawWeights(b, k, game, net) {
  header(b, k, 'Matriz de pesos W (100 × 100, regra de Hebb)');
  const mx = b.x + 14 * k, my = b.y + 28 * k, iw = b.w - 28 * k;
  const side = Math.min(b.h - 38 * k, iw - 170 * k);
  const below = Math.min(iw, b.h - 38 * k - 82 * k);
  const S = Math.max(40, Math.floor(Math.max(side, below)));
  X.imageSmoothingEnabled = false; X.drawImage(wImage(net), mx, my, S, S); X.imageSmoothingEnabled = true;
  X.strokeStyle = K.line; X.strokeRect(mx + 0.5, my + 0.5, S - 1, S - 1);
  const integ = q(net.integrity(), 1000), ex = b.x + b.w - 14 * k;
  const legend = (sx, y0, w) => {
    text('vermelho: peso positivo', sx, y0 + 12 * k, f(12 * k, 400, true), K.red);
    text('azul: peso negativo', sx, y0 + 30 * k, f(12 * k, 400, true), K.blue);
    text('Memória', sx, y0 + 54 * k, f(12 * k, 700), K.soft);
    text(`${Math.round(integ * 100)}%`, sx + w, y0 + 54 * k, f(14 * k, 400), integ < 0.5 ? K.red : K.ink, 'right');
    bar(sx, y0 + 61 * k, w, 8 * k, integ, integ < 0.5 ? K.red : K.green);
  };
  const stats = (sx, y0) => {
    text(`Perfeitos ${game.stats.p} · Bons ${game.stats.b}`, sx, y0 + 12 * k, f(13 * k, 400), K.ink);
    text(`Erros ${game.stats.e}`, sx, y0 + 32 * k, f(13 * k, 400), K.ink);
    text(`Maior combo ${game.best}`, sx, y0 + 52 * k, f(13 * k, 400), K.ink);
  };
  if (side >= below) {                       // legenda e estatísticas à direita do mapa
    const sx = mx + S + 12 * k;
    legend(sx, my, ex - sx);
    stats(sx, my + 84 * k);
  } else {                                   // embaixo do mapa, em duas colunas
    const y0 = my + S + 8 * k, cw = (iw - 12 * k) / 2;
    legend(mx, y0, cw);
    stats(mx + cw + 12 * k, y0);
  }
}

// Quebra um texto em até `max` linhas que caibam em `width` (com a fonte já escolhida).
function wrap(s, width, max = 2) {
  const words = s.split(' '), lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (X.measureText(t).width <= width || !cur) cur = t;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  if (lines.length > max) { lines.length = max; lines[max - 1] += '…'; }
  return lines;
}

// Comandante holandês (rede LVQ): confiança em cada tipo, exploração, lição e evento ativo.
function drawSchkoppe(b, k, game) {
  header(b, k, 'Sigismund von Schkoppe · rede LVQ');
  const x = b.x + 14 * k, w = b.w - 28 * k;
  const conf = game.lvqConf.map(c => q(c, 100));
  conf.forEach((c, i) => {
    const y = b.y + 40 * k + i * 18 * k;
    text(ENEMIES[i], x, y, f(12 * k, 400), K.blue);
    bar(x + 92 * k, y - 8 * k, w - 92 * k - 44 * k, 8 * k, c, i === conf.indexOf(Math.max(...conf)) ? K.blue : K.soft);
    text(`${Math.round(c * 100)}%`, x + w, y, f(12 * k, 400), K.ink, 'right');
  });
  text(`exploração ${Math.round(game.explore * 100)}% · confiança na situação de agora`, x, b.y + 96 * k, f(11.5 * k, 400, true), K.soft);
  const fnt = f(12.5 * k, 400, true);
  X.font = fnt;
  wrap(game.lesson || 'Schkoppe ainda observa a tropa…', w).forEach((l, i) => text(l, x, b.y + 116 * k + i * 16 * k, fnt, K.ink));
  const ev = game.event;
  if (ev) {
    const E = EVENTS[ev.kind], left = Math.max(0, Math.ceil(ev.end - game.t));
    text(`${E.name} · ${E.side} · ${left} s`, x, b.y + 157 * k, f(12.5 * k, 700), E.side === 'contra' ? K.red : K.green);
  } else text('sem evento em curso', x, b.y + 157 * k, f(12 * k, 400, true), K.soft);
}

const BLOCKS = {
  schkoppe: (b, k, g) => drawSchkoppe(b, k, g),
  title: (b, k) => drawTitle(b, k),
  orders: (b, k, g, n, ms) => drawOrders(b, k, g, ms),
  mgraph: (b, k, g) => drawMGraph(b, k, g),
  help: (b, k) => drawHelp(b, k),
  clock: (b, k, g) => drawClock(b, k, g),
  ready: (b, k, g, n, ms) => drawReadiness(b, k, g, n, ms),
  energy: (b, k, g) => drawEnergy(b, k, g),
  weights: (b, k, g, n) => drawWeights(b, k, g, n)
};

const q = (x, d) => Math.round(x * d) / d;
const ultimo = a => (a.length ? a[a.length - 1] : '');
const primeiro = a => (a.length ? a[0] : '');

// Entrada de cada bloco: tudo o que ele mostra. Mesma entrada → mesmo desenho.
const ENTRADA = {
  title: () => [],
  help: () => [],
  schkoppe: g => {
    const ev = g.event;
    return [...g.lvqConf.map(c => q(c, 100)), Math.round(g.explore * 100), g.lesson, ev ? `${ev.kind}:${Math.max(0, Math.ceil(ev.end - g.t))}` : ''];
  },
  orders: (g, n, ms) => [g.target, ...ms, ...fx.orderFlash.map(x => q(x, 20))],
  mgraph: g => [g.target, g.mHistory.length, primeiro(g.mHistory), ultimo(g.mHistory)],
  clock: (g, n, ms, view) => [Math.floor(Math.max(0, DUR - g.t)), g.score, g.combo, !!view.fullscreen, musica.disponivel, musica.ligada],
  ready: (g, n, ms) => [g.target, ...ms, n.biasActive, n.isStable()],
  energy: g => [g.history.length, primeiro(g.history), ultimo(g.history)],
  weights: (g, n) => [n.weightsVersion, q(n.integrity(), 1000), g.stats.p, g.stats.b, g.stats.e, g.best]
};

// Moldura (fundo e filetes) de cada tamanho de bloco, pronta numa imagem.
const molduras = new Map();
function moldura(b, dpr) {
  const key = `${b.w}x${b.h}@${dpr}`;
  let img = molduras.get(key);
  if (!img) {
    img = makeCanvas(Math.ceil(b.w * dpr), Math.ceil(b.h * dpr));
    const antes = X, c = img.getContext('2d');
    setContext(c); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    frame(0, 0, b.w, b.h);
    setContext(antes);
    if (molduras.size > 64) molduras.clear();
    molduras.set(key, img);
  }
  X.drawImage(img, b.x, b.y, img.width / dpr, img.height / dpr);
}

const overlaps = net => [0, 1, 2].map(i => q(net.overlap(i), 100));

// Desenha um bloco inteiro (moldura + conteúdo). Exportado para os testes.
export function desenharBloco(b, L, game, net, view, ms = overlaps(net)) {
  moldura(b, L.DPR);
  setBlock(b);
  BLOCKS[b.id](b, L.k, game, net, ms);
  setBlock(null);
  if (b.id === 'clock') drawFsButton(L, view);
}
export const entradaDoBloco = (b, game, net, view, ms = overlaps(net)) => ENTRADA[b.id](game, net, ms, view).join('|');

let hudChave = null;
const assinaturas = new Map();
export function invalidarHud() { hudChave = null; }

// cache = true (camada base): só os blocos cuja entrada mudou; false: tudo, todo quadro.
export function drawHud(L, game, net, view, cache = false) {
  const ms = overlaps(net);
  const chave = `${L.W}x${L.H}@${L.DPR}#${view.geracao || 0}`;
  if (cache && hudChave !== chave) {
    X.fillStyle = K.bg; X.fillRect(0, 0, L.W, L.H);
    assinaturas.clear(); hudChave = chave;
  }
  const tudo = !cache || !!textHook.fn;   // com o gancho dos testes ligado, tudo é redesenhado
  for (const b of [...Object.values(L.left), ...Object.values(L.right)]) {
    const sig = entradaDoBloco(b, game, net, view, ms);
    if (!tudo && assinaturas.get(b.id) === sig) continue;
    assinaturas.set(b.id, sig);
    desenharBloco(b, L, game, net, view, ms);
  }
}
