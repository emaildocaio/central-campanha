import {
  Scale,
  Target,
  Wallet,
  Megaphone,
  Share2,
  Handshake,
  Users,
  Footprints,
  FileText,
  Flag,
  ClipboardCheck,
  Building2,
  Clock,
  Link2,
  Landmark,
  type LucideIcon,
} from "lucide-react";
import type { Tone } from "@/components/ui";
import { Badge } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatDataCurta, diasAte } from "@/lib/format";
import type { PrioridadeTarefa, StatusTarefa, Tarefa } from "@/lib/types";

export interface FrenteMeta {
  tone: Tone;
  Icon: LucideIcon;
}

/** Cor + ícone por frente de trabalho. Fallback slate/Building2. */
export const FRENTE_META: Record<string, FrenteMeta> = {
  "Formalização da candidatura": { tone: "violet", Icon: Scale },
  "Estratégia & meta de votos": { tone: "blue", Icon: Target },
  "Captação de recursos": { tone: "emerald", Icon: Wallet },
  Comunicação: { tone: "amber", Icon: Megaphone },
  "Redes sociais": { tone: "rose", Icon: Share2 },
  "Dobradas com parceiros": { tone: "violet", Icon: Handshake },
  "Reuniões e lideranças": { tone: "blue", Icon: Users },
  "Campanha na rua": { tone: "emerald", Icon: Footprints },
  "Panfletagem e material de rua": { tone: "amber", Icon: FileText },
  "Dia da eleição": { tone: "rose", Icon: Flag },
  "Prestação de contas": { tone: "slate", Icon: ClipboardCheck },
  "Gestão e apoio": { tone: "slate", Icon: Building2 },
};

export function frenteMeta(frente: string): FrenteMeta {
  return FRENTE_META[frente] ?? { tone: "slate", Icon: Building2 };
}

export const STATUS_META: Record<StatusTarefa, { tone: Tone; dot: string }> = {
  "A fazer": { tone: "slate", dot: "bg-slate-400" },
  Fazendo: { tone: "blue", dot: "bg-blue-500" },
  Feito: { tone: "emerald", dot: "bg-emerald-500" },
  Bloqueado: { tone: "rose", dot: "bg-rose-500" },
};

export const PRIO_TONE: Record<PrioridadeTarefa, Tone> = {
  Alta: "rose",
  Média: "amber",
  Baixa: "slate",
};

const TONE_BORDER: Record<Tone, string> = {
  blue: "border-l-blue-500",
  emerald: "border-l-emerald-500",
  amber: "border-l-amber-500",
  rose: "border-l-rose-500",
  violet: "border-l-violet-500",
  slate: "border-l-slate-400",
};

/** Classe de cor de texto por tom (estática, para o Tailwind gerar). */
export const TONE_TEXT: Record<Tone, string> = {
  blue: "text-blue-500",
  emerald: "text-emerald-500",
  amber: "text-amber-500",
  rose: "text-rose-500",
  violet: "text-violet-500",
  slate: "text-slate-500",
};

/** Etiqueta de prazo: data com contagem regressiva, ou texto livre da planilha. */
export function PrazoTag({ tarefa }: { tarefa: Tarefa }) {
  if (tarefa.prazoData && tarefa.status !== "Feito") {
    const d = diasAte(tarefa.prazoData);
    const tone: Tone = d < 0 ? "rose" : d <= 7 ? "amber" : "slate";
    const texto =
      d < 0
        ? `${formatDataCurta(tarefa.prazoData)} · atrasada`
        : d === 0
          ? `${formatDataCurta(tarefa.prazoData)} · hoje`
          : `${formatDataCurta(tarefa.prazoData)} · ${d}d`;
    return (
      <Badge tone={tone}>
        <Clock className="mr-1 size-3" />
        {texto}
      </Badge>
    );
  }
  return (
    <Badge tone="slate">
      <Clock className="mr-1 size-3" />
      {tarefa.prazo || "Sem prazo"}
    </Badge>
  );
}

/** Cartão de tarefa usado no Kanban e na Lista. */
export function TarefaCard({
  tarefa,
  draggable = false,
  onDragStart,
  className,
}: {
  tarefa: Tarefa;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  className?: string;
}) {
  const { tone, Icon } = frenteMeta(tarefa.frente);
  const foraDoDia = tarefa.delegadoPartido || tarefa.foraEscopo;
  return (
    <article
      draggable={draggable}
      onDragStart={onDragStart}
      className={cn(
        "rounded-lg border border-slate-200 border-l-4 bg-white p-3 shadow-sm",
        TONE_BORDER[tone],
        draggable && "cursor-grab active:cursor-grabbing",
        foraDoDia && "opacity-70",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
          <Icon className="size-3.5" />
          {tarefa.frente}
        </span>
        <Badge tone={PRIO_TONE[tarefa.prioridade]}>{tarefa.prioridade}</Badge>
      </div>

      <p className="mt-1.5 text-sm font-medium leading-snug text-slate-800">
        {tarefa.tarefa}
      </p>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <PrazoTag tarefa={tarefa} />
        <Badge tone="slate">{tarefa.responsavel}</Badge>
        {tarefa.dependeDe && (
          <Badge tone="violet">
            <Link2 className="mr-1 size-3" />
            {tarefa.dependeDe}
          </Badge>
        )}
        {tarefa.delegadoPartido && <Badge tone="blue">Partido/contador</Badge>}
        {tarefa.foraEscopo && <Badge tone="slate">Fora do escopo</Badge>}
      </div>

      {tarefa.observacao && (
        <p className="mt-2 text-[11px] leading-snug text-slate-400">{tarefa.observacao}</p>
      )}
    </article>
  );
}

/** Ícone/rótulo compartilhado para marcos legais na timeline. */
export const MarcoIcon = Landmark;
