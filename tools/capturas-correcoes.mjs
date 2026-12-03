// Capturas das correções C1–C3 (depois da etapa 4), pelo Chromium sem janela.
// Uso: com o servidor no ar (python3 serve.py 8080),
//   node tools/capturas-correcoes.mjs [http://localhost:8080] [docs/capturas/correcoes]
// Gera (recortes do campo, 1366×768, jogador perfeito):
//   - C1: os avisos no alto (cada trecho e evento, em 1366×768 e 1920×1080) e uma sequência com uma
//     ameaça passando por baixo do aviso (translúcido);
//   - C2: a entrada na mata (43,5 → 48 s) e a saída (64 → 66 s), sem a linha de copas cortadas;
//   - C3: a chegada a Recife, de 1:48 a 1:56 (t = 108 … 116 s).

import { mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { abrirChromium, temMagick } from './cdp.mjs';

const BASE = process.argv[2] || 'http://localhost:8080';
const OUT = process.argv[3] || 'docs/capturas/correcoes';
mkdirSync(OUT, { recursive: true });
const magick = (...a) => execFileSync('magick', a);
const jogo = (cena, extra = '') => `${BASE}/index.html#shot=${cena}&seed=7${extra}`;

const c = await abrirChromium({ porta: 9351 });
try {
  // C1: cada aviso parado no meio do balanço, nas duas resoluções principais
  for (const [W, H] of [[1366, 768], [1920, 1080]]) {
    const F = { x: Math.floor((W - Math.round(W * 0.4)) / 2), w: Math.round(W * 0.4) };   // o campo (layout.js)
    const fotos = [];
    for (const cena of ['boqueirao', 'campo', 'mata1', 'mangue', 'mata2', 'recife', 'aviso-sol', 'aviso-mercenarios', 'aviso-fumaca', 'aviso-schkoppe']) {
      await c.abrir(jogo(cena), W, H);
      const f = join(OUT, `aviso-${cena.replace('aviso-', 'evento-')}-${W}x${H}.png`);
      await c.foto(f, W, H);
      fotos.push(f);
    }
    if (temMagick) magick(...fotos, '-crop', `${F.w}x${Math.round(H * 0.32)}+${F.x}+0`, '+repage', '+append', '-resize', '50%', join(OUT, `avisos-${W}x${H}.png`));
  }

  // Sequências (1366×768, só o campo)
  const [W, H] = [1366, 768];
  const seq = async (nome, t, n, cada, alto = H) => {
    await c.abrir(jogo('tempo', `&t=${t}`), W, H);
    const F = await c.avaliar('JSON.stringify(__g.L.field)').then(JSON.parse);
    const dir = join(OUT, nome); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    const fotos = [];
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < cada; k++) await c.avaliar('__g.quadro(1 / 30)');
      const tt = await c.avaliar('__g.state.t.toFixed(1)');
      const f = join(dir, `${String(i).padStart(2, '0')}-t${tt}.png`);
      await c.foto(f, W, H, { recorte: { x: F.x, y: 0, width: F.w, height: alto } });
      fotos.push(f);
    }
    if (temMagick) magick(...fotos, '-resize', '45%', '+append', join(OUT, `${nome}-sequencia.png`));
  };
  await seq('c1-translucido', 19.9, 12, 4, Math.round(H * 0.4));   // aviso do campo aberto, com ameaças passando por baixo
  await seq('c2-entrada-mata', 43.5, 10, 14, Math.round(H * 0.55));
  await seq('c2-saida-mata', 63.9, 8, 8, Math.round(H * 0.55));
  await seq('c3-recife', 107.9, 9, 30);                             // 1:48 → 1:56, um quadro a cada 1 s
} finally {
  console.log('console:', c.mensagens.length ? JSON.stringify(c.mensagens) : 'limpo');
  await c.fechar();
}
console.log('pronto:', OUT);
