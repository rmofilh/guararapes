// Jogadores automáticos para balanceamento: simulam partidas inteiras sem tela e sem tempo real.
// Uso: node tools/bots.js [partidas por bot]   (padrão 50)

import { createGame } from '../src/game/battle.js';
import { makeRng } from '../src/engine/random.js';
import { isVisible } from '../src/game/spawner.js';
import { DUR } from '../src/config.js';

export const DT = 1 / 60;

// Próxima ameaça a bater, entre as que o bot conhece.
function nextKnown(s, known) {
  let best = null;
  for (const th of s.threats) if (known(th) && (!best || th.t1 < best.t1)) best = th;
  if (!best && s.pending && known(s.pending)) best = s.pending;
  return best;
}

// Dá a ordem `k` quando ela muda a formação pedida (como um jogador: uma tecla por troca).
function command(g, k) {
  if (g.state.target !== k) g.giveOrder(k);
}

// Bot que sabe tudo e decide uma tecla por ameaça; `wrong` é a chance de apertar a errada.
function informed(wrong = 0) {
  return (rng) => {
    let lastSpec = null, lastKey = -1;
    return g => {
      const s = g.state;
      const th = nextKnown(s, () => true);
      if (!th) return;
      // A ameaça pendente vira outro objeto quando surge; a decisão vale pelo instante de impacto.
      if (!lastSpec || lastSpec.t1 !== th.t1) {
        lastSpec = th;
        lastKey = rng.next() < wrong ? (th.type + 1 + rng.int(2)) % 3 : th.type;
      }
      command(g, lastKey);
    };
  };
}

export const BOTS = {
  perfeito: { label: 'Sempre certo, com antecedência', make: informed(0) },
  reativo: {
    label: 'Reage 0,3 s depois de ver a ameaça',
    make: () => g => {
      const s = g.state;
      const th = nextKnown(s, th => isVisible(th, s.t - 0.3) && s.t >= th.t0);
      if (th) command(g, th.type);
    }
  },
  parado: { label: 'Nunca aperta nada', make: () => () => {} },
  erra10: { label: 'Erra 10% das ordens', make: informed(0.10) },
  erra25: { label: 'Erra 25% das ordens', make: informed(0.25) },
  atrasado: {
    label: 'Tecla certa, mas tarde (0,15 s antes)',
    make: () => g => {
      const s = g.state;
      const th = nextKnown(s, th => s.t >= th.t1 - 0.15);
      if (th) command(g, th.type);
    }
  }
};

export function runMatch(botName, seed) {
  const g = createGame({ seed });
  g.start();
  const act = BOTS[botName].make(makeRng(seed * 7919 + 17));
  for (let i = 0; i < (DUR + 20) / DT; i++) {
    if (g.state.mode === 'play') act(g);
    g.update(DT);
    g.state.events.length = 0;
    if (g.state.mode === 'over' || g.state.mode === 'win') break;
  }
  const s = g.state;
  return { win: s.mode === 'win', t: s.t, loss: s.loss, stats: { ...s.stats }, integrity: s.integrity };
}

export function runBot(botName, games, seed0 = 1000) {
  const res = [];
  for (let i = 0; i < games; i++) res.push(runMatch(botName, seed0 + i));
  const wins = res.filter(r => r.win).length;
  const losses = res.filter(r => !r.win);
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN;
  return {
    games, wins, rate: wins / games,
    lossT: avg(losses.map(r => r.t)), maxLossT: losses.length ? Math.max(...losses.map(r => r.t)) : NaN,
    byKind: losses.reduce((o, r) => (o[r.loss] = (o[r.loss] || 0) + 1, o), {}),
    errors: avg(res.map(r => r.stats.e)), res
  };
}

// Execução direta: imprime a tabela.
if (import.meta.url === `file://${process.argv[1]}`) {
  const games = +process.argv[2] || 50;
  const mmss = t => isNaN(t) ? '—' : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  console.log(`| Bot | Partidas | Vitórias | Taxa | Derrota média | Derrota mais tardia | Derrotas (falsa/invertida/memória) | Erros médios |`);
  console.log(`|---|---|---|---|---|---|---|---|`);
  for (const [name, bot] of Object.entries(BOTS)) {
    const r = runBot(name, games);
    const k = r.byKind;
    console.log(`| ${bot.label} | ${r.games} | ${r.wins} | ${(r.rate * 100).toFixed(0)}% | ${mmss(r.lossT)} | ${mmss(r.maxLossT)} | ${k.falsa || 0}/${k.invertida || 0}/${k.memoria || 0} | ${r.errors.toFixed(1)} |`);
  }
}
