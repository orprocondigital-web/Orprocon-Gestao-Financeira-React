import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthCore, Inicio as I, Store } from "../lib/legado.js";
import { useAuth } from "../lib/auth.jsx";
import { lerJson, lerLocal } from "../lib/tema.js";
import { nomeDaConta, ROTA_REACT } from "../lib/menu.js";
import { emDia, useEmDia } from "../lib/useEmDia.js";
import { useMinhaCarteira } from "../lib/useMinhaCarteira.js";
import { lucros, useLucros } from "../lib/useLucros.js";
import { useDepCadastro } from "../lib/useDepCadastro.js";
import { nomeDoTipo, textoSituacao } from "../lib/depCadastro.mjs";
import { Selo } from "../componentes/contabil/ui.jsx";
import Icone from "../componentes/Icone.jsx";

const COR_SETOR = { contabil: "border-brand-fill", fiscal: "border-ink-2", pessoal: "border-credit", cadastro: "border-warn", escritorio: "border-info" };
const ICO_SETOR = { contabil: "bg-brand-soft text-brand", fiscal: "bg-surface-2 text-ink-2 border border-line", pessoal: "bg-ok-soft text-credit", cadastro: "bg-warn-soft text-warn", escritorio: "bg-info-soft text-info" };
const TOM = { marca: "text-brand", alerta: "", perigo: "text-debit" };

function mesAtual() { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); }

/** O resumo do dia: lê o que cada módulo gravou, com as mesmas regras deles (js de regras). */
function useResumo(usuario, pode) {
  const [versao, setVersao] = useState(0);
  const [, versaoEmDia] = useEmDia();
  const [, versaoLucros] = useLucros();
  useEffect(() => {
    const f = () => setVersao((n) => n + 1);
    window.addEventListener("storage", f);
    return () => window.removeEventListener("storage", f);
  }, []);
  return useMemo(() => {
    const C = I.CHAVES, competencia = lerLocal("competencia") || mesAtual();
    const fontes = {
      emDia: lerJson(C.emDia), emDiaMes: lerLocal(C.emDiaMes, ""), iss: lerJson(C.iss), issMes: lerLocal(C.issMes, ""),
      horas: lerJson(C.horas), horasMes: lerLocal(C.horasMes, ""), venc: lerJson(C.venc),
      contas: lerJson("system_banks", []).map((b) => ({ id: b.id, nome: nomeDaConta(b), lancamentos: (Store.get("lancamentos:" + competencia + ":" + b.id) || []).length }))
    };
    const ctx = { hoje: I.hojeIso(), agora: new Date(), competencia, pode,
      usuario: usuario ? { id: usuario.usuarioId || usuario.id, nome: usuario.nome, email: usuario.email } : null };
    try {
      const r = I.resumir(fontes, ctx, {});
      // Em Dia novo (grade): o fechamento do mês e as minhas pendências vêm dele
      const ed = emDia.resumo(emDia.mesPadrao(), ctx.usuario);
      if (ed.total) r.vazio = false;
      if (ed.total) r.numeros = r.numeros.map((n) => {
        if (n.id === "fechamento") return Object.assign({}, n, { rotulo: "Em Dia de " + I.rotuloMes(ed.mes).split("/")[0], valor: ed.pct + "%", sub: ed.feitas + " de " + ed.total + " feitas", pct: ed.pct, ir: pode("mod-em-dia") ? { tab: "mod-em-dia" } : null });
        if (n.id === "hoje") return Object.assign({}, n, { rotulo: "Minhas pendências", valor: String(ed.minhas), sub: ed.minhas ? "no Em Dia de " + I.rotuloMes(ed.mes).split("/")[0] : "Nada pendente com você", tom: ed.minhas ? "alerta" : "", ir: pode("mod-em-dia") ? { tab: "mod-em-dia" } : null });
        return n;
      });
      // Contábil: fechamento do mês por empresa e REINF da competência
      if (pode("contabil-lucros")) {
        const fc = emDia.resumoFechamento(emDia.mesPadrao(), ctx.usuario);
        if (fc.total) {
          r.vazio = false;
          const pct = Math.round((fc.feitos / fc.total) * 100);
          r.numeros.push({ id: "fech-contabil", rotulo: "Contábil fechado em " + I.rotuloMes(fc.mes).split("/")[0], valor: pct + "%",
            sub: fc.minhas ? "seus: " + fc.minhasFeitas + " de " + fc.minhas : fc.feitos + " de " + fc.total + " empresas", tom: fc.minhas && fc.minhasFeitas < fc.minhas ? "alerta" : "", ir: { tab: "fechamento" } });
        }
        const rf = lucros.reinf(lucros.mesPadrao());
        if (rf.total) {
          r.vazio = false;
          r.numeros.push({ id: "reinf", rotulo: "REINF de " + I.rotuloMes(rf.comp).split("/")[0], valor: rf.confirmadas + "/" + rf.total,
            sub: rf.pendentes ? rf.pendentes + " a confirmar até " + rf.prazo.slice(8) + "/" + rf.prazo.slice(5, 7) : "Todas confirmadas", tom: rf.pendentes && rf.prazo < ctx.hoje ? "perigo" : rf.pendentes ? "alerta" : "", ir: { tab: "reinf" } });
        }
      }
      return r;
    } catch (e) { console.error("Início:", e); return null; }
  }, [usuario, pode, versao, versaoEmDia, versaoLucros]);   // eslint-disable-line
}

const SELO_SIT = { vencido: "erro", "7": "pendente", "30": "novo", ok: "ok", sem: "neutro" };
const MAX_AVISOS = 6;

/** Certidões, alvarás e certificados que pedem atenção agora; cada linha leva à lista certa. */
function AvisosVencimento({ aoIr }) {
  const [svc, versao] = useDepCadastro();
  const a = useMemo(() => svc.avisos(), [svc, versao]);   // eslint-disable-line
  if (!a.lista.length) return null;
  const dataBR = (d) => (d ? d.slice(8, 10) + "/" + d.slice(5, 7) : "—");   // alvará vencido pode não ter data
  const mostrar = a.lista.slice(0, MAX_AVISOS);
  const resto = a.lista.length - mostrar.length;
  const grupos = ["certificados", "certidoes", "alvaras"].filter((g) => a.lista.some((d) => d.grupo === g));
  const nomeGrupo = { certificados: "Certificados digitais", certidoes: "Certidões", alvaras: "Alvarás" };
  return (
    <section id="vencimentos-para-cuidar" tabIndex={-1} className="cartao overflow-hidden scroll-mt-4 outline-none focus-visible:ring-2 focus-visible:ring-brand-fill" aria-label="Vencimentos para cuidar">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 border-b border-line">
        <span className={"h-8 w-8 rounded-lg inline-flex items-center justify-center " + (a.vencidos ? "bg-debit-soft text-debit" : "bg-warn-soft text-warn")}><Icone nome="venc" className="w-[18px] h-[18px]" /></span>
        <div className="flex-1 min-w-[200px]">
          <h3 className="text-[15px] font-semibold">Vencimentos para cuidar</h3>
          <p className="text-[12.5px] text-muted">{a.vencidos ? a.vencidos + (a.vencidos === 1 ? " vencido" : " vencidos") + " · " : ""}certidões e alvarás em até 7 dias, certificados digitais em até 30 dias</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {grupos.map((g) => <button key={g} type="button" className="btn-contorno btn-sm" onClick={() => aoIr(g)}>{nomeGrupo[g]}</button>)}
        </div>
      </header>
      <ul className="divide-y divide-line">
        {mostrar.map((d) => (
          <li key={d.id}>
            <button type="button" onClick={() => aoIr(d.grupo)} className="w-full text-left px-4 py-2 flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-1 hover:bg-surface-2">
              <span className="w-[130px] shrink-0"><Selo tipo={SELO_SIT[d.situacao.status]}>{textoSituacao(d.situacao)}</Selo></span>
              <span className="flex-1 min-w-0 truncate text-[13.5px] font-medium">{d.empresa}</span>
              <span className="text-[13px] text-ink-2 sm:w-[210px] truncate">{nomeDoTipo(d)}</span>
              <span className="text-[13px] tabular-nums text-muted w-[44px] text-right">{dataBR(d.vencimento)}</span>
            </button>
          </li>
        ))}
      </ul>
      {resto > 0 && <p className="px-4 py-2 text-[12.5px] text-muted border-t border-line">E mais {resto} {resto === 1 ? "documento" : "documentos"}. Abra a lista para ver todos.</p>}
    </section>
  );
}

export default function Inicio() {
  const { usuario, pode } = useAuth();
  const navegar = useNavigate();
  const r0 = useResumo(usuario, pode);
  // "Minhas entregas" do Em Dia: o que falta comigo, com o que vence hoje e nos próximos 3 dias úteis
  const comEmDia = !!usuario && pode("mod-em-dia");
  const carteira = useMinhaCarteira(comEmDia);
  const [, versaoEmDia] = useEmDia();
  const minhas = useMemo(() => (comEmDia ? emDia.minhasEntregas(emDia.mesPadrao(), { pessoa: { nome: usuario.nome, email: usuario.email }, carteira }) : null),
    [comEmDia, carteira, versaoEmDia, usuario]);   // eslint-disable-line
  const r = useMemo(() => {
    if (!r0 || !minhas || !minhas.total) return r0;
    const partes = [minhas.atrasadas && minhas.atrasadas + " atrasada(s)", minhas.venceHoje && minhas.venceHoje + " vence(m) hoje",
      minhas.venceLogo && minhas.venceLogo + " em até 3 dias úteis"].filter(Boolean);
    return Object.assign({}, r0, { numeros: r0.numeros.map((n) => (n.id !== "hoje" ? n : Object.assign({}, n, {
      rotulo: "Minhas entregas", valor: String(minhas.itens.length),
      sub: minhas.itens.length ? (partes.join(" · ") || "pendentes no Em Dia") : "Nada pendente com você",
      tom: minhas.atrasadas ? "perigo" : minhas.venceHoje || minhas.venceLogo ? "alerta" : "", ir: { tab: "mod-em-dia" } }))) });
  }, [r0, minhas]);
  const [msg, setMsg] = useState("");
  const ehTeste = usuario && (usuario.teste || usuario.email === AuthCore.TESTE_EMAIL);
  const C = I.CHAVES;
  const recentes = useMemo(() => lerJson("menu:recentes", []).filter((x) => x && x.para && x.titulo).slice(0, 5), []);
  const algumVazio = [C.iss, C.horas, C.venc].some((k) => !lerLocal(k)) || !lerLocal("emDia:v2");

  const ir = (alvo) => {
    if (!alvo) return;
    if (alvo.acaoApp === "extratos") { navegar("/integracao"); return; }
    if (alvo.tab === "mod-em-dia") { navegar("/em-dia"); return; }
    // "Vence em 7 dias": desce até a lista do que venceu (cada linha leva à aba certa)
    if (alvo.tab === "mod-vencimentos") {
      const lista = document.getElementById("vencimentos-para-cuidar");
      if (lista) { lista.scrollIntoView({ behavior: "smooth", block: "start" }); lista.focus({ preventScroll: true }); return; }
    }
    if (ROTA_REACT[alvo.tab]) { navegar(ROTA_REACT[alvo.tab], { state: { prefs: alvo.prefs || null } }); return; }
    if (alvo.tab === "lucros") { navegar("/lucros"); return; }
    if (alvo.tab === "fechamento") { navegar("/fechamento"); return; }
    if (alvo.tab === "encerramento") { navegar("/encerramento"); return; }
    if (alvo.tab === "reinf") { navegar("/reinf"); return; }
    if (alvo.tab === "fan-conciliacao") { navegar("/fan/conciliacao"); return; }
    const dep = { "dep-empresas": "empresas", "mod-vencimentos": "certidoes", "dep-certidoes": "certidoes", "dep-certificados": "certificados", "dep-alvaras": "alvaras", "dep-buscar": "empresas" }[alvo.tab];
    if (dep) { navegar("/departamento-cadastro/" + dep); return; }
    // Faturamentos e Demonstrativos moram no Contábil (os nomes antigos dep-* continuam levando para lá)
    const ctb = { "ctb-faturamentos": "faturamentos", "dep-faturamentos": "faturamentos", "ctb-demonstrativos": "demonstrativos", "dep-demonstrativos": "demonstrativos" }[alvo.tab];
    if (ctb) { navegar("/contabil/" + ctb); return; }
    navegar(alvo.tab === "master" ? "/integracao" : alvo.tab === "conciliacao" ? "/conciliacao" : "/modulo/" + alvo.tab, { state: { prefs: alvo.prefs || null } });
  };
  const exemplos = () => {
    const feitos = I.carregarExemplos((k) => lerJson(k), (k, v) => localStorage.setItem(k, JSON.stringify(v)),
      { id: usuario.usuarioId || usuario.id, nome: usuario.nome, email: usuario.email }, I.hojeIso(), (a) => a !== "mod-em-dia" && pode(a));   // o Em Dia antigo saiu
    if (pode("mod-em-dia") && emDia.carregarDemonstracao(I.vencimentosExemplo(I.hojeIso()).clientes)) feitos.push("Em Dia");
    window.dispatchEvent(new StorageEvent("storage", { key: "emDia:v2" }));
    setMsg(feitos.length ? "Exemplos carregados em: " + feitos.join(", ") + "." : "Os módulos já tinham dados; nada foi alterado.");
  };
  if (!r) return <p className="text-muted">Não consegui montar o resumo. Abra as ferramentas pelo menu.</p>;
  const setores = I.SETORES_CAPA.map((s) => Object.assign({}, s, { ferramentas: s.ferramentas.filter((f) => [].concat(f.area).some((x) => pode(x))) })).filter((s) => s.ferramentas.length);
  const qtd = setores.reduce((n, s) => n + s.ferramentas.length, 0);

  return (
    <div className="max-w-[1180px] flex flex-col gap-[22px]">
      <header className="relative overflow-hidden rounded-2xl bg-grafite text-on-grafite dark:border dark:border-line px-7 py-6 flex flex-col md:flex-row md:items-stretch justify-between gap-5">
        <div className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full" style={{ background: "radial-gradient(circle, rgb(225 154 42 / .28), transparent 70%)" }} />
        <div className="relative flex flex-col gap-1.5 max-w-[640px]">
          <span className="text-[13px] font-semibold text-brand-fill">{r.data}</span>
          <h2 className="text-[26px] font-semibold tracking-tight text-[#F7F1E6]">{r.saudacao}{r.nome ? ", " + r.nome : ""}</h2>
          <p className="text-[14.5px] leading-relaxed text-[#F4EFE6]/80">As ferramentas da Orprocon num lugar só: contábil, fiscal, departamento pessoal, cadastro e escritório. Escolha abaixo por onde começar.</p>
        </div>
        <div className="relative flex items-center gap-3 md:pl-6 md:border-l border-t md:border-t-0 border-white/15 pt-4 md:pt-0">
          <strong className="text-[44px] leading-none font-semibold text-brand-fill">{qtd}</strong>
          <span className="text-[13px] leading-snug text-[#F4EFE6]/80">ferramentas<br />disponíveis para você</span>
        </div>
      </header>

      {recentes.length > 0 && (
        <section className="flex flex-wrap items-center gap-2" aria-label="Continuar de onde parou">
          <span className="text-[13px] font-semibold text-muted mr-1">Continuar de onde parou</span>
          {recentes.map((x) => (
            <button key={x.para} type="button" onClick={() => navegar(x.para)} title={x.sub ? x.sub + " › " + x.titulo : x.titulo}
              className="cartao inline-flex items-center gap-2 rounded-full pl-3 pr-2.5 h-9 text-[13.5px] hover:border-brand-fill transition-colors">
              <span className="max-w-[220px] truncate"><strong className="font-medium">{x.titulo}</strong>{x.sub ? <span className="text-muted"> · {x.sub}</span> : null}</span>
              <Icone nome="direita" className="w-4 h-4 text-muted" />
            </button>
          ))}
          <span className="hidden md:inline text-[12.5px] text-muted ml-auto">Dica: <kbd className="border border-line rounded px-1.5 py-px text-[11px]">Ctrl K</kbd> abre qualquer tela pelo nome</span>
        </section>
      )}

      {!r.vazio && (
        <div className={"grid grid-cols-2 gap-2.5 " + (r.numeros.length > 4 ? "md:grid-cols-3 2xl:grid-cols-6" : "xl:grid-cols-4")}>
          {r.numeros.map((x) => (
            <button key={x.id} type="button" disabled={!x.ir} onClick={() => ir(x.ir)}
              className="cartao text-left px-3.5 py-2.5 flex flex-col gap-1 min-w-0 enabled:hover:border-brand-fill disabled:cursor-default transition-colors">
              <span className="text-[12px] text-muted">{x.rotulo}</span>
              <span className="flex items-baseline gap-2 min-w-0">
                <strong className={"text-xl font-semibold tabular-nums " + (TOM[x.tom] || "")}>{x.valor}</strong>
                <span className={"text-[12px] truncate " + (x.tom === "alerta" ? "text-warn font-semibold" : x.tom === "perigo" ? "text-debit font-semibold" : "text-muted")}>{x.sub}</span>
              </span>
            </button>
          ))}
        </div>
      )}

      {pode("mod-vencimentos") && <AvisosVencimento aoIr={(g) => navegar("/departamento-cadastro/" + g)} />}

      {ehTeste && algumVazio && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-dashed border-line-strong bg-brand-soft px-4 py-3.5">
          <div className="text-[13.5px]"><strong>Vai apresentar o sistema?</strong>
            <span className="block text-[12.5px] text-ink-2">Carrega clientes, empresas e documentos fictícios nos módulos que ainda estão vazios, para tudo aparecer preenchido.</span></div>
          <button type="button" className="btn-contorno btn-sm" onClick={exemplos}>Carregar dados de exemplo</button>
        </div>
      )}
      {msg && <p className="text-[13px] text-credit" role="status">{msg}</p>}

      {setores.map((s) => (
        <section key={s.id} className="flex flex-col gap-3">
          <div className={"flex flex-wrap items-baseline gap-3 pl-3 border-l-[3px] " + COR_SETOR[s.id]}>
            <h3 className="text-[17px] font-semibold">{s.nome}</h3><p className="text-[13px] text-muted">{s.texto}</p>
          </div>
          <div className="grid gap-3 grid-cols-[repeat(auto-fill,minmax(300px,1fr))]">
            {s.ferramentas.map((f) => (
              <article key={f.tab} className="cartao p-[18px] flex flex-col gap-3 transition-[border-color,box-shadow,transform] hover:border-brand-fill/60 hover:-translate-y-px">
                <div className="flex gap-3 items-start">
                  <span className={"h-10 w-10 shrink-0 rounded-[11px] inline-flex items-center justify-center " + ICO_SETOR[s.id]}><Icone nome={f.icone} className="w-5 h-5" /></span>
                  <div><h4 className="text-[15px] font-semibold">{f.nome}</h4><p className="text-[13px] leading-snug text-ink-2">{f.resumo}</p></div>
                </div>
                <ul className="flex-1 flex flex-col gap-1.5">
                  {f.itens.map((t) => <li key={t} className="flex gap-2 text-[13px] leading-snug text-ink-2"><Icone nome="ok" className="w-4 h-4 mt-px text-brand-fill" />{t}</li>)}
                </ul>
                <button type="button" className="btn-contorno btn-sm self-start" onClick={() => ir({ tab: f.tab })}>Abrir {f.nome}</button>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
