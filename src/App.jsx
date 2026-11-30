import { HashRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./lib/auth.jsx";
import Layout from "./componentes/Layout.jsx";
import Login from "./paginas/Login.jsx";
import Inicio from "./paginas/Inicio.jsx";
import ModuloAntigo from "./paginas/ModuloAntigo.jsx";
import Usuarios from "./paginas/Usuarios.jsx";
import Integracao from "./paginas/Integracao.jsx";
import Conta from "./paginas/Conta.jsx";
import Cadastro from "./paginas/Cadastro.jsx";
import Conciliacao, { ConciliacaoCelesp } from "./paginas/Conciliacao.jsx";
import FanMetal from "./paginas/FanMetal.jsx";
import DepCadastro from "./paginas/DepCadastro.jsx";
import EmDia from "./paginas/EmDia.jsx";
import Lucros from "./paginas/Lucros.jsx";
import Fechamento from "./paginas/Fechamento.jsx";
import Encerramento from "./paginas/Encerramento.jsx";
import Iss from "./paginas/Iss.jsx";
import Icms from "./paginas/Icms.jsx";
import Horas from "./paginas/Horas.jsx";
import IbsCbs from "./paginas/IbsCbs.jsx";
import Ajuda from "./paginas/Ajuda.jsx";
import { AvisosProvider } from "./componentes/Avisos.jsx";
import AvisoAtualizacao from "./componentes/AvisoAtualizacao.jsx";
import AvisoSincronizacao from "./componentes/AvisoSincronizacao.jsx";

function Protegida({ children }) {
  const { carregando, usuario } = useAuth();
  const local = useLocation();
  if (carregando) return <p className="p-8 text-muted" role="status">Carregando seus dados…</p>;
  if (!usuario) return <Navigate to="/login" replace state={{ de: local.pathname }} />;
  return children;
}
function SoAdmin({ children }) {
  const { usuario } = useAuth();
  return usuario && usuario.perfil === "admin" ? children : <Navigate to="/" replace />;
}

/** Só quem tem a área (ex.: integracao) entra; os outros voltam ao Início. */
function SoArea({ area, children }) {
  const { pode } = useAuth();
  const areas = Array.isArray(area) ? area : [area];   // qualquer uma das áreas libera
  return areas.some((a) => pode(a)) ? children : <Navigate to="/" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <AvisosProvider>
      {/* HashRouter: funciona no GitHub Pages sem configuração de servidor (endereços com #/) */}
      <HashRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<Protegida><Layout /></Protegida>}>
            <Route index element={<Inicio />} />
            <Route path="modulo/:id" element={<ModuloAntigo />} />
            <Route path="integracao" element={<SoArea area="integracao"><Integracao /></SoArea>} />
            <Route path="conciliacao" element={<SoArea area="conciliacao"><Conciliacao /></SoArea>} />
            <Route path="celesp/conciliacao" element={<SoArea area="integracao"><ConciliacaoCelesp /></SoArea>} />
            <Route path="fan/conciliacao" element={<SoArea area="fan-metal"><FanMetal /></SoArea>} />
            <Route path="conta/:id" element={<SoArea area="integracao"><Conta /></SoArea>} />
            <Route path="cadastro/:id" element={<SoArea area="integracao"><Cadastro /></SoArea>} />
            <Route path="departamento-cadastro/:secao" element={<SoArea area="mod-vencimentos"><DepCadastro /></SoArea>} />
            {/* Faturamentos e Demonstrativos: só do Contábil (os dados ficam junto do Departamento Cadastro) */}
            <Route path="contabil/faturamentos" element={<SoArea area="contabil-lucros"><DepCadastro secao="faturamentos" /></SoArea>} />
            <Route path="contabil/demonstrativos" element={<SoArea area="contabil-lucros"><DepCadastro secao="demonstrativos" /></SoArea>} />
            <Route path="em-dia" element={<SoArea area="mod-em-dia"><EmDia /></SoArea>} />
            <Route path="lucros" element={<SoArea area="contabil-lucros"><Lucros secao="distribuicoes" /></SoArea>} />
            <Route path="reinf" element={<SoArea area="contabil-lucros"><Lucros secao="reinf" /></SoArea>} />
            <Route path="fechamento" element={<SoArea area="contabil-lucros"><Fechamento /></SoArea>} />
            <Route path="encerramento" element={<SoArea area="contabil-lucros"><Encerramento /></SoArea>} />
            <Route path="iss" element={<SoArea area="mod-iss"><Iss /></SoArea>} />
            <Route path="icms" element={<SoArea area="mod-icms"><Icms /></SoArea>} />
            <Route path="horas" element={<SoArea area="mod-horas"><Horas /></SoArea>} />
            <Route path="ibs-cbs" element={<SoArea area="mod-ibs-cbs"><IbsCbs /></SoArea>} />
            {/* o antigo Painel de vencimentos virou Certidões e Alvarás */}
            <Route path="modulo/mod-vencimentos" element={<Navigate to="/departamento-cadastro/certidoes" replace />} />
            <Route path="ajuda" element={<Ajuda />} />
            <Route path="usuarios" element={<SoAdmin><Usuarios /></SoAdmin>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </HashRouter>
      <AvisoAtualizacao />
      <AvisoSincronizacao />
      </AvisosProvider>
    </AuthProvider>
  );
}
