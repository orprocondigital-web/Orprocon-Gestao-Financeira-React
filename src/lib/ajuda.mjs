/*
 * Ajuda da Central Orprocon: as perguntas e respostas de todos os módulos, num lugar só.
 * A página /ajuda mostra tudo (com busca); o botão "?" do cabeçalho abre a mesma página já no módulo da tela.
 * Para incluir uma pergunta: acrescente em PERGUNTAS com a categoria certa. Testado em tests/ajuda.test.js.
 */

/** Categorias na ordem da tela. area = quem enxerga (vazio = todos; "admin" = só administrador). */
export const CATEGORIAS = [
  { id: "geral", titulo: "Acesso e uso geral", area: "" },
  { id: "cadastro", titulo: "Departamento Cadastro", area: "mod-vencimentos" },
  { id: "ibs", titulo: "Auditor IBS/CBS", area: "mod-ibs-cbs" },
  { id: "icms", titulo: "Apuração de ICMS", area: "mod-icms" },
  { id: "iss", titulo: "ISS Tubarão", area: "mod-iss" },
  { id: "emdia", titulo: "Em Dia", area: "mod-em-dia" },
  { id: "horas", titulo: "Controle de horas", area: "mod-horas" },
  { id: "contabil", titulo: "Contábil", area: ["conciliacao", "contabil-lucros"] },
  { id: "celesp", titulo: "Celesp", area: "integracao" },
  { id: "fan", titulo: "Fam Metal", area: "fan-metal" },
  { id: "admin", titulo: "Administração", area: "admin" }
];

/** Tela (rota) → categoria da ajuda, para o botão "?" abrir no lugar certo. */
const ROTAS = [
  ["/departamento-cadastro", "cadastro"], ["/ibs-cbs", "ibs"], ["/icms", "icms"], ["/iss", "iss"], ["/em-dia", "emdia"],
  ["/horas", "horas"], ["/conciliacao", "contabil"], ["/fechamento", "contabil"], ["/encerramento", "contabil"], ["/lucros", "contabil"],
  ["/reinf", "contabil"], ["/contabil/", "contabil"], ["/integracao", "celesp"], ["/conta/", "celesp"], ["/cadastro/", "celesp"],
  ["/celesp", "celesp"], ["/fan", "fan"], ["/usuarios", "admin"]
];

export function categoriaDaRota(caminho) {
  const c = String(caminho || "");
  const achou = ROTAS.find(([inicio]) => c === inicio || c.startsWith(inicio.endsWith("/") ? inicio : inicio + "/") || c === inicio.replace(/\/$/, ""));
  return achou ? achou[1] : "geral";
}

const P = (id, categoria, pergunta, resposta, palavras, tela) => ({ id, categoria, pergunta, resposta, palavras: palavras || "", tela: tela || "" });

export const PERGUNTAS = [
  // ── Acesso e uso geral
  P("entrar", "geral", "Como entro na Central?", "Com o e-mail e a senha que o administrador criou para você. Se esqueceu a senha, peça ao administrador uma senha nova em Administração › Usuários.", "login senha acesso"),
  P("trocar-senha", "geral", "Como troco a minha senha?", "No menu, embaixo, ao lado do seu nome, use o cadeado (Trocar senha). Use 8 ou mais caracteres, com letras e números.", "senha cadeado alterar"),
  P("nao-vejo-modulo", "geral", "Não vejo um módulo no menu. Por quê?", "O menu mostra só as áreas liberadas para o seu usuário. Peça ao administrador para marcar a área em Administração › Usuários › Editar. Depois de liberar, saia e entre de novo.", "menu area permissao liberar sumiu"),
  P("aparece-some", "geral", "Os dados aparecem e depois somem. O que é?", "Ao entrar, a tela mostra primeiro o que estava guardado neste computador e depois confere com o servidor o que o seu usuário pode ver. Se some, o seu usuário não tem a área ou o filtro de empresas dele não inclui aquelas empresas. Nada é apagado do servidor. Peça ao administrador para conferir as áreas e o quadro \"Empresas que vê\" do seu usuário.", "some sumir vazio nenhuma empresa filtro"),
  P("buscar-tela", "geral", "Como acho uma tela rápido?", "Use Buscar tela no topo do menu ou as teclas Ctrl + K, e digite parte do nome (por exemplo, \"alvar\").", "ctrl k atalho procurar"),
  P("salvo-servidor", "geral", "O que significa \"Salvo no servidor\"?", "Que o que você fez já foi gravado no servidor e aparece para os outros usuários. Se aparecer outro aviso (salvando, conflito), espere alguns segundos; se continuar, use o botão Suporte.", "servidor sincronizar salvo conflito"),
  P("suporte", "geral", "Como peço ajuda ou aviso de um erro?", "Use o botão Suporte, no canto da tela. Ele já manda junto a tela em que você está e a versão do sistema. Descreva o que fez e o que apareceu.", "erro problema bug ajuda suporte"),
  P("tema", "geral", "Dá para usar o tema escuro?", "Sim. Use o botão de sol/lua no canto superior direito.", "escuro claro tema"),

  // ── Departamento Cadastro
  P("cad-empresas-origem", "cadastro", "De onde vêm as empresas do Departamento Cadastro?", "Do Acessórias. A Central atualiza a lista de empresas, os departamentos e os responsáveis pela integração com o Acessórias. Também dá para importar a planilha em Departamento Cadastro › Importar e demonstração.", "acessorias empresas importar lista", "/departamento-cadastro/empresas"),
  P("cad-editar-empresa", "cadastro", "Como incluo o contato (WhatsApp) ou os sócios de uma empresa?", "Em Departamento Cadastro › Empresas, abra a empresa e use Editar empresa. O contato é usado na mensagem de renovação; os sócios são usados em Distribuição de lucros e Encerramento.", "contato whatsapp socio editar", "/departamento-cadastro/empresas"),
  P("cad-alvaras-grade", "cadastro", "Como cadastro ou atualizo um alvará?", "Em Alvarás, cada empresa aparece com os 3 alvarás (municipal, sanitário e bombeiros). Clique no alvará para mudar a situação, a data e a observação. Para renovar com histórico e anexar o PDF, use a visão Lista.", "alvara municipal sanitario bombeiros renovar", "/departamento-cadastro/alvaras"),
  P("cad-ler-pdfs", "cadastro", "Para que serve o botão Ler PDFs?", "Você arrasta os PDFs de alvarás e certidões (um ou vários) e a Central lê a empresa (pelo CNPJ), o tipo, a emissão, o vencimento e o número. Você confere e salva, e o PDF fica anexado. Campos em laranja precisam ser preenchidos; empresa nova: escolha \"+ Cadastrar\" na lista.", "pdf ler alvara arrastar", "/departamento-cadastro/alvaras"),
  P("cad-numero-menu", "cadastro", "O que é o número vermelho ao lado de Certidões, Certificados e Alvarás no menu?", "É a quantidade de documentos vencidos ou que vencem nos próximos 7 dias. Clique para ver quais são.", "numero contador vencido menu"),
  P("cad-certidoes", "cadastro", "Como acompanho as certidões?", "Em Certidões ficam as CNDs de cada empresa com a validade. Os filtros mostram o que pede atenção, o que venceu e o que está em dia.", "certidao cnd negativa validade", "/departamento-cadastro/certidoes"),
  P("cad-certificados", "cadastro", "Como acompanho os certificados digitais?", "Em Certificados digitais ficam os certificados das empresas com a data de vencimento. Os que venceram ou vencem em até 7 dias aparecem primeiro. Se a empresa tiver contato cadastrado, dá para enviar a mensagem de renovação pelo WhatsApp.", "certificado digital a1 a3 vencimento renovar", "/departamento-cadastro/certificados"),
  P("cad-conferencia", "cadastro", "O que é a Conferência do cadastro?", "Mostra o que falta no cadastro para os avisos de vencimento e as mensagens chegarem certo (por exemplo, contato ou dados faltando). A lista se atualiza sozinha conforme você corrige, e dá para baixar em Excel.", "conferencia inconsistencia faltando", "/departamento-cadastro/conferencia"),
  P("cad-excel", "cadastro", "Dá para tirar a lista em Excel?", "Sim. Use Baixar Excel na tela, depois de aplicar os filtros que quiser.", "excel planilha exportar baixar"),

  // ── Auditor IBS/CBS
  P("ibs-o-que", "ibs", "O que o Auditor IBS/CBS confere?", "Item por item de cada nota: se veio o grupo IBS/CBS, se o CST e o cClassTrib batem com o produto (pela tabela de referência da LC 214/2025), se a alíquota e a redução estão certas e se a conta fecha. As diferenças aparecem com o valor correto ao lado.", "auditor confere cst cclasstrib aliquota reducao", "/ibs-cbs"),
  P("ibs-como-usar", "ibs", "Como confiro as notas de uma empresa?", "Em Conferência de XML, arraste os XML de NF-e/NFC-e da empresa (pode ser vários de uma vez). Os arquivos são lidos só no navegador e não ficam guardados. Depois clique em Conferir com a Receita.", "xml conferir arrastar importar", "/ibs-cbs"),
  P("ibs-receita", "ibs", "O que é \"Conferir com a Receita\"?", "Cada nota é recalculada pela calculadora da Receita Federal (serviço público, em piloto) e o resultado aparece na coluna Receita: Confere, Diverge ou Não calculado. Ao abrir o item, aparecem os valores da Receita e a memória de cálculo. O cartão mostra a versão das regras usada (ex.: V0074).", "receita calculadora versao regras", "/ibs-cbs"),
  P("ibs-nao-calculado", "ibs", "Por que um item ficou \"Não calculado\"?", "Falta algum dado que a calculadora exige: data de emissão, município do fato gerador (cMunFG), CST ou cClassTrib, ou o item não tem o grupo IBS/CBS. Notas a partir de 2027 ainda não são conferidas aqui (a Receita passa a exigir as alíquotas nominais).", "nao calculado faltando cmunfg 2027", "/ibs-cbs"),
  P("ibs-fora-ar", "ibs", "Apareceu \"Receita fora do ar\". O que faço?", "A calculadora da Receita é um serviço em piloto e às vezes fica indisponível. A conferência pelas regras da tabela continua funcionando; tente o botão da Receita mais tarde.", "fora do ar indisponivel erro receita", "/ibs-cbs"),
  P("ibs-ncm", "ibs", "O resultado está 100% certo?", "Ele segue as regras oficiais, mas depende dos dados da nota. Se o NCM do produto estiver errado no cadastro do cliente, o enquadramento esperado também sai errado. O Auditor aponta; quem decide é o fiscal.", "certo confiavel ncm erro", "/ibs-cbs"),
  P("ibs-quem-corrige", "ibs", "Quem corrige uma nota com divergência?", "O emissor, no sistema dele (ERP). XML autorizado não se edita. Use o Excel das divergências para mandar ao cliente o que precisa ajustar nas próximas notas.", "corrigir emissor erp divergencia", "/ibs-cbs"),
  P("ibs-volume", "ibs", "Posso conferir muitas notas de uma vez?", "O indicado é empresa por empresa. Até algumas centenas de notas roda bem; milhares de NFC-e demoram mais, porque cada nota é uma consulta à calculadora da Receita.", "muitas notas lote demora volume", "/ibs-cbs"),
  P("ibs-calculadora", "ibs", "Para que serve a aba Calculadora da Receita?", "Para calcular um item avulso: informe data, município (código IBGE; Tubarão = 4218707), UF, CST (3 dígitos), cClassTrib (6 dígitos) e a base. Ela mostra IBS-UF, IBS-Município, CBS, as alíquotas e a memória de cálculo.", "calculadora avulso item cst cclasstrib", "/ibs-cbs"),
  P("ibs-referencia", "ibs", "O que é a Referência de CST / tabela por NCM?", "É a tabela que diz qual CST, cClassTrib e redução cada NCM deve ter (LC 214/2025). Já vem carregada; dá para trocar por uma planilha atualizada no modelo indicado na tela.", "tabela ncm referencia lc 214", "/ibs-cbs"),
  P("ibs-unico", "ibs", "Isso substitui o Único?", "Não. A escrituração continua no Único. O Auditor é uma segunda conferência, já com a versão das regras mais recente da Receita.", "unico substitui", "/ibs-cbs"),

  // ── ICMS
  P("icms-o-que", "icms", "O que a Apuração de ICMS faz?", "Uma prévia da apuração a partir dos XML de NF-e e NFC-e do cliente (SIEG ou S@T) ou do .zip. Os arquivos são lidos só no navegador. A escrituração e a apuração oficial continuam no Único.", "icms previa apuracao xml", "/icms"),
  P("icms-cancelamento", "icms", "E as notas canceladas?", "Inclua os eventos de cancelamento junto com os XML, para as notas canceladas saírem da conta.", "cancelada cancelamento evento", "/icms"),
  P("icms-diferenca", "icms", "Por que a prévia difere do Único?", "Diferenças esperadas: destino das compras (uso e consumo pode vir como revenda), data (aqui é a de emissão), CT-e e benefícios (vão nos ajustes) e notas canceladas sem o evento.", "diferenca unico nao bate", "/icms"),

  // ── ISS
  P("iss-como", "iss", "Como uso o ISS Tubarão?", "No Meu ISS, exporte o XML do Movimento Econômico de cada empresa e traga todos de uma vez (um arquivo por empresa). Importar de novo a mesma empresa no mesmo mês substitui o anterior.", "meu iss movimento economico xml", "/iss"),
  P("iss-o-que", "iss", "O que ele mostra?", "O ISS das notas, o ISS retido e as retenções federais de cada empresa no mês, para conferência.", "retido retencoes federais", "/iss"),

  // ── Em Dia
  P("emdia-o-que", "emdia", "Como funciona o Em Dia?", "Cada obrigação ativa vira uma coluna da grade e cada empresa uma linha. Clique na situação para mudar: Pendente → Feito → N/A. Passado o vencimento, a pendência fica vermelha.", "obrigacao grade pendente feito", "/em-dia"),
  P("emdia-regras", "emdia", "Como digo para quais empresas uma obrigação vale?", "Em Regras: os meses em que vale, os regimes, desde quando e o dia de vencimento. Onde não vale, a célula fica com um traço.", "regras regime vencimento meses", "/em-dia"),
  P("emdia-visao-geral", "emdia", "Como vejo todos os setores de uma vez?", "Na aba Visão geral do Em Dia: o % feito de cada setor no mês (comparando com o mês anterior), a equipe somando todos os setores (feitas, pendentes e atrasadas por pessoa) e as empresas mais atrasadas. Clique num setor ou numa empresa para abrir a grade. Dá para baixar em Excel.", "gestor visao geral todos setores equipe atrasadas", "/em-dia"),
  P("emdia-acessorias", "emdia", "Como trago do Acessórias o que já foi entregue?", "Sozinho: ao abrir o Em Dia, se a última atualização tem 6 horas ou mais, ele busca no Acessórias o que mudou desde ontem em todas as empresas (aparece a linha \"Acessórias: atualizado às…\" no topo). Também dá para clicar em Atualizar do Acessórias, na Visão geral. O Acessórias só informa o que mudou hoje e ontem: se ficar mais de um dia sem ninguém abrir o Em Dia, use Carregar o mês inteiro. Para uma competência inteira, use Carregar o mês inteiro: busca empresa por empresa e leva uns 15 minutos com mil empresas. Entregue vira Feito, dispensada vira N/A; só entram as obrigações do Contábil, Fiscal e Pessoal. O que já está Feito não é desfeito.", "acessorias entregas atualizar automatico sincronizar", "/em-dia"),
  P("emdia-minhas", "emdia", "Onde vejo só o que é meu?", "Na aba Minhas entregas do Em Dia. As empresas vêm do Acessórias, pelo mesmo e-mail do seu login (você é o responsável lá); se o Acessórias não responder, valem as empresas em que seu nome está como responsável na grade. Aparece o que falta no mês e o que ficou atrasado do mês anterior, com as atrasadas primeiro. O que vence em até 3 dias úteis fica em amarelo, ali e no Início. O botão Feito marca na hora. Em Ver de dá para olhar as entregas de outra pessoa.", "minhas entregas meu pendente pendencias responsavel carteira alerta prazo aviso", "/em-dia"),
  P("emdia-bastao", "emdia", "Alguém saiu de férias ou faltou: como outra pessoa assume?", "Na aba Passagem de bastão do Em Dia: escolha o setor, quem sai e quem assume. As empresas com pendência no mês passam para quem assume. Quando a pessoa volta, use Devolver. No Diário fica o que cada um anotou, para saber onde parou.", "ferias falta ausencia substituir assumir cobrir bastao", "/em-dia"),
  P("emdia-importar", "emdia", "Dá para importar o controle que já temos?", "Sim: o CSV de gestão de entregas (Obrigação, Empresa, Status, Departamento, Responsável, Competência) ou a planilha de controle (empresas nas linhas, obrigações nas colunas). O que já está como Feito não é desfeito.", "importar csv planilha entregas", "/em-dia"),

  // ── Controle de horas
  P("horas-o-que", "horas", "Para que serve o Controle de horas?", "Para as folhas de presença dos clientes: gerar a planilha para o cliente preencher, importar de volta, conferir horas extras e fechar o mês.", "folha ponto presenca horas extras", "/horas"),
  P("horas-regras", "horas", "Quais regras de cálculo ele usa?", "Começa com o padrão: tolerância de 10 min, extra a 50% em dia útil e 100% em domingo e feriado, noturno das 22h às 5h com hora reduzida, e os feriados nacionais. Ajuste em Regras de cálculo.", "regras tolerancia noturno feriado", "/horas"),

  // ── Contábil
  P("ctb-conciliacao", "contabil", "Como faço a conciliação bancária?", "Importe o extrato (PDF, OFX, TXT do Sicoob, CSV ou planilha) e a planilha de pagamentos ou recebimentos. Cada movimentação do banco é cruzada com os lançamentos pelo valor, pelo sinal (C/D) e pela data.", "conciliacao extrato ofx", "/conciliacao"),
  P("ctb-fechamento", "contabil", "Como marco uma empresa como fechada no mês?", "Em Fechamento contábil, clique no quadrado do mês (e de novo para reabrir). As empresas vêm do Departamento Cadastro e o responsável é o do setor Contábil.", "fechamento fechar mes", "/fechamento"),
  P("ctb-lucros", "contabil", "Como registro uma distribuição de lucros?", "Em Distribuição de lucros › Registrar distribuição. As empresas e os sócios vêm do cadastro (Departamento Cadastro › Empresas › Editar). Lucros de exercícios anteriores aprovados em ata podem ser informados para abater.", "lucros distribuicao socio irrf", "/lucros"),
  P("ctb-encerramento", "contabil", "O que faz o Encerramento do exercício?", "Calcula CMV e lucro bruto por unidade (estoque inicial + compras − estoque final) e rateia o valor a distribuir entre os sócios na proporção do faturamento.", "encerramento cmv estoque rateio", "/encerramento"),
  P("ctb-faturamentos", "contabil", "Onde ficam Faturamentos e Demonstrativos?", "Na seção Contábil, só para quem tem a área do Contábil. Os dados ficam junto do cadastro das empresas.", "faturamento demonstrativo", "/contabil/faturamentos"),

  // ── Celesp
  P("celesp-integracao", "celesp", "Como funciona a Integração contábil da Celesp?", "Cadastre as contas bancárias e importe a planilha do mês ou os extratos. Cada lançamento vai para a conta certa, sem duplicar, com a classificação sugerida pelo histórico. Depois classifique categoria e unidade em cada conta.", "celesp integracao planilha contas", "/integracao"),

  // ── Fam Metal
  P("fan-conciliacao", "fan", "Como funciona a conciliação da Fam Metal?", "Importe o extrato de cada banco do mês (OFX, planilha ou PDF). Cada movimentação recebe categoria, participante e contas pelas regras da planilha da Fam; os comprovantes ajudam a achar o fornecedor. No fim, gera o TXT para o Único.", "fam metal extrato txt unico", "/fan/conciliacao"),
  P("fan-balancete", "fan", "Para que serve o balancete de fornecedores?", "Você traz o Balancete Consolidado de fornecedores do Único (PDF) do mesmo mês. A Central soma o que foi pago a cada fornecedor nos extratos e compara com o débito dele no balancete.", "balancete fornecedor pdf", "/fan/conciliacao"),
  P("fan-funcionarios", "fan", "Como a lista de funcionários se atualiza?", "Ela serve para reconhecer pagamentos de salário no extrato. Pagamento a alguém fora da lista fica pendente; ao classificar como Folha, o nome entra na lista. Também dá para tirar nomes. Funcionário demitido na lista não atrapalha.", "funcionario folha salario lista", "/fan/conciliacao"),

  // ── Administração
  P("adm-usuario", "admin", "Como crio um usuário?", "Em Administração › Usuários › Novo usuário: nome, e-mail, senha e as áreas que a pessoa pode ver. Deixe Administrador só para quem cuida do sistema.", "novo usuario criar admin", "/usuarios"),
  P("adm-empresas-que-ve", "admin", "O que é o quadro \"Empresas que vê\"?", "Nada marcado: a pessoa vê todas as empresas. Com \"Automática pelo Acessórias\", vê só as empresas em que o e-mail dela é responsável no Acessórias nos setores marcados (o e-mail precisa ser o mesmo do Acessórias). \"Empresas a mais\" são exceções.", "empresas que ve filtro acessorias setores carteira", "/usuarios"),
  P("adm-nenhuma-empresa", "admin", "O usuário não vê nenhuma empresa. Por quê?", "Quase sempre é o filtro \"Automática pelo Acessórias\" com um e-mail que não está no Acessórias (a tela avisa \"nenhuma empresa com esse e-mail\"). Corrija o e-mail ou desmarque a opção para ele ver todas. Depois, ele sai e entra de novo.", "nenhuma empresa vazio usuario filtro", "/usuarios"),
  P("adm-senha-forte", "admin", "Que senha devo criar para um usuário?", "Uma senha forte: 8 ou mais caracteres, com letras e números, sem palavras comuns. Se o navegador avisar que a senha apareceu em vazamento, troque.", "senha forte vazamento", "/usuarios")
];

const normal = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Categorias que o usuário enxerga. pode(area) e ehAdmin vêm do login. */
export function categoriasVisiveis(pode, ehAdmin) {
  return CATEGORIAS.filter((c) => {
    if (!c.area) return true;
    if (c.area === "admin") return !!ehAdmin;
    const areas = Array.isArray(c.area) ? c.area : [c.area];
    return !!ehAdmin || areas.some((a) => pode(a));
  });
}

/** Busca sem acento e sem maiúscula em pergunta, resposta e palavras; todas as palavras do texto precisam aparecer. */
export function buscar(texto, categoria, permitidas) {
  const termos = normal(texto).split(/\s+/).filter(Boolean);
  const ok = new Set((permitidas || CATEGORIAS).map((c) => c.id));
  return PERGUNTAS.filter((p) => ok.has(p.categoria) && (!categoria || p.categoria === categoria)
    && termos.every((t) => normal(p.pergunta + " " + p.resposta + " " + p.palavras).includes(t)));
}

// ---------------------------------------------------------------- assistente (busca inteligente, sem IA paga)
/*
 * "Pergunte do seu jeito": acha a resposta mesmo com outras palavras, plural, erro de digitação ou sinônimo.
 * Tudo no navegador, sem servidor e sem custo. Ranking BM25 (o mesmo princípio dos buscadores):
 * palavra rara vale mais que palavra comum, e acerto na pergunta vale mais que na resposta.
 */
const PARADAS = new Set(("a o e de da do das dos em no na nos nas um uma uns umas para pra pro por com sem que qual quais como " +
  "onde quando quem eu meu minha meus minhas se ja nao sim ou ao aos as os isso esse essa este esta tem ter ser e foi vai " +
  "fazer faco faz posso pode consigo dar da mais muito tudo sobre la aqui ele ela eles elas voce voces seu sua").split(" "));

/** Grupos de palavras que querem dizer a mesma coisa (sem acento, minúsculas). */
const SINONIMOS = [
  ["senha", "login", "entrar", "acesso", "acessar", "logar"],
  ["nota", "notas", "nfe", "nfce", "xml", "cupom", "documento"],
  ["atrasada", "atraso", "atrasado", "vencida", "vencido", "pendente", "pendencia", "falta"],
  ["feito", "feita", "entregue", "entrega", "concluido", "pronto", "baixa"],
  ["excel", "planilha", "xlsx", "exportar", "baixar", "relatorio"],
  ["importar", "subir", "carregar", "enviar", "trazer", "upload"],
  ["empresa", "empresas", "cliente", "clientes", "cnpj"],
  ["usuario", "usuarios", "pessoa", "funcionario", "colaborador", "equipe"],
  ["responsavel", "carteira", "dono", "meu", "minhas"],
  ["acessorias", "sincronizar", "automatico", "integracao"],
  ["erro", "problema", "falha", "travou", "nao funciona", "bug"],
  ["imposto", "tributo", "aliquota"],
  ["vencimento", "prazo", "validade", "vence"],
  ["alvara", "licenca", "cnd", "certidao"],
  ["ferias", "bastao", "substituir", "assumir", "cobrir"]
];
const GRUPO = new Map();
SINONIMOS.forEach((g, i) => g.forEach((p) => GRUPO.set(raiz(p), "~" + i)));

/** Raiz simples da palavra: tira plural e terminações comuns e fica com até 6 letras (empresas → empres). */
function raiz(p) {
  let r = normal(p).replace(/[^a-z0-9]/g, "");
  if (r.length > 4) r = r.replace(/(coes|cao|mente|ando|endo|indo|ados|adas|idos|idas|ado|ada|ido|ida|ar|er|ir|es|s)$/, "");
  return r.slice(0, 6);
}
function palavras(texto) {
  return normal(texto).split(/[^a-z0-9]+/).filter((t) => t && !PARADAS.has(t));
}
function tokens(texto) {
  return palavras(texto).map(raiz).filter((t) => t.length > 1);
}
/** Distância de edição até 1 (troca, falta ou sobra de uma letra): para erro de digitação. */
function quase(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 4) return false;
  let i = 0, j = 0, dif = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++dif > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return dif + (a.length - i) + (b.length - j) <= 1;
}

let indice = null;
function montarIndice() {
  const docs = PERGUNTAS.map((p) => {
    const campos = [[p.pergunta, 3], [p.palavras, 2], [p.resposta, 1]];
    const tf = new Map();
    campos.forEach(([t, peso]) => tokens(t).forEach((k) => {
      [k, GRUPO.get(k)].filter(Boolean).forEach((x) => tf.set(x, (tf.get(x) || 0) + peso));
    }));
    let tam = 0; tf.forEach((v) => { tam += v; });
    return { p, tf, tam };
  });
  const df = new Map();
  docs.forEach((d) => d.tf.forEach((_, k) => df.set(k, (df.get(k) || 0) + 1)));
  const media = docs.reduce((s, d) => s + d.tam, 0) / (docs.length || 1);
  // palavras inteiras (sem raiz) → raiz, para corrigir erro de digitação comparando a palavra toda
  const vocab = new Map();
  PERGUNTAS.forEach((p) => palavras(p.pergunta + " " + p.palavras + " " + p.resposta).forEach((w) => { if (w.length > 3) vocab.set(w, raiz(w)); }));
  return { docs, df, media, vocab, n: docs.length };
}

/**
 * Pergunta livre → respostas da Ajuda em ordem de relevância: [{ ...pergunta, nota }] (nota de 0 a 1, a melhor = 1).
 * Só entram as categorias permitidas; fica de fora o que acertou muito pouco.
 */
export function perguntar(texto, permitidas, limite) {
  if (!indice) indice = montarIndice();
  const { docs, df, media, vocab, n } = indice;
  const ok = new Set((permitidas || CATEGORIAS).map((c) => c.id));
  // cada palavra da pergunta vira: ela mesma, a correção (se estiver escrita errado) e o grupo de sinônimos
  const termos = [];
  palavras(texto).forEach((w) => {
    const t = raiz(w);
    if (t.length < 2) return;
    let k = t;
    if (!df.has(k)) { for (const [v, r] of vocab) if (quase(v, w)) { k = r; break; } }
    termos.push([k, 1]);
    const g = GRUPO.get(k) || GRUPO.get(t);
    if (g) termos.push([g, 0.6]);
  });
  if (!termos.length) return [];
  const k1 = 1.2, b = 0.75;
  const notas = docs.filter((d) => ok.has(d.p.categoria)).map((d) => {
    let s = 0;
    termos.forEach(([t, peso]) => {
      const f = d.tf.get(t);
      if (!f) return;
      const idf = Math.log(1 + (n - df.get(t) + 0.5) / (df.get(t) + 0.5));
      s += peso * idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * d.tam / media));
    });
    return { d, s };
  }).filter((x) => x.s > 0).sort((x, y) => y.s - x.s);
  if (!notas.length) return [];
  const topo = notas[0].s;
  return notas.filter((x) => x.s >= topo * 0.35).slice(0, limite || 6).map((x) => Object.assign({}, x.d.p, { nota: Math.round(x.s / topo * 100) / 100 }));
}
