// Efeitos visuais: a tropa animada (troop.js), poeira e fumaça em espirais de xilogravura,
// lascas de tinta, carimbos das notas e tremor. Não afetam as regras; só reagem a elas.

import { K } from './theme.js';
import { fxRng } from '../engine/random.js';
import { tropa, ruidoDe } from './troop.js';
import { pacoteArte } from './arte.js';
import { pintar } from '../art/sprites.js';
import { menosEfeitos } from './qualidade.js';

export const fx = {
  orderFlash: [0, 0, 0],        // brilho do cartão da ordem dada
  particles: [],                // lascas de tinta e terra
  puffs: [],                    // poeira e fumaça (sprites em espiral)
  stamps: [],                   // carimbos das notas
  shake: 0
};

// Nova partida (ou estado montado à mão): limpa os efeitos e forma a tropa em v.
export function resetEffects(v, target = 0, seed = 1) {
  fx.particles = []; fx.puffs = []; fx.stamps = [];
  fx.shake = 0;
  tropa.reiniciar(v, target, seed);
}

export function flashOrder(k) { fx.orderFlash[k] = 1; }

// Ponto de impacto (col, row na grade da tropa), em pixels do layout atual.
export const impactPoint = (L, col, row) => [L.troop.x + col * L.troop.pitchX + L.troop.cell / 2, L.troop.y + row * L.troop.pitch];

export function impactFx(L, col, row, grade, hit) {
  const { troop, s, field } = L;
  const [x, y] = impactPoint(L, col, row);
  if (grade === 'Erro') fx.shake = 9 * s;
  const menos = menosEfeitos();   // qualidade nível 1+: metade das lascas, poeira e fumaça
  // poeira (sempre) e fumaça (no Erro), crescendo e sumindo
  const nP = menos ? (hit ? 3 : 2) : (hit ? 5 : 3);
  for (let k = 0; k < nP; k++) {
    const a = -Math.PI * (0.1 + 0.8 * fxRng.next());
    fx.puffs.push({ kind: 'poeira', x: x + (fxRng.next() - 0.5) * 18 * s, y: y + (fxRng.next() - 0.3) * 10 * s,
      vx: Math.cos(a) * 26 * s, vy: Math.sin(a) * 18 * s, rot: (fxRng.next() - 0.5) * 0.6, s0: 0.45 + fxRng.next() * 0.25,
      grow: 0.7, life: 0.75 + fxRng.next() * 0.25, age: 0 });
  }
  if (grade === 'Erro') for (let k = 0; k < (menos ? 1 : 2); k++) {
    fx.puffs.push({ kind: 'fumaca', x: x + (k - 0.5) * 22 * s, y: y - 6 * s, vx: (k - 0.5) * 14 * s, vy: -22 * s,
      rot: (fxRng.next() - 0.5) * 0.4, s0: 0.5, grow: 0.8, life: 1.0, age: 0 });
  }
  // lascas de tinta e terra
  for (let k = 0; k < (menos ? (hit ? 7 : 3) : (hit ? 14 : 6)); k++) {
    const a = -Math.PI * fxRng.next(), sp = (60 + fxRng.next() * 200) * s;
    fx.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 420 * s, size: (2 + fxRng.next() * 2.5) * s,
      rot: fxRng.next() * 6, life: 0.5 + fxRng.next() * 0.4, c: hit ? (fxRng.next() < 0.6 ? K.ink : '#A4532F') : '#A4532F' });
  }
  // carimbo da nota, acima da tropa (nunca na faixa por onde as ameaças entram)
  const cw = 70 * s;
  fx.stamps.push({ grade, x: Math.max(field.x + cw, Math.min(field.x + field.w - cw, x)), y: troop.y - 34 * s,
    rot: (fxRng.next() - 0.5) * 0.22, age: 0, life: 0.9 });
}

// dt em s. v: estado da rede; state: estado da partida (ordem ativa e histórico de m).
export function updateEffects(dt, v, state) {
  tropa.avancar(dt, v, state ? state.target : undefined, state ? ruidoDe(state) : undefined);
  for (let t = 0; t < 3; t++) fx.orderFlash[t] = Math.max(0, fx.orderFlash[t] - dt * 3);
  for (const p of fx.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.life -= dt; }
  fx.particles = fx.particles.filter(p => p.life > 0);
  for (const p of fx.puffs) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 2 * dt; p.vy *= 1 - 2 * dt; p.age += dt; }
  fx.puffs = fx.puffs.filter(p => p.age < p.life);
  for (const st of fx.stamps) st.age += dt;
  fx.stamps = fx.stamps.filter(st => st.age < st.life);
  fx.shake = Math.max(0, fx.shake - dt * 30);
}

// Poeira, fumaça e lascas (por cima da tropa).
export function drawPuffs(X, L) {
  const pk = pacoteArte(L);
  if (pk) for (const p of fx.puffs) {
    const img = p.kind === 'fumaca' ? pk.fumaca : pk.poeira, u = p.age / p.life;
    const sc = p.s0 + p.grow * (1 - (1 - u) * (1 - u)), w = (p.kind === 'fumaca' ? 2.2 : 1.6) * L.troop.soldierW * sc;
    X.save(); X.translate(p.x, p.y); X.rotate(p.rot + u * 0.5);
    X.globalAlpha = Math.min(1, (1 - u) * 1.6);
    pintar(X, img, -w / 2, -w * img.h0 / img.w0 / 2, w);
    X.restore();
  }
  for (const p of fx.particles) {
    X.globalAlpha = Math.min(1, p.life * 2); X.fillStyle = p.c;
    X.save(); X.translate(p.x, p.y); X.rotate(p.rot + p.life * 8);
    X.beginPath(); X.moveTo(-p.size / 2, p.size / 3); X.lineTo(p.size / 2, p.size / 2); X.lineTo(0, -p.size / 2); X.closePath(); X.fill();
    X.restore();
  }
  X.globalAlpha = 1;
}

// Carimbos: batem (de grande e inclinado para o tamanho certo), ficam e somem.
export function drawStamps(X, L) {
  const pk = pacoteArte(L);
  if (!pk) return;
  for (const st of fx.stamps) {
    const img = pk.carimbo[st.grade];
    const e = st.age, bate = Math.min(1, e / 0.09);
    const sc = bate < 1 ? 1.7 - 0.75 * bate : 0.95 + 0.05 * Math.min(1, (e - 0.09) / 0.08);
    const a = bate < 1 ? 0.35 + 0.65 * bate : Math.min(1, (st.life - e) / 0.3);
    X.save(); X.translate(st.x, st.y); X.rotate(st.rot * (1 + (1 - bate) * 1.5)); X.scale(sc, sc);
    X.globalAlpha = Math.max(0, a);
    X.drawImage(img, -img.cssW / 2, -img.cssH / 2, img.cssW, img.cssH);
    X.restore();
  }
  X.globalAlpha = 1;
}
