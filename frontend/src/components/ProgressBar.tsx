import { cn } from "@/lib/utils";

/** Slim gradient progress bar shared by the game HUDs. */
export default function ProgressBar({
  value,
  max,
  testId,
  className,
}: {
  value: number;
  max: number;
  testId?: string;
  className?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div
      data-testid={testId}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800", className)}
    >
      <div
        className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-emerald-400 to-indigo-400 shadow-inner transition-all duration-500 ease-out"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
