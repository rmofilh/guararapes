# Estética · Etapa 1: prova de estilo

Só o catálogo. Nada dentro do jogo foi alterado: `index.html`, `src/` (fora de `src/art/`), os testes e os bots continuam iguais.

## Como abrir

```
python3 serve.py 8080
```

Depois abra <http://localhost:8080/catalogo.html>. São nove pranchas, com navegação na barra do topo. O seletor "tamanho real de" muda a escala da tropa animada e do folheto entre esta janela, 1366×768 e 1920×1080. Teclas `A` `S` `D` dão as ordens na prancha da tropa.

Capturas de novo: com o servidor no ar, `node tools/capturas-catalogo.mjs http://localhost:8080`. O resultado vai para `docs/capturas/estetica-1/`.

## O que foi entregue

| Item | Onde |
|---|---|
| Skill do projeto | `.claude/skills/arte-guararapes/` (movida de `docs/`), com a cor `bronze` na paleta |
| Fontes locais | `assets/fonts/`: IM Fell English (regular e itálico), EB Garamond (regular e itálico, variável 400–800), `fontes.css`, licenças OFL |
| 3 terços de costas | `assets/sprites/terco-vidal.svg`, `terco-henrique-dias.svg`, `terco-camarao.svg` |
| 3 inimigos de frente | `assets/sprites/inimigo-mosqueteiro.svg`, `inimigo-granadeiro.svg`, `inimigo-artilharia.svg` |
| 4 retratos | `assets/sprites/retrato-*.svg` (gerados por `tools/arte-retratos.py`, mesmo molde para os quatro) |
| Folheto | `src/art/folheto.js` + `assets/sprites/xilo-emboscada.svg` |
| Amostras de chão | `assets/sprites/chao-*.svg` (gerados por `tools/arte-chaos.py`) |
| Código de arte | `src/art/`: `paleta.js`, `sprites.js` (SVG → canvas uma vez), `tropa.js`, `folheto.js`, `texto.js` |
| Catálogo | `catalogo.html`, `styles/catalogo.css`, `src/art/catalogo.js` |
| Capturas | `docs/capturas/estetica-1/` |

## Lista de verificação (seção 12)

- [x] **Teste de silhueta.** Em `silhueta-cinza-1366x768.png` e `silhueta-cinza-1920x1080.png`, os 3 terços e os 3 inimigos aparecem lado a lado em tamanho real, com uma ampliação pixel a pixel abaixo de cada linha. Todos se distinguem pelo contorno:
  - Vidal: aba larga e cano da espingarda;
  - Henrique Dias: camisa clara, chapéu de copa e braço com facão erguido;
  - Camarão: cabeça em cuia com diadema e arco à esquerda;
  - mosqueteiro: forquilha e mosquete cruzado;
  - granadeiro: braço erguido com a granada e bolsa;
  - artilharia: reparo largo com duas rodas.

  O par mais fraco é **Vidal × Camarão**: os dois ficam escuros em cinza e se separam só pela cabeça (aba larga contra cuia com diadema) e pela arma (de um lado e do outro).
- [x] **As 7 regras de representação.**
  1. Os três povos e o inimigo têm o mesmo traço, a mesma espessura de contorno e o mesmo nível de detalhe.
  2. Os grupos se distinguem por vestimenta, arma e adorno. A pele varia dentro de cada grupo e não serve de código.
  3. Os rostos seguem um molde único e igual para todos (`tools/arte-retratos.py`), sem nenhum traço exagerado. De costas, não há rosto.
  4. Não há cocar das planícies: Camarão usa só um diadema pequeno de cinco penas.
  5. Todos têm postura de soldado.
  6. Há 4 tons por terço e 3 nos holandeses. **Ainda não há variação de idade** (ver dúvida 6).
  7. As dúvidas estão listadas abaixo.
- [x] **Só cores da paleta, e o laranja só no inimigo.**
  - Um script conferiu cada hex de `assets/sprites/*.svg`, `src/art/*.js` e `styles/catalogo.css` contra a paleta e os tons de pele: zero cores fora dela.
  - O laranja `#E07A1F` aparece só em `inimigo-*` e `retrato-schkoppe`. O bronze aparece só em `inimigo-artilharia`.
  - As cores fora da paleta dos rascunhos de referência foram trocadas: calças escuras e calção viraram lama, a tanga virou couro e a lâmina virou aço.
- [x] **Nenhum texto abaixo de 13 px e nenhum texto saindo do bloco.**
  - O menor texto do catálogo tem 13 px (legendas dos tons e a amostra de 13 px). O subtítulo do folheto tem piso de 13 px, e o título encolhe para caber na folha.
  - Não há texto dentro dos SVGs; os rótulos são do catálogo.
  - Conferido nas capturas das duas resoluções.
- [ ] **Nada cobre a faixa de entrada das ameaças.** *Não se aplica nesta etapa:* nada foi levado para dentro do jogo. O folheto "EMBOSCADA!" é a largada, que vem antes de qualquer ameaça entrar.
- [x] **60 quadros por segundo, sem filtros, com sprites pré-convertidos.**
  - O desenho da tropa (100 soldados, em plena troca de terço, com ruído máximo) levou **0,58 ms por quadro**, na média de 600 quadros (`resumo.json`). O orçamento é de 16,7 ms.
  - A medição foi feita com o Chromium headless nesta máquina, não na do laboratório.
  - Os SVGs viram canvas uma vez na carga (`src/art/sprites.js`), e o laço só usa `drawImage`. Não há `filter`, `shadow` nem blur.
  - O cinza da prancha de silhueta é calculado uma vez com `getImageData`, só para inspeção; isso não faz parte do caminho do jogo.
- [x] **Testes e bots com os mesmos números.** `npm test` passou com 71 de 71, antes e depois. A tabela de `npm run bots` saiu idêntica à de antes.
- [x] **Fontes locais, sem internet.** `document.fonts.check` confirma as 4 faces, e nenhum recurso do catálogo vem de outra origem (`resumo.json`, campo `externos: []`). Nenhuma URL externa no código e nos assets.

## Dúvidas de representação (para o autor decidir)

1. **Tom do bronze.** Proposta: `#B0813A`, entre o ocre e o couro. Entrou na seção 2 da skill como "exclusivo do canhão".
2. **Calçados.** Vidal e Henrique Dias usam o mesmo sapato escuro, e Camarão está descalço. Dei calçado igual aos dois primeiros para não marcar diferença de condição social entre eles. A ficha não fala de calçados.
3. **Acréscimos de destaque que não estão nas fichas:**
   - fita ocre no chapéu de Henrique Dias (no sprite e no retrato);
   - cordão de urucum na cintura de Camarão;
   - no retrato de Vidal, o anil está na fita do chapéu, porque a cintura não aparece no busto.

   Mantenho ou tiro?
4. **Retratos com arma:** cano da espingarda (Vidal), facão (Henrique Dias) e arco (Camarão), para cada líder ser reconhecível pela arma, como no jogo. A ficha não pede.
5. **Schkoppe:**
   - a pluma do chapéu está em papel (branca), porque a ficha não dá a cor;
   - a moldura é a mesma dos líderes, com um filete laranja interno para marcar o lado inimigo.
6. **Idades.** As notas falam de "diversas faixas etárias", mas de costas e com 16 px isso quase não aparece. Uma ideia para a etapa 2 é cabelo grisalho na nuca de alguns soldados de Vidal e Henrique Dias (Camarão tem a cabeça coberta pelo cabelo em cuia). Posso fazer?
7. **Contraste nos chãos escuros.** Na mata e no mangue, Vidal e Camarão perdem contraste (ver `real-*.png`). Na etapa 3, posso acalmar a textura do chão sob a tropa ou dar um contorno fino de papel a cada soldado. A decisão é sua.
8. **A xilogravura do folheto "EMBOSCADA!"** é uma composição: os morros, a estrada pelo boqueirão e a tropa escondida no mato. Não afirma nada histórico além do subtítulo "Boqueirão dos Guararapes, 1648".
9. **Pintura de jenipapo** em tinta (o jenipapo tinge de preto-azulado): linhas, zigue-zague e pontos. Os padrões são genéricos e não copiam nenhum grafismo específico dos potiguaras. Se houver uma referência que você prefira, troco.

## Fora desta etapa (fica para as próximas)

- A fumaça do canhão, a mosquete levantada e as faíscas animadas: etapa 2, com as animações dos inimigos.
- Cenários completos com rolagem e transições: etapa 3.
- Os folhetos de trecho, de evento, de pausa e de resultado: etapa 4. O componente já é o mesmo.
