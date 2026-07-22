type PageHeaderProps = {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  /** Destaque visual tipo hero (dashboard e páginas-chave). */
  variant?: "default" | "hero";
  eyebrow?: string;
};

export function PageHeader({
  title,
  description,
  actions,
  variant = "default",
  eyebrow,
}: PageHeaderProps) {
  if (variant === "hero") {
    return (
      <div className="hero-panel mb-6 overflow-hidden rounded-[1.75rem] px-5 py-6 text-white sm:px-7 sm:py-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 space-y-2">
            {eyebrow ? (
              <p className="text-[11px] font-semibold tracking-[0.22em] text-white/75 uppercase">
                {eyebrow}
              </p>
            ) : null}
            <h1 className="font-heading text-3xl font-bold tracking-tight text-white md:text-4xl">
              {title}
            </h1>
            {description ? (
              <p className="max-w-xl text-sm text-white/85 md:text-base">
                {description}
              </p>
            ) : null}
          </div>
          {actions ? (
            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
              {actions}
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
      <div className="min-w-0 flex-1 space-y-1.5">
        {eyebrow ? (
          <p className="text-[11px] font-semibold tracking-[0.2em] text-primary uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="font-heading text-2xl font-bold tracking-tight text-ink md:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="text-sm text-muted-foreground md:text-base">
            {description}
          </p>
        ) : null}
        <span
          className="mt-2 block h-1 w-10 rounded-full bg-primary/80"
          aria-hidden
        />
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2 lg:justify-end">
          {actions}
        </div>
      ) : null}
    </div>
  );
}

type ModulePlaceholderProps = {
  title: string;
  description: string;
  phaseHint?: string;
};

export function ModulePlaceholder({
  title,
  description,
  phaseHint,
}: ModulePlaceholderProps) {
  return (
    <div>
      <PageHeader title={title} description={description} />
      <div className="surface-card p-6">
        <h2 className="text-base font-semibold text-ink">Em construção</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Este módulo fará parte das próximas fases do projeto e já está
          preparado na estrutura de rotas.
        </p>
        {phaseHint ? (
          <p className="mt-3 text-sm text-muted-foreground">{phaseHint}</p>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            Aguardando integração com Supabase e regras de negócio.
          </p>
        )}
      </div>
    </div>
  );
}
