import type { Database } from "@/types/database.types";
import type {
  LegalDocument,
  LegalDocumentWithRelations,
} from "@/modules/documents/types";

type DocumentRow = Database["public"]["Tables"]["documents"]["Row"];

export function mapDocument(row: DocumentRow): LegalDocument {
  return {
    id: row.id,
    organization_id: row.organization_id,
    title: row.title,
    description: row.description,
    category: row.category as LegalDocument["category"],
    visibility: row.visibility as LegalDocument["visibility"],
    file_name: row.file_name,
    file_path: row.file_path,
    mime_type: row.mime_type,
    file_size: Number(row.file_size ?? 0),
    checksum: row.checksum,
    version: row.version,
    process_id: row.process_id,
    contract_id: row.contract_id,
    event_id: row.event_id,
    financial_entry_id: row.financial_entry_id,
    office_id: row.office_id,
    tags: row.tags ?? [],
    uploaded_by: row.uploaded_by,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function mapDocumentWithRelations(
  row: DocumentRow & {
    legal_processes?: {
      id: string;
      title: string;
      process_number: string | null;
    } | null;
    contracts?: {
      id: string;
      title: string;
      contract_number: string;
    } | null;
    offices?: {
      id: string;
      legal_name: string;
      trade_name: string | null;
    } | null;
  }
): LegalDocumentWithRelations {
  return {
    ...mapDocument(row),
    process: row.legal_processes ?? null,
    contract: row.contracts ?? null,
    office: row.offices ?? null,
  };
}

export function parseTags(value?: string): string[] {
  if (!value?.trim()) return [];
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 20);
}

export function sanitizeFileName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 180);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
