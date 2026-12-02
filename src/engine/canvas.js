// Canvas da página: ocupa a janela inteira, na resolução real (devicePixelRatio até 1,5).

import { setContext } from '../render/ctx.js';

export const C = document.getElementById('c');
setContext(C.getContext('2d'));

// W/H: tamanho da janela em pixels CSS; DPR: densidade usada no desenho.
export const view = { W: innerWidth, H: innerHeight, DPR: 1, fullscreen: false };

function resize() {
  view.DPR = Math.min(window.devicePixelRatio || 1, 1.5);
  view.W = innerWidth; view.H = innerHeight;
  C.width = Math.round(view.W * view.DPR); C.height = Math.round(view.H * view.DPR);
  C.style.width = view.W + 'px'; C.style.height = view.H + 'px';
}
addEventListener('resize', resize);
resize();

document.addEventListener('fullscreenchange', () => { view.fullscreen = !!document.fullscreenElement; });

export function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen?.();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}
