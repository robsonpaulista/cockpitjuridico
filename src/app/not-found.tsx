import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md rounded-2xl border-border/80 shadow-soft">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">
            Página não encontrada
          </CardTitle>
          <CardDescription>
            O endereço solicitado não existe ou foi movido.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            href="/dashboard"
            className={buttonVariants({ size: "lg" })}
          >
            Voltar à visão geral
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
