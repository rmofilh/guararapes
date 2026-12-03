// Apresentação embutida: os 15 folhetos do roteiro, na ordem, com o texto do "Na tela" sem
// reescrever; a navegação pelo teclado e pelo mouse; as demonstrações determinísticas, na rede de
// verdade (o folheto 10 sempre numa falsa memória); os tamanhos mínimos nas 4 resoluções; sair da
// apresentação não muda a partida seguinte; e o desenho fica no orçamento, sem refazer folhas.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setContext, setCanvasFactory } from '../src/render/ctx.js';
import { fakeContext, fakeCanvas } from './fakecanvas.js';
import { setFonteSvg, setRasterizador, pastaDoSvg } from '../src/art/sprites.js';
import { carregarArte, prepararArte } from '../src/render/arte.js';
import { computeLayout } from '../src/render/layout.js';
import { draw } from '../src/render/renderer.js';
import { folhasDesenhadas } from '../src/art/folheto.js';
import { createGame } from '../src/game/battle.js';
import { criarApresentacao } from '../src/apresentacao/controle.js';
import { FOLHETOS, ALGORITMO_TROPA, ALGORITMO_SCHKOPPE } from '../src/apresentacao/folhetos.js';
import { prepararApresentacao, folhaDoSlide, botoesDaNav, botaoSob, PISO, soldadoSob, centroDoSoldado } from '../src/apresentacao/palco.js';
import { PATTERNS, N } from '../src/net/formations.js';
import { COLLAPSE_M } from '../src/config.js';
import { resetEffects, updateEffects } from '../src/render/effects.js';
import { DT, perfectBot } from './helpers.js';

setCanvasFactory(fakeCanvas);
setContext(fakeContext());
setFonteSvg(async nome => readFileSync(new URL(`../assets/${pastaDoSvg(nome)}/${nome}.svg`, import.meta.url), 'utf8'));
setRasterizador(async (svg, W, H) => fakeCanvas(W, H));

const SIZES = [[1366, 768], [1920, 1080], [1600, 900], [1280, 1024]];
const ROTEIRO = readFileSync(new URL('../docs/apresentacao/roteiro.md', import.meta.url), 'utf8');

// Seção de um folheto no roteiro (do "### n." até o próximo "###" ou "##").
function secao(n) {
  const resto = ROTEIRO.slice(ROTEIRO.indexOf(`### ${n}. `) + 4);
  const fim = resto.search(/\n##/);
  return resto.slice(0, fim < 0 ? undefined : fim);
}
const naTela = n => secao(n).match(/\*\*Na tela:\*\* (.+)/)[1].trim();
const tabelaDo = n => secao(n).split('\n').filter(l => l.startsWith('|') && !l.startsWith('| ---')).map(l => l.split('|').slice(1, -1).map(c => c.trim()));
const blocoDe = (n, tipo) => [...secao(n).matchAll(new RegExp('```' + tipo + '\\n([\\s\\S]*?)\\n```', 'g'))].map(m => m[1]);

// Uma partida com a apresentação ligada como no main.js (sem tela).
function nova(seed = 7, ganchos = {}) {
  const game = createGame({ seed });
  const a = criarApresentacao(game, ganchos);
  game.net.onUpdate = (i, b, d) => { if (a.ativa()) a.neuronio(i, b, d); };
  return { game, a };
}

// ---------------------------------------------------------------- conteúdo
test('os 15 folhetos, na ordem e com os títulos do roteiro', () => {
  const titulos = [...ROTEIRO.matchAll(/^### (\d+)\. (.+?) · \d+:\d+$/gm)].map(m => [+m[1], m[2]]);
  assert.equal(titulos.length, 15);
  assert.equal(FOLHETOS.length, 15);
  FOLHETOS.forEach((f, i) => { assert.equal(f.n, i + 1); assert.equal(titulos[i][0], i + 1); assert.equal(f.titulo, titulos[i][1]); });
});

test('o texto de cada folheto é o "Na tela" do roteiro, sem reescrever', () => {
  const F = n => FOLHETOS[n - 1];
  // 1: "Guararapes · uma rede de Hopfield em formação de batalha." (o resto descreve a xilogravura)
  assert.ok(naTela(1).startsWith(`${F(1).tituloNaFolha} · ${F(1).corpo[0]}`));
  assert.equal(F(1).xilo, 'capa');
  // os de texto corrido: as frases do roteiro, na ordem, só com quebras de linha
  for (const n of [2, 3, 5, 6, 9, 10, 11]) assert.equal(F(n).corpo.join(' '), naTela(n), `folheto ${n}`);
  assert.equal(F(3).xilo, 'lideres');
  // as tabelas do 4 e do 13, célula por célula
  for (const n of [4, 13]) assert.deepEqual([F(n).tabela.cab, ...F(n).tabela.linhas], tabelaDo(n), `folheto ${n}`);
  // 13: a linha da validação
  assert.equal(F(13).depois[0], naTela(13).split('a linha sobre a validação: ')[1]);
  // as fórmulas (7, 8 e 12) e os algoritmos (8 e 12), linha por linha, com a indentação
  assert.deepEqual(F(7).formulas, ['formula-hebb']); assert.equal(blocoDe(7, 'latex').length, 1);
  assert.deepEqual(F(8).formulas, ['formula-atualizacao', 'formula-energia']); assert.equal(blocoDe(8, 'latex').length, 2);
  assert.deepEqual(F(12).formulas, ['formula-lvq']); assert.equal(blocoDe(12, 'latex').length, 1);
  assert.deepEqual(ALGORITMO_TROPA, blocoDe(8, 'text')[0].split('\n'));
  assert.deepEqual(ALGORITMO_SCHKOPPE, blocoDe(12, 'text')[0].split('\n'));
  // as páginas do 12 cobrem o algoritmo inteiro, sem repetir linha
  assert.deepEqual(F(12).algoritmo.paginas.flatMap(([de, ate]) => Array.from({ length: ate - de }, (_, k) => de + k)),
    ALGORITMO_SCHKOPPE.map((_, k) => k));
  // 14: "Jogar."; 15: a tela final da partida
  assert.ok(naTela(14).startsWith(`${F(14).opcoes[0]}.`));
  assert.ok(F(15).fim);
  // a Fala não entra
  const tudo = JSON.stringify(FOLHETOS);
  for (const n of [2, 5, 8]) assert.ok(!tudo.includes(secao(n).match(/\*\*Fala:\*\* "(.{30})/)[1]), `fala do ${n} na tela`);
});

test('as folhas desenham o texto inteiro (a quebra de linha não corta nem troca palavras)', async () => {
  const L = computeLayout(1366, 768, 1, 'apresentacao');
  await prepararApresentacao(L);
  FOLHETOS.forEach((f, i) => {
    if (f.fim) return;
    for (let p = 0; p < (f.paginas || 1); p++) {
      const blocos = folhaDoSlide(L, i, false, p).spec.conteudo?.blocos || [];
      const corpos = blocos.filter(b => b.tipo === 'corpo').map(b => b.linhas.join(' '));
      assert.deepEqual(corpos, [f.corpo, f.depois].filter(Boolean).map(ps => ps.join(' ')), `folheto ${f.n}`);
      const tab = blocos.find(b => b.tipo === 'tabela');
      if (f.tabela) assert.equal(tab.textos.join(' '), [...f.tabela.cab, ...f.tabela.linhas.flat()].join(' '), `folheto ${f.n}`);
    }
  });
});

// ---------------------------------------------------------------- navegação
test('navegação pelo teclado: ← → andam (e as páginas do 12), param no 14; Espaço só onde há demonstração; Esc volta ao menu', () => {
  const { game, a } = nova();
  a.entrar(0);
  assert.equal(game.state.mode, 'apresentacao');
  assert.ok(a.tecla('ArrowLeft')); assert.equal(game.state.apresentacao.i, 0);
  const passos = [];
  for (let k = 0; k < 20; k++) { a.tecla('ArrowRight'); passos.push(`${game.state.apresentacao.i + 1}.${game.state.apresentacao.pagina + 1}`); }
  assert.deepEqual(passos.slice(0, 14), ['2.1', '3.1', '4.1', '5.1', '6.1', '7.1', '8.1', '9.1', '10.1', '11.1', '12.1', '12.2', '13.1', '14.1']);
  assert.ok(passos.slice(14).every(p => p === '14.1'), 'passou do 14');
  for (let k = 0; k < 20; k++) a.tecla('PageUp');
  assert.equal(game.state.apresentacao.i, 0);
  a.entrar(3); assert.equal(a.demonstrar(), false);   // o 4 não tem demonstração
  a.entrar(4); assert.equal(a.demonstrar(), true);
  // as teclas de ordem só no folheto 9
  assert.equal(a.tecla('KeyA'), false);
  a.entrar(8); assert.equal(a.tecla('KeyS'), true); assert.equal(game.state.target, 1); assert.ok(game.net.biasActive);
  assert.ok(a.tecla('Escape'));
  assert.equal(game.state.mode, 'menu');
  assert.equal(game.state.apresentacao, undefined);
});

test('navegação pelo mouse: os carimbos fazem o mesmo que as teclas; o clique num soldado mostra as ligações (4 resoluções)', () => {
  for (const [W, H] of SIZES) {
    const L = computeLayout(W, H, 1, 'apresentacao'), { game, a } = nova();
    const centro = acao => { const b = botoesDaNav(L).find(b => b.acao === acao); return [b.x + b.w / 2, b.y + b.h / 2]; };
    for (const b of botoesDaNav(L)) {
      assert.ok(b.y + b.h <= H && b.x >= 0 && b.x + b.w <= L.field.x, `${W}×${H}: ${b.acao} fora da coluna`);
      assert.ok(b.y >= L.palco.larga.fundo, `${W}×${H}: ${b.acao} sob a folha larga`);
    }
    a.entrar(4);
    a.acoes[botaoSob(L, ...centro('proximo')).acao](); assert.equal(game.state.apresentacao.i, 5);
    // folheto 6: cada soldado é achado pelo próprio centro
    for (const i of [0, 44, 99]) assert.equal(soldadoSob(L, ...centroDoSoldado(L, i)), i);
    assert.ok(a.ligacoesDe(soldadoSob(L, ...centroDoSoldado(L, 27)))); assert.equal(game.state.apresentacao.ligacao, 27);
    a.acoes[botaoSob(L, ...centro('anterior')).acao](); assert.equal(game.state.apresentacao.i, 4);
    assert.equal(a.ligacoesDe(3), false);   // fora do folheto 6, o clique na tropa não faz nada
    assert.equal(botaoSob(L, ...centro('demonstrar')).acao, 'demonstrar');
    a.acoes[botaoSob(L, ...centro('sair')).acao](); assert.equal(game.state.mode, 'menu');
    assert.equal(botaoSob(L, L.field.x + 10, 10), null);
  }
});

test('folheto 14 abre a partida normal (Espaço, Enter ou "Jogar")', () => {
  let jogou = 0;
  const { a } = nova(7, { jogar: () => jogou++ });
  a.entrar(13);
  a.tecla('Space'); a.tecla('Enter'); a.demonstrar();
  assert.equal(jogou, 3);
});

// ---------------------------------------------------------------- demonstrações
// Roda a demonstração do folheto i por até `seg` segundos; devolve o que aconteceu.
function rodar(i, seg = 8, ganchos = {}, ate = d => d.fim) {
  const { game, a } = nova(7, ganchos);
  a.entrar(i);
  a.demonstrar();
  const estados = new Set(), ms = [];
  let t = 0;
  for (; t < seg && !ate(game.state.apresentacao.demo); t += DT) {
    a.passo(DT);
    estados.add(game.state.apresentacao.destaque);
    ms.push([0, 1, 2].map(k => game.net.overlap(k)));
  }
  const d = game.state.apresentacao.demo;
  return { game, a, d, t, estados, ms, v: Array.from(game.net.v).join(''), m: PATTERNS.map((_, k) => game.net.overlap(k)) };
}

test('demonstrações 5 e 8: determinísticas, na rede de verdade, e a tropa se recompõe; no 8 o destaque segue a rede', () => {
  for (const i of [4, 7]) {
    const r1 = rodar(i), r2 = rodar(i);
    assert.equal(r1.v, r2.v, `folheto ${i + 1}: o estado final mudou`);
    assert.equal(r1.d.resultado, 'formada');
    assert.ok(r1.m[0] >= COLLAPSE_M, `folheto ${i + 1}: m = ${r1.m[0]}`);
    assert.ok(r1.t < 3, `folheto ${i + 1}: demorou ${r1.t.toFixed(2)} s`);
  }
  const r = rodar(7);
  for (const e of ['inicio', 'passo', 'formada']) assert.ok(r.estados.has(e), `faltou o destaque ${e}`);
  assert.ok(r.game.state.apresentacao.atualizacoes > 100, 'o passo <4.2> conta as atualizações de neurônio');
});

test('demonstração 10: cai SEMPRE numa falsa memória (mistura), e os erros seguidos apagam a memória', () => {
  const finais = new Set();
  for (let k = 0; k < 3; k++) {
    const r = rodar(9, 12);
    assert.equal(r.d.resultado, 'falsa', 'não caiu na falsa memória');
    // a rede parou longe das formações e das inversas (uma mistura)
    const parada = r.ms[Math.round(r.d.parouEm / DT) - 1];
    assert.ok(Math.max(...parada) < COLLAPSE_M && Math.min(...parada) > -COLLAPSE_M, `parou em ${parada}`);
    assert.ok(r.d.apagada && r.game.net.integrity() <= 0, 'a memória não se apagou');
    assert.ok(r.d.erros >= 3 && r.d.erros <= 8, `${r.d.erros} erros`);
    finais.add(r.v + '|' + r.d.erros);
  }
  assert.equal(finais.size, 1, 'a demonstração mudou de uma vez para outra');
  // o terço de cada soldado que entra é o da formação a que aquele lugar pertence (terços misturados)
  const { game, a } = nova();
  a.entrar(9); a.demonstrar();
  for (let t = 0; t < 2; t += DT) a.passo(DT);
  const tercos = new Set();
  for (let i = 0; i < N; i++) if (game.net.v[i] > 0) tercos.add(a.tercoPara(i, 0));
  assert.ok(tercos.size >= 2, `só ${[...tercos]} terço(s)`);
});

test('demonstração 6: Espaço percorre soldados; as ligações são os pesos da rede (99, simétricas)', () => {
  const { game, a } = nova();
  a.entrar(5);
  const vistos = [];
  for (let k = 0; k < 5; k++) { a.demonstrar(); vistos.push(game.state.apresentacao.ligacao); }
  assert.deepEqual(vistos, FOLHETOS[5].demo.roteiro);
  const W = a.cena().net.W, i = vistos[0];
  assert.equal(W[i * N + i], 0);
  for (let j = 0; j < N; j++) assert.equal(W[i * N + j], W[j * N + i]);
});

test('demonstração 7: o painel de W mostra a regra de Hebb com 1, 2 e 3 formações; no fim, o W da rede', () => {
  const { game, a } = nova();
  a.entrar(6); a.demonstrar();
  const vistas = [a.cena().net.W];
  for (let t = 0; t < 6; t += DT) { a.passo(DT); if (a.cena().net.W !== vistas[vistas.length - 1]) vistas.push(a.cena().net.W); }
  assert.equal(vistas.length, 3);
  assert.deepEqual(Array.from(vistas[2]), Array.from(game.net.W));
  // com uma formação, o peso entre dois soldados da linha é +1/N
  const p = PATTERNS[0], i = p.indexOf(1), j = p.indexOf(1, i + 1);
  assert.ok(Math.abs(vistas[0][i * N + j] - 1 / N) < 1e-6);
  assert.notEqual(a.cena().net, game.net);    // é uma vista: a rede da tropa não muda
  a.proximo(); assert.equal(a.cena().net, game.net);
});

test('demonstração 9: A, S e D em sequência; a prontidão chega a 100% em cada formação', () => {
  const r = rodar(8, 7, {}, () => false);
  for (const k of [0, 1, 2]) assert.ok(r.ms.some(m => m[k] >= 0.999), `formação ${k} não se completou`);
  assert.equal(r.game.state.target, 2);
  assert.equal(r.game.net.biasActive, false);   // o limiar desliga depois de 0,5 s
});

test('demonstrações 11 e 12: a partida do bot com fraqueza, adiantada e ao vivo; as fases do algoritmo acendem', () => {
  const pedidos = [];
  const { game, a } = nova(7, { comparar: spec => pedidos.push(spec) });
  a.entrar(10); a.demonstrar();
  // adiantada em pedaços: até ficar pronta, a cena é a rede do folheto
  assert.ok(a.preparando); assert.equal(a.cena().state, game.state);
  let quadros = 0;
  while (a.preparando) { a.passo(DT); quadros++; }
  assert.ok(quadros >= 3, `adiantou em ${quadros} quadro(s): um quadro longo`);
  const p = a.partida;
  assert.ok(p.g.state.t >= 60 && p.g.state.mode === 'play');
  assert.ok(p.g.state.lesson, 'Schkoppe ainda não aprendeu nada');
  const s1 = JSON.stringify([p.g.state.score, p.g.state.stats, p.g.state.lvqConf]);
  assert.equal(a.cena().state, p.g.state);
  for (let t = 0; t < 1; t += DT) a.passo(DT);
  // do 11 para o 12, a mesma partida continua; no 12, Espaço pede a comparação (50 + 50 partidas)
  a.proximo();
  assert.equal(a.partida, p);
  a.demonstrar();
  assert.deepEqual(pedidos, [{ partidas: 50, semente: 1000 }]);
  const estados = new Set();
  for (let t = 0; t < 12; t += DT) { a.passo(DT); estados.add(game.state.apresentacao.destaque); }
  assert.ok(estados.has('operacao') && estados.has('treino'), [...estados].join(','));
  a.proximo(); a.proximo();   // página 2 e o 13: a partida para
  assert.equal(a.partida, null);
  assert.equal(a.cena().state, game.state);
  // determinística: a mesma partida adiantada
  const { a: b } = nova(7);
  b.entrar(10); b.demonstrar();
  while (b.preparando) b.passo(DT);
  assert.equal(JSON.stringify([b.partida.g.state.score, b.partida.g.state.stats, b.partida.g.state.lvqConf]), s1);
});

test('demonstração 11: no fim da partida do bot, ela recomeça adiantada, sem tela final e sem quadro longo', () => {
  const { a } = nova(7);
  a.entrar(10); a.demonstrar();
  let t = 0, pior = 0;
  for (; t < 200 && !(a.preparando && a.partida); t += DT) a.passo(DT);
  assert.ok(a.preparando && a.partida, 'a partida do bot não terminou');
  const fim = a.partida.g.state.mode;
  assert.ok(fim === 'over' || fim === 'win');
  assert.equal(a.cena().state.mode, 'play');   // a partida que acabou fica parada, sem a tela final
  const antiga = a.partida;
  while (a.preparando) { const t0 = performance.now(); a.passo(DT); pior = Math.max(pior, performance.now() - t0); }
  assert.notEqual(a.partida, antiga);
  assert.ok(a.partida.g.state.t >= 60 && a.cena().state === a.partida.g.state);
  assert.ok(pior < 10, `pior passo ${pior.toFixed(1)} ms`);
});

// ---------------------------------------------------------------- tamanhos
test('todas as folhas cabem no palco, acima da tropa, com texto ≥ 18 px e algoritmo e tabela ≥ 15 px (4 resoluções)', async () => {
  for (const [W, H] of SIZES) {
    const L = computeLayout(W, H, 1, 'apresentacao');
    await prepararApresentacao(L);
    FOLHETOS.forEach((f, i) => {
      if (f.fim) return;
      for (let p = 0; p < (f.paginas || 1); p++) {
        const r = folhaDoSlide(L, i, false, p), T = r.spec.tamanhos, onde = `${W}×${H} folheto ${f.n}.${p + 1}`;
        assert.ok(r.cabe, `${onde}: ${r.f.alca + r.f.altura} px de folha para ${r.livre} livres`);
        assert.ok(T.texto >= PISO.texto && T.alg >= PISO.alg && T.tab >= PISO.tab, `${onde}: ${JSON.stringify(T)}`);
        assert.ok(r.f.plano.tt >= PISO.texto, `${onde}: título com ${r.f.plano.tt} px`);
        assert.ok(r.area.fundo <= (f.largura === 'larga' ? L.troop.y : L.nav.y), `${onde}: desce sobre a tropa ou a navegação`);
        for (const b of r.spec.conteudo?.blocos || []) if (b.largura) assert.ok(b.largura <= r.f.largura - 2 * r.spec.margem + 1, `${onde}: ${b.tipo} sai da folha`);
        if (f.xilo === 'lideres') { const rw = r.spec.xilo.cssW / 3.32; assert.ok(rw >= 99.5 && rw <= 140.5, `${onde}: retratos com ${rw.toFixed(0)} px`); }
      }
    });
  }
});

// ---------------------------------------------------------------- a partida seguinte
test('sair da apresentação não muda a partida seguinte', () => {
  const partida = (antes) => {
    const g = createGame({ seed: 3 });
    if (antes) {
      const a = criarApresentacao(g);
      g.net.onUpdate = (i, b, d) => { if (a.ativa()) a.neuronio(i, b, d); };
      for (const i of [7, 9, 6, 8, 10]) { a.entrar(i); a.demonstrar(); for (let t = 0; t < 1.5; t += DT) a.passo(DT); }
      a.tecla('ArrowLeft'); a.demonstrar();
      for (let t = 0; t < 0.4; t += DT) a.passo(DT);
      a.sair();
    }
    g.start(11);
    for (let t = 0; t < 40 && g.state.mode !== 'over'; t += DT) { if (g.state.mode === 'play') perfectBot(g); g.update(DT); g.state.events.length = 0; }
    const s = g.state;
    // os pesos, não o contador de versões (que só serve ao cache do painel)
    return JSON.stringify([s.mode, s.t.toFixed(4), s.score, s.stats, s.best, Array.from(g.net.v).join(''), Array.from(g.net.W).join(','), g.net.integrity()]);
  };
  assert.equal(partida(true), partida(false));
});

// ---------------------------------------------------------------- desempenho
test('desempenho: a apresentação desenha no orçamento, sem refazer folhas a cada quadro', async () => {
  await carregarArte();
  const VIEW = { W: 1366, H: 768, DPR: 1, fullscreen: false };
  const L = computeLayout(VIEW.W, VIEW.H, 1, 'apresentacao');
  await prepararArte(L); await prepararApresentacao(L);
  const { game, a } = nova(7, { reiniciar: (v, k) => resetEffects(v, k, 1648) });
  const tempos = [];
  for (const i of [7, 11, 5]) {   // o algoritmo, a partida do bot (com a placa da comparação) e as ligações
    a.entrar(i); a.demonstrar();
    for (let q = 0; q < 10; q++) { a.passo(DT); const c = a.cena(); draw(c.state, c.net, VIEW, game.state.apresentacao); }   // aquece
    const antes = folhasDesenhadas();
    for (let q = 0; q < 240; q++) {
      const t0 = performance.now();
      a.passo(DT);
      const c = a.cena();
      updateEffects(DT, c.net.v, c.state);
      draw(c.state, c.net, VIEW, game.state.apresentacao);
      tempos.push(performance.now() - t0);
    }
    assert.ok(folhasDesenhadas() - antes <= 4, `folheto ${i + 1}: ${folhasDesenhadas() - antes} folhas refeitas em 240 quadros`);
  }
  tempos.sort((x, y) => x - y);
  const media = tempos.reduce((x, y) => x + y, 0) / tempos.length, pior = tempos[tempos.length - 1];
  console.log(`# apresentação (passo + desenho, contexto falso): média ${media.toFixed(3)} ms · pior ${pior.toFixed(3)} ms`);
  assert.ok(media < 4, `média ${media.toFixed(2)} ms`);
  assert.ok(pior < 16.7, `pior ${pior.toFixed(2)} ms`);
});
