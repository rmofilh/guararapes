// Desenho da tropa e dos inimigos (estética, etapa 2): conversão única dos sprites, nada convertido
// por quadro, a tropa cabendo no campo nas 4 resoluções (escala G), o ouvinte da rede sem
// efeito na dinâmica e o pior quadro dentro do orçamento.
// Sem navegador: o SVG vem do disco e a rasterização devolve um canvas falso.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setContext, setCanvasFactory } from '../src/render/ctx.js';
import { fakeContext, fakeCanvas } from './fakecanvas.js';
import { setFonteSvg, setRasterizador, conversoes, proporcao, pastaDoSvg } from '../src/art/sprites.js';
import { carregarArte, prepararArte, pacoteArte } from '../src/render/arte.js';
import { computeLayout, troopPitch } from '../src/render/layout.js';
import { draw } from '../src/render/renderer.js';
import { resetEffects, updateEffects, impactFx } from '../src/render/effects.js';
import { tropa } from '../src/render/troop.js';
import { PES } from '../src/art/tropa.js';
import { playingGame, perfectBot, DT } from './helpers.js';

// Contexto falso que conta os drawImage (para saber quantos sprites foram desenhados).
let desenhos = 0;
const base = fakeContext();
setContext(new Proxy(base, {
  get(t, k) { return k === 'drawImage' ? () => { desenhos++; } : t[k]; },
  set(t, k, v) { t[k] = v; return true; }
}));
setCanvasFactory(fakeCanvas);
setFonteSvg(async nome => readFileSync(new URL(`../assets/${pastaDoSvg(nome)}/${nome}.svg`, import.meta.url), 'utf8'));
setRasterizador(async (svg, W, H) => fakeCanvas(W, H));

const SIZES = [[1366, 768], [1920, 1080], [1600, 900], [1280, 1024]];
const VIEW = { W: 1366, H: 768, DPR: 1, fullscreen: false };

// Partida com o desenho ligado como no main.js (ouvinte da rede, golpes e efeitos).
function liga(g) {
  g.net.onUpdate = (i, a, b) => tropa.neuronio(i, a, b, g.state.target);
  resetEffects(g.net.v, g.state.target, g.state.seed);
  return dt => {
    g.update(dt);
    for (const ev of g.state.events) {
      if (ev.type === 'impact') {
        if (ev.hit.length) tropa.golpe(ev.hit, g.net.v, ev.col, ev.row, g.state.target);
        impactFx(computeLayout(VIEW.W, VIEW.H, VIEW.DPR), ev.col, ev.row, ev.grade, ev.hit.length > 0);
      }
    }
    g.state.events.length = 0;
    updateEffects(dt, g.net.v, g.state);
  };
}

test('sprites: cada tamanho é convertido uma vez só, mesmo com pedidos simultâneos', async () => {
  await carregarArte();
  const L = computeLayout(1366, 768, 1);
  const n0 = conversoes();
  const [a, b] = await Promise.all([prepararArte(L), prepararArte(L)]);
  assert.equal(a, b);
  // 3 terços × 4 tons × (cabelo normal, grisalho) + 3 piscas + 4 quadros de inimigo × 3 tons
  // + fumaça + poeira + 3 carimbos + caranguejo (2) + fugitivo (2) + sol + flâmula + nuvem
  // + 6 faixas de cenário + copas + franja das copas
  // folhetos: 9 xilogravuras e o retrato de Schkoppe, os terços e inimigos das montagens (12 + 12 + 3),
  // os 3 retratos da vitória, fugitivos, sol e fumaça (4) e as 6 montagens
  // + os 4 retratos dos painéis (os 3 líderes nos cartões de ordem e o Schkoppe)
  assert.equal(conversoes() - n0, 24 + 3 + 12 + 2 + 3 + 7 + 8 + (8 + 1 + 2) + (12 + 12 + 3) + 3 + 4 + 6 + 4);
  const n1 = conversoes();
  await prepararArte(L);
  assert.equal(conversoes(), n1, 'pedir de novo não converte');
  assert.ok(pacoteArte(L));
});

test('sprites: nada é convertido a cada quadro (300 quadros com trocas, golpes e mudança de resolução)', async () => {
  await carregarArte();
  for (const [W, H] of [[1366, 768], [1920, 1080]]) await prepararArte(computeLayout(W, H, VIEW.DPR));
  const g = playingGame(3), passo = liga(g);
  const n0 = conversoes();
  let soldados = 0;
  for (let i = 0; i < 300; i++) {
    if (i % 30 === 0) { g.state.cool = 0; g.giveOrder((i / 30) % 3); }
    if (i % 50 === 25) g.impact({ type: (g.state.target + 1) % 3, col: 4.5, t1: g.state.t });
    // janela muda de tamanho e volta (tela cheia e de volta): os dois tamanhos já foram convertidos
    const v = i >= 100 && i < 200 ? { ...VIEW, W: 1920, H: 1080 } : VIEW;
    g.state.mode = 'play';
    passo(DT);
    desenhos = 0;
    draw(g.state, g.net, v);
    soldados = Math.max(soldados, desenhos);
  }
  assert.equal(conversoes(), n0, 'o laço de desenho converteu sprites');
  assert.ok(soldados >= 40, `só ${soldados} sprites desenhados num quadro`);
});

test('o ouvinte de atualização da rede não muda a dinâmica', () => {
  const run = listen => {
    const g = playingGame(11);
    let n = 0;
    if (listen) g.net.onUpdate = () => { n++; };
    for (let i = 0; i < 3000 && g.state.mode === 'play'; i++) { perfectBot(g); g.update(DT); g.state.events.length = 0; }
    return { v: Array.from(g.net.v), score: g.state.score, t: g.state.t, mode: g.state.mode, stats: { ...g.state.stats }, n };
  };
  const a = run(false), b = run(true);
  assert.ok(b.n > 10000, `o ouvinte foi chamado ${b.n} vezes`);
  delete b.n; delete a.n;
  assert.deepEqual(b, a);
});

for (const [W, H] of SIZES) {
  test(`${W}×${H}: a tropa inteira cabe no campo e fica longe da faixa de entrada`, async () => {
    await carregarArte();
    const L = computeLayout(W, H), T = L.troop, sw = T.soldierW;
    // a grade cresceu nas duas direções (escala G), sem espremer as fileiras
    assert.ok(T.pitch > troopPitch(H) * 1.14 && T.pitchX > troopPitch(H) * 1.2);
    // o caminho das ameaças continua longo (mais da metade da tela)
    assert.ok(L.impactY - L.laneTop > 0.6 * H, `caminho de ${(L.impactY - L.laneTop).toFixed(0)} px`);
    // lados: o primeiro e o último soldado inteiros (com o contorno de 1 px e o giro de ±3°)
    const folga = 1 + 0.05 * sw;
    const esq = T.x + T.cell / 2 - sw / 2 - folga, dir = T.x + 9 * T.pitchX + T.cell / 2 + sw / 2 + folga;
    assert.ok(esq >= L.field.x && dir <= L.field.x + L.field.w, `sai pelos lados: ${esq.toFixed(1)}..${dir.toFixed(1)}`);
    // baixo: pés da última fileira (mais o quique de entrada) dentro da tela
    const pe = r => T.y + (r + 1) * T.pitch - 0.06 * T.pitch;
    assert.ok(pe(9) + 2 * sw / 30 + 1 <= H, 'os pés passam do fundo');
    // cima: cabeça da primeira fileira no pior caso (balanço + pulinho máximo + salto da saída)
    const alto = sw * proporcao('terco-vidal') * PES, esc = sw / 18;
    const topo = pe(0) - alto - 3 * esc - 9 * esc - 16 * sw / 30 - 1;
    const faixa = L.laneTop + 0.6 * (L.impactY - L.laneTop);   // 60% de cima do caminho: só das ameaças
    assert.ok(topo > faixa, `a tropa sobe até ${topo.toFixed(1)}, a faixa vai até ${faixa.toFixed(1)}`);
    // inimigos proporcionais: ~1,5× o soldado; a artilharia, maior
    assert.ok(Math.abs(T.enemyW / sw - 1.5) < 0.01 && T.artilleryW > T.enemyW);
  });
}

test('desempenho: pior quadro com a tropa inteira em transição fica no orçamento', async () => {
  await carregarArte();
  await prepararArte(computeLayout(VIEW.W, VIEW.H, VIEW.DPR));
  const g = playingGame(5), passo = liga(g), tempos = [];
  let emTransicao = 0;
  for (let i = 0; i < 400; i++) {
    g.state.mode = 'play';
    if (i % 24 === 0) {
      g.state.cool = 0; g.giveOrder(((i / 24) | 0) % 3);
      // toda a tropa de uma vez: cada soldado em campo gira, cada lugar errado entra ou sai
      for (let k = 0; k < g.net.v.length; k++) tropa.neuronio(k, -g.net.v[k], g.net.v[k], g.state.target);
    }
    if (i % 40 === 20) g.impact({ type: (g.state.target + 1) % 3, col: 1 + (i % 8), t1: g.state.t });
    const t0 = performance.now();
    passo(DT);
    draw(g.state, g.net, VIEW);
    if (i >= 100) tempos.push(performance.now() - t0);   // depois do aquecimento
    emTransicao = Math.max(emTransicao, tropa.sold.filter(s => s.anim).length + tropa.voando.length);
  }
  tempos.sort((a, b) => a - b);
  const media = tempos.reduce((a, b) => a + b, 0) / tempos.length, pior = tempos[tempos.length - 1];
  console.log(`# quadro (simulação + desenho, contexto falso): média ${media.toFixed(3)} ms · pior ${pior.toFixed(3)} ms · até ${emTransicao} soldados em transição`);
  assert.ok(emTransicao >= 90, `só ${emTransicao} soldados em transição`);
  assert.ok(media < 4, `média ${media.toFixed(2)} ms`);
  assert.ok(pior < 16.7, `pior ${pior.toFixed(2)} ms`);
});
