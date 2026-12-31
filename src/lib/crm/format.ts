// Formatação e datas — tudo em pt-BR / America/Sao_Paulo (ADR-08).

export const FUSO = "America/Sao_Paulo";

const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 2,
});

const brlCompacto = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});

export function moeda(centavos: number): string {
  return brl.format(centavos / 100);
}

export function moedaCompacta(centavos: number): string {
  return brlCompacto.format(centavos / 100);
}

export function percentual(valor: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((valor / total) * 100);
}

function paraData(iso: string): Date {
  return new Date(iso);
}

export function horaCurta(iso: string): string {
  return paraData(iso).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: FUSO,
  });
}

export function dataCurta(iso: string): string {
  return paraData(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    timeZone: FUSO,
  });
}

export function dataLonga(iso: string): string {
  return paraData(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: FUSO,
  });
}

export function dataHora(iso: string): string {
  return `${dataCurta(iso)} · ${horaCurta(iso)}`;
}

export function chaveDia(iso: string): string {
  const d = paraData(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

export function inicioDoDia(iso: string): Date {
  const d = paraData(iso);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function diferencaEmDias(deIso: string, ateIso: string): number {
  const ms = inicioDoDia(ateIso).getTime() - inicioDoDia(deIso).getTime();
  return Math.round(ms / 86_400_000);
}

export function diferencaEmHoras(deIso: string, ateIso: string): number {
  return (paraData(ateIso).getTime() - paraData(deIso).getTime()) / 3_600_000;
}

export function relativo(iso: string, agoraIso: string): string {
  const horas = diferencaEmHoras(iso, agoraIso);
  const minutos = Math.round(horas * 60);
  if (minutos < 1) return "agora";
  if (minutos < 60) return `${minutos} min`;
  if (horas < 24) return `${Math.round(horas)} h`;
  const dias = Math.round(horas / 24);
  if (dias === 1) return "ontem";
  if (dias < 30) return `${dias} d`;
  const meses = Math.round(dias / 30);
  return `${meses} ${meses === 1 ? "mês" : "meses"}`;
}

export function ehHoje(iso: string, agoraIso: string): boolean {
  return chaveDia(iso) === chaveDia(agoraIso);
}

export function mesReferencia(iso: string): string {
  return paraData(iso).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: FUSO,
  });
}

export function diasUteisRestantes(agoraIso: string): number {
  const d = paraData(agoraIso);
  const ultimoDia = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  let uteis = 0;
  for (let dia = d.getDate(); dia <= ultimoDia; dia += 1) {
    const diaSemana = new Date(d.getFullYear(), d.getMonth(), dia).getDay();
    if (diaSemana !== 0 && diaSemana !== 6) uteis += 1;
  }
  return Math.max(uteis, 1);
}

export function iso(entrada: Date): string {
  return entrada.toISOString();
}

export function somarHoras(isoBase: string, horas: number): string {
  return new Date(paraData(isoBase).getTime() + horas * 3_600_000).toISOString();
}

export function somarDias(isoBase: string, dias: number): string {
  return new Date(paraData(isoBase).getTime() + dias * 86_400_000).toISOString();
}

export function inicioDoMes(isoBase: string): Date {
  const d = paraData(isoBase);
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export function gradeDoMes(isoBase: string): string[] {
  const base = inicioDoMes(isoBase);
  const inicio = new Date(base);
  inicio.setDate(base.getDate() - base.getDay());
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(inicio);
    d.setDate(inicio.getDate() + i);
    return d.toISOString();
  });
}

export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  const primeira = partes[0]?.charAt(0) ?? "?";
  const ultima = partes.length > 1 ? (partes[partes.length - 1]?.charAt(0) ?? "") : "";
  return `${primeira}${ultima}`.toUpperCase();
}
