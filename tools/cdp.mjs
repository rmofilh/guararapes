// Chromium headless controlado pelo protocolo DevTools (WebSocket nativo do Node), sem dependências.
// Usado pelas ferramentas de captura (catálogo e jogo): tela fixada no tamanho exato, espera da página
// pronta (document.body.dataset.pronto === '1') e captura PNG.

import { spawn, execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const espera = ms => new Promise(r => setTimeout(r, ms));
export const temMagick = (() => { try { execFileSync('magick', ['-version'], { stdio: 'ignore' }); return true; } catch { return false; } })();

export async function abrirChromium({ porta = 9333, chrome = process.env.CHROME || 'chromium' } = {}) {
  const perfil = mkdtempSync(join(tmpdir(), 'capturas-'));
  const proc = spawn(chrome, ['--headless=new', `--remote-debugging-port=${porta}`, `--user-data-dir=${perfil}`,
    '--hide-scrollbars', '--force-device-scale-factor=1', '--disable-gpu', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  let ws, seq = 0;
  const pendentes = new Map();
  const mensagens = [];   // console e erros da página (console.*, exceções, recursos que falharam)
  const cdp = (method, params = {}) => {
    const id = ++seq;
    ws.send(JSON.stringify({ id, method, params }));
    return new Promise((res, rej) => pendentes.set(id, { res, rej, method }));
  };
  for (let i = 0; i < 50 && !ws; i++) {
    try {
      const lista = await (await fetch(`http://127.0.0.1:${porta}/json/list`)).json();
      const pag = lista.find(t => t.type === 'page');
      if (pag) {
        const s = new WebSocket(pag.webSocketDebuggerUrl);
        await new Promise((r, j) => { s.onopen = r; s.onerror = j; });
        s.onmessage = ev => {
          const m = JSON.parse(ev.data);
          if (m.method === 'Runtime.consoleAPICalled') mensagens.push({ tipo: m.params.type, texto: m.params.args.map(a => a.value ?? a.description).join(' ') });
          else if (m.method === 'Runtime.exceptionThrown') mensagens.push({ tipo: 'exceção', texto: m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text });
          else if (m.method === 'Log.entryAdded') mensagens.push({ tipo: m.params.entry.level, texto: `${m.params.entry.text} ${m.params.entry.url || ''}`.trim() });
          if (m.id && pendentes.has(m.id)) {
            const p = pendentes.get(m.id); pendentes.delete(m.id);
            m.error ? p.rej(new Error(p.method + ': ' + m.error.message)) : p.res(m.result);
          }
        };
        ws = s;
      }
    } catch { /* ainda subindo */ }
    if (!ws) await espera(200);
  }
  if (!ws) throw new Error('não consegui falar com o Chromium');
  await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Log.enable');

  const avaliar = async (expr, aguardar = false) => {
    const r = await cdp('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: aguardar });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  async function abrir(url, w, h) {
    await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    // passa por uma página vazia: sem isso, trocar só o #hash não recarrega a página
    await cdp('Page.navigate', { url: 'about:blank' });
    await espera(80);
    await cdp('Page.navigate', { url });
    await espera(150);
    for (let i = 0; i < 200; i++) {
      if (await avaliar(`document.readyState === 'complete' && !!document.body && document.body.dataset.pronto === '1'`)) break;
      await espera(100);
    }
    await espera(250);
  }
  // Captura a tela (ou um recorte {x,y,width,height}); `inteira` = a página toda, além da janela.
  async function foto(arquivo, w, h, { recorte = null, inteira = false } = {}) {
    let clip = recorte ? { ...recorte, scale: 1 } : { x: 0, y: 0, width: w, height: h, scale: 1 };
    if (inteira) clip.height = await avaliar('document.documentElement.scrollHeight');
    const { data } = await cdp('Page.captureScreenshot', { format: 'png', clip, captureBeyondViewport: inteira });
    writeFileSync(arquivo, Buffer.from(data, 'base64'));
    console.log('  ' + arquivo);
  }
  const quadro = () => avaliar('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))', true);
  async function fechar() {
    try { ws.close(); } catch { /* */ }
    proc.kill();
    await espera(300);
    rmSync(perfil, { recursive: true, force: true });
  }
  return { cdp, avaliar, abrir, foto, quadro, fechar, mensagens };
}
