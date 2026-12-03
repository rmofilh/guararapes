// Música de fundo da partida: uma faixa local, tocada por um elemento <audio> (o navegador lê o
// arquivo aos poucos; decodificar 6 min 48 s inteiros na memória pesaria ~140 MB).
//
// Comportamento (docs/prompts/musica.md):
//   - começa do início na largada "EMBOSCADA!"; nunca no menu;
//   - toca direto, sem repetir; na tela final continua até a faixa acabar e então fica em silêncio;
//   - pausa com o jogo (inclusive ao sair da tela cheia) e retoma do mesmo ponto;
//   - reiniciar: a faixa atual some num fade curto e a nova partida recomeça do início;
//   - tecla M: liga e desliga só a música (os efeitos continuam).
// Sem o arquivo, a partida roda em silêncio, sem erro.
//
// O controlador não sabe nada do navegador: recebe `novaFaixa()` (cria um tocador) e `existe()`
// (o arquivo está lá?). Assim os testes usam um tocador falso. Só lê o estado do jogo; nunca muda
// a rede, as regras nem os tempos.

import { SOM } from '../config.js';

export const ARQUIVO_MUSICA = 'assets/audio/a-briga-do-cachorro-com-a-onca.mp3';

// Estado visível (o painel mostra a tecla M de forma discreta).
export const musica = { ligada: true, disponivel: false };

export function criarMusica({ novaFaixa, existe }) {
  let atual = null;        // a faixa da partida
  let reserva = null;      // a próxima, já carregando (reiniciar sem atraso)
  let saindo = [];         // faixas em fade de saída: { faixa, t }
  let ativa = false;       // preparada e com arquivo

  const tocar = f => { try { const p = f.play(); if (p && p.catch) p.catch(() => {}); } catch { /* bloqueio do navegador */ } };
  const parar = f => { try { f.pause(); } catch { /* */ } };
  const desistir = () => { ativa = false; musica.disponivel = false; };
  const criar = () => {
    try { return novaFaixa(desistir); } catch { desistir(); return null; }
  };

  return {
    // Confere o arquivo e já começa a carregar a faixa (antes da largada).
    async preparar() {
      let ok;
      try { ok = await existe(); } catch { ok = false; }
      if (ok === false) { desistir(); return false; }
      ativa = true; musica.disponivel = true;
      reserva = criar();
      return ativa;
    },

    // Largada de uma partida: a anterior sai em fade, a nova começa do início.
    largada() {
      if (!ativa) return;
      if (atual) saindo.push({ faixa: atual, t: 0 });
      atual = reserva || criar();
      reserva = criar();
      if (!atual) return;
      atual.volume = SOM.musica; atual.muted = !musica.ligada;
      tocar(atual);
    },

    // A cada quadro: acompanha a pausa e anda os fades. dt em segundos de relógio.
    quadro(state, dt) {
      const pausado = !!state.paused;
      for (const s of saindo) {
        if (pausado) { parar(s.faixa); continue; }
        s.t += dt;
        const v = Math.max(0, 1 - s.t / SOM.fadeMusica);
        s.faixa.volume = SOM.musica * v;
        if (v <= 0) { parar(s.faixa); if (s.faixa.descartar) s.faixa.descartar(); }
        else if (s.faixa.paused && !s.faixa.ended) tocar(s.faixa);
      }
      saindo = saindo.filter(s => s.t < SOM.fadeMusica);
      if (!atual) return;
      if (pausado) { if (!atual.paused) parar(atual); }
      else if (atual.paused && !atual.ended) tocar(atual);   // retoma do mesmo ponto; acabou, fica em silêncio
    },

    // Volta ao menu: a faixa some no mesmo fade curto (não toca no menu). Vinda da pausa, a faixa
    // já está calada: sai na hora (o fade a faria voltar a tocar por meio segundo).
    parar() {
      if (atual && atual.paused) { parar(atual); if (atual.descartar) atual.descartar(); }
      else if (atual) saindo.push({ faixa: atual, t: 0 });
      atual = null;
    },

    // Tecla M.
    alternar() {
      musica.ligada = !musica.ligada;
      for (const f of [atual, ...saindo.map(s => s.faixa)]) if (f) f.muted = !musica.ligada;
      return musica.ligada;
    },

    get faixa() { return atual; }
  };
}

// Tocador do navegador: <audio> com carga antecipada. Um erro (arquivo ausente ou ilegível) desliga
// a música em silêncio.
export function faixaDoNavegador(src = ARQUIVO_MUSICA) {
  return aoFalhar => {
    const a = new Audio();
    a.preload = 'auto';
    a.addEventListener('error', () => aoFalhar(), { once: true });
    a.src = src;
    a.load();
    a.descartar = () => { a.removeAttribute('src'); a.load(); };
    return a;
  };
}

// O arquivo existe? Lê a lista da pasta (o serve.py lista pastas), sem pedir o arquivo: um pedido
// de arquivo ausente apareceria como erro no console. Se o servidor não listar pastas, não dá para
// saber (null) e o próprio <audio> tenta.
export function existeNoServidor(src = ARQUIVO_MUSICA) {
  const i = src.lastIndexOf('/'), pasta = src.slice(0, i + 1), nome = src.slice(i + 1);
  return async () => {
    const r = await fetch(pasta, { cache: 'no-store' });
    if (r.status === 404) return false;   // nem a pasta existe
    if (!r.ok) return null;
    const html = await r.text();
    if (!/<a href=/i.test(html)) return null;
    return html.includes(`href="${encodeURI(nome)}"`) || html.includes(`href="${nome}"`);
  };
}
