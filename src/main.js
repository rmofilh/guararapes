// Ponto de entrada: liga entrada, simulação, som e desenho no laço principal.
// As regras ficam em game/battle.js (sem tela); aqui só traduzimos acontecimentos em efeitos.

import { bindInput, KEYMAP } from './engine/input.js';
import { view, toggleFullscreen } from './engine/canvas.js';
import { unlockAudio, sfx, sound } from './engine/audio.js';
import { criarMusica, faixaDoNavegador, existeNoServidor, musica } from './engine/musica.js';
import { freshSeed } from './engine/random.js';
import { DMG, WEAR } from './config.js';
import { PATTERNS } from './net/formations.js';
import { createGame } from './game/battle.js';
import { resetEffects, updateEffects, flashOrder, impactFx } from './render/effects.js';
import { tropa } from './render/troop.js';
import { carregarArte, prepararArte, FELL } from './render/arte.js';
import { draw } from './render/renderer.js';
import { computeLayout } from './render/layout.js';
import { opcaoSob, andarTelas, relogioTelas } from './render/folhetos.js';
import { teclaDeMenu, confirmar, marcar, qualMenu } from './game/menus.js';
import { runShot, bancada, bancadaApresentacao, perfect } from './debug/shots.js';
import { qualidade, qualidadeDaUrl, criarMonitor } from './render/qualidade.js';
import { criarApresentacao } from './apresentacao/controle.js';
import { prepararApresentacao, botaoSob, reiniciarPalco, soldadoSob, opcaoDoPalcoSob } from './apresentacao/palco.js';
import { invalidarHud } from './render/hud.js';

const game = createGame({ seed: freshSeed() });
const net = game.net;
// Cada atualização de neurônio vira uma transição do soldado correspondente (só desenho) e, na
// apresentação, acende o passo <4.2> do algoritmo.
net.onUpdate = (i, before, after) => {
  if (!apresentacao.ativa()) return tropa.neuronio(i, before, after, game.state.target);
  tropa.neuronio(i, before, after, apresentacao.tercoPara(i, game.state.target));
  apresentacao.neuronio(i, before, after);
};
resetEffects(net.v, game.state.target, game.state.seed);

// Apresentação embutida: a mesma rede, os mesmos golpes e a mesma tropa (src/apresentacao).
const apresentacao = criarApresentacao(game, {
  reiniciar: (v, k) => resetEffects(v, k, 1648),
  golpe: (hit, col, row) => {
    tropa.golpe(hit, net.v, col, row, game.state.target);
    impactFx(layout(), col, row, 'Erro', true);
    sfx.crash();
  },
  neuronio: (i, antes, depois, k) => tropa.neuronio(i, antes, depois, k),
  ordem: k => { flashOrder(k); sfx.drum(); },
  erro: () => { impactFx(layout(), 4.5, 0, 'Erro', false); sfx.crash(); },   // folheto 10: um Erro gastando W
  eventos: (s, rede) => efeitos(s.events, s, rede, false),
  jogar: () => {   // folheto 14: a partida normal; a tela final dela é o folheto 15
    apresentacao.sair();
    newBattle();
    game.state.daApresentacao = true;
    drainEvents();
  },
  comparar: compararNoWorker,
  mudou: () => { invalidarHud(); document.body.style.cursor = ''; }
});
// Folheto 12: 50 partidas do bot com o LVQ desligado e 50 com ele ligado, num Worker (o laço de
// desenho não para). Sem Worker (arquivo aberto direto), na mesma thread, em pedaços por quadro.
function compararNoWorker(spec, aoAvancar) {
  try {
    const w = new Worker(new URL('./apresentacao/comparacao.js', import.meta.url), { type: 'module' });
    w.onmessage = e => { aoAvancar(e.data); if (e.data.com != null) w.terminate(); };
    w.onerror = e => { console.error(e.message); w.terminate(); };
    w.postMessage(spec);
  } catch (e) { console.error(e); }
}
function entrarNaApresentacao(i = 0) {
  trilha.parar();
  reiniciarPalco();
  apresentacao.entrar(i);
  prepararApresentacao(layout()).catch(e => console.error(e));
}

// Música de fundo: começa na largada (evento 'start'), segue a pausa; sem o arquivo, silêncio.
const trilha = criarMusica({ novaFaixa: faixaDoNavegador(), existe: existeNoServidor() });
if (!location.hash.startsWith('#shot=')) trilha.preparar();   // já carrega, antes da largada

function newBattle() { game.start(freshSeed()); }
const layout = () => computeLayout(view.W, view.H, view.DPR, game.state.mode === 'apresentacao' ? 'apresentacao' : '');
// O que se desenha: a partida, ou a cena da apresentação (a partida do bot nos folhetos 11 e 12).
const cena = () => apresentacao.ativa() ? apresentacao.cena() : { state: game.state, net };

// Sair da tela cheia (pelo F, pelo botão ou pelo Esc do navegador) pausa a batalha.
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) game.setPaused(true); });

// Acontecimentos da partida → efeitos visuais e som.
export function drainEvents() {
  efeitos(game.state.events, game.state, net, true);
}
// comMusica: a partida de verdade (a largada toca a música); a do bot, na apresentação, não.
function efeitos(evs, s, rede, comMusica) {
  for (const ev of evs) {
    if (ev.type === 'start') { resetEffects(rede.v, s.target, s.seed); sfx.crash(); if (comMusica) trilha.largada(); }
    else if (ev.type === 'order') { flashOrder(ev.k); sfx.drum(); }
    else if (ev.type === 'impact') {
      if (ev.hit.length) tropa.golpe(ev.hit, rede.v, ev.col, ev.row, s.target);
      impactFx(layout(), ev.col, ev.row, ev.grade, ev.hit.length > 0);
      sfx[ev.grade === 'Perfeito' ? 'chime' : ev.grade === 'Bom' ? 'thud' : 'crash']();
    }
    else if (ev.type === 'segment' && ev.id !== 'boqueirao') sfx.thud();
    else if (ev.type === 'event') sfx.drum();
    else if (ev.type === 'over') sfx.fail();
    else if (ev.type === 'win') sfx.win();
  }
  evs.length = 0;
}

// O que cada opção dos menus faz (teclado e mouse passam por game/menus.js).
const acoesDoMenu = {
  comecar: newBattle,
  apresentacao: () => entrarNaApresentacao(0),
  alternarMusica: () => trilha.alternar(),
  continuar: () => game.setPaused(false),
  reiniciar: () => { game.setPaused(false); newBattle(); },
  jogarDeNovo: newBattle,
  menuInicial: () => { game.toMenu(); trilha.parar(); drainEvents(); }
};

bindInput({
  onKey(code, repeat) {
    unlockAudio();
    const s = game.state;
    if (code === 'KeyF') { if (!repeat) toggleFullscreen(); return true; }
    if (code === 'KeyP') { if (!repeat) game.togglePause(); return true; }   // Esc fica só com a tela cheia
    if (code === 'KeyM') { if (!repeat) trilha.alternar(); return true; }    // só a música; os efeitos seguem
    // na apresentação: ← → trocam de folheto, Espaço dispara a demonstração, Esc volta ao menu
    if (apresentacao.ativa()) return repeat ? true : apresentacao.tecla(code);
    if (qualMenu(s)) { if (!repeat || code.startsWith('Arrow')) teclaDeMenu(game, code, acoesDoMenu); return true; }
    if (code in KEYMAP) { if (!repeat) game.giveOrder(KEYMAP[code]); return true; }
    return false;
  },
  onClick(x, y) {
    unlockAudio();
    const L = layout(), inside = (r, px, py) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
    if (inside(L.fsButton, x, y)) { toggleFullscreen(); return; }
    if (apresentacao.ativa()) {
      const b = botaoSob(L, x, y);
      if (b) return apresentacao.acoes[b.acao]();
      if (opcaoDoPalcoSob(x, y) >= 0) return apresentacao.demonstrar();   // o "Jogar" do folheto 14
      apresentacao.ligacoesDe(soldadoSob(L, x, y));                        // folheto 6: as ligações do soldado
      return;
    }
    const i = opcaoSob(x, y);   // opção do folheto sob o mouse (a folha pode estar balançando)
    if (i >= 0) confirmar(game, i, acoesDoMenu);
  },
  onMove(x, y) {
    if (apresentacao.ativa()) {
      const L = layout(), f = apresentacao.folheto();
      const mao = botaoSob(L, x, y) || opcaoDoPalcoSob(x, y) >= 0 || (f.demo?.tipo === 'ligacoes' && soldadoSob(L, x, y) >= 0);
      document.body.style.cursor = mao ? 'pointer' : '';
      return;
    }
    const i = opcaoSob(x, y);
    if (i >= 0) marcar(game.state, i);
    document.body.style.cursor = i >= 0 ? 'pointer' : '';
  },
  onBlur() { game.setPaused(true); }   // trocar de janela pausa a batalha
});

let frozen = false;   // usado pelas capturas de tela
let antesDoQuadro = null;   // depuração: jogador automático durante a medição de ritmo
function tick(dt) {
  dt = Math.min(dt, 0.05);
  if (layout().tooSmall) game.setPaused(true);   // janela pequena demais: espera aumentar
  game.update(dt);   // no modo apresentação, a partida não anda
  if (apresentacao.ativa()) apresentacao.passo(dt);
  drainEvents();
  const c = cena();
  if (!c.state.paused) updateEffects(dt, c.net.v, c.state);
}

function desenhar() {
  const c = cena();
  return draw(c.state, c.net, view, apresentacao.ativa() ? game.state.apresentacao : null);
}

// Qualidade automática: mede o trabalho de cada quadro e o intervalo entre quadros (só desenho).
const monitor = criarMonitor();
let last = performance.now();
function loop(now) {
  const t0 = performance.now();
  if (antesDoQuadro) antesDoQuadro(now);
  if (!frozen) tick((now - last) / 1000);
  desenhar();
  if (!frozen) monitor.amostra(performance.now() - t0, now - last, now / 1000);
  trilha.quadro(game.state, Math.min(0.1, (now - last) / 1000));
  andarTelas(Math.min(0.1, (now - last) / 1000));
  last = now;
  requestAnimationFrame(loop);
}
qualidadeDaUrl(location.hash);

// Antes do primeiro quadro: fontes locais e sprites convertidos para o tamanho atual.
await Promise.all([document.fonts.load(`400 24px ${FELL}`), document.fonts.load(`italic 400 24px ${FELL}`),
  document.fonts.load('400 16px "EB Garamond"'), document.fonts.load('italic 600 16px "EB Garamond"'),
  // os símbolos (← Σ η ≠ ᵀ…) vêm de um subconjunto à parte, pedido pelo unicode-range
  document.fonts.load('400 16px "EB Garamond"', '←Σηᵀ≠'), document.fonts.load('italic 400 16px "EB Garamond"', '←Σηᵀ≠')]);
await carregarArte();
await prepararArte(layout());

// Capturas de tela: index.html#shot=<cena>&seed=<n> monta a cena e congela (sem música).
if (location.hash.startsWith('#shot=')) {
  sound.muted = true;
  await runShot(location.hash.slice(1), game, { tick, updateEffects, drainEvents, view, apresentacao, entrarNaApresentacao, prepararApresentacao, layout });
  frozen = true;
  // folhetos das telas parados num instante do balanço (#shot=...&e=1.1)
  relogioTelas.fixo = +(new URLSearchParams(location.hash.slice(1)).get('e') || 1.1);
}
requestAnimationFrame(loop);
document.body.dataset.pronto = '1';

// Acesso pelo console do navegador, para depuração e testes.
window.__g = {
  DMG, WEAR, game, net, P: PATTERNS, tick,
  get state() { return game.state; },
  get L() { return layout(); },
  qualidade, relogioTelas, andarTelas, opcaoSob,
  musica: { estado: musica, get faixa() { const f = trilha.faixa; return f && { tempo: f.currentTime, pausada: f.paused, acabou: f.ended, volume: f.volume, muda: f.muted }; } },
  giveOrder: k => game.giveOrder(k),
  resetGame: newBattle,
  overlap: k => net.overlap(k),
  memoryIntegrity: () => net.integrity(),
  updateOne: () => net.step(),
  bancada: n => bancada(game, { tick, drainEvents, view }, n),
  apresentacao, entrarNaApresentacao,
  bancadaApresentacao: n => bancadaApresentacao(game, { tick, view, apresentacao, desenhar }, n),
  draw: desenhar,
  // Um quadro simulado (capturas em sequência): jogador perfeito opcional, relógio das telas andando.
  quadro: (dt = 1 / 30, bot = true) => {
    relogioTelas.fixo = null;
    if (bot && game.state.mode === 'play' && !game.state.paused) perfect(game);
    tick(dt); andarTelas(dt); desenhar();
  },
  // Ritmo real do laço (depuração): solta a cena congelada por `seg` segundos com o jogador
  // automático e mede os intervalos entre quadros e o trabalho de cada quadro.
  ritmo: seg => new Promise(ok => {
    const iv = [], fim = performance.now() + seg * 1000;
    let ant = null;
    frozen = false; last = performance.now();
    antesDoQuadro = now => {
      if (game.state.mode === 'play') perfect(game);
      if (ant != null) iv.push(now - ant);
      ant = now;
      if (now >= fim) {
        antesDoQuadro = null; frozen = true;
        const o = iv.slice().sort((a, b) => a - b), normal = o[Math.floor(o.length * 0.1)];
        ok({ quadros: iv.length, mediana: o[o.length >> 1], p95: o[Math.floor(o.length * 0.95)],
          perdidos: iv.filter(x => x > 1.5 * normal).length / iv.length, nivel: qualidade.nivel });
      }
    };
  })
};
