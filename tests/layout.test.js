// Layout responsivo: blocos sem sobreposição, campo na altura toda, tropa dentro do campo e
// nenhum texto passando da borda do seu bloco, nas 4 resoluções pedidas.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeLayout, MIN_W, MIN_H } from '../src/render/layout.js';
import { setContext, setCanvasFactory } from '../src/render/ctx.js';
import { textHook, PAD } from '../src/render/primitives.js';
import { draw } from '../src/render/renderer.js';
import { resetEffects, impactFx } from '../src/render/effects.js';
import { fakeContext, fakeCanvas, estimateWidth } from './fakecanvas.js';
import { playingGame, perfectBot, DT } from './helpers.js';

setContext(fakeContext());
setCanvasFactory(fakeCanvas);

const SIZES = [[1366, 768], [1920, 1080], [1600, 900], [1280, 1024]];
const EPS = 0.5;
const inside = (a, b) => a.x >= b.x - EPS && a.y >= b.y - EPS && a.x + a.w <= b.x + b.w + EPS && a.y + a.h <= b.y + b.h + EPS;
const overlaps = (a, b) => a.x < b.x + b.w - EPS && b.x < a.x + a.w - EPS && a.y < b.y + b.h - EPS && b.y < a.y + a.h - EPS;

// Partida na mata fechada, com valores extremos para os textos mais longos.
function mataGame() {
  const g = playingGame(7);
  while (g.state.t < 52) { perfectBot(g); g.update(DT); }
  g.state.events.length = 0;
  return g;
}

function drawRecords(g, W, H, mutate = () => {}) {
  const recs = [];
  textHook.fn = r => recs.push(r);
  const state = { ...g.state, threats: g.state.threats.map(t => ({ ...t })) };
  mutate(state, g);
  resetEffects(g.net.v);
  const L = draw(state, g.net, { W, H, DPR: 1, fullscreen: false });
  impactFx(L, 4.5, 0, 'Perfeito', false);   // texto flutuante sobre a tropa
  draw(state, g.net, { W, H, DPR: 1, fullscreen: false });
  textHook.fn = null;
  return { L, recs };
}

function checkTexts(recs, label) {
  let n = 0;
  for (const r of recs) {
    if (!r.block) continue;                       // telas sobrepostas não pertencem a bloco
    n++;
    const b = r.block, size = +/([\d.]+)px/.exec(r.font)[1];
    const est = estimateWidth(r.s, r.font), w = Math.min(est, r.maxW);
    const x0 = r.align === 'left' ? r.x : r.align === 'right' ? r.x - w : r.x - w / 2;
    const where = `${label} · "${r.s}" (bloco ${b.id ?? 'rótulo'})`;
    assert.ok(x0 >= b.x + PAD - EPS && x0 + w <= b.x + b.w - PAD + EPS, `${where}: sai pela lateral`);
    assert.ok(r.y - 0.8 * size >= b.y - EPS && r.y + 0.25 * size <= b.y + b.h + EPS, `${where}: sai por cima/baixo`);
    assert.ok(est / r.maxW <= 1.15, `${where}: comprimido ${(est / r.maxW).toFixed(2)}×`);
  }
  assert.ok(n > 40, `${label}: só ${n} textos registrados`);
}

for (const [W, H] of SIZES) {
  test(`layout ${W}×${H}: blocos sem sobreposição, campo na altura toda, tropa dentro do campo`, () => {
    const L = computeLayout(W, H);
    assert.equal(L.tooSmall, false);
    const screen = { x: 0, y: 0, w: W, h: H };
    for (const b of L.blocks) assert.ok(inside(b, screen), `${b.id} fora da tela`);
    for (let i = 0; i < L.blocks.length; i++) for (let j = i + 1; j < L.blocks.length; j++)
      assert.ok(!overlaps(L.blocks[i], L.blocks[j]), `${L.blocks[i].id} × ${L.blocks[j].id}`);
    assert.equal(L.blocks.length, 10);   // campo + 4 blocos à esquerda + 5 à direita (com o Schkoppe)
    assert.ok(L.right.schkoppe);
    // campo: altura total, ~40% da largura, no meio
    assert.equal(L.field.y, 0); assert.equal(L.field.h, H);
    assert.ok(Math.abs(L.field.w / W - 0.4) < 0.01);
    assert.ok(L.left.title.x < L.field.x && L.right.clock.x > L.field.x + L.field.w);
    // colunas até as bordas, com respiro mínimo
    assert.ok(L.left.title.x <= 12 && W - (L.right.clock.x + L.right.clock.w) <= 12 + 1);
    assert.ok(L.left.help.y + L.left.help.h >= H - 13 && L.right.weights.y + L.right.weights.h >= H - 13);
    // tropa inteira no campo, encostada no fundo; pista acima dela
    assert.ok(inside(L.troop, L.field));
    assert.ok(H - (L.troop.y + L.troop.h) <= L.troop.pitch);
    assert.ok(L.troop.h < 0.22 * H);   // grade da escala G (decisão do autor): ~21% da altura
    assert.ok(L.laneTop > L.strip.y + L.strip.h && L.impactY < L.troop.y && L.impactY - L.laneTop > 0.55 * H);
    // aviso de trecho no terço central, abaixo da faixa de progresso
    assert.ok(L.banner.y >= H / 3 - EPS && L.banner.y + L.banner.h <= 2 * H / 3 + EPS);
    assert.ok(L.banner.y > L.strip.y + L.strip.h);
    // anúncio de evento também no terço central, sem encostar no aviso de trecho
    assert.ok(L.eventBanner.y >= L.banner.y + L.banner.h && L.eventBanner.y + L.eventBanner.h <= 2 * H / 3 + EPS);
    assert.ok(inside(L.fsButton, L.right.clock));
  });

  test(`layout ${W}×${H}: nenhum texto passa da borda do seu bloco`, () => {
    const g = mataGame();
    const { recs } = drawRecords(g, W, H);
    checkTexts(recs, `${W}×${H}`);
    // valores extremos: textos mais longos possíveis
    const ext = drawRecords(g, W, H, s => {
      s.score = 999999; s.combo = 999; s.best = 999; s.stats = { p: 999, b: 999, e: 999 };
      s.target = 2;
    });
    checkTexts(ext.recs, `${W}×${H} (extremos)`);
    // painel do Schkoppe com lição longa e evento ativo (anúncio visível)
    const evs = drawRecords(g, W, H, s => {
      s.lesson = 'Schkoppe aprendeu: mosqueteiros funcionam quando a tropa não está em ordem dispersa';
      s.event = { kind: 'schkoppe', start: s.t - 0.5, end: s.t + 12 };
      s.lvqConf = [0.2, 0.3, 0.5];
    });
    assert.ok(evs.recs.some(r => r.s === 'Ordem de Schkoppe'));
    checkTexts(evs.recs, `${W}×${H} (Schkoppe)`);
    // aviso de trecho visível
    const ban = drawRecords(g, W, H, s => { s.segSince = s.t - 0.5; });
    assert.ok(ban.recs.some(r => r.s === 'Mata fechada'));
    checkTexts(ban.recs, `${W}×${H} (aviso)`);
  });
}

test('abaixo do tamanho mínimo, o layout pede uma janela maior', () => {
  assert.equal(computeLayout(MIN_W, MIN_H).tooSmall, false);
  assert.equal(computeLayout(MIN_W - 1, 800).tooSmall, true);
  assert.equal(computeLayout(1400, MIN_H - 1).tooSmall, true);
  const recs = [];
  textHook.fn = r => recs.push(r);
  draw(playingGame(1).state, playingGame(1).net, { W: 800, H: 500, DPR: 1 });
  textHook.fn = null;
  assert.ok(recs.some(r => /Janela pequena demais/.test(r.s)));
});

test('no tamanho mínimo, o layout também cabe sem cortar texto', () => {
  const g = mataGame();
  const { L, recs } = drawRecords(g, MIN_W, MIN_H);
  for (let i = 0; i < L.blocks.length; i++) for (let j = i + 1; j < L.blocks.length; j++)
    assert.ok(!overlaps(L.blocks[i], L.blocks[j]));
  checkTexts(recs, `${MIN_W}×${MIN_H}`);
});
