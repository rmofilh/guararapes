// A tropa desenhada: cada soldado é um neurônio (skill arte-guararapes, seções 4, 5 e 7). Só desenho.
//
// As transições seguem a própria dinâmica da rede: o hopfield.js avisa cada atualização de neurônio
// (net.onUpdate) e o main.js repassa para `neuronio()`:
//   −1 → +1: o soldado cai pulando no lugar (380 ms);
//   +1 → −1: pula e some (340 ms);
//   visita sem mudança, soldado em campo com o terço antigo: gira no eixo vertical e volta
//   como o terço da ordem ativa (370 ms).
// Como a rede atualiza ~260 neurônios por segundo, em ordem aleatória, a troca de formação aparece
// como uma onda que percorre a tropa: é a atualização assíncrona, vista de fora.
//
// Golpes: os soldados atingidos piscam e são arremessados para longe do ponto de impacto.
// Balanço parado e pulinhos com a agitação crescendo com o ruído da rede (1 − m da ordem ativa).
// O relógio é próprio e só anda em `avancar()` (chamado fora da pausa): na pausa, tudo congela.
// Os sorteios usam um gerador só deste módulo, com semente: nada aqui toca a aleatoriedade das regras.

import { N, SIDE, PATTERNS } from '../net/formations.js';
import { makeRng } from '../engine/random.js';
import { X } from './ctx.js';
import { pintar } from '../art/sprites.js';
import { DUR, PES, quadros, easeIn, easeOut, clamp01, SAI, ENTRA, GIRO_1, GIRO_2 } from '../art/tropa.js';
import { pacoteArte } from './arte.js';
import { tropaSimples } from './qualidade.js';

const PISCA = 150, VOO = 700;   // ms: pisca do atingido e voo do arremesso
const GRISALHOS = 12;           // de 100 soldados (~12%), a mesma proporção nos três terços

let rng = makeRng(1);
let relogio = 0, ruido = 0, proxTick = 0, alvo = 0;
const sold = Array.from({ length: N }, (_, i) => ({
  i, r: (i / SIDE) | 0, c: i % SIDE, on: false, k: 0, tom: 0, gris: false,
  fase: 0, periodo: 600, amp: 1, anim: null, pulo: null
}));
let voando = [];

// Termina na hora uma transição em curso, no estado para onde ela ia.
function fechar(s) {
  const a = s.anim;
  if (!a) return;
  if (a.tipo === 'sai') s.on = false;
  else if (a.tipo === 'entra') { s.on = true; s.k = a.k; }
  else if (a.tipo === 'gira') s.k = a.k;
  s.anim = null;
}

export const tropa = {
  sold,
  get voando() { return voando; },
  get relogio() { return relogio; },
  get ruido() { return ruido; },

  // Nova partida: tons, cabelos e ritmos sorteados (fixos até o fim), tropa já formada em v.
  reiniciar(v, k = 0, seed = 1) {
    rng = makeRng((seed ^ 0x51a7e) >>> 0);
    const gris = new Set(rng.shuffle(N).slice(0, GRISALHOS));
    relogio = 0; proxTick = 0; alvo = k; ruido = 0; voando = [];
    for (const s of sold) {
      Object.assign(s, {
        on: v[s.i] === 1, k, tom: rng.int(4), gris: gris.has(s.i),
        fase: rng.next(), periodo: 450 + rng.next() * 350, amp: 1 + rng.next() * 2, anim: null, pulo: null
      });
    }
  },

  // Uma atualização de neurônio (net.onUpdate). k = ordem ativa naquele instante.
  neuronio(i, antes, depois, k) {
    const s = sold[i];
    if (depois !== antes) {
      fechar(s);
      if (depois === 1 && !s.on) s.anim = { tipo: 'entra', t0: relogio, k };
      else if (depois === -1 && s.on) s.anim = { tipo: 'sai', t0: relogio };
      else if (depois === 1 && s.on && s.k !== k) s.anim = { tipo: 'gira', t0: relogio, k };
    } else if (depois === 1 && s.on && !s.anim && s.k !== k) {
      s.anim = { tipo: 'gira', t0: relogio, k };
    }
  },

  // Golpe: hit = neurônios invertidos; v = estado depois do golpe; (col, row) = ponto de impacto.
  golpe(hit, v, col, row, k) {
    for (const i of hit) {
      const s = sold[i];
      fechar(s);
      if (v[i] === -1) {
        if (!s.on) continue;
        const dx = s.c - col, dy = s.r - row, d = Math.hypot(dx, dy) || 1, sp = 2.2 + rng.next() * 2.4;
        voando.push({
          c: s.c, r: s.r, k: s.k, tom: s.tom, gris: s.gris, t0: relogio,
          vx: dx / d * sp + (rng.next() - 0.5), vy: Math.abs(dy / d) * sp * 0.8 + 0.6,   // no chão (células/s)
          vz: 5 + rng.next() * 3, vr: (rng.next() < 0.5 ? -1 : 1) * (6 + rng.next() * 8)   // altura e giro
        });
        s.on = false;
      } else if (!s.on) {
        s.anim = { tipo: 'entra', t0: relogio + PISCA, k };   // o ruído também põe soldado onde não devia
      }
    }
  },

  // Avança o relógio (dt em s). v: estado da rede; k: ordem ativa; r: ruído (0..1).
  avancar(dt, v, k = alvo, r = ruido) {
    relogio += dt * 1000; alvo = k; ruido = clamp01(r);
    while (proxTick <= relogio) {   // pulinhos: mais soldados e mais altos com o ruído
      const n = 2 + Math.round(ruido * 6);
      for (let j = 0; j < n; j++) {
        const s = sold[rng.int(N)];
        if (s.on && !s.anim && !s.pulo) s.pulo = { t0: proxTick, h: (4 + rng.next() * 5) * (0.35 + 0.65 * ruido) };
      }
      proxTick += DUR.tick;
    }
    for (const s of sold) {
      if (s.pulo && relogio - s.pulo.t0 >= DUR.pulo) s.pulo = null;
      const a = s.anim;
      if (a) {
        const e = relogio - a.t0;
        if ((a.tipo === 'sai' && e >= DUR.sai) || (a.tipo === 'entra' && e >= DUR.entra) || (a.tipo === 'gira' && e >= DUR.gira)) fechar(s);
      } else if (v) {
        // rede de segurança: o desenho sempre alcança o estado da rede
        const quer = v[s.i] === 1;
        if (quer && !s.on) s.anim = { tipo: 'entra', t0: relogio, k: alvo };
        else if (!quer && s.on) s.anim = { tipo: 'sai', t0: relogio };
      }
    }
    if (voando.length) voando = voando.filter(f => relogio - f.t0 < PISCA + VOO);
  },

  desenhar(L) {
    const pk = pacoteArte(L);
    const T = L.troop, sw = T.soldierW, ref = sw / 30, esc = sw / 18;
    const cx = c => T.x + c * T.pitchX + T.cell / 2;
    const pe = r => T.y + (r + 1) * T.pitch - 0.06 * T.pitch;

    // chão: ponto discreto em cada lugar vazio; risco de tinta onde a ordem pede um soldado
    const tgt = PATTERNS[alvo], dot = Math.max(1.5, 0.12 * T.cell);
    for (const s of sold) {
      if (s.on || s.anim) continue;
      const x = cx(s.c), y = pe(s.r);
      if (tgt[s.i] > 0) { X.fillStyle = 'rgba(30,26,22,0.55)'; X.fillRect(x - 0.3 * T.cell, y - 1, 0.6 * T.cell, Math.max(1.5, 0.11 * T.cell)); }
      else { X.fillStyle = 'rgba(30,26,22,0.16)'; X.fillRect(x - dot / 2, y - dot, dot, dot); }
    }
    if (!pk) return;

    const simples = tropaSimples();
    for (const s of sold) {   // fileiras de cima primeiro: as de baixo ficam por cima (profundidade)
      const a = s.anim;
      let k = s.k, vis = s.on, dy = 0, sx = 1, sy = 1, alfa = 1;
      if (a) {
        const e = relogio - a.t0;
        if (e < 0) vis = s.on;
        else if (a.tipo === 'sai') { const q = quadros(SAI, easeIn(clamp01(e / DUR.sai))); dy = q.y * ref; sx = sy = q.s; alfa = q.a; vis = true; }
        else if (a.tipo === 'entra') { const q = quadros(ENTRA, easeOut(clamp01(e / DUR.entra))); dy = q.y * ref; sx = sy = q.s; alfa = q.a; vis = true; k = a.k; }
        else if (a.tipo === 'gira') {
          if (e < DUR.meiaVolta) { const q = quadros(GIRO_1, easeIn(e / DUR.meiaVolta)); dy = q.y * ref; sx = q.sx; }
          else { const q = quadros(GIRO_2, easeOut(clamp01((e - DUR.meiaVolta) / (DUR.gira - DUR.meiaVolta)))); dy = q.y * ref; sx = q.sx; k = a.k; }
        }
      }
      if (!vis || alfa <= 0.01) continue;
      // balanço parado: 1 a 3 px, ±3°, no ritmo próprio do soldado; pulinho por cima
      // (qualidade nível 3: o soldado parado só sobe e desce, sem inclinação nem pulinho)
      const u = ((relogio / s.periodo) + s.fase) % 1, w = 2 * Math.PI * u;
      dy += -s.amp * esc * (1 - Math.cos(w)) / 2;
      const rot = simples ? 0 : (3 * Math.PI / 180) * Math.sin(w + 0.6);
      if (s.pulo && !simples) { const p = (relogio - s.pulo.t0) / DUR.pulo; if (p >= 0 && p < 1) dy -= s.pulo.h * esc * Math.sin(Math.PI * Math.pow(p, 0.8)); }
      const img = pk.sold[k][s.tom][s.gris ? 1 : 0];
      X.save();
      X.translate(cx(s.c), pe(s.r) + dy);
      if (rot) X.rotate(rot);
      if (sx !== 1 || sy !== 1) X.scale(Math.max(0.001, sx), sy);
      if (alfa < 1) X.globalAlpha = alfa;
      pintar(X, img, -sw / 2, -sw * (img.h0 / img.w0) * PES, sw);
      X.restore();
    }

    // arremessados: piscam no lugar e voam em arco, girando, até cair e sumir
    for (const f of voando) {
      const e = relogio - f.t0;
      const img = e < PISCA && ((e / 40) | 0) % 2 === 0 ? pk.pisca[f.k] : pk.sold[f.k][f.tom][f.gris ? 1 : 0];
      const tv = Math.max(0, e - PISCA) / 1000;
      const z = Math.max(0, f.vz * tv - 11 * tv * tv);                // altura (células)
      const x = cx(f.c + f.vx * tv * T.pitch / T.pitchX), y = pe(f.r + f.vy * tv) - z * T.pitch;
      const fim = clamp01((e - PISCA - VOO * 0.6) / (VOO * 0.4));
      X.save();
      X.translate(x, y);
      X.rotate(f.vr * tv);
      X.globalAlpha = 1 - fim;
      const sc = 1 - 0.25 * fim;
      X.scale(sc, sc);
      pintar(X, img, -sw / 2, -sw * (img.h0 / img.w0) * PES, sw);
      X.restore();
    }
  }
};

// Ruído da tropa (0 = assentada na ordem ativa, 1 = longe dela), lido do histórico de m.
export function ruidoDe(state) {
  const mh = state && state.mHistory;
  if (!mh || !mh.length) return 0;
  return clamp01(1 - mh[mh.length - 1][state.target]);
}

