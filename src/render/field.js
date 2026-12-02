// Campo central: rota até Recife, terreno rolando, ameaças descendo e a tropa (o estado da rede).
// Tudo vem do layout (L): o campo ocupa a altura toda da janela.

import { X, makeCanvas } from './ctx.js';
import { K, f } from './theme.js';
import { text, setBlock } from './primitives.js';
import { fx } from './effects.js';
import { N, SIDE, PATTERNS, ENEMIES } from '../net/formations.js';
import { SEGMENTS, segmentAt, distanceAt } from '../game/route.js';
import { isVisible, isTypeKnown, travelTime, visibleWindow } from '../game/spawner.js';
import { EVENTS } from '../game/events.js';

const SCROLL = 34;   // pixels de cenário por unidade de distância (na escala s = 1)

// Terreno: curvas de nível num ladrilho que se repete na vertical,
// redesenhado na largura real do campo para as linhas ficarem nítidas.
const BASE_W = 460, BASE_H = 620;
let terrain = null;
function terrainFor(w, DPR) {
  if (terrain && terrain.w === w && terrain.DPR === DPR) return terrain;
  const z = w / BASE_W, th = BASE_H * z;
  const c = makeCanvas(Math.max(1, Math.round(w * DPR)), Math.max(1, Math.round(th * DPR)));
  const t = c.getContext('2d');
  t.setTransform(DPR * z, 0, 0, DPR * z, 0, 0);
  t.strokeStyle = 'rgba(110,97,80,0.22)'; t.lineWidth = 1 / z;
  const hills = [[90, 120, 1.0], [370, 210, 0.8], [160, 390, 0.6], [330, 520, 0.7]];
  for (const [hx, hy, s] of hills) for (const dy of [-BASE_H, 0, BASE_H]) for (let r = 18; r < 170 * s; r += 13) {
    t.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.12) {
      const rr = r * (1 + 0.12 * Math.sin(a * 3 + hx) + 0.06 * Math.sin(a * 5 + hy));
      const px = hx + Math.cos(a) * rr * 1.25, py = hy + dy + Math.sin(a) * rr * 0.8;
      a === 0 ? t.moveTo(px, py) : t.lineTo(px, py);
    }
    t.stroke();
  }
  terrain = { c, w, th, DPR };
  return terrain;
}

// Ritmo de entrada/saída de um trecho (0..1), para os efeitos do terreno aparecerem suaves.
function presence(t, terrainId) {
  let a = 0;
  for (const s of SEGMENTS) if (s.terrain === terrainId) {
    const k = Math.min(t - s.from + 0.6, s.to - t + 0.6) / 0.6;
    a = Math.max(a, Math.max(0, Math.min(1, k)));
  }
  return a;
}

function drawTerrain(L, scroll) {
  const { field } = L, tr = terrainFor(field.w, L.DPR);
  let y = field.y + (scroll % tr.th) - tr.th;
  for (; y < field.y + field.h; y += tr.th) X.drawImage(tr.c, field.x, y, tr.w, tr.th);
}

// Mangue: lâminas de lama e água rasa correndo com o cenário.
function drawMangue(L, scroll, a) {
  if (a <= 0) return;
  const { field, s } = L, z = field.w / BASE_W;
  X.globalAlpha = a;
  X.fillStyle = 'rgba(79,107,46,0.07)'; X.fillRect(field.x, field.y, field.w, field.h);
  X.strokeStyle = K.blueSoft; X.lineWidth = 1.4 * s;
  const n = Math.ceil(field.h / (47 * s));
  for (let k = 0; k < n; k++) {
    const y = field.y + ((k * 47 * s + scroll) % field.h);
    const x0 = field.x + (20 + ((k * 131) % 300)) * z;
    X.beginPath();
    for (let x = 0; x <= 120 * z; x += 6 * z) X.lineTo(x0 + x, y + Math.sin(x / (14 * z) + k) * 2.2 * s);
    X.stroke();
  }
  X.lineWidth = 1; X.globalAlpha = 1;
}

// Mata fechada: folhagem cobrindo a parte de cima do campo (onde o inimigo ainda não aparece).
function drawFoliage(L, scroll, a, edgeY) {
  if (a <= 0) return;
  const { field, s } = L, top = field.y, h = (edgeY - top) * a, z = field.w / BASE_W;
  X.save();
  X.beginPath(); X.rect(field.x, top, field.w, h + 22 * s); X.clip();
  X.fillStyle = '#5E7340'; X.fillRect(field.x, top, field.w, h);
  const tones = ['#4F6B2E', '#6D8450', '#3F5726', '#7E9160'];
  const rows = Math.ceil(h / (26 * s)) + 1, cols = Math.ceil(field.w / (56 * z)) + 2;
  for (let row = 0; row < rows; row++) for (let k = 0; k < cols; k++) {
    const x = field.x - 10 * z + k * 56 * z + (row % 2) * 28 * z;
    const y = top + h - 8 * s - row * 26 * s + ((scroll * 0.6) % (26 * s));
    X.fillStyle = tones[(row * 3 + k) % 4];
    X.beginPath(); X.ellipse(x, y, 34 * z, 17 * s, ((k + row) % 3 - 1) * 0.35, 0, Math.PI * 2); X.fill();
  }
  X.fillStyle = '#4F6B2E';
  const edge = Math.ceil(field.w / (30 * z)) + 1;
  for (let k = 0; k < edge; k++) {
    const x = field.x + k * 30 * z + 8 * z, y = top + h - 2 * s + (k % 3) * 4 * s;
    X.beginPath(); X.ellipse(x, y, 17 * z, 9 * s, (k % 2 ? 0.4 : -0.4), 0, Math.PI * 2); X.fill();
  }
  X.restore();
}

const threatX = (L, th) => L.troop.x + th.col * L.troop.pitch + L.troop.cell / 2;
function threatY(L, th, t) {
  const p = Math.max(0, Math.min(1, (t - th.t0) / (th.t1 - th.t0)));
  return L.laneTop + (L.impactY - L.laneTop) * p;
}

function drawThreat(L, th, t) {
  if (!isVisible(th, t)) return;                 // escondido na mata
  const fade = Math.min(1, (t - th.visibleFrom) / 0.08);
  if (!isTypeKnown(th, t)) { drawShape(L, th, t, fade); return; }   // fumaça: só o vulto
  X.save(); X.translate(threatX(L, th), threatY(L, th, t)); X.scale(L.s, L.s); X.globalAlpha = fade;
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
  X.restore();
  X.globalAlpha = fade;
  text(ENEMIES[th.type], threatX(L, th), threatY(L, th, t) + 22 * L.s, f(12 * L.s, 400, true), K.blue, 'center');
  X.globalAlpha = 1;
}

// Vulto na fumaça: dá para ver que algo vem, mas não o tipo.
function drawShape(L, th, t, fade) {
  const x = threatX(L, th), y = threatY(L, th, t);
  X.save(); X.translate(x, y); X.scale(L.s, L.s); X.globalAlpha = 0.55 * fade;
  X.fillStyle = '#6E6A66';
  for (const [dx, dy, r] of [[-12, -10, 11], [10, -12, 10], [0, -2, 13], [-6, -22, 8], [8, -24, 7]]) {
    X.beginPath(); X.arc(dx, dy, r, 0, Math.PI * 2); X.fill();
  }
  X.restore();
  X.globalAlpha = 0.8 * fade;
  text('?', x, y + 22 * L.s, f(14 * L.s, 700), K.soft, 'center');
  X.globalAlpha = 1;
}

// Fumaça de pólvora: véu cinza sobre o campo enquanto o evento dura.
function drawSmoke(L, game, scroll) {
  const ev = game.event;
  if (!ev || !EVENTS[ev.kind].smoke) return;
  const a = Math.max(0, Math.min(1, (game.t - ev.start) / 0.8, (ev.end - game.t) / 0.8));
  const { field, s } = L;
  X.fillStyle = `rgba(150,144,138,${0.28 * a})`; X.fillRect(field.x, field.y, field.w, field.h);
  X.fillStyle = `rgba(120,115,110,${0.16 * a})`;
  for (let k = 0; k < 9; k++) {
    const cx = field.x + field.w * ((k * 0.37 + scroll / 2000) % 1), cy = L.laneTop + (L.impactY - L.laneTop) * ((k * 0.61) % 1);
    X.beginPath(); X.ellipse(cx, cy, 90 * s, 34 * s, 0, 0, Math.PI * 2); X.fill();
  }
}

// Anúncio de evento, logo abaixo do aviso de trecho.
function drawEventBanner(L, game) {
  const ev = game.event;
  if (game.mode !== 'play' || !ev) return;
  const e = game.t - ev.start, D = 2.4;
  if (e > D) return;
  const E = EVENTS[ev.kind], { eventBanner: b, s } = L, against = E.side === 'contra';
  X.globalAlpha = Math.min(1, e / 0.2, (D - e) / 0.4);
  X.fillStyle = against ? K.ink : K.paper; X.fillRect(b.x, b.y, b.w, b.h);
  X.strokeStyle = against ? K.red : K.green; X.lineWidth = 2; X.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2); X.lineWidth = 1;
  text(E.name, b.x + b.w / 2, b.y + 24 * s, f(22 * s, 700), against ? K.paper : K.green, 'center');
  text(E.line, b.x + b.w / 2, b.y + 42 * s, f(12 * s, 400, true), against ? K.paper : K.soft, 'center');
  X.globalAlpha = 1;
}

function drawTroop(L, target) {
  const tgt = PATTERNS[target], { troop } = L, P = troop.pitch, CELL = troop.cell, dot = Math.max(2, 4 * L.s * 0.6);
  for (let i = 0; i < N; i++) {
    const r = (i / SIDE) | 0, c = i % SIDE, x = troop.x + c * P, y = troop.y + r * P;
    if (tgt[i] > 0) { X.strokeStyle = 'rgba(176,128,42,0.55)'; X.strokeRect(x - 1.5, y - 1.5, CELL + 3, CELL + 3); }
    const d = (fx.cellD[i] + 1) / 2;              // 0 = vazio, 1 = soldado
    X.fillStyle = 'rgba(35,30,24,0.10)'; X.fillRect(x + CELL / 2 - dot / 2, y + CELL / 2 - dot / 2, dot, dot);
    if (d > 0.02) {
      const s = CELL * d, o = (CELL - s) / 2;
      X.fillStyle = K.red; X.fillRect(x + o, y + o, s, s);
      X.fillStyle = K.redDark; X.fillRect(x + o, y + o + s * 0.78, s, s * 0.22);
    }
    if (fx.flash[i] > 0) { X.fillStyle = `rgba(239,231,212,${fx.flash[i] * 0.85})`; X.fillRect(x, y, CELL, CELL); }
  }
}

// Faixa fina no topo do campo: progresso do Boqueirão até Recife, com os trechos marcados.
function drawRoute(L, game) {
  const { strip, s } = L;
  X.fillStyle = 'rgba(239,231,212,0.92)'; X.fillRect(strip.x, strip.y, strip.w, strip.h);
  X.fillStyle = K.line; X.fillRect(strip.x, strip.y + strip.h - 1, strip.w, 1);
  const x0 = strip.x + 86 * s, x1 = strip.x + strip.w - 64 * s, w = x1 - x0;
  const y = strip.y + strip.h / 2 - 3 * s, bh = 6 * s;
  const span = distanceAt(SEGMENTS[SEGMENTS.length - 1].to);
  for (const sg of SEGMENTS) {
    const a = x0 + w * distanceAt(sg.from) / span, b = x0 + w * distanceAt(sg.to) / span;
    X.fillStyle = sg.terrain === 'mata' ? 'rgba(79,107,46,0.30)' : sg.terrain === 'mangue' ? K.blueSoft : 'rgba(110,97,80,0.16)';
    X.fillRect(a, y, b - a, bh);
    if (sg.from > 0) { X.fillStyle = K.line; X.fillRect(Math.round(a), y - 2 * s, 1, bh + 4 * s); }
  }
  X.fillStyle = K.red; X.fillRect(x0, y, w * game.progress, bh);
  X.strokeStyle = K.line; X.strokeRect(x0 + 0.5, y + 0.5, w - 1, bh - 1);
  const mx = x0 + w * game.progress;
  X.fillStyle = K.ink; X.beginPath(); X.moveTo(mx, y - 1); X.lineTo(mx - 4 * s, y - 6 * s); X.lineTo(mx + 4 * s, y - 6 * s); X.closePath(); X.fill();
  text('Boqueirão', x0 - 8 * s, y + bh, f(12 * s, 400, true), K.soft, 'right');
  text('Recife', x1 + 8 * s, y + bh, f(12 * s, 700), K.ink, 'left');
}

// Aviso breve com o nome do trecho, no terço central do campo.
function drawSegmentBanner(L, game) {
  if (game.mode !== 'play' || !game.segId) return;
  const e = game.t - game.segSince, D = 1.8;
  if (e > D) return;
  const { banner: b, s } = L;
  const a = Math.min(1, e / 0.2, (D - e) / 0.4);
  const seg = segmentAt(game.t), idx = SEGMENTS.indexOf(seg);
  const dy = -(1 - Math.min(1, e / 0.2)) * 12 * s;
  X.globalAlpha = a;
  X.fillStyle = K.paper; X.fillRect(b.x, b.y + dy, b.w, b.h);
  X.strokeStyle = K.ink; X.strokeRect(b.x + 0.5, b.y + dy + 0.5, b.w - 1, b.h - 1);
  X.strokeStyle = K.faint; X.strokeRect(b.x + 5.5, b.y + dy + 5.5, b.w - 11, b.h - 11);
  text(`Trecho ${idx + 1} de ${SEGMENTS.length}`, b.x + b.w / 2, b.y + dy + 20 * s, f(11 * s, 700), K.soft, 'center');
  text(seg.name, b.x + b.w / 2, b.y + dy + 44 * s, f(26 * s, 400), K.red, 'center');
  X.globalAlpha = 1;
}

export function drawField(L, game) {
  const { field, s } = L;
  const t = game.mode === 'play' || game.mode === 'over' || game.mode === 'win' ? game.t : 0;
  const scroll = distanceAt(t) * SCROLL * s;
  setBlock(field);
  X.fillStyle = K.paper; X.fillRect(field.x, field.y, field.w, field.h);
  X.save(); X.beginPath(); X.rect(field.x, field.y, field.w, field.h); X.clip();
  drawTerrain(L, scroll);
  drawMangue(L, scroll, presence(t, 'mangue'));

  // linha de impacto
  const { troop } = L;
  X.setLineDash([6 * s, 6 * s]); X.strokeStyle = K.gold; X.lineWidth = 1.5;
  X.beginPath(); X.moveTo(troop.x - 14 * s, L.impactY); X.lineTo(troop.x + troop.w + 14 * s, L.impactY); X.stroke();
  X.setLineDash([]); X.lineWidth = 1;

  // A folhagem termina onde o inimigo passa a ser visto (fração final do trajeto, no instante atual).
  const tr = travelTime(Math.max(t, 0.01));
  drawFoliage(L, scroll, presence(t, 'mata'), L.laneTop + (L.impactY - L.laneTop) * (1 - visibleWindow(tr) / tr) + 6 * s);
  drawSmoke(L, game, scroll);
  // Ameaças por cima das folhas: as escondidas nem são desenhadas.
  for (const th of game.threats) drawThreat(L, th, game.t);
  drawTroop(L, game.target);

  for (const p of fx.particles) {
    X.globalAlpha = Math.min(1, p.life * 2); X.fillStyle = p.c;
    X.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  X.globalAlpha = 1;
  for (const fl of fx.floats) { X.globalAlpha = Math.min(1, fl.life * 1.5); text(fl.text, fl.x, fl.y, f(fl.size, 700, true), fl.c, 'center'); }
  X.globalAlpha = 1;

  drawRoute(L, game);
  drawSegmentBanner(L, game);
  drawEventBanner(L, game);
  X.restore();
  X.strokeStyle = K.line; X.strokeRect(field.x + 0.5, field.y + 0.5, field.w - 1, field.h - 1);
  setBlock(null);
}
