# Estética · Etapa 5: painéis laterais (e as correções C1–C3)

As colunas laterais viraram folhas impressas do mesmo folheto: papel com filete duplo e vinhetas de xilogravura nas cantoneiras, títulos em IM Fell, textos em EB Garamond e números de largura fixa. Os gráficos continuam limpos, porque são a parte que explica a rede.

Antes dos painéis entraram as três correções de jogo pedidas pelo autor depois de jogar (C1 a C3).

Ficaram de fora a rede, as regras, os tempos e a apresentação embutida.

## Como ver

```
python3 serve.py 8080
```

Abra <http://localhost:8080> e jogue uma partida. Para uma tela parada, use `index.html#shot=<cena>`, por exemplo `tempo&t=30`, `tempo&t=46.2` (entrada na mata, com o aviso), `evento-sol` ou `tempo&t=113` (Recife).

Para refazer as capturas, com o servidor no ar:
- correções: `node tools/capturas-correcoes.mjs http://localhost:8080`, com saída em `docs/capturas/correcoes/`;
- painéis: `node tools/capturas-paineis.mjs http://localhost:8080 docs/capturas/estetica-5 [endereço da versão de antes]`, com saída em `docs/capturas/estetica-5/`.

## Correções de jogo

### C1. Avisos menores, no alto do campo
- **Lugar:** pendurados no barbante rente ao topo do campo, logo abaixo da barra de progresso. A folha tem 60% da largura de antes e nunca desce além do quarto de cima do campo.
- **Conteúdo** (decisão do autor):
  - trecho: o ícone, o nome e "Trecho N de 6";
  - evento: o ícone e o nome. A descrição do evento fica no painel do Schkoppe, com o tempo restante.
  - Nomes longos (como "Boqueirão dos Guararapes") quebram em duas linhas em vez de ficar abaixo de 13 px.
- **Translucidez:** enquanto uma ameaça desenhada passa por baixo da folha, o aviso vai a 30% de opacidade em 0,15 s e volta quando ela sai.
  - Ameaças escondidas na mata não contam, para o aviso não denunciar o inimigo.
  - O alfa anda no tempo de jogo, então a pausa congela.
- **Duração:** 1,6 s (0,3 s para entrar, 0,3 s para sair). Continuam em fila, com o evento entrando na hora.
- **Folhetos grandes:** sem mudança.

### C2. A linha de copas cortadas
- **A causa não era a emenda do ladrilho.** Comparei a primeira e a última linha de pixels de `copa.svg` rasterizado: a diferença entre elas é a mesma que entre duas linhas vizinhas, então o ladrilho emenda.
- **A causa real estava na franja de baixo (`copa-borda.svg`).** Ela começava com dois retângulos chapados de mata, que cortavam em linha reta as copas de cima. Como a franja acompanha a borda da mata, o corte subia junto com o mapa.
- **Correção** (`tools/arte-cenarios.py`, `copa_borda()`): a franja não tem mais retângulo nenhum.
  - Uma fileira de trás, de copas sobrepostas, atravessa a linha onde o ladrilho termina e a esconde.
  - Uma fileira da frente faz o recorte de baixo.
  - Só `copa-borda.svg` foi regerado.
- **Conferido na entrada e na saída da mata**, em sequências de quadros.

### C3. A mata na chegada a Recife
Verifiquei antes com capturas de 1:48 a 1:56 (`recife-antes-*.png`). Eram exatamente as duas causas apontadas, e nada mais:
- as copas ainda estavam inteiras em 1:50;
- o chão verde ficava sob a tropa até ~1:51.

A regra de esconder inimigos **não** age em Recife: ela usa o trecho de chegada de cada ameaça, e nenhuma ameaça chega escondida depois do fim da mata.

**Correções:**
- **Copas:** o fade de saída agora acontece em `[to − 0,6 s, to]`, e as copas valem 0 a partir do `to`.
  - Isso não deixa inimigo à vista "dentro" das copas, porque a janela visível da mata é de pelo menos 1 s.
- **Chão:** a fronteira entre os chãos é ancorada no **fundo da tropa** (decisão do autor; o pedido original era a primeira fileira).
  - No instante em que o trecho muda, a borda entalhada já passou a tropa inteira.
  - Efeito colateral aceito: o próximo chão aparece no alto ~1,2 s mais cedo.
- **Visibilidade:** os testes de visibilidade da mata passam sem mudança.

## Os painéis (`src/render/hud.js`, `primitives.js`, `theme.js`)

### Linguagem comum
- **Moldura:** papel, filete duplo de tinta e a mesma vinheta nas quatro cantoneiras (losango entalhado e duas folhinhas), igual em todos os blocos. É pronta numa imagem por tamanho de bloco.
- **Tipografia:**
  - IM Fell nos títulos;
  - EB Garamond nos textos;
  - nenhum texto abaixo de 13 px.
- **Números em EB Garamond, com algarismos modernos e largura fixa** (`numeroFixo`, fonte `fN`): cada algarismo é desenhado numa caixa da largura do "0". Vale para tempo, pontos, %, m, energia, eixos e estatísticas. Os números não "dançam" quando mudam.
  - Na revisão, o autor viu que os algarismos antigos da IM Fell confundiam: o "1" parecia um "I" ("1:13" lia "I:I3"). Os algarismos padrão da EB Garamond já são modernos e tabulares (conferido no arquivo da fonte: todos têm a mesma largura e a altura das maiúsculas, inclusive no itálico).
  - Nos títulos com números ("Matriz de pesos W (100 × 100…)", "últimos 8 s"), só os algarismos saem em EB Garamond.
  - Conferido em 1366×768: `numeros-lining-1366x768.png`.
- **Barras entalhadas** (`barra`): papel, preenchimento chapado, entalhes a cada 10% e contorno de tinta.
  - A zona de perigo leva hachura de urucum e um entalhe triangular no limiar.
- **Cores:** todas da paleta (`theme.js` passou a usar `paleta.js`). Saíram o Palatino e os vermelhos e azuis antigos.

### Painel por painel
| Painel | Como ficou |
|---|---|
| Cabeçalho | "Guararapes" grande em IM Fell, um filete com losango embaixo (topo de folheto) e o subtítulo em itálico |
| Ordens | Cada cartão traz o **retrato do líder**, com a **tecla carimbada** no canto, a miniatura da formação na cor do terço, a arma em IM Fell, o líder e a formação em itálico, "vence …" em negrito e a barra de m na cor do terço (**anil para Vidal, ocre para Henrique Dias, urucum para Camarão**). O cartão ativo ganha fundo e filete duplo na cor do terço. O clarão da troca de ordem continua |
| Sobreposição m(t) | Uma linha por terço, nas mesmas três cores. A ativa é mais grossa e fica por cima. A legenda tem amostras nessas cores. Perfeito e Bom são tracejados em tinta clara |
| Como a rede funciona | O mesmo texto em EB Garamond. A regra `v ← sinal(W·v + b)` fica numa linha própria, centrada, em IM Fell itálico entre dois filetes |
| Tempo e pontos | Números grandes em EB Garamond, com algarismos modernos e largura fixa. O combo fica numa placa ocre. O "M · música" só aparece com o arquivo de música |
| Tela cheia | Botão-carimbo: borda dupla de tinta, cantos para fora (entrar) ou para dentro (sair) |
| Prontidão e ruído | Barras entalhadas, com a porcentagem à direita de cada barra. O ruído marca a zona de perigo (acima de 30%) |
| Schkoppe (LVQ) | O retrato pequeno no canto. As barras de confiança em **laranja da WIC** (a maior cheia, as outras em laranja claro). A exploração e a lição em itálico. O evento ativo com o lado e "faltam N s" (urucum se é contra, mata se é a favor) |
| Energia | A linha em tinta. **O valor atual saiu de dentro do gráfico:** fica na linha do título, à direita, e nunca cobre a linha |
| Matriz W e memória | Mapa de calor com urucum para positivo e anil para negativo, sobre papel. Legenda com amostras chapadas. A barra de Memória é entalhada, com a zona abaixo de 50% marcada, e fica urucum abaixo de 50% |

O véu que escurece os painéis quando há um folheto grande na tela continua igual.

### Desempenho
- Os blocos continuam redesenhados **só quando a sua entrada muda**.
- **A parte fixa de cada bloco fica pronta numa imagem:** títulos, rótulos, eixos, retratos, carimbos e o texto dos cartões. Por redesenho, só uma cópia e o que muda por cima (linhas, barras, números).
- As barras também ficam prontas por tamanho: o fundo, a hachura, os entalhes e o contorno. Por redesenho, só o preenchimento.
- As larguras dos textos de `numeroFixo` são medidas uma vez por fonte.
- Os 4 retratos dos painéis são convertidos uma vez por tamanho, junto com o resto da arte. A entrada dos blocos de ordens e do Schkoppe registra se eles já estão prontos, e o bloco é redesenhado quando a arte chega.

**Custo de um redesenho de cada bloco**, em ms (média de 300, Chromium, 1366×768):

| Bloco | Antes | Depois |
|---|---|---|
| Ordens | 0,36 | 0,18 |
| Sobreposição m | 0,26 | 0,23 |
| Energia | 0,10 | 0,11 |
| Prontidão e ruído | 0,05 | 0,15 |
| Schkoppe | 0,10 | 0,19 |
| Tempo e pontos | 0,07 | 0,10 |
| Matriz W | 0,14 | 0,21–0,29 |

No pior caso da partida (ordem trocando a toda hora), os blocos redesenhados por quadro são ordens, m, energia e prontidão: **0,67 ms depois contra 0,77 ms antes**. Schkoppe, tempo e W mudam raramente (aprendizado, segundo, acerto).

**Quadro inteiro** (bancada `__g.bancada(600)`, pior caso, ordem nova a cada 0,4 s e golpe a cada 0,67 s; mediana de 4 rodadas, antes e depois intercaladas), em ms:

| Resolução · cena · nível | Média antes → depois | p99 antes → depois | Pior antes → depois |
|---|---|---|---|
| 1366×768 · formacao0 · 0 | 4.40 → 4.29 | 14.10 → 14.00 | 38.80 → 36.50 |
| 1366×768 · formacao0 · 3 | 3.16 → 3.21 | 12.90 → 12.90 | 36.40 → 34.90 |
| 1366×768 · mata1 · 0 | 5.72 → 5.71 | 15.50 → 15.60 | 35.40 → 36.50 |
| 1366×768 · mata1 · 3 | 3.94 → 3.91 | 13.60 → 13.20 | 35.90 → 34.50 |
| 1920×1080 · formacao0 · 0 | 7.04 → 7.12 | 24.30 → 23.90 | 53.80 → 52.10 |
| 1920×1080 · formacao0 · 3 | 4.62 → 4.98 | 22.50 → 22.60 | 54.90 → 92.60 |
| 1920×1080 · mata1 · 0 | 9.58 → 9.63 | 26.80 → 26.20 | 54.10 → 53.90 |
| 1920×1080 · mata1 · 3 | 6.00 → 6.08 | 22.90 → 23.20 | 52.50 → 49.70 |

- **Em 1366×768, a prioridade, ficou igual ou melhor:** a média variou ±0,1 ms, e o p99 e o pior quadro empataram ou caíram.
- **Em 1920×1080, a diferença ficou dentro do ruído da máquina**, com uma exceção nesta rodada: formacao0 no nível 3 (média +0,36 ms, pior 92,6 ms).
  - Nas duas rodadas anteriores, o mesmo caso deu 4,70 → 4,73 e 7,20 → 6,93.
  - Mesmo o pior quadro dessa exceção acontece só na bancada, com ordem nova a cada 0,4 s e golpe a cada 0,67 s.
- O nível de qualidade se ajusta sozinho (etapa 3), como antes.
- Para refazer: `bancada.md` e `resumo.json`, gerados por `tools/capturas-paineis.mjs`.

## Testes

- `npm test`: 115 de 115. A tabela do `npm run bots` saiu idêntica à do último commit.
- **Correções, em `tests/folhetos.test.js` e `tests/cenario.test.js`:**
  - **C1:**
    - os avisos ficam no alto: não cobrem a barra de progresso, ficam dentro do campo e não descem além de `strip.h + 0,24·H`, nas 4 resoluções e em toda a animação;
    - têm no máximo 30% da largura do campo;
    - duram no máximo 1,6 s;
    - ficam translúcidos (0,3) com uma ameaça visível sob a folha, e opacos sem ameaça, com uma ameaça escondida ou com ameaças ao lado.
  - **Fila:** o evento entra exatamente no início, e o trecho atrasa no máximo dois avisos.
  - **C2:**
    - o ladrilho das copas é rasterizado e a primeira e a última linha de pixels são comparadas;
    - a franja não tem `<rect>`, e as copas dela cobrem a linha da emenda em toda a largura.
  - **C3:**
    - em partidas inteiras com bot (6 sementes), em todo instante de Recife as copas valem 0, o chão é Recife (ou o mar) e nenhuma ameaça é escondida;
    - o chão do trecho novo está sob a tropa inteira no instante da troca;
    - as copas cobrem a mesma área de antes, exceto na janela de saída, e valem 0 a partir do fim da mata.
- **Painéis:**
  - `tests/layout.test.js`: nenhum texto dos painéis abaixo de 13 px e nenhum saindo do bloco, nas 4 resoluções e no tamanho mínimo. Os números de largura fixa também são registrados.
  - O teste de paleta passou a cobrir `hud.js`, `primitives.js` e `theme.js`.
  - O teste de conversão única conta os 4 retratos dos painéis.
  - "Nenhum painel com valor velho" continua passando, com a parte fixa em imagem pronta.
- **Console:** vazio em todas as capturas.
  - A bancada (só depuração) lê pixels do canvas, e o Chromium avisa "willReadFrequently" a cada leitura, antes e depois. Esses avisos ficam fora do console das capturas.

## Lista de verificação (seção 12)

- [x] **Teste de silhueta:** nesta etapa não houve sprite de jogo novo. Os retratos dos cartões são os aprovados na etapa 1.
- [x] **As 7 regras de representação:** os três líderes aparecem com o mesmo retrato, a mesma moldura e o mesmo carimbo. O Schkoppe tem o mesmo tratamento, em tamanho menor.
- [x] **Só cores da paleta, e o laranja só no inimigo.** O laranja aparece só no painel do Schkoppe. O teste de paleta cobre os arquivos dos painéis.
- [x] **Nenhum texto abaixo de 13 px e nenhum saindo do bloco.** Há teste nas 4 resoluções e no tamanho mínimo.
- [x] **Nada cobre a faixa de entrada das ameaças durante a partida.** Pela correção C1, os avisos ficam no alto do campo, mas ficam translúcidos sempre que uma ameaça passa por baixo (decisão do autor). Há teste.
- [x] **60 quadros por segundo, sem filtros de canvas, com sprites pré-convertidos.** Os retratos são convertidos uma vez por tamanho. As partes fixas e as barras ficam prontas em imagens. Pelas tabelas acima, os painéis não pioraram o pior caso.
- [x] **Testes e bots com os mesmos números.**
- [x] **Fontes locais:** IM Fell e EB Garamond, as mesmas da etapa 1.

## Decisões do autor na aprovação

Todas as quatro foram aprovadas como estavam. Na aprovação, o autor pediu também os números em EB Garamond (veja acima). As capturas não foram refeitas e ainda mostram os números em IM Fell. A exceção é `numeros-lining-1366x768.png`.

1. **Texto da legenda de m em tinta.** As amostras e as linhas estão nas cores dos terços, mas o texto da legenda ficou em tinta, com o da formação ativa em negrito: o ocre sobre papel não se lê em 13 px. Pelo mesmo motivo, o combo é uma placa ocre com o texto em tinta.
2. **Retratos dos cartões:** ficam como estão: ~54 px de largura nos cartões de ordem e ~34 px no do Schkoppe, em 1366×768. Os 100 a 140 px da seção 5 da skill valem para os folhetos.
3. **Porcentagem à direita da barra** na prontidão e no ruído: no tamanho mínimo, o rótulo "Ruído · distância da memória mais próxima" não cabia ao lado do número, e assim ele ocupa a linha toda.
4. **Rótulos da barra de progresso:** "Boqueirão" e "Recife" tinham 12 px em 1366×768. Agora têm no mínimo 13 px e continuam cabendo na faixa. As capturas não foram refeitas e ainda mostram os rótulos com 1 px a menos.
5. **Âncora do chão (C3):** ficou no fundo da tropa, como o autor escolheu. O próximo chão aparece no alto ~1,2 s mais cedo.

## Entregas

**Correções (`docs/capturas/correcoes/`):**

| O quê | Arquivos |
|---|---|
| C1 · avisos no alto, cada trecho e evento | `aviso-*-1366x768.png`, `aviso-*-1920x1080.png`, e os painéis `avisos-1366x768.png`, `avisos-1920x1080.png` |
| C1 · aviso translúcido com ameaça por baixo | `c1-translucido-sequencia.png`, quadros em `c1-translucido/` |
| C2 · antes | `copas-antes-45_5-47-49.png`, `copas-antes-franja-zoom.png` |
| C2 · entrada e saída da mata, sem a linha | `c2-entrada-mata-sequencia.png`, `c2-saida-mata-sequencia.png`, quadros nas pastas |
| C3 · antes, de 1:48 a 1:56 | `recife-antes-*.png`, `recife-antes-sequencia.png` |
| C3 · depois, de 1:48 a 1:56 | `c3-recife-sequencia.png`, quadros em `c3-recife/` |

**Painéis (`docs/capturas/estetica-5/`):**

| O quê | Arquivos |
|---|---|
| Tela inteira, 1366×768 e 1920×1080: campo aberto, mata com o aviso, evento ativo (sol) e Recife | `{campo,mata,evento,recife}-{1366x768,1920x1080}.png` |
| As mesmas telas antes da etapa | `antes-*.png` |
| Antes e depois lado a lado | `antes-depois-*.png` |
| Bancada e console | `bancada.md`, `resumo.json` |
