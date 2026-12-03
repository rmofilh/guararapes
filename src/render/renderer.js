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
import { desenharTelas, desenharPequena, precisaTela } from './folhetos.js';
import { fatorCampo } from './qualidade.js';
import { desenharPalco, vista, indicador } from '../apresentacao/palco.js';
import { GARAMOND } from './theme.js';


// apres: o estado da apresentação aberta (ou null). Nos folhetos 11 e 12, `game` é o estado da
// partida do bot e `net` a rede dela; no 7, `net` é a vista de W com a regra de Hebb em andamento.
export function draw(game, net, view, apres = game.apresentacao || null) {
  const { W, H, DPR } = view;
  vista.a = apres; vista.fim = !apres && !!game.daApresentacao && (game.mode === 'over' || game.mode === 'win');
  const L = computeLayout(W, H, DPR, apres ? 'apresentacao' : '');
  const shake = game.paused ? 0 : fx.shake;   // na pausa nada treme
  const sx = shake ? (fxRng.next() - 0.5) * shake : 0, sy = shake ? (fxRng.next() - 0.5) * shake : 0;
  return view.camadas ? emCamadas(game, net, view, L, sx, sy) : numaSo(game, net, view, L, sx, sy);
}

function numaSo(game, net, view, L, sx, sy) {
  const { W, H, DPR } = view;
  X.setTransform(1, 0, 0, 1, 0, 0);
  X.fillStyle = K.bg; X.fillRect(0, 0, W * DPR, H * DPR);
  if (L.tooSmall) { desenharPequena(X, L, DPR); return L; }
  X.setTransform(DPR, 0, 0, DPR, DPR * sx, DPR * sy);
  X.textBaseline = 'alphabetic';
  drawField(L, game);
  drawHud(L, game, net, view, false);
  desenharTelas(X, L, game, DPR);
  telasDaApresentacao(L, net, DPR);
  return L;
}

// O palco (apresentação aberta) ou, na tela final da partida aberta pelo folheto 14, o indicador
// "folheto 15 de 15" na faixa do campo, por cima do véu.
function telasDaApresentacao(L, net, DPR) {
  if (vista.a) desenharPalco(X, L, vista.a, net, DPR);
  else if (vista.fim) {
    X.setTransform(DPR, 0, 0, DPR, 0, 0);
    const { strip, s } = L;
    X.fillStyle = 'rgba(239,231,212,0.92)'; X.fillRect(strip.x, strip.y, strip.w, strip.h);
    X.font = `italic 400 ${Math.max(15, Math.round(15 * s))}px ${GARAMOND}`; X.fillStyle = K.ink; X.textAlign = 'center';
    X.fillText(indicador({ i: 14, pagina: 0, total: 15 }), strip.x + strip.w / 2, strip.y + strip.h * 0.7);
  }
}

function emCamadas(game, net, view, L, sx, sy) {
  const cam = view.camadas, DPR = L.DPR;
  const d = view.ajustar ? view.ajustar(L, fatorCampo()) : DPR * fatorCampo();
  view.tremer?.(sx, sy);
  setContext(cam.base);
  if (L.tooSmall) {
    desenharPequena(X, L, DPR); invalidarHud(); view.mostrarTela?.(false);
    return L;
  }
  X.setTransform(DPR, 0, 0, DPR, 0, 0); X.textBaseline = 'alphabetic';
  drawHud(L, game, net, view, true);

  setContext(cam.campo);
  X.setTransform(d, 0, 0, d, -L.field.x * d, -L.field.y * d); X.textBaseline = 'alphabetic';
  drawField(L, game, d);

  const tela = precisaTela(game) || !!vista.a || vista.fim;
  view.mostrarTela?.(tela);
  if (tela) {
    setContext(cam.tela);
    X.setTransform(1, 0, 0, 1, 0, 0); X.clearRect(0, 0, L.W * DPR, L.H * DPR);
    X.textBaseline = 'alphabetic';
    desenharTelas(X, L, game, DPR);
    telasDaApresentacao(L, net, DPR);
  }
  setContext(cam.base);
  return L;
}

// Bancada: obriga o navegador a pintar as camadas agora (lendo 1 pixel de cada).
export function forcarPintura(view) {
  if (!view.camadas) { X.getImageData(0, 0, 1, 1); return; }
  for (const c of Object.values(view.camadas)) c.getImageData(0, 0, 1, 1);
}
