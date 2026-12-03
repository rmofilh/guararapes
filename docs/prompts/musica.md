Acrescente a **música de fundo** da partida. Faça isso **depois de terminar a etapa 3** e não misture com ela.

O arquivo já está em `assets/audio/a-briga-do-cachorro-com-a-onca.mp3` (6 min 48 s, cerca de 9,7 MB). Não converta nem corte o arquivo.

## Comportamento
- **Início:** a música começa junto com a largada "EMBOSCADA!", do começo da faixa. Não toca no menu inicial nem antes da largada. O início acontece por uma tecla do jogador, então o bloqueio de áudio automático do navegador não atrapalha.
- **Durante a partida:** toca direto, sem repetir.
- **Fim da partida (vitória ou qualquer derrota):** a música **continua tocando** na tela final até a faixa acabar. Quando acabar, fica em silêncio. Não recomeça sozinha.
- **Pausa:** a música pausa junto com o jogo e retoma do mesmo ponto.
- **Sair da tela cheia:** como isso pausa o jogo, também pausa a música.
- **Reiniciar ou nova partida:** a música atual some num fade curto (~0,5 s), e a nova partida recomeça a faixa do início, na largada.
- **Volume:** música em ~50% e efeitos sonoros por cima, sem competir. Deixe esses valores como constantes no `config.js`.
- **Tecla M:** liga e desliga a música, sem afetar os efeitos. Mostre isso de forma discreta.
- **Carregamento:** a música é carregada antes da largada, para não haver atraso no início.
- O arquivo é local; nada vem da internet.

## Testes
- A música começa na largada, não no menu.
- Pausa e retomada voltam do mesmo ponto.
- Na tela final, a faixa continua sem recomeçar.
- Reiniciar recomeça a faixa do início.
- A tecla M desliga só a música.
- A rede, os bots e o desempenho continuam iguais.

Registre no README que a música é usada só na apresentação da disciplina.
