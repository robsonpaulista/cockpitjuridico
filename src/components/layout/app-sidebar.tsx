"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import { getNavItemsForRole } from "@/lib/constants/navigation";
import { cn } from "@/lib/utils";
import { AppLogo } from "@/components/brand/app-logo";
import { useSidebar } from "@/components/layout/sidebar-provider";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { UserRole } from "@/types/auth";

type AppSidebarProps = {
  role?: UserRole | null;
};

function NavLinks({
  collapsed,
  onNavigate,
  role,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
  role?: UserRole | null;
}) {
  const pathname = usePathname();
  const items = getNavItemsForRole(role);

  return (
    <nav className="flex flex-1 flex-col gap-1 px-3 py-4" aria-label="Principal">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
              "min-h-11",
              isActive
                ? "bg-primary text-primary-foreground shadow-glow"
                : "text-[#5e6266] hover:bg-accent hover:text-accent-foreground"
            )}
            aria-current={isActive ? "page" : undefined}
          >
            <Icon className="size-5 shrink-0" aria-hidden />
            {!collapsed && <span className="truncate">{item.title}</span>}
            {collapsed && <span className="sr-only">{item.title}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarBrand({ collapsed }: { collapsed: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center px-4 py-5",
        collapsed ? "justify-center px-2" : "px-4"
      )}
    >
      {collapsed ? (
        <Link
          href="/dashboard"
          className="flex size-10 items-center justify-center rounded-2xl bg-primary text-xs font-bold tracking-wide text-primary-foreground shadow-glow"
          aria-label={APP_CONFIG.name}
        >
          LC
        </Link>
      ) : (
        <AppLogo href="/dashboard" size="sm" />
      )}
    </div>
  );
}

export function AppSidebar({ role }: AppSidebarProps) {
  const { collapsed, mobileOpen, setMobileOpen, toggleCollapsed } =
    useSidebar();

  return (
    <>
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden border-r border-border/80 bg-card/95 shadow-soft backdrop-blur-sm transition-all duration-200 lg:flex lg:flex-col",
          collapsed ? "w-[4.5rem]" : "w-64"
        )}
      >
        <SidebarBrand collapsed={collapsed} />
        <Separator />
        <NavLinks collapsed={collapsed} role={role} />
        <div className="border-t border-border p-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-full justify-center gap-2"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
          >
            {collapsed ? (
              <ChevronsRight className="size-4" />
            ) : (
              <>
                <ChevronsLeft className="size-4" />
                <span>Recolher</span>
              </>
            )}
          </Button>
        </div>
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Menu de navegação</SheetTitle>
          </SheetHeader>
          <SidebarBrand collapsed={false} />
          <Separator />
          <NavLinks
            collapsed={false}
            role={role}
            onNavigate={() => setMobileOpen(false)}
          />
        </SheetContent>
      </Sheet>
    </>
  );
}
