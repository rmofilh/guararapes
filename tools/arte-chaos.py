# Uso: python3 tools/arte-chaos.py assets/sprites
# Gera as amostras de chão de cada trecho (ladrilhos de 128×128 que se repetem sem emenda) em
# xilogravura: cor chapada, riscos de goiva e hachuras em tinta. Só cores da paleta.
import os, random, sys

OUT = sys.argv[1]
T, PAPEL, SOMBRA = '#1E1A16', '#EFE3C8', '#E6D8B8'
TERRA, MATA, LAMA, OCRE, ANIL, COURO, URU = '#A4532F', '#2F5D3A', '#5E4A36', '#D9A441', '#2C5A73', '#8B5A2B', '#B8321F'
S = 128

def wrap(x, y, frag):
    """Repete o elemento do outro lado das bordas, para o ladrilho emendar."""
    out = []
    for dx in (-S, 0, S):
        for dy in (-S, 0, S):
            X, Y = x + dx, y + dy
            if -36 < X < S + 36 and -36 < Y < S + 36:   # só as cópias que tocam o ladrilho
                out.append(f'<g transform="translate({X:.1f} {Y:.1f})">{frag}</g>')
    return ''.join(out)

def goivas(rng, n, cor, comp=(3, 7), larg=0.9):
    s = ''
    for _ in range(n):
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        L, a = rng.uniform(*comp), rng.uniform(-0.5, 0.5)
        s += wrap(x, y, f'<path d="M0 0l{L:.1f} {a*L:.1f}" stroke="{cor}" stroke-width="{larg}" stroke-linecap="round"/>')
    return s

def svg(nome, corpo, base):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {S} {S}" width="{S}" height="{S}">
<!-- Amostra de chão: {nome}. Ladrilho que se repete. -->
<rect width="{S}" height="{S}" fill="{base}"/>
{corpo}
</svg>
'''

def boqueirao():
    rng = random.Random(11)
    s = goivas(rng, 46, T, (3, 8), 0.9)
    s += goivas(rng, 22, SOMBRA, (2, 5), 0.6)
    for _ in range(9):  # tufos de capim seco
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        tufo = ''.join(f'<path d="M0 0L{dx:.1f} -{h:.1f}" stroke="{T}" stroke-width="2.2" stroke-linecap="round"/><path d="M0 0L{dx:.1f} -{h:.1f}" stroke="{OCRE}" stroke-width="1" stroke-linecap="round"/>'
                       for dx, h in [(-4, 6), (-1.5, 8), (1.5, 7.5), (4, 5.5)])
        s += wrap(x, y, tufo)
    for _ in range(4):  # pedras
        x, y, r = rng.uniform(0, S), rng.uniform(0, S), rng.uniform(4, 7)
        pedra = (f'<path d="M{-r:.1f} 0Q{-r:.1f} {-r*.8:.1f} 0 {-r*.8:.1f}Q{r:.1f} {-r*.9:.1f} {r:.1f} 0Q{r*.6:.1f} {r*.6:.1f} 0 {r*.6:.1f}Q{-r*.9:.1f} {r*.5:.1f} {-r:.1f} 0Z" fill="{SOMBRA}" stroke="{T}" stroke-width="1.6"/>'
                 f'<path d="M{-r*.2:.1f} {r*.3:.1f}l{r*.6:.1f} -{r*.3:.1f}M{-r*.4:.1f} {r*.05:.1f}l{r*.5:.1f} -{r*.25:.1f}" stroke="{T}" stroke-width=".7"/>')
        s += wrap(x, y, pedra)
    return svg('Boqueirão (terra vermelha, capim seco, pedras)', s, TERRA)

def campo():
    rng = random.Random(23)
    s = goivas(rng, 30, T, (3, 7), 0.8)
    for k in range(2):  # duas fileiras de cana por ladrilho, na direção da marcha
        x0 = k * 64 + 22
        s += f'<rect x="{x0}" y="0" width="16" height="{S}" fill="{MATA}"/>'
        s += f'<path d="M{x0} 0V{S}M{x0+16} 0V{S}" stroke="{T}" stroke-width="1.4"/>'
        for j in range(8):  # folhas em V, entalhadas
            y = j * 16 + (k % 2) * 8
            s += f'<path d="M{x0+8} {y+12}L{x0-3} {y+2}M{x0+8} {y+12}L{x0+19} {y+2}" stroke="{T}" stroke-width="2.2" stroke-linecap="round"/>'
            s += f'<path d="M{x0+8} {y+12}L{x0-3} {y+2}M{x0+8} {y+12}L{x0+19} {y+2}" stroke="{MATA}" stroke-width=".9" stroke-linecap="round"/>'
            s += f'<path d="M{x0+8} {y+11}V{y+3}" stroke="{OCRE}" stroke-width=".7"/>'
    return svg('Campo aberto (canavial em fileiras, trilhas de terra)', s, TERRA)

def mata():
    rng = random.Random(37)
    s = ''
    for _ in range(7):  # manchas de terra úmida
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        s += wrap(x, y, f'<ellipse rx="{rng.uniform(8,14):.1f}" ry="{rng.uniform(4,7):.1f}" fill="{LAMA}"/>')
    for _ in range(26):  # folhas caídas entalhadas
        x, y, r, a = rng.uniform(0, S), rng.uniform(0, S), rng.uniform(3.5, 6), rng.uniform(0, 180)
        folha = (f'<g transform="rotate({a:.0f})"><path d="M{-r:.1f} 0Q0 {-r*.7:.1f} {r:.1f} 0Q0 {r*.7:.1f} {-r:.1f} 0Z" fill="{T}"/>'
                 f'<path d="M{-r*.7:.1f} 0H{r*.7:.1f}" stroke="{MATA}" stroke-width=".7"/></g>')
        s += wrap(x, y, folha)
    for _ in range(3):  # raízes
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        s += wrap(x, y, f'<path d="M0 0Q8 -6 18 -2Q26 1 32 -4" stroke="{T}" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M0 0Q8 -6 18 -2Q26 1 32 -4" stroke="{COURO}" stroke-width="1.4" fill="none" stroke-linecap="round"/>')
    s += goivas(rng, 20, SOMBRA, (2, 4), 0.5)
    return svg('Mata fechada (chão de folhas, raízes)', s, MATA)

def mangue():
    rng = random.Random(41)
    s = ''
    for _ in range(3):  # poças
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        rx, ry = rng.uniform(12, 18), rng.uniform(6, 9)
        s += wrap(x, y, f'<ellipse rx="{rx:.1f}" ry="{ry:.1f}" fill="{ANIL}" stroke="{T}" stroke-width="1.6"/>'
                        f'<path d="M{-rx*.5:.1f} {-ry*.2:.1f}h{rx*.5:.1f}M{-rx*.1:.1f} {ry*.3:.1f}h{rx*.6:.1f}" stroke="{PAPEL}" stroke-width=".8" stroke-linecap="round"/>')
    for _ in range(5):  # raízes de mangue em arco
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        arcos = ''.join(f'<path d="M{dx} 0Q{dx+5} -{h} {dx+10} 0" stroke="{T}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M{dx} 0Q{dx+5} -{h} {dx+10} 0" stroke="{COURO}" stroke-width="1.3" fill="none" stroke-linecap="round"/>'
                        for dx, h in [(0, 11), (6, 14), (12, 10)])
        s += wrap(x, y, arcos)
    s += goivas(rng, 34, T, (3, 7), 0.9)
    return svg('Mangue (lama, poças, raízes em arco)', s, LAMA)

def recife():
    rng = random.Random(53)
    s = ''
    for r in range(6):  # calçamento de pedras irregulares, baixo contraste
        for c in range(5):
            x = c * 25.6 + (r % 2) * 12.8 + rng.uniform(-1, 1)
            y = r * 21.33 + rng.uniform(-.8, .8)
            w, h = rng.uniform(21, 23.5), rng.uniform(17, 19)
            s += wrap(x, y, f'<rect x="1.2" y="1.2" width="{w:.1f}" height="{h:.1f}" rx="5" fill="#C9A46A" stroke="{T}" stroke-width="1"/>'
                            f'<path d="M{w*.5:.1f} {h*.75:.1f}l{w*.3:.1f} -{h*.12:.1f}" stroke="{T}" stroke-width=".6"/>')
    return svg('Chegada a Recife (calçamento de pedra)', s, COURO)

for fn, f in [('chao-boqueirao.svg', boqueirao), ('chao-campo.svg', campo), ('chao-mata.svg', mata),
              ('chao-mangue.svg', mangue), ('chao-recife.svg', recife)]:
    open(os.path.join(OUT, fn), 'w').write(f())
