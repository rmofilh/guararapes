// Folheto de cordel pendurado num barbante (skill arte-guararapes, seção 8). Só desenho.
// Uma peça só para todas as mensagens: menu, largada, avisos da partida, pausa, telas finais e,
// numa etapa futura, os slides da apresentação.
//
// A FOLHA (borda irregular, filete duplo, xilogravura no alto, título em IM Fell, uma linha de
// subtítulo, conteúdo opcional e opções de menu) é desenhada UMA vez numa imagem pronta, uma por
// opção selecionada. Por quadro, só o barbante, as alças, a folha girada e o pregador.
//
// O balanço é um pêndulo amortecido, θ'' = −ω²·θ − c·θ', resolvido em forma fechada: a POSE é
// função pura do tempo desde a entrada (e do instante de saída). A pausa congela o folheto, e as
// capturas são determinísticas.

import { C } from './paleta.js';
import { makeRng } from '../engine/random.js';
import { makeCanvas } from '../render/ctx.js';

export const FELL = '"IM Fell English", Georgia, serif';
export const GARAMOND = '"EB Garamond", Georgia, serif';

let nFolhas = 0;
export const folhasDesenhadas = () => nFolhas;   // para o teste "nada é redesenhado por quadro"

// ---------------------------------------------------------------- a folha
// spec: { largura, xilo, xiloAlt, titulo, subtitulo, conteudo: { altura, desenhar(ctx, x, y, w, estado) },
//         opcoes: [rótulos], rodape, apagada, seed, tamTitulo, tamSub, tamOpcao, margem, alca, presas }
// presas: 2 (folhas largas da apresentação): presa ao varal por dois pregadores, nos furos, sem
// alças e sem girar (só desce e, na saída, é puxada para o lado).
// `estado` (apresentação): o passo destacado de um algoritmo; cada estado vira uma imagem pronta.
// Tamanhos em px CSS; os de texto, se omitidos, saem da largura. Nenhum texto abaixo de 13 px.
const MIN = 13;
function medidas(spec) {
  const W = spec.largura, m = spec.margem ?? Math.round(W * 0.075);
  const tT = Math.max(MIN, spec.tamTitulo || Math.round(W * 0.155));
  const tS = Math.max(MIN, spec.tamSub || Math.round(W * 0.05));
  const tO = Math.max(MIN, spec.tamOpcao || Math.round(W * 0.058));
  const xilo = spec.xilo;
  let xw = 0, xh = 0;
  if (xilo) {
    const nat = (xilo.cssH || xilo.height) / (xilo.cssW || xilo.width);
    xw = W - 2 * m; xh = xw * nat;
    if (spec.xiloAlt && xh > spec.xiloAlt) { xh = spec.xiloAlt; xw = xh / nat; }
  }
  return { W, m, tT, tS, tO, xw, xh };
}

// Quebra o texto em no máximo n linhas que cabem em w.
function quebrar(x, texto, w, n) {
  const palavras = String(texto || '').split(' '), linhas = [];
  let atual = '';
  for (const p of palavras) {
    const t = atual ? atual + ' ' + p : p;
    if (x.measureText(t).width <= w || !atual) atual = t;
    else { linhas.push(atual); atual = p; }
  }
  if (atual) linhas.push(atual);
  if (linhas.length > n) { linhas.length = n; linhas[n - 1] += '…'; }
  return linhas;
}

// Altura da folha para o spec (sem desenhar).
export function alturaDaFolha(spec) {
  return planejar(makeCanvas(1, 1).getContext('2d'), spec).H;
}

function planejar(x, spec) {
  const M = medidas(spec), { W, m, tT, tS, tO, xh } = M;
  let y = m;
  const plano = { ...M, xiloY: y };
  y += xh;
  // título: encolhe até 80% (nunca abaixo de 13 px); se ainda não couber, quebra em 2 linhas
  const larg = W - 2 * m, cabe = (ls, t) => { x.font = `400 ${t}px ${FELL}`; return ls.every(l => x.measureText(l).width <= larg); };
  let tt = tT, linhas = [String(spec.titulo || '')];
  const piso = Math.max(MIN, Math.round(tT * 0.8));
  while (!cabe(linhas, tt) && tt > piso) tt -= 1;
  if (!cabe(linhas, tt)) { x.font = `400 ${tt}px ${FELL}`; linhas = quebrar(x, linhas[0], larg, 2); }
  while (!cabe(linhas, tt) && tt > MIN) tt -= 1;
  plano.tt = tt; plano.titulo = linhas; plano.tituloYs = [];
  y += (xh ? m * 0.55 : m * 0.2) + tt * 0.92; plano.tituloYs.push(y);
  for (let i = 1; i < linhas.length; i++) { y += tt * 1.02; plano.tituloYs.push(y); }
  plano.tituloY = y;
  x.font = `italic 400 ${tS}px ${FELL}`;
  plano.sub = spec.subtitulo ? quebrar(x, spec.subtitulo, W - 2.4 * m, 2) : [];
  plano.subY = [];
  for (const _ of plano.sub) { y += tS * 1.4; plano.subY.push(y); }
  if (spec.conteudo) { y += tS * 0.9; plano.conteudoY = y; y += spec.conteudo.altura; }
  plano.opcoes = [];
  if (spec.opcoes && spec.opcoes.length) {
    y += tO * 0.7;
    for (const rot of spec.opcoes) {
      y += tO * 1.75;
      x.font = `400 ${tO}px ${FELL}`;
      const w = x.measureText(rot).width + tO * 2.6;
      plano.opcoes.push({ rotulo: rot, y, x: W / 2 - w / 2, w, h: tO * 1.6, base: y });
    }
  }
  if (spec.rodape) { y += tS * 1.6; plano.rodapeY = y; }
  plano.H = Math.round(y + m * 1.5);
  return plano;
}

function desenharFolha(spec, sel, dpr, estado = '') {
  nFolhas++;
  const rng = makeRng(spec.seed || 3);
  const medir = makeCanvas(1, 1).getContext('2d');
  const P = planejar(medir, spec), { W, m, H, tS, tO } = P;
  const c = makeCanvas(Math.round(W * dpr), Math.round(H * dpr));
  const x = c.getContext('2d');
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const tinta = C.tinta;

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
  x.lineWidth = 1.6; x.strokeStyle = tinta; x.lineJoin = 'round'; x.stroke();

  // filete duplo, à maneira das capas de folheto
  x.lineWidth = 1.4; x.strokeRect(m * 0.5, m * 0.5, W - m, H - m);
  x.lineWidth = 0.7; x.strokeRect(m * 0.5 + 3, m * 0.5 + 3, W - m - 6, H - m - 6);

  // furos das alças
  x.fillStyle = tinta;
  for (const fx of [0.2, 0.8]) { x.beginPath(); x.arc(W * fx, m * 0.28, Math.max(1.4, W * 0.006), 0, Math.PI * 2); x.fill(); }

  // xilogravura
  if (spec.xilo && P.xh) x.drawImage(spec.xilo, (W - P.xw) / 2, P.xiloY, P.xw, P.xh);

  // título e subtítulo
  x.fillStyle = tinta; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  x.font = `400 ${P.tt}px ${FELL}`;
  x.fillStyle = spec.corTitulo || tinta;
  P.titulo.forEach((l, i) => x.fillText(l, W / 2, P.tituloYs[i]));
  x.fillStyle = tinta;
  x.font = `italic 400 ${tS}px ${FELL}`;
  P.sub.forEach((l, i) => x.fillText(l, W / 2, P.subY[i]));

  // conteúdo (estatísticas, teclas…)
  if (spec.conteudo) { x.save(); spec.conteudo.desenhar(x, m, P.conteudoY, W - 2 * m, estado); x.restore(); }

  // opções: a selecionada em urucum, com losangos e sublinhado entalhado
  P.opcoes.forEach((o, i) => {
    const on = i === sel;
    x.font = `400 ${tO}px ${FELL}`; x.textAlign = 'center';
    x.fillStyle = on ? C.urucum : tinta;
    x.fillText(o.rotulo, W / 2, o.base);
    if (on) {
      const tw = x.measureText(o.rotulo).width, ly = o.base - tO * 0.33, r = tO * 0.22;
      for (const sx of [-1, 1]) {
        const cx = W / 2 + sx * (tw / 2 + tO * 0.75);
        x.beginPath(); x.moveTo(cx, ly - r); x.lineTo(cx + r, ly); x.lineTo(cx, ly + r); x.lineTo(cx - r, ly); x.closePath();
        x.fillStyle = C.urucum; x.fill(); x.lineWidth = 1; x.strokeStyle = tinta; x.stroke();
      }
      x.strokeStyle = C.urucum; x.lineWidth = Math.max(1.4, tO * 0.08); x.lineCap = 'round';
      x.beginPath(); x.moveTo(W / 2 - tw / 2, o.base + tO * 0.28);
      for (let k = 1; k <= 8; k++) x.lineTo(W / 2 - tw / 2 + tw * k / 8, o.base + tO * 0.28 + (k % 2 ? 0.9 : -0.6));
      x.stroke(); x.lineCap = 'butt';
    }
  });

  if (spec.rodape) {
    x.font = `italic 400 ${Math.max(MIN, tS * 0.92)}px ${FELL}`; x.fillStyle = tinta; x.textAlign = 'center';
    x.fillText(spec.rodape, W / 2, P.rodapeY);
  }

  // vinheta de rodapé: filete com losango
  const vy = H - m * 1.05, vw = W * 0.22;
  x.strokeStyle = tinta; x.fillStyle = tinta;
  x.lineWidth = 1; x.beginPath(); x.moveTo(W / 2 - vw, vy); x.lineTo(W / 2 - 6, vy); x.moveTo(W / 2 + 6, vy); x.lineTo(W / 2 + vw, vy); x.stroke();
  x.beginPath(); x.moveTo(W / 2, vy - 4); x.lineTo(W / 2 + 4, vy); x.lineTo(W / 2, vy + 4); x.lineTo(W / 2 - 4, vy); x.closePath(); x.fill();

  // tinta sumindo (derrota por memória apagada): falhas por toda a folha, sem tocar no papel
  if (spec.apagada) {
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = C.papel;
    const r2 = makeRng(911);
    for (let n = 0; n < W * H / 260; n++) {
      x.globalAlpha = 0.2 + r2.next() * 0.5;
      const w = 2 + r2.next() * W * 0.06, h = 1 + r2.next() * 3.5;
      x.fillRect(r2.next() * W, m * 0.8 + r2.next() * (H - 1.6 * m), w, h);
    }
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  }

  c.cssW = W; c.cssH = H;
  return { img: c, plano: P };
}

// ---------------------------------------------------------------- pose (função pura do tempo)
// Entrada: desce desde `queda` px acima, com um quique leve, em `entra` s. Depois balança.
// Saída (a partir de `saida` s): 'cima' sobe de volta, 'lado' é puxado para o lado.
const descida = u => {
  if (u >= 1) return 1;
  const c1 = 1.5, c3 = c1 + 1;
  return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
};
// Ângulo máximo do balanço para um impulso (rad/s): o pico do pêndulo amortecido mais a brisa.
export const BRISA = 0.019;
function picoDoPendulo(periodo) {
  const om = 2 * Math.PI / periodo, z = 0.625, od = Math.sqrt(Math.max(0.01, om * om - z * z));
  const ts = Math.atan(od / z) / od;
  return { od, pico: Math.exp(-z * ts) * Math.sin(od * ts) / od };
}

export function pose(e, { queda, W, periodo = 1.6, entra = 0.55, saida = null, modo = 'cima', sai = 0.42, sentido = 1, impulso = 1 }) {
  const om = 2 * Math.PI / periodo, z = 0.625, od = Math.sqrt(Math.max(0.01, om * om - z * z));
  const t = Math.max(0, e);
  // pêndulo amortecido que parte do prumo com um empurrão (impulso, em rad/s), mais uma brisa leve
  let th = sentido * impulso / od * Math.exp(-z * t) * Math.sin(od * t);
  th += 0.012 * Math.sin(t * 1.3) + 0.007 * Math.sin(t * 2.9 + 1);
  let dy = -queda * (1 - descida(Math.min(1, t / entra))), dx = 0, visivel = e >= 0;
  if (saida != null && e >= saida) {
    const u = Math.min(1, (e - saida) / sai);
    if (modo === 'lado') { dx = sentido * W * 2.5 * u * u; th -= sentido * 0.5 * u; }
    else dy = -queda * u * u;
    if (u >= 1) visivel = false;
  }
  return { th, dx, dy, visivel };
}

// ---------------------------------------------------------------- o folheto
// cfg: spec da folha + { dpr, periodo }. As imagens saem na primeira vez em que são pedidas
// (uma por opção selecionada) e ficam prontas.
export function criarFolheto(cfg) {
  const dpr = cfg.dpr || 1;
  const imagens = new Map();
  const folha = (sel = -1, estado = '') => {
    const k = cfg.opcoes && cfg.opcoes.length ? Math.max(0, Math.min(cfg.opcoes.length - 1, sel)) : -1;
    const kk = estado ? `${k}|${estado}` : k;
    if (!imagens.has(kk)) imagens.set(kk, desenharFolha(cfg, k, dpr, estado));
    return imagens.get(kk);
  };
  const primeira = folha(cfg.opcoes && cfg.opcoes.length ? 0 : -1);
  const W = primeira.img.cssW, H = primeira.img.cssH, duas = cfg.presas === 2;
  const periodo = cfg.periodo || (1.45 + 0.25 * Math.min(1, W / 400));
  const ref = duas ? Math.min(W, 420) : W;   // tamanho do pregador
  const pregador = { w: Math.max(5, ref * 0.022), h: Math.max(12, ref * 0.05) };
  const alca = duas ? Math.round(pregador.h * 0.15) : cfg.alca ?? Math.round(W * 0.13);
  const furos = [-0.3 * W, 0.3 * W];   // x dos furos (e dos pregadores, na folha de duas presas)

  // estado só para o catálogo (entrar/sair/passo); o jogo usa pose(e) direto
  let t = 0, t0 = 0, saidaT = null, modoSaida = 'cima', acima = 0, sentido = 1, dentro = false;

  const f = {
    largura: W, altura: H, alca, pregador, periodo,
    get folha() { return primeira.img; },
    // Deixa pronta a imagem de um estado de destaque (a apresentação prepara todos ao abrir a folha).
    prepararEstado(estado) { folha(-1, estado); },
    plano: primeira.plano,
    // pose no instante e (s desde a entrada); queda padrão: desde acima do varal
    // Maior impulso com que a folha, girando no pregador, não passa de `meia` px para cada lado.
    impulsoQueCabe(meia, max = 0.6) {
      if (duas) return 0;
      const r = alca + H, lim = Math.max(0, meia - W / 2) / r;          // sen θ ≤ lim (conservador)
      const th = Math.asin(Math.min(1, lim)) - BRISA - 0.002;
      return Math.max(0, Math.min(max, th / picoDoPendulo(periodo).pico));
    },
    pose(e, o = {}) {
      const ps = pose(e, { queda: o.queda ?? ((o.acima || 0) + H + alca + 20), W, periodo, entra: o.entra, saida: o.saida,
        modo: o.modo, sai: o.sai, sentido: o.sentido ?? 1, impulso: o.impulso ?? 1 });
      if (duas) ps.th = 0;   // presa nos dois cantos, não gira
      return ps;
    },
    // Desenha o barbante (x0..x1 na altura y) e o folheto preso em px.
    // o: { e, saida, modo, entra, sai, queda, sentido, sel, recorte, alfa, barbante }
    desenhar(ctx, { px, y, x0, x1, ...o }) {
      const e = o.e ?? (t - t0);
      const ps = o.e == null ? (dentro ? f.pose(e, { acima, saida: saidaT, modo: modoSaida, sentido }) : { visivel: false, th: 0, dx: 0, dy: 0 })
        : f.pose(e, o);
      const pregX = px + ps.dx, ceder = ps.visivel ? Math.min(10, W * 0.02) : 0;
      ctx.save();
      if (o.alfa != null) ctx.globalAlpha = o.alfa;
      if (o.barbante !== false) {   // varal: barbante que cede um pouco no pregador
        ctx.strokeStyle = C.tinta; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x0, y);
        if (ps.visivel && pregX > x0 && pregX < x1 && !ps.dx) for (const fx of duas ? furos : [0]) ctx.lineTo(pregX + fx, y + ceder);
        ctx.lineTo(x1, y); ctx.stroke();
      }
      if (!ps.visivel) { ctx.restore(); return ps; }
      const img = folha(o.sel ?? -1, o.estado || '').img;
      ctx.save();
      if (o.recorte) { ctx.beginPath(); ctx.rect(x0 - W, y + ceder - 1, x1 - x0 + 2 * W, 1e5); ctx.clip(); }
      ctx.translate(pregX, y + ceder + ps.dy);
      ctx.rotate(ps.th);
      if (!duas) {   // alças de barbante até os furos da folha
        const fy = alca + primeira.plano.m * 0.28;
        ctx.strokeStyle = C.tinta; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(furos[0], fy); ctx.lineTo(0, 0); ctx.lineTo(furos[1], fy); ctx.stroke();
      }
      ctx.drawImage(img, -W / 2, alca, W, H);
      ctx.restore();
      // pregador(es) de madeira (ficam presos no varal; na de duas presas, descem com a folha)
      ctx.translate(pregX, y + ceder + (duas ? ps.dy : Math.min(0, o.recorte ? 0 : ps.dy)));
      ctx.fillStyle = C.couro; ctx.strokeStyle = C.tinta; ctx.lineWidth = 1.2;
      const pw = pregador.w, ph = pregador.h;
      for (const fx of duas ? furos : [0]) {
        ctx.beginPath(); ctx.rect(fx - pw / 2, -ph * 0.55, pw, ph); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(fx - pw / 2, -ph * 0.05); ctx.lineTo(fx + pw / 2, -ph * 0.05); ctx.stroke();
      }
      ctx.restore();
      return ps;
    },
    // Ponto da tela → ponto da folha (px CSS, origem no canto de cima da folha), com a pose dada.
    paraFolha(qx, qy, { px, y, ps }) {
      const ceder = Math.min(10, W * 0.02);
      const ox = px + ps.dx, oy = y + ceder + ps.dy;
      const dx = qx - ox, dy = qy - oy, c = Math.cos(-ps.th), s = Math.sin(-ps.th);
      return { x: dx * c - dy * s + W / 2, y: dx * s + dy * c - alca };
    },
    // Opção sob o ponto (ou -1).
    opcaoEm(qx, qy, geo) {
      const q = f.paraFolha(qx, qy, geo);
      return primeira.plano.opcoes.findIndex(o => q.x >= o.x && q.x <= o.x + o.w && q.y >= o.y - o.h * 0.8 && q.y <= o.y + o.h * 0.4);
    },
    // Os quatro cantos da folha girada (para os testes de área).
    cantos({ px, y, ps }) {
      const ceder = Math.min(10, W * 0.02), c = Math.cos(ps.th), s = Math.sin(ps.th);
      return [[-W / 2, alca], [W / 2, alca], [W / 2, alca + H], [-W / 2, alca + H]].map(([a, b]) =>
        [px + ps.dx + a * c - b * s, y + ceder + ps.dy + a * s + b * c]);
    },

    // --- catálogo: relógio próprio ---
    get fase() { return !dentro ? 'fora' : saidaT == null ? 'parado' : 'saindo'; },
    get angulo() { return f.pose(t - t0, { acima, saida: saidaT, modo: modoSaida, sentido }).th; },
    entrar(a = 0) { acima = a; t0 = t; saidaT = null; dentro = true; sentido = -sentido; },
    sair(modo = 'cima') { if (!dentro) return; modoSaida = modo; saidaT = t - t0; },
    passo(dt) { t += dt; }
  };
  return f;
}
