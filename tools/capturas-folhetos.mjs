// Capturas da estética, etapa 4 (folhetos e telas), pelo Chromium sem janela.
// Uso: com o servidor no ar (python3 serve.py 8080),
//   node tools/capturas-folhetos.mjs [http://localhost:8080] [docs/capturas/estetica-4]
// Gera:
//   - cada folheto e tela em 1366×768 e 1920×1080 (menu, largada, os 6 avisos de trecho, os 4 de
//     evento, pausa, vitória e as duas derrotas) e a janela pequena demais;
//   - GIFs: o EMBOSCADA! balançando, um aviso de trecho durante a partida e a passagem da última
//     ameaça para a tela de vitória (com as tiras de quadros);
//   - as mensagens do console (tem que ficar vazio), em console.json.

import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { abrirChromium, temMagick } from './cdp.mjs';

const BASE = process.argv[2] || 'http://localhost:8080';
const OUT = process.argv[3] || 'docs/capturas/estetica-4';
const RES = [[1366, 768], [1920, 1080]];
const TELAS = ['menu', 'intro', 'boqueirao', 'campo', 'mata1', 'mangue', 'mata2', 'recife',
  'aviso-sol', 'aviso-mercenarios', 'aviso-fumaca', 'aviso-schkoppe', 'pausa', 'vitoria', 'falsa', 'memoria'];
const NOME = { boqueirao: 'aviso-trecho-boqueirao', campo: 'aviso-trecho-campo', mata1: 'aviso-trecho-mata1', mangue: 'aviso-trecho-mangue',
  mata2: 'aviso-trecho-mata2', recife: 'aviso-trecho-recife', intro: 'largada-emboscada' };
mkdirSync(join(OUT, 'quadros'), { recursive: true });
const magick = (...a) => execFileSync('magick', a);
const jogo = (cena, extra = '') => `${BASE}/index.html#shot=${cena}&seed=7${extra}`;

const c = await abrirChromium();
try {
  for (const [W, H] of RES) for (const t of TELAS) {
    await c.abrir(jogo(t), W, H);
    await c.foto(join(OUT, `${NOME[t] || t}-${W}x${H}.png`), W, H);
  }
  for (const [W, H] of [[960, 580], [800, 500]]) { await c.abrir(jogo('menu'), W, H); await c.foto(join(OUT, `janela-pequena-${W}x${H}.png`), W, H); }

  // Sequências (1366×768), recortadas no campo
  const [W, H] = RES[0];
  const seq = async (nome, url, preparo, n, dt, passo) => {
    await c.abrir(url, W, H);
    if (preparo) await c.avaliar(preparo);
    const F = await c.avaliar('JSON.stringify(__g.L.field)').then(JSON.parse);
    const dir = join(OUT, 'quadros', nome); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    const fotos = [];
    for (let i = 0; i < n; i++) {
      await c.avaliar(passo || `__g.quadro(${dt})`);
      const f = join(dir, `${String(i).padStart(3, '0')}.png`);
      await c.foto(f, W, H, { recorte: { x: F.x, y: 0, width: F.w, height: H } });
      fotos.push(f);
    }
    if (temMagick) {
      magick('-delay', String(Math.round(dt * 100)), '-loop', '0', ...fotos, '-resize', '60%', join(OUT, `${nome}.gif`));
      const k = Math.max(1, Math.round(n / 8));
      const tira = fotos.filter((_, i) => i % k === 0).slice(0, 8);
      magick(...tira, '-resize', '35%', '+append', join(OUT, `${nome}-sequencia.png`));
      // guarda só os quadros da tira (os demais já estão no GIF)
      for (const f of fotos) if (!tira.includes(f)) rmSync(f);
    }
  };
  // EMBOSCADA!: do menu para a largada, 1,6 s a 30 quadros/s
  await seq('emboscada', jogo('menu'), `(() => { __g.game.start(7); __g.drainEvents?.(); })()`, 50, 1 / 30);
  // aviso de trecho: a entrada no campo aberto (t = 20 s)
  await seq('aviso-trecho', jogo('tempo', '&t=19.6'), null, 75, 1 / 30);
  // a última ameaça e a tela de vitória
  await seq('vitoria', jogo('tempo', '&t=118.6'), null, 110, 1 / 30);
} finally {
  writeFileSync(join(OUT, 'console.json'), JSON.stringify(c.mensagens, null, 1));
  console.log('console:', c.mensagens.length ? JSON.stringify(c.mensagens) : 'limpo');
  await c.fechar();
}
console.log('pronto:', OUT);
