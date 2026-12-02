# Guararapes · Hopfield

Jogo de ritmo e reflexo sobre uma **rede de Hopfield**: a tropa é a rede, cada soldado é um neurônio e as formações de batalha são as memórias guardadas. Trabalho da disciplina de Inteligência Artificial (BSI · CEFET).

## Como rodar

É JavaScript puro, sem bibliotecas e sem etapa de build. Como o código usa ES modules, o navegador não abre o jogo por duplo clique (`file://`). É preciso servir a pasta:

```
python3 serve.py 8080
```

Depois é só abrir <http://localhost:8080> no navegador. O `serve.py` é um `http.server` que desliga o cache, para o navegador nunca misturar arquivos velhos e novos depois de uma atualização (qualquer porta livre serve: `python3 serve.py 8090`). Não precisa instalar nada nem ter permissão de administrador.

**Controles:** `Espaço` começa a partida · `A` / `S` / `D` dão as ordens (as setas, `1 2 3` e `J K L` também funcionam) · `P` pausa (no menu de pausa: `↑ ↓` e `Enter`, ou clique) · `F` (ou o botão no canto do placar) alterna a tela cheia; sair da tela cheia (inclusive pelo `Esc`) pausa.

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
(`intro`, `boqueirao`, `campo`, `mata1`, `mangue`, `mata2`, `recife`, `pausa`, `falsa`, `memoria`,
`formacao0`, `formacao1`, `formacao2`, `troca`, `schkoppe`, `evento-mercenarios`, `evento-sol`,
`evento-fumaca`, `evento-schkoppe`;
`&fs=1` mostra o botão no estado de tela cheia). O tamanho da captura é o da janela do navegador.
As de referência estão em `docs/capturas/`.

## Catálogo de arte

A estética segue a skill do projeto em `.claude/skills/arte-guararapes/` (cordel e xilogravura). Com o servidor no ar, o catálogo fica em <http://localhost:8080/catalogo.html>. Ele mostra a paleta, as fontes, os terços, os inimigos, os retratos, o tamanho real sobre cada chão, a tropa animada (teclas `A` `S` `D`), o folheto pendurado e o teste de silhueta.

Os sprites são SVGs em `assets/sprites/`, convertidos uma vez em canvas por `src/art/sprites.js`. As fontes ficam em `assets/fonts/`. Para gerar as capturas de novo: `node tools/capturas-catalogo.mjs http://localhost:8080` (saída em `docs/capturas/estetica-1/`). A lista de verificação e as dúvidas estão em `docs/estetica/etapa-1.md`. O jogo ainda não usa nada disso.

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
    canvas.js         canvas da janela inteira (resolução real, DPR ≤ 1,5) e tela cheia
    input.js          teclado e mouse
    audio.js          sons sintetizados (Web Audio)
    random.js         gerador com semente (mulberry32): gauss, shuffle…
  debug/shots.js    cenas para capturas de tela
  render/           desenho (só lê o estado)
    ctx.js            contexto de desenho (trocável por um falso nos testes)
    theme.js          paleta e fontes
    layout.js         computeLayout(W, H): campo, tropa, blocos laterais, escala
    primitives.js     painel, texto, barra, miniatura de formação
    effects.js        animações, partículas, tremor
    field.js          campo central, ameaças, tropa
    hud.js            blocos laterais: ordens, gráfico de m, energia, matriz W…
    screens.js        menu, largada, pausa, vitória, derrotas
    renderer.js       monta o quadro
tests/              suíte (node:test): rede, desgaste, impacto, fim de jogo, rota, pausa, desempenho, bots, layout, LVQ, eventos
tools/bots.js       jogadores automáticos para balanceamento
```

As dependências seguem uma direção só: `net` ← `game` ← `main` → `render`. A rede e as regras não conhecem a tela: `game/battle.js` registra acontecimentos em `state.events`, e o `main.js` os transforma em efeitos e som. Toda aleatoriedade das regras passa por um gerador com semente, então a mesma semente reproduz a mesma partida.

## Depuração

No console do navegador, `window.__g` expõe a partida (`game`, `state`, `net`, `P`, `overlap`, `giveOrder`, `resetGame`…).
