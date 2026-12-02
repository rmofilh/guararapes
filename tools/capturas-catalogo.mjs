// Capturas do catálogo de arte, sem dependências: Chromium headless controlado pelo protocolo
// DevTools (WebSocket nativo do Node), com a tela fixada no tamanho exato (1366×768, 1920×1080…).
//
// Uso (com o servidor no ar):  python3 serve.py 8090  e, em outro terminal,
//   node tools/capturas-catalogo.mjs [http://localhost:8090] [pasta de saída]
// Gera as pranchas nas duas resoluções, a silhueta em cinza, os quadros da troca de terço
// (tira e GIF, se houver ImageMagick) e um resumo (medição de desempenho e fontes).

import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = process.argv[2] || 'http://localhost:8090';
const OUT = process.argv[3] || 'docs/capturas/estetica-1';
const CHROME = process.env.CHROME || 'chromium';
const PORTA = 9333;
const espera = ms => new Promise(r => setTimeout(r, ms));
mkdirSync(OUT, { recursive: true });
mkdirSync(join(OUT, 'quadros'), { recursive: true });

const perfil = mkdtempSync(join(tmpdir(), 'catalogo-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORTA}`, `--user-data-dir=${perfil}`,
  '--hide-scrollbars', '--force-device-scale-factor=1', '--disable-gpu', '--no-first-run', 'about:blank'], { stdio: 'ignore' });

let ws, seq = 0;
const pendentes = new Map();
function cdp(method, params = {}) {
  const id = ++seq;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => pendentes.set(id, { res, rej, method }));
}
async function conectar() {
  for (let i = 0; i < 50; i++) {
    try {
      const lista = await (await fetch(`http://127.0.0.1:${PORTA}/json/list`)).json();
      const pag = lista.find(t => t.type === 'page');
      if (pag) {
        ws = new WebSocket(pag.webSocketDebuggerUrl);
        await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
        ws.onmessage = ev => {
          const m = JSON.parse(ev.data);
          if (m.id && pendentes.has(m.id)) {
            const p = pendentes.get(m.id); pendentes.delete(m.id);
            m.error ? p.rej(new Error(p.method + ': ' + m.error.message)) : p.res(m.result);
          }
        };
        return;
      }
    } catch { /* ainda subindo */ }
    await espera(200);
  }
  throw new Error('não consegui falar com o Chromium');
}
const avaliar = async expr => (await cdp('Runtime.evaluate', { expression: expr, returnByValue: true })).result.value;

async function abrir(url, w, h) {
  await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.navigate', { url });
  await espera(150);
  for (let i = 0; i < 150; i++) {
    if (await avaliar(`document.readyState === 'complete' && document.body && document.body.dataset.pronto === '1'`)) break;
    await espera(100);
  }
  await espera(250);
}
async function capturar(url, w, h, arquivo) {
  await abrir(url, w, h);
  const { data } = await cdp('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
  writeFileSync(arquivo, Buffer.from(data, 'base64'));
  console.log('  ' + arquivo);
}
const temMagick = (() => { try { execFileSync('magick', ['-version'], { stdio: 'ignore' }); return true; } catch { return false; } })();

const PRANCHAS = [
  ['paleta', 0], ['fontes', 1500], ['tercos', 0], ['inimigos', 0], ['retratos', 0],
  ['real', 0], ['tropa', 1400, '&troca=0-1@1000'], ['folheto', 600], ['silhueta', 0]
];

try {
  await conectar();
  await cdp('Page.enable'); await cdp('Runtime.enable');

  for (const [W, H] of [[1366, 768], [1920, 1080]]) {
    console.log(`pranchas em ${W}×${H}:`);
    for (const [p, t, extra = ''] of PRANCHAS) {
      await capturar(`${BASE}/catalogo.html?prancha=${p}&t=${t}${extra}`, W, H, join(OUT, `${p}-${W}x${H}.png`));
    }
    if (temMagick) {
      const cinza = join(OUT, `silhueta-cinza-${W}x${H}.png`);
      execFileSync('magick', [join(OUT, `silhueta-${W}x${H}.png`), '-colorspace', 'Gray', cinza]);
      console.log('  ' + cinza);
    }
  }

  // Troca de terço quadro a quadro (tropa ampliada 2×, escala de 1366×768, sobre o papel).
  const PASSO = 40, N = 26;
  for (const [de, para, nome] of [[0, 1, 'A-S'], [1, 2, 'S-D']]) {
    console.log(`troca ${nome}:`);
    await abrir(`${BASE}/catalogo.html?quadro=1&res=1366&troca=${de}-${para}@0&t=0`, 400, 400);
    const [qw, qh] = await avaliar(`[document.getElementById('quadro-canvas').offsetWidth, document.getElementById('quadro-canvas').offsetHeight]`);
    const arquivos = [];
    for (let k = 0; k < N; k++) {
      const f = join(OUT, 'quadros', `troca-${nome}-${String(k * PASSO).padStart(4, '0')}ms.png`);
      await capturar(`${BASE}/catalogo.html?quadro=1&res=1366&troca=${de}-${para}@0&t=${k * PASSO}`, qw, qh, f);
      arquivos.push(f);
    }
    if (temMagick) {
      execFileSync('magick', ['montage', ...arquivos.filter((_, i) => i % 2 === 0), '-tile', '7x', '-geometry', '+4+4', '-background', '#1E1A16', join(OUT, `troca-${nome}-sequencia.png`)]);
      execFileSync('magick', ['-delay', String(PASSO / 10), '-loop', '0', ...arquivos, '-delay', '80', arquivos[arquivos.length - 1], join(OUT, `troca-${nome}.gif`)]);
      console.log(`  ${join(OUT, `troca-${nome}-sequencia.png`)}  ${join(OUT, `troca-${nome}.gif`)}`);
    }
  }

  // O folheto entrando e balançando (quadros de 50 ms, em 1366×768, reduzidos à metade no GIF).
  if (temMagick) {
    console.log('folheto:');
    const fq = [];
    for (let t = 0; t <= 2400; t += 50) {
      const f = join(OUT, 'quadros', `folheto-${String(t).padStart(4, '0')}ms.png`);
      await capturar(`${BASE}/catalogo.html?prancha=folheto&res=1366&t=${t}`, 1366, 768, f);
      fq.push(f);
    }
    execFileSync('magick', ['-delay', '5', '-loop', '0', ...fq, '-crop', '1366x560+0+110', '+repage', '-resize', '50%', join(OUT, 'folheto.gif')]);
    console.log('  ' + join(OUT, 'folheto.gif'));
    for (const f of fq) rmSync(f);   // só o GIF fica
  }

  // Medição real (relógio de verdade, sem congelar) e fontes.
  await abrir(`${BASE}/catalogo.html?prancha=tropa&res=1366`, 1366, 768);
  await espera(1500);
  const resumo = {
    bench: await avaliar(`document.getElementById('bench').textContent`),
    fontes: await avaliar(`document.getElementById('fontes-ok').textContent`),
    externos: await avaliar(`performance.getEntriesByType('resource').map(r => r.name).filter(n => !n.startsWith(location.origin) && !n.startsWith('blob:') && !n.startsWith('data:'))`)
  };
  writeFileSync(join(OUT, 'resumo.json'), JSON.stringify(resumo, null, 2));
  console.log(resumo);
} finally {
  try { ws?.close(); } catch { /* */ }
  chrome.kill();
  await espera(300);
  rmSync(perfil, { recursive: true, force: true });
}
