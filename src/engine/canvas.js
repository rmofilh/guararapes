// Canvas com resolução lógica fixa 1280×720, escalado para caber na janela.

export const W0 = 1280, H0 = 720;

export const C = document.getElementById('c');
export const X = C.getContext('2d');

// S: escala lógica → tela; OX/OY: margens para centralizar; DPR: densidade de pixels.
export const view = { S: 1, OX: 0, OY: 0, DPR: Math.min(window.devicePixelRatio || 1, 1.5) };

function resize() {
  const { DPR } = view;
  C.width = innerWidth * DPR; C.height = innerHeight * DPR;
  C.style.width = innerWidth + 'px'; C.style.height = innerHeight + 'px';
  view.S = Math.min(innerWidth / W0, innerHeight / H0);
  view.OX = (innerWidth - W0 * view.S) / 2;
  view.OY = (innerHeight - H0 * view.S) / 2;
}
addEventListener('resize', resize);
resize();

// Coordenadas da janela → coordenadas lógicas.
export const toLogical = (cx, cy) => [(cx - view.OX) / view.S, (cy - view.OY) / view.S];
