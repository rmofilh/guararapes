# Uso: python3 tools/arte-folhetos.py assets/sprites
# Xilogravuras dos folhetos (skill arte-guararapes, seção 8), no mesmo quadro de 200 × 110 da
# xilogravura do EMBOSCADA! aprovada na etapa 1: céu em hachura, cor chapada, traço de tinta
# entalhado, goivas em papel e a moldura dupla. Só cores da paleta; o laranja só nos holandeses.
#
#   xilo-emboscada    a tropa surgindo da encosta do morro sobre a coluna holandesa na estrada
#   xilo-morro        ícone do Boqueirão: os morros e a estrada de terra vermelha
#   xilo-cana         ícone do campo aberto: canavial (colmos segmentados, folhas longas)
#   xilo-copa         ícone da mata fechada: copas entalhadas e troncos
#   xilo-mangue       ícone do mangue: raízes em arco sobre a lama e a água
#   xilo-casario      ícone de Recife: casario de frontões escalonados à beira d'água
#   xilo-tambor       pausa: caixa de guerra com cordas em zigue-zague e baquetas
#   xilo-pagina-apagada   derrota por memória apagada: uma página com a tinta sumindo
#   xilo-fundo        fundo de morros em hachura para as xilogravuras montadas com sprites
import math, os, random, sys

OUT = sys.argv[1]
T, PAPEL, SOMBRA = '#1E1A16', '#EFE3C8', '#E6D8B8'
URU, OCRE, ANIL, MATA, COURO = '#B8321F', '#D9A441', '#2C5A73', '#2F5D3A', '#8B5A2B'
TERRA, LAMA, LARANJA, CCLARO, ACO = '#A4532F', '#5E4A36', '#E07A1F', '#C9A46A', '#A3A39C'

def quadro(nome, corpo, ceu=True):
    ceu_s = '<rect x="5" y="5" width="190" height="60" fill="url(#ceu)"/>' if ceu else ''
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 110" width="400" height="220">
<!-- {nome} -->
<defs>
  <pattern id="ceu" width="8" height="4" patternUnits="userSpaceOnUse"><path d="M0 2h8" stroke="{T}" stroke-width=".8"/></pattern>
  <clipPath id="q"><rect x="5" y="5" width="190" height="100"/></clipPath>
</defs>
<rect width="200" height="110" fill="{PAPEL}"/>
<g clip-path="url(#q)" stroke-linejoin="round" stroke-linecap="round">
{ceu_s}
{corpo}
</g>
<rect x="5" y="5" width="190" height="100" fill="none" stroke="{T}" stroke-width="3"/>
<rect x="1.5" y="1.5" width="197" height="107" fill="none" stroke="{T}" stroke-width="1"/>
</svg>
'''

def goivas(rng, n, x0, x1, y0, y1, cor=PAPEL, L=(3, 6), larg=1.1, ang=(-0.8, -0.3)):
    s = ''
    for _ in range(n):
        x, y = rng.uniform(x0, x1), rng.uniform(y0, y1)
        l, a = rng.uniform(*L), rng.uniform(*ang)
        s += f'<path d="M{x:.1f} {y:.1f}l{l:.1f} {a*l:.1f}" stroke="{cor}" stroke-width="{larg}"/>'
    return s

def salvar(nome, txt):
    open(os.path.join(OUT, nome + '.svg'), 'w').write(txt)

# ---------------------------------------------------------------- figurinhas de perfil
# Esquemáticas, mesmo tratamento para todos (regras de representação): corpo em tinta, o que
# distingue é o que está na cabeça, a arma e a cor de destaque. x, y = pés; d = direção (+1 direita).
def corpo(x, y, d, e=1.0, passo=0.0):
    h = 16 * e
    pe1, pe2 = x - 2.4 * e + passo * e, x + 2.4 * e - passo * e
    return (f'<path d="M{pe1:.1f} {y:.1f}L{x:.1f} {y-h*0.42:.1f}L{pe2:.1f} {y:.1f}" stroke="{T}" stroke-width="{2.2*e:.1f}" fill="none"/>'
            f'<path d="M{x-3*e:.1f} {y-h*0.4:.1f}L{x-2.6*e:.1f} {y-h*0.86:.1f}L{x+2.6*e:.1f} {y-h*0.86:.1f}L{x+3*e:.1f} {y-h*0.4:.1f}Z" fill="{T}"/>'
            f'<circle cx="{x+0.6*d*e:.1f}" cy="{y-h*0.98:.1f}" r="{2.3*e:.1f}" fill="{T}"/>')

def nosso(x, y, tipo, d=1, e=1.0, passo=0.0):
    h = 16 * e
    s = corpo(x, y, d, e, passo)
    hy = y - h * 0.98
    if tipo == 'vidal':     # aba larga, espingarda inclinada para a frente, faixa anil
        s += f'<ellipse cx="{x:.1f}" cy="{hy-1.4*e:.1f}" rx="{5*e:.1f}" ry="{1.2*e:.1f}" fill="{T}"/>'
        s += f'<path d="M{x-2*d*e:.1f} {y-h*0.5:.1f}L{x+9*d*e:.1f} {y-h*1.05:.1f}" stroke="{T}" stroke-width="{1.6*e:.1f}"/>'
        s += f'<path d="M{x-2.8*e:.1f} {y-h*0.47:.1f}h{5.6*e:.1f}" stroke="{ANIL}" stroke-width="{1.6*e:.1f}"/>'
    elif tipo == 'henrique':  # chapéu de copa, facão erguido, faixa ocre
        s += f'<path d="M{x-3.6*e:.1f} {hy-1.2*e:.1f}h{7.2*e:.1f}M{x-2*e:.1f} {hy-1.2*e:.1f}v{-2.6*e:.1f}h{4*e:.1f}v{2.6*e:.1f}" stroke="{T}" stroke-width="{1.4*e:.1f}" fill="{T}"/>'
        s += f'<path d="M{x+2*d*e:.1f} {y-h*0.8:.1f}L{x+5*d*e:.1f} {y-h*1.2:.1f}" stroke="{T}" stroke-width="{1.4*e:.1f}"/>'
        s += f'<path d="M{x+5*d*e:.1f} {y-h*1.2:.1f}L{x+8*d*e:.1f} {y-h*1.62:.1f}" stroke="{ACO}" stroke-width="{2*e:.1f}"/>'
        s += f'<path d="M{x-2.8*e:.1f} {y-h*0.47:.1f}h{5.6*e:.1f}" stroke="{OCRE}" stroke-width="{1.6*e:.1f}"/>'
    else:                   # camarao: diadema de penas, arco erguido
        for k, cor in ((-1, URU), (0, OCRE), (1, URU)):
            s += f'<path d="M{x+k*1.6*e:.1f} {hy-1.6*e:.1f}l{k*0.6*e:.1f} {-3.4*e:.1f}l{1.2*e:.1f} {3*e:.1f}Z" fill="{cor}" stroke="{T}" stroke-width=".5"/>'
        bx = x + 4.4 * d * e
        s += f'<path d="M{bx:.1f} {y-h*1.3:.1f}Q{bx+4*d*e:.1f} {y-h*0.85:.1f} {bx:.1f} {y-h*0.4:.1f}" stroke="{COURO}" stroke-width="{1.6*e:.1f}" fill="none"/>'
        s += f'<path d="M{bx:.1f} {y-h*1.3:.1f}L{bx:.1f} {y-h*0.4:.1f}" stroke="{T}" stroke-width=".5"/>'
    return s

def holandes(x, y, d=-1, e=1.0, passo=0.0):
    h = 16 * e
    s = (f'<path d="M{x-2.4*e+passo*e:.1f} {y:.1f}L{x:.1f} {y-h*0.42:.1f}L{x+2.4*e-passo*e:.1f} {y:.1f}" stroke="{T}" stroke-width="{2.2*e:.1f}" fill="none"/>'
         f'<path d="M{x-3*e:.1f} {y-h*0.4:.1f}L{x-2.6*e:.1f} {y-h*0.86:.1f}L{x+2.6*e:.1f} {y-h*0.86:.1f}L{x+3*e:.1f} {y-h*0.4:.1f}Z" fill="{CCLARO}" stroke="{T}" stroke-width="{0.9*e:.1f}"/>'
         f'<path d="M{x-2.6*e:.1f} {y-h*0.84:.1f}L{x+2.8*e:.1f} {y-h*0.44:.1f}" stroke="{LARANJA}" stroke-width="{1.5*e:.1f}"/>'
         f'<circle cx="{x+0.6*d*e:.1f}" cy="{y-h*0.98:.1f}" r="{2.2*e:.1f}" fill="{T}"/>')
    hy = y - h * 0.98
    # morrião: aba curva e crista
    s += f'<path d="M{x-4.4*e:.1f} {hy-0.6*e:.1f}Q{x:.1f} {hy-6*e:.1f} {x+4.4*e:.1f} {hy-0.6*e:.1f}Z" fill="{ACO}" stroke="{T}" stroke-width="{0.8*e:.1f}"/>'
    s += f'<path d="M{x-1.4*e:.1f} {hy-3.6*e:.1f}Q{x:.1f} {hy-6.4*e:.1f} {x+1.4*e:.1f} {hy-3.6*e:.1f}" stroke="{T}" stroke-width="{0.9*e:.1f}" fill="none"/>'
    # mosquete ao ombro, para trás
    s += f'<path d="M{x+1.6*d*e:.1f} {y-h*0.86:.1f}L{x-9*d*e:.1f} {y-h*1.2:.1f}" stroke="{T}" stroke-width="{1.5*e:.1f}"/>'
    return s

# ---------------------------------------------------------------- EMBOSCADA!
def emboscada():
    rng = random.Random(5)
    s = ''
    # o morro da esquerda, alto, descendo até a estrada; o da direita ao fundo
    s += f'<path d="M110 70Q140 38 170 26Q190 34 206 46L206 82L110 82Z" fill="{MATA}" stroke="{T}" stroke-width="2.2"/>'
    s += f'<path d="M-6 30Q28 14 58 22Q92 40 128 92L-6 100Z" fill="{MATA}" stroke="{T}" stroke-width="2.6"/>'
    s += goivas(rng, 26, 6, 100, 30, 92, ang=(-0.9, -0.4))
    s += goivas(rng, 10, 130, 196, 40, 78, ang=(0.3, 0.8))
    # a estrada do boqueirão, embaixo, da direita para a esquerda
    s += f'<path d="M-4 96Q60 88 120 92Q160 94 206 86L206 110L-4 110Z" fill="{TERRA}" stroke="{T}" stroke-width="2"/>'
    s += f'<path d="M40 100l6 1M90 97l6 1M140 98l6 -1M176 94l6 -1" stroke="{T}" stroke-width="1"/>'
    # a coluna holandesa na estrada, marchando para a esquerda, de frente para a emboscada
    for i, x in enumerate((116, 128, 140, 152, 164, 176, 188)):
        s += holandes(x, 101 + (i % 2) * 0.6, d=-1, e=0.92, passo=(0.8 if i % 2 else -0.8))
    # a nossa tropa surgindo da encosta, descendo sobre a coluna (de cima para baixo, à direita)
    tropa = [(22, 44, 'vidal'), (36, 50, 'henrique'), (50, 56, 'camarao'), (30, 62, 'camarao'), (46, 68, 'vidal'),
             (62, 64, 'henrique'), (58, 78, 'vidal'), (74, 74, 'camarao'), (76, 86, 'henrique'), (90, 84, 'vidal')]
    for x, y, tipo in tropa:
        s += nosso(x, y, tipo, d=1, e=1.0, passo=1.0)
    # o mato da encosta, de onde saem
    s += f'<path d="M-4 52Q4 44 12 50Q16 42 24 48Q22 58 12 60Q4 62 -4 64Z" fill="{MATA}" stroke="{T}" stroke-width="1.8"/>'
    s += f'<path d="M0 56l4 -3M8 54l4 -3M14 52l4 -3" stroke="{PAPEL}" stroke-width="1.1"/>'
    return quadro('Xilogravura do folheto EMBOSCADA!: a tropa (aba larga, chapéu de copa, diadema; espingarda, facão, arco) surge da encosta do morro sobre a coluna holandesa (morrião, faixa laranja) na estrada do boqueirão', s)

# ---------------------------------------------------------------- ícones dos trechos
def morro():
    rng = random.Random(11)
    s = f'<path d="M-4 84Q30 50 64 26Q90 44 112 76L-4 90Z" fill="{MATA}" stroke="{T}" stroke-width="2.4"/>'
    s += f'<path d="M92 78Q126 40 156 22Q182 38 206 62L206 90L92 90Z" fill="{MATA}" stroke="{T}" stroke-width="2.4"/>'
    s += goivas(rng, 30, 8, 196, 34, 84)
    s += f'<path d="M-4 88Q60 80 100 84Q150 88 206 82L206 110L-4 110Z" fill="{SOMBRA}" stroke="{T}" stroke-width="2"/>'
    s += f'<path d="M96 76L106 76Q112 88 104 96Q96 104 112 112L80 112Q74 100 88 92Q98 84 96 76Z" fill="{TERRA}" stroke="{T}" stroke-width="2"/>'
    s += f'<path d="M98 84l2 3M94 94l3 3M100 102l3 4" stroke="{T}" stroke-width="1"/>'
    for x in (30, 52, 150, 172):
        s += f'<ellipse cx="{x}" cy="{96 + (x % 7)}" rx="5" ry="3" fill="{SOMBRA}" stroke="{T}" stroke-width="1.4"/>'
    return quadro('Ícone do Boqueirão: os morros dos Guararapes e a estrada de terra vermelha', s)

def cana():
    rng = random.Random(13)
    s = f'<path d="M-4 90L206 90L206 110L-4 110Z" fill="{TERRA}" stroke="{T}" stroke-width="2"/>'
    s += goivas(rng, 14, 8, 192, 94, 106, cor=T, ang=(-0.2, 0.2))
    for i, x in enumerate(range(18, 196, 16)):
        top = 12 + (i * 7) % 14
        s += f'<path d="M{x} 92V{top}" stroke="{T}" stroke-width="5"/><path d="M{x} 92V{top}" stroke="{OCRE}" stroke-width="2.8"/>'
        for y in range(top + 10, 90, 13):
            s += f'<path d="M{x-2.8} {y}h5.6" stroke="{T}" stroke-width="1.3"/>'
        for k in range(3):
            y = top + 6 + k * 20 + (i % 3) * 4
            lado = -1 if (i + k) % 2 else 1
            L = 18 + (k * 5 + i * 3) % 10
            d = f'M{x} {y}Q{x+lado*L*0.5} {y-8} {x+lado*L} {y+6}'
            s += f'<path d="{d}" stroke="{T}" stroke-width="3" fill="none"/><path d="{d}" stroke="{MATA}" stroke-width="1.4" fill="none"/>'
    return quadro('Ícone do campo aberto: canavial (colmos retos e segmentados, folhas longas caindo para os lados)', s)

def copa():
    rng = random.Random(17)
    s = f'<path d="M-4 92L206 92L206 110L-4 110Z" fill="{LAMA}" stroke="{T}" stroke-width="2"/>'
    for x in (40, 100, 160):
        s += f'<path d="M{x-5} 94L{x-3} 60L{x+3} 60L{x+5} 94Z" fill="{COURO}" stroke="{T}" stroke-width="2"/>'
        s += f'<path d="M{x-1} 90v-24" stroke="{T}" stroke-width="1"/>'
    for cx, cy, r in ((22, 40, 26), (60, 30, 28), (100, 40, 30), (140, 28, 28), (180, 40, 26), (40, 62, 20), (122, 64, 22), (168, 64, 20), (82, 62, 20)):
        s += f'<ellipse cx="{cx}" cy="{cy}" rx="{r}" ry="{r*0.7:.1f}" fill="{MATA}" stroke="{T}" stroke-width="2.2"/>'
        s += f'<path d="M{cx-r*0.5:.1f} {cy-r*0.15:.1f}Q{cx:.1f} {cy-r*0.45:.1f} {cx+r*0.5:.1f} {cy-r*0.15:.1f}" stroke="{PAPEL}" stroke-width="1.2" fill="none"/>'
    s += goivas(rng, 20, 8, 192, 14, 74, L=(2, 4))
    return quadro('Ícone da mata fechada: copas entalhadas sobrepostas e troncos', s, ceu=False)

def mangue():
    rng = random.Random(19)
    s = f'<path d="M-4 70L206 70L206 110L-4 110Z" fill="{ANIL}" stroke="{T}" stroke-width="2"/>'
    for x, y in ((20, 80), (60, 92), (120, 84), (170, 96), (96, 100)):
        s += f'<path d="M{x} {y}h10M{x+4} {y+5}h8" stroke="{PAPEL}" stroke-width="1"/>'
    s += f'<path d="M-4 96Q40 88 80 98Q120 106 160 96Q186 90 206 96L206 110L-4 110Z" fill="{LAMA}" stroke="{T}" stroke-width="2"/>'
    for cx in (50, 140):
        s += f'<path d="M{cx-6} 66L{cx-4} 20L{cx+4} 20L{cx+6} 66Z" fill="{COURO}" stroke="{T}" stroke-width="2"/>'
        for k in range(-3, 4):
            if k == 0: continue
            x1 = cx + k * 13
            d = f'M{cx + k*1.5} 62Q{cx + k*7} {44 + abs(k)*2} {x1} 98'
            s += f'<path d="{d}" stroke="{T}" stroke-width="4" fill="none"/><path d="{d}" stroke="{COURO}" stroke-width="2" fill="none"/>'
        s += f'<ellipse cx="{cx}" cy="18" rx="30" ry="12" fill="{MATA}" stroke="{T}" stroke-width="2.2"/>'
        s += f'<path d="M{cx-16} 16q8 -6 16 -2q8 -4 16 2" stroke="{PAPEL}" stroke-width="1.1" fill="none"/>'
    return quadro('Ícone do mangue: raízes de mangue em arco sobre a lama e a água parada', s)

def casario():
    rng = random.Random(23)
    s = f'<path d="M-4 86L206 86L206 110L-4 110Z" fill="{ANIL}" stroke="{T}" stroke-width="2"/>'
    for x in range(6, 196, 24):
        s += f'<path d="M{x} 96h10M{x+8} 102h9" stroke="{PAPEL}" stroke-width="1"/>'
    cores = [CCLARO, TERRA, PAPEL, COURO, OCRE, CCLARO, TERRA, SOMBRA]
    x = 4
    for i, c in enumerate(cores):
        w = 22 + (i * 5) % 6
        top = 24 + (i * 11) % 18
        # frontão escalonado
        st = w / 6
        d = (f'M{x} 86V{top+16}h{st:.1f}v-4h{st:.1f}v-4h{st:.1f}v-6h{st:.1f}v6h{st:.1f}v4h{st:.1f}v4V86Z')
        s += f'<path d="{d}" fill="{c}" stroke="{T}" stroke-width="2"/>'
        for wy in (top + 22, top + 36):
            if wy < 80:
                s += f'<rect x="{x+w*0.22:.1f}" y="{wy}" width="{w*0.2:.1f}" height="7" fill="{T}"/><rect x="{x+w*0.58:.1f}" y="{wy}" width="{w*0.2:.1f}" height="7" fill="{T}"/>'
        s += f'<rect x="{x+w*0.38:.1f}" y="76" width="{w*0.24:.1f}" height="10" fill="{T}"/>'
        x += w + 1
    return quadro('Ícone da chegada a Recife: casario de frontões escalonados à beira d\'água', s)

# ---------------------------------------------------------------- pausa: tambor
def tambor():
    rng = random.Random(29)
    s = f'<path d="M-4 92L206 92L206 110L-4 110Z" fill="{SOMBRA}" stroke="{T}" stroke-width="2"/>'
    cx, top, bot, rx = 100, 34, 90, 40
    s += f'<path d="M{cx-rx} {top}V{bot}A{rx} 9 0 0 0 {cx+rx} {bot}V{top}Z" fill="{COURO}" stroke="{T}" stroke-width="2.6"/>'
    # aros em urucum (destaque) e cordas em zigue-zague
    for y in (top + 4, bot - 4):
        s += f'<path d="M{cx-rx} {y}A{rx} 9 0 0 0 {cx+rx} {y}" stroke="{T}" stroke-width="6" fill="none"/><path d="M{cx-rx} {y}A{rx} 9 0 0 0 {cx+rx} {y}" stroke="{URU}" stroke-width="3.6" fill="none"/>'
    pts = []
    for k in range(9):
        a = math.pi * (k / 8)
        xx = cx - rx * math.cos(a)
        pts.append((xx, (top + 12 if k % 2 == 0 else bot - 10) + 9 * math.sin(a) * 0.9))
    d = 'M' + ' L'.join(f'{a:.1f} {b:.1f}' for a, b in pts)
    s += f'<path d="{d}" stroke="{T}" stroke-width="3" fill="none"/><path d="{d}" stroke="{PAPEL}" stroke-width="1.3" fill="none"/>'
    s += f'<ellipse cx="{cx}" cy="{top}" rx="{rx}" ry="9" fill="{SOMBRA}" stroke="{T}" stroke-width="2.6"/>'
    s += goivas(rng, 8, cx - 30, cx + 30, top - 5, top + 4, cor=COURO, L=(4, 8), larg=0.9, ang=(-0.1, 0.1))
    # baquetas cruzadas sobre o couro
    for a, b in (((60, 14), (112, 34)), ((142, 14), (90, 34))):
        s += f'<path d="M{a[0]} {a[1]}L{b[0]} {b[1]}" stroke="{T}" stroke-width="4.6"/><path d="M{a[0]} {a[1]}L{b[0]} {b[1]}" stroke="{CCLARO}" stroke-width="2.4"/>'
        s += f'<circle cx="{b[0]}" cy="{b[1]}" r="3.4" fill="{CCLARO}" stroke="{T}" stroke-width="1.4"/>'
    return quadro('Xilogravura da pausa: uma caixa de guerra (tambor) com cordas em zigue-zague e baquetas cruzadas', s)

# ---------------------------------------------------------------- memória apagada
def pagina_apagada():
    rng = random.Random(31)
    s = f'<rect x="5" y="5" width="190" height="100" fill="{SOMBRA}"/>'
    s += f'<path d="M40 12L160 10L162 100L38 102Z" fill="{PAPEL}" stroke="{T}" stroke-width="1.6" stroke-dasharray="14 5 3 6"/>'
    # uma xilogravura pequena no alto, quase sumida
    s += f'<rect x="62" y="18" width="76" height="30" fill="none" stroke="{T}" stroke-width="1.4" stroke-dasharray="6 7" opacity=".55"/>'
    s += f'<path d="M66 44Q84 28 100 36Q116 24 134 44" stroke="{T}" stroke-width="1.6" fill="none" stroke-dasharray="5 6" opacity=".45"/>'
    # linhas de texto que vão sumindo de cima para baixo
    for k, y in enumerate(range(56, 98, 6)):
        alfa = max(0.08, 0.75 - k * 0.1)
        x = 50
        while x < 150:
            w = rng.uniform(4, 16)
            if rng.random() > 0.25 + k * 0.08:
                s += f'<path d="M{x:.1f} {y}h{w:.1f}" stroke="{T}" stroke-width="1.6" opacity="{alfa:.2f}"/>'
            x += w + rng.uniform(2, 5)
    return quadro('Xilogravura da derrota por memória apagada: uma página com a tinta sumindo', s, ceu=False)

# ---------------------------------------------------------------- fundo para as montagens
def fundo():
    rng = random.Random(37)
    s = f'<path d="M-4 70Q30 44 62 36Q96 50 120 64Q150 40 180 34Q196 40 206 48L206 110L-4 110Z" fill="{MATA}" stroke="{T}" stroke-width="2.2"/>'
    s += goivas(rng, 24, 8, 192, 44, 70)
    s += f'<path d="M-4 66Q60 58 100 62Q150 66 206 58L206 110L-4 110Z" fill="{TERRA}" stroke="{T}" stroke-width="2"/>'
    s += goivas(rng, 26, 8, 192, 70, 104, cor=T, L=(2, 5), larg=0.9, ang=(-0.2, 0.2))
    return quadro('Fundo das xilogravuras montadas com sprites: morros em hachura e o chão de terra vermelha', s)

for nome, fn in (('xilo-emboscada', emboscada), ('xilo-morro', morro), ('xilo-cana', cana), ('xilo-copa', copa),
                 ('xilo-mangue', mangue), ('xilo-casario', casario), ('xilo-tambor', tambor),
                 ('xilo-pagina-apagada', pagina_apagada), ('xilo-fundo', fundo)):
    salvar(nome, fn())
    print(nome)
