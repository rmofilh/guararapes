// Sprites SVG → imagens prontas (canvas fora da tela), convertidas UMA vez na carga.
// Cada combinação de sprite, tom de pele e largura vira um canvas guardado em cache.
// Durante a animação só se usa drawImage desses canvas: nunca se converte SVG a cada quadro.

const BASE = new URL('../../assets/sprites/', import.meta.url);
const textos = new Map();   // nome → { svg, w, h } (w e h do viewBox)
const cache = new Map();    // chave → canvas

export async function carregarSprites(nomes) {
  await Promise.all(nomes.map(async nome => {
    if (textos.has(nome)) return;
    const r = await fetch(new URL(nome + '.svg', BASE));
    if (!r.ok) throw new Error('sprite não encontrado: ' + nome);
    const svg = await r.text();
    const m = svg.match(/viewBox="([-\d.]+)\s+([-\d.]+)\s+([\d.]+)\s+([\d.]+)"/);
    textos.set(nome, { svg, w: +m[3], h: +m[4] });
  }));
}

// Altura/largura do sprite.
export const proporcao = nome => textos.get(nome).h / textos.get(nome).w;

const chave = (nome, tom, largura, dpr) => `${nome}|${tom || ''}|${largura.toFixed(2)}|${dpr}`;

// Converte (se ainda não convertido) e devolve o canvas. largura em px CSS.
export async function preparar(nome, tom, largura, dpr = 1) {
  const k = chave(nome, tom, largura, dpr);
  if (cache.has(k)) return cache.get(k);
  const t = textos.get(nome);
  if (!t) throw new Error('sprite não carregado: ' + nome);
  const W = Math.max(1, Math.round(largura * dpr)), H = Math.max(1, Math.round(W * t.h / t.w));
  let svg = t.svg;
  if (tom) svg = svg.replace(/--pele:\s*#[0-9A-Fa-f]{6}/, `--pele:${tom}`);
  // a rasterização acontece já no tamanho final, para o traço sair nítido
  svg = svg.replace(/<svg([^>]*?)\swidth="[\d.]+"\s+height="[\d.]+"/, `<svg$1 width="${W}" height="${H}"`);
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    c.getContext('2d').drawImage(img, 0, 0, W, H);
    c.cssW = W / dpr; c.cssH = H / dpr;
    cache.set(k, c);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Busca síncrona no cache (para o laço de desenho). Devolve null se não foi preparado.
export const variante = (nome, tom, largura, dpr = 1) => cache.get(chave(nome, tom, largura, dpr)) || null;

export const totalEmCache = () => cache.size;
