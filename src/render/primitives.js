// Peças básicas de desenho reutilizadas pelos painéis (skill arte-guararapes, seção 10): moldura
// de folha impressa com vinhetas nas cantoneiras, texto preso ao bloco, números de largura fixa,
// barras entalhadas, miniatura da formação e a tecla como carimbo.

import { X, makeCanvas } from './ctx.js';
import { K, fT, GARAMOND } from './theme.js';
import { N, SIDE, PATTERNS } from '../net/formations.js';

// Bloco atual: os textos nunca passam da borda interna dele (maxWidth do fillText).
let block = null;
export const PAD = 4;
export function setBlock(rect) { block = rect; }

// Gancho para os testes registrarem cada texto desenhado.
export const textHook = { fn: null };

// Vinheta de xilogravura numa cantoneira (cx, cy) apontando para dentro (dx, dy = ±1): um losango
// entalhado e duas folhinhas ao longo das bordas. Igual em todos os painéis.
function vinheta(cx, cy, dx, dy, u) {
  X.fillStyle = K.ink;
  X.beginPath(); X.moveTo(cx, cy - 3.2 * u); X.lineTo(cx + 3.2 * u, cy); X.lineTo(cx, cy + 3.2 * u); X.lineTo(cx - 3.2 * u, cy); X.closePath(); X.fill();
  X.fillStyle = K.paper; X.beginPath(); X.arc(cx, cy, 0.9 * u, 0, Math.PI * 2); X.fill();
  X.fillStyle = K.ink;
  for (const [ax, ay] of [[dx, 0], [0, dy]]) {   // folhinha: amêndoa ao longo da borda
    const x0 = cx + ax * 4.2 * u, y0 = cy + ay * 4.2 * u, x1 = cx + ax * 13 * u, y1 = cy + ay * 13 * u;
    const nx = -ay * 1.9 * u, ny = ax * 1.9 * u, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    X.beginPath(); X.moveTo(x0, y0); X.quadraticCurveTo(mx + nx, my + ny, x1, y1); X.quadraticCurveTo(mx - nx, my - ny, x0, y0); X.fill();
  }
}

// Moldura de um painel: papel, filete duplo de tinta e vinhetas nas quatro cantoneiras.
// (Desenhada uma vez por tamanho de bloco: hud.js guarda a imagem pronta.)
export function frame(x, y, w, h, k = 1) {
  X.fillStyle = K.panel; X.fillRect(x, y, w, h);
  X.strokeStyle = K.ink; X.lineWidth = 1.6; X.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  X.strokeStyle = K.line; X.lineWidth = 0.8; X.strokeRect(x + 5.5, y + 5.5, w - 11, h - 11);
  const u = Math.max(0.8, k), i = 5.5;
  vinheta(x + i, y + i, 1, 1, u); vinheta(x + w - i, y + i, -1, 1, u);
  vinheta(x + i, y + h - i, 1, -1, u); vinheta(x + w - i, y + h - i, -1, -1, u);
  X.lineWidth = 1;
}

// Largura disponível no bloco para um texto em x com o alinhamento dado.
function larguraLivre(x, align) {
  if (!block) return undefined;
  const l = block.x + PAD, r = block.x + block.w - PAD;
  return Math.max(1, align === 'left' ? r - x : align === 'right' ? x - l : 2 * Math.min(x - l, r - x));
}

export function text(s, x, y, font, color = K.ink, align = 'left') {
  X.font = font; X.fillStyle = color; X.textAlign = align;
  const maxW = larguraLivre(x, align);
  if (maxW !== undefined) X.fillText(s, x, y, maxW); else X.fillText(s, x, y);
  if (textHook.fn) textHook.fn({ s: String(s), x, y, font, align, block, maxW });
}

// Número de largura fixa: cada algarismo numa caixa da largura do "0" (o número não "dança"
// quando muda); os outros sinais (: , . % − ×) com a sua largura, que não depende do valor.
// Larguras medidas uma vez por fonte (a medição é cara e o texto se repete a cada redesenho).
const larguras = new Map();
function medir(font, t) {
  const k = font + '|' + t;
  let w = larguras.get(k);
  if (w === undefined) { w = X.measureText(t).width; if (larguras.size > 4000) larguras.clear(); larguras.set(k, w); }
  return w;
}
// Pedaços do texto: cada algarismo sozinho (na caixa do "0") e cada trecho sem algarismos inteiro.
function pedacos(s) {
  const out = [];
  let run = '';
  for (const ch of s) {
    if (ch >= '0' && ch <= '9') { if (run) { out.push(run); run = ''; } out.push(ch); }
    else run += ch;
  }
  if (run) out.push(run);
  return out;
}
export function numeroFixo(s, x, y, font, color = K.ink, align = 'left') {
  s = String(s);
  X.font = font;
  const cel = medir(font, '0'), ps = pedacos(s), ws = ps.map(p => (p.length === 1 && p >= '0' && p <= '9' ? cel : medir(font, p)));
  let total = 0;
  for (const w of ws) total += w;
  const maxW = larguraLivre(x, align), esc = maxW !== undefined && total > maxW ? maxW / total : 1;
  const x0 = align === 'left' ? x : align === 'right' ? x - total * esc : x - total * esc / 2;
  X.fillStyle = color;
  if (esc !== 1) { X.save(); X.translate(x0, y); X.scale(esc, 1); }
  const ox = esc !== 1 ? 0 : x0, oy = esc !== 1 ? 0 : y;
  let cx = 0;
  ps.forEach((p, i) => {
    if (ws[i] === cel && p.length === 1 && p >= '0' && p <= '9') { X.textAlign = 'center'; X.fillText(p, ox + cx + cel / 2, oy); }
    else { X.textAlign = 'left'; X.fillText(p, ox + cx, oy); }
    cx += ws[i];
  });
  if (esc !== 1) X.restore();
  X.textAlign = 'left';
  if (textHook.fn) textHook.fn({ s, x, y, font, align, block, maxW });
}

// Título de painel em IM Fell, encolhendo até 13 px para caber em `max` px.
// Os algarismos de um título saem em EB Garamond (lining), o resto em IM Fell.
const pedacosDoTitulo = s => s.split(/([0-9]+)/).filter(Boolean);
const fonteDoPedaco = (p, t) => (/^[0-9]/.test(p) ? `400 ${t}px ${GARAMOND}` : fT(t));
function larguraDoTitulo(ps, t) {
  let w = 0;
  for (const p of ps) { X.font = fonteDoPedaco(p, t); w += X.measureText(p).width; }
  return w;
}
export function tituloDoPainel(s, x, y, tam, max, color = K.ink) {
  const ps = pedacosDoTitulo(s);
  let t = tam;
  while (t > 13 && larguraDoTitulo(ps, t) > max) t = Math.max(13, t - 0.5);
  if (ps.length === 1) { text(s, x, y, fT(t), color); return; }
  let cx = x;
  for (const p of ps) {
    const fn = fonteDoPedaco(p, t);
    text(p, cx, y, fn, color);
    X.font = fn; cx += X.measureText(p).width;
  }
}

// Barra entalhada: papel, preenchimento chapado, entalhes a cada 10% e contorno de tinta.
// o.perigo (0..1): zona de perigo a partir dessa fração (hachura de urucum e um entalhe no limiar);
// o.abaixo: a zona de perigo fica antes do limiar (ex.: memória baixa).
// O fundo (papel e hachura) e o desenho por cima (entalhes, contorno, marca do limiar) ficam prontos
// em imagens por tamanho: por redesenho, só duas cópias e o preenchimento.
const barrasProntas = new Map();
function barraPronta(w, h, o, dpr) {
  const t = Math.max(3, h * 0.5), m = Math.ceil(t) + 1;   // margem de cima para a marca do limiar
  const key = `${w.toFixed(2)}x${h.toFixed(2)}|${o.perigo ?? ''}|${o.abaixo ? 1 : 0}|${dpr}`;
  let r = barrasProntas.get(key);
  if (r) return r;
  const faz = (desenho) => {
    const c = makeCanvas(Math.ceil(w * dpr) + 2, Math.ceil((h + m) * dpr) + 2), x = c.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, m * dpr);
    desenho(x);
    return c;
  };
  const fundo = faz(x => {
    x.fillStyle = K.paper; x.fillRect(0, 0, w, h);
    if (o.perigo != null) {
      const a = o.abaixo ? 0 : w * o.perigo, b = o.abaixo ? w * o.perigo : w;
      x.save(); x.beginPath(); x.rect(a, 0, b - a, h); x.clip();
      x.strokeStyle = 'rgba(184,50,31,0.38)'; x.lineWidth = 1; x.beginPath();
      for (let q = a - h; q < b + h; q += 4) { x.moveTo(q, h); x.lineTo(q + h, 0); }
      x.stroke(); x.restore();
    }
  });
  const frente = faz(x => {
    x.strokeStyle = K.line; x.lineWidth = 1; x.beginPath();
    for (let i = 1; i < 10; i++) {
      const px = Math.round(w * i / 10) + 0.5;
      x.moveTo(px, 0); x.lineTo(px, h * 0.3); x.moveTo(px, h * 0.7); x.lineTo(px, h);
    }
    x.stroke();
    x.strokeStyle = K.ink; x.lineWidth = 1.3; x.strokeRect(0.5, 0.5, w - 1, h - 1);
    if (o.perigo != null) {   // entalhe no limiar: um triângulo de tinta por cima da barra
      const px = w * o.perigo;
      x.fillStyle = K.ink; x.beginPath(); x.moveTo(px, 1); x.lineTo(px - t * 0.7, -t); x.lineTo(px + t * 0.7, -t); x.closePath(); x.fill();
    }
  });
  r = { fundo, frente, m };
  if (barrasProntas.size > 200) barrasProntas.clear();
  barrasProntas.set(key, r);
  return r;
}
let dprBarras = 1;
export const densidadeDasBarras = d => { dprBarras = d; };
export function barra(x, y, w, h, frac, color, o = {}) {
  const r = barraPronta(w, h, o, dprBarras), cw = r.fundo.width / dprBarras, ch = r.fundo.height / dprBarras;
  X.drawImage(r.fundo, x, y - r.m, cw, ch);
  X.fillStyle = color; X.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  X.drawImage(r.frente, x, y - r.m, cw, ch);
}

// Miniatura da formação k, na cor dada (a do terço).
export function miniPattern(k, x, y, s, color = K.red) {
  for (let i = 0; i < N; i++) {
    const r = (i / SIDE) | 0, c = i % SIDE;
    X.fillStyle = PATTERNS[k][i] > 0 ? color : 'rgba(30,26,22,0.08)';
    X.fillRect(x + c * s, y + r * s, Math.max(1, s - 1), Math.max(1, s - 1));
  }
}

// A tecla como carimbo: caixa de borda dupla de tinta sobre papel e a letra em IM Fell na cor dada.
export function carimboTecla(letra, x, y, lado, color) {
  X.fillStyle = K.paper; X.fillRect(x, y, lado, lado);
  X.strokeStyle = K.ink; X.lineWidth = 2; X.strokeRect(x + 1, y + 1, lado - 2, lado - 2);
  X.lineWidth = 0.8; X.strokeRect(x + 3.5, y + 3.5, lado - 7, lado - 7);
  X.lineWidth = 1;
  const t = Math.max(13, lado * 0.62);
  text(letra, x + lado / 2, y + lado / 2 + t * 0.34, fT(t), color, 'center');
}
