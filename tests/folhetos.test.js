// Folhetos e telas (estética, etapa 4, e correção C1): os avisos da partida ficam no alto do campo,
// pequenos, translúcidos sobre uma ameaça e duram no máximo 1,6 s; trecho e evento nunca se sobrepõem; os menus funcionam pelo teclado
// (e o clique acerta a opção mesmo com a folha girada); nada é redesenhado a cada quadro; e os textos
// cabem na folha, com 13 px ou mais.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setContext, setCanvasFactory } from '../src/render/ctx.js';
import { fakeContext, fakeCanvas, estimateWidth } from './fakecanvas.js';
import { setFonteSvg, setRasterizador, conversoes, pastaDoSvg } from '../src/art/sprites.js';
import { carregarArte, prepararArte } from '../src/render/arte.js';
import { computeLayout } from '../src/render/layout.js';
import { draw } from '../src/render/renderer.js';
import { folhasDesenhadas, criarFolheto } from '../src/art/folheto.js';
import { avisos, AVISO, varalDaPartida, folhetoAviso, opcoesAviso, relogioTelas, andarTelas, reiniciarTelas, desenharTelas, opcaoSob, desenharAvisos,
  varalDasTelas, folhetoGrande, impulsoGrande } from '../src/render/folhetos.js';
import { teclaDeMenu, qualMenu } from '../src/game/menus.js';
import { createGame } from '../src/game/battle.js';
import { scheduleEvents, DRAWN } from '../src/game/events.js';
import { SEGMENTS } from '../src/game/route.js';
import { makeRng } from '../src/engine/random.js';
import { musica } from '../src/engine/musica.js';
import { DT, perfectBot } from './helpers.js';

setCanvasFactory(fakeCanvas);
setContext(fakeContext());
setFonteSvg(async nome => readFileSync(new URL(`../assets/${pastaDoSvg(nome)}/${nome}.svg`, import.meta.url), 'utf8'));
setRasterizador(async (svg, W, H) => fakeCanvas(W, H));

const SIZES = [[1366, 768], [1920, 1080], [1600, 900], [1280, 1024]];
const todosOsAvisos = () => [
  ...SEGMENTS.map((s, i) => ({ tipo: 'trecho', id: s.id, i, k: i })),
  ...DRAWN.map((kind, j) => ({ tipo: 'evento', kind, k: 6 + j }))
];

test('avisos da partida: no alto do campo, abaixo da barra de progresso, sem descer além do teto (4 resoluções)', async () => {
  await carregarArte();
  for (const [W, H] of SIZES) {
    const L = computeLayout(W, H, 1);
    await prepararArte(L);
    const v = varalDaPartida(L), teto = L.strip.h + 0.24 * H;   // o quarto de cima do campo
    // o pregador (a única peça acima do barbante) fica abaixo da barra de progresso
    assert.ok(v.y - todosOsAvisos().reduce((m, a) => Math.max(m, folhetoAviso(L, a).pregador.h), 0) * 0.55 >= L.strip.h, `${W}×${H}: pregador sobre a barra`);
    for (const a of todosOsAvisos()) {
      const f = folhetoAviso(L, a), o = opcoesAviso(f, a, L);
      assert.ok(f.largura <= 0.3 * L.field.w + 1, `${W}×${H}: aviso com ${f.largura} px (60% do de antes = ${0.3 * L.field.w})`);
      for (let e = 0; e <= AVISO.dur + 0.05; e += 0.01) {
        const ps = f.pose(e, o);
        if (!ps.visivel) continue;
        const cs = f.cantos({ px: v.px, y: v.y, ps });
        // com o recorte, a folha só aparece abaixo do barbante
        const ys = cs.map(c => Math.max(c[1], v.y)), xs = cs.map(c => c[0]);
        assert.ok(Math.min(...ys) >= L.strip.h, `${W}×${H} ${a.id || a.kind} e=${e.toFixed(2)}: cobre a barra`);
        assert.ok(Math.max(...ys) <= teto, `${W}×${H} ${a.id || a.kind} e=${e.toFixed(2)}: desce até ${Math.max(...ys).toFixed(0)} (teto ${teto.toFixed(0)})`);
        assert.ok(Math.min(...xs) >= L.field.x && Math.max(...xs) <= L.field.x + L.field.w, `${W}×${H} ${a.id || a.kind}: sai do campo`);
      }
    }
  }
});

test('avisos da partida: duram no máximo 1,6 s (a folha já subiu no fim)', async () => {
  await carregarArte();
  const L = computeLayout(1366, 768, 1);
  await prepararArte(L);
  assert.ok(AVISO.dur <= 1.6);
  for (const a of todosOsAvisos()) {
    const f = folhetoAviso(L, a), o = opcoesAviso(f, a, L);
    assert.equal(f.pose(AVISO.dur, o).visivel, false);
    assert.equal(f.pose(-0.01, o).visivel, false);
  }
  for (let sd = 1; sd <= 300; sd++) for (const a of avisos(scheduleEvents(makeRng(sd)))) assert.ok(a.fim - a.inicio <= 1.6 + 1e-9);
});

test('avisos da partida: translúcidos (30%) com uma ameaça desenhada por baixo; escondida na mata não conta', async () => {
  await carregarArte();
  for (const [W, H] of SIZES) {
    const L = computeLayout(W, H, 1);
    await prepararArte(L);
    const a = avisos([])[1];   // campo aberto, em 20 s
    // ameaça na coluna do centro, com os pés logo abaixo da folha durante todo o aviso
    const sob = (extra = {}) => ({ col: 4, type: 1, t0: a.inicio - 0.3, t1: a.inicio + 40, visibleFrom: a.inicio - 0.3, ...extra });
    const rodar = threats => {
      reiniciarTelas();
      let r = null;
      for (let t = a.inicio; t < a.inicio + 0.9; t += DT) r = desenharAvisos(fakeContext(), L, { mode: 'play', t, agenda: [], threats }) || r;
      return r;
    };
    assert.ok(Math.abs(rodar([sob()]).alfa - 0.3) < 0.02, `${W}×${H}: com ameaça por baixo`);
    assert.equal(rodar([]).alfa, 1, `${W}×${H}: sem ameaça`);
    assert.equal(rodar([sob({ visibleFrom: a.inicio + 30 })]).alfa, 1, `${W}×${H}: ameaça escondida não conta`);
    // longe dos lados da folha, também não
    assert.equal(rodar([sob({ col: 0 }), sob({ col: 9 })].filter(th => {
      const x = L.troop.x + th.col * L.troop.pitchX; return x < L.field.x + L.field.w * 0.3 || x > L.field.x + L.field.w * 0.7;
    })).alfa, 1, `${W}×${H}: ameaça ao lado`);
  }
});

test('trecho e evento nunca se sobrepõem, e o evento tem prioridade: entra na hora', () => {
  const conferir = (agenda, rotulo) => {
    const lista = avisos(agenda);
    for (let i = 1; i < lista.length; i++) assert.ok(lista[i].inicio >= lista[i - 1].fim + AVISO.folga - 1e-9, `${rotulo}: ${i}`);
    // nenhum aviso some; o do evento sai exatamente no início do evento; o do trecho espera no máximo
    // o tempo de um evento que começa logo depois dele (menos de 2 avisos)
    assert.equal(lista.length, SEGMENTS.length + agenda.length);
    for (const a of lista) {
      if (a.tipo === 'evento') assert.equal(a.inicio, a.t, `${rotulo}: evento ${a.kind} atrasado`);
      else assert.ok(a.inicio - a.t <= 2 * (AVISO.dur + AVISO.folga) + 1e-9, `${rotulo}: trecho atrasado ${(a.inicio - a.t).toFixed(2)} s`);
    }
  };
  for (let sd = 1; sd <= 300; sd++) conferir(scheduleEvents(makeRng(sd)), `semente ${sd}`);
  // evento começando junto com um trecho (ou logo depois dele): o do evento na hora, o do trecho depois
  const colado = [{ kind: 'sol', start: 45, end: 58 }, { kind: 'schkoppe', start: 90.5, end: 102 }];
  conferir(colado, 'colado');
  const l = avisos(colado), mata = l.find(a => a.id === 'mata1'), sol = l.find(a => a.kind === 'sol');
  assert.equal(sol.inicio, 45);
  assert.ok(Math.abs(mata.inicio - (sol.fim + AVISO.folga)) < 1e-9);
  const mata2 = l.find(a => a.id === 'mata2'), sk = l.find(a => a.kind === 'schkoppe');
  assert.equal(sk.inicio, 90.5);
  assert.ok(mata2.inicio >= sk.fim + AVISO.folga - 1e-9, 'o trecho que bateria no evento vai para depois dele');
});

test('folhetos grandes: nunca saem do campo central, nem no pico do balanço (4 resoluções)', async () => {
  await carregarArte();
  for (const [W, H] of SIZES) {
    const L = computeLayout(W, H, 1);
    await prepararArte(L);
    const v = varalDasTelas(L), g = createGame({ seed: 2 });
    const casos = [['menu', g.state], ['intro', g.state], ['pausa', g.state]];
    for (const [mode, loss] of [['win', ''], ['over', 'falsa'], ['over', 'memoria']])
      casos.push(['fim', { ...g.state, mode, loss, score: 999999, best: 99, t: 80, stats: { p: 9, b: 9, e: 9 }, lesson: '' }]);
    for (const [id, s] of casos) {
      const f = folhetoGrande(L, id, s), imp = impulsoGrande(f, L);
      assert.ok(imp > 0.1, `${W}×${H} ${id}: quase sem balanço (${imp.toFixed(2)})`);
      for (const sentido of [1, -1]) for (let e = 0; e <= 6; e += 0.01) {
        const ps = f.pose(e, { acima: v.y, impulso: imp, sentido });
        for (const [x] of f.cantos({ px: v.px, y: v.y, ps }))
          assert.ok(x >= L.field.x && x <= L.field.x + L.field.w, `${W}×${H} ${id} e=${e.toFixed(2)}: canto em ${x.toFixed(1)}`);
      }
    }
  }
});

test('sem o arquivo da música: o menu não mostra a opção nem a tecla M', async () => {
  await carregarArte();
  const L = computeLayout(1366, 768, 1);
  await prepararArte(L);
  const antes = musica.disponivel;
  try {
    const g = createGame({ seed: 1 }), log = [], A = acoes(g, log);
    musica.disponivel = false;
    const recs = [];
    setCanvasFactory((w, h) => fakeCanvas(w, h, r => recs.push(r)));
    const f = folhetoGrande(L, 'menu', g.state);
    setCanvasFactory(fakeCanvas);
    assert.deepEqual(f.plano.opcoes.map(o => o.rotulo), ['Começar a batalha', 'Apresentação']);
    const textos = recs.map(r => r.s).join(' | ');
    assert.doesNotMatch(textos, /Música|M música/);
    teclaDeMenu(g, 'ArrowDown', A); assert.equal(g.state.menuSel || 0, 1);
    teclaDeMenu(g, 'Enter', A); assert.equal(g.state.mode, 'menu');   // (a apresentação: no main.js)
    teclaDeMenu(g, 'ArrowDown', A); assert.equal(g.state.menuSel || 0, 0);
    teclaDeMenu(g, 'Enter', A); assert.equal(g.state.mode, 'intro');
    musica.disponivel = true;
    assert.equal(folhetoGrande(L, 'menu', createGame({ seed: 1 }).state).plano.opcoes.length, 3);
    assert.deepEqual(log, ['apresentacao', 'comecar']);
  } finally { musica.disponivel = antes; setCanvasFactory(fakeCanvas); }
});

// Ações dos menus como as do main.js.
function acoes(g, log) {
  return {
    comecar: () => { log.push('comecar'); g.start(g.state.seed); },
    apresentacao: () => log.push('apresentacao'),
    alternarMusica: () => { log.push('musica'); musica.ligada = !musica.ligada; },
    continuar: () => { log.push('continuar'); g.setPaused(false); },
    reiniciar: () => { log.push('reiniciar'); g.setPaused(false); g.start(g.state.seed + 1); },
    jogarDeNovo: () => { log.push('jogarDeNovo'); g.start(g.state.seed + 1); },
    menuInicial: () => { log.push('menuInicial'); g.toMenu(); }
  };
}
const ate = (g, cond, bot = true) => { for (let i = 0; i < 200 * 60 && !cond(); i++) { if (bot && g.state.mode === 'play') perfectBot(g); g.update(DT); } };

test('menus pelo teclado: menu inicial, pausa e telas finais (setas, Enter e Espaço)', () => {
  const g = createGame({ seed: 3 }), log = [], A = acoes(g, log), k = c => teclaDeMenu(g, c, A);
  musica.ligada = true; musica.disponivel = true;
  // menu inicial: ↓ ↓ Enter liga/desliga a música; ↑ ↑ Enter começa
  assert.equal(qualMenu(g.state), 'menu');
  k('ArrowDown'); assert.equal(g.state.menuSel, 1);
  k('ArrowDown'); assert.equal(g.state.menuSel, 2);
  k('Enter'); assert.equal(musica.ligada, false);
  k('Enter'); assert.equal(musica.ligada, true);
  k('ArrowUp'); k('ArrowUp'); k('Enter');
  assert.equal(g.state.mode, 'intro');
  // durante a partida, os menus não roubam teclas
  ate(g, () => g.state.mode === 'play');
  assert.equal(k('ArrowDown'), false); assert.equal(k('Enter'), false); assert.equal(k('Space'), false);
  // pausa: Espaço continua; ↓ Enter reinicia; ↓ ↓ Enter volta ao menu inicial
  ate(g, () => g.state.t > 5);
  g.setPaused(true); assert.equal(qualMenu(g.state), 'pausa');
  k('Space'); assert.equal(g.state.paused, false);
  g.setPaused(true); k('KeyS'); assert.equal(g.state.pauseSel, 1); k('Enter');
  assert.equal(g.state.mode, 'intro'); assert.equal(g.state.paused, false);
  ate(g, () => g.state.t > 5);
  g.setPaused(true); k('ArrowDown'); k('ArrowDown'); assert.equal(g.state.pauseSel, 2); k('Enter');
  assert.equal(g.state.mode, 'menu'); assert.equal(g.state.paused, false); assert.equal(qualMenu(g.state), 'menu');
  k('Enter'); assert.equal(g.state.mode, 'intro');   // e o menu inicial funciona de novo
  // tela final: ↓ Enter volta ao menu inicial
  ate(g, () => g.state.mode === 'over' || g.state.mode === 'win');
  assert.equal(qualMenu(g.state), 'fim'); assert.equal(g.state.menuSel, 0);
  k('ArrowDown'); k('Enter');
  assert.equal(g.state.mode, 'menu');
  // de novo até o fim: Espaço joga de novo
  k('Space'); assert.equal(g.state.mode, 'intro');
  ate(g, () => g.state.mode === 'over' || g.state.mode === 'win');
  k('Space'); assert.equal(g.state.mode, 'intro');
  assert.deepEqual(log, ['musica', 'musica', 'comecar', 'continuar', 'reiniciar', 'menuInicial', 'comecar', 'menuInicial', 'comecar', 'jogarDeNovo']);
});

test('voltar ao menu não muda a partida seguinte: mesma semente, mesma partida', () => {
  const jogar = g => { g.start(41); ate(g, () => g.state.mode === 'over' || g.state.mode === 'win'); return JSON.stringify([g.state.mode, g.state.t, g.state.score, g.state.stats, Array.from(g.net.v)]); };
  const a = createGame({ seed: 41 }), b = createGame({ seed: 41 });
  const ref = jogar(a);
  jogar(b); b.toMenu();
  assert.equal(b.state.mode, 'menu');
  assert.equal(jogar(b), ref);
});

test('mouse: o clique acerta a opção mesmo com a folha girada', () => {
  const f = criarFolheto({ largura: 420, titulo: 'Pausa', subtitulo: 'a batalha está congelada', opcoes: ['Continuar', 'Reiniciar'] });
  const geo0 = { px: 600, y: 40 };
  for (const e of [0.6, 0.9, 1.3, 3]) {
    const ps = f.pose(e, { acima: 40, impulso: 1.5 }), geo = { ...geo0, ps };
    f.plano.opcoes.forEach((o, i) => {
      // centro da opção na folha → tela (a mesma conta do desenho)
      const qx = o.x + o.w / 2 - f.largura / 2, qy = o.y - o.h * 0.2 + f.alca, c = Math.cos(ps.th), s = Math.sin(ps.th);
      const ceder = Math.min(10, f.largura * 0.02);
      const X = geo.px + ps.dx + qx * c - qy * s, Y = geo.y + ceder + ps.dy + qx * s + qy * c;
      assert.equal(f.opcaoEm(X, Y, geo), i, `e=${e} opção ${i}`);
    });
    assert.equal(f.opcaoEm(geo0.px, geo0.y - 200, geo), -1);
  }
});

test('nada é redesenhado a cada quadro: folhas prontas em todas as telas, sprites sem conversão', async () => {
  await carregarArte();
  const view = { W: 1366, H: 768, DPR: 1, fullscreen: false, camadas: { base: fakeContext(), campo: fakeContext(), tela: fakeContext() } };
  view.ajustar = (L, fator) => L.DPR * fator; view.tremer = () => {}; view.mostrarTela = () => {};
  const L = computeLayout(view.W, view.H, 1);
  await prepararArte(L);
  reiniciarTelas(); relogioTelas.fixo = null;
  const agenda = [{ kind: 'sol', start: 25, end: 38 }, { kind: 'schkoppe', start: 89.5, end: 102 }];
  const partida = () => {
    const g = createGame({ seed: 5, events: agenda }), log = [], A = acoes(g, log);
    const q = (n = 1) => { for (let i = 0; i < n; i++) { if (g.state.mode === 'play' && !g.state.paused) perfectBot(g); g.update(DT); andarTelas(DT); draw(g.state, g.net, view); } };
    q(90); teclaDeMenu(g, 'ArrowDown', A); q(30); teclaDeMenu(g, 'ArrowUp', A); q(10);
    teclaDeMenu(g, 'Enter', A);
    while (g.state.mode === 'intro' || g.state.mode === 'play') {
      q();
      if (Math.abs(g.state.t - 50) < DT / 2) { g.setPaused(true); q(60); teclaDeMenu(g, 'ArrowDown', A); q(20); teclaDeMenu(g, 'ArrowUp', A); q(20); teclaDeMenu(g, 'Enter', A); }
    }
    q(120); teclaDeMenu(g, 'ArrowDown', A); q(30); teclaDeMenu(g, 'ArrowUp', A); q(30);
    return g;
  };
  const n0 = conversoes();
  partida();
  const f1 = folhasDesenhadas();
  partida();
  // na segunda partida, só a folha da tela final é nova (o resultado muda): 2 variantes, uma por opção
  assert.ok(folhasDesenhadas() - f1 <= 2, `${folhasDesenhadas() - f1} folhas novas`);
  assert.equal(conversoes(), n0, 'o desenho converteu sprites');
  // e a tela do menu, parada, não desenha folha nenhuma
  const g = createGame({ seed: 1 }), f2 = folhasDesenhadas();
  for (let i = 0; i < 300; i++) { andarTelas(DT); draw(g.state, g.net, view); }
  assert.equal(folhasDesenhadas(), f2);
});

test('textos das folhas: cabem na folha e têm 13 px ou mais (todas as telas, 4 resoluções)', async () => {
  await carregarArte();
  const recs = [];
  setCanvasFactory((w, h, ) => { const c = fakeCanvas(w, h, r => recs.push({ ...r, w })); return c; });
  try {
    for (const [W, H] of SIZES) {
      const L = computeLayout(W, H, 1);
      await prepararArte(L);
      reiniciarTelas(); relogioTelas.fixo = 1;
      recs.length = 0;
      // todas as telas grandes, com os textos mais longos possíveis nas finais
      const g = createGame({ seed: 2 });
      const tela = s => { reiniciarTelas(); desenharTelas(fakeContext(), L, s, 1); };
      tela(g.state);
      g.start(2); tela(g.state);
      g.state.mode = 'play'; g.setPaused(true); tela(g.state); g.setPaused(false);
      for (const [mode, loss] of [['win', ''], ['over', 'falsa'], ['over', 'invertida'], ['over', 'memoria']]) {
        Object.assign(g.state, { mode, loss, score: 999999, best: 999, t: 119.9, stats: { p: 999, b: 999, e: 999 },
          lesson: 'Schkoppe aprendeu: mosqueteiros funcionam quando a tropa não está em ordem dispersa' });
        tela(g.state);
      }
      for (const a of todosOsAvisos()) folhetoAviso(L, a);
      assert.ok(recs.length > 40);
      for (const r of recs) {
        const px = +/([\d.]+)px/.exec(r.font)[1];
        assert.ok(px >= 13, `${W}×${H}: "${r.s}" com ${px} px`);
        const tw = estimateWidth(r.s, r.font), m = Math.round(r.w * 0.075) * 0.5;
        const x0 = r.align === 'center' ? r.x - tw / 2 : r.x, x1 = x0 + tw;
        assert.ok(x0 >= m - 1 && x1 <= r.w - m + 1, `${W}×${H}: "${r.s}" sai da folha (${x0.toFixed(0)}..${x1.toFixed(0)} de ${r.w})`);
      }
    }
  } finally { setCanvasFactory(fakeCanvas); relogioTelas.fixo = null; reiniciarTelas(); }
});

test('o clique na tela aberta passa pela folha desenhada (opcaoSob)', async () => {
  await carregarArte();
  const L = computeLayout(1366, 768, 1);
  await prepararArte(L);
  reiniciarTelas(); relogioTelas.fixo = 2;
  const g = createGame({ seed: 1 });
  desenharTelas(fakeContext(), L, g.state, 1);
  assert.equal(opcaoSob(5, 5), -1);   // fora da folha
  relogioTelas.fixo = null; reiniciarTelas();
});
