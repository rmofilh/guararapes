// Capturas da apresentação embutida (os 15 folhetos), pelo Chromium sem janela.
// Uso: com o servidor no ar (python3 serve.py 8080),
//   node tools/capturas-apresentacao.mjs [http://localhost:8080] [docs/capturas/apresentacao/fase-2]
// Gera, em 1366×768:
//   - os 15 folhetos (com a demonstração em andamento onde há uma), as duas páginas do 12 (a 2ª com
//     a comparação pronta) e o 15, a tela final da partida aberta pelo 14;
//   - o GIF do folheto 8 (a demonstração inteira, 10 quadros por segundo; o GIF não vai para o Git);
//   - a bancada (folhetos 8 e 12 com a demonstração repetida), mediana de 4 rodadas: resumo.json;
//   - as mensagens do console (tem que ficar vazio).

import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { abrirChromium, temMagick } from './cdp.mjs';

const BASE = process.argv[2] || 'http://localhost:8080';
const OUT = process.argv[3] || 'docs/capturas/apresentacao/fase-2';
const [W, H] = [1366, 768];
const CENAS = {
  'folheto-01-capa': 'folheto=1',
  'folheto-02-desafio': 'folheto=2',
  'folheto-03-historia-1': 'folheto=3',
  'folheto-04-historia-2': 'folheto=4',
  'folheto-05-memoria-associativa': 'folheto=5&demo=0.35',
  'folheto-06-arquitetura': 'folheto=6&ligacao=44',
  'folheto-07-hebb': 'folheto=7&demo=2.5',
  'folheto-08-algoritmo': 'folheto=8&demo=0.9',
  'folheto-09-ordem': 'folheto=9&demo=2.8',
  'folheto-10-falsa-memoria': 'folheto=10&demo=1.6',
  'folheto-10-memoria-apagada': 'folheto=10&demo=6',
  'folheto-11-lvq': 'folheto=11&demo=3',
  'folheto-12-pagina-1': 'folheto=12&demo=2.3',
  'folheto-12-pagina-2-comparacao': 'folheto=12&pagina=2&demo=2.1&comparar=1',
  'folheto-13-validacao': 'folheto=13',
  'folheto-14-jogar': 'folheto=14',
  'folheto-15-encerramento': 'folheto=15'
};
mkdirSync(OUT, { recursive: true });
const url = c => `${BASE}/index.html#shot=apresentacao&${c}&seed=7`;

const c = await abrirChromium({ porta: 9358 });
const resumo = { bancada: {} };
try {
  for (const [nome, cena] of Object.entries(CENAS)) {
    await c.abrir(url(cena), W, H); await c.foto(join(OUT, `${nome}.png`), W, H);
  }
  // GIF do folheto 8: de 0 a 3 s depois do Espaço, um quadro a cada 0,1 s
  if (temMagick) {
    const tmp = join(OUT, '.gif-8'); mkdirSync(tmp, { recursive: true });
    const quadros = [];
    for (let k = 0; k <= 30; k++) {
      const arq = join(tmp, `q${String(k).padStart(2, '0')}.png`);
      await c.abrir(url(`folheto=8${k ? `&demo=${(k / 10).toFixed(1)}` : ''}`), W, H); await c.foto(arq, W, H);
      quadros.push(arq);
    }
    execFileSync('magick', ['-delay', '10', ...quadros, '-delay', '150', quadros[quadros.length - 1], '-resize', '70%', '-layers', 'Optimize', join(OUT, 'folheto-8.gif')]);
    rmSync(tmp, { recursive: true });
  }
  resumo.console = c.mensagens.slice();
  const med = (rs, k) => { const v = rs.map(r => r[k]).sort((a, b) => a - b); return +v[v.length >> 1].toFixed(2); };
  for (const [w, h] of [[1366, 768], [1920, 1080]]) for (const f of [8, 12]) {
    const rs = [];
    for (let k = 0; k <= 4; k++) {
      await c.abrir(`${BASE}/index.html#shot=apresentacao&folheto=${f}&seed=7&qualidade=0`, w, h);
      const r = await c.avaliar('__g.bancadaApresentacao(600)');
      if (k) rs.push(r);
    }
    resumo.bancada[`${w}x${h}|folheto${f}`] = { media: med(rs, 'media'), p99: med(rs, 'p99'), pior: med(rs, 'pior') };
    console.log(`${w}×${h} folheto ${f}:`, resumo.bancada[`${w}x${h}|folheto${f}`]);
  }
} finally {
  await c.fechar();
}
writeFileSync(join(OUT, 'resumo.json'), JSON.stringify(resumo, null, 2) + '\n');
console.log('console:', resumo.console.length ? resumo.console : 'limpo');
