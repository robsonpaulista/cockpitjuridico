"use client";

import { useTransition } from "react";
import { logoutAction } from "@/modules/auth/actions/auth";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";

export function LogoutMenuItem() {
  const [isPending, startTransition] = useTransition();

  return (
    <DropdownMenuItem
      disabled={isPending}
      onClick={() => {
        startTransition(async () => {
          await logoutAction();
        });
      }}
    >
      {isPending ? "Saindo..." : "Sair"}
    </DropdownMenuItem>
  );
}
