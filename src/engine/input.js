// Teclado e mouse: traduzem eventos em ações. Quem decide o que cada ação faz é o main.js.

// Rótulos exibidos no HUD para as ordens 0, 1 e 2.
export const KEY_LABELS = ['A', 'S', 'D'];

export const KEYMAP = {
  KeyA: 0, KeyS: 1, KeyD: 2,
  ArrowLeft: 0, ArrowDown: 1, ArrowRight: 2,
  Digit1: 0, Digit2: 1, Digit3: 2,
  KeyJ: 0, KeyK: 1, KeyL: 2
};

// onKey(code, repeat) devolve true quando a tecla foi usada (para não rolar a página).
// onClick(x, y) recebe coordenadas lógicas (1280×720). onBlur: a janela perdeu o foco.
export function bindInput({ onKey, onClick, onBlur, toLogical }) {
  addEventListener('keydown', e => { if (onKey(e.code, e.repeat)) e.preventDefault(); });
  addEventListener('mousedown', e => { const [x, y] = toLogical(e.clientX, e.clientY); onClick(x, y); });
  addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', () => { if (document.hidden) onBlur(); });
}
