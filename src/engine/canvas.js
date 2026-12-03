// Canvas da página em três camadas, na resolução real (devicePixelRatio até 1,5):
//   #c     base: fundo e painéis laterais (redesenhados só quando os valores mudam);
//   #campo o campo de batalha, redesenhado a todo quadro (com menos pixels no nível 2 de qualidade);
//   #tela  menu, largada, pausa e resultado (escondida quando não há tela).

import { setContext } from '../render/ctx.js';

export const C = document.getElementById('c');
const CAMPO = document.getElementById('campo'), TELA = document.getElementById('tela'), PALCO = document.getElementById('palco');
const base = C.getContext('2d'), campo = CAMPO.getContext('2d'), tela = TELA.getContext('2d');
setContext(base);

// W/H: tamanho da janela em pixels CSS; DPR: densidade usada no desenho.
export const view = {
  W: innerWidth, H: innerHeight, DPR: 1, fullscreen: false,
  camadas: { base, campo, tela },
  // Posiciona a camada do campo sobre L.field, com `fator` × a densidade. Devolve a escala px/CSS.
  ajustar(L, fator) {
    const f = L.field, w = Math.max(1, Math.round(f.w * L.DPR * fator)), h = Math.max(1, Math.round(f.h * L.DPR * fator));
    if (CAMPO.width !== w || CAMPO.height !== h) { CAMPO.width = w; CAMPO.height = h; }
    const st = CAMPO.style, css = [f.x + 'px', f.y + 'px', f.w + 'px', f.h + 'px'];
    if (st.left !== css[0] || st.top !== css[1] || st.width !== css[2] || st.height !== css[3]) {
      st.left = css[0]; st.top = css[1]; st.width = css[2]; st.height = css[3];
    }
    const vis = L.tooSmall ? 'none' : '';
    if (st.display !== vis) st.display = vis;
    return w / f.w;
  },
  mostrarTela(on) {
    const d = on ? 'block' : 'none';
    if (TELA.style.display !== d) TELA.style.display = d;
  },
  tremer(sx, sy) {
    const t = sx || sy ? `translate(${sx.toFixed(2)}px,${sy.toFixed(2)}px)` : '';
    if (PALCO.style.transform !== t) PALCO.style.transform = t;
  }
};

function resize() {
  view.geracao = (view.geracao || 0) + 1;   // canvas redimensionado = apagado: os painéis se redesenham
  view.DPR = Math.min(window.devicePixelRatio || 1, 1.5);
  view.W = innerWidth; view.H = innerHeight;
  for (const c of [C, TELA]) {
    c.width = Math.round(view.W * view.DPR); c.height = Math.round(view.H * view.DPR);
    c.style.width = view.W + 'px'; c.style.height = view.H + 'px';
  }
}
addEventListener('resize', resize);
resize();

document.addEventListener('fullscreenchange', () => { view.fullscreen = !!document.fullscreenElement; });

export function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen?.();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}
