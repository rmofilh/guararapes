---
name: arte-guararapes
description: Guia visual e processo da estética do jogo Guararapes · Hopfield (cordel e xilogravura, Pernambuco 1648). Use em qualquer tarefa que desenhe, anime ou altere a aparência do jogo, da interface ou da apresentação.
---

# Arte de Guararapes: guia visual e processo

Este guia define **como o jogo deve parecer** e **como trabalhar na estética**. Ele vale para personagens, cenários, animações, telas, painéis e a apresentação embutida. As decisões aqui já foram aprovadas pelo autor. Não as mude por conta própria: se algo não estiver coberto ou parecer impossível, pare e pergunte.

**Regra de ouro:** a estética nunca altera a rede, as regras, os tempos ou o balanceamento. Tudo aqui é uma camada de desenho por cima da lógica. A suíte de testes e os bots têm que continuar passando sem nenhuma mudança nos números.

---

## 1. Conceito: a batalha recontada como cordel

O jogo se apresenta como uma **xilogravura de cordel nordestino**. A xilogravura é a arte gráfica de Pernambuco (Bezerros, Caruaru, J. Borges).

- O cordel veio séculos depois de 1648. É uma **lente**, não uma reconstituição: "a peleja de Guararapes contada à maneira do cordel".
- O cordel é **só visual**. Não há textos rimados.
- **Linguagem visual:**
  - traço preto grosso e entalhado;
  - superfícies chapadas, sem gradientes;
  - hachuras e riscos de goiva como textura;
  - papel como fundo;
  - poucas cores fortes.
- **O que evitar:** visual genérico de "jogo de navegador", neon, gradientes brilhantes, sombras suaves, ícones de biblioteca e emoji.

## 2. Paleta

| Nome | Hex | Uso |
|---|---|---|
| tinta | `#1E1A16` | todo contorno, texto, entalhe |
| papel | `#EFE3C8` | fundo base, folhetos |
| papel sombra | `#E6D8B8` | painéis, algodão cru, meias |
| urucum | `#B8321F` | destaque do terço de Camarão; perigo e erro |
| ocre | `#D9A441` | destaque do terço de Henrique Dias; "Perfeito", combos, ouro |
| anil | `#2C5A73` | destaque do terço de Vidal; peso negativo no mapa de W |
| mata | `#2F5D3A` | vegetação, sucesso |
| couro | `#8B5A2B` | gibões, cabos, coronhas |
| terra vermelha | `#A4532F` | chão do Boqueirão |
| lama | `#5E4A36` | mangue |
| laranja da WIC | `#E07A1F` | **exclusivo do inimigo**: faixas, bandeiras, Schkoppe |
| couro claro | `#C9A46A` | colete de couro holandês |
| aço | `#A3A39C` | morriões, lâminas, canos |
| bronze | `#B0813A` | **exclusivo do canhão da artilharia** |

- O laranja **nunca** aparece do lado da nossa tropa.
- O urucum nas **barras** de "Erro" e "falsa memória" é aceitável, porque é a cor do perigo.
- Cada **terço** é identificado pela **cor de destaque** (faixa, penas, bandoleira), **nunca pela cor da pele**.

### Tons de pele (variam dentro de cada grupo)

| Grupo | Tons |
|---|---|
| Terço de Vidal (luso-brasileiros e mestiços) | `#D9AE8E` `#C89B7B` `#B07F5E` `#A87556` |
| Terço de Henrique Dias | `#6B4530` `#5C3A28` `#4A2E22` `#3E271D` |
| Terço de Camarão (potiguaras) | `#A06B47` `#9B6644` `#8A5A3C` `#7A4E33` |
| Holandeses (WIC) | `#F0C8A8` `#E2B89A` `#D4A383` |

Cada soldado sorteia um tom do seu grupo e o mantém pela partida inteira.

## 3. Tipografia

- **IM Fell English** (regular e itálico) para títulos, folhetos, nomes de trecho, eventos e cartões de ordem. Ela reproduz tipos de impressão do século XVII.
- **EB Garamond** para os textos menores dos painéis.
- **Números do placar e dos gráficos** (tempo, pontos, porcentagens, m, energia) precisam de **largura fixa**, para não "dançarem". Se a fonte não tiver algarismos tabulares no canvas, desenhe dígito a dígito em caixas de largura fixa.
- **Os números saem sempre em EB Garamond** (decisão do autor, etapa 5): os algarismos padrão dela são modernos (lining) e tabulares. Os da IM Fell são antigos: o "1" parece um "I", e "1:13" se lê "I:I3". A IM Fell continua nos títulos; quando um título tem números (como "100 × 100"), só os algarismos saem em EB Garamond.
- **Baixe os arquivos `.woff2` para `assets/fonts/`** e carregue com `@font-face`. O jogo não pode depender da internet para as fontes. Espere `document.fonts.load(...)` antes do primeiro quadro.
- Tamanho mínimo de texto: 13 px na resolução real.

## 4. Câmera e perspectiva: oblíqua

- **O cenário é visto de cima** e rola de cima para baixo (a tropa avança para o topo).
- **Os personagens aparecem em pé**, levemente vistos de cima, como na maioria dos jogos 2D de visão superior.
- **A nossa tropa aparece de costas:** a câmera vem atrás dela na caçada.
- **Os holandeses aparecem de frente,** vindo na nossa direção.
- **Ordem de desenho:** as fileiras de cima (mais longe) são desenhadas primeiro, e as de baixo por cima delas, o que dá profundidade de multidão. Cada soldado pode ultrapassar a altura da própria célula para cima.

## 5. Personagens

O formato de trabalho é este:
- cada sprite é um **arquivo SVG** separado em `assets/sprites/`;
- cada um é **convertido uma vez**, na carga, para imagens prontas (canvas fora da tela), uma para cada combinação de sprite e tom de pele;
- nunca converta SVG a cada quadro.

**Acabamento de xilogravura** (decisão do autor, etapa 2). Entra na mesma conversão única, nunca por quadro (`src/art/sprites.js`):
- contorno levemente irregular (deslocamento suave do traço);
- textura de goiva e grão sobre as áreas de cor;
- hachuras diagonais no lado da sombra (luz do alto à esquerda);
- **contorno fino de papel** (~1 px na resolução real) em volta de cada soldado e inimigo, para destacar a figura em chão escuro.

**Tamanhos de referência:**
- soldado da tropa: desenhado **maior que a célula**, sobrepondo levemente os vizinhos. **Escala G** (decisão do autor, etapa 2; `TROPA` em `src/render/layout.js`):
  - soldado ≈ 1,6 × a célula;
  - grade ~25% mais larga e ~17,5% mais alta que a original, para as fileiras não se espremerem;
  - os tempos das ameaças não mudam; a tropa inteira cabe no campo e fica longe da faixa de entrada nas 4 resoluções testadas;
- inimigo: ~1,5 vez o soldado; a artilharia, maior, na mesma escala;
- retratos: 100 a 140 px **nos folhetos**. Nos painéis, eles são menores (decisão do autor, etapa 5): ~54 px de largura nos cartões de ordem e ~34 px no do Schkoppe, em 1366×768.

**Nesse tamanho, quem lê é a silhueta.** Cada personagem precisa ser reconhecível só pelo contorno: o que está na cabeça, a arma e a cor de destaque.

### 5.1 A nossa tropa (de costas): um terço por formação

O terço desenhado em cada célula é **sempre o da ordem ativa**. Na troca de formação, a tropa vira o terço da nova ordem. Os povos **não se misturam** nesta versão.

| Tecla · formação | Terço | Silhueta de costas |
|---|---|---|
| A · linha de tiro | **Vidal de Negreiros**: luso-brasileiros e mestiços | chapéu de aba larga; gibão de couro; **bandoleira cruzada nas costas** com cargas ocre; faixa anil na cintura; cano da **espingarda** apontando para cima, sobre o ombro; calção e meias |
| S · cunha de assalto | **Henrique Dias**: soldados negros, libertos e escravizados | chapéu de copa com aba; **camisa de algodão cru**; faixa ocre; **facão erguido** na mão direita; calças escuras |
| D · ordem dispersa | **Camarão**: guerreiros potiguaras | cabelo preto em cuia, chapado, com um só brilho de entalhe; **pequeno diadema de penas** (urucum e ocre); **pintura de jenipapo** nas costas (traços curvos e pontos, padrão genérico); tanga; **arco erguido** na mão esquerda |

**Decisões do autor (etapa 2):**
- **Calçados:** Vidal e Henrique Dias usam o mesmo sapato escuro, e Camarão vai descalço.
- **Acréscimos aprovados:** fita ocre no chapéu de Henrique Dias e cordão de urucum na cintura de Camarão.
- **Jenipapo:** padrões genéricos, que não copiam nenhum grafismo específico dos potiguaras. Evite riscos retos e paralelos, que lembram armadura; no cabelo, evite riscos verticais, que lembram a viseira de um elmo.
- **Cabelo grisalho:** em ~10 a 15% dos soldados (12 de 100), na mesma proporção nos três terços. É sorteado por soldado e fica fixo pela partida, na cor `aço` da paleta.

### 5.2 O inimigo (de frente): a WIC

Todos os holandeses têm o **padrão europeu**: capacete de ferro (morrião), colete de couro e **faixa laranja** cruzada no peito.

| Tipo | Vencido por | Silhueta de frente |
|---|---|---|
| Mosqueteiro | facão (S) | morrião com crista; colete de couro claro; faixa laranja; **mosquete no ombro e forquilha** na outra mão; botas |
| Granadeiro | espingarda (A) | morrião; colete; **bolsa de granadas** a tiracolo; **granada com pavio aceso** erguida |
| Artilharia | arco (D) | **canhão de bronze** (cor `bronze` da paleta) num reparo de madeira, com dois artilheiros atrás; fumaça na boca do canhão ao disparar |

Nos rótulos, use os nomes dos inimigos (mosqueteiros, granadeiros, artilharia).

### 5.3 Retratos (bustos em xilogravura)

- **Cartões de ordem:** um retrato de cada líder (Vidal, Henrique Dias, Camarão), com a mesma moldura e o mesmo tratamento para os três.
- **Sigismund von Schkoppe:** chapéu de aba larga com pluma, gola de renda branca, faixa laranja, bigode. Aparece no evento "Ordem de Schkoppe" e no painel do LVQ.
- **Decisões do autor (etapa 2):**
  - cada líder aparece com a sua arma no retrato: o cano da espingarda (Vidal), o facão (Henrique Dias) e o arco (Camarão);
  - no retrato de Vidal, o anil vai na fita do chapéu;
  - Schkoppe tem a pluma branca (papel) e a moldura com um filete laranja interno, que marca o lado inimigo.
- São **representações de época**, não retratos fiéis. Não invente marcas pessoais (cicatrizes, mutilações, traços específicos).

## 6. Regras de representação (não negociáveis)

1. **Mesma dignidade e mesmo nível de detalhe** para os três povos e para o inimigo. Ninguém é caricato, cômico ou servil.
2. **O que distingue os grupos é vestimenta, armas e adornos.** A pele não basta e não serve como código.
3. **Os rostos são simples e iguais em tratamento** para todos: nenhum traço físico exagerado. De costas, nem há rosto.
4. **Potiguaras não usam o cocar das planícies norte-americanas** (de outro povo e de outro continente). Use o diadema pequeno de penas, a pintura de urucum e jenipapo e o arco.
5. **Postura de soldado** para todos, firme e em ação.
6. **Variedade dentro dos grupos:** tons de pele e, quando couber, idades diferentes. As notas do projeto falam de "diversas faixas etárias". Na tropa, a idade aparece no cabelo grisalho (seção 5.1).
7. **Na dúvida sobre um detalhe cultural, pergunte.** Não invente.

## 7. Animação (só desenho, nunca a rede)

**Nossa tropa:**
- **Balanço parado:** cada soldado sobe e desce de 1 a 3 px, com leve inclinação de ±3°, em ritmo próprio (fase e duração sorteadas).
- **Agitação:** a cada fração de segundo, alguns soldados sorteados dão um pulinho de 4 a 9 px. **A amplitude da agitação cresce com o ruído da rede:** tropa tensa, tropa agitada.

**Transições ligadas à rede:**
- A camada de desenho escuta cada **atualização de neurônio** (exponha um evento no `hopfield.js` **sem mudar a lógica**).
  - Um neurônio que vai de +1 para −1 faz o soldado **pular e sumir** (sobe, encolhe, desaparece, em ~340 ms).
  - Um neurônio que vai de −1 para +1 faz o soldado **cair pulando** no lugar (entra pequeno do alto, quica, ~380 ms).
- Na **troca de ordem**, os soldados que continuam em campo **giram no eixo vertical** (achatam até 0), trocam para o terço novo e voltam com um quique, em ~370 ms no total.
- O ritmo das transições é o próprio ritmo assíncrono da rede. Isso vira uma visualização da dinâmica na apresentação.

**Golpes e notas:**
- **Golpe:** os soldados atingidos piscam e são arremessados. Poeira e fumaça em espirais de xilogravura no ponto de impacto, e tremor de tela no "Erro".
- **Notas** (Perfeito, Bom, Erro) aparecem como **carimbos** entalhados que batem no campo e somem. São **só de tinta, sem fundo de papel** (Perfeito em ocre, Bom em mata, Erro em urucum), decisão do autor na etapa 2. O contorno é de **tinta de 2 px, com o de papel de 1 px por fora**, em todos os chãos (decisão do autor, etapa 3): sem ele, o ocre do "Perfeito" some no calçamento claro de Recife.

**Inimigos:**
- marcham com balanço;
- o mosqueteiro levanta a arma perto do impacto e aponta. No quadro de mira, o cano e a boca da arma são exagerados para ler no tamanho real; no tiro, um **clarão** entalhado (estrela de raios em ocre e urucum, miolo de papel) sai da boca, com um sopro de fumaça (decisão do autor, etapa 2);
- a granada solta faíscas;
- o canhão recua com fumaça.

**Desempenho:** 60 quadros por segundo em PC modesto. Nada de filtros de canvas (blur, sombras). As texturas e hachuras são pré-desenhadas.

Como o jogo se protege sozinho (etapa 3):
- **Três camadas de canvas:**
  - a **base**, com os painéis, onde cada bloco só é redesenhado quando muda o que ele mostra;
  - o **campo**, redesenhado a todo quadro;
  - as **telas**, por cima.

  O tremor do golpe move as três pelo CSS, sem redesenhar nada.
- **O que não muda é imagem pronta:** faixas de cenário, copas, molduras dos painéis e sprites.
- **Qualidade automática** (`src/render/qualidade.js`). O jogo mede o trabalho de cada quadro e o intervalo entre quadros.
  - **Desce um nível** se, em 2 s, o p95 passa de 14 ms ou mais de 10% dos quadros atrasam.
  - **Sobe um nível** depois de 5 s folgados.
  - **Os níveis:**
    - **1:** menos lascas, poeira e fumaça;
    - **2:** campo com 0,75 × os pixels, ampliado pela tela;
    - **3:** os soldados parados só sobem e descem.
  - `#qualidade=N` fixa o nível.
  - A qualidade nunca toca na rede, nas regras, nos tempos nem no sorteio da partida.

Referência de comportamento: `references/tropa-animada.html` (abra no navegador e use os botões). Ela é um **rascunho de direção**: a qualidade final deve superá-la.

## 8. Folhetos pendurados: todas as mensagens de tela

Toda mensagem é um **folheto de cordel preso num barbante**, a mesma peça em todo o jogo:
- folha de papel com borda irregular;
- uma xilogravura no alto;
- título em IM Fell e uma linha de subtítulo.

**Comportamento:**
- O folheto entra descendo e **balança como pêndulo amortecido** no barbante.
- Ao sair, sobe ou é puxado para o lado.

**Usos:**

| Mensagem | Tamanho e posição |
|---|---|
| EMBOSCADA! (largada) | grande, ocupando o centro |
| Nome do trecho | pequeno |
| Evento | pequeno, com a xilogravura do evento |
| Pausa | grande |
| Vitória e as duas derrotas | grande |

**Durante a partida** (regra nova, correção C1 do autor), os avisos de trecho e de evento:
- ficam **pendurados no barbante rente ao topo do campo**, logo abaixo da barra de progresso;
- têm cerca de **60% do tamanho da etapa 4**, e a folha nunca desce além do quarto de cima do campo;
- ficam **translúcidos (30%)** enquanto uma ameaça desenhada passa por baixo deles e voltam ao normal quando ela sai (as ameaças escondidas na mata não contam);
- duram no máximo **1,6 s** e entram em fila, com o **evento tendo prioridade**;
- mostram, no trecho, o ícone, o nome e "Trecho N de 6"; no evento, o ícone e o nome. A descrição do evento fica no painel do Schkoppe (decisão do autor).

Antes, eles ficavam no terço central e nunca cobriam a faixa de cima; no meio do campo, atrapalhavam ver o que vinha, principalmente na mata.

A **apresentação embutida** (etapa futura) usará o mesmo folheto como slide.

Como foi feito (etapa 4):
- **Uma peça só** (`src/art/folheto.js`), genérica: ilustração, título, subtítulo, conteúdo opcional (estatísticas, teclas) e opções de menu.
  - A folha é desenhada **uma vez** numa imagem pronta, uma por opção marcada.
  - Por quadro, só o barbante, a rotação e a posição.
- **O balanço** é um pêndulo amortecido em forma fechada: a pose é função pura do tempo, então a pausa congela o folheto e as capturas saem iguais.
- **Telas grandes** (menu, largada, pausa, finais): ficam penduradas num barbante que atravessa o campo, logo abaixo da faixa da rota. Atrás delas há um véu chapado de papel sombra.
  - Quando a tela troca, a anterior sobe ou é puxada para o lado.
- **Avisos da partida** (trecho e evento): na etapa 4, num varal logo abaixo de H/3; depois da correção C1, no varal rente ao topo (veja acima).
  - O folheto **desce a partir do barbante** e nada é desenhado acima dele (decisão do autor).
  - Nomes longos (como "Boqueirão dos Guararapes") quebram em duas linhas, em vez de ficar abaixo de 13 px.
  - Não roubam teclas.
- **Menus** (decisão do autor):
  - menu inicial: **Começar a batalha**, **Apresentação** e **Música: ligada/desligada**;
  - pausa: **Continuar**, **Reiniciar** e **Menu inicial** (o Menu inicial entrou depois da apresentação: antes, só terminando a partida se voltava ao menu);
  - telas finais: **Jogar de novo** e **Menu inicial**.

  Funcionam com ↑ ↓ (ou W S), Enter, Espaço e o mouse; o clique acerta a opção mesmo com a folha girada. A opção marcada fica em urucum, com losangos e um sublinhado entalhado.
  - **Sem o arquivo da música** (aprovação da etapa 4): o menu não mostra a opção "Música" nem a tecla M.
- **Folhas grandes no campo central** (aprovação da etapa 4):
  - têm no máximo 84% da largura do campo;
  - o balanço de cada uma é calculado para os cantos girados nunca passarem da borda do campo, nem no pico;
  - são recortadas no campo, então a saída para o lado some na borda.
- **O evento tem prioridade** (aprovação da etapa 4): o aviso do evento entra na hora. O do trecho vem antes, se couber, ou logo depois do evento.
- **Xilogravuras** (`tools/arte-folhetos.py` e montagens feitas uma vez com os sprites aprovados):
  - menu inicial: a capa com os terços contra a linha da WIC;
  - EMBOSCADA!: a tropa surgindo da encosta sobre a coluna holandesa;
  - um ícone por trecho: morro, cana, copa, raízes de mangue, casario;
  - eventos: o sol de cordel, os holandeses fugindo, a fumaça em espiral e o retrato de Schkoppe;
  - pausa: um tambor;
  - vitória: os três líderes juntos;
  - falsa memória: os terços misturados;
  - memória apagada: uma página com a tinta sumindo, e a própria folha com a tinta gasta.

**Capturas:** os GIFs das entregas não vão para o Git (`docs/capturas/**/*.gif` no `.gitignore`). As sequências de quadros em PNG vão.

## 9. Cenários por trecho

Os cenários são vistos de cima, com textura de xilogravura (hachuras, riscos de goiva) e rolagem contínua. Entre um trecho e outro há uma faixa de transição; nada muda de repente.

Como foi feito (etapa 3):
- **Faixas prontas:** cada cenário é uma faixa vertical que se repete sem emenda (`cenario-*.svg`, gerados por `tools/arte-cenarios.py`), convertida uma vez na largura do campo.
- **Faixa central calma:** de 24% a 76% da largura, por baixo das pistas. Os elementos grandes (encostas, canaviais, troncos, raízes, casario) ficam só nos 24% de cada borda.
- **O chão vive no espaço da rota:** o trecho sob a tropa é sempre o trecho das regras, e o próximo entra pelo alto antes de a tropa chegar nele.
  - **Âncora no fundo da tropa** (correção C3, decisão do autor): no instante em que o trecho muda, a borda entalhada já passou a tropa inteira. Antes, ancorada no centro, o chão velho (o verde da mata) ficava ~1,2 s sob as fileiras de trás. Efeito colateral aceito: o próximo chão aparece no alto um pouco mais cedo.
- **Velocidade do chão:** 60 px por unidade de distância (`SCROLL`, decisão do autor na etapa 3; era 34). O próximo trecho aparece no alto só ~10 unidades antes, e o chão continua bem mais lento que as ameaças. Para a mata não aparecer antes das copas, **acelere o chão; nunca ponha copas de enfeite**: a área coberta é só a da regra de visibilidade.
- **Transição:** uma borda entalhada irregular, com um traço de goiva em tinta, fixa no chão.
- **Mata:** as copas cobrem **exatamente** a área da folhagem de antes, porque a regra de visibilidade não pode mudar.
  - **Saída antes do fim** (correção C3): as copas somem por completo até o fim do trecho de mata (o fade fica em `[to − 0,6 s, to]`, não depois). Nesse último 0,6 s não existe ameaça escondida, porque a janela visível da mata é de pelo menos 1 s.
  - **Franja sem faixa chapada** (correção C2): a linha de copas cortadas vinha dos retângulos chapados da franja (`copa-borda.svg`), não da emenda do ladrilho. A franja agora tem duas fileiras de copas, sem retângulo: a de trás atravessa a linha onde o ladrilho termina e a esconde, e a da frente faz o recorte de baixo.
- **Canavial:** cana vista de cima, com colmos retos e segmentados (nós em tinta) e folhas longas e finas caindo em arco para os lados. Nada de folhas em "V", que lembram pinheiral (decisão do autor, etapa 3).
- **Recife:** o chão de Recife é escolhido pelo trecho (na rota, o terreno dele é `campo`).
  - O centro é calmo como nos outros trechos: pedras pequenas de baixo contraste sob as pistas. O casario, a água do canal e os detalhes ficam nas bordas, e a ponte cruza a rua no mesmo tom (decisão do autor, etapa 3).
  - Depois do fim da rota vem o mar, com navios e flâmula esquemáticos, aprovados assim.
- **Linha de impacto:** tracejado de tinta com contorno de papel (decisão do autor, etapa 3).

| Trecho | Cenário |
|---|---|
| Boqueirão | terra vermelha, capim seco, pedras; as encostas do morro estreitando o campo nas bordas |
| Campo aberto | **canavial** em fileiras (o açúcar, razão da guerra), trilhas de terra |
| Mata fechada | **copas entalhadas** sobrepostas cobrindo o alto do campo, troncos e cipós nas bordas |
| Mangue | lama, poças, **raízes de mangue** em arco, caranguejos que fogem da tropa |
| Chegada a Recife | casario holandês de frontões, pontes, o mar com navios ao fundo no alto do campo |

**Eventos:**
- **Sol escaldante:** um **sol de cordel** (raios triangulares) num canto do campo e uma luz quente sobre a cena.
  - O sol, em ocre e urucum e sem rosto, fica no canto de cima à esquerda, na margem, girando devagar.
  - A luz quente é ocre chapado em *multiply*, com alfa baixo.
- **Fumaça de pólvora:** nuvens em espirais de xilogravura e um véu leve de papel sombra, por baixo das ameaças. O vulto (tinta, com "?") aparece o tempo todo e o tipo só no fim, como a regra manda.
- **Mercenários fogem:** alguns vultos holandeses correndo para fora do campo.
  - São holandeses de perfil, com morrião, colete e faixa laranja, sem a arma.
  - Saem em pares da beira das pistas e correm pela margem até sair do campo.
- **Ordem de Schkoppe:** no campo, uma flâmula laranja discreta num mastro, no canto de cima à direita. O folheto traz o retrato dele (etapa 4).

## 10. Painéis laterais

- Fundo em papel impresso, com **vinhetas de xilogravura** nas cantoneiras e filetes nas bordas.
- Títulos em IM Fell.
- **Os gráficos continuam limpos e legíveis**, porque são a parte técnica da apresentação: linhas nítidas e cores da paleta.
- **Mapa de calor de W:** urucum para positivo e anil para negativo, sobre papel.
- **Gráfico de m:** uma cor de destaque por terço (anil, ocre, urucum).
- **Cartões de ordem:** o retrato do líder, a miniatura da formação e a tecla como um **carimbo**.
- **Painel do Schkoppe:** o retrato dele pequeno, com as barras em laranja da WIC.

Como foi feito (etapa 5):
- **Moldura:** papel, filete duplo de tinta e a mesma vinheta nas quatro cantoneiras (losango entalhado e duas folhinhas), pronta numa imagem por tamanho de bloco.
- **Tipografia e números:**
  - títulos e números grandes em IM Fell; textos em EB Garamond; nenhum texto abaixo de 13 px;
  - todos os números (tempo, pontos, %, m, energia, estatísticas) em **EB Garamond, com algarismos modernos e largura fixa**: cada algarismo numa caixa da largura do "0" (`numeroFixo`, fonte `fN`);
- **Barras entalhadas:** papel, preenchimento chapado, entalhes a cada 10% e contorno de tinta.
  - O ruído marca a zona de perigo (acima de 30%) com hachura de urucum e um entalhe no limiar.
  - A memória marca a zona abaixo de 50%.
- **Ordens:** cada cartão traz o retrato do líder, a tecla como carimbo no canto do retrato, a miniatura e a barra de m na cor do terço, a arma, o líder e o inimigo que vence. O ativo tem fundo e filete duplo na cor do terço.
- **Gráficos limpos:** caixa de papel com filete de tinta e linhas nítidas.
  - m(t): uma linha por terço, nas cores dos terços, com a ativa mais grossa e por cima.
  - Energia: a linha em tinta, e o valor atual na linha do título, nunca sobre o gráfico.
- **Cores dos painéis:**
  - W: urucum para positivo e anil para negativo, sobre papel;
  - Schkoppe: as barras em laranja da WIC (a maior cheia, as outras em laranja claro);
  - a legenda do gráfico de m com amostras nas cores dos terços e o texto em tinta (aprovado pelo autor);
  - o combo numa placa ocre com texto de tinta, porque texto ocre sobre papel não se lê (aprovado pelo autor);
  - na prontidão e no ruído, a porcentagem fica à direita da barra, e o rótulo ocupa a linha toda (aprovado pelo autor);
  - os rótulos da barra de progresso ("Boqueirão", "Recife") também respeitam os 13 px (aprovado pelo autor);
  - a tela cheia é um botão-carimbo.
- **Sem custo novo por quadro:** os blocos continuam redesenhados só quando a sua entrada muda. Os retratos são convertidos uma vez por tamanho, e a entrada do bloco registra se já estão prontos.

## 11. Processo de trabalho

1. **Catálogo:** crie e mantenha uma página de catálogo (por exemplo `catalogo.html` ou `#catalogo`) que mostre:
   - todos os sprites em tamanho grande e em **tamanho real de jogo**, sobre o fundo de cada trecho;
   - os folhetos, a paleta e as fontes.
2. **Etapas com aprovação.** Ao fim de cada uma, **pare e peça a aprovação do autor**:
   1. Prova de estilo: só o catálogo (3 terços de costas, 3 inimigos de frente, 4 retratos, 1 folheto, paleta, fontes).
   2. Tropa e inimigos dentro do jogo, com as animações.
   3. Cenários dos trechos e efeitos dos eventos.
   4. Folhetos e telas.
   5. Painéis laterais.
   6. Polimento.
3. **Entrega de cada etapa:**
   - capturas em 1366×768 e 1920×1080;
   - uma sequência de quadros das animações;
   - a lista de verificação abaixo preenchida.

## 12. Lista de verificação (preencha a cada entrega)

- [ ] **Teste de silhueta:** numa captura convertida para tons de cinza, no tamanho real do jogo, os 3 terços e os 3 inimigos são distinguíveis entre si.
- [ ] As 7 regras de representação foram cumpridas.
- [ ] Só cores da paleta, e o laranja aparece só no inimigo.
- [ ] Nenhum texto abaixo de 13 px e nenhum texto saindo do seu bloco.
- [ ] Nada cobre a faixa de entrada das ameaças durante a partida. Desde a correção C1, os avisos ficam no alto, mas translúcidos enquanto uma ameaça passa por baixo.
- [ ] 60 quadros por segundo, sem filtros de canvas, com sprites pré-convertidos.
- [ ] Suíte de testes e bots passando, com os mesmos números.
- [ ] Fontes carregadas localmente, sem depender da internet.

## 13. Proibido

- Imagens geradas por IA e pacotes genéricos de sprites.
- Emoji e ícones de bibliotecas no lugar de desenhos.
- Gradientes brilhantes, neon, blur e sombras suaves.
- Cocar das planícies, caricaturas e qualquer traço físico exagerado.
- Textos rimados.
- Qualquer mudança na rede, nas regras, nos tempos ou no balanceamento.

## Referências nesta pasta

- `references/personagens-frente.svg`: rascunho de direção dos três terços e do mosqueteiro, de frente, em xilogravura.
- `references/tropa-animada.html`: rascunho de direção da tropa de costas, das animações e da troca de terço.

São pontos de partida aprovados **na direção**, não na qualidade. O resultado final deve ser mais refinado do que eles.
