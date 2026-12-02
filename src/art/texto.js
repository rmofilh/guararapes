// Números de largura fixa (skill arte-guararapes, seção 3): tempo, pontos, porcentagens, m, energia.
// O canvas não liga os algarismos tabulares da fonte, então cada caractere é desenhado centrado
// numa caixa de largura fixa: os números não "dançam" quando mudam.

const ESTREITOS = new Set([',', '.', ':', ' ']);

// Largura total que `str` ocupa com caixas de largura `celula`.
export const larguraFixa = (str, celula) =>
  [...str].reduce((w, ch) => w + (ESTREITOS.has(ch) ? celula * 0.5 : celula), 0);

// Desenha `str` a partir de x (alinhar: 'left' | 'center' | 'right'), na linha de base y.
export function numeroFixo(ctx, str, x, y, { fonte, celula, cor, alinhar = 'left' }) {
  const total = larguraFixa(str, celula);
  let cx = alinhar === 'center' ? x - total / 2 : alinhar === 'right' ? x - total : x;
  ctx.save();
  ctx.font = fonte; ctx.fillStyle = cor; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  for (const ch of str) {
    const w = ESTREITOS.has(ch) ? celula * 0.5 : celula;
    ctx.fillText(ch, cx + w / 2, y);
    cx += w;
  }
  ctx.restore();
}
