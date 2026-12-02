// Parâmetros de jogo. Mexer aqui muda o balanceamento, não a lógica.

export const DUR = 120;            // duração da batalha (s)
export const INTRO_TIME = 1.5;     // largada "EMBOSCADA!" (s)

export const LAMBDA = 1.3;         // força da ordem (termo b)
export const BIAS_TIME = 0.5;      // quanto tempo a ordem empurra a rede (s)
export const COOLDOWN = 0.25;      // intervalo mínimo entre ordens (s)
export const UPDATES_PER_S = 260;  // neurônios atualizados por segundo (modo assíncrono)

// Nota do impacto pela sobreposição m com a formação pedida.
export const GRADE = { perfeito: 0.9, bom: 0.55 };
export const DMG = { bom: 8, erro: 38 };  // neurônios invertidos por golpe

// Desgaste: cada erro soma ruído simétrico aos pesos (desvio `erro`; a memória "embaralha").
// Cada acerto perfeito ensaia as formações de novo e o ruído é multiplicado por `heal`.
// Quando o ruído RMS chega a `zero`, a integridade da memória vale 0 e a tropa esquece.
export const WEAR = { erro: 0.028, bom: 0.006, heal: 0.76, zero: 0.062 };

// Falsa memória: rede parada há STABLE_SWEEPS varreduras, sem ordem, e nenhuma formação com m ≥ COLLAPSE_M.
export const STABLE_SWEEPS = 1.2;
export const COLLAPSE_M = 0.8;

// ---------- Ameaças ----------
export const FIRST_IMPACT = 3.5;   // primeiro impacto (s de batalha)
// Rampa de dificuldade (vale para a partida toda; os terrenos multiplicam por cima).
export const TRAVEL = { start: 3.3, drop: 1.75 };            // trajeto = start − drop·ramp
export const GAP = { start: 2.3, drop: 1.4, exp: 0.9, jitter: 0.1 };
export const DUO = { from: 0.35, chance: 0.28, mul: 0.62 }; // investidas em dupla
// Regra de jogabilidade: dois impactos que pedem formações diferentes nunca ficam
// mais próximos que isto (convergência da rede + reação humana).
export const MIN_SWITCH_GAP = 0.8;
export const MIN_SAME_GAP = 0.45;  // dupla do mesmo inimigo (não exige troca)
export const MAX_SAME_RUN = 3;     // no máximo 3 impactos seguidos do mesmo inimigo

// Mata fechada: a ameaça só aparece na fração final do trajeto (com piso em segundos).
export const HIDE = { visibleFrac: 0.5, minVisible: 1.0 };
