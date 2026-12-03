// Sprites SVG → imagens prontas (canvas fora da tela), convertidas UMA vez.
// Cada combinação de sprite, tom de pele, cabelo, largura, densidade e acabamento vira um canvas
// guardado em cache. Durante a animação só se usa drawImage desses canvas: nunca se converte SVG,
// nem se aplica textura, a cada quadro.
//
// O acabamento de xilogravura (skill arte-guararapes, seção 5) entra nessa conversão única:
//   1. contorno levemente irregular: um filtro SVG de deslocamento (feTurbulence +
//      feDisplacementMap) é injetado no SVG antes de rasterizar;
//   2. textura em canvas, com semente: grão de tinta e cortes de goiva sobre as áreas de cor,
//      e hachuras diagonais no lado da sombra (luz vindo do alto à esquerda);
//   3. contorno fino de papel (~1 px na resolução real) em volta da figura, para ela se
//      destacar em chão escuro.
// A variante `pisca` é o mesmo sprite coberto de papel: o "pisca" dos soldados atingidos.
//
// O ambiente é trocável (setFonteSvg, setRasterizador): nos testes do Node, o SVG vem do disco
// e a rasterização devolve um canvas falso. `conversoes()` conta cada imagem fabricada.

import { makeCanvas } from '../render/ctx.js';
import { makeRng } from '../engine/random.js';
import { C } from './paleta.js';

// As fórmulas da apresentação (tools/arte-formulas.py) ficam numa pasta à parte.
export const pastaDoSvg = nome => nome.startsWith('formula-') ? 'formulas' : 'sprites';

let fonteSvg = async nome => {
  const r = await fetch(new URL(`../../assets/${pastaDoSvg(nome)}/${nome}.svg`, import.meta.url));
  if (!r.ok) throw new Error('sprite não encontrado: ' + nome);
  return r.text();
};
let rasterizar = async (svg, W, H) => {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = makeCanvas(W, H);
    c.getContext('2d').drawImage(img, 0, 0, W, H);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
};
export function setFonteSvg(fn) { fonteSvg = fn; }
export function setRasterizador(fn) { rasterizar = fn; }

const textos = new Map();     // nome → { svg, x, y, w, h } (viewBox)
const cache = new Map();      // chave → canvas
const pendentes = new Map();  // chave → Promise (pedidos em andamento não convertem duas vezes)
let nConv = 0;

export async function carregarSprites(nomes) {
  await Promise.all(nomes.map(async nome => {
    if (textos.has(nome)) return;
    const svg = await fonteSvg(nome);
    const m = svg.match(/viewBox="([-\d.]+)\s+([-\d.]+)\s+([\d.]+)\s+([\d.]+)"/);
    const b = svg.match(/data-base="([\d.]+)"/);   // linha de base das fórmulas
    textos.set(nome, { svg, x: +m[1], y: +m[2], w: +m[3], h: +m[4], base: b ? +b[1] : null });
  }));
}

// Altura/largura do sprite.
export const proporcao = nome => textos.get(nome).h / textos.get(nome).w;
// Tamanho natural (viewBox) e linha de base de uma fórmula: 100 unidades = 1 em.
export const medidaSvg = nome => { const t = textos.get(nome); return { w: t.w, h: t.h, base: t.base ?? t.h }; };

// Acabamento completo (o do jogo) e o traço limpo de antes (só para o "antes e depois").
export const ACABADO = Object.freeze({ textura: true, contorno: true });
export const LIMPO = Object.freeze({ textura: false, contorno: false });

const chave = (nome, largura, dpr, o) =>
  `${nome}|${o.tom || ''}|${o.cabelo || ''}|${largura.toFixed(2)}|${dpr}|${o.textura ? 't' : ''}${o.contorno ? 'c' : ''}${o.pisca ? 'p' : ''}`;

// Semente estável por nome (a mesma textura em todas as conversões do mesmo sprite).
const semente = nome => { let h = 2166136261; for (const ch of nome) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };

// Fabrica (uma vez) uma imagem qualquer guardada no mesmo cache: carimbos, por exemplo.
export function fabricar(k, fn) {
  if (cache.has(k)) return cache.get(k);
  nConv++;
  const c = fn();
  cache.set(k, c);
  return c;
}

// Converte (se ainda não convertido) e devolve o canvas. largura em px CSS.
// o: { tom, cabelo, textura, contorno, pisca }
export function preparar(nome, largura, dpr = 1, o = {}) {
  const k = chave(nome, largura, dpr, o);
  if (cache.has(k)) return Promise.resolve(cache.get(k));
  if (pendentes.has(k)) return pendentes.get(k);
  const p = converter(nome, largura, dpr, o).then(c => { cache.set(k, c); pendentes.delete(k); return c; });
  pendentes.set(k, p);
  return p;
}

// Busca síncrona no cache (para o laço de desenho). Devolve null se não foi preparado.
export const variante = (nome, largura, dpr = 1, o = {}) => cache.get(chave(nome, largura, dpr, o)) || null;

export const totalEmCache = () => cache.size;
export const conversoes = () => nConv;

// Desenha um sprite convertido com o canto do desenho original (sem a margem do contorno) em
// (x, y), na largura w (px CSS; padrão: a largura convertida).
export function pintar(ctx, img, x, y, w = img.w0) {
  const f = w / img.w0;
  ctx.drawImage(img, x - img.pad * f, y - img.pad * f, img.cssW * f, img.cssH * f);
}

async function converter(nome, largura, dpr, o) {
  const t = textos.get(nome);
  if (!t) throw new Error('sprite não carregado: ' + nome);
  if (o.pisca) {   // o pisca sai do sprite acabado, sem rasterizar de novo
    const base = await preparar(nome, largura, dpr, { ...o, pisca: false });
    nConv++;
    return comoPisca(base);
  }
  const W = Math.max(1, Math.round(largura * dpr)), H = Math.max(1, Math.round(W * t.h / t.w));
  let svg = t.svg;
  if (o.tom) svg = svg.replace(/--pele:\s*#[0-9A-Fa-f]{6}/, `--pele:${o.tom}`);
  if (o.cabelo) svg = svg.replace(/--cabelo:\s*#[0-9A-Fa-f]{6}/, `--cabelo:${o.cabelo}`);
  if (o.textura) svg = comFiltro(svg, t, semente(nome));
  // a rasterização acontece já no tamanho final, para o traço sair nítido
  svg = svg.replace(/<svg([^>]*?)\swidth="[\d.]+"\s+height="[\d.]+"/, `<svg$1 width="${W}" height="${H}"`);
  nConv++;
  let c = await rasterizar(svg, W, H);
  if (o.textura) texturizar(c, W / t.w, semente(nome));
  let pad = 0;
  if (o.contorno) { pad = Math.max(1, Math.round(dpr)); c = contornar(c, pad); }
  c.dpr = dpr; c.pad = pad / dpr;
  c.w0 = W / dpr; c.h0 = H / dpr;
  c.cssW = c.width / dpr; c.cssH = c.height / dpr;
  return c;
}

// 1. Contorno irregular: todo o desenho passa por um deslocamento suave de ~±0,35 unidade do viewBox.
function comFiltro(svg, t, seed) {
  const m = 2;
  const filtro = `<defs><filter id="goiva" filterUnits="userSpaceOnUse" x="${t.x - m}" y="${t.y - m}" width="${t.w + 2 * m}" height="${t.h + 2 * m}">` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="${seed % 997}" result="r"/>` +
    `<feDisplacementMap in="SourceGraphic" in2="r" scale="0.7" xChannelSelector="R" yChannelSelector="G"/></filter></defs>`;
  const ini = svg.indexOf('>', svg.indexOf('<svg')) + 1, fim = svg.lastIndexOf('</svg>');
  return svg.slice(0, ini) + filtro + '<g filter="url(#goiva)">' + svg.slice(ini, fim) + '</g>' + svg.slice(fim);
}

// 2. Textura. u = pixels por unidade do viewBox (a textura acompanha o tamanho do sprite).
function texturizar(c, u, seed) {
  const x = c.getContext('2d'), W = c.width, H = c.height, rng = makeRng(seed);
  const img = typeof x.getImageData === 'function' ? x.getImageData(0, 0, W, H) : null;
  const d = img && img.data;
  if (d && d.length === W * H * 4) {
    // 0 = vazio, 1 = tinta, 2 = cor
    const tipo = new Uint8Array(W * H);
    for (let p = 0, i = 0; p < W * H; p++, i += 4) {
      if (d[i + 3] < 110) continue;
      tipo[p] = d[i] + d[i + 1] + d[i + 2] < 105 ? 1 : 2;
    }
    const cor = (px, py) => px >= 0 && py >= 0 && px < W && py < H && tipo[py * W + px] === 2;
    // Sombra: a faixa de cor junto à borda DIREITA da figura inteira (luz do alto à esquerda).
    // dir[p] = distância, para a direita, até o primeiro pixel vazio da linha.
    const dir = new Float32Array(W * H);
    for (let py = 0; py < H; py++) {
      let dist = 1e9;
      for (let px = W - 1; px >= 0; px--) { const p = py * W + px; dist = tipo[p] === 0 ? 0 : dist + 1; dir[p] = dist; }
    }
    const faixa = Math.max(2.5, 4.2 * u);                   // largura da faixa de sombra
    const passo = Math.max(3, Math.round(1.1 * u));         // espaçamento das hachuras
    const traco = Math.max(1, Math.round(0.34 * u));
    const forca = u < 1 ? 0.3 : 0.62;                       // mais leve no tamanho real
    const g = Math.max(1, Math.round(0.3 * u));             // tamanho do grão
    const mistura = (i, a) => { d[i] += (30 - d[i]) * a; d[i + 1] += (26 - d[i + 1]) * a; d[i + 2] += (22 - d[i + 2]) * a; };
    for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
      const p = py * W + px;
      if (tipo[p] !== 2 || dir[p] > faixa) continue;
      if (((px + py) % passo + passo) % passo < traco) mistura(p * 4, forca);
    }
    // grão de tinta, em células de g×g
    for (let cy = 0; cy < H; cy += g) for (let cx = 0; cx < W; cx += g) {
      if (rng.next() > 0.05) continue;
      const a = 0.15 + rng.next() * 0.2;
      for (let py = cy; py < Math.min(H, cy + g); py++) for (let px = cx; px < Math.min(W, cx + g); px++)
        if (tipo[py * W + px] === 2) mistura((py * W + px) * 4, a);
    }
    x.putImageData(img, 0, 0);
    // cortes de goiva: riscos curtos e levemente curvos em papel, só começando em área de cor
    const tentativas = Math.round(W * H / Math.max(16, (4.6 * u) ** 2));
    x.save();
    x.globalCompositeOperation = 'source-atop';
    x.strokeStyle = C.sombra; x.lineCap = 'round';
    x.lineWidth = Math.max(0.6, 0.22 * u);
    x.globalAlpha = u < 1 ? 0.45 : 0.8;
    const base = -0.42;                                      // cortes paralelos, levemente inclinados
    for (let n = 0; n < tentativas; n++) {
      const px = rng.next() * W, py = rng.next() * H;
      if (!cor(px | 0, py | 0) || rng.next() < 0.45) continue;
      const a = base + (rng.next() - 0.5) * 0.25, L = (0.8 + rng.next() * 0.8) * u;
      const ex = px + Math.cos(a) * L, ey = py + Math.sin(a) * L;
      x.beginPath(); x.moveTo(px, py);
      x.quadraticCurveTo((px + ex) / 2 - Math.sin(a) * L * 0.18, (py + ey) / 2 + Math.cos(a) * L * 0.18, ex, ey);
      x.stroke();
    }
    x.restore();
  } else {
    // sem acesso aos pixels (testes): só o caminho de desenho
    x.save(); x.globalCompositeOperation = 'source-atop'; x.strokeStyle = C.sombra; x.restore();
  }
}

// 3. Contorno de papel: a silhueta em papel, deslocada em 8 direções, por baixo do sprite.
export function contornar(c, p, cor = C.papel) {
  const W = c.width, H = c.height;
  const s = makeCanvas(W, H), xs = s.getContext('2d');
  xs.drawImage(c, 0, 0);
  xs.globalCompositeOperation = 'source-in';
  xs.fillStyle = cor; xs.fillRect(0, 0, W, H);
  const o = makeCanvas(W + 2 * p, H + 2 * p), xo = o.getContext('2d');
  for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) xo.drawImage(s, p + dx * p, p + dy * p);
  xo.drawImage(c, p, p);
  return o;
}

// Variante "pisca": o sprite acabado coberto de papel (o contorno de tinta some junto, como um clarão).
function comoPisca(base) {
  const o = makeCanvas(base.width, base.height), x = o.getContext('2d');
  x.drawImage(base, 0, 0);
  x.globalCompositeOperation = 'source-atop';
  x.fillStyle = C.papel; x.globalAlpha = 0.88; x.fillRect(0, 0, base.width, base.height);
  Object.assign(o, { dpr: base.dpr, pad: base.pad, w0: base.w0, h0: base.h0, cssW: base.cssW, cssH: base.cssH });
  return o;
}
