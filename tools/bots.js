// Jogadores automáticos para balanceamento: imprime a tabela dos bots (src/game/bots.js).
// Uso: node tools/bots.js [partidas por bot]   (padrão 50)

import { BOTS, runBot, withSmoke } from '../src/game/bots.js';
export * from '../src/game/bots.js';

// Execução direta: imprime a tabela.
if (import.meta.url === `file://${process.argv[1]}`) {
  const games = +process.argv[2] || 50;
  const mmss = t => isNaN(t) ? '—' : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  const line = (label, r) => {
    const k = r.byKind;
    console.log(`| ${label} | ${r.games} | ${r.wins} | ${(r.rate * 100).toFixed(0)}% | ${mmss(r.lossT)} | ${mmss(r.maxLossT)} | ${k.falsa || 0}/${k.invertida || 0}/${k.memoria || 0} | ${r.errors.toFixed(1)} |`);
  };
  console.log(`| Bot (Schkoppe ligado, salvo indicação) | Partidas | Vitórias | Taxa | Derrota média | Derrota mais tardia | Derrotas (falsa/invertida/memória) | Erros médios |`);
  console.log(`|---|---|---|---|---|---|---|---|`);
  for (const [name, bot] of Object.entries(BOTS)) if (name !== 'fracoArco') line(bot.label, runBot(name, games));
  line('Reage 0,3 s, só partidas com fumaça', runBot('reativo', games, 1000, { where: withSmoke }));
  const off = runBot('fracoArco', games, 1000, { lvq: false }), on = runBot('fracoArco', games, 1000, { lvq: true });
  line(`${BOTS.fracoArco.label} · Schkoppe DESLIGADO`, off);
  line(`${BOTS.fracoArco.label} · Schkoppe LIGADO`, on);
  console.log(`\nQueda do bot fraco no Arco com o Schkoppe ligado: ${((off.rate - on.rate) * 100).toFixed(0)} pontos percentuais.`);
}
