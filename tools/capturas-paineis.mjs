// Capturas da estética, etapa 5 (painéis laterais), pelo Chromium sem janela.
// Uso: com o servidor no ar (python3 serve.py 8080),
//   node tools/capturas-paineis.mjs [http://localhost:8080] [docs/capturas/estetica-5] [base-antes]
// Gera:
//   - a tela inteira durante a partida, em 1366×768 e 1920×1080: campo aberto, mata (com o aviso do
//     trecho), um evento ativo e a chegada a Recife;
//   - se `base-antes` for dado (a versão de antes servida nesse endereço): as mesmas telas de antes e
//     o antes e depois lado a lado;
//   - a bancada de desempenho (pior caso, com os painéis redesenhados a cada troca de ordem), antes e
//     depois intercalados, nos níveis de qualidade 0 e 3, mediana de 4 rodadas: bancada.md e resumo.json;
//   - as mensagens do console durante as capturas (tem que ficar vazio).

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { abrirChromium, temMagick } from './cdp.mjs';

const BASE = process.argv[2] || 'http://localhost:8080';
const OUT = process.argv[3] || 'docs/capturas/estetica-5';
const ANTES = process.argv[4] || null;
const RES = [[1366, 768], [1920, 1080]];
const CENAS = { campo: 'tempo&t=30', mata: 'tempo&t=46.2', evento: 'evento-sol', recife: 'tempo&t=113' };
const RODADAS = 4;
mkdirSync(OUT, { recursive: true });
const magick = (...a) => execFileSync('magick', a);
const jogo = (cena, base = BASE, extra = '') => `${base}/index.html#shot=${cena}&seed=7${extra}`;

const c = await abrirChromium({ porta: 9353 });
const resumo = { bancada: {} };
try {
  for (const [W, H] of RES) for (const [nome, cena] of Object.entries(CENAS)) {
    const depois = join(OUT, `${nome}-${W}x${H}.png`);
    await c.abrir(jogo(cena), W, H); await c.foto(depois, W, H);
    if (ANTES) {
      const antes = join(OUT, `antes-${nome}-${W}x${H}.png`);
      await c.abrir(jogo(cena, ANTES), W, H); await c.foto(antes, W, H);
      if (temMagick) magick(antes, depois, '+append', '-resize', W === 1366 ? '60%' : '45%', join(OUT, `antes-depois-${nome}-${W}x${H}.png`));
    }
  }
  // o console das capturas; a bancada (só depuração) lê pixels do canvas e o Chromium avisa
  // "willReadFrequently" a cada leitura, antes e depois: esses avisos ficam fora
  resumo.console = c.mensagens.slice();
  // antes e depois intercalados (o mesmo estado da máquina para os dois); mediana das rodadas
  const med = (rs, k) => { const v = rs.map(r => r[k]).sort((a, b) => a - b); return +v[v.length >> 1].toFixed(2); };
  const tabela = ['| Resolução · cena · nível | Média antes → depois | p99 antes → depois | Pior antes → depois |', '|---|---|---|---|'];
  for (const [W, H] of RES) for (const cena of ['formacao0', 'mata1']) for (const n of [0, 3]) {
    const rs = { antes: [], depois: [] };
    for (let k = 0; k <= RODADAS; k++) for (const [rot, base] of [['antes', ANTES], ['depois', BASE]]) {
      if (!base) continue;
      await c.abrir(jogo(cena, base, `&qualidade=${n}`), W, H);
      const r = await c.avaliar('__g.bancada(600)');
      if (k) rs[rot].push(r);   // a primeira rodada só aquece
    }
    for (const rot of ['antes', 'depois']) if (rs[rot].length)
      resumo.bancada[`${rot}|${W}x${H}|${cena}|nivel${n}`] = { media: med(rs[rot], 'media'), p99: med(rs[rot], 'p99'), pior: med(rs[rot], 'pior') };
    const A = resumo.bancada[`antes|${W}x${H}|${cena}|nivel${n}`], D = resumo.bancada[`depois|${W}x${H}|${cena}|nivel${n}`];
    const par = k => (A ? `${A[k].toFixed(2)} → ` : '') + D[k].toFixed(2);
    tabela.push(`| ${W}×${H} · ${cena} · ${n} | ${par('media')} | ${par('p99')} | ${par('pior')} |`);
    console.log(tabela[tabela.length - 1]);
  }
  writeFileSync(join(OUT, 'bancada.md'), tabela.join('\n') + '\n');
} finally {
  resumo.console ??= c.mensagens;
  console.log('console das capturas:', resumo.console.length ? JSON.stringify(resumo.console) : 'limpo');
  await c.fechar();
}
writeFileSync(join(OUT, 'resumo.json'), JSON.stringify(resumo, null, 1));
console.log('pronto:', OUT);
