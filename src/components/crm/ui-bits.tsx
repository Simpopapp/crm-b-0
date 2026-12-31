// Primitivas visuais do produto — usadas por todas as telas do CRM.
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { moeda, moedaCompacta, iniciais } from "@/lib/crm/format";
import type { Semaforo } from "@/lib/crm/selectors";

export function PageHeader({
  titulo,
  descricao,
  acoes,
  contador,
}: {
  titulo: string;
  descricao?: string;
  acoes?: ReactNode;
  contador?: number | string;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h1 className="truncate text-lg font-semibold tracking-tight">{titulo}</h1>
          {contador !== undefined && (
            <span className="num rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              {contador}
            </span>
          )}
        </div>
        {descricao && (
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-muted-foreground">
            {descricao}
          </p>
        )}
      </div>
      {acoes && <div className="flex flex-wrap items-center gap-2">{acoes}</div>}
    </header>
  );
}

export function EmptyState({
  titulo,
  descricao,
  acao,
  icone,
}: {
  titulo: string;
  descricao: string;
  acao?: ReactNode;
  icone?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-card/40 px-6 py-12 text-center">
      {icone && <div className="text-muted-foreground">{icone}</div>}
      <div>
        <p className="text-sm font-medium">{titulo}</p>
        <p className="mx-auto mt-1 max-w-md text-[12.5px] text-muted-foreground">{descricao}</p>
      </div>
      {acao}
    </div>
  );
}

export function MoneyText({
  centavos,
  compacto,
  className,
}: {
  centavos: number;
  compacto?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("num tabular-nums", className)}>
      {compacto ? moedaCompacta(centavos) : moeda(centavos)}
    </span>
  );
}

const CORES_SEMAFORO: Record<Semaforo, string> = {
  verde: "bg-success",
  amarelo: "bg-warning",
  vermelho: "bg-danger",
};

const LEGENDA_SEMAFORO: Record<Semaforo, string> = {
  verde: "Próxima atividade agendada",
  amarelo: "Próxima atividade hoje ou esfriando",
  vermelho: "Sem próxima atividade ou atrasada",
};

export function SemaphoreDot({ estado, className }: { estado: Semaforo; className?: string }) {
  return (
    <span
      title={LEGENDA_SEMAFORO[estado]}
      aria-label={LEGENDA_SEMAFORO[estado]}
      className={cn("inline-block size-2 shrink-0 rounded-full", CORES_SEMAFORO[estado], className)}
    />
  );
}

export function EntityAvatar({
  nome,
  tamanho = "md",
  tom = "neutral",
}: {
  nome: string;
  tamanho?: "sm" | "md" | "lg";
  tom?: "neutral" | "primary";
}) {
  const dimensao =
    tamanho === "sm"
      ? "size-6 text-[10px]"
      : tamanho === "lg"
        ? "size-11 text-sm"
        : "size-8 text-[11px]";
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-md border border-border font-semibold uppercase tracking-wide",
        dimensao,
        tom === "primary" ? "bg-primary/15 text-primary" : "bg-secondary text-secondary-foreground",
      )}
    >
      {iniciais(nome)}
    </span>
  );
}

export function HealthMeter({ valor, compacto }: { valor: number; compacto?: boolean }) {
  const cor = valor >= 70 ? "bg-success" : valor >= 45 ? "bg-warning" : "bg-danger";
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
        <div className={cn("h-full rounded-full", cor)} style={{ width: `${valor}%` }} />
      </div>
      {!compacto && <span className="num text-[11px] text-muted-foreground">{valor}</span>}
    </div>
  );
}

export function StatCard({
  rotulo,
  valor,
  detalhe,
  destaque,
}: {
  rotulo: string;
  valor: ReactNode;
  detalhe?: string;
  destaque?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border border-border bg-card px-3.5 py-3",
        destaque && "border-primary/40 bg-primary/5",
      )}
    >
      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {rotulo}
      </p>
      <p className="num mt-1 text-lg font-semibold tracking-tight">{valor}</p>
      {detalhe && <p className="mt-0.5 text-[11.5px] text-muted-foreground">{detalhe}</p>}
    </div>
  );
}

export function SectionTitle({ children, acao }: { children: ReactNode; acao?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {children}
      </h2>
      {acao}
    </div>
  );
}

export function Badge({
  children,
  tom = "neutral",
  className,
}: {
  children: ReactNode;
  tom?: "neutral" | "primary" | "success" | "warning" | "danger" | "internal";
  className?: string;
}) {
  const tons: Record<string, string> = {
    neutral: "bg-secondary text-secondary-foreground",
    primary: "bg-primary/15 text-primary",
    success: "bg-success/15 text-success",
    warning: "bg-warning/15 text-warning",
    danger: "bg-danger/15 text-danger",
    internal: "bg-internal/25 text-internal-foreground",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] font-medium uppercase tracking-wide",
        tons[tom],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Field({
  rotulo,
  dica,
  erro,
  children,
}: {
  rotulo: string;
  dica?: string | undefined;
  erro?: string | undefined;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-1">
      <span className="flex items-baseline justify-between gap-2">
        <span className="text-[11.5px] font-medium text-foreground">{rotulo}</span>
        {dica && <span className="text-[10.5px] text-muted-foreground">{dica}</span>}
      </span>
      {children}
      {erro && <span className="block text-[11px] text-danger">{erro}</span>}
    </label>
  );
}

export const inputClasse =
  "w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function BarraProgresso({
  pct,
  tom = "primary",
}: {
  pct: number;
  tom?: "primary" | "success" | "warning" | "danger";
}) {
  const cores: Record<string, string> = {
    primary: "bg-primary",
    success: "bg-success",
    warning: "bg-warning",
    danger: "bg-danger",
  };
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
      <div
        className={cn("h-full rounded-full transition-all", cores[tom])}
        style={{ width: `${Math.min(100, pct)}%` }}
      />
    </div>
  );
}
