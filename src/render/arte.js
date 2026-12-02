// Arte do jogo pronta para desenhar: todos os sprites convertidos UMA vez para o tamanho atual
// (escala da tropa + densidade da tela). O laço de desenho só pede o pacote pronto (síncrono).
// Se o tamanho muda (janela, tela cheia), o pacote novo é preparado em segundo plano e,
// enquanto isso, o anterior é desenhado redimensionado. Voltar a um tamanho já usado não converte nada.

import { TERCOS, INIMIGOS, PELES, GRISALHO, C } from '../art/paleta.js';
import { carregarSprites, preparar, fabricar, contornar, ACABADO } from '../art/sprites.js';
import { makeRng } from '../engine/random.js';
import { makeCanvas } from './ctx.js';

export const SPRITES_JOGO = [
  ...TERCOS.map(t => t.sprite), ...INIMIGOS.map(i => i.sprite), 'inimigo-mosqueteiro-mira', 'fumaca', 'poeira'
];
export const FELL = '"IM Fell English", Georgia, serif';

let carregada = false;
export const carregarArte = () => carregarSprites(SPRITES_JOGO).then(() => { carregada = true; });

const pacotes = new Map();   // chave → pacote pronto
const preparando = new Map();
let ultimo = null;

const chaveDe = L => `${L.troop.soldierW.toFixed(2)}|${L.DPR}|${L.s.toFixed(3)}`;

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
  const all = x => Promise.all(x);
  return {
    key: k, soldierW: sw, enemyW: T.enemyW, artilleryW: T.artilleryW,
    sold: await all(vel.map(tons => all(tons.map(all)))),
    pisca: await all(pisca),
    ini: Object.fromEntries(await all(Object.entries(ini).map(async ([n, v]) => [n, await all(v)]))),
    fumaca: await fumaca, poeira: await poeira,
    carimbo: Object.fromEntries(['Perfeito', 'Bom', 'Erro'].map(g => [g, carimbo(g, L.s, DPR)]))
  };
}

// ---------- Carimbos das notas ----------
// Carimbo entalhado, só de tinta (decisão do autor): borda dupla irregular, nome em IM Fell e tinta
// gasta (falhas), com o mesmo contorno de papel de 1 px dos soldados para ler sobre qualquer chão.
const COR_NOTA = { Perfeito: C.ocre, Bom: C.mata, Erro: C.urucum };
function carimbo(grade, s, dpr) {
  return fabricar(`carimbo|${grade}|${s.toFixed(3)}|${dpr}`, () => {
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
    const q = Math.max(1, Math.round(dpr)), o = contornar(c, q);
    Object.assign(o, { cssW: o.width / dpr, cssH: o.height / dpr });
    return o;
  });
}
