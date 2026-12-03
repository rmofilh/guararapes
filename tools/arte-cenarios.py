# Uso: python3 tools/arte-cenarios.py assets/sprites
# Gera os cenários de cada trecho (skill arte-guararapes, seção 9) e as peças dos eventos, em
# xilogravura: cor chapada, traço de tinta entalhado, goivas e hachuras. Só cores da paleta.
#
# Faixas de cenário (cenario-*.svg): 460 × 690, vistas de cima, que se repetem na VERTICAL sem
# emenda (rolagem contínua). A faixa central (de 24% a 76% da largura) fica calma, por baixo das
# pistas das ameaças e da tropa; os elementos grandes (encostas, troncos, casario) só nas bordas.
import math, os, random, sys

OUT = sys.argv[1]
T, PAPEL, SOMBRA = '#1E1A16', '#EFE3C8', '#E6D8B8'
URU, OCRE, ANIL, MATA, COURO = '#B8321F', '#D9A441', '#2C5A73', '#2F5D3A', '#8B5A2B'
TERRA, LAMA, LARANJA, CCLARO, ACO = '#A4532F', '#5E4A36', '#E07A1F', '#C9A46A', '#A3A39C'

W, H = 460, 690          # faixa de cenário
BORDA = 0.24 * W         # largura máxima dos elementos de borda (as pistas começam depois de 27,5%)

def vwrap(y, frag, alto=60, h=H):
    """Repete o elemento acima/abaixo para a faixa emendar na vertical."""
    out = []
    for dy in (-h, 0, h):
        Y = y + dy
        if -alto < Y < h + alto:
            out.append(f'<g transform="translate(0 {Y:.1f})">{frag}</g>')
    return ''.join(out)

def em(x, y, frag, alto=60, h=H):
    return vwrap(y, f'<g transform="translate({x:.1f} 0)">{frag}</g>', alto, h)

def svg(nome, corpo, w=W, h=H, fundo=None):
    base = f'<rect width="{w}" height="{h}" fill="{fundo}"/>' if fundo else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">\n'
            f'<!-- {nome} -->\n{base}\n{corpo}\n</svg>\n')

def goivas(rng, n, cor, comp=(3, 7), larg=0.9, x0=0, x1=W, ang=0.5):
    s = ''
    for _ in range(n):
        x, y = rng.uniform(x0, x1), rng.uniform(0, H)
        L, a = rng.uniform(*comp), rng.uniform(-ang, ang)
        s += em(x, y, f'<path d="M0 0l{L:.1f} {a*L:.1f}" stroke="{cor}" stroke-width="{larg}" stroke-linecap="round"/>', 12)
    return s

def lado(rng):
    """x sorteado numa das bordas (dentro da faixa de borda)."""
    return rng.uniform(4, BORDA - 10) if rng.random() < .5 else rng.uniform(W - BORDA + 10, W - 4)

def calmo(rng):
    return rng.uniform(BORDA + 4, W - BORDA - 4)

def pedra(r, cor=SOMBRA):
    return (f'<path d="M{-r:.1f} 0Q{-r:.1f} {-r*.8:.1f} 0 {-r*.8:.1f}Q{r:.1f} {-r*.9:.1f} {r:.1f} 0Q{r*.6:.1f} {r*.6:.1f} 0 {r*.6:.1f}Q{-r*.9:.1f} {r*.5:.1f} {-r:.1f} 0Z" fill="{cor}" stroke="{T}" stroke-width="1.6"/>'
            f'<path d="M{-r*.2:.1f} {r*.3:.1f}l{r*.6:.1f} -{r*.3:.1f}M{-r*.4:.1f} {r*.05:.1f}l{r*.5:.1f} -{r*.25:.1f}" stroke="{T}" stroke-width=".7"/>')

def tufo(cor=OCRE, e=1):
    return ''.join(f'<path d="M0 0L{dx*e:.1f} -{h*e:.1f}" stroke="{T}" stroke-width="2.2" stroke-linecap="round"/>'
                   f'<path d="M0 0L{dx*e:.1f} -{h*e:.1f}" stroke="{cor}" stroke-width="1" stroke-linecap="round"/>'
                   for dx, h in [(-4, 6), (-1.5, 8), (1.5, 7.5), (4, 5.5)])

def borda_ondulada(rng, lado_esq, base, amp, n=6, fase=0.0):
    """Curva da borda interna de uma encosta: x(y) periódico em H (emenda na vertical)."""
    pts = []
    ks = [(rng.uniform(.4, 1), rng.uniform(0, 6.28)) for _ in range(3)]
    for i in range(0, 70):
        y = i * H / 69
        u = 2 * math.pi * y / H
        d = base + amp * (0.55 * math.sin(u + fase) + 0.3 * ks[0][0] * math.sin(2 * u + ks[0][1]) + 0.15 * ks[1][0] * math.sin(3 * u + ks[1][1]))
        d = max(14, min(BORDA, d))
        pts.append((d if lado_esq else W - d, y))
    return pts

# ---------------------------------------------------------------- Boqueirão
def boqueirao():
    rng = random.Random(11)
    s = goivas(rng, 70, T, (3, 8), 0.9, BORDA, W - BORDA)          # centro: textura rala
    s += goivas(rng, 30, SOMBRA, (2, 5), 0.6, BORDA, W - BORDA)
    for _ in range(9): s += em(calmo(rng), rng.uniform(0, H), tufo(), 14)
    for _ in range(3): s += em(calmo(rng), rng.uniform(0, H), pedra(rng.uniform(3.5, 5)), 10)
    # encostas do morro nas duas bordas: chapadas em couro, hachuras de declive e curvas de nível
    for esq, fase in [(True, 0.0), (False, 2.1)]:
        pts = borda_ondulada(rng, esq, 0.62 * BORDA, 0.36 * BORDA, fase=fase)
        x_out = 0 if esq else W
        d = f'M{x_out} -2 ' + ' '.join(f'L{x:.1f} {y:.1f}' for x, y in pts) + f' L{x_out} {H+2}Z'
        s += f'<path d="{d}" fill="{COURO}"/>'
        # curvas de nível (paralelas à borda, mais para fora)
        for k, f in enumerate((0.72, 0.45, 0.22)):
            q = [((x if esq else x) * f if esq else W - (W - x) * f, y) for x, y in pts]
            s += '<path d="M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in q) + f'" stroke="{T}" stroke-width="{1.1 - k*0.2:.1f}" fill="none" stroke-dasharray="{7 + 3*k} {3 + k}"/>'
        # hachuras de declive: traços curtos descendo para o centro
        for i in range(0, 69, 2):
            x, y = pts[i]
            inner = x if esq else W - x
            for j in range(3):
                f = 0.25 + 0.22 * j + rng.uniform(-.05, .05)
                hx = inner * f if esq else W - inner * f
                dx = 9 if esq else -9
                s += f'<path d="M{hx:.1f} {y:.1f}l{dx:.1f} {rng.uniform(1, 4):.1f}" stroke="{T}" stroke-width="1.1" stroke-linecap="round"/>'
        s += '<path d="M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + f'" stroke="{T}" stroke-width="2.6" fill="none" stroke-linejoin="round"/>'
        for _ in range(7):   # pedras e capim nas encostas
            i = rng.randrange(69); x, y = pts[i]
            inner = x if esq else W - x
            px = rng.uniform(6, inner - 6); px = px if esq else W - px
            s += em(px, y, pedra(rng.uniform(4.5, 8), CCLARO) if rng.random() < .55 else tufo(OCRE, 1.3), 14)
    return svg('Cenário · Boqueirão dos Guararapes: terra vermelha, capim seco, pedras e as encostas do morro', s, fundo=TERRA)

# ---------------------------------------------------------------- Campo aberto
def touceira(rng, x0, larg):
    """Fileira de cana vista de cima: colmos retos e segmentados (nós em tinta) e folhas longas e
    finas que saem dos nós e caem em arco para os lados. Emenda na vertical (período H)."""
    s = ''
    colmos = [x0 + larg * f for f in (0.18, 0.5, 0.82)]
    for k, cx in enumerate(colmos):   # colmos: ocre com borda de tinta, nós a cada ~17 unidades
        cx += rng.uniform(-1.2, 1.2)
        s += f'<path d="M{cx:.1f} -4V{H+4}" stroke="{T}" stroke-width="4.4"/><path d="M{cx:.1f} -4V{H+4}" stroke="{OCRE}" stroke-width="2.4"/>'
        y = rng.uniform(0, 17)
        while y < H:
            s += vwrap(y, f'<path d="M{cx-2.4:.1f} 0H{cx+2.4:.1f}" stroke="{T}" stroke-width="1.2"/>', 4)
            y += rng.uniform(15, 19)
    # folhas: saem de um nó, sobem um pouco e caem para fora, longas e finas (verde-mata com tinta)
    n = int(H / 9)
    for k in range(n):
        y = k * H / n + rng.uniform(-3, 3)
        cx = colmos[rng.randrange(3)]
        lado = -1 if rng.random() < .5 else 1
        L = rng.uniform(16, 30)
        up = rng.uniform(3, 9)
        fx, fy = cx + lado * L, y + rng.uniform(2, 8)
        c1x, c1y = cx + lado * L * 0.45, y - up
        d = f'M{cx:.1f} {y:.1f}Q{c1x:.1f} {c1y:.1f} {fx:.1f} {fy:.1f}'
        folha = (f'<path d="{d}" stroke="{T}" stroke-width="2.6" fill="none" stroke-linecap="round"/>'
                 f'<path d="{d}" stroke="{MATA}" stroke-width="1.2" fill="none" stroke-linecap="round"/>')
        s += vwrap(0, folha, 40)
    return s

def campo():
    rng = random.Random(23)
    s = goivas(rng, 60, T, (3, 7), 0.8, BORDA, W - BORDA)
    # trilha de terra no centro: dois sulcos de roda
    for xs in (W / 2 - 26, W / 2 + 26):
        pts = ' L'.join(f'{xs + 3*math.sin(2*math.pi*y/H*2 + xs):.1f} {y:.1f}' for y in range(0, H + 1, 23))
        s += f'<path d="M{pts}" stroke="{SOMBRA}" stroke-width="3" fill="none" stroke-dasharray="14 5"/>'
        s += f'<path d="M{pts}" stroke="{T}" stroke-width=".8" fill="none" stroke-dasharray="9 10"/>'
    # fileiras de cana nas bordas, na direção da marcha (as folhas não passam da faixa de borda)
    for x0 in (12, 50):
        s += touceira(rng, x0, 18)
        s += touceira(rng, W - x0 - 18, 18)
    for _ in range(8): s += em(calmo(rng), rng.uniform(0, H), tufo(OCRE, .9), 14)
    return svg('Cenário · Campo aberto: canavial em fileiras (colmos segmentados e folhas longas) e trilha de terra', s, fundo=TERRA)

# ---------------------------------------------------------------- Mata fechada (chão sob as copas)
def mata():
    rng = random.Random(37)
    s = ''
    for _ in range(16):
        s += em(rng.uniform(0, W), rng.uniform(0, H), f'<ellipse rx="{rng.uniform(10,18):.1f}" ry="{rng.uniform(5,8):.1f}" fill="{LAMA}"/>', 12)
    for _ in range(70):   # folhas caídas, mais ralas no centro
        x = calmo(rng) if rng.random() < .4 else lado(rng)
        y, r, a = rng.uniform(0, H), rng.uniform(3.5, 6), rng.uniform(0, 180)
        s += em(x, y, f'<g transform="rotate({a:.0f})"><path d="M{-r:.1f} 0Q0 {-r*.7:.1f} {r:.1f} 0Q0 {r*.7:.1f} {-r:.1f} 0Z" fill="{T}"/>'
                      f'<path d="M{-r*.7:.1f} 0H{r*.7:.1f}" stroke="{MATA}" stroke-width=".7"/></g>', 10)
    s += goivas(rng, 40, SOMBRA, (2, 4), 0.5)
    # troncos nas bordas, vistos de cima e um pouco de lado, com raízes e cipós
    for esq in (True, False):
        y = rng.uniform(0, H / 3)
        for _ in range(3):
            x = rng.uniform(26, BORDA - 26); x = x if esq else W - x
            r = rng.uniform(15, 22)
            tronco = (f'<path d="M{-r*1.6:.1f} {r*.3:.1f}Q{-r:.1f} {-r*.1:.1f} {-r*.8:.1f} {-r*.4:.1f}M{r*1.6:.1f} {r*.4:.1f}Q{r:.1f} 0 {r*.8:.1f} {-r*.4:.1f}M{-r*.2:.1f} {r*1.3:.1f}Q0 {r*.6:.1f} {r*.1:.1f} {r*.5:.1f}" stroke="{T}" stroke-width="4" fill="none" stroke-linecap="round"/>'
                      f'<path d="M{-r*1.6:.1f} {r*.3:.1f}Q{-r:.1f} {-r*.1:.1f} {-r*.8:.1f} {-r*.4:.1f}M{r*1.6:.1f} {r*.4:.1f}Q{r:.1f} 0 {r*.8:.1f} {-r*.4:.1f}M{-r*.2:.1f} {r*1.3:.1f}Q0 {r*.6:.1f} {r*.1:.1f} {r*.5:.1f}" stroke="{COURO}" stroke-width="1.8" fill="none" stroke-linecap="round"/>'
                      f'<ellipse rx="{r:.1f}" ry="{r*.8:.1f}" fill="{COURO}" stroke="{T}" stroke-width="2.4"/>'
                      + ''.join(f'<ellipse rx="{r*f:.1f}" ry="{r*.8*f:.1f}" fill="none" stroke="{T}" stroke-width=".9"/>' for f in (.68, .4))
                      + f'<path d="M{-r*.15:.1f} {-r*.1:.1f}l{r*.5:.1f} {-r*.2:.1f}" stroke="{SOMBRA}" stroke-width="1"/>')
            s += em(x, y, tronco, 50)
            y += rng.uniform(H / 3.6, H / 2.6)
        # cipós: curvas longas pela borda
        x = 10 if esq else W - 10
        for k in range(2):
            pts = []
            for i in range(0, 47):
                yy = i * H / 46
                xx = x + (1 if esq else -1) * (BORDA * 0.45 + BORDA * 0.35 * math.sin(2 * math.pi * yy / H * (1 + k) + k * 2 + (0 if esq else 1.3)))
                pts.append(f'{xx:.1f} {yy:.1f}')
            d = 'M' + ' L'.join(pts)
            s += f'<path d="{d}" stroke="{T}" stroke-width="3.6" fill="none"/><path d="{d}" stroke="{MATA}" stroke-width="1.4" fill="none"/>'
            for i in range(3, 46, 6):
                xx, yy = map(float, pts[i].split())
                s += f'<path d="M{xx:.1f} {yy:.1f}q6 -5 12 -1q-6 4 -12 1Z" fill="{MATA}" stroke="{T}" stroke-width="1"/>'
    return svg('Cenário · Mata fechada: chão de folhas, troncos e cipós nas bordas', s, fundo=MATA)

# ---------------------------------------------------------------- Mangue
def mangue():
    rng = random.Random(41)
    s = ''
    for _ in range(7):   # poças (ralas no centro)
        x = calmo(rng) if rng.random() < .3 else lado(rng)
        y, rx, ry = rng.uniform(0, H), rng.uniform(12, 20), rng.uniform(6, 10)
        s += em(x, y, f'<ellipse rx="{rx:.1f}" ry="{ry:.1f}" fill="{ANIL}" stroke="{T}" stroke-width="1.6"/>'
                      f'<path d="M{-rx*.5:.1f} {-ry*.2:.1f}h{rx*.5:.1f}M{-rx*.1:.1f} {ry*.3:.1f}h{rx*.6:.1f}" stroke="{PAPEL}" stroke-width=".8" stroke-linecap="round"/>', 14)
    s += goivas(rng, 70, T, (3, 7), 0.9, BORDA, W - BORDA)
    s += goivas(rng, 20, SOMBRA, (2, 5), 0.6, BORDA, W - BORDA)
    # raízes de mangue em arco, em touceiras nas bordas
    for esq in (True, False):
        for _ in range(9):
            x = rng.uniform(14, BORDA - 30); x = x if esq else W - x - 24
            y = rng.uniform(0, H)
            arcos = ''
            for dx, h in [(0, 12), (6, 16), (12, 11), (18, 14), (24, 9)]:
                h *= rng.uniform(.9, 1.4)
                arcos += (f'<path d="M{dx} 0Q{dx+5} -{h:.1f} {dx+10} 0" stroke="{T}" stroke-width="3.2" fill="none" stroke-linecap="round"/>'
                          f'<path d="M{dx} 0Q{dx+5} -{h:.1f} {dx+10} 0" stroke="{COURO}" stroke-width="1.4" fill="none" stroke-linecap="round"/>')
            s += em(x, y, arcos, 24)
        # água parada ao longo da borda
        x = 0 if esq else W
        pts = ' L'.join(f'{(x + (1 if esq else -1) * (16 + 9 * math.sin(2*math.pi*y/H*3 + (0 if esq else 2)))):.1f} {y:.1f}' for y in range(0, H + 1, 15))
        s += f'<path d="M{x} -2 L{pts} L{x} {H+2}Z" fill="{ANIL}" stroke="{T}" stroke-width="1.8"/>'
    return svg('Cenário · Mangue: lama, poças e raízes de mangue em arco', s, fundo=LAMA)

# ---------------------------------------------------------------- Chegada a Recife
def casa(w, h, cor, rng, esq):
    """Casa de frontão escalonado vista de cima e um pouco de frente (frontão virado para a rua)."""
    s = f'<rect x="0" y="0" width="{w:.1f}" height="{h:.1f}" fill="{cor}" stroke="{T}" stroke-width="2"/>'
    # telhado de duas águas: cumeeira e telhas em hachura
    s += f'<path d="M{w/2:.1f} 0V{h:.1f}" stroke="{T}" stroke-width="1.4"/>'
    for yy in range(4, int(h), 6):
        s += f'<path d="M2 {yy}H{w/2-2:.1f}M{w/2+2:.1f} {yy}H{w-2:.1f}" stroke="{T}" stroke-width=".6"/>'
    # frontão escalonado do lado da rua
    fx = w if esq else 0
    d = 1 if esq else -1
    steps = [(0, 0), (4, 0), (4, h * .2), (8, h * .2), (8, h * .4), (11, h * .4), (11, h * .6), (8, h * .6), (8, h * .8), (4, h * .8), (4, h), (0, h)]
    pts = ' L'.join(f'{fx + d*sx:.1f} {sy:.1f}' for sx, sy in steps)
    s += f'<path d="M{pts}Z" fill="{SOMBRA}" stroke="{T}" stroke-width="1.6"/>'
    s += f'<rect x="{fx + d*4 - (2 if esq else 0) - (0 if esq else 0):.1f}" y="{h*.44:.1f}" width="2.4" height="{h*.12:.1f}" fill="{T}"/>'
    return s

def recife():
    rng = random.Random(53)
    s = ''
    # rua calçada no centro: pedras pequenas de baixo contraste (couro claro sobre couro claro, junta em couro)
    s += f'<rect x="{BORDA:.1f}" y="-2" width="{W - 2*BORDA:.1f}" height="{H+4}" fill="{CCLARO}"/>'
    linhas = int(H / 11.5)
    for r in range(linhas):
        y = r * H / linhas
        for c in range(int((W - 2 * BORDA) / 14) + 1):
            x = BORDA + c * 14 + (r % 2) * 7 + rng.uniform(-.6, .6)
            if x > W - BORDA - 6: continue
            w, h = rng.uniform(11, 12.6), rng.uniform(8.6, 9.8)
            s += f'<rect x="{x+1:.1f}" y="{y+1:.1f}" width="{w:.1f}" height="{h:.1f}" rx="3" fill="none" stroke="{COURO}" stroke-width=".7" opacity=".55"/>'
    # canal atravessando a cidade: água só nas bordas; na rua, a ponte de tábuas, também calma
    cy = H * 0.62
    for x0, x1 in ((-2, BORDA), (W - BORDA, W + 2)):
        s += f'<rect x="{x0:.1f}" y="{cy-15:.1f}" width="{x1-x0:.1f}" height="30" fill="{ANIL}" stroke="{T}" stroke-width="2"/>'
        for x in range(int(x0) + 8, int(x1) - 8, 22):
            s += f'<path d="M{x} {cy-4:.1f}h9M{x+8} {cy+5:.1f}h8" stroke="{PAPEL}" stroke-width=".9" stroke-linecap="round"/>'
    s += f'<rect x="{BORDA:.1f}" y="{cy-17:.1f}" width="{W-2*BORDA:.1f}" height="34" fill="{CCLARO}"/>'
    for y in range(int(cy - 15), int(cy + 17), 6):
        s += f'<path d="M{BORDA:.1f} {y}H{W-BORDA:.1f}" stroke="{COURO}" stroke-width=".7" opacity=".55"/>'
    for x in (BORDA, W - BORDA):   # guarda-corpos da ponte, na beira da rua
        s += f'<path d="M{x:.1f} {cy-18:.1f}V{cy+18:.1f}" stroke="{T}" stroke-width="3"/><path d="M{x:.1f} {cy-18:.1f}V{cy+18:.1f}" stroke="{COURO}" stroke-width="1.4"/>'
    # casario nas duas bordas: fileiras de casas estreitas, de frontão para a rua
    for esq in (True, False):
        y = 0
        while y < H - 10:
            h = rng.uniform(30, 44)
            if cy - 22 < y + h and y < cy + 22:   # o canal corta a fileira
                y = cy + 24; continue
            w = rng.uniform(BORDA * 0.62, BORDA - 8)
            x = BORDA - w - 6 if esq else W - BORDA + 6
            cor = [SOMBRA, OCRE, CCLARO, TERRA, PAPEL][rng.randrange(5)]
            s += f'<g transform="translate({x:.1f} {y:.1f})">{casa(w, h, cor, rng, esq)}</g>'
            y += h + rng.uniform(1, 3)
        s += f'<rect x="{0 if esq else W - 10}" y="0" width="10" height="{H}" fill="{COURO}"/>'
    return svg('Cenário · Chegada a Recife: casario de frontões, rua calçada, canal e ponte', s, fundo=COURO)

# ---------------------------------------------------------------- Mar (depois do fim da rota)
def navio(e=1.0):
    s = (f'<path d="M{-20*e:.1f} 0Q{-18*e:.1f} {9*e:.1f} 0 {10*e:.1f}Q{18*e:.1f} {9*e:.1f} {22*e:.1f} {-1*e:.1f}Z" fill="{COURO}" stroke="{T}" stroke-width="2"/>'
         f'<path d="M{-16*e:.1f} {3*e:.1f}H{18*e:.1f}" stroke="{T}" stroke-width="1"/>')
    for mx, mh in [(-8, 22), (4, 28), (14, 18)]:
        s += f'<path d="M{mx*e:.1f} 0V{-mh*e:.1f}" stroke="{T}" stroke-width="1.6"/>'
        s += f'<path d="M{(mx-6)*e:.1f} {-mh*e*.85:.1f}Q{mx*e:.1f} {-mh*e*.6:.1f} {(mx+6)*e:.1f} {-mh*e*.85:.1f}V{-mh*e*.35:.1f}Q{mx*e:.1f} {-mh*e*.15:.1f} {(mx-6)*e:.1f} {-mh*e*.35:.1f}Z" fill="{SOMBRA}" stroke="{T}" stroke-width="1.2"/>'
    s += f'<path d="M{4*e:.1f} {-28*e:.1f}l{9*e:.1f} {2.5*e:.1f}l{-9*e:.1f} {2.5*e:.1f}Z" fill="{LARANJA}" stroke="{T}" stroke-width=".9"/>'
    return s

def mar():
    rng = random.Random(61)
    s = ''
    for y in range(8, H, 18):   # ondas em hachura
        for x0 in range(int(rng.uniform(-20, 0)), W, 46):
            s += vwrap(y, f'<path d="M{x0} 0q6 -4 12 0t12 0" stroke="{PAPEL}" stroke-width="1" fill="none" stroke-linecap="round"/>', 10)
    s += goivas(rng, 40, T, (4, 9), .8, ang=.15)
    for x, y, e in [(70, 160, 1.3), (330, 300, 1.1), (190, 520, 1.4), (400, 610, 0.9)]:
        s += em(x, y, navio(e), 50)
    return svg('Cenário · O mar diante de Recife, com navios (esquemáticos)', s, fundo=ANIL)

# ---------------------------------------------------------------- Copas da mata (cobrem o alto do campo)
def copas():
    rng = random.Random(71)
    CW, CH = W, 300
    s = ''
    for row in range(-1, 13):
        for k in range(-1, 9):
            x = k * 58 + (row % 2) * 29 + rng.uniform(-6, 6)
            y = row * 26 + rng.uniform(-4, 4)
            r = rng.uniform(30, 38)
            copa = (f'<ellipse rx="{r:.1f}" ry="{r*.52:.1f}" fill="{MATA}" stroke="{T}" stroke-width="2.2"/>'
                    f'<path d="M{-r*.55:.1f} {-r*.1:.1f}q{r*.3:.1f} {-r*.22:.1f} {r*.6:.1f} {-r*.12:.1f}" stroke="{SOMBRA}" stroke-width="1" fill="none" stroke-linecap="round"/>'
                    f'<path d="M{-r*.2:.1f} {r*.2:.1f}l{r*.3:.1f} {-r*.05:.1f}M{r*.1:.1f} {r*.32:.1f}l{r*.3:.1f} {-r*.06:.1f}" stroke="{T}" stroke-width="1.1"/>')
            s += vwrap(y, f'<g transform="translate({x:.1f} 0)">{copa}</g>', 30, CH)
    return svg('Copas da mata (ladrilho que se repete na vertical)', s, CW, CH, fundo=MATA)

# Linha de emenda: o ladrilho das copas termina reto em y = EMENDA desta faixa (cenario.js alinha).
# Sem nenhum retângulo chapado (era ele que cortava as copas numa linha reta): uma fileira de trás,
# com as copas atravessando a emenda e encostadas umas nas outras, esconde o corte do ladrilho; a
# fileira da frente faz o recorte de baixo. Tudo dentro da faixa (nada cortado nas bordas da imagem)
# e, abaixo da emenda, no máximo 19 unidades (a franja de 22·s do recorte, na escala mais justa).
EMENDA = 16

def copa_borda():
    rng = random.Random(73)
    CW, CH = W, 44
    s = ''
    def copa(x, y, rx, ry, brilho):
        out = f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="{MATA}" stroke="{T}" stroke-width="2"/>'
        if brilho:
            out += f'<path d="M{x-rx*.45:.1f} {y-ry*.25:.1f}q{rx*.3:.1f} {-ry*.35:.1f} {rx*.6:.1f} {-ry*.15:.1f}" stroke="{SOMBRA}" stroke-width=".9" fill="none" stroke-linecap="round"/>'
        return out
    for k in range(-1, 22):   # fileira de trás: atravessa a emenda (topo ≥ 2, base ≥ emenda + 5)
        x = k * 23 + rng.uniform(-3, 3)
        ry = rng.uniform(9.5, 11)
        s += copa(x, 13.5 + rng.uniform(-1, 1), rng.uniform(16, 19), ry, True)
    for k in range(-1, 18):   # fileira da frente: o recorte de baixo
        x = k * 27 + 13 + rng.uniform(-4, 4)
        s += copa(x, 25 + rng.uniform(-1.5, 1), rng.uniform(13, 16), rng.uniform(7, 8), k % 2 == 0)
    return svg('Franja das copas (fica sobre o recorte de baixo da folhagem)', s, CW, CH)

# ---------------------------------------------------------------- Peças dos eventos e do mangue
def caranguejo(quadro):
    p = 1 if quadro == 1 else -1
    s = ''
    for side in (-1, 1):   # patas: abrem e fecham entre os quadros
        for k, a in enumerate((-.5, 0, .5)):
            ang = a + side * p * 0.18
            x0, y0 = side * 6, k * 3 - 2
            x1, y1 = x0 + side * 7 * math.cos(ang), y0 + 7 * math.sin(ang) + 2
            s += f'<path d="M{x0:.1f} {y0:.1f}L{x1:.1f} {y1:.1f}L{x1+side*2:.1f} {y1+3:.1f}" stroke="{T}" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    for side in (-1, 1):   # pinças
        s += f'<path d="M{side*5} -5L{side*9} -10" stroke="{T}" stroke-width="2"/>'
        s += f'<path d="M{side*9:.1f} -10q{side*5} -4 {side*3} -8q{-side*3} 2 {-side*5} 1Z" fill="{URU}" stroke="{T}" stroke-width="1.2"/>'
    s += f'<ellipse cx="0" cy="0" rx="8" ry="6" fill="{COURO}" stroke="{T}" stroke-width="1.8"/>'
    s += f'<path d="M-4 -1q4 -3 8 0" stroke="{SOMBRA}" stroke-width=".9" fill="none"/>'
    s += f'<circle cx="-3" cy="-6" r="1.4" fill="{T}"/><circle cx="3" cy="-6" r="1.4" fill="{T}"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-18 -20 36 32" width="36" height="32">\n<!-- Caranguejo do mangue, quadro {quadro} -->\n{s}\n</svg>\n'

def sol():
    s = ''
    n = 14
    for i in range(n):   # raios triangulares de cordel, alternando comprimento e cor
        a = 2 * math.pi * i / n
        L = 46 if i % 2 == 0 else 36
        b = math.pi / n * 0.8
        p = [(math.cos(a - b) * 24, math.sin(a - b) * 24), (math.cos(a) * L, math.sin(a) * L), (math.cos(a + b) * 24, math.sin(a + b) * 24)]
        s += f'<path d="M{p[0][0]:.1f} {p[0][1]:.1f}L{p[1][0]:.1f} {p[1][1]:.1f}L{p[2][0]:.1f} {p[2][1]:.1f}Z" fill="{OCRE if i % 2 == 0 else URU}" stroke="{T}" stroke-width="2"/>'
    s += f'<circle r="27" fill="{OCRE}" stroke="{T}" stroke-width="2.6"/>'
    s += f'<circle r="19" fill="none" stroke="{URU}" stroke-width="3"/>'
    s += f'<circle r="19" fill="none" stroke="{T}" stroke-width=".9"/>'
    for i in range(10):   # goivas no disco
        a = 2 * math.pi * i / 10 + .3
        s += f'<path d="M{math.cos(a)*8:.1f} {math.sin(a)*8:.1f}L{math.cos(a)*14:.1f} {math.sin(a)*14:.1f}" stroke="{T}" stroke-width="1.2" stroke-linecap="round"/>'
    s += f'<circle r="4" fill="{PAPEL}" stroke="{T}" stroke-width="1.2"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100" width="100" height="100">\n<!-- Sol de cordel (evento Sol escaldante) -->\n{s}\n</svg>\n'

def fugitivo(quadro):
    # Holandês de perfil correndo para a direita (o desenho é espelhado para a esquerda), sem a arma.
    a = 1 if quadro == 1 else -1
    pele = '#E2B89A'
    s = ''
    # pernas: passada larga, alternando entre os quadros
    for k, (dx1, dx2) in enumerate([(7 * a, 11 * a), (-7 * a, -10 * a)]):
        cor = T if k == 0 else LAMA
        s += f'<path d="M15 34L{15+dx1:.1f} 43L{15+dx2:.1f} 52" stroke="{T}" stroke-width="5.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
        s += f'<path d="M15 34L{15+dx1:.1f} 43L{15+dx2:.1f} 52" stroke="{CCLARO if k == 0 else COURO}" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
        s += f'<path d="M{15+dx2-1:.1f} 52h5" stroke="{cor}" stroke-width="3.4" stroke-linecap="round"/>'
    # braço de trás
    s += f'<path d="M15 21L{15-7*a:.1f} 27L{15-9*a:.1f} 33" stroke="{T}" stroke-width="4.6" fill="none" stroke-linecap="round"/>'
    s += f'<path d="M15 21L{15-7*a:.1f} 27L{15-9*a:.1f} 33" stroke="{CCLARO}" stroke-width="2.6" fill="none" stroke-linecap="round"/>'
    # tronco inclinado para a frente, colete e faixa laranja
    s += f'<path d="M10 19Q16 16 21 19L20 36L11 36Z" fill="{CCLARO}" stroke="{T}" stroke-width="1.8"/>'
    s += f'<path d="M11 20L20 33" stroke="{T}" stroke-width="4.6"/><path d="M11 20L20 33" stroke="{LARANJA}" stroke-width="2.8"/>'
    # braço da frente
    s += f'<path d="M17 21L{17+7*a:.1f} 26L{17+11*a:.1f} 24" stroke="{T}" stroke-width="4.6" fill="none" stroke-linecap="round"/>'
    s += f'<path d="M17 21L{17+7*a:.1f} 26L{17+11*a:.1f} 24" stroke="{CCLARO}" stroke-width="2.6" fill="none" stroke-linecap="round"/>'
    # cabeça de perfil e morrião
    s += f'<circle cx="18" cy="13" r="4.6" fill="{pele}" stroke="{T}" stroke-width="1.4"/>'
    s += f'<path d="M11 11Q12 3 18 3Q24 3 25 9L27 10L10 11Z" fill="{ACO}" stroke="{T}" stroke-width="1.6"/>'
    s += f'<path d="M15 3.4Q18 0 21 3.4" stroke="{T}" stroke-width="1.8" fill="none"/>'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="2 -1 34 56" width="34" height="56">\n'
            f'<!-- Mercenário da WIC fugindo, de perfil, quadro {quadro} -->\n'
            f'<style>:root{{--pele:{pele}}}</style>\n{s.replace(pele, "var(--pele)")}\n</svg>\n')

def marca_schkoppe():
    s = f'<path d="M6 4V58" stroke="{T}" stroke-width="3.4" stroke-linecap="round"/><path d="M6 4V58" stroke="{COURO}" stroke-width="1.6"/>'
    s += f'<path d="M7 6Q20 4 34 9Q24 12 34 16Q20 21 7 19Z" fill="{LARANJA}" stroke="{T}" stroke-width="1.8" stroke-linejoin="round"/>'
    s += f'<path d="M10 10Q18 9 26 11M10 15Q17 15 25 14" stroke="{T}" stroke-width=".8" fill="none"/>'
    s += f'<circle cx="6" cy="3.5" r="2.4" fill="{ACO}" stroke="{T}" stroke-width="1.2"/>'
    s += f'<path d="M0 58Q6 55 12 58" stroke="{T}" stroke-width="2" fill="none"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 0 38 60" width="38" height="60">\n<!-- Marca da Ordem de Schkoppe: flâmula da WIC num mastro -->\n{s}\n</svg>\n'

for nome, conteudo in [
    ('cenario-boqueirao.svg', boqueirao()), ('cenario-campo.svg', campo()), ('cenario-mata.svg', mata()),
    ('cenario-mangue.svg', mangue()), ('cenario-recife.svg', recife()), ('cenario-mar.svg', mar()),
    ('copa.svg', copas()), ('copa-borda.svg', copa_borda()),
    ('caranguejo-1.svg', caranguejo(1)), ('caranguejo-2.svg', caranguejo(2)),
    ('sol.svg', sol()), ('fugitivo-1.svg', fugitivo(1)), ('fugitivo-2.svg', fugitivo(2)),
    ('marca-schkoppe.svg', marca_schkoppe())]:
    open(os.path.join(OUT, nome), 'w').write(conteudo)
print('ok')
