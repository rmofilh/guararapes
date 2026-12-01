// Painéis laterais: ordens (esquerda) e instrumentos da rede (direita).

import { X } from '../engine/canvas.js';
import { KEY_LABELS } from '../engine/input.js';
import { DUR } from '../config.js';
import { K, f, fmt } from './theme.js';
import { frame, text, bar, miniPattern } from './primitives.js';
import { fx } from './effects.js';
import { N, NAMES, LEADERS } from '../net/formations.js';

// ---------- Matriz W como mapa de calor (vermelho positivo, azul negativo) ----------
const wImg = document.createElement('canvas');
wImg.width = N; wImg.height = N;
let wDrawnVersion = -1;
function drawW(net) {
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
}

// ---------- Painel esquerdo: ordens e explicação ----------
function drawOrdersPanel(game, ms) {
  frame(40, 40, 340, 640);
  text('Guararapes', 64, 96, f(38, 400), K.ink);
  text('1648 · Pernambuco · rede de Hopfield', 66, 120, f(13, 400, true), K.soft);
  text('Ordens', 64, 162, f(12, 700), K.soft);
  for (let k = 0; k < 3; k++) {
    const y = 174 + k * 96, active = game.target === k;
    X.fillStyle = active ? K.paper : 'rgba(239,231,212,0.5)'; X.fillRect(60, y, 300, 84);
    X.strokeStyle = active ? K.red : K.faint; X.lineWidth = active ? 2 : 1; X.strokeRect(60, y, 300, 84); X.lineWidth = 1;
    if (fx.orderFlash[k] > 0) { X.fillStyle = `rgba(176,128,42,${fx.orderFlash[k] * 0.25})`; X.fillRect(60, y, 300, 84); }
    X.strokeStyle = K.ink; X.strokeRect(74.5, y + 14.5, 30, 30);
    text(KEY_LABELS[k], 89.5, y + 36, f(18, 700), K.ink, 'center');
    miniPattern(k, 118, y + 12, 6);
    const L = LEADERS[k];
    text(L.weapon, 188, y + 24, f(19, 400), K.ink);
    text(L.leader, 188, y + 41, f(12.5, 400, true), K.soft);
    text(`vence ${L.enemy}`, 188, y + 56, f(12.5, 700), K.blue);
    bar(188, y + 63, 120, 7, (ms[k] + 1) / 2, active ? K.red : K.soft);
    text('m ' + fmt(ms[k]), 350, y + 70, f(12, 400), K.soft, 'right');
  }
  text('Como a rede funciona', 64, 494, f(12, 700), K.soft);
  const lines = ['Cada quadrado é um neurônio: +1 soldado, −1 vazio.',
    'Hebb guardou 3 formações na matriz W.',
    'A ordem aplica o termo b por 0,5 s.',
    'Depois a rede segue sozinha: v ← sinal(W·v + b).',
    'Golpes invertem neurônios; erros desgastam W.',
    'Parar fora de uma formação guardada é cair',
    'numa falsa memória; Memória em 0% apaga as',
    'formações. Nos dois casos, a tropa se perde.'];
  lines.forEach((l, i) => text(l, 64, 518 + i * 20, f(13.5, 400), K.ink));
}

// ---------- Painel direito: placar e instrumentos ----------
function drawInstrumentsPanel(game, net, ms) {
  frame(900, 40, 340, 640);
  const left = Math.max(0, DUR - game.t);
  text('Tempo', 924, 80, f(12, 700), K.soft);
  text(`${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`, 924, 122, f(44, 400), K.ink);
  text('Pontos', 1090, 80, f(12, 700), K.soft);
  text(game.score.toLocaleString('pt-BR'), 1090, 112, f(26, 400), K.ink);
  text(`combo ×${game.combo}`, 1090, 134, f(14, 400, true), game.combo >= 5 ? K.gold : K.soft);

  const mT = ms[game.target], ready = Math.max(0, mT);
  const off = Math.round((1 - mT) / 2 * N);
  text(`Prontidão · ${NAMES[game.target].toLowerCase()}`, 924, 178, f(12, 700), K.soft);
  text(`${Math.round(ready * 100)}%`, 1216, 178, f(16, 400), K.ink, 'right');
  bar(924, 188, 292, 12, ready, ready >= 0.9 ? K.green : K.gold);
  text(off === 0 ? 'formação completa' : `${off} soldados fora do lugar`, 924, 218, f(13, 400, true), K.soft);

  const bestM = Math.max(...ms), noiseF = Math.max(0, (1 - bestM) / 2);
  text('Ruído · distância da memória mais próxima', 924, 254, f(12, 700), K.soft);
  text(`${Math.round(noiseF * 100)}%`, 1216, 254, f(16, 400), noiseF > 0.3 ? K.red : K.ink, 'right');
  bar(924, 264, 292, 12, noiseF / 0.5, noiseF > 0.3 ? K.red : K.ink, 0.6);
  text(net.biasActive ? 'ordem ativa (b ligado)' : net.isStable() ? 'rede estável' : 'rede convergindo…',
    924, 294, f(13, 400, true), net.biasActive ? K.gold : K.soft);

  // energia
  text('Energia E = −½ vᵀWv − bᵀv', 924, 330, f(12, 700), K.soft);
  X.fillStyle = K.paper; X.fillRect(924, 340, 292, 90); X.strokeStyle = K.line; X.strokeRect(924.5, 340.5, 291, 89);
  const hs = game.history;
  if (hs.length > 1) {
    let lo = Infinity, hi = -Infinity; for (const e of hs) { lo = Math.min(lo, e); hi = Math.max(hi, e); }
    const pad = Math.max(4, (hi - lo) * 0.12); lo -= pad; hi += pad;
    X.strokeStyle = K.blue; X.lineWidth = 1.6; X.beginPath();
    hs.forEach((e, i) => {
      const px = 926 + i * (288 / 170), py = 342 + 86 * (1 - (Math.max(lo, Math.min(hi, e)) - lo) / (hi - lo));
      i ? X.lineTo(px, py) : X.moveTo(px, py);
    });
    X.stroke(); X.lineWidth = 1;
    text(fmt(hs[hs.length - 1], 1), 1210, 358, f(13, 400), K.blue, 'right');
  }

  // matriz W
  text('Matriz de pesos W (100 × 100, regra de Hebb)', 924, 466, f(12, 700), K.soft);
  if (wDrawnVersion !== net.weightsVersion) drawW(net);
  X.imageSmoothingEnabled = false; X.drawImage(wImg, 924, 478, 170, 170); X.imageSmoothingEnabled = true;
  X.strokeStyle = K.line; X.strokeRect(924.5, 478.5, 169, 169);
  text('vermelho: peso positivo', 1106, 500, f(12, 400, true), K.red);
  text('azul: peso negativo', 1106, 518, f(12, 400, true), K.blue);
  const integ = net.integrity();
  text('Memória', 1106, 552, f(12, 700), K.soft);
  text(`${Math.round(integ * 100)}%`, 1216, 552, f(14, 400), integ < 0.5 ? K.red : K.ink, 'right');
  bar(1106, 560, 110, 8, integ, integ < 0.5 ? K.red : K.green);
  text(`Perfeitos ${game.stats.p} · Bons ${game.stats.b}`, 1106, 604, f(13, 400), K.ink);
  text(`Erros ${game.stats.e}`, 1106, 624, f(13, 400), K.ink);
  text(`Maior combo ${game.best}`, 1106, 644, f(13, 400), K.ink);
}

export function drawHud(game, net) {
  const ms = [net.overlap(0), net.overlap(1), net.overlap(2)];
  drawOrdersPanel(game, ms);
  drawInstrumentsPanel(game, net, ms);
}
