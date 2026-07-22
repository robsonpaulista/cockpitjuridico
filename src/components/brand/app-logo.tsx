import Link from "next/link";
import { APP_CONFIG } from "@/config/app";
import { cn } from "@/lib/utils";

type AppLogoProps = {
  href?: string | null;
  size?: "sm" | "md" | "lg";
  align?: "left" | "center";
  showTagline?: boolean;
  className?: string;
};

const sizeStyles = {
  sm: {
    mark: "text-[10px] tracking-[0.32em]",
    name: "text-base",
    tagline: "text-[10px]",
    bar: "h-0.5 w-8",
  },
  md: {
    mark: "text-[11px] tracking-[0.34em]",
    name: "text-2xl",
    tagline: "text-xs",
    bar: "h-0.5 w-10",
  },
  lg: {
    mark: "text-xs tracking-[0.38em]",
    name: "text-3xl sm:text-4xl",
    tagline: "text-sm",
    bar: "h-1 w-12",
  },
} as const;

export function AppLogo({
  href = "/",
  size = "md",
  align = "left",
  showTagline = false,
  className,
}: AppLogoProps) {
  const styles = sizeStyles[size];

  const content = (
    <span
      className={cn(
        "inline-flex flex-col gap-1.5",
        align === "center" && "items-center text-center",
        className
      )}
    >
      <span
        className={cn(
          "font-semibold uppercase text-primary",
          styles.mark
        )}
      >
        Legal
      </span>
      <span
        className={cn(
          "font-bold leading-none tracking-tight text-[#2f3438]",
          styles.name
        )}
      >
        Cockpit
      </span>
      <span
        className={cn(
          "rounded-full bg-primary",
          styles.bar,
          align === "center" ? "mx-auto" : undefined
        )}
        aria-hidden
      />
      {showTagline ? (
        <span
          className={cn(
            "mt-1 max-w-[18rem] font-medium text-muted-foreground",
            styles.tagline
          )}
        >
          Gestão jurídica com visão de cockpit
        </span>
      ) : null}
      <span className="sr-only">{APP_CONFIG.name}</span>
    </span>
  );

  if (!href) return content;

  return (
    <Link
      href={href}
      className="inline-flex outline-none transition-opacity hover:opacity-90 focus-visible:ring-3 focus-visible:ring-ring/40"
      aria-label={APP_CONFIG.name}
    >
      {content}
    </Link>
  );
}
