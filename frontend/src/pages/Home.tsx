import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import {
  ArrowRight,
  BookOpenText,
  Gamepad2,
  History,
  ListOrdered,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { apiGet } from "@/lib/api";
import type { Score, Stats } from "@/lib/types";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import Leaderboard from "@/components/Leaderboard";

const fetchStats = () => apiGet<Stats>("/stats");
const fetchScores = () => apiGet<Score[]>("/scores");

function StatCard({
  icon: Icon,
  label,
  value,
  testid,
  iconClass,
}: {
  icon: typeof BookOpenText;
  label: string;
  value: string;
  testid: string;
  iconClass: string;
}) {
  return (
    <div
      data-testid={testid}
      className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-transform duration-200 ease-out hover:-translate-y-1 dark:border-slate-800 dark:bg-slate-900"
    >
      <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", iconClass)}>
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
          {label}
        </p>
        <p className="font-heading text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{value}</p>
      </div>
    </div>
  );
}

/** Mini decorative wheel (mirrors the real game wheel's palette). */
function MiniWheel() {
  const colors = ["#10B981", "#6366F1", "#F59E0B", "#0EA5E9", "#34D399", "#818CF8", "#FBBF24", "#38BDF8"];
  return (
    <svg viewBox="0 0 100 100" className="size-28 animate-spin-slow drop-shadow-md sm:size-36" aria-hidden="true">
      {colors.map((c, i) => {
        const a1 = ((i * 45 - 90) * Math.PI) / 180;
        const a2 = (((i + 1) * 45 - 90) * Math.PI) / 180;
        const x1 = 50 + 46 * Math.cos(a1);
        const y1 = 50 + 46 * Math.sin(a1);
        const x2 = 50 + 46 * Math.cos(a2);
        const y2 = 50 + 46 * Math.sin(a2);
        return (
          <path
            key={i}
            d={`M 50 50 L ${x1.toFixed(2)} ${y1.toFixed(2)} A 46 46 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`}
            fill={c}
            opacity={0.92}
          />
        );
      })}
      <circle cx="50" cy="50" r="12" fill="#fff" />
      <circle cx="50" cy="50" r="12" fill="none" stroke="#0F172A" strokeOpacity="0.08" />
    </svg>
  );
}

export default function Home() {
  const stats = useQuery({ queryKey: ["stats"], queryFn: fetchStats, retry: false, refetchOnWindowFocus: false });
  const recent = useQuery({ queryKey: ["scores"], queryFn: fetchScores, retry: false, refetchOnWindowFocus: false });

  const st = stats.data;
  const last5 = recent.data?.slice(0, 5) ?? [];

  const statValue = (v: number | undefined, opts?: { suffix?: string; decimals?: number }) => {
    if (stats.isError) return "—";
    if (stats.isLoading || !st || v === undefined) return "…";
    if (opts?.decimals) return `${v.toFixed(opts.decimals)}${opts.suffix ?? ""}`;
    return `${v}${opts?.suffix ?? ""}`;
  };

  return (
    <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      {/* ambient depth blobs */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-24 left-1/4 size-72 rounded-full bg-emerald-400/15 blur-3xl dark:bg-emerald-500/10" />
        <div className="absolute right-10 top-40 size-64 rounded-full bg-indigo-400/15 blur-3xl dark:bg-indigo-500/10" />
        <div className="absolute bottom-40 left-10 size-56 rounded-full bg-amber-400/10 blur-3xl dark:bg-amber-500/10" />
      </div>

      {/* Hero */}
      <section className="pb-8 pt-6 sm:pt-10">
        <Badge variant="outline" className="gap-1.5 rounded-full border-emerald-500/40 bg-emerald-500/5 px-3 py-1 text-emerald-700 dark:text-emerald-300">
          <Sparkles className="size-3.5" />
          Hub Belajar Islam Interaktif
        </Badge>
        <h1 className="mt-4 font-heading text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
          KREASI PAI
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
          Arena belajar interaktif untuk siswa Madrasah Ibtidaiyah — putar roda ayat Al-Qur'an, cocokkan kartu
          nama & tugas malaikat, dan raih skor tertinggi. Semua materi adaptif untuk semua jenjang kelas.
        </p>
      </section>

      {/* Live stats */}
      <section aria-label="Statistik langsung" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          icon={BookOpenText}
          label="Total Materi Aktif"
          value={statValue(st?.total_materi)}
          testid="stat-total-materi"
          iconClass="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        />
        <StatCard
          icon={Gamepad2}
          label="Total Sesi Bermain"
          value={statValue(st?.total_sesi)}
          testid="stat-total-sesi"
          iconClass="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
        />
        <StatCard
          icon={TrendingUp}
          label="Rata-rata Skor"
          value={statValue(st?.rata_rata_skor, { decimals: 1 })}
          testid="stat-rata-rata-skor"
          iconClass="bg-amber-500/10 text-amber-600 dark:text-amber-400"
        />
      </section>

      {/* Bento grid */}
      <section className="mt-6 grid grid-cols-1 gap-6 pb-12 md:grid-cols-12">
        {/* Module 1 hero */}
        <Link
          to="/roda-ayat"
          data-testid="cta-roda-ayat"
          className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-br from-emerald-500/10 via-white to-emerald-500/5 p-8 shadow-sm transition-all duration-200 ease-out hover:-translate-y-1.5 hover:shadow-xl hover:shadow-emerald-500/15 dark:border-slate-800 dark:from-emerald-950/40 dark:via-slate-900 dark:to-slate-900 md:col-span-7"
        >
          <div className="flex items-start justify-between gap-6">
            <div>
              <Badge className="bg-emerald-600 text-white shadow-sm">Modul 1</Badge>
              <h2 className="mt-3 font-heading text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                Roda Ayat Al-Qur'an
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Putar roda presisi, tebak ayat dari 4 pilihan kartu Arab, lalu tantang dirimu menyusun urutan
                ayat. Materi default: <strong className="font-semibold text-emerald-700 dark:text-emerald-300">Surat Al-Insyirah</strong>.
              </p>
            </div>
            <div className="hidden shrink-0 sm:block">
              <MiniWheel />
            </div>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <span className={cn(buttonVariants({ size: "sm" }), "gap-1.5")}>
              Putar Roda & Tebak Ayat
              <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/70 px-3 py-1 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
              <ListOrdered className="size-3.5 text-indigo-500" />
              Tantangan Susun Urutan
            </span>
          </div>
        </Link>

        {/* Module 2 hero */}
        <Link
          to="/arena-malaikat"
          data-testid="cta-arena-malaikat"
          className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-br from-indigo-500/10 via-white to-indigo-500/5 p-8 shadow-sm transition-all duration-200 ease-out hover:-translate-y-1.5 hover:shadow-xl hover:shadow-indigo-500/15 dark:border-slate-800 dark:from-indigo-950/40 dark:via-slate-900 dark:to-slate-900 md:col-span-5"
        >
          <div>
            <Badge className="bg-indigo-600 text-white shadow-sm">Modul 2</Badge>
            <h2 className="mt-3 font-heading text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Arena Kartu Malaikat
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Duel kartu TCG: pasangkan 10 nama malaikat dengan tugasnya. Main solo atau berkelompok 3 siswa
              dengan papan skor langsung.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <span className={cn(buttonVariants({ size: "sm" }), "gap-1.5 bg-indigo-600 shadow-sm shadow-indigo-500/25 hover:bg-indigo-700")}>
              Mulai Duel Kartu
              <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/70 px-3 py-1 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
              <Users className="size-3.5 text-emerald-500" />
              Mode 3 Siswa
            </span>
          </div>
        </Link>

        {/* Secondary launchers */}
        <Link
          to="/roda-ayat?tab=susun"
          data-testid="cta-susun-urutan"
          className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-200 ease-out hover:-translate-y-1.5 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900 md:col-span-6"
        >
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <ListOrdered className="size-6" />
          </span>
          <span className="min-w-0">
            <span className="block font-heading text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              Tantangan Susun Urutan Ayat
            </span>
            <span className="block text-sm text-slate-500 dark:text-slate-400">
              Ketuk kartu ayat sesuai urutan 1 sampai 8, tanpa kesalahan!
            </span>
          </span>
          <ArrowRight className="ml-auto size-5 shrink-0 text-slate-400 transition-transform duration-200 group-hover:translate-x-1" />
        </Link>

        <Link
          to="/arena-malaikat?tab=kelompok"
          data-testid="cta-kelompok-3-siswa"
          className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-200 ease-out hover:-translate-y-1.5 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900 md:col-span-6"
        >
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Users className="size-6" />
          </span>
          <span className="min-w-0">
            <span className="block font-heading text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              Permainan Kelompok 3 Siswa
            </span>
            <span className="block text-sm text-slate-500 dark:text-slate-400">
              Pemegang kartu nama, pemegang kartu tugas, dan wasit digital dalam satu arena.
            </span>
          </span>
          <ArrowRight className="ml-auto size-5 shrink-0 text-slate-400 transition-transform duration-200 group-hover:translate-x-1" />
        </Link>

        {/* Papan Juara Kelas */}
        <Leaderboard />

        {/* Recent activity */}
        <div
          data-testid="recent-activity-card"
          className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:col-span-7"
        >
          <div className="flex items-center gap-2">
            <History className="size-5 text-indigo-500" />
            <h3 className="font-heading text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              Aktivitas Terbaru
            </h3>
          </div>
          {recent.isError ? (
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
              Data sesi akan muncul di sini saat backend terhubung.
            </p>
          ) : last5.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
              Belum ada sesi bermain — jadilah yang pertama mencatat skor!
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {last5.map((s) => (
                <li key={s.id} className="flex items-center gap-3 py-2.5" data-testid="recent-activity-row">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-amber-500/10 text-xs font-bold text-amber-600 dark:text-amber-400">
                    {s.score}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-200">
                      {s.player_name}
                    </span>
                    <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                      {s.game_mode} • {format(new Date(s.created_at), "dd MMM, HH:mm", { locale: localeId })}
                    </span>
                  </span>
                  <Badge variant="secondary" className="shrink-0 rounded-full">
                    {s.accuracy.toFixed(0)}%
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Teacher card */}
        <Link
          to="/mode-guru"
          data-testid="cta-mode-guru"
          className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white shadow-sm transition-all duration-200 ease-out hover:-translate-y-1.5 hover:shadow-xl dark:border-slate-800 md:col-span-5"
        >
          <div>
            <span className="grid size-12 place-items-center rounded-xl bg-emerald-500/20 text-emerald-300">
              <ShieldCheck className="size-6" />
            </span>
            <h3 className="mt-4 font-heading text-lg font-bold tracking-tight">Mode Guru / Database</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Kelola bank soal roda ayat & kartu malaikat, lihat rekap nilai siswa, dan unduh rekap Excel
              (.xlsx) satu klik.
            </p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-300">
            Masuk dengan PIN
            <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
          </span>
        </Link>
      </section>
    </div>
  );
}
