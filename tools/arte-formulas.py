#!/usr/bin/env python3
"""Fórmulas da apresentação embutida, compostas como SVG próprios (sem biblioteca de matemática).

Gera:
  - assets/formulas/formula-*.svg: cada fórmula do roteiro (docs/apresentacao/roteiro.md) com os
    glyphs da EB Garamond convertidos em contornos (paths). Uma imagem SVG desenhada pelo navegador
    não enxerga o @font-face da página; com contornos, a fórmula sai sempre na fonte do projeto.
  - assets/fonts/eb-garamond-simbolos.woff2 e eb-garamond-simbolos-italic.woff2: subconjunto da
    EB Garamond com os símbolos que faltam no subconjunto latino (← → Σ η ≈ ≠ ᵀ ᵢ ⱼ e o grego), ligado
    à mesma família por unicode-range (assets/fonts/fontes.css).

Ferramenta só de desenvolvimento; o jogo só lê os arquivos prontos. Precisa de fontTools:
  python3 -m venv .venv-ferramentas && .venv-ferramentas/bin/pip install fonttools brotli
  .venv-ferramentas/bin/python tools/arte-formulas.py
Na primeira vez, baixa a EB Garamond completa (SIL OFL 1.1, Google Fonts) para tools/.fontes/.

O compositor é pequeno e só sabe o que as quatro fórmulas pedem: letras (variáveis em itálico,
operadores e algarismos em redondo), sobrescrito e subscrito, fração, somatório com índices,
parênteses e barras de norma esticados, e os espaços de relação e de operação.
"""
import os
import sys
import urllib.request
from fontTools.ttLib import TTFont
import re
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen
from fontTools import subset

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTES = os.path.join(RAIZ, 'tools', '.fontes')
URL = 'https://github.com/google/fonts/raw/main/ofl/ebgaramond/'
ARQ = {'redondo': 'EBGaramond[wght].ttf', 'italico': 'EBGaramond-Italic[wght].ttf'}
TINTA = '#1E1A16'

# Símbolos que faltam no subconjunto latino das fontes do jogo.
SIMBOLOS = ('U+0391-03A9,U+03B1-03C9,U+2190-2193,U+2211,U+2016,U+2248,U+2260,U+2264-2265,U+1D40,'
            'U+1D62,U+2C7C,U+222B,U+2212')


def baixar():
    os.makedirs(FONTES, exist_ok=True)
    for nome in ARQ.values():
        dest = os.path.join(FONTES, nome)
        if not os.path.exists(dest):
            print('baixando', nome)
            urllib.request.urlretrieve(URL + nome.replace('[', '%5B').replace(']', '%5D'), dest)


class Fonte:
    def __init__(self, arq):
        self.tt = TTFont(arq)
        self.gs = self.tt.getGlyphSet()   # instância padrão (peso 400)
        self.cmap = self.tt.getBestCmap()
        self.upm = self.tt['head'].unitsPerEm

    def glyph(self, ch):
        if ord(ch) not in self.cmap:
            raise SystemExit(f'glyph ausente na EB Garamond: {ch!r} (U+{ord(ch):04X})')
        return self.cmap[ord(ch)]


# ------------------------------------------------------------------ caixas
# Coordenadas em em (1 = tamanho da fonte base), y para cima, linha de base em 0.
class Caixa:
    def __init__(self, w=0.0, alt=0.0, prof=0.0, ops=None):
        self.w, self.alt, self.prof = w, alt, prof
        self.ops = ops or []          # ('glifo', fonte, nome, x, y, sx, sy) | ('reta', x0, y0, x1, y1, esp)

    def mover(self, dx, dy):
        out = []
        for op in self.ops:
            if op[0] == 'glifo':
                _, f, g, x, y, sx, sy = op
                out.append(('glifo', f, g, x + dx, y + dy, sx, sy))
            else:
                _, x0, y0, x1, y1, e = op
                out.append(('reta', x0 + dx, y0 + dy, x1 + dx, y1 + dy, e))
        return out


F = {}
EIXO = 0.25          # eixo matemático (meio do sinal de menos), em em


def letra(ch, estilo='redondo', tam=1.0, esticar=1.0):
    f = F[estilo]
    g = f.glyph(ch)
    adv = f.tt['hmtx'][g][0] / f.upm * tam
    bp = BoundsPen(f.gs)
    f.gs[g].draw(bp)
    b = bp.bounds or (0, 0, 0, 0)
    s = tam / f.upm
    if esticar != 1.0:   # esticado na vertical em torno do eixo (parênteses e barras grandes)
        cy = (b[1] + b[3]) / 2 * s
        alt, prof = (b[3] * s - cy) * esticar + EIXO, (cy - b[1] * s) * esticar - EIXO
        return Caixa(adv, alt, prof, [('glifo', f, g, 0, EIXO - cy * esticar, s, s * esticar)])
    return Caixa(adv, b[3] * s, -b[1] * s, [('glifo', f, g, 0, 0, s, s)])


def linha(*partes):
    x, ops, alt, prof = 0.0, [], 0.0, 0.0
    for p in partes:
        if isinstance(p, (int, float)):
            x += p
            continue
        ops += p.mover(x, 0)
        alt, prof = max(alt, p.alt), max(prof, p.prof)
        x += p.w
    return Caixa(x, alt, prof, ops)


def texto(s, estilo='redondo', tam=1.0):
    return linha(*[letra(ch, estilo, tam) for ch in s])


def var(s, tam=1.0):
    return texto(s, 'italico', tam)


def indices(base, sup=None, sub=None, corr=0.04):
    """Sobrescrito e subscrito (tamanho 0,7) presos à base; corr = correção do itálico."""
    w, ops, alt, prof = base.w, list(base.ops), base.alt, base.prof
    fim = base.w
    if sup is not None:
        y = max(0.40, base.alt - 0.28)
        ops += sup.mover(base.w + corr, y)
        alt = max(alt, y + sup.alt)
        fim = max(fim, base.w + corr + sup.w)
    if sub is not None:
        y = -0.20 if sup is None else -0.26
        ops += sub.mover(base.w, y)
        prof = max(prof, -y + sub.prof)
        fim = max(fim, base.w + sub.w)
    return Caixa(fim + 0.03, alt, prof, ops)


def fracao(num, den, esp=0.045, folga=0.10):
    w = max(num.w, den.w) + 0.16
    yn = EIXO + esp / 2 + folga + num.prof
    yd = EIXO - esp / 2 - folga - den.alt
    ops = num.mover((w - num.w) / 2, yn) + den.mover((w - den.w) / 2, yd)
    ops.append(('reta', 0.04, EIXO, w - 0.04, EIXO, esp))
    return Caixa(w, yn + num.alt, -(yd - den.prof), ops)


def somatorio(baixo=None, cima=None):
    s = letra('∑', 'redondo', 1.45)
    meio = (s.alt - s.prof) / 2
    s = Caixa(s.w, s.alt, s.prof, s.mover(0, EIXO - meio))
    s.alt, s.prof = s.alt + (EIXO - meio), s.prof - (EIXO - meio)
    w = max(s.w, baixo.w if baixo else 0, cima.w if cima else 0)
    ops = s.mover((w - s.w) / 2, 0)
    alt, prof = s.alt, s.prof
    if baixo:
        y = -s.prof - 0.12 - baixo.alt
        ops += baixo.mover((w - baixo.w) / 2, y)
        prof = -y + baixo.prof
    if cima:
        y = s.alt + 0.10 + cima.prof
        ops += cima.mover((w - cima.w) / 2, y)
        alt = y + cima.alt
    return Caixa(w, alt, prof, ops)


def cercar(conteudo, esq, dir, estilo='redondo', altura=None):
    """Delimitadores: com `altura` (em), tamanho fixo como \\big (1,2) e \\Big (1,8); sem ela,
    esticados para cobrir o conteúdo, como \\left … \\right."""
    base = letra(esq)
    natural = (base.alt + base.prof) / 2
    meia = altura / 2 if altura else max(conteudo.alt - EIXO, conteudo.prof + EIXO) + 0.08
    f = max(1.0, meia / natural)
    e, d = letra(esq, estilo, 1.0, f), letra(dir, estilo, 1.0, f)
    return linha(e, 0.06, conteudo, 0.06, d)


REL, BIN, FINO = 0.28, 0.22, 0.12


def rel(ch):
    return linha(REL, letra(ch), REL)


def op(ch):
    return linha(BIN, letra(ch), BIN)


# ------------------------------------------------------------------ as quatro fórmulas do roteiro
def formulas():
    T = lambda: texto('T', 'redondo', 0.7)
    j7, i7 = var('j', 0.7), var('i', 0.7)
    # folheto 8: v_i ← sinal( Σ_j w_ij v_j + b_i )
    atualizacao = linha(
        indices(var('v'), sub=i7), rel('←'), texto('sinal'), FINO,
        cercar(linha(somatorio(baixo=var('j', 0.7)), FINO, indices(var('w'), sub=var('ij', 0.7)), FINO,
                     indices(var('v'), sub=j7), op('+'), indices(var('b'), sub=i7)), '(', ')', altura=1.8))
    # folheto 8: E = −½ vᵀWv − bᵀv
    meio = fracao(texto('1', 'redondo', 0.7), texto('2', 'redondo', 0.7), esp=0.035, folga=0.07)
    energia = linha(var('E'), rel('='), letra('−'), 0.06, meio, FINO, indices(var('v'), sup=T()), var('W'), var('v'),
                    op('−'), indices(var('b'), sup=T()), var('v'))
    # folheto 7: W = (1/N) Σ_{k=1}^{3} p^k (p^k)ᵀ ,  w_ii = 0
    pk = lambda: indices(var('p'), sup=var('k', 0.7))
    hebb = linha(var('W'), rel('='), fracao(texto('1'), var('N')), FINO,
                 somatorio(baixo=linha(var('k', 0.7), letra('=', 'redondo', 0.7), texto('1', 'redondo', 0.7)),
                           cima=texto('3', 'redondo', 0.7)), FINO,
                 pk(), indices(cercar(pk(), '(', ')'), sup=T(), corr=0.02), letra(','), 1.6,
                 indices(var('w'), sub=var('ii', 0.7)), rel('='), texto('0'))
    # folheto 12: d_j = ‖x − w^(j)‖ ,  w^(j) ← w^(j) ± η (x − w^(j))
    wj = lambda: indices(var('w'), sup=linha(texto('(', 'redondo', 0.7), var('j', 0.7), texto(')', 'redondo', 0.7)))
    lvq = linha(indices(var('d'), sub=j7), rel('='), cercar(linha(var('x'), op('−'), wj()), '‖', '‖'), letra(','), 1.6,
                wj(), rel('←'), wj(), op('±'), var('η'), FINO, cercar(linha(var('x'), op('−'), wj()), '(', ')', altura=1.2))
    return {'formula-atualizacao': atualizacao, 'formula-energia': energia, 'formula-hebb': hebb, 'formula-lvq': lvq}


# ------------------------------------------------------------------ SVG
EM = 100   # 1 em = 100 unidades do viewBox (a fonte base tem 100 px no tamanho natural)


def svg(caixa, nome):
    m = 0.08
    W, H = caixa.w + 2 * m, caixa.alt + caixa.prof + 2 * m
    oy = caixa.alt + m   # linha de base, de cima para baixo
    partes = []
    for o in caixa.ops:
        if o[0] == 'glifo':
            _, f, g, x, y, sx, sy = o
            pen = SVGPathPen(f.gs)
            # fonte (y para cima, em unidades da fonte) → SVG (y para baixo, em unidades de EM)
            tp = TransformPen(pen, (sx * EM, 0, 0, -sy * EM, (x + m) * EM, (oy - y) * EM))
            f.gs[g].draw(tp)
            # duas casas bastam (1 unidade = 1/100 em): o arquivo fica bem menor
            d = re.sub(r'-?\d+\.\d+', lambda n: f'{float(n.group()):.2f}'.rstrip('0').rstrip('.'), pen.getCommands())
            if d:
                partes.append(f'<path d="{d}"/>')
        else:
            _, x0, y0, x1, y1, e = o
            partes.append(f'<rect x="{(x0 + m) * EM:.2f}" y="{(oy - y0 - e / 2) * EM:.2f}" width="{(x1 - x0) * EM:.2f}" height="{e * EM:.2f}"/>')
    w, h = round(W * EM, 2), round(H * EM, 2)
    # data-base: a linha de base, em unidades do viewBox (para alinhar a fórmula ao texto)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" '
            f'data-base="{oy * EM:.2f}">\n<!-- {nome}: gerado por tools/arte-formulas.py (EB Garamond, SIL OFL 1.1) -->\n'
            f'<g fill="{TINTA}">\n' + '\n'.join(partes) + '\n</g>\n</svg>\n')


def simbolos():
    for estilo, saida in (('redondo', 'eb-garamond-simbolos.woff2'), ('italico', 'eb-garamond-simbolos-italic.woff2')):
        opts = subset.Options()
        opts.flavor = 'woff2'
        opts.layout_features = ['*']
        opts.name_IDs = ['*']
        opts.notdef_outline = True
        f = TTFont(os.path.join(FONTES, ARQ[estilo]))
        s = subset.Subsetter(opts)
        s.populate(unicodes=subset.parse_unicodes(SIMBOLOS))
        s.subset(f)
        dest = os.path.join(RAIZ, 'assets', 'fonts', saida)
        f.flavor = 'woff2'
        f.save(dest)
        print('fonte', dest, os.path.getsize(dest), 'bytes')


def main():
    baixar()
    F['redondo'] = Fonte(os.path.join(FONTES, ARQ['redondo']))
    F['italico'] = Fonte(os.path.join(FONTES, ARQ['italico']))
    pasta = os.path.join(RAIZ, 'assets', 'formulas')
    os.makedirs(pasta, exist_ok=True)
    for nome, caixa in formulas().items():
        with open(os.path.join(pasta, nome + '.svg'), 'w') as fh:
            fh.write(svg(caixa, nome))
        print('fórmula', nome, f'{caixa.w:.2f} × {caixa.alt + caixa.prof:.2f} em')
    if '--sem-fontes' not in sys.argv:
        simbolos()


if __name__ == '__main__':
    main()
