"use client";

import { useMemo, useState } from "react";
import { ContractForm } from "@/modules/contracts/components/contract-form";
import { ContractImportPanel } from "@/modules/contracts/components/contract-import-panel";
import type { ContractImportDraft } from "@/modules/contracts/utils/parse-contract-text";
import type { Office, Lawyer } from "@/types/office";
import type { Profile } from "@/types/auth";

type NewContractViewProps = {
  offices: Office[];
  lawyers: Lawyer[];
  profiles: Profile[];
  currentUserId?: string;
};

export function NewContractView({
  offices,
  lawyers,
  profiles,
  currentUserId,
}: NewContractViewProps) {
  const [draft, setDraft] = useState<ContractImportDraft | null>(null);
  const [pendingPdf, setPendingPdf] = useState<File | null>(null);
  const [importedOffice, setImportedOffice] = useState<Office | null>(null);
  const [formKey, setFormKey] = useState(0);

  const officesForForm = useMemo(() => {
    if (!importedOffice) return offices;
    if (offices.some((office) => office.id === importedOffice.id)) {
      return offices;
    }
    return [importedOffice, ...offices];
  }, [offices, importedOffice]);

  return (
    <div>
      <ContractImportPanel
        onImported={(nextDraft, file) => {
          setDraft(nextDraft);
          setPendingPdf(file);
          if (nextDraft.resolvedOffice) {
            setImportedOffice({
              id: nextDraft.resolvedOffice.id,
              organization_id: "",
              legal_name: nextDraft.resolvedOffice.legal_name,
              trade_name: nextDraft.resolvedOffice.trade_name,
              cnpj: nextDraft.parties.contractedCnpj,
              email: null,
              phone: null,
              whatsapp: null,
              website: null,
              address: nextDraft.parties.contractedAddress,
              city: nextDraft.parties.contractedCity,
              state: nextDraft.parties.contractedState,
              zip_code: nextDraft.parties.contractedZip,
              contact_name: nextDraft.parties.contractedContact,
              areas: nextDraft.legalArea ? [nextDraft.legalArea] : [],
              status: "active",
              relationship_started_at: null,
              internal_manager_id: null,
              notes: null,
              created_at: "",
              updated_at: "",
            });
          } else {
            setImportedOffice(null);
          }
          setFormKey((value) => value + 1);
        }}
      />
      <ContractForm
        key={formKey}
        offices={officesForForm}
        lawyers={lawyers}
        profiles={profiles}
        currentUserId={currentUserId}
        initialDraft={draft ?? undefined}
        pendingPdf={pendingPdf}
      />
    </div>
  );
}
