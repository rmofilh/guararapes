# Roteiro da apresentação · Guararapes

> Cópia do roteiro aprovado pelo autor (documento "Roteiro da apresentação · Guararapes"). É a fonte de verdade do conteúdo da apresentação embutida. Os trechos entre colchetes [ ] são pendências a preencher com dados reais do projeto.

A apresentação dura cerca de 13 minutos e meio: 10 e meio de folhetos, 2 e meio de partida jogada por um colega e meio minuto de encerramento. Sobra 1 minuto e meio para perguntas dentro dos 15.

## Visão geral

- **Formato:** o autor apresenta sozinho. Cada slide é um folheto de cordel dentro do próprio jogo. Navega-se com ← e →, e Espaço dispara a demonstração do folheto.
- **Fundamentar, não só apontar:** cada escolha de projeto vem com o porquê, e cada porquê vem com o efeito no jogo. Os folhetos técnicos têm duas partes a mais: **Por que** e **No jogo**.
- **Matemática equilibrada:** quatro fórmulas e dois algoritmos curtos, no formato do livro da disciplina (Silva, Spatti e Flauzino). Cada fórmula é explicada primeiro pela intuição.
- **O fio da história:** a tropa é uma memória. Ela guarda formações, se recompõe sozinha depois de cada golpe e, às vezes, lembra errado. O inimigo é outra rede, que aprende com os erros do jogador.
- **As demonstrações** usam a mesma rede do jogo, não animações de enfeite.

| # | Folheto | Tempo | Acumulado |
| --- | --- | --- | --- |
| 1 | Capa | 0:20 | 0:20 |
| 2 | O desafio e a escolha das redes | 0:45 | 1:05 |
| 3 | A história I: o açúcar e a insurreição | 0:50 | 1:55 |
| 4 | A história II: a emboscada vira jogo | 0:50 | 2:45 |
| 5 | Memória associativa | 0:40 | 3:25 |
| 6 | Arquitetura e representação | 1:00 | 4:25 |
| 7 | Regra de Hebb e as formações | 1:00 | 5:25 |
| 8 | Dinâmica, energia e o algoritmo da tropa | 1:20 | 6:45 |
| 9 | A ordem é o limiar b | 0:35 | 7:20 |
| 10 | Limites e as duas derrotas | 0:50 | 8:10 |
| 11 | LVQ: escolhas e funcionamento | 1:00 | 9:10 |
| 12 | O algoritmo de Schkoppe | 0:50 | 10:00 |
| 13 | Do conceito ao jogo e validação | 0:40 | 10:40 |
| 14 | Partida ao vivo | 2:30 | 13:10 |
| 15 | Encerramento | 0:25 | 13:35 |

Cada folheto tem **Na tela** (o texto curto do folheto), **Fala** (o que o autor diz) e **Demonstração** (o que a rede mostra ao vivo). Os técnicos têm também **Por que** (a fundamentação) e **No jogo** (onde isso aparece na partida). **Só o "Na tela" e a demonstração aparecem no jogo.** A Fala, o "Por que" e o "No jogo" são do apresentador.

## Abertura: folhetos 1 a 4

### 1. Capa · 0:20

- **Na tela:** Guararapes · uma rede de Hopfield em formação de batalha. Xilogravura dos três terços contra a linha holandesa.
- **Fala:** "Este é Guararapes, um jogo em que a tropa do jogador é uma rede neural. Em vez de explicar as redes com slides comuns, vou mostrar elas lutando."
- **Demonstração:** a tropa em formação, balançando atrás do folheto.

### 2. O desafio e a escolha das redes · 0:45

- **Na tela:** A tropa é uma rede de Hopfield. O comandante inimigo é uma rede LVQ.
- **Fala:** "O trabalho pedia uma aplicação de redes neurais, e eu quis que a rede fosse a própria mecânica do jogo. Entre as redes da disciplina, a Hopfield é a única com atratores: estados para onde ela volta sozinha depois de ser perturbada. Uma tropa que se reorganiza depois de cada golpe é exatamente isso. Para o inimigo, eu precisava de uma rede que aprendesse durante a partida a partir de exemplos rotulados. A LVQ faz isso: classifica situações por protótipos e se ajusta a cada exemplo."
- **Por que não as outras:**
  - **RBF:** aproxima funções; não tem um estado próprio que se recompõe.
  - **Kohonen e ART:** agrupam sem rótulo. Não usariam a informação mais valiosa do jogo, que é saber se um ataque funcionou.
  - **Counter-propagation:** depende de um treino prévio com dados que o jogo não tem antes da partida.
- **Demonstração:** nenhuma.

### 3. A história I: o açúcar e a insurreição · 0:50

- **Na tela:** 1630: a WIC invade Pernambuco pelo açúcar. 1644: Nassau é demitido; vêm impostos, confiscos e perseguições. 1645: começa a Insurreição Pernambucana.
- **Fala:** "No século XVII, Pernambuco era o maior polo de açúcar do mundo, o 'pó branco' da época. Em 1630, a Companhia das Índias Ocidentais, a WIC, financiou a invasão para controlar os engenhos: Olinda foi incendiada e Recife ficou com os holandeses. Nassau fez pontes e obras, pensadas para a Companhia. Em 1644, a WIC o demitiu por gastar demais, e a administração endureceu: impostos, confiscos e perseguições religiosas. Em 1645 começa a Insurreição Pernambucana, com quatro líderes: João Fernandes Vieira, o articulador; André Vidal de Negreiros, o militar da disciplina tática; Filipe Camarão, chefe potiguar e mestre do combate na mata; e Henrique Dias, comandante do Terço dos Homens Pretos, que chamou o confronto de Guerra da Luz Divina. Três deles comandam as formações do jogo."
- **Demonstração:** nenhuma. Os retratos de Vidal, Henrique Dias e Camarão aparecem na xilogravura do folheto.

### 4. A história II: a emboscada vira jogo · 0:50

- **Na tela:** a tabela abaixo.

| Na batalha, abril de 1648 | No jogo |
| --- | --- |
| Mais de 4 mil soldados da WIC contra cerca de 2.200 rebeldes | o maior exército da época, sempre perto de vencer |
| Schkoppe dispensa os batedores e entra no Boqueirão | a largada EMBOSCADA! |
| Passagem estreita: só a linha de frente luta | no Boqueirão, inimigos em fila única |
| Morros, manguezais e mata fechada | os trechos: o mangue acelera, a mata esconde o inimigo |
| A fumaça dos mosquetes tira a visão | evento Fumaça de pólvora |
| Uniformes pesados no calor tropical | evento Sol escaldante |
| Schkoppe é ferido e os mercenários fogem | evento Mercenários fogem |
| Os holandeses recuam até Recife | a rota termina em Recife |

- **Fala:** "Cercados em Recife, os holandeses receberam reforços. O general Sigismund von Schkoppe saiu com mais de quatro mil soldados para o Cabo de Santo Agostinho, e o único caminho por terra passava pelo Boqueirão dos Guararapes, um corredor entre morros e manguezais. Os rebeldes, com cerca de 2.200 homens, usaram o relevo: Henrique Dias no mangue, os arqueiros de Camarão nas encostas, Vieira e Vidal fechando a saída. A passagem estreita impediu os holandeses de desdobrar suas formações. Cada linha desta tabela virou uma mecânica do jogo."
- **Demonstração:** nenhuma.

## A rede de Hopfield: folhetos 5 a 10

### 5. Memória associativa · 0:40

- **Na tela:** Recuperar o todo a partir de um pedaço.
- **Fala:** "Uma memória associativa funciona como a nossa: você ouve o começo de uma música e lembra o resto. A Hopfield guarda alguns padrões e, quando recebe uma versão danificada, vai corrigindo até chegar no original."
- **No jogo:** os padrões são as formações, e o dano são os golpes do inimigo.
- **Demonstração:** uma formação recebe um golpe, soldados somem e aparecem fora do lugar, e a tropa se recompõe sozinha em menos de um segundo.

### 6. Arquitetura e representação · 1:00

- **Na tela:** 100 neurônios bipolares: +1 é soldado, −1 é vazio. Rede recorrente, todos ligados a todos. W simétrica, diagonal zero. Ativação: função sinal.
- **Fala:** "Cada soldado é um neurônio, e ele só tem dois estados. Cada um está ligado aos outros 99, e a saída de todos volta como entrada de todos: é uma rede recorrente, sem camadas. O estado da rede é o próprio desenho da tropa."
- **Por que:**
  - **Hopfield discreta:** a pergunta do jogo é binária, tem soldado ali ou não. A versão contínua não acrescentaria nada visível e custaria mais.
  - **Bipolar (±1), não binário (0/1):** com ±1, a regra de Hebb premia a concordância e pune a discordância na mesma medida. Com 0/1, as casas vazias não contribuiriam para os pesos, e eles ficariam enviesados.
  - **Função sinal** (a g(u) do livro): é a ativação que decide entre exatamente dois estados.
  - **W simétrica e diagonal zero:** são as condições que garantem uma função de energia que nunca aumenta, e portanto a convergência. Com a diagonal zero, um neurônio não se mantém só por autorreforço, o que criaria mais estados estáveis falsos.
  - **100 neurônios:** uma grade 10×10 é legível na tela e leve para o PC, com cada atualização sendo uma soma de 100 termos.
- **No jogo:** o vetor v é a tropa que vocês veem.
- **Demonstração:** clicar num soldado mostra as 99 ligações dele, com cor e espessura pelo peso.

### 7. Regra de Hebb e as formações · 1:00

- **Na tela:**

```latex
W = \frac{1}{N} \sum_{k=1}^{3} p^{k} \left(p^{k}\right)^{\top}, \qquad w_{ii} = 0
```

- **Fala:** "Para guardar as formações, a rede não treina por tentativa e erro. A regra de Hebb soma, para cada par de soldados, se eles estão juntos ou separados em cada formação. Quem concorda reforça a ligação; quem discorda enfraquece."
- **Por que:**
  - **Hebb (produto externo) em vez de treino iterativo:** guarda os padrões numa conta só, sem épocas, e é transparente. O peso entre dois soldados diz em quantas formações eles aparecem juntos.
  - **Formações pouco parecidas:** a interferência entre memórias cresce com a sobreposição entre elas. Medimos 0,08 entre a linha e a cunha, e 0 entre o tabuleiro e as outras duas.
  - **Táticas reais em vez de desenhos de armas:** testamos silhuetas de armas, mas elas ficavam parecidas entre si e geravam falsas memórias.
- **No jogo:** a linha de tiro de Vidal vence granadeiros, a cunha de assalto de Henrique Dias vence mosqueteiros, e a ordem dispersa de Camarão vence a artilharia.
- **Demonstração:** a matriz W sendo montada formação por formação, ao lado das três formações.

### 8. Dinâmica, energia e o algoritmo da tropa · 1:20

- **Na tela:** a regra de atualização, a energia e o algoritmo.

```latex
v_i \leftarrow \operatorname{sinal}\Big(\sum_{j} w_{ij}\, v_j + b_i\Big)
```

```latex
E = -\tfrac{1}{2}\, v^{\top} W v - b^{\top} v
```

```text
Início {Algoritmo da tropa – Hopfield em tempo discreto, modo assíncrono}
 <1> Especificar W pela regra de Hebb com as 3 formações; zerar a diagonal;
                                       {uma vez, antes da partida}
 <2> Apresentar o estado inicial x(0);  {a tropa depois de um golpe ou de uma ordem}
 <3> v_atual ← x(0);
 <4> Repetir as instruções:
     <4.1> v_anterior ← v_atual;
     <4.2> Para cada neurônio i, em ordem sorteada:
             u_i ← Σ_j w_ij · v_j + b_i;    {b ≠ 0 só nos 0,5 s após uma ordem}
             v_i ← sinal(u_i);              {se u_i = 0, v_i não muda}
     Até que: 100 atualizações seguidas sem mudança;  {o tamanho de uma varredura}
 <5> v_final ← v_atual;                  {ponto de equilíbrio}
 <6> Se v_final está perto de uma das 3 formações (m ≥ 0,8): tropa formada;
     senão (mistura ou formação invertida): falsa memória, e a tropa se perde;
Fim {Algoritmo da tropa}
```

- **Fala:** "Este é o algoritmo de operação da Hopfield em tempo discreto, como no livro, com uma diferença no passo 4.2. Cada neurônio soma as influências dos outros, pesadas por W, e assume o sinal do resultado. Cada pulinho na tropa é um neurônio sendo atualizado. A cada atualização, a energia nunca sobe, e as formações guardadas são os vales dessa energia. Por isso a tropa sempre para: ela desce até o fundo de um vale."
- **Por que:**
  - **Assíncrono, e não síncrono como no passo 4.2 do livro:** com W simétrica e diagonal zero, atualizar um neurônio por vez garante que a energia nunca sobe e que a rede para num ponto fixo. No modo síncrono, a rede pode ficar oscilando entre dois estados. E, um por vez, a dinâmica fica visível na tela.
  - **Ordem sorteada:** evita que um canto da tropa seja sempre corrigido antes dos outros.
  - **Critério de parada:** o "até que v_atual ≈ v_anterior" do livro virou "uma varredura inteira sem mudanças", que é exato para estados ±1.
- **No jogo:** o passo 6 é a regra de derrota. Quando a rede para, o jogo confere se o ponto de equilíbrio é uma formação guardada; se não for, é falsa memória.
- **Demonstração:** uma formação danificada se recompondo, com o passo do algoritmo em execução destacado no folheto, os soldados pulando a cada atualização e o gráfico de energia descendo até estabilizar.

### 9. A ordem é o limiar b · 0:35

- **Na tela:** A tecla do jogador liga o limiar b na direção da formação pedida, por até meio segundo. Um golpe interrompe a ordem.
- **Fala:** "Se a rede sempre volta para o vale onde está, como a tropa troca de formação? Pelo vetor de limiares, o i^b do livro, que aqui chamamos de b. Quando o jogador aperta uma tecla, b empurra a rede para outra formação por meio segundo; depois, ela termina a troca sozinha."
- **Por que:**
  - **b como entrada externa:** ele inclina a superfície de energia na direção da formação pedida, sem mudar os pesos.
  - **Só por meio segundo:** um limiar permanente prenderia a tropa numa formação e apagaria as outras como vales. Desligado, a rede volta a ser uma Hopfield pura.
- **No jogo:** a tropa não muda na hora, então é preciso dar a ordem antes do impacto. A prontidão no painel é a sobreposição m entre a tropa e a formação pedida.
- **Demonstração:** A, S e D em sequência, com a onda de troca percorrendo a tropa e a prontidão subindo até 100%.

### 10. Limites e as duas derrotas · 0:50

- **Na tela:** Capacidade de cerca de 0,14·N padrões. Falsas memórias: misturas e formações invertidas. Duas formas de perder: pela dinâmica ou pelo aprendizado.
- **Fala:** "Com 100 neurônios, a rede guarda bem uns 14 padrões. Mas golpes grandes podem levar a tropa para um vale errado: uma mistura de formações ou uma formação invertida. É a falsa memória, e ela derrota a tropa. A segunda forma de perder está nos pesos: cada erro soma ruído a W (um Bom soma um pouco), e cada acerto perfeito remove parte desse ruído, aproximando W da regra de Hebb original. Se os erros apagarem a memória, a tropa esquece as formações."
- **Por que:**
  - **Só 3 memórias, longe do limite de ~14:** cada formação precisa de um vale fundo e largo para resistir aos golpes. Três formações contra três inimigos também formam um pedra, papel e tesoura.
  - **A formação invertida é inevitável:** com b = 0, −p tem a mesma energia de p, então também é um vale. O jogo trata isso como derrota.
  - **O desgaste de W não faz parte da Hopfield clássica:** é uma mecânica do jogo, para que o acúmulo de erros tenha consequência. Vale dizer isso com clareza.
- **No jogo:** perde-se pela dinâmica (o estado cai numa falsa memória) ou pelo aprendizado (os pesos são apagados).
- **Demonstração:** um golpe grande levando a tropa a uma falsa memória, com os terços misturados; depois, o mapa de calor de W ficando granulado com erros seguidos.

## O inimigo e a validação: folhetos 11 a 13

### 11. LVQ: escolhas e funcionamento · 1:00

- **Na tela:** Sigismund von Schkoppe é uma rede LVQ. Entrada x: a situação da tropa, normalizada. Protótipos w(j) de três classes: mosqueteiros, granadeiros, artilharia. Vencedor: o protótipo mais próximo.
- **Fala:** "O inimigo também é uma rede. No momento de cada ataque, Schkoppe olha a situação da tropa: a formação pedida, a prontidão, o ruído, a memória, há quanto tempo veio a última ordem e se a visão está reduzida. Ele guarda protótipos de situações em que cada tipo de inimigo funciona, e manda o tipo do protótipo mais próximo."
- **Por que:**
  - **LVQ, supervisionada, e não Kohonen:** o jogo dá o rótulo de graça, porque cada impacto diz se o ataque funcionou. Ignorar essa informação seria desperdício.
  - **LVQ-1, e não LVQ-2:** uma atualização por exemplo, só no vencedor, simples e estável durante a partida. A LVQ-2 refina fronteiras usando dois vencedores e uma janela, um ganho que não aparece com as poucas dezenas de exemplos de uma partida de 2 minutos.
  - **Normalização entre 0 e 1** (o passo 1 do livro): sem ela, a característica de maior escala dominaria a distância euclidiana.
  - **Vários protótipos por classe:** o mesmo tipo de inimigo pode funcionar em situações bem diferentes.
  - **O rótulo não é a próxima tecla:** quem decide a tecla do jogador é o próprio ataque, então prevê-la seria circular. Ele aprende em que situações o jogador falha.
  - **Exploração:** uma parte das escolhas continua aleatória. Sem isso, ele repetiria sempre o mesmo ataque, deixaria de aprender sobre os outros, e o jogo ficaria previsível.
- **No jogo:** a dificuldade deixa de ser só velocidade e quantidade. No evento Ordem de Schkoppe, a exploração vai a zero e ele usa tudo o que aprendeu.
- **Demonstração:** o painel de Schkoppe durante uma partida, com a confiança em cada tipo de inimigo.

### 12. O algoritmo de Schkoppe · 0:50

- **Na tela:** o algoritmo e a regra de ajuste.

```latex
d_j = \left\lVert x - w^{(j)} \right\rVert, \qquad w^{(j)} \leftarrow w^{(j)} \pm \eta\,\big(x - w^{(j)}\big)
```

```text
Início {Algoritmo de Schkoppe – LVQ-1 durante a partida}
 Fase de operação, a cada ameaça lançada:
 <1> Apresentar a situação x e normalizar;
 <2> Assumir os protótipos w(j) atuais;
 <3> Executar as instruções:
     <3.1> Calcular a distância euclidiana entre x e cada w(j);
     <3.2> Declarar vencedor o protótipo j de menor distância;
     <3.3> Com a probabilidade de exploração, escolher o tipo pela regra comum do jogo;
           senão, usar a classe do vencedor entre as permitidas pelos intervalos;
 <4> Lançar a ameaça desse tipo e guardar x;
 Fase de treinamento, no impacto daquela ameaça:
 <5> rótulo ← tipo da ameaça; resultado ← Erro, Bom ou Perfeito;
 <6> Achar o vencedor j para o x guardado;
 <7> Se Erro (ou Bom, com metade da taxa):
         se classe(j) = rótulo: w(j) ← w(j) + η·(x − w(j));   {atrai}
         senão:                 w(j) ← w(j) − η·(x − w(j));   {repele}
     Se Perfeito e classe(j) = rótulo:
                                w(j) ← w(j) − η·(x − w(j));   {repele}
 <8> Diminuir η, sem passar do piso;
Fim {Algoritmo de Schkoppe}
```

- **Fala:** "A fase de operação é a do livro: normalizar a amostra, medir a distância até cada protótipo, declarar o vencedor e usar a classe dele. A diferença é que aqui o treinamento acontece durante a partida, intercalado com a operação. Quando um ataque pega o jogador, o protótipo certo é atraído para aquela situação; quando o jogador acerta em cheio, ele é afastado."
- **Por que:**
  - **Treino online:** não existe base de dados do jogador antes da partida; os exemplos chegam um a um, a cada impacto.
  - **Taxa η decrescente com piso:** começa aprendendo rápido, estabiliza, mas nunca para de se adaptar ao jogador.
- **No jogo:** a frase "Schkoppe aprendeu: …" no painel vem do protótipo que mais mudou.
- **Demonstração:** o resultado do bot com fraqueza com o LVQ ligado e desligado. Sem o LVQ, esse bot vence 82% das partidas; com o LVQ, 48%.

### 13. Do conceito ao jogo, e como foi validado · 0:40

- **Na tela:** a tabela abaixo e a linha sobre a validação: Validado com mais de 120 testes automatizados e jogadores automáticos.

| No jogo | Na rede |
| --- | --- |
| A tropa | o vetor de estado v |
| As três formações | as memórias guardadas por Hebb |
| A ordem do jogador | o limiar b |
| Um golpe inimigo | ruído: neurônios invertidos |
| A tropa se recompondo | a dinâmica descendo a energia |
| Um erro | desgaste dos pesos de W |
| Um acerto perfeito | limpeza de parte do ruído em W |
| Derrota | falsa memória ou memória apagada |
| O comandante inimigo | a rede LVQ |

- **Fala:** "Para garantir que o jogo é justo e que nada disso é sorte, o projeto tem uma suíte de testes automatizados e jogadores automáticos. Um bot que joga sempre certo vence todas; um que nunca aperta nada perde, em média, aos 12 segundos; um que erra 10% das ordens vence na maioria, e um que erra 25% perde na maioria. A dificuldade foi medida, não chutada."
- **Demonstração:** nenhuma. Números finais (`npm test` e `npm run bots`, 3 de dezembro de 2026): 130 testes automatizados, todos passando; cada bot jogou 50 partidas. Sempre certo: vence 100%. Nunca aperta nada: perde todas, em média aos 0:12 (a mais tardia aos 0:31). Erra 10% das ordens: vence 76%. Erra 25%: vence 38%. Fraco no Arco: vence 82% sem o LVQ e 48% com ele.

## A partida e o encerramento: folhetos 14 e 15

### 14. Partida ao vivo · 2:30

- **Na tela:** Jogar. O folheto abre a batalha, com a largada EMBOSCADA! e a música.
- **Antes de começar (15 s):** o autor chama um colega e explica só as três teclas.
- **Durante a partida:** o colega joga e o autor narra, apontando para a tela. Se o colega travar, o autor pausa com P e explica o painel.

### 15. Encerramento · 0:25

- **Na tela:** a tela final (vitória ou derrota), com as estatísticas e a última lição de Schkoppe.
- **Fala:** "Na tela final aparece, em palavras, o que Schkoppe aprendeu sobre o jogador. Resumindo: a tropa é uma memória associativa de Hopfield. Ela guarda formações pela regra de Hebb, se recompõe descendo a energia, muda pelo limiar b e pode lembrar errado. O inimigo é uma LVQ-1 que aprende com os erros do jogador. Obrigado."

## Notas para implementar no jogo

- **Entrada:** o menu inicial ganha a opção Apresentação, ao lado de Começar a batalha.
- **Navegação:** ← e → trocam de folheto, Espaço dispara ou repete a demonstração, Esc volta ao menu. Um indicador discreto mostra "folheto 8 de 15".
- **Folheto como slide:** o mesmo componente da etapa 4, com título, até três linhas e, quando houver, fórmula, tabela ou algoritmo. A fala e o "Por que" não aparecem na tela.
- **Algoritmos na tela, ao vivo:** nos folhetos 8 e 12, o algoritmo aparece no formato do livro, e **o passo em execução fica destacado em sincronia com a rede.** No 8, o passo 4.2 acende a cada atualização, e os passos 5 e 6 quando a rede para. No 12, a fase de operação acende a cada ameaça lançada, e a de treinamento a cada impacto.
- **Painéis ao vivo:** durante a apresentação, os painéis laterais continuam mostrando a rede de verdade (m, energia, W, Schkoppe). Eles são parte da demonstração.
- **Demonstrações determinísticas:** cada uma usa uma semente fixa, escolhida para dar sempre o mesmo resultado. A do folheto 10 tem que cair numa falsa memória toda vez.
- **Demonstrações necessárias:**
  - 5: golpe e recomposição;
  - 6: clique num soldado mostrando as ligações dele;
  - 7: W montada formação por formação;
  - 8: recomposição com o algoritmo destacado passo a passo e a energia descendo;
  - 9: A, S e D com a prontidão subindo;
  - 10: falsa memória e W se desgastando;
  - 11 e 12: Schkoppe já treinado (uma partida do bot com fraqueza simulada em segundos), com as fases do algoritmo destacadas, e a comparação com o LVQ desligado;
  - 14: abre a partida normal.
- **Tabelas:** os folhetos 4 e 13 mostram a tabela de correspondência em formato de folheto, legível de longe.
