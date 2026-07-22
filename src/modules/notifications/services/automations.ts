import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { format } from "date-fns";
import type { NotificationType } from "@/modules/notifications/types";

type AutomationResult = {
  created: number;
  scanned: {
    overdueEvents: number;
    upcomingEvents: number;
    expiringContracts: number;
    overduePayments: number;
  };
};

type Recipient = {
  id: string;
  organization_id: string;
  role: string;
  prefs: {
    in_app_enabled: boolean;
    prazo_vencido: boolean;
    prazo_proximo: boolean;
    contrato_vencendo: boolean;
    pagamento_vencido: boolean;
  };
};

type PendingNotification = {
  organization_id: string;
  user_id: string;
  notification_type: NotificationType;
  title: string;
  body: string;
  href: string;
  entity_type: string;
  entity_id: string;
  dedupe_key: string;
};

function todayKey(): string {
  return format(new Date(), "yyyy-MM-dd");
}

function wantsType(
  recipient: Recipient,
  type: NotificationType
): boolean {
  if (!recipient.prefs.in_app_enabled) return false;
  if (type === "prazo_vencido") return recipient.prefs.prazo_vencido;
  if (type === "prazo_proximo") return recipient.prefs.prazo_proximo;
  if (type === "contrato_vencendo") return recipient.prefs.contrato_vencendo;
  if (type === "pagamento_vencido") return recipient.prefs.pagamento_vencido;
  return true;
}

function isManager(role: string): boolean {
  return ["superadmin", "admin_juridico", "gestor_juridico"].includes(role);
}

function isFinancialRole(role: string): boolean {
  return isManager(role) || role === "financeiro";
}

export async function runNotificationAutomations(): Promise<AutomationResult> {
  const admin = createAdminClient();

  await Promise.all([
    admin.rpc("mark_overdue_events"),
    admin.rpc("mark_overdue_financial_entries"),
    admin.rpc("mark_expiring_contracts"),
  ]);

  const day = todayKey();
  const now = new Date();
  const in7Days = new Date();
  in7Days.setDate(in7Days.getDate() + 7);

  const [
    profilesRes,
    prefsRes,
    overdueEventsRes,
    upcomingEventsRes,
    expiringContractsRes,
    overduePaymentsRes,
  ] = await Promise.all([
    admin
      .from("profiles")
      .select("id, organization_id, role")
      .eq("status", "active")
      .is("deleted_at", null),
    admin.from("notification_preferences").select("*"),
    admin
      .from("legal_events")
      .select("id, organization_id, title, start_at, internal_responsible_id")
      .eq("status", "vencido")
      .is("deleted_at", null)
      .limit(300),
    admin
      .from("legal_events")
      .select("id, organization_id, title, start_at, internal_responsible_id")
      .in("status", ["pendente", "em_andamento"])
      .gte("start_at", now.toISOString())
      .lte("start_at", in7Days.toISOString())
      .is("deleted_at", null)
      .limit(300),
    admin
      .from("contracts")
      .select(
        "id, organization_id, title, ends_at, legal_responsible_id, status"
      )
      .in("status", ["ativo", "proximo_vencimento"])
      .not("ends_at", "is", null)
      .lte("ends_at", in7Days.toISOString().slice(0, 10))
      .gte("ends_at", now.toISOString().slice(0, 10))
      .is("deleted_at", null)
      .limit(300),
    admin
      .from("financial_entries")
      .select("id, organization_id, amount, due_at, entry_type")
      .eq("status", "vencido")
      .is("deleted_at", null)
      .limit(300),
  ]);

  const prefsByUser = new Map(
    (prefsRes.data ?? []).map((pref) => [pref.user_id, pref])
  );

  const recipientsByOrg = new Map<string, Recipient[]>();
  for (const profile of profilesRes.data ?? []) {
    const prefs = prefsByUser.get(profile.id);
    const recipient: Recipient = {
      id: profile.id,
      organization_id: profile.organization_id,
      role: profile.role,
      prefs: {
        in_app_enabled: prefs?.in_app_enabled ?? true,
        prazo_vencido: prefs?.prazo_vencido ?? true,
        prazo_proximo: prefs?.prazo_proximo ?? true,
        contrato_vencendo: prefs?.contrato_vencendo ?? true,
        pagamento_vencido: prefs?.pagamento_vencido ?? true,
      },
    };
    const list = recipientsByOrg.get(profile.organization_id) ?? [];
    list.push(recipient);
    recipientsByOrg.set(profile.organization_id, list);
  }

  const pending: PendingNotification[] = [];

  function pushForRecipients(
    organizationId: string,
    type: NotificationType,
    candidates: Recipient[],
    payload: Omit<PendingNotification, "organization_id" | "user_id" | "notification_type">
  ) {
    for (const recipient of candidates) {
      if (!wantsType(recipient, type)) continue;
      pending.push({
        organization_id: organizationId,
        user_id: recipient.id,
        notification_type: type,
        ...payload,
      });
    }
  }

  for (const event of overdueEventsRes.data ?? []) {
    const orgRecipients = recipientsByOrg.get(event.organization_id) ?? [];
    const targets = orgRecipients.filter(
      (r) =>
        isManager(r.role) ||
        r.id === event.internal_responsible_id ||
        r.role === "operador_juridico"
    );
    pushForRecipients(event.organization_id, "prazo_vencido", targets, {
      title: `Prazo vencido: ${event.title}`,
      body: `Venceu em ${format(new Date(event.start_at), "dd/MM/yyyy HH:mm")}.`,
      href: `/agenda/${event.id}`,
      entity_type: "legal_event",
      entity_id: event.id,
      dedupe_key: `prazo_vencido:${event.id}:${day}`,
    });
  }

  for (const event of upcomingEventsRes.data ?? []) {
    const orgRecipients = recipientsByOrg.get(event.organization_id) ?? [];
    const targets = orgRecipients.filter(
      (r) =>
        isManager(r.role) ||
        r.id === event.internal_responsible_id ||
        r.role === "operador_juridico"
    );
    pushForRecipients(event.organization_id, "prazo_proximo", targets, {
      title: `Prazo próximo: ${event.title}`,
      body: `Agendado para ${format(new Date(event.start_at), "dd/MM/yyyy HH:mm")}.`,
      href: `/agenda/${event.id}`,
      entity_type: "legal_event",
      entity_id: event.id,
      dedupe_key: `prazo_proximo:${event.id}:${day}`,
    });
  }

  for (const contract of expiringContractsRes.data ?? []) {
    const orgRecipients = recipientsByOrg.get(contract.organization_id) ?? [];
    const targets = orgRecipients.filter(
      (r) => isManager(r.role) || r.id === contract.legal_responsible_id
    );
    pushForRecipients(contract.organization_id, "contrato_vencendo", targets, {
      title: `Contrato a vencer: ${contract.title}`,
      body: contract.ends_at
        ? `Vence em ${format(new Date(contract.ends_at), "dd/MM/yyyy")}.`
        : "Sem data de término.",
      href: `/contratos/${contract.id}`,
      entity_type: "contract",
      entity_id: contract.id,
      dedupe_key: `contrato_vencendo:${contract.id}:${day}`,
    });
  }

  for (const entry of overduePaymentsRes.data ?? []) {
    const orgRecipients = recipientsByOrg.get(entry.organization_id) ?? [];
    const targets = orgRecipients.filter((r) => isFinancialRole(r.role));
    pushForRecipients(entry.organization_id, "pagamento_vencido", targets, {
      title: "Pagamento vencido",
      body: `Lançamento de ${Number(entry.amount).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
      })} venceu em ${format(new Date(entry.due_at), "dd/MM/yyyy")}.`,
      href: `/financeiro/${entry.id}`,
      entity_type: "financial_entry",
      entity_id: entry.id,
      dedupe_key: `pagamento_vencido:${entry.id}:${day}`,
    });
  }

  let created = 0;
  const chunkSize = 100;
  for (let i = 0; i < pending.length; i += chunkSize) {
    const chunk = pending.slice(i, i + chunkSize);
    const { data, error } = await admin
      .from("notifications")
      .upsert(chunk, {
        onConflict: "user_id,dedupe_key",
        ignoreDuplicates: true,
      })
      .select("id");

    if (!error) {
      created += data?.length ?? 0;
    }
  }

  return {
    created,
    scanned: {
      overdueEvents: overdueEventsRes.data?.length ?? 0,
      upcomingEvents: upcomingEventsRes.data?.length ?? 0,
      expiringContracts: expiringContractsRes.data?.length ?? 0,
      overduePayments: overduePaymentsRes.data?.length ?? 0,
    },
  };
}
