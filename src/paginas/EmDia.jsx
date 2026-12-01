import { useEffect, useMemo, useState } from "react";
import { Core, Importacao, Inicio } from "../lib/legado.js";
import { DEMO_LIBERADA } from "../lib/sincronizacao.js";
import { ATALHOS_MESES, VENCE_DEPOIS, diasUteis, ehMesmaPessoa, textoRegra } from "../lib/emDia.mjs";
import { MESES, REGIMES, TIPOS_LUCRO_REAL } from "../lib/depCadastro.mjs";
import { carregarXlsx } from "../lib/leitores.js";
import { useEmDia } from "../lib/useEmDia.js";
import { ENTREGAS_NO_SERVIDOR, atualizarDoAcessorias, atualizarSeAntigo, carregarMesDoAcessorias, estadoAuto, ultimaBusca } from "../lib/entregasServidor.js";
import { useAuth } from "../lib/auth.jsx";
import { useMinhaCarteira } from "../lib/useMinhaCarteira.js";
import { lerBuffer, lerPlanilha } from "../lib/leitores.js";
import { useAvisos } from "../componentes/Avisos.jsx";
import Janela from "../componentes/Janela.jsx";
import Icone from "../componentes/Icone.jsx";
import { BotaoArquivo, Campo, Segmentado, TextoRapido, dataBR, numero } from "../componentes/contabil/ui.jsx";

/*
 * Em Dia (simples): o que cada um faz no mês. Uma grade por setor, com as empresas nas linhas e as
 * obrigações nas colunas; um clique muda a situação (Pendente → Feito → Não se aplica).
 * Abas pequenas para a passagem de bastão e o diário. Regras em src/lib/emDia.mjs.
 */
const PROXIMO = { "": "feito", feito: "na", na: "" };
const CELULA = {
  "": "bg-warn-soft text-warn border-warn/30", feito: "bg-ok-soft text-credit border-credit/30", na: "bg-surface-2 text-muted border-line",
  atrasada: "bg-debit-soft text-debit border-debit/30"
};
const ROTULO = { "": "Pendente", feito: "Feito", na: "N/A" };
const memoria = { aba: "minhas", setor: "", mes: "" };

function mesTexto(m) { return Importacao.nomeCompetencia(m).replace(" de ", "/"); }
function somarMes(m, n) { const [a, b] = m.split("-").map(Number); const d = new Date(a, b - 1 + n, 1); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); }

// ---------------------------------------------------------------- colunas do setor (e a regra de cada uma)
const NUMS = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"];
function JanelaColunas({ setor, aoFechar }) {
  const [svc] = useEmDia();
  const { aviso } = useAvisos();
  const [lista, setLista] = useState(() => setor.obrigacoes.map((o) => {
    const r = setor.regras[o] || {};
    return { nome: o, codigo: r.codigo || "", meses: (r.meses || []).slice(), regimes: (r.regimes || []).slice(), lucroReal: r.lucroReal || "", inicio: r.inicio || "",
      venc: r.venc ? { dia: r.venc.dia, depois: r.venc.depois } : { dia: "", depois: 1 }, ativa: r.ativa !== false };
  }));
  const [aberta, setAberta] = useState(-1);
  const [erro, setErro] = useState("");
  const salvar = () => { try { svc.salvarObrigacoes(setor.id, lista); aviso("Obrigações de " + setor.nome + " atualizadas."); aoFechar(); } catch (e) { setErro(e.message); } };
  const mover = (i, d) => setLista((l) => { const n = l.slice(); const j = i + d; if (j < 0 || j >= n.length) return n; [n[i], n[j]] = [n[j], n[i]]; return n; });
  const muda = (i, campo, v) => setLista((l) => l.map((x, k) => (k === i ? Object.assign({}, x, { [campo]: v }) : x)));
  const alterna = (i, campo, v) => setLista((l) => l.map((x, k) => (k !== i ? x : Object.assign({}, x, { [campo]: x[campo].includes(v) ? x[campo].filter((y) => y !== v) : x[campo].concat(v) }))));
  const chip = (on) => "rounded-full border px-2 py-0.5 text-[12px] " + (on ? "bg-brand-soft border-brand text-brand font-semibold" : "border-line text-ink-2");
  return (
    <Janela aberta titulo={"Obrigações de " + setor.nome} aoFechar={aoFechar} largura="max-w-[720px]"
      rodape={<><button type="button" className="btn-fantasma" onClick={aoFechar}>Cancelar</button><button type="button" className="btn-primario" onClick={salvar}>Salvar</button></>}>
      <p className="text-[13px] text-muted">Cada obrigação ativa vira uma coluna da grade. Em Regras: em que meses vale, para quais regimes, desde quando e o vencimento. Onde não vale a célula fica com um traço; passado o vencimento, a pendência fica vermelha.</p>
      <ul className="space-y-2">
        {lista.map((o, i) => {
          const resumo = textoRegra(Object.assign({}, o, { venc: o.venc.dia ? o.venc : null }));
          return (
            <li key={i} className={"rounded-lg border border-line p-2.5 space-y-2 " + (o.ativa ? "" : "opacity-60")}>
              <div className="flex gap-1.5 items-center">
                <input value={o.nome} onChange={(e) => muda(i, "nome", e.target.value)} aria-label={"Obrigação " + (i + 1)} className="h-9 font-medium" />
                <input value={o.codigo} onChange={(e) => muda(i, "codigo", e.target.value)} aria-label={"Código de " + o.nome} placeholder="Código" className="h-9 w-[90px] text-[13px]" />
                <button type="button" className="btn-fantasma h-9 w-9 p-0" onClick={() => mover(i, -1)} aria-label="Subir" title="Subir">↑</button>
                <button type="button" className="btn-fantasma h-9 w-9 p-0" onClick={() => mover(i, 1)} aria-label="Descer" title="Descer">↓</button>
                <button type="button" className="btn-perigo h-9 w-9 p-0" onClick={() => setLista((l) => l.filter((_, k) => k !== i))} aria-label={"Tirar " + (o.nome || "obrigação")} title="Tirar"><Icone nome="fechar" /></button>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
                <button type="button" className="btn-contorno btn-sm" aria-expanded={aberta === i} onClick={() => setAberta(aberta === i ? -1 : i)}>Regras</button>
                <span className="text-muted flex-1 min-w-0 truncate">{resumo || "todo mês, todos os regimes, sem vencimento"}</span>
                <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={o.ativa} onChange={(e) => muda(i, "ativa", e.target.checked)} /> Ativa</label>
              </div>
              {aberta === i && (
                <div className="space-y-2.5 rounded-md bg-surface-2 p-2.5 text-[12.5px]">
                  <div className="flex flex-wrap items-center gap-1" role="group" aria-label={"Meses de " + o.nome}>
                    <span className="text-muted w-[70px]">Meses</span>
                    {ATALHOS_MESES.map((a) => <button key={a.id} type="button" className={chip(o.meses.join() === a.meses.join())} onClick={() => muda(i, "meses", a.meses.slice())}>{a.nome}</button>)}
                    <span className="mx-1 text-muted">ou</span>
                    {NUMS.map((m, k) => <button key={m} type="button" aria-pressed={o.meses.includes(m)} className={chip(o.meses.includes(m))} onClick={() => alterna(i, "meses", m)}>{MESES[k]}</button>)}
                  </div>
                  <div className="flex flex-wrap items-center gap-1" role="group" aria-label={"Regimes de " + o.nome}>
                    <span className="text-muted w-[70px]">Regimes</span>
                    {REGIMES.map((r) => <button key={r} type="button" aria-pressed={o.regimes.includes(r)} onClick={() => alterna(i, "regimes", r)} className={chip(o.regimes.includes(r))}>{r}</button>)}
                    {!o.regimes.length && <span className="text-muted ml-1">(nenhum = todos)</span>}
                  </div>
                  {(o.regimes.includes("Lucro Real") || !o.regimes.length) && (
                    <label className="flex items-center gap-2"><span className="text-muted w-[70px]">Lucro Real</span>
                      <select value={o.lucroReal} onChange={(e) => muda(i, "lucroReal", e.target.value)} aria-label={"Tipo do Lucro Real de " + o.nome} className="h-8 w-auto text-[12.5px]">
                        <option value="">trimestral e anual</option>{TIPOS_LUCRO_REAL.map((t) => <option key={t} value={t}>só {t.toLowerCase()}</option>)}</select></label>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-muted w-[70px]">Vence</span>
                    <select value={o.venc.dia === "util" ? "util" : o.venc.dia ? "dia" : ""} aria-label={"Vencimento de " + o.nome} className="h-8 w-auto text-[12.5px]"
                      onChange={(e) => muda(i, "venc", Object.assign({}, o.venc, { dia: e.target.value === "util" ? "util" : e.target.value === "dia" ? 20 : "" }))}>
                      <option value="">sem vencimento</option><option value="dia">no dia</option><option value="util">no último dia útil</option></select>
                    {o.venc.dia !== "util" && o.venc.dia !== "" && <input type="number" min="1" max="31" value={o.venc.dia} onChange={(e) => muda(i, "venc", Object.assign({}, o.venc, { dia: e.target.value }))} aria-label={"Dia do vencimento de " + o.nome} className="h-8 w-[70px] text-[12.5px]" />}
                    {o.venc.dia !== "" && <select value={o.venc.depois} onChange={(e) => muda(i, "venc", Object.assign({}, o.venc, { depois: Number(e.target.value) }))} aria-label={"Mês do vencimento de " + o.nome} className="h-8 w-auto text-[12.5px]">
                      {VENCE_DEPOIS.map((v) => <option key={v.id} value={v.id}>{v.nome}</option>)}</select>}
                  </div>
                  <label className="flex items-center gap-2"><span className="text-muted w-[70px]">Desde</span>
                    <input type="month" value={o.inicio} onChange={(e) => muda(i, "inicio", e.target.value)} aria-label={"Início de " + o.nome} className="h-8 w-[160px] text-[12.5px]" />
                    <span className="text-muted">vazio = sempre</span></label>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <button type="button" className="btn-contorno btn-sm self-start" onClick={() => { setLista((l) => l.concat({ nome: "", codigo: "", meses: [], regimes: [], lucroReal: "", inicio: "", venc: { dia: "", depois: 1 }, ativa: true })); setAberta(lista.length); }}><Icone nome="mais" />Obrigação</button>
      {erro && <p className="text-debit text-[13px]" role="alert">{erro}</p>}
    </Janela>
  );
}

// ---------------------------------------------------------------- importar
function JanelaImportar({ setorAtual, mesAtual, aoFechar }) {
  const [svc] = useEmDia();
  const { aviso } = useAvisos();
  const [lido, setLido] = useState(null);   // { tipo: "entregas"|"controle", linhas, plano }
  const [setor, setSetor] = useState(setorAtual);
  const [mes, setMes] = useState(mesAtual);
  const [status, setStatus] = useState("");
  const ler = async (file) => {
    setStatus("Lendo " + file.name + "…"); setLido(null);
    try {
      const linhas = /\.csv$|\.txt$/i.test(file.name) ? Core.textToRows(Core.decodeText(new Uint8Array(await lerBuffer(file)))) : (await lerPlanilha(file))[0].rows;
      const ehEntregas = (linhas[0] || []).some((c) => /obriga|tarefa/i.test(String(c)));
      setLido({ tipo: ehEntregas ? "entregas" : "controle", linhas, arquivo: file.name });
      setStatus("");
    } catch (e) { setStatus("Não consegui ler: " + (e.message || e)); }
  };
  const plano = useMemo(() => {
    if (!lido) return null;
    return lido.tipo === "entregas" ? svc.lerEntregas(lido.linhas) : svc.lerControle(lido.linhas, setor, mes);
  }, [lido, setor, mes, svc]);
  const resumo = useMemo(() => {
    if (!plano || plano.erro) return null;
    const meses = new Set(), emps = new Set(), setores = new Set();
    plano.itens.forEach((i) => { meses.add(i.mes); emps.add(i.empresa); setores.add(i.departamento || (svc.setores().find((s) => s.id === i.setor) || {}).nome || i.setor); });
    return { itens: plano.itens.length, meses: Array.from(meses).sort(), empresas: emps.size, setores: Array.from(setores) };
  }, [plano, svc]);
  const importar = () => {
    const r = svc.aplicarImportacao(plano.itens);
    aviso("Importado: " + numero(r.marcados) + " situação(ões) marcadas" + (r.empresasNovas ? ", " + r.empresasNovas + " empresa(s) nova(s)" : "") + ".");
    aoFechar();
  };
  return (
    <Janela aberta titulo="Importar para o Em Dia" aoFechar={aoFechar} largura="max-w-[600px]"
      rodape={<><button type="button" className="btn-fantasma" onClick={aoFechar}>Cancelar</button>
        <button type="button" className="btn-primario" disabled={!resumo || !resumo.itens} onClick={importar}>Importar</button></>}>
      <p className="text-[13.5px] text-ink-2">Aceita o CSV de gestão de entregas (Obrigação, Empresa, Status, Departamento, Responsável, Competência) e a planilha de controle (empresas nas linhas, obrigações nas colunas). O que já está como Feito não é desfeito.</p>
      <div className="flex items-center gap-3"><BotaoArquivo className="btn-contorno" aceita=".csv,.txt,.xlsx,.xls" aoEscolher={ler}>Escolher arquivo</BotaoArquivo>
        <span className="text-[13px] text-muted break-all">{lido ? lido.arquivo : "nenhum arquivo escolhido"}</span></div>
      {status && <p className="text-[13px] text-ink-2">{status}</p>}
      {lido && lido.tipo === "controle" && (
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Setor desta planilha" id="imp-setor"><select id="imp-setor" value={setor} onChange={(e) => setSetor(e.target.value)}>{svc.setores().map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}</select></Campo>
          <Campo rotulo="Competência" id="imp-mes"><input id="imp-mes" type="month" value={mes} onChange={(e) => setMes(e.target.value)} /></Campo>
        </div>
      )}
      {plano && plano.erro && <p className="text-[13px] text-debit">{plano.erro}</p>}
      {resumo && (
        <div className="rounded-lg border border-line px-3 py-2.5 text-[13.5px] space-y-1">
          <div><strong>{numero(resumo.itens)}</strong> situação(ões) de <strong>{numero(resumo.empresas)}</strong> empresa(s)</div>
          <div className="text-muted">Competência: {resumo.meses.map(mesTexto).join(", ")} · Setor: {resumo.setores.join(", ")}</div>
          {plano.obrigacoes && <div className="text-muted">Colunas: {plano.obrigacoes.join(", ")}</div>}
          {plano.avisos.length > 0 && <div className="text-warn">{plano.avisos.length} linha(s) sem competência ficaram de fora.</div>}
        </div>
      )}
    </Janela>
  );
}

// ---------------------------------------------------------------- grade
function Grade({ setorId, mes, eu }) {
  const [svc, versao] = useEmDia();
  const { aviso } = useAvisos();
  const [pessoa, setPessoa] = useState("");
  const [pendentes, setPendentes] = useState(false);
  const [busca, setBusca] = useState("");
  const [regime, setRegime] = useState("");
  const [matrizes, setMatrizes] = useState(false);
  const g = useMemo(() => svc.grade(mes, setorId, { pessoa, pendentes, busca, regime, matrizes }), [svc, mes, setorId, pessoa, pendentes, busca, regime, matrizes, versao]);   // eslint-disable-line
  const todos = useMemo(() => svc.grade(mes, setorId), [svc, mes, setorId, versao]);   // eslint-disable-line
  const pessoas = svc.pessoas();
  const meu = eu ? todos.porPessoa.find((p) => ehMesmaPessoa(p.pessoa, eu)) : null;
  const alternar = (l, c) => svc.definirStatus(mes, setorId, l.empresa.id, c.obrigacao, PROXIMO[c.status], eu ? eu.nome : "");
  if (!todos.linhas.length && !todos.ocultas.length) return null;
  return (
    <div className="space-y-3">
      {/* andamento: geral e por pessoa (clicar filtra) */}
      <section className="cartao p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <strong className="text-[16px]">{todos.pct}% feito</strong>
          <span className="text-[13px] text-muted">{numero(todos.feitas)} de {numero(todos.total)} em {todos.setor.nome} · {mesTexto(mes)}</span>
          {todos.atrasadas > 0 && <span className="text-[13px] font-semibold text-debit">{numero(todos.atrasadas)} atrasada(s)</span>}
        </div>
        <div className="h-2 rounded-full bg-warn-soft overflow-hidden"><div className="h-full bg-credit" style={{ width: todos.pct + "%" }} /></div>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => setPessoa("")} className={"rounded-full border px-3 py-1 text-[13px] " + (!pessoa ? "bg-brand-soft border-brand text-brand font-semibold" : "border-line")}>Todos</button>
          {meu && <button type="button" onClick={() => setPessoa(meu.pessoa)} className={"rounded-full border px-3 py-1 text-[13px] " + (pessoa === meu.pessoa ? "bg-brand-soft border-brand text-brand font-semibold" : "border-line")}>Meus · {meu.feitas}/{meu.total}</button>}
          {todos.porPessoa.filter((p) => p !== meu).map((p) => {
            const k = p.pessoa === "(sem responsável)" ? "(sem)" : p.pessoa;
            return <button key={p.pessoa} type="button" onClick={() => setPessoa(k)} className={"rounded-full border px-3 py-1 text-[13px] " + (pessoa === k ? "bg-brand-soft border-brand text-brand font-semibold" : "border-line")}>
              {p.pessoa} · <span className={p.feitas === p.total ? "text-credit" : ""}>{p.feitas}/{p.total}</span></button>;
          })}
        </div>
      </section>
      <div className="flex flex-wrap items-center gap-2">
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar empresa ou CNPJ…" aria-label="Buscar empresa" className="max-w-[280px] h-9" />
        <select value={regime} onChange={(e) => setRegime(e.target.value)} aria-label="Regime" className="h-9 w-auto">
          <option value="">Todos os regimes</option>{REGIMES.map((x) => <option key={x} value={x}>{x}</option>)}<option value="(sem)">Sem regime</option>
        </select>
        <label className="inline-flex items-center gap-2 text-[13.5px]"><input type="checkbox" checked={pendentes} onChange={(e) => setPendentes(e.target.checked)} /> Só com pendência</label>
        <label className="inline-flex items-center gap-2 text-[13.5px]"><input type="checkbox" checked={matrizes} onChange={(e) => setMatrizes(e.target.checked)} /> Só matrizes</label>
        <span className="text-[12.5px] text-muted ml-auto">Clique na situação para mudar: Pendente → Feito → N/A</span>
      </div>
      <div className="cartao overflow-hidden">
        <div className="overflow-x-auto relative">
          <table className="w-full text-[13.5px]">
            <thead className="bg-surface-2 text-left text-[12px] uppercase tracking-wide text-muted">
              <tr>
                <th className="px-3 py-2.5 font-semibold min-w-[200px] sticky left-0 bg-surface-2 z-10">Empresa</th>
                <th className="px-2 py-2.5 font-semibold min-w-[130px]">Responsável</th>
                {g.setor.obrigacoes.map((o) => {
                  const regra = textoRegra(g.setor.regras[o]), venc = g.vencimentos[o];
                  return <th key={o} className="px-2 py-2.5 font-semibold text-center max-w-[130px]" title={o + (regra ? " · " + regra : "")}><span className="block truncate">{o}</span>
                    {venc && <span className="block truncate normal-case tracking-normal font-normal text-[11px]">vence {dataBR(venc).slice(0, 5)}</span>}</th>;
                })}
                <th className="px-2 py-2.5 font-semibold text-center">Situação</th>
                <th className="px-2 py-2.5 font-semibold min-w-[180px]">Observação</th>
                <th className="px-1 py-2.5"><span className="sr-only">Ocultar</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {!g.linhas.length && <tr><td colSpan={g.setor.obrigacoes.length + 5} className="px-3 py-8 text-center text-muted">Nenhuma empresa com esse filtro.</td></tr>}
              {g.linhas.map((l) => (
                <tr key={l.empresa.id} className="group hover:bg-surface-2">
                  <td className="px-3 py-1.5 font-medium sticky left-0 bg-surface group-hover:bg-surface-2 z-10">{l.empresa.nome}</td>
                  <td className="px-1 py-1"><TextoRapido valor={l.responsavel} lista="emdia-pessoas" rotulo={"Responsável de " + l.empresa.nome} placeholder="—" className="w-[130px]"
                    aoGravar={(v) => { svc.definirResponsavel(setorId, l.empresa.id, v, mes); aviso("Responsável de " + l.empresa.nome + " a partir de " + mesTexto(mes) + ": " + (v.trim() || "ninguém") + "."); }} /></td>
                  {l.celulas.map((c) => (
                    <td key={c.obrigacao} className="px-1.5 py-1 text-center">
                      {!c.vale ? <span className="text-muted" title={c.obrigacao + " não vale para esta empresa neste mês"}>—</span> : <button type="button" onClick={() => alternar(l, c)} title={c.obrigacao + ": " + ROTULO[c.status] + (c.vencimento ? " · vence " + dataBR(c.vencimento) : "") + (c.por ? " · " + c.por : "") + (c.em ? " em " + dataBR(c.em) : "")}
                        className={"min-w-[86px] h-7 px-2 rounded-full border text-[12.5px] font-semibold " + CELULA[c.atrasada ? "atrasada" : c.status]}>{c.status === "feito" ? "✓ Feito" : c.atrasada ? "Atrasada" : ROTULO[c.status]}</button>}
                    </td>
                  ))}
                  <td className="px-2 py-1 text-center whitespace-nowrap">{l.completo ? <span className="text-credit font-semibold">✓ OK</span> : <span className="text-muted tabular-nums">{l.feitas}/{l.total}</span>}</td>
                  <td className="px-1 py-1"><TextoRapido valor={l.obs} rotulo={"Observação de " + l.empresa.nome} placeholder="—" className="w-full min-w-[170px]" aoGravar={(v) => svc.definirObs(mes, setorId, l.empresa.id, v)} /></td>
                  <td className="px-1 py-1 text-right"><button type="button" onClick={() => svc.ocultar(setorId, l.empresa.id, true)} title={"Não acompanhar esta empresa em " + g.setor.nome}
                    className="opacity-0 group-hover:opacity-100 focus:opacity-100 btn-fantasma h-7 w-7 p-0" aria-label={"Ocultar " + l.empresa.nome + " deste setor"}><Icone nome="fechar" className="w-4 h-4" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <datalist id="emdia-pessoas">{pessoas.map((p) => <option key={p} value={p} />)}{eu && !pessoas.includes(eu.nome) && <option value={eu.nome} />}</datalist>
      </div>
      {todos.semObrigacao > 0 && <p className="text-[12.5px] text-muted">{todos.semObrigacao} empresa(s) sem nenhuma obrigação de {g.setor.nome} em {mesTexto(mes)} (pelo regime ou pela frequência) ficaram fora da grade.</p>}
      {todos.ocultas.length > 0 && (
        <p className="text-[12.5px] text-muted">Fora de {g.setor.nome}: {todos.ocultas.map((c, i) => (
          <span key={c.id}>{i ? ", " : ""}{c.nome} <button type="button" className="text-brand underline" onClick={() => svc.ocultar(setorId, c.id, false)}>voltar</button></span>))}</p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- ano (JAN a DEZ) e equipe
/** Cor da célula do mês: concluído, mês de trabalho, atrasado (mês que já passou) ou ainda não começou. */
function corMes(m, mesTrabalho, c) {
  if (c.pct === null) return "text-muted";
  if (c.pct === 100) return "bg-ok-soft text-credit";
  if (m < mesTrabalho) return "bg-debit-soft text-debit";
  if (m === mesTrabalho) return "bg-warn-soft text-warn";
  return c.pct ? "bg-surface-2 text-ink-2" : "text-muted";
}
function CelulaMes({ m, mesTrabalho, c, rotulo, aoAbrir }) {
  const texto = c.pct === null ? "—" : c.pct + "%";
  return (
    <td className="px-0.5 py-0.5 text-center">
      {c.pct === null ? <span className="text-muted" title={rotulo + ": nada a fazer"}>—</span> : (
        <button type="button" onClick={() => aoAbrir(m)} title={rotulo + ": " + c.feitas + " de " + c.total + " feitas"} aria-label={rotulo + ": " + texto + ", abrir o mês"}
          className={"w-full min-w-[46px] h-7 rounded-md text-[12.5px] font-semibold tabular-nums hover:ring-1 hover:ring-brand " + corMes(m, mesTrabalho, c)}>{texto}</button>
      )}
    </td>
  );
}

function Anual({ setorId, ano, eu, aoAbrirMes }) {
  const [svc, versao] = useEmDia();
  const { aviso } = useAvisos();
  const [pessoa, setPessoa] = useState("");
  const [regime, setRegime] = useState("");
  const [matrizes, setMatrizes] = useState(false);
  const [busca, setBusca] = useState("");
  const a = useMemo(() => svc.anual(ano, setorId, { pessoa, regime, matrizes, busca }), [svc, ano, setorId, pessoa, regime, matrizes, busca, versao]);   // eslint-disable-line
  const todos = useMemo(() => svc.anual(ano, setorId), [svc, ano, setorId, versao]);   // eslint-disable-line
  const mesTrabalho = svc.mesPadrao();
  const meu = eu ? todos.equipe.find((p) => ehMesmaPessoa(p.pessoa, eu)) : null;
  const curto = (m) => MESES[Number(m.slice(5)) - 1];
  const baixar = async () => {
    try {
      const XLSX = await carregarXlsx();
      const pct = (c) => (c.pct === null ? "" : c.pct / 100);
      const cab = (primeiro) => primeiro.concat(a.meses.map(curto), ["Ano"]);
      const emp = [cab(["Empresa", "CNPJ", "Responsável"])].concat(a.linhas.map((l) => [l.empresa.nome, l.empresa.documento || "", l.responsavel].concat(l.meses.map(pct), [pct(l)])));
      emp.push(["Total", "", ""].concat(a.totais.map(pct), [pct(a)]));
      const eq = [cab(["Pessoa"])].concat(a.equipe.map((p) => [p.pessoa].concat(p.meses.map(pct), [pct(p)])));
      const wb = XLSX.utils.book_new();
      [[emp, "Empresas"], [eq, "Equipe"]].forEach(([dados, nome]) => {
        const ws = XLSX.utils.aoa_to_sheet(dados);
        Object.keys(ws).forEach((k) => { if (k[0] !== "!" && typeof ws[k].v === "number") ws[k].z = "0%"; });
        XLSX.utils.book_append_sheet(wb, ws, nome);
      });
      XLSX.writeFile(wb, "em-dia-" + a.setor.nome.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + ano + ".xlsx");
    } catch (e) { aviso("Não consegui gerar o Excel: " + (e.message || e)); }
  };
  const chip = (ativo) => "rounded-full border px-3 py-1 text-[13px] " + (ativo ? "bg-brand-soft border-brand text-brand font-semibold" : "border-line");
  return (
    <div className="space-y-3">
      <section className="cartao p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <strong className="text-[16px]">{todos.pct === null ? 0 : todos.pct}% feito {ano < todos.ate.slice(0, 4) ? "em " + ano : "até " + mesTexto(todos.ate).toLowerCase()}</strong>
          <span className="text-[13px] text-muted">{numero(todos.feitas)} de {numero(todos.total)} em {todos.setor.nome}{ano > todos.ate.slice(0, 4) ? " (o ano ainda não começou)" : ""}</span>
          <button type="button" className="btn-contorno btn-sm ml-auto" onClick={baixar}>Baixar Excel</button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => setPessoa("")} className={chip(!pessoa)}>Todos</button>
          {meu && <button type="button" onClick={() => setPessoa(meu.pessoa)} className={chip(pessoa === meu.pessoa)}>Meus</button>}
          {todos.equipe.filter((p) => p !== meu).map((p) => {
            const k = p.pessoa === "(sem responsável)" ? "(sem)" : p.pessoa;
            return <button key={p.pessoa} type="button" onClick={() => setPessoa(k)} className={chip(pessoa === k)}>{p.pessoa}</button>;
          })}
        </div>
      </section>
      <div className="flex flex-wrap items-center gap-2">
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar empresa ou CNPJ…" aria-label="Buscar empresa" className="max-w-[280px] h-9" />
        <select value={regime} onChange={(e) => setRegime(e.target.value)} aria-label="Regime" className="h-9 w-auto">
          <option value="">Todos os regimes</option>{REGIMES.map((x) => <option key={x} value={x}>{x}</option>)}<option value="(sem)">Sem regime</option>
        </select>
        <label className="inline-flex items-center gap-2 text-[13.5px]"><input type="checkbox" checked={matrizes} onChange={(e) => setMatrizes(e.target.checked)} /> Só matrizes</label>
        <span className="text-[12.5px] text-muted ml-auto">Clique num mês para abrir a grade dele</span>
      </div>
      <div className="cartao overflow-hidden">
        <div className="overflow-x-auto relative">
          <table className="w-full text-[13px]">
            <thead className="bg-surface-2 text-[12px] uppercase tracking-wide text-muted">
              <tr>
                <th className="px-3 py-2.5 font-semibold text-left min-w-[200px] sticky left-0 bg-surface-2 z-10">Empresa</th>
                <th className="px-2 py-2.5 font-semibold text-left">Responsável</th>
                {a.meses.map((m) => <th key={m} className={"px-1 py-2.5 font-semibold text-center " + (m === mesTrabalho ? "text-brand" : "")}>{curto(m)}</th>)}
                <th className="px-2 py-2.5 font-semibold text-center" title="Do começo do ano até o mês de trabalho">Ano</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {!a.linhas.length && <tr><td colSpan={15} className="px-3 py-8 text-center text-muted">Nenhuma empresa com esse filtro.</td></tr>}
              {a.linhas.map((l) => (
                <tr key={l.empresa.id} className="group hover:bg-surface-2">
                  <td className="px-3 py-1 font-medium sticky left-0 bg-surface group-hover:bg-surface-2 z-10">{l.empresa.nome}</td>
                  <td className="px-2 py-1 text-ink-2 whitespace-nowrap">{l.responsavel || <span className="text-muted">—</span>}</td>
                  {a.meses.map((m, i) => <CelulaMes key={m} m={m} mesTrabalho={mesTrabalho} c={l.meses[i]} rotulo={l.empresa.nome + ", " + mesTexto(m)} aoAbrir={aoAbrirMes} />)}
                  <td className="px-2 py-1 text-center font-semibold tabular-nums">{l.pct === null ? "—" : l.pct + "%"}</td>
                </tr>
              ))}
            </tbody>
            {a.linhas.length > 0 && (
              <tfoot className="bg-surface-2 font-semibold"><tr>
                <td className="px-3 py-2 sticky left-0 bg-surface-2">Total</td><td />
                {a.totais.map((t, i) => <td key={i} className="px-1 py-2 text-center tabular-nums">{t.pct === null ? "—" : t.pct + "%"}</td>)}
                <td className="px-2 py-2 text-center tabular-nums">{a.pct === null ? "—" : a.pct + "%"}</td>
              </tr></tfoot>
            )}
          </table>
        </div>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-muted">
        <span><span className="inline-block w-3 h-3 rounded-sm bg-ok-soft border border-credit/30 align-middle mr-1" />Concluído</span>
        <span><span className="inline-block w-3 h-3 rounded-sm bg-warn-soft border border-warn/30 align-middle mr-1" />Mês de trabalho ({mesTexto(mesTrabalho)})</span>
        <span><span className="inline-block w-3 h-3 rounded-sm bg-debit-soft border border-debit/30 align-middle mr-1" />Mês que já passou, incompleto</span>
        <span>— nada a fazer no mês</span>
      </div>
      {a.equipe.length > 0 && (
        <section className="cartao overflow-hidden">
          <h2 className="px-4 pt-3.5 pb-2 text-[15px] font-semibold">Equipe mês a mês</h2>
          <div className="overflow-x-auto relative">
            <table className="w-full text-[13px]">
              <thead className="bg-surface-2 text-[12px] uppercase tracking-wide text-muted">
                <tr><th className="px-3 py-2.5 font-semibold text-left min-w-[160px]">Pessoa</th>
                  {a.meses.map((m) => <th key={m} className="px-1 py-2.5 font-semibold text-center">{curto(m)}</th>)}
                  <th className="px-2 py-2.5 font-semibold text-center">Ano</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {a.equipe.map((p) => (
                  <tr key={p.pessoa}>
                    <td className="px-3 py-1 font-medium">{p.pessoa}</td>
                    {a.meses.map((m, i) => <CelulaMes key={m} m={m} mesTrabalho={mesTrabalho} c={p.meses[i]} rotulo={p.pessoa + ", " + mesTexto(m)} aoAbrir={aoAbrirMes} />)}
                    <td className="px-2 py-1 text-center font-semibold tabular-nums">{p.pct === null ? "—" : p.pct + "%"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- passagem de bastão
function Bastao({ setorId, mes, setores }) {
  const [svc, versao] = useEmDia();
  const { aviso } = useAvisos();
  const [f, setF] = useState({ de: "", para: "", motivo: "" });
  const [erro, setErro] = useState("");
  const hist = useMemo(() => svc.historicoBastao(), [svc, versao]);   // eslint-disable-line
  const pessoas = useMemo(() => svc.pessoas(setorId), [svc, setorId, versao]);   // eslint-disable-line   só as do setor escolhido
  useEffect(() => { setF({ de: "", para: "", motivo: "" }); setErro(""); }, [setorId]);   // trocou o setor: começa de novo
  const passar = () => {
    try { const r = svc.passarBastao(mes, setorId, f.de, f.para, f.motivo); aviso(r.qtd + " empresa(s) passaram para " + f.para + ".", { desfazer: r.desfazer }); setF({ de: "", para: "", motivo: "" }); setErro(""); }
    catch (e) { setErro(e.message); }
  };
  const nomeSetor = (id) => (setores.find((s) => s.id === id) || { nome: id }).nome;
  return (
    <div className="space-y-4 max-w-[900px]">
      <section className="cartao p-4 sm:p-5 space-y-3">
        <h2 className="text-[16px] font-semibold">Alguém vai faltar?</h2>
        <p className="text-[13px] text-muted">As empresas com pendência de quem sai, em {nomeSetor(setorId)} e {mesTexto(mes)}, passam para quem assume. Quando a pessoa voltar, use Devolver.</p>
        <div className="grid sm:grid-cols-[1fr_1fr_1.4fr_auto] gap-2 items-end">
          <Campo rotulo="Quem sai" id="b-de"><input id="b-de" list="b-pessoas" value={f.de} onChange={(e) => setF(Object.assign({}, f, { de: e.target.value }))} autoComplete="off" /></Campo>
          <Campo rotulo="Quem assume" id="b-para"><input id="b-para" list="b-pessoas" value={f.para} onChange={(e) => setF(Object.assign({}, f, { para: e.target.value }))} autoComplete="off" /></Campo>
          <Campo rotulo="Motivo (opcional)" id="b-mot"><input id="b-mot" value={f.motivo} onChange={(e) => setF(Object.assign({}, f, { motivo: e.target.value }))} placeholder="férias, atestado…" autoComplete="off" /></Campo>
          <button type="button" className="btn-primario h-10" onClick={passar}>Passar</button>
        </div>
        <datalist id="b-pessoas">{pessoas.map((p) => <option key={p} value={p} />)}</datalist>
        {erro && <p className="text-debit text-[13px]" role="alert">{erro}</p>}
      </section>
      <section className="cartao overflow-hidden">
        <h2 className="px-4 pt-3.5 pb-2 text-[15px] font-semibold">Passagens</h2>
        {!hist.length ? <p className="px-4 pb-4 text-[13.5px] text-muted">Nenhuma ainda.</p> : (
          <ul className="divide-y divide-line">
            {hist.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5 text-[13.5px]">
                <span className="flex-1 min-w-[240px]"><strong>{b.de}</strong> → <strong>{b.para}</strong> · {b.empresas.length} empresa(s) · {nomeSetor(b.setor)} · {mesTexto(b.mes)}
                  <span className="block text-[12px] text-muted">{dataBR(b.em)}{b.motivo ? " · " + b.motivo : ""}{b.devolvido ? " · devolvido em " + dataBR(b.devolvido) : ""}</span></span>
                {!b.devolvido && <button type="button" className="btn-contorno btn-sm" onClick={() => { svc.devolverBastao(b.id); aviso("Empresas devolvidas para " + b.de + "."); }}>Devolver para {b.de}</button>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

// ---------------------------------------------------------------- diário
function Diario({ setorId, eu, setores }) {
  const [svc, versao] = useEmDia();
  const { aviso } = useAvisos();
  const [texto, setTexto] = useState("");
  const [quem, setQuem] = useState(eu ? eu.nome : "");
  const [so, setSo] = useState("");
  const [erro, setErro] = useState("");
  // o diário segue o setor escolhido em cima: as pessoas e as anotações são as daquele setor
  const pessoas = useMemo(() => svc.pessoas(setorId), [svc, setorId, versao]);   // eslint-disable-line
  const filtro = so && pessoas.includes(so) ? so : "";
  useEffect(() => { setSo(""); setQuem(eu ? eu.nome : ""); }, [setorId]);   // eslint-disable-line   trocou o setor: volta para todos e para quem está logado
  const grupos = useMemo(() => svc.diario({ pessoa: filtro, setor: setorId }), [svc, filtro, setorId, versao]);   // eslint-disable-line
  const anotar = (ev) => {
    ev.preventDefault();
    try { svc.anotar(quem, setorId, texto); setTexto(""); setErro(""); aviso("Anotado."); } catch (e) { setErro(e.message); }
  };
  const nomeSetor = (id) => (setores.find((s) => s.id === id) || { nome: "" }).nome;
  return (
    <div className="space-y-4 max-w-[900px]">
      <form onSubmit={anotar} className="cartao p-4 space-y-2">
        <label className="rotulo" htmlFor="d-texto">O que fiz hoje / onde parei</label>
        <textarea id="d-texto" rows={2} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ex.: folhas conferidas; parei no FGTS da empresa X." />
        <div className="flex flex-wrap items-center gap-2">
          <input value={quem} onChange={(e) => setQuem(e.target.value)} aria-label="Quem" placeholder="Seu nome" className="h-9 max-w-[200px]" />
          <span className="text-[12.5px] text-muted">em {nomeSetor(setorId)}</span>
          <button type="submit" className="btn-primario btn-sm ml-auto">Anotar</button>
        </div>
        {erro && <p className="text-debit text-[13px]" role="alert">{erro}</p>}
      </form>
      <div className="flex flex-wrap gap-1.5">
        {[""].concat(pessoas).map((p) => (
          <button key={p || "todos"} type="button" onClick={() => { setSo(p); setQuem(p || (eu ? eu.nome : "")); }} className={"rounded-full border px-3 py-1 text-[13px] " + (filtro === p ? "bg-brand-soft border-brand text-brand font-semibold" : "border-line")}>{p || "Todos"}</button>
        ))}
      </div>
      {!grupos.length && <p className="text-[13.5px] text-muted">Nenhuma anotação de {nomeSetor(setorId) || "este setor"} nos últimos 30 dias.</p>}
      {grupos.map((gr) => (
        <section key={gr.data} className="cartao overflow-hidden">
          <h3 className="px-4 pt-3 pb-1.5 text-[13px] font-semibold text-muted">{Inicio.dataPorExtenso ? Inicio.dataPorExtenso(gr.data) : dataBR(gr.data)}</h3>
          <ul className="divide-y divide-line">
            {gr.itens.map((n) => (
              <li key={n.id} className="group flex gap-3 px-4 py-2 text-[13.5px]">
                <strong className="w-[110px] shrink-0 truncate">{n.pessoa}</strong>
                <span className="flex-1 whitespace-pre-line">{n.texto}</span>
                <button type="button" onClick={() => svc.excluirAnotacao(n.id)} className="opacity-0 group-hover:opacity-100 focus:opacity-100 btn-fantasma h-7 w-7 p-0" aria-label="Excluir anotação"><Icone nome="fechar" className="w-4 h-4" /></button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- entregas do Acessórias
/** Traz do Acessórias o que já foi entregue: o que mudou desde ontem, ou a competência inteira (empresa por empresa). */
function BarraAcessorias({ mes }) {
  const { aviso, confirmar } = useAvisos();
  const [ultima, setUltima] = useState(ultimaBusca());
  const [rodando, setRodando] = useState("");
  const [prog, setProg] = useState(null);
  const parar = useMemo(() => ({ pedido: false }), []);
  if (!ENTREGAS_NO_SERVIDOR) return null;
  const quando = ultima.em ? new Date(ultima.em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "";
  const atualizar = async () => {
    setRodando("atualizar");
    try {
      const r = await atualizarDoAcessorias();
      setUltima(ultimaBusca());
      aviso(r.entregas ? numero(r.itens) + " entrega(s) do Acessórias conferidas; " + numero(r.marcados) + " marcada(s) como feitas." : "Nada mudou no Acessórias desde ontem.");
    } catch (e) { aviso("Não consegui buscar no Acessórias: " + e.message); } finally { setRodando(""); }
  };
  const carregarMes = async () => {
    if (!(await confirmar({ titulo: "Carregar " + mesTexto(mes) + " do Acessórias?", botao: "Carregar",
      texto: "Busca as entregas de cada empresa, uma por uma. O Acessórias permite 100 consultas por minuto, então com mil empresas leva uns 15 minutos. Deixe esta tela aberta; dá para parar quando quiser." }))) return;
    parar.pedido = false;
    setRodando("mes");
    try {
      const r = await carregarMesDoAcessorias(mes, setProg, () => parar.pedido);
      setUltima(ultimaBusca());
      aviso((parar.pedido ? "Parado em " + numero(r.feitas) + " de " + numero(r.empresas) + " empresas. " : "Pronto: " + numero(r.empresas) + " empresas. ") +
        numero(r.marcados) + " entrega(s) marcada(s) como feitas" + (r.erros ? "; " + numero(r.erros) + " empresa(s) com erro." : "."));
    } catch (e) { aviso("Parei: " + e.message); } finally { setRodando(""); setProg(null); }
  };
  return (
    <section className="cartao p-3 flex flex-wrap items-center gap-2 text-[13px]">
      <strong>Acessórias</strong>
      <span className="text-muted">{quando ? "Última busca: " + quando + (ultima.tipo === "mes" ? " (mês " + mesTexto(ultima.mes) + ")" : "") : "Ainda não buscado neste navegador."}</span>
      {rodando === "mes" && prog && (
        <span className="flex items-center gap-2 min-w-[240px]">
          <span className="h-2 w-40 rounded-full bg-line overflow-hidden inline-block"><span className="block h-full bg-brand" style={{ width: Math.round(prog.feitas / Math.max(1, prog.total) * 100) + "%" }} /></span>
          <span className="text-muted">{numero(prog.feitas)}/{numero(prog.total)}</span>
        </span>)}
      <span className="flex-1" />
      {rodando === "mes"
        ? <button type="button" className="btn-contorno btn-sm" onClick={() => { parar.pedido = true; }}>Parar</button>
        : <>
          <button type="button" className="btn-primario btn-sm" disabled={!!rodando} onClick={atualizar}>{rodando === "atualizar" ? "Buscando…" : "Atualizar do Acessórias"}</button>
          <button type="button" className="btn-contorno btn-sm" disabled={!!rodando} onClick={carregarMes}>Carregar {mesTexto(mes)} inteiro</button>
        </>}
    </section>
  );
}

// ---------------------------------------------------------------- visão geral (gestor)
/** Todos os setores no mês, a equipe somando os setores e as empresas mais atrasadas. Clicar num setor abre a grade dele. */
function VisaoGeral({ mes, aoAbrirSetor, auto }) {
  const [svc, versao] = useEmDia();
  const { aviso } = useAvisos();
  const v = useMemo(() => svc.visaoGeral(mes), [svc, mes, versao]);   // eslint-disable-line
  const cor = (p) => (p >= 90 ? "bg-credit" : p >= 60 ? "bg-warn" : "bg-debit");
  const seta = (x) => (x === null ? <span className="text-muted">sem comparação</span>
    : x > 0 ? <span className="text-credit font-semibold">▲ {x} pontos</span> : x < 0 ? <span className="text-debit font-semibold">▼ {-x} pontos</span> : <span className="text-muted">igual</span>);
  const baixar = async () => {
    try {
      const XLSX = await carregarXlsx();
      const p = (n) => n / 100;
      const set = [["Setor", "Feitas", "Total", "% feito", "% mês anterior", "Atrasadas", "Vencem em 3 dias úteis"]].concat(v.setores.map((s) => [s.nome, s.feitas, s.total, p(s.pct), s.pctAnterior === null ? "" : p(s.pctAnterior), s.atrasadas, s.vencem3]));
      set.push(["Total", v.feitas, v.total, p(v.pct), "", v.atrasadas, v.vencem3]);
      const eq = [["Pessoa", "Setores", "Empresas", "Feitas", "Total", "Pendentes", "Atrasadas", "% feito"]].concat(v.equipe.map((e) => [e.pessoa, e.setores.join(", "), e.empresas, e.feitas, e.total, e.pendentes, e.atrasadas, p(e.pct)]));
      const at = [["Empresa", "Setor", "Responsável", "Atrasadas", "Obrigações"]].concat(v.maisAtrasadas.map((x) => [x.empresa, x.setor, x.responsavel, x.atrasadas, x.obrigacoes.join(", ")]));
      const wb = XLSX.utils.book_new();
      // colunas em %: Setores D e E; Equipe H
      [[set, "Setores", ["D", "E"]], [eq, "Equipe", ["H"]], [at, "Mais atrasadas", []]].forEach(([dados, nome, cols]) => {
        const ws = XLSX.utils.aoa_to_sheet(dados);
        Object.keys(ws).forEach((k) => { if (k[0] !== "!" && typeof ws[k].v === "number" && cols.includes(k.replace(/\d+$/, "")) && !/^[A-Z]+1$/.test(k)) ws[k].z = "0%"; });
        XLSX.utils.book_append_sheet(wb, ws, nome);
      });
      XLSX.writeFile(wb, "em-dia-visao-geral-" + mes + ".xlsx");
    } catch (e) { aviso("Não consegui gerar o Excel: " + (e.message || e)); }
  };
  if (!v.total) return (<div className="space-y-4"><BarraAcessorias key={auto ? auto.ok : ""} mes={mes} />
    <p className="cartao p-6 text-[13.5px] text-muted">Nenhuma obrigação neste mês. Veja a aba Mês para importar ou cadastrar as obrigações dos setores.</p></div>);
  return (
    <div className="space-y-4">
      <BarraAcessorias key={auto ? auto.ok : ""} mes={mes} />
      <section className="cartao p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <strong className="text-[16px]">{v.pct}% feito no escritório</strong>
          <span className="text-[13px] text-muted">{numero(v.feitas)} de {numero(v.total)} em {mesTexto(mes)}</span>
          {v.atrasadas > 0 && <span className="text-[13px] font-semibold text-debit">{numero(v.atrasadas)} atrasada(s)</span>}
          {v.vencem3 > 0 && <span className="text-[13px] font-semibold text-warn">{numero(v.vencem3)} vence(m) em até 3 dias úteis</span>}
          <button type="button" className="btn-contorno btn-sm ml-auto" onClick={baixar}>Baixar Excel</button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {v.setores.map((s) => (
            <button key={s.id} type="button" onClick={() => aoAbrirSetor(s.id)} title={"Abrir a grade de " + s.nome}
              className="text-left rounded-xl border border-line bg-surface-2 hover:border-brand p-4 space-y-2">
              <div className="flex items-baseline justify-between gap-2"><strong className="text-[14.5px]">{s.nome}</strong><span className="text-[22px] font-bold tabular-nums">{s.pct}%</span></div>
              <div className="h-2 rounded-full bg-line overflow-hidden"><div className={"h-full " + cor(s.pct)} style={{ width: s.pct + "%" }} /></div>
              <div className="flex flex-wrap justify-between gap-2 text-[12.5px]">
                <span className="text-muted">{numero(s.feitas)} de {numero(s.total)} · {numero(s.empresas)} empresas</span>
                <span>{seta(s.variacao)}</span>
              </div>
              {s.atrasadas > 0 && <span className="block text-[12.5px] font-semibold text-debit">{numero(s.atrasadas)} atrasada(s)</span>}
              {s.vencem3 > 0 && <span className="block text-[12.5px] font-semibold text-warn">{numero(s.vencem3)} vence(m) em até 3 dias úteis</span>}
            </button>
          ))}
        </div>
        <p className="text-[12px] text-muted">Comparação com {mesTexto(v.mesAnterior)}. Clique num setor para abrir a grade dele.</p>
      </section>
      <div className="grid gap-4 xl:grid-cols-2">
        <section className="cartao overflow-x-auto">
          <h3 className="px-4 pt-4 pb-2 text-[14.5px] font-semibold">Equipe (todos os setores)</h3>
          <table className="w-full text-[13px]">
            <thead><tr className="text-muted text-left border-b border-line">{["Pessoa", "Setores", "Feitas", "Pendentes", "Atrasadas"].map((t, i) => <th key={t} className={"px-3 py-2 font-medium " + (i > 1 ? "text-right" : "")}>{t}</th>)}</tr></thead>
            <tbody>{v.equipe.map((e) => (
              <tr key={e.pessoa} className="border-b border-line last:border-0">
                <td className={"px-3 py-2 " + (e.pessoa === "(sem responsável)" ? "text-muted italic" : "font-medium")}>{e.pessoa}</td>
                <td className="px-3 py-2 text-muted">{e.setores.join(", ")}</td>
                <td className="px-3 py-2 text-right tabular-nums">{numero(e.feitas)}/{numero(e.total)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{numero(e.pendentes)}</td>
                <td className={"px-3 py-2 text-right tabular-nums " + (e.atrasadas ? "text-debit font-semibold" : "text-muted")}>{numero(e.atrasadas)}</td>
              </tr>))}</tbody>
          </table>
        </section>
        <section className="cartao overflow-x-auto">
          <h3 className="px-4 pt-4 pb-2 text-[14.5px] font-semibold">Mais atrasadas{v.totalAtrasos > v.maisAtrasadas.length ? " (10 de " + numero(v.totalAtrasos) + ")" : ""}</h3>
          {!v.maisAtrasadas.length ? <p className="px-4 pb-4 text-[13px] text-credit">Nenhuma obrigação atrasada neste mês.</p> : (
            <table className="w-full text-[13px]">
              <thead><tr className="text-muted text-left border-b border-line">{["Empresa", "Setor", "Responsável", "Obrigações"].map((t) => <th key={t} className="px-3 py-2 font-medium">{t}</th>)}</tr></thead>
              <tbody>{v.maisAtrasadas.map((x, i) => (
                <tr key={i} className="border-b border-line last:border-0 cursor-pointer hover:bg-surface-2" onClick={() => aoAbrirSetor(x.setorId)}>
                  <td className="px-3 py-2 font-medium">{x.empresa}</td><td className="px-3 py-2 text-muted">{x.setor}</td>
                  <td className="px-3 py-2">{x.responsavel || <span className="text-muted italic">sem responsável</span>}</td>
                  <td className="px-3 py-2 text-debit">{x.obrigacoes.join(", ")}</td>
                </tr>))}</tbody>
            </table>)}
        </section>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- atualização automática do Acessórias
/** Ao abrir o Em Dia e a cada 30 minutos com a tela aberta: se a última atualização tem 6 horas ou mais, busca por trás. */
function useAtualizacaoAutomatica() {
  const [estado, setEstado] = useState(() => ({ fase: "", ...estadoAuto() }));
  useEffect(() => {
    if (!ENTREGAS_NO_SERVIDOR) return undefined;
    let vivo = true;
    const tentar = () => {
      const p = atualizarSeAntigo();
      p.then((r) => { if (r && vivo) setEstado({ fase: "ok", r, ...estadoAuto() }); }).catch((e) => { if (vivo) setEstado((x) => ({ ...x, fase: "erro", erro: e.message })); });
      // só mostra "atualizando" quando de fato saiu para buscar
      Promise.race([p.then((r) => r), new Promise((ok) => setTimeout(() => ok("buscando"), 50))])
        .then((x) => { if (x === "buscando" && vivo) setEstado((y) => ({ ...y, fase: "buscando" })); }).catch(() => {});
    };
    tentar();
    const id = setInterval(tentar, 30 * 60 * 1000);
    return () => { vivo = false; clearInterval(id); };
  }, []);
  return estado;
}

function AvisoAutomatico({ estado }) {
  if (!ENTREGAS_NO_SERVIDOR) return null;
  const hora = (iso) => new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
  let texto, cor = "text-muted";
  if (estado.fase === "buscando") texto = "Acessórias: atualizando sozinho…";
  else if (estado.fase === "erro") { texto = "Acessórias: não consegui atualizar agora (" + estado.erro + "). Tento de novo em 1 hora."; cor = "text-debit"; }
  else if (estado.fase === "ok" && estado.r) texto = "Acessórias: atualizado às " + hora(estado.ok) + (estado.r.marcados ? " · " + numero(estado.r.marcados) + " entrega(s) marcada(s) como feitas" : " · nada novo");
  else if (estado.ok) texto = "Acessórias: atualizado em " + hora(estado.ok) + ". Atualiza sozinho a cada 6 horas.";
  else texto = "Acessórias: ainda não atualizado neste navegador.";
  return (
    <p className={"text-[12.5px] " + cor} aria-live="polite">{texto}
      {estado.lacuna && estado.fase !== "ok" && <span className="text-warn"> Ficou mais de um dia sem atualizar: para não perder nada, use Carregar o mês inteiro na Visão geral.</span>}
    </p>
  );
}

// ---------------------------------------------------------------- minhas entregas (cada pessoa)
/**
 * O que falta para a pessoa logada: as empresas dela vêm do Acessórias (o mesmo e-mail do login, como em
 * "Empresas que vê"); sem resposta do servidor, vale o responsável pelo nome na grade. Pode ver as de outra pessoa da lista.
 */
function MinhasEntregas({ mes, eu }) {
  const [svc, versao] = useEmDia();
  const { aviso } = useAvisos();
  const carteira = useMinhaCarteira();
  const [quem, setQuem] = useState("");
  const pessoas = useMemo(() => svc.pessoas(), [svc, versao]);   // eslint-disable-line
  const outra = quem && (!eu || quem !== eu.nome);
  const r = useMemo(() => svc.minhasEntregas(mes, outra ? { pessoa: { nome: quem } } : { pessoa: eu, carteira }),
    [svc, versao, mes, quem, carteira, eu && eu.nome]);   // eslint-disable-line
  const feito = (i) => {
    svc.definirStatus(i.mes, i.setorId, i.empresaId, i.obrigacao, "feito", eu ? eu.nome : "");
    aviso(i.obrigacao + " de " + i.empresa + " marcada como feita.", { desfazer: () => svc.definirStatus(i.mes, i.setorId, i.empresaId, i.obrigacao, "", "") });
  };
  return (
    <div className="space-y-4">
      <section className="cartao p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <strong className="text-[16px]">{outra ? "Entregas de " + quem : "Minhas entregas"}</strong>
          <span className="text-[13px] text-muted">{numero(r.feitas)} de {numero(r.total)} feitas em {mesTexto(mes)} · {numero(r.empresas)} empresas</span>
          {r.atrasadas > 0 && <span className="text-[13px] font-semibold text-debit">{numero(r.atrasadas)} atrasada(s)</span>}
          <label className="ml-auto flex items-center gap-2 text-[13px]">Ver de
            <select value={quem} onChange={(e) => setQuem(e.target.value)} aria-label="Ver as entregas de">
              <option value="">{eu ? eu.nome + " (eu)" : "mim"}</option>
              {pessoas.filter((p) => !eu || p !== eu.nome).map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>
        </div>
        <div className="h-2 rounded-full bg-line overflow-hidden"><div className={"h-full " + (r.pct >= 90 ? "bg-credit" : r.pct >= 60 ? "bg-warn" : "bg-debit")} style={{ width: r.pct + "%" }} /></div>
        {(r.venceHoje > 0 || r.venceLogo > 0) && (
          <p className="rounded-lg border border-warn/40 bg-warn/10 px-3 py-2 text-[13px] font-semibold" role="status">
            {r.venceHoje > 0 && <span>{numero(r.venceHoje)} vence(m) hoje</span>}
            {r.venceHoje > 0 && r.venceLogo > 0 && " · "}
            {r.venceLogo > 0 && <span>{numero(r.venceLogo)} vence(m) em até 3 dias úteis</span>}
          </p>)}
        <p className="text-[12px] text-muted">{!outra && carteira ? "Empresas em que você é o responsável no Acessórias." : "Empresas em que a pessoa é a responsável na grade."} Entram também as atrasadas do mês anterior.</p>
      </section>
      <section className="cartao overflow-x-auto">
        {!r.itens.length ? <p className="p-5 text-[13.5px] text-credit">{r.total ? "Tudo feito neste mês." : "Nenhuma obrigação neste mês para " + (outra ? quem : "você") + "."}</p> : (
          <table className="w-full text-[13px]">
            <thead><tr className="text-muted text-left border-b border-line">{["Vencimento", "Empresa", "Setor", "Obrigação", ""].map((t, i) => <th key={i} className="px-3 py-2 font-medium">{t}</th>)}</tr></thead>
            <tbody>{r.itens.map((i) => (
              <tr key={i.mes + i.setorId + i.empresaId + i.obrigacao} className="border-b border-line last:border-0">
                <td className={"px-3 py-2 tabular-nums " + (i.atrasada ? "text-debit font-semibold" : i.faixa ? "text-warn font-semibold" : "")}>{i.vencimento ? dataBR(i.vencimento) : "—"}{i.atrasada ? " · atrasada" : i.faixa === "hoje" ? " · vence hoje" : i.faixa === "logo" ? " · em " + diasUteis(svc.hoje(), i.vencimento) + " dia(s) útil(eis)" : ""}{i.mes !== mes ? <span className="block text-[11.5px] text-muted">de {mesTexto(i.mes)}</span> : null}</td>
                <td className="px-3 py-2 font-medium">{i.empresa}</td>
                <td className="px-3 py-2 text-muted">{i.setor}</td>
                <td className="px-3 py-2">{i.obrigacao}</td>
                <td className="px-3 py-2 text-right"><button type="button" className="btn-contorno btn-sm" onClick={() => feito(i)}>Feito</button></td>
              </tr>))}</tbody>
          </table>)}
      </section>
    </div>
  );
}

export default function EmDia() {
  const [svc, versao] = useEmDia();
  const { usuario } = useAuth();
  const { aviso, confirmar } = useAvisos();
  const setores = useMemo(() => svc.setores(), [svc, versao]);   // eslint-disable-line
  const [aba, setAbaE] = useState(memoria.aba);
  const [setorId, setSetorE] = useState(memoria.setor && setores.some((s) => s.id === memoria.setor) ? memoria.setor : setores[0].id);
  const [mes, setMesE] = useState(memoria.mes || svc.mesPadrao());
  const [janela, setJanela] = useState("");
  const setAba = (v) => { memoria.aba = v; setAbaE(v); };
  const setSetor = (v) => { memoria.setor = v; setSetorE(v); };
  const setMes = (v) => { memoria.mes = v; setMesE(v); };
  const setor = setores.find((s) => s.id === setorId) || setores[0];
  const eu = usuario ? { nome: usuario.nome, email: usuario.email } : null;
  const vazio = !svc.empresas().length;
  const auto = useAtualizacaoAutomatica();
  const demo = () => aviso(svc.carregarDemonstracao(Inicio.vencimentosExemplo(svc.hoje()).clientes) ? "Demonstração carregada: responsáveis, situações e anotações fictícias." : "Já há dados: a demonstração só entra quando o Em Dia está vazio.");
  const limpar = async () => {
    if (!(await confirmar({ titulo: "Limpar o Em Dia?", perigo: true, botao: "Limpar",
      texto: "Saem as situações marcadas, os responsáveis, as passagens de bastão e o diário. As empresas e as colunas de cada setor continuam." }))) return;
    aviso("Em Dia limpo.", { desfazer: svc.limpar() });
  };
  return (
    <div className="space-y-4 max-w-[1500px]">
      <div className="flex flex-wrap items-center gap-2">
        {aba === "ano" ? (
          <div className="inline-flex items-center rounded-lg border border-line bg-surface">
            <button type="button" className="btn-fantasma h-9 w-9 p-0" onClick={() => setMes(somarMes(mes, -12))} aria-label="Ano anterior">‹</button>
            <span className="px-2 text-[14px] font-semibold min-w-[80px] text-center">{mes.slice(0, 4)}</span>
            <button type="button" className="btn-fantasma h-9 w-9 p-0" onClick={() => setMes(somarMes(mes, 12))} aria-label="Próximo ano">›</button>
          </div>
        ) : (
          <div className="inline-flex items-center rounded-lg border border-line bg-surface">
            <button type="button" className="btn-fantasma h-9 w-9 p-0" onClick={() => setMes(somarMes(mes, -1))} aria-label="Mês anterior">‹</button>
            <span className="px-2 text-[14px] font-semibold min-w-[130px] text-center">{mesTexto(mes)}</span>
            <button type="button" className="btn-fantasma h-9 w-9 p-0" onClick={() => setMes(somarMes(mes, 1))} aria-label="Próximo mês">›</button>
          </div>
        )}
        {aba !== "geral" && aba !== "minhas" && <Segmentado pequeno rotulo="Setor" valor={setor.id} aoMudar={setSetor} opcoes={setores.map((s) => [s.id, s.nome])} />}
        <div className="flex-1" />
        <Segmentado pequeno rotulo="Ver" valor={aba} aoMudar={setAba} opcoes={[["minhas", "Minhas entregas"], ["geral", "Visão geral"], ["grade", "Mês"], ["ano", "Ano"], ["bastao", "Passagem de bastão"], ["diario", "Diário"]]} />
      </div>
      {aba === "geral" && (vazio ? <p className="text-[13.5px] text-muted">Nenhuma empresa cadastrada ainda. Veja a aba Mês para importar ou carregar a demonstração.</p>
        : <VisaoGeral mes={mes} auto={auto} aoAbrirSetor={(id) => { setSetor(id); setAba("grade"); }} />)}
      {!vazio && <AvisoAutomatico estado={auto} />}
      {aba === "minhas" && (vazio ? <p className="text-[13.5px] text-muted">Nenhuma empresa cadastrada ainda. Veja a aba Mês para importar ou carregar a demonstração.</p>
        : <MinhasEntregas mes={mes} eu={eu} />)}
      {aba === "grade" && (<>
        {vazio ? (
          <div className="cartao p-10 text-center space-y-3">
            <strong className="block text-[15px]">Nenhuma empresa cadastrada</strong>
            <span className="block text-[13.5px] text-muted">As empresas são as mesmas do Departamento Cadastro. Importe o CSV de entregas ou a planilha de controle, ou veja como fica com a demonstração.</span>
            <div className="flex justify-center gap-2"><button type="button" className="btn-primario btn-sm" onClick={() => setJanela("importar")}>Importar</button>{DEMO_LIBERADA && <button type="button" className="btn-contorno btn-sm" onClick={demo}>Carregar demonstração</button>}</div>
          </div>
        ) : <Grade setorId={setor.id} mes={mes} eu={eu} />}
        <div className="flex flex-wrap gap-2 pt-1">
          <button type="button" className="btn-contorno btn-sm" onClick={() => setJanela("importar")}>Importar CSV ou planilha</button>
          <button type="button" className="btn-contorno btn-sm" onClick={() => setJanela("colunas")}>Obrigações de {setor.nome}</button>
          {!vazio && DEMO_LIBERADA && <button type="button" className="btn-fantasma btn-sm" onClick={demo}>Carregar demonstração</button>}
          <button type="button" className="btn-perigo btn-sm" onClick={limpar}>Limpar</button>
        </div>
      </>)}
      {aba === "ano" && (vazio ? <p className="text-[13.5px] text-muted">Nenhuma empresa cadastrada ainda. Veja a aba Mês para importar ou carregar a demonstração.</p>
        : <Anual setorId={setor.id} ano={mes.slice(0, 4)} eu={eu} aoAbrirMes={(m) => { setMes(m); setAba("grade"); }} />)}
      {aba === "bastao" && <Bastao setorId={setor.id} mes={mes} setores={setores} />}
      {aba === "diario" && <Diario setorId={setor.id} eu={eu} setores={setores} />}
      {janela === "colunas" && <JanelaColunas setor={setor} aoFechar={() => setJanela("")} />}
      {janela === "importar" && <JanelaImportar setorAtual={setor.id} mesAtual={mes} aoFechar={() => setJanela("")} />}
    </div>
  );
}
