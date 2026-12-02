# Estética · Etapa 2: tropa e inimigos dentro do jogo

Os quadradinhos da tropa viraram os terços de costas, e as formas das ameaças viraram os inimigos de frente, com as animações da seção 7 da skill. Cenários, folhetos, telas e painéis não mudaram (etapas 3 a 5).

## Como ver

```
python3 serve.py 8080
```

Abra <http://localhost:8080> e jogue.

Capturas de novo: com o servidor no ar, `node tools/capturas-jogo.mjs http://localhost:8080`. A saída vai para `docs/capturas/estetica-2/`.

## O que foi feito

| Item | Onde |
|---|---|
| Decisões das 8 dúvidas registradas na skill | `.claude/skills/arte-guararapes/SKILL.md`, seções 5, 5.1, 5.3 e regra 6 |
| Textura de xilogravura na conversão única: contorno irregular, goiva, grão, hachuras na sombra e contorno de papel de 1 px | `src/art/sprites.js` |
| Camarão de costas: cabelo chapado com um só brilho, jenipapo em traços curvos e pontos | `assets/sprites/terco-camarao.svg` |
| Cabelo grisalho (12 de 100 soldados, a mesma proporção nos três terços, fixo pela partida) | variável `--cabelo` nos 3 terços; sorteio em `src/render/troop.js` |
| Quadro de mira do mosqueteiro, fumaça e poeira em espiral | `inimigo-mosqueteiro-mira.svg`, `fumaca.svg` e `poeira.svg` (os dois últimos gerados por `tools/arte-efeitos.py`) |
| Evento de atualização de neurônio, sem mudar a lógica | `src/net/hopfield.js`: `onUpdate(i, antes, depois)`, chamado depois da decisão |
| Tamanho da tropa: escala G, com a grade maior nas duas direções | `src/render/layout.js` (`TROPA`) |
| Arte pronta por tamanho, convertida uma vez | `src/render/arte.js` |
| Tropa: um soldado por neurônio, transições disparadas pela rede, golpes | `src/render/troop.js` |
| Inimigos: marcha, mira do mosqueteiro, faíscas da granada, recuo e fumaça do canhão | `src/render/field.js` |
| Poeira, fumaça, lascas e carimbos (Perfeito em ocre, Bom em mata, Erro em urucum) | `src/render/effects.js` e `arte.js` |
| Cena `erro` e bancada de desempenho | `src/debug/shots.js` |
| Testes de desenho | `tests/render.test.js` (8 testes) |
| Antes e depois da textura e silhueta em tamanho real, no catálogo | `catalogo.html` (pranchas III e IX) |

### Como a tropa segue a rede

- Cada vez que a rede atualiza um neurônio (~260 por segundo, em ordem aleatória), o soldado daquela célula reage:
  - **−1 → +1:** cai pulando no lugar (380 ms);
  - **+1 → −1:** pula e some (340 ms);
  - **sem mudança, soldado em campo com o terço antigo:** gira e volta como o terço da ordem ativa (370 ms).
- A troca de formação aparece como uma onda que percorre a tropa: é a atualização assíncrona, vista de fora.
- No golpe, os neurônios invertidos piscam e são arremessados para longe do ponto de impacto. Logo depois, a rede refaz a formação e os soldados voltam caindo.
- A agitação (pulinhos) cresce com o ruído, medido como 1 − m da ordem ativa.
- O desenho tem relógio e sorteio próprios: na pausa tudo congela, e nada toca a aleatoriedade das regras.

## Revisão do autor (aprovada com ajustes)

- **Escala G**, com a grade crescendo também na vertical, para as fileiras não se espremerem:
  - soldado com 1,6 × a célula;
  - grade 25% mais larga e 17,5% mais alta que a original.

  Os tempos das ameaças não mudaram. Como a tropa sobe junto com a grade, o caminho em pixels ficou ~3,6% da altura mais curto. Ele continua acima de 60% da tela nas 4 resoluções (teste).
- **Tecla `T` removida**, junto com o `src/debug/escala.js`.
- **Mosqueteiro:**
  - no quadro de mira, o cano é mais grosso e a boca da arma maior (disco de aço com a alma em tinta);
  - nos últimos 7% do trajeto, sai o clarão do tiro: estrela entalhada de raios desiguais, ocre por fora, urucum por dentro e miolo de papel, com um sopro de fumaça.
- **Carimbos só de tinta, sem fundo de papel**, com o mesmo contorno de papel de 1 px dos soldados.
- Tudo registrado na skill (seções 5 e 7).
- O teste antigo de layout que limitava a altura da tropa a 20% da tela passou a 22%. Com a grade mais alta, ela ocupa ~21%.

## Entregas (`docs/capturas/estetica-2/`)

| O quê | Arquivos |
|---|---|
| Jogo na escala final, 2 resoluções, campo e mata | `jogo-{campo,mata1}-{1366x768,1920x1080}.png` |
| Os mesmos, em cinza | `jogo-*-cinza.png` |
| Troca de formação A → S, quadro a quadro (33 ms) | `troca-A-S-sequencia.png`, `troca-A-S.gif`, `quadros/troca-A-S-*.png` |
| Golpe de Erro (com o clarão do tiro), quadro a quadro (33 ms) | `golpe-erro-sequencia.png`, `golpe-erro.gif`, `quadros/golpe-erro-*.png` |
| Antes e depois da textura | `catalogo-tercos-1366x768.png`, `catalogo-tercos-1920x1080.png` |
| Inimigos, com o quadro de mira | `catalogo-inimigos-*.png` |
| Teste de silhueta (2 resoluções, cores e cinza) | `silhueta.png` |
| Medição no Chromium | `resumo.json` |

## Lista de verificação (seção 12)

- [x] **Teste de silhueta.** Em `silhueta.png`, nas 2 resoluções, os 3 terços e os 3 inimigos se distinguem em cinza:
  - aba larga e cano (Vidal);
  - camisa clara, copa e facão erguido (Henrique Dias);
  - cuia com diadema e arco à esquerda (Camarão);
  - granada erguida com a bolsa;
  - forquilha e mosquete;
  - reparo com duas rodas.

  O par mais fraco continua sendo Vidal × Camarão, que se separam pela cabeça e pelo lado da arma. Com o cabelo novo, o Camarão perdeu os riscos claros na cabeça e ficou mais escuro em cinza, mas o contorno (arco e diadema) segura a leitura.
- [x] **As 7 regras de representação.** Mesmo traço e mesma textura para todos; a pele não serve de código; nenhum rosto de costas; nada de cocar; postura de soldado; e variedade de tons e de idade (grisalhos).
- [x] **Só cores da paleta, e o laranja só no inimigo.**
  - Um script conferiu cada hex dos SVGs, de `src/art/`, de `arte.js`, `troop.js`, `effects.js` e do CSS do catálogo: zero cores fora da paleta.
  - O laranja aparece só nos 4 quadros de inimigo e no retrato de Schkoppe.
  - A textura usa só tinta e papel sombra; o contorno, papel.
- [x] **Nenhum texto abaixo de 13 px e nenhum texto saindo do bloco.**
  - Os rótulos dos inimigos estavam em 12,8 px em 1366×768 e agora têm piso de 13 px.
  - Os carimbos têm no mínimo 15 px.
  - Os testes de layout (textos dentro dos blocos, nas 4 resoluções) continuam passando.
- [x] **Nada cobre a faixa de entrada das ameaças.**
  - Teste nas 4 resoluções: o topo da primeira fileira, no pior caso (balanço, pulinho máximo e salto de saída), fica abaixo dos 60% de cima do caminho.
  - O caminho das ameaças passa de 60% da tela.
  - Os carimbos aparecem logo acima da tropa.
- [x] **60 quadros por segundo, sem filtros de canvas, com sprites pré-convertidos.**
  - O filtro de deslocamento e a textura rodam só na conversão. O laço usa só `drawImage`.
  - Teste: 44 conversões por tamanho (pedidos simultâneos não convertem duas vezes). Em 300 quadros, com trocas, golpes e a janela mudando de tamanho e voltando, nenhuma conversão nova.
  - **Medição real no Chromium, na escala final.** É tick + desenho da tela inteira no pior caso: ordem nova a cada 0,4 s (a tropa inteira em transição) e um golpe de Erro a cada 0,67 s. Cada quadro é forçado a rasterizar ali mesmo. Foram 600 quadros, repetidos 5 vezes; a primeira rodada, a frio, ficou de fora.

    | Resolução | Média | p99 | Pior quadro |
    |---|---|---|---|
    | 1366×768 | 6,1 a 7,5 ms | 8,9 a 10,6 ms | 15 a 18 ms |
    | 1920×1080 | 10,2 a 10,9 ms | 15 a 17 ms | 20 a 29 ms |

    O orçamento para 60 quadros/s é de 16,7 ms.
  - Destes, o JavaScript (simulação e comandos de desenho) leva 1,5 a 4 ms. O resto é rasterização: este Chromium headless roda **sem GPU**, em software, e repinta a tela inteira a cada quadro. A versão de antes (quadradinhos), medida do mesmo jeito, dava 4,6 ms em 1366×768 e 9,7 ms em 1920×1080, de média. O custo dos sprites é de ~1 ms por quadro.
  - Os piores quadros vêm logo depois de um golpe de Erro: 38 soldados arremessados girando, poeira, fumaça e o carimbo, tudo ao mesmo tempo.
  - **Medição no laboratório:** abra `http://localhost:8080/index.html#shot=formacao0` e digite `__g.bancada(600)` no console. A resposta traz a média, o p99 e o pior quadro em ms. Em `chrome://gpu`, a linha "Canvas" diz se a aceleração por GPU está ligada.
  - No Node (contexto falso, só JavaScript), com 130 soldados em transição, a média foi de 1,4 ms e o pior quadro de 3,8 ms.
- [x] **Testes e bots com os mesmos números.**
  - `npm test`: 79 de 79 (os 71 de antes mais 8 de desenho).
  - A tabela do `npm run bots` saiu idêntica à de antes, linha a linha.
  - Um teste confere que o ouvinte `onUpdate` não muda a dinâmica: com e sem ele, a mesma semente dá o mesmo estado, os mesmos pontos e o mesmo placar.
- [x] **Fontes locais.** O `index.html` carrega `assets/fonts/fontes.css`, e o jogo espera a IM Fell (dos carimbos) e a conversão dos sprites antes do primeiro quadro. Nenhum recurso vem de fora (`resumo.json`, `externos: []`). A fonte do HUD não mudou (etapa 5).

## Pontos em aberto

- **Marca de chão:** um risco curto de tinta nas células pedidas que estão vazias, mais um ponto discreto nas demais células vazias, para os 100 neurônios continuarem visíveis.
- O plano previa também um aviso `onFlip` na rede. Não foi preciso: o golpe usa o evento `impact`, que já traz os neurônios invertidos e o ponto de impacto.

## Fora desta etapa

- O vulto na fumaça de pólvora e a folhagem da mata continuam como estavam (etapa 3).
- Os avisos de trecho e de evento continuam como faixas, não folhetos (etapa 4).
- O HUD lateral não mudou (etapa 5).
