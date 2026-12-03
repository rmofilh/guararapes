// Menus pelo teclado (e as mesmas ações pelo mouse): menu inicial, pausa e telas finais.
// Sem DOM: recebe o jogo, a tecla e as ações; devolve true se a tecla foi usada. A opção marcada
// é só de tela (state.menuSel e state.pauseSel) e não entra nas regras.
//
//   menu inicial   0 Começar a batalha · 1 Apresentação · 2 Música (liga/desliga; só com o arquivo)
//                  Espaço também começa
//   pausa          0 Continuar · 1 Reiniciar · 2 Menu inicial         P também continua
//   telas finais   0 Jogar de novo · 1 Menu inicial                   Espaço também joga de novo
// ↑ ↓ (ou W S) trocam a opção; Enter (ou Espaço) confirma.

export function qualMenu(s) {
  if (s.paused) return 'pausa';
  if (s.mode === 'menu') return 'menu';
  if (s.mode === 'over' || s.mode === 'win') return 'fim';
  return null;
}

import { musica } from '../engine/musica.js';

// Sem o arquivo da música, o menu inicial tem só "Começar a batalha" e "Apresentação".
const ACOES = { menu: ['comecar', 'apresentacao', 'alternarMusica'], pausa: ['continuar', 'reiniciar', 'menuInicial'], fim: ['jogarDeNovo', 'menuInicial'] };
export const acoesDe = m => m === 'menu' && !musica.disponivel ? ['comecar', 'apresentacao'] : ACOES[m] || [];

export function marcada(s) {
  const m = qualMenu(s);
  if (!m) return -1;
  return Math.min(acoesDe(m).length - 1, m === 'pausa' ? s.pauseSel : s.menuSel || 0);
}
export function marcar(s, i) {
  const m = qualMenu(s);
  if (!m || i < 0 || i >= acoesDe(m).length) return;
  if (m === 'pausa') s.pauseSel = i; else s.menuSel = i;
}

// Confirma a opção i do menu aberto.
export function confirmar(game, i, acoes) {
  const m = qualMenu(game.state);
  if (!m || i < 0) return false;
  marcar(game.state, i);
  const a = acoesDe(m)[i];
  if (!a) return false;
  if (acoes[a]) acoes[a]();
  return true;
}

export function teclaDeMenu(game, code, acoes) {
  const s = game.state, m = qualMenu(s);
  if (!m) return false;
  if (code === 'ArrowUp' || code === 'ArrowDown' || code === 'KeyW' || code === 'KeyS') {
    const n = acoesDe(m).length;
    if (n > 1) marcar(s, (marcada(s) + (code === 'ArrowUp' || code === 'KeyW' ? n - 1 : 1)) % n);
    return true;
  }
  if (code === 'Enter' || code === 'NumpadEnter') return confirmar(game, marcada(s), acoes);
  if (code === 'Space') return confirmar(game, m === 'pausa' ? marcada(s) : 0, acoes);   // atalho: começar / jogar de novo
  return false;
}
