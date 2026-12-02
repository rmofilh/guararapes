// Desenha um quadro completo na resolução real da janela.

import { X } from './ctx.js';
import { K } from './theme.js';
import { fx } from './effects.js';
import { fxRng } from '../engine/random.js';
import { computeLayout } from './layout.js';
import { drawField } from './field.js';
import { drawHud } from './hud.js';
import { drawScreens, drawTooSmall } from './screens.js';

export function draw(game, net, view) {
  const { W, H, DPR } = view;
  const L = computeLayout(W, H, DPR);
  X.setTransform(1, 0, 0, 1, 0, 0);
  X.fillStyle = K.bg; X.fillRect(0, 0, W * DPR, H * DPR);
  if (L.tooSmall) { drawTooSmall(L, DPR); return L; }
  const shake = game.paused ? 0 : fx.shake;   // na pausa nada treme
  const sx = shake ? (fxRng.next() - 0.5) * shake : 0, sy = shake ? (fxRng.next() - 0.5) * shake : 0;
  X.setTransform(DPR, 0, 0, DPR, DPR * sx, DPR * sy);
  X.textBaseline = 'alphabetic';

  drawField(L, game);
  drawHud(L, game, net, view);
  drawScreens(L, game, DPR);
  return L;
}
