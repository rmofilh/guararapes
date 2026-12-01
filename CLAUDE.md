# Guararapes · Hopfield — contexto do projeto

## A disciplina

Este projeto é um trabalho da disciplina de **Inteligência Artificial**, do curso de **Bacharelado em Sistemas de Informação do CEFET**. A parte da disciplina ligada ao trabalho cobre redes neurais artificiais:

- **RBF** (funções de base radial);
- **Hopfield** (memória associativa e energia);
- **Kohonen / SOM** (mapas auto-organizáveis);
- **LVQ e Counter-Propagation**;
- **ART** (teoria da ressonância adaptativa).

A bibliografia de base é SILVA, SPATTI e FLAUZINO, *Redes Neurais Artificiais para Engenharia e Ciências Aplicadas*, capítulos 6 a 10.

## O trabalho

A entrega pedida é uma **aplicação prática de redes neurais artificiais**, que será **apresentada em sala numa apresentação curta**. O autor escolheu fazer um **jogo**: algo leve de desenvolver, divertido de jogar e que mostre bem o funcionamento de uma rede.

A diretriz é **explorar a fundo uma rede só**, em vez de fazer um pouco de cada uma de forma rasa. Uma segunda rede pode entrar como complemento, mas sem ir muito além disso.

## O jogo

É um jogo **rápido, dinâmico e eletrizante**, no estilo de jogos de ritmo e reflexo, como Guitar Hero e Subway Surfers. O cenário avança, ameaças chegam até a tropa do jogador, e ele precisa reagir rápido e certo. A partida é curta e a dificuldade sobe sozinha, de fácil até o limite do jogável.

A ambientação é a **Batalha dos Guararapes (1648, Pernambuco)**. O tema é só a "roupa" do jogo; o foco está na rede e na jogabilidade.

### O papel das redes
- **Hopfield, a rede principal:** a tropa do jogador *é* a rede. Cada soldado é um neurônio, e as formações de batalha são as memórias guardadas. As ordens do jogador empurram a rede para uma formação, os golpes inimigos são ruído, e a rede se reorganiza sozinha. Se ela se perder numa falsa memória, a tropa se desfaz e o jogo acaba. A ideia é que os conceitos da disciplina (regra de Hebb, energia, atratores, falsas memórias, capacidade) virem mecânicas do jogo.
- **LVQ, o complemento previsto:** é o comandante inimigo, que aprende os hábitos do jogador durante a partida. Assim, a dificuldade não depende só de velocidade e quantidade.

## Condições essenciais

- O jogo será executado num **computador do laboratório da faculdade**: máquina modesta, com internet e permissões amplas de usuário, mas **sem acesso de administrador (sudo)**. Precisa ser leve e não pode depender de nada que exija instalação com privilégios de administrador.
- O visual precisa ser **caprichado e apresentável**, nada genérico ou sem graça.
- O jogo é a própria aplicação entregue. Além da partida, ele terá **uma apresentação embutida**, separada do jogo em si, que explica e ilustra em detalhe todo o funcionamento do jogo e da rede. É ela que será usada para apresentar o trabalho à turma e ao professor.

## Como colaboramos

- A **direção** do projeto (regras, sensação de jogo, visual, tema, o que entra e o que sai) é definida pelo autor numa conversa à parte.
- O **Claude Code implementa**. Se surgir uma decisão de design que não esteja clara, pergunte ao autor antes de seguir.
- Fatos históricos sobre Guararapes não devem ser inventados. Na dúvida, pergunte ou marque como pendente.
