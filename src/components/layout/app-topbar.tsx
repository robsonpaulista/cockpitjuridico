"use client";

import Link from "next/link";
import { Bell, Menu, Search } from "lucide-react";
import { AppLogo } from "@/components/brand/app-logo";
import { useSidebar } from "@/components/layout/sidebar-provider";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { LogoutMenuItem } from "@/modules/auth/components/logout-menu-item";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type AppTopbarProps = {
  userName?: string;
  userEmail?: string;
  unreadNotifications?: number;
};

export function AppTopbar({
  userName = "Usuário",
  userEmail = "usuario@empresa.com",
  unreadNotifications = 0,
}: AppTopbarProps) {
  const { toggleMobileOpen } = useSidebar();
  const initials = userName
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  const badgeCount =
    unreadNotifications > 99 ? "99+" : String(unreadNotifications);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-white/60 bg-white/75 px-4 shadow-[0_8px_24px_rgb(42,48,54,0.04)] backdrop-blur-xl md:px-6">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="shrink-0 lg:hidden"
        onClick={toggleMobileOpen}
        aria-label="Abrir menu"
      >
        <Menu className="size-5" />
      </Button>

      <div className="min-w-0 flex-1 md:max-w-[160px] md:flex-none lg:hidden">
        <AppLogo href="/dashboard" size="sm" />
      </div>

      <div className="relative mx-auto hidden w-full max-w-md md:block lg:mx-auto">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          placeholder="Pesquisar processos, contratos, partes..."
          className="h-11 rounded-2xl border-border/80 bg-card pl-10 shadow-raised"
          aria-label="Pesquisa global"
          disabled
        />
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="relative md:hidden"
          aria-label="Pesquisar"
        >
          <Search className="size-5" />
        </Button>

        <Link
          href="/notificacoes"
          className={cn(
            buttonVariants({ variant: "ghost", size: "icon" }),
            "relative"
          )}
          aria-label="Notificações"
        >
          <Bell className="size-5" />
          {unreadNotifications > 0 ? (
            <Badge className="absolute -top-0.5 -right-0.5 size-5 justify-center rounded-full p-0 text-[10px]">
              {badgeCount}
            </Badge>
          ) : null}
        </Link>

        <DropdownMenu>
          <DropdownMenuTrigger
            className="inline-flex h-11 items-center gap-2 rounded-xl px-2 text-sm font-medium transition-colors hover:bg-muted"
            aria-label="Menu do perfil"
          >
            <Avatar className="size-8 ring-2 ring-primary/15">
              <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                {initials || "LC"}
              </AvatarFallback>
            </Avatar>
            <span className="hidden max-w-[140px] truncate text-sm font-medium md:inline">
              {userName}
            </span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel>
                <div className="flex flex-col gap-0.5">
                  <span>{userName}</span>
                  <span className="text-xs font-normal text-muted-foreground">
                    {userEmail}
                  </span>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem>
              <Link href="/notificacoes" className="w-full">
                Notificações
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem>
              <Link href="/configuracoes" className="w-full">
                Preferências
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <LogoutMenuItem />
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
