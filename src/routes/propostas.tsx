import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { FileText, Printer, Plus } from "lucide-react";
import { toast } from "sonner";

import {
  Badge,
  EmptyState,
  Field,
  MoneyText,
  PageHeader,
  SectionTitle,
  inputClasse,
} from "@/components/crm/ui-bits";
import { dataLonga } from "@/lib/crm/format";
import { negocioPorId, pessoaPorId } from "@/lib/crm/selectors";
import { criarProposta, definirStatusProposta, totalProposta, useCrm } from "@/lib/crm/store";
import type { StatusProposta } from "@/lib/crm/types";

export const Route = createFileRoute("/propostas")({
  head: () => ({
    meta: [
      { title: "Propostas e catálogo · Receita CRM" },
      {
        name: "description",
        content:
          "Catálogo simples e propostas geradas a partir do negócio, com total em reais, status e documento imprimível.",
      },
      { property: "og:title", content: "Propostas e catálogo · Receita CRM" },
      {
        property: "og:description",
        content: "Monte a proposta a partir do catálogo e acompanhe envio, visualização e aceite.",
      },
    ],
  }),
  component: Propostas,
});

const ROTULO_STATUS: Record<StatusProposta, string> = {
  rascunho: "Rascunho",
  enviada: "Enviada",
  visualizada: "Visualizada",
  aceita: "Aceita",
  recusada: "Recusada",
};

const TOM_STATUS: Record<StatusProposta, "neutral" | "primary" | "success" | "warning" | "danger"> =
  {
    rascunho: "neutral",
    enviada: "primary",
    visualizada: "warning",
    aceita: "success",
    recusada: "danger",
  };

function Propostas() {
  const estado = useCrm();
  const agora = new Date().toISOString();
  const [negocioId, setNegocioId] = useState(
    estado.negocios.find((n) => n.status === "aberto" && !n.excluidoEm)?.id ?? "",
  );
  const [quantidades, setQuantidades] = useState<Record<string, number>>({});
  const [erro, setErro] = useState<string | null>(null);
  const [propostaImpressa, setPropostaImpressa] = useState<string | null>(null);

  const propostas = estado.propostas
    .filter((p) => !p.excluidoEm)
    .sort((a, b) => b.criadaEm.localeCompare(a.criadaEm));

  const selecionada = estado.propostas.find((p) => p.id === propostaImpressa);

  function criar() {
    const itens = Object.entries(quantidades)
      .filter(([, qtd]) => qtd > 0)
      .map(([produtoId, qtd]) => ({ produtoId, qtd }));
    if (!negocioId) {
      setErro("Selecione o negócio da proposta.");
      return;
    }
    const resultado = criarProposta(negocioId, itens);
    if (!resultado.ok) {
      setErro(resultado.erro);
      return;
    }
    setErro(null);
    setQuantidades({});
    toast.success("Proposta criada como rascunho");
  }

  return (
    <div className="space-y-4">
      <PageHeader
        titulo="Propostas e catálogo"
        descricao="A proposta nasce dos itens do catálogo vinculados ao negócio. Total sempre em reais, sem planilha paralela."
        contador={propostas.length}
      />

      <div className="grid gap-3 lg:grid-cols-[1fr_340px]">
        <div className="space-y-3">
          <section className="rounded-lg border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-3 py-2">
              <div className="flex items-center gap-1.5">
                <FileText className="size-3.5 text-primary" />
                <SectionTitle>Propostas</SectionTitle>
              </div>
              <Badge tom="neutral">{propostas.length}</Badge>
            </div>
            <div className="divide-y divide-border">
              {propostas.length === 0 && (
                <div className="p-3">
                  <EmptyState
                    titulo="Nenhuma proposta ainda"
                    descricao="Escolha um negócio e os itens do catálogo ao lado para gerar a primeira proposta."
                  />
                </div>
              )}
              {propostas.map((proposta) => {
                const negocio = negocioPorId(estado, proposta.negocioId);
                const pessoa = pessoaPorId(estado, negocio?.pessoaId);
                const total = totalProposta(proposta);
                return (
                  <div key={proposta.id} className="flex flex-wrap items-center gap-2 px-3 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-medium">
                        {negocio?.titulo ?? "Negócio removido"}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {pessoa?.nome ?? "Sem contato"} · {proposta.itens.length} itens · criada{" "}
                        {dataLonga(proposta.criadaEm)} · válida até {dataLonga(proposta.validade)}
                      </p>
                    </div>
                    <MoneyText centavos={total} className="text-[12.5px] font-semibold" />
                    <Badge tom={TOM_STATUS[proposta.status]}>
                      {ROTULO_STATUS[proposta.status]}
                    </Badge>
                    <select
                      aria-label="Alterar status da proposta"
                      value={proposta.status}
                      onChange={(evento) => {
                        const resultado = definirStatusProposta(
                          proposta.id,
                          evento.target.value as StatusProposta,
                        );
                        if (resultado.ok) toast.success("Status da proposta atualizado");
                        else toast.error(resultado.erro);
                      }}
                      className="h-7 rounded-md border border-input bg-background px-1.5 text-[11.5px]"
                    >
                      {(Object.keys(ROTULO_STATUS) as StatusProposta[]).map((status) => (
                        <option key={status} value={status}>
                          {ROTULO_STATUS[status]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setPropostaImpressa(proposta.id)}
                      aria-label="Abrir documento da proposta"
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-[11.5px] text-muted-foreground hover:bg-accent"
                    >
                      <Printer className="size-3" /> Documento
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {selecionada && (
            <section className="rounded-lg border border-border bg-card">
              <div className="flex items-center justify-between border-b border-border px-3 py-2">
                <SectionTitle>Documento da proposta</SectionTitle>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex h-7 items-center gap-1 rounded-md bg-primary px-2 text-[11.5px] font-semibold text-primary-foreground"
                  >
                    <Printer className="size-3" /> Imprimir / PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => setPropostaImpressa(null)}
                    className="inline-flex h-7 items-center rounded-md border border-border px-2 text-[11.5px] text-muted-foreground hover:bg-accent"
                  >
                    Fechar
                  </button>
                </div>
              </div>
              <article className="space-y-3 p-4">
                <header className="flex items-start justify-between border-b border-border pb-2">
                  <div>
                    <p className="text-[13px] font-semibold">Receita CRM · proposta comercial</p>
                    <p className="text-[11px] text-muted-foreground">
                      Emitida em {dataLonga(selecionada.criadaEm)} · válida até{" "}
                      {dataLonga(selecionada.validade)}
                    </p>
                  </div>
                  <Badge tom={TOM_STATUS[selecionada.status]}>
                    {ROTULO_STATUS[selecionada.status]}
                  </Badge>
                </header>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    Cliente
                  </p>
                  <p className="text-[12.5px]">
                    {(() => {
                      const negocio = negocioPorId(estado, selecionada.negocioId);
                      const empresa = estado.empresas.find((e) => e.id === negocio?.empresaId);
                      const pessoa = pessoaPorId(estado, negocio?.pessoaId);
                      return `${empresa?.nome ?? "—"} · ${pessoa?.nome ?? "—"}`;
                    })()}
                  </p>
                </div>
                <table className="w-full text-[12px]">
                  <thead>
                    <tr className="border-b border-border text-left text-[10.5px] uppercase tracking-wider text-muted-foreground">
                      <th className="py-1">Item</th>
                      <th className="py-1 text-right">Qtd</th>
                      <th className="py-1 text-right">Unitário</th>
                      <th className="py-1 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selecionada.itens.map((item) => {
                      const produto = estado.produtos.find((p) => p.id === item.produtoId);
                      return (
                        <tr key={item.produtoId} className="border-b border-border/60">
                          <td className="py-1">{produto?.nome ?? "Item"}</td>
                          <td className="num py-1 text-right">{item.qtd}</td>
                          <td className="num py-1 text-right">
                            <MoneyText centavos={item.precoCentavos} />
                          </td>
                          <td className="num py-1 text-right">
                            <MoneyText centavos={item.qtd * item.precoCentavos} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td
                        colSpan={3}
                        className="py-2 text-right text-[11px] uppercase tracking-wider text-muted-foreground"
                      >
                        Total
                      </td>
                      <td className="num py-2 text-right text-[13px] font-semibold">
                        <MoneyText centavos={totalProposta(selecionada)} />
                      </td>
                    </tr>
                  </tfoot>
                </table>
                <p className="text-[10.5px] leading-relaxed text-muted-foreground">
                  Condições: pagamento conforme negociação registrada no CRM. Documento gerado a
                  partir do catálogo interno; valores em reais (BRL).
                </p>
              </article>
            </section>
          )}
        </div>

        <div className="space-y-3">
          <section className="rounded-lg border border-border bg-card">
            <div className="border-b border-border px-3 py-2">
              <SectionTitle>Nova proposta</SectionTitle>
            </div>
            <div className="space-y-2 p-3">
              <Field rotulo="Negócio" erro={erro ?? undefined}>
                <select
                  value={negocioId}
                  onChange={(e) => setNegocioId(e.target.value)}
                  className={inputClasse}
                >
                  {estado.negocios
                    .filter((n) => !n.excluidoEm)
                    .map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.titulo.slice(0, 34)}
                      </option>
                    ))}
                </select>
              </Field>
              <p className="pt-1 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                Itens do catálogo
              </p>
              {estado.produtos.map((produto) => (
                <div key={produto.id} className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px]">{produto.nome}</p>
                    <p className="num text-[10.5px] text-muted-foreground">
                      <MoneyText centavos={produto.precoCentavos} /> · {produto.recorrencia}
                    </p>
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={quantidades[produto.id] ?? 0}
                    onChange={(e) =>
                      setQuantidades((atual) => ({
                        ...atual,
                        [produto.id]: Math.max(0, Number(e.target.value)),
                      }))
                    }
                    aria-label={`Quantidade de ${produto.nome}`}
                    className="num h-7 w-16 rounded-md border border-input bg-background px-1.5 text-right text-[12px]"
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={criar}
                className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md bg-primary text-[12.5px] font-semibold text-primary-foreground hover:opacity-90"
              >
                <Plus className="size-3.5" /> Criar proposta
              </button>
            </div>
          </section>

          <section className="rounded-lg border border-border bg-card">
            <div className="border-b border-border px-3 py-2">
              <SectionTitle>Catálogo</SectionTitle>
            </div>
            <ul className="divide-y divide-border">
              {estado.produtos.map((produto) => (
                <li
                  key={produto.id}
                  className="flex items-center justify-between gap-2 px-3 py-1.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[12px]">{produto.nome}</p>
                    <p className="text-[10.5px] text-muted-foreground">{produto.recorrencia}</p>
                  </div>
                  <MoneyText centavos={produto.precoCentavos} className="text-[12px]" />
                </li>
              ))}
            </ul>
            <p className="border-t border-border px-3 py-2 text-[10.5px] text-muted-foreground">
              Propostas aceitas marcam o negócio como Ganho automaticamente. Último aceite:{" "}
              {propostas.find((p) => p.status === "aceita")
                ? dataLonga(propostas.find((p) => p.status === "aceita")?.criadaEm ?? agora)
                : "—"}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
