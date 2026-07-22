"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md rounded-2xl border-border/80 shadow-soft">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">
            Algo deu errado
          </CardTitle>
          <CardDescription>
            Não foi possível carregar esta página. Tente novamente.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" size="lg" onClick={reset}>
            Tentar novamente
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
