// Laboratório das formações (Fase 1): mede cada combinação de desenhos na rede de Hopfield.
// Uso: node tools/formations-lab.js [10|12]   → imagens e relatório em docs/formacoes/

import { HopfieldNet } from '../src/net/hopfield.js';
import { makeRng } from '../src/engine/random.js';
import { LAMBDA, DMG } from '../src/config.js';
import { DESIGNS, parse } from './formations-designs.js';

const overlap = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s / a.length; };
const frac = p => p.reduce((s, x) => s + (x > 0), 0) / p.length;

// Variantes de um desenho: espelhos e deslocamentos de ±1 célula (sem perder soldados).
export function variants(p, side) {
  const get = (q, r, c) => q[r * side + c];
  const xf = [
    ['', (r, c) => [r, c]], ['espelho ↔', (r, c) => [r, side - 1 - c]],
    ['espelho ↕', (r, c) => [side - 1 - r, c]], ['giro 180°', (r, c) => [side - 1 - r, side - 1 - c]]
  ];
  const out = [];
  for (const [name, f] of xf) for (const dy of [-1, 0, 1]) for (const dx of [-1, 0, 1]) {
    const q = new Int8Array(side * side).fill(-1);
    let ok = true;
    for (let r = 0; r < side && ok; r++) for (let c = 0; c < side; c++) {
      const [sr, sc] = f(r, c);
      if (get(p, sr, sc) < 0) continue;
      const nr = r + dy, nc = c + dx;
      if (nr < 0 || nr >= side || nc < 0 || nc >= side) { ok = false; break; }
      q[nr * side + nc] = 1;
    }
    if (ok) out.push({ name: [name, dx || dy ? `desloc. (${dx},${dy})` : ''].filter(Boolean).join(', ') || 'original', p: q });
  }
  return out;
}

// Dano localizado como no jogo (amostragem ponderada perto do impacto).
function pickNear(side, r0, c0, sigma, n, rng) {
  const keys = [];
  for (let i = 0; i < side * side; i++) {
    const r = (i / side) | 0, c = i % side;
    const w = Math.exp(-((r - r0) ** 2 + (c - c0) ** 2) / (2 * sigma * sigma)) + 1e-4;
    keys.push([-Math.log(rng.next() + 1e-12) / w, i]);
  }
  keys.sort((a, b) => a[0] - b[0]);
  return keys.slice(0, n).map(k => k[1]);
}
const SIGMA = [2.6, 3.6, 2.2];

function settle(net, maxSweeps = 30) {
  for (let s = 0; s < maxSweeps && !net.isStable(1); s++) net.sweep();
  return net.isStable(1);
}

// Classifica um estado: formação k, inversa de k, mistura sign(±p±p±p) ou outra.
function classify(v, P) {
  for (let k = 0; k < P.length; k++) {
    const m = overlap(v, P[k]);
    if (m === 1) return `formação ${k}`;
    if (m === -1) return `inversa ${k}`;
  }
  for (const s0 of [1, -1]) for (const s1 of [1, -1]) for (const s2 of [1, -1]) {
    let eq = true;
    for (let i = 0; i < v.length && eq; i++) {
      const x = s0 * P[0][i] + s1 * P[1][i] + s2 * P[2][i];
      if (x !== 0 && Math.sign(x) !== v[i]) eq = false;
    }
    if (eq) return `mistura ${s0 > 0 ? '+' : '−'}p₀${s1 > 0 ? '+' : '−'}p₁${s2 > 0 ? '+' : '−'}p₂`;
  }
  return 'outra';
}

// Estimativa rápida: fração de golpes "Erro" sem ordem que terminam em falsa memória.
export function falseAfterErro(P, side, trials = 300, seed = 5) {
  const N = side * side, rng = makeRng(seed), net = new HopfieldNet(P, rng), sigS = side / 10;
  const dmgErro = Math.round(DMG.erro * N / 100);
  let bad = 0;
  for (let t = 0; t < trials; t++) {
    const k = t % 3, type = (t / 3 | 0) % 3, r0 = type === 2 ? (1 + rng.next() * 6) * sigS : 0, c0 = 1 + rng.int(side - 2);
    net.reset(P[k]); net.flip(pickNear(side, r0, c0, SIGMA[type] * sigS, dmgErro, rng)); settle(net);
    let best = -1; for (const p of P) best = Math.max(best, overlap(net.v, p));
    if (best < 1) bad++;
  }
  return bad / trials;
}

export function evaluate(P, side, { trials = 500, seed = 1 } = {}) {
  const N = side * side, scale = N / 100, rng = makeRng(seed);
  const dmgBom = Math.round(DMG.bom * scale), dmgErro = Math.round(DMG.erro * scale), sigS = side / 10;
  const net = new HopfieldNet(P, rng);
  const res = { fracs: P.map(frac), m: [overlap(P[0], P[1]), overlap(P[0], P[2]), overlap(P[1], P[2])] };
  // ponto fixo
  res.fixed = P.map(p => { net.reset(p); net.sweep(); return overlap(net.v, p) === 1; });
  // recuperação após "Bom" (dano localizado como no jogo) e com ruído aleatório
  const recover = (k, flips) => { net.reset(P[k]); net.v = Int8Array.from(P[k]); net.flip(flips); settle(net); return overlap(net.v, P[k]) === 1; };
  res.recBom = P.map((_, k) => {
    let ok = 0;
    for (let t = 0; t < trials; t++) {
      const type = t % 3, r0 = type === 2 ? (1 + rng.next() * 6) * sigS : 0, c0 = 1 + rng.int(side - 2);
      ok += recover(k, pickNear(side, r0, c0, SIGMA[type] * sigS, dmgBom, rng));
    }
    return ok / trials;
  });
  res.rec20 = P.map((_, k) => { let ok = 0; for (let t = 0; t < trials; t++) ok += recover(k, rng.shuffle(N).slice(0, Math.round(20 * scale))); return ok / trials; });
  // ordem: chega ao alvo em ≤ 2 varreduras
  res.order = true;
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (a !== b) for (let s = 0; s < 10; s++) {
    net.reset(P[a]); net.setBias(P[b], LAMBDA); net.sweep(); net.sweep();
    if (overlap(net.v, P[b]) !== 1) res.order = false;
  }
  // falsas memórias: (a) estados aleatórios; (b) golpe "Erro" sem ordem
  const count = (arr) => arr.reduce((o, k) => (o[k] = (o[k] || 0) + 1, o), {});
  const rand = [];
  for (let t = 0; t < 2000; t++) { net.reset(P[0]); net.v = Int8Array.from({ length: N }, () => (rng.next() < 0.5 ? 1 : -1)); settle(net); rand.push(classify(net.v, P)); }
  res.random = count(rand);
  const hit = [];
  for (let t = 0; t < 1500; t++) {
    const k = t % 3, type = (t / 3 | 0) % 3, r0 = type === 2 ? (1 + rng.next() * 6) * sigS : 0, c0 = 1 + rng.int(side - 2);
    net.reset(P[k]); net.flip(pickNear(side, r0, c0, SIGMA[type] * sigS, dmgErro, rng)); settle(net);
    const c = classify(net.v, P);
    hit.push(c === `formação ${k}` ? 'volta à mesma' : c.startsWith('formação') ? 'outra formação' : c);
  }
  res.afterErro = count(hit);
  const bad = o => Object.entries(o).filter(([k]) => !k.startsWith('formação') && k !== 'volta à mesma' && k !== 'outra formação').reduce((s, [, v]) => s + v, 0);
  res.falseRandom = bad(res.random) / 2000;
  res.falseErro = bad(res.afterErro) / 1500;
  return res;
}

// ---------- Busca e relatório ----------
import fs from 'node:fs';
import path from 'node:path';
import { image } from './lib/png.js';

// Transformações que mantêm a arma "de pé" (o facão pode girar à vontade).
const ALLOWED = { espingarda: ['original', 'espelho ↔'], facao: null, arco: ['original', 'espelho ↔'] };
const allowed = (w, name) => !ALLOWED[w] || ALLOWED[w].some(a => name === a || name.startsWith(a + ',') || (a === 'original' && name.startsWith('desloc')));

export function search(side) {
  const D = DESIGNS[side], weapons = ['espingarda', 'facao', 'arco'];
  const pool = weapons.map(w => Object.entries(D[w]).flatMap(([dn, s]) =>
    variants(parse(s), side).filter(v => allowed(w, v.name)).map(v => ({ design: dn, ...v, f: frac(v.p) }))
      .filter(v => v.f >= 0.35 && v.f <= 0.65)));
  const byTriple = new Map();   // candidatas de cada trio de desenhos
  for (const a of pool[0]) for (const b of pool[1]) {
    const mab = Math.abs(overlap(a.p, b.p)); if (mab > 0.25) continue;
    for (const c of pool[2]) {
      const mx = Math.max(mab, Math.abs(overlap(a.p, c.p)), Math.abs(overlap(b.p, c.p)));
      if (mx > 0.25) continue;
      const key = `${a.design}|${b.design}|${c.design}`;
      const cost = mx + 0.001 * [a, b, c].filter(v => v.name !== 'original').length;
      if (!byTriple.has(key)) byTriple.set(key, []);
      byTriple.get(key).push({ cost, mx, parts: [a, b, c] });
    }
  }
  // Em cada trio: entre as 25 variantes de menor |m|, a que menos cai em falsa memória depois de um "Erro".
  const out = [];
  for (const list of byTriple.values()) {
    list.sort((x, y) => x.cost - y.cost);
    let best = null;
    for (const c of list.slice(0, 25)) {
      c.fe = falseAfterErro(c.parts.map(v => v.p), side);
      if (!best || c.fe < best.fe - 1e-9 || (Math.abs(c.fe - best.fe) < 1e-9 && c.cost < best.cost)) best = c;
    }
    out.push(best);
  }
  return out.sort((x, y) => x.fe - y.fe || x.cost - y.cost);
}

const RED = [178, 54, 31], DARK = [124, 34, 19], PAPER = [239, 231, 212], DOT = [205, 196, 178];
function drawGrid(img, p, side, ox, oy, C, G) {
  for (let i = 0; i < side * side; i++) {
    const r = (i / side) | 0, c = i % side, x = ox + c * (C + G), y = oy + r * (C + G);
    if (p[i] > 0) { img.rect(x, y, C, C, RED); img.rect(x, y + C - Math.round(C * 0.22), C, Math.round(C * 0.22), DARK); }
    else { img.rect(x, y, C, C, PAPER); img.rect(x + (C >> 1) - 2, y + (C >> 1) - 2, 4, 4, DOT); }
  }
}
export function sideBySide(ps, side, file, C = 24, G = 3) {
  const gw = side * C + (side - 1) * G, PAD = 24;
  const img = image(PAD + ps.length * (gw + PAD), gw + 2 * PAD);
  ps.forEach((p, k) => drawGrid(img, p, side, PAD + k * (gw + PAD), PAD, C, G));
  fs.writeFileSync(file, img.encode());
}

const pct = x => `${Math.round(x * 100)}%`;
const TOL = 0.02;   // ruído estatístico das amostras (±1 ponto; 2 pontos ≈ 2 desvios)
const pct1 = x => `${(x * 100).toFixed(1).replace('.', ',')}%`;
const fm = x => (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(2).replace('.', ',');

if (import.meta.url === `file://${process.argv[1]}`) {
  const sides = process.argv[2] && process.argv[2] !== 'todas' ? [+process.argv[2]] : Object.keys(DESIGNS).map(Number);
  const top = +process.argv[3] || 4;
  const out = 'docs/formacoes';
  fs.mkdirSync(out, { recursive: true });
  const { PATTERNS } = await import('../src/net/formations.js');
  let base = null;
  base = evaluate(PATTERNS, 10);
  const lines = [];
  const row = (name, r) => `| ${name} | ${r.fracs.map(pct).join(' / ')} | ${r.m.map(fm).join(' / ')} | ${r.fixed.every(Boolean) ? 'sim' : 'NÃO'} | ${r.recBom.map(pct).join(' / ')} | ${r.rec20.map(pct).join(' / ')} | ${r.order ? 'sim' : 'NÃO'} | ${pct1(r.falseErro)}${base && r !== base ? (r.falseErro <= base.falseErro + TOL ? ' ✔' : ' ✘') : ''} | ${pct1(r.falseRandom)}${base && r !== base ? (r.falseRandom <= base.falseRandom + TOL ? ' ✔' : ' ✘') : ''} |`;
  const head = '| Combinação | % de +1 (A/S/D) | m (A·S / A·D / S·D) | Ponto fixo | Recuperação após "Bom" | Recuperação 20 aleatórios | Ordem ≤ 2 varreduras | Falsa memória após "Erro" | Falsa memória de estado aleatório |\n|---|---|---|---|---|---|---|---|---|';
  lines.push('# Propostas de formações (Fase 1)\n',
    'Como ler: **% de +1** é a fração de soldados de cada formação (exigido: 35–65%). **m** é a sobreposição entre pares (exigido: |m| ≤ 0,25). ' +
    '**Ponto fixo**: com pesos limpos e b = 0, a formação não muda numa varredura. **Recuperação após "Bom"**: 500 golpes por formação com o dano do jogo ' +
    `(${DMG.bom} neurônios em volta do impacto, escalado por N/100) e a rede volta sozinha à formação (exigido: ≥ 95%). ` +
    '**Falsa memória após "Erro"**: 1500 golpes "Erro" sem ordem; fração que termina fora das 3 formações (mistura ou formação invertida), que é a derrota por falsa memória. ' +
    '**Falsa memória de estado aleatório**: 2000 estados aleatórios convergidos. ✔ = não pior que hoje (diferença até +2 pontos, dentro do ruído das amostras, de cerca de ±1 ponto); ✘ = pior que hoje.\n',
    'Linha de base (formações atuais, 10×10):\n', head, row('atuais (anel/faixas)', base), '');
  for (const side of sides) {
    // catálogo
    const all = ['espingarda', 'facao', 'arco'].flatMap(w => Object.entries(DESIGNS[side][w]).map(([n, s]) => [n, parse(s)]));
    sideBySide(all.map(x => x[1]), side, path.join(out, `catalogo-${side}x${side}.png`), 16, 2);
    lines.push(`## Grade ${side}×${side}\n`, `Catálogo (da esquerda para a direita): ${all.map(x => x[0]).join(' · ')}\n`, `![catálogo](catalogo-${side}x${side}.png)\n`);
    const combos = search(side);
    lines.push(`${combos.length} trios de desenhos cumprem 35–65% e |m| ≤ 0,25. Os ${Math.min(top, combos.length)} com menos falsas memórias depois de um "Erro" (variante escolhida em cada trio):\n`, head);
    const detail = [];
    // As melhores e, para cada desenho que ficou de fora, a melhor combinação que o usa.
    const shown = combos.slice(0, top);
    for (const [w, k] of [['espingarda', 0], ['facao', 1], ['arco', 2]]) for (const dn of Object.keys(DESIGNS[side][w])) {
      if (!shown.some(c => c.parts[k].design === dn)) { const c = combos.find(c => c.parts[k].design === dn); if (c) shown.push(c); }
    }
    shown.forEach((c, i) => {
      const id = `${side}-${String.fromCharCode(65 + i)}`;
      const P = c.parts.map(v => v.p);
      const r = evaluate(P, side);
      const name = `**${id}**: ${c.parts.map(v => `${v.design}${v.name !== 'original' ? ` (${v.name})` : ''}`).join(' + ')}`;
      lines.push(row(name, r));
      sideBySide(P, side, path.join(out, `combo-${id}.png`));
      const top3 = Object.entries(r.afterErro).filter(([k]) => /mistura|inversa|outra$/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 3);
      detail.push(`### ${id}\n\n![${id}](combo-${id}.png)\n\n${c.parts.map(v => '```\n' + Array.from({ length: side }, (_, rr) => Array.from({ length: side }, (_, cc) => v.p[rr * side + cc] > 0 ? '#' : '.').join('')).join('\n') + '\n```').join('\n')}\n\nFalsas memórias mais comuns depois de um "Erro" sem ordem: ${top3.map(([k, v]) => `${k} (${pct(v / 1500)})`).join(', ') || 'nenhuma'}.\n`);
      console.log(id, c.mx.toFixed(2), r.fixed.every(Boolean), r.recBom.map(pct).join('/'), 'falsa erro', pct(r.falseErro), 'aleat', pct(r.falseRandom));
    });
    lines.push('', ...detail);
  }
  const top3b = Object.entries(base.afterErro).filter(([k]) => /mistura|inversa/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 3);
  lines.push(`\nLinha de base, falsas memórias mais comuns depois de um "Erro": ${top3b.map(([k, v]) => `${k} (${pct(v / 1500)})`).join(', ')}.`);
  lines.push('', '## Se a escolha for 12×12', '',
    'N passa de 100 para 144. Para o jogo ficar igual, escalam junto: dano por nota (Bom 8 → 12, Erro 48 → 69), ' +
    'velocidade de atualização (260 → 374 neurônios/s, mesmas varreduras por segundo), espalhamento do golpe (σ ×1,2), ' +
    'pontos de chegada das ameaças (colunas 1..10, centro 5,5) e o tamanho do soldado na tela (a tropa ocupa o mesmo espaço). ' +
    'Os limites de nota e de falsa memória são frações de N e não mudam. Depois disso, os bots são conferidos e o balanceamento é refeito se precisar.');
  fs.writeFileSync(path.join(out, 'propostas.md'), lines.join('\n') + '\n');
  console.log('base: falsa erro', pct(base.falseErro), 'aleat', pct(base.falseRandom));
}
