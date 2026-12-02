// Folheto de cordel pendurado num barbante (skill arte-guararapes, seção 8). Só desenho.
//
// A folha (borda irregular, xilogravura no alto, título em IM Fell e uma linha de subtítulo) é
// pré-desenhada UMA vez num canvas fora da tela. Por quadro, só se desenha o barbante, as duas
// alças e a folha girada em torno do pregador. O balanço é um pêndulo amortecido:
//     θ'' = −ω²·sen θ − c·θ'
// Entra descendo (com um pequeno quique) e sai subindo ou puxado para o lado.
// Tudo é integrado em passos fixos a partir do relógio dado, então é determinístico.

import { C } from './paleta.js';
import { makeRng } from '../engine/random.js';

const FELL = '"IM Fell English", Georgia, serif';

// Pré-desenha a folha. largura em px CSS; xilo é um canvas/imagem (proporção 200×110).
function desenharFolha({ largura, titulo, subtitulo, xilo, dpr, seed }) {
  const rng = makeRng(seed);
  const W = largura, m = Math.round(W * 0.075);
  const xw = W - 2 * m, xh = xilo ? xw * (xilo.height / xilo.width) : 0;
  const tTam = Math.round(W * 0.155), sTam = Math.max(13, Math.round(W * 0.056));
  const H = Math.round(m + xh + m * 0.6 + tTam * 1.05 + sTam * 1.6 + m * 1.5);
  const c = document.createElement('canvas');
  c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
  const x = c.getContext('2d');
  x.scale(dpr, dpr);

  // papel com borda irregular (contorno entalhado, sem sombra)
  const pts = [], passo = 7, jit = Math.max(1, W * 0.005);
  const borda = (x0, y0, x1, y1) => {
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / passo));
    for (let i = 0; i < n; i++) {
      const f = i / n, nx = -(y1 - y0), ny = x1 - x0, L = Math.hypot(nx, ny);
      const d = (rng.next() - 0.5) * 2 * jit;
      pts.push([x0 + (x1 - x0) * f + nx / L * d, y0 + (y1 - y0) * f + ny / L * d]);
    }
  };
  const p = 2;
  borda(p, p, W - p, p); borda(W - p, p, W - p, H - p); borda(W - p, H - p, p, H - p); borda(p, H - p, p, p);
  x.beginPath();
  pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
  x.closePath();
  x.fillStyle = C.papel; x.fill();
  x.lineWidth = 1.6; x.strokeStyle = C.tinta; x.lineJoin = 'round'; x.stroke();

  // filete duplo, à maneira das capas de folheto
  x.lineWidth = 1.4; x.strokeRect(m * 0.5, m * 0.5, W - m, H - m);
  x.lineWidth = 0.7; x.strokeRect(m * 0.5 + 3, m * 0.5 + 3, W - m - 6, H - m - 6);

  // furos das alças
  x.fillStyle = C.tinta;
  for (const fx of [0.2, 0.8]) { x.beginPath(); x.arc(W * fx, m * 0.28, Math.max(1.4, W * 0.006), 0, Math.PI * 2); x.fill(); }

  // xilogravura
  let y = m;
  if (xilo) { x.drawImage(xilo, m, y, xw, xh); y += xh; }

  // título e subtítulo
  x.fillStyle = C.tinta; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  y += m * 0.55 + tTam * 0.92;
  x.font = `400 ${tTam}px ${FELL}`;
  let tt = tTam;
  while (x.measureText(titulo).width > W - 2 * m && tt > 14) { tt -= 1; x.font = `400 ${tt}px ${FELL}`; }
  x.fillText(titulo, W / 2, y);
  y += sTam * 1.55;
  x.font = `italic 400 ${sTam}px ${FELL}`;
  x.fillText(subtitulo, W / 2, y);

  // vinheta de rodapé: filete com losango
  const vy = H - m * 1.05, vw = W * 0.22;
  x.lineWidth = 1; x.beginPath(); x.moveTo(W / 2 - vw, vy); x.lineTo(W / 2 - 6, vy); x.moveTo(W / 2 + 6, vy); x.lineTo(W / 2 + vw, vy); x.stroke();
  x.beginPath(); x.moveTo(W / 2, vy - 4); x.lineTo(W / 2 + 4, vy); x.lineTo(W / 2, vy + 4); x.lineTo(W / 2 - 4, vy); x.closePath(); x.fill();

  c.cssW = W; c.cssH = H;
  return c;
}

export function criarFolheto({ titulo, subtitulo, xilo, largura, dpr = 1, seed = 3, periodo }) {
  const folha = desenharFolha({ largura, titulo, subtitulo, xilo, dpr, seed });
  const W = folha.cssW, H = folha.cssH, alca = Math.round(W * 0.13);
  const T = periodo || (1.45 + 0.25 * Math.min(1, W / 400));   // período do pêndulo (s)
  const w2 = (2 * Math.PI / T) ** 2, atrito = 1.25;

  let th = 0, om = 0, t = 0;                    // ângulo, velocidade angular, relógio interno (s)
  let fase = 'fora', t0 = 0, sentido = 1, dx = 0, dy = -1e4, alturaVaral = 0;

  const descida = u => {                        // 0 → 1 com um leve quique no fim
    if (u >= 1) return 1;
    const c1 = 1.5, c3 = c1 + 1;
    return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
  };

  return {
    largura: W, altura: H, alca, folha,
    get fase() { return fase; },
    get angulo() { return th; },

    // Entra descendo desde acima do varal. `acima` = quanto há de espaço acima do varal (px).
    entrar(acima = 0) {
      fase = 'entrando'; t0 = t; alturaVaral = acima; dx = 0;
      th = 0; om = 1.0 * sentido; sentido = -sentido;
    },
    sair(modo = 'cima') { if (fase === 'fora') return; fase = modo === 'lado' ? 'saindo-lado' : 'saindo-cima'; t0 = t; if (modo === 'lado') om -= 2.2; },

    // Avança dt segundos (passos fixos de 1/240 s).
    passo(dt) {
      const h = 1 / 240;
      for (let k = Math.max(1, Math.round(dt / h)); k > 0; k--) {
        t += h;
        const vento = 0.06 * Math.sin(t * 1.3) + 0.035 * Math.sin(t * 2.9 + 1);   // brisa: nunca fica parado
        om += (-w2 * Math.sin(th) - atrito * om + vento) * h;
        th += om * h;
      }
      const e = t - t0;
      if (fase === 'entrando') {
        const u = Math.min(1, e / 0.55);
        dy = -(alturaVaral + H + alca + 20) * (1 - descida(u));
        if (u >= 1) { fase = 'parado'; dy = 0; }
      } else if (fase === 'saindo-cima') {
        const u = Math.min(1, e / 0.42);
        dy = -(alturaVaral + H + alca + 20) * u * u;
        if (u >= 1) fase = 'fora';
      } else if (fase === 'saindo-lado') {
        const u = Math.min(1, e / 0.55);
        dx = (W * 3) * u * u;
        if (u >= 1) fase = 'fora';
      }
    },

    // Desenha o barbante (de x0 a x1, na altura y) e o folheto preso no ponto px.
    desenhar(ctx, { px, y, x0, x1 }) {
      // varal: barbante que cede um pouco no pregador
      const pregX = px + dx, ceder = fase === 'fora' ? 0 : Math.min(10, W * 0.02);
      ctx.strokeStyle = C.tinta; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x0, y);
      if (pregX > x0 && pregX < x1 && fase !== 'saindo-lado' && fase !== 'fora') { ctx.lineTo(pregX, y + ceder); }
      ctx.lineTo(x1, y); ctx.stroke();
      if (fase === 'fora') return;

      ctx.save();
      ctx.translate(pregX, y + ceder + dy);
      ctx.rotate(th);
      // alças de barbante até os furos da folha
      const fy = alca + W * 0.075 * 0.28;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-W * 0.3, fy); ctx.lineTo(0, 0); ctx.lineTo(W * 0.3, fy); ctx.stroke();
      ctx.drawImage(folha, -W / 2, alca, W, H);
      ctx.restore();
      // pregador de madeira (fica preso no varal)
      ctx.save();
      ctx.translate(pregX, y + ceder + Math.min(0, dy));
      ctx.fillStyle = C.couro; ctx.strokeStyle = C.tinta; ctx.lineWidth = 1.2;
      const pw = Math.max(5, W * 0.022), ph = Math.max(12, W * 0.05);
      ctx.beginPath(); ctx.rect(-pw / 2, -ph * 0.55, pw, ph); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-pw / 2, -ph * 0.05); ctx.lineTo(pw / 2, -ph * 0.05); ctx.stroke();
      ctx.restore();
    }
  };
}
