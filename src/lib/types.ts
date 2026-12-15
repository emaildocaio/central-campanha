export type Regiao =
  | "Metropolitana"
  | "Baixada Fluminense"
  | "Região dos Lagos"
  | "Norte Fluminense"
  | "Noroeste Fluminense"
  | "Serrana"
  | "Médio Paraíba"
  | "Costa Verde"
  | "Centro-Sul";

export interface Municipio {
  id: string;
  nome: string;
  regiao: Regiao;
  eleitorado: number;
  metaVotos: number;
  votosProjetados: number;
  lideres: number;
  /** Votos reais do candidato neste município na eleição estadual de 2022 (TSE). */
  votos2022?: number;
}

export type TipoApoiador = "Liderança" | "Cabo eleitoral" | "Voluntário" | "Doador";
export type StatusApoiador = "Ativo" | "Potencial" | "Inativo";

export interface Apoiador {
  id: string;
  nome: string;
  tipo: TipoApoiador;
  municipio: string;
  regiao: Regiao;
  telefone: string;
  metaVotos: number;
  votosEstimados: number;
  status: StatusApoiador;
  responsavel: string;
  ultimoContato: string;
}

export type TipoEvento =
  | "Comício"
  | "Reunião"
  | "Caminhada"
  | "Carreata"
  | "Entrevista"
  | "Visita"
  | "Live";
export type StatusEvento = "Confirmado" | "Agendado" | "Realizado" | "Cancelado";

export interface Evento {
  id: string;
  titulo: string;
  tipo: TipoEvento;
  inicio: string;
  municipio: string;
  local: string;
  status: StatusEvento;
  publicoEstimado: number;
  responsavel: string;
}

export type TipoReceita =
  | "Pessoa física"
  | "Fundo partidário"
  | "Recurso próprio"
  | "Financiamento coletivo";

export interface Receita {
  id: string;
  data: string;
  origem: string;
  tipo: TipoReceita;
  valor: number;
}

export type CategoriaDespesa =
  | "Material de campanha"
  | "Marketing digital"
  | "Pessoal"
  | "Combustível"
  | "Eventos"
  | "Aluguel"
  | "Outros";
export type StatusDespesa = "Pago" | "Pendente";

export interface Despesa {
  id: string;
  data: string;
  descricao: string;
  categoria: CategoriaDespesa;
  fornecedor: string;
  valor: number;
  status: StatusDespesa;
}

export interface Campanha {
  candidato: string;
  cargo: string;
  partido: string;
  numero: string;
  estado: string;
  dataEleicao: string;
  metaVotos: number;
  limiteGastoTSE: number;
}

// ---------------------------------------------------------------------------
// Plano de Campanha — atribuições (lista mestra de tarefas) e marcos legais.
// Fonte: docs/Plano_Consolidado_Pellizzari_2026.xlsx (aba Atribuições).
// ---------------------------------------------------------------------------

export type FaseCampanha = "Pré-campanha" | "Campanha" | "Prestação / Pós";
export type StatusTarefa = "A fazer" | "Fazendo" | "Feito" | "Bloqueado";
export type PrioridadeTarefa = "Alta" | "Média" | "Baixa";

export interface Tarefa {
  id: string;
  /** Frente de trabalho (ex.: "Captação de recursos", "Redes sociais"). */
  frente: string;
  tarefa: string;
  fase: FaseCampanha;
  responsavel: string;
  /** Prazo em texto livre, como na planilha (ex.: "Até 20/07", "Contínuo"). */
  prazo: string;
  /** Data ISO derivada do prazo, quando há uma data explícita; senão null. */
  prazoData: string | null;
  prioridade: PrioridadeTarefa;
  status: StatusTarefa;
  dependeDe: string | null;
  observacao: string | null;
  /** Anotação do coordenador (João / JP) na planilha. */
  observacaoJP: string | null;
  /** Derivado: tarefa a cargo do partido/contador (fica fora do dia a dia). */
  delegadoPartido: boolean;
  /** Derivado: tarefa que a campanha decidiu não executar. */
  foraEscopo: boolean;
}

export interface MarcoLegal {
  data: string;
  marco: string;
  observacao: string | null;
  /** Prazo fatal / crítico do calendário do TSE. */
  critico: boolean;
}
