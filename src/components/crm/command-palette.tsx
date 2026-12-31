// Paleta de comandos (Cmd/Ctrl+K) — busca tolerante + ações globais (PRD §8).
import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Building2,
  CalendarClock,
  Contact,
  KanbanSquare,
  MessageSquare,
  MoonStar,
  Plus,
  Search,
  Sun,
} from "lucide-react";

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { buscar, contadores } from "@/lib/crm/selectors";
import { trocarTema, useCrm } from "@/lib/crm/store";

const ICONES: Record<string, typeof Contact> = {
  Pessoa: Contact,
  Empresa: Building2,
  Negócio: KanbanSquare,
  Conversa: MessageSquare,
  Áudio: MessageSquare,
};

export function CommandPalette({
  aberta,
  aoMudar,
}: {
  aberta: boolean;
  aoMudar: (aberta: boolean) => void;
}) {
  const estado = useCrm();
  const navigate = useNavigate();
  const [consulta, setConsulta] = useState("");
  const resultados = buscar(estado, consulta);
  const agora = new Date().toISOString();
  const c = contadores(estado, agora);

  useEffect(() => {
    if (!aberta) setConsulta("");
  }, [aberta]);

  function ir(rota: string) {
    aoMudar(false);
    void navigate({ to: rota });
  }

  return (
    <CommandDialog open={aberta} onOpenChange={aoMudar}>
      <CommandInput
        value={consulta}
        onValueChange={setConsulta}
        placeholder="Buscar pessoa, empresa, negócio, áudio transcrito..."
      />
      <CommandList>
        <CommandEmpty>Nada encontrado para “{consulta}”.</CommandEmpty>

        {consulta.trim().length > 0 && (
          <CommandGroup heading="Resultados">
            {resultados.map((resultado) => {
              const Icone = ICONES[resultado.tipo] ?? Search;
              return (
                <CommandItem
                  key={`${resultado.tipo}-${resultado.id}`}
                  value={`${resultado.titulo} ${resultado.subtitulo} ${resultado.tipo}`}
                  onSelect={() => ir(resultado.rota)}
                  className="flex items-center gap-2"
                >
                  <Icone className="size-3.5 text-muted-foreground" />
                  <span className="flex-1 truncate">{resultado.titulo}</span>
                  <span className="truncate text-[11px] text-muted-foreground">
                    {resultado.tipo}
                  </span>
                </CommandItem>
              );
            })}
          </CommandGroup>
        )}

        <CommandGroup heading="Ir para">
          <CommandItem value="Meu Dia hoje agenda" onSelect={() => ir("/")}>
            <CalendarClock className="mr-2 size-3.5 text-muted-foreground" /> Meu Dia
            <ArrowRight className="ml-auto size-3 text-muted-foreground" />
          </CommandItem>
          <CommandItem value="Conversas inbox whatsapp" onSelect={() => ir("/conversas")}>
            <MessageSquare className="mr-2 size-3.5 text-muted-foreground" /> Conversas
            <span className="num ml-auto text-[11px] text-muted-foreground">{c.conversas}</span>
          </CommandItem>
          <CommandItem value="Pipeline funil kanban" onSelect={() => ir("/pipeline")}>
            <KanbanSquare className="mr-2 size-3.5 text-muted-foreground" /> Pipeline
          </CommandItem>
          <CommandItem value="Contatos empresas pessoas" onSelect={() => ir("/contatos")}>
            <Contact className="mr-2 size-3.5 text-muted-foreground" /> Contatos & Empresas
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Ações">
          <CommandItem value="Criar pessoa contato" onSelect={() => ir("/contatos")}>
            <Plus className="mr-2 size-3.5 text-muted-foreground" /> Criar pessoa
          </CommandItem>
          <CommandItem value="Criar negocio oportunidade" onSelect={() => ir("/pipeline")}>
            <Plus className="mr-2 size-3.5 text-muted-foreground" /> Criar negócio
          </CommandItem>
          <CommandItem value="Abrir leads sem resposta filas" onSelect={() => ir("/filas")}>
            <ArrowRight className="mr-2 size-3.5 text-muted-foreground" /> Abrir leads sem resposta
          </CommandItem>
          <CommandItem
            value="Alternar tema claro escuro"
            onSelect={() => {
              trocarTema();
              aoMudar(false);
            }}
          >
            {estado.preferencias.tema === "escuro" ? (
              <Sun className="mr-2 size-3.5 text-muted-foreground" />
            ) : (
              <MoonStar className="mr-2 size-3.5 text-muted-foreground" />
            )}
            Alternar tema
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
