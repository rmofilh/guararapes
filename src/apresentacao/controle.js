// Modo apresentação: os folhetos do roteiro, a navegação e as demonstrações ao vivo.
// Sem tela e sem DOM (testável no Node). Usa A MESMA rede e o mesmo código do jogo: nada de
// animação fingida. Enquanto a apresentação está aberta, o estado da partida (game.state) é um
// estado novo com mode 'apresentacao', que o battle.update ignora: nenhuma regra corre. A rede é
// atualizada aqui no mesmo ritmo da partida (UPDATES_PER_S), e os históricos de m e de energia são
// gravados como na partida, para os painéis continuarem mostrando a rede ao vivo.
// Cada demonstração usa uma semente fixa: o mesmo golpe, a mesma ordem de atualização, o mesmo
// resultado, toda vez. Sair volta ao menu com a rede zerada; a partida seguinte começa por
// game.start(semente), que refaz tudo (por isso a apresentação não muda a partida seguinte).
//
// As demonstrações (FOLHETOS[i].demo.tipo):
//   golpe (5)      golpe do tamanho de um Erro; a rede se recompõe sozinha.
//   ligacoes (6)   as 99 ligações de um soldado (clique; Espaço percorre alguns).
//   hebb (7)       o painel de W mostra a regra de Hebb com 1, 2 e 3 formações (o próprio
//                  construtor da rede), e a tropa recebe a ordem de cada formação.
//   algoritmo (8)  o golpe do 5 com outra semente; o passo do algoritmo aceso junto com a rede.
//   ordens (9)     A, S e D em sequência: o limiar b liga por 0,5 s, como na partida.
//   falsa (10)     golpe grande que cai numa mistura; depois, erros seguidos gastando W.
//   partida (11, 12)  uma partida do bot com fraqueza no Arco, com o Schkoppe ligado, adiantada
//                  sem desenhar e depois ao vivo; no 12, as fases do algoritmo acesas no lançamento
//                  e no impacto, e a comparação de 50 partidas com o LVQ desligado e ligado.
//   jogar (14)     abre a partida normal (a tela final dela é o folheto 15).

import { freshState } from '../game/state.js';
import { createGame, hitRow, pickNear, HIT_SIGMA } from '../game/battle.js';
import { BOTS } from '../game/bots.js';
import { HopfieldNet } from '../net/hopfield.js';
import { PATTERNS } from '../net/formations.js';
import { UPDATES_PER_S, DMG, COLLAPSE_M, LAMBDA, BIAS_TIME, WEAR } from '../config.js';
import { makeRng } from '../engine/random.js';
import { FOLHETOS } from './folhetos.js';

const SEMENTE_FOLHETO = 1648;   // a rede parada de cada folheto (só ordem de varredura: nada muda)
const ACESO = 0.7;              // s que uma fase do algoritmo de Schkoppe fica acesa
const DT_SIM = 1 / 60;          // passo da simulação adiantada (o mesmo dos bots)
// A partida adiantada anda, a cada quadro, só o que cabe em ORCAMENTO_MS (sem desenhar), em blocos
// de BLOCO passos: os 60 s ficam prontos em ~0,2 s numa máquina rápida, um pouco mais numa lenta,
// sem um quadro longo que engasgue a animação. O resultado é o mesmo: só muda em quantos quadros.
const ORCAMENTO_MS = 3, BLOCO = 20;
const agoraMs = () => (globalThis.performance ? performance.now() : Date.now());

// ganchos (só desenho e som): reiniciar(v, alvo), golpe(hit, col, row), neuronio(i, antes, depois, k),
//   ordem(k), erro(), eventos(state, net), mudou(), jogar(), comparar(spec, aoAvancar)
export function criarApresentacao(game, ganchos = {}) {
  const net = game.net;
  const A = () => game.state.apresentacao;
  let acc = 0;
  let partida = null;     // a partida do bot (folhetos 11 e 12), ao vivo: { g, bot, vistas }
  let preparando = null;  // a que está sendo adiantada (aparece quando chega aos `ate` s): { g, bot, ate }
  let vistaW = null;    // folheto 7: o painel de W mostra a regra de Hebb com k formações

  const ativa = () => game.state.mode === 'apresentacao';
  const folheto = (a = A()) => FOLHETOS[a.i];
  const paginas = f => f.paginas || 1;

  function zerarRede(semente, padrao = 0) {
    net.rng = makeRng(semente);
    net.reset(PATTERNS[padrao]);
    net.b.fill(0);
    acc = 0;
    game.state.target = padrao;
    ganchos.reiniciar?.(net.v, padrao);
  }

  function abrir(i, pagina = 0, dir = 0) {
    const a = A(), antes = a.i;
    // a partida dos folhetos 11 e 12 continua de um para o outro (e entre as páginas do 12)
    const continua = (partida || preparando) && FOLHETOS[i].demo?.tipo === 'partida' && FOLHETOS[antes].demo?.tipo === 'partida';
    const demo = continua ? a.demo : null;
    Object.assign(a, { i, pagina, dir, destaque: '', demo, atualizacoes: 0, mudancas: 0, ligacao: -1, ordemAte: -1 });
    vistaW = null;
    if (!continua) {
      largarPartida();
      zerarRede(SEMENTE_FOLHETO + i);
    }
    ganchos.mudou?.();
  }

  // Entra no folheto i (0 = capa). O estado da partida é trocado por um estado de apresentação.
  function entrar(i = 0) {
    const s = Object.assign(freshState(game.state.seed), { mode: 'apresentacao' });
    s.apresentacao = { i, pagina: 0, dir: 0, total: FOLHETOS.length, destaque: '', demo: null, atualizacoes: 0, mudancas: 0,
      ligacao: -1, ordemAte: -1, comparacao: null };
    game.state = s;
    largarPartida();
    abrir(i);
  }

  // Volta ao menu inicial, com a rede zerada (a próxima largada refaz tudo pela semente).
  function sair() {
    if (!ativa()) return;
    largarPartida();
    vistaW = null;
    zerarRede(SEMENTE_FOLHETO);
    net.rng = game.rng;
    game.state = freshState(game.state.seed);
    ganchos.mudou?.();
  }

  // → avança a página e depois o folheto; ← volta. Nos extremos, nada acontece. Do 14 não se
  // passa adiante: o 15 é a tela final da partida que o 14 abre.
  const ultimoNavegavel = FOLHETOS.findIndex(f => f.fim) - 1;
  function proximo() {
    const a = A(), f = folheto(a);
    if (a.pagina < paginas(f) - 1) return abrir(a.i, a.pagina + 1, 1);
    if (a.i < ultimoNavegavel) abrir(a.i + 1, 0, 1);
  }
  function anterior() {
    const a = A();
    if (a.pagina > 0) return abrir(a.i, a.pagina - 1, -1);
    if (a.i > 0) abrir(a.i - 1, paginas(FOLHETOS[a.i - 1]) - 1, -1);
  }
  const podeProximo = (a = A()) => a.pagina < paginas(folheto(a)) - 1 || a.i < ultimoNavegavel;
  const podeAnterior = (a = A()) => a.pagina > 0 || a.i > 0;

  // ---------------------------------------------------------------- demonstrações
  // O golpe de um Erro na partida: a mesma linha, a mesma vizinhança, o mesmo tamanho.
  function golpear(row, col, sigma, n) {
    const hit = pickNear(row, col, sigma, n, net.rng);
    net.flip(hit);
    ganchos.golpe?.(hit, col, row);
    return hit;
  }

  // Uma ordem, como a da partida (battle.giveOrder): o limiar b na direção da formação k por 0,5 s.
  function ordem(k) {
    const s = game.state, a = A();
    s.target = k; s.lastOrderAt = s.t;
    net.setBias(PATTERNS[k], LAMBDA);
    a.ordemAte = s.t + BIAS_TIME;
    ganchos.ordem?.(k);
  }

  function largarPartida() {
    if (partida) partida.g.net.onUpdate = null;
    partida = preparando = null;
  }

  // A partida do bot: adiantada sem desenhar até `ate` s, POR_QUADRO passos por quadro; depois,
  // ao vivo, um quadro por vez. Enquanto ela é adiantada, a cena segue a de antes (a rede do
  // folheto, ou a partida anterior parada no fim).
  function novaPartida(d) {
    const g = createGame({ seed: d.semente, lvq: true });
    g.start(d.semente);
    const bot = BOTS.fracoArco.make(makeRng(d.semente * 7919 + 17));   // o mesmo bot de tools/bots.js
    preparando = { g, bot, ate: d.ate };
  }
  // Adianta a partida em preparo dentro do orçamento do quadro; devolve true quando ela entrou ao vivo.
  function adiantar() {
    const { g, bot, ate } = preparando, t0 = agoraMs();
    const falta = () => g.state.t < ate && g.state.mode !== 'over' && g.state.mode !== 'win';
    if (falta()) {
      do {
        for (let k = 0; k < BLOCO && falta(); k++) {
          if (g.state.mode === 'play') bot(g);
          g.update(DT_SIM);
          g.state.events.length = 0;
        }
      } while (falta() && agoraMs() - t0 < ORCAMENTO_MS);
      return false;   // entra ao vivo no quadro seguinte: a troca de cena redesenha os painéis todos
    }
    if (partida) partida.g.net.onUpdate = null;
    partida = { g, bot, vistas: new WeakSet(g.state.threats) };
    preparando = null;
    g.net.onUpdate = (i, b, dd) => ganchos.neuronio?.(i, b, dd, g.state.target);
    ganchos.reiniciar?.(g.net.v, g.state.target);
    return true;
  }

  function demonstrar() {
    const a = A(), f = folheto(a), d = f.demo;
    if (!d) return false;
    const s = game.state;
    if (d.tipo === 'jogar') { ganchos.jogar?.(); return true; }
    if (d.tipo === 'golpe' || d.tipo === 'algoritmo') {
      zerarRede(d.semente);
      // o mesmo sorteio da partida: primeiro a linha atingida, depois os soldados
      golpear(hitRow(d.inimigo, net.rng), d.coluna, HIT_SIGMA[d.inimigo], DMG.erro);
      a.demo = { tipo: d.tipo, t: 0, espera: d.espera || 0, fim: false, resultado: '' };
      a.destaque = d.tipo === 'algoritmo' ? 'inicio' : '';
      a.atualizacoes = 0; a.mudancas = 0;
    } else if (d.tipo === 'ligacoes') {
      const k = d.roteiro.indexOf(a.ligacao);
      a.ligacao = d.roteiro[(k + 1) % d.roteiro.length];
      a.demo = { tipo: 'ligacoes', fim: true };
    } else if (d.tipo === 'hebb') {
      zerarRede(SEMENTE_FOLHETO + a.i);
      a.demo = { tipo: 'hebb', t: 0, k: 0, intervalo: d.intervalo, fim: false };
      passoHebb(a.demo);
    } else if (d.tipo === 'ordens') {
      zerarRede(SEMENTE_FOLHETO + a.i, d.inicio);
      a.demo = { tipo: 'ordens', t: 0, proxima: 0, ordens: d.ordens, fim: false };
    } else if (d.tipo === 'falsa') {
      zerarRede(d.semente);
      golpear(d.linha, d.coluna, d.sigma, d.tamanho);
      a.demo = { tipo: 'falsa', t: 0, fim: false, resultado: '', parouEm: -1, erros: 0, pausa: d.pausa, intervalo: d.intervaloErro, apagada: false };
    } else if (d.tipo === 'partida') {
      if (!partida && !preparando) novaPartida(d);
      a.demo = { tipo: 'partida', t: 0, aceso: {} };
      if (d.comparar && !a.comparacao) comparar(d.comparar);
    }
    s.eTimer = 1;   // o histórico dos painéis registra o golpe já no quadro seguinte
    return true;
  }

  // Folheto 7: a regra de Hebb com as k primeiras formações, no painel de W (a rede da tropa não
  // muda; o painel mostra uma vista dela com os pesos de Hebb de k formações).
  function passoHebb(d) {
    d.k++;
    const parcial = new HopfieldNet(PATTERNS.slice(0, d.k));   // o mesmo código de Hebb do jogo
    vistaW = Object.create(net, { W: { value: parcial.W }, weightsVersion: { value: 1e6 + d.k } });
    ordem(d.k - 1);   // e a tropa forma a formação que acabou de entrar
    if (d.k >= PATTERNS.length) d.fim = true;
  }

  // Folheto 12: 50 partidas do bot com o LVQ desligado e 50 com ele ligado (num Worker, no
  // navegador; aqui só o pedido e o progresso).
  function comparar(spec) {
    const a = A();
    a.comparacao = { feitas: 0, total: 2 * spec.partidas, sem: null, com: null };
    ganchos.comparar?.(spec, r => { if (A() === a || game.state.apresentacao === a) Object.assign(a.comparacao, r); });
  }

  // Folheto 9: as teclas A, S e D dão a ordem a qualquer momento.
  function ordemDoJogador(k) {
    const a = A();
    if (folheto(a).demo?.tipo !== 'ordens') return false;
    if (a.demo) a.demo.fim = true;   // a sequência automática para
    ordem(k);
    return true;
  }

  // Folheto 6: o clique num soldado (neurônio i) mostra as ligações dele.
  function ligacoesDe(i) {
    const a = A();
    if (folheto(a).demo?.tipo !== 'ligacoes' || i < 0) return false;
    a.ligacao = i;
    a.demo = { tipo: 'ligacoes', fim: true };
    return true;
  }

  // Terço com que um soldado entra (desenho): o da ordem ativa; na falsa memória do folheto 10, o
  // da formação a que aquele lugar pertence e que está mais presente no estado (terços misturados).
  function tercoPara(i, k) {
    const a = A();
    if (!a || a.demo?.tipo !== 'falsa') return k;
    let melhor = k, mm = -Infinity;
    PATTERNS.forEach((p, q) => { if (p[i] > 0) { const m = net.overlap(q); if (m > mm) { mm = m; melhor = q; } } });
    return melhor;
  }

  // Cada atualização de neurônio (net.onUpdate): o passo <4.2> do algoritmo.
  function neuronio(i, antes, depois) {
    const a = A();
    if (!a || !a.demo || a.demo.fim) return;
    a.atualizacoes++;
    if (antes !== depois) a.mudancas++;
  }

  // ---------------------------------------------------------------- um quadro
  function passo(dt) {
    const s = game.state, a = A(), d = a.demo;
    s.t += dt;
    if (d) d.t = (d.t || 0) + dt;
    if (d?.tipo === 'partida' && preparando && !adiantar()) return;   // ainda adiantando
    if (d?.tipo === 'partida' && partida) return passoPartida(dt, a, d);

    if (a.ordemAte >= 0 && s.t >= a.ordemAte) { net.clearBias(); a.ordemAte = -1; }
    if (d?.tipo === 'ordens' && !d.fim) {
      while (d.proxima < d.ordens.length && d.t >= d.ordens[d.proxima][0]) ordem(d.ordens[d.proxima++][1]);
      if (d.proxima >= d.ordens.length) d.fim = true;
    }
    if (d?.tipo === 'hebb' && !d.fim && d.t >= d.k * d.intervalo) passoHebb(d);

    if (!d || !(d.t < (d.espera || 0))) {   // na espera, a tropa danificada fica parada: é o x(0) do algoritmo
      acc += UPDATES_PER_S * dt;
      while (acc >= 1) { net.step(); acc--; }
    }
    if ((d?.tipo === 'golpe' || d?.tipo === 'algoritmo' || d?.tipo === 'falsa') && !d.resultado && d.t >= (d.espera || 0)) {
      if (net.isStable(1)) {   // 100 atualizações seguidas sem mudança: a rede parou
        const melhor = Math.max(...PATTERNS.map((_, k) => net.overlap(k)));
        d.resultado = melhor >= COLLAPSE_M ? 'formada' : 'falsa';
        d.parouEm = d.t;
        if (d.tipo !== 'falsa') d.fim = true;
        if (d.tipo === 'algoritmo') a.destaque = d.resultado;
      } else if (d.tipo === 'algoritmo') a.destaque = 'passo';
    }
    // folheto 10: parada a falsa memória, erros seguidos gastam W até a memória se apagar
    if (d?.tipo === 'falsa' && d.resultado && !d.fim && d.t >= d.parouEm + d.pausa + d.erros * d.intervalo) {
      net.addWeightNoise(WEAR.erro);   // o mesmo desgaste de um Erro na partida
      d.erros++;
      ganchos.erro?.();
      if (net.integrity() <= 0) { d.apagada = true; d.fim = true; }
    }
    historico(s, net, dt);
  }

  function historico(s, rede, dt) {
    s.eTimer += dt;
    if (s.eTimer > 0.05) {
      s.eTimer = 0;
      s.history.push(rede.energy());
      s.mHistory.push([rede.overlap(0), rede.overlap(1), rede.overlap(2)]);
      if (s.history.length > 170) s.history.shift();
      if (s.mHistory.length > 170) s.mHistory.shift();
    }
  }

  // A partida do bot ao vivo: as mesmas regras (battle.update) e o mesmo bot de tools/bots.js.
  // No folheto 12, a fase de operação acende quando uma ameaça é lançada e a de treinamento a
  // cada impacto. No fim da partida, ela recomeça do mesmo ponto (mesma semente).
  function passoPartida(dt, a, d) {
    const g = partida.g, s = g.state;
    if (s.mode === 'play') partida.bot(g);
    g.update(dt);
    for (const th of s.threats) if (!partida.vistas.has(th)) { partida.vistas.add(th); d.aceso.operacao = d.t; }
    for (const ev of s.events) if (ev.type === 'impact') d.aceso.treino = d.t;
    ganchos.eventos?.(s, g.net);
    s.events.length = 0;
    const acesa = k => d.aceso[k] != null && d.t - d.aceso[k] < ACESO;
    a.destaque = folheto(a).algoritmo ? (acesa('treino') ? 'treino' : acesa('operacao') ? 'operacao' : '') : '';
    // no fim, ela recomeça (adiantada de novo; até lá, a cena fica parada no fim desta)
    if ((s.mode === 'over' || s.mode === 'win') && !preparando) novaPartida(folheto(a).demo);
  }

  // O que os painéis e o campo mostram agora: a partida do bot (11 e 12), a vista de W (7) ou a
  // rede da apresentação.
  function cena() {
    if (partida && A()?.demo?.tipo === 'partida') {
      const st = partida.g.state;
      // a partida que acabou fica parada (sem a tela final) enquanto a próxima é adiantada
      const fim = st.mode === 'over' || st.mode === 'win';
      return { state: fim ? Object.create(st, { mode: { value: 'play' } }) : st, net: partida.g.net };
    }
    return { state: game.state, net: vistaW || net };
  }

  // Teclado: ← → (e Page Up/Down, dos passadores de slide), Espaço/Enter, Esc; A S D no folheto 9.
  const ORDENS = { KeyA: 0, KeyS: 1, KeyD: 2 };
  function tecla(code) {
    if (code === 'ArrowRight' || code === 'PageDown') proximo();
    else if (code === 'ArrowLeft' || code === 'PageUp') anterior();
    else if (code === 'Space' || code === 'Enter' || code === 'NumpadEnter') demonstrar();
    else if (code === 'Escape') sair();
    else if (code in ORDENS) return ordemDoJogador(ORDENS[code]);
    else return false;
    return true;
  }

  // Ações dos carimbos clicáveis (mouse).
  const acoes = { anterior, proximo, demonstrar, sair };

  return {
    ativa, entrar, sair, proximo, anterior, demonstrar, neuronio, passo, tecla, acoes, cena, tercoPara, ligacoesDe,
    podeProximo, podeAnterior, folheto: () => folheto(), get partida() { return partida; }, get preparando() { return !!preparando; }
  };
}
