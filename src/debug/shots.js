// Cenas para capturas de tela (só depuração): index.html#shot=<cena>&seed=<n>.
// Simula a partida em ritmo acelerado com jogadores automáticos e para na cena pedida.

import { SEGMENTS } from '../game/route.js';
import { isTypeKnown } from '../game/spawner.js';
import { draw, forcarPintura } from '../render/renderer.js';
import { avisos } from '../render/folhetos.js';

const DT = 1 / 60;

// Jogador que acerta sempre: pede a formação da próxima ameaça logo após o impacto anterior.
export function perfect(g) {
  const s = g.state;
  let th = null;
  for (const x of s.threats) if (!th || x.t1 < th.t1) th = x;
  // (a próxima ameaça só ganha tipo ao ser lançada: o bot só conhece as que estão em campo)
  if (th && s.target !== th.type) g.giveOrder(th.type);
}

// Erra a tecla de propósito com a chance dada (para chegar à memória zerada).
function sloppy(p) {
  let lastT1 = -1, key = 0;
  return g => {
    const s = g.state;
    let th = null;
    for (const x of s.threats) if (!th || x.t1 < th.t1) th = x;
    // só as ameaças já lançadas têm tipo
    if (!th) return;
    if (th.t1 !== lastT1) { lastT1 = th.t1; key = g.rng.next() < p ? (th.type + 1) % 3 : th.type; }
    if (s.target !== key) g.giveOrder(key);
  };
}

function run(g, h, bot, until) {
  for (let i = 0; i < 200 * 60; i++) {
    if (until()) return true;
    if (g.state.mode === 'play' && bot) bot(g);
    h.tick(DT);
  }
  return until();
}

export function runShot(hash, game, h) {
  const q = new URLSearchParams(hash);
  const scene = q.get('shot'), seed = +(q.get('seed') || 7);
  if (q.get('fs') === '1') h.view.fullscreen = true;   // botão no estado "em tela cheia"
  const begin = sd => { game.start(sd); h.drainEvents(); };
  if (scene === 'menu') return;   // o jogo abre no menu inicial
  begin(seed);
  // Instante qualquer da partida, com o jogador perfeito: #shot=tempo&t=19.8 (para as sequências).
  if (scene === 'tempo') {
    const alvo = +(q.get('t') || 30);
    for (let sd = seed; sd < seed + 60; sd++) {
      begin(sd);
      run(game, h, perfect, () => game.state.t >= alvo || game.state.mode === 'over' || game.state.mode === 'win');
      if (game.state.mode === 'play') break;
    }
    return;
  }
  // Folheto de um evento no meio do balanço: #shot=aviso-sol (procura uma agenda com o evento).
  const aviso = /^aviso-(\w+)$/.exec(scene);
  if (aviso) {
    for (let sd = seed; sd < seed + 400; sd++) {
      begin(sd);
      const a = avisos(game.state.agenda).find(x => x.kind === aviso[1]);
      if (!a) continue;
      run(game, h, perfect, () => game.state.t >= a.inicio + 0.9 || game.state.mode === 'over' || game.state.mode === 'win');
      if (game.state.mode === 'play') break;
    }
    return;
  }
  if (scene === 'vitoria') {
    for (let sd = seed; sd < seed + 60; sd++) {
      begin(sd);
      run(game, h, perfect, () => game.state.mode === 'over' || game.state.mode === 'win');
      if (game.state.mode === 'win') break;
    }
    for (let i = 0; i < 40; i++) h.updateEffects(DT, game.net.v);
    return;
  }

  if (scene === 'intro') { run(game, h, null, () => game.state.introT >= 0.55); return; }
  const seg = SEGMENTS.find(s => s.id === scene);
  if (seg) {
    // Um pouco depois da entrada no trecho: a faixa com o nome ainda aparece.
    run(game, h, perfect, () => game.state.mode === 'play' && game.state.t >= seg.from + (seg.from ? 0.9 : 1.2) &&
      (!seg.hidden || game.state.threats.some(t => game.state.t >= t.visibleFrom)));
    return;
  }
  const ended = () => game.state.mode === 'over' || game.state.mode === 'win';
  // Painel do Schkoppe perto do fim de uma partida de um jogador fraco ao trocar para o Arco.
  if (scene === 'schkoppe') {
    const weak = g => {
      const s = g.state;
      let th = null;
      for (const x of s.threats) if (!th || x.t1 < th.t1) th = x;
      if (!th) return;
      if (th.type === 2 && s.target !== 2 && s.t < th.t1 - 0.22) return;
      if (s.target !== th.type) g.giveOrder(th.type);
    };
    for (let sd = seed; sd < seed + 60; sd++) {
      begin(sd);
      run(game, h, weak, () => game.state.t >= 112 || ended());
      if (!ended()) break;
    }
    return;
  }
  // Cada evento no meio da partida (procura uma semente cuja agenda o tenha).
  const evScene = /^evento-(\w+)$/.exec(scene);
  if (evScene) {
    for (let sd = seed; sd < seed + 400; sd++) {
      begin(sd);
      const ev = game.state.agenda.find(e => e.kind === evScene[1]);
      if (!ev) continue;
      const smoke = evScene[1] === 'fumaca';
      run(game, h, perfect, () => ended() ||
        (game.state.t >= ev.start + 1.0 && (!smoke || game.state.threats.some(t => !isTypeKnown(t, game.state.t)))));
      if (!ended()) break;
    }
    return;
  }
  // Tropa assentada numa formação (k) ou no meio de uma troca: campo limpo para ver a tropa.
  const formation = /^formacao([0-2])$/.exec(scene);
  if (formation || scene === 'troca' || scene === 'erro') {
    run(game, h, perfect, () => game.state.t >= 30);
    const s = game.state;
    s.pending = null; s.threats = [];
    const k = formation ? +formation[1] : 0;
    game.giveOrder(k);
    run(game, h, null, () => s.t >= 31.6);                     // ordem aplicada e rede assentada
    if (scene === 'troca') { s.cool = 0; game.giveOrder(1); run(game, h, null, () => s.t >= 31.78); }
    // Golpe de Erro: mosqueteiros (pedem a cunha, S) chegando à tropa em linha de tiro (A).
    // Só depuração: a ameaça é posta à mão, as regras do impacto são as de sempre.
    if (scene === 'erro') {
      const t1 = s.t + 0.5;
      s.threats.push({ col: 3, type: 1, t0: t1 - 2.4, t1, visibleFrom: t1 - 2.4, done: false });
      run(game, h, null, () => s.t >= t1 - 0.3);
    }
    return;
  }
  if (scene === 'pausa') { run(game, h, perfect, () => game.state.t >= 32); game.setPaused(true); return; }
  if (scene === 'falsa' || scene === 'memoria') {
    for (let sd = seed; sd < seed + 400; sd++) {
      begin(sd);
      const bot = scene === 'falsa' ? null : sloppy(0.45);
      run(game, h, bot, () => game.state.mode === 'over' || game.state.mode === 'win');
      if (game.state.loss === scene) break;
    }
    // deixa os efeitos do golpe final assentarem
    for (let i = 0; i < 40; i++) h.updateEffects(DT, game.net.v);
  }
}

// Bancada de desempenho (só depuração): mede tick + desenho quadro a quadro no pior caso, com a
// tropa inteira em transição (ordem nova a cada 0,4 s) e um golpe de Erro a cada 0,67 s.
// h: { tick(dt), view }. Devolve as médias e o pior quadro, em ms.
// Cada quadro termina lendo 1 pixel do canvas: isso obriga o navegador a rasterizar o quadro ali
// mesmo (sem isso, ele acumula vários quadros e paga tudo de uma vez num só, e a medida mente).
export function bancada(game, h, n = 300) {
  const s = game.state, tempos = [];
  for (let i = 0; i < n; i++) {
    s.mode = 'play'; s.paused = false;
    if (i % 24 === 0) { s.cool = 0; game.giveOrder(((i / 24) | 0) % 3); }
    if (i % 40 === 20) game.impact({ type: (s.target + 1) % 3, col: 1 + (i % 8), t1: s.t });
    const t0 = performance.now();
    h.tick(DT);
    draw(game.state, game.net, h.view);
    forcarPintura(h.view);
    tempos.push(performance.now() - t0);
  }
  tempos.sort((a, b) => a - b);
  const media = tempos.reduce((a, b) => a + b, 0) / n;
  return { quadros: n, media, p99: tempos[Math.floor(n * 0.99)], pior: tempos[n - 1] };
}
