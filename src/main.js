// Ponto de entrada: liga entrada, simulação, som e desenho no laço principal.
// As regras ficam em game/battle.js (sem tela); aqui só traduzimos acontecimentos em efeitos.

import { bindInput, KEYMAP } from './engine/input.js';
import { view, toggleFullscreen } from './engine/canvas.js';
import { unlockAudio, sfx, sound } from './engine/audio.js';
import { freshSeed } from './engine/random.js';
import { DMG, WEAR } from './config.js';
import { PATTERNS } from './net/formations.js';
import { createGame } from './game/battle.js';
import { resetEffects, updateEffects, flashOrder, flashCells, impactFx } from './render/effects.js';
import { draw } from './render/renderer.js';
import { computeLayout, toOverlay } from './render/layout.js';
import { PAUSE_BTNS } from './render/screens.js';
import { runShot } from './debug/shots.js';

const game = createGame({ seed: freshSeed() });
const net = game.net;
resetEffects(net.v);

function newBattle() { game.start(freshSeed()); }
const layout = () => computeLayout(view.W, view.H, view.DPR);

// Sair da tela cheia (pelo F, pelo botão ou pelo Esc do navegador) pausa a batalha.
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) game.setPaused(true); });

// Acontecimentos da partida → efeitos visuais e som.
export function drainEvents() {
  for (const ev of game.state.events) {
    if (ev.type === 'start') { resetEffects(net.v); sfx.crash(); }
    else if (ev.type === 'order') { flashOrder(ev.k); sfx.drum(); }
    else if (ev.type === 'impact') {
      if (ev.hit.length) flashCells(ev.hit);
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
function tick(dt) {
  dt = Math.min(dt, 0.05);
  if (layout().tooSmall) game.setPaused(true);   // janela pequena demais: espera aumentar
  game.update(dt);
  drainEvents();
  if (!game.state.paused) updateEffects(dt, net.v);
}

let last = performance.now();
function loop(now) {
  if (!frozen) tick((now - last) / 1000);
  last = now;
  draw(game.state, net, view);
  requestAnimationFrame(loop);
}

// Capturas de tela: index.html#shot=<cena>&seed=<n> monta a cena e congela.
if (location.hash.startsWith('#shot=')) {
  sound.muted = true;
  runShot(location.hash.slice(1), game, { tick, updateEffects, drainEvents, view });
  frozen = true;
}
requestAnimationFrame(loop);

// Acesso pelo console do navegador, para depuração e testes.
window.__g = {
  DMG, WEAR, game, net, P: PATTERNS, tick,
  get state() { return game.state; },
  giveOrder: k => game.giveOrder(k),
  resetGame: newBattle,
  overlap: k => net.overlap(k),
  memoryIntegrity: () => net.integrity(),
  updateOne: () => net.step()
};
