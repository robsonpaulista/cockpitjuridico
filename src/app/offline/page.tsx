import Link from "next/link";
import { APP_CONFIG } from "@/config/app";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default function OfflinePage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md rounded-2xl border-border/80 shadow-soft">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">
            Você está offline
          </CardTitle>
          <CardDescription>
            {APP_CONFIG.name} precisa de conexão para carregar dados atualizados.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Verifique a rede e tente novamente. Páginas visitadas recentemente
            podem continuar disponíveis em cache.
          </p>
          <Link
            href="/dashboard"
            className={cn(buttonVariants({ size: "lg" }), "w-full max-w-none")}
          >
            Tentar novamente
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
