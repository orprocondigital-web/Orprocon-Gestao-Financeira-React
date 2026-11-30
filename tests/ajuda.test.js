// Ajuda da Central (src/lib/ajuda.mjs).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const A = require("../src/lib/ajuda.mjs");

test("toda pergunta tem id único e categoria que existe", () => {
  const ids = A.PERGUNTAS.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
  const cats = new Set(A.CATEGORIAS.map((c) => c.id));
  for (const p of A.PERGUNTAS) {
    assert.ok(cats.has(p.categoria), p.id);
    assert.ok(p.pergunta.endsWith("?"), p.id);
    assert.ok(p.resposta.length > 20, p.id);
  }
  for (const c of A.CATEGORIAS) assert.ok(A.PERGUNTAS.some((p) => p.categoria === c.id), "categoria vazia: " + c.id);
});

test("nenhuma resposta promete demais", () => {
  for (const p of A.PERGUNTAS) assert.doesNotMatch(p.resposta, /100% (cert|segur|garant|confi)|garantid|nunca erra/i, p.id);
});

test("busca sem acento e sem maiúscula, com várias palavras", () => {
  assert.ok(A.buscar("ALVARA").some((p) => p.id === "cad-alvaras-grade"));
  assert.ok(A.buscar("nao calculado").some((p) => p.id === "ibs-nao-calculado"));
  assert.equal(A.buscar("palavra-que-nao-existe-xyz").length, 0);
  assert.ok(A.buscar("", "ibs").every((p) => p.categoria === "ibs"));
});

test("categorias visíveis seguem as áreas do usuário", () => {
  const so = (areas) => (a) => areas.includes(a);
  const ids = (l) => l.map((c) => c.id);
  assert.deepEqual(ids(A.categoriasVisiveis(so(["mod-vencimentos"]), false)), ["geral", "cadastro"]);
  assert.ok(ids(A.categoriasVisiveis(so(["contabil-lucros"]), false)).includes("contabil"));
  assert.ok(!ids(A.categoriasVisiveis(so([]), false)).includes("admin"));
  assert.equal(A.categoriasVisiveis(so([]), true).length, A.CATEGORIAS.length);
  const permitidas = A.categoriasVisiveis(so(["mod-vencimentos"]), false);
  assert.ok(A.buscar("", "", permitidas).every((p) => p.categoria === "geral" || p.categoria === "cadastro"));
});

test("botão ? abre a categoria da tela", () => {
  assert.equal(A.categoriaDaRota("/departamento-cadastro/alvaras"), "cadastro");
  assert.equal(A.categoriaDaRota("/ibs-cbs"), "ibs");
  assert.equal(A.categoriaDaRota("/contabil/faturamentos"), "contabil");
  assert.equal(A.categoriaDaRota("/conta/abc"), "celesp");
  assert.equal(A.categoriaDaRota("/fan/conciliacao"), "fan");
  assert.equal(A.categoriaDaRota("/conciliacao"), "contabil");
  assert.equal(A.categoriaDaRota("/"), "geral");
  assert.equal(A.categoriaDaRota("/ajuda"), "geral");
});
