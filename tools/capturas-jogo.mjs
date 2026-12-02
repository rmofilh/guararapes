// Capturas do jogo para a estética, etapa 2 (tropa e inimigos), sem dependências além do Chromium.
//
// Uso (com o servidor no ar):  python3 serve.py 8090  e, em outro terminal,
//   node tools/capturas-jogo.mjs [http://localhost:8090] [pasta de saída]
// Gera:
//   - o jogo em 1366×768 e 1920×1080, no campo aberto e na mata (e as mesmas cenas em tons de cinza);
//   - quadros de uma troca de formação (A → S) e de um golpe de Erro, com tira e GIF;
//   - o catálogo: terços (antes e depois da textura), inimigos e o teste de silhueta;
//   - resumo.json com a medição real do pior quadro (tick + desenho) no Chromium.

import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { abrirChromium, temMagick } from './cdp.mjs';

const BASE = process.argv[2] || 'http://localhost:8090';
const OUT = process.argv[3] || 'docs/capturas/estetica-2';
const RES = [[1366, 768], [1920, 1080]];
mkdirSync(join(OUT, 'quadros'), { recursive: true });

const c = await abrirChromium();
const jogo = (cena, seed = 7) => `${BASE}/index.html#shot=${cena}&seed=${seed}`;
const magick = (...a) => execFileSync('magick', a);
// fonte dos rótulos de tempo nas tiras (a serifada do sistema, se houver fc-match)
const FONTE = (() => { try { return execFileSync('fc-match', ['serif', '-f', '%{file}']).toString().trim(); } catch { return 'serif'; } })();

try {
  // 1. O jogo
  for (const [W, H] of RES) for (const cena of ['campo', 'mata1']) {
    const f = join(OUT, `jogo-${cena}-${W}x${H}.png`);
    await c.abrir(jogo(cena), W, H);
    await c.foto(f, W, H);
    if (temMagick) magick(f, '-colorspace', 'Gray', join(OUT, `jogo-${cena}-${W}x${H}-cinza.png`));
  }

  // 2. Sequências quadro a quadro (1366×768), avançando a partida pelo console
  const W = 1366, H = 768;
  async function sequencia(nome, cena, antes, nQuadros, ticks, area) {
    await c.abrir(jogo(cena), W, H);
    if (antes) await c.avaliar(antes);
    const L = await c.avaliar('(({troop, impactY, field}) => ({troop, impactY, field}))(__g.L)');
    const r = area(L), arquivos = [];
    for (let k = 0; k < nQuadros; k++) {
      await c.quadro();
      const ms = Math.round(k * ticks * 1000 / 60);
      const f = join(OUT, 'quadros', `${nome}-${String(ms).padStart(4, '0')}ms.png`);
      await c.foto(f, W, H, { recorte: r });
      arquivos.push(f);
      await c.avaliar(`for (let i = 0; i < ${ticks}; i++) __g.tick(1 / 60)`);
    }
    if (temMagick) {
      const ampl = arquivos.map(f => { const g = f.replace('.png', '-2x.png'); magick(f, '-filter', 'point', '-resize', '200%', g); return g; });
      const rot = ampl.map((f, i) => { const g = f.replace('-2x.png', '-rot.png'); magick(f, '-gravity', 'north', '-background', '#EFE3C8', '-splice', '0x22', '-font', FONTE, '-pointsize', '15', '-fill', '#1E1A16', '-annotate', '+0+3', `${Math.round(i * ticks * 1000 / 60)} ms`, g); return g; });
      magick('montage', ...rot.filter((_, i) => i % 2 === 0), '-tile', '6x', '-geometry', '+4+4', '-background', '#1E1A16', join(OUT, `${nome}-sequencia.png`));
      magick('-delay', String(Math.round(ticks * 100 / 60)), '-loop', '0', ...ampl, '-delay', '90', ampl[ampl.length - 1], join(OUT, `${nome}.gif`));
      for (const f of [...ampl, ...rot]) rmSync(f);
      console.log(`  ${join(OUT, `${nome}-sequencia.png`)}  ${join(OUT, `${nome}.gif`)}`);
    }
  }
  const tropaArea = L => {
    const x = Math.floor(L.troop.x - 40), y = Math.floor(L.troop.y - 60);
    return { x, y, width: Math.ceil(L.troop.w + 80), height: H - y };
  };
  console.log('troca A → S:');
  await sequencia('troca-A-S', 'formacao0', '__g.state.cool = 0, __g.giveOrder(1)', 30, 2, tropaArea);
  console.log('golpe de Erro:');
  await sequencia('golpe-erro', 'erro', null, 36, 2, L => {
    const x = Math.floor(L.troop.x - 60), y = Math.floor(L.impactY - 150);
    return { x, y, width: Math.ceil(L.troop.w + 120), height: H - y };
  });

  // 3. Catálogo: antes e depois da textura, inimigos e teste de silhueta
  for (const [Wc, Hc] of RES) {
    for (const p of ['tercos', 'inimigos']) {
      await c.abrir(`${BASE}/catalogo.html?prancha=${p}&t=0`, Wc, Hc);
      await c.foto(join(OUT, `catalogo-${p}-${Wc}x${Hc}.png`), Wc, Hc);
    }
  }
  await c.abrir(`${BASE}/catalogo.html?prancha=silhueta&t=0`, 1920, 1080);
  await c.foto(join(OUT, 'silhueta.png'), 1920, 1080, { inteira: true });

  // 4. Medição real: tick + desenho, pior caso (ordem nova a cada 0,4 s, golpe de Erro a cada 0,67 s)
  const resumo = {};
  for (const [Wm, Hm] of RES) {
    await c.abrir(jogo('formacao0'), Wm, Hm);
    const r = await c.avaliar('__g.bancada(600)');
    resumo[`${Wm}x${Hm}`] = Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(3) : v]));
    console.log(`  bancada ${Wm}×${Hm}:`, resumo[`${Wm}x${Hm}`]);
  }
  resumo.fontes = await c.avaliar(`['400 16px "IM Fell English"', 'italic 400 16px "IM Fell English"'].map(f => document.fonts.check(f))`);
  resumo.externos = await c.avaliar(`performance.getEntriesByType('resource').map(r => r.name).filter(n => !n.startsWith(location.origin) && !n.startsWith('blob:') && !n.startsWith('data:'))`);
  writeFileSync(join(OUT, 'resumo.json'), JSON.stringify(resumo, null, 2));
} finally {
  await c.fechar();
}
