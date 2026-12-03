# Estética · Etapa 3: cenários, eventos e desempenho que se ajusta sozinho

Cada trecho ganhou o seu cenário, e os eventos ganharam o seu visual. O jogo também passou a se proteger sozinho em máquinas mais lentas. Folhetos, telas e painéis (o desenho deles) não mudaram. A rede, as regras e os tempos também não.

## Como ver

```
python3 serve.py 8080
```

Abra <http://localhost:8080> e jogue a rota inteira. Para ver um trecho ou evento parado, use `index.html#shot=<cena>`:
- os trechos `boqueirao`, `campo`, `mata1`, `mangue`, `mata2` e `recife`;
- os eventos `evento-sol`, `evento-fumaca`, `evento-mercenarios` e `evento-schkoppe`.

Para fixar o nível de qualidade, acrescente `&qualidade=0..3`.

A prancha X do catálogo, em <http://localhost:8080/catalogo.html#cenarios>, mostra cada chão com os terços, os inimigos e os carimbos, em cores e em cinza.

Para refazer as capturas, com o servidor no ar: `node tools/capturas-cenarios.mjs http://localhost:8080`. A saída vai para `docs/capturas/estetica-3/`.

## Parte A: desempenho que se ajusta sozinho

| O quê | Como | Onde |
|---|---|---|
| Painéis só quando mudam | Três camadas de canvas: painéis, campo e telas. Cada bloco lateral tem uma "entrada", com os valores que mostra arredondados como aparecem; o bloco só é redesenhado quando ela muda. "Guararapes" e "Como a rede funciona" saem uma vez. O tremor do golpe move as três camadas pelo CSS, sem redesenhar nada. | `src/engine/canvas.js`, `src/render/renderer.js`, `src/render/hud.js` |
| Molduras prontas | O fundo e os filetes de cada bloco são uma imagem por tamanho, só colada | `hud.js` (`moldura`) |
| Chão pronto | Cada cenário é uma faixa convertida uma vez na largura do campo e só deslocada, copiada pixel a pixel. As copas e a franja delas também são imagens prontas, no lugar das ~150 elipses que eram desenhadas a cada quadro. | `src/render/cenario.js` |
| Qualidade automática | Ver abaixo | `src/render/qualidade.js`, `main.js` |

Como funciona a qualidade automática:
- **Medida:** a cada quadro, o jogo mede o trabalho (tick + desenho) e o intervalo desde o quadro anterior.
- **Descer um nível:** se, numa janela de 2 s, o p95 do trabalho passa de 14 ms ou mais de 10% dos quadros atrasam.
  - Um quadro atrasado é um intervalo maior que 1,5 × o normal da tela; vale em 60, 75 ou 144 Hz.
  - O atraso entra porque, com a placa de vídeo, a pintura não aparece no tempo do JavaScript.
- **Subir um nível:** depois de 5 s folgados (p95 abaixo de 8 ms e menos de 2% de atraso).
- **Contra o vai e vem:** se a subida for desfeita em menos de 4 s, novas subidas ficam travadas por 30 s.
- **Os níveis:**
  - **1:** metade das lascas, poeira e fumaça dos golpes; um sopro só no tiro; menos faíscas; menos nuvens no evento de fumaça; o sol para de girar.
  - **2:** além do 1, a camada do campo passa a ter 0,75 × os pixels e é ampliada pela tela. O chão é preparado nessa densidade.
  - **3:** além do 2, os soldados parados só sobem e descem, sem inclinação e sem pulinhos. Transições e arremessos continuam iguais.
- **Fixar o nível:** `#qualidade=N`. No console, `__g.qualidade` mostra o nível atual.

### Desempenho

**Como foi medido.** Chromium sem janela e **sem placa de vídeo** (pintura em software), nesta máquina, que não é a do laboratório.
- **A bancada:** `__g.bancada(600)`, com tick + desenho no pior caso: ordem nova a cada 0,4 s, com a tropa inteira em transição, e um golpe de Erro a cada 0,67 s. Cada camada é obrigada a pintar no próprio quadro.
- **As rodadas:** 3 de 600 quadros por linha, depois de uma rodada a frio. O "antes" (o último commit, servido noutra porta) foi medido intercalado com o "depois", nas mesmas condições.
- **O que a tabela mostra:** a mediana das rodadas para a média e o p99, e o maior valor das rodadas para o pior quadro.
- **Orçamento:** 16,7 ms por quadro.

| Resolução · cena | Versão | Média | p99 | Pior quadro |
|---|---|---|---|---|
| 1366×768 · campo | antes | 6,1 ms | 8,0 ms | 9,7 ms |
| | nível 0 | 4,1 | 6,4 | 12,8 |
| | nível 1 | 4,0 | 5,9 | 20,0 |
| | nível 2 | 3,3 | 5,5 | 8,0 |
| | nível 3 | 3,1 | 5,5 | 15,7 |
| 1366×768 · mata | antes | 8,5 | 10,8 | 12,0 |
| | nível 0 | 5,5 | 7,7 | 8,9 |
| | nível 1 | 5,2 | 7,3 | 8,9 |
| | nível 2 | 3,9 | 6,7 | 8,3 |
| | nível 3 | 3,8 | 6,2 | 37,1 |
| 1920×1080 · campo | antes | 10,1 | 12,4 | 14,8 |
| | nível 0 | 6,7 | 10,3 | 61,7 |
| | nível 1 | 6,7 | 10,9 | 36,5 |
| | nível 2 | 6,3 | 14,9 | 77,5 |
| | nível 3 | 5,1 | 11,1 | 47,9 |
| 1920×1080 · mata | antes | 14,4 | 26,2 | 57,5 |
| | nível 0 | 10,5 | 17,9 | 49,4 |
| | nível 1 | 9,6 | 14,4 | 43,9 |
| | nível 2 | 6,9 | 13,2 | 25,5 |
| | nível 3 | 6,5 | 12,9 | 50,4 |

Os números brutos estão em `docs/capturas/estetica-3/resumo.json`.

O que eles mostram:
- **A Parte A derrubou a medida, como pedido.** No nível 0, que é o que o jogo usa quando dá conta:
  - a média caiu 33% no campo em 1366×768 (6,1 → 4,1 ms) e 35% na mata (8,5 → 5,5);
  - em 1920×1080, caiu 34% no campo (10,1 → 6,7) e 27% na mata (14,4 → 10,5);
  - o p99 também caiu em todas as cenas.

  Isso mesmo com o cenário novo, que pesa mais que o papel de antes.
- **Os níveis 2 e 3 cortam mais:** em 1920×1080 na mata, a média vai de 10,5 para 6,5–6,9 ms e o p99 fica abaixo de 16,7 ms.
- **O pior quadro é ruído desta máquina:** picos isolados de 25 a 77 ms, um quadro em 600, que aparecem também na versão de antes. A carga média da máquina estava em ~5 durante a medição. Uma repetição do nível 0 com 5 rodadas deu médias parecidas e picos em outras rodadas, ou seja, não se repetem no mesmo lugar.
- **Ritmo real do laço:** `__g.ritmo(10)`, 10 s jogando com o jogador automático e a qualidade automática ligada. Nas duas resoluções, o intervalo mediano e o p95 ficaram em 16,7 ms. Ficou em 60 quadros por segundo, com 0% de quadros perdidos em 1366×768 e 0,2% (1 quadro) em 1920×1080, sem descer de nível. Pode ser que o Chromium sem janela agende os quadros de um jeito diferente do navegador com tela; por isso a qualidade automática olha também o trabalho do JavaScript, não só o ritmo.
- **Ponto fraco:** 1920×1080 na mata, no nível 0, tem p99 de ~18 ms em pintura por software. É exatamente o caso em que a qualidade automática desce para o nível 1 ou 2 sozinha.
- **No laboratório**, sem ninguém medir, o jogo se ajusta. Para conferir, com o console aberto (F12):
  - `__g.qualidade` mostra o nível em que o jogo parou;
  - `__g.ritmo(10)` mede 10 s jogando;
  - `__g.bancada(600)` mede o pior caso.

## Parte B: cenários dos trechos

Todos são vistos de cima, em faixas que se repetem sem emenda e rolam com a marcha:
- geradas por `tools/arte-cenarios.py`, só com cores da paleta;
- a faixa central (de 24% a 76% da largura, por baixo das pistas) é calma;
- os elementos grandes ficam só nos 24% de cada borda (as pistas começam depois de 27,5%, no pior caso).

| Trecho | Cenário |
|---|---|
| Boqueirão | terra vermelha com capim seco e pedras; as encostas do morro (couro, curvas de nível e hachuras de declive) estreitam as bordas com uma curva irregular |
| Campo aberto | canavial nas bordas, em fileiras na direção da marcha: colmos retos e segmentados (nós em tinta), com folhas longas e finas caindo em arco para os lados; no centro, a trilha de terra com dois sulcos de roda |
| Mata fechada | chão de folhas e terra úmida, troncos com raízes e cipós nas bordas; copas entalhadas cobrindo o alto do campo, com uma franja recortada embaixo |
| Mangue | lama, poças, touceiras de raízes em arco e água parada nas bordas; caranguejos que correm de lado, para fora do campo, quando a tropa chega perto |
| Chegada a Recife | rua calçada no centro, calma (pedras pequenas de baixo contraste); casario de frontões escalonados nas duas bordas; a água do canal só nas bordas, e a ponte cruza a rua no mesmo tom; depois do fim da rota, o mar com navios |

Como o chão segue a rota:
- O chão vive no **espaço da rota**: o trecho sob o centro da tropa é sempre o trecho das regras (há teste), e o próximo entra pelo alto antes de a tropa chegar nele.
- Entre dois trechos há uma **borda entalhada irregular**, fixa no chão, com um traço de goiva em tinta.
- **As copas da mata cobrem exatamente a mesma área da folhagem de antes.** Um teste compara, em todo instante e nas 4 resoluções, com a fórmula antiga copiada no teste.
- As 6 cores fora da paleta do `field.js` sumiram: os verdes da folhagem e o cinza do vulto.

## Parte C: eventos

| Evento | Visual |
|---|---|
| Sol escaldante | sol de cordel (raios triangulares em ocre e urucum, sem rosto) no canto de cima à esquerda, na margem, girando devagar; luz quente de ocre chapado em *multiply* sobre o chão |
| Fumaça de pólvora | véu leve de papel sombra e nuvens grandes em espiral à deriva, por baixo das ameaças. A regra é a mesma: o vulto (agora em tinta, com "?") aparece o tempo todo e o tipo só nos ~50% finais |
| Mercenários fogem | holandeses de perfil, sem a arma, com morrião, colete e faixa laranja, em dois quadros de passada. Saem em pares da beira das pistas e correm pela margem até sair do campo |
| Ordem de Schkoppe | flâmula laranja discreta num mastro, no canto de cima à direita, balançando de leve. Sem brasão nem monograma. O retrato fica para o folheto da etapa 4 |

O sol, a flâmula e os fugitivos ficam só nas margens. Um teste confere, nas 4 resoluções e ao longo de cada evento, que nenhum deles entra na faixa das pistas nem cobre a faixa da rota.

## Testes

- `npm test`: 93 de 93. Os 79 de antes estão todos aí: os de visibilidade da mata e da fumaça (`route.test.js`, `events.test.js`) não mudaram.
- 14 testes novos, em `tests/qualidade.test.js` e `tests/cenario.test.js`:
  - quadros lentos fazem descer, até o nível 3, e quadros atrasados também;
  - quadros rápidos fazem subir, até o 0; o meio-termo não muda nada; a trava contra o vai e vem funciona;
  - `#qualidade=N` fixa o nível;
  - a mesma semente dá a mesma partida nos 4 níveis, com desenho a cada quadro;
  - painéis: em 600 quadros, entrada igual sempre dá desenho igual (nenhum painel fica com valor velho);
  - as copas cobrem a mesma área de antes;
  - as bordas ficam fora das pistas, e as peças de margem também;
  - o chão segue a rota sem saltos;
  - nada é convertido por quadro, na rota inteira, com eventos, nos 4 níveis;
  - só cores da paleta, e o laranja só do lado do inimigo.
- O teste de conversão única passou a contar as peças novas.
- A tabela do `npm run bots` saiu idêntica à do último commit (diff com uma cópia dele).

## Legibilidade sobre cada chão

- **Teste de silhueta por trecho:** o catálogo, prancha X (`catalogo-cenarios-*.png`), põe sobre cada chão os 3 terços, os 3 inimigos e os 3 carimbos, em cores e em cinza. As capturas do jogo em cinza estão em `trecho-*-cinza.png`.
  - Em todos os chãos, os terços e os inimigos continuam distinguíveis pelo contorno, graças ao contorno de papel de 1 px.
  - O chão mais difícil é o calçamento de Recife, claro e com tinta, mas também passa.
- **Ameaças:** continuam claras sobre todos os chãos e logo abaixo da franja das copas (`trecho-mata*.png`, `evento-*.png`). Na fumaça, o vulto em tinta com "?" se destaca do véu.
- **Carimbos:** contraste de luminância entre a tinta de cada carimbo e o chão logo atrás, medido na prancha X (1 = some):

  | Chão | Perfeito (ocre) | Bom (mata) | Erro (urucum) |
  |---|---|---|---|
  | Boqueirão | 2,4 | 1,4 | 1,1 |
  | Campo aberto | 2,3 | 1,5 | 1,0 |
  | Mata | 3,4 | 1,0 | 1,3 |
  | Mangue | 3,7 | 1,1 | 1,4 |
  | Recife (calçamento) | 1,1 | 3,1 | 2,0 |
  | Mar | 3,1 | 1,1 | 1,2 |

  - Na entrega, o "Perfeito" sumia no calçamento de Recife. **Decisão do autor:** opção (c), contorno de tinta de 2 px com o de papel de 1 px por fora, em todos os chãos.
  - Com o contorno de tinta, os três carimbos se leem em todos os chãos (prancha X), mesmo onde o número acima é baixo. O número mede só a cor da tinta contra o chão.
  - No fim da prancha X, o "Perfeito" em Recife aparece como era antes e com a opção escolhida.
  - O calçamento novo, mais claro e calmo, deixou a cor do ocre ainda mais perto da do chão (1,1): é o contorno que faz o carimbo ler.

## Lista de verificação (seção 12)

- [x] **Teste de silhueta:** em cinza, no tamanho real, sobre cada chão (prancha X e `trecho-*-cinza.png`), os 3 terços e os 3 inimigos se distinguem.
- [x] **As 7 regras de representação.**
  - Os fugitivos têm a mesma dignidade dos outros inimigos: postura de corrida, sem caricatura.
  - Nenhum detalhe cultural novo foi inventado: os navios e a flâmula são esquemáticos, sem bandeiras nem brasões.
- [x] **Só cores da paleta, e o laranja só no inimigo.**
  - Um teste novo varre todo hex dos SVGs e dos arquivos de desenho do campo: zero cores fora da paleta.
  - As 6 cores fora da paleta do `field.js` saíram.
  - O laranja aparece só nos inimigos, no retrato e na flâmula de Schkoppe, nos fugitivos e nas flâmulas dos navios holandeses.
- [x] **Nenhum texto abaixo de 13 px, nenhum texto saindo do bloco.** O "?" do vulto tem no mínimo 14 px. Os testes de layout continuam passando.
- [x] **Nada cobre a faixa de entrada das ameaças.**
  - Os elementos grandes do cenário ficam nas bordas e por baixo das ameaças.
  - O sol, a flâmula e os fugitivos ficam só nas margens, com teste nas 4 resoluções.
  - As nuvens de fumaça ficam por baixo das ameaças.
  - As copas cobrem exatamente a área de antes, com teste.
- [x] **60 quadros por segundo, sem filtros de canvas, com sprites pré-convertidos.**
  - O chão, as copas, as molduras e os sprites são imagens prontas, e há teste de que nada é convertido por quadro na rota inteira, nos 4 níveis.
  - A medição real ficou em 60 quadros/s nas duas resoluções, e o jogo desce de nível sozinho se não der conta.
  - Ver "Desempenho".
- [x] **Testes e bots com os mesmos números.** `npm test` passa 93 de 93, e a tabela dos bots saiu idêntica à do último commit.
- [x] **Fontes locais.** Nenhum recurso vem de fora (`resumo.json`, `externos: []`).

## Entregas (`docs/capturas/estetica-3/`)

| O quê | Arquivos |
|---|---|
| Cada trecho, em 2 resoluções | `trecho-{boqueirao,campo,mata1,mangue,mata2,recife}-{1366x768,1920x1080}.png` |
| O cinza de cada trecho | `trecho-*-cinza.png` |
| Cada evento, em 2 resoluções | `evento-{sol,fumaca,mercenarios,schkoppe}-*.png` |
| Passagem do campo aberto para a mata | `campo-mata-sequencia.png`, `campo-mata.gif`, `quadros/` |
| Silhueta e carimbos sobre cada chão, e as opções do "Perfeito" | `catalogo-cenarios-1366x768.png`, `catalogo-cenarios-1920x1080.png` |
| Desempenho (bancada por nível, antes e depois, e ritmo real) | `resumo.json` |

## Ajustes da aprovação

A etapa foi aprovada com estes ajustes:

| Pedido do autor | O que foi feito |
|---|---|
| Carimbos: opção (c) em todos os chãos | contorno de tinta de 2 px e o de papel de 1 px por fora (`arte.js`, `carimbo`) |
| Mata aparecendo antes das copas: rolar o chão mais depressa, sem copas de enfeite | `SCROLL` passou de 34 para 60 px por unidade de distância. O chão da mata aparece ~10 s antes da mata1, contra ~19 s antes, e ~8 s antes da mata2, contra ~14 s. O chão anda no máximo a 96 px/s, e as ameaças a 153 px/s ou mais, então elas continuam avançando sobre o chão. O mar passou a começar 4 unidades depois do fim da rota (eram 8), para continuar aparecendo nos últimos segundos. Os caranguejos ficaram mais juntos, a cada 1 unidade, para manter a densidade na tela. A área das copas não mudou, e o teste continua comparando com a fórmula antiga. |
| Linha tracejada de impacto em tinta | tracejado de tinta de 1,8 px sobre um de papel de 3,5 px |
| Navios e flâmula esquemáticos | aprovados como estão |
| Canavial (parecia pinheiral) | refeito como cana vista de cima: colmos retos e segmentados, com nós em tinta, e folhas longas e finas caindo em arco para os lados |
| Calçamento de Recife carregado | centro calmo: pedras pequenas, de couro claro com junta de couro em baixo contraste; a água do canal só nas bordas, e a ponte cruza a rua no mesmo tom; o casario continua nas bordas |

As capturas de todos os trechos e eventos, a prancha X e a sequência campo → mata foram refeitas com os ajustes (`SO_IMAGENS=1 node tools/capturas-cenarios.mjs …`). As medições de desempenho acima são as da entrega: os ajustes só trocaram o desenho das faixas prontas e a velocidade da rolagem, sem mudar o custo por quadro.

O tremor do golpe agora move o palco inteiro pelo CSS, sem redesenhar nada. Visualmente é o mesmo de antes: a tela inteira treme.

## Fora desta etapa

- Os avisos de trecho e de evento continuam como faixas, não folhetos (etapa 4).
- O desenho dos painéis laterais não mudou, só a forma de redesenhar (etapa 5).
