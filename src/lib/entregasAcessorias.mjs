/*
 * Entregas do Acessórias → Em Dia (só as regras, sem tela e sem rede). A API devolve as páginas do Acessórias
 * como vieram ({ paginas: [ [ { Identificador, Razao, Entregas: [...] } ] ] }); aqui viram os mesmos itens da
 * importação do CSV de entregas (lerEntregas), e entram pelo mesmo caminho (aplicarImportacao):
 * entregue → Feito; dispensada → N/A; o resto fica Pendente. Só obrigações (Tipo "O") dos setores
 * Contábil, Fiscal e Departamento Pessoal. Testado em tests/entregasAcessorias.test.js.
 */
import { setorDoDepartamento, statusDeTexto } from "./emDia.mjs";

const txt = (v) => (v === null || v === undefined ? "" : String(v).trim());
const dois = (n) => String(n).padStart(2, "0");
const iso = (d) => d.getFullYear() + "-" + dois(d.getMonth() + 1) + "-" + dois(d.getDate());

/** "2026-12-10", "2026-12-10 00:00:00" ou "10/12/2026" → "2026-12-10"; vazio/zerado → "". */
export function dataIso(v) {
  const s = txt(v);
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (m) return m[1] === "0000" ? "" : m[1] + "-" + m[2] + "-" + m[3];
  m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(s);
  return m ? m[3] + "-" + m[2] + "-" + m[1] : "";
}

/** Competência "AAAA-MM": a informada (11/2026, 2026-11, 2026-11-01) ou, sem ela, o mês anterior ao prazo. */
export function competencia(ent) {
  const c = txt(ent && ent.EntCompetencia);
  let m = /^(\d{1,2})\/(\d{4})/.exec(c);
  if (m) return m[2] + "-" + dois(m[1]);
  m = /^(\d{4})-(\d{2})/.exec(c);
  if (m) return m[1] + "-" + m[2];
  const p = dataIso(ent && ent.EntDtPrazo);
  if (!p) return "";
  const d = new Date(Number(p.slice(0, 4)), Number(p.slice(5, 7)) - 2, 1);
  return d.getFullYear() + "-" + dois(d.getMonth() + 1);
}

/** Situação para o Em Dia: "feito" (tem data de entrega ou status de entregue), "na" (dispensada) ou "" (pendente). */
export function situacao(ent) {
  if (dataIso(ent && ent.EntDtEntrega)) return "feito";
  return statusDeTexto(ent && ent.Status);
}

/**
 * Páginas da API → { itens, ignoradas: { tarefas, outrosSetores, semCompetencia }, empresas, entregas }.
 * itens no formato de aplicarImportacao: { obrigacao, empresa, cnpj, status, departamento, setor, responsavel, mes, prazo }.
 */
export function itensDasPaginas(resposta) {
  const itens = [], ign = { tarefas: 0, outrosSetores: 0, semCompetencia: 0 };
  const cnpjs = new Set();
  let entregas = 0;
  ((resposta && resposta.paginas) || []).forEach((pagina) => (Array.isArray(pagina) ? pagina : []).forEach((emp) => {
    (emp && Array.isArray(emp.Entregas) ? emp.Entregas : []).forEach((e) => {
      entregas++;
      const cfg = e.Config || {};
      if (cfg.Tipo && txt(cfg.Tipo).toUpperCase() !== "O") { ign.tarefas++; return; }
      const departamento = txt(cfg.DptoNome);
      const setor = setorDoDepartamento(departamento);
      if (!setor) { ign.outrosSetores++; return; }
      const mes = competencia(e);
      if (!mes) { ign.semCompetencia++; return; }
      cnpjs.add(txt(emp.Identificador));
      itens.push({ obrigacao: txt(e.Nome), empresa: txt(emp.Razao) || txt(emp.Fantasia) || txt(emp.Identificador), cnpj: txt(emp.Identificador),
        status: situacao(e), departamento, setor, responsavel: txt(cfg.RespEntrega || e.RespEntrega), mes, prazo: dataIso(e.EntDtPrazo), origem: "acessorias" });
    });
  }));
  return { itens: itens.filter((i) => i.obrigacao), ignoradas: ign, empresas: cnpjs.size, entregas };
}

/** Janela de prazos para "Atualizar": de 2 meses atrás até o fim do mês que vem (cobre as competências em aberto). */
export function janelaAtualizar(hoje) {
  const h = hoje || new Date();
  return { inicio: iso(new Date(h.getFullYear(), h.getMonth() - 2, 1)), fim: iso(new Date(h.getFullYear(), h.getMonth() + 2, 0)),
    desde: iso(new Date(h.getFullYear(), h.getMonth(), h.getDate() - 1)) };
}

/**
 * Atualização automática: precisa buscar agora? ultima / falhou: ISO da última atualização boa e da última falha.
 * Busca quando nunca buscou ou faz 6 horas ou mais; depois de uma falha, espera 1 hora para tentar de novo.
 * lacuna: a última foi antes de ontem (o Acessórias só informa o que mudou hoje e ontem), então pode ter ficado algo
 * para trás — nesse caso vale carregar o mês inteiro.
 */
export function precisaAtualizar(agora, ultima, falhou) {
  const t = (x) => (x ? new Date(x).getTime() : NaN);
  const h = (agora || new Date()).getTime(), u = t(ultima), f = t(falhou);
  const HORA = 3600 * 1000;
  const ontem = new Date(agora || new Date()); ontem.setHours(0, 0, 0, 0); ontem.setDate(ontem.getDate() - 1);
  const lacuna = !isNaN(u) && u < ontem.getTime();
  if (!isNaN(f) && h - f < HORA && (isNaN(u) || f > u)) return { atualizar: false, lacuna };
  return { atualizar: isNaN(u) || h - u >= 6 * HORA, lacuna };
}

/** Janela de prazos para carregar uma competência inteira ("AAAA-MM"): do início do mês até 3 meses depois. */
export function janelaDoMes(mes) {
  const a = Number(mes.slice(0, 4)), m = Number(mes.slice(5, 7));
  return { inicio: iso(new Date(a, m - 1, 1)), fim: iso(new Date(a, m + 3, 0)) };
}

/** CNPJ/CPF só com números, ou "" se não for um documento válido para consultar. */
export function documentoParaConsulta(doc) {
  const d = txt(doc).replace(/\D/g, "");
  return d.length === 14 || d.length === 11 ? d : "";
}
