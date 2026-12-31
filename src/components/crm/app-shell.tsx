// Shell global: navegação, atalhos, notificações e alternador de tema (PRD §8).
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  BarChart3,
  Bell,
  CalendarDays,
  Contact,
  FileText,
  KanbanSquare,
  LayoutDashboard,
  ListFilter,
  MessageSquare,
  MoonStar,
  Plus,
  Radio,
  Search,
  Settings,
  Sun,
  Undo2,
  Users,
  Video,
  Zap,
} from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { CommandPalette } from "@/components/crm/command-palette";
import { Badge, EntityAvatar } from "@/components/crm/ui-bits";
import { contadores } from "@/lib/crm/selectors";
import { diferencaEmHoras, relativo } from "@/lib/crm/format";
import {
  alternarModoReuniao,
  alternarSidebar,
  desfazer,
  iniciarCliente,
  rotuloDesfazer,
  trocarTema,
  trocarUsuario,
  useCrm,
} from "@/lib/crm/store";

const NAV = [
  { to: "/", rotulo: "Meu Dia", icone: LayoutDashboard, letra: "d" },
  { to: "/conversas", rotulo: "Conversas", icone: MessageSquare, letra: "c" },
  { to: "/canais", rotulo: "Canais & SLA", icone: Radio, letra: "n" },
  { to: "/pipeline", rotulo: "Pipeline", icone: KanbanSquare, letra: "p" },
  { to: "/contatos", rotulo: "Contatos", icone: Contact, letra: "t" },
  { to: "/filas", rotulo: "Filas", icone: ListFilter, letra: "f" },
  { to: "/automacoes", rotulo: "Automações", icone: Zap, letra: "u" },
  { to: "/agenda", rotulo: "Agenda", icone: CalendarDays, letra: "a" },
  { to: "/propostas", rotulo: "Propostas", icone: FileText, letra: "o" },
  { to: "/relatorios", rotulo: "Relatórios", icone: BarChart3, letra: "r" },
  { to: "/configuracoes", rotulo: "Configurações", icone: Settings, letra: "s" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const estado = useCrm();
  const navigate = useNavigate();
  const caminho = useRouterState({ select: (s) => s.location.pathname });
  const [paletaAberta, setPaletaAberta] = useState(false);
  const [notificacoesAbertas, setNotificacoesAbertas] = useState(false);
  const [novoAberto, setNovoAberto] = useState(false);
  const [usuarioAberto, setUsuarioAberto] = useState(false);

  useEffect(() => {
    iniciarCliente();
  }, []);

  const escuro = estado.preferencias.tema === "escuro";
  useEffect(() => {
    document.documentElement.classList.toggle("dark", escuro);
  }, [escuro]);

  const agora = new Date().toISOString();
  const c = contadores(estado, agora);
  const rotuloUndo = rotuloDesfazer();
  const usuario = estado.usuarios.find((u) => u.id === estado.usuarioAtualId);

  const alertas = useMemo(() => {
    const lista: { nivel: "P0" | "P1" | "P2"; titulo: string; detalhe: string }[] = [];
    for (const conversa of estado.conversas) {
      if (conversa.excluidoEm || conversa.status === "resolvida") continue;
      const pessoa = estado.pessoas.find((p) => p.id === conversa.pessoaId);
      if (conversa.janela === "ctwa") {
        const horas = diferencaEmHoras(agora, conversa.janelaAte);
        if (horas < 48) {
          lista.push({
            nivel: "P0",
            titulo: `Janela grátis fechando · ${pessoa?.nome ?? "Conversa"}`,
            detalhe: `Restam ${Math.max(0, Math.round(horas))}h para responder sem custo`,
          });
        }
      }
      if (conversa.status === "nova") {
        lista.push({
          nivel: "P0",
          titulo: `Novo lead sem resposta · ${pessoa?.nome ?? "Conversa"}`,
          detalhe: `Recebido há ${relativo(conversa.ultimaMensagemEm, agora)}`,
        });
      }
    }
    for (const atividade of estado.atividades) {
      if (atividade.concluidaEm || atividade.excluidoEm) continue;
      if (atividade.vencimento < agora) {
        lista.push({
          nivel: "P1",
          titulo: `Tarefa vencida · ${atividade.titulo}`,
          detalhe: `Venceu há ${relativo(atividade.vencimento, agora)}`,
        });
      }
    }
    for (const proposta of estado.propostas) {
      if (proposta.status === "visualizada") {
        const negocio = estado.negocios.find((n) => n.id === proposta.negocioId);
        lista.push({
          nivel: "P2",
          titulo: `Proposta visualizada · ${negocio?.titulo ?? "Negócio"}`,
          detalhe: "O cliente abriu a proposta",
        });
      }
    }
    return lista.slice(0, 8);
  }, [estado, agora]);

  useEffect(() => {
    function aoTeclar(evento: KeyboardEvent) {
      const alvo = evento.target as HTMLElement | null;
      const digitando =
        alvo?.tagName === "INPUT" || alvo?.tagName === "TEXTAREA" || alvo?.isContentEditable;

      if ((evento.metaKey || evento.ctrlKey) && evento.key.toLowerCase() === "k") {
        evento.preventDefault();
        setPaletaAberta((v) => !v);
        return;
      }
      if ((evento.metaKey || evento.ctrlKey) && evento.key.toLowerCase() === "z" && !digitando) {
        evento.preventDefault();
        const resultado = desfazer();
        if (resultado.ok) toast.success(`Desfeito: ${resultado.rotulo ?? "última ação"}`);
        else toast.info("Nada para desfazer");
        return;
      }
      if (digitando) return;
      if (evento.key.toLowerCase() === "g") {
        const proximo = (e: KeyboardEvent) => {
          const item = NAV.find((n) => n.letra === e.key.toLowerCase());
          if (item) void navigate({ to: item.to });
          window.removeEventListener("keydown", proximo, true);
        };
        window.addEventListener("keydown", proximo, { capture: true, once: true });
      }
    }
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [navigate]);

  const recolhida = estado.preferencias.sidebarRecolhida;

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] md:flex",
          recolhida ? "w-[58px]" : "w-[212px]",
        )}
      >
        <div className="flex h-14 items-center gap-2 border-b border-sidebar-border px-3">
          <span className="flex size-7 items-center justify-center rounded bg-primary text-[11px] font-bold text-primary-foreground">
            RC
          </span>
          {!recolhida && (
            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-semibold leading-tight">Receita CRM</p>
              <p className="truncate text-[10.5px] text-muted-foreground">Operação comercial</p>
            </div>
          )}
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto p-2">
          {NAV.map((item) => {
            const ativo = caminho === item.to || (item.to !== "/" && caminho.startsWith(item.to));
            const contagem =
              item.to === "/conversas"
                ? c.conversas
                : item.to === "/agenda"
                  ? c.tarefas
                  : item.to === "/filas"
                    ? c.criticas
                    : undefined;
            return (
              <Link
                key={item.to}
                to={item.to}
                title={recolhida ? item.rotulo : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-2 py-1.5 text-[12.5px] font-medium transition-colors",
                  ativo
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                )}
              >
                <item.icone className={cn("size-4 shrink-0", ativo && "text-primary")} />
                {!recolhida && <span className="flex-1 truncate">{item.rotulo}</span>}
                {!recolhida && contagem !== undefined && contagem > 0 && (
                  <span className="num rounded bg-danger/15 px-1 text-[10px] font-semibold text-danger">
                    {contagem}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={alternarSidebar}
          className="m-2 rounded-md border border-sidebar-border px-2 py-1 text-[11px] text-muted-foreground hover:bg-sidebar-accent"
        >
          {recolhida ? "»" : "« Recolher"}
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-border bg-background/95 px-3 backdrop-blur">
          <button
            type="button"
            onClick={() => setPaletaAberta(true)}
            className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border border-input bg-card px-2.5 text-[12.5px] text-muted-foreground hover:border-ring md:max-w-md"
          >
            <Search className="size-3.5" />
            <span className="truncate">Buscar ou comando…</span>
            <kbd className="ml-auto hidden rounded border border-border px-1 text-[10px] md:inline">
              ⌘K
            </kbd>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNovoAberto((v) => !v);
                setNotificacoesAbertas(false);
                setUsuarioAberto(false);
              }}
              className="inline-flex h-8 items-center gap-1 rounded-md bg-primary px-2.5 text-[12.5px] font-semibold text-primary-foreground hover:opacity-90"
            >
              <Plus className="size-3.5" /> Novo
            </button>
            {novoAberto && (
              <div className="absolute right-0 top-9 z-30 w-56 rounded-md border border-border bg-popover p-1 shadow-lg">
                {[
                  { to: "/contatos", rotulo: "Pessoa ou empresa", icone: Users },
                  { to: "/pipeline", rotulo: "Negócio", icone: KanbanSquare },
                  { to: "/agenda", rotulo: "Tarefa ou reunião", icone: CalendarDays },
                  { to: "/propostas", rotulo: "Proposta", icone: FileText },
                ].map((item) => (
                  <button
                    key={item.to}
                    type="button"
                    onClick={() => {
                      setNovoAberto(false);
                      void navigate({ to: item.to });
                    }}
                    className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[12.5px] hover:bg-accent"
                  >
                    <item.icone className="size-3.5 text-muted-foreground" /> {item.rotulo}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              alternarModoReuniao();
              toast.info(
                estado.preferencias.modoReuniao
                  ? "Modo reunião desligado"
                  : "Modo reunião ligado: só alertas P0",
              );
            }}
            title="Modo reunião: recebe apenas alertas P0"
            className={cn(
              "hidden h-8 items-center gap-1 rounded-md border px-2 text-[12px] sm:inline-flex",
              estado.preferencias.modoReuniao
                ? "border-primary/50 bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:bg-accent",
            )}
          >
            <Video className="size-3.5" />
            {estado.preferencias.modoReuniao ? "Em reunião" : "Reunião"}
          </button>

          {rotuloUndo && (
            <button
              type="button"
              onClick={() => {
                const resultado = desfazer();
                if (resultado.ok) toast.success(`Desfeito: ${resultado.rotulo ?? ""}`);
              }}
              title={`Desfazer: ${rotuloUndo}`}
              className="inline-flex h-8 items-center gap-1 rounded-md border border-border px-2 text-[12px] text-muted-foreground hover:bg-accent"
            >
              <Undo2 className="size-3.5" />
              <span className="hidden lg:inline">Desfazer</span>
            </button>
          )}

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotificacoesAbertas((v) => !v);
                setNovoAberto(false);
                setUsuarioAberto(false);
              }}
              className="relative inline-flex size-8 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-accent"
              aria-label="Central de notificações"
            >
              <Bell className="size-4" />
              {alertas.length > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-danger text-[9px] font-bold text-danger-foreground">
                  {alertas.length}
                </span>
              )}
            </button>
            {notificacoesAbertas && (
              <div className="absolute right-0 top-9 z-30 w-80 rounded-md border border-border bg-popover p-2 shadow-lg">
                <p className="px-1 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Central de notificações
                </p>
                {estado.preferencias.modoReuniao ? (
                  <p className="rounded bg-secondary px-2 py-2 text-[12px] text-muted-foreground">
                    Modo reunião ativo: apenas alertas P0 aparecem até você desligar.
                  </p>
                ) : null}
                <div className="max-h-72 space-y-1 overflow-y-auto">
                  {alertas.length === 0 && (
                    <p className="px-1 py-2 text-[12px] text-muted-foreground">
                      Nada urgente. Aproveite para revisar os negócios esfriando.
                    </p>
                  )}
                  {alertas.map((alerta, indice) => (
                    <div
                      key={`${alerta.titulo}-${indice}`}
                      className="rounded border border-border px-2 py-1.5"
                    >
                      <div className="flex items-center gap-1.5">
                        <Badge
                          tom={
                            alerta.nivel === "P0"
                              ? "danger"
                              : alerta.nivel === "P1"
                                ? "warning"
                                : "neutral"
                          }
                        >
                          {alerta.nivel}
                        </Badge>
                        <p className="truncate text-[12px] font-medium">{alerta.titulo}</p>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                        {alerta.detalhe}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={trocarTema}
            aria-label={escuro ? "Ativar tema claro" : "Ativar tema escuro"}
            className="inline-flex size-8 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-accent"
          >
            {escuro ? <Sun className="size-4" /> : <MoonStar className="size-4" />}
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setUsuarioAberto((v) => !v);
                setNotificacoesAbertas(false);
                setNovoAberto(false);
              }}
              className="flex items-center gap-1.5 rounded-md border border-border px-1.5 py-1 hover:bg-accent"
            >
              <EntityAvatar nome={usuario?.nome ?? "Usuário"} tamanho="sm" tom="primary" />
              <span className="hidden text-[12px] font-medium lg:inline">
                {usuario?.nome.split(" ")[0]}
              </span>
            </button>
            {usuarioAberto && (
              <div className="absolute right-0 top-9 z-30 w-64 rounded-md border border-border bg-popover p-2 shadow-lg">
                <p className="px-1 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Simular perfil
                </p>
                {estado.usuarios.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      trocarUsuario(u.id);
                      setUsuarioAberto(false);
                      toast.info(`Agora você é ${u.nome} (${u.papel})`);
                    }}
                    className={cn(
                      "flex w-full items-center gap-2 rounded px-1.5 py-1.5 text-left text-[12px] hover:bg-accent",
                      u.id === estado.usuarioAtualId && "bg-accent",
                    )}
                  >
                    <EntityAvatar nome={u.nome} tamanho="sm" />
                    <span className="flex-1 truncate">{u.nome}</span>
                    <Badge tom={u.papel === "visualizador" ? "warning" : "neutral"}>
                      {u.papel}
                    </Badge>
                  </button>
                ))}
              </div>
            )}
          </div>
        </header>

        <nav
          aria-label="Navegação principal"
          className="flex gap-1 overflow-x-auto border-b border-border bg-background px-2 py-1 md:hidden"
        >
          {NAV.map((item) => {
            const ativo = caminho === item.to || (item.to !== "/" && caminho.startsWith(item.to));
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-[11.5px] font-medium",
                  ativo ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent/60",
                )}
              >
                <item.icone className={cn("size-3.5", ativo && "text-primary")} />
                {item.rotulo}
              </Link>
            );
          })}
        </nav>

        <main className="min-w-0 flex-1 px-3 py-4 md:px-5 md:py-5">{children}</main>
      </div>

      <CommandPalette aberta={paletaAberta} aoMudar={setPaletaAberta} />
    </div>
  );
}
