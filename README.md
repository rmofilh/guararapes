# Guararapes · Hopfield

Jogo de ritmo e reflexo sobre uma **rede de Hopfield**: a tropa é a rede, cada soldado é um neurônio e as formações de batalha são as memórias guardadas. Trabalho da disciplina de Inteligência Artificial (BSI · CEFET).

## Como rodar

É JavaScript puro, sem bibliotecas e sem etapa de build. Como o código usa ES modules, o navegador não abre o jogo por duplo clique (`file://`). É preciso servir a pasta:

```
python3 serve.py 8080
```

Depois é só abrir <http://localhost:8080> no navegador. O `serve.py` é um `http.server` que desliga o cache, para o navegador nunca misturar arquivos velhos e novos depois de uma atualização (qualquer porta livre serve: `python3 serve.py 8090`). Não precisa instalar nada nem ter permissão de administrador.

**Controles:** `Espaço` começa a partida · `A` / `S` / `D` dão as ordens (as setas, `1 2 3` e `J K L` também funcionam) · `P` pausa · `F` (ou o botão no canto do placar) alterna a tela cheia; sair da tela cheia (inclusive pelo `Esc`) pausa · `M` liga e desliga a música (os efeitos sonoros continuam).

**Menus:** todas as mensagens são folhetos de cordel pendurados.
- **Menu inicial:** Começar a batalha e Música.
- **Pausa:** Continuar e Reiniciar.
- **Vitória e derrotas:** Jogar de novo e Menu inicial.

Escolha com `↑ ↓` (ou `W S`) e confirme com `Enter`. `Espaço` começa a batalha e joga de novo. Também dá para clicar.

**Música de fundo:**
- O arquivo fica à parte, em `assets/audio/a-briga-do-cachorro-com-a-onca.mp3`, e **não vai para o Git** (`.gitignore`). Ele é usado só na apresentação da disciplina.
- **Sem o arquivo**, o jogo roda normalmente, em silêncio, sem erro no console.
- **Quando toca:**
  - começa do início na largada "EMBOSCADA!", nunca no menu;
  - pausa com o jogo;
  - continua na tela final até a faixa acabar;
  - ao reiniciar, some num fade curto e recomeça.
- **Volumes:** os da música e dos efeitos ficam em `SOM`, no `config.js`.

O jogo ocupa a janela inteira e se ajusta ao tamanho dela (testado em 1366×768, 1600×900, 1920×1080 e 1280×1024). Abaixo de 1000×600 aparece um aviso pedindo uma janela maior.

| Tecla | Formação | Arma · líder | Vence |
|---|---|---|---|
| A | linha de tiro (5 fileiras) | Espingarda · Vidal de Negreiros | granadeiros |
| S | cunha de assalto (ponta para cima) | Facão · Henrique Dias | mosqueteiros |
| D | ordem dispersa (tabuleiro) | Arco e flecha · Camarão | artilharia |

## O comandante holandês e os eventos

**Sigismund von Schkoppe** é uma segunda rede, **LVQ** (regra LVQ-1). A cada ameaça lançada ele registra a situação da tropa: formação pedida, prontidão, ruído, integridade da memória, tempo desde a última ordem e visibilidade. No impacto, aprende com o resultado: o "Erro" atrai o protótipo da classe certa, e o "Perfeito" repele. Ele escolhe só o **tipo** da próxima ameaça (o spawner continua decidindo quando e onde), sempre dentro das regras de jogabilidade. No Boqueirão ele só observa (exploração 100%); depois, a exploração cai de 60% para 35%. O painel mostra a confiança dele em cada tipo e a última lição aprendida.

**Eventos aleatórios** (1 por partida, 50% de chance de um segundo, de 12 a 15 s, nunca juntos, fora do Boqueirão e antes de 1:50):

| Evento | Efeito |
|---|---|
| Mercenários fogem (a favor) | intervalos entre ameaças ×1,6 |
| Sol escaldante (a favor) | trajeto das ameaças ×1,3 |
| Fumaça de pólvora (contra) | o vulto aparece logo, mas o tipo só nos últimos ~50% do trajeto; nunca na mata |
| Ordem de Schkoppe (contra) | exploração do comandante vai a 0 |

## Testes

Precisa só do Node (18+; sem `npm install`, sem dependências):

```
npm test            # suíte completa (node --test tests/)
npm run bots        # tabela de balanceamento com jogadores automáticos (50 partidas por bot)
```

Capturas de tela: com o servidor no ar, `index.html#shot=<cena>&seed=<n>` monta a cena e congela
(`menu`, `intro`, `boqueirao`, `campo`, `mata1`, `mangue`, `mata2`, `recife`, `pausa`, `falsa`, `memoria`,
`formacao0`, `formacao1`, `formacao2`, `troca`, `schkoppe`, `evento-mercenarios`, `evento-sol`,
`evento-fumaca`, `evento-schkoppe`, `erro` (mosqueteiros chegando à tropa em linha de tiro), `vitoria`, `aviso-<evento>` (o folheto do evento balançando), `tempo&t=<s>` (um instante qualquer da partida); `&e=<s>` escolhe o instante do balanço dos folhetos das telas;
`&fs=1` mostra o botão no estado de tela cheia; `&qualidade=0..3` fixa o nível de qualidade). O tamanho da captura é o da janela do navegador.

Qualidade automática: o jogo mede os próprios quadros e, se não der conta, desenha menos (nível 1: menos poeira e fumaça; 2: campo com 0,75 × os pixels; 3: soldados parados sem pulinhos). Nunca muda a partida. `#qualidade=N` na URL fixa o nível; no console, `__g.qualidade` mostra o nível atual, `__g.bancada(600)` mede o pior caso e `__g.ritmo(10)` mede o ritmo real do laço.
As de referência estão em `docs/capturas/`.

## Catálogo de arte

A estética segue a skill do projeto em `.claude/skills/arte-guararapes/` (cordel e xilogravura). Com o servidor no ar, o catálogo fica em <http://localhost:8080/catalogo.html>. Ele mostra a paleta, as fontes, os terços, os inimigos, os retratos, o tamanho real sobre cada chão, a tropa animada (teclas `A` `S` `D`), o folheto pendurado, o teste de silhueta e os cenários (silhueta e carimbos sobre cada chão).

Os sprites são SVGs em `assets/sprites/`. Cada um é convertido uma vez em canvas por `src/art/sprites.js`, já com o acabamento de xilogravura: contorno irregular, goiva, grão, hachuras e contorno de papel. As fontes ficam em `assets/fonts/`.

No jogo (etapa 2), a tropa e os inimigos são esses sprites:
- **Cada soldado é um neurônio.** O `hopfield.js` avisa cada atualização (`net.onUpdate`), e o soldado sai, entra ou gira para o terço da ordem ativa. A troca de formação aparece como uma onda, no ritmo da atualização assíncrona.
- **Golpes:** os atingidos piscam e são arremessados. Há poeira e fumaça em espiral, e as notas aparecem como carimbos.

No jogo (etapa 3), cada trecho tem o seu cenário (`src/render/cenario.js`, faixas geradas por `tools/arte-cenarios.py`), e os eventos têm o seu visual (`src/render/eventos.js`).

Na etapa 4, todas as mensagens viraram folhetos pendurados: menu, largada, avisos de trecho e de evento, pausa, telas finais e janela pequena demais. O componente é `src/art/folheto.js`; quem decide onde e quando cada um aparece é `src/render/folhetos.js`. As xilogravuras vêm de `tools/arte-folhetos.py`.

Capturas:
- folhetos e telas, com GIFs (os GIFs ficam só no disco, fora do Git): `node tools/capturas-folhetos.mjs http://localhost:8080`, com saída em `docs/capturas/estetica-4/`;
- correções C1–C3 (avisos no alto, copas da mata, chegada a Recife): `node tools/capturas-correcoes.mjs http://localhost:8080`, com saída em `docs/capturas/correcoes/`;
- painéis laterais, com antes e depois e a bancada de desempenho: `node tools/capturas-paineis.mjs http://localhost:8080 docs/capturas/estetica-5 [endereço-da-versão-de-antes]`, com saída em `docs/capturas/estetica-5/`;
- cenários, eventos e desempenho: `node tools/capturas-cenarios.mjs http://localhost:8080`, com saída em `docs/capturas/estetica-3/`;
- jogo (tropa e inimigos): `node tools/capturas-jogo.mjs http://localhost:8080`, com saída em `docs/capturas/estetica-2/`;
- catálogo da etapa 1: `node tools/capturas-catalogo.mjs http://localhost:8080`, com saída em `docs/capturas/estetica-1/`.

As listas de verificação estão em `docs/estetica/`.

## Estrutura

```
index.html          casca: canvas + carrega src/main.js
styles/main.css
src/
  main.js           ponto de entrada e laço principal
  config.js         parâmetros de jogo (duração, força da ordem, notas, dano, desgaste, ameaças…)
  net/              a rede, pura (não conhece jogo, tempo nem tela)
    hopfield.js       HopfieldNet: Hebb, passo assíncrono, energia, overlap, desgaste dos pesos
    lvq.js            LVQ (LVQ-1): protótipos, vencedor, atrair/repelir, taxa com piso, confiança
    formations.js     as formações guardadas (memórias) e os líderes/inimigos de cada uma
  game/             as regras, sem tela (testáveis no Node)
    state.js          estado da partida
    route.js          rota fixa Boqueirão → Recife: trechos e progresso
    spawner.js        geração das ameaças (rampa + efeito de cada terreno), com semente
    battle.js         createGame(): ordens, impactos, pausa, derrota/vitória, passo da simulação
    commander.js      Schkoppe: vetor de situação, exploração, escolha do tipo, lição aprendida
    events.js         eventos aleatórios: agenda com semente e efeitos por janela de tempo
  engine/           infraestrutura genérica
    canvas.js         três camadas de canvas (painéis, campo, telas), resolução real (DPR ≤ 1,5), tela cheia
    input.js          teclado e mouse
    audio.js          efeitos sonoros sintetizados (Web Audio)
    musica.js         música de fundo: largada, pausa, fade ao reiniciar, tecla M, silêncio sem o arquivo
    random.js         gerador com semente (mulberry32): gauss, shuffle…
  art/              arte (camada só de desenho): paleta, conversão dos SVGs, folheto, catálogo
  debug/shots.js    cenas para capturas de tela e bancada de desempenho
  render/           desenho (só lê o estado)
    ctx.js            contexto de desenho (trocável por um falso nos testes)
    theme.js          paleta e fontes (IM Fell nos títulos, EB Garamond nos textos)
    layout.js         computeLayout(W, H): campo, tropa, blocos laterais, escala
    primitives.js     moldura com vinhetas, texto, números de largura fixa, barra entalhada, miniatura, tecla-carimbo
    arte.js           sprites prontos para o tamanho atual (convertidos uma vez por tamanho)
    troop.js          a tropa: um soldado por neurônio, transições ligadas à rede, golpes
    effects.js        poeira, fumaça, lascas, carimbos das notas, tremor
    cenario.js        chão de cada trecho no espaço da rota, transições, copas da mata
    eventos.js        sol, fumaça, mercenários, flâmula de Schkoppe e caranguejos do mangue
    qualidade.js      qualidade automática (níveis 0 a 3) e #qualidade=N
    field.js          campo central, inimigos de frente (marcha e ações), tropa
    hud.js            blocos laterais: ordens, gráfico de m, energia, matriz W… (só redesenhados quando mudam)
    folhetos.js       folhetos: menu, largada, avisos de trecho e evento (em fila), pausa, telas finais, janela pequena
    renderer.js       monta o quadro
tests/              suíte (node:test): rede, desgaste, impacto, fim de jogo, rota, pausa, desempenho, bots, layout, LVQ, eventos, desenho, cenários, qualidade, música
tools/bots.js       jogadores automáticos para balanceamento
tools/capturas-*.mjs, cdp.mjs   capturas com o Chromium headless (catálogo e jogo)
```

As dependências seguem uma direção só: `net` ← `game` ← `main` → `render`. A rede e as regras não conhecem a tela: `game/battle.js` registra acontecimentos em `state.events`, e o `main.js` os transforma em efeitos e som. Toda aleatoriedade das regras passa por um gerador com semente, então a mesma semente reproduz a mesma partida.

## Depuração

No console do navegador, `window.__g` expõe a partida (`game`, `state`, `net`, `P`, `overlap`, `giveOrder`, `resetGame`…).
