# Formações táticas: métricas (grade 10×10)

Mesmas medidas da Fase 1. ✔ = não pior que hoje (até +2 pontos, dentro do ruído das amostras); ✘ = pior.

| Combinação | % de +1 (A/S/D) | m (A·S / A·D / S·D) | Ponto fixo | Recuperação após "Bom" | Recuperação 20 aleatórios | Ordem ≤ 2 varreduras | Falsa memória após "Erro" | Falsa memória de estado aleatório |
|---|---|---|---|---|---|---|---|---|
| atuais (anel / faixa horizontal / faixa vertical) | 48% / 50% / 50% | +0,00 / +0,00 / +0,00 | sim | 100% / 100% / 100% | 100% / 100% / 100% | sim | 24,3% | 59,5% |
| linha de tiro + cunha + tabuleiro (1×1) | 50% / 60% / 50% | +0,08 / +0,00 / +0,00 | sim | 100% / 100% / 100% | 100% / 100% / 100% | sim | 78,2% ✘ | 59,0% ✔ |
| linha de tiro + cunha + grupos 2×2 em tabuleiro | 50% / 60% / 52% | +0,08 / −0,08 / +0,04 | sim | 100% / 100% / 100% | 100% / 100% / 100% | sim | 79,9% ✘ | 57,6% ✔ |
| linha de tiro + cunha + grupos 2×2 espaçados (vão de 1) | 50% / 60% / 36% | +0,08 / +0,00 / +0,04 | sim | 100% / 100% / 100% | 100% / 100% / 100% | sim | 74,7% ✘ | 63,4% ✘ |

Com o dano do "Erro" rebalanceado para 38 neurônios (hoje: 48), comparando com as formações atuais no mesmo dano:

| Combinação | % de +1 (A/S/D) | m (A·S / A·D / S·D) | Ponto fixo | Recuperação após "Bom" | Recuperação 20 aleatórios | Ordem ≤ 2 varreduras | Falsa memória após "Erro" | Falsa memória de estado aleatório |
|---|---|---|---|---|---|---|---|---|
| atuais (anel / faixa horizontal / faixa vertical) | 48% / 50% / 50% | +0,00 / +0,00 / +0,00 | sim | 100% / 100% / 100% | 100% / 100% / 100% | sim | 17,5% | 59,5% |
| linha de tiro + cunha + tabuleiro (1×1) | 50% / 60% / 50% | +0,08 / +0,00 / +0,00 | sim | 100% / 100% / 100% | 100% / 100% / 100% | sim | 19,3% ✔ | 59,0% ✔ |
| linha de tiro + cunha + grupos 2×2 em tabuleiro | 50% / 60% / 52% | +0,08 / −0,08 / +0,04 | sim | 100% / 100% / 100% | 100% / 100% / 100% | sim | 23,3% ✘ | 57,6% ✔ |
| linha de tiro + cunha + grupos 2×2 espaçados (vão de 1) | 50% / 60% / 36% | +0,08 / +0,00 / +0,04 | sim | 100% / 100% / 100% | 100% / 100% / 100% | sim | 24,7% ✘ | 63,4% ✘ |

### Linha de tiro + cunha + tabuleiro (1×1)

![tabuleiro (1×1)](taticas-1.png)

```
..........
..........
..........
##########
##########
##########
##########
##########
..........
..........
```
```
....##....
....##....
...####...
...####...
..######..
..######..
.########.
.########.
##########
##########
```
```
#.#.#.#.#.
.#.#.#.#.#
#.#.#.#.#.
.#.#.#.#.#
#.#.#.#.#.
.#.#.#.#.#
#.#.#.#.#.
.#.#.#.#.#
#.#.#.#.#.
.#.#.#.#.#
```

Falsas memórias mais comuns depois de um "Erro": inversa 0 (33,3%), inversa 1 (32,3%), mistura −p₀−p₁+p₂ (2,6%).

### Linha de tiro + cunha + grupos 2×2 em tabuleiro

![grupos 2×2 em tabuleiro](taticas-2.png)

```
..........
..........
..........
##########
##########
##########
##########
##########
..........
..........
```
```
....##....
....##....
...####...
...####...
..######..
..######..
.########.
.########.
##########
##########
```
```
##..##..##
##..##..##
..##..##..
..##..##..
##..##..##
##..##..##
..##..##..
..##..##..
##..##..##
##..##..##
```

Falsas memórias mais comuns depois de um "Erro": inversa 0 (36,1%), inversa 1 (28,2%), inversa 2 (4,7%).

### Linha de tiro + cunha + grupos 2×2 espaçados (vão de 1)

![grupos 2×2 espaçados (vão de 1)](taticas-3.png)

```
..........
..........
..........
##########
##########
##########
##########
##########
..........
..........
```
```
....##....
....##....
...####...
...####...
..######..
..######..
.########.
.########.
##########
##########
```
```
..........
.##.##.##.
.##.##.##.
..........
.##.##.##.
.##.##.##.
..........
.##.##.##.
.##.##.##.
..........
```

Falsas memórias mais comuns depois de um "Erro": inversa 1 (36,3%), inversa 0 (27,3%), mistura +p₀−p₁+p₂ (3,9%).

