import { useQuery } from "@tanstack/react-query";
import { Crown, Medal, Trophy } from "lucide-react";
import { apiGet } from "@/lib/api";
import type { LeaderboardGroup } from "@/lib/types";
import { cn } from "@/lib/utils";

const MODE_STYLE: Record<string, { accent: string; chip: string }> = {
  "Roda Ayat — Tebak Ayat": { accent: "text-emerald-600 dark:text-emerald-400", chip: "bg-emerald-500/10" },
  "Roda Ayat — Susun Urutan": { accent: "text-amber-600 dark:text-amber-400", chip: "bg-amber-500/10" },
  "Malaikat — Cocok Kartu": { accent: "text-indigo-600 dark:text-indigo-400", chip: "bg-indigo-500/10" },
  "Malaikat — Kelompok 3 Siswa": { accent: "text-sky-600 dark:text-sky-400", chip: "bg-sky-500/10" },
};

const RANK_STYLE = [
  "bg-gradient-to-br from-amber-300 to-amber-500 text-amber-950", // 1st gold
  "bg-gradient-to-br from-slate-200 to-slate-400 text-slate-900", // 2nd silver
  "bg-gradient-to-br from-orange-300 to-orange-500 text-orange-950", // 3rd bronze
];

function slug(mode: string) {
  return mode.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

/** Papan Juara Kelas — top 5 per game mode, live from the backend. */
export default function Leaderboard() {
  const q = useQuery({
    queryKey: ["leaderboard"],
    queryFn: () => apiGet<LeaderboardGroup[]>("/leaderboard"),
    retry: false,
    refetchOnWindowFocus: false,
  });

  return (
    <section
      data-testid="leaderboard-card"
      className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:col-span-12"
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid size-11 place-items-center rounded-xl bg-amber-500/10 text-amber-500">
          <Crown className="size-6" />
        </span>
        <div>
          <h3 className="font-heading text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Papan Juara Kelas
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">5 skor tertinggi di setiap mode permainan.</p>
        </div>
      </div>

      {q.isError ? (
        <p className="mt-5 text-sm text-slate-500 dark:text-slate-400" data-testid="leaderboard-error">
          Papan juara akan tampil saat database terhubung.
        </p>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {(q.data ?? []).map((g) => {
            const style = MODE_STYLE[g.game_mode] ?? { accent: "text-slate-600", chip: "bg-slate-500/10" };
            return (
              <div
                key={g.game_mode}
                data-testid={`leaderboard-group-${slug(g.game_mode)}`}
                className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/40"
              >
                <p className={cn("flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em]", style.accent)}>
                  <Trophy className="size-3.5" />
                  {g.game_mode}
                </p>
                {g.entries.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500 dark:text-slate-400" data-testid="leaderboard-empty">
                    Belum ada juara — ayo main!
                  </p>
                ) : (
                  <ol className="mt-3 space-y-2">
                    {g.entries.map((e, i) => (
                      <li
                        key={e.id}
                        data-testid="leaderboard-row"
                        className="flex items-center gap-2.5 rounded-xl bg-white px-2.5 py-2 shadow-sm transition-transform duration-200 hover:-translate-y-0.5 dark:bg-slate-900"
                      >
                        <span
                          className={cn(
                            "grid size-7 shrink-0 place-items-center rounded-lg font-heading text-xs font-extrabold",
                            RANK_STYLE[i] ?? cn(style.chip, style.accent),
                          )}
                        >
                          {i < 3 ? <Medal className="size-3.5" /> : i + 1}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800 dark:text-slate-200">
                          {e.player_name}
                        </span>
                        <span className={cn("font-heading text-sm font-extrabold", style.accent)}>{e.score}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            );
          })}
          {q.isLoading &&
            [0, 1, 2, 3].map((i) => (
              <div key={i} className="h-48 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800/60" />
            ))}
        </div>
      )}
    </section>
  );
}
