// Contatos & Empresas — listas densas com busca tolerante a acentos,
// criação com higiene inline e ficha 360 em gaveta (PRD Fase 6).
import { useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Building2, Plus, Search, Trash2, UserRound, Users } from "lucide-react";
import { toast } from "sonner";

import { RecordDrawer, type AlvoFicha } from "@/components/crm/record-drawer";
import {
  Badge,
  EmptyState,
  EntityAvatar,
  Field,
  PageHeader,
  SectionTitle,
  SemaphoreDot,
  inputClasse,
} from "@/components/crm/ui-bits";
import { cn } from "@/lib/utils";
import { dataCurta, dataHora, diferencaEmHoras, ehHoje, relativo } from "@/lib/crm/format";
import {
  apenasDigitos,
  cnpjValido,
  formatarCnpj,
  formatarTelefone,
  normalizarEmail,
  normalizarTelefone,
  normalizarUf,
  semAcento,
} from "@/lib/crm/hygiene";
import { empresaPorId, proximaAtividade, usuarioAtual, type Semaforo } from "@/lib/crm/selectors";
import { criarEmpresa, criarPessoa, excluir, podeFazer, useCrm } from "@/lib/crm/store";
import type { Atividade, Empresa, Estado, Pessoa, PapelComite } from "@/lib/crm/types";

export const Route = createFileRoute("/contatos")({
  head: () => ({
    meta: [
      { title: "Contatos & Empresas · Receita CRM" },
      {
        name: "description",
        content:
          "Base de contatos e empresas com higiene de telefone, e-mail e CNPJ, comitê de compra e ficha 360° em gaveta.",
      },
      { property: "og:title", content: "Contatos & Empresas · Receita CRM" },
      {
        property: "og:description",
        content:
          "Busque, crie e abra a ficha 360° de pessoas, empresas e negócios sem perder o contexto da lista.",
      },
    ],
  }),
  component: Contatos,
});

type Aba = "pessoas" | "empresas";

interface FormPessoa {
  nome: string;
  email: string;
  telefone: string;
  cargo: string;
  empresaId: string;
}

interface FormEmpresa {
  nome: string;
  cnpj: string;
  setor: string;
  cidade: string;
  uf: string;
  matrizId: string;
}

interface ErroCriacao {
  mensagem: string;
  duplicataId?: string;
}

const FORM_PESSOA_VAZIO: FormPessoa = {
  nome: "",
  email: "",
  telefone: "",
  cargo: "",
  empresaId: "",
};

const FORM_EMPRESA_VAZIA: FormEmpresa = {
  nome: "",
  cnpj: "",
  setor: "",
  cidade: "",
  uf: "",
  matrizId: "",
};

const ROTULO_PAPEL: Record<PapelComite, string> = {
  decisor: "Decisor",
  financeiro: "Financeiro",
  tecnico: "Técnico",
  influenciador: "Influenciador",
  champion: "Champion",
  bloqueador: "Bloqueador",
};

function validarTelefone(valor: string): string {
  if (!valor.trim()) return "";
  return normalizarTelefone(valor) ? "" : "Telefone inválido: informe DDD + número.";
}

function validarEmail(valor: string): string {
  if (!valor.trim()) return "";
  return normalizarEmail(valor) ? "" : "E-mail inválido ou de domínio descartável.";
}

function validarCnpj(valor: string): string {
  if (!valor.trim()) return "";
  return cnpjValido(valor) ? "" : "CNPJ inválido — confira os 14 dígitos.";
}

/** Próxima atividade do registro: própria ou herdada de um negócio aberto. */
function proximaDoAlvo(
  estado: Estado,
  alvo: { tipo: "pessoa" | "empresa"; id: string },
): Atividade | undefined {
  const candidatas: Atividade[] = [];
  for (const atividade of estado.atividades) {
    if (atividade.concluidaEm || atividade.excluidoEm) continue;
    if (atividade.entidade === alvo.tipo && atividade.entidadeId === alvo.id) {
      candidatas.push(atividade);
    }
  }
  for (const negocio of estado.negocios) {
    if (negocio.excluidoEm || negocio.status !== "aberto") continue;
    const ligado =
      alvo.tipo === "pessoa" ? negocio.pessoaId === alvo.id : negocio.empresaId === alvo.id;
    if (!ligado) continue;
    const proxima = proximaAtividade(estado, negocio.id);
    if (proxima) candidatas.push(proxima);
  }
  return candidatas.sort((a, b) => a.vencimento.localeCompare(b.vencimento))[0];
}

function semaforoDaAtividade(atividade: Atividade | undefined, agora: string): Semaforo {
  if (!atividade) return "vermelho";
  const horas = diferencaEmHoras(agora, atividade.vencimento);
  if (horas < 0) return "vermelho";
  if (ehHoje(atividade.vencimento, agora) || horas < 24) return "amarelo";
  return "verde";
}

function CelulaProximaAtividade({
  atividade,
  agora,
}: {
  atividade: Atividade | undefined;
  agora: string;
}) {
  const semaforo = semaforoDaAtividade(atividade, agora);
  if (!atividade) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
        <SemaphoreDot estado={semaforo} /> Sem próxima atividade
      </span>
    );
  }
  return (
    <span
      className="inline-flex min-w-0 items-center gap-1.5 text-[11.5px]"
      title={`${atividade.titulo} · ${dataHora(atividade.vencimento)}`}
    >
      <SemaphoreDot estado={semaforo} />
      <span className="min-w-0">
        <span className="block max-w-[150px] truncate text-foreground">{atividade.titulo}</span>
        <span className="num block text-[10.5px] text-muted-foreground">
          {dataCurta(atividade.vencimento)} · {relativo(atividade.vencimento, agora)}
        </span>
      </span>
    </span>
  );
}

function Contatos() {
  const estado = useCrm();
  const [aba, setAba] = useState<Aba>("pessoas");
  const [busca, setBusca] = useState("");
  const [alvo, setAlvo] = useState<AlvoFicha | null>(null);
  const [formPessoa, setFormPessoa] = useState<FormPessoa>(FORM_PESSOA_VAZIO);
  const [formEmpresa, setFormEmpresa] = useState<FormEmpresa>(FORM_EMPRESA_VAZIA);
  const [erroPessoa, setErroPessoa] = useState<ErroCriacao | null>(null);
  const [erroEmpresa, setErroEmpresa] = useState<ErroCriacao | null>(null);
  const refNomePessoa = useRef<HTMLInputElement | null>(null);
  const refNomeEmpresa = useRef<HTMLInputElement | null>(null);

  const agora = new Date().toISOString();
  const usuario = usuarioAtual(estado);
  const podeEditar = podeFazer(usuario, "editar");
  const podeExcluir = podeFazer(usuario, "excluir");

  const pessoas = useMemo(
    () =>
      estado.pessoas
        .filter((pessoa) => !pessoa.excluidoEm)
        .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
    [estado.pessoas],
  );

  const empresas = useMemo(
    () =>
      estado.empresas
        .filter((empresa) => !empresa.excluidoEm)
        .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
    [estado.empresas],
  );

  const contagemPessoas = useMemo(() => {
    const mapa = new Map<string, number>();
    for (const pessoa of estado.pessoas) {
      if (pessoa.excluidoEm || !pessoa.empresaId) continue;
      mapa.set(pessoa.empresaId, (mapa.get(pessoa.empresaId) ?? 0) + 1);
    }
    return mapa;
  }, [estado.pessoas]);

  const contagemNegocios = useMemo(() => {
    const mapa = new Map<string, number>();
    for (const negocio of estado.negocios) {
      if (negocio.excluidoEm || negocio.status !== "aberto" || !negocio.empresaId) continue;
      mapa.set(negocio.empresaId, (mapa.get(negocio.empresaId) ?? 0) + 1);
    }
    return mapa;
  }, [estado.negocios]);

  const termo = semAcento(busca.trim());

  const pessoasFiltradas = useMemo(() => {
    if (!termo) return pessoas;
    return pessoas.filter((pessoa) => {
      const empresa = empresaPorId(estado, pessoa.empresaId);
      const alvoTexto = semAcento(
        [
          pessoa.nome,
          pessoa.email ?? "",
          pessoa.telefone ?? "",
          apenasDigitos(pessoa.telefone ?? ""),
          pessoa.cargo ?? "",
          empresa?.nome ?? "",
          pessoa.papeis.map((papel) => ROTULO_PAPEL[papel]).join(" "),
        ].join(" "),
      );
      return alvoTexto.includes(termo);
    });
  }, [pessoas, termo, estado]);

  const empresasFiltradas = useMemo(() => {
    if (!termo) return empresas;
    return empresas.filter((empresa) => {
      const matriz = empresaPorId(estado, empresa.matrizId);
      const alvoTexto = semAcento(
        [
          empresa.nome,
          empresa.cnpj ?? "",
          apenasDigitos(empresa.cnpj ?? ""),
          empresa.setor ?? "",
          empresa.cidade ?? "",
          empresa.uf ?? "",
          matriz?.nome ?? "",
        ].join(" "),
      );
      return alvoTexto.includes(termo);
    });
  }, [empresas, termo, estado]);

  const erroTelefone = validarTelefone(formPessoa.telefone);
  const erroEmail = validarEmail(formPessoa.email);
  const erroCnpj = validarCnpj(formEmpresa.cnpj);

  function irParaPessoas() {
    setAba("pessoas");
    refNomePessoa.current?.focus();
  }

  function irParaEmpresas() {
    setAba("empresas");
    refNomeEmpresa.current?.focus();
  }

  function salvarPessoa() {
    setErroPessoa(null);
    if (erroTelefone || erroEmail) return;
    const nomeInformado = formPessoa.nome.trim();
    const resultado = criarPessoa({
      nome: formPessoa.nome,
      ...(formPessoa.email.trim() ? { email: formPessoa.email.trim() } : {}),
      ...(formPessoa.telefone.trim() ? { telefone: formPessoa.telefone.trim() } : {}),
      ...(formPessoa.cargo.trim() ? { cargo: formPessoa.cargo.trim() } : {}),
      ...(formPessoa.empresaId ? { empresaId: formPessoa.empresaId } : {}),
    });
    if (!resultado.ok) {
      setErroPessoa({
        mensagem: resultado.erro,
        ...(resultado.duplicataId ? { duplicataId: resultado.duplicataId } : {}),
      });
      toast.error(resultado.erro);
      return;
    }
    setFormPessoa(FORM_PESSOA_VAZIO);
    setErroPessoa(null);
    setAba("pessoas");
    setAlvo({ tipo: "pessoa", id: resultado.id });
    toast.success(`${nomeInformado || "Pessoa"} criada com ficha 360 aberta`);
  }

  function salvarEmpresa() {
    setErroEmpresa(null);
    if (erroCnpj) return;
    const nomeInformado = formEmpresa.nome.trim();
    const resultado = criarEmpresa({
      nome: formEmpresa.nome,
      ...(formEmpresa.cnpj.trim() ? { cnpj: formatarCnpj(formEmpresa.cnpj) } : {}),
      ...(formEmpresa.setor.trim() ? { setor: formEmpresa.setor.trim() } : {}),
      ...(formEmpresa.cidade.trim() ? { cidade: formEmpresa.cidade.trim() } : {}),
      ...(formEmpresa.uf.trim() ? { uf: normalizarUf(formEmpresa.uf) } : {}),
      ...(formEmpresa.matrizId ? { matrizId: formEmpresa.matrizId } : {}),
    });
    if (!resultado.ok) {
      setErroEmpresa({
        mensagem: resultado.erro,
        ...(resultado.duplicataId ? { duplicataId: resultado.duplicataId } : {}),
      });
      toast.error(resultado.erro);
      return;
    }
    setFormEmpresa(FORM_EMPRESA_VAZIA);
    setErroEmpresa(null);
    setAba("empresas");
    setAlvo({ tipo: "empresa", id: resultado.id });
    toast.success(`${nomeInformado || "Empresa"} criada com ficha 360 aberta`);
  }

  function removerPessoa(pessoa: Pessoa) {
    const resultado = excluir("pessoa", pessoa.id, pessoa.nome);
    if (!resultado.ok) {
      toast.error(resultado.erro);
      return;
    }
    toast.success(`${pessoa.nome} foi para a lixeira — é reversível em Configurações.`);
  }

  function removerEmpresa(empresa: Empresa) {
    const resultado = excluir("empresa", empresa.id, empresa.nome);
    if (!resultado.ok) {
      toast.error(resultado.erro);
      return;
    }
    toast.success(`${empresa.nome} foi para a lixeira — é reversível em Configurações.`);
  }

  const totalRegistros = pessoas.length + empresas.length;

  return (
    <div className="space-y-3">
      <PageHeader
        titulo="Contatos & Empresas"
        descricao="Base única de pessoas e empresas: higiene na entrada, comitê de compra por contato e ficha 360° em gaveta."
        contador={totalRegistros}
        acoes={
          <button
            type="button"
            onClick={irParaPessoas}
            className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1.5 text-[12.5px] font-semibold text-primary-foreground hover:opacity-90"
          >
            <Plus className="size-3.5" /> Nova pessoa
          </button>
        }
      />

      {/* -------------------------------------------------- Criação inline */}
      <section className="rounded-lg border border-border bg-card px-3 py-2.5">
        <SectionTitle
          acao={
            <div
              className="flex items-center gap-1"
              role="tablist"
              aria-label="Tipo de registro a criar"
            >
              <button
                type="button"
                role="tab"
                aria-selected={aba === "pessoas"}
                onClick={() => setAba("pessoas")}
                className={cn(
                  "rounded border px-1.5 py-0.5 text-[10.5px] font-medium",
                  aba === "pessoas"
                    ? "border-primary/50 bg-primary/15 text-primary"
                    : "border-border text-muted-foreground hover:bg-accent",
                )}
              >
                Pessoa
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={aba === "empresas"}
                onClick={() => setAba("empresas")}
                className={cn(
                  "rounded border px-1.5 py-0.5 text-[10.5px] font-medium",
                  aba === "empresas"
                    ? "border-primary/50 bg-primary/15 text-primary"
                    : "border-border text-muted-foreground hover:bg-accent",
                )}
              >
                Empresa
              </button>
            </div>
          }
        >
          {aba === "pessoas" ? "Nova pessoa" : "Nova empresa"}
        </SectionTitle>

        {aba === "pessoas" ? (
          <form
            className="mt-2 space-y-2"
            onSubmit={(evento) => {
              evento.preventDefault();
              salvarPessoa();
            }}
          >
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
              <Field rotulo="Nome" dica="obrigatório">
                <input
                  ref={refNomePessoa}
                  value={formPessoa.nome}
                  onChange={(evento) =>
                    setFormPessoa((atual) => ({ ...atual, nome: evento.target.value }))
                  }
                  placeholder="Marina Duarte"
                  className={inputClasse}
                  autoComplete="off"
                />
              </Field>
              <Field rotulo="E-mail" erro={erroEmail}>
                <input
                  value={formPessoa.email}
                  onChange={(evento) =>
                    setFormPessoa((atual) => ({ ...atual, email: evento.target.value }))
                  }
                  placeholder="marina@empresa.com.br"
                  className={inputClasse}
                  autoComplete="off"
                  inputMode="email"
                />
              </Field>
              <Field rotulo="Telefone" dica="DDD + número" erro={erroTelefone}>
                <input
                  value={formPessoa.telefone}
                  onChange={(evento) =>
                    setFormPessoa((atual) => ({ ...atual, telefone: evento.target.value }))
                  }
                  placeholder="11 98765-4321"
                  className={cn(inputClasse, "num")}
                  autoComplete="off"
                  inputMode="tel"
                />
              </Field>
              <Field rotulo="Cargo">
                <input
                  value={formPessoa.cargo}
                  onChange={(evento) =>
                    setFormPessoa((atual) => ({ ...atual, cargo: evento.target.value }))
                  }
                  placeholder="Head de Operações"
                  className={inputClasse}
                  autoComplete="off"
                />
              </Field>
              <Field rotulo="Empresa">
                <select
                  value={formPessoa.empresaId}
                  onChange={(evento) =>
                    setFormPessoa((atual) => ({ ...atual, empresaId: evento.target.value }))
                  }
                  className={inputClasse}
                >
                  <option value="">Sem empresa</option>
                  {empresas.map((empresa) => (
                    <option key={empresa.id} value={empresa.id}>
                      {empresa.nome}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={!podeEditar}
                className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1.5 text-[12.5px] font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
              >
                <Plus className="size-3.5" /> Criar pessoa
              </button>
              <span className="text-[11px] text-muted-foreground">
                Telefone e e-mail são normalizados; duplicatas são bloqueadas.
              </span>
            </div>

            {erroPessoa ? (
              <div className="flex flex-wrap items-center gap-2 rounded border border-danger/40 bg-danger/10 px-2 py-1.5 text-[11.5px] text-danger">
                <span>{erroPessoa.mensagem}</span>
                {erroPessoa.duplicataId ? (
                  <button
                    type="button"
                    onClick={() => {
                      const existente = erroPessoa.duplicataId;
                      if (!existente) return;
                      setAlvo({ tipo: "pessoa", id: existente });
                      setErroPessoa(null);
                    }}
                    className="rounded border border-danger/40 px-1.5 py-0.5 font-medium hover:bg-danger/15"
                  >
                    Abrir existente
                  </button>
                ) : null}
              </div>
            ) : null}
          </form>
        ) : (
          <form
            className="mt-2 space-y-2"
            onSubmit={(evento) => {
              evento.preventDefault();
              salvarEmpresa();
            }}
          >
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-6">
              <Field rotulo="Nome" dica="obrigatório">
                <input
                  ref={refNomeEmpresa}
                  value={formEmpresa.nome}
                  onChange={(evento) =>
                    setFormEmpresa((atual) => ({ ...atual, nome: evento.target.value }))
                  }
                  placeholder="Alfa Logística"
                  className={inputClasse}
                  autoComplete="off"
                />
              </Field>
              <Field rotulo="CNPJ" erro={erroCnpj}>
                <input
                  value={formEmpresa.cnpj}
                  onChange={(evento) =>
                    setFormEmpresa((atual) => ({ ...atual, cnpj: evento.target.value }))
                  }
                  placeholder="12.345.678/0001-95"
                  className={cn(inputClasse, "num")}
                  autoComplete="off"
                  inputMode="numeric"
                />
              </Field>
              <Field rotulo="Setor">
                <input
                  value={formEmpresa.setor}
                  onChange={(evento) =>
                    setFormEmpresa((atual) => ({ ...atual, setor: evento.target.value }))
                  }
                  placeholder="Transporte"
                  className={inputClasse}
                  autoComplete="off"
                />
              </Field>
              <Field rotulo="Cidade">
                <input
                  value={formEmpresa.cidade}
                  onChange={(evento) =>
                    setFormEmpresa((atual) => ({ ...atual, cidade: evento.target.value }))
                  }
                  placeholder="São Paulo"
                  className={inputClasse}
                  autoComplete="off"
                />
              </Field>
              <Field rotulo="UF" dica="2 letras">
                <input
                  value={formEmpresa.uf}
                  onChange={(evento) =>
                    setFormEmpresa((atual) => ({ ...atual, uf: evento.target.value }))
                  }
                  placeholder="SP"
                  maxLength={2}
                  className={cn(inputClasse, "num uppercase")}
                  autoComplete="off"
                />
              </Field>
              <Field rotulo="Matriz" dica="deixe vazio se for matriz">
                <select
                  value={formEmpresa.matrizId}
                  onChange={(evento) =>
                    setFormEmpresa((atual) => ({ ...atual, matrizId: evento.target.value }))
                  }
                  className={inputClasse}
                >
                  <option value="">É matriz</option>
                  {empresas.map((empresa) => (
                    <option key={empresa.id} value={empresa.id}>
                      {empresa.nome}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={!podeEditar}
                className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1.5 text-[12.5px] font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
              >
                <Plus className="size-3.5" /> Criar empresa
              </button>
              <span className="text-[11px] text-muted-foreground">
                CNPJ é validado nos dígitos verificadores; nome repetido abre a ficha existente.
              </span>
            </div>

            {erroEmpresa ? (
              <div className="flex flex-wrap items-center gap-2 rounded border border-danger/40 bg-danger/10 px-2 py-1.5 text-[11.5px] text-danger">
                <span>{erroEmpresa.mensagem}</span>
                {erroEmpresa.duplicataId ? (
                  <button
                    type="button"
                    onClick={() => {
                      const existente = erroEmpresa.duplicataId;
                      if (!existente) return;
                      setAlvo({ tipo: "empresa", id: existente });
                      setErroEmpresa(null);
                    }}
                    className="rounded border border-danger/40 px-1.5 py-0.5 font-medium hover:bg-danger/15"
                  >
                    Abrir existente
                  </button>
                ) : null}
              </div>
            ) : null}
          </form>
        )}
      </section>

      {/* --------------------------------------------------------- Barra */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1" role="tablist" aria-label="Listas de contatos">
          <button
            type="button"
            role="tab"
            aria-selected={aba === "pessoas"}
            onClick={() => setAba("pessoas")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[12.5px] font-medium",
              aba === "pessoas"
                ? "border-primary/50 bg-primary/15 text-primary"
                : "border-border text-muted-foreground hover:bg-accent",
            )}
          >
            <UserRound className="size-3.5" /> Pessoas
            <span className="num rounded bg-secondary px-1 text-[10.5px] text-muted-foreground">
              {pessoas.length}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={aba === "empresas"}
            onClick={() => setAba("empresas")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[12.5px] font-medium",
              aba === "empresas"
                ? "border-primary/50 bg-primary/15 text-primary"
                : "border-border text-muted-foreground hover:bg-accent",
            )}
          >
            <Building2 className="size-3.5" /> Empresas
            <span className="num rounded bg-secondary px-1 text-[10.5px] text-muted-foreground">
              {empresas.length}
            </span>
          </button>
        </div>

        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
            placeholder={
              aba === "pessoas"
                ? "Buscar nome, e-mail, telefone, cargo…"
                : "Buscar nome, CNPJ, setor, cidade…"
            }
            aria-label="Buscar na lista"
            className={cn(inputClasse, "pl-7")}
          />
        </div>

        <span className="num text-[11px] text-muted-foreground">
          {aba === "pessoas"
            ? `${pessoasFiltradas.length} de ${pessoas.length}`
            : `${empresasFiltradas.length} de ${empresas.length}`}
        </span>
      </div>

      {/* --------------------------------------------------------- Listas */}
      {aba === "pessoas" ? (
        pessoasFiltradas.length === 0 ? (
          <EmptyState
            icone={<Users className="size-6" />}
            titulo={termo ? "Nenhuma pessoa encontrada" : "Sua base de pessoas está vazia"}
            descricao={
              termo
                ? `Nada corresponde a “${busca.trim()}”. A busca ignora acentos e considera telefone e e-mail.`
                : "Cadastre o primeiro contato no formulário acima: o telefone é normalizado e duplicatas são bloqueadas na entrada."
            }
            acao={
              termo ? (
                <button
                  type="button"
                  onClick={() => setBusca("")}
                  className="rounded-md border border-border px-2.5 py-1.5 text-[12px] font-medium hover:bg-accent"
                >
                  Limpar busca
                </button>
              ) : (
                <button
                  type="button"
                  onClick={irParaPessoas}
                  className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1.5 text-[12px] font-semibold text-primary-foreground hover:opacity-90"
                >
                  <Plus className="size-3.5" /> Criar pessoa
                </button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <table className="w-full min-w-[860px] border-collapse text-[12.5px]">
              <thead>
                <tr className="border-b border-border bg-secondary/40 text-[10.5px] uppercase tracking-wider text-muted-foreground">
                  <th scope="col" className="px-2.5 py-1.5 text-left font-medium">
                    Contato
                  </th>
                  <th scope="col" className="px-2.5 py-1.5 text-left font-medium">
                    Empresa
                  </th>
                  <th scope="col" className="px-2.5 py-1.5 text-left font-medium">
                    Cargo
                  </th>
                  <th scope="col" className="px-2.5 py-1.5 text-left font-medium">
                    Telefone
                  </th>
                  <th scope="col" className="px-2.5 py-1.5 text-left font-medium">
                    Comitê
                  </th>
                  <th scope="col" className="px-2.5 py-1.5 text-left font-medium">
                    Próxima atividade
                  </th>
                  <th scope="col" className="w-9 px-1 py-1.5">
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {pessoasFiltradas.map((pessoa) => {
                  const empresa = empresaPorId(estado, pessoa.empresaId);
                  const proxima = proximaDoAlvo(estado, { tipo: "pessoa", id: pessoa.id });
                  return (
                    <tr
                      key={pessoa.id}
                      className="border-b border-border/60 transition-colors last:border-0 hover:bg-accent/40"
                    >
                      <td className="px-2.5 py-1.5">
                        <button
                          type="button"
                          onClick={() => setAlvo({ tipo: "pessoa", id: pessoa.id })}
                          className="flex min-w-0 items-center gap-2 text-left"
                        >
                          <EntityAvatar nome={pessoa.nome} tamanho="sm" />
                          <span className="min-w-0">
                            <span className="block truncate font-medium text-foreground">
                              {pessoa.nome}
                            </span>
                            <span className="block truncate text-[11px] text-muted-foreground">
                              {pessoa.email ?? "sem e-mail"}
                            </span>
                          </span>
                        </button>
                      </td>
                      <td className="px-2.5 py-1.5">
                        {empresa ? (
                          <button
                            type="button"
                            onClick={() => setAlvo({ tipo: "empresa", id: empresa.id })}
                            className="max-w-[160px] truncate text-left text-[12px] text-primary hover:underline"
                          >
                            {empresa.nome}
                          </button>
                        ) : (
                          <span className="text-[11.5px] text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="max-w-[150px] truncate px-2.5 py-1.5 text-[12px] text-muted-foreground">
                        {pessoa.cargo ?? "—"}
                      </td>
                      <td className="num whitespace-nowrap px-2.5 py-1.5 text-[12px]">
                        {pessoa.telefone ? formatarTelefone(pessoa.telefone) : "—"}
                      </td>
                      <td className="px-2.5 py-1.5">
                        <span className="flex flex-wrap items-center gap-1">
                          {pessoa.papeis.length === 0 ? (
                            <span className="text-[11px] text-muted-foreground">—</span>
                          ) : (
                            pessoa.papeis.map((papel) => (
                              <Badge key={papel} tom="primary">
                                {ROTULO_PAPEL[papel]}
                              </Badge>
                            ))
                          )}
                        </span>
                      </td>
                      <td className="px-2.5 py-1.5">
                        <CelulaProximaAtividade atividade={proxima} agora={agora} />
                      </td>
                      <td className="px-1 py-1.5 text-right">
                        <button
                          type="button"
                          onClick={() => removerPessoa(pessoa)}
                          disabled={!podeExcluir}
                          aria-label={`Excluir ${pessoa.nome}`}
                          title="Enviar para a lixeira (reversível)"
                          className="rounded p-1 text-muted-foreground hover:bg-danger/15 hover:text-danger disabled:opacity-40"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      ) : empresasFiltradas.length === 0 ? (
        <EmptyState
          icone={<Building2 className="size-6" />}
          titulo={termo ? "Nenhuma empresa encontrada" : "Nenhuma empresa cadastrada"}
          descricao={
            termo
              ? `Nada corresponde a “${busca.trim()}”. A busca ignora acentos e considera CNPJ, setor e cidade.`
              : "Cadastre a primeira empresa no formulário acima e vincule contatos e negócios a ela."
          }
          acao={
            termo ? (
              <button
                type="button"
                onClick={() => setBusca("")}
                className="rounded-md border border-border px-2.5 py-1.5 text-[12px] font-medium hover:bg-accent"
              >
                Limpar busca
              </button>
            ) : (
              <button
                type="button"
                onClick={irParaEmpresas}
                className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1.5 text-[12px] font-semibold text-primary-foreground hover:opacity-90"
              >
                <Plus className="size-3.5" /> Criar empresa
              </button>
            )
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full min-w-[860px] border-collapse text-[12.5px]">
            <thead>
              <tr className="border-b border-border bg-secondary/40 text-[10.5px] uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="px-2.5 py-1.5 text-left font-medium">
                  Empresa
                </th>
                <th scope="col" className="px-2.5 py-1.5 text-left font-medium">
                  CNPJ
                </th>
                <th scope="col" className="px-2.5 py-1.5 text-left font-medium">
                  Setor
                </th>
                <th scope="col" className="px-2.5 py-1.5 text-left font-medium">
                  Cidade/UF
                </th>
                <th scope="col" className="px-2.5 py-1.5 text-right font-medium">
                  Pessoas
                </th>
                <th scope="col" className="px-2.5 py-1.5 text-right font-medium">
                  Negócios abertos
                </th>
                <th scope="col" className="w-9 px-1 py-1.5">
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {empresasFiltradas.map((empresa) => {
                const matriz = empresaPorId(estado, empresa.matrizId);
                const pessoasVinculadas = contagemPessoas.get(empresa.id) ?? 0;
                const negociosAbertos = contagemNegocios.get(empresa.id) ?? 0;
                return (
                  <tr
                    key={empresa.id}
                    className="border-b border-border/60 transition-colors last:border-0 hover:bg-accent/40"
                  >
                    <td className="px-2.5 py-1.5">
                      <button
                        type="button"
                        onClick={() => setAlvo({ tipo: "empresa", id: empresa.id })}
                        className="flex min-w-0 items-center gap-2 text-left"
                      >
                        <EntityAvatar nome={empresa.nome} tamanho="sm" />
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-foreground">
                            {empresa.nome}
                          </span>
                          <span className="block truncate text-[11px] text-muted-foreground">
                            {matriz ? `Filial de ${matriz.nome}` : "Matriz"}
                          </span>
                        </span>
                      </button>
                    </td>
                    <td className="num whitespace-nowrap px-2.5 py-1.5 text-[12px]">
                      {empresa.cnpj ? formatarCnpj(empresa.cnpj) : "—"}
                    </td>
                    <td className="max-w-[140px] truncate px-2.5 py-1.5 text-[12px] text-muted-foreground">
                      {empresa.setor ?? "—"}
                    </td>
                    <td className="whitespace-nowrap px-2.5 py-1.5 text-[12px] text-muted-foreground">
                      {[empresa.cidade, empresa.uf].filter(Boolean).join("/") || "—"}
                    </td>
                    <td className="num px-2.5 py-1.5 text-right text-[12px]">
                      {pessoasVinculadas}
                    </td>
                    <td className="num px-2.5 py-1.5 text-right text-[12px]">
                      <span
                        className={cn(
                          "inline-flex min-w-5 justify-end rounded px-1",
                          negociosAbertos > 0
                            ? "bg-primary/15 font-medium text-primary"
                            : "text-muted-foreground",
                        )}
                      >
                        {negociosAbertos}
                      </span>
                    </td>
                    <td className="px-1 py-1.5 text-right">
                      <button
                        type="button"
                        onClick={() => removerEmpresa(empresa)}
                        disabled={!podeExcluir}
                        aria-label={`Excluir ${empresa.nome}`}
                        title="Enviar para a lixeira (reversível)"
                        className="rounded p-1 text-muted-foreground hover:bg-danger/15 hover:text-danger disabled:opacity-40"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <RecordDrawer alvo={alvo} aoFechar={() => setAlvo(null)} />
    </div>
  );
}
