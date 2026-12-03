// Contexto de canvas falso para testar o desenho no Node: aceita qualquer chamada e
// estima a largura dos textos. A estimativa foi calibrada no Chromium com a fonte do jogo
// (Palatino/P052) e fica de 4% a 22% acima da largura real, ou seja, é conservadora.

export function estimateWidth(s, font) {
  const size = +/([\d.]+)px/.exec(font)[1];
  const bold = /\b700\b/.test(font), italic = /italic/.test(font);
  let w = 0;
  for (const ch of s) {
    if (/[mwMW]/.test(ch)) w += /[MW]/.test(ch) ? 0.92 : 0.82;
    else if (/[A-ZÀ-Ý]/.test(ch)) w += 0.70;
    else if (/[fijlrtI1]/.test(ch)) w += 0.36;
    else if (/[a-zà-ÿ0-9]/.test(ch)) w += 0.53;
    else if (ch === ' ') w += 0.27;
    else if (/[.,:;·'’]/.test(ch)) w += 0.28;
    else w += 0.66;
  }
  return w * size * (bold ? 1.08 : 1) * (italic ? 0.98 : 1);
}

// aoEscrever(r): opcional, recebe cada fillText { s, x, y, font, align } (para conferir textos de
// imagens prontas, como as folhas dos folhetos).
export function fakeContext(aoEscrever = null) {
  const state = { font: '10px serif', textAlign: 'start' };
  const target = {
    fillText: (s, x, y) => { if (aoEscrever) aoEscrever({ s: String(s), x, y, font: state.font, align: state.textAlign }); },
    measureText: s => ({ width: estimateWidth(String(s), state.font) }),
    createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    getContext: () => proxy
  };
  const noop = () => {};
  const proxy = new Proxy(target, {
    get(t, k) {
      if (k in t) return t[k];
      if (k in state) return state[k];
      return noop;
    },
    set(t, k, v) { state[k] = v; return true; }
  });
  return proxy;
}

export function fakeCanvas(w, h, aoEscrever = null) {
  const ctx = fakeContext(aoEscrever);
  return { width: w, height: h, getContext: () => ctx };
}
