// Worker do folheto 12: o bot com fraqueza no Arco em `partidas` partidas com o LVQ desligado e
// outras tantas com ele ligado, a partir da mesma semente de tools/bots.js (os mesmos números da
// tabela dos bots). Fora da thread do desenho; avisa o progresso a cada partida.
//   entrada: { partidas, semente }   saída: { feitas, total, sem?, com? } (taxas de vitória, 0..1)

import { runMatch } from '../game/bots.js';

// Taxa de vitória como em runBot (as sementes sem partida válida são puladas; aqui não há filtro).
function taxa(lvq, spec, feitas0, total, avisar) {
  let vitorias = 0;
  for (let k = 0; k < spec.partidas; k++) {
    if (runMatch('fracoArco', spec.semente + k, { lvq }).win) vitorias++;
    avisar({ feitas: feitas0 + k + 1, total });
  }
  return vitorias / spec.partidas;
}

self.onmessage = e => {
  const spec = e.data, total = 2 * spec.partidas, avisar = m => self.postMessage(m);
  const sem = taxa(false, spec, 0, total, avisar);
  avisar({ feitas: spec.partidas, total, sem });
  const com = taxa(true, spec, spec.partidas, total, avisar);
  avisar({ feitas: total, total, sem, com });
};
