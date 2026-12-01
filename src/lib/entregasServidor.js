/*
 * Entregas do Acessórias pelo servidor (/api/entregas; o token fica só no servidor). Regras em entregasAcessorias.mjs.
 * O que foi buscado por último fica em emDia:acessorias (neste navegador).
 */
import { CONFIG } from "./legado.js";
import { emDia } from "./useEmDia.js";
import { documentoParaConsulta, itensDasPaginas, janelaAtualizar, janelaDoMes } from "./entregasAcessorias.mjs";

export const ENTREGAS_NO_SERVIDOR = !!CONFIG.apiUrl;
const CHAVE = "emDia:acessorias";

function token() {
  try { const s = JSON.parse(localStorage.getItem("gf.sessao") || "null"); return (s && s.token) || ""; } catch (e) { return ""; }
}
async function chamar(caminho) {
  let r;
  try {
    r = await fetch(String(CONFIG.apiUrl).replace(/\/+$/, "") + caminho, { headers: { Accept: "application/json", Authorization: "Bearer " + token() } });
  } catch (e) { throw new Error("Sem conexão com o servidor."); }
  const texto = await r.text();
  let dado = null;
  try { dado = texto ? JSON.parse(texto) : null; } catch (e) { dado = null; }
  if (!r.ok) throw Object.assign(new Error((dado && (dado.mensagem || dado.message)) || "O servidor respondeu com erro " + r.status + "."), { status: r.status, codigo: dado && dado.erro });
  return dado;
}
const q = (o) => Object.keys(o).map((k) => k + "=" + encodeURIComponent(o[k])).join("&");

export function ultimaBusca() {
  try { return JSON.parse(localStorage.getItem(CHAVE) || "null") || {}; } catch (e) { return {}; }
}
function guardar(info) {
  try { localStorage.setItem(CHAVE, JSON.stringify(Object.assign({ em: new Date().toISOString() }, info))); } catch (e) { /* sem espaço: segue */ }
}

/** O que mudou no Acessórias desde ontem (todas as empresas), aplicado no Em Dia. */
export async function atualizarDoAcessorias() {
  const j = janelaAtualizar(new Date());
  const r = itensDasPaginas(await chamar("/api/entregas/alteradas?" + q(j)));
  const a = r.itens.length ? emDia.aplicarImportacao(r.itens) : { marcados: 0 };
  const info = { tipo: "atualizar", entregas: r.entregas, itens: r.itens.length, marcados: a.marcados, empresas: r.empresas, ignoradas: r.ignoradas };
  guardar(info);
  return info;
}

/**
 * A competência inteira, empresa por empresa (o Acessórias limita a 100 chamadas por minuto: demora).
 * aoAndar({ feitas, total, empresa }) mostra o progresso; parar() devolve true para interromper.
 */
export async function carregarMesDoAcessorias(mes, aoAndar, parar) {
  const j = janelaDoMes(mes);
  const lista = emDia.empresas().map((e) => ({ nome: e.nome, doc: documentoParaConsulta(e.documento) })).filter((e) => e.doc);
  const total = { entregas: 0, itens: 0, marcados: 0, erros: 0, empresas: lista.length, feitas: 0 };
  for (let i = 0; i < lista.length; i++) {
    if (parar && parar()) break;
    if (aoAndar) aoAndar({ feitas: i, total: lista.length, empresa: lista[i].nome });
    try {
      const r = itensDasPaginas(await chamar("/api/entregas/empresa/" + lista[i].doc + "?" + q(j)));
      total.entregas += r.entregas; total.itens += r.itens.length;
      if (r.itens.length) total.marcados += emDia.aplicarImportacao(r.itens).marcados;
    } catch (e) {
      total.erros++;
      if (e.codigo === "acessorias-sem-token" || e.codigo === "acessorias-token" || e.status === 401 || e.status === 403) throw e;
    }
    total.feitas = i + 1;
  }
  guardar(Object.assign({ tipo: "mes", mes }, total));
  return total;
}
