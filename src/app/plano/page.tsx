"use client";

import { useMemo, useState } from "react";
import {
  KanbanSquare,
  CalendarRange,
  LayoutList,
  ListChecks,
  Flag,
  CircleAlert,
  Building2,
  ChevronRight,
} from "lucide-react";
import { Card, KpiCard, PageHeader, Badge } from "@/components/ui";
import {
  TarefaCard,
  frenteMeta,
  STATUS_META,
  TONE_TEXT,
  MarcoIcon,
} from "@/components/plano-shared";
import {
  getTarefas,
  getMarcosLegais,
  getFrentes,
  getResponsaveis,
  getResumoPlano,
  isOperacional,
  ORDEM_STATUS,
} from "@/lib/plano-data";
import { formatData, formatDataCurta, diasAte, formatPct } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { MarcoLegal, StatusTarefa, Tarefa } from "@/lib/types";

type Vista = "kanban" | "calendario" | "lista";

const MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

export default function PlanoPage() {
  const [tarefas, setTarefas] = useState<Tarefa[]>(() => getTarefas());
  const marcos = getMarcosLegais();
  const frentes = getFrentes();
  const responsaveis = getResponsaveis();
  const resumo = useMemo(() => getResumoPlano(), []);

  const [vista, setVista] = useState<Vista>("kanban");
  const [frente, setFrente] = useState("todas");
  const [responsavel, setResponsavel] = useState("todos");
  const [mostrarFora, setMostrarFora] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);

  const filtradas = useMemo(
    () =>
      tarefas.filter(
        (t) =>
          (mostrarFora || isOperacional(t)) &&
          (frente === "todas" || t.frente === frente) &&
          (responsavel === "todos" || t.responsavel === responsavel),
      ),
    [tarefas, frente, responsavel, mostrarFora],
  );

  function moverStatus(id: string, status: StatusTarefa) {
    setTarefas((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
  }

  const selectClass =
    "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none";
  const proximoCritico = resumo.proximosCriticos[0];

  return (
    <div>
      <PageHeader
        title="Plano de Campanha"
        description="Lista mestra de atividades da pré-campanha à eleição — Kanban, calendário legal e lista."
      >
        <div className="flex rounded-lg border border-slate-200 bg-white p-0.5">
          {(
            [
              ["kanban", "Kanban", KanbanSquare],
              ["calendario", "Calendário", CalendarRange],
              ["lista", "Lista", LayoutList],
            ] as const
          ).map(([v, label, Icon]) => (
            <button
              key={v}
              onClick={() => setVista(v)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition",
                vista === v
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-50",
              )}
            >
              <Icon className="size-4" />
              {label}
            </button>
          ))}
        </div>
      </PageHeader>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard
          label="Tarefas no escopo"
          value={resumo.ativas}
          sub={`${resumo.porStatus.Feito} concluída(s) · ${formatPct(resumo.concluidoPct)}`}
          icon={ListChecks}
          tone="blue"
          progress={resumo.concluidoPct}
        />
        <KpiCard
          label="Prioridade alta em aberto"
          value={resumo.alta}
          sub="Exigem atenção imediata"
          icon={CircleAlert}
          tone="rose"
        />
        <KpiCard
          label="Delegado ao partido"
          value={resumo.delegadas}
          sub={`+ ${resumo.foraEscopo} fora do escopo`}
          icon={Building2}
          tone="slate"
        />
        <KpiCard
          label="Próximo prazo crítico"
          value={proximoCritico ? `${proximoCritico.dias}d` : "—"}
          sub={proximoCritico ? proximoCritico.marco : "Nenhum à frente"}
          icon={Flag}
          tone="amber"
        />
      </div>

      {/* Filtros */}
      <Card className="mt-4" bodyClassName="p-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={frente}
            onChange={(e) => setFrente(e.target.value)}
            className={selectClass}
          >
            <option value="todas">Todas as frentes</option>
            {frentes.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
          <select
            value={responsavel}
            onChange={(e) => setResponsavel(e.target.value)}
            className={selectClass}
          >
            <option value="todos">Todos os responsáveis</option>
            {responsaveis.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={mostrarFora}
              onChange={(e) => setMostrarFora(e.target.checked)}
              className="size-4 accent-blue-600"
            />
            Incluir delegadas / fora de escopo
          </label>
          <span className="ml-auto text-xs text-slate-500">
            {filtradas.length} tarefa(s)
          </span>
        </div>
      </Card>

      {vista === "kanban" && (
        <KanbanView
          tarefas={filtradas}
          dragId={dragId}
          onDragStart={setDragId}
          onDrop={moverStatus}
        />
      )}
      {vista === "calendario" && <CalendarioView tarefas={filtradas} marcos={marcos} />}
      {vista === "lista" && <ListaView tarefas={filtradas} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// KANBAN
// ---------------------------------------------------------------------------

function KanbanView({
  tarefas,
  dragId,
  onDragStart,
  onDrop,
}: {
  tarefas: Tarefa[];
  dragId: string | null;
  onDragStart: (id: string | null) => void;
  onDrop: (id: string, status: StatusTarefa) => void;
}) {
  const [sobre, setSobre] = useState<StatusTarefa | null>(null);
  return (
    <div>
      <p className="mt-4 text-xs text-slate-400">
        Arraste os cartões entre as colunas para mudar o status. As alterações são
        locais (protótipo) e não são salvas ao recarregar.
      </p>
      <div className="mt-2 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        {ORDEM_STATUS.map((status) => {
          const col = tarefas.filter((t) => t.status === status);
          const meta = STATUS_META[status];
          return (
            <div
              key={status}
              onDragOver={(e) => {
                e.preventDefault();
                setSobre(status);
              }}
              onDragLeave={() => setSobre((s) => (s === status ? null : s))}
              onDrop={() => {
                if (dragId) onDrop(dragId, status);
                onDragStart(null);
                setSobre(null);
              }}
              className={cn(
                "flex flex-col rounded-xl border bg-slate-50/60 p-2 transition",
                sobre === status
                  ? "border-blue-400 bg-blue-50/60 ring-2 ring-blue-200"
                  : "border-slate-200",
              )}
            >
              <div className="mb-2 flex items-center justify-between px-1.5 py-1">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <span className={cn("size-2 rounded-full", meta.dot)} />
                  {status}
                </span>
                <Badge tone={meta.tone}>{col.length}</Badge>
              </div>
              <div className="flex-1 space-y-2">
                {col.map((t) => (
                  <TarefaCard
                    key={t.id}
                    tarefa={t}
                    draggable
                    onDragStart={() => onDragStart(t.id)}
                  />
                ))}
                {col.length === 0 && (
                  <div className="rounded-lg border border-dashed border-slate-200 py-8 text-center text-xs text-slate-300">
                    Vazio
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// CALENDÁRIO (linha do tempo ancorada nos marcos legais)
// ---------------------------------------------------------------------------

type ItemLinha =
  | { tipo: "marco"; data: string; marco: string; observacao: string | null; critico: boolean }
  | { tipo: "tarefa"; data: string; tarefa: Tarefa };

function CalendarioView({ tarefas, marcos }: { tarefas: Tarefa[]; marcos: MarcoLegal[] }) {
  const comData = tarefas.filter((t) => t.prazoData);
  const semData = tarefas.filter((t) => !t.prazoData);

  const itens: ItemLinha[] = [
    ...marcos.map((m) => ({
      tipo: "marco" as const,
      data: m.data,
      marco: m.marco,
      observacao: m.observacao,
      critico: m.critico,
    })),
    ...comData.map((t) => ({ tipo: "tarefa" as const, data: t.prazoData!, tarefa: t })),
  ].sort((a, b) => a.data.localeCompare(b.data));

  // Agrupa por mês (YYYY-MM)
  const grupos = new Map<string, ItemLinha[]>();
  for (const it of itens) {
    const chave = it.data.slice(0, 7);
    const arr = grupos.get(chave) ?? [];
    arr.push(it);
    grupos.set(chave, arr);
  }

  function rotuloMes(chave: string) {
    const [y, m] = chave.split("-").map(Number);
    return `${MESES[m - 1]} de ${y}`;
  }

  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_260px]">
      <div className="space-y-6">
        {[...grupos.entries()].map(([mes, lista]) => (
          <div key={mes}>
            <h3 className="mb-3 text-sm font-semibold capitalize text-slate-800">
              {rotuloMes(mes)}
            </h3>
            <div className="space-y-2 border-l-2 border-slate-100 pl-4">
              {lista.map((it, i) =>
                it.tipo === "marco" ? (
                  <div
                    key={`m-${i}`}
                    className={cn(
                      "relative rounded-lg border p-3",
                      it.critico
                        ? "border-rose-200 bg-rose-50"
                        : "border-slate-200 bg-slate-50",
                    )}
                  >
                    <span
                      className={cn(
                        "absolute -left-[22px] top-4 size-3 rounded-full ring-2 ring-white",
                        it.critico ? "bg-rose-500" : "bg-slate-400",
                      )}
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <MarcoIcon
                        className={cn(
                          "size-4",
                          it.critico ? "text-rose-600" : "text-slate-500",
                        )}
                      />
                      <span className="text-sm font-semibold text-slate-800">
                        {it.marco}
                      </span>
                      {it.critico && <Badge tone="rose">Prazo crítico</Badge>}
                      <span className="ml-auto text-xs text-slate-400">
                        {formatData(it.data)} · {legendaDias(it.data)}
                      </span>
                    </div>
                    {it.observacao && (
                      <p className="mt-1 text-xs text-slate-500">{it.observacao}</p>
                    )}
                  </div>
                ) : (
                  <div key={`t-${i}`} className="relative">
                    <span className="absolute -left-[19px] top-4 size-2 rounded-full bg-blue-400 ring-2 ring-white" />
                    <TarefaCard tarefa={it.tarefa} />
                  </div>
                ),
              )}
            </div>
          </div>
        ))}
      </div>

      <aside className="lg:sticky lg:top-4 lg:self-start">
        <Card title="Sem data definida" description={`${semData.length} tarefa(s) recorrentes ou de janela`}>
          <ul className="space-y-2">
            {semData.map((t) => {
              const { tone, Icon } = frenteMeta(t.frente);
              return (
                <li key={t.id} className="flex items-start gap-2 text-xs">
                  <Icon className={cn("mt-0.5 size-3.5 shrink-0", TONE_TEXT[tone])} />
                  <span className="text-slate-600">
                    {t.tarefa}
                    <span className="text-slate-400"> · {t.prazo}</span>
                  </span>
                </li>
              );
            })}
            {semData.length === 0 && (
              <li className="text-xs text-slate-400">Nenhuma.</li>
            )}
          </ul>
        </Card>
      </aside>
    </div>
  );
}

function legendaDias(data: string) {
  const d = diasAte(data);
  if (d < 0) return `há ${Math.abs(d)}d`;
  if (d === 0) return "hoje";
  return `em ${d}d`;
}

// ---------------------------------------------------------------------------
// LISTA
// ---------------------------------------------------------------------------

function ListaView({ tarefas }: { tarefas: Tarefa[] }) {
  const grupos = new Map<string, Tarefa[]>();
  for (const t of tarefas) {
    const arr = grupos.get(t.frente) ?? [];
    arr.push(t);
    grupos.set(t.frente, arr);
  }
  return (
    <div className="mt-4 space-y-4">
      {[...grupos.entries()].map(([frente, lista]) => {
        const { tone, Icon } = frenteMeta(frente);
        return (
          <Card key={frente} bodyClassName="p-0">
            <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
              <Icon className="size-4 text-slate-500" />
              <span className="text-sm font-semibold text-slate-800">{frente}</span>
              <Badge tone={tone}>{lista.length}</Badge>
            </div>
            <ul className="divide-y divide-slate-100">
              {lista.map((t) => (
                <li
                  key={t.id}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-sm"
                >
                  <span
                    className={cn("size-2 shrink-0 rounded-full", STATUS_META[t.status].dot)}
                  />
                  <span className="min-w-0 flex-1 text-slate-700">{t.tarefa}</span>
                  <Badge tone="slate">{t.responsavel}</Badge>
                  <span className="w-28 text-right text-xs text-slate-400">
                    {t.prazoData ? formatDataCurta(t.prazoData) : t.prazo}
                  </span>
                  <ChevronRight className="size-4 text-slate-300" />
                </li>
              ))}
            </ul>
          </Card>
        );
      })}
      {tarefas.length === 0 && (
        <Card>
          <p className="py-8 text-center text-sm text-slate-400">
            Nenhuma tarefa com os filtros atuais.
          </p>
        </Card>
      )}
    </div>
  );
}
