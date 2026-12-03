// Arte do jogo pronta para desenhar: todos os sprites convertidos UMA vez para o tamanho atual
// (escala da tropa + densidade da tela). O laço de desenho só pede o pacote pronto (síncrono).
// Se o tamanho muda (janela, tela cheia), o pacote novo é preparado em segundo plano e,
// enquanto isso, o anterior é desenhado redimensionado. Voltar a um tamanho já usado não converte nada.

import { TERCOS, INIMIGOS, PELES, GRISALHO, C, RETRATOS, TOM_RETRATO } from '../art/paleta.js';
import { carregarSprites, preparar, variante, fabricar, contornar, ACABADO } from '../art/sprites.js';
import { makeRng } from '../engine/random.js';
import { makeCanvas } from './ctx.js';
import { SPRITES_CENARIO, prepararCenarios } from './cenario.js';
import { pecas } from './eventos.js';
import { SPRITES_FOLHETOS, prepararFolhetos } from './folhetos.js';

export const SPRITES_JOGO = [
  ...TERCOS.map(t => t.sprite), ...INIMIGOS.map(i => i.sprite), 'inimigo-mosqueteiro-mira', 'fumaca', 'poeira',
  'caranguejo-1', 'caranguejo-2', 'sol', 'fugitivo-1', 'fugitivo-2', 'marca-schkoppe', ...SPRITES_CENARIO, ...SPRITES_FOLHETOS
];
export const FELL = '"IM Fell English", Georgia, serif';

let carregada = false;
export const carregarArte = () => carregarSprites(SPRITES_JOGO).then(() => { carregada = true; });

const pacotes = new Map();   // chave → pacote pronto
const preparando = new Map();
let ultimo = null;

const chaveDe = L => `${L.troop.soldierW.toFixed(2)}|${L.DPR}|${L.s.toFixed(3)}|${L.field.w}`;

// Prepara (ou devolve) o pacote do tamanho de L.
export function prepararArte(L) {
  const k = chaveDe(L);
  if (pacotes.has(k)) return Promise.resolve(pacotes.get(k));
  if (preparando.has(k)) return preparando.get(k);
  const p = montar(L, k).then(pk => { pacotes.set(k, pk); preparando.delete(k); ultimo = pk; return pk; });
  preparando.set(k, p);
  return p;
}

// Pacote para desenhar agora: o do tamanho certo, ou o último pronto (desenhado redimensionado).
export function pacoteArte(L) {
  const pk = pacotes.get(chaveDe(L));
  if (pk) { ultimo = pk; return pk; }
  if (carregada) prepararArte(L).catch(e => console.error(e));   // sem os SVGs carregados, não desenha sprites
  return ultimo;
}

async function montar(L, k) {
  const { troop: T, DPR } = L, sw = T.soldierW;
  const vel = TERCOS.map(t => t.peles.map(tom => [
    preparar(t.sprite, sw, DPR, { ...ACABADO, tom }),
    preparar(t.sprite, sw, DPR, { ...ACABADO, tom, cabelo: GRISALHO })
  ]));
  const pisca = TERCOS.map(t => preparar(t.sprite, sw, DPR, { ...ACABADO, tom: t.peles[1], pisca: true }));
  const ini = {};
  for (const nome of [...INIMIGOS.map(i => i.sprite), 'inimigo-mosqueteiro-mira']) {
    const w = nome === 'inimigo-artilharia' ? T.artilleryW : T.enemyW;
    ini[nome] = PELES.wic.map(tom => preparar(nome, w, DPR, { ...ACABADO, tom }));
  }
  const fumaca = preparar('fumaca', 2.2 * sw, DPR, { textura: true });
  const poeira = preparar('poeira', 1.6 * sw, DPR, { textura: true });
  // peças do cenário e dos eventos (tamanhos em eventos.js: pecas)
  const P = pecas(L);
  const caranguejo = [1, 2].map(q => preparar('caranguejo-' + q, P.caranguejo, DPR, ACABADO));
  const fugitivo = [1, 2].map(q => preparar('fugitivo-' + q, P.fugitivo, DPR, ACABADO));
  const sol = preparar('sol', P.sol, DPR, { textura: true });
  const marca = preparar('marca-schkoppe', P.marca, DPR, ACABADO);
  const nuvem = preparar('fumaca', P.nuvem, DPR, { textura: true });
  const all = x => Promise.all(x);
  await prepararRetratosDosPaineis(L);
  await prepararFolhetos(L);   // xilogravuras dos folhetos (as folhas saem na primeira vez em que aparecem)
  await prepararCenarios(L);   // as faixas de chão na densidade da tela (o nível 2 prepara a sua quando precisa)
  return {
    key: k, soldierW: sw, enemyW: T.enemyW, artilleryW: T.artilleryW,
    sold: await all(vel.map(tons => all(tons.map(all)))),
    pisca: await all(pisca),
    ini: Object.fromEntries(await all(Object.entries(ini).map(async ([n, v]) => [n, await all(v)]))),
    fumaca: await fumaca, poeira: await poeira,
    caranguejo: await all(caranguejo), fugitivo: await all(fugitivo), sol: await sol, marca: await marca, nuvem: await nuvem,
    carimbo: Object.fromEntries(['Perfeito', 'Bom', 'Erro'].map(g => [g, carimbo(g, L.s, DPR)]))
  };
}

// ---------- Retratos dos painéis ----------
// O do líder em cada cartão de ordem e o pequeno do Schkoppe, no tamanho do layout (convertidos uma
// vez por tamanho; os painéis só pedem a imagem pronta, com retratoDoPainel).
const tamDoRetrato = (L, sprite) => sprite === 'retrato-schkoppe' ? L.retratos.schkoppe : L.retratos.cartao;
export const prepararRetratosDosPaineis = L =>
  Promise.all(RETRATOS.map(r => preparar(r.sprite, tamDoRetrato(L, r.sprite), L.DPR, { tom: TOM_RETRATO[r.sprite] })));
export const retratoDoPainel = (L, sprite) => variante(sprite, tamDoRetrato(L, sprite), L.DPR, { tom: TOM_RETRATO[sprite] });

// ---------- Carimbos das notas ----------
// Carimbo entalhado, só de tinta (decisão do autor): borda dupla irregular, nome em IM Fell e tinta
// gasta (falhas). Contorno de tinta de 2 px e, por fora, o de papel de 1 px (decisão do autor,
// etapa 3: lê em todos os chãos, inclusive no calçamento claro de Recife).
// opcao (só para comparar no catálogo; o jogo usa ''): 'papel' só o papel de 1 px (etapa 2),
// 'grosso' papel de 3 px, 'fundo' fundo de papel.
const COR_NOTA = { Perfeito: C.ocre, Bom: C.mata, Erro: C.urucum };
export function carimbo(grade, s, dpr, opcao = '') {
  return fabricar(`carimbo|${grade}|${s.toFixed(3)}|${dpr}${opcao ? '|' + opcao : ''}`, () => {
    const fs = Math.max(15, 23 * s), font = `400 ${fs}px ${FELL}`;
    const m0 = makeCanvas(1, 1).getContext('2d'); m0.font = font;
    const tw = m0.measureText(grade).width;
    const w = Math.ceil(tw + fs * 1.3), h = Math.ceil(fs * 1.55), p = 3;
    const c = makeCanvas(Math.round((w + 2 * p) * dpr), Math.round((h + 2 * p) * dpr)), x = c.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const rng = makeRng(grade.length * 977 + 13), cor = COR_NOTA[grade];
    const borda = (ins, lw) => {   // retângulo de lados levemente tortos
      const x0 = p + ins, y0 = p + ins, x1 = p + w - ins, y1 = p + h - ins, j = () => (rng.next() - 0.5) * 1.1;
      x.lineWidth = lw; x.strokeStyle = cor; x.lineJoin = 'round';
      x.beginPath(); x.moveTo(x0 + j(), y0 + j()); x.lineTo((x0 + x1) / 2 + j(), y0 + j()); x.lineTo(x1 + j(), y0 + j());
      x.lineTo(x1 + j(), y1 + j()); x.lineTo((x0 + x1) / 2 + j(), y1 + j()); x.lineTo(x0 + j(), y1 + j()); x.closePath(); x.stroke();
    };
    borda(0, Math.max(2, 2.2 * s)); borda(Math.max(3.5, 4 * s), Math.max(1, 1 * s));
    x.font = font; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    x.lineWidth = Math.max(1, 1.1 * s); x.strokeStyle = C.tinta; x.lineJoin = 'round';
    x.strokeText(grade, p + w / 2, p + h * 0.7);
    x.fillStyle = cor; x.fillText(grade, p + w / 2, p + h * 0.7);
    // tinta gasta: pequenas falhas
    x.globalCompositeOperation = 'destination-out';
    for (let n = 0; n < 26; n++) {
      x.globalAlpha = 0.35 + rng.next() * 0.5;
      x.beginPath(); x.arc(p + rng.next() * w, p + rng.next() * h, 0.4 + rng.next() * 1.1 * s, 0, Math.PI * 2); x.fill();
    }
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    if (opcao === 'fundo') {
      x.globalAlpha = 0.9; x.globalCompositeOperation = 'destination-over';
      x.fillStyle = C.papel; x.fillRect(p + 1, p + 1, w - 2, h - 2);
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    }
    const q = Math.max(1, Math.round(dpr));
    const o = opcao === 'grosso' ? contornar(c, 3 * q) : opcao === 'papel' || opcao === 'fundo' ? contornar(c, q)
      : contornar(contornar(c, 2 * q, C.tinta), q);
    Object.assign(o, { cssW: o.width / dpr, cssH: o.height / dpr });
    return o;
  });
}
