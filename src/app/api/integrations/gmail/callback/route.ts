import { NextResponse } from "next/server";
import { env } from "@/lib/env";

/**
 * Callback OAuth Gmail (preparado).
 * Com GMAIL_CLIENT_ID/SECRET configurados, completar o fluxo de tokens.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error");

  if (error) {
    return NextResponse.redirect(
      new URL(`/integracoes?oauth=error&reason=${encodeURIComponent(error)}`, env.appUrl)
    );
  }

  if (!code) {
    return NextResponse.json(
      {
        message:
          "Endpoint de callback Gmail pronto. Inicie o OAuth com GMAIL_CLIENT_ID configurado.",
        redirectUri:
          env.appUrl.replace(/\/$/, "") + "/api/integrations/gmail/callback",
      },
      { status: 200 }
    );
  }

  if (!process.env.GMAIL_CLIENT_ID || !process.env.GMAIL_CLIENT_SECRET) {
    return NextResponse.redirect(
      new URL("/integracoes?oauth=missing_credentials", env.appUrl)
    );
  }

  // Troca de code por tokens fica para ativação operacional do Gmail.
  return NextResponse.redirect(
    new URL("/integracoes?oauth=received", env.appUrl)
  );
}
