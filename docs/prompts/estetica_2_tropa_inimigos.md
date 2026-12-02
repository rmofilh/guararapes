A etapa 1 (prova de estilo) está **aprovada**, com os ajustes abaixo. Siga a skill `arte-guararapes` em tudo. Esta é a **etapa 2: tropa e inimigos dentro do jogo, com as animações**. Ainda não mexa em cenários, folhetos, telas nem painéis: são as etapas 3 a 5.

## Respostas às suas dúvidas
1. Bronze `#B0813A`: aprovado. Mantenha na paleta da skill.
2. Calçados: mantenha como está.
3. Fita ocre no chapéu de Henrique Dias, cordão de urucum em Camarão e fita anil no chapéu do retrato de Vidal: aprovados.
4. Cada líder com a sua arma no retrato: aprovado.
5. Pluma branca e filete laranja na moldura de Schkoppe: aprovados.
6. Cabelo grisalho: sim, em ~10 a 15% dos soldados, na mesma proporção nos três terços. É sorteado por soldado e fixo pela partida.
7. Chão escuro: use **contorno fino de papel** (~1 px na resolução real) em volta de cada soldado e inimigo.
8. Jenipapo: mantenha os padrões genéricos.

Registre essas decisões na skill (SKILL.md), nas seções correspondentes.

## Refinamentos de arte (antes de integrar)
- **Textura de xilogravura:** hoje os personagens estão com cara de ilustração vetorial limpa. Acrescente o entalhe sem mudar as formas:
  - uma textura de goiva e grão, pré-desenhada, sobre as áreas de cor;
  - contornos levemente irregulares;
  - algumas hachuras nas sombras.
  Tudo isso entra na conversão única dos sprites, não a cada quadro. Mostre um antes e depois na prancha de terços.
- **Camarão de costas:** em tamanho grande, os riscos verticais do cabelo lembram a viseira de um elmo, e as linhas do tronco lembram uma armadura. Troque por um cabelo chapado com um brilho de entalhe e uma pintura de jenipapo mais orgânica (traços curvos e pontos). Confira de novo o teste de silhueta.

## Integração no jogo
- Substitua os quadradinhos da tropa pelos sprites dos terços **de costas**, e as ameaças pelos inimigos **de frente**, seguindo as seções 4, 5 e 7 da skill:
  - um terço por formação, sempre o da ordem ativa;
  - fileiras de baixo desenhadas por cima das de cima;
  - tons de pele sorteados por soldado.
- **Animações** da seção 7:
  - balanço e pulinhos, com a agitação crescendo com o ruído;
  - saída, entrada e giro de troca de terço, disparados pela **atualização de cada neurônio** (exponha um evento no `hopfield.js` sem mudar a lógica);
  - golpes com soldados arremessados, poeira e tremor no Erro;
  - notas como carimbos;
  - marcha e ações dos inimigos.
- **Tamanho da tropa:** o soldado ficou pequeno demais em relação ao mapa. Aumente sem encurtar o caminho das ameaças:
  - o soldado é desenhado **maior que a célula**, sobrepondo levemente os vizinhos;
  - a grade pode ficar um pouco mais larga dentro do campo.
  Crie **três escalas** para eu escolher jogando:
  - **P:** soldado ≈ 1,25 × a célula, com a grade atual;
  - **M:** ≈ 1,45 ×, com a grade ~15% mais larga;
  - **G:** ≈ 1,6 ×, com a grade ~25% mais larga.
  Os inimigos ficam proporcionais (~1,5 × o soldado; a artilharia, maior). A troca entre as escalas é uma tecla de teste, por exemplo `T`, que mostra a escala ativa num canto e **não entra na versão final**.
  Nas três escalas, a tropa inteira tem que caber no campo e não pode cobrir a faixa de entrada das ameaças.

## Testes e entrega
- A suíte e os bots continuam passando, com os **mesmos números**.
- Acrescente testes de render:
  - a conversão dos sprites acontece uma única vez;
  - nada é convertido a cada quadro;
  - nas três escalas e nas quatro resoluções, a tropa cabe no campo;
  - o desempenho fica dentro do orçamento (meça o pior quadro com a tropa inteira em transição).
- Entregue:
  - capturas do jogo nas três escalas, em 1366×768 e 1920×1080, em pelo menos dois trechos (campo e mata);
  - uma sequência de quadros de uma troca de formação e de um golpe de Erro;
  - o antes e depois da textura;
  - o novo teste de silhueta;
  - a lista de verificação preenchida.
- Depois, **pare e espere** eu escolher a escala e aprovar.
