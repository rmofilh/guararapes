# Uso: python3 tools/arte-retratos.py assets/sprites
# Gera os 4 retratos com o mesmo molde de moldura e de rosto (mesmo tratamento para todos).
import sys, os
OUT = sys.argv[1]
T, PAPEL, SOMBRA = '#1E1A16', '#EFE3C8', '#E6D8B8'
URU, OCRE, ANIL, COURO, CCLARO, LARANJA, ACO = '#B8321F', '#D9A441', '#2C5A73', '#8B5A2B', '#C9A46A', '#E07A1F', '#A3A39C'

def fundo():
    return f'''<defs><pattern id="h" width="6" height="3.4" patternUnits="userSpaceOnUse"><path d="M0 1.7h6" stroke="{T}" stroke-width=".6"/></pattern></defs>
<rect x="7" y="7" width="106" height="126" fill="{SOMBRA}"/>
<rect x="7" y="7" width="106" height="126" fill="url(#h)"/>
<ellipse cx="60" cy="70" rx="44" ry="56" fill="{SOMBRA}"/>
<ellipse cx="60" cy="70" rx="44" ry="56" fill="none" stroke="{T}" stroke-width=".8" stroke-dasharray="1.6 2.4"/>'''

def moldura(filete=None):
    f = f'<rect x="9.4" y="9.4" width="101.2" height="121.2" fill="none" stroke="{filete}" stroke-width="1.4"/>' if filete else ''
    cantos = ''.join(f'<path d="M{x} {y-3}L{x+3} {y}L{x} {y+3}L{x-3} {y}Z" fill="{PAPEL}"/>' for x, y in [(4,4),(116,4),(4,136),(116,136)])
    return f'''<path d="M0 0H120V140H0ZM7 7V133H113V7Z" fill="{T}" fill-rule="evenodd"/>
<rect x="3.6" y="3.6" width="112.8" height="132.8" fill="none" stroke="{PAPEL}" stroke-width="1" stroke-dasharray="2.6 2.4"/>
<rect x="7" y="7" width="106" height="126" fill="none" stroke="{T}" stroke-width="1.2"/>{f}{cantos}'''

def pescoco():
    return f'''<path class="pele" d="M52.6 83L67.4 83L68.8 101L51.2 101Z" stroke="{T}" stroke-width="2"/>
<path d="M54 88l3.2 1.8M54 92l3.2 1.8M54 96l3.2 1.8" stroke="{T}" stroke-width=".8"/>'''

def rosto(bigode=False):
    b = f'<path d="M50.4 75.4Q54.4 71.8 60 74.2Q65.6 71.8 69.6 75.4Q65.6 77.4 60 76Q54.4 77.4 50.4 75.4Z" fill="{T}"/>' if bigode else ''
    return f'''<ellipse class="pele" cx="43.4" cy="64" rx="3.6" ry="6.2" stroke="{T}" stroke-width="1.6"/>
<ellipse class="pele" cx="76.6" cy="64" rx="3.6" ry="6.2" stroke="{T}" stroke-width="1.6"/>
<path class="pele" d="M43 58Q43 38 60 38Q77 38 77 58Q77 76 69 84.6Q64.4 89 60 89Q55.6 89 51 84.6Q43 76 43 58Z" stroke="{T}" stroke-width="2.2"/>
<path d="M48.4 56.4Q52.4 54 56.4 55.8M63.6 55.8Q67.6 54 71.6 56.4" stroke="{T}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
<path d="M48.8 61Q52.4 58.4 56 61Q52.4 63 48.8 61ZM64 61Q67.6 58.4 71.2 61Q67.6 63 64 61Z" fill="{PAPEL}" stroke="{T}" stroke-width="1.1"/>
<circle cx="52.5" cy="60.9" r="1.4" fill="{T}"/><circle cx="67.5" cy="60.9" r="1.4" fill="{T}"/>
<path d="M59.6 61L58 71Q60 73 62.6 71.4" stroke="{T}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
{b}<path d="M54.6 78.6Q60 80.8 65.4 78.6" stroke="{T}" stroke-width="1.5" fill="none" stroke-linecap="round"/>
<path d="M57.4 82.4Q60 83.4 62.6 82.4" stroke="{T}" stroke-width="1" fill="none" stroke-linecap="round"/>
<path d="M61.2 62.6L61.7 67.4" stroke="{PAPEL}" stroke-width=".9" fill="none" stroke-linecap="round"/>'''

def cabelo_curto():
    return f'''<path d="M43.4 49Q41.6 60 44.6 70L46.8 58Q46.2 53 47.4 48Z" fill="{T}"/>
<path d="M76.6 49Q78.4 60 75.4 70L73.2 58Q73.8 53 72.6 48Z" fill="{T}"/>'''

def svg(nome, pele, corpo, filete=None):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 140" width="240" height="280">
<!-- Retrato de {nome}, busto em xilogravura. Representação de época, não retrato fiel. -->
<style>:root{{--pele:{pele}}}.pele{{fill:var(--pele)}}.pele-t{{stroke:var(--pele)}}</style>
<g stroke-linejoin="round">
{fundo()}
{corpo}
{moldura(filete)}
</g>
</svg>
'''

# ---------- Vidal de Negreiros
vidal = f'''<path d="M24 136L33 30" stroke="{T}" stroke-width="4.4" stroke-linecap="round"/>
<path d="M24.6 128L32.8 33" stroke="{ACO}" stroke-width="1.6"/>
{pescoco()}
<path d="M10 136Q12 104 38 97L52 93Q60 101 68 93L82 97Q108 104 110 136Z" fill="{COURO}" stroke="{T}" stroke-width="2.2"/>
<path d="M88 106l12 6M88 112l14 7M90 118l13 7M20 116l8 -5M18 122l9 -5M30 104l-6 14M92 102l6 12" stroke="{T}" stroke-width=".9"/>
<path d="M30 102L88 136" stroke="{T}" stroke-width="5.4"/>
{''.join(f'<rect x="{x-2.6}" y="{y}" width="5.2" height="7" rx="1.2" fill="{OCRE}" stroke="{T}" stroke-width="1"/>' for x,y in [(40,108),(52,115),(64,122),(76,129)])}
<path d="M45 91L60 104L75 91L82 99Q60 115 38 99Z" fill="{SOMBRA}" stroke="{T}" stroke-width="1.6"/>
<path d="M48 98l2 4M56 103l1 4M64 103l-1 4M72 98l-2 4" stroke="{T}" stroke-width=".8"/>
{rosto()}
{cabelo_curto()}
<path d="M43.6 45L46.2 22Q60 17 73.8 22L76.4 45Z" fill="{T}"/>
<path d="M44.2 38L75.8 38L76.3 44L43.7 44Z" fill="{ANIL}" stroke="{T}" stroke-width="1"/>
<ellipse cx="60" cy="45.6" rx="38" ry="7.2" fill="{T}"/>
<path d="M24 47.6Q60 58 96 47.6M50 34l1 -9M68 34l-.8 -9M32 44.6l6 1M84 44.6l-6 1" stroke="{PAPEL}" stroke-width=".9" fill="none" stroke-linecap="round"/>
'''

# ---------- Henrique Dias
hd = f'''{pescoco()}
<path class="pele" d="M50 93L60 113L70 93Z" stroke="{T}" stroke-width="1.6"/>
<path d="M10 136Q12 106 38 98L50 93L60 113L70 93L82 98Q108 106 110 136Z" fill="{SOMBRA}" stroke="{T}" stroke-width="2.2"/>
<path d="M28 106l2 14M38 104l1 20M84 104l-1 20M92 108l-2 14M60 118v16M50 112l-3 6M70 112l3 6" stroke="{T}" stroke-width=".9" stroke-linecap="round"/>
<path d="M86 116l10 4M86 121l11 4.6M87 126l10 4" stroke="{T}" stroke-width=".7"/>
<path d="M97.6 132L99.6 118" stroke="{T}" stroke-width="5" stroke-linecap="round"/>
<path d="M97 120L88.4 52Q88 46.6 92.4 49L103 119Z" fill="{ACO}" stroke="{T}" stroke-width="1.6"/>
<path d="M95.2 112L90.8 58" stroke="{PAPEL}" stroke-width=".9"/>
<path d="M94 119.4L104.6 118" stroke="{T}" stroke-width="3" stroke-linecap="round"/>
{rosto()}
{cabelo_curto()}
<path d="M45.4 46Q43 14 60 12Q77 14 74.6 46Z" fill="{T}"/>
<path d="M44.4 37L75.6 37L75.1 45L44.9 45Z" fill="{OCRE}" stroke="{T}" stroke-width="1"/>
<ellipse cx="60" cy="46.4" rx="28" ry="6" fill="{T}"/>
<path d="M34 48.4Q60 56 86 48.4M52 32l.6 -12M67 32l-.4 -10" stroke="{PAPEL}" stroke-width=".9" fill="none" stroke-linecap="round"/>
'''

# ---------- Camarão
penas = ''
for i, (x, c) in enumerate([(48,URU),(54,OCRE),(60,URU),(66,OCRE),(72,URU)]):
    y0 = 43.0 - (2 - abs(i - 2)) * 1.2
    tilt = (x - 60) * 0.2
    penas += f'<path d="M{x} {y0+2}Q{x-3.4+tilt} {y0-5} {x+tilt*1.3} {y0-11}Q{x+3.4+tilt} {y0-5} {x} {y0+2}Z" fill="{c}" stroke="{T}" stroke-width=".8"/><path d="M{x} {y0}L{x+tilt*1.2} {y0-9}" stroke="{T}" stroke-width=".5"/>'
camarao = f'''<path d="M26 38Q8 86 22 136" stroke="{T}" stroke-width="4.4" fill="none" stroke-linecap="round"/>
<path d="M26 38Q8 86 22 136" stroke="{COURO}" stroke-width="2" fill="none" stroke-linecap="round"/>
<path d="M26 38L22 136" stroke="{T}" stroke-width=".8"/>
{pescoco()}
<path class="pele" d="M10 136Q12 106 38 98L52 93Q60 98 68 93L82 98Q108 106 110 136Z" stroke="{T}" stroke-width="2.2"/>
<g stroke="{T}" fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="M44 112L50 107L56 112L62 107L68 112L74 107L78 110" stroke-width="1.5"/>
<path d="M46 119Q60 115 76 119" stroke-width="1.3"/>
<path d="M24 110l1.6 12M29 106l1.6 14M91 106l-1.6 14M96 110l-1.6 12" stroke-width="1.3"/>
<path d="M52 125l3 3l3 -3M62 125l3 3l3 -3" stroke-width="1.2"/>
</g>
<g fill="{T}">{''.join(f'<circle cx="{x}" cy="{y}" r="1.1"/>' for x,y in [(36,114),(38,120),(84,114),(82,120),(60,131)])}</g>
{rosto()}
<path d="M41.6 66Q38.6 34 60 33Q81.4 34 78.4 66L76.4 66Q76.6 55 73.6 51.4L46.4 51.4Q43.4 55 43.6 66Z" fill="{T}"/>
<path d="M50 49l.4 -5M56 49v-6M62 49v-6M68 49l-.4 -5" stroke="{PAPEL}" stroke-width=".8" stroke-linecap="round"/>
{penas}
<path d="M42 44.6Q60 37.6 78 44.6L78 49.6Q60 42.6 42 49.6Z" fill="{URU}" stroke="{T}" stroke-width="1.2"/>
<path d="M48 45.4l.6 2M54 43.8l.4 2M60 43.2v2M66 43.8l-.4 2M72 45.4l-.6 2" stroke="{T}" stroke-width=".8"/>
'''

# ---------- Sigismund von Schkoppe
schkoppe = f'''{pescoco()}
<path d="M10 136Q12 104 38 97L52 93L60 99L68 93L82 97Q108 104 110 136Z" fill="{CCLARO}" stroke="{T}" stroke-width="2.2"/>
<path d="M60 112v24M22 116l8 -5M20 122l9 -5M92 106l-4 14M98 110l-4 14" stroke="{T}" stroke-width=".9"/>
<path d="M26 104L94 136" stroke="{T}" stroke-width="10" stroke-linecap="round"/>
<path d="M26 104L94 136" stroke="{LARANJA}" stroke-width="7"/>
<path d="M34 107l4 4M46 113l4 4M58 119l4 4M70 125l4 4" stroke="{T}" stroke-width=".8"/>
<path d="M38 95Q60 106 82 95L92 104Q88 113 79 112Q74 117 68 113.4Q64 118.4 60 114.4Q56 118.4 52 113.4Q46 117 41 112Q32 113 28 104Z" fill="{PAPEL}" stroke="{T}" stroke-width="1.6"/>
<g fill="none" stroke="{T}" stroke-width=".7">
{''.join(f'<circle cx="{x}" cy="{y}" r="1.4"/>' for x,y in [(36,105),(44,109),(52,110.6),(60,111.2),(68,110.6),(76,109),(84,105)])}
<path d="M40 101Q60 110 80 101" stroke-dasharray="1.2 1.6"/>
</g>
{rosto(bigode=True)}
{cabelo_curto()}
<path d="M42.4 43L45.2 20Q60 15 74.8 20L77.6 41Z" fill="{T}"/>
<path d="M17 50Q28 33 60 34Q92 34 103 42Q92 52 60 50Q34 52 17 50Z" fill="{T}"/>
<path d="M22 49Q40 45 60 46.6M66 46.6Q86 46 98 43M52 30l1 -8M68 30l-.6 -8" stroke="{PAPEL}" stroke-width=".9" fill="none" stroke-linecap="round"/>
<path d="M46 30Q30 14 12 30Q20 26 26 29Q16 34 15 44Q26 32 34 33Q28 38 28 45Q38 34 48 35Z" fill="{PAPEL}" stroke="{T}" stroke-width="1.4"/>
<path d="M44 31Q30 22 18 30M40 33Q28 30 20 38" stroke="{T}" stroke-width=".7" fill="none"/>
'''

for fn, nome, pele, corpo, fil in [
    ('retrato-vidal.svg', 'André Vidal de Negreiros', '#C89B7B', vidal, None),
    ('retrato-henrique-dias.svg', 'Henrique Dias', '#4A2E22', hd, None),
    ('retrato-camarao.svg', 'Antônio Filipe Camarão', '#8A5A3C', camarao, None),
    ('retrato-schkoppe.svg', 'Sigismund von Schkoppe', '#F0C8A8', schkoppe, LARANJA)]:
    open(os.path.join(OUT, fn), 'w').write(svg(nome, pele, corpo, fil))
