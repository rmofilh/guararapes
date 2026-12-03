// Capturas da estética, etapa 3 (cenários, eventos e desempenho), pelo Chromium sem janela.
// Uso: com o servidor no ar (python3 serve.py 8080),
//   node tools/capturas-cenarios.mjs [http://localhost:8080] [docs/capturas/estetica-3] [base-antes]
// Gera:
//   - cada trecho e cada evento, em 1366×768 e 1920×1080, e o cinza de cada trecho;
//   - a passagem do campo aberto para a mata, quadro a quadro (tira e GIF);
//   - o catálogo, prancha X (cenários: silhueta e carimbos sobre cada chão);
//   - a bancada de desempenho nos 4 níveis de qualidade (e, se `base-antes` for dado, na versão de
//     antes servida nesse endereço) e o ritmo real do laço; tudo em resumo.json.
// Com SO_IMAGENS=1, refaz só as imagens e os carimbos, e mantém as medições do resumo.json.

import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { abrirChromium, temMagick } from './cdp.mjs';

const BASE = process.argv[2] || 'http://localhost:8080';
const OUT = process.argv[3] || 'docs/capturas/estetica-3';
const ANTES = process.argv[4] || null;
const RES = [[1366, 768], [1920, 1080]];
const RODADAS = 3;
mkdirSync(join(OUT, 'quadros'), { recursive: true });
const magick = (...a) => execFileSync('magick', a);
const jogo = (cena, extra = '', base = BASE) => `${base}/index.html#shot=${cena}&seed=7${extra}`;
const TRECHOS = ['boqueirao', 'campo', 'mata1', 'mangue', 'mata2', 'recife'];
const EVENTOS = ['sol', 'fumaca', 'mercenarios', 'schkoppe'];

const c = await abrirChromium();
const SO_IMAGENS = process.env.SO_IMAGENS === '1';
const arqResumo = join(OUT, 'resumo.json');
const resumo = SO_IMAGENS && existsSync(arqResumo) ? JSON.parse(readFileSync(arqResumo, 'utf8')) : { bancada: {}, ritmo: {}, carimbos: null };
try {
  // 1. Trechos e eventos
  for (const [W, H] of RES) {
    for (const t of TRECHOS) {
      const f = join(OUT, `trecho-${t}-${W}x${H}.png`);
      await c.abrir(jogo(t), W, H); await c.foto(f, W, H);
      if (temMagick) magick(f, '-colorspace', 'Gray', join(OUT, `trecho-${t}-${W}x${H}-cinza.png`));
    }
    for (const e of EVENTOS) { await c.abrir(jogo('evento-' + e), W, H); await c.foto(join(OUT, `evento-${e}-${W}x${H}.png`), W, H); }
  }

  // 2. Passagem do campo aberto para a mata (1366×768): só o campo, a cada 0,2 s
  {
    const [W, H] = RES[0];
    await c.abrir(jogo('campo'), W, H);
    await c.avaliar(`(() => { const g = __g.game; while (g.state.t < 39) { if (g.state.mode !== 'play') break; __g.tick(1/60); } })()`);
    const L = await c.avaliar('JSON.stringify(__g.L.field)').then(JSON.parse);
    const fotos = [];
    for (let i = 0; i < 36; i++) {
      await c.avaliar(`(() => { for (let k = 0; k < 12; k++) __g.tick(1/60); __g.draw(); })()`);
      const f = join(OUT, 'quadros', `campo-mata-${String(i).padStart(2, '0')}.png`);
      await c.foto(f, W, H, { recorte: { x: L.x, y: 0, width: L.w, height: H } });
      fotos.push(f);
    }
    if (temMagick) {
      magick('-delay', '8', '-loop', '0', ...fotos, '-resize', '60%', join(OUT, 'campo-mata.gif'));
      magick(...fotos.filter((_, i) => i % 4 === 0), '-resize', '40%', '+append', join(OUT, 'campo-mata-sequencia.png'));
    }
  }

  // 3. Catálogo: prancha X (e as opções do carimbo)
  for (const [W, H] of RES) {
    await c.abrir(`${BASE}/catalogo.html?prancha=cenarios&res=${W === 1366 ? 1366 : 1920}&t=0`, W, H);
    await c.foto(join(OUT, `catalogo-cenarios-${W}x${H}.png`), W, H, { inteira: true });
    resumo.carimbos = await c.avaliar('window.__carimbos');
  }

  // 4. Desempenho: bancada (pior caso) por nível; antes da parte A, se a base antiga foi dada
  const bancada = async (url, W, H) => {
    const rs = [];
    for (let k = 0; k <= RODADAS; k++) { await c.abrir(url, W, H); const r = await c.avaliar('__g.bancada(600)'); if (k) rs.push(r); }
    const f = key => rs.map(r => +r[key].toFixed(1));
    return { media: f('media'), p99: f('p99'), pior: f('pior') };
  };
  if (!SO_IMAGENS) for (const [W, H] of RES) for (const cena of ['formacao0', 'mata1']) {
    if (ANTES) resumo.bancada[`antes|${W}x${H}|${cena}`] = await bancada(jogo(cena, '', ANTES), W, H);
    for (let n = 0; n <= 3; n++) {
      const r = await bancada(jogo(cena, `&qualidade=${n}`), W, H);
      resumo.bancada[`nivel${n}|${W}x${H}|${cena}`] = r;
      console.log(`  ${W}×${H} ${cena} nível ${n}:`, JSON.stringify(r));
    }
  }
  // 5. Ritmo real do laço (10 s jogando), com a qualidade automática ligada
  if (!SO_IMAGENS) for (const [W, H] of RES) {
    await c.abrir(jogo('campo'), W, H);
    resumo.ritmo[`${W}x${H}`] = await c.avaliar('__g.ritmo(10)', true);
    console.log(`  ritmo ${W}×${H}:`, JSON.stringify(resumo.ritmo[`${W}x${H}`]));
  }
  resumo.externos = await c.avaliar(`performance.getEntriesByType('resource').map(e => e.name).filter(n => !n.startsWith(location.origin))`);
} finally { await c.fechar(); }
writeFileSync(arqResumo, JSON.stringify(resumo, null, 1));
console.log('pronto:', OUT);
