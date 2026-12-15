import { diasAte } from "./format";
import type { MarcoLegal, StatusTarefa, Tarefa } from "./types";
import atribuicoesRaw from "@/data/plano/atribuicoes.json";
import marcosRaw from "@/data/plano/marcos-legais.json";

// ---------------------------------------------------------------------------
// Fonte de dados do Plano de Campanha. Hoje lê os JSON extraídos da planilha
// docs/Plano_Consolidado_Pellizzari_2026.xlsx. Trocar por consultas ao
// Supabase quando a edição colaborativa entrar (ver README).
// ---------------------------------------------------------------------------

/** Normaliza pequenas divergências de responsável vindas da planilha. */
function normResponsavel(r: string): string {
  if (r === "Digital") return "Digital/Redes";
  return r;
}

const tarefas: Tarefa[] = (atribuicoesRaw as Tarefa[]).map((t) => ({
  ...t,
  responsavel: normResponsavel(t.responsavel),
}));

const marcos: MarcoLegal[] = (marcosRaw as MarcoLegal[])
  .slice()
  .sort((a, b) => a.data.localeCompare(b.data));

export const ORDEM_STATUS: StatusTarefa[] = ["A fazer", "Fazendo", "Feito", "Bloqueado"];
export const ORDEM_FASE = ["Pré-campanha", "Campanha", "Prestação / Pós"] as const;
export const ORDEM_PRIORIDADE = ["Alta", "Média", "Baixa"] as const;

export function getTarefas(): Tarefa[] {
  return tarefas;
}

export function getMarcosLegais(): MarcoLegal[] {
  return marcos;
}

/** Frentes de trabalho distintas, na ordem em que aparecem na planilha. */
export function getFrentes(): string[] {
  const vistas = new Set<string>();
  const ordem: string[] = [];
  for (const t of tarefas) {
    if (!vistas.has(t.frente)) {
      vistas.add(t.frente);
      ordem.push(t.frente);
    }
  }
  return ordem;
}

/** Responsáveis distintos (já normalizados), em ordem alfabética. */
export function getResponsaveis(): string[] {
  return [...new Set(tarefas.map((t) => t.responsavel))].sort((a, b) =>
    a.localeCompare(b, "pt-BR"),
  );
}

export interface ResumoPlano {
  total: number;
  ativas: number;
  porStatus: Record<StatusTarefa, number>;
  concluidoPct: number;
  delegadas: number;
  foraEscopo: number;
  alta: number;
  /** Marcos críticos ainda à frente, ordenados por proximidade. */
  proximosCriticos: (MarcoLegal & { dias: number })[];
  /** Tarefas com data futura vencendo nos próximos 14 dias (no escopo). */
  vencendo: Tarefa[];
}

/** Considera "ativa" a tarefa que faz parte do dia a dia operacional. */
export function isOperacional(t: Tarefa): boolean {
  return !t.delegadoPartido && !t.foraEscopo;
}

export function getResumoPlano(): ResumoPlano {
  const porStatus: Record<StatusTarefa, number> = {
    "A fazer": 0,
    Fazendo: 0,
    Feito: 0,
    Bloqueado: 0,
  };
  for (const t of tarefas) porStatus[t.status] += 1;

  const ativas = tarefas.filter(isOperacional);
  const feitas = ativas.filter((t) => t.status === "Feito").length;
  const concluidoPct = ativas.length ? feitas / ativas.length : 0;

  const proximosCriticos = marcos
    .filter((m) => m.critico && diasAte(m.data) >= 0)
    .map((m) => ({ ...m, dias: diasAte(m.data) }))
    .sort((a, b) => a.dias - b.dias);

  const vencendo = tarefas
    .filter((t) => {
      if (!isOperacional(t) || t.status === "Feito" || !t.prazoData) return false;
      const d = diasAte(t.prazoData);
      return d >= 0 && d <= 14;
    })
    .sort((a, b) => diasAte(a.prazoData!) - diasAte(b.prazoData!));

  return {
    total: tarefas.length,
    ativas: ativas.length,
    porStatus,
    concluidoPct,
    delegadas: tarefas.filter((t) => t.delegadoPartido).length,
    foraEscopo: tarefas.filter((t) => t.foraEscopo).length,
    alta: ativas.filter((t) => t.prioridade === "Alta" && t.status !== "Feito").length,
    proximosCriticos,
    vencendo,
  };
}
