// Cenas para capturas de tela (só depuração): index.html#shot=<cena>&seed=<n>.
// Simula a partida em ritmo acelerado com jogadores automáticos e para na cena pedida.

import { SEGMENTS } from '../game/route.js';

const DT = 1 / 60;

// Jogador que acerta sempre: pede a formação da próxima ameaça logo após o impacto anterior.
function perfect(g) {
  const s = g.state;
  let th = null;
  for (const x of s.threats) if (!th || x.t1 < th.t1) th = x;
  th = th || s.pending;
  if (th && s.target !== th.type) g.giveOrder(th.type);
}

// Erra a tecla de propósito com a chance dada (para chegar à memória zerada).
function sloppy(p) {
  let lastT1 = -1, key = 0;
  return g => {
    const s = g.state;
    let th = null;
    for (const x of s.threats) if (!th || x.t1 < th.t1) th = x;
    th = th || s.pending;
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
  begin(seed);

  if (scene === 'intro') { run(game, h, null, () => game.state.introT >= 0.55); return; }
  const seg = SEGMENTS.find(s => s.id === scene);
  if (seg) {
    // Um pouco depois da entrada no trecho: a faixa com o nome ainda aparece.
    run(game, h, perfect, () => game.state.mode === 'play' && game.state.t >= seg.from + (seg.from ? 0.9 : 1.2) &&
      (!seg.hidden || game.state.threats.some(t => game.state.t >= t.visibleFrom)));
    return;
  }
  // Tropa assentada numa formação (k) ou no meio de uma troca: campo limpo para ver a tropa.
  const formation = /^formacao([0-2])$/.exec(scene);
  if (formation || scene === 'troca') {
    run(game, h, perfect, () => game.state.t >= 30);
    const s = game.state;
    s.pending = null; s.threats = [];
    const k = formation ? +formation[1] : 0;
    game.giveOrder(k);
    run(game, h, null, () => s.t >= 31.6);                     // ordem aplicada e rede assentada
    if (scene === 'troca') { s.cool = 0; game.giveOrder(1); run(game, h, null, () => s.t >= 31.78); }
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
