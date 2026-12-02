// Efeitos visuais: animação dos soldados, clarões, partículas, textos flutuantes e tremor.
// Não afetam as regras; só reagem a elas.

import { N } from '../net/formations.js';
import { K } from './theme.js';
import { fxRng } from '../engine/random.js';

export const fx = {
  cellD: new Float32Array(N),   // estado exibido de cada neurônio (interpola até v)
  flash: new Float32Array(N),   // clarão nos neurônios atingidos
  orderFlash: [0, 0, 0],        // brilho do cartão da ordem dada
  particles: [], floats: [],
  shake: 0
};

export function resetEffects(v) {
  for (let i = 0; i < N; i++) fx.cellD[i] = v[i];
  fx.particles = []; fx.floats = [];
  fx.shake = 0;
}

export function flashOrder(k) { fx.orderFlash[k] = 1; }
export function flashCells(indices) { for (const i of indices) fx.flash[i] = 1; }

// Explosão no ponto de impacto (col, row na grade da tropa), em pixels do layout atual.
export function impactFx(L, col, row, grade, hit) {
  const { troop, s } = L;
  const x = troop.x + col * troop.pitch + troop.cell / 2, y = troop.y + row * troop.pitch;
  if (grade === 'Erro') fx.shake = 9 * s;
  for (let k = 0; k < (hit ? 22 : 10); k++) {
    const a = -Math.PI * fxRng.next(), sp = (60 + fxRng.next() * 220) * s;
    fx.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 420 * s, size: 4 * s,
      life: 0.6 + fxRng.next() * 0.4, c: hit ? (fxRng.next() < 0.5 ? K.red : K.ink) : K.gold });
  }
  fx.floats.push({ text: grade, x, y: troop.y - 14 * s, rise: 28 * s, size: 20 * s, life: 1,
    c: grade === 'Erro' ? K.red : grade === 'Bom' ? K.soft : K.gold });
}

export function updateEffects(dt, v) {
  for (let i = 0; i < N; i++) {
    fx.cellD[i] += (v[i] - fx.cellD[i]) * Math.min(1, dt * 14);
    fx.flash[i] = Math.max(0, fx.flash[i] - dt * 2.2);
  }
  for (let t = 0; t < 3; t++) fx.orderFlash[t] = Math.max(0, fx.orderFlash[t] - dt * 3);
  for (const p of fx.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.life -= dt; }
  fx.particles = fx.particles.filter(p => p.life > 0);
  for (const fl of fx.floats) { fl.y -= fl.rise * dt; fl.life -= dt * 0.9; }
  fx.floats = fx.floats.filter(fl => fl.life > 0);
  fx.shake = Math.max(0, fx.shake - dt * 30);
}
