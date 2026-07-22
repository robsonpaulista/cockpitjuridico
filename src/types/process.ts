export type ProcessStatus =
  | "novo"
  | "em_analise"
  | "ativo"
  | "aguardando_documentos"
  | "aguardando_decisao"
  | "em_recurso"
  | "suspenso"
  | "acordo"
  | "encerrado_favoravel"
  | "encerrado_desfavoravel"
  | "arquivado";

export type ProcessPriority = "baixa" | "normal" | "alta" | "critica";

export type RiskLevel = "baixo" | "medio" | "alto" | "critico";

export type LossProbability = "remota" | "possivel" | "provavel" | "definida";

export type ConfidentialityLevel = "normal" | "confidencial" | "restrito";
