// A tropa de costas, animada (skill arte-guararapes, seção 7). Só desenho.
//
// Grade 10×10 com as formações guardadas (PATTERNS, lidas sem alterar nada). O terço desenhado em
// cada célula é sempre o da ordem ativa. Cada soldado tem o seu tom de pele e o seu ritmo de balanço.
// Na troca de ordem: quem sai pula e some (340 ms), quem entra cai pulando (380 ms) e quem fica
// gira no eixo vertical, troca de terço e volta com um quique (370 ms).
//
// Nesta prova de estilo os atrasos de cada soldado são sorteados (0 a 520 ms), como na referência.
// No jogo (etapa 2), cada transição vai disparar quando a rede atualizar o neurônio correspondente.
//
// Tudo depende do relógio passado em ms (`agora`) e de um gerador com semente, então a mesma
// sequência de chamadas gera sempre os mesmos quadros (é o que permite capturar a troca quadro a quadro).

import { PATTERNS, SIDE, N } from '../net/formations.js';
import { makeRng } from '../engine/random.js';
import { pintar } from './sprites.js';

// Altura dos pés no sprite de costas (fração da altura: y = 50 no viewBox -6..52).
export const PES = 56 / 58;

export const DUR = { sai: 340, entra: 380, gira: 370, meiaVolta: 150, pulo: 260, tick: 180, atrasoMax: 520 };

// Interpola quadros-chave {o: posição 0..1, ...valores} no instante normalizado u.
export function quadros(keys, u) {
  let a = keys[0], b = keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) if (u >= keys[i].o && u <= keys[i + 1].o) { a = keys[i]; b = keys[i + 1]; break; }
  const f = b.o === a.o ? 1 : (u - a.o) / (b.o - a.o), out = {};
  for (const k in a) if (k !== 'o') out[k] = a[k] + (b[k] - a[k]) * f;
  return out;
}
export const easeIn = u => u * u * (1.4 - 0.4 * u);
export const easeOut = u => 1 - easeIn(1 - u);
export const clamp01 = u => Math.max(0, Math.min(1, u));

// Quadros das transições, em unidades da referência (sprite de 30 px); escalados no desenho.
export const SAI = [{ o: 0, y: 0, s: 1, a: 1 }, { o: 0.4, y: -12, s: 1.08, a: 1 }, { o: 1, y: 6, s: 0.15, a: 0 }];
export const ENTRA = [{ o: 0, y: -16, s: 0.2, a: 0 }, { o: 0.65, y: 2, s: 1.12, a: 1 }, { o: 1, y: 0, s: 1, a: 1 }];
export const GIRO_1 = [{ o: 0, y: 0, sx: 1 }, { o: 1, y: -10, sx: 0 }];
export const GIRO_2 = [{ o: 0, y: -10, sx: 0 }, { o: 0.7, y: 1, sx: 1.1 }, { o: 1, y: 0, sx: 1 }];

export function criarTropa({ seed = 7, nTons = 4 } = {}) {
  const rng = makeRng(seed);
  const sold = [], grisalhos = new Set(rng.shuffle(N).slice(0, 12));   // ~12% de cabelo grisalho
  for (let i = 0; i < N; i++) {
    sold.push({
      i, r: (i / SIDE) | 0, c: i % SIDE, on: false, k: 0,
      tom: rng.int(nTons), gris: grisalhos.has(i),  // tom no grupo do terço; cabelo grisalho
      fase: rng.next(), periodo: 450 + rng.next() * 350, amp: 1 + rng.next() * 2,
      anim: null, pulos: []
    });
  }
  let ordem = -1, ruido = 0.4, proxTick = 0;

  return {
    sold,
    get ordem() { return ordem; },
    get ruido() { return ruido; },
    set ruido(v) { ruido = clamp01(v); },

    // Formação inicial, sem animação.
    inicial(k) {
      ordem = k;
      for (const s of sold) { s.on = PATTERNS[k][s.i] === 1; s.k = k; s.anim = null; s.pulos.length = 0; }
    },

    // Nova ordem: agenda a transição de cada soldado com um atraso sorteado.
    ordenar(k, agora) {
      if (k === ordem) return;
      ordem = k;
      for (const s of sold) {
        const quer = PATTERNS[k][s.i] === 1, t0 = agora + rng.next() * DUR.atrasoMax;
        // uma transição ainda em curso termina no estado em que estava indo
        if (s.anim) { if (s.anim.tipo === 'sai') s.on = false; else { s.on = true; s.k = s.anim.k; } s.anim = null; }
        if (s.on && !quer) s.anim = { tipo: 'sai', t0 };
        else if (!s.on && quer) s.anim = { tipo: 'entra', t0, k };
        else if (s.on && quer && s.k !== k) s.anim = { tipo: 'gira', t0, k };
      }
    },

    // Avança pulinhos e encerra transições até o instante `agora`.
    atualizar(agora) {
      while (proxTick <= agora) {
        const n = 2 + Math.round(ruido * 6);
        for (let j = 0; j < n; j++) {
          const s = sold[rng.int(N)];
          if (s.on && !s.anim) s.pulos.push({ t0: proxTick, h: (4 + rng.next() * 5) * (0.35 + 0.65 * ruido) });
        }
        proxTick += DUR.tick;
      }
      for (const s of sold) {
        if (s.pulos.length) s.pulos = s.pulos.filter(p => agora - p.t0 < DUR.pulo);
        const a = s.anim;
        if (!a) continue;
        const e = agora - a.t0;
        if (a.tipo === 'sai' && e >= DUR.sai) { s.on = false; s.anim = null; }
        else if (a.tipo === 'entra' && e >= DUR.entra) { s.on = true; s.k = a.k; s.anim = null; }
        else if (a.tipo === 'gira' && e >= DUR.gira) { s.k = a.k; s.anim = null; }
      }
    },

    // Desenha a tropa com o canto da grade em (x0, y0). `sprite(k, tom, gris)` devolve o canvas pronto.
    // `esc` converte os px da skill para a escala da tela (1 = soldado de 16 px).
    desenhar(ctx, x0, y0, passo, agora, sprite, esc = 1, passoX = passo) {
      const ref = esc * 16 / 30;                 // unidades da referência (sprite de 30 px)
      for (const s of sold) {                    // fileiras de cima primeiro: profundidade de multidão
        const a = s.anim;
        let k = s.k, vis = s.on, dy = 0, sx = 1, sy = 1, alfa = 1;
        if (a) {
          const e = agora - a.t0;
          if (e < 0) vis = s.on;                 // ainda esperando a sua vez
          else if (a.tipo === 'sai') {
            const q = quadros(SAI, easeIn(clamp01(e / DUR.sai)));
            dy = q.y * ref; sx = sy = q.s; alfa = q.a; vis = true;
          } else if (a.tipo === 'entra') {
            const q = quadros(ENTRA, easeOut(clamp01(e / DUR.entra)));
            dy = q.y * ref; sx = sy = q.s; alfa = q.a; vis = true; k = a.k;
          } else if (a.tipo === 'gira') {
            if (e < DUR.meiaVolta) { const q = quadros(GIRO_1, easeIn(e / DUR.meiaVolta)); dy = q.y * ref; sx = q.sx; }
            else { const q = quadros(GIRO_2, easeOut(clamp01((e - DUR.meiaVolta) / (DUR.gira - DUR.meiaVolta)))); dy = q.y * ref; sx = q.sx; k = a.k; }
          }
        }
        if (!vis || alfa <= 0.01) continue;
        const img = sprite(k, s.tom, s.gris);
        if (!img) continue;
        // balanço parado: 1 a 3 px, ±3°, no ritmo próprio do soldado
        const u = ((agora / s.periodo) + s.fase) % 1, w = 2 * Math.PI * u;
        dy += -s.amp * esc * (1 - Math.cos(w)) / 2;
        const rot = (3 * Math.PI / 180) * Math.sin(w + 0.6);
        for (const p of s.pulos) { const v = (agora - p.t0) / DUR.pulo; if (v >= 0 && v < 1) dy -= p.h * esc * Math.sin(Math.PI * Math.pow(v, 0.8)); }
        const cx = x0 + s.c * passoX + passo / 2, pe = y0 + (s.r + 1) * passo - passo * 0.06;
        ctx.save();
        ctx.translate(cx, pe + dy);
        ctx.rotate(rot);
        ctx.scale(sx, sy);
        ctx.globalAlpha = alfa;
        pintar(ctx, img, -img.w0 / 2, -img.h0 * PES);   // pés (y = 50 no viewBox -6..52) na base da célula
        ctx.restore();
      }
    }
  };
}
