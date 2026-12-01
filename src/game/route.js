// A rota fixa: da emboscada no Boqueirão dos Guararapes até Recife.
// É igual em toda partida. Cada trecho muda como as ameaças chegam.

import { DUR } from '../config.js';

// speed: ritmo de avanço da tropa (progresso e rolagem do cenário)
// travelMul / gapMul: multiplicam o trajeto e o intervalo da rampa
// duoMul: multiplica a chance de investida em dupla
// hidden: inimigo invisível até a fração final do trajeto (mata)
// centerOnly / fixedGap: fila única pelo centro, com intervalos fixos (tutorial)
export const SEGMENTS = [
  { id: 'boqueirao', name: 'Boqueirão dos Guararapes', terrain: 'boqueirao', from: 0, to: 20,
    speed: 1.6, travelMul: 1, gapMul: 1, duoMul: 0, hidden: false, centerOnly: true, fixedGap: [2.2, 2.5] },
  { id: 'campo', name: 'Campo aberto', terrain: 'campo', from: 20, to: 45,
    speed: 1.0, travelMul: 1, gapMul: 1, duoMul: 1, hidden: false },
  { id: 'mata1', name: 'Mata fechada', terrain: 'mata', from: 45, to: 65,
    speed: 0.75, travelMul: 1, gapMul: 1, duoMul: 1, hidden: true },
  { id: 'mangue', name: 'Mangue', terrain: 'mangue', from: 65, to: 90,
    speed: 1.35, travelMul: 0.75, gapMul: 0.7, duoMul: 1.8, hidden: false },
  { id: 'mata2', name: 'Mata fechada', terrain: 'mata', from: 90, to: 110,
    speed: 0.75, travelMul: 1, gapMul: 1, duoMul: 1, hidden: true },
  { id: 'recife', name: 'Chegada a Recife', terrain: 'campo', from: 110, to: DUR,
    speed: 1.0, travelMul: 1, gapMul: 0.85, duoMul: 1.2, hidden: false }
];

// Trecho ativo no instante t (intervalos [from, to); depois do fim, o último).
export function segmentAt(t) {
  for (const s of SEGMENTS) if (t < s.to) return s;
  return SEGMENTS[SEGMENTS.length - 1];
}

// Distância percorrida até t (∫ velocidade), e o total da rota.
export function distanceAt(t) {
  let d = 0;
  for (const s of SEGMENTS) {
    if (t <= s.from) break;
    d += (Math.min(t, s.to) - s.from) * s.speed;
  }
  return d;
}
export const ROUTE_LENGTH = distanceAt(DUR);

// Progresso até Recife: 0 no Boqueirão, 1 na chegada. Nunca volta.
export const progressAt = t => Math.max(0, Math.min(1, distanceAt(t) / ROUTE_LENGTH));
