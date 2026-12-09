import { Check, Star } from "lucide-react";
import type { Verse } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ArabicCardProps {
  verse: Verse;
  state?: "idle" | "correct" | "wrong" | "dimmed" | "placed";
  showTranslation?: boolean;
  showNumber?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  testId?: string;
  arabicSize?: "sm" | "md" | "lg" | "xl";
}

const ARABIC_SIZES = {
  sm: "text-[24px] leading-[1.8]",
  md: "text-[30px] leading-[1.9]",
  lg: "text-[36px] leading-[2]",
  xl: "text-[44px] leading-[2] 2xl:text-[54px]",
} as const;

/** Elevated high-contrast Quranic verse card — Amiri, 24–36px, crisp harakat. */
export default function ArabicCard({
  verse,
  state = "idle",
  showTranslation = false,
  showNumber = true,
  onClick,
  disabled = false,
  className,
  testId,
  arabicSize = "md",
}: ArabicCardProps) {
  const interactive = Boolean(onClick) && !disabled;
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      disabled={disabled}
      aria-label={`Kartu ayat ${verse.verse_number}`}
      className={cn(
        "relative w-full rounded-2xl border p-4 text-right transition-all duration-200 ease-out",
        "border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900",
        interactive && "cursor-pointer hover:-translate-y-1.5 hover:shadow-lg hover:shadow-emerald-500/10 active:scale-[0.98]",
        !interactive && !onClick && "",
        state === "correct" &&
          "animate-pop border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/60 dark:bg-emerald-950/40 dark:ring-emerald-400/60",
        state === "wrong" && "animate-shake border-red-400 bg-red-50/90 dark:border-red-500/60 dark:bg-red-950/30",
        state === "dimmed" && "opacity-45 saturate-50",
        state === "placed" && "border-emerald-400/70 bg-emerald-50/70 dark:border-emerald-500/40 dark:bg-emerald-950/30",
        className,
      )}
    >
      {showNumber && (
        <span
          className={cn(
            "absolute left-3 top-3 grid size-7 place-items-center rounded-lg font-heading text-xs font-bold text-white shadow-sm",
            state === "correct" ? "bg-emerald-600" : "bg-gradient-to-br from-emerald-500 to-indigo-500",
          )}
        >
          {verse.verse_number}
        </span>
      )}
      {state === "correct" && (
        <span className="absolute right-3 top-3 grid size-6 place-items-center rounded-full bg-emerald-500 text-white shadow">
          <Check className="size-4" />
        </span>
      )}
      <p
        dir="rtl"
        lang="ar"
        className={cn(
          "select-text text-right font-arabic text-slate-900 dark:text-emerald-100",
          ARABIC_SIZES[arabicSize],
        )}
      >
        {verse.arabic_text}
      </p>
      {showTranslation && (
        <p className="mt-3 border-t border-slate-100 pt-3 text-left text-sm leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-300">
          <Star className="mr-1.5 inline size-3.5 text-amber-500" />
          {verse.translation}
        </p>
      )}
    </button>
  );
}
