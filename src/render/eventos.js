// Visual dos eventos da batalha (skill arte-guararapes, seção 9) e os caranguejos do mangue.
// Tudo é função do tempo de jogo e do início do evento (pausa congela; capturas são determinísticas)
// e nada daqui é lido pelas regras. As peças grandes ficam só nas margens do campo, fora da faixa
// das pistas por onde as ameaças descem.

import { C } from '../art/paleta.js';
import { pintar } from '../art/sprites.js';
import { EVENTS } from '../game/events.js';
import { FAIXAS, geometria } from './cenario.js';
import { menosEfeitos } from './qualidade.js';

// Faixa horizontal das pistas: da coluna 1 à 8, com meia artilharia de cada lado.
export function faixaPistas(L) {
  const T = L.troop, x = c => T.x + c * T.pitchX + T.cell / 2;
  return [x(1) - T.artilleryW / 2, x(8) + T.artilleryW / 2];
}

// Tamanhos das peças de margem (o pacote de arte prepara cada uma nesse tamanho).
export function pecas(L) {
  const [x0, x1] = faixaPistas(L), f = L.field;
  const margem = Math.min(x0 - f.x, f.x + f.w - x1);
  return {
    margem,
    sol: Math.min(margem - 12 * L.s, 104 * L.s),
    marca: Math.min(margem * 0.45, 0.62 * L.troop.enemyW),
    fugitivo: 0.62 * L.troop.enemyW,
    caranguejo: 0.8 * L.troop.soldierW,
    nuvem: 0.5 * f.w
  };
}

const fade = (ev, t, d = 0.8) => Math.max(0, Math.min(1, (t - ev.start) / d, (ev.end - t) / d));
const hash = n => { let h = Math.imul(n ^ 0x9e3779b9, 2654435761) >>> 0; h ^= h >>> 15; return (Math.imul(h, 2246822519) >>> 0) / 4294967296; };

// Caixas (x, y, w, h) das peças de margem visíveis agora (para o teste de "nada nas pistas").
export const caixas = [];

// ---------------- Antes das ameaças ----------------
// Sol escaldante: luz quente chapada (ocre em multiply) sobre o chão.
export function luzDoSol(X, L, game) {
  const ev = game.event;
  if (!ev || ev.kind !== 'sol') return;
  const a = fade(ev, game.t);
  if (a <= 0) return;
  const f = L.field;
  X.save(); X.globalCompositeOperation = 'multiply'; X.globalAlpha = 0.26 * a;
  X.fillStyle = C.ocre; X.fillRect(f.x, f.y, f.w, f.h);
  X.restore();
}

// Fumaça de pólvora: véu leve de papel sombra e nuvens em espiral à deriva (por baixo das ameaças).
export function nuvensDeFumaca(X, L, game, pk) {
  const ev = game.event;
  if (!ev || !EVENTS[ev.kind].smoke) return;
  const a = fade(ev, game.t), f = L.field;
  if (a <= 0) return;
  X.save();
  X.globalAlpha = 0.22 * a; X.fillStyle = C.sombra; X.fillRect(f.x, f.y, f.w, f.h);
  if (pk && pk.nuvem) {
    const img = pk.nuvem, cw = img.w0, ch = img.h0, n = menosEfeitos() ? 3 : 5, e = game.t - ev.start;
    for (let k = 0; k < n; k++) {
      const dir = k % 2 ? 1 : -1, vel = (10 + 4 * k) * L.s;
      const span = f.w + cw;
      const x = f.x - cw / 2 + ((((k * 0.37 * span + dir * e * vel) % span) + span) % span) - cw / 2;
      const y = L.laneTop + (L.impactY - L.laneTop) * (0.05 + 0.2 * k) - ch / 2;
      X.globalAlpha = 0.5 * a;
      pintar(X, img, x, y, cw);
    }
  }
  X.restore();
}

// Caranguejos do mangue: parados no chão até a tropa chegar perto; então correm de lado, para
// longe do centro, e saem do campo. Posição só em função do tempo (via distância percorrida).
const CARANGUEJOS = (() => {
  const m = FAIXAS.find(f => f.cen === 'mangue'), out = [];
  for (let d = m.d0 + 1.2, k = 0; d < m.d1 - 0.8; d += 1.0, k++) out.push({ d, u: 0.07 + 0.86 * hash(k + 101), fase: hash(k + 7) });
  return out;
})();
export function caranguejos(X, L, game, t, pk) {
  if (!pk || !pk.caranguejo) return;
  const g = geometria(L, t), f = L.field, w = pecas(L).caranguejo, gatilho = L.troop.y - 2.2 * L.troop.pitch;
  const cx = f.x + f.w / 2;
  for (const c of CARANGUEJOS) {
    const y = g.yDe(c.d);
    if (y < f.y - 20 || y > f.y + f.h + 20) continue;
    let x = f.x + c.u * f.w, quadro = 0;
    if (y > gatilho) {
      const dir = x < cx || (x === cx && c.fase < 0.5) ? -1 : 1, corre = y - gatilho;
      x += dir * corre * 3.4;
      quadro = Math.floor(corre / 5) % 2;
    } else quadro = Math.floor((t * 1.5 + c.fase * 4)) % 2;
    if (x < f.x - w || x > f.x + f.w + w) continue;
    const img = pk.caranguejo[quadro];
    pintar(X, img, x - w / 2, y - w * img.h0 / img.w0 / 2, w);
  }
}

// ---------------- Por cima, só nas margens ----------------
export function pecasDeMargem(X, L, game, pk) {
  caixas.length = 0;
  const ev = game.event;
  if (!ev || !pk) return;
  const t = game.t, a = fade(ev, t, 0.5), f = L.field, P = pecas(L), [x0, x1] = faixaPistas(L);
  if (a <= 0) return;
  X.save();
  if (ev.kind === 'sol' && pk.sol) {   // sol de cordel no canto de cima à esquerda, girando devagar
    const w = P.sol, cx = f.x + (x0 - f.x) / 2, cy = L.strip.h + 8 * L.s + w / 2;
    X.globalAlpha = a;
    X.translate(cx, cy); X.rotate(menosEfeitos() ? 0 : t * 0.25);
    pintar(X, pk.sol, -w / 2, -w / 2, w);
    caixas.push({ id: 'sol', x: cx - w / 2, y: cy - w / 2, w, h: w });   // redondo: girar não sai do círculo
  } else if (ev.kind === 'schkoppe' && pk.marca) {   // flâmula da WIC no canto de cima à direita
    const img = pk.marca, w = P.marca, h = w * img.h0 / img.w0;
    const bx = x1 + (f.x + f.w - x1) / 2 - w / 3, by = L.strip.h + 10 * L.s + h;
    X.globalAlpha = a * 0.95;
    X.translate(bx, by); X.rotate(0.05 * Math.sin(t * 2.3));
    pintar(X, img, -w * 0.21, -h, w);
    caixas.push({ id: 'marca', x: bx - w * 0.25, y: by - h - 2, w: w * 1.05, h: h + 4 });
  } else if (ev.kind === 'mercenarios' && pk.fugitivo) {   // vultos holandeses correndo para fora
    const w = P.fugitivo, e = t - ev.start, n = Math.floor((e - 0.6) / 2.5);
    for (let i = Math.max(0, n - 2); i <= n; i++) for (let j = 0; j < 2; j++) {
      const id = i * 2 + j, ti = 0.6 + 2.5 * i + j * 0.45, age = e - ti;
      if (age < 0) continue;
      const esq = hash(id + 31) < 0.5, vel = (120 + 50 * hash(id + 5)) * L.s;
      const img0 = pk.fugitivo[0], h = w * img0.h0 / img0.w0;
      const yy = L.laneTop + (L.impactY - L.laneTop) * (0.15 + 0.6 * hash(id + 17)) - age * 14 * L.s;
      const xi = esq ? x0 - w / 2 - 2 : x1 + w / 2 + 2, x = xi + (esq ? -1 : 1) * vel * age;
      if (x < f.x - w || x > f.x + f.w + w) continue;
      const img = pk.fugitivo[Math.floor(age / 0.12) % 2];
      X.save(); X.globalAlpha = a * Math.min(1, age / 0.15);
      X.translate(x, yy - Math.abs(Math.sin(age * 26)) * 1.5 * L.s);
      if (esq) X.scale(-1, 1);
      pintar(X, img, -w / 2, -h, w);
      X.restore();
      caixas.push({ id: 'fugitivo', x: x - w / 2, y: yy - h, w, h });
    }
  }
  X.restore();
}
