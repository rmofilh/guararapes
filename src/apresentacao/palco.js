// Desenho da apresentação: os folhetos pendurados no palco (coluna da esquerda e alto do campo),
// a troca animada entre eles, os carimbos de navegação, as ligações de um soldado (folheto 6) e o
// resultado da comparação de partidas (folheto 12). Só desenho: nada aqui é lido pelas regras.
// Cada folha é o componente da etapa 4 (art/folheto.js), pronta numa imagem; o algoritmo com o
// passo destacado tem uma imagem por estado, todas preparadas quando a folha abre.

import { criarFolheto, FELL, GARAMOND } from '../art/folheto.js';
import { carregarSprites, preparar, medidaSvg } from '../art/sprites.js';
import { C } from '../art/paleta.js';
import { makeCanvas } from '../render/ctx.js';
import { relogioTelas, montagensDaApresentacao, SPRITES_FOLHETOS } from '../render/folhetos.js';
import { registrarBloco } from '../render/hud.js';
import { TERCOS, INIMIGOS } from '../art/paleta.js';
import { N, SIDE } from '../net/formations.js';
import { FOLHETOS, FORMULAS } from './folhetos.js';
import { corpo, formulas, tabela, algoritmo, pilha, quebrarEquilibrado } from './conteudo.js';

// Tamanhos (px CSS) na escala u do layout (1 em 1366×768), com os pisos pedidos: texto ≥ 18,
// algoritmo e tabela ≥ 15. Nunca se encolhe abaixo do piso: o que não couber vira outra página.
export const PISO = { texto: 18, alg: 15, tab: 15 };
export function tamanhos(u, f = 1) {
  return {
    titulo: Math.max(26, Math.round(34 * u * f)),
    capa: Math.max(40, Math.round(64 * u * f)),   // o "Guararapes" da capa
    texto: Math.max(PISO.texto, Math.round(22 * u * f)),
    alg: Math.max(PISO.alg, Math.round(17 * u * f)),
    tab: Math.max(PISO.tab, Math.round(17 * u * f)),
    em: Math.max(22, Math.round(27 * u * f))   // 1 em das fórmulas
  };
}

// O que está na tela agora (o renderer avisa a cada quadro): o estado da apresentação, ou null.
// A navegação e a faixa do campo leem daqui (na partida dos folhetos 11 e 12, o estado desenhado
// é o da partida do bot, e não o da apresentação).
export const vista = { a: null, fim: false };

// ---------------------------------------------------------------- arte (por tamanho de tela)
const prontas = new Map();   // `${W}x${H}|${DPR}` → { formulas, xilo: { capa, lideres } }
const preparando = new Map();
const chaveArte = L => `${L.W}x${L.H}|${L.DPR}`;
let svgsCarregados = false;
const larguraCapa = L => Math.round(560 * L.u);
const retratoDosLideres = L => Math.round(Math.min(140, Math.max(100, 122 * L.u)));

// Fórmulas e xilogravuras no tamanho final (uma vez por tamanho de tela).
export function prepararApresentacao(L) {
  const k = chaveArte(L);
  if (prontas.has(k)) return Promise.resolve(prontas.get(k));
  if (preparando.has(k)) return preparando.get(k);
  const p = (async () => {
    if (!svgsCarregados) {
      await carregarSprites([...FORMULAS, ...SPRITES_FOLHETOS, ...TERCOS.map(t => t.sprite), ...INIMIGOS.map(i => i.sprite)]);
      svgsCarregados = true;
    }
    const em = tamanhos(L.u).em, out = {};
    for (const nome of FORMULAS) {
      const m = medidaSvg(nome), w = m.w / 100 * em;
      out[nome] = { img: await preparar(nome, w, L.DPR), w, h: m.h / 100 * em, base: m.base / 100 * em };
    }
    const xilo = await montagensDaApresentacao(larguraCapa(L), retratoDosLideres(L), L.DPR);
    const r = { formulas: out, em, xilo };
    prontas.set(k, r); preparando.delete(k);
    return r;
  })();
  preparando.set(k, p);
  return p;
}
export const apresentacaoPronta = L => prontas.has(chaveArte(L));

// ---------------------------------------------------------------- geometria
// Varal do palco: logo abaixo da faixa do campo, da borda esquerda da janela até a borda direita do
// campo. As folhas estreitas ficam no meio da coluna da esquerda; as largas, no meio do palco largo.
export function varalDoPalco(L) {
  return { y: Math.round(L.palco.topo + 14 * L.s), x0: 0, x1: L.field.x + L.field.w };
}
const area = (L, f, alt) => alt ? { x: L.field.x, w: L.field.w, fundo: L.palco.larga.fundo }
  : f.largura === 'larga' ? L.palco.larga : L.palco.estreita;

// Centro de um soldado (neurônio i) na tela, à altura da cintura (para as ligações do folheto 6).
export function centroDoSoldado(L, i) {
  const T = L.troop, r = (i / SIDE) | 0, c = i % SIDE;
  return [T.x + c * T.pitchX + T.cell / 2, T.y + (r + 1) * T.pitch - 0.06 * T.pitch - 0.7 * T.cell];
}
// Neurônio sob o ponto (px CSS), ou -1.
export function soldadoSob(L, x, y) {
  let melhor = -1, d0 = (0.6 * L.troop.pitch) ** 2;
  for (let i = 0; i < N; i++) {
    const [cx, cy] = centroDoSoldado(L, i), d = (cx - x) ** 2 + (cy - y) ** 2;
    if (d < d0) { d0 = d; melhor = i; }
  }
  return melhor;
}

// ---------------------------------------------------------------- folhas
const medir = () => makeCanvas(1, 1).getContext('2d');

// Spec da folha do folheto f, página p (alt: a alternativa "só no campo", da fase 1).
export function specSlide(f, L, pr, alt = false, fator = 1, p = 0) {
  const T = tamanhos(L.u, fator), A = area(L, f, alt), larga = f.largura === 'larga' || alt;
  const W = Math.round(A.w * (larga ? 0.97 : 0.9));
  const m = Math.round(Math.max(16, 22 * L.u)), wc = W - 2 * m, x = medir();
  const blocos = [];
  if (f.corpo) blocos.push(corpo(x, f.corpo, T.texto, wc));
  if (f.formulas && pr) blocos.push(formulas(f.formulas.map(n => pr.formulas[n]), T.em * 1.4, wc));
  if (f.tabela) blocos.push(tabela(x, f.tabela, T.tab, wc));
  if (f.depois) blocos.push(corpo(x, f.depois, T.texto, wc));
  if (f.algoritmo) {
    const [de, ate] = f.algoritmo.paginas ? f.algoritmo.paginas[p] : [0, f.algoritmo.linhas.length];
    blocos.push(algoritmo(x, { ...f.algoritmo, de, ate }, T.alg, wc));
  }
  const capa = f.xilo === 'capa';
  return {
    largura: W, titulo: f.tituloNaFolha || f.titulo, tamTitulo: capa ? T.capa : T.titulo, tamSub: T.texto, margem: m,
    alca: Math.round(Math.max(14, 20 * L.u)), presas: larga ? 2 : 1,
    xilo: f.xilo && pr ? pr.xilo[f.xilo] : null, xiloAlt: f.xilo && pr ? Math.round(pr.xilo[f.xilo].cssH) : 0,
    conteudo: blocos.length ? pilha(blocos, Math.round(T.texto * 0.8)) : null,
    opcoes: f.opcoes, tamOpcao: Math.round(T.titulo * 0.9),
    seed: 30 + f.n, dpr: L.DPR, tamanhos: T
  };
}

const folhas = new Map();
// A folha pronta do folheto i, página p (cache por tamanho de tela e variante). Devolve também se
// ela coube no palco (altura) e o tamanho usado.
export function folhaDoSlide(L, i, alt = false, p = 0) {
  const pr = prontas.get(chaveArte(L));
  const k = `${i}|${p}|${alt ? 'alt' : ''}|${chaveArte(L)}|${pr ? 1 : 0}`;
  if (folhas.has(k)) return folhas.get(k);
  const f = FOLHETOS[i], A = area(L, f, alt), v = varalDoPalco(L);
  const livre = A.fundo - v.y;
  let spec = specSlide(f, L, pr, alt, 1, p), folha = criarFolheto(spec);
  const cabe = () => folha.alca + folha.altura + 10 <= livre;
  // se não couber, encolhe até os pisos (nunca abaixo deles)
  for (let fator = 0.95; !cabe() && fator >= 0.6; fator -= 0.05) {
    const s2 = specSlide(f, L, pr, alt, fator, p);
    if (['texto', 'alg', 'titulo'].every(t => s2.tamanhos[t] === spec.tamanhos[t])) continue;
    spec = s2; folha = criarFolheto(spec);
  }
  const r = { f: folha, spec, cabe: cabe(), livre, area: A };
  if (f.algoritmo) for (const e of Object.keys(f.algoritmo.grupos)) folha.prepararEstado(e);
  folhas.set(k, r);
  return r;
}

// ---------------------------------------------------------------- troca entre folhetos
const SAI = 0.42;
let aberta = null, saindo = null, geo = null;
// Só para as capturas da fase 1: a alternativa do folheto 8 com a folha só no campo.
export const opcoesPalco = { alt: false };
const agora = () => relogioTelas.t;
export function reiniciarPalco() { aberta = null; saindo = null; geo = null; }

function atualizar(a) {
  const id = `${a.i}|${a.pagina}`;
  if (!aberta || aberta.id !== id) {
    // → puxa a folha velha para a esquerda e a nova desce; ← o contrário
    const sentido = a.dir < 0 ? 1 : -1;
    if (aberta) saindo = { ...aberta, saiuEm: agora(), sentido };
    aberta = { id, i: a.i, p: a.pagina, desde: agora(), sentido: -sentido };
  }
}

// Desenha o palco na camada das telas. a: o estado da apresentação; net: a rede mostrada.
export function desenharPalco(X, L, a, net, DPR, alt = opcoesPalco.alt) {
  if (!a) return false;
  atualizar(a);
  X.setTransform(DPR, 0, 0, DPR, 0, 0);
  const v = varalDoPalco(L), t = agora();
  if (FOLHETOS[a.i].demo?.tipo === 'ligacoes' && a.ligacao >= 0) ligacoes(X, L, net, a.ligacao);
  const pendurar = (r, e, extra) => {
    const A = r.area, px = A.x + A.w / 2;
    let ps;
    X.save(); X.beginPath(); X.rect(0, 0, L.field.x + L.field.w, L.H); X.clip();
    ps = r.f.desenhar(X, { px, y: v.y, x0: v.x0, x1: v.x1, e, acima: v.y, impulso: r.f.impulsoQueCabe(A.w / 2 - 2, 0.35), ...extra });
    X.restore();
    return { f: r.f, px, y: v.y, ps };
  };
  if (saindo && t - saindo.saiuEm < SAI + 0.05) {
    const r = folhaDoSlide(L, saindo.i, alt, saindo.p);
    pendurar(r, (saindo.saiuEm - saindo.desde) + (t - saindo.saiuEm), { saida: saindo.saiuEm - saindo.desde, modo: 'lado', sai: SAI, sentido: saindo.sentido, barbante: false });
  } else saindo = null;
  const r = folhaDoSlide(L, a.i, alt, a.pagina);
  const e = relogioTelas.fixo ?? (t - aberta.desde);
  geo = pendurar(r, e, { sentido: aberta.sentido, estado: a.destaque || '', sel: r.spec.opcoes ? 0 : -1 });
  if (a.comparacao && FOLHETOS[a.i].demo?.comparar) placaDaComparacao(X, L, r, a.comparacao);
  return true;
}

// Opção do folheto aberto sob o ponto (o "Jogar" do 14), ou -1.
export function opcaoDoPalcoSob(x, y) {
  if (!geo || !geo.ps.visivel) return -1;
  return geo.f.opcaoEm(x, y, geo);
}

// Folheto 6: as 99 ligações do soldado i, com a cor pelo sinal do peso (urucum positivo, anil
// negativo, como no mapa de W) e a espessura pelo tamanho.
function ligacoes(X, L, net, i) {
  const [x0, y0] = centroDoSoldado(L, i), w = net.W, n = net.N;
  let max = 0;
  for (let j = 0; j < n; j++) if (j !== i) max = Math.max(max, Math.abs(w[i * n + j]));
  X.save();
  X.lineCap = 'round';
  // contorno de papel por baixo (as linhas de urucum leem até na terra vermelha), depois a cor
  for (const passada of [0, 1]) for (let j = 0; j < n; j++) {
    if (j === i) continue;
    const q = w[i * n + j], f = max ? Math.abs(q) / max : 0;
    if (f < 0.02) continue;
    const [x1, y1] = centroDoSoldado(L, j), lw = Math.max(1, 3 * f * L.s);
    X.strokeStyle = passada ? (q > 0 ? C.urucum : C.anil) : C.papel;
    X.globalAlpha = passada ? 0.9 : 0.8;
    X.lineWidth = passada ? lw : lw + 2.5;
    X.beginPath(); X.moveTo(x0, y0); X.lineTo(x1, y1); X.stroke();
  }
  // o soldado escolhido: losango de tinta com miolo de papel
  X.globalAlpha = 1;
  const r = Math.max(6, 0.45 * L.troop.cell);
  X.beginPath(); X.moveTo(x0, y0 - r); X.lineTo(x0 + r, y0); X.lineTo(x0, y0 + r); X.lineTo(x0 - r, y0); X.closePath();
  X.fillStyle = C.papel; X.fill(); X.lineWidth = 2; X.strokeStyle = C.tinta; X.stroke();
  X.restore();
}

// Folheto 12: a comparação de partidas, numa placa embaixo da folha (coluna da esquerda), com a
// frase do roteiro quando termina.
function placaDaComparacao(X, L, r, c) {
  const v = varalDoPalco(L), topo = v.y + r.f.alca + r.f.altura + 14 * L.u, fundo = L.nav.y - L.g;
  const x0 = L.palco.estreita.x, w = L.palco.estreita.w, h = fundo - topo;
  const tam = Math.max(18, Math.round(20 * L.u));
  if (h < tam * 3.2) return;
  const pct = q => `${Math.round(q * 100)}%`;
  const texto = c.sem != null && c.com != null
    ? `Sem o LVQ, esse bot vence ${pct(c.sem)} das partidas; com o LVQ, ${pct(c.com)}.`
    : `simulando as partidas do bot… ${c.feitas} de ${c.total}`;
  X.save();
  X.font = `400 ${tam}px ${GARAMOND}`;
  const linhas = quebrarEquilibrado(X, texto, w - 2 * tam);
  const hh = Math.min(h, linhas.length * tam * 1.35 + tam * 1.4);
  const y0 = topo;
  X.fillStyle = C.papel; X.fillRect(x0, y0, w, hh);
  X.strokeStyle = C.tinta; X.lineWidth = 2; X.strokeRect(x0 + 1, y0 + 1, w - 2, hh - 2);
  X.lineWidth = 0.8; X.strokeRect(x0 + 5, y0 + 5, w - 10, hh - 10);
  X.fillStyle = C.tinta; X.textAlign = 'center';
  if (c.sem == null || c.com == null) X.font = `italic 400 ${tam}px ${GARAMOND}`;
  linhas.forEach((l, k) => X.fillText(l, x0 + w / 2, y0 + tam * 0.7 + tam + k * tam * 1.35));
  X.restore();
}

// ---------------------------------------------------------------- navegação (carimbos clicáveis)
// Embaixo da coluna da esquerda: ← · Espaço · → · Esc, cada um com a tecla e o que faz.
export const BOTOES = [
  { acao: 'anterior', tecla: '←', rotulo: 'anterior' },
  { acao: 'demonstrar', tecla: 'Espaço', rotulo: 'demonstração' },
  { acao: 'proximo', tecla: '→', rotulo: 'próximo' },
  { acao: 'sair', tecla: 'Esc', rotulo: 'menu' }
];
export function botoesDaNav(L) {
  const n = L.nav, gap = Math.round(6 * L.u), w = (n.w - gap * (BOTOES.length - 1)) / BOTOES.length;
  return BOTOES.map((b, i) => ({ ...b, x: n.x + i * (w + gap), y: n.y, w, h: n.h }));
}
export const botaoSob = (L, x, y) => (L.nav ? botoesDaNav(L).find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) : null) || null;

// Quais botões funcionam agora (os outros ficam apagados). Do 14 não se passa adiante: o 15 é a
// tela final da partida que ele abre.
const ULTIMO = FOLHETOS.findIndex(f => f.fim) - 1;
export function ativos(a) {
  const f = FOLHETOS[a.i], pags = f.paginas || 1;
  return { anterior: a.i > 0 || a.pagina > 0, proximo: a.pagina < pags - 1 || a.i < ULTIMO, demonstrar: !!f.demo, sair: true };
}
export const entradaDaNav = () => { const a = vista.a; return a ? Object.values(ativos(a)).map(Number) : []; };

// Carimbos entalhados (como os das notas), em tinta sobre o fundo; o apagado fica a 35%.
export function desenharNav(X, b, L) {
  const a = vista.a;
  X.fillStyle = C.sombra; X.fillRect(b.x, b.y, b.w, b.h);
  if (!a) return;
  const on = ativos(a), u = L.u;
  const tT = Math.max(18, Math.round(22 * u)), tR = Math.max(15, Math.round(15 * u));
  for (const bt of botoesDaNav(L)) {
    X.globalAlpha = on[bt.acao] ? 1 : 0.35;
    const x0 = bt.x + 2, y0 = bt.y + 2, w = bt.w - 4, h = bt.h - 4;
    X.fillStyle = C.papel; X.fillRect(x0, y0, w, h);
    X.strokeStyle = C.tinta; X.lineWidth = 2; X.strokeRect(x0 + 1, y0 + 1, w - 2, h - 2);
    X.lineWidth = 0.8; X.strokeRect(x0 + 4, y0 + 4, w - 8, h - 8);
    X.textAlign = 'center'; X.fillStyle = bt.acao === 'demonstrar' && on.demonstrar ? C.urucum : C.tinta;
    X.font = `400 ${bt.tecla.length > 1 ? Math.round(tT * 0.85) : tT}px ${FELL}`;
    X.fillText(bt.tecla, x0 + w / 2, y0 + h * 0.47);
    X.fillStyle = C.tinta; X.font = `italic 400 ${tR}px ${GARAMOND}`;
    X.fillText(bt.rotulo, x0 + w / 2, y0 + h * 0.8);
  }
  X.globalAlpha = 1;
}

// O indicador da faixa do campo: "folheto 8 de 15" (e a página, quando há mais de uma).
export function indicador(a) {
  const f = FOLHETOS[a.i], pags = f.paginas || 1;
  return `folheto ${a.i + 1} de ${a.total}` + (pags > 1 ? ` · página ${a.pagina + 1} de ${pags}` : '');
}

// O bloco da navegação entra na camada dos painéis (só redesenhado quando um botão acende ou apaga).
registrarBloco('nav', desenharNav, entradaDaNav);
