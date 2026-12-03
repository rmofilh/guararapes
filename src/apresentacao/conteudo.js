// Blocos de conteúdo dos folhetos da apresentação, no formato do componente de folheto
// (art/folheto.js): { altura, desenhar(ctx, x0, y, w, estado) }. A folha é desenhada uma vez numa
// imagem; o algoritmo com o passo destacado vira uma imagem por estado (poucas).
// Só desenho. Os textos são os do roteiro: aqui eles só são quebrados em linhas.

import { GARAMOND } from '../art/folheto.js';
import { C } from '../art/paleta.js';

const fG = (t, peso = 400, it = false) => `${it ? 'italic ' : ''}${peso} ${t}px ${GARAMOND}`;
const SUAVE = 'rgba(30,26,22,0.72)';

// Quebra um texto em linhas que cabem em w (nenhuma palavra é cortada nem trocada).
export function quebrar(x, texto, w) {
  const out = [];
  let a = '';
  for (const p of String(texto).split(' ')) {
    const t = a ? a + ' ' + p : p;
    if (x.measureText(t).width <= w || !a) a = t; else { out.push(a); a = p; }
  }
  if (a) out.push(a);
  return out;
}

// Quebra equilibrada: o mesmo número de linhas, com a mais longa o mais curta possível (evita uma
// palavra sozinha na última linha).
export function quebrarEquilibrado(x, texto, w) {
  const n = quebrar(x, texto, w).length;
  if (n < 2) return quebrar(x, texto, w);
  let a = w * 0.4, b = w;
  for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if (quebrar(x, texto, m).length > n) a = m; else b = m; }
  return quebrar(x, texto, b);
}

// Texto corrido, centrado (o "Na tela" curto dos folhetos).
export function corpo(x, paragrafos, tam, w) {
  x.font = fG(tam);
  const lh = tam * 1.38, linhas = [];
  paragrafos.forEach((p, i) => { if (i) linhas.push(null); linhas.push(...quebrarEquilibrado(x, p, w)); });
  return {
    tipo: 'corpo', tam, linhas: linhas.filter(Boolean),
    altura: linhas.reduce((h, l) => h + (l ? lh : lh * 0.5), 0) + tam * 0.25,
    desenhar(c, x0, y, ww) {
      c.font = fG(tam); c.fillStyle = C.tinta; c.textAlign = 'center';
      for (const l of linhas) { if (l) c.fillText(l, x0 + ww / 2, y + tam); y += l ? lh : lh * 0.5; }
    }
  };
}

// Fórmulas (imagens prontas, já no tamanho final) lado a lado, alinhadas pela linha de base. Se
// não couberem lado a lado em wMax, uma embaixo da outra.
export function formulas(imgs, gap, wMax = Infinity) {
  const base = Math.max(...imgs.map(f => f.base)), fundo = Math.max(...imgs.map(f => f.h - f.base));
  const largura = imgs.reduce((s, f) => s + f.w, 0) + gap * (imgs.length - 1);
  if (largura > wMax && imgs.length > 1) return pilha(imgs.map(f => formulas([f], gap)), Math.round(gap * 0.3));
  return {
    tipo: 'formulas', largura, altura: base + fundo,
    desenhar(c, x0, y, w) {
      let x = x0 + (w - largura) / 2;
      for (const f of imgs) { c.drawImage(f.img, x, y + base - f.base, f.w, f.h); x += f.w + gap; }
    }
  };
}

// Tabela de duas colunas (folhetos 4 e 13): cabeçalho em IM Fell, filete duplo embaixo dele,
// filetes finos entre as linhas e entre as colunas. As células quebram linha quando precisam.
export function tabela(x, spec, tam, w) {
  const pad = Math.round(tam * 0.55), lh = tam * 1.3, frac = spec.frac || 0.54;
  const cols = [w * frac, w * (1 - frac)];
  const celula = (texto, i, fonte) => { x.font = fonte; return quebrar(x, texto, cols[i] - 2 * pad); };
  // cabeçalho em Garamond itálico (a IM Fell tem algarismos antigos: "1648" leria mal)
  const fCab = fG(Math.round(tam * 1.05), 600, true), fCel = fG(tam);
  const cab = spec.cab.map((t, i) => celula(t, i, fCab));
  const linhas = spec.linhas.map(l => l.map((t, i) => celula(t, i, fCel)));
  const hCab = Math.max(...cab.map(c => c.length)) * lh + pad * 1.2;
  const hs = linhas.map(l => Math.max(...l.map(c => c.length)) * lh + pad * 1.1);
  return {
    tipo: 'tabela', tam,
    textos: [...cab.flat(), ...linhas.flat(2)],
    altura: hCab + hs.reduce((a, b) => a + b, 0) + 4,
    desenhar(c, x0, y, ww) {
      const xs = [x0, x0 + cols[0]];
      c.fillStyle = C.tinta; c.textAlign = 'left';
      c.font = fCab;
      cab.forEach((ls, i) => ls.forEach((l, j) => c.fillText(l, xs[i] + pad, y + pad * 0.6 + tam + j * lh)));
      y += hCab;
      c.strokeStyle = C.tinta;
      c.lineWidth = 1.4; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + ww, y); c.stroke();
      c.lineWidth = 0.7; c.beginPath(); c.moveTo(x0, y + 3); c.lineTo(x0 + ww, y + 3); c.stroke();
      y += 4;
      const y0 = y;
      c.font = fCel;
      linhas.forEach((l, k) => {
        l.forEach((ls, i) => ls.forEach((t, j) => c.fillText(t, xs[i] + pad, y + pad * 0.55 + tam + j * lh)));
        y += hs[k];
        if (k < linhas.length - 1) {
          c.strokeStyle = 'rgba(30,26,22,0.35)'; c.lineWidth = 0.8;
          c.beginPath(); c.moveTo(x0 + pad * 0.5, y); c.lineTo(x0 + ww - pad * 0.5, y); c.stroke();
        }
      });
      c.strokeStyle = 'rgba(30,26,22,0.55)'; c.lineWidth = 0.8;
      c.beginPath(); c.moveTo(xs[1], y0 - hCab - 4 + pad * 0.4); c.lineTo(xs[1], y - pad * 0.3); c.stroke();
    }
  };
}

// ---------------------------------------------------------------- algoritmo no formato do livro
// Cada linha do roteiro: a indentação (espaços à esquerda) vira recuo em "colunas" de largura
// média de letra; o comentário entre chaves vai para a coluna em que está no roteiro (ou logo
// depois do código, se o código for mais longo), em itálico. "x_i" é desenhado como x com índice i.
const SUB = /([A-Za-zΣ])_([A-Za-z0-9]+)/g;
function pedacos(texto) {
  const out = [];
  let i = 0;
  for (const m of texto.matchAll(SUB)) {
    if (m.index > i) out.push({ t: texto.slice(i, m.index) });
    out.push({ t: m[1] }, { t: m[2], sub: true });
    i = m.index + m[0].length;
  }
  if (i < texto.length) out.push({ t: texto.slice(i) });
  return out;
}
function medirTrecho(x, texto, fonte, fonteSub) {
  let w = 0;
  for (const p of pedacos(texto)) { x.font = p.sub ? fonteSub : fonte; w += x.measureText(p.t).width; }
  return w;
}
function escreverTrecho(c, texto, x, y, fonte, fonteSub, tam) {
  for (const p of pedacos(texto)) {
    c.font = p.sub ? fonteSub : fonte;
    c.fillText(p.t, x, p.sub ? y + tam * 0.22 : y);
    x += c.measureText(p.t).width;
  }
  return x;
}

// wMax: se uma linha não couber, o comentário desce para a linha de baixo (alinhado à direita do
// código, ou recuado), sem mudar o texto. Os grupos destacados se referem às linhas do roteiro.
export function algoritmo(x, spec, tam, wMax = Infinity) {
  const lh = Math.round(tam * 1.34), fonte = fG(tam), fItal = fG(tam, 400, true);
  const fSub = fG(Math.round(tam * 0.72)), fSubI = fG(Math.round(tam * 0.72), 400, true), fPasso = fG(tam, 600);
  x.font = fonte;
  const cel = x.measureText('abcdefghijklmnopqrstuvwxyz').width / 26 * 1.04, gapC = tam * 0.7;
  const linhas = [], de = spec.de || 0;
  spec.linhas.slice(de, spec.ate ?? spec.linhas.length).forEach((l, k0) => {
    const src = de + k0;
    const ind = l.length - l.trimStart().length, corpo = l.trimStart();
    const ic = corpo.indexOf('{');
    const codigo = (ic >= 0 ? corpo.slice(0, ic) : corpo).trimEnd(), comentario = ic >= 0 ? corpo.slice(ic) : '';
    const passo = codigo.match(/^<[\d.]+>/)?.[0] || '';
    const resto = passo ? codigo.slice(passo.length) : codigo;
    x.font = fPasso; const wp = passo ? x.measureText(passo).width : 0;
    const xCod = ind * cel, fimCod = xCod + wp + medirTrecho(x, resto, fonte, fSub);
    const wCom = comentario ? medirTrecho(x, comentario, fItal, fSubI) : 0;
    let xCom = comentario ? Math.max((ind + (ic >= 0 ? ic : 0)) * cel, codigo ? fimCod + gapC : xCod) : 0;
    if (comentario && codigo && xCom + wCom > wMax) {   // o comentário desce
      linhas.push({ src, passo, resto, comentario: '', xCod, wp, xCom: 0, fim: fimCod });
      xCom = Math.max(xCod + wp, Math.min(xCom, wMax - wCom));
      linhas.push({ src, passo: '', resto: '', comentario, xCod: xCom, wp: 0, xCom, fim: xCom + wCom });
      return;
    }
    if (comentario && !codigo && xCom + wCom > wMax) xCom = Math.max(0, wMax - wCom);   // comentário sozinho: encosta à direita
    linhas.push({ src, passo, resto, comentario, xCod: codigo ? xCod : xCom, wp, xCom, fim: Math.max(fimCod, comentario ? xCom + wCom : 0) });
  });
  const largura = Math.ceil(Math.max(...linhas.map(l => l.fim)));
  return {
    tipo: 'algoritmo', tam, linhas: spec.linhas, largura, altura: linhas.length * lh + tam * 0.4,
    desenhar(c, x0, y, w, estado) {
      const marcadas = new Set((spec.grupos && spec.grupos[estado]) || []);
      const xi = x0 + Math.max(0, (w - largura) / 2);
      linhas.forEach((l, k) => {
        const yb = y + k * lh + tam, on = marcadas.has(l.src);
        if (on) {   // faixa ocre atrás da linha; um losango urucum na margem do passo
          c.fillStyle = 'rgba(217,164,65,0.42)';
          c.fillRect(xi + l.xCod - tam * 0.35, yb - tam * 0.95, Math.max(l.fim - l.xCod, tam) + tam * 0.7, lh * 0.98);
        }
        if (on && !(k > 0 && marcadas.has(linhas[k - 1].src))) {
          let fimGrupo = k;
          while (fimGrupo + 1 < linhas.length && marcadas.has(linhas[fimGrupo + 1].src)) fimGrupo++;
          const cx = xi + Math.min(...linhas.slice(k, fimGrupo + 1).map(q => q.xCod)) - tam * 0.95;
          const cy = yb - tam * 0.33, r = tam * 0.3;
          c.beginPath(); c.moveTo(cx, cy - r); c.lineTo(cx + r, cy); c.lineTo(cx, cy + r); c.lineTo(cx - r, cy); c.closePath();
          c.fillStyle = C.urucum; c.fill(); c.strokeStyle = C.tinta; c.lineWidth = 0.8; c.stroke();
        }
        c.textAlign = 'left'; c.fillStyle = C.tinta;
        let xx = xi + l.xCod;
        if (l.passo) { c.font = fPasso; c.fillText(l.passo, xx, yb); xx += l.wp; }
        if (l.resto) escreverTrecho(c, l.resto, xx, yb, fonte, fSub, tam);
        if (l.comentario) { c.fillStyle = SUAVE; escreverTrecho(c, l.comentario, xi + l.xCom, yb, fItal, fSubI, tam); }
      });
    }
  };
}

// Blocos empilhados, com um espaço entre eles.
export function pilha(blocos, gap) {
  return {
    blocos, altura: blocos.reduce((h, b) => h + b.altura, 0) + gap * (blocos.length - 1),
    desenhar(c, x0, y, w, estado) {
      for (const b of blocos) { c.save(); b.desenhar(c, x0, y, w, estado); c.restore(); y += b.altura + gap; }
    }
  };
}
