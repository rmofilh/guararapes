// Qualidade automática do desenho: o jogo mede os próprios quadros e, se não der conta, desenha menos.
// Nunca toca na rede, nas regras, nos tempos nem no sorteio da partida: só decide QUANTO se desenha.
//
//   nível 0: tudo;
//   nível 1: menos lascas, poeira e fumaça (golpes, tiros, faíscas, nuvens do evento);
//   nível 2: + o campo com 0,75 × os pixels, ampliado pela tela;
//   nível 3: + os soldados parados só sobem e descem (sem inclinação nem pulinhos).
//
// Desce um nível quando, numa janela de 2 s, o p95 do trabalho (tick + desenho) passa de 14 ms ou
// mais de 10% dos quadros chegam atrasados (intervalo > 1,5 × o normal da tela: com GPU, a pintura
// não aparece no tempo do JavaScript, só no atraso). Sobe um nível depois de 5 s folgados
// (p95 < 8 ms e < 2% atrasados). Uma subida desfeita em menos de 4 s trava novas subidas por 30 s.

export const NIVEL_MAX = 3;
export const LIMITE = { janela: 2, lento: 14, atrasados: 0.10, folgado: 8, atrasadosOk: 0.02, subir: 5, refluxo: 4, trava: 30 };

export const qualidade = { nivel: 0, fixo: null };

// #qualidade=N (0 a 3) fixa o nível (testes, capturas, bancada).
export function qualidadeDaUrl(hash) {
  const m = /(?:^|[#&])qualidade=([0-3])\b/.exec(hash || '');
  if (m) fixarQualidade(+m[1]);
}
export function fixarQualidade(n) {
  qualidade.fixo = n == null ? null : Math.max(0, Math.min(NIVEL_MAX, n | 0));
  if (qualidade.fixo != null) qualidade.nivel = qualidade.fixo;
}

// O que cada nível corta (consultado pelo desenho).
export const menosEfeitos = () => qualidade.nivel >= 1;
export const fatorCampo = () => (qualidade.nivel >= 2 ? 0.75 : 1);
export const tropaSimples = () => qualidade.nivel >= 3;

const p95 = xs => { const a = xs.slice().sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(a.length * 0.95))]; };

// Monitor: chame amostra(trabalhoMs, intervaloMs, agoraS) a cada quadro.
export function criarMonitor(alvo = qualidade, cfg = LIMITE) {
  let amostras = [], desde = null, rapidoDesde = null, ultimaSubida = -1e9, travadoAte = -1e9;
  const mudar = (n, t) => { alvo.nivel = n; amostras = []; desde = t; rapidoDesde = null; };
  return {
    reiniciar() { amostras = []; desde = null; rapidoDesde = null; },
    amostra(trab, intervalo, t) {
      if (alvo.fixo != null) { alvo.nivel = alvo.fixo; return alvo.nivel; }
      if (desde == null) desde = t;
      amostras.push({ t, trab, iv: intervalo > 0 && intervalo < 250 ? intervalo : null });
      while (amostras.length && amostras[0].t < t - cfg.janela) amostras.shift();
      if (t - desde < cfg.janela || amostras.length < 20) return alvo.nivel;   // janela ainda incompleta
      const ivs = amostras.map(a => a.iv).filter(x => x != null);
      const normal = ivs.length ? Math.min(...ivs) : 0;
      const atrasados = ivs.length ? ivs.filter(x => x > 1.5 * normal).length / ivs.length : 0;
      const pt = p95(amostras.map(a => a.trab));
      if ((pt > cfg.lento || atrasados > cfg.atrasados) && alvo.nivel < NIVEL_MAX) {
        if (t - ultimaSubida < cfg.refluxo) travadoAte = t + cfg.trava;
        mudar(alvo.nivel + 1, t);
      } else if (pt < cfg.folgado && atrasados < cfg.atrasadosOk) {
        if (rapidoDesde == null) rapidoDesde = t - cfg.janela;   // a janela já cobre 2 s folgados
        if (t - rapidoDesde >= cfg.subir && alvo.nivel > 0 && t >= travadoAte) { ultimaSubida = t; mudar(alvo.nivel - 1, t); }
      } else rapidoDesde = null;
      return alvo.nivel;
    }
  };
}
