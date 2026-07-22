import { AppLogo } from "@/components/brand/app-logo";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#f7f9fb]">
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden
        style={{
          backgroundImage:
            "radial-gradient(ellipse 80% 50% at 50% -10%, rgba(0,105,192,0.18), transparent 55%), linear-gradient(180deg, #ffffff 0%, #f3f6f9 48%, #e8f1fa 100%)",
        }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-40"
        aria-hidden
        style={{
          background:
            "linear-gradient(180deg, transparent 0%, rgba(0,105,192,0.08) 55%, rgba(0,105,192,0.16) 100%)",
          clipPath: "ellipse(120% 100% at 50% 100%)",
        }}
      />

      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 py-12">
        <div className="mb-10 flex w-full max-w-md flex-col items-center">
          <AppLogo href="/" size="lg" align="center" showTagline />
        </div>
        <div className="w-full max-w-md">{children}</div>
      </div>

      <footer className="relative z-10 px-5 pb-6 text-center text-[11px] text-muted-foreground">
        Acesso exclusivo para equipes autorizadas · Legal Cockpit
      </footer>
    </div>
  );
}
