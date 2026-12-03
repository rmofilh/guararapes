# Estética · Etapa 4: folhetos pendurados e telas

Todas as mensagens do jogo viraram folhetos de cordel presos num barbante: o menu inicial, a largada "EMBOSCADA!", os avisos de trecho e de evento, a pausa, a vitória, as duas derrotas e a janela pequena demais. Nada sobrou das caixas e faixas antigas: o `screens.js` e as duas faixas do `field.js` saíram.

Ficaram de fora desta etapa os painéis laterais (etapa 5), a rede, as regras e os tempos.

## Como ver

```
python3 serve.py 8080
```

Abra <http://localhost:8080> e jogue uma partida. Para ver um folheto parado, use `index.html#shot=<cena>`:
- o menu e a largada: `menu`, `intro`;
- os avisos de trecho: `boqueirao`, `campo`, `mata1`, `mangue`, `mata2`, `recife`;
- os avisos de evento: `aviso-sol`, `aviso-mercenarios`, `aviso-fumaca`, `aviso-schkoppe`;
- a pausa e as telas finais: `pausa`, `vitoria`, `falsa`, `memoria`.

Acrescente `&e=0.4` (por exemplo) para escolher o instante do balanço.

Para refazer as capturas e os GIFs, com o servidor no ar: `node tools/capturas-folhetos.mjs http://localhost:8080`. A saída vai para `docs/capturas/estetica-4/`.

## O componente (`src/art/folheto.js`)

- **Uma peça só, genérica:** xilogravura, título, subtítulo (até 2 linhas), conteúdo opcional (estatísticas, teclas) e opções de menu. É a mesma folha aprovada na etapa 1: borda irregular, filete duplo, furos, alças, pregador e vinheta de rodapé.
  - A apresentação embutida pode usar o mesmo componente como slide.
- **Imagem pronta:** a folha é desenhada **uma vez** numa imagem, uma por opção marcada. Trocar a opção só troca a imagem. Por quadro, só o barbante, a rotação, a posição e o pregador.
- **Pêndulo amortecido:** em forma fechada, então a pose é função pura do tempo desde a entrada.
  - A pausa congela o folheto e as capturas são determinísticas.
  - A folha entra descendo com um quique leve. Ao sair, sobe ou é puxada para o lado.
- **Clique:** a transformação inversa da pose leva o clique até a folha. Assim, o mouse acerta a opção mesmo com o folheto balançando.

## Onde aparece (`src/render/folhetos.js`)

| Momento | Tamanho e lugar | Xilogravura e conteúdo |
|---|---|---|
| Menu inicial | grande, capa de folheto de cordel | **Xilogravura:** os três terços de costas, embaixo, contra a linha da WIC de frente, no alto da encosta. **Conteúdo:** "Guararapes" e "1648 · Pernambuco · uma rede de Hopfield"; as teclas A, S e D como carimbos, cada uma com o líder, a arma e o inimigo; as opções **Começar a batalha** e **Música: ligada/desligada**; o rodapé "P pausa · F tela cheia · M música" |
| Largada | grande, centrado no campo, nos 1,5 s da largada | **Xilogravura:** a tropa surgindo da encosta do morro sobre a coluna holandesa na estrada. **Conteúdo:** "EMBOSCADA!" em urucum e "Boqueirão dos Guararapes · 1648" |
| Nome do trecho | pequeno, no varal do terço central | **Xilogravura:** um ícone do trecho (morro, cana, copa, raízes de mangue, casario). **Conteúdo:** o nome do trecho e "Trecho N de 6" |
| Evento | pequeno, no mesmo varal | **Xilogravura:** o sol de cordel; holandeses fugindo; a fumaça em espiral; o retrato de Schkoppe. **Conteúdo:** o nome do evento (verde se é a favor, urucum se é contra) e a linha do evento |
| Pausa | grande | **Xilogravura:** um tambor (caixa de guerra). **Conteúdo:** **Continuar** e **Reiniciar** |
| Vitória | grande | **Xilogravura:** os três líderes juntos. **Conteúdo:** as estatísticas e as opções **Jogar de novo** e **Menu inicial** |
| Derrota por falsa memória | grande | **Xilogravura:** os três terços misturados, fora de formação. **Conteúdo:** as estatísticas e as mesmas duas opções |
| Derrota por memória apagada | grande | **Xilogravura:** uma página com a tinta sumindo, e a própria folha com a tinta gasta. **Conteúdo:** as estatísticas e as mesmas duas opções |
| Janela pequena demais | médio, no centro da janela | só texto: o aviso de antes e o tamanho atual |

**Estatísticas das telas finais:**
- os pontos;
- o tempo resistido;
- Perfeitos, Bons e Erros;
- o maior combo;
- a última lição de Schkoppe, ou "Schkoppe não chegou a tirar lição." se ele não chegou a aprender.

A música continua tocando na tela final, como antes. Ao voltar ao menu, ela some no fade curto, porque não toca no menu.

**Regras dos folhetos da partida:**
- **Lugar:** um varal fixo logo abaixo de H/3, no terço central do campo. O pregador também fica abaixo de H/3.
- **Entrada e saída:** a folha desce a partir do barbante, e nada é desenhado acima dele (decisão do autor). Ao sair, sobe de volta para trás do barbante.
- **Duração:** 1,9 s no total, sendo 0,35 s para entrar, o balanço e 0,35 s para sair.
- **Em fila, com prioridade do evento:** o aviso do evento entra na hora. O do trecho vem antes, se couber, ou logo depois do evento. Nunca um por cima do outro.
  - Exemplo: a mata1 começa em 45 s; um evento que comece em 45 s tem o aviso em 45 s, e o da mata1 vai para 47 s.
- **Teclas:** os avisos não roubam nenhuma tecla.
- **Pausa:** os avisos dependem do tempo de jogo, então a pausa congela o folheto.

**Telas e transições:**
- **Relógio:** as telas grandes andam num relógio de tempo real, que continua na pausa.
- **Troca de tela:** a anterior sai enquanto a nova entra.
  - Continuar: a pausa sobe.
  - Reiniciar e Começar: a tela atual é puxada para o lado e o EMBOSCADA! desce.
- **Fundo:** atrás de menu, pausa e telas finais há um véu chapado de papel sombra, sem gradiente.

**Menus pelo teclado e pelo mouse** (`src/game/menus.js`, sem DOM e testável):
- `↑ ↓` (ou `W S`) trocam a opção, e `Enter` confirma.
- `Espaço` começa a batalha no menu e joga de novo nas telas finais; na pausa, confirma a opção marcada.
- Passar o mouse marca a opção, e clicar confirma.
- **Voltar ao menu** (`game.toMenu()`) só muda a tela. Há teste de que a partida seguinte, com a mesma semente, sai idêntica.

## Testes

- `npm test`: 109 de 109. A tabela do `npm run bots` saiu idêntica à do último commit.
- **Novos, em `tests/folhetos.test.js`:**
  - **Faixa de entrada:** nas 4 resoluções e ao longo de toda a animação, nenhum folheto da partida (os 6 trechos e os 4 eventos) cobre a faixa de entrada. A folha girada fica abaixo de H/3, dentro do campo e acima da linha de impacto. O pregador também fica abaixo de H/3 e de onde as ameaças entram.
  - **Duração:** cada folheto da partida dura no máximo 2 s. No fim, a folha já subiu.
  - **Fila:** trecho e evento nunca se sobrepõem, em 300 agendas sorteadas e numa agenda com eventos colados em trechos. Nenhum aviso some.
  - **Teclado:** os menus funcionam pelo teclado no menu inicial, na pausa e nas telas finais. Durante a partida, nenhum menu pega tecla.
  - **Voltar ao menu:** não muda a partida seguinte.
  - **Mouse:** o clique acerta a opção com a folha girada.
  - **Nada redesenhado por quadro:** duas partidas inteiras, desenhadas quadro a quadro (menu, largada, avisos, pausa, tela final), não convertem sprites. Na segunda, só a folha da tela final é nova, porque o resultado muda. O menu parado não desenha nenhuma folha.
  - **Textos:** todos os textos das folhas (inclusive com 999.999 pontos e a lição mais longa) cabem na folha e têm 13 px ou mais, nas 4 resoluções.
- **Atualizados:**
  - o teste de paleta passou a cobrir os folhetos;
  - o teste de conversão única passou a contar as xilogravuras;
  - o teste de layout não checa mais as faixas antigas, e o da janela pequena agora lê o texto da folha.
- **No Chromium de verdade:**
  - os menus funcionaram pelo teclado e pelo mouse: Música, Começar, P, clique em Reiniciar, P e Espaço;
  - o console ficou vazio em todas as capturas (`console.json`).

## Lista de verificação (seção 12)

- [x] **Teste de silhueta:** os terços e os inimigos dentro das xilogravuras são os sprites aprovados. Nesta etapa não houve sprite de jogo novo.
- [x] **As 7 regras de representação.**
  - Os três povos e os holandeses têm o mesmo tratamento nas xilogravuras: figurinhas de perfil esquemáticas, distinguidas pelo que levam na cabeça, pela arma e pela cor de destaque.
  - A vitória traz os três líderes lado a lado, com os mesmos retratos aprovados.
  - A falsa memória mistura os terços sem caricatura, só fora de formação.
- [x] **Só cores da paleta, e o laranja só no inimigo.** O teste de paleta cobre os SVGs novos e os arquivos dos folhetos. O laranja aparece na coluna holandesa do EMBOSCADA! e nos holandeses das montagens.
- [x] **Nenhum texto abaixo de 13 px, nenhum texto saindo do bloco.** Há teste para as folhas, nas 4 resoluções, com os textos mais longos.
- [x] **Nada cobre a faixa de entrada das ameaças durante a partida.** Há teste nas 4 resoluções, ao longo de toda a animação.
- [x] **60 quadros por segundo, sem filtros de canvas, com sprites pré-convertidos.**
  - As folhas são imagens prontas, e por quadro só há rotação e posição.
  - As xilogravuras são convertidas uma vez por tamanho.
  - Há teste de que nada é convertido nem redesenhado por quadro.
- [x] **Testes e bots com os mesmos números.**
- [x] **Fontes locais.** O EB Garamond, que agora aparece nas estatísticas, também é esperado antes do primeiro quadro. O console ficou vazio.

## Entregas (`docs/capturas/estetica-4/`)

| O quê | Arquivos |
|---|---|
| Menu, largada, pausa e telas finais | `menu-*`, `largada-emboscada-*`, `pausa-*`, `vitoria-*`, `falsa-*`, `memoria-*` (1366×768 e 1920×1080) |
| Avisos de trecho | `aviso-trecho-{boqueirao,campo,mata1,mangue,mata2,recife}-*` |
| Avisos de evento | `aviso-{sol,mercenarios,fumaca,schkoppe}-*` |
| Janela pequena demais | `janela-pequena-960x580.png`, `janela-pequena-800x500.png` |
| EMBOSCADA! balançando | `emboscada-sequencia.png` (e `emboscada.gif`, só no disco) |
| Aviso de trecho durante a partida (entrada no campo aberto) | `aviso-trecho-sequencia.png` (e o GIF, só no disco) |
| Última ameaça até a tela de vitória | `vitoria-sequencia.png` (e o GIF, só no disco) |
| Quadros das tiras, em tamanho cheio (os outros ficam só no GIF) | `quadros/` |
| Console | `console.json` (vazio) |

## Decisões do autor na aprovação

1. **Sem o arquivo da música:** o menu esconde a opção "Música" e o "M música" do rodapé. Fica só "Começar a batalha".
2. **Folheto grande sempre no campo central:**
   - a folha grande tem no máximo 84% da largura do campo;
   - o impulso do balanço de cada folha é calculado para que os cantos girados nunca passem da borda do campo, nem no pico;
   - as telas grandes são recortadas no campo, então a saída para o lado some na borda, sem passar por cima dos painéis;
   - há teste nas 4 resoluções, com as 6 telas e os dois sentidos do balanço.
3. **Evento com prioridade:** o aviso do evento entra exatamente no início do evento. O aviso do trecho ocupa o primeiro intervalo livre; se encostar num evento, vai para depois dele.
4. **GIFs fora do Git:** `docs/capturas/**/*.gif` está no `.gitignore`, e os GIFs das etapas 1 a 3 saíram do índice. No disco, continuam onde estavam. No repositório, ficam só os PNGs.

A xilogravura do EMBOSCADA! foi refeita: a da etapa 1 mostrava a tropa escondida no mato, e a nova mostra a tropa surgindo da encosta sobre a coluna holandesa. A prancha VIII do catálogo usa a nova.
