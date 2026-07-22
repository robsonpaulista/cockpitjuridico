export type ContractStatus =
  | "rascunho"
  | "em_aprovacao"
  | "ativo"
  | "suspenso"
  | "proximo_vencimento"
  | "encerrado"
  | "rescindido"
  | "cancelado";

export type FeeModel =
  | "valor_fixo"
  | "mensalidade"
  | "por_hora"
  | "por_processo"
  | "por_atividade"
  | "percentual_exito"
  | "hibrido";
