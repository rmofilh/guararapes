// Desenha um quadro completo.

import { C, X, view } from '../engine/canvas.js';
import { K } from './theme.js';
import { fx } from './effects.js';
import { fxRng } from '../engine/random.js';
import { drawField } from './field.js';
import { drawHud } from './hud.js';
import { drawScreens } from './screens.js';

export function draw(game, net) {
  const { DPR, S, OX, OY } = view;
  X.setTransform(1, 0, 0, 1, 0, 0);
  X.fillStyle = K.bg; X.fillRect(0, 0, C.width, C.height);
  const shake = game.paused ? 0 : fx.shake;   // na pausa nada treme
  const sx = shake ? (fxRng.next() - 0.5) * shake : 0, sy = shake ? (fxRng.next() - 0.5) * shake : 0;
  X.setTransform(DPR * S, 0, 0, DPR * S, DPR * (OX + sx * S), DPR * (OY + sy * S));
  X.textBaseline = 'alphabetic';

  drawField(game);
  drawHud(game, net);
  drawScreens(game);
}
