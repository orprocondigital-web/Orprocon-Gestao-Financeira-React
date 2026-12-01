// Em Dia simples (src/lib/emDia.mjs): grade por setor e mês, responsáveis, bastão, diário e importação.
// Empresas e pessoas fictícias.
const { test, describe, before } = require("node:test");
const assert = require("node:assert/strict");

let E;
before(async () => { E = await import("../src/lib/emDia.mjs"); });
function amb(inicial) {
  const ls = Object.assign({ "painelVencimentos:v1": JSON.stringify({ clientes: [
    { id: "c1", nome: "Alfa Comércio Ltda", documento: "11.111.111/0001-11" }, { id: "c2", nome: "Beta Serviços ME", documento: "" }], documentos: [] }) }, inicial);
  let m = 0;
  const svc = E.criarEmDia({ ls: { getItem: (k) => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); }, removeItem: (k) => { delete ls[k]; } },
    agora: () => new Date(2026, 9, 20, 10), aoMudar: () => m++ });
  return { svc, ls, mudancas: () => m };
}

describe("grade", () => {
  test("empresas do Departamento Cadastro, setores padrão e competência do mês anterior", () => {
    const { svc } = amb();
    assert.equal(svc.mesPadrao(), "2026-09");
    assert.deepEqual(svc.setores().map((s) => s.id), ["contabil", "fiscal", "dp"]);
    const g = svc.grade("2026-09", "dp");
    assert.deepEqual(g.linhas.map((l) => l.empresa.nome), ["Alfa Comércio Ltda", "Beta Serviços ME"]);
    assert.deepEqual(g.linhas[0].celulas.map((c) => c.obrigacao), ["Folha", "FGTS", "DCTFWeb"]);
    assert.equal(g.pct, 0); assert.equal(g.total, 6);
  });
  test("marcar feito e não se aplica; completo e totais por pessoa", () => {
    const { svc } = amb();
    svc.definirResponsavel("dp", "c1", "Ana"); svc.definirResponsavel("dp", "c2", "Bruno");
    ["Folha", "FGTS"].forEach((o) => svc.definirStatus("2026-09", "dp", "c1", o, "feito", "Ana"));
    svc.definirStatus("2026-09", "dp", "c1", "DCTFWeb", "na", "Ana");
    svc.definirStatus("2026-09", "dp", "c2", "Folha", "feito", "Bruno");
    const g = svc.grade("2026-09", "dp");
    assert.equal(g.linhas[0].completo, true); assert.equal(g.linhas[0].total, 2);
    assert.equal(g.linhas[1].completo, false);
    assert.deepEqual(g.porPessoa.map((p) => [p.pessoa, p.feitas, p.total]), [["Ana", 2, 2], ["Bruno", 1, 3]]);
    assert.equal(g.pct, 60);
    assert.equal(svc.grade("2026-09", "dp", { pendentes: true }).linhas.length, 1);
    assert.equal(svc.grade("2026-09", "dp", { pessoa: "bruno" }).linhas.length, 1);
    assert.equal(svc.grade("2026-08", "dp").feitas, 0, "cada mês tem a sua grade");
    svc.definirStatus("2026-09", "dp", "c1", "Folha", "", "Ana");
    assert.equal(svc.grade("2026-09", "dp").linhas[0].completo, false);
    assert.throws(() => svc.definirStatus("2026-09", "dp", "c1", "Folha", "x"), /inválida/);
  });
  test("colunas editáveis, empresa oculta num setor e resumo para o Início", () => {
    const { svc } = amb();
    svc.salvarObrigacoes("dp", ["Folha", " folha ", "eSocial", ""]);
    assert.deepEqual(svc.setores().find((s) => s.id === "dp").obrigacoes, ["Folha", "eSocial"]);
    assert.throws(() => svc.salvarObrigacoes("dp", [" "]), /pelo menos uma/);
    svc.ocultar("dp", "c2", true);
    assert.equal(svc.grade("2026-09", "dp").linhas.length, 1);
    assert.equal(svc.grade("2026-09", "dp").ocultas[0].id, "c2");
    svc.definirResponsavel("fiscal", "c1", "Mauricio Teste");
    const r = svc.resumo("2026-09", { nome: "Mauricio Teste", email: "m@exemplo.com" });
    assert.equal(r.minhas, 3);
    assert.equal(r.total, 2 + 3 * 2 + 3 * 2);
    assert.ok(E.ehMesmaPessoa("mauricio", { nome: "Mauricio Teste" }));
    assert.ok(!E.ehMesmaPessoa("Ana", { nome: "Mauricio Teste" }));
  });
});

describe("regras das obrigações e visão anual", () => {
  test("regime, frequência e início de cada obrigação; empresa fora do período sai da grade", () => {
    const { svc, ls } = amb();
    const cad = JSON.parse(ls["painelVencimentos:v1"]);
    cad.clientes[0].regime = "Simples Nacional"; cad.clientes[1].regime = "Lucro Real";
    cad.clientes.push({ id: "c3", nome: "Zeta Nova", documento: "", regime: "Lucro Real", inicio: "2026-10" });
    ls["painelVencimentos:v1"] = JSON.stringify(cad);
    svc.salvarObrigacoes("fiscal", [{ nome: "Apuração" }, { nome: "ECF", regimes: ["Lucro Real", "Lucro Presumido"], freq: "anual", mesAnual: "07" },
      { nome: "REINF", inicio: "2026-08", freq: "trimestral" }]);
    const s = svc.setores().find((x) => x.id === "fiscal");
    assert.deepEqual(Object.keys(s.regras), ["ECF", "REINF"], "Apuração (todo mês, todos) não guarda regra");
    assert.equal(E.textoRegra(s.regras.ECF), "anual (jul) · Lucro Real, Lucro Presumido");
    const jul = svc.grade("2026-07", "fiscal");
    assert.deepEqual(jul.linhas.map((l) => l.celulas.filter((c) => c.vale).map((c) => c.obrigacao)), [["Apuração"], ["Apuração", "ECF"]]);
    assert.equal(jul.total, 3);
    const set = svc.grade("2026-09", "fiscal");
    assert.deepEqual(set.linhas[0].celulas.filter((c) => c.vale).map((c) => c.obrigacao), ["Apuração", "REINF"]);
    assert.equal(set.linhas.length, 2, "Zeta só entra a partir de outubro");
    assert.equal(svc.grade("2026-10", "fiscal").linhas.length, 3);
    assert.equal(svc.grade("2026-09", "fiscal", { regime: "Lucro Real" }).linhas.length, 1);
    assert.throws(() => svc.salvarObrigacoes("fiscal", [{ nome: "X", inicio: "08/2026" }]), /AAAA-MM/);
    svc.salvarObrigacoes("fiscal", ["Apuração", "ECF", "REINF", "DIRF"]);
    assert.deepEqual(Object.keys(svc.setores().find((x) => x.id === "fiscal").regras), ["ECF", "REINF"], "salvar só os nomes mantém as regras");
    assert.ok(E.obrigacaoVale({ freq: "trimestral" }, {}, "2026-12"));
    assert.ok(!E.obrigacaoVale({ freq: "trimestral" }, {}, "2026-11"));
  });
  test("ano: empresa por linha com JAN a DEZ e a equipe mês a mês", () => {
    const { svc } = amb();
    svc.definirResponsavel("dp", "c1", "Ana"); svc.definirResponsavel("dp", "c2", "Bruno");
    ["Folha", "FGTS", "DCTFWeb"].forEach((o) => svc.definirStatus("2026-01", "dp", "c1", o, "feito"));
    svc.definirStatus("2026-02", "dp", "c2", "Folha", "feito");
    const a = svc.anual("2026", "dp");
    assert.equal(a.meses.length, 12);
    const alfa = a.linhas.find((l) => l.empresa.id === "c1");
    assert.equal(alfa.meses[0].pct, 100); assert.equal(alfa.meses[1].pct, 0);
    assert.equal(alfa.feitas, 3); assert.equal(alfa.total, 27, "o ano conta até setembro, o mês de trabalho");
    assert.deepEqual(a.equipe.map((p) => [p.pessoa, p.meses[0].pct, p.meses[1].pct]), [["Ana", 100, 0], ["Bruno", 0, 33]]);
    assert.equal(a.totais[0].pct, 50);
    assert.equal(svc.anual("2026", "dp", { pessoa: "Bruno" }).linhas.length, 1);
  });
  test("demonstração preenche os meses do ano até o de trabalho", () => {
    const { svc } = amb();
    svc.carregarDemonstracao();
    const a = svc.anual("2026", "dp");
    assert.ok(a.totais[0].pct > a.totais[8].pct, "janeiro mais adiantado que setembro");
    assert.equal(a.totais[10].pct, 0, "novembro ainda não começou");
  });
});

describe("vencimento, Lucro Real e responsável por mês", () => {
  test("vencimento: dia fixo ou último dia útil, no mês seguinte; atrasada", () => {
    assert.equal(E.vencimento({ venc: { dia: 20, depois: 1 } }, "2026-09"), "2026-10-20");
    assert.equal(E.vencimento({ venc: { dia: 31, depois: 1 } }, "2026-10"), "2026-11-30");
    assert.equal(E.vencimento({ venc: { dia: "util", depois: 0 } }, "2026-05"), "2026-05-29", "31/05/2026 é domingo");
    assert.equal(E.vencimento({ venc: { dia: 15, depois: 2 } }, "2026-11"), "2027-01-15");
    assert.equal(E.vencimento({}, "2026-09"), "");
    assert.equal(E.textoRegra({ meses: ["07"], venc: { dia: "util", depois: 0 } }), "anual (jul) · vence no último dia útil do mesmo mês");
    const { svc } = amb();   // hoje = 20/10/2026
    svc.salvarObrigacoes("dp", [{ nome: "Folha", venc: { dia: 5, depois: 1 } }, { nome: "FGTS", venc: { dia: 20, depois: 1 } }, { nome: "DCTFWeb", venc: { dia: 25, depois: 1 } }]);
    const g = svc.grade("2026-09", "dp");
    assert.deepEqual(g.linhas[0].celulas.map((c) => c.atrasada), [true, false, false], "Folha venceu dia 05/10; FGTS vence hoje");
    assert.equal(g.atrasadas, 2);
    assert.equal(g.vencimentos.FGTS, "2026-10-20");
    svc.definirStatus("2026-09", "dp", "c1", "Folha", "feito");
    assert.equal(svc.grade("2026-09", "dp").atrasadas, 1);
  });
  test("tipo do Lucro Real, obrigação desativada e formato antigo (freq)", () => {
    const { svc, ls } = amb();
    const cad = JSON.parse(ls["painelVencimentos:v1"]);
    cad.clientes[0].regime = "Lucro Real"; cad.clientes[0].tipoLucroReal = "Anual";
    cad.clientes[1].regime = "Lucro Real"; cad.clientes[1].tipoLucroReal = "Trimestral";
    ls["painelVencimentos:v1"] = JSON.stringify(cad);
    svc.salvarObrigacoes("contabil", [{ nome: "Balancete" }, { nome: "Apuração trimestral", regimes: ["Lucro Real"], lucroReal: "Trimestral", meses: ["03", "06", "09", "12"] },
      { nome: "Antiga", ativa: false }]);
    const g = svc.grade("2026-09", "contabil");
    assert.deepEqual(g.setor.obrigacoes, ["Balancete", "Apuração trimestral"], "desativada sai da grade");
    assert.deepEqual(g.linhas.map((l) => l.celulas.filter((c) => c.vale).length), [1, 2]);
    assert.deepEqual(svc.setores().find((s) => s.id === "contabil").obrigacoes, ["Balancete", "Apuração trimestral", "Antiga"]);
    assert.deepEqual(E.normalizarRegra({ freq: "anual", mesAnual: "07" }).meses, ["07"]);
    assert.deepEqual(E.normalizarRegra({ freq: "trimestral" }).meses, ["03", "06", "09", "12"]);
  });
  test("trocar o responsável não muda os meses que já passaram", () => {
    const { svc } = amb();
    svc.definirResponsavel("dp", "c1", "Ana");
    assert.equal(svc.grade("2026-01", "dp").linhas[0].responsavel, "Ana", "o primeiro vale para trás");
    svc.definirResponsavel("dp", "c1", "Bruno", "2026-08");
    assert.equal(svc.grade("2026-07", "dp").linhas[0].responsavel, "Ana");
    assert.equal(svc.grade("2026-08", "dp").linhas[0].responsavel, "Bruno");
    assert.equal(svc.responsavel("dp", "c1"), "Bruno");
    assert.deepEqual(svc.historicoResponsavel("dp", "c1"), [{ desde: "", nome: "Ana" }, { desde: "2026-08", nome: "Bruno" }]);
    svc.definirResponsavel("dp", "c1", "Ana", "2026-08");
    assert.deepEqual(svc.historicoResponsavel("dp", "c1"), [{ desde: "", nome: "Ana" }], "voltar ao mesmo junta as entradas");
    svc.importarHistorico("contabil", "c2", [{ desde: "2026-06", nome: "Ana" }, { desde: "2026-01", nome: "Carla" }]);
    assert.equal(svc.grade("2026-03", "contabil").linhas.find((l) => l.empresa.id === "c2").responsavel, "Carla");
    assert.equal(svc.grade("2025-12", "contabil").linhas.find((l) => l.empresa.id === "c2").responsavel, "", "antes do histórico, sem responsável");
    assert.ok(svc.pessoas().includes("Carla"));
  });
  test("bastão vale a partir do mês da passagem", () => {
    const { svc } = amb();
    svc.definirResponsavel("dp", "c1", "Ana");
    svc.passarBastao("2026-09", "dp", "Ana", "Bruno");
    assert.equal(svc.grade("2026-08", "dp").linhas[0].responsavel, "Ana");
    assert.equal(svc.grade("2026-09", "dp").linhas[0].responsavel, "Bruno");
  });
});

describe("fechamento contábil (mês fechado)", () => {
  test("visto por empresa e mês; filial segue a matriz; fora do período; equipe e Início", () => {
    const { svc, ls } = amb();
    const cad = JSON.parse(ls["painelVencimentos:v1"]);
    cad.clientes.push({ id: "c1f", nome: "Alfa Comércio (filial)", documento: "11.111.111/0002-92" });
    cad.clientes.push({ id: "c3", nome: "Zeta Nova", documento: "", inicio: "2026-07" });
    ls["painelVencimentos:v1"] = JSON.stringify(cad);
    svc.definirResponsavel("contabil", "c1", "Ana"); svc.definirResponsavel("contabil", "c2", "Bruno");
    svc.marcarFechado("c1", "2026-01", true, "Ana");
    svc.marcarFechado("c1", "2026-09", true, "Ana");
    svc.marcarFechado("c3", "2026-08", true);
    assert.throws(() => svc.marcarFechado("c1", "09/2026", true), /inválido/);
    const f = svc.fechamento("2026");
    assert.deepEqual(f.linhas.map((l) => [l.empresa.id, l.filial]), [["c1", false], ["c1f", true], ["c2", false], ["c3", false]]);
    const fil = f.linhas[1];
    assert.equal(fil.meses[0].estado, "fechado", "a filial segue a matriz");
    assert.equal(f.linhas[3].meses[5].estado, "fora", "Zeta só a partir de julho");
    assert.equal(f.linhas[0].pct, 22, "2 de 9 meses até setembro");
    assert.deepEqual([f.totais[8].feitos, f.totais[8].total], [1, 3], "setembro: Alfa fechada de 3 matrizes; a filial não conta");
    assert.deepEqual(f.equipe.map((e) => e.pessoa), ["(sem responsável)", "Ana", "Bruno"]);
    assert.equal(svc.fechamento("2026", { pessoa: "Bruno" }).linhas.length, 1);
    assert.equal(svc.fechamento("2026", { matrizes: true }).linhas.length, 3);
    const r = svc.resumoFechamento("2026-09", { nome: "Ana" });
    assert.deepEqual([r.feitos, r.total, r.minhas, r.minhasFeitas], [1, 3, 1, 1]);
    svc.marcarFechado("c1", "2026-09", false);
    assert.equal(svc.resumoFechamento("2026-09").feitos, 0);
  });
});

describe("passagem de bastão e diário", () => {
  test("passa só as empresas com pendência, devolve e desfaz", () => {
    const { svc } = amb();
    svc.definirResponsavel("dp", "c1", "Ana"); svc.definirResponsavel("dp", "c2", "Ana");
    ["Folha", "FGTS", "DCTFWeb"].forEach((o) => svc.definirStatus("2026-09", "dp", "c1", o, "feito"));
    assert.throws(() => svc.passarBastao("2026-09", "dp", "Ana", "ana"), /diferentes/);
    const r = svc.passarBastao("2026-09", "dp", "Ana", "Carla", "férias");
    assert.equal(r.qtd, 1);
    assert.equal(svc.responsavel("dp", "c2"), "Carla"); assert.equal(svc.responsavel("dp", "c1"), "Ana");
    const b = svc.historicoBastao()[0];
    assert.equal(b.motivo, "férias");
    svc.devolverBastao(b.id);
    assert.equal(svc.responsavel("dp", "c2"), "Ana");
    assert.ok(svc.historicoBastao()[0].devolvido);
    assert.throws(() => svc.passarBastao("2026-09", "dp", "Bruno", "Ana"), /não tem empresas/);
    const r2 = svc.passarBastao("2026-09", "dp", "Ana", "Bruno");
    r2.desfazer();
    assert.equal(svc.responsavel("dp", "c2"), "Ana");
  });
  test("diário por dia, pessoa e setor", () => {
    const { svc } = amb();
    assert.throws(() => svc.anotar("Ana", "dp", " "), /Escreva/);
    svc.anotar("Ana", "dp", "Folhas conferidas", "2026-10-19");
    svc.anotar("Bruno", "fiscal", "Parei na letra G", "2026-10-20");
    svc.anotar("Ana", "dp", "FGTS enviado", "2026-10-20");
    const g = svc.diario();
    assert.deepEqual(g.map((x) => [x.data, x.itens.length]), [["2026-10-20", 2], ["2026-10-19", 1]]);
    assert.equal(svc.diario({ pessoa: "ana" }).reduce((n, x) => n + x.itens.length, 0), 2);
    assert.deepEqual(svc.pessoas(), ["Ana", "Bruno"]);
    svc.excluirAnotacao(g[0].itens[0].id);
    assert.equal(svc.diario()[0].itens.length, 1);
  });
  test("diário de um setor: só as pessoas e as anotações daquele setor", () => {
    const { svc } = amb();
    svc.definirResponsavel("dp", "c1", "Ana");
    svc.definirResponsavel("fiscal", "c1", "Carla");
    svc.anotar("Ana", "dp", "Folhas conferidas", "2026-10-19");
    svc.anotar("Bruno", "fiscal", "Parei na letra G", "2026-10-20");
    assert.deepEqual(svc.pessoas("dp"), ["Ana"]);
    assert.deepEqual(svc.pessoas("fiscal"), ["Bruno", "Carla"]);
    assert.deepEqual(svc.pessoas(), ["Ana", "Bruno", "Carla"], "sem setor: todo mundo, como antes");
    const so = (setor) => svc.diario({ setor }).flatMap((x) => x.itens.map((i) => i.pessoa));
    assert.deepEqual(so("dp"), ["Ana"]);
    assert.deepEqual(so("fiscal"), ["Bruno"]);
    assert.deepEqual(so("contabil"), []);
  });
});

describe("importar", () => {
  test("CSV de gestão de entregas: setor, obrigação, responsável, competência e situação", () => {
    const { svc } = amb();
    const cab = ["Obrigação / Tarefa", "Tipo", "Empresa", "EmpID", "CNPJ", "Cidade", "Estado", "Prazo legal", "Prazo Técnico", "Data da dispensa", "Responsável pela dispensa",
      "Data da entrega", "Status", "Departamento", "Responsável prazo", "Responsável entrega", "Competência"];
    const linhas = [cab,
      ["Folha de pagamento", "Obrigação", "ALFA COMERCIO LTDA", "1", "11.111.111/0001-11", "", "", "", "", "", "", "05/10/2026", "Ent. PzTéc.", "Pessoal", "Ana Exemplo", "Ana Exemplo", "09/2026"],
      ["Taxa de alvará (exemplo)", "Obrigação", "Nova Empresa SA", "2", "44.444.444/0001-44", "", "", "", "", "", "", "", "Pendente", "Alvarás", "Bia Exemplo", "", "09/2026"],
      ["Sem competência", "Obrigação", "Nova Empresa SA", "2", "", "", "", "", "", "", "", "", "Pendente", "Fiscal", "", "", ""]];
    const p = svc.lerEntregas(linhas);
    assert.equal(p.itens.length, 2); assert.equal(p.avisos.length, 1);
    assert.deepEqual([p.itens[0].setor, p.itens[0].status, p.itens[0].mes], ["dp", "feito", "2026-09"]);
    const r = svc.aplicarImportacao(p.itens);
    assert.equal(r.empresasNovas, 1, "a Alfa foi achada pelo CNPJ");
    const dp = svc.grade("2026-09", "dp");
    assert.ok(dp.setor.obrigacoes.includes("Folha de pagamento"));
    assert.equal(dp.linhas.find((l) => l.empresa.id === "c1").responsavel, "Ana Exemplo");
    const alv = svc.setores().find((s) => s.nome === "Alvarás");
    assert.ok(alv, "departamento novo vira setor");
    assert.deepEqual(alv.obrigacoes, ["Taxa de alvará (exemplo)"]);
    assert.equal(svc.lerEntregas([["a", "b"]]).erro.length > 0, true);
  });
  test("planilha de controle: obrigações entre CNPJ e Finalizado", () => {
    const { svc } = amb();
    const linhas = [["Cód.", "Empresa", "CNPJ", "Folha", "FGTS", "DCTF", "Finalizado (Status)", "Observações"],
      [1, "Beta Serviços ME", "", "Concluido", "Pendente", "", "Pendente", "falta guia"],
      [2, "Gama Nova Ltda", "55", "Concluido", "Concluido", "Concluido", "Concluido", ""]];
    const p = svc.lerControle(linhas, "dp", "2026-09");
    assert.deepEqual(p.obrigacoes, ["Folha", "FGTS", "DCTF"]);
    const r = svc.aplicarImportacao(p.itens);
    assert.equal(r.empresasNovas, 1);
    const g = svc.grade("2026-09", "dp");
    const beta = g.linhas.find((l) => l.empresa.id === "c2");
    assert.deepEqual(beta.celulas.filter((c) => c.status === "feito").map((c) => c.obrigacao), ["Folha"]);
    assert.equal(beta.obs, "falta guia");
    assert.equal(g.linhas.find((l) => l.empresa.nome === "Gama Nova Ltda").completo, false, "Folha, FGTS e DCTF feitos, mas DCTFWeb (padrão) continua pendente");
    assert.ok(g.setor.obrigacoes.includes("DCTF"));
  });
  test("situações de outros sistemas", () => {
    assert.equal(E.statusDeTexto("Ent. antecipada"), "feito");
    assert.equal(E.statusDeTexto("Concluido"), "feito");
    assert.equal(E.statusDeTexto("Dispensada"), "na");
    assert.equal(E.statusDeTexto("Pendente"), "");
    assert.equal(E.setorDoDepartamento("Departamento Pessoal"), "dp");
    assert.equal(E.setorDoDepartamento("Alvarás"), "");
  });
});

describe("demonstração e limpar", () => {
  test("demonstração só quando vazio; limpar mantém as colunas e desfaz", () => {
    const { svc } = amb();
    assert.ok(svc.carregarDemonstracao());
    assert.ok(svc.grade("2026-09", "dp").feitas > 0);
    assert.equal(svc.carregarDemonstracao(), false);
    svc.salvarObrigacoes("dp", ["Folha"]);
    const desfazer = svc.limpar();
    assert.equal(svc.grade("2026-09", "dp").feitas, 0);
    assert.deepEqual(svc.setores().find((s) => s.id === "dp").obrigacoes, ["Folha"]);
    desfazer();
    assert.ok(svc.grade("2026-09", "dp").feitas > 0);
  });
});

describe("visão geral (gestor)", () => {
  test("todos os setores, comparação com o mês anterior e equipe somando os setores", () => {
    const { svc } = amb();
    svc.definirResponsavel("dp", "c1", "Ana"); svc.definirResponsavel("dp", "c2", "Bruno"); svc.definirResponsavel("fiscal", "c1", "Ana");
    ["Folha", "FGTS", "DCTFWeb"].forEach((o) => svc.definirStatus("2026-09", "dp", "c1", o, "feito", "Ana"));
    svc.definirStatus("2026-09", "fiscal", "c1", "Apuração", "feito", "Ana");
    svc.definirStatus("2026-08", "dp", "c1", "Folha", "feito", "Ana");
    const v = svc.visaoGeral("2026-09");
    assert.equal(v.mesAnterior, "2026-08");
    assert.deepEqual(v.setores.map((s) => s.id), ["contabil", "fiscal", "dp"]);
    const dp = v.setores.find((s) => s.id === "dp");
    assert.deepEqual([dp.pct, dp.pctAnterior, dp.variacao], [50, 17, 33]);
    assert.equal(v.total, 18); assert.equal(v.feitas, 4); assert.equal(v.pct, 22);
    const ana = v.equipe.find((e) => e.pessoa === "Ana");
    assert.deepEqual([ana.setores, ana.feitas, ana.total, ana.pendentes, ana.empresas], [["Fiscal", "Departamento Pessoal"], 4, 6, 2, 2]);
    assert.ok(v.equipe.some((e) => e.pessoa === "(sem responsável)"));
    assert.equal(svc.visaoGeral("2026-01").setores[2].pctAnterior, null, "sem dados no mês anterior: sem comparação");
  });
  test("mais atrasadas: empresas com obrigação vencida e pendente, da mais para a menos atrasada", () => {
    const { svc } = amb();
    svc.salvarObrigacoes("dp", [{ nome: "Folha", venc: { dia: 5, depois: 1 } }, { nome: "FGTS", venc: { dia: 7, depois: 1 } }, { nome: "DCTFWeb", venc: { dia: 25, depois: 1 } }]);
    svc.definirStatus("2026-09", "dp", "c2", "Folha", "feito", "Bruno");
    const v = svc.visaoGeral("2026-09");   // hoje = 20/10: Folha (05/10) e FGTS (07/10) venceram
    assert.equal(v.atrasadas, 3);
    assert.deepEqual(v.maisAtrasadas.map((x) => [x.empresa, x.atrasadas, x.obrigacoes.join("+")]), [["Alfa Comércio Ltda", 2, "Folha+FGTS"], ["Beta Serviços ME", 1, "FGTS"]]);
    assert.equal(v.equipe[0].atrasadas, 3, "quem tem mais atraso aparece primeiro");
  });
});

describe("minhas entregas", () => {
  test("pela carteira (Acessórias) ou pelo nome; atrasadas primeiro e sobra do mês anterior", () => {
    const { svc } = amb();
    svc.salvarObrigacoes("dp", [{ nome: "Folha", venc: { dia: 5, depois: 1 } }, { nome: "FGTS", venc: { dia: 25, depois: 1 } }, { nome: "DCTFWeb", venc: { dia: 28, depois: 1 } }]);
    svc.definirResponsavel("dp", "c1", "Ana Exemplo"); svc.definirResponsavel("dp", "c2", "Bruno");
    svc.definirStatus("2026-09", "dp", "c1", "DCTFWeb", "feito", "Ana");
    // hoje = 20/10/2026: Folha de setembro (05/10) atrasada; FGTS (25/10) no prazo
    const porNome = svc.minhasEntregas("2026-09", { pessoa: { nome: "Ana Exemplo", email: "ana@exemplo.test" } });
    assert.deepEqual(porNome.itens.filter((i) => i.mes === "2026-09").map((i) => [i.empresa, i.obrigacao, i.atrasada]), [["Alfa Comércio Ltda", "Folha", true], ["Alfa Comércio Ltda", "FGTS", false]]);
    assert.deepEqual([porNome.feitas, porNome.total, porNome.pendentes, porNome.empresas], [1, 3, 2, 1]);
    const porCarteira = svc.minhasEntregas("2026-09", { pessoa: { nome: "Outra Pessoa" }, carteira: { dp: new Set(["11111111000111"]) } });
    assert.equal(porCarteira.itens.filter((i) => i.mes === "2026-09").length, 2, "a carteira do Acessórias manda, mesmo com outro nome na grade");
    assert.ok(porNome.itens.slice(0, porNome.atrasadas).every((i) => i.atrasada), "atrasadas primeiro");
    assert.equal(svc.minhasEntregas("2026-09", { pessoa: { nome: "Carla" } }).itens.length, 0);
    const out = svc.minhasEntregas("2026-10", { pessoa: { nome: "Ana Exemplo" } });
    assert.ok(out.itens.some((i) => i.mes === "2026-09" && i.obrigacao === "Folha"), "o atrasado do mês anterior continua aparecendo");
    assert.ok(!out.itens.some((i) => i.mes === "2026-09" && i.obrigacao === "FGTS"), "do mês anterior, só o atrasado");
  });
});

describe("alerta de prazo", () => {
  test("dias úteis até o vencimento (sem sábado e domingo)", () => {
    assert.equal(E.diasUteis("2026-10-20", "2026-10-20"), 0, "hoje");
    assert.equal(E.diasUteis("2026-10-20", "2026-10-23"), 3, "terça → sexta");
    assert.equal(E.diasUteis("2026-10-23", "2026-10-26"), 1, "sexta → segunda: 1 dia útil");
    assert.equal(E.diasUteis("2026-10-23", "2026-10-25"), 0, "vence domingo: conta como sexta");
    assert.equal(E.diasUteis("2026-10-20", "2026-10-18"), -2);
    assert.equal(E.diasUteis("2026-10-20", ""), null);
    assert.equal(E.faixaPrazo("2026-10-20", "2026-10-20", false), "hoje");
    assert.equal(E.faixaPrazo("2026-10-20", "2026-10-23", false), "logo");
    assert.equal(E.faixaPrazo("2026-10-20", "2026-10-26", false), "", "4 dias úteis: ainda longe");
    assert.equal(E.faixaPrazo("2026-10-20", "2026-10-19", true), "", "atrasada tem o próprio aviso");
  });
  test("minhas entregas e visão geral contam o que vence logo; feito não entra", () => {
    const { svc } = amb();
    // hoje = 20/10/2026 (terça); competência 2026-09 vence em outubro
    svc.salvarObrigacoes("dp", [{ nome: "Hoje", venc: { dia: 20, depois: 1 } }, { nome: "Quinta", venc: { dia: 22, depois: 1 } },
      { nome: "Longe", venc: { dia: 27, depois: 1 } }, { nome: "Feita", venc: { dia: 21, depois: 1 } }]);
    svc.definirResponsavel("dp", "c1", "Ana Exemplo");
    svc.definirStatus("2026-09", "dp", "c1", "Feita", "feito", "Ana");
    const r = svc.minhasEntregas("2026-09", { pessoa: { nome: "Ana Exemplo" } });
    const f = Object.fromEntries(r.itens.filter((i) => i.mes === "2026-09").map((i) => [i.obrigacao, i.faixa]));
    assert.deepEqual(f, { Hoje: "hoje", Quinta: "logo", Longe: "" });
    assert.deepEqual([r.venceHoje, r.venceLogo], [1, 1]);
    const v = svc.visaoGeral("2026-09");
    assert.equal(v.setores.find((s) => s.id === "dp").vencem3, 5, "Alfa: Hoje e Quinta; Beta: Hoje, Quinta e Feita (lá não foi feita)");
    assert.equal(v.vencem3, 5);
  });
});
