# Gera as espirais de xilogravura dos efeitos (fumaça do tiro e poeira do golpe).
# Uso: python3 tools/arte-efeitos.py assets/sprites
# Nuvens de círculos sobrepostos em papel, contorno em tinta e uma espiral entalhada em cada bolha.
import math, sys, os

TINTA, PAPEL, SOMBRA, TERRA = '#1E1A16', '#EFE3C8', '#E6D8B8', '#A4532F'

def espiral(cx, cy, r, voltas=1.6, sentido=1, n=40):
    pts = []
    for i in range(n + 1):
        f = i / n
        a = sentido * (f * voltas * 2 * math.pi) + 0.6
        rr = r * (0.12 + 0.88 * f)
        pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr))
    return 'M' + ' L'.join(f'{x:.2f} {y:.2f}' for x, y in pts)

def nuvem(nome, bolhas, cor, cor_espiral, comentario, vb='0 0 40 32'):
    fundo = ''.join(f'<circle cx="{x}" cy="{y}" r="{r + 0.9:g}" fill="{TINTA}"/>' for x, y, r in bolhas)
    cheio = ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{cor}"/>' for x, y, r in bolhas)
    esp = ''.join(f'<path d="{espiral(x, y, r * 0.72, 1.5, 1 if i % 2 else -1)}"/>' for i, (x, y, r) in enumerate(bolhas))
    w, h = map(float, vb.split()[2:])
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{w*5:g}" height="{h*5:g}">
<!-- {comentario} -->
<g>{fundo}{cheio}</g>
<g fill="none" stroke="{cor_espiral}" stroke-width=".9" stroke-linecap="round">{esp}</g>
</svg>
'''

out = sys.argv[1] if len(sys.argv) > 1 else 'assets/sprites'
FUMACA = [(13, 18, 7.4), (24, 14, 8.6), (31, 20, 6.2), (19, 24, 6), (8, 23, 4.4)]
POEIRA = [(12, 20, 6.2), (21, 15, 7), (29, 21, 5.6), (20, 24, 5)]
open(os.path.join(out, 'fumaca.svg'), 'w').write(nuvem('fumaca', FUMACA, PAPEL, TINTA,
    'Fumaça de pólvora em espirais de xilogravura (tiro do canhão e golpes de Erro). Gerado por tools/arte-efeitos.py.'))
open(os.path.join(out, 'poeira.svg'), 'w').write(nuvem('poeira', POEIRA, SOMBRA, TERRA,
    'Poeira levantada no golpe, em espirais de xilogravura. Gerado por tools/arte-efeitos.py.'))
print('ok')
