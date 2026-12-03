// Catálogo de arte (skill arte-guararapes, seção 11): prova de estilo.
// Página separada do jogo. Usa o mesmo caminho que o jogo vai usar: SVG convertido uma vez em
// canvas fora da tela (sprites.js) e, por quadro, só drawImage.
//
// Parâmetros de URL (para capturas): ?prancha=<id> · ?res=1366|1920|janela · ?t=<ms> (relógio
// congelado) · ?troca=0-1@200 · ?seed=<n> · ?quadro=1 (só a tropa ampliada) · ?chao=<id>|papel.

import { C, PALETA, PELES, TERCOS, INIMIGOS, RETRATOS, CHAOS, GRISALHO } from './paleta.js';
import { carregarSprites, preparar, variante, proporcao, pintar, ACABADO, LIMPO } from './sprites.js';
import { criarTropa } from './tropa.js';
import { criarFolheto } from './folheto.js';
import { numeroFixo } from './texto.js';
import { computeLayout, soldierWidth, enemyWidth, artilleryWidth } from '../render/layout.js';
import { carimbo } from '../render/arte.js';
import { CENARIOS } from '../render/cenario.js';
import { SIDE } from '../net/formations.js';

const Q = new URLSearchParams(location.search);
const DPR = Math.min(1.5, window.devicePixelRatio || 1);   // como no jogo (canvas.js: DPR ≤ 1,5)
const CONGELADO = Q.has('t'), T_FIXO = Math.max(0, +Q.get('t') || 0);
const QUADRO = Q.has('quadro');
const TROCA = (Q.get('troca') || '').match(/^([0-2])-([0-2])@(\d+)$/);
const SEED = +Q.get('seed') || 7;
let RES = Q.get('res') || (QUADRO ? '1366' : 'janela');
let CHAO = Q.get('chao') || (QUADRO ? 'papel' : 'boqueirao');
// Tamanhos reais de jogo (layout.js).
const larguraSoldado = H => soldierWidth(H);
const larguraInimigo = (H, sprite) => (sprite === 'inimigo-artilharia' ? artilleryWidth(H) : enemyWidth(H));
// Acabamento de um sprite de personagem com o tom dado (e cabelo grisalho, se pedido).
const acab = (tom, gris = false, base = ACABADO) => ({ ...base, tom, cabelo: gris ? GRISALHO : undefined });

const $ = id => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',');
const refH = () => (RES === '1366' ? 768 : RES === '1920' ? 1080 : innerHeight);
const refW = () => (RES === '1366' ? 1366 : RES === '1920' ? 1920 : innerWidth);
const resNome = () => (RES === 'janela' ? `esta janela (${innerWidth}×${innerHeight})` : RES === '1366' ? '1366×768' : '1920×1080');

// Canvas com resolução real (DPR) e coordenadas em px CSS.
function tela(c, w, h) {
  c.width = Math.round(w * DPR); c.height = Math.round(h * DPR);
  c.style.width = w + 'px'; c.style.height = h + 'px';
  const x = c.getContext('2d');
  x.setTransform(DPR, 0, 0, DPR, 0, 0);
  x.imageSmoothingEnabled = true;
  return x;
}

// Preenche um retângulo com o papel ou com o ladrilho de chão (escala 1 = 128 px por ladrilho).
async function fundo(ctx, chao, x, y, w, h, escala = 1) {
  if (chao === 'papel') { ctx.fillStyle = C.papel; ctx.fillRect(x, y, w, h); return; }
  const tile = await preparar('chao-' + chao, 128 * escala, DPR);
  const p = ctx.createPattern(tile, 'repeat');
  p.setTransform(new DOMMatrix().scale(1 / DPR));
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = p; ctx.fillRect(0, 0, w, h); ctx.restore();
}
function fundoSync(ctx, chao, w, h, escala) {    // versão síncrona para o laço (ladrilho já em cache)
  if (chao === 'papel') { ctx.fillStyle = C.papel; ctx.fillRect(0, 0, w, h); return; }
  const tile = variante('chao-' + chao, 128 * escala, DPR);
  if (!tile) return;
  const p = ctx.createPattern(tile, 'repeat');
  p.setTransform(new DOMMatrix().scale(1 / DPR));
  ctx.fillStyle = p; ctx.fillRect(0, 0, w, h);
}

// Desenha um sprite já convertido, com os pés (base do desenho) em (x, base).
function sprite(ctx, nome, tom, largura, x, base, o = acab(tom)) {
  const img = variante(nome, largura, DPR, o);
  if (img) pintar(ctx, img, Math.round(x), Math.round(base - img.h0));
  return img;
}

// Canvas do tamanho exato de um sprite (com a margem do contorno). o: acabamento.
async function canvasDeSprite(nome, largura, o = {}) {
  const img = await preparar(nome, largura, DPR, o);
  const c = document.createElement('canvas');
  tela(c, img.cssW, img.cssH).drawImage(img, 0, 0, img.cssW, img.cssH);
  return c;
}

const SPRITES = [...TERCOS.map(t => t.sprite), ...INIMIGOS.map(i => i.sprite), 'inimigo-mosqueteiro-mira', 'fumaca', 'poeira',
  ...RETRATOS.map(r => r.sprite), ...CHAOS.map(c => c.sprite), 'xilo-emboscada',
  ...Object.keys(CENARIOS).map(c => 'cenario-' + c)];

// ---------------------------------------------------------------- Prancha I: paleta
function montarPaleta() {
  const g = $('paleta-grade'); g.innerHTML = '';
  for (const p of PALETA) {
    const a = el('div', 'amostra' + (p.inimigo ? ' inimigo' : ''));
    a.innerHTML = `<div class="chapa" style="background:${p.hex}"></div><div class="nome">${p.nome}</div><div class="hex">${p.hex}</div><div class="uso">${p.uso}</div>`;
    g.appendChild(a);
  }
  const pel = el('div', 'peles');
  for (const [nome, tons] of [['Terço de Vidal', PELES.vidal], ['Terço de Henrique Dias', PELES.henrique], ['Terço de Camarão', PELES.camarao], ['Holandeses (WIC)', PELES.wic]]) {
    pel.appendChild(el('div', 'grupo', `<div class="rotulo">pele · ${nome}</div><div class="tons">${tons.map(t => `<span style="background:${t}"></span>`).join('')}</div><div class="hexes">${tons.map(t => `<span>${t}</span>`).join('')}</div>`));
  }
  g.appendChild(pel);
}

// ---------------------------------------------------------------- Prancha II: fontes e placar
const FELL = '"IM Fell English", Georgia, serif', GARA = '"EB Garamond", Georgia, serif';
let placar = null;
function montarFontes() {
  const c = $('placar'), w = Math.min(520, innerWidth * 0.36), h = 250;
  placar = { ctx: tela(c, w, h), w, h };
  const faces = [['400 16px "IM Fell English"', 'IM Fell English'], ['italic 400 16px "IM Fell English"', 'IM Fell English itálico'],
    ['400 16px "EB Garamond"', 'EB Garamond'], ['italic 400 16px "EB Garamond"', 'EB Garamond itálico']];
  $('fontes-ok').textContent = 'carregadas do disco: ' + faces.map(([f, n]) => `${n} ${document.fonts.check(f) ? '(sim)' : '(NÃO)'}`).join(' · ');
}
function desenharPlacar(agora) {
  if (!placar) return;
  const { ctx: x, w, h } = placar, s = agora / 1000;
  x.fillStyle = C.sombra; x.fillRect(0, 0, w, h);
  const linhas = [
    ['tempo', `${Math.floor((107 + s) / 60)}:${String(Math.floor(107 + s) % 60).padStart(2, '0')}`],
    ['pontos', String(11480 + Math.floor(s * 37) * 11).replace(/\B(?=(\d{3})+(?!\d))/g, '.')],
    ['m', fmt(0.82 + 0.17 * Math.sin(s * 1.7))],
    ['energia', fmt(-41.6 + 9.3 * Math.sin(s * 0.9), 1).replace('-', '−')]
  ];
  const tam = 30, cel = tam * 0.56;
  x.textBaseline = 'alphabetic';
  x.fillStyle = C.tinta; x.font = `italic 400 14px ${FELL}`; x.textAlign = 'left';
  x.fillText('largura fixa', w * 0.36, 26); x.fillText('proporcional (dança)', w * 0.68, 26);
  linhas.forEach(([nome, v], i) => {
    const y = 66 + i * 48;
    x.fillStyle = C.tinta; x.font = `400 20px ${FELL}`; x.textAlign = 'left'; x.fillText(nome, 16, y);
    numeroFixo(x, v, w * 0.36, y, { fonte: `500 ${tam}px ${GARA}`, celula: cel, cor: C.tinta });
    x.font = `500 ${tam}px ${GARA}`; x.textAlign = 'left'; x.fillStyle = C.lama; x.fillText(v, w * 0.68, y);
    x.strokeStyle = C.tinta; x.lineWidth = 0.6; x.beginPath(); x.moveTo(12, y + 14); x.lineTo(w - 12, y + 14); x.stroke();
  });
}

// ---------------------------------------------------------------- Pranchas III e IV: terços e inimigos
async function montarTercos() {
  const g = $('tercos-grade'); g.innerHTML = '';
  const hBig = Math.max(170, Math.min(400, innerHeight * 0.36, innerWidth * 0.19)), hMed = Math.max(70, innerHeight * 0.12);
  for (const t of TERCOS) {
    const f = el('div', 'ficha');
    f.appendChild(el('div', 'topo', `<span class="carimbo">${t.tecla}</span><div><h3>${t.nome}</h3><div class="sub">${t.formacao} · ${t.arma}</div></div>`));
    // antes (traço limpo, da etapa 1) e depois (goiva, grão, hachura, contorno irregular e de papel)
    const ad = el('div', 'antes-depois');
    for (const [rot, o] of [['antes', acab(t.peles[1], false, LIMPO)], ['depois', acab(t.peles[1])]]) {
      const fig = el('figure'); fig.appendChild(await canvasDeSprite(t.sprite, hBig / proporcao(t.sprite), o));
      fig.appendChild(el('figcaption', null, rot)); ad.appendChild(fig);
    }
    f.appendChild(ad);
    const tons = el('div', 'tons');
    for (const [j, tom] of t.peles.entries()) {
      const fig = el('figure'); fig.appendChild(await canvasDeSprite(t.sprite, hMed / proporcao(t.sprite), acab(tom, j === 3)));
      fig.appendChild(el('figcaption', null, j === 3 ? `${tom} · grisalho` : tom)); tons.appendChild(fig);
    }
    f.appendChild(tons);
    f.appendChild(el('div', 'faixa')).style.background = t.cor;
    f.appendChild(el('div', 'sil', t.silhueta));
    g.appendChild(f);
  }
}
async function montarInimigos() {
  const g = $('inimigos-grade'); g.innerHTML = '';
  const hBig = Math.max(170, Math.min(470, innerHeight * 0.46)), hMed = Math.max(60, innerHeight * 0.11);
  for (const t of INIMIGOS) {
    const f = el('div', 'ficha');
    f.appendChild(el('div', 'topo', `<div><h3>${t.nome}</h3><div class="sub">vencidos por: ${t.vencido}</div></div>`));
    f.appendChild(await canvasDeSprite(t.sprite, hBig / proporcao(t.sprite), acab(PELES.wic[1])));
    const tons = el('div', 'tons');
    for (const tom of PELES.wic) {
      const fig = el('figure'); fig.appendChild(await canvasDeSprite(t.sprite, hMed / proporcao(t.sprite), acab(tom)));
      fig.appendChild(el('figcaption', null, tom)); tons.appendChild(fig);
    }
    if (t.id === 'mosqueteiro') {   // quadro de mira, usado perto do impacto
      const fig = el('figure'); fig.appendChild(await canvasDeSprite('inimigo-mosqueteiro-mira', hMed / proporcao(t.sprite), acab(PELES.wic[1])));
      fig.appendChild(el('figcaption', null, 'apontando')); tons.appendChild(fig);
    }
    f.appendChild(tons);
    f.appendChild(el('div', 'sil', t.silhueta));
    g.appendChild(f);
  }
}

// ---------------------------------------------------------------- Prancha V: retratos
async function montarRetratos() {
  const g = $('retratos-grade'); g.innerHTML = '';
  const colW = (innerWidth * 0.94 - 3 * innerWidth * 0.02) / 4;
  const wBig = Math.min(colW * 0.92, innerHeight * 0.42 * 120 / 140);
  for (const r of RETRATOS) {
    const f = el('div', 'retrato');
    f.appendChild(await canvasDeSprite(r.sprite, wBig));
    f.appendChild(el('h3', null, r.nome));
    f.appendChild(el('div', 'rotulo', r.papel));
    const reais = el('div', 'reais');
    reais.appendChild(await canvasDeSprite(r.sprite, 120));
    reais.appendChild(el('div', 'rotulo', 'em 120 px,<br>tamanho real'));
    f.appendChild(reais);
    g.appendChild(f);
  }
}

// ---------------------------------------------------------------- linhas em tamanho real
// Desenha 3 terços (com os 4 tons, ou só um) e os 3 inimigos, em tamanho real para a altura H.
async function linhaReal(c, H, chao, larguraMax, todosTons = true) {
  const sw = larguraSoldado(H), ew = larguraInimigo(H, ''), aw = larguraInimigo(H, 'inimigo-artilharia');
  const prep = [];
  for (const t of TERCOS) for (const tom of (todosTons ? t.peles : [t.peles[1]])) prep.push(preparar(t.sprite, sw, DPR, acab(tom)));
  for (const i of INIMIGOS) prep.push(preparar(i.sprite, i.sprite === 'inimigo-artilharia' ? aw : ew, DPR, acab(PELES.wic[1])));
  await Promise.all(prep);
  const hIni = ew * proporcao('inimigo-mosqueteiro');
  const n = todosTons ? 4 : 1, passo = todosTons ? sw : sw * 1.7, grupo = sw * (todosTons ? 0.6 : 0.7), sep = sw * 1.4;
  const larg = 3 * n * passo + 2 * grupo + sep + 2 * ew + aw + 2 * sw * 0.6 + 2 * sw;
  const w = Math.min(larguraMax, Math.ceil(larg)), h = Math.ceil(hIni + sw * 0.9);
  const x = tela(c, w, h);
  await fundo(x, chao, 0, 0, w, h);
  const base = h - sw * 0.35;
  let cx = sw;
  for (const t of TERCOS) {
    for (const tom of (todosTons ? t.peles : [t.peles[1]])) { sprite(x, t.sprite, tom, sw, cx, base); cx += passo; }
    cx += grupo;
  }
  cx += sep - grupo;
  for (const i of INIMIGOS) {
    const iw = i.sprite === 'inimigo-artilharia' ? aw : ew;
    sprite(x, i.sprite, PELES.wic[1], iw, cx, base + (i.sprite === 'inimigo-artilharia' ? 0 : 0)); cx += iw + sw * 0.6;
  }
  return { w, h, sw, ew, aw };
}

async function montarReal() {
  const g = $('real-grade'); g.innerHTML = '';
  const larguraMax = 1e4;
  for (const [nome, H] of [['1366×768', 768], ['1920×1080', 1080]]) {
    const col = el('div', 'coluna-real');
    col.appendChild(el('h3', null, `${nome} <span class="rotulo">soldado ${fmt(larguraSoldado(H), 1)} px · inimigo ${fmt(larguraInimigo(H, ''), 1)} px · artilharia ${fmt(larguraInimigo(H, 'inimigo-artilharia'), 1)} px</span>`));
    for (const ch of [{ id: 'papel', nome: 'papel' }, ...CHAOS]) {
      const linha = el('div', 'linha-real');
      linha.appendChild(el('div', 'rotulo', ch.nome));
      const c = document.createElement('canvas'); linha.appendChild(c);
      await linhaReal(c, H, ch.id, larguraMax);
      col.appendChild(linha);
    }
    g.appendChild(col);
  }
}

// ---------------------------------------------------------------- Prancha IX: silhueta
async function montarSilhueta() {
  const g = $('silhueta-grade'); g.innerHTML = '';
  for (const [nome, H] of [['1366×768', 768], ['1920×1080', 1080]]) {
    const par = el('div', 'par-silhueta');
    par.appendChild(el('div', 'rotulo', `${nome}<br>soldado ${fmt(larguraSoldado(H), 1)} px`));
    const cor = document.createElement('canvas'), cinza = document.createElement('canvas');
    par.appendChild(cor); par.appendChild(cinza);
    const { w, h } = await linhaReal(cor, H, 'papel', 1e4, false);
    // cinza por luminância, pixel a pixel (só para inspeção no catálogo)
    const xc = tela(cinza, w, h);
    const d = cor.getContext('2d').getImageData(0, 0, cor.width, cor.height);
    for (let i = 0; i < d.data.length; i += 4) {
      const y = 0.299 * d.data[i] + 0.587 * d.data[i + 1] + 0.114 * d.data[i + 2];
      d.data[i] = d.data[i + 1] = d.data[i + 2] = y;
    }
    xc.setTransform(1, 0, 0, 1, 0, 0); xc.putImageData(d, 0, 0);
    {   // ampliação sem suavizar: mostra exatamente os pixels do tamanho real
      const f = Math.max(2, Math.min(3, Math.floor(innerWidth * 0.8 / w)));
      const amp = document.createElement('canvas'), xa = tela(amp, w * f, h * f);
      xa.imageSmoothingEnabled = false; xa.drawImage(cinza, 0, 0, w * f, h * f);
      par.appendChild(el('div', 'rotulo', `cinza, ampliado ${f}×`));
      const caixa = el('div', 'amp'); caixa.appendChild(amp); par.appendChild(caixa);
    }
    g.appendChild(par);
  }
  g.appendChild(el('p', 'nota', 'Em cinza, quem separa os três terços é o contorno: aba larga com o cano da espingarda (Vidal), chapéu de copa com o braço e o facão erguidos (Henrique Dias), cabeça em cuia com o diadema e o arco (Camarão). Os inimigos: forquilha e mosquete cruzado, granada erguida com a bolsa, e o reparo largo com duas rodas. Todos com a textura e o contorno de papel do jogo.'));
}

// ---------------------------------------------------------------- Prancha X: cenários
const NOMES_CEN = { boqueirao: 'Boqueirão', campo: 'Campo aberto', mata: 'Mata fechada', mangue: 'Mangue', recife: 'Chegada a Recife', mar: 'O mar (fim)' };
const lum = (r, g, b) => { const f = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrasteLum = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
export const resultadoCarimbos = {};   // lido pelas capturas: { '1366|campo|Perfeito': contraste }
window.__carimbos = resultadoCarimbos;

function emCinza(orig, w, h) {
  const c = document.createElement('canvas'), x = tela(c, w, h);
  const d = orig.getContext('2d').getImageData(0, 0, orig.width, orig.height);
  for (let i = 0; i < d.data.length; i += 4) {
    const y = 0.299 * d.data[i] + 0.587 * d.data[i + 1] + 0.114 * d.data[i + 2];
    d.data[i] = d.data[i + 1] = d.data[i + 2] = y;
  }
  x.setTransform(1, 0, 0, 1, 0, 0); x.putImageData(d, 0, 0);
  return c;
}

async function montarCenarios() {
  const g = $('cenarios-grade'); g.innerHTML = '';
  for (const [nome, W, H] of [['1366×768', 1366, 768], ['1920×1080', 1920, 1080]]) {
    const L = computeLayout(W, H, DPR), fw = L.field.w, s = L.s;
    const sw = larguraSoldado(H), ew = larguraInimigo(H, ''), aw = larguraInimigo(H, 'inimigo-artilharia');
    const sec = el('div', 'cenario-res');
    sec.appendChild(el('h3', null, `${nome} <span class="rotulo">campo de ${fw} px · soldado ${fmt(sw, 1)} px · inimigo ${fmt(ew, 1)} px</span>`));
    const prep = [];
    for (const t of TERCOS) prep.push(preparar(t.sprite, sw, DPR, acab(t.peles[1])));
    for (const i of INIMIGOS) prep.push(preparar(i.sprite, i.sprite === 'inimigo-artilharia' ? aw : ew, DPR, acab(PELES.wic[1])));
    await Promise.all(prep);
    const notas = ['Perfeito', 'Bom', 'Erro'].map(gr => [gr, carimbo(gr, s, DPR)]);
    for (const cen of Object.keys(CENARIOS)) {
      const faixa = await preparar('cenario-' + cen, fw, DPR);
      const h = Math.ceil(ew * proporcao('inimigo-mosqueteiro') + notas[0][1].cssH + 30 * s);
      const cor = document.createElement('canvas'), x = tela(cor, fw, h);
      x.drawImage(faixa, 0, Math.round(faixa.height * 0.13), faixa.width, Math.round(h * DPR), 0, 0, fw, h);
      // faixa central: terços, inimigos (pés numa linha) e, embaixo, os carimbos
      const c0 = fw * 0.27, c1 = fw * 0.73, base = ew * proporcao('inimigo-mosqueteiro') + 10 * s;
      let cx = c0 + sw * 0.6;
      for (const t of TERCOS) { sprite(x, t.sprite, t.peles[1], sw, cx - sw / 2, base); cx += sw * 1.25; }
      cx += sw * 0.3;
      for (const i of INIMIGOS) { const iw = i.sprite === 'inimigo-artilharia' ? aw : ew; sprite(x, i.sprite, PELES.wic[1], iw, cx, base); cx += iw + sw * 0.25; }
      const linha = el('div', 'linha-cenario');
      linha.appendChild(el('div', 'rotulo', NOMES_CEN[cen]));
      // carimbos: contraste da tinta de cada um contra o chão logo atrás (medido antes de desenhar)
      const larg = notas.reduce((a, [, im]) => a + im.cssW, 0), gap = Math.max(4, (c1 - c0 - larg) / 2);
      let nx = c0 + Math.max(0, (c1 - c0 - larg - 2 * gap) / 2);
      const ny = base + 6 * s, txt = [];
      for (const [gr, im] of notas) {
        const px = v => Math.round(v * DPR);
        const fundoPx = x.getImageData(px(nx), px(ny), px(im.cssW), px(im.cssH)).data;
        const cnv = document.createElement('canvas'); cnv.width = im.width; cnv.height = im.height;
        const cx2 = cnv.getContext('2d'); cx2.drawImage(im, 0, 0);
        const tp = cx2.getImageData(0, 0, im.width, im.height).data;
        const alvo = { Perfeito: C.ocre, Bom: C.mata, Erro: C.urucum }[gr];
        const ar = parseInt(alvo.slice(1, 3), 16), ag = parseInt(alvo.slice(3, 5), 16), ab = parseInt(alvo.slice(5, 7), 16);
        let sf = 0, nf = 0;
        for (let i = 0; i < tp.length && i < fundoPx.length; i += 4) {
          if (tp[i + 3] > 200 && Math.abs(tp[i] - ar) + Math.abs(tp[i + 1] - ag) + Math.abs(tp[i + 2] - ab) < 30) {
            sf += lum(fundoPx[i], fundoPx[i + 1], fundoPx[i + 2]); nf++;
          }
        }
        const k = nf ? contrasteLum(lum(ar, ag, ab), sf / nf) : 0;
        resultadoCarimbos[`${W}|${cen}|${gr}`] = +k.toFixed(2);
        txt.push(`${gr} <b class="${k < 1.8 ? 'ruim' : ''}">${fmt(k, 1)}</b>`);
        x.drawImage(im, nx, ny, im.cssW, im.cssH);
        nx += im.cssW + gap;
      }
      linha.appendChild(cor);
      linha.appendChild(emCinza(cor, fw, h));
      linha.appendChild(el('div', 'contraste', txt.join('<br>')));
      sec.appendChild(linha);
    }
    g.appendChild(sec);
  }
  // O "Perfeito" sobre o calçamento de Recife: antes e a opção escolhida pelo autor (c).
  const H = 768, L = computeLayout(1366, H, DPR), s = L.s, fw = L.field.w;
  const faixa = await preparar('cenario-recife', fw, DPR);
  const ops = [['papel', 'antes: contorno de papel de 1 px'], ['', 'escolhida (c): contorno de tinta de 2 px + papel de 1 px']];
  const sec = el('div', 'cenario-res');
  sec.appendChild(el('h3', null, 'O “Perfeito” em Recife <span class="rotulo">1366×768, calçamento da rua (faixa central)</span>'));
  const lin = el('div', 'opcoes-carimbo');
  for (const [op, rot] of ops) {
    const im = carimbo('Perfeito', s, DPR, op), w = Math.ceil(im.cssW + 40), h = Math.ceil(im.cssH + 24);
    const c = document.createElement('canvas'), x = tela(c, w, h);
    x.drawImage(faixa, Math.round(faixa.width * 0.4), Math.round(faixa.height * 0.2), Math.round(w * DPR), Math.round(h * DPR), 0, 0, w, h);
    x.drawImage(im, (w - im.cssW) / 2, (h - im.cssH) / 2, im.cssW, im.cssH);
    const cx = el('div', 'opcao'); cx.appendChild(c); cx.appendChild(el('div', 'rotulo', rot));
    lin.appendChild(cx);
  }
  sec.appendChild(lin);
  g.appendChild(sec);
}

// ---------------------------------------------------------------- Prancha VII: tropa
let tropa = criarTropa({ seed: SEED });
let campo = null, zoom = null;

async function montarTropa() {
  const H = refH(), W = refW(), L = computeLayout(W, H);
  const sw = larguraSoldado(H), passo = L.troop.pitch, passoX = L.troop.pitchX, esc = sw / 18;
  // campo: a largura do campo do jogo (40% da tela), recortado na altura que cabe na prancha
  const cw = Math.min(L.field.w, Math.floor(innerWidth * 0.4)), ch = Math.max(260, Math.min(H, innerHeight - 190));
  const ox = L.troop.x - L.field.x - (L.field.w - cw) / 2 + L.troop.cell / 2 - passo / 2;   // canto da grade
  const oy = ch - (H - L.troop.y);
  // ampliada 2×: sprites convertidos no dobro do tamanho (não é uma ampliação borrada)
  const pz = 2 * passo, pzx = 2 * passoX, zw = Math.ceil(SIDE * pzx + 2 * pz), zh = Math.ceil(SIDE * pz + 3.2 * pz);
  const prep = [];
  for (const t of TERCOS) for (const tom of t.peles) for (const gr of [false, true]) {
    prep.push(preparar(t.sprite, sw, DPR, acab(tom, gr))); prep.push(preparar(t.sprite, 2 * sw, DPR, acab(tom, gr)));
  }
  for (const c of CHAOS) { prep.push(preparar(c.sprite, 128, DPR)); prep.push(preparar(c.sprite, 256, DPR)); }
  await Promise.all(prep);
  if (!QUADRO) {
    campo = { ctx: tela($('campo'), cw, ch), w: cw, h: ch, ox, oy, passo, passoX, sw, esc };
    $('campo-rotulo').textContent = `campo, em tamanho real (${resNome()}): passo ${fmt(passoX, 1)} × ${fmt(passo, 1)} px, soldado ${fmt(sw, 1)} px`;
  }
  const zc = QUADRO ? $('quadro-canvas') : $('zoom');
  zoom = { ctx: tela(zc, zw, zh), w: zw, h: zh, ox: pz, oy: zh - SIDE * pz - 0.6 * pz, passo: pz, passoX: pzx, sw: 2 * sw, esc: 2 * esc };
}

function desenharTropaEm(v, agora, escalaChao) {
  if (!v) return;
  const x = v.ctx;
  fundoSync(x, CHAO, v.w, v.h, escalaChao);
  tropa.desenhar(x, v.ox, v.oy, v.passo, agora, (k, tom, gr) => variante(TERCOS[k].sprite, v.sw, DPR, acab(TERCOS[k].peles[tom], gr)), v.esc, v.passoX);
}

function montarControles() {
  const o = $('ordens'); o.innerHTML = '';
  TERCOS.forEach((t, k) => {
    const b = el('button', null, `${t.tecla} · ${t.nome.replace('Terço de ', '')}`);
    b.dataset.k = k; b.addEventListener('click', () => ordem(k)); o.appendChild(b);
  });
  const sel = $('chao'); sel.innerHTML = '';
  for (const c of [{ id: 'papel', nome: 'papel' }, ...CHAOS]) { const op = el('option', null, c.nome); op.value = c.id; sel.appendChild(op); }
  sel.value = CHAO;
  sel.addEventListener('change', () => { CHAO = sel.value; });
  const r = $('ruido');
  r.addEventListener('input', () => { tropa.ruido = +r.value; $('ruido-v').textContent = fmt(+r.value); });
  tropa.ruido = +r.value;
  marcarOrdem();
}
function marcarOrdem() { document.querySelectorAll('#ordens button').forEach(b => b.classList.toggle('on', +b.dataset.k === tropa.ordem)); }
function ordem(k) { tropa.ordenar(k, relogio()); marcarOrdem(); }

// Mede o custo de desenhar a tropa (100 soldados, em plena troca de terço) num canvas fora da tela.
function medir() {
  if (!campo) return;
  const t = criarTropa({ seed: 99 }), c = document.createElement('canvas');
  const x = tela(c, campo.w, campo.h), sp = (k, tom, gr) => variante(TERCOS[k].sprite, campo.sw, DPR, acab(TERCOS[k].peles[tom], gr));
  t.inicial(0); t.ruido = 1;
  const n = 600, t0 = performance.now();
  for (let i = 0; i < n; i++) {
    const a = i * (1000 / 60);
    if (i % 60 === 0) t.ordenar(((i / 60) | 0) % 3, a);
    t.atualizar(a);
    t.desenhar(x, campo.ox, campo.oy, campo.passo, a, sp, campo.esc, campo.passoX);
  }
  const ms = (performance.now() - t0) / n;
  $('bench').textContent = `desenho da tropa: ${fmt(ms, 2)} ms por quadro (média de ${n} quadros com trocas de terço e ruído máximo; orçamento de 16,7 ms para 60 quadros/s). Sem filtros de canvas; sprites pré-convertidos.`;
  console.log('[catalogo] bench tropa ms/quadro', ms);
}

// ---------------------------------------------------------------- Prancha VIII: folheto
let varal = null, folheto = null;
async function montarFolheto() {
  const cab = 150, cw = Math.min(innerWidth * 0.9, 1200), ch = Math.max(360, innerHeight - 40 - cab - 60);
  const campoW = Math.min(refW() * 0.4, innerWidth * 0.6);
  let fw = Math.min(0.7 * campoW, (ch - 70) / 1.12);
  const xw = fw * 0.85;
  const xilo = await preparar('xilo-emboscada', xw, DPR);
  folheto = criarFolheto({ titulo: 'EMBOSCADA!', subtitulo: 'Boqueirão dos Guararapes, 1648', xilo, largura: Math.round(fw), dpr: DPR });
  varal = { ctx: tela($('varal'), cw, ch), w: cw, h: ch, y: 34 };
  folheto.entrar(varal.y);
}
function desenharFolheto() {
  if (!varal || !folheto) return;
  const { ctx: x, w, h, y } = varal;
  x.fillStyle = C.sombra; x.fillRect(0, 0, w, h);
  folheto.desenhar(x, { px: w / 2, y, x0: 0, x1: w });
}

// ---------------------------------------------------------------- relógio e laço
let inicio = performance.now(), ultimo = 0, trocaFeita = false;
const relogio = () => (CONGELADO ? T_FIXO : performance.now() - inicio);

function iniciarTropa() {
  tropa = criarTropa({ seed: SEED });
  tropa.inicial(TROCA ? +TROCA[1] : 0);
  trocaFeita = !TROCA;
}
function avancar(agora) {
  if (!trocaFeita && agora >= +TROCA[3]) { tropa.ordenar(+TROCA[2], +TROCA[3]); trocaFeita = true; marcarOrdem(); }
  tropa.atualizar(agora);
}

function quadroDeTudo(agora) {
  desenharTropaEm(campo, agora, 1);
  desenharTropaEm(zoom, agora, 2);
  desenharFolheto();
  desenharPlacar(agora);
  if (QUADRO) $('quadro-tempo').textContent = `${Math.round(agora)} ms`;
}

function laco() {
  const agora = relogio();
  avancar(agora);
  if (folheto) folheto.passo(Math.min(0.05, (agora - ultimo) / 1000));
  ultimo = agora;
  quadroDeTudo(agora);
  requestAnimationFrame(laco);
}

// Relógio congelado: simula, em passos fixos, tudo o que aconteceu de 0 até T.
function congelar() {
  const dt = 1000 / 60;
  for (let a = 0; a < T_FIXO; a += dt) { avancar(a); if (folheto) folheto.passo(dt / 1000); }
  avancar(T_FIXO);
  quadroDeTudo(T_FIXO);
  document.body.dataset.pronto = '1';
}

// ---------------------------------------------------------------- montagem
async function montarTudo() {
  if (QUADRO) { await montarTropa(); return; }
  montarPaleta();
  montarFontes();
  await Promise.all([montarTercos(), montarInimigos(), montarRetratos()]);
  await montarReal();
  await montarSilhueta();
  await montarCenarios();
  await montarTropa();
  await montarFolheto();
}

async function main() {
  await Promise.all([
    document.fonts.load(`400 40px ${FELL}`), document.fonts.load(`italic 400 40px ${FELL}`),
    document.fonts.load(`400 16px ${GARA}`), document.fonts.load(`italic 400 16px ${GARA}`)
  ]);
  await carregarSprites(SPRITES);

  if (QUADRO) {
    document.body.classList.add('quadro');
    const q = el('div', null, '<canvas id="quadro-canvas"></canvas><div class="tempo" id="quadro-tempo"></div>');
    q.id = 'quadro'; document.body.appendChild(q);
  }
  const alvo = Q.get('prancha');
  if (alvo && $(alvo)) { document.body.classList.add('so-uma'); $(alvo).classList.add('alvo'); }

  const res = $('res'); res.value = RES;
  res.addEventListener('change', async () => { RES = res.value; await montarTropa(); await montarFolheto(); medir(); });

  iniciarTropa();
  await montarTudo();
  if (!QUADRO) { montarControles(); medir(); }

  addEventListener('keydown', e => {
    const k = { a: 0, s: 1, d: 2, 1: 0, 2: 1, 3: 2, j: 0, k: 1, l: 2 }[e.key.toLowerCase()];
    if (k !== undefined && !CONGELADO) ordem(k);
  });
  $('f-soltar')?.addEventListener('click', () => folheto && folheto.entrar(varal.y));
  $('f-cima')?.addEventListener('click', () => folheto && folheto.sair('cima'));
  $('f-lado')?.addEventListener('click', () => folheto && folheto.sair('lado'));

  let espera = null;
  addEventListener('resize', () => {
    clearTimeout(espera);
    espera = setTimeout(async () => {
      if (CONGELADO) { iniciarTropa(); await montarTudo(); congelar(); return; }
      await montarTudo(); if (!QUADRO) medir();
    }, 250);
  });

  if (CONGELADO) congelar(); else { inicio = performance.now(); ultimo = 0; requestAnimationFrame(laco); }
  document.body.dataset.pronto = '1';
}

main().catch(err => { console.error(err); document.body.insertAdjacentHTML('afterbegin', `<pre style="color:${C.urucum}">${err.stack || err}</pre>`); });
