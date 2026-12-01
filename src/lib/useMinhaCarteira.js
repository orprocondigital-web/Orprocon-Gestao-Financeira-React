/*
 * Carteira de quem está logado, vinda do Acessórias (mesmo e-mail do login): { contabil|fiscal|dp: Set(CNPJ) }.
 * null enquanto não chega, sem servidor ou sem empresas — aí o Em Dia usa o responsável pelo nome na grade.
 * Pedida uma vez por sessão e guardada aqui (Em Dia e Início usam a mesma).
 */
import { useEffect, useState } from "react";
import { minhaCarteiraAcessorias } from "./acessoriasServidor.js";
import { ENTREGAS_NO_SERVIDOR } from "./entregasServidor.js";
import { setorDoDepartamento } from "./emDia.mjs";

let guardada = null, pedido = null;

function montar(lista) {
  if (!Array.isArray(lista) || !lista.length) return null;
  const c = { contabil: new Set(), fiscal: new Set(), dp: new Set() };
  lista.forEach((x) => {
    const cnpj = String((x && x.cnpj) || x || "").replace(/\D/g, "");
    if (!cnpj) return;
    const deps = x && Array.isArray(x.departamentos) ? x.departamentos.map(setorDoDepartamento).filter(Boolean) : [];
    (deps.length ? deps : Object.keys(c)).forEach((d) => c[d] && c[d].add(cnpj));
  });
  return c;
}

export function useMinhaCarteira(ligado = true) {
  const [c, setC] = useState(guardada);
  useEffect(() => {
    if (!ligado || !ENTREGAS_NO_SERVIDOR || guardada) return undefined;
    let vivo = true;
    pedido = pedido || minhaCarteiraAcessorias().then((l) => { guardada = montar(l); return guardada; }).catch(() => { pedido = null; return null; });
    pedido.then((x) => { if (vivo && x) setC(x); });
    return () => { vivo = false; };
  }, [ligado]);
  return c;
}
