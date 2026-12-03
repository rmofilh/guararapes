// Qualidade automática (estética, etapa 3, parte A): desce com quadros lentos, sobe com quadros
// rápidos, não fica indo e voltando, e nunca muda a partida. Painéis só redesenhados quando mudam.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { criarMonitor, qualidade, fixarQualidade, qualidadeDaUrl, LIMITE } from '../src/render/qualidade.js';
import { setContext, setCanvasFactory } from '../src/render/ctx.js';
import { fakeContext, fakeCanvas } from './fakecanvas.js';
import { setFonteSvg, setRasterizador, pastaDoSvg } from '../src/art/sprites.js';
import { carregarArte, prepararArte } from '../src/render/arte.js';
import { computeLayout } from '../src/render/layout.js';
import { draw } from '../src/render/renderer.js';
import { desenharBloco, entradaDoBloco } from '../src/render/hud.js';
import { resetEffects, updateEffects, impactFx } from '../src/render/effects.js';
import { tropa } from '../src/render/troop.js';
import { playingGame, perfectBot, DT } from './helpers.js';

setCanvasFactory(fakeCanvas);
setContext(fakeContext());
setFonteSvg(async nome => readFileSync(new URL(`../assets/${pastaDoSvg(nome)}/${nome}.svg`, import.meta.url), 'utf8'));
setRasterizador(async (svg, W, H) => fakeCanvas(W, H));

// Alimenta o monitor com `seg` segundos de quadros a 60 Hz.
function quadros(mon, alvo, seg, trab, intervalo = 1000 / 60, t0 = 0) {
  let t = t0;
  for (let i = 0; i < seg * 60; i++) { t += 1 / 60; mon.amostra(trab, intervalo, t); }
  return t;
}

test('qualidade: quadros lentos fazem descer um nível por janela, até o 3', () => {
  const alvo = { nivel: 0, fixo: null }, mon = criarMonitor(alvo);
  let t = quadros(mon, alvo, 1.9, 20);
  assert.equal(alvo.nivel, 0, 'antes de 2 s seguidos, nada muda');
  t = quadros(mon, alvo, 0.2, 20, undefined, t);
  assert.equal(alvo.nivel, 1);
  t = quadros(mon, alvo, 2.1, 20, undefined, t); assert.equal(alvo.nivel, 2);
  t = quadros(mon, alvo, 2.1, 20, undefined, t); assert.equal(alvo.nivel, 3);
  quadros(mon, alvo, 6, 20, undefined, t); assert.equal(alvo.nivel, 3, 'não passa do 3');
});

test('qualidade: quadros atrasados (GPU lenta) também fazem descer, mesmo com pouco trabalho', () => {
  const alvo = { nivel: 0, fixo: null }, mon = criarMonitor(alvo);
  let t = 0;
  for (let i = 0; i < 200; i++) { t += 1 / 60; mon.amostra(3, i % 4 === 0 ? 34 : 16.7, t); }   // 25% atrasados
  assert.equal(alvo.nivel, 1);
});

test('qualidade: quadros rápidos fazem subir até o 0, um nível a cada 5 s folgados', () => {
  const alvo = { nivel: 3, fixo: null }, mon = criarMonitor(alvo);
  let t = quadros(mon, alvo, 4.5, 4);
  assert.equal(alvo.nivel, 3, 'antes de 5 s folgados, nada muda');
  t = quadros(mon, alvo, 1, 4, undefined, t); assert.equal(alvo.nivel, 2);
  t = quadros(mon, alvo, 5.5, 4, undefined, t); assert.equal(alvo.nivel, 1);
  t = quadros(mon, alvo, 5.5, 4, undefined, t); assert.equal(alvo.nivel, 0);
  quadros(mon, alvo, 6, 4, undefined, t); assert.equal(alvo.nivel, 0);
});

test('qualidade: meio-termo (entre 8 e 14 ms) não muda nada', () => {
  const alvo = { nivel: 1, fixo: null }, mon = criarMonitor(alvo);
  quadros(mon, alvo, 20, 11);
  assert.equal(alvo.nivel, 1);
});

test('qualidade: subida desfeita logo em seguida trava novas subidas por 30 s', () => {
  const alvo = { nivel: 1, fixo: null }, mon = criarMonitor(alvo);
  let t = quadros(mon, alvo, 5.2, 4); assert.equal(alvo.nivel, 0, 'subiu');
  const t1 = t;
  while (alvo.nivel === 0 && t < t1 + 3) { t += 1 / 60; mon.amostra(20, 1000 / 60, t); }   // lento até descer
  assert.equal(alvo.nivel, 1); assert.ok(t - t1 < 4, 'desceu em menos de 4 s');
  t = quadros(mon, alvo, 20, 4, undefined, t); assert.equal(alvo.nivel, 1, 'travado');
  quadros(mon, alvo, 12, 4, undefined, t); assert.equal(alvo.nivel, 0, 'depois da trava, sobe');
  assert.equal(LIMITE.trava, 30);
});

test('qualidade: #qualidade=N fixa o nível e o monitor não mexe', () => {
  qualidadeDaUrl('#shot=campo&qualidade=2');
  assert.deepEqual({ ...qualidade }, { nivel: 2, fixo: 2 });
  const mon = criarMonitor();
  quadros(mon, qualidade, 10, 30);
  assert.equal(qualidade.nivel, 2);
  fixarQualidade(null); qualidade.nivel = 0;
});

// Camadas falsas, como no navegador.
const camadasFalsas = () => {
  const v = { W: 1366, H: 768, DPR: 1, fullscreen: false, camadas: { base: fakeContext(), campo: fakeContext(), tela: fakeContext() } };
  v.ajustar = (L, fator) => L.DPR * fator; v.tremer = () => {}; v.mostrarTela = () => {};
  return v;
};

test('a partida é idêntica nos 4 níveis de qualidade (mesma semente, desenho a cada quadro)', async () => {
  await carregarArte();
  const fim = [];
  for (let n = 0; n <= 3; n++) {
    fixarQualidade(n);
    const view = camadasFalsas(), L = computeLayout(view.W, view.H, 1);
    await prepararArte(L);
    const g = playingGame(21);
    g.net.onUpdate = (i, a, b) => tropa.neuronio(i, a, b, g.state.target);
    resetEffects(g.net.v, g.state.target, g.state.seed);
    for (let i = 0; i < 2400 && g.state.mode === 'play'; i++) {
      perfectBot(g); g.update(DT);
      for (const ev of g.state.events) if (ev.type === 'impact') {
        if (ev.hit.length) tropa.golpe(ev.hit, g.net.v, ev.col, ev.row, g.state.target);
        impactFx(L, ev.col, ev.row, ev.grade, ev.hit.length > 0);
      }
      g.state.events.length = 0;
      updateEffects(DT, g.net.v, g.state);
      draw(g.state, g.net, view);
    }
    fim.push({ v: Array.from(g.net.v), W: Array.from(g.net.W.slice(0, 400)), score: g.state.score, t: g.state.t,
      mode: g.state.mode, stats: { ...g.state.stats }, combo: g.state.combo, integ: g.net.integrity() });
  }
  fixarQualidade(null); qualidade.nivel = 0;
  for (let n = 1; n <= 3; n++) assert.deepEqual(fim[n], fim[0], `nível ${n} mudou a partida`);
});

// Contexto que grava cada chamada (nome e argumentos) para comparar desenhos.
function gravador() {
  const log = [], base = fakeContext();
  const ctx = new Proxy(base, {
    get(t, k) {
      const v = t[k];
      if (typeof v === 'function' && k !== 'measureText' && k !== 'getContext' && k !== 'createImageData') {
        return (...a) => { log.push(k + '(' + a.map(x => (typeof x === 'object' ? '·' : String(x))).join(',') + ')'); return v(...a); };
      }
      return v;
    },
    set(t, k, v) { log.push(k + '=' + String(v)); t[k] = v; return true; }
  });
  return { ctx, log };
}

test('painéis: entrada igual → desenho igual (nenhum painel fica com valor velho)', () => {
  const view = camadasFalsas(), L = computeLayout(1366, 768, 1);
  const g = playingGame(4), blocos = [...Object.values(L.left), ...Object.values(L.right)];
  const antes = new Map();
  let iguais = 0, mudaram = 0;
  for (let i = 0; i < 600 && g.state.mode === 'play'; i++) {
    if (i % 3 === 0) perfectBot(g);
    if (i % 90 === 45) g.giveOrder((g.state.target + 1) % 3);   // erros de propósito: W e memória mudam
    g.update(DT); g.state.events.length = 0;
    updateEffects(DT, g.net.v, g.state);
    for (const b of blocos) {
      const sig = entradaDoBloco(b, g.state, g.net, view, undefined, L);
      const { ctx, log } = gravador();
      setContext(ctx);
      desenharBloco(b, L, g.state, g.net, view);
      const desenho = log.join(';'), prev = antes.get(b.id);
      if (prev && prev.sig === sig) { assert.equal(desenho, prev.desenho, `bloco ${b.id} mudou com a mesma entrada (quadro ${i})`); iguais++; }
      else mudaram++;
      antes.set(b.id, { sig, desenho });
    }
  }
  setContext(fakeContext());
  assert.ok(iguais > 1000 && mudaram > 200, `iguais ${iguais}, mudaram ${mudaram}`);
});
