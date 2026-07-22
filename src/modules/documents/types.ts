export type DocumentCategory =
  | "peticao"
  | "contrato"
  | "aditivo"
  | "procuracao"
  | "sentenca"
  | "acordao"
  | "despacho"
  | "comprovante"
  | "nota_fiscal"
  | "parecer"
  | "correspondencia"
  | "outro";

export type DocumentVisibility = "interno" | "compartilhado" | "restrito";

export type LegalDocument = {
  id: string;
  organization_id: string;
  title: string;
  description: string | null;
  category: DocumentCategory;
  visibility: DocumentVisibility;
  file_name: string;
  file_path: string;
  mime_type: string;
  file_size: number;
  checksum: string | null;
  version: number;
  process_id: string | null;
  contract_id: string | null;
  event_id: string | null;
  financial_entry_id: string | null;
  office_id: string | null;
  tags: string[];
  uploaded_by: string | null;
  created_at: string;
  updated_at: string;
};

export type LegalDocumentWithRelations = LegalDocument & {
  process?: { id: string; title: string; process_number: string | null } | null;
  contract?: { id: string; title: string; contract_number: string } | null;
  office?: { id: string; legal_name: string; trade_name: string | null } | null;
};

export const DOCUMENT_CATEGORY_LABELS: Record<DocumentCategory, string> = {
  peticao: "Petição",
  contrato: "Contrato",
  aditivo: "Aditivo",
  procuracao: "Procuração",
  sentenca: "Sentença",
  acordao: "Acórdão",
  despacho: "Despacho",
  comprovante: "Comprovante",
  nota_fiscal: "Nota fiscal",
  parecer: "Parecer",
  correspondencia: "Correspondência",
  outro: "Outro",
};

export const DOCUMENT_VISIBILITY_LABELS: Record<DocumentVisibility, string> = {
  interno: "Interno",
  compartilhado: "Compartilhado",
  restrito: "Restrito",
};

export const DOCUMENTS_BUCKET = "legal-documents";
export const MAX_DOCUMENT_SIZE_BYTES = 25 * 1024 * 1024;

export const ALLOWED_DOCUMENT_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "image/jpeg",
  "image/png",
  "image/webp",
  "text/plain",
] as const;
