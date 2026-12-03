// Desenha um quadro completo na resolução real da janela.
// No navegador, em três camadas (engine/canvas.js): a base com os painéis (só os blocos que mudaram),
// o campo (todo quadro, com menos pixels no nível 2 de qualidade) e as telas por cima. O tremor do
// golpe move o palco inteiro pelo CSS. Sem camadas (testes), tudo vai para o contexto X, como antes.

import { X, setContext } from './ctx.js';
import { K } from './theme.js';
import { fx } from './effects.js';
import { fxRng } from '../engine/random.js';
import { computeLayout } from './layout.js';
import { drawField } from './field.js';
import { drawHud, invalidarHud } from './hud.js';
import { drawScreens, drawTooSmall } from './screens.js';
import { fatorCampo } from './qualidade.js';

const temTela = game => !(game.mode === 'play' && !game.paused);

export function draw(game, net, view) {
  const { W, H, DPR } = view;
  const L = computeLayout(W, H, DPR);
  const shake = game.paused ? 0 : fx.shake;   // na pausa nada treme
  const sx = shake ? (fxRng.next() - 0.5) * shake : 0, sy = shake ? (fxRng.next() - 0.5) * shake : 0;
  return view.camadas ? emCamadas(game, net, view, L, sx, sy) : numaSo(game, net, view, L, sx, sy);
}

function numaSo(game, net, view, L, sx, sy) {
  const { W, H, DPR } = view;
  X.setTransform(1, 0, 0, 1, 0, 0);
  X.fillStyle = K.bg; X.fillRect(0, 0, W * DPR, H * DPR);
  if (L.tooSmall) { drawTooSmall(L, DPR); return L; }
  X.setTransform(DPR, 0, 0, DPR, DPR * sx, DPR * sy);
  X.textBaseline = 'alphabetic';
  drawField(L, game);
  drawHud(L, game, net, view, false);
  drawScreens(L, game, DPR);
  return L;
}

function emCamadas(game, net, view, L, sx, sy) {
  const cam = view.camadas, DPR = L.DPR;
  const d = view.ajustar ? view.ajustar(L, fatorCampo()) : DPR * fatorCampo();
  view.tremer?.(sx, sy);
  setContext(cam.base);
  if (L.tooSmall) {
    drawTooSmall(L, DPR); invalidarHud(); view.mostrarTela?.(false);
    return L;
  }
  X.setTransform(DPR, 0, 0, DPR, 0, 0); X.textBaseline = 'alphabetic';
  drawHud(L, game, net, view, true);

  setContext(cam.campo);
  X.setTransform(d, 0, 0, d, -L.field.x * d, -L.field.y * d); X.textBaseline = 'alphabetic';
  drawField(L, game, d);

  const tela = temTela(game);
  view.mostrarTela?.(tela);
  if (tela) {
    setContext(cam.tela);
    X.setTransform(1, 0, 0, 1, 0, 0); X.clearRect(0, 0, L.W * DPR, L.H * DPR);
    X.textBaseline = 'alphabetic';
    drawScreens(L, game, DPR);
  }
  setContext(cam.base);
  return L;
}

// Bancada: obriga o navegador a pintar as camadas agora (lendo 1 pixel de cada).
export function forcarPintura(view) {
  if (!view.camadas) { X.getImageData(0, 0, 1, 1); return; }
  for (const c of Object.values(view.camadas)) c.getImageData(0, 0, 1, 1);
}
