// Importador CSV da Etapa 1 — parser próprio, sem dependência (PRD §5.7).

export interface LinhaImportada {
  nome: string;
  telefone?: string;
  email?: string;
  empresa?: string;
  cnpj?: string;
  cargo?: string;
}

export interface PreviaImportacao {
  cabecalhos: string[];
  linhas: LinhaImportada[];
  invalidas: number;
  duplicadas: number;
  total: number;
}

const ALIASES: Record<keyof LinhaImportada, string[]> = {
  nome: ["nome", "name", "contato", "cliente", "pessoa"],
  telefone: ["telefone", "phone", "celular", "whatsapp", "fone", "tel"],
  email: ["email", "e-mail", "mail"],
  empresa: ["empresa", "company", "organizacao", "organização", "conta"],
  cnpj: ["cnpj", "documento"],
  cargo: ["cargo", "cargo/funcao", "funcao", "função", "title", "posicao"],
};

function detectarDelimitador(linha: string): string {
  const candidatos = [",", ";", "\t"];
  let melhor = ",";
  let maior = 0;
  for (const candidato of candidatos) {
    const total = linha.split(candidato).length;
    if (total > maior) {
      maior = total;
      melhor = candidato;
    }
  }
  return melhor;
}

function dividirLinha(linha: string, delimitador: string): string[] {
  const saida: string[] = [];
  let atual = "";
  let entreAspas = false;
  for (let i = 0; i < linha.length; i += 1) {
    const caractere = linha[i];
    if (caractere === '"') {
      if (entreAspas && linha[i + 1] === '"') {
        atual += '"';
        i += 1;
      } else {
        entreAspas = !entreAspas;
      }
      continue;
    }
    if (caractere === delimitador && !entreAspas) {
      saida.push(atual.trim());
      atual = "";
      continue;
    }
    atual += caractere;
  }
  saida.push(atual.trim());
  return saida;
}

function mapearCabecalho(cabecalho: string): keyof LinhaImportada | null {
  const limpo = cabecalho
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
  for (const [campo, apelidos] of Object.entries(ALIASES)) {
    if (apelidos.some((apelido) => limpo === apelido || limpo.startsWith(apelido))) {
      return campo as keyof LinhaImportada;
    }
  }
  return null;
}

export function analisarCsv(texto: string): PreviaImportacao {
  const linhas = texto
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const primeira = linhas[0] ?? "";
  const delimitador = detectarDelimitador(primeira);
  const cabecalhos = dividirLinha(primeira, delimitador);
  const mapa = cabecalhos.map(mapearCabecalho);

  const resultado: LinhaImportada[] = [];
  let invalidas = 0;

  for (const linha of linhas.slice(1)) {
    const colunas = dividirLinha(linha, delimitador);
    const registro: Partial<LinhaImportada> = {};
    colunas.forEach((valor, indice) => {
      const campo = mapa[indice];
      if (!campo || !valor) return;
      registro[campo] = valor;
    });
    if (!registro.nome || registro.nome.length < 2) {
      invalidas += 1;
      continue;
    }
    resultado.push(registro as LinhaImportada);
  }

  return {
    cabecalhos,
    linhas: resultado,
    invalidas,
    duplicadas: 0,
    total: linhas.length - 1,
  };
}
