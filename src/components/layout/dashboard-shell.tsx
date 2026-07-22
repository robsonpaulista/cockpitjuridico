"use client";

import { SidebarProvider } from "@/components/layout/sidebar-provider";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppTopbar } from "@/components/layout/app-topbar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { useSidebar } from "@/components/layout/sidebar-provider";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/auth";

type DashboardShellProps = {
  children: React.ReactNode;
  role?: UserRole | null;
  userName?: string;
  userEmail?: string;
  unreadNotifications?: number;
};

function DashboardShellInner({
  children,
  role,
  userName,
  userEmail,
  unreadNotifications = 0,
}: DashboardShellProps) {
  const { collapsed } = useSidebar();

  return (
    <div className="min-h-screen bg-transparent">
      <AppSidebar role={role} />
      <div
        className={cn(
          "flex min-h-screen flex-col transition-all duration-200",
          collapsed ? "lg:pl-[4.5rem]" : "lg:pl-64"
        )}
      >
        <AppTopbar
          userName={userName}
          userEmail={userEmail}
          unreadNotifications={unreadNotifications}
        />
        <main className="flex-1 px-4 py-5 pb-28 md:px-6 md:py-6 lg:pb-8">
          {children}
        </main>
      </div>
      <MobileNav />
    </div>
  );
}

export function DashboardShell(props: DashboardShellProps) {
  return (
    <SidebarProvider>
      <DashboardShellInner {...props} />
    </SidebarProvider>
  );
}
