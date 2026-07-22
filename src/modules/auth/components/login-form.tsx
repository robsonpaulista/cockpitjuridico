"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import { toast } from "sonner";
import { loginAction } from "@/modules/auth/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo") || "/dashboard";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      const result = await loginAction({ email, password });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(result.message ?? "Login realizado.");
      router.replace(redirectTo.startsWith("/") ? redirectTo : "/dashboard");
      router.refresh();
    });
  }

  return (
    <div className="w-full rounded-[1.75rem] border border-white/80 bg-white/95 p-6 shadow-[0_18px_50px_-28px_rgba(0,105,192,0.45)] backdrop-blur-sm sm:p-8">
      <div className="mb-7 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">
          Login
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-[#2f3438]">
          Bem-vindo de volta
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Entre com suas credenciais para continuar o acompanhamento jurídico da
          organização.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email" className="text-[#5e6266]">
            E-mail
          </Label>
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
              placeholder="seu.email@empresa.com"
              className="h-12 rounded-2xl border-[#dbe2e8] bg-[#f8fafc] pl-11 text-[15px] shadow-none focus-visible:bg-white"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="password" className="text-[#5e6266]">
            Senha
          </Label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              className="h-12 rounded-2xl border-[#dbe2e8] bg-[#f8fafc] pr-11 pl-11 text-[15px] shadow-none focus-visible:bg-white"
            />
            <button
              type="button"
              onClick={() => setShowPassword((current) => !current)}
              className="absolute top-1/2 right-3.5 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
              aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden />
              ) : (
                <Eye className="size-4" aria-hidden />
              )}
            </button>
          </div>
          <div className="flex justify-end">
            <Link
              href="/recuperar-senha"
              className="text-sm font-medium text-primary hover:underline"
            >
              Esqueci minha senha
            </Link>
          </div>
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={isPending}
          className={cn(
            "mt-2 h-12 w-full rounded-2xl text-[15px] font-semibold tracking-wide shadow-glow"
          )}
        >
          {isPending ? "Entrando..." : "Entrar"}
        </Button>

        <p className="pt-1 text-center text-xs leading-relaxed text-muted-foreground">
          Não há cadastro público. Solicite um convite ao administrador da
          organização.
        </p>
      </form>
    </div>
  );
}
