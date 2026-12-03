// Telas sobrepostas: menu inicial, largada "EMBOSCADA!", pausa, vitória e derrota.

import { X } from './ctx.js';
import { DUR, INTRO_TIME } from '../config.js';
import { LOSS } from '../game/battle.js';
import { K, f } from './theme.js';
import { text } from './primitives.js';
import { MIN_W, MIN_H } from './layout.js';

function card(x, y, w, h) {
  X.fillStyle = K.paper; X.fillRect(x, y, w, h);
  X.strokeStyle = K.ink; X.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  X.strokeStyle = K.faint; X.strokeRect(x + 6.5, y + 6.5, w - 13, h - 13);
}

// Desenho em duas camadas: véus e faixas cobrem a janela inteira (coordenadas reais);
// cartões e textos ficam num quadro virtual 1280×720 centrado e escalado.
let Lc = null, DPRc = 1;
function real() { X.setTransform(DPRc, 0, 0, DPRc, 0, 0); }
function virt() { const o = Lc.overlay; X.setTransform(DPRc * o.s, 0, 0, DPRc * o.s, DPRc * o.ox, DPRc * o.oy); }

function veil(a = 0.9) {
  real();
  X.fillStyle = `rgba(231,221,198,${a})`; X.fillRect(0, 0, Lc.W, Lc.H);
  virt();
}

function drawMenu() {
  veil(); card(340, 150, 600, 420);
  text('Guararapes', 640, 240, f(60, 400), K.ink, 'center');
  text('Uma rede de Hopfield em formação de batalha', 640, 274, f(17, 400, true), K.soft, 'center');
  const L = ['Do Boqueirão até Recife, persiga os holandeses. Dê a ordem certa antes do impacto:',
    'A  Espingarda × granadeiros    S  Facão × mosqueteiros    D  Arco × artilharia',
    'Linha de tiro, cunha e ordem dispersa: a rede precisa de tempo para convergir.',
    'Erros causam ruído e desgastam a memória (os pesos W).',
    'Falsa memória ou memória em 0%: a tropa se perde.  P pausa.  M música.'];
  L.forEach((l, i) => text(l, 640, 330 + i * 30, f(i === 1 ? 15 : 15.5, i === 1 ? 700 : 400), i === 1 ? K.red : K.ink, 'center'));
  text('Espaço para começar', 640, 526, f(20, 700), K.ink, 'center');
}

// Largada: "EMBOSCADA!" ocupando a tela, com um golpe de entrada.
function drawIntro(game) {
  const e = game.introT, T = INTRO_TIME;
  const a = Math.min(1, e / 0.12, (T - e) / 0.25);
  const punch = 1 + 0.35 * Math.max(0, 1 - e / 0.18) ** 2;
  X.globalAlpha = Math.max(0, a);
  const o = Lc.overlay, by = o.oy + 250 * o.s, bh = 190 * o.s, edge = 6 * o.s;
  real();
  X.fillStyle = 'rgba(35,30,24,0.78)'; X.fillRect(0, 0, Lc.W, Lc.H);
  X.fillStyle = K.red; X.fillRect(0, by, Lc.W, bh);
  X.fillStyle = K.redDark; X.fillRect(0, by, Lc.W, edge); X.fillRect(0, by + bh - edge, Lc.W, edge);
  virt();
  X.save(); X.translate(640, 380); X.scale(punch, punch);
  text('EMBOSCADA!', 0, 0, f(150, 700), K.paper, 'center');
  X.restore();
  text('Boqueirão dos Guararapes · 1648', 640, 488, f(22, 400, true), K.paper, 'center');
  X.globalAlpha = 1;
}

// Botões do menu de pausa (coordenadas lógicas), usados também pelo clique.
export const PAUSE_BTNS = [
  { label: 'Continuar', x: 520, y: 330, w: 240, h: 52 },
  { label: 'Reiniciar', x: 520, y: 396, w: 240, h: 52 }
];

function drawPause(game) {
  veil(0.72); card(440, 210, 400, 320);
  text('Pausa', 640, 284, f(48, 400), K.ink, 'center');
  text('a batalha está congelada', 640, 310, f(15, 400, true), K.soft, 'center');
  PAUSE_BTNS.forEach((b, i) => {
    const on = game.pauseSel === i;
    X.fillStyle = on ? K.red : K.panel; X.fillRect(b.x, b.y, b.w, b.h);
    X.strokeStyle = on ? K.redDark : K.line; X.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
    text(b.label, b.x + b.w / 2, b.y + 34, f(22, on ? 700 : 400), on ? K.paper : K.ink, 'center');
  });
  text('P continua  ·  ↑ ↓ e Enter escolhem', 640, 494, f(13, 400, true), K.soft, 'center');
}

function drawResult(game) {
  veil(); card(340, 150, 600, 420);
  const win = game.mode === 'win', L = LOSS[game.loss];
  const title = win ? 'Vitória' : L ? L.title : 'A tropa se desfez';
  text(title, 640, 236, f(title.length > 22 ? 40 : 52, 400), win ? K.green : K.red, 'center');
  text(win ? 'Você perseguiu os holandeses até Recife.' : game.reason, 640, 274, f(17, 400, true), K.soft, 'center');
  text(`${game.score.toLocaleString('pt-BR')} pontos`, 640, 336, f(34, 400), K.ink, 'center');
  const sv = Math.min(game.t, DUR);
  text(`Tempo ${Math.floor(sv / 60)}:${String(Math.floor(sv % 60)).padStart(2, '0')}  ·  ${Math.round(game.progress * 100)}% do caminho até Recife  ·  maior combo ${game.best}`,
    640, 376, f(16, 400), K.soft, 'center');
  text(`Perfeitos ${game.stats.p}  ·  Bons ${game.stats.b}  ·  Erros ${game.stats.e}  ·  Memória ${Math.round(game.integrity * 100)}%`,
    640, 404, f(16, 400), K.soft, 'center');
  if (!win) text(game.loss === 'memoria' ? 'Derrota pelo aprendizado: os pesos se apagaram.' : 'Derrota pela dinâmica: a rede parou fora das memórias.',
    640, 440, f(14, 700), K.ink, 'center');
  text('Espaço para jogar de novo', 640, 510, f(20, 700), K.ink, 'center');
}

// Janela menor que o mínimo legível.
export function drawTooSmall(L, DPR) {
  X.setTransform(DPR, 0, 0, DPR, 0, 0);
  X.fillStyle = K.bg; X.fillRect(0, 0, L.W, L.H);
  const cx = L.W / 2, cy = L.H / 2;
  text('Janela pequena demais', cx, cy - 10, f(28, 400), K.red, 'center');
  text(`Aumente a janela para pelo menos ${MIN_W} × ${MIN_H} ou aperte F para tela cheia.`, cx, cy + 22, f(15, 400, true), K.soft, 'center');
  text(`(agora: ${L.W} × ${L.H})`, cx, cy + 46, f(13, 400), K.soft, 'center');
}

export function drawScreens(L, game, DPR) {
  if (game.mode === 'play' && !game.paused) return;
  Lc = L; DPRc = DPR;
  virt();   // sem tremor
  if (game.mode === 'menu') drawMenu();
  else if (game.mode === 'intro') drawIntro(game);
  else if (game.mode === 'over' || game.mode === 'win') drawResult(game);
  if (game.paused) drawPause(game);
}
