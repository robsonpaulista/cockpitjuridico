import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Briefcase,
  CalendarDays,
  FileText,
  Building2,
  Scale,
  Wallet,
  FolderOpen,
  BarChart3,
  Users,
  ScrollText,
  Plug,
  Settings,
  Menu,
} from "lucide-react";
import type { UserRole } from "@/types/auth";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  roles?: UserRole[];
};

export const SIDEBAR_NAV_ITEMS: NavItem[] = [
  {
    title: "Visão geral",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Processos",
    href: "/processos",
    icon: Briefcase,
  },
  {
    title: "Agenda e prazos",
    href: "/agenda",
    icon: CalendarDays,
  },
  {
    title: "Contratos",
    href: "/contratos",
    icon: FileText,
  },
  {
    title: "Escritórios",
    href: "/escritorios",
    icon: Building2,
  },
  {
    title: "Advogados",
    href: "/advogados",
    icon: Scale,
  },
  {
    title: "Financeiro",
    href: "/financeiro",
    icon: Wallet,
    roles: [
      "superadmin",
      "admin_juridico",
      "gestor_juridico",
      "financeiro",
    ],
  },
  {
    title: "Documentos",
    href: "/documentos",
    icon: FolderOpen,
  },
  {
    title: "Relatórios",
    href: "/relatorios",
    icon: BarChart3,
    roles: [
      "superadmin",
      "admin_juridico",
      "gestor_juridico",
      "financeiro",
    ],
  },
  {
    title: "Usuários",
    href: "/usuarios",
    icon: Users,
    roles: ["superadmin", "admin_juridico"],
  },
  {
    title: "Auditoria",
    href: "/auditoria",
    icon: ScrollText,
    roles: ["superadmin", "admin_juridico"],
  },
  {
    title: "Integrações",
    href: "/integracoes",
    icon: Plug,
    roles: ["superadmin", "admin_juridico"],
  },
  {
    title: "Configurações",
    href: "/configuracoes",
    icon: Settings,
  },
];

export const MOBILE_NAV_ITEMS: NavItem[] = [
  {
    title: "Início",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Processos",
    href: "/processos",
    icon: Briefcase,
  },
  {
    title: "Agenda",
    href: "/agenda",
    icon: CalendarDays,
  },
  {
    title: "Contratos",
    href: "/contratos",
    icon: FileText,
  },
  {
    title: "Menu",
    href: "/menu",
    icon: Menu,
  },
];

export function getNavItemsForRole(role?: UserRole | null): NavItem[] {
  if (!role) {
    return SIDEBAR_NAV_ITEMS;
  }

  return SIDEBAR_NAV_ITEMS.filter(
    (item) => !item.roles || item.roles.includes(role)
  );
}
