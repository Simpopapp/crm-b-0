import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  AlertTriangle,
  Check,
  Download,
  FileSpreadsheet,
  FileUp,
  History,
  Lock,
  Minus,
  MoonStar,
  RefreshCcw,
  ShieldCheck,
  Sun,
  Trash2,
  Undo2,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import {
  Badge,
  BarraProgresso,
  EmptyState,
  EntityAvatar,
  Field,
  PageHeader,
  SectionTitle,
  inputClasse,
} from "@/components/crm/ui-bits";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { analisarCsv } from "@/lib/crm/csv";
import { dataHora, diferencaEmDias, percentual } from "@/lib/crm/format";
import { formatarTelefone } from "@/lib/crm/hygiene";
import { empresaPorId, usuarioAtual } from "@/lib/crm/selectors";
import {
  alternarModoReuniao,
  anonimizarPessoa,
  atualizarConsentimento,
  desfazerImportacao,
  exportarCsv,
  exportarJson,
  importarLinhas,
  limparWorkspace,
  podeFazer,
  registrarOptOut,
  restaurar,
  restaurarWorkspaceDemo,
  trocarTema,
  trocarUsuario,
  useCrm,
} from "@/lib/crm/store";
import type { Acao, Canal, ItemLixeira, Papel, Pessoa, Usuario } from "@/lib/crm/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/configuracoes")({
  head: () => ({
    meta: [
      { title: "Configurações · Receita CRM" },
      {
        name: "description",
        content:
          "Perfil, papéis, LGPD, importação de CSV e gestão dos dados do workspace comercial.",
      },
      { property: "og:title", content: "Configurações · Receita CRM" },
      {
        property: "og:description",
        content:
          "Ajuste aparência, simule papéis, controle consentimentos LGPD e importe ou exporte dados.",
      },
    ],
  }),
  component: ConfiguracoesPage,
});

const ROTULO_PAPEL: Record<Papel, string> = {
  admin: "Admin",
  membro: "Membro",
  visualizador: "Visualizador",
};

const ACOES: { acao: Acao; rotulo: string }[] = [
  { acao: "ver", rotulo: "Ver registros" },
  { acao: "editar", rotulo: "Criar e editar" },
  { acao: "excluir", rotulo: "Excluir e restaurar" },
  { acao: "exportar", rotulo: "Exportar dados" },
  { acao: "gerir_usuarios", rotulo: "Gerir usuários" },
  { acao: "lgpd", rotulo: "LGPD e consentimento" },
];

const PERFIS: Usuario[] = (["admin", "membro", "visualizador"] as const).map((papel) => ({
  id: `perfil-${papel}`,
  nome: ROTULO_PAPEL[papel],
  email: `${papel}@empresa.com.br`,
  papel,
}));

const ABAS = [
  { valor: "perfil", rotulo: "Perfil & aparência" },
  { valor: "papeis", rotulo: "Papéis" },
  { valor: "lgpd", rotulo: "LGPD" },
  { valor: "importacao", rotulo: "Importação CSV" },
  { valor: "dados", rotulo: "Dados" },
] as const;

const CANAIS: { canal: Canal; rotulo: string }[] = [
  { canal: "whatsapp", rotulo: "WhatsApp" },
  { canal: "email", rotulo: "E-mail" },
  { canal: "telefone", rotulo: "Telefone" },
];

const CSV_EXEMPLO = [
  "nome,telefone,email,empresa,cargo",
  "Marina Prado,11 98888-1122,marina@orionconstrutora.com.br,Orion Construtora,Diretora de operações",
  "Caio Ferreira,21 97777-3344,caio@nortesolar.com.br,Norte Solar,Head comercial",
  "Beatriz Lopes,31 96666-7788,beatriz@clinicaviva.com.br,Clínica Viva,Gestora administrativa",
].join("\n");

function baixarArquivo(nome: string, conteudo: string, tipo: string): void {
  const blob = new Blob([conteudo], { type: tipo });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function carimboDoDia(): string {
  return new Date().toISOString().slice(0, 10);
}

const botaoSecundario =
  "inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-[11.5px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50";

const botaoPerigo =
  "inline-flex h-7 items-center gap-1 rounded-md border border-danger/40 bg-danger/10 px-2 text-[11.5px] font-medium text-danger transition-colors hover:bg-danger/20 disabled:cursor-not-allowed disabled:opacity-50";

const botaoPrimario =
  "inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-[12.5px] font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";

function ConfiguracoesPage() {
  const estado = useCrm();
  const usuario = usuarioAtual(estado);
  const podeLgpd = podeFazer(usuario, "lgpd");
  const podeEditar = podeFazer(usuario, "editar");
  const podeExportar = podeFazer(usuario, "exportar");
  const agora = new Date().toISOString();

  const [aba, setAba] = useState("perfil");
  const [csvTexto, setCsvTexto] = useState("");
  const [nomeArquivo, setNomeArquivo] = useState<string | null>(null);
  const [buscaLgpd, setBuscaLgpd] = useState("");
  const [ultimaImportacao, setUltimaImportacao] = useState<{
    quantidade: number;
    invalidas: number;
  } | null>(null);

  const previa = useMemo(() => analisarCsv(csvTexto), [csvTexto]);

  // Deep link do tipo /configuracoes#importacao abre a aba correspondente.
  useEffect(() => {
    const alvo = window.location.hash.replace("#", "");
    if (ABAS.some((item) => item.valor === alvo)) setAba(alvo);
  }, []);

  const pessoas = estado.pessoas.filter((pessoa) => !pessoa.excluidoEm);
  const termo = buscaLgpd.trim().toLowerCase();
  const pessoasFiltradas = termo
    ? pessoas.filter((pessoa) =>
        `${pessoa.nome} ${pessoa.email ?? ""} ${pessoa.telefone ?? ""}`
          .toLowerCase()
          .includes(termo),
      )
    : pessoas;

  const admin = estado.usuarios.find((u) => u.papel === "admin");
  const importacoes = [...estado.importacoes].sort((a, b) => b.em.localeCompare(a.em));
  const tema = estado.preferencias.tema;

  // ---------------------------------------------------------------------------
  // Handlers (só rodam no cliente)
  // ---------------------------------------------------------------------------

  function escolherArquivo(evento: ChangeEvent<HTMLInputElement>): void {
    const arquivo = evento.target.files?.[0];
    if (!arquivo) return;
    const leitor = new FileReader();
    leitor.onload = () => {
      setCsvTexto(typeof leitor.result === "string" ? leitor.result : "");
      setNomeArquivo(arquivo.name);
    };
    leitor.onerror = () => toast.error("Não foi possível ler o arquivo.");
    leitor.readAsText(arquivo, "utf-8");
    evento.target.value = "";
  }

  function importar(): void {
    if (previa.linhas.length === 0) {
      toast.error("Nenhuma linha válida para importar.");
      return;
    }
    const resultado = importarLinhas(previa.linhas);
    if (!resultado.ok) {
      toast.error(resultado.erro ?? "Não foi possível importar o CSV.");
      return;
    }
    const quantidade = resultado.quantidade ?? 0;
    const invalidas = resultado.invalidas ?? 0;
    setUltimaImportacao({ quantidade, invalidas });
    toast.success(
      `${quantidade} contatos importados${invalidas > 0 ? ` · ${invalidas} ignorados` : ""}`,
    );
    setCsvTexto("");
    setNomeArquivo(null);
  }

  function desfazer(id: string): void {
    if (!window.confirm("Desfazer esta importação? Os contatos criados por ela serão removidos.")) {
      return;
    }
    const resultado = desfazerImportacao(id);
    if (resultado.ok) toast.success("Importação desfeita");
    else toast.error(resultado.erro);
  }

  function alternarConsentimento(pessoaId: string, canal: Canal, valor: boolean): void {
    const resultado = atualizarConsentimento(pessoaId, canal, valor);
    if (resultado.ok) toast.success(`Consentimento de ${canal} ${valor ? "ativado" : "revogado"}`);
    else toast.error(resultado.erro);
  }

  function optOut(pessoa: Pessoa): void {
    if (!window.confirm(`Registrar opt-out de ${pessoa.nome} em todos os canais?`)) return;
    const resultado = registrarOptOut(pessoa.id);
    if (resultado.ok) toast.success(`Opt-out registrado para ${pessoa.nome}`);
    else toast.error(resultado.erro);
  }

  function anonimizar(pessoa: Pessoa): void {
    if (
      !window.confirm(
        `Anonimizar ${pessoa.nome}? Nome, contato e consentimentos são substituídos e não podem ser recuperados.`,
      )
    ) {
      return;
    }
    const resultado = anonimizarPessoa(pessoa.id);
    if (resultado.ok) toast.success(`Titular anonimizado (${pessoa.id})`);
    else toast.error(resultado.erro);
  }

  function exportarTitular(pessoa: Pessoa): void {
    const empresa = empresaPorId(estado, pessoa.empresaId);
    const negocios = estado.negocios.filter((negocio) => negocio.pessoaId === pessoa.id);
    const conversas = estado.conversas.filter((conversa) => conversa.pessoaId === pessoa.id);
    const conversaIds = new Set(conversas.map((conversa) => conversa.id));
    const mensagens = estado.mensagens.filter((mensagem) => conversaIds.has(mensagem.conversaId));
    const atividades = estado.atividades.filter(
      (atividade) => atividade.entidade === "pessoa" && atividade.entidadeId === pessoa.id,
    );
    const pacote = {
      geradoEm: new Date().toISOString(),
      baseLegal: "LGPD art. 18, II — acesso aos dados do titular",
      titular: pessoa,
      empresa: empresa ?? null,
      negocios,
      conversas,
      mensagens,
      atividades,
    };
    baixarArquivo(
      `titular-${pessoa.id}.json`,
      JSON.stringify(pacote, null, 2),
      "application/json;charset=utf-8",
    );
    toast.success(`Portabilidade de ${pessoa.nome} gerada em JSON`);
  }

  function exportarWorkspace(formato: "json" | "csv"): void {
    if (formato === "json") {
      baixarArquivo(
        `receita-crm-${carimboDoDia()}.json`,
        exportarJson(),
        "application/json;charset=utf-8",
      );
      toast.success("Backup JSON gerado");
      return;
    }
    baixarArquivo(
      `receita-crm-contatos-${carimboDoDia()}.csv`,
      `\ufeff${exportarCsv()}`,
      "text/csv;charset=utf-8",
    );
    toast.success("CSV de contatos gerado");
  }

  function restaurarDemo(): void {
    if (
      !window.confirm(
        "Restaurar o workspace demonstrativo? Todos os registros atuais serão substituídos pelos dados de exemplo.",
      )
    ) {
      return;
    }
    restaurarWorkspaceDemo();
    toast.success("Workspace demonstrativo restaurado");
  }

  function limpar(): void {
    if (
      !window.confirm(
        "Limpar todos os registros do workspace? Pessoas, empresas, negócios, conversas e importações serão apagados. Etapas, produtos e regras permanecem.",
      )
    ) {
      return;
    }
    limparWorkspace();
    toast.success("Workspace limpo");
  }

  function restaurarItem(item: ItemLixeira): void {
    const resultado = restaurar(item.entidade, item.id);
    if (resultado.ok) toast.success(`Restaurado: ${item.rotulo}`);
    else toast.error(resultado.erro);
  }

  const lixeira = [...estado.lixeira].sort((a, b) => b.excluidoEm.localeCompare(a.excluidoEm));
  const pctImportaveis = percentual(previa.linhas.length, previa.total);

  return (
    <div className="space-y-4">
      <PageHeader
        titulo="Configurações"
        descricao="Aparência, papéis, consentimentos LGPD, importação de contatos e gestão dos dados do workspace."
        contador={ROTULO_PAPEL[usuario.papel]}
        acoes={
          <span className="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-[11.5px] text-muted-foreground">
            <EntityAvatar nome={usuario.nome} tamanho="sm" tom="primary" />
            {usuario.nome}
          </span>
        }
      />

      <Tabs value={aba} onValueChange={setAba} className="space-y-3">
        <TabsList className="h-8 w-full justify-start gap-0.5 overflow-x-auto bg-muted p-0.5">
          {ABAS.map((aba) => (
            <TabsTrigger key={aba.valor} value={aba.valor} className="px-2.5 py-1 text-[12px]">
              {aba.rotulo}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* ---------------------------------------------------------------- */}
        <TabsContent value="perfil" className="mt-0 space-y-3">
          <div className="grid gap-3 lg:grid-cols-2">
            <section className="space-y-3 rounded-lg border border-border bg-card p-3">
              <SectionTitle>Aparência</SectionTitle>
              <div className="space-y-1.5">
                <p className="text-[11.5px] font-medium">Tema</p>
                <div className="flex gap-1.5">
                  {(["claro", "escuro"] as const).map((opcao) => {
                    const ativo = tema === opcao;
                    return (
                      <button
                        key={opcao}
                        type="button"
                        aria-pressed={ativo}
                        onClick={() => {
                          if (tema !== opcao) trocarTema();
                        }}
                        className={cn(
                          "inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md border text-[12px] font-medium transition-colors",
                          ativo
                            ? "border-primary/50 bg-primary/10 text-primary"
                            : "border-border text-muted-foreground hover:bg-accent",
                        )}
                      >
                        {opcao === "claro" ? (
                          <Sun className="size-3.5" />
                        ) : (
                          <MoonStar className="size-3.5" />
                        )}
                        {opcao === "claro" ? "Claro" : "Escuro"}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Tema aplicado em todo o cockpit, inclusive nos gráficos dos relatórios.
                </p>
              </div>

              <div className="flex items-start justify-between gap-3 border-t border-border pt-3">
                <div className="min-w-0">
                  <p className="text-[11.5px] font-medium">Modo reunião</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Silencia alertas P1/P2 e deixa só o que é P0 na central de notificações.
                  </p>
                </div>
                <Switch
                  checked={estado.preferencias.modoReuniao}
                  onCheckedChange={() => {
                    alternarModoReuniao();
                    toast.info(
                      estado.preferencias.modoReuniao
                        ? "Modo reunião desligado"
                        : "Modo reunião ligado: só alertas P0",
                    );
                  }}
                  aria-label="Alternar modo reunião"
                />
              </div>
            </section>

            <section className="space-y-2 rounded-lg border border-border bg-card p-3">
              <SectionTitle acao={<Badge tom="neutral">{estado.usuarios.length} perfis</Badge>}>
                Usuário simulado
              </SectionTitle>
              <p className="text-[11px] text-muted-foreground">
                Troque de perfil para testar permissões sem sair da sessão.
              </p>
              <div className="space-y-1">
                {estado.usuarios.map((perfil) => {
                  const ativo = perfil.id === estado.usuarioAtualId;
                  return (
                    <button
                      key={perfil.id}
                      type="button"
                      onClick={() => {
                        trocarUsuario(perfil.id);
                        toast.info(`Agora você é ${perfil.nome} (${ROTULO_PAPEL[perfil.papel]})`);
                      }}
                      aria-pressed={ativo}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-md border px-2 py-1.5 text-left transition-colors",
                        ativo ? "border-primary/50 bg-primary/10" : "border-border hover:bg-accent",
                      )}
                    >
                      <EntityAvatar
                        nome={perfil.nome}
                        tamanho="sm"
                        tom={ativo ? "primary" : "neutral"}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] font-medium">
                          {perfil.nome}
                        </span>
                        <span className="block truncate text-[10.5px] text-muted-foreground">
                          {perfil.email}
                        </span>
                      </span>
                      <Badge tom={perfil.papel === "visualizador" ? "warning" : "neutral"}>
                        {ROTULO_PAPEL[perfil.papel]}
                      </Badge>
                      {ativo && <Check className="size-3.5 shrink-0 text-primary" />}
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          <section className="rounded-lg border border-border bg-card p-3">
            <SectionTitle
              acao={
                <Badge tom={usuario.papel === "visualizador" ? "warning" : "primary"}>
                  {ROTULO_PAPEL[usuario.papel]}
                </Badge>
              }
            >
              O que {usuario.nome.split(" ")[0]} pode fazer
            </SectionTitle>
            <div className="mt-2 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
              {ACOES.map((item) => {
                const permitido = podeFazer(usuario, item.acao);
                return (
                  <div
                    key={item.acao}
                    className="flex items-center gap-2 rounded-md border border-border px-2 py-1.5"
                  >
                    {permitido ? (
                      <Check className="size-3.5 shrink-0 text-success" />
                    ) : (
                      <Lock className="size-3.5 shrink-0 text-muted-foreground" />
                    )}
                    <span className="min-w-0 flex-1 truncate text-[12px]">{item.rotulo}</span>
                    <span
                      className={cn(
                        "num text-[10.5px] uppercase tracking-wide",
                        permitido ? "text-success" : "text-muted-foreground",
                      )}
                    >
                      {permitido ? "sim" : "não"}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </TabsContent>

        {/* ---------------------------------------------------------------- */}
        <TabsContent value="papeis" className="mt-0 space-y-3">
          <section className="overflow-hidden rounded-lg border border-border bg-card">
            <div className="border-b border-border px-3 py-2.5">
              <SectionTitle
                acao={
                  <span className="text-[11px] text-muted-foreground">
                    regras aplicadas pelo servidor
                  </span>
                }
              >
                Permissões por papel
              </SectionTitle>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="h-8 text-[11px] uppercase tracking-wider">Ação</TableHead>
                  {PERFIS.map((perfil) => (
                    <TableHead
                      key={perfil.id}
                      className="h-8 text-center text-[11px] uppercase tracking-wider"
                    >
                      {ROTULO_PAPEL[perfil.papel]}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {ACOES.map((item) => (
                  <TableRow key={item.acao}>
                    <TableCell className="py-1.5 text-[12.5px]">{item.rotulo}</TableCell>
                    {PERFIS.map((perfil) => {
                      const permitido = podeFazer(perfil, item.acao);
                      return (
                        <TableCell key={perfil.id} className="py-1.5 text-center">
                          {permitido ? (
                            <Check
                              className="mx-auto size-3.5 text-success"
                              aria-label={`${ROTULO_PAPEL[perfil.papel]} pode ${item.rotulo}`}
                            />
                          ) : (
                            <Minus
                              className="mx-auto size-3.5 text-muted-foreground"
                              aria-label={`${ROTULO_PAPEL[perfil.papel]} não pode ${item.rotulo}`}
                            />
                          )}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>

          <div className="grid gap-2.5 md:grid-cols-3">
            {PERFIS.map((perfil) => (
              <div key={perfil.id} className="rounded-lg border border-border bg-card p-3">
                <div className="flex items-center gap-1.5">
                  <UserRound className="size-3.5 text-muted-foreground" />
                  <p className="text-[12.5px] font-semibold">{ROTULO_PAPEL[perfil.papel]}</p>
                </div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
                  {perfil.papel === "admin"
                    ? "Acesso total: cria, edita, exclui, exporta, gere usuários e responde pela LGPD."
                    : perfil.papel === "membro"
                      ? "Opera o dia a dia do funil: cria, edita, exclui e exporta. Não altera consentimentos nem usuários."
                      : "Somente leitura: acompanha funil e relatórios, sem editar, excluir ou exportar dados."}
                </p>
                <div className="mt-2">
                  <BarraProgresso
                    pct={percentual(
                      ACOES.filter((item) => podeFazer(perfil, item.acao)).length,
                      ACOES.length,
                    )}
                    tom={
                      perfil.papel === "admin"
                        ? "success"
                        : perfil.papel === "membro"
                          ? "primary"
                          : "warning"
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        {/* ---------------------------------------------------------------- */}
        <TabsContent value="lgpd" className="mt-0 space-y-3">
          <section className="space-y-2 rounded-lg border border-border bg-card p-3">
            <SectionTitle
              acao={
                <div className="flex items-center gap-1.5">
                  <Badge tom="internal">base legal registrada</Badge>
                  <Badge tom={podeLgpd ? "success" : "warning"}>
                    {podeLgpd ? "admin" : "somente leitura"}
                  </Badge>
                </div>
              }
            >
              Consentimento por canal
            </SectionTitle>
            <p className="text-[11px] text-muted-foreground">
              Cada alteração gera evento LGPD na linha do tempo do titular. O opt-out revoga todos
              os canais de uma vez.
            </p>

            {!podeLgpd && (
              <div className="flex flex-wrap items-center gap-2 rounded-md border border-warning/40 bg-warning/10 px-2.5 py-2 text-[11.5px] text-warning">
                <ShieldCheck className="size-3.5" />
                <span className="flex-1">
                  Seu perfil ({ROTULO_PAPEL[usuario.papel]}) só visualiza consentimentos. Alterações
                  exigem um administrador.
                </span>
                {admin && admin.id !== usuario.id && (
                  <button
                    type="button"
                    className={botaoSecundario}
                    onClick={() => {
                      trocarUsuario(admin.id);
                      toast.info(`Agora você é ${admin.nome} (Admin)`);
                    }}
                  >
                    Simular admin
                  </button>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <input
                value={buscaLgpd}
                onChange={(evento) => setBuscaLgpd(evento.target.value)}
                placeholder="Buscar titular por nome, e-mail ou telefone…"
                className={cn(inputClasse, "h-8 max-w-sm text-[12.5px]")}
                aria-label="Buscar titular"
              />
              <span className="num text-[11px] text-muted-foreground">
                {pessoasFiltradas.length} de {pessoas.length} titulares
              </span>
            </div>

            {pessoasFiltradas.length === 0 ? (
              <EmptyState
                titulo={
                  pessoas.length === 0 ? "Nenhum titular cadastrado" : "Nenhum titular encontrado"
                }
                descricao={
                  pessoas.length === 0
                    ? "Importe contatos na aba Importação CSV para gerenciar consentimentos e atender pedidos LGPD."
                    : "Ajuste a busca para localizar o titular que você procura."
                }
                icone={<ShieldCheck className="size-6" />}
                acao={
                  pessoas.length === 0 ? (
                    <button
                      type="button"
                      className={botaoSecundario}
                      onClick={() => setAba("importacao")}
                    >
                      <FileUp className="size-3" /> Importar contatos
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={botaoSecundario}
                      onClick={() => setBuscaLgpd("")}
                    >
                      Limpar busca
                    </button>
                  )
                }
              />
            ) : (
              <ul className="max-h-[460px] space-y-1.5 overflow-y-auto pr-0.5">
                {pessoasFiltradas.map((pessoa) => {
                  const empresa = empresaPorId(estado, pessoa.empresaId);
                  const contato = [
                    pessoa.email,
                    pessoa.telefone ? formatarTelefone(pessoa.telefone) : null,
                    empresa?.nome,
                  ]
                    .filter(Boolean)
                    .join(" · ");
                  const semConsentimento =
                    !pessoa.consentimento.whatsapp &&
                    !pessoa.consentimento.email &&
                    !pessoa.consentimento.telefone;
                  return (
                    <li key={pessoa.id} className="rounded-md border border-border p-2.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-[12.5px] font-medium">{pessoa.nome}</p>
                            {semConsentimento && <Badge tom="warning">opt-out total</Badge>}
                          </div>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {contato || "Sem contato registrado"}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            className={botaoSecundario}
                            disabled={!podeLgpd}
                            onClick={() => optOut(pessoa)}
                          >
                            <ShieldCheck className="size-3" /> Opt-out
                          </button>
                          <button
                            type="button"
                            className={botaoSecundario}
                            disabled={!podeLgpd}
                            onClick={() => anonimizar(pessoa)}
                          >
                            <Lock className="size-3" /> Anonimizar
                          </button>
                          <button
                            type="button"
                            className={botaoSecundario}
                            disabled={!podeExportar}
                            onClick={() => exportarTitular(pessoa)}
                          >
                            <Download className="size-3" /> Exportar titular
                          </button>
                        </div>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-3 border-t border-border pt-2">
                        {CANAIS.map(({ canal, rotulo }) => (
                          <label
                            key={canal}
                            className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground"
                          >
                            <Checkbox
                              checked={pessoa.consentimento[canal]}
                              disabled={!podeLgpd}
                              onCheckedChange={(valor) =>
                                alternarConsentimento(pessoa.id, canal, valor === true)
                              }
                              aria-label={`Consentimento de ${rotulo} para ${pessoa.nome}`}
                            />
                            {rotulo}
                          </label>
                        ))}
                        <span className="num ml-auto text-[10.5px] text-muted-foreground">
                          atualizado {dataHora(pessoa.consentimento.atualizadoEm)}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </TabsContent>

        {/* ---------------------------------------------------------------- */}
        <TabsContent value="importacao" className="mt-0 space-y-3">
          <div className="grid gap-3 lg:grid-cols-[1.1fr_1fr]">
            <section className="space-y-2.5 rounded-lg border border-border bg-card p-3">
              <SectionTitle acao={<Badge tom="neutral">até 5 colunas</Badge>}>
                Enviar contatos
              </SectionTitle>

              <Field rotulo="Colar CSV" dica="cabeçalho na primeira linha">
                <textarea
                  value={csvTexto}
                  onChange={(evento) => {
                    setCsvTexto(evento.target.value);
                    setNomeArquivo(null);
                  }}
                  placeholder={
                    "nome,telefone,email,empresa,cargo\nMarina Prado,11 98888-1122,marina@orion.com.br,Orion,Diretora"
                  }
                  className={cn(
                    inputClasse,
                    "min-h-[118px] font-mono text-[11.5px] leading-relaxed",
                  )}
                  spellCheck={false}
                />
              </Field>

              <Field rotulo="Ou selecione um arquivo" dica=".csv ou .txt">
                <input
                  type="file"
                  accept=".csv,.txt,text/csv,text/plain"
                  onChange={escolherArquivo}
                  className="block w-full cursor-pointer rounded-md border border-input bg-background px-2 py-1.5 text-[11.5px] text-muted-foreground file:mr-2 file:cursor-pointer file:rounded file:border file:border-input file:bg-secondary file:px-2 file:py-0.5 file:text-[11.5px] file:text-secondary-foreground hover:file:bg-accent"
                  aria-label="Selecionar arquivo CSV"
                />
              </Field>

              {nomeArquivo && (
                <p className="truncate text-[11px] text-muted-foreground">
                  Arquivo lido: <span className="text-foreground">{nomeArquivo}</span>
                </p>
              )}

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  className={botaoPrimario}
                  disabled={!podeEditar || previa.linhas.length === 0}
                  onClick={importar}
                >
                  <FileUp className="size-3.5" />
                  Importar {previa.linhas.length > 0 ? `${previa.linhas.length} linhas` : "CSV"}
                </button>
                <button
                  type="button"
                  className={botaoSecundario}
                  onClick={() => {
                    setCsvTexto(CSV_EXEMPLO);
                    setNomeArquivo(null);
                  }}
                >
                  Usar exemplo
                </button>
                <button
                  type="button"
                  className={botaoSecundario}
                  disabled={!csvTexto}
                  onClick={() => {
                    setCsvTexto("");
                    setNomeArquivo(null);
                  }}
                >
                  Limpar
                </button>
              </div>
              {!podeEditar && (
                <p className="text-[11px] text-warning">
                  Seu perfil é somente leitura: importar exige papel Membro ou Admin.
                </p>
              )}
            </section>

            <section className="space-y-2.5 rounded-lg border border-border bg-card p-3">
              <SectionTitle
                acao={
                  <span className="num text-[11px] text-muted-foreground">
                    {previa.total > 0 ? `${previa.total} linhas lidas` : "sem dados"}
                  </span>
                }
              >
                Prévia da importação
              </SectionTitle>

              {csvTexto.trim().length === 0 ? (
                <EmptyState
                  titulo="Nada para analisar ainda"
                  descricao="Cole um CSV ou selecione um arquivo: mostramos cabeçalhos detectados, linhas válidas e inválidas antes de gravar."
                  icone={<FileSpreadsheet className="size-6" />}
                  acao={
                    <button
                      type="button"
                      className={botaoSecundario}
                      onClick={() => setCsvTexto(CSV_EXEMPLO)}
                    >
                      Carregar exemplo
                    </button>
                  }
                />
              ) : (
                <>
                  <div className="space-y-1">
                    <p className="text-[10.5px] uppercase tracking-wider text-muted-foreground">
                      Cabeçalhos detectados
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {previa.cabecalhos.map((cabecalho, indice) => (
                        <Badge key={`${cabecalho}-${indice}`} tom="neutral">
                          {cabecalho || "(vazio)"}
                        </Badge>
                      ))}
                      {previa.cabecalhos.length === 0 && (
                        <span className="text-[11.5px] text-muted-foreground">
                          Nenhum cabeçalho reconhecido.
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-md border border-border px-2.5 py-2">
                      <p className="text-[10.5px] uppercase tracking-wider text-muted-foreground">
                        Válidas
                      </p>
                      <p className="num text-base font-semibold text-success">
                        {previa.linhas.length}
                      </p>
                    </div>
                    <div className="rounded-md border border-border px-2.5 py-2">
                      <p className="text-[10.5px] uppercase tracking-wider text-muted-foreground">
                        Inválidas
                      </p>
                      <p className="num text-base font-semibold text-danger">{previa.invalidas}</p>
                    </div>
                    <div className="rounded-md border border-border px-2.5 py-2">
                      <p className="text-[10.5px] uppercase tracking-wider text-muted-foreground">
                        Aproveitamento
                      </p>
                      <p className="num text-base font-semibold">{pctImportaveis}%</p>
                    </div>
                  </div>

                  {previa.linhas.length === 0 ? (
                    <div className="flex items-start gap-1.5 rounded-md border border-danger/40 bg-danger/10 px-2.5 py-2 text-[11.5px] text-danger">
                      <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                      <span>
                        Nenhuma linha aproveitável. Confirme se a primeira linha tem a coluna{" "}
                        <span className="font-medium">nome</span> e se os contatos têm telefone
                        válido com DDD.
                      </span>
                    </div>
                  ) : (
                    <div className="overflow-hidden rounded-md border border-border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="h-7 text-[10.5px] uppercase tracking-wider">
                              Nome
                            </TableHead>
                            <TableHead className="h-7 text-[10.5px] uppercase tracking-wider">
                              Telefone
                            </TableHead>
                            <TableHead className="h-7 text-[10.5px] uppercase tracking-wider">
                              Empresa
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {previa.linhas.slice(0, 4).map((linha, indice) => (
                            <TableRow key={`${linha.nome}-${indice}`}>
                              <TableCell className="py-1 text-[11.5px]">{linha.nome}</TableCell>
                              <TableCell className="num py-1 text-[11.5px] text-muted-foreground">
                                {linha.telefone ? formatarTelefone(linha.telefone) : "—"}
                              </TableCell>
                              <TableCell className="py-1 text-[11.5px] text-muted-foreground">
                                {linha.empresa ?? "—"}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                      {previa.linhas.length > 4 && (
                        <p className="border-t border-border px-2 py-1 text-[10.5px] text-muted-foreground">
                          + {previa.linhas.length - 4} linhas válidas não exibidas
                        </p>
                      )}
                    </div>
                  )}

                  {ultimaImportacao && (
                    <div className="rounded-md border border-success/40 bg-success/10 px-2.5 py-2 text-[11.5px] text-success">
                      Última importação: {ultimaImportacao.quantidade} contatos criados
                      {ultimaImportacao.invalidas > 0
                        ? ` · ${ultimaImportacao.invalidas} ignorados por duplicidade ou telefone inválido`
                        : ""}
                      .
                    </div>
                  )}
                </>
              )}
            </section>
          </div>

          <section className="rounded-lg border border-border bg-card">
            <div className="border-b border-border px-3 py-2.5">
              <SectionTitle
                acao={
                  <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                    <History className="size-3" /> desfazer em até 7 dias
                  </span>
                }
              >
                Importações recentes
              </SectionTitle>
            </div>
            {importacoes.length === 0 ? (
              <div className="p-3">
                <EmptyState
                  titulo="Nenhuma importação registrada"
                  descricao="Cada importação fica listada aqui com a quantidade de contatos e a opção de desfazer."
                  icone={<History className="size-6" />}
                />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="h-8 text-[11px] uppercase tracking-wider">
                      Quando
                    </TableHead>
                    <TableHead className="h-8 text-right text-[11px] uppercase tracking-wider">
                      Contatos
                    </TableHead>
                    <TableHead className="h-8 text-[11px] uppercase tracking-wider">
                      Prazo
                    </TableHead>
                    <TableHead className="h-8 text-right text-[11px] uppercase tracking-wider">
                      Ação
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {importacoes.map((item) => {
                    const dias = diferencaEmDias(item.em, agora);
                    const dentroDoPrazo = dias <= 7;
                    return (
                      <TableRow key={item.id}>
                        <TableCell className="num py-1.5 text-[11.5px] text-muted-foreground">
                          {dataHora(item.em)}
                        </TableCell>
                        <TableCell className="num py-1.5 text-right text-[12px] font-medium">
                          {item.quantidade}
                        </TableCell>
                        <TableCell className="py-1.5">
                          <Badge tom={dentroDoPrazo ? "success" : "neutral"}>
                            {dentroDoPrazo ? `${dias} d de 7` : "fora do prazo"}
                          </Badge>
                        </TableCell>
                        <TableCell className="py-1.5 text-right">
                          <button
                            type="button"
                            className={botaoSecundario}
                            disabled={!podeEditar || !dentroDoPrazo}
                            onClick={() => desfazer(item.id)}
                          >
                            <Undo2 className="size-3" /> Desfazer
                          </button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </section>
        </TabsContent>

        {/* ---------------------------------------------------------------- */}
        <TabsContent value="dados" className="mt-0 space-y-3">
          <div className="grid gap-3 lg:grid-cols-2">
            <section className="space-y-2.5 rounded-lg border border-border bg-card p-3">
              <SectionTitle>Exportar</SectionTitle>
              <p className="text-[11.5px] text-muted-foreground">
                Backup completo em JSON (todas as coleções) ou contatos em CSV compatível com Excel
                brasileiro.
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  className={botaoPrimario}
                  disabled={!podeExportar}
                  onClick={() => exportarWorkspace("json")}
                >
                  <Download className="size-3.5" /> Exportar JSON
                </button>
                <button
                  type="button"
                  className={botaoSecundario}
                  disabled={!podeExportar}
                  onClick={() => exportarWorkspace("csv")}
                >
                  <Download className="size-3" /> Exportar CSV
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 border-t border-border pt-2 sm:grid-cols-4">
                {[
                  { rotulo: "Pessoas", valor: pessoas.length },
                  {
                    rotulo: "Empresas",
                    valor: estado.empresas.filter((e) => !e.excluidoEm).length,
                  },
                  {
                    rotulo: "Negócios",
                    valor: estado.negocios.filter((n) => !n.excluidoEm).length,
                  },
                  { rotulo: "Eventos", valor: estado.eventos.length },
                ].map((item) => (
                  <div key={item.rotulo}>
                    <p className="text-[10.5px] uppercase tracking-wider text-muted-foreground">
                      {item.rotulo}
                    </p>
                    <p className="num text-sm font-semibold">{item.valor}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-2.5 rounded-lg border border-border bg-card p-3">
              <SectionTitle>Workspace</SectionTitle>
              <p className="text-[11.5px] text-muted-foreground">
                Ações destrutivas pedem confirmação. O desfazer (Ctrl/Cmd+Z) continua disponível
                para a última alteração.
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <button type="button" className={botaoSecundario} onClick={restaurarDemo}>
                  <RefreshCcw className="size-3" /> Restaurar demonstrativo
                </button>
                <button
                  type="button"
                  className={botaoPerigo}
                  disabled={!podeFazer(usuario, "excluir")}
                  onClick={limpar}
                >
                  <Trash2 className="size-3" /> Limpar dados
                </button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Limpar mantém etapas, motivos de perda, produtos, filas e regras — só os registros
                operacionais são removidos.
              </p>
            </section>
          </div>

          <section className="rounded-lg border border-border bg-card">
            <div className="border-b border-border px-3 py-2.5">
              <SectionTitle acao={<Badge tom="neutral">{lixeira.length} itens</Badge>}>
                Lixeira
              </SectionTitle>
            </div>
            {lixeira.length === 0 ? (
              <div className="p-3">
                <EmptyState
                  titulo="Lixeira vazia"
                  descricao="Registros excluídos aparecem aqui com autor e data, prontos para restauração."
                  icone={<Trash2 className="size-6" />}
                />
              </div>
            ) : (
              <ul className="max-h-[320px] space-y-1 overflow-y-auto p-2">
                {lixeira.map((item) => (
                  <li
                    key={`${item.entidade}-${item.id}`}
                    className="flex flex-wrap items-center gap-2 rounded-md border border-border px-2 py-1.5"
                  >
                    <Badge tom="neutral">{item.entidade}</Badge>
                    <span className="min-w-0 flex-1 truncate text-[12px]">{item.rotulo}</span>
                    <span className="num shrink-0 text-[10.5px] text-muted-foreground">
                      {dataHora(item.excluidoEm)} · {item.autor}
                    </span>
                    <button
                      type="button"
                      className={botaoSecundario}
                      disabled={!podeFazer(usuario, "excluir")}
                      onClick={() => restaurarItem(item)}
                    >
                      <Undo2 className="size-3" /> Restaurar
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </TabsContent>
      </Tabs>
    </div>
  );
}
