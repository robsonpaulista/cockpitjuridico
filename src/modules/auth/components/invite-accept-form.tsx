"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { hasSupabaseConfig } from "@/lib/env";
import { resetPasswordAction } from "@/modules/auth/actions/auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function InviteAcceptForm() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    async function hydrateSessionFromHash() {
      if (!hasSupabaseConfig()) {
        setReady(true);
        return;
      }

      try {
        const supabase = createClient();
        const hash = window.location.hash.replace(/^#/, "");
        const params = new URLSearchParams(hash);
        const accessToken = params.get("access_token");
        const refreshToken = params.get("refresh_token");

        if (accessToken && refreshToken) {
          await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          window.history.replaceState(null, "", window.location.pathname);
        }
      } catch {
        toast.error("Link de convite inválido ou expirado.");
      } finally {
        setReady(true);
      }
    }

    void hydrateSessionFromHash();
  }, []);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      const result = await resetPasswordAction({ password, confirmPassword });
      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success("Conta ativada com sucesso.");
      router.replace("/dashboard");
      router.refresh();
    });
  }

  return (
    <Card className="w-full max-w-md rounded-2xl border-border/80 shadow-soft">
      <CardHeader>
        <CardTitle className="text-xl font-semibold">Aceitar convite</CardTitle>
        <CardDescription>
          Defina sua senha para concluir o primeiro acesso.
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          {!ready ? (
            <p className="text-sm text-muted-foreground">Validando convite...</p>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="password">Senha</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirmar senha</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className="h-11 rounded-xl"
                />
              </div>
            </>
          )}
        </CardContent>
        <CardFooter>
          <Button
            type="submit"
            className="h-11 w-full rounded-xl"
            disabled={!ready || isPending}
          >
            {isPending ? "Ativando..." : "Ativar acesso"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
