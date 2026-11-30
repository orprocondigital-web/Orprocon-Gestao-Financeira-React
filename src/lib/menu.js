/*
 * O que aparece no menu: setores, módulos e uma seção para cada cliente que tem ferramenta feita para o jeito
 * dele. Celesp: a Integração contábil (a planilha de movimento dela, com as contas bancárias, unidades, outras
 * movimentações e cadastros do mês) e a conciliação dessas contas. A Conciliação bancária do Contábil é a de todo
 * mundo (extrato × planilha de pagamentos ou recebimentos). Fam Metal: a conciliação bancária dela (os extratos de
 * todos os bancos → TXT do Único, com as regras da planilha FAM_Reconciliacao v5).
 */
import { Modulos } from "./legado.js";
import { contabil as dados } from "./useContabil.js";
import { nomeDaFonte } from "./contabil.mjs";
import { depCadastro } from "./useDepCadastro.js";

export { MOVIMENTOS, CADASTROS } from "./contabil.mjs";
import { MOVIMENTOS, CADASTROS } from "./contabil.mjs";
/** Módulos que já viraram tela em React: o menu vai direto para a rota nova. */
export const ROTA_REACT = { "mod-iss": "/iss", "mod-icms": "/icms", "mod-horas": "/horas", "mod-ibs-cbs": "/ibs-cbs", "mod-em-dia": "/em-dia", "mod-vencimentos": "/departamento-cadastro/certidoes" };
const ICONE_MODULO = { "mod-icms": "icms", "mod-ibs-cbs": "ibs", "mod-iss": "iss", "mod-vencimentos": "venc", "mod-em-dia": "emdia", "mod-horas": "horas" };

export const nomeDaConta = nomeDaFonte;

/** Seções do menu para a pessoa logada. pode(area) vem do login. */
export function montarMenu(pode, ehAdmin) {
  const modulos = (secao) => Modulos.LISTA.filter((m) => m.secao === secao && pode(m.id))
    .map((m) => ({ id: m.id, label: m.label, para: ROTA_REACT[m.id] || "/modulo/" + m.id, icone: ICONE_MODULO[m.id] || "cadastro", descricao: m.descricao }));
  const integracao = pode("integracao");
  const contabil = [];
  const celesp = [];
  if (integracao) {
    const bancos = dados.bancos();
    const unidades = dados.unidades();
    celesp.push({
      id: "master", label: "Integração contábil", para: "/integracao", icone: "master",
      partes: [
        { titulo: "Bancos", itens: bancos.map((b) => ({ id: b.id, label: b.label, grupo: b.bank || "", para: "/conta/" + b.id, icone: "banco", title: nomeDaFonte(b) })), vazio: "Nenhuma conta cadastrada" },
        { titulo: "Unidades", itens: unidades.map((u) => ({ id: u.id, label: u.label, para: "/conta/" + u.id, icone: "unidade" })), vazio: "Criadas ao distribuir por unidade" },
        { titulo: "Outras movimentações", itens: MOVIMENTOS.map((m) => ({ id: m.id, label: m.label, para: "/conta/" + m.id, icone: "mov" })) },
        { titulo: "Cadastros", itens: CADASTROS.map((c) => ({ id: c.id, label: c.label, para: "/cadastro/" + c.id, icone: "cadastro" })) }
      ]
    });
    celesp.push({ id: "celesp-conciliacao", label: "Conciliação das contas", para: "/celesp/conciliacao", icone: "conciliacao" });
  }
  const fanMetal = pode("fan-metal") ? [{ id: "fan-conciliacao", label: "Conciliação bancária", para: "/fan/conciliacao", icone: "conciliacao" }] : [];
  if (pode("conciliacao")) contabil.push({ id: "conciliacao", label: "Conciliação bancária", para: "/conciliacao", icone: "conciliacao" });
  if (pode("contabil-lucros")) contabil.push({ id: "fechamento", label: "Fechamento contábil", para: "/fechamento", icone: "fechamento" }, { id: "encerramento", label: "Encerramento do exercício", para: "/encerramento", icone: "encerramento" }, { id: "lucros", label: "Distribuição de lucros", para: "/lucros", icone: "lucros" }, { id: "reinf", label: "REINF", para: "/reinf", icone: "reinf" });
  // Faturamentos e Demonstrativos: só do Contábil (quem tem só o Departamento Cadastro não vê)
  if (pode("contabil-lucros")) contabil.push({ id: "ctb-faturamentos", label: "Faturamentos", para: "/contabil/faturamentos", icone: "faturamento" }, { id: "ctb-demonstrativos", label: "Demonstrativos contábeis", para: "/contabil/demonstrativos", icone: "demonstrativo" });
  const certUrgentes = (svc) => svc.certificados().lista.filter((d) => d.situacao.status === "vencido" || d.situacao.status === "7").length;
  const secoes = [
    { titulo: "Contábil", itens: contabil },
    // ferramentas feitas para um cliente só: cada um na sua seção
    { titulo: "Celesp", itens: celesp },
    { titulo: "Fam Metal", itens: fanMetal },
    { titulo: "Fiscal", itens: modulos("Fiscal") },
    { titulo: "Departamento Pessoal", itens: modulos("Departamento Pessoal") },
    // Departamento Cadastro: o número ao lado é o que venceu ou vence em até 7 dias
    { titulo: "Departamento Cadastro", itens: pode("mod-vencimentos") ? [
      { id: "dep-empresas", label: "Empresas", para: "/departamento-cadastro/empresas", icone: "empresa" },
      { id: "dep-certidoes", label: "Certidões", para: "/departamento-cadastro/certidoes", icone: "certidao", contador: depCadastro.urgentes("certidoes") },
      { id: "dep-certificados", label: "Certificados digitais", para: "/departamento-cadastro/certificados", icone: "cadeado", contador: certUrgentes(depCadastro) },
      { id: "dep-alvaras", label: "Alvarás", para: "/departamento-cadastro/alvaras", icone: "alvara", contador: depCadastro.urgentes("alvaras") },
      { id: "dep-conferencia", label: "Conferência do cadastro", para: "/departamento-cadastro/conferencia", icone: "conferencia" },
      { id: "dep-importar", label: "Importar e demonstração", para: "/departamento-cadastro/importar", icone: "importar" }
    ] : [] },
    // Em Dia: tela em React (a grade simples); o módulo antigo saiu
    { titulo: "Escritório", itens: modulos("Escritório").concat(pode("mod-em-dia") ? [{ id: "em-dia", label: "Em Dia", para: "/em-dia", icone: "emdia" }] : []) }
  ];
  if (ehAdmin) secoes.push({ titulo: "Administração", itens: [{ id: "usuarios", label: "Usuários", para: "/usuarios", icone: "usuarios" }] });
  secoes.push({ titulo: "Ajuda", itens: [{ id: "ajuda", label: "Ajuda e dúvidas", para: "/ajuda", icone: "ajuda" }] });
  return secoes.filter((s) => s.itens.length);
}
