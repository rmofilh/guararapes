// Cenários e eventos (estética, etapa 3, partes B e C): as copas cobrem exatamente a área de antes,
// as peças de borda e de margem nunca entram na faixa das pistas, o chão segue a rota sem saltos,
// nada é convertido por quadro em nenhum trecho nem nível, e só cores da paleta.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { setContext, setCanvasFactory } from '../src/render/ctx.js';
import { fakeContext, fakeCanvas } from './fakecanvas.js';
import { setFonteSvg, setRasterizador, conversoes, pastaDoSvg } from '../src/art/sprites.js';
import { carregarArte, prepararArte, pacoteArte } from '../src/render/arte.js';
import { computeLayout } from '../src/render/layout.js';
import { draw } from '../src/render/renderer.js';
import { areaCopas, FAIXAS, geometria, prepararCenarios, SCROLL } from '../src/render/cenario.js';
import { faixaPistas, pecasDeMargem, caixas, pecas } from '../src/render/eventos.js';
import { fixarQualidade, qualidade } from '../src/render/qualidade.js';
import { SEGMENTS, distanceAt } from '../src/game/route.js';
import { travelTime, visibleWindow } from '../src/game/spawner.js';
import { DUR } from '../src/config.js';
import { playingGame, perfectBot, DT } from './helpers.js';

setCanvasFactory(fakeCanvas);
setContext(fakeContext());
setFonteSvg(async nome => readFileSync(new URL(`../assets/${pastaDoSvg(nome)}/${nome}.svg`, import.meta.url), 'utf8'));
setRasterizador(async (svg, W, H) => fakeCanvas(W, H));

const SIZES = [[1366, 768], [1920, 1080], [1600, 900], [1280, 1024]];

// A folhagem de antes (field.js da etapa 2), copiada aqui sem mudança: a referência da regra.
function folhagemAntiga(L, t) {
  let a = 0;
  for (const s of SEGMENTS) if (s.terrain === 'mata') {
    const k = Math.min(t - s.from + 0.6, s.to - t + 0.6) / 0.6;
    a = Math.max(a, Math.max(0, Math.min(1, k)));
  }
  const tr = travelTime(Math.max(t, 0.01));
  const edgeY = L.laneTop + (L.impactY - L.laneTop) * (1 - visibleWindow(tr) / tr) + 6 * L.s;
  const top = L.field.y, h = (edgeY - top) * a;
  return { a, top, h, clipH: h + 22 * L.s };
}

test('copas da mata: a mesma área da folhagem de antes, mas somem por completo até o fim da mata', () => {
  const matas = SEGMENTS.filter(s => s.terrain === 'mata');
  for (const [W, H] of SIZES) {
    const L = computeLayout(W, H);
    for (let t = 0; t <= DUR + 1; t += 0.05) {
      const novo = areaCopas(L, t), velho = folhagemAntiga(L, t);
      // correção C3: o fade de saída acontece antes do fim do trecho (antes ia até to + 0,6 s)
      const saindo = matas.find(m => t > m.to - 0.6 - 1e-9 && t < m.to + 0.6);
      if (saindo) {
        assert.ok(novo.a <= velho.a + 1e-12);
        if (t >= saindo.to) assert.equal(novo.a, 0, `t=${t.toFixed(2)}: copas depois do fim da mata`);
        continue;
      }
      assert.equal(novo.a, velho.a);
      assert.equal(novo.top, velho.top);
      assert.ok(Math.abs(novo.h - velho.h) < 1e-9, `t=${t.toFixed(2)}: h ${novo.h} ≠ ${velho.h}`);
      assert.ok(Math.abs(novo.h + novo.franja - velho.clipH) < 1e-9);
    }
  }
});

test('cenários: as bordas desenhadas (24% de cada lado) ficam fora da faixa das pistas', () => {
  for (const [W, H] of SIZES) {
    const L = computeLayout(W, H), f = L.field, [x0, x1] = faixaPistas(L);
    assert.ok((x0 - f.x) / f.w > 0.24, `${W}×${H}: pistas começam a ${((x0 - f.x) / f.w * 100).toFixed(1)}%`);
    assert.ok((f.x + f.w - x1) / f.w > 0.24);
  }
});

test('eventos: sol, flâmula e fugitivos só nas margens, nunca na faixa das pistas', async () => {
  await carregarArte();
  for (const [W, H] of SIZES) {
    const L = computeLayout(W, H, 1);
    await prepararArte(L);
    const pk = pacoteArte(L), [x0, x1] = faixaPistas(L), f = L.field;
    assert.ok(pecas(L).sol > 40, 'o sol tem tamanho');
    for (const kind of ['sol', 'schkoppe', 'mercenarios']) {
      let vistos = 0;
      for (let t = 30; t < 44; t += 0.07) {
        pecasDeMargem(fakeContext(), L, { t, event: { kind, start: 30, end: 44 } }, pk);
        for (const c of caixas) {
          vistos++;
          const dentro = c.x + c.w > x0 && c.x < x1;
          assert.ok(!dentro, `${W}×${H} ${kind} t=${t.toFixed(2)}: ${c.id} em ${c.x.toFixed(1)}..${(c.x + c.w).toFixed(1)}, pistas ${x0.toFixed(1)}..${x1.toFixed(1)}`);
          assert.ok(c.y >= L.strip.h - 1, `${c.id} cobre a faixa da rota`);
          if (c.id !== 'fugitivo') assert.ok(c.x >= f.x - 1 && c.x + c.w <= f.x + f.w + 1, `${c.id} sai do campo`);
        }
      }
      assert.ok(vistos > 0, `${kind}: nada desenhado`);
    }
  }
});

test('chão: o trecho sob a tropa inteira é o trecho das regras, e a rolagem é contínua', () => {
  for (const [W, H] of SIZES) {
    // na troca de trecho, a borda entalhada (com os dentes) já passou a tropa inteira
    const L = computeLayout(W, H), banda = 18 * L.s;
    for (const s of SEGMENTS.slice(1)) {
      const g = geometria(L, s.from), B = FAIXAS.find(f => Math.abs(f.d0 - distanceAt(s.from)) < 1e-9);
      if (!B) continue;   // mesmo cenário dos dois lados (não há borda)
      const dente = g.yDe(B.d0) - 0.9 * banda;
      assert.ok(dente >= L.troop.y + L.troop.h - 1e-6, `${W}×${H} ${s.id}: o dente mais alto em ${dente.toFixed(1)}, a tropa vai até ${(L.troop.y + L.troop.h).toFixed(1)}`);
    }
  }
  const L = computeLayout(1366, 768);
  for (let t = 0.05; t < DUR; t += 0.25) {
    const g = geometria(L, t), d = g.dNow;
    const fx = FAIXAS.find(f => d >= f.d0 && d < f.d1);
    const seg = SEGMENTS.find(s => t >= s.from && t < s.to);
    const cen = { boqueirao: 'boqueirao', campo: 'campo', mata1: 'mata', mangue: 'mangue', mata2: 'mata', recife: 'recife' }[seg.id];
    assert.equal(fx.cen, cen, `t=${t}`);
    // o chão anda exatamente distância × SCROLL × s (sem saltos)
    const g2 = geometria(L, t + 0.1);
    assert.ok(Math.abs((g2.yDe(0) - g.yDe(0)) - (distanceAt(t + 0.1) - distanceAt(t)) * SCROLL * L.s) < 1e-9);
  }
  assert.equal(FAIXAS[FAIXAS.length - 1].cen, 'mar');
});

test('nada é convertido por quadro: a rota inteira, com eventos, nos 4 níveis de qualidade', async () => {
  await carregarArte();
  const view = { W: 1366, H: 768, DPR: 1, fullscreen: false, camadas: { base: fakeContext(), campo: fakeContext(), tela: fakeContext() } };
  view.ajustar = (L, fator) => L.DPR * fator; view.tremer = () => {}; view.mostrarTela = () => {};
  const L = computeLayout(view.W, view.H, 1);
  await prepararArte(L);
  await prepararCenarios(L, 0.75);   // a densidade do nível 2
  const n0 = conversoes();
  for (let n = 0; n <= 3; n++) {
    fixarQualidade(n);
    const g = playingGame(9 + n);
    g.state.agenda = [{ kind: ['sol', 'fumaca', 'mercenarios', 'schkoppe'][n], start: 22, end: 36 }];
    for (let t = 0; t < DUR; t += 0.5) {   // salta pela rota: todos os trechos e fronteiras
      g.state.t = t; g.state.mode = 'play'; g.state.event = t >= 22 && t < 36 ? g.state.agenda[0] : null;
      perfectBot(g);
      draw(g.state, g.net, view);
    }
  }
  fixarQualidade(null); qualidade.nivel = 0;
  assert.equal(conversoes(), n0, 'o laço de desenho converteu sprites');
});

// Paleta da skill: todo hex dos SVGs e dos arquivos de desenho do campo pertence a ela
// (mais os tons de pele da seção 2).
test('só cores da paleta nos SVGs e no desenho do campo', () => {
  const skill = readFileSync(new URL('../.claude/skills/arte-guararapes/SKILL.md', import.meta.url), 'utf8');
  const pal = new Set((skill.match(/#[0-9A-Fa-f]{6}/g) || []).map(h => h.toUpperCase()));
  const arquivos = readdirSync(new URL('../assets/sprites/', import.meta.url)).filter(n => n.endsWith('.svg')).map(n => `../assets/sprites/${n}`);
  arquivos.push(...['field.js', 'cenario.js', 'eventos.js', 'troop.js', 'effects.js', 'arte.js', 'folhetos.js'].map(n => `../src/render/${n}`));
  arquivos.push('../src/art/folheto.js');
  // painéis laterais (etapa 5)
  arquivos.push(...['hud.js', 'primitives.js', 'theme.js'].map(n => `../src/render/${n}`));
  const fora = [];
  for (const a of arquivos) {
    for (const h of readFileSync(new URL(a, import.meta.url), 'utf8').match(/#[0-9A-Fa-f]{6}\b/g) || []) {
      if (!pal.has(h.toUpperCase())) fora.push(`${a}: ${h}`);
    }
  }
  assert.deepEqual(fora, []);
  // o laranja só do lado do inimigo
  const laranja = arquivos.filter(a => a.endsWith('.svg') && /#E07A1F/i.test(readFileSync(new URL(a, import.meta.url), 'utf8')));
  // (na xilogravura do EMBOSCADA!, só na faixa da coluna holandesa)
  for (const a of laranja) assert.match(a, /inimigo-|retrato-schkoppe|fugitivo-|marca-schkoppe|cenario-mar|xilo-emboscada/, a);
});

// ---------------- correções C2 e C3 ----------------

// Rasterização mínima das copas do SVG: as elipses (com o contorno) na ordem do documento, para
// comparar linhas de pixels sem navegador. Devolve a cor de cada pixel da linha y: 0 papel, 1 mata, 2 tinta.
function elipses(svg) {
  const out = [], re = /<g transform="translate\(0 ([-\d.]+)\)"><g transform="translate\(([-\d.]+) 0\)"><ellipse rx="([\d.]+)" ry="([\d.]+)"[^>]*stroke-width="([\d.]+)"/g;
  for (let m; (m = re.exec(svg));) out.push({ cx: +m[2], cy: +m[1], rx: +m[3], ry: +m[4], sw: +m[5] });
  return out;
}
function linha(els, y, W) {
  const px = new Uint8Array(W);
  for (const e of els) for (let x = 0; x < W; x++) {
    const X = x + 0.5 - e.cx, Y = y - e.cy, h = e.sw / 2;
    const fora = (X / (e.rx + h)) ** 2 + (Y / (e.ry + h)) ** 2;
    if (fora > 1) continue;
    const dentro = (X / (e.rx - h)) ** 2 + (Y / (e.ry - h)) ** 2;
    px[x] = dentro <= 1 ? 1 : 2;
  }
  return px;
}
const diferentes = (a, b) => a.reduce((n, v, i) => n + (v !== b[i]), 0);

test('copas: o ladrilho emenda de cima para baixo (a 1ª e a última linha de pixels continuam uma na outra)', () => {
  const svg = readFileSync(new URL('../assets/sprites/copa.svg', import.meta.url), 'utf8');
  const [, W, H] = /viewBox="0 0 (\d+) (\d+)"/.exec(svg).map(Number);
  const els = elipses(svg);
  assert.ok(els.length > 100, 'as copas do ladrilho');
  // o desenho é periódico: a linha y e a linha y + H (o que viria depois do fim) são iguais
  // (e a linha logo acima do topo é a última do ladrilho)
  for (const y of [-0.5, -0.25, 0.25, 0.5, 1.5, 3.5]) assert.equal(diferentes(linha(els, y, W), linha(els, y + H, W)), 0, `linha ${y}`);
  // a 1ª e a última linha de pixels são vizinhas na emenda: diferem tão pouco quanto duas linhas vizinhas
  const primeira = linha(els, 0.5, W), ultima = linha(els, H - 0.5, W);
  const vizinhas = Math.max(diferentes(linha(els, 0.5, W), linha(els, 1.5, W)), diferentes(linha(els, H - 1.5, W), linha(els, H - 0.5, W)));
  assert.ok(diferentes(primeira, ultima) <= vizinhas + 4, `1ª × última: ${diferentes(primeira, ultima)} px; vizinhas: ${vizinhas} px`);
});

test('copas: a franja não tem faixa chapada e esconde a emenda do ladrilho em toda a largura', () => {
  const svg = readFileSync(new URL('../assets/sprites/copa-borda.svg', import.meta.url), 'utf8');
  assert.doesNotMatch(svg.replace(/<svg[^>]*>/, ''), /<rect/, 'nenhum retângulo chapado (era ele que cortava as copas)');
  const els = [...svg.matchAll(/<ellipse cx="([-\d.]+)" cy="([-\d.]+)" rx="([\d.]+)" ry="([\d.]+)"[^>]*stroke-width="([\d.]+)"/g)]
    .map(m => ({ cx: +m[1], cy: +m[2], rx: +m[3], ry: +m[4], sw: +m[5] }));
  const EMENDA = 16;   // tools/arte-cenarios.py e cenario.js
  for (let x = 0; x <= 460; x += 0.5)
    assert.ok(els.some(e => ((x - e.cx) / e.rx) ** 2 + ((EMENDA - e.cy) / e.ry) ** 2 < 1), `emenda à mostra em x=${x}`);
  for (const e of els) {
    assert.ok(e.cy - e.ry - e.sw / 2 >= 0, 'copa cortada na borda de cima da imagem');
    assert.ok(e.cy + e.ry + e.sw / 2 <= EMENDA + 19.5, 'a franja passa do recorte (22·s)');
  }
});

test('chegada a Recife: copas em 0, chão de Recife sob a tropa e nenhuma ameaça escondida', () => {
  const L = computeLayout(1366, 768), recife = SEGMENTS.find(s => s.id === 'recife');
  for (let sd = 1; sd <= 6; sd++) {
    const g = playingGame(sd);
    let vistos = 0;
    while (g.state.mode === 'play') {
      perfectBot(g); g.update(DT);
      const t = g.state.t;
      if (t < recife.from) continue;
      vistos++;
      assert.equal(areaCopas(L, t).a, 0, `t=${t.toFixed(2)}: copas em Recife`);
      const d = geometria(L, t).dNow, fx = FAIXAS.find(f => d >= f.d0 && d < f.d1);
      assert.ok(fx.cen === 'recife' || fx.cen === 'mar', `t=${t.toFixed(2)}: chão ${fx.cen}`);
      for (const th of g.state.threats) assert.ok(t >= th.visibleFrom, `t=${t.toFixed(2)}: ameaça escondida em Recife`);
    }
    assert.ok(vistos > 100, 'a partida chegou a Recife');
  }
});
