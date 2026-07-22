import type { Database, Json } from "@/types/database.types";
import type {
  LegalEvent,
  LegalEventWithRelations,
} from "@/modules/events/types";

type EventRow = Database["public"]["Tables"]["legal_events"]["Row"];

function parseReminders(value: Json | null): number[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is number => typeof item === "number");
}

export function mapEvent(row: EventRow): LegalEvent {
  return {
    id: row.id,
    organization_id: row.organization_id,
    process_id: row.process_id,
    contract_id: row.contract_id,
    title: row.title,
    description: row.description,
    event_type: row.event_type as LegalEvent["event_type"],
    start_at: row.start_at,
    end_at: row.end_at,
    all_day: row.all_day,
    priority: row.priority as LegalEvent["priority"],
    status: row.status as LegalEvent["status"],
    internal_responsible_id: row.internal_responsible_id,
    office_id: row.office_id,
    lawyer_id: row.lawyer_id,
    location: row.location,
    meeting_url: row.meeting_url,
    reminder_settings: parseReminders(row.reminder_settings),
    completed_at: row.completed_at,
    completion_notes: row.completion_notes,
    completed_by: row.completed_by,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function mapEventWithRelations(
  row: EventRow & {
    legal_processes?: {
      id: string;
      title: string;
      process_number: string | null;
    } | null;
    offices?: {
      id: string;
      legal_name: string;
      trade_name: string | null;
    } | null;
  }
): LegalEventWithRelations {
  return {
    ...mapEvent(row),
    process: row.legal_processes ?? null,
    office: row.offices ?? null,
  };
}

export function toIsoDateTime(value: string, allDay?: boolean): string {
  if (allDay && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T12:00:00`).toISOString();
  }
  return new Date(value).toISOString();
}
