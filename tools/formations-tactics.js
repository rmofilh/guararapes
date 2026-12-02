// Formações táticas (Fase 2, nova direção): mede as propostas na rede antes de integrar.
// Uso: node tools/formations-tactics.js   → docs/formacoes/taticas.md e imagens

import fs from 'node:fs';
import { evaluate, sideBySide } from './formations-lab.js';
import { PATTERNS } from '../src/net/formations.js';
import { DMG } from '../src/config.js';

const S = 10, N = S * S;
const make = f => Int8Array.from({ length: N }, (_, i) => (f((i / S) | 0, i % S) ? 1 : -1));

// A: linha de tiro, 5 fileiras (linhas 3 a 7).
const linha = make(r => r >= 3 && r <= 7);
// S: cunha de assalto, ponta para cima. Larguras por linha, centradas.
const wedge = widths => make((r, c) => { const w = widths[r]; return w > 0 && c >= (S - w) / 2 && c < (S + w) / 2; });
const CUNHAS = { 'cunha': [2, 2, 4, 4, 6, 6, 8, 8, 10, 10] };
// D: ordem dispersa.
const DISPERSAS = {
  'tabuleiro (1×1)': make((r, c) => (r + c) % 2 === 0),
  'grupos 2×2 em tabuleiro': make((r, c) => ((r >> 1) + (c >> 1)) % 2 === 0),
  // 9 grupos de 2×2 centrados (linhas/colunas 1–2, 4–5, 7–8), com vão de 1 entre eles
  'grupos 2×2 espaçados (vão de 1)': make((r, c) => r % 3 !== 0 && c % 3 !== 0)
};

const frac = p => p.reduce((s, x) => s + (x > 0), 0) / p.length;
const pct = x => `${Math.round(x * 100)}%`, pct1 = x => `${(x * 100).toFixed(1).replace('.', ',')}%`;
const fm = x => (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(2).replace('.', ',');
const grid = p => '```\n' + Array.from({ length: S }, (_, r) => Array.from({ length: S }, (_, c) => (p[r * S + c] > 0 ? '#' : '.')).join('')).join('\n') + '\n```';

const base = evaluate(PATTERNS, S);
const head = '| Combinação | % de +1 (A/S/D) | m (A·S / A·D / S·D) | Ponto fixo | Recuperação após "Bom" | Recuperação 20 aleatórios | Ordem ≤ 2 varreduras | Falsa memória após "Erro" | Falsa memória de estado aleatório |\n|---|---|---|---|---|---|---|---|---|';
const TOL = 0.02;
const mark = (x, b) => (x <= b + TOL ? ' ✔' : ' ✘');
const row = (name, r, b) => `| ${name} | ${r.fracs.map(pct).join(' / ')} | ${r.m.map(fm).join(' / ')} | ${r.fixed.every(Boolean) ? 'sim' : 'NÃO'} | ${r.recBom.map(pct).join(' / ')} | ${r.rec20.map(pct).join(' / ')} | ${r.order ? 'sim' : 'NÃO'} | ${pct1(r.falseErro)}${b ? mark(r.falseErro, b.falseErro) : ''} | ${pct1(r.falseRandom)}${b ? mark(r.falseRandom, b.falseRandom) : ''} |`;

const out = 'docs/formacoes';
fs.mkdirSync(out, { recursive: true });
const lines = ['# Formações táticas: métricas (grade 10×10)\n',
  'Mesmas medidas da Fase 1. ✔ = não pior que hoje (até +2 pontos, dentro do ruído das amostras); ✘ = pior.\n',
  head, row('atuais (anel / faixa horizontal / faixa vertical)', base)];
const results = [];
for (const [cn, widths] of Object.entries(CUNHAS)) for (const [dn, d] of Object.entries(DISPERSAS)) {
  const P = [linha, wedge(widths), d];
  const fr = P.map(frac), mx = Math.max(...[[0, 1], [0, 2], [1, 2]].map(([a, b]) => Math.abs(P[a].reduce((s, x, i) => s + x * P[b][i], 0) / N)));
  const ok = fr.every(f => f >= 0.35 && f <= 0.65) && mx <= 0.25;
  const r = evaluate(P, S);
  results.push({ cn, dn, P, r, ok });
}
for (const x of results) lines.push(row(`linha de tiro + ${x.cn} + ${x.dn}${x.ok ? '' : ' (fora dos limites)'}`, x.r, base));
// Mesma medida com o dano do Erro rebalanceado (38), comparando com as formações atuais no mesmo dano.
const dmg0 = DMG.erro;
DMG.erro = 38;
const base38 = evaluate(PATTERNS, S);
lines.push('', `Com o dano do "Erro" rebalanceado para 38 neurônios (hoje: ${dmg0}), comparando com as formações atuais no mesmo dano:\n`, head, row('atuais (anel / faixa horizontal / faixa vertical)', base38));
for (const x of results) { const r = evaluate(x.P, S); x.r38 = r; lines.push(row(`linha de tiro + ${x.cn} + ${x.dn}`, r, base38)); }
DMG.erro = dmg0;
lines.push('');
// imagens: a combinação principal (cunha 0–9) com cada dispersa
let k = 0;
for (const x of results) {
  if (x.cn !== Object.keys(CUNHAS)[0]) continue;
  const name = `taticas-${++k}.png`;
  sideBySide(x.P, S, `${out}/${name}`);
  lines.push(`### Linha de tiro + ${x.cn} + ${x.dn}\n`, `![${x.dn}](${name})\n`, ...x.P.map(grid), '');
  const top = Object.entries(x.r.afterErro).filter(([n]) => /mistura|inversa|outra$/.test(n)).sort((a, b) => b[1] - a[1]).slice(0, 3);
  lines.push(`Falsas memórias mais comuns depois de um "Erro": ${top.map(([n, v]) => `${n} (${pct1(v / 1500)})`).join(', ') || 'nenhuma'}.\n`);
}
fs.writeFileSync(`${out}/taticas.md`, lines.join('\n') + '\n');
for (const x of results) console.log('r38 falsaErro', pct1(x.r38.falseErro), 'base38', pct1(base38.falseErro), '|', x.ok ? ' ' : '!', x.cn.padEnd(8), x.dn.padEnd(32), x.r.fracs.map(pct).join('/'), x.r.m.map(fm).join(' '), 'fixo', x.r.fixed.every(Boolean), 'bom', x.r.recBom.map(pct).join('/'), 'ordem', x.r.order, 'falsaErro', pct1(x.r.falseErro), 'aleat', pct1(x.r.falseRandom));
console.log('base falsaErro', pct1(base.falseErro), 'aleat', pct1(base.falseRandom));
