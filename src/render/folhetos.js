// Folhetos de cordel em todas as mensagens (skill arte-guararapes, seção 8): menu inicial, largada
// "EMBOSCADA!", avisos de trecho e de evento durante a partida, pausa, vitória, as duas derrotas e
// a janela pequena demais. Uma peça só (art/folheto.js), com a folha pronta numa imagem: por quadro,
// só posição e rotação. Só desenho: nada aqui é lido pelas regras.
//
// Durante a partida (correção C1), os avisos são pequenos (60% do tamanho da etapa 4) e ficam num
// varal rente ao topo do campo, logo abaixo da barra de progresso. Descem a partir do barbante (nada
// aparece acima dele), duram 1,6 s e entram em fila, com o evento tendo prioridade. Com uma ameaça
// desenhada por baixo, ficam translúcidos (30%) até ela sair. São função do tempo de jogo (a pausa
// congela).
// As telas (menu, pausa, finais) andam no relógio das telas, em tempo real (pausa incluída).

import { C, TERCOS, INIMIGOS, PELES, RETRATOS, TOM_RETRATO } from '../art/paleta.js';
import { preparar, fabricar, pintar, ACABADO } from '../art/sprites.js';
import { criarFolheto, alturaDaFolha, FELL, GARAMOND } from '../art/folheto.js';
import { makeRng } from '../engine/random.js';
import { SEGMENTS } from '../game/route.js';
import { EVENTS } from '../game/events.js';
import { LOSS } from '../game/battle.js';
import { DUR, INTRO_TIME } from '../config.js';
import { LEADERS } from '../net/formations.js';
import { MIN_W, MIN_H, ameacaX, ameacaY } from './layout.js';
import { isVisible } from '../game/spawner.js';
import { musica } from '../engine/musica.js';
import { makeCanvas } from './ctx.js';

export const XILOS = ['xilo-emboscada', 'xilo-morro', 'xilo-cana', 'xilo-copa', 'xilo-mangue', 'xilo-casario',
  'xilo-tambor', 'xilo-pagina-apagada', 'xilo-fundo'];
export const SPRITES_FOLHETOS = [...XILOS, ...RETRATOS.map(r => r.sprite)];

// Avisos da partida: duração total (entra, balança, sai) e intervalo mínimo entre dois.
export const AVISO = { dur: 1.6, entra: 0.3, sai: 0.3, folga: 0.1 };
const TRANSLUCIDO = 0.3;   // opacidade do aviso com uma ameaça por baixo
const XILO_TRECHO = { boqueirao: 'xilo-morro', campo: 'xilo-cana', mata1: 'xilo-copa', mangue: 'xilo-mangue', mata2: 'xilo-copa', recife: 'xilo-casario' };

// ---------------------------------------------------------------- geometria
const larguraAviso = L => Math.round(0.6 * 0.5 * L.field.w);
// Varal da partida: rente ao topo do campo; o pregador fica inteiro abaixo da barra de progresso.
export function varalDaPartida(L) {
  const W = larguraAviso(L), ph = Math.max(12, W * 0.05);
  return { W, y: Math.ceil(L.strip.h + 0.55 * ph + 2 * L.s), x0: L.field.x, x1: L.field.x + L.field.w, px: L.field.x + L.field.w / 2 };
}
// Varal das telas grandes: logo abaixo da faixa da rota, atravessando o campo.
function varalDasTelas(L) {
  return { y: Math.round(L.strip.h + 14 * L.s), x0: L.field.x, x1: L.field.x + L.field.w, px: L.field.x + L.field.w / 2 };
}

// ---------------------------------------------------------------- agenda dos avisos (pura)
const cacheAvisos = new WeakMap();
export function avisos(agenda = []) {
  if (cacheAvisos.has(agenda)) return cacheAvisos.get(agenda);
  // O evento tem prioridade (é ele que muda o jogo): entra na hora. Cada trecho ocupa o primeiro
  // intervalo livre a partir do seu início; se encostar num evento, vai para depois dele.
  const ocupados = agenda.map(e => ({ tipo: 'evento', kind: e.kind, t: e.start, inicio: e.start, fim: e.start + AVISO.dur }))
    .sort((a, b) => a.inicio - b.inicio);
  for (const [i, s] of SEGMENTS.entries()) {
    let inicio = s.from;
    for (;;) {
      const bate = ocupados.find(o => inicio < o.fim + AVISO.folga && inicio + AVISO.dur + AVISO.folga > o.inicio);
      if (!bate) break;
      inicio = bate.fim + AVISO.folga;
    }
    ocupados.push({ tipo: 'trecho', id: s.id, i, t: s.from, inicio, fim: inicio + AVISO.dur });
  }
  const lista = ocupados.sort((a, b) => a.inicio - b.inicio);
  lista.forEach((a, k) => { a.k = k; });
  cacheAvisos.set(agenda, lista);
  return lista;
}
export const avisoEm = (agenda, t) => avisos(agenda).find(a => t >= a.inicio && t < a.fim) || null;

// ---------------------------------------------------------------- arte (preparada uma vez por tamanho)
const prontas = new Map();   // chave do tamanho → { xilo: {nome: img}, comp: {nome: img} }
const chaveArte = L => `${L.field.w}|${L.DPR}`;

export async function prepararFolhetos(L) {
  const k = chaveArte(L);
  if (prontas.has(k)) return prontas.get(k);
  const DPR = L.DPR, wG = Math.round(0.85 * 0.92 * L.field.w), wP = Math.round(0.85 * larguraAviso(L));
  const xilo = {};
  for (const n of ['xilo-emboscada', 'xilo-tambor', 'xilo-pagina-apagada']) xilo[n] = await preparar(n, wG, DPR);
  for (const n of ['xilo-morro', 'xilo-cana', 'xilo-copa', 'xilo-mangue', 'xilo-casario']) xilo[n] = await preparar(n, wP, DPR);
  xilo.schkoppe = await preparar('retrato-schkoppe', wP * 0.4, DPR, { tom: TOM_RETRATO['retrato-schkoppe'] });
  // sprites das montagens
  const fundoG = await preparar('xilo-fundo', wG, DPR), fundoP = await preparar('xilo-fundo', wP, DPR);
  const sold = w => Promise.all(TERCOS.map(t => Promise.all(t.peles.map(tom => preparar(t.sprite, w, DPR, { ...ACABADO, tom })))));
  const soldCapa = await sold(wG * 0.075), soldFalsa = await sold(wG * 0.085);
  const iniCapa = await Promise.all(INIMIGOS.map(i => preparar(i.sprite, wG * (i.id === 'artilharia' ? 0.12 : 0.08), DPR, { ...ACABADO, tom: PELES.wic[1] })));
  const retratos = await Promise.all(RETRATOS.slice(0, 3).map(r => preparar(r.sprite, wG / 3.3, DPR, { tom: TOM_RETRATO[r.sprite] })));
  const fug = await Promise.all([1, 2].map(q => preparar('fugitivo-' + q, wP * 0.16, DPR, { ...ACABADO, tom: PELES.wic[2] })));
  const sol = await preparar('sol', wP * 0.34, DPR, { textura: true });
  const fumaca = await preparar('fumaca', wP * 0.5, DPR, { textura: true });
  const comp = {
    capa: montarCapa(fundoG, soldCapa, iniCapa, wG, DPR),
    falsa: montarFalsa(fundoG, soldFalsa, wG, DPR),
    lideres: montarLideres(retratos, wG, DPR),
    sol: montarSobreFundo('sol', fundoP, wP, DPR, (x, w, h) => pintar(x, sol, w * 0.33, h * 0.06, w * 0.34)),
    fumaca: montarSobreFundo('fumaca', fundoP, wP, DPR, (x, w, h) => {
      pintar(x, fumaca, w * 0.04, h * 0.18, w * 0.5); pintar(x, fumaca, w * 0.42, h * 0.08, w * 0.56); pintar(x, fumaca, w * 0.26, h * 0.42, w * 0.46);
    }),
    fugitivos: montarSobreFundo('fugitivos', fundoP, wP, DPR, (x, w, h) => {
      [[0.62, 0.86, 0], [0.38, 0.92, 1], [0.16, 0.82, 0]].forEach(([u, v, q]) => {
        const img = fug[q], fw = w * 0.16, fh = fw * img.h0 / img.w0;
        x.save(); x.translate(w * u, h * v); x.scale(-1, 1); pintar(x, img, -fw / 2, -fh, fw); x.restore();
      });
    })
  };
  const r = { xilo, comp };
  prontas.set(k, r);
  return r;
}

// Xilogravuras da apresentação (folhetos 1 e 3), no tamanho da folha do slide: a capa do menu com
// largura wCapa e os três líderes com retratos de largura rw (100 a 140 px nos folhetos).
export async function montagensDaApresentacao(wCapa, rw, DPR) {
  const fundo = await preparar('xilo-fundo', wCapa, DPR);
  const sold = await Promise.all(TERCOS.map(t => Promise.all(t.peles.map(tom => preparar(t.sprite, wCapa * 0.075, DPR, { ...ACABADO, tom })))));
  const ini = await Promise.all(INIMIGOS.map(i => preparar(i.sprite, wCapa * (i.id === 'artilharia' ? 0.12 : 0.08), DPR, { ...ACABADO, tom: PELES.wic[1] })));
  const retratos = await Promise.all(RETRATOS.slice(0, 3).map(r => preparar(r.sprite, rw, DPR, { tom: TOM_RETRATO[r.sprite] })));
  return { capa: montarCapa(fundo, sold, ini, wCapa, DPR), lideres: montarLideres(retratos, rw * 3.32, DPR) };
}

// Moldura dupla das xilogravuras (a mesma dos SVGs, na escala w/200).
function moldura(x, w, h) {
  const k = w / 200;
  x.strokeStyle = C.tinta;
  x.lineWidth = 3 * k; x.strokeRect(5 * k, 5 * k, w - 10 * k, h - 10 * k);
  x.lineWidth = 1 * k; x.strokeRect(1.5 * k, 1.5 * k, w - 3 * k, h - 3 * k);
}
function tela(nome, w, h, dpr, fn) {
  return fabricar(`xilo-montada|${nome}|${w}|${h}|${dpr}`, () => {
    const c = makeCanvas(Math.round(w * dpr), Math.round(h * dpr)), x = c.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    fn(x, w, h);
    c.cssW = w; c.cssH = h;
    return c;
  });
}

function montarSobreFundo(nome, fundo, w, dpr, fn) {
  const h = Math.round(w * 110 / 200);
  return tela(nome, w, h, dpr, (x) => {
    x.drawImage(fundo, 0, 0, w, h);
    x.save(); x.beginPath(); x.rect(5 * w / 200, 5 * w / 200, w - 10 * w / 200, h - 10 * w / 200); x.clip();
    fn(x, w, h);
    x.restore();
    moldura(x, w, h);
  });
}

// Capa do menu: a linha da WIC de frente, no alto da encosta, e os três terços de costas embaixo.
function montarCapa(fundo, sold, ini, w, dpr) {
  return montarSobreFundo('capa', fundo, w, dpr, (x, W, H) => {
    const r = makeRng(17);
    // a linha holandesa (granadeiro, mosqueteiro, artilharia), de frente, no alto
    const linha = [0, 1, 2, 1, 0, 1, 2, 1, 0];
    linha.forEach((t, i) => {
      const img = ini[t], iw = img.w0, ih = iw * img.h0 / img.w0;
      pintar(x, img, W * (0.08 + i * 0.105) - iw / 2, H * 0.46 - ih + (i % 2) * 2, iw);
    });
    // os três terços, de costas, em três blocos (Vidal, Henrique Dias, Camarão)
    for (let tc = 0; tc < 3; tc++) for (let k = 0; k < 7; k++) {
      const tons = sold[tc], img = tons[r.int(tons.length)], sw = img.w0, sh = sw * img.h0 / img.w0;
      const col = k % 4, row = (k / 4) | 0;
      const cx = W * (0.19 + tc * 0.31) + (col - 1.5) * sw * 0.95 + (row ? sw * 0.45 : 0);
      pintar(x, img, cx - sw / 2, H * (0.8 + row * 0.13) - sh, sw);
    }
  });
}

// Falsa memória: os três terços misturados, fora de formação, levemente girados (sem caricatura).
function montarFalsa(fundo, sold, w, dpr) {
  return montarSobreFundo('falsa', fundo, w, dpr, (x, W, H) => {
    const r = makeRng(23), pos = [];
    for (let i = 0; i < 26; i++) pos.push([0.06 + r.next() * 0.88, 0.5 + r.next() * 0.5, r.int(3), (r.next() - 0.5) * 0.7]);
    pos.sort((a, b) => a[1] - b[1]);
    for (const [u, v, tc, rot] of pos) {
      const tons = sold[tc], img = tons[r.int(tons.length)], sw = img.w0, sh = sw * img.h0 / img.w0;
      x.save(); x.translate(W * u, H * v); x.rotate(rot); if (r.next() < 0.4) x.scale(-1, 1);
      pintar(x, img, -sw / 2, -sh, sw); x.restore();
    }
  });
}

// Vitória: os três líderes juntos, numa moldura só.
function montarLideres(retratos, w, dpr) {
  const rw = retratos[0].w0, rh = rw * retratos[0].h0 / retratos[0].w0, gap = rw * 0.06;
  const W = Math.round(3 * rw + 2 * gap + rw * 0.2), H = Math.round(rh + rw * 0.2);
  return tela('lideres', W, H, dpr, x => {
    x.fillStyle = C.sombra; x.fillRect(0, 0, W, H);
    retratos.forEach((img, i) => pintar(x, img, rw * 0.1 + i * (rw + gap), rw * 0.1, rw));
    x.strokeStyle = C.tinta;
    x.lineWidth = 3; x.strokeRect(rw * 0.05, rw * 0.05, W - rw * 0.1, H - rw * 0.1);
    x.lineWidth = 1; x.strokeRect(1.5, 1.5, W - 3, H - 3);
  });
}

// ---------------------------------------------------------------- os folhetos
const folhetos = new Map();
function folheto(chave, spec) {
  if (!folhetos.has(chave)) folhetos.set(chave, criarFolheto(spec));
  return folhetos.get(chave);
}

// Largura do folheto grande que cabe na altura livre (a folha cresce com a largura).
function larguraGrande(L, specDe) {
  const v = varalDasTelas(L), livre = L.H - v.y - 14 * L.s;
  let W = Math.round(0.84 * L.field.w);   // folga dos lados para o balanço (nunca sai do campo)
  for (let k = 0; k < 4; k++) {
    const total = Math.round(W * 0.13) + alturaDaFolha(specDe(W));
    if (total <= livre) break;
    W = Math.floor(W * livre / total) - 1;
  }
  return W;
}

const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const tam = (W, f) => Math.max(13, Math.round(W * f));

function quebrarLinhas(x, texto, w, n) {
  const pal = texto.split(' '), out = [];
  let a = '';
  for (const p of pal) { const t = a ? a + ' ' + p : p; if (x.measureText(t).width <= w || !a) a = t; else { out.push(a); a = p; } }
  if (a) out.push(a);
  if (out.length > n) { out.length = n; out[n - 1] += '…'; }
  return out;
}

// Teclas A, S, D com os líderes (conteúdo do menu): a tecla como carimbo, o líder, a arma e o inimigo.
// Cada texto cabe na sua coluna (encolhe até 13 px).
function caber(x, texto, fonte, tam, max) {
  let t = tam;
  x.font = fonte(t);
  while (t > 13 && x.measureText(texto).width > max) { t -= 0.5; x.font = fonte(t); }
}
function conteudoTeclas(W) {
  const tk = tam(W, 0.075), t1 = tam(W, 0.037), t2 = tam(W, 0.033);
  return {
    altura: tk * 1.3 + t1 * 1.4 + t2 * 1.35 * 2,
    desenhar(x, x0, y, w) {
      const col = w / 3 * 0.94;
      LEADERS.forEach((l, i) => {
        const cx = x0 + w * (i + 0.5) / 3, b = tk * 1.15;
        x.fillStyle = C.sombra; x.fillRect(cx - b / 2, y, b, b);
        x.strokeStyle = C.tinta; x.lineWidth = 2; x.strokeRect(cx - b / 2, y, b, b);
        x.lineWidth = 0.8; x.strokeRect(cx - b / 2 + 3, y + 3, b - 6, b - 6);
        x.fillStyle = TERCOS[i].cor; x.font = `400 ${tk}px ${FELL}`; x.textAlign = 'center';
        x.fillText(TERCOS[i].tecla, cx, y + b * 0.78);
        x.fillStyle = C.tinta;
        let yy = y + b + t1 * 1.25;
        caber(x, l.leader, t => `italic 400 ${t}px ${FELL}`, t1, col); x.fillText(l.leader, cx, yy);
        for (const linha of [l.weapon.toLowerCase(), `× ${l.enemy}`]) {
          yy += t2 * 1.35;
          caber(x, linha, t => `400 ${t}px ${GARAMOND}`, t2, col); x.fillText(linha, cx, yy);
        }
      });
    }
  };
}

// Estatísticas das telas finais.
function conteudoFinal(W, g) {
  const tp = tam(W, 0.072), tl = tam(W, 0.037), tq = tam(W, 0.035);
  const frase = g.lesson ? g.lesson.replace(/^Schkoppe aprendeu:\s*/, '') : '';
  return {
    altura: tp * 1.2 + tl * 1.5 * 3 + tl * 0.9 + tl * 1.4 + tq * 1.4 * 2,
    desenhar(x, x0, y, w) {
      const cx = x0 + w / 2;
      x.textAlign = 'center'; x.fillStyle = C.tinta;
      y += tp;
      x.font = `400 ${tp}px ${FELL}`; x.fillText(`${g.score.toLocaleString('pt-BR')} pontos`, cx, y);
      x.font = `400 ${tl}px ${GARAMOND}`;
      for (const l of [`Resistiu ${mmss(Math.min(g.t, DUR))} de ${mmss(DUR)}`,
        `Perfeitos ${g.stats.p}  ·  Bons ${g.stats.b}  ·  Erros ${g.stats.e}`, `Maior combo ×${g.best}`]) {
        y += tl * 1.5; x.fillText(l, cx, y);
      }
      y += tl * 0.9;
      x.strokeStyle = C.tinta; x.lineWidth = 1; x.beginPath(); x.moveTo(cx - w * 0.2, y); x.lineTo(cx + w * 0.2, y); x.stroke();
      y += tl * 1.4;
      x.font = `italic 600 ${tl}px ${GARAMOND}`; x.fillText('A última lição de Schkoppe', cx, y);
      x.font = `italic 400 ${tq}px ${FELL}`;
      const linhas = frase ? quebrarLinhas(x, `“${frase[0].toUpperCase() + frase.slice(1)}”`, w * 0.92, 2) : ['Schkoppe não chegou a tirar lição.'];
      for (const l of linhas) { y += tq * 1.4; x.fillText(l, cx, y); }
    }
  };
}

function specGrande(id, W, pr, g) {
  const base = { largura: W, tamTitulo: tam(W, 0.15), tamSub: tam(W, 0.042), tamOpcao: tam(W, 0.056), dpr: 1 };
  if (id === 'menu') return { ...base, xilo: pr.comp.capa, titulo: 'Guararapes', subtitulo: '1648 · Pernambuco · uma rede de Hopfield',
    // sem o arquivo da música, nada de opção nem de tecla M (decisão do autor)
    conteudo: conteudoTeclas(W), opcoes: musica.disponivel ? ['Começar a batalha', 'Apresentação', musica.ligada ? 'Música: ligada' : 'Música: desligada'] : ['Começar a batalha', 'Apresentação'],
    rodape: musica.disponivel ? 'P pausa  ·  F tela cheia  ·  M música' : 'P pausa  ·  F tela cheia', seed: 5 };
  if (id === 'intro') return { ...base, xilo: pr.xilo['xilo-emboscada'], titulo: 'EMBOSCADA!', corTitulo: C.urucum,
    subtitulo: 'Boqueirão dos Guararapes · 1648', tamTitulo: tam(W, 0.17), seed: 7 };
  if (id === 'pausa') return { ...base, xilo: pr.xilo['xilo-tambor'], titulo: 'Pausa', subtitulo: 'a batalha está congelada',
    opcoes: ['Continuar', 'Reiniciar', 'Menu inicial'], rodape: 'P continua  ·  ↑ ↓ e Enter escolhem', seed: 9 };
  // telas finais
  const win = g.mode === 'win', perda = LOSS[g.loss];
  const xilo = win ? pr.comp.lideres : g.loss === 'memoria' ? pr.xilo['xilo-pagina-apagada'] : pr.comp.falsa;
  return { ...base, xilo, titulo: win ? 'Vitória' : perda ? perda.title : 'A tropa se desfez', corTitulo: win ? C.mata : C.urucum,
    subtitulo: win ? 'Você perseguiu os holandeses até Recife.' : perda ? perda.text : '',
    conteudo: conteudoFinal(W, g), opcoes: ['Jogar de novo', 'Menu inicial'], apagada: g.loss === 'memoria', seed: 11 };
}

function folhetoGrande(L, id, g) {
  const pr = prontas.get(chaveArte(L));
  if (!pr) return null;
  const fimKey = id === 'fim' ? `|${g.seed}|${g.mode}|${g.loss}|${g.score}|${g.t.toFixed(3)}` : '';
  const musKey = id === 'menu' ? `|${musica.disponivel}|${musica.ligada}` : '';
  const k = `${id}|${L.W}x${L.H}|${L.DPR}${musKey}${fimKey}`;
  if (folhetos.has(k)) return folhetos.get(k);
  if (id === 'fim') for (const kk of [...folhetos.keys()]) if (kk.startsWith('fim|')) folhetos.delete(kk);   // só a última
  const W = larguraGrande(L, w => specGrande(id, w, pr, g));
  return folheto(k, { ...specGrande(id, W, pr, g), dpr: L.DPR });
}

function folhetoAviso(L, a) {
  const pr = prontas.get(chaveArte(L));
  if (!pr) return null;
  const W = larguraAviso(L), k = `aviso|${a.tipo}|${a.id || a.kind}|${W}|${L.DPR}`;
  if (folhetos.has(k)) return folhetos.get(k);
  let spec;
  if (a.tipo === 'trecho') {
    const s = SEGMENTS[a.i];
    spec = { titulo: s.name, subtitulo: `Trecho ${a.i + 1} de ${SEGMENTS.length}`, xilo: pr.xilo[XILO_TRECHO[s.id]] };
  } else {
    const E = EVENTS[a.kind];
    const xilo = a.kind === 'sol' ? pr.comp.sol : a.kind === 'fumaca' ? pr.comp.fumaca : a.kind === 'mercenarios' ? pr.comp.fugitivos
      : a.kind === 'schkoppe' ? pr.xilo.schkoppe : pr.xilo['xilo-morro'];
    // só o ícone e o nome (decisão do autor): a descrição fica no painel do Schkoppe
    spec = { titulo: E.name, xilo, corTitulo: E.side === 'contra' ? C.urucum : C.mata };
  }
  return folheto(k, { ...spec, largura: W, xiloAlt: Math.round(0.25 * W), tamTitulo: tam(W, 0.11), tamSub: tam(W, 0.05), dpr: L.DPR, seed: 13 + a.k });
}

// ---------------------------------------------------------------- avisos durante a partida
// Desenha (na camada do campo) o aviso ativo; devolve a geometria (para os testes) ou null.
export function desenharAvisos(X, L, game) {
  if (game.mode !== 'play') return null;
  const a = avisoEm(game.agenda, game.t);
  if (!a) return null;
  const f = folhetoAviso(L, a);
  if (!f) return null;
  const v = varalDaPartida(L), e = game.t - a.inicio;
  const o = opcoesAviso(f, a, L);
  const alfa = alfaDoAviso(L, game, a, f, v, f.pose(e, o));
  const ps = f.desenhar(X, { px: v.px, y: v.y, x0: v.x0, x1: v.x1, e, ...o, alfa });
  return { f, v, ps, e, a, alfa };
}
export function opcoesAviso(f, a, L) {
  return { entra: AVISO.entra, saida: AVISO.dur - AVISO.sai, sai: AVISO.sai, modo: 'cima', queda: f.altura + f.alca + 8,
    recorte: true, impulso: L ? f.impulsoQueCabe(L.field.w / 2 - 2, 0.75) : 0.75, sentido: a.k % 2 ? -1 : 1 };
}

// Translucidez: alguma ameaça DESENHADA passa por baixo da folha? (as escondidas na mata não
// contam, para não denunciar o inimigo). O alfa vai a 30% e volta em ~0,15 s, no tempo de jogo.
const estadoAlfa = { k: -1, alfa: 1, t: 0 };
function ameacaSob(L, game, f, v, ps) {
  if (!ps.visivel || !game.threats) return false;
  const cs = f.cantos({ px: v.px, y: v.y, ps });
  const x0 = Math.min(...cs.map(c => c[0])), x1 = Math.max(...cs.map(c => c[0]));
  const y0 = v.y, y1 = Math.max(...cs.map(c => c[1]));
  for (const th of game.threats) {
    if (th.done || !isVisible(th, game.t)) continue;
    const w = th.type === 2 ? L.troop.artilleryW : L.troop.enemyW, x = ameacaX(L, th), y = ameacaY(L, th, game.t);
    if (x + w / 2 > x0 && x - w / 2 < x1 && y + 0.4 * w > y0 && y - 1.5 * w < y1) return true;
  }
  return false;
}
function alfaDoAviso(L, game, a, f, v, ps) {
  if (estadoAlfa.k !== a.k) { estadoAlfa.k = a.k; estadoAlfa.alfa = 1; estadoAlfa.t = game.t; }
  const dt = Math.max(0, Math.min(0.1, game.t - estadoAlfa.t)), alvo = ameacaSob(L, game, f, v, ps) ? TRANSLUCIDO : 1;
  estadoAlfa.t = game.t;
  const passo = dt * (1 - TRANSLUCIDO) / 0.15;
  estadoAlfa.alfa = alvo < estadoAlfa.alfa ? Math.max(alvo, estadoAlfa.alfa - passo) : Math.min(alvo, estadoAlfa.alfa + passo);
  return estadoAlfa.alfa;
}
export { folhetoAviso };

// ---------------------------------------------------------------- telas
// Relógio das telas (tempo real; nas capturas, fixado).
export const relogioTelas = { t: 0, fixo: null };
export const andarTelas = dt => { relogioTelas.t += dt; };
const agora = () => relogioTelas.t;

let aberta = null, saindo = null, geo = null;
const SAI_TELA = 0.42;

export function idDaTela(game) {
  if (game.paused) return 'pausa';
  if (game.mode === 'menu') return 'menu';
  if (game.mode === 'intro') return 'intro';
  if (game.mode === 'over' || game.mode === 'win') return 'fim';
  return null;
}
const selecao = (id, g) => id === 'pausa' ? g.pauseSel : id === 'menu' || id === 'fim' ? (g.menuSel || 0) : -1;

// Há algo a desenhar na camada das telas (inclusive uma tela saindo)?
export function precisaTela(game) {
  return idDaTela(game) !== null || (saindo && agora() - saindo.saiuEm < SAI_TELA + 0.05);
}

function atualizar(game) {
  const id = idDaTela(game);
  if (!aberta || aberta.id !== id) {
    if (aberta && aberta.id !== 'intro' && aberta.f) saindo = { ...aberta, saiuEm: agora(), modo: id === 'intro' || id === 'menu' ? 'lado' : 'cima' };
    aberta = id ? { id, desde: agora(), f: null, sentido: aberta && aberta.sentido ? -aberta.sentido : 1 } : null;
  }
}

// Desenha as telas (camada de cima, coordenadas reais). Devolve true se desenhou algo.
export function desenharTelas(X, L, game, DPR) {
  atualizar(game);
  X.setTransform(DPR, 0, 0, DPR, 0, 0);
  const v = varalDasTelas(L), t = agora();
  let algo = false;
  if (aberta && aberta.id !== 'intro') {   // véu chapado por trás dos menus
    const a = Math.min(1, (relogioTelas.fixo ?? (t - aberta.desde)) / 0.2);
    X.globalAlpha = 0.6 * a; X.fillStyle = C.sombra; X.fillRect(0, 0, L.W, L.H); X.globalAlpha = 1;
    algo = true;
  }
  // as folhas grandes ficam no campo central: o balanço cabe nele, e a saída para o lado some na borda
  const noCampo = fn => { X.save(); X.beginPath(); X.rect(L.field.x, 0, L.field.w, L.H); X.clip(); fn(); X.restore(); };
  if (saindo) {
    const e = (saindo.saiuEm - saindo.desde) + (t - saindo.saiuEm);
    if (t - saindo.saiuEm < SAI_TELA + 0.05 && saindo.f) {
      noCampo(() => saindo.f.desenhar(X, { px: v.px, y: v.y, x0: v.x0, x1: v.x1, e, saida: saindo.saiuEm - saindo.desde, modo: saindo.modo, sai: SAI_TELA,
        sel: saindo.sel, sentido: saindo.sentido, impulso: saindo.impulso, barbante: !aberta }));
      algo = true;
    } else saindo = null;
  }
  geo = null;
  if (aberta) {
    const f = aberta.f = folhetoGrande(L, aberta.id, game) || aberta.f;
    aberta.f = f;
    if (f) {
      const sel = aberta.sel = selecao(aberta.id, game);
      let e, o = { sentido: aberta.sentido, impulso: aberta.impulso = impulsoGrande(f, L) };
      if (aberta.id === 'intro') { e = game.introT; o = { ...o, entra: 0.45, saida: INTRO_TIME - 0.38, sai: 0.38 }; }
      else e = relogioTelas.fixo ?? (t - aberta.desde);
      let ps;
      noCampo(() => { ps = f.desenhar(X, { px: v.px, y: v.y, x0: v.x0, x1: v.x1, e, sel, acima: v.y, ...o }); });
      geo = { f, px: v.px, y: v.y, ps };
      algo = true;
    }
  }
  return algo;
}

// Impulso do balanço de uma folha grande: o maior que mantém a folha no campo (até 0,6).
export const impulsoGrande = (f, L) => f.impulsoQueCabe(L.field.w / 2 - 2);
export { varalDasTelas, folhetoGrande };

// Opção do menu aberto sob o ponto (px CSS), ou -1.
export function opcaoSob(x, y) {
  if (!geo || !geo.ps.visivel) return -1;
  return geo.f.opcaoEm(x, y, geo);
}

// Janela pequena demais: folheto médio no centro da janela (camada de baixo).
export function desenharPequena(X, L, DPR) {
  X.setTransform(DPR, 0, 0, DPR, 0, 0);
  X.fillStyle = C.sombra; X.fillRect(0, 0, L.W, L.H);
  const W = Math.round(Math.min(440, L.W * 0.62));
  const f = folheto(`pequena|${W}|${L.W}x${L.H}|${DPR}`, { largura: W, titulo: 'Janela pequena demais', tamTitulo: tam(W, 0.085),
    subtitulo: `Aumente a janela para pelo menos ${MIN_W} × ${MIN_H} ou aperte F para tela cheia.`, tamSub: tam(W, 0.04),
    rodape: `agora: ${L.W} × ${L.H}`, dpr: DPR, seed: 19 });
  const y = Math.round(L.H * 0.12), px = L.W / 2;
  const e = relogioTelas.fixo ?? (agora() - (desenharPequena.desde ??= agora()));
  f.desenhar(X, { px, y, x0: 0, x1: L.W, e, acima: y, impulso: 0.6 });
}

// Para os testes e as capturas.
export function reiniciarTelas() { aberta = null; saindo = null; geo = null; estadoAlfa.k = -1; }
export const folhetosEmCache = () => folhetos.size;
