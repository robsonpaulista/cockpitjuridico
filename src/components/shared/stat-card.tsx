import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type StatTone =
  | "primary"
  | "sky"
  | "amber"
  | "rose"
  | "emerald"
  | "slate";

const TONE_STYLES: Record<
  StatTone,
  {
    card: string;
    iconWrap: string;
    value: string;
    bar: string;
  }
> = {
  primary: {
    card: "from-[#e8f3fc] to-white",
    iconWrap: "bg-primary text-primary-foreground shadow-glow",
    value: "text-ink",
    bar: "bg-primary",
  },
  sky: {
    card: "from-[#e3f2fd] to-white",
    iconWrap: "bg-[#2196f3] text-white shadow-[0_10px_24px_rgb(33,150,243,0.35)]",
    value: "text-ink",
    bar: "bg-[#2196f3]",
  },
  amber: {
    card: "from-[#fff6e8] to-white",
    iconWrap: "bg-[#e08900] text-white shadow-[0_10px_24px_rgb(224,137,0,0.3)]",
    value: "text-ink",
    bar: "bg-[#e08900]",
  },
  rose: {
    card: "from-[#fff1f1] to-white",
    iconWrap: "bg-[#e11d48] text-white shadow-[0_10px_24px_rgb(225,29,72,0.28)]",
    value: "text-[#9f1239]",
    bar: "bg-[#e11d48]",
  },
  emerald: {
    card: "from-[#ecfdf5] to-white",
    iconWrap: "bg-[#0f9f6e] text-white shadow-[0_10px_24px_rgb(15,159,110,0.3)]",
    value: "text-ink",
    bar: "bg-[#0f9f6e]",
  },
  slate: {
    card: "from-[#f1f5f9] to-white",
    iconWrap: "bg-[#5e6266] text-white shadow-[0_10px_24px_rgb(94,98,102,0.25)]",
    value: "text-ink",
    bar: "bg-[#5e6266]",
  },
};

type StatCardProps = {
  title: string;
  value: string;
  description?: string;
  href: string;
  icon: LucideIcon;
  tone?: StatTone;
  /** 0–100 visual hint under the card */
  progress?: number;
};

export function StatCard({
  title,
  value,
  description,
  href,
  icon: Icon,
  tone = "primary",
  progress,
}: StatCardProps) {
  const styles = TONE_STYLES[tone];
  const clamped =
    typeof progress === "number"
      ? Math.max(0, Math.min(100, progress))
      : undefined;

  return (
    <Link href={href} className="group block h-full">
      <article
        className={cn(
          "relative flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-white/80 bg-gradient-to-br p-4 shadow-soft transition-all duration-200",
          "hover:-translate-y-0.5 hover:shadow-raised",
          styles.card
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm font-medium text-[#5e6266]">{title}</p>
          <div
            className={cn(
              "rounded-2xl p-2.5 transition-transform duration-200 group-hover:scale-105",
              styles.iconWrap
            )}
          >
            <Icon className="size-4" aria-hidden />
          </div>
        </div>

        <p
          className={cn(
            "mt-3 text-3xl font-bold tracking-tight sm:text-4xl",
            styles.value
          )}
        >
          {value}
        </p>

        {description ? (
          <p className="mt-1.5 text-xs text-muted-foreground">{description}</p>
        ) : null}

        {clamped !== undefined ? (
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-black/5">
            <div
              className={cn("h-full rounded-full transition-all", styles.bar)}
              style={{ width: `${clamped}%` }}
            />
          </div>
        ) : (
          <div className={cn("mt-4 h-1 w-8 rounded-full opacity-80", styles.bar)} />
        )}
      </article>
    </Link>
  );
}
