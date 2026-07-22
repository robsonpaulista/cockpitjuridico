import { redirect } from "next/navigation";
import { hasSupabaseConfig } from "@/lib/env";
import { canManageUsers } from "@/lib/permissions/roles";
import {
  getCurrentProfile,
  listOrganizationProfiles,
} from "@/modules/auth/queries/profiles";
import { UsersManager } from "@/modules/auth/components/users-manager";
import { ModulePlaceholder } from "@/components/shared/page-header";
import type { Profile } from "@/types/auth";

const DEMO_PROFILE: Profile = {
  id: "00000000-0000-0000-0000-000000000001",
  organization_id: "11111111-1111-1111-1111-111111111111",
  full_name: "Administrador Jurídico",
  email: "admin@legalcockpit.app",
  phone: null,
  avatar_url: null,
  role: "admin_juridico",
  office_id: null,
  lawyer_id: null,
  status: "active",
  last_access_at: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

export default async function UsuariosPage() {
  if (!hasSupabaseConfig()) {
    return (
      <div className="space-y-6">
        <ModulePlaceholder
          title="Usuários"
          description="Convites, papéis e status de acesso."
          phaseHint="Configure as variáveis do Supabase e aplique a migration da Fase 2 para gerenciar usuários reais."
        />
        <UsersManager
          profiles={[DEMO_PROFILE]}
          currentUser={DEMO_PROFILE}
          canManage
        />
      </div>
    );
  }

  const currentUser = await getCurrentProfile();
  if (!currentUser) {
    redirect("/login");
  }

  if (!canManageUsers(currentUser.role)) {
    return (
      <ModulePlaceholder
        title="Usuários"
        description="Acesso restrito."
        phaseHint="Seu perfil não possui permissão para gerenciar usuários."
      />
    );
  }

  const profiles = await listOrganizationProfiles();

  return (
    <UsersManager
      profiles={profiles}
      currentUser={currentUser}
      canManage
    />
  );
}
