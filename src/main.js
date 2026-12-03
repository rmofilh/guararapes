// Ponto de entrada: liga entrada, simulação, som e desenho no laço principal.
// As regras ficam em game/battle.js (sem tela); aqui só traduzimos acontecimentos em efeitos.

import { bindInput, KEYMAP } from './engine/input.js';
import { view, toggleFullscreen } from './engine/canvas.js';
import { unlockAudio, sfx, sound } from './engine/audio.js';
import { criarMusica, faixaDoNavegador, existeNoServidor, musica } from './engine/musica.js';
import { freshSeed } from './engine/random.js';
import { DMG, WEAR } from './config.js';
import { PATTERNS } from './net/formations.js';
import { createGame } from './game/battle.js';
import { resetEffects, updateEffects, flashOrder, impactFx } from './render/effects.js';
import { tropa } from './render/troop.js';
import { carregarArte, prepararArte, FELL } from './render/arte.js';
import { draw } from './render/renderer.js';
import { computeLayout, toOverlay } from './render/layout.js';
import { PAUSE_BTNS } from './render/screens.js';
import { runShot, bancada, perfect } from './debug/shots.js';
import { qualidade, qualidadeDaUrl, criarMonitor } from './render/qualidade.js';

const game = createGame({ seed: freshSeed() });
const net = game.net;
// Cada atualização de neurônio vira uma transição do soldado correspondente (só desenho).
net.onUpdate = (i, before, after) => tropa.neuronio(i, before, after, game.state.target);
resetEffects(net.v, game.state.target, game.state.seed);

// Música de fundo: começa na largada (evento 'start'), segue a pausa; sem o arquivo, silêncio.
const trilha = criarMusica({ novaFaixa: faixaDoNavegador(), existe: existeNoServidor() });
if (!location.hash.startsWith('#shot=')) trilha.preparar();   // já carrega, antes da largada

function newBattle() { game.start(freshSeed()); }
const layout = () => computeLayout(view.W, view.H, view.DPR);

// Sair da tela cheia (pelo F, pelo botão ou pelo Esc do navegador) pausa a batalha.
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) game.setPaused(true); });

// Acontecimentos da partida → efeitos visuais e som.
export function drainEvents() {
  for (const ev of game.state.events) {
    if (ev.type === 'start') { resetEffects(net.v, game.state.target, game.state.seed); sfx.crash(); trilha.largada(); }
    else if (ev.type === 'order') { flashOrder(ev.k); sfx.drum(); }
    else if (ev.type === 'impact') {
      if (ev.hit.length) tropa.golpe(ev.hit, net.v, ev.col, ev.row, game.state.target);
      impactFx(layout(), ev.col, ev.row, ev.grade, ev.hit.length > 0);
      sfx[ev.grade === 'Perfeito' ? 'chime' : ev.grade === 'Bom' ? 'thud' : 'crash']();
    }
    else if (ev.type === 'segment' && ev.id !== 'boqueirao') sfx.thud();
    else if (ev.type === 'event') sfx.drum();
    else if (ev.type === 'over') sfx.fail();
    else if (ev.type === 'win') sfx.win();
  }
  game.state.events.length = 0;
}

function choosePause(i) {
  if (i === 0) game.setPaused(false);
  else { game.setPaused(false); newBattle(); }
}

bindInput({
  onKey(code, repeat) {
    unlockAudio();
    const s = game.state;
    if (code === 'KeyF') { if (!repeat) toggleFullscreen(); return true; }
    if (code === 'KeyP') { if (!repeat) game.togglePause(); return true; }   // Esc fica só com a tela cheia
    if (code === 'KeyM') { if (!repeat) trilha.alternar(); return true; }    // só a música; os efeitos seguem
    if (s.paused) {
      if (code === 'ArrowUp' || code === 'ArrowDown' || code === 'KeyW' || code === 'KeyS') s.pauseSel = 1 - s.pauseSel;
      else if (code === 'Enter' || code === 'Space') choosePause(s.pauseSel);
      return true;
    }
    if (code === 'Space' || code === 'Enter') {
      if (s.mode === 'menu' || s.mode === 'over' || s.mode === 'win') newBattle();
      return true;
    }
    if (code in KEYMAP) { if (!repeat) game.giveOrder(KEYMAP[code]); return true; }
    return false;
  },
  onClick(x, y) {
    unlockAudio();
    const L = layout(), inside = (r, px, py) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
    if (inside(L.fsButton, x, y)) { toggleFullscreen(); return; }
    if (!game.state.paused) return;
    const [vx, vy] = toOverlay(L, x, y);
    PAUSE_BTNS.forEach((b, i) => { if (inside(b, vx, vy)) choosePause(i); });
  },
  onBlur() { game.setPaused(true); }   // trocar de janela pausa a batalha
});

let frozen = false;   // usado pelas capturas de tela
let antesDoQuadro = null;   // depuração: jogador automático durante a medição de ritmo
function tick(dt) {
  dt = Math.min(dt, 0.05);
  if (layout().tooSmall) game.setPaused(true);   // janela pequena demais: espera aumentar
  game.update(dt);
  drainEvents();
  if (!game.state.paused) updateEffects(dt, net.v, game.state);
}

// Qualidade automática: mede o trabalho de cada quadro e o intervalo entre quadros (só desenho).
const monitor = criarMonitor();
let last = performance.now();
function loop(now) {
  const t0 = performance.now();
  if (antesDoQuadro) antesDoQuadro(now);
  if (!frozen) tick((now - last) / 1000);
  draw(game.state, net, view);
  if (!frozen) monitor.amostra(performance.now() - t0, now - last, now / 1000);
  trilha.quadro(game.state, Math.min(0.1, (now - last) / 1000));
  last = now;
  requestAnimationFrame(loop);
}
qualidadeDaUrl(location.hash);

// Antes do primeiro quadro: fontes locais e sprites convertidos para o tamanho atual.
await Promise.all([document.fonts.load(`400 24px ${FELL}`), document.fonts.load(`italic 400 24px ${FELL}`)]);
await carregarArte();
await prepararArte(layout());

// Capturas de tela: index.html#shot=<cena>&seed=<n> monta a cena e congela (sem música).
if (location.hash.startsWith('#shot=')) {
  sound.muted = true;
  runShot(location.hash.slice(1), game, { tick, updateEffects, drainEvents, view });
  frozen = true;
}
requestAnimationFrame(loop);
document.body.dataset.pronto = '1';

// Acesso pelo console do navegador, para depuração e testes.
window.__g = {
  DMG, WEAR, game, net, P: PATTERNS, tick,
  get state() { return game.state; },
  get L() { return layout(); },
  qualidade,
  musica: { estado: musica, get faixa() { const f = trilha.faixa; return f && { tempo: f.currentTime, pausada: f.paused, acabou: f.ended, volume: f.volume, muda: f.muted }; } },
  giveOrder: k => game.giveOrder(k),
  resetGame: newBattle,
  overlap: k => net.overlap(k),
  memoryIntegrity: () => net.integrity(),
  updateOne: () => net.step(),
  bancada: n => bancada(game, { tick, drainEvents, view }, n),
  draw: () => draw(game.state, net, view),
  // Ritmo real do laço (depuração): solta a cena congelada por `seg` segundos com o jogador
  // automático e mede os intervalos entre quadros e o trabalho de cada quadro.
  ritmo: seg => new Promise(ok => {
    const iv = [], fim = performance.now() + seg * 1000;
    let ant = null;
    frozen = false; last = performance.now();
    antesDoQuadro = now => {
      if (game.state.mode === 'play') perfect(game);
      if (ant != null) iv.push(now - ant);
      ant = now;
      if (now >= fim) {
        antesDoQuadro = null; frozen = true;
        const o = iv.slice().sort((a, b) => a - b), normal = o[Math.floor(o.length * 0.1)];
        ok({ quadros: iv.length, mediana: o[o.length >> 1], p95: o[Math.floor(o.length * 0.95)],
          perdidos: iv.filter(x => x > 1.5 * normal).length / iv.length, nivel: qualidade.nivel });
      }
    };
  })
};
