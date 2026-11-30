/*
 * Ajuda: todas as perguntas da Central num lugar só, com busca e categorias.
 * O botão "?" do cabeçalho abre aqui já no módulo da tela (#/ajuda?m=ibs). Conteúdo em src/lib/ajuda.mjs.
 */
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../lib/auth.jsx";
import { buscar, categoriasVisiveis } from "../lib/ajuda.mjs";

export default function Ajuda() {
  const { pode, usuario } = useAuth();
  const [params, setParams] = useSearchParams();
  const visiveis = useMemo(() => categoriasVisiveis(pode, usuario && usuario.perfil === "admin"), [pode, usuario]);
  const pedida = params.get("m") || "";
  const categoria = visiveis.some((c) => c.id === pedida) ? pedida : "";
  const [texto, setTexto] = useState("");
  const [aberta, setAberta] = useState(params.get("p") || "");
  const lista = useMemo(() => buscar(texto, texto ? "" : categoria, visiveis), [texto, categoria, visiveis]);
  const escolher = (id) => { const p = new URLSearchParams(params); if (id) p.set("m", id); else p.delete("m"); p.delete("p"); setParams(p, { replace: true }); };
  const titulo = (id) => (visiveis.find((c) => c.id === id) || {}).titulo || "";

  return (
    <div className="max-w-[920px] space-y-5">
      <section className="cartao p-5 space-y-3">
        <div>
          <h2 className="text-[18px] font-semibold">Em que posso ajudar?</h2>
          <p className="text-[13px] text-muted">Perguntas sobre os módulos que você usa. Digite uma palavra ou escolha o módulo.</p>
        </div>
        <input type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ex.: alvará, senha, não calculado, empresas que vê…"
          aria-label="Buscar na ajuda" className="w-full" autoFocus />
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Módulos">
          <button type="button" role="tab" aria-selected={!categoria} onClick={() => escolher("")}
            className={"btn-sm " + (!categoria ? "btn-primario" : "btn-contorno")}>Todos</button>
          {visiveis.map((c) => (
            <button key={c.id} type="button" role="tab" aria-selected={categoria === c.id} onClick={() => escolher(c.id)}
              className={"btn-sm " + (categoria === c.id ? "btn-primario" : "btn-contorno")}>{c.titulo}</button>
          ))}
        </div>
        {texto && categoria && <p className="text-[12.5px] text-muted">Buscando em todos os módulos.</p>}
      </section>

      <section className="cartao divide-y divide-line" aria-live="polite">
        {lista.length === 0 && <p className="p-5 text-[13.5px] text-muted">Nada encontrado. Tente outra palavra ou fale com o suporte (botão Suporte, no canto da tela).</p>}
        {lista.map((p) => {
          const abre = aberta === p.id;
          return (
            <div key={p.id} id={"ajuda-" + p.id}>
              <button type="button" className="w-full text-left px-5 py-3.5 flex items-start gap-3 hover:bg-surface-2" aria-expanded={abre}
                onClick={() => setAberta(abre ? "" : p.id)}>
                <span className="flex-1">
                  <span className="block font-medium text-[14.5px]">{p.pergunta}</span>
                  {(!categoria || texto) && <span className="block text-[12px] text-muted">{titulo(p.categoria)}</span>}
                </span>
                <span aria-hidden="true" className="text-muted text-[18px] leading-none">{abre ? "−" : "+"}</span>
              </button>
              {abre && (
                <div className="px-5 pb-4 text-[14px] text-ink-2 space-y-2">
                  <p>{p.resposta}</p>
                  {p.tela && <Link to={p.tela} className="inline-block text-[13px] font-semibold text-brand hover:underline">Ir para a tela →</Link>}
                </div>
              )}
            </div>
          );
        })}
      </section>
      <p className="text-[12.5px] text-muted">Não achou? Use o botão <strong>Suporte</strong>, no canto da tela: ele já envia a tela em que você está.</p>
    </div>
  );
}
