import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowRight,
  Check,
  Flame,
  Handshake,
  ScrollText,
  Sparkles,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { apiGet, apiPost } from "@/lib/api";
import { GAME_MODES, shuffle, type Angel, type Score } from "@/lib/types";
import { sound } from "@/lib/sound";
import { celebrate } from "@/lib/confetti";
import ProgressBar from "@/components/ProgressBar";
import ScoreSaveDialog from "@/components/ScoreSaveDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

function AngelNameCard({
  angel,
  state,
  onClick,
  testId,
  disabled,
}: {
  angel: Angel;
  state: "idle" | "selected" | "matched" | "wrong";
  onClick?: () => void;
  testId: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "relative flex min-h-24 flex-col items-center justify-center gap-1.5 rounded-2xl border-2 bg-white p-3 text-center shadow-sm transition-all duration-200 ease-out dark:bg-slate-900",
        "hover:-translate-y-1 hover:shadow-lg active:scale-[0.98]",
        state === "idle" && "border-slate-200/80 hover:border-emerald-400/70 hover:shadow-emerald-500/20 dark:border-slate-700",
        state === "selected" &&
          "-translate-y-1 border-emerald-500 shadow-[0_0_24px_rgba(16,185,129,0.4)] ring-2 ring-emerald-500/50 dark:border-emerald-400",
        state === "matched" && "border-emerald-400/60 bg-emerald-50/70 opacity-55 dark:bg-emerald-950/30",
        state === "wrong" && "animate-shake border-red-400 bg-red-50 dark:bg-red-950/30",
      )}
    >
      <Sparkles className="size-4 text-amber-500" />
      <span className="font-heading text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
        {angel.name}
      </span>
      <span className="rounded-full bg-indigo-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
        Kartu Nama
      </span>
      {state === "matched" && (
        <span className="absolute right-2 top-2 grid size-5 place-items-center rounded-full bg-emerald-500 text-white">
          <Check className="size-3" />
        </span>
      )}
    </button>
  );
}

function AngelDutyCard({
  angel,
  state,
  onClick,
  testId,
  disabled,
}: {
  angel: Angel;
  state: "idle" | "selected" | "matched" | "wrong";
  onClick?: () => void;
  testId: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "relative flex min-h-24 flex-col justify-center gap-1.5 rounded-2xl border-2 bg-white p-3 text-left shadow-sm transition-all duration-200 ease-out dark:bg-slate-900",
        "hover:-translate-y-1 hover:shadow-lg active:scale-[0.98]",
        state === "idle" && "border-slate-200/80 hover:border-indigo-400/70 hover:shadow-indigo-500/20 dark:border-slate-700",
        state === "selected" &&
          "-translate-y-1 border-indigo-500 shadow-[0_0_24px_rgba(99,102,241,0.4)] ring-2 ring-indigo-500/50 dark:border-indigo-400",
        state === "matched" && "border-indigo-400/60 bg-indigo-50/70 opacity-55 dark:bg-indigo-950/30",
        state === "wrong" && "animate-shake border-red-400 bg-red-50 dark:bg-red-950/30",
      )}
    >
      <ScrollText className="size-4 text-indigo-500" />
      <span className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">{angel.duty}</span>
      <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
        Kartu Tugas
      </span>
      {state === "matched" && (
        <span className="absolute right-2 top-2 grid size-5 place-items-center rounded-full bg-indigo-500 text-white">
          <Check className="size-3" />
        </span>
      )}
    </button>
  );
}

// ------------------------------------------------------------------ Sub-mode A
function SoloCocok({ angels }: { angels: Angel[] }) {
  const qc = useQueryClient();
  const [nameDeck, setNameDeck] = useState<Angel[]>([]);
  const [dutyDeck, setDutyDeck] = useState<Angel[]>([]);
  const [selectedName, setSelectedName] = useState<Angel | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [finished, setFinished] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);

  const resetGame = useCallback(() => {
    setNameDeck(shuffle(angels));
    setDutyDeck(shuffle(angels));
    setSelectedName(null);
    setMatchedIds([]);
    setWrongIds([]);
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setAttempts(0);
    setFinished(false);
  }, [angels]);

  useEffect(() => {
    resetGame();
  }, [resetGame]);

  const totalMatches = angels.length;
  const matchCount = matchedIds.length / 2;

  const pickName = (a: Angel) => {
    if (matchedIds.includes(a.id) || finished) return;
    sound.click();
    setSelectedName(a);
  };

  const pickDuty = (d: Angel) => {
    if (!selectedName || matchedIds.includes(d.id) || finished) return;
    setAttempts((a) => a + 1);
    if (d.id === selectedName.id) {
      sound.correct();
      const nc = combo + 1;
      setCombo(nc);
      setMaxCombo((m) => Math.max(m, nc));
      setScore((s) => s + 100 + combo * 50);
      const nm = [...matchedIds, selectedName.id, d.id];
      setMatchedIds(nm);
      setSelectedName(null);
      if (nm.length >= angels.length * 2) {
        setFinished(true);
        sound.win();
        celebrate();
        setSaveOpen(true);
      }
    } else {
      sound.wrong();
      setCombo(0);
      setWrongIds([selectedName.id, d.id]);
      window.setTimeout(() => setWrongIds([]), 650);
      setSelectedName(null);
    }
  };

  const saveMutation = useMutation({
    mutationFn: (player_name: string) =>
      apiPost<Score>("/scores", {
        player_name,
        game_mode: GAME_MODES.malaikatSolo,
        score,
        accuracy: attempts ? Math.round((matchCount / attempts) * 100) : 0,
        correct_count: matchCount,
        total_rounds: totalMatches,
        detail: `Combo tertinggi x${maxCombo}`,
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

  return (
    <div className="mt-6 space-y-6" data-testid="solo-cocok-panel">
      {/* HUD */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <Badge className="gap-1 rounded-full bg-indigo-600 text-white">
          <Trophy className="size-3.5" />
          <span data-testid="solo-score-value">{score}</span>
        </Badge>
        {combo >= 2 && (
          <Badge data-testid="solo-combo-badge" className="gap-1 animate-pop rounded-full bg-amber-500 text-white">
            <Flame className="size-3.5" />
            Combo x{combo}
          </Badge>
        )}
        <Badge variant="secondary" className="rounded-full">
          Percobaan: <span data-testid="solo-attempts-value">{attempts}</span>
        </Badge>
        <div className="min-w-32 flex-1">
          <div className="mb-1 flex justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Pasangan cocok</span>
            <span data-testid="solo-progress-label">
              {matchCount} / {totalMatches}
            </span>
          </div>
          <ProgressBar value={matchCount} max={totalMatches} testId="solo-progress-bar" />
        </div>
      </div>

      {selectedName && (
        <div className="animate-pop rounded-2xl border border-emerald-500/40 bg-emerald-500/5 p-4" data-testid="solo-selected-banner">
          <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
            Kartu <strong>{selectedName.name}</strong> dipilih — sekarang cari Kartu Tugas yang cocok!
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <section>
          <h3 className="mb-3 font-heading text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Kartu Nama Malaikat
          </h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" data-testid="solo-name-grid">
            {nameDeck.map((a) => (
              <AngelNameCard
                key={a.id}
                angel={a}
                testId={`solo-name-card-${a.id}`}
                state={wrongIds.includes(a.id) ? "wrong" : matchedIds.includes(a.id) ? "matched" : selectedName?.id === a.id ? "selected" : "idle"}
                onClick={() => pickName(a)}
                disabled={matchedIds.includes(a.id) || finished}
              />
            ))}
          </div>
        </section>
        <section>
          <h3 className="mb-3 font-heading text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Kartu Tugas Malaikat
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" data-testid="solo-duty-grid">
            {dutyDeck.map((a) => (
              <AngelDutyCard
                key={a.id}
                angel={a}
                testId={`solo-duty-card-${a.id}`}
                state={wrongIds.includes(a.id) ? "wrong" : matchedIds.includes(a.id) ? "matched" : "idle"}
                onClick={() => pickDuty(a)}
                disabled={matchedIds.includes(a.id) || finished || !selectedName}
              />
            ))}
          </div>
        </section>
      </div>

      <ScoreSaveDialog
        open={saveOpen}
        onOpenChange={setSaveOpen}
        title="Semua kartu cocok!"
        summary={`Skor: ${score} • Combo tertinggi: x${maxCombo} • Akurasi: ${attempts ? Math.round((matchCount / attempts) * 100) : 0}%. Tulis namamu untuk menyimpan rekap.`}
        saving={saveMutation.isPending}
        onSave={(name) => saveMutation.mutate(name)}
      />
    </div>
  );
}

// ------------------------------------------------------------------ Sub-mode B
function Kelompok({ angels }: { angels: Angel[] }) {
  const qc = useQueryClient();
  const [names, setNames] = useState({ s1: "", s2: "", s3: "" });
  const [phase, setPhase] = useState<"setup" | "play" | "done">("setup");
  const [nameDeck, setNameDeck] = useState<Angel[]>([]);
  const [dutyDeck, setDutyDeck] = useState<Angel[]>([]);
  const [round, setRound] = useState(0);
  const [step, setStep] = useState<"nama" | "tugas" | "hasil">("nama");
  const [pickedName, setPickedName] = useState<Angel | null>(null);
  const [pickedDuty, setPickedDuty] = useState<Angel | null>(null);
  const [lastMatch, setLastMatch] = useState<boolean | null>(null);
  const [s1, setS1] = useState(0);
  const [s2, setS2] = useState(0);
  const autoSavedRef = useRef(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const start = () => {
    if (!names.s1.trim() || !names.s2.trim() || !names.s3.trim()) {
      toast.error("Isi dulu nama ketiga siswa ya!");
      return;
    }
    setNameDeck(shuffle(angels));
    setDutyDeck(shuffle(angels));
    setRound(0);
    setStep("nama");
    setS1(0);
    setS2(0);
    setPickedName(null);
    setPickedDuty(null);
    setLastMatch(null);
    setSaveState("idle");
    autoSavedRef.current = false;
    setPhase("play");
    sound.click();
  };

  const pickName = (a: Angel) => {
    sound.click();
    setPickedName(a);
    setStep("tugas");
  };

  const pickDuty = (d: Angel) => {
    if (!pickedName) return;
    const match = d.id === pickedName.id;
    setPickedDuty(d);
    setLastMatch(match);
    setS1((v) => v + 1); // Siswa 1 selalu +1 (memegang kartu nama)
    if (match) {
      setS2((v) => v + 1); // Siswa 2 hanya +1 bila tugas tepat
      sound.correct();
    } else {
      sound.wrong();
    }
    setStep("hasil");
  };

  const nextRound = () => {
    setNameDeck((d) => d.filter((a) => a.id !== pickedName?.id));
    setDutyDeck((d) => d.filter((a) => a.id !== pickedDuty?.id));
    setPickedName(null);
    setPickedDuty(null);
    setLastMatch(null);
    const nr = round + 1;
    setRound(nr);
    if (nr >= angels.length) {
      setPhase("done");
      sound.win();
      celebrate();
    } else {
      setStep("nama");
    }
    sound.click();
  };

  const matches = s2;
  const finalScore = (s1 + s2) * 100;

  // Auto-save the final scorecard when the last round completes (spec: "then saves the final scorecard").
  useEffect(() => {
    if (phase !== "done" || autoSavedRef.current) return;
    autoSavedRef.current = true;
    setSaveState("saving");
    apiPost<Score>("/scores", {
      player_name: `${names.s1.trim()} & ${names.s2.trim()} (Wasit: ${names.s3.trim()})`.slice(0, 80),
      game_mode: GAME_MODES.malaikatKelompok,
      score: finalScore,
      accuracy: Math.round((matches / Math.max(angels.length, 1)) * 100),
      correct_count: s2,
      total_rounds: angels.length,
      detail: `${names.s1.trim()}: ${s1} • ${names.s2.trim()}: ${s2} • Wasit: ${names.s3.trim()}`,
    })
      .then(() => {
        setSaveState("saved");
        toast.success("Skor kelompok tersimpan ke database!");
        qc.invalidateQueries({ queryKey: ["scores"] });
        qc.invalidateQueries({ queryKey: ["stats"] });
        qc.invalidateQueries({ queryKey: ["leaderboard"] });
      })
      .catch(() => setSaveState("error"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  if (phase === "setup") {
    return (
      <div className="mt-6 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900" data-testid="kelompok-setup-panel">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Users className="size-6" />
          </span>
          <div>
            <h2 className="font-heading text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Permainan Kelompok 3 Siswa
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Turn-based: cocokkan 10 kartu nama & tugas malaikat dengan papan skor langsung.
            </p>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="kelompok-s1">Siswa 1 — Pemegang Kartu Nama</Label>
            <Input
              id="kelompok-s1"
              data-testid="kelompok-input-siswa-1"
              value={names.s1}
              onChange={(e) => setNames((n) => ({ ...n, s1: e.target.value }))}
              placeholder="Nama siswa 1"
              maxLength={40}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kelompok-s2">Siswa 2 — Pemegang Kartu Tugas</Label>
            <Input
              id="kelompok-s2"
              data-testid="kelompok-input-siswa-2"
              value={names.s2}
              onChange={(e) => setNames((n) => ({ ...n, s2: e.target.value }))}
              placeholder="Nama siswa 2"
              maxLength={40}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kelompok-s3">Siswa 3 — Wasit Digital / Pencatat Skor</Label>
            <Input
              id="kelompok-s3"
              data-testid="kelompok-input-siswa-3"
              value={names.s3}
              onChange={(e) => setNames((n) => ({ ...n, s3: e.target.value }))}
              placeholder="Nama wasit"
              maxLength={40}
            />
          </div>
        </div>
        <Button size="lg" data-testid="kelompok-start-btn" onClick={start} className="mt-6 gap-2 rounded-full px-8 font-heading font-extrabold shadow-lg shadow-emerald-500/25 active:scale-95">
          <Handshake className="size-5" />
          Mulai Permainan
        </Button>
      </div>
    );
  }

  if (phase === "done") {
    const winner =
      s1 === s2
        ? `Seri! ${names.s1} & ${names.s2} sama hebatnya.`
        : s1 > s2
          ? `${names.s1} memenangkan duel kartu!`
          : `${names.s2} memenangkan duel kartu!`;
    return (
      <div className="mt-6 rounded-3xl border border-amber-500/40 bg-gradient-to-br from-amber-500/10 via-white to-emerald-500/5 p-8 text-center shadow-sm dark:border-amber-500/30 dark:from-amber-950/20 dark:via-slate-900 dark:to-slate-900" data-testid="kelompok-done-panel">
        <Trophy className="mx-auto size-12 text-amber-500" />
        <h2 className="mt-4 font-heading text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Permainan Selesai!
        </h2>
        <p className="mt-1 font-heading text-lg font-bold text-emerald-700 dark:text-emerald-300" data-testid="kelompok-winner-label">
          {winner}
        </p>
        <div className="mx-auto mt-6 grid max-w-md grid-cols-2 gap-4" data-testid="kelompok-final-scoreboard">
          <div className="rounded-2xl border border-emerald-500/40 bg-white p-4 shadow-sm dark:bg-slate-900">
            <p className="truncate text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{names.s1}</p>
            <p className="font-heading text-3xl font-extrabold text-emerald-600 dark:text-emerald-400" data-testid="kelompok-final-s1">{s1}</p>
          </div>
          <div className="rounded-2xl border border-indigo-500/40 bg-white p-4 shadow-sm dark:bg-slate-900">
            <p className="truncate text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{names.s2}</p>
            <p className="font-heading text-3xl font-extrabold text-indigo-600 dark:text-indigo-400" data-testid="kelompok-final-s2">{s2}</p>
          </div>
        </div>
        <p className="mt-4 text-sm text-slate-500 dark:text-slate-400" data-testid="kelompok-save-state">
          {saveState === "saving" && "Menyimpan skor kelompok ke database..."}
          {saveState === "saved" && `Skor kelompok ${finalScore} tersimpan. Wasit: ${names.s3} — terima kasih sudah mencatat!`}
          {saveState === "error" && "Gagal menyimpan skor — periksa koneksi, lalu coba main lagi."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button variant="outline" data-testid="kelompok-play-again-btn" onClick={() => setPhase("setup")} className="gap-1.5">
            Main Lagi
          </Button>
          <Link className="gap-1.5" data-testid="kelompok-home-btn" to="/">
            <Button className="gap-1.5">
              Ke Beranda
              <ArrowRight className="size-4" />
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // phase === "play"
  return (
    <div className="mt-6 space-y-6" data-testid="kelompok-play-panel">
      {/* Live side-by-side scoreboard */}
      <div className="sticky top-20 z-30 flex items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white/80 p-4 shadow-md backdrop-blur-lg dark:border-slate-800 dark:bg-slate-900/80" data-testid="kelompok-scoreboard">
        <div className="min-w-0 rounded-xl bg-emerald-500/10 px-4 py-2 text-center">
          <p className="truncate text-xs font-bold text-emerald-700 dark:text-emerald-300">{names.s1}</p>
          <p className="font-heading text-2xl font-extrabold text-emerald-600 dark:text-emerald-400" data-testid="kelompok-s1-score">{s1}</p>
        </div>
        <div className="text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Ronde</p>
          <p className="font-heading text-lg font-extrabold text-slate-900 dark:text-white" data-testid="kelompok-round-label">
            {round + 1}/{angels.length}
          </p>
        </div>
        <div className="min-w-0 rounded-xl bg-indigo-500/10 px-4 py-2 text-center">
          <p className="truncate text-xs font-bold text-indigo-700 dark:text-indigo-300">{names.s2}</p>
          <p className="font-heading text-2xl font-extrabold text-indigo-600 dark:text-indigo-400" data-testid="kelompok-s2-score">{s2}</p>
        </div>
      </div>

      {step === "nama" && (
        <>
          <div className="animate-pop rounded-2xl border border-emerald-500/40 bg-emerald-500/5 p-4" data-testid="kelompok-step-nama-banner">
            <p className="font-heading font-bold text-emerald-800 dark:text-emerald-300">
              🎴 {names.s1} — pilih satu Kartu Nama Malaikat!
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5" data-testid="kelompok-name-grid">
            {nameDeck.map((a) => (
              <AngelNameCard key={a.id} angel={a} testId={`kelompok-name-card-${a.id}`} state="idle" onClick={() => pickName(a)} />
            ))}
          </div>
        </>
      )}

      {step === "tugas" && (
        <>
          <div className="animate-pop rounded-2xl border border-indigo-500/40 bg-indigo-500/5 p-4" data-testid="kelompok-step-tugas-banner">
            <p className="font-heading font-bold text-indigo-800 dark:text-indigo-300">
              📜 {names.s2} — pilih Kartu Tugas untuk <strong>"{pickedName?.name}"</strong>!
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="kelompok-duty-grid">
            {dutyDeck.map((a) => (
              <AngelDutyCard key={a.id} angel={a} testId={`kelompok-duty-card-${a.id}`} state="idle" onClick={() => pickDuty(a)} />
            ))}
          </div>
        </>
      )}

      {step === "hasil" && pickedName && pickedDuty && (
        <>
          <div
            className={cn(
              "animate-pop rounded-2xl border p-5 text-center",
              lastMatch
                ? "border-emerald-500/50 bg-emerald-500/10"
                : "border-red-400/50 bg-red-500/10",
            )}
            data-testid="kelompok-result-banner"
          >
            <p className={cn("font-heading text-xl font-extrabold", lastMatch ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300")}>
              {lastMatch ? "✅ Tepat! Pasangan sempurna." : "❌ Belum tepat — tetap semangat!"}
            </p>
            <p className="mt-2 text-sm text-slate-700 dark:text-slate-300" data-testid="kelompok-result-detail">
              <strong>{pickedName.name}</strong> — {pickedDuty.duty}
            </p>
            <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              {lastMatch ? "Siswa 1 +1 • Siswa 2 +1" : "Siswa 1 +1 • Siswa 2 +0"}
            </p>
          </div>
          <div className="flex justify-center">
            <Button
              size="lg"
              data-testid="kelompok-lanjut-btn"
              onClick={nextRound}
              className="gap-2 rounded-full px-8 font-heading font-extrabold shadow-lg shadow-emerald-500/25 active:scale-95"
            >
              {round + 1 >= angels.length ? "Lihat Hasil Akhir" : `Lanjut Ronde ${round + 2}`}
              <ArrowRight className="size-5" />
            </Button>
          </div>
          <p className="text-center text-xs text-slate-500 dark:text-slate-400">
            Wasit digital ({names.s3}) mencatat hasil ronde ini pada papan skor.
          </p>
        </>
      )}
    </div>
  );
}

// ------------------------------------------------------------------------ Page
export default function ArenaMalaikat() {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") === "kelompok" ? "kelompok" : "solo";
  const angelsQ = useQuery({
    queryKey: ["angels"],
    queryFn: () => apiGet<Angel[]>("/angels"),
    refetchOnWindowFocus: false,
  });
  const angels = useMemo(() => angelsQ.data ?? [], [angelsQ.data]);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
      <header className="pb-2">
        <Badge variant="outline" className="rounded-full border-indigo-500/40 bg-indigo-500/5 text-indigo-700 dark:text-indigo-300">
          Modul 2
        </Badge>
        <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          Arena Kartu Nama & Tugas Malaikat
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
          Duel kartu gaya TCG: pasangkan 10 nama malaikat dengan tugasnya. Cocok untuk belajar mandiri
          maupun lomba kelompok di kelas.
        </p>
      </header>

      <Tabs defaultValue={initialTab}>
        <TabsList>
          <TabsTrigger value="solo" data-testid="tab-solo-cocok" className="gap-1.5">
            <Sparkles className="size-4" />
            Solo Cocok Kartu
          </TabsTrigger>
          <TabsTrigger value="kelompok" data-testid="tab-kelompok" className="gap-1.5">
            <Users className="size-4" />
            Kelompok 3 Siswa
          </TabsTrigger>
        </TabsList>

        <TabsContent value="solo">
          {angelsQ.isError ? (
            <div className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-10 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900" data-testid="angels-error-state">
              <p className="font-heading text-lg font-bold text-slate-800 dark:text-slate-200">Kartu belum termuat</p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Koneksi ke database sedang terganggu — coba muat ulang.
              </p>
              <Button variant="outline" size="sm" className="mt-4" onClick={() => angelsQ.refetch()}>
                Coba Lagi
              </Button>
            </div>
          ) : angelsQ.isLoading || angels.length === 0 ? (
            <div className="mt-6 grid h-64 place-items-center rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900" data-testid="angels-loading-state">
              <div className="text-center">
                <Sparkles className="mx-auto size-10 animate-pulse text-indigo-500/70" />
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Memuat kartu dari database...</p>
              </div>
            </div>
          ) : (
            <SoloCocok angels={angels} />
          )}
        </TabsContent>

        <TabsContent value="kelompok">
          {angelsQ.isError || angelsQ.isLoading || angels.length === 0 ? (
            <div className="mt-6 grid h-64 place-items-center rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900" data-testid="kelompok-loading-state">
              <p className="text-sm text-slate-500 dark:text-slate-400">Memuat kartu permainan...</p>
            </div>
          ) : (
            <Kelompok angels={angels} />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
