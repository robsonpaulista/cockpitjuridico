"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MOBILE_NAV_ITEMS } from "@/lib/constants/navigation";
import { cn } from "@/lib/utils";
import { useSidebar } from "@/components/layout/sidebar-provider";

export function MobileNav() {
  const pathname = usePathname();
  const { setMobileOpen } = useSidebar();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-white/92 px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_30px_rgb(42,48,54,0.08)] backdrop-blur-xl lg:hidden"
      aria-label="Navegação móvel"
    >
      <ul className="grid grid-cols-5 gap-1 py-2">
        {MOBILE_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isMenu = item.href === "/menu";
          const isActive =
            !isMenu &&
            (pathname === item.href || pathname.startsWith(`${item.href}/`));

          if (isMenu) {
            return (
              <li key={item.href}>
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  className={cn(
                    "flex min-h-12 w-full flex-col items-center justify-center gap-1 rounded-2xl px-1 text-[11px] font-semibold transition-all duration-200",
                    "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  )}
                  aria-label="Abrir menu completo"
                >
                  <span className="flex size-9 items-center justify-center rounded-xl bg-muted/80">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span>{item.title}</span>
                </button>
              </li>
            );
          }

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={cn(
                  "flex min-h-12 w-full flex-col items-center justify-center gap-1 rounded-2xl px-1 text-[11px] font-semibold transition-all duration-200",
                  isActive
                    ? "text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                )}
                aria-current={isActive ? "page" : undefined}
              >
                <span
                  className={cn(
                    "flex size-9 items-center justify-center rounded-xl transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-glow"
                      : "bg-muted/80"
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                </span>
                <span>{item.title}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
