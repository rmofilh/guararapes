// Geometria do campo, em coordenadas lógicas (1280×720).

import { SIDE } from '../net/formations.js';

export const PITCH = 22, CELL = 19;                 // passo e tamanho de cada soldado
export const GW = SIDE * PITCH - (PITCH - CELL);    // largura da grade da tropa
export const GX = 640 - GW / 2, GY = 720 - 46 - GW; // canto superior esquerdo da grade
export const FIELD_TOP = 74;                        // onde as ameaças surgem
