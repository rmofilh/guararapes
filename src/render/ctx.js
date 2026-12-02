// Contexto de desenho compartilhado pelos módulos de render.
// No navegador é o canvas da página; nos testes, um contexto falso que só registra chamadas.

export let X = null;
export function setContext(ctx) { X = ctx; }

// Canvas fora da tela (terreno, imagem de W).
let factory = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
};
export const makeCanvas = (w, h) => factory(w, h);
export function setCanvasFactory(fn) { factory = fn; }
