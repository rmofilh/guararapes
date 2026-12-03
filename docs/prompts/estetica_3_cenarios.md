Etapa 3 da skill `arte-guararapes`: **cenários e eventos**. Siga a skill em tudo, principalmente a seção 9. Não mexa em folhetos, telas nem painéis (etapas 4 e 5), nem na rede, nas regras ou nos tempos.

## Parte A — Desempenho que se ajusta sozinho (faça primeiro)
Não tenho acesso ao PC do laboratório para medir. O jogo precisa se proteger sozinho, sem nunca mexer na lógica.

1. **Guardar o que não muda:**
   - chão de cada trecho desenhado uma vez em imagem e só deslocado na rolagem;
   - molduras e fundos dos painéis em imagem pronta;
   - painéis redesenhados só quando os valores mudam.
2. **Qualidade automática:** o jogo mede o tempo dos últimos quadros. Se o p95 passar de ~14 ms por 2 s seguidos, ele desce um nível:
   - **nível 1:** menos partículas, poeira e fumaça;
   - **nível 2:** o campo é desenhado com menos pixels (escala ~0,75) e ampliado na tela;
   - **nível 3:** a agitação dos soldados parados fica mais simples.
   Quando o jogo fica estável por vários segundos, ele sobe de volta. O nível nunca afeta a rede, os tempos ou o resultado da partida.
3. Um parâmetro na URL (por exemplo `#qualidade=2`) fixa o nível, para testes.

**Testes da Parte A:**
- com quadros lentos simulados, a qualidade desce, e com quadros rápidos, ela sobe;
- com a mesma semente, a partida é idêntica em todos os níveis;
- a medição de desempenho de antes, refeita depois da Parte A, deve cair.

## Parte B — Cenários dos trechos (seção 9)
Todos vistos de cima, com textura de xilogravura, rolagem contínua e uma faixa de transição entre os trechos, sem cortes bruscos.

| Trecho | Cenário |
|---|---|
| Boqueirão | terra vermelha, capim seco e pedras, com as encostas do morro estreitando as bordas do campo. É só visual: os pontos de entrada das ameaças não mudam. |
| Campo aberto | canavial em fileiras e trilhas de terra |
| Mata fechada | copas entalhadas, troncos e cipós nas bordas. As copas cobrem **exatamente a mesma área** que a folhagem atual, porque a regra de visibilidade não pode mudar. |
| Mangue | lama, poças, raízes de mangue em arco e caranguejos que fogem quando a tropa passa |
| Chegada a Recife | casario holandês de frontões, pontes, e o mar com navios no alto do campo |

Corrija também as 6 cores fora da paleta no `field.js`.

## Parte C — Visual dos eventos
- **Sol escaldante:** um sol de cordel, com raios triangulares, num canto do campo, e uma luz quente sobre a cena.
- **Fumaça de pólvora:** nuvens em espirais de xilogravura. A regra continua idêntica: o vulto fica visível o tempo todo, e o tipo só aparece nos últimos ~50% do trajeto.
- **Mercenários fogem:** alguns vultos holandeses correndo para fora do campo.
- **Ordem de Schkoppe:** por enquanto, só uma marca discreta no campo. O retrato dele entra no folheto da etapa 4.

## Legibilidade sobre cada chão
- **Teste de silhueta em cinza em cada trecho:** os 3 terços e os 3 inimigos têm que continuar distinguíveis sobre cada chão.
- **Carimbos:** confira se Perfeito, Bom e Erro continuam legíveis sobre cada chão. Se o ocre do "Perfeito" sumir em algum, me mostre as opções antes de mudar.
- **Ameaças:** continuam claras sobre o chão e sob as copas.

## Testes e entrega
- A suíte e os bots continuam passando, com os mesmos números. Os testes de visibilidade da mata e da fumaça continuam valendo sem mudança.
- Entregue:
  - capturas de cada trecho e de cada evento, em 1366×768 e 1920×1080;
  - o teste de cinza por trecho;
  - uma tabela de desempenho com a média, o p99 e o pior quadro, antes e depois da Parte A e em cada nível de qualidade;
  - a lista de verificação da skill.
- Depois, **pare e espere** a minha aprovação.
