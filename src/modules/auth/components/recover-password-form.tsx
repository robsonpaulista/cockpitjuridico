"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Mail } from "lucide-react";
import { toast } from "sonner";
import { recoverPasswordAction } from "@/modules/auth/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function RecoverPasswordForm() {
  const [email, setEmail] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      const result = await recoverPasswordAction({ email });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message ?? "Verifique seu e-mail.");
    });
  }

  return (
    <div className="w-full rounded-[1.75rem] border border-white/80 bg-white/95 p-6 shadow-[0_18px_50px_-28px_rgba(0,105,192,0.45)] backdrop-blur-sm sm:p-8">
      <div className="mb-7 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">
          Conta
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-[#2f3438]">
          Recuperar senha
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Informe o e-mail da conta para receber o link de redefinição.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email">E-mail</Label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-12 rounded-2xl border-[#dbe2e8] bg-[#f8fafc] pl-11 shadow-none focus-visible:bg-white"
            />
          </div>
        </div>

        <Button
          type="submit"
          size="lg"
          className="h-12 w-full rounded-2xl font-semibold shadow-glow"
          disabled={isPending}
        >
          {isPending ? "Enviando..." : "Enviar link"}
        </Button>

        <Link
          href="/login"
          className="block text-center text-sm font-medium text-primary hover:underline"
        >
          Voltar ao login
        </Link>
      </form>
    </div>
  );
}
