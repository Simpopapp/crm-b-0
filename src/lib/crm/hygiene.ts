// Motor de higiene da Etapa 1 — funções puras, sem estado (PRD §5 / ADR-05).
// Nada entra no store sem passar por aqui.

const CONECTORES = new Set(["de", "da", "do", "das", "dos", "e", "del"]);
const SIGLAS = new Set(["ltda", "me", "eireli", "sa", "s/a", "pj", "pf"]);

const DOMINIOS_DESCARTAVEIS = new Set([
  "mailinator.com",
  "tempmail.com",
  "10minutemail.com",
  "guerrillamail.com",
  "yopmail.com",
  "trashmail.com",
]);

/** Só os dígitos. */
export function apenasDigitos(valor: string): string {
  return valor.replace(/\D+/g, "");
}

/**
 * Normaliza telefone brasileiro para E.164 (+55DDXXXXXXXXX).
 * Reconcilia o nono dígito: `11 8765-4321` e `+55 11 98765-4321` produzem o mesmo resultado.
 */
export function normalizarTelefone(entrada: string): string | null {
  let d = apenasDigitos(entrada);
  if (!d) return null;
  while (d.startsWith("55") && d.length > 11) d = d.slice(2);
  if (d.startsWith("0")) d = d.replace(/^0+/, "");

  if (d.length === 10 || d.length === 11) {
    const ddd = d.slice(0, 2);
    let assinante = d.slice(2);
    if (assinante.length === 8 && /^[6-9]/.test(assinante)) {
      assinante = `9${assinante}`;
    }
    if (assinante.length === 9 && assinante[0] !== "9") {
      assinante = assinante.slice(1);
    }
    return `+55${ddd}${assinante}`;
  }
  if (d.length === 12 || d.length === 13) return `+${d}`;
  return null;
}

/** Chave de deduplicação: 11 dígitos nacionais sem o +55. */
export function chaveTelefone(entrada: string): string | null {
  const e164 = normalizarTelefone(entrada);
  if (!e164) return null;
  return e164.replace(/^\+55/, "");
}

export function formatarTelefone(entrada: string): string {
  const e164 = normalizarTelefone(entrada);
  if (!e164) return entrada;
  const d = e164.replace(/^\+55/, "");
  const ddd = d.slice(0, 2);
  const resto = d.slice(2);
  if (resto.length === 9) return `(${ddd}) ${resto.slice(0, 5)}-${resto.slice(5)}`;
  if (resto.length === 8) return `(${ddd}) ${resto.slice(0, 4)}-${resto.slice(4)}`;
  return entrada;
}

function validarDigitosVerificadores(digitos: string, pesos: number[]): boolean {
  const soma = pesos.reduce((acc, peso, i) => acc + Number(digitos[i]) * peso, 0);
  const resto = soma % 11;
  const dv = resto < 2 ? 0 : 11 - resto;
  return dv === Number(digitos[pesos.length]);
}

export function cpfValido(entrada: string): boolean {
  const d = apenasDigitos(entrada);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const p1 = [10, 9, 8, 7, 6, 5, 4, 3, 2];
  const p2 = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
  return validarDigitosVerificadores(d, p1) && validarDigitosVerificadores(d, p2);
}

export function cnpjValido(entrada: string): boolean {
  const d = apenasDigitos(entrada);
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const p1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const p2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  return validarDigitosVerificadores(d, p1) && validarDigitosVerificadores(d, p2);
}

export function formatarCnpj(entrada: string): string {
  const d = apenasDigitos(entrada);
  if (d.length !== 14) return entrada;
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
}

export function formatarCpf(entrada: string): string {
  const d = apenasDigitos(entrada);
  if (d.length !== 11) return entrada;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

const EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

export function normalizarEmail(entrada: string): string | null {
  const limpo = entrada.trim().toLowerCase();
  if (!EMAIL_RE.test(limpo)) return null;
  const dominio = limpo.split("@")[1] ?? "";
  if (DOMINIOS_DESCARTAVEIS.has(dominio)) return null;
  return limpo;
}

export function emailGenerico(entrada: string): boolean {
  const local = entrada.split("@")[0] ?? "";
  return /^(contato|comercial|info|sac|suporte|vendas|financeiro)$/.test(local);
}

const CEP_POR_REGIAO: { prefixo: string; cidade: string; uf: string }[] = [
  { prefixo: "01", cidade: "São Paulo", uf: "SP" },
  { prefixo: "04", cidade: "São Paulo", uf: "SP" },
  { prefixo: "07", cidade: "Guarulhos", uf: "SP" },
  { prefixo: "13", cidade: "Campinas", uf: "SP" },
  { prefixo: "20", cidade: "Rio de Janeiro", uf: "RJ" },
  { prefixo: "30", cidade: "Belo Horizonte", uf: "MG" },
  { prefixo: "40", cidade: "Salvador", uf: "BA" },
  { prefixo: "50", cidade: "Recife", uf: "PE" },
  { prefixo: "60", cidade: "Fortaleza", uf: "CE" },
  { prefixo: "70", cidade: "Brasília", uf: "DF" },
  { prefixo: "80", cidade: "Curitiba", uf: "PR" },
  { prefixo: "90", cidade: "Porto Alegre", uf: "RS" },
];

export function cepNormalizado(entrada: string): string | null {
  const d = apenasDigitos(entrada);
  return d.length === 8 ? d : null;
}

export function enderecoAproximadoPorCep(entrada: string): { cidade: string; uf: string } | null {
  const cep = cepNormalizado(entrada);
  if (!cep) return null;
  const prefixo = cep.slice(0, 2);
  const faixa = CEP_POR_REGIAO.find((r) => Number(r.prefixo) <= Number(prefixo));
  const candidato =
    CEP_POR_REGIAO.find((r) => r.prefixo === prefixo) ??
    [...CEP_POR_REGIAO].reverse().find((r) => Number(r.prefixo) <= Number(prefixo)) ??
    faixa;
  if (!candidato) return null;
  return { cidade: candidato.cidade, uf: candidato.uf };
}

export function tituloProprio(entrada: string): string {
  return entrada
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((palavra, i) => {
      if (i > 0 && CONECTORES.has(palavra)) return palavra;
      if (SIGLAS.has(palavra)) return palavra.toUpperCase();
      return palavra.charAt(0).toUpperCase() + palavra.slice(1);
    })
    .join(" ");
}

export function normalizarUf(entrada: string): string {
  return entrada.trim().toUpperCase().slice(0, 2);
}

export function capitalizarFrase(entrada: string): string {
  const limpo = entrada.trim();
  return limpo.charAt(0).toUpperCase() + limpo.slice(1);
}

/** Compara nomes sem acento/caixa para busca tolerante. */
export function semAcento(entrada: string): string {
  return entrada
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function contemTexto(alvo: string, consulta: string): boolean {
  return semAcento(alvo).includes(semAcento(consulta));
}

export const PALAVRAS_OPT_OUT = ["sair", "parar", "descadastrar", "cancelar contato"];

export function pedidoDeOptOut(corpo: string): boolean {
  const normalizado = semAcento(corpo).trim();
  return PALAVRAS_OPT_OUT.some((palavra) => normalizado === palavra);
}
