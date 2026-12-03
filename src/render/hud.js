// Colunas laterais (skill arte-guararapes, seção 10): folhas impressas do mesmo folheto, sem perder a
// clareza técnica. Papel com filete duplo e vinhetas nas cantoneiras; títulos em IM Fell, textos em
// EB Garamond; números de largura fixa; gráficos limpos (linhas nítidas, sem textura sobre os dados).
// Esquerda: título, ordens, gráfico de m e "Como a rede funciona".
// Direita: tempo e pontos, prontidão e ruído, Schkoppe (LVQ), energia, matriz W e memória.
// Posições em múltiplos de L.k (escala das laterais); nenhum texto abaixo de 13 px.
// Na camada base (engine/canvas.js), cada bloco só é redesenhado quando muda o que ele mostra: a
// "entrada" de cada bloco reúne esses valores, já arredondados como aparecem na tela, e o desenho
// do bloco só usa o que está nela (ou o que ela resume, como o histórico dos gráficos).

import { X, makeCanvas, setContext } from './ctx.js';
import { musica } from '../engine/musica.js';
import { DUR, GRADE } from '../config.js';
import { K, f, fT, fN, fmt } from './theme.js';
import { frame, text, numeroFixo, tituloDoPainel, barra, densidadeDasBarras, miniPattern, carimboTecla, setBlock, textHook } from './primitives.js';
import { fx } from './effects.js';
import { N, NAMES, FORMATIONS, LEADERS, ENEMIES } from '../net/formations.js';
import { EVENTS } from '../game/events.js';
import { C, TERCOS } from '../art/paleta.js';
import { pintar } from '../art/sprites.js';
import { cartoesDeOrdem, RETRATO_ALT } from './layout.js';
import { retratoDoPainel } from './arte.js';

// Uma cor por terço (e por formação): anil para Vidal, ocre para Henrique Dias, urucum para Camarão.
export const M_COLORS = TERCOS.map(t => t.cor);
const px = (k, n) => Math.max(13, n * k);   // tamanho de texto: nunca abaixo de 13 px

// ---------- Matriz W como mapa de calor (urucum positivo, anil negativo, sobre papel) ----------
let wImg = null, wDrawnVersion = -1, wDrawnNet = null;
const RGB = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const PAPEL = RGB(C.papel), POS = RGB(C.urucum), NEG = RGB(C.anil);
function wImage(net) {
  if (!wImg) wImg = makeCanvas(N, N);
  if (wDrawnVersion === net.weightsVersion && wDrawnNet === net) return wImg;   // a apresentação pode mostrar outra rede
  wDrawnVersion = net.weightsVersion; wDrawnNet = net;
  const t = wImg.getContext('2d'), im = t.createImageData(N, N);
  const mx = 0.06;   // escala fixa: o desgaste aparece como granulado
  for (let i = 0; i < N * N; i++) {
    const v = Math.max(-1, Math.min(1, net.W[i] / mx)), o = i * 4;
    const tgt = v > 0 ? POS : NEG, a = Math.abs(v);
    for (let c = 0; c < 3; c++) im.data[o + c] = PAPEL[c] + (tgt[c] - PAPEL[c]) * a;
    im.data[o + 3] = 255;
  }
  t.putImageData(im, 0, 0);
  return wImg;
}

// Título do painel em IM Fell; `reserva` deixa espaço à direita (para um número na mesma linha).
const header = (b, k, s, reserva = 0) => tituloDoPainel(s, b.x + 14 * k, b.y + 21 * k, 16 * k, b.w - 28 * k - reserva);

// Linha de um gráfico dentro do retângulo (px, py, pw, ph), com valores em [lo, hi].
function plotLine(vals, n, x0, y0, pw, ph, lo, hi, color, width) {
  if (vals.length < 2) return;
  X.strokeStyle = color; X.lineWidth = width; X.lineJoin = 'round'; X.beginPath();
  vals.forEach((e, i) => {
    const x = x0 + i * (pw / (n - 1)), y = y0 + ph * (1 - (Math.max(lo, Math.min(hi, e)) - lo) / (hi - lo));
    i ? X.lineTo(x, y) : X.moveTo(x, y);
  });
  X.stroke(); X.lineWidth = 1;
}

// Caixa do gráfico: papel limpo e filete de tinta (nada de textura sob os dados).
function plotBox(x, y, w, h) {
  X.fillStyle = K.paper; X.fillRect(x, y, w, h);
  X.strokeStyle = K.ink; X.lineWidth = 1; X.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

// Retrato pronto (ou, enquanto a arte não chega, só a moldura), com filete duplo de tinta.
function retrato(L, sprite, x, y, w) {
  const img = retratoDoPainel(L, sprite), h = w * RETRATO_ALT;
  X.fillStyle = K.paper; X.fillRect(x, y, w, h);
  if (img) pintar(X, img, x, y, w);
  X.strokeStyle = K.ink; X.lineWidth = 1.6; X.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); X.lineWidth = 1;
  return !!img;
}
const retratosProntos = L => !L.retratos.cartao ? '' : ['retrato-vidal', 'retrato-henrique-dias', 'retrato-camarao', 'retrato-schkoppe'].map(s => retratoDoPainel(L, s) ? 1 : 0).join('');

// Parte fixa de um bloco (títulos, rótulos, eixos, retratos, carimbos), pronta numa imagem por
// tamanho e por `chave` (o que ela mostra). Por redesenho, só uma cópia e o que muda por cima.
// Com o gancho dos testes ligado, desenha direto, para os textos serem registrados.
const prontos = new Map();
function camada(b, L, chave, desenha) {
  if (textHook.fn) { desenha(); return; }
  const key = `${b.id}|${b.x},${b.y},${b.w}x${b.h}@${L.DPR}|${L.k.toFixed(3)}|${chave}`;
  let img = prontos.get(key);
  if (!img) {
    img = makeCanvas(Math.ceil(b.w * L.DPR), Math.ceil(b.h * L.DPR));
    const antes = X, c = img.getContext('2d');
    setContext(c); c.setTransform(L.DPR, 0, 0, L.DPR, -b.x * L.DPR, -b.y * L.DPR);
    desenha();
    setContext(antes);
    if (prontos.size > 96) prontos.clear();
    prontos.set(key, img);
  }
  X.drawImage(img, b.x, b.y, img.width / L.DPR, img.height / L.DPR);
}

// ---------- Esquerda ----------
// Cabeçalho: o topo do folheto (título grande, filete com losango e o subtítulo).
function drawTitle(b, k) {
  const x = b.x + 14 * k;
  text('Guararapes', x, b.y + 33 * k, fT(31 * k), K.ink);
  X.font = fT(31 * k);
  const tw = Math.min(X.measureText('Guararapes').width, b.w - 28 * k), y = b.y + 43 * k;
  X.strokeStyle = K.ink; X.lineWidth = 1;
  X.beginPath(); X.moveTo(x, y); X.lineTo(x + tw / 2 - 5 * k, y); X.moveTo(x + tw / 2 + 5 * k, y); X.lineTo(x + tw, y); X.stroke();
  X.fillStyle = K.ink; X.beginPath(); X.moveTo(x + tw / 2, y - 3 * k); X.lineTo(x + tw / 2 + 3.5 * k, y); X.lineTo(x + tw / 2, y + 3 * k); X.lineTo(x + tw / 2 - 3.5 * k, y); X.closePath(); X.fill();
  text('1648 · Pernambuco · rede de Hopfield', x, b.y + 55 * k, f(px(k, 13), 400, true), K.soft);
}

// Cartões de ordem: retrato do líder, a tecla como carimbo, a miniatura da formação, a arma, o líder
// e o inimigo que ela vence; o ativo com o destaque na cor do terço; a barra de m na cor do terço.
function drawOrders(b, k, game, ms, L) {
  const { retrato: pw, cartoes } = cartoesDeOrdem(b, k);
  const lado = 22 * k, cel = 4.4 * k;
  const geo = cartoes.map(cd => {
    const ph = pw * RETRATO_ALT, rx = cd.x + 7 * k, ry = cd.y + (cd.h - ph) / 2, mx = rx + pw + lado * 0.45 + 8 * k;
    return { ...cd, ph, rx, ry, mx, tx: mx + 10 * cel + 9 * k, ty: cd.y + (cd.h - 74 * k) / 2 };
  });
  // parte fixa: muda só com a ordem ativa e quando os retratos ficam prontos
  camada(b, L, `${game.target}|${retratosProntos(L)}`, () => {
    header(b, k, 'Ordens');
    geo.forEach((g, i) => {
      const { x: cx, y: cy, w: cw, h: ch } = g, cor = TERCOS[i].cor;
      if (game.target === i) {
        X.fillStyle = cor; X.globalAlpha = 0.1; X.fillRect(cx, cy, cw, ch); X.globalAlpha = 1;
        X.strokeStyle = cor; X.lineWidth = 2.4; X.strokeRect(cx + 1.2, cy + 1.2, cw - 2.4, ch - 2.4);
        X.lineWidth = 0.8; X.strokeRect(cx + 4.5, cy + 4.5, cw - 9, ch - 9); X.lineWidth = 1;
      } else { X.strokeStyle = K.line; X.lineWidth = 1; X.strokeRect(cx + 0.5, cy + 0.5, cw - 1, ch - 1); }
      // retrato com a tecla carimbada no canto
      retrato(L, TERCOS[i].retrato, g.rx, g.ry, pw);
      carimboTecla(TERCOS[i].tecla, g.rx + pw - lado * 0.55, g.ry + g.ph - lado * 0.8, lado, cor);
      // miniatura da formação e os textos
      miniPattern(i, g.mx, cy + (ch - 10 * cel) / 2, cel, cor);
      const Ld = LEADERS[i];
      text(Ld.weapon, g.tx, g.ty + 24 * k, fT(px(k, 19)), K.ink);
      text(`${Ld.leader} · ${Ld.formation}`, g.tx, g.ty + 40 * k, f(px(k, 13), 400, true), K.soft);
      text(`vence ${Ld.enemy}`, g.tx, g.ty + 55 * k, f(px(k, 13), 700), K.ink);
    });
  });
  // o que muda: o clarão da ordem, a barra e o valor de m
  geo.forEach((g, i) => {
    const fl = q(fx.orderFlash[i], 20);
    if (fl > 0) { X.fillStyle = `rgba(217,164,65,${fl * 0.3})`; X.fillRect(g.x, g.y, g.w, g.h); }
    barra(g.tx, g.ty + 61 * k, g.x + g.w - 10 * k - g.tx - 54 * k, 7 * k, (ms[i] + 1) / 2, TERCOS[i].cor);
    numeroFixo('m ' + fmt(ms[i]).replace('-', '−'), g.x + g.w - 9 * k, g.ty + 68 * k, fN(px(k, 13)), K.ink, 'right');
  });
}

// Sobreposição m das 3 formações nos últimos segundos: uma linha por terço, nas cores dos terços.
function drawMGraph(b, k, game, L) {
  const x0 = b.x + 38 * k, y0 = b.y + 50 * k, pw = b.x + b.w - 14 * k - x0, ph = b.y + b.h - 12 * k - y0;
  camada(b, L, game.target, () => fundoMGraph(b, k, game, x0, y0, pw, ph));
  const H = game.mHistory;
  for (let i = 0; i < 3; i++) {
    if (game.target === i) continue;
    plotLine(H.map(m => m[i]), 170, x0 + 1, y0 + 2, pw - 2, ph - 4, -1, 1, M_COLORS[i], 1.5);
  }
  plotLine(H.map(m => m[game.target]), 170, x0 + 1, y0 + 2, pw - 2, ph - 4, -1, 1, M_COLORS[game.target], 2.6);   // a ativa por cima
}
function fundoMGraph(b, k, game, x0, y0, pw, ph) {
  header(b, k, 'Sobreposição m · últimos 8 s');
  const col = (b.w - 28 * k) / 3;
  for (let i = 0; i < 3; i++) {
    const lx = b.x + 14 * k + i * col, ly = b.y + 40 * k;
    X.fillStyle = M_COLORS[i]; X.fillRect(lx, ly - 6 * k, 16 * k, game.target === i ? 4.5 * k : 3 * k);
    text(NAMES[i], lx + 20 * k, ly, f(px(k, 13), game.target === i ? 700 : 400), K.ink);
  }
  plotBox(x0, y0, pw, ph);
  const yOf = m => y0 + ph * (1 - (m + 1) / 2);
  X.strokeStyle = K.faint; X.beginPath(); X.moveTo(x0, yOf(0)); X.lineTo(x0 + pw, yOf(0)); X.stroke();
  X.setLineDash([4 * k, 4 * k]); X.strokeStyle = K.line;
  for (const g of [GRADE.perfeito, GRADE.bom]) { X.beginPath(); X.moveTo(x0, yOf(g)); X.lineTo(x0 + pw, yOf(g)); X.stroke(); }
  X.setLineDash([]);
  const fn = f(px(k, 13));
  numeroFixo('+1', x0 - 5 * k, y0 + 11 * k, fn, K.soft, 'right');
  numeroFixo('0', x0 - 5 * k, yOf(0) + 4.5 * k, fn, K.soft, 'right');
  numeroFixo('−1', x0 - 5 * k, y0 + ph - 2 * k, fn, K.soft, 'right');
  if (ph > 120 * k) {
    text('Perfeito', x0 + pw - 5 * k, yOf(GRADE.perfeito) + 15 * k, f(px(k, 13), 400, true), K.soft, 'right');
    text('Bom', x0 + pw - 5 * k, yOf(GRADE.bom) + 15 * k, f(px(k, 13), 400, true), K.soft, 'right');
  }
}

// "Como a rede funciona": o mesmo texto, com a regra de atualização destacada numa linha própria.
const HELP = ['Cada quadrado é um neurônio: +1 soldado, −1 vazio.',
  'Hebb guardou 3 formações na matriz W.',
  'A ordem aplica o termo b por 0,5 s.',
  'Depois a rede segue sozinha:',
  { formula: 'v ← sinal(W·v + b)' },
  'Golpes invertem neurônios; erros desgastam W.',
  'Parar fora de uma formação guardada é cair',
  'numa falsa memória; Memória em 0% apaga as',
  'formações. Nos dois casos, a tropa se perde.'];
function drawHelp(b, k) {
  header(b, k, 'Como a rede funciona');
  const lh = Math.min(23 * k, (b.h - 60 * k) / (HELP.length - 1)), x = b.x + 14 * k;
  HELP.forEach((l, i) => {
    const y = b.y + 44 * k + i * lh;
    if (typeof l === 'string') { text(l, x, y, f(px(k, 14)), K.ink); return; }
    // a fórmula: IM Fell itálico, centrada, entre dois filetes
    const fn = fT(px(k, 18), true), cx = b.x + b.w / 2;
    X.font = fn;
    const tw = X.measureText(l.formula).width, yl = y - 5 * k;
    X.strokeStyle = K.ink; X.lineWidth = 1;
    X.beginPath(); X.moveTo(x, yl); X.lineTo(cx - tw / 2 - 8 * k, yl); X.moveTo(cx + tw / 2 + 8 * k, yl); X.lineTo(b.x + b.w - 14 * k, yl); X.stroke();
    text(l.formula, cx, y, fn, K.ink, 'center');
  });
}

// ---------- Direita ----------
// Botão de tela cheia no estilo dos carimbos: borda dupla de tinta e cantos para fora (entrar) ou
// para dentro (sair).
export function drawFsButton(L, view) {
  const { fsButton: r, k } = L, on = !!view.fullscreen;
  X.fillStyle = K.paper; X.fillRect(r.x, r.y, r.w, r.h);
  X.strokeStyle = K.ink; X.lineWidth = 1.8; X.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
  X.lineWidth = 0.7; X.strokeRect(r.x + 3.5, r.y + 3.5, r.w - 7, r.h - 7);
  const inset = 6.5 * k, a = (r.w - 2 * inset) * 0.36;
  const x0 = r.x + inset, y0 = r.y + inset, x1 = r.x + r.w - inset, y1 = r.y + r.h - inset;
  X.strokeStyle = K.ink; X.lineWidth = 1.8; X.lineCap = 'square';
  for (const [cx, cy, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
    X.beginPath();
    if (!on) { X.moveTo(cx + dx * a, cy); X.lineTo(cx, cy); X.lineTo(cx, cy + dy * a); }
    else { const qx = cx + dx * a, qy = cy + dy * a; X.moveTo(qx, cy); X.lineTo(qx, qy); X.lineTo(cx, qy); }
    X.stroke();
  }
  X.lineWidth = 1; X.lineCap = 'butt';
}

// Tempo e pontos: números grandes em IM Fell, de largura fixa; o combo numa placa ocre.
function drawClock(b, k, game) {
  const left = Math.max(0, DUR - game.t);
  text('Tempo', b.x + 14 * k, b.y + 20 * k, fT(px(k, 15)), K.soft);
  numeroFixo(`${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`, b.x + 14 * k, b.y + 64 * k, fN(42 * k), K.ink);
  const sx = b.x + b.w * 0.5;
  text('Pontos', sx, b.y + 20 * k, fT(px(k, 15)), K.soft);
  numeroFixo(game.score.toLocaleString('pt-BR'), sx, b.y + 47 * k, fN(28 * k), K.ink);
  const fc = f(px(k, 13), 700, true), s = `combo ×${game.combo}`;
  X.font = fc;
  const tw = X.measureText(s).width, ph = px(k, 13) * 1.35, py = b.y + 54 * k;
  X.fillStyle = game.combo > 0 ? K.gold : K.faint; X.fillRect(sx, py, tw + 12 * k, ph);
  X.strokeStyle = K.ink; X.lineWidth = 1; X.strokeRect(sx + 0.5, py + 0.5, tw + 12 * k - 1, ph - 1);
  text(s, sx + 6 * k, py + ph * 0.74, fc, K.ink);
  // música: discreto, sob o botão de tela cheia (só quando há arquivo de música)
  if (musica.disponivel) text(musica.ligada ? 'M · música' : 'M · sem música', b.x + b.w - 9 * k, b.y + 68 * k, f(px(k, 13), 400, true), K.soft, 'right');
}

// Prontidão e ruído: barras entalhadas; o ruído com a zona de perigo (acima de 30%) marcada.
function drawReadiness(b, k, game, net, ms, L) {
  // o rótulo ocupa a linha toda; a porcentagem fica à direita da barra
  const x = b.x + 14 * k, pctX = b.x + b.w - 14 * k, w = b.w - 28 * k - 50 * k;
  const mT = ms[game.target], ready = Math.max(0, mT);
  const off = Math.round((1 - mT) / 2 * N);
  camada(b, L, game.target, () => {
    text(`Prontidão · ${FORMATIONS[game.target]}`, x, b.y + 21 * k, fT(px(k, 15)), K.ink);
    text('Ruído · distância da memória mais próxima', x, b.y + 81 * k, fT(px(k, 15)), K.ink);
  });
  barra(x, b.y + 29 * k, w, 11 * k, ready, ready >= 0.9 ? K.green : K.gold);
  numeroFixo(`${Math.round(ready * 100)}%`, pctX, b.y + 40 * k, fN(px(k, 17)), K.ink, 'right');
  text(off === 0 ? 'formação completa' : `${off} soldados fora do lugar`, x, b.y + 56 * k, f(px(k, 13), 400, true), K.soft);

  const bestM = Math.max(...ms), noiseF = Math.max(0, (1 - bestM) / 2), perigo = noiseF > 0.3;
  barra(x, b.y + 91 * k, w, 11 * k, noiseF / 0.5, perigo ? K.red : K.ink, { perigo: 0.6 });
  numeroFixo(`${Math.round(noiseF * 100)}%`, pctX, b.y + 102 * k, fN(px(k, 17)), perigo ? K.red : K.ink, 'right');
  text(net.biasActive ? 'ordem ativa (b ligado)' : net.isStable() ? 'rede estável' : 'rede convergindo…',
    x, b.y + 116 * k, f(px(k, 13), 400, true), net.biasActive ? K.ink : K.soft);
}

function drawEnergy(b, k, game, L) {
  const hs = game.history, temValor = hs.length > 1;
  // o valor atual fica na linha do título, à direita: nunca por cima da linha do gráfico
  const valor = temValor ? fmt(hs[hs.length - 1], 1).replace('-', '−') : '';
  X.font = fN(px(k, 16));
  const reserva = temValor ? X.measureText('−000,0').width + 10 * k : 0;
  const x0 = b.x + 14 * k, y0 = b.y + 30 * k, pw = b.w - 28 * k, ph = b.y + b.h - 12 * k - y0;
  camada(b, L, temValor, () => { header(b, k, 'Energia E = −½ vᵀWv − bᵀv', reserva); plotBox(x0, y0, pw, ph); });
  if (temValor) numeroFixo(valor, b.x + b.w - 14 * k, b.y + 21 * k, fN(px(k, 16)), K.ink, 'right');
  if (temValor) {
    let lo = Infinity, hi = -Infinity; for (const e of hs) { lo = Math.min(lo, e); hi = Math.max(hi, e); }
    const pad = Math.max(4, (hi - lo) * 0.12); lo -= pad; hi += pad;
    plotLine(hs, 170, x0 + 2, y0 + 3, pw - 4, ph - 6, lo, hi, K.ink, 1.6);
  }
}

// Mapa de calor o maior possível: legenda ao lado (bloco largo) ou embaixo (bloco alto).
function drawWeights(b, k, game, net) {
  header(b, k, 'Matriz de pesos W (100 × 100, regra de Hebb)');
  const mx = b.x + 14 * k, my = b.y + 30 * k, iw = b.w - 28 * k;
  const side = Math.min(b.h - 40 * k, iw - 170 * k);
  const below = Math.min(iw, b.h - 40 * k - 86 * k);
  const S = Math.max(40, Math.floor(Math.max(side, below)));
  X.imageSmoothingEnabled = false; X.drawImage(wImage(net), mx, my, S, S); X.imageSmoothingEnabled = true;
  X.strokeStyle = K.ink; X.lineWidth = 1.2; X.strokeRect(mx + 0.5, my + 0.5, S - 1, S - 1); X.lineWidth = 1;
  const integ = q(net.integrity(), 1000);
  const legend = (sx, y0, w) => {
    const sw = 11 * k;
    for (const [cor, rot, dy] of [[C.urucum, 'peso positivo', 0], [C.anil, 'peso negativo', 19 * k]]) {
      X.fillStyle = cor; X.fillRect(sx, y0 + dy + 2 * k, sw, sw);
      X.strokeStyle = K.ink; X.strokeRect(sx + 0.5, y0 + dy + 2 * k + 0.5, sw - 1, sw - 1);
      text(rot, sx + sw + 6 * k, y0 + dy + 12 * k, f(px(k, 13), 400, true), K.ink);
    }
    text('Memória', sx, y0 + 56 * k, fT(px(k, 15)), K.ink);
    numeroFixo(`${Math.round(integ * 100)}%`, sx + w, y0 + 56 * k, fN(px(k, 16)), integ < 0.5 ? K.red : K.ink, 'right');
    barra(sx, y0 + 63 * k, w, 9 * k, integ, integ < 0.5 ? K.red : K.green, { perigo: 0.5, abaixo: true });
  };
  const stats = (sx, y0) => {
    numeroFixo(`Perfeitos ${game.stats.p} · Bons ${game.stats.b}`, sx, y0 + 13 * k, f(px(k, 14)), K.ink);
    numeroFixo(`Erros ${game.stats.e}`, sx, y0 + 33 * k, f(px(k, 14)), K.ink);
    numeroFixo(`Maior combo ${game.best}`, sx, y0 + 53 * k, f(px(k, 14)), K.ink);
  };
  if (side >= below) {                       // legenda e estatísticas à direita do mapa
    const sx = mx + S + 12 * k, ex = b.x + b.w - 14 * k;
    legend(sx, my, ex - sx);
    stats(sx, my + 86 * k);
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

// Comandante holandês (rede LVQ): retrato pequeno, confiança em cada tipo (laranja da WIC), a lição
// aprendida em itálico e o evento ativo com o tempo restante.
function drawSchkoppe(b, k, game, L) {
  const ws = L.retratos.schkoppe, rx = b.x + b.w - 14 * k - ws;
  const x = b.x + 14 * k, w = rx - 10 * k - x;
  camada(b, L, retratosProntos(L), () => {
    header(b, k, 'Sigismund von Schkoppe · rede LVQ');
    retrato(L, 'retrato-schkoppe', rx, b.y + 30 * k, ws);
    ENEMIES.forEach((e, i) => text(e, x, b.y + 45 * k + i * 19 * k, f(px(k, 13)), K.ink));
  });
  const conf = game.lvqConf.map(c => q(c, 100)), maior = conf.indexOf(Math.max(...conf));
  conf.forEach((c, i) => {
    const y = b.y + 45 * k + i * 19 * k;
    barra(x + 96 * k, y - 9 * k, w - 96 * k - 46 * k, 9 * k, c, i === maior ? K.orange : K.orangeSoft);
    numeroFixo(`${Math.round(c * 100)}%`, x + w, y, fN(px(k, 13)), K.ink, 'right');
  });
  const W = b.w - 28 * k;
  text(`exploração ${Math.round(game.explore * 100)}% · confiança na situação de agora`, x, b.y + 107 * k, f(px(k, 13), 400, true), K.soft);
  const fnt = f(px(k, 13.5), 400, true);
  X.font = fnt;
  wrap(game.lesson || 'Schkoppe ainda observa a tropa…', W).forEach((l, i) => text(l, x, b.y + 126 * k + i * 16 * k, fnt, K.ink));
  const ev = game.event;
  if (ev) {
    const E = EVENTS[ev.kind], left = Math.max(0, Math.ceil(ev.end - game.t));
    text(`${E.name} · ${E.side} · faltam ${left} s`, x, b.y + 162 * k, f(px(k, 13.5), 700), E.side === 'contra' ? K.red : K.green);
  } else text('sem evento em curso', x, b.y + 162 * k, f(px(k, 13), 400, true), K.soft);
}

const BLOCKS = {
  schkoppe: (b, k, g, n, ms, L) => drawSchkoppe(b, k, g, L),
  title: (b, k) => drawTitle(b, k),
  orders: (b, k, g, n, ms, L) => drawOrders(b, k, g, ms, L),
  mgraph: (b, k, g, n, ms, L) => drawMGraph(b, k, g, L),
  help: (b, k) => drawHelp(b, k),
  clock: (b, k, g) => drawClock(b, k, g),
  ready: (b, k, g, n, ms, L) => drawReadiness(b, k, g, n, ms, L),
  energy: (b, k, g, n, ms, L) => drawEnergy(b, k, g, L),
  weights: (b, k, g, n) => drawWeights(b, k, g, n)
};

const q = (x, d) => Math.round(x * d) / d;
// cada rede ganha um número (a apresentação pode mostrar outra rede no mapa de W)
const idsDasRedes = new WeakMap();
let nRedes = 0;
const idDaRede = n => { if (!idsDasRedes.has(n)) idsDasRedes.set(n, ++nRedes); return idsDasRedes.get(n); };
const ultimo = a => (a.length ? a[a.length - 1] : '');
const primeiro = a => (a.length ? a[0] : '');

// Entrada de cada bloco: tudo o que ele mostra. Mesma entrada → mesmo desenho.
// (Os retratos entram como "prontos ou não": quando a arte chega, o bloco é redesenhado.)
const ENTRADA = {
  title: () => [],
  help: () => [],
  schkoppe: (g, n, ms, view, L) => {
    const ev = g.event;
    return [...g.lvqConf.map(c => q(c, 100)), Math.round(g.explore * 100), g.lesson, ev ? `${ev.kind}:${Math.max(0, Math.ceil(ev.end - g.t))}` : '', retratosProntos(L)];
  },
  orders: (g, n, ms, view, L) => [g.target, ...ms, ...fx.orderFlash.map(x => q(x, 20)), retratosProntos(L)],
  mgraph: (g, n, ms, view) => [g.target, g.mHistory.length, primeiro(g.mHistory), ultimo(g.mHistory), !!view.fullscreen],
  clock: (g, n, ms, view) => [Math.floor(Math.max(0, DUR - g.t)), g.score, g.combo, !!view.fullscreen, musica.disponivel, musica.ligada],
  ready: (g, n, ms) => [g.target, ...ms, n.biasActive, n.isStable()],
  energy: g => [g.history.length, primeiro(g.history), ultimo(g.history)],
  weights: (g, n) => [idDaRede(n), n.weightsVersion, q(n.integrity(), 1000), g.stats.p, g.stats.b, g.stats.e, g.best]
};

// Moldura (papel, filetes e vinhetas) de cada tamanho de bloco, pronta numa imagem.
const molduras = new Map();
function moldura(b, k, dpr) {
  const key = `${b.w}x${b.h}@${dpr}|${k.toFixed(3)}`;
  let img = molduras.get(key);
  if (!img) {
    img = makeCanvas(Math.ceil(b.w * dpr), Math.ceil(b.h * dpr));
    const antes = X, c = img.getContext('2d');
    setContext(c); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    frame(0, 0, b.w, b.h, k);
    setContext(antes);
    if (molduras.size > 64) molduras.clear();
    molduras.set(key, img);
  }
  X.drawImage(img, b.x, b.y, img.width / dpr, img.height / dpr);
}

const overlaps = net => [0, 1, 2].map(i => q(net.overlap(i), 100));

// Desenha um bloco inteiro (moldura + conteúdo). Exportado para os testes.
// Blocos de outros módulos (a navegação da apresentação): id → { desenhar(X, b, L, game), entrada(game) }.
const EXTRAS = {};
export function registrarBloco(id, desenhar, entrada) { EXTRAS[id] = { desenhar, entrada }; }

export function desenharBloco(b, L, game, net, view, ms = overlaps(net)) {
  if (EXTRAS[b.id]) { setBlock(b); EXTRAS[b.id].desenhar(X, b, L, game); setBlock(null); return; }
  densidadeDasBarras(L.DPR);
  moldura(b, L.k, L.DPR);
  setBlock(b);
  BLOCKS[b.id](b, L.k, game, net, ms, L);
  setBlock(null);
  if (b.id === 'clock' || (b.id === 'mgraph' && L.modo === 'apresentacao')) drawFsButton(L, view);
}
export const entradaDoBloco = (b, game, net, view, ms = overlaps(net), L = null) =>
  (EXTRAS[b.id] ? EXTRAS[b.id].entrada(game) : ENTRADA[b.id](game, net, ms, view, L || { retratos: {} })).join('|');

let hudChave = null;
const assinaturas = new Map();
export function invalidarHud() { hudChave = null; }

// cache = true (camada base): só os blocos cuja entrada mudou; false: tudo, todo quadro.
export function drawHud(L, game, net, view, cache = false) {
  const ms = overlaps(net);
  const chave = `${L.W}x${L.H}@${L.DPR}#${view.geracao || 0}|${L.modo || ''}`;   // a apresentação troca os blocos de lugar
  if (cache && hudChave !== chave) {
    X.fillStyle = K.bg; X.fillRect(0, 0, L.W, L.H);
    assinaturas.clear(); hudChave = chave;
  }
  const tudo = !cache || !!textHook.fn;   // com o gancho dos testes ligado, tudo é redesenhado
  for (const b of [...Object.values(L.left), ...Object.values(L.right)]) {
    const sig = entradaDoBloco(b, game, net, view, ms, L);
    if (!tudo && assinaturas.get(b.id) === sig) continue;
    assinaturas.set(b.id, sig);
    desenharBloco(b, L, game, net, view, ms);
  }
}
