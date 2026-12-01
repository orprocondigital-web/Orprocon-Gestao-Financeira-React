// Entregas do Acessórias → Em Dia (src/lib/entregasAcessorias.mjs). Empresas e pessoas fictícias.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const A = require("../src/lib/entregasAcessorias.mjs");

const ent = (o) => Object.assign({ Nome: "DCTFWeb", EntDtPrazo: "2026-12-15", EntDtEntrega: "", Status: "Pendente", Config: { Tipo: "O", DptoNome: "Departamento Pessoal", RespEntrega: "Ana Exemplo" } }, o);

test("datas e competência", () => {
  assert.equal(A.dataIso("2026-12-10 00:00:00"), "2026-12-10");
  assert.equal(A.dataIso("10/12/2026"), "2026-12-10");
  assert.equal(A.dataIso("0000-00-00"), "");
  assert.equal(A.competencia({ EntCompetencia: "11/2026" }), "2026-11");
  assert.equal(A.competencia({ EntCompetencia: "2026-10-01" }), "2026-10");
  assert.equal(A.competencia({ EntDtPrazo: "2026-01-20" }), "2025-12", "sem competência: mês anterior ao prazo");
  assert.equal(A.competencia({}), "");
});

test("situação: entregue, dispensada e pendente", () => {
  assert.equal(A.situacao(ent({ EntDtEntrega: "2026-12-05" })), "feito");
  assert.equal(A.situacao(ent({ Status: "Entregue" })), "feito");
  assert.equal(A.situacao(ent({ Status: "Dispensada" })), "na");
  assert.equal(A.situacao(ent({ Status: "Atrasada!" })), "");
  assert.equal(A.situacao(ent({ EntDtEntrega: "0000-00-00" })), "");
});

test("páginas da API viram itens da importação do Em Dia", () => {
  const r = A.itensDasPaginas({ paginas: [[
    { Identificador: "11.111.111/0001-11", Razao: "Alfa Comércio Ltda", Entregas: [
      ent({ EntDtEntrega: "2026-12-05", EntCompetencia: "11/2026" }),
      ent({ Nome: "Conciliação", Config: { Tipo: "T", DptoNome: "Contábil" } }),
      ent({ Nome: "Alvará", Config: { Tipo: "O", DptoNome: "Societário" } })
    ] }
  ], [
    { Identificador: "22.222.222/0001-22", Razao: "Beta Serviços ME", Entregas: [ent({ Nome: "SPED Fiscal", Config: { Tipo: "O", DptoNome: "Fiscal", RespEntrega: "Bruno Exemplo" } })] }
  ]] });
  assert.equal(r.entregas, 4);
  assert.deepEqual(r.ignoradas, { tarefas: 1, outrosSetores: 1, semCompetencia: 0 });
  assert.equal(r.empresas, 2);
  assert.deepEqual(r.itens.map((i) => [i.empresa, i.obrigacao, i.setor, i.status, i.mes, i.responsavel]), [
    ["Alfa Comércio Ltda", "DCTFWeb", "dp", "feito", "2026-11", "Ana Exemplo"],
    ["Beta Serviços ME", "SPED Fiscal", "fiscal", "", "2026-11", "Bruno Exemplo"]
  ]);
  assert.deepEqual(A.itensDasPaginas(null).itens, []);
  assert.deepEqual(A.itensDasPaginas({ paginas: [{ erro: 1 }] }).itens, []);
});

test("janelas de prazo", () => {
  assert.deepEqual(A.janelaAtualizar(new Date(2026, 11, 1)), { inicio: "2026-10-01", fim: "2027-01-31", desde: "2026-11-30" });
  assert.deepEqual(A.janelaDoMes("2026-11"), { inicio: "2026-11-01", fim: "2027-02-28" });
  assert.equal(A.documentoParaConsulta("11.111.111/0001-11"), "11111111000111");
  assert.equal(A.documentoParaConsulta("123"), "");
});

test("itens entram no Em Dia pela importação de sempre", async () => {
  const E = await import("../src/lib/emDia.mjs");
  const ls = { "painelVencimentos:v1": JSON.stringify({ clientes: [{ id: "c1", nome: "Alfa Comércio Ltda", documento: "11.111.111/0001-11" }], documentos: [] }) };
  const svc = E.criarEmDia({ ls: { getItem: (k) => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); }, removeItem: (k) => { delete ls[k]; } }, agora: () => new Date(2026, 11, 1) });
  const r = A.itensDasPaginas({ paginas: [[{ Identificador: "11.111.111/0001-11", Razao: "Alfa Comércio Ltda", Entregas: [ent({ EntDtEntrega: "2026-12-05", EntCompetencia: "11/2026" })] }]] });
  assert.equal(svc.aplicarImportacao(r.itens).marcados, 1);
  const g = svc.grade("2026-11", "dp");
  const c = g.linhas[0].celulas.find((x) => x.obrigacao === "DCTFWeb");
  assert.equal(c.status, "feito");
  assert.equal(g.linhas[0].responsavel, "Ana Exemplo");
});

test("obrigação do Acessórias só conta para quem tem; prazo de lá define o atraso", async () => {
  const E = await import("../src/lib/emDia.mjs");
  const ls = { "painelVencimentos:v1": JSON.stringify({ clientes: [
    { id: "c1", nome: "Alfa Comércio Ltda", documento: "11.111.111/0001-11" }, { id: "c2", nome: "Beta Serviços ME", documento: "22.222.222/0001-22" }], documentos: [] }) };
  const svc = E.criarEmDia({ ls: { getItem: (k) => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); }, removeItem: (k) => { delete ls[k]; } }, agora: () => new Date(2026, 11, 20) });
  const r = A.itensDasPaginas({ paginas: [[{ Identificador: "11.111.111/0001-11", Razao: "Alfa Comércio Ltda", Entregas: [
    ent({ Nome: "eSocial", EntCompetencia: "11/2026", EntDtPrazo: "2026-12-15" })] }]] });
  svc.aplicarImportacao(r.itens);
  const g = svc.grade("2026-11", "dp");
  const cel = (empresa) => g.linhas.find((l) => l.empresa.nome === empresa).celulas.find((x) => x.obrigacao === "eSocial");
  assert.deepEqual([cel("Alfa Comércio Ltda").vale, cel("Alfa Comércio Ltda").vencimento, cel("Alfa Comércio Ltda").atrasada], [true, "2026-12-15", true]);
  assert.equal(cel("Beta Serviços ME").vale, false, "Beta não tem eSocial no Acessórias: não conta");
  assert.equal(svc.grade("2026-10", "dp").linhas.every((l) => !l.celulas.find((x) => x.obrigacao === "eSocial").vale), true, "outro mês sem dados: não conta");
});

test("atualização automática: quando buscar de novo", () => {
  const agora = new Date(2026, 11, 2, 14, 0);   // 02/12 14:00
  const em = (d, h, m) => new Date(2026, 11, d, h, m || 0).toISOString();
  assert.deepEqual(A.precisaAtualizar(agora, "", ""), { atualizar: true, lacuna: false }, "nunca buscou");
  assert.equal(A.precisaAtualizar(agora, em(2, 9)).atualizar, false, "5 horas atrás: ainda não");
  assert.equal(A.precisaAtualizar(agora, em(2, 8)).atualizar, true, "6 horas atrás: busca");
  assert.deepEqual(A.precisaAtualizar(agora, em(1, 17)), { atualizar: true, lacuna: false }, "ontem: sem lacuna");
  assert.deepEqual(A.precisaAtualizar(agora, new Date(2026, 10, 30, 17).toISOString()), { atualizar: true, lacuna: true }, "antes de ontem: lacuna");
  assert.equal(A.precisaAtualizar(agora, em(1, 17), em(2, 13, 30)).atualizar, false, "falhou há 30 min: espera");
  assert.equal(A.precisaAtualizar(agora, em(1, 17), em(2, 12, 30)).atualizar, true, "falhou há 1h30: tenta");
  assert.equal(A.precisaAtualizar(agora, em(2, 13), em(1, 10)).atualizar, false, "falha antiga não muda nada");
});
