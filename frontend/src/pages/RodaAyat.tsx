import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowRight,
  Disc3,
  Eye,
  EyeOff,
  Flame,
  Minimize2,
  Projector,
  ListOrdered,
  Play,
  RotateCcw,
  Star,
  Trophy,
} from "lucide-react";
import { apiGet, apiPost } from "@/lib/api";
import { GAME_MODES, shuffle, type Score, type Verse } from "@/lib/types";
import { sound } from "@/lib/sound";
import { celebrate } from "@/lib/confetti";
import ArabicCard from "@/components/ArabicCard";
import ProgressBar from "@/components/ProgressBar";
import ScoreSaveDialog from "@/components/ScoreSaveDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

const SEG_COLORS = ["#10B981", "#6366F1", "#F59E0B", "#0EA5E9", "#34D399", "#818CF8", "#FBBF24", "#38BDF8"];

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function segPath(i: number, n: number): string {
  const a1 = (360 / n) * i;
  const a2 = (360 / n) * (i + 1);
  const p1 = polar(200, 200, 186, a1);
  const p2 = polar(200, 200, 186, a2);
  return `M 200 200 L ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A 186 186 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} Z`;
}

// ------------------------------------------------------------------ Sub-mode A
function TebakAyat({ verses, projector = false }: { verses: Verse[]; projector?: boolean }) {
  const qc = useQueryClient();
  const total = verses.length;
  const seg = 360 / total;
  const groupRef = useRef<SVGGElement | null>(null);
  const rotationRef = useRef(0);
  const rafRef = useRef(0);

  const [phase, setPhase] = useState<"idle" | "spinning" | "guessing" | "finished">("idle");
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [target, setTarget] = useState<Verse | null>(null);
  const [options, setOptions] = useState<Verse[]>([]);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [correctId, setCorrectId] = useState<string | null>(null);
  const [showTranslation, setShowTranslation] = useState(false);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [firstTryCount, setFirstTryCount] = useState(0);
  const [triedThisRound, setTriedThisRound] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  const resetGame = useCallback(() => {
    setPhase("idle");
    setCompletedIds([]);
    setTarget(null);
    setOptions([]);
    setWrongIds([]);
    setCorrectId(null);
    setScore(0);
    setCombo(0);
    setFirstTryCount(0);
    setTriedThisRound(false);
  }, []);

  const spin = () => {
    if (phase !== "idle") return;
    const uncompleted = verses.filter((v) => !completedIds.includes(v.id));
    if (uncompleted.length === 0) return;
    const picked = uncompleted[Math.floor(Math.random() * uncompleted.length)];
    const idx = verses.findIndex((v) => v.id === picked.id);
    const center = idx * seg + seg / 2;
    const jitter = (Math.random() * 2 - 1) * seg * 0.3;
    const landMod = (((360 - (center + jitter)) % 360) + 360) % 360;
    const currentMod = ((rotationRef.current % 360) + 360) % 360;
    const delta = (landMod - currentMod + 360) % 360;
    const totalRot = delta + 360 * (5 + Math.floor(Math.random() * 3));

    setPhase("spinning");
    setTarget(null);
    sound.click();

    const startRot = rotationRef.current;
    const endRot = startRot + totalRot;
    const dur = 4200 + Math.random() * 800;
    const t0 = performance.now();
    let lastBoundary = Math.floor(startRot / seg);
    const ease = (t: number) => 1 - Math.pow(1 - t, 4);

    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / dur);
      const rot = startRot + totalRot * ease(t);
      rotationRef.current = rot;
      groupRef.current?.setAttribute("transform", `rotate(${(rot % 360).toFixed(2)} 200 200)`);
      const boundary = Math.floor(rot / seg);
      if (boundary !== lastBoundary) {
        lastBoundary = boundary;
        sound.tick();
      }
      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rotationRef.current = endRot;
        const others = shuffle(verses.filter((v) => v.id !== picked.id)).slice(0, 3);
        setTarget(picked);
        setOptions(shuffle([picked, ...others]));
        setWrongIds([]);
        setCorrectId(null);
        setTriedThisRound(false);
        setPhase("guessing");
      }
    };
    rafRef.current = requestAnimationFrame(step);
  };

  const pick = (v: Verse) => {
    if (phase !== "guessing" || correctId || !target) return;
    if (v.id === target.id) {
      sound.correct();
      setCorrectId(v.id);
      setScore((s) => s + 100 + combo * 25);
      setCombo((c) => c + 1);
      if (!triedThisRound) setFirstTryCount((c) => c + 1);
      window.setTimeout(() => {
        const nextCompleted = [...completedIds, target.id];
        setCompletedIds(nextCompleted);
        setCorrectId(null);
        setWrongIds([]);
        setTarget(null);
        setOptions([]);
        if (nextCompleted.length === total) {
          setPhase("finished");
          sound.win();
          celebrate();
          setSaveOpen(true);
        } else {
          setPhase("idle");
        }
      }, 900);
    } else {
      if (!wrongIds.includes(v.id)) {
        sound.wrong();
        setWrongIds((w) => [...w, v.id]);
        setCombo(0);
        setTriedThisRound(true);
      }
    }
  };

  const saveMutation = useMutation({
    mutationFn: (player_name: string) =>
      apiPost<Score>("/scores", {
        player_name,
        game_mode: GAME_MODES.rodaTebak,
        score,
        accuracy: total ? Math.round((firstTryCount / total) * 100) : 0,
        correct_count: firstTryCount,
        total_rounds: total,
        detail: "",
      }),
    onSuccess: (s) => {
      toast.success(`Skor tersimpan untuk ${s.player_name}!`);
      qc.invalidateQueries({ queryKey: ["scores"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
      qc.invalidateQueries({ queryKey: ["leaderboard"] });
      setSaveOpen(false);
      resetGame();
    },
    onError: () => toast.error("Gagal menyimpan skor. Periksa koneksi lalu coba lagi."),
  });

  const progress = completedIds.length;

  return (
    <div className="mt-6 space-y-6" data-testid="tebak-ayat-panel">
      {/* HUD */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <Badge className="gap-1 rounded-full bg-emerald-600 text-white">
          <Trophy className="size-3.5" />
          <span data-testid="tebak-score-value">{score}</span>
        </Badge>
        {combo >= 2 && (
          <Badge data-testid="tebak-combo-badge" className="gap-1 animate-pop rounded-full bg-amber-500 text-white">
            <Flame className="size-3.5" />
            Combo x{combo}
          </Badge>
        )}
        <div className="min-w-32 flex-1">
          <div className="mb-1 flex justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Progres Ayat</span>
            <span data-testid="tebak-progress-label">
              {progress} / {total}
            </span>
          </div>
          <ProgressBar value={progress} max={total} testId="tebak-progress-bar" />
        </div>
        <Button
          variant="outline"
          size="sm"
          data-testid="lihat-arti-toggle"
          onClick={() => setShowTranslation((s) => !s)}
          className="gap-1.5"
        >
          {showTranslation ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          {showTranslation ? "Sembunyikan Arti" : "Lihat Arti"}
        </Button>
      </div>

      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        {/* Wheel */}
        <div className="relative flex flex-col items-center lg:col-span-6">
          <div className="absolute -top-2 left-1/2 z-10 -translate-x-1/2 rounded-full bg-slate-900 px-3 py-0.5 font-heading text-[10px] font-extrabold tracking-[0.3em] text-amber-300 shadow-md dark:bg-slate-800">
            STOP
          </div>
          <svg
            viewBox="0 0 400 400"
            className={cn("w-full drop-shadow-xl", projector ? "max-w-[560px]" : "max-w-[420px]")}
            data-testid="wheel-svg"
            role="img"
            aria-label="Roda ayat Al-Qur'an"
          >
            <defs>
              <radialGradient id="kpai-hub" cx="0.35" cy="0.3" r="1">
                <stop offset="0%" stopColor="#34D399" />
                <stop offset="100%" stopColor="#065F46" />
              </radialGradient>
            </defs>
            <circle cx="200" cy="200" r="196" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="6" className="dark:fill-slate-900 dark:stroke-slate-800" />
            <g ref={groupRef} transform="rotate(0 200 200)">
              {verses.map((v, i) => {
                const mid = polar(200, 200, 146, i * seg + seg / 2);
                const checkPos = polar(200, 200, 172, i * seg + seg / 2);
                const isDone = completedIds.includes(v.id);
                const isTarget = target?.id === v.id;
                return (
                  <g key={v.id}>
                    <path
                      d={segPath(i, total)}
                      fill={SEG_COLORS[i % SEG_COLORS.length]}
                      opacity={isDone ? 0.32 : 1}
                      stroke={isTarget ? "#FFFFFF" : "rgba(255,255,255,0.4)"}
                      strokeWidth={isTarget ? 4 : 1.5}
                    />
                    <text
                      x={mid.x}
                      y={mid.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#FFFFFF"
                      style={{ fontFamily: "'Plus Jakarta Sans Variable', sans-serif", fontWeight: 800, fontSize: 26 }}
                    >
                      {v.verse_number}
                    </text>
                    {isDone && (
                      <text x={checkPos.x} y={checkPos.y} textAnchor="middle" dominantBaseline="central" fontSize="18" fill="#FFFFFF">
                        ✓
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
            <circle cx="200" cy="200" r="36" fill="url(#kpai-hub)" stroke="#FFFFFF" strokeWidth="3" />
            <text
              x="200"
              y="201"
              textAnchor="middle"
              dominantBaseline="central"
              fill="#FFFFFF"
              style={{ fontFamily: "'Plus Jakarta Sans Variable', sans-serif", fontWeight: 800, fontSize: 22 }}
              data-testid="wheel-hub-number"
            >
              {target ? target.verse_number : "★"}
            </text>
            {/* glowing STOP needle */}
            <g className="animate-glow-pulse">
              <polygon points="200,56 185,12 215,12" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="2.5" />
            </g>
          </svg>

          <Button
            size="lg"
            data-testid="spin-wheel-btn"
            onClick={spin}
            disabled={phase !== "idle"}
            className="mt-6 h-14 gap-2 rounded-full px-10 font-heading text-base font-extrabold shadow-lg shadow-emerald-500/30 transition-transform duration-150 active:scale-95"
          >
            <Play className="size-5" />
            {phase === "idle" ? "PUTAR RODA" : phase === "spinning" ? "RODA BERPUTAR..." : "PILIH JAWABAN"}
          </Button>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Roda akan berhenti pada ayat yang belum selesai ditebak.
          </p>
        </div>

        {/* Answers */}
        <div className="space-y-4 lg:col-span-6">
          {phase === "guessing" && target ? (
            <>
              <div className="rounded-2xl border border-amber-500/40 bg-amber-500/5 p-4" data-testid="guess-prompt">
                <p className={cn("font-heading font-bold tracking-tight text-slate-900 dark:text-white", projector ? "text-3xl" : "text-lg")}>
                  Ayat ke-{target.verse_number} — Surah {target.surah_name}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Manakah lafaz ayat yang tepat? Ketuk salah satu kartu.
                </p>
              </div>
              <div className={cn("grid gap-4", projector ? "grid-cols-1 xl:grid-cols-2" : "grid-cols-1 sm:grid-cols-2")} data-testid="guess-options-grid">
                {options.map((v, i) => (
                  <ArabicCard
                    key={v.id}
                    verse={v}
                    testId={`verse-option-${i}`}
                    showTranslation={showTranslation}
                    arabicSize={projector ? "xl" : "sm"}
                    state={correctId === v.id ? "correct" : wrongIds.includes(v.id) ? "wrong" : "idle"}
                    disabled={correctId !== null || wrongIds.includes(v.id)}
                    onClick={() => pick(v)}
                  />
                ))}
              </div>
            </>
          ) : (
            <div
              className="grid h-full min-h-64 place-items-center rounded-2xl border-2 border-dashed border-slate-200 p-8 text-center dark:border-slate-800"
              data-testid="guess-placeholder"
            >
              <div>
                <Disc3 className="mx-auto size-10 text-emerald-500/60" />
                <p className="mt-3 font-heading text-lg font-bold text-slate-800 dark:text-slate-200">
                  {phase === "spinning" ? "Roda sedang berputar..." : "Putar roda untuk memulai!"}
                </p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Tebak ayat dari 4 pilihan kartu Arab. Gunakan tombol "Lihat Arti" jika butuh petunjuk.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <ScoreSaveDialog
        open={saveOpen}
        onOpenChange={setSaveOpen}
        title="Roda selesai — MasyaAllah!"
        summary={`Skor: ${score} • Akurasi tebakan pertama: ${total ? Math.round((firstTryCount / total) * 100) : 0}% • Tulis namamu untuk menyimpan rekap.`}
        saving={saveMutation.isPending}
        onSave={(name) => saveMutation.mutate(name)}
      />
    </div>
  );
}

// ------------------------------------------------------------------ Sub-mode B
function SusunUrutan({ verses, projector = false }: { verses: Verse[]; projector?: boolean }) {
  const qc = useQueryClient();
  const total = verses.length;

  const [deck, setDeck] = useState<Verse[]>([]);
  const [placedCount, setPlacedCount] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [firstTrySlots, setFirstTrySlots] = useState(0);
  const [slotTried, setSlotTried] = useState(false);
  const [wrongId, setWrongId] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);

  const reshuffle = useCallback(() => {
    setDeck(shuffle(verses));
    setPlacedCount(0);
    setMistakes(0);
    setFirstTrySlots(0);
    setSlotTried(false);
    setFinished(false);
  }, [verses]);

  useEffect(() => {
    reshuffle();
  }, [reshuffle]);

  const score = Math.max(100, 800 - mistakes * 40);
  const accuracy = total ? Math.round((firstTrySlots / total) * 100) : 0;

  const tap = (v: Verse) => {
    if (finished) return;
    if (v.verse_number === placedCount + 1) {
      sound.click();
      if (!slotTried) setFirstTrySlots((c) => c + 1);
      setSlotTried(false);
      const next = placedCount + 1;
      setPlacedCount(next);
      if (next === total) {
        setFinished(true);
        sound.win();
        celebrate();
        setSaveOpen(true);
      }
    } else {
      sound.wrong();
      setMistakes((m) => m + 1);
      setSlotTried(true);
      setWrongId(v.id);
      window.setTimeout(() => setWrongId(null), 500);
    }
  };

  const saveMutation = useMutation({
    mutationFn: (player_name: string) =>
      apiPost<Score>("/scores", {
        player_name,
        game_mode: GAME_MODES.rodaSusun,
        score,
        accuracy,
        correct_count: firstTrySlots,
        total_rounds: total,
        detail: `${mistakes} kesalahan`,
      }),
    onSuccess: (s) => {
      toast.success(`Skor tersimpan untuk ${s.player_name}!`);
      qc.invalidateQueries({ queryKey: ["scores"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
      qc.invalidateQueries({ queryKey: ["leaderboard"] });
      setSaveOpen(false);
      reshuffle();
    },
    onError: () => toast.error("Gagal menyimpan skor. Periksa koneksi lalu coba lagi."),
  });

  const remaining = deck.filter((v) => v.verse_number > placedCount);

  return (
    <div className="mt-6 space-y-6" data-testid="susun-urutan-panel">
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <Badge className="gap-1 rounded-full bg-indigo-600 text-white">
          <Trophy className="size-3.5" />
          <span data-testid="susun-score-value">{score}</span>
        </Badge>
        <Badge variant="secondary" className="rounded-full">
          Kesalahan: <span data-testid="susun-mistakes-value">{mistakes}</span>
        </Badge>
        <div className="min-w-32 flex-1">
          <div className="mb-1 flex justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Urutan tersusun</span>
            <span data-testid="susun-progress-label">
              {placedCount} / {total}
            </span>
          </div>
          <ProgressBar value={placedCount} max={total} testId="susun-progress-bar" />
        </div>
        <Button variant="outline" size="sm" data-testid="susun-reset-btn" onClick={reshuffle} className="gap-1.5">
          <RotateCcw className="size-4" />
          Acak Ulang
        </Button>
      </div>

      {/* Slots */}
      <div>
        <h3 className="mb-3 flex items-center gap-2 font-heading text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          <ListOrdered className="size-5 text-indigo-500" />
          Slot Urutan (1 → {total})
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4" data-testid="susun-slots-grid">
          {verses.map((slotVerse, idx) => {
            const filled = idx < placedCount;
            const placed = filled ? verses[idx] : null;
            return (
              <div
                key={`slot-${idx}`}
                data-testid={`susun-slot-${idx}`}
                className={cn(
                  "relative min-h-24 rounded-2xl border-2 border-dashed p-2 transition-colors duration-300",
                  filled
                    ? "animate-pop border-emerald-400/70 bg-emerald-50/60 dark:border-emerald-500/40 dark:bg-emerald-950/20"
                    : "border-slate-300 bg-slate-50/60 dark:border-slate-700 dark:bg-slate-900/40",
                )}
              >
                <span className="absolute -top-2.5 left-3 z-10 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white shadow">
                  {idx + 1}
                </span>
                {placed && (
                  <p dir="rtl" lang="ar" className={cn("px-2 pt-3 text-right font-arabic text-slate-900 dark:text-emerald-100", projector ? "text-[34px] leading-[1.9]" : "text-[22px] leading-[1.9]")}>
                    {placed.arabic_text}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Card bank */}
      <div>
        <h3 className="mb-3 flex items-center gap-2 font-heading text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          <Star className="size-5 text-amber-500" />
          Bank Kartu — ketuk ayat yang urutannya berikutnya!
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="susun-bank-grid">
          {remaining.map((v) => (
            <ArabicCard
              key={v.id}
              verse={v}
              testId={`susun-card-${v.id}`}
              arabicSize={projector ? "xl" : "sm"}
              showNumber={false}
              state={wrongId === v.id ? "wrong" : "idle"}
              disabled={finished}
              onClick={() => tap(v)}
            />
          ))}
          {remaining.length === 0 && (
            <p className="col-span-full rounded-2xl border border-emerald-500/40 bg-emerald-500/5 p-6 text-center font-heading font-bold text-emerald-700 dark:text-emerald-300">
              MasyaAllah! Semua ayat tersusun dengan benar.
            </p>
          )}
        </div>
      </div>

      <ScoreSaveDialog
        open={saveOpen}
        onOpenChange={setSaveOpen}
        title="Urutan sempurna!"
        summary={`Skor: ${score} • Kesalahan: ${mistakes} • Akurasi: ${accuracy}%. Tulis namamu untuk menyimpan rekap.`}
        saving={saveMutation.isPending}
        onSave={(name) => saveMutation.mutate(name)}
      />
    </div>
  );
}

// ------------------------------------------------------------------------ Page
export default function RodaAyat() {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") === "susun" ? "susun" : "tebak";
  const versesQ = useQuery({
    queryKey: ["verses"],
    queryFn: () => apiGet<Verse[]>("/verses"),
    refetchOnWindowFocus: false,
  });
  const verses = useMemo(() => versesQ.data ?? [], [versesQ.data]);

  // Mode Proyektor: full-viewport overlay + browser fullscreen, extra-large Arabic text.
  const [projector, setProjector] = useState(false);
  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement) setProjector(false);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  useEffect(() => {
    if (!projector) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProjector(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [projector]);

  const enterProjector = () => {
    setProjector(true);
    sound.click();
    document.documentElement.requestFullscreen?.().catch(() => undefined);
  };
  const exitProjector = () => {
    setProjector(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  };

  return (
    <div
      data-testid={projector ? "projector-mode-container" : "roda-page-container"}
      className={cn(
        projector
          ? "fixed inset-0 z-50 overflow-y-auto bg-background px-6 pb-10 pt-6 lg:px-12"
          : "mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8",
      )}
    >
      {projector && (
        <div className="mb-4 flex items-center justify-between gap-4">
          <p className="font-heading text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            KREASI PAI <span className="text-emerald-600 dark:text-emerald-400">• Mode Proyektor</span>
          </p>
          <Button variant="outline" size="lg" data-testid="exit-projector-btn" onClick={exitProjector} className="gap-2">
            <Minimize2 className="size-5" />
            Keluar Proyektor
          </Button>
        </div>
      )}
      <header className={cn("pb-2", projector && "hidden")}>
        <Badge variant="outline" className="rounded-full border-emerald-500/40 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300">
          Modul 1
        </Badge>
        <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          Roda Ayat Al-Qur'an
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
          Arena universal untuk semua jenjang Madrasah Ibtidaiyah. Materi dimuat langsung dari database —
          default: <strong className="font-semibold text-emerald-700 dark:text-emerald-300">Surat Al-Insyirah</strong>.
        </p>
        <Button
          variant="outline"
          data-testid="enter-projector-btn"
          onClick={enterProjector}
          className="mt-4 gap-2 border-indigo-500/40 text-indigo-700 hover:bg-indigo-500/10 dark:text-indigo-300"
        >
          <Projector className="size-4" />
          Mode Proyektor Kelas
        </Button>
      </header>

      <Tabs defaultValue={initialTab}>
        <TabsList>
          <TabsTrigger value="tebak" data-testid="tab-tebak-ayat" className="gap-1.5">
            <Disc3 className="size-4" />
            Putar Roda & Tebak Ayat
          </TabsTrigger>
          <TabsTrigger value="susun" data-testid="tab-susun-urutan" className="gap-1.5">
            <ListOrdered className="size-4" />
            Tantangan Susun Urutan
          </TabsTrigger>
        </TabsList>

        <TabsContent value="tebak">
          {versesQ.isError ? (
            <div className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-10 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900" data-testid="verses-error-state">
              <p className="font-heading text-lg font-bold text-slate-800 dark:text-slate-200">
                Materi belum termuat
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Koneksi ke database sedang terganggu. Shell halaman tetap tampil — coba muat ulang.
              </p>
              <Button variant="outline" size="sm" className="mt-4" onClick={() => versesQ.refetch()}>
                Coba Lagi
              </Button>
            </div>
          ) : versesQ.isLoading || verses.length === 0 ? (
            <div className="mt-6 grid h-64 place-items-center rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900" data-testid="verses-loading-state">
              <div className="text-center">
                <Disc3 className="mx-auto size-10 animate-spin text-emerald-500/70" />
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Memuat materi dari database...</p>
              </div>
            </div>
          ) : (
            <TebakAyat verses={verses} projector={projector} />
          )}
        </TabsContent>

        <TabsContent value="susun">
          {versesQ.isError || versesQ.isLoading || verses.length === 0 ? (
            <div className="mt-6 grid h-64 place-items-center rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900" data-testid="susun-loading-state">
              <p className="text-sm text-slate-500 dark:text-slate-400">Memuat kartu ayat...</p>
            </div>
          ) : (
            <SusunUrutan verses={verses} projector={projector} />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
