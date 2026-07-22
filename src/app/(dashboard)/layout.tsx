import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { hasSupabaseConfig } from "@/lib/env";
import { getCurrentProfile } from "@/modules/auth/queries/profiles";
import { countUnreadNotifications } from "@/modules/notifications/queries/notifications";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!hasSupabaseConfig()) {
    return (
      <DashboardShell
        role="admin_juridico"
        userName="Administrador Jurídico"
        userEmail="admin@legalcockpit.app"
        unreadNotifications={0}
      >
        {children}
      </DashboardShell>
    );
  }

  const profile = await getCurrentProfile();

  if (!profile) {
    redirect("/login");
  }

  const unreadNotifications = await countUnreadNotifications();

  return (
    <DashboardShell
      role={profile.role}
      userName={profile.full_name}
      userEmail={profile.email}
      unreadNotifications={unreadNotifications}
    >
      {children}
    </DashboardShell>
  );
}
