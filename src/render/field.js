// Campo central: rota até Recife, terreno rolando, ameaças descendo e a tropa (o estado da rede).

import { X } from '../engine/canvas.js';
import { K, f } from './theme.js';
import { GX, GY, GW, PITCH, CELL, FIELD_TOP } from './layout.js';
import { text } from './primitives.js';
import { fx } from './effects.js';
import { N, SIDE, PATTERNS, ENEMIES } from '../net/formations.js';
import { SEGMENTS, segmentAt, distanceAt } from '../game/route.js';
import { isVisible, travelTime, visibleWindow } from '../game/spawner.js';

const FX0 = 410, FY0 = 40, FW = 460, FH = 640;   // retângulo do campo
const SCROLL = 34;                                // pixels de cenário por unidade de distância

// Terreno: curvas de nível dos montes num ladrilho que se repete na vertical.
const TILE_H = 620;
const terrain = document.createElement('canvas');
terrain.width = FW; terrain.height = TILE_H;
(function drawTerrain() {
  const t = terrain.getContext('2d');
  t.strokeStyle = 'rgba(110,97,80,0.22)'; t.lineWidth = 1;
  const hills = [[90, 120, 1.0], [370, 210, 0.8], [160, 390, 0.6], [330, 520, 0.7]];
  for (const [hx, hy, s] of hills) for (const dy of [-TILE_H, 0, TILE_H]) for (let r = 18; r < 170 * s; r += 13) {
    t.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.12) {
      const rr = r * (1 + 0.12 * Math.sin(a * 3 + hx) + 0.06 * Math.sin(a * 5 + hy));
      const px = hx + Math.cos(a) * rr * 1.25, py = hy + dy + Math.sin(a) * rr * 0.8;
      a === 0 ? t.moveTo(px, py) : t.lineTo(px, py);
    }
    t.stroke();
  }
})();

// Ritmo de entrada/saída de um trecho (0..1), para os efeitos do terreno aparecerem suaves.
function presence(t, terrainId) {
  let a = 0;
  for (const s of SEGMENTS) if (s.terrain === terrainId) {
    const k = Math.min(t - s.from + 0.6, s.to - t + 0.6) / 0.6;
    a = Math.max(a, Math.max(0, Math.min(1, k)));
  }
  return a;
}

function drawTerrain(scroll) {
  const off = scroll % TILE_H;
  X.drawImage(terrain, FX0, FY0 + 10 + off - TILE_H);
  X.drawImage(terrain, FX0, FY0 + 10 + off);
}

// Mangue: lâminas de lama e água rasa correndo com o cenário.
function drawMangue(scroll, a) {
  if (a <= 0) return;
  X.globalAlpha = a;
  X.fillStyle = 'rgba(79,107,46,0.07)'; X.fillRect(FX0, FY0, FW, FH);
  X.strokeStyle = K.blueSoft; X.lineWidth = 1.4;
  for (let k = 0; k < 16; k++) {
    const y = FY0 + ((k * 47 + scroll * 1.0) % FH);
    const x0 = FX0 + 20 + ((k * 131) % 300);
    X.beginPath();
    for (let x = 0; x <= 120; x += 6) X.lineTo(x0 + x, y + Math.sin(x / 14 + k) * 2.2);
    X.stroke();
  }
  X.lineWidth = 1; X.globalAlpha = 1;
}

// Mata fechada: folhagem cobrindo a parte de cima do campo (onde o inimigo ainda não aparece).
function drawFoliage(scroll, a, edgeY) {
  if (a <= 0) return;
  const top = FY0 + 1, h = (edgeY - top) * a;
  X.save();
  X.beginPath(); X.rect(FX0 + 1, top, FW - 2, h + 22); X.clip();
  X.fillStyle = '#5E7340'; X.fillRect(FX0, top, FW, h);
  const tones = ['#4F6B2E', '#6D8450', '#3F5726', '#7E9160'];
  for (let row = 0; row < 7; row++) for (let k = 0; k < 9; k++) {
    const x = FX0 - 10 + k * 56 + (row % 2) * 28;
    const y = top + h - 8 - row * 26 + ((scroll * 0.6) % 26);
    X.fillStyle = tones[(row * 3 + k) % 4];
    X.beginPath(); X.ellipse(x, y, 34, 17, ((k + row) % 3 - 1) * 0.35, 0, Math.PI * 2); X.fill();
  }
  // borda recortada de folhas
  X.fillStyle = '#4F6B2E';
  for (let k = 0; k < 16; k++) {
    const x = FX0 + k * 30 + 8, y = top + h - 2 + (k % 3) * 4;
    X.beginPath(); X.ellipse(x, y, 17, 9, (k % 2 ? 0.4 : -0.4), 0, Math.PI * 2); X.fill();
  }
  X.restore();
}

function threatY(th, t) {
  const p = Math.max(0, Math.min(1, (t - th.t0) / (th.t1 - th.t0)));
  return FIELD_TOP + (GY - FIELD_TOP - 8) * p;
}

function drawThreat(th, t) {
  if (!isVisible(th, t)) return;                 // escondido na mata
  const fade = Math.min(1, (t - th.visibleFrom) / 0.08);
  const x = GX + th.col * PITCH + CELL / 2, y = threatY(th, t);
  X.save(); X.translate(x, y); X.globalAlpha = fade;
  X.fillStyle = K.blue; X.strokeStyle = K.blue;
  if (th.type === 0) {            // granadeiros: cunha de chevrons
    for (let k = 0; k < 3; k++) {
      X.beginPath(); X.moveTo(-18, -26 + k * 10); X.lineTo(0, -12 + k * 10); X.lineTo(18, -26 + k * 10);
      X.lineTo(18, -20 + k * 10); X.lineTo(0, -6 + k * 10); X.lineTo(-18, -20 + k * 10); X.closePath(); X.fill();
    }
  } else if (th.type === 1) {     // mosqueteiros: bloco de fileiras
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) X.fillRect(-26 + c * 9, -24 + r * 9, 6, 6);
  } else {                        // artilharia: bala com rastro
    X.globalAlpha = 0.25 * fade;
    for (let k = 1; k < 5; k++) { X.beginPath(); X.arc(0, -k * 11, 9 - k * 1.5, 0, Math.PI * 2); X.fill(); }
    X.globalAlpha = fade; X.beginPath(); X.arc(0, 0, 10, 0, Math.PI * 2); X.fill();
  }
  X.font = f(12, 400, true); X.textAlign = 'center'; X.fillStyle = K.blue;
  X.fillText(ENEMIES[th.type], 0, 22);
  X.restore();
}

function drawTroop(target) {
  const tgt = PATTERNS[target];
  for (let i = 0; i < N; i++) {
    const r = (i / SIDE) | 0, c = i % SIDE, x = GX + c * PITCH, y = GY + r * PITCH;
    if (tgt[i] > 0) { X.strokeStyle = 'rgba(176,128,42,0.55)'; X.strokeRect(x - 1.5, y - 1.5, CELL + 3, CELL + 3); }
    const d = (fx.cellD[i] + 1) / 2;              // 0 = vazio, 1 = soldado
    X.fillStyle = 'rgba(35,30,24,0.10)'; X.fillRect(x + CELL / 2 - 2, y + CELL / 2 - 2, 4, 4);
    if (d > 0.02) {
      const s = CELL * d, o = (CELL - s) / 2;
      X.fillStyle = K.red; X.fillRect(x + o, y + o, s, s);
      X.fillStyle = K.redDark; X.fillRect(x + o, y + o + s * 0.78, s, s * 0.22);
    }
    if (fx.flash[i] > 0) { X.fillStyle = `rgba(239,231,212,${fx.flash[i] * 0.85})`; X.fillRect(x, y, CELL, CELL); }
  }
}

// Cabeçalho: barra de progresso do Boqueirão até Recife, com os trechos marcados.
function drawRoute(game) {
  const x0 = 486, x1 = 794, y = 50, w = x1 - x0;
  X.fillStyle = K.paper; X.fillRect(FX0 + 1, FY0 + 1, FW - 2, 33);
  const span = distanceAt(SEGMENTS[SEGMENTS.length - 1].to);
  for (const s of SEGMENTS) {
    const a = x0 + w * distanceAt(s.from) / span, b = x0 + w * distanceAt(s.to) / span;
    X.fillStyle = s.terrain === 'mata' ? 'rgba(79,107,46,0.30)' : s.terrain === 'mangue' ? K.blueSoft : 'rgba(110,97,80,0.16)';
    X.fillRect(a, y, b - a, 7);
    if (s.from > 0) { X.fillStyle = K.line; X.fillRect(Math.round(a), y - 2, 1, 11); }
  }
  X.fillStyle = K.red; X.fillRect(x0, y, w * game.progress, 7);
  X.strokeStyle = K.line; X.strokeRect(x0 + 0.5, y + 0.5, w - 1, 6);
  const mx = x0 + w * game.progress;
  X.fillStyle = K.ink; X.beginPath(); X.moveTo(mx, y - 1); X.lineTo(mx - 5, y - 7); X.lineTo(mx + 5, y - 7); X.closePath(); X.fill();
  text('Boqueirão', x0 - 8, y + 7, f(12, 400, true), K.soft, 'right');
  text('Recife', x1 + 8, y + 7, f(12, 700), K.ink, 'left');
  const seg = game.mode === 'play' || game.mode === 'over' || game.mode === 'win' ? segmentAt(game.t) : SEGMENTS[0];
  text(seg.name, 640, y + 21, f(12, 400, true), K.soft, 'center');
}

// Faixa breve com o nome do trecho ao entrar nele.
function drawSegmentBanner(game) {
  if (game.mode !== 'play' || !game.segId) return;
  const e = game.t - game.segSince, D = 1.8;
  if (e > D) return;
  const a = Math.min(1, e / 0.2, (D - e) / 0.4);
  const seg = segmentAt(game.t), idx = SEGMENTS.indexOf(seg);
  const y = 118 - (1 - Math.min(1, e / 0.2)) * 12;   // no alto do campo, onde a ameaça ainda está longe
  X.globalAlpha = a;
  X.fillStyle = K.paper; X.fillRect(FX0 + 30, y - 34, FW - 60, 54);
  X.strokeStyle = K.ink; X.strokeRect(FX0 + 30.5, y - 33.5, FW - 61, 53);
  X.strokeStyle = K.faint; X.strokeRect(FX0 + 35.5, y - 28.5, FW - 71, 43);
  text(`Trecho ${idx + 1} de ${SEGMENTS.length}`, 640, y - 14, f(11, 700), K.soft, 'center');
  text(seg.name, 640, y + 10, f(26, 400), K.red, 'center');
  X.globalAlpha = 1;
}

export function drawField(game) {
  const t = game.mode === 'play' || game.mode === 'over' || game.mode === 'win' ? game.t : 0;
  const scroll = distanceAt(t) * SCROLL;
  X.fillStyle = K.paper; X.fillRect(FX0, FY0, FW, FH);
  X.save(); X.beginPath(); X.rect(FX0 + 1, FY0 + 1, FW - 2, FH - 2); X.clip();
  drawTerrain(scroll);
  drawMangue(scroll, presence(t, 'mangue'));
  X.restore();

  // linha de impacto
  X.setLineDash([6, 6]); X.strokeStyle = K.gold; X.lineWidth = 1.5;
  X.beginPath(); X.moveTo(GX - 14, GY - 8); X.lineTo(GX + GW + 14, GY - 8); X.stroke(); X.setLineDash([]); X.lineWidth = 1;

  // A folhagem termina onde o inimigo passa a ser visto (fração final do trajeto, no instante atual).
  const tr = travelTime(Math.max(t, 0.01));
  drawFoliage(scroll, presence(t, 'mata'), FIELD_TOP + (GY - FIELD_TOP - 8) * (1 - visibleWindow(tr) / tr) + 6);
  // Ameaças por cima das folhas: as escondidas nem são desenhadas.
  for (const th of game.threats) drawThreat(th, game.t);
  drawTroop(game.target);

  for (const p of fx.particles) { X.globalAlpha = Math.min(1, p.life * 2); X.fillStyle = p.c; X.fillRect(p.x - 2, p.y - 2, 4, 4); }
  X.globalAlpha = 1;
  for (const fl of fx.floats) { X.globalAlpha = Math.min(1, fl.life * 1.5); text(fl.text, fl.x, fl.y, f(20, 700, true), fl.c, 'center'); }
  X.globalAlpha = 1;

  drawRoute(game);
  drawSegmentBanner(game);
  X.strokeStyle = K.line; X.strokeRect(FX0 + 0.5, FY0 + 0.5, FW - 1, FH - 1);
}
