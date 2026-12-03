// Música de fundo (docs/prompts/musica.md): começa na largada e não no menu, pausa e retoma do mesmo
// ponto, continua na tela final sem recomeçar, recomeça do início ao reiniciar (com fade), a tecla M
// mexe só na música, e sem o arquivo a partida roda em silêncio, sem erro. A rede não muda.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/game/battle.js';
import { criarMusica, musica } from '../src/engine/musica.js';
import { sound } from '../src/engine/audio.js';
import { SOM } from '../src/config.js';
import { DT, perfectBot } from './helpers.js';

// Tocador falso: anda no tempo só quando está tocando; acaba em `dur` segundos.
function tocadorFalso(dur = 408) {
  const criadas = [];
  const nova = aoFalhar => {
    const f = { paused: true, ended: false, currentTime: 0, volume: 1, muted: false, plays: 0, aoFalhar,
      play() { if (!this.ended) { this.paused = false; this.plays++; } return Promise.resolve(); },
      pause() { this.paused = true; },
      andar(dt) { if (this.paused) return; this.currentTime += dt; if (this.currentTime >= dur) { this.currentTime = dur; this.ended = true; this.paused = true; } },
      descartada: false, descartar() { this.descartada = true; } };
    criadas.push(f);
    return f;
  };
  return { criadas, nova };
}

// Um quadro como o do main.js: regras, eventos ('start' → largada), música e o tempo das faixas.
function quadro(g, trilha, criadas, dt = DT, bot = true) {
  if (bot && g.state.mode === 'play') perfectBot(g);
  g.update(dt);
  for (const ev of g.state.events) if (ev.type === 'start') trilha.largada();
  g.state.events.length = 0;
  trilha.quadro(g.state, dt);
  for (const f of criadas) f.andar(dt);
}
const correr = (g, trilha, criadas, seg, bot = true) => { for (let i = 0; i < Math.round(seg / DT); i++) quadro(g, trilha, criadas, DT, bot); };

async function montar(dur, existe = async () => true) {
  musica.ligada = true;
  const T = tocadorFalso(dur), trilha = criarMusica({ novaFaixa: T.nova, existe });
  await trilha.preparar();
  return { ...T, trilha, g: createGame({ seed: 5 }) };
}

test('música: nada no menu; começa do início na largada', async () => {
  const { g, trilha, criadas } = await montar();
  assert.equal(g.state.mode, 'menu');
  correr(g, trilha, criadas, 3, false);
  assert.ok(criadas.every(f => f.plays === 0), 'tocou no menu');
  assert.ok(criadas.length >= 1, 'a faixa já carrega antes da largada');
  g.start(11);
  quadro(g, trilha, criadas);
  const f = trilha.faixa;
  assert.equal(f, criadas[0], 'usa a faixa carregada antes');
  assert.equal(f.plays, 1);
  assert.ok(f.currentTime <= 2 * DT, 'do início');
  assert.equal(f.volume, SOM.musica);
});

test('música: a pausa para a faixa e a retomada volta do mesmo ponto', async () => {
  const { g, trilha, criadas } = await montar();
  g.start(11);
  correr(g, trilha, criadas, 4);
  const f = trilha.faixa;
  g.setPaused(true);
  quadro(g, trilha, criadas);
  const ponto = f.currentTime;
  correr(g, trilha, criadas, 3);
  assert.ok(f.paused);
  assert.equal(f.currentTime, ponto, 'andou durante a pausa');
  g.setPaused(false);
  quadro(g, trilha, criadas);
  assert.ok(!f.paused);
  assert.ok(f.currentTime >= ponto && f.currentTime <= ponto + 2 * DT, 'não voltou do mesmo ponto');
});

test('música: na tela final continua até acabar e não recomeça', async () => {
  const { g, trilha, criadas } = await montar(130);   // faixa curta: acaba durante a tela final
  g.start(11);
  while (g.state.mode === 'intro' || g.state.mode === 'play') quadro(g, trilha, criadas);
  assert.ok(g.state.mode === 'win' || g.state.mode === 'over');
  const f = trilha.faixa;
  correr(g, trilha, criadas, 1);
  assert.ok(!f.paused && !f.ended, 'parou na tela final');
  correr(g, trilha, criadas, 20);
  assert.ok(f.ended, 'a faixa devia ter acabado');
  const plays = f.plays;
  correr(g, trilha, criadas, 10);
  assert.equal(f.plays, plays, 'recomeçou sozinha');
  assert.ok(f.paused);
});

test('música: reiniciar some com fade e a nova partida recomeça do início', async () => {
  const { g, trilha, criadas } = await montar();
  g.start(11);
  correr(g, trilha, criadas, 6);
  const velha = trilha.faixa;
  g.start(12);
  quadro(g, trilha, criadas);
  const nova = trilha.faixa;
  assert.notEqual(nova, velha);
  assert.ok(!nova.paused && nova.currentTime <= 2 * DT, 'a nova não começou do início');
  assert.ok(velha.volume < SOM.musica && velha.volume > 0, 'a velha não está em fade');
  correr(g, trilha, criadas, SOM.fadeMusica);
  assert.ok(velha.paused && velha.volume === 0 && velha.descartada, 'a velha não sumiu');
});

test('música: menu inicial pela pausa sai calado; pela tela final, com fade', async () => {
  const { g, trilha, criadas } = await montar();
  g.start(11);
  correr(g, trilha, criadas, 4);
  const f = trilha.faixa;
  g.setPaused(true);
  quadro(g, trilha, criadas);
  const ponto = f.currentTime, plays = f.plays;
  g.toMenu(); trilha.parar();
  assert.equal(g.state.mode, 'menu');
  correr(g, trilha, criadas, 2, false);
  assert.ok(f.paused && f.plays === plays && f.currentTime === ponto, 'voltou a tocar no menu');
  assert.ok(f.descartada);
  assert.equal(trilha.faixa, null);
  // pela tela final (a faixa tocando): o fade de sempre
  g.start(12);
  while (g.state.mode === 'intro' || g.state.mode === 'play') quadro(g, trilha, criadas);
  const h = trilha.faixa;
  g.toMenu(); trilha.parar();
  quadro(g, trilha, criadas, DT, false);
  assert.ok(!h.paused && h.volume < SOM.musica, 'a faixa da tela final não está em fade');
  correr(g, trilha, criadas, SOM.fadeMusica, false);
  assert.ok(h.paused && h.descartada);
});

test('música: a tecla M desliga só a música', async () => {
  const { g, trilha, criadas } = await montar();
  g.start(11);
  correr(g, trilha, criadas, 2);
  assert.equal(trilha.alternar(), false);
  assert.ok(trilha.faixa.muted && !musica.ligada);
  assert.equal(sound.muted, false, 'os efeitos não podem calar');
  g.start(12); quadro(g, trilha, criadas);
  assert.ok(trilha.faixa.muted, 'a nova partida ignorou o M');
  trilha.alternar();
  assert.ok(!trilha.faixa.muted && musica.ligada);
});

test('sem o arquivo da música: a partida roda inteira em silêncio, sem erro no console', async () => {
  const erros = [], { error, warn } = console;
  console.error = (...a) => erros.push(a); console.warn = (...a) => erros.push(a);
  try {
    for (const existe of [async () => false, async () => { throw new Error('sem rede'); }, async () => null]) {
      const { g, trilha, criadas } = await montar(408, existe);
      // `null` (servidor não lista a pasta): o <audio> tenta e falha
      for (const f of criadas) f.aoFalhar();
      assert.equal(musica.disponivel, false);
      g.start(11);
      while (g.state.mode === 'intro' || g.state.mode === 'play') quadro(g, trilha, criadas);
      correr(g, trilha, criadas, 2);
      assert.ok(criadas.every(f => f.plays === 0), 'tocou sem arquivo');
      assert.ok(g.state.mode === 'win' || g.state.mode === 'over');
    }
  } finally { console.error = error; console.warn = warn; }
  assert.deepEqual(erros, []);
});

test('a música não muda a partida: mesma semente, mesmo resultado com e sem ela', async () => {
  const jogar = async comMusica => {
    const { g, trilha, criadas } = await montar(408, async () => comMusica);
    g.start(21);
    let n = 0;
    while (g.state.mode === 'intro' || g.state.mode === 'play') {
      quadro(g, trilha, criadas);
      if (++n % 900 === 0) { g.setPaused(true); quadro(g, trilha, criadas); g.setPaused(false); }
      if (n % 1300 === 0) trilha.alternar();
    }
    return JSON.stringify([g.state.mode, g.state.t, g.state.score, g.state.stats, g.state.integrity, g.state.loss, Array.from(g.net.v), Array.from(g.net.W.slice(0, 500))]);
  };
  assert.equal(await jogar(true), await jogar(false));
  musica.ligada = true;
});
