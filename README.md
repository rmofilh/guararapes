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

## Testes

Precisa só do Node (18+; sem `npm install`, sem dependências):

```
npm test            # suíte completa (node --test tests/)
npm run bots        # tabela de balanceamento com jogadores automáticos (50 partidas por bot)
```

Capturas de tela: com o servidor no ar, `index.html#shot=<cena>&seed=<n>` monta a cena e congela
(`intro`, `boqueirao`, `campo`, `mata1`, `mangue`, `mata2`, `recife`, `pausa`, `falsa`, `memoria`,
`formacao0`, `formacao1`, `formacao2`, `troca`;
`&fs=1` mostra o botão no estado de tela cheia). O tamanho da captura é o da janela do navegador.
As de referência estão em `docs/capturas/`.

## Estrutura

```
index.html          casca: canvas + carrega src/main.js
styles/main.css
src/
  main.js           ponto de entrada e laço principal
  config.js         parâmetros de jogo (duração, força da ordem, notas, dano, desgaste, ameaças…)
  net/              a rede, pura (não conhece jogo, tempo nem tela)
    hopfield.js       HopfieldNet: Hebb, passo assíncrono, energia, overlap, desgaste dos pesos
    formations.js     as formações guardadas (memórias) e os líderes/inimigos de cada uma
  game/             as regras, sem tela (testáveis no Node)
    state.js          estado da partida
    route.js          rota fixa Boqueirão → Recife: trechos e progresso
    spawner.js        geração das ameaças (rampa + efeito de cada terreno), com semente
    battle.js         createGame(): ordens, impactos, pausa, derrota/vitória, passo da simulação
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
tests/              suíte (node:test): rede, desgaste, impacto, fim de jogo, rota, pausa, desempenho, bots, layout
tools/bots.js       jogadores automáticos para balanceamento
```

As dependências seguem uma direção só: `net` ← `game` ← `main` → `render`. A rede e as regras não conhecem a tela: `game/battle.js` registra acontecimentos em `state.events`, e o `main.js` os transforma em efeitos e som. Toda aleatoriedade das regras passa por um gerador com semente, então a mesma semente reproduz a mesma partida.

## Depuração

No console do navegador, `window.__g` expõe a partida (`game`, `state`, `net`, `P`, `overlap`, `giveOrder`, `resetGame`…).
